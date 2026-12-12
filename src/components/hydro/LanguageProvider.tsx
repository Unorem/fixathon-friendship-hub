import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { languageOf, translate, type Language } from "@/lib/hydro/i18n";

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => Promise<void>;
  t: (text: string | undefined, values?: ReadonlyArray<string | number>) => string;
  f: (value: number | null | undefined, digits?: number) => string;
}>({
  language: "sv",
  setLanguage: async () => {},
  t: (s) => s ?? "",
  f: (v, digits = 0) =>
    v == null ? "–" : new Intl.NumberFormat("sv", { maximumFractionDigits: digits }).format(v),
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const search = useSearch({ from: "/" });
  const language = languageOf(search.lang);
  const navigate = useNavigate({ from: "/" });
  const setLanguage = useCallback(
    async (next: Language) => {
      await navigate({ search: (previous) => ({ ...previous, lang: next }), replace: true });
    },
    [navigate],
  );
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (text: string | undefined, values?: ReadonlyArray<string | number>) =>
        translate(text, language, values),
      f: (v: number | null | undefined, digits = 0) =>
        v == null || Number.isNaN(v)
          ? "–"
          : new Intl.NumberFormat(language, { maximumFractionDigits: digits }).format(v),
    }),
    [language, setLanguage],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  return useContext(LanguageContext);
}
export function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  return (
    <label className="flex items-center gap-2 rounded-lg border border-deep-foreground/25 px-2 py-1 text-xs">
      <span>{language === "en" ? "Language" : "Språk"}</span>
      <select
        aria-label={language === "en" ? "Language" : "Språk"}
        value={language}
        onChange={(e) => setLanguage(languageOf(e.target.value))}
        className="cursor-pointer rounded bg-deep px-1 py-1 text-deep-foreground"
      >
        <option value="sv">Svenska</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}
