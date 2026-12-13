import {
  Component,
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  accrued,
  accruedPaused,
  creationFee,
  type HistoryEvent,
  type HistoryKind,
  type Stream,
  StreamHistory,
  summarize,
  TX_TTL_MS,
} from "../../off-chain/src/index.ts";
import { PassportCard, PassportVerifier } from "./Passport";
import { CaudalLogo } from "./components/CaudalLogo";
import { LangSwitch } from "./components/LangSwitch";
import { DistributionBar } from "./components/DistributionBar";
import { FiatLine } from "./components/Fiat";
import { ThemeToggle } from "./components/ThemeToggle";
import { currentLang, localizePath, localeOf, translate, type Lang } from "./i18n";
import { LangProvider, useAppLang } from "./i18n-react";
import {
  availableCip30,
  cip30Wallet,
  type Contact,
  createProvider,
  historySource,
  demoMnemonic,
  demoWallet,
  type DemoRole,
  ensureDemoMnemonic,
  formatAda,
  formatAdaExact,
  friendlyError,
  isValidAddress,
  loadContacts,
  loadDeployment,
  loadProofs,
  loadStreamMeta,
  type Proof,
  saveStreamMeta,
  signProof,
  type StreamMeta,
  verifyProof,
  lovelaceBalance,
  NET_LABEL,
  NETWORK,
  SIM,
  type Wallet,
  storeProof,
  type Profile,
  dateTime,
  timeOf,
  dayMonth,
  hourMinute,
  saveProfile,
  loadProfile,
  FAUCET_URL,
  DEMO_ON_DEMAND,
  pct,
  num,
  loadDevAdmin,
  demoSampleTxs,
  demoSampleStreams,
  openSession,
  paymentKeyHash,
  type Provider,
  removeContact,
  resolveNetwork,
  saveContact,
  type Session,
  setDemoMnemonic,
  shortAddr,
  signAndSubmit,
  waitForTx,
  waitUntilChain,
} from "./caudal";
import { pubKeyAddress, serializeAddressObj } from "@meshsdk/core";
import {
  DEMO_PERSON,
  DEMO_TEAM,
  resetDemo,
  teamAddress,
} from "./demo";
import {
  decodeJoinCode,
  encodeJoinCode,
  inviteLink,
  readInvite,
} from "./invite";
import {
  amountOf,
  type DayMark,
  plannedWeek,
  weekOf,
  paidOf,
  adjustOf,
  adjustText,
  WEEKDAYS,
  MARK_ORDER,
  MARKS,
  marksFor,
  weekdaysFor,
  periodLabel,
  ABSENCES,
  clampDays,
  type Employee,
  emptyPayroll,
  importCsv,
  payrollOverview,
  loadPayroll,
  newId,
  type Payroll,
  type Period,
  PERIODS,
  periodMs,
  rateOf,
  savePayroll,
  forgetPayroll,
  csvSafe,
  templateCsv,
  toCsv,
  xlsxToCsv,
} from "./payroll";
import { createReviewGate } from "./review";
import {
  assetDecimals,
  assetFullId,
  assetLabel,
  formatUnits,
  parseUnits,
  rememberDecimals,
  validAsset,
} from "./lib/asset";

// One-screen protocol dashboard. In the real app every number is read from the
// chain (the stream UTxOs, their datums and the Settings UTxO); with `?demo`
// the same code runs against an in-browser simulated ledger (src/demo.ts).
// Deposits, claims, closures and governance changes are detected by diffing
// the chain state on each refresh, and announced as toasts + activity feed
// (+ an optional browser notification while the tab is in the background).

type Config = {
  paused: boolean;
  feeBps: number;
  pending: { paused: boolean; feeBps: number; applyAfter: number } | null;
};

const ROLE_LABEL: Record<DemoRole, string> = {
  employer: "Empresa",
  worker: "Trabajador",
  admin: "Admin",
};

/** A contact as people read it: in the simulated demo, the demo wallets by name. */
function displayName(c: Contact): string {
  if (SIM && c.name === ROLE_LABEL.worker) return DEMO_PERSON.worker;
  if (SIM && c.name === ROLE_LABEL.employer) return DEMO_PERSON.employer;
  return c.name;
}

const DAY_MS = 86_400_000;
const REFRESH_MS = 5_000;
const ADA = 1_000_000n;

/** Etiqueta del activo: "ADA", el nombre legible del token o un prefijo. */
const unitLabel = assetLabel;

/** Nombre corto del período para frases ("semana" / "week"). */
const PERIOD_SHORT: Record<Period, [string, string]> = {
  semana: ["semana", "week"],
  quincena: ["quincena", "fortnight"],
  mes: ["mes", "month"],
};
const periodShort = (p: Period, lang: Lang): string =>
  PERIOD_SHORT[p][lang === "en" ? 1 : 0];


type EventKind =
  "deposit" | "claim" | "done" | "close" | "gov" | "mine" | "info";

/**
 * Streams this tab just closed itself (final claim or cancel): the chain diff
 * then sees them vanish, but your own action already announced it.
 */
const closedByMe = new Set<string>();
type FeedItem = {
  id: number;
  kind: EventKind;
  text: string;
  tx?: string;
  at: number;
};

const KIND_ICON: Record<EventKind, string> = {
  deposit: "↓",
  claim: "↑",
  done: "✓",
  close: "⏹",
  gov: "⚙",
  mine: "✓",
  info: "•",
};

// ------------------------------------------------------------------ app log
// What happened in this browser: chain events seen, actions started, done or
// failed, and errors. Kept in localStorage (last 300) and exportable.

type LogLevel = "event" | "action" | "ok" | "error";
type LogEntry = { at: number; level: LogLevel; text: string; tx?: string };
const LOG_KEY = `caudal.${NETWORK}.log`;
const logListeners = new Set<(l: LogEntry[]) => void>();

function readLog(): LogEntry[] {
  try {
    return JSON.parse(localStorage.getItem(LOG_KEY) ?? "[]") as LogEntry[];
  } catch {
    return [];
  }
}

function appendLog(level: LogLevel, text: string, tx?: string) {
  const next = [{ at: Date.now(), level, text, tx }, ...readLog()].slice(
    0,
    300,
  );
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: the log is best effort
  }
  logListeners.forEach((f) => f(next));
}

if (typeof window !== "undefined") {
  window.addEventListener("error", (e) =>
    appendLog("error", `Error de la app: ${e.message}`),
  );
  window.addEventListener("unhandledrejection", (e) =>
    appendLog(
      "error",
      `Error sin manejar: ${String((e.reason as Error)?.message ?? e.reason)}`,
    ),
  );
}

function download(name: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

// Comma-separated exports: same CSV-injection guard as the payroll file.
const csvCell = (v: string) => csvSafe(v, ",");

export function App({
  view = "app",
}: {
  view?: "app" | "pasaporte" | "unirme";
}) {
  const deployment = useMemo(loadDeployment, []);
  const provider = useMemo<Provider | null>(() => {
    try {
      return createProvider();
    } catch {
      return null;
    }
  }, []);

  // How the user entered (wallet id + role, never a key). Per tab.
  const [access, setAccess] = useState<Access | null>(() => {
    try {
      const a = JSON.parse(
        sessionStorage.getItem(ACCESS_KEY) ?? "null",
      ) as Access | null;
      return a && (a.kind === "cip30" || NETWORK === "devnet") ? a : null;
    } catch {
      return null;
    }
  });
  const enter = (a: Access | null) => {
    if (a) sessionStorage.setItem(ACCESS_KEY, JSON.stringify(a));
    else sessionStorage.removeItem(ACCESS_KEY);
    setAccess(a);
  };

  // Astro routes own the page: /app, /pasaporte and /unirme. The invite
  // payload still travels in the URL fragment, never to the server.
  if (view === "unirme")
    return <JoinPage provider={provider} hash={location.hash} />;
  if (view === "pasaporte")
    return <PassportVerifier provider={provider} deployment={deployment} />;
  if (!deployment || !provider) return <Setup missingProvider={!provider} />;
  if (!access) return <Enter onEnter={enter} />;
  return (
    <ErrorBoundary>
      <Dashboard
        key={JSON.stringify(access)}
        provider={provider}
        access={access}
        onExit={() => enter(null)}
      />
    </ErrorBoundary>
  );
}

type Access =
  { kind: "cip30"; wallet: string } | { kind: "demo"; role: DemoRole };
const ACCESS_KEY = `caudal.${NETWORK}.access`;

const DEMO_CARD: Record<
  DemoRole,
  { title: string; text: string; icon: string }
> = {
  employer: {
    title: "Empresa demo",
    text: "Tiene ADA de prueba para abrir pagos.",
    icon: "🏢",
  },
  worker: {
    title: "Trabajador demo",
    text: "Recibe los pagos de la empresa demo.",
    icon: "👷",
  },
  admin: {
    title: "Admin demo",
    text: SIM
      ? "Gobierna el protocolo de la demo: pausa y comisión."
      : "Usa la clave del admin del devnet local, que lee el servidor de desarrollo. Nunca se pega en la página.",
    icon: "🛡️",
  },
};

/**
 * Sign-in: connect a wallet first. What you can do comes from the chain
 * afterwards (who pays you, whose key governs): choosing a screen never grants
 * a permission, the contract checks every signature.
 */
function Enter({ onEnter }: { onEnter: (a: Access) => void }) {
  const { t, lang } = useAppLang();
  const wallets = availableCip30();
  if (!SIM && NETWORK === "preprod")
    return <EnterPublic wallets={wallets} onEnter={onEnter} />;
  if (SIM) return <EnterDemo onEnter={onEnter} />;
  return (
    <div className="enter-wrap">
      <main className="enter">
        <div className="enter-top">
          <a href={localizePath("/", lang)} className="link">
            ← Caudal
          </a>
          <NetBadge />
          <LangSwitch />
          <ThemeToggle label={t("Cambiar entre modo claro y oscuro")} />
        </div>
        <h1>{t("Conectá tu wallet")}</h1>
        <p className="lead">
          {t(
            "No hay usuario ni contraseña: tu identidad es tu wallet. Después de conectarla vas a ver lo que te corresponde: ",
          )}
          <b>{t("Pagar")}</b>
          {t(" siempre, ")}
          <b>{t("Cobrar")}</b>
          {t(" si alguien te paga, y ")}
          <b>{t("Admin")}</b>
          {t(
            " solo si tu clave gobierna el protocolo. Antes de cada operación te mostramos qué vas a firmar; tus claves nunca salen de la wallet.",
          )}
        </p>
        <NetworkBanner />

        <div className="enter-grid">
          <section className="panel enter-panel">
            <h3>{t("🔐 Wallet CIP-30 · recomendado")}</h3>
            {wallets.length > 0 ? (
              <div className="enter-wallets">
                {wallets.map((w) => (
                  <button
                    key={w.id}
                    className="btn-primary"
                    onClick={() => onEnter({ kind: "cip30", wallet: w.id })}
                  >
                    <img src={w.icon} alt="" width={18} height={18} />{" "}
                    {t("Conectar {wallet}", { wallet: w.name })}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <p className="muted">
                  {t(
                    "No detecté wallets instaladas. Instalá Lace o Eternl y recargá la página.",
                  )}
                </p>
                <div className="row">
                  <a
                    className="btn-ghost btn-a"
                    href="https://www.lace.io/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Descargar Lace")}
                  </a>
                  <a
                    className="btn-ghost btn-a"
                    href="https://eternl.io/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Descargar Eternl")}
                  </a>
                </div>
              </>
            )}
            <p className="small muted">
              {t(
                "La wallet firma cada transacción en su propia ventana; la app nunca ve tus palabras.",
              )}
              {NETWORK === "devnet" &&
                (SIM
                  ? DEMO_ON_DEMAND
                    ? t(
                        " Estás en la demo simulada: usá las billeteras demo de abajo.",
                      )
                    : t(
                        " En la demo simulada usá las billeteras demo: las wallets reales se habilitan cuando el contrato esté en preprod.",
                      )
                  : t(
                      " Ojo: las wallets de navegador no se conectan a un devnet local; para probar acá usá las billeteras demo.",
                    ))}
            </p>
            {DEMO_ON_DEMAND && !SIM && (
              <p className="small">
                {t("¿No tenés una wallet en preprod?")}{" "}
                <a className="link" href={localizePath("/app?demo", lang)}>
                  {t("Probá la demo simulada")}
                </a>{" "}
                {t(" (sin blockchain, en tu navegador).")}
              </p>
            )}
            {DEMO_ON_DEMAND && SIM && (
              <p className="small">
                <a className="link" href={localizePath("/app", lang)}>
                  {t("Ir a la app real en Cardano Preprod")}
                </a>
              </p>
            )}
          </section>

          {NETWORK === "devnet" && (
            <section className="panel enter-panel enter-demo">
              <h3>
                {t("🧪 Billeteras demo ")}
                <span className="chip chip-warn">
                  {SIM ? t("simulado") : t("solo devnet")}
                </span>
              </h3>
              <p className="muted small">
                {t(
                  "Para probar sin instalar nada. Sus claves son públicas: nunca las uses con plata real. Empezá por la empresa: un recorrido guiado te lleva hasta el cobro.",
                )}
              </p>
              <div className="enter-roles">
                {(Object.keys(DEMO_CARD) as DemoRole[]).map((r) => (
                  <button
                    key={r}
                    className="enter-role"
                    onClick={() => onEnter({ kind: "demo", role: r })}
                  >
                    <span className="enter-icon">{DEMO_CARD[r].icon}</span>
                    <b>{t(DEMO_CARD[r].title)}</b>
                    <span className="muted">{t(DEMO_CARD[r].text)}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

/** Network tag, always visible. */
function NetBadge() {
  return (
    <span className={`netbadge net-${SIM ? "demo" : NETWORK}`}>
      {NET_LABEL}
    </span>
  );
}

/** What network this is, what that means, and that the chain is public. */
function NetworkBanner({ scriptAddress }: { scriptAddress?: string }) {
  const { t } = useAppLang();
  return (
    <div className={`netbanner net-${NETWORK}`}>
      <NetBadge />
      <span>
        {SIM
          ? t(
              "Demo simulada: nada se publica y no tiene valor. Se guarda en este navegador; «Reiniciar demo» la vuelve a cero.",
            )
          : NETWORK === "devnet"
            ? t(
                "Red de prueba local: el ADA no tiene valor y la cadena se borra al reiniciar el devnet.",
              )
            : t("Red de prueba pública de Cardano: el ADA no tiene valor.")}{" "}
        {t("Las direcciones y los montos en Cardano son ")}
        <b>{t("públicos")}</b>
        {t(": la app ordena lo que ves, pero no lo vuelve privado.")}
        {NETWORK === "preprod" && scriptAddress && (
          <>
            {" "}
            <a
              href={`https://preprod.cardanoscan.io/address/${scriptAddress}`}
              target="_blank"
              rel="noreferrer"
            >
              {t("Ver el contrato en Cardanoscan ↗")}
            </a>
          </>
        )}
      </span>
    </div>
  );
}

// ------------------------------------------------------------- review step
// Every transaction is shown in plain words, with its real network fee,
// before the wallet is asked to sign it.

type ReviewReq = {
  title: string;
  rows: [string, ReactNode][];
  /** The network fee; null when it could not be read (signing is blocked). */
  fee: bigint | null;
  /** The fee is an estimate for several transactions (payroll batch). */
  feeEstimate?: boolean;
  note?: string;
  confirm: string;
  danger?: boolean;
};
const reviewGate = createReviewGate<ReviewReq>();

/**
 * Ask the user to review a built transaction. Resolves true to sign; with no
 * review modal mounted it cancels (false), never skips the review.
 */
function reviewTx(r: ReviewReq): Promise<boolean> {
  return reviewGate.review(r);
}

/** The built transaction's network fee, or null when it cannot be read. */
function feeOf(built: unknown): bigint | null {
  try {
    const raw = (built as { fee?: unknown }).fee;
    if (raw === undefined || raw === null || raw === "") return null;
    const fee = BigInt(String(raw));
    return fee > 0n ? fee : null;
  } catch {
    return null;
  }
}

function ReviewModal({
  req,
  onClose,
}: {
  req: ReviewReq & { resolve: (ok: boolean) => void };
  onClose: () => void;
}) {
  const { t } = useAppLang();
  const dialogRef = useRef<HTMLDivElement>(null);
  const done = (ok: boolean) => {
    req.resolve(ok);
    onClose();
  };
  // Foco atrapado dentro del diálogo y fondo inerte: con `aria-modal` solo,
  // Tab se escapaba a la barra lateral y a la página de atrás.
  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    const previous = document.activeElement as HTMLElement | null;
    const backdrop = node.parentElement;
    const inertTargets = backdrop?.parentElement
      ? Array.from(backdrop.parentElement.children).filter(
          (el) => el !== backdrop,
        )
      : [];
    for (const el of inertTargets) el.setAttribute("inert", "");
    node.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        done(false);
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === node)
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!node.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      for (const el of inertTargets) el.removeAttribute("inert");
      previous?.focus?.();
    };
    // Se monta una vez por revisión; `done` usa req/onClose del cierre actual.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div
      className="modal-back"
      role="dialog"
      aria-modal="true"
      aria-label={req.title}
    >
      <div className="modal" ref={dialogRef} tabIndex={-1}>
        <h3>{req.title}</h3>
        <p className="small muted">
          {t(
            "Revisá antes de firmar. Después tu wallet te va a pedir la firma: comprobá que muestre la misma red, el mismo monto y el mismo destino.",
          )}
        </p>
        <dl className="facts review">
          <div>
            <dt>{t("Red")}</dt>
            <dd>
              {SIM
                ? t("Demo simulada (sin blockchain)")
                : t("Cardano {net} · red de prueba", { net: NET_LABEL })}
            </dd>
          </div>
          {req.rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div>
            <dt>
              {req.feeEstimate
                ? t("Costo de red estimado (lo cobra Cardano)")
                : t("Costo de red (lo cobra Cardano)")}
            </dt>
            <dd>
              {req.fee === null ? (
                <span className="hint-err">{t("costo desconocido")}</span>
              ) : (
                `${req.feeEstimate ? "≈ " : ""}${formatAda(req.fee, 6)} ADA`
              )}
            </dd>
          </div>
        </dl>
        {req.fee === null && (
          <p className="hint-err small">
            {t(
              "No pude leer el costo de red de esta transacción, así que no te dejo firmarla. Volvé y armala de nuevo.",
            )}
          </p>
        )}
        {req.note && <p className="small muted">{req.note}</p>}
        <p className="small muted">
          {t(
            "La transacción vence en {min} minutos: si tardás más, la red la rechaza y la armás de nuevo.",
            { min: TX_TTL_MS / 60_000 },
          )}
        </p>
        <div className="row modal-actions">
          <button className="btn-ghost" onClick={() => done(false)}>
            {t("Volver")}
          </button>
          <button
            className={req.danger ? "btn-danger strong" : "btn-primary"}
            onClick={() => done(true)}
            disabled={req.fee === null}
          >
            {req.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

const fullAddr = (a: string) => <code className="addr">{a}</code>;

/**
 * " (5 % de este pago: se aplica el mínimo de 1 ADA)" when the 1 ADA minimum
 * makes the fee weigh more than the nominal rate; "" otherwise.
 */
function effectiveFeeNote(
  fee: bigint,
  total: bigint,
  feeBps: number,
  lang: Lang = "es",
): string {
  if (total <= 0n || fee <= 0n) return "";
  const nominal = (total * BigInt(feeBps) + 9_999n) / 10_000n;
  if (fee <= nominal) return "";
  const share = Number((fee * 10_000n) / total) / 100;
  return translate(
    " ({share} % de este pago: se aplica el mínimo de 1 ADA)",
    lang,
    { share: share.toLocaleString(localeOf(lang), { maximumFractionDigits: 2 }) },
  );
}

// ------------------------------------------------------------------ payroll
type RowState = {
  kind: "pagando" | "listo" | "error";
  text?: string;
  tx?: string;
};

/** Size of the simulated demo company's payroll: the demo worker + DEMO_TEAM. */
const SAMPLE_SIZE = DEMO_TEAM.length + 1;

type SamplePerson = [string, string, number, string];

function samplePayroll(workerAddress?: string, lang: Lang = "es"): Payroll {
  const people: SamplePerson[] = [
    ...(workerAddress
      ? [[DEMO_PERSON.worker, "oficial", 5, workerAddress] as SamplePerson]
      : []),
    ...DEMO_TEAM.map(([n, c, d], i): SamplePerson => [n, c, d, teamAddress(i)]),
  ];
  return {
    ...emptyPayroll(lang),
    employees: people.map(([name, categoryId, days, address], i) => ({
      id: `s${i}`,
      name,
      address,
      categoryId,
      days,
      att: SAMPLE_ABSENCES[i]
        ? plannedWeek(days).map((m, d) =>
            d === SAMPLE_ABSENCES[i]![0] ? SAMPLE_ABSENCES[i]![1] : m,
          )
        : undefined,
    })),
  };
}

/** Sample absences for the demo: employee index → [weekday, mark]. */
const SAMPLE_ABSENCES: Record<number, [number, DayMark]> = {
  2: [2, "lluvia"],
  3: [1, "enfermedad"],
  4: [2, "lluvia"],
  6: [0, "ausente"],
  8: [0, "feriado"],
};

function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function InviteBox({
  link,
  name,
  company,
}: {
  link: string;
  name?: string;
  company: string;
}) {
  const { t } = useAppLang();
  const [copied, setCopied] = useState(false);
  const text = t(
    "Hola{name}: {company} te va a pagar el sueldo con Caudal, por streaming en Cardano. Abrí este link, conectá tu wallet y mandame el código que te da: {link}",
    { name: name ? ` ${name}` : "", company, link },
  );
  return (
    <div className="invite-box">
      <code className="invite-link">{link}</code>
      <div className="row">
        <button
          className="btn-outline small"
          onClick={() => {
            void navigator.clipboard?.writeText(link).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
        >
          {copied ? t("¡Copiado!") : t("Copiar link")}
        </button>
        <a
          className="btn-outline small btn-a"
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noreferrer"
        >
          {t("Enviar por WhatsApp")}
        </a>
        <a
          className="btn-outline small btn-a"
          href={`mailto:?subject=${encodeURIComponent(t("{company}: tu sueldo con Caudal", { company }))}&body=${encodeURIComponent(text)}`}
        >
          {t("Enviar por mail")}
        </a>
      </div>
      <p className="small muted">
        {t("Caudal no manda mensajes: lo enviás vos, desde tu WhatsApp o tu mail.")}
      </p>
    </div>
  );
}

/** Where an invited employee connects their wallet and gets a signed code. */
function JoinPage({
  provider,
  hash,
}: {
  provider: Provider | null;
  hash: string;
}) {
  const { t, lang } = useAppLang();
  const inv = readInvite(hash);
  const wallets = availableCip30();
  const [name, setName] = useState(inv?.n ?? "");
  const [out, setOut] = useState<{ code: string; address: string } | null>(
    null,
  );
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const sign = async (connect: () => Promise<Wallet>) => {
    setErr(null);
    setBusy(true);
    try {
      const wallet = await connect();
      const address = await wallet.getChangeAddress();
      const proof = await signProof(wallet, address);
      setOut({
        address,
        code: encodeJoinCode({
          i: inv?.i,
          n: name.trim() || t("Empleado"),
          proof,
        }),
      });
    } catch (e) {
      setErr(friendlyError(e, lang));
    } finally {
      setBusy(false);
    }
  };

  const msg = out
    ? t("Hola{company}, soy {name}. Mi código de Caudal: {code}", {
        company: inv ? ` ${inv.c}` : "",
        name: name.trim() || t("tu empleado"),
        code: out.code,
      })
    : "";
  return (
    <div className="enter-wrap">
      <main className="enter enter-public join">
        <header className="ep-top">
          <a className="logo" href={localizePath("/", lang)} title={t("Volver a la portada")}>
            <CaudalLogo markClassName="logo-mark" wordmarkClassName="logo-word" />
          </a>
          <span className={`netpill net-${SIM ? "demo" : NETWORK}`}>
            <i />{" "}
            {SIM ? (
              t("DEMO · simulado")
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
        {!inv ? (
          <section className="panel join-card">
            <h1>{t("Link inválido")}</h1>
            <p className="muted">
              {t("Pedile a tu empresa que te mande el link de nuevo.")}
            </p>
          </section>
        ) : (
          <section className="panel join-card">
            <span className="ep-kicker">{t("Invitación")}</span>
            <h1>{t("{company} te invita a cobrar con Caudal", { company: inv.c })}</h1>
            <p className="lead">
              {t(
                "Tu sueldo va a fluir por segundo a tu wallet y vas a poder retirar lo ganado cuando quieras. Conectá tu wallet para darle tu dirección a la empresa, firmada por vos.",
              )}
            </p>
            {!out ? (
              <>
                <label>
                  {t("Tu nombre")}
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <div className="ep-connect">
                  {SIM ? (
                    <button
                      className="btn-primary ep-big"
                      disabled={busy || !provider}
                      onClick={() =>
                        void sign(() =>
                          demoWallet(provider!, ensureDemoMnemonic("worker")),
                        )
                      }
                    >
                      {t("Firmar con la billetera demo «Trabajador»")}
                    </button>
                  ) : wallets.length > 0 ? (
                    wallets.map((w) => (
                      <button
                        key={w.id}
                        className="btn-primary ep-big ep-wallet"
                        disabled={busy}
                        onClick={() => void sign(() => cip30Wallet(w.id))}
                      >
                        <img src={w.icon} alt="" width={22} height={22} />
                        <span>{t("Conectar {wallet} y firmar", { wallet: w.name })}</span>
                      </button>
                    ))
                  ) : (
                    <>
                      <p className="ep-note">
                        {t(
                          "Necesitás una wallet de Cardano en el navegador (Chrome, Brave o Edge), en la red ",
                        )}
                        <b>Preprod</b>.
                      </p>
                      <div className="ep-pair">
                        <a
                          className="btn-primary ep-big btn-a"
                          href="https://www.lace.io/"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t("Instalar Lace")}
                        </a>
                        <a
                          className="btn-primary ep-big btn-a"
                          href="https://eternl.io/"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t("Instalar Eternl")}
                        </a>
                      </div>
                    </>
                  )}
                </div>
                <p className="small muted">
                  {t(
                    "La firma no mueve fondos ni cuesta nada: solo prueba que esa dirección es tuya. Nunca te vamos a pedir tus palabras.",
                  )}
                </p>
                {err && <p className="hint-err small">{err}</p>}
              </>
            ) : (
              <>
                <p className="hint-ok">
                  {t(
                    "✓ Listo. Tu wallet {addr} quedó firmada. Mandale este código a {company}:",
                    { addr: shortAddr(out.address), company: inv.c },
                  )}
                </p>
                <textarea
                  className="join-code"
                  readOnly
                  value={out.code}
                  rows={4}
                />
                <div className="row">
                  <button
                    className="btn-primary"
                    onClick={() => {
                      void navigator.clipboard?.writeText(out.code).then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      });
                    }}
                  >
                    {copied ? t("¡Copiado!") : t("Copiar código")}
                  </button>
                  <a
                    className="btn-outline btn-a"
                    href={`https://wa.me/?text=${encodeURIComponent(msg)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Enviar por WhatsApp")}
                  </a>
                  <a
                    className="btn-outline btn-a"
                    href={`mailto:?subject=${encodeURIComponent(t("Mi código de Caudal"))}&body=${encodeURIComponent(msg)}`}
                  >
                    {t("Enviar por mail")}
                  </a>
                </div>
                <p className="small muted">
                  {t(
                    "Cuando la empresa abra tu pago, entrá a la app con esta misma wallet y andá a «Cobrar»: vas a ver tu saldo subir cada segundo.",
                  )}
                </p>
                <a
                  className="link"
                  href={localizePath(SIM ? "/app?demo" : "/app", lang)}
                >
                  {t("Ir a la app →")}
                </a>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function PayrollPage({
  session,
  config,
  balance,
  book,
  demo,
  company,
  isVerified,
  onProof,
  disabled,
  onContacts,
  onMeta,
  run,
  note,
  activeFor,
}: {
  activeFor: (address: string) => ReactNode[];
  session: Session;
  config: Config;
  balance: bigint | null;
  book: Contact[];
  demo: boolean;
  company: string;
  isVerified: (address: string) => boolean;
  onProof: () => void;
  disabled: boolean;
  onContacts: (c: Contact[]) => void;
  onMeta: (m: Record<string, StreamMeta>) => void;
  run: Runner;
  note: Noter;
}) {
  const { t, lang } = useAppLang();
  const [p, setP] = useState<Payroll>(
    () => loadPayroll(session.address) ?? emptyPayroll(lang),
  );
  const [msgs, setMsgs] = useState<string[]>([]);
  const [state, setState] = useState<Record<string, RowState>>({});
  const [draft, setDraft] = useState({
    name: "",
    address: "",
    cat: "",
    days: "5",
  });
  const stop = useRef(false);
  const file = useRef<HTMLInputElement>(null);
  const [inviteFor, setInviteFor] = useState<string | null>(null);
  const [openPay, setOpenPay] = useState<string | null>(null);
  const markDay = (e: Employee, d: number) => {
    const week = weekOf(e).slice();
    week[d] = MARK_ORDER[(MARK_ORDER.indexOf(week[d]) + 1) % MARK_ORDER.length];
    const same = week.every((m, i) => m === plannedWeek(e.days)[i]);
    setEmp(e.id, { att: same ? undefined : week });
  };
  const [code, setCode] = useState("");

  const acceptCode = async () => {
    const c = decodeJoinCode(code);
    if (!c) {
      setMsgs([
        t("Ese texto no es un código de Caudal (empieza con CAUDAL1.)."),
      ]);
      return;
    }
    const a = c.proof.address;
    if (!isValidAddress(a) || !(await verifyProof(c.proof, a))) {
      setMsgs([
        t(
          "La firma del código no es válida: no lo cargué. Pedile que lo genere de nuevo desde su link.",
        ),
      ]);
      return;
    }
    if (self(a)) {
      setMsgs([
        t("Ese código es de tu propia wallet: no podés pagarte a vos mismo."),
      ]);
      return;
    }
    const other = p.employees.find((e) => e.address === a && e.id !== c.i);
    if (other) {
      setMsgs([t("Esa dirección ya es de {name} en la nómina.", { name: other.name })]);
      return;
    }
    storeProof(c.proof);
    onProof();
    const row = c.i ? p.employees.find((e) => e.id === c.i) : undefined;
    if (row) {
      setEmp(row.id, { address: a });
      setMsgs([
        t("Listo: registré la wallet de {name} (firma verificada ✓).", {
          name: row.name,
        }),
      ]);
    } else {
      update({
        ...p,
        employees: [
          ...p.employees,
          {
            id: newId(),
            name: c.n || t("Empleado {n}", { n: p.employees.length + 1 }),
            address: a,
            categoryId: p.categories[0]?.id ?? "",
            days: 5,
          },
        ],
      });
      setMsgs([
        t(
          "Listo: agregué a {name} con su wallet verificada ✓. Revisá su categoría y sus días.",
          { name: c.n },
        ),
      ]);
    }
    setCode("");
  };

  const update = (next: Payroll) => {
    setP(next);
    savePayroll(session.address, next);
  };
  const setEmp = (id: string, patch: Partial<Employee>) =>
    update({
      ...p,
      employees: p.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });

  const self = (a: string) => paymentKeyHash(a) === session.pkh;
  const problemOf = (e: Employee) =>
    !e.address
      ? t("esperando su wallet")
      : !isValidAddress(e.address)
        ? t("dirección inválida")
        : self(e.address)
          ? t("es tu propia wallet")
          : amountOf(p, e) <= 0n
            ? t("monto en 0")
            : null;
  const weeks = PERIODS[p.period].weeks;
  const deposit = BigInt(session.deployment.minDeposit);
  const rows = p.employees.map((e) => {
    const amount = amountOf(p, e);
    const fee = minFee(creationFee(amount, config.feeBps));
    return { e, amount, fee, problem: problemOf(e) };
  });
  const payable = rows.filter(
    (r) => !r.problem && state[r.e.id]?.kind !== "listo",
  );
  const sum = (f: (r: (typeof rows)[number]) => bigint) =>
    payable.reduce((a, r) => a + f(r), 0n);
  const totalAmount = sum((r) => r.amount);
  const totalFees = sum((r) => r.fee);
  const totalDeposits = deposit * BigInt(payable.length);
  const netEstimate = 600_000n * BigInt(payable.length);
  const needed = totalAmount + totalFees + totalDeposits + netEstimate;
  const short = balance !== null && balance < needed;
  const done = rows.filter((r) => state[r.e.id]?.kind === "listo").length;

  const [paste, setPaste] = useState<string | null>(null);
  const onPaste = () => {
    if (!paste?.trim()) return;
    const r = importCsv(paste, p, isValidAddress, lang);
    update(r.payroll);
    setMsgs([
      t(
        r.added === 1 ? "Importé 1 empleado." : "Importé {n} empleados.",
        { n: r.added },
      ),
      ...r.errors,
    ]);
    if (r.added > 0) setPaste(null);
  };
  const overview = payrollOverview(p, (a) => activeFor(a).length > 0);

  const onFile = async (f: File) => {
    let text: string;
    try {
      text = /\.xlsx$/i.test(f.name)
        ? await xlsxToCsv(await f.arrayBuffer(), lang)
        : await f.text();
    } catch (e) {
      setMsgs([
        t("No pude leer «{file}»: {error}", {
          file: f.name,
          error: (e as Error).message,
        }),
      ]);
      return;
    }
    const r = importCsv(text, p, isValidAddress, lang);
    update(r.payroll);
    setMsgs([
      t(
        r.added === 1 ? "Importé 1 empleado." : "Importé {n} empleados.",
        { n: r.added },
      ),
      ...r.errors,
    ]);
  };

  const addRow = () => {
    const address = draft.address.trim();
    if (address && !isValidAddress(address)) {
      setMsgs([
        t("La dirección no es válida: tiene que empezar con addr_test1."),
      ]);
      return;
    }
    if (address && p.employees.some((e) => e.address === address)) {
      setMsgs([t("Esa dirección ya está en la nómina.")]);
      return;
    }
    update({
      ...p,
      employees: [
        ...p.employees,
        {
          id: newId(),
          name:
            draft.name.trim() ||
            t("Empleado {n}", { n: p.employees.length + 1 }),
          address,
          categoryId: draft.cat || p.categories[0]?.id || "",
          days: clampDays(Number(draft.days)) || 5,
        },
      ],
    });
    setDraft({ ...draft, name: "", address: "" });
    setMsgs(
      address
        ? []
        : [
            t(
              "Lo agregué sin wallet: tocá «Invitar» en su fila y mandale el link.",
            ),
          ],
    );
  };

  const pay = () =>
    run(t("Pagando la nómina"), async (step) => {
      const queue = rows.filter(
        (r) => !r.problem && state[r.e.id]?.kind !== "listo",
      );
      if (queue.length === 0) return;
      stop.current = false;
      const ok = await reviewTx({
        title: t("Revisá la nómina: {n} pagos", { n: queue.length }),
        confirm:
          queue.length === 1
            ? t("Empezar: 1 firma")
            : t("Empezar: {n} firmas", { n: queue.length }),
        fee: netEstimate,
        feeEstimate: true,
        rows: [
          [t("Período"), periodLabel(p.period, lang)],
          [t("Empleados"), String(queue.length)],
          [
            t("Sueldos que fluyen"),
            <b key="a">{formatAda(totalAmount, 2)} ADA</b>,
          ],
          [
            t("Comisiones ({fee}, mín. 1 ADA c/u)", {
              fee: pct(config.feeBps),
            }),
            `${formatAda(totalFees, 2)} ADA`,
          ],
          [
            t("Depósitos reembolsables"),
            t("{amount} ADA (vuelven al cerrar cada pago)", {
              amount: formatAda(totalDeposits, 2),
            }),
          ],
          [
            t("Sale de tu billetera (aprox., con red)"),
            <b key="t">{formatAda(needed, 2)} ADA</b>,
          ],
        ],
        note: t(
          "El contrato abre un pago por transacción: tu wallet pedirá una firma por empleado. El monto ya contempla los días de cada uno; el costo de red es aproximado.",
        ),
      });
      if (!ok) return;
      let paid = 0;
      for (const [i, r] of queue.entries()) {
        if (stop.current) break;
        const label = t("{i} de {n} · {name}", {
          i: i + 1,
          n: queue.length,
          name: r.e.name,
        });
        setState((s) => ({ ...s, [r.e.id]: { kind: "pagando" } }));
        try {
          step(t("{job}: armando", { job: label }));
          const start = Date.now();
          const { built, id } = await session.caudal.createStream({
            recipient: r.e.address,
            total: r.amount,
            start,
            end: start + periodMs(p.period),
          });
          step(t("{job}: firmá en tu wallet", { job: label }));
          const tx = await signAndSubmit(built);
          onMeta(
            saveStreamMeta(id, {
              worker: r.e.name,
              concept: t("Nómina · {period}", {
                period: periodLabel(p.period, lang),
              }),
            }),
          );
          if (!book.some((c) => c.address === r.e.address))
            onContacts(saveContact({ name: r.e.name, address: r.e.address }));
          step(t("{job}: esperando confirmación", { job: label }));
          await waitForTx(session.provider, tx);
          setState((s) => ({ ...s, [r.e.id]: { kind: "listo", tx } }));
          setP((cur) => {
            const next = {
              ...cur,
              employees: cur.employees.map((x) =>
                x.id === r.e.id ? { ...x, att: undefined } : x,
              ),
            };
            savePayroll(session.address, next);
            return next;
          });
          paid++;
        } catch (e) {
          setState((s) => ({
            ...s,
            [r.e.id]: { kind: "error", text: friendlyError(e, lang) },
          }));
          if (paid > 0)
            note(
              "info",
              t("Nómina: {paid} de {total} pagos abiertos.", {
                paid,
                total: queue.length,
              }),
            );
          throw e;
        }
      }
      note(
        "mine",
        t(
          paid === 1
            ? "Pagaste la nómina: 1 pago por {period}"
            : "Pagaste la nómina: {n} pagos por {period}",
          { n: paid, period: periodShort(p.period, lang) },
        ),
      );
    });

  const catName = (id: string) =>
    p.categories.find((c) => c.id === id)?.name ?? "—";

  return (
    <div className="payroll stack">
      <section className="card">
        <div className="card-head pr-head">
          <h2>{t("Empleados ({n})", { n: p.employees.length })}</h2>
          <div className="row">
            <button className="btn-ghost" onClick={() => file.current?.click()}>
              {t("Importar Excel / CSV")}
            </button>
            <button
              className="btn-ghost"
              onClick={() => setPaste(paste === null ? "" : null)}
            >
              {t("Pegar desde Excel")}
            </button>
            <a
              className="btn-ghost btn-a"
              href="/ejemplos/nomina-constructora.xlsx"
              download
              title={t(
                "60 empleados ficticios de La Constructora SRL, con direcciones de prueba de preprod",
              )}
            >
              {t("Excel de ejemplo (60)")}
            </a>
            <button
              className="btn-ghost"
              onClick={() =>
                downloadText("nomina-plantilla.csv", templateCsv(lang))
              }
            >
              {t("Descargar plantilla")}
            </button>
            {p.employees.length > 0 && (
              <button
                className="btn-ghost"
                onClick={() => downloadText("nomina.csv", toCsv(p, lang))}
              >
                {t("Exportar")}
              </button>
            )}
            {p.employees.length > 0 && (
              <button
                className="btn-ghost"
                title={t("Borra la nómina guardada en este navegador")}
                onClick={() => {
                  if (
                    !window.confirm(
                      t(
                        "¿Borrar la nómina de este navegador? Se pierden nombres, direcciones, días y asistencia. Los pagos ya abiertos no cambian. Si la querés conservar, exportala antes.",
                      ),
                    )
                  )
                    return;
                  forgetPayroll(session.address);
                  setP(emptyPayroll(lang));
                  setState({});
                  setMsgs([t("Borré la nómina de este navegador.")]);
                }}
              >
                {t("Borrar")}
              </button>
            )}
            {demo && p.employees.length === 0 && (
              <button
                className="btn-outline"
                onClick={() =>
                  update(
                    samplePayroll(
                      book.find((c) => c.name === ROLE_LABEL.worker)?.address,
                      lang,
                    ),
                  )
                }
              >
                {t("Cargar ejemplo: {n} empleados", { n: SAMPLE_SIZE })}
              </button>
            )}
            <input
              ref={file}
              type="file"
              accept=".csv,.xlsx,text/csv"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onFile(f);
                e.target.value = "";
              }}
            />
          </div>
        </div>
        <div className="card-body">
          {p.employees.length > 0 && (
            <dl className="pr-overview" aria-label={t("Resumen del equipo")}>
              <div>
                <dt>{t("Equipo")}</dt>
                <dd>{overview.team}</dd>
              </div>
              <div>
                <dt>{t("Con pago activo")}</dt>
                <dd>
                  {overview.withStream} / {overview.team}
                </dd>
              </div>
              <div>
                <dt>{t("Sin pago")}</dt>
                <dd>{overview.idle}</dd>
              </div>
              <div>
                <dt>
                  {t("Nómina por {period}", {
                    period: periodShort(p.period, lang),
                  })}
                </dt>
                <dd>{formatAda(overview.periodTotal, 2)} ADA</dd>
              </div>
            </dl>
          )}
          {paste !== null && (
            <div className="pr-paste">
              <label>
                {t(
                  "Copiá las celdas en Excel o Google Sheets (con la fila de títulos) y pegalas acá",
                )}
                <textarea
                  rows={5}
                  value={paste}
                  onChange={(e) => setPaste(e.target.value)}
                  placeholder={
                    lang === "en"
                      ? "name\taddress\tcategory\tdays\tdaily_rate"
                      : "nombre\tdireccion\tcategoria\tdias\tvalor_dia"
                  }
                />
              </label>
              <div className="row">
                <button
                  className="btn-primary"
                  disabled={!paste.trim()}
                  onClick={onPaste}
                >
                  {t("Importar lo pegado")}
                </button>
                <button className="btn-ghost" onClick={() => setPaste(null)}>
                  {t("Cancelar")}
                </button>
              </div>
            </div>
          )}
          <p className="small muted">
            {t(
              "Subí tu Excel (.xlsx) o un CSV con las columnas nombre, direccion, categoria, dias (por semana) y valor_dia (en ADA; si falta, usa el de la categoría). Las categorías nuevas se crean solas.",
            )}
          </p>
          <p className="small pr-privacy">
            {t(
              "🔒 La nómina se guarda solo en este navegador: no se publica ni se envía a un servidor.",
            )}
          </p>
          <div className="pr-join">
            <div>
              <b>{t("Sumá empleados con un link")}</b>
              <span className="small muted">
                {t(
                  "Cada empleado abre el link, conecta su wallet y te manda un código firmado. Lo pegás acá y la dirección se carga verificada.",
                )}
              </span>
            </div>
            <button
              className="btn-ghost"
              onClick={() => setInviteFor(inviteFor === "*" ? null : "*")}
            >
              {t("Link general")}
            </button>
          </div>
          {inviteFor === "*" && (
            <InviteBox
              link={inviteLink({ c: company }, demo)}
              company={company}
            />
          )}
          <div className="pr-code">
            <input
              placeholder={t("Pegá acá el código que te mandó el empleado (CAUDAL1.…)")}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button
              className="btn-outline"
              disabled={!code.trim()}
              onClick={() => void acceptCode()}
            >
              {t("Cargar código")}
            </button>
          </div>
          {msgs.length > 0 && (
            <div className="pr-msgs">
              {msgs.map((m, i) => (
                <p
                  key={i}
                  className={
                    i === 0 &&
                    /^(Import|Listo|Lo agregué|Borré|Imported|Done)/.test(m)
                      ? "hint-ok small"
                      : "hint-err small"
                  }
                >
                  {m}
                </p>
              ))}
            </div>
          )}

          {p.employees.length > 0 && (
            <div className="pr-table-wrap">
              <table className="pr-table">
                <thead>
                  <tr>
                    <th>{t("Empleado")}</th>
                    <th>{t("Categoría")}</th>
                    <th>{t("Días/sem.")}</th>
                    <th>{t("ADA/día")}</th>
                    <th className="num">{t("A pagar")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ e, amount, problem }) => {
                    const st = state[e.id];
                    const active = e.address ? activeFor(e.address) : [];
                    return (
                      <Fragment key={e.id}>
                        <tr className={st?.kind ?? ""}>
                          <td>
                            <input
                              className="pr-name"
                              value={e.name}
                              onChange={(ev) =>
                                setEmp(e.id, { name: ev.target.value })
                              }
                            />
                            <span className="pr-addr">
                              {e.address ? (
                                <code title={e.address}>
                                  {shortAddr(e.address)}
                                </code>
                              ) : null}
                              {e.address && isVerified(e.address) ? (
                                <span className="pr-ok">
                                  {" "}
                                  {t("✓ registrado")}
                                </span>
                              ) : (
                                <button
                                  className="pr-invite"
                                  onClick={() =>
                                    setInviteFor(
                                      inviteFor === e.id ? null : e.id,
                                    )
                                  }
                                >
                                  {e.address
                                    ? t("pedir verificación")
                                    : t("⏳ pendiente · Invitar")}
                                </button>
                              )}
                              {problem && e.address && (
                                <span className="hint-err small">
                                  {" "}
                                  · {problem}
                                </span>
                              )}
                            </span>
                            {inviteFor === e.id && (
                              <InviteBox
                                link={inviteLink(
                                  { c: company, n: e.name, i: e.id },
                                  demo,
                                )}
                                name={e.name}
                                company={company}
                              />
                            )}
                          </td>
                          <td>
                            <select
                              value={e.categoryId}
                              onChange={(ev) =>
                                setEmp(e.id, {
                                  categoryId: ev.target.value,
                                  rate: undefined,
                                })
                              }
                            >
                              {p.categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              value={e.days}
                              onChange={(ev) =>
                                setEmp(e.id, { days: Number(ev.target.value) })
                              }
                            >
                              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              className="pr-rate"
                              inputMode="decimal"
                              value={String(rateOf(p, e)).replace(
                                ".",
                                lang === "en" ? "." : ",",
                              )}
                              onChange={(ev) => {
                                const v = Number(
                                  ev.target.value.replace(",", "."),
                                );
                                setEmp(e.id, {
                                  rate:
                                    Number.isFinite(v) && v > 0 ? v : undefined,
                                });
                              }}
                            />
                          </td>
                          <td className="num">
                            <b>{formatAda(amount, 2)}</b>
                            <span className="muted small">
                              {" "}
                              {e.days}×{num(rateOf(p, e), 2)}×{weeks}
                            </span>
                            {adjustText(p, e, lang) && (
                              <span
                                className={`pr-adj small ${adjustOf(p, e).days < 0 ? "neg" : "pos"}`}
                              >
                                {adjustText(p, e, lang)}
                              </span>
                            )}
                          </td>
                          <td className="pr-state">
                            {st?.kind === "listo" ? (
                              <span className="hint-ok small">
                                {t("✓ pagado")}
                              </span>
                            ) : st?.kind === "pagando" ? (
                              <span className="small muted">
                                {t("pagando…")}
                              </span>
                            ) : st?.kind === "error" ? (
                              <span className="hint-err small" title={st.text}>
                                {t("falló")}
                              </span>
                            ) : (
                              <button
                                className="btn-icon"
                                title={t("Quitar a {name} ({cat})", {
                                  name: e.name,
                                  cat: catName(e.categoryId),
                                })}
                                disabled={disabled}
                                onClick={() =>
                                  update({
                                    ...p,
                                    employees: p.employees.filter(
                                      (x) => x.id !== e.id,
                                    ),
                                  })
                                }
                              >
                                ✕
                              </button>
                            )}
                            {active.length > 0 && (
                              <button
                                className="pr-live"
                                title={t("Ver o cancelar su pago en curso")}
                                onClick={() =>
                                  setOpenPay(openPay === e.id ? null : e.id)
                                }
                              >
                                {t("● en curso")}
                              </button>
                            )}
                          </td>
                        </tr>
                        {openPay === e.id && active.length > 0 && (
                          <tr className="pr-live-row">
                            <td colSpan={6}>
                              <p className="small muted">
                                {t(
                                  "Si {name} va a faltar varios días, cancelá su pago en curso: se queda con lo que ya ganó y el resto vuelve a vos. Después le abrís uno nuevo cuando vuelva.",
                                  { name: e.name },
                                )}
                              </p>
                              {active}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="pr-add">
            <input
              placeholder={t("Nombre")}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
            <input
              placeholder={t("Dirección addr_test1… (o vacío e invitalo)")}
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
            />
            <select
              value={draft.cat || p.categories[0]?.id}
              onChange={(e) => setDraft({ ...draft, cat: e.target.value })}
            >
              {p.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={draft.days}
              onChange={(e) => setDraft({ ...draft, days: e.target.value })}
              title={t("Días por semana")}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d === 1 ? t("{n} día", { n: d }) : t("{n} días", { n: d })}
                </option>
              ))}
            </select>
            <button className="btn-outline" onClick={addRow}>
              {t("+ Agregar")}
            </button>
          </div>

          {p.employees.length > 0 && (
            <div className="att">
              <div className="att-head">
                <div>
                  <b>{t("Asistencia de la semana")}</b>
                  <span className="small muted">
                    {t(
                      "Tocá un día para marcarlo: ✓ trabajó, F feriado, Ll lluvia, E enfermedad, A ausente, · no trabaja ese día. El próximo pago ajusta la diferencia.",
                    )}
                  </span>
                </div>
                <div className="att-paid">
                  <span className="small">{t("Se pagan igual:")}</span>
                  {ABSENCES.map((a) => (
                    <label key={a} className="small">
                      <input
                        type="checkbox"
                        checked={paidOf(p)[a]}
                        onChange={(ev) =>
                          update({
                            ...p,
                            paid: { ...paidOf(p), [a]: ev.target.checked },
                          })
                        }
                      />{" "}
                      {marksFor(lang)[a].label}
                    </label>
                  ))}
                </div>
              </div>
              <div className="pr-table-wrap">
                <table className="att-table">
                  <thead>
                    <tr>
                      <th>{t("Empleado")}</th>
                      {weekdaysFor(lang).map((d) => (
                        <th key={d}>{d}</th>
                      ))}
                      <th className="num">{t("Ajuste")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.employees.map((e) => {
                      const adj = adjustOf(p, e);
                      return (
                        <tr key={e.id}>
                          <td>{e.name}</td>
                          {weekOf(e).map((m, d) => (
                            <td key={d}>
                              <button
                                className={`att-day m-${m}${
                                  m !== "trabajo" && m !== "franco"
                                    ? paidOf(p)[
                                        m as keyof ReturnType<typeof paidOf>
                                      ]
                                      ? " paid"
                                      : " unpaid"
                                    : ""
                                }`}
                                title={`${weekdaysFor(lang)[d]}: ${marksFor(lang)[m].label}`}
                                disabled={disabled}
                                onClick={() => markDay(e, d)}
                              >
                                {marksFor(lang)[m].short}
                              </button>
                            </td>
                          ))}
                          <td className="num">
                            {adj.days === 0 ? (
                              <span className="muted small">—</span>
                            ) : (
                              <span
                                className={`pr-adj small ${adj.days < 0 ? "neg" : "pos"}`}
                              >
                                {adjustText(p, e, lang)} ·{" "}
                                {adj.days < 0 ? "−" : "+"}
                                {num(Math.abs(adj.days) * rateOf(p, e), 2)} ADA
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="pr-side">
        <section className="card">
          <div className="card-head">
            <h2>{t("Categorías")}</h2>
          </div>
          <div className="card-body">
            {p.categories.map((c) => (
              <div key={c.id} className="pr-cat">
                <input
                  value={c.name}
                  onChange={(e) =>
                    update({
                      ...p,
                      categories: p.categories.map((x) =>
                        x.id === c.id ? { ...x, name: e.target.value } : x,
                      ),
                    })
                  }
                />
                <div className="suffix">
                  <input
                    inputMode="decimal"
                    value={String(c.rate).replace(
                      ".",
                      lang === "en" ? "." : ",",
                    )}
                    onChange={(e) => {
                      const v = Number(e.target.value.replace(",", "."));
                      if (!Number.isFinite(v) || v < 0) return;
                      update({
                        ...p,
                        categories: p.categories.map((x) =>
                          x.id === c.id ? { ...x, rate: v } : x,
                        ),
                      });
                    }}
                  />
                  <span>{t("ADA/día")}</span>
                </div>
              </div>
            ))}
            <button
              className="btn-ghost small"
              onClick={() =>
                update({
                  ...p,
                  categories: [
                    ...p.categories,
                    { id: newId("c"), name: t("Nueva categoría"), rate: 25 },
                  ],
                })
              }
            >
              {t("+ Categoría")}
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>{t("Pagar el período")}</h2>
          </div>
          <div className="card-body">
            <label>
              {t("Período")}
              <select
                value={p.period}
                onChange={(e) =>
                  update({ ...p, period: e.target.value as Period })
                }
              >
                {(Object.keys(PERIODS) as Period[]).map((k) => (
                  <option key={k} value={k}>
                    {periodLabel(k, lang)}
                  </option>
                ))}
              </select>
            </label>
            <div className="summary">
              <div>
                <span>{t("Empleados a pagar")}</span>
                <b>{payable.length}</b>
              </div>
              <div>
                <span>{t("Sueldos")}</span>
                <b>{formatAda(totalAmount, 2)} ADA</b>
              </div>
              <div>
                <span>{t("Comisiones")}</span>
                <b>{formatAda(totalFees, 2)} ADA</b>
              </div>
              <div>
                <span>{t("Depósitos (vuelven)")}</span>
                <b>{formatAda(totalDeposits, 2)} ADA</b>
              </div>
              <div className="total">
                <span>{t("Sale de tu billetera ≈")}</span>
                <b>{formatAda(needed, 2)} ADA</b>
              </div>
            </div>
            <div className="small">
              <FiatLine lovelace={needed} />
            </div>
            {short && (
              <p className="small hint-warn">
                {t("No te alcanza: tenés {have} ADA y necesitás ≈ {need}.", {
                  have: formatAda(balance ?? 0n, 2),
                  need: formatAda(needed, 2),
                })}
              </p>
            )}
            {done > 0 && (
              <p className="small hint-ok">
                {t("{done} de {total} ya pagados en esta sesión.", {
                  done,
                  total: rows.length,
                })}
              </p>
            )}
            <button
              className="btn-primary big"
              disabled={disabled || payable.length === 0 || short}
              onClick={pay}
            >
              {t("Pagar nómina ({n}) →", { n: payable.length })}
            </button>
            {disabled && (
              <button
                className="btn-ghost small"
                onClick={() => {
                  stop.current = true;
                }}
              >
                {t("Detener después del pago en curso")}
              </button>
            )}
            <p className="small muted center">
              {t(
                "Una firma por empleado: el contrato abre un pago por transacción.",
              )}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

/** A render bug shows a way out instead of a blank page. */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    appendLog("error", translate("La pantalla falló: {error}", "es", { error: error.message }));
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <LangProvider lang={currentLang()}>
        <main className="setup">
          <Brand />
          <section className="panel">
            <h2>{translate("Algo se rompió en la pantalla", currentLang())}</h2>
            <p className="muted">
              {translate(
                "Tus fondos no se tocan: están en el contrato y solo se mueven con tu firma. Recargá la página; el detalle quedó en el log.",
                currentLang(),
              )}
            </p>
            <pre>{this.state.error.message}</pre>
            <button className="btn-primary" onClick={() => location.reload()}>
              {translate("Recargar", currentLang())}
            </button>
          </section>
        </main>
      </LangProvider>
    );
  }
}

function Setup({ missingProvider }: { missingProvider: boolean }) {
  const { t, lang } = useAppLang();
  // On the published site this is a visitor, not a developer.
  if (import.meta.env.PROD)
    return (
      <div className="enter-wrap">
        <main className="enter">
          <div className="enter-top">
            <a href={localizePath("/", lang)} className="link">
              ← Caudal
            </a>
            <NetBadge />
            <LangSwitch />
            <ThemeToggle label={t("Cambiar entre modo claro y oscuro")} />
          </div>
          <h1>{t("La app se habilita pronto")}</h1>
          <p className="lead">
            {t(
              "Estamos publicando el contrato de Caudal en {network}, la red de prueba pública. Apenas esté listo, desde acá vas a poder conectar tu wallet, crear pagos que fluyen por segundo y cobrarlos.",
              { network: NETWORK === "preprod" ? "Cardano Preprod" : NETWORK },
            )}
          </p>
          <div className="row">
            <a
              className="btn-primary btn-a"
              href={localizePath("/#como", lang)}
            >
              {t("Ver cómo funciona")}
            </a>
            <a
              className="btn-ghost btn-a"
              href="https://github.com/isoale/Brigada_Hackathon_DevX"
              target="_blank"
              rel="noreferrer"
            >
              {t("Ver el código")}
            </a>
          </div>
        </main>
      </div>
    );
  return (
    <main className="setup">
      <Brand />
      <section className="panel">
        <h2>{t("Falta un paso")}</h2>
        {missingProvider ? (
          <p>
            {t("Para {network} definí ", { network: NETWORK })}
            <code>VITE_BLOCKFROST_PROJECT_ID</code>
            {t(" en ")}
            <code>frontend/.env.local</code>
            {t(
              " (o en las variables de entorno del proyecto en Vercel) y volvé a desplegar.",
            )}
          </p>
        ) : (
          <>
            <p>
              {t("No encontré ")}
              <code>deployments/{NETWORK}.json</code>
              {t(
                ". Lanzá el protocolo una vez desde la terminal y recargá:",
              )}
            </p>
            <pre>just -f off-chain/Justfile settings-init</pre>
            {NETWORK === "preprod" && (
              <p className="muted small">
                {t(
                  "En preprod, ese comando escribe deployments/preprod.json: hay que subirlo al repo para que la versión publicada lo incluya.",
                )}
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function Brand() {
  const { t, lang } = useAppLang();
  return (
    <a className="brand" href={localizePath("/", lang)} title={t("Volver a la portada")}>
      <span className="dot" />
      <b>Caudal</b>
      <span className="muted">{t("El sueldo se suelta segundo a segundo")}</span>
    </a>
  );
}

// ------------------------------------------------------------------ helpers

function lovelaceIn(s: Stream): bigint {
  return BigInt(
    s.utxo.output.amount.find((a) => a.unit === "lovelace")?.quantity ?? "0",
  );
}

/** Lovelace per ms, as a float (display only). */
function rate(s: Stream): number {
  return Number(s.datum.total) / (s.datum.end - s.datum.start);
}

function flowingAt(s: Stream, now: number): boolean {
  return (
    now >= s.datum.start &&
    now < s.datum.end &&
    !(s.datum.pausedSince > 0 && now >= s.datum.pausedSince)
  );
}

function timeLeft(ms: number): string {
  const lang = currentLang();
  if (ms <= 0) return translate("terminado", lang);
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ends = (value: string) => translate("termina en {value}", lang, { value });
  if (d > 0) return ends(`${d} d ${h} h`);
  if (h > 0) return ends(`${h} h ${m} min`);
  if (m > 0) return ends(`${m} min ${s % 60} s`);
  return ends(`${s} s`);
}

/**
 * Two worked examples of the per-stream fee, next to the create form: a large
 * payment where the percentage applies and a small one where the 1 ADA
 * minimum applies (so the effective rate is visible before signing).
 */
function FeeExamples({ feeBps }: { feeBps: number }) {
  const { t } = useAppLang();
  const rows = [1_000n, 100n, 20n].map((ada) => {
    const total = ada * ADA;
    const fee = minFee(creationFee(total, feeBps));
    const share = Number((fee * 10_000n) / total) / 100;
    return { ada, fee, share, min: fee > creationFee(total, feeBps) };
  });
  return (
    <div className="small muted fee-examples" data-testid="fee-examples">
      <b>
        {t("Cómo se calcula la comisión ({fee} por pago, mínimo 1 ADA):", {
          fee: pct(feeBps),
        })}
      </b>
      <ul>
        {rows.map((r) => (
          <li key={String(r.ada)}>
            {t("Pago de {amount} ADA → comisión {fee} ADA ({share} %{min})", {
              amount: r.ada.toLocaleString(localeOf(currentLang())),
              fee: formatAda(r.fee, 2),
              share: r.share.toLocaleString(localeOf(currentLang()), {
                maximumFractionDigits: 2,
              }),
              min: r.min ? t(", rige el mínimo") : "",
            })}
          </li>
        ))}
      </ul>
    </div>
  );
}

function minFee(fee: bigint): bigint {
  return fee < ADA ? ADA : fee;
}

// ---------------------------------------------------------------- dashboard

type Step = (text: string) => void;
type Runner = (
  label: string,
  fn: (step: Step) => Promise<void>,
) => Promise<void>;
type Noter = (kind: EventKind, text: string, tx?: string) => void;

function Dashboard({
  provider,
  access,
  onExit,
}: {
  provider: Provider;
  access: Access;
  onExit: () => void;
}) {
  const { t, lang } = useAppLang();
  const deployment = useMemo(() => loadDeployment()!, []);
  const demo = access.kind === "demo";
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<DemoRole>(
    access.kind === "demo" ? access.role : "employer",
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [toasts, setToasts] = useState<FeedItem[]>([]);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [config, setConfig] = useState<Config | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [demoBook, setDemoBook] = useState<Contact[]>([]);
  const [contacts, setContacts] = useState<Contact[]>(loadContacts);
  const [now, setNow] = useState(Date.now());
  const [viewSel, setViewSel] = useState<DemoRole>("employer");
  // With a real wallet the first screen follows the chain: "Cobrar" when
  // someone pays you, otherwise "Pagar". You can switch any time.
  const viewPicked = useRef(false);
  const [review, setReview] = useState<
    (ReviewReq & { resolve: (ok: boolean) => void }) | null
  >(null);
  useEffect(() => reviewGate.register(setReview), []);
  const [lastSync, setLastSync] = useState<number | null>(null);
  const [browserAlerts, setBrowserAlerts] = useState(
    () =>
      typeof Notification !== "undefined" &&
      Notification.permission === "granted",
  );
  const [unseen, setUnseen] = useState(0);
  const [page, setPage] = useState<Page>("resumen");
  const [hist, setHist] = useState<"history" | "feed" | "log">("history");
  const [logSince, setLogSince] = useState(() => Date.now());
  const [log, setLog] = useState<LogEntry[]>(readLog);
  useEffect(() => {
    logListeners.add(setLog);
    return () => void logListeners.delete(setLog);
  }, []);
  // Errors of this visit only (older ones stay readable in the log).
  const logErrors = log.filter(
    (l) => l.level === "error" && l.at >= logSince,
  ).length;
  const [meta, setMeta] = useState<Record<string, StreamMeta>>(loadStreamMeta);
  const [proofs, setProofs] = useState<Record<string, Proof>>(loadProofs);
  const [verified, setVerified] = useState<Set<string>>(new Set());
  const nextId = useRef(1);

  // Re-check every stored proof of control (signature against its address).
  useEffect(() => {
    (async () => {
      const ok = new Set<string>();
      for (const [address, proof] of Object.entries(proofs)) {
        if (await verifyProof(proof, address)) ok.add(paymentKeyHash(address));
      }
      setVerified(ok);
    })();
  }, [proofs]);
  const isVerified = useCallback(
    (address: string) => verified.has(paymentKeyHash(address)),
    [verified],
  );

  // Names for addresses: saved contacts first, then the devnet demo wallets.
  // Simulated demo: the employer starts with an 11-employee sample payroll,
  // and those employees are in the agenda (Trabajadores, Crear pago).
  const [payrollTick, setPayrollTick] = useState(0);
  useEffect(() => {
    if (!SIM) return;
    const boss = demoBook.find((c) => c.name === ROLE_LABEL.employer)?.address;
    const worker = demoBook.find((c) => c.name === ROLE_LABEL.worker)?.address;
    if (!boss || !worker) return;
    let p = loadPayroll(boss);
    // A sample saved by an older demo (10 people): replace it with the current one.
    const oldSample =
      !!p &&
      p.employees.length !== SAMPLE_SIZE &&
      p.employees.length > 0 &&
      p.employees.every((e) => e.id.startsWith("s"));
    if (!p || oldSample) {
      p = samplePayroll(worker, lang);
      savePayroll(boss, p);
    }
    // The demo company and worker have names (only in this browser).
    if (!loadProfile(boss).name) saveProfile(boss, { name: DEMO_PERSON.employer });
    if (!loadProfile(worker).name) saveProfile(worker, { name: DEMO_PERSON.worker });
    // What each pre-opened payment is for.
    const metaNow = loadStreamMeta();
    let metaNext: Record<string, StreamMeta> | null = null;
    for (const s of demoSampleStreams())
      if (!metaNow[s.id])
        metaNext = saveStreamMeta(s.id, {
          worker: s.worker,
          concept: s.concept,
          company: DEMO_PERSON.employer,
        });
    if (metaNext) setMeta(metaNext);
    const have = new Set(loadContacts().map((c) => c.address));
    let list: Contact[] | null = null;
    for (const e of p.employees)
      if (e.address && e.address !== worker && !have.has(e.address))
        list = saveContact({ name: e.name, address: e.address });
    if (list) setContacts(list);
    setPayrollTick((t) => t + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoBook, lang]);
  const payrollSummary = useMemo(() => {
    if (!session?.address) return null;
    const p = loadPayroll(session.address);
    if (!p) return null;
    let total = 0n;
    for (const e of p.employees) total += amountOf(p, e);
    return {
      count: p.employees.length,
      total,
      period: periodShort(p.period, lang),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, payrollTick, page, lang]);

  const book = useMemo(() => [...contacts, ...demoBook], [contacts, demoBook]);
  const names = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of [...demoBook, ...contacts])
      map[paymentKeyHash(c.address)] = c.name;
    // Simulated demo: the company and the worker by name, not by role.
    if (SIM)
      for (const c of demoBook) {
        const who =
          c.name === ROLE_LABEL.employer
            ? DEMO_PERSON.employer
            : c.name === ROLE_LABEL.worker
              ? DEMO_PERSON.worker
              : null;
        if (who) map[paymentKeyHash(c.address)] = who;
      }
    map[deployment.settings.authKeyHash] ??= "Admin";
    return map;
  }, [demoBook, contacts, deployment]);
  const nameOf = useCallback(
    (address: string) => names[paymentKeyHash(address)] ?? shortAddr(address),
    [names],
  );
  const nameOfRef = useRef(nameOf);
  nameOfRef.current = nameOf;

  // ---- notifications
  const browserAlertsRef = useRef(browserAlerts);
  browserAlertsRef.current = browserAlerts;

  const seenTx = useRef(new Set<string>());
  const note: Noter = useCallback((kind, text, tx) => {
    // One entry per transaction: your own action and the chain event it
    // causes are the same thing.
    if (tx) {
      if (seenTx.current.has(tx)) return;
      seenTx.current.add(tx);
    }
    const item: FeedItem = {
      id: nextId.current++,
      kind,
      text,
      tx,
      at: Date.now(),
    };
    appendLog(kind === "mine" ? "ok" : "event", text, tx);
    setFeed((f) => [item, ...f].slice(0, 40));
    setToasts((t) => [...t, item].slice(-4));
    setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== item.id)),
      6_000,
    );
    if (document.hidden) {
      setUnseen((n) => n + 1);
      if (
        browserAlertsRef.current &&
        typeof Notification !== "undefined" &&
        kind !== "info"
      ) {
        new Notification("Caudal", { body: text, tag: `caudal-${item.id}` });
      }
    }
  }, []);

  useEffect(() => {
    const onVisible = () => !document.hidden && setUnseen(0);
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  useEffect(() => {
    document.title =
      unseen > 0
        ? `(${unseen}) Caudal`
        : t("Caudal · pagos que fluyen por segundo");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unseen, lang]);

  const toggleBrowserAlerts = async () => {
    if (typeof Notification === "undefined") {
      setError(t("Este navegador no soporta notificaciones."));
      return;
    }
    if (browserAlerts) return setBrowserAlerts(false);
    const permission = await Notification.requestPermission();
    setBrowserAlerts(permission === "granted");
    if (permission !== "granted")
      setError(t("No diste permiso de notificaciones al navegador."));
  };

  // ---- wallets
  useEffect(() => {
    if (NETWORK !== "devnet") return;
    (async () => {
      const out: Contact[] = [];
      for (const r of ["employer", "worker", "admin"] as DemoRole[]) {
        const words =
          r === "admin" ? demoMnemonic("admin") : ensureDemoMnemonic(r);
        if (!words) continue;
        const w = await demoWallet(provider, words);
        out.push({ name: ROLE_LABEL[r], address: await w.getChangeAddress() });
      }
      setDemoBook(out);
    })().catch(() => {});
  }, [provider, session]);

  const connectDemo = useCallback(
    async (r: DemoRole) => {
      setError(null);
      const words =
        r === "admin"
          ? (demoMnemonic("admin") ??
            (SIM ? ensureDemoMnemonic("admin") : await loadDevAdmin()))
          : ensureDemoMnemonic(r);
      if (!words) {
        setSession(null);
        return;
      }
      const network = await resolveNetwork(provider);
      const wallet = await demoWallet(provider, words);
      setSession(await openSession(provider, network, deployment, wallet));
    },
    [provider, deployment],
  );

  useEffect(() => {
    if (demo)
      connectDemo(role).catch((e) => setError(friendlyError(e, lang)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, role, connectDemo, lang]);

  const connectCip30 = async (name: string) => {
    try {
      setError(null);
      const network = await resolveNetwork(provider);
      setSession(
        await openSession(
          provider,
          network,
          deployment,
          await cip30Wallet(name),
        ),
      );
    } catch (e) {
      setError(friendlyError(e, lang));
    }
  };
  useEffect(() => {
    if (access.kind === "cip30") void connectCip30(access.wallet);
    // Connect once, with the wallet chosen on the sign-in screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- chain state + event detection
  const prevStreams = useRef<Map<string, Stream> | null>(null);
  const prevConfig = useRef<Config | null>(null);

  const detectEvents = useCallback(
    (list: Stream[], cfg: Config) => {
      const name = nameOfRef.current;
      const prev = prevStreams.current;
      if (prev) {
        const current = new Map(list.map((s) => [s.id, s]));
        for (const s of list) {
          const before = prev.get(s.id);
          if (!before) {
            note(
              "deposit",
              t(
                "Depósito: {sender} abrió un stream de {amount} ADA para {recipient}",
                {
                  sender: name(s.datum.sender),
                  amount: formatAda(s.datum.total, 2),
                  recipient: name(s.datum.recipient),
                },
              ),
              s.utxo.input.txHash,
            );
          } else if (s.datum.withdrawn > before.datum.withdrawn) {
            note(
              "claim",
              t("Retiro: {recipient} cobró {amount} ADA", {
                recipient: name(s.datum.recipient),
                amount: formatAda(
                  s.datum.withdrawn - before.datum.withdrawn,
                  2,
                ),
              }),
              s.utxo.input.txHash,
            );
          }
        }
        for (const [id, s] of prev) {
          if (!current.has(id) && !closedByMe.has(id)) {
            const completed = Date.now() >= s.datum.end;
            note(
              completed ? "done" : "close",
              completed
                ? t(
                    "Stream completado: {recipient} recibió los {amount} ADA y el depósito volvió a {sender}",
                    {
                      recipient: name(s.datum.recipient),
                      amount: formatAda(s.datum.total, 2),
                      sender: name(s.datum.sender),
                    },
                  )
                : t(
                    "Stream cancelado: {sender} cerró el pago a {recipient}; lo ganado fue al trabajador",
                    {
                      sender: name(s.datum.sender),
                      recipient: name(s.datum.recipient),
                    },
                  ),
            );
          }
        }
      }
      prevStreams.current = new Map(list.map((s) => [s.id, s]));

      const pc = prevConfig.current;
      if (pc) {
        if (pc.paused !== cfg.paused)
          note(
            "gov",
            cfg.paused
              ? t(
                  "Protocolo en pausa: no se abren streams nuevos (cobrar y cancelar siguen funcionando)",
                )
              : t("Protocolo reanudado"),
          );
        if (pc.feeBps !== cfg.feeBps)
          note(
            "gov",
            t("Comisión cambiada: {from} → {to} bps", {
              from: pc.feeBps,
              to: cfg.feeBps,
            }),
          );
        if (!pc.pending && cfg.pending)
          note(
            "gov",
            t(
              "Cambio anunciado: pausa={paused}, fee={fee} bps, aplicable desde {when}",
              {
                paused: cfg.pending.paused ? t("sí") : t("no"),
                fee: cfg.pending.feeBps,
                when: dateTime(cfg.pending.applyAfter),
              },
            ),
          );
      }
      prevConfig.current = cfg;
    },
    [note, t],
  );

  const lastSyncError = useRef<string | null>(null);
  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const [s, c, b] = await Promise.all([
        session.caudal.listStreams(),
        session.settings.read(),
        lovelaceBalance(provider, session.address),
      ]);
      detectEvents(s, c);
      setStreams(s);
      setConfig(c);
      setBalance(b);
      setLastSync(Date.now());
      lastSyncError.current = null;
    } catch (e) {
      const msg = friendlyError(e, lang);
      // A dropped connection repeats every 5 s: report it once.
      if (lastSyncError.current !== msg) {
        lastSyncError.current = msg;
        setError(msg);
        appendLog("error", `Lectura de la cadena: ${msg}`);
      }
    }
  }, [session, provider, detectEvents, lang]);

  // ---- history, rebuilt from the chain
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const historyReader = useMemo(
    () =>
      session
        ? new StreamHistory(historySource(provider), {
            scriptAddress: session.caudal.scriptAddress,
            policyId: session.caudal.policyId,
            treasury: deployment.treasury,
            networkId: NETWORK === "devnet" || NETWORK === "preprod" ? 0 : 1,
            legacy:
              session.caudal.legacyScriptAddress &&
              session.caudal.legacyPolicyId
                ? {
                    scriptAddress: session.caudal.legacyScriptAddress,
                    policyId: session.caudal.legacyPolicyId,
                  }
                : undefined,
          })
        : null,
    // One reader per deployment: switching wallets keeps the cache.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [provider, deployment, !!session],
  );
  const refreshHistory = useCallback(async () => {
    if (!historyReader) return;
    try {
      setHistory(await historyReader.refresh());
      setHistoryError(null);
    } catch (e) {
      setHistoryError(friendlyError(e, lang));
    }
  }, [historyReader, lang]);
  useEffect(() => {
    refreshHistory();
    const id = setInterval(refreshHistory, 12_000);
    return () => clearInterval(id);
  }, [refreshHistory]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(id);
  }, [refresh]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);

  const busyRef = useRef(false);
  const run: Runner = async (label, fn) => {
    // One action at a time: a double click never builds two transactions.
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(label);
    setError(null);
    appendLog("action", label);
    try {
      await fn((text) => setBusy(`${label} · ${text}`));
    } catch (e) {
      const msg = `${label}: ${friendlyError(e, lang)}`;
      setError(msg);
      appendLog(
        "error",
        `${msg} [${String((e as Error)?.message ?? e).slice(0, 300)}]`,
      );
    } finally {
      busyRef.current = false;
      setBusy(null);
      refresh();
      refreshHistory();
    }
  };

  const faucet = () =>
    run(t("Fondeando"), async (step) => {
      if (!session) return;
      step(t("pidiendo ADA de prueba al faucet"));
      await (
        provider as { addressTopup(a: string, n: string): Promise<void> }
      ).addressTopup(session.address, "10000");
      note(
        "info",
        t("+10.000 ADA de prueba para {name}", {
          name: nameOf(session.address),
        }),
      );
    });

  const pkh = session?.pkh ?? "";
  const isAdmin = !!session && pkh === deployment.settings.authKeyHash;

  // --- metrics, all from on-chain state
  const m = useMemo(() => {
    let available = 0n;
    let availableMine = 0n;
    let locked = 0n;
    let committed = 0n;
    let claimed = 0n;
    let flowed = 0n;
    let perMs = 0;
    let today = 0;
    let fees = 0n;
    let flowing = 0;
    let minePerMs = 0;
    let mineClaimed = 0n;
    let mineCommitted = 0n;
    let mineFlowed = 0n;
    let mineCount = 0;
    let payPerMs = 0;
    let payLocked = 0n;
    let payCount = 0;
    let payAvailable = 0n;
    let payDeposits = 0n;
    // Los totales son en ADA: los pagos en tokens nativos se muestran en su
    // propia tarjeta, con su activo y sus decimales, y no se suman acá.
    for (const s of streams.filter((x) => unitLabel(x.datum) === "ADA")) {
      const a = accruedPaused(
        s.datum.total,
        s.datum.start,
        s.datum.end,
        s.datum.pausedTotal,
        s.datum.pausedSince,
        now,
      );
      const avail = a - s.datum.withdrawn;
      available += avail;
      if (paymentKeyHash(s.datum.recipient) === pkh) {
        availableMine += avail;
        mineCount += 1;
        mineClaimed += s.datum.withdrawn;
        mineCommitted += s.datum.total;
        mineFlowed += a;
        if (flowingAt(s, now)) minePerMs += rate(s);
      }
      if (paymentKeyHash(s.datum.sender) === pkh) {
        payCount += 1;
        payAvailable += avail;
        payDeposits += s.datum.deposit;
        payLocked += lovelaceIn(s);
        if (flowingAt(s, now)) payPerMs += rate(s);
      }
      locked += lovelaceIn(s);
      committed += s.datum.total;
      claimed += s.datum.withdrawn;
      flowed += a;
      if (flowingAt(s, now)) {
        flowing += 1;
        perMs += rate(s);
        today += rate(s) * Math.min(DAY_MS, s.datum.end - now);
      }
      if (config) fees += minFee(creationFee(s.datum.total, config.feeBps));
    }
    return {
      available,
      availableMine,
      locked,
      committed,
      claimed,
      flowed,
      perMs,
      today,
      fees,
      flowing,
      minePerMs,
      mineClaimed,
      mineCommitted,
      mineFlowed,
      mineCount,
      payPerMs,
      payLocked,
      payCount,
      payAvailable,
      payDeposits,
    };
  }, [streams, now, pkh, config]);

  // What the screen is about: on devnet the demo role, with a real wallet
  // the view the user picks. Each view shows its own streams first.
  const canAdmin = !!session && session.pkh === deployment.settings.authKeyHash;
  const view: DemoRole = demo
    ? role
    : viewSel === "admin" && !canAdmin
      ? "employer"
      : viewSel;
  useEffect(() => {
    if (demo || viewPicked.current || !session || streams.length === 0) return;
    if (
      streams.some((st) => paymentKeyHash(st.datum.recipient) === session.pkh)
    )
      setViewSel("worker");
    viewPicked.current = true;
  }, [demo, session, streams]);
  const isMineFor = (st: Stream) =>
    view === "worker"
      ? paymentKeyHash(st.datum.recipient) === pkh
      : view === "employer"
        ? paymentKeyHash(st.datum.sender) === pkh
        : true;
  // Employer and worker see only their own streams; the admin sees them all.
  const visible = (view !== "admin" ? streams.filter(isMineFor) : streams)
    .slice()
    .sort((a, b) => {
      const ma = isMineFor(a) ? 1 : 0;
      const mb = isMineFor(b) ? 1 : 0;
      if (ma !== mb) return mb - ma;
      return a.datum.end - b.datum.end;
    });
  const roleCount = streams.filter(isMineFor).length;
  const acct = useMemo(
    () =>
      summarize(
        history,
        paymentKeyHash,
        view === "admin" ? undefined : pkh || "-",
      ),
    [history, pkh, view],
  );

  const claimable = streams.filter(
    (st) =>
      paymentKeyHash(st.datum.recipient) === pkh &&
      accruedPaused(
        st.datum.total,
        st.datum.start,
        st.datum.end,
        st.datum.pausedTotal,
        st.datum.pausedSince,
        Date.now(),
      ) >
        st.datum.withdrawn,
  );
  const claimAll = () =>
    run(t("Cobrando todo"), async (step) => {
      if (!session) return;
      let total = 0n;
      for (const [i, st] of claimable.entries()) {
        step(
          t("stream {i} de {n}: armando y firmando", {
            i: i + 1,
            n: claimable.length,
          }),
        );
        const { built, amount } = await session.caudal.claim(st);
        const ok = await reviewTx({
          title: t("Cobro {i} de {n}", { i: i + 1, n: claimable.length }),
          confirm: t("Firmar y cobrar {amount}", {
            amount: `${formatAda(amount, 2)} ADA`,
          }),
          fee: feeOf(built),
          rows: [
            [t("De"), meta[st.id]?.company ?? nameOf(st.datum.sender)],
            [
              t("Disponible que cobrás"),
              <b key="a">{formatAda(amount, 6)} ADA</b>,
            ],
            [
              t("Ya cobrado antes"),
              `${formatAda(st.datum.withdrawn, 2)} ADA`,
            ],
          ],
          note: t(
            "Cada pago es una transacción aparte: tu wallet pide una firma por cada uno.",
          ),
        });
        if (!ok) continue;
        if (amount + st.datum.withdrawn === st.datum.total)
          closedByMe.add(st.id);
        const tx = await signAndSubmit(built);
        step(
          t("stream {i} de {n}: esperando confirmación", {
            i: i + 1,
            n: claimable.length,
          }),
        );
        await waitForTx(session.provider, tx);
        total += amount;
        note(
          "mine",
          t("Cobraste {amount} de {company}", {
            amount: `${formatAda(amount, 2)} ADA`,
            company: meta[st.id]?.company ?? nameOf(st.datum.sender),
          }),
          tx,
        );
      }
      if (claimable.length > 1)
        note(
          "info",
          t("Total cobrado: {amount} ADA de {n} streams", {
            amount: formatAda(total, 2),
            n: claimable.length,
          }),
        );
    });

  // Closed streams (completed or cancelled) for this role, newest first.
  const finished = history
    .filter((e) => e.kind === "complete" || e.kind === "cancel")
    .filter((e) =>
      view === "worker"
        ? paymentKeyHash(e.recipient) === pkh
        : view === "employer"
          ? paymentKeyHash(e.sender) === pkh
          : true,
    )
    .slice()
    .reverse();
  const created = new Map(
    history.filter((e) => e.kind === "create").map((e) => [e.id, e]),
  );

  const streamsTitle =
    view === "worker"
      ? t("Te pagan")
      : view === "employer"
        ? t("Tu nómina")
        : t("Todos los streams");

  const syncedAgo = lastSync
    ? Math.max(0, Math.round((now - lastSync) / 1000))
    : null;

  const [profile, setProfile] = useState<Profile>(() =>
    loadProfile(session?.address),
  );
  useEffect(
    () => setProfile(loadProfile(session?.address)),
    [session?.address, payrollTick],
  );
  const roleName =
    view === "employer"
      ? t("Empresa")
      : view === "worker"
        ? t("Trabajador")
        : t("Admin");
  const hello = profile.name || roleName;
  const helloSub =
    view === "employer"
      ? t("Administrá los pagos que fluyen en tiempo real.")
      : view === "worker"
        ? t("Mirá lo que ganás segundo a segundo y cobralo cuando quieras.")
        : t("Estado del protocolo y de todos los pagos en curso.");
  const nav: { id: Page; label: string; icon: IconName }[] = [
    { id: "resumen", label: t("Resumen"), icon: "home" },
    { id: "pagos", label: t("Pagos"), icon: "play" },
    ...(view === "employer"
      ? [
          {
            id: "nomina" as Page,
            label: t("Nómina"),
            icon: "cal" as IconName,
          },
          {
            id: "personas" as Page,
            label: t("Trabajadores"),
            icon: "users" as IconName,
          },
        ]
      : view === "worker"
        ? [
            {
              id: "personas" as Page,
              label: t("Identidad"),
              icon: "user" as IconName,
            },
          ]
        : []),
    { id: "historial", label: t("Historial"), icon: "clock" },
  ];
  const modes: { id: DemoRole; label: string }[] = demo
    ? [
        { id: "employer", label: t("Empresa") },
        { id: "worker", label: t("Trabajador") },
        { id: "admin", label: t("Admin") },
      ]
    : [
        { id: "employer", label: t("Pagar") },
        { id: "worker", label: t("Cobrar") },
        ...(canAdmin ? [{ id: "admin" as DemoRole, label: t("Admin") }] : []),
      ];
  const pickMode = (r: DemoRole) => {
    if (demo) setRole(r);
    else {
      viewPicked.current = true;
      setViewSel(r);
    }
    if (page === "personas" && r === "admin") setPage("resumen");
    if (page === "nomina" && r !== "employer") setPage("resumen");
  };

  /** Take the person to the «Crear pago» form (as Empresa in the demo). */
  const goCreate = () => {
    if (view !== "employer") pickMode("employer");
    setPage("resumen");
    const at = Date.now();
    const find = () => {
      const el = document.getElementById("crear-pago");
      if (!el) {
        if (Date.now() - at < 8000) setTimeout(find, 250);
        return;
      }
      // `center` recortaba el encabezado y el primer campo cuando el
      // formulario es más alto que el viewport (mobile y tablets).
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
      el.querySelector<HTMLElement>("select, input")?.focus({
        preventScroll: true,
      });
    };
    setTimeout(find, 150);
  };

  const ROLE_INFO: Record<DemoRole, { sub: string }> = {
    employer: { sub: t("paga los sueldos") },
    worker: { sub: t("recibe y cobra") },
    admin: { sub: t("gobierna el protocolo") },
  };
  const addrOf = (r: DemoRole) =>
    demoBook.find((c) => c.name === ROLE_LABEL[r])?.address;

  const emptyBlock =
    visible.length === 0 ? (
      <div className="empty">
        {finished.length > 0 ? (
          <p>{t("No hay pagos en curso ahora. Los terminados están en «Pagos».")}</p>
        ) : view === "worker" ? (
          <>
            <p>{t("Todavía nadie te paga con esta billetera.")}</p>
            <p className="muted small">
              {t(
                "Cuando una empresa abra un pago a tu dirección, vas a ver acá el saldo subir cada segundo.",
              )}
            </p>
          </>
        ) : view === "employer" ? (
          <>
            <p>{t("Todavía no abriste pagos.")}</p>
            <p className="muted small">
              {balance === 0n && NETWORK === "devnet"
                ? t("Tocá «+ Fondear» arriba y después usá «Crear pago».")
                : t(
                    "Usá «Crear pago»: elegí un trabajador, un monto y una duración.",
                  )}
            </p>
          </>
        ) : (
          <p>{t("No hay pagos en curso en el protocolo.")}</p>
        )}
      </div>
    ) : null;

  const cards = visible.map((s) => (
    <StreamCard
      key={s.id}
      stream={s}
      now={now}
      session={session}
      paused={config?.paused ?? false}
      disabled={!!busy}
      nameOf={nameOf}
      meta={meta[s.id]}
      verified={isVerified(s.datum.recipient)}
      role={demo ? role : null}
      run={run}
      note={note}
    />
  ));

  const finishedBlock =
    finished.length > 0 ? (
      <section className="card">
        <div className="card-head">
          <h2>{t("Terminados ({n})", { n: finished.length })}</h2>
        </div>
        <div className="finished">
          {finished.map((e) => {
            const c = created.get(e.id);
            const fm = meta[e.id];
            return (
              <div key={e.tx} className="finished-row">
                <span
                  className={`pill ${e.kind === "complete" ? "pill-activo" : "pill-programado"}`}
                >
                  {e.kind === "complete"
                    ? t("✓ completado")
                    : t("⏹ cancelado")}
                </span>
                <span className="finished-who">
                  <b>
                    {view === "worker"
                      ? (fm?.company ?? nameOf(e.sender))
                      : (fm?.worker ?? nameOf(e.recipient))}
                  </b>
                  {fm?.concept && (
                    <span className="muted"> · {t(fm.concept)}</span>
                  )}
                </span>
                <span className="muted small">
                  {c ? `${formatAda(c.total, 2)} ADA` : ""}
                  {e.kind === "cancel" && view !== "worker" && e.refund > 0n
                    ? t(" · volvieron {amount}", {
                        amount: formatAda(e.refund, 2),
                      })
                    : ""}
                </span>
                <span className="muted small">{dateTime(e.time)}</span>
              </div>
            );
          })}
        </div>
      </section>
    ) : null;

  const tour = demo && (
    <DemoTour
      history={history}
      demoBook={demoBook}
      role={role}
      balance={balance}
      onRole={setRole}
      onFaucet={faucet}
      onCreate={goCreate}
      busy={!!busy}
    />
  );

  const sideColumn = (
    <>
      {tour}
      {!demo && session && balance === 0n && (
        <FundCard address={session.address} />
      )}
      {!session && (
        <section className="card">
          <div className="card-body">
            <p className="muted">
              {demo && role === "admin"
                ? t(
                    "No pude leer la clave del admin del devnet. Abrí la app con «npm run dev» (el servidor de desarrollo la lee de off-chain/.env.local) y con el devnet levantado. Mientras tanto ves todo en modo lectura.",
                  )
                : t("Esperando que apruebes la conexión en tu wallet…")}
            </p>
          </div>
        </section>
      )}
      {session && config && view === "employer" && (
        <div id="crear-pago">
          <CreateStream
            session={session}
            config={config}
            balance={balance}
            // Only people you could pay: never yourself or the admin.
            book={book.filter(
              (c) =>
                paymentKeyHash(c.address) !== session.pkh && c.name !== "Admin",
            )}
            disabled={!!busy}
            onFaucet={NETWORK === "devnet" ? faucet : undefined}
            onContacts={setContacts}
            onMeta={setMeta}
            isVerified={isVerified}
            run={run}
            note={note}
          />
        </div>
      )}
      {session && view === "worker" && (
        <section className="card claim-card">
          <div className="card-title">
            <span className="icon-badge">
              <Icon name="coins" />
            </span>
            <h2>{t("Cobrar")}</h2>
          </div>
          <div className="card-body">
            <small className="muted">{t("Disponible ahora")}</small>
            <div className="hero-amount">
              {formatAda(m.availableMine, 6)} <span>ADA</span>
            </div>
            <div className="small">
              <FiatLine lovelace={m.availableMine} />
            </div>
            <small className="muted">
              {m.mineCount === 0
                ? t("Todavía nadie te paga con esta billetera.")
                : t("Te llegan {rate} ADA/h de {n} pagos", {
                    rate: num((m.minePerMs * 3_600_000) / 1e6, 4),
                    n: m.mineCount,
                  })}
            </small>
            <dl className="feebox">
              <div>
                <dt>{t("Ya cobraste")}</dt>
                <dd>{formatAda(m.mineClaimed, 2)} ADA</dd>
              </div>
              <div>
                <dt>{t("Todavía no devengado")}</dt>
                <dd>{formatAda(m.mineCommitted - m.mineFlowed, 2)} ADA</dd>
              </div>
              <div>
                <dt>{t("Total comprometido")}</dt>
                <dd>{formatAda(m.mineCommitted, 2)} ADA</dd>
              </div>
            </dl>
            <button
              className="btn-primary wide big"
              disabled={!!busy || claimable.length === 0}
              onClick={claimAll}
            >
              {claimable.length > 1
                ? t("Cobrar todo ({n} pagos) →", { n: claimable.length })
                : t("Cobrar {amount} ADA →", {
                    amount: formatAda(m.availableMine, 2),
                  })}
            </button>
            <p className="small muted center">
              {t(
                "El contrato paga todo lo disponible hasta ese momento. Antes de firmar ves el detalle.",
              )}
            </p>
            {balance === 0n && (
              <p className="small hint-warn">
                {t(
                  "Necesitás unos pocos ADA para el costo de red al cobrar",
                )}
                {NETWORK === "devnet" ? t(": tocá «+ Fondear» arriba.") : "."}
              </p>
            )}
          </div>
        </section>
      )}
      {view === "admin" && (
        <Governance
          session={session}
          config={config}
          isAdmin={isAdmin}
          disabled={!!busy}
          run={run}
          note={note}
        />
      )}
    </>
  );

  const titles: Record<Page, [string, string]> = {
    resumen: [t("Hola, {name}", { name: hello }), helloSub],
    pagos: [t("Pagos"), t("Los pagos en curso y los que ya terminaron.")],
    nomina: [
      t("Nómina de empleados"),
      t(
        "Cargá a todo el equipo, con sus días y su valor por día, y pagá el período entero.",
      ),
    ],
    personas:
      view === "employer"
        ? [
            t("Trabajadores"),
            t("Tu agenda: a quién le pagás y si certificó su billetera."),
          ]
        : [
            t("Tu identidad"),
            t("Demostrá con una firma que controlás esta billetera."),
          ],
    historial: [
      t("Historial"),
      t("Todo sale de la cadena: depósitos, cobros, cancelaciones."),
    ],
    ayuda: [t("Ayuda"), t("Cómo funciona Caudal y qué estás viendo.")],
  };

  return (
    <div className="shell">
      {review && <ReviewModal req={review} onClose={() => setReview(null)} />}

      {/* ------------------------------------------------------------ sidebar */}
      <aside className="sidenav">
        <a
          className="logo"
          href={localizePath("/", lang)}
          title={t("Volver a la portada")}
        >
          <CaudalLogo markClassName="logo-mark" wordmarkClassName="logo-word" />
        </a>
        <div className="mode">
          <small>
            {demo ? t("Billeteras de la demo") : t("Qué querés hacer")}
          </small>
          {demo ? (
            <div className="roles">
              {modes.map((x) => {
                const a = addrOf(x.id);
                return (
                  <button
                    key={x.id}
                    className={`role-card role-${x.id} ${view === x.id ? "on" : ""}`}
                    onClick={() => pickMode(x.id)}
                    title={a ?? x.label}
                  >
                    <span className="role-av">{x.label[0]}</span>
                    <span className="role-txt">
                      <b>
                        {SIM && x.id !== "admin" ? DEMO_PERSON[x.id] : x.label}
                      </b>
                      <small>
                        {SIM && x.id !== "admin" ? `${x.label} · ` : ""}
                        {ROLE_INFO[x.id].sub}
                        {a ? ` · ${shortAddr(a)}` : ""}
                      </small>
                    </span>
                    {view === x.id && (
                      <span className="role-on">{t("en uso")}</span>
                    )}
                  </button>
                );
              })}
              <p className="roles-note">
                {t(
                  "Cada una es una billetera distinta. Tocá otra para cambiar de persona.",
                )}
              </p>
            </div>
          ) : (
            <div className="mode-seg">
              {modes.map((x) => (
                <button
                  key={x.id}
                  className={view === x.id ? "on" : ""}
                  onClick={() => pickMode(x.id)}
                >
                  {x.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              className={page === n.id ? "on" : ""}
              onClick={() => setPage(n.id)}
            >
              <Icon name={n.icon} /> {n.label}
              {n.id === "historial" && logErrors > 0 && (
                <span
                  className="badge-err"
                  title={t("Errores en esta visita")}
                >
                  {logErrors}
                </span>
              )}
            </button>
          ))}
        </nav>
        <nav className="nav-bottom">
          <button
            className={page === "ayuda" ? "on" : ""}
            onClick={() => setPage("ayuda")}
          >
            <Icon name="help" /> {t("Ayuda")}
          </button>
        </nav>
      </aside>

      <div className="main">
        {/* ---------------------------------------------------------- top bar */}
        <header className="top">
          <span
            className={`netpill net-${SIM ? "demo" : NETWORK}`}
            title={t("Las direcciones y los montos en Cardano son públicos")}
          >
            <i />{" "}
            {SIM ? (
              <>
                <b>DEMO</b>
                <span className="netpill-long">
                  {t(" · simulación local, no publica transacciones")}
                </span>
              </>
            ) : (
              <>
                {t("Red de prueba · ")}
                <b>{NET_LABEL}</b>
              </>
            )}
          </span>
          {config && !SIM && (
            <span className={`chip ${config.paused ? "chip-danger" : ""}`}>
              {config.paused ? t("Protocolo en pausa") : t("Protocolo activo")}
            </span>
          )}
          {config && SIM && config.paused && (
            <span className="chip chip-danger">{t("Demo en pausa")}</span>
          )}
          <span
            className="chip"
            title={
              SIM
                ? t("Se lee del registro simulado de tu navegador cada 5 segundos")
                : t("Se consulta la cadena cada 5 segundos")
            }
          >
            <span
              className={`dot ${syncedAgo !== null && syncedAgo < 12 ? "dot-live" : "dot-warn"}`}
            />
            {syncedAgo === null
              ? t("conectando…")
              : SIM
                ? t("simulación · hace {s} s", { s: syncedAgo })
                : t("en vivo · hace {s} s", { s: syncedAgo })}
          </span>
          <div className="top-right">
            {!SIM && (
              <span className="built-on">{t("Construido en Cardano")}</span>
            )}

            {session && NETWORK === "devnet" && (
              <button
                className={balance === 0n ? "btn-primary pulse" : "btn-outline"}
                disabled={!!busy}
                onClick={faucet}
                title={t("Faucet del devnet: 10.000 ADA de prueba")}
              >
                {t("+ Fondear")}
              </button>
            )}
            {session && (
              <div className="walletchip" title={session.address}>
                <Icon name="wallet" size={18} />
                <span>{shortAddr(session.address)}</span>
                <b className={balance === 0n ? "warn" : ""}>
                  {balance === null ? "…" : `${formatAda(balance, 2)} ADA`}
                </b>
              </div>
            )}
            <LangSwitch />
            <ThemeToggle label={t("Cambiar entre modo claro y oscuro")} />
            <UserMenu
              initial={hello[0].toUpperCase()}
              color={profile.color}
              profile={profile}
              defaultName={roleName}
              onProfile={
                session
                  ? (pr) => setProfile(saveProfile(session.address, pr))
                  : undefined
              }
              label={demo ? `Billetera demo · ${hello}` : hello}
              address={session?.address}
              balance={balance}
              alerts={browserAlerts}
              onAlerts={toggleBrowserAlerts}
              onReset={
                SIM
                  ? () => {
                      const boss = demoBook.find(
                        (c) => c.name === ROLE_LABEL.employer,
                      )?.address;
                      if (boss) forgetPayroll(boss);
                      resetDemo();
                    }
                  : undefined
              }
              onExit={onExit}
            />
          </div>
        </header>

        <div className="page">
          <div className="hello">
            <div>
              <h1>{titles[page][0]}</h1>
              <p>{titles[page][1]}</p>
              {demo && (
                <p className="using">
                  {t(
                    "Estás usando la billetera {role}{addr}. Para ver el otro lado, cambiá de billetera en la barra lateral.",
                    {
                      role: modes.find((x) => x.id === view)?.label ?? "",
                      addr: addrOf(view) ? ` (${shortAddr(addrOf(view)!)})` : "",
                    },
                  )}
                </p>
              )}
            </div>
            {view === "employer" &&
              (page === "resumen" || page === "pagos") && (
                <button className="btn-primary cta-create" onClick={goCreate}>
                  {t("+ Crear pago")}
                </button>
              )}
          </div>

          {page === "resumen" && (
            <>
              <section className="stats">
                {view === "worker" ? (
                  <>
                    <Stat
                      icon="coins"
                      accent
                      label={t("Disponible para cobrar")}
                      value={`${formatAda(m.availableMine, 2)} ADA`}
                    />
                    <Stat
                      icon="arrow"
                      label={t("Ya cobrado")}
                      value={`${formatAda(acct.received, 2)} ADA`}
                    />
                    <Stat
                      icon="lock"
                      label={t("Todavía no devengado")}
                      value={`${formatAda(m.mineCommitted - m.mineFlowed, 2)} ADA`}
                    />
                    <Stat
                      icon="play"
                      label={t("Te llega")}
                      value={`${num((m.minePerMs * 3_600_000) / 1e6, 2)} ADA/h`}
                    />
                  </>
                ) : view === "employer" ? (
                  <>
                    <Stat
                      icon="lock"
                      label={t("Bloqueado en contratos")}
                      value={`${formatAda(m.payLocked, 2)} ADA`}
                    />
                    <Stat
                      icon="coins"
                      accent
                      label={t("Disponible para trabajadores")}
                      value={`${formatAda(m.payAvailable, 2)} ADA`}
                    />
                    <Stat
                      icon="arrow"
                      label={t("Pagado")}
                      value={`${formatAda(acct.paidToWorkers, 2)} ADA`}
                    />
                    <Stat
                      icon="play"
                      label={t("Pagos activos")}
                      value={String(m.payCount)}
                    />
                  </>
                ) : (
                  <>
                    <Stat
                      icon="lock"
                      label={t("Bloqueado en el contrato")}
                      value={`${formatAda(m.locked, 2)} ADA`}
                    />
                    <Stat
                      icon="coins"
                      accent
                      label={t("Fluyendo ahora")}
                      value={`${num((m.perMs * 3_600_000) / 1e6, 2)} ADA/h`}
                    />
                    <Stat
                      icon="arrow"
                      label={t("Comisiones cobradas")}
                      value={`${formatAda(acct.feesPaid, 2)} ADA`}
                    />
                    <Stat
                      icon="play"
                      label={t("Pagos activos")}
                      value={String(streams.length)}
                    />
                  </>
                )}
              </section>

              {view === "employer" && (
                <DistributionBar
                  segments={[
                    {
                      // `payLocked` es todo el lovelace del contrato e incluye
                      // lo disponible y los depósitos; para que la barra no
                      // sume dos veces, mostramos las tres partes disjuntas.
                      label: t("Sin devengar"),
                      value:
                        m.payLocked - m.payAvailable - m.payDeposits > 0n
                          ? m.payLocked - m.payAvailable - m.payDeposits
                          : 0n,
                      color: "var(--accent)",
                    },
                    {
                      label: t("Disponible"),
                      value: m.payAvailable,
                      color: "var(--money)",
                    },
                    {
                      label: t("Depósito"),
                      value: m.payDeposits,
                      color: "var(--faint)",
                    },
                  ]}
                />
              )}

              {view === "employer" && (
                <section className="card payroll-hint">
                  <div>
                    <b>
                      {payrollSummary && payrollSummary.count > 0
                        ? t(
                            payrollSummary.count === 1
                              ? "Nómina: 1 empleado"
                              : "Nómina: {n} empleados",
                            { n: payrollSummary.count },
                          )
                        : t("Nómina de empleados")}
                    </b>
                    <span className="small muted">
                      {payrollSummary && payrollSummary.count > 0
                        ? t(
                            "{amount} ADA de sueldos por {period}. Pagás a todo el equipo desde una sola pantalla.",
                            {
                              amount: formatAda(payrollSummary.total, 2),
                              period: payrollSummary.period,
                            },
                          )
                        : t(
                            "Cargá a tu equipo desde un Excel o invitalos con un link, y pagá el período entero.",
                          )}
                    </span>
                  </div>
                  <button
                    className="btn-primary"
                    onClick={() => setPage("nomina")}
                  >
                    {payrollSummary && payrollSummary.count > 0
                      ? t("Pagar la nómina →")
                      : t("Armar la nómina →")}
                  </button>
                </section>
              )}

              <div className="resumen">
                <div className="col-main">
                  <section className="card">
                    <div className="card-head">
                      <h2>
                        {view === "worker"
                          ? t("Te están pagando")
                          : view === "employer"
                            ? t("Pagos en curso")
                            : t("Todos los pagos en curso")}
                      </h2>
                      <span className="muted small">{visible.length}</span>
                    </div>
                    <div className="pays">
                      {emptyBlock}
                      {cards}
                    </div>
                  </section>
                  <div className="trust">
                    <Icon name="shield" size={34} />
                    <div>
                      <b>
                        {t(
                          "Las reglas del pago las verifica el contrato de Cardano.",
                        )}
                      </b>
                      <span>
                        {t(
                          "El monto se bloquea en el contrato y se libera de forma continua según lo acordado. Las direcciones y los montos son públicos en la cadena.",
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="col-side">{sideColumn}</div>
              </div>
              {view === "worker" && session && (
                <PassportCard
                  events={history}
                  wallet={session.wallet}
                  address={session.address}
                  scriptAddress={session.caudal.scriptAddress}
                  policyId={session.caudal.policyId}
                />
              )}
            </>
          )}

          {page === "pagos" && (
            <div className="stack">
              <section className="card">
                <div className="card-head">
                  <h2>{t("En curso ({n})", { n: visible.length })}</h2>
                </div>
                <div className="pays">
                  {emptyBlock}
                  {cards}
                </div>
              </section>
              {finishedBlock}
            </div>
          )}

          {page === "nomina" && session && config && (
            <PayrollPage
              session={session}
              config={config}
              balance={balance}
              book={book}
              demo={SIM}
              company={profile.name || t("Tu empresa")}
              isVerified={isVerified}
              onProof={() => setProofs(loadProofs())}
              disabled={!!busy}
              onContacts={setContacts}
              onMeta={setMeta}
              run={run}
              note={note}
              activeFor={(a) => {
                let pkh = "";
                try {
                  pkh = paymentKeyHash(a);
                } catch {
                  return [];
                }
                return streams
                  .filter(
                    (s) =>
                      s.datum.sender === session.address &&
                      paymentKeyHash(s.datum.recipient) === pkh,
                  )
                  .map((s) => (
                    <StreamCard
                      key={s.id}
                      stream={s}
                      now={now}
                      session={session}
                      paused={config?.paused ?? false}
                      disabled={!!busy}
                      nameOf={nameOf}
                      meta={meta[s.id]}
                      verified={isVerified(s.datum.recipient)}
                      role={demo ? role : null}
                      run={run}
                      note={note}
                    />
                  ));
              }}
            />
          )}

          {page === "personas" && session && (
            <div className="stack two">
              {view === "employer" && (
                <People
                  book={book.filter(
                    (c) =>
                      paymentKeyHash(c.address) !== session.pkh &&
                      c.name !== "Admin",
                  )}
                  isVerified={isVerified}
                  onContacts={setContacts}
                />
              )}
              <Identity
                session={session}
                verified={isVerified(session.address)}
                disabled={!!busy}
                run={run}
                note={note}
                onProof={() => setProofs(loadProofs())}
              />
            </div>
          )}

          {page === "historial" && (
            <section className="card hist">
              <div className="tabs">
                <button
                  className={hist === "history" ? "on" : ""}
                  onClick={() => setHist("history")}
                >
                  {t("Movimientos ({n})", { n: history.length })}
                </button>
                <button
                  className={hist === "feed" ? "on" : ""}
                  onClick={() => setHist("feed")}
                >
                  {t("Actividad en vivo")}
                </button>
                <button
                  className={hist === "log" ? "on" : ""}
                  onClick={() => setHist("log")}
                >
                  {t("Log técnico")}
                  {logErrors > 0
                    ? t(" ({n} errores)", { n: logErrors })
                    : ""}
                </button>
              </div>
              {hist === "history" && (
                <HistoryPanel
                  events={history}
                  error={historyError}
                  pkh={pkh}
                  nameOf={nameOf}
                  meta={meta}
                  mineDefault={view !== "admin"}
                />
              )}
              {hist === "feed" && (
                <div className="scroll">
                  {feed.length === 0 && (
                    <p className="muted small">
                      {t(
                        "Acá aparecen, apenas los ve la cadena, los depósitos, los cobros, las cancelaciones y los cambios del protocolo.",
                      )}
                    </p>
                  )}
                  <ul className="log">
                    {feed.map((l) => (
                      <li key={l.id} className={`ev ev-${l.kind}`}>
                        <span className="ev-icon">{KIND_ICON[l.kind]}</span>
                        <div>
                          <span>{l.text}</span>
                          <small className="muted">
                            {timeOf(l.at)}
                            {l.tx && (
                              <>
                                {" "}
                                · <code>{l.tx.slice(0, 10)}…</code>
                              </>
                            )}
                          </small>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {hist === "log" && (
                <>
                  {logErrors > 0 && (
                    <p className="small muted">
                      {t("{n} errores en esta visita. ", { n: logErrors })}
                      <button
                        className="btn-link"
                        onClick={() => setLogSince(Date.now())}
                      >
                        {t("marcar como vistos")}
                      </button>
                    </p>
                  )}
                  <LogPanel entries={log} />
                </>
              )}
            </section>
          )}

          {page === "ayuda" && (
            <div className="stack two">
              <div className="stack">
                {tour}
                <section className="card">
                  <div className="card-head">
                    <h2>{t("Guía de uso")}</h2>
                  </div>
                  <p className="small muted">
                    {t(
                      "La guía completa explica cómo entrar, abrir pagos, pagar la nómina, cobrar y resolver los problemas más comunes.",
                    )}
                  </p>
                  <a
                    className="btn-ghost btn-a"
                    href={localizePath("/docs", lang)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Abrir la guía")} ↗
                  </a>
                </section>
              </div>
              <div className="stack">
                <NetworkBanner scriptAddress={session?.caudal.scriptAddress} />
                <section className="card">
                  <div className="card-head">
                    <h2>{t("Protocolo")}</h2>
                  </div>
                  <dl className="feebox">
                    <div>
                      <dt>{t("Estado")}</dt>
                      <dd>
                        {config
                          ? config.paused
                            ? t("en pausa (solo frena pagos nuevos)")
                            : t("activo")
                          : "…"}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("Comisión al crear")}</dt>
                      <dd>
                        {config
                          ? t("{fee} (mín. 1 ADA)", { fee: pct(config.feeBps) })
                          : "…"}
                      </dd>
                    </div>
                    <div>
                      <dt>{t("Depósito reembolsable")}</dt>
                      <dd>{formatAda(BigInt(deployment.minDeposit), 2)} ADA</dd>
                    </div>
                    <div>
                      <dt>{t("Contrato")}</dt>
                      <dd>
                        <code className="addr">
                          {session?.caudal.scriptAddress ??
                            t("conectá una wallet")}
                        </code>
                      </dd>
                    </div>
                  </dl>
                  <p className="small muted">
                    {t(
                      "Revisión interna de seguridad, sin auditoría formal externa. Es una red de prueba: no uses fondos reales.",
                    )}
                  </p>
                </section>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ------------------------------------------------- toasts + status */}
      <div className="toasts">
        {busy && <div className="toast toast-busy">⏳ {busy}…</div>}
        {error && (
          <div className="toast toast-err">
            <span>{error}</span>
            <button className="btn-link" onClick={() => setError(null)}>
              {t("cerrar")}
            </button>
          </div>
        )}
        {toasts.map((t) => (
          <div key={t.id} className={`toast ev-${t.kind}`}>
            <span className="ev-icon">{KIND_ICON[t.kind]}</span> {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Devnet demo, step by step: each step is checked from the chain. */
function DemoTour({
  history,
  demoBook,
  role,
  balance,
  onRole,
  onFaucet,
  onCreate,
  busy,
}: {
  onCreate: () => void;
  history: HistoryEvent[];
  demoBook: Contact[];
  role: DemoRole;
  balance: bigint | null;
  onRole: (r: DemoRole) => void;
  onFaucet: () => void;
  busy: boolean;
}) {
  const { t } = useAppLang();
  const [hidden, setHidden] = useState(
    () => localStorage.getItem("caudal.tour.hidden") === "1",
  );
  const pkhOf = (name: string) => {
    const c = demoBook.find((x) => x.name === name);
    return c ? paymentKeyHash(c.address) : "-";
  };
  const emp = pkhOf("Empresa");
  const wrk = pkhOf("Trabajador");
  const opened = history.some(
    (e) =>
      e.kind === "create" &&
      !demoSampleTxs().includes(e.tx) &&
      paymentKeyHash(e.sender) === emp &&
      paymentKeyHash(e.recipient) === wrk,
  );
  const claimed = history.some(
    (e) =>
      (e.kind === "claim" || e.kind === "complete") &&
      paymentKeyHash(e.recipient) === wrk,
  );
  const funded = opened || (role === "employer" && (balance ?? 0n) > 0n);
  const switched = claimed || (opened && role === "worker");
  const steps: {
    title: string;
    text: string;
    done: boolean;
    action?: ReactNode;
  }[] = [
    {
      title: t("Fondeá la empresa"),
      text: t("Con la billetera demo Empresa, pedí ADA de prueba."),
      done: funded,
      action:
        role !== "employer" ? (
          <button className="btn-link" onClick={() => onRole("employer")}>
            {t("Ir a Empresa")}
          </button>
        ) : (
          <button className="btn-link" disabled={busy} onClick={onFaucet}>
            {t("+ Fondear")}
          </button>
        ),
    },
    {
      title: t("Abrí un pago"),
      text: t(
        "Como Empresa, en «Crear pago» elegí Trabajador, poné monto y duración, tocá «Continuar», revisá y firmá.",
      ),
      done: opened,
      action: (
        <button className="btn-link" onClick={onCreate}>
          {t("Ir a «Crear pago»")}
        </button>
      ),
    },
    {
      title: t("Cambiá al trabajador"),
      text: t(
        "Pasá a la billetera demo Trabajador: vas a ver el saldo subir cada segundo.",
      ),
      done: switched,
      action: opened && role !== "worker" && (
        <button className="btn-link" onClick={() => onRole("worker")}>
          {t("Ir a Trabajador")}
        </button>
      ),
    },
    {
      title: t("Cobrá"),
      text:
        role === "worker" && (balance ?? 0n) === 0n
          ? t(
              "Antes, fondeá la billetera del trabajador: necesita un poco de ADA para el costo de red. Después tocá «Cobrar», revisá y firmá.",
            )
          : t(
              "Tocá «Cobrar», revisá el detalle y firmá. Lo cobrado llega a la billetera del trabajador.",
            ),
      done: claimed,
      action: role === "worker" && (balance ?? 0n) === 0n && (
        <button className="btn-link" disabled={busy} onClick={onFaucet}>
          {t("+ Fondear")}
        </button>
      ),
    },
  ];
  const next = steps.findIndex((x) => !x.done);
  if (hidden) {
    return (
      <button
        className="btn-ghost small"
        onClick={() => {
          localStorage.removeItem("caudal.tour.hidden");
          setHidden(false);
        }}
      >
        {t("Mostrar el recorrido guiado")}
      </button>
    );
  }
  return (
    <section className="panel tour">
      <div className="panel-head">
        <h3>{t("Recorrido de la demo")}</h3>
        <button
          className="btn-link"
          onClick={() => {
            localStorage.setItem("caudal.tour.hidden", "1");
            setHidden(true);
          }}
        >
          {t("ocultar")}
        </button>
      </div>
      <ol>
        {steps.map((st, i) => (
          <li
            key={st.title}
            className={st.done ? "done" : i === next ? "on" : ""}
          >
            <b>
              {st.done ? "✓ " : `${i + 1}. `}
              {st.title}
            </b>
            {i === next && (
              <span className="small muted">
                {" "}
                {st.text} {st.action}
              </span>
            )}
          </li>
        ))}
      </ol>
      {next === -1 && (
        <p className="small hint-ok">
          {t("¡Listo! Hiciste el circuito completo: pagar, fluir y cobrar.")}
        </p>
      )}
    </section>
  );
}

type Page = "resumen" | "pagos" | "nomina" | "personas" | "historial" | "ayuda";

const ICONS = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  play: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 8.5v7l6-3.5z",
  users:
    "M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM22 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  help: "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4.5M12 17.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  lock: "M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11",
  coins:
    "M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5",
  arrow: "M7 17 17 7M9 7h8v8",
  shield: "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  bell: "M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 21a2 2 0 0 0 4 0",
  wallet:
    "M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-3v3M17 13.5h.01",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5h.01",
} as const;
type IconName = keyof typeof ICONS;

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="icon"
    >
      <path d={ICONS[name]} />
    </svg>
  );
}

function Stat(props: {
  icon: IconName;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className={`stat ${props.accent ? "stat-accent" : ""}`}>
      <span className="stat-icon">
        <Icon name={props.icon} size={22} />
      </span>
      <div>
        <small>{props.label}</small>
        <b>{props.value}</b>
      </div>
    </div>
  );
}

/** The employer's address book: who you pay and whether they proved it. */
function People({
  book,
  isVerified,
  onContacts,
}: {
  book: Contact[];
  isVerified: (address: string) => boolean;
  onContacts: (c: Contact[]) => void;
}) {
  const { t } = useAppLang();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const ok = !!name.trim() && isValidAddress(address.trim());
  return (
    <section className="card">
      <div className="card-head">
        <h2>{t("Agenda ({n})", { n: book.length })}</h2>
      </div>
      <div className="people">
        {book.length === 0 && (
          <p className="muted small">{t("Todavía no guardaste trabajadores.")}</p>
        )}
        {book.map((c) => (
          <div key={c.address} className="person">
            <span className="avatar-lg">
              <Icon name="user" />
            </span>
            <div>
              <b>{displayName(c)}</b>
              <small className="muted">{shortAddr(c.address)}</small>
            </div>
            {isVerified(c.address) ? (
              <span className="pill pill-activo">
                {t("✓ certificó su billetera")}
              </span>
            ) : (
              <span
                className="pill"
                title={t(
                  "Pedile que entre a Caudal con su billetera y toque «Certificar mi billetera»",
                )}
              >
                {t("sin certificar")}
              </span>
            )}
            {!["Empresa", "Empleador", "Trabajador", "Admin"].includes(
              c.name,
            ) && (
              <button
                className="btn-link"
                onClick={() => onContacts(removeContact(c.address))}
              >
                {t("quitar")}
              </button>
            )}
          </div>
        ))}
      </div>
      <h3 className="sub">{t("Agregar trabajador")}</h3>
      <div className="row">
        <input
          placeholder={t("Nombre (ej. Marcos)")}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          placeholder={t("Dirección addr_test1…")}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className={
            address && !isValidAddress(address.trim()) ? "invalid" : ""
          }
        />
        <button
          className="btn-primary"
          disabled={!ok}
          onClick={() => {
            onContacts(
              saveContact({ name: name.trim(), address: address.trim() }),
            );
            setName("");
            setAddress("");
          }}
        >
          {t("Guardar")}
        </button>
      </div>
      <p className="small muted">
        {t("La agenda queda solo en este navegador: en la cadena no hay nombres.")}
      </p>
    </section>
  );
}

/** Sign-in for the real app on a public test network. */
function EnterPublic({
  wallets,
  onEnter,
}: {
  wallets: ReturnType<typeof availableCip30>;
  onEnter: (a: Access) => void;
}) {
  const has = wallets.length > 0;
  const { t, lang } = useAppLang();
  const steps: {
    icon: IconName;
    title: string;
    text: ReactNode;
    link?: [string, string];
  }[] = [
    {
      icon: "wallet",
      title: t("Instalá Lace"),
      text: t("O Eternl. Es una extensión del navegador, no una web."),
      link: ["https://www.lace.io/", t("Descargar")],
    },
    {
      icon: "lock",
      title: t("Creá tu wallet"),
      text: t("Anotá las 24 palabras en papel. Nadie te las va a pedir."),
    },
    {
      icon: "shield",
      title: t("Elegí Preprod"),
      text: (
        <>
          {t("En Lace: ")}
          <b>{t("Configuración → Red → Preprod")}</b>.
        </>
      ),
    },
    {
      icon: "arrow",
      title: t("Cargá tADA gratis"),
      text: t("Copiá tu dirección en «Recibir» y pedí ADA de prueba."),
      link: [FAUCET_URL, t("Abrir faucet")],
    },
    {
      icon: "play",
      title: t("Conectá"),
      text: t("Recargá esta página y tocá «Conectar Lace»."),
    },
  ];
  return (
    <div className="enter-wrap">
      <main className="enter enter-public">
        <header className="ep-top">
          <a
            className="logo"
            href={localizePath("/", lang)}
            title={t("Volver a la portada")}
          >
            <CaudalLogo markClassName="logo-mark" wordmarkClassName="logo-word" />
          </a>
          <span
            className="netpill net-preprod"
            title={t("Red de prueba pública de Cardano: el ADA no tiene valor")}
          >
            <i /> {t("Red de prueba · ")}
            <b>{NET_LABEL}</b>
          </span>
          <LangSwitch />
          <ThemeToggle label={t("Cambiar entre modo claro y oscuro")} />
        </header>

        <div className="ep-hero">
          <div>
            <h1>{t("Conectá tu wallet")}</h1>
            <p className="lead">
              {t(
                "Sin usuario ni contraseña: tu wallet es tu cuenta. Antes de cada firma te mostramos qué hace la operación.",
              )}
            </p>

            <div className="ep-connect">
              {(
                [
                  ["lace", "Lace", "https://www.lace.io/"],
                  ["eternl", "Eternl", "https://eternl.io/"],
                ] as const
              ).map(([id, label, url]) => {
                const found = wallets.find((w) => w.id.toLowerCase() === id);
                return found ? (
                  <button
                    key={id}
                    className="btn-primary ep-big ep-wallet"
                    onClick={() => onEnter({ kind: "cip30", wallet: found.id })}
                  >
                    <img src={found.icon} alt="" width={22} height={22} />
                    <span>{t("Conectar {wallet}", { wallet: label })}</span>
                    <span className="ep-found">{t("✓ detectada")}</span>
                  </button>
                ) : (
                  <a
                    key={id}
                    className="btn-outline ep-big btn-a ep-wallet"
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Icon name="wallet" size={20} />
                    <span>{t("Instalar {wallet}", { wallet: label })}</span>
                    <span className="ep-missing">{t("no detectada")}</span>
                  </a>
                );
              })}
              {wallets
                .filter((w) => !["lace", "eternl"].includes(w.id.toLowerCase()))
                .map((w) => (
                  <button
                    key={w.id}
                    className="btn-primary ep-big ep-wallet"
                    onClick={() => onEnter({ kind: "cip30", wallet: w.id })}
                  >
                    <img src={w.icon} alt="" width={22} height={22} />
                    <span>{t("Conectar {wallet}", { wallet: w.name })}</span>
                    <span className="ep-found">{t("✓ detectada")}</span>
                  </button>
                ))}
              {!has && (
                <p className="ep-note">
                  {t("Instalá la ")}
                  <b>{t("extensión")}</b>
                  {t(
                    " del navegador (Chrome, Brave o Edge) y recargá. La web de Eternl abierta en una pestaña no se conecta con otras apps.",
                  )}
                </p>
              )}
            </div>

            <ul className="ep-facts">
              <li>
                <Icon name="lock" size={16} />{" "}
                {t("Tus claves nunca salen de la wallet")}
              </li>
              <li>
                <Icon name="info" size={16} />{" "}
                {t("Red de prueba: el ADA no tiene valor y todo es público")}
              </li>
            </ul>
          </div>

          <aside className="ep-roles" aria-label={t("Qué vas a poder hacer")}>
            <span className="ep-kicker">{t("Al conectar vas a poder")}</span>
            {(
              [
                ["play", t("Pagar"), t("Abrí pagos que fluyen por segundo.")],
                [
                  "arrow",
                  t("Cobrar"),
                  t("Retirá lo que ya ganaste, cuando quieras."),
                ],
                [
                  "shield",
                  t("Gobernar"),
                  t("Solo si tu wallet administra el protocolo."),
                ],
              ] as [IconName, string, string][]
            ).map(([icon, title, text]) => (
              <div key={title} className="ep-role">
                <span className="icon-badge">
                  <Icon name={icon} />
                </span>
                <div>
                  <b>{title}</b>
                  <span className="muted small">{text}</span>
                </div>
              </div>
            ))}
          </aside>
        </div>

        <section className="ep-steps-wrap">
          <div className="ep-steps-head">
            <h2>{t("¿Primera vez con Cardano?")}</h2>
            <span className="muted">{t("5 pasos · unos 5 minutos")}</span>
          </div>
          <ol className="ep-steps">
            {steps.map((st, i) => {
              const done = i === 0 && has;
              return (
                <li key={st.title} className={done ? "done" : ""}>
                  <span className="ep-num">{done ? "✓" : i + 1}</span>
                  <span className="ep-icon">
                    <Icon name={st.icon} size={22} />
                  </span>
                  <b>{st.title}</b>
                  <span className="muted small">{st.text}</span>
                  {st.link && !done && (
                    <a
                      className="link small"
                      href={st.link[0]}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {st.link[1]} ↗
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {DEMO_ON_DEMAND && (
          <section className="ep-demo">
            <div>
              <b>{t("¿Solo querés ver cómo funciona?")}</b>
              <span className="muted">
                {t(
                  "Probá la demo simulada: sin wallet, sin blockchain, en tu navegador.",
                )}
              </span>
            </div>
            <a
              className="btn-outline ep-big btn-a"
              href={localizePath("/app?demo", lang)}
            >
              {t("Probar la demo")}
            </a>
          </section>
        )}
      </main>
    </div>
  );
}

/** Sign-in of the simulated demo: same look as EnterPublic, demo wallets first. */
function EnterDemo({ onEnter }: { onEnter: (a: Access) => void }) {
  const { t, lang } = useAppLang();
  const roles: [DemoRole, IconName, string, string][] = [
    [
      "employer",
      "play",
      t("Empresa"),
      t("Tiene ADA de prueba y una nómina de {n} empleados. Empezá por acá.", {
        n: SAMPLE_SIZE,
      }),
    ],
    [
      "worker",
      "arrow",
      t("Trabajador"),
      t("Recibe los pagos de la empresa y los cobra cuando quiere."),
    ],
    [
      "admin",
      "shield",
      t("Admin"),
      t("Gobierna el protocolo de la demo: pausa y comisión."),
    ],
  ];
  return (
    <div className="enter-wrap">
      <main className="enter enter-public">
        <header className="ep-top">
          <a
            className="logo"
            href={localizePath("/", lang)}
            title={t("Volver a la portada")}
          >
            <CaudalLogo markClassName="logo-mark" wordmarkClassName="logo-word" />
          </a>
          <span
            className="netpill net-demo"
            title={t("Simulado en tu navegador: no hay blockchain ni plata real")}
          >
            <i /> {t("DEMO · simulado")}
          </span>
          <LangSwitch />
          <ThemeToggle label={t("Cambiar entre modo claro y oscuro")} />
        </header>

        <div className="ep-hero">
          <div>
            <span className="ep-kicker">{t("Demo sin instalar nada")}</span>
            <h1>{t("Probá Caudal con billeteras demo")}</h1>
            <p className="lead">
              {t(
                "Todo pasa en tu navegador: el contrato valida cada operación, pero nada se publica ni tiene valor. Elegí con quién entrar; después podés cambiar de billetera desde la barra lateral.",
              )}
            </p>
            <div className="ep-connect">
              <button
                className="btn-primary ep-big ep-wallet"
                onClick={() => onEnter({ kind: "demo", role: "employer" })}
              >
                <Icon name="play" size={20} />
                <span>{t("Entrar como Empresa")}</span>
                <span className="ep-found">{t("recomendado")}</span>
              </button>
            </div>
            <ul className="ep-facts">
              <li>
                <Icon name="info" size={16} />{" "}
                {t(
                  "Simulación local del contrato: no publica transacciones, sin wallet ni plata real",
                )}
              </li>
              <li>
                <Icon name="lock" size={16} />{" "}
                {t("Las claves demo son públicas: nunca las uses con fondos reales")}
              </li>
            </ul>
          </div>

          <aside className="ep-roles" aria-label={t("Billeteras demo")}>
            <span className="ep-kicker">{t("Billeteras demo")}</span>
            {roles.map(([role, icon, title, text]) => (
              <button
                key={role}
                className="ep-role ep-role-btn"
                onClick={() => onEnter({ kind: "demo", role })}
              >
                <span className="icon-badge">
                  <Icon name={icon} />
                </span>
                <div>
                  <b>{title}</b>
                  <span className="muted small">{text}</span>
                </div>
                <span className="ep-go" aria-hidden="true">
                  →
                </span>
              </button>
            ))}
          </aside>
        </div>

        <section className="ep-demo">
          <div>
            <b>{t("¿Ya tenés Lace o Eternl en Preprod?")}</b>
            <span className="muted">
              {t(
                "Usá la app real: pagos de verdad en la red de prueba de Cardano.",
              )}
            </span>
          </div>
          <a className="btn-outline ep-big btn-a" href={localizePath("/app", lang)}>
            {t("Ir a la app real")}
          </a>
        </section>
      </main>
    </div>
  );
}

/** Shown while a real wallet has no test ADA yet. */
function FundCard({ address }: { address: string }) {
  const { t } = useAppLang();
  const [copied, setCopied] = useState(false);
  return (
    <section className="panel fund-card">
      <h3>{t("Tu wallet no tiene ADA de prueba")}</h3>
      <p className="small muted">
        {t(
          "Para abrir o cobrar pagos necesitás tADA (no tiene valor). Pedilo gratis en el faucet de Cardano: ",
        )}
        <b>Preprod Testnet</b> → <b>Receive test ADA</b> →{" "}
        {t("pegá tu dirección")} → <b>Request funds</b>.{" "}
        {t("Llega en un par de minutos; el saldo se actualiza solo.")}
      </p>
      <div className="row">
        <button
          className="btn-outline"
          onClick={() => {
            void navigator.clipboard?.writeText(address).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
        >
          {copied ? t("¡Copiada!") : t("Copiar mi dirección")}
        </button>
        <a
          className="btn-primary btn-a"
          href={FAUCET_URL}
          target="_blank"
          rel="noreferrer"
        >
          {t("Abrir el faucet")}
        </a>
      </div>
    </section>
  );
}

/** The avatar: account details and settings, with «Salir» inside. */
const AVATAR_COLORS = [
  "#0f6e5c",
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#ca8a04",
  "#475569",
];

function UserMenu(props: {
  initial: string;
  color?: string;
  profile: Profile;
  defaultName: string;
  onProfile?: (p: Profile) => void;
  label: string;
  address?: string;
  balance: bigint | null;
  alerts: boolean;
  onAlerts: () => void;
  onReset?: () => void;
  onExit: () => void;
}) {
  const { t } = useAppLang();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<string | undefined>();
  const ref = useRef<HTMLDivElement>(null);
  const startEdit = () => {
    setName(props.profile.name ?? "");
    setColor(props.profile.color);
    setEditing(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) {
        setOpen(false);
        setEditing(false);
      }
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="usermenu" ref={ref}>
      <button
        className="avatar"
        aria-haspopup="menu"
        aria-expanded={open}
        title={t("Tu cuenta")}
        style={props.color ? { background: props.color } : undefined}
        onClick={() => {
          setOpen(!open);
          setEditing(false);
        }}
      >
        {props.initial}
      </button>
      {open && (
        <div className="usermenu-pop" role="menu">
          <div className="usermenu-head">
            <b>{props.label}</b>
            {props.address && (
              <code title={props.address}>{shortAddr(props.address)}</code>
            )}
            {props.balance !== null && (
              <span className="muted small">
                {t("Saldo: {amount} ADA", {
                  amount: formatAda(props.balance, 2),
                })}
              </span>
            )}
          </div>
          {props.onProfile &&
            (editing ? (
              <form
                className="usermenu-edit"
                onSubmit={(e) => {
                  e.preventDefault();
                  props.onProfile!({ name, color });
                  setEditing(false);
                }}
              >
                <label>
                  {t("Nombre que se muestra")}
                  <input
                    autoFocus
                    value={name}
                    maxLength={40}
                    placeholder={props.defaultName}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <span className="small muted">{t("Color del avatar")}</span>
                <div className="swatches">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      aria-label={t("Color {hex}", { hex: c })}
                      className={(color ?? AVATAR_COLORS[0]) === c ? "on" : ""}
                      style={{ background: c }}
                      onClick={() => setColor(c)}
                    />
                  ))}
                </div>
                <p className="small muted">
                  {t("Se guarda solo en este navegador, no en la cadena.")}
                </p>
                <div className="row">
                  <button type="submit" className="btn-primary">
                    {t("Guardar")}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setEditing(false)}
                  >
                    {t("Cancelar")}
                  </button>
                </div>
              </form>
            ) : (
              <button role="menuitem" onClick={startEdit}>
                {t("⚙ Personalizar perfil")}
              </button>
            ))}
          {props.address && (
            <button
              role="menuitem"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(props.address!)
                  .then(() => setCopied(true));
              }}
            >
              {copied ? t("✓ Dirección copiada") : t("Copiar mi dirección")}
            </button>
          )}
          {props.address && NETWORK === "preprod" && !SIM && (
            <a
              role="menuitem"
              href={`https://preprod.cardanoscan.io/address/${props.address}`}
              target="_blank"
              rel="noreferrer"
            >
              {t("Ver mi wallet en el explorador")}
            </a>
          )}
          <button role="menuitem" onClick={props.onAlerts}>
            {props.alerts
              ? t("🔔 Avisos del navegador: activados")
              : t("🔕 Activar avisos del navegador")}
          </button>
          {props.onReset && (
            <button
              role="menuitem"
              onClick={() => {
                if (
                  confirm(t("¿Reiniciar la demo? Se borran los pagos simulados."))
                )
                  props.onReset!();
              }}
            >
              {t("Reiniciar la demo")}
            </button>
          )}
          <button role="menuitem" className="danger" onClick={props.onExit}>
            {t("Salir (desconectar)")}
          </button>
        </div>
      )}
    </div>
  );
}

const UNITS = { min: 60_000, h: 3_600_000, d: DAY_MS } as const;
type Unit = keyof typeof UNITS;

const DURATIONS: { label: string; ms: number }[] = [
  { label: "10 minutos", ms: 10 * 60_000 },
  { label: "1 hora", ms: 3_600_000 },
  { label: "1 día", ms: DAY_MS },
  { label: "7 días", ms: 7 * DAY_MS },
  { label: "30 días", ms: 30 * DAY_MS },
];

function CreateStream({
  session,
  config,
  balance,
  book,
  disabled,
  onFaucet,
  onContacts,
  onMeta,
  isVerified,
  run,
  note,
}: {
  session: Session;
  config: Config;
  balance: bigint | null;
  book: Contact[];
  disabled: boolean;
  onFaucet?: () => void;
  onContacts: (c: Contact[]) => void;
  onMeta: (m: Record<string, StreamMeta>) => void;
  isVerified: (address: string) => boolean;
  run: Runner;
  note: Noter;
}) {
  const { t, lang } = useAppLang();
  // Step 1: who. Step 2: how much and for how long. Step 3 is the review
  // window that opens on «Continuar», before the wallet signs.
  // A contact's address, or "other". With an empty agenda, go straight to
  // pasting an address: an empty dropdown left first-time users stuck.
  const [pick, setPick] = useState(book.length === 0 ? "other" : "");
  const [other, setOther] = useState("");
  const [ada, setAda] = useState("100");
  const [dur, setDur] = useState(String(3_600_000));
  const [length, setLength] = useState("2");
  const [unit, setUnit] = useState<Unit>("h");
  const [more, setMore] = useState(false);
  const [workerName, setWorkerName] = useState("");
  const [concept, setConcept] = useState("");
  const [company, setCompany] = useState("");
  const [scheduled, setScheduled] = useState(false);
  const [startAt, setStartAt] = useState("");
  const [assetPolicy, setAssetPolicy] = useState("");
  const [assetName, setAssetName] = useState("");
  const [showAsset, setShowAsset] = useState(false);
  const [assetDec, setAssetDec] = useState("6");

  const contact = book.find((c) => c.address === pick);
  const q = pick === "other" ? other.trim() : "";
  const typed = q
    ? book.find((c) => c.name.toLowerCase() === q.toLowerCase())
    : undefined;
  const resolved =
    contact?.address ?? typed?.address ?? (q && isValidAddress(q) ? q : null);
  const isSelf = resolved !== null && paymentKeyHash(resolved) === session.pkh;
  const known = resolved ? book.find((c) => c.address === resolved) : undefined;

  const durationMs =
    dur === "custom"
      ? Math.max(0, Number(length) || 0) * UNITS[unit]
      : Number(dur);
  // El nombre del token se puede escribir como texto ("USDM") o en hex.
  const rawName = assetName.trim();
  const nameHex =
    rawName.length % 2 === 0 && /^[0-9a-f]*$/i.test(rawName)
      ? rawName.toLowerCase()
      : Array.from(new TextEncoder().encode(rawName), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join("");
  const asset =
    assetPolicy.trim() || rawName
      ? { policy: assetPolicy.trim().toLowerCase(), name: nameHex }
      : undefined;
  const isAda = !asset;
  const assetError = asset ? validAsset(asset.policy, asset.name) : null;
  const assetId = {
    assetPolicy: asset?.policy ?? "",
    assetName: asset?.name ?? "",
  };
  const decN = Number(assetDec);
  const dec = isAda
    ? 6
    : Number.isInteger(decN) && decN >= 0 && decN <= 18
      ? decN
      : 0;
  const assetUnit = isAda ? "ADA" : unitLabel(assetId);
  // Montos del activo elegido con sus decimales (ADA: 6, lovelace).
  const fa = (units: bigint, shown: number) => formatUnits(units, dec, shown);
  const total = parseUnits(ada, dec);
  const rawFee = creationFee(total, config.feeBps);
  const fee = isAda ? minFee(rawFee) : rawFee;
  const deposit = BigInt(session.deployment.minDeposit);
  // Para un token nativo, `total` y `fee` salen del token; solo el depósito y
  // el costo de red son lovelace.
  const needed = deposit + 2n * ADA + (isAda ? total + fee : 0n);
  const short = balance !== null && balance < needed;
  // La guía pública promete un mínimo de 10 ADA para pagos en ADA. El
  // contrato acepta cualquier total > 0; el piso es de producto.
  const minTotal = isAda ? 10n * ADA : 0n;
  const tooSmall = isAda && total > 0n && total < minTotal;
  const perHour =
    durationMs > 0 ? (Number(total) / 10 ** dec / durationMs) * 3_600_000 : 0;
  const startMs = scheduled && startAt ? new Date(startAt).getTime() : null;
  const badStart =
    scheduled &&
    (startMs === null ||
      Number.isNaN(startMs) ||
      startMs < Date.now() - 60_000);
  const verifiedRecipient = resolved ? isVerified(resolved) : false;
  const name = workerName.trim() || contact?.name || known?.name;

  const problem =
    pick === "other" && q
      ? !resolved
        ? t("«{q}» no es una dirección válida ni un contacto de tu agenda.", { q })
        : isSelf
          ? t("Ese destinatario sos vos mismo.")
          : null
      : null;

  const submit = () =>
    run(t("Abriendo pago"), async (step) => {
      if (!resolved) throw new Error("invalid address");
      step(t("armando la transacción"));
      const start = startMs ?? Date.now();
      const { built, id } = await session.caudal.createStream({
        recipient: resolved,
        total,
        start,
        end: start + durationMs,
        asset,
      });
      if (!isAda) rememberDecimals(assetId, dec);
      const netFee = feeOf(built);
      step(t("revisá la operación"));
      const ok = await reviewTx({
        title: t("Revisá el pago antes de firmar"),
        confirm: t("Firmar y abrir el pago"),
        fee: netFee,
        rows: [
          [t("Para"), name || t("dirección sin nombre")],
          [t("Dirección completa"), fullAddr(resolved)],
          [t("Activo"), isAda ? "ADA" : assetFullId(assetId)],
          [
            t("Monto que fluye"),
            isAda
              ? `${formatAdaExact(total)} ADA`
              : `${fa(total, dec)} ${assetUnit} (${total} unidades base, ${dec} decimales)`,
          ],
          [t("Empieza"), dateTime(start)],
          [t("Termina"), dateTime(start + durationMs)],
          [
            t("Ritmo"),
            t("{rate} por hora", { rate: `${num(perHour, 4)} ${assetUnit}` }),
          ],
          [
            isAda
              ? t("Comisión del protocolo ({fee}, mín. 1 ADA)", {
                  fee: pct(config.feeBps),
                })
              : t("Comisión del protocolo ({fee})", {
                  fee: pct(config.feeBps),
                }),
            `${isAda ? formatAdaExact(fee) : fa(fee, dec)} ${assetUnit}${isAda ? effectiveFeeNote(fee, total, config.feeBps, lang) : ""}`,
          ],
          [
            t("Depósito reembolsable"),
            t("{amount} ADA (vuelve cuando el pago se cierra)", {
              amount: formatAdaExact(deposit),
            }),
          ],
          [
            t("Sale de tu billetera en total"),
            isAda ? (
              <b key="t">
                {netFee === null
                  ? t("{amount} ADA + costo de red", {
                      amount: formatAdaExact(total + fee + deposit),
                    })
                  : `${formatAdaExact(total + fee + deposit + netFee)} ADA`}
              </b>
            ) : (
              <b key="t">
                {fa(total + fee, dec)} {assetUnit} +{" "}
                {formatAdaExact(deposit + (netFee ?? 0n))} ADA
              </b>
            ),
          ],
        ],
        note: t(
          "El trabajador va a poder cobrar lo ganado en cualquier momento. Vos podés cancelar: le pagás lo ganado hasta ese momento y te vuelve el resto.",
        ),
      });
      if (!ok) return;
      step(t("firmando en tu wallet"));
      const tx = await signAndSubmit(built);
      // Details stay off-chain (no personal data in the datum).
      onMeta(
        saveStreamMeta(id, {
          worker: name || undefined,
          concept: concept.trim() || undefined,
          company: company.trim() || undefined,
        }),
      );
      if (workerName.trim() && !book.some((c) => c.address === resolved)) {
        onContacts(saveContact({ name: workerName.trim(), address: resolved }));
      }
      step(t("esperando confirmación en la cadena"));
      await waitForTx(session.provider, tx);
      note(
        "mine",
        t("Abriste un pago de {amount} para {name}", {
          amount: `${fa(total, 2)} ${assetUnit}`,
          name: `${name ?? shortAddr(resolved)}${concept.trim() ? ` (${concept.trim()})` : ""}`,
        }),
        tx,
      );
    });

  return (
    <section className="card create">
      <div className="card-title">
        <span className="icon-badge">
          <Icon name="play" />
        </span>
        <h2>{t("Crear pago")}</h2>
      </div>
      <div className="card-body">
        <label>
          {t("Trabajador")}
          <select value={pick} onChange={(e) => setPick(e.target.value)}>
            {book.length > 0 && (
              <option value="">{t("Seleccioná un trabajador")}</option>
            )}
            {book.map((c) => (
              <option key={c.address} value={c.address}>
                {displayName(c)} · {shortAddr(c.address)}
              </option>
            ))}
            <option value="other">{t("+ Agregar trabajador nuevo…")}</option>
          </select>
        </label>
        {pick === "other" && (
          <>
            <input
              value={other}
              onChange={(e) => setOther(e.target.value)}
              placeholder={t("Pegá su dirección: addr_test1…")}
              className={problem ? "invalid" : resolved ? "valid" : ""}
            />
            <input
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value)}
              placeholder={t("Su nombre, para guardarlo en tu agenda (opcional)")}
            />
            {!q && (
              <p className="small muted">
                {t(
                  "Pedile a la persona su dirección de Cardano Preprod (en Lace: «Recibir» → copiar). ¿Querés probar solo? En Lace creá una segunda cuenta y usá su dirección: no podés pagarte a la misma.",
                )}
              </p>
            )}
          </>
        )}
        {problem ? (
          <p className="hint-err small">{problem}</p>
        ) : resolved ? (
          <p className="hint-ok small">
            {shortAddr(resolved)} ·{" "}
            {verifiedRecipient ? (
              <span className="verified">{t("✓ certificó su billetera")}</span>
            ) : (
              <span className="muted">{t("sin certificar")}</span>
            )}
          </p>
        ) : null}

        <label>
          {t("Monto")}
          <div className="suffix">
            <input
              value={ada}
              onChange={(e) => setAda(e.target.value)}
              inputMode="decimal"
            />
            <span>{assetUnit}</span>
          </div>
        </label>
        <label>
          {t("Duración")}
          <select value={dur} onChange={(e) => setDur(e.target.value)}>
            {DURATIONS.map((x) => (
              <option key={x.ms} value={String(x.ms)}>
                {t(x.label)}
              </option>
            ))}
            <option value="custom">{t("Personalizada…")}</option>
          </select>
        </label>
        {dur === "custom" && (
          <div className="row nowrap">
            <input
              value={length}
              onChange={(e) => setLength(e.target.value)}
              inputMode="numeric"
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as Unit)}
            >
              <option value="min">{t("minutos")}</option>
              <option value="h">{t("horas")}</option>
              <option value="d">{t("días")}</option>
            </select>
          </div>
        )}

        <button className="btn-link more" onClick={() => setMore((x) => !x)}>
          {more
            ? t("− Menos opciones")
            : t("+ Concepto, empresa o fecha de inicio")}
        </button>
        {more && (
          <>
            <input
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder={t("Puesto o concepto (ej. Desarrollo frontend)")}
            />
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder={t("Empresa (opcional)")}
            />
            <div className="row nowrap">
              <label className="check">
                <input
                  type="checkbox"
                  checked={scheduled}
                  onChange={(e) => setScheduled(e.target.checked)}
                />
                {t("Programar inicio")}
              </label>
              {scheduled && (
                <input
                  type="datetime-local"
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                  className={badStart ? "invalid" : ""}
                />
              )}
            </div>
            <p className="small muted">
              {t("Estos datos quedan solo en tu navegador, no en la cadena.")}
            </p>
          </>
        )}

        <button
          className="btn-link more"
          onClick={() => setShowAsset((x) => !x)}
        >
          {showAsset
            ? t("− Quitar activo")
            : t("+ Pagar con un token (no ADA)")}
        </button>
        {showAsset && (
          <>
            <input
              value={assetPolicy}
              onChange={(e) => setAssetPolicy(e.target.value)}
              placeholder={t("Policy ID del token (hex)")}
            />
            <input
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              placeholder={t("Nombre del token (texto o hex, opcional)")}
            />
            <label className="small">
              {t("Decimales del token")}{" "}
              <input
                value={assetDec}
                onChange={(e) => setAssetDec(e.target.value)}
                inputMode="numeric"
                style={{ width: "4em" }}
              />
            </label>
            {assetError && <p className="err small">{assetError}</p>}
            <p className="small muted">
              {t(
                "Dejalo vacío para pagar en ADA. El depósito y el costo de red siempre son ADA; el monto y la comisión son del token.",
              )}
            </p>
          </>
        )}

        <dl className="feebox">
          <div>
            <dt>
              <Icon name="play" size={16} /> {t("Ritmo")}
            </dt>
            <dd>
              {num(perHour, 4)} {assetUnit}/h
            </dd>
          </div>
          <div>
            <dt>
              <Icon name="info" size={16} />{" "}
              {isAda
                ? t("Comisión ({fee}, mín. 1 ADA)", {
                    fee: pct(config.feeBps),
                  })
                : t("Comisión ({fee})", { fee: pct(config.feeBps) })}
            </dt>
            <dd>
              {fa(fee, isAda ? 2 : dec)} {assetUnit}
              {isAda && total > 0n && (
                <small className="muted">
                  {effectiveFeeNote(fee, total, config.feeBps, lang)}
                </small>
              )}
            </dd>
          </div>
          <div>
            <dt>
              <Icon name="shield" size={16} /> {t("Depósito reembolsable")}
            </dt>
            <dd>{formatAda(deposit, 2)} ADA</dd>
          </div>
          <div className="total">
            <dt>{t("Sale de tu billetera")}</dt>
            <dd>
              ≈{" "}
              {isAda
                ? `${formatAdaExact(total + fee + deposit)} ADA`
                : `${fa(total + fee, dec)} ${assetUnit} + ${formatAdaExact(deposit)} ADA`}
            </dd>
          </div>
        </dl>

        {isAda && <FeeExamples feeBps={config.feeBps} />}

        {tooSmall && (
          <div className="hint-warn small">
            {t("El mínimo para un pago en ADA es 10 ADA.")}
          </div>
        )}

        {short && (
          <div className="hint-warn small">
            {t("No te alcanza: tenés {have} ADA y necesitás ≈ {need}.", {
              have: formatAda(balance ?? 0n, 2),
              need: formatAda(needed, 2),
            })}
            {onFaucet && (
              <button className="btn-link" onClick={onFaucet}>
                {t("Fondear ahora")}
              </button>
            )}
          </div>
        )}

        <button
          className="btn-primary wide big"
          disabled={
            disabled ||
            config.paused ||
            !resolved ||
            isSelf ||
            total <= 0n ||
            durationMs <= 0 ||
            assetError !== null ||
            short ||
            tooSmall ||
            badStart
          }
          onClick={submit}
        >
          {config.paused
            ? t("Protocolo en pausa: no se abren pagos nuevos")
            : t("Continuar →")}
        </button>
        <p className="small muted center">
          {t("Antes de firmar vas a ver el detalle completo.")}
        </p>
      </div>
    </section>
  );
}

function StreamCard({
  stream,
  now,
  session,
  paused,
  disabled,
  nameOf,
  meta,
  verified,
  role,
  run,
  note,
}: {
  stream: Stream;
  now: number;
  session: Session | null;
  paused: boolean;
  disabled: boolean;
  nameOf: (address: string) => string;
  meta?: StreamMeta;
  verified: boolean;
  role: DemoRole | null;
  run: Runner;
  note: Noter;
}) {
  const { t } = useAppLang();
  const d = stream.datum;
  // Montos del activo del pago, con sus decimales (ADA: 6).
  const dec = assetDecimals(d);
  const fa = (units: bigint, shown: number) => formatUnits(units, dec, shown);
  const flowed = accruedPaused(
    d.total,
    d.start,
    d.end,
    d.pausedTotal,
    d.pausedSince,
    now,
  );
  const available = flowed - d.withdrawn;
  const pct = Number((flowed * 10_000n) / d.total) / 100;
  const claimedPct = Number((d.withdrawn * 10_000n) / d.total) / 100;
  // Without a wallet (admin before importing its key) the card is read-only.
  const pkh = session?.pkh ?? "";
  const isRecipient = !!pkh && paymentKeyHash(d.recipient) === pkh;
  const isSender = !!pkh && paymentKeyHash(d.sender) === pkh;
  // La pausa se firma con `paused_since` en el upper bound de la transacción
  // (2 min): hasta que la red llega a ese instante, el reloj sigue corriendo.
  const pauseScheduled = d.pausedSince > 0;
  const pauseActive = pauseScheduled && now >= d.pausedSince;
  const pausedMs =
    d.pausedTotal + (pauseScheduled ? Math.max(0, now - d.pausedSince) : 0);
  const effectiveEnd = d.end + pausedMs;
  const done = flowed >= d.total;
  const status = done
    ? "terminado"
    : now < d.start
      ? "programado"
      : pauseActive
        ? "en-pausa"
        : pauseScheduled
          ? "pausa-pendiente"
          : "activo";
  const statusLabel =
    status === "en-pausa"
      ? t("en pausa")
      : status === "pausa-pendiente"
        ? t("pausa pendiente")
        : t(status);
  const perHour =
    (Number(d.total) / 10 ** dec / (d.end - d.start)) * 3_600_000;
  const [open, setOpen] = useState(false);

  const claim = () =>
    run(t("Cobrando"), async (step) => {
      if (!session) return;
      step(t("armando la transacción"));
      const { built, amount } = await session.caudal.claim(stream);
      const final = amount + d.withdrawn === d.total;
      const netFee = feeOf(built);
      step(t("revisá la operación"));
      const ok = await reviewTx({
        title: final ? t("Revisá tu último cobro") : t("Revisá tu cobro"),
        confirm: t("Firmar y cobrar {amount}", {
          amount: `${fa(amount, 2)} ${unitLabel(d)}`,
        }),
        fee: netFee,
        rows: [
          [t("De"), meta?.company ?? nameOf(d.sender)],
          [
            t("Disponible que cobrás ahora"),
            <b key="a">
              {fa(amount, 6)} {unitLabel(d)}
            </b>,
          ],
          [
            t("Ya cobrado antes"),
            `${fa(d.withdrawn, 2)} ${unitLabel(d)}`,
          ],
          [
            t("Todavía no devengado"),
            `${fa(d.total - d.withdrawn - amount, 2)} ${unitLabel(d)}`,
          ],
          [
            t("Llega a tu billetera (menos el costo de red)"),
            dec === 6 && unitLabel(d) === "ADA"
              ? netFee === null
                ? t("{amount} ADA menos el costo de red", {
                    amount: fa(amount, 4),
                  })
                : t("≈ {amount} ADA", { amount: fa(amount - netFee, 4) })
              : t("{amount} (el costo de red se paga en ADA)", {
                  amount: `${fa(amount, 4)} ${unitLabel(d)}`,
                }),
          ],
        ],
        note: final
          ? t(
              "Es el último cobro: el pago se cierra y el depósito vuelve a la empresa.",
            )
          : t(
              "El contrato paga todo lo disponible hasta este momento; el resto sigue fluyendo.",
            ),
      });
      if (!ok) return;
      if (final) closedByMe.add(stream.id);
      step(t("firmando en tu wallet"));
      const tx = await signAndSubmit(built);
      step(t("esperando confirmación en la cadena"));
      await waitForTx(session.provider, tx);
      note(
        "mine",
        final
          ? t(
              "Cobraste los últimos {amount}: pago completado y cerrado. El depósito volvió a {name}",
              {
                amount: `${fa(amount, 2)} ${unitLabel(d)}`,
                name: nameOf(d.sender),
              },
            )
          : t("Cobraste {amount} de {company}", {
              amount: `${fa(amount, 2)} ${unitLabel(d)}`,
              company: nameOf(d.sender),
            }),
        tx,
      );
    });

  const cancel = () =>
    run(t("Cancelando"), async (step) => {
      if (!session) return;
      step(t("armando la transacción"));
      const { built, toRecipient } = await session.caudal.cancel(stream);
      step(t("revisá la operación"));
      const ok = await reviewTx({
        title: t("Revisá la cancelación"),
        confirm: t("Firmar y cancelar el pago"),
        danger: true,
        fee: feeOf(built),
        rows: [
          [t("Trabajador"), meta?.worker ?? nameOf(d.recipient)],
          [t("Dirección del trabajador"), fullAddr(d.recipient)],
          [
            t("Recibe lo ganado hasta ahora"),
            <b key="r">
              {fa(toRecipient, 4)} {unitLabel(d)}
            </b>,
          ],
          [
            t("Vuelve a vos"),
            t("{amount} + {deposit} ADA de depósito", {
              amount: `${fa(d.total - d.withdrawn - toRecipient, 2)} ${unitLabel(d)}`,
              deposit: formatAda(d.deposit, 2),
            }),
          ],
        ],
        note: t(
          "Se paga lo ganado hasta que confirme la red (máx. {min} min), así que el trabajador puede recibir un poco más. No se puede deshacer.",
          { min: TX_TTL_MS / 60_000 },
        ),
      });
      if (!ok) return;
      closedByMe.add(stream.id);
      step(t("firmando en tu wallet"));
      const tx = await signAndSubmit(built);
      step(t("esperando confirmación en la cadena"));
      await waitForTx(session.provider, tx);
      note(
        "mine",
        t("Cancelaste el pago: {amount} a {name}, el resto volvió a vos", {
          amount: `${fa(toRecipient, 2)} ${unitLabel(d)}`,
          name: nameOf(d.recipient),
        }),
        tx,
      );
    });

  const pause = () =>
    run(t("Pausando"), async (step) => {
      if (!session) return;
      step(t("armando la transacción"));
      const built = await session.caudal.pause(stream);
      step(t("revisá la operación"));
      const ok = await reviewTx({
        title: t("Revisá la pausa"),
        confirm: t("Firmar y pausar"),
        fee: feeOf(built),
        rows: [
          [t("Trabajador"), meta?.worker ?? nameOf(d.recipient)],
          [
            t("Disponible ahora"),
            `${formatAda(available, 2)} ${unitLabel(d)}`,
          ],
          [
            t("Al reanudar"),
            t("el reloj sigue desde donde quedó; el pago termina más tarde"),
          ],
        ],
        note: t(
          "El trabajador conserva todo lo devengado y puede cobrarlo mientras está en pausa. Solo se frena el tiempo que falta fluir.",
        ),
      });
      if (!ok) return;
      step(t("firmando en tu wallet"));
      const tx = await signAndSubmit(built);
      step(t("esperando confirmación en la cadena"));
      await waitForTx(session.provider, tx);
      note(
        "mine",
        t("Pausaste el pago a {name}: el reloj quedó congelado", {
          name: meta?.worker ?? nameOf(d.recipient),
        }),
        tx,
      );
    });

  const resume = () =>
    run(t("Reanudando"), async (step) => {
      if (!session) return;
      // La pausa se fija en el límite superior de su tx (hasta ~2 min
      // después de firmarla): antes de eso el contrato no deja reanudar.
      if (Date.now() < d.pausedSince) {
        throw new Error(
          t("La pausa recién queda firme a las {time}: podés reanudar desde ese momento.", {
            time: new Date(d.pausedSince).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
          }),
        );
      }
      step(t("armando la transacción"));
      const built = await session.caudal.resume(stream);
      step(t("revisá la operación"));
      const ok = await reviewTx({
        title: t("Revisá la reanudación"),
        confirm: t("Firmar y reanudar"),
        fee: feeOf(built),
        rows: [
          [t("Trabajador"), meta?.worker ?? nameOf(d.recipient)],
          [t("Pausado"), timeLeft(pausedMs)],
          [
            t("Al reanudar"),
            t("el pago vuelve a fluir y termina más tarde por el tiempo pausado"),
          ],
        ],
        note: t(
          "El trabajador no pierde nada: el tiempo pausado se suma al final del pago.",
        ),
      });
      if (!ok) return;
      step(t("firmando en tu wallet"));
      const tx = await signAndSubmit(built);
      step(t("esperando confirmación en la cadena"));
      await waitForTx(session.provider, tx);
      note(
        "mine",
        t("Reanudaste el pago a {name}: volvió a fluir", {
          name: meta?.worker ?? nameOf(d.recipient),
        }),
        tx,
      );
    });

  const title = isRecipient
    ? (meta?.company ?? nameOf(d.sender))
    : (meta?.worker ?? nameOf(d.recipient));
  const subtitle =
    (meta?.concept ? t(meta.concept) : null) ??
    (isRecipient
      ? t("te paga")
      : isSender
        ? t("trabajador")
        : t("pagado por {company}", {
            company: meta?.company ?? nameOf(d.sender),
          }));
  const pivot = now < d.start ? d.start : effectiveEnd;
  const pivotDate = new Date(pivot);
  const sameDay = pivotDate.toDateString() === new Date(now).toDateString();
  const day = dayMonth(pivot);
  const endLabel = done
    ? t("Terminó")
    : now < d.start
      ? sameDay
        ? t("Empieza hoy")
        : t("Empieza el {day}", { day })
      : sameDay
        ? t("Finaliza hoy")
        : t("Finaliza el {day}", { day });
  const endTime = hourMinute(pivot);
  const endingSoon =
    !done && now >= d.start && now < d.end && d.end - now <= 24 * 3_600_000;

  return (
    <article className={`pay ${isRecipient ? "pay-mine" : ""}`}>
      <div className="pay-main">
        <span className="avatar-lg">
          <Icon name="user" size={24} />
        </span>
        <div className="pay-who">
          <b>
            {title}
            {verified && (
              <span
                className="verified"
                title={t(
                  "El trabajador firmó con su billetera que la controla",
                )}
              >
                {" "}
                ✓
              </span>
            )}
          </b>
          <small className="muted">{subtitle}</small>
        </div>
        <div className="pay-avail">
          <small>{t("Disponible para cobrar")}</small>
          <strong>
            {fa(available, 2)} {unitLabel(d)}
          </strong>
        </div>
        <div
          className={`pay-end${endingSoon ? " ending-soon" : ""}`}
          title={timeLeft(effectiveEnd - now)}
        >
          <Icon name="cal" size={22} />
          <div>
            <small>
              {endingSoon ? t("Termina pronto · ") : ""}
              {endLabel}
            </small>
            <b>{endTime}</b>
          </div>
        </div>
      </div>
      <div className="bar">
        <div className="bar-fill" style={{ width: `${Math.min(100, pct)}%` }} />
        <div
          className="bar-claimed"
          style={{ width: `${Math.min(100, claimedPct)}%` }}
        />
      </div>
      <div className="split small">
        <span>
          <i className="sw sw-avail" /> {t("Disponible")}{" "}
          <b>{fa(available, 2)}</b>
        </span>
        <span>
          <i className="sw sw-claimed" /> {t("Ya cobrado")}{" "}
          <b>{fa(d.withdrawn, 2)}</b>
        </span>
        <span>
          <i className="sw sw-future" /> {t("Sin devengar")}{" "}
          <b>{fa(d.total - flowed, 2)}</b>
        </span>
        <span className="muted">
          {t("de {amount}", {
            amount: `${fa(d.total, 2)} ${unitLabel(d)}`,
          })}
        </span>
      </div>
      <div className="pay-foot">
        <button className="btn-outline" onClick={() => setOpen((o) => !o)}>
          {open ? t("Ocultar detalles") : t("Ver detalles")}
        </button>
        {isSender && (
          <button
            className="btn-text"
            disabled={disabled}
            onClick={cancel}
            title={t(
              "Paga lo ganado al trabajador y te devuelve el resto. Antes de firmar ves el detalle.",
            )}
          >
            {t("Cancelar pago")}
          </button>
        )}
        {isSender &&
          !done &&
          session?.caudal.supportsPause &&
          stream.scriptVersion !== 1 && (
          <button
            className="btn-text"
            disabled={disabled || (pauseScheduled && !pauseActive)}
            onClick={pauseActive ? resume : pause}
            title={
              pauseActive
                ? t(
                    "Vuelve a fluir desde donde quedó; el final se corre por el tiempo pausado.",
                  )
                : pauseScheduled
                  ? t(
                      "La pausa se aplica cuando la red confirma la transacción; esperá unos minutos.",
                    )
                  : t(
                      "Congela el reloj. El trabajador conserva lo devengado y puede cobrarlo.",
                    )
            }
          >
            {pauseActive
              ? t("Reanudar")
              : pauseScheduled
                ? t("Pausa pendiente")
                : t("Pausar")}
          </button>
        )}
        <span className="grow" />
        {!isSender && !isRecipient && (
          <small
            className="muted"
            title={t(
              "Solo el trabajador puede cobrar y solo quien abrió el pago puede cancelarlo: lo exige el contrato con la firma de su billetera.",
            )}
          >
            {role === "employer"
              ? t("Lo abrió otra billetera")
              : role === "worker"
                ? t("Cobra solo la billetera del trabajador")
                : t("Solo lectura")}
          </small>
        )}
        {isSender && !isRecipient && available > 0n && (
          <small className="muted">{t("cobra el trabajador")}</small>
        )}
        <span className={`pill pill-${status}`}>{statusLabel}</span>
        {isRecipient && (
          <button
            className="btn-primary"
            disabled={disabled || available <= 0n}
            onClick={claim}
            title={
              paused
                ? t(
                    "El protocolo está en pausa, pero lo ganado siempre se puede cobrar",
                  )
                : ""
            }
          >
            {t("Cobrar {amount}", {
              amount: `${fa(available, 2)} ${unitLabel(d)}`,
            })}
          </button>
        )}
      </div>
      {open && (
        <dl className="feebox pay-details">
          <div>
            <dt>{t("Ritmo")}</dt>
            <dd>
              {num(perHour, 4)} {unitLabel(d)}/h
            </dd>
          </div>
          <div>
            <dt>{t("Empieza / termina")}</dt>
            <dd>
              {dateTime(d.start)} → {dateTime(effectiveEnd)}
            </dd>
          </div>
          <div>
            <dt>{t("Queda")}</dt>
            <dd>
              {done ? t("nada: ya fluyó todo") : timeLeft(effectiveEnd - now)}
            </dd>
          </div>
          <div>
            <dt>{t("Trabajador")}</dt>
            <dd>{fullAddr(d.recipient)}</dd>
          </div>
          <div>
            <dt>{t("Empresa")}</dt>
            <dd>{fullAddr(d.sender)}</dd>
          </div>
          <div>
            <dt>{t("Depósito reembolsable")}</dt>
            <dd>{formatAda(d.deposit, 2)} ADA</dd>
          </div>
          <div>
            <dt>{t("ID del pago")}</dt>
            <dd>
              <code className="addr">{stream.id}</code>
            </dd>
          </div>
        </dl>
      )}
    </article>
  );
}

function Identity({
  session,
  verified,
  disabled,
  run,
  note,
  onProof,
}: {
  session: Session;
  verified: boolean;
  disabled: boolean;
  run: Runner;
  note: Noter;
  onProof: () => void;
}) {
  const { t } = useAppLang();
  const certify = () =>
    run(t("Certificando"), async (step) => {
      step(t("firmá el mensaje en tu billetera"));
      await signProof(session.wallet, session.address);
      onProof();
      note(
        "mine",
        t(
          "Certificaste tu billetera: firmaste que la controlás (CIP-30 signData)",
        ),
      );
    });

  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{t("Identidad")}</h3>
        <span className={`pill ${verified ? "pill-activo" : ""}`}>
          {verified ? t("✓ certificada") : t("sin certificar")}
        </span>
      </div>
      <p className="small muted">
        {t(
          "Solo quien firma con la clave del trabajador puede cobrar. Certificá tu wallet para que la empresa sepa que la dirección es tuya.",
        )}
      </p>
      <button className="btn-ghost wide" disabled={disabled} onClick={certify}>
        {verified ? t("Volver a firmar") : t("Certificar mi billetera")}
      </button>
    </section>
  );
}

function Governance({
  session,
  config,
  isAdmin,
  disabled,
  run,
  note,
}: {
  session: Session | null;
  config: Config | null;
  isAdmin: boolean;
  disabled: boolean;
  run: Runner;
  note: Noter;
}) {
  const { t } = useAppLang();
  const [fee, setFee] = useState("");

  const change = (target: { paused: boolean; feeBps: number }, label: string) =>
    run(label, async (step) => {
      if (!session || !config) return;
      let applyAfter: number;
      const p = config.pending;
      if (p && p.paused === target.paused && p.feeBps === target.feeBps) {
        applyAfter = p.applyAfter;
      } else {
        step(t("proponiendo el cambio"));
        const proposal = await session.settings.proposeConfig(target);
        const tx = await signAndSubmit(proposal.built);
        await waitForTx(session.provider, tx);
        applyAfter = proposal.applyAfter;
      }
      if (applyAfter - Date.now() > 5 * 60_000) {
        // A real time-lock (e.g. 24 h): announce now, apply later.
        note(
          "mine",
          t(
            "Cambio anunciado (pausa={paused}, fee={fee} bps). Se puede aplicar desde {when}",
            {
              paused: target.paused ? t("sí") : t("no"),
              fee: target.feeBps,
              when: dateTime(applyAfter),
            },
          ),
        );
        return;
      }
      step(t("time-lock hasta las {time}", { time: timeOf(applyAfter) }));
      await waitUntilChain(session.provider, applyAfter);
      step(t("aplicando"));
      const apply = await session.settings.apply();
      const tx = await signAndSubmit(apply);
      await waitForTx(session.provider, tx);
      note(
        "mine",
        t("Aplicaste: pausa={paused}, fee={fee} bps", {
          paused: target.paused ? t("sí") : t("no"),
          fee: target.feeBps,
        }),
        tx,
      );
    });

  return (
    <section className="panel">
      <div className="panel-head">
        <h3>{t("Gobernanza")}</h3>
        {config && (
          <span
            className={`pill ${config.paused ? "pill-en-pausa" : "pill-activo"}`}
          >
            {config.paused ? t("en pausa") : t("activo")}
          </span>
        )}
      </div>
      {config?.pending && (
        <div className="hint-warn small">
          {t(
            "Cambio anunciado: pausa={paused}, fee={fee} bps. Aplicable desde {when}.",
            {
              paused: config.pending.paused ? t("sí") : t("no"),
              fee: config.pending.feeBps,
              when: dateTime(config.pending.applyAfter),
            },
          )}
          {isAdmin && Date.now() >= config.pending.applyAfter && (
            <button
              className="btn-link"
              disabled={disabled}
              onClick={() =>
                change(
                  {
                    paused: config.pending!.paused,
                    feeBps: config.pending!.feeBps,
                  },
                  t("Aplicando cambio"),
                )
              }
            >
              {t("Aplicar ahora")}
            </button>
          )}
        </div>
      )}
      {config && isAdmin ? (
        <>
          <div className="row">
            {config.paused ? (
              <button
                className="btn-primary"
                disabled={disabled}
                onClick={() =>
                  change(
                    { paused: false, feeBps: config.feeBps },
                    t("Reanudando"),
                  )
                }
              >
                {t("▶ Reanudar")}
              </button>
            ) : (
              <button
                className="btn-danger"
                disabled={disabled}
                onClick={() =>
                  change(
                    { paused: true, feeBps: config.feeBps },
                    t("Pausando"),
                  )
                }
              >
                {t("❚❚ Pausar")}
              </button>
            )}
            <input
              placeholder={t("fee bps")}
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              inputMode="numeric"
              className="narrow"
            />
            <button
              className="btn-ghost"
              disabled={
                disabled ||
                !/^\d+$/.test(fee) ||
                Number(fee) > (session?.deployment.maxFeeBps ?? 0)
              }
              onClick={() =>
                change(
                  { paused: config.paused, feeBps: Number(fee) },
                  t("Cambiando fee"),
                )
              }
              title={t("Máximo {n} bps (tope del contrato)", {
                n: session?.deployment.maxFeeBps ?? 0,
              })}
            >
              {t("Fijar")}
            </button>
          </div>
          <p className="small muted">
            {t(
              "Los cambios se anuncian y se aplican después del time-lock. La pausa solo frena pagos nuevos; cobrar y cancelar siguen funcionando.",
            )}
          </p>
        </>
      ) : (
        <p className="small muted">
          {t(
            "La pausa solo frena pagos nuevos: lo ganado siempre se puede cobrar. La comisión tiene un tope fijo en el contrato.",
          )}
        </p>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ history

const KIND_LABEL: Record<HistoryKind, string> = {
  create: "Depósito",
  claim: "Cobro",
  complete: "Completado",
  cancel: "Cancelado",
};

function mainAmount(e: HistoryEvent): bigint {
  return e.kind === "create" ? e.total : e.toRecipient;
}

function detail(e: HistoryEvent, lang: Lang = "es"): string {
  switch (e.kind) {
    case "create":
      return translate("comisión {fee} · depósito {deposit}", lang, {
        fee: formatAda(e.fee, 2),
        deposit: formatAda(e.deposit, 2),
      });
    case "claim":
      return translate("al trabajador", lang);
    case "complete":
      return translate("al trabajador · depósito {deposit} devuelto", lang, {
        deposit: formatAda(e.deposit, 2),
      });
    case "cancel":
      return translate(
        "al trabajador · {refund} + depósito {deposit} devueltos",
        lang,
        { refund: formatAda(e.refund, 2), deposit: formatAda(e.deposit, 2) },
      );
  }
}

function HistoryPanel({
  events,
  error,
  pkh,
  nameOf,
  meta,
  mineDefault,
}: {
  events: HistoryEvent[];
  error: string | null;
  pkh: string;
  nameOf: (a: string) => string;
  meta: Record<string, StreamMeta>;
  mineDefault: boolean;
}) {
  const { t, lang } = useAppLang();
  const [kind, setKind] = useState<HistoryKind | "all">("all");
  // Employer and worker see only their own movements; the admin sees all.
  const mine = mineDefault;
  const [q, setQ] = useState("");
  const rows = events
    .filter((e) => kind === "all" || e.kind === kind)
    .filter(
      (e) =>
        !mine ||
        paymentKeyHash(e.sender) === pkh ||
        paymentKeyHash(e.recipient) === pkh,
    )
    .filter((e) => {
      if (!q.trim()) return true;
      const hay = [
        nameOf(e.sender),
        nameOf(e.recipient),
        meta[e.id]?.worker,
        meta[e.id]?.concept,
        e.tx,
        e.id,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q.trim().toLowerCase());
    })
    .slice()
    .reverse();

  const exportCsv = () => {
    const head =
      lang === "en"
        ? [
            "date",
            "type",
            "stream",
            "from",
            "to",
            "amount_ada",
            "fee_ada",
            "deposit_ada",
            "refund_ada",
            "tx",
          ]
        : [
            "fecha",
            "tipo",
            "stream",
            "de",
            "para",
            "monto_ada",
            "comision_ada",
            "deposito_ada",
            "devuelto_ada",
            "tx",
          ];
    const lines = rows.map((e) =>
      [
        new Date(e.time).toISOString(),
        t(KIND_LABEL[e.kind]),
        e.id,
        e.sender,
        e.recipient,
        formatAda(mainAmount(e), 6).replace(",", "."),
        formatAda(e.fee, 6).replace(",", "."),
        formatAda(e.deposit, 6).replace(",", "."),
        formatAda(e.refund, 6).replace(",", "."),
        e.tx,
      ]
        .map((v) => csvCell(String(v)))
        .join(","),
    );
    download(
      `caudal-historial-${new Date().toISOString().slice(0, 10)}.csv`,
      [head.join(","), ...lines].join("\n"),
    );
  };

  return (
    <>
      <p className="small muted history-scope">
        {mine
          ? t(
              "Ves solo los movimientos de tu billetera. Ojo: la cadena es pública, así que cualquiera puede consultar estas transacciones en un explorador.",
            )
          : t("Vista de admin: todos los movimientos del protocolo.")}
      </p>
      <div className="panel-head filters">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as HistoryKind | "all")}
        >
          <option value="all">{t("Todo")}</option>
          <option value="create">{t("Depósitos")}</option>
          <option value="claim">{t("Cobros")}</option>
          <option value="complete">{t("Completados")}</option>
          <option value="cancel">{t("Cancelados")}</option>
        </select>
        <input
          placeholder={t("buscar nombre, stream o tx")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          className="btn-ghost"
          disabled={rows.length === 0}
          onClick={exportCsv}
        >
          CSV
        </button>
      </div>
      {error && (
        <p className="hint-err small">
          {t("No pude leer el historial: {error}", { error })}
        </p>
      )}
      <div className="scroll">
        {rows.length === 0 ? (
          <p className="muted small">
            {t(
              "Sin movimientos{mine} todavía. El historial se arma leyendo la cadena: incluye todo lo que pasó en el contrato, aunque no tuvieras la página abierta.",
              { mine: mine ? t(" tuyos") : "" },
            )}
          </p>
        ) : (
          <table className="history">
            <thead>
              <tr>
                <th>{t("Fecha")}</th>
                <th>{t("Tipo")}</th>
                <th>{t("De → Para")}</th>
                <th className="num">{t("Monto")}</th>
                <th>{t("Detalle")}</th>
                <th>{t("Tx")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={`${e.tx}-${e.id}`}>
                  <td className="muted">{dateTime(e.time)}</td>
                  <td>
                    <span className={`pill pill-${e.kind}`}>
                      {t(KIND_LABEL[e.kind])}
                    </span>
                  </td>
                  <td>
                    {nameOf(e.sender)} →{" "}
                    {meta[e.id]?.worker ?? nameOf(e.recipient)}
                    <small className="muted"> #{e.id.slice(0, 6)}</small>
                  </td>
                  <td className="num">{formatAda(mainAmount(e), 2)} ADA</td>
                  <td className="muted">{detail(e, lang)}</td>
                  <td>
                    <code title={e.tx}>{e.tx.slice(0, 8)}…</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------- log

const LEVEL_LABEL: Record<LogLevel, string> = {
  event: "cadena",
  action: "acción",
  ok: "hecho",
  error: "error",
};

const LEVEL_LABEL_EN: Record<LogLevel, string> = {
  event: "chain",
  action: "action",
  ok: "done",
  error: "error",
};

function LogPanel({ entries }: { entries: LogEntry[] }) {
  const { t, lang } = useAppLang();
  const levelLabel = lang === "en" ? LEVEL_LABEL_EN : LEVEL_LABEL;
  const [onlyErrors, setOnlyErrors] = useState(false);
  const rows = onlyErrors
    ? entries.filter((e) => e.level === "error")
    : entries;
  const exportLog = () =>
    download(
      `caudal-log-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        lang === "en" ? "date,type,detail,tx" : "fecha,tipo,detalle,tx",
        ...entries.map((e) =>
          [
            new Date(e.at).toISOString(),
            levelLabel[e.level],
            e.text,
            e.tx ?? "",
          ]
            .map(csvCell)
            .join(","),
        ),
      ].join("\n"),
    );
  const clear = () => {
    localStorage.removeItem(LOG_KEY);
    logListeners.forEach((f) => f([]));
  };
  return (
    <>
      <div className="panel-head filters">
        <label className="check">
          <input
            type="checkbox"
            checked={onlyErrors}
            onChange={(e) => setOnlyErrors(e.target.checked)}
          />{" "}
          {t("solo errores")}
        </label>
        <button
          className="btn-ghost"
          disabled={entries.length === 0}
          onClick={exportLog}
        >
          {t("Exportar")}
        </button>
        <button
          className="btn-link"
          disabled={entries.length === 0}
          onClick={clear}
        >
          {t("Borrar")}
        </button>
      </div>
      <div className="scroll">
        {rows.length === 0 && (
          <p className="muted small">
            {t("Nada registrado{only}.", {
              only: onlyErrors ? t(": sin errores") : "",
            })}
          </p>
        )}
        <ul className="applog">
          {rows.map((e, i) => (
            <li key={`${e.at}-${i}`} className={`lv-${e.level}`}>
              <small className="muted">
                {timeOf(e.at)} · {levelLabel[e.level]}
              </small>
              <span>{e.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
