import React from 'react';
import { projects } from '../content/work.js';

/**
 * Selected Work, the page's 3D peak (inspired: C13's principle, P73 × P74, in the darkroom's red light).
 * The stage holds while the Blender film of the studio's own work plays with the scroll: a laptop on
 * basalt opens and its screen wakes on an agent's run log (public/film/laptop-v2), developed in the
 * room's red safelight. The six projects come out of the dark behind it and fly past along the sides,
 * left and right in turn, each a print with its frame number; a frame counter keeps count (CSS, no
 * text). Copy and pictures are the live site's, in the same order (docs/redesign-rules.md).
 * When the film has played, the camera walks into the laptop's screen: the screen's light fills the
 * view and the room's dark closes over it, and About begins as if behind the screen (media.js →
 * enterScreen). Phones: the portrait film, the prints along the edges. Reduced motion: the prints as a grid.
 */
const SelectedWork = () => (
    <section className="work" id="work">
        <div className="work__stage" data-sequence data-frames="120" data-src="/film/laptop-v2/hd/{i}.webp"
            data-src-xl="/film/laptop-v2/xl/{i}.webp" data-src-phone="/film/laptop-v2/m/{i}.webp"
            data-sequence-end="0.84" data-enter data-screen-x="0.704" data-screen-y="0.43" data-screen-x-phone="0.62" data-screen-y-phone="0.47">
            <div className="work__sticky">
                <canvas className="work__film" data-sequence-canvas aria-hidden="true"></canvas>
                <span className="work__grade" aria-hidden="true" data-enter-fade></span>

                <div className="work__head container" data-enter-fade>
                    <h2 className="work__title" data-anim="lines">Selected Work</h2>
                    <span className="work__count">({projects.length})</span>
                </div>

                <div className="work__scene" data-flypast>
                    {projects.map((project, i) => (
                        <article key={project.id} className="work-card" data-flypast-card style={{ '--i': i }}>
                            <div className="work-card__bar">
                                <span className="work-card__index">{String(i + 1).padStart(2, '0')}</span>
                                <h3 className="work-card__title">{project.title}</h3>
                                <span className="work-card__category">{project.category}</span>
                            </div>
                            <div className="work-card__media">
                                <img
                                    src={project.image}
                                    srcSet={`${project.image.replace('.webp', '-640.webp')} 640w, ${project.image.replace('.webp', '-960.webp')} 960w, ${project.image} 1280w`}
                                    sizes="(max-width: 900px) 70vw, 28rem"
                                    width="1280"
                                    height="960"
                                    alt={`${project.title} — AI automation project by David Geha, AI consultant in Lebanon`}
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                        </article>
                    ))}
                </div>
                <span className="work__frame" aria-hidden="true" data-enter-fade></span>
                <span className="work__veil" aria-hidden="true" data-enter-veil></span>
            </div>
        </div>
    </section>
);

export default SelectedWork;
