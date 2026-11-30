import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import SlideCommit from './SlideCommit.jsx';

function HeaderSlideCommit() {
  const [dimensions, setDimensions] = useState(() => {
    if (typeof window === 'undefined') return { width: 220, height: 44, label: 'Slide for VIP Tour' };
    const w = window.innerWidth;
    if (w < 480) return { width: 172, height: 40, label: 'Slide for Tour' };
    if (w < 640) return { width: 190, height: 42, label: 'Slide for Tour' };
    return { width: 220, height: 44, label: 'Slide for VIP Tour' };
  });

  useEffect(() => {
    function handleResize() {
      const w = window.innerWidth;
      if (w < 480) {
        setDimensions({ width: 172, height: 40, label: 'Slide for Tour' });
      } else if (w < 640) {
        setDimensions({ width: 190, height: 42, label: 'Slide for Tour' });
      } else {
        setDimensions({ width: 220, height: 44, label: 'Slide for VIP Tour' });
      }
    }
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleConfirm = () => {
    return new Promise((resolve) => {
      // Simulate quick luxury confirmation response
      setTimeout(() => {
        resolve();
      }, 320);
    });
  };

  const handleDone = () => {
    // Open the VIP inquiry modal
    if (typeof window.openVipModal === 'function') {
      window.openVipModal('tour');
    } else {
      const modal = document.getElementById('vipModal');
      if (modal) {
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }
    }
  };

  return (
    <SlideCommit
      label={dimensions.label}
      doneLabel="VIP Tour Access"
      errorLabel="Request failed"
      onConfirm={handleConfirm}
      onDone={handleDone}
      trackColor="rgba(255, 255, 255, 0.16)"
      handleColor="#d2b277"
      successColor="#d2b277"
      dangerColor="#e5484d"
      width={dimensions.width}
      height={dimensions.height}
      radius={Math.round(dimensions.height / 2)}
      speed={60}
      returnBounce={0.36}
      landingDip={0.02}
      holdMs={1400}
      className="header-slide-commit-btn"
    />
  );
}

function initSlideCommitHeader() {
  const container = document.getElementById('slideCommitHeaderRoot');
  if (container && !container._reactRootMounted) {
    container._reactRootMounted = true;
    const root = createRoot(container);
    root.render(<HeaderSlideCommit />);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSlideCommitHeader);
} else {
  initSlideCommitHeader();
}
