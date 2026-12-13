# Evidencia de pruebas

> **Contrato v2 (pausa por pago), punta final 13-dic:** CI verde en
> [todas las corridas](https://github.com/isoale/Brigada_Hackathon_DevX/actions/workflows/ci.yml)
> desde ed66489. Corrida local: 138 tests Aiken (2.613 checks, 0 errores),
> 41 tests off-chain + 2 de devnet, 24 del frontend, 5 de navegador
> (Playwright) y 25 ataques reales en devnet, todos rechazados (15 originales
> + 10 de pausa/reanudación). Fuzz extra: 16.000 casos `prop_*` y 15.000 de
> pausa/reanudación, 0 fallas. La salida detallada de abajo es de la corrida
> anterior sobre a923071 (contrato v1).

Salida real de las pruebas sobre el commit **a923071** (13-dic-2026), corridas
contra un devnet Yaci local con `CARDANO_INIT_REQUIRE_DEVNET=1`: si el devnet
no responde, la integración falla en vez de saltearse. Para reproducirla:
`just test` (levanta un devnet efímero; el puerto 8080 tiene que estar libre).

El CI de GitHub corre lo mismo en cada push:
[checks de a923071](https://github.com/isoale/Brigada_Hackathon_DevX/commit/a923071/checks)
· [todas las corridas](https://github.com/isoale/Brigada_Hackathon_DevX/actions/workflows/ci.yml).

Resumen (corrida de a923071, contrato v1): 125 tests Aiken, 37 tests off-chain (con ~357.000 casos aleatorios),
24 tests del frontend, e2e completo en devnet y 15 ataques reales en devnet,
todos rechazados. El fuzz intensivo (220.000 casos) y el informe de stress
están en [seguridad.md](seguridad.md#pruebas).

```text
## commit: a923071 · 2026-12-13T12:24:24Z
### 1. on-chain: aiken build + aiken check
      Summary 0 errors, 0 warnings
      Summary 2600 checks, 0 errors, 0 warnings
tests en caudal.ak: 125
### 2. off-chain: typecheck + unit/property tests
Bundled 3 validators from blueprint.
tsc OK
 ✓ src/passport.test.ts (9 tests) 50ms
 ✓ src/history.test.ts (6 tests) 19ms
 ✓ src/stream.test.ts (10 tests) 161ms
 ✓ src/settings.test.ts (6 tests) 61ms
 ✓ src/stress.property.test.ts (6 tests) 11132ms
 Test Files  5 passed | 2 skipped (7)
      Tests  37 passed | 2 skipped (39)
### 3. frontend: unit tests + production build
# tests 24
# pass 24
# fail 0
12:26:08 [build] ✓ Completed in 1.43s.
12:26:08 [build] Complete!
### 4. devnet smoke test (devnet/integration.test.mjs)
✓ Indexer serving the chain (latest block: hash=99b76888792d4c896838f3c5ef51f6329feebb54d038676b82ffc091ac0c1ad9, height=165, slot=1957).
Devnet integration smoke test passed.
### 5. off-chain e2e en devnet Yaci (stream.integration.test.ts)
| Operation | Fee (ADA) | Memory | CPU steps | Size (bytes) |
| Settings: launch | 0.310501 | 122737 | 44845068 | 3185 |
| Create (100 ADA stream) | 0.440819 | 410657 | 145052985 | 5605 |
| Claim (partial) | 0.417983 | 218170 | 83679396 | 5439 |
| Create (short stream) | 0.440819 | 410657 | 145052985 | 5605 |
| Final claim (closes, burns NFT) | 0.408072 | 191934 | 65466297 | 5278 |
| Pause: propose | 0.312902 | 135537 | 52043559 | 3211 |
| Pause: apply | 0.310160 | 118606 | 45250219 | 3182 |
| Claim while paused | 0.415116 | 206762 | 77446018 | 5399 |
| Cancel (closes, burns NFT) | 0.408050 | 191649 | 65383372 | 5278 |
 ✓ src/stream.integration.test.ts (1 test) 228642ms
   ✓ Caudal on a Yaci devnet > streams, claims, closes on the final claim, pauses (claims still work), and cancels 228641ms
      Tests  1 passed (1)
### 6. ataques reales en devnet Yaci (attack.integration.test.ts)
| Ataque | Resultado | Detalle |
| Claim: cobrar 50 ADA más de lo acumulado | rechazada ✅ | spend: script evaluation failed: Spend[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent bud |
| Claim: fechar la tx 10 min en el futuro | rechazada ✅ | the ledger refused the transaction, and no delivery of it by this object may have gone through; the provider does not find the transaction,  |
| Claim: un extraño firma y cobra | rechazada ✅ | 1 key(s) the transaction needs have not signed it: 8dcd742ad82ff22f99799a8397e1eb2116a816a192533d7561310524 (guard); sign it, or add witness |
| Claim: extraño con SU firma, plata a su billetera | rechazada ✅ | spend: script evaluation failed: Spend[1] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent bud |
| Cancel: extraño con SU firma se lleva el resto | rechazada ✅ | spend: script evaluation failed: Spend[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent bud |
| Claim: el empleador cobra su propio stream | rechazada ✅ | 1 key(s) the transaction needs have not signed it: 8dcd742ad82ff22f99799a8397e1eb2116a816a192533d7561310524 (guard); sign it, or add witness |
| Cancel: pagar 1 ADA menos al trabajador | rechazada ✅ | spend: script evaluation failed: Spend[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent bud |
| Cancel: 2 streams con un solo pago (doble satisfacción) | rechazada ✅ | spend: script evaluation failed: Spend[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent bud |
| Cancel: sin quemar el NFT del stream | rechazada ✅ | spend: script evaluation failed: Spend[0] failed: Builtin error: TailList Apply(Force(Builtin(TailList)), Const(List(Apply(Apply(ProtoPair,D |
| Cancel: un extraño cancela el stream | rechazada ✅ | 1 key(s) the transaction needs have not signed it: 1a16dad135ecd64f768eab828da06000e2589e4b5229ad810320c3fe (guard); sign it, or add witness |
| Create: sin pagar la comisión | rechazada ✅ | mint: script evaluation failed: Mint[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent budge |
| Create: datum con withdrawn preseteado y menos fondos | rechazada ✅ | mint: script evaluation failed: Mint[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent budge |
| Create: stream que figura pagado por otro (sin su firma) | rechazada ✅ | mint: script evaluation failed: Mint[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent budge |
| Claim: UTxO falso sin NFT en la dirección del script | rechazada ✅ | spend: script evaluation failed: Spend[0] failed: Builtin error: TailList Apply(Force(Builtin(TailList)), Const(List(Apply(Apply(ProtoPair,D |
| Mint: acuñar un NFT de stream con el redeemer Close | rechazada ✅ | mint: script evaluation failed: Mint[0] failed: Error evaluated script: 54a2b2ba351c3d58b54dc1aef311dacd18089c3e8765cbcb32c2a4bc spent budge |
| CONTROL: claim legítimo | aceptada ✅ | 8333333 lovelace |
| CONTROL: cancel legítimo | aceptada ✅ | 75000000 lovelace al trabajador |
| CARGA: 10 creates + 10 claims | ok ✅ | create 2.2 s/tx, claim 2.1 s/tx, cobrado 44500015 |
 ✓ src/attack.integration.test.ts (1 test) 79301ms
   ✓ Caudal: ataques en devnet > rechaza todas las transacciones hostiles y aguanta carga 79300ms
      Tests  1 passed (1)
## done 2026-12-13T12:31:19Z
```
