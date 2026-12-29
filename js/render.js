// Turns the JSON in data/ into HTML strings. No DOM access: the browser uses this for local previews
// and scripts/build.mjs uses it to write finished pages for the live site.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
export const isExt = u => /^https?:/.test(u);
const safeUrl = u => (/^https?:\/\/[^\s]+$/i.test(u || '') ? u : null);
const url = (ctx, u) => (isExt(u) ? u : ctx.root + u);
const a = (ctx, href, label, cls = '') =>
  `<a${cls ? ` class="${cls}"` : ''} href="${esc(url(ctx, href))}"${isExt(href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;

const projectHref = (ctx, p) => ctx.built ? `p/${encodeURIComponent(p.id)}.html` : `project.html?id=${encodeURIComponent(p.id)}`;

/* ---------- the logo, as geometry ---------- */
const SLICE = 'l66-69h21v502h-21l-66-96z';
const O = 'M220 69l66-69h216l64 96v337l-65 69H285l-65-96zM306 95v295l21 31h138l14-14V112l-21-31H319z';
export const mark = (cls = '') => `<svg class="mark ${cls}" viewBox="0 0 566 502" aria-hidden="true" focusable="false">
  <path class="s1" d="M0 69${SLICE}"/><path class="s2" d="M111 69${SLICE}"/><path class="o" fill-rule="evenodd" d="${O}"/></svg>`;
/* POX drawn on the same grid: the stem of the P is one of the logo's slices. */
const wordmark = `<svg class="wordmark" viewBox="0 0 1308 502" aria-hidden="true" focusable="false">
  <path class="s1" d="M0 69${SLICE}"/><path class="s2" d="M111 69${SLICE}"/>
  <path class="o l1" fill-rule="evenodd" d="M222 69l66-69h216l64 96v164l-65 69H309v173h-21l-66-96zM309 95v153h158l14-14V112l-21-31H322z"/>
  <g transform="translate(372)"><path class="o l2" fill-rule="evenodd" d="${O}"/></g>
  <path class="o l3" d="M962 0h95l78 150 78-150h95v30L1194 251l114 221v30h-95l-78-150-78 150h-95v-30l114-221L962 30z"/></svg>`;

/* The hero again, on a full-width stage: js/app.js throws the O around and the slices follow it. */
const stage = `<svg class="stage" aria-hidden="true" focusable="false"><g><path class="s1" d="M0 69${SLICE}"/></g><g><path class="s2" d="M111 69${SLICE}"/></g><g><path class="o" fill-rule="evenodd" d="${O}"/></g></svg>`;

/* Phones, cut like the logo, running off the bottom of their panel, and seen from the back so each one is recognisable by its cameras. */
const BODY = 'M0 40L36 0h188l36 56v900H0z';
const PHONES = {
  begonia: '<path class="p2" d="M100 62l12-13h36l12 18v196l-12 13h-36l-12-18z"/><circle cx="130" cy="86" r="19"/><circle cx="130" cy="134" r="19"/><circle cx="130" cy="182" r="19"/><path class="p3" d="M114 226l6-7h20l6 9v22l-6 7h-20l-6-9z"/><circle cx="190" cy="86" r="11"/><path d="M184 126h12v18h-12z"/>',
  m20lte: '<path class="p2" d="M28 58l10-11h32l10 15v112l-10 11H38l-10-15z"/><circle cx="54" cy="82" r="17"/><circle cx="54" cy="128" r="17"/><path d="M48 156h12v14H48z"/><path class="p2" d="M104 100l12-13h28l12 18v36l-12 13h-28l-12-18z"/>',
  generic: '<path class="p2" d="M16 46l28-30h172l28 44v900H16z"/><circle cx="130" cy="48" r="9"/><g transform="translate(59 197) scale(.25)"><path class="s1" d="M0 69l66-69h21v502h-21l-66-96z"/><path class="s2" d="M111 69l66-69h21v502h-21l-66-96z"/><path class="o" fill-rule="evenodd" d="M220 69l66-69h216l64 96v337l-65 69H285l-65-96zM306 95v295l21 31h138l14-14V112l-21-31H319z"/></g>',
};
const phone = d => `<svg class="phone" viewBox="-96 0 356 520" aria-hidden="true" focusable="false"><path class="e2" d="${BODY}"/><path class="e1" d="${BODY}"/><g class="body"><path d="${BODY}"/>${PHONES[d.codename] || PHONES.generic}</g></svg>`;

/* ---------- data helpers ---------- */
const TONES = ['mint', 'coral', 'light'];
const codes = p => (p.supportedPhones || []).join(' ').toLowerCase();
/* A codename also covers its regional variants, e.g. begonia and begoniain. */
export const projectsFor = (d, projects) => projects.filter(p => codes(p).includes(`(${d.codename.toLowerCase()}`));
const deviceOf = (p, devices) => devices.find(d => projectsFor(d, [p]).length) || devices[devices.length - 1];
/* Each device owns one of the logo's three colours, everywhere on the site. */
const toneOf = (d, devices) => TONES[devices.indexOf(d) % TONES.length];
const people = (p, maintainers) => (p.maintainers || []).map(n => {
  const m = maintainers.find(x => x.name.toLowerCase() === n.toLowerCase());
  return { name: n, url: safeUrl(m?.socials?.find(s => s.label === 'GitHub')?.url) };
});

/* ---------- header and footer ---------- */
const header = (ctx, { site }, page) => {
  const current = { devices: 'devices.html', projects: 'projects.html', project: 'projects.html' }[page];
  return `<a class="skip" href="#main">Skip to content</a>
<header class="header"><div class="wrap bar">
  <a class="brand" href="${ctx.root}index.html" aria-label="${esc(site.name)} home">${mark()}<span>${esc(site.name)}</span></a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav class="nav" id="nav" aria-label="Main">
    ${site.navigation.map(n => `<a href="${esc(ctx.root + n.target)}"${n.target === current ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('')}
    ${a(ctx, site.ctas.donation.url, esc(site.ctas.donation.label))}
    <a class="btn mint" href="${esc(ctx.root + site.ctas.request.url)}"${page === 'request' ? ' aria-current="page"' : ''}>${esc(site.ctas.request.label)}</a>
  </nav>
</div></header>`;
};

const footer = (ctx, { site }) => `<footer class="footer"><div class="wrap">
  <div class="f-top">
    <p>${esc(site.subtitle)}</p>
    <nav aria-label="Footer">${site.navigation.map(n => a(ctx, n.target, esc(n.label))).join('')}${a(ctx, site.ctas.request.url, esc(site.ctas.request.label))}</nav>
    <nav aria-label="POX elsewhere">${site.socials.filter(s => safeUrl(s.url)).map(s => a(ctx, s.url, esc(s.label))).join('')}</nav>
  </div>
  ${wordmark}
  <p class="f-note">${esc(site.name)}. ${esc(site.footer.note)}</p>
</div></footer>`;

/* ---------- shared pieces ---------- */
const deviceInfo = (ctx, d, projects) => {
  const list = projectsFor(d, projects);
  return `<p class="d-spec">${esc(d.codename === 'generic' ? d.hardware : `${d.manufacturer}, ${d.codename}, ${d.hardware}`)}</p>
    <ul class="d-list">${list.map(p => `<li>${a(ctx, projectHref(ctx, p), esc(p.name))}</li>`).join('')}</ul>
    ${a(ctx, `request.html?device=${encodeURIComponent(`${d.name} (${d.codename})`)}`, 'Request something for this device', 'more')}`;
};

const accordion = (ctx, { devices, projects }) => `<div class="devs">${devices.map((d, i) => {
  const open = i === devices.length - 1;
  return `<article class="dev ${toneOf(d, devices)}${open ? ' open' : ''}">
    <h3><button type="button" aria-expanded="${open}" aria-controls="dev-${esc(d.codename)}"><span>${esc(d.name)}</span></button></h3>
    ${phone(d)}
    <div class="d-body" id="dev-${esc(d.codename)}">${deviceInfo(ctx, d, projects)}</div>
  </article>`;
}).join('')}</div>`;

const card = (ctx, p, devices) => {
  const d = deviceOf(p, devices);
  return `<li class="card ${toneOf(d, devices)}" data-device="${esc(d.codename)}" data-category="${esc(p.category)}" data-text="${esc(`${p.name} ${p.description} ${p.category} ${codes(p)}`.toLowerCase())}">
    <div class="card-in">
      <h2>${a(ctx, projectHref(ctx, p), esc(p.name))}</h2>
      <p>${esc(p.description)}</p>
      <p class="meta"><span>${esc(d.name)}</span><span>${esc(p.category)}</span><span>${esc(p.version)}</span></p>
    </div></li>`;
};

const pageHead = (title, text) => `<div class="wrap page-head"><h1>${esc(title)}</h1><p>${esc(text)}</p></div>`;

/* ---------- pages ---------- */
const home = (ctx, D) => {
  const { site, projects, devices, maintainers } = D;
  return `
<section class="hero" id="home"><div class="pin"><div class="wrap">
  <div class="hero-text">
    <h1>${esc(site.headline)}</h1>
    <p>${esc(site.subtitle)}</p>
    <div class="actions"><a class="btn mint big" href="#devices">Find your device</a>${a(ctx, 'projects.html', 'See all projects', 'btn line big')}</div>
  </div>
  ${mark('hero-mark')}
</div>${stage}</div></section>

<section class="sec" id="devices"><div class="wrap">
  <h2>Which phone do you have?</h2>
  ${accordion(ctx, D)}
</div></section>

<section class="sec" id="projects"><div class="echo bleed"><div class="panel light">
  <h2>Start with these</h2>
  <ul class="rows">${projects.filter(p => p.featured).map(p => {
    const d = deviceOf(p, devices);
    return `<li class="row ${toneOf(d, devices)}"><h3>${a(ctx, projectHref(ctx, p), esc(p.name))}</h3><p>${esc(p.description)}</p><p class="meta"><span>${esc(d.name)}</span><span>${esc(p.version)}</span></p></li>`;
  }).join('')}</ul>
  ${a(ctx, 'projects.html', `See all ${projects.length} projects`, 'btn navy big')}
</div></div></section>

<div class="tape" aria-hidden="true">${[projects, [...projects].reverse()].map(l => `<p>${[...l, ...l].map(p => `<span>${esc(p.name)}</span><svg viewBox="0 0 198 502"><path class="s1" d="M0 69${SLICE}"/><path class="s2" d="M111 69${SLICE}"/></svg>`).join('')}</p>`).join('')}</div>

<section class="sec story" id="aboutus"><div class="wrap">
  <h2>How it started</h2>
  <p class="big">${esc(site.about.storyLiner)}</p>
  ${site.about.aside ? `<p>${esc(site.about.aside)}</p>` : ''}
</div></section>

<section class="sec" id="maintainers"><div class="wrap">
  <h2>The people behind POX</h2>
  <ul class="people">${maintainers.map(m => `<li>
    <div class="echo"><div class="face"><img src="${esc(url(ctx, m.image))}" alt="" loading="lazy" width="400" height="500"></div></div>
    <h3>${esc(m.name)}</h3>
    <p>${esc(m.description)}</p>
    <p class="links">${(m.socials || []).filter(s => safeUrl(s.url)).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(`${m.name} on ${s.label}`)}">${esc(s.label)}</a>`).join('')}</p>
  </li>`).join('')}</ul>
</div></section>`;
};

const devicesPage = (ctx, { devices, projects }) => `
${pageHead('Devices', 'Every phone POX supports, and what we make for it.')}
<div class="wrap d-stack">${devices.map(d => {
  const n = projectsFor(d, projects).length;
  return `<section class="d-row ${toneOf(d, devices)}" id="${esc(d.codename)}">
    <div class="echo"><div class="panel"><h2>${esc(d.name)}</h2><p>${n} ${n === 1 ? 'project' : 'projects'}</p>${phone(d)}</div></div>
    <div class="d-info">${deviceInfo(ctx, d, projects)}</div></section>`;
}).join('')}</div>`;

const projectsPage = (ctx, { devices, projects }) => {
  const chips = (key, label, items) => `<fieldset class="chips"><legend>${label}</legend>${items.map(([v, t, tone], i) =>
    `<button type="button" class="chip ${tone || ''}" data-filter="${key}" data-value="${esc(v)}" aria-pressed="${i === 0}">${esc(t)}</button>`).join('')}</fieldset>`;
  return `
${pageHead('Projects', 'Kernels, recoveries, device trees, apps and tools. The colour of a card tells you which phone it is for.')}
<div class="wrap">
  <div class="filters" role="search">
    <label class="find"><span>Search projects</span><input id="q" type="search" placeholder="Kernel, camera, recovery" autocomplete="off"></label>
    ${chips('device', 'Device', [['', 'All devices'], ...devices.map(d => [d.codename, d.name, toneOf(d, devices)])])}
    ${chips('category', 'Type', [['', 'All types'], ...[...new Set(projects.map(p => p.category))].map(c => [c, c])])}
  </div>
  <p class="count" id="count" role="status">${projects.length} projects</p>
  <ul class="grid" id="grid">${projects.map(p => card(ctx, p, devices)).join('')}</ul>
  <p class="empty" id="empty" hidden>No project matches. <button type="button" class="more" id="clear">Clear the filters</button> or ${a(ctx, 'request.html', 'request one', 'more')}.</p>
</div>`;
};

const projectPage = (ctx, { site, devices, projects, maintainers }, id) => {
  const p = projects.find(x => x.id === id);
  if (!p) return missing(ctx, 'Project not found', 'It may have been renamed.');
  const d = deviceOf(p, devices), tone = toneOf(d, devices);
  const more = projectsFor(d, projects).filter(x => x !== p).slice(0, 3);
  const who = people(p, maintainers).map(m => m.url ? a(ctx, m.url, esc(m.name)) : esc(m.name)).join(', ');
  const fact = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return `
<div class="p-top">
  <div class="wrap">${a(ctx, 'projects.html', 'All projects', 'more')}</div>
  <div class="echo bleed ${tone}"><div class="panel ${tone}">
    <h1>${esc(p.name)}</h1>
    <p class="lead">${esc(p.description)}</p>
    <div class="actions">${(p.links || []).filter(l => safeUrl(l.url)).map(l => a(ctx, l.url, esc(l.label), 'btn navy big')).join('')}${a(ctx, p.github, 'Source on GitHub', `btn big ${p.links?.length ? 'line' : 'navy'}`)}</div>
    <dl class="facts">${fact('Version', esc(p.version))}${fact('Type', esc(p.category))}${fact('Works on', p.supportedPhones.map(esc).join('<br>'))}${fact(p.maintainers.length > 1 ? 'Maintainers' : 'Maintainer', who)}</dl>
    ${p.credit ? `<p class="credit">${a(ctx, p.credit.url, esc(p.credit.label))}</p>` : ''}
  </div></div>
</div>
${p.image ? `<div class="wrap"><img class="cover" src="${esc(url(ctx, p.image))}" alt=""></div>` : ''}
<div class="wrap p-body">
  <section><h2>Get started</h2>
    ${p.notice ? `<p class="notice"><strong>Before you start.</strong> ${esc(p.notice)}</p>` : ''}
    <ol class="steps">${p.tutorial.map(t => `<li><h3>${esc(t.title)}</h3><p>${esc(t.instruction)}</p>${t.command ? `<div class="cmd"><code>${esc(t.command)}</code><button type="button" data-copy="${esc(t.command)}">Copy</button></div>` : ''}</li>`).join('')}</ol>
  </section>
  ${p.features?.length ? `<section><h2>What it does</h2><ul class="feats">${p.features.map(f => `<li><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join('')}</ul></section>` : ''}
  ${p.screenshots?.length ? `<section><h2>Screenshots</h2><div class="shots" tabindex="0" role="group" aria-label="Screenshots">${p.screenshots.map((s, i) => `<img src="${esc(url(ctx, s))}" alt="${esc(`${p.name}, screenshot ${i + 1}`)}" loading="lazy">`).join('')}</div></section>` : ''}
  ${p.changelog?.length ? `<section><h2>Changelog</h2><div class="log">${p.changelog.map((c, i) => `<details${i ? '' : ' open'}><summary><b>${esc(c.version)}</b><span>${esc(c.title)}</span><time>${esc(c.date)}</time></summary>
    ${c.summary ? `<p>${esc(c.summary)}</p>` : ''}<ul>${(c.changes || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div></section>` : ''}
  ${more.length ? `<section><h2>More for ${d.codename === 'generic' ? 'any Android phone' : `the ${esc(d.name)}`}</h2><ul class="grid">${more.map(x => card(ctx, x, devices).replace(/(<\/?)h2/g, '$1h3')).join('')}</ul></section>` : ''}
</div>`;
};

const requestPage = (ctx, { site, projects }) => {
  const R = site.request;
  const field = f => {
    const at = `id="${esc(f.id)}" name="${esc(f.id)}"${f.required ? ' required' : ''} aria-describedby="${esc(f.id)}-err"`;
    const opts = [...(f.optionsFrom === 'projects' ? projects.map(p => [p.name, p.id]) : (f.options || []).map(o => [o, ''])), ...(f.extraOptions || []).map(o => [o, ''])];
    const input = f.type === 'textarea' ? `<textarea ${at} rows="5"></textarea>`
      : f.type === 'select' ? `<select ${at}><option value="">Choose one</option>${opts.map(([t, id]) => `<option data-id="${esc(id)}">${esc(t)}</option>`).join('')}</select>`
      : `<input ${at} type="${esc(f.type || 'text')}"${f.id === 'name' ? ' autocomplete="name"' : ''}>`;
    return `<div class="field"><label for="${esc(f.id)}">${esc(f.label)}${f.required ? '' : ' <span>(optional)</span>'}</label>${input}<p class="err" id="${esc(f.id)}-err" hidden>Fill in this field.</p></div>`;
  };
  return `
${pageHead(R.title, R.subtitle)}
<div class="echo bleed"><div class="panel light">
  <form id="form" name="${esc(R.submit.formName)}" method="POST" action="/" novalidate
    data-telegram="${esc(R.submit.telegramFallback)}" data-prefix="${esc(R.submit.titlePrefix)}"
    data-success="${esc(R.successText)}" data-error="${esc(R.errorText)}" data-fallback="${esc(R.fallbackText)}">
    <input type="hidden" name="form-name" value="${esc(R.submit.formName)}">
    <p hidden><label>Leave this empty <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    ${R.fields.map(field).join('')}
    <div class="actions"><button class="btn navy big" type="submit">${esc(R.submitLabel)}</button><a class="btn line big" id="tg" href="${esc(R.submit.telegramFallback)}" target="_blank" rel="noopener noreferrer">Send on Telegram</a></div>
    <p class="status" id="status" role="status"></p>
  </form>
</div></div>`;
};

const missing = (ctx, title = 'Page not found', text = 'This link does not lead anywhere.') => `
<div class="wrap missing">${mark()}<h1>${esc(title)}</h1><p>${esc(text)}</p><div class="actions">${a(ctx, 'projects.html', 'See all projects', 'btn mint big')}${a(ctx, 'index.html', 'Go to the home page', 'btn line big')}</div></div>`;

/* ---------- entry points ---------- */
const PAGES = { home, devices: devicesPage, projects: projectsPage, project: projectPage, request: requestPage, missing: ctx => missing(ctx) };

/** ctx: { root: path prefix to the site root, built: true when project pages exist as p/<id>.html } */
export const render = (page, D, ctx, id) => `${header(ctx, D, page)}<i class="vt a"></i><i class="vt b"></i><main id="main" tabindex="-1">${PAGES[page](ctx, D, id)}</main>${footer(ctx, D)}`;

export function meta(page, { site, projects }, id) {
  const p = page === 'project' && projects.find(x => x.id === id);
  const [title, description, path] = p ? [`${p.name} | ${site.name}`, p.description, `p/${encodeURIComponent(p.id)}.html`] : {
    home: [`${site.name}: ${site.headline.replace(/\.$/, '').toLowerCase()}`, site.subtitle, ''],
    devices: [`Supported devices | ${site.name}`, 'Every phone POX supports, and the kernels, recoveries and tools we make for it.', 'devices.html'],
    projects: [`Projects | ${site.name}`, 'Custom kernels, recoveries, device trees, apps and tools for old Android phones.', 'projects.html'],
    request: [`Request a project | ${site.name}`, site.request.subtitle, 'request.html'],
  }[page] || [`Not found | ${site.name}`, '', null];
  return { title, description, canonical: path === null ? null : `${site.url}/${path}` };
}
