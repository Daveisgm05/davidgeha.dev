// Progressive enhancement for the static pages (scripts/build-pages.mjs). Every page is
// complete without JS (crawlers and reader modes see everything); this adds the same
// quiet motion as the homepage: smooth scroll, the hero beat and the data-* hooks.
// The page modules' existing classes are mapped onto hooks here, so neither the modules
// nor the SEO engine's generated pages need to know about motion.
import { reduced, lowTier } from './motion/tokens.js';

// The motion engine (GSAP, ScrollTrigger, Lenis: the bulk of the script) is fetched and run only after the page has
// painted its first frame, so its start-up can never land before the hero's paint (the hero is static markup)
const start = async () => {
const { initMotion, heroBeat } = await import('./motion/engine.js');

const tag = (selector, attr, value) => document.querySelectorAll(selector).forEach((el) => {
    if (!el.hasAttribute(attr)) el.setAttribute(attr, value);
});

// the sections' titles move with src/motion/inner.js (Uberdesigner's Rotate X and Focus Reveal), not the engine
tag('.section__head h2, .section__label h2', 'data-anim', 'ud');
tag('.section__head p, .prose.reveal, .toc__inner.reveal', 'data-anim', 'fade');
tag('.reveal-stagger', 'data-anim', 'stagger');
tag('.figure__frame, .card__media', 'data-reveal', 'img');
tag('.band__frame img, .figure__frame img, .card__media img', 'data-parallax', '6');
tag('.cards', 'data-spotlight', '');
tag('.answer-box', 'data-anim', 'fade');
// the way-of-working rail gets the homepage's filling line (decoration only, hidden from readers)
document.querySelectorAll('.rail').forEach((rail) => {
    if (rail.querySelector('.rail__line')) return;
    const line = document.createElement('div');
    line.className = 'rail__line';
    line.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    fill.setAttribute('data-fill', '');
    line.append(fill);
    rail.prepend(line);
});

initMotion();
if (!reduced() && !lowTier()) heroBeat(document.querySelector('.hero'));

// the December 2026 layer (the sections' rhythm, the red ribbon down the page, the hero's turn, depth and lights) is
// its own file, fetched once the page has loaded and gone quiet: the first paint runs exactly the code it ran before
const later = (f) => { const go = () => (window.requestIdleCallback || ((g) => setTimeout(g, 200)))(f, { timeout: 1500 }); document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }); };
later(() => import('./motion/inner.js').then((m) => m.run()));
};
requestAnimationFrame(() => setTimeout(start, 0));
