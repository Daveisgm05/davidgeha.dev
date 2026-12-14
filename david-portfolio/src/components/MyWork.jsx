import React from 'react';
import { workItems } from '../content/work.js';

/**
 * Recent Builds (invented from the darkroom's world): the builds hang to dry on a wire, each a
 * print held by a peg. The prints swing with the speed of the scroll (each with its own weight,
 * so the line ripples) and a hovered print gets a push; the safelight warms the one under the
 * pointer. Wire and pegs are drawn (no words). Source order is tags, then title, as on the live
 * site; CSS shows the title first. Reduced motion: the prints hang still.
 */
const MyWork = () => (
    <section className="builds section-pad" id="builds">
        <div className="container builds__grid">
            <h2 className="builds__title my-work__title" data-anim="lines">Recent Builds</h2>

            <ol className="builds__list" data-anim="stagger" data-spotlight data-sway>
                {workItems.map((item) => (
                    <li key={item.id} className="build">
                        <span className="build__peg" aria-hidden="true"></span>
                        <div className="build__print">
                            <div className="build__tags">{item.tags.map((tag) => <span key={tag} className="build__tag">{tag}</span>)}</div>
                            <h3 className="build__title">{item.title}</h3>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    </section>
);

export default MyWork;
