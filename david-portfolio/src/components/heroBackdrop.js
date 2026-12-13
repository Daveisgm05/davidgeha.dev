// The hero's backdrop as one SVG string, shared by Header.jsx and the static copy in index.html
// (scripts copy it across; keep them identical). The room from David's red glasses photo: a red
// lamp at the left whose light fades smoothly through oxblood and maroon into the warm dark,
// a faint warmth where he stands, and three still strands of light (the moving line's picture
// before it starts, and wherever it never does). No blue: the photo has none.
const STRANDS = [
    'M-40 470 C 220 380, 430 560, 700 470 S 1180 360, 1640 450',
    'M-40 505 C 240 425, 460 590, 730 505 S 1200 400, 1640 490',
    'M-40 535 C 260 470, 470 610, 760 535 S 1220 440, 1640 525',
];

// many close stops: a dark gradient bands when its steps are far apart
const LAMP = [
    [0, '#e0393b', 0.78], [0.06, '#c92c2f', 0.7], [0.13, '#a52326', 0.62], [0.21, '#7f1a1a', 0.55],
    [0.3, '#672017', 0.48], [0.4, '#4a0c0c', 0.42], [0.5, '#350709', 0.36], [0.6, '#260406', 0.3],
    [0.7, '#1c0103', 0.23], [0.8, '#140204', 0.15], [0.9, '#0e0305', 0.07], [1, '#080406', 0],
];

const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');

export const HERO_BACKDROP = '<svg class="hero__backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
    + '<defs>'
    + `<radialGradient id="heroLamp" gradientUnits="userSpaceOnUse" cx="-120" cy="560" r="1500" gradientTransform="translate(-120 560) scale(1 0.72) translate(120 -560)">${stops(LAMP)}</radialGradient>`
    + '<radialGradient id="heroWarm" gradientUnits="userSpaceOnUse" cx="1060" cy="430" r="620">'
    + stops([[0, '#d8843f', 0.09], [0.35, '#a95e38', 0.05], [0.7, '#672017', 0.02], [1, '#080406', 0]])
    + '</radialGradient>'
    + '<linearGradient id="heroDark" x1="0" x2="1" y1="0" y2="0">'
    + stops([[0, '#080406', 0], [0.55, '#080406', 0], [0.8, '#080406', 0.35], [1, '#080406', 0.7]])
    + '</linearGradient>'
    + '<linearGradient id="heroRim" x1="0" x2="1" y1="0" y2="0">'
    + stops([[0, '#f14b4e', 0.9], [0.4, '#e8603f', 1], [0.62, '#d8843f', 0.95], [0.85, '#e4bbad', 0.5], [1, '#e4bbad', 0.15]])
    + '</linearGradient>'
    + '</defs>'
    + '<rect width="1600" height="900" fill="#080406"/>'
    + '<rect width="1600" height="900" fill="url(#heroLamp)"/>'
    + '<rect width="1600" height="900" fill="url(#heroWarm)"/>'
    + '<rect width="1600" height="900" fill="url(#heroDark)"/>'
    + '<g class="hero__strands" fill="none" stroke="url(#heroRim)">'
    + STRANDS.map((d, i) => `<g opacity="${i === 0 ? 1 : 0.45}"><path d="${d}" stroke-width="14" opacity="0.12"/><path d="${d}" stroke-width="1.6"/></g>`).join('')
    + '</g></svg>';
