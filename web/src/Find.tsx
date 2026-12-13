// Find varen: et foto eller en kort beskrivelse ind, de tre nærmeste varer ud, og et klart "sikker" eller "ikke sikker".
import { useEffect, useState } from "react";
import kurv from "../../data/fotos/01.jpg";
import papirkurv from "../../data/fotos/02.jpg";
import krus from "../../data/fotos/03.jpg";
import lys from "../../data/fotos/07.jpg";
import serviet from "../../data/fotos/10.jpg";
import type { Bud, FindSvar, Maerke } from "./typer";

const EKSEMPLER = [
  "mørk grå kurv af snoet papir, ingen hank",
  "grønt krus med hank, glasuren løber",
  "rund dækkeserviet flettet af søgræs, ca 38 cm",
];

// Fotos fra testsættet (data/fotos), så man kan prøve siden uden selv at have et billede.
const EKSEMPELFOTOS = [
  { url: kurv, navn: "Kurv i søgræs" },
  { url: krus, navn: "Grønt krus" },
  { url: lys, navn: "Kronelys" },
  { url: papirkurv, navn: "Grå kurv (svær)" },
  { url: serviet, navn: "Dækkeserviet (findes ikke)" },
];

// Billedet gøres mindre i browseren: hurtigere upload, færre tokens, og modellen ser ikke mere ved 4000 px.
async function formindsk(fil: Blob, maks = 1024): Promise<string> {
  const bmp = await createImageBitmap(fil);
  const f = Math.min(1, maks / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * f);
  c.height = Math.round(bmp.height * f);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.85);
}

const billedeI = (filer: FileList | null | undefined) =>
  Array.from(filer ?? []).find((f) => f.type.startsWith("image/"));

export function Find({ kode }: { kode: string }) {
  const [billede, setBillede] = useState<string | null>(null);
  const [tekst, setTekst] = useState("");
  const [svar, setSvar] = useState<FindSvar | null>(null);
  const [fejl, setFejl] = useState<string | null>(null);
  const [henter, setHenter] = useState(false);
  const [traekker, setTraekker] = useState(false);

  async function vaelgFil(fil: Blob | undefined) {
    setSvar(null);
    setFejl(null);
    if (!fil) return;
    try {
      setBillede(await formindsk(fil));
    } catch {
      setFejl("Billedet kunne ikke læses. Prøv et JPEG- eller PNG-billede.");
    }
  }

  // Ctrl+V med et billede (fx et skærmklip) virker overalt på fanen, undtagen når man skriver i et felt.
  useEffect(() => {
    const indsaet = (e: ClipboardEvent) => {
      const fil = billedeI(e.clipboardData?.files);
      if (!fil) return;
      e.preventDefault();
      vaelgFil(fil);
    };
    window.addEventListener("paste", indsaet);
    return () => window.removeEventListener("paste", indsaet);
  }, []);

  async function soeg(input: { billede?: string | null; tekst?: string } = { billede, tekst }) {
    setHenter(true);
    setFejl(null);
    setSvar(null);
    try {
      const t = input.tekst?.trim();
      const res = await fetch("/api/find", {
        method: "POST",
        headers: { "content-type": "application/json", "x-demo-kode": kode },
        body: JSON.stringify({ ...(t ? { tekst: t } : {}), ...(input.billede ? { billede: input.billede } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.fejl ?? `Fejl ${res.status}`);
      setSvar(data as FindSvar);
    } catch (e) {
      setFejl(e instanceof Error ? e.message : String(e));
    } finally {
      setHenter(false);
    }
  }

  // Et klik på et eksempelfoto vælger det og søger med det samme.
  async function proevFoto(url: string) {
    setFejl(null);
    setSvar(null);
    try {
      const b = await formindsk(await (await fetch(url)).blob());
      setBillede(b);
      setTekst("");
      await soeg({ billede: b });
    } catch {
      setFejl("Eksempelbilledet kunne ikke hentes.");
    }
  }

  return (
    <>
      <p className="intro">
        Står man med en vare uden stregkode, kan man tage et billede af den eller beskrive den. Modellen beskriver kun
        varen. Vektorer finder de tre nærmeste i kataloget, og faste regler afgør, om svaret er sikkert. Er det ikke
        sikkert, siger siden det i stedet for at gætte.
      </p>

      <section
        className={`kort ${traekker ? "traekker" : ""}`}
        onDragOver={(e) => (e.preventDefault(), setTraekker(true))}
        onDragLeave={() => setTraekker(false)}
        onDrop={(e) => {
          e.preventDefault();
          setTraekker(false);
          vaelgFil(billedeI(e.dataTransfer.files));
        }}
      >
        <div className="eksempelfotos">
          <span className="etiket">Prøv et foto fra testsættet</span>
          <div className="fotoraekke">
            {EKSEMPELFOTOS.map((f) => (
              <button key={f.navn} className="fotoknap" onClick={() => proevFoto(f.url)} disabled={henter} title={f.navn}>
                <img src={f.url} alt={f.navn} loading="lazy" />
                <span>{f.navn}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="find-input">
          <div className="foto">
            {billede ? (
              <>
                <img src={billede} alt="Det valgte billede af varen" />
                <button className="lille" onClick={() => (setBillede(null), setSvar(null))}>
                  Fjern billedet
                </button>
              </>
            ) : (
              <label className="vaelg-foto">
                <span>Tag eller vælg et billede</span>
                <small>eller træk det hertil, eller indsæt med Ctrl+V</small>
                <input type="file" accept="image/*" capture="environment" onChange={(e) => vaelgFil(e.target.files?.[0])} />
              </label>
            )}
          </div>
          <div className="beskriv">
            <label>
              {billede ? "Tilføj evt. en beskrivelse" : "Eller beskriv varen"}
              <textarea rows={3} maxLength={300} value={tekst} onChange={(e) => setTekst(e.target.value)} />
            </label>
            <div className="eksempler">
              {EKSEMPLER.map((e) => (
                <button key={e} className="lille" onClick={() => (setTekst(e), setBillede(null), setSvar(null))}>
                  {e}
                </button>
              ))}
            </div>
            <div className="raekke handling">
              <span />
              <button onClick={() => soeg()} disabled={henter || (!billede && !tekst.trim())}>
                {henter ? "Leder …" : "Find varen"}
              </button>
            </div>
          </div>
        </div>
        {fejl && <p className="fejl">{fejl}</p>}
      </section>

      {svar && <FindResultat svar={svar} />}

      <footer>
        Kataloget er 31 opdigtede varer. I drift ville varerne komme fra PIM-systemet. Beskrivelsen er lavet af AI (
        {svar?.model ?? "gpt-4.1-mini"} i Microsoft Foundry); varen er fundet med text-embedding-3-small og afgjort af faste
        regler.
      </footer>
    </>
  );
}

function FindResultat({ svar }: { svar: FindSvar }) {
  const b = svar.beskrivelse;
  const nr1 = svar.bud[0];
  const set = [
    b.type,
    b.materiale !== "ukendt" && b.materiale,
    b.farve,
    b.form,
    b.stoerrelse_cm && `ca. ${Math.round(b.stoerrelse_cm)} cm`,
    b.detaljer,
  ].filter(Boolean);
  return (
    <section className="kort">
      <div className={`status ${svar.sikker ? "klar" : "koe"}`}>
        {svar.sikker && nr1
          ? `Sikker: ${nr1.vare.navn}, ${nr1.vare.varenummer}`
          : `Ikke sikker: ${svar.grund}. Tjek varenummeret på varen, eller spørg en kollega.`}
      </div>
      <p className="set">
        <strong>Det så modellen:</strong> {set.join(" · ")}
      </p>
      <div className="bud">
        {svar.bud.map((bud, i) => (
          <BudKort key={bud.vare.varenummer} bud={bud} nr={i + 1} valgt={svar.sikker && i === 0} />
        ))}
      </div>
      <p className="maal">
        {svar.sekunder.toFixed(1)} s · {svar.tokens.ind + svar.tokens.ud} tokens + {svar.tokens.vektor} til vektoren
        {svar.pris_usd != null && ` · ${svar.pris_usd.toFixed(4)} USD`}
      </p>
    </section>
  );
}

const MAERKE: Record<Maerke, string> = { ja: "✓", nej: "✗", "?": "?" };

function BudKort({ bud, nr, valgt }: { bud: Bud; nr: number; valgt: boolean }) {
  const { vare, score, felter } = bud;
  return (
    <div className={`budkort ${valgt ? "valgt" : ""}`}>
      <div className="raekke">
        <h3>
          {nr}. {vare.navn}
        </h3>
        <span className="score" title="Cosinus-lighed mellem beskrivelsen og varen. Det er ikke en sandsynlighed.">
          lighed {score.toFixed(2).replace(".", ",")}
        </span>
      </div>
      <p className="vareinfo">
        {vare.varenummer} · {vare.maal} · {vare.pris} kr.
      </p>
      <p className="vareinfo">
        {vare.materiale}, {vare.farve}, {vare.form}
      </p>
      <ul className="felter">
        {(["materiale", "farve", "stoerrelse"] as const).map((k) => (
          <li key={k} className={felter[k] === "ja" ? "ok" : felter[k] === "nej" ? "ikke-ok" : "ukendt"}>
            {MAERKE[felter[k]]} {k === "stoerrelse" ? "størrelse" : k}
          </li>
        ))}
      </ul>
    </div>
  );
}
