# Fargekoder - M51 Marketing

En moderne webapplikasjon for å analysere nettsider og finne fargepaletter, typografi og logoer. Inkluderer AI-drevne paletteforslag basert på fargeteori.

## Funksjoner

- 🎨 **Fargeanalyse**: Finn de 10 viktigste fargene fra hvilken som helst nettside
- 🔤 **Typografianalyse**: Identifiser de 5 mest brukte fontene
- 🖼️ **Logo-ekstraksjon**: Finn og vis nettsidens logo
- ✨ **Paletteforslag**: Generer uendelige fargepaletter basert på 8 ulike fargeteorier:
  - Analog Harmoni
  - Komplementær Kontrast
  - Triadisk Balanse
  - Monokromatisk Eleganse
  - Delt Komplementær
  - Moderne Livlig
  - Dempet Profesjonell
  - Høy Kontrast Modig
- 📸 **Bildeopplasting**: Last opp bilder for å trekke ut fargepaletter

## Teknologi

- **Next.js 16** - React-rammeverk
- **Cheerio** - HTML-parsing og web scraping
- **ColorThief** - Fargeekstraksjon fra bilder
- **Vanilla CSS** - Custom styling med CSS-moduler

## Kom i gang

### Installasjon

```bash
npm install
```

### Kjør utviklingsserver

```bash
npm run dev
```

Åpne [http://localhost:3000](http://localhost:3000) i nettleseren din.

### Bygg for produksjon

```bash
npm run build
npm start
```

## Bruk

1. Skriv inn en nettside-URL i inputfeltet
2. Klikk "Analyser" for å starte analysen
3. Se fargepaletten, typografi og logo
4. Bla gjennom AI-genererte paletteforslag med pilknappene
5. Klikk på en farge for å kopiere fargekoden

Alternativt kan du laste opp et bilde for å trekke ut farger direkte.

## Utviklet av

M51 Marketing

## Lisens

MIT
