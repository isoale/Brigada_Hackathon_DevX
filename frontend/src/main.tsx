import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/manrope";

import { App, ErrorBoundary } from "./App";
import { SIM, setupDemo } from "./caudal";
import { initTheme } from "./theme";
import "./styles.css";

// `has-js` habilita las animaciones de entrada; sin JS el contenido se lee
// igual. El tema se aplica antes de pintar (también hay un script en el HTML).
document.documentElement.classList.add("has-js");
initTheme();

const root = createRoot(document.getElementById("root")!);
const render = () =>
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );

if (SIM) {
  root.render(
    <div className="demo-boot">
      <b>Caudal</b>
      <span>Preparando la demo simulada…</span>
    </div>,
  );
  setupDemo()
    .catch((e) => console.error("No pude arrancar la demo", e))
    .finally(render);
} else {
  render();
}
