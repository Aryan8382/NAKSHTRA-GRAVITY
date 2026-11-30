/**
 * SCROLL-DRIVEN CONSTRUCTION  (foundation -> first floor ONLY)
 *
 * scroll position -> p (0..1) -> computeState(p) -> 3D scene + information panels
 * computeState() is a pure function, so a given scroll position always gives the same build state.
 * The 3D scene lives in construction-scene.js and is loaded lazily.
 */

const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- TIMELINE (progress ranges, 0..1) ---------------- */
export const T = {
  dig: [0.02, 0.10], pcc: [0.11, 0.155], mat: [0.16, 0.235], starter: [0.215, 0.245], raft: [0.245, 0.33],
  cage: [0.34, 0.47], col: [0.41, 0.56],
  bcage: [0.54, 0.605], bconc: [0.585, 0.665],
  props: [0.675, 0.725], deck: [0.70, 0.735], sbars: [0.735, 0.785], slab: [0.785, 0.855],
  strip: [0.865, 0.90], brick: [0.90, 0.985]
};
export const N_COL = 12, N_BEAM = 7;
const stag = (p, [a, b], i, n, span) => {
  const s = a + (b - a - span) * (n > 1 ? i / (n - 1) : 0);
  return seg(p, s, s + span);
};

export function computeState(p) {
  const S = { p };
  S.dig = smooth(seg(p, ...T.dig));
  S.pcc = seg(p, ...T.pcc);
  S.mat = seg(p, ...T.mat);
  S.starter = seg(p, ...T.starter);
  S.raft = seg(p, ...T.raft);
  S.cage = []; S.conc = [];
  for (let i = 0; i < N_COL; i++) { S.cage.push(stag(p, T.cage, i, N_COL, 0.06)); S.conc.push(stag(p, T.col, i, N_COL, 0.06)); }
  S.bcage = []; S.bconc = [];
  for (let i = 0; i < N_BEAM; i++) { S.bcage.push(stag(p, T.bcage, i, N_BEAM, 0.03)); S.bconc.push(stag(p, T.bconc, i, N_BEAM, 0.04)); }
  S.props = seg(p, ...T.props); S.deck = seg(p, ...T.deck); S.sbars = seg(p, ...T.sbars);
  S.slab = seg(p, ...T.slab); S.strip = seg(p, ...T.strip); S.brick = seg(p, ...T.brick);
  // readouts
  S.colsCast = S.conc.reduce((a, b) => a + b, 0);
  S.colH = Math.max(...S.conc) * 3.8;
  S.beamsCast = S.bconc.reduce((a, b) => a + b, 0);
  S.level = S.slab > 0 ? 3.7 * Math.min(1, S.slab * 1.2) : 0;
  S.stage = p < 0.335 ? 0 : p < 0.67 ? 1 : 2;
  S.stageP = S.stage === 0 ? seg(p, 0, 0.335) : S.stage === 1 ? seg(p, 0.335, 0.67) : seg(p, 0.67, 1);
  return S;
}

/* ---------------- INFORMATION PANELS (edit the copy here) ---------------- */
const pct = (v) => Math.round(v * 100) + '%';
export const STAGES = [
  {
    key: 'Foundation', title: 'Foundation & Groundworks',
    desc: "The plot is excavated and a steel-reinforced raft is cast to carry the building's weight evenly into the soil.",
    details: [
      [0, 'Site cleared and set out'],
      [0.04, 'Excavated 1.0 m below ground level'],
      [0.26, '600 mm raft slab poured in one go']
    ],
    parts: [[0.02, 0.10, 'Excavation'], [0.11, 0.245, 'Bed & reinforcement'], [0.245, 0.33, 'Raft slab']],
    metrics: [['Excavation depth', (S) => (S.dig * 1.0).toFixed(2) + ' m'], ['Raft concrete placed', (S) => pct(S.raft)]]
  },
  {
    key: 'Structure', title: 'Structural Frame',
    desc: 'Steel cages rise from the raft and are cast into twelve concrete columns, tied together by a grid of beams.',
    details: [
      [0.345, 'Column cages tied to starter bars'],
      [0.42, '12 columns cast up to 3.8 m'],
      [0.58, 'Beams link the column heads']
    ],
    parts: [[0.34, 0.47, 'Column cages'], [0.41, 0.56, 'RCC columns \u00d7 12'], [0.54, 0.665, 'RCC beams \u00d7 7']],
    metrics: [['Columns cast', (S) => Math.floor(S.colsCast + 0.001) + ' / 12'], ['Beams cast', (S) => Math.floor(S.beamsCast + 0.001) + ' / 7']]
  },
  {
    key: 'First Floor', title: 'First Floor Slab & Walls',
    desc: 'A reinforced slab forms the first floor on temporary props. Once cured, brick walls and windows go in.',
    details: [
      [0.68, 'Shuttering and props erected'],
      [0.8, '200 mm slab poured'],
      [0.92, 'Brick walls and windows fitted']
    ],
    parts: [[0.675, 0.73, 'Shuttering & props'], [0.735, 0.855, 'First-floor slab'], [0.90, 0.99, 'Brick walls & windows']],
    metrics: [['Slab concrete placed', (S) => pct(S.slab)], ['Brickwork', (S) => pct(S.brick)]]
  }
];

/* Call-to-action that follows the build: label + whether the milestone is complete */
const MILESTONES = [
  { name: 'Foundation', done: 0.33 },
  { name: 'Ground-floor structure', done: 0.665 },
  { name: 'First floor', done: 0.985 }
];

/* ---------------- UI ---------------- */
const rows = { details: [], parts: [], metrics: [] };

function buildUI() {
  const left = $('cpLeft'), right = $('cpRight'), steps = $('cpSteps');
  STAGES.forEach((st, si) => {
    const l = document.createElement('article');
    l.className = 'cp-card cp-card-left';
    l.dataset.stage = si;
    l.innerHTML = `<p class="cp-kicker"><b>0${si + 1}</b> / 03 &mdash; ${st.key}</p><h3 class="cp-title"></h3><p class="cp-desc"></p><ul class="cp-details"></ul>`;
    l.querySelector('.cp-title').textContent = st.title;
    l.querySelector('.cp-desc').textContent = st.desc;
    st.details.forEach(([at, txt]) => {
      const li = document.createElement('li'); li.textContent = txt; l.querySelector('.cp-details').appendChild(li);
      rows.details.push({ el: li, at, on: false });
    });
    left.appendChild(l);

    const r = document.createElement('article');
    r.className = 'cp-card cp-card-right';
    r.dataset.stage = si;
    r.innerHTML = `<div class="cp-sbar"><span>Stage progress</span><b class="cp-sp">0%</b><i><u></u></i></div>
      <h4 class="cp-sub">Structural components</h4><ul class="cp-parts"></ul>
      <h4 class="cp-sub">Live readout</h4><dl class="cp-metrics"></dl>`;
    st.parts.forEach(([a, b, name]) => {
      const li = document.createElement('li'); li.innerHTML = '<i></i><span></span>'; li.querySelector('span').textContent = name;
      r.querySelector('.cp-parts').appendChild(li);
      rows.parts.push({ el: li, a, b, state: '' });
    });
    st.metrics.forEach(([label, fn]) => {
      const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd>&ndash;</dd>'; d.querySelector('dt').textContent = label;
      r.querySelector('.cp-metrics').appendChild(d);
      rows.metrics.push({ dd: d.querySelector('dd'), fn, stage: si, last: '' });
    });
    right.appendChild(r);

    const s = document.createElement('li'); s.className = 'cp-step'; s.dataset.stage = si;
    s.innerHTML = `<button type="button" aria-label="Jump to ${st.key}"><b>0${si + 1}</b><span></span></button><i><u></u></i>`;
    s.querySelector('span').textContent = st.key;
    steps.appendChild(s);
  });
}

let lastStage = -1, lastCta = '';
function updateUI(S) {
  if (S.stage !== lastStage) {
    lastStage = S.stage;
    document.querySelectorAll('.cp-card').forEach((c) => {
      const i = +c.dataset.stage;
      c.classList.toggle('is-active', i === S.stage);
      c.classList.toggle('is-past', i < S.stage);
      c.setAttribute('aria-hidden', i === S.stage ? 'false' : 'true');
    });
    document.querySelectorAll('.cp-step').forEach((c) => {
      const i = +c.dataset.stage;
      c.classList.toggle('is-active', i === S.stage);
      c.classList.toggle('is-done', i < S.stage);
    });
  }
  const p = S.p;
  for (const d of rows.details) { const on = p >= d.at; if (on !== d.on) { d.on = on; d.el.classList.toggle('on', on); } }
  for (const r of rows.parts) {
    const st = p >= r.b ? 'done' : p >= r.a ? 'active' : '';
    if (st !== r.state) { r.state = st; r.el.className = st; }
  }
  for (const m of rows.metrics) {
    if (m.stage !== S.stage) continue;
    const v = m.fn(S); if (v !== m.last) { m.last = v; m.dd.textContent = v; }
  }
  const act = document.querySelector('.cp-card-right.is-active .cp-sp');
  if (act) {
    const v = Math.round(S.stageP * 100) + '%';
    if (act.textContent !== v) { act.textContent = v; act.parentElement.querySelector('u').style.width = v; }
  }
  document.querySelectorAll('.cp-step u').forEach((u, i) => {
    u.style.width = (i < S.stage ? 100 : i === S.stage ? S.stageP * 100 : 0).toFixed(1) + '%';
  });
  const hint = $('cpHint'); if (hint) hint.classList.toggle('gone', p > 0.025);
  const ms = MILESTONES[S.stage], done = p >= ms.done, key = S.stage + (done ? 'd' : 'p');
  if (key !== lastCta) {
    lastCta = key;
    $('cpCta').classList.toggle('is-done', done);
    $('cpCtaState').textContent = done ? 'Milestone complete' : 'Now building';
    $('cpCtaName').textContent = ms.name;
  }
}

/* ---------------- CONTROLLER ---------------- */
async function init() {
  const section = $('construction');
  if (!section) return;
  const host = $('cpCanvas'), loading = $('cpLoading');
  buildUI();

  let pv = 0, target = 0, raf = 0, last = 0, scene = null, starting = false, inView = false;

  // scroll -> p. First/last 2-7% of the pinned range hold the first/last state.
  const range = () => Math.max(1, section.offsetHeight - window.innerHeight);
  const getP = () => clamp((clamp(-section.getBoundingClientRect().top / range()) - 0.02) / 0.93);

  function layout() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    const mobile = window.matchMedia('(max-width: 820px)').matches;
    const hr = host.getBoundingClientRect();
    const l = $('cpLeft').getBoundingClientRect(), r = $('cpRight').getBoundingClientRect();
    let occ = 0.93, shift = 0;
    const cta = $('cpCta').getBoundingClientRect();
    if (mobile) shift = ((l.bottom - hr.top) + (Math.min(r.top, cta.top) - hr.top)) / 2 - h / 2;
    else occ = clamp((r.left - l.right - 36) / w, 0.34, 0.72);
    return { w, h, mobile, occ, shift };
  }

  function tick(now) {
    raf = 0;
    const dt = Math.min(0.25, (now - last) / 1000 || 0.016);
    last = now;
    target = getP();
    const diff = target - pv;
    pv = reduceMotion || Math.abs(diff) < 0.0004 ? target : pv + diff * (1 - Math.exp(-dt * 9));
    const S = computeState(pv);
    updateUI(S);
    if (scene && inView) scene.apply(S);
    if (pv !== target) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { if (scene) scene.resize(layout()); kick(); });

  $('cpTour').addEventListener('click', () => { const b = document.getElementById('headerInquireBtn'); if (b) b.click(); });
  $('cpSteps').addEventListener('click', (e) => {
    const b = e.target.closest('.cp-step'); if (!b) return;
    const to = [0.0, 0.335, 0.67][+b.dataset.stage] + 0.01;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + range() * (0.02 + 0.93 * to), behavior: 'smooth' });
  });

  new IntersectionObserver(async (entries) => {
    inView = entries[0].isIntersecting;
    if (inView && !scene && !starting) {
      starting = true;
      try {
        const { createScene } = await import('./construction-scene.js');
        scene = await createScene(host, layout());
        loading.classList.add('gone');
        if (location.search.includes('cpdebug')) window.__cp = { scene, state: () => ({ pv, target }), layout };
      } catch (e) {
        console.warn('3D construction view unavailable:', e);
        loading.textContent = 'The 3D view is not supported on this device. Scroll to follow the construction stages.';
        starting = false;
      }
    }
    if (inView) kick();
  }, { rootMargin: '100% 0px 100% 0px' }).observe(section);

  pv = target = getP();
  updateUI(computeState(pv));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
