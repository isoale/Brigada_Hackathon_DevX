/**
 * Network facts that must be known while the landing is rendered on the
 * server. `caudal.ts` reads `location`, so it can only run in the browser; the
 * Astro pages import this module instead. Keep the naming/behavior in sync
 * with the app.
 */
import type { CaudalDeployment } from "../../off-chain/src/index.ts";

export type NetworkName = "devnet" | "preprod";

// A local devnet only works through the dev server's proxy, so a production
// build (Vercel) defaults to preprod unless told otherwise.
export const TARGET: NetworkName =
  import.meta.env.VITE_CARDANO_NETWORK === "preprod" ||
  (import.meta.env.PROD && import.meta.env.VITE_CARDANO_NETWORK !== "devnet")
    ? "preprod"
    : "devnet";

// deployments/<network>.json, written by `just -f off-chain/Justfile settings-init`.
export const deploymentFiles = import.meta.glob<CaudalDeployment>(
  "../../deployments/*.json",
  { eager: true, import: "default" },
);

export const deploymentFor = (
  network: NetworkName,
): CaudalDeployment | null =>
  Object.entries(deploymentFiles).find(([path]) =>
    path.endsWith(`/${network}.json`),
  )?.[1] ?? null;

/**
 * Simulated demo (see demo.ts): a public network with no contract deployed
 * yet (e.g. the published site before the preprod deploy), or VITE_DEMO=1.
 * On the client `?demo` can still turn it on; see `SIM` in caudal.ts.
 */
export const SIM_BASE =
  import.meta.env.VITE_DEMO === "1" ||
  (TARGET === "preprod" && !deploymentFor("preprod"));

/** The real app is on a public network; the demo can be opened beside it. */
export const DEMO_ON_DEMAND = TARGET === "preprod" && !!deploymentFor("preprod");

export const NETWORK: NetworkName = SIM_BASE ? "devnet" : TARGET;

export const NET_LABEL = SIM_BASE ? "DEMO" : NETWORK.toUpperCase();
export const NET_PRETTY = SIM_BASE
  ? "Preprod"
  : NETWORK.charAt(0).toUpperCase() + NETWORK.slice(1);
export const NET_HUMAN = `Cardano ${NET_PRETTY}`;
