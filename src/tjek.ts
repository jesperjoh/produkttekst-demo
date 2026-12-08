import { klient, model } from "./klient.js";
import { type Forbrug, tilfoej } from "./forbrug.js";
import { talStaarI } from "./tal.js";

export type Fakta = {
  id: string;
  type: "maal" | "antal" | "advarsel" | "materiale" | "pleje" | "andet";
  da: string;
  // Tal, der skal stå i citatet. Tjekkes uden model, så et tal aldrig kan "fortolkes" væk.
  tal?: string[];
};

export type FaktaDom = { id: string; ok: boolean; citat: string; grund: string };

const skema = {
  type: "object",
  additionalProperties: false,
  required: ["fakta"],
  properties: {
    fakta: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "fundet", "citat", "grund"],
        properties: {
          id: { type: "string" },
          fundet: { type: "boolean" },
          citat: { type: "string" },
          grund: { type: "string" },
        },
      },
    },
  },
};

const instruks = `Du kontrollerer en oversat produkttekst. Du får fakta fra den danske original og oversættelsen.
For hvert faktum: står det i oversættelsen med samme betydning?
- "fundet" er kun true, hvis faktummet står der med samme tal, samme enhed, samme materiale og samme styrke i advarslen eller plejeanvisningen. En nægtelse, der er faldet væk eller vendt om, er ikke fundet.
- "citat" er den tekststump fra oversættelsen, der udtrykker faktummet, kopieret ordret. Er faktummet ikke fundet, er citat en tom streng.
- "grund" er én kort sætning på dansk.
Vær streng: er du i tvivl, er faktummet ikke fundet.`;

const norm = (s: string) =>
  s.toLowerCase().replace(/[“”„«»]/g, '"').replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

export async function tjek(oversaettelse: string, fakta: Fakta[], forbrug: Forbrug): Promise<FaktaDom[]> {
  if (fakta.length === 0) return [];
  const svar = await klient.chat.completions.create({
    model,
    messages: [
      { role: "system", content: instruks },
      {
        role: "user",
        content: JSON.stringify({ fakta: fakta.map((f) => ({ id: f.id, type: f.type, dansk: f.da })), oversaettelse }),
      },
    ],
    response_format: { type: "json_schema", json_schema: { name: "faktatjek", strict: true, schema: skema } },
  });
  tilfoej(forbrug, svar.usage);

  const raa = JSON.parse(svar.choices[0]?.message?.content ?? "{}") as {
    fakta?: { id: string; fundet: boolean; citat: string; grund: string }[];
  };
  const domme = new Map((raa.fakta ?? []).map((d) => [d.id, d]));
  const tekst = norm(oversaettelse);

  // Modellens "fundet" er kun et forslag. Citatet skal stå i teksten, og tallene skal stå i citatet.
  return fakta.map((f) => {
    const d = domme.get(f.id);
    if (!d) return { id: f.id, ok: false, citat: "", grund: "Tjekket svarede ikke på dette faktum" };
    if (!d.fundet) return { id: f.id, ok: false, citat: d.citat, grund: d.grund };
    if (!d.citat || !tekst.includes(norm(d.citat))) {
      return { id: f.id, ok: false, citat: d.citat, grund: "Citatet står ikke ordret i oversættelsen" };
    }
    const mangler = (f.tal ?? []).filter((t) => !talStaarI(t, d.citat));
    if (mangler.length) {
      return { id: f.id, ok: false, citat: d.citat, grund: `Tallet ${mangler.join(", ")} står ikke i citatet` };
    }
    return { id: f.id, ok: true, citat: d.citat, grund: d.grund };
  });
}
