// ==========================================================================
// FOLLOW-THE-SUN: 1:1 CELESTIAL PLANETARY HORIZON INTERACTIVITY
// Drives the solar anamorphic lens flare along the real curved Earth horizon.
// Transitions glide along the continuous spherical/parabolic arc route
// using 60fps/120fps requestAnimationFrame instead of straight vector chords.
// ==========================================================================

(() => {
  function initFollowTheSun() {
    const section = document.getElementById('three-reasons');
    if (!section) return;

    const columns = Array.from(section.querySelectorAll('.fts-col'));
    const sunburst = document.getElementById('ftsSunburst');
    const surfaceGlow = document.getElementById('ftsSurfaceGlow');
    const stage = section.querySelector('.fts-planet-stage');
    if (!columns.length || !sunburst || !stage) return;

    // Detect initial active column or default to column 1 (midday peak)
    const initialActive = columns.findIndex(col => col.classList.contains('is-active'));
    let currentIndex = initialActive >= 0 ? initialActive : 1;
    let autoPlayTimer = null;
    let isUserInteracting = false;
    let resumeTimeout = null;

    // Track active animated coordinates
    let currentFlareX = null;
    let currentFlareY = null;
    let animRafId = null;

    // Apply 3D translate with zero CSS transition interference
    function applyPosition(x, y) {
      sunburst.style.transition = 'none';
      sunburst.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;

      if (surfaceGlow) {
        surfaceGlow.style.transition = 'none';
        surfaceGlow.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      }
    }

    // Get the horizontal center coordinate of a given column relative to planet stage
    function getColumnCenterX(index) {
      if (index < 0 || index >= columns.length) return stage.clientWidth / 2;
      const col = columns[index];
      const stageRect = stage.getBoundingClientRect();
      const colRect = col.getBoundingClientRect();
      return (colRect.left + colRect.width / 2) - stageRect.left;
    }

    // Calculate Y on the real photographed Earth spherical limb curve for ANY X
    function getCurveY(targetCenterX, stageWidth, stageHeight) {
      if (stageWidth <= 0 || stageHeight <= 0) return stageHeight * 0.35;
      
      const earthImg = stage.querySelector('.fts-earth-img');
      if (earthImg && earthImg.clientWidth) {
        const imgRect = earthImg.getBoundingClientRect();
        const stageRect = stage.getBoundingClientRect();
        
        // Horizontal position relative to the Earth photo
        const imgX = (stageRect.left + targetCenterX) - imgRect.left;
        const xRatio = Math.max(0, Math.min(1, imgX / imgRect.width));
        
        // Exact real photographed Earth limb formula from high-res orbit photo:
        // Apex at x=0.5 (y=25.4%), curving down quadratically toward edges
        const limbRelY = imgRect.height * (0.254 + Math.pow(xRatio - 0.5, 2) * 0.98);
        const stageY = (imgRect.top - stageRect.top) + limbRelY - 4;
        return Math.max(8, stageY);
      }
      
      // Fallback if image has not loaded yet
      const xRatio = Math.max(0, Math.min(1, targetCenterX / stageWidth));
      return stageHeight * (0.24 + Math.pow(xRatio - 0.5, 2) * 0.85);
    }

    // Animate the flare along the spherical arc of the Earth
    function animateFlareTo(targetX, animate = true) {
      const stageRect = stage.getBoundingClientRect();

      // Immediate position update (no transition)
      if (!animate || currentFlareX === null) {
        if (animRafId) {
          cancelAnimationFrame(animRafId);
          animRafId = null;
        }
        currentFlareX = targetX;
        currentFlareY = getCurveY(targetX, stageRect.width, stageRect.height);
        applyPosition(currentFlareX, currentFlareY);
        return;
      }

      // Seamlessly divert from whatever coordinates the flare is currently passing through
      if (animRafId) {
        cancelAnimationFrame(animRafId);
        animRafId = null;
      }

      const startX = currentFlareX;
      const deltaX = targetX - startX;

      if (Math.abs(deltaX) < 0.5) {
        currentFlareX = targetX;
        currentFlareY = getCurveY(targetX, stageRect.width, stageRect.height);
        applyPosition(currentFlareX, currentFlareY);
        return;
      }

      const startTime = performance.now();

      // Adaptive duration: 750ms for adjacent column, up to 920ms for full horizon leap
      const distanceRatio = Math.min(1.25, Math.max(0.85, Math.abs(deltaX) / (stageRect.width * 0.33)));
      const duration = 780 * distanceRatio;

      // Ultra-silky deceleration curve (cubic bezier approx 0.16, 1, 0.3, 1)
      function easeOutCubicBezier(t) {
        return 1 - Math.pow(1 - t, 3.8);
      }

      function step(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, Math.max(0, elapsed / duration));
        const ease = easeOutCubicBezier(progress);

        // Continuous horizontal flight
        const currentX = startX + deltaX * ease;

        // CRITICAL: Calculate Y at EVERY frame directly on the Earth spherical arc!
        // When traveling 1 -> 3 or 3 -> 1, this arches up over the Earth's summit
        // and glides down gracefully rather than cutting in a straight line.
        const currentY = getCurveY(currentX, stageRect.width, stageRect.height);

        currentFlareX = currentX;
        currentFlareY = currentY;

        applyPosition(currentX, currentY);

        if (progress < 1) {
          animRafId = requestAnimationFrame(step);
        } else {
          animRafId = null;
        }
      }

      animRafId = requestAnimationFrame(step);
    }

    function setActiveColumn(index, userTriggered = false) {
      if (index < 0 || index >= columns.length) return;
      if (index === currentIndex && currentFlareX !== null && !userTriggered) return;
      currentIndex = index;

      columns.forEach((col, i) => {
        const isActive = i === index;
        col.classList.toggle('is-active', isActive);
        col.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });

      const targetX = getColumnCenterX(index);
      animateFlareTo(targetX, true);

      if (userTriggered) {
        pauseAutoPlay();
      }
    }

    function startAutoPlay() {
      stopAutoPlay();
      autoPlayTimer = setInterval(() => {
        if (!isUserInteracting) {
          const nextIndex = (currentIndex + 1) % columns.length;
          setActiveColumn(nextIndex, false);
        }
      }, 4200);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    }

    function pauseAutoPlay() {
      isUserInteracting = true;
      stopAutoPlay();
      if (resumeTimeout) clearTimeout(resumeTimeout);
      resumeTimeout = setTimeout(() => {
        isUserInteracting = false;
        startAutoPlay();
      }, 6500);
    }

    // Attach event listeners to each column (hover, click, keyboard)
    columns.forEach((col, i) => {
      // Hover triggers active state and curved flare glide
      col.addEventListener('mouseenter', () => {
        setActiveColumn(i, true);
      });

      // Click triggers active state
      col.addEventListener('click', () => {
        setActiveColumn(i, true);
      });

      // Keyboard navigation support
      col.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setActiveColumn(i, true);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = (i + 1) % columns.length;
          columns[next].focus();
          setActiveColumn(next, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const prev = (i - 1 + columns.length) % columns.length;
          columns[prev].focus();
          setActiveColumn(prev, true);
        }
      });
    });

    // Pause on hover over entire section, resume on leave
    section.addEventListener('mouseenter', () => {
      isUserInteracting = true;
    });

    section.addEventListener('mouseleave', () => {
      isUserInteracting = false;
    });

    // Touch support for mobile devices
    section.addEventListener('touchstart', () => {
      pauseAutoPlay();
    }, { passive: true });

    // Handle responsive window resize without transition delay
    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        const targetX = getColumnCenterX(currentIndex);
        animateFlareTo(targetX, false);
      });
    }, { passive: true });

    // If Earth image loads late, refresh flare position on curve
    const earthImg = stage.querySelector('.fts-earth-img');
    if (earthImg) {
      earthImg.addEventListener('load', () => {
        const targetX = getColumnCenterX(currentIndex);
        animateFlareTo(targetX, false);
      });
    }

    // Initial positioning on load
    requestAnimationFrame(() => {
      const targetX = getColumnCenterX(currentIndex);
      animateFlareTo(targetX, false);
      setTimeout(() => {
        const refreshedX = getColumnCenterX(currentIndex);
        animateFlareTo(refreshedX, false);
        startAutoPlay();
      }, 150);
    });
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFollowTheSun);
  } else {
    initFollowTheSun();
  }
})();
