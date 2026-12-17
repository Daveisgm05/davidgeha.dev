// The Umbra redesign (tpl:umbra, Uberdesigner's free template, adapted: docs/site-plan.md "Umbra redesign"):
//   tunnel    home services: the service pictures come out of the dark in mirrored pairs round the section's title
//   statement home About: the paragraph lights word by word as it scrolls up
// Both are decoration (aria-hidden, no words, no <img>: docs/redesign-rules.md). One ticker (GSAP's).
import { ScrollTrigger, splitWords } from './engine.js';
import { reduced } from './tokens.js';

/**
 * Home services: the section's head holds in the middle of the screen while the service pictures come out of the dark
 * in mirrored pairs, one on each side of the text, in three rows (top, middle, bottom), growing as they drift outward
 * and fading before the edge. Every frame is the same size and shape (the pictures' own 4:3), none crosses the text,
 * and a pair always moves together. Only where both sides have room (desktop); phones keep the head as it is.
 */
export function tunnel(sel = '.services__head', pics = []) {
    const head = document.querySelector(sel);
    if (!head || pics.length < 2 || reduced() || head.querySelector('.tun')) return;
    const GROW = 1.15, START = 0.8, DRIFT = 0.02, GAP = 40, ROWS = [-0.27, 0, 0.27];
    // the text's half width (its widest line block) and the frame width both sides can hold
    const measure = () => {
        const vw = window.innerWidth;
        const half = Math.max(...[...head.querySelectorAll('.services__title, .services__lead')].map((e) => e.getBoundingClientRect().width), 0) / 2;
        const inner = half + GAP;
        return { vw, inner, fw: Math.min(vw * 0.2, (vw / 2 - inner - vw * DRIFT - 24) / GROW) };
    };
    head.classList.add('has-tun');
    let g = measure();
    if (g.fw < 140) { head.classList.remove('has-tun'); return; }
    const stage = document.createElement('div');
    stage.className = 'tun';
    stage.setAttribute('aria-hidden', 'true');
    const waves = 6, items = [];
    for (let w = 0; w < waves; w++) {
        for (const side of [-1, 1]) {
            const el = document.createElement('i');
            el.className = 'tun__ph';
            el.dataset.src = pics[(2 * w + (side > 0 ? 1 : 0)) % pics.length];
            stage.appendChild(el);
            items.push({ el, side, row: ROWS[w % ROWS.length], t0: (w / waves) * 0.78 });
        }
    }
    head.prepend(stage);
    // the pictures load only once the section is about a screen away (the first load never carries them)
    const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        items.forEach(({ el }) => { el.style.backgroundImage = `url(${el.dataset.src})`; });
    }, { rootMargin: '100% 0px' });
    io.observe(head);
    const size = () => { g = measure(); items.forEach(({ el }) => { el.style.width = `${Math.max(0, g.fw).toFixed(1)}px`; }); };
    size();
    const draw = (p) => {
        const vh = window.innerHeight;
        head.style.setProperty('--k', Math.min(1, p / 0.08).toFixed(3));
        for (const it of items) {
            const q = (p - it.t0) / 0.3;
            if (q <= 0 || q >= 1) { it.el.style.opacity = '0'; continue; }
            const sc = START + (GROW - START) * q;
            const x = it.side * (g.inner + (g.fw * sc) / 2 + q * g.vw * DRIFT);
            const y = it.row * vh;
            const o = Math.min(1, q / 0.2) * (1 - Math.min(1, Math.max(0, (q - 0.8) / 0.2)));
            it.el.style.opacity = o.toFixed(3);
            it.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${sc.toFixed(3)})`;
            it.el.style.zIndex = String(Math.round(q * 100));
        }
    };
    draw(0);
    ScrollTrigger.create({
        trigger: head, start: 'top top', end: '+=240%', pin: true, scrub: true,
        onUpdate: (st) => draw(st.progress), onRefresh: (st) => { size(); draw(st.progress); },
    });
}

/** Home About: the paragraph lights word by word as it comes up (never below 0.22, so it always reads). */
export function statement(sel = '.about__text') {
    const p = document.querySelector(sel);
    if (!p || reduced() || p.classList.contains('is-lit-words')) return;
    p.classList.add('is-lit-words');
    const { words } = splitWords(p);
    const set = (v) => words.forEach((w, i) => { w.style.opacity = (0.22 + 0.78 * Math.min(1, Math.max(0, v * words.length - i))).toFixed(3); });
    set(0);
    ScrollTrigger.create({ trigger: p, start: 'top 85%', end: 'bottom 45%', scrub: true, onUpdate: (s) => set(s.progress) });
}

