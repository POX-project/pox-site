// Behaviour only. On the live site the HTML is already in the page; in a local preview it is rendered here first.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const params = new URLSearchParams(location.search);
document.documentElement.classList.add('js');

if (!app.childElementCount) {
  try {
    const [{ render, meta }, ...data] = await Promise.all([
      import('./render.js?v=15'),
      ...['site', 'projects', 'maintainers', 'devices'].map(f => fetch(`data/${f}.json`).then(r => {
        if (!r.ok) throw new Error(`data/${f}.json: ${r.status}`);
        return r.json();
      })),
    ]);
    const D = { site: data[0], projects: data[1], maintainers: data[2], devices: data[3] };
    const page = document.body.dataset.page, id = params.get('id');
    app.innerHTML = render(page, D, { root: '', built: false }, id);
    const m = meta(page, D, id);
    document.title = m.title;
    if (m.canonical) document.head.insertAdjacentHTML('beforeend', `<link rel="canonical" href="${m.canonical}">`);
    if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (err) {
    console.error(err);
    app.innerHTML = '<p class="wrap page-head">The page data could not be loaded. Reload the page. If you opened the file directly, serve the folder instead: python3 -m http.server</p>';
  }
}

/* ---------- menu ---------- */
const header = $('.header'), menu = $('.menu');
const setMenu = open => { header.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
menu?.addEventListener('click', () => setMenu(!header.classList.contains('open')));
$('#nav')?.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && header?.classList.contains('open')) { setMenu(false); menu.focus(); } });

/* ---------- motion ---------- */
const still = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => !still.matches;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/* Headings are uncovered by the two slices. */
$$('main h2:not(.card h2), .page-head h1, .p-top h1').forEach(h => {
  const span = document.createElement('span');
  span.append(...h.childNodes);
  h.append(span);
  h.classList.add('sweep');
});
/* Everything that enters once: headings, panels, cards, rows, the footer letters. */
$$('.card,.row,.feats li,.people li,.steps li,.log details,.d-row .phone').forEach(el => {
  el.classList.add('enter');
  el.style.setProperty('--i', [...el.parentNode.children].indexOf(el) % 3);
});
const seen = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}), { rootMargin: '0px 0px -12% 0px' });
$$('.echo,.sweep,.enter,.wordmark').forEach(el => seen.observe(el));

/* A handful of slices thrown from a point. */
function burst(x, y, n = 26) {
  if (!moving()) return;
  for (let i = 0; i < n; i++) {
    const bit = document.createElement('i'), size = 10 + Math.random() * 22;
    bit.className = `bit c${i % 3}`;
    bit.style.width = `${size * .4}px`; bit.style.height = `${size * 1.6}px`;
    bit.style.left = `${x}px`; bit.style.top = `${y}px`;
    document.body.append(bit);
    const angle = -Math.PI * Math.random(), power = 120 + Math.random() * 300, dx = Math.cos(angle) * power, up = Math.sin(angle) * power, turn = Math.random() * 720 - 360;
    bit.animate([
      { transform: 'translate(-50%,-50%)', easing: 'cubic-bezier(.1,.8,.4,1)' },
      { transform: `translate(${dx * .8}px,${up}px) rotate(${turn * .6}deg)`, offset: .4, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${dx}px,${up + 640}px) rotate(${turn}deg)` },
    ], { duration: 1300 + Math.random() * 700 }).onfinish = () => bit.remove();
  }
}
const middle = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* Words of the story light up as they are read. */
const story = $('.story .big');
if (story) story.innerHTML = story.innerHTML.split(' ').map(w => `<span>${w}</span>`).join(' ');
const words = story ? $$('span', story) : [];

/* One loop drives everything tied to scroll or pointer. It sleeps when nothing changes. */
const hero = $('.hero'), pin = $('.pin'), stage = $('.stage'), text = $('.hero-text'), tape = $$('.tape p');
const layers = stage ? $$('g', stage).reverse() : []; // O, coral, mint
/* Spring offsets in logo units. The slices start behind the O, so the logo unfolds on load. */
const springs = [[190, 17, 0], [80, 12, 109], [42, 9, 220]].map(([k, c, x]) => ({ k, c, x, y: 0, vx: 0, vy: 0 }));
const aim = { x: 0, y: 0 };
let box = null, held = null, raf = 0, last = 0, tapeW = [];

function measure() {
  let fly = hero && moving();
  hero?.classList.toggle('fly', fly);
  if (fly) {
    /* On very short screens the text would not fit in one view, so the hero stays an ordinary section. */
    const t = text.getBoundingClientRect(), m = $('.hero-mark').getBoundingClientRect();
    fly = Math.max(t.bottom, m.bottom) - Math.min(t.top, m.top) <= pin.clientHeight;
    hero.classList.toggle('fly', fly);
  }
  if (fly) {
    const r = $('.hero-mark').getBoundingClientRect(), o = pin.getBoundingClientRect();
    const s = Math.min(r.width / 566, r.height / 502);
    box = { s, x: r.left - o.left + (r.width - 566 * s) / 2, y: r.top - o.top + (r.height - 502 * s) / 2, w: o.width, h: o.height, run: hero.offsetHeight - o.height };
  } else box = null;
  tapeW = tape.map(p => p.scrollWidth / 2);
  wake();
}

function heroFrame(dt) {
  const p = clamp(scrollY / box.run), zoom = clamp(p / .8);
  /* Fly through the hole in the O: exponential, so the speed feels constant. */
  const end = Math.max(box.w / 150, box.h / 285) * 1.5, s = box.s * (end / box.s) ** (zoom ** 1.25);
  const f = 1 - (1 - clamp(zoom * 1.7)) ** 2, cx = 392.5, cy = 251;
  const x = (box.x + cx * box.s) * (1 - f) + (box.w / 2) * f, y = (box.y + cy * box.s) * (1 - f) + (box.h / 2) * f;
  let busy = false;
  const calm = 1 - clamp(zoom * 2);
  springs.forEach((q, i) => {
    const lead = i ? springs[i - 1] : { x: aim.x * calm, y: aim.y * calm };
    for (let t = dt; t > 0; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120);
      q.vx += ((lead.x - q.x) * q.k - q.vx * q.c) * h; q.vy += ((lead.y - q.y) * q.k - q.vy * q.c) * h;
      q.x += q.vx * h; q.y += q.vy * h;
    }
    if (Math.abs(q.vx) + Math.abs(q.vy) + Math.abs(lead.x - q.x) + Math.abs(lead.y - q.y) > .2) busy = true;
    layers[i].setAttribute('transform', `translate(${x - (cx - q.x) * s} ${y - (cy - q.y) * s}) scale(${s})`);
  });
  const fade = clamp(1 - zoom * 3.2);
  text.style.opacity = fade;
  text.style.transform = `translateX(${-zoom * 160}px)`;
  text.style.visibility = fade ? '' : 'hidden';
  stage.style.visibility = zoom < 1 ? '' : 'hidden';
  return busy;
}

function frame(now) {
  raf = 0;
  const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60), vh = innerHeight;
  let busy = false;
  if (box && scrollY < hero.offsetTop + hero.offsetHeight) busy = heroFrame(dt);
  if (moving()) {
    if (tape.length) {
      const r = tape[0].parentNode.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) tape.forEach((p, i) => {
        const d = ((vh - r.top) * .9) % tapeW[i];
        p.style.transform = `translateX(${i ? d - tapeW[i] : -d}px)`;
      });
    }
    if (words.length) {
      const r = story.getBoundingClientRect(), n = clamp((vh * .86 - r.top) / (r.height + vh * .3)) * words.length;
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }
  } else words.forEach(w => w.classList.add('on'));
  last = busy ? now : 0;
  if (busy) wake();
}
function wake() { if (!raf) raf = requestAnimationFrame(frame); }

addEventListener('scroll', wake, { passive: true });
addEventListener('resize', measure);
still.addEventListener('change', measure);
document.fonts?.ready.then(measure);
measure();

if (stage) {
  const o = layers[0];
  addEventListener('pointermove', e => {
    if (!box) return;
    if (held) { aim.x = held.ax + (e.clientX - held.x) / box.s; aim.y = held.ay + (e.clientY - held.y) / box.s; held.far = Math.max(held.far, Math.hypot(e.clientX - held.x, e.clientY - held.y)); }
    else if (e.pointerType === 'mouse' && scrollY < innerHeight) { aim.x = (e.clientX / innerWidth - .5) * 70; aim.y = (e.clientY / innerHeight - .5) * 50; }
    else return;
    wake();
  });
  o.addEventListener('pointerdown', e => { if (!box) return; e.preventDefault(); held = { x: e.clientX, y: e.clientY, ax: aim.x, ay: aim.y, far: 0 }; stage.classList.add('held'); });
  const drop = e => {
    if (!held) return;
    if (held.far < 6 && e.type === 'pointerup') burst(e.clientX, e.clientY, 36);
    held = null; aim.x = aim.y = 0; stage.classList.remove('held'); wake();
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
}

/* Large buttons lean towards the pointer. */
if (matchMedia('(hover:hover) and (pointer:fine)').matches) $$('.btn').forEach(b => {
  b.addEventListener('pointermove', e => { if (!moving()) return; const [x, y] = middle(b); b.style.translate = `${(e.clientX - x) * .16}px ${(e.clientY - y) * .24}px`; });
  b.addEventListener('pointerleave', () => { b.style.translate = ''; });
});

/* A clicked card grows into the header of the page it opens. */
addEventListener('pageswap', e => {
  const to = e.activation?.entry?.url;
  if (!e.viewTransition || !to) return;
  const hit = $$('.card').find(c => $('a', c).href === to && !c.hidden);
  if (!hit) return;
  $$('.p-top .panel').forEach(x => { x.style.viewTransitionName = 'none'; });
  $('.card-in', hit).style.viewTransitionName = 'panel';
});
addEventListener('pageshow', e => { if (e.persisted) $$('.card-in,.p-top .panel').forEach(x => { x.style.viewTransitionName = ''; }); });

/* ---------- device picker: one open panel, the others are slices ---------- */
const devs = $$('.dev');
devs.forEach(dev => $('button', dev).addEventListener('click', () => devs.forEach(d => {
  d.classList.toggle('open', d === dev);
  $('button', d).setAttribute('aria-expanded', d === dev);
})));

/* ---------- project filters, kept in the address so a filtered list can be shared ---------- */
const grid = $('#grid');
if (grid) {
  const q = $('#q'), chips = $$('.chip'), cards = $$('.card', grid);
  const state = { device: params.get('device') || '', category: params.get('category') || '' };
  q.value = params.get('q') || '';
  const apply = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    cards.forEach(c => {
      const ok = (!state.device || c.dataset.device === state.device) && (!state.category || c.dataset.category === state.category)
        && words.every(w => c.dataset.text.includes(w));
      c.hidden = !ok; n += ok;
    });
    chips.forEach(c => c.setAttribute('aria-pressed', state[c.dataset.filter] === c.dataset.value));
    $('#count').textContent = `${n} ${n === 1 ? 'project' : 'projects'}`;
    $('#empty').hidden = n > 0;
    const next = new URLSearchParams(Object.entries({ ...state, q: q.value.trim() }).filter(([, v]) => v)).toString();
    try { history.replaceState(null, '', location.pathname + (next ? `?${next}` : '')); } catch { /* sandboxed preview */ }
  };
  /* Cards travel to their new places when a filter changes. */
  let run = 0;
  const shuffle = change => {
    cards.forEach(c => c.classList.add('in'));
    if (!document.startViewTransition || !moving()) { change(); return; }
    const mine = ++run;
    cards.forEach((c, i) => { c.style.viewTransitionName = `card-${i}`; });
    document.documentElement.classList.add('shuffle');
    document.startViewTransition(change).finished.catch(() => {}).then(() => {
      if (mine !== run) return;
      cards.forEach(c => { c.style.viewTransitionName = ''; });
      document.documentElement.classList.remove('shuffle');
    });
  };
  chips.forEach(c => c.addEventListener('click', () => shuffle(() => { state[c.dataset.filter] = c.dataset.value; apply(); })));
  q.addEventListener('input', () => { cards.forEach(c => c.classList.add('in')); apply(); });
  $('#clear').addEventListener('click', () => { state.device = state.category = q.value = ''; apply(); q.focus(); });
  apply();
}

/* ---------- copy a command ---------- */
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(b.dataset.copy);
    b.textContent = 'Copied';
    burst(...middle(b), 9);
  } catch {
    getSelection().selectAllChildren(b.previousElementSibling);
    b.textContent = 'Selected';
  }
  setTimeout(() => { b.textContent = 'Copy'; }, 1600);
}));

/* ---------- request form ---------- */
const form = $('#form');
if (form) {
  const status = $('#status'), tg = $('#tg'), send = $('[type=submit]', form), set = form.dataset;
  const fields = $$('.field', form).map(box => ({ box, input: $('input,select,textarea', box), label: $('label', box).firstChild.textContent.trim() }));
  if (params.get('device')) form.elements.device.value = params.get('device');
  const wanted = params.get('project');
  if (wanted) [...form.elements.project.options].forEach(o => { if (o.dataset.id === wanted) o.selected = true; });

  const telegram = () => {
    const lines = fields.filter(f => f.input.value.trim()).map(f => `${f.label}: ${f.input.value.trim()}`);
    return lines.length ? `${set.telegram}?text=${encodeURIComponent([set.prefix, ...lines].join('\n'))}` : set.telegram;
  };
  const check = f => {
    const bad = f.input.required && !f.input.value.trim();
    f.input.setAttribute('aria-invalid', bad);
    $('.err', f.box).hidden = !bad;
    return !bad;
  };
  const say = (text, link) => {
    status.textContent = text;
    if (link) status.insertAdjacentHTML('beforeend', ' <a target="_blank" rel="noopener noreferrer">Open Telegram with this request</a>');
    if (link) status.lastChild.href = link;
  };
  tg.href = telegram();
  form.addEventListener('input', e => {
    tg.href = telegram();
    const f = fields.find(x => x.input === e.target);
    if (f?.input.getAttribute('aria-invalid') === 'true') check(f);
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = fields.filter(f => !check(f));
    if (bad.length) { say(set.error); bad[0].input.focus(); return; }
    send.disabled = true; say('Sending your request');
    let ok = false;
    try {
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)) });
      ok = res.ok;
    } catch (err) { console.error(err); }
    send.disabled = false;
    if (ok) { form.reset(); tg.href = telegram(); say(set.success); burst(...middle(send), 60); } else say(set.fallback, telegram());
  });
}
