// The hero's 3D head (a GLB made from the red glasses picture). Kept off the critical path:
// three.js and the model load only after the page has painted, the browser is idle and the hero
// is on screen, and never with reduced motion, on low-power devices or without WebGL. Until then
// (and for crawlers) the still picture underneath is what shows. The model turns a few degrees
// toward the pointer, or drifts slowly on touch screens; it never spins.
import { reduced, lowTier, finePointer } from './tokens';

const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 1200));

export function mountModel(canvas, { src, onReady, onFail } = {}) {
    if (!canvas || !src || reduced() || lowTier()) { onFail?.(); return () => {}; }
    let dead = false;
    let stop = () => {};

    const start = async () => {
        if (dead) return;
        try {
            const [THREE, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
                import('three'),
                import('three/examples/jsm/loaders/GLTFLoader.js'),
                import('three/examples/jsm/libs/meshopt_decoder.module.js'),
            ]);
            if (dead) return;
            const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
            scene.add(new THREE.HemisphereLight(0xffffff, 0xe9e6df, 2.2));
            const key = new THREE.DirectionalLight(0xffffff, 1.6);
            key.position.set(2, 3, 4);
            scene.add(key);

            const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
            const gltf = await loader.loadAsync(src);
            if (dead) { renderer.dispose(); return; }
            const model = gltf.scene;
            // centre and frame it, whatever size it was exported at
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            model.position.sub(box.getCenter(new THREE.Vector3()));
            const pivot = new THREE.Group();
            pivot.add(model);
            scene.add(pivot);
            const fit = size.y / 2 / Math.tan((camera.fov * Math.PI) / 360);
            camera.position.set(0, 0, fit * 1.15);

            const resize = () => {
                const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
                renderer.setSize(w, h, false);
                camera.aspect = w / h;
                camera.updateProjectionMatrix();
            };
            resize();
            const ro = new ResizeObserver(resize);
            ro.observe(canvas);

            // a few degrees toward the pointer, eased; slow drift on touch
            const target = { x: 0, y: 0 };
            const onMove = (e) => { target.y = (e.clientX / window.innerWidth - 0.5) * 0.5; target.x = (e.clientY / window.innerHeight - 0.5) * 0.25; };
            const fine = finePointer();
            if (fine) window.addEventListener('pointermove', onMove, { passive: true });

            let visible = true;
            const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
            io.observe(canvas);

            let raf = 0;
            const t0 = performance.now();
            const tick = (now) => {
                raf = requestAnimationFrame(tick);
                if (!visible || document.hidden) return;
                if (!fine) { const t = (now - t0) / 1000; target.y = Math.sin(t * 0.35) * 0.18; target.x = Math.sin(t * 0.22) * 0.05; }
                pivot.rotation.y += (target.y - pivot.rotation.y) * 0.06;
                pivot.rotation.x += (target.x - pivot.rotation.x) * 0.06;
                renderer.render(scene, camera);
            };
            raf = requestAnimationFrame(tick);
            onReady?.();

            stop = () => {
                cancelAnimationFrame(raf);
                ro.disconnect();
                io.disconnect();
                window.removeEventListener('pointermove', onMove);
                scene.traverse((o) => { o.geometry?.dispose?.(); [].concat(o.material || []).forEach((m) => { Object.values(m).forEach((v) => v?.isTexture && v.dispose()); m.dispose?.(); }); });
                renderer.dispose();
            };
        } catch (e) {
            console.warn('[hero model]', e);
            onFail?.();
        }
    };

    // wait for the page to finish loading, then for an idle moment, then for the hero to be on screen
    const whenLoaded = () => idle(() => {
        const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); start(); } });
        io.observe(canvas);
        stop = () => io.disconnect();
    });
    if (document.readyState === 'complete') whenLoaded(); else window.addEventListener('load', whenLoaded, { once: true });

    return () => { dead = true; stop(); };
}
