import { useMemo, useState } from "react";

import { CaudalLogo } from "./components/CaudalLogo";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";

import {
  buildPassport,
  CaudalContract,
  caudalParamsFor,
  canonicalize,
  checkPassport,
  type CaudalDeployment,
  type HistoryEvent,
  type PassportCheck,
  type PassportEnvelope,
  type PassportMetrics,
  type PassportNetwork,
  parsePassport,
  StreamHistory,
} from "../../off-chain/src/index.ts";
import {
  formatAda,
  friendlyError,
  historySource,
  NET_LABEL,
  NETWORK,
  type Provider,
  resolveNetwork,
  SIM,
  type Wallet,
} from "./caudal";
import { localizePath } from "./i18n";
import { useAppLang } from "./i18n-react";
import { downloadReceiptPdf } from "./lib/receipt";

// Income passport (idea from Marcos Zinga's caudal-app): the worker signs,
// with their own wallet, a summary of what they earned through Caudal. Anyone
// can verify it at /pasaporte: the signature, that it is about this contract,
// and every figure recomputed from the chain. Nothing is uploaded anywhere:
// the worker downloads the file and shares it.

const PASSPORT_NET: PassportNetwork =
  NETWORK === "preprod" ? "preprod" : "devnet";
// Caudal runs only on test networks (devnet, preprod) for now.
const NETWORK_ID = 0;

const ada = (lovelace: string) => `${formatAda(BigInt(lovelace), 2)} ADA`;

function useDay() {
  const { lang } = useAppLang();
  return (ms: number | null) =>
    ms === null
      ? "—"
      : new Date(ms).toLocaleDateString(lang === "en" ? "en-US" : "es-AR");
}

function MetricsTable({ m }: { m: PassportMetrics }) {
  const { t } = useAppLang();
  const day = useDay();
  const daysLabel = t(
    m.daysCovered === 1 ? "{n} día" : "{n} días",
    { n: m.daysCovered },
  );
  const rows: [string, string][] = [
    [t("Ganado en el período"), ada(m.earned)],
    [t("Ya cobrado"), ada(m.settled)],
    [t("Disponible para cobrar"), ada(m.claimable)],
    [t("Comprometido por las empresas"), ada(m.contracted)],
    [t("Promedio mensual"), ada(m.averageMonthly)],
    [
      t("Pagos"),
      t("{n} ({active} activos, {closed} cerrados)", {
        n: m.streams,
        active: m.activeStreams,
        closed: m.closedStreams,
      }),
    ],
    [t("Empresas que le pagaron"), String(m.employers)],
    [
      t("Período"),
      t("{from} → {to} ({days})", {
        from: day(m.firstPayment),
        to: day(m.lastPayment),
        days: daysLabel,
      }),
    ],
  ];
  return (
    <dl className="passport-metrics">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Worker side: build, sign and download the passport. */
export function PassportCard({
  events,
  wallet,
  address,
  scriptAddress,
  policyId,
}: {
  events: HistoryEvent[];
  wallet: Wallet;
  address: string;
  scriptAddress: string;
  policyId: string;
}) {
  const { t, lang } = useAppLang();
  const [privateMode, setPrivateMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const build = (snapshotAt: number) =>
    buildPassport({
      events,
      workerAddress: address,
      network: PASSPORT_NET,
      scriptAddress,
      policyId,
      snapshotAt,
      privateMode,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const preview = useMemo(() => build(Date.now()), [events, address, privateMode]);

  const sign = async () => {
    setErr(null);
    setDone(null);
    setBusy(true);
    try {
      // One fixed snapshot: the file holds exactly the figures that were signed.
      const payload = build(Date.now());
      const sig = await (
        wallet as {
          signData(
            payload: string,
            address?: string,
          ): Promise<{ key: string; signature: string }>;
        }
      ).signData(canonicalize(payload), address);
      const envelope: PassportEnvelope = {
        payload,
        signature: { key: sig.key, signature: sig.signature },
      };
      const name = `caudal-pasaporte-${new Date(payload.snapshotAt).toISOString().slice(0, 10)}.json`;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(envelope, null, 2)], {
          type: "application/json",
        }),
      );
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setDone(name);
    } catch (e) {
      setErr(friendlyError(e, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card passport" aria-labelledby="passport-title">
      <h2 id="passport-title">{t("Pasaporte de ingresos")}</h2>
      <p className="muted small">
        {t(
          "Una constancia de lo que ganaste con Caudal, firmada con tu wallet. Sirve para mostrar ingresos (por ejemplo, para alquilar) sin recibos en papel: cualquiera puede comprobarla contra la cadena en ",
        )}
        <a className="btn-link" href={localizePath("/pasaporte", lang)}>
          {t("Verificar un pasaporte")}
        </a>
        {t(". Firmar no mueve fondos ni publica nada.")}
      </p>
      <MetricsTable m={preview.metrics} />
      <label className="passport-private">
        <input
          type="checkbox"
          checked={privateMode}
          onChange={(e) => setPrivateMode(e.target.checked)}
        />{" "}
        {t(
          "Modo privado: solo totales, sin el detalle de cada pago ni las direcciones de las empresas",
        )}
      </label>
      <div className="passport-actions">
        <button
          className="btn-primary"
          disabled={busy || preview.metrics.streams === 0}
          onClick={() => void sign()}
        >
          {busy ? t("Esperando la firma…") : t("Firmar y descargar")}
        </button>
        <button
          className="btn-outline"
          disabled={pdfBusy || preview.metrics.streams === 0}
          onClick={() => {
            setPdfBusy(true);
            void downloadReceiptPdf(
              preview.metrics,
              address,
              preview.snapshotAt,
            )
              .then(() => setDone(t("el recibo PDF")))
              .catch((e: unknown) =>
                setErr(e instanceof Error ? e.message : friendlyError(e, lang)),
              )
              .finally(() => setPdfBusy(false));
          }}
        >
          {pdfBusy ? t("Generando…") : t("Descargar recibo PDF")}
        </button>
        {preview.metrics.streams === 0 && (
          <span className="small muted">
            {t("Todavía no recibiste pagos con Caudal.")}
          </span>
        )}
      </div>
      {done && (
        <p className="small" role="status">
          {t("Listo: descargaste {file}. Compartilo con quien te lo pida.", {
            file: done,
          })}
        </p>
      )}
      {err && (
        <p className="small passport-err" role="alert">
          {err}
        </p>
      )}
    </section>
  );
}

/** Anyone: check a passport against the chain. */
export function PassportVerifier({
  provider,
  deployment,
}: {
  provider: Provider | null;
  deployment: CaudalDeployment | null;
}) {
  const { t, lang } = useAppLang();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<{
    env: PassportEnvelope;
    check: PassportCheck;
  } | null>(null);

  const verify = async (raw: string) => {
    setErr(null);
    setResult(null);
    setBusy(true);
    try {
      const env = parsePassport(raw);
      if (!provider || !deployment)
        throw new Error(t("No hay conexión con la red."));
      const network = await resolveNetwork(provider);
      // Read-only: nothing is ever signed from this page.
      const contract = new CaudalContract({
        provider,
        network,
        wallet: {} as never,
        params: caudalParamsFor(deployment, NETWORK_ID),
      });
      const events = await new StreamHistory(historySource(provider), {
        scriptAddress: contract.scriptAddress,
        policyId: contract.policyId,
        treasury: deployment.treasury,
        networkId: NETWORK_ID,
        legacy:
          contract.legacyScriptAddress && contract.legacyPolicyId
            ? {
                scriptAddress: contract.legacyScriptAddress,
                policyId: contract.legacyPolicyId,
              }
            : undefined,
      }).refresh();
      const check = await checkPassport(env, events, {
        network: PASSPORT_NET,
        scriptAddress: [
          contract.scriptAddress,
          ...(contract.legacyScriptAddress
            ? [contract.legacyScriptAddress]
            : []),
        ],
        policyId: [
          contract.policyId,
          ...(contract.legacyPolicyId ? [contract.legacyPolicyId] : []),
        ],
      });
      setResult({ env, check });
    } catch (e) {
      setErr(e instanceof Error ? e.message : friendlyError(e, lang));
    } finally {
      setBusy(false);
    }
  };

  const c = result?.check;
  const bound = !!c && c.binding.network && c.binding.script && c.binding.policy;
  const ok = !!c && c.signature && bound && c.chain === "match";
  const mark = (good: boolean) => (good ? "✓" : "✗");

  return (
    <div className="enter-wrap">
      <main className="enter enter-public passport-page">
        <header className="ep-top">
          <a
            className="logo"
            href={localizePath("/", lang)}
            title={t("Qué es Caudal")}
          >
            <CaudalLogo markClassName="logo-mark" wordmarkClassName="logo-word" />
          </a>
          <span className={`netpill net-${SIM ? "demo" : NETWORK}`}>
            <i />{" "}
            {SIM ? (
              t("DEMO · simulación local")
            ) : (
              <>
                {t("Red de prueba · ")}
                <b>{NET_LABEL}</b>
              </>
            )}
          </span>
          <LangSwitch />
          <ThemeToggle label={t("Cambiar entre modo claro y oscuro")} />
        </header>
        <section className="panel join-card">
          <span className="ep-kicker">{t("Verificar")}</span>
          <h1>{t("Pasaporte de ingresos")}</h1>
          <p className="lead">
            {t(
              "Subí o pegá el archivo que te pasó el trabajador. Comprobamos su firma, que sea de este contrato y recalculamos cada cifra desde la cadena. El archivo no sale de tu navegador.",
            )}
          </p>
          <label>
            {t("Archivo del pasaporte (.json)")}
            <input
              type="file"
              accept="application/json,.json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const raw = await f.text();
                setText(raw);
                void verify(raw);
              }}
            />
          </label>
          <label>
            {t("O pegá su contenido")}
            <textarea
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("Pegá acá el contenido del archivo del pasaporte")}
            />
          </label>
          <button
            className="btn-primary"
            disabled={busy || !text.trim()}
            onClick={() => void verify(text)}
          >
            {busy ? t("Leyendo la cadena…") : t("Verificar")}
          </button>
          {err && (
            <p className="passport-err" role="alert">
              {err}
            </p>
          )}
          {result && c && (
            <div
              className={`passport-result ${ok ? "is-ok" : "is-bad"}`}
              role="status"
            >
              <h2>
                {ok
                  ? t("Pasaporte válido")
                  : t("No se puede confiar en este pasaporte")}
              </h2>
              <ul>
                <li>
                  {mark(c.signature)}{" "}
                  {t("Firmado por la wallet del trabajador")}{" "}
                  <code>{result.env.payload.worker.address.slice(0, 24)}…</code>
                </li>
                <li>
                  {mark(bound)}{" "}
                  {t("Es de este contrato y esta red ({net})", {
                    net: NET_LABEL,
                  })}
                </li>
                <li>
                  {mark(c.chain === "match")}{" "}
                  {c.chain === "match"
                    ? t("Las cifras coinciden con la cadena")
                    : t("No coinciden con la cadena: {list}", {
                        list: c.mismatches.join(", "),
                      })}
                </li>
              </ul>
              <p className="small muted">
                {t("Foto al {when}", {
                  when: new Date(
                    result.env.payload.snapshotAt,
                  ).toLocaleString(lang === "en" ? "en-US" : "es-AR"),
                })}
                {result.env.payload.streams === undefined &&
                  t(" · modo privado (solo totales)")}
                {t(". Cifras recalculadas desde la cadena:")}
              </p>
              <MetricsTable m={c.recomputed} />
            </div>
          )}
          <p className="small">
            <a className="btn-link" href={localizePath("/", lang)}>
              {t("← Volver a Caudal")}
            </a>
          </p>
        </section>
      </main>
    </div>
  );
}
