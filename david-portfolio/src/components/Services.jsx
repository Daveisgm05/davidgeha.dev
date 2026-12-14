import React from 'react';
import { services, servicesIntro } from '../content/services';
import { siteLinks } from '../content/site-links';

// A row links to its service's own page once that page exists, else to its section on the solutions page.
const live = new Set(siteLinks.pages.map((p) => p.href));

/**
 * Services: the head holds still on the left while the rows pass on the right; the row in the
 * middle of the screen is lit (the others wait in low light, every word still readable), and
 * each name opens under a bar of the photo's light (P5).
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

            <div className="services__rows" data-spot>
                {services.map(({ num, title, text, href, page, cta }) => (
                    <article className="service" key={num}>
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
