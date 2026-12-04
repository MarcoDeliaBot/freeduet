import { expect, test } from "bun:test";
import {
  PROVIDER_ORDER,
  PROVIDER_TEXT,
  providerBlurb,
} from "@/freeduet/engines-providers-text";
import { CATALOGS, SOURCE } from "@/freeduet/i18n/catalogs";

/** D299: the Kimi (Moonshot) card has its one-line text in the app's twelve languages, English the source. */

test("the Kimi card is listed, named as the product and has an English blurb", () => {
  expect(PROVIDER_ORDER).toContain("kimi-api");
  expect(PROVIDER_TEXT["kimi-api"].name).toBe("Kimi (Moonshot)");
  expect(providerBlurb("kimi-api")).toBe("Kimi on your own Moonshot credits.");
});

test("the eleven other languages each have their own text for it, and it names the product and the provider", () => {
  const english = SOURCE["engines.providers.blurb.kimi-api"] as string;
  const codes = Object.keys(CATALOGS);
  expect(codes.length).toBe(11);
  for (const [code, catalog] of Object.entries(CATALOGS)) {
    const text = (catalog as unknown as Record<string, string>)[
      "engines.providers.blurb.kimi-api"
    ];
    expect({ code, own: typeof text === "string" && text.length > 10 }).toEqual(
      { code, own: true },
    );
    expect({ code, same: text === english }).toEqual({ code, same: false });
    expect({
      code,
      names: text.includes("Kimi") && text.includes("Moonshot"),
    }).toEqual({ code, names: true });
  }
});
