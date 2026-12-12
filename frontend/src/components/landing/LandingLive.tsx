import { useCallback, useEffect, useMemo, useState } from "react";

import type {
  CaudalDeployment,
  Stream,
  StreamHistory,
} from "../../../../off-chain/src/index.ts";
import { accrued, formatAda } from "../../lib/format";
import { landingCopy, type Lang } from "../../landing-copy";
import type { NetworkName } from "../../network-env";
import { TiltCard } from "../TiltCard";

/**
 * Isla diferida de la landing. El HTML llega renderizado desde Astro; esta
 * isla se hidrata en idle, recién ahí importa `caudal.ts` (Mesh + WASM) y
 * actualiza la tarjeta y las cifras. Así la portada pinta sin cargar el
 * bundle de la app.
 */

type Live = {
  streams: Stream[];
  paused: boolean;
  feeBps: number;
  pending: { paused: boolean; feeBps: number; applyAfter: number } | null;
  paidToWorkers: bigint | null;
  created: number | null;
  scriptAddress: string;
};

type Props = {
  lang: Lang;
  sim: boolean;
  demoOnDemand: boolean;
  network: NetworkName;
  netHuman: string;
  netPretty: string;
  explorer: string | null;
  appHref: string;
};

const isAda = (stream: Stream) =>
  stream.datum.assetPolicy === "" && stream.datum.assetName === "";

/** Rejects if `p` has not settled after `ms` milliseconds. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`No answer after ${ms / 1000} s`)),
      ms,
    );
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

const locale = (lang: Lang) => (lang === "en" ? "en-US" : "es-AR");

export function LandingLive({
  lang,
  sim,
  demoOnDemand,
  network,
  netHuman,
  netPretty,
  explorer,
  appHref,
}: Props) {
  const t = useMemo(
    () =>
      landingCopy(lang, {
        sim,
        network,
        netHuman,
        netPretty,
        hasReal: !sim || demoOnDemand,
        demoOnDemand,
      }),
    [lang, sim, demoOnDemand, network, netHuman, netPretty],
  );
  const [live, setLive] = useState<Live | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [reloadTick, setReloadTick] = useState(0);
  const [ready, setReady] = useState(false);
  const retry = useCallback(() => setReloadTick((n) => n + 1), []);

  // El botón "Reintentar" vive en el HTML estático, fuera de la isla.
  useEffect(() => {
    const button = document.querySelector<HTMLButtonElement>(
      "[data-live-retry]",
    );
    if (!button) return;
    const onClick = () => retry();
    button.addEventListener("click", onClick);
    return () => button.removeEventListener("click", onClick);
  }, [retry]);

  useEffect(() => {
    let stop = false;
    let poll: ReturnType<typeof setInterval> | undefined;
    let tick: ReturnType<typeof setInterval> | undefined;
    let history: StreamHistory | null = null;
    let historyBusy = false;
    let historyAt = 0;
    let streamCount = 0;

    const setStatus = (state: "loading" | "error" | "ok") => {
      setReady(state === "ok");
      const node = document.querySelector<HTMLElement>("[data-live-status]");
      const retryButton = document.querySelector<HTMLButtonElement>(
        "[data-live-retry]",
      );
      if (node) {
        if (state === "loading") node.textContent = t.loading;
        else if (state === "error") node.textContent = t.errTitle;
        else node.textContent = "";
      }
      if (retryButton) retryButton.hidden = state !== "error";
    };

    (async () => {
      const caudal = await import("../../caudal");
      const offchain = await import("../../../../off-chain/src/index.ts");
      if (stop) return;

      await caudal.setupDemo();
      if (stop) return;

      const provider = (():
        | ReturnType<typeof caudal.createProvider>
        | null => {
        try {
          return caudal.createProvider();
        } catch {
          return null;
        }
      })();
      const deployment: CaudalDeployment | null = caudal.loadDeployment();
      if (!provider || !deployment) {
        setStatus("error");
        setError("offline");
        return;
      }
      let hasData = false;

      const load = async () => {
        setLoading(true);
        if (!hasData) setStatus("loading");
        try {
          const resolved = await caudal.resolveNetwork(provider);
          const networkId =
            caudal.NETWORK === "devnet" || caudal.NETWORK === "preprod" ? 0 : 1;
          const contract = new offchain.CaudalContract({
            provider,
            network: resolved,
            wallet: {} as never,
            params: offchain.caudalParamsFor(deployment, networkId),
          });
          history ??= new offchain.StreamHistory(
            caudal.historySource(provider),
            {
              scriptAddress: contract.scriptAddress,
              policyId: contract.policyId,
              treasury: deployment.treasury,
              networkId,
            },
          );
          const [streams, settings] = await withTimeout(
            Promise.all([contract.listStreams(), contract.settings()]),
            20_000,
          );
          if (stop) return;
          hasData = true;
          streamCount = streams.length;
          setLive((previous) => ({
            streams,
            paused: settings.paused,
            feeBps: settings.feeBps,
            pending: settings.pending,
            paidToWorkers: previous?.paidToWorkers ?? null,
            created: previous?.created ?? null,
            scriptAddress: contract.scriptAddress,
          }));
          setError(null);
          setUpdatedAt(Date.now());
          if (!historyBusy && Date.now() - historyAt > 60_000) {
            historyBusy = true;
            const counted = streamCount;
            withTimeout(history.refresh(), 15_000)
              .then((events) => {
                if (stop) return;
                const full = offchain.summarize(events, () => "");
                const account =
                  full && full.created >= counted ? full : null;
                if (account) {
                  setLive((previous) =>
                    previous
                      ? {
                          ...previous,
                          paidToWorkers: account.paidToWorkers,
                          created: account.created,
                        }
                      : previous,
                  );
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
            setError(caught instanceof Error ? caught.message : String(caught));
            setStatus("error");
          }
        } finally {
          if (!stop) setLoading(false);
        }
      };

      load();
      poll = setInterval(load, 20_000);
      tick = setInterval(() => setNow(Date.now()), 250);
    })().catch((caught) => {
      if (!stop) {
        setError(caught instanceof Error ? caught.message : String(caught));
        setStatus("error");
      }
    });

    return () => {
      stop = true;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [reloadTick, lang, t]);

  const ada = live?.streams.filter(isAda) ?? [];
  const locked = ada.reduce(
    (sum, stream) => sum + (stream.datum.total - stream.datum.withdrawn),
    0n,
  );
  const flowing = ada.filter(
    (stream) => now >= stream.datum.start && now < stream.datum.end,
  );
  const perHour = flowing.reduce(
    (sum, stream) =>
      sum +
      (stream.datum.total * 3_600_000n) /
        BigInt(stream.datum.end - stream.datum.start),
    0n,
  );
  const featured = [...flowing].sort(
    (a, b) => b.datum.end - a.datum.end,
  )[0];
  const status: "offline" | "loading" | "error" | "ok" =
    error === "offline"
      ? "offline"
      : live
        ? "ok"
        : error
          ? "error"
          : "loading";

  // Cifras y avisos fuera de la isla: se actualizan en el HTML estático.
  useEffect(() => {
    const dash = "—";
    const stat = (key: string, value: string) => {
      document
        .querySelectorAll<HTMLElement>(`[data-live-stat="${key}"]`)
        .forEach((node) => {
          node.textContent = value;
        });
    };
    stat("active", live ? String(ada.length) : dash);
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
    const offlineNote = document.querySelector<HTMLElement>(
      "[data-live-offline]",
    );
    if (offlineNote) offlineNote.hidden = !(status === "offline");
    const pending = document.querySelector<HTMLElement>("[data-live-pending]");
    if (pending) {
      if (live?.pending) {
        pending.hidden = false;
        pending.textContent = t.pending(
          live.pending.paused,
          live.pending.feeBps,
          new Date(live.pending.applyAfter).toLocaleString(locale(lang), {
            hour12: false,
          }),
        );
      } else {
        pending.hidden = true;
      }
    }
    const updated = document.querySelector<HTMLElement>("[data-live-status]");
    if (updated) {
      if (status === "ok" && updatedAt) {
        updated.textContent = t.updated(
          new Date(updatedAt).toLocaleTimeString(locale(lang), {
            hour12: false,
          }),
        );
      } else if (status === "loading" && !ready) {
        updated.textContent = t.loading;
      } else if (status === "error" && error !== "offline") {
        updated.textContent = t.errTitle;
      } else {
        updated.textContent = "";
      }
    }
    const dot = document.querySelector<HTMLElement>("[data-live-dot]");
    if (dot) dot.hidden = status !== "ok";
  }, [
    ada.length,
    error,
    lang,
    live,
    locked,
    perHour,
    ready,
    status,
    t,
    updatedAt,
  ]);

  return (
    <div>
      <TiltCard className="lcard neon-frame hud-corners">
        <div aria-live="polite">
          {featured ? (
            <FeaturedStream
              stream={featured}
              now={now}
              t={t}
              explorer={explorer}
            />
          ) : status === "loading" ? (
            <LiveSkeleton label={t.loading} />
          ) : status === "error" ? (
            <div className="lstate lstate-err">
              <b>{t.errTitle}</b>
              <p className="small muted">{t.errBody}</p>
              <div className="row">
                <button className="btn-primary" onClick={retry} disabled={loading}>
                  {loading ? t.loading : t.retry}
                </button>
                {explorer && (
                  <a
                    className="link"
                    href={explorer}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t.explorer} ↗
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div>
              <div className="lcard-head">
                <b>{t.noneTitle}</b>
                <span className="chip">
                  {status === "offline"
                    ? t.soon
                    : sim
                      ? t.simChip
                      : t.liveChip}
                </span>
              </div>
              <p className="muted">{t.noneBody}</p>
              <a href={appHref} className="btn-primary">
                {t.noneCta}
              </a>
            </div>
          )}
          {featured && (
            <p className="small muted lcard-foot">
              {sim ? t.footSim : t.footReal}
            </p>
          )}
        </div>
      </TiltCard>
    </div>
  );
}

/** Carga de la tarjeta en vivo: mismo alto que el pago real, sin salto. */
function LiveSkeleton({ label }: { label: string }) {
  return (
    <div className="lc-skeleton" aria-busy="true">
      <div className="lcard-head">
        <div className="lc-skeleton-head">
          <span className="skel skel-title" />
          <span className="skel skel-sub" />
        </div>
        <span className="skel skel-chip" />
      </div>
      <span className="skel skel-label" />
      <span className="skel skel-amount" />
      <span className="skel skel-note" />
      <span className="skel skel-signal" />
      <span className="skel skel-bar" />
      <span className="skel skel-row" />
      <p className="small muted lc-skeleton-note">{label}</p>
    </div>
  );
}

function FeaturedStream({
  stream,
  now,
  t,
  explorer,
}: {
  stream: Stream;
  now: number;
  t: ReturnType<typeof landingCopy>;
  explorer: string | null;
}) {
  const datum = stream.datum;
  const earned = accrued(datum.total, datum.start, datum.end, now);
  const available = earned - datum.withdrawn;
  const pct = Number((earned * 1000n) / datum.total) / 10;
  const days = Math.max(0, Math.ceil((datum.end - now) / 86_400_000));
  const mins = Math.max(0, Math.ceil((datum.end - now) / 60_000));
  return (
    <div>
      <div className="lcard-head">
        <div>
          <b>{t.liveTitle}</b>
          <div className="small muted">
            #{stream.id.slice(0, 6)} · {t.onlyWorker}
          </div>
        </div>
        <span className="chip chip-live">{t.accruing}</span>
      </div>
      <div className="small muted">{t.availableNow}</div>
      <div className="lbig">
        {formatAda(available, 4)} <span>ADA</span>
      </div>
      <div className="small muted">
        {t.of(
          formatAda(datum.total, 2),
          days >= 2 ? t.days(days) : t.mins(mins),
        )}
      </div>
      <div className="lcard-signal" aria-hidden="true">
        <svg
          className="neon-signal"
          viewBox="0 0 320 40"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="stream-signal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#9be8b8" />
              <stop offset="1" stopColor="#5ee7ff" />
            </linearGradient>
          </defs>
          <path
            className="base"
            d="M0 30 L40 30 L52 18 L64 30 L120 30 L132 10 L144 30 L200 30 L212 22 L224 30 L280 30 L292 14 L304 30 L320 30"
            stroke="url(#stream-signal)"
            strokeWidth="1.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            className="pulse"
            d="M0 30 L40 30 L52 18 L64 30 L120 30 L132 10 L144 30 L200 30 L212 22 L224 30 L280 30 L292 14 L304 30 L320 30"
            stroke="#eaffff"
            strokeWidth="2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="bar" role="img" aria-label={t.availableNow}>
        <i className="bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="lcard-row">
        <div>
          <div className="small muted">{t.claimed}</div>
          <b>{formatAda(datum.withdrawn, 4)} ADA</b>
        </div>
        <span className="lclaim-fake" aria-hidden="true">
          {t.claimMock}
        </span>
      </div>
      {explorer && (
        <p className="small lcard-x">
          <a className="link" href={explorer} target="_blank" rel="noreferrer">
            {t.viewTx}
          </a>
        </p>
      )}
    </div>
  );
}
