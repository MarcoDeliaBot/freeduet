import { afterAll, afterEach, beforeAll, expect, mock, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import type { Snapshot } from "./FirstRun";

let calls: Array<{ command: string; args?: Record<string, unknown> }> = [];
let responses: Record<string, unknown[]> = {};
let listeners: Array<(event: { payload: Snapshot }) => void> = [];

mock.module("@tauri-apps/api/core", () => ({
  invoke: (command: string, args?: Record<string, unknown>) => {
    calls.push({ command, args });
    const queue = responses[command];
    if (!queue || queue.length === 0) return Promise.resolve(null);
    const next = queue.length > 1 ? queue.shift() : queue[0];
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
  },
}));
mock.module("@tauri-apps/api/event", () => ({
  listen: (_name: string, handler: (event: { payload: Snapshot }) => void) => {
    listeners.push(handler);
    return Promise.resolve(() => {
      listeners = listeners.filter((h) => h !== handler);
    });
  },
}));

const { FirstRun, CONNECT_URL, APP_URL } = await import("./FirstRun");

beforeAll(() =>
  GlobalRegistrator.register({
    settings: { navigation: { disableChildPageNavigation: true } },
  }),
);
afterEach(() => {
  cleanup();
  calls = [];
  responses = {};
  listeners = [];
});
afterAll(() => GlobalRegistrator.unregister());

type StepOverride = Partial<Snapshot["steps"][number]>;
function snapshot(
  overrides: Partial<Snapshot> = {},
  steps: Record<string, StepOverride> = {},
): Snapshot {
  const ids: [Snapshot["steps"][number]["id"], string][] = [
    ["check", "Look at this computer"],
    ["source", "Unpack FreeDuet"],
    ["wsl", "Turn on Windows' Linux part (WSL 2) and Ubuntu"],
    ["restart", "Restart Windows, if it asks"],
    ["ubuntu-user", "Create your Ubuntu user"],
    ["freeduet", "Install FreeDuet inside Ubuntu"],
    ["open", 'Open FreeDuet at "Connect your AI"'],
  ];
  return {
    steps: ids.map(([id, title]) => ({
      id,
      title,
      state: "pending",
      detail: "",
      ...steps[id],
    })),
    findings: [],
    admin_prompt: false,
    outcome: null,
    exit_code: null,
    failed_step: null,
    reason: null,
    distro: "Ubuntu-24.04",
    log_path: null,
    ...overrides,
  };
}

const gap = snapshot(
  {
    outcome: "gap",
    exit_code: 2,
    admin_prompt: true,
    findings: [{ area: "Ubuntu", state: "MISSING", detail: "no Ubuntu" }],
  },
  { check: { state: "done" }, source: { state: "done" } },
);

test("it checks first, says the administrator prompt in plain words before the button, and installs on one click", async () => {
  responses.first_run_check = [gap];
  responses.first_run_install = [
    snapshot({ outcome: "restart", exit_code: 4 }),
  ];
  const view = render(<FirstRun installed={false} />);
  await view.findByText(/Windows will ask for your permission once/);
  expect(calls[0]).toEqual({
    command: "first_run_check",
    args: { service: false },
  });
  expect(view.getByText(/never sees your Windows password/)).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Install FreeDuet" }));
  await waitFor(() =>
    expect(calls.some((c) => c.command === "first_run_install")).toBe(true),
  );
  expect(calls.at(-1)?.args).toEqual({ service: false });
});

test("the service is one tick, off until the person ticks it", async () => {
  responses.first_run_check = [gap];
  const view = render(<FirstRun installed={false} />);
  const tick = (await view.findByRole("checkbox")) as HTMLInputElement;
  expect(tick.checked).toBe(false);
  fireEvent.click(tick);
  fireEvent.click(view.getByRole("button", { name: "Install FreeDuet" }));
  await waitFor(() =>
    expect(calls.at(-1)).toEqual({
      command: "first_run_install",
      args: { service: true },
    }),
  );
});

test("a failure shows the step, the reason, one retry for that step and the log file", async () => {
  const failed = snapshot(
    {
      outcome: "stopped",
      exit_code: 1,
      failed_step: "freeduet",
      reason: "Docker is not running and systemd is off.",
      log_path: "C:\\logs\\install-1.log",
    },
    {
      check: { state: "done" },
      wsl: { state: "done" },
      freeduet: {
        state: "failed",
        detail: "Docker is not running and systemd is off.",
      },
    },
  );
  responses.first_run_check = [gap];
  responses.first_run_install = [
    failed,
    snapshot({ outcome: "done", exit_code: 0 }),
  ];
  const view = render(<FirstRun installed={false} />);
  fireEvent.click(
    await view.findByRole("button", { name: "Install FreeDuet" }),
  );
  const alert = await view.findByRole("alert");
  expect(alert.textContent).toContain(
    "Install FreeDuet inside Ubuntu did not finish.",
  );
  expect(alert.textContent).toContain("systemd is off");
  expect(view.getByText(/C:\\logs\\install-1.log/)).toBeTruthy();
  fireEvent.click(view.getByRole("button", { name: "Show the log file" }));
  expect(calls.at(-1)).toEqual({
    command: "first_run_show_log",
    args: { path: "C:\\logs\\install-1.log" },
  });
  fireEvent.click(view.getByRole("button", { name: "Try this step again" }));
  await view.findByText("FreeDuet is installed");
  expect(calls.filter((c) => c.command === "first_run_install")).toHaveLength(
    2,
  );
});

test("an installed FreeDuet is shown with Open FreeDuet, and no install button, no retry and no tick (D289)", async () => {
  responses.first_run_check = [
    snapshot(
      {
        outcome: "already-installed",
        exit_code: 5,
        reason:
          "FreeDuet is already installed in Ubuntu on this computer (a container named freeduet-server-1).",
        findings: [
          {
            area: "FreeDuet",
            state: "FOUND",
            detail:
              "already installed in Ubuntu: a container named freeduet-server-1",
          },
        ],
      },
      { check: { state: "done" }, freeduet: { state: "skipped" } },
    ),
  ];
  const view = render(<FirstRun installed={false} />);
  await view.findByText(/already installed in Ubuntu on this computer/);
  const open = view.getByText("Open FreeDuet").closest("a");
  expect(open?.getAttribute("href")).toBe(APP_URL);
  expect(view.queryByRole("button", { name: "Install FreeDuet" })).toBeNull();
  expect(
    view.queryByRole("button", { name: "Try this step again" }),
  ).toBeNull();
  expect(view.queryByRole("checkbox")).toBeNull();
  expect(calls.some((c) => c.command === "first_run_install")).toBe(false);
  expect(
    view.getByRole("button", {
      name: "FreeDuet is already installed on this computer",
    }),
  ).toBeTruthy();
});

test("a failed check retries the check, not the install", async () => {
  responses.first_run_check = [
    snapshot(
      {
        outcome: "stopped",
        exit_code: 1,
        failed_step: "check",
        reason: "Virtualisation is off.",
      },
      { check: { state: "failed", detail: "Virtualisation is off." } },
    ),
  ];
  const view = render(<FirstRun installed={false} />);
  fireEvent.click(
    await view.findByRole("button", { name: "Try this step again" }),
  );
  await waitFor(() =>
    expect(calls.filter((c) => c.command === "first_run_check")).toHaveLength(
      2,
    ),
  );
  expect(calls.some((c) => c.command === "first_run_install")).toBe(false);
});

test("the restart is said in words and Check again carries on after it", async () => {
  responses.first_run_check = [
    snapshot(
      { outcome: "restart", exit_code: 4 },
      {
        wsl: { state: "done" },
        restart: {
          state: "waiting",
          detail: "Restart Windows, then open FreeDuet again.",
        },
      },
    ),
  ];
  const view = render(<FirstRun installed={false} />);
  await view.findByText(/Restart Windows now/);
  expect(view.queryByRole("button", { name: "Install FreeDuet" })).toBeNull();
  fireEvent.click(view.getByRole("button", { name: "Check again" }));
  await waitFor(() =>
    expect(calls.filter((c) => c.command === "first_run_check")).toHaveLength(
      2,
    ),
  );
});

test("the Ubuntu user step opens Ubuntu's own window and never asks for a password itself", async () => {
  responses.first_run_check = [
    snapshot(
      { outcome: "person-step", exit_code: 3 },
      { "ubuntu-user": { state: "waiting", detail: "Open Ubuntu" } },
    ),
  ];
  const view = render(<FirstRun installed={false} />);
  fireEvent.click(await view.findByRole("button", { name: "Open Ubuntu" }));
  expect(calls.at(-1)).toEqual({
    command: "first_run_open_ubuntu",
    args: { distro: "Ubuntu-24.04" },
  });
  expect(view.container.querySelector("input[type=password]")).toBeNull();
  expect(view.container.querySelector("input[type=text]")).toBeNull();
  fireEvent.click(
    view.getByRole("button", { name: "I created my user: continue" }),
  );
  await waitFor(() => expect(calls.at(-1)?.command).toBe("first_run_install"));
});

test("a finished install says so and offers the Connect your AI page", async () => {
  responses.first_run_check = [gap];
  responses.first_run_install = [snapshot({ outcome: "done", exit_code: 0 })];
  const view = render(<FirstRun installed={false} />);
  fireEvent.click(
    await view.findByRole("button", { name: "Install FreeDuet" }),
  );
  await view.findByText("FreeDuet is installed");
  const link = view.getByRole("link", { name: "Open FreeDuet" });
  expect(link.getAttribute("href")).toBe(CONNECT_URL);
  expect(CONNECT_URL.endsWith("/settings/connect")).toBe(true);
});

test("an installed computer opens on the ready card and checks nothing until asked", async () => {
  const view = render(<FirstRun installed={true} />);
  await view.findByText("FreeDuet is installed");
  expect(calls).toEqual([]);
  responses.first_run_check = [gap];
  fireEvent.click(
    view.getByRole("button", { name: "Check this computer again" }),
  );
  await view.findByText(/Windows will ask for your permission once/);
});

test("the steps follow the script's lines as they arrive", async () => {
  responses.first_run_check = [gap];
  const view = render(<FirstRun installed={false} />);
  await view.findByRole("button", { name: "Install FreeDuet" });
  expect(listeners.length).toBeGreaterThan(0);
  act(() =>
    listeners[0]({
      payload: snapshot(
        {},
        { wsl: { state: "running", detail: "Install WSL" } },
      ),
    }),
  );
  expect(view.getByText("Install WSL")).toBeTruthy();
  expect(view.getByText("Working")).toBeTruthy();
});

test("a newer bundled FreeDuet offers Update, which runs the install and keeps the ready card otherwise", async () => {
  responses.first_run_install = [snapshot({ outcome: "done", exit_code: 0 })];
  const view = render(<FirstRun installed={true} updateAvailable={true} />);
  await view.findByText("FreeDuet is installed");
  fireEvent.click(view.getByText("Update FreeDuet"));
  await waitFor(() =>
    expect(calls.some((c) => c.command === "first_run_install")).toBe(true),
  );
  await view.findByText("FreeDuet is installed");
});

test("no Update button when the bundle is not newer", async () => {
  const view = render(<FirstRun installed={true} />);
  await view.findByText("FreeDuet is installed");
  expect(view.queryByText("Update FreeDuet")).toBeNull();
});
