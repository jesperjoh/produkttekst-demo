// Hele vejen: oversæt hver tekst til fire sprog, tjek fakta, og afgør klar eller kø.
import { mkdirSync, writeFileSync } from "node:fs";
import { laesJson, type Tekst } from "./data.js";
import { oversaet, SPROG, type Sprog } from "./oversaet.js";
import { tjek, type FaktaDom } from "./tjek.js";
import { nytForbrug, pris } from "./forbrug.js";

// Andre tekster i samme format kan gives med: npm run test:tekster -- data/andre-tekster.json
const tekster = laesJson<Tekst[]>(process.argv[2] ?? "data/testsaet.json");
const forbrug = nytForbrug();
const start = Date.now();
const resultater = [];

for (const t of tekster) {
  const t0 = Date.now();
  // Sprogene køres efter hinanden: parallelt ramte prøveabonnementets loft over kald pr. minut (429).
  const versioner: { sprog: Sprog; tekst: string; domme: FaktaDom[]; fejl: string | null }[] = [];
  for (const sprog of Object.keys(SPROG) as Sprog[]) {
    try {
      const tekst = await oversaet(t.da, sprog, forbrug);
      const domme = await tjek(tekst, t.fakta, forbrug);
      versioner.push({ sprog, tekst, domme, fejl: null });
    } catch (e) {
      // En fejl må aldrig ende som "klar": den sender teksten i køen.
      versioner.push({ sprog, tekst: "", domme: [], fejl: String(e) });
    }
  }
  const stop = versioner.flatMap((v) =>
    v.fejl ? [`${v.sprog}: ${v.fejl}`] : v.domme.filter((d) => !d.ok).map((d) => `${v.sprog} ${d.id}: ${d.grund}`),
  );
  const status = stop.length ? "koe" : "klar";
  resultater.push({ id: t.id, faelde: t.faelde, status, sekunder: (Date.now() - t0) / 1000, stop, versioner });
  console.log(`${status === "klar" ? "KLAR" : "KØ  "} ${t.id} (${t.faelde})`);
  for (const s of stop) console.log(`       ${s}`);
}

const klar = resultater.filter((r) => r.status === "klar").length;
const p = pris(forbrug);
const opsummering = {
  koert: new Date().toISOString(),
  deployment: process.env.AZURE_DEPLOYMENT,
  tekster: tekster.length,
  klar,
  koe: tekster.length - klar,
  sekunder_i_alt: (Date.now() - start) / 1000,
  forbrug,
  pris_usd: p?.usd ?? null,
  kr_pr_tekst: p?.kr != null ? p.kr / tekster.length : null,
};

console.log("\n--- Opsummering ---");
console.log(`${klar} af ${tekster.length} klar, ${tekster.length - klar} i kø`);
console.log(`${opsummering.sekunder_i_alt.toFixed(1)} s i alt, ${forbrug.kald} kald, ${forbrug.input} tokens ind, ${forbrug.output} ud`);
console.log(p ? `Pris: ${p.usd.toFixed(4)} USD${p.kr != null ? `, ${opsummering.kr_pr_tekst!.toFixed(3)} kr. pr. tekst` : ""}` : "Pris: sæt priserne i .env for at få den");

mkdirSync(new URL("../resultater/", import.meta.url), { recursive: true });
const fil = new URL(`../resultater/tekster-${opsummering.koert.slice(0, 16).replace(":", "")}.json`, import.meta.url);
writeFileSync(fil, JSON.stringify({ opsummering, resultater }, null, 2));
console.log(`Gemt: ${fil.pathname}`);
