/**
 * Tema claro/oscuro de la app. El modo oscuro es el de referencia; el claro
 * comparte los mismos tokens de marca. La elección se recuerda en este navegador
 * y, si no hay ninguna guardada, se sigue la preferencia del sistema.
 */
import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const KEY = "caudal.theme";
const EVENT = "caudal:theme";

function saved(): Theme | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function system(): Theme {
  return window.matchMedia?.("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

/** Aplica el tema al documento y al `theme-color` del navegador. */
function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", theme === "light" ? "#f5f7f7" : "#000000");
}

/** Tema inicial: el que dejó el script de primer pintado o el del sistema. */
export function initTheme(): Theme {
  const current = document.documentElement.dataset.theme;
  const theme: Theme =
    current === "light" || current === "dark" ? current : (saved() ?? system());
  apply(theme);
  return theme;
}

export function useTheme(): [Theme, (theme: Theme) => void, () => void] {
  const [theme, setTheme] = useState<Theme>(() => initTheme());

  useEffect(() => {
    apply(theme);
  }, [theme]);

  useEffect(() => {
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<Theme>).detail;
      if (detail === "light" || detail === "dark") setTheme(detail);
    };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);

  const pick = useCallback((next: Theme) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // storage blocked: still switches for this visit
    }
    apply(next);
    window.dispatchEvent(new CustomEvent<Theme>(EVENT, { detail: next }));
  }, []);

  const toggle = useCallback(() => {
    pick(theme === "dark" ? "light" : "dark");
  }, [pick, theme]);

  return [theme, pick, toggle];
}
