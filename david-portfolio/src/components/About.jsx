import React from 'react';
import { aboutText, aboutTitle, processSteps as steps } from '../content/about.js';

/**
 * About: the statement, its words lighting up as it passes (P8), then the way of working
 * (inspired: C42's sticky motif beside numbered steps, in the darkroom's world): a camera
 * aperture holds beside the steps while they pass, its six-sided iris opening and turning with
 * the scroll, red light through it; the step in the middle of the screen is lit (big numerals,
 * the list's only colour). The aperture is drawn (aria-hidden) and carries no words.
 */
const TICKS = Array.from({ length: 6 });
const Aperture = () => (
    <div className="aperture" data-aperture aria-hidden="true">
        <svg viewBox="-120 -120 240 240">
            <defs>
                <radialGradient id="aperture-light">
                    <stop offset="0" stopColor="#ffb39a" />
                    <stop offset="0.35" stopColor="#f14b4e" />
                    <stop offset="1" stopColor="#5a0d12" />
                </radialGradient>
                <mask id="aperture-iris">
                    <rect x="-120" y="-120" width="240" height="240" fill="#fff" />
                    <polygon className="aperture__hole" points="" fill="#000" />
                </mask>
            </defs>
            <circle r="92" fill="url(#aperture-light)" />
            <circle r="92" className="aperture__plate" mask="url(#aperture-iris)" />
            <g className="aperture__blades">{TICKS.map((_, k) => <line key={k} />)}</g>
            <circle r="92" className="aperture__rim" />
            <circle r="106" className="aperture__ring" />
        </svg>
    </div>
);
const About = () => (
    <section className="about section-pad" id="about">
        <div className="container">
            <div className="about__grid">
                <h2 className="about__title" data-anim="lines">{aboutTitle}</h2>

                <p className="about__text" data-anim="brighten">
                    <span>{aboutText}</span>{' '}
                    <a className="about__more" href="/about/">More about David Geha →</a>
                </p>
            </div>

            <div className="steps-wrap">
                <Aperture />
                <ol className="steps" data-spot>
                {steps.map(({ num, label }) => (
                    <li className="steps__item" key={num}>
                        <span className="steps__num">{num}</span>
                        <h3 className="steps__label">{label}</h3>
                    </li>
                ))}
                </ol>
            </div>
        </div>
    </section>
);

export default About;
