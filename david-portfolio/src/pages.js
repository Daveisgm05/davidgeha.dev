// Progressive enhancement for the static pages (scripts/build-pages.mjs). Every page is
// complete without JS (crawlers and reader modes see everything); this adds the same
// quiet motion as the homepage: smooth scroll, the hero beat and the data-* hooks.
// The page modules' existing classes are mapped onto hooks here, so neither the modules
// nor the SEO engine's generated pages need to know about motion.
import { initMotion, heroBeat } from './motion/engine.js';
import { reduced, lowTier } from './motion/tokens.js';

const tag = (selector, attr, value) => document.querySelectorAll(selector).forEach((el) => {
    if (!el.hasAttribute(attr)) el.setAttribute(attr, value);
});

tag('.section__head h2, .section__label h2', 'data-anim', 'lines');
tag('.section__head p, .prose.reveal, .toc__inner.reveal', 'data-anim', 'fade');
tag('.reveal-stagger', 'data-anim', 'stagger');
tag('.figure__frame, .card__media', 'data-reveal', 'img');
tag('.band__frame img, .figure__frame img, .card__media img', 'data-parallax', '6');
tag('.hero__media--portrait', 'data-portrait', '');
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
