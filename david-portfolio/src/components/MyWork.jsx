import React from 'react';
import { workItems } from '../content/work.js';

/**
 * Recent Builds as a full-width table (tpl:umbra's departures table, adapted): one row a build, a big title over the
 * page's width, its tags as a quiet column; the row under the pointer slides in, its title turns red and a red line
 * runs under it. Source order is tags, then title, as on the live site; CSS shows the title first.
 */
const MyWork = () => (
    <section className="builds section-pad" id="builds">
        <div className="container builds__grid">
            <h2 className="builds__title my-work__title" data-anim="ud">Recent Builds</h2>

            <ol className="builds__list deps">
                {workItems.map((item) => (
                    <li key={item.id} className="build deps__row">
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
