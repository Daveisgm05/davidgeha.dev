import React from 'react';
import { aboutText, aboutTitle, processSteps as steps } from '../content/about.js';

/**
 * About: the statement, its words lighting up as it passes (P8), then the way of working as
 * three steps on a line of light that fills as you scroll.
 */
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
                <div className="steps__line" aria-hidden="true"><span data-fill /></div>
                <ol className="steps" data-anim="stagger">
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
