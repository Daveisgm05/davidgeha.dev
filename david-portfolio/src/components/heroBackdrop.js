// The hero's backdrop as one SVG string, shared by Header.jsx and the static copy in index.html
// (keep them identical). Hero D, "Depth": one smooth radial gradient, the red lamp of David's
// photo glowing behind his head and fading through oxblood and maroon into the room's dark.
// Many close stops, because a dark gradient bands when its steps are far apart. No blue.
const LAMP = [
    [0, '#a52326'], [0.06, '#93201f'], [0.12, '#7f1a1a'], [0.19, '#6c1515'], [0.26, '#5a1010'],
    [0.34, '#470b0c'], [0.42, '#350709'], [0.51, '#270406'], [0.6, '#1c0103'], [0.7, '#150204'],
    [0.8, '#0e0305'], [0.9, '#0b0305'], [1, '#080406'],
];

const stops = (list) => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');

export const HERO_BACKDROP = '<svg class="hero__backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
    + '<defs>'
    + `<radialGradient id="heroLamp" gradientUnits="userSpaceOnUse" cx="800" cy="560" r="900" gradientTransform="translate(800 560) scale(1.25 0.9) translate(-800 -560)">${stops(LAMP)}</radialGradient>`
    + '</defs>'
    + '<rect width="1600" height="900" fill="url(#heroLamp)"/>'
    + '</svg>';
