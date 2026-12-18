import { afterAll, describe, expect, test } from "bun:test";
import { cp, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import postgres from "postgres";
import { applyMigrations } from "../src/db/apply-migrations";
import { testDatabaseUrl } from "./support/database";

/**
 * D393's migration, run for real: a new `routine_run_status` value and a new `routines` column.
 *
 * Two databases are made and dropped by this file. One is migrated from nothing to the newest migration.
 * The other is migrated to the one before it, given a routine and two runs, and only then migrated on: the
 * rows written under the old schema must come through untouched, the column must read false for the old
 * routine (so it behaves as it did), and the new status must be writable afterwards. The real folder is
 * read through its journal, not by file name, so a renumbering does not break the file.
 */
const server = new URL(testDatabaseUrl());
const administrative = new URL(server.href);
administrative.pathname = "/postgres";
const created: string[] = [];

const FOLDER = new URL("../drizzle/", import.meta.url).pathname;

type Journal = {
  version: string;
  dialect: string;
  entries: { idx: number; tag: string; when: number }[];
};

async function readJournal(): Promise<Journal> {
  return JSON.parse(
    await readFile(join(FOLDER, "meta", "_journal.json"), "utf8"),
  );
}

async function throwawayDatabase(): Promise<string> {
  const name = `openbot_quiet_${Math.random().toString(36).slice(2, 10)}`;
  const admin = postgres(administrative.href, { max: 1, onnotice: () => {} });
  try {
    await admin.unsafe(`CREATE DATABASE "${name}"`);
  } finally {
    await admin.end({ timeout: 5 });
  }
  created.push(name);
  const url = new URL(server.href);
  url.pathname = `/${name}`;
  return url.href;
}

/** The real folder, cut off before the D393 migration. */
async function folderBefore(tag: string): Promise<string> {
  const journal = await readJournal();
  const cut = journal.entries.findIndex((entry) => entry.tag === tag);
  expect(cut).toBeGreaterThan(0);
  const directory = await mkdtemp(join(tmpdir(), "quiet-skip-before-"));
  await mkdir(join(directory, "meta"), { recursive: true });
  for (const entry of journal.entries.slice(0, cut)) {
    await cp(
      join(FOLDER, `${entry.tag}.sql`),
      join(directory, `${entry.tag}.sql`),
    );
  }
  await writeFile(
    join(directory, "meta", "_journal.json"),
    JSON.stringify({ ...journal, entries: journal.entries.slice(0, cut) }),
  );
  return directory;
}

afterAll(async () => {
  const admin = postgres(administrative.href, { max: 1, onnotice: () => {} });
  try {
    for (const name of created) {
      await admin.unsafe(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    }
  } finally {
    await admin.end({ timeout: 5 });
  }
}, 30_000);

const TAG = "0085_routine_quiet_skip";

describe("the routine quiet-skip migration", () => {
  test("is in the journal under its name", async () => {
    expect((await readJournal()).entries.map((entry) => entry.tag)).toContain(
      TAG,
    );
  });

  test("applies on a fresh database: the column defaults to off and the new status is writable", async () => {
    const client = postgres(await throwawayDatabase(), {
      max: 1,
      onnotice: () => {},
    });
    try {
      await applyMigrations(client, FOLDER);
      const [column] = await client`
        select column_default, is_nullable from information_schema.columns
        where table_name = 'routines' and column_name = 'skip_when_quiet'`;
      expect(column?.column_default).toBe("false");
      expect(column?.is_nullable).toBe("NO");
      const [values] = await client`
        select array_agg(enumlabel::text order by enumsortorder) as labels
        from pg_enum where enumtypid = 'routine_run_status'::regtype`;
      expect(values?.labels).toEqual([
        "succeeded",
        "failed",
        "skipped",
        "waiting",
        "skipped_quiet",
      ]);
    } finally {
      await client.end({ timeout: 5 });
    }
  }, 60_000);

  test("applies on a database that already has routines and runs, and leaves them as they were", async () => {
    const client = postgres(await throwawayDatabase(), {
      max: 1,
      onnotice: () => {},
    });
    try {
      await applyMigrations(client, await folderBefore(TAG));
      await client`insert into users (id, email, name) values ('u1', 'u1@example.test', 'U')`;
      await client`insert into agents (id, name, type, configuration) values ('a1', 'A', 'built_in', '{}'::jsonb)`;
      await client`insert into routines (id, owner_user_id, agent_id, channel_id, instruction, cron, next_run_at)
        values ('r1', 'u1', 'a1', 'c1', 'Do it.', '0 9 * * *', now())`;
      await client`insert into routine_runs (id, routine_id, status, finished_at)
        values ('run1', 'r1', 'skipped', now()), ('run2', 'r1', 'succeeded', now())`;

      await applyMigrations(client, FOLDER);

      const [routine] =
        await client`select skip_when_quiet, instruction from routines where id = 'r1'`;
      expect(routine?.skip_when_quiet).toBe(false);
      expect(routine?.instruction).toBe("Do it.");
      const runs =
        await client`select id, status from routine_runs order by id`;
      expect(runs.map((run) => [run.id, run.status])).toEqual([
        ["run1", "skipped"],
        ["run2", "succeeded"],
      ]);
      await client`insert into routine_runs (id, routine_id, status, finished_at)
        values ('run3', 'r1', 'skipped_quiet', now())`;
      const [added] =
        await client`select status from routine_runs where id = 'run3'`;
      expect(added?.status).toBe("skipped_quiet");
    } finally {
      await client.end({ timeout: 5 });
    }
  }, 60_000);
});
