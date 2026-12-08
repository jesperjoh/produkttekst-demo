// Kører uden Azure: npm run test:vaern
import { norm, repareret, talStaarI } from "./vaern.js";

let fejl = 0;
const tjek = (navn: string, svar: boolean, forventet: boolean) => {
  if (svar !== forventet) fejl++;
  console.log(`${svar === forventet ? "ok  " : "FEJL"} ${navn} → ${svar}`);
};

// Tal
const tal: [string, string, boolean][] = [
  ["3,5", "Holds 3.5 dl.", true],
  ["3,5", "rummer 3,5 dl", true],
  ["40", "40 × 25 cm", true],
  ["25", "40 × 25 cm", true],
  ["4", "40 cm", false],
  ["40", "140 cm", false],
  ["5", "3.5 dl", false],
  ["3", "3.5 dl", false],
  ["12", "förpackning med 12 st.", true],
  ["40", "Machine washable at 60 degrees", false],
  ["3", "under 3 years.", true],
  ["100", "100% cotton", true],
];
for (const [t, tekst, f] of tal) tjek(`tal ${t} i "${tekst}"`, talStaarI(t, tekst), f);

// Citater: modellens ødelagte citater fra første kørsel (f02) skal genkendes; falske må ikke
const tekst = norm("Geschirrtücher aus Waffelpiqué-Baumwolle. Jedes Tuch misst 50 × 70 cm.");
const citater: [string, boolean][] = [
  ["Jedes Tuch misst 50  70 cm.", true],
  ["Geschirrtücher aus Waffelpiqu\u0000e9-Baumwolle.", true],
  ["Jedes Tuch misst 60 × 70 cm.", false],
  ["Packung mit 3 Stück", false],
  ["", false],
];
for (const [c, f] of citater) tjek(`citat "${repareret(c)}"`, !!norm(c) && tekst.includes(norm(c)), f);

console.log(fejl ? `${fejl} fejl` : "Alle rigtige");
process.exit(fejl ? 1 : 0);
