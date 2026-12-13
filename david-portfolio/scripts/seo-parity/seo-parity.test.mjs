// node --test scripts/seo-parity
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extract, parse, textOf, words } from './extract.mjs';
import { comparePage, compareFiles, compareSpeed, wordDiff } from './compare.mjs';

const page = ({ title = 'AI Consultant in Lebanon', h2 = 'Services', alt = 'David Geha in Beirut', body = '', cls = 'hero', extraHead = '' } = {}) => `<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8"><title>${title}</title>
<meta name="description" content="AI consulting &amp; automation">
<link rel="canonical" href="https://davidgeha.dev/x/">
<link rel="stylesheet" href="/assets/a-123.css">
${extraHead}
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebPage","name":"${title}"}]}</script>
<script>document.addEventListener('click',function(){gtag('event','generate_lead')})</script>
</head><body>
<header class="${cls}"><h1>AI consulting <em>in Lebanon</em></h1><p>Fixed price.<p>Plans first.</header>
<section><h2>${h2}</h2><img src="/img/a.webp" alt="${alt}" width="10" height="10"><img src="/deco.webp" alt="" width="1" height="1">
<a href="/about/">About David</a><a href="https://wa.me/1" rel="noopener nofollow">WhatsApp</a></section>
<span aria-hidden="true">✦</span>${body}
<noscript><p>Mirror copy</p></noscript>
<script src="/assets/main-abc.js"></script>
</body></html>`;

test('extract reads head, headings, links, images and copy', () => {
    const f = extract(page());
    assert.equal(f.lang, 'en');
    assert.equal(f.title, 'AI Consultant in Lebanon');
    assert.equal(f.meta['name:description'], 'AI consulting & automation');
    assert.deepEqual(f.links, ['canonical https://davidgeha.dev/x/']);
    assert.deepEqual(f.headings, ['h1 AI consulting in Lebanon', 'h2 Services']);
    assert.equal(f.h1Count, 1);
    assert.deepEqual(f.images, ['/img/a.webp | David Geha in Beirut']);
    assert.deepEqual(f.decorative, ['/deco.webp']);
    assert.ok(f.anchors.includes('https://wa.me/1 | WhatsApp | rel=nofollow'));
    assert.ok(f.words.includes('mirror'));
    assert.deepEqual(f.noscriptWords, ['mirror', 'copy']);
    assert.deepEqual(f.tracking, ['generate_lead', 'gtag(']);
    assert.equal(f.jsonld[0]['@graph'][0].name, 'AI Consultant in Lebanon');
});

test('a pure restyle passes: classes, stylesheet and script names, symbols', () => {
    const a = extract(page());
    const b = extract(page({ cls: 'hero hero--v2' }).replace('a-123.css', 'b-999.css').replace('main-abc.js', 'main-xyz.js').replace('✦', '◆'));
    assert.deepEqual(comparePage(a, b).fail, []);
});

test('copy, heading, alt, title and structured-data changes fail', () => {
    const a = extract(page());
    const cases = {
        title: page({ title: 'AI Consultant Lebanon' }),
        heading: page({ h2: 'What I do' }),
        alt: page({ alt: 'David' }),
        copy: page({ body: '<p>Now with more words</p>' }),
        decorativeWord: page({ body: '<span aria-hidden="true">Consulting</span>' }),
        headLink: page({ extraHead: '<link rel="alternate" hreflang="ar" href="https://davidgeha.dev/ar/">' }),
        robots: page({ extraHead: '<meta name="robots" content="noindex">' }),
    };
    for (const [name, html] of Object.entries(cases)) {
        const { fail } = comparePage(a, extract(html));
        assert.ok(fail.length > 0, `${name} should fail`);
    }
    const b = extract(page().replace('"WebPage"', '"AboutPage"'));
    assert.match(comparePage(a, b).fail.join('\n'), /JSON-LD/);
});

test('heading level change and lost tracking fail', () => {
    const a = extract(page());
    assert.ok(comparePage(a, extract(page().replace('<h2>Services</h2>', '<h3>Services</h3>'))).fail.length);
    assert.match(comparePage(a, extract(page().replace("gtag('event','generate_lead')", ''))).fail.join(), /tracking/);
});

test('decorative picture swap is only a warning; a new image without size fails', () => {
    const a = extract(page());
    const r = comparePage(a, extract(page().replace('/deco.webp', '/deco2.webp')));
    assert.deepEqual(r.fail, []);
    assert.equal(r.warn.length, 1);
    const r2 = comparePage(a, extract(page({ body: '<img src="/x.webp" alt="">' })));
    assert.match(r2.fail.join(), /no width\/height/);
});

test('missing pages and files fail', () => {
    assert.deepEqual(comparePage(extract(page()), undefined).fail, ['page is missing after the change']);
    assert.deepEqual(compareFiles({ '/robots.txt': 'a' }, { '/robots.txt': 'a' }), []);
    assert.equal(compareFiles({ '/robots.txt': 'a', '/llms.txt': 'b' }, { '/robots.txt': 'c' }).length, 2);
});

test('word diff points at the first change', () => {
    assert.equal(wordDiff(['a', 'b'], ['a', 'b']), null);
    const d = wordDiff(['a', 'b', 'c'], ['a', 'x', 'c']);
    assert.equal(d.at, 1);
    assert.match(d.before, /\[\[ b \]\]/);
    assert.match(d.after, /\[\[ x \]\]/);
});

test('speed limits', () => {
    const base = { score: 90, lcp: 2000, cls: 0.01, tbt: 100, bytes: 500000 };
    assert.deepEqual(compareSpeed(base, { ...base, score: 88, lcp: 2150 }), []);
    assert.equal(compareSpeed(base, { ...base, score: 80, lcp: 2600, cls: 0.1, tbt: 400, bytes: 700000 }).length, 5);
});

test('parser copes with raw text, entities and implicit closes', () => {
    const root = parse('<div><script>if (a < b) { "</div>" }</script><p>One &amp; two<p>Three &#8217;s</div>');
    assert.equal(textOf(root), 'One & two Three ’s');
    assert.deepEqual(words('Lebanon’s AI—2026'), ['lebanon', 's', 'ai', '2026']);
});
