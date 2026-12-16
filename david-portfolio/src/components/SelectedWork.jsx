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
        <div className="work__stage" data-sequence data-frames="121" data-frames-phone="149" data-sequence-zoom-phone='{"from":120,"n":28,"end":2.6042,"r0":0.015,"cx":540,"cy":816.62,"w":1080,"h":1920,"src":"/film/laptop-v4/zoom-m-4k.webp","half":"/film/laptop-v4/zoom-m.webp"}' data-src="/film/laptop-v4/hd/{i}.webp" data-src-phone="/film/laptop-v4/m/{i}.webp"
            data-src-xl="/film/laptop-v4/xl/{i}.webp" data-sequence-lift="0"
            data-sequence-pack="/film/laptop-v4/light.pack" data-sequence-pack-phone="/film/laptop-v4/light-m.pack"
            data-sequence-end="0.86" data-enter
            data-sequence-map="0:0,0.22:60,0.7:92,0.86:120" data-sequence-map-phone="0:0,0.22:60,0.7:92,0.82:120,0.98:148" data-flypast-from="0.22" data-flypast-to="0.62"
            data-frame-size="2560x1440" data-frame-size-phone="1080x1920" data-screen-from="79"
            data-screen-track="[[0.13,0.081,0.886,0.842],[0.128,0.077,0.887,0.846],[0.126,0.073,0.887,0.85],[0.124,0.069,0.888,0.854],[0.122,0.066,0.888,0.858],[0.12,0.063,0.889,0.861],[0.118,0.06,0.889,0.865],[0.116,0.058,0.89,0.868],[0.114,0.055,0.89,0.871],[0.113,0.053,0.89,0.874],[0.111,0.052,0.891,0.877],[0.109,0.05,0.891,0.88],[0.108,0.049,0.891,0.882],[0.106,0.048,0.891,0.885],[0.105,0.047,0.892,0.887],[0.103,0.047,0.892,0.889],[0.102,0.046,0.892,0.891],[0.101,0.046,0.892,0.893],[0.099,0.046,0.893,0.895],[0.098,0.046,0.893,0.897],[0.097,0.046,0.893,0.898],[0.096,0.046,0.893,0.9],[0.095,0.046,0.893,0.901],[0.094,0.046,0.893,0.902],[0.093,0.046,0.893,0.904],[0.092,0.046,0.894,0.905],[0.091,0.047,0.894,0.906],[0.09,0.047,0.894,0.906],[0.09,0.047,0.894,0.907],[0.089,0.047,0.894,0.908],[0.088,0.048,0.894,0.908],[0.088,0.048,0.894,0.909],[0.088,0.048,0.894,0.909],[0.087,0.048,0.895,0.909],[0.087,0.047,0.895,0.91],[0.087,0.047,0.895,0.91],[0.086,0.046,0.895,0.91],[0.086,0.046,0.895,0.91],[0.086,0.045,0.895,0.91],[0.086,0.044,0.895,0.91],[0.087,0.042,0.896,0.909],[0.086,0.044,0.896,0.91]]"
            data-screen-track-phone="[[0.025,0.334,0.981,0.703],[0.023,0.331,0.977,0.699],[0.021,0.328,0.973,0.696],[0.02,0.325,0.97,0.692],[0.018,0.322,0.967,0.688],[0.017,0.319,0.965,0.685],[0.016,0.317,0.963,0.681],[0.015,0.314,0.962,0.678],[0.013,0.312,0.961,0.674],[0.013,0.31,0.961,0.671],[0.012,0.308,0.961,0.667],[0.011,0.306,0.961,0.664],[0.011,0.305,0.962,0.661],[0.01,0.303,0.963,0.658],[0.009,0.302,0.965,0.655],[0.009,0.3,0.966,0.652],[0.009,0.299,0.968,0.65],[0.009,0.297,0.97,0.647],[0.009,0.296,0.972,0.645],[0.008,0.295,0.974,0.643],[0.008,0.294,0.976,0.641],[0.008,0.293,0.978,0.639],[0.008,0.292,0.981,0.637],[0.008,0.29,0.983,0.636],[0.009,0.289,0.985,0.635],[0.009,0.288,0.987,0.634],[0.009,0.287,0.989,0.633],[0.009,0.286,0.991,0.633],[0.009,0.284,0.992,0.633],[0.009,0.283,0.994,0.633],[0.009,0.282,0.995,0.633],[0.009,0.28,0.996,0.634],[0.009,0.278,0.996,0.635],[0.009,0.277,0.997,0.636],[0.009,0.275,0.997,0.638],[0.009,0.273,0.996,0.639],[0.009,0.271,0.995,0.642],[0.009,0.269,0.993,0.644],[0.009,0.266,0.992,0.647],[0.009,0.264,0.989,0.651],[0.009,0.261,0.986,0.654],[0.0,0.258,1.0,0.65],[0.0,0.255,1.0,0.654],[0.0,0.252,1.0,0.658],[0.0,0.249,1.0,0.662],[0.0,0.245,1.0,0.667],[0.0,0.241,1.0,0.672],[0.0,0.237,1.0,0.678],[0.0,0.233,1.0,0.684],[0.0,0.228,1.0,0.691],[0.0,0.222,1.0,0.698],[0.0,0.216,1.0,0.706],[0.0,0.21,1.0,0.715],[0.0,0.203,1.0,0.724],[0.0,0.196,1.0,0.733],[0.0,0.188,1.0,0.744],[0.0,0.18,1.0,0.755],[0.0,0.171,1.0,0.767],[0.0,0.161,1.0,0.78],[0.0,0.15,1.0,0.794],[0.0,0.139,1.0,0.809],[0.0,0.127,1.0,0.826],[0.0,0.114,1.0,0.843],[0.0,0.1,1.0,0.862],[0.0,0.085,1.0,0.882],[0.0,0.069,1.0,0.904],[0.0,0.051,1.0,0.928],[0.0,0.032,1.0,0.953],[0.0,0.012,1.0,0.981],[0.0,-0.01,1.0,1.01]]">
            <div className="work__sticky">
                <canvas className="work__film" data-sequence-canvas aria-hidden="true"></canvas>

                <div className="work__head container" data-enter-fade>
                    <h2 className="work__title" data-anim="lines">Selected Work</h2>
                </div>

                <div className="work__scene" data-flypast>
                    {projects.map((project, i) => (
                        <article key={project.id} className="work-card" data-flypast-card style={{ '--i': i }}>
                            <div className="work-card__bar">
                                <h3 className="work-card__title">{project.title}</h3>
                                <span className="work-card__category">{project.category}</span>
                            </div>
                            <div className="work-card__media">
                                <img
                                    src={project.image}
                                    srcSet={`${project.image.replace('.webp', '-640.webp')} 640w, ${project.image.replace('.webp', '-960.webp')} 960w, ${project.image} 1280w`}
                                    sizes="(max-width: 760px) 78vw, (max-width: 900px) 70vw, 28rem"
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
                <span className="work__veil" aria-hidden="true" data-enter-veil></span>
            </div>
        </div>
    </section>
);

export default SelectedWork;
