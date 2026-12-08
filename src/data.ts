import { readFileSync } from "node:fs";
import type { Fakta } from "./tjek.js";
import type { Sprog } from "./oversaet.js";

export type Tekst = { id: string; faelde: string; da: string; fakta: Fakta[] };

export type KendtOversaettelse = {
  id: string;
  tekst_id: string;
  sprog: Sprog;
  oversaettelse: string;
  forventet: "fejl" | "ok";
  note: string;
};

export function laesJson<T>(sti: string): T {
  return JSON.parse(readFileSync(new URL(`../${sti}`, import.meta.url), "utf8")) as T;
}
