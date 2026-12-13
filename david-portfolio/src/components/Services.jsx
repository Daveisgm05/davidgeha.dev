import React from 'react';
import { services, servicesIntro } from '../content/services';
import { siteLinks } from '../content/site-links';

// A row links to its service's own page once that page exists, else to its section on the solutions page.
const live = new Set(siteLinks.pages.map((p) => p.href));

/**
 * Services: the head on the left, then one row per service with plenty of air: the name, what
 * it does, and where to read more. Rows fade up as they arrive; every word stays visible.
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

            <div className="services__rows">
                {services.map(({ num, title, text, href, page, cta }) => (
                    <article className="service" key={num}>
                        <h3 className="service__title" data-anim="bar">{title}</h3>
                        <div className="service__body">
                            <p className="service__text" data-anim="fade">{text}</p>
                            {href && <a className="service__link" href={page && live.has(page) ? page : href}>{cta} →</a>}
                        </div>
                    </article>
                ))}
            </div>
        </div>
    </section>
);

export default Services;
