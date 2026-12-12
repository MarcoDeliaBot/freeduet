/**
 * D319: the preview screenshots of the settings pages in one frame (proposal C). Run by hand (not part of `bun test`):
 *
 *   cd openbot/app
 *   bun run generate:app-config   # from openbot/
 *   APP_PORT=3419 bun --bun node_modules/vite/bin/vite.js &
 *   PLAYWRIGHT_BROWSERS_PATH=/tmp/pn-pw-browsers bun tests/browser/d319-preview.ts http://127.0.0.1:3419 [out-dir]
 *
 * It opens the REAL app (shell, router, pages) in a browser and answers every `/api/` call with mocked data
 * (a signed-in administrator, a team of four, empty lists): no server runs. Pages that read data the mock does not
 * have show their empty state. Writes `<out-dir>/<page>-<1440|390>.png` (Italian, light, 1440x900 and 390x844).
 */
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(join(import.meta.dir, "../../../package.json"));
const { chromium } =
  require("playwright-core") as typeof import("playwright-core");

const base = process.argv[2] ?? "http://127.0.0.1:3419";
const out = process.argv[3] ?? "/tmp/d319-preview";
// D339: the security pages are in the frame too, so they are measured with the rest.

const PAGES: [string, string][] = [
  ["settings-home", "/settings"],
  ["engines", "/admin/engines"],
  ["members", "/bots"],
  ["connections", "/connections"],
  ["dashboard", "/dashboard"],
  ["team-dashboard", "/team-dashboard"],
  ["notifications", "/settings/notifications"],
  ["security-approvals", "/settings/approvals"],
  ["security-passwords", "/settings/passwords"],
  ["security-admin-approvals", "/admin/approvals"],
  ["security-credentials", "/admin/credentials"],
  ["security-boundaries", "/admin/boundaries"],
  ["chat", "/"],
];

const user = {
  id: "u1",
  email: "person@example.test",
  name: "Persona",
  image: null,
  role: "admin",
  onboarding: { step: 5, completedAt: "2026-12-01T00:00:00Z" },
};
const team: [string, string][] = [
  ["freeduet", "Iris"],
  ["creator", "Leo"],
  ["inbox", "Otto"],
  ["writer", "Wren"],
];
const agents = team.map(([id, name]) => ({
  id,
  name,
  title: "",
  roleDescription: "",
  avatarSeed: id,
  visibility: "public",
  endpoint: null,
  builtIn: true,
  hasAuth: false,
  hasCallbackToken: false,
  hidden: false,
  pinned: false,
  systemOwned: false,
  canManage: true,
  mine: true,
}));

const counts = (input: number, output: number) => ({
  turns: 3,
  reportedTurns: 3,
  inputTokens: input,
  outputTokens: output,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  seconds: 12,
});
const engine = (id: string, name: string, kind: string) => ({
  id,
  name,
  kind,
  state: "ready",
  until: null,
  refusal: null,
});
const card = (id: string, tag: string, over: Record<string, unknown> = {}) => ({
  id,
  tag,
  enabled: false,
  baseUrl: `https://api.${id}.test/v1`,
  model: "",
  keySaved: false,
  needsKey: tag !== "local",
  cloud: tag !== "local",
  forMembers: false,
  forAssistants: tag !== "paid",
  blocked: tag === "paid" ? "paid" : null,
  addressFixed: true,
  useFor: null,
  ...over,
});
const chain = (...ids: string[]) => ({
  chain: ids,
  leftOut: [],
  mode: "automatic",
  fileMode: "automatic",
  chosen: false,
  pin: null,
  ownOrder: false,
  recommendedChain: ids,
});
const enginesReading = {
  reason: null,
  engines: [
    engine("claude-code", "Claude Code", "cli"),
    engine("ollama-member", "Ollama", "anthropic-compatible"),
    engine("groq-assist", "Groq", "openai-compatible"),
  ],
  providers: [
    card("ollama", "local", {
      enabled: true,
      model: "qwen2.5:7b",
      forMembers: true,
      addressFixed: false,
    }),
    card("groq", "free", {
      enabled: true,
      keySaved: true,
      model: "llama-3.1-8b-instant",
    }),
    card("google", "free"),
    card("anthropic-api", "paid"),
  ],
  members: team.map(([id], index) => ({
    id,
    ...chain("claude-code", index % 2 ? "ollama-member" : "groq-assist"),
  })),
  choices: { state: "ok" },
  canChange: true,
  cannotChange: null,
};
const enginesUsage = {
  reason: null,
  timezone: "UTC",
  windowDays: 7,
  rows: [
    {
      member: "freeduet",
      engine: "claude-code",
      class: "login",
      today: counts(9800, 4100),
      week: counts(40000, 20000),
    },
    {
      member: "inbox",
      engine: "groq-assist",
      class: "free_cloud",
      today: counts(2200, 600),
      week: counts(9000, 3000),
    },
  ],
  engines: [
    {
      member: null,
      engine: "groq-assist",
      class: "free_cloud",
      today: counts(2200, 600),
      week: counts(9000, 3000),
    },
    {
      member: null,
      engine: "ollama-member",
      class: "local",
      today: counts(1500, 700),
      week: counts(4000, 2000),
    },
  ],
  problem: false,
};

/** Lists the pages map over: an empty list, not an empty object. */
const LISTS = new Set([
  "/api/identity/links",
  "/api/identity/providers",
  "/api/openduet/tasks",
  "/api/settings-changes",
  "/api/sandboxed/published",
  "/api/freeduet/work-status",
  "/api/admin/audit-events",
]);

const answer = (path: string): unknown => {
  if (path === "/api/me") return { user, remote: false };
  if (path === "/api/agents") return { agents };
  if (path === "/api/bots/attention") return { bots: [] };
  if (path === "/api/plugins/mail-rules") return { rules: [] };
  if (path === "/api/capabilities") return { authProviders: [] };
  if (path === "/api/plugins")
    return {
      catalogue: [],
      servers: [],
      skills: [],
      composioConfigured: false,
      botsMayCallBack: false,
    };
  if (path === "/api/plugins/connections") return { connections: [] };
  if (path === "/api/channels") return { channels: [], nextCursor: null };
  if (path === "/api/delivery")
    return {
      bindings: [],
      devices: [],
      deliveries: [],
      available: { slack: false, teams: false, sms: false, push: false },
    };
  if (path === "/api/approvals") return { requests: [] };
  if (path === "/api/freeduet/engines") return enginesReading;
  if (path === "/api/freeduet/engines/usage") return enginesUsage;
  // D339: the security pages.
  if (path === "/api/approvals/full-access") return { bots: {}, recent: [] };
  if (path === "/api/computers/policy")
    return {
      policy: {
        mode: "enforce",
        deny: ['intent == "type" && contains(element.name, "password")'],
        allow: ["true"],
      },
    };
  if (path === "/api/admin/credentials")
    return {
      credentials: [
        {
          id: "c1",
          kind: "model",
          provider: "OpenAI",
          keyId: "production",
          metadata: {},
          revokedAt: null,
        },
      ],
    };
  if (path === "/api/passwords")
    return {
      passwordManager: true,
      logins: [
        {
          id: "p1",
          origin: "https://example.test",
          username: "persona",
          lastUsedAt: null,
        },
      ],
    };
  if (LISTS.has(path)) return [];
  return {};
};

/** Pages in the shared frame: their h1 must sit at the same top and left edge. */
const SETTINGS_LABELS = new Set([
  "settings-home",
  "engines",
  "members",
  "connections",
  "dashboard",
  "team-dashboard",
  "notifications",
  "security-approvals",
  "security-passwords",
  "security-admin-approvals",
  "security-credentials",
  "security-boundaries",
]);
const measured: {
  width: string;
  label: string;
  h1Top: number | null;
  h1Left: number | null;
  cardLeft: number | null;
}[] = [];
const browser = await chromium.launch();
for (const [width, height, name, touch] of [
  [1440, 900, "1440", false],
  [390, 844, "390", true],
] as const) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: "light",
    locale: "it-IT",
    hasTouch: touch,
    isMobile: touch,
  });
  await context.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(answer(path)),
    });
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => console.log("pageerror", error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("TypeError"))
      console.log(
        message
          .text()
          .split("\n")
          .slice(0, message.text().includes("filter") ? 12 : 2)
          .join("\n"),
      );
  });
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = "cpk-web-inspector{display:none!important}";
    document.addEventListener("DOMContentLoaded", () =>
      document.head.appendChild(style),
    );
  });
  for (const [label, path] of PAGES) {
    console.log(label);
    await page.goto(`${base}${path}`);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}/${label}-${name}.png` });
    if (SETTINGS_LABELS.has(label)) {
      const box = await page.evaluate(() => {
        const h1 = document.querySelector(".fdf h1");
        const card = [
          ...document.querySelectorAll(
            ".fdf [class*='rounded'][class*='border'], .fdf .fde-card, .fdf .fd-dash-kpis > *, .fdf .fdh-group, .fdf .fd-td-seg",
          ),
        ].find((element) => !element.matches("button, a, [role='button']"));
        return {
          h1Top: h1?.getBoundingClientRect().top ?? null,
          h1Left: h1?.getBoundingClientRect().left ?? null,
          cardLeft: card?.getBoundingClientRect().left ?? null,
        };
      });
      console.log("measure", name, label, JSON.stringify(box));
      measured.push({ width: name, label, ...box });
    }
  }
  await context.close();
}
await browser.close();

for (const width of ["1440", "390"]) {
  const rows = measured.filter((row) => row.width === width);
  for (const key of ["h1Top", "h1Left"] as const) {
    const values = rows.map((row) => row[key] ?? Number.NaN);
    if (
      values.some(Number.isNaN) ||
      Math.max(...values) - Math.min(...values) > 2
    ) {
      console.error(`FAIL ${width}: ${key} differs between pages`, values);
      process.exitCode = 1;
    }
  }
}
