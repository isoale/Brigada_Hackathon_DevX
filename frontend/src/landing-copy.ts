/**
 * Textos de la landing pública. Vive fuera de `Landing.tsx` para que las
 * páginas Astro puedan renderizarlos en el servidor sin importar `caudal.ts`
 * (que lee `location` y arrastra Mesh).
 *
 * La landing es estática; solo la tarjeta y las cifras en vivo son una isla de
 * React. Este módulo no debe importar nada que toque `window`.
 */
import type { NetworkName } from "./network-env";

export type Lang = "es" | "en";

export type LandingCtx = {
  sim: boolean;
  network: NetworkName;
  netHuman: string;
  netPretty: string;
  hasReal: boolean;
  demoOnDemand: boolean;
};

export function landingCopy(lang: Lang, ctx: LandingCtx) {
  const { sim, network, netHuman, netPretty, hasReal, demoOnDemand } = ctx;
  const es = {
    skip: "Saltar al contenido",
    navLabel: "Principal",
    menuLabel: "Abrir menú",
    navHow: "Cómo funciona",
    navSec: "Seguridad",
    navFaq: "Preguntas",
    navDocs: "Guía de uso",
    footDocs: "Guía de uso",
    navCta: sim ? "Abrir la demo" : "Abrir la app",
    eyebrow: "Sueldos que fluyen por segundo, sobre Cardano",
    h1: "El sueldo se suelta segundo a segundo.",
    lead: "La empresa deposita el sueldo una sola vez y se libera solo, segundo a segundo. El trabajador ve cuánto ganó y lo cobra cuando quiere, sin esperar a fin de mes. Si la empresa cancela, el trabajador se queda con lo trabajado y el resto vuelve.",
    tagline:
      "El dinero no espera al día 30: se libera mientras trabajás, segundo a segundo.",
    themeToggle: "Cambiar entre modo claro y oscuro",
    ctaReal: `Abrir la app en ${netHuman}`,
    ctaRealNote: "Con tu wallet (Lace o Eternl), en la red de prueba",
    ctaDemo: "Probar la demo",
    ctaDemoNote:
      "Simulación local del contrato en tu navegador: no publica transacciones",
    ctaHow: "Ver cómo funciona",
    youAreDemo:
      "Estás en la demo simulada: nada de esto está en la blockchain.",
    // live card
    loading: `Consultando ${netHuman}…`,
    errTitle: `No pude conectar con ${netHuman}`,
    errBody:
      "Puede ser la red o el proveedor de datos. Los contratos siguen funcionando igual.",
    retry: "Reintentar",
    explorer: "Ver el contrato en el explorador",
    updated: (t: string) => `Actualizado a las ${t}`,
    noneTitle: "Ningún pago fluyendo ahora",
    noneBody: `Cuando una empresa abra un pago en ${netHuman}, acá vas a ver su saldo subir segundo a segundo.`,
    noneCta: "Abrir el primero",
    soon: "próximamente",
    simChip: "simulado",
    liveChip: "en vivo",
    liveTitle: sim ? "Pago de ejemplo" : `Pago real en ${netPretty}`,
    liveReady: "Datos en vivo actualizados.",
    accruing: "devengando",
    onlyWorker: "solo puede cobrarlo el trabajador, desde su wallet",
    availableNow: "Disponible ahora",
    of: (total: string, left: string) => `de ${total} ADA · termina en ${left}`,
    days: (n: number) => `${n} días`,
    mins: (n: number) => `${n} min`,
    claimed: "Cobrado",
    readOnly: "Solo lectura",
    readOnlyTitle: "Esta tarjeta solo muestra datos",
    claimMock: "Cobrar",
    footSim:
      "Pago de ejemplo de la demo: una simulación local del contrato que no publica transacciones.",
    footReal:
      "Pago real, leído de la cadena ahora mismo. Esta página solo mira: no firma ni mueve fondos.",
    viewTx: "Verlo en el explorador ↗",
    // stats
    statsLabel: "El protocolo en vivo",
    sActive: "Pagos activos",
    sLocked: "ADA bloqueados en el contrato",
    sFlow: "Fluyendo ahora",
    sPaid: "Pagado a trabajadores",
    sProto: "Protocolo",
    paused: "en pausa",
    active: "activo",
    perHour: "ADA/h",
    dataFrom: sim
      ? demoOnDemand
        ? "Datos de una demo simulada en tu navegador (sin blockchain; la app real está en Cardano Preprod)."
        : "Datos de una demo simulada en tu navegador (sin blockchain)."
      : network === "devnet"
        ? "Datos de un devnet local (red de prueba, el ADA no tiene valor)."
        : `Datos de ${netHuman}, la red de prueba pública: el ADA no tiene valor.`,
    publicData:
      "Las direcciones y los montos en Cardano son públicos: cualquiera puede verlos en un explorador.",
    offline: `La app en ${netHuman} se habilita en breve. Mientras tanto podés ver cómo funciona y probar la demo.`,
    pending: (p: boolean, bps: number, when: string) =>
      `Cambio de configuración anunciado: pausa=${p ? "sí" : "no"}, comisión=${bps} bps. No puede aplicarse antes de ${when}.`,
    // how
    howH: "Tres pasos, cero planillas",
    howP: "La plata no queda en la cuenta de nadie: queda en un contrato que solo paga lo que el tiempo ya justificó.",
    s1t: "La empresa abre el pago",
    s1: "Deposita el sueldo del período en el contrato. Desde ese momento la plata ya no está en la wallet de nadie.",
    s2t: "El saldo se devenga solo",
    s2: "El contrato calcula cuánto corresponde por segundo. Nadie tiene que firmar nada para que avance.",
    s3t: "El trabajador cobra cuando quiere",
    s3: "Retira lo disponible y el pago sigue con el resto. Si la empresa cancela, el trabajador cobra lo trabajado y el sobrante vuelve.",
    // security
    secH: "Qué garantiza el contrato",
    secP: "Son reglas del contrato, no promesas de la interfaz. Tiene 125 pruebas automatizadas contra intentos de alterar pagos y un recorrido completo en un devnet. Todavía no tiene una auditoría formal externa.",
    g1t: "Nunca paga de más",
    g1: "Solo se puede retirar lo devengado hasta ese momento, redondeando hacia abajo. El contrato no confía en el reloj de nadie.",
    g2t: "No se cobra dos veces",
    g2: "Cada cobro actualiza cuánto se retiró, y ese número solo sube. Una transacción no puede tocar dos pagos.",
    g3t: "La pausa no retiene sueldos",
    g3: "La pausa solo frena pagos nuevos. Cobrar y cancelar funcionan siempre, aunque el protocolo esté en pausa.",
    g4t: "Solo el dueño de cada rol firma",
    g4: "Cobra solo el trabajador y cancela solo la empresa. Un pago falso sin su NFT no se puede gastar como si fuera real.",
    g5t: "Una clave de administración, con límites",
    g5: "Hoy una sola clave puede pausar los pagos nuevos y cambiar la comisión. Cada cambio se anuncia y recién se aplica 24 h después, la comisión tiene un tope fijo del 1 % y esa clave no puede mover los fondos de ningún pago. Es una sola clave, no una multifirma: el time-lock y el tope limitan lo que puede hacer, pero no la convierten en una.",
    g6t: "Todo es verificable",
    contract: "Contrato",
    createdN: (n: number) => ` ${n} pagos creados en ${netHuman}.`,
    code: "El código del contrato, las pruebas y la especificación son públicos en",
    techH: "Detalles técnicos",
    tech: (fee: string) =>
      `Contrato en Aiken (Plutus V3) · configuración con Settings de la contracts-library de IOG · comisión ${fee} al crear, con tope del 1 % en el contrato · depósito de 3 ADA que vuelve al cerrar · pausa de emergencia que nunca retiene sueldos.`,
    minFee: "mín. 1 ADA",
    // faq
    faqH: "Preguntas frecuentes",
    q1: "¿Qué pasa si la empresa cancela el pago?",
    a1: "La cancelación le paga al trabajador todo lo devengado hasta ese momento, en la misma transacción, y le devuelve a la empresa lo que faltaba más el depósito. La empresa no puede fechar la cancelación hacia atrás para pagar menos.",
    q2: "¿Se puede cobrar dos veces lo mismo?",
    a2: "No. El contrato guarda cuánto se retiró, exige que ese número solo suba y que cada transacción toque un solo pago.",
    q3: "¿Qué pasa si el protocolo se pausa?",
    a3: "No se pueden abrir pagos nuevos. Los que ya existen siguen corriendo: el trabajador cobra lo ganado y la empresa puede cancelar. Ni el administrador puede congelar sueldos ya devengados.",
    q4: "¿Cuánto cuesta?",
    a4: (fee: string, small: string) =>
      `Una comisión única al abrir el pago (${fee}, con tope fijo en el contrato) más el costo de red de cada transacción. ${small} Cobrar no paga comisión. La empresa deja un depósito chico (3 ADA) que vuelve cuando el pago se cierra.`,
    feeSmall: (pct20: string, pct100: string, from: string) =>
      `La comisión nunca baja de 1 ADA, así que pesa más en pagos chicos: en uno de 20 ADA es 1 ADA (${pct20} del pago), en uno de 100 ADA ${pct100}, y recién desde ${from} ADA se cobra el porcentaje nominal.`,
    q5: "¿Necesito una cuenta?",
    a5: sim
      ? "No hay usuario ni contraseña: tu identidad es tu wallet. En la demo simulada hay billeteras de prueba para empresa, trabajador y admin."
      : "No hay usuario ni contraseña: tu identidad es tu wallet (Lace o Eternl, en Preprod). Si no tenés una, probá la demo.",
    q6: "¿Esto ya está corriendo en Cardano?",
    a6: sim
      ? demoOnDemand
        ? "Sí, en Cardano Preprod. Esta página es la demo simulada (sin blockchain); la app real está en la misma dirección sin «?demo»."
        : "El contrato está listo y probado; mientras tanto la app corre como demo simulada en tu navegador, con las mismas reglas."
      : `Sí: esta página lee los pagos reales de ${netHuman} ahora mismo. Cada número de arriba sale de la cadena, no de una base de datos.`,
    // final cta
    endH: "Probalo ahora",
    endP: hasReal
      ? "Con una wallet en Preprod abrís pagos reales en la red de prueba. Sin wallet, la demo simulada muestra todo el recorrido: empresa, trabajador y admin."
      : "La demo simulada muestra todo el recorrido: empresa, trabajador y admin.",
    getLace: "Descargar Lace",
    getEternl: "Descargar Eternl",
    foot: "Caudal · Cardano DevX Hackathon",
    langLabel: "Idioma",
  };

  const en: typeof es = {
    skip: "Skip to content",
    navLabel: "Main",
    menuLabel: "Open menu",
    navHow: "How it works",
    navSec: "Security",
    navFaq: "FAQ",
    navDocs: "User guide",
    footDocs: "User guide",
    navCta: sim ? "Open the demo" : "Open the app",
    eyebrow: "Salaries that flow by the second, on Cardano",
    h1: "Pay that flows second by second.",
    lead: "The employer deposits the salary once and it is released on its own, every second. The worker sees what they have earned and withdraws it whenever they want, without waiting for payday. If the employer cancels, the worker keeps what they worked for and the rest goes back.",
    tagline:
      "Money does not wait for payday: it unlocks while you work, second by second.",
    themeToggle: "Toggle light or dark theme",
    ctaReal: `Open the app on ${netHuman}`,
    ctaRealNote: "With your wallet (Lace or Eternl), on the test network",
    ctaDemo: "Try the demo",
    ctaDemoNote:
      "A local simulation of the contract in your browser: publishes no transactions",
    ctaHow: "See how it works",
    youAreDemo:
      "You are in the simulated demo: none of this is on the blockchain.",
    loading: `Querying ${netHuman}…`,
    errTitle: `Could not reach ${netHuman}`,
    errBody:
      "It may be the network or the data provider. The contracts keep working regardless.",
    retry: "Retry",
    explorer: "See the contract on the explorer",
    updated: (t: string) => `Updated at ${t}`,
    noneTitle: "No payment flowing right now",
    noneBody: `When an employer opens a payment on ${netHuman}, you will see its balance grow here, second by second.`,
    noneCta: "Open the first one",
    soon: "coming soon",
    simChip: "simulated",
    liveChip: "live",
    liveTitle: sim ? "Sample payment" : `Real payment on ${netPretty}`,
    liveReady: "Live data updated.",
    accruing: "accruing",
    onlyWorker: "only the worker can claim it, from their wallet",
    availableNow: "Available now",
    of: (total: string, left: string) => `of ${total} ADA · ends in ${left}`,
    days: (n: number) => `${n} days`,
    mins: (n: number) => `${n} min`,
    claimed: "Claimed",
    readOnly: "Read only",
    readOnlyTitle: "This card only shows data",
    claimMock: "Claim",
    footSim:
      "Sample payment from the demo: a local simulation of the contract that publishes no transactions.",
    footReal:
      "A real payment, read from the chain right now. This page only looks: it signs nothing and moves no funds.",
    viewTx: "View it on the explorer ↗",
    statsLabel: "The protocol, live",
    sActive: "Active payments",
    sLocked: "ADA locked in the contract",
    sFlow: "Flowing now",
    sPaid: "Paid to workers",
    sProto: "Protocol",
    paused: "paused",
    active: "active",
    perHour: "ADA/h",
    dataFrom: sim
      ? demoOnDemand
        ? "Data from a demo simulated in your browser (no blockchain; the real app runs on Cardano Preprod)."
        : "Data from a demo simulated in your browser (no blockchain)."
      : network === "devnet"
        ? "Data from a local devnet (test network, the ADA has no value)."
        : `Data from ${netHuman}, the public test network: the ADA has no value.`,
    publicData:
      "Addresses and amounts on Cardano are public: anyone can see them on an explorer.",
    offline: `The app on ${netHuman} opens soon. Meanwhile you can see how it works and try the demo.`,
    pending: (p: boolean, bps: number, when: string) =>
      `Configuration change announced: pause=${p ? "yes" : "no"}, fee=${bps} bps. It cannot apply before ${when}.`,
    howH: "Three steps, no spreadsheets",
    howP: "The money sits in nobody's account: it sits in a contract that only pays what time has already earned.",
    s1t: "The employer opens the payment",
    s1: "They deposit the period's salary in the contract. From then on the money is in nobody's wallet.",
    s2t: "The balance accrues on its own",
    s2: "The contract works out what is due each second. Nobody has to sign anything for it to advance.",
    s3t: "The worker claims whenever they want",
    s3: "They withdraw what is available and the payment continues with the rest. If the employer cancels, the worker gets what they worked for and the remainder goes back.",
    secH: "What the contract guarantees",
    secP: "These are contract rules, not promises of the interface. It has 125 automated tests against attempts to tamper with payments, plus an end-to-end run on a devnet. It has not had a formal external audit yet.",
    g1t: "Never overpays",
    g1: "Only what has accrued so far can be withdrawn, rounded down. The contract trusts nobody's clock.",
    g2t: "No double claims",
    g2: "Every claim records how much was withdrawn, and that number only goes up. One transaction cannot touch two payments.",
    g3t: "Pausing never holds salaries",
    g3: "A pause only stops new payments. Claiming and cancelling always work, even while the protocol is paused.",
    g4t: "Only the right person signs",
    g4: "Only the worker claims and only the employer cancels. A fake payment without its NFT cannot be spent as a real one.",
    g5t: "One admin key, with limits",
    g5: "Today a single key can pause new payments and change the fee. Every change is announced and only applies 24 h later, the fee has a fixed 1 % cap, and that key cannot move the funds of any payment. It is one key, not a multisig: the time-lock and the cap limit what it can do, but do not make it one.",
    g6t: "Everything is verifiable",
    contract: "Contract",
    createdN: (n: number) => ` ${n} payments created on ${netHuman}.`,
    code: "The contract code, tests and specification are public on",
    techH: "Technical details",
    tech: (fee: string) =>
      `Aiken contract (Plutus V3) · configuration through Settings from IOG's contracts-library · ${fee} fee on creation, capped at 1 % by the contract · 3 ADA deposit returned on close · emergency pause that never holds salaries.`,
    minFee: "min. 1 ADA",
    faqH: "Frequently asked questions",
    q1: "What happens if the employer cancels?",
    a1: "Cancelling pays the worker everything accrued so far, in the same transaction, and returns to the employer what was left plus the deposit. The employer cannot backdate a cancellation to pay less.",
    q2: "Can the same amount be claimed twice?",
    a2: "No. The contract records how much was withdrawn, requires that number to only go up, and lets each transaction touch a single payment.",
    q3: "What happens if the protocol is paused?",
    a3: "No new payments can be opened. Existing ones keep running: the worker claims what they earned and the employer can cancel. Not even the admin can freeze salaries already earned.",
    q4: "How much does it cost?",
    a4: (fee: string, small: string) =>
      `A one-off fee when the payment is opened (${fee}, capped by the contract) plus the network cost of each transaction. ${small} Claiming pays no fee. The employer leaves a small deposit (3 ADA) that comes back when the payment closes.`,
    feeSmall: (pct20: string, pct100: string, from: string) =>
      `The fee is never below 1 ADA, so it weighs more on small payments: on a 20 ADA payment it is 1 ADA (${pct20} of it), on 100 ADA it is ${pct100}, and only from ${from} ADA up is the nominal rate charged.`,
    q5: "Do I need an account?",
    a5: sim
      ? "There is no username or password: your wallet is your identity. The simulated demo has test wallets for employer, worker and admin."
      : "There is no username or password: your wallet is your identity (Lace or Eternl, on Preprod). If you have none, try the demo.",
    q6: "Is this already running on Cardano?",
    a6: sim
      ? demoOnDemand
        ? "Yes, on Cardano Preprod. This page is the simulated demo (no blockchain); the real app is at the same address without “?demo”."
        : "The contract is ready and tested; meanwhile the app runs as a demo simulated in your browser, with the same rules."
      : `Yes: this page reads the real payments on ${netHuman} right now. Every number above comes from the chain, not from a database.`,
    endH: "Try it now",
    endP: hasReal
      ? "With a Preprod wallet you open real payments on the test network. Without one, the simulated demo shows the whole journey: employer, worker and admin."
      : "The simulated demo shows the whole journey: employer, worker and admin.",
    getLace: "Get Lace",
    getEternl: "Get Eternl",
    foot: "Caudal · Cardano DevX Hackathon",
    langLabel: "Language",
  };

  return lang === "en" ? en : es;
}

export type Texts = ReturnType<typeof landingCopy>;
