import React from 'react';
import { workItems } from '../content/work.js';

/**
 * Recent Builds: the same light table as Services (inspired: V41 × V40 in the darkroom), the builds as a
 * second set of negatives in two half-step strips. Each frame develops as it comes up to the middle of the
 * screen (--dev, engine.js → data-develop); its tags run along the foot as the film's edge print, and the
 * edge marks and sprocket holes are drawn (no words). A soft light follows the pointer over a frame. Source
 * order is tags, then title, as on the live site; CSS shows the title first. Reduced motion: developed, still.
 */
const MyWork = () => (
    <section className="builds section-pad" id="builds">
        <div className="container builds__grid">
            <h2 className="builds__title my-work__title" data-anim="lines">Recent Builds</h2>

            <ol className="builds__list light-table" data-spotlight data-develop>
                {workItems.map((item) => (
                    <li key={item.id} className="build neg">
                        <span className="neg__edge" aria-hidden="true"></span>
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
