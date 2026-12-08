// Laver vektorer (embeddings) af hele kataloget og gemmer dem i data/katalog-vektorer.json.
// Køres, når data/katalog.json ændres: npm run katalog
import { writeFileSync } from "node:fs";
import { klient, vektorModel } from "../src/klient.js";
import { katalog, katalogTekst, VEKTOR_DIM } from "../src/katalog.js";

const tekster = katalog.map(katalogTekst);
const svar = await klient.embeddings.create({ model: vektorModel(), input: tekster, dimensions: VEKTOR_DIM });

const fil = {
  model: svar.model,
  dim: VEKTOR_DIM,
  // Afrundet til 5 decimaler: filen bliver en tredjedel så stor, og rækkefølgen af bud ændres ikke mærkbart.
  varer: katalog.map((v, i) => ({
    varenummer: v.varenummer,
    tekst: tekster[i],
    vektor: svar.data[i].embedding.map((x) => Math.round(x * 1e5) / 1e5),
  })),
};
writeFileSync(new URL("../data/katalog-vektorer.json", import.meta.url), JSON.stringify(fil) + "\n");
console.log(`${katalog.length} varer, ${VEKTOR_DIM} dimensioner, ${svar.usage.prompt_tokens} tokens (${svar.model})`);
