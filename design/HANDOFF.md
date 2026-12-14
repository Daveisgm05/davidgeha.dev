# Handoff: build hero sample D into the site with the red glasses photo

Written 2026-12-14 by a cloud session that could not reach David's Mac. Continue here on the Mac.

## Where things stand
- Redesign branch: `redesign/quiet-paper` (draft PR #40 "Red room redesign", Vercel preview
  https://david-portfolio-git-redesign-quiet-paper-david-gehas-projects.vercel.app). This branch
  (`david/ecstatic-cori-oohd4u`) is that branch plus this file and `design/hero-samples/`.
- Goal: visual-only redesign (UI/UX, motion), same content, so Google/AI rankings don't move.
  Run the SEO/GEO parity check (`david-portfolio/scripts/seo-parity`, from PR #39) before anything goes live;
  any difference blocks launch. Keep fonts (Inter only) and animation light. Home LCP was 2847 ms on the last CI run (was 2556): watch it.
- David's rules: no status dots, no counters like 04 / 06, no small mono capital labels; no stacked cards;
  no heavy fonts or heavy animation; motion from Blu Edge's `docs/patterns/MOTION_PATTERNS.md` and the
  web-motion-craft skill (`~/Documents/web-motion-craft`, the newer P/V entries too); parallax on images;
  colours only from the red glasses photo (room #080406, maroon #1c0103, oxblood #672017, red #d93134,
  coral #f14b4e, amber #d8843f, copper #a95e38, rose #e4bbad, cream #e3d8db), no blue; hero gradient is
  one smooth SVG gradient; WhatsApp + email contact as simple as possible.
- David rejected the current hero (the light strands from `src/motion/edge.js` are "not what I want at all").
  Four samples were made (`design/hero-samples/`, open `index.html`; also published at
  https://claude.ai/artifact/GFfM3CHB1zwkNFmPGdnrPa). **He picked D ("Depth")**.

## Task
1. Get the red glasses photo from `~/Downloads` (david-red-glasses.png / profile-red-glasses.png; the
   Higgsfield copies return 403). Cut out the background (transparent PNG), crop head-and-shoulders, export
   webp at 520 / 780 / 1049 px wide, and replace `david-portfolio/public/david_transparent*.webp` (or add new
   files and point `PORTRAIT_SRCSET` in `HeroPortrait.jsx` and the preload in `index.html` at them). The depth
   map `public/david_depth.png` belongs to the old photo: regenerate it for the new one, or show the plain
   picture. Alt stays "David Geha".
2. Rebuild the home hero as sample D (`design/hero-samples/d.html`):
   - one smooth SVG radial gradient behind (centred red lamp, see `d.html`), replacing `heroBackdrop.js`'s
     lamp, strands and the `mountEdge` WebGL strands (drop `edge.js` from the hero);
   - "David Geha" huge and centred behind the head (Geha in the coral→amber→rose gradient), letters rise
     centre-out on load; the head rises in front;
   - background, name, head and copy move by different amounts with the pointer (desktop only);
   - on scroll the name grows and fades behind, the head lags (parallax), the copy lifts out;
   - copy bottom-left (eyebrow, role, subtitle), WhatsApp David + Let's collaborate + socials bottom-right;
     phone layout as in `d.html` at 390 px.
   Keep every word, link, heading level and element order of the hero the same (`Header.jsx` and the static
   copy in `david-portfolio/index.html` must stay identical in text), so parity only shows intended changes.
3. Build, screenshot desktop + phone, run the parity check with speed, then push and update PR #40.
