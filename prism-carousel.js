// Prism Carousel (vanilla port): a coverflow that sweeps colour into each new image.
// Neighbours are narrower, monochrome, dimmed crops. As an image becomes active its colour
// wipes in with a band of spectrum, and the whole row splits into RGB fringes while it moves.
// Runs continuously (smooth drift, never steps or waits) and eases to a stop only while a mouse hovers it.
// Drag / swipe, trackpad swipe, arrow keys, click a neighbour, caption + counter.
(() => {
  const root = document.getElementById('film');
  const track = document.getElementById('prismTrack');
  if (!root || !track) return;

  // ---- options (mirror the React Bits props) ----
  const OPT = {
    startIndex: 0, size: 0.92, neighborScale: 0.66, gap: 14, radius: 16,
    dim: 0.2, sweep: 1, dispersion: 1,
    speed: 0.28,              // photos per second: the row never stops drifting
    autoplay: true, pauseOnHover: true, draggable: true, wheel: true,
  };

  const items = [...track.querySelectorAll('.prism-item')];
  const n = items.length;
  if (!n) return;
  const capBox = root.querySelector('.prism-cap');
  const capTitle = capBox.querySelector('h3');
  const capSub = capBox.querySelector('p');
  const count = root.querySelector('.film-count');
  const dispR = document.getElementById('prismDispR');
  const dispB = document.getElementById('prismDispB');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // build colour / grayscale / sweep layers for every item
  const layers = items.map(fig => {
    const color = fig.querySelector('img');
    const gray = color.cloneNode();
    gray.className = 'pi-gray'; gray.alt = ''; gray.setAttribute('aria-hidden', 'true');
    const band = document.createElement('i'); band.className = 'pi-band';
    fig.append(gray, band);
    return { gray, band };
  });

  // ---- geometry ----
  const LEVELS = 4;                       // offsets 0..3 (3 is fully hidden)
  let geo = [], step = 1, narrow = false;
  function measure() {
    const W = track.clientWidth, H = track.clientHeight;
    narrow = W < 700;
    const aspect = narrow ? 0.82 : 1.5;
    let ah = H * OPT.size, aw = ah * aspect;
    const maxW = W * (narrow ? 0.78 : 0.6);
    if (aw > maxW) { aw = maxW; ah = aw / aspect; }
    geo = [];
    for (let k = 0; k < LEVELS; k++) {
      const s = Math.pow(OPT.neighborScale, k);
      const h = ah * s;
      const w = k === 0 ? aw : aw * s * 0.6;       // neighbours are narrower crops
      const x = k === 0 ? 0 : geo[k - 1].x + geo[k - 1].w / 2 + OPT.gap + w / 2;
      geo.push({ w, h, x, s });
    }
    step = geo[1].x;
  }
  const lerp = (a, b, f) => a + (b - a) * f;
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const smooth = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
  const wrap = o => { o = ((o % n) + n) % n; return o > n / 2 ? o - n : o; };

  // ---- state ----
  let pos = OPT.startIndex, goal = null, vel = 0, speed = 0;
  let dragging = false, hovering = false, active = -1;
  let hoverIdx = -1; const hoverAmt = new Array(n).fill(0);
  let lastT = performance.now(), lastPos = NaN, wheelLock = 0;

  function render() {
    for (let i = 0; i < n; i++) {
      const o = wrap(i - pos), a = Math.abs(o);
      const k = Math.min(LEVELS - 2, Math.floor(a)), f = Math.min(1, a - k);
      const g0 = geo[k], g1 = geo[Math.min(LEVELS - 1, k + 1)];
      const w = lerp(g0.w, g1.w, f), h = lerp(g0.h, g1.h, f), x = Math.sign(o) * lerp(g0.x, g1.x, f);
      const s = lerp(g0.s, g1.s, f);
      const fig = items[i], L = layers[i];

      fig.style.width = w.toFixed(1) + 'px';
      fig.style.height = h.toFixed(1) + 'px';
      fig.style.transform = 'translate3d(' + (x - w / 2).toFixed(1) + 'px,' + (-h / 2).toFixed(1) + 'px,0)';
      fig.style.opacity = a > 2 ? clamp01(3 - a).toFixed(3) : '1';
      fig.style.zIndex = String(100 - Math.round(a * 10));
      fig.style.borderRadius = (OPT.radius * s).toFixed(1) + 'px';

      // colour arrives as the image reaches the centre (hovered neighbours let a little in)
      const c = Math.max(smooth(1 - a), hoverAmt[i] * 0.4);
      L.gray.style.clipPath = 'inset(0 0 0 ' + (c * 100).toFixed(2) + '%)';
      L.gray.style.setProperty('--bri', (1 - OPT.dim * Math.min(a, 2) * 1.6).toFixed(3));
      const bandOn = !reduce && c > 0.002 && c < 0.998 && OPT.sweep > 0;
      L.band.style.opacity = bandOn ? (Math.sin(Math.PI * c) * 0.85 * Math.min(1, OPT.sweep)).toFixed(3) : '0';
      L.band.style.left = (c * 100).toFixed(2) + '%';
      L.band.style.transform = 'translateX(-50%)';
    }
    // RGB dispersion while the row is moving
    const d = reduce ? 0 : Math.min(7, Math.max(0, Math.abs(speed) - 0.7) * 2.2 * OPT.dispersion);
    if (d > 0.35) {
      dispR.setAttribute('dx', d.toFixed(2)); dispB.setAttribute('dx', (-d).toFixed(2));
      track.style.filter = 'url(#prismDisp)';
    } else if (track.style.filter) track.style.filter = '';

    const idx = ((Math.round(pos) % n) + n) % n;
    if (idx !== active) setActive(idx);
  }

  function setActive(idx) {
    const first = active === -1;
    active = idx;
    count.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
    const t = items[idx].dataset.title || '', s = items[idx].dataset.sub || '';
    const apply = () => { capTitle.textContent = t; capSub.textContent = s; capBox.classList.remove('is-swapping'); };
    if (first) apply(); else { capBox.classList.add('is-swapping'); setTimeout(apply, 220); }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    const prev = pos;
    if (dragging) {
      // position follows the pointer (set in pointermove)
    } else if (goal !== null) {                       // glide to a clicked / keyboard-selected photo
      pos += (goal - pos) * (1 - Math.exp(-dt * 6));
      if (Math.abs(goal - pos) < 0.0006) { pos = goal; goal = null; vel = 0; }
    } else {                                          // continuous drift, eased in and out around hover
      const want = OPT.autoplay && !(OPT.pauseOnHover && hovering) ? OPT.speed : 0;
      vel += (want - vel) * (1 - Math.exp(-dt * 3.2));
      if (Math.abs(vel) < 0.0004 && want === 0) vel = 0;
      pos += vel * dt;
    }
    speed = (pos - prev) / dt;

    let hoverMoving = false;
    for (let i = 0; i < n; i++) {
      const g = i === hoverIdx && hovering ? 1 : 0;
      const nv = hoverAmt[i] + (g - hoverAmt[i]) * (1 - Math.exp(-dt * 8));
      if (Math.abs(nv - hoverAmt[i]) > 0.001) hoverMoving = true;
      hoverAmt[i] = Math.abs(g - nv) < 0.002 ? g : nv;
    }
    if (pos !== lastPos || hoverMoving) { render(); lastPos = pos; }
    requestAnimationFrame(frame);
  }

  // ---- navigation (keyboard / click on a neighbour); the row keeps drifting afterwards ----
  function go(delta) { goal = Math.round(goal !== null ? goal : pos) + delta; }
  function goTo(index) { goal = Math.round(pos) + wrap(index - Math.round(pos)); }
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
  });

  // ---- hover (pauses autoplay, lets some colour into a neighbour) ----
  const itemAt = el => items.indexOf(el.closest && el.closest('.prism-item'));
  // autoplay only pauses while a mouse is over the carousel (touch taps never leave it stuck paused)
  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hovering = true; });
  root.addEventListener('pointerleave', () => { hovering = false; hoverIdx = -1; });
  track.addEventListener('pointermove', e => { if (!dragging) hoverIdx = itemAt(e.target); });

  // ---- drag / swipe: follows the pointer, then coasts on its own momentum back into the drift ----
  let startX = 0, startPos = 0, moved = 0, samples = [];
  track.addEventListener('pointerdown', e => {
    if (!OPT.draggable || (e.pointerType === 'mouse' && e.button !== 0)) return;
    dragging = true; moved = 0; startX = e.clientX; startPos = pos; goal = null; vel = 0;
    samples = [[performance.now(), pos]];
    track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx));
    if (moved > 5) track.classList.add('is-dragging');
    pos = startPos - dx / step;
    samples.push([performance.now(), pos]); if (samples.length > 6) samples.shift();
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false; track.classList.remove('is-dragging');
    const a = samples[0], b = samples[samples.length - 1];
    const v = b && a && b[0] > a[0] ? (b[1] - a[1]) / ((b[0] - a[0]) / 1000) : 0;   // photos per second
    if (moved < 6 && e && e.type === 'pointerup') {                                   // a click, not a drag
      const i = itemAt(document.elementFromPoint(e.clientX, e.clientY) || e.target);
      if (i > -1 && i !== active) goTo(i);
    } else {
      vel = Math.max(-2.5, Math.min(2.5, v));                                         // coast, then ease to drift / hover-stop
    }
  }
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  // ---- horizontal trackpad swipe (vertical scrolling is left alone so the page still scrolls) ----
  track.addEventListener('wheel', e => {
    if (!OPT.wheel || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 6) return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelLock < 420) return;
    wheelLock = now; go(e.deltaX > 0 ? 1 : -1);
  }, { passive: false });

  // ---- lifecycle ----
  addEventListener('resize', () => { measure(); lastPos = NaN; });
  document.fonts && document.fonts.ready.then(() => { measure(); lastPos = NaN; });

  measure(); render(); requestAnimationFrame(frame);
  window.prismCarousel = { next: () => go(1), previous: () => go(-1), goTo };
})();
