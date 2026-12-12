import translations from "@/data/translations-en.json";
import { extraTranslations, translateDatasetText } from "./translations-extra";
export type Language = "sv" | "en";
const english: Readonly<Record<string, string>> = { ...translations, ...extraTranslations };

/** Translate fixed prefixes without altering research text, queries or retrieved URLs. */
function translatePrefixedText(text: string): string | undefined {
  if (text.startsWith("Inget hittat:")) return `Nothing found:${text.slice("Inget hittat:".length)}`;
  if (text.startsWith("Söker: ")) {
    const query = text.slice("Söker: ".length);
    return `Searching: ${query === "webben" ? "the web" : query}`;
  }
  if (text.startsWith("Läser: ")) return `Reading: ${text.slice("Läser: ".length)}`;
  return undefined;
}

export function translate(
  text: string | undefined,
  language: Language,
  values: ReadonlyArray<string | number> = [],
): string {
  const source = text ?? "";
  const template =
    language === "en"
      ? (english[source] ?? translatePrefixedText(source) ?? translateDatasetText(source) ?? source)
      : source;
  return template.replace(/\{\{(\d+)\}\}/g, (_, n: string) => String(values[Number(n)] ?? ""));
}
export function languageOf(value: unknown): Language {
  return value === "en" ? "en" : "sv";
}
export function chatKey(
  scope: { type: "plant"; id: string } | { type: "shortlist" },
  language: Language,
): string {
  const base = scope.type === "plant" ? `plant:${scope.id}` : "shortlist";
  return language === "sv" ? base : `${base}:en`;
}
export function responseLanguage(language: Language, structured = false): string {
  return language === "en"
    ? `OUTPUT LANGUAGE: English. Write every heading, explanation, summary, unknown-data notice and next action in English. Use 'No web search was performed' if necessary. This output-language instruction overrides instructions to write in Swedish; preserve every honesty and source rule. ${structured ? "Keep schema keys and decision/confidence/type enum values unchanged, but all free text MUST be in English." : "All free text MUST be in English, including decision labels: Investigate first / Investigate with reservations / Wait / Decline. Translate the final AI-generated notice into English."}`
    : "OUTPUT LANGUAGE: Swedish. All user-facing free text is in Swedish.";
}
