import type { StreamHistory } from "../../../off-chain/src/history.ts";
import { accruedPaused, formatAda } from "../lib/format";
import { setFormatLocale } from "../lib/locale";
import { landingCopy, type Lang } from "../landing-copy";
import type { NetworkName } from "../network-env";

/**
 * Tarjeta y cifras en vivo de la landing. Es un `<script>` de Astro: se
 * bundlea solo para el navegador y nunca pasa por el SSR, así Mesh no entra en
 * el grafo del servidor. El HTML de la portada pinta sin esperar este archivo.
 */

type Stream = {
  id: string;
  datum: {
    total: bigint;
    withdrawn: bigint;
    start: number;
    end: number;
    assetPolicy: string;
    assetName: string;
    deposit: bigint;
    pausedSince: number;
    pausedTotal: number;
  };
};

type Live = {
  streams: Stream[];
  paused: boolean;
  feeBps: number;
  pending: { paused: boolean; feeBps: number; applyAfter: number } | null;
  paidToWorkers: bigint | null;
  created: number | null;
  scriptAddress: string;
};

const locale = (lang: Lang) => (lang === "en" ? "en-US" : "es-AR");

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`No answer after ${ms / 1000} s`)),
      ms,
    );
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const root = document.querySelector<HTMLElement>("[data-live]");

if (root) {
  const lang = (root.dataset.lang === "en" ? "en" : "es") as Lang;
  const sim = root.dataset.sim === "1";
  const demoOnDemand = root.dataset.demoOnDemand === "1";
  const network = (root.dataset.network ?? "preprod") as NetworkName;
  const netHuman = root.dataset.netHuman ?? "Cardano Preprod";
  const netPretty = root.dataset.netPretty ?? "Preprod";

  // `formatAda` lee un locale global; sin esto la landing inglesa formateaba
  // los importes en vivo con coma decimal y punto de miles (es-AR).
  setFormatLocale(lang);

  const t = landingCopy(lang, {
    sim,
    network,
    netHuman,
    netPretty,
    hasReal: !sim || demoOnDemand,
    demoOnDemand,
  });

  const appHref = `${lang === "en" ? "/en" : ""}/app${sim ? "?demo" : ""}`;
  const card = root.querySelector<HTMLElement>("[data-live-card]");
  const statusText = root.querySelector<HTMLElement>("[data-live-status]");
  const externalRetry = root.querySelector<HTMLButtonElement>(
    "[data-live-retry]",
  );
  const dot = root.querySelector<HTMLElement>("[data-live-dot]");
  const offlineNote = root.querySelector<HTMLElement>("[data-live-offline]");
  const pendingNote = root.querySelector<HTMLElement>("[data-live-pending]");
  const announcer = root.querySelector<HTMLElement>("[data-live-announcer]");

  const text = (selector: string, value: string) => {
    document
      .querySelectorAll<HTMLElement>(selector)
      .forEach((node) => {
        node.textContent = value;
      });
  };

  const stat = (key: string, value: string) =>
    text(`[data-live-stat="${key}"]`, value);

  let live: Live | null = null;
  let error: string | null = null;
  let loading = false;
  let updatedAt: number | null = null;
  let now = Date.now();
  let hasData = false;
  let stop = false;
  let poll: ReturnType<typeof setInterval> | undefined;
  let tick: ReturnType<typeof setInterval> | undefined;
  let lastKey = "";
  let announced = "";
  let history: StreamHistory | null = null;
  let historyBusy = false;
  let historyAt = 0;
  let streamCount = 0;

  const setStatus = (state: "loading" | "error" | "ok") => {
    if (statusText) {
      if (state === "loading") statusText.textContent = t.loading;
      else if (state === "error") statusText.textContent = t.errTitle;
      else statusText.textContent = "";
    }
    if (dot) dot.hidden = state !== "ok";
    if (externalRetry) externalRetry.hidden = state !== "error";
  };

  // Anunciamos solo cambios de estado, no cada tick del saldo: la tarjeta se
  // reescribe cada 250 ms y un `aria-live` ahí satura a los lectores.
  const announce = (state: "offline" | "loading" | "error" | "ok") => {
    if (!announcer || state === announced) return;
    announced = state;
    announcer.textContent =
      state === "ok"
        ? t.liveReady
        : state === "error"
          ? t.errTitle
          : state === "loading"
            ? t.loading
            : t.soon;
  };

  const pauseActive = (stream: Stream, at: number) =>
    stream.datum.pausedSince > 0 && at >= stream.datum.pausedSince;

  const skeleton = () => `
    <div class="lc-skeleton" aria-busy="true">
      <div class="lcard-head">
        <div class="lc-skeleton-head">
          <span class="skel skel-title"></span>
          <span class="skel skel-sub"></span>
        </div>
        <span class="skel skel-chip"></span>
      </div>
      <span class="skel skel-label"></span>
      <span class="skel skel-amount"></span>
      <span class="skel skel-note"></span>
      <span class="skel skel-signal"></span>
      <span class="skel skel-bar"></span>
      <span class="skel skel-row"></span>
      <p class="small muted lc-skeleton-note">${t.loading}</p>
    </div>`;

  const featuredHtml = (stream: Stream) => `
    <div>
      <div class="lcard-head">
        <div>
          <b>${t.liveTitle}</b>
          <div class="small muted">#${stream.id.slice(0, 6)} · ${t.onlyWorker}</div>
        </div>
        <span class="chip chip-live">${t.accruing}</span>
      </div>
      <div class="small muted">${t.availableNow}</div>
      <div class="lbig"><span data-live-balance></span> <span class="lbig-unit">ADA</span></div>
      <div class="small muted" data-live-remaining></div>
      <div class="lcard-signal" aria-hidden="true">
        <svg class="neon-signal" viewBox="0 0 320 40" preserveAspectRatio="none" fill="none">
          <defs>
            <linearGradient id="stream-signal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stop-color="#9be8b8"></stop>
              <stop offset="1" stop-color="#5ee7ff"></stop>
            </linearGradient>
          </defs>
          <path class="base" d="M0 30 L40 30 L52 18 L64 30 L120 30 L132 10 L144 30 L200 30 L212 22 L224 30 L280 30 L292 14 L304 30 L320 30" stroke="url(#stream-signal)" stroke-width="1.5" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>
          <path class="pulse" d="M0 30 L40 30 L52 18 L64 30 L120 30 L132 10 L144 30 L200 30 L212 22 L224 30 L280 30 L292 14 L304 30 L320 30" stroke="#eaffff" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>
        </svg>
      </div>
      <div class="bar" role="img" aria-label="${t.availableNow}">
        <i class="bar-fill" data-live-bar></i>
      </div>
      <div class="lcard-row">
        <div>
          <div class="small muted">${t.claimed}</div>
          <b data-live-claimed></b>
        </div>
        <a class="lclaim-fake" href="${appHref}">${t.claimMock}</a>
      </div>
      <p class="small muted lcard-foot">${sim ? t.footSim : t.footReal}</p>
    </div>`;

  const errorHtml = () => `
    <div class="lstate lstate-err">
      <b>${t.errTitle}</b>
      <p class="small muted">${t.errBody}</p>
      <div class="row">
        <button class="btn-primary" data-live-retry-inline>${t.retry}</button>
      </div>
    </div>`;

  const noneHtml = (state: "offline" | "loading" | "error" | "ok") => `
    <div>
      <div class="lcard-head">
        <b>${t.noneTitle}</b>
        <span class="chip">${state === "offline" ? t.soon : sim ? t.simChip : t.liveChip}</span>
      </div>
      <p class="muted">${t.noneBody}</p>
    </div>`;

  const bindRetry = () => {
    card
      ?.querySelector<HTMLButtonElement>("[data-live-retry-inline]")
      ?.addEventListener("click", () => {
        setStatus("loading");
        void load();
      });
  };

  const updateFeatured = (stream: Stream) => {
    const datum = stream.datum;
    const earned = accruedPaused(
      datum.total,
      datum.start,
      datum.end,
      datum.pausedTotal,
      datum.pausedSince,
      now,
    );
    const available = earned - datum.withdrawn;
    const pct = Number((earned * 1000n) / datum.total) / 10;
    const days = Math.max(0, Math.ceil((datum.end - now) / 86_400_000));
    const mins = Math.max(0, Math.ceil((datum.end - now) / 60_000));
    const set = (selector: string, value: string) => {
      const node = card?.querySelector<HTMLElement>(selector);
      if (node) node.textContent = value;
    };
    set("[data-live-balance]", formatAda(available, 4));
    set(
      "[data-live-remaining]",
      t.of(formatAda(datum.total, 2), days >= 2 ? t.days(days) : t.mins(mins)),
    );
    set("[data-live-claimed]", `${formatAda(datum.withdrawn, 4)} ADA`);
    const bar = card?.querySelector<HTMLElement>("[data-live-bar]");
    if (bar) bar.style.width = `${pct}%`;
  };

  const render = () => {
    if (!card) return;
    const ada = live?.streams.filter(
      (stream) =>
        stream.datum.assetPolicy === "" && stream.datum.assetName === "",
    ) ?? [];
    const flowing = ada.filter(
      (stream) =>
        now >= stream.datum.start &&
        now < stream.datum.end &&
        !pauseActive(stream, now),
    );
    const featured = [...flowing].sort(
      (a, b) => b.datum.end - a.datum.end,
    )[0];
    const status: "offline" | "loading" | "error" | "ok" = live
      ? "ok"
      : error === "offline"
        ? "offline"
        : error
          ? "error"
          : "loading";

    const key = `${status}:${featured?.id ?? ""}`;
    if (key !== lastKey) {
      lastKey = key;
      if (featured) {
        card.innerHTML = featuredHtml(featured);
      } else {
        card.innerHTML =
          status === "loading"
            ? skeleton()
            : status === "error"
              ? errorHtml()
              : noneHtml(status);
        bindRetry();
      }
    }
    if (featured) updateFeatured(featured);

    // Igual que la app: el lovelace del contrato incluye el depósito de 3 ADA
    // que vuelve al cerrar. Antes la landing mostraba 3 ADA menos por pago.
    const locked = ada.reduce(
      (sum, stream) =>
        sum +
        (stream.datum.total - stream.datum.withdrawn + stream.datum.deposit),
      0n,
    );
    const perHour = flowing.reduce(
      (sum, stream) =>
        sum +
        (stream.datum.total * 3_600_000n) /
          BigInt(stream.datum.end - stream.datum.start),
      0n,
    );
    const dash = "—";
    // La app cuenta todos los pagos vivos, no solo los de ADA.
    stat("active", live ? String(live.streams.length) : dash);
    stat("locked", live ? formatAda(locked, 2) : dash);
    stat("flow", live ? `${formatAda(perHour, 2)} ${t.perHour}` : dash);
    stat(
      "paid",
      live?.paidToWorkers != null
        ? `${formatAda(live.paidToWorkers, 2)} ADA`
        : dash,
    );
    stat(
      "proto",
      live
        ? live.paused
          ? t.paused
          : t.active
        : status === "offline"
          ? t.soon
          : dash,
    );
    const proto = document.querySelector<HTMLElement>(
      '[data-live-stat="proto"]',
    );
    if (proto) proto.classList.toggle("warn", Boolean(live?.paused));

    if (offlineNote) offlineNote.hidden = status !== "offline";
    if (pendingNote) {
      if (live?.pending) {
        pendingNote.hidden = false;
        pendingNote.textContent = t.pending(
          live.pending.paused,
          live.pending.feeBps,
          new Date(live.pending.applyAfter).toLocaleString(locale(lang), {
            hour12: false,
          }),
        );
      } else {
        pendingNote.hidden = true;
      }
    }
    if (statusText) {
      if (status === "ok" && updatedAt) {
        statusText.textContent = t.updated(
          new Date(updatedAt).toLocaleTimeString(locale(lang), {
            hour12: false,
          }),
        );
      } else if (status === "loading") {
        statusText.textContent = t.loading;
      } else if (status === "error") {
        statusText.textContent = t.errTitle;
      } else {
        statusText.textContent = "";
      }
    }
    if (dot) dot.hidden = status !== "ok";
    if (externalRetry) externalRetry.hidden = status !== "error";
    announce(status);
  };

  const load = async () => {
    if (!hasData) setStatus("loading");
    loading = true;
    try {
      const caudal = await import("../caudal");
      const offchain = await import("../../../off-chain/src/index.ts");
      await caudal.setupDemo();
      const provider = (():
        | ReturnType<typeof caudal.createProvider>
        | null => {
        try {
          return caudal.createProvider();
        } catch {
          return null;
        }
      })();
      const deployment = caudal.loadDeployment();
      if (!provider || !deployment) {
        error = "offline";
        render();
        return;
      }
      const resolved = await caudal.resolveNetwork(provider);
      const networkId =
        caudal.NETWORK === "devnet" || caudal.NETWORK === "preprod" ? 0 : 1;
      const contract = new offchain.CaudalContract({
        provider,
        network: resolved,
        wallet: {} as never,
        params: offchain.caudalParamsFor(deployment, networkId),
      });
      history ??= new offchain.StreamHistory(caudal.historySource(provider), {
        scriptAddress: contract.scriptAddress,
        policyId: contract.policyId,
        treasury: deployment.treasury,
        networkId,
        legacy:
          contract.legacyScriptAddress && contract.legacyPolicyId
            ? {
                scriptAddress: contract.legacyScriptAddress,
                policyId: contract.legacyPolicyId,
              }
            : undefined,
      });
      const [streams, settings] = await withTimeout(
        Promise.all([contract.listStreams(), contract.settings()]),
        20_000,
      );
      if (stop) return;
      hasData = true;
      streamCount = streams.length;
      error = null;
      updatedAt = Date.now();
      live = {
        streams: streams as unknown as Stream[],
        paused: settings.paused,
        feeBps: settings.feeBps,
        pending: settings.pending,
        paidToWorkers: live?.paidToWorkers ?? null,
        created: live?.created ?? null,
        scriptAddress: contract.scriptAddress,
      };
      render();
      if (!historyBusy && Date.now() - historyAt > 60_000) {
        historyBusy = true;
        const counted = streamCount;
        withTimeout(history.refresh(), 15_000)
          .then((events) => {
            if (stop) return;
            const full = offchain.summarize(events, () => "");
            const account = full && full.created >= counted ? full : null;
            if (account && live) {
              live.paidToWorkers = account.paidToWorkers;
              live.created = account.created;
              render();
            }
            historyAt = Date.now();
          })
          .catch(() => {
            // Sin historial, el resto de la landing sigue mostrándose igual.
          })
          .finally(() => {
            historyBusy = false;
          });
      }
    } catch (caught) {
      if (!stop) {
        error = caught instanceof Error ? caught.message : String(caught);
        render();
      }
    } finally {
      loading = false;
    }
  };

  // Sin caché: el HTML llega con el esqueleto y la primera lectura es rápida.
  externalRetry?.addEventListener("click", () => {
    setStatus("loading");
    void load();
  });
  render();
  load();
  poll = setInterval(() => {
    if (!loading) void load();
  }, 20_000);
  tick = setInterval(() => {
    now = Date.now();
    if (live) render();
  }, 250);

  window.addEventListener("pagehide", () => {
    stop = true;
    clearInterval(poll);
    clearInterval(tick);
  });
}
