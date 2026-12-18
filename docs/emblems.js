// Each room's figure: the homepage's dancer, set out according to what that work is about.
window.emblems = async () => {
  const image = new Image();
  image.src = 'assets/dancer-held.png?v=4';
  const [data] = await Promise.all([fetch('assets/dancer-held.json?v=4').then(r => r.json()), image.decode()]);
  // any strip of soft masks, traced a frame at a time
  const tracer = (image, data) => {
    const frames = data.segments[0], res = data.res, W = data.width * res, H = data.height * res, GW = W + 2, GH = H + 2, CELLS = GW * GH;
    const flat = document.createElement('canvas');
    flat.width = W; flat.height = H;
    const reader = flat.getContext('2d', { willReadFrequently: true });

    // the outline of one frame as smooth closed loops (the homepage's method), kept once drawn
    const next = new Int32Array(CELLS * 2).fill(-1), px = new Float32Array(CELLS * 2), py = new Float32Array(CELLS * 2), starts = new Int32Array(CELLS);
    const outline = f => {
      reader.clearRect(0, 0, W, H);
      reader.drawImage(image, (f % data.columns) * W, Math.floor(f / data.columns) * H, W, H, 0, 0, W, H);
      const pixels = reader.getImageData(0, 0, W, H).data, field = new Float32Array(CELLS).fill(-8);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) field[(y + 1) * GW + x + 1] = (pixels[(y * W + x) * 4] - 128) / data.spread;
      let count = 0;
      const ids = [0, 0, 0, 0], values = [0, 0, 0, 0], crossed = [0, 0, 0, 0];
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
      return loops;
    };
    const known = new Map();
    const shape = frame => {
      const f = Math.max(0, Math.min(frames - 1, Math.round(frame)));
      if (known.has(f)) return known.get(f);
      const loops = outline(f);
      let d = '', top = 999;
      for (const l of loops) {
        const n = l.length;
        d += `M${(l[n - 2] + l[0]) / 2} ${(l[n - 1] + l[1]) / 2}`;
        for (let i = 0; i < n; i += 2) {
          const j = (i + 2) % n;
          d += `Q${l[i]} ${l[i + 1]} ${(l[i] + l[j]) / 2} ${(l[i + 1] + l[j + 1]) / 2}`;
          top = Math.min(top, l[i + 1]);
        }
        d += 'Z';
      }
      let sum = 0, count = 0;                                           // where the head is, for the close view
      for (const l of loops) for (let i = 0; i < l.length; i += 2) if (l[i + 1] < top + 16) { sum += l[i]; count++; }
      let left = 999, right = -999;
      for (const l of loops) for (let i = 0; i < l.length; i += 2) { left = Math.min(left, l[i]); right = Math.max(right, l[i]); }
      let across = 0, points = 0;
      for (const l of loops) for (let i = 0; i < l.length; i += 2) { across += l[i]; points++; }
      const made = { path: new Path2D(d), loops, top, left, right, mid: points ? across / points : 46, head: count ? sum / count : 46 };
      known.set(f, made);
      return made;
    };
    return { frames, shape };
  };
  const { frames, shape } = tracer(image, data);
  // each work's own extract, traced from its video; fetched only when its room is first shown
  const reels = {};
  const reel = name => {
    if (!(name in reels)) {
      reels[name] = null;
      (async () => {
        const strip = new Image();
        strip.src = `assets/${name}.png?v=4`;
        const [made] = await Promise.all([fetch(`assets/${name}.json?v=4`).then(r => r.json()), strip.decode()]);
        reels[name] = { ...tracer(strip, made), ...made };
      })();
    }
    return reels[name];
  };
  // played through and back, a little under life speed
  const swing = (r, t, rate = .75) => {
    const last = r.frames - 1, turn = last * 2, p = ((t * r.fps * rate) % turn + turn) % turn;
    return p > last ? turn - p : p;
  };
  // one frame of an extract, its tile centred on x, y
  const cut = (r, frame, s, x, y, flip) => {
    const p = new Path2D();
    p.addPath(r.shape(frame).path, place(s, x, y, flip, 0, r.width / 2, r.height / 2));
    return p;
  };

  // one shape printed in several inks, each plate laid over the last
  const plate = (pen, w, h, t, rate, inks, wide, high, mid) => {
    const plates = inks.map(([name, colour]) => [reel(name), colour]);
    if (plates.some(([r]) => !r)) return;
    const r = plates[0][0], f = swing(r, t, rate), s = Math.min(w / (r.width * wide), h / (r.height * high));
    for (const [one, colour] of plates) { pen.fillStyle = colour; pen.fill(cut(one, f, s, mid, h / 2), 'evenodd'); }
  };
  // the middle of the picture's space
  const centre = w => w / 2;

  const written = (frame, s, x, y) => {
    let d = '';
    const X = v => (x + (v - 46) * s).toFixed(1), Y = v => (y + (v - 65) * s).toFixed(1);
    for (const l of shape(frame).loops) {
      const n = l.length;
      d += `M${X((l[n - 2] + l[0]) / 2)} ${Y((l[n - 1] + l[1]) / 2)}`;
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n;
        d += `Q${X(l[i])} ${Y(l[i + 1])} ${X((l[i] + l[j]) / 2)} ${Y((l[i + 1] + l[j + 1]) / 2)}`;
      }
      d += 'Z';
    }
    return d;
  };

  // TRIBE's two printings. A change runs across the crowd one body after another; mixed by eye (OKLab), so it never muddies.
  const linear = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, encoded = c => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055;
  const lab = hex => {
    const [r, g, b] = [1, 3, 5].map(i => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  };
  const between = (a, b, k) => {
    if (k <= 0) return a; if (k >= 1) return b;
    const x = lab(a), y = lab(b), [L, A, B] = x.map((v, i) => v + (y[i] - v) * k);
    const l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
    return `rgb(${[4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
      .map(c => Math.round(255 * Math.min(1, Math.max(0, encoded(c))))).join(',')})`;
  };
  const YELLOW = '#f4cf4a', JADE = '#1fa47a', ROSE = '#f590c4', TURN = 7;          // seconds each printing holds, its change included
  const washed = t => {                                                           // 0: first printing, 1: second
    const q = ((t / TURN) % 2 + 2) % 2, ease = v => v * v * (3 - 2 * v), f = .42;
    return q < 1 - f ? 0 : q < 1 ? ease((q - 1 + f) / f) : q < 2 - f ? 1 : 1 - ease((q - 2 + f) / f);
  };

  // three studies for TRIBE's crowd, shown with ?tribe=1, 2 or 3 (nothing is shown unless asked for)
  const lch = (L, C, deg) => {
    const A = C * Math.cos(deg * Math.PI / 180), B = C * Math.sin(deg * Math.PI / 180);
    const l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
    return `rgb(${[4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
      .map(c => Math.round(255 * Math.min(1, Math.max(0, encoded(c))))).join(',')})`;
  };
  const study = new URLSearchParams(location.search).get('tribe');
  const HEAT = ['#5b0a14', '#cf2f1f', '#ff6a1a', '#ffc21a', '#ff7fb0', '#7d1e6b'];       // a ramp the colour travels along, and round again
  const ramp = x => { const n = HEAT.length, k = ((x % n) + n) % n, i = Math.floor(k); return between(HEAT[i], HEAT[(i + 1) % n], k - i); };
  const tint = (study, ink, c, t, row, i) => {
    const k = i + row * 2, lag = t - (i + row * .5) * .32;
    if (study === '1') return between(...[[ink, '#1b2cff', '#cf2f1f'], ['#cf2f1f', ink, '#1b2cff']].map(a => a[c]), washed(lag));   // three flat inks that trade places
    if (study === '2') return ramp(lag * .22 + k * .55);                                                                    // heat travelling through the crowd
    if (study === '3') return lch(.74, .17, (lag * 34 + k * 31) % 360);                                                     // one full turn of the hues, a wave through the crowd
    return null;
  };

  const dance = window.improvise(frames - 1, 48, true), start = dance.begin(48);
  const RED = '#cf2f1f', PINK = '#f6a8bc', BLACK = '#000000', WHITE = '#ffffff', SKY = '#a3c6e0';
  // a body set down: centre of the figure's ground (46, 65) at x, y
  const place = (s, x, y, flip, turn = 0, ax = 46, ay = 65) => new DOMMatrix().translateSelf(x, y).rotateSelf(turn * 180 / Math.PI).scaleSelf(flip ? -s : s, s).translateSelf(-ax, -ay);
  const body = (frame, m) => { const p = new Path2D(); p.addPath(shape(frame).path, m); return p; };

  const through = (pen, w, h, frame, colour, edge) => {
    const s = Math.min(h / 101, w / 62);
    pen.fillStyle = colour; pen.fill(body(frame, place(s, w / 2, h / 2)), 'evenodd');
    return written(frame, s, w / 2 - edge, h / 2);                  // in the words' measure, one margin in
  };
  let near = 0, measured = '';
  const SCENES = {
    // Marks of RED: one phrase of floor work at four instants, in one ink, read left to right as a motion study
    marks(pen, w, h, at, t, ink, stage) {
      const r = reel('extract-marks');
      if (!r) return;
      const line = w / h > 1.45, across = line ? 4 : 2, down = 4 / across;
      const s = Math.min(w / (r.width * (across * .9 + .1)), h / (r.height * (down * .9 + .1))), phrase = (r.frames - 1) * 2 / (r.fps * .6);
      pen.fillStyle = RED;
      for (let i = 0; i < 4; i++) pen.fill(cut(r, swing(r, t - i * phrase / 8, .6), s, centre(w, stage) + (i % across - (across - 1) / 2) * r.width * .9 * s, h / 2 + (Math.floor(i / across) - (down - 1) / 2) * r.height * .9 * s), 'evenodd');
    },
    // Touch of RED: the two of them in the low scarlet light of the film, one ink for each depth of it
    touch(pen, w, h, at, t, ink, stage) { plate(pen, w, h, t, .7, [['extract-touch', '#4c0f0d'], ['extract-touch-1', '#8a2117'], ['extract-touch-2', '#c8503a']], 1.02, 1.06, centre(w, stage)); },
    // Black Hole: the seated three in the golds of the film
    'black-hole'(pen, w, h, at, t, ink, stage) { plate(pen, w, h, t, .6, [['extract-hole', '#46361b'], ['extract-hole-1', '#8c7040'], ['extract-hole-2', '#d7bb7d']], 1.02, 1.12, centre(w, stage)); },
    // the duet itself: two gold bodies on black, played through and back, a little under life speed
    'black-velvet'(pen, w, h, at, t, ink, stage) {
      const r = reel('velvet');
      if (!r) return;
      pen.fillStyle = WHITE; pen.fill(cut(r, swing(r, t), Math.min(w / (r.width * 1.02), h / (r.height * 1.04)), centre(w, stage), h / 2), 'evenodd');
    },
    // Black Box: the walk, crossing a box of light and coming round again, its own traces behind it
    'black-box'(pen, w, h, at, t, ink, stage) {
      const r = reel('extract-box');
      if (!r) return;
      // on a wide screen the box of light is the whole picture space, the same as a photograph's
      const high = r.height * 1.26, s = stage.narrow ? Math.min(w * .92 / 136, h * .9 / high) : h / high;
      const wide = stage.narrow ? 136 : w / s;
      const left = stage.narrow ? w / 2 - wide * s / 2 : 0, span = wide + r.width;
      pen.save(); pen.beginPath(); pen.rect(left, h / 2 - high * s / 2, wide * s, high * s); pen.clip();
      pen.fillStyle = WHITE; pen.fill();
      [[2 / 3, PINK], [1 / 3, RED], [0, BLACK]].forEach(([lag, colour]) => {
        const along = ((t / 11 + .58 - lag) % 1 + 1) % 1;
        pen.fillStyle = colour; pen.fill(cut(r, along * (r.frames - 1), s, left + (along * span - r.width / 2) * s, h / 2), 'evenodd');
      });
      pen.restore();
    },
    // the portrait and the dancer: side by side where there is room; on a phone, the dancer only meets its edge
    artist(pen, w, h, at, t, ink, stage) {
      const asTaken = document.body.dataset.portrait === 'photo', img = stage.room.querySelector(asTaken || !stage.narrow ? '.composition .photo' : '.composition .silver');
      const edge = stage.edge, inner = w - edge * 2, s = h / 104;
      if (!stage.narrow) {
        let ph = h * .92, pw = Math.min(ph * .6652, inner - 68 * s);
        ph = pw / .6652;
        const x = Math.max(0, Math.min((inner - pw - 46 * s) / 2, inner - pw - 62 * s)), y = ph > h * .9 ? h - ph : (h - ph) / 2;
        Object.assign(img.style, { left: `${x}px`, top: `${y}px`, width: `${pw}px`, height: `${ph}px` });
        const right = edge + x + pw, frame = at(0);
        pen.fillStyle = RED; pen.fill(body(frame, place(s, Math.max(right + 29 * s, right + 1.5 * s + (46 - shape(frame).left) * s), Math.min(h - 48 * s, y + ph - 48 * s))), 'evenodd');
        return;
      }
      // the cut-out stands on the foot of the page at the left; the dancer keeps to the narrow stances beside it
      const pw = Math.min(h * (asTaken ? .92 : 1) * .6667, w * (asTaken ? .6 : .86)), ph = pw / .6667;
      const x = asTaken ? 0 : -pw * .13, y = asTaken ? (h - ph) / 2 : h - ph;       // measured from the page's edge
      Object.assign(img.style, { left: `${x - edge}px`, top: `${y}px`, width: `${pw}px`, height: `${ph}px` });
      const turn = (t * 6) % 46, frame = 156 + (turn > 23 ? 46 - turn : turn), to = x + pw * (asTaken ? .84 : .72) + (46 - shape(frame).left) * s, size = `${w} ${h}`;
      near = size === measured ? near + (to - near) * .07 : to;
      measured = size;
      pen.fillStyle = RED; pen.fill(body(frame, place(s, near, h - 48 * s)), 'evenodd');
    },
    // many, moving as one body; on a wide screen they are large enough to run off the foot
    tribe(pen, w, h, at, t, ink, stage) {
      const top = stage.narrow ? h - stage.words : h;
      const s = stage.narrow ? Math.min(w / 112, top / 156) : Math.min(h / 122, (w - 500) / 92);
      const cx = stage.narrow ? w / 2 : w - 54 * s, cy = stage.narrow ? top / 2 - 6 * s : 12 + 78 * s;
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
        const c = (i + row * 2) % 3;
        pen.fillStyle = tint(study, ink, c, t, row, i) ?? between([ink, SKY, RED][c], [YELLOW, JADE, ROSE][c], washed(t - (i + row * .5) * .32));
        pen.fill(body(at((row * 4 + i) * .07), place(s, cx + (i - 1.5 + (row - 1) * .34) * 17 * s, cy + (row - 1) * 29 * s)), 'evenodd');
      }
    },
    // one body passing through the dates, and behind what was said
    dates(pen, w, h, at, t, ink, stage) { return through(pen, w, h, at(0), RED, stage.edge); },
    press(pen, w, h, at, t, ink, stage) { return through(pen, w, h, at(0), PINK, stage.edge); },
    // whole, and as large as the screen allows, standing on its lower edge
    contact(pen, w, h, at, t, ink, stage) {
      const top = stage.narrow ? stage.words : 0, high = h - top, s = Math.min(high / 98, w / (stage.narrow ? 72 : 130));
      [[.5, BLACK], [.25, PINK], [0, WHITE]].forEach(([back, colour]) => { pen.fillStyle = colour; pen.fill(body(at(back), place(s, stage.narrow ? w / 2 : w * .76, h - 2 * s, false, 0, 46, 112)), 'evenodd'); });
    },
  };

  return {
    start,
    draw(canvas, t, ink, stage) {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      const pen = canvas.getContext('2d');
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      pen.clearRect(0, 0, w, h);
      return SCENES[canvas.dataset.emblem](pen, w, h, back => dance.frameAt(t - back), t, ink, stage);
    },
  };
};
