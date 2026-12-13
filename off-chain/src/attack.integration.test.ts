// ATAQUES REALES contra un devnet Yaci local (13-dic). Cada ataque arma una tx
// hostil a mano (mismas piezas que stream.ts) y verifica que el nodo / el
// evaluador de scripts la RECHAZA, y que el estado on-chain no cambió.
import { existsSync } from "node:fs";
import { config as loadDotenv } from "dotenv";
import {
  type BuiltTx, guard, MeshWallet, mConStr0, mConStr1, mConStr2, mConStr3, mint, output, type PartEntry,
  referenceInput, spend, TxBuilder, validity, YaciProvider,
} from "@meshsdk/core";
import { describe, expect, it } from "vitest";
import { hasBundledBlueprint, LANGUAGE_VERSION } from "./contract.js";
import { caudalParamsFor, type CaudalDeployment } from "./deployment.js";
import { resolveNetwork, waitForTx } from "./node.js";
import { chainTime, launchSettings } from "./settings.js";
import { accrued, CaudalContract, creationFee, streamDatumData, streamTokenName, type Stream } from "./stream.js";

for (const path of ["../.env", ".env.local", ".env"]) if (existsSync(path)) loadDotenv({ path, override: false });
const indexerUrl = (process.env.INDEXER_URL ?? "").trim();
const adminUrl = (process.env.YACI_ADMIN_URL ?? "http://localhost:10000").trim();
const canRun = indexerUrl !== "" && hasBundledBlueprint();
const LOAD_N = Number(process.env.LOAD_N ?? 10);
const log = (m: string) => process.stderr.write(`[${new Date().toISOString().slice(11,19)}] ${m}\n`);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tag = (id: string) => ({ type: "inline" as const, data: { type: "Mesh" as const, content: id } });

async function poll<T>(fn: () => Promise<T>, ok: (v: T) => boolean, tries = 90): Promise<T> {
  let last!: T;
  for (let i = 0; i < tries; i++) { last = await fn(); if (ok(last)) return last; await wait(1000); }
  throw new Error("timeout");
}

(canRun ? describe : describe.skip)("Caudal: ataques en devnet", () => {
  it("rechaza todas las transacciones hostiles y aguanta carga", async () => {
    const provider = new YaciProvider(indexerUrl, adminUrl);
    const topup = async (address: string, ada: string, n: number) => {
      for (let a = 1; ; a++) {
        try { await provider.addressTopup(address, ada); break; } catch (e) { if (a >= 6) throw e; await wait(3000 * a); }
      }
      await poll(() => provider.fetchAddressUTxOs(address), (u) => u.length >= n);
    };
    const newWallet = async () => {
      const brewed = MeshWallet.brew();
      const words = Array.isArray(brewed) ? brewed : String(brewed).split(" ");
      const wallet = new MeshWallet({ networkId: 0, fetcher: provider, submitter: provider, key: { type: "mnemonic", words } });
      await wallet.init();
      const address = await wallet.getChangeAddress();
      log("fondeando " + address.slice(0, 20));
      await topup(address, "10", 1);
      await topup(address, "20000", 2);
      return { wallet, address, words };
    };
    const employer = await newWallet();
    const worker = await newWallet();
    const attacker = await newWallet();
    const treasury = (await newWallet()).address;

    const network = await resolveNetwork(
      { network: "preprod", networkId: 0, provider: { kind: "yaci", url: indexerUrl, adminUrl }, mnemonic: employer.words },
      provider,
    );
    const launch = await launchSettings({ provider, wallet: employer.wallet, network, applyDelay: 0, config: { paused: false, feeBps: 30 } });
    await launch.built.sign(); await launch.built.submit(); await waitForTx(provider, launch.built.txHash);
    const deployment: CaudalDeployment = { network: "devnet", settings: launch.deployment, treasury, maxFeeBps: 100, minDeposit: "3000000" };
    const params = caudalParamsFor(deployment, 0);
    const as = (w: MeshWallet) => new CaudalContract({ provider, network, wallet: w, params });
    const E = as(employer.wallet), W = as(worker.wallet), A = as(attacker.wallet);
    const script = { code: E.scriptCode, version: LANGUAGE_VERSION };
    const builder = new TxBuilder({ network, provider });
    const results: { ataque: string; resultado: string; detalle: string }[] = [];

    const submitOk = async (b: BuiltTx) => { await b.sign(); await b.submit(); await waitForTx(provider, b.txHash); };
    /** Builds (and if it builds, signs+submits) a hostile tx. Must fail. */
    const attack = async (name: string, make: () => Promise<BuiltTx>) => {
      log("ataque: " + name);
      try {
        const b = await make();
        await b.sign();
        await b.submit();
        results.push({ ataque: name, resultado: "ACEPTADA ⚠️", detalle: b.txHash });
      } catch (e) {
        const msg = String((e as Error)?.message ?? e).replace(/\s+/g, " ").slice(0, 140);
        // Un error de JS al ARMAR la tx no prueba nada sobre el contrato: la
        // tx nunca llegó al nodo. Se marca como fallo del test.
        const local = /Cannot convert|TypeError|is not a function|is not defined|undefined/.test(msg);
        results.push({ ataque: name, resultado: local ? "NO PROBADA (error de armado) ❌" : "rechazada ✅", detalle: msg });
      }
    };
    const create = async (total: bigint, durMs: number) => {
      log("create " + total);
      const now = await chainTime(provider);
      const { built, id } = await E.createStream({ recipient: worker.address, total, start: now, end: now + durMs });
      await submitOk(built);
      return poll(() => E.getStream(id), (s) => s !== undefined) as Promise<Stream>;
    };

    // Dos streams de 1000 ADA a 30 min.
    const s1 = await create(1_000_000_000n, 1_800_000);
    const s2 = await create(1_000_000_000n, 1_800_000);
    const s3 = await create(1_000_000_000n, 1_800_000);
    await wait(8_000);

    // 1. Cobrar de más: el trabajador se lleva lo acumulado + 50 ADA.
    await attack("Claim: cobrar 50 ADA más de lo acumulado", async () => {
      const at = await chainTime(provider);
      const nw = accrued(s1.datum.total, s1.datum.start, s1.datum.end, at) + 50_000_000n;
      const lov = BigInt(s1.utxo.output.amount.find((a) => a.unit === "lovelace")!.quantity);
      const parts: PartEntry[] = [
        spend.plutus({ utxo: s1.utxo, script, redeemer: { data: mConStr0([]) } }),
        output({ address: E.scriptAddress, value: { lovelace: lov - (nw - s1.datum.withdrawn), [E.policyId + s1.id]: 1n },
          datum: { type: "inline", data: streamDatumData({ ...s1.datum, withdrawn: nw }) } }),
        validity({ from: at, until: at + 120_000 }),
        guard.pubKey({ address: worker.address }),
      ];
      return builder.build(parts, { payer: worker.wallet });
    });

    // 2. Cobrar "el futuro": lower bound adelantado 10 min (el ledger no deja).
    await attack("Claim: fechar la tx 10 min en el futuro", async () => {
      const at = (await chainTime(provider)) + 600_000;
      return (await W.claim(s1, at)).built;
    });

    // 3. Un tercero cobra con su firma y se queda el dinero.
    await attack("Claim: un extraño firma y cobra", async () => (await A.claim(s1)).built);

    // 3b. Un extraño se pone a sí mismo como firmante requerido (firma válida
    //     propia) y manda lo acumulado a su billetera: lo debe frenar el script.
    await attack("Claim: extraño con SU firma, plata a su billetera", async () => {
      const at = await chainTime(provider);
      const nw = accrued(s1.datum.total, s1.datum.start, s1.datum.end, at);
      const lov = BigInt(s1.utxo.output.amount.find((a) => a.unit === "lovelace")!.quantity);
      return builder.build([
        spend.plutus({ utxo: s1.utxo, script, redeemer: { data: mConStr0([]) } }),
        output({ address: E.scriptAddress, value: { lovelace: lov - (nw - s1.datum.withdrawn), [E.policyId + s1.id]: 1n },
          datum: { type: "inline", data: streamDatumData({ ...s1.datum, withdrawn: nw }) } }),
        output({ address: attacker.address, value: { lovelace: nw - s1.datum.withdrawn } }),
        validity({ from: at, until: at + 120_000 }),
        guard.pubKey({ address: attacker.address }),
      ], { payer: attacker.wallet });
    });
    await attack("Cancel: extraño con SU firma se lleva el resto", async () => {
      const at = await chainTime(provider);
      const until = at + 120_000;
      const owed = accrued(s1.datum.total, s1.datum.start, s1.datum.end, until);
      return builder.build([
        spend.plutus({ utxo: s1.utxo, script, redeemer: { data: mConStr1([]) } }),
        mint.plutus({ script, redeemer: { data: mConStr1([]) }, assets: { [s1.id]: -1n } }),
        validity({ from: at, until }),
        guard.pubKey({ address: attacker.address }),
        output({ address: worker.address, value: { lovelace: owed }, datum: tag(s1.id) }),
      ], { payer: attacker.wallet });
    });

    // 4. Sender intenta cobrar el stream (no es el destinatario).
    await attack("Claim: el empleador cobra su propio stream", async () => (await E.claim(s1)).built);

    // 5. Cancelar pagando 1 ADA menos al trabajador.
    await attack("Cancel: pagar 1 ADA menos al trabajador", async () => {
      const at = await chainTime(provider);
      const until = at + 120_000;
      const owed = accrued(s1.datum.total, s1.datum.start, s1.datum.end, until) - s1.datum.withdrawn;
      const parts: PartEntry[] = [
        spend.plutus({ utxo: s1.utxo, script, redeemer: { data: mConStr1([]) } }),
        mint.plutus({ script, redeemer: { data: mConStr1([]) }, assets: { [s1.id]: -1n } }),
        validity({ from: at, until }),
        guard.pubKey({ address: employer.address }),
        output({ address: worker.address, value: { lovelace: owed - 1_000_000n }, datum: tag(s1.id) }),
      ];
      return builder.build(parts, { payer: employer.wallet });
    });

    // 6. Cancelar DOS streams pagando una sola vez (doble satisfacción).
    await attack("Cancel: 2 streams con un solo pago (doble satisfacción)", async () => {
      const at = await chainTime(provider);
      const until = at + 120_000;
      const owed = accrued(s1.datum.total, s1.datum.start, s1.datum.end, until);
      const parts: PartEntry[] = [
        spend.plutus({ utxo: s1.utxo, script, redeemer: { data: mConStr1([]) } }),
        spend.plutus({ utxo: s2.utxo, script, redeemer: { data: mConStr1([]) } }),
        mint.plutus({ script, redeemer: { data: mConStr1([]) }, assets: { [s1.id]: -1n, [s2.id]: -1n } }),
        validity({ from: at, until }),
        guard.pubKey({ address: employer.address }),
        output({ address: worker.address, value: { lovelace: owed }, datum: tag(s1.id) }),
      ];
      return builder.build(parts, { payer: employer.wallet });
    });

    // 7. Cancel sin quemar el NFT (llevarse el NFT a la billetera).
    await attack("Cancel: sin quemar el NFT del stream", async () => {
      const at = await chainTime(provider);
      const until = at + 120_000;
      const owed = accrued(s1.datum.total, s1.datum.start, s1.datum.end, until);
      const parts: PartEntry[] = [
        spend.plutus({ utxo: s1.utxo, script, redeemer: { data: mConStr1([]) } }),
        validity({ from: at, until }),
        guard.pubKey({ address: employer.address }),
        output({ address: worker.address, value: { lovelace: owed }, datum: tag(s1.id) }),
      ];
      return builder.build(parts, { payer: employer.wallet });
    });

    // 8. Un extraño cancela (firma propia) y se lleva el resto.
    await attack("Cancel: un extraño cancela el stream", async () => (await A.cancel(s1)).built);

    // 9. Crear un stream sin pagar la comisión a la tesorería.
    await attack("Create: sin pagar la comisión", async () => {
      const cfg = await E.settings();
      const { utxos, changeAddress } = await builder.readPayer(employer.wallet);
      const seed = utxos[0]!;
      const id = streamTokenName(seed);
      const now = await chainTime(provider);
      const d = { sender: changeAddress, recipient: worker.address, assetPolicy: "", assetName: "", total: 100_000_000n,
        start: now, end: now + 600_000, withdrawn: 0n, deposit: 3_000_000n, pausedSince: 0, pausedTotal: 0 };
      return builder.build([
        spend.pubKey({ utxo: seed }),
        mint.plutus({ script, redeemer: { data: mConStr0([mConStr0([seed.txHash, seed.outputIndex])]) }, assets: { [id]: 1n } }),
        output({ address: E.scriptAddress, value: { lovelace: 103_000_000n, [E.policyId + id]: 1n }, datum: { type: "inline", data: streamDatumData(d) } }),
        referenceInput({ utxo: cfg.utxo }),
        guard.pubKey({ address: changeAddress }),
      ], { payer: employer.wallet });
    });

    // 10. Crear un stream "prepago" con withdrawn != 0 y menos fondos.
    await attack("Create: datum con withdrawn preseteado y menos fondos", async () => {
      const cfg = await E.settings();
      const { utxos, changeAddress } = await builder.readPayer(employer.wallet);
      const seed = utxos[0]!;
      const id = streamTokenName(seed);
      const now = await chainTime(provider);
      const d = { sender: changeAddress, recipient: worker.address, assetPolicy: "", assetName: "", total: 100_000_000n,
        start: now, end: now + 600_000, withdrawn: 90_000_000n, deposit: 3_000_000n, pausedSince: 0, pausedTotal: 0 };
      return builder.build([
        spend.pubKey({ utxo: seed }),
        mint.plutus({ script, redeemer: { data: mConStr0([mConStr0([seed.txHash, seed.outputIndex])]) }, assets: { [id]: 1n } }),
        output({ address: E.scriptAddress, value: { lovelace: 13_000_000n, [E.policyId + id]: 1n }, datum: { type: "inline", data: streamDatumData(d) } }),
        output({ address: treasury, value: { lovelace: 1_000_000n } }),
        referenceInput({ utxo: cfg.utxo }),
        guard.pubKey({ address: changeAddress }),
      ], { payer: employer.wallet });
    });

    // 11. Crear un stream "en nombre de" otro (sender = trabajador, firma el atacante).
    await attack("Create: stream que figura pagado por otro (sin su firma)", async () => {
      const cfg = await E.settings();
      const { utxos } = await builder.readPayer(attacker.wallet);
      const seed = utxos[0]!;
      const id = streamTokenName(seed);
      const now = await chainTime(provider);
      const d = { sender: employer.address, recipient: attacker.address, assetPolicy: "", assetName: "", total: 10_000_000n,
        start: now, end: now + 600_000, withdrawn: 0n, deposit: 3_000_000n, pausedSince: 0, pausedTotal: 0 };
      return builder.build([
        spend.pubKey({ utxo: seed }),
        mint.plutus({ script, redeemer: { data: mConStr0([mConStr0([seed.txHash, seed.outputIndex])]) }, assets: { [id]: 1n } }),
        output({ address: E.scriptAddress, value: { lovelace: 13_000_000n, [E.policyId + id]: 1n }, datum: { type: "inline", data: streamDatumData(d) } }),
        output({ address: treasury, value: { lovelace: 1_000_000n } }),
        referenceInput({ utxo: cfg.utxo }),
      ], { payer: attacker.wallet });
    });

    // 12. UTxO falso: el atacante deposita en el script un datum que lo nombra
    //     destinatario (sin NFT) junto a fondos ajenos... y trata de cobrarlo.
    const fake = await builder.build(
      output({ address: E.scriptAddress, value: { lovelace: 20_000_000n },
        datum: { type: "inline", data: streamDatumData({ ...s1.datum, recipient: attacker.address }) } }),
      { payer: attacker.wallet },
    );
    await submitOk(fake);
    const fakeUtxo = (await poll(() => provider.fetchUTxOs(fake.txHash), (u) => u.length > 0)).find((u) => u.output.address === E.scriptAddress)!;
    await attack("Claim: UTxO falso sin NFT en la dirección del script", async () => {
      const at = await chainTime(provider);
      return builder.build([
        spend.plutus({ utxo: fakeUtxo, script, redeemer: { data: mConStr0([]) } }),
        validity({ from: at, until: at + 120_000 }),
        guard.pubKey({ address: attacker.address }),
      ], { payer: attacker.wallet });
    });

    // 13. Mint "Close" para acuñar un NFT falso.
    await attack("Mint: acuñar un NFT de stream con el redeemer Close", async () => builder.build([
      mint.plutus({ script, redeemer: { data: mConStr1([]) }, assets: { ["00".repeat(32)]: 1n } }),
      output({ address: attacker.address, value: { lovelace: 2_000_000n, [E.policyId + "00".repeat(32)]: 1n } }),
    ], { payer: attacker.wallet }));

    // --- v2: pausa / reanudación por pago.
    const lovOf = (st: Stream) => BigInt(st.utxo.output.amount.find((a) => a.unit === "lovelace")!.quantity);
    const stateChange = async (st: Stream, red: 2 | 3, next: Stream["datum"], who: { wallet: MeshWallet; address: string },
      from: number, until: number, value?: Record<string, bigint>) => builder.build([
        spend.plutus({ utxo: st.utxo, script, redeemer: { data: red === 2 ? mConStr2([]) : mConStr3([]) } }),
        output({ address: E.scriptAddress, value: value ?? { lovelace: lovOf(st), [E.policyId + st.id]: 1n },
          datum: { type: "inline", data: streamDatumData(next) } }),
        validity({ from, until }),
        guard.pubKey({ address: who.address }),
      ], { payer: who.wallet });
    await attack("Pause: el trabajador pausa el pago", async () => {
      const at = await chainTime(provider);
      return stateChange(s1, 2, { ...s1.datum, pausedSince: at + 120_000 }, worker, at, at + 120_000);
    });
    await attack("Pause: la empresa pausa y saca 100 ADA del contrato", async () => {
      const at = await chainTime(provider);
      return stateChange(s1, 2, { ...s1.datum, pausedSince: at + 120_000 }, employer, at, at + 120_000,
        { lovelace: lovOf(s1) - 100_000_000n, [E.policyId + s1.id]: 1n });
    });
    await attack("Pause: la empresa pausa y cambia el destinatario", async () => {
      const at = await chainTime(provider);
      return stateChange(s1, 2, { ...s1.datum, recipient: attacker.address, pausedSince: at + 120_000 }, employer, at, at + 120_000);
    });
    await attack("Pause: la empresa antedata la pausa 5 min (borra tiempo trabajado)", async () => {
      const at = await chainTime(provider);
      return stateChange(s1, 2, { ...s1.datum, pausedSince: at - 300_000 }, employer, at, at + 120_000);
    });
    await attack("Resume: reanudar un pago que no está pausado", async () => {
      const at = await chainTime(provider);
      return stateChange(s1, 3, { ...s1.datum, pausedTotal: 600_000 }, employer, at, at + 120_000);
    });
    // Pausa legítima de s3 (control) y ataques sobre el pago pausado.
    const p = await E.pause(s3);
    await submitOk(p);
    const s3p = (await poll(() => E.getStream(s3.id), (x) => (x?.datum.pausedSince ?? 0) > 0))!;
    results.push({ ataque: "CONTROL: pausa legítima", resultado: "aceptada ✅", detalle: `paused_since ${s3p.datum.pausedSince}` });
    await attack("Pause: pausar dos veces", async () => {
      const at = await chainTime(provider);
      return stateChange(s3p, 2, { ...s3p.datum, pausedSince: at + 120_000 }, employer, at, at + 120_000);
    });
    await attack("Resume: el trabajador reanuda", async () => {
      const at = Math.max(await chainTime(provider), s3p.datum.pausedSince);
      return stateChange(s3p, 3, { ...s3p.datum, pausedSince: 0, pausedTotal: s3p.datum.pausedTotal + (at - s3p.datum.pausedSince) }, worker, at, at + 120_000);
    });
    await attack("Resume: la empresa infla la pausa 1 h (le roba tiempo al trabajador)", async () => {
      const at = Math.max(await chainTime(provider), s3p.datum.pausedSince);
      return stateChange(s3p, 3, { ...s3p.datum, pausedSince: 0, pausedTotal: s3p.datum.pausedTotal + (at - s3p.datum.pausedSince) + 3_600_000 }, employer, at, at + 120_000);
    });
    await attack("Resume: fechar la reanudación 10 min en el futuro", async () => {
      const at = Math.max(await chainTime(provider), s3p.datum.pausedSince) + 600_000;
      return stateChange(s3p, 3, { ...s3p.datum, pausedSince: 0, pausedTotal: s3p.datum.pausedTotal + (at - s3p.datum.pausedSince) }, employer, at, at + 120_000);
    });
    await attack("Claim en pausa: cobrar como si no estuviera pausado (+1 h)", async () => {
      const at = await chainTime(provider);
      const nw = accrued(s3p.datum.total, s3p.datum.start, s3p.datum.end, at + 3_600_000);
      return builder.build([
        spend.plutus({ utxo: s3p.utxo, script, redeemer: { data: mConStr0([]) } }),
        output({ address: E.scriptAddress, value: { lovelace: lovOf(s3p) - (nw - s3p.datum.withdrawn), [E.policyId + s3p.id]: 1n },
          datum: { type: "inline", data: streamDatumData({ ...s3p.datum, withdrawn: nw }) } }),
        validity({ from: at, until: at + 120_000 }),
        guard.pubKey({ address: worker.address }),
      ], { payer: worker.wallet });
    });
    const s3after = (await E.getStream(s3.id))!;
    expect(s3after.datum.pausedSince).toBe(s3p.datum.pausedSince);
    expect(s3after.datum.pausedTotal).toBe(0);

    // Estado intacto tras los ataques.
    const after1 = await E.getStream(s1.id), after2 = await E.getStream(s2.id);
    expect(after1?.datum.withdrawn).toBe(0n);
    expect(after2?.datum.withdrawn).toBe(0n);

    // Control: las operaciones legítimas siguen funcionando.
    const okClaim = await W.claim(after1!);
    await submitOk(okClaim.built);
    const okCancel = await E.cancel(after2!);
    await submitOk(okCancel.built);
    results.push({ ataque: "CONTROL: claim legítimo", resultado: "aceptada ✅", detalle: `${okClaim.amount} lovelace` });
    results.push({ ataque: "CONTROL: cancel legítimo", resultado: "aceptada ✅", detalle: `${okCancel.toRecipient} lovelace al trabajador` });

    // --- Carga: LOAD_N streams creados y cobrados en secuencia.
    const t0 = Date.now();
    const many: Stream[] = [];
    for (let i = 0; i < LOAD_N; i++) many.push(await create(10_000_000n + BigInt(i), 60_000));
    const tCreate = Date.now() - t0;
    await wait(5_000);
    let claimed = 0n;
    const t1 = Date.now();
    for (const s of many) {
      const fresh = (await W.getStream(s.id))!;
      log("claim " + s.id.slice(0, 8));
      const c = await W.claim(fresh);
      await submitOk(c.built);
      claimed += c.amount;
    }
    const tClaim = Date.now() - t1;
    const live = (await E.listStreams()).filter((s) => many.some((m) => m.id === s.id));
    for (const s of live) expect(s.datum.withdrawn > 0n).toBe(true);
    results.push({ ataque: `CARGA: ${LOAD_N} creates + ${LOAD_N} claims`, resultado: "ok ✅",
      detalle: `create ${(tCreate / LOAD_N / 1000).toFixed(1)} s/tx, claim ${(tClaim / LOAD_N / 1000).toFixed(1)} s/tx, cobrado ${claimed}` });

    console.log("\n| Ataque | Resultado | Detalle |\n|---|---|---|\n" +
      results.map((r) => `| ${r.ataque} | ${r.resultado} | ${r.detalle.replace(/\|/g, "/")} |`).join("\n"));
    void creationFee;
    expect(results.filter((r) => r.resultado.startsWith("ACEPTADA") || r.resultado.startsWith("NO PROBADA"))).toEqual([]);
  }, 1_800_000);
});
