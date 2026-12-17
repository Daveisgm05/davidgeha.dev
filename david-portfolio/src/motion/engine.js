// The motion engine. Markup declares motion with data-* hooks; this file implements each
// effect once, with its reduced-motion path and a cleanup. Used by the React homepage
// (App.jsx) and the static content pages (pages.js).
//
// Quiet paper (2026-12): only the calm, minimal pieces of web-motion-craft and the Blu Edge
// motion library (bluedge-website docs/patterns/MOTION_PATTERNS.md). Nothing pins, types,
// glows or follows the cursor; every reveal plays once, and reduced motion shows the page still.
//
// Hooks:
//   data-anim="lines"      ADEL's house reveal: a heading's lines rise out of their masks, 0.1 s apart
//   data-anim="fade"       ADEL's fade: rises 2rem and fades in (+ data-anim-delay ms); data-anim="stagger" fades the children
//   data-header            P25 bar: a soft surface once the page moves, out of the way while reading down
//   data-parallax="n"      P17 parallax: ±n yPercent across the parent's pass (the parent clips)
//   data-reveal="img"      P11 image reveal: the frame opens from the top and the picture settles
//   data-marquee           a slow, constant marquee (P14 without the velocity skew)
//   data-accordion         height-animated <details> (native without JS)
//   data-portrait          the depth portrait over its <img> (portrait.js)
//
// Older hook names that pages may still carry (tokens) map onto the current ones.
//   data-anim="brighten"   P8 words light up as the paragraph passes (scrubbed)
//   data-anim="bar"        P5 the line opens while a red plate sweeps off it
//   data-draw              P21 an SVG line drawn as its section passes (scrubbed)
//   data-columns="n"       P18 the second column arrives later (scrubbed)
//   data-htrack            P15 pinned horizontal track (+ -pin, -track, -bar children), desktop
//   data-fill              a line that fills as its block passes
//   data-spot              the row in the middle of the screen is lit
//   data-spotlight         a soft light follows the pointer across tiles
//   data-develop           the light table: each frame develops as it nears the middle (--dev)
//   data-magnetic          a button leans toward the pointer
//   data-bg-to="#hex"      P20 the page colour warms as the section arrives
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { dur, ease, stagger, knobs, reduced, lowTier, finePointer } from './tokens.js';
import { portrait } from './portrait.js';
import { sequence, flypast, enterScreen } from './media.js';
import { globe } from './globe.js';

gsap.registerPlugin(ScrollTrigger);

// ------------------------------------------------------------------ split
// Wraps every word of `el` in <span class="tk"><span class="tk__i">word</span></span> without
// touching the text itself: the whitespace stays as text nodes, links/<br>/<em> stay where
// they are. textContent is identical before and after (crawlers, readers).
const SKIP = '.sr-only,[aria-hidden="true"],script,style';
export function splitWords(el) {
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.parentElement.closest(SKIP) || n.parentElement.closest('.tk')
            ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const words = [];
    for (const node of nodes) {
        const frag = document.createDocumentFragment();
        for (const part of node.textContent.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); continue; }
            const outer = document.createElement('span');
            outer.className = 'tk';
            const inner = document.createElement('span');
            inner.className = 'tk__i';
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
            words.push(inner);
        }
        node.replaceWith(frag);
    }
    const revert = () => {
        for (const w of words) {
            const outer = w.parentNode;
            if (!outer?.isConnected) continue;
            const parent = outer.parentNode;
            outer.replaceWith(document.createTextNode(w.textContent));
            parent.normalize();
        }
    };
    return { words, revert };
}

// A page-top heading's entrance (paused: the caller plays it): ADEL's hero beat, each line rising
// out of its mask 0.1 s apart on a long expo ease-out (byLine is below, with the reveal hook).
export function linesTimeline(words) {
    gsap.set(words, { yPercent: 110 });
    const tl = gsap.timeline({ paused: true });
    byLine(words).forEach((row, i) => tl.to(row, { yPercent: 0, duration: dur.reveal, ease: ease.reveal, clearProps: 'transform' }, i * stagger.revealLine));
    return tl;
}

// Every title and paragraph that declares no motion of its own gets ADEL's: titles rise line by line,
// paragraphs fade up. Not the hero (its own entrance; its copy is the page's largest paint), not the
// sideways gallery (it moves on its own), not closed FAQ answers, and nothing inside an animated block.
const AUTO_SKIP = '.hero, header, nav, footer, [data-htrack], [data-triptych], [data-flypast], [data-anim], details > :not(summary), .dock, .sr-only, [aria-hidden="true"]';
function autoTag(root) {
    const main = root.querySelector('main') || root;
    const free = (el) => !el.hasAttribute('data-anim') && !el.parentElement.closest(AUTO_SKIP) && el.textContent.trim();
    main.querySelectorAll('h2, h3').forEach((el) => { if (free(el)) el.setAttribute('data-anim', 'lines'); });
    main.querySelectorAll('p').forEach((el) => { if (free(el)) el.setAttribute('data-anim', 'fade'); });
}

// ------------------------------------------------------------------ hooks
const hooks = [];
const hook = (selector, fn, { essential = false } = {}) => hooks.push({ selector, fn, essential });

// ADEL's house reveal (ADEL Website, components/motion/motion-provider.tsx): a heading's lines rise
// out of their masks, 0.1 s apart, on a long expo ease-out, once, as it comes into view. Words are
// wrapped (text untouched, see splitWords) and grouped by the line they sit on, so a whole line
// moves as one and the words stay whole for crawlers.
function byLine(words) {
    const rows = new Map();
    for (const w of words) {
        const top = Math.round(w.parentNode.getBoundingClientRect().top);
        const key = [...rows.keys()].find((k) => Math.abs(k - top) < 4) ?? top;
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(w);
    }
    return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
}

// A trigger that plays once and then leaves. GSAP's own `once` kills the trigger inside the refresh that creates it
// when its start is already passed (a reload part-way down the page restores the scroll first); that kill shortens
// ScrollTrigger's list while the refresh is still walking it, which throws and stops every hook after it. So the
// trigger leaves one frame later, its animation kept.
const ONCE = { onEnter: (self) => requestAnimationFrame(() => self.kill(false, true)) };

hook('[data-anim="lines"], [data-anim="tokens"]', (el) => {
    // headings more than a screen below are wrapped only as they come within a screen of view: wrapping and
    // hiding every heading's words at once held a phone's main thread for ~0.1 s right after the page appeared
    if (el.getBoundingClientRect().top > window.innerHeight * 2) {
        let off = null;
        const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); off = linesReveal(el); } },
            { rootMargin: '0px 0px 100% 0px' });
        io.observe(el);
        return () => { io.disconnect(); off?.(); };
    }
    return linesReveal(el);
});
function linesReveal(el) {
    const s = splitWords(el);
    gsap.set(s.words, { yPercent: 110 });
    let tl;
    const st = ScrollTrigger.create({
        trigger: el, start: 'top 88%',
        onEnter: (self) => {
            ONCE.onEnter(self);
            tl = gsap.timeline();
            byLine(s.words).forEach((row, i) => tl.to(row, {
                yPercent: 0, duration: dur.reveal, ease: ease.reveal, clearProps: 'transform',
            }, i * stagger.revealLine + (parseFloat(el.dataset.animDelay) || 0) / 1000));
        },
    });
    return () => { st.kill(); tl?.kill(); gsap.set(s.words, { clearProps: 'all' }); s.revert(); };
}

// ADEL's fade: the text rises 2rem and fades in, once
hook('[data-anim="fade"]', (el) => {
    const t = gsap.from(el, {
        opacity: 0, y: 32, duration: dur.fadeIn, ease: ease.out,
        delay: (parseFloat(el.dataset.animDelay) || 0) / 1000,
        scrollTrigger: { trigger: el, start: 'top 88%', ...ONCE },
    });
    return () => { t.scrollTrigger?.kill(); t.kill(); gsap.set(el, { clearProps: 'opacity,transform' }); };
});

// P8 words light up one after another as the paragraph passes (scrubbed; letters never move)
hook('[data-anim="brighten"]', (el) => {
    const s = splitWords(el);
    gsap.set(s.words, { opacity: 0.22 });
    const t = gsap.to(s.words, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true },
    });
    return () => { t.scrollTrigger?.kill(); t.kill(); gsap.set(s.words, { clearProps: 'all' }); s.revert(); };
});

// P5 highlight bar: the line opens from the left while a red plate sweeps off it
hook('[data-anim="bar"]', (el) => {
    const plate = document.createElement('span');
    plate.className = 'bar-plate';
    plate.setAttribute('aria-hidden', 'true');
    el.appendChild(plate);
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', ...ONCE } })
        .fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: dur.md, ease: ease.out })
        .fromTo(plate, { scaleX: 1 }, { scaleX: 0, duration: dur.md, ease: ease.inOut }, 0.3);
    return () => { tl.scrollTrigger?.kill(); tl.kill(); plate.remove(); gsap.set(el, { clearProps: 'clipPath' }); };
});

// P21 a drawn line, scrubbed with the scroll: the stroke grows as its section passes
hook('[data-draw]', (el) => {
    const paths = [...el.querySelectorAll('path')];
    // an even stroke (vector-effect: non-scaling-stroke) dashes in screen pixels: measure the path as drawn
    const onScreen = (p) => {
        const m = p.getScreenCTM(), n = 80, L = p.getTotalLength();
        if (!m || getComputedStyle(p).vectorEffect !== 'non-scaling-stroke') return L;
        let len = 0, prev = null;
        for (let i = 0; i <= n; i++) {
            const q = p.getPointAtLength((L * i) / n), x = m.a * q.x + m.c * q.y + m.e, y = m.b * q.x + m.d * q.y + m.f;
            if (prev) len += Math.hypot(x - prev[0], y - prev[1]);
            prev = [x, y];
        }
        return Math.ceil(len) + 2;
    };
    let lens = [];
    const measure = () => { lens = paths.map(onScreen); paths.forEach((p, i) => { p.style.strokeDasharray = lens[i]; }); };
    measure();
    // a resize changes the drawn length: measure again and restart from the new length
    const t = gsap.fromTo(paths, { strokeDashoffset: (i) => lens[i] }, {
        strokeDashoffset: 0, ease: 'none', stagger: 0.08, immediateRender: true,
        scrollTrigger: { trigger: el, start: 'top 90%', end: 'bottom 35%', scrub: true, invalidateOnRefresh: true, onRefreshInit: measure },
    });
    return () => { t.scrollTrigger?.kill(); t.kill(); gsap.set(paths, { clearProps: 'all' }); };
});

// P18 column parallax: the second column starts lower and catches up over the section
hook('[data-columns]', (el) => {
    if (window.matchMedia('(max-width: 760px)').matches) return;
    const items = [...el.children].filter((c, i) => i % 2 === 1);
    const amt = parseFloat(el.dataset.columns) || 6;
    const t = gsap.fromTo(items, { yPercent: amt }, {
        yPercent: -amt, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    });
    return () => { t.scrollTrigger?.kill(); t.kill(); gsap.set(items, { clearProps: 'transform' }); };
});

// P15/P16 pinned horizontal track: the section holds still while its row of cards slides past
// as the page scrolls down; each picture drifts the other way inside its frame. Desktop only:
// phones get the plain column (and the usual reveals) below.
hook('[data-htrack]', (el) => {
    if (!desktop()) return;
    const pin = el.querySelector('[data-htrack-pin]');
    const track = el.querySelector('[data-htrack-track]');
    const bar = el.querySelector('[data-htrack-bar]');
    if (!pin || !track) return;
    el.classList.add('is-tracking');
    const dist = () => Math.max(0, track.scrollWidth - track.clientWidth);
    const t = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
            trigger: el, start: 'top top', end: () => `+=${dist()}`, scrub: true, invalidateOnRefresh: true,
            onRefreshInit: () => { el.style.height = `${pin.offsetHeight + dist()}px`; },
            onUpdate: (self) => bar && gsap.set(bar, { scaleX: self.progress }),
        },
    });
    const drifts = [...track.querySelectorAll('img')].map((img) => gsap.fromTo(img, { xPercent: -6, scale: 1.15 }, {
        xPercent: 6, scale: 1.15, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, containerAnimation: t, start: 'left right', end: 'right left', scrub: true },
    }));
    return () => {
        drifts.forEach((d) => { d.scrollTrigger?.kill(); d.kill(); });
        t.scrollTrigger?.kill(); t.kill();
        gsap.set([track, ...track.querySelectorAll('img')], { clearProps: 'transform' });
        if (bar) gsap.set(bar, { clearProps: 'transform' });
        el.style.height = ''; el.classList.remove('is-tracking');
    };
});

// a line that fills as its block passes (the process rail)
hook('[data-fill]', (el) => {
    const box = el.parentElement.getBoundingClientRect();
    const axis = box.height > box.width ? 'scaleY' : 'scaleX'; // the rail stands upright on phones
    const t = gsap.fromTo(el, { [axis]: 0 }, {
        [axis]: 1, ease: 'none',
        scrollTrigger: { trigger: el.parentElement.parentElement, start: 'top 75%', end: 'bottom 55%', scrub: true },
    });
    return () => { t.scrollTrigger?.kill(); t.kill(); gsap.set(el, { clearProps: 'transform' }); };
});

// the row in the middle of the screen is lit (the services list); the others wait in low light
hook('[data-spot]', (el) => {
    const sts = [...el.children].map((row) => ScrollTrigger.create({
        trigger: row, start: 'top 62%', end: 'bottom 38%', toggleClass: 'is-on',
    }));
    el.classList.add('is-spot');
    return () => { sts.forEach((t) => t.kill()); el.classList.remove('is-spot'); [...el.children].forEach((r) => r.classList.remove('is-on')); };
});

// a soft light follows the pointer across a set of tiles (CSS reads --x / --y on each tile)
hook('[data-spotlight]', (el) => {
    if (!finePointer()) return;
    const onMove = (e) => {
        let tile = e.target;
        while (tile && tile.parentElement !== el) tile = tile.parentElement;
        if (!tile) return;
        const r = tile.getBoundingClientRect();
        tile.style.setProperty('--x', `${e.clientX - r.left}px`);
        tile.style.setProperty('--y', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    return () => el.removeEventListener('pointermove', onMove);
});

// a button leans toward the pointer and settles back (desktop)
hook('[data-magnetic]', (el) => {
    if (!finePointer()) return;
    const x = gsap.quickTo(el, 'x', { duration: dur.md, ease: ease.out });
    const y = gsap.quickTo(el, 'y', { duration: dur.md, ease: ease.out });
    const onMove = (e) => {
        const r = el.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.25);
        y((e.clientY - r.top - r.height / 2) * 0.35);
    };
    const onLeave = () => { x(0); y(0); };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); gsap.set(el, { clearProps: 'transform' }); };
});

// P20 the page's colour: the room warms toward the red light as this section arrives
hook('[data-bg-to]', (el) => {
    const from = getComputedStyle(document.body).backgroundColor;
    const to = el.dataset.bgTo;
    const mix = gsap.utils.interpolate(from, to);
    const st = ScrollTrigger.create({
        trigger: el, start: 'top bottom', end: 'top 30%', scrub: true,
        onUpdate: (self) => { document.body.style.backgroundColor = mix(self.progress); },
    });
    return () => { st.kill(); document.body.style.backgroundColor = ''; };
});

hook('[data-anim="stagger"]', (el) => {
    const t = gsap.from(el.children, {
        opacity: 0, y: 20, duration: dur.lg, ease: ease.out, stagger: stagger.item * 1.5,
        scrollTrigger: { trigger: el, start: 'top 90%', ...ONCE },
    });
    return () => { t.scrollTrigger?.kill(); t.kill(); gsap.set(el.children, { clearProps: 'opacity,transform' }); };
});

// The ribbon (between sections): a thick red band, mostly vertical, with one loop. Width as in the Blu Edge build:
// half-width 0.008 × the viewport diagonal (× 2 at ≤ 540 px wide, × 1 at ≥ 1920 px). It runs behind About's
// statement and on down into the triptych, ending behind its middle panel. It is drawn on ahead of the scroll: its
// tip rides at LEAD of the screen's height, so the line leads the eye down rather than trailing at the top. The path
// is in fractions of the zone (x of its width, y of its height; past 1 is below it); shape "b" is its mirror.
// Reduced motion: drawn in full.
const RIBBON = [
    [0.80, 0.03],
    [0.72, 0.10, 0.22, 0.12, 0.26, 0.36],
    [0.29, 0.58, 0.64, 0.60, 0.61, 0.43],
    [0.58, 0.28, 0.34, 0.34, 0.42, 0.56],
    [0.48, 0.78, 0.72, 0.86, 0.62, 1.0],
];
const LEAD = 0.72;
// how much the line's drawing follows its length rather than its depth (0 = depth only: loops jump; 1 = length only).
// 1: the tip runs along the line at one even speed for an even scroll (at 0.55 it ran 2.4× faster round the loop
// than on the straights, which read as the line catching and then lunging); the tip still rides near LEAD
const FLOW = 1;
// the line is drawn as short pieces (each curve cut in SPLIT), each with its own dash: only the piece the tip is in
// changes on a frame, so a frame repaints that piece's box, not the whole ribbon (two screens tall: on a phone that
// repaint every frame was what made the line stutter)
const SPLIT = 4;
hook('[data-ribbon]', (el) => {
    const svg = el.querySelector('svg'), path = el.querySelector('path'), grad = el.querySelector('linearGradient');
    let pieces = [path], starts = [0], lens = [1], offs = [];
    const mirror = el.dataset.ribbon === 'b';
    const fit = (x, a, b, c, d) => c + (d - c) * Math.min(1, Math.max(0, (x - a) / (b - a)));
    // where the line ends: behind the triptych's middle panel, measured in the zone's own pixels below its foot
    const target = el.closest('section')?.querySelector('.tri__panel--2');
    let len = 1, extra = 0, ys = [], ls = [];
    const layout = () => {
        const vw = window.innerWidth, vh = window.innerHeight, D = Math.hypot(vw, vh);
        const W = el.clientWidth, H = el.clientHeight;
        extra = target ? target.offsetTop + Math.min(target.offsetHeight * 0.4, vh * 0.3) : 0;
        const end = 1 + extra / H;
        const X = (x) => ((mirror ? 1 - x : x) * W).toFixed(1), Y = (y) => (y * H).toFixed(1);
        // a zone may bring its own path (data-path: the same fractions, laid out by the page; the content pages
        // route theirs down the margins and across the gaps between sections) and its own width (data-width, × the
        // default)
        const [m, ...cs] = el.dataset.path ? JSON.parse(el.dataset.path) : RIBBON;
        const tail = extra > 0 ? [[0.56, 1 + (end - 1) * 0.35, 0.5, 1 + (end - 1) * 0.7, 0.5, end]] : [];
        const segs = [...cs, ...tail];
        // the curves cut into pieces (de Casteljau), each piece its own path with the same stroke and gradient
        const cubics = [];
        let sx = +X(m[0]), sy = +Y(m[1]);
        for (const c of segs) {
            let q = [sx, sy, +X(c[0]), +Y(c[1]), +X(c[2]), +Y(c[3]), +X(c[4]), +Y(c[5])];
            for (let k = SPLIT; k > 1; k--) {
                const t = 1 / k, L = (a, b) => a + (b - a) * t;
                const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
                const ax = L(x0, x1), ay = L(y0, y1), bx = L(x1, x2), by = L(y1, y2), cx = L(x2, x3), cy = L(y2, y3);
                const dx = L(ax, bx), dy = L(ay, by), ex = L(bx, cx), ey = L(by, cy), fx = L(dx, ex), fy = L(dy, ey);
                cubics.push([x0, y0, ax, ay, dx, dy, fx, fy]);
                q = [fx, fy, ex, ey, cx, cy, x3, y3];
            }
            cubics.push(q);
            sx = q[6]; sy = q[7];
        }
        while (pieces.length < cubics.length) { const n = path.cloneNode(false); svg.appendChild(n); pieces.push(n); }
        while (pieces.length > cubics.length) pieces.pop().remove();
        const sw = (2 * 0.008 * fit(vw, 540, 1920, 2, 1) * D * (parseFloat(el.dataset.width) || 1)).toFixed(2);
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        grad?.setAttribute('y1', Y(-0.06)); grad?.setAttribute('y2', Y(end + 0.02));
        len = 0; starts = []; lens = []; offs = [];
        cubics.forEach((q, i) => {
            const n = pieces[i], f = (v) => v.toFixed(1);
            n.setAttribute('d', `M${f(q[0])} ${f(q[1])} C${f(q[2])} ${f(q[3])} ${f(q[4])} ${f(q[5])} ${f(q[6])} ${f(q[7])}`);
            n.setAttribute('stroke-width', sw);
            const l = n.getTotalLength();
            starts.push(len); lens.push(l); len += l;
            n.style.strokeDasharray = `${l.toFixed(2)} ${(l + 2).toFixed(2)}`;
            offs.push(null);
        });
        // how far down the path has reached at each length (the lowest point so far), so the tip can be put at a height.
        // The curves are this hook's own, so they're walked directly (48 steps per curve, from the same rounded
        // points as the path) instead of 240 getPointAtLength calls, which took ~150 ms on a phone; the walked
        // length is scaled to the browser's own so the dash still ends exactly at the line's end
        ys = []; ls = [];
        let low = -Infinity, run = 0, px = +X(m[0]), py = +Y(m[1]);
        ys.push((low = py)); ls.push(0);
        for (const c of segs) {
            const x0 = px, y0 = py, x1 = +X(c[0]), y1 = +Y(c[1]), x2 = +X(c[2]), y2 = +Y(c[3]), x3 = +X(c[4]), y3 = +Y(c[5]);
            for (let k = 1; k <= 48; k++) {
                const t = k / 48, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
                const nx = a * x0 + b * x1 + d * x2 + e * x3, ny = a * y0 + b * y1 + d * y2 + e * y3;
                run += Math.hypot(nx - px, ny - py); px = nx; py = ny;
                low = Math.max(low, ny); ys.push(low); ls.push(run);
            }
        }
        const k = run > 0 ? len / run : 1;
        for (let i = 0; i < ls.length; i++) ls[i] *= k;
        // where the curve loops back up, the lowest point stands still, so by height alone the whole loop drew in a
        // single step (25% of the line in 8 px of scroll). Blending in the distance along the line gives every part
        // of the curve its share of the scroll: the worst step is ~2% (even pace ~1%), the tip still near LEAD
        const y0 = ys[0], y1 = ys[ys.length - 1];
        // (a zone whose path only ever runs downward may draw by depth alone: data-flow="0", the tip always at LEAD)
        const flow = el.dataset.flow ? +el.dataset.flow : FLOW;
        for (let i = 0; i < ys.length; i++) ys[i] = (1 - flow) * ys[i] + flow * (y0 + (y1 - y0) * (ls[i] / len));
    };
    // the zone's top in the page's layout, not on screen: while the stage hands over, About is held in the laptop's
    // screen by a transform (media.js → enterScreen), so its on-screen top stands still while the page scrolls; the
    // layout top keeps moving with the scroll, so the ribbon draws on in one continuous motion through the hand-over
    // (the page offset is summed once per layout change: on ScrollTrigger's refresh, a resize or the zone's own
    // resize, never every frame: offsetTop after the frame's style writes forced a style pass each frame)
    let pageY = null;
    const layoutTop = () => {
        if (pageY === null) {
            pageY = 0;
            // About may be held on the screen during the laptop's hand-over (media.js): its place's offset is on it
            for (let n = el; n; n = n.offsetParent) { if (n.dataset?.flowTop) { pageY += +n.dataset.flowTop; break; } pageY += n.offsetTop; }
        }
        return pageY - window.scrollY;
    };
    const lengthAt = (y) => {
        if (y <= ys[0]) return 0;
        if (y >= ys[ys.length - 1]) return len;
        let lo = 0, hi = ys.length - 1;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ys[mid] < y) lo = mid; else hi = mid; }
        const t = (y - ys[lo]) / Math.max(1e-6, ys[hi] - ys[lo]);
        return ls[lo] + (ls[hi] - ls[lo]) * t;
    };
    // The line is the scroll and nothing else: its tip rides at LEAD of the screen's height, measured from the zone's
    // layout top. Through the laptop's hand-over that top keeps moving with the scroll (About is held in the screen
    // by a transform, not by layout), so the line draws on gradually during the hand-over and carries on after it.
    // No timers and no easing: the line is exactly where the scroll is on every frame (a glide toward it was tried:
    // it trailed the scroll and then caught up, which read as the line slowing down and speeding up; David, 2026-12-17).
    const draw = () => {
        const S = reduced() ? len : lengthAt(LEAD * window.innerHeight - layoutTop());
        for (let i = 0; i < pieces.length; i++) {
            const vis = Math.min(lens[i], Math.max(0, S - starts[i]));
            // a piece not reached yet is hidden outright (a zero-length dash can still paint its round cap)
            const off = vis <= 0.05 ? 'h' : (lens[i] - vis).toFixed(1);
            if (off === offs[i]) continue;
            const was = offs[i];
            offs[i] = off;
            if (off === 'h') { pieces[i].style.visibility = 'hidden'; continue; }
            if (was === 'h' || was === null) pieces[i].style.visibility = '';
            pieces[i].style.strokeDashoffset = off;
        }
    };
    // like the Blu Edge ribbon: drawn on every frame (from the layout position, above). The path is measured
    // only once the zone comes within two screens (240 samples along it: never part of the first load), and
    // again when the zone or the window changes size
    let ready = false, dirty = true, h = 0;
    const ro = new ResizeObserver(() => { dirty = true; pageY = null; });
    ro.observe(el);
    const onResize = () => { dirty = true; pageY = null; };
    window.addEventListener('resize', onResize);
    const tick = () => {
        const top = layoutTop();
        if (!ready && top > window.innerHeight * 2) return;
        // a fresh measurement is drawn in the same frame (never a new length with an old offset), and the line
        // becomes visible only after that first draw
        if (dirty) { dirty = false; h = el.clientHeight; layout(); draw(); if (!ready) { ready = true; el.classList.add('is-ready'); } return; }
        if (top + h + extra > -50 && top < window.innerHeight * 1.5) draw();
    };
    gsap.ticker.add(tick);
    const relayout = () => { dirty = true; pageY = null; };
    ScrollTrigger.addEventListener('refresh', relayout);
    return () => { gsap.ticker.remove(tick); ro.disconnect(); window.removeEventListener('resize', onResize); ScrollTrigger.removeEventListener('refresh', relayout); el.classList.remove('is-ready'); pieces.slice(1).forEach((n) => n.remove()); pieces = [path]; for (const k of ['stroke-dasharray', 'stroke-dashoffset', 'visibility']) path.style.removeProperty(k); };
});

// The triptych (About). Desktop: the stage holds while the wings swing open on their hinges (0–28% of the
// hold), then each panel's photo develops in turn, left to right (28–100%), the thread underneath filling with
// them; once the last one has played, its rings keep beating on their own. Phones: no hold; each panel tips up
// into place as it arrives and develops its photo as it crosses the screen. The phrase the steps are about
// ("run on their own") gets its red line as the statement arrives.
// Reduced motion / low tier: open, every photo developed, nothing held.
hook('[data-triptych]', (el) => {
    const panels = [...el.querySelectorAll('.tri__panel')];
    const thread = el.querySelector('.tri__thread');
    const photos = [...el.querySelectorAll('[data-photo]')];
    const mark = el.closest('section')?.querySelector('.about__mark');
    const clamp = (x) => Math.min(1, Math.max(0, x));
    const phone = window.matchMedia('(max-width: 760px)').matches;
    const set = (i, p, fold) => {
        const panel = panels[i];
        if (!panel) return;
        panel.style.setProperty('--p', p.toFixed(4));
        if (fold !== undefined) {
            panel.style.setProperty('--fold', `${fold.toFixed(2)}deg`);
            if (i !== 1 || phone) panel.style.opacity = (1 - (fold / (phone ? 70 : 100)) * 0.75).toFixed(3);
        }
    };
    // the photos load only when the stage is near (phones take the small size)
    const load = () => {
        const w = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) / (phone ? 1 : 3) > 500 ? 760 : 480;
        photos.forEach((ph) => ph.style.setProperty('--photo', `url("${ph.dataset.photo}-${w}.webp")`));
    };
    // loads when the section's place in the page's layout (not on screen: the laptop's hand-over parks About inside
    // the screen with a transform from the start, so it always looks "visible") comes within ~900 px, checked on
    // scroll once the pinned stages above have their full length (ScrollTrigger's first refresh, or 2 s)
    const nearLoad = () => {
        const layoutTop = () => { let y = 0; for (let n = el; n; n = n.offsetParent) { if (n.dataset?.flowTop) return y + +n.dataset.flowTop; y += n.offsetTop; } return y; };
        let started = false, done = false;
        const check = () => {
            if (done || !started) return;
            const y = layoutTop() - window.scrollY;
            if (y < window.innerHeight + 900 && y + el.offsetHeight > -900) { done = true; load(); off(); }
        };
        const start = () => { if (started) return; started = true; ScrollTrigger.removeEventListener('refresh', start); check(); };
        const off = () => { clearTimeout(t); ScrollTrigger.removeEventListener('refresh', start); window.removeEventListener('scroll', check); };
        ScrollTrigger.addEventListener('refresh', start);
        window.addEventListener('scroll', check, { passive: true });
        const t = setTimeout(start, 2000);
        return { disconnect: off };
    };
    const clear = () => {
        panels.forEach((pn) => { pn.style.removeProperty('--p'); pn.style.removeProperty('--fold'); pn.style.removeProperty('--rise'); pn.style.removeProperty('opacity'); });
        thread?.style.removeProperty('--thread');
        photos.forEach((ph) => ph.style.removeProperty('--photo'));
        el.classList.remove('is-running', 'is-static');
    };
    if (reduced() || lowTier()) {
        // still loaded only when near: a low-tier phone (and Google's lab test) shouldn't fetch them at startup
        el.classList.add('is-static');
        const io = nearLoad();
        return () => { io?.disconnect(); clear(); };
    }
    const io = nearLoad();
    const sts = [];
    if (phone) {
        // phones: each card rises a little and fades up as it enters (its first 30% of the way), and its photo
        // develops as it crosses the screen; transforms and opacity only, written when they change
        const rise = gsap.parseEase('power2.out');
        const last = panels.map(() => '');
        const put = (i, q) => {
            const r = 1 - rise(clamp(q / 0.3)), p = clamp((q - 0.25) / 0.45);
            const key = `${r.toFixed(3)}:${p.toFixed(3)}`;
            if (key === last[i]) return;
            last[i] = key;
            panels[i].style.setProperty('--rise', r.toFixed(3));
            panels[i].style.setProperty('--p', p.toFixed(3));
            panels[i].style.opacity = (1 - r * 0.8).toFixed(3);
        };
        panels.forEach((pn, i) => {
            put(i, 0);
            sts.push(ScrollTrigger.create({
                trigger: pn, start: 'top bottom', end: 'bottom 40%', scrub: true,
                onUpdate: (self) => { put(i, self.progress); el.classList.toggle('is-running', i === 2 && self.progress > 0.95); },
                onRefresh: (self) => put(i, self.progress),
            }));
        });
    } else {
        const OPEN = 0.28, STEP = (1 - OPEN) / 3;
        const paint = (P) => {
            const fold = 100 * (1 - gsap.parseEase('power3.inOut')(clamp(P / OPEN)));
            panels.forEach((_, i) => set(i, clamp((P - OPEN - i * STEP) / STEP), fold));
            thread?.style.setProperty('--thread', clamp((P - OPEN) / (1 - OPEN)).toFixed(4));
            el.classList.toggle('is-running', P > 0.985);
        };
        // progress read live from the stage's position every frame (never a stored start/end that can go stale)
        let last = -1;
        const tick = () => {
            const r = el.getBoundingClientRect(), span = el.offsetHeight - window.innerHeight;
            if (r.bottom < -50 || r.top > window.innerHeight + 50) return;
            const P = clamp(-r.top / Math.max(1, span));
            if (Math.abs(P - last) < 0.0005) return;
            last = P; paint(P);
        };
        paint(0); tick();
        gsap.ticker.add(tick);
        sts.push({ kill: () => gsap.ticker.remove(tick) });
    }
    let markT;
    if (mark) {
        gsap.set(mark, { '--mark': '0%' });
        markT = gsap.to(mark, { '--mark': '100%', duration: dur.reveal, ease: ease.reveal, scrollTrigger: { trigger: mark, start: 'top 80%', ...ONCE } });
    }
    return () => {
        io?.disconnect(); sts.forEach((st) => st.kill()); markT?.scrollTrigger?.kill(); markT?.kill();
        if (mark) gsap.set(mark, { clearProps: '--mark' });
        clear();
    };
}, { essential: true });

// The light table (Services, Recent Builds): each frame develops as it comes up to the middle of the
// screen (--dev on the frame, 0 → 1, scrubbed both ways). CSS owns the look; without this hook every frame is developed.
// Service card photos are set only once a card comes within ~1.5 screens: none download at startup, where they would
// compete with the hero photo (the page's largest paint). Decorative backgrounds: no words, nothing for crawlers.
hook('[data-shot]', (el) => {
    const set = () => el.style.setProperty('--shot', `url("${el.dataset.shot}")`);
    if (!('IntersectionObserver' in window)) { set(); return () => el.style.removeProperty('--shot'); }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { set(); io.disconnect(); } }, { rootMargin: '150% 0px' });
    io.observe(el);
    return () => { io.disconnect(); el.style.removeProperty('--shot'); };
}, { essential: true });

hook('[data-develop]', (el) => {
    if (reduced() || lowTier()) return () => {};
    const frames = [...el.children];
    const put = (node, name) => (self) => node.style.setProperty(name, self.progress.toFixed(3));
    const sts = frames.map((f) => {
        const set = put(f, '--dev');
        return ScrollTrigger.create({ trigger: f, start: 'top 92%', end: 'center 58%', onUpdate: set, onRefresh: set });
    });
    return () => {
        sts.forEach((t) => t.kill());
        frames.forEach((f) => f.style.removeProperty('--dev'));
    };
});

hook('[data-marquee]', (el) => {
    const track = el.querySelector('.marquee__track');
    if (!track) return;
    const loop = gsap.to(track, { xPercent: -50, duration: knobs.marqueeSpeed, ease: 'none', repeat: -1, paused: true });
    const st = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (self) => (self.isActive ? loop.play() : loop.pause()) });
    return () => { st.kill(); loop.kill(); gsap.set(track, { clearProps: 'transform' }); };
});

hook('[data-header]', (el) => {
    let lastY = window.scrollY, hidden = false, raf = 0;
    const menu = el.querySelector('details');
    const update = () => {
        raf = 0;
        const y = window.scrollY;
        el.classList.toggle('is-compact', y > 24);
        if (y > 320 && y > lastY + 6) hidden = true;
        else if (y < lastY - 6 || y < 320) hidden = false;
        el.classList.toggle('is-hidden', hidden && !(menu && menu.open));
        lastY = y;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    // the phone sheet closes on a link tap or a tap outside
    const onDoc = (e) => { if (menu?.open && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false; };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    document.addEventListener('click', onDoc);
    return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        document.removeEventListener('click', onDoc);
    };
}, { essential: true });

const desktop = () => window.matchMedia('(min-width: 901px)').matches;

hook('[data-parallax]', (el) => {
    if (desktop() && el.closest('[data-htrack]')) return;
    const amt = parseFloat(el.dataset.parallax) || 8;
    // the picture is scaled up just enough that its moving edges never show inside the frame
    const scale = el.tagName === 'IMG' ? 1 + (amt * 2.5) / 100 : 1;
    const t = gsap.fromTo(el, { yPercent: -amt, scale }, {
        yPercent: amt, scale, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    });
    return () => { t.scrollTrigger?.kill(); t.kill(); gsap.set(el, { clearProps: 'transform' }); };
});

hook('[data-reveal="img"]', (el) => {
    const img = el.querySelector('img');
    const zoom = img && !img.hasAttribute('data-parallax'); // a parallax picture already moves
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', ...ONCE } });
    tl.fromTo(el, { clipPath: 'inset(0% 0% 100% 0% round var(--radius))' }, {
        clipPath: 'inset(0% 0% 0% 0% round var(--radius))', duration: dur.xl, ease: ease.inOut,
    });
    if (zoom) tl.fromTo(img, { scale: 1.12 }, { scale: 1, duration: dur.xl * 1.3, ease: ease.out }, 0);
    // the darkroom's develop: the picture surfaces from the safelight, over-bright and soft, then settles
    if (img) tl.fromTo(img, { filter: 'grayscale(1) sepia(1) hue-rotate(-38deg) saturate(3.2) brightness(1.9) blur(8px)' }, {
        filter: 'grayscale(0) sepia(0) hue-rotate(0deg) saturate(1) brightness(1) blur(0px)', duration: dur.reveal * 1.15, ease: ease.reveal, clearProps: 'filter',
    }, 0.1);
    return () => { tl.scrollTrigger?.kill(); tl.kill(); gsap.set(el, { clearProps: 'clipPath' }); if (img) gsap.set(img, { clearProps: zoom ? 'transform,filter' : 'filter' }); };
});

hook('[data-accordion]', (el) => {
    const items = [...el.querySelectorAll('details')];
    const handlers = items.map((d) => {
        const summary = d.querySelector('summary');
        const onClick = (e) => {
            e.preventDefault();
            const closedH = summary.offsetHeight;
            if (d.open) {
                d.classList.add('is-closing');
                gsap.fromTo(d, { height: d.offsetHeight }, {
                    height: closedH, duration: dur.sm, ease: ease.inOut, overflow: 'hidden',
                    onComplete: () => { d.open = false; d.classList.remove('is-closing'); gsap.set(d, { clearProps: 'height,overflow' }); },
                });
            } else {
                d.open = true;
                const openH = d.offsetHeight;
                gsap.fromTo(d, { height: closedH, overflow: 'hidden' }, {
                    height: openH, duration: dur.md, ease: ease.inOut,
                    onComplete: () => gsap.set(d, { clearProps: 'height,overflow' }),
                });
            }
        };
        summary.addEventListener('click', onClick);
        return () => summary.removeEventListener('click', onClick);
    });
    return () => handlers.forEach((f) => f());
});

// async hooks (the GL host mounts when it comes near): the cleanup waits for the mount
const later = (fn) => (el) => {
    let cleanup = null, dead = false;
    Promise.resolve(fn(el)).then((c) => { if (dead) c?.(); else cleanup = c; });
    return () => { dead = true; cleanup?.(); };
};
hook('[data-portrait]', later(portrait));
hook('[data-sequence]', sequence, { essential: true });
hook('[data-flypast]', flypast, { essential: true });
hook('[data-enter]', (el) => enterScreen(el, gsap));
hook('[data-globe]', later(globe));

// ------------------------------------------------------------------ hero beat (static pages)
// The H1's words rise once; everything else in the hero ([data-hero-hide]) is painted with the
// page (it is the largest paint) and only lifts a few pixels into place, never fading in from nothing.
export function heroBeat(scope = document) {
    const items = [...scope.querySelectorAll('[data-hero-hide]')];
    if (!items.length) return null;
    const tl = gsap.timeline({ delay: 0.05 });
    let at = 0;
    const reverts = [];
    for (const el of items) {
        const kind = el.dataset.heroHide;
        if (kind === 'tokens' || kind === 'lines') {
            // the page's largest paint: it rises whole and is painted from the first frame (never masked),
            // so the reveal costs no paint time (docs/redesign-rules.md rule 10)
            tl.fromTo(el, { y: 28 }, { y: 0, duration: dur.reveal, ease: ease.reveal, clearProps: 'transform' }, at);
            at += 0.2;
        } else if (kind === 'media') {
            const img = el.querySelector('img');
            if (img) tl.fromTo(img, { scale: 1.06 }, { scale: 1, duration: dur.hero, ease: ease.out, clearProps: 'transform' }, 0.1);
        } else {
            tl.fromTo(el, { y: 16 }, { y: 0, duration: dur.lg, ease: ease.out, clearProps: 'transform' }, at);
            at += 0.06;
        }
    }
    return () => { tl.kill(); reverts.forEach((r) => r()); };
}

// ------------------------------------------------------------------ init
const navOffset = () => (document.querySelector('.site-header .nav')?.offsetHeight || 72) + 16;

export function initMotion({ root = document, onLenis } = {}) {
    const html = document.documentElement;
    const isStatic = reduced() || lowTier();
    const cleanups = [];
    let lenis = null;

    if (!isStatic) {
        autoTag(root);
        html.classList.add('motion');
        lenis = new Lenis({ lerp: knobs.lenisLerp, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        const tick = (time) => lenis.raf(time * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        cleanups.push(() => { gsap.ticker.remove(tick); lenis.destroy(); });
        onLenis?.(lenis);
    }

    // in-page anchors glide (and clear the fixed bar) instead of jumping
    const onClick = (e) => {
        const a = e.target.closest('a[href*="#"]');
        if (!a) return;
        const url = new URL(a.href, location.href);
        if (url.pathname !== location.pathname || !url.hash || url.hash.length < 2) return;
        const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (!target) return;
        e.preventDefault();
        const top = url.hash === '#top' ? 0 : target;
        if (lenis) lenis.scrollTo(top, { offset: top === 0 ? 0 : -navOffset(), duration: dur.xl });
        else window.scrollTo({ top: top === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - navOffset() });
        history.replaceState(null, '', url.hash);
    };
    document.addEventListener('click', onClick);
    cleanups.push(() => document.removeEventListener('click', onClick));

    const ctx = gsap.context(() => {
        for (const { selector, fn, essential } of hooks) {
            if (isStatic && !essential) continue;
            root.querySelectorAll(selector).forEach((el) => {
                const c = fn(el);
                if (typeof c === 'function') cleanups.push(c);
            });
        }
    });

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh, { ...ONCE });
    // re-measure whenever the page's height changes after init (late styles, images, lazy sections), or every
    // scroll position measured before that would be off by the difference
    let lastH = document.documentElement.scrollHeight, rt = 0;
    const ro = new ResizeObserver(() => {
        const h = document.documentElement.scrollHeight;
        if (Math.abs(h - lastH) < 2) return;
        lastH = h; clearTimeout(rt); rt = setTimeout(refresh, 150);
    });
    ro.observe(document.body);
    // and once the first frame has painted and again a moment later (fonts and load can both settle before
    // the stylesheet does, in development), so nothing keeps a position measured on an unstyled page
    const raf = requestAnimationFrame(refresh), late = setTimeout(refresh, 700);
    cleanups.push(() => { ro.disconnect(); clearTimeout(rt); cancelAnimationFrame(raf); clearTimeout(late); });

    return {
        lenis,
        isStatic,
        destroy() {
            window.removeEventListener('load', refresh);
            cleanups.reverse().forEach((f) => f());
            ctx.revert();
            html.classList.remove('motion');
        },
    };
}

// start the hooks on an element added after initMotion (the content pages' ribbon, laid in once the page has loaded)
export function mount(el) {
    if (reduced() || lowTier()) return;
    for (const { selector, fn } of hooks) if (el.matches(selector)) fn(el);
}

export { gsap, ScrollTrigger };
