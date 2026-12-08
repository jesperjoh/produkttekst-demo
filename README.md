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

npm run dev:api           # API på localhost:7071
npm run dev:web           # siden på localhost:5173
```

Resultaterne gemmes i `resultater/`.
