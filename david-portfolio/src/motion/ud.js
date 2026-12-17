// Uberdesigner (uberdesigner.ai) on davidgeha.dev: the home page (src/App.jsx) and the content pages
// (src/motion/inner.js) share these. Both decorate what the page already says: no word is copied, moved or
// replaced (text motion runs on the engine's own word spans), pictures stay the <img> they are, and anything already
// on screen is never hidden and brought back.
//
//   titles   section titles marked data-anim="ud": they fall forward into place line by line (Rotate X Reveal), or,
//            for statements and data-ud="focus", come into focus as a band of focus sweeps them with the scroll
//            (Focus Reveal)
//   light    the primary buttons' border light turns only while the button is on screen
//   glass    Glass FX on pictures: a disc of wavy glass follows the pointer over the sharp photo (Wavy ribs,
//            spotlight); fine pointers only, its script fetched once idle, one live canvas at a time
import { gsap, ScrollTrigger, splitWords } from './engine.js';
import { finePointer } from './tokens.js';

const below = (el) => el.getBoundingClientRect().top > window.innerHeight * 0.98;

// Uberdesigner's Rotate X Reveal (lines fall forward around their top edge, like a split-flap board: rotate −90°,
// 0.3 em drop, power3.out 1.2 s, 0.12 s apart) and Focus Reveal (a soft band of focus sweeps the words left to right:
// ahead of it a word is blurred 0.25 em, scaled 1.04 and dimmed to 0.15; here 0.14 em and 0.25, the statements being set far larger than the studio's 112 px), on the engine's word spans.
const ROTX = { rotate: -90, drop: 0.3, duration: 1.2, stagger: 0.12, ease: 'power3.out', perspective: 5 };
const FOCUS = { blur: 0.14, scale: 1.04, dim: 0.25, soft: 0.12 + 0.5 * 0.5 };
export function titles(focusSel = '[data-layout="statement"]') {
    document.querySelectorAll('main h2[data-anim="ud"]').forEach((h2) => {
        if (!below(h2)) return;
        const s = splitWords(h2);
        const words = s.words;
        if (!words.length) return;
        const em = parseFloat(getComputedStyle(h2).fontSize) || 16;
        if (h2.closest(focusSel) || h2.matches('[data-ud="focus"]')) {
            h2.classList.add('is-focus');
            const pos = words.map((w) => { const r = w.parentNode; return (r.offsetLeft + r.offsetWidth / 2) / (h2.clientWidth || 1); });
            const state = { f: 0 };
            const render = () => {
                const fx = -FOCUS.soft + state.f * (1 + 2 * FOCUS.soft);
                words.forEach((w, i) => {
                    const a = Math.min(1, Math.max(0, (pos[i] - fx) / FOCUS.soft)), k = a * a * (3 - 2 * a);
                    w.style.filter = k > 2e-3 ? `blur(${(k * FOCUS.blur * em).toFixed(2)}px)` : '';
                    w.style.opacity = String(1 - k * (1 - FOCUS.dim));
                    w.style.transform = k > 2e-3 ? `scale(${(1 + (FOCUS.scale - 1) * k).toFixed(4)})` : '';
                });
            };
            render();
            gsap.to(state, { f: 1, ease: 'power2.inOut', onUpdate: render, scrollTrigger: { trigger: h2, start: 'top 85%', end: 'bottom 45%', scrub: 0.6 } });
            return;
        }
        const rows = new Map();
        words.forEach((w) => { const t = Math.round(w.parentNode.offsetTop); const k = [...rows.keys()].find((x) => Math.abs(x - t) < 4) ?? t; if (!rows.has(k)) rows.set(k, []); rows.get(k).push(w); });
        const lines = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, r]) => r);
        h2.classList.add('is-flip');
        gsap.set(h2, { perspective: ROTX.perspective * em });
        lines.forEach((l) => gsap.set(l, { rotationX: ROTX.rotate, y: ROTX.drop * 0.5 * em, opacity: 0, transformOrigin: '50% 0%' }));
        ScrollTrigger.create({
            trigger: h2, start: 'top 88%', once: true,
            onEnter: () => lines.forEach((l, i) => gsap.to(l, { rotationX: 0, y: 0, opacity: 1, duration: ROTX.duration, ease: ROTX.ease, delay: i * ROTX.stagger, clearProps: 'transform,opacity' })),
        });
    });
}

// Uberdesigner Glass FX: Wavy ribs (effect 27) in spotlight mode, the photo sharp and a disc of moving glass under the
// pointer. The <glass-fx> canvas is laid exactly over the <img> (same box, same transform) only while the pointer is
// on the picture, so at most one WebGL canvas is live; the picture itself is never touched.
const FX = 'https://uberdesigner.ai/tools/glass/fx.js';
const FX_CONFIG = JSON.stringify({ v: 1, layers: [{ e: 27, k: 0.55, p: [0.4, 0.5, 0.25], c: [0.5, 0.5] }],
    hover: { mode: 'spotlight', radius: 0.32, soft: 0.5, amount: 0.6, ease: 0.6, idle: false }, motion: { mode: 'none' } });
export function glass(selector = '.hero__frame, .figure__frame, .card__media') {
    if (!finePointer()) return;
    const frames = [...document.querySelectorAll(selector)].filter((f) => f.querySelector('img'));
    if (!frames.length) return;
    const load = () => { if (document.querySelector(`script[src="${FX}"]`)) return; const sc = document.createElement('script'); sc.src = FX; sc.defer = true; document.head.append(sc); };
    (window.requestIdleCallback || ((g) => setTimeout(g, 300)))(load, { timeout: 3000 });
    frames.forEach((f) => {
        const img = f.querySelector('img');
        let fx = null, raf = 0, off = 0;
        const follow = () => { if (!fx) return; fx.style.transform = getComputedStyle(img).transform; raf = requestAnimationFrame(follow); };
        f.addEventListener('pointerenter', () => {
            clearTimeout(off);
            if (!customElements.get('glass-fx')) { load(); return; }
            if (!fx) {
                fx = document.createElement('glass-fx');
                fx.setAttribute('aria-hidden', 'true');
                fx.setAttribute('src', img.currentSrc || img.src);
                fx.setAttribute('config', FX_CONFIG);
                fx.className = 'glass';
                Object.assign(fx.style, { left: `${img.offsetLeft}px`, top: `${img.offsetTop}px`, width: `${img.offsetWidth}px`, height: `${img.offsetHeight}px` });
                img.after(fx);
            }
            requestAnimationFrame(() => fx && fx.classList.add('is-on'));
            cancelAnimationFrame(raf); follow();
        });
        f.addEventListener('pointerleave', () => {
            if (!fx) return;
            fx.classList.remove('is-on');
            off = setTimeout(() => { cancelAnimationFrame(raf); fx?.remove(); fx = null; }, 500);
        });
    });
}

// the primary buttons' border light (src/styles/site.css) turns only while the button is on screen
export function light() {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-ud-live', e.isIntersecting)));
    document.querySelectorAll('.btn--solid, .hero__btn--primary, .contact__button:not(.contact__button--ghost)').forEach((b) => io.observe(b));
}
