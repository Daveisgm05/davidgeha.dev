import React from 'react';

// The hero's strands of light as a still picture: what shows before the moving line starts
// (after load), and wherever it never does (no graphics chip, reduced motion, data saver).
// Each strand is drawn twice: wide and faint for the glow, thin and bright for the core.
const STRANDS = [
    'M-40 470 C 220 380, 430 560, 700 470 S 1180 360, 1640 450',
    'M-40 505 C 240 425, 460 590, 730 505 S 1200 400, 1640 490',
    'M-40 535 C 260 470, 470 610, 760 535 S 1220 440, 1640 525',
];

const HeroLines = () => (
    <svg className="hero__lines" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
        <defs>
            <linearGradient id="heroRim" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" style={{ stopColor: 'var(--red)' }} />
                <stop offset="0.5" style={{ stopColor: 'var(--amber)' }} />
                <stop offset="1" style={{ stopColor: 'var(--blue)' }} />
            </linearGradient>
        </defs>
        {STRANDS.map((d, i) => (
            <g key={d} stroke="url(#heroRim)" fill="none" opacity={i === 0 ? 1 : 0.45}>
                <path d={d} strokeWidth="14" opacity="0.12" />
                <path d={d} strokeWidth="1.6" />
            </g>
        ))}
    </svg>
);

export default HeroLines;
