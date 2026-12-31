import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { SignInForm } from "@/components/passwords/sign-in-form";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";
import { queryClient } from "@/query-client";
import { Route as PasswordsRoute } from "@/routes/_authed/settings/passwords";
import { settleReactWork } from "./settle-react-work";

/**
 * D474: the private sign-in form says why a saved login is not used on an http address, warns before saving
 * under the published example key, and no language's text promises that a member never sees a password.
 */

beforeAll(() => GlobalRegistrator.register());
const originalFetch = global.fetch;
afterEach(() => {
  cleanup();
  queryClient.clear();
  global.fetch = originalFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

function form(extra: Record<string, unknown>) {
  const state = {
    id: "request-1",
    botId: "default",
    origin: "https://portal.example",
    reason: null,
    status: "pending",
    method: null,
    outcome: null,
    toolCallId: null,
    controlRequestId: null,
    createdAt: "2026-10-12T10:00:00Z",
    expiresAt: "2026-10-12T10:15:00Z",
    resolvedAt: null,
    passwordManager: true,
    secureSite: true,
    exampleKey: false,
    savedLogins: [] as { id: string; username: string }[],
    ...extra,
  };
  global.fetch = Object.assign(async () => Response.json(state), {
    preconnect: originalFetch.preconnect,
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SignInForm requestId="request-1" />
    </QueryClientProvider>,
  );
}

const HTTPS_ONLY = /used on https addresses only/;
const EXAMPLE_KEY = /still uses the public example key/;

test("on an http address no saved login is offered and nothing can be saved, with the reason", async () => {
  const tree = form({
    origin: "http://intranet.example",
    secureSite: false,
    savedLogins: [{ id: "l1", username: "alice" }],
  });
  await tree.findByLabelText("Password");
  expect(tree.getByText(HTTPS_ONLY)).toBeDefined();
  expect(
    tree.queryByRole("button", { name: "Confirm and sign in" }),
  ).toBeNull();
  expect(tree.queryByLabelText("Save to Passwords")).toBeNull();
});

test("under the published example key there is no save box, and the warning says why (D481)", async () => {
  const tree = form({ exampleKey: true });
  await waitFor(() => expect(tree.getByText(EXAMPLE_KEY)).toBeDefined());
  expect(tree.queryByText("Save to Passwords")).toBeNull();
});

test("neither line is shown on an https site with a key of its own", async () => {
  const tree = form({});
  await tree.findByLabelText("Password");
  expect(tree.queryByText(HTTPS_ONLY)).toBeNull();
  expect(tree.queryByText(EXAMPLE_KEY)).toBeNull();
});

test("the Passwords page lists an http login, says why it is not used, and warns about the key", async () => {
  global.fetch = Object.assign(
    async () =>
      Response.json({
        passwordManager: true,
        exampleKey: true,
        logins: [
          {
            id: "l1",
            origin: "http://intranet.example",
            username: "alice",
            createdAt: "2026-10-12T10:00:00Z",
            updatedAt: "2026-10-12T10:00:00Z",
            lastUsedAt: null,
            usable: false,
          },
        ],
      }),
    { preconnect: originalFetch.preconnect },
  );
  const Page = PasswordsRoute.options.component as () => ReactNode;
  const tree = render(
    <QueryClientProvider client={queryClient}>
      <Page />
    </QueryClientProvider>,
  );
  await tree.findByText("http://intranet.example");
  expect(tree.getByText(HTTPS_ONLY)).toBeDefined();
  expect(tree.getByText(EXAMPLE_KEY)).toBeDefined();
  expect(
    tree.getByLabelText("Delete login for http://intranet.example"),
  ).toBeDefined();
});

/** A piece of each language's old sentence that promised more than can be kept. */
const OLD_PROMISES: Record<string, [description: string, goesIn: string]> = {
  en: ["never see them", "only learns whether"],
  it: ["non li vedono mai", "viene solo a sapere"],
  de: ["sehen sie nie", "erfährt nur"],
  es: ["nunca los ven", "solo sabe si"],
  fr: ["ne les voient jamais", "apprend seulement"],
  pt: ["nunca os veem", "só fica sabendo"],
  pl: ["nigdy ich nie widzą", "dowiaduje się tylko"],
  ru: ["никогда не видят", "узнаёт только"],
  tr: ["asla görmez", "yalnızca işe yarayıp"],
  ja: ["アシスタントには見えず", "うまくいったかどうかだけ"],
  ko: ["절대 보지 못", "성공했는지 여부만"],
  zh: ["永远看不到", "只会知道是否成功"],
};

test("no language still says a member never sees a password", () => {
  const all = { ...CATALOGS, en: SOURCE };
  expect(Object.keys(OLD_PROMISES).sort()).toEqual(Object.keys(all).sort());
  for (const [language, [description, goesIn]] of Object.entries(
    OLD_PROMISES,
  )) {
    const catalog = all[language as keyof typeof all] as typeof SOURCE;
    expect(catalog["passwords.description"]).not.toContain(description);
    expect(catalog["member.pw.goesIn"]).not.toContain(goesIn);
  }
});
