/* Timeline progress/current-floor + orbit <-> list linking */
function initTimelineProgress() {
  const wrap = document.getElementById('timelineContainer');
  const bar = document.querySelector('.tl-progress span');
  const label = document.querySelector('#timeline .timeline-nav-label');
  if (!wrap) return;
  const nodes = [...wrap.querySelectorAll('.tl-node')];
  const update = () => {
    const max = wrap.scrollWidth - wrap.clientWidth;
    if (bar) bar.style.width = (max > 0 ? Math.min(100, (wrap.scrollLeft / max) * 100) : 100) + '%';
    const mid = wrap.scrollLeft + 140;
    let cur = 0;
    nodes.forEach((n, i) => { if (n.offsetLeft <= mid) cur = i; });
    if (max > 0 && wrap.scrollLeft >= max - 4) cur = nodes.length - 1;
    nodes.forEach((n, i) => n.classList.toggle('is-current', i === cur));
    if (label) label.textContent = nodes[cur].dataset.year + ' — 2026';
  };
  wrap.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initOrbit() {
  const stage = document.querySelector('.orb-stage');
  if (!stage) return;
  const items = document.querySelectorAll('.orb-item');
  const rings = stage.querySelectorAll('.orb-ring');
  const set = (key) => {
    items.forEach((el) => el.classList.toggle('is-active', el.dataset.loc === key));
    rings.forEach((el) => el.classList.toggle('is-active', el.dataset.loc === key));
  };
  items.forEach((el) => {
    el.addEventListener('mouseenter', () => set(el.dataset.loc));
    el.addEventListener('mouseleave', () => set(null));
  });
  rings.forEach((el) => {
    el.addEventListener('mouseenter', () => set(el.dataset.loc));
    el.addEventListener('mouseleave', () => set(null));
  });
}

document.addEventListener('DOMContentLoaded', () => { initTimelineProgress(); initOrbit(); });
