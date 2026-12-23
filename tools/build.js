/* build.js — generates projects/*.html and sitemap.xml from js/projects.js, and stamps every page's own css/js links with a
 * version (?v= + a hash of the file), so a reload after a deploy fetches the changed files instead of the browser's copy.
 *   node tools/build.js           write files
 *   node tools/build.js --check   write nothing; exit 1 listing stale files
 */
'use strict';
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const root = process.env.BUILD_ROOT || path.join(__dirname, '..'); // BUILD_ROOT lets tests build into a temp copy
const PROJECTS = require(path.join(root, 'js', 'projects.js'));
const SITE = 'https://manishwaranmurugan.com/';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const THEME_SW = '<button type="button" class="theme-sw" id="theme-toggle" role="switch" aria-checked="false" aria-label="dark mode" title="switch to dark"><span class="knob" aria-hidden="true"><svg class="sun" viewBox="0 0 10 10" width="10" height="10" shape-rendering="crispEdges" fill="currentColor"><path d="M4 0h2v1h-2zM1 1h1v1h-1zM4 1h2v1h-2zM8 1h1v1h-1zM3 2h4v1h-4zM2 3h6v1h-6zM0 4h10v1h-10zM0 5h10v1h-10zM2 6h6v1h-6zM3 7h4v1h-4zM1 8h1v1h-1zM4 8h2v1h-2zM8 8h1v1h-1zM4 9h2v1h-2z"/></svg><svg class="moon" viewBox="0 0 10 10" width="10" height="10" shape-rendering="crispEdges" fill="currentColor"><path d="M3 0h4v1h-4zM2 1h3v1h-3zM1 2h3v1h-3zM1 3h3v1h-3zM1 4h3v1h-3zM1 5h3v1h-3zM2 6h3v1h-3zM3 7h6v1h-6zM4 8h4v1h-4z"/></svg></span></button>';

const RESUME = 'assets/Manishwaran-Murugan-Resume.pdf';
const EMAIL = 'muruganmanishwaran@gmail.com';
const DEMOS = ['golf', 'dog-lab', 'sfm'];   // the hand-written demos/<name>.html pages, for the sitemap (in the order of the cards on demos.html)
const GIZMO = `<svg class="gizmo" viewBox="0 0 40 32" width="40" height="32" aria-hidden="true">
        <g fill="none" stroke="currentColor" stroke-width="1">
          <line x1="18" y1="18" x2="32" y2="25"/>
          <line x1="18" y1="18" x2="4" y2="25"/>
          <line x1="18" y1="18" x2="18" y2="3"/>
        </g>
        <g font-size="7" fill="currentColor">
          <text x="34" y="30">x</text>
          <text x="0" y="30">y</text>
          <text x="21" y="7">z</text>
        </g>
      </svg>`;

// the right half of every page's header: nav keys, then resume / github / linkedin / email.
// index.html and demos.html carry a copy (b = ''), and demos/*.html (b = '../'); tests/projects.test.js checks they match.
function topRight(b, cur) {
  const keys = [['home', 'index.html'], ['projects', 'projects/index.html'], ['demos', 'demos.html']]
    .map(([n, h]) => `<a class="key" href="${b}${h}"${n === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  const sep = '<span class="sep" aria-hidden="true"> · </span>';
  return `<div class="top-r">
        <nav class="keys" aria-label="site">${keys}</nav>
        <p class="top-links"><a id="link-resume" class="resume" href="${b}${RESUME}" target="_blank" rel="noopener">resume<span aria-hidden="true">&nbsp;↓</span></a>${sep}<a id="link-github" href="https://github.com/Manishmrgn">github</a>${sep}<a id="link-linkedin" href="https://www.linkedin.com/in/Manishmrgn">linkedin</a>${sep}<a id="link-email" href="mailto:${EMAIL}">${EMAIL}</a></p>
      </div>`;
}

// the left half of every sub page's header: the name (desktop); on a phone the picture, role and availability too, so every page's
// header matches home's. demos/*.html carry a copy; the build rewrites it there.
function withBrand(html, page) {   // a hand-written page's brand copy, rewritten to brand() so it never drifts
  return html.replace(/<a class="brand" href="[^"]*">[\s\S]*?<\/a>(?=\s*<div class="top-r">)/, brand(page.startsWith('demos/') ? '../' : ''));
}
function brand(b) {
  return `<a class="brand" href="${b}index.html"><img class="brand-me" src="${b}assets/me.jpg" width="512" height="512" alt="" decoding="async"><span class="brand-text"><span class="brand-name">Manishwaran Murugan</span><span class="brand-role">ai agents · llm harnesses · computer vision</span><span class="brand-avail"><span>santa clara · ms cs '27</span><span>open to summer 2027 internships, full-time from jun 2027</span></span></span></a>`;
}

// b = path prefix back to the site root ('../' for projects/, '' for root pages); cur = 'projects' | 'demos'
function layout({ title, desc, url, image, body, b = '../', cur, scripts = [] }) {
  const t = esc(title), d = esc(desc);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${t}</title>
  <meta name="description" content="${d}">
  <meta name="color-scheme" content="light dark">
  <link rel="canonical" href="${esc(url)}">
  <meta name="theme-color" id="tc-light" content="#f5f4ef" media="(prefers-color-scheme: light)">
  <meta name="theme-color" id="tc-dark" content="#141413" media="(prefers-color-scheme: dark)">
  <script>var d=document.documentElement,t;try{t=localStorage.getItem("portfolio-theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.dataset.theme=t</script>
  <link rel="icon" href="${b}favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="${b}apple-touch-icon.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Manishwaran Murugan">
  <meta property="og:title" content="${t}">
  <meta property="og:description" content="${d}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(image || SITE + 'og-image.png')}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400&family=Silkscreen&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${b}css/style.css">
  <script defer src="${b}js/theme.js"></script>
  <script defer src="${b}js/site.js"></script>${scripts.map(j => `\n  <script defer src="${b}${j}"></script>`).join('')}
</head>
<body class="sub">
  <div class="page">
    <header class="masthead slim">
      ${brand(b)}
      ${topRight(b, cur)}
    </header>
    <main>
${body}
    </main>
    <footer class="foot">
      ${GIZMO}
      <p class="foot-line"><span class="foot-where">santa clara · <time id="clock">--:--</time></span> ${THEME_SW}</p>
    </footer>
  </div>
</body>
</html>
`;
}

const meta = p => [p.role, p.year].map(esc).join(' · ');
const pdfLink = (p, text) => `<a href="../${esc(p.pdf)}" target="_blank" rel="noopener">${text}</a>`;
// optional outside link (p.link = { href, label }), with an optional QR code of it (p.qr) at the bottom for phones
const outLink = p => `<a href="${esc(p.link.href)}" target="_blank" rel="noopener">${esc(p.link.label)}<span aria-hidden="true">&nbsp;↗</span></a>`;
// "with A, B · advisors: X, Y": the people, then the advisors once (the data marks each one 'advisor: …')
function withLine(w) {
  const adv = w.filter(x => /^advisor: /.test(x)).map(x => x.replace(/^advisor: /, '')), people = w.filter(x => !/^advisor: /.test(x));
  return [people.length ? 'with ' + people.join(', ') : '', adv.length ? (adv.length > 1 ? 'advisors: ' : 'advisor: ') + adv.join(', ') : '']
    .filter(Boolean).map(esc).join('<span class="sep"> · </span>');   // the separator becomes a line break on phones
}
const tags = p => `<ul class="proj-tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const list = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
// each figure opens the full image in a new tab; only the hero (above the fold) loads eagerly
const figure = (f, lazy) => `<figure><a href="../${esc(f.src)}" target="_blank" rel="noopener"><img src="../${esc(f.src)}" alt="${esc(f.alt)}"${lazy ? ' loading="lazy"' : ''}></a><figcaption>${esc(f.caption)}</figcaption></figure>`;

// prev/next follow the order in js/projects.js, wrapping at the ends
function projectPage(p, projects, i) {
  const n = projects.length, prev = projects[(i + n - 1) % n], next = projects[(i + 1) % n];
  const [hero, ...rest] = p.figures;
  const pdf = (p.pdf ? ` · ${pdfLink(p, esc(p.pdfLabel) + ' (pdf)<span aria-hidden="true">&nbsp;↗</span>')}` : '') + (p.link ? ` · ${outLink(p)}` : '');
  const body = `      <p class="back"><a href="index.html">← all projects</a><span class="proj-pos"> · ${i + 1} of ${n}</span></p>
      <article class="proj">
        <div class="proj-top">
          <div>
            <h1>${esc(p.title)}</h1>
            <p class="proj-meta">${meta(p)}${pdf}</p>${p.with && p.with.length ? `
            <p class="proj-with">${withLine(p.with)}</p>` : ''}
            ${tags(p)}
          </div>
          <canvas class="emblem proj-emblem" data-slug="${esc(p.slug)}" aria-hidden="true"></canvas>
        </div>
        <p class="proj-mypart"><b>my part:</b> ${esc(p.myPart)}</p>${hero ? `
        <div class="proj-hero">${figure(hero, false)}</div>` : ''}
        <div class="proj-grid">
          <section><h2>problem</h2><p>${esc(p.overview.problem)}</p></section>
          <section><h2>what I built</h2>${list(p.overview.built)}</section>
          <section class="proj-results"><h2>results</h2>${list(p.overview.results)}</section>
        </div>${rest.length ? `
        <div class="proj-figs">${rest.map(f => `
          ${figure(f, true)}`).join('')}
        </div>` : ''}${p.pdf ? `
        <p class="proj-pdf">${pdfLink(p, 'read the ' + esc(p.pdfLabel) + ' (pdf)<span aria-hidden="true">&nbsp;↗</span>')}</p>` : ''}${p.link ? `
        <p class="proj-link">${p.qr ? `<img src="../${esc(p.qr)}" width="112" height="112" alt="QR code for ${esc(p.link.label)}">` : ''}<span>${outLink(p)}${p.qr ? '<br>or scan it with your phone' : ''}</span></p>` : ''}
      </article>
      <nav class="proj-pn" aria-label="more projects"><a href="${esc(prev.slug)}.html" rel="prev">← ${esc(prev.title)}</a><span aria-hidden="true"> · </span><a href="${esc(next.slug)}.html" rel="next">next: ${esc(next.title)} →</a></nav>
      <p class="proj-talk">want to talk? <a href="mailto:${EMAIL}">email</a> · <a href="../${RESUME}" target="_blank" rel="noopener">resume</a></p>`;
  return layout({
    title: p.title + ' — Manishwaran Murugan', desc: p.oneLiner, cur: 'projects', scripts: ['js/emblem.js', 'js/reveal.js', 'js/back.js'],
    url: SITE + 'projects/' + p.slug + '.html',
    image: hero ? SITE + hero.src : null, body
  });
}

function indexPage(projects) {
  // a card per project with its voxel scene (js/emblem.js draws any canvas.emblem[data-slug]); on a phone the cards are a grid of
  // voxel tiles with short names that fills one screen (css)
  const n = projects.length, two = i => String(i).padStart(2, '0');
  const cards = projects.map((p, i) => `
        <li class="card">
          <a class="card-stage" href="${esc(p.slug)}.html" tabindex="-1" aria-hidden="true"><canvas class="emblem card-emblem" data-slug="${esc(p.slug)}"></canvas></a>
          <div class="card-text">
            <p class="card-n" aria-hidden="true">${two(i + 1)} / ${two(n)}</p>
            <h2><a href="${esc(p.slug)}.html"><span class="t-long">${esc(p.title)}</span><span class="t-short" aria-hidden="true">${esc(p.short || p.title)}</span></a></h2>
            <p class="card-year" aria-hidden="true">${esc(String(p.year))}</p>
            <p class="proj-meta">${meta(p)}</p>
            <p>${esc(p.oneLiner)}</p>
            ${tags(p)}
            <a href="${esc(p.slug)}.html">read more →</a>
          </div>
        </li>`).join('');
  return layout({
    title: 'Projects — Manishwaran Murugan', desc: 'Selected AI agent, computer vision and 3D projects by Manishwaran Murugan.',
    url: SITE + 'projects/', cur: 'projects', scripts: ['js/emblem.js'],
    body: `      <h1>projects</h1>\n      <ul class="cards proj-cards">${cards}\n      </ul>`
  });
}

function render(projects = PROJECTS) {
  const out = { 'projects/index.html': indexPage(projects) };
  projects.forEach((p, i) => { out['projects/' + p.slug + '.html'] = projectPage(p, projects, i); });
  const urls = [SITE, SITE + 'projects/', SITE + 'demos.html'].concat(DEMOS.map(d => SITE + 'demos/' + d + '.html'), projects.map(p => SITE + 'projects/' + p.slug + '.html'));
  out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
  return out;
}

// "css/style.css" -> "css/style.css?v=<8 hex of its content>", for this site's own css/js (not fonts, not other sites); page = its path from root
const HAND_PAGES = ['index.html', 'demos.html', '404.html'].concat(DEMOS.map(d => 'demos/' + d + '.html'));
const OWN_ASSET = /((?:src|href)=")((?:\.\.\/)*|\/)((?:css|js|assets\/models)\/[\w.-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"/g;
function stamp(html, page) {
  return html.replace(OWN_ASSET, (m, attr, pre, rel) => {
    const f = pre === '/' ? path.join(root, rel) : path.join(root, path.dirname(page), pre, rel);
    if (!fs.existsSync(f)) { console.error('missing file: ' + rel + ' (' + page + ')'); process.exit(1); }
    return attr + pre + rel + '?v=' + crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8) + '"';
  });
}

function main() {
  // fail early, naming the missing path
  PROJECTS.forEach(p => [p.pdf, p.qr].concat(p.figures.map(f => f.src)).filter(Boolean).forEach(f => {
    if (!fs.existsSync(path.join(root, f))) { console.error('missing file: ' + f + ' (' + p.slug + ')'); process.exit(1); }
  }));
  const out = render(), check = process.argv.includes('--check'), stale = [];
  Object.keys(out).filter(k => k.endsWith('.html')).forEach(k => { out[k] = stamp(out[k], k); });
  HAND_PAGES.forEach(k => { out[k] = stamp(withBrand(fs.readFileSync(path.join(root, k), 'utf8'), k), k); });   // hand-written: only the stamps change
  Object.keys(out).forEach(k => {
    const f = path.join(root, k);
    if (check) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== out[k]) stale.push(k); }
    else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, out[k]); }
  });
  const dir = path.join(root, 'projects');   // pages of projects removed from js/projects.js
  (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(n => n.endsWith('.html') && !out['projects/' + n]).forEach(n => {
    if (check) stale.push('projects/' + n); else fs.unlinkSync(path.join(dir, n));
  });
  if (stale.length) { console.error('stale:\n' + stale.join('\n')); process.exit(1); }
}

if (require.main === module) main();
else module.exports = { render, layout, topRight, brand, stamp, DEMOS };
