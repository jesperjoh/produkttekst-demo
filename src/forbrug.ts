export type Forbrug = { kald: number; input: number; output: number; model?: string };

export const nytForbrug = (): Forbrug => ({ kald: 0, input: 0, output: 0 });

// model = det modelnavn, Azure svarer med (fx gpt-4.1-mini-2025-04-14), ikke deploymentets navn.
export function tilfoej(
  f: Forbrug,
  svar: { model?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } | null },
) {
  f.kald += 1;
  f.input += svar.usage?.prompt_tokens ?? 0;
  f.output += svar.usage?.completion_tokens ?? 0;
  if (svar.model) f.model = svar.model;
}

// Pris kun når priserne står i .env. Ingen gættede priser.
export function pris(f: Forbrug): { usd: number; kr: number | null } | null {
  const ind = Number(process.env.PRIS_INPUT_USD_PR_MIO);
  const ud = Number(process.env.PRIS_OUTPUT_USD_PR_MIO);
  if (!ind || !ud) return null;
  const usd = (f.input * ind + f.output * ud) / 1e6;
  const kurs = Number(process.env.USD_TIL_DKK);
  return { usd, kr: kurs ? usd * kurs : null };
}
