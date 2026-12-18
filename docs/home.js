// Behind the whole figure, dots that surface only where the dancer passes ('wake'; home-dots.html compares the others).
// The homepage. A figure too near to be seen whole, then the whole figure: one cut between them, no movement.
// The page opens on the huge figure. A tap cuts to it again, then to the other world. (?sound=on brings back the low note.)
// The whole figure arrives in the very pose that was huge, and dances on from there.
(async () => {
  const hue = window.hue || (text => text);      // home.html can trade the red for another colour
  const TONE = window.TONE;                      // a softer family of reds, defined in home.html
  const RED = TONE?.red ?? hue('#cf2f1f'), WHITE = TONE?.light ?? '#ffffff', BLACK = TONE?.dark ?? '#000000';
  // The four places: by day red and white; by night black and red. No screen's huge figure uses more than two colours.
  const WORLDS = {
    red: { ground: RED, ink: WHITE },
    paper: { ground: WHITE, ink: RED, ramp: hue('#b81c0c #cf2f1f #e2766a #efb1a6 #f7d8cf'), quiet: .93 },
    night: { ground: BLACK, ink: WHITE, ramp: hue('#ffffff #f4b3a2 #cf2f1f #8f140c #4c0906'), quiet: .4 },
  };
  const TRAIL = TONE?.trail ?? hue('#ffffff #f4b3a2 #8f140c #4c0906 #000000');
  if (TONE) {
    WORLDS.paper.ramp = TONE.paper; WORLDS.night.ramp = TONE.night;
    // blush turns the day round: the poster is pale with a red figure, and the threads are light on red
    if (TONE.pale) { Object.assign(WORLDS.red, { ground: WHITE, ink: RED }); Object.assign(WORLDS.paper, { ground: RED, ink: WHITE }); }
  }
  // Trials of blue and green beside the red, each in one place only: ?jewel=echoes, dots or threads.
  const JEWEL = new URLSearchParams(location.search).get('jewel');
  // ?jewel=pair is the two chosen trials together; ?jewel=refined is the same idea with less in it.
  const REFINED = JEWEL === 'refined';
  if (JEWEL === 'threads' || JEWEL === 'pair') {                       // red leads; only the oldest of each thread turns green, then blue
    WORLDS.paper.ramp = '#b81c0c #cf2f1f #0f6b4f #1f3fbf #1f3fbf';
    WORLDS.night.ramp = '#ffffff #cf2f1f #1d8a66 #3a5ae0 #3a5ae0';
  }
  if (REFINED) {
    Object.assign(WORLDS.paper, { ramp: '#cf2f1f #cf2f1f #0f6b4f #0f6b4f #1f3fbf', quiet: .66 });
    WORLDS.night.ramp = '#ffffff #cf2f1f #1d8a66 #1d8a66 #3a5ae0';
  }
  // ?jewel=pure: one white figure, one black shadow, on the balanced red (defined in home.html).
  const PURE = JEWEL === 'pure', paint = window.paint || (colour => colour);
  const set = (el, w, key) => el.style.setProperty(`--${key}`, paint(key === 'ink' && window.lettering ? window.lettering(w.ground, w.ink) : w[key]));
  const inGL = colours => window.wide ? colours.replaceAll('#de3220', '#db2614') : colours;   // the same deep red, in the wide screen's own numbers
  if (PURE) {
    Object.assign(WORLDS.paper, { ramp: `${RED} ${RED} ${RED} #000000 #000000`, quiet: .66 });
    WORLDS.night.ramp = `#ffffff ${RED} ${RED} ${RED} ${RED}`;
  }
  // ?guest=pink, sky or tan: true red, white and black, with one more colour standing between white and black.
  // Each is [on red and black, on white].
  const GUEST = { pink: ['#f6a8bc', '#e0607f'], sky: ['#9fcdee', '#3c89c4'], tan: ['#dca56c', '#a96d3a'] }[window.choice?.('guest') ?? new URLSearchParams(location.search).get('guest')];
  if (GUEST) {
    Object.assign(WORLDS.paper, { ramp: `${RED} ${RED} ${GUEST[1]} ${GUEST[1]} #000000`, quiet: .66 });
    WORLDS.night.ramp = `${RED} ${RED} ${GUEST[0]} ${GUEST[0]} #ffffff`;
  }
  // ?raffia=clean takes the dots off the threads; ?raffia=cool does that and draws them in black, pink and sky.
  const RAFFIA = window.choice?.('raffia') ?? new URLSearchParams(location.search).get('raffia');
  // ?raffia=pink follows the poster's rule in the threads: the body now, then pink for just before, then further back.
  if (RAFFIA === 'pink') {
    Object.assign(WORLDS.paper, { ramp: `${RED} ${RED} #f0689a #f0689a #000000`, quiet: .46 });
    WORLDS.night.ramp = `${RED} ${RED} #f6a8bc #f6a8bc #ffffff`;
  }
  if (RAFFIA === 'cool') {
    Object.assign(WORLDS.paper, { ink: BLACK, ramp: '#000000 #e8577f #e8577f #3c89c4 #3c89c4', quiet: .55 });
    WORLDS.night.ramp = '#ffffff #ffffff #f6a8bc #9fcdee #9fcdee';
  }
  // ?mix=green | blue | five: the same white figure and pink echo, with the oldest echo (the shadow) in deep green, in deep blue,
  // or the whole spectrum of his colours in a line: white, pink, green, blue, black.
  const MIXES = { green: ['#ffffff', '#f4a7bb', '#0f6b4f'], blue: ['#ffffff', '#f4a7bb', '#172c8c'], five: ['#ffffff', '#f4a7bb', '#0f6b4f', '#172c8c', '#000000'] }[new URLSearchParams(location.search).get('mix')];
  const PAST = MIXES ? MIXES : GUEST ? ['#ffffff', GUEST[0], '#000000'] : PURE ? ['#ffffff', '#000000'] : REFINED ? ['#ffffff', '#0b533b', '#172c8c'] : (JEWEL === 'echoes' || JEWEL === 'pair') && ['#ffffff', '#f4b3a2', '#8f140c', '#4c0906', '#0b533b', '#172c8c', '#000000'];   // newest first
  const OPENING = 2.5, HUGE = 1.15, STILL = .3, APART = .5;    // seconds: huge on arriving (long enough to read); huge on a tap; still after the cut; least between two cuts (flashing)
  const query = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dusk = matchMedia('(prefers-color-scheme: dark)');
  let chosen = ['day', 'night'].includes(query.get('mode')) ? query.get('mode') : null;   // otherwise the device decides
  let mode = chosen ?? (dusk.matches ? 'night' : 'day');
  let sound = query.get('sound') === 'on';          // silent unless asked for

  // ---------- the figure
  const image = new Image();
  image.src = 'assets/dancer-held.png?v=4';
  const [data] = await Promise.all([fetch('assets/dancer-held.json?v=4').then(r => r.json()), image.decode()]);
  // let the huge figure reach the screen before the work begins
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const frames = data.segments[0], res = data.res, W = data.width * res, H = data.height * res, GW = W + 2, GH = H + 2, CELLS = GW * GH;
  const flat = document.createElement('canvas');
  flat.width = W; flat.height = H;
  const reader = flat.getContext('2d', { willReadFrequently: true });
  // The dancer's full reach over the recording, measured once. Each frame is read only when the dance gets there.
  const low = 8, high = 85, top = 6, bottom = 124.5;
  const read = [];
  const mapOf = f => read[f] ||= (() => {
    reader.drawImage(image, (f % data.columns) * W, Math.floor(f / data.columns) * H, W, H, 0, 0, W, H);
    const pixels = reader.getImageData(0, 0, W, H).data, out = new Float32Array(CELLS).fill(-8);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[(y + 1) * GW + x + 1] = (pixels[(y * W + x) * 4] - 128) / data.spread;
    return out;
  })();

  // The outline of a moment, as smooth closed loops in figure units.
  const field = new Float32Array(CELLS), next = new Int32Array(CELLS * 2).fill(-1), px = new Float32Array(CELLS * 2), py = new Float32Array(CELLS * 2);
  const starts = new Int32Array(CELLS), ids = [0, 0, 0, 0], values = [0, 0, 0, 0], crossed = [0, 0, 0, 0], traced = new Map();
  function trace(frame) {
    const known = traced.get(frame);
    if (known) return known;
    const a = Math.floor(frame), A = mapOf(a), B = mapOf(Math.min(frames - 1, a + 1)), u = frame - a;
    for (let i = 0; i < CELLS; i++) field[i] = A[i] + (B[i] - A[i]) * u;
    let count = 0;
    for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) {
      const k = y * GW + x, tl = field[k], tr = field[k + 1], br = field[k + GW + 1], bl = field[k + GW];
      const inside = (tl > 0) + (tr > 0) + (br > 0) + (bl > 0);
      if (inside === 0 || inside === 4) continue;
      values[0] = tl; values[1] = tr; values[2] = br; values[3] = bl;
      ids[0] = k * 2; ids[1] = (k + 1) * 2 + 1; ids[2] = (k + GW) * 2; ids[3] = k * 2 + 1;
      let n = 0;
      for (let s = 0; s < 4; s++) if ((values[s] > 0) !== (values[(s + 1) & 3] > 0)) crossed[n++] = s;
      for (let i = 0; i < n; i++) {
        const s = crossed[i], e = ids[s];
        if (s === 0) { px[e] = x + tl / (tl - tr); py[e] = y; }
        else if (s === 1) { px[e] = x + 1; py[e] = y + tr / (tr - br); }
        else if (s === 2) { px[e] = x + bl / (bl - br); py[e] = y + 1; }
        else { px[e] = x; py[e] = y + tl / (tl - bl); }
        if (values[s] <= 0) { next[e] = ids[crossed[(i + 1) % n]]; starts[count++] = e; }
      }
    }
    const loops = [];
    for (let i = 0; i < count; i++) {
      let e = starts[i];
      if (next[e] < 0) continue;
      const walk = [];
      while (next[e] >= 0) { walk.push((px[e] - .5) / res, (py[e] - .5) / res); const after = next[e]; next[e] = -1; e = after; }
      const n = walk.length;
      if (n < 24) continue;
      let loop = Float32Array.from(walk);
      for (let pass = 0; pass < 3; pass++) {
        const from = loop;
        loop = new Float32Array(n);
        for (let j = 0; j < n; j++) loop[j] = (from[(j + n - 2) % n] + 2 * from[j] + from[(j + 2) % n]) / 4;
      }
      loops.push(loop);
    }
    traced.set(frame, loops);
    if (traced.size > 24) traced.delete(traced.keys().next().value);
    return loops;
  }
  const { curve } = huge;

  // ---------- the phrase
  const LAST = frames - 1;
  const REST = 48;            // the pose held still: an arm curved over the head, a knee bent
  const PHRASE = [[2.8, REST, REST], [(LAST - REST) / 24, REST, LAST, true], [1.6, LAST, LAST], [7.5, LAST, 0, true], [1, 0, 0], [REST / 24, 0, REST, true]];
  const LOOP = PHRASE.reduce((s, p) => s + p[0], 0);
  const EDGE = .06, even = x => x < EDGE ? x * x / (2 * EDGE * (1 - EDGE)) : x > 1 - EDGE ? 1 - (1 - x) ** 2 / (2 * EDGE * (1 - EDGE)) : (x - EDGE / 2) / (1 - EDGE);
  // The usual dance: the phrase's own pace and pauses, in an order that never repeats. ?dance=loop: the one phrase going
  // round. ?dance=jazz: freer and busier. The threads read the same score.
  const jazz = query.get('dance') !== 'loop' && window.improvise ? window.improvise(LAST, REST, query.get('dance') !== 'jazz') : null;
  window.danceAt = jazz ? jazz.frameAt : null;
  const frameAt = seconds => {
    if (jazz) return jazz.frameAt(seconds);
    let t = ((seconds % LOOP) + LOOP) % LOOP;
    for (const [long, from, to, real] of PHRASE) {
      if (t <= long) { const x = t / long; return Math.min(LAST, from + (to - from) * (real ? even(x) : x * x * (3 - 2 * x))); }
      t -= long;
    }
    return PHRASE[0][1];
  };

  // the moment of the phrase at which a given frame is danced, so the whole figure can arrive in the huge one's pose
  const momentOf = frame => {
    if (jazz) return jazz.begin(frame);
    if (frame === REST) return 2.75;
    let a = PHRASE[0][0], b = a + PHRASE[1][0];
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (frameAt(m) < frame) a = m; else b = m; }
    return a;
  };

  // ---------- the sound: one low note, struck
  let audio = null;
  // A phone's speaker plays almost nothing of the deep A, so there it also gets the same note higher up.
  function note(ctx, at, small = matchMedia('(pointer: coarse)').matches) {
    const out = ctx.createDynamicsCompressor(), level = ctx.createGain(), dark = ctx.createBiquadFilter(), grit = ctx.createWaveShaper();
    out.connect(ctx.destination);
    level.gain.setValueAtTime(0, at); level.gain.linearRampToValueAtTime(.85, at + .03); level.gain.exponentialRampToValueAtTime(.001, at + 5);
    dark.type = 'lowpass'; dark.Q.value = .4;
    dark.frequency.setValueAtTime(1100, at); dark.frequency.exponentialRampToValueAtTime(190, at + 3);
    grit.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(2.4 * (i / 511.5 - 1)) / Math.tanh(2.4));   // overtones, so a small speaker can speak it
    grit.connect(dark); dark.connect(level); level.connect(out);
    // the blow: a short dull burst, like a hand on a great drum
    const burst = ctx.createBuffer(1, Math.round(ctx.sampleRate * .16), ctx.sampleRate), samples = burst.getChannelData(0);
    let seed = 7;
    for (let i = 0; i < samples.length; i++) { seed = seed * 16807 % 2147483647; samples[i] = (seed / 1073741824 - 1) * (1 - i / samples.length) ** 3; }
    const hit = ctx.createBufferSource(), skin = ctx.createBiquadFilter(), weight = ctx.createGain();
    hit.buffer = burst; skin.type = 'lowpass'; skin.frequency.value = 240; weight.gain.value = 2.2;
    hit.connect(skin); skin.connect(weight); weight.connect(level); hit.start(at);
    // a low A, two voices slightly apart so that it breathes, with its overtones
    for (const [hz, loud, shape] of [[55, .55, 'sine'], [55.45, .38, 'sine'], [110, .24, 'triangle'], [165.3, .11, 'sine'], [220, .05, 'sine']]) {
      const voice = ctx.createOscillator(), gain = ctx.createGain();
      voice.type = shape; gain.gain.value = loud;
      voice.frequency.setValueAtTime(hz * 1.3, at); voice.frequency.exponentialRampToValueAtTime(hz, at + .16);   // the weight of a struck skin
      voice.connect(gain); gain.connect(grit); voice.start(at); voice.stop(at + 5.1);
    }
    if (!small) return;
    const knock = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), force = ctx.createGain();
    knock.buffer = burst; tone.type = 'bandpass'; tone.frequency.value = 620; tone.Q.value = .8; force.gain.value = 1.6;
    knock.connect(tone); tone.connect(force); force.connect(out); knock.start(at);
    for (const [hz, loud, long] of [[220, .34, 2.6], [330, .2, 1.8], [440, .22, 2.2], [660, .07, 1.1]]) {
      const voice = ctx.createOscillator(), gain = ctx.createGain();
      voice.frequency.setValueAtTime(hz * 1.3, at); voice.frequency.exponentialRampToValueAtTime(hz, at + .16);
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(loud, at + .012); gain.gain.exponentialRampToValueAtTime(.001, at + long);
      voice.connect(gain); gain.connect(out); voice.start(at); voice.stop(at + long + .1);
    }
  }
  window.homeNote = note;
  const strikeNote = () => {
    if (!sound) return;
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    note(audio, audio.currentTime + .01);
    setTimeout(() => window.tell?.(`audio ${audio?.state} ${audio?.currentTime.toFixed(2)}`), 500);
  };

  // ---------- the two worlds of the whole figure
  const layer = () => {
    const el = document.createElement('section');
    el.className = 'world';
    el.style.visibility = 'hidden';
    el.append(document.createElement('canvas'), document.getElementById('words').content.cloneNode(true));
    document.body.append(el);
    return { el, canvas: el.querySelector('canvas') };
  };
  const layers = { red: layer(), deep: layer() };
  const flatPen = layers.red.canvas.getContext('2d');
  // The threads take about a second to set up, so that is done when first needed, behind a still huge figure.
  let chroma = null, making = null;
  let ready = false, broken = false;          // broken: this device cannot draw the threads
  const fail = why => { window.tell?.(why); broken = ready = true; };
  const threads = () => making ||= window.makeChroma(layers.deep.canvas).then(made => {
    chroma = made; if (!chroma) return fail('threads unavailable');
    if (window.wide) layers.deep.canvas.getContext('webgl2').drawingBufferColorSpace = 'display-p3';
    dress(); chroma.size(width, height, Math.min(dpr, 1.6)); ready = true; window.tell?.('threads ready');
  }).catch(e => fail('threads failed ' + (e && e.message || e)));
  const painted = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

  const home = () => mode === 'night' ? 'deep' : 'red';
  const worldOf = side => side === 'red' ? WORLDS.red : WORLDS[mode === 'night' ? 'night' : 'paper'];
  const dress = () => {
    for (const side of ['red', 'deep']) for (const key of ['ground', 'ink']) set(layers[side].el, worldOf(side), key);
    const w = worldOf('deep');
    chroma?.setWorld({ ground: w.ground, ramp: inGL(w.ramp), quiet: w.quiet, deep: inGL(w.ramp).split(' ')[3], body: inGL(w.ramp).split(' ')[1], gleam: inGL(w.ink), glint: inGL(w.ink) });
    for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    for (const b of document.querySelectorAll('[data-sound]')) b.setAttribute('aria-pressed', String(sound));
    for (const b of document.querySelectorAll('[data-field]')) b.setAttribute('aria-pressed', String(b.dataset.field === grain));
  };

  let width = 0, height = 0, dpr = 1, scale = 1, originX = 0, originY = 0, open = false;
  const menu = document.getElementById('menu');
  const resize = () => {
    width = innerWidth; height = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    const wide = width > height * 1.15, above = wide ? height * .1 : 74, below = wide ? height * .1 : 126;
    scale = Math.min((height - above - below) / (bottom - top + 8), width * (wide ? .6 : .92) / (high - low + 6));
    originX = width * .5 - (low + high) / 2 * scale;
    originY = above + (height - above - below) / 2 - (top + bottom) / 2 * scale;
    layers.red.canvas.width = Math.round(width * dpr); layers.red.canvas.height = Math.round(height * dpr);
    chroma?.size(width, height, Math.min(dpr, 1.6));
    dots.size(width, height, dpr);
    sow();
  };

  // ---------- the field: fine dots that hold perfectly still until the dancer passes through them.
  // Nothing is random: a dot moves only because the body's edge reaches it, is pushed out of the way, and comes to rest.
  const FIELDS = { grid: { gap: 13, jitter: 0, size: 1.05 }, grain: { gap: 8, jitter: .85, size: .7 }, wake: { gap: 11, jitter: 0, size: 1.05, hidden: true } };
  const PUSH = 4, SPRING = 5, DAMP = .55, REACH = 6;
  let grain = FIELDS[query.get('field')] ? query.get('field') : 'wake';
  let count = 0, home_x, home_y, ox, oy, vx, vy, was, fresh = true;
  const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // the words keep a clear margin: no dot sits in them
  let keepClear = [];
  const margins = () => {
    keepClear = [...layers.red.el.querySelectorAll('h1, .next a, .next p, .choose button'), ...(open ? menu.querySelectorAll('a') : [])]
      .map(e => e.getBoundingClientRect()).map(r => ({ left: r.left - 8, right: r.right + 20, top: r.top - 4, bottom: r.bottom + 4 }));
  };
  const sow = () => {
    margins();
    const { gap, jitter } = FIELDS[grain], cols = Math.ceil(width / gap) + 1, rows = Math.ceil(height / gap) + 1;
    count = cols * rows;
    [home_x, home_y, ox, oy, vx, vy, was] = Array.from({ length: 7 }, () => new Float32Array(count));
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      home_x[i] = (width - (cols - 1) * gap) / 2 + c * gap + (hash(i) - .5) * gap * jitter;
      home_y[i] = (height - (rows - 1) * gap) / 2 + r * gap + (hash(i + .5) - .5) * gap * jitter;
    }
    fresh = true;
  };
  // how far inside the body a point is, at a moment (negative outside), in the figure's own units
  let A = null, B = null, mix = 0;
  const at = frame => { const a = Math.floor(frame); A = mapOf(a); B = mapOf(Math.min(frames - 1, a + 1)); mix = frame - a; };
  const depth = (u, v) => {
    const gx = u * res + .5, gy = v * res + .5;
    if (gx < 0 || gy < 0 || gx >= GW - 1 || gy >= GH - 1) return -8;
    const x = gx | 0, y = gy | 0, fx = gx - x, fy = gy - y, k = y * GW + x, m = k + GW;
    const tl = A[k] + (B[k] - A[k]) * mix, tr = A[k + 1] + (B[k + 1] - A[k + 1]) * mix, bl = A[m] + (B[m] - A[m]) * mix, br = A[m + 1] + (B[m + 1] - A[m + 1]) * mix;
    return (tl + (tr - tl) * fx) * (1 - fy) + (bl + (br - bl) * fx) * fy;
  };
  const stir = (frame, dt) => {
    at(frame);
    const limit = FIELDS[grain].gap * 2.4;
    for (let i = 0; i < count; i++) {
      const u = (home_x[i] - originX) / scale, v = (home_y[i] - originY) / scale, d = depth(u, v);
      const rise = d - was[i];
      was[i] = d;
      if (fresh) { ox[i] = oy[i] = vx[i] = vy[i] = 0; continue; }
      if (rise > 0 && d > -REACH) {
        const gx = depth(u + 1, v) - depth(u - 1, v), gy = depth(u, v + 1) - depth(u, v - 1), n = Math.hypot(gx, gy);
        if (n > 1e-3) { const push = Math.min(rise, 4) * PUSH * scale; vx[i] -= gx / n * push; vy[i] -= gy / n * push; }
      }
      vx[i] -= (SPRING * SPRING * ox[i] + 2 * DAMP * SPRING * vx[i]) * dt; vy[i] -= (SPRING * SPRING * oy[i] + 2 * DAMP * SPRING * vy[i]) * dt;
      ox[i] += vx[i] * dt; oy[i] += vy[i] * dt;
      const far = Math.hypot(ox[i], oy[i]);
      if (far > limit) { ox[i] *= limit / far; oy[i] *= limit / far; }
    }
    fresh = false;
  };
  // Still dots are quiet; disturbed ones come forward, so the wake can be seen. `clear` keeps them off the threads.
  // The graphics chip draws the whole field at once.
  const sheet = () => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
    if (window.wide) gl.drawingBufferColorSpace = 'display-p3';
    if (!gl) return { canvas, size() {}, draw() {} };
    const shader = (type, source) => { const o = gl.createShader(type); gl.shaderSource(o, source); gl.compileShader(o); return o; };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `#version 300 es
      in vec4 dot_; uniform vec2 view; uniform float dpr; out float radius, strength, side;
      void main() {
        radius = dot_.z * dpr; strength = dot_.w; side = ceil(radius * 2. + 2.);
        gl_PointSize = side; gl_Position = vec4(dot_.x / view.x * 2. - 1., 1. - dot_.y / view.y * 2., 0., 1.);
      }`));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      uniform vec3 colour; in float radius, strength, side; out vec4 pixel;
      void main() { float a = strength * clamp(radius - length(gl_PointCoord - .5) * side + .5, 0., 1.); pixel = vec4(colour * a, a); }`));
    gl.linkProgram(program); gl.useProgram(program);
    const buffer = gl.createBuffer(), where = gl.getAttribLocation(program, 'dot_');
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(where); gl.vertexAttribPointer(where, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const view = gl.getUniformLocation(program, 'view'), ratio = gl.getUniformLocation(program, 'dpr'), tint = gl.getUniformLocation(program, 'colour');
    return {
      canvas,
      size(w, h, r) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(view, w, h); gl.uniform1f(ratio, r); },
      draw(data, n, colour, more) {
        gl.uniform3f(tint, ...[1, 3, 5].map(i => parseInt(inGL(colour).slice(i, i + 2), 16) / 255));
        if (!more) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 4), gl.STREAM_DRAW);
        gl.drawArrays(gl.POINTS, 0, n);
      },
    };
  };
  // ---------- the size of the threads. ?size=full: the figure the height of the screen. ?size=grand: larger than the screen,
  // hands and feet leaving it. Otherwise the same size as on the poster. The eye follows the body, slowly.
  const SIZE = ['full', 'grand'].includes(query.get('size')) ? query.get('size') : null;
  const middleOf = f => {
    let x = 0, y = 0, sum = 0;
    for (let k = -8; k <= 8; k++) {
      const w = Math.exp(-k * k / 26), c = data.centres[Math.max(0, Math.min(frames - 1, Math.round(f) + k))];
      x += c[0] * w; y += c[1] * w; sum += w;
    }
    return [x / sum, y / sum];
  };
  // on a narrow screen the large threads dissolve before they reach the words, top and bottom
  const clearing = () => {
    const fade = SIZE && innerWidth <= innerHeight * 1.15 ? 'linear-gradient(transparent 5%, #000 15%, #000 72%, transparent 83%)' : '';
    layers.deep.canvas.style.maskImage = layers.deep.canvas.style.webkitMaskImage = fade;
  };
  clearing(); addEventListener('resize', clearing);
  let eye = null;
  const camera = (f, dt) => {
    if (!SIZE) return { scale, originX, originY };
    const grand = SIZE === 'grand';
    const s = grand ? Math.min(height / 62, width / 40) : Math.min(height / 86, width / 60);   // standing, the body is about 75 units tall
    const [x, y] = middleOf(f), aim = [x, grand ? y : (top + bottom) / 2];
    if (!eye || fresh) eye = aim.slice();
    const k = 1 - Math.exp(-dt * 1.8);
    eye = eye.map((v, i) => v + (aim[i] - v) * k);
    window.raffiaFine = Math.pow(Math.max(1, s / scale), .4);              // larger, not coarser
    return { scale: s, originX: width / 2 - eye[0] * s, originY: height / 2 - eye[1] * s };
  };
  let points = new Float32Array(0);
  const settling = () => side === 'red' ? ['#06432f', '#13237a'] : mode === 'night' ? ['#2fa57c', '#5874ee'] : ['#0f6b4f', '#1f3fbf'];
  const scatter = (onto, colour, clear) => {
    if (JEWEL !== 'dots') return strew(onto, colour, clear);
    const [green, blue] = settling();
    strew(onto, colour, clear, .55, 2); strew(onto, green, clear, .26, .55, true); strew(onto, blue, clear, 0, .26, true);
  };
  const strew = (onto, colour, clear, from = 0, to = 2, more) => {
    // red on black needs more weight than white or red on a light ground
    const onBlack = side === 'deep' && mode === 'night', size = FIELDS[grain].size + (onBlack ? .3 : 0), calm = FIELDS[grain].hidden ? 0 : onBlack ? .72 : .46;
    if (points.length < count * 4) points = new Float32Array(count * 4);
    let n = 0;
    for (let i = 0; i < count; i++) {
      const x = home_x[i] + ox[i], y = home_y[i] + oy[i];
      let hidden = false;
      for (const r of keepClear) if (x > r.left && x < r.right && y > r.top && y < r.bottom) { hidden = true; break; }
      if (hidden || (clear && depth((x - originX) / scale, (y - originY) / scale) > -2)) continue;
      const moved = Math.min(1, (Math.abs(ox[i]) + Math.abs(oy[i])) / 16);
      if (moved < from || (moved >= to)) continue;
      const j = n++ * 4;
      points[j] = x; points[j + 1] = y; points[j + 2] = size + moved * .7; // in Wake a dot is not there until the body reaches it, and fades as it comes home
      points[j + 3] = calm + (.98 - calm) * Math.min(1, moved * (calm ? 8 : 2.6));
    }
    onto.draw(points, n, colour, more);
  };
  // white dots on red; red dots on white and on black
  const dotColour = () => side === 'red' ? WORLDS.red.ink : WORLDS[mode === 'night' ? 'night' : 'paper'].ground === RED ? WHITE : RED;
  const dots = sheet();
  layers.red.canvas.before(dots.canvas);
  let lying = 'red';
  const lay = where => { if (where !== lying) { lying = where; where === 'red' ? layers.red.canvas.before(dots.canvas) : layers.deep.canvas.after(dots.canvas); } };

  const ramps = TRAIL.split(' ').map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)));
  const along = x => { const a = Math.max(0, Math.min(1, x)) * 4, i = Math.min(3, Math.floor(a)); return `rgb(${ramps[i].map((v, c) => v + (ramps[i + 1][c] - v) * (a - i)).join(',')})`; };
  const MEMORY = 2.5, ECHO = query.get('echo') !== 'off';
  const drawPoster = (t, back, solid) => {
    flatPen.setTransform(1, 0, 0, 1, 0, 0);
    flatPen.clearRect(0, 0, layers.red.canvas.width, layers.red.canvas.height);   // the red is the page behind the dots
    flatPen.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * originX, dpr * originY);
    let last = null, path = null;
    const most = MIXES ? MIXES.length - 1 : PURE ? 1 : REFINED || GUEST ? 2 : 6, span = PURE ? Math.min(back, .45) : REFINED || GUEST ? Math.min(back, 1) : back;
    for (let k = ECHO && !solid && back > .01 ? most : 0; k >= 0; k--) {
      const f = frameAt(t - k / most * span);
      if (f !== last) { path = new Path2D(curve(trace(f))); last = f; }
      flatPen.fillStyle = solid || (PAST ? PAST[k] : along(k / most)); flatPen.fill(path, 'evenodd');
    }
  };

  // ---------- cutting
  // `near` is the huge figure on screen, if any. `since` is the moment of arrival: memory grows from there,
  // so the whole figure lands as one clean shape and its trail unfurls as it moves.
  let side = home(), near = null, clock = momentOf(huge.frameOf('front')), since = clock, still = STILL, paused = reduced;
  let last = null, lastCut = performance.now(), turn = 0;
  const show = which => {
    for (const [name, l] of Object.entries({ red: layers.red, deep: layers.deep, near: { el: huge.el } })) {
      const on = name === which; l.el.style.visibility = on ? 'visible' : 'hidden'; l.el.inert = !on;
    }
  };
  const ground = () => { const g = worldOf(side).ground; document.documentElement.style.background = document.body.style.background = paint(g); document.querySelector('meta[name="theme-color"]').content = g; };
  const arrive = () => { window.tell?.('arrived ' + side); near = null; fresh = true; still = STILL; lastCut = performance.now(); ground(); };
  const cut = () => {
    if (performance.now() - lastCut < APART * 1000) return;
    if (near) { if (near.needs !== 'deep' || ready) arrive(); return; }   // a second tap does not wait
    strikeNote();
    side = side === 'red' ? 'deep' : 'red';
    window.tell?.('tap, going to ' + side);
    // the two huge poses take turns
    const pose = turn++ % 2 ? 'front' : 'rest';
    clock = since = momentOf(huge.frameOf(pose));
    if (reduced) return arrive();
    huge.show(pose, worldOf(side).ground, worldOf(side).ink);
    near = { until: performance.now() + HUGE * 1000, needs: side }; lastCut = performance.now();
    if (side === 'deep' && !ready) painted().then(threads);      // only once the huge figure is on the screen
  };

  const frame = now => {
    requestAnimationFrame(frame);
    const dt = last === null ? 0 : Math.min(.05, (now - last) / 1000);
    last = now;
    if (near) {
      if (near.needs === 'deep' && !ready && now > near.until + 3000) fail('threads too slow');
      if (now >= near.until && (near.needs !== 'deep' || ready)) arrive(); else return show('near');
    } else if (still > 0) still -= dt;
    else if (!paused) clock += dt;
    const back = Math.min(MEMORY, clock - since);
    stir(frameAt(clock), dt);
    const stand = side === 'deep' && broken, on = stand ? 'red' : side, w = worldOf(side);
    for (const key of ['ground', 'ink']) set(layers.red.el, stand ? w : WORLDS.red, key);
    if (stand) { lay('red'); at(frameAt(clock)); scatter(dots, dotColour(), false); drawPoster(clock, back, w.ink); return show(on); }
    lay(side);
    if (side === 'red') { at(frameAt(clock)); scatter(dots, dotColour(), false); drawPoster(clock, back); }
    else { try { chroma?.render(clock, camera(frameAt(clock), dt), 1, back); } catch (e) { fail('threads drawing ' + e.message); } at(frameAt(clock)); scatter(dots, dotColour(), true); }
    if (open && before) cross(back);
    dots.canvas.style.visibility = REFINED || ((RAFFIA === 'clean' || RAFFIA === 'cool' || RAFFIA === 'pink') && side === 'deep') ? 'hidden' : '';
    show(side);
  };

  const keep = () => history.replaceState(null, '', '?' + new URLSearchParams({ ...(chosen && { mode: chosen }), ...(sound && { sound: 'on' }), ...(grain !== 'wake' && { field: grain }), ...(!ECHO && { echo: 'off' }), ...(query.get('colour') && { colour: query.get('colour') }), ...(JEWEL && { jewel: JEWEL }), ...(query.get('guest') && { guest: query.get('guest') }), ...(query.get('raffia') && { raffia: query.get('raffia') }), ...(query.get('text') && { text: query.get('text') }), ...(TONE && { tone: query.get('tone') }) }));
  const turnTo = () => { side = home(); near = null; fresh = true; dress(); ground(); if (side === 'deep') threads(); };
  dusk.addEventListener?.('change', () => { if (!chosen) { document.body.classList.remove('open'); mode = dusk.matches ? 'night' : 'day'; turnTo(); } });
  // ---------- the index, unfolding from the name. A mouse need only rest on the name; a finger taps it.
  // On a narrow screen the index stands on the red, with the figure as large as ever: where a word crosses the body it
  // takes another colour. ?menu=alone: the words by themselves. The list arrives in one cut; ?arrive=slide tries it sliding in. ?mark=dot: a dot by the name.
  document.body.classList.toggle('still', query.get('arrive') !== 'slide');
  const ALONE = query.get('menu') === 'alone';
  let before = null;
  // two copies of the words, each seen only inside one shape: black on the pink moment, red on the white body
  const knocks = [BLACK, RED].map(colour => {
    const sheet = document.createElement('div'), words = menu.cloneNode(true);
    sheet.className = 'knock'; sheet.inert = true; sheet.setAttribute('aria-hidden', 'true');
    words.removeAttribute('id'); words.style.color = paint(colour);
    sheet.append(words); document.body.append(sheet);
    return sheet;
  });
  const cross = back => {
    [clock - Math.min(back, 1) / 2, clock].forEach((t, i) => {
      knocks[i].style.clipPath = `path(evenodd, "${curve(trace(frameAt(t)), scale, originX, originY)}")`;
    });
  };
  document.body.classList.toggle('dot', query.get('mark') === 'dot');
  let leaving = 0;
  const unfold = yes => {
    clearTimeout(leaving); leaving = 0;
    if (open === yes) return;
    const narrow = width <= height * 1.15;
    if (yes) {
      if (near && (near.needs !== 'deep' || ready)) arrive();
      if (narrow) { before = side; side = 'red'; near = null; fresh = true; ground(); }
      const w = side === 'red' || broken ? WORLDS.red : worldOf(side), ink = lettering(w.ground, w.ink), pale = w.ground === WHITE;
      menu.style.color = paint(ink);
      menu.style.setProperty('--before', paint(pale ? '#f0689a' : '#f6a8bc'));
      menu.style.setProperty('--further', paint(w.ground === RED ? BLACK : RED));
    }
    open = yes;
    if (!yes && before) { side = before; before = null; fresh = true; ground(); }
    document.body.classList.toggle('open', yes);
    document.body.classList.toggle('alone', yes && narrow && ALONE);
    for (const k of knocks) k.style.visibility = yes && narrow && !ALONE ? 'visible' : 'hidden';
    margins();
    for (const a of document.querySelectorAll('h1 a')) a.setAttribute('aria-expanded', String(yes));
  };
  let finger = false;
  addEventListener('pointerdown', e => { finger = e.pointerType !== 'mouse'; }, true);
  addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest?.('h1 a')) unfold(true); });
  addEventListener('pointermove', e => {
    if (!open || e.pointerType !== 'mouse') return;
    const box = menu.getBoundingClientRect(), away = e.clientX > box.right + 90 || e.clientY > box.bottom + 70;
    if (away) leaving ||= setTimeout(() => unfold(false), 260);
    else { clearTimeout(leaving); leaving = 0; }
  });

  // On each screen, not on the window: iPhone Safari does not pass a tap on plain page matter up to the window.
  const tapped = e => {
    const b = e.target.closest('button');
    window.tell?.('click on ' + (b ? b.textContent : e.target.tagName));
    if (e.target.closest('h1 a')) {                                      // the name opens the index where it stands
      e.preventDefault();
      return unfold(finger || e.detail === 0 ? !open : true);
    }
    if (open && !b && !e.target.closest('a')) return unfold(false);       // a tap elsewhere only closes it
    if (b?.dataset.field) { grain = b.dataset.field; sow(); dress(); keep(); }
    else if (b?.dataset.mode) { chosen = mode = b.dataset.mode; keep(); turnTo(); }
    else if (b?.dataset.sound !== undefined) {
      sound = !sound; dress(); keep();
      if (!sound) { audio?.close(); audio = null; }
    } else if (b?.dataset.pause !== undefined) {
      paused = !paused;
      for (const p of document.querySelectorAll('[data-pause]')) p.textContent = paused ? 'Motion' : 'Still';
    } else if (!e.target.closest('a')) cut();
  };
  for (const world of document.querySelectorAll('.world')) world.addEventListener('click', tapped);
  addEventListener('keydown', e => {
    if (e.key === 'Escape') return unfold(false);
    if (e.key === 'f' || e.key === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
    else if ((e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') && !e.target.closest?.('a, button')) { e.preventDefault(); cut(); }
  });
  addEventListener('resize', resize);
  layers.red.canvas.addEventListener('contextlost', () => { window.tell?.('poster context lost'); location.reload(); });
  layers.deep.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('threads context lost'); });

  // The image that stays: the resting figure, on the tab.
  const icon = document.createElement('canvas');
  icon.width = icon.height = 64;
  const mark = icon.getContext('2d'), fit = 56 / (bottom - top);
  mark.fillStyle = WORLDS.red.ground; mark.fillRect(0, 0, 64, 64);
  mark.setTransform(fit, 0, 0, fit, 32 - (low + high) / 2 * fit, 32 - (top + bottom) / 2 * fit);
  mark.fillStyle = WORLDS.red.ink; mark.fill(new Path2D(curve(trace(REST))), 'evenodd');
  document.getElementById('icon').href = icon.toDataURL();

  dress(); resize();
  // The huge figure has been up since the page appeared; give it its full time, and no more.
  if (home() === 'deep') await threads();                        // by night the threads are what we arrive on
  const appeared = performance.getEntriesByType('paint')[0]?.startTime ?? 0, until = appeared + OPENING * 1000;
  window.homeReady = Math.round(performance.now());
  if (!reduced && window.homeReady < until) near = { until, needs: home() }; else ground();
  requestAnimationFrame(frame);
})();
