// Builds the frame film's light pass: every frame of a set, scaled down and packed into ONE file, so the whole film
// arrives in a single request (a second or two on an ordinary connection) and the scroll never waits on 121 separate
// downloads. The player (src/motion/media.js → sequence) draws from it until each sharp frame arrives.
//
//   node scripts/film-pack.mjs                       # public/film/laptop-v4: xl → light.pack, m → light-m.pack
//   node scripts/film-pack.mjs <film dir> <src set> <out name> <width> <height> [quality]
//
// Pack format: uint32 LE count, then count × uint32 LE frame numbers (0-based, in file order), then count ×
// uint32 LE byte lengths, then the WebP files back to back. File order is coarse to fine (every 4th frame of the
// film, then every 2nd, then the rest), so on a slow connection the whole film is covered after a quarter of the
// bytes and the player crossfades across the small gaps until they fill in.
// Needs cwebp (brew install webp). Runs two encodes at a time.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function pack(dir, set, out, w, h, q = 60) {
    const src = path.join(dir, set);
    const files = fs.readdirSync(src).filter((f) => f.endsWith('.webp')).sort();
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-pack-'));
    const bufs = new Array(files.length);
    let next = 0;
    const worker = async () => {
        while (next < files.length) {
            const i = next++;
            const o = path.join(tmp, files[i]);
            await run('cwebp', ['-quiet', '-q', String(q), '-m', '6', '-resize', String(w), String(h), path.join(src, files[i]), '-o', o]);
            bufs[i] = fs.readFileSync(o);
        }
    };
    await Promise.all([worker(), worker()]);
    const n = bufs.length;
    const order = [...bufs.keys()].sort((a, b) => ((a % 4 ? (a % 2 ? 2 : 1) : 0) - (b % 4 ? (b % 2 ? 2 : 1) : 0)) || a - b);
    const head = Buffer.alloc(4 * (2 * n + 1));
    head.writeUInt32LE(n, 0);
    order.forEach((f, i) => { head.writeUInt32LE(f, 4 * (i + 1)); head.writeUInt32LE(bufs[f].length, 4 * (n + i + 1)); });
    const file = path.join(dir, out);
    fs.writeFileSync(file, Buffer.concat([head, ...order.map((f) => bufs[f])]));
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(`${path.relative(root, file)}: ${bufs.length} frames, ${w}×${h} q${q}, ${Math.round(fs.statSync(file).size / 1024)} KB`);
}

const [dir, set, out, w, h, q] = process.argv.slice(2);
if (dir) await pack(path.resolve(dir), set, out, Number(w), Number(h), q ? Number(q) : undefined);
else {
    const film = path.join(root, 'public/film/laptop-v4');
    await pack(film, 'xl', 'light.pack', 1280, 720);
    await pack(film, 'm', 'light-m.pack', 720, 1280);
}
