// The content pages' own motion (scripts/build-pages.mjs → src/pages.js), in the home page's world: the red lamp,
// devices on basalt, the red ribbon. Everything here decorates markup the page modules already write (their class
// names are the SEO engine's contract, docs/redesign-rules.md): nothing adds, moves or rewrites a word.
//
//   ribbon   the home page's red ribbon runs through every page: down a margin beside a section, across the gap to
//            the other margin before the next, and at the end into the call to action (routed here from where the
//            sections really are; drawn by engine.js → [data-ribbon] with the scroll)
//   rhythm   the label-and-prose sections take turns: a reading spine (sticky label with a meter that fills as the
//            section is read), a statement (the question set large, its words lit as it passes, the answer beneath)
//            and the spine mirrored (label on the right). No two neighbours alike
//   screen   the hero picture stands on a lit plinth turned to one side, and turns to face you as the page scrolls
//            (and leans a little toward the pointer)
//   depth    pictures in a card row swing in from depth as they arrive (rows alternate sides)
//   lights   rows of facts draw their red rules in; the process stations light as the line reaches them
// Reduced motion and the low tier: the static layout (the ribbon drawn in full, pictures flat).
import { gsap, ScrollTrigger, mount } from './engine.js';
import { reduced, lowTier, finePointer } from './tokens.js';

const phone = () => window.matchMedia('(max-width: 760px)').matches;

// -------------------------------------------------------------- run (after load, from src/pages.js)
export function run() {
    const main = document.querySelector('main');
    if (!main) return;
    rhythm(main);
    if (reduced() || lowTier()) return;
    const z = ribbon(main);
    if (z) mount(z);
    screen();
    mark();
    spines();
    depth();
    lights();
    ScrollTrigger.refresh();
}

function rhythm(main) {
    const grids = [...main.querySelectorAll(':scope > section .section__grid')].filter((g) => !g.closest('#faq'));
    let last = '';
    grids.forEach((g, i) => {
        const label = g.querySelector('.section__label');
        const hasFigure = !!label?.querySelector('figure, img');
        let kind = ['spine', 'statement', 'mirror'][i % 3];
        if (kind === 'statement' && hasFigure) kind = i % 2 ? 'mirror' : 'spine';
        if (kind === last) kind = kind === 'spine' ? 'mirror' : 'spine';
        last = kind;
        g.dataset.layout = kind;
        if (kind !== 'statement' && label && !label.querySelector('.spine')) {
            const spine = document.createElement('span');
            spine.className = 'spine';
            spine.setAttribute('aria-hidden', 'true');
            spine.innerHTML = '<i></i>';
            label.append(spine);
        }
    });
    // a fact that is only a figure is set huge (the case studies' counts)
    main.querySelectorAll('.glance dd').forEach((dd) => { if (/^[\s\d$€%+.,×]+$/.test(dd.textContent)) dd.classList.add('is-figure'); });
    // card rows with pictures become split rows, alternating sides
    main.querySelectorAll('.cards').forEach((c) => { if (c.querySelector('.card__media')) c.classList.add('cards--split'); });
}

// the ribbon's path, in fractions of <main> (x of its width, y of its height), routed from the sections' real places
function route(main) {
    const H = main.offsetHeight, W = main.clientWidth;
    if (H < 400 || W < 200) return null;
    const ph = phone();
    // the margins: the line rides the gutter beside the container (phones: on the screen's edge, half off it)
    // (in the container's own padding, beside the text: the gutter outside it plus about half the padding)
    const c = main.querySelector('.container');
    const gutter = c ? Math.max(0, c.getBoundingClientRect().left) + parseFloat(getComputedStyle(c).paddingLeft) * (ph ? 0.35 : 0.45) : 24;
    const side = Math.min(0.08, Math.max(0.008, gutter / W));
    const L = side, R = 1 - side;
    const secs = [...main.querySelectorAll(':scope > section, :scope > figure')]
        .map((s) => {
            const cs = getComputedStyle(s);
            const top = s.offsetTop + parseFloat(cs.paddingTop), bottom = s.offsetTop + s.offsetHeight - parseFloat(cs.paddingBottom);
            return { top, bottom };
        })
        .filter((s) => s.bottom - s.top > 40);
    if (!secs.length) return null;
    const f = (y) => +(y / H).toFixed(4);
    const pts = [];
    // it enters from the hero above, on the right, and settles into the right margin
    let x = R;
    pts.push([0.62, f(-0.02 * H)]);
    pts.push([0.9, f(secs[0].top * 0.35), R, f(secs[0].top * 0.6), x, f(secs[0].top)]);
    for (let i = 0; i < secs.length; i++) {
        const s = secs[i], next = secs[i + 1];
        // down the margin beside the section (a slight drift, never into the text)
        const drift = (ph ? 0.004 : 0.012) * (x === L ? 1 : -1);
        const mid = (s.top + s.bottom) / 2;
        pts.push([x + drift, f(s.top + (mid - s.top) * 0.6), x + drift, f(mid + (s.bottom - mid) * 0.4), x, f(s.bottom)]);
        if (!next) break;
        // across the gap to the other margin: an S through the space between the two sections
        const gapTop = s.bottom, gapBot = next.top, nx = x === L ? R : L;
        const d = Math.max(30, (gapBot - gapTop) * 0.55);
        pts.push([x, f(gapTop + d), nx, f(gapBot - d), nx, f(gapBot)]);
        x = nx;
    }
    // and out of the last section into the call to action below, at the centre
    const end = secs[secs.length - 1].bottom;
    pts.push([x, f(end + (H - end) * 0.5), 0.5, f(H - (H - end) * 0.4), 0.5, f(H + 0.02 * H)]);
    return pts;
}

function ribbon(main) {
    if (main.querySelector(':scope > .flowline')) return null;
    const zone = document.createElement('div');
    zone.className = 'flowline flowline--page';
    zone.setAttribute('aria-hidden', 'true');
    zone.setAttribute('data-ribbon', 'a');
    zone.setAttribute('data-flow', '0'); // the route only runs downward: the tip stays at the same height on screen
    zone.innerHTML = `<svg fill="none"><defs><linearGradient id="ribbon-page" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7d1016" /><stop offset="0.55" stop-color="#d93134" /><stop offset="1" stop-color="#ff6b6e" />
        </linearGradient></defs><path stroke="url(#ribbon-page)" stroke-linecap="round" stroke-linejoin="round" /></svg>`;
    main.prepend(zone);
    const set = () => {
        const p = route(main);
        if (p) zone.dataset.path = JSON.stringify(p);
        zone.dataset.width = phone() ? '0.3' : '0.45';
    };
    set();
    // re-routed when the page's sections change place (fonts, pictures, a resize); the engine re-lays the line out
    // on ScrollTrigger's refresh, which runs after this listener
    ScrollTrigger.addEventListener('refreshInit', set);
    return zone;
}

// -------------------------------------------------------------- motion
// the page's word behind the hero fills with the lamp's red as the hero scrolls away
function mark() {
    const m = document.querySelector('.hero__mark');
    if (!m) return;
    m.classList.add('is-filling');
    gsap.fromTo(m, { '--fill': 0 }, {
        '--fill': 1, ease: 'none',
        scrollTrigger: { trigger: m.closest('.panel') || m, start: 'top top', end: 'bottom 30%', scrub: true },
    });
}

// the reading meter beside each label fills as its section is read
function spines() {
    document.querySelectorAll('.spine i').forEach((i) => {
        const grid = i.closest('.section__grid');
        gsap.fromTo(i, { scaleY: 0 }, {
            scaleY: 1, ease: 'none',
            scrollTrigger: { trigger: grid, start: 'top 70%', end: 'bottom 60%', scrub: true },
        });
    });
}

// the hero picture on its plinth: turned away at rest, facing you as the hero scrolls away
function screen() {
    const frame = document.querySelector('.hero__media:not(.hero__media--portrait) .hero__frame');
    if (!frame) return;
    const media = frame.parentElement;
    media.classList.add('is-turning');
    // it faces you as the page opens and turns away toward the page, tipping back, as the hero leaves
    const amt = phone() ? 0.5 : 1;
    gsap.fromTo(frame, { rotateY: 0, rotateX: 0, transformPerspective: 1400 }, {
        rotateY: -18 * amt, rotateX: 10 * amt, scale: 0.94, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: media, start: 'center 55%', end: 'bottom top', scrub: 0.6 },
    });
    if (!finePointer()) return;
    // a lean toward the pointer, on its own wrapper so it adds to the scroll's turn
    const lean = document.createElement('div');
    lean.className = 'hero__lean';
    frame.before(lean);
    lean.append(frame);
    const rx = gsap.quickTo(lean, 'rotateX', { duration: 0.8, ease: 'power3.out' });
    const ry = gsap.quickTo(lean, 'rotateY', { duration: 0.8, ease: 'power3.out' });
    gsap.set(lean, { transformPerspective: 1400 });
    const hero = document.querySelector('.hero');
    hero?.addEventListener('pointermove', (e) => {
        const r = lean.getBoundingClientRect();
        ry(((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 8);
        rx(-((e.clientY - (r.top + r.height / 2)) / window.innerHeight) * 6);
    }, { passive: true });
    hero?.addEventListener('pointerleave', () => { rx(0); ry(0); });
}

// split card rows: each picture swings in from depth on its own side
function depth() {
    document.querySelectorAll('.cards--split .card').forEach((card, i) => {
        const media = card.querySelector('.card__media');
        if (!media) return;
        const dir = (phone() ? 0 : i % 2 ? -1 : 1);
        gsap.fromTo(media, { rotateY: 22 * dir, rotateX: phone() ? 10 : 4, z: -120, transformPerspective: 1200 }, {
            rotateY: 0, rotateX: 0, z: 0, ease: 'none',
            scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 35%', scrub: 0.5 },
        });
    });
}

// facts draw their rules in; process stations light as the filling line reaches them
function lights() {
    document.querySelectorAll('.glance').forEach((g) => ScrollTrigger.create({
        trigger: g, start: 'top 85%', once: true, onEnter: () => g.classList.add('is-lit'),
    }));
    document.querySelectorAll('.rail__step').forEach((s) => ScrollTrigger.create({
        trigger: s, start: phone() ? 'top 60%' : 'top 62%', onEnter: () => s.classList.add('is-lit'), onLeaveBack: () => s.classList.remove('is-lit'),
    }));
    // the article's contents: the chapter being read is lit
    const toc = [...document.querySelectorAll('.toc a[href^="#"]')];
    toc.forEach((a) => {
        const target = document.getElementById(a.getAttribute('href').slice(1));
        if (!target) return;
        ScrollTrigger.create({ trigger: target, start: 'top 55%', end: 'bottom 55%', toggleClass: { targets: a, className: 'is-current' } });
    });
}
