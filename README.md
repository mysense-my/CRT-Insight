# CRT Insights Technologies — website mockup

Homepage mockup for CRT Insights Technologies (ERP consultancy, est. 2006 —
Johor Bahru, Kuala Lumpur, Singapore). Phase 1 covers the homepage only.

## Stack
Plain HTML, CSS and vanilla JavaScript. No build step.
Open `index.html`, or serve the folder with any static server.

```
index.html          homepage
css/style.css       design system + all components
js/main.js          scroll effects, ticker, counters, carousel, lightbox
js/lenis.min.js     Lenis 1.3.11 smooth scrolling (MIT), vendored
assets/img/         photography
```

## Notes
- Light theme on CRT's own palette: navy `#002B5D`, blue `#007AB9`,
  near-white `#F7FBFC`. Tokens sit at the top of `css/style.css`.
- Fonts: Hanken Grotesk + IBM Plex Mono (Google Fonts).
- Scroll effects: Lenis smooth scrolling, stacking service cards, the hero
  dashboard settling flat, a sticky how-we-work visual, word reveals.
  All are skipped under `prefers-reduced-motion`.
- Photography is CRT's own and is shown unfiltered: every photo container's
  aspect ratio matches its image, so nothing is cropped by the layout.
- The homepage video opens a YouTube player only on click, from
  `youtube-nocookie.com`, so nothing is requested until a visitor chooses to watch.
- Some copy is still placeholder pending client sign-off.
- The earlier three-page version (home, about, contact) is tagged `v2-three-pages`.
