import React from 'react';

// A strand of the hero's red light carried down the page (P21, scrubbed): one even line, the same red
// and the same thickness end to end, that draws itself as its section passes. Purely decorative: hidden
// from readers, no words, no links.
const SHAPES = {
    a: 'M-20 150 C 240 40, 420 220, 720 120 S 1200 20, 1460 110',
    b: 'M-20 60 C 300 200, 520 0, 820 110 S 1240 220, 1460 80',
};

const FlowLine = ({ shape = 'a' }) => (
    <div className="flowline" aria-hidden="true">
        <svg viewBox="0 0 1440 240" preserveAspectRatio="none" data-draw>
            <path d={SHAPES[shape] || SHAPES.a} className="flowline__main" />
        </svg>
    </div>
);

export default FlowLine;
