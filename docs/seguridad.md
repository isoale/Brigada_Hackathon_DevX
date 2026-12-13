# Seguridad

Resumen para evaluar Caudal sin leer el código. La especificación completa,
con cada regla del validador, está en [`spec/caudal.md`](../spec/caudal.md).

## Qué protege el contrato

Todo esto lo garantiza el validador on-chain (`on-chain/validators/caudal.ak`),
no la interfaz. Cada punto tiene pruebas negativas que intentan romperlo.

| Garantía | Cómo |
| --- | --- |
| Nunca paga de más | Lo cobrable es lo devengado hasta el límite inferior del rango de validez, redondeado hacia abajo; el último cobro es exacto. El contrato no confía en el reloj de nadie. |
| No se cobra dos veces | `withdrawn` solo sube y cada cobro tiene que retirar algo. Una transacción no puede tocar dos pagos (sin doble satisfacción). |
| Solo firma quien corresponde | Cobra solo el trabajador; cancela solo la empresa. |
| No hay pagos falsos | Cada pago lleva un NFT único que solo se acuña junto a un datum y un valor válidos. Un UTxO parecido sin NFT nunca se gasta como pago. |
| El valor se conserva exacto | El UTxO del pago tiene exactamente depósito + saldo + NFT. No entran tokens basura ni sale nada de más. |
| Cancelar no puede estafar al trabajador | La cancelación usa el límite superior del rango de validez: la empresa no puede fecharla hacia atrás para pagar menos. Lo ganado va al trabajador en la misma transacción. |
| La pausa no retiene sueldos | Cobrar y cancelar no leen Settings: funcionan aunque el protocolo esté en pausa o Settings esté mal configurado. |
| La comisión tiene tope | `max_fee_bps` (1 %) es un parámetro fijo del script. Ni el admin puede pasarlo. La comisión de un pago queda fija al crearlo. |

Lista completa de invariantes (I1–I18): [`spec/caudal.md` §6](../spec/caudal.md#6-invariants).

## La clave de administración

Hoy la autoridad de Settings es **una sola clave**, con un time-lock de 24 h
entre proponer y aplicar.

| Puede | No puede |
| --- | --- |
| Pausar la creación de pagos nuevos (y reanudarla) | Mover, congelar ni retener los fondos de ningún pago |
| Cambiar la comisión de creación, hasta el 1 % | Subir la comisión por encima del 1 % ni cambiar la de un pago ya creado |
| Proponer cambios, visibles en la cadena 24 h antes de aplicarse | Aplicar un cambio sin esperar el time-lock |
| | Impedir que el trabajador cobre o que la empresa cancele |

No es multifirma. Pasar a una autoridad de varias firmas (por ejemplo 2 de 3)
no cambia el código del validador, porque la contracts-library acepta una
credencial de script como autoridad. Pero las autoridades son parámetros de
Settings: cambiarlas implica lanzar un Settings nuevo y eso da direcciones de
contrato nuevas (un redespliegue). Está en el roadmap, no implementado.

## Revisión de seguridad interna (red team)

En diciembre de 2026 hicimos una revisión interna del contrato (no es una
auditoría formal externa). No encontró forma de robar fondos. Encontró 1
hallazgo medio y 5 bajos, todos corregidos y con pruebas `audit_*`:

| # | Severidad | Hallazgo | Corrección |
| --- | --- | --- | --- |
| M1 | Media | Pausar (o un Settings mal formado) congelaba sueldos ya devengados | Cobrar ya no lee Settings |
| B1 | Baja | El time-lock de gobernanza era 0 por defecto | `settings-init` usa 24 h; la app muestra los cambios pendientes |
| B2 | Baja | Direcciones mal formadas podían crear pagos imposibles de cerrar | Crear valida direcciones y activo |
| B3 | Baja | Pagos sin etiqueta permitían doble satisfacción con otros contratos | Los pagos llevan el id del stream como datum |
| B4 | Baja | La comisión se redondeaba a 0 en pagos muy chicos | La comisión redondea hacia arriba |
| B5 | Baja | Pagos con credencial de stake eran válidos pero invisibles en la app | Crear exige la dirección del script sin stake |

Una segunda pasada de red team (11-dic, 30 ataques con test) tampoco encontró
forma de robar fondos. Sus 4 hallazgos están corregidos, con pruebas
`redteam_*`:

| # | Severidad | Hallazgo | Corrección |
| --- | --- | --- | --- |
| R1 | Baja-media | Un trabajador que fuera un script podía perder el pago de una cancelación | Quien paga y quien cobra tienen que ser billeteras normales (I17) |
| R2 | Baja | Un script con una rama withdraw permisiva dejaba cobrar o cancelar a cualquiera | Igual que R1 (I17) |
| R3 | Baja | Crear no pedía la firma de quien paga: se podía crear un pago "de" otra empresa | Crear exige la firma de quien paga (I18) |
| R4 | Baja | Se aceptaba el propio contrato como parte: un pago que nadie puede cobrar | Igual que R1 (I17) |

## Pruebas

- 138 pruebas del contrato (`aiken check`): las 71 originales, 8 del red team, 33 de stress (`st_*`, ver abajo), 13 de pausa/reanudación (v2),
  8 de propiedades con fuzz (nunca se cobra más de lo devengado, cobrado +
  pagado al cancelar + reembolso = total, lo devengado nunca baja con el
  tiempo) y 5 de doble satisfacción con varios pagos en una transacción.
  Entre las originales: cobro por un tercero,
  cobrar el futuro, continuación con otro datum o con tokens basura, dos pagos
  en una transacción, NFT falso, cancelación retroactiva y todo el
  comportamiento de pausa.
- 41 pruebas off-chain (incluye ~357.000 casos aleatorios de la matemática,
  la comisión, los IDs de pago y los datums) y 24 del frontend.
- Un recorrido completo en un devnet Yaci que levanta y baja `just test`.
- **Ataques reales en el devnet** (`off-chain/src/attack.integration.test.ts`):
  25 transacciones hostiles firmadas y enviadas al nodo, todas rechazadas:
  cobrar de más, cobrar "el futuro", un extraño que cobra o cancela con su
  propia firma, cancelar pagando de menos, cancelar 2 pagos con un solo
  desembolso (doble satisfacción), cancelar sin quemar el NFT, crear sin pagar
  la comisión, crear un pago "prepago" o a nombre de otra empresa, gastar un
  UTxO falso sin NFT y acuñar un NFT falso. Del contrato v2 (pausa por pago),
  10 más: el trabajador pausa o reanuda, pausar sacando fondos o cambiando el
  destinatario, antedatar la pausa, pausar dos veces, reanudar sin pausa,
  inflar el tiempo pausado, fechar la reanudación en el futuro y cobrar en
  pausa como si no lo estuviera. Después, un cobro y una
  cancelación legítimos funcionan y se crean y cobran 10 pagos seguidos.
- Fuzz intensivo (13-dic): las 8 propiedades con 20.000 casos cada una y las
  12 propiedades `st_*` con 5.000 cada una (220.000 casos), sin fallas.
- Salida real de las pruebas: [test-evidence.md](test-evidence.md).
- Transacciones reales en Preprod (crear, cobrar, cancelar): [README](../README.md#prueba-real-en-preprod-11-dic-2026).

## La app web

- Nunca pide ni guarda frases semilla. Firma siempre la wallet (CIP-30).
- Antes de cada firma muestra red, acción, monto, destinatario y costo. Si el
  costo de red no se puede leer, no deja firmar.
- La portada solo lee la cadena: no firma ni mueve fondos.
- La nómina y los contactos quedan solo en el navegador.
- El CSV exportado neutraliza celdas que empiezan con `=`, `+`, `-` o `@`, así
  un nombre malicioso no se ejecuta como fórmula en Excel o Sheets.
- Cabeceras de seguridad en Vercel: no se puede embeber en un iframe ajeno
  (clickjacking), `nosniff`, `Referrer-Policy` y `Permissions-Policy`.
- Los pagos en tokens nativos muestran el nombre del token, su policy completa
  y el monto con los decimales que indica quien paga, antes de firmar.
- En la revisión antes de firmar, el total suma exacto sus partes (monto,
  comisión, depósito y costo de red, hasta el último lovelace).

### Dependencias del frontend (npm audit)

`npm audit --omit=dev` en `frontend/` reporta **4 vulnerabilidades moderadas**
(ninguna alta ni crítica), todas en la misma cadena:
`astro → svgo → css-select → css-what` (GHSA-4x64-245j-54h4,
GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff). Son del optimizador de SVG que
Astro usa **al compilar**: el sitio publicado es HTML/JS estático y no procesa
CSS ni SVG que mande un usuario, así que no hay forma de explotarlas desde la
web. El arreglo que propone npm (`npm audit fix --force`) cambia la versión de
Astro y puede romper el build, por eso no lo aplicamos antes del cierre. El CI
corre `npm audit --audit-level=high` y falla ante cualquier vulnerabilidad alta
o crítica. El off-chain no tiene vulnerabilidades altas ni críticas.

## Límites conocidos

- Un activo por pago.
- Quien paga y quien cobra tienen que ser billeteras normales: los pagos a
  multifirmas o DAOs quedan para una versión siguiente del contrato.
- Una firma por empleado al pagar la nómina (un pago por transacción).
- Lo que está en la cadena es público: montos, fechas y direcciones.
- Sin auditoría formal externa todavía.
