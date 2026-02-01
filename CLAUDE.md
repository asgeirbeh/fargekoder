# CLAUDE.md - Fargekoder

## Project Overview

Fargekoder is a web application by M51 Marketing that analyzes websites and images to extract color palettes, typography, and design elements. It provides AI-driven palette suggestions based on 12 color theory approaches. The UI is in Norwegian.

## Tech Stack

- **Framework:** Next.js 16.0.3 with App Router
- **Runtime:** React 19.2.0 (client components)
- **Language:** JavaScript (`.js` files despite TypeScript config being present)
- **Styling:** CSS Modules + global CSS custom properties
- **HTML Parsing:** Cheerio 1.1.2 (server-side website scraping)
- **Color Extraction:** ColorThief 2.6.0 (client-side image analysis)
- **Font:** Inter (Google Fonts, loaded via `next/font`)

## Project Structure

```
app/
  layout.js              # Root layout (html lang="no", Inter font, metadata)
  page.js                # Home page - main client component orchestrating the app
  page.module.css        # Home page styles
  globals.css            # Global CSS variables and base styles (light/dark themes)
  api/
    analyze/
      route.js           # POST /api/analyze - server-side website analysis endpoint

components/
  UrlInput.js            # URL input form with validation
  UrlInput.module.css
  ImageUpload.js         # Drag-and-drop image upload with ColorThief extraction
  ImageUpload.module.css
  ResultsView.js         # Displays extracted colors/fonts, integrates PaletteSuggestions
  ResultsView.module.css
  PaletteSuggestions.js  # Cycles through 12 color-theory palette types
  PaletteSuggestions.module.css

lib/
  extract.js             # Color/font extraction from HTML+CSS (regex, normalization, dedup)
  paletteGenerator.js    # 12 palette generators using HSL color space manipulation

public/
  m51-logo.png           # M51 Marketing logo
```

## Commands

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Production build
npm start        # Start production server
npm run lint     # Run ESLint
```

## Architecture & Data Flow

1. **URL Analysis:** User submits URL -> `POST /api/analyze` -> server fetches HTML + external CSS -> `extractColors()` and `extractFonts()` run in parallel -> returns `{ colors: string[], fonts: string[] }`
2. **Image Analysis:** User uploads/drops image -> `ColorThief.getPalette()` runs client-side -> extracts 10 colors as hex
3. **Palette Generation:** `ResultsView` passes extracted colors to `PaletteSuggestions` -> `generatePalette()` picks a colorful base color -> applies one of 12 color theory transformations in HSL space -> returns 5-color palette

## Key Conventions

### Component Patterns
- All components use `'use client'` directive (React client components)
- Components are default exports: `export default function ComponentName()`
- Each component has a co-located `.module.css` file
- State management is local (useState/useRef) - no global state library
- Props use callback pattern: `onAnalyze`, `onColorsExtracted`

### Styling Conventions
- CSS Modules for component-scoped styles (import as `styles`)
- Global CSS variables defined in `globals.css` under `:root`
- Dark mode via `@media (prefers-color-scheme: dark)` on `:root`
- Brand color: `--primary: #FF3B47`
- Font: `--font-sans: 'Inter', sans-serif`
- Standard spacing with `--radius: 0.5rem` for border radius

### API Route Conventions
- Uses Next.js Route Handlers (`NextResponse.json()`)
- URL validation on both client and server side
- Timeout: 10s for main fetch, 3s for stylesheet fetches
- Custom User-Agent header to avoid bot blocking
- Error responses: 400 (bad input), 502 (network/timeout), 500 (server error)

### Color Handling
- All colors normalized to lowercase hex format (`#rrggbb`)
- Color similarity uses Euclidean RGB distance with threshold of 45
- Extracts up to 10 distinct colors from websites, sorted by frequency
- Palette generator prefers colorful (non-grayscale) base colors with saturation > 10% and lightness between 10-90%
- Color conversions: hex <-> RGB <-> HSL utilities in both `lib/extract.js` and `lib/paletteGenerator.js`

### Language & Localization
- All user-facing text is in Norwegian (`lang="no"` on `<html>`)
- Palette names and descriptions are Norwegian
- Error messages are Norwegian on client, English on server API
- Keep all new UI text in Norwegian

## The 12 Palette Types

| Index | Name | Strategy |
|-------|------|----------|
| 0 | Analog Harmoni | Adjacent hues (±30°, ±60°) |
| 1 | Komplementær Kontrast | Opposite hues (180°) |
| 2 | Triadisk Balanse | 120° spaced hues |
| 3 | Monokromatisk Eleganse | Lightness/saturation variations |
| 4 | Delt Komplementær | Complement ±30° |
| 5 | Moderne Livlig | High saturation variants |
| 6 | Dempet Profesjonell | Low saturation, muted |
| 7 | Høy Kontrast Modig | Light/dark extremes |
| 8 | Mørk & Mystisk | Dark base + light accents |
| 9 | Lys & Luftig | Light base + saturated accents |
| 10 | Natur & Jord | Desaturated earth tones |
| 11 | Cyberpunk Neon | Dark base + 100% saturation neons |

## Important Implementation Details

- `next.config.ts` is minimal (no custom configuration)
- `tsconfig.json` has path alias `@/*` mapping to project root
- No test framework is configured
- No environment variables are required
- No database or external services (stateless, all processing in-memory)
- External stylesheet fetching fails gracefully (continues without styles)
- `lib/extract.js` uses regex-based extraction with CSS variable resolution
- Font extraction filters out generic font families (serif, sans-serif, monospace, etc.) and returns top 5 by frequency
