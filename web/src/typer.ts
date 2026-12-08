export type FaktaType = "maal" | "antal" | "advarsel" | "materiale" | "pleje" | "andet";
export type Sprog = "en" | "de" | "fr" | "sv";

export const TYPENAVN: Record<FaktaType, string> = {
  maal: "Mål",
  antal: "Antal",
  advarsel: "Advarsel",
  materiale: "Materiale",
  pleje: "Pleje",
  andet: "Andet",
};

export const SPROGNAVN: Record<Sprog, string> = { en: "Engelsk", de: "Tysk", fr: "Fransk", sv: "Svensk" };

export type FaktaInput = { type: FaktaType; da: string };
export type Fakta = FaktaInput & { id: string; tal?: string[] };
export type FaktaDom = { id: string; ok: boolean; citat: string; grund: string };
export type Version = { sprog: Sprog; tekst: string; domme: FaktaDom[]; fejl: string | null };

export type Svar = {
  status: "klar" | "koe";
  fakta: Fakta[];
  versioner: Version[];
  sekunder: number;
  tokens: { ind: number; ud: number };
  pris_usd: number | null;
  model: string | null;
};

export type KoePost = {
  id: string;
  tid: string;
  dansk: string;
  svar: Svar;
  afgoerelse: "venter" | "godkendt" | "afvist";
};

// Find varen
export type Maerke = "ja" | "nej" | "?";
export type Vare = {
  varenummer: string;
  navn: string;
  type: string;
  materiale: string;
  farvegruppe: string;
  farve: string;
  form: string;
  maal: string;
  stoerrelse_cm: number;
  pris: number;
  beskrivelse: string;
};
export type Beskrivelse = {
  er_vare: boolean;
  type: string;
  materiale: string;
  farvegruppe: string;
  farve: string;
  form: string;
  stoerrelse_cm: number | null;
  detaljer: string;
};
export type Bud = { vare: Vare; score: number; felter: { materiale: Maerke; farve: Maerke; stoerrelse: Maerke } };
export type FindSvar = {
  sikker: boolean;
  grund: string | null;
  beskrivelse: Beskrivelse;
  soegetekst: string;
  bud: Bud[];
  sekunder: number;
  tokens: { ind: number; ud: number; vektor: number };
  pris_usd: number | null;
  model: string | null;
};
