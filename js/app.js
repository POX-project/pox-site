(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const getJSON = u => fetch(`${u}?v=${Date.now()}`).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
const page = document.body.dataset.page, home = page === 'home';
const link = t => (t.startsWith('#') && !home) ? 'index.html' + t : t;
const isExt = u => /^https?:/.test(u);
const socialUrl = value => {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
};
const chars = (s, cls = 'c') => [...s].map((c, i) => `<span class="${cls}" style="--i:${i}" aria-hidden="true">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');
const ini = s => [...String(s).trim()][0] || '';
const chipsHtml = a => a.map((x, j) => `<span class="chip" style="--i:${j}">${esc(x)}</span>`).join('');
/* image container: shows a placeholder letter until/unless the image loads */
const box = (src, alt, label, cls = '') =>
  `<figure class="ph ${cls}">${label ? `<span class="ph-i">${esc(label)}</span>` : ''}${src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" onerror="this.remove()">` : ''}</figure>`;
const coverBox = (p, cls = '') => p.image ? box(p.image, p.name, ini(p.name), cls) : `<figure class="ph ${cls}">${PoxMark.cover(p.id, p.category)}</figure>`;
const projectUrl = p => `project.html?id=${encodeURIComponent(p.id)}`;
const getMaintainers = (p, maintainers = []) => {
  const names = Array.isArray(p.maintainers) ? p.maintainers
    : p.maintainer ? [p.maintainer] : [];
  return names.map(n => {
    const m = (maintainers || []).find(x => (x.name || '').toLowerCase() === String(n).toLowerCase());
    if (m) {
      const gh = (m.socials || []).find(s => (s.label || '').toLowerCase() === 'github')?.url || 'https://github.com/POX-project';
      return { name: m.name, image: m.image, github: gh };
    }
    return { name: n, image: 'assets/maintainers/poxlogo.png', github: 'https://github.com/POX-project' };
  });
};
const maintainerBadgesHtml = (p, maintainers = [], sm = false) => {
  const list = getMaintainers(p, maintainers);
  if (!list.length) return '';
  return `<div class="p-m-list">${list.map(m => `
    <a class="p-m-link${sm ? ' sm' : ''}" href="${esc(m.github)}" target="_blank" rel="noopener noreferrer" title="View ${esc(m.name)} on GitHub">
      <img class="p-m-pfp" src="${esc(m.image)}" alt="${esc(m.name)}" loading="lazy">
      <span class="p-m-name">${esc(m.name)}</span>
      ${sm ? '' : '<span class="p-m-arr" aria-hidden="true">↗</span>'}
    </a>`).join('')}</div>`;
};
const maintainerRowHtml = (p, maintainers, label = 'Maintainer') => {
  const list = getMaintainers(p, maintainers);
  if (!list.length) return '';
  return `<div class="p-maintainer-row rv">
    <span class="p-m-label">${esc(label)}:</span>
    ${maintainerBadgesHtml(p, maintainers)}
  </div>`;
};
let D, words = [], ticking = false, lastWordCount = -1;

/* ---------- helpers ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: .15 });
const watch = (root = document) => $$('.rv', root).forEach(el => io.observe(el));
const setTheme = t => { if (t && document.body.dataset.theme !== t) document.body.dataset.theme = t; };

function type(el, text) {
  if (reduce) { el.textContent = text; el.classList.add('done'); return; }
  let i = 0;
  setTimeout(function t() {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) setTimeout(t, 45);
    else setTimeout(() => el.classList.add('done'), 1800);
  }, 1300);
}

/* ---------- header + footer (every page) ---------- */
function ctaAttrs(a, c) {
  a.textContent = c.label; a.href = c.url;
  if (isExt(c.url)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
}

function renderChrome(site) {
  $('#logo').innerHTML = PoxMark.svg();
  $('#brand').addEventListener('pointerenter', () => PoxMark.play($('#logo svg')));
  $('#brandName').textContent = site.name;
  $('#brand').href = link('#home');
  $('#links').innerHTML = site.navigation.map(n => `<a class="nav-link" href="${esc(link(n.target))}">${esc(n.label)}</a>`).join('');
  ctaAttrs($('#ctaRequest'), site.ctas.request);
  ctaAttrs($('#ctaDonation'), site.ctas.donation);
  const toggle = $('.nav-toggle'), header = $('#header');
  const closeMenu = () => {
    header.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
  };
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  $('#links').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('menu-open')) { closeMenu(); toggle.focus(); }
  });
  document.addEventListener('click', e => { if (!header.contains(e.target)) closeMenu(); });
  matchMedia('(max-width: 900px)').addEventListener('change', closeMenu);
  if (page === 'devices') {
    const deviceLink = $('.nav-link[href="index.html#devices"]');
    if (deviceLink) { deviceLink.href = 'devices.html'; deviceLink.classList.add('active'); deviceLink.setAttribute('aria-current', 'page'); }
  } else if (page === 'projects') {
    const projLink = $('.nav-link[href="index.html#projects"]');
    if (projLink) { projLink.href = 'projects.html'; projLink.classList.add('active'); projLink.setAttribute('aria-current', 'page'); }
  }

  const rq = site.ctas.request, dn = site.ctas.donation;
  const ea = u => isExt(u) ? ' target="_blank" rel="noopener noreferrer"' : '';
  $('#footer').innerHTML = `<div class="wrap">
    <div class="f-top">
      <p class="f-sub rv">${esc(site.subtitle)}</p>
      <nav class="f-links rv" style="--d:.1s">${site.navigation.map(n => `<a href="${esc(link(n.target))}">${esc(n.label)}</a>`).join('')}</nav>
      <div class="f-cta rv" style="--d:.2s">
        <a class="btn req" href="${esc(rq.url)}"${ea(rq.url)}>${esc(rq.label)}</a>
        <a class="btn don" href="${esc(dn.url)}"${ea(dn.url)}>${esc(dn.label)}</a>
      </div>
    </div>
    <div class="f-word rv" id="fWord" style="--d:.1s">${PoxMark.svg()}<span aria-hidden="true">${esc(site.name)}</span></div>
    <div class="f-bottom"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><span>${esc(site.footer.note)}</span></div>
  </div>`;
  $('#fWord').addEventListener('pointerenter', () => PoxMark.play($('#fWord svg')));
}

/* ---------- devices ---------- */
function projectsForDevice(d, projects) {
  const isGeneric = d.codename === 'generic' || d.name.toLowerCase().includes('generic');
  if (isGeneric) {
    return projects.filter(p => (p.supportedPhones || []).some(s => {
      const t = s.toLowerCase();
      return t.includes('generic') || t.includes('any android') || t.includes('all android') || t.includes('universal');
    }));
  }
  const name = d.name.toLowerCase();
  const code = new RegExp(`(^|[^a-z0-9])${d.codename.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`);
  return projects.filter(p => (p.supportedPhones || []).some(s => {
    const t = s.toLowerCase();
    // Hardware devices only list their specific projects, never generic ones
    if (t.includes('generic') || t.includes('any android') || t.includes('all android') || t.includes('universal')) {
      return false;
    }
    return t.includes(name) || code.test(t);
  }));
}

function renderDevices(devices, projects) {
  const heading = home ? 'h2' : 'h1';
  const renderList = devs => devs.map((d, i) => {
    const label = `${d.name} (${d.codename})`, found = projectsForDevice(d, projects), top = found.slice(0, 4);
    return `<article class="dev rv" style="--d:${i * .1}s">
      <div class="dev-phone" aria-hidden="true">${PoxMark.svg()}</div>
      <div class="dev-info">
        <p class="dev-code">${esc(d.manufacturer)} / ${esc(d.codename)}</p>
        <h3 class="dev-name">${esc(d.name)}</h3>
        ${found.length
          ? `<nav class="dev-links" aria-label="Projects for ${esc(d.name)}">${top.map(p => `<a href="${projectUrl(p)}">${esc(p.name)}</a>`).join('')}</nav>
${found.length > top.length ? `<a class="btn req" href="projects.html?device=${encodeURIComponent(d.codename)}">See all ${found.length} <span class="arr" aria-hidden="true">→</span></a>` : ''}`
          : '<p class="device-empty">No project lists this device yet.</p>'}
        <a class="device-link" href="request.html?device=${encodeURIComponent(label)}">Request something for it</a>
      </div>
    </article>`;
  }).join('');

  $('#devicesWrap').innerHTML = `<div class="section-head rv">
        <${heading} id="devicesTitle">Supported devices.</${heading}>
    <p>Pick your phone to see what POX builds for it.</p>
    ${home ? '<a class="device-link" href="devices.html">Explore all devices <span aria-hidden="true">↗</span></a>' : ''}
  </div>
  <div class="dev-filter-bar rv" id="devFilterBar"${home ? ' hidden' : ''}>
    <button class="pj-filter-btn active" type="button" data-dev="all">All Devices (${devices.length})</button>
    <button class="pj-filter-btn" type="button" data-dev="specific">Device-Specific</button>
    <button class="pj-filter-btn" type="button" data-dev="generic">Generic (Universal)</button>
    <button class="pj-filter-btn" type="button" data-dev="begonia">Xiaomi (begonia)</button>
    <button class="pj-filter-btn" type="button" data-dev="m20lte">Samsung (m20lte)</button>
  </div>
  <div class="devs" id="devicesList">${renderList(devices)}</div>`;
  $('#devicesList').addEventListener('pointerover', e => {
    const dev = e.target.closest('.dev');
    if (dev && !dev.contains(e.relatedTarget)) PoxMark.play($('.dev-phone svg', dev));
  });

  const filterBar = $('#devFilterBar'), listEl = $('#devicesList');
  if (filterBar && listEl) {
    filterBar.addEventListener('click', e => {
      const btn = e.target.closest('.pj-filter-btn');
      if (!btn) return;
      $$('.pj-filter-btn', filterBar).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const f = btn.dataset.dev;
      let filtered = devices;
      if (f === 'specific') filtered = devices.filter(d => d.codename !== 'generic');
      else if (f === 'generic') filtered = devices.filter(d => d.codename === 'generic');
      else if (f === 'begonia') filtered = devices.filter(d => d.codename === 'begonia');
      else if (f === 'm20lte') filtered = devices.filter(d => d.codename === 'm20lte');
      listEl.innerHTML = renderList(filtered);
      watch(listEl);
    });
  }
}

/* ---------- home ---------- */
function renderRows(projects, L, maintainers) {
  $('#projectsWrap').innerHTML = `<div class="list">${projects.map((p, i) => `
    <article class="row rv" style="--d:${i * .1}s" tabindex="0">
      <div class="row-head"><span class="name">${esc(p.name)}</span>${p.version ? `<span class="v-tag sm">${esc(p.version)}</span>` : ''}</div>
      <div class="reveal"><div class="rin"><div class="panel">
        ${coverBox(p, 'pimg')}
        <div class="info">
          <p>${esc(p.description)}</p>
          ${getMaintainers(p, maintainers).length ? `
          <div class="panel-m">
            <span class="pm-lbl">${esc(L.maintainer || 'Maintainer')}:</span>
            ${maintainerBadgesHtml(p, maintainers, true)}
          </div>` : ''}
          <div class="chips">${p.version ? `<span class="chip v-chip">${esc(p.version)}</span>` : ''}${chipsHtml(p.supportedPhones)}</div>
        </div>
        <a class="btn go" href="${projectUrl(p)}">${esc(p.name)} ${esc(L.projectPage)} <span class="arr">→</span></a>
      </div></div></div>
    </article>`).join('')}
    <div style="text-align:center;padding:2.5rem 0 1rem"><a class="device-link" href="projects.html">Explore all projects catalog <span aria-hidden="true">↗</span></a></div>
  </div>`;
}

/* 3D infinite wheel picker (used when there are many projects) */
function renderPicker(projects, L, maintainers) {
  const N = projects.length, STEP = 26;
  $('#projectsWrap').innerHTML = `<div class="picker rv">
    <div class="wheel" id="wheel" tabindex="0" role="listbox" aria-label="Projects">
      ${projects.map((p, i) => `<div class="wi" id="project-option-${i}" data-i="${i}" role="option" aria-selected="false">${esc(p.name)}</div>`).join('')}
    </div>
    <div class="pdetail" id="pdetail"></div></div>`;
  const wheel = $('#wheel'), det = $('#pdetail'), items = $$('.wi', wheel);
  /* CSS sizes the font from the longest name's character count (monospace font), so names always fit */
  wheel.style.setProperty('--chars', Math.max(...projects.map(p => [...p.name].length)));
  const showDetail = i => {
    const p = projects[i];
    det.innerHTML = `${coverBox(p, 'pimg')}<p class="pd-desc">${esc(p.description)}</p>
      ${getMaintainers(p, maintainers).length ? `
      <div class="pd-m">
        <span class="pm-lbl">${esc(L.maintainer || 'Maintainer')}:</span>
        ${maintainerBadgesHtml(p, maintainers, true)}
      </div>` : ''}
      <div class="chips">${p.version ? `<span class="chip v-chip">${esc(p.version)}</span>` : ''}${chipsHtml(p.supportedPhones)}</div>
      <div><a class="btn go" href="${projectUrl(p)}">${esc(p.name)} ${esc(L.projectPage)} <span class="arr">→</span></a></div>
      <div style="margin-top:12px"><a class="device-link" href="projects.html">Explore all projects catalog <span aria-hidden="true">↗</span></a></div>`;
    det.classList.remove('swap'); void det.offsetWidth; det.classList.add('swap');
  };

  let pos = 0, target = 0, raf = 0, lastF = 0, ih = 80, R = 200, cur = -1, detT, snapT, moved = 0;
  const mod = (a, n) => ((a % n) + n) % n;
  const measure = () => {
    ih = items[0].offsetHeight || 80; R = ih / (STEP * Math.PI / 180);
    /* Fit the longest name inside the wheel (anything wider is clipped by its mask). Always measure at the
       natural size, otherwise the result depends on the previous fit. scrollWidth also counts overflowing text. */
    wheel.style.removeProperty('--fs');
    const widest = Math.max(...items.map(el => Math.max(el.offsetWidth, el.scrollWidth))), avail = wheel.clientWidth;
    if (widest > avail && avail > 0) wheel.style.setProperty('--fs', `${(ih * .74 * (avail / widest) * .96).toFixed(2)}px`);
  };
  /* The text width changes when the web font swaps in, so refit on any size change, not just on resize. */
  let fitRaf = 0;
  const refit = () => { if (fitRaf) return; fitRaf = requestAnimationFrame(() => { fitRaf = 0; measure(); kick(); }); };
  function frame(t = performance.now()) {
    raf = 0;
    /* time-based easing so the wheel feels identical on 60/120/144Hz screens */
    const dt = lastF ? Math.max(0, Math.min(50, t - lastF)) : 16.67; lastF = t;
    pos += (target - pos) * (1 - Math.pow(1 - .14, dt / 16.67));
    if (Math.abs(target - pos) < .0005) pos = target;
    items.forEach((el, i) => {
      let d = mod(i - pos, N); if (d > N / 2) d -= N;
      const ad = Math.abs(d);
      if (ad > 3.3) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible';
      el.style.transform = `translateY(-50%) translateZ(${-R}px) rotateX(${-d * STEP}deg) translateZ(${R}px)`;
      el.style.opacity = Math.max(0, 1 - ad * .3).toFixed(3);
      el.classList.toggle('on', ad < .5);
      el.setAttribute('aria-selected', String(ad < .5));
    });
    const idx = mod(Math.round(pos), N);
    wheel.setAttribute('aria-activedescendant', `project-option-${idx}`);
    if (idx !== cur) { cur = idx; clearTimeout(detT); detT = setTimeout(() => showDetail(cur), cur === 0 && !det.innerHTML ? 0 : 90); }
    if (pos !== target) raf = requestAnimationFrame(frame); else lastF = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const snapLater = () => { clearTimeout(snapT); snapT = setTimeout(() => { target = Math.round(target); kick(); }, 140); };

  wheel.addEventListener('wheel', e => {
    if (!wheel.contains(document.activeElement) || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; /* keep pinch-zoom and horizontal scroll working */
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    target += Math.max(-1.5, Math.min(1.5, dy / (ih * 1.1)));
    kick(); snapLater();
  }, { passive: false });

  let drag = null;
  wheel.addEventListener('pointerdown', e => {
    drag = { lastY: e.clientY, lastT: performance.now(), v: 0 }; moved = 0;
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const now = performance.now(), dy = e.clientY - drag.lastY, dt = Math.max(1, now - drag.lastT);
    target -= dy / (ih * .95); moved += Math.abs(dy);
    drag.v = .8 * drag.v + .2 * (-dy / (ih * .95)) / dt;
    drag.lastY = e.clientY; drag.lastT = now; kick();
  });
  const endDrag = () => {
    if (!drag) return;
    /* no fling if the pointer rested before release */
    const v = performance.now() - drag.lastT > 100 ? 0 : drag.v;
    target = Math.round(target + v * 180); drag = null; kick();
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  items.forEach((el, i) => el.addEventListener('click', () => {
    if (moved > 6) { moved = 0; return; }
    let d = mod(i - Math.round(target), N); if (d > N / 2) d -= N;
    if (d === 0) location.href = projectUrl(projects[i]);
    else { target = Math.round(target) + d; kick(); }
  }));
  wheel.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); target = Math.round(target) + 1; kick(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); target = Math.round(target) - 1; kick(); }
    else if (e.key === 'Enter') location.href = projectUrl(projects[mod(Math.round(target), N)]);
  });
  addEventListener('resize', refit);
  measure(); frame();
  if (document.fonts) { document.fonts.ready.then(refit); document.fonts.addEventListener('loadingdone', refit); }
  if (window.ResizeObserver) { const ro = new ResizeObserver(refit); ro.observe(wheel); items.forEach(el => ro.observe(el)); }
}

function renderHome({ site, projects, maintainers, devices }) {
  document.title = `${site.name} — ${site.subtitle}`;
  $('#title').setAttribute('aria-label', site.name);
  $('#title').innerHTML = [...site.name].map((c, i) =>
    `<span class="pox-letter" aria-hidden="true"><i style="--i:${i}">${esc(c)}</i></span>`).join('');
  type($('#subtitle'), site.subtitle);
  const mark = $('#heroMark');
  mark.innerHTML = PoxMark.svg();
  const playMark = () => PoxMark.play($('svg', mark));
  setTimeout(playMark, 900);
  mark.addEventListener('pointerenter', playMark);
  mark.addEventListener('click', playMark);
  $('#heroDevices').innerHTML = devices.map((d, i) => `<a class="btn ${['mint', 'coral', 'light'][i % 3]}" href="projects.html?device=${encodeURIComponent(d.codename)}">${esc(d.name)}</a>`).join('');

  /* Social links come from site.json; entries without a valid URL are skipped. */
  const socials = (site.socials || []).map(s => ({ label: s.label, url: socialUrl(s.url || '') })).filter(s => s.label && s.url);
  if (socials.length) {
    const nav = $('#heroSocials');
    nav.innerHTML = socials.map((s, i) => `<a class="hero-social" style="--i:${i}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)} (opens in a new tab)">${esc(s.label)} <span aria-hidden="true">↗</span></a>`).join('');
    nav.hidden = false;
  }

  $('#story').innerHTML = site.about.storyLiner.split(/\s+/).map(w => `<span class="w">${esc(w)}</span>`).join(' ');
  words = $$('.w');

  const min = (site.picker && site.picker.minProjects) || 5;
  const usePicker = projects.length > min;
  if (usePicker) renderPicker(projects, site.labels, maintainers); else renderRows(projects, site.labels, maintainers);
  renderDevices(devices, projects);

  /* Maintainers: a strip of tall portraits with rotated names; the hovered one widens, the name straightens, and the profile appears. */
  $('#mlist').innerHTML = maintainers.map((m, i) => {
    const o = typeof m === 'string' ? { name: m } : m;
    const socials = (o.socials || []).map(s => ({ label: s.label, url: socialUrl(s.url) })).filter(s => s.label && s.url);
    return `<article class="mp rv" style="--d:${i * .08}s" tabindex="0" aria-label="${esc(o.name)}">
      ${box(o.image, o.name, ini(o.name), 'mp-img')}
      <div class="mp-body">
        ${o.description ? `<p class="mdesc">${esc(o.description)}</p>` : ''}
        ${socials.length ? `<nav class="social-links" aria-label="${esc(o.name)} social links">${socials.map(s => `<a class="social-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(o.name)} on ${esc(s.label)} (opens in a new tab)">${esc(s.label)} <span aria-hidden="true">↗</span></a>`).join('')}</nav>` : ''}
      </div>
      <h3 class="mp-name">${esc(o.name)}</h3>
    </article>`;
  }).join('');
}

/* ---------- projects catalog page ---------- */
function renderProjectsPage({ site, projects, maintainers }) {
  const L = site.labels, el = $('#projectsPage');
  if (!el) return;
  document.title = `${site.name} — ${L.allProjects || 'All Projects'}`;

  const featured = projects.filter(p => p.featured);
  const latestUpdated = [...projects].filter(p => p.changelog && p.changelog.length).sort((a, b) => {
    const da = a.changelog[0]?.date || '', db = b.changelog[0]?.date || '';
    return db.localeCompare(da);
  });

  const categories = ['All', ...new Set(projects.map(p => p.category).filter(Boolean))];

  const renderItem = (p, isRow = false) => {
    const latestDate = p.changelog && p.changelog[0] ? p.changelog[0].date : null;
    return `
    <article class="pj-card ${isRow ? 'pj-row-card' : 'pj-grid-card'} rv">
      ${coverBox(p, 'pj-cover')}
      <div class="pj-card-head">
        <div class="pj-card-meta">
          ${p.category ? `<span class="pj-cat-badge">${esc(p.category)}</span>` : ''}
          ${p.version ? `<span class="v-tag sm">${esc(p.version)}</span>` : ''}
          ${latestDate ? `<span class="pj-date">${esc(latestDate)}</span>` : ''}
        </div>
        <h3 class="pj-card-title">
          <a href="${projectUrl(p)}">${esc(p.name)} <span class="arr" aria-hidden="true">→</span></a>
        </h3>
      </div>
      <p class="pj-card-desc">${esc(p.description)}</p>
      <div class="pj-card-foot">
        ${getMaintainers(p, maintainers).length ? `
        <div class="panel-m">
          <span class="pm-lbl">${esc(L.maintainer || 'Maintainer')}:</span>
          ${maintainerBadgesHtml(p, maintainers, true)}
        </div>` : ''}
        <div class="chips">${chipsHtml(p.supportedPhones || [])}</div>
        <div class="pj-card-links">
          <a class="pj-link" href="${projectUrl(p)}">${esc(L.projectPage || 'Explore project')} <span class="arr" aria-hidden="true">→</span></a>
          ${p.github ? `<a class="pj-link-gh" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">${esc(L.github || 'GitHub')} <span class="arr" aria-hidden="true">↗</span></a>` : ''}
        </div>
      </div>
    </article>
  `;
  };

  el.innerHTML = `
    <div class="pj-page">
      <section class="pj-hero">
        <div class="pj-hero-inner rv">
                    <h1>${esc(L.allProjects || 'All Projects')}.</h1>
          <p>Explore custom Linux kernels, Android system managers, CLI toolsets, and device trees built for daily-driver stability.</p>
        </div>
      </section>

      ${featured.length ? `
      <section class="pj-section pj-row-section" id="secFeatured">
        <div class="pj-section-head rv">
          <div class="pj-title-wrap">
            <h2>${esc(L.featuredProjects || 'Featured Projects')}</h2>
            <span class="pj-badge">${featured.length}</span>
          </div>
          <span class="pj-hint">Scroll or drag to browse</span>
        </div>
        <div class="pj-row-scroller" id="scrollerFeatured">
          ${featured.map(p => renderItem(p, true)).join('')}
        </div>
      </section>` : ''}

      ${latestUpdated.length ? `
      <section class="pj-section pj-row-section" id="secLatest">
        <div class="pj-section-head rv">
          <div class="pj-title-wrap">
            <h2>${esc(L.latestUpdated || 'Latest Updated')}</h2>
            <span class="pj-badge">${latestUpdated.length}</span>
          </div>
          <span class="pj-hint">Recent releases &amp; changelogs</span>
        </div>
        <div class="pj-row-scroller" id="scrollerLatest">
          ${latestUpdated.map(p => renderItem(p, true)).join('')}
        </div>
      </section>` : ''}

      <section class="pj-section pj-all-section" id="allProjectsSection">
        <div class="pj-section-head rv">
          <div class="pj-title-wrap">
            <h2>All Projects Catalog</h2>
            <span class="pj-badge" id="pjCount">${projects.length}</span>
          </div>
        </div>
        <div class="pj-filters-wrap rv" id="pjFiltersWrap">
          <div class="pj-filter-group">
            <span class="pj-filter-label">Filter Device:</span>
            <div class="pj-filter-bar" id="pjDeviceFilterBar">
              <button class="pj-filter-btn active" type="button" data-device="all">All Devices</button>
              <button class="pj-filter-btn" type="button" data-device="specific">Device-Specific</button>
              <button class="pj-filter-btn" type="button" data-device="generic">Generic (Universal)</button>
              <button class="pj-filter-btn" type="button" data-device="begonia">Xiaomi (begonia)</button>
              <button class="pj-filter-btn" type="button" data-device="m20lte">Samsung (m20lte)</button>
            </div>
          </div>
          <div class="pj-filter-group">
            <span class="pj-filter-label">Filter Category:</span>
            <div class="pj-filter-bar" id="pjCatFilterBar">
              ${categories.map((c, i) => `<button class="pj-filter-btn${i === 0 ? ' active' : ''}" type="button" data-cat="${esc(c)}">${esc(c === 'All' ? 'All Categories' : c)}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="pj-grid" id="pjGrid">
          ${projects.map(p => renderItem(p, false)).join('')}
        </div>
      </section>
    </div>
  `;

  const enableDrag = scroller => {
    if (!scroller) return;
    let isDown = false, startX, scrollLeft;
    scroller.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      isDown = true;
      startX = e.pageX - scroller.offsetLeft;
      scrollLeft = scroller.scrollLeft;
      scroller.style.scrollSnapType = 'none';
    });
    addEventListener('pointermove', e => {
      if (!isDown) return;
      const x = e.pageX - scroller.offsetLeft;
      scroller.scrollLeft = scrollLeft - (x - startX);
    });
    addEventListener('pointerup', () => {
      if (isDown) { isDown = false; scroller.style.scrollSnapType = ''; }
    });
  };
  enableDrag($('#scrollerFeatured'));
  enableDrag($('#scrollerLatest'));

  const devBar = $('#pjDeviceFilterBar'), catBar = $('#pjCatFilterBar'), grid = $('#pjGrid'), countEl = $('#pjCount');
  let currentDeviceScope = 'all';
  let currentCategory = 'All';

  function applyFilters() {
    const list = projects.filter(p => {
      const isGeneric = (p.supportedPhones || []).some(s => {
        const t = s.toLowerCase();
        return t.includes('generic') || t.includes('any android') || t.includes('all android') || t.includes('universal');
      });
      if (currentDeviceScope === 'generic' && !isGeneric) return false;
      if (currentDeviceScope === 'specific' && isGeneric) return false;
      if (currentDeviceScope === 'begonia') {
        const match = (p.supportedPhones || []).some(s => s.toLowerCase().includes('begonia'));
        if (!match) return false;
      }
      if (currentDeviceScope === 'm20lte') {
        const match = (p.supportedPhones || []).some(s => s.toLowerCase().includes('m20lte') || s.toLowerCase().includes('m20'));
        if (!match) return false;
      }
      if (currentCategory !== 'All' && p.category !== currentCategory) return false;
      return true;
    });

    grid.innerHTML = list.length
      ? list.map(p => renderItem(p, false)).join('')
      : '<div class="pj-empty"><p>No projects match the selected filters.</p></div>';
    if (countEl) countEl.textContent = list.length;
    watch(grid);
  }

  const wanted = new URLSearchParams(location.search).get('device');
  const wantedBtn = wanted && $$('.pj-filter-btn', devBar).find(b => b.dataset.device === wanted);
  if (wantedBtn) setTimeout(() => { wantedBtn.click(); $('#allProjectsSection').scrollIntoView(); });

  if (devBar) {
    devBar.addEventListener('click', e => {
      const btn = e.target.closest('.pj-filter-btn');
      if (!btn) return;
      $$('.pj-filter-btn', devBar).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentDeviceScope = btn.dataset.device;
      applyFilters();
    });
  }

  if (catBar) {
    catBar.addEventListener('click', e => {
      const btn = e.target.closest('.pj-filter-btn');
      if (!btn) return;
      $$('.pj-filter-btn', catBar).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.cat;
      applyFilters();
    });
  }
}

/* ---------- project page ---------- */
function renderProject({ site, projects, maintainers }) {
  const L = site.labels, el = $('#detail');
  const p = projects.find(x => x.id === new URLSearchParams(location.search).get('id'));
  if (!p) {
    el.innerHTML = `<section class="dsec" data-theme="indigo"><div class="wrap"><a class="btn mint back" href="index.html#projects">${esc(L.back)}</a><p class="nf" style="margin-top:3rem">${esc(L.notFound)}</p></div></section>`;
    return;
  }
  const feats = p.features || [], shots = p.screenshots || [], logs = p.changelog || [];
  const pms = getMaintainers(p, maintainers);
  document.title = `${site.name} — ${p.name}`;
  el.innerHTML = `
  <section class="dsec" data-theme="indigo"><div class="wrap">
    <a class="btn mint back" href="index.html#projects">${esc(L.back)}</a>
    <div class="d-head">
      <div class="d-title-wrap">
        <h1 aria-label="${esc(p.name)}">${chars(p.name)}</h1>
        ${p.version ? `<span class="v-tag" title="${esc(L.latestVersion || 'Latest Version')}">${esc(p.version)}</span>` : ''}
      </div>
      <a class="btn coral" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">${esc(L.github)} <span class="arr">↗</span></a>
    </div>
    ${maintainerRowHtml(p, maintainers, L.maintainer || 'Maintainer')}
    ${coverBox(p, 'cover rv')}
    <div class="sec rv"><p class="d-desc">${esc(p.description)}</p></div>
    <div class="sec rv d-meta-grid">
      ${pms.length ? `
      <div class="d-meta-col">
        <h2 class="k">${esc(L.maintainer || 'Maintainer')}</h2>
        ${maintainerBadgesHtml(p, maintainers)}
      </div>` : ''}
      <div class="d-meta-col">
        <h2 class="k">${esc(L.phones)}</h2>
        <div class="chips">${chipsHtml(p.supportedPhones)}</div>
      </div>
    </div>
  </div></section>
  ${feats.length ? `<section class="dsec" data-theme="mint"><div class="wrap">
    <h2 class="k rv">${esc(L.features)}</h2>
    <div class="feats">${feats.map((f, i) => `
      <div class="feat rv" style="--d:${i * .06}s"><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>`).join('')}</div>
  </div></section>` : ''}
  ${shots.length ? `<section class="dsec" data-theme="indigo"><div class="wrap">
    <h2 class="k rv">${esc(L.screenshots)}</h2>
    <div class="shots" id="shots">${shots.map((s, i) => box(s, `${p.name} screenshot ${i + 1}`, i + 1, 'shot rv').replace('class="ph ', `style="--d:${i * .08}s" class="ph `)).join('')}</div>
  </div></section>` : ''}
  ${logs.length ? `<section class="dsec" data-theme="indigo" id="changelog"><div class="wrap">
    <div class="d-sec-head rv">
      <h2 class="k">${esc(L.changelog || 'Changelog & Releases')}</h2>
      ${p.version ? `<span class="cl-latest-pill">${esc(p.version)}</span>` : ''}
    </div>
    <div class="changelogs">${logs.map((entry, i) => `
      <article class="cl-entry rv" style="--d:${i * .08}s">
        <div class="cl-header">
          <div class="cl-badge-group">
            <span class="cl-ver">${esc(entry.version)}</span>
            ${entry.date ? `<time class="cl-date">${esc(entry.date)}</time>` : ''}
          </div>
          ${entry.title || entry.summary ? `<h3 class="cl-title">${esc(entry.title || entry.summary)}</h3>` : ''}
        </div>
        ${entry.summary && entry.title && entry.summary !== entry.title ? `<p class="cl-summary">${esc(entry.summary)}</p>` : ''}
        ${entry.changes && entry.changes.length ? `
          <ul class="cl-items">
            ${entry.changes.map(ch => `<li><span class="cl-bullet" aria-hidden="true">›</span><span>${esc(ch)}</span></li>`).join('')}
          </ul>` : ''}
      </article>`).join('')}</div>
  </div></section>` : ''}
  <section class="dsec" data-theme="light"><div class="wrap">
    <div class="sec rv">
      <h2 class="k">${esc(L.tutorial)}</h2>
      <div class="steps">${p.tutorial.map((t, i) => `
        <div class="step rv" style="--d:${i * .05}s">
          <span class="n">${esc(t.step)}</span>
          <div class="t"><h3>${esc(t.title)}</h3><p>${esc(t.instruction)}</p>${t.command ? `<div><code>${esc(t.command)}</code></div>` : ''}</div>
        </div>`).join('')}</div>
    </div>
  </div></section>`;

  // mouse drag-to-scroll for the screenshots strip
  const s = $('#shots');
  if (s) {
    let d = null;
    s.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; d = { x: e.clientX, l: s.scrollLeft }; s.style.scrollSnapType = 'none'; });
    addEventListener('pointermove', e => { if (d) s.scrollLeft = d.l - (e.clientX - d.x); });
    addEventListener('pointerup', () => { if (d) { d = null; s.style.scrollSnapType = ''; } });
  }
}

/* ---------- request page ---------- */
function renderRequest({ site, projects }) {
  const R = site.request, el = $('#request');
  document.title = `${site.name} — ${R.title}`;
  const pre = projects.find(x => x.id === new URLSearchParams(location.search).get('project'));
  const field = (f, i) => {
    let input;
    const req = f.required ? 'required' : '';
    if (f.type === 'textarea') input = `<textarea id="${f.id}" name="${f.id}" ${req}></textarea>`;
    else if (f.type === 'select') {
      const opts = [...(f.optionsFrom === 'projects' ? projects.map(p => p.name) : f.options || []), ...(f.extraOptions || [])];
      input = `<select id="${f.id}" name="${f.id}" ${req}><option value="">—</option>${opts.map(o =>
        `<option${pre && f.optionsFrom === 'projects' && o === pre.name ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    } else input = `<input id="${f.id}" name="${f.id}" type="${f.type || 'text'}" autocomplete="off" ${req}>`;
    return `<div class="field rv${f.type === 'select' ? ' sel' : ''}" style="--d:${i * .06}s"><label for="${f.id}">${esc(f.label)}${f.required ? ' *' : ''}</label>${input}<span class="ul"></span></div>`;
  };
  el.innerHTML = `
  <section class="rhead" data-theme="indigo">
    <h1 aria-label="${esc(R.title)}">${chars(R.title)}</h1>
    <p>${esc(R.subtitle)}</p>
  </section>
  <section class="rform" data-theme="light">
    <form id="form" name="${esc(R.submit.formName || 'request')}" method="POST" action="/" data-netlify="true" netlify netlify-honeypot="bot-field" novalidate>
      <input type="hidden" name="form-name" value="${esc(R.submit.formName || 'request')}">
      <p style="display:none"><label>Bot check: <input name="bot-field"></label></p>
      ${R.fields.map(field).join('')}
      <div class="actions rv">
        <button class="btn big" type="submit" id="submitBtn">${esc(R.submitLabel)} <span class="arr">→</span></button>
        <a class="btn mint sm" id="directTgBtn" href="${esc(R.submit.telegramFallback || 'https://t.me/txorav')}" target="_blank" rel="noopener noreferrer">Send via Telegram ↗</a>
        <span class="status" id="status" role="status"></span>
      </div>
    </form>
  </section>`;

  const form = $('#form'), st = $('#status'), submitBtn = $('#submitBtn'), tgBtn = $('#directTgBtn');
  const device = new URLSearchParams(location.search).get('device');
  if (device && form.elements.device) form.elements.device.value = device;

  const buildTelegramUrl = vals => {
    const lines = [
      `🚀 ${R.submit.titlePrefix || '[POX Request]'}`,
      ...vals.filter(([, v]) => v).map(([f, v]) => `• ${f.label}: ${v}`)
    ];
    return `${R.submit.telegramFallback || 'https://t.me/txorav'}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const updateDirectTgLink = () => {
    if (!tgBtn) return;
    const vals = R.fields.map(f => [f, form.elements[f.id] ? form.elements[f.id].value.trim() : '']).filter(([, v]) => v);
    tgBtn.href = vals.length ? buildTelegramUrl(vals) : (R.submit.telegramFallback || 'https://t.me/txorav');
  };

  form.addEventListener('input', e => {
    e.target.closest('.field')?.classList.remove('err');
    updateDirectTgLink();
  });
  updateDirectTgLink();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    let ok = true; const vals = [];
    R.fields.forEach(f => {
      const v = form.elements[f.id].value.trim(), w = form.elements[f.id].closest('.field');
      w.classList.remove('err');
      if (f.required && !v) { void w.offsetWidth; w.classList.add('err'); ok = false; }
      vals.push([f, v]);
    });
    if (!ok) { st.textContent = R.errorText; st.className = 'status bad'; return; }

    const tgUrl = buildTelegramUrl(vals);
    const title = `${R.submit.titlePrefix || ''} ${vals.filter(([f]) => f.inTitle).map(([, v]) => v).join(' — ')}`.trim();
    const md = vals.filter(([, v]) => v).map(([f, v]) => `**${f.label}:** ${v}`).join('\n\n');

    if (R.submit.type === 'mailto') {
      const plain = vals.filter(([, v]) => v).map(([f, v]) => `${f.label}: ${v}`).join('\n');
      location.href = `mailto:${R.submit.to}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(plain)}`;
      return;
    }

    if (R.submit.type === 'github-issue') {
      window.open(`${R.submit.url}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(md)}`, '_blank', 'noopener');
      st.textContent = R.successText; st.className = 'status good';
      return;
    }

    /* Netlify Form with Telegram Fallback */
    st.textContent = 'Submitting request...'; st.className = 'status';
    if (submitBtn) submitBtn.disabled = true;

    const formData = new FormData(form);
    formData.set('form-name', R.submit.formName || 'request');
    const encodedBody = new URLSearchParams(formData).toString();

    let netlifyOk = false;
    let errorReason = '';

    const isLocal = ['localhost', '127.0.0.1', '0.0.0.0'].includes(location.hostname);

    if (!isLocal) {
      try {
        let res = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encodedBody
        });
        if (res.ok || res.status === 200 || res.status === 204 || res.status === 303 || res.redirected) {
          netlifyOk = true;
        } else if (res.status === 404) {
          res = await fetch(location.pathname || '/request.html', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: encodedBody
          });
          if (res.ok || res.status === 200 || res.status === 204 || res.status === 303 || res.redirected) {
            netlifyOk = true;
          } else {
            errorReason = 'Netlify forms returned 404 (Form detection may be disabled in Netlify dashboard)';
          }
        } else {
          errorReason = `Netlify returned status ${res.status}`;
        }
      } catch (err) {
        errorReason = err.message || 'Network error';
      }
    } else {
      errorReason = 'Local server does not support Netlify forms (active on live site)';
    }

    if (submitBtn) submitBtn.disabled = false;

    if (netlifyOk) {
      st.innerHTML = `✓ ${esc(R.successText || 'Request received!')} <a class="device-link" href="${esc(tgUrl)}" target="_blank" rel="noopener noreferrer" style="margin-left:8px">Also send copy on Telegram ↗</a>`;
      st.className = 'status good';
      form.reset();
      updateDirectTgLink();
    } else {
      /* Fallback to Telegram */
      st.innerHTML = `<span style="display:block;margin-bottom:6px;font-size:0.85em;opacity:0.85">${esc(errorReason)}</span><strong>Connecting to Telegram...</strong> <a class="device-link" href="${esc(tgUrl)}" target="_blank" rel="noopener noreferrer" style="margin-left:6px">Open Telegram ↗</a>`;
      st.className = 'status bad';
      setTimeout(() => {
        window.open(tgUrl, '_blank', 'noopener');
        st.innerHTML = `Opened in Telegram! <a class="device-link" href="${esc(tgUrl)}" target="_blank" rel="noopener noreferrer">Click here if Telegram didn't open ↗</a>`;
        st.className = 'status good';
      }, 700);
    }
  });
}

/* ---------- scroll effects ---------- */
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    $('#header').classList.toggle('scrolled', y > 20);
    if (reduce) return;
    if (!home) {
      const c = $('.cover img');
      if (c && matchMedia('(min-width: 901px)').matches) {
        const r = c.parentElement.getBoundingClientRect(), max = r.height * .06; /* image overhangs by 6% top and bottom */
        const shift = Math.max(-max, Math.min(max, ((r.top + r.height / 2 - vh / 2) / vh) * -30));
        c.style.transform = `translateY(${shift.toFixed(2)}px)`;
      }
      return;
    }
    const p = Math.min(1, y / vh), hi = $('#heroInner');
    hi.style.transform = `translateY(${p * 70}px) scale(${1 - p * .1})`;
    hi.style.opacity = Math.max(0, 1 - p * 1.1);
    const r = $('#story').getBoundingClientRect();
    const pr = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
    const n = Math.round(pr * words.length * 1.05);
    if (n !== lastWordCount) {
      words.forEach((w, i) => w.classList.toggle('on', i < n));
      lastWordCount = n;
    }
  });
}

function initScroll() {
  const so = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    setTheme(e.target.dataset.theme);
    if (home) $$('.nav-link').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-50% 0px -50% 0px' });
  $$('[data-theme]:not(body)').forEach(s => so.observe(s));
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { lastWordCount = -1; onScroll(); });
  onScroll();
}

function initMagnetic() {
  if (!matchMedia('(hover:hover)').matches || reduce) return;
  document.addEventListener('mousemove', e => {
    const b = e.target.closest && e.target.closest('.btn');
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left - r.width / 2) * .22 + 'px');
    b.style.setProperty('--my', (e.clientY - r.top - r.height / 2) * .35 + 'px');
  });
  document.addEventListener('mouseout', e => {
    const b = e.target.closest && e.target.closest('.btn');
    if (!b || b.contains(e.relatedTarget)) return;
    b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px');
  });
}

/* ---------- init ---------- */
(async () => {
  try {
    const [site, projects, maintainers, devices] = await Promise.all([
      getJSON('data/site.json'), getJSON('data/projects.json'), getJSON('data/maintainers.json'), getJSON('data/devices.json')]);
    D = { site, projects, maintainers, devices };
    renderChrome(site);
    if (home) renderHome(D); else if (page === 'projects') renderProjectsPage(D); else if (page === 'project') renderProject(D); else if (page === 'devices') renderDevices(devices, projects); else renderRequest(D);
    watch();
    document.addEventListener('click', e => {
      const row = e.target.closest('.row');
      if (row && !e.target.closest('a')) row.classList.toggle('open');
    });
    initScroll();
    initMagnetic();
    if (location.hash.length > 1) {
      const t = $(location.hash);
      if (t) setTimeout(() => t.scrollIntoView({ behavior: 'instant' }), 40);
    }
  } catch (err) {
    console.error(err);
    document.body.insertAdjacentHTML('afterbegin',
      '<p style="padding:40px;position:relative;z-index:99">Could not load data. Serve this folder with a local server, e.g. <b>python3 -m http.server</b></p>');
  }
})();
})();
