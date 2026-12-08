// Står tallet i teksten? 3,5 og 3.5 er samme tal; 4 må ikke findes inde i 40, 14 eller 3.4.
export function talStaarI(tal: string, tekst: string): boolean {
  const t = tal.replace(",", ".").replace(".", "\\.");
  return new RegExp(`(?<![\\d.])${t}(?![\\d]|\\.\\d)`).test(tekst.replace(/(\d),(\d)/g, "$1.$2"));
}
