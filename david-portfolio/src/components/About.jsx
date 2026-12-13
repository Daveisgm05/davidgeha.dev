import React from 'react';
import { aboutText, aboutTitle, processSteps as steps } from '../content/about.js';

/**
 * About: the statement on its own, with room around it, then the way of working as three
 * quiet steps side by side. Everything fades up once as it arrives.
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

            <ol className="steps" data-anim="stagger">
                {steps.map(({ num, label }) => (
                    <li className="steps__item" key={num}>
                        <h3 className="steps__label">{label}</h3>
                    </li>
                ))}
            </ol>
        </div>
    </section>
);

export default About;
