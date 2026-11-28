import type { AppLanguageCode } from "../languages";
import type { Catalog } from "../translate";
import { de } from "./de";
import { EN } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { ja } from "./ja";
import { ko } from "./ko";
import { pl } from "./pl";
import { pt } from "./pt";
import { ru } from "./ru";
import { tr } from "./tr";
import { zh } from "./zh";

export type { MessageId } from "./en";
export { EN as SOURCE };

/** Every language other than English has a catalogue; English is `SOURCE`. */
export const CATALOGS: Partial<Record<AppLanguageCode, Catalog<typeof EN>>> = {
  it,
  es,
  fr,
  de,
  pt,
  pl,
  tr,
  ru,
  zh,
  ja,
  ko,
};
