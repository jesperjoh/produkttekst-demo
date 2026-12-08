// Værnene, der ikke bruger en model. De afgør, om modellens "fundet" holder.

// Står tallet i teksten? 3,5 og 3.5 er samme tal; 4 må ikke findes inde i 40, 14 eller 3.4.
export function talStaarI(tal: string, tekst: string): boolean {
  const t = tal.replace(",", ".").replace(".", "\\.");
  return new RegExp(`(?<![\\d.])${t}(?![\\d]|\\.\\d)`).test(tekst.replace(/(\d),(\d)/g, "$1.$2"));
}

// Tallene i et faktum, som brugeren har skrevet: "40 × 25 cm" → ["40", "25"], "3,5 dl" → ["3,5"].
export const talI = (s: string): string[] => s.match(/\d+(?:[.,]\d+)?/g) ?? [];

// Modellen ødelægger af og til specialtegn i sit citat: "é" kan komme som NUL + "e9". Det repareres her.
export const repareret = (s: string) =>
  s.replace(/\u0000([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))).normalize("NFC");

// Citat og oversættelse sammenlignes kun på bogstaver og tal i rækkefølge,
// så et "×" eller et anførselstegn, der falder ud, ikke vælter et rigtigt citat.
export const norm = (s: string) => repareret(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
