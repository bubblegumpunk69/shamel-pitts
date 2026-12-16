// The dance, improvised: the same recorded movement, never phrased the same way twice (?dance=jazz).
// The body only ever travels along the recording, forwards or back, so nothing is invented and nothing jumps.
// What is chosen afresh each time: how far it goes, which way, how fast, and how long it stays still.
window.improvise = (last, theme, calm) => {
  const FPS = 24;
  let score = [], end = 0, at = theme, way = 1, since = 0;
  const between = (a, b) => a + Math.random() * (b - a);
  const put = (long, to, shape) => { score.push({ start: end, long, from: at, to, shape }); end += long; at = to; };
  const hold = long => put(long, at, 'still');
  // a move from where the body is to another moment of the recording, at a tempo (1 is as danced)
  const move = (to, tempo) => {
    const far = Math.abs(to - at);
    if (far < 1) return;
    way = Math.sign(to - at);
    put(Math.max(.35, far / FPS / tempo), to, far > 40 ? 'run' : 'swing');
  };
  // ?dance=calm: the pace and pauses of the usual phrase; only the order changes. Long moves between four held poses.
  const POSES = [0, theme, 114, last];
  let from = null;
  const compose = () => {
    if (calm) {
      const far = POSES.filter(p => Math.abs(p - at) >= 48), fresh = far.filter(p => p !== from);
      const open = fresh.length ? fresh : far, to = open[Math.floor(Math.random() * open.length)];
      from = at;
      move(to, 1);
      hold(to === theme ? 2.8 : between(1.3, 2));
      return;
    }
    // Now and then the theme returns: the arm curved over the head, held. Everything else is played around it.
    if (since >= 7 + Math.random() * 4) { since = 0; move(theme, .6); hold(between(2.2, 3.2)); return; }
    since++;
    const turn = Math.random() < .55 ? -way : way;
    const size = Math.random();
    const far = size < .3 ? between(9, 22) : size < .76 ? between(28, 68) : between(80, 150);
    let to = at + turn * far;
    if (to < 0 || to > last) to = at - turn * far;
    to = Math.max(0, Math.min(last, to));
    const pace = Math.random();
    move(to, pace < .26 ? between(.4, .55) : pace < .82 ? between(.9, 1.1) : between(1.4, 1.65));
    // a grace note: take the last step back and give it again
    if (Math.random() < .12) { const here = at, back = Math.max(0, Math.min(last, at - way * 8)); move(back, 1); move(here, 1.3); }
    const rest = Math.random();
    if (rest > .38) hold(rest < .82 ? between(.2, .65) : between(1.1, 2.4));
  };
  const EDGE = .06, even = x => x < EDGE ? x * x / (2 * EDGE * (1 - EDGE)) : x > 1 - EDGE ? 1 - (1 - x) ** 2 / (2 * EDGE * (1 - EDGE)) : (x - EDGE / 2) / (1 - EDGE);
  return {
    // which frame of the recording is danced at this moment; the score is written only as far as it is asked for
    frameAt(t) {
      while (t >= end) compose();
      let i = score.length - 1;
      while (i > 0 && score[i].start > t) i--;
      const p = score[i], x = Math.max(0, Math.min(1, (t - p.start) / p.long));
      const eased = p.shape === 'run' ? even(x) : x * x * (3 - 2 * x);
      if (score.length > 90) score.splice(0, 40);
      return p.from + (p.to - p.from) * eased;
    },
    // start a new passage from this pose, so the whole figure can arrive just as the huge one stood
    begin(frame) {
      score = []; end += 10; at = frame; since = 0; way = frame > last / 2 ? -1 : 1;
      const start = end;
      if (calm) { from = null; compose(); } else move(way > 0 ? Math.min(last, frame + 60) : Math.max(0, frame - 60), 1);
      return start;
    },
  };
};
