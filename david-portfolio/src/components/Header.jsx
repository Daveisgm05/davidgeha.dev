import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../motion/engine';
import { dur, ease, stagger, noGPU } from '../motion/tokens';
import { HERO_BACKDROP } from './heroBackdrop';

import { ArrowUpRight, WhatsAppButton } from './SiteHeader';
import { prefersReducedMotion } from '../lib/introGate';

// The red glasses photo, cut out (keep in step with index.html's preload and static hero).

const InstagramIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" />
    </svg>
);

const LinkedInIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.4 8.65 22 11.3 22 14.4V21h-4v-5.8c0-1.38-.02-3.16-1.93-3.16-1.93 0-2.23 1.5-2.23 3.06V21h-4z" />
    </svg>
);

const GitHubIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.85 9.73.5.1.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.79.62-3.38-1.38-3.38-1.38-.46-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.36 9.36 0 015 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.02 10.02 0 0022 12.25C22 6.58 17.52 2 12 2z" />
    </svg>
);

const socials = [
    { name: 'Instagram', href: 'https://www.instagram.com/dave.automates/', Icon: InstagramIcon },
    { name: 'LinkedIn', href: 'https://www.linkedin.com/in/david-geha/', Icon: LinkedInIcon },
    { name: 'GitHub', href: 'https://github.com/Daveisgm05', Icon: GitHubIcon },
];

/**
 * Home hero D, "Depth": the name runs huge behind David's head on one smooth red lamp
 * (an SVG gradient). Background, name, head and copy sit on separate layers that shift by
 * different amounts with the pointer (desktop), so the hero feels 3D without a 3D model.
 * On load the name opens from its centre outward as its words rise (whole words: split letters would
 * read as "D a v i d" to crawlers), and the head fades in, in place, the moment its file has arrived; on scroll the
 * name grows and fades behind, the head lags (P17) and the copy lifts out.
 * index.html carries the same hero as static markup, so the intro (the page's largest
 * paint) shows before any script; the copy itself never fades in, for the same reason.
 */
// The photo is the live site's picture at its address and alt (docs/redesign-rules.md rule 6), shown the way the
// live site shows it: where the live site draws its portrait on a canvas (a graphics chip, motion allowed) this
// is a painted box named "David Geha"; elsewhere (no GPU, reduced motion: Googlebot, the parity check) it is
// the same <img> the live site falls back to.
const plainPhoto = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || noGPU()) return true;
    try { return !document.createElement('canvas').getContext('webgl2'); } catch { return true; }
};
// Both forms choose from the same sizes as index.html's preload, so a phone downloads one 780 px file, not the 1049
const PHOTO_SRCSET = '/david_transparent-520.webp 520w, /david_transparent-780.webp 780w, /david_transparent.webp 1049w, /david_transparent-1400.webp 1400w, /david_transparent-2200.webp 2200w';
const PHOTO_SIZES = '(max-width: 760px) 100vw, 768px';
// The photo fades in once it has loaded (never half-drawn). index.html's static hero already shows it before any script
// (window.__heroIn): then this one is shown at once, decoded in the same frame, so the hand-over has no flash.
const HeroPhoto = () => {
    const [plain] = useState(plainPhoto);
    const [early] = useState(() => !!window.__heroIn);
    const ref = useRef(null);
    // a file already whole when React draws it (cached) is shown at once; otherwise its load event shows it
    useEffect(() => { const im = ref.current; if (im?.complete && im.naturalWidth) im.classList.add('is-in'); }, []);
    const pic = {
        ref, src: '/david_transparent.webp', srcSet: PHOTO_SRCSET, sizes: PHOTO_SIZES, width: '1049', height: '1399',
        fetchPriority: 'high', decoding: early ? 'sync' : 'async', onLoad: (e) => e.currentTarget.classList.add('is-in'),
    };
    const on = early ? ' is-in' : '';
    return plain
        ? <img className={`hero__portrait${on}`} {...pic} alt="David Geha" />
        : <div className="hero__portrait" role="img" aria-label="David Geha"><img className={`hero__portrait-pic${on}`} {...pic} alt="" /></div>;
};

const Header = () => {
    const heroRef = useRef(null);
    const bgRef = useRef(null);
    const nameRef = useRef(null);
    const stageRef = useRef(null);
    const footRef = useRef(null);

    // before the first paint of the React hero, so it starts exactly where index.html's copy stood
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return; // CSS shows the final state
        const hero = heroRef.current;

        const ctx = gsap.context(() => {
            const words = hero.querySelectorAll('.hero__word-inner');
            gsap.set(words, { y: 0, yPercent: 110 }); // y: 0 drops the px offset GSAP reads from the CSS mask state
            gsap.set(nameRef.current, { clipPath: 'inset(-20% 50% -20% 50%)' });
            gsap.timeline({ defaults: { ease: ease.char } })
                .to(nameRef.current, { clipPath: 'inset(-20% 0% -20% 0%)', duration: dur.hero, clearProps: 'clipPath' }, 0.05)
                .to(words, { yPercent: 0, duration: dur.xl, stagger: stagger.nameRise }, 0.05);
            // the head never moves on load: it stands where index.html drew it and only fades in as its file arrives

            // the way out: the name grows and fades behind, the head lags, the copy lifts out. Opacity, never
            // autoAlpha: visibility:hidden would drop the hero's words from what a crawler that scrolls reads.
            gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } })
                .to(nameRef.current, { scale: 1.18, opacity: 0, yPercent: -10, ease: 'none' }, 0)
                .to(stageRef.current, { yPercent: 18, ease: 'none' }, 0)
                .to(footRef.current, { yPercent: -30, opacity: 0, ease: 'none' }, 0);

            // layered depth: each layer follows the pointer by its own amount (desktop only)
            if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
                const layer = (el, k) => ({
                    k,
                    x: gsap.quickTo(el, 'x', { duration: dur.xl, ease: ease.char }),
                    y: gsap.quickTo(el, 'y', { duration: dur.xl, ease: ease.char }),
                });
                const layers = [layer(bgRef.current, -10), layer(nameRef.current, -26), layer(stageRef.current, 14), layer(footRef.current, 6)];
                const move = (e) => {
                    const px = (e.clientX / innerWidth) * 2 - 1;
                    const py = (e.clientY / innerHeight) * 2 - 1;
                    layers.forEach((l) => { l.x(px * l.k); l.y(py * l.k * 0.6); });
                };
                addEventListener('pointermove', move, { passive: true });
                return () => removeEventListener('pointermove', move);
            }
        }, hero);

        return () => ctx.revert();
    }, []);

    return (
        <header className="hero" id="top" ref={heroRef}>
            <div className="hero__bg" aria-hidden="true">
                <div className="hero__backdrop-wrap" ref={bgRef} dangerouslySetInnerHTML={{ __html: HERO_BACKDROP }} />
            </div>
            <div className="hero__inner container">
                {/* The visible H1 is the name; the sr-only tail gives search engines and
                    screen readers the full "who + what + where" in the top heading. The {' '}
                    keeps "David Geha" two words in the page's text (each word is a block). */}
                <h1 className="hero__name" ref={nameRef}>
                    <span className="hero__word"><span className="hero__word-inner">David</span></span>{' '}
                    <span className="hero__word"><span className="hero__word-inner">Geha</span></span>
                    <span className="sr-only"> — AI Consultant in Lebanon</span>
                </h1>

                <div className="hero__stage" ref={stageRef}>
                    <HeroPhoto />
                </div>

                <div className="hero__foot" ref={footRef}>
                    <div className="hero__intro">
                        <span className="hero__eyebrow eyebrow">AI Automation · Lebanon</span>
                        <h2 className="hero__role">AI consultant in Lebanon</h2>
                        <p className="hero__subtitle">
                            I find the repetitive work in your business and <br />
                            build agentic AI systems that run it for you — <br />
                            AI consulting and custom AI solutions for teams in Beirut and across Lebanon.
                        </p>
                        <div className="hero__actions">
                            <WhatsAppButton className="hero__btn hero__btn--primary" />
                            <a href="mailto:david@gehalb.com" className="hero__btn" data-magnetic>
                                Let's collaborate <ArrowUpRight />
                            </a>
                        </div>
                    </div>

                    <div className="hero__socials">
                        {socials.map((link) => { const { name, href, Icon } = link; return (
                            <a
                                key={name}
                                href={href}
                                className="hero__social"
                                aria-label={name}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <span className="hero__social-icon"><Icon /></span>
                                {name}
                            </a>
                        )})}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
