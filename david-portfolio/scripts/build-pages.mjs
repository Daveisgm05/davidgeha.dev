#!/usr/bin/env node
// Generates the static content pages (services, guide, about, case studies)
// from src/pages/*.js into <slug>/index.html so Vite picks them up as
// multi-page entries. Pure HTML: crawlers that don't run JS (Bing, most AI
// fetchers) read the full copy. Also rewrites public/sitemap.xml from the
// same page list so the sitemap can't drift from what exists.
//
// Runs as part of `prebuild` (after sync-static) and `predev`.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { IMAGES } from '../src/pages/_images.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://davidgeha.dev';
const TODAY = new Date().toISOString().slice(0, 10);

export const NAP = {
    name: 'David Geha - AI Consultant',
    person: 'David Geha',
    email: 'david@gehalb.com',
    phone: '+961 76 412 978',
    phoneE164: '+96176412978',
    whatsapp: 'https://wa.me/96176412978',
    city: 'Beirut, Lebanon',
    sameAs: [
        'https://www.linkedin.com/in/david-geha/',
        'https://github.com/Daveisgm05',
        'https://www.instagram.com/dave.automates/',
    ],
};

const NAV = [  // the Guide entry switches to the /blog/ hub once it exists (see the run section)
    { href: '/ai-consulting-lebanon/', label: 'Consulting' },
    { href: '/ai-solutions-lebanon/', label: 'Solutions' },
    { href: '/blog/ai-consulting-in-lebanon-guide/', label: 'Guide' },
    { href: '/about/', label: 'About' },
];

// Pages outside NAV (engine-generated service/industry pages, the /blog/ and /work/ hubs), linked from every
// footer so no page is reachable only through the sitemap. Filled in before rendering.
let FOOTER_EXTRA = [];

const STACK = ['Supabase', 'Vercel', 'Claude Code', 'GitHub', 'AI Email Agents', 'AI CRMs', 'Outreach Systems', 'SEO & GEO', 'AI Receptionists', 'AI Web Design'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WA_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 004.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15a8.2 8.2 0 01-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 01-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.23 3.7 8.23 8.24 0 4.54-3.7 8.24-8.23 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.11-.22-.17-.47-.29z"/></svg>';
const ARROW = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 12L12 4M12 4H5M12 4V11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function nav(current) {
    const links = NAV.map((n) => `<li><a href="${n.href}"${n.href === current ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('');
    return `<div class="site-header" data-header>
    <nav class="nav" aria-label="Primary">
      <a class="nav__status" href="/#contact"><span class="nav__dot" aria-hidden="true"></span><span class="nav__status-label">Available for new projects</span></a>
      <ul class="nav__links">${links}</ul>
      <div class="nav__actions">
        <a class="nav__cta" href="mailto:${NAP.email}">Let's talk ${ARROW}</a>
        <a class="nav__logo" href="/" aria-label="David Geha — home">D</a>
        <details class="nav__menu">
          <summary aria-label="Open menu">Menu</summary>
          <ul><li><a href="/">Home</a></li>${links}<li><a href="/#work">Work</a></li><li><a href="${NAP.whatsapp}" target="_blank" rel="noopener">WhatsApp</a></li></ul>
        </details>
      </div>
    </nav>
  </div>`;
}


function crumbs(list) {
    return `<ol class="crumbs">${list.map((c, i) => c.href && i < list.length - 1 ? `<li><a href="${c.href}">${esc(c.label)}</a></li>` : `<li aria-current="page">${esc(c.label)}</li>`).join('')}</ol>`;
}

function heroMedia(page) {
    const h = page.hero || {};
    if (h.portrait) {
        return `<div class="hero__media hero__media--portrait" data-hero-hide="fade">
          <img class="hero__portrait" src="/david_transparent.webp" srcset="/david_transparent-520.webp 520w, /david_transparent-780.webp 780w, /david_transparent.webp 1049w" sizes="(max-width: 900px) calc(100vw - 4rem), 44vw" width="900" height="1200" alt="${esc(h.alt || 'David Geha, AI consultant in Beirut, Lebanon')}" loading="eager" fetchpriority="high" decoding="async">
        </div>`;
    }
    if (h.work) {  // a project screenshot from the homepage work list (public/work-*.webp, 1280×960)
        return `<figure class="hero__media">
          <div class="hero__frame" data-hero-hide="media"><img src="/${h.work}.webp" srcset="${workSrcset(h.work)}" sizes="(max-width: 900px) calc(100vw - 4rem), 44vw" width="1280" height="960" alt="${esc(h.alt)}" loading="eager" fetchpriority="high" decoding="async"></div>
          ${h.caption ? `<figcaption>${h.caption}</figcaption>` : ''}
        </figure>`;
    }
    if (!h.image) return knot(page.path);
    const meta = IMAGES[h.image];
    const widths = [480, 800, 1200, 1600];
    const srcset = widths.map((w) => `/img/${h.image}-${w}.webp ${w}w`).join(', ');
    return `<figure class="hero__media">
          <div class="hero__frame" data-hero-hide="media"><img src="/img/${h.image}-1600.webp" srcset="${srcset}" sizes="(max-width: 900px) calc(100vw - 4rem), 44vw" width="${meta.w}" height="${meta.h}" alt="${esc(h.alt)}" loading="eager" fetchpriority="high" decoding="async"></div>
          ${h.caption ? `<figcaption>${h.caption}</figcaption>` : ''}
        </figure>`;
}

// A page with no hero picture gets three glass screens stacked in the lamp's light: an inbox, a board and a run log,
// drawn in CSS (no words, no pictures, hidden from readers), so they paint with the page and are never its largest
// paint. src/motion/inner.js fans them apart as the hero scrolls away. Each page lights a different screen.
function knot(path) {
    let n = 0;
    for (const ch of path) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
    const lit = (n % 3) + 1;
    const rows = (k) => Array.from({ length: k }, (_, i) => `<i class="ly__row" style="--w:${40 + ((n >> i) % 5) * 11}%"></i>`).join('');
    const bars = Array.from({ length: 7 }, (_, i) => `<i style="--h:${28 + ((n >> (i + 2)) % 6) * 12}%"></i>`).join('');
    return `<div class="hero__layers" aria-hidden="true">
          <div class="ly" style="--lit:${lit}">
            <div class="ly__pane ly__pane--1${lit === 1 ? ' is-lit' : ''}" style="--z:0"><b class="ly__head"></b>${rows(5)}</div>
            <div class="ly__pane ly__pane--2${lit === 2 ? ' is-lit' : ''}" style="--z:1"><b class="ly__head"></b><span class="ly__bars">${bars}</span></div>
            <div class="ly__pane ly__pane--3${lit === 3 ? ' is-lit' : ''}" style="--z:2"><b class="ly__head"></b><span class="ly__log">${rows(4)}</span><em class="ly__pulse"></em></div>
          </div>
        </div>`;
}

const workSrcset = (name) => `/${name}-640.webp 640w, /${name}-960.webp 960w, /${name}.webp 1280w`;

function heroPreload(page) {
    const h = page.hero || {};
    if (h.portrait) return `<link rel="preload" as="image" href="/david_transparent.webp" imagesrcset="/david_transparent-520.webp 520w, /david_transparent-780.webp 780w, /david_transparent.webp 1049w" imagesizes="(max-width: 900px) calc(100vw - 4rem), 44vw" fetchpriority="high">`;
    if (h.work) return `<link rel="preload" as="image" href="/${h.work}.webp" imagesrcset="${workSrcset(h.work)}" imagesizes="(max-width: 900px) calc(100vw - 4rem), 44vw" fetchpriority="high">`;
    if (!h.image) return '';
    const widths = [480, 800, 1200, 1600];
    const srcset = widths.map((w) => `/img/${h.image}-${w}.webp ${w}w`).join(', ');
    return `<link rel="preload" as="image" href="/img/${h.image}-1600.webp" imagesrcset="${srcset}" imagesizes="(max-width: 900px) calc(100vw - 4rem), 44vw" fetchpriority="high">`;
}

function marquee(items) {
    const list = [...items, ...items];
    return `<section class="marquee" aria-label="Tools and stack" data-marquee>
  <div class="marquee__track">${list.map((t, i) => `<span class="marquee__item"${i >= items.length ? ' aria-hidden="true"' : ''}>${esc(t)}</span>`).join('')}</div>
</section>`;
}

function faqBlock(faq) {
    if (!faq?.length) return '';
    return `<div class="faq reveal-stagger" data-accordion>${faq.map(({ q, a }, i) => `
  <details${i === 0 ? ' open' : ''}>
    <summary><h3>${esc(q)}</h3><span class="icon" aria-hidden="true"></span></summary>
    <div class="answer"><p>${a}</p></div>
  </details>`).join('')}
</div>`;
}

function footer(page) {
    return `<footer class="contact container" id="contact">
  <div class="contact__content">
    <div class="contact__call">
      <div>
        <h2 class="contact__title" data-anim="lines">${page.ctaTitle || "Let's automate the work you shouldn't be doing."}</h2>
        <p class="contact__text" data-anim="fade">${page.ctaText || 'Send one or two sentences about the work your team repeats most. You get a scoped plan and a fixed price before anything is built.'}</p>
      </div>
      <div class="contact__actions">
        <a href="${NAP.whatsapp}" class="contact__button" target="_blank" rel="noopener">${WA_ICON} WhatsApp David</a>
        <a href="mailto:${NAP.email}" class="contact__button contact__button--ghost">Start a project by email</a>
      </div>
    </div>
    <div class="contact__slab" data-anim="fade">
    <address class="contact__nap">
      <span>${NAP.name}</span><span aria-hidden="true">·</span>
      <a href="mailto:${NAP.email}">${NAP.email}</a><span aria-hidden="true">·</span>
      <a href="${NAP.whatsapp}" target="_blank" rel="noopener">${NAP.phone}</a><span aria-hidden="true">·</span>
      <span>${NAP.city}</span>
    </address>
    <nav class="contact__sitemap" aria-label="Pages">
      <a href="/">Home — AI consultant in Lebanon</a>
      <a href="/#work">Selected work</a>
      <a href="/#contact">Contact</a>${NAV.map((n) => `
      <a href="${n.href}"${n.href === page.path ? ' aria-current="page"' : ''}>${n.label === 'Guide' ? '2026 guide: costs &amp; how to choose' : n.label === 'Guides' ? 'All guides' : n.label === 'About' ? 'About David' : n.label === 'Consulting' ? 'AI consulting in Lebanon' : 'AI solutions &amp; automation'}</a>`).join('')}${FOOTER_EXTRA.map((n) => `
      <a href="${n.href}"${n.href === page.path ? ' aria-current="page"' : ''}>${n.label}</a>`).join('')}
    </nav>
    <div class="contact__links">
      <div class="contact__social">
        <a href="https://www.instagram.com/dave.automates/" target="_blank" rel="noopener noreferrer" class="social-link">Instagram</a>
        <a href="https://www.linkedin.com/in/david-geha/" target="_blank" rel="noopener noreferrer" class="social-link">LinkedIn</a>
        <a href="https://github.com/Daveisgm05" target="_blank" rel="noopener noreferrer" class="social-link">GitHub</a>
      </div>
      <div class="contact__copyright">© ${new Date().getFullYear()} David Geha. All rights reserved.</div>
    </div>
    </div>
  </div>
</footer>`;
}

const textOf = (html) => String(html || '').replace(/<[^>]+>/g, '').trim();

// The /blog/ index, generated once two or more articles exist: every article linked, newest first.
function blogHub(articles) {
    const cards = articles.map((a, i) => `
      <article class="card"><span class="num">${String(i + 1).padStart(2, '0')}</span><h3><a href="${a.path}">${esc(a.ogTitle || a.title)}</a></h3>
        <p>${esc(a.description)}</p></article>`).join('');
    return {
        path: '/blog/',
        title: 'AI Guides for Businesses in Lebanon | David Geha',
        description: 'Plain-language guides for business owners in Lebanon on AI consulting, automation and choosing the right help, from an AI consultant in Beirut.',
        schemaType: 'CollectionPage',
        about: 'service',
        crumbs: [{ label: 'Home', href: '/' }, { label: 'Guides' }],
        word: 'Guides',
        eyebrow: 'AI consulting · Lebanon · Guides',
        h1: 'Guides on AI for businesses in Lebanon',
        lead: 'Written by David Geha, an AI consultant in Beirut, for owners and managers deciding what to automate and who to trust with it.',
        body: `\n  <section class="section container" id="guides"><div class="cards${articles.length % 2 === 0 ? ' cards--2' : ''}">${cards}</div></section>`,
        faq: [],
        datePublished: articles[articles.length - 1].datePublished,
        dateModified: articles[0].dateModified || articles[0].datePublished,
        extraSchema: (url) => [{ '@type': 'ItemList', '@id': url + '#list', itemListElement: articles.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + a.path, name: a.ogTitle || a.title })) }],
    };
}

// Every <img> under /img/ in the rendered page, for the sitemap and schema.
function collectImages(html) {
    const out = [];
    for (const tag of html.match(/<img\b[^>]*>/g) || []) {
        const src = tag.match(/\bsrc="(\/img\/[^"]+|\/david_transparent\.webp|\/work-[^"/]+\.webp)"/)?.[1];
        if (!src) continue;
        const alt = tag.match(/\balt="([^"]*)"/)?.[1] || '';
        if (!out.some((o) => o.src === src)) out.push({ src, alt: alt.replace(/&quot;/g, '"').replace(/&amp;/g, '&') });
    }
    return out;
}

function schemaFor(page) {
    const url = SITE + page.path;
    const person = { '@id': SITE + '/#david-geha' };
    const service = { '@id': SITE + '/#service' };
    const breadcrumb = {
        '@type': 'BreadcrumbList',
        itemListElement: page.crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, item: SITE + (c.href || page.path) })),
    };
    const h = page.hero || {};
    const heroMeta = h.image ? IMAGES[h.image] : null;
    const primaryImage = h.work ? {
        '@type': 'ImageObject', '@id': url + '#primaryimage',
        url: `${SITE}/${h.work}.webp`, contentUrl: `${SITE}/${h.work}.webp`, width: 1280, height: 960,
        caption: (h.caption || h.alt || '').replace(/<[^>]+>/g, ''),
    } : heroMeta ? {
        '@type': 'ImageObject', '@id': url + '#primaryimage',
        url: `${SITE}/img/${h.image}-1600.webp`, contentUrl: `${SITE}/img/${h.image}-1600.webp`,
        width: heroMeta.w, height: heroMeta.h, caption: (h.caption || h.alt || '').replace(/<[^>]+>/g, ''),
    } : h.portrait ? {
        '@type': 'ImageObject', '@id': url + '#primaryimage',
        url: `${SITE}/og-image.jpg`, contentUrl: `${SITE}/og-image.jpg`, width: 1200, height: 630, caption: h.alt || 'David Geha, AI consultant in Beirut, Lebanon',
    } : null;
    const webpage = {
        '@type': page.schemaType || 'WebPage',
        '@id': url + '#webpage',
        url,
        name: page.title,
        description: page.description,
        inLanguage: 'en',
        isPartOf: { '@id': SITE + '/#website' },
        about: page.about === 'service' ? service : person,
        author: person,
        publisher: person,
        datePublished: page.datePublished || TODAY,
        dateModified: page.dateModified || page.datePublished || TODAY,
        breadcrumb: { '@id': url + '#breadcrumb' },
    };
    if (primaryImage) {
        webpage.primaryImageOfPage = { '@id': primaryImage['@id'] };
        webpage.image = { '@id': primaryImage['@id'] };
    }
    if (page.schemaType === 'Article') {
        webpage.headline = (page.ogTitle || page.title).slice(0, 110);
    }
    if (page.schemaType === 'ProfilePage') {
        webpage.mainEntity = person;
        webpage.dateCreated = page.datePublished || TODAY;
    }
    breadcrumb['@id'] = url + '#breadcrumb';
    const extra = typeof page.extraSchema === 'function' ? page.extraSchema(url) : (page.extraSchema || []);
    const graph = [webpage, breadcrumb, ...(primaryImage ? [primaryImage] : []), ...extra];
    if (page.faq?.length) {
        graph.push({
            '@type': 'FAQPage', '@id': url + '#faq',
            mainEntity: page.faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })),
        });
    }
    return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

function render(page) {
    const url = SITE + page.path;
    const og = page.ogImage || '/og-image.jpg';
    // the preview image's own description: a project-screenshot hero is not the preview image unless ogImage says so
    const ogAlt = page.ogImageAlt || (page.hero?.work && !page.ogImage ? '' : page.hero?.alt) || 'David Geha - AI Consultant in Lebanon';
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}" />
  <meta name="author" content="David Geha" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <link rel="canonical" href="${url}" />
  <meta name="geo.region" content="LB" />
  <meta name="geo.placename" content="Beirut, Lebanon" />
  <meta property="og:type" content="${page.ogType || 'website'}" />
  <meta property="og:site_name" content="David Geha" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:title" content="${esc(page.ogTitle || page.title)}" />
  <meta property="og:description" content="${esc(page.description)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${SITE}${og}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${esc(ogAlt)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(page.ogTitle || page.title)}" />
  <meta name="twitter:description" content="${esc(page.description)}" />
  <meta name="twitter:image" content="${SITE}${og}" />
  <script type="application/ld+json">
  ${schemaFor(page).replace(/\n/g, '\n  ')}
  </script>
  <link rel="preload" as="font" type="font/woff2" href="/fonts/inter-400.woff2" crossorigin>
  ${heroPreload(page)}
  <link rel="stylesheet" href="/src/pages.css">
  <script>document.documentElement.classList.add('js')</script>
  <script>(function(){var later=function(f){var go=function(){(window.requestIdleCallback||function(g){setTimeout(g,1)})(f,{timeout:2000})};document.readyState==='complete'?go():addEventListener('load',go,{once:true})};(function(){var id='%VITE_GA4_ID%';if(!id||id.charAt(0)==='%')return;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id;later(function(){document.head.appendChild(s)});window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',id,{anonymize_ip:true});})();(function(){var id='%VITE_CLARITY_ID%';if(!id||id.charAt(0)==='%')return;(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;y=l.getElementsByTagName(r)[0];later(function(){y.parentNode.insertBefore(t,y)});})(window,document,'clarity','script',id);})();})();document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'';var m=h.indexOf('mailto:')===0?'email':h.indexOf('tel:')===0?'phone':/wa\\.me\\/|whatsapp\\.com/.test(h)?'whatsapp':/calendly\\.com|cal\\.com/.test(h)?'booking':'';if(!m)return;if(window.gtag)gtag('event','generate_lead',{method:m,link_location:location.pathname});if(window.clarity){clarity('event','generate_lead');clarity('set','lead_method',m);}},true);</script>
</head>
<body>
${nav(page.path)}
<div class="hero-frame">
  <div class="panel${page.hero?.portrait ? ' panel--portrait' : ''}" id="top" data-drift-scope>
    <header class="hero container">
      ${page.word ? `<span class="hero__mark" aria-hidden="true" style="--chars:${page.word.length}">${esc(page.word)}</span>` : ''}
      <div class="hero__grid">
        <div class="hero__copy">
          ${crumbs(page.crumbs).replace('<ol class="crumbs">', '<ol class="crumbs" data-hero-hide="fade">')}
          ${page.eyebrow ? `<span class="hero__eyebrow" data-hero-hide="fade">${esc(page.eyebrow)}</span>` : ''}
          <h1 class="hero__title" data-hero-hide="tokens">${page.h1}</h1>
          ${page.lead ? `<p class="hero__lead" data-hero-hide="fade">${page.lead}</p>` : ''}
          ${page.meta ? `<p class="hero__meta" data-hero-hide="fade">${page.meta}</p>` : ''}
          <div class="hero__actions" data-hero-hide="fade">
            <a class="btn btn--solid" href="${NAP.whatsapp}" target="_blank" rel="noopener">WhatsApp David ${ARROW}</a>
            <a class="btn btn--ghost" href="mailto:${NAP.email}">Email David</a>
          </div>
        </div>
        ${heroMedia(page)}
      </div>
    </header>
  </div>
</div>
${marquee(page.marquee || STACK)}
<main>
${page.body}
${page.faq?.length ? `
  <section class="section container" id="faq">
    <div class="section__grid">
      <div class="section__label reveal"><h2>${esc(page.faqTitle || 'Questions people ask')}</h2></div>
      ${faqBlock(page.faq)}
    </div>
  </section>` : ''}
</main>
${footer(page)}
<script type="module" src="/src/pages.js"></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------- run
const pagesDir = resolve(root, 'src/pages');
const files = readdirSync(pagesDir).filter((f) => f.endsWith('.js') && !f.startsWith('_')).sort();
const pages = [];
for (const f of files) {
    const mod = await import(resolve(pagesDir, f));
    const page = mod.default;
    if (page.draft) { console.log(`build-pages: skipping draft ${page.path}`); continue; }
    pages.push(page);
}

// No orphans: crawlers and AI fetchers find pages through links, not only the sitemap.
const articles = pages.filter((p) => p.path.startsWith('/blog/'))
    .sort((a, b) => String(b.datePublished || '').localeCompare(String(a.datePublished || '')));
if (articles.length >= 2 && !pages.some((p) => p.path === '/blog/')) pages.push(blogHub(articles));
// With a hub, the nav's "Guide" becomes "Guides" → /blog/ (the same rule as scripts/site-links.mjs for the SPA)
const guideNav = NAV.find((n) => n.label === 'Guide');
if (guideNav && pages.some((p) => p.path === '/blog/')) Object.assign(guideNav, { href: '/blog/', label: 'Guides' });
const inNav = new Set(NAV.map((n) => n.href));
FOOTER_EXTRA = [
    ...pages.filter((p) => !inNav.has(p.path) && !/^\/(blog|work)\//.test(p.path))
        .map((p) => ({ href: p.path, label: p.navLabel ? esc(p.navLabel) : textOf(p.h1) })),
    ...['/blog/', '/work/'].filter((h) => pages.some((p) => p.path === h) && !inNav.has(h))
        .map((h) => ({ href: h, label: h === '/blog/' ? 'All guides' : 'Case studies' })),
];

const rendered = new Map();
for (const p of pages) {
    const dir = join(root, p.path);
    mkdirSync(dir, { recursive: true });
    const html = render(p);
    rendered.set(p.path, html);
    writeFileSync(join(dir, 'index.html'), html);
    writeFileSync(join(dir, '.generated'), 'generated by scripts/build-pages.mjs — do not edit by hand\n');
}

// sitemap: home + generated pages, each with its images
const homeImages = [
    ['/og-image.jpg', 'David Geha - AI Consultant in Lebanon'],
    ['/work-email-agent.webp', 'AI Email Agent - an AI agent in a company inbox that reviews reports, generates reports and prepares invoices'],
    ['/work-crm-v3.webp', 'Custom CRM with AI Agent Employees - custom AI solution for a marketing agency in Lebanon'],
    ['/work-outreach-v2.webp', 'AI Outreach Systems - agentic lead outreach project'],
    ['/work-research-v2.webp', 'AI for SEO and GEO - search and AI-visibility pipeline'],
    ['/work-receptionist.webp', 'AI Receptionist for Hotels - an AI that answers hotel phone calls'],
    ['/work-website-ai.webp', 'AI Website Builder - the custom AI that built davidgeha.dev'],
];
const imageXml = (list) => list.map(([f, t]) => `    <image:image>\n      <image:loc>${SITE}${f}</image:loc>\n      <image:title>${esc(t)}</image:title>\n    </image:image>`).join('\n');
// the home page's lastmod is the dateModified its structured data states (index.html) — every URL carries one
const homeMod = (readFileSync(resolve(root, 'index.html'), 'utf8').match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/) || [])[1];
if (!homeMod) throw new Error('build-pages: index.html states no dateModified — the sitemap needs the home page\'s date');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE}/</loc>
    <lastmod>${homeMod}</lastmod>
${imageXml(homeImages)}
  </url>
${pages.map((p) => {
    const imgs = collectImages(rendered.get(p.path)).map((i) => [i.src, i.alt]);
    // lastmod = the page's real last change (dateModified), never the build date — Google ignores lastmod that always moves
    const mod = p.dateModified || p.datePublished;
    return `  <url>\n    <loc>${SITE}${p.path}</loc>\n${mod ? `    <lastmod>${mod}</lastmod>\n` : ''}${imageXml(imgs)}\n  </url>`;
}).join('\n')}
</urlset>
`;
writeFileSync(resolve(root, 'public/sitemap.xml'), sitemap);
console.log(`build-pages: ${pages.length} pages → ${pages.map((p) => p.path).join(', ')}; sitemap ${pages.length + 1} URLs`);
