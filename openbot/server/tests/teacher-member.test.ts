import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

/**
 * D320: Sofia, the teacher, as the package writes her. The text part only: her prompt says what she never does, her
 * own four skills are in the file and credited, the team lists name her, the app may read her replies aloud with a local voice (D321), and she has no drawing yet.
 */

const root = join(import.meta.dir, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const agents = (
  parse(read("examples/freeduet/agents.yaml")) as {
    agents: { id: string; system_prompt: string; skills?: string[] }[];
  }
).agents;
const skills = (
  parse(read("examples/freeduet/skills.yaml")) as {
    skills: { slug: string; instructions: string; tools?: string[] }[];
  }
).skills;
const flat = (id: string) =>
  String(agents.find((agent) => agent.id === id)?.system_prompt ?? "").replace(
    /\s+/g,
    " ",
  );

const SOFIA_SKILLS = [
  "mastery-tutor",
  "language-tutor",
  "spaced-review",
  "blind-spots",
  "diagram", // D439, ours and shared with Ada and Vera
];

describe("Sofia's prompt", () => {
  const sofia = flat("teacher");

  test("she exists, holds the five skills and keeps her files under learn/", () => {
    expect(agents.find((agent) => agent.id === "teacher")?.skills).toEqual(
      SOFIA_SKILLS,
    );
    for (const file of [
      "profile.md",
      "plan.md",
      "sessions.md",
      "cards.md",
      "concepts.md",
    ])
      expect(sofia).toContain(file);
    expect(sofia).toContain("learn/<topic>/");
  });

  test("she never grades for a school or an exam, never decides admissions and never does the homework", () => {
    expect(sofia).toContain(
      "You never give an official grade, a mark or a certificate",
    );
    expect(sofia).toContain("admitted to a school or a job");
    expect(sofia).toContain("You never do the homework");
    expect(sofia).toContain(
      "you show a full solution only after they have tried",
    );
  });

  test("she says what she keeps, and for a quiz says the count, grades the answer and sets the next review date (D335)", () => {
    expect(sofia).toContain(
      "keep a learner profile and a plan in your own files, in the language they read best",
    );
    expect(sofia).toContain("say how many cards are due");
    expect(sofia).toContain("grade the person's own answer");
    expect(sofia).toContain("set each card's next review date in cards.md");
  });

  test("she works with adults only and asks a child for nothing", () => {
    expect(sofia).toContain("FreeDuet is made for adults");
    expect(sofia).toContain("do not ask for their age");
  });

  test("she keeps speaking turns short and never promises a voice she cannot see (D321)", () => {
    expect(sofia).toContain(
      "end each turn with exactly one question, about one thing",
    );
    expect(sofia).toContain("with one correction at a time");
    expect(sofia).toContain("you cannot know whether it is on");
    expect(sofia).toContain("never promise that they will hear you");
    expect(sofia).toContain("You never hear the person's voice");
  });
});

describe("Sofia's skills", () => {
  test("each exists once, needs no tool of its own, and is credited or says it was written for FreeDuet", () => {
    for (const slug of SOFIA_SKILLS) {
      const found = skills.filter((skill) => skill.slug === slug);
      expect(found).toHaveLength(1);
      expect(found[0]?.tools).toEqual([]);
      expect(found[0]?.instructions).not.toContain("${");
      expect(found[0]?.instructions).toMatch(/MIT|written for FreeDuet/i);
    }
  });

  test("NOTICE.md credits the three MIT sources and says the language tutor is written for FreeDuet", () => {
    const notice = read("../NOTICE.md");
    for (const source of [
      "sanyuan0704/sanyuan-skills",
      "NousResearch/hermes-agent",
      "RoundTable02/tutor-skills",
    ])
      expect(notice).toContain(source);
    expect(notice).toContain("language-tutor");
  });
});

describe("the team lists", () => {
  test("Iris sends learning and languages to Sofia, and Leo no longer lists her as a pack member", () => {
    expect(flat("freeduet")).toContain(
      "language practice and any request to explain or teach how something works to Sofia",
    );
    expect(flat("creator")).toContain(
      "Sofia, teacher (self-study only; never official grades)",
    );
    expect(flat("creator")).not.toContain("academic folder");
  });
});
