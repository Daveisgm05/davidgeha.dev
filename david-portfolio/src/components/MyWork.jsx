import React from 'react';
import { workItems } from '../content/work.js';

/**
 * Recent Builds: tiles a soft light follows the pointer across, each with what it touches in a
 * quiet line under the name. (Source order is tags, then title, as before the redesign; CSS shows the title first.)
 */
const MyWork = () => (
    <section className="builds section-pad" id="builds">
        <div className="container builds__grid">
            <h2 className="builds__title my-work__title" data-anim="lines">Recent Builds</h2>

            <ol className="builds__list" data-anim="stagger" data-spotlight>
                {workItems.map((item) => (
                    <li key={item.id} className="build">
                        <div className="build__tags">{item.tags.map((tag) => <span key={tag} className="build__tag">{tag}</span>)}</div>
                        <h3 className="build__title">{item.title}</h3>
                    </li>
                ))}
            </ol>
        </div>
    </section>
);

export default MyWork;
