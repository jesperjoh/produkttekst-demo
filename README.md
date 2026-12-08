# Produkttekst-demo

Oversætter danske produkttekster til engelsk, tysk, fransk og svensk og tjekker bagefter, at mål, antal, materialer, plejeanvisninger og advarsler stadig står rigtigt. Tekster, hvor bare ét faktum mangler i én version, går i en kø til et menneske i stedet for ud.

Bygget i Microsoft Foundry med gpt-4.1-mini. Testteksterne er skrevet til demoen og handler om almindelige ting fra et hjem.

Siden kører på Azure Static Web Apps: https://blue-wave-09c28a10f.5.azurestaticapps.net (kræver adgangskode, fordi hvert kald koster penge).

## Sådan virker tjekket

1. Modellen oversætter teksten.
2. En anden forespørgsel får de danske fakta og oversættelsen og svarer for hvert faktum: fundet eller ej, med et citat fra oversættelsen.
3. Koden stoler ikke blindt på svaret. Citatet skal stå i oversættelsen (sammenlignet på bogstaver og tal), og tallene i faktummet skal stå i citatet. Ellers er faktummet ikke fundet. Værnene ligger i `src/vaern.ts` og har deres egen test.
4. Mangler et svar, eller fejler et kald, går teksten i køen. En fejl bliver aldrig til "klar".

## Resultater (8/12 2026, gpt-4.1-mini, GlobalStandard)

| Test | Resultat |
| --- | --- |
| Kendte forkerte oversættelser (tommer for cm, advarsel væk, 40 → 60 grader m.fl.) | 8 af 8 fanget |
| Kendte rigtige oversættelser | 0 af 4 stoppet |
| 20 tekster × 4 sprog, hele vejen | 19 klar, 1 i køen |
| Tokens for de 20 tekster | 39.130 ind, 9.483 ud (160 kald) |
| Pris | 0,031 USD i alt, 0,0015 USD pr. tekst med fire sprog |
| Tid | 168 s i alt, cirka 8 s pr. tekst |

Priserne er Microsofts listepriser for global behandling: 0,40 USD pr. million tokens ind og 1,60 USD ud ([Azure Retail Prices API](https://prices.azure.com/api/retail/prices), hentet 8/12 2026).

**Den ene i køen er et falsk stop.** Den franske oversættelse af t14 var god, men modellen citerede "oreillers" i stedet for "oreiller", så citat-værnet afviste faktummet. Reglen er beholdt med vilje: et falsk stop koster et menneske et blik, en falsk godkendelse kan koste en manglende advarsel.

**Undervejs:**
- Første kørsel af tjekket afviste rigtige citater, fordi modellen ødelagde specialtegn ("×" faldt ud, "é" kom som et kontroltegn). Værnet sammenligner nu kun bogstaver og tal og reparerer tegnet.
- Første fulde kørsel gav 16 af 20: tre tekster ramte loftet over kald pr. minut (fejl 429) og gik i køen, som de skal, og én blev stoppet, fordi "herbe marine" (søgræs) ikke blev godkendt. Sprogene køres nu efter hinanden.

## Det, demoen ikke viser

- 20 tekster og 12 kendte oversættelser er et lille testsæt, skrevet af mig. To kørsler er ikke en statistik.
- Fakta er skrevet i hånden. I drift skal de komme fra produktdata, ikke fra en model.
- Kaldene behandles globalt. I drift ville jeg bruge DataZone, så de bliver i EU (cirka 10 % dyrere: 0,44 og 1,76 USD).
- Siden og API'et ligger i East US 2, fordi West Europe ikke tog imod nye Static Web Apps (8/12 2026). Der går ingen persondata igennem demoen; i drift skal det ligge i EU.
- Tjekket ser kun efter de fakta, det får. En oversættelse, der tilføjer noget forkert, bliver ikke fanget.

## Siden

En lille React-side (`web/`): dansk tekst og fakta ind, fire oversættelser ud med et grønt eller rødt mærke pr. faktum, og citatet markeret i teksten. Tekster, der ikke holder, lander i en godkendelseskø med knapperne Godkend og Afvis. Kaldet til modellen sker på serveren (`src/behandl.ts`), så nøglen aldrig kommer i browseren; den lokale server og Azure Functions (`api/`) bruger den samme behandler. Køen gemmes i browseren, hvilket er nok til en demo; i drift hører den hjemme i en database. Sprogene køres efter hinanden, ligesom i testkørslerne, så et svar tager 10-25 sekunder.

## Find varen

Fanen "Find varen" er til en medarbejder, der står med en vare uden stregkode. Man tager et billede af varen eller beskriver den, og siden viser de tre nærmeste varer i kataloget og siger "sikker" eller "ikke sikker".

Modellen bestemmer ikke, hvilken vare det er:

1. gpt-4.1-mini beskriver varen i faste felter: type, materiale og farvegruppe fra lukkede lister, form, størrelse og detaljer (`src/find.ts`). Uden billede må den kun bruge det, teksten siger. Står der intet tal i teksten, sletter koden størrelsen, uanset hvad modellen har skrevet.
2. Beskrivelsen laves til en vektor med text-embedding-3-small og sammenlignes med katalogets vektorer (`data/katalog-vektorer.json`, lavet med `npm run katalog`). Kataloget og beskrivelsen er skrevet i samme opbygning, så de sammenlignes på lige fod.
3. Faste regler afgør "sikker": lighed over 0,55, materiale, farve og størrelse må ikke tale imod, og ligger nr. 1 og nr. 2 tæt, skal felterne skille dem ad. Ellers står der "ikke sikker" og hvorfor.

Kataloget er 31 opdigtede varer (`data/katalog.json`) med bevidst forvekslelige naboer: to krus i hver sin farve, rund og firkantet kurv, kurv i søgræs og i papirsnor. Et kald koster cirka 0,0004 USD med tekst og 0,0007 USD med billede.

Testsættet (`npm run test:find`, 22 søgninger skrevet som en medarbejder ville skrive dem, 4 af dem efter varer, der ikke findes), 9/12 2026:

| | Første kørsel | Efter rettelser |
|---|---|---|
| Rigtig vare som nr. 1 | 14 af 18 | 16 af 18 |
| Rigtig vare i top 3 | 17 af 18 | 18 af 18 |
| Sikker og rigtig | 9 af 18 | 16 af 18 |
| Falsk "sikker" | 1 | 0 |
| Findes ikke, og siden sagde "ikke sikker" | 4 af 4 | 4 af 4 |

**Tallene er for gode.** Rettelserne er lavet ud fra det samme testsæt, og jeg har selv skrevet både katalog og søgninger. Den største rettelse var, at modellen fandt på ting ved ren tekst: "kantet kurv af græs" fik et håndtag, og "lille" blev til 5 cm.

**Fotos** (`npm run test:find -- data/find-fotos.json`): 10 billeder, lavet med AI ud fra beskrivelser, jeg skrev før kataloget var færdigt, som almindelige mobilfotos: en hånd i billedet, lagerlys, modlys. Én af dem, en rund dækkeserviet i søgræs, findes ikke i kataloget. Reglerne er ikke ændret efter fotoresultatet. Billederne ligger i 1024 px, ligesom siden sender dem.

| | Kørsel 1 | Kørsel 2 |
|---|---|---|
| Rigtig vare som nr. 1 | 7 af 9 | 7 af 9 |
| Rigtig vare i top 3 | 8 af 9 | 8 af 9 |
| Sikker og rigtig | 5 af 9 | 6 af 9 |
| Falsk "sikker" | 0 | 0 |
| Findes ikke, og siden sagde "ikke sikker" | 1 af 1 | 1 af 1 |

Hvad der gik galt:
- Kurven i grå papirsnor blev beskrevet som søgræs. Materialet kan ikke ses sikkert på et foto; farven passede ikke, så den blev stoppet.
- Koppen uden hank blev kaldt et krus, og så lå tre krus øverst. Den eneste, der ikke kom i top 3. Typen vejer tungt i vektoren.
- Dækkeservietten var tæt på at blive et falsk "sikker": modellen skønnede den til 30 cm, og så passede grydeunderlaget på 20 cm inden for størrelsesreglen. Den blev kun stoppet, fordi to bud lå for tæt.
- Brættet skiftede fra "ikke sikker" til "sikker" mellem to kørsler med samme billede. Grænsetilfælde vipper, også ved temperatur 0.

Ingen falske "sikker" i 31 søgninger og fotos er lovende, men for få til at sige noget om drift. Næste skridt ville være rigtige fotos fra butikkerne og varer fra PIM i stedet for et opdigtet katalog.

## Rigtige produktdata

`test:tekster` kan også køre andre tekster i samme format som testsættet: `npm run test:tekster -- data/andre-tekster.json`. Det er prøvet 8/12 2026 på fire rigtige produkter fra en dansk webshop, hvor fakta blev bygget af webshoppens strukturerede felter (mål, materialer, antal, pleje, sikkerhed) og ikke af en model, så det svarer til "fakta fra produktdata" i drift. Data og hentescript ligger ikke i repoet, fordi teksterne ikke er mine.

Første kørsel gav 1 af 4 klar, og alle stop var falske: fakta stod i lister ("Mål: bredde 2,2 cm, højde 35 cm"), tjekket forkortede citatet med "...", og citat-værnet afviste det. Med ét mål pr. linje og materialerne som ét faktum gav anden kørsel 3 af 4, uden at prompten var ændret. Den sidste gik i køen, fordi tjekket ikke svarede på ét faktum.

## Claude Code og Azure MCP

`.mcp.json` giver Claude Code adgang til Foundry gennem Microsofts Azure MCP Server: kun Foundry-værktøjerne (`--namespace foundryextensions`) og kun læsning (`--read-only`). Den logger ind med Azure CLI (`az login`). Fra Claude Code i denne mappe kan man fx bede om at liste deployments på ressourcen eller sende en tekst gennem deploymentet `tekster`. Afprøvet 8/12 2026 med Azure MCP Server 3.0.2: værktøjet `foundryextensions_openai_models-list` fandt `tekster` (gpt-4.1-mini).

## Kør

```
npm install
cp .env.example .env      # udfyld endpoint, nøgle og deployment-navn
npm run test:vaern        # værnene, uden Azure
npm run ping              # virker forbindelsen?
npm run test:tjek         # fanger tjekket kendte fejl?
npm run test:tekster      # hele vejen for 20 tekster
npm run katalog           # vektorer til "Find varen" (når data/katalog.json ændres)
npm run test:find         # "Find varen" på 22 søgninger

npm run dev:api           # API på localhost:7071
npm run dev:web           # siden på localhost:5173
```

Resultaterne gemmes i `resultater/`.
