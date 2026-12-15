import React, { useId, useState } from 'react';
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
 * enlarger's red line runs down the table. At rest a card shows its title and its link (David, 2026-12-14: the
 * descriptions crowded the design). Its description is still in the page, word for word as on the live site
 * (docs/redesign-rules.md rule 1), and opens over the picture: on hover or keyboard focus with a pointer, on a tap
 * of the card's + button on a phone. Phones: one strip.
 */
const ServiceCard = ({ title, text, link, cta, shot }) => {
    const [open, setOpen] = useState(false);
    const id = useId();
    return (
        <article className={`service neg${open ? ' is-open' : ''}`} data-shot={shot}>
            <span className="neg__shot" aria-hidden="true"></span>
            <span className="service__shade" aria-hidden="true"></span>
            <button type="button" className="service__more" aria-expanded={open} aria-controls={id} aria-label={`${title}: ${open ? 'hide' : 'show'} the description`} onClick={() => setOpen((v) => !v)}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" /></svg>
            </button>
            <h3 className="service__title" data-anim="bar">{title}</h3>
            <div className="service__fold" id={id}>
                <p className="service__text">{text}</p>
            </div>
            <div className="service__body">
                {link && <a className="service__link" href={link}>{cta} →</a>}
            </div>
        </article>
    );
};


const Services = () => (
    <section className="services section-pad" id="services">
        <div className="container">
            <div className="services__head">
                <div className="services__intro">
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
                    <ServiceCard key={num} title={title} text={text} cta={cta} shot={PICTURES[i % PICTURES.length]}
                        link={href ? (page && live.has(page) ? page : href) : null} />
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
