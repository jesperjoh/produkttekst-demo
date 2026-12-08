// Godkendelseskøen gemmes i browseren. I en demo er det nok; i drift hører den hjemme i en database.
import type { KoePost } from "./typer";

const NOEGLE = "produkttekst-koe";

export function hentKoe(): KoePost[] {
  try {
    return JSON.parse(localStorage.getItem(NOEGLE) ?? "[]") as KoePost[];
  } catch {
    return [];
  }
}

export function gemKoe(koe: KoePost[]) {
  localStorage.setItem(NOEGLE, JSON.stringify(koe));
}
