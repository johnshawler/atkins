# Atkins Music Studios: website redesign

A one-page site built with **three.js r187 (WebGPU renderer, automatic WebGL 2 fallback)** and **Vite 8**.

**Live:** https://johnshawler.github.io/atkins/. Every push to `main` redeploys it through
`.github/workflows/deploy.yml` (GitHub Actions → GitHub Pages).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/, deploy anywhere (Netlify, Cloudflare Pages, GitHub Pages…)
```

## What's in it

- **Playable 3D piano** (`src/stage/Stage.js`): 61 modeled keys with press physics, bloom, floating notes,
  drifting dust and a light that follows what's played. Click, drag for glissando, or use the computer
  keyboard (`A`–`;` white keys, `W E T Y U O P` black keys, `Z`/`X` change octave).
- **Scroll-directed camera**: a three-quarter view in the hero, a rolling overhead shot behind the mission
  statement and a low close-up behind the booking form. Rendering pauses while the 3D isn't on screen.
- **Synthesized piano sound** (`src/audio/piano.js`): Web Audio additive synthesis, no samples to download.
- **Static-first content** (`src/content.js`): lessons, faculty and featured students are rendered into
  the HTML at build time, so the page is readable and indexable without JavaScript. Edit copy there.
- Modern CSS: scroll-driven reveal animations, View Transitions on the faculty filter, the Popover API
  for the mobile menu, `oklch()` colors and self-hosted variable fonts (Fraunces + Inter).
- Respects `prefers-reduced-motion`, drops resolution on slow devices, and falls back to a static
  background if neither WebGPU nor WebGL is available.

## Before going live

- The booking form opens the visitor's email app (`mailto:`). Swap in a form service (Formspree,
  Netlify Forms, etc.) if you want submissions without leaving the page.
- Faculty use monogram avatars; add real headshots in `src/content.js` / `renderFaculty()` if wanted.
- Facts to double-check with the studio: the spelling "AJ Zabel" vs "AJ Zabell" (the old site uses both), and
  that the featured-student and faculty details are still current.
