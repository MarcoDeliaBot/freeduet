import { describe, expect, test } from "bun:test";
import { guessLanguage, plainLines, speakableChunks } from "./chunks";

const both = { languages: ["en", "it", "es", "fr", "pt"], appLanguage: "en" };

describe("plainLines", () => {
  test("strips bold, headings, list marks and keeps link text", () => {
    const lines = plainLines(
      "## Title\n**Bold** and [a link](https://example.com/x).\n- first item\n1. second item\n> quoted",
    );
    expect(lines).toEqual([
      "Title",
      "Bold and a link.",
      "first item",
      "second item",
      "quoted",
    ]);
  });

  test("drops code blocks (even unclosed), URLs, tables and images", () => {
    const lines = plainLines(
      "Before.\n```ts\nconst x = 1;\n```\nSee https://example.com/a?b=1 now.\n| a | b |\n![pic](x.png)\nTail\n```\nnever closed",
    );
    expect(lines).toEqual(["Before.", "See now.", "Tail"]);
  });
});

describe("guessLanguage", () => {
  test("Italian against English", () => {
    expect(
      guessLanguage("Come stai oggi? Io sono molto contento di vederti.", [
        "en",
        "it",
      ]),
    ).toBe("it");
    expect(
      guessLanguage("How are you today? I am very happy to see you.", [
        "en",
        "it",
      ]),
    ).toBe("en");
  });
  test("D324: the Italian sentence the Listen button read in Portuguese is Italian", () => {
    const sentence =
      "Prossimo passo: Dimmi se vuoi che passi a Sofia una spiegazione passo passo, o quale uso approfondire (gaming, intelligenza artificiale, montaggio video).";
    const all = ["en", "it", "es", "fr", "pt"];
    expect(guessLanguage(sentence, all)).toBe("it");
    expect(guessLanguage(sentence, all, "en")).toBe("it");
    const chunks = speakableChunks(`Ecco come funziona.\n\n${sentence}`, {
      languages: all,
      appLanguage: "it",
    });
    expect(chunks.every((c) => c.lang === "it")).toBe(true);
  });
  test("D324: a word shared by two languages gives no point", () => {
    expect(guessLanguage("a o se e", ["it", "pt", "es"])).toBeNull();
  });
  test("D324: a different language needs a lead of two over the current one", () => {
    // One English word (the) against an Italian current language: no switch.
    expect(guessLanguage("the casa", ["en", "it"], "it")).toBeNull();
    expect(guessLanguage("the weather is very nice", ["en", "it"], "it")).toBe(
      "en",
    );
  });
  test("D324: a clearly Portuguese sentence is still Portuguese", () => {
    const all = ["en", "it", "es", "fr", "pt"];
    const sentence = "Eu não sei onde está o meu livro, você pode me ajudar?";
    expect(guessLanguage(sentence, all)).toBe("pt");
    expect(guessLanguage(sentence, all, "it")).toBe("pt");
  });
  test("D324: English, Spanish and French sentences are still found", () => {
    const all = ["en", "it", "es", "fr", "pt"];
    expect(guessLanguage("Can you tell me what this is about?", all)).toBe(
      "en",
    );
    expect(
      guessLanguage(
        "No sé dónde está el libro, pero quiero que me ayudes.",
        all,
      ),
    ).toBe("es");
    expect(
      guessLanguage(
        "Je ne sais pas où est mon livre, vous pouvez m'aider ?",
        all,
      ),
    ).toBe("fr");
  });
  test("no clear winner is null", () => {
    expect(guessLanguage("Okay", ["en", "it"])).toBeNull();
    expect(guessLanguage("12345", ["en", "it"])).toBeNull();
  });
});

describe("speakableChunks", () => {
  test("mixed Italian and English sentences get their own voice", () => {
    const chunks = speakableChunks(
      "Ciao, oggi facciamo una lezione di inglese. Say it with me: the weather is very nice today. Adesso tocca a te, non è difficile.",
      { languages: ["en", "it"], appLanguage: "it" },
    );
    expect(chunks.map((c) => c.lang)).toEqual(["it", "en", "it"]);
    expect(chunks[1].text).toContain("weather");
  });

  test("a tie goes to the previous sentence, the first to the app language", () => {
    const chunks = speakableChunks("Okay. Ciao a tutti, come va?", {
      languages: ["en", "it"],
      appLanguage: "it",
    });
    expect(chunks[0].lang).toBe("it");
    const second = speakableChunks("How are you today? Okay.", {
      languages: ["en", "it"],
      appLanguage: "it",
    });
    expect(second.map((c) => c.lang)).toEqual(["en", "en"]);
  });

  test("the first chunk is one sentence; later ones of one language are joined; none passes 600", () => {
    const sentence = "This is the sentence that you will say with me today. ";
    const chunks = speakableChunks(sentence.repeat(30), both);
    expect(chunks[0].text).toBe(sentence.trim());
    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks)
      expect(chunk.text.length).toBeLessThanOrEqual(600);
  });

  test("D324: a short Italian reply after an Italian app language stays Italian", () => {
    const all = ["en", "it", "es", "fr", "pt"];
    const chunks = speakableChunks("Sì, a dopo. Va bene, se vuoi.", {
      languages: all,
      appLanguage: "it",
    });
    expect(chunks.every((c) => c.lang === "it")).toBe(true);
  });

  test("a very long sentence is cut", () => {
    const chunks = speakableChunks(
      `${"the word and the other word ".repeat(60)}end.`,
      both,
    );
    for (const chunk of chunks)
      expect(chunk.text.length).toBeLessThanOrEqual(500);
    expect(chunks.length).toBeGreaterThan(1);
  });

  test("nothing to say, or no voice languages, is no chunks", () => {
    expect(speakableChunks("```\ncode\n```\nhttps://x.org", both)).toEqual([]);
    expect(
      speakableChunks("Hello there.", { languages: [], appLanguage: "en" }),
    ).toEqual([]);
  });
});
