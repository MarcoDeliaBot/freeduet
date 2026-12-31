/** D455: which learned skill fits a handed-over task. Pure. Every case names the skill's own language. */
import { describe, expect, test } from "bun:test";
import { matchingSkill } from "../src/freeduet/learned-skills/use";
import { meaningfulWords } from "../src/freeduet/words";

const skill = (title: string, summary: string) => ({
  id: "s",
  versionId: "v",
  slug: "learned-s",
  title,
  summary,
  instructions: "1. Do it.",
});

type Case = {
  language: string;
  title: string;
  summary: string;
  right: string[];
  unrelated: string[];
};

const CASES: Case[] = [
  {
    language: "English",
    title: "Weekly price table",
    summary: "When the person asks for the weekly price table of the shop",
    right: [
      "Make the weekly price table for the shop",
      "I need the price table again, with the new prices",
      "Good morning. Yesterday we spoke about the suppliers and about the window. Before you close today, please put together the price table for this week, then tell me what changed since last time and who must be told.",
    ],
    unrelated: [
      "Find the best hotel in Rome for the weekend",
      "Buy the tickets for the concert",
      "Make a logo for the bakery",
      "Book a table for two at the restaurant",
      "What is the price of a flight to London for the weekend",
    ],
  },
  {
    language: "Italian",
    title: "Tabella prezzi settimanale",
    summary:
      "Quando la persona chiede la tabella dei prezzi della settimana per il negozio",
    right: [
      "Prepara la tabella settimanale dei prezzi per il negozio",
      "Rifai la tabella dei prezzi",
    ],
    unrelated: [
      "trova un hotel a Roma per il fine settimana",
      "compra i biglietti per il concerto della persona che sai",
    ],
  },
  {
    language: "German",
    title: "Wöchentliche Preisliste für den Laden",
    summary: "Wenn die Person die wöchentliche Preisliste für den Laden möchte",
    right: [
      "Bitte erstelle die wöchentliche Preisliste für den Laden",
      "Die Preisliste vom Laden braucht ein Update",
    ],
    unrelated: [
      "Finde ein Hotel in Rom für das Wochenende und sag mir, wann die Person ankommt",
      "Kaufe die Karten für das Konzert",
    ],
  },
  {
    language: "Spanish",
    title: "Tabla semanal de precios",
    summary: "Cuando la persona pide la tabla semanal de precios de la tienda",
    right: [
      "Haz la tabla semanal de precios de la tienda",
      "Actualiza la tabla de precios",
    ],
    unrelated: [
      "Busca un hotel en Roma para el fin de semana",
      "Compra las entradas para el concierto que pide la persona",
    ],
  },
  {
    language: "Russian",
    title: "Еженедельная таблица цен магазина",
    summary: "Когда человек просит еженедельную таблицу цен для магазина",
    right: [
      "Сделай еженедельную таблицу цен для магазина",
      "Обнови таблицу цен нашего магазина",
    ],
    unrelated: [
      "Найди отель в Риме на выходные для этого человека",
      "Купи билеты на концерт, когда будет время",
      "Когда человек просит отель, найди его для поездки",
    ],
  },
  {
    language: "Japanese",
    title: "週次価格表の作成",
    summary: "ユーザーが週次の価格表を依頼したときに使う",
    right: ["今週の週次価格表を作成してください", "週次の価格表を直して"],
    unrelated: [
      "ローマの週末のホテルを探してください",
      "コンサートのチケットを買ってください",
      "パン屋のロゴを作成してください",
      "ユーザーが旅行を依頼したときに使うホテルを探して",
    ],
  },
  {
    language: "Chinese",
    title: "每周价格表",
    summary: "当用户要求商店的每周价格表时",
    right: [
      "请做这个商店的每周价格表",
      "把每周的价格表更新一下，每周价格表要新的",
    ],
    unrelated: [
      "帮我找一家罗马的酒店过周末",
      "请帮我买音乐会的门票",
      "给面包店做一个标志",
      "当用户要求时帮他订酒店",
    ],
  },
];

for (const each of CASES)
  describe(each.language, () => {
    const skills = [skill(each.title, each.summary)];
    test("the right request is matched", () => {
      for (const task of each.right)
        expect([task, matchingSkill(task, skills)?.id]).toEqual([task, "s"]);
    });
    test("an unrelated request is not", () => {
      for (const task of each.unrelated)
        expect([task, matchingSkill(task, skills)]).toEqual([task, null]);
    });
  });

describe("the weights", () => {
  const skills = [
    skill("Customer order refund", "When a refund is asked for an order"),
  ];
  const task = "Call the customer about the order";

  test("two title words of three fit when nothing says which word matters", () => {
    expect(matchingSkill(task, skills)?.id).toBe("s");
  });

  test("they do not when the notes show those two are in nearly everything", () => {
    const notes = Array.from(
      { length: 30 },
      (_, at) => `customer order number ${at}`,
    );
    expect(matchingSkill(task, skills, notes)).toBeNull();
  });
});

describe("D456: a word that means something in the text's own language is kept", () => {
  const kept: Array<[string, string]> = [
    ["Resumen del mes", "mes"],
    ["Uber expense report", "uber"],
    ["Stato degli ordini", "stato"],
    ["War report", "war"],
    ["The report on the war", "war"],
  ];
  test("a function word of another language stays", () => {
    for (const [text, word] of kept)
      expect([text, meaningfulWords(text).includes(word)]).toEqual([
        text,
        true,
      ]);
  });

  test("it goes where the sentence is of the language that lists it", () => {
    expect(meaningfulWords("Ein Bericht über den Umsatz")).toEqual([
      "bericht",
      "umsatz",
    ]);
  });

  test("the words of 'when to use' and of a brief say nothing", () => {
    for (const text of [
      "The person asks, wants and needs",
      "La persona chiede e vuole",
      "La persona pide y quiere",
      "La personne demande",
      "Die Person fragt",
      "Человек просит",
      "ユーザーの依頼",
      "用户要求需要",
    ])
      expect([text, meaningfulWords(text)]).toEqual([text, []]);
  });
});

describe("D456: what is not two words", () => {
  const fits = (title: string, task: string) =>
    matchingSkill(task, [skill(title, "")]) !== null;

  test("another word that only starts alike", () => {
    expect(fits("Contract review", "Review the contrast of the logo")).toBe(
      false,
    );
    expect(fits("Contract review", "Review these contracts")).toBe(true);
    expect(fits("Riepilogo prezzi", "Il riepilogo del prezzo")).toBe(true);
  });

  test("two pairs of one Japanese or Chinese word", () => {
    expect(fits("請求書の作成", "請求書を削除")).toBe(false);
    expect(fits("請求書の作成", "請求書を作成して")).toBe(true);
    expect(fits("会议室预订", "打扫会议室")).toBe(false);
    expect(fits("会议室预订", "预订一个会议室")).toBe(true);
    // One run of characters is one word: all of it has to be there.
    expect(fits("請求書", "請求を確認")).toBe(false);
    expect(fits("每周价格表", "请做每周价格表")).toBe(true);
  });
});

describe("the rules one by one", () => {
  test("a title of one word needs a word of 'when to use' too", () => {
    const skills = [skill("Rechnungen", "Wenn Rechnungen an Kunden gehen")];
    expect(matchingSkill("Prüfe die Rechnungen", skills)).toBeNull();
    expect(matchingSkill("Rechnungen für die Kunden", skills)?.id).toBe("s");
  });

  test("one title word is not enough, however much it weighs", () => {
    const notes = Array.from(
      { length: 30 },
      (_, at) => `customer order number ${at}`,
    );
    expect(
      matchingSkill(
        "A refund, please",
        [skill("Customer order refund", "")],
        notes,
      ),
    ).toBeNull();
  });
});
