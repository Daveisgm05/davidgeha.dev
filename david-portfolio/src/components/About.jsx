import React from 'react';
import { aboutText, aboutTitle, processSteps as steps } from '../content/about.js';
import FlowLine from './FlowLine';

/**
 * About (inspired: C11's principle, a row of three that settles centre-first and then spreads, made from the
 * brand's own world). The whole section sits on one vertical axis: the statement centred, then the way of
 * working as a triptych of clear glass panels. The two wings stand folded in on the centre panel, then swing
 * open on their hinges as you scroll (the stage holds while they do); once open, each panel's photo develops in
 * turn, left to right (out of the dark and out of focus, into the red light), and a red thread runs under the three.
 * The photos are decorative (aria-hidden CSS backgrounds) and carry no words; the steps are the same list, same order
 * (docs/redesign-rules.md). Phones: the panels stacked, each tipping up into place as it arrives.
 * Reduced motion: the triptych open, every photo developed, nothing held.
 */
const PHRASE = 'run on their own';
const [before, after] = aboutText.split(PHRASE);

// One photo per step, made for this site in its red-lamp darkroom (Higgsfield, 2026-12-14): a stack of identical
// forms with one sheet pulled out (find), an engineer's bench with a hand-drawn system diagram (build), a row of
// identical devices each running on its own (scale). Decorative: CSS backgrounds set by engine.js only when the
// stage is near, so crawlers see no new pictures and the first load doesn't carry them.
const PHOTOS = ['find', 'build', 'scale'];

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
                        return (
                            <li className={`tri__panel tri__panel--${i + 1}`} key={num}>
                                <div className="tri__photo" data-photo={`/steps/${PHOTOS[i]}`} aria-hidden="true" />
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
