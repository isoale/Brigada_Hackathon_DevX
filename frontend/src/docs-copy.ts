/**
 * Textos de la guía pública (`/docs` y `/en/docs`). Está pensada para
 * usuarios, no para desarrolladores: explica qué hace la app, cómo usarla y
 * qué hacer cuando algo no sale. Los detalles técnicos viven en `docs/` y
 * `spec/`.
 *
 * Igual que `landing-copy.ts`, este módulo es puro: no toca `window` ni importa
 * la app, así Astro lo renderiza en el servidor.
 */
import type { Lang } from "./landing-copy";

export type DocLinkKey =
  | "app"
  | "demo"
  | "passport"
  | "join"
  | "repo"
  | "faq"
  | "security"
  | "guide"
  | "landing";

export type DocBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "steps"; items: Array<{ title: string; body: string }> }
  | { kind: "cards"; items: Array<{ title: string; body: string }> }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "faq"; items: Array<{ question: string; answer: string }> }
  | { kind: "note"; tone: "info" | "warn"; title?: string; text: string }
  | { kind: "links"; items: Array<{ label: string; body: string; hrefKey: DocLinkKey }> };

export interface DocSection {
  id: string;
  title: string;
  blocks: DocBlock[];
}

export interface DocsCopy {
  meta: { title: string; description: string };
  header: {
    eyebrow: string;
    title: string;
    body: string;
    badge: string;
    updated: string;
  };
  toc: { label: string; mobile: string };
  nav: { docs: string; back: string; app: string; language: string };
  sections: DocSection[];
  footer: { note: string; back: string };
}

const en: DocsCopy = {
  meta: {
    title: "Caudal · user guide",
    description:
      "How to use Caudal without technical knowledge: enter with your wallet, open payments, run payroll, collect, generate an income passport and solve common problems.",
  },
  header: {
    eyebrow: "User guide",
    title: "Everything you need to use Caudal",
    body: "Caudal turns a salary into a payment that flows second by second. This guide explains, without jargon, how to sign in, pay, collect and fix the most common problems.",
    badge: "Test network · no real money",
    updated: "Updated December 2026",
  },
  toc: { label: "On this page", mobile: "Open the index" },
  nav: {
    docs: "Guide",
    back: "Back to the landing page",
    app: "Open the app",
    language: "Language",
  },
  sections: [
    {
      id: "what",
      title: "What Caudal is",
      blocks: [
        {
          kind: "p",
          text: "The employer deposits the salary once into a Cardano contract. From that moment the money unlocks on its own, second by second, in favour of the worker. The worker signs in with their wallet, sees how much they have earned and collects whenever they want. If the employer cancels, the worker receives what was worked and the rest goes back.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "For the employer",
              body: "Opens payments, loads the payroll, invites the team and can cancel or pause a payment.",
            },
            {
              title: "For the worker",
              body: "Watches the balance grow live, collects whenever they want and can generate proof of income.",
            },
            {
              title: "For the administrator",
              body: "Oversees the protocol: can pause new payments or change the fee, always with advance notice.",
            },
          ],
        },
        {
          kind: "note",
          tone: "warn",
          title: "Test environment",
          text: "Caudal runs on Cardano Preprod, a public test network. The ADA used there (tADA) has no value. Never use a mainnet seed phrase or a wallet with real funds.",
        },
        {
          kind: "list",
          items: [
            "Caudal does not hold your money: it stays in the contract and only moves with the signatures the contract accepts.",
            "The app never asks for your seed phrase. Every operation is signed in your wallet.",
            "Caudal does not offer payroll privacy: amounts, dates and addresses are public on the chain.",
          ],
        },
      ],
    },
    {
      id: "start",
      title: "How to get in",
      blocks: [
        {
          kind: "p",
          text: "There are two ways to try Caudal. The real app uses your Cardano wallet on Preprod and publishes transactions. The simulated demo needs no installation: it runs in your browser with test wallets and publishes nothing.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Real app",
              body: "With Lace or Eternl on Preprod and test ADA. Payments are real transactions on the test network.",
            },
            {
              title: "Simulated demo",
              body: "No wallet, no installation and no real money. The contract logic runs locally in your browser.",
            },
          ],
        },
        {
          kind: "steps",
          items: [
            {
              title: "Install a wallet",
              body: "Install Lace or Eternl as a browser extension in Chrome, Brave or Edge. The Eternl website opened in a tab does not connect to other apps.",
            },
            {
              title: "Switch it to Preprod",
              body: "In the wallet settings choose the Preprod network. The app rejects a wallet that is on mainnet.",
            },
            {
              title: "Request test ADA",
              body: "Copy your address from “Receive” and request tADA from the Cardano faucet. It usually arrives in a few minutes.",
            },
            {
              title: "Connect",
              body: "Open the app, choose your wallet and confirm the connection in the wallet window. The account is selected there too.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "There is no username or password: your wallet is your identity.",
            "The first time you enter with a non-admin wallet you choose “To pay” or “To collect”. The app then shows only that panel; you can change it with “Change use”.",
            "If your wallet is in the administrator list, you enter directly as admin.",
          ],
        },
        {
          kind: "note",
          tone: "info",
          title: "Just want to look around?",
          text: "Open the simulated demo. It includes employer, worker and admin demo wallets, and a guided tour that takes you from opening a payment to collecting it.",
        },
      ],
    },
    {
      id: "inside",
      title: "Inside the app",
      blocks: [
        {
          kind: "p",
          text: "The sidebar changes with your role. These are the screens you will see.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Overview",
              body: "Balance, active payments and shortcuts. In the demo, the guided tour tells you the next step.",
            },
            {
              title: "Payments",
              body: "Ongoing and finished payments, with balance, dates and transactions.",
            },
            {
              title: "Payroll",
              body: "Employers only: import the team, edit it, mark attendance and pay the period.",
            },
            {
              title: "Workers or Identity",
              body: "The employer's address book, or the worker's wallet certification.",
            },
            {
              title: "History",
              body: "Movements read from the chain; you can filter them and open each transaction in the explorer.",
            },
            {
              title: "Help",
              body: "Protocol status, costs, this guide and a technical log to report a problem.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "In the demo, the sidebar switches between the employer, worker and admin demo wallets.",
            "«Reset demo» erases the simulated payments from this browser.",
            "The light/dark theme and the language switch are at the top.",
          ],
        },
      ],
    },
    {
      id: "employer",
      title: "If you pay salaries (employer)",
      blocks: [
        {
          kind: "p",
          text: "As an employer you open a payment for each worker. The amount leaves your wallet once and stays locked in the contract; the worker collects what has accrued whenever they want.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Enter as employer",
              body: "Connect your wallet and choose “To pay” the first time.",
            },
            {
              title: "Create the payment",
              body: "Pick a worker from your address book or paste their addr_test1… address. Set the amount (minimum 10 ADA) and the duration, from 10 minutes to 30 days or a custom end date.",
            },
            {
              title: "Review and sign",
              body: "Before signing you see the network, the full recipient address, the amount, the dates, the fee, the refundable deposit and the network cost. If the network cost cannot be read, the app does not let you sign.",
            },
            {
              title: "Follow the payment",
              body: "The card shows the balance growing in real time. It appears in “Ongoing payments” as soon as the chain confirms it.",
            },
          ],
        },
        {
          kind: "cards",
          items: [
            {
              title: "Payroll",
              body: "Import an Excel or CSV file, or paste cells from Excel or Google Sheets. Set each person's category, days per week and daily rate, mark the week's attendance and pay the whole period.",
            },
            {
              title: "Invite workers",
              body: "Send the general link or one link per person. The worker connects their wallet and signs a free message; you paste the code they send you and the app verifies it before saving the address.",
            },
            {
              title: "Cancel a payment",
              body: "The worker receives everything accrued in the same transaction, and the rest plus the deposit comes back to you. It cannot be undone.",
            },
            {
              title: "Pause and resume",
              body: "Pausing freezes the clock of that payment. The worker keeps what they earned and can collect it; when you resume, the end moves later by the paused time.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "You cannot open a payment to the same wallet you are paying from.",
            "The contract opens one payment per transaction, so payroll asks for one signature per employee. That is normal, not an error.",
            "Optional details such as concept, company or start date stay in your browser, not on the chain.",
            "You can pay with ADA or with one native token per payment. The deposit and the network cost are always paid in ADA.",
          ],
        },
      ],
    },
    {
      id: "worker",
      title: "If you collect your salary (worker)",
      blocks: [
        {
          kind: "p",
          text: "As a worker you sign in with the wallet the employer used. The app shows the accrued balance, what you already collected and what is left until the payment ends.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Enter as worker",
              body: "Connect your wallet and choose “To collect” the first time.",
            },
            {
              title: "Watch the balance",
              body: "The amount grows every second. You do not need to keep the page open for it to keep flowing.",
            },
            {
              title: "Collect",
              body: "Review the available amount and the network cost, then sign. The payment keeps running with the rest.",
            },
            {
              title: "Collect the final amount",
              body: "When the payment ends, the last claim closes it and the deposit returns to the employer.",
            },
          ],
        },
        {
          kind: "cards",
          items: [
            {
              title: "Certify your wallet",
              body: "Sign a message to prove that the address is yours. It costs nothing, publishes nothing and lets the employer verify the address before paying.",
            },
            {
              title: "Income passport",
              body: "Sign and download a record of what you earned with Caudal. Anyone can verify it on the verification page: the app checks the signature and recomputes every figure from the chain.",
            },
            {
              title: "Private mode",
              body: "The passport can include totals only, without the detail of each payment or the employers' addresses.",
            },
            {
              title: "PDF receipt",
              body: "You can also download a PDF receipt with the same figures to share with a landlord, a bank or a client.",
            },
          ],
        },
        {
          kind: "note",
          tone: "info",
          title: "Collection costs",
          text: "Collecting pays no protocol fee, only the network cost charged by Cardano. Keep a few ADA in your wallet so you can collect.",
        },
      ],
    },
    {
      id: "admin",
      title: "If you administer the protocol (admin)",
      blocks: [
        {
          kind: "p",
          text: "Only the wallet configured as administrator sees this role. If your wallet is not on that list, the admin panel does not appear.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Pause new payments",
              body: "A pause stops new payments from being opened. Payments already running continue, and collecting and cancelling always work.",
            },
            {
              title: "Change the fee",
              body: "The administrator can change the creation fee up to the cap fixed in the contract (1 %). It never changes the fee of a payment that already exists.",
            },
            {
              title: "Advance notice",
              body: "Every change is announced on-chain first and can only be applied after the time-lock (24 hours on public networks).",
            },
          ],
        },
        {
          kind: "note",
          tone: "warn",
          title: "One key, with limits",
          text: "The administrator is a single key, not a multisig. It cannot move, freeze or hold the funds of any payment, and it cannot stop a worker from collecting or an employer from cancelling. The details are in the security document.",
        },
      ],
    },
    {
      id: "costs",
      title: "How much it costs",
      blocks: [
        {
          kind: "p",
          text: "There are three separate concepts. The app always shows them before you sign.",
        },
        {
          kind: "table",
          head: ["Concept", "Who charges it", "How much"],
          rows: [
            [
              "Creation fee",
              "The protocol",
              "0.3 % of the amount, with a minimum of 1 ADA on ADA payments. The nominal rate is capped at 1 % by the contract.",
            ],
            [
              "Deposit",
              "The payment itself",
              "3 ADA per payment. It returns to the employer when the payment closes.",
            ],
            [
              "Network cost",
              "Cardano",
              "Varies with each transaction. It is paid in ADA and shown before signing.",
            ],
          ],
        },
        {
          kind: "p",
          text: "The 1 ADA minimum weighs more on small payments. These examples show the effective cost of the creation fee:",
        },
        {
          kind: "table",
          head: ["Payment", "Creation fee", "Effective share"],
          rows: [
            ["20 ADA", "1 ADA", "5 %"],
            ["100 ADA", "1 ADA", "1 %"],
            ["334 ADA", "≈ 1 ADA", "≈ 0.3 %"],
            ["1,000 ADA", "3 ADA", "0.3 %"],
          ],
        },
        {
          kind: "list",
          items: [
            "Collecting pays no protocol fee, only the network cost.",
            "Cancelling returns the deposit to the employer.",
            "The fee and the deposit are fixed when the payment is created; later changes to the protocol do not alter them.",
          ],
        },
      ],
    },
    {
      id: "privacy",
      title: "Privacy and security",
      blocks: [
        {
          kind: "p",
          text: "Cardano is a public chain. Caudal organises what each role sees, but it does not hide what is on the chain.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Public on the chain",
              body: "Amounts, dates, addresses and transactions can be seen by anyone in a block explorer.",
            },
            {
              title: "Only in your browser",
              body: "Names, payroll, attendance, contacts and wallet proofs stay in your browser's storage. They are not published or sent to a server.",
            },
            {
              title: "Your keys stay in your wallet",
              body: "The app never sees your seed phrase. Each operation is reviewed and signed in your wallet.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "You can export or delete the payroll from the payroll screen at any time.",
            "Do not use the app on a shared computer if you keep a payroll there: clearing the browser data deletes it.",
            "Caudal is not a confidential payroll. If you need privacy, do not use a public chain for the amounts.",
          ],
        },
      ],
    },
    {
      id: "problems",
      title: "Common problems",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "My wallet does not appear.",
              answer:
                "Check that the extension is installed and enabled in Chrome, Brave or Edge, then reload the page. If you use Eternl, it must be the extension, not the website opened in a tab.",
            },
            {
              question: "The app says my wallet is on the wrong network.",
              answer:
                "Switch the wallet to Preprod. Caudal rejects mainnet wallets on purpose so that nobody confuses test money with real money.",
            },
            {
              question: "I have no tADA.",
              answer:
                "Request it from the Cardano Preprod faucet using your wallet address. The worker also needs a few ADA to pay the network cost when collecting.",
            },
            {
              question: "I cannot sign because the network cost could not be read.",
              answer:
                "The app blocks signing when it cannot show the real network cost. Check your connection, go back and build the operation again.",
            },
            {
              question: "I collected and the payment is still running.",
              answer:
                "That is normal. Collecting withdraws what is available and the payment continues with the rest until its end date.",
            },
            {
              question: "I cancelled and the worker received a little more.",
              answer:
                "Cancelling pays what was accrued until the network confirms the transaction, which usually takes a couple of minutes. The employer cannot backdate a cancellation to pay less.",
            },
            {
              question: "Can the employer keep money I already earned?",
              answer:
                "No. Collecting and cancelling do not depend on the protocol pause, and the administrator cannot freeze accrued salaries.",
            },
            {
              question: "Do I need an account?",
              answer:
                "No. There is no sign-up, username or password: your wallet is your account.",
            },
            {
              question: "Is it private?",
              answer:
                "No. Amounts, dates and addresses are public on Cardano. Names and payroll data stay in your browser, but they do not hide the on-chain relationship.",
            },
            {
              question: "Can I pay several people at once?",
              answer:
                "From Payroll you prepare the whole team, but the contract opens one payment per transaction, so your wallet asks for one signature per employee.",
            },
            {
              question: "Can I pay with a token instead of ADA?",
              answer:
                "Yes, one native token per payment. The deposit and the network cost are always paid in ADA.",
            },
            {
              question: "Is Caudal audited?",
              answer:
                "It has internal security reviews and a large test suite, but no formal external audit yet. It runs on a test network and is not ready for real funds.",
            },
          ],
        },
      ],
    },
    {
      id: "glossary",
      title: "Words you will see",
      blocks: [
        {
          kind: "table",
          head: ["Word", "What it means"],
          rows: [
            ["Payment or stream", "The salary that flows from the employer to the worker second by second."],
            ["Wallet", "The browser extension that holds your keys and signs operations. Lace and Eternl are examples."],
            ["ADA / tADA", "Cardano's currency. tADA is the test version and has no value."],
            ["Contract", "The program on Cardano that holds the money and enforces the rules."],
            ["Accrued", "What has already been earned up to this moment and can be collected."],
            ["Collect", "Withdraw the accrued amount. The payment keeps running with the rest."],
            ["Cancel", "Close the payment early. The worker receives what was earned and the rest returns to the employer."],
            ["Fee", "The protocol's commission when opening a payment."],
            ["Deposit", "3 ADA left with each payment. It returns to the employer when the payment closes."],
            ["Preprod", "Cardano's public test network. It uses tADA and is not real money."],
            ["Faucet", "A free service that sends test ADA to your wallet."],
            ["Income passport", "A signed record of your Caudal earnings that anyone can verify against the chain."],
          ],
        },
      ],
    },
    {
      id: "more",
      title: "More information",
      blocks: [
        {
          kind: "links",
          items: [
            {
              label: "Open the app",
              body: "Connect your wallet on Preprod and use the real app.",
              hrefKey: "app",
            },
            {
              label: "Try the demo",
              body: "The whole journey with demo wallets, no installation and no blockchain.",
              hrefKey: "demo",
            },
            {
              label: "Verify a passport",
              body: "Paste a signed income passport and check it against Cardano.",
              hrefKey: "passport",
            },
            {
              label: "Join a payroll",
              body: "Connect your wallet and certify your address for an employer.",
              hrefKey: "join",
            },
            {
              label: "Frequently asked questions",
              body: "Short answers about cancellation, fees, privacy and the test network.",
              hrefKey: "faq",
            },
            {
              label: "Security",
              body: "What the contract guarantees, what the admin key can do and what the limits are.",
              hrefKey: "security",
            },
            {
              label: "Project repository",
              body: "Code, specification, tests and deployment data.",
              hrefKey: "repo",
            },
            {
              label: "Technical guide",
              body: "Local setup, CLI, environment variables and how to reproduce the tests.",
              hrefKey: "guide",
            },
          ],
        },
      ],
    },
  ],
  footer: {
    note: "Caudal · Cardano DevX Hackathon · test network, no real money.",
    back: "Back to the landing page",
  },
};

const es: DocsCopy = {
  meta: {
    title: "Caudal · guía de uso",
    description:
      "Cómo usar Caudal sin conocimientos técnicos: entrar con la wallet, abrir pagos, pagar la nómina, cobrar, generar un pasaporte de ingresos y resolver problemas comunes.",
  },
  header: {
    eyebrow: "Guía de uso",
    title: "Todo lo que necesitás para usar Caudal",
    body: "Caudal convierte un sueldo en un pago que fluye segundo a segundo. Esta guía explica, sin tecnicismos, cómo entrar, pagar, cobrar y resolver los problemas más comunes.",
    badge: "Red de prueba · sin dinero real",
    updated: "Actualizada en diciembre de 2026",
  },
  toc: { label: "En esta página", mobile: "Abrir el índice" },
  nav: {
    docs: "Guía",
    back: "Volver a la portada",
    app: "Abrir la app",
    language: "Idioma",
  },
  sections: [
    {
      id: "que-es",
      title: "Qué es Caudal",
      blocks: [
        {
          kind: "p",
          text: "La empresa deposita el sueldo una sola vez en un contrato de Cardano. Desde ese momento, el dinero se libera solo, segundo a segundo, a favor del trabajador. El trabajador entra con su wallet, ve cuánto ganó y cobra cuando quiere. Si la empresa cancela, el trabajador recibe lo trabajado y el resto vuelve.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Para la empresa",
              body: "Abre pagos, carga la nómina, invita al equipo y puede cancelar o pausar un pago.",
            },
            {
              title: "Para el trabajador",
              body: "Ve el saldo crecer en vivo, cobra cuando quiere y puede generar una constancia de ingresos.",
            },
            {
              title: "Para el administrador",
              body: "Supervisa el protocolo: puede pausar pagos nuevos o cambiar la comisión, siempre con aviso previo.",
            },
          ],
        },
        {
          kind: "note",
          tone: "warn",
          title: "Entorno de prueba",
          text: "Caudal funciona en Cardano Preprod, una red de prueba pública. El ADA que se usa ahí (tADA) no tiene valor. No uses frases semilla de mainnet ni wallets con fondos reales.",
        },
        {
          kind: "list",
          items: [
            "Caudal no guarda tu dinero: queda en el contrato y solo se mueve con las firmas que el contrato acepta.",
            "La app nunca pide la frase semilla. Cada operación se firma en tu wallet.",
            "Caudal no ofrece privacidad de nómina: los montos, las fechas y las direcciones son públicos en la cadena.",
          ],
        },
      ],
    },
    {
      id: "empezar",
      title: "Cómo entrar",
      blocks: [
        {
          kind: "p",
          text: "Hay dos formas de probar Caudal. La app real usa tu wallet de Cardano en Preprod y publica transacciones. La demo simulada no necesita instalar nada: corre en tu navegador con billeteras de prueba y no publica nada.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "App real",
              body: "Con Lace o Eternl en Preprod y tADA de prueba. Los pagos son transacciones reales en la red de prueba.",
            },
            {
              title: "Demo simulada",
              body: "Sin wallet, sin instalación y sin dinero real. La lógica del contrato corre en tu navegador.",
            },
          ],
        },
        {
          kind: "steps",
          items: [
            {
              title: "Instalá una wallet",
              body: "Instalá Lace o Eternl como extensión en Chrome, Brave o Edge. La web de Eternl abierta en una pestaña no se conecta con otras apps.",
            },
            {
              title: "Pasala a Preprod",
              body: "En la configuración de la wallet elegí la red Preprod. La app rechaza una wallet que esté en mainnet.",
            },
            {
              title: "Pedí tADA",
              body: "Copiá tu dirección desde «Recibir» y pedí tADA en el faucet de Cardano. Suele llegar en unos minutos.",
            },
            {
              title: "Conectá",
              body: "Abrí la app, elegí tu wallet y confirmá la conexión en la ventana de la wallet. Ahí también se elige la cuenta.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "No hay usuario ni contraseña: tu wallet es tu identidad.",
            "La primera vez que entrás con una wallet que no es admin elegís «Para pagar» o «Para cobrar». Después la app muestra solo ese panel; podés cambiarlo con «Cambiar uso».",
            "Si tu wallet está en la lista de administradores, entrás directo como admin.",
          ],
        },
        {
          kind: "note",
          tone: "info",
          title: "¿Solo querés mirar?",
          text: "Abrí la demo simulada. Incluye billeteras de prueba para empresa, trabajador y admin, y un recorrido guiado que va desde abrir un pago hasta cobrarlo.",
        },
      ],
    },
    {
      id: "la-app",
      title: "Dentro de la app",
      blocks: [
        {
          kind: "p",
          text: "La barra lateral cambia según tu rol. Estas son las pantallas que vas a ver.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Resumen",
              body: "Saldo, pagos activos y accesos rápidos. En la demo, el recorrido guiado te indica el próximo paso.",
            },
            {
              title: "Pagos",
              body: "Los pagos en curso y los terminados, con saldo, fechas y transacciones.",
            },
            {
              title: "Nómina",
              body: "Solo para empresas: importar el equipo, editarlo, marcar asistencia y pagar el período.",
            },
            {
              title: "Trabajadores o Identidad",
              body: "La agenda de direcciones de la empresa, o la certificación de la wallet del trabajador.",
            },
            {
              title: "Historial",
              body: "Los movimientos leídos de la cadena; podés filtrarlos y abrir cada transacción en el explorador.",
            },
            {
              title: "Ayuda",
              body: "Estado del protocolo, costos, esta guía y un registro técnico para reportar un problema.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "En la demo, la barra lateral cambia entre las billeteras de empresa, trabajador y admin.",
            "«Reiniciar demo» borra los pagos simulados de este navegador.",
            "El tema claro/oscuro y el cambio de idioma están arriba.",
          ],
        },
      ],
    },
    {
      id: "empresa",
      title: "Si pagás sueldos (empresa)",
      blocks: [
        {
          kind: "p",
          text: "Como empresa abrís un pago por cada trabajador. El monto sale una vez de tu wallet y queda bloqueado en el contrato; el trabajador cobra lo que se va devengando cuando quiere.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Entrá como empresa",
              body: "Conectá tu wallet y elegí «Para pagar» la primera vez.",
            },
            {
              title: "Creá el pago",
              body: "Elegí un trabajador de tu agenda o pegá su dirección addr_test1…. Definí el monto (mínimo 10 ADA) y la duración, desde 10 minutos hasta 30 días o una fecha de fin personalizada.",
            },
            {
              title: "Revisá y firmá",
              body: "Antes de firmar ves la red, la dirección completa del destinatario, el monto, las fechas, la comisión, el depósito reembolsable y el costo de red. Si el costo de red no se puede leer, la app no te deja firmar.",
            },
            {
              title: "Seguí el pago",
              body: "La tarjeta muestra el saldo subiendo en tiempo real. El pago aparece en «Pagos en curso» apenas la cadena lo confirma.",
            },
          ],
        },
        {
          kind: "cards",
          items: [
            {
              title: "Nómina",
              body: "Importá un Excel o CSV, o pegá celdas desde Excel o Google Sheets. Cargá la categoría, los días por semana y el valor por día de cada persona, marcá la asistencia de la semana y pagá el período entero.",
            },
            {
              title: "Invitar trabajadores",
              body: "Mandá el link general o uno por persona. El trabajador conecta su wallet y firma un mensaje gratis; vos pegás el código que te devuelve y la app lo verifica antes de guardar la dirección.",
            },
            {
              title: "Cancelar un pago",
              body: "El trabajador recibe todo lo devengado en la misma transacción, y el resto más el depósito vuelven a vos. No se puede deshacer.",
            },
            {
              title: "Pausar y reanudar",
              body: "Pausar congela el reloj de ese pago. El trabajador conserva lo ganado y puede cobrarlo; al reanudar, el final se corre por el tiempo pausado.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "No podés abrir un pago a la misma wallet desde la que pagás.",
            "El contrato abre un pago por transacción, así que la nómina pide una firma por empleado. Es normal, no es un error.",
            "Los datos opcionales como concepto, empresa o fecha de inicio quedan en tu navegador, no en la cadena.",
            "Podés pagar en ADA o con un token nativo por pago. El depósito y el costo de red siempre se pagan en ADA.",
          ],
        },
      ],
    },
    {
      id: "trabajador",
      title: "Si cobrás tu sueldo (trabajador)",
      blocks: [
        {
          kind: "p",
          text: "Como trabajador entrás con la wallet que usó la empresa. La app muestra el saldo devengado, lo que ya cobraste y lo que falta hasta que el pago termine.",
        },
        {
          kind: "steps",
          items: [
            {
              title: "Entrá como trabajador",
              body: "Conectá tu wallet y elegí «Para cobrar» la primera vez.",
            },
            {
              title: "Mirá el saldo",
              body: "El monto sube cada segundo. No hace falta dejar la página abierta para que siga fluyendo.",
            },
            {
              title: "Cobrá",
              body: "Revisá el monto disponible y el costo de red, y firmá. El pago sigue con el resto.",
            },
            {
              title: "Cobrá el último monto",
              body: "Cuando el pago termina, el último cobro lo cierra y el depósito vuelve a la empresa.",
            },
          ],
        },
        {
          kind: "cards",
          items: [
            {
              title: "Certificá tu wallet",
              body: "Firmá un mensaje para probar que la dirección es tuya. No cuesta nada, no publica nada y le permite a la empresa verificar la dirección antes de pagar.",
            },
            {
              title: "Pasaporte de ingresos",
              body: "Firmá y descargá una constancia de lo que ganaste con Caudal. Cualquiera puede verificarla en la página de verificación: la app comprueba la firma y recalcula cada cifra desde la cadena.",
            },
            {
              title: "Modo privado",
              body: "El pasaporte puede incluir solo los totales, sin el detalle de cada pago ni las direcciones de las empresas.",
            },
            {
              title: "Recibo PDF",
              body: "También podés descargar un recibo en PDF con las mismas cifras para compartir con un propietario, un banco o un cliente.",
            },
          ],
        },
        {
          kind: "note",
          tone: "info",
          title: "Cuánto cuesta cobrar",
          text: "Cobrar no paga comisión del protocolo, solo el costo de red que cobra Cardano. Dejá unos ADA en tu wallet para poder cobrar.",
        },
      ],
    },
    {
      id: "admin",
      title: "Si administrás el protocolo (admin)",
      blocks: [
        {
          kind: "p",
          text: "Solo la wallet configurada como administradora ve este rol. Si tu wallet no está en esa lista, el panel de admin no aparece.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Pausar pagos nuevos",
              body: "La pausa frena la apertura de pagos nuevos. Los que ya están en curso siguen, y cobrar y cancelar funcionan siempre.",
            },
            {
              title: "Cambiar la comisión",
              body: "El administrador puede cambiar la comisión de creación hasta el tope fijado en el contrato (1 %). Nunca cambia la comisión de un pago que ya existe.",
            },
            {
              title: "Aviso previo",
              body: "Todo cambio se anuncia primero en la cadena y recién se puede aplicar después del time-lock (24 horas en redes públicas).",
            },
          ],
        },
        {
          kind: "note",
          tone: "warn",
          title: "Una sola clave, con límites",
          text: "El administrador es una sola clave, no una multifirma. No puede mover, congelar ni retener los fondos de ningún pago, y no puede impedir que el trabajador cobre ni que la empresa cancele. El detalle está en el documento de seguridad.",
        },
      ],
    },
    {
      id: "costos",
      title: "Cuánto cuesta",
      blocks: [
        {
          kind: "p",
          text: "Hay tres conceptos distintos. La app siempre los muestra antes de firmar.",
        },
        {
          kind: "table",
          head: ["Concepto", "Quién lo cobra", "Cuánto"],
          rows: [
            [
              "Comisión de creación",
              "El protocolo",
              "0,3 % del monto, con un mínimo de 1 ADA en pagos en ADA. La tasa nominal tiene un tope del 1 % en el contrato.",
            ],
            [
              "Depósito",
              "El pago",
              "3 ADA por pago. Vuelve a la empresa cuando el pago se cierra.",
            ],
            [
              "Costo de red",
              "Cardano",
              "Varía en cada transacción. Se paga en ADA y se muestra antes de firmar.",
            ],
          ],
        },
        {
          kind: "p",
          text: "El mínimo de 1 ADA pesa más en pagos chicos. Estos ejemplos muestran el costo efectivo de la comisión de creación:",
        },
        {
          kind: "table",
          head: ["Pago", "Comisión de creación", "Porcentaje efectivo"],
          rows: [
            ["20 ADA", "1 ADA", "5 %"],
            ["100 ADA", "1 ADA", "1 %"],
            ["334 ADA", "≈ 1 ADA", "≈ 0,3 %"],
            ["1.000 ADA", "3 ADA", "0,3 %"],
          ],
        },
        {
          kind: "list",
          items: [
            "Cobrar no paga comisión del protocolo, solo el costo de red.",
            "Cancelar devuelve el depósito a la empresa.",
            "La comisión y el depósito quedan fijados al crear el pago; los cambios posteriores del protocolo no los modifican.",
          ],
        },
      ],
    },
    {
      id: "privacidad",
      title: "Privacidad y seguridad",
      blocks: [
        {
          kind: "p",
          text: "Cardano es una cadena pública. Caudal ordena lo que ve cada rol, pero no oculta lo que está en la cadena.",
        },
        {
          kind: "cards",
          items: [
            {
              title: "Público en la cadena",
              body: "Los montos, las fechas, las direcciones y las transacciones los puede ver cualquiera en un explorador.",
            },
            {
              title: "Solo en tu navegador",
              body: "Los nombres, la nómina, la asistencia, los contactos y las pruebas de wallet quedan en el almacenamiento de tu navegador. No se publican ni se envían a un servidor.",
            },
            {
              title: "Tus llaves quedan en tu wallet",
              body: "La app nunca ve tu frase semilla. Cada operación se revisa y se firma en tu wallet.",
            },
          ],
        },
        {
          kind: "list",
          items: [
            "Podés exportar o borrar la nómina desde la pantalla de Nómina cuando quieras.",
            "No uses la app en una computadora compartida si guardás una nómina: al borrar los datos del navegador se pierde.",
            "Caudal no es una nómina confidencial. Si necesitás privacidad, no uses una cadena pública para los montos.",
          ],
        },
      ],
    },
    {
      id: "problemas",
      title: "Problemas frecuentes",
      blocks: [
        {
          kind: "faq",
          items: [
            {
              question: "No aparece mi wallet.",
              answer:
                "Fijate que la extensión esté instalada y habilitada en Chrome, Brave o Edge, y recargá la página. Si usás Eternl, tiene que ser la extensión, no la web abierta en una pestaña.",
            },
            {
              question: "La app dice que mi wallet está en la red equivocada.",
              answer:
                "Cambiá la wallet a Preprod. Caudal rechaza las wallets de mainnet a propósito para que nadie confunda dinero de prueba con dinero real.",
            },
            {
              question: "No tengo tADA.",
              answer:
                "Pedila en el faucet de Cardano Preprod con la dirección de tu wallet. El trabajador también necesita unos ADA para pagar el costo de red al cobrar.",
            },
            {
              question: "No me deja firmar porque no pudo leer el costo de red.",
              answer:
                "La app bloquea la firma cuando no puede mostrar el costo real de red. Revisá la conexión, volvé atrás y armá la operación de nuevo.",
            },
            {
              question: "Cobré y el pago sigue.",
              answer:
                "Es normal. Cobrar retira lo disponible y el pago sigue con el resto hasta su fecha de fin.",
            },
            {
              question: "Cancelé y el trabajador recibió un poco más.",
              answer:
                "La cancelación paga lo devengado hasta que la red confirma la transacción, que suele tardar un par de minutos. La empresa no puede fechar la cancelación hacia atrás para pagar menos.",
            },
            {
              question: "¿La empresa puede quedarse con lo que ya gané?",
              answer:
                "No. Cobrar y cancelar no dependen de la pausa del protocolo, y el administrador no puede congelar sueldos devengados.",
            },
            {
              question: "¿Necesito una cuenta?",
              answer:
                "No. No hay registro, usuario ni contraseña: tu wallet es tu cuenta.",
            },
            {
              question: "¿Es privado?",
              answer:
                "No. Los montos, las fechas y las direcciones son públicos en Cardano. Los nombres y la nómina quedan en tu navegador, pero no ocultan la relación on-chain.",
            },
            {
              question: "¿Puedo pagar a varias personas a la vez?",
              answer:
                "Desde Nómina preparás todo el equipo, pero el contrato abre un pago por transacción, así que tu wallet pide una firma por empleado.",
            },
            {
              question: "¿Puedo pagar con un token en vez de ADA?",
              answer:
                "Sí, un token nativo por pago. El depósito y el costo de red siempre se pagan en ADA.",
            },
            {
              question: "¿Caudal está auditado?",
              answer:
                "Tiene revisiones internas de seguridad y una batería grande de pruebas, pero todavía no tiene una auditoría formal externa. Corre en una red de prueba y no está listo para fondos reales.",
            },
          ],
        },
      ],
    },
    {
      id: "glosario",
      title: "Palabras que vas a ver",
      blocks: [
        {
          kind: "table",
          head: ["Palabra", "Qué significa"],
          rows: [
            ["Pago o stream", "El sueldo que fluye de la empresa al trabajador segundo a segundo."],
            ["Wallet", "La extensión del navegador que guarda tus llaves y firma las operaciones. Lace y Eternl son ejemplos."],
            ["ADA / tADA", "La moneda de Cardano. tADA es la versión de prueba y no tiene valor."],
            ["Contrato", "El programa en Cardano que guarda el dinero y hace cumplir las reglas."],
            ["Devengado", "Lo que ya se ganó hasta este momento y se puede cobrar."],
            ["Cobrar", "Retirar lo devengado. El pago sigue con el resto."],
            ["Cancelar", "Cerrar el pago antes de tiempo. El trabajador recibe lo ganado y el resto vuelve a la empresa."],
            ["Comisión", "El porcentaje que cobra el protocolo al abrir un pago."],
            ["Depósito", "Los 3 ADA que quedan con cada pago. Vuelven a la empresa cuando el pago se cierra."],
            ["Preprod", "La red de prueba pública de Cardano. Usa tADA y no es dinero real."],
            ["Faucet", "Un servicio gratuito que envía tADA de prueba a tu wallet."],
            ["Pasaporte de ingresos", "Una constancia firmada de lo que ganaste con Caudal que cualquiera puede verificar contra la cadena."],
          ],
        },
      ],
    },
    {
      id: "mas",
      title: "Más información",
      blocks: [
        {
          kind: "links",
          items: [
            {
              label: "Abrir la app",
              body: "Conectá tu wallet en Preprod y usá la app real.",
              hrefKey: "app",
            },
            {
              label: "Probar la demo",
              body: "Todo el recorrido con billeteras de prueba, sin instalar nada y sin blockchain.",
              hrefKey: "demo",
            },
            {
              label: "Verificar un pasaporte",
              body: "Pegá un pasaporte de ingresos firmado y comprobalo contra Cardano.",
              hrefKey: "passport",
            },
            {
              label: "Unirme a una nómina",
              body: "Conectá tu wallet y certificá tu dirección para una empresa.",
              hrefKey: "join",
            },
            {
              label: "Preguntas frecuentes",
              body: "Respuestas cortas sobre cancelación, comisiones, privacidad y red de prueba.",
              hrefKey: "faq",
            },
            {
              label: "Seguridad",
              body: "Qué garantiza el contrato, qué puede hacer la clave admin y cuáles son los límites.",
              hrefKey: "security",
            },
            {
              label: "Repositorio del proyecto",
              body: "Código, especificación, pruebas y datos del despliegue.",
              hrefKey: "repo",
            },
            {
              label: "Guía técnica",
              body: "Instalación local, CLI, variables de entorno y cómo reproducir las pruebas.",
              hrefKey: "guide",
            },
          ],
        },
      ],
    },
  ],
  footer: {
    note: "Caudal · Cardano DevX Hackathon · red de prueba, sin dinero real.",
    back: "Volver a la portada",
  },
};

export function docsCopy(lang: Lang): DocsCopy {
  return lang === "en" ? en : es;
}
