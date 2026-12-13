import React from 'react';
import { workItems } from '../content/work.js';

/**
 * Recent Builds: a plain list, one build per row, with what it touches in a quiet line under
 * it. (Source order is tags, then title, as before the redesign; CSS shows the title first.)
 */
const MyWork = () => (
    <section className="builds section-pad" id="builds">
        <div className="container builds__grid">
            <h2 className="builds__title my-work__title" data-anim="lines">Recent Builds</h2>

            <ol className="builds__list" data-anim="stagger">
                {workItems.map((item) => (
                    <li key={item.id} className="build">
                        <p className="build__tags">{item.tags.join(' · ')}</p>
                        <h3 className="build__title">{item.title}</h3>
                    </li>
                ))}
            </ol>
        </div>
    </section>
);

export default MyWork;
