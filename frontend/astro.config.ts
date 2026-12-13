// @ts-check
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import react from "@astrojs/react";
import { defineConfig } from "astro/config";
import type { Plugin } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";
import wasm from "vite-plugin-wasm";

const root = fileURLToPath(new URL(".", import.meta.url));
const require = createRequire(import.meta.url);

function readEnv(path: string): Record<string, string> {
  if (!existsSync(path)) return {};
  const entries: [string, string][] = [];
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (match) {
      entries.push([
        match[1] ?? "",
        (match[2] ?? "").replace(/^["']|["']$/g, ""),
      ]);
    }
  }
  return Object.fromEntries(entries);
}

// The app imports the off-chain library straight from ../off-chain/src, so the
// browser runs exactly the transaction code the CLI and tests use.
//
// On a local devnet the browser talks to Yaci DevKit through this dev server
// (/devnet-api → indexer, /devnet-admin → faucet), which avoids CORS.
// Local devnet only: hands the devnet admin key (off-chain/.env.local) to the
// app on this machine, so nobody ever pastes a seed phrase into the page.
// Dev server only (never in a build), loopback only, and only while ../.env
// points at a local devnet (INDEXER_URL set).
function devnetAdmin(): Plugin {
  return {
    name: "caudal-devnet-admin",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__caudal/devnet-admin", (req, res) => {
        const ip = req.socket.remoteAddress ?? "";
        const host = (req.headers.host ?? "").split(":")[0];
        const shared = readEnv(resolve(root, "..", ".env"));
        const local = readEnv(resolve(root, "..", "off-chain", ".env.local"));
        const words = String(local.MNEMONIC ?? "")
          .trim()
          .split(/\s+/);
        if (
          !/^(127\.|::1$|::ffff:127\.)/.test(ip) ||
          !["localhost", "127.0.0.1"].includes(host) ||
          !shared.INDEXER_URL ||
          words.length < 12
        ) {
          res.statusCode = 404;
          res.end();
          return;
        }
        res.setHeader("content-type", "application/json");
        res.setHeader("cache-control", "no-store");
        res.end(JSON.stringify({ words }));
      });
    },
  };
}

// Local devnet and Koios proxies. In production Vercel rewrites
// /koios/preprod through vercel.json; these entries cover `astro dev` and
// `astro preview` so the browser never talks cross-origin to Koios (its GET
// responses lack CORS headers).
const proxy = {
  "/devnet-api": {
    target: "http://localhost:8080",
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/devnet-api/, ""),
  },
  "/koios/preprod": {
    target: "https://preprod.koios.rest",
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/koios\/preprod/, "/api/v1"),
  },
  "/devnet-admin": {
    target: "http://localhost:10000",
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/devnet-admin/, ""),
  },
};

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  integrations: [react()],

  site: "https://brigada-hackathon-dev-x.vercel.app",

  output: "static",

  i18n: {
    defaultLocale: "es",
    locales: ["es", "en"],
    routing: { prefixDefaultLocale: false },
  },

  // La barra de desarrollo de Astro tapa el panel de la demo en las capturas.
  devToolbar: { enabled: false },

  vite: {
    // Astro expone solo `PUBLIC_` por defecto; la app viene de Vite y usa
    // `VITE_` para red, demo y tokens de proveedor.
    envPrefix: ["VITE_", "PUBLIC_"],
    plugins: [
      devnetAdmin(),
      wasm(), // es2022 target: top-level await is native, no plugin needed
      // @meshsdk/core asume globals de Node en el bundle del navegador. Las
      // islas de la app se importan dinámicamente y nunca pasan por el SSR,
      // así que estos polyfills solo afectan al cliente.
      // `protocolImports: false` deja `node:util`/`node:crypto` nativos para
      // el SSR de Astro; solo se alían los imports bare en el cliente.
      nodePolyfills({
        include: ["buffer", "crypto", "stream", "util", "process"],
        protocolImports: false,
      }),
    ],
    resolve: {
      dedupe: ["@meshsdk/core", "@contracts-library/meshjs", "@noble/hashes"],
    },
    server: {
      port: 5173,
      fs: { allow: [".."] },
      proxy,
    },
    preview: { proxy },
    build: {
      target: "es2022",
      // Mesh's CBOR dependency (@harmoniclabs/cbor) is CommonJS with circular
      // requires (SubCborRef extends CborRef). Rollup's default hoisting breaks
      // that order in production ("Class extends value undefined"); strict
      // requires evaluate them lazily, like Node and the dev server do.
      commonjsOptions: { strictRequires: true },
    },
    optimizeDeps: { esbuildOptions: { target: "es2022" } },
  },
});
