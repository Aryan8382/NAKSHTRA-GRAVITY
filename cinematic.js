// Cinematic scroll effects: hero parallax + mist. (The gallery now lives in prism-carousel.js)
(() => {
  const hero = document.getElementById('hero');
  const img = document.getElementById('heroImage');
  const mist = hero && hero.querySelector('.hero-mist');
  let ticking = false;

  function update() {
    ticking = false;
    const y = window.scrollY;
    if (hero && y < hero.offsetHeight + 200) {
      if (img) img.style.setProperty('--py', (y * 0.12).toFixed(1) + 'px');
      if (mist) {
        const kids = mist.children;
        for (let i = 0; i < kids.length; i++) kids[i].style.setProperty('--my', (-y * (0.1 + i * 0.12)).toFixed(1) + 'px');
      }
    }
    const pb = document.querySelector('.photo-band');
    if (pb) { const q = pb.getBoundingClientRect(); if (q.bottom > 0 && q.top < innerHeight) pb.querySelector('img').style.setProperty('--bp', ((q.top + q.height / 2 - innerHeight / 2) * -0.15).toFixed(1) + 'px'); }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();

// ==========================================================================
// CINEMATIC WHITE GATE OPENING & WEBSITE REVEAL TIMELINE
// ==========================================================================
(() => {
  const root = document.documentElement;
  const body = document.body;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function createGateElement() {
    let gate = document.getElementById('gateIntro');
    if (!gate) {
      gate = document.createElement('div');
      gate.id = 'gateIntro';
      gate.className = 'gate-intro';
      gate.setAttribute('aria-hidden', 'true');
      gate.innerHTML = `
        <div class="gate-panel gate-panel-left" id="gateLeft"></div>
        <div class="gate-panel gate-panel-right" id="gateRight"></div>
        <div class="gate-center-stage" id="gateCenterStage">
          <div class="gate-logo-wrapper" id="gateLogoWrapper">
            <img src="/images/nakshatra-logo.svg" alt="Nakshatra Group Logo" class="gate-brand-logo" width="240" height="137" />
          </div>
        </div>
      `;
      body.prepend(gate);
    }
    return gate;
  }

  async function runGateSequence(options = {}) {
    const isManual = options.isManual || false;
    const gate = createGateElement();

    // Reset classes
    gate.style.opacity = '1';
    gate.style.pointerEvents = 'auto';
    gate.style.transition = '';
    gate.classList.remove('is-logo-visible', 'is-logo-fading', 'is-opening');
    body.classList.remove('hero-revealed');

    // Ensure scroll is locked during entrance
    root.classList.add('gate-active');
    body.classList.add('gate-active');

    // Asset readiness promises
    const heroImg = document.getElementById('heroImage');
    const heroImgReady = new Promise(resolve => {
      if (!heroImg || heroImg.complete) {
        resolve();
      } else {
        heroImg.addEventListener('load', () => resolve(), { once: true });
        heroImg.addEventListener('error', () => resolve(), { once: true });
      }
    });

    const docReady = new Promise(resolve => {
      if (document.readyState === 'complete' || document.readyState === 'interactive') {
        resolve();
      } else {
        document.addEventListener('DOMContentLoaded', () => resolve(), { once: true });
      }
    });

    try {
      // Phase 1: Logo enters with subtle fade-in & scale
      await wait(80);
      gate.classList.add('is-logo-visible');

      // Wait for minimum hold (750ms) and asset readiness, capped at 2000ms
      const readinessPromise = Promise.all([heroImgReady, docReady]);
      const maxHoldPromise = wait(2000);
      const minHoldPromise = wait(options.minHold || 750);

      await Promise.race([readinessPromise, maxHoldPromise]);
      await minHoldPromise;

      // Phase 2: Smooth Logo Fade-out
      gate.classList.add('is-logo-fading');
      await wait(320); // Logo smoothly fades out while white screen stays 100% covering

      // Phase 3 & 4: White Gates Open outwards & Hero Section Reveal
      gate.classList.add('is-opening');

      // Reveal homepage hero as gates part (subtle scale 1.05 -> 1.0 and staggered upward fade)
      await wait(100);
      body.classList.add('hero-revealed');

      // Wait for the gate opening animation to complete (1200ms duration)
      await wait(1150);

      // Phase 5: Cleanup & restore scroll
      root.classList.remove('gate-active');
      body.classList.remove('gate-active');
      root.style.overflow = '';
      body.style.overflow = '';

      // Remove gate overlay from DOM cleanly
      gate.style.opacity = '0';
      gate.style.pointerEvents = 'none';
      gate.style.transition = 'opacity 200ms ease';
      await wait(220);
      gate.remove();

      window.dispatchEvent(new CustomEvent('gate:opened'));
    } catch (err) {
      console.error('Gate intro fallback:', err);
      root.classList.remove('gate-active');
      body.classList.remove('gate-active');
      body.classList.add('hero-revealed');
      root.style.overflow = '';
      body.style.overflow = '';
      if (gate) gate.remove();
    }
  }

  // Expose replay hook for manual trigger / verification
  window.replayGateAnimation = (opts) => runGateSequence({ isManual: true, ...opts });

  // Expose step-by-step inspector for testing
  window.__setGatePhase = (phase) => {
    const gate = createGateElement();
    if (phase === 1) {
      root.classList.add('gate-active');
      body.classList.add('gate-active');
      gate.classList.remove('is-logo-fading', 'is-opening');
      gate.classList.add('is-logo-visible');
      const left = gate.querySelector('.gate-panel-left');
      const right = gate.querySelector('.gate-panel-right');
      if (left) left.style.transform = 'translate3d(0, 0, 0)';
      if (right) right.style.transform = 'translate3d(0, 0, 0)';
      body.classList.remove('hero-revealed');
    } else if (phase === 2) {
      root.classList.add('gate-active');
      body.classList.add('gate-active');
      gate.classList.add('is-logo-fading');
      gate.classList.remove('is-opening');
      body.classList.remove('hero-revealed');
    } else if (phase === 3) {
      root.classList.add('gate-active');
      body.classList.add('gate-active');
      gate.classList.add('is-logo-fading');
      const left = gate.querySelector('.gate-panel-left');
      const right = gate.querySelector('.gate-panel-right');
      if (left) left.style.transform = 'translate3d(-50%, 0, 0)';
      if (right) right.style.transform = 'translate3d(50%, 0, 0)';
      body.classList.add('hero-revealed');
    } else if (phase === 4) {
      root.classList.remove('gate-active');
      body.classList.remove('gate-active');
      body.classList.add('hero-revealed');
      root.style.overflow = '';
      body.style.overflow = '';
      gate.remove();
    }
  };

  // Inspect query param for static state inspection
  const urlParams = new URLSearchParams(window.location.search);
  const holdPhase = urlParams.get('hold_phase');
  if (holdPhase) {
    window.__setGatePhase(parseInt(holdPhase, 10));
    return;
  }

  // Run automatically on initial load
  const initialGate = document.getElementById('gateIntro');
  if (initialGate) {
    runGateSequence();
  }
})();

