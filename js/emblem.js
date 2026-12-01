/* emblem.js — each project's emblem: a small voxel shape over a strip of water (after bricelab.dev's particle logos over a pool).
   Switching project slides the old shape out and the next one in (the way you moved); the shape leans a little toward the cursor
   (the cursor stirring the cubes is off: STIR = false). Under prefers-reduced-motion
   it is a still drawing. Home: site.js calls Emblem.attach(canvas).show(slug). Project pages: any canvas.emblem[data-slug] draws itself.
   Shapes are in voxel units, y up; add one per project slug (an unknown slug gets a plain cube). */
(function () {
  'use strict';

  // ═══════════════════════════ SHAPES — one per project slug ═══════════════════════════
  // Drawn in units (a scene about 16 wide and 13 tall), sampled at RES cubes per unit. y is up; +x runs right-down and +z left-down
  // on screen, so the faces you see face +y, +x and +z. Each helper takes a colour or a function (x, y, z) -> colour (null = empty).
  // The first cube at a spot wins, so details (eyes, text, bits) go in before what they sit on.
  var RES = 5;
  var K = {
    ink: '#2C2C2A', paper: '#F1EFE8', green: '#1D9E75', green2: '#5DCAA5', green3: '#0F6E56', mint: '#9FE1CB', leaf: '#639922', leaf2: '#97C459',
    gray: '#888780', gray2: '#B4B2A9', dark: '#444441', dark2: '#5F5E5A',
    yolo: '#FF3838', yolo2: '#FF701F', bottle: '#B5D4F4', bottle2: '#85B7EB', bottle3: '#378ADD', can: '#E24B4A', sand: '#E3D3A8', sand2: '#CDB683',
    reed: '#C9A86A', reed2: '#7A5A30', reed3: '#B38F55', earth: '#8C6B45', basket: '#5F3B1E', basket2: '#D9B77A', feather: '#D85A30', abalone: '#9FE1CB',
    bark: '#5A4636', purple: ['#7F77DD', '#9A8FE6', '#AFA9EC', '#6E5BC9', '#8B7FE0'], roof: '#D85A30', roof2: '#B4482A', wall: '#EADFC6', skin: '#E3B48A',
    amber: '#EF9F27', amber2: '#FAC775', red: '#E24B4A', blue: '#378ADD'
  };
  function hash(x, y, z) { var h = Math.sin(x * 12.9898 + y * 4.1414 + z * 78.233) * 43758.5453; return h - Math.floor(h); }   // the same "random" every time
  function col(c, x, y, z) { return typeof c === 'function' ? c(x, y, z) : c; }
  function span(a, b) {   // the grid cells from a to b; a flat side (a === b) between grid lines still gets its one layer
    var lo = Math.ceil(a * RES - 1e-6), hi = Math.floor(b * RES + 1e-6);
    return lo > hi ? [Math.round(a * RES), Math.round(a * RES)] : [lo, hi];
  }
  function solid(o, x0, x1, y0, y1, z0, z1, f) {   // every cube in the bounds that f gives a colour
    var X = span(x0, x1), Y = span(y0, y1), Z = span(z0, z1);
    for (var i = X[0]; i <= X[1]; i++)
      for (var j = Y[0]; j <= Y[1]; j++)
        for (var k = Z[0]; k <= Z[1]; k++) {
          var c = f(i / RES, j / RES, k / RES); if (c) o.push([i, j, k, c]);
        }
  }
  function cuboid(o, x0, x1, y0, y1, z0, z1, c) { solid(o, x0, x1, y0, y1, z0, z1, function (x, y, z) { return col(c, x, y, z); }); }
  function sphere(o, cx, cy, cz, r, c, keep) {
    solid(o, cx - r, cx + r, cy - r, cy + r, cz - r, cz + r, function (x, y, z) {
      var d = (x - cx) * (x - cx) + (y - cy) * (y - cy) + (z - cz) * (z - cz);
      return d <= r * r && (keep === undefined || hash(x, y, z) < keep) ? col(c, x, y, z) : null;
    });
  }
  function capsule(o, a, b, r, c) {   // a rod from a to b
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L2 = dx * dx + dy * dy + dz * dz || 1;
    solid(o, Math.min(a[0], b[0]) - r, Math.max(a[0], b[0]) + r, Math.min(a[1], b[1]) - r, Math.max(a[1], b[1]) + r, Math.min(a[2], b[2]) - r, Math.max(a[2], b[2]) + r, function (x, y, z) {
      var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / L2));
      var px = a[0] + dx * t - x, py = a[1] + dy * t - y, pz = a[2] + dz * t - z;
      if (px * px + py * py + pz * pz > r * r + 0.01) return null;
      return col(c, x, y, z);
    });
  }
  function wire(o, x0, x1, y0, y1, z0, z1, c) {   // a thin 3D box (its twelve edges), its corners on the cube grid
    var X = span(x0, x1), Y = span(y0, y1), Z = span(z0, z1);
    for (var i = X[0]; i <= X[1]; i++) for (var j = Y[0]; j <= Y[1]; j++) for (var k = Z[0]; k <= Z[1]; k++)
      if ((i === X[0] || i === X[1]) + (j === Y[0] || j === Y[1]) + (k === Z[0] || k === Z[1]) >= 2) o.push([i, j, k, c]);
  }
  function textRow(o, x0, x1, y, z, c, seed) {   // a line of "text": short runs of cubes with gaps, like words
    for (var x = x0, n = 0; x <= x1; x += 1 / RES, n++) if (hash(seed, n, 3) > 0.22) o.push([Math.round(x * RES), Math.round(y * RES), Math.round(z * RES), col(c, n, y, z)]);
  }
  var LIB = { cx: -4, cz: -1, h: 11.05 };   // RASTER's monument (the Statue of Liberty), at true size: where it stands, how tall
  var MK = { u0: -0.9, y0: 0.85, s: 1.8, v: 1.6, bits: ['1011', '0101', '0011', '0010'] };   // the ArUco marker (4x4, id 0) on the pedestal's front wall
  function libW(u, v, y) {   // the statue's own frame -> world [x, y, z]. She faces +x (v), the classic three-quarter view, square to the
    return [LIB.cx + v, y, LIB.cz - u];   // voxel grid so her walls are flat (at 45 degrees they turned into staircases); u: her left
  }
  var RCAM = (function () {   // the camera on its tripod, aimed at the statue
    var body = [3.4, 3.7, -1.4], aim = [LIB.cx, 5.5, LIB.cz], CS = 0.6;   // CS: its size (1 was too big)
    var v = [aim[0] - body[0], aim[1] - body[1], aim[2] - body[2]], n = Math.hypot(v[0], v[1], v[2]), dir = [v[0] / n, v[1] / n, v[2] / n];
    return { body: body, dir: dir, s: CS, lens: [body[0] + dir[0] * 1.9 * CS, body[1] + dir[1] * 1.9 * CS, body[2] + dir[2] * 1.9 * CS] };
  })();
  var SHAPES = {
    raster: function (o) {   // RASTER: a camera on a tripod photographs a monument (the Statue of Liberty); the ArUco marker on its pedestal (4x4, id 0) gives the reconstruction
      // its real-world scale. The statue itself is solid voxels LIFE.raster builds, then scales up to true size (LIB: where it stands)
      var C = RCAM.body, L = RCAM.lens, d = RCAM.dir, m = RCAM.s;
      sphere(o, L[0], L[1], L[2], 0.32 * m, K.bottle3);                                 // the lens glass
      capsule(o, [C[0] + d[0] * 0.5 * m, C[1] + d[1] * 0.5 * m, C[2] + d[2] * 0.5 * m], [L[0] - d[0] * 0.2 * m, L[1] - d[1] * 0.2 * m, L[2] - d[2] * 0.2 * m], 0.5 * m, function (x, y, z) {
        return Math.floor(Math.hypot(x - C[0], y - C[1], z - C[2]) * 5) % 3 ? K.dark2 : K.gray;   // the lens barrel and its rings
      });
      cuboid(o, C[0] - 0.4 * m, C[0] - 0.1 * m, C[1] + 0.6 * m, C[1] + 0.85 * m, C[2] - 0.2 * m, C[2] + 0.1 * m, K.red);   // shutter button
      cuboid(o, C[0] - 0.9 * m, C[0] + 0.9 * m, C[1] - 0.6 * m, C[1] + 0.6 * m, C[2] - 0.55 * m, C[2] + 0.55 * m, function (x, y) { return y > C[1] + 0.3 * m ? K.dark2 : K.ink; });
      [[-1, 0.85], [1, 0.7], [0.1, -1.1]].forEach(function (f) { capsule(o, [C[0], C[1] - 0.6 * m, C[2]], [C[0] + f[0], 0, C[2] + f[1]], 0.1, K.gray); });   // tripod
      [libW(-2, -2, 0), libW(2, 2, 0), libW(-2, 2, 0), libW(2, -2, 0), libW(-0.87, 0.12, LIB.h)].forEach(function (p) {   // room for the statue
        o.push([Math.round(p[0] * RES), Math.round(p[1] * RES), Math.round(p[2] * RES), 'space']);
      });
    },
    debris: function (o) {   // a bottle and a can on the shore, each found: a thin 3D box fitted round it, with a label tab ("trash 0.86")
      textRow(o, -5.1, -3.2, 3.15, 0.3, K.paper, 1); cuboid(o, -5.3, -2.9, 2.75, 3.5, 0.3, 0.3, K.yolo); wire(o, -5.3, 2.1, 0, 2.6, -2.6, 0.3, K.yolo);
      textRow(o, 3.55, 4.9, 3.45, 3.1, K.paper, 2); cuboid(o, 3.4, 5.2, 3.05, 3.8, 3.1, 3.1, K.yolo2); wire(o, 3.4, 5.6, 0, 2.9, 0.9, 3.1, K.yolo2);
      solid(o, -5, 1.8, 0, 2.4, -2.5, 0.2, function (x, y, z) {   // a PET bottle lying on its side: ridged body, label, neck and cap
        var r = x < -0.6 ? 1.1 : x < 0.5 ? 1.1 - (x + 0.6) * 0.6 : x < 1.3 ? 0.45 : 0.55;
        if (Math.pow(y - 1.15, 2) + Math.pow(z + 1.15, 2) > r * r) return null;
        if (x >= 1.3) return K.bottle3;
        if (x > -3.2 && x < -1.8) return Math.abs(y - 1.15) < 0.3 ? K.paper : K.bottle3;
        return (Math.floor(x * 2) % 2) ? K.bottle : K.bottle2;
      });
      solid(o, 3.6, 5.4, 0, 2.6, 1.1, 2.9, function (x, y, z) {   // a soda can standing in the sand
        if (Math.pow(x - 4.5, 2) + Math.pow(z - 2, 2) > 0.85) return null;
        if (y >= 2.5) return (Math.abs(x - 4.7) < 0.3 && Math.abs(z - 2) < 0.3) ? K.dark : K.gray2;
        if (y < 0.3) return K.gray2;
        return Math.abs(y - 1.3 - 0.25 * Math.sin((x + z) * 3)) < 0.25 ? K.paper : K.can;
      });
      sphere(o, -1.5, 0.3, 3, 0.45, K.gray); sphere(o, 2.6, 0.3, -2, 0.35, K.gray2); cuboid(o, 0.5, 1, 0.5, 0.5, 3, 3.5, '#F4C0D1');
      cuboid(o, -7, 7, 0, 0, -5, 5, function (x, y, z) {
        if (x * x / 49 + z * z / 25 > 1) return null;
        return Math.sin((x + z * 0.6) * 1.8) > 0.4 ? K.sand2 : K.sand;
      });
    },
    'ohlone-ar': function (o) {   // a tule-reed house with its doorway and a campfire, a woven basket, on a detected AR plane, an AR map pin on top
      // the AR map pin floats above the hut: LIFE['ohlone-ar'] draws it (mapPin), bobbing up and down; 'space' keeps room for it
      [[0, 11.2, 0], [0, 7, 0], [-1.2, 9.2, 0], [1.2, 9.2, 0]].forEach(function (p) { o.push([Math.round(p[0] * RES), Math.round(p[1] * RES), Math.round(p[2] * RES), 'space']); });
      [[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].forEach(function (p) { capsule(o, [p[0] * 0.4, 5.2, p[1] * 0.4], [p[0], 6.4, p[1]], 0.17, K.bark); });   // willow pole tips
      var R = 3.9, HT = 5.6;
      solid(o, -R - 0.2, R + 0.2, 0.33, HT, -R - 0.2, R + 0.2, function (x, y, z) {
        var rr = Math.sqrt(x * x + z * z), out = R * Math.sqrt(Math.max(0, 1 - Math.pow(y / HT, 2.2)));
        if (rr > out || rr < out - 0.75) return null;
        var a = Math.atan2(z, x);
        var door = Math.abs(a - Math.PI / 4);
        if (door < 0.36 && y < 2.9) return null;                                                            // the doorway, facing you
        if (rr < out - 0.4) return '#0E0E0D';                                                               // inside: black through the door
        if ((door < 0.5 && y < 3.25) ) return K.reed2;                                                      // a dark frame round the doorway
        if (Math.abs(y - 1.4) < 0.2 || Math.abs(y - 2.9) < 0.2 || Math.abs(y - 4.3) < 0.2) return K.reed2;   // tie bands
        var st = Math.floor((a + Math.PI) * 22 / Math.PI);                                                  // tule bundles, standing up
        return st % 3 === 0 ? K.reed3 : st % 3 === 1 ? K.reed : '#D8BC82';
      });
      solid(o, -4.4, -1.4, 0.33, 2.4, 2.1, 5.1, function (x, y, z) {   // the campfire: flames over crossed logs in a ring of stones
        var dx = x + 2.9, dz = z - 3.6, rr = Math.sqrt(dx * dx + dz * dz);
        if (y < 0.7) return rr > 1.05 && rr < 1.45 ? (hash(x, y, z) < 0.5 ? K.gray : K.gray2) : (rr < 1.05 && (Math.abs(dx - dz) < 0.25 || Math.abs(dx + dz) < 0.25) ? K.bark : null);
        var fr = 0.9 * (1 - (y - 0.7) / 1.7) * (0.75 + 0.25 * hash(x, 0, z));
        return rr < fr ? (y < 1.2 ? K.red : y < 1.7 ? K.feather : K.amber) : null;
      });
      solid(o, 3.6, 6.8, 0.33, 2.2, -2.8, 0.4, function (x, y, z) {   // a basket: woven zigzag bands, a feather and an abalone pendant at its rim
        var dx = x - 5.2, dz = z + 1.2, rr = Math.sqrt(dx * dx + dz * dz), ro = 0.9 + (y - 0.33) * 0.45;
        if (rr > ro || (y > 0.5 && rr < ro - 0.55)) return null;
        if (y > 2) return K.basket;
        var a = Math.atan2(dz, dx);
        return (Math.floor(a * 8 / Math.PI + y * 2) % 2) ? K.basket : K.basket2;
      });
      capsule(o, [6, 2.2, -0.4], [6.6, 3.6, 0.2], 0.22, K.feather); sphere(o, 4.3, 1.9, -0.4, 0.3, K.abalone);
      cuboid(o, -6.5, 6.5, 0, 0, -6.5, 6.5, function (x, y, z) {
        var r = Math.sqrt(x * x + z * z);
        if (r > 6.5) return null;
        if (r > 6.0) return Math.floor(Math.atan2(z, x) * 10) % 3 ? K.green : null;                       // the anchor ring
        if (r < 3.3) return '#0E0E0D';                                                                  // the floor inside, in shadow
        if (r < 4.1) return hash(x, 0, z) < 0.6 ? K.earth : '#7A5C3A';
        return (Math.abs(x % 1) < 0.01 || Math.abs(z % 1) < 0.01) && hash(x, 1, z) < 0.8 ? K.green2 : null;   // the detected plane's grid
      });
    },
    jacaranda: function (o) {   // a jacaranda: an airy, umbrella canopy of purple blossom on a dark, forking trunk, petals fallen around
      for (var n = 0; n < 30; n++) {
        var ax = (hash(n, 1, 1) - 0.5) * 11, az = (hash(n, 2, 2) - 0.5) * 9;
        if (ax * ax / 30 + az * az / 20 > 1) continue;
        var ay = 7.4 + 1.8 * (1 - ax * ax / 30 - az * az / 20) + hash(n, 3, 3) * 0.8, r = 0.9 + hash(n, 4, 4) * 0.5;
        sphere(o, ax, ay, az, r, function (x, y, z) { return hash(z, y, x) < 0.07 ? K.leaf2 : y > ay + 0.3 ? K.purple[2] : K.purple[Math.floor(hash(x, z, y) * 5)]; }, 0.72);
      }
      capsule(o, [0, 0, 0], [0, 3.2, 0], 0.55, K.bark);
      [[-3.2, 6.4, -1], [3.2, 6.6, 0.8], [0.4, 7, 2.6], [-0.6, 7.2, -2.6], [1.8, 7.4, -1.4]].forEach(function (b, i) {
        capsule(o, [0, 2.8 + i * 0.15, 0], b, 0.32, K.bark);
        capsule(o, b, [b[0] * 1.25, b[1] + 1, b[2] * 1.25], 0.2, K.bark);
      });
      cuboid(o, -6, 6, 0, 0, -5, 5, function (x, y, z) { return x * x / 36 + z * z / 25 <= 1 && hash(x, 0, z) < 0.2 ? K.purple[Math.floor(hash(z, 1, x) * 5)] : null; });
    },
    'agent-harness': function (o) {   // a terminal running the agent's code, and the agent beside it
      cuboid(o, 3, 3, 3.5, 3.5, 3.5, 3.5, K.blue); cuboid(o, 4, 4, 3.5, 3.5, 3.5, 3.5, K.blue);   // the agent's eyes, on its visor
      cuboid(o, 2.5, 4.5, 3, 4, 3.5, 3.5, K.ink); cuboid(o, 5, 5, 3, 4, 2, 3, K.ink);
      sphere(o, 3.5, 6, 2.5, 0.5, K.amber); capsule(o, [3.5, 4.5, 2.5], [3.5, 5.5, 2.5], 0.2, K.gray);
      cuboid(o, 2, 5, 2.5, 4.5, 1.5, 3.5, K.paper);
      cuboid(o, 2.5, 4.5, 1, 2, 3.5, 3.5, K.green2);
      cuboid(o, 2, 5, 0.5, 2.5, 1.5, 3.5, K.gray2);
      capsule(o, [2, 2, 2.5], [0, 3, 1], 0.3, K.gray2);
      cuboid(o, 2.5, 3, 0, 0.5, 2, 3, K.dark2); cuboid(o, 4, 4.5, 0, 0.5, 2, 3, K.dark2);
      [K.red, K.amber, K.leaf].forEach(function (c, i) { cuboid(o, -5.5 + i, -5.5 + i, 6, 6, -2.5, -2.5, c); });
      [[5, 6], [4, 8], [3, 5], [2, 7], [1, 4]].forEach(function (l, i) {
        cuboid(o, -5.5, -5.5, l[0], l[0], -2.5, -2.5, K.green2);
        textRow(o, -4.5, -4.5 + l[1], l[0], -2.5, function (n) { return n < 4 ? K.purple[0] : n % 7 < 3 ? K.amber : K.gray2; }, i + 10);
      });
      cuboid(o, -6, 4.5, 0, 6.5, -3.5, -3, function (x, y) { return y > 5.5 ? K.dark2 : K.ink; });
    },
    'sft-data': function (o) {   // sheets of training data; one sample flagged and pulled out, a checked one beside the stack
      cuboid(o, 4.5, 6.5, 10.5, 10.5, 0, 2.5, function (x, y, z) { return Math.abs(x - 4.5 - z) < 0.3 || Math.abs(x - 4.5 - (2.5 - z)) < 0.3 ? K.paper : K.red; });
      cuboid(o, 4.5, 6.5, 10, 10, 0, 2.5, K.red);
      solid(o, 6, 7.5, 0, 1.5, -2.5, -1, function (x, y, z) { var d = Math.pow(x - 6.75, 2) + Math.pow(y - 0.75, 2) + Math.pow(z + 1.75, 2); return d > 0.6 ? null : (x + z > 5.4 && Math.abs(y - 0.75) < 0.5) ? K.paper : K.leaf; });
      for (var r = 0; r < 4; r++) textRow(o, -1.5, 2.5 - (r % 2), 8, -1 + r, function (n) { return n < 2 ? K.ink : n < 5 ? K.purple[0] : K.green; }, r + 20);
      [K.purple[0], K.blue, K.green, K.amber].forEach(function (c, i) {
        var y = i * 2.5, x0 = -3.5 + i * 0.5, z0 = -2.5 + i * 0.5;
        cuboid(o, x0 + 0.5, x0 + 2, y, y + 0.5, z0 + 5, z0 + 5, c);   // a coloured tab on each sheet
        cuboid(o, x0, x0 + 6, y, y + 0.5, z0, z0 + 4.5, K.paper);
      });
    },
    'ai-town': function (o) {   // a cottage, a tree, two villagers talking, a speech bubble above them
      [1.4, 2.2, 3].forEach(function (x) { cuboid(o, x, x + 0.3, 5.3, 5.6, 2.6, 2.6, K.ink); });
      cuboid(o, 0.6, 4, 4.8, 6.2, 2.6, 2.6, K.paper); capsule(o, [1.4, 4.8, 2.6], [1.8, 4.1, 2.8], 0.2, K.paper);
      [[1.2, K.blue], [3, K.feather]].forEach(function (v) {
        sphere(o, v[0], 2.6, 2.6, 0.45, K.skin);
        capsule(o, [v[0], 1, 2.6], [v[0], 2, 2.6], 0.42, v[1]);
        capsule(o, [v[0] - 0.2, 0, 2.6], [v[0] - 0.2, 0.9, 2.6], 0.18, K.dark2); capsule(o, [v[0] + 0.2, 0, 2.6], [v[0] + 0.2, 0.9, 2.6], 0.18, K.dark2);
      });
      sphere(o, -1.4, 7.8, -1.2, 0.5, K.gray2, 0.8); sphere(o, -1.1, 8.8, -1, 0.4, K.gray2, 0.7);
      cuboid(o, -1.8, -1, 4.5, 7, -1.6, -0.8, K.dark2);
      cuboid(o, -4, -3.2, 0.5, 2.2, 0.5, 0.5, K.bark); cuboid(o, -2.4, -1.6, 1.4, 2.4, 0.5, 0.5, function (x, y) { return Math.abs(x + 2) < 0.1 || Math.abs(y - 1.9) < 0.1 ? K.paper : K.blue; });
      cuboid(o, -1, -1, 1.4, 2.4, -2.4, -1.4, function (x, y, z) { return Math.abs(z + 1.9) < 0.1 || Math.abs(y - 1.9) < 0.1 ? K.paper : K.blue; });
      for (var k = 0; k <= 6; k++) cuboid(o, -5.6, -0.6, 3.3 + k * 0.5, 3.3 + k * 0.5, -3.6 + k * 0.5, 0.9 - k * 0.5, function (x, y, z) { return Math.floor(x * 2) % 2 ? K.roof : K.roof2; });
      cuboid(o, -5.2, -1, 0, 3, -3.2, 0.5, function (x, y, z) { return (Math.abs(x + 5.2) < 0.1 || Math.abs(x + 1) < 0.1 || y > 2.9) ? K.bark : K.wall; });
      sphere(o, 5, 4.6, -1.8, 1.9, function (x, y, z) { return hash(x, y, z) < 0.06 ? K.red : y > 4.9 ? K.leaf2 : K.leaf; }, 0.9);
      capsule(o, [5, 0, -1.8], [5, 3, -1.8], 0.35, K.bark);
      cuboid(o, -6, 7, 0, 0, -4.5, 4.5, function (x, y, z) {
        if (x * x / 49 + z * z / 22 > 1) return null;
        if (Math.abs(z - 1.6 - 0.6 * Math.sin(x * 0.8)) < 0.5 && x > -1) return hash(x, 0, z) < 0.7 ? K.gray2 : K.paper;   // the path
        return hash(x, 1, z) < 0.04 ? K.amber2 : hash(x, 2, z) < 0.5 ? K.leaf2 : K.leaf;
      });
    },
    'price-forecasting': function (o) {   // past prices as bars, then the forecast rising on from them inside its confidence band

      solid(o, 2, 7.5, 4, 12, 0, 0, function (x, y) {
        var c = 5.5 + (x - 2) * 0.8, s = 0.4 + (x - 2) * 0.32;
        return Math.abs(y - c) < s && hash(x, y, 1) < 0.55 ? K.amber2 : null;
      });
      // the bars and the forecast line are drawn growing by LIFE['price-forecasting']
      cuboid(o, -7.5, 7.5, 0, 0, -2, 3, function (x, y, z) { return (Math.abs(x % 2) < 0.01 || Math.abs(z % 2) < 0.01) ? K.gray2 : K.paper; });
    }
  };
  // ═══════════════════════════ LIFE — a small always-on animation per project, once its shape has settled ═══════════════════════════
  // Each gets (c, t[, g]): c(U, colour, size, alpha) draws one cube at a point in shape units (sizes in cubes), t = seconds. Stateless: every
  // particle's place is a function of time, so nothing is stored or spawned. Off under reduced motion. The raster one also takes g and uses a cached bake.
  function frac(v) { return v - Math.floor(v); }
  var libVox = null;
  function libSeg(u, v, y, a, b, r) {   // within r of the segment a-b (points in the statue's frame)
    var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [u - a[0], v - a[1], y - a[2]];
    var k = Math.max(0, Math.min(1, (w[0] * d[0] + w[1] * d[1] + w[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2])));
    var ex = w[0] - d[0] * k, ey = w[1] - d[1] * k, ez = w[2] - d[2] * k; return ex * ex + ey * ey + ez * ez <= r * r;
  }
  function libIn(u, v, y) {   // inside the Statue of Liberty? 0 = no, else the part: 1 stone, 2 copper, 3 flame, 4 gilded torch, 5 dark stone, 6 tablet
    // proportions from the real one (heel to torch 46 m, head 5.3 m, raised arm 12.8 m, tablet 7.2 m): 1 unit ~ 6.6 m; she faces the viewer (+v)
    var au = Math.abs(u), av = Math.abs(v), m = Math.max(au, av), n = Math.min(au, av);
    if (y < 4) {   // the pedestal: stepped base, a shaft (the marker on its front wall, sunk panels on the rest), a loggia of columns, cornices, parapet
      if (y < 0.35) return m <= 2.05 ? 1 : 0;
      if (y < 0.7) return m <= 1.8 ? 1 : 0;
      if (y < 2.8) { if (m > 1.5) return 0; if (v > 1.2 && au < 1.1) return 1; return m > 1.4 && n < 1.05 && y > 0.95 && y < 2.6 ? 0 : 1; }
      if (y < 3) return m <= 1.65 ? 1 : 0;
      if (y < 3.5) { if (m > 1.45) return 0; return m > 1.25 && n < 1.15 && frac((n + 1.15) * 2.2) > 0.35 ? 5 : 1; }
      if (y < 3.7) return m <= 1.6 ? 1 : 0;
      return m <= 1.3 ? 1 : 0;                                                  // the parapet she stands on
    }
    var h = y - 4;                                                              // height on the figure, heel = 0
    if (u * u + v * v > 2) return 0;                                            // nothing of her reaches this far out
    if (h > 3.85 && u < -0.3) {                                                 // the raised right arm, the torch high above her head
      if (libSeg(u, v, h, [-0.62, 0.02, 3.95], [-0.78, 0.08, 5.1], 0.19) || libSeg(u, v, h, [-0.78, 0.08, 5.1], [-0.86, 0.12, 5.95], 0.14)) return 2;
      if (libSeg(u, v, h, [-0.66, 0.02, 4.3], [-0.5, -0.12, 3.8], 0.17) && v < 0.05) return 2;   // the sleeve falling from it
      if (libSeg(u, v, h, [-0.86, 0.12, 5.9], [-0.87, 0.12, 6.3], 0.1)) return 4;        // the torch's handle
      if (h > 6.3 && h < 6.5 && (u + 0.87) * (u + 0.87) + (v - 0.12) * (v - 0.12) < 0.075) return 4;   // its gilded balcony
      if (h >= 6.5) { var f1 = (u + 0.87) / 0.2, f2 = (v - 0.12) / 0.2, f3 = (h - 6.62) / 0.38; if (f1 * f1 + f2 * f2 + f3 * f3 < 1 && f1 * f1 + f2 * f2 < Math.pow(1 - (h - 6.5) / 0.5, 1.2) * 1.2) return 3; }   // the flame
    }
    var du = u - 0.66, dv = v - 0.5 + (h - 2.9) * 0.12;                         // the tablet, held out front at her left side, leaning back at the top
    if (Math.abs(du * 0.6 + dv * 0.8) < 0.07 && Math.abs(-du * 0.8 + dv * 0.6) < 0.32 && h > 2.3 && h < 3.55) return 6;
    if (libSeg(u, v, h, [0.62, 0, 3.75], [0.8, 0.08, 2.85], 0.16) || libSeg(u, v, h, [0.8, 0.08, 2.85], [0.78, 0.4, 2.45], 0.13)) return 2;   // that arm
    var a = Math.atan2(v, u), fold = 0.05 * Math.sin(a * 9 + h * 0.7) + 0.03 * Math.sin(a * 4 - h * 1.6);
    if (h < 0.25) return (u / 0.8) * (u / 0.8) + ((v - 0.05) / 0.66) * ((v - 0.05) / 0.66) <= 1 ? 2 : 0;   // the hem, her foot stepping forward
    if (h < 3.7) {                                                              // the robe falls straight in deep folds, a toga drawn across her
      var ru = (0.74 - h * 0.02) * (1 + fold), rv = (0.56 - h * 0.015) * (1 + fold);
      if (v > 0 && Math.abs(u + (h - 2.6) * 0.5) < 0.28 && h > 1.6) rv *= 1.12;   // the toga's diagonal edge
      return (u / ru) * (u / ru) + (v / rv) * (v / rv) <= 1 ? 2 : 0;
    }
    if (h < 4.15) { var sr = 1 - Math.pow((h - 3.7) / 0.45, 2) * 0.55; return (u / (0.7 * sr)) * (u / (0.7 * sr)) + (v / (0.48 * sr)) * (v / (0.48 * sr)) <= 1 ? 2 : 0; }   // shoulders
    if (h < 4.35) return u * u + v * v <= 0.03 ? 2 : 0;                          // neck
    var hy = (h - 4.66) / 1.08; if (u * u + (v - 0.03) * (v - 0.03) + hy * hy <= 0.093) return 2;   // head, a little taller than wide
    if (u * u + (v - 0.29) * (v - 0.29) + (h - 4.6) * (h - 4.6) <= 0.006) return 2;   // nose
    if (h > 4.82 && h < 4.98 && Math.abs(Math.sqrt(u * u + (v - 0.03) * (v - 0.03)) - 0.33) < 0.06) return 2;   // the crown's band (the diadem)
    if (h > 4.7) for (var i = 0; i < 7; i++) {                                  // its seven rays
      var ra = (i / 6 - 0.5) * 2.5, e = [Math.sin(ra) * 0.95, 0.3, Math.cos(ra) * 0.95], L = 0.5;   // a sunburst round her head, seen from the front
      if (libSeg(u, v, h, [e[0] * 0.3, e[1] * 0.3 + 0.03, 4.72 + e[2] * 0.3], [e[0] * (0.3 + L), e[1] * (0.3 + L) + 0.03, 4.72 + e[2] * (0.3 + L)], 0.06)) return 2;
    }
    return 0;
  }
  var LIB_ST = 0.06;   // the statue's voxel size, in units (a cube elsewhere is 0.2): ~16k visible voxels
  var libJob = null;
  function libVoxels() {   // the statue as solid voxels on the world grid, only the ones that can be seen: [i, j, k, colour], back to front.
    if (libVox) return libVox;   // built a few layers a frame (~6ms each), so it never stalls the page; null until done
    var st = LIB_ST, N = Math.ceil(3 / st), NY = Math.ceil(LIB.h / st) + 2, S = 2 * N + 1, J = libJob || (libJob = { occ: new Uint8Array(S * S * NY), j: 0, j2: 0, o: [] });
    var occ = J.occ, o = J.o, t0 = Date.now(), i, k;
    var at = function (i, j, k) { return occ[(j * S + (i + N)) * S + (k + N)]; };
    for (; J.j < NY && Date.now() - t0 < 6; J.j++) for (i = -N; i <= N; i++) for (k = -N; k <= N; k++) {
      var dx = i * st, dz = k * st;
      occ[(J.j * S + (i + N)) * S + (k + N)] = libIn(-dz, dx, J.j * st);
    }
    if (J.j < NY) return null;
    for (; J.j2 < NY - 1 && Date.now() - t0 < 6; J.j2++) for (i = -N; i < N; i++) for (k = -N; k < N; k++) {
      var j = J.j2, w = at(i, j, k);
      if (!w || (at(i, j + 1, k) && at(i + 1, j, k) && at(i, j, k + 1))) continue;   // hidden behind its top, +x and +z neighbours
      var x = i * st, z = k * st, y = j * st, u = -z, v = x, q = hash(i, j, k), col;
      if (w === 1 && v > 1.45 && Math.abs(u) < MK.s / 2 && y > MK.y0 && y < MK.y0 + MK.s) {   // the ArUco marker, painted on the front wall
        var mi = Math.floor((u - MK.u0) / MK.s * 8), mj = Math.floor((MK.y0 + MK.s - y) / MK.s * 8);
        col = mi === 0 || mi === 7 || mj === 0 || mj === 7 ? K.paper : mi === 1 || mi === 6 || mj === 1 || mj === 6 ? K.ink : MK.bits[mj - 2][mi - 2] === '1' ? K.paper : K.ink;
      } else if (w === 1) col = q > 0.85 ? K.gray2 : K.sand2;
      else if (w === 3) col = y > 10.85 ? K.amber2 : q > 0.35 ? K.amber : K.amber2;
      else if (w === 4) col = q > 0.5 ? K.amber2 : K.reed;
      else if (w === 5) col = K.dark2;
      else if (w === 6) col = q > 0.3 ? K.mint : K.green2;
      else { var fl = 0.6 * Math.sin(Math.atan2(v, u) * 5 + (y - 4) * 1.6) + (q - 0.5) * 0.9; col = fl < -0.75 ? K.green3 : fl > 0.75 ? K.mint : fl > -0.05 ? K.green2 : K.green; }
      o.push([i, j, k, col]);
    }
    if (J.j2 < NY - 1) return null;
    libJob = null;
    return (libVox = o.sort(function (a, b) { return a[0] + a[1] + a[2] - b[0] - b[1] - b[2] || a[1] - b[1]; }));
  }
  var libImg = null;
  function libBake(u, dpr) {   // the statue drawn once into its own canvas at this size; LIFE.raster scales and reveals that one image
    if (libImg && libImg.key === u + ':' + dpr) return libImg;
    var vox = libVoxels(); if (!vox) return null;
    var us = u * LIB_ST * RES, sprites = {}, pos = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    var sw = 2 * C30 * us, sh = 2 * us;
    vox.forEach(function (v) {
      var a = v[0] * LIB_ST * RES, b = v[1] * LIB_ST * RES, c = v[2] * LIB_ST * RES;
      var px = (a - c) * C30 * u, py = (-b + (a + c) * 0.5) * u;
      pos.push(px, py); x0 = Math.min(x0, px - sw / 2); x1 = Math.max(x1, px + sw / 2); y0 = Math.min(y0, py - sh / 2); y1 = Math.max(y1, py + sh / 2);
    });
    var cv = document.createElement('canvas'), x = cv.getContext('2d');
    cv.width = Math.ceil((x1 - x0) * dpr); cv.height = Math.ceil((y1 - y0) * dpr); x.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
    vox.forEach(function (v, n) {
      var S = sprites[v[3]] || (sprites[v[3]] = sprite(us, dpr, v[3]));
      x.drawImage(S.c, pos[2 * n] - S.w / 2, pos[2 * n + 1] - S.hgt / 2, S.w, S.hgt);
    });
    return (libImg = { key: u + ':' + dpr, cv: cv, x0: x0, y0: y0, w: x1 - x0, h: y1 - y0 });
  }
  var pinVox = null;
  function mapPin() {   // the AR map pin (a ball with a hole, tapering to a point), as cubes, back to front; built once
    if (pinVox) return pinVox;
    var o = [];
    solid(o, -1.2, 1.2, 7, 10.4, -1.2, 1.2, function (x, y, z) {
      var r = y > 8.8 ? Math.sqrt(Math.max(0, 1.21 - Math.pow(y - 9.2, 2))) : (y - 7) / 1.8 * 0.95;
      if (x * x + z * z > r * r) return null;
      return (x + z > 0.7 && Math.abs(y - 9.3) < 0.45 && Math.abs(x - z) < 0.6) ? K.paper : K.green;
    });
    return (pinVox = o.sort(function (a, b) { return a[0] + a[1] + a[2] - b[0] - b[1] - b[2]; }));
  }
  var LIFE = {
    jacaranda: function (c, t) {                                 // petals drifting down from the canopy, swaying, settling
      for (var i = 0; i < 22; i++) {
        var ph = frac(t * 0.09 + i / 22), x0 = (hash(i, 1, 7) - 0.5) * 9, z0 = (hash(i, 2, 7) - 0.5) * 7;
        var y = 8.2 - ph * 8.2, x = x0 + Math.sin(t * 1.4 + i) * 0.7 * ph, z = z0 + Math.cos(t * 1.1 + i * 2) * 0.5 * ph;
        c([x, Math.max(0.3, y), z], K.purple[i % 5], 1.4, ph > 0.92 ? (1 - ph) / 0.08 : 1);
      }
    },
    'ohlone-ar': function (c, t) {                               // the campfire flickers and sparks; the map pin floats
      var tick = Math.floor(t * 9);
      for (var j = 0; j < 7; j++) {
        var a = j / 7 * 6.283, rx = Math.cos(a) * 0.35, rz = Math.sin(a) * 0.35, h = 0.6 + hash(j, tick, 3) * 1.3;
        for (var y = 0.8; y < 0.8 + h; y += 0.25) c([-2.9 + rx * (1 - (y - 0.8) / h), y, 3.6 + rz * (1 - (y - 0.8) / h)], y < 1.3 ? K.red : y < 1.7 ? K.feather : K.amber, 1.6, 1);
      }
      for (var k = 0; k < 5; k++) { var p = frac(t * 0.55 + k / 5); c([-2.9 + Math.sin(t * 3 + k) * 0.4, 1.6 + p * 3, 3.6 + Math.cos(t * 2 + k) * 0.3], K.amber, 1.3, 1 - p); }
      var lift = 0.35 + Math.sin(t * 1.6) * 0.35;              // the map pin floats up and down above the hut
      mapPin().forEach(function (v) { c([v[0] / RES, v[1] / RES + lift, v[2] / RES], v[3], 1, 1); });
    },
    raster: function (c, t, g) {                                    // photos -> the statue's voxels build up from one side (unscaled, small) ->
      var T = 7.5, ph = frac(t / T) * T, a = ph > 6.9 ? (T - ph) / 0.6 : 1;   // it scales up to true size, and the marker glows: scale recovered
      var clamp = function (v) { return Math.max(0, Math.min(1, v)); }, out = function (v) { return 1 - Math.pow(1 - v, 3); };
      var reveal = clamp(ph / 2), grow = out(clamp((ph - 2.3) / 1)), sc = 0.5 + 0.5 * grow;   // the whole story in ~3.5s: the carousel turns at 6s
      var bx = LIB.cx, bz = LIB.cz, im = libBake(g.u, g.dpr), B = g.P([bx, 0, bz]), ctx = g.ctx;
      if (!im) { g.hold(); return; }                                // the statue isn't built yet: wait, then start from the first photo
      var L0 = im ? B[0] + im.x0 * sc : 0, T0 = im ? B[1] + im.y0 * sc : 0, Wd = im ? im.w * sc : 0, Ht = im ? im.h * sc : 0, edge = L0 + Wd * reveal;
      if (im && reveal > 0) {                                         // the statue, reconstructed so far: from her left side to her right
        g.hitRect(L0, T0, edge - L0, Ht);                    // the statue counts as the shape for clicks and hover (it's an image, not cubes)
        ctx.save(); ctx.beginPath(); ctx.rect(L0 - 2, T0 - 2, edge - L0 + 2, Ht + 4); ctx.clip();
        ctx.globalAlpha = a; ctx.drawImage(im.cv, L0, T0, Wd, Ht); ctx.restore(); ctx.globalAlpha = 1;
      }
      if (im && reveal > 0 && reveal < 1) { ctx.fillStyle = K.mint; ctx.globalAlpha = 0.8; ctx.fillRect(edge - 1, T0, 2, Ht); ctx.globalAlpha = 1; }   // the scan edge
      if (ph < 2.1) { var f = frac(ph / 0.7); if (f < 0.12) c(RCAM.lens, K.paper, 3 * (1 - f / 0.12), 1 - f / 0.12); }   // the camera's flash, now and then
      if (ph > 3.2 && ph < 6.9) {                               // a glow round the marker: the scale came from it
        var gl = Math.min(1, (ph - 3.2) / 0.4) * (0.55 + 0.45 * Math.sin(t * 5));
        for (var k = 0; k <= 40; k++) {                        // a solid frame of voxels
          var e = -0.15 + k / 40 * (MK.s + 0.3), u0 = MK.u0 - 0.15, y0 = MK.y0 - 0.15, S = MK.s + 0.15, v = MK.v + 0.05;
          [libW(u0 + e, v, y0), libW(u0 + e, v, y0 + S + 0.15), libW(u0, v, y0 + e), libW(u0 + S + 0.15, v, y0 + e)].forEach(function (q) { c(q, K.green2, 1, gl); });
        }
      }
    },
    debris: function (c, t) {                                    // a detection scan line sweeps down the bottle's box, front face
      var y = 2.5 * (1 - frac(t * 0.45));
      for (var x = -5.2; x <= 2; x += 0.2) c([x, y, 0.3], K.yolo, 1, 0.7);
    },
    'agent-harness': function (c, t) {                           // the terminal's cursor blinks; the antenna light pulses
      if (Math.floor(t * 2.2) % 2) { c([-5.5, 1.3, -2.3], K.green2, 2, 1); c([-5.1, 1.3, -2.3], K.green2, 2, 1); }
      c([3.5, 6, 2.6], K.amber, 2.6, 0.45 + 0.55 * Math.abs(Math.sin(t * 2.5)));
    },
    'sft-data': function (c, t) {                                // new samples keep dropping onto the stack
      [K.purple[0], K.blue, K.green].forEach(function (col, k) {
        var p = frac(t * 0.35 + k / 3), y = 12.5 - Math.pow(p, 2) * 4.2;
        for (var dx = 0; dx < 6; dx++) c([-1.2 + k * 0.9 + dx * 0.3, y, -0.3 + k * 0.6], col, 2, p > 0.9 ? (1 - p) / 0.1 : 1);
      });
    },
    'ai-town': function (c, t) {                                 // "…" typing in the speech bubble; chimney smoke
      var on = Math.floor(t * 3) % 4;
      [1.4, 2.2, 3].forEach(function (x, i) { if (i < on) c([x + 0.15, 5.45, 2.7], K.green, 2.2, 1); });
      for (var m = 0; m < 4; m++) { var q = frac(t * 0.22 + m / 4); c([-1.4 + Math.sin(t + m) * 0.4 * q, 7.3 + q * 3, -1.2], K.gray2, 2.4 + q * 2.6, 0.6 * (1 - q)); }
    },
    'price-forecasting': function (c, t) {                       // the bars grow one by one, then the forecast grows out of the last, arrow first; hold; again
      var T = 7, ph = frac(t / T) * T, a = ph > 6.3 ? (T - ph) / 0.7 : 1, step = 1 / 3;
      var out = function (v) { return 1 - Math.pow(1 - v, 3); }, clamp = function (v) { return Math.max(0, Math.min(1, v)); };
      [2, 3, 2.5, 4, 5].forEach(function (h, i) {
        var x = -5 + i * 1.5, top = 0.5 + (h - 0.5) * out(clamp((ph - i * 0.3) / 0.7));
        for (var xx = x - 0.5; xx <= x + 0.01; xx += step) for (var y = 0.5; y <= top + 0.01; y += step) for (var z = -0.5; z <= 0.51; z += step)
          c([xx, y, z], y > top - 0.45 ? K.green2 : i === 4 ? K.green : K.green3, 1.67, a);
      });
      var g = clamp((ph - 2) / 1.8);
      if (g > 0) {
        var x1 = 2 + 5 * out(g), dir = [1, 0.8], L = Math.hypot(1, 0.8), d = [dir[0] / L, dir[1] / L], n = [-d[1], d[0]];
        for (var x = 2; x <= x1; x += 0.18) c([x, 5.5 + 0.8 * (x - 2), 0], K.amber, 1.67, a);
        var tip = [x1, 5.5 + 0.8 * (x1 - 2)], hs = 0.5 + 0.5 * g;   // the arrowhead, growing with the line
        [[0.45, 0.5], [0.3, 0.33], [0.15, 0.17], [0.45, -0.5], [0.3, -0.33], [0.15, -0.17]].forEach(function (o) {
          c([tip[0] - d[0] * o[0] * hs * 1.6 + n[0] * o[1] * hs * 1.6, tip[1] - d[1] * o[0] * hs * 1.6 + n[1] * o[1] * hs * 1.6, 0], K.amber, 1.9, a);
        });
      }
    }
  };

  var cache = {};
  function shape(slug) {
    if (cache[slug]) return cache[slug];
    var raw = [], seen = {}, all = [], out = [];
    (SHAPES[slug] || function (o) { cuboid(o, -2, 2, 0, 4, -2, 2, K.green); })(raw);
    raw.forEach(function (v) { var k = v[0] + ',' + v[1] + ',' + v[2]; if (!seen[k]) { seen[k] = 1; all.push(v); } });
    all.forEach(function (v) {   // a cube whose top, +x and +z neighbours are all there can never be seen: leave it out
      if (seen[v[0] + ',' + (v[1] + 1) + ',' + v[2]] && seen[(v[0] + 1) + ',' + v[1] + ',' + v[2]] && seen[v[0] + ',' + v[1] + ',' + (v[2] + 1)]) return;
      out.push(v);
    });
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;   // its extent on screen, in cube units, to centre it ('space' cubes count, aren't drawn)
    var room = out.filter(function (v) { return v[3] === 'space'; });
    out = out.filter(function (v) { return v[3] !== 'space'; });
    out.concat(room).forEach(function (v) {
      var sx = (v[0] - v[2]) * C30, sy = -v[1] + (v[0] + v[2]) * 0.5;
      minX = Math.min(minX, sx); maxX = Math.max(maxX, sx); minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
    });
    return (cache[slug] = { v: out, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX + 2 * C30, h: maxY - minY + 2 });
  }

  // ═══════════════════════════ DRAWING ═══════════════════════════
  var C30 = Math.cos(Math.PI / 6), MAX = 0;
  Object.keys(SHAPES).forEach(function (s) { MAX = Math.max(MAX, shape(s).v.length); });
  var SPAN_W = 0, SPAN_H = 0;
  Object.keys(SHAPES).forEach(function (s) { var sh = shape(s); SPAN_W = Math.max(SPAN_W, sh.w); SPAN_H = Math.max(SPAN_H, sh.h); });
  var INK = '29,158,117';   // the site's accent: the water line and the reflection
  var STIR = false;   // the cursor dragging and swirling the cubes: off for now (Manish didn't like it); true brings it back as it was
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function R(a, b) { return a + Math.random() * (b - a); }

  function shade(hex, f) {   // the face colours of one cube: the top lit, the two sides darker
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))); }
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  var lit = {};
  function light(hex) {   // the same colour, lit: a third of the way to white
    if (lit[hex]) return lit[hex];
    var n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(v + (255 - v) * 0.35); });
    return (lit[hex] = '#' + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1));
  }
  function sprite(u, dpr, col) {   // one cube, drawn once per size and colour: the three faces of an isometric voxel
    var h = C30 * u, q = u / 2, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.ceil(2 * h * dpr); c.height = Math.ceil((2 * q + u) * dpr); x.scale(dpr, dpr);
    function face(fill, pts) { x.fillStyle = fill; x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); x.fill(); }
    face(shade(col, 1.18), [h, 0, 2 * h, q, h, 2 * q, 0, q]);
    face(shade(col, 0.9), [0, q, h, 2 * q, h, 2 * q + u, 0, q + u]);
    face(shade(col, 0.7), [2 * h, q, h, 2 * q, h, 2 * q + u, 2 * h, q + u]);
    return { c: c, w: 2 * h, hgt: 2 * q + u };
  }

  // Two ways to draw. While cubes move (raining in, or pushed by the cursor) every cube is drawn, back to front. Once the shape is
  // still, it and its reflection are drawn once into two cached canvases, and each frame only blits them (the shape leaning toward the
  // cursor by a skew, the reflection in wavy strips) a handful of draw calls instead of thousands.
  function attach(cv) {
    var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, u = 0, spr = null, sprites = {}, water = 0;
    function sp(col) { return sprites[col] || (sprites[col] = sprite(u, dpr, col)); }
    var pts = [], order = [], slug = null, t0 = 0, settleAt = 0, mx = -999, my = -999, tilt = { x: 0, tx: 0 }, cvx = 0, cvy = 0, stir = 0;
    // focused starts true, like the demos: asking document.hasFocus() at load often says no on a first visit (opened from a link,
    // the address bar still focused, phones), which froze the emblem until a reload. Only a real blur pauses it.
    var raf = 0, onScreen = true, focused = true, baked = false, lifeHit = null;   // lifeHit: an area LIFE drew that counts as the shape (RASTER's statue)
    var shapeCv = document.createElement('canvas'), reflCv = document.createElement('canvas'), sctx = shapeCv.getContext('2d'), rctx = reflCv.getContext('2d');
    for (var i = 0; i < MAX; i++) pts.push({ x: 0, y: 40, z: 0, sx: 0, sy: 40, sz: 0, tx: 0, ty: 0, tz: 0, d: 0, ox: 0, oy: 0, vx: 0, vy: 0, on: false, was: false, px: 0, py: 0, vis: false });

    function size() {
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      [cv, shapeCv, reflCv].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
      [ctx, sctx, rctx].forEach(function (c) { c.setTransform(dpr, 0, 0, dpr, 0, 0); });
      water = Math.round(H * (parseFloat(getComputedStyle(cv).getPropertyValue('--water')) || 0.86));   // the water line (css --water: phones give the shape more of the stage, less reflection)
      u = fitU(slug ? shape(slug) : null);   // small floor: on a tiny phone the shape shrinks rather than gets cut off
      sprites = {}; spr = sp('#1D9E75'); baked = false;
    }
    // Switching project slides (2026-12-01; the voxel morph was dropped: he found it weird): the old project, as drawn, slides out and
    // the new one slides in from the side the visitor is heading to (dir: +1 = next, in from the right; -1 = previous, from the left).
    // The very first shape (nothing to slide from) rains in.
    var lifeT0 = 0;                                            // when the current project's LIFE loop started (performance.now ms)
    var SLIDE_MS = 520, slideCv = document.createElement('canvas'), slideDir = 1, dragX = 0, dragging = false;   // a project change slides (his ask: the morph looked weird)
    // each shape as big as its stage allows (--fit, css: the share of the width it may use); before, every shape was sized for the
    // tallest one and the rest came out small
    function fitU(sh) {
      var fit = parseFloat(getComputedStyle(cv).getPropertyValue('--fit')) || 0.86, w = sh ? sh.w : SPAN_W, h = sh ? sh.h : SPAN_H;
      return Math.max(0.4, Math.min((W * fit) / w, (water * 0.97) / h));
    }
    function show(s, instant, dir) {
      if (s === slug) return;
      lifeHit = null;                                          // the old project's LIFE area no longer counts
      var sh = shape(s), n = sh.v.length, last = 0;
      if (!running()) instant = true;   // nobody is watching: no animation, just the shape
      var slide = !instant && !still && !!slug && cv.width > 0;
      if (slide) {                                             // the old project as drawn right now (wherever a drag left it): it slides away
        slideCv.width = cv.width; slideCv.height = cv.height;
        var sc = slideCv.getContext('2d'); sc.clearRect(0, 0, cv.width, cv.height); sc.drawImage(cv, 0, 0);
      }
      dragX = 0; dragging = false;
      var nu = W ? fitU(sh) : u; if (nu !== u) { u = nu; sprites = {}; spr = sp('#1D9E75'); }
      slideDir = dir || 1;
      slug = s; t0 = performance.now(); cv.dataset.slug = s; baked = false;
      pts.forEach(function (q, k) {
        var v = sh.v[k % n];
        q.tx = v[0]; q.ty = v[1]; q.tz = v[2]; q.on = k < n; q.tc = v[3];
        q.cx = sh.cx; q.cy = sh.cy; q.ox = q.oy = q.vx = q.vy = 0;
        if (slide) { q.mode = 'slide'; q.d = 0; }               // the new project slides in from the side you're heading to
        else {
          q.mode = 'rain';
          q.d = instant || still ? -1e6 : (14 - v[1] / RES) * 24 + Math.random() * 320;   // the first one rains in, bottom first
        }
        last = Math.max(last, q.d);
      });
      settleAt = t0 + (slide ? SLIDE_MS : last + 650) + 60;
      lifeT0 = settleAt;                                       // its LIFE starts from the top once the shape is in (it used to join mid-loop)
      if (s === 'raster') (function warm() { if (!libVoxels()) setTimeout(warm, 20); })();   // build the statue now, so it is ready when the shape lands
      order = pts.map(function (q, k) { return k; }).sort(function (a, b) { var p = pts[a], q = pts[b]; return (p.tx + p.ty + p.tz) - (q.tx + q.ty + q.tz); });   // back to front, once per shape
      if (still || !running()) draw(performance.now()); else start();   // paused: still draw it once, so it is never empty
    }
    function place(now, cx, cy, interact) {   // every cube's spot this frame; returns whether any is still moving
      var moving = false, reach = 7 * u * RES, reach2 = reach * reach;
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i], t = now - t0;
        q.vis = false;
        if (q.mode === 'slide') {                              // in from the side, eased out: the whole shape as one
          var m = t / SLIDE_MS;
          if (m < 1) {
            moving = true;
            var ease = 1 - Math.pow(1 - m, 3);
            q.px = cx + ((q.tx - q.tz) * C30 - q.cx) * u + slideDir * W * (1 - ease); q.py = cy + (-q.ty + (q.tx + q.tz) * 0.5 - q.cy) * u;
            q.col = q.tc; q.vis = q.on;
            continue;
          }
          q.mode = 'done';
        }
        var e = q.mode === 'rain' ? (t - q.d) / 650 : 1;
        if (e < 0) { moving = true; continue; }
        q.col = q.tc; q.x = q.tx; q.z = q.tz;
        if (e < 1) { var up = Math.pow(1 - e, 3); q.y = q.ty + up * up * 26 * RES; moving = true; } else q.y = q.ty;
        if (!q.on) continue;
        var bx = cx + ((q.x - q.z) * C30 - q.cx) * u, by = cy + (-q.y + (q.x + q.z) * 0.5 - q.cy) * u;
        if (interact) {   // the cursor stirs the cubes like water: they swirl round it and churn, but stay (no hole), and light up
          var dx = bx + q.ox - mx, dy = by + q.oy - my, d2 = dx * dx + dy * dy;
          if (d2 < reach2 && d2 > 0.01) {
            var dd = Math.sqrt(d2), w = 1 - dd / reach, f = w * w;
            q.vx += cvx * (0.3 + 0.15 * stir) * f - dy / dd * 0.25 * f + Math.sin(now * 0.02 + i) * 0.25 * f;   // carried along the way the cursor moves,
            q.vy += cvy * (0.3 + 0.15 * stir) * f + dx / dd * 0.25 * f + Math.cos(now * 0.017 + i) * 0.25 * f;   // with a little swirl and churn
          }
        }
        if (q.ox || q.oy || q.vx || q.vy) {
          var pull = 0.05 * (1 - 0.6 * stir);
          q.vx += -q.ox * pull; q.vy += -q.oy * pull; q.vx *= 0.88; q.vy *= 0.88; q.ox += q.vx; q.oy += q.vy;
          var off = Math.sqrt(q.ox * q.ox + q.oy * q.oy), cap = u * RES * (3 + 9 * stir);   // a trail behind a fast cursor, then home again
          if (off > cap) { q.ox *= cap / off; q.oy *= cap / off; }
          if (Math.abs(q.ox) + Math.abs(q.oy) + Math.abs(q.vx) + Math.abs(q.vy) < 0.05) q.ox = q.oy = q.vx = q.vy = 0; else moving = true;
        }
        q.px = bx + q.ox; q.py = by + q.oy; q.vis = true;
      }
      return moving;
    }
    function cubes(c) {
      for (var i = 0; i < order.length; i++) {
        var q = pts[order[i]]; if (!q.vis) continue;
        var S = sp(Math.abs(q.ox) + Math.abs(q.oy) > 0.8 ? light(q.col) : q.col);   // stirred cubes catch the light
        c.drawImage(S.c, q.px - S.w / 2, q.py - S.hgt / 2, S.w, S.hgt);
      }
    }
    function mirror(c, now, wavy) {   // the reflection: each cube as a faint flat block below the water line
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i], ry = water + (water - q.py);
        if (!q.vis || ry <= water || ry >= H) continue;
        var wob = wavy ? Math.sin(ry * 0.15 + now * 0.004) * 2 * (ry - water) / (H - water + 1) : 0;
        c.fillStyle = 'rgba(' + INK + ',' + (0.2 * (1 - (ry - water) / (H - water))).toFixed(2) + ')';
        c.fillRect(q.px - spr.w * 0.4 + wob, ry - u * 0.3, spr.w * 0.8, u * 0.6);
      }
    }
    function lean(c, k, bob) { c.setTransform(dpr, 0, k * dpr, dpr, (-k * water + dragX) * dpr, bob * dpr); }   // skew about the water line: the top leans; dragX: the visitor's drag

    function draw(now) {
      if (!W || !H || !spr) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!dragging && dragX) { dragX *= 0.8; if (Math.abs(dragX) < 0.5) dragX = 0; }   // a drag let go short: spring back
      ctx.setTransform(dpr, 0, 0, dpr, dragX * dpr, 0);
      var cx = W / 2, cy = water * 0.5;
      tilt.x += (tilt.tx - tilt.x) * 0.06; cvx *= 0.8; cvy *= 0.8;
      // keep stirring and the cubes come loose: their pull home weakens, so circling sweeps them into a ring that follows the cursor
      stir = Math.min(1, stir * 0.985 + (my > 0 && my < water && mx > 0 && mx < W ? Math.sqrt(cvx * cvx + cvy * cvy) * 0.004 : 0));
      var k = still ? 0 : -tilt.x * 0.08, bob = still ? 0 : Math.sin(now * 0.0012) * u * 0.35 * RES;
      ctx.fillStyle = 'rgba(' + INK + ',.22)'; ctx.fillRect(Math.round(W * 0.08), water, Math.round(W * 0.84), 1);

      var hot = STIR && !still && my > 0 && my < water && mx > 0 && mx < W;   // the cursor over the shape: draw cube by cube so it can drag them
      if (!baked || hot || now < settleAt) {
        var msx = mx - k * (my - water), msy = my - bob;   // the cursor in the shape's own (unleaned) frame
        var omx = mx, omy = my; mx = msx; my = msy;
        var moving = place(now, cx, cy, hot);
        mx = omx; my = omy;
        if (!moving && now >= settleAt && !hot) {   // still: bake it once, then blit from here on
          sctx.setTransform(dpr, 0, 0, dpr, 0, 0); sctx.clearRect(0, 0, W, H); cubes(sctx);
          rctx.setTransform(dpr, 0, 0, dpr, 0, 0); rctx.clearRect(0, 0, W, H); mirror(rctx, now, false);
          baked = true;
        } else {
          baked = false;
          var sm = (now - t0) / SLIDE_MS;
          if (sm < 1 && slideCv.width) {                         // the old project leaves the other way
            var se = 1 - Math.pow(1 - Math.max(0, sm), 3);
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - se * 0.5;
            ctx.drawImage(slideCv, -slideDir * W * se * dpr, 0); ctx.globalAlpha = 1;
            ctx.setTransform(dpr, 0, 0, dpr, dragX * dpr, 0);
          } else slideCv.width = 0;
          mirror(ctx, now, !still);
          lean(ctx, k, bob); cubes(ctx); ctx.setTransform(dpr, 0, 0, dpr, dragX * dpr, 0);
          return;
        }
      }
      if (still) { ctx.drawImage(reflCv, 0, 0, W, H); ctx.drawImage(shapeCv, 0, 0, W, H); return; }
      for (var y = water; y < H; y += 2) {   // the baked reflection in wavy strips
        var wob = Math.sin(y * 0.15 + now * 0.004) * 2 * (y - water) / (H - water + 1);
        ctx.drawImage(reflCv, 0, y * dpr, W * dpr, 2 * dpr, wob, y, W, 2);
      }
      lean(ctx, k, bob); ctx.drawImage(shapeCv, 0, 0, W, H);
      if (LIFE[slug] && !still) {                             // the project's own little animation, in the same lean
        var sh = shape(slug), tsec = Math.max(0, now - lifeT0) / 1000;
        lifeHit = null;
        LIFE[slug](function (U, col, size, a) {
          if (a <= 0) return;
          var x = U[0] * RES, y = U[1] * RES, z = U[2] * RES, S = sp(col), sz = size || 1;
          var px = cx + ((x - z) * C30 - sh.cx) * u, py = cy + (-y + (x + z) * 0.5 - sh.cy) * u;
          ctx.globalAlpha = Math.min(1, a); ctx.drawImage(S.c, px - S.w * sz / 2, py - S.hgt * sz / 2, S.w * sz, S.hgt * sz);
        }, tsec, { ctx: ctx, u: u, dpr: dpr, hold: function () { lifeT0 = now; }, hitRect: function (x, y, w, h) { lifeHit = [x, y, w, h]; }, P: function (U) {
          var x = U[0] * RES, y = U[1] * RES, z = U[2] * RES;
          return [cx + ((x - z) * C30 - sh.cx) * u, cy + (-y + (x + z) * 0.5 - sh.cy) * u];
        } });
        ctx.globalAlpha = 1;
      }
      ctx.setTransform(dpr, 0, 0, dpr, dragX * dpr, 0);
    }

    function running() { return onScreen && focused && !document.hidden && !still; }   // like the demos: off screen, a hidden tab or another window = paused
    var lastDraw = 0;
    function loop(now) {   // settled and idle (baked, no slide/rain, no drag): the ambient life only needs ~30fps; anything moving draws every frame
      raf = 0;
      var idle = baked && now >= settleAt && !dragging && !dragX && !(STIR && my > 0);
      if (!idle || now - lastDraw >= 30) { lastDraw = now;  draw(now); }
      if (running()) raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && running()) raf = requestAnimationFrame(loop); }

    size();
    if (window.ResizeObserver) new ResizeObserver(function () { size(); if (still) draw(performance.now()); }).observe(cv);
    if (!still) {
      if (window.IntersectionObserver) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) start(); }).observe(cv);
      document.addEventListener('visibilitychange', start);
      window.addEventListener('focus', function () { focused = true; start(); });
      window.addEventListener('blur', function () { focused = false; });
      window.addEventListener('pageshow', function (e) { if (e.persisted) { focused = true; start(); } });   // back to a page the browser kept (Back button)
      cv.addEventListener('pointermove', function (e) {
        var c = toCanvas(e.clientX, e.clientY), nx = c[0], ny = c[1];
        if (mx > -999) { cvx += (nx - mx) * 0.5; cvy += (ny - my) * 0.5; }   // how fast and which way the cursor moves
        mx = nx; my = ny;
      });
      cv.addEventListener('pointerleave', function () { mx = my = -999; });
      window.addEventListener('pointermove', function (e) { tilt.tx = e.clientX / innerWidth - 0.5; }, { passive: true });
    }
    function toCanvas(cx, cy) {   // a client position in canvas pixels (k: the canvas may be scaled by the hover grow)
      var r = cv.getBoundingClientRect(), k = W / (r.width || W);
      return [(cx - r.left) * k, (cy - r.top) * k];
    }
    function hitClient(cx, cy) { var c = toCanvas(cx, cy); return hit(c[0], c[1]); }   // is a click at this client position on the shape?
    function hit(x, y) {   // is (x, y), in canvas pixels, on the shape? (only the shape is a link, not the empty stage round it)
      var r = u * RES * 1.2;
      if (lifeHit && x >= lifeHit[0] && x <= lifeHit[0] + lifeHit[2] && y >= lifeHit[1] && y <= lifeHit[1] + lifeHit[3]) return true;   // drawn by LIFE (RASTER's statue)
      for (var i = 0; i < pts.length; i++) { var q = pts[i]; if (q.vis && Math.abs(q.px - x) < r && Math.abs(q.py - y) < r) return true; }
      return false;
    }
    // over the shape: the pointer, and (on home) the stage's "is-hot": the shape grows a little and "view project →" shows (css)
    function hot(on) { cv.style.cursor = on ? 'pointer' : ''; if (cv.parentElement) cv.parentElement.classList.toggle('is-hot', on); }
    if (!still) { cv.addEventListener('pointermove', function () { hot(hit(mx, my)); }); cv.addEventListener('pointerleave', function () { hot(false); }); }
    function drag(dx) { dragging = dx !== null; if (dragging) { dragX = dx; hot(false); } start(); }   // null: let go (it springs back unless show() takes over)
    return { show: show, canvas: cv, hit: hit, hitClient: hitClient, drag: drag };
  }

  window.Emblem = { attach: attach, shape: shape, slugs: Object.keys(SHAPES) };
  // project pages: the emblem in the header draws itself, already built (it arrives by flying in from the home page)
  Array.prototype.forEach.call(document.querySelectorAll('canvas.emblem[data-slug]'), function (cv) { attach(cv).show(cv.dataset.slug, true); });
})();
