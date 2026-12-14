import React from 'react';
import { projects } from '../content/work.js';

/**
 * Selected Work, the page's 3D peak (inspired: C13's principle, P73 × P74, in the darkroom's red light).
 * The stage holds while the film plays with the scroll: a photoreal laptop shut on basalt in the room's red
 * safelight, the background thrown out of focus; its lid opens with the screen dark while the camera arcs
 * round and squares up to it (public/film/laptop-v4: xl/hd 16:9, m 9:16 for phones; generated keyframes
 * animated between them). The screen then switches on as a window onto the real About (enterScreen). The six projects come out of the dark behind it and fly past along the sides,
 * left and right in turn, each a print with its frame number; a frame counter keeps count (CSS, no
 * text). Copy and pictures are the live site's, in the same order (docs/redesign-rules.md).
 * When the film has played, the screen grows to fill the view and the stage fades off the real About,
 * which sits under the stage's last screen (media.js → enterScreen). Phones: the portrait film, the prints along the edges. Reduced motion: the prints as a grid.
 */
const SelectedWork = () => (
    <section className="work" id="work">
        <div className="work__stage" data-sequence data-frames="121" data-src="/film/laptop-v4/hd/{i}.webp" data-src-phone="/film/laptop-v4/m/{i}.webp"
            data-src-xl="/film/laptop-v4/xl/{i}.webp" data-sequence-lift="0"
            data-sequence-end="0.84" data-enter
            data-frame-size="2560x1440" data-screen-rect="0.086,0.044,0.896,0.910"
            data-frame-size-phone="1080x1920" data-screen-rect-phone="0,0.258,1,0.650">
            <div className="work__sticky">
                <canvas className="work__film" data-sequence-canvas aria-hidden="true"></canvas>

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
