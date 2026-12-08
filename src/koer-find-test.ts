// Måler "Find varen" på et testsæt med kendte svar: rammer nr. 1, rammer top 3, og hvor ofte siden
// siger "sikker" om en forkert vare. Det sidste er den farlige fejl; et unødigt "ikke sikker" koster et blik.
// Andre testsæt kan gives med: npm run test:find -- data/find-fotos.json
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import { laesJson } from "./data.js";
import { find, GRAENSE } from "./find.js";

type Test = { id: string; soeg?: string; billede?: string; forventet: string | null; note?: string };

const sti = process.argv[2] ?? "data/find-testsaet.json";
const tests = laesJson<Test[]>(sti);
const MIME: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

const resultater = [];
let pris = 0;
for (const t of tests) {
  const body: { tekst?: string; billede?: string } = {};
  if (t.soeg) body.tekst = t.soeg;
  if (t.billede) {
    // Stien er relativ til testsættets mappe.
    const fil = new URL(`../${sti.replace(/[^/]+$/, "")}${t.billede}`, import.meta.url);
    body.billede = `data:${MIME[extname(t.billede).toLowerCase()]};base64,${readFileSync(fil).toString("base64")}`;
  }
  const s = await find(body);
  pris += s.pris_usd ?? 0;
  const nr1 = s.bud[0]?.vare.varenummer ?? null;
  const top3 = s.bud.map((b) => b.vare.varenummer);
  const udfald =
    t.forventet === null
      ? s.sikker ? "FALSK SIKKER" : "ok, ikke sikker"
      : s.sikker
        ? nr1 === t.forventet ? "ok, sikker" : "FALSK SIKKER"
        : nr1 === t.forventet ? "unødigt stop" : top3.includes(t.forventet) ? "stop, i top 3" : "stop, ikke fundet";
  resultater.push({ ...t, billede: t.billede, udfald, sikker: s.sikker, grund: s.grund, beskrivelse: s.beskrivelse,
    bud: s.bud.map((b) => ({ varenummer: b.vare.varenummer, navn: b.vare.navn, score: b.score, felter: b.felter })) });
  const scorer = s.bud.map((b) => `${b.vare.varenummer} ${b.score.toFixed(3)}`).join("  ");
  console.log(`${udfald.padEnd(18)} ${t.id} forventet ${t.forventet ?? "ingen"}: ${scorer}${s.grund ? `  (${s.grund})` : ""}`);
}

const med = resultater.filter((r) => r.forventet !== null);
const uden = resultater.filter((r) => r.forventet === null);
const opsummering = {
  koert: new Date().toISOString(),
  testsaet: sti,
  graense: GRAENSE,
  tests: tests.length,
  nr1_rigtig: med.filter((r) => r.bud[0]?.varenummer === r.forventet).length,
  top3_rigtig: med.filter((r) => r.bud.some((b) => b.varenummer === r.forventet)).length,
  findes: med.length,
  sikker_og_rigtig: med.filter((r) => r.udfald === "ok, sikker").length,
  falsk_sikker: resultater.filter((r) => r.udfald === "FALSK SIKKER").length,
  findes_ikke_og_stoppet: uden.filter((r) => !r.sikker).length,
  findes_ikke: uden.length,
  pris_usd: pris,
};

console.log("\n--- Opsummering ---");
console.log(`Nr. 1 rigtig: ${opsummering.nr1_rigtig} af ${med.length}, i top 3: ${opsummering.top3_rigtig} af ${med.length}`);
console.log(`Sikker og rigtig: ${opsummering.sikker_og_rigtig} af ${med.length}`);
console.log(`Falsk sikker: ${opsummering.falsk_sikker}   Findes ikke og stoppet: ${opsummering.findes_ikke_og_stoppet} af ${uden.length}`);
console.log(`Pris: ${pris.toFixed(4)} USD`);

mkdirSync(new URL("../resultater/", import.meta.url), { recursive: true });
const fil = new URL(`../resultater/find-${opsummering.koert.slice(0, 16).replace(":", "")}.json`, import.meta.url);
writeFileSync(fil, JSON.stringify({ opsummering, resultater }, null, 2));
console.log(`Gemt: ${fil.pathname}`);
