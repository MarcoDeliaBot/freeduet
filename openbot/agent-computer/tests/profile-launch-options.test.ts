import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const original = { ...process.env };
afterEach(() => {
  for (const name of [
    "COMPUTER_BROWSER_BACKEND",
    "COMPUTER_BROWSER_MODE",
    "COMPUTER_SANDBOX",
    "COMPUTER_LOCAL_BROWSER",
  ]) {
    if (original[name] === undefined) delete process.env[name];
    else process.env[name] = original[name];
  }
});

// The root CI install deliberately excludes this separately deployed package's dependencies.
describe.skipIf(
  !existsSync(join(import.meta.dir, "../node_modules/playwright/package.json")),
)("persistent launch options", () => {
  test.each(["managed", "local-chrome"])(
    "%s passes the runtime to the persistent launcher",
    async (backend) => {
      const { chromium } = await import("playwright");
      process.env.COMPUTER_BROWSER_BACKEND = backend;
      delete process.env.COMPUTER_BROWSER_MODE;
      delete process.env.COMPUTER_SANDBOX;
      const launch = spyOn(
        chromium,
        "launchPersistentContext",
      ).mockImplementation(async () => {
        throw new Error("launch inspected without starting a browser");
      });
      const { createProfiles } = await import(
        `../src/profiles?launch-options=${backend}`
      );
      const root = await mkdtemp(join(tmpdir(), "openbot-launch-options-"));
      const profiles = createProfiles(root);
      try {
        await expect(profiles.page("bot-one")).rejects.toThrow(
          "launch inspected",
        );
        expect(launch).toHaveBeenCalledTimes(1);
        const [directory, options] = launch.mock.calls[0]!;
        expect(directory).toBe(join(root, "bot-one"));
        expect(options?.channel).toBe(
          backend === "managed" ? "chromium" : "chrome",
        );
        // Managed is headed where hosted computers run (Linux) and headless on a developer's machine.
        expect(options?.headless).toBe(
          backend === "managed" && process.platform !== "linux",
        );
        expect(options?.handleSIGINT).toBe(false);
        expect(options?.handleSIGTERM).toBe(false);
        expect(options?.ignoreDefaultArgs).toEqual(["--enable-automation"]);
        // WebRTC stays inside the filter proxy for both (D310: a local Chrome had no such preference).
        expect(
          await Bun.file(
            join(root, "bot-one", "Default", "Preferences"),
          ).text(),
        ).toContain("disable_non_proxied_udp");
        if (backend === "local-chrome") {
          expect(options?.chromiumSandbox).toBe(true);
          expect(options?.args).not.toContain("--password-store=basic");
          expect(options?.args).not.toContain("--no-sandbox");
          // The filter judges loopback too (D310): the browser's loopback is the person's PC on native Windows.
          expect(options?.args).toContain("--proxy-bypass-list=<-loopback>");
        }
      } finally {
        await profiles.closeAll();
        launch.mockRestore();
        await rm(root, { recursive: true, force: true });
      }
    },
  );

  // D314: Microsoft Edge is started with exactly what Chrome is started with: only the channel differs.
  test("a local Edge gets the same launch options as a local Chrome, and the isolation flags", async () => {
    const { chromium } = await import("playwright");
    const seen: Record<string, { channel?: string; options: unknown }> = {};
    for (const browser of ["chrome", "msedge"]) {
      process.env.COMPUTER_BROWSER_BACKEND = "local-chrome";
      process.env.COMPUTER_BROWSER_MODE = "headless";
      process.env.COMPUTER_LOCAL_BROWSER = browser;
      delete process.env.COMPUTER_SANDBOX;
      const launch = spyOn(
        chromium,
        "launchPersistentContext",
      ).mockImplementation(async () => {
        throw new Error("launch inspected without starting a browser");
      });
      const { createProfiles } = await import(
        `../src/profiles?launch-options=edge-${browser}`
      );
      const root = await mkdtemp(join(tmpdir(), "openbot-launch-edge-"));
      const profiles = createProfiles(root);
      try {
        await expect(profiles.page("bot-one")).rejects.toThrow(
          "launch inspected",
        );
        const [directory, options] = launch.mock.calls[0]!;
        expect(directory).toBe(join(root, "bot-one"));
        seen[browser] = { channel: options?.channel, options };
      } finally {
        await profiles.closeAll();
        launch.mockRestore();
        await rm(root, { recursive: true, force: true });
      }
    }
    expect(seen.chrome?.channel).toBe("chrome");
    expect(seen.msedge?.channel).toBe("msedge");
    const { channel: _c, ...chromeOptions } = seen.chrome!.options as Record<
      string,
      unknown
    >;
    const { channel: _e, ...edgeOptions } = seen.msedge!.options as Record<
      string,
      unknown
    >;
    expect(edgeOptions).toEqual(chromeOptions);
    const args = edgeOptions.args as string[];
    for (const flag of [
      "--proxy-bypass-list=<-loopback>",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-sync",
      "--disable-extensions",
    ])
      expect(args).toContain(flag);
    expect(args).not.toContain("--no-sandbox");
    expect(edgeOptions.headless).toBe(true);
    expect(edgeOptions.chromiumSandbox).toBe(true);
  });
});
