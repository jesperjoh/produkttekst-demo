import { klient, model } from "./klient.js";
import { type Forbrug, tilfoej } from "./forbrug.js";

export const SPROG = { en: "engelsk", de: "tysk", fr: "fransk", sv: "svensk" } as const;
export type Sprog = keyof typeof SPROG;

const instruks = (sprog: string) => `Du oversætter danske produkttekster til ${sprog} til en webshop.
Regler:
- Bevar alle tal, mål og antal præcist. Omregn aldrig enheder (cm forbliver cm).
- Bevar materialer præcist (100 % bomuld er ikke en bomuldsblanding).
- Advarsler og plejeanvisninger skal stå lige så tydeligt som på dansk, også nægtelser som "ikke" og "må ikke".
- Tilføj intet, der ikke står i den danske tekst.
Svar kun med oversættelsen.`;

export async function oversaet(tekst: string, sprog: Sprog, forbrug: Forbrug): Promise<string> {
  const svar = await klient.chat.completions.create({
    model,
    messages: [
      { role: "system", content: instruks(SPROG[sprog]) },
      { role: "user", content: tekst },
    ],
  });
  tilfoej(forbrug, svar.usage);
  const ud = svar.choices[0]?.message?.content?.trim();
  if (!ud) throw new Error(`Tomt svar ved oversættelse til ${SPROG[sprog]}`);
  return ud;
}
