// The hero's moving line (after Blu Edge's HeroGL "edge", P29): one full-screen quad in raw WebGL,
// no three.js. Three strands of light flow across the room, noise-bent, coloured like the light in
// David's photo (the lamp's coral on the left, the amber of his lenses, his skin's rose fading out
// on the right; no blue). The canvas is transparent, so the SVG room behind it (heroBackdrop.js)
// shows through. The pointer bends the strands where it passes; scrolling the hero away lifts them.
//
// Cost: ~3 KB, started only after the page has loaded and the browser is idle, never on a
// software-drawn browser (no GPU), on reduced motion or on data saver. Rendered at reduced
// resolution (the strands are soft light, so it can't be seen), paused off-screen and in a hidden tab.
// Until it starts, and whenever it can't, the SVG strands in the markup show the same picture still.
import { reduced, lowTier, noGPU, finePointer } from './tokens';

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

// 2D simplex noise: the public MIT implementation by Ian McEwan / Ashima Arts (keep this note).
const FRAG = `precision mediump float;
uniform vec2 uRes;uniform float uTime;uniform vec2 uMouse;uniform float uScroll;uniform float uIn;
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}
vec3 permute(vec3 x){return mod289(((x*34.)+1.)*x);}
float snoise(vec2 v){const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);
vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);m=m*m;m=m*m;
vec3 x=2.*fract(p*C.www)-1.;vec3 h=abs(x)-.5;vec3 ox=floor(x+.5);vec3 a0=x-ox;
m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.*dot(m,g);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;float t=uTime*.06;
  // the strands' light, left to right like the photo: lamp coral, the lens amber, his skin's rose
  vec3 coral=vec3(.945,.294,.306),amber=vec3(.847,.518,.247),rose=vec3(.894,.733,.678);
  vec3 tint=mix(coral,amber,smoothstep(.2,.65,uv.x));tint=mix(tint,rose,smoothstep(.65,1.,uv.x));
  float fade=1.-.85*smoothstep(.55,1.,uv.x);
  float bend=exp(-pow((uv.x-uMouse.x)*asp*2.2,2.))*(uMouse.y-.5)*.12;
  float light=0.;
  for(int i=0;i<3;i++){float fi=float(i);
    float y=.5+fi*.055-.05+uScroll*.35+bend*(1.-fi*.3)
      +.15*snoise(vec2(uv.x*asp*.55+t*(1.+fi*.35),fi*4.7+t*.4))
      +.035*snoise(vec2(uv.x*asp*1.9-t*1.3,fi*9.1));
    float d=abs(uv.y-y);float w=i==0?1.:.38;
    light+=w*(.0022/(d+.0022)*.55+smoothstep(.0035,0.,d)*.9);}
  float a=clamp(light*fade*uIn,0.,1.);
  a+=(hash(gl_FragCoord.xy+fract(uTime))-.5)*.02*a;
  // drawn over the SVG room (transparent canvas, premultiplied)
  gl_FragColor=vec4(tint*a,a);}`;

export function mountEdge(canvas, { onReady } = {}) {
    if (!canvas || reduced() || lowTier() || noGPU()) return () => {};
    let dead = false, cleanup = () => {};

    const start = () => {
        if (dead) return;
        const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: 'low-power' });
        if (!gl) return;
        const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
        const prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const u = (n) => gl.getUniformLocation(prog, n);
        const uRes = u('uRes'), uTime = u('uTime'), uMouse = u('uMouse'), uScroll = u('uScroll'), uIn = u('uIn');

        const phone = !finePointer();
        const scale = phone ? 0.5 : Math.min(window.devicePixelRatio || 1, 1) * 0.75;
        const host = canvas.parentElement;
        const size = () => {
            const r = host.getBoundingClientRect();
            canvas.width = Math.max(1, Math.round(r.width * scale));
            canvas.height = Math.max(1, Math.round(r.height * scale));
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(uRes, canvas.width, canvas.height);
        };
        size();

        // eased pointer and scroll, so the strands follow softly
        const m = { x: 0.62, y: 0.5, tx: 0.62, ty: 0.5 };
        let scroll = 0, inAmt = 0, raf = 0, visible = true, last = 0;
        const t0 = performance.now();
        const onMove = (e) => {
            const r = host.getBoundingClientRect();
            m.tx = (e.clientX - r.left) / r.width;
            m.ty = 1 - (e.clientY - r.top) / r.height;
        };
        const frame = (now) => {
            raf = 0;
            if (dead || !visible || document.hidden) return;
            if (phone && now - last < 32) { raf = requestAnimationFrame(frame); return; } // ~30 fps on phones
            last = now;
            m.x += (m.tx - m.x) * 0.06; m.y += (m.ty - m.y) * 0.06;
            const r = host.getBoundingClientRect();
            scroll += (Math.min(1, Math.max(0, -r.top / r.height)) - scroll) * 0.12;
            inAmt = Math.min(1, inAmt + 0.02);
            gl.uniform1f(uTime, (now - t0) / 1000);
            gl.uniform2f(uMouse, m.x, m.y);
            gl.uniform1f(uScroll, scroll);
            gl.uniform1f(uIn, inAmt * inAmt * (3 - 2 * inAmt));
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            raf = requestAnimationFrame(frame);
        };
        const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });
        io.observe(host);
        const onVis = () => { if (!document.hidden) kick(); };
        const ro = new ResizeObserver(size);
        ro.observe(host);
        if (!phone) window.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('visibilitychange', onVis);
        kick();
        onReady?.();

        cleanup = () => {
            cancelAnimationFrame(raf);
            io.disconnect(); ro.disconnect();
            window.removeEventListener('pointermove', onMove);
            document.removeEventListener('visibilitychange', onVis);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        };
    };

    // after load, when the browser is idle: never in the way of the first paint or the speed test
    const idle = () => (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(start, { timeout: 2500 });
    if (document.readyState === 'complete') idle();
    else window.addEventListener('load', idle, { once: true });

    return () => { dead = true; window.removeEventListener('load', idle); cleanup(); };
}
