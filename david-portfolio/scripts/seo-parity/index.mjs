#!/usr/bin/env node
// SEO/GEO parity check for a UI/UX redesign: proves that what Google, AI crawlers and the SEO engine read is the same
// before and after a change. Any difference fails (exit 1). See docs/redesign-rules.md.
//
//   npm run seo:check                                   # origin/main build vs this working tree's build
//   npm run seo:check -- --rendered --speed             # also JS-rendered pages (Googlebot's view) and mobile speed
//   npm run seo:check -- --before https://davidgeha.dev --after https://<preview>   # two live sites
//   npm run seo:check -- --snapshot https://davidgeha.dev --out live.json          # save a baseline before a launch
//   npm run seo:check -- --before live.json --after https://davidgeha.dev          # the same check after launch
//
// A source is: ref:<git ref> (built in a temporary worktree), build:<dir> (a site folder built here), a dist folder,
// an http(s) URL, or a .json snapshot saved with --snapshot.
import { createHash } from 'node:crypto';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createReadStream, existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync, appendFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { extract, words } from './extract.mjs';
import { comparePage, compareFiles, compareSpeed } from './compare.mjs';

const execFileAsync = promisify(execFile);
const SITE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../..');   // david-portfolio
const REPO_DIR = resolve(SITE_DIR, '..');
const ORIGIN = 'https://davidgeha.dev';
const FILES = ['/robots.txt', '/sitemap.xml', '/llms.txt', '/favicon.svg', '/og-image.jpg', '/404.html'];
const SPEED_PAGES = ['/', '/ai-consulting-lebanon/', '/ai-solutions-lebanon/', '/blog/ai-consulting-in-lebanon-guide/'];

// ------------------------------------------------------------------ args
function args(argv) {
    const o = { before: 'ref:origin/main', after: `build:${REPO_DIR}`, rendered: false, speed: false, runs: 3, speedPages: SPEED_PAGES };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        const next = () => argv[++i];
        if (a === '--before') o.before = next();
        else if (a === '--after') o.after = next();
        else if (a === '--rendered') o.rendered = true;
        else if (a === '--speed') o.speed = true;
        else if (a === '--runs') o.runs = Number(next());
        else if (a === '--speed-pages') o.speedPages = next().split(',');
        else if (a === '--snapshot') o.snapshot = next();
        else if (a === '--out') o.out = next();
        else if (a === '--json') o.json = next();
        else if (a === '--help' || a === '-h') { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 14).join('\n')); process.exit(0); }
        else throw new Error(`unknown argument ${a}`);
    }
    return o;
}

const log = (...m) => console.error('[seo-parity]', ...m);
function sh(cmd, argv, cwd) {
    try { return execFileSync(cmd, argv, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) {
        console.error(e.stdout, e.stderr);
        throw new Error(`${cmd} ${argv.join(' ')} failed in ${cwd}`);
    }
}
const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);

// ------------------------------------------------------------------ sources
function buildRepo(repo) {
    const site = join(repo, 'david-portfolio');
    if (!existsSync(join(site, 'node_modules'))) { log(`installing in ${site}`); sh('npm', ['ci', '--no-audit', '--no-fund'], site); }
    log(`building ${site}`);
    sh('npm', ['run', 'build'], site);
    return { kind: 'dir', dir: join(site, 'dist'), vercel: readJson(join(repo, 'vercel.json')), label: repo };
}

function buildRef(ref) {
    const wt = mkdtempSync(join(tmpdir(), 'seo-parity-'));
    log(`checking out ${ref} in ${wt}`);
    sh('git', ['worktree', 'add', '--detach', wt, ref], REPO_DIR);
    process.on('exit', () => { try { execFileSync('git', ['worktree', 'remove', '--force', wt], { cwd: REPO_DIR, stdio: 'ignore' }); } catch { /* already gone */ } });
    const src = buildRepo(wt);
    src.label = ref;
    return src;
}

const readJson = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);

function openSource(spec) {
    if (spec.startsWith('ref:')) return buildRef(spec.slice(4));
    if (spec.startsWith('build:')) return buildRepo(resolve(spec.slice(6)));
    if (/^https?:\/\//.test(spec)) return { kind: 'url', base: spec.replace(/\/$/, ''), vercel: readJson(join(REPO_DIR, 'vercel.json')), label: spec };
    if (spec.endsWith('.json')) return { kind: 'snapshot', snap: readJson(spec), label: spec };
    if (existsSync(join(spec, 'index.html'))) return { kind: 'dir', dir: resolve(spec), vercel: null, label: spec };
    throw new Error(`cannot read source ${spec}`);
}

// A static server that behaves like the Vercel project: trailing slashes, folder index pages, the 404 page, gzip.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
function serve(dir) {
    const server = createServer((req, res) => {
        const url = new URL(req.url, 'http://x');
        let p = decodeURIComponent(url.pathname);
        let file = join(dir, p);
        if (!file.startsWith(dir)) { res.writeHead(400).end(); return; }
        if (existsSync(file) && statSync(file).isDirectory()) {
            if (!p.endsWith('/')) { res.writeHead(308, { Location: p + '/' + url.search }).end(); return; }
            file = join(file, 'index.html');
        } else if (!extname(p) && existsSync(join(dir, p, 'index.html'))) {
            res.writeHead(308, { Location: p + '/' }).end(); return;
        }
        let status = 200;
        if (!existsSync(file) || statSync(file).isDirectory()) { status = 404; file = join(dir, '404.html'); }
        const type = TYPES[extname(file)] || 'application/octet-stream';
        const headers = { 'Content-Type': type, 'Cache-Control': 'no-store' };
        if (/text|javascript|json|svg|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
            res.writeHead(status, { ...headers, 'Content-Encoding': 'gzip' }).end(gzipSync(readFileSync(file)));
        } else {
            res.writeHead(status, headers);
            createReadStream(file).pipe(res);
        }
    });
    return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

async function getText(src, path) {
    if (src.kind === 'dir') {
        const f = join(src.dir, path.endsWith('/') ? `${path}index.html` : path);
        return existsSync(f) ? { status: 200, body: readFileSync(f), headers: {} } : { status: 404, body: null, headers: {} };
    }
    const r = await fetch(src.base + path, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; seo-parity/1.0)' } });
    const headers = Object.fromEntries(['x-robots-tag', 'location', 'link', 'content-type', 'strict-transport-security'].map((h) => [h, r.headers.get(h)]).filter(([, v]) => v));
    return { status: r.status, body: Buffer.from(await r.arrayBuffer()), headers };
}

// ------------------------------------------------------------------ collect
const pathOf = (loc) => { try { return new URL(loc, ORIGIN).pathname; } catch { return null; } };

async function pageList(src) {
    const sm = await getText(src, '/sitemap.xml');
    const paths = new Set(['/']);
    for (const m of String(sm.body || '').matchAll(/<loc>([^<]+)<\/loc>/g)) { const p = pathOf(m[1]); if (p) paths.add(p); }
    return paths;
}

async function collect(src, paths) {
    const pages = {};
    const queue = [...paths];
    const seen = new Set(queue);
    while (queue.length) {
        const p = queue.shift();
        const r = await getText(src, p);
        if (r.status !== 200 || !r.body) { pages[p] = { status: r.status, location: r.headers.location ? pathOf(r.headers.location) : undefined }; continue; }
        const facts = extract(r.body.toString('utf8'));
        facts.status = r.status;
        if (r.headers['x-robots-tag']) facts.xRobotsTag = r.headers['x-robots-tag'];
        pages[p] = facts;
        // pages linked from this one but missing from the sitemap (e.g. /privacy/) are checked too
        for (const a of facts.anchors) {
            const href = a.split(' | ')[0];
            if (!/^\/(?!\/)[^#?]*\/$/.test(href) && href !== '/') continue;
            if (!seen.has(href)) { seen.add(href); queue.push(href); }
        }
    }
    const files = {};
    const ogImages = new Set(Object.values(pages).flatMap((f) => [].concat(f.meta?.['property:og:image'] || [], f.meta?.['name:twitter:image'] || [])).map(pathOf).filter((p) => p && !p.endsWith('/')));
    let extra = [];
    if (src.kind === 'dir') extra = readdirSync(src.dir).filter((f) => f.endsWith('.txt')).map((f) => `/${f}`);
    for (const f of new Set([...FILES, ...ogImages, ...extra])) {
        const r = await getText(src, f);
        files[f] = r.status === 200 && r.body ? sha(r.body) : `missing (${r.status})`;
    }
    if (src.kind === 'url') {
        // the real not-found page and the redirects the site promises
        const nf = await getText(src, '/seo-parity-no-such-page/');
        files['GET /seo-parity-no-such-page/'] = `status ${nf.status}`;
        for (const r of src.vercel?.redirects || []) {
            if (r.has || /[:*(]/.test(r.source)) continue;
            const g = await getText(src, r.source);
            files[`redirect ${r.source}`] = `${g.status} → ${g.headers.location ? pathOf(g.headers.location) : '(none)'}`;
        }
        const slash = await getText(src, '/about');
        files['redirect /about'] = `${slash.status} → ${slash.headers.location ? pathOf(slash.headers.location) : '(none)'}`;
        const home = await getText(src, '/');
        files['header strict-transport-security'] = home.headers['strict-transport-security'] || '(none)';
    }
    if (src.vercel) {
        const v = src.vercel;
        files['vercel.json redirects/rewrites/headers'] = sha(JSON.stringify({ r: v.redirects, w: v.rewrites, h: v.headers, t: v.trailingSlash, c: v.cleanUrls }));
    }
    return { pages, files };
}

// ------------------------------------------------------------------ browser (rendered pages, speed)
function toolPath(name, file) {
    const roots = [process.env.SEO_PARITY_TOOLS && join(process.env.SEO_PARITY_TOOLS, 'node_modules'), join(SITE_DIR, 'node_modules'),
        (() => { try { return sh('npm', ['root', '-g']).trim(); } catch { return null; } })()].filter(Boolean);
    for (const nm of roots) {
        if (!existsSync(join(nm, name))) continue;
        if (file) return join(nm, name, file);
        try { return createRequire(join(nm, 'noop.js')).resolve(name); } catch { /* next */ }
    }
    return null;
}

async function browser() {
    const p = toolPath('playwright-core') || toolPath('playwright');
    if (!p) throw new Error('--rendered needs playwright (set SEO_PARITY_TOOLS to a folder where playwright-core is installed)');
    const mod = await import(pathToFileURL(p).href);
    const chromium = mod.chromium ?? mod.default?.chromium;
    const executablePath = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
    return chromium.launch({ executablePath, args: ['--no-sandbox'] });
}

async function rendered(base, paths, br) {
    const ctx = await br.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' });
    const out = {};
    for (const p of paths) {
        const page = await ctx.newPage();
        try {
            const resp = await page.goto(base + p, { waitUntil: 'networkidle', timeout: 45000 });
            for (let y = 0; y < 40; y++) {   // walk the page so lazy sections mount
                const done = await page.evaluate(() => { window.scrollBy(0, window.innerHeight); return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2; });
                await page.waitForTimeout(120);
                if (done) break;
            }
            await page.waitForTimeout(800);
            const facts = extract(await page.content());
            // what a visitor can actually see (display:none, closed panels and hidden copy are left out)
            facts.visibleWords = words(await page.evaluate(() => document.body.innerText));
            facts.status = resp?.status();
            delete facts.tracking;   // scripts the page injects at runtime (analytics) are not page content
            out[p] = facts;
        } catch (e) {
            out[p] = { status: `render failed: ${e.message.split('\n')[0]}` };
        } finally { await page.close(); }
    }
    await ctx.close();
    return out;
}

async function lighthouse(url, runs) {
    const bin = toolPath('lighthouse', 'cli/index.js');
    const chrome = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
    if (!bin) throw new Error('--speed needs lighthouse (set SEO_PARITY_TOOLS to a folder where lighthouse is installed)');
    const results = [];
    for (let i = 0; i < runs; i++) {
        const out = join(mkdtempSync(join(tmpdir(), 'lh-')), 'r.json');
        try {   // async: the static server answering Lighthouse runs in this same process
            await execFileAsync(process.execPath, [bin, url, '--quiet', '--only-categories=performance', '--output=json', `--output-path=${out}`, '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage'], { encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, ...(chrome ? { CHROME_PATH: chrome } : {}) } });
        } catch (e) {
            throw new Error(`lighthouse failed on ${url}: ${String(e.stderr || e.stdout || e.message).slice(-1500)}`);
        }
        const r = JSON.parse(readFileSync(out, 'utf8'));
        // name the element that was the largest paint, so a slower page says what to look at
        const node = r.audits['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node;
        if (node) log(`  largest paint ${url}: ${node.selector || ''} ${String(node.snippet || '').slice(0, 120)}`);
        results.push({
            score: Math.round((r.categories.performance.score || 0) * 100),
            lcp: Math.round(r.audits['largest-contentful-paint'].numericValue),
            cls: Number(r.audits['cumulative-layout-shift'].numericValue.toFixed(3)),
            tbt: Math.round(r.audits['total-blocking-time'].numericValue),
            bytes: Math.round(r.audits['total-byte-weight'].numericValue),
        });
    }
    const med = (k) => results.map((x) => x[k]).sort((a, b) => a - b)[Math.floor(results.length / 2)];
    return { score: med('score'), lcp: med('lcp'), cls: med('cls'), tbt: med('tbt'), bytes: med('bytes') };
}

async function snapshotOf(src, paths, o) {
    if (src.kind === 'snapshot') return src.snap;
    const snap = { label: src.label, takenAt: new Date().toISOString(), ...(await collect(src, paths)) };
    if (!o.rendered && !o.speed) return snap;
    const srv = src.kind === 'dir' ? await serve(src.dir) : null;
    const base = srv ? srv.base : src.base;
    try {
        if (o.rendered) {
            const br = await browser();
            try { snap.rendered = await rendered(base, Object.keys(snap.pages).filter((p) => snap.pages[p].status === 200), br); } finally { await br.close(); }
        }
        if (o.speed) {
            snap.speed = {};
            for (const p of o.speedPages) if (snap.pages[p]?.status === 200) { log(`speed ${p}`); snap.speed[p] = await lighthouse(base + p, o.runs); }
        }
    } finally { srv?.close(); }
    return snap;
}

// ------------------------------------------------------------------ main
async function main() {
    const o = args(process.argv.slice(2));
    if (o.snapshot) {
        const src = openSource(o.snapshot);
        const snap = await snapshotOf(src, await pageList(src), o);
        writeFileSync(o.out || 'seo-parity-snapshot.json', JSON.stringify(snap));
        log(`saved ${Object.keys(snap.pages).length} pages to ${o.out || 'seo-parity-snapshot.json'}`);
        return 0;
    }
    const before = openSource(o.before);
    const after = openSource(o.after);
    const paths = new Set([
        ...(before.kind === 'snapshot' ? Object.keys(before.snap.pages) : await pageList(before)),
        ...(after.kind === 'snapshot' ? Object.keys(after.snap.pages) : await pageList(after)),
    ]);
    const A = await snapshotOf(before, paths, o);
    const B = await snapshotOf(after, paths, o);

    const report = { before: A.label, after: B.label, pages: {}, files: compareFiles(A.files, B.files), speed: {}, warnings: {} };
    for (const p of [...new Set([...Object.keys(A.pages), ...Object.keys(B.pages)])].sort()) {
        const r = comparePage(A.pages[p], B.pages[p]);
        if (o.rendered && A.rendered && B.rendered && (A.rendered[p] || B.rendered[p])) {
            const rr = comparePage(A.rendered[p], B.rendered[p]);
            r.fail.push(...rr.fail.map((f) => `[rendered] ${f}`));
            r.warn.push(...rr.warn.map((f) => `[rendered] ${f}`));
        }
        if (r.fail.length) report.pages[p] = r.fail;
        if (r.warn.length) report.warnings[p] = r.warn;
    }
    if (o.speed && A.speed && B.speed) {
        for (const p of Object.keys(A.speed)) {
            const f = B.speed[p] ? compareSpeed(A.speed[p], B.speed[p]) : ['no speed result after the change'];
            report.speed[p] = { before: A.speed[p], after: B.speed[p], fail: f };
        }
    }
    const failed = Object.keys(report.pages).length + report.files.length + Object.values(report.speed).filter((s) => s.fail.length).length;
    report.ok = failed === 0;

    const lines = [`SEO/GEO parity: ${A.label} → ${B.label}`, `${Object.keys(A.pages).length} pages, ${Object.keys(A.files).length} files${o.rendered ? ', rendered (mobile Googlebot view)' : ''}${o.speed ? ', mobile speed' : ''}`, ''];
    // speed first: the page details can run long, and a summary cut short should still show the speed
    for (const [p, s] of Object.entries(report.speed)) lines.push(`${s.fail.length ? '✗' : '✓'} speed ${p}: score ${s.before.score}→${s.after?.score}, LCP ${s.before.lcp}→${s.after?.lcp} ms, CLS ${s.before.cls}→${s.after?.cls}, TBT ${s.before.tbt}→${s.after?.tbt} ms${s.fail.length ? `  (${s.fail.join('; ')})` : ''}`);
    for (const [p, f] of Object.entries(report.pages)) lines.push(`✗ ${p}`, ...f.map((x) => `    - ${x}`));
    for (const f of report.files) lines.push(`✗ file ${f}`);
    for (const [p, w] of Object.entries(report.warnings)) lines.push(`! ${p}`, ...w.map((x) => `    - ${x}`));
    lines.push('', report.ok ? '✓ PASS: nothing that search engines, AI crawlers or the SEO engine read has changed.' : `✗ FAIL: ${failed} difference(s). Do not launch until each is fixed or deliberately approved.`);
    const text = lines.join('\n');
    console.log(text);
    if (o.json) writeFileSync(o.json, JSON.stringify(report, null, 2));
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '```\n' + text.slice(0, 60000) + '\n```\n');
    return report.ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    // exitCode, not exit(): exit() can cut a long report short before it reaches a pipe
    const done = (code) => { process.exitCode = code; setTimeout(() => process.exit(code), 15000).unref(); };
    main().then(done, (e) => { console.error(e); done(2); });
}
