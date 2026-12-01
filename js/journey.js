/* journey.js — home's "my journey" timeline in voxels (2026-12-01): a little landmark at each stop, from his photos (VIT's main pillar,
 * IISc's Main Building, Mission Santa Clara, ITC's terracotta-and-grey building, Dimaag-AI's glass office), a line down the side, and a tiny voxel
 * him who walks the road to whichever stop you point at. Drawn once per size; only the walker animates. */
(function () {
  'use strict';
  var journey = document.querySelector('.journey'), tl = journey && journey.querySelector('.timeline');
  if (!tl || !document.createElement('canvas').getContext) return;
  var stops = Array.prototype.slice.call(tl.querySelectorAll('.stop'));
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var GUTTER = 128;                  // px of the column the voxels get (keep in step with .js .journey .timeline in css)
  var ROAD_X = 16;                   // the road's centre, px from the left
  var LAND_X = 72;                   // each landmark's centre, px from the left: midway between the road and the text (GUTTER)
  var LAND_PAD = 3;                  // px kept clear above and below each landmark inside its stop, so neighbours never touch
  var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  cv.className = 'journey-cv'; cv.setAttribute('aria-hidden', 'true');
  tl.parentNode.insertBefore(cv, tl);
  journey.classList.add('voxels');

  // ─────────────────────────────── voxel shapes, one per stop ───────────────────────────────
  // a shape = [x, y, z, colour] cubes; x runs to the screen's lower right, y to the lower left, z up. The +y face is the front.
  function fill(o, x0, x1, y0, y1, z0, z1, c) {
    for (var x = x0; x < x1; x++) for (var y = y0; y < y1; y++) for (var z = z0; z < z1; z++) {
      var col = typeof c === 'function' ? c(x, y, z) : c; if (col) o.push([x, y, z, col]);
    }
  }
  var DARK = '#3b302a', CREAM = '#ecdcc0', TILE = '#b5543c';
  function stepsUp(o, x0, x1, y0, y1, z0, n, c, inset) { for (var k = 0; k < n; k++) { var i = Math.floor(k * (inset || 1)); fill(o, x0 + i, x1 - i, y0 + i, y1 - i, z0 + k, z0 + k + 1, c); } }
  function leaves(o, cx, cy, cz, r, seed) {                  // a round clump of leaves
    for (var x = -r; x <= r; x++) for (var y = -r; y <= r; y++) for (var z = -r; z <= r; z++)
      if (x * x + y * y + z * z * 1.6 <= r * r && Math.sin((x + seed) * 12.9 + y * 78.2 + z * 37.7) > -0.6) o.push([cx + x, cy + y, cz + z, (x + z + seed) % 3 ? '#5f9e44' : '#7fbf5a']);
  }
  var SHAPES = {   // drawn at a fine grid (0.625 px a voxel: 1.25 / SUB) so each building keeps its details
    mission: function (o) {          // Mission Santa Clara (his photos): a white painted facade, rose window, baroque gable, the white bell tower and its red-orange dome, the cross, palms
      var CREAM = '#f4f0e8';
      fill(o, 0, 26, 0, 20, 0, 22, function (x, y, z) {
        if (y !== 19) return z === 21 ? '#d8d0c0' : CREAM;
        if (x >= 11 && x <= 14 && (z < 8 || (z === 8 && x >= 12 && x <= 13))) return '#5a3d2b';            // the arched door
        if ((x === 4 || x === 5 || x === 20 || x === 21) && z >= 11 && z <= 14) return DARK;              // windows
        if (Math.hypot(x - 12.5, z - 16.5) <= 1.6) return DARK;                                            // the round window
        if ((x === 7 || x === 18) && z >= 15 && z <= 17) return '#ffffff';                                 // niches, their saints
        if (x === 2 || x === 9 || x === 16 || x === 23) return '#e2dccf';                                  // painted pilasters
        if (z === 21 || z === 10) return '#d8d0c0';                                                        // cornices
        return CREAM;
      });
      for (var k = 0; k < 10; k++) { var half = Math.round(11 - k * 1.05 - (k > 6 ? 1 : 0)); fill(o, 13 - half, 13 + half, 17, 20, 22 + k, 23 + k, k === 3 ? function (x) { return Math.abs(x - 12.5) < 1 ? DARK : '#f7f4ee'; } : '#f7f4ee'); }   // the gable
      fill(o, 12, 14, 18, 19, 32, 37, DARK); fill(o, 10, 16, 18, 19, 34, 35, DARK);                       // its cross
      for (k = 0; k < 9; k++) fill(o, 0, 26, k * 2, k * 2 + 2, 22 + Math.min(k, 8 - k), 23 + Math.min(k, 8 - k), (k + Math.floor(k / 2)) % 2 ? TILE : '#a24a34');   // the tile roof
      fill(o, -10, 0, 8, 20, 0, 38, function (x, y, z) {                                                    // the bell tower
        var face = y === 19 ? x : x === -1 ? y - 8 : -1;
        if (face >= 0 && z >= 29 && z <= 34 && (face % 5 === 2 || face % 5 === 3) && !(z === 34 && face % 5 === 3)) return DARK;   // belfry arches
        if (z === 27 || z === 36) return '#d8d0c0';
        return CREAM;
      });
      stepsUp(o, -10, 0, 8, 18, 38, 5, '#c8603f'); fill(o, -6, -4, 12, 14, 43, 46, '#f4f0e8'); fill(o, -6, -4, 12, 14, 46, 47, '#c8603f');   // the red-orange dome, its white lantern
      fill(o, -5, -4, 13, 14, 46, 51, DARK); fill(o, -7, -2, 13, 14, 48, 49, DARK);                         // and cross
      fill(o, 18, 20, 26, 28, 0, 16, '#6b4a2e'); fill(o, 14, 24, 26, 28, 11, 13, '#6b4a2e');               // the wooden cross out front
      fill(o, 31, 33, 25, 27, 0, 26, function (x, y, z) { return z % 3 ? '#7a5a3a' : '#5e4630'; });        // a palm
      [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].forEach(function (d) { for (var r = 1; r < 7; r++) fill(o, 31 + d[0] * r, 33 + d[0] * r, 25 + d[1] * r, 27 + d[1] * r, 26 - Math.floor(r * r / 6), 27 - Math.floor(r * r / 6), r % 2 ? '#5f9e44' : '#4c8236'); });
    },
    office: function (o) {           // Dimaag-AI: a two-storey glass office, its black M on a sign, solar panels on the roof
      var M = ['X.......X', 'XX.....XX', 'X.X...X.X', 'X..X.X..X', 'X...X...X'];
      fill(o, 0, 28, 0, 16, 0, 20, function (x, y, z) {
        var front = y === 15, side = x === 27;
        if (z === 0 || z === 10 || z === 19) return '#e7e9ea';
        if (front && x >= 8 && x <= 20 && z >= 12 && z <= 18) return x >= 10 && x <= 18 && z >= 13 && z <= 17 && M[17 - z][x - 10] === 'X' ? '#141414' : '#f4f4f2';
        if (front && x >= 12 && x <= 15 && z < 8) return '#1c2a33';                                       // the doors
        if ((front && x % 3 === 0) || (side && y % 3 === 0)) return '#4d5d68';                              // mullions
        return z > 14 ? '#9cc0d4' : z > 6 ? '#86afc6' : '#7aa3bb';
      });
      fill(o, -1, 29, -1, 17, 20, 21, '#e7e9ea');
      fill(o, 10, 18, 16, 20, 8, 9, '#e7e9ea'); fill(o, 10, 11, 18, 20, 0, 8, '#bdb8ad'); fill(o, 17, 18, 18, 20, 0, 8, '#bdb8ad');   // the entrance canopy
      for (var x = 2; x < 26; x += 5) for (var y = 2; y < 14; y += 4) { fill(o, x, x + 4, y, y + 3, 21, 22, '#2c3e66'); fill(o, x, x + 4, y, y + 1, 22, 23, '#3d5487'); }   // solar panels
      leaves(o, -3, 18, 4, 3, 1); leaves(o, 30, 18, 4, 3, 2);
    },
    tower: function (o) {            // ITC Infotech (his photo): a pale grey block of fine vertical lines behind, terracotta slabs of different heights in front, tall dark window strips
      fill(o, 0, 22, 0, 10, 0, 36, function (x, y, z) {
        if (z >= 35) return '#f2f2f0';
        if (y === 9 && z >= 28 && z <= 33 && x >= 15 && x <= 20 && Math.abs(x - 17.5) <= (33 - z) * 0.5 + 0.2) return '#22346e';   // the ITC triangle
        return (y === 9 ? x : x === 21 ? y : 0) % 2 ? '#b9c0c4' : '#e3e6e7';
      });
      var slab = function (x0, x1, y0, y1, h, col) {       // a terracotta slab: narrow dark window strips up its faces, a white cap
        fill(o, x0, x1, y0, y1, 0, h, function (x, y, z) {
          if (z === h - 1) return '#f2f2f0';
          var fx = y === y1 - 1 ? x - x0 : -1, fy = x === x1 - 1 ? y - y0 : -1;
          if (z > 1 && z < h - 2 && ((fx >= 0 && fx % 3 === 1) || (fy >= 0 && fy % 3 === 1))) return '#4f565c';
          return col;
        });
      };
      slab(1, 8, 10, 17, 30, '#c46c45'); slab(8, 14, 12, 20, 36, '#b9633f'); slab(14, 21, 9, 16, 26, '#c46c45'); slab(21, 27, 5, 12, 20, '#b9633f');
      fill(o, -4, 1, 12, 18, 0, 14, function (x, y, z) { return z === 13 ? '#f2f2f0' : (y + z) % 2 ? '#9fb1bb' : '#bccad1'; });   // a low glass block
      fill(o, -6, 30, 18, 22, 0, 1, '#6fae4f');
    },
    iisc: function (o) {             // IISc's Main Building (his photo): red-roofed wings with arched windows, the granite middle, the clock tower and its dome
      var wing = function (x0, x1) {
        fill(o, x0, x1, 0, 12, 0, 16, function (x, y, z) {
          if (z === 15 || z === 8) return '#cfc6b4';
          if (y === 11 && (x - x0) % 3 === 1 && ((z >= 2 && z <= 5) || (z >= 10 && z <= 13))) return DARK;   // arched windows
          return CREAM;
        });
        for (var k = 0; k < 5; k++) fill(o, x0, x1, k, 12 - k, 16 + k, 17 + k, k % 2 ? TILE : '#a24a34');   // the tile roof
      };
      wing(-24, -6); wing(6, 24);
      fill(o, -6, 6, -2, 14, 0, 24, function (x, y, z) {
        if (y === 13 && Math.abs(x + 0.5) <= 2 && (z < 8 || (z === 8 && Math.abs(x + 0.5) <= 1))) return DARK;   // the entrance arch
        if (y === 13 && (z === 12 || z === 13) && x % 3 === 0) return DARK;
        return z === 23 || z === 11 ? '#bfb5a0' : '#d9cdb5';
      });
      for (var k = 0; k < 4; k++) fill(o, -6 + k * 2, 6 - k * 2, 12, 14, 24 + k, 25 + k, '#d9cdb5');           // the pediment
      fill(o, -4, 4, 2, 10, 24, 50, function (x, y, z) {
        var f = y === 9 ? x + 4 : x === 3 ? y - 2 : -1;
        if (f >= 0 && z >= 40 && z <= 45 && Math.hypot(f - 3.5, z - 42.5) <= 2.4) return Math.abs(f - 3.5) < 0.6 && z >= 42 || (z === 42 && f >= 3 && f <= 5) ? '#2a2a2a' : '#fbfaf5';   // the clock
        if (f >= 0 && z >= 31 && z <= 36 && f % 3 !== 0 && !(z === 36 && f % 3 === 2)) return DARK;          // belfry arches
        return z === 38 || z === 47 ? '#bfb5a0' : CREAM;
      });
      stepsUp(o, -4, 4, 2, 10, 50, 4, '#cdb991'); fill(o, -1, 1, 5, 7, 54, 57, '#e6d9bd'); fill(o, -1, 0, 6, 7, 57, 62, '#8a7a5a');
      fill(o, -26, 26, 14, 18, 0, 1, '#6fae4f'); leaves(o, -24, 16, 3, 3, 3); leaves(o, 24, 16, 3, 3, 4);
    },
    vit: function (o) {              // VIT's main pillar (his photo): the square window up top, the crest, VIT UNIVERSITY, the name block at its foot
      fill(o, -6, 18, -2, 12, 0, 4, function (x, y, z) { return z === 3 ? '#cfc9bd' : '#b3ad9f'; });
      fill(o, 0, 12, 0, 8, 4, 58, function (x, y, z) {
        if (z >= 46 && z <= 51 && x >= 4 && x <= 7) return y === 7 || y === 0 ? (y === 7 ? '#2e2a26' : '#9fc4e0') : null;   // the square window, sky through it
        if (y === 7 && Math.hypot(x - 5.5, z - 38.5) <= 2.2) return Math.hypot(x - 5.5, z - 38.5) < 1 ? '#d9b44a' : '#2f3d7c';   // the crest
        var VIT = ['X.X.XXX.XXX', 'X.X..X...X.', 'X.X..X...X.', 'X.X..X...X.', '.X..XXX..X.'];          // "VIT", big, as on the gate
        if (y === 7 && z >= 28 && z <= 32 && x >= 0 && x <= 10) return VIT[32 - z][x] === 'X' ? '#26305e' : '#ebe5d8';
        if (y === 7 && z === 26 && x >= 1 && x <= 10 && x % 2) return '#5a5a5a';                           // "UNIVERSITY"
        return z % 6 === 0 ? '#ddd6c7' : '#ebe5d8';
      });
      fill(o, -1, 13, 8, 9, 8, 27, function (x, y, z) { return z >= 10 && z <= 24 && z % 3 === 1 && x >= 1 && x <= 11 && (x * 7 + z) % 3 ? '#3a3a3a' : '#f1ece1'; });   // "VELLORE INSTITUTE OF TECHNOLOGY"
      leaves(o, 16, -4, 12, 5, 5); fill(o, -6, 18, 10, 12, 4, 5, '#6fae4f');
    }
  };
  var KINDS = ['mission', 'office', 'tower', 'iisc', 'vit'];   // in the order of the stops (newest first)

  var SUB = 2;                       // each voxel is split SUB x SUB x SUB, textured by material (his ask: 5x the voxels)
  function hashv(a, b, c) { var h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); }
  function textured(c, x, y, z) {    // brick courses on terracotta and tile, stone grain on cream, glints on glass, a little grain everywhere
    var n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, k = 0.975 + hashv(x, y, z) * 0.05;
    if (c === TILE || c === '#a24a34') k *= z % 2 === 0 ? 0.86 : 1;                                                 // roof tiles: their courses
    else if (r > 200 && g > 190 && b > 160 && r - b < 60) k *= z % 4 === 0 ? 0.93 : 1;                              // cream stone: courses
    else if (b > r + 20) k *= hashv(x, z, y) > 0.93 ? 1.25 : 1;                                                       // glass: a glint
    return 'rgb(' + [r, g, b].map(function (v) { return Math.min(255, Math.round(v * k)); }).join(',') + ')';
  }
  function shape(kind) {             // cubes back to front, the hidden ones culled
    var base = []; SHAPES[kind](base);
    var o = [];
    base.forEach(function (v) {
      for (var i = 0; i < SUB; i++) for (var j = 0; j < SUB; j++) for (var k = 0; k < SUB; k++) {
        var X = v[0] * SUB + i, Y = v[1] * SUB + j, Z = v[2] * SUB + k;
        o.push([X, Y, Z, v[3].charAt(0) === '#' ? textured(v[3], X, Y, Z) : v[3]]);
      }
    });
    var seen = new Set(), K = function (x, y, z) { return ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512); };   // numeric keys: string keys for ~100k cubes cost ~100 ms on load
    o.forEach(function (v) { seen.add(K(v[0], v[1], v[2])); });
    return o.filter(function (v) { return !(seen.has(K(v[0], v[1], v[2] + 1)) && seen.has(K(v[0] + 1, v[1], v[2])) && seen.has(K(v[0], v[1] + 1, v[2]))); })
            .sort(function (a, b) { return a[0] + a[1] - b[0] - b[1] || a[2] - b[2]; });
  }
  var shadeMemo = {};
  function shadeOf(c, k) {
    var m = shadeMemo[c] || (shadeMemo[c] = {});               // a voxel colour repeats thousands of times: parse it once
    if (m[k]) return m[k];
    var n = c.charAt(0) === '#' ? parseInt(c.slice(1), 16) : null, rgb = n === null ? c.match(/\d+/g).map(Number) : [n >> 16, (n >> 8) & 255, n & 255];
    return (m[k] = 'rgb(' + rgb.map(function (v) { return Math.round(v * k); }).join(',') + ')');
  }
  function cube(X, Y, u, c) {        // one cube, its top vertex at (X, Y)
    var h = u / 2;
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + u, Y + h); ctx.lineTo(X, Y + u); ctx.lineTo(X - u, Y + h); ctx.fill();
    ctx.fillStyle = shadeOf(c, 0.86); ctx.beginPath(); ctx.moveTo(X - u, Y + h); ctx.lineTo(X, Y + u); ctx.lineTo(X, Y + 2 * u); ctx.lineTo(X - u, Y + h + u); ctx.fill();
    ctx.fillStyle = shadeOf(c, 0.7); ctx.beginPath(); ctx.moveTo(X + u, Y + h); ctx.lineTo(X, Y + u); ctx.lineTo(X, Y + 2 * u); ctx.lineTo(X + u, Y + h + u); ctx.fill();
  }
  function extent(vox) {             // a shape's drawn height in voxel units: top and bottom of its cubes relative to its ground
    var t = 1e9, b = -1e9;
    vox.forEach(function (v) { var y = (v[0] + v[1]) / 2 - v[2] - 1; t = Math.min(t, y); b = Math.max(b, y + 2); });
    return { top: t, bottom: b };
  }
  function draw(vox, cx, by, u) {    // a shape, centred on cx, its ground at by
    var minX = 1e9, maxX = -1e9;
    vox.forEach(function (v) { var s = (v[0] - v[1]) * u; minX = Math.min(minX, s); maxX = Math.max(maxX, s); });
    var ox = cx - (minX + maxX) / 2;
    vox.forEach(function (v) { cube(ox + (v[0] - v[1]) * u, by + (v[0] + v[1]) * u / 2 - v[2] * u - u, u, v[3]); });
  }
  // click a building: its voxels fly apart and reassemble as that place's logo; click again for the next (SCU's HCI Lab, IISc's AIRL), then back
  var LOGOS = [['scu', 'hci-lab'], ['dimaag'], ['itc'], ['iisc', 'airl'], ['vit']];   // per stop, in KINDS order
  var LOGO_DIR = document.currentScript ? new URL('../assets/journey/', document.currentScript.src).href : 'assets/journey/';
  var logoImg = LOGOS.map(function (list) { return list.map(function (n) { var im = new Image(); im.src = LOGO_DIR + n + '.png'; return im; }); });
  var MORPH_MS = 850;
  var state = LOGOS.map(function () { return 0; });              // 0 = the building, k = its k-th logo
  var parts = [], anims = [], caches = [], bands = [];           // per stop: current particles [x, y, size, colour], a morph in flight, its cached drawing, its band [top, height]
  var shapes = null, exts = null;      // built after the first layout, when idle (~250 ms of work: not on the load's critical path, and never on phones, where the journey is hidden)

  function buildingParts(i, u) {      // the landmark as particles in canvas px (same maths as draw())
    var vox = shapes[i], s = stops[i], mid = s.offsetTop + s.offsetHeight / 2, by = mid - (exts[i].top + exts[i].bottom) / 2 * u;
    var minX = 1e9, maxX = -1e9;
    vox.forEach(function (v) { var x = (v[0] - v[1]) * u; minX = Math.min(minX, x); maxX = Math.max(maxX, x); });
    var ox = LAND_X - (minX + maxX) / 2;
    return vox.map(function (v) { return [ox + (v[0] - v[1]) * u, by + (v[0] + v[1]) * u / 2 - v[2] * u - u, u, v[3]]; });
  }
  function logoParts(im, i) {         // a logo as a voxel signboard facing you, fitted to the landmark's room
    if (!im.naturalWidth) return null;
    var s = stops[i], mid = s.offsetTop + s.offsetHeight / 2, maxW = GUTTER - 30, maxH = Math.min(84, s.offsetHeight - 10);
    var N = 46, lw = im.naturalWidth >= im.naturalHeight ? N : Math.round(N * im.naturalWidth / im.naturalHeight), lh = Math.max(1, Math.round(lw * im.naturalHeight / im.naturalWidth));
    var c = document.createElement('canvas'); c.width = lw; c.height = lh;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, lw, lh);
    var d; try { d = x.getImageData(0, 0, lw, lh).data; } catch (e) { return null; }   // unreadable (e.g. opened from file://): stay the building
    var B = 2, step = Math.min(maxW / (lw + 2 * B), maxH / (lh + 2 * B)), out = [];
    for (var r = -B; r < lh + B; r++) for (var q = -B; q < lw + B; q++) {   // a light signboard with a border, the logo on it: reads the same in dark mode
      var edge = r < -B + 1 || r >= lh + B - 1 || q < -B + 1 || q >= lw + B - 1, k = (r * lw + q) * 4, inLogo = r >= 0 && r < lh && q >= 0 && q < lw && d[k + 3] >= 110;
      out.push([LAND_X + (q - lw / 2 + 0.5) * step, mid + (r - lh / 2) * step, step / 2,
                inLogo ? 'rgb(' + d[k] + ',' + d[k + 1] + ',' + d[k + 2] + ')' : edge ? '#d8d2c4' : '#ffffff']);
    }
    return out;
  }
  function partsFor(i, st, u) { return st === 0 ? buildingParts(i, u) : logoParts(logoImg[i][st - 1], i) || buildingParts(i, u); }
  function cacheStop(i) {             // the stop's current look, drawn once into its own small canvas (its band of the column)
    var b = bands[i], c = caches[i] || (caches[i] = document.createElement('canvas'));
    c.width = Math.round(W * dpr); c.height = Math.max(1, Math.round(b[1] * dpr));
    var real = ctx; ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, -b[0] * dpr);
    parts[i].forEach(function (p) { cube(p[0], p[1], p[2], p[3]); });
    ctx = real;
  }
  function morph(i) {                 // to the next look: each target voxel flies from a voxel of the current look; leftovers fade
    if (!shapes || anims[i]) return;
    var next = (state[i] + 1) % (LOGOS[i].length + 1), from = parts[i], to = partsFor(i, next, curU);
    state[i] = next;
    if (reduced.matches) { parts[i] = to; cacheStop(i); frame(performance.now()); return; }
    anims[i] = { from: from, to: to, t0: performance.now() };
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function drawMorph(i, now) {        // true while still flying
    var a = anims[i], t = Math.min(1, (now - a.t0) / MORPH_MS), nf = a.from.length, nt = a.to.length;
    var ease = function (v) { return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
    if (nf > nt) {                     // the voxels nobody needs shrink away first
      var fade = Math.max(0, 1 - t * 2.2);
      if (fade > 0) for (var f = 0; f < nf; f++) if (f % Math.ceil(nf / (nf - nt)) === 0) { var p = a.from[f]; cube(p[0], p[1], p[2] * fade, p[3]); }
    }
    for (var j = 0; j < nt; j++) {
      var src = a.from[Math.floor(j * nf / nt)], dst = a.to[j], lag = (j / nt) * 0.35, k = ease(Math.max(0, Math.min(1, (t - lag) / 0.65)));
      var lift = Math.sin(k * Math.PI) * 14;
      cube(src[0] + (dst[0] - src[0]) * k, src[1] + (dst[1] - src[1]) * k - lift, src[2] + (dst[2] - src[2]) * k, k < 0.5 ? src[3] : dst[3]);
    }
    if (t >= 1) { parts[i] = a.to; anims[i] = null; cacheStop(i); return false; }
    return true;
  }
  var curU = 1.2 / 2;

  // ─────────────────────────────── layout, the road, the walker ───────────────────────────────
  var bake = document.createElement('canvas'), W = 0, H = 0, dpr = 1, ys = [], bakedKey = '', walker = { y: 0, to: 0, t: 0 }, raf = 0;
  var building = false;
  function layout() {
    W = GUTTER; H = tl.offsetHeight; dpr = window.devicePixelRatio || 1;
    if (!H) return;                                            // hidden (phones): nothing to draw
    if (!shapes) {                                             // build the landmarks one per idle slice (they cost ~200 ms in all), then lay out again
      if (!building) {
        building = true; var built = [], idle = window.requestIdleCallback || function (f) { setTimeout(f, 30); };
        (function next() {
          idle(function () {
            built.push(shape(KINDS[built.length]));
            if (built.length < KINDS.length) return next();
            exts = built.map(extent); shapes = built; layout();
          }, { timeout: 800 });
        })();
      }
      return;
    }
    ys = stops.map(function (s) {                              // each dot sits level with its title: the middle of its capitals
      var w = s.querySelector('.what'), cs = getComputedStyle(w), mark = document.createElement('span');
      mark.style.cssText = 'display:inline-block;width:0;height:0';   // a zero-size box on the first line's baseline
      w.insertBefore(mark, w.firstChild); var base = mark.offsetTop; w.removeChild(mark);
      ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      return s.offsetTop + base - ctx.measureText('H').actualBoundingBoxAscent / 2;
    });
    var u = 1.2 / SUB;                                        // px a voxel: the shapes are drawn on a fine grid,
    stops.forEach(function (s, i) {                            // shrunk (all alike) if the tallest won't fit its stop's band
      u = Math.min(u, (s.offsetHeight - 2 * LAND_PAD) / (exts[i].bottom - exts[i].top));
    });
    var key = [W, H, dpr, u, stops.map(function (s) { return s.offsetTop + ',' + s.offsetHeight; }), ys].join('|');
    if (key === bakedKey) { cv.style.top = tl.offsetTop + 'px'; if (!raf) frame(performance.now()); return; }   // fonts / observers fire layout() again with nothing moved: the bake stands
    bakedKey = key;
    [cv, bake].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.style.top = tl.offsetTop + 'px';
    var real = ctx; ctx = bake.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120, 116, 108, .45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ROAD_X, ys[0]); ctx.lineTo(ROAD_X, ys[ys.length - 1]); ctx.stroke();   // the road: a clean line
    shapes.forEach(function (v, i) {                           // a dot at each stop (green at "now")
      ctx.fillStyle = i === 0 ? '#1d9e75' : '#a8a397'; ctx.beginPath(); ctx.arc(ROAD_X, ys[i], i === 0 ? 4 : 3, 0, 7); ctx.fill();
    });
    ctx = real;
    curU = u; anims = [];
    stops.forEach(function (s, i) {                            // each landmark (or the logo it's showing), centred on its stop, cached on its own
      bands[i] = [s.offsetTop - 8, s.offsetHeight + 16];
      parts[i] = partsFor(i, state[i], u); cacheStop(i);
    });
    if (!walker.y) walker.y = walker.to = ys[0];
    frame(performance.now());
  }
  function frame(now) {
    raf = 0;
    if (!H || !shapes) return;
    var dy = walker.to - walker.y, moving = Math.abs(dy) > 0.5;
    if (moving) walker.y += reduced.matches ? dy : Math.sign(dy) * Math.min(Math.abs(dy), 2.2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.drawImage(bake, 0, 0, W, H);
    var flying = false;
    stops.forEach(function (s, i) {
      if (anims[i]) flying = drawMorph(i, now) || flying;
      else if (caches[i]) ctx.drawImage(caches[i], 0, bands[i][0], W, bands[i][1]);
    });
    var bob = moving ? Math.abs(Math.sin(now / 90)) * 2 : 0, X = ROAD_X, Y = walker.y - 18 - bob;   // him: legs, shirt, head
    var step = moving ? Math.sin(now / 90) * 0.9 : 0;           // two legs and two arms, so he reads as a person standing on his dot (a bare stack of cubes read as a smudge); they swing while he walks
    cube(X - 1.4, Y + 8.2 + step, 1.9, '#2b2f3a'); cube(X + 1.4, Y + 8.2 - step, 1.9, '#2b2f3a');
    cube(X - 3.6, Y + 4.8 - step, 1.2, '#c99a7a'); cube(X + 3.6, Y + 4.8 + step, 1.2, '#c99a7a');
    cube(X, Y + 5, 3, '#1d9e75'); cube(X, Y, 3, '#c99a7a'); cube(X, Y - 2.2, 2.4, '#2a2420');
    if (moving || flying) raf = requestAnimationFrame(frame);
  }
  // clicks on the column's voxels: which stop's band was it?
  function stopAt(e) {
    var r = cv.getBoundingClientRect(), y = e.clientY - r.top, x = e.clientX - r.left;
    if (x < ROAD_X + 12 || x > GUTTER) return -1;               // the line and the walker aren't buttons; past the gutter is the text
    for (var i = 0; i < stops.length; i++) if (bands[i] && y >= bands[i][0] + 8 && y <= bands[i][0] + bands[i][1] - 8) return i;
    return -1;
  }
  tl.addEventListener('click', function (e) { var i = stopAt(e); if (i >= 0) morph(i); });   // the list lies over the canvas, so it hears the clicks
  tl.addEventListener('pointermove', function (e) { tl.style.cursor = shapes && stopAt(e) >= 0 ? 'pointer' : ''; });
  stops.forEach(function (s, i) {
    var go = function () { if (!shapes) return; walker.to = ys[i]; if (!raf) raf = requestAnimationFrame(frame); };
    s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') go(); });
    s.addEventListener('focusin', go);
  });
  tl.addEventListener('pointerleave', function () { if (!shapes) return; walker.to = ys[0]; if (!raf) raf = requestAnimationFrame(frame); });   // back home to "now"
  var lr = 0;
  if (window.ResizeObserver) new ResizeObserver(function () { if (!lr) lr = requestAnimationFrame(function () { lr = 0; layout(); }); }).observe(tl);
  function watchDpr() {                                        // 'resize' does not fire when only devicePixelRatio changes (zoom, another screen)
    matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)').addEventListener('change', function () { layout(); watchDpr(); }, { once: true });
  }
  watchDpr();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  layout();
})();
