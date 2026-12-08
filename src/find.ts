// Find varen ud fra et foto eller en kort beskrivelse.
// Modellen beskriver kun varen. Vektorerne finder de nærmeste i kataloget, og faste regler afgør,
// om svaret er sikkert nok til at bruge. Modellen vælger aldrig selv varen og giver ingen score.
import vektorFil from "../data/katalog-vektorer.json" with { type: "json" };
import { klient, model, vektorModel } from "./klient.js";
import { type Forbrug, nytForbrug, pris, tilfoej, tilfoejVektor } from "./forbrug.js";
import { FARVER, katalog, katalogTekst, MATERIALER, naboFarver, OVERBEGREB, VEKTOR_DIM, type Farve, type Materiale, type Vare } from "./katalog.js";
import { Ugyldig } from "./behandl.js";

// Sat ud fra testsættet (npm run test:find), ikke efter fornemmelse. Se README.
export const GRAENSE = { score: 0.55, afstand: 0.03, stoerrelse: 1.5 };

export type Beskrivelse = {
  er_vare: boolean;
  type: string;
  materiale: Materiale;
  farvegruppe: Farve;
  farve: string;
  form: string;
  stoerrelse_cm: number | null;
  detaljer: string;
};

type Maerke = "ja" | "nej" | "?";
export type Felter = { materiale: Maerke; farve: Maerke; stoerrelse: Maerke };
export type Bud = { vare: Vare; score: number; felter: Felter };

const skema = {
  type: "object",
  additionalProperties: false,
  required: ["er_vare", "type", "materiale", "farvegruppe", "farve", "form", "stoerrelse_cm", "detaljer"],
  properties: {
    er_vare: { type: "boolean" },
    type: { type: "string" },
    materiale: { type: "string", enum: [...MATERIALER] },
    farvegruppe: { type: "string", enum: [...FARVER] },
    farve: { type: "string" },
    form: { type: "string" },
    stoerrelse_cm: { type: ["number", "null"] },
    detaljer: { type: "string" },
  },
};

const instruks = `Du hjælper en butiksmedarbejder med at finde en vare i sortimentet. Du får et foto af én vare eller en kort beskrivelse af den. Du beskriver varen; du vælger den ikke.
- er_vare: false, hvis billedet ikke viser én tydelig vare (fx et menneske, en hel hylde eller noget uskarpt).
- type: hvad varen er, ét dansk navneord i ental (fx kurv, krus, vase, viskestykke).
- materiale: vælg fra listen. Skriv "ukendt", hvis du ikke kan se eller læse det.
- farvegruppe: vælg fra listen. farve: hvordan farven ser ud, med få danske ord.
- form: kort, fx "rund, med to hanke" eller "cylindrisk, uden hank".
- stoerrelse_cm: varens største mål i cm, anslået ud fra hænder, borde og andre ting i billedet. null, hvis du ikke kan vurdere det.
- detaljer: andre kendetegn, kort (fx glasur, riller, mønster, antal).
Beskriv kun det, du kan se eller læse. Gæt ikke på mærke, pris eller varenummer.`;

const kunTekst = `${instruks}

Du får KUN en tekst, intet billede. Flyt det, teksten siger, over i felterne, og intet andet:
- Står farven ikke i teksten: farvegruppe "ukendt" og farve "".
- Står materialet ikke i teksten: materiale "ukendt". Et ord som "græs" eller "papir" må gerne blive til det nærmeste materiale på listen.
- Står der ikke et mål i cm: stoerrelse_cm null. "Lille" og "stor" er ikke et mål.
- form og detaljer: kun ord fra teksten. Tilføj aldrig hank, håndtag, glasur eller andet, teksten ikke nævner.
- type: varens navneord fra teksten (lys er lys, ikke lysestage).`;

async function beskriv(input: { tekst?: string; billede?: string }, forbrug: Forbrug): Promise<Beskrivelse> {
  const indhold: ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string; detail: "high" } })[] = [];
  if (input.billede) indhold.push({ type: "image_url", image_url: { url: input.billede, detail: "high" } });
  if (input.tekst) indhold.push({ type: "text", text: `Medarbejderens beskrivelse: ${input.tekst}` });
  const svar = await klient.chat.completions.create({
    model,
    temperature: 0,
    messages: [
      { role: "system", content: input.billede ? instruks : kunTekst },
      { role: "user", content: indhold },
    ],
    response_format: { type: "json_schema", json_schema: { name: "beskrivelse", strict: true, schema: skema } },
  });
  tilfoej(forbrug, svar);
  const b = JSON.parse(svar.choices[0]?.message?.content ?? "{}") as Beskrivelse;
  // Uden billede og uden et tal i teksten kan der ikke være en størrelse, uanset hvad modellen skriver.
  if (!input.billede && !/\d/.test(input.tekst ?? "")) b.stoerrelse_cm = null;
  return b;
}

// Samme opbygning som katalogTekst, så beskrivelse og vare er skrevet ens, før de sammenlignes.
// Ukendte felter udelades, så de hverken trækker op eller ned.
export function soegeTekst(b: Beskrivelse): string {
  const dele = [`Type: ${b.type}`];
  if (b.materiale !== "ukendt" && b.materiale !== "andet") dele.push(`Materiale: ${b.materiale}`);
  if (b.farve) dele.push(`Farve: ${b.farve}`);
  if (b.form) dele.push(`Form: ${b.form}`);
  if (b.stoerrelse_cm) dele.push(`Størrelse: ca. ${Math.round(b.stoerrelse_cm)} cm`);
  if (b.detaljer) dele.push(b.detaljer);
  return dele.join(". ");
}

type VektorFil = { model: string; dim: number; varer: { varenummer: string; tekst: string; vektor: number[] }[] };
const filen = vektorFil as VektorFil;
const vektorer = new Map(filen.varer.map((v) => [v.varenummer, v]));

// Fejl hellere højt end at søge i et katalog, der ikke passer til vektorerne.
for (const v of katalog) {
  if (vektorer.get(v.varenummer)?.tekst !== katalogTekst(v)) {
    throw new Error(`Vektorerne passer ikke til kataloget (${v.varenummer}). Kør: npm run katalog`);
  }
}

const cosinus = (a: number[], b: number[]) => {
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) {
    ab += a[i] * b[i];
    aa += a[i] * a[i];
    bb += b[i] * b[i];
  }
  return ab / Math.sqrt(aa * bb);
};

export function felter(b: Beskrivelse, v: Vare): Felter {
  const materiale: Maerke =
    b.materiale === "ukendt" || b.materiale === "andet" || OVERBEGREB[b.materiale]?.includes(v.materiale)
      ? "?"
      : b.materiale === v.materiale ? "ja" : "nej";
  const farve: Maerke =
    b.farvegruppe === "ukendt" || naboFarver(b.farvegruppe, v.farvegruppe)
      ? "?"
      : b.farvegruppe === v.farvegruppe ? "ja" : "nej";
  let stoerrelse: Maerke = "?";
  if (b.stoerrelse_cm && b.stoerrelse_cm > 0) {
    const forhold = Math.max(b.stoerrelse_cm, v.stoerrelse_cm) / Math.min(b.stoerrelse_cm, v.stoerrelse_cm);
    stoerrelse = forhold <= GRAENSE.stoerrelse ? "ja" : "nej";
  }
  return { materiale, farve, stoerrelse };
}

// Skiller felterne de to bud ad? Ja, hvis nr. 2 har et "nej", hvor nr. 1 har et "ja".
const skilles = (nr1: Felter, nr2: Felter) =>
  (Object.keys(nr1) as (keyof Felter)[]).some((k) => nr1[k] === "ja" && nr2[k] === "nej");

// Reglerne, der afgør "sikker". Første grund, der rammer, vises for medarbejderen.
export function afgoer(b: Beskrivelse, bud: Bud[]): string | null {
  const [nr1, nr2] = bud;
  if (!b.er_vare) return "Billedet viser ikke én tydelig vare";
  if (!nr1 || nr1.score < GRAENSE.score) return "Ingen vare i sortimentet ligner nok";
  if (nr1.felter.materiale === "nej") return "Materialet passer ikke";
  if (nr1.felter.farve === "nej") return "Farven passer ikke";
  if (nr1.felter.stoerrelse === "nej") return "Størrelsen passer ikke";
  if (nr2 && nr1.score - nr2.score < GRAENSE.afstand && !skilles(nr1.felter, nr2.felter)) {
    return "To varer ligner næsten lige meget";
  }
  return null;
}

export function validerFind(body: unknown): { tekst?: string; billede?: string } {
  const b = (body ?? {}) as { tekst?: unknown; billede?: unknown };
  const tekst = typeof b.tekst === "string" ? b.tekst.trim() : "";
  const billede = typeof b.billede === "string" ? b.billede : "";
  if (!tekst && !billede) throw new Ugyldig("Tag et billede eller skriv en beskrivelse.");
  if (tekst.length > 300) throw new Ugyldig("Beskrivelsen må højst være 300 tegn.");
  if (billede && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(billede)) {
    throw new Ugyldig("Billedet skal være JPEG, PNG eller WebP.");
  }
  if (billede.length > 8_000_000) throw new Ugyldig("Billedet er for stort.");
  return { ...(tekst ? { tekst } : {}), ...(billede ? { billede } : {}) };
}

export async function find(body: unknown) {
  const input = validerFind(body);
  const forbrug = nytForbrug();
  const t0 = Date.now();

  const beskrivelse = await beskriv(input, forbrug);
  const soeg = soegeTekst(beskrivelse);
  const v = await klient.embeddings.create({ model: vektorModel(), input: soeg, dimensions: VEKTOR_DIM });
  tilfoejVektor(forbrug, v);
  const q = v.data[0].embedding;

  const bud: Bud[] = katalog
    .map((vare) => ({ vare, score: cosinus(q, vektorer.get(vare.varenummer)!.vektor), felter: felter(beskrivelse, vare) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const grund = afgoer(beskrivelse, bud);

  return {
    sikker: grund === null,
    grund,
    beskrivelse,
    soegetekst: soeg,
    bud,
    sekunder: (Date.now() - t0) / 1000,
    tokens: { ind: forbrug.input, ud: forbrug.output, vektor: forbrug.vektor ?? 0 },
    pris_usd: pris(forbrug)?.usd ?? null,
    model: forbrug.model ?? null,
  };
}

export type FindSvar = Awaited<ReturnType<typeof find>>;
