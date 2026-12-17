// Media hooks: the scrubbed 3D film (P73) and the depth fly-past of captioned cards (P74).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reduced, lowTier } from './tokens.js';
import { whenNear } from './gl.js';
// built into this file (a blob URL), never fetched: on a slow connection a separate worker file queued behind the
// film's own downloads and never arrived, and the film drew nothing until it did
import FilmDecoder from './film-decode.worker.js?worker&inline';

// ------------------------------------------------------------------ P73 frame film
// [data-sequence] (a tall stage) > [data-sequence-canvas] on a sticky layer. A Blender
// render (Cycles), one frame per scroll step: scroll position → frame. The set matches the
// canvas: phones a portrait set, a canvas over XL_PX wide (Retina, 1440p and up) the large
// set. Two passes: a light pass, every frame small and packed into ONE file (data-sequence-pack, built by
// scripts/film-pack.mjs: ≈ 1.6 MB, one request, read as it streams so each frame plays as soon as it lands,
// and the scroll never waits on 121 downloads), then the sharp frames, 6 at a time, the ones just ahead of the
// playhead first; each sharp frame replaces its light one as it lands. Frames are kept compressed; only the
// frames within WINDOW of the playhead are decoded (in a worker, film-decode.worker.js) and the rest are
// let go, so a draw never waits on a decode and memory stays bounded. Static profile: the poster frame only.
const XL_PX = 2000;
const WINDOW = 8;   // decoded frames kept either side of the playhead
const AHEAD = 24;   // sharp frames ahead of the playhead fetched before the rest
const FETCHERS = 6; // parallel sharp downloads (one connection: more only split the bandwidth)
const BRIDGE = 4;   // a gap of up to this many missing frames is crossfaded across instead of jumped
const DITHER = 6;   // ± grey levels of the fixed noise laid over each frame (soft-light): ≈ ±3 levels in the darks
// The film's pace along the stage: data-sequence-map "p:frame, …" (stage progress → frame, linear between
// the points), so one stage can give the lid its own beat, slow the film under the prints and keep the
// approach for the end. Without it the film runs evenly over [0, data-sequence-end].
// Phones may have a longer film of their own (data-frames-phone, data-sequence-map-phone): the laptop film plus a
// push into the screen until it fills the portrait frame, so the hand-over to the page needs almost no zoom.
const onPhone = () => window.matchMedia('(max-width: 760px)').matches;
export const filmFrames = (el) => parseInt((onPhone() && el.dataset.framesPhone) || el.dataset.frames, 10);
const filmMap = (el, total) => {
    const raw = (onPhone() && el.dataset.sequenceMapPhone) || el.dataset.sequenceMap;
    if (!raw) { const END = parseFloat(el.dataset.sequenceEnd) || 1; return [[0, 0], [END, total - 1]]; }
    return raw.split(',').map((pair) => pair.split(':').map(Number));
};
export const frameAt = (el, total, p) => {
    const m = filmMap(el, total);
    if (p <= m[0][0]) return m[0][1];
    for (let i = 1; i < m.length; i++) {
        if (p <= m[i][0]) { const [p0, f0] = m[i - 1], [p1, f1] = m[i]; return f0 + ((p - p0) / (p1 - p0)) * (f1 - f0); }
    }
    return m[m.length - 1][1];
};
export const progressAt = (el, total, f) => {
    const m = filmMap(el, total);
    for (let i = 1; i < m.length; i++) {
        if (f <= m[i][1]) { const [p0, f0] = m[i - 1], [p1, f1] = m[i]; return p0 + ((f - f0) / (f1 - f0 || 1)) * (p1 - p0); }
    }
    return m[m.length - 1][0];
};

export function sequence(el) {
    const canvas = el.querySelector('[data-sequence-canvas]');
    const ctx = canvas.getContext('2d');
    const total = filmFrames(el);
    const LIFT = parseFloat(el.dataset.sequenceLift ?? '0.17');   // portrait screens: share of the height the frame is raised
    const phone = window.matchMedia('(max-width: 760px)').matches;
    const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
    const pattern = (phone && el.dataset.srcPhone)
        || (el.dataset.srcXl && canvas.clientWidth * dpr() > XL_PX && el.dataset.srcXl) || el.dataset.src;
    const url = (i) => pattern.replace('{i}', String(i + 1).padStart(3, '0'));
    // phones: past frame Z.from the film is a zoom into the laptop's screen, drawn live from one sharp still of that
    // frame (scaled about a point on the screen on every display frame: no frames to step through or blend), its
    // scale rising from the film's own zoom speed (r0 a frame) to Z.end over Z.n frames (data-sequence-zoom-phone)
    const Z = phone && el.dataset.sequenceZoomPhone ? JSON.parse(el.dataset.sequenceZoomPhone) : null;
    const real = Z ? Z.from + 1 : total;     // the frames that are files
    const blobs = new Array(total);          // compressed sharp frames, ≈ 30–70 KB each
    const lows = new Array(total);           // the light pass, from the pack (≈ 13 KB each)
    const sharp = new Set();                 // decoded frames that are sharp (the rest are light, waiting for theirs)
    const packUrl = (phone && el.dataset.sequencePackPhone) || el.dataset.sequencePack;
    const asked = new Array(total).fill(false);
    const bitmaps = new Map();               // decoded frames near the playhead: frame → ImageBitmap
    const pending = new Set();
    let current = -1, want = Math.round(total * 0.08), dead = false;

    const fit = () => {
        canvas.width = Math.round(canvas.clientWidth * dpr());
        canvas.height = Math.round(canvas.clientHeight * dpr());
        ctx.imageSmoothingEnabled = true;   // a resize resets the context: set the resampling again
        // bilinear: the frames are drawn at about their own size (≤ 1.25×), where 'high' looks the same and costs
        // ≈ 6× more on every frame change (measured: 48 ms against 8 ms for a 2560 px frame on a 2880 px canvas)
        ctx.imageSmoothingQuality = 'low';
        current = -1; lastKey = ''; draw(lastF);
    };
    let lastF = want;
    const nearestDecoded = (i) => {
        for (let d = 0; d < total; d++) {
            if (bitmaps.has(i - d)) return i - d;
            if (bitmaps.has(i + d)) return i + d;
        }
        return -1;
    };
    // decode the nearest missing frames around the playhead (four at a time in the worker, two on the page); let go of the far ones
    const decodeAround = () => {
        for (const [k, bmp] of bitmaps) if (Math.abs(k - want) > WINDOW && k !== current) { bmp.close(); bitmaps.delete(k); sharp.delete(k); }
        const src = (k) => blobs[k] || lows[k];
        while (pending.size < (decoder ? 4 : 2)) {
            let next = -1;
            // first the frames near the playhead that have nothing decoded, then the light ones whose sharp frame came
            for (let d = 0; d <= WINDOW && next < 0; d++) {
                for (const k of [want + d, want - d]) {
                    if (k >= 0 && k < real && src(k) && !bitmaps.has(k) && !pending.has(k)) { next = k; break; }
                }
            }
            for (let d = 0; d <= WINDOW && next < 0; d++) {
                for (const k of [want + d, want - d]) {
                    if (k >= 0 && k < real && blobs[k] && bitmaps.has(k) && !sharp.has(k) && !pending.has(k)) { next = k; break; }
                }
            }
            if (next < 0) {
                // nothing loaded near the playhead yet (a fast scroll outran the downloads): decode the nearest
                // frame that is loaded, wherever it is, so the picture follows instead of holding an old frame
                let near = -1;
                for (const [k] of bitmaps) if (near < 0 || Math.abs(k - want) < Math.abs(near - want)) near = k;
                if (near >= 0 && Math.abs(near - want) <= WINDOW) return;
                for (let d = WINDOW + 1; d < real && next < 0; d++) {
                    for (const k of [want + d, want - d]) {
                        if (k >= 0 && k < real && src(k) && !bitmaps.has(k) && !pending.has(k)) { next = k; break; }
                    }
                }
                if (next < 0 || (near >= 0 && Math.abs(near - want) <= Math.abs(next - want))) return;
            }
            pending.add(next);
            const isSharp = !!blobs[next];
            decode(src(next)).then((bmp) => {
                if (dead) return bmp.close();
                const old = bitmaps.get(next);
                if (old && (sharp.has(next) || !isSharp)) { bmp.close(); return; }   // a sharper one is already there
                if (old) old.close();
                bitmaps.set(next, bmp);
                if (isSharp) sharp.add(next); else sharp.delete(next);
                if (old && Math.abs(next - want) <= 1) { lastKey = ''; draw(lastF); }
                if (current < 0 || Math.abs(next - want) <= Math.abs(current - want) + 1) { lastKey = ''; draw(lastF); }
            }).catch(() => {}).finally(() => { pending.delete(next); if (!dead) decodeAround(); });
        }
    };
    let noise;
    const grain = () => {
        if (noise) return noise;
        const tile = document.createElement('canvas');
        tile.width = tile.height = 256;
        const g = tile.getContext('2d'), px = g.createImageData(256, 256);
        for (let p = 0; p < px.data.length; p += 4) {
            px.data[p] = px.data[p + 1] = px.data[p + 2] = 128 - DITHER + Math.floor(Math.random() * (2 * DITHER + 1));
            px.data[p + 3] = 255;
        }
        g.putImageData(px, 0, 0);
        return (noise = tile);
    };
    // the render's dither, put back: lossy frames turn a dark gradient into faint steps. Laid over each frame once,
    // as it is decoded (off the scroll's path), never on every draw (soft-light over the whole canvas: ≈ 17 ms a frame)
    let bake;
    const withGrain = (bmp) => {
        if (typeof OffscreenCanvas === 'undefined') return bmp;
        bake = bake || new OffscreenCanvas(bmp.width, bmp.height);
        if (bake.width !== bmp.width || bake.height !== bmp.height) { bake.width = bmp.width; bake.height = bmp.height; }
        const b = bake.getContext('2d');
        b.globalCompositeOperation = 'source-over';
        b.drawImage(bmp, 0, 0);
        b.globalCompositeOperation = 'soft-light';
        b.fillStyle = b.createPattern(grain(), 'repeat');
        b.fillRect(0, 0, bmp.width, bmp.height);
        b.globalCompositeOperation = 'source-over';
        bmp.close();
        return bake.transferToImageBitmap();
    };
    // the decode runs in a worker (film-decode.worker.js: off the scroll's thread in every browser); where a worker
    // can't run, here, as before
    let decoder = null, seq = 0, heard = false;
    const waits = new Map();
    const fail = () => { if (decoder) decoder.terminate(); decoder = false; for (const w of waits.values()) w.reject(); waits.clear(); };
    const decode = (blob, raw = false) => {
        if (decoder === null) {
            try {
                decoder = new FilmDecoder();
                decoder.onmessage = ({ data }) => {
                    heard = true;
                    const w = waits.get(data.id);
                    waits.delete(data.id);
                    if (w) (data.error ? w.reject : w.resolve)(data.bmp);
                };
                decoder.onerror = fail;
                // and if it never answers (blocked, or slow to start), the page decodes instead of waiting on it
                setTimeout(() => { if (!heard && decoder) fail(); }, 1500);
            } catch { decoder = false; }
        }
        if (!decoder) return raw ? createImageBitmap(blob) : createImageBitmap(blob).then(withGrain);
        return new Promise((resolve, reject) => { const id = ++seq; waits.set(id, { resolve, reject }); decoder.postMessage({ id, blob, dither: DITHER, raw }); });
    };
    // f: a fractional frame. Where the film runs slower than one frame per scroll step (under the prints it
    // gets ~7 frames a screen), drawing only whole frames holds each one and then jumps; so the two frames
    // either side are blended by the fraction, and the film glides between them.
    let lastKey = '';
    function draw(f) {
        f = Math.max(0, Math.min(total - 1, f));
        want = Math.min(real - 1, Math.round(f));
        if (Z && f > Z.from) { zoomTo(f); return; }
        decodeAround();
        if (Z && f > Z.from - 60) loadZoom();
        const a = Math.floor(f), b = Math.min(total - 1, a + 1), t = f - a;
        let k0 = a, k1 = b, mix = t;
        if (!bitmaps.has(a) || (t > 0.004 && !bitmaps.has(b))) {
            // frames still on their way: crossfade between the nearest decoded frames either side when they are
            // close (the film keeps moving instead of holding a frame and then jumping), else show the nearest
            let lo = -1, hi = -1;
            for (let i = a; i >= Math.max(0, a - BRIDGE); i--) if (bitmaps.has(i)) { lo = i; break; }
            for (let i = Math.max(a + 1, Math.ceil(f)); i <= Math.min(total - 1, a + 1 + BRIDGE); i++) if (bitmaps.has(i)) { hi = i; break; }
            if (lo >= 0 && hi > lo && hi - lo <= BRIDGE + 1) { k0 = lo; k1 = hi; mix = (f - lo) / (hi - lo); }
            else if (lo >= 0 && bitmaps.has(a) && t <= 0.004) { k0 = a; k1 = a; mix = 0; }
            else { k0 = nearestDecoded(want); k1 = k0; mix = 0; }
        }
        if (k0 < 0) return;
        const key = `${k0}:${k1}:${mix.toFixed(2)}:${canvas.width}`;
        if (key === lastKey) return;
        lastKey = key;
        const shown = mix >= 0.5 ? k1 : k0;
        if (shown !== current) {
            current = shown;
            el.dataset.frame = shown;
            el.dispatchEvent(new CustomEvent('sequence:frame', { detail: shown }));
        }
        const cw = canvas.width, ch = canvas.height;
        const paint = (img, alpha) => {
            const s = Math.max(cw / img.width, ch / img.height);
            const w = img.width * s, h = img.height * s;
            // phones: lift the core into the open top half, above the copy (data-sequence-lift; 0 = centred)
            const lift = cw / ch < 1 ? ch * LIFT : 0;
            ctx.globalAlpha = alpha;
            ctx.drawImage(img, (cw - w) * 0.5, (ch - h) / 2 - lift, w, h);
        };
        paint(bitmaps.get(k0), 1);
        if (mix > 0.004 && k1 !== k0) paint(bitmaps.get(k1), mix);
        ctx.globalAlpha = 1;
        // what is on the canvas now, exactly (two frames and their blend), for the hand-over's glass
        el._film = { k0, k1, mix: mix > 0.004 && k1 !== k0 ? mix : 0 };
        el._onFilmDraw?.();
    }
    // the zoom's stills, fetched as the film nears its end: Z.half (the frame at its own size) for the start of
    // the zoom, then Z.src (the same frame at 4K) once it is drawn larger; until they land, the film's last frame
    let zimg = null, zhalf = null, zasked = false;
    // decoded in the worker like the frames (the 4K still decoded on the page cost a 35 ms frame on a laptop, far
    // more on a phone, just before the zoom). (Drawing it once ahead to have the GPU take it in early was tried: it
    // cost a 66 ms frame of its own and Chrome still spent its frame when the still first showed.)
    const still = (src) => fetch(src).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? decode(b, true) : null));
    const loadZoom = () => {
        if (zasked || !Z?.src) return;
        zasked = true;
        const landed = () => { if (lastF > Z.from) { lastKey = ''; draw(lastF); } };
        const half = Z.half ? still(Z.half).then((bmp) => { if (!bmp) return; if (dead) return bmp.close(); zhalf = bmp; landed(); }).catch(() => {}) : Promise.resolve();
        half.then(() => still(Z.src)).then((bmp) => { if (!bmp) return; if (dead) return bmp.close(); zimg = bmp; landed(); }).catch(() => {});
    };
    const ZA = Z ? (Math.log(Z.end) - Z.n * Z.r0) / ((Z.n * (Z.n + 1)) / 2) : 0;
    // the zoom's pace on the stage (phones): one curve from where the film reaches Z.from to the stage's end. The
    // log of the scale starts at the film's own zoom speed (r0 a frame × the film's frames per unit of the stage,
    // so the push carries on unbroken as the still takes over from the frames) and eases out to a stop exactly as
    // the stage lets go and the page scrolls on (a cubic Hermite: even, no step in speed anywhere). Before, the
    // map ran the still 25% slower than the film at the join, sped it up to its fastest at the film's end and then
    // held it still under a residual zoom of under 2%: three speeds, two jolts.
    const ZP = Z ? progressAt(el, total, Z.from) : 1;
    const ZM = Z ? Z.r0 * ((frameAt(el, total, ZP) - frameAt(el, total, ZP - 0.002)) / 0.002) * (1 - ZP) : 0;
    const zoomFrame = (P) => {
        const x = Math.min(1, (P - ZP) / (1 - ZP)), L = Math.log(Z.end);
        const H = L * x * x * (3 - 2 * x) + ZM * x * (1 - x) * (1 - x);   // the log of the scale at x
        // the frame (fractional) whose scale in zoomTo is exp(H): r0·u + ZA·u(u+1)/2 = H
        const b = Z.r0 + ZA / 2;
        const u = Math.abs(ZA) < 1e-9 ? H / Z.r0 : (-b + Math.sqrt(b * b + 2 * ZA * H)) / ZA;
        return Z.from + Math.max(0, Math.min(Z.n, u));
    };
    function zoomTo(f) {
        loadZoom();
        if (!bitmaps.has(Z.from) && !zimg && !zhalf) decodeAround();
        const u = f - Z.from, s = Math.exp(Z.r0 * u + (ZA * u * (u + 1)) / 2);
        const cw = canvas.width, ch = canvas.height;
        const S0 = Math.max(cw / Z.w, ch / Z.h);
        const lift = cw / ch < 1 ? ch * LIFT : 0;
        const ox = (cw - Z.w * S0) * 0.5, oy = (ch - Z.h * S0) / 2 - lift;
        const k = S0 * s;                                   // canvas px per frame px
        // the 4K still only once the frame is drawn above its own size (drawn smaller, 4K would shimmer)
        let img = zimg && (!zhalf || k * (Z.w / zhalf.width) >= 1.1) ? zimg : zhalf;
        if (!img) img = bitmaps.get(Z.from) || bitmaps.get(nearestDecoded(Z.from));
        if (!img) return;
        const key = `z:${u.toFixed(3)}:${img.width}:${cw}`;
        if (key !== lastKey) {
            lastKey = key;
            // where the frame lands, and the part of it on the canvas (only that part is drawn)
            const X = ox + S0 * Z.cx * (1 - s), Y = oy + S0 * Z.cy * (1 - s);
            const x0 = Math.max(0, -X / k), y0 = Math.max(0, -Y / k);
            const x1 = Math.min(Z.w, (cw - X) / k), y1 = Math.min(Z.h, (ch - Y) / k);
            const q = img.width / Z.w;
            ctx.globalAlpha = 1;
            ctx.drawImage(img, x0 * q, y0 * q, (x1 - x0) * q, (y1 - y0) * q, X + x0 * k, Y + y0 * k, (x1 - x0) * k, (y1 - y0) * k);
        }
        const a = Math.floor(f), shown = Math.round(f);
        if (shown !== current) { current = shown; el.dataset.frame = shown; el.dispatchEvent(new CustomEvent('sequence:frame', { detail: shown })); }
        el._film = { k0: a, k1: Math.min(total - 1, a + 1), mix: f - a };
        el._onFilmDraw?.();
    }
    const load = (i) => {
        if (asked[i]) return Promise.resolve();
        asked[i] = true;
        return fetch(url(i), { priority: 'low' })
            .then((r) => (r.ok ? r.blob() : null))
            .then((blob) => { if (blob && !dead) { blobs[i] = blob; if (Math.abs(i - want) <= WINDOW) decodeAround(); } })
            .catch(() => {});
    };
    const stop = () => { dead = true; zimg?.close(); zhalf?.close(); if (decoder) decoder.terminate(); for (const bmp of bitmaps.values()) bmp.close(); bitmaps.clear(); sharp.clear(); };
    // the light pass: one file, every frame (uint32 count, count × uint32 frame numbers, count × uint32 lengths,
    // then the WebP files, coarse to fine: scripts/film-pack.mjs), read as it streams in: each frame plays as soon
    // as its own bytes land, and the whole film is covered (every 4th frame, crossfaded) after a quarter of it
    const loadPack = async () => {
        if (!packUrl) return;
        try {
            const r = await fetch(packUrl);
            if (!r.ok || !r.body) return;
            const reader = r.body.getReader();
            let data = new Uint8Array(1 << 18), len = 0, pos = 0, count = -1, i = 0;
            const u32 = (o) => (data[o] | (data[o + 1] << 8) | (data[o + 2] << 16) | (data[o + 3] << 24)) >>> 0;
            const lens = [], frames = [];
            for (;;) {
                const { done, value } = await reader.read();
                if (dead) { reader.cancel().catch(() => {}); return; }
                if (value) {
                    if (len + value.length > data.length) {
                        const grown = new Uint8Array(Math.max(data.length * 2, len + value.length));
                        grown.set(data.subarray(0, len));
                        data = grown;
                    }
                    data.set(value, len);
                    len += value.length;
                }
                if (count < 0 && len >= 4) count = Math.min(u32(0), 4096);
                if (count >= 0 && !lens.length && len >= 4 * (2 * count + 1)) {
                    for (let k = 0; k < count; k++) { frames.push(u32(4 * (k + 1))); lens.push(u32(4 * (count + k + 1))); }
                    pos = 4 * (2 * count + 1);
                }
                let near = false;
                while (lens.length && i < count && len >= pos + lens[i]) {
                    const f = frames[i];
                    if (f < real) {
                        lows[f] = new Blob([data.subarray(pos, pos + lens[i])], { type: 'image/webp' });
                        if (Math.abs(f - want) <= WINDOW || !bitmaps.size) near = true;
                    }
                    pos += lens[i];
                    i++;
                }
                if (near) decodeAround();
                if (done) return;
            }
        } catch { /* the sharp frames carry the film on their own */ }
    };

    const isStatic = reduced() || lowTier();
    if (isStatic) {
        el.classList.add('is-static');
        load(want).then(fit);
        window.addEventListener('resize', fit);
        return () => { stop(); window.removeEventListener('resize', fit); };
    }

    let st;
    // the film is never part of the first load (docs/redesign-rules.md rule 10, page weight): it starts
    // downloading on the visitor's first scroll, touch or key, once the stage is near
    const firstMove = new Promise((res) => {
        if (window.scrollY > 0) return res();
        const go = () => { ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => window.removeEventListener(t, go)); res(); };
        ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => window.addEventListener(t, go, { passive: true }));
    });
    Promise.all([firstMove, whenNear(el, '1200px')]).then(async () => {
        if (dead) return;
        // the film runs at once, from whatever has landed (the light pass streams in frame by frame); the sharp
        // frames start once the light pass is in (or after 3 s, if it is slow), so they don't split its bandwidth.
        // Without a light pass, the first sharp frame first, as before.
        const pack = loadPack();
        if (!packUrl) await load(want);
        fit();
        gsap.ticker.add(tick);
        await Promise.race([pack, new Promise((r) => setTimeout(r, 3000))]);
        if (dead) return;
        // phones: the canvas is held to 2× density, which the light portrait frames (720×1280) all but fill, so the
        // sharp set (≈ 5 MB more, and a decode per frame while the lid moves) is fetched only if the light pass
        // failed to arrive whole
        if (phone && el.dataset.sequencePackPhone) {
            await pack;
            if (dead) return;
            let have = 0;
            for (let i = 0; i < real; i++) if (lows[i]) have++;
            if (have === real) return;
        }
        const order = [];
        for (let step = 8; step >= 1; step = step === 1 ? 0 : Math.max(1, step >> 1)) {
            for (let i = 0; i < real; i += step) if (!order.includes(i)) order.push(i);
            if (step === 1) break;
        }
        // the next sharp frame to fetch: (without a light pass, every 8th frame first, so a frame near the playhead is
        // never far) the first missing one just ahead of the playhead, then just behind it, then the rest coarse to fine
        let o = 0;
        const next = () => {
            if (!lows[real - 1]) for (let i = 0; i < real; i += 8) if (!asked[i]) return i;
            for (let d = 0; d <= AHEAD; d++) { const k = want + d; if (k < real && !asked[k]) return k; }
            for (let d = 1; d <= 4; d++) { const k = want - d; if (k >= 0 && !asked[k]) return k; }
            while (o < order.length && asked[order[o]]) o++;
            return o < order.length ? order[o] : -1;
        };
        const worker = async () => { for (let k = next(); k >= 0 && !dead; k = next()) await load(k); };
        for (let n = 0; n < FETCHERS; n++) worker();
    });
    // the playhead follows the stage's live position on every display frame (never a stored start/end, and
    // never only when a scroll event happens to arrive), eased so a wheel's coarse steps become one glide
    let P = -1;
    const tick = () => {
        const r = el.getBoundingClientRect();
        // the stage's own run: its sticky screen is the full screen (100lvh), which on a phone with the address bar
        // showing is taller than innerHeight; the film runs until the screen lets go, as the hand-over does
        const view = canvas.parentElement?.offsetHeight || window.innerHeight;
        const target = Math.max(0, Math.min(1, -r.top / Math.max(1, el.offsetHeight - view)));
        if (r.bottom < -100 || r.top > window.innerHeight + 100) {
            // off screen: the playhead is put where the stage is (a fast flick past the end never leaves the hand-over
            // short of its end), without drawing
            if (P !== target) { P = target; el._P = P; el._onPlay?.(P); el._onFilmDraw?.(); }
            return;
        }
        P = P < 0 ? target : P + (target - P) * 0.22;
        if (Math.abs(target - P) < 0.00002) P = target;
        el._P = P;         // the one clock: the phone's hand-over reads it too (enterScreen)
        draw((lastF = Z && P > ZP ? zoomFrame(P) : frameAt(el, total, P)));
        el._onPlay?.(P);   // the stage's eased playhead, for what moves with the film (the phone's prints)
    };
    // started with the film (first move, stage near): nothing runs on the first load
    st = { kill: () => gsap.ticker.remove(tick) };
    // before the stage pins, ease the first frames in as it rises (no dead first screen)
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    return () => { stop(); st?.kill(); ro.disconnect(); };
}


// ------------------------------------------------------------------ P74 depth fly-past
// [data-flypast] (a full-screen scene layer on a sticky stage) > [data-flypast-card]. The cards
// come out of the far distance near the centre and rush past along the sides, left and right in
// turn, strictly with the scroll of the stage ([data-flypast-track], default the closest
// [data-sequence]): the stage is cut into `slots` steps, card i flies over [i/slots, (i+3)/slots].
// The engine only writes each card's progress (--flypast-p); CSS owns the transform and opacity.
// Static profile: no flight (CSS lays the cards out as a grid under .is-static).
export function flypast(el) {
    const cards = [...el.querySelectorAll('[data-flypast-card]')];
    const track = el.closest('[data-flypast-track]') || el.closest('[data-sequence]') || el.parentElement;
    if (reduced() || lowTier()) { el.classList.add('is-static'); return () => el.classList.remove('is-static'); }
    const FLIGHT = 3; // slots per card's flight: with the CSS opacity curve, about one print in full view at a time
    // the prints fly inside a window of the stage (data-flypast-from / -to), not over all of it: the film has
    // its own beats before (the lid opens alone) and after (the approach into the screen)
    const FROM = parseFloat(track.dataset.flypastFrom ?? '0');
    const TO = parseFloat(track.dataset.flypastTo ?? (track.dataset.sequenceEnd || '1'));
    const slots = Math.max(cards.length + FLIGHT - 1, parseInt(el.dataset.flypastSlots, 10) || 8);
    cards.forEach((c, i) => { c.dataset.flypastSide = i % 2 ? 'right' : 'left'; });
    const last = new Array(cards.length).fill(-1);
    // the frame counter ([data-flypast] ~ .work__frame and the like) reads the card nearest the viewer
    const counter = el.parentElement.querySelector('.work__frame');
    counter?.style.setProperty('--total', cards.length);
    const stage = el.parentElement;   // --depth: the film drops back (soft focus, darker) while the prints pass
    const smooth = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    let lastDepth = -1;
    const write = (raw) => {
        const p = Math.max(0, Math.min(1, (raw - FROM) / (TO - FROM)));
        cards.forEach((c, i) => {
            const v = Math.round(Math.min(1, Math.max(0, (p * slots - i) / FLIGHT)) * 1000) / 1000;
            if (v !== last[i]) { last[i] = v; c.style.setProperty('--flypast-p', v); }
        });
        // card i is nearest (scale 1) at p ≈ (i + 0.714 × FLIGHT) / slots
        counter?.style.setProperty('--n', Math.min(cards.length, Math.max(1, Math.round(p * slots - FLIGHT * 0.714) + 1)));
        const depth = Math.round(Math.min(smooth((raw - FROM + 0.04) / 0.07), 1 - smooth((raw - TO + 0.06) / 0.07)) * 100) / 100;
        if (depth !== lastDepth) { lastDepth = depth; stage.style.setProperty('--depth', depth); stage.classList.toggle('is-deep', depth > 0); }
    };
    el.classList.add('is-flying');
    // phones: the prints ride the film's own eased playhead (one clock: a touch scroll's uneven events would move
    // them a beat apart from the laptop); until the film runs, and elsewhere, the scroll position
    let onFilm = false;
    if (window.matchMedia('(max-width: 760px)').matches) track._onPlay = (P) => { onFilm = true; write(P); };
    const st = ScrollTrigger.create({
        trigger: track, start: 'top top', end: 'bottom bottom',
        onUpdate: (self) => { if (!onFilm) write(self.progress); }, onRefresh: (self) => { if (!onFilm) write(self.progress); },
    });
    write(0);
    return () => {
        st.kill(); delete track._onPlay; el.classList.remove('is-flying'); stage.style.removeProperty('--depth'); stage.classList.remove('is-deep');
        cards.forEach((c) => c.style.removeProperty('--flypast-p'));
    };
}

// ------------------------------------------------------------------ into the screen
// [data-enter] (the film's stage, with data-sequence-end < 1): once the film has played, the rest of the
// stage pushes the camera into the laptop's screen: the canvas scales up about the screen's centre
// (data-screen-x / -y: the screen's centre in the last frame, as fractions; -phone for the portrait set)
// until its light fills the view, then the room's dark closes over it and the next section begins.
export function enterScreen(el, gsap) {
    // One continuous move, no cut: the lid opens and the camera squares up to the dark screen (the film);
    // over the film's last frames the screen switches on as a window onto the real next section, following
    // the glass frame by frame; then the laptop and the section grow together, evenly, until the screen is the
    // viewport and About is simply where it is on the page. About sits under the stage (pulled up beneath its
    // last screen, CSS: .work:has(.is-entering) + .about).
    // data-screen-track: the glass's edges [x0,y0,x1,y1] (fractions of the frame, data-frame-size) on every
    // frame from data-screen-from to the last; -phone: the same for the portrait film.
    const canvas = el.querySelector('[data-sequence-canvas]');
    const sticky = canvas?.parentElement;
    const next = el.closest('section')?.nextElementSibling;
    const fade = [...el.querySelectorAll('[data-enter-fade]')];
    const scene = el.querySelector('[data-flypast]');   // the prints: they leave as the screen lights up
    if (!canvas || !next || reduced() || lowTier()) return () => {};
    el.classList.add('is-entering');
    const LIFT = parseFloat(el.dataset.sequenceLift ?? '0.17');
    const base = parseInt(el.dataset.frames, 10);     // the laptop film (desktop's whole film)
    const total = filmFrames(el);                      // phones: plus the push into the screen
    const FROM = parseInt(el.dataset.screenFrom, 10) || 0;
    const ON0 = FROM + 12, ON1 = base - 14;          // frames over which the screen switches on
    // the growth starts as the screen is fully on, while the film still runs; where the film itself pushes into
    // the screen (phones), only once it has: the rest of the way is a residual zoom of a few per cent
    const GROW = progressAt(el, total, total > base ? total - 1 : ON1);
    const FADE0 = FROM + 2, FADE1 = FROM + 14;        // and over which the heading and frame count leave
    const phone = () => window.matchMedia('(max-width: 760px)').matches;
    // sizes are measured on refresh and resize only, never inside the per-frame paint (a read there, after the
    // paint's own style writes, forced a style pass every frame)
    let T, IW, IH, CW = 1, CH = 1, PH = false, TT = 0, TH = 0, AN = false;
    const title = next.querySelector('.about__title');
    const measure = () => {
        const ph = phone();
        // touch screens scroll natively, on the compositor: About is then held on the screen (position: fixed) while it
        // is in the glass, never placed against the scroll position, which reached it a frame late and shook it
        AN = window.matchMedia('(hover: none), (pointer: coarse)').matches;
        T = JSON.parse((ph && el.dataset.screenTrackPhone) || el.dataset.screenTrack);
        [IW, IH] = ((ph && el.dataset.frameSizePhone) || el.dataset.frameSize).split('x').map(Number);
        CW = canvas.clientWidth || 1; CH = canvas.clientHeight || 1;
        // phones: About's heading, measured in About's own layout (offsets: never the transformed box), so it can
        // fill the laptop's screen, which on a phone is a wide, short band a whole phone column can't fill
        PH = ph;
        if (title) {
            let y = 0;
            for (let n = title; n && n !== next; n = n.offsetParent) y += n.offsetTop;
            TT = y; TH = title.offsetHeight;
        }
    };
    measure();
    const toPx = ([x0, y0, x1, y1]) => {   // a rectangle of the frame, in px on the canvas (the player's cover fit)
        const iw = IW, ih = IH, cw = CW, ch = CH;
        const sc = Math.max(cw / iw, ch / ih), w = iw * sc, h = ih * sc;
        const ox = (cw - w) / 2, oy = (ch - h) / 2 - (cw / ch < 1 ? ch * LIFT : 0);
        return { x: ox + x0 * w, y: oy + y0 * h, w: (x1 - x0) * w, h: (y1 - y0) * h };
    };
    const glassAt = (f) => toPx(T[Math.max(0, Math.min(T.length - 1, f - FROM))]);
    // the glass of what is drawn: the two frames' glasses blended as the frames are, so it glides with the film
    // instead of stepping a frame at a time
    const glassNow = () => {
        const f = el._film;
        if (!f) return glassAt(parseInt(el.dataset.frame ?? '0', 10));
        const a = glassAt(f.k0);
        if (!f.mix) return a;
        const b = glassAt(f.k1), m = f.mix;
        return { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m, w: a.w + (b.w - a.w) * m, h: a.h + (b.h - a.h) * m };
    };
    // About held on the screen: a spacer keeps its place in the page (same height, same pull-up), and its place's
    // page offset is left on it (data-flow-top) for code that measures it by offsets (the ribbon, the photos)
    let fixed = false, spacer = null, refreshing = false;
    const fix = (on) => {
        if (on === fixed) return;
        fixed = on;
        if (on) {
            const mt = getComputedStyle(next).marginTop, h = next.offsetHeight;
            if (!spacer) { spacer = document.createElement('div'); spacer.setAttribute('aria-hidden', 'true'); }
            spacer.style.cssText = `height:${h}px;margin-top:${mt};pointer-events:none;`;
            next.before(spacer);
            let y = 0;
            for (let n = spacer; n; n = n.offsetParent) y += n.offsetTop;
            next.dataset.flowTop = String(y);
            Object.assign(next.style, { position: 'fixed', top: '0px', left: '0px', right: '0px', marginTop: '0px', zIndex: '0' });
        } else {
            spacer?.remove();
            delete next.dataset.flowTop;
            for (const k of ['position', 'top', 'left', 'right', 'marginTop', 'zIndex']) next.style[k] = '';
        }
    };
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
    const grow = gsap.parseEase('power2.inOut');
    // p: where the hand-over is drawn; pr: where the stage really is (ScrollTrigger). Phones with the zoom run the
    // hand-over on the film's own eased playhead (el._P, one clock for the zoom, the mask and About: two clocks
    // drifted apart by up to a few frames), while holding and letting go of About still follows the real stage, so
    // About rejoins the page exactly where its place is
    let p = 0, pr = 0;
    const oneClock = () => PH && !!el.dataset.sequenceZoomPhone;
    // style writes only when the value changes
    const put = (node, prop, v) => { if (node.style[prop] !== v) node.style[prop] = v; };
    let lastVig = '';
    // the stage's mask: the whole stage, minus the glass at the screen's alpha (top layer subtracts the one under it)
    const MASK = { 'mask-repeat': 'no-repeat', '-webkit-mask-repeat': 'no-repeat', 'mask-composite': 'subtract, add', '-webkit-mask-composite': 'source-out, source-over' };
    let masked = false;

    const paint = () => {
        const W = CW, H = CH;
        const d = el.getBoundingClientRect().bottom - H;   // the one read, before any write (H: the sticky screen)
        const one = oneClock();
        p = one && el._P >= 0 ? el._P : pr;
        const fp = frameAt(el, total, p);                               // where the film is, continuously
        const on = smooth((fp - ON0) / (ON1 - ON0));
        const g = p > GROW ? grow(clamp01((p - GROW) / (1 - GROW))) : 0;
        const away = 1 - smooth((fp - FADE0) / (FADE1 - FADE0));
        const aw = String(away);
        fade.forEach((f) => put(f, 'opacity', aw));
        if (scene) put(scene, 'opacity', String(1 - smooth((fp - ON0) / 8)));
        if (aw !== lastVig) { lastVig = aw; sticky.style.setProperty('--vignette', aw); }
        // the glass: where the film has it, then an even zoom (never stretched) from the last frame's glass that
        // carries its centre to the viewport's and ends with it covering the viewport
        const B = glassNow();
        // (phones: the film's own zoom has filled the screen by its end, K ≈ 1; never shrunk back against the push)
        const K = one ? Math.max(1, W / B.w, H / B.h) : Math.max(W / B.w, H / B.h), k = 1 + (K - 1) * g;
        const cx = B.x + B.w / 2 + (W / 2 - B.x - B.w / 2) * g, cy = B.y + B.h / 2 + (H / 2 - B.y - B.h / 2) * g;
        const r = { w: B.w * k, h: B.h * k, x: cx - (B.w * k) / 2, y: cy - (B.h * k) / 2 };
        gsap.set(canvas, { transformOrigin: '0 0', x: r.x - B.x * k, y: r.y - B.y * k, scale: k });
        const live = on > 0 || g > 0;
        // the glass turns into a window onto the page under it gradually: the stage is masked there with an alpha
        // that follows the screen switching on, so the film crossfades into About instead of being cut out at once
        // set up ~20 frames early, invisibly (the mask fully closed, About all but transparent): the first mask and
        // About's first paint cost a frame where the screen starts to light (35 ms on a laptop, more on a phone)
        const prep = !live && fp > ON0 - 20 && fp <= ON0;
        const hole = (live || prep) && g < 1;
        if (hole !== masked) {
            masked = hole;
            const v = hole ? MASK : null;
            for (const [k, val] of Object.entries(v || MASK)) sticky.style.setProperty(k, hole ? val : '');
        }
        if (hole) {
            const a = Math.round(on * 1000) / 1000;
            const img = `linear-gradient(#000, #000), linear-gradient(rgba(0,0,0,${a}), rgba(0,0,0,${a}))`;
            const pos = `0 0, ${r.x}px ${r.y}px`, size = `100% 100%, ${r.w}px ${r.h}px`;
            put(sticky, 'webkitMaskImage', img); put(sticky, 'maskImage', img);
            put(sticky, 'webkitMaskPosition', pos); put(sticky, 'maskPosition', pos);
            put(sticky, 'webkitMaskSize', size); put(sticky, 'maskSize', size);
        } else {
            for (const k of ['webkitMaskImage', 'maskImage', 'webkitMaskPosition', 'maskPosition', 'webkitMaskSize', 'maskSize']) put(sticky, k, '');
        }
        // About in the glass: evenly scaled to the glass's width, its top at the glass's top, growing to its real
        // size; its own top is `d` below the viewport's until the stage lets go
        // the page is printed on the glass: its top on the glass's top, evenly scaled, growing with it to its real
        // size (the glass's top moves as B.y * (1 - g), so the two stay locked). Desktop: scaled to the glass's
        // width. Phones, whose glass is a wide, short band: as large as lets the heading sit whole in the glass
        const s0 = PH && TH > 0
            ? Math.min(1, B.w / W, (B.h * 0.92) / (TT + TH))
            : Math.min(1, B.w / W);
        const sc = s0 + (1 - s0) * g;
        const top = B.y * (1 - g);
        // touch: held on the screen while the stage holds (no scroll term at all); it rejoins the page at the end,
        // where its own place is exactly the top of the screen (d = 0), so the hand-back has no jump
        // (one clock: held only from shortly before it shows: pinning it is a relayout, which at the stage's first
        // pixel cost a frame as the film started; About is invisible until then, so nothing moves on screen)
        const hold = one ? AN && !refreshing && pr > 0 && pr < 1 && fp > ON0 - 40 : AN && !refreshing && p > 0 && p < 1 && g < 1;
        fix(hold);
        put(next, 'transformOrigin', '0 0');
        // one clock, past the stage's end while the playhead finishes: About is back in the page and moves with it,
        // still offset by what is left of the hand-over (its place is at the screen's top as the stage lets go: d = 0)
        const ty = hold || (one && pr >= 1) ? top : top - d;
        put(next, 'transform', g >= 1 ? '' : `translate(${r.x + (r.w - W * sc) / 2}px, ${ty}px) scale(${sc})`);
        put(next, 'opacity', live ? '1' : prep ? '0.001' : '0');
        // invisible About (waiting under the stage) must never catch the clicks meant for what is on screen (the hero's buttons)
        put(next, 'pointerEvents', live ? '' : 'none');
        put(sticky, 'pointerEvents', g >= 1 ? 'none' : '');
        put(sticky, 'opacity', g >= 1 ? '0' : '');   // opacity, never visibility: the copy stays readable (redesign rules)
    };
    // a scroll update and a new film frame often land in the same display frame: paint once, at the end of it
    let queued = false;
    const later = () => { queued = false; paint(); };
    const schedule = () => { if (!queued) { queued = true; gsap.ticker.add(later, true); } };
    // ScrollTrigger measures every trigger on the page with About back in the page's flow, then it is held again
    const onInit = () => { refreshing = true; fix(false); };
    const onDone = () => { refreshing = false; measure(); paint(); };
    ScrollTrigger.addEventListener('refreshInit', onInit);
    ScrollTrigger.addEventListener('refresh', onDone);
    const st = ScrollTrigger.create({
        // ends as the sticky screen lets go (its height, 100lvh, can exceed innerHeight on a phone), where About's
        // own place is exactly the top of the screen
        trigger: el, start: 'top top', end: () => `bottom top+=${sticky.offsetHeight || window.innerHeight}`, scrub: 0.4,
        onRefresh: (self) => { measure(); pr = self.progress; paint(); },
        onUpdate: (self) => { pr = self.progress; schedule(); },
    });
    el._onFilmDraw = schedule;
    // the canvas and About change size without a ScrollTrigger refresh too (a phone's address bar): measured again
    const ro = new ResizeObserver(() => { if (spacer && fixed) spacer.style.height = `${next.offsetHeight}px`; if (!refreshing) { measure(); schedule(); } });
    ro.observe(canvas); ro.observe(next);
    paint();
    return () => {
        st.kill(); gsap.ticker.remove(later); ro.disconnect(); el._onFilmDraw = null; fix(false);
        ScrollTrigger.removeEventListener('refreshInit', onInit); ScrollTrigger.removeEventListener('refresh', onDone);
        el.classList.remove('is-entering');
        gsap.set(canvas, { clearProps: 'all' });
        fade.forEach((f) => { f.style.opacity = ''; });
        if (scene) scene.style.opacity = '';
        sticky.style.removeProperty('--vignette');
        sticky.style.pointerEvents = sticky.style.opacity = '';
        for (const k of [...Object.keys(MASK), '-webkit-mask-image', 'mask-image', '-webkit-mask-position', 'mask-position', '-webkit-mask-size', 'mask-size']) sticky.style.removeProperty(k);
        next.style.transform = next.style.opacity = next.style.transformOrigin = next.style.pointerEvents = '';
    };
}
