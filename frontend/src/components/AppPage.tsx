import { useEffect, useState } from "react";

import { App } from "../App";
import { SIM, setupDemo } from "../caudal";

/**
 * Entrada de las islas React de la app. `view` reemplaza el viejo router por
 * hash: Astro ya resolvió la ruta antes de montar el componente.
 *
 * En modo demo hay que bootear el contrato simulado antes de renderizar, como
 * hacía `main.tsx` en la versión Vite.
 */
export default function AppPage({
  view = "app",
}: {
  view?: "app" | "pasaporte" | "unirme";
}) {
  const [ready, setReady] = useState(!SIM);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!SIM) return;
    let alive = true;
    setupDemo()
      .then(() => {
        if (alive) setReady(true);
      })
      .catch((caught: unknown) => {
        if (alive) {
          setError(caught instanceof Error ? caught.message : String(caught));
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="demo-boot">
        <b>Caudal</b>
        <span>
          {error ?? "Preparando la demo simulada…"}
        </span>
        {!error && <span className="spinner" aria-hidden="true" />}
      </div>
    );
  }

  return <App view={view} />;
}
