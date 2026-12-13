/**
 * Provider de idioma para las islas React de la app. La página Astro ya
 * resolvió el idioma por la ruta; acá solo se reparte a los componentes y se
 * mantiene el `lang` del documento en sincronía.
 */
import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";

import {
  localeOf,
  setActiveLang,
  translate,
  type Lang,
  type TVars,
} from "./i18n";
import { setFormatLocale } from "./lib/locale";

type AppLang = {
  lang: Lang;
  locale: string;
  t: (text: string, vars?: TVars) => string;
};

const FALLBACK: AppLang = {
  lang: "es",
  locale: "es-AR",
  t: (text, vars) => translate(text, "es", vars),
};

const LangContext = createContext<AppLang>(FALLBACK);

export function LangProvider({
  lang,
  children,
}: {
  lang: Lang;
  children: ReactNode;
}) {
  // El locale de formato se fija en el render (antes que los hijos) para que
  // `formatAda`/`num` ya usen el idioma correcto en este mismo pintado.
  setFormatLocale(lang);
  setActiveLang(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<AppLang>(
    () => ({
      lang,
      locale: localeOf(lang),
      t: (text, vars) => translate(text, lang, vars),
    }),
    [lang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

/** Idioma y traductor del árbol actual. */
export const useAppLang = (): AppLang => useContext(LangContext);
