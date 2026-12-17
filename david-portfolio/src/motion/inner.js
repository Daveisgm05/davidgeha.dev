// The content pages' own layer (scripts/build-pages.mjs → src/pages.js loads it once the page has loaded and gone
// quiet). Everything here decorates markup the page modules already write (their class names are the SEO engine's
// contract, docs/redesign-rules.md): nothing adds, moves or rewrites a word, and copy only ever dims (opacity),
// never hides.
//
//   rhythm   the label-and-prose sections take turns: sticky label, statement (the question set large, its words
//            lighting up as it is read), mirrored label. No two neighbours alike
//   layers   the pages with no hero picture: three glass screens (an inbox, a board, a run log) stacked in the
//            lamp's light; they fan apart and turn as the hero scrolls away, and lean toward the pointer
//   screen   the hero picture turns away into the page as the hero leaves, and leans toward the pointer
//   stack    card rows with pictures stack: each card holds near the top while the next slides over it, the one
//            beneath settling back and dimming (only where a card fits the screen, so nothing is cut off)
//   flip     fact tiles flip up into place one after another; figures are set huge
//   lamp     a soft red lamp glow drifts behind the page as it scrolls
//   glare    pictures lean toward the pointer with a light sweeping across their glass (fine pointers)
// Reduced motion and the low tier get the layout only. Anything already on screen when this runs is never
// hidden and brought back: entrances only play for what is still below the fold.
import { gsap, ScrollTrigger } from './engine.js';
import { reduced, lowTier, finePointer } from './tokens.js';

const phone = () => window.matchMedia('(max-width: 760px)').matches;
const below = (el) => el.getBoundingClientRect().top > window.innerHeight * 0.98;

// -------------------------------------------------------------- run (after load, from src/pages.js)
export function run() {
    const main = document.querySelector('main');
    if (!main) return;
    rhythm(main);
    if (reduced() || lowTier()) return;
    layers();
    screen();
    mark();
    stack();
    flip();
    statements();
    lights();
    lamp();
    glare();
    ScrollTrigger.refresh();
}

function rhythm(main) {
    const grids = [...main.querySelectorAll(':scope > section .section__grid')].filter((g) => !g.closest('#faq'));
    let last = '';
    grids.forEach((g, i) => {
        const hasFigure = !!g.querySelector('.section__label figure, .section__label img');
        let kind = ['spine', 'statement', 'mirror'][i % 3];
        if (kind === 'statement' && hasFigure) kind = i % 2 ? 'mirror' : 'spine';
        if (kind === last) kind = kind === 'spine' ? 'mirror' : 'spine';
        last = kind;
        g.dataset.layout = kind;
    });
    main.querySelectorAll('.glance dd').forEach((dd) => { if (/^[\s\d$€%+.,×]+$/.test(dd.textContent)) dd.classList.add('is-figure'); });
    main.querySelectorAll('.cards').forEach((c) => { if (c.querySelector('.card__media')) c.classList.add('cards--split'); });
}

// -------------------------------------------------------------- hero
function layers() {
    const ly = document.querySelector('.hero__layers .ly');
    if (!ly) return;
    const panes = [...ly.querySelectorAll('.ly__pane')];
    const hero = ly.closest('.panel') || ly;
    // the screens fan apart and the stack turns as the hero leaves
    gsap.to(ly, { '--spread': 2.4, '--turn': 1, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } });
    // they breathe a little at rest, each on its own beat (translate: separate from the transform the stack sets)
    panes.forEach((p, i) => gsap.to(p, { '--float': 1, duration: 2.6 + i * 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.4 }));
    if (!finePointer()) return;
    const rx = gsap.quickTo(ly, '--px', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(ly, '--py', { duration: 0.9, ease: 'power3.out' });
    const h = document.querySelector('.hero');
    h?.addEventListener('pointermove', (e) => { rx((e.clientX / window.innerWidth - 0.5) * 2); ry((e.clientY / window.innerHeight - 0.5) * 2); }, { passive: true });
    h?.addEventListener('pointerleave', () => { rx(0); ry(0); });
}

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

function screen() {
    const frame = document.querySelector('.hero__media:not(.hero__media--portrait) .hero__frame');
    if (!frame) return;
    const media = frame.parentElement;
    media.classList.add('is-turning');
    const amt = phone() ? 0.5 : 1;
    gsap.fromTo(frame, { rotateY: 0, rotateX: 0, transformPerspective: 1400 }, {
        rotateY: -18 * amt, rotateX: 10 * amt, scale: 0.94, ease: 'none', immediateRender: false,
        scrollTrigger: { trigger: media, start: 'center 55%', end: 'bottom top', scrub: 0.6 },
    });
    if (!finePointer()) return;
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

// -------------------------------------------------------------- sections
// card rows with pictures stack as they pass
function stack() {
    document.querySelectorAll('.cards--split').forEach((row) => {
        const cards = [...row.children].filter((c) => c.classList.contains('card'));
        const nav = parseFloat(getComputedStyle(document.documentElement).fontSize) * 4.75;
        const room = window.innerHeight - nav - 24;
        if (cards.length < 2 || cards.some((c) => c.offsetHeight > room - cards.length * 14)) {
            // no room to stack: each picture swings in from depth instead
            cards.forEach((card, i) => {
                const media = card.querySelector('.card__media');
                if (!media || !below(card)) return;
                gsap.fromTo(media, { rotateY: phone() ? 0 : (i % 2 ? -22 : 22), rotateX: phone() ? 12 : 4, z: -120, transformPerspective: 1200 }, {
                    rotateY: 0, rotateX: 0, z: 0, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 40%', scrub: 0.5 },
                });
            });
            return;
        }
        row.classList.add('is-stacking');
        cards.forEach((card, i) => {
            card.style.setProperty('--i', i);
            const next = cards[i + 1];
            if (!next) return;
            // the card beneath settles back and dims as the next one slides over it
            gsap.fromTo(card, { scale: 1, '--dim': 0 }, {
                scale: 0.9, '--dim': 1, ease: 'none', transformOrigin: '50% 0%',
                scrollTrigger: { trigger: next, start: 'top bottom', end: () => `top ${nav + 24 + (i + 1) * 14}px`, scrub: true, invalidateOnRefresh: true },
            });
        });
    });
}

// fact tiles flip up one after another
function flip() {
    document.querySelectorAll('.glance').forEach((g) => {
        const tiles = [...g.children];
        if (!below(g)) { g.classList.add('is-lit'); return; }
        gsap.set(g, { perspective: 900 });
        gsap.set(tiles, { rotateX: -100, transformOrigin: '50% 0%', opacity: 0.2 });
        ScrollTrigger.create({
            trigger: g, start: 'top 85%', once: true,
            onEnter: () => {
                g.classList.add('is-lit');
                gsap.to(tiles, { rotateX: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.12, clearProps: 'transform,opacity' });
            },
        });
    });
}

// the statements' words light up as they are read (the words are wrapped by the engine's heading reveal)
function statements() {
    document.querySelectorAll('[data-layout="statement"] .section__label h2').forEach((h2) => {
        ScrollTrigger.create({
            trigger: h2, start: 'top bottom+=40%', once: true,
            onEnter: () => requestAnimationFrame(() => {
                const ws = h2.querySelectorAll('.tk');
                if (!ws.length || !below(h2)) return;
                gsap.fromTo(ws, { opacity: 0.2 }, {
                    opacity: 1, ease: 'none', stagger: 0.1,
                    scrollTrigger: { trigger: h2, start: 'top 82%', end: 'bottom 40%', scrub: true },
                });
            }),
        });
    });
}

function lights() {
    document.querySelectorAll('.rail__step').forEach((s) => ScrollTrigger.create({
        trigger: s, start: phone() ? 'top 60%' : 'top 62%', onEnter: () => s.classList.add('is-lit'), onLeaveBack: () => s.classList.remove('is-lit'),
    }));
    document.querySelectorAll('.toc a[href^="#"]').forEach((a) => {
        const target = document.getElementById(a.getAttribute('href').slice(1));
        if (target) ScrollTrigger.create({ trigger: target, start: 'top 55%', end: 'bottom 55%', toggleClass: { targets: a, className: 'is-current' } });
    });
}

// -------------------------------------------------------------- surface
// a soft red lamp drifts behind the page: it rises as the hero leaves and wanders side to side down the page
function lamp() {
    const main = document.querySelector('main');
    const l = document.createElement('div');
    l.className = 'lamp';
    l.setAttribute('aria-hidden', 'true');
    document.body.prepend(l);
    const tl = gsap.timeline({ scrollTrigger: { trigger: main, start: 'top 80%', end: 'bottom bottom', scrub: 1 } });
    tl.fromTo(l, { opacity: 0, xPercent: 30, yPercent: 10 }, { opacity: 1, xPercent: -25, yPercent: -5, ease: 'sine.inOut', duration: 1 })
        .to(l, { xPercent: 28, yPercent: 5, ease: 'sine.inOut', duration: 1 })
        .to(l, { xPercent: -20, yPercent: -8, ease: 'sine.inOut', duration: 1 })
        .to(l, { xPercent: 0, yPercent: 0, opacity: 0.6, ease: 'sine.inOut', duration: 1 });
}

// pictures lean toward the pointer, a light sweeping across their glass
function glare() {
    if (!finePointer()) return;
    document.querySelectorAll('.figure__frame, .band__frame').forEach((f) => {
        f.classList.add('has-glare');
        const rx = gsap.quickTo(f, 'rotateX', { duration: 0.7, ease: 'power3.out' });
        const ry = gsap.quickTo(f, 'rotateY', { duration: 0.7, ease: 'power3.out' });
        gsap.set(f, { transformPerspective: 1000 });
        f.addEventListener('pointermove', (e) => {
            const r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            ry((x - 0.5) * 9); rx(-(y - 0.5) * 7);
            f.style.setProperty('--gx', `${x * 100}%`); f.style.setProperty('--gy', `${y * 100}%`);
        }, { passive: true });
        f.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
}
