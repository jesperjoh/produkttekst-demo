export type Forbrug = { kald: number; input: number; output: number };

export const nytForbrug = (): Forbrug => ({ kald: 0, input: 0, output: 0 });

export function tilfoej(f: Forbrug, usage?: { prompt_tokens?: number; completion_tokens?: number } | null) {
  f.kald += 1;
  f.input += usage?.prompt_tokens ?? 0;
  f.output += usage?.completion_tokens ?? 0;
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
