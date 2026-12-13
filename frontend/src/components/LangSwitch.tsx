/**
 * Conmutador de idioma de la app: navega entre `/app` y `/en/app` (y sus
 * pares de `/pasaporte` y `/unirme`) conservando `?demo` y el fragmento.
 */
import { otherLangHref } from "../i18n";
import { useAppLang } from "../i18n-react";

export function LangSwitch({ className = "btn-ghost small" }: { className?: string }) {
  const { lang, t } = useAppLang();
  const label = t(lang === "en" ? "Cambiar a español" : "Switch to English");
  return (
    <a
      className={className}
      href={otherLangHref(lang)}
      title={label}
      aria-label={label}
      hrefLang={lang === "en" ? "es" : "en"}
    >
      {lang === "en" ? "ES" : "EN"}
    </a>
  );
}
