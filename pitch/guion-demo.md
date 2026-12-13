# Guion de la demo de Caudal (3 minutos)

**Empezar por la portada** (brigada-hackathon-dev-x.vercel.app) y mostrar los dos caminos:
«Abrir la app en Cardano Preprod» es la versión real con wallet; «Probar la demo» es la simulación sin wallet.

## Demo sin wallet
| Minuto | Qué hacer | Qué decir |
| --- | --- | --- |
| 0:00 | Probar la demo → «Entrar como Empresa» | «Esta es La Constructora SRL, con 11 empleados y 7 pagos que fluyen en tiempo real.» |
| 0:20 | En «Crear pago», mostrar la tarjeta «Cómo se calcula la comisión» | «La comisión se ve antes de firmar: 0,3 % por pago con mínimo de 1 ADA. En 1.000 ADA son 3 ADA; en 100 o 20 ADA rige el mínimo.» |
| 0:30 | Ir a Nómina | «El equipo se carga desde Excel, CSV o pegando celdas, y vemos el costo del período antes de pagar.» |
| 1:00 | Cambiar a Martín Gómez en la barra lateral | «Del otro lado, Martín tiene dos pagos y ve su saldo subir cada segundo.» |
| 1:30 | «Cobrar todo» → revisar → firmar | «Revisa red, monto y costo de red antes de firmar. Cobró lo ganado; el pago sigue con el resto.» |
| 2:10 | Volver a la empresa → «Cancelar pago» | «Lo ganado va al trabajador y el resto, con el depósito, vuelve a la empresa.» |
| 2:40 | Abrir /pasaporte | «Cualquiera, por ejemplo un propietario, verifica lo que ganó el trabajador contra la cadena.» |
| 2:55 | Cierre | «Todo esto también corre en Preprod con wallet real.» |

## Versión real en Preprod (con Lace)
**Preparar antes de la llamada**
- En Lace, red **Preprod**, dos cuentas: **Empresa** y **Trabajador**.
- tADA del faucet para las dos (al Trabajador unos 5 tADA para el costo de red).
- Para el rol de admin: restaurar en Lace, como wallet aparte, la **clave de administración** (la que lanzó Settings). **Nunca mostrar ni pegar sus palabras en pantalla ni en ninguna web.**

**En vivo**
1. **Empresa:** conectar la cuenta Empresa en «Abrir la app» → «Crear pago» con la dirección del Trabajador, 20 ADA y 1 hora → mostrar la revisión (red, monto, destinatario, comisión, depósito, costo de red) → firmar. En unos 20 s aparece en «Pagos en curso».
2. **Trabajador:** cambiar a la cuenta Trabajador en Lace y recargar → el saldo sube cada segundo → «Cobrar» → firmar.
3. **Admin:** el rol solo aparece si la wallet conectada es la clave de administración. Mostrar «Proponer pausa»: queda anunciada en la cadena y **recién se puede aplicar 24 h después**. Cobrar y cancelar siguen funcionando aunque haya pausa.

## Respaldo
Si falla la red: pasar `caudal-demo-respaldo.mp4` (94 s, con subtítulos; incluye la tarjeta de cálculo de la comisión).

## Mensaje central (para abrir la llamada)
Caudal es para **pymes y agencias que pagan a contratistas por semana o por proyecto**. La empresa bloquea el monto acordado una vez, el contratista cobra lo devengado cuando quiere y el contrato aplica las reglas de pago y cancelación. No reemplazamos una nómina legal ni prometemos cumplimiento laboral automático.

## Preguntas difíciles y cómo responderlas
**«¿Por qué una empresa usaría Caudal en vez de una planilla y una transferencia?»**
La planilla registra, Caudal ejecuta. Los pagos parciales se liberan solos según reglas que cualquiera puede verificar: no hay que recalcular anticipos ni discutir el saldo, y al cancelar se liquida lo devengado en la misma operación. Reconocer el costo: unos 0,4 ADA de red por operación más la comisión.

**«¿Los pagos son privados?»**
No. En Cardano los montos, las fechas y las direcciones son públicos. La app guarda nombres y datos de la nómina solo en el navegador de cada uno, pero la cadena es pública. No es una nómina confidencial.

**«¿El mínimo de 1 ADA no espanta a los pagos chicos?»**
Sí, y lo mostramos antes de firmar: en 20 ADA es un 5 % efectivo, en 100 ADA un 1 %, desde ~334 ADA el 0,30 %. Existe porque una salida de Cardano no puede llevar menos. La propuesta (todavía hipótesis) es un plan mensual para empresas con tarifa por pago más baja o sin mínimo.

**«¿Tienen clientes?»**
Todavía no. Lo validado es la tecnología (app pública, ciclo real en Preprod). El próximo paso son entrevistas con pymes y contratistas y un piloto; por eso pedimos acceso a empresas piloto.

**«¿Quién controla el protocolo?»**
Hoy una sola clave, no una multifirma. Puede pausar pagos nuevos y cambiar la comisión con 24 h de aviso y un tope de 1 %. No puede mover fondos ni impedir que el contratista cobre. La multifirma 2 de 3 está en el roadmap.

**«¿Qué tan seguro es?»**
Tres revisiones internas, ninguna forma de robar, congelar o desviar fondos. El 13-dic: más de 575.000 casos aleatorios sin fallas y 15 ataques reales enviados a un nodo, los 15 rechazados. Es revisión interna, no una auditoría externa: esa es parte del pedido.

**«¿El pasaporte de ingresos sirve para un crédito?»**
Es evidencia verificable de pagos recibidos, recalculada desde la cadena. No es una garantía de crédito ni de que un tercero la acepte.

**«¿Paga en stablecoins?»**
El contrato ya acepta tokens nativos y la app los agregó; falta validar montos y decimales en la pantalla de firma antes de usarlo con una stablecoin.
