/**
 * "Type with no card": the person lets one member have one saved login typed with nobody pressing anything
 * (switch 3 of "The person decides", D481, docs/M1_PLAN.md section 412). Off by default, per person and per
 * member, and only for a member that runs no programs on its computer.
 *
 * WHERE IT IS KEPT. `users.preferences.freeduetPasswordNoCard`, a map from member id to an entry, written like
 * Full access is (`freeduet/full-access.ts`). No table and no migration. `turnOn` and `turnOff` set and remove
 * an entry, and their only caller is the person's own route (`routes.ts`), which a remote session is refused.
 * `noteFailure` only marks an entry that is already on.
 *
 * ANY ENTRY SWITCHES COMMANDS OFF, whatever its state: `turning_on` and `turning_off` as much as `on`. A crash
 * between two steps leaves an entry, so it leaves commands off. A password is typed only in state `on`.
 *
 * TWO LOCKS. The server refuses the member's commands while an entry exists (`commandsOff`, asked by the
 * computer gateway), and the computer itself refuses them while its seal is there
 * (`agent-computer/src/command-seal.ts`), which only the deletion of its browser profiles removes.
 *
 * TURNING ON: entry, reset of the computer, seal, `on`. TURNING OFF: `turning_off`, reset, unseal (which deletes
 * the profiles before it removes the seal, in case the reset left the volume), and only then no entry.
 */
import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { privateRangeOf } from "../../../agent-computer/src/private-network";
import {
  type AuditStore,
  DEPLOYMENT_INITIATOR,
  recordAuditEvent,
} from "../audit";
import type { ActionActor, ComputerGateway } from "../computer/gateway";
import type { Database } from "../db/client";
import { users } from "../db/schema";
import { isPublishedExampleKey } from "../freeduet/vault-rekey";
import { createPersonTurns } from "./person-turns";
import { type PasswordStore, SignInRefusedError } from "./types";

export const NO_CARD_PREFERENCE = "freeduetPasswordNoCard";

export type NoCardState = "turning_on" | "on" | "turning_off";

export type NoCardEntry = {
  loginId: string;
  /** What the computer was sealed with. Left out of what the routes and the preferences answer. */
  key: string;
  state: NoCardState;
  since: string;
  /** The last typing with no card did not sign in, so the card is shown until the switch is set again. */
  failed?: true;
};

export type NoCardView = Omit<NoCardEntry, "key"> & { botId: string };

export const EXAMPLE_KEY_REFUSAL =
  "This installation still uses the public example key, so anyone with a copy of its database could read a saved password. Nothing was saved or switched on. Stop FreeDuet, run bun scripts/rekey-vault.ts in the openbot folder, follow its steps, and try again. Do not edit the key by hand.";

const OLD_COMPUTER =
  "This member's computer cannot switch its commands off. It needs a computer of its own, made by the container supervisor, on the current computer image: rebuild the image and try again.";

/** A name that only means something inside one network. */
const LOCAL_NAME = /(^|\.)(localhost|local|internal|lan|home|home\.arpa)$/;

/** Why this site can never have a password typed with no card, or undefined. */
export function noCardSiteRefusal(
  origin: string,
  ownAddresses: readonly (string | undefined)[],
): string | undefined {
  const url = new URL(origin);
  if (url.protocol !== "https:")
    return "A password is typed with no card on https sites only.";
  const bare = (host: string) => host.replace(/\.$/, "").replace(/^www\./, "");
  const host = url.hostname.replace(/\.$/, "");
  for (const address of ownAddresses) {
    if (!address) continue;
    let own: string;
    try {
      own = new URL(address).hostname;
    } catch {
      continue;
    }
    // A trusted origin may name every host under a domain.
    if (
      bare(own) === bare(host) ||
      (own.startsWith("*.") && host.endsWith(own.slice(1)))
    )
      return "A password is not typed with no card into an address set for FreeDuet itself.";
  }
  if (
    privateRangeOf(url.hostname) ||
    LOCAL_NAME.test(host) ||
    (!host.includes(".") && !host.startsWith("["))
  )
    return "A password is never typed with no card at a private address.";
}

/** A stored value read strictly. Anything else is no entry for typing, but still counts as commands off. */
function parseEntry(value: unknown): NoCardEntry | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const { loginId, key, state, since, failed } = value as Record<
    string,
    unknown
  >;
  if (
    typeof loginId !== "string" ||
    typeof key !== "string" ||
    typeof since !== "string" ||
    (state !== "turning_on" && state !== "on" && state !== "turning_off")
  )
    return;
  return {
    loginId,
    key,
    state,
    since,
    ...(failed === true ? { failed: true } : {}),
  };
}

export type NoCardSwitch = ReturnType<typeof createNoCardSwitch>;

export function createNoCardSwitch(deps: {
  database: Database;
  logins: Pick<PasswordStore, "login">;
  computer: Pick<
    ComputerGateway,
    "sealStatus" | "sealComputer" | "unsealComputer" | "resetComputer"
  >;
  /** Whether every member has a container of its own that the reset removes (the container supervisor). */
  containerPerMember: boolean;
  encryptionKey: string;
  passwordManagerEnabled?: (userId: string) => Promise<boolean>;
  /** This installation's own addresses, which are never signed in to with no card. */
  ownAddresses?: readonly (string | undefined)[];
  audit?: AuditStore;
}) {
  const { database, computer } = deps;
  const prefKey = NO_CARD_PREFERENCE;

  async function read(userId: string): Promise<Map<string, unknown>> {
    const [row] = await database
      .select({ value: sql<unknown>`${users.preferences} -> ${prefKey}` })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const value = row?.value;
    return new Map(
      value && typeof value === "object" && !Array.isArray(value)
        ? Object.entries(value)
        : [],
    );
  }

  const entryOf = async (userId: string, botId: string) =>
    parseEntry((await read(userId)).get(botId));

  /** Write one entry, or remove it, in one statement. */
  async function write(
    userId: string,
    botId: string,
    entry: NoCardEntry | null,
    run: Pick<Database, "update"> = database,
  ) {
    const kept = sql`coalesce(${users.preferences} -> ${prefKey}, '{}'::jsonb)`;
    const next = entry
      ? sql`${kept} || ${JSON.stringify({ [botId]: entry })}::text::jsonb`
      : sql`${kept} - ${botId}::text`;
    await run
      .update(users)
      .set({
        preferences: sql`${users.preferences} || jsonb_build_object(${prefKey}::text, ${next})`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  /** One change at a time for a member in this process. */
  const busy = new Set<string>();
  async function alone<T>(botId: string, work: () => Promise<T>): Promise<T> {
    if (busy.has(botId))
      throw new SignInRefusedError(
        "This switch is already being changed. Wait a moment.",
        409,
      );
    busy.add(botId);
    try {
      return await work();
    } finally {
      busy.delete(botId);
    }
  }

  async function changed(
    userId: string,
    botId: string,
    change: "no_card_on" | "no_card_off",
    site: string | undefined,
  ) {
    if (!deps.audit) return;
    await recordAuditEvent(deps.audit, {
      eventType: "configuration.changed",
      targetType: "password_no_card",
      targetId: botId,
      actorUserId: userId,
      payload: { change, bot: botId, ...(site ? { site } : {}) },
    });
  }

  return {
    /** Which sign-in calls came from the person's own live turn. */
    turns: createPersonTurns(Date.now, (userId) => {
      // D486: the one sign that the record is full and the card is back. No message and no message id.
      if (!deps.audit) return;
      void recordAuditEvent(deps.audit, {
        eventType: "configuration.changed",
        targetType: "password_no_card",
        targetId: userId,
        actorUserId: userId,
        initiator: DEPLOYMENT_INITIATOR,
        payload: { change: "no_card_record_full" },
      }).catch(() => {
        console.error("The no-card record is full, and its audit line failed.");
      });
    }),

    /** Whether any person has the switch set for this member, in any state. Asked before every command. */
    async commandsOff(botId: string): Promise<boolean> {
      const rows = await database
        .select({ id: users.id })
        .from(users)
        .where(sql`jsonb_exists(${users.preferences} -> ${prefKey}, ${botId})`)
        .limit(1);
      return rows.length > 0;
    },

    available: () => deps.containerPerMember,

    async list(userId: string): Promise<NoCardView[]> {
      return [...(await read(userId))].flatMap(([botId, value]) => {
        const entry = parseEntry(value);
        if (!entry) return [];
        const { key: _, ...shown } = entry;
        return [{ botId, ...shown }];
      });
    },

    /** Called by the person's route only, after their warning. */
    async turnOn(
      userId: string,
      actor: ActionActor,
      input: { botId: string; loginId: string },
    ): Promise<void> {
      const { botId, loginId } = input;
      await alone(botId, async () => {
        if (!deps.containerPerMember)
          throw new SignInRefusedError(OLD_COMPUTER, 409);
        if (
          deps.passwordManagerEnabled &&
          !(await deps.passwordManagerEnabled(userId))
        )
          throw new SignInRefusedError(
            "Saved passwords are turned off for this workspace.",
            403,
          );
        if (isPublishedExampleKey(deps.encryptionKey))
          throw new SignInRefusedError(EXAMPLE_KEY_REFUSAL, 403);
        const login = await deps.logins.login(userId, loginId);
        if (!login)
          throw new SignInRefusedError("There is no such saved login.", 404);
        const refused = noCardSiteRefusal(
          login.origin,
          deps.ownAddresses ?? [],
        );
        if (refused) throw new SignInRefusedError(refused, 403);
        const status = await computer.sealStatus(botId).catch(() => null);
        if (!status?.supported) throw new SignInRefusedError(OLD_COMPUTER, 409);

        // The entry first, checked and written under one lock: from here on no command starts.
        const entry = await database.transaction(async (tx) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtext(${prefKey}))`,
          );
          const holders = await tx
            .select({ id: users.id })
            .from(users)
            .where(
              sql`jsonb_exists(${users.preferences} -> ${prefKey}, ${botId})`,
            );
          if (holders.some((holder) => holder.id !== userId))
            throw new SignInRefusedError(
              "Another person has this switch on for this member.",
              409,
            );
          const mine = await read(userId);
          const current = parseEntry(mine.get(botId));
          if (current && current.loginId !== loginId)
            throw new SignInRefusedError(
              "This member already has a login typed with no card. Switch that off first.",
              409,
            );
          if (current?.state === "turning_off")
            throw new SignInRefusedError(
              "Finish switching it off first: press Switch off again.",
              409,
            );
          for (const [other, value] of mine)
            if (other !== botId && parseEntry(value)?.loginId === loginId)
              throw new SignInRefusedError(
                "This login is already used by another member. One login goes to one member.",
                409,
              );
          const next: NoCardEntry = {
            loginId,
            key: current?.key ?? randomBytes(32).toString("hex"),
            state: "turning_on",
            since: new Date().toISOString(),
          };
          await write(userId, botId, next, tx);
          return next;
        });

        try {
          // A new container, so nothing an earlier command left running or changed is still there.
          await computer.resetComputer(botId, actor);
          await computer.sealComputer(botId, entry.key);
        } catch {
          throw new SignInRefusedError(
            "The computer could not be reset and sealed, so nothing is typed. Commands stay off for this member. Try again, or switch it off.",
            409,
          );
        }
        await write(userId, botId, { ...entry, state: "on" });
        await changed(userId, botId, "no_card_on", login.origin);
      });
    },

    /** Called by the person's route only. The computer is reset before commands come back. */
    async turnOff(
      userId: string,
      actor: ActionActor,
      botId: string,
    ): Promise<void> {
      await alone(botId, async () => {
        const entry = await entryOf(userId, botId);
        if (!entry) throw new SignInRefusedError("This switch is not on.", 404);
        await write(userId, botId, { ...entry, state: "turning_off" });
        try {
          await computer.resetComputer(botId, actor);
          await computer.unsealComputer(botId, entry.key);
        } catch {
          throw new SignInRefusedError(
            "The computer could not be reset, so commands stay off for this member. Try again.",
            409,
          );
        }
        await write(userId, botId, null);
        await changed(userId, botId, "no_card_off", undefined);
      });
    },

    /** The login to type with no card for this member on this site, or null: then the card is shown. */
    async typingFor(userId: string, botId: string, origin: string) {
      const entry = await entryOf(userId, botId);
      if (entry?.state !== "on" || entry.failed) return null;
      const login = await deps.logins.login(userId, entry.loginId);
      // Exactly this origin, and everything asked at the switch asked again.
      if (!login || login.origin !== origin) return null;
      if (
        isPublishedExampleKey(deps.encryptionKey) ||
        noCardSiteRefusal(origin, deps.ownAddresses ?? [])
      )
        return null;
      return { login, key: entry.key, since: entry.since };
    },

    /**
     * The site refused the typed login, so it is not tried again by itself and the account is not locked. One
     * conditional update, on the entry that was typed with: it never brings back one removed meanwhile.
     */
    async noteFailure(
      userId: string,
      botId: string,
      since: string,
    ): Promise<void> {
      const entry = sql`${users.preferences} -> ${prefKey} -> ${botId}::text`;
      await database
        .update(users)
        .set({
          preferences: sql`jsonb_set(${users.preferences}, array[${prefKey}::text, ${botId}::text, 'failed'], 'true'::jsonb)`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(users.id, userId),
            sql`${entry} ->> 'state' = 'on'`,
            sql`${entry} ->> 'since' = ${since}`,
          ),
        );
    },
  };
}
