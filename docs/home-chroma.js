// The Chroma drawing of red-coat.js as a part: home.js gives it the canvas, the colours, the camera and the moment.
window.makeChroma = async canvas => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const image = new Image();
  const which = 'held';
  image.src = `assets/dancer-${which}.png?v=4`;
  const [data] = await Promise.all([fetch(`assets/dancer-${which}.json?v=4`).then(r => r.json()), image.decode()]);
  const frames = data.segments[0], r = data.res, W = data.width * r, H = data.height * r;

  // The motion map: for every frame, on a grid four units apart, how far the body there moves per frame.
  // Worked out once and kept as a picture (red: across, green: down; 128 is still, 25 steps to a unit).
  const CELL = 4, GW = Math.floor(data.width / CELL) + 1, GH = Math.floor(data.height / CELL) + 1, TILES = 12;
  const moving = new Image();
  moving.src = `assets/dancer-${which}-motion.png?v=1`;
  await moving.decode();

  // Where the body is, smoothed, and the whole width it covers over the dance.
  const middles = data.centres.slice(0, frames).map((_, f) => {
    let x = 0, y = 0, sum = 0;
    for (let k = -6; k <= 6; k++) {
      const w = Math.exp(-k * k / 14), c = data.centres[Math.max(0, Math.min(frames - 1, f + k))];
      x += c[0] * w; y += c[1] * w; sum += w;
    }
    return [x / sum, y / sum];
  });
  const low = 0, high = data.width, top = 0, bottom = data.height;   // only the unused outline drawing asked for these

  // Shamel's phrase, with stillness written into it: hold, move, hold. (Frame numbers of the recording.)
  const LAST = frames - 1;
  const REST = 48;            // the pose held still: an arm curved over the head, a knee bent
  const PHRASE = [[2.8, REST, REST], [(LAST - REST) / 24, REST, LAST, true], [1.6, LAST, LAST], [7.5, LAST, 0, true], [1, 0, 0], [REST / 24, 0, REST, true]];
  const EDGE = .06, even = x => x < EDGE ? x * x / (2 * EDGE * (1 - EDGE)) : x > 1 - EDGE ? 1 - (1 - x) ** 2 / (2 * EDGE * (1 - EDGE)) : (x - EDGE / 2) / (1 - EDGE);
  const LOOP = PHRASE.reduce((s, p) => s + p[0], 0);
  const frameAt = seconds => {
    if (window.danceAt) return window.danceAt(seconds);
    let t = ((seconds % LOOP) + LOOP) % LOOP;
    for (const [long, from, to, real] of PHRASE) {
      if (t <= long) { const x = t / long; return Math.min(LAST, from + (to - from) * (real ? even(x) : x * x * (3 - 2 * x))); }
      t -= long;
    }
    return PHRASE[0][1];
  };

  const SAMPLES = 16;
  const scanSource = `#version 300 es
  precision highp float;
  uniform sampler2D atlas, motion;
  uniform vec2 cell, sheet, middle;
  uniform float columns, spread, res, across_, cells, step_, arrive, then[17];
  out vec4 sA, sB, p0, p1, p2, p3, p4, p5, p6, p7;
  float frame(vec2 c, float n) {
    vec2 at = vec2(mod(n, columns), floor(n / columns)) * cell;
    return (textureLod(atlas, (at * res + clamp(c * res, vec2(.5), cell * res - .5)) / sheet, 0.).r * 255. - 128.) / spread;
  }
  float form(vec2 c, float f) {
    float a = floor(f);
    return mix(frame(c, a), frame(c, min(a + 1., ${frames - 1}.)), f - a) - length(max(vec2(0.), max(-c, c - cell)));
  }
  vec2 drift(vec2 c, float n) {
    vec2 at = vec2(mod(n, ${TILES}.), floor(n / ${TILES}.)) * vec2(${GW}., ${GH}.) + clamp(c / ${CELL}., vec2(0.), vec2(${GW - 1}., ${GH - 1}.)) + .5;
    return (textureLod(motion, at / vec2(textureSize(motion, 0)), 0.).rg * 255. - 128.) / 25.;
  }
  // One step back in time: where was the point that is now at c?
  vec2 before(vec2 c, float later, float earlier) {
    float f = .5 * (later + earlier), a = floor(f);
    vec2 v = mix(drift(c, a), drift(c, min(a + 1., ${frames - 1}.)), f - a);
    return c - v * (later - earlier);
  }
  float hash(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
  float ease(float x) { x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
  void main() {
    float layer = floor(float(gl_VertexID) / cells), unit = float(gl_VertexID) - layer * cells;
    float column = mod(unit, across_), row = floor(unit / across_), seed = row * 131. + column + layer * 7919.;
    vec2 place = vec2(column, row) * step_ - vec2(70., 80.) + (vec2(hash(seed), hash(seed + .5)) - .5) * step_;
    vec2 root = middle + place;
    float d = form(root, then[0]), presence = ease((d + 1.6) / 2.6);
    float born = clamp(arrive * 1.9 - clamp(place.y / 90. + .5, 0., 1.) * .72 - hash(seed + 6.) * .18, 0., 1.);
    presence *= 1. - pow(1. - born, 3.);
    gl_Position = vec4(0.); gl_PointSize = 1.;
    vec2 path[16]; vec2 p = root;
    for (int i = 0; i < 16; i++) { if (presence > 0.) p = before(p, then[i], then[i + 1]); path[i] = p; }
    vec2 g = vec2(form(root + vec2(2.5, 0.), then[0]) - form(root - vec2(2.5, 0.), then[0]),
                  form(root + vec2(0., 2.5), then[0]) - form(root - vec2(0., 2.5), then[0])) / 5.;
    float edge = 1. - ease(d / 7.5);
    sA = vec4(root, presence, d);
    sB = vec4(normalize(vec3(-g / max(length(g), .8) * edge, 1.1 - edge)), layer);
    p0 = vec4(path[0], path[1]); p1 = vec4(path[2], path[3]); p2 = vec4(path[4], path[5]); p3 = vec4(path[6], path[7]);
    p4 = vec4(path[8], path[9]); p5 = vec4(path[10], path[11]); p6 = vec4(path[12], path[13]); p7 = vec4(path[14], path[15]);
  }`;
  const blank = `#version 300 es
  precision mediump float; out vec4 c; void main() { c = vec4(0.); }`;
  const drawSource = `#version 300 es
  precision highp float;
  layout(location = 0) in vec4 sA; layout(location = 1) in vec4 sB;
  layout(location = 2) in vec4 p0; layout(location = 3) in vec4 p1; layout(location = 4) in vec4 p2; layout(location = 5) in vec4 p3;
  layout(location = 6) in vec4 p4; layout(location = 7) in vec4 p5; layout(location = 8) in vec4 p6; layout(location = 9) in vec4 p7;
  uniform vec2 view, origin, middle;
  uniform float scale, across_, cells, kind, time;
  out vec2 spot; out float side, radius, age, layer, weave, travel; out vec3 fibre, face;
  const int PIECES = 24;
  const float DEEP = 40.;
  // Where a point of the figure at a given age lands when time runs back into the room.
  vec2 room(vec2 q, float z) {
    float turn = .5 * sin(time * .23), c = cos(turn), s = sin(turn), back = z - DEEP * .22;
    vec2 rel = q - middle;
    float far = -rel.x * s + back * c;
    return middle + vec2(rel.x * c + back * s, rel.y - back * .13) / (1. + far * .0042);
  }
  float hash(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
  void main() {
    float presence = sA.z;
    layer = sB.w; face = sB.xyz;
    side = 0.; radius = 0.; age = 0.; weave = 0.; travel = 0.; fibre = vec3(0., 1., 0.); spot = vec2(0.);
    if (presence < .02) { gl_Position = vec4(2., 2., 0., 1.); return; }
    float unit = float(gl_InstanceID) - layer * cells;
    float column = mod(unit, across_), row = floor(unit / across_), seed = row * 131. + column + layer * 7919.;
    vec2 root = sA.xy, place = root - middle;
    vec2 path[17] = vec2[17](root, p0.xy, p0.zw, p1.xy, p1.zw, p2.xy, p2.zw, p3.xy, p3.zw, p4.xy, p4.zw, p5.xy, p5.zw, p6.xy, p6.zw, p7.xy, p7.zw);
    // The close nap that remains in stillness: short, combed one way.
    float far = max(length(place), 1.);
    vec2 nap = vec2(place.x / far * .55, place.y / far * .3 + .82) * (2.6 + 1.8 * hash(seed + 1.));
    travel = clamp(length(path[16] - root) / 14., 0., 1.);
    // Strands differ a little in how much of the path they keep, so that the arcs thin out rather than stop together.
    float keep = 16. * (.45 + .55 * hash(seed + 2.));
    float gone = 0.;
    for (int j = 0; j < 16; j++) gone += distance(path[j], path[j + 1]);
    nap *= 1. - .3 * smoothstep(3., 17., gone);      // the close coat stays, so the body is always there
    weave = hash(seed + 4.);
    if (kind == 2.) {                         // measure: one mark for each equal step back in time
      int j = gl_VertexID / 6, corner = gl_VertexID - j * 6;
      vec2 at = corner == 0 ? vec2(-1., -1.) : corner == 1 || corner == 3 ? vec2(1., -1.) : corner == 2 || corner == 4 ? vec2(-1., 1.) : vec2(1., 1.);
      age = float(j) / 16.;
      vec2 q = path[j] + nap * age * presence * .9;
      radius = scale * (.36 - .26 * age) * min(1., presence * 1.6) * (.8 + .4 * hash(seed + 7.));
      spot = at * (radius + 1.);
      vec2 screen = origin + q * scale + spot;
      gl_Position = vec4(screen.x / view.x * 2. - 1., 1. - screen.y / view.y * 2., 0., 1.);
      return;
    }
    int i = gl_VertexID / 2;
    float u = float(i) / float(PIECES), s = u * keep;
    int k = int(min(floor(s), 15.)); float f = s - float(k);
    vec2 a = path[max(k - 1, 0)], b = path[k], c = path[k + 1], d = path[min(k + 2, 16)];
    vec2 m1 = (c - a) * .5, m2 = (d - b) * .5;
    float f2 = f * f, f3 = f2 * f;
    vec2 q = (2. * f3 - 3. * f2 + 1.) * b + (f3 - 2. * f2 + f) * m1 + (-2. * f3 + 3. * f2) * c + (f3 - f2) * m2;
    vec2 slope = (6. * f2 - 6. * f) * b + (3. * f2 - 4. * f + 1.) * m1 + (6. * f - 6. * f2) * c + (3. * f2 - 2. * f) * m2;
    if (kind == 4.) {                         // chord: a taut line from here to where this point was
      vec2 end = path[int(5. + floor(hash(seed + 8.) * 11.99))];
      q = mix(root, end, u); slope = end - root;
    }
    travel = length(q - root);                       // how far this part of the thread lies from the body now
    q += nap * min(1., u * 1.6) * presence; slope += nap / keep * 1.6 * step(u, .625);
    if (kind == 6.) {
      float z = s / 16. * DEEP;
      vec2 here = room(q, z);
      slope = (room(q + slope * .06, z + DEEP / 16. * .06) - here) / .06;
      q = here;
    }
    vec2 tangent = length(slope) > .0005 ? normalize(slope) : vec2(0., 1.);
    float grown = min(1., presence * 1.6);
    if (kind == 0.) radius = max(.34, scale * (.05 + .055 * hash(seed + 7.))) * grown * (1. - .55 * u);
    else if (kind == 1.) {                    // the nib is held at one angle throughout
      float nib = abs(dot(tangent, vec2(.766, .643)));
      float swept = .34 + .66 * smoothstep(2.5, 20., gone + length(nap));
      radius = scale * (.22 + 1.05 * nib * nib) * swept * grown * sin(3.14159 * (.04 + .92 * pow(u, .62)));
    } else if (kind == 6.) radius = max(.4, scale * (.07 + .07 * hash(seed + 7.))) * grown * (1. - .45 * u) * (1. + 1.3 * (1. - smoothstep(0., .14, u)));
    else if (kind == 3.) radius = max(.4, scale * (.135 + .1 * hash(seed + 7.))) * grown * (1. - .55 * u);   // a fuller thread than the study, to hold its own on paper
    else if (kind == 4.) radius = max(.45, scale * .11) * grown * (1. - .35 * u);
    else radius = max(.36, scale * .07) * grown;
    side = (gl_VertexID % 2 == 0 ? -1. : 1.) * (radius + 1.);
    vec2 screen = origin + q * scale + vec2(-tangent.y, tangent.x) * side;
    age = u; fibre = normalize(vec3(tangent, mix(.55, .05, u) + face.x * .25));
    gl_Position = vec4(screen.x / view.x * 2. - 1., 1. - screen.y / view.y * 2., 0., 1.);
  }`;
  const paintSource = `#version 300 es
  precision highp float;
  uniform float dpr, time, kind, paper, quiet, fade;
  uniform vec3 deep, body, gleam, glint, ramp[5];
  in vec2 spot; in float side, radius, age, layer, weave, travel; in vec3 fibre, face; out vec4 colour;
  float band(vec3 t, vec3 h, float power) { float c = dot(t, h); return pow(max(0., 1. - c * c), power); }
  vec3 along(float x) {
    x = clamp(x, 0., 1.) * 4.; int i = int(min(floor(x), 3.));
    return mix(ramp[i], ramp[i + 1], x - float(i));
  }
  void main() {
    float cover = clamp(.5 - ((kind == 2. ? length(spot) : abs(side)) - radius) * dpr, 0., 1.);
    if (cover <= 0.) discard;
    vec3 sun = normalize(vec3(-.55 + .4 * sin(time * .19), -.62, .56)), half_ = normalize(sun + vec3(0., 0., 1.));
    vec3 n = normalize(face), t = normalize(fibre);
    float lambert = clamp(dot(n, sun) * .62 + .42, 0., 1.);
    float shade = layer < .5 ? .5 : layer < 1.5 ? .76 : 1.;
    float diffuse = sqrt(max(0., 1. - pow(dot(t, sun), 2.)));
    vec3 c; float a;
    if (kind == 0.) {                                   // veil
      c = mix(deep, body, clamp(.55 + diffuse * lambert * (.55 + .8 * weave), 0., 1.));
      c += gleam * band(t, half_, 60.) * .55 * lambert;
      a = cover * (paper > .5 ? .55 : .52) * (.5 + .5 * shade) * (1. - smoothstep(.45, 1., age));
    } else if (kind == 1.) {                            // script
      c = weave < .2 ? glint : weave < .3 ? gleam : body;
      c = mix(deep, c, clamp(.35 + lambert * .8, 0., 1.));
      a = cover * (layer < .5 ? .62 : .94) * (1. - smoothstep(.7, 1., age));
    } else if (kind == 2.) {                            // measure
      c = mix(body, gleam, clamp(lambert * (1. - age * 1.5) + (weave - .5) * .4, 0., 1.));
      a = cover * (1. - .72 * age) * (layer < .5 ? .6 : 1.);
    } else if (kind == 3.) {                            // chroma
      c = along(max(min(age * 1.08, travel / 15.), quiet * travel / 9.) + (weave - .5) * .12);
      c *= (.72 + .34 * lambert) * (.9 + .16 * smoothstep(-1., 1., side / max(radius, .001)));
      a = cover * (layer < .5 ? .55 : .93) * (1. - smoothstep(.75, 1., age));
      a *= 1. - quiet * smoothstep(.6, 7.5, travel);    // away from the body a thread gives way to the ground
    } else if (kind == 6.) {                            // depth
      c = along(age * 1.04);
      float now = 1. - smoothstep(.04, .16, age);
      c = mix(c * (.78 + .3 * lambert + .18 * (weave - .5)), gleam, now * .75);
      a = cover * (layer < .5 ? .7 : .96) * mix(.86 * (1. - .7 * age), 1., now);
    } else {                                            // chord
      c = along(min(age * 1.2, travel / 13.) + (weave - .5) * .14);   // ivory on the body, deepening away from it
      a = cover * (layer < .5 ? .65 : .94) * (1. - .3 * age);
    }
    a *= fade;
    colour = vec4(min(c, vec3(1.)) * a, a);
  }`;

  // Contour: no strands at all, only the outline of the body at each of the last moments, drawn over one another.
  const screenSource = `#version 300 es
  void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
  const contourSource = `#version 300 es
  precision highp float;
  uniform sampler2D atlas;
  uniform vec2 cell, sheet, origin;
  uniform vec4 reach;
  uniform float columns, spread, res, scale, dpr, arrive, height, then[21];
  uniform vec3 ground, ramp[5];
  out vec4 colour;
  float frame(vec2 c, float n) {
    vec2 at = vec2(mod(n, columns), floor(n / columns)) * cell;
    return (textureLod(atlas, (at * res + clamp(c * res, vec2(.5), cell * res - .5)) / sheet, 0.).r * 255. - 128.) / spread;
  }
  float form(vec2 c, float f) {
    float a = floor(f);
    return mix(frame(c, a), frame(c, min(a + 1., ${frames - 1}.)), f - a) - length(max(vec2(0.), max(-c, c - cell)));
  }
  vec3 along(float x) {
    x = clamp(x, 0., 1.) * 4.; int i = int(min(floor(x), 3.));
    return mix(ramp[i], ramp[i + 1], x - float(i));
  }
  float rule(float d, float wide) { return clamp(wide * .5 + .5 - abs(d) * scale * dpr, 0., 1.); }
  void main() {
    vec2 screen = vec2(gl_FragCoord.x / dpr, height - gl_FragCoord.y / dpr), at = (screen - origin) / scale;
    vec3 c = ground;
    if (all(greaterThan(at, reach.xy)) && all(lessThan(at, reach.zw))) {
      for (int k = 20; k >= 1; k--) {
        float past = float(k) / 20., d = form(at, then[k]);
        c = mix(c, along(past), rule(d, 1.15 * dpr) * (1. - .7 * past) * clamp(arrive * 1.6 - past * .6, 0., 1.));
        if (abs(d) > 9.) k--;
      }
      float d = form(at, then[0]);
      for (int i = 1; i <= 5; i++) c = mix(c, along(float(i) * .08), rule(d - float(i) * 1.35, .9 * dpr) * .62 * arrive);
      c = mix(c, along(0.), rule(d, 1.7 * dpr) * arrive);
    }
    colour = vec4(c, 1.);
  }`;

  const build = (vertex, fragment, keep) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    if (keep) gl.transformFeedbackVaryings(program, keep, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(program));
    const cache = {};
    return { program, at: n => n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(program, n)) };
  };
  const scan = build(scanSource, blank, ['sA', 'sB', 'p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']), strands = build(drawSource, paintSource), lines = null;

  const texture = (unit, format, pixelsIn) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format === gl.R8 ? gl.RED : gl.RGB, gl.UNSIGNED_BYTE, pixelsIn);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  };
  texture(1, gl.RGB8, moving);
  texture(0, gl.R8, image);
  gl.useProgram(scan.program);
  gl.uniform1i(scan.at('motion'), 1);
  gl.uniform2f(scan.at('cell'), data.width, data.height); gl.uniform2f(scan.at('sheet'), image.naturalWidth, image.naturalHeight);
  gl.uniform1f(scan.at('columns'), data.columns); gl.uniform1f(scan.at('spread'), data.spread); gl.uniform1f(scan.at('res'), data.res);

  const STRIDE = 160, MOST = 60000, buffer = gl.createBuffer(), layout = gl.createVertexArray(), empty = gl.createVertexArray(), feedback = gl.createTransformFeedback();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, MOST * STRIDE, gl.DYNAMIC_COPY);
  gl.bindVertexArray(layout);
  for (let i = 0; i < 10; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE, i * 16); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const COLOURS = {
    oxblood: { ground: '#000000', ink: '#f1e9dc', grey: '#8f877d', faint: '#6d665e', deep: '#2a040a', body: '#a5141f', gleam: '#ffd2bd', glint: '#f0442c',
      ramp: '#ffe4d6 #ff6a45 #c4182b #6e0b2c #2a0a3c' },
    marble: { ground: '#000000', ink: '#f1eee6', grey: '#8d8a83', faint: '#6c6963', deep: '#2c2823', body: '#b8b0a0', gleam: '#ffffff', glint: '#e8d3a6',
      ramp: '#ffffff #d9d2c2 #9c968a #5d584f #2b2925' },
    gold: { ground: '#000000', ink: '#f3ead6', grey: '#948b78', faint: '#716a5a', deep: '#241604', body: '#a57822', gleam: '#fff2c4', glint: '#e8a93a',
      ramp: '#fff6d4 #f2bb45 #b36a1c #6c2b12 #2b0f14' },
    ink: { ground: '#ebe6dc', ink: '#14110f', grey: '#655e55', faint: '#857d72', deep: '#060505', body: '#221d1a', gleam: '#5a4f47', glint: '#b3261b',
      ramp: '#0b0908 #7d1418 #d0402c #e08a63 #d3bfa8' },
    spectrum: { ground: '#000000', ink: '#f1e9dc', grey: '#8f877d', faint: '#6d665e', deep: '#1a0a2a', body: '#c4196b', gleam: '#fff3dc', glint: '#12a99a',
      ramp: '#fff3dc #f6b21b #e8423a #a5188c #2442c8' },
  };
  COLOURS.signal = { ground: '#cf2f1f', ink: '#fff6ea', grey: '#ffd9cf', faint: '#f7bdb0', deep: '#4c0906', body: '#f6d0c0', gleam: '#fffaf2', glint: '#ffffff',
    ramp: '#fff6ea #f4b3a2 #8f140c #4c0906 #190202' };
  const KINDS = ['veil', 'script', 'measure', 'chroma', 'chord', 'contour', 'depth'];
  // Each opens in the colour it was drawn for.
  const BEST = { veil: 'marble', script: 'ink', measure: 'marble', chroma: 'spectrum', chord: 'gold', contour: 'oxblood', depth: 'oxblood' };
  const kind = 'chroma', memory = 2.5;
  let reach = memory;                       // how far back the threads remember; 0 is one still figure
  let palette = 'signal', width = 0, height = 0, dpr = 1, scale = 1, originX = 0, originY = 0;
  const setWorld = w => {
    COLOURS.world = { ...COLOURS.signal, ...w }; palette = 'world';
    const ramp = w.ramp.split(' ').flatMap(rgb);
    gl.useProgram(strands.program);
    for (const key of ['deep', 'body', 'gleam', 'glint']) gl.uniform3fv(strands.at(key), rgb(COLOURS.world[key]));
    gl.uniform3fv(strands.at('ramp[0]'), ramp); gl.uniform1f(strands.at('paper'), 1);
    gl.uniform1f(strands.at('quiet'), w.quiet ?? 0);
  };

  const sizes = () => {
    const [plain, layers] = { veil: [1.35, 3], script: [2.6, 2], measure: [2.3, 2], chroma: [1.6, 3], chord: [1.6, 3], depth: [1.75, 2] }[kind];
    const step = plain * (Math.min(innerWidth, innerHeight) < 500 ? 1.14 : 1) / (window.raffiaFine || 1), across = Math.ceil(140 / step), cells = across * Math.ceil(160 / step);
    return { step, across, cells, count: cells * layers };
  };
  const render = (t, arrive) => {
    const index = KINDS.indexOf(kind);
    if (kind === 'contour') {
      const then = Float32Array.from({ length: 21 }, (_, i) => frameAt(t - i * memory / 20));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(lines.program); gl.bindVertexArray(empty);
      gl.uniform1fv(lines.at('then[0]'), then); gl.uniform2f(lines.at('origin'), originX, originY);
      gl.uniform4f(lines.at('reach'), low - 9, top - 9, high + 9, bottom + 9);
      for (const [name, value] of [['scale', scale], ['dpr', dpr], ['arrive', arrive], ['height', canvas.height / dpr]]) gl.uniform1f(lines.at(name), value);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return 0;
    }
    const then = Float32Array.from({ length: SAMPLES + 1 }, (_, i) => frameAt(t - i * Math.min(memory, reach) / SAMPLES));
    const f = then[0], a = Math.floor(f), b = Math.min(frames - 1, a + 1);
    const middle = [0, 1].map(i => middles[a][i] + (middles[b][i] - middles[a][i]) * (f - a));
    const { step, across, cells, count } = sizes();
    gl.useProgram(scan.program);
    gl.uniform2f(scan.at('middle'), ...middle); gl.uniform1fv(scan.at('then[0]'), then);
    for (const [name, value] of [['across_', across], ['cells', cells], ['step_', step], ['arrive', arrive]]) gl.uniform1f(scan.at(name), value);
    gl.bindVertexArray(empty);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffer);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, count); gl.endTransformFeedback();
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...rgb(COLOURS[palette].ground), 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (which === 'long') originX = width * (width > height * 1.15 ? .47 : .5) - (data.camera[a] + (data.camera[b] - data.camera[a]) * (f - a)) * scale;
    gl.useProgram(strands.program);
    gl.uniform2f(strands.at('view'), width, height); gl.uniform2f(strands.at('origin'), originX, originY); gl.uniform2f(strands.at('middle'), ...middle);
    for (const [name, value] of [['scale', scale], ['time', t], ['across_', across], ['cells', cells], ['dpr', dpr], ['kind', index]]) gl.uniform1f(strands.at(name), value);
    // On black, the finest lines add to one another and become light.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, (kind === 'veil' || kind === 'chord') && COLOURS[palette].ground === '#000000' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(layout);
    if (kind === 'measure') gl.drawArraysInstanced(gl.TRIANGLES, 0, 102, count);
    else {                                            // every tail first, then every body on top: the dancer reads first
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 14, 36, count);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 16, count);
    }
    gl.bindVertexArray(null);
    return count;
  };
  return {
    setWorld,
    size(w, h, ratio) { width = w; height = h; dpr = ratio; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); },
    render(moment, camera, presence = 1, back = memory) {
      reach = back;
      ({ scale, originX, originY } = camera);
      gl.useProgram(strands.program); gl.uniform1f(strands.at('fade'), presence);
      render(moment, 1);
    },
  };
};
