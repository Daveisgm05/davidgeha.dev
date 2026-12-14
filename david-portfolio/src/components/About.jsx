import React from 'react';
import { aboutText, aboutTitle, processSteps as steps } from '../content/about.js';

/**
 * About (inspired, from the brand's own work: an agentic system is a loop that runs by itself).
 * The statement first, at full size: it is also what the laptop's screen shows at the end of the
 * Selected Work film, so its first view is composed as a still. Then the way of working as a closed
 * loop that holds while you scroll: the three steps sit on a ring, a red pulse travels from one to
 * the next with the scroll and lights each as it passes, and once it has gone round the whole ring
 * ("Automate & scale" closes it) it keeps circling on its own (engine.js → [data-loop]).
 * The ring, its nodes and the pulse are drawn (aria-hidden) and carry no words; the steps are the
 * same list, same order (docs/redesign-rules.md). Phones: the ring above the steps. Reduced motion:
 * the loop drawn closed, every step lit, nothing held.
 */
const PHRASE = 'run on their own';
const [before, after] = aboutText.split(PHRASE);
const R = 90;
const NODES = [0, 120, 240].map((a) => {
    const r = (a * Math.PI) / 180;
    return [+(R * Math.sin(r)).toFixed(2), +(-R * Math.cos(r)).toFixed(2)];
});

const Ring = () => (
    <svg className="loop__svg" viewBox="-120 -120 240 240" aria-hidden="true">
        <defs>
            <radialGradient id="loop-core" r="0.5">
                <stop offset="0" stopColor="#d93134" stopOpacity="0.28" />
                <stop offset="1" stopColor="#d93134" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="loop-tail" x1="-45" y1="-78" x2="0" y2="-90" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#ff5a5d" stopOpacity="0" />
                <stop offset="1" stopColor="#ff5a5d" stopOpacity="1" />
            </linearGradient>
        </defs>
        <circle className="loop__core" r="70" fill="url(#loop-core)" />
        <circle className="loop__beat" r="34" />
        <circle className="loop__orbit" r={R} />
        <circle className="loop__trace" r={R} pathLength="1" transform="rotate(-90)" />
        {NODES.map(([x, y], i) => <circle key={i} className="loop__node" cx={x} cy={y} r="4.5" />)}
        <g className="loop__pulse">
            <path className="loop__tail" d="M -45 -77.94 A 90 90 0 0 1 0 -90" stroke="url(#loop-tail)" />
            <circle className="loop__head" cx="0" cy="-90" r="5" />
        </g>
    </svg>
);

const About = () => (
    <section className="about" id="about">
        <div className="about__statement section-pad">
            <div className="container about__grid">
                <h2 className="about__title" data-anim="lines">{aboutTitle}</h2>

                <p className="about__text">
                    <span>{before}<span className="about__mark">{PHRASE}</span>{after}</span>{' '}
                    <a className="about__more" href="/about/">More about David Geha →</a>
                </p>
            </div>
        </div>

        <div className="loop" data-loop>
            <div className="loop__pin">
                <div className="loop__ring">
                    <Ring />
                    <ol className="loop__steps">
                    {steps.map(({ num, label }, i) => (
                        <li className={`loop__step loop__step--${i + 1}`} key={num}>
                            <span className="loop__num">{num}</span>
                            <h3 className="loop__label">{label}</h3>
                        </li>
                    ))}
                    </ol>
                </div>
            </div>
        </div>
    </section>
);

export default About;
