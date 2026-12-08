// Kører uden Azure: npm run test:tal
import { talStaarI } from "./tal.js";

const tilfaelde: [string, string, boolean][] = [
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

let fejl = 0;
for (const [tal, tekst, forventet] of tilfaelde) {
  const svar = talStaarI(tal, tekst);
  if (svar !== forventet) fejl++;
  console.log(`${svar === forventet ? "ok  " : "FEJL"} ${tal} i "${tekst}" → ${svar}`);
}
console.log(fejl ? `${fejl} fejl` : "Alle rigtige");
process.exit(fejl ? 1 : 0);
