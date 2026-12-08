# Produkttekst-demo

Oversætter danske produkttekster til engelsk, tysk, fransk og svensk og tjekker bagefter, at mål, antal, materialer, plejeanvisninger og advarsler stadig står rigtigt. Tekster, hvor bare ét faktum mangler i én version, går i en kø til et menneske i stedet for ud.

Bygget i Microsoft Foundry med en GPT-model. Testteksterne er skrevet til demoen og handler om almindelige ting fra et hjem.

## Sådan virker tjekket

1. Modellen oversætter teksten.
2. En anden forespørgsel får de danske fakta og oversættelsen og svarer for hvert faktum: fundet eller ej, med et ordret citat.
3. Koden stoler ikke blindt på svaret. Citatet skal stå ordret i oversættelsen, og tallene i faktummet skal stå i citatet. Ellers er faktummet ikke fundet.
4. Mangler et svar, eller fejler et kald, går teksten i køen. En fejl bliver aldrig til "klar".

## Kør

```
npm install
cp .env.example .env      # udfyld endpoint, nøgle og deployment-navn
npm run ping              # virker forbindelsen?
npm run test:tjek         # fanger tjekket kendte fejl?
npm run test:tekster      # hele vejen for 20 tekster
```

Resultaterne gemmes i `resultater/`.

## Resultater

Ikke kørt endnu.
