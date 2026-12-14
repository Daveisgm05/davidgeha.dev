import React from 'react';
import { projects } from '../content/work.js';

/**
 * Selected Work: on desktop the section holds still while the projects slide past sideways as
 * the page scrolls (Blu Edge P15), each picture drifting inside its frame, a line of light
 * filling underneath. On phones, a plain column. Each picture opens from the top as it arrives
 * (Blu Edge P11) and then drifts a little slower than the page inside its frame (P17 parallax).
 * The title and the kind of work sit under the picture.
 */
const SelectedWork = () => (
    <section className="work" id="work" data-htrack>
        <div className="work__pin container" data-htrack-pin>
            <div className="work__head">
                <h2 className="work__title" data-anim="lines">Selected Work</h2>
                <span className="work__count">({projects.length})</span>
            </div>

            <div className="work__grid" data-htrack-track>
                {projects.map((project, i) => (
                    <article key={project.id} className="work-card">
                        <div className="work-card__bar">
                            <span className="work-card__index">{String(i + 1).padStart(2, '0')}</span>
                            <h3 className="work-card__title">{project.title}</h3>
                            <span className="work-card__category">{project.category}</span>
                        </div>
                        <div className="work-card__media" data-reveal="img">
                            <img
                                src={project.image}
                                srcSet={`${project.image.replace('.webp', '-640.webp')} 640w, ${project.image.replace('.webp', '-960.webp')} 960w, ${project.image} 1280w`}
                                sizes="(max-width: 900px) calc(100vw - 2.5rem), 46vw"
                                width="1280"
                                height="960"
                                alt={`${project.title} — AI automation project by David Geha, AI consultant in Lebanon`}
                                loading="lazy"
                                decoding="async"
                                data-parallax="6"
                            />
                        </div>
                    </article>
                ))}
            </div>
            <div className="work__progress" aria-hidden="true"><span data-htrack-bar /></div>
        </div>
    </section>
);

export default SelectedWork;
