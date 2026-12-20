// An index and a room for each thing. The address says which room is open, so Back works and any room can be linked.
// Rooms and their parts dissolve into one another. On a phone, Close (or Back) returns to where the room opens.
(() => {
  const rooms = [...document.querySelectorAll('.room')];
  const narrow = matchMedia('(max-width: 859px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const links = [...document.querySelectorAll('.index a')];
  const element = (tag, props, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
  const parts = room => [...room.querySelectorAll('.part:not(.knock)')];
  // where a room opens: its figure (phones, -1) or its first part
  const rest = room => narrow.matches && room.dataset.cover !== undefined ? -1 : 0;
  let open = null, pushed = false, paint = () => {};

  // from where a room opens, a part is a new step (so Back returns); between parts it is not
  const go = (room, n) => {
    const hash = n === rest(room) ? `#${room.id}` : `#${room.id}/${n}`;
    if (open.which === rest(room)) { pushed = true; location.hash = hash; }
    else if (n === rest(room) && pushed) { pushed = false; history.back(); }
    else location.replace(hash);
  };

  for (const room of rooms) {
    const all = parts(room);
    if (all.length > 1) room.append(element('div', { className: 'parts' }, ...all.map((part, n) => element('button', {
      type: 'button', textContent: part.dataset.part,
      onclick: () => go(room, narrow.matches && room.dataset.cover !== undefined && open.which === n ? -1 : n),
    }))));
    room.querySelector('h2').addEventListener('click', () => { if (narrow.matches && open.which !== rest(room)) go(room, rest(room)); });
  }
  const close = document.querySelector('.close');
  close.addEventListener('click', () => go(open.room, rest(open.room)));

  // ---------- one page leaves before the next arrives, so two are never seen at once. It drifts the way the hand went,
  // and the next follows from the other side, its title first. Nothing may snap: the fade is eased at both ends,
  // apart from the movement; the old page is gone from the glass before the new one is put up; and the new one
  // moves only once it has been laid out and its pictures can be drawn.
  const FADE = 'cubic-bezier(.4,0,.6,1)', OUT = 'cubic-bezier(.4,0,.8,.6)', ARRIVE = 'cubic-bezier(.2,.6,.2,1)';
  // what is on the page now: all of it between rooms; within a room the title and tabs stay where they are, and the
  // dancers too unless the next part has no place for them
  const sheet = (axis, all) => {
    if (!open) return [document.querySelector('.index')];
    const box = axis === 'x' && open.room.querySelector(':scope > .floor') || open.room;
    return [...box.children].filter(e => !e.matches('.glass') && !(e.matches('.emblem') && !e.classList.contains('ready')) && (axis === 'y' || !e.matches(all ? 'h2, .parts' : 'h2, .parts, .emblem')) && e.getClientRects().length)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  };
  // (the artist's portrait is pinned to the window, and moving what holds it would move it: that only fades;
  // on a phone the title rises only a little: any further and it would touch the name above it)
  const drift = (axis, px) => axis === 'x' ? `${px}px 0px` : `0px ${narrow.matches ? Math.max(-22, Math.min(22, px * .5)) : px}px`;
  const free = e => !e.querySelector('.sig');                    // even a movement of nothing would unpin it
  const calm = () => still.matches || document.hidden;
  const frames = then => requestAnimationFrame(() => requestAnimationFrame(then));
  let turning = false;
  let began = -1e9;
  // a turn takes the glass for a moment. A hand (swipe, key) arriving in that moment is dropped before it changes anything;
  // a click or the address is never dropped: the latest of them waits its turn, and is read again when the glass is free
  const LOCK = 650;
  const busy = () => turning || performance.now() - began < LOCK;
  let queued = null;
  // when the ground changes between dark and light, the whole page makes one move: words and index leave together, the ground
  // eases across by itself, and the new page comes up once it has nearly settled. (Nothing is ever read on a half-way grey.)
  const DARK = new Set(['stage', 'hole', 'touch', 'black', 'blood', 'oxblood', 'gold']);
  const SHIFT = 340;
  const chrome = () => [document.querySelector('header'), document.querySelector('.index'), document.querySelector('.pause:not([hidden])')].filter(e => e && e.getClientRects().length);
  const pass = (axis, way, what, swap, again, flip = false) => {
    if (calm()) return swap();
    if (busy()) {
      const first = !queued;
      queued = again;
      if (first) (function tick() { if (busy()) return setTimeout(tick, 30); const next = queued; queued = null; next?.(); })();
      return;
    }
    turning = true; began = performance.now();
    const keep = flip ? chrome() : [];
    const going = [...what(), ...keep.filter(e => !what().includes(e))].flatMap(e => [
      e.animate([{ opacity: 0 }], { duration: 240, easing: FADE, fill: 'forwards' }),
      ...free(e) ? [e.animate([{ translate: drift(axis, -way * 12) }], { duration: 240, easing: OUT, fill: 'forwards' })] : []]);
    let done = false;
    const arrive = () => {
      if (done) return;
      done = true;
      if (flip) document.body.classList.add('shift');
      swap();
      for (const a of going) a.cancel();
      const here = [...what(), ...keep.filter(e => !what().includes(e))];
      const coming = here.flatMap((e, i) => {
        const delay = Math.min(i, 3) * 50 + (flip ? SHIFT : 0);
        return [
          e.animate([{ opacity: 0, offset: 0 }], { duration: 560, delay, easing: FADE, fill: 'backwards' }),
          ...free(e) ? [e.animate([{ translate: drift(axis, way * 20), offset: 0 }], { duration: 760, delay, easing: ARRIVE, fill: 'backwards' })] : []];
      });
      for (const a of coming) a.pause();
      const pictures = here.flatMap(e => [...e.querySelectorAll('img')]).filter(img => img.getClientRects().length);
      Promise.race([Promise.all(pictures.map(img => img.decode().catch(() => {}))), new Promise(r => setTimeout(r, 260))])
        .then(() => frames(() => { for (const a of coming) a.play(); setTimeout(() => { turning = false; }, flip ? SHIFT : 0); }));
      setTimeout(() => { for (const a of coming) if (a.playState === 'paused') a.play(); setTimeout(() => { turning = false; }, flip ? SHIFT : 0); }, 800);
      if (flip) setTimeout(() => document.body.classList.remove('shift'), 1500);
    };
    // the last faded frame is drawn before anything is changed
    Promise.all(going.map(a => a.finished)).then(() => frames(arrive), () => frames(arrive));
    setTimeout(arrive, 700);                                                  // a window that is not drawing still turns
  };

  // ---------- words that change colour where the body passes through them
  const knocks = new Map();
  const knock = () => {
    for (const [, layer] of knocks) layer.remove();
    knocks.clear();
    const room = open?.room, part = open?.part;
    if (!room?.dataset.knock || !part || part.dataset.wide !== undefined) return;
    const layer = part.cloneNode(true);
    layer.classList.add('knock');
    layer.inert = true;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.color = room.dataset.knock === 'invert' ? (getComputedStyle(document.body).getPropertyValue('--fg').trim() === '#fff' ? '#000000' : '#ffffff') : room.dataset.knock;   // 'invert': the opposite of the page's ink
    layer.style.clipPath = 'inset(50%)';
    for (const e of layer.querySelectorAll('[id]')) e.removeAttribute('id');
    part.after(layer);
    knocks.set(part, layer);
  };

  // ---------- long lists are turned like pages: as many as fit, never a scroll
  const turners = [...document.querySelectorAll('ul[data-flow]')].map(list => {
    const items = [...list.children], fixed = +list.dataset.flow;
    let pages = [], at = 0;
    const back = element('button', { type: 'button', textContent: 'Previous', onclick: () => turn(-1) });
    const on = element('button', { type: 'button', textContent: 'Next', onclick: () => turn(1) });
    const count = element('span', {});
    const pager = element('div', { className: 'pager' }, back, count, on);
    list.after(pager);
    const put = () => {
      list.replaceChildren(...pages[at]);
      count.textContent = `${at + 1} / ${pages.length}`;
      back.disabled = at === 0; on.disabled = at === pages.length - 1;
      pager.hidden = pages.length < 2;
    };
    const turn = by => {
      const to = Math.max(0, Math.min(pages.length - 1, at + by));
      if (to === at) return false;
      // the dancer's coloured copy of the words leaves and arrives with them
      pass('x', by, () => [list, knocks.get(open?.part)?.querySelector('[data-flow]')].filter(Boolean), () => { at = to; put(); knock(); paint(); }, () => turn(by));
      return true;
    };
    const lay = () => {
      pager.hidden = false;
      pages = [];
      const many = narrow.matches && +list.dataset.narrow || fixed;
      if (many) for (let i = 0; i < items.length; i += many) pages.push(items.slice(i, i + many));
      else for (let i = 0; i < items.length;) {
        list.replaceChildren();
        const page = [];
        while (i < items.length) {
          list.append(items[i]);
          if (page.length && list.scrollHeight > list.clientHeight + 1) { items[i].remove(); break; }
          page.push(items[i++]);
        }
        pages.push(page);
      }
      at = Math.min(at, pages.length - 1);
      put();
    };
    return { list, lay, turn };
  });

  // ---------- TRIBE: rest on a word and its pane of glass comes up; only one at a time
  const words = [...document.querySelectorAll('.words button')], panes = [...document.querySelectorAll('.glass')];
  let shown = -1, pinned = false, leaving;
  const glass = (i, pin = false) => {
    clearTimeout(leaving);
    shown = i; pinned = i >= 0 && pin;
    panes.forEach((p, n) => { p.classList.toggle('on', n === i); p.inert = n !== i; });
    words.forEach((w, n) => w.setAttribute('aria-expanded', n === i));
  };
  const leave = e => { if (e.pointerType === 'mouse' && !pinned) leaving = setTimeout(() => glass(-1), 260); };
  words.forEach((w, i) => {
    w.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') glass(i); });
    w.addEventListener('pointerleave', leave);
    w.addEventListener('focus', () => { if (w.matches(':focus-visible')) glass(i); });
    w.addEventListener('click', () => shown === i && pinned ? glass(-1) : glass(i, true));
  });
  for (const p of panes) {
    p.addEventListener('pointerenter', () => clearTimeout(leaving));
    p.addEventListener('pointerleave', leave);
  }
  addEventListener('click', e => { if (shown >= 0 && !e.target.closest('.words, .glass')) glass(-1); });
  glass(-1);

  // films from TRIBE and its presenters are fetched only when asked for, and leave when you do
  const films = () => {
    for (const frame of document.querySelectorAll('iframe[data-src]')) {
      const wanted = !!open?.part?.contains(frame);
      if (!wanted && frame.getAttribute('src')) { frame.removeAttribute('src'); frame.hidden = true; frame.previousElementSibling.hidden = false; }
    }
    for (const video of document.querySelectorAll('video')) if (!open?.part?.contains(video)) video.pause();
  };

  // a film is a poster until it is played: its frame would swallow every swipe made over it
  addEventListener('click', e => {
    const poster = e.target.closest?.('.facade');
    if (!poster) return;
    const frame = poster.nextElementSibling, src = frame.dataset.src;
    frame.src = src + (src.includes('?') ? '&' : '?') + 'autoplay=1';
    frame.hidden = false; poster.hidden = true;
  });

  // Marks of RED hangs as the black-and-white photograph, the red one, or the film: ?marks=red or ?marks=film
  const marks = new URLSearchParams(location.search).get('marks') || 'mono';
  document.body.dataset.marks = marks;
  document.body.dataset.layout = new URLSearchParams(location.search).get('layout') || 'name';
  document.body.dataset.label = new URLSearchParams(location.search).get('label') || 'title';
  document.body.dataset.name = new URLSearchParams(location.search).get('name') || 'plain';
  document.body.dataset.edge = new URLSearchParams(location.search).get('edge') || 'straight';
  document.body.dataset.crop = new URLSearchParams(location.search).get('crop') || 'near';
  document.body.dataset.photo = new URLSearchParams(location.search).get('photo') || 'colour';
  document.body.dataset.artist = new URLSearchParams(location.search).get('artist') || 'signal';
  document.body.dataset.text = new URLSearchParams(location.search).get('text') || 'quiet';
  const reel = document.querySelector('.plate video[data-src]');
  const hung = () => { if (reel) { const on = marks === 'film' && open?.room.id === 'marks' && !!reel.getClientRects().length; if (on && !reel.getAttribute('src')) reel.src = reel.dataset.src; if (on) reel.play().catch(() => {}); else reel.pause(); } };

  const theme = document.querySelector('meta[name="theme-color"]');
  function show() {
    const [id, n] = location.hash.slice(1).split('/');
    const room = rooms.find(r => r.id === id) ?? (narrow.matches ? null : rooms[0]);
    document.body.classList.toggle('at-index', !room);
    for (const r of rooms) r.hidden = r !== room;
    for (const a of links) a.toggleAttribute('aria-current', a.hash === `#${room?.id}`);
    if (open?.room !== room) { pushed = pushed && n !== undefined; glass(-1); }
    open = null;
    close.hidden = true;
    if (room) {
      const all = parts(room);
      const which = !all.length ? -1 : n === undefined ? rest(room) : Math.min(all.length - 1, Math.max(0, +n || 0));
      all.forEach((part, i) => part.hidden = i !== which);
      room.querySelectorAll('.parts button').forEach((b, i) => b.toggleAttribute('aria-current', i === which));
      room.classList.toggle('cover', which < 0);
      room.classList.toggle('bare', all[which]?.dataset.wide !== undefined);
      open = { room, which, part: all[which] ?? null };
      close.hidden = !(narrow.matches && all.length > 1 && which > rest(room) && (room.dataset.cover !== undefined || room.dataset.home !== undefined));
      for (const t of turners) if (open.part?.contains(t.list)) { t.lay(); open.turner = t; }
    }
    document.body.dataset.tone = room?.id === 'marks' && marks === 'red' ? 'blood' : room?.id === 'artist' && document.body.dataset.artist === 'poster' ? 'red' : room?.id === 'artist' && document.body.dataset.artist === 'still' ? 'black' : room?.dataset.tone ?? 'paper';
    theme.content = getComputedStyle(document.body).getPropertyValue('--bg').trim();
    knock();
    films();
    hung();
    paint();
  }

  // the next room comes up from below, the next part in from the side
  const change = () => {
    const [id, n] = location.hash.slice(1).split('/');
    const room = rooms.find(r => r.id === id) ?? (narrow.matches ? null : rooms[0]), here = open?.room ?? null;
    const axis = room === here ? 'x' : 'y';
    const count = room ? parts(room).length : 0;
    const which = !count ? -1 : n === undefined ? rest(room) : Math.min(count - 1, Math.max(0, +n || 0));
    if (axis === 'x' && (!room || which === open.which)) return show();
    const order = [null, ...rooms];
    // do the dancers have a place in one part and none in the other? (on a phone, the cover is such a place)
    const all = axis === 'x' && ((parts(room)[which]?.dataset.wide !== undefined) !== (open.part?.dataset.wide !== undefined) || (which < 0) !== (open.which < 0));
    const dark = t => DARK.has(t);
    const flip = !!(axis === 'y' && room && here && dark(document.body.dataset.tone) !== dark(room.dataset.tone ?? 'paper'));
    pass(axis, Math.sign(axis === 'x' ? which - open.which : order.indexOf(room) - order.indexOf(here)) || 1, () => sheet(axis, all), show, change, flip);
  };

  // on a phone the name opens the index, as on the homepage; from the index it goes home
  document.querySelector('.name').addEventListener('click', e => {
    if (!narrow.matches || document.body.classList.contains('at-index')) return;
    e.preventDefault();
    location.hash = '';
  });
  addEventListener('hashchange', change);
  narrow.addEventListener('change', show);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => knock());
  let waiting, width = innerWidth, height = innerHeight;
  addEventListener('resize', () => {
    if (innerWidth === width && Math.abs(innerHeight - height) < 120) return;
    width = innerWidth; height = innerHeight; clearTimeout(waiting); waiting = setTimeout(show, 120);
  });
  // the arrow keys move as the fingers do
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (shown >= 0) glass(-1); else location.hash = ''; return; }
    const step = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 1], ArrowUp: [1, -1] }[e.key];
    if (!step || !open || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.target.closest?.('video, input')) return;
    const [down, by] = step;
    if (open.part && scrolls(open.part, !!down, -by)) return;
    e.preventDefault();
    fresh = true;
    (down ? upward : sideways)(by);
  });

  // ---------- a finger moves through the site: sideways through a room, up and down through the index
  // can anything under the finger still scroll that way? if so it keeps the gesture
  const scrolls = (from, down, by) => {
    for (let e = from; e; e = e.parentElement) {
      if (!/auto|scroll/.test(getComputedStyle(e)[down ? 'overflowY' : 'overflowX'])) continue;
      const size = down ? e.scrollHeight - e.clientHeight : e.scrollWidth - e.clientWidth, at = down ? e.scrollTop : e.scrollLeft;
      if (size > 8 && (by < 0 ? at < size - 1 : at > 1)) return true;
    }
    return false;
  };
  // a finger moving left or up brings what comes next
  // a hand that is plainly new (after a rest, a finger, a key) waits for the glass; one that may only be the old swipe still coasting is let go
  let fresh = true, latent = null;
  const later = run => {
    const first = !latent;
    latent = run;
    if (first) (function tick() { if (busy()) return setTimeout(tick, 30); const next = latent; latent = null; next(); })();
  };
  const sideways = step => {
    if (busy()) { if (fresh) later(() => sideways(step)); return true; }
    glass(-1);
    if (open.turner?.turn(step)) return true;
    const { room, which } = open, last = parts(room).length - 1;
    if (last < 0) return false;
    const to = Math.max(rest(room), Math.min(last, which + step));
    if (to === which) return false;
    go(room, to);
    return true;
  };
  const upward = step => {
    if (busy()) { if (fresh) later(() => upward(step)); return true; }
    const order = links.map(a => a.hash.slice(1));
    const next = order[order.indexOf(open.room.id) + step];
    if (next) location.replace(`#${next}`);
    return !!next;
  };
  // a finger never moves the page: it is read, and the page turns once, from its place
  let drag = null, idle = null;
  addEventListener('touchstart', e => {
    const { clientX: x, clientY: y } = e.touches[0];
    // not two fingers, a zoomed page, the screen's edges (the phone's own Back), or a video being scrubbed
    idle = e.touches.length === 1 && !open && !(window.visualViewport?.scale > 1.01) ? { x, y, target: e.target } : null;
    drag = e.touches.length === 1 && open && !(window.visualViewport?.scale > 1.01) && x > 24 && x < innerWidth - 24 && !e.target.closest('video, input')
      ? { x, y, target: e.target, at: e.timeStamp, axis: null, spent: false } : null;
  }, { passive: true });
  const read = (e, final) => {
    const t = (final ? e.changedTouches : e.touches)[0];
    const dx = t.clientX - drag.x, dy = t.clientY - drag.y;
    const [far, across] = drag.axis === 'y' ? [dy, dx] : [dx, dy];
    const quick = e.timeStamp - drag.at < 300;
    if (Math.abs(far) > Math.abs(across) * 1.1 && (Math.abs(far) > 34 || (final && quick && Math.abs(far) > 14))) {
      drag.spent = true; fresh = true;
      (drag.axis === 'y' ? upward : sideways)(far < 0 ? 1 : -1);
    }
  };
  // wherever the finger starts (the screen's edges too), a pull down never drags or reloads the page
  let from = null;
  addEventListener('touchstart', e => { from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, target: e.target, down: null } : null; }, { passive: true });
  addEventListener('touchmove', e => {
    if (!from || e.touches.length > 1 || window.visualViewport?.scale > 1.01) return;
    const dx = e.touches[0].clientX - from.x, dy = e.touches[0].clientY - from.y;
    if (!dx && !dy) return;
    from.down ??= Math.abs(dy) >= Math.abs(dx);
    if (from.down && e.cancelable && !from.target.closest?.('input') && !scrolls(from.target, true, dy)) e.preventDefault();
  }, { passive: false });
  addEventListener('touchmove', e => {
    if (idle && e.touches.length === 1 && e.cancelable) {                      // the list of pages itself is not pulled either
      const dx = e.touches[0].clientX - idle.x, dy = e.touches[0].clientY - idle.y;
      if ((dx || dy) && !scrolls(idle.target, Math.abs(dy) > Math.abs(dx), Math.abs(dy) > Math.abs(dx) ? dy : dx)) e.preventDefault();
    }
    if (!drag) return;
    if (e.touches.length > 1) { drag = null; return; }
    if (!drag.axis) {
      const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
      if (!dx && !dy) return;
      drag.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
      if (scrolls(drag.target, drag.axis === 'y', drag.axis === 'y' ? dy : dx)) { drag = null; return; }
    }
    if (e.cancelable) e.preventDefault();                                       // nothing pulls, nothing refreshes
    if (!drag.spent) read(e, false);
  }, { passive: false });
  addEventListener('touchend', e => {
    if (drag?.axis && !drag.spent && open) read(e, true);
    drag = null;
  }, { passive: true });
  addEventListener('touchcancel', () => { drag = null; }, { passive: true });

  // two fingers on a trackpad do what one does on a phone, and a light touch is enough. One swipe is one step. The
  // coasting that follows only fades (with the odd doubled reading), so a second swipe is told from it by pushing:
  // three readings in a row that climb, well clear of the lowest; or a turn back; or a rest in between.
  let sum = [0, 0], held = false, heard = 0, fired = 0, low = 0, way = 0, last = 0, rising = 0, against = 0;
  addEventListener('wheel', e => {
    if (!open || e.ctrlKey || e.target.closest?.('input')) return;               // a pinch is for zooming
    const unit = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * unit, dy = e.deltaY * unit;
    const down = Math.abs(dy) > Math.abs(dx), far = down ? dy : dx, size = Math.abs(far);
    if (scrolls(e.target, down, -far)) { held = true; heard = fired = e.timeStamp; low = size; return; }
    if (e.cancelable) e.preventDefault();                                        // nor the browser's own Back
    const rested = e.timeStamp - heard > 200;
    rising = size > last * 1.08 ? rising + 1 : size < last ? 0 : rising;
    const climbing = rising >= 4 && size > low * 2.5 + 14;
    against = size > 4 && Math.sign(far) === -way ? against + 1 : 0;
    const again = held && e.timeStamp - fired > 420 && (climbing || against > 1);
    heard = e.timeStamp; last = size;
    if (rested || again) { sum = [0, 0]; held = false; fresh = rested; }
    if (held) { low = Math.min(low, size); return; }
    sum[0] += dx; sum[1] += dy;
    const across = Math.abs(sum[0]), along = Math.abs(sum[1]), most = Math.max(across, along);
    if (most < 22 || most < Math.min(across, along) * 1.15) return;
    const axis = along > across ? 'y' : 'x', step = sum[axis === 'y' ? 1 : 0] > 0 ? 1 : -1;
    held = true; fired = e.timeStamp; low = size; way = step; against = 0;
    (axis === 'y' ? upward : sideways)(step);                                    // past the last page nothing happens: the page never moves
  }, { passive: false });

  // ---------- the figures, dancing in whichever room is open
  let paused = still.matches;
  const pause = document.querySelector('.pause');
  const say = () => pause.textContent = paused ? 'Motion' : 'Still';
  pause.addEventListener('click', () => { paused = !paused; say(); });
  say();
  window.emblems().then(figures => {
    let clock = figures.start + 1.2, last = null;
    paint = () => {
      const canvas = open?.room.querySelector('.emblem');
      const seen = !!canvas && canvas.clientWidth > 80 && canvas.clientHeight > 150;       // never a small figure: whole, or not at all
      pause.hidden = !seen || !close.hidden;
      if (!seen) return;
      const room = open.room, stageWords = open.part?.querySelector('.reach, .low') ?? room.querySelector('.words');
      const stage = {
        room, narrow: narrow.matches,
        edge: parseFloat(getComputedStyle(document.body).paddingLeft),
        words: stageWords ? stageWords.offsetTop + stageWords.offsetHeight + 12 : 0,
      };
      if (stageWords?.matches('.words, .low')) stage.words = stageWords.offsetHeight + 12;   // set at the foot
      const ink = getComputedStyle(document.body).getPropertyValue('--fg').trim() === '#fff' ? '#ffffff' : '#000000';
      const outline = figures.draw(canvas, clock, ink, stage);
      const layer = knocks.get(open.part);
      if (layer && outline) {
        layer.style.clipPath = `path(evenodd, "${outline}")`;
        if (!canvas.classList.contains('ready')) layer.classList.add('dawning');   // arrives with the dancer, never ahead of it
      }
      canvas.classList.add('ready');
    };
    const tick = now => {
      requestAnimationFrame(tick);
      if (last !== null && now - last < 30) return;
      const dt = last === null ? 0 : Math.min(.05, (now - last) / 1000);
      last = now;
      if (!paused) clock += dt;
      paint();
    };
    paint();
    requestAnimationFrame(tick);
  });

  show();
  document.documentElement.classList.remove('sorting');
  getComputedStyle(document.body).backgroundColor;                              // settle the first tone before any easing
  document.body.classList.add('eased');
  // No picture is ever drawn half-downloaded: it stays invisible until it is whole, then comes in at once. When the page
  // has loaded, every photograph is fetched, so that most are already waiting by the time a swipe brings them.
  const hold = img => {
    if (img.complete && img.naturalWidth) return;
    img.classList.add('late');
    img.dataset.wait = '';
    const whole = () => delete img.dataset.wait;
    img.decode().then(whole, whole);
  };
  for (const img of document.images) hold(img);
  let warmed = false;
  const warm = () => {
    if (warmed) return;
    warmed = true;
    const here = location.hash.slice(1).split('/')[0];
    const queue = [...document.images].sort((a, b) => (b.closest('.room')?.id === here) - (a.closest('.room')?.id === here));
    const lane = async () => {                                                   // the open room's pictures first, two at a time
      while (queue.length) {
        const img = queue.shift();
        img.loading = 'eager';
        await Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 6000))]);
      }
    };
    lane(); lane();
  };
  addEventListener('load', warm);
  setTimeout(warm, 2500);                                                       // a slow page does not hold the pictures back

})();

// An upcoming date under the pointer (or keyboard) says "Tickets". The same line may be drawn twice, once over
// the dancer, so every copy of that link answers together.
(() => {
  const ask = link => {
    for (const a of document.querySelectorAll('a[data-tickets]')) a.classList.toggle('asking', !!link && a.getAttribute('href') === link.getAttribute('href'));
  };
  const near = e => e.target.closest?.('a[data-tickets]');
  addEventListener('pointerover', e => { if (e.pointerType === 'mouse') ask(near(e)); });
  addEventListener('pointerout', e => { if (!e.relatedTarget) ask(null); });
  addEventListener('focusin', e => ask(e.target.matches?.('a[data-tickets]:focus-visible') ? e.target : null));
  addEventListener('hashchange', () => ask(null));
})();
