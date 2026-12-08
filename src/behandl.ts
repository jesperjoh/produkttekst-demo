// Én anmodning fra siden: oversæt til fire sprog, tjek fakta, afgør klar eller kø.
// Bruges af både den lokale udviklingsserver og Azure Functions, så de træffer samme afgørelser.
import { oversaet, SPROG, type Sprog } from "./oversaet.js";
import { tjek, type Fakta, type FaktaDom } from "./tjek.js";
import { nytForbrug, pris } from "./forbrug.js";
import { talI } from "./vaern.js";

const TYPER = new Set<Fakta["type"]>(["maal", "antal", "advarsel", "materiale", "pleje", "andet"]);

export class Ugyldig extends Error {}

// Siden er offentlig, men kalder en model, der koster penge: uden den rigtige kode intet kald.
export function adgangOk(kode: string | null | undefined): boolean {
  const rigtig = process.env.DEMO_KODE;
  return !rigtig || kode === rigtig;
}

export function valider(body: unknown): { tekst: string; fakta: Fakta[] } {
  const b = (body ?? {}) as { tekst?: unknown; fakta?: unknown };
  const tekst = typeof b.tekst === "string" ? b.tekst.trim() : "";
  if (!tekst) throw new Ugyldig("Skriv en dansk tekst.");
  if (tekst.length > 800) throw new Ugyldig("Teksten må højst være 800 tegn.");
  if (!Array.isArray(b.fakta) || b.fakta.length === 0) throw new Ugyldig("Angiv mindst ét faktum.");
  if (b.fakta.length > 10) throw new Ugyldig("Højst 10 fakta.");
  const fakta = b.fakta.map((f: { type?: unknown; da?: unknown }, i: number): Fakta => {
    const da = typeof f?.da === "string" ? f.da.trim() : "";
    if (!da || da.length > 200) throw new Ugyldig(`Faktum ${i + 1} mangler tekst eller er over 200 tegn.`);
    if (!TYPER.has(f.type as Fakta["type"])) throw new Ugyldig(`Faktum ${i + 1} har en ukendt type.`);
    const tal = talI(da);
    return { id: `f${i + 1}`, type: f.type as Fakta["type"], da, ...(tal.length ? { tal } : {}) };
  });
  return { tekst, fakta };
}

export type Version = { sprog: Sprog; tekst: string; domme: FaktaDom[]; fejl: string | null };

export async function behandl(body: unknown) {
  const { tekst, fakta } = valider(body);
  const forbrug = nytForbrug();
  const t0 = Date.now();
  // Sprogene køres efter hinanden: parallelt ramte prøveabonnementets loft over kald pr. minut (429).
  const versioner: Version[] = [];
  for (const sprog of Object.keys(SPROG) as Sprog[]) {
    try {
      const ud = await oversaet(tekst, sprog, forbrug);
      versioner.push({ sprog, tekst: ud, domme: await tjek(ud, fakta, forbrug), fejl: null });
    } catch (e) {
      // En fejl bliver aldrig til "klar".
      versioner.push({ sprog, tekst: "", domme: [], fejl: e instanceof Error ? e.message : String(e) });
    }
  }
  const klar = versioner.every((v) => !v.fejl && v.domme.length === fakta.length && v.domme.every((d) => d.ok));
  return {
    status: klar ? ("klar" as const) : ("koe" as const),
    fakta,
    versioner,
    sekunder: (Date.now() - t0) / 1000,
    tokens: { ind: forbrug.input, ud: forbrug.output },
    pris_usd: pris(forbrug)?.usd ?? null,
    model: forbrug.model ?? null,
  };
}

export type Svar = Awaited<ReturnType<typeof behandl>>;
