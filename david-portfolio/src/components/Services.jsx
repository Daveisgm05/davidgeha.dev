import React from 'react';
import { services, servicesIntro } from '../content/services';
import { siteLinks } from '../content/site-links';

// A row links to its service's own page once that page exists, else to its section on the solutions page.
const live = new Set(siteLinks.pages.map((p) => p.href));

// Each service's picture (the live site's series: its system on a device, on basalt), in order.
const PICTURES = [1, 2, 3, 4, 5, 6].map((n) => `/img/service-0${n}-800.webp`);

/**
 * Services (inspired: P12's picture-per-row, turned into the darkroom's own move): the head holds
 * on the left with a print under it, while the rows pass on the right. The row in the middle of the
 * screen is lit, and the print develops into that service's picture: it surfaces from a red
 * safelight wash, blurred and over-bright, then sharpens and settles (hovering a row develops it
 * too). The print is drawn as a background (aria-hidden): the page's pictures stay the live site's
 * (docs/redesign-rules.md rule 6). Phones: no print, the lit row stays.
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

                <div className="services__print" data-print aria-hidden="true">
                    <span className="services__print-img"></span>
                </div>
            </div>

            <div className="services__rows" data-spot>
                {services.map(({ num, title, text, href, page, cta }, i) => (
                    <article className="service" key={num} data-row-image={PICTURES[i % PICTURES.length]}>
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
