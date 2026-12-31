import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { questionResponseMessage } from "../src/approvals/questions";

/*
 * D453: agent-freeduet reads no approval of a lesson in the person's answer to a Bot's question, which holds
 * the Bot's (or a colleague's) own words. It knows the answer by its first words and by its message id. Both
 * suites read one file of the server's real strings, so neither side can change them alone.
 */

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const fixture = JSON.parse(
  read("../../agent-freeduet/tests/fixtures/question_response_cases.json"),
) as {
  idPrefix: string;
  cases: {
    name: string;
    question: string;
    askedBy: string | null;
    response: string;
    content: string;
  }[];
};

describe("the person's answer, as agent-freeduet reads it", () => {
  for (const { name, question, askedBy, response, content } of fixture.cases)
    test(name, () => {
      expect(
        questionResponseMessage(
          {
            actorId: "p",
            botId: "b",
            threadId: "t",
            runId: "r",
            question,
            mode: "completed_question",
            ...(askedBy ? { askedBy } : {}),
          },
          response,
          "m",
        ).content,
      ).toBe(content);
    });

  test("the first words and the message id are the ones it knows", () => {
    const origin = read("../../agent-freeduet/freeduet/origin.py");
    const words = origin.match(/^QUESTION_RESPONSE = "([^"]+)"$/m)?.[1];
    expect(words).toBeDefined();
    for (const { content } of fixture.cases)
      expect(content.startsWith(words ?? "-")).toBe(true);
    expect(
      origin.match(/^QUESTION_RESPONSE_ID_PREFIX = "([^"]+)"$/m)?.[1],
    ).toBe(fixture.idPrefix);
    for (const path of [
      "../src/approvals/person-response-sweep.ts",
      "../src/openduet/task-store.ts",
    ])
      expect(read(path)).toContain(`\`${fixture.idPrefix}$\{`);
  });
});
