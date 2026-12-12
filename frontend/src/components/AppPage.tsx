import { useEffect, useState, type ComponentType } from "react";

type View = "app" | "pasaporte" | "unirme";

/**
 * Entrada de las islas React de la app. `view` reemplaza el viejo router por
 * hash: Astro ya resolvió la ruta antes de montar el componente.
 *
 * El import de `App`/`caudal` es dinámico a propósito. Astro evalúa el grafo
 * de imports de las islas durante el SSR de desarrollo; si Mesh (CJS/WASM)
 * entra en ese grafo, `astro dev` falla con "exports is not defined". Así el
 * servidor solo ve React y Mesh se carga en el navegador, que es lo que
 * necesita.
 */
export default function AppPage({ view = "app" }: { view?: View }) {
  const [App, setApp] = useState<ComponentType<{ view?: View }> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [appModule, caudal] = await Promise.all([
        import("../App"),
        import("../caudal"),
      ]);
      if (!alive) return;
      // En modo demo hay que bootear el contrato simulado antes de renderizar,
      // como hacía `main.tsx` en la versión Vite.
      if (caudal.SIM) await caudal.setupDemo();
      if (alive) setApp(() => appModule.App);
    })().catch((caught: unknown) => {
      if (alive) {
        setError(caught instanceof Error ? caught.message : String(caught));
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!App) {
    return (
      <div className="demo-boot">
        <b>Caudal</b>
        <span>{error ?? "Abriendo la app…"}</span>
        {!error && <span className="spinner" aria-hidden="true" />}
      </div>
    );
  }

  return <App view={view} />;
}
