/**
 * Idioma de la app: la ruta decide (`/app` en español, `/en/app` en inglés) y
 * el conmutador navega entre las dos. El diccionario usa el texto en español
 * como clave, así una cadena sin traducir se muestra tal cual en vez de romper
 * la pantalla.
 *
 * Este módulo es puro (no importa React ni `window` en el import) para que
 * `caudal.ts` y `payroll.ts` puedan usarlo sin arrastrar el runtime del
 * cliente.
 */

export type Lang = "es" | "en";

export const EN: Record<string, string> = {
  // ---------------------------------------------------------------- general
  "Cambiar entre modo claro y oscuro": "Toggle light or dark theme",
  "Volver a la portada": "Back to the landing page",
  "DEMO · simulado": "DEMO · simulated",
  "Red de prueba · ": "Test network · ",
  "Cambiar a español": "Cambiar a español",
  "Switch to English": "Switch to English",
  "Abriendo la app…": "Opening the app…",
  "El sueldo se suelta segundo a segundo": "Pay that unlocks second by second",
  "Caudal · pagos que fluyen por segundo": "Caudal · pay that flows by the second",

  // ------------------------------------------------------------------ enter
  "🔐 Wallet CIP-30 · recomendado": "🔐 CIP-30 wallet · recommended",
  "Conectar {wallet}": "Connect {wallet}",
  "No detecté wallets instaladas. Instalá Lace o Eternl y recargá la página.":
    "I couldn't find any installed wallets. Install Lace or Eternl and reload the page.",
  "Descargar Lace": "Get Lace",
  "Descargar Eternl": "Get Eternl",
  "La wallet firma cada transacción en su propia ventana; la app nunca ve tus palabras.":
    "The wallet signs every transaction in its own window; the app never sees your words.",
  " Estás en la demo simulada: usá las billeteras demo de abajo.":
    " You are in the simulated demo: use the demo wallets below.",
  " En la demo simulada usá las billeteras demo: las wallets reales se habilitan cuando el contrato esté en preprod.":
    " In the simulated demo use the demo wallets: real wallets turn on once the contract is on preprod.",
  " Ojo: las wallets de navegador no se conectan a un devnet local; para probar acá usá las billeteras demo.":
    " Heads up: browser wallets do not connect to a local devnet; to try it here use the demo wallets.",
  "¿No tenés una wallet en preprod?": "Don't have a preprod wallet?",
  "Probá la demo simulada": "Try the simulated demo",
  " (sin blockchain, en tu navegador).": " (no blockchain, in your browser).",
  "Ir a la app real en Cardano Preprod": "Go to the real app on Cardano Preprod",
  "🧪 Billeteras demo ": "🧪 Demo wallets ",
  "simulado": "simulated",
  "solo devnet": "devnet only",
  "Para probar sin instalar nada. Sus claves son públicas: nunca las uses con plata real. Empezá por la empresa: un recorrido guiado te lleva hasta el cobro.":
    "To try it without installing anything. Their keys are public: never use them with real money. Start with the employer: a guided tour takes you all the way to collecting.",
  "Empresa demo": "Demo employer",
  "Tiene ADA de prueba para abrir pagos.": "Has test ADA to open payments.",
  "Trabajador demo": "Demo worker",
  "Recibe los pagos de la empresa demo.": "Receives the demo employer's payments.",
  "Admin demo": "Demo admin",
  "Gobierna el protocolo de la demo: pausa y comisión.": "Governs the demo protocol: pause and fee.",
  "Usa la clave del admin del devnet local, que lee el servidor de desarrollo. Nunca se pega en la página.":
    "Uses the local devnet admin key, read by the dev server. It is never pasted into the page.",
  "Conectá tu wallet": "Connect your wallet",
  "No hay usuario ni contraseña: tu identidad es tu wallet. Después de conectarla vas a ver lo que te corresponde: ":
    "No username or password: your wallet is your identity. After connecting it you will see what applies to you: ",
  "Pagar": "Pay",
  "Cobrar": "Collect",
  "Admin": "Admin",
  " siempre, ": " always, ",
  " si alguien te paga, y ": " if someone pays you, and ",
  " solo si tu clave gobierna el protocolo. Antes de cada operación te mostramos qué vas a firmar; tus claves nunca salen de la wallet.":
    " only if your key governs the protocol. Before every operation we show you what you are signing; your keys never leave the wallet.",

  // -------------------------------------------------------------- netbanner
  "DEMO simulada, sin blockchain: las transacciones se arman y el contrato las valida en tu navegador, pero no se publican. Nada tiene valor; queda guardada en este navegador y «Reiniciar demo» la vuelve a cero.":
    "Simulated demo, no blockchain: transactions are built and the contract validates them in your browser, but nothing is published. Nothing has value; it is saved in this browser and «Reset demo» takes it back to zero.",
  "Red de prueba local: el ADA no tiene valor y la cadena se borra al reiniciar el devnet.":
    "Local test network: the ADA has no value and the chain is wiped when the devnet restarts.",
  "Red de prueba pública de Cardano: el ADA no tiene valor.":
    "Cardano's public test network: the ADA has no value.",
  "Las direcciones y los montos en Cardano son ": "Addresses and amounts on Cardano are ",
  "públicos": "public",
  ": la app ordena lo que ves, pero no lo vuelve privado.":
    ": the app organizes what you see, but does not make it private.",
  "Ver el contrato en Cardanoscan ↗": "See the contract on Cardanoscan ↗",
  "Ver el contrato en el explorador": "See the contract on the explorer",

  // ------------------------------------------------------------ review modal
  "Revisá antes de firmar. Después tu wallet te va a pedir la firma: comprobá que muestre la misma red, el mismo monto y el mismo destino.":
    "Review before signing. Your wallet will then ask for the signature: check that it shows the same network, the same amount and the same destination.",
  "Red": "Network",
  "Demo simulada (sin blockchain)": "Simulated demo (no blockchain)",
  "Cardano {net} · red de prueba": "Cardano {net} · test network",
  "Costo de red estimado (lo cobra Cardano)": "Estimated network cost (charged by Cardano)",
  "Costo de red (lo cobra Cardano)": "Network cost (charged by Cardano)",
  "costo desconocido": "unknown cost",
  "No pude leer el costo de red de esta transacción, así que no te dejo firmarla. Volvé y armala de nuevo.":
    "I couldn't read this transaction's network cost, so I won't let you sign it. Go back and build it again.",
  "La transacción vence en {min} minutos: si tardás más, la red la rechaza y la armás de nuevo.":
    "The transaction expires in {min} minutes: if you take longer, the network rejects it and you build it again.",
  "Volver": "Back",
  " ({share} % de este pago: se aplica el mínimo de 1 ADA)":
    " ({share} % of this payment: the 1 ADA minimum applies)",

  // ------------------------------------------------------------- invite box
  "Hola{name}: {company} te va a pagar el sueldo con Caudal, por streaming en Cardano. Abrí este link, conectá tu wallet y mandame el código que te da: {link}":
    "Hi{name}: {company} will pay your salary with Caudal, streaming on Cardano. Open this link, connect your wallet and send me the code it gives you: {link}",
  "¡Copiado!": "Copied!",
  "Copiar link": "Copy link",
  "Enviar por WhatsApp": "Send via WhatsApp",
  "Enviar por mail": "Send by email",
  "{company}: tu sueldo con Caudal": "{company}: your salary with Caudal",
  "Caudal no manda mensajes: lo enviás vos, desde tu WhatsApp o tu mail.":
    "Caudal sends no messages: you send it yourself, from your WhatsApp or email.",

  // --------------------------------------------------------------- join page
  "Empleado": "Employee",
  "Empleado {n}": "Employee {n}",
  "Hola{company}, soy {name}. Mi código de Caudal: {code}":
    "Hi{company}, I'm {name}. My Caudal code: {code}",
  "tu empleado": "your employee",
  "Link inválido": "Invalid link",
  "Pedile a tu empresa que te mande el link de nuevo.":
    "Ask your employer to send you the link again.",
  "Invitación": "Invitation",
  "{company} te invita a cobrar con Caudal": "{company} invites you to get paid with Caudal",
  "Tu sueldo va a fluir por segundo a tu wallet y vas a poder retirar lo ganado cuando quieras. Conectá tu wallet para darle tu dirección a la empresa, firmada por vos.":
    "Your salary will flow by the second to your wallet and you will be able to withdraw what you earned whenever you want. Connect your wallet to give the employer your address, signed by you.",
  "Tu nombre": "Your name",
  "Firmar con la billetera demo «Trabajador»": "Sign with the «Worker» demo wallet",
  "Conectar {wallet} y firmar": "Connect {wallet} and sign",
  "Necesitás una wallet de Cardano en el navegador (Chrome, Brave o Edge), en la red ":
    "You need a Cardano wallet in the browser (Chrome, Brave or Edge), on the ",
  "Instalar Lace": "Install Lace",
  "Instalar Eternl": "Install Eternl",
  "La firma no mueve fondos ni cuesta nada: solo prueba que esa dirección es tuya. Nunca te vamos a pedir tus palabras.":
    "The signature moves no funds and costs nothing: it only proves that the address is yours. We will never ask for your words.",
  "✓ Listo. Tu wallet {addr} quedó firmada. Mandale este código a {company}:":
    "✓ Done. Your wallet {addr} is signed. Send this code to {company}:",
  "Copiar código": "Copy code",
  "Mi código de Caudal": "My Caudal code",
  "Cuando la empresa abra tu pago, entrá a la app con esta misma wallet y andá a «Cobrar»: vas a ver tu saldo subir cada segundo.":
    "When the employer opens your payment, enter the app with this same wallet and go to «Collect»: you will see your balance grow every second.",
  "Ir a la app →": "Go to the app →",

  // ----------------------------------------------------------------- payroll
  "Ese texto no es un código de Caudal (empieza con CAUDAL1.).":
    "That text is not a Caudal code (it starts with CAUDAL1.).",
  "La firma del código no es válida: no lo cargué. Pedile que lo genere de nuevo desde su link.":
    "The code's signature is invalid: I didn't load it. Ask them to generate it again from their link.",
  "Ese código es de tu propia wallet: no podés pagarte a vos mismo.":
    "That code is from your own wallet: you cannot pay yourself.",
  "Esa dirección ya es de {name} en la nómina.": "That address already belongs to {name} in the payroll.",
  "Listo: registré la wallet de {name} (firma verificada ✓).":
    "Done: I registered {name}'s wallet (signature verified ✓).",
  "Listo: agregué a {name} con su wallet verificada ✓. Revisá su categoría y sus días.":
    "Done: I added {name} with their verified wallet ✓. Review their category and days.",
  "esperando su wallet": "waiting for their wallet",
  "dirección inválida": "invalid address",
  "es tu propia wallet": "it is your own wallet",
  "monto en 0": "amount is 0",
  "Importé {n} empleados.": "Imported {n} employees.",
  "Importé 1 empleado.": "Imported 1 employee.",
  "No pude leer «{file}»: {error}": "I couldn't read «{file}»: {error}",
  "La dirección no es válida: tiene que empezar con addr_test1.":
    "The address is not valid: it must start with addr_test1.",
  "Esa dirección ya está en la nómina.": "That address is already in the payroll.",
  "Lo agregué sin wallet: tocá «Invitar» en su fila y mandale el link.":
    "I added them without a wallet: tap «Invite» in their row and send them the link.",
  "Pagando la nómina": "Paying the payroll",
  "Revisá la nómina: {n} pagos": "Review the payroll: {n} payments",
  "Empezar: {n} firmas": "Start: {n} signatures",
  "Empezar: 1 firma": "Start: 1 signature",
  "Período": "Period",
  "Empleados": "Employees",
  "Sueldos que fluyen": "Salaries that flow",
  "Comisiones ({fee}, mín. 1 ADA c/u)": "Fees ({fee}, min. 1 ADA each)",
  "Depósitos reembolsables": "Refundable deposits",
  "{amount} ADA (vuelven al cerrar cada pago)": "{amount} ADA (returned when each payment closes)",
  "Sale de tu billetera (aprox., con red)": "Leaves your wallet (approx., with network)",
  "El contrato abre un pago por transacción (es una de sus garantías), así que tu wallet te va a pedir {n} firmas, una por empleado. Cada pago empieza ahora y fluye de corrido durante el período: el monto ya contempla los días que trabaja cada uno. El costo de red es aproximado.":
    "The contract opens one payment per transaction (one of its guarantees), so your wallet will ask for {n} signatures, one per employee. Each payment starts now and flows continuously through the period: the amount already accounts for each person's working days. The network cost is approximate.",
  "El contrato abre un pago por transacción (es una de sus garantías), así que tu wallet te va a pedir 1 firma, una por empleado. Cada pago empieza ahora y fluye de corrido durante el período: el monto ya contempla los días que trabaja cada uno. El costo de red es aproximado.":
    "The contract opens one payment per transaction (one of its guarantees), so your wallet will ask for 1 signature, one per employee. Each payment starts now and flows continuously through the period: the amount already accounts for each person's working days. The network cost is approximate.",
  "Nómina · {period}": "Payroll · {period}",
  "{i} de {n} · {name}": "{i} of {n} · {name}",
  "armando": "building",
  "firmá en tu wallet": "sign in your wallet",
  "esperando confirmación": "waiting for confirmation",
  "Nómina: {paid} de {total} pagos abiertos.": "Payroll: {paid} of {total} payments opened.",
  "Pagaste la nómina: {n} pagos por {period}": "You paid the payroll: {n} payments for {period}",
  "Pagaste la nómina: 1 pago por {period}": "You paid the payroll: 1 payment for {period}",
  "Empleados ({n})": "Employees ({n})",
  "Importar Excel / CSV": "Import Excel / CSV",
  "Pegar desde Excel": "Paste from Excel",
  "Excel de ejemplo (60)": "Sample Excel (60)",
  "60 empleados ficticios de La Constructora SRL, con direcciones de prueba de preprod":
    "60 fictional employees of La Constructora SRL, with preprod test addresses",
  "Descargar plantilla": "Download template",
  "Exportar": "Export",
  "Borra la nómina guardada en este navegador": "Deletes the payroll saved in this browser",
  "¿Borrar la nómina de este navegador? Se pierden nombres, direcciones, días y asistencia. Los pagos ya abiertos no cambian. Si la querés conservar, exportala antes.":
    "Delete the payroll from this browser? Names, addresses, days and attendance are lost. Payments already opened do not change. If you want to keep it, export it first.",
  "Borrar": "Delete",
  "Cargar ejemplo: {n} empleados": "Load sample: {n} employees",
  "Resumen del equipo": "Team summary",
  "Equipo": "Team",
  "Con pago activo": "With an active payment",
  "Sin pago": "Without payment",
  "Nómina por {period}": "Payroll per {period}",
  "Copiá las celdas en Excel o Google Sheets (con la fila de títulos) y pegalas acá":
    "Copy the cells in Excel or Google Sheets (with the header row) and paste them here",
  "Importar lo pegado": "Import pasted rows",
  "Cancelar": "Cancel",
  "Subí tu Excel (.xlsx) o un CSV con las columnas nombre, direccion, categoria, dias (por semana) y valor_dia (en ADA; si falta, usa el de la categoría). Las categorías nuevas se crean solas.":
    "Upload your Excel (.xlsx) or a CSV with the columns name, address, category, days (per week) and daily_rate (in ADA; if missing, the category's rate is used). New categories are created automatically.",
  "🔒 La nómina (nombres, direcciones, días y asistencia) se guarda solo en este navegador: no va a la cadena ni a ningún servidor. No la uses en una computadora compartida; podés exportarla o borrarla cuando quieras.":
    "🔒 The payroll (names, addresses, days and attendance) is saved only in this browser: it does not go to the chain or to any server. Do not use it on a shared computer; you can export or delete it whenever you want.",
  "Sumá empleados con un link": "Add employees with a link",
  "Cada empleado abre el link, conecta su wallet y te manda un código firmado. Lo pegás acá: la dirección se carga sola y verificada, sin copiar direcciones a mano.":
    "Each employee opens the link, connects their wallet and sends you a signed code. You paste it here: the address loads automatically and verified, without copying addresses by hand.",
  "Link general": "General link",
  "Pegá acá el código que te mandó el empleado (CAUDAL1.…)":
    "Paste the code your employee sent you (CAUDAL1.…)",
  "Cargar código": "Load code",
  "Categoría": "Category",
  "Días/sem.": "Days/wk",
  "ADA/día": "ADA/day",
  "A pagar": "To pay",
  "✓ registrado": "✓ registered",
  "pedir verificación": "request verification",
  "⏳ pendiente · Invitar": "⏳ pending · Invite",
  "✓ pagado": "✓ paid",
  "pagando…": "paying…",
  "falló": "failed",
  "Quitar a {name} ({cat})": "Remove {name} ({cat})",
  "Ver o cancelar su pago en curso": "See or cancel their running payment",
  "● en curso": "● running",
  "Si {name} va a faltar varios días, cancelá su pago en curso: se queda con lo que ya ganó y el resto vuelve a vos. Después le abrís uno nuevo cuando vuelva.":
    "If {name} will be away for several days, cancel their running payment: they keep what they already earned and the rest comes back to you. Then you open a new one when they return.",
  "Nombre": "Name",
  "Dirección addr_test1… (o vacío e invitalo)": "Address addr_test1… (or leave it empty and invite them)",
  "Días por semana": "Days per week",
  "{n} días": "{n} days",
  "{n} día": "{n} day",
  "+ Agregar": "+ Add",
  "Asistencia de la semana": "This week's attendance",
  "Tocá un día para marcarlo: ✓ trabajó, F feriado, Ll lluvia, E enfermedad, A ausente, · no trabaja ese día. El próximo pago suma o descuenta la diferencia, y la planilla de ese empleado vuelve a su semana normal.":
    "Tap a day to mark it: ✓ worked, H holiday, R rain, S sick, A absent, · off that day. The next payment adds or subtracts the difference, and that employee's sheet returns to their normal week.",
  "Se pagan igual:": "Paid anyway:",
  "Ajuste": "Adjustment",
  "Categorías": "Categories",
  "+ Categoría": "+ Category",
  "Nueva categoría": "New category",
  "Pagar el período": "Pay the period",
  "Empleados a pagar": "Employees to pay",
  "Sueldos": "Salaries",
  "Comisiones": "Fees",
  "Depósitos (vuelven)": "Deposits (return)",
  "Sale de tu billetera ≈": "Leaves your wallet ≈",
  "Cada pago fluye de corrido durante el período, y el monto ya contempla los días que trabaja cada uno: alguien de 3 días a 20 ADA cobra 60 ADA por semana, repartidos en los 7 días. Puede retirar lo ganado cuando quiera.":
    "Each payment flows continuously through the period, and the amount already accounts for each person's working days: someone working 3 days at 20 ADA earns 60 ADA per week, spread over the 7 days. They can withdraw what they earned whenever they want.",
  "No te alcanza: tenés {have} ADA y necesitás ≈ {need}.":
    "Not enough: you have {have} ADA and need ≈ {need}.",
  "{done} de {total} ya pagados en esta sesión.": "{done} of {total} already paid in this session.",
  "Pagar nómina ({n}) →": "Pay payroll ({n}) →",
  "Detener después del pago en curso": "Stop after the current payment",
  "Una firma por empleado: el contrato abre un pago por transacción.":
    "One signature per employee: the contract opens one payment per transaction.",

  // ------------------------------------------------------------ error/ setup
  "La pantalla falló: {error}": "The screen failed: {error}",
  "Algo se rompió en la pantalla": "Something broke on the screen",
  "Tus fondos no se tocan: están en el contrato y solo se mueven con tu firma. Recargá la página; el detalle quedó en el log.":
    "Your funds are untouched: they are in the contract and only move with your signature. Reload the page; the detail is in the log.",
  "Recargar": "Reload",
  "La app se habilita pronto": "The app opens soon",
  "Estamos publicando el contrato de Caudal en {network}, la red de prueba pública. Apenas esté listo, desde acá vas a poder conectar tu wallet, crear pagos que fluyen por segundo y cobrarlos.":
    "We are publishing the Caudal contract on {network}, the public test network. As soon as it is ready, from here you will be able to connect your wallet, create payments that flow by the second and collect them.",
  "Ver cómo funciona": "See how it works",
  "Ver el código": "See the code",
  "Falta un paso": "One step to go",
  "Para {network} definí ": "For {network} set ",
  " en ": " in ",
  " (o en las variables de entorno del proyecto en Vercel) y volvé a desplegar.":
    " (or in the project's environment variables on Vercel) and deploy again.",
  "No encontré ": "I couldn't find ",
  ". Lanzá el protocolo una vez desde la terminal y recargá:":
    ". Launch the protocol once from the terminal and reload:",
  "En preprod, ese comando escribe deployments/preprod.json: hay que subirlo al repo para que la versión publicada lo incluya.":
    "On preprod, that command writes deployments/preprod.json: you must push it to the repo so the published version includes it.",

  // --------------------------------------------------------------- dashboard
  "Billeteras de la demo": "Demo wallets",
  "Qué querés hacer": "What do you want to do",
  "en uso": "in use",
  "Cada una es una billetera distinta. Tocá otra para cambiar de persona.":
    "Each one is a different wallet. Tap another to switch person.",
  "Errores en esta visita": "Errors in this visit",
  "Ayuda": "Help",
  "Las direcciones y los montos en Cardano son públicos": "Addresses and amounts on Cardano are public",
  " · simulación local, no publica transacciones": " · local simulation, publishes no transactions",
  "Protocolo en pausa": "Protocol paused",
  "Protocolo activo": "Protocol active",
  "Demo en pausa": "Demo paused",
  "Se lee del registro simulado de tu navegador cada 5 segundos":
    "Read from your browser's simulated ledger every 5 seconds",
  "Se consulta la cadena cada 5 segundos": "The chain is queried every 5 seconds",
  "conectando…": "connecting…",
  "simulación · hace {s} s": "simulation · {s}s ago",
  "en vivo · hace {s} s": "live · {s}s ago",
  "Construido en Cardano": "Built on Cardano",
  "Faucet del devnet: 10.000 ADA de prueba": "Devnet faucet: 10,000 test ADA",
  "+ Fondear": "+ Fund",
  "Billetera demo · {name}": "Demo wallet · {name}",
  "Estás usando la billetera {role}{addr}. Para ver el otro lado, cambiá de billetera en la barra lateral.":
    "You are using the {role} wallet{addr}. To see the other side, switch wallets in the sidebar.",
  "+ Crear pago": "+ Create payment",
  "Te están pagando": "You are being paid",
  "Pagos en curso": "Ongoing payments",
  "Todos los pagos en curso": "All ongoing payments",
  "Las reglas del pago las verifica el contrato de Cardano.":
    "The payment rules are verified by the Cardano contract.",
  "El monto se bloquea en el contrato y se libera de forma continua según lo acordado. Las direcciones y los montos son públicos en la cadena.":
    "The amount is locked in the contract and released continuously as agreed. Addresses and amounts are public on the chain.",
  "En curso ({n})": "Ongoing ({n})",
  "Movimientos ({n})": "Movements ({n})",
  "Actividad en vivo": "Live activity",
  "Log técnico": "Technical log",
  " ({n} errores)": " ({n} errors)",
  "Acá aparecen, apenas los ve la cadena, los depósitos, los cobros, las cancelaciones y los cambios del protocolo.":
    "Deposits, claims, cancellations and protocol changes appear here as soon as the chain sees them.",
  "{n} errores en esta visita. ": "{n} errors in this visit. ",
  "marcar como vistos": "mark as seen",
  "Cómo funciona": "How it works",
  "La empresa crea un pago.": "The employer creates a payment.",
  " Elige trabajador, monto y duración. El monto queda bloqueado en el contrato.":
    " They pick worker, amount and duration. The amount is locked in the contract.",
  "El dinero fluye.": "The money flows.",
  " Cada segundo, una parte pasa a ser del trabajador según lo acordado.":
    " Every second, a part becomes the worker's as agreed.",
  "El trabajador cobra cuando quiere.": "The worker collects whenever they want.",
  " El contrato le paga todo lo disponible hasta ese momento.":
    " The contract pays them everything available up to that moment.",
  "La empresa puede cancelar.": "The employer can cancel.",
  " El trabajador recibe lo ganado y el resto vuelve a la empresa.":
    " The worker receives what was earned and the rest goes back to the employer.",
  "Antes de cada firma ves la dirección completa, el monto, las fechas, la comisión, el depósito reembolsable y el costo de red. Elegir «Pagar», «Cobrar» o «Admin» no da permisos: el contrato verifica la firma de cada operación.":
    "Before every signature you see the full address, the amount, the dates, the fee, the refundable deposit and the network cost. Choosing «Pay», «Collect» or «Admin» grants no permissions: the contract verifies the signature of every operation.",
  "Protocolo": "Protocol",
  "Estado": "Status",
  "en pausa (solo frena pagos nuevos)": "paused (only stops new payments)",
  "activo": "active",
  "Comisión al crear": "Fee on creation",
  "{fee} (mín. 1 ADA)": "{fee} (min. 1 ADA)",
  "Depósito reembolsable": "Refundable deposit",
  "Contrato": "Contract",
  "conectá una wallet": "connect a wallet",
  "Revisión interna de seguridad, sin auditoría formal externa. Es una red de prueba: no uses fondos reales.":
    "Internal security review, no formal external audit. This is a test network: do not use real funds.",
  "cerrar": "close",
  "Resumen": "Overview",
  "Pagos": "Payments",
  "Nómina": "Payroll",
  "Trabajadores": "Workers",
  "Identidad": "Identity",
  "Historial": "History",
  "Empresa": "Employer",
  "Trabajador": "Worker",
  "paga los sueldos": "pays the salaries",
  "recibe y cobra": "receives and collects",
  "gobierna el protocolo": "governs the protocol",
  "Administrá los pagos que fluyen en tiempo real.": "Manage payments that flow in real time.",
  "Mirá lo que ganás segundo a segundo y cobralo cuando quieras.":
    "Watch what you earn second by second and collect it whenever you want.",
  "Estado del protocolo y de todos los pagos en curso.":
    "Status of the protocol and of every ongoing payment.",
  "Hola, {name}": "Hi, {name}",
  "Los pagos en curso y los que ya terminaron.": "Ongoing payments and the ones that already ended.",
  "Nómina de empleados": "Employee payroll",
  "Cargá a todo el equipo, con sus días y su valor por día, y pagá el período entero.":
    "Load the whole team, with their days and daily rate, and pay the entire period.",
  "Tu agenda: a quién le pagás y si certificó su billetera.":
    "Your address book: who you pay and whether they certified their wallet.",
  "Tu identidad": "Your identity",
  "Demostrá con una firma que controlás esta billetera.":
    "Prove with a signature that you control this wallet.",
  "Todo sale de la cadena: depósitos, cobros, cancelaciones.":
    "Everything comes from the chain: deposits, claims, cancellations.",
  "Cómo funciona Caudal y qué estás viendo.": "How Caudal works and what you are seeing.",
  "No hay pagos en curso ahora. Los terminados están en «Pagos».":
    "No payments running now. Finished ones are in «Payments».",
  "Todavía nadie te paga con esta billetera.": "Nobody pays you with this wallet yet.",
  "Cuando una empresa abra un pago a tu dirección, vas a ver acá el saldo subir cada segundo.":
    "When an employer opens a payment to your address, you will see the balance grow here every second.",
  "Todavía no abriste pagos.": "You haven't opened any payments yet.",
  "Tocá «+ Fondear» arriba y después usá «Crear pago».":
    "Tap «+ Fund» above and then use «Create payment».",
  "Usá «Crear pago»: elegí un trabajador, un monto y una duración.":
    "Use «Create payment»: pick a worker, an amount and a duration.",
  "No hay pagos en curso en el protocolo.": "No payments running in the protocol.",
  "Terminados ({n})": "Finished ({n})",
  "✓ completado": "✓ completed",
  "⏹ cancelado": "⏹ cancelled",
  " · volvieron {amount}": " · {amount} returned",
  "No pude leer la clave del admin del devnet. Abrí la app con «npm run dev» (el servidor de desarrollo la lee de off-chain/.env.local) y con el devnet levantado. Mientras tanto ves todo en modo lectura.":
    "I couldn't read the devnet admin key. Open the app with «npm run dev» (the dev server reads it from off-chain/.env.local) with the devnet running. Meanwhile you see everything in read-only mode.",
  "Esperando que apruebes la conexión en tu wallet…":
    "Waiting for you to approve the connection in your wallet…",
  "Disponible ahora": "Available now",
  "Ya cobraste": "Already collected",
  "Todavía no devengado": "Not accrued yet",
  "Total comprometido": "Total committed",
  "Te llegan {rate} ADA/h de {n} pagos": "You receive {rate} ADA/h from {n} payments",
  "Cobrar todo ({n} pagos) →": "Collect all ({n} payments) →",
  "Cobrar {amount} ADA →": "Collect {amount} ADA →",
  "El contrato paga todo lo disponible hasta ese momento. Antes de firmar ves el detalle.":
    "The contract pays everything available up to that moment. You see the detail before signing.",
  "Necesitás unos pocos ADA para el costo de red al cobrar":
    "You need a few ADA for the network cost when collecting",
  ": tocá «+ Fondear» arriba.": ": tap «+ Fund» above.",
  "Este navegador no soporta notificaciones.": "This browser does not support notifications.",
  "No diste permiso de notificaciones al navegador.":
    "You didn't grant notification permission to the browser.",
  "Fondeando": "Funding",
  "pidiendo ADA de prueba al faucet": "requesting test ADA from the faucet",
  "+10.000 ADA de prueba para {name}": "+10,000 test ADA for {name}",
  "Cobrando todo": "Collecting all",
  "stream {i} de {n}: armando y firmando": "stream {i} of {n}: building and signing",
  "stream {i} de {n}: esperando confirmación": "stream {i} of {n}: waiting for confirmation",
  "Cobro {i} de {n}": "Claim {i} of {n}",
  "Firmar y cobrar {amount}": "Sign and collect {amount}",
  "De": "From",
  "Disponible que cobrás": "Available to collect",
  "Ya cobrado antes": "Already collected before",
  "Cada pago es una transacción aparte: tu wallet pide una firma por cada uno.":
    "Each payment is a separate transaction: your wallet asks for one signature for each.",
  "Cobraste {amount} de {company}": "You collected {amount} from {company}",
  "Total cobrado: {amount} ADA de {n} streams": "Total collected: {amount} ADA from {n} streams",
  "Te pagan": "You get paid",
  "Tu nómina": "Your payroll",
  "Todos los streams": "All streams",

  // ------------------------------------------------------------- demo tour
  "Fondeá la empresa": "Fund the employer",
  "Con la billetera demo Empresa, pedí ADA de prueba.":
    "With the demo Employer wallet, request test ADA.",
  "Ir a Empresa": "Go to Employer",
  "Abrí un pago": "Open a payment",
  "Como Empresa, en «Crear pago» elegí Trabajador, poné monto y duración, tocá «Continuar», revisá y firmá.":
    "As Employer, in «Create payment» pick Worker, set an amount and duration, tap «Continue», review and sign.",
  "Ir a «Crear pago»": "Go to «Create payment»",
  "Cambiá al trabajador": "Switch to the worker",
  "Pasá a la billetera demo Trabajador: vas a ver el saldo subir cada segundo.":
    "Switch to the demo Worker wallet: you will see the balance grow every second.",
  "Ir a Trabajador": "Go to Worker",
  "Cobrá": "Collect",
  "Antes, fondeá la billetera del trabajador: necesita un poco de ADA para el costo de red. Después tocá «Cobrar», revisá y firmá.":
    "First fund the worker's wallet: it needs a little ADA for the network cost. Then tap «Collect», review and sign.",
  "Tocá «Cobrar», revisá el detalle y firmá. Lo cobrado llega a la billetera del trabajador.":
    "Tap «Collect», review the detail and sign. What you collect reaches the worker's wallet.",
  "Mostrar el recorrido guiado": "Show the guided tour",
  "Recorrido de la demo": "Demo tour",
  "ocultar": "hide",
  "¡Listo! Hiciste el circuito completo: pagar, fluir y cobrar.":
    "Done! You completed the whole loop: pay, flow and collect.",

  // ------------------------------------------------------------------ people
  "Agenda ({n})": "Address book ({n})",
  "Todavía no guardaste trabajadores.": "You haven't saved any workers yet.",
  "✓ certificó su billetera": "✓ certified their wallet",
  "Pedile que entre a Caudal con su billetera y toque «Certificar mi billetera»":
    "Ask them to enter Caudal with their wallet and tap «Certify my wallet»",
  "sin certificar": "not certified",
  "quitar": "remove",
  "Agregar trabajador": "Add worker",
  "Nombre (ej. Marcos)": "Name (e.g. Marcos)",
  "Dirección addr_test1…": "Address addr_test1…",
  "Guardar": "Save",
  "La agenda queda solo en este navegador: en la cadena no hay nombres.":
    "The address book stays only in this browser: there are no names on the chain.",

  // ------------------------------------------------------------ enter public
  "Instalá Lace": "Install Lace",
  "O Eternl. Es una extensión del navegador, no una web.":
    "Or Eternl. It is a browser extension, not a website.",
  "Descargar": "Download",
  "Creá tu wallet": "Create your wallet",
  "Anotá las 24 palabras en papel. Nadie te las va a pedir.":
    "Write the 24 words on paper. Nobody will ever ask you for them.",
  "Elegí Preprod": "Choose Preprod",
  "En Lace: ": "In Lace: ",
  "Configuración → Red → Preprod": "Settings → Network → Preprod",
  "Cargá tADA gratis": "Load free tADA",
  "Copiá tu dirección en «Recibir» y pedí ADA de prueba.":
    "Copy your address under «Receive» and request test ADA.",
  "Abrir faucet": "Open faucet",
  "Conectá": "Connect",
  "Recargá esta página y tocá «Conectar Lace».": "Reload this page and tap «Connect Lace».",
  "Red de prueba pública de Cardano: el ADA no tiene valor":
    "Cardano's public test network: the ADA has no value",
  "Sin usuario ni contraseña: tu wallet es tu cuenta. Antes de cada firma te mostramos qué hace la operación.":
    "No username or password: your wallet is your account. Before every signature we show you what the operation does.",
  "✓ detectada": "✓ detected",
  "no detectada": "not detected",
  "Instalá la ": "Install the browser ",
  "extensión": "extension",
  " del navegador (Chrome, Brave o Edge) y recargá. La web de Eternl abierta en una pestaña no se conecta con otras apps.":
    " (Chrome, Brave or Edge) and reload. The Eternl website open in a tab does not connect with other apps.",
  "Tus claves nunca salen de la wallet": "Your keys never leave the wallet",
  "Red de prueba: el ADA no tiene valor y todo es público":
    "Test network: the ADA has no value and everything is public",
  "Qué vas a poder hacer": "What you will be able to do",
  "Al conectar vas a poder": "Once connected you can",
  "Abrí pagos que fluyen por segundo.": "Open payments that flow by the second.",
  "Retirá lo que ya ganaste, cuando quieras.": "Withdraw what you already earned, whenever you want.",
  "Gobernar": "Govern",
  "Solo si tu wallet administra el protocolo.": "Only if your wallet administers the protocol.",
  "¿Primera vez con Cardano?": "First time with Cardano?",
  "5 pasos · unos 5 minutos": "5 steps · about 5 minutes",
  "¿Solo querés ver cómo funciona?": "Just want to see how it works?",
  "Probá la demo simulada: sin wallet, sin blockchain, en tu navegador.":
    "Try the simulated demo: no wallet, no blockchain, in your browser.",
  "Probar la demo": "Try the demo",

  // -------------------------------------------------------------- enter demo
  "Tiene ADA de prueba y una nómina de {n} empleados. Empezá por acá.":
    "Has test ADA and a payroll of {n} employees. Start here.",
  "Recibe los pagos de la empresa y los cobra cuando quiere.":
    "Receives the employer's payments and collects them whenever they want.",
  "Simulado en tu navegador: no hay blockchain ni plata real":
    "Simulated in your browser: no blockchain, no real money",
  "Demo sin instalar nada": "Demo without installing anything",
  "Probá Caudal con billeteras demo": "Try Caudal with demo wallets",
  "Todo pasa en tu navegador: el contrato valida cada operación, pero nada se publica ni tiene valor. Elegí con quién entrar; después podés cambiar de billetera desde la barra lateral.":
    "Everything happens in your browser: the contract validates every operation, but nothing is published or has value. Choose who to enter as; you can switch wallets from the sidebar later.",
  "Entrar como Empresa": "Enter as Employer",
  "recomendado": "recommended",
  "Simulación local del contrato: no publica transacciones, sin wallet ni plata real":
    "Local simulation of the contract: publishes no transactions, no wallet, no real money",
  "Las claves demo son públicas: nunca las uses con fondos reales":
    "Demo keys are public: never use them with real funds",
  "Billeteras demo": "Demo wallets",
  "¿Ya tenés Lace o Eternl en Preprod?": "Already have Lace or Eternl on Preprod?",
  "Usá la app real: pagos de verdad en la red de prueba de Cardano.":
    "Use the real app: real payments on Cardano's test network.",
  "Ir a la app real": "Go to the real app",

  // ---------------------------------------------------------------- fund card
  "Tu wallet no tiene ADA de prueba": "Your wallet has no test ADA",
  "Para abrir o cobrar pagos necesitás tADA (no tiene valor). Pedilo gratis en el faucet de Cardano: ":
    "To open or collect payments you need tADA (it has no value). Request it free from the Cardano faucet: ",
  " → ": " → ",
  "pegá tu dirección": "paste your address",
  "Llega en un par de minutos; el saldo se actualiza solo.":
    "It arrives in a couple of minutes; the balance updates on its own.",
  "¡Copiada!": "Copied!",
  "Copiar mi dirección": "Copy my address",
  "Abrir el faucet": "Open the faucet",

  // --------------------------------------------------------------- user menu
  "Tu cuenta": "Your account",
  "Saldo: {amount} ADA": "Balance: {amount} ADA",
  "Nombre que se muestra": "Display name",
  "Color del avatar": "Avatar color",
  "Color {hex}": "Color {hex}",
  "Se guarda solo en este navegador, no en la cadena.":
    "Saved only in this browser, not on the chain.",
  "⚙ Personalizar perfil": "⚙ Customize profile",
  "✓ Dirección copiada": "✓ Address copied",
  "Ver mi wallet en el explorador": "See my wallet on the explorer",
  "🔔 Avisos del navegador: activados": "🔔 Browser alerts: on",
  "🔕 Activar avisos del navegador": "🔕 Turn on browser alerts",
  "¿Reiniciar la demo? Se borran los pagos simulados.":
    "Reset the demo? Simulated payments are erased.",
  "Reiniciar la demo": "Reset demo",
  "Salir (desconectar)": "Exit (disconnect)",

  // ------------------------------------------------------------------ create
  "10 minutos": "10 minutes",
  "1 hora": "1 hour",
  "1 día": "1 day",
  "7 días": "7 days",
  "30 días": "30 days",
  "Personalizada…": "Custom…",
  "minutos": "minutes",
  "horas": "hours",
  "días": "days",
  "«{q}» no es una dirección válida ni un contacto de tu agenda.":
    "«{q}» is not a valid address or a contact in your address book.",
  "Ese destinatario sos vos mismo.": "That recipient is yourself.",
  "Abriendo pago": "Opening payment",
  "armando la transacción": "building the transaction",
  "revisá la operación": "review the operation",
  "Revisá el pago antes de firmar": "Review the payment before signing",
  "Firmar y abrir el pago": "Sign and open the payment",
  "Para": "To",
  "dirección sin nombre": "unnamed address",
  "Dirección completa": "Full address",
  "Activo": "Asset",
  "Monto que fluye": "Amount that flows",
  "Empieza": "Starts",
  "Termina": "Ends",
  "Ritmo": "Rate",
  "{rate} por hora": "{rate} per hour",
  "Comisión del protocolo ({fee})": "Protocol fee ({fee})",
  "Comisión del protocolo ({fee}, mín. 1 ADA)": "Protocol fee ({fee}, min. 1 ADA)",
  "{amount} ADA (vuelve cuando el pago se cierra)": "{amount} ADA (returned when the payment closes)",
  "Sale de tu billetera en total": "Leaves your wallet in total",
  "{amount} ADA + costo de red": "{amount} ADA + network cost",
  "El trabajador va a poder cobrar lo ganado en cualquier momento. Vos podés cancelar: le pagás lo ganado hasta ese momento y te vuelve el resto.":
    "The worker will be able to collect what they earned at any time. You can cancel: you pay them what was earned up to that moment and the rest comes back to you.",
  "firmando en tu wallet": "signing in your wallet",
  "esperando confirmación en la cadena": "waiting for confirmation on the chain",
  "Abriste un pago de {amount} para {name}": "You opened a payment of {amount} to {name}",
  "Crear pago": "Create payment",
  "Seleccioná un trabajador": "Select a worker",
  "+ Agregar trabajador nuevo…": "+ Add a new worker…",
  "Pegá su dirección: addr_test1…": "Paste their address: addr_test1…",
  "Su nombre, para guardarlo en tu agenda (opcional)":
    "Their name, to save it in your address book (optional)",
  "Pedile a la persona su dirección de Cardano Preprod (en Lace: «Recibir» → copiar). ¿Querés probar solo? En Lace creá una segunda cuenta y usá su dirección: no podés pagarte a la misma.":
    "Ask the person for their Cardano Preprod address (in Lace: «Receive» → copy). Want to test alone? Create a second account in Lace and use its address: you cannot pay the same one.",
  "Monto": "Amount",
  "Duración": "Duration",
  "− Menos opciones": "− Fewer options",
  "+ Concepto, empresa o fecha de inicio": "+ Concept, company or start date",
  "Puesto o concepto (ej. Desarrollo frontend)": "Role or concept (e.g. Frontend development)",
  "Empresa (opcional)": "Company (optional)",
  "Programar inicio": "Schedule start",
  "Estos datos quedan solo en tu navegador, no en la cadena.":
    "This data stays only in your browser, not on the chain.",
  "− Quitar activo": "− Remove asset",
  "+ Pagar con un token (no ADA)": "+ Pay with a token (not ADA)",
  "Policy ID del token (hex)": "Token policy ID (hex)",
  "Nombre del token (hex, opcional)": "Token name (hex, optional)",
  "Dejalo vacío para pagar en ADA. El depósito y el costo de red siempre son ADA; el monto y la comisión son del token.":
    "Leave it empty to pay in ADA. The deposit and network cost are always ADA; the amount and fee are in the token.",
  "Comisión ({fee})": "Fee ({fee})",
  "Comisión ({fee}, mín. 1 ADA)": "Fee ({fee}, min. 1 ADA)",
  "Sale de tu billetera": "Leaves your wallet",
  "Fondear ahora": "Fund now",
  "Protocolo en pausa: no se abren pagos nuevos": "Protocol paused: no new payments can be opened",
  "Continuar →": "Continue →",
  "Antes de firmar vas a ver el detalle completo.": "You will see the full detail before signing.",

  // --------------------------------------------------------------- stream card
  "terminado": "finished",
  "programado": "scheduled",
  "Cobrando": "Collecting",
  "Revisá tu último cobro": "Review your last claim",
  "Revisá tu cobro": "Review your claim",
  "Disponible que cobrás ahora": "Available to collect now",
  "Llega a tu billetera (menos el costo de red)":
    "Reaches your wallet (minus the network cost)",
  "{amount} ADA menos el costo de red": "{amount} ADA minus the network cost",
  "≈ {amount} ADA": "≈ {amount} ADA",
  "Es el último cobro: el pago se cierra y el depósito vuelve a la empresa.":
    "This is the last claim: the payment closes and the deposit returns to the employer.",
  "El contrato paga todo lo disponible hasta este momento; el resto sigue fluyendo.":
    "The contract pays everything available up to this moment; the rest keeps flowing.",
  "Cobraste los últimos {amount}: pago completado y cerrado. El depósito volvió a {name}":
    "You collected the last {amount}: payment completed and closed. The deposit returned to {name}",
  "Cancelando": "Cancelling",
  "Revisá la cancelación": "Review the cancellation",
  "Firmar y cancelar el pago": "Sign and cancel the payment",
  "Dirección del trabajador": "Worker's address",
  "Recibe lo ganado hasta ahora": "Receives what was earned so far",
  "Vuelve a vos": "Comes back to you",
  "{amount} + {deposit} ADA de depósito": "{amount} + {deposit} ADA of deposit",
  "Se paga lo ganado hasta que confirme la red (máx. {min} min), así que el trabajador puede recibir un poco más. No se puede deshacer.":
    "What was earned is paid until the network confirms (max. {min} min), so the worker may receive a little more. It cannot be undone.",
  "Cancelaste el pago: {amount} ADA a {name}, el resto volvió a vos":
    "You cancelled the payment: {amount} ADA to {name}, the rest came back to you",
  "te paga": "pays you",
  "trabajador": "worker",
  "pagado por {company}": "paid by {company}",
  "Terminó": "Ended",
  "Empieza hoy": "Starts today",
  "Empieza el {day}": "Starts {day}",
  "Finaliza hoy": "Ends today",
  "Finaliza el {day}": "Ends {day}",
  "Termina pronto · ": "Ending soon · ",
  "El trabajador firmó con su billetera que la controla":
    "The worker signed with their wallet, proving they control it",
  "Disponible para cobrar": "Available to collect",
  "Disponible": "Available",
  "Ya cobrado": "Collected",
  "Sin devengar": "Not accrued",
  "de {amount}": "of {amount}",
  "Ocultar detalles": "Hide details",
  "Ver detalles": "See details",
  "Paga lo ganado al trabajador y te devuelve el resto. Antes de firmar ves el detalle.":
    "Pays the worker what was earned and returns the rest to you. You see the detail before signing.",
  "Cancelar pago": "Cancel payment",
  "Solo el trabajador puede cobrar y solo quien abrió el pago puede cancelarlo: lo exige el contrato con la firma de su billetera.":
    "Only the worker can collect and only whoever opened the payment can cancel it: the contract enforces it with the wallet signature.",
  "Lo abrió otra billetera": "Opened by another wallet",
  "Cobra solo la billetera del trabajador": "Only the worker's wallet collects",
  "Solo lectura": "Read only",
  "cobra el trabajador": "the worker collects",
  "El protocolo está en pausa, pero lo ganado siempre se puede cobrar":
    "The protocol is paused, but what was earned can always be collected",
  "Cobrar {amount} ADA": "Collect {amount} ADA",
  "Empieza / termina": "Starts / ends",
  "Queda": "Left",
  "nada: ya fluyó todo": "nothing: it all flowed",
  "ID del pago": "Payment ID",

  // ----------------------------------------------------------------- identity
  "Certificando": "Certifying",
  "firmá el mensaje en tu billetera": "sign the message in your wallet",
  "Certificaste tu billetera: firmaste que la controlás (CIP-30 signData)":
    "You certified your wallet: you signed that you control it (CIP-30 signData)",
  "✓ certificada": "✓ certified",
  "En Caudal la identidad es la billetera: solo quien firma con la clave del trabajador puede cobrar, y el contrato lo exige. Para que el empleador sepa que la dirección es tuya, firmá un mensaje (sin costo y sin publicar nada).":
    "In Caudal identity is the wallet: only whoever signs with the worker's key can collect, and the contract requires it. So the employer knows the address is yours, sign a message (no cost, publishes nothing).",
  "Volver a firmar": "Sign again",
  "Certificar mi billetera": "Certify my wallet",

  // --------------------------------------------------------------- governance
  "proponiendo el cambio": "proposing the change",
  "Cambio anunciado (pausa={paused}, fee={fee} bps). Se puede aplicar desde {when}":
    "Change announced (pause={paused}, fee={fee} bps). It can be applied from {when}",
  "time-lock hasta las {time}": "time-lock until {time}",
  "aplicando": "applying",
  "Aplicaste: pausa={paused}, fee={fee} bps": "You applied: pause={paused}, fee={fee} bps",
  "Gobernanza": "Governance",
  "en pausa": "paused",
  "Cambio anunciado: pausa={paused}, fee={fee} bps. Aplicable desde {when}.":
    "Change announced: pause={paused}, fee={fee} bps. Applicable from {when}.",
  "Aplicar ahora": "Apply now",
  "▶ Reanudar": "▶ Resume",
  "❚❚ Pausar": "❚❚ Pause",
  "fee bps": "fee bps",
  "Fijar": "Set",
  "Máximo {n} bps (tope del contrato)": "Maximum {n} bps (contract cap)",
  "Todo cambio se anuncia primero y se aplica después del time-lock de Settings (contracts-library). La pausa solo frena streams nuevos: cobrar y cancelar siguen funcionando.":
    "Every change is announced first and applied after the Settings time-lock (contracts-library). Pausing only stops new streams: collecting and cancelling keep working.",
  "Pausa y comisión las controla la clave admin, siempre con aviso previo (time-lock). La pausa solo frena streams nuevos: lo ganado siempre se puede cobrar. La comisión nunca puede superar el tope fijado en el contrato.":
    "Pause and fee are controlled by the admin key, always with a prior notice (time-lock). Pausing only stops new streams: what was earned can always be collected. The fee can never exceed the cap set in the contract.",
  "Aplicando cambio": "Applying change",
  "Reanudando": "Resuming",
  "Pausando": "Pausing",
  "Cambiando fee": "Changing fee",

  // ------------------------------------------------------------------ history
  "Depósito": "Deposit",
  "Cobro": "Claim",
  "Completado": "Completed",
  "Cancelado": "Cancelled",
  "comisión {fee} · depósito {deposit}": "fee {fee} · deposit {deposit}",
  "al trabajador": "to the worker",
  "al trabajador · depósito {deposit} devuelto": "to the worker · {deposit} deposit returned",
  "al trabajador · {refund} + depósito {deposit} devueltos":
    "to the worker · {refund} + {deposit} deposit returned",
  "Ves solo los movimientos de tu billetera. Ojo: la cadena es pública, así que cualquiera puede consultar estas transacciones en un explorador.":
    "You see only your wallet's movements. Note: the chain is public, so anyone can look up these transactions on an explorer.",
  "Vista de admin: todos los movimientos del protocolo.":
    "Admin view: every movement in the protocol.",
  "Todo": "All",
  "Depósitos": "Deposits",
  "Cobros": "Claims",
  "Completados": "Completed",
  "Cancelados": "Cancelled",
  "buscar nombre, stream o tx": "search name, stream or tx",
  "No pude leer el historial: {error}": "I couldn't read the history: {error}",
  "Sin movimientos{mine} todavía. El historial se arma leyendo la cadena: incluye todo lo que pasó en el contrato, aunque no tuvieras la página abierta.":
    "No{mine} movements yet. The history is built by reading the chain: it includes everything that happened in the contract, even if you didn't have the page open.",
  " tuyos": " of yours",
  "Fecha": "Date",
  "Tipo": "Type",
  "De → Para": "From → To",
  "Detalle": "Detail",
  "Tx": "Tx",

  // ---------------------------------------------------------------------- log
  "solo errores": "errors only",
  "Nada registrado{only}.": "Nothing logged{only}.",
  ": sin errores": ": no errors",
  "fecha,tipo,detalle,tx": "date,type,detail,tx",
  // ----------------------------------------------------------- payroll labels
  "Semana (7 días)": "Week (7 days)",
  "Quincena (14 días)": "Fortnight (14 days)",
  "Mes (4 semanas, 28 días)": "Month (4 weeks, 28 days)",
  "Trabajó": "Worked",
  "Feriado": "Holiday",
  "Lluvia": "Rain",
  "Enfermedad": "Sick",
  "Ausente": "Absent",
  "No trabaja ese día": "Off that day",
  "Lun": "Mon",
  "Mar": "Tue",
  "Mié": "Wed",
  "Jue": "Thu",
  "Vie": "Fri",
  "Sáb": "Sat",
  "Dom": "Sun",
  "Oficial": "Official",
  "Medio oficial": "Semi-skilled",
  "Ayudante": "Helper",
  "General": "General",
  " extra": " extra",

  // ------------------------------------------------------- payroll CSV errors
  "El archivo está vacío.": "The file is empty.",
  "Son demasiadas filas: el máximo es {max} por vez.":
    "Too many rows: the maximum is {max} at a time.",
  "Falta la columna «direccion».": "Missing the «address» column.",
  "Fila {row} ({name}): es una dirección de mainnet; Caudal corre en la red de prueba (addr_test1…).":
    "Row {row} ({name}): that is a mainnet address; Caudal runs on the test network (addr_test1…).",
  "Fila {row} ({name}): dirección inválida.": "Row {row} ({name}): invalid address.",
  "Fila {row} ({name}): esa dirección ya está en la nómina.":
    "Row {row} ({name}): that address is already in the payroll.",
  "Fila {row} ({name}): «dias» tiene que ser de 1 a 7.":
    "Row {row} ({name}): «days» must be from 1 to 7.",
  "Fila {row} ({name}): «valor_dia» no es un número válido.":
    "Row {row} ({name}): «daily_rate» is not a valid number.",
  "Fila {row} ({name}): la categoría «{cat}» no existe; poné su valor por día.":
    "Row {row} ({name}): the category «{cat}» does not exist; set its daily rate.",
  "No es un archivo .xlsx válido.": "That is not a valid .xlsx file.",
  "El Excel no tiene hojas.": "The Excel file has no sheets.",

  // ---------------------------------------------------------- chain errors
  "Tu billetera no tiene ADA todavía. Tocá «+ Fondear» arriba a la derecha y probá de nuevo.":
    "Your wallet has no ADA yet. Tap «+ Fund» at the top right and try again.",
  "Tu billetera no tiene ADA. Cargale ADA de prueba desde el faucet de preprod.":
    "Your wallet has no ADA. Load test ADA from the preprod faucet.",
  "Saldo insuficiente: el monto más la comisión, el depósito y el fee de red superan lo que tenés.":
    "Insufficient balance: the amount plus the fee, the deposit and the network fee exceed what you have.",
  "El protocolo está en pausa: por ahora no se pueden abrir streams nuevos (cobrar y cancelar siguen funcionando).":
    "The protocol is paused: new streams cannot be opened for now (collecting and cancelling keep working).",
  "Cancelaste la firma en la billetera.": "You cancelled the signature in the wallet.",
  "La dirección del trabajador no es válida.": "The worker's address is not valid.",
  "No encuentro el protocolo en esta red. ¿Se reinició el devnet? Corré settings-init de nuevo.":
    "I can't find the protocol on this network. Did the devnet restart? Run settings-init again.",
  "No hay conexión con la red. ¿Está corriendo `just devnet`?":
    "No connection to the network. Is `just devnet` running?",

  // --------------------------------------------------------- activity notes
  "sí": "yes",
  "no": "no",
  "Depósito: {sender} abrió un stream de {amount} ADA para {recipient}":
    "Deposit: {sender} opened a stream of {amount} ADA to {recipient}",
  "Retiro: {recipient} cobró {amount} ADA": "Withdrawal: {recipient} collected {amount} ADA",
  "Stream completado: {recipient} recibió los {amount} ADA y el depósito volvió a {sender}":
    "Stream completed: {recipient} received the {amount} ADA and the deposit returned to {sender}",
  "Stream cancelado: {sender} cerró el pago a {recipient}; lo ganado fue al trabajador":
    "Stream cancelled: {sender} closed the payment to {recipient}; what was earned went to the worker",
  "Protocolo en pausa: no se abren streams nuevos (cobrar y cancelar siguen funcionando)":
    "Protocol paused: no new streams can be opened (collecting and cancelling keep working)",
  "Protocolo reanudado": "Protocol resumed",
  "Comisión cambiada: {from} → {to} bps": "Fee changed: {from} → {to} bps",
  "Cambio anunciado: pausa={paused}, fee={fee} bps, aplicable desde {when}":
    "Change announced: pause={paused}, fee={fee} bps, applicable from {when}",

  // -------------------------------------------------------- dashboard extras
  "Nómina: 1 empleado": "Payroll: 1 employee",
  "Nómina: {n} empleados": "Payroll: {n} employees",
  "{amount} ADA de sueldos por {period}. Pagás a todo el equipo desde una sola pantalla.":
    "{amount} ADA in salaries per {period}. You pay the whole team from a single screen.",
  "Pagar la nómina →": "Pay the payroll →",
  "Armar la nómina →": "Build the payroll →",
  "Tu empresa": "Your company",
  "Borré la nómina de este navegador.": "I deleted the payroll from this browser.",

  // --------------------------------------------------------------- pause/resume
  "Pausar": "Pause",
  "Reanudar": "Resume",
  "Pausado": "Paused",
  "Al reanudar": "When resumed",
  "Revisá la pausa": "Review the pause",
  "Firmar y pausar": "Sign and pause",
  "Revisá la reanudación": "Review the resume",
  "Firmar y reanudar": "Sign and resume",
  "el reloj sigue desde donde quedó; el pago termina más tarde":
    "the clock continues from where it stopped; the payment ends later",
  "El trabajador conserva todo lo devengado y puede cobrarlo mientras está en pausa. Solo se frena el tiempo que falta fluir.":
    "The worker keeps everything accrued and can collect it while paused. Only the time left to flow is stopped.",
  "Pausaste el pago a {name}: el reloj quedó congelado":
    "You paused the payment to {name}: the clock is frozen",
  "el pago vuelve a fluir y termina más tarde por el tiempo pausado":
    "the payment flows again and ends later by the paused time",
  "El trabajador no pierde nada: el tiempo pausado se suma al final del pago.":
    "The worker loses nothing: the paused time is added at the end of the payment.",
  "Reanudaste el pago a {name}: volvió a fluir":
    "You resumed the payment to {name}: it flows again",
  "Congela el reloj. El trabajador conserva lo devengado y puede cobrarlo.":
    "Freezes the clock. The worker keeps what accrued and can collect it.",
  "Vuelve a fluir desde donde quedó; el final se corre por el tiempo pausado.":
    "Flows again from where it stopped; the end shifts by the paused time.",
  "Cobrar {amount}": "Collect {amount}",
  "Instalar {wallet}": "Install {wallet}",

  // ------------------------------------------------------------ native assets
  "Decimales del token": "Token decimals",
  "Nombre del token (texto o hex, opcional)": "Token name (text or hex, optional)",
  "{amount} (el costo de red se paga en ADA)":
    "{amount} (the network cost is paid in ADA)",
  "Token": "Token",
  " · nombre hex {hex}": " · hex name {hex}",
  " · sin nombre": " · unnamed",
  "El Policy ID tiene que tener 56 caracteres hex.":
    "The policy ID must be 56 hex characters.",
  "El nombre del token tiene que estar en hex (hasta 64 caracteres).":
    "The token name must be hex (up to 64 characters).",
  "Cómo se calcula la comisión ({fee} por pago, mínimo 1 ADA):":
    "How the fee is calculated ({fee} per payment, 1 ADA minimum):",
  "Pago de {amount} ADA → comisión {fee} ADA ({share} %{min})":
    "Payment of {amount} ADA → fee {fee} ADA ({share} %{min})",
  ", rige el mínimo": ", the minimum applies",

  // --------------------------------------------------------------- passport
  "Pasaporte de ingresos": "Income passport",
  "Ganado en el período": "Earned in the period",
  "Comprometido por las empresas": "Committed by employers",
  "Promedio mensual": "Monthly average",
  "{n} ({active} activos, {closed} cerrados)":
    "{n} ({active} active, {closed} closed)",
  "Empresas que le pagaron": "Employers that paid them",
  "{from} → {to} ({days} días)": "{from} → {to} ({days} days)",
  "Una constancia de lo que ganaste con Caudal, firmada con tu wallet. Sirve para mostrar ingresos (por ejemplo, para alquilar) sin recibos en papel: cualquiera puede comprobarla contra la cadena en ":
    "A record of what you earned with Caudal, signed with your wallet. Use it to show income (for rent, for example) without paper receipts: anyone can check it against the chain at ",
  "Verificar un pasaporte": "Verify a passport",
  ". Firmar no mueve fondos ni publica nada.":
    ". Signing moves no funds and publishes nothing.",
  "Modo privado: solo totales, sin el detalle de cada pago ni las direcciones de las empresas":
    "Private mode: totals only, without each payment's detail or the employers' addresses",
  "Esperando la firma…": "Waiting for the signature…",
  "Firmar y descargar": "Sign and download",
  "el recibo PDF": "the PDF receipt",
  "Generando…": "Generating…",
  "Descargar recibo PDF": "Download PDF receipt",
  "Todavía no recibiste pagos con Caudal.": "You haven't received Caudal payments yet.",
  "Listo: descargaste {file}. Compartilo con quien te lo pida.":
    "Done: you downloaded {file}. Share it with whoever asks for it.",
  "No hay conexión con la red.": "No connection to the network.",
  "Qué es Caudal": "What Caudal is",
  "DEMO · simulación local": "DEMO · local simulation",
  "Verificar": "Verify",
  "Subí o pegá el archivo que te pasó el trabajador. Comprobamos su firma, que sea de este contrato y recalculamos cada cifra desde la cadena. El archivo no sale de tu navegador.":
    "Upload or paste the file the worker gave you. We check its signature and that it belongs to this contract, and we recompute every figure from the chain. The file never leaves your browser.",
  "Archivo del pasaporte (.json)": "Passport file (.json)",
  "O pegá su contenido": "Or paste its content",
  "Pegá acá el contenido del archivo del pasaporte":
    "Paste the passport file content here",
  "Leyendo la cadena…": "Reading the chain…",
  "Pasaporte válido": "Valid passport",
  "No se puede confiar en este pasaporte": "This passport cannot be trusted",
  "Firmado por la wallet del trabajador": "Signed by the worker's wallet",
  "Es de este contrato y esta red ({net})": "It belongs to this contract and network ({net})",
  "Las cifras coinciden con la cadena": "The figures match the chain",
  "No coinciden con la cadena: {list}": "They do not match the chain: {list}",
  "Foto al {when}": "Snapshot at {when}",
  " · modo privado (solo totales)": " · private mode (totals only)",
  ". Cifras recalculadas desde la cadena:": ". Figures recomputed from the chain:",
  "← Volver a Caudal": "← Back to Caudal",
  "Caudal · Recibo de ingresos": "Caudal · Income receipt",
  "Emitido el {when}": "Issued on {when}",
  "Trabajador: {address}": "Worker: {address}",
  "{n} activos": "{n} active",
  "{n} cerrados": "{n} closed",
  "Generado por Caudal. Las cifras son recalculables desde la cadena de Cardano.":
    "Generated by Caudal. The figures are recomputable from the Cardano chain.",
  "termina en {value}": "ends in {value}",

  // ------------------------------------------------------- stat labels (app)
  "Te llega": "You receive",
  "Bloqueado en contratos": "Locked in contracts",
  "Disponible para trabajadores": "Available to workers",
  "Pagado": "Paid",
  "Pagos activos": "Active payments",
  "Bloqueado en el contrato": "Locked in the contract",
  "Fluyendo ahora": "Flowing now",
  "Comisiones cobradas": "Fees collected",
  "Bloqueado": "Locked",
  "Cargá a tu equipo desde un Excel o invitalos con un link, y pagá el período entero.":
    "Load your team from an Excel file or invite them with a link, and pay the whole period.",
  "Cancelaste el pago: {amount} a {name}, el resto volvió a vos":
    "You cancelled the payment: {amount} to {name}, the rest came back to you",
  "{job}: armando": "{job}: building",
  "{job}: firmá en tu wallet": "{job}: sign in your wallet",
  "{job}: esperando confirmación": "{job}: waiting for confirmation",

  // ------------------------------------------- demo data shown as concepts
  "Nómina · Semana": "Payroll · Week",
  "Nómina · Quincena": "Payroll · Fortnight",
  "Nómina · Mes": "Payroll · Month",
  "Albañilería · obra Belgrano": "Masonry · Belgrano site",
  "Pintura · obra Palermo": "Painting · Palermo site",
};

export type TVars = Record<string, string | number>;

/** Idioma activo (lo fija el provider antes de pintar). */
let activeLang: Lang = "es";
export const currentLang = (): Lang => activeLang;
export const setActiveLang = (lang: Lang): void => {
  activeLang = lang;
};

/** Traduce un texto y reemplaza sus `{marcadores}`. Sin entrada, deja el español. */
export function translate(text: string, lang: Lang, vars?: TVars): string {
  const out = lang === "es" ? text : (EN[text] ?? text);
  if (!vars) return out;
  return out.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}

/** `en-US` o `es-AR` para fechas y números. */
export const localeOf = (lang: Lang): string =>
  lang === "en" ? "en-US" : "es-AR";

/** Ruta de la app en el idioma pedido: `/app` → `/en/app`, `/` → `/en/`. */
export function localizePath(path: string, lang: Lang): string {
  if (lang === "es") return path;
  if (path === "/") return "/en/";
  if (path === "/en" || path.startsWith("/en/")) return path;
  return `/en${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * URL de esta misma página en el otro idioma, conservando `?demo` y el
 * fragmento (el código de invitación viaja ahí).
 */
export function otherLangHref(lang: Lang): string {
  if (typeof window === "undefined")
    return localizePath("/", lang === "es" ? "en" : "es");
  const path = window.location.pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  const target =
    lang === "en" ? localizePath(path, "es") : localizePath(path, "en");
  return `${target}${window.location.search}${window.location.hash}`;
}
