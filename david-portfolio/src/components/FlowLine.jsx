import React from 'react';

// A ribbon of the hero's red light running down behind a section's content (About's statement): one thick band with round ends that runs mostly
// downward, loops over itself once and leaves at the bottom. Its width and draw-on follow the Blu Edge build's
// ribbon (half-width 0.008 of the viewport diagonal, doubling towards 540 px wide; drawn on with the scroll from
// when the section's top is at 40% of the screen, over 1.3 screens, eased in and out); the path itself is this
// site's own. Laid out and drawn by engine.js → [data-ribbon]. Purely decorative: hidden from readers, no words.
const FlowLine = ({ shape = 'a' }) => (
    <div className={`flowline flowline--${shape}`} aria-hidden="true" data-ribbon={shape}>
        <svg fill="none">
            <defs>
                <linearGradient id={`ribbon-${shape}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#7d1016" />
                    <stop offset="0.55" stopColor="#d93134" />
                    <stop offset="1" stopColor="#ff6b6e" />
                </linearGradient>
            </defs>
            <path stroke={`url(#ribbon-${shape})`} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    </div>
);

export default FlowLine;
