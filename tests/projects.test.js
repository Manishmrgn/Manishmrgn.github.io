/* Tests for js/projects.js — run with:  node tests/projects.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const PROJECTS = require(path.join(root, 'js', 'projects.js'));

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); }
}

test('every project has slug, title, oneLiner, role, myPart, tags (>=1), year, overview.problem, overview.built (>=1), overview.results (>=1)', () => {
  PROJECTS.forEach(p => {
    ['slug', 'title', 'oneLiner', 'role', 'myPart'].forEach(k => assert.ok(typeof p[k] === 'string' && p[k], p.slug + '.' + k));
    assert.ok(Array.isArray(p.tags) && p.tags.length >= 1, p.slug + ' tags');
    assert.ok(typeof p.year === 'number', p.slug + ' year');
    assert.ok(p.overview && p.overview.problem, p.slug + ' problem');
    assert.ok(p.overview.built.length >= 1, p.slug + ' built');
    assert.ok(p.overview.results.length >= 1, p.slug + ' results');
    assert.ok(Array.isArray(p.figures), p.slug + ' figures');
  });
});

test('slugs are unique and match /^[a-z0-9-]+$/', () => {
  const s = PROJECTS.map(p => p.slug);
  assert.strictEqual(new Set(s).size, s.length);
  s.forEach(x => assert.ok(/^[a-z0-9-]+$/.test(x), x));
});

test('every pdf and figure src exists on disk', () => {
  PROJECTS.forEach(p => {
    if (p.pdf) assert.ok(fs.existsSync(path.join(root, p.pdf)), p.pdf);
    p.figures.forEach(f => assert.ok(fs.existsSync(path.join(root, f.src)), f.src));
  });
});

test('pdf and pdfLabel are both present or both absent', () => {
  PROJECTS.forEach(p => assert.strictEqual(!!p.pdf, !!p.pdfLabel, p.slug));
});

test('the 8 projects come in the agreed order', () => {
  assert.deepStrictEqual(PROJECTS.map(p => p.slug), ['raster', 'debris', 'ohlone-ar', 'jacaranda', 'agent-harness', 'sft-data', 'ai-town', 'price-forecasting']);
});

// ── generator ──
const { spawnSync } = require('child_process');
const os = require('os');
const { render } = require(path.join(root, 'tools', 'build.js'));
const SITE = 'https://manishwaranmurugan.com/';
const pages = render();

test('render() has projects/index.html, one page per slug, and sitemap.xml', () => {
  assert.ok(pages['projects/index.html'] && pages['sitemap.xml']);
  PROJECTS.forEach(p => assert.ok(pages['projects/' + p.slug + '.html'], p.slug));
});

test('each project page has its own <title>, meta description, canonical and og:title/description/url/image', () => {
  PROJECTS.forEach(p => {
    const h = pages['projects/' + p.slug + '.html'];
    assert.ok(/<title>[^<]*<\/title>/.test(h) && h.includes(p.title.replace(/&/g, '&amp;')), p.slug + ' title');
    assert.ok(/<meta name="description" content="[^"]+"/.test(h), p.slug + ' desc');
    assert.ok(h.includes('<link rel="canonical" href="' + SITE + 'projects/' + p.slug + '.html">'), p.slug + ' canonical');
    ['og:title', 'og:description', 'og:url', 'og:image'].forEach(k => assert.ok(h.includes('property="' + k + '"'), p.slug + ' ' + k));
    assert.ok(h.includes('property="og:image" content="' + SITE + (p.figures[0] ? p.figures[0].src : 'og-image.png') + '"'), p.slug + ' og:image');
  });
});

test('html special characters are escaped everywhere', () => {
  const X = `A & <B> "C" 'D'`, E = 'A &amp; &lt;B&gt; &quot;C&quot; &#39;D&#39;';
  const fake = Object.assign({}, PROJECTS[0], {
    slug: 'fake', title: X, oneLiner: X, role: X, myPart: X, tags: [X], with: [X],
    overview: { problem: X, built: [X], results: [X] },
    figures: [{ src: 'assets/projects/raster/pipeline.jpg', alt: X, caption: X }], pdf: undefined, pdfLabel: undefined
  });
  const out = render([fake]);
  Object.keys(out).filter(k => k.endsWith('.html')).forEach(k => {
    const h = out[k];
    assert.ok(!h.includes('<B>') && !h.includes('"C"') && !h.includes("'D'"), k + ' has raw chars');
    assert.ok(h.includes(E), k + ' has escaped form');
  });
  const h = out['projects/fake.html'];
  assert.ok(new RegExp('<title>[^<]*' + E).test(h), 'title');
  assert.ok(h.includes('property="og:title" content="' + E), 'og:title');
  assert.ok(h.includes('alt="' + E + '"'), 'alt');
  assert.ok((h.match(new RegExp(E, 'g')) || []).length >= 10, 'all fields escaped');
});

test('no page embeds a pdf; pages without one have no pdf link', () => {
  PROJECTS.forEach(p => {
    const h = pages['projects/' + p.slug + '.html'];
    assert.ok(!h.includes('<object'), p.slug + ' has an <object>');
    if (!p.pdf) assert.ok(!h.includes('class="proj-pdf"') && !h.includes('(pdf)'), p.slug);
  });
});

test('pages with a pdf link it in the meta line and near the bottom, in a new tab', () => {
  PROJECTS.filter(p => p.pdf).forEach(p => {
    const h = pages['projects/' + p.slug + '.html'], a = '<a href="../' + p.pdf + '" target="_blank" rel="noopener">';
    assert.ok(h.includes('<p class="proj-meta">' + p.role + ' · ' + p.year + ' · ' + a + p.pdfLabel + ' (pdf)'), p.slug + ' meta');
    assert.ok(h.includes('<p class="proj-pdf">' + a + 'read the ' + p.pdfLabel + ' (pdf)'), p.slug + ' bottom');
  });
});

test('page order: meta, with, tags, my part, hero figure, problem; other figures after the results', () => {
  PROJECTS.forEach(p => {
    const h = pages['projects/' + p.slug + '.html'], at = s => h.indexOf(s);
    const seq = ['class="proj-meta"', p.with ? 'class="proj-with"' : null, 'class="proj-tags"', 'class="proj-mypart"',
      p.figures.length ? 'class="proj-hero"' : null, '<h2>problem</h2>', '<h2>results</h2>', p.figures.length > 1 ? 'class="proj-figs"' : null].filter(Boolean);
    seq.forEach((k, i) => assert.ok(at(k) > 0 && (!i || at(k) > at(seq[i - 1])), p.slug + ': ' + k));
    const hero = p.figures[0] && h.indexOf(p.figures[0].src, at('<main>'));   // (the head's og:image names it too)
    if (p.figures[0]) assert.ok(hero > at('class="proj-hero"') && hero < at('<h2>problem</h2>'), p.slug + ' hero');
  });
});

test('the with line names the advisors once', () => {
  const { render } = require(path.join(root, 'tools', 'build.js'));
  const two = render([Object.assign({}, PROJECTS[0], { with: ['A B', 'C D', 'advisor: Dr. E (X)', 'advisor: Dr. F (Y)'] })])['projects/' + PROJECTS[0].slug + '.html'];
  assert.ok(two.includes('<p class="proj-with">with A B, C D<span class="sep"> · </span>advisors: Dr. E (X), Dr. F (Y)</p>'), 'two advisors');
  const one = render([Object.assign({}, PROJECTS[0], { with: ['A B', 'advisor: Dr. E'] })])['projects/' + PROJECTS[0].slug + '.html'];
  assert.ok(one.includes('<p class="proj-with">with A B<span class="sep"> · </span>advisor: Dr. E</p>'), 'one advisor');
  PROJECTS.forEach(p => assert.ok(!/advisor: [^<]*advisor:/.test(pages['projects/' + p.slug + '.html']), p.slug + ' repeats advisor:'));
});

test('every figure links to its full image in a new tab', () => {
  PROJECTS.forEach(p => p.figures.forEach(f => {
    const h = pages['projects/' + p.slug + '.html'];
    assert.ok(h.includes('<a href="../' + f.src + '" target="_blank" rel="noopener"><img src="../' + f.src + '"'), p.slug + ' ' + f.src);
  }));
});

test('prev/next links follow the project order and wrap at the ends; then email and resume', () => {
  const n = PROJECTS.length;
  PROJECTS.forEach((p, i) => {
    const h = pages['projects/' + p.slug + '.html'], prev = PROJECTS[(i + n - 1) % n], next = PROJECTS[(i + 1) % n];
    assert.ok(h.includes('<a href="' + prev.slug + '.html" rel="prev">← ' + prev.title + '</a>'), p.slug + ' prev');
    assert.ok(h.includes('<a href="' + next.slug + '.html" rel="next">next: ' + next.title + ' →</a>'), p.slug + ' next');
    assert.ok(/want to talk\? <a href="mailto:muruganmanishwaran@gmail.com">email<\/a> · <a href="..\/assets\/Manishwaran-Murugan-Resume.pdf"/.test(h), p.slug + ' talk');
  });
});

test('every relative href/src in a generated page resolves to a file', () => {
  Object.keys(pages).filter(k => k.endsWith('.html')).forEach(k => {
    const re = /\b(?:href|src|data)="([^"]*)"/g; let m;
    while ((m = re.exec(pages[k]))) {
      const u = m[1];
      if (/^([a-z]+:|#|\/\/)/i.test(u)) continue;
      const f = path.join(root, path.dirname(k), u.split('#')[0].split('?')[0]);
      assert.ok(fs.existsSync(f), k + ' -> ' + u);
    }
  });
});

test('index.html and demos.html carry the same header links as the generated pages', () => {
  const { topRight } = require(path.join(root, 'tools', 'build.js'));
  [['index.html', 'home'], ['demos.html', 'demos']].forEach(([f, cur]) =>
    assert.ok(fs.readFileSync(path.join(root, f), 'utf8').includes(topRight('', cur)), f + ' header differs from topRight() in tools/build.js'));
});

test('back link: labelled for a same-site referrer, plain link otherwise', () => {
  const backLabel = require(path.join(root, 'js', 'back.js'));
  const F = 'file:///Users/me/site/', H = 'https://manishwaranmurugan.com/';
  [[F + 'index.html', F + 'projects/raster.html', '← home'],
   [F + 'index.html#sfm', F + 'projects/raster.html', '← home'],
   [F + 'projects/index.html', F + 'projects/raster.html', '← all projects'],
   [F + 'projects/debris.html', F + 'projects/raster.html', '← back'],
   [F + 'demos.html', F + 'projects/raster.html', '← back'],
   ['file:///Users/me/other/index.html', F + 'projects/raster.html', null],
   [H, H + 'projects/raster.html', '← home'],
   [H + 'index.html', H + 'projects/raster.html', '← home'],
   [H + 'projects/', H + 'projects/raster.html', '← all projects'],
   [H + 'projects/index.html?x=1', H + 'projects/raster.html', '← all projects'],
   [H + 'projects/ai-town.html', H + 'projects/raster.html', '← back'],
   ['https://www.google.com/', H + 'projects/raster.html', null],
   ['http://manishwaranmurugan.com/', H + 'projects/raster.html', null],
   ['', H + 'projects/raster.html', null]
  ].forEach(([ref, here, want]) => assert.strictEqual(backLabel(ref, here), want, ref));
});

test('every project page has one back link, a plain link to the projects index (with "n of N" after it), and loads js/back.js', () => {
  PROJECTS.forEach((p, i) => {
    const h = pages['projects/' + p.slug + '.html'];
    assert.strictEqual((h.match(/class="back"/g) || []).length, 1, p.slug);
    assert.ok(h.includes('<p class="back"><a href="index.html">← all projects</a><span class="proj-pos"> · ' + (i + 1) + ' of ' + PROJECTS.length + '</span></p>'), p.slug);
    assert.ok(h.includes('<script defer src="../js/back.js"></script>'), p.slug);
  });
});

test('build --check passes', () => {
  const r = spawnSync('node', [path.join(root, 'tools', 'build.js'), '--check'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
});

test('sitemap lists /, /projects/, /demos.html and every project page', () => {
  const s = pages['sitemap.xml'];
  [SITE, SITE + 'projects/', SITE + 'demos.html'].concat(PROJECTS.map(p => SITE + 'projects/' + p.slug + '.html'))
    .forEach(u => assert.ok(s.includes('<loc>' + u + '</loc>'), u));
});

// ── demos: the chooser (demos.html) and one hand-written page per demo (demos/<name>.html) ──
const { DEMOS } = require(path.join(root, 'tools', 'build.js'));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const GOLF_SUMMARY = 'gradient descent played as voxel mini-golf. pick a learning rate and an optimizer, then sink the ball in as few steps as you can.';
const DOG_SUMMARY = 'my dog learning to eat my homework, by reinforcement learning, live in your browser. one button walks you through it.';
const SFM_SUMMARY = 'structure from motion, rebuilt from cameras you drag. move them around a voxel object and watch points appear in 3D.';
// title, card summary (= meta description) and "why I built it" (verbatim, approved text)
const DEMO_TEXT = {
  golf: { title: 'Gradient golf', summary: GOLF_SUMMARY,
    why: 'gradient descent was the first algorithm I learned, in Andrew Ng\'s machine learning course, and it\'s what got me into ML and AI. the idea that a model "walks downhill" on its own error stuck with me, so I turned it into a game you can play.' },
  'dog-lab': { title: 'Dog lab', summary: DOG_SUMMARY,
    why: 'I learned reinforcement learning this quarter in my AI course at Santa Clara with Dr. Tianxin Zhou, and enjoyed it enough to build this: a dog that learns from nothing but rewards.' },
  sfm: { title: 'SfM in a box', summary: SFM_SUMMARY,
    why: 'I learned structure from motion during my research internship at IISc, where we rebuilt scenes from drone photos in 3D and used markers to give them real-world scale. this is the core idea, small enough to play with.' }
};
const DEMO_SCRIPTS = /src="[^"]*(brain|dog|sfm-core|sfm|golf-core|golf|split|lucky-cat|temple|snack-machine|golf-props)\.js(\?v=[0-9a-f]+)?"/;

test('DEMOS lists golf, dog lab, sfm in that order, and the sitemap has a page for each', () => {
  assert.deepStrictEqual(DEMOS, ['golf', 'dog-lab', 'sfm']);
  DEMOS.forEach(d => assert.ok(pages['sitemap.xml'].includes('<loc>' + SITE + 'demos/' + d + '.html</loc>'), d));
});

test('demos.html: the chooser line, three cards in order, each one link with its picture; no demo scripts, no blurbs', () => {
  const h = read('demos.html');
  assert.ok(h.includes("interactive versions of ideas I've learned. pick one."), 'intro line');
  assert.ok(!h.includes('a few concepts i loved learning'), 'old intro still there');
  assert.ok(!DEMO_SCRIPTS.test(h), 'loads a demo script: ' + (h.match(DEMO_SCRIPTS) || [])[0]);
  assert.ok(!/demo-blurb|demo-explain|showcase-tabs/.test(h), 'old blurbs or tabs still there');
  const cards = [...h.matchAll(/<a class="demo-card" href="([^"]+)">[\s\S]*?<img src="([^"]+)"[^>]* alt="([^"]+)"/g)];
  assert.deepStrictEqual(cards.map(m => m[1]), DEMOS.map(d => 'demos/' + d + '.html'));
  DEMOS.forEach(name => assert.ok(h.includes('<span class="demo-card-sum">' + DEMO_TEXT[name].summary + '</span>'), name + ' card summary'));
  cards.forEach(([, , src]) => {
    assert.ok(/^assets\/demos\/[a-z-]+\.(png|jpg)$/.test(src) && fs.existsSync(path.join(root, src)), src);
    assert.ok(fs.statSync(path.join(root, src)).size <= 120 * 1024, src + ' is over 120 KB');
  });
});

test('each demo page: header copy, title, description, canonical, og tags with its card picture, back link, the four sections', () => {
  const { topRight } = require(path.join(root, 'tools', 'build.js'));
  DEMOS.forEach(name => {
    const d = DEMO_TEXT[name], f = 'demos/' + name + '.html', h = read(f), img = SITE + 'assets/demos/' + name;
    assert.ok(h.includes(topRight('../', 'demos')), f + ' header differs from topRight()');
    assert.ok(h.includes('<title>' + d.title + ' — Manishwaran Murugan</title>'), f + ' title');
    assert.ok(h.includes('<meta name="description" content="' + d.summary + '">'), f + ' description = the card summary');
    assert.ok(h.includes('<link rel="canonical" href="' + SITE + f + '">'), f + ' canonical');
    assert.ok(h.includes('<meta property="og:url" content="' + SITE + f + '">'), f + ' og:url');
    assert.ok(new RegExp('<meta property="og:image" content="' + img + '\\.(png|jpg)">').test(h), f + ' og:image');
    ['og:title', 'og:description'].forEach(k => assert.ok(h.includes('property="' + k + '"'), f + ' ' + k));
    assert.ok(h.includes('<p class="back"><a href="../demos.html">← all demos</a></p>'), f + ' back link');
    ['the idea', 'what you see', 'try this', 'why I built it'].forEach(s => assert.ok(h.includes('<h2>' + s + '</h2>'), f + ' ' + s));
    assert.ok(h.includes('<p>' + d.why + '</p>'), f + ' why I built it, verbatim');
    assert.ok(!/role="tabpanel"|showcase-tabs|split-toggle|js\/split\.js/.test(h), f + ' has tab or split leftovers');
    const re = /\b(?:href|src)="([^"]*)"/g; let m;
    while ((m = re.exec(h))) if (!/^([a-z]+:|#|\/\/)/i.test(m[1])) assert.ok(fs.existsSync(path.join(root, 'demos', m[1].split(/[?#]/)[0])), f + ' -> ' + m[1]);
  });
  assert.ok(read('demos/sfm.html').includes('<a href="../projects/raster.html">related project: RASTER, true-scale 3D reconstruction →</a>'), 'sfm raster link');
});

test('each demo page loads only its own demo scripts', () => {
  const own = { golf: ['golf-props', 'golf-core', 'golf'], 'dog-lab': ['brain', 'dog'], sfm: ['sfm-core', 'lucky-cat', 'temple', 'snack-machine', 'sfm'] };
  DEMOS.forEach(name => {
    const got = [...read('demos/' + name + '.html').matchAll(/src="[^"]*\/([a-z-]+)\.js(?:\?v=[0-9a-f]+)?"/g)].map(m => m[1]).filter(n => DEMO_SCRIPTS.test('src="' + n + '.js"'));
    assert.deepStrictEqual(got, own[name], name);
  });
});

test('the dog lab names the professor once (a one-line change)', () => {
  assert.strictEqual((read('demos/dog-lab.html').match(/Tianxin Zhou/g) || []).length, 1);
});

function tempSite() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-'));
  ['js', 'css', 'demos', path.join('assets', 'models')].forEach(s => fs.cpSync(path.join(root, s), path.join(d, s), { recursive: true }));   // pages stamp their css/js
  ['index.html', 'demos.html', '404.html'].forEach(f => fs.copyFileSync(path.join(root, f), path.join(d, f)));
  fs.cpSync(path.join(root, 'assets', 'projects'), path.join(d, 'assets', 'projects'), { recursive: true });
  fs.cpSync(path.join(root, 'assets', 'papers'), path.join(d, 'assets', 'papers'), { recursive: true });
  return d;
}
const build = (d, ...args) => spawnSync('node', [path.join(root, 'tools', 'build.js'), ...args], { encoding: 'utf8', env: Object.assign({}, process.env, { BUILD_ROOT: d }) });

test('pages link their own css/js with a content version; a changed file makes --check name the stale pages', () => {
  const d = tempSite(), crypto = require('crypto');
  assert.strictEqual(build(d).status, 0);
  const v = f => crypto.createHash('sha1').update(fs.readFileSync(path.join(d, f))).digest('hex').slice(0, 8);
  const home = fs.readFileSync(path.join(d, 'index.html'), 'utf8'), golf = fs.readFileSync(path.join(d, 'demos', 'golf.html'), 'utf8'), raster = fs.readFileSync(path.join(d, 'projects', 'raster.html'), 'utf8');
  assert.ok(home.includes('href="css/style.css?v=' + v('css/style.css') + '"') && home.includes('src="js/projects.js?v=' + v('js/projects.js') + '"'), 'home');
  assert.ok(golf.includes('src="../js/golf.js?v=' + v('js/golf.js') + '"') && golf.includes('src="../assets/models/golf-props.js?v=' + v('assets/models/golf-props.js') + '"'), 'demo page');
  assert.ok(raster.includes('href="../css/style.css?v=' + v('css/style.css') + '"') && raster.includes('src="../js/back.js?v='), 'project page');
  assert.ok(!/(src|href)="[^"]*fonts\.googleapis[^"]*\?v=/.test(home), 'other sites are left alone');
  assert.strictEqual(build(d, '--check').status, 0);
  fs.appendFileSync(path.join(d, 'js', 'golf.js'), '\n// edited\n');
  const r = build(d, '--check');
  assert.strictEqual(r.status, 1);
  assert.ok(r.stderr.includes('demos/golf.html') && !/^index\.html$/m.test(r.stderr) && !r.stderr.includes('demos/sfm.html'), r.stderr);   // home no longer loads the demos
  assert.strictEqual(build(d).status, 0);
  assert.strictEqual(build(d, '--check').status, 0);
  fs.rmSync(d, { recursive: true });
});

test('build --check exits 1 and names a stale page', () => {
  const d = tempSite();
  assert.strictEqual(build(d).status, 0);
  assert.strictEqual(build(d, '--check').status, 0);
  fs.appendFileSync(path.join(d, 'projects', 'raster.html'), '<!-- edited -->');
  const r = build(d, '--check');
  assert.strictEqual(r.status, 1);
  assert.ok(r.stderr.includes('projects/raster.html'), r.stderr);
  fs.rmSync(d, { recursive: true });
});

test('a page left over from a removed project is flagged by --check and deleted by build', () => {
  const d = tempSite();
  assert.strictEqual(build(d).status, 0);
  const old = path.join(d, 'projects', 'old-project.html');
  fs.writeFileSync(old, '<!doctype html>');
  const r = build(d, '--check');
  assert.strictEqual(r.status, 1);
  assert.ok(r.stderr.includes('projects/old-project.html'), r.stderr);
  assert.strictEqual(build(d).status, 0);
  assert.ok(!fs.existsSync(old), 'leftover page still there after build');
  fs.rmSync(d, { recursive: true });
});

test('build fails naming a missing pdf and writes nothing', () => {
  const d = tempSite();
  const f = path.join(d, 'js', 'projects.js');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('assets/papers/raster-poster.pdf', 'assets/papers/nope.pdf'));
  const r = build(d);
  assert.strictEqual(r.status, 1);
  assert.ok(r.stderr.includes('assets/papers/nope.pdf'), r.stderr);
  assert.ok(!fs.existsSync(path.join(d, 'projects')) && !fs.existsSync(path.join(d, 'sitemap.xml')));
  fs.rmSync(d, { recursive: true });
});

test('an outside link shows in the meta line and at the bottom, with its QR code only when there is one', () => {
  const L = { href: 'https://example.com/a?b=1&c=2', label: 'get it' }, A = '<a href="https://example.com/a?b=1&amp;c=2" target="_blank" rel="noopener">get it';
  const base = Object.assign({}, PROJECTS[0], { pdf: '', pdfLabel: '' });
  const withQr = render([Object.assign({}, base, { link: L, qr: 'assets/q.svg' })])['projects/' + base.slug + '.html'];
  assert.ok(withQr.includes('<p class="proj-meta">' + base.role + ' · ' + base.year + ' · ' + A), 'meta');
  assert.ok(withQr.includes('<p class="proj-link"><img src="../assets/q.svg" width="112" height="112" alt="QR code for get it"><span>' + A), 'bottom + qr');
  const noQr = render([Object.assign({}, base, { link: L })])['projects/' + base.slug + '.html'];
  assert.ok(noQr.includes('<p class="proj-link"><span>' + A) && !noQr.includes('QR code'), 'no qr');
  const none = render([base])['projects/' + base.slug + '.html'];
  assert.ok(!none.includes('proj-link'), 'no link');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
