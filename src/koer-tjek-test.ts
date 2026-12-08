// Tester selve tjekket: fanger det de bevidst forkerte oversættelser, og lader det de rigtige gå?
import { mkdirSync, writeFileSync } from "node:fs";
import { laesJson, type KendtOversaettelse, type Tekst } from "./data.js";
import { tjek } from "./tjek.js";
import { nytForbrug, pris } from "./forbrug.js";

const tekster = new Map(laesJson<Tekst[]>("data/testsaet.json").map((t) => [t.id, t]));
const kendte = laesJson<KendtOversaettelse[]>("data/kendte-oversaettelser.json");
const forbrug = nytForbrug();
const resultater = [];

for (const k of kendte) {
  const t = tekster.get(k.tekst_id);
  if (!t) throw new Error(`${k.id}: tekst ${k.tekst_id} findes ikke i testsættet`);
  const domme = await tjek(k.oversaettelse, t.fakta, forbrug);
  const stoppet = domme.some((d) => !d.ok);
  const rigtigt = k.forventet === "fejl" ? stoppet : !stoppet;
  resultater.push({ ...k, stoppet, rigtigt, domme });
  console.log(`${rigtigt ? "RIGTIGT" : "FORKERT"} ${k.id} (${k.sprog}, forventet ${k.forventet}): ${k.note}`);
  for (const d of domme.filter((d) => !d.ok)) console.log(`         ${d.id}: ${d.grund}`);
}

const fejl = resultater.filter((r) => r.forventet === "fejl");
const ok = resultater.filter((r) => r.forventet === "ok");
const opsummering = {
  koert: new Date().toISOString(),
  deployment: process.env.AZURE_DEPLOYMENT,
  fanget: `${fejl.filter((r) => r.stoppet).length} af ${fejl.length}`,
  falske_stop: `${ok.filter((r) => r.stoppet).length} af ${ok.length}`,
  forbrug,
  pris_usd: pris(forbrug)?.usd ?? null,
};

console.log("\n--- Opsummering ---");
console.log(`Fanget: ${opsummering.fanget} forkerte oversættelser`);
console.log(`Falske stop: ${opsummering.falske_stop} rigtige oversættelser`);

mkdirSync(new URL("../resultater/", import.meta.url), { recursive: true });
const fil = new URL(`../resultater/tjek-${opsummering.koert.slice(0, 16).replace(":", "")}.json`, import.meta.url);
writeFileSync(fil, JSON.stringify({ opsummering, resultater }, null, 2));
console.log(`Gemt: ${fil.pathname}`);
