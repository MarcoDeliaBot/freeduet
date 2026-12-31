import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { useSkillCommands } from "@/lib/plugins/skill-commands";
import { settleReactWork } from "./settle-react-work";

/** D455: the person's learned skills in a member's `/` menu. */

const realFetch = globalThis.fetch;
beforeAll(() => GlobalRegistrator.register({ url: "http://localhost:3010" }));
afterEach(() => {
  cleanup();
  globalThis.fetch = realFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const granted = (slug: string) => ({
  id: slug,
  slug,
  title: "Own",
  summary: "My own skill",
  instructions: "own words",
});
const learned = {
  slug: "learned-price-table-1a2b3c4d",
  title: "Price table",
  summary: "When the table is asked",
  instructions: "1. Changes first.",
};

function serve(skills = [granted("own-skill")], status = 200) {
  const read: string[] = [];
  globalThis.fetch = (async (url: string) => {
    read.push(String(url));
    if (String(url).includes("/learned-skills/for/"))
      return status === 200
        ? Response.json({ skills: [learned] })
        : Response.json({ error: "no" }, { status });
    return Response.json({ skills, tools: [] });
  }) as unknown as typeof fetch;
  return read;
}

function menu(member: string, options?: { learned?: boolean }) {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <AppLanguageValue language="en">{children}</AppLanguageValue>
    </QueryClientProvider>
  );
  return renderHook(() => useSkillCommands(member, options), { wrapper });
}

test("in a direct chat the learned skill stands beside the others, marked, as a chip with its steps", async () => {
  const read = serve();
  const view = menu("bookkeeper", { learned: true });
  await waitFor(() => expect(view.result.current).toHaveLength(2));
  expect(view.result.current[1]).toEqual({
    id: learned.slug,
    name: learned.slug,
    description: "Learned skill: Price table",
    kind: "chip",
    prompt: learned.instructions,
  });
  expect(read).toContain("/api/freeduet/learned-skills/for/bookkeeper");
});

test("one of the person's own skills with the same name stays, and both can be chosen", async () => {
  serve([granted(learned.slug)]);
  const view = menu("bookkeeper", { learned: true });
  await waitFor(() => expect(view.result.current).toHaveLength(2));
  expect(view.result.current.map((each) => [each.id, each.name])).toEqual([
    [learned.slug, learned.slug],
    [`learned:${learned.slug}`, learned.slug],
  ]);
});

test("where learned skills are not asked for, or refused, the menu is as before", async () => {
  const read = serve();
  const plain = menu("bookkeeper");
  await waitFor(() => expect(plain.result.current).toHaveLength(1));
  expect(read.some((url) => url.includes("learned-skills"))).toBe(false);
  cleanup();
  const refused = serve([granted("own-skill")], 403);
  const view = menu("bookkeeper", { learned: true });
  await waitFor(() =>
    expect(refused.some((url) => url.includes("learned-skills"))).toBe(true),
  );
  await settleReactWork();
  await waitFor(() => expect(view.result.current).toHaveLength(1));
});

test("a list already read for a direct chat is not offered where learned skills are not asked for", async () => {
  serve();
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <AppLanguageValue language="en">{children}</AppLanguageValue>
    </QueryClientProvider>
  );
  const view = renderHook(
    ({ learned }) => useSkillCommands("bookkeeper", { learned }),
    { wrapper, initialProps: { learned: true } },
  );
  await waitFor(() => expect(view.result.current).toHaveLength(2));
  view.rerender({ learned: false });
  expect(view.result.current.map((each) => each.id)).toEqual(["own-skill"]);
});
