// Writes the finished site into dist/: every page is rendered to plain HTML from the JSON in data/,
// each project gets its own page at p/<id>.html, and the sitemap is generated.
import { cp, rm, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { render, meta, esc } from '../js/render.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const json = async f => JSON.parse(await readFile(join(root, `data/${f}.json`), 'utf8'));
const D = { site: await json('site'), projects: await json('projects'), maintainers: await json('maintainers'), devices: await json('devices') };

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'p'), { recursive: true });
for (const f of ['project.html', '__forms.html', 'css', 'js', 'data', 'assets']) await cp(join(root, f), join(dist, f), { recursive: true });

const head = m => [`<title>${esc(m.title)}</title>`,
  ...(m.canonical ? [
    `<meta name="description" content="${esc(m.description)}">`,
    `<link rel="canonical" href="${esc(m.canonical)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(D.site.name)}">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.description)}">`,
    `<meta property="og:url" content="${esc(m.canonical)}">`,
    `<meta property="og:image" content="${esc(D.site.url)}/assets/share.png">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ] : ['<meta name="robots" content="noindex">'])].join('\n');

const write = async (shell, out, page, prefix, id) => {
  const html = await readFile(join(root, shell), 'utf8');
  const body = render(page, D, { root: prefix, built: true }, id);
  await writeFile(join(dist, out), html
    .replace(/<!--meta-->[\s\S]*?<!--\/meta-->/, () => head(meta(page, D, id)))
    .replace(/(href|src)="(assets|css|js)\//g, (_, at, dir) => `${at}="${prefix}${dir}/`)
    .replace(/<noscript>[\s\S]*?<\/noscript>\n/, '')
    .replace('<div id="app"></div>', () => `<div id="app">${body}</div>`));
};

const pages = [['index.html', 'home'], ['devices.html', 'devices'], ['projects.html', 'projects'], ['request.html', 'request']];
await Promise.all([
  ...pages.map(([f, page]) => write(f, f, page, '')),
  ...D.projects.map(p => write('project.html', `p/${p.id}.html`, 'project', '../', p.id)),
  write('404.html', '404.html', 'missing', '/'),
]);

const urls = [...pages.map(([, page]) => meta(page, D)), ...D.projects.map(p => meta('project', D, p.id))].map(m => m.canonical);
await writeFile(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /__forms.html\nSitemap: ${D.site.url}/sitemap.xml\n`);
console.log(`Built ${urls.length} pages into dist/`);
