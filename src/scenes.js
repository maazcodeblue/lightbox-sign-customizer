// Built-in preview backgrounds: places where lightboxes are commonly installed.
// Each scene is drawn as an SVG (1600x1000) so it scales cleanly and needs no image files.

const W = 1600;
const H = 1000;

const svg = body => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + body + '</svg>',
);

const noise = (id, freq, octaves = 3, seed = 4) =>
  '<filter id="' + id + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + freq +
  '" numOctaves="' + octaves + '" seed="' + seed + '"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 0"/></filter>';

const vignette = '<radialGradient id="vg" cx="50%" cy="48%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>' ;
const vignetteRect = '<rect width="' + W + '" height="' + H + '" fill="url(#vg)"/>';

function storefront() {
  const windowGlass = x => '<g><rect x="' + x + '" y="470" width="420" height="330" rx="6" fill="#2a211b"/>' +
    '<rect x="' + (x + 14) + '" y="484" width="392" height="302" fill="url(#shopglow)"/>' +
    '<rect x="' + (x + 14) + '" y="484" width="392" height="302" fill="url(#glassshine)"/>' +
    '<rect x="' + (x + 205) + '" y="484" width="10" height="302" fill="#2a211b"/>' +
    '<rect x="' + (x - 14) + '" y="800" width="448" height="22" rx="4" fill="#9c8d79"/></g>';
  return svg(
    '<defs>' + noise('n', '.9', 2) + vignette +
    '<linearGradient id="wallg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9cdbb"/><stop offset="1" stop-color="#c2b49e"/></linearGradient>' +
    '<linearGradient id="shopglow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2ad"/><stop offset="1" stop-color="#b9783a"/></linearGradient>' +
    '<linearGradient id="glassshine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity=".1"/></linearGradient>' +
    '<linearGradient id="walk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d8a84"/><stop offset="1" stop-color="#6c6a66"/></linearGradient></defs>' +
    '<rect width="1600" height="1000" fill="url(#wallg)"/><rect width="1600" height="1000" filter="url(#n)" opacity=".16"/>' +
    '<rect width="1600" height="80" fill="#8a7a68"/><rect y="80" width="1600" height="14" fill="#6f6152"/>' +
    '<rect x="0" y="94" width="1600" height="6" fill="#00000022"/>' +
    windowGlass(130) + windowGlass(1050) +
    '<rect x="690" y="440" width="220" height="410" rx="6" fill="#241c17"/>' +
    '<rect x="708" y="458" width="184" height="392" fill="url(#shopglow)"/><rect x="708" y="458" width="184" height="392" fill="url(#glassshine)"/>' +
    '<rect x="796" y="458" width="8" height="392" fill="#241c17"/><rect x="760" y="640" width="12" height="70" rx="6" fill="#d9c9a8"/><rect x="828" y="640" width="12" height="70" rx="6" fill="#d9c9a8"/>' +
    '<rect x="0" y="850" width="1600" height="150" fill="url(#walk)"/>' +
    '<g stroke="#00000030" stroke-width="3"><path d="M0 905H1600M0 962H1600M260 850v150M620 850v150M1000 850v150M1380 850v150"/></g>' +
    '<rect x="0" y="846" width="1600" height="8" fill="#5e5c58"/>' + vignetteRect,
  );
}

function window_() {
  const lights = [[180, 250, 70], [420, 330, 90], [760, 220, 60], [1020, 320, 100], [1300, 240, 80], [1480, 380, 70], [600, 460, 80], [1160, 520, 90]]
    .map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#ffc974" opacity=".55" filter="url(#blur)"/>').join('');
  return svg(
    '<defs><filter id="blur"><feGaussianBlur stdDeviation="28"/></filter>' + vignette +
    '<linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e2218"/><stop offset="1" stop-color="#150f0b"/></linearGradient>' +
    '<linearGradient id="streak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<rect width="1600" height="1000" fill="url(#room)"/>' + lights +
    '<g fill="#3a2a1c"><rect x="60" y="610" width="440" height="14"/><rect x="60" y="760" width="440" height="14"/><rect x="1100" y="640" width="440" height="14"/><rect x="1100" y="790" width="440" height="14"/></g>' +
    '<g fill="#6b4c2f" opacity=".8"><rect x="90" y="540" width="60" height="70"/><rect x="170" y="560" width="50" height="50"/><rect x="250" y="520" width="70" height="90"/><rect x="1140" y="570" width="70" height="70"/><rect x="1240" y="550" width="60" height="90"/></g>' +
    '<polygon points="320,0 560,0 280,1000 40,1000" fill="url(#streak)"/><polygon points="1000,0 1180,0 900,1000 720,1000" fill="url(#streak)"/>' +
    '<g fill="#101010"><rect width="1600" height="46"/><rect y="954" width="1600" height="46"/><rect width="46" height="1000"/><rect x="1554" width="46" height="1000"/><rect x="777" width="46" height="1000"/></g>' +
    '<rect y="860" width="1600" height="140" fill="#1b1816"/><rect y="860" width="1600" height="10" fill="#2c2825"/>' + vignetteRect,
  );
}

function road() {
  const pole = '<rect x="778" y="360" width="44" height="430" fill="url(#steel)"/><rect x="750" y="770" width="100" height="40" rx="4" fill="#6e7378"/>';
  const lamp = x => '<g><rect x="' + (x - 6) + '" y="330" width="12" height="470" fill="#3b3f46"/><path d="M' + x + ' 336 q60 -24 118 0" stroke="#3b3f46" stroke-width="10" fill="none"/><ellipse cx="' + (x + 112) + '" cy="342" rx="22" ry="8" fill="#ffe7b0"/><ellipse cx="' + (x + 112) + '" cy="380" rx="50" ry="40" fill="#ffe7b0" opacity=".16"/></g>';
  const hills = '<path d="M0 610 C 200 520 360 560 520 590 S 840 520 1000 570 S 1380 520 1600 590 V700 H0Z" fill="#4c5d7d" opacity=".8"/><path d="M0 650 C 220 590 420 640 640 620 S 1100 580 1300 630 S 1500 620 1600 640 V720 H0Z" fill="#3a4a66"/>';
  const trees = [90, 260, 1330, 1500].map((x, i) => '<ellipse cx="' + x + '" cy="' + (680 - (i % 2) * 20) + '" rx="62" ry="86" fill="#26352f"/>').join('');
  return svg(
    '<defs>' + vignette +
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#31507f"/><stop offset=".55" stop-color="#e58a8c"/><stop offset="1" stop-color="#ffc27a"/></linearGradient>' +
    '<linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b6068"/><stop offset=".45" stop-color="#b6bbc2"/><stop offset="1" stop-color="#4f545b"/></linearGradient>' +
    '<linearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d44"/><stop offset="1" stop-color="#26282d"/></linearGradient></defs>' +
    '<rect width="1600" height="1000" fill="url(#sky)"/><circle cx="1210" cy="560" r="120" fill="#fff0c4" opacity=".55"/>' + hills + trees +
    '<rect y="700" width="1600" height="90" fill="#4a5a3a"/><rect y="700" width="1600" height="16" fill="#5d6e49"/>' +
    '<rect y="790" width="1600" height="210" fill="url(#asphalt)"/><rect y="784" width="1600" height="12" fill="#a3a39c"/>' +
    '<g fill="#f2d66b"><rect x="40" y="890" width="150" height="10"/><rect x="290" y="890" width="150" height="10"/><rect x="540" y="890" width="150" height="10"/><rect x="790" y="890" width="150" height="10"/><rect x="1040" y="890" width="150" height="10"/><rect x="1290" y="890" width="150" height="10"/></g>' +
    '<rect y="960" width="1600" height="8" fill="#e8e8e8" opacity=".75"/>' + lamp(210) + lamp(1250) + pole + vignetteRect,
  );
}

function street() {
  const bricks = '<pattern id="br" width="64" height="32" patternUnits="userSpaceOnUse"><rect width="64" height="32" fill="#6a3f37"/><path d="M0 .5H64M0 16.5H64M32 0V16M0 16V32M64 16V32" stroke="#3d2420" stroke-width="2"/></pattern>';
  const win = (x, y) => '<g><rect x="' + x + '" y="' + y + '" width="150" height="190" fill="#21262e"/><rect x="' + (x + 10) + '" y="' + (y + 10) + '" width="130" height="170" fill="#f5c76a" opacity=".9"/><rect x="' + (x + 72) + '" y="' + (y + 10) + '" width="6" height="170" fill="#21262e"/><rect x="' + (x + 10) + '" y="' + (y + 92) + '" width="130" height="6" fill="#21262e"/><rect x="' + (x - 10) + '" y="' + (y + 190) + '" width="170" height="14" fill="#8f8a82"/></g>';
  return svg(
    '<defs>' + noise('n', '.7', 2) + vignette + bricks +
    '<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2540"/><stop offset="1" stop-color="#6a4a62"/></linearGradient>' +
    '<linearGradient id="wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2d36"/><stop offset="1" stop-color="#15161b"/></linearGradient>' +
    '<linearGradient id="shop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd58f"/><stop offset="1" stop-color="#a86a35"/></linearGradient></defs>' +
    '<rect width="1600" height="1000" fill="url(#dusk)"/><rect width="1600" height="780" fill="url(#br)"/><rect width="1600" height="780" filter="url(#n)" opacity=".2"/>' +
    '<rect width="1600" height="60" fill="#3d2420"/><rect y="60" width="1600" height="10" fill="#241513"/>' +
    win(90, 120) + win(300, 120) + win(1150, 120) + win(1360, 120) + win(90, 460) + win(1360, 460) +
    '<rect x="560" y="420" width="480" height="360" fill="#14171c"/><rect x="580" y="440" width="190" height="340" fill="url(#shop)"/><rect x="830" y="440" width="190" height="340" fill="url(#shop)"/>' +
    '<rect x="780" y="440" width="40" height="340" fill="#14171c"/><rect x="545" y="402" width="510" height="22" fill="#14171c"/>' +
    '<rect y="780" width="1600" height="80" fill="#6d6b69"/><rect y="780" width="1600" height="10" fill="#8e8c89"/>' +
    '<rect y="860" width="1600" height="140" fill="url(#wet)"/>' +
    '<g opacity=".28"><rect x="580" y="868" width="190" height="110" fill="#ffd58f"/><rect x="830" y="868" width="190" height="110" fill="#ffd58f"/></g>' +
    '<g fill="#e8e0cf" opacity=".5"><rect x="120" y="925" width="150" height="8"/><rect x="520" y="925" width="150" height="8"/><rect x="920" y="925" width="150" height="8"/><rect x="1320" y="925" width="150" height="8"/></g>' + vignetteRect,
  );
}

function wood() {
  const slats = Array.from({ length: 32 }, (_, i) => '<rect x="' + i * 50 + '" width="46" height="1000" fill="' + (i % 3 === 0 ? '#74492d' : i % 3 === 1 ? '#6a4128' : '#7c5233') + '"/>').join('');
  return svg(
    '<defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55 .012" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .05  0 0 0 0 .02  0 0 0 1.1 -.2"/></filter>' + vignette +
    '<linearGradient id="slatlight" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".15" stop-color="#fff" stop-opacity=".07"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>' +
    '<pattern id="sl" width="50" height="1000" patternUnits="userSpaceOnUse"><rect width="50" height="1000" fill="url(#slatlight)"/></pattern></defs>' +
    '<rect width="1600" height="1000" fill="#3a2414"/>' + slats + '<rect width="1600" height="1000" filter="url(#grain)" opacity=".55"/><rect width="1600" height="1000" fill="url(#sl)"/>' +
    '<rect y="930" width="1600" height="70" fill="#1d130b"/>' + vignetteRect,
  );
}

function concrete() {
  const seams = '<path d="M0 500H1600M533 0V1000M1066 0V1000" stroke="#2c2c2a" stroke-opacity=".55" stroke-width="5"/>';
  const holes = [0, 1, 2].flatMap(c => [0, 1].flatMap(r => [90, 440].flatMap(dx => [100, 400].map(dy => [c * 533 + dx, r * 500 + dy]))));
  return svg(
    '<defs><filter id="cn" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="5" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .35  0 0 0 0 .34  0 0 0 1.4 -.35"/></filter>' +
    '<filter id="cf" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .7 0"/></filter>' + vignette + '</defs>' +
    '<rect width="1600" height="1000" fill="#a3a29d"/><rect width="1600" height="1000" filter="url(#cn)" opacity=".9"/><rect width="1600" height="1000" filter="url(#cf)" opacity=".2"/>' + seams +
    holes.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#4d4d4a" opacity=".75"/>').join('') + vignetteRect,
  );
}

function reception() {
  return svg(
    '<defs>' + noise('n', '.8', 2, 11) + vignette +
    '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f3ee"/><stop offset="1" stop-color="#e5e0d8"/></linearGradient>' +
    '<radialGradient id="dl" cx="50%" cy="0%" r="70%"><stop offset="0" stop-color="#fff3d8" stop-opacity=".85"/><stop offset="1" stop-color="#fff3d8" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d6544"/><stop offset="1" stop-color="#6f4b2e"/></linearGradient></defs>' +
    '<rect width="1600" height="1000" fill="url(#wall)"/><rect width="1600" height="1000" filter="url(#n)" opacity=".07"/>' +
    [160, 560, 1040, 1440].map(x => '<ellipse cx="' + x + '" cy="0" rx="240" ry="520" fill="url(#dl)"/>').join('') +
    '<rect y="700" width="1600" height="30" fill="#d4cec4"/><rect y="730" width="1600" height="270" fill="#a79a89"/>' +
    '<rect x="220" y="740" width="1160" height="44" rx="6" fill="url(#top)"/><rect x="240" y="784" width="1120" height="216" fill="#f2efe9"/><rect x="240" y="784" width="1120" height="12" fill="#00000018"/>' +
    '<g fill="#e6e1d7"><rect x="270" y="820" width="320" height="150" rx="4"/><rect x="640" y="820" width="320" height="150" rx="4"/><rect x="1010" y="820" width="320" height="150" rx="4"/></g>' +
    '<g><rect x="1480" y="620" width="60" height="110" rx="6" fill="#7b5a41"/><g fill="#3f7a4e"><ellipse cx="1510" cy="560" rx="26" ry="80" transform="rotate(-18 1510 600)"/><ellipse cx="1510" cy="540" rx="26" ry="88"/><ellipse cx="1510" cy="560" rx="26" ry="80" transform="rotate(18 1510 600)"/></g></g>' + vignetteRect,
  );
}

function marble() {
  const lines = [400, 800, 1200].map(x => '<rect x="' + (x - 3) + '" width="6" height="800" fill="#c8a861"/>').join('');
  return svg(
    '<defs><filter id="mv" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency=".004 .011" numOctaves="5" seed="12"/><feColorMatrix values="0 0 0 0 .38  0 0 0 0 .38  0 0 0 0 .4  -2.2 0 0 0 1.05"/></filter>' + vignette +
    '<linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bdb6aa"/><stop offset="1" stop-color="#8c857a"/></linearGradient>' +
    '<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<rect width="1600" height="1000" fill="#ece8e2"/><rect width="1600" height="800" filter="url(#mv)" opacity=".75"/>' + lines +
    '<rect width="1600" height="800" fill="url(#sheen)"/>' +
    '<rect y="800" width="1600" height="22" fill="#c8a861"/><rect y="822" width="1600" height="178" fill="url(#fl)"/>' +
    '<g stroke="#00000022" stroke-width="3"><path d="M0 900H1600M300 822L120 1000M800 822V1000M1300 822L1480 1000"/></g>' +
    '<rect y="822" width="1600" height="60" fill="#fff" opacity=".1"/>' + vignetteRect,
  );
}

function living() {
  return svg(
    '<defs>' + noise('n', '.8', 2, 5) + vignette +
    '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcd2c5"/><stop offset="1" stop-color="#c9bdad"/></linearGradient>' +
    '<radialGradient id="lamp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd48a" stop-opacity=".8"/><stop offset="1" stop-color="#ffd48a" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b6a4b"/><stop offset="1" stop-color="#5e4530"/></linearGradient></defs>' +
    '<rect width="1600" height="1000" fill="url(#wall)"/><rect width="1600" height="1000" filter="url(#n)" opacity=".06"/>' +
    '<rect y="840" width="1600" height="160" fill="url(#floor)"/><rect y="826" width="1600" height="16" fill="#f3eee6"/>' +
    '<g stroke="#00000028" stroke-width="3"><path d="M0 900H1600M0 960H1600"/></g>' +
    '<rect x="1130" y="190" width="220" height="280" fill="#2b2b2b"/><rect x="1146" y="206" width="188" height="248" fill="#c98a5c"/><circle cx="1240" cy="300" r="52" fill="#f1d9a8"/><rect x="1146" y="380" width="188" height="74" fill="#6f8f86"/>' +
    '<rect x="1360" y="420" width="10" height="410" fill="#2c2c2c"/><path d="M1318 420 h104 l-26 -64 h-52z" fill="#f3e4c6"/><circle cx="1366" cy="420" r="150" fill="url(#lamp)"/>' +
    '<rect x="180" y="760" width="30" height="70" fill="#8a6246"/><g fill="#3f7a4e"><ellipse cx="195" cy="690" rx="30" ry="84" transform="rotate(-24 195 730)"/><ellipse cx="195" cy="672" rx="30" ry="92"/><ellipse cx="195" cy="690" rx="30" ry="84" transform="rotate(24 195 730)"/></g>' +
    '<rect x="330" y="640" width="940" height="200" rx="44" fill="#2f5a5c"/><rect x="300" y="690" width="90" height="150" rx="34" fill="#264b4d"/><rect x="1210" y="690" width="90" height="150" rx="34" fill="#264b4d"/>' +
    '<rect x="330" y="716" width="940" height="26" fill="#00000026"/>' +
    '<rect x="420" y="618" width="170" height="130" rx="22" fill="#d9b36a"/><rect x="1010" y="618" width="170" height="130" rx="22" fill="#c9694f"/><rect x="620" y="634" width="150" height="112" rx="20" fill="#e9e1d2"/>' +
    '<rect x="360" y="840" width="26" height="44" fill="#1c1c1c"/><rect x="1214" y="840" width="26" height="44" fill="#1c1c1c"/>' + vignetteRect,
  );
}

export const scenes = [
  { id: 'storefront', name: 'Storefront', group: 'Shops', make: storefront, position: { x: 50, y: 26 }, zoom: 55 },
  { id: 'window', name: 'Shop window', group: 'Shops', make: window_, position: { x: 50, y: 47 }, zoom: 70 },
  { id: 'street', name: 'City street', group: 'Outdoor', make: street, position: { x: 50, y: 25 }, zoom: 60 },
  { id: 'road', name: 'Roadside pole', group: 'Outdoor', make: road, position: { x: 50, y: 30 }, zoom: 60 },
  { id: 'wood', name: 'Wood slats', group: 'Interior', make: wood, position: { x: 50, y: 46 }, zoom: 100 },
  { id: 'concrete', name: 'Concrete', group: 'Interior', make: concrete, position: { x: 50, y: 46 }, zoom: 100 },
  { id: 'reception', name: 'Reception', group: 'Interior', make: reception, position: { x: 50, y: 36 }, zoom: 80 },
  { id: 'marble', name: 'Marble lobby', group: 'Interior', make: marble, position: { x: 50, y: 38 }, zoom: 85 },
  { id: 'living', name: 'Living room', group: 'Home', make: living, position: { x: 50, y: 30 }, zoom: 60 },
];

const cache = new Map();

// Returns the scene in the same shape the preview already uses for a customer photo.
export function getScene(id) {
  const base = scenes.find(scene => scene.id === id);
  if (!base) return null;
  if (!cache.has(id)) cache.set(id, base.make());
  return { id, name: base.name, source: cache.get(id), ratio: W / H, position: base.position, zoom: base.zoom, preset: true };
}
