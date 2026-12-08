// Et lille, opdigtet katalog til "Find varen". I drift ville varerne komme fra PIM-systemet.
import data from "../data/katalog.json" with { type: "json" };

// Faste ordlister, så modellens beskrivelse kan sammenlignes felt for felt med kataloget uden en model.
export const MATERIALER = [
  "søgræs", "papirsnor", "bomuldsreb", "stentøj", "porcelæn", "keramik", "glas", "bomuld", "hør", "stearin",
  "træ", "bambus", "terrakotta", "messing", "metal", "plast", "andet", "ukendt",
] as const;
export const FARVER = [
  "hvid", "sort", "grå", "natur/beige", "brun", "rød", "grøn", "blå", "gul", "guld/messing", "klar", "flerfarvet", "ukendt",
] as const;

export type Materiale = (typeof MATERIALER)[number];

// Når modellen kun kan se det overordnede materiale, er det ikke et nej: "metal" kan godt være messing.
export const OVERBEGREB: Partial<Record<Materiale, Materiale[]>> = {
  keramik: ["stentøj", "porcelæn", "terrakotta"],
  metal: ["messing"],
  træ: ["bambus"],
};
export type Farve = (typeof FARVER)[number];

// Farver, som lys og kamera let flytter over i hinanden. Er farven en nabo, er det et "?", ikke et nej.
const NABOER: [Farve, Farve][] = [
  ["hvid", "natur/beige"], ["natur/beige", "brun"], ["grå", "sort"], ["grå", "hvid"], ["gul", "guld/messing"], ["klar", "grå"],
];
export const naboFarver = (a: Farve, b: Farve) => NABOER.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

export type Vare = {
  varenummer: string;
  navn: string;
  type: string;
  materiale: Materiale;
  farvegruppe: Farve;
  farve: string;
  form: string;
  maal: string;
  stoerrelse_cm: number; // varens største mål, til at sammenligne med modellens skøn
  pris: number;
  beskrivelse: string;
};

export const katalog = data as Vare[];

// Den tekst, der laves vektor af. Den er bygget op som søgeteksten i find.ts, så de to sammenlignes på lige fod.
// Står den ikke ens i vektorfilen, er filen forældet.
export const katalogTekst = (v: Vare) =>
  `Type: ${v.type} (${v.navn}). Materiale: ${v.materiale}. Farve: ${v.farve}. Form: ${v.form}. ` +
  `Størrelse: ca. ${v.stoerrelse_cm} cm. ${v.beskrivelse}`;

export const VEKTOR_DIM = 512;
