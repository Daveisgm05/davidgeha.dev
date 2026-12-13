// Reads one HTML page into the facts that search engines, AI crawlers and the SEO engine rely on.
// No dependencies: a small tolerant HTML tree builder is enough for the pages this site generates.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title']);
// Tags whose words no crawler reads as page copy.
const NO_TEXT = new Set(['script', 'style', 'template', 'svg', 'canvas', 'head']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', middot: '·', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', copy: '©', times: '×', rarr: '→', larr: '←' };

export function decode(s) {
    return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
        if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
        return ENTITIES[e.toLowerCase()] ?? m;
    });
}

function parseAttrs(src) {
    const attrs = {};
    const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let m;
    while ((m = re.exec(src))) attrs[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
    return attrs;
}

export function parse(html) {
    const root = { tag: '#root', attrs: {}, children: [], parent: null };
    let cur = root;
    let i = 0;
    const text = (t) => { if (t) cur.children.push({ tag: '#text', text: t, parent: cur }); };
    while (i < html.length) {
        const lt = html.indexOf('<', i);
        if (lt < 0) { text(decode(html.slice(i))); break; }
        if (lt > i) text(decode(html.slice(i, lt)));
        if (html.startsWith('<!--', lt)) { const e = html.indexOf('-->', lt + 4); i = e < 0 ? html.length : e + 3; continue; }
        if (html[lt + 1] === '!' || html[lt + 1] === '?') { const e = html.indexOf('>', lt); i = e < 0 ? html.length : e + 1; continue; }
        const close = html[lt + 1] === '/';
        const m = /^<\/?([a-zA-Z][a-zA-Z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/.exec(html.slice(lt, lt + 20000));
        if (!m) { text('<'); i = lt + 1; continue; }
        const tag = m[1].toLowerCase();
        i = lt + m[0].length;
        if (close) {
            let n = cur;
            while (n && n.tag !== tag) n = n.parent;
            if (n && n.parent) cur = n.parent;  // a stray closing tag is ignored
            continue;
        }
        const node = { tag, attrs: parseAttrs(m[2].replace(/\/\s*$/, '')), children: [], parent: cur };
        // implicit closes the generated pages rely on
        if (tag === 'p' || tag === 'li' || tag === 'dt' || tag === 'dd') {
            const same = tag === 'dt' || tag === 'dd' ? ['dt', 'dd'] : [tag];
            if (same.includes(cur.tag)) cur = cur.parent;
        }
        cur.children.push(node);
        if (VOID.has(tag) || /\/\s*$/.test(m[2])) continue;
        if (RAW.has(tag)) {
            const end = html.toLowerCase().indexOf(`</${tag}`, i);
            const body = html.slice(i, end < 0 ? html.length : end);
            node.children.push({ tag: '#text', text: tag === 'title' || tag === 'textarea' ? decode(body) : body, parent: node });
            const gt = end < 0 ? html.length : html.indexOf('>', end);
            i = gt < 0 ? html.length : gt + 1;
            continue;
        }
        cur = node;
    }
    return root;
}

function* walk(node) {
    for (const c of node.children || []) { yield c; if (c.children) yield* walk(c); }
}
const all = (root, tag) => [...walk(root)].filter((n) => n.tag === tag);
const squash = (s) => String(s).replace(/\s+/g, ' ').trim();

// Visible-or-indexable text in DOM order. aria-hidden text is kept: Google still reads it.
export function textOf(node, { skip = NO_TEXT } = {}) {
    const out = [];
    const rec = (n) => {
        for (const c of n.children || []) {
            if (c.tag === '#text') out.push(c.text);
            else if (!skip.has(c.tag)) {
                rec(c);
                if (/^(p|div|li|h[1-6]|section|article|header|footer|main|nav|dd|dt|tr|td|th|br|figcaption|blockquote|summary|details|address|ol|ul|dl|figure)$/.test(c.tag)) out.push(' ');
            }
        }
    };
    rec(node);
    return squash(out.join(' ').replace(/\s+/g, ' '));
}

// Word stream: letters and digits only, so a restyled separator glyph or punctuation spacing is not a change of copy.
export const words = (s) => (String(s).toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || []);

function canonJson(v) {
    if (Array.isArray(v)) return v.map(canonJson);
    if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonJson(v[k])]));
    return v;
}

const KEEP_LINK_REL = /^(canonical|alternate|icon|shortcut icon|apple-touch-icon|manifest|prev|next|me|author|license)$/;
const SEO_REL = ['nofollow', 'sponsored', 'ugc', 'noreferrer'];

export function extract(html) {
    const root = parse(html);
    const htmlEl = all(root, 'html')[0];
    const head = all(root, 'head')[0] || root;
    const body = all(root, 'body')[0] || root;

    const meta = {};
    for (const m of all(head, 'meta')) {
        const key = m.attrs.name ? `name:${m.attrs.name.toLowerCase()}` : m.attrs.property ? `property:${m.attrs.property.toLowerCase()}` : m.attrs['http-equiv'] ? `http-equiv:${m.attrs['http-equiv'].toLowerCase()}` : m.attrs.charset !== undefined ? 'charset' : null;
        if (!key) continue;
        const val = key === 'charset' ? m.attrs.charset.toLowerCase() : squash(m.attrs.content ?? '');
        meta[key] = meta[key] === undefined ? val : [].concat(meta[key], val);
    }
    const links = [];
    for (const l of all(head, 'link')) {
        const rel = (l.attrs.rel || '').toLowerCase();
        if (KEEP_LINK_REL.test(rel)) links.push(`${rel} ${l.attrs.hreflang ? `[${l.attrs.hreflang}] ` : ''}${l.attrs.type ? `(${l.attrs.type}) ` : ''}${l.attrs.href || ''}`);
    }
    links.sort();

    const jsonld = [];
    const jsonldErrors = [];
    for (const s of all(root, 'script')) {
        if ((s.attrs.type || '').toLowerCase() !== 'application/ld+json') continue;
        const raw = s.children[0]?.text || '';
        try { jsonld.push(canonJson(JSON.parse(raw))); } catch (e) { jsonldErrors.push(String(e.message)); }
    }

    const headings = [...walk(body)].filter((n) => /^h[1-6]$/.test(n.tag)).map((n) => `h${n.tag[1]} ${textOf(n, { skip: new Set(['script', 'style', 'template']) })}`);

    const anchors = [];
    for (const a of all(body, 'a')) {
        if (a.attrs.href === undefined) continue;
        const rel = (a.attrs.rel || '').toLowerCase().split(/\s+/).filter((r) => SEO_REL.includes(r)).sort().join(' ');
        anchors.push(`${a.attrs.href} | ${textOf(a) || (a.attrs['aria-label'] ? `[aria-label] ${squash(a.attrs['aria-label'])}` : '')}${rel ? ` | rel=${rel}` : ''}`);
    }
    anchors.sort();

    const images = [];   // content images: src + alt (alt="" pictures are decorative and listed apart)
    const decorative = [];
    const imgIssues = [];
    for (const img of all(body, 'img')) {
        const src = img.attrs.src || '';
        if (img.attrs.alt === undefined) imgIssues.push(`no alt attribute: ${src}`);
        if (!(img.attrs.width && img.attrs.height) && img.attrs.fill === undefined) imgIssues.push(`no width/height: ${src}`);
        if (img.attrs.alt) images.push(`${src} | ${squash(img.attrs.alt)}`);
        else decorative.push(src);
    }
    images.sort(); decorative.sort(); imgIssues.sort();

    const noscript = all(body, 'noscript').map((n) => textOf(n)).join(' ');
    const nosnippet = [...walk(body)].filter((n) => n.attrs && n.attrs['data-nosnippet'] !== undefined).map((n) => textOf(n));
    const inline = all(root, 'script').filter((s) => !s.attrs.src && (s.attrs.type || '') !== 'application/ld+json').map((s) => s.children[0]?.text || '').join('\n');
    const tracking = ['generate_lead', 'gtag(', 'clarity('].filter((k) => inline.includes(k)).concat(
        all(root, 'script').filter((s) => /googletagmanager|clarity\.ms|vercel-insights|_vercel\/insights/.test(s.attrs.src || '')).map((s) => `src:${s.attrs.src}`)).sort();

    const bodyText = textOf(body);
    return {
        lang: htmlEl?.attrs.lang || '',
        title: squash(all(head, 'title').map((t) => t.children[0]?.text || '').join(' | ')),
        titleCount: all(head, 'title').length,
        meta,
        links,
        jsonld,
        jsonldErrors,
        headings,
        h1Count: headings.filter((h) => h.startsWith('h1 ')).length,
        words: words(bodyText),
        noscriptWords: words(noscript),
        anchors,
        images,
        decorative,
        imgIssues,
        nosnippet,
        tracking,
    };
}
