import { useEffect, useState } from "react";
import eksempler from "../../data/testsaet.json";
import { Find } from "./Find";
import { gemKoe, hentKoe } from "./koe";
import {
  SPROGNAVN,
  TYPENAVN,
  type FaktaInput,
  type FaktaType,
  type KoePost,
  type Svar,
  type Version,
} from "./typer";

const tomFakta = (): FaktaInput => ({ type: "maal", da: "" });

type Fane = "tekster" | "find";

export function App() {
  const [fane, setFane] = useState<Fane>(() => (location.hash === "#find" ? "find" : "tekster"));
  const [kode, setKode] = useState(() => localStorage.getItem("produkttekst-kode") ?? "");
  useEffect(() => localStorage.setItem("produkttekst-kode", kode), [kode]);
  useEffect(() => history.replaceState(null, "", fane === "find" ? "#find" : "#"), [fane]);
  useEffect(() => {
    const skift = () => setFane(location.hash === "#find" ? "find" : "tekster");
    window.addEventListener("hashchange", skift);
    return () => window.removeEventListener("hashchange", skift);
  }, []);

  return (
    <main>
      <header className="raekke top">
        <nav className="faner">
          <button className={fane === "tekster" ? "valgt" : ""} onClick={() => setFane("tekster")}>
            Produkttekst med faktatjek
          </button>
          <button className={fane === "find" ? "valgt" : ""} onClick={() => setFane("find")}>
            Find varen
          </button>
        </nav>
        <label className="kode">
          Adgangskode
          <input type="password" value={kode} onChange={(e) => setKode(e.target.value)} />
        </label>
      </header>
      {fane === "tekster" ? <Tekster kode={kode} /> : <Find kode={kode} />}
    </main>
  );
}

function Tekster({ kode }: { kode: string }) {
  const [tekst, setTekst] = useState("");
  const [fakta, setFakta] = useState<FaktaInput[]>([tomFakta()]);
  const [svar, setSvar] = useState<Svar | null>(null);
  const [fejl, setFejl] = useState<string | null>(null);
  const [henter, setHenter] = useState(false);
  const [koe, setKoe] = useState<KoePost[]>(hentKoe);

  useEffect(() => gemKoe(koe), [koe]);

  function vaelgEksempel(id: string) {
    const e = eksempler.find((x) => x.id === id);
    if (!e) return;
    setTekst(e.da);
    setFakta(e.fakta.map((f) => ({ type: f.type as FaktaType, da: f.da })));
    setSvar(null);
    setFejl(null);
  }

  async function koer() {
    setHenter(true);
    setFejl(null);
    setSvar(null);
    try {
      const res = await fetch("/api/oversaet", {
        method: "POST",
        headers: { "content-type": "application/json", "x-demo-kode": kode },
        body: JSON.stringify({ tekst, fakta: fakta.filter((f) => f.da.trim()) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.fejl ?? `Fejl ${res.status}`);
      const s = data as Svar;
      setSvar(s);
      if (s.status === "koe") {
        setKoe((k) => [
          { id: crypto.randomUUID(), tid: new Date().toISOString(), dansk: tekst, svar: s, afgoerelse: "venter" },
          ...k,
        ]);
      }
    } catch (e) {
      setFejl(e instanceof Error ? e.message : String(e));
    } finally {
      setHenter(false);
    }
  }

  const afgoer = (id: string, afgoerelse: KoePost["afgoerelse"]) =>
    setKoe((k) => k.map((p) => (p.id === id ? { ...p, afgoerelse } : p)));

  return (
    <>
      <p className="intro">
        Skriv en dansk produkttekst og de fakta, der skal holde. Teksten oversættes til fire sprog, og hvert faktum
        tjekkes i hver version. Mangler ét faktum ét sted, går teksten i køen til et menneske.
      </p>

      <section className="kort">
        <div className="raekke">
          <label>
            Eksempel
            <select value="" onChange={(e) => vaelgEksempel(e.target.value)}>
              <option value="">Vælg et eksempel …</option>
              {eksempler.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.da.slice(0, 60)}…
                </option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Dansk tekst
          <textarea rows={3} maxLength={800} value={tekst} onChange={(e) => setTekst(e.target.value)} />
        </label>

        <div className="fakta">
          <span className="etiket">Fakta, der skal holde i alle sprog</span>
          {fakta.map((f, i) => (
            <div className="faktum" key={i}>
              <select
                value={f.type}
                onChange={(e) =>
                  setFakta(fakta.map((x, j) => (j === i ? { ...x, type: e.target.value as FaktaType } : x)))
                }
              >
                {Object.entries(TYPENAVN).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <input
                value={f.da}
                maxLength={200}
                placeholder="fx 40 × 25 cm eller ikke egnet til børn under 3 år"
                onChange={(e) => setFakta(fakta.map((x, j) => (j === i ? { ...x, da: e.target.value } : x)))}
              />
              <button className="lille" onClick={() => setFakta(fakta.filter((_, j) => j !== i))} aria-label="Fjern">
                ×
              </button>
            </div>
          ))}
          {fakta.length < 10 && (
            <button className="lille" onClick={() => setFakta([...fakta, tomFakta()])}>
              + Faktum
            </button>
          )}
        </div>

        <div className="raekke handling">
          <span />
          <button onClick={koer} disabled={henter || !tekst.trim() || !fakta.some((f) => f.da.trim())}>
            {henter ? "Oversætter og tjekker …" : "Oversæt og tjek"}
          </button>
        </div>
        {fejl && <p className="fejl">{fejl}</p>}
      </section>

      {svar && <Resultat svar={svar} />}

      <Koe koe={koe} afgoer={afgoer} ryd={() => setKoe((k) => k.filter((p) => p.afgoerelse === "venter"))} />

      <footer>
        Teksterne er lavet af AI ({svar?.model ?? "gpt-4.1-mini"} i Microsoft Foundry) og tjekket automatisk. Tjekket ser
        kun efter de fakta, du angiver: en oversættelse, der tilføjer noget forkert, bliver ikke fanget.
      </footer>
    </>
  );
}

function Resultat({ svar }: { svar: Svar }) {
  const navn = new Map(svar.fakta.map((f) => [f.id, f]));
  return (
    <section className="kort">
      <div className={`status ${svar.status}`}>
        {svar.status === "klar" ? "Klar til brug: alle fakta holder i alle fire sprog" : "Lagt i køen: et menneske skal se på den"}
      </div>
      <div className="sprog">
        {svar.versioner.map((v) => (
          <SprogKort key={v.sprog} version={v} navn={navn} />
        ))}
      </div>
      <p className="maal">
        {svar.sekunder.toFixed(1)} s · {svar.tokens.ind + svar.tokens.ud} tokens
        {svar.pris_usd != null && ` · ${svar.pris_usd.toFixed(4)} USD`}
      </p>
    </section>
  );
}

function SprogKort({ version, navn }: { version: Version; navn: Map<string, { da: string; type: FaktaType }> }) {
  if (version.fejl) {
    return (
      <div className="sprogkort fejlkort">
        <h3>{SPROGNAVN[version.sprog]}</h3>
        <p className="fejl">Kaldet fejlede: {version.fejl}</p>
      </div>
    );
  }
  return (
    <div className="sprogkort">
      <h3>{SPROGNAVN[version.sprog]}</h3>
      <p className="oversaettelse">
        <Markeret tekst={version.tekst} citater={version.domme.filter((d) => d.ok).map((d) => d.citat)} />
      </p>
      <ul className="domme">
        {version.domme.map((d) => (
          <li key={d.id} className={d.ok ? "ok" : "ikke-ok"} title={d.citat ? `Citat: ${d.citat}` : undefined}>
            <span className="maerke">{d.ok ? "✓" : "✗"}</span>
            <span>
              <strong>{navn.get(d.id)?.da}</strong>
              {!d.ok && <span className="grund"> {d.grund}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Markér de citater, der står ordret i oversættelsen, så man kan se, hvor faktummet står.
function Markeret({ tekst, citater }: { tekst: string; citater: string[] }) {
  const lav = tekst.toLowerCase();
  const steder = citater
    .map((c) => ({ start: lav.indexOf(c.toLowerCase()), laengde: c.length }))
    .filter((s) => s.start >= 0 && s.laengde > 0)
    .sort((a, b) => a.start - b.start);
  const dele: React.ReactNode[] = [];
  let pos = 0;
  for (const s of steder) {
    if (s.start < pos) continue;
    dele.push(tekst.slice(pos, s.start), <mark key={s.start}>{tekst.slice(s.start, s.start + s.laengde)}</mark>);
    pos = s.start + s.laengde;
  }
  dele.push(tekst.slice(pos));
  return <>{dele}</>;
}

function Koe({
  koe,
  afgoer,
  ryd,
}: {
  koe: KoePost[];
  afgoer: (id: string, a: KoePost["afgoerelse"]) => void;
  ryd: () => void;
}) {
  const venter = koe.filter((p) => p.afgoerelse === "venter").length;
  return (
    <section className="kort">
      <div className="raekke">
        <h2>
          Godkendelseskø <span className="antal">{venter} venter</span>
        </h2>
        {koe.length > venter && (
          <button className="lille" onClick={ryd}>
            Ryd afgjorte
          </button>
        )}
      </div>
      {koe.length === 0 && <p className="tom">Køen er tom. Tekster, hvor et faktum ikke holder, lander her.</p>}
      {koe.map((p) => {
        const navn = new Map(p.svar.fakta.map((f) => [f.id, f.da]));
        const stop = p.svar.versioner.flatMap((v) =>
          v.fejl
            ? [`${SPROGNAVN[v.sprog]}: kaldet fejlede`]
            : v.domme.filter((d) => !d.ok).map((d) => `${SPROGNAVN[v.sprog]}: ${navn.get(d.id)} – ${d.grund}`),
        );
        return (
          <div key={p.id} className={`koepost ${p.afgoerelse}`}>
            <p className="dansk">{p.dansk}</p>
            <ul>
              {stop.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            {p.afgoerelse === "venter" ? (
              <div className="raekke">
                <button onClick={() => afgoer(p.id, "godkendt")}>Godkend</button>
                <button className="sekundaer" onClick={() => afgoer(p.id, "afvist")}>
                  Afvis
                </button>
              </div>
            ) : (
              <p className="afgjort">{p.afgoerelse === "godkendt" ? "Godkendt af et menneske" : "Afvist"}</p>
            )}
          </div>
        );
      })}
    </section>
  );
}
