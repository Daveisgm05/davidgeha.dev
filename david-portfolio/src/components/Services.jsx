import React from 'react';
import { services, servicesIntro } from '../content/services';
import { siteLinks } from '../content/site-links';

// A row links to its service's own page once that page exists, else to its section on the solutions page.
const live = new Set(siteLinks.pages.map((p) => p.href));

// Each service's picture (the live site's series: its system on a device, on basalt), in order.
const PICTURES = [1, 2, 3, 4, 5, 6].map((n) => `/img/service-0${n}-800.webp`);

/**
 * Services (inspired: V41's half-step two-column wall inside V40's glow-lit hairline panel, turned into the
 * darkroom's own surface: the light table). The head is a split band (the title, then the lead and its links);
 * under it the six services lie on the table as two strips of negatives, the right strip half a frame lower.
 * Each frame carries its service's picture (the live site's series, drawn as a background: aria-hidden, so the
 * page's pictures stay the live site's, docs/redesign-rules.md rule 6) and develops as it comes up to the middle
 * of the screen: from a red safelight duotone to its own tones (--dev, engine.js → data-develop), while the
 * enlarger's red line runs down the table. All copy is always on the page. Phones: one strip.
 */
const Services = () => (
    <section className="services section-pad" id="services">
        <div className="container">
            <div className="services__head">
                <div className="services__intro">
                    <span className="services__eyebrow eyebrow">Services</span>
                    <h2 className="services__title" data-anim="lines">AI consulting &amp; AI solutions in Lebanon</h2>
                </div>

                <p className="services__lead" data-anim="fade">
                    {servicesIntro}{' '}
                    <a className="services__guide" href="/ai-consulting-lebanon/">How the audit works →</a>{' '}
                    <a className="services__guide" href="/blog/ai-consulting-in-lebanon-guide/">Read the 2026 guide to AI consulting in Lebanon →</a>
                </p>
            </div>

            <div className="services__rows light-table" data-develop>
                {services.map(({ num, title, text, href, page, cta }, i) => (
                    <article className="service neg" key={num} style={{ '--shot': `url("${PICTURES[i % PICTURES.length]}")` }}>
                        <span className="neg__shot" aria-hidden="true"></span>
                        <span className="service__num">{num}</span>
                        <h3 className="service__title" data-anim="bar">{title}</h3>
                        <div className="service__body">
                            <p className="service__text" data-anim="fade">{text}</p>
                            {href && <a className="service__link" href={page && live.has(page) ? page : href}>{cta} →</a>}
                        </div>
                    </article>
                ))}
            </div>
            {/* the live site's decorative service picture (alt=""), kept in the page so pictures match
                (docs/redesign-rules.md rule 6); this design shows no picture here */}
            <div className="services__follower" aria-hidden="true">
                <img src="/img/service-01-800.webp" alt="" width="800" height="600" loading="lazy" decoding="async" />
            </div>
        </div>
    </section>
);

export default Services;
