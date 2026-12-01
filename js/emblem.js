/* emblem.js — each project's emblem: a small voxel shape over a strip of water (after bricelab.dev's particle logos over a pool).
   Switching project pours the old shape into the water and rains the cubes into the next one; the cursor drags the cubes it passes
   (keep circling and they swirl with it), and the shape leans a little toward the cursor. Under prefers-reduced-motion
   it is a still drawing. Home: site.js calls Emblem.attach(canvas).show(slug). Project pages: any canvas.emblem[data-slug] draws itself.
   Shapes are in voxel units, y up; add one per project slug (an unknown slug gets a plain cube). */
(function () {
  'use strict';

  // ═══════════════════════════ SHAPES — one per project slug ═══════════════════════════
  // Drawn in units (a scene about 16 wide and 13 tall), sampled at RES cubes per unit. y is up; +x runs right-down and +z left-down
  // on screen, so the faces you see face +y, +x and +z. Each helper takes a colour or a function (x, y, z) -> colour (null = empty).
  // The first cube at a spot wins, so details (eyes, text, bits) go in before what they sit on.
  var RES = 4;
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
  function capsule(o, a, b, r, c, dash) {   // a rod from a to b; dash = keep one cube in every `dash` along it
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L2 = dx * dx + dy * dy + dz * dz || 1;
    solid(o, Math.min(a[0], b[0]) - r, Math.max(a[0], b[0]) + r, Math.min(a[1], b[1]) - r, Math.max(a[1], b[1]) + r, Math.min(a[2], b[2]) - r, Math.max(a[2], b[2]) + r, function (x, y, z) {
      var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / L2));
      var px = a[0] + dx * t - x, py = a[1] + dy * t - y, pz = a[2] + dz * t - z;
      if (px * px + py * py + pz * pz > r * r + 0.01) return null;
      if (dash && Math.round(t * Math.sqrt(L2) * RES) % dash) return null;
      return col(c, x, y, z);
    });
  }
  function rect(o, x0, x1, y0, y1, z, c) {   // a thin upright frame in the plane z (a detection box), its edges on the cube grid
    var X = span(x0, x1), Y = span(y0, y1), a = X[0] / RES, b = X[1] / RES, lo = Y[0] / RES, hi = Y[1] / RES;
    cuboid(o, a, b, lo, hi, z, z, function (x, y) { return (x === a || x === b || y === lo || y === hi) ? c : null; });
  }
  function textRow(o, x0, x1, y, z, c, seed) {   // a line of "text": short runs of cubes with gaps, like words
    for (var x = x0, n = 0; x <= x1; x += 1 / RES, n++) if (hash(seed, n, 3) > 0.22) o.push([Math.round(x * RES), Math.round(y * RES), Math.round(z * RES), col(c, n, y, z)]);
  }
  var SHAPES = {
    raster: function (o) {   // a drone filming, its camera rays, an ArUco marker (4x4 dictionary, id 0) and the sparse point cloud it scales
      var D = [-2.2, 9.6, -2.2];
      sphere(o, D[0] + 0.7, D[1] - 0.8, D[2] + 0.7, 0.5, function (x, y, z) { return (x + z) - (D[0] + D[2] + 1.4) > 0.45 ? K.bottle3 : K.ink; });   // gimbal camera, lens to you
      [[-1, 1, K.red], [1, -1, K.leaf], [1, 1, K.paper], [-1, -1, K.paper]].forEach(function (s) {
        var ax = D[0] + s[0] * 2.6, az = D[2] + s[1] * 2.6;
        cuboid(o, ax - 0.25, ax + 0.25, D[1] + 0.9, D[1] + 0.9, az - 0.25, az + 0.25, s[2]);                     // nav light
        capsule(o, [ax - 1.3, D[1] + 1.2, az - 0.3], [ax + 1.3, D[1] + 1.2, az + 0.3], 0.2, K.gray2);          // a rotor blade
        cuboid(o, ax - 0.4, ax + 0.4, D[1] + 0.2, D[1] + 0.8, az - 0.4, az + 0.4, K.dark);                     // motor
        capsule(o, D, [ax, D[1] + 0.3, az], 0.28, K.dark2);                                                     // arm
      });
      cuboid(o, D[0] - 1.1, D[0] + 1.1, D[1] - 0.3, D[1] + 0.5, D[2] - 1.1, D[2] + 1.1, function (x, y) { return y > D[1] + 0.3 ? K.gray2 : K.dark2; });
      [-0.7, 0.7].forEach(function (s) { capsule(o, [D[0] - 1.2, D[1] - 1.3, D[2] + s], [D[0] + 1.2, D[1] - 1.3, D[2] + s], 0.2, K.gray); capsule(o, [D[0], D[1] - 0.3, D[2] + s], [D[0], D[1] - 1.3, D[2] + s], 0.18, K.gray); });
      [[0.5, -3.5], [7.5, 3.5], [0.5, 3.5], [7.5, -3.5]].forEach(function (c) { capsule(o, [D[0] + 0.7, D[1] - 1.1, D[2] + 0.7], [c[0], 0.6, c[1]], 0.15, K.green2, 4); });   // camera rays
      var BITS = ['1011', '0101', '0011', '0010'];
      cuboid(o, 0, 7.5, 0, 0, -4, 3.5, function (x, y, z) {
        var i = Math.floor(x), j = Math.floor(z + 4);
        if (i === 0 || i === 7 || j === 0 || j === 7) return K.paper;
        if (i === 1 || i === 6 || j === 1 || j === 6) return K.ink;
        return BITS[j - 2][i - 2] === '1' ? K.paper : K.ink;
      });
      solid(o, -7, 0, 0, 6, -7.5, 0, function (x, y, z) {   // the reconstruction: a bumpy rock, kept sparse like a point cloud
        var n = 0.12 * Math.sin(x * 2.1) * Math.cos(z * 1.7) + 0.08 * Math.sin(y * 3.3);
        var d = Math.pow((x + 3.5) / 3.3, 2) + Math.pow(y / 5.6, 2) + Math.pow((z + 3.7) / 3.3, 2) - n;
        if (d > 1 || d < 0.74 || hash(x, y, z) > 0.5) return null;
        var t = y / 5.6 + (hash(z, x, y) - 0.5) * 0.3;
        return t > 0.7 ? K.mint : t > 0.4 ? K.green2 : t > 0.15 ? K.green : K.green3;
      });
    },
    debris: function (o) {   // a bottle and a can on the shore, each found by YOLO: a frame behind it, a label tab with its class
      textRow(o, -5.4, -3.2, 4, -3.5, K.paper, 1); cuboid(o, -5.8, -2.6, 3.5, 4.5, -3.5, -3.5, K.yolo); rect(o, -5.8, 2.4, 0, 3.5, -3.5, K.yolo);
      textRow(o, 3.6, 5.1, 4, 0.5, K.paper, 2); cuboid(o, 3.2, 5.6, 3.5, 4.5, 0.5, 0.5, K.yolo2); rect(o, 3.2, 6.2, 0, 3.5, 0.5, K.yolo2);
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
      solid(o, -1.2, 1.2, 7, 10.4, -1.2, 1.2, function (x, y, z) {   // the AR map pin on top: a ball with a hole, tapering to a point
        var r = y > 8.8 ? Math.sqrt(Math.max(0, 1.21 - Math.pow(y - 9.2, 2))) : (y - 7) / 1.8 * 0.95;
        if (x * x + z * z > r * r) return null;
        return (x + z > 0.7 && Math.abs(y - 9.3) < 0.45 && Math.abs(x - z) < 0.6) ? K.paper : K.green;
      });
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
      capsule(o, [2, 5.5, 0], [7, 9.5, 0], 0.26, K.amber, 2);
      solid(o, 2, 7.5, 4, 12, 0, 0, function (x, y) {
        var c = 5.5 + (x - 2) * 0.8, s = 0.4 + (x - 2) * 0.32;
        return Math.abs(y - c) < s && hash(x, y, 1) < 0.55 ? K.amber2 : null;
      });
      [[2], [3], [2.5], [4], [5]].forEach(function (b, i) {
        var x = -5 + i * 1.5;
        cuboid(o, x - 0.5, x, 0.5, b[0], -0.5, 0.5, function (xx, y) { return y > b[0] - 0.6 ? K.green2 : i === 4 ? K.green : K.green3; });
      });
      cuboid(o, -7.5, 7.5, 0, 0, -2, 3, function (x, y, z) { return (Math.abs(x % 2) < 0.01 || Math.abs(z % 2) < 0.01) ? K.gray2 : K.paper; });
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
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;   // its extent on screen, in cube units, to centre it
    out.forEach(function (v) {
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
  var INK = '29,158,117';
  var STIR = false;   // the cursor dragging and swirling the cubes: off for now (Manish didn't like it); true brings it back as it was   // the site's accent: the water line, ripples and drops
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
  // cursor by a skew, the reflection in wavy strips) under the drops and ripples: a handful of draw calls instead of thousands.
  function attach(cv) {
    var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, u = 0, spr = null, sprites = {}, water = 0;
    function sp(col) { return sprites[col] || (sprites[col] = sprite(u, dpr, col)); }
    var pts = [], order = [], slug = null, t0 = 0, settleAt = 0, drops = [], rings = [], mx = -999, my = -999, tilt = { x: 0, tx: 0 }, cvx = 0, cvy = 0, stir = 0;
    // focused starts true, like the demos: asking document.hasFocus() at load often says no on a first visit (opened from a link,
    // the address bar still focused, phones), which froze the emblem until a reload. Only a real blur pauses it.
    var raf = 0, onScreen = true, focused = true, lastT = 0, baked = false;
    var shapeCv = document.createElement('canvas'), reflCv = document.createElement('canvas'), sctx = shapeCv.getContext('2d'), rctx = reflCv.getContext('2d');
    for (var i = 0; i < MAX; i++) pts.push({ x: 0, y: 40, z: 0, sx: 0, sy: 40, sz: 0, tx: 0, ty: 0, tz: 0, d: 0, ox: 0, oy: 0, vx: 0, vy: 0, on: false, was: false, px: 0, py: 0, vis: false });

    function size() {
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      [cv, shapeCv, reflCv].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
      [ctx, sctx, rctx].forEach(function (c) { c.setTransform(dpr, 0, 0, dpr, 0, 0); });
      water = Math.round(H * 0.8);
      var fit = parseFloat(getComputedStyle(cv).getPropertyValue('--fit')) || 0.86;   // --fit (css): the share of the width the shape may use
      u = Math.max(0.4, Math.min((W * fit) / SPAN_W, (water * 0.9) / SPAN_H));   // small floor: on a tiny phone the shape shrinks rather than gets cut off
      sprites = {}; spr = sp('#1D9E75'); baked = false;
    }
    function show(s, instant) {
      if (s === slug) return;
      var sh = shape(s), n = sh.v.length, last = 0;
      if (!running()) instant = true;   // nobody is watching: no rain, just the shape
      slug = s; t0 = performance.now(); cv.dataset.slug = s; baked = false;
      pts.forEach(function (q, k) {
        var v = sh.v[k % n];
        // the old shape is not switched off: each of its cubes lets go and pours down into the water, like bricelab's particles
        q.pour = !instant && !still && q.vis; q.px0 = q.px; q.py0 = q.py; q.pc = q.col; q.splashed = false;
        q.rd = Math.random() * 220; q.drift = (Math.random() - 0.5) * 0.04;
        q.tx = v[0]; q.ty = v[1]; q.tz = v[2]; q.on = k < n; q.tc = v[3];
        q.cx = sh.cx; q.cy = sh.cy; q.ox = q.oy = q.vx = q.vy = 0;
        q.d = instant || still ? -1e6 : 380 + (14 - v[1] / RES) * 24 + Math.random() * 320;   // then the new one rains in, bottom first
        last = Math.max(last, q.d);
      });
      settleAt = t0 + last + 700;
      order = pts.map(function (q, k) { return k; }).sort(function (a, b) { var p = pts[a], q = pts[b]; return (p.tx + p.ty + p.tz) - (q.tx + q.ty + q.tz); });   // back to front, once per shape
      if (still || !running()) draw(performance.now()); else start();   // paused: still draw it once, so it is never empty
    }

    function place(now, cx, cy, interact) {   // every cube's spot this frame; returns whether any is still moving
      var moving = false, reach = 7 * u * RES, reach2 = reach * reach;
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i], t = now - t0, e = (t - q.d) / 650;
        q.vis = false;
        if (e < 0) {
          moving = true;
          if (!q.pour || q.splashed) continue;
          var tr = Math.max(0, t - q.rd), fy = q.py0 + 0.00095 * tr * tr;   // falling from where it was, gathering speed
          if (fy >= water) { q.splashed = true; if (Math.random() < 0.06) rings.push({ x: q.px0 + q.drift * tr, r: 2, a: 0.45 }); continue; }
          q.px = q.px0 + q.drift * tr; q.py = fy; q.col = q.pc; q.vis = true;
          continue;
        }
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
    function lean(c, k, bob) { c.setTransform(dpr, 0, k * dpr, dpr, -k * water * dpr, bob * dpr); }   // skew about the water line: the top leans

    function draw(now) {
      if (!W || !H || !spr) return;
      var dt = Math.min(40, now - (lastT || now)); lastT = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = water * 0.5;
      tilt.x += (tilt.tx - tilt.x) * 0.06; cvx *= 0.8; cvy *= 0.8;
      // keep stirring and the cubes come loose: their pull home weakens, so circling sweeps them into a ring that follows the cursor
      stir = Math.min(1, stir * 0.985 + (my > 0 && my < water && mx > 0 && mx < W ? Math.sqrt(cvx * cvx + cvy * cvy) * 0.004 : 0));
      var k = still ? 0 : -tilt.x * 0.08, bob = still ? 0 : Math.sin(now * 0.0012) * u * 0.35 * RES;
      ctx.fillStyle = 'rgba(' + INK + ',.22)'; ctx.fillRect(Math.round(W * 0.08), water, Math.round(W * 0.84), 1);

      if (!still) {   // drops (none fall on their own any more: Manish asked to remove the rain) and the ripples they leave
        ctx.globalAlpha = 0.75;
        for (var j = drops.length - 1; j >= 0; j--) {
          var d = drops[j]; d.v += 0.018 * dt; d.y += d.v * dt * 0.5;
          if (d.y >= water) { if (Math.random() < 0.5) rings.push({ x: d.x, r: 2, a: 0.5 }); drops.splice(j, 1); continue; }
          ctx.drawImage(spr.c, d.x - spr.w * d.s / 2, d.y - spr.hgt * d.s / 2, spr.w * d.s, spr.hgt * d.s);
        }
        ctx.globalAlpha = 1;
        for (var g = rings.length - 1; g >= 0; g--) {
          var rg = rings[g]; rg.r += 0.05 * dt; rg.a -= 0.0011 * dt;
          if (rg.a <= 0) { rings.splice(g, 1); continue; }
          ctx.strokeStyle = 'rgba(' + INK + ',' + rg.a.toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(rg.x, water + 3, rg.r, rg.r * 0.25, 0, 0, 6.283); ctx.stroke();
        }
      }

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
          mirror(ctx, now, !still);
          lean(ctx, k, bob); cubes(ctx); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          return;
        }
      }
      if (still) { ctx.drawImage(reflCv, 0, 0, W, H); ctx.drawImage(shapeCv, 0, 0, W, H); return; }
      for (var y = water; y < H; y += 2) {   // the baked reflection in wavy strips, rippling more where drops land
        var wob = Math.sin(y * 0.15 + now * 0.004) * 2 * (y - water) / (H - water + 1);
        for (var r = 0; r < rings.length; r++) wob += rings[r].a * 2 * Math.sin(y * 0.6 + rings[r].r * 0.3);
        ctx.drawImage(reflCv, 0, y * dpr, W * dpr, 2 * dpr, wob, y, W, 2);
      }
      lean(ctx, k, bob); ctx.drawImage(shapeCv, 0, 0, W, H); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function running() { return onScreen && focused && !document.hidden && !still; }   // like the demos: off screen, a hidden tab or another window = paused
    function loop(now) { raf = 0; draw(now); if (running()) raf = requestAnimationFrame(loop); }
    function start() { if (!raf && running()) raf = requestAnimationFrame(loop); }

    size();
    if (window.ResizeObserver) new ResizeObserver(function () { size(); if (still) draw(performance.now()); }).observe(cv);
    if (!still) {
      if (window.IntersectionObserver) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) start(); }).observe(cv);
      document.addEventListener('visibilitychange', start);
      window.addEventListener('focus', function () { focused = true; lastT = 0; start(); });
      window.addEventListener('blur', function () { focused = false; });
      window.addEventListener('pageshow', function (e) { if (e.persisted) { focused = true; lastT = 0; start(); } });   // back to a page the browser kept (Back button)
      cv.addEventListener('pointermove', function (e) {
        var r = cv.getBoundingClientRect(), nx = e.clientX - r.left, ny = e.clientY - r.top;
        if (mx > -999) { cvx += (nx - mx) * 0.5; cvy += (ny - my) * 0.5; }   // how fast and which way the cursor moves
        mx = nx; my = ny;
      });
      cv.addEventListener('pointerleave', function () { mx = my = -999; });
      window.addEventListener('pointermove', function (e) { tilt.tx = e.clientX / innerWidth - 0.5; }, { passive: true });
    }
    function hit(x, y) {   // is (x, y), in canvas pixels, on the shape? (only the shape is a link, not the empty stage round it)
      var r = u * RES * 1.2;
      for (var i = 0; i < pts.length; i++) { var q = pts[i]; if (q.vis && Math.abs(q.px - x) < r && Math.abs(q.py - y) < r) return true; }
      return false;
    }
    if (!still) cv.addEventListener('pointermove', function () { cv.style.cursor = hit(mx, my) ? 'pointer' : ''; });
    return { show: show, canvas: cv, hit: hit };
  }

  window.Emblem = { attach: attach, shape: shape, slugs: Object.keys(SHAPES) };
  // project pages: the emblem in the header draws itself, already built (it arrives by flying in from the home page)
  Array.prototype.forEach.call(document.querySelectorAll('canvas.emblem[data-slug]'), function (cv) { attach(cv).show(cv.dataset.slug, true); });
})();
