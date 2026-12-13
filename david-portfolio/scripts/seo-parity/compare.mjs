// Compares two page snapshots field by field. Anything a crawler or the SEO engine reads that differs is a
// failure; things that only might matter (decorative pictures) are warnings.

const json = (v) => JSON.stringify(v);

function listDiff(a = [], b = []) {
    const count = (list) => list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
    const ca = count(a), cb = count(b);
    const removed = [], added = [];
    for (const [k, n] of ca) for (let i = 0; i < n - (cb.get(k) || 0); i++) removed.push(k);
    for (const [k, n] of cb) for (let i = 0; i < n - (ca.get(k) || 0); i++) added.push(k);
    return { removed, added };
}

// First place two word streams part ways, with a little context on each side.
export function wordDiff(a = [], b = []) {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (i === a.length && i === b.length) return null;
    let ea = a.length - 1, eb = b.length - 1;
    while (ea >= i && eb >= i && a[ea] === b[eb]) { ea--; eb--; }
    const ctx = (list, s, e) => `${s > 6 ? '… ' : ''}${list.slice(Math.max(0, s - 6), s).join(' ')} [[ ${list.slice(s, e + 1).join(' ')} ]] ${list.slice(e + 1, e + 7).join(' ')}${e + 7 < list.length ? ' …' : ''}`.trim();
    return { at: i, before: ctx(a, i, ea), after: ctx(b, i, eb), beforeCount: a.length, afterCount: b.length };
}

function jsonPathDiff(a, b, path = '$', out = []) {
    if (out.length > 20) return out;
    if (json(a) === json(b)) return out;
    if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) {
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) jsonPathDiff(a[k], b[k], `${path}${Array.isArray(a) ? `[${k}]` : `.${k}`}`, out);
        return out;
    }
    out.push(`${path}: ${json(a)?.slice(0, 160)} → ${json(b)?.slice(0, 160)}`);
    return out;
}

const short = (v) => (typeof v === 'string' ? v : json(v)).slice(0, 300);

export function comparePage(before, after) {
    const fail = [], warn = [];
    if (!before) return { fail: ['page is new (not in the before set)'], warn };
    if (!after) return { fail: ['page is missing after the change'], warn };
    for (const k of ['status', 'location', 'xRobotsTag', 'lang', 'title', 'titleCount', 'h1Count']) {
        if (json(before[k]) !== json(after[k])) fail.push(`${k}: ${short(before[k] ?? '(none)')} → ${short(after[k] ?? '(none)')}`);
    }
    for (const k of new Set([...Object.keys(before.meta || {}), ...Object.keys(after.meta || {})])) {
        if (json(before.meta[k]) !== json(after.meta?.[k])) fail.push(`meta ${k}: ${short(before.meta[k] ?? '(none)')} → ${short(after.meta?.[k] ?? '(none)')}`);
    }
    const ld = jsonPathDiff(before.jsonld, after.jsonld);
    if (ld.length) fail.push(`structured data (JSON-LD) changed:\n      ${ld.join('\n      ')}`);
    if ((after.jsonldErrors || []).length) fail.push(`structured data does not parse: ${after.jsonldErrors.join('; ')}`);
    const lists = { links: 'head link', headings: 'heading', anchors: 'link', images: 'image (src | alt)', nosnippet: 'data-nosnippet block', tracking: 'lead/analytics tracking' };
    for (const [k, label] of Object.entries(lists)) {
        if (k === 'headings') {
            if (json(before.headings) !== json(after.headings)) {
                const d = listDiff(before.headings, after.headings);
                fail.push(d.removed.length || d.added.length
                    ? `headings changed: ${[...d.removed.map((x) => `- ${x}`), ...d.added.map((x) => `+ ${x}`)].join(' ; ')}`
                    : 'heading order changed');
            }
            continue;
        }
        const d = listDiff(before[k], after[k]);
        for (const x of d.removed) fail.push(`${label} removed: ${x}`);
        for (const x of d.added) fail.push(`${label} added: ${x}`);
    }
    const newIssues = listDiff(before.imgIssues, after.imgIssues).added;
    for (const x of newIssues) fail.push(`image problem introduced: ${x}`);
    for (const [k, label] of [['words', 'page copy'], ['noscriptWords', '<noscript> copy'], ['visibleWords', 'copy a visitor can see']]) {
        if (before[k] === undefined && after[k] === undefined) continue;
        const d = wordDiff(before[k], after[k]);
        if (d) fail.push(`${label} differs at word ${d.at} (${d.beforeCount} → ${d.afterCount} words):\n      before: ${d.before}\n      after:  ${d.after}`);
    }
    const dec = listDiff(before.decorative, after.decorative);
    if (dec.removed.length || dec.added.length) warn.push(`decorative pictures (alt="") changed: ${[...dec.removed.map((x) => `- ${x}`), ...dec.added.map((x) => `+ ${x}`)].join(' ; ')}`);
    return { fail, warn };
}

export function compareFiles(before = {}, after = {}) {
    const fail = [];
    for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
        if (before[k] !== after[k]) fail.push(`${k}: ${before[k] ? 'changed' : 'added'}${after[k] ? '' : ' → missing'}`);
    }
    return fail;
}

// Mobile speed: the change may not make a key page slower. Medians of several Lighthouse runs.
export const SPEED_LIMITS = { scoreDrop: 3, lcpRatio: 1.1, lcpSlackMs: 100, clsRise: 0.02, tbtRatio: 1.25, tbtSlackMs: 50, bytesRatio: 1.15 };
export function compareSpeed(before, after, L = SPEED_LIMITS) {
    const fail = [];
    if (after.score < before.score - L.scoreDrop) fail.push(`performance score ${before.score} → ${after.score}`);
    if (after.lcp > before.lcp * L.lcpRatio + L.lcpSlackMs) fail.push(`largest paint ${before.lcp} ms → ${after.lcp} ms`);
    if (after.cls > before.cls + L.clsRise) fail.push(`layout shift ${before.cls} → ${after.cls}`);
    if (after.tbt > before.tbt * L.tbtRatio + L.tbtSlackMs) fail.push(`blocking time ${before.tbt} ms → ${after.tbt} ms`);
    if (after.bytes > before.bytes * L.bytesRatio) fail.push(`page weight ${Math.round(before.bytes / 1024)} KB → ${Math.round(after.bytes / 1024)} KB`);
    return fail;
}
