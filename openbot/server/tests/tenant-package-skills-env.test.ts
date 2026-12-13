import { afterEach, describe, expect, test } from "bun:test";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadTenantPackage } from "../src/tenant-package";

/**
 * D342: `skills.yaml` is read as written. A skill body is text a model reads, so a `${NAME}` in it
 * is never replaced by an environment value (an API key would reach a model), and an unset one never
 * throws. Every other package file still expands and still throws on an unset name.
 */

// Built at run time: no secret-like literal in the repository.
const SET_NAME = "FD_D342_SET_VALUE";
const SET_VALUE = ["value", "that", "must", "not", "leak"].join("-");
const touched: string[] = [];

afterEach(async () => {
  delete process.env[SET_NAME];
  delete process.env.FD_D342_NOT_SET;
  for (const directory of touched.splice(0)) {
    await rm(directory, { recursive: true, force: true });
  }
});

async function packageWith(skillBody: string, agentsSuffix = "") {
  const directory = await mkdtemp(join(tmpdir(), "openbot-package-"));
  touched.push(directory);
  await cp(
    fileURLToPath(new URL("../../examples/fintech", import.meta.url)),
    directory,
    { recursive: true },
  );
  const path = join(directory, "skills.yaml");
  const probe = [
    "  - slug: probe",
    "    title: Probe",
    "    summary: One line.",
    "    tools: []",
    "    instructions: |",
    ...skillBody.split("\n").map((line) => `      ${line}`),
    "",
  ].join("\n");
  await writeFile(path, `${await readFile(path, "utf8")}\n${probe}`, "utf8");
  if (agentsSuffix) {
    const path = join(directory, "agents.yaml");
    await writeFile(
      path,
      (await readFile(path, "utf8")) + agentsSuffix,
      "utf8",
    );
  }
  return directory;
}

describe("skills.yaml is not expanded", () => {
  test("a body with an unset name loads and keeps the text", async () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the text under test is a literal ${NAME} in a package file
    const directory = await packageWith("Use ${FD_D342_NOT_SET} as is.");
    const loaded = await loadTenantPackage(directory);
    const skill = loaded.skills.find((s) => s.slug === "probe");
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the text under test is a literal ${NAME} in a package file
    expect(skill?.instructions).toContain("Use ${FD_D342_NOT_SET} as is.");
  });

  test("a body naming a set variable keeps the literal and never carries the value", async () => {
    process.env[SET_NAME] = SET_VALUE;
    const directory = await packageWith(`Key is \${${SET_NAME}} here.`);
    const loaded = await loadTenantPackage(directory);
    const skill = loaded.skills.find((s) => s.slug === "probe");
    expect(skill?.instructions).toContain(`\${${SET_NAME}}`);
    expect(JSON.stringify(loaded)).not.toContain(SET_VALUE);
  });

  test("agents.yaml still expands a set name and still throws on an unset one", async () => {
    process.env[SET_NAME] = SET_VALUE;
    const set = await packageWith("plain", `\n# marker \${${SET_NAME}}\n`);
    await expect(loadTenantPackage(set)).resolves.toBeDefined();
    // biome-ignore lint/suspicious/noTemplateCurlyInString: the text under test is a literal ${NAME} in a package file
    const unset = await packageWith("plain", "\n# marker ${FD_D342_NOT_SET}\n");
    await expect(loadTenantPackage(unset)).rejects.toThrow(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the text under test is a literal ${NAME} in a package file
      "agents.yaml refers to ${FD_D342_NOT_SET}",
    );
  });
});
