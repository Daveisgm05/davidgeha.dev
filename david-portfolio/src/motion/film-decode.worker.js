// The frame film's decoder (media.js → sequence), off the page's main thread: a frame's compressed file becomes a
// drawable bitmap here, with the render's dither laid back over it (lossy frames turn a dark gradient into faint
// steps), and the bitmap is handed to the page without a copy. Some browsers decode on the main thread when the page
// asks, which costs a scroll frame each time the film moves on; here it never touches the scroll.
let noise, bake;
const grain = (dither) => {
    if (noise) return noise;
    noise = new OffscreenCanvas(256, 256);
    const g = noise.getContext('2d'), px = g.createImageData(256, 256);
    for (let p = 0; p < px.data.length; p += 4) {
        px.data[p] = px.data[p + 1] = px.data[p + 2] = 128 - dither + Math.floor(Math.random() * (2 * dither + 1));
        px.data[p + 3] = 255;
    }
    g.putImageData(px, 0, 0);
    return noise;
};

self.onmessage = async ({ data: { id, blob, dither, raw } }) => {
    try {
        let bmp = await createImageBitmap(blob);
        // raw: a still for the phone's zoom, drawn as it is (no dither)
        if (!raw && typeof OffscreenCanvas !== 'undefined') {
            bake = bake || new OffscreenCanvas(bmp.width, bmp.height);
            if (bake.width !== bmp.width || bake.height !== bmp.height) { bake.width = bmp.width; bake.height = bmp.height; }
            const b = bake.getContext('2d');
            b.globalCompositeOperation = 'source-over';
            b.drawImage(bmp, 0, 0);
            b.globalCompositeOperation = 'soft-light';
            b.fillStyle = b.createPattern(grain(dither), 'repeat');
            b.fillRect(0, 0, bmp.width, bmp.height);
            b.globalCompositeOperation = 'source-over';
            bmp.close();
            bmp = bake.transferToImageBitmap();
        }
        self.postMessage({ id, bmp }, [bmp]);
    } catch {
        self.postMessage({ id, error: true });
    }
};
