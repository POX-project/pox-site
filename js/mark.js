/* The POX mark, drawn from the same geometry and motion as brand/boot/mark.py. Change both together. */
(() => {
const CY = 1229.4, HALF = 617.9, FPS = 60;
const clamp = u => Math.max(0, Math.min(1, u));
const ease = (u, p = 3.2) => (u = clamp(u), u < .5 ? .5 * (2 * u) ** p : 1 - .5 * (2 - 2 * u) ** p);
const edges = h => [CY - HALF * h, CY + HALF * h, Math.min(1, 2 * HALF * h / 420)];
const d = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
function bar(x, h) {
  const [t, b, k] = edges(h);
  return d([[x + 162.3 * k, t], [x + 212.05, t], [x + 212.05, b], [x + 162.4 * k, b], [x, b - 236.7 * k], [x, t + 170.8 * k]]);
}
function ring(s, h) {
  const [t, b, k] = edges(h), L = 1071.5, dx = 638.8 * s, r = 1 - s, mix = (a, c) => a + (c - a) * s;
  const outer = d([[L + 164.2 * k, t], [mix(1766.69, 1283.55), t], [1922.36 - dx, t + 236.65 * k * r], [1922.36 - dx, b - 169.7 * k * r],
    [mix(1761.44, 1283.55), b], [L + 160.4 * k, b], [L, b - 236.8 * k], [L, t + 169.5 * k]]);
  const lo = 1284.76, hi = 1708.5 - dx;
  if (hi <= lo || t + 199.5 >= CY) return outer;
  const up = o => Math.min(CY, t + o), dn = o => Math.max(CY, b - o);
  const cuts = (a, c) => (c -= dx, a < c ? [a, c] : [(lo + hi) / 2, (lo + hi) / 2]);
  const [tl, tr] = cuts(1316.74, 1657.65), [bl, br] = cuts(1336.11, 1674.93);
  return outer + d([[lo, up(235.1)], [lo, dn(275.7)], [bl, dn(199.8)], [br, dn(199.8)], [hi, dn(235.2)], [hi, up(275.5)], [tr, up(199.5)], [tl, up(199.5)]]);
}
const pulse = u => u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 * (Math.cos(Math.PI * u) + .42) : 0;
const wave = f => [20, 10, 0].map(o => 1 - .66 * pulse((f - o) / 57));
const pose = (svg, s, h) => {
  const [a, b, o] = svg.querySelectorAll('path');
  a.setAttribute('d', bar(531.5, h[0])); b.setAttribute('d', bar(803.5, h[1])); o.setAttribute('d', ring(s, h[2]));
  svg.firstElementChild.setAttribute('transform', `translate(${(319.4 * s).toFixed(1)} 0)`);
};
const REST = [1, 1, 1], IN = 60, LOOP = 78, OUT = 40;
/* logo > three bars > pulse > logo */
function play(svg, loops = 1) {
  if (svg.dataset.busy || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  svg.dataset.busy = 1;
  const t0 = performance.now(), end = IN + LOOP * loops;
  requestAnimationFrame(function tick(t) {
    const f = Math.max(0, (t - t0) / 1000 * FPS);
    if (f < IN) pose(svg, ease((f - 8) / 50) - .05 * Math.sin(Math.PI * clamp(f / 20)) ** 2, REST);
    else if (f < end) pose(svg, 1, wave((f - IN) % LOOP));
    else if (f < end + OUT) pose(svg, 1 - ease((f - end) / 38), REST);
    else { pose(svg, 0, REST); delete svg.dataset.busy; return; }
    requestAnimationFrame(tick);
  });
}
const svg = (cls = '', label = '') => `<svg class="mark ${cls}" viewBox="531 580 1392 1299" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><g>
  <path class="m1" d="${bar(531.5, 1)}"/><path class="m2" d="${bar(803.5, 1)}"/><path class="m3" fill-rule="evenodd" d="${ring(0, 1)}"/></g></svg>`;

/* A cover for projects without a picture: bars and O's in an order that belongs to that project only. */
const PAL = { Kernel: ['#00E599', '#030164', '#F5F7FD'], Recovery: ['#F5F7FD', '#FF4B3E', '#030164'], Vendor: ['#F5F7FD', '#030164', '#00E599'], Docs: ['#F5F7FD', '#00E599', '#030164'], Overlay: ['#00E599', '#F5F7FD', '#030164'] };
function cover(id, category) {
  let n = 2166136261; for (const c of id) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
  const rnd = () => (n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0, (n >>> 8) / 16777216);
  const [bg, a, b] = PAL[category] || ['#FF4B3E', '#F5F7FD', '#030164'];
  let x = 250, out = '', o = 2 + Math.floor(rnd() * 5), i = 0;
  while (x + 212 <= 2640) {
    const h = .42 + rnd() * .58, col = rnd() < .5 ? a : b;
    if (i++ === o && x + 851 <= 2640) { out += `<path fill="${b}" fill-rule="evenodd" transform="translate(${x - 1071.5} 0)" d="${ring(0, 1)}"/>`; x += 911; o += 5; }
    else { out += `<path fill="${col}" d="${bar(x, h)}"/>`; x += 272; }
  }
  return `<svg class="art" viewBox="0 329 2880 1800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect y="-2000" width="2880" height="6000" fill="${bg}"/>${out}</svg>`;
}
window.PoxMark = { svg, play, cover };
})();
