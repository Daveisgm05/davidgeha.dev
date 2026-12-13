import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from '../motion/engine';
import { dur, ease, stagger } from '../motion/tokens';
import HeroPortrait from './HeroPortrait';
import { HERO_BACKDROP } from './heroBackdrop';
import { mountEdge } from '../motion/edge';

// The red glasses 3D head: set both once the files are in public/3d/ (GLB with meshopt
// compression, under ~1 MB; the poster is a still of the same head). Until then the depth portrait shows.
const HERO_MODEL = null; // '/3d/david-red-glasses.glb'
const HERO_POSTER = null; // '/3d/david-red-glasses.webp'
import { ArrowUpRight, WhatsAppIcon } from './SiteHeader';
import { prefersReducedMotion } from '../lib/introGate';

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
 * Home hero: the red room. The backdrop is David's photo's light: a red lamp at the left fading
 * smoothly into the warm dark (one SVG gradient), with strands of light flowing across it (Blu
 * Edge's moving edge line, raw WebGL over the SVG; still SVG strands until it starts and wherever
 * it can't). The name runs huge across the bottom,
 * over the portrait; the intro and the two ways to reach David sit top left.
 * index.html carries the same hero as static markup, so the intro (the page's largest paint)
 * shows before any script. When React takes over, the name's words rise out of their masks,
 * the portrait settles from a slight zoom and drifts slower than the page as it scrolls away (P17).
 */
const Header = () => {
    const heroRef = useRef(null);
    const stageRef = useRef(null);
    const edgeRef = useRef(null);

    // the moving line: after load, when idle, only with a real graphics chip
    useEffect(() => mountEdge(edgeRef.current, {
        onReady: () => heroRef.current?.classList.add('is-lit'),
    }), []);

    // before the first paint of the React hero, so it starts exactly where index.html's copy stood
    useLayoutEffect(() => {
        if (prefersReducedMotion()) return; // CSS shows the final state
        const hero = heroRef.current;

        const ctx = gsap.context(() => {
            const nameWords = hero.querySelectorAll('.hero__word-inner');
            gsap.set(nameWords, { yPercent: 110 });
            gsap.set(stageRef.current, { scale: 1.04 });
            gsap.timeline({ defaults: { ease: ease.char } })
                .to(nameWords, { yPercent: 0, duration: dur.xl, stagger: stagger.line }, 0.05)
                .to(stageRef.current, { scale: 1, duration: dur.hero, ease: ease.out }, 0.1);

            // the way out: the portrait lags the page a little
            gsap.to(stageRef.current, {
                yPercent: 12, ease: 'none',
                scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
            });
        }, hero);

        return () => ctx.revert();
    }, []);

    return (
        <header className="hero" id="top" ref={heroRef}>
            <div className="hero__bg" aria-hidden="true">
                <div className="hero__backdrop-wrap" dangerouslySetInnerHTML={{ __html: HERO_BACKDROP }} />
                <canvas className="hero__edge" ref={edgeRef} />
            </div>
            <div className="hero__inner container">
                {/* The visible H1 is the name; the sr-only tail gives search engines and
                    screen readers the full "who + what + where" in the top heading. The {' '}
                    keeps "David Geha" two words in the page's text (each word is a block). */}
                <h1 className="hero__name">
                    <span className="hero__word"><span className="hero__word-inner">David</span></span>{' '}
                    <span className="hero__word"><span className="hero__word-inner">Geha</span></span>
                    <span className="sr-only"> — AI Consultant in Lebanon</span>
                </h1>

                <div className="hero__stage" ref={stageRef}>
                    <HeroPortrait className="hero__portrait" alt="David Geha" model={HERO_MODEL} poster={HERO_POSTER} />
                </div>

                <div className="hero__foot">
                    <div className="hero__intro">
                        <span className="hero__eyebrow eyebrow">AI Automation · Lebanon</span>
                        <h2 className="hero__role">AI consultant in Lebanon</h2>
                        <p className="hero__subtitle">
                            I find the repetitive work in your business and <br />
                            build agentic AI systems that run it for you — <br />
                            AI consulting and custom AI solutions for teams in Beirut and across Lebanon.
                        </p>
                        <div className="hero__actions">
                            <a href="https://wa.me/96176412978" className="hero__btn hero__btn--wa" target="_blank" rel="noopener noreferrer" data-magnetic>
                                <WhatsAppIcon /> WhatsApp David
                            </a>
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
