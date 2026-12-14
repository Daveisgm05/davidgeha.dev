# Redesign rules: change the look, not what search engines read

A UI/UX redesign of davidgeha.dev must leave every word, tag and address that Google, AI crawlers (ChatGPT, Perplexity,
Claude, Gemini) and the seo-geo-engine read exactly as it is. The check in `scripts/seo-parity/` proves it: it builds
`main` and the redesign, then compares every page as raw HTML (what AI crawlers read) and as the JS-rendered phone
page (what Googlebot reads), plus mobile speed. Any difference fails.

## What the redesign may change
- CSS: `src/styles/*`, `src/pages.css`, colours, type, spacing, layout, responsive behaviour.
- Motion and visuals: `src/motion/*`, `src/pages.js`, canvases, video, decorative pictures (`alt=""`).
- Markup structure: wrappers, class names, `data-*` hooks, element order *inside the same reading order*, in
  `src/components/*`, `src/App.jsx`, the templates in `scripts/build-pages.mjs` and the static hero in `index.html`.

## Rules
1. **Same words, same order.** No copy is added, removed, reworded or moved to another place in the reading order:
   headings, paragraphs, buttons, nav and footer labels, captions. Decoration carries no words: use symbols,
   pseudo-element `content`, SVG or canvas. Never reveal text by rewriting it (`splitWords()` keeps `textContent`).
2. **Copy that is visible now stays visible.** Do not move it behind tabs, hover, carousels or closed accordions.
3. **Same head.** `<title>`, meta description, robots, canonical, Open Graph and Twitter tags, `<html lang>` and every
   JSON-LD block stay byte-for-byte the same. In `index.html` keep `<title>…</title>` and
   `<meta name="description" content="…">` written exactly that way: the engine edits them by pattern.
4. **Same headings.** Same levels in the same order, one `<h1>` per page. Make a heading look bigger or smaller with
   CSS; never change `h2` to `h3` (or a heading to a `div`) for looks.
5. **Same links.** Every link keeps its address, its text and its `rel`. The `mailto:`, `tel:` and `wa.me` links stay
   in the HTML the server sends. Nav, footer page list and breadcrumbs keep every entry.
6. **Same pictures.** Content pictures keep `src`, `alt`, `width` and `height`. Any new `<img>` has `alt` (empty if
   decorative) and `width`/`height`.
7. **Copy stays in the HTML the server sends.** Content pages stay static HTML from `scripts/build-pages.mjs`. The home
   page keeps its static hero and the `<noscript>` mirror written by `scripts/sync-static.mjs`. Nothing moves to
   client-only rendering.
8. **Same addresses and files.** No new, renamed or removed URLs and no new redirects. Leave `vercel.json`,
   `public/robots.txt`, `public/llms.txt`, `public/sitemap.xml` (generated), the OG images, the favicon and the
   IndexNow key file untouched.
9. **Keep the SEO engine working.**
   - Page modules in `src/pages/*.js` keep their fields and layout: `title:` and `description:` on one line each,
     `faq: [` with one `{ q, a }` per line, `export default {…};` last in the file. `render()` in `build-pages.mjs`
     keeps using every field: `path title ogTitle ogType description schemaType about datePublished dateModified
     crumbs navLabel h1 lead meta body faq faqTitle ctaTitle ctaText extraSchema hero word eyebrow marquee ogImage ogImageAlt`.
   - Keep styling the classes in the HTML the engine writes into `body`: `section container section__grid
     section__label eyebrow prose glance glance--1…4 cards cards--2 cards--3 card num meta lead`, plus bare `table`,
     `ul`, `blockquote`, `cite` inside `.prose`.
   - Keep the `generate_lead` click script on every page (the engine counts leads by it) and the GA4/Clarity loader.
10. **No slower on phones.** The hero paints from static markup (largest paint), page CSS stays inlined, fonts stay
    self-hosted and preloaded, heavy motion and three.js load late. The check fails on a drop of more than 3 points in
    the mobile Lighthouse score, 10% on largest paint, 0.02 on layout shift, 25% on blocking time or 15% on page weight.

## How to run the check
- Automatically: open the redesign PR from a branch named `redesign/…` or `ui/…`; the `seo-parity` workflow runs the
  full check (raw, rendered, speed) and must pass before merging.
- Locally (raw HTML only, no browser needed): `npm run seo:check` compares `origin/main` with your working tree.
  Add `--rendered --speed` when Chrome, `playwright-core` and `lighthouse` are available (`SEO_PARITY_TOOLS`).
- Any two sources: `npm run seo:check -- --before <src> --after <src>`, where a source is `ref:<git ref>`,
  `build:<repo folder>`, a built `dist` folder, a URL or a saved snapshot `.json`.
- Tests of the check itself: `npm run test:seo-parity`.

## Launching
1. Merge right after a Monday or Saturday 6:30 SEO run has finished and its PRs are merged, so the redesign is not
   mixed with an engine change and the engine's next run tests the new design.
2. Just before merging: `npm run seo:snapshot -- https://davidgeha.dev --out live-before.json` (add `--rendered`).
3. After the deploy finishes: `npm run seo:check -- --before live-before.json --after https://davidgeha.dev`. This also
   checks redirects, the 404 page and the HSTS header on the live site.
4. If anything slipped: revert the merge commit on `main`; the deploy workflow puts the old design back.

## What the check cannot rule out
- Normal ranking movement that happens every week, design or not.
- Real-visitor speed (Chrome field data) can differ a little from lab Lighthouse; watch it for 28 days.
- A redesign commit that touches `index.html`, `src/content/*` or `scripts/build-pages.mjs` makes the engine log a
  hand edit on those pages and start its 35-day measurement window; it does not undo anything.

## Differences David approved

- **2026-12-14, small labels removed.** David asked for every small decorative label to be removed site-wide ("these small words, remove them completely"). The parity check reports these words as removed, and nothing else:
  - home: the project count "(6)" beside Selected Work, the frame counter "FRAME 01 / 06", the card numbers 01–06, the step numbers 01–03 in About, the "Services" label above the services title, the service numbers 01–06 and the "FAQ" label;
  - every content page: the "FAQ" label above the questions heading.
  Headings, links, pictures and every sentence are unchanged. Hero subtitles ("AI Automation · Lebanon" and each content page's line) stay: they are real copy with the target words.
- **2026-12-14, service descriptions off the home page.** David asked to cut the text in the six Services cards ("we keep the text in the website but just not here, because it is overcrowding the design"). Each home card now shows its title and its link only; the six descriptions are removed from the home page and its `<noscript>` mirror (≈ 320 words; home copy 1,260 → 942 words). Each service stays explained on `/ai-solutions-lebanon/` and on its own page, which the card links to. `src/content/services.js` keeps every `text` for reference. Headings, links, pictures and the intro are unchanged.
