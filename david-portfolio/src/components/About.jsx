import React from 'react';
import { aboutText, aboutTitle, processSteps as steps } from '../content/about.js';
import FlowLine from './FlowLine';

/**
 * About (inspired: C11's principle, a row of three that settles centre-first and then spreads, made from the
 * brand's own world). The whole section sits on one vertical axis: the statement centred, then the way of
 * working as a triptych of clear glass panels. The two wings stand folded in on the centre panel, then swing
 * open on their hinges as you scroll (the stage holds while they do); once open, each panel's drawing plays
 * in turn, left to right, and a red thread runs under the three:
 *   01 a grid of identical tasks, scanned; the repeated ones light up (find the repetitive work),
 *   02 a symmetrical network drawing its own links (build the agentic system),
 *   03 one node multiplying outward in rings (automate & scale).
 * The drawings are aria-hidden and carry no words; the steps are the same list, same order
 * (docs/redesign-rules.md). Phones: the panels stacked, each tipping up into place as it arrives.
 * Reduced motion: the triptych open, every drawing complete, nothing held.
 */
const PHRASE = 'run on their own';
const [before, after] = aboutText.split(PHRASE);

// 01: a 5 × 5 field of identical marks; the repeated ones (a symmetrical set) are found by the scan.
const FOUND = new Set(['0-1', '0-3', '1-2', '2-0', '2-4', '3-2', '4-1', '4-3']);
const Find = () => (
    <svg className="tri__art tri__art--find" viewBox="0 0 160 160" aria-hidden="true">
        {Array.from({ length: 25 }, (_, i) => {
            const r = Math.floor(i / 5), c = i % 5;
            return <rect key={i} className={`tri__task${FOUND.has(`${r}-${c}`) ? ' is-repeat' : ''}`} data-row={r}
                x={22 + c * 26} y={26 + r * 26} width="12" height="4" rx="2" />;
        })}
        <line className="tri__scan" x1="12" x2="148" y1="0" y2="0" />
    </svg>
);

// 02: a hexagon of nodes around a core, every link drawn by the scroll.
const HEX = [0, 60, 120, 180, 240, 300].map((a) => {
    const r = (a * Math.PI) / 180;
    return [+(80 + 52 * Math.sin(r)).toFixed(2), +(80 - 52 * Math.cos(r)).toFixed(2)];
});
const LINKS = [
    ...HEX.map((p) => [[80, 80], p]),
    ...HEX.map((p, i) => [p, HEX[(i + 1) % 6]]),
];
const Build = () => (
    <svg className="tri__art tri__art--build" viewBox="0 0 160 160" aria-hidden="true">
        {LINKS.map(([a, b], i) => (
            <line key={i} className="tri__link" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} pathLength="1" style={{ '--i': i / LINKS.length }} />
        ))}
        {HEX.map(([x, y], i) => <circle key={i} className="tri__node" cx={x} cy={y} r="4" />)}
        <circle className="tri__node tri__node--core" cx="80" cy="80" r="6" />
    </svg>
);

// 03: one node, then its copies in two rings (6, then 12), with spokes carrying the pulse outward.
const ring = (n, r, off = 0) => Array.from({ length: n }, (_, i) => {
    const a = ((i * 360) / n + off) * (Math.PI / 180);
    return [+(80 + r * Math.sin(a)).toFixed(2), +(80 - r * Math.cos(a)).toFixed(2)];
});
const R1 = ring(6, 34), R2 = ring(12, 62, 15);
const Scale = () => (
    <svg className="tri__art tri__art--scale" viewBox="0 0 160 160" aria-hidden="true">
        {R2.map(([x, y], i) => <line key={i} className="tri__spoke" x1="80" y1="80" x2={x} y2={y} pathLength="1" />)}
        <circle className="tri__copy tri__copy--0" cx="80" cy="80" r="6" />
        {R1.map(([x, y], i) => <circle key={`a${i}`} className="tri__copy tri__copy--1" cx={x} cy={y} r="4.5" />)}
        {R2.map(([x, y], i) => <circle key={`b${i}`} className="tri__copy tri__copy--2" cx={x} cy={y} r="3.2" />)}
    </svg>
);

const ART = [Find, Build, Scale];

const About = () => (
    <section className="about" id="about">
        <div className="about__statement section-pad">
            <FlowLine shape="a" />
            <div className="container about__grid">
                <h2 className="about__title" data-anim="lines">{aboutTitle}</h2>

                <p className="about__text">
                    <span>{before}<span className="about__mark">{PHRASE}</span>{after}</span>{' '}
                    <a className="about__more" href="/about/">More about David Geha →</a>
                </p>
            </div>
        </div>

        <div className="tri" data-triptych>
            <div className="tri__pin">
                <ol className="tri__row">
                    {steps.map(({ num, label }, i) => {
                        const Art = ART[i];
                        return (
                            <li className={`tri__panel tri__panel--${i + 1}`} key={num}>
                                <Art />
                                <span className="tri__num">{num}</span>
                                <h3 className="tri__label">{label}</h3>
                            </li>
                        );
                    })}
                </ol>
                <div className="tri__thread" aria-hidden="true"><span /></div>
            </div>
        </div>
    </section>
);

export default About;
