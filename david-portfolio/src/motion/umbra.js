// The eclipse redesign (tpl:umbra, Uberdesigner's free template, adapted: docs/site-plan.md "Umbra redesign").
// The site opens and closes on one eclipse, in the site's own red:
//   heroLamp  home hero (and /about/): a red lamp behind David, its beams streaming out round his silhouette through
//             drifting haze; the pointer moves it, scrolling dims it
//   closing   every page's footer: as the footer arrives, the moon slides across the sun to totality (the call line
//             sits under the black disk); Baily's beads and the diamond ring flash just before
//   tunnel    home services: the six service pictures are born at the centre and fly out toward you round the
//             section's title while it holds
//   statement home About: the paragraph lights word by word as it scrolls up
// Every piece is decoration (aria-hidden, no words, no <img>: docs/redesign-rules.md). The shaders run on fine-pointer
// screens that aren't low tier; phones, reduced motion and no-WebGL2 get a still CSS eclipse. One ticker (GSAP's).
import { gsap, ScrollTrigger, splitWords } from './engine.js';
import { reduced, lowTier, finePointer } from './tokens.js';

const glOK = () => finePointer() && !lowTier() && !reduced();

// ---- a full-screen triangle with one fragment shader (from the template's gl.ts)
const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

function createQuad(canvas, frag, uniforms) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
        return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    uniforms.forEach((n) => { u[n] = gl.getUniformLocation(prog, n); });
    return {
        resize(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
        draw(vals) {
            for (const k in vals) {
                const v = vals[k], l = u[k];
                if (l == null) continue;
                if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]); else gl.uniform2f(l, v[0], v[1]);
            }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose() { gl.deleteProgram(prog); gl.deleteBuffer(buf); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
    };
}

// keeps a canvas at a pixel budget and lowers it when frames get slow
function adaptiveScale({ base = 0.7, min = 0.35, max = 0.9, budget = 9e5 }) {
    let scale = base, ema = 16;
    return {
        size(w, h, dpr) {
            const fit = Math.sqrt(budget / Math.max(1, w * dpr * h * dpr));
            const s = Math.min(max, fit, scale) * dpr;
            return [Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s))];
        },
        tick(dt) {
            ema += (dt - ema) * 0.05;
            if (ema > 26 && scale > min) { scale = Math.max(min, scale - 0.1); ema = 18; return true; }
            if (ema < 13 && scale < max) { scale = Math.min(max, scale + 0.05); ema = 16; return true; }
            return false;
        },
    };
}

// ---- the eclipse (the template's shader; the sun's centre, the scene's gain and the red are this site's)
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uMoon, uMouse, uC;
uniform float uTime, uFrac, uR, uGain;
out vec4 o;

float h11(float n) { return fract(sin(n) * 43758.5453); }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h11(i), h11(i + 1.0), f); }
float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.02 + 7.1; a *= 0.5; } return s; }

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 p = (uv - uC) / uR;
  float d = length(p);
  float a = atan(p.y, p.x);

  vec2 mp = p - uMoon;
  float ma = atan(mp.y, mp.x);
  float mr = 1.028 + (n1(ma * 9.0) - 0.5) * 0.012 + (n1(ma * 41.0) - 0.5) * 0.006;
  float inMoon = smoothstep(mr + 0.004, mr - 0.004, length(mp));

  float mu = sqrt(max(0.0, 1.0 - d * d));
  float gran = 0.85 + 0.3 * fbm(p * 18.0 + uTime * 0.05);
  vec3 photo = mix(vec3(1.0, 0.3, 0.24), vec3(1.0, 0.9, 0.86), pow(mu, 0.6)) * (0.35 + 0.65 * pow(mu, 0.5)) * gran;
  float disk = smoothstep(1.0, 0.996, d);

  float rim = max(0.0, d - 1.0);
  float chromo = exp(-rim * 70.0) * step(0.999, d);
  float prom = smoothstep(0.62, 0.85, fbm(vec2(a * 6.0, rim * 18.0 - uTime * 0.08))) * exp(-rim * 14.0) * step(1.0, d);

  float rays = fbm(vec2(a * 5.0, 0.6) + vec2(0.0, uTime * 0.02));
  float fine = fbm(vec2(a * 22.0, log(max(d, 1.0)) * 1.5 - uTime * 0.03));
  float eq = 0.55 + 0.45 * abs(cos(a));
  float corona = pow(max(d, 1.0), -3.2) * (0.35 + 1.3 * rays * rays) * (0.7 + 0.6 * fine) * eq * step(1.0, d);
  corona += pow(max(d, 1.0), -7.0) * 0.8 * step(1.0, d);

  vec3 sun = photo * disk * 9.0;
  vec3 halo = vec3(0.95, 0.16, 0.12) * chromo * 2.2 + vec3(0.95, 0.12, 0.08) * prom * 1.4;
  vec3 cor = mix(vec3(0.95, 0.32, 0.28), vec3(1.0, 0.84, 0.8), smoothstep(1.6, 1.0, d)) * corona * 1.1;
  vec3 scene = (sun + halo + cor) * (1.0 - inMoon);

  vec2 dir = length(uMoon) > 0.0001 ? -normalize(uMoon) : vec2(1.0, 0.0);
  vec2 bead = dir;
  float near = smoothstep(0.08, 0.0, uFrac) * step(0.0001, uFrac);
  float bd = length(p - bead);
  float spike = exp(-abs((p - bead).x) * 90.0) * exp(-abs((p - bead).y) * 3.0) + exp(-abs((p - bead).y) * 90.0) * exp(-abs((p - bead).x) * 3.0);
  scene += vec3(1.0, 0.9, 0.86) * near * (exp(-bd * 28.0) * 6.0 + exp(-bd * 5.0) * 0.8 + spike * 0.6);

  float glare = uFrac * (exp(-max(0.0, d - 0.8) * 2.2) * 1.4 + exp(-d * 0.7) * 0.35);
  scene += vec3(0.95, 0.3, 0.24) * glare;

  float md = length(uv - uMouse);
  scene += vec3(0.95, 0.26, 0.2) * exp(-md * md * 40.0) * 0.06 * (0.2 + (1.0 - uFrac));

  float expo = 1.0 / (0.12 + uFrac * 2.6);
  vec3 col = 1.0 - exp(-scene * expo * 0.35 * uGain);
  col += (h21(gl_FragCoord.xy + fract(uTime) * 77.0) - 0.5) * 0.014;
  o = vec4(max(col, 0.0) + vec3(0.031, 0.016, 0.024), 1.0);
}
`;

// fraction of the sun's disk left uncovered (circles r = 1 and R at distance dd)
function visible(dd, R = 1.028) {
    if (dd >= 1 + R) return 1;
    if (dd <= R - 1) return 0;
    const a1 = Math.acos((dd * dd + 1 - R * R) / (2 * dd));
    const a2 = Math.acos((dd * dd + R * R - 1) / (2 * dd * R));
    const over = a1 + R * R * a2 - 0.5 * Math.sqrt((-dd + 1 + R) * (dd + 1 - R) * (dd - 1 + R) * (dd + 1 + R));
    return Math.max(0, 1 - over / Math.PI);
}

/**
 * Mounts an eclipse in `host` (absolutely filled). `state()` returns { k, c, r, gain } each frame: k = the moon's
 * distance from totality (0 = total, 1 = off the sun), c = the sun's centre in the host ([-0.5..0.5 · aspect, -0.5..0.5]
 * by height), r = the sun's radius by the host's height. Returns a cleanup, or null without WebGL2.
 */
function mountEclipse(host, state) {
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    const quad = createQuad(canvas, FRAG, ['uRes', 'uMoon', 'uMouse', 'uC', 'uTime', 'uFrac', 'uR', 'uGain']);
    if (!quad) { canvas.remove(); return null; }
    const sc = adaptiveScale({});
    let W = 0, H = 0;
    const resize = () => { W = host.clientWidth; H = host.clientHeight; const [w, h] = sc.size(W, H, Math.min(2, window.devicePixelRatio || 1)); quad.resize(w, h); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(host);
    const m = { x: 9, y: 9 };
    const move = (e) => { const b = host.getBoundingClientRect(); m.x = (e.clientX - b.left - b.width / 2) / b.height; m.y = (b.height / 2 - (e.clientY - b.top)) / b.height; };
    window.addEventListener('pointermove', move, { passive: true });
    let last = performance.now(), time = 0, k = state().k;
    const tick = () => {
        const now = performance.now();
        const b = host.getBoundingClientRect();
        if (b.bottom < 0 || b.top > window.innerHeight) { last = now; return; }
        const dt = Math.min(100, now - last); last = now;
        if (sc.tick(dt)) resize();
        time += dt / 1000;
        const s = state();
        k += (s.k - k) * 0.12;
        const mx = k * 2.35, my = k * 0.45;
        quad.draw({ uRes: [canvas.width, canvas.height], uMoon: [mx, my], uMouse: [m.x, m.y], uC: s.c, uTime: time, uFrac: visible(Math.hypot(mx, my)), uR: s.r, uGain: s.gain ?? 1 });
        host.classList.add('is-lit');
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); ro.disconnect(); window.removeEventListener('pointermove', move); quad.dispose(); canvas.remove(); };
}

const sky = (cls) => {
    const el = document.createElement('div');
    el.className = `sky ${cls} sky--still`;
    el.setAttribute('aria-hidden', 'true');
    return el;
};

/** Every page's footer: the moon slides over the sun as the footer arrives, total once its top reaches the top. */
export function closing(sel = '.contact') {
    const foot = document.querySelector(sel);
    if (!foot || foot.querySelector('.sky')) return;
    const host = sky('sky--closing');
    foot.prepend(host);
    foot.classList.add('has-sky');
    let p = 1;
    const st = ScrollTrigger.create({ trigger: foot, start: 'top bottom', end: 'top 5%', onUpdate: (s) => { p = s.progress; } });
    if (!glOK()) return;
    const stop = mountEclipse(host, () => {
        const aspect = host.clientWidth / Math.max(1, host.clientHeight);
        return { k: Math.max(0, 1 - p / 0.85), c: [0, 0.12], r: aspect < 0.8 ? 0.13 : 0.15, gain: 1 };
    });
    if (stop) host.classList.remove('sky--still'); else st.kill();
}

/**
 * A hero's sky: totality behind its subject (David's head on the home page, the glass screens or the picture on a
 * content page); scrolling the hero away slides the moon off and the red light floods in. `into` takes the sky,
 * `target` is the subject, `ty` how far down the subject the sun sits.
 */
export function heroSky({ hero = '.hero', into = '.hero__bg', target = '.hero__portrait', tx = 0.5, ty = 0.47, r = 0.155, gain = 0.85 } = {}) {
    const scope = document.querySelector(hero);
    const bg = scope && (scope.matches(into) ? scope : scope.querySelector(into));
    if (!bg || bg.querySelector(':scope > .sky') || !glOK()) return;
    const host = sky('sky--hero');
    bg.prepend(host);
    let p = 0;
    ScrollTrigger.create({ trigger: scope, start: 'top top', end: 'bottom top', onUpdate: (s) => { p = s.progress; } });
    const centre = () => {
        const pic = scope.querySelector(target);
        const hb = host.getBoundingClientRect();
        if (!pic) return [0, 0.1];
        const b = pic.getBoundingClientRect();
        const x = b.left + b.width * tx, y = b.top + b.height * ty;
        return [(x - hb.left - hb.width / 2) / hb.height, (hb.top + hb.height / 2 - y) / hb.height];
    };
    let c = centre(), n = 0;
    const stop = mountEclipse(host, () => {
        if (++n % 30 === 0) c = centre();
        return { k: Math.min(1, p * 1.6), c, r, gain };
    });
    if (stop) host.classList.remove('sky--still'); else host.remove();
}

/** A content page's hero: on /about/, the lamp behind David's portrait (pages with glass screens keep their own light). */
export function pageSky() {
    if (document.querySelector('.hero-frame .hero__media--portrait')) heroLamp({ hero: '.hero-frame', into: '.hero-frame', img: '.hero__media--portrait .hero__portrait', ty: 0.36 });
}

// tiny seeded random, so the tunnel's frames sit in the same places every visit
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

/**
 * Home services: the section's head holds while the service pictures are born at the centre, out of nothing, and fly
 * out toward you, growing, then dissolve before any edge; the same set passes a second time on the opposite side.
 */
export function tunnel(sel = '.services__head', pics = []) {
    const head = document.querySelector(sel);
    if (!head || !pics.length || reduced() || head.querySelector('.tun')) return;
    const phone = window.innerWidth < 760;
    const stage = document.createElement('div');
    stage.className = 'tun';
    stage.setAttribute('aria-hidden', 'true');
    const r = rng(29);
    const base = pics.length, list = [...pics, ...pics], n = list.length;
    const angles = pics.map((_, i) => (i / base) * Math.PI * 2 * 2.618 + r() * 0.9);
    const items = list.map((src, i) => {
        const el = document.createElement('i');
        el.className = 'tun__ph';
        el.dataset.src = src;
        el.style.width = `${(phone ? 36 : 17) + r() * (phone ? 14 : 10)}vw`;
        el.style.aspectRatio = r() > 0.5 ? '4 / 5' : '3 / 2';
        stage.appendChild(el);
        return {
            el,
            th: angles[i % base] + (i >= base ? Math.PI + (r() - 0.5) * 0.6 : 0),
            rad: (phone ? 0.8 : 0.68) + r() * 0.5,
            t0: (i / n) * 0.78 + r() * 0.04,
            rot: (r() - 0.5) * 10,
        };
    });
    head.prepend(stage);
    head.classList.add('has-tun');
    // the pictures load only once the section is about a screen away (the first load never carries them)
    const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        items.forEach(({ el }) => { el.style.backgroundImage = `url(${el.dataset.src})`; });
    }, { rootMargin: '100% 0px' });
    io.observe(head);
    const draw = (p) => {
        const vw = window.innerWidth, vh = window.innerHeight;
        head.style.setProperty('--k', Math.min(1, p / 0.1).toFixed(3));
        for (const it of items) {
            const q = (p - it.t0) / 0.32;
            if (q <= 0 || q >= 1) { it.el.style.opacity = '0'; continue; }
            const z = -3200 + q * 4000;
            const x = Math.cos(it.th) * it.rad * vw * 0.5, y = Math.sin(it.th) * it.rad * vh * 0.5;
            const fade = Math.min(1, q / 0.25);
            it.el.style.opacity = (fade * fade * (1 - Math.min(1, Math.max(0, (q - 0.78) / 0.2)))).toFixed(3);
            it.el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotate(${it.rot}deg)`;
            it.el.style.zIndex = String(Math.round(q * 100));
        }
    };
    draw(0);
    ScrollTrigger.create({ trigger: head, start: 'top top', end: `+=${phone ? 160 : 260}%`, pin: true, scrub: true, onUpdate: (s) => draw(s.progress) });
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

// ---- the hero's lamp (inspired: the site's red darkroom lamp × the template's light-and-haze shaders): a red light
// stands behind David; its beams stream out round his head and shoulders through drifting haze, cut by his own
// silhouette (the cut-out photo's alpha), and dust turns in them. The pointer moves the lamp a little; scrolling the
// hero away dims it and lengthens the beams.
const RAYS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes, uLight;
uniform vec4 uRect;      // the photo's drawn box in canvas pixels (x, y from the bottom-left, w, h)
uniform float uTime, uR, uFade;
out vec4 o;

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 3.7; a *= 0.5; } return s; }

float occ(vec2 px) {
  vec2 t = (px - uRect.xy) / uRect.zw;
  if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) return 0.0;
  return texture(uTex, vec2(t.x, 1.0 - t.y)).a;
}
// what the lamp sends out at a point: its hot core, and the haze it lights, unless David stands in the way
float emit(vec2 px) {
  vec2 d = (px - uLight) / uRes.y;
  float r = length(d);
  float core = exp(-r * r / (uR * uR));
  float haze = fbm(px / uRes.y * 3.0 + vec2(uTime * 0.03, -uTime * 0.05)) * exp(-r * 2.2);
  return (core * 1.7 + haze * 0.4) * (1.0 - occ(px));
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 step = (px - uLight) / 56.0 * 0.92;
  vec2 p = px;
  float w = 1.0, sum = 0.0;
  float jitter = h21(px + fract(uTime) * 31.0);
  p -= step * jitter;
  for (int i = 0; i < 56; i++) { sum += emit(p) * w; w *= 0.965; p -= step; }
  sum /= 18.0;
  // beams streak with slow-moving bands, like a lamp through moving smoke
  vec2 d = px - uLight;
  float ang = atan(d.y, d.x);
  float bands = 0.65 + 0.35 * fbm(vec2(ang * 7.0, uTime * 0.12));
  // dust turning in the light
  vec2 g = px / uRes.y * 60.0 + vec2(0.0, uTime * 0.6);
  float mote = smoothstep(0.985, 1.0, h21(floor(g))) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * exp(-length(d) / uRes.y * 2.5);
  float l = sum * bands * uFade;
  vec3 col = vec3(0.95, 0.16, 0.12) * l + vec3(1.0, 0.62, 0.45) * pow(l, 2.2) * 0.6 + vec3(1.0, 0.7, 0.6) * mote * 0.5 * uFade;
  col = 1.0 - exp(-col * 0.8);
  col += (h21(px + fract(uTime) * 77.0) - 0.5) * 0.012;
  o = vec4(max(col, 0.0), 1.0);
}
`;

/**
 * Home hero (and /about/'s): the lamp behind David. `img` is the cut-out photo shown over the canvas; its alpha cuts the
 * beams. Desktop GL only; without it the hero keeps its own red light.
 */
export function heroLamp({ hero = '.hero', into = '.hero__bg', img = '.hero__portrait-pic, img.hero__portrait', ty = 0.3 } = {}) {
    const scope = document.querySelector(hero);
    const bg = scope && (scope.matches(into) ? scope : scope.querySelector(into));
    const pic = scope?.querySelector(img);
    if (!bg || !pic || bg.querySelector(':scope > .sky') || !glOK()) return;
    const host = sky('sky--hero');
    bg.prepend(host);
    const canvas = document.createElement('canvas');
    host.appendChild(canvas);
    const quad = createQuad(canvas, RAYS, ['uRes', 'uLight', 'uRect', 'uTime', 'uR', 'uFade']);
    if (!quad) { host.remove(); return; }
    host.classList.remove('sky--still');
    const glc = canvas.getContext('webgl2');
    const tex = glc.createTexture();
    const src = new Image();
    src.decoding = 'async';
    src.src = pic.currentSrc || pic.src;
    let ready = false;
    src.onload = () => {
        glc.bindTexture(glc.TEXTURE_2D, tex);
        glc.pixelStorei(glc.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        glc.texImage2D(glc.TEXTURE_2D, 0, glc.RGBA, glc.RGBA, glc.UNSIGNED_BYTE, src);
        glc.texParameteri(glc.TEXTURE_2D, glc.TEXTURE_MIN_FILTER, glc.LINEAR);
        glc.texParameteri(glc.TEXTURE_2D, glc.TEXTURE_WRAP_S, glc.CLAMP_TO_EDGE);
        glc.texParameteri(glc.TEXTURE_2D, glc.TEXTURE_WRAP_T, glc.CLAMP_TO_EDGE);
        ready = true;
    };
    const sc = adaptiveScale({ base: 0.6, min: 0.3, max: 0.75, budget: 6e5 });
    let ratio = 1;
    const resize = () => { const [w, h] = sc.size(host.clientWidth, host.clientHeight, Math.min(2, window.devicePixelRatio || 1)); quad.resize(w, h); ratio = w / Math.max(1, host.clientWidth); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(host);
    let p = 0;
    ScrollTrigger.create({ trigger: scope, start: 'top top', end: 'bottom top', onUpdate: (s) => { p = s.progress; } });
    const m = { x: 0, y: 0, tx: 0, ty: 0 };
    const move = (e) => { m.tx = (e.clientX / window.innerWidth - 0.5); m.ty = (e.clientY / window.innerHeight - 0.5); };
    window.addEventListener('pointermove', move, { passive: true });
    // the photo's drawn box (object-fit: cover, anchored at the bottom) in canvas pixels, from the bottom-left
    const rect = () => {
        const hb = host.getBoundingClientRect(), b = pic.getBoundingClientRect();
        const iw = pic.naturalWidth || 1049, ih = pic.naturalHeight || 1399;
        const fit = getComputedStyle(pic).objectFit;
        let w = b.width, h = b.height, x = b.left, y = b.top;
        if (fit === 'cover' || fit === 'contain') {
            const s = (fit === 'cover' ? Math.max : Math.min)(b.width / iw, b.height / ih);
            w = iw * s; h = ih * s; x = b.left + (b.width - w) / 2; y = b.bottom - h;
        }
        return { x: (x - hb.left) * ratio, y: (hb.bottom - (y + h)) * ratio, w: w * ratio, h: h * ratio };
    };
    let last = performance.now(), time = 0, n = 0, r = rect();
    const tick = () => {
        const now = performance.now();
        const hb = host.getBoundingClientRect();
        if (!ready || hb.bottom < 0 || hb.top > window.innerHeight) { last = now; return; }
        const dt = Math.min(100, now - last); last = now;
        if (sc.tick(dt)) resize();
        if (++n % 20 === 0) r = rect();
        time += dt / 1000;
        m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05;
        const lx = r.x + r.w * (0.5 + m.x * 0.18), ly = r.y + r.h * (1 - ty) - m.y * r.h * 0.12;
        glc.activeTexture(glc.TEXTURE0); glc.bindTexture(glc.TEXTURE_2D, tex);
        quad.draw({ uRes: [canvas.width, canvas.height], uLight: [lx, ly], uRect: [r.x, r.y, r.w, r.h], uTime: time, uR: 0.13, uFade: 1 - p * 0.85 });
        host.classList.add('is-lit');
    };
    gsap.ticker.add(tick);
}
