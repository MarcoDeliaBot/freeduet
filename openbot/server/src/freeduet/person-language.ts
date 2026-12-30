/**
 * The language the person reads, for the turns nobody wrote (docs/M1_PLAN.md D26).
 *
 * A member's prompt says "reply in the language the person writes in". In a check-in, a routine or
 * the morning brief the person wrote nothing, so that rule names no language and the member wrote
 * in English to a person who reads Italian. `FREEDUET_PERSON_LANGUAGE` names it once, as a
 * two-letter code, and two things follow from it:
 *
 * 1. Every run sent to agent-freeduet carries it in `forwardedProps.openbotPersonLanguage`, the
 *    place OpenBot already puts the per-run facts agent-freeduet reads (`openbotBotId`,
 *    `openbotDeploymentTools`, `openbotRun`), and agent-freeduet tells the member in its runtime
 *    notes (agent-freeduet/freeduet/person_language.py).
 * 2. The few fixed sentences this server writes to the person in those turns (the brief's reasons
 *    and gaps, the line under a suggestion) come out in Italian: the table at the bottom.
 *
 * ONE LANGUAGE FOR THE DEPLOYMENT, NOT ONE PER PERSON. FreeDuet is self-hosted, usually for one
 * person, and the app has no per-person language yet. A deployment with several people who read
 * different languages needs a per-person setting, which this is not.
 *
 * Unset means today, exactly: no key in `forwardedProps`, every sentence in English.
 */
import { DICTATION_LANGUAGES } from "../dictation/languages";
import { PERSON_TONE_PROP } from "./person-tone";

export const PERSON_LANGUAGE_VARIABLE = "FREEDUET_PERSON_LANGUAGE";
/** The `forwardedProps` key agent-freeduet reads (agent-freeduet/freeduet/agui.py). */
export const PERSON_LANGUAGE_PROP = "openbotPersonLanguage";

export type PersonLanguage = {
  /** The two-letter code the person set. */
  code: string;
  /** Its English name, which the member is told beside the code. */
  name: string;
};

type Environment = Record<string, string | undefined>;

/**
 * The language `FREEDUET_PERSON_LANGUAGE` names, or null when it is unset or blank.
 *
 * The same list of two-letter codes `TRANSCRIPTION_LANGUAGE` is checked against, so the two settings
 * speak the same codes. Anything else is refused with a message that names the setting: a typo
 * ("italian", "it-IT") would otherwise only show as a member that keeps writing English.
 */
export function personLanguageFrom(
  environment: Environment = process.env,
): PersonLanguage | null {
  const value = environment[PERSON_LANGUAGE_VARIABLE]?.trim();
  if (!value) return null;
  if (!DICTATION_LANGUAGES.has(value)) {
    throw new Error(
      `${PERSON_LANGUAGE_VARIABLE} must be a two-letter language code, such as it or en.`,
    );
  }
  return { code: value, name: englishName(value) };
}

export function englishName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** The word that gives the deployment's language back. */
export const DEFAULT_LANGUAGE_WORD = "default";

/**
 * A code from what a person or a member wrote: a two-letter code on the list (`de`), or the English name
 * of one (`German`), in any case. `null` for the word `default` (the deployment's own language) and
 * `undefined` for anything else, which is refused.
 */
export function languageCodeFrom(value: unknown): string | null | undefined {
  if (typeof value !== "string") return undefined;
  const word = value.trim().toLowerCase();
  if (word === DEFAULT_LANGUAGE_WORD) return null;
  if (DICTATION_LANGUAGES.has(word)) return word;
  for (const code of DICTATION_LANGUAGES)
    if (englishName(code).toLowerCase() === word && englishName(code) !== code)
      return code;
  return undefined;
}

/**
 * `forwarded` as a run sends it, with this deployment's person language in it, or without any.
 *
 * Whatever a caller put under the key is dropped first: the browser's own `forwardedProps` are
 * spread into the run, and the language the member is told is the deployment's setting, not a
 * thing a request can name. Unset and absent leaves the object as it was.
 */
export function withPersonLanguage<T extends Record<string, unknown>>(
  forwarded: T,
  environment: Environment = process.env,
): Omit<T, typeof PERSON_LANGUAGE_PROP | typeof PERSON_TONE_PROP> & {
  openbotPersonLanguage?: PersonLanguage;
} {
  // The tone key is dropped here too (person-tone.ts sets it per person, later in the run): a request
  // must not name a tone even where no per-person source is wired.
  const {
    [PERSON_LANGUAGE_PROP]: _fromCaller,
    [PERSON_TONE_PROP]: _toneFromCaller,
    ...own
  } = forwarded;
  const language = personLanguageFrom(environment);
  return language ? { ...own, [PERSON_LANGUAGE_PROP]: language } : own;
}

/*
 * THE FIXED TEXT THIS SERVER WRITES TO THE PERSON in a turn they did not write, in English and in
 * Italian. English is the default and the only other form there is: a person language that is not
 * `it` still gets English here, and the member's own text in theirs.
 *
 * `{name}` is filled from the values a caller passes. Only what the server itself writes belongs
 * here: the model's sentences follow the member's runtime note, and the app's own labels ("Needs
 * you", "Can wait", "Morning.") are the interface, a separate job (docs/M1_PLAN.md D26).
 */
const TEXT = {
  "brief.unsorted": {
    en: "Could not be sorted, so it is here to be safe.",
    it: "Non è stato possibile classificarla, quindi è qui per sicurezza.",
  },
  "brief.noCalendar": {
    en: "No calendar connected: connect Google Calendar on the Connections page, or add the secret address in iCal format.",
    it: "Calendario non collegato: collega Google Calendar nella pagina Connessioni, oppure aggiungi l'indirizzo segreto in formato iCal.",
  },
  "brief.sorting": {
    en: "Sorting",
    it: "Classificazione",
  },
  "brief.capped": {
    en: "Only the newest {shown} of about {matched} messages from this window were sorted. Older ones were not checked.",
    it: "Sono state classificate solo le {shown} email più recenti su circa {matched} di questo periodo. Le più vecchie non sono state controllate.",
  },
  "brief.failures": {
    en: "{failed} of {total} messages could not be sorted ({first}). They are listed under needs you.",
    it: "{failed} email su {total} non si sono potute classificare ({first}). Sono elencate tra quelle che hanno bisogno di te.",
  },
  "triage.bulk": {
    en: "Bulk mail: a newsletter, promotion or digest.",
    it: "Posta di massa: una newsletter, una promozione o un riepilogo.",
  },
  "triage.category": {
    en: "Gmail filed it under Promotions or Social.",
    it: "Gmail l'ha messa tra Promozioni o Social.",
  },
  "triage.auto-reply": {
    en: "An automatic reply, such as an out-of-office.",
    it: "Una risposta automatica, per esempio un messaggio di assenza dall'ufficio.",
  },
  "triage.calendar-response": {
    en: "Someone answered an invitation; nothing to do.",
    it: "Qualcuno ha risposto a un invito; non c'è nulla da fare.",
  },
  "suggestion.from": {
    en: "From {source}",
    it: "Da {source}",
  },
  /*
   * What the person reads when a Bot sends again, in the same request, an email that already went (or
   * was tried): the refusal's own text, which the transcript draws as the line's detail and the model
   * reads as the tool's answer (plugins/plugin-store/calls.ts, docs/M1_PLAN.md D37). Written in the
   * Bot's own voice, for the person first.
   */
  "send.repeated": {
    en: "This email was already sent a moment ago in this same request, so I did not send it again.",
    it: "Questa email è già stata inviata poco fa in questa stessa richiesta, quindi non l'ho inviata di nuovo.",
  },
  "send.unconfirmed": {
    en: "I tried to send this email a moment ago in this same request, but I could not confirm that it went out, so I did not try again. Check your sent mail, and ask me again if it is not there.",
    it: "Poco fa, in questa stessa richiesta, ho provato a inviare questa email ma non ho potuto confermare che sia partita, quindi non ho riprovato. Controlla la posta inviata e chiedimelo di nuovo se non c'è.",
  },
  /*
   * D188: the line the server writes into the conversation that asked, once, when a hand-off shows no
   * sign of life (`stuck-notice.ts`). Not a model's sentence. `{name}` is the colleague, `{minutes}` how long.
   */
  "stuck.notice": {
    en: "{name} has shown no sign of life for {minutes} min. You can open the mirror (Watch) to see what {name} is doing, ask Iris to check on {name}, or wait a little longer.",
    it: "{name} non dà segni di vita da {minutes} min. Puoi aprire lo specchio (Guarda) per vedere cosa sta facendo {name}, chiedere a Iris di controllare {name}, oppure aspettare ancora un po'.",
  },
  /*
   * D453: a colleague's answer, or the news that it did not come, could not be worked on and nothing will
   * try again (`relay-lost-notice.ts`). Names only: `{colleague}` was asked, `{asker}` asked.
   */
  "relay.lost": {
    en: "{colleague}'s answer arrived, but {asker} could not work on it. Ask {asker} again.",
    it: "La risposta di {colleague} è arrivata, ma {asker} non è riuscito a lavorarci. Chiedi di nuovo a {asker}.",
  },
  "relay.lostShown": {
    en: "{colleague}'s answer arrived, but {asker} could not work on it. You can read {colleague}'s words under the hand-off line, or ask {asker} again.",
    it: "La risposta di {colleague} è arrivata, ma {asker} non è riuscito a lavorarci. Puoi leggere le parole di {colleague} sotto la riga del passaggio, oppure chiedere di nuovo a {asker}.",
  },
  "relay.lostCard": {
    en: "{colleague} stopped on a card that only you can decide, and {asker} could not work on the news. If the card is still waiting, it is in Tasks (Needs input): do not ask for the same job again while it is open.",
    it: "{colleague} si è fermato su una scheda che solo tu puoi decidere, e {asker} non è riuscito a lavorare sulla notizia. Se la scheda è ancora in attesa, la trovi in Attività (Serve il tuo intervento): non chiedere di nuovo lo stesso lavoro finché è aperta.",
  },
  "relay.lostMayHaveActed": {
    en: "{asker} may already have taken a next step, so check before asking to repeat it.",
    it: "{asker} potrebbe avere già fatto un passo successivo: controlla prima di far ripetere.",
  },
  "relay.noNotice": {
    en: "{colleague} did not come back with an answer, and {asker} could not tell you more. Ask {asker} again.",
    it: "{colleague} non ha portato una risposta, e {asker} non è riuscito a dirti di più. Chiedi di nuovo a {asker}.",
  },
  /** D458: a passed-on question nobody answered for 7 days (`passed-question.ts`). Names only. */
  "question.closed": {
    en: "{colleague}'s question to you was closed after 7 days with no answer. Ask {asker} again if you still want that work.",
    it: "La domanda di {colleague} per te è stata chiusa dopo 7 giorni senza risposta. Chiedi di nuovo a {asker} se vuoi ancora quel lavoro.",
  },
  /** D458: added where a passed-on question reaches a linked app or a phone. */
  "question.answerInApp": {
    en: "Answer it in FreeDuet: a reply here is not taken as the answer.",
    it: "Rispondi in FreeDuet: un messaggio scritto qui non vale come risposta.",
  },
  /** D435: a lesson took effect without the person's approval (`mistake-lessons.ts`). Never the lesson's text. */
  "lesson.appliedAlone": {
    en: "FreeDuet applied a lesson for {name} on its own ({code}), because the same kind of mistake came back on {days} different days. Nobody read it first. Read it or switch it off in Settings, under Learning from mistakes.",
    it: "FreeDuet ha applicato da sé una lezione per {name} ({code}), perché lo stesso tipo di errore è tornato in {days} giorni diversi. Nessuno l'ha letta prima. Puoi leggerla o spegnerla in Impostazioni, alla voce Imparare dagli errori.",
  },
} as const;

export type PersonTextKey = keyof typeof TEXT;

/** One fixed sentence, in Italian for the person language `it` and in English for anything else. */
export function personText(
  key: PersonTextKey,
  language: PersonLanguage | null | undefined,
  values: Readonly<Record<string, string | number>> = {},
): string {
  const form = language?.code === "it" ? TEXT[key].it : TEXT[key].en;
  return form.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in values ? String(values[name]) : placeholder,
  );
}
