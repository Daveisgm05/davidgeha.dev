import React, { useId } from 'react';

// A strand of the hero's rim light carried down the page (Blu Edge P21, scrubbed): it draws itself
// as its section passes. Purely decorative: hidden from readers, no words, no links.
const SHAPES = {
    a: ['M-20 150 C 240 40, 420 220, 720 120 S 1200 20, 1460 110', 'M-20 170 C 260 70, 460 230, 740 140 S 1220 50, 1460 140'],
    b: ['M-20 60 C 300 200, 520 0, 820 110 S 1240 220, 1460 80', 'M-20 85 C 320 215, 540 25, 840 130 S 1250 235, 1460 105'],
};

const FlowLine = ({ shape = 'a' }) => {
    const id = useId().replace(/:/g, '');
    const [main, echo] = SHAPES[shape] || SHAPES.a;
    return (
        <div className="flowline" aria-hidden="true">
            <svg viewBox="0 0 1440 240" preserveAspectRatio="none" data-draw>
                <defs>
                    <linearGradient id={`fl${id}`} x1="0" x2="1" y1="0" y2="0">
                        <stop offset="0" style={{ stopColor: 'var(--red)' }} />
                        <stop offset="0.35" style={{ stopColor: 'var(--coral)' }} />
                        <stop offset="0.7" style={{ stopColor: 'var(--amber)' }} />
                        <stop offset="1" style={{ stopColor: 'var(--rose)', stopOpacity: 0.3 }} />
                    </linearGradient>
                </defs>
                <path d={main} stroke={`url(#fl${id})`} className="flowline__main" />
                <path d={echo} stroke={`url(#fl${id})`} className="flowline__echo" />
            </svg>
        </div>
    );
};

export default FlowLine;
