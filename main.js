/**
 * GRAVITY BY NAKSHATRA — LIGHT LUXURY ARCHITECTURAL JAVASCRIPT
 * Inspired by ERA Residence & Architectural Portfolios
 * 
 * Features:
 * - Minimalist architectural preloader
 * - Scroll-responsive header with active link detection
 * - Mobile slide-over drawer navigation
 * - Architectural space collection tabs (3 BHK, 4 BHK, Retail, Offices)
 * - 5 Stars of Gravity interactive pillar switcher
 * - Real-time Gravity Investment Estimator (EMI & SVG Donut Chart)
 * - VIP Access modal with phone/name validation & success states
 * - Inline VIP registration form
 * - Light-luxury scroll reveal animations
 */

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initMobileMenu();
  initSpaceTabs();
  initAmenitiesAccordion();
  initPillars();
  initTimelineControls();
  initCalculator();
  initVipModal();
  initInlineForm();
  initScrollAnimations();
});

/* ==========================================================================
   2. HEADER & NAVIGATION
   ========================================================================== */
function initHeader() {
  const header = document.getElementById('siteHeader');
  const navLinks = document.querySelectorAll('.nav-link[data-nav]');
  const sections = document.querySelectorAll('section[id]');
  if (!header) return;

  function updateNavHeight() {
    const h = header.getBoundingClientRect().height;
    if (h > 0) {
      document.documentElement.style.setProperty('--nav-h', `${h}px`);
    }
  }

  // Use ResizeObserver so --nav-h reacts instantly to any size change
  if (window.ResizeObserver) {
    new ResizeObserver(updateNavHeight).observe(header);
  } else {
    updateNavHeight();
    window.addEventListener('resize', updateNavHeight);
  }

  // Set once immediately (before first paint)
  updateNavHeight();

  // Scroll effect
  let wasScrolled = false;
  window.addEventListener('scroll', () => {
    const isScrolled = window.scrollY > 40;
    if (isScrolled !== wasScrolled) {
      wasScrolled = isScrolled;
      if (isScrolled) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
      // ResizeObserver will pick up the height change automatically
    }
    highlightActiveNav();
  }, { passive: true });

  function highlightActiveNav() {
    const navH = header.offsetHeight || 84;
    const scrollY = window.scrollY + navH + 40;
    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      if (scrollY >= top && scrollY < top + height) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('href') === `#${id}`) {
            link.classList.add('active');
          }
        });
      }
    });
  }
}

/* ==========================================================================
   3. MOBILE DRAWER MENU
   ========================================================================== */
function initMobileMenu() {
  const toggleBtn = document.getElementById('menuToggle');
  const closeBtn = document.getElementById('drawerCloseBtn');
  const drawer = document.getElementById('mobileDrawer');
  const drawerLinks = document.querySelectorAll('[data-drawer-link]');
  const mobileVipBtn = document.getElementById('mobileDrawerVipBtn');

  if (!toggleBtn || !drawer) return;

  function openDrawer() {
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    toggleBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    toggleBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  toggleBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) closeDrawer();
  });

  drawerLinks.forEach(link => {
    link.addEventListener('click', closeDrawer);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      closeDrawer();
    }
  });

  if (mobileVipBtn) {
    mobileVipBtn.addEventListener('click', () => {
      closeDrawer();
      openVipModal();
    });
  }
}

/* ==========================================================================
   4. SPACES & RESIDENCES TABS
   ========================================================================== */
function initSpaceTabs() {
  const tabBtns = document.querySelectorAll('.space-tab-btn');
  const panels = document.querySelectorAll('.space-panel');
  if (!tabBtns.length) return;

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');

      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      panels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const targetPanel = document.getElementById(`tab-${targetTab}`);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }
    });
  });

  // Handle inquiry buttons inside tabs
  document.querySelectorAll('[data-inquire-type]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const type = btn.getAttribute('data-inquire-type');
      openVipModal(type);
    });
  });

  document.querySelectorAll('[data-download-dossier]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openVipModal('Brochure Download');
    });
  });
}

/* ==========================================================================
   4B. AMENITIES HORIZONTAL EXPANDING ACCORDION & CATEGORY FILTER
   ========================================================================== */
function initAmenitiesAccordion() {
  const grid = document.getElementById('amenitiesGrid');
  if (!grid) return;
  const cards = Array.from(grid.querySelectorAll('.amenity-card'));
  const filterBtns = document.querySelectorAll('.amenity-filter-btn');

  // Filter interaction
  if (filterBtns.length) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');

        // Update active filter button
        filterBtns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        // Clear any expanded card when changing filter
        cards.forEach(c => {
          c.classList.remove('is-expanded');
          c.setAttribute('aria-expanded', 'false');
        });

        // Filter cards smoothly
        cards.forEach(card => {
          const category = card.getAttribute('data-category');
          const matches = (filter === 'all' || category === filter);
          if (matches) {
            card.classList.remove('is-filtered-out');
          } else {
            card.classList.add('is-filtered-out');
          }
        });

        // Smooth scroll to start of accordion
        grid.scrollTo({ left: 0, behavior: 'smooth' });
      });
    });
  }

  // Click & Touch to expand interaction
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const isAlreadyExpanded = card.classList.contains('is-expanded');
      cards.forEach(c => {
        c.classList.remove('is-expanded');
        c.setAttribute('aria-expanded', 'false');
      });

      if (!isAlreadyExpanded) {
        card.classList.add('is-expanded');
        card.setAttribute('aria-expanded', 'true');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });

    // Keyboard navigation (Enter / Space)
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });

    // Desktop hover updates aria-expanded
    card.addEventListener('mouseenter', () => {
      card.setAttribute('aria-expanded', 'true');
    });
    card.addEventListener('mouseleave', () => {
      if (!card.classList.contains('is-expanded')) {
        card.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // When mouse leaves the grid on desktop, return all cards to original slim state
  grid.addEventListener('mouseleave', () => {
    cards.forEach(c => {
      c.classList.remove('is-expanded');
      c.setAttribute('aria-expanded', 'false');
    });
  });

  // Click outside to collapse expanded card
  document.addEventListener('click', (e) => {
    if (!grid.contains(e.target)) {
      cards.forEach(c => {
        c.classList.remove('is-expanded');
        c.setAttribute('aria-expanded', 'false');
      });
    }
  });
}

/* ==========================================================================
   5. THE 5 STARS OF GRAVITY (INTERACTIVE PILLARS)
   ========================================================================== */
const PILLAR_DATA = [
  {
    kicker: "PILLAR 01",
    headline: "Prime Kudasan Epicenter",
    paragraph: "Situated in Kudasan, Gandhinagar's most coveted residential precinct. Gravity places you at the nexus of GIFT City, Infocity, top-tier schools, premier healthcare centers, and seamless highway access to Ahmedabad.",
    bullets: [
      "Minutes from GIFT City SEZ & Financial District",
      "Seamless connectivity to SG Highway & Ahmedabad Airport",
      "Peaceful, tree-lined residential surroundings",
      "High capital appreciation zone in Gandhinagar"
    ],
    image: "/images/gravity-hero.jpg"
  },
  {
    kicker: "PILLAR 02",
    headline: "Architectural Excellence & Design",
    paragraph: "Crafted with warm travertine stone, bronze louvers, and expansive cantilevered balconies. Gravity embodies a contemporary Mediterranean aesthetic that invites natural daylight, creates gentle cross-ventilation, and exudes understated elegance.",
    bullets: [
      "Warm travertine limestone & floor-to-ceiling glass facade",
      "Expansive cantilevered sky decks with panoramic city views",
      "Double-height grand entrance lobby & concierge foyer",
      "Vastu-compliant layouts with optimal natural daylight"
    ],
    image: "/images/residence-3bhk.jpg"
  },
  {
    kicker: "PILLAR 03",
    headline: "15+ Curated Lifestyle Amenities",
    paragraph: "A comprehensive ecosystem of leisure, health, and social spaces. Enjoy a temperature-controlled swimming pool, a fully equipped gym, private banquet hall, artisanal coffee lounge, and lush landscaped botanical walkways.",
    bullets: [
      "Heated azure swimming pool with sunken cabanas",
      "Equipped gym, yoga deck & multi-sport turf court",
      "Private celebration banquet hall & indoor games lounge",
      "24/7 security cabin with digital CCTV network"
    ],
    image: "/images/penthouse-4bhk.jpg"
  },
  {
    kicker: "PILLAR 04",
    headline: "Intelligent 2700 Sq. Ft. Spaces",
    paragraph: "Spanning 2700 Sq. Ft. (Carpet Area & Net Area), our residences are proportioned with generous spatial luxury. Thoughtful separation between social lounges and private bedrooms ensures uncompromised comfort for multigenerational families.",
    bullets: [
      "2700 Sq. Ft. expansive spatial layout (Carpet & Net Area)",
      "Imported Italian marble flooring throughout living areas",
      "Dual panoramic balconies with landscaped planter boxes",
      "Dedicated powder room, utility wash yard & staff quarters"
    ],
    image: "/images/the-grassland.jpg"
  },
  {
    kicker: "PILLAR 05",
    headline: "High-Value Pre-Launch Investment",
    paragraph: "Positioned at an attractive pre-launch entry price of 1.25Cr, Gravity offers investors and discerning homeowners an exceptional value proposition with rapid capital growth potential in Kudasan's high-demand corridor.",
    bullets: [
      "Pre-launch investment entry starting at ₹ 1.25 Cr*",
      "Backed by Nakshatra Group's 30+ year delivery track record",
      "Surging rental yield driven by GIFT City professionals",
      "Flexible, transparent milestone-based payment milestones"
    ],
    image: "/images/corporate-suites.jpg"
  }
];

function initPillars() {
  const starBtns = document.querySelectorAll('.constellation-star-btn');
  const kicker = document.getElementById('pillarKicker');
  const miniStarsContainer = document.getElementById('pillarMiniStars');
  const headline = document.getElementById('pillarHeadline');
  const paragraph = document.getElementById('pillarParagraph');
  const bullets = document.getElementById('pillarBullets');
  const img = document.getElementById('pillarImage');
  const displayCard = document.getElementById('pillarDisplayCard');
  const glowEl = document.getElementById('pillarCardGlow');
  const section = document.getElementById('five-stars');

  if (!starBtns.length || !headline) return;

  const starLines = [
    document.getElementById('constLine1'),
    document.getElementById('constLine2'),
    document.getElementById('constLine3'),
    document.getElementById('constLine4')
  ];

  const starPercentages = [10, 30, 50, 70, 90];
  let currentActiveIdx = 0;
  let autoLitDone = false;
  let autoLightTimeouts = [];

  function cancelAutoLight() {
    if (autoLightTimeouts.length) {
      autoLightTimeouts.forEach(t => clearTimeout(t));
      autoLightTimeouts = [];
    }
  }

  function renderMiniStars(selectedIdx) {
    if (!miniStarsContainer) return;
    const numFilled = selectedIdx + 1;
    let html = '';
    for (let i = 0; i < 5; i++) {
      const isFilled = i < numFilled;
      const fill = isFilled ? '#b79a67' : 'none';
      const stroke = isFilled ? '#cfb88e' : 'rgba(183, 154, 103, 0.32)';
      const delay = (i * 0.08).toFixed(2);
      html += `
        <span class="mini-star-item" style="animation-delay: ${delay}s">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="${fill}" stroke="${stroke}" stroke-width="1.5">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
        </span>
      `;
    }
    miniStarsContainer.innerHTML = html;
    miniStarsContainer.setAttribute('aria-label', `Rating: ${numFilled} of 5 stars`);
  }

  function updateVisualStars(targetIdx) {
    starBtns.forEach((btn, i) => {
      const isSelected = i === targetIdx;
      const isLit = i <= targetIdx;

      btn.classList.toggle('active', isSelected);
      btn.classList.toggle('is-lit', isLit);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    starLines.forEach((line, lineIdx) => {
      if (line) {
        line.classList.toggle('active', lineIdx < targetIdx);
      }
    });

    if (glowEl && starPercentages[targetIdx] !== undefined) {
      glowEl.style.left = `${starPercentages[targetIdx]}%`;
    }
  }

  function selectPillar(idx, replayAnimations = true) {
    const data = PILLAR_DATA[idx];
    if (!data) return;

    currentActiveIdx = idx;
    updateVisualStars(idx);

    if (displayCard) {
      displayCard.style.opacity = '0.6';
    }

    setTimeout(() => {
      if (kicker) kicker.textContent = data.kicker;
      renderMiniStars(idx);

      if (headline) {
        headline.textContent = data.headline;
        if (replayAnimations) {
          headline.classList.remove('animate-in');
          void headline.offsetWidth;
          headline.classList.add('animate-in');
        }
      }

      if (paragraph) {
        paragraph.textContent = data.paragraph;
        if (replayAnimations) {
          paragraph.classList.remove('animate-in');
          void paragraph.offsetWidth;
          paragraph.classList.add('animate-in');
        }
      }

      if (bullets) {
        bullets.innerHTML = data.bullets.map((b, bIdx) => {
          const delay = (0.35 + bIdx * 0.1).toFixed(2);
          const animClass = replayAnimations ? 'animate-in' : '';
          return `<li class="${animClass}" style="animation-delay: ${delay}s">${b}</li>`;
        }).join('');
      }

      if (img) {
        img.src = data.image;
        if (replayAnimations) {
          img.classList.remove('animate-in');
          void img.offsetWidth;
          img.classList.add('animate-in');
        }
      }

      if (displayCard) {
        displayCard.style.opacity = '1';
      }
    }, 120);
  }

  // Click & keyboard handlers
  starBtns.forEach((btn, btnIdx) => {
    btn.addEventListener('click', () => {
      cancelAutoLight();
      autoLitDone = true;
      selectPillar(btnIdx, true);
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        cancelAutoLight();
        autoLitDone = true;
        const nextIdx = (currentActiveIdx + 1) % starBtns.length;
        starBtns[nextIdx].focus();
        selectPillar(nextIdx, true);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        cancelAutoLight();
        autoLitDone = true;
        const prevIdx = (currentActiveIdx - 1 + starBtns.length) % starBtns.length;
        starBtns[prevIdx].focus();
        selectPillar(prevIdx, true);
      }
    });
  });

  // Auto-light stars 1 to 5 once on first scroll into view
  if (section && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !autoLitDone) {
          autoLitDone = true;
          observer.unobserve(entry.target);

          // Sequence from 1 to 5, then return to star 1
          const delays = [350, 700, 1050, 1400];
          delays.forEach((delay, step) => {
            const t = setTimeout(() => {
              updateVisualStars(step + 1);
            }, delay);
            autoLightTimeouts.push(t);
          });

          // Return to star 1 with full animation replay
          const finalT = setTimeout(() => {
            selectPillar(0, true);
          }, 1900);
          autoLightTimeouts.push(finalT);
        }
      });
    }, { threshold: 0.35 });

    observer.observe(section);
  }
}

/* ==========================================================================
   5B. TIMELINE CONTROLS
   ========================================================================== */
function initTimelineControls() {
  const container = document.getElementById('timelineContainer');
  const prevBtn = document.getElementById('timelinePrevBtn');
  const nextBtn = document.getElementById('timelineNextBtn');

  if (!container) return;

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      container.scrollBy({ left: -340, behavior: 'smooth' });
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      container.scrollBy({ left: 340, behavior: 'smooth' });
    });
  }

  // Mouse drag to scroll
  let isDown = false;
  let startX;
  let scrollLeft;

  container.addEventListener('mousedown', (e) => {
    isDown = true;
    container.style.cursor = 'grabbing';
    startX = e.pageX - container.offsetLeft;
    scrollLeft = container.scrollLeft;
  });

  container.addEventListener('mouseleave', () => {
    isDown = false;
    container.style.cursor = 'grab';
  });

  container.addEventListener('mouseup', () => {
    isDown = false;
    container.style.cursor = 'grab';
  });

  container.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - container.offsetLeft;
    const walk = (x - startX) * 1.5;
    container.scrollLeft = scrollLeft - walk;
  });
}

/* ==========================================================================
   6. GRAVITY INVESTMENT ESTIMATOR (EMI CALCULATOR)
   ========================================================================== */
function initCalculator() {
  const propSlider = document.getElementById('calcPropValue');
  const dpSlider = document.getElementById('calcDownPayment');
  const rateSlider = document.getElementById('calcInterestRate');
  const tenureSlider = document.getElementById('calcTenure');

  const valPropDisplay = document.getElementById('valPropValueDisplay');
  const valDpDisplay = document.getElementById('valDownPaymentDisplay');
  const valRateDisplay = document.getElementById('valInterestRateDisplay');
  const valTenureDisplay = document.getElementById('valTenureDisplay');

  const emiResult = document.getElementById('calcEmiResult');
  const principalResult = document.getElementById('calcLoanPrincipal');
  const interestResult = document.getElementById('calcTotalInterest');
  const totalResult = document.getElementById('calcTotalAmount');
  const donutSegment = document.getElementById('calcDonutSegment');
  const calcInquireBtn = document.getElementById('calcInquireBtn');

  if (!propSlider) return;

  function formatIndianCurrency(num) {
    return '₹ ' + Math.round(num).toLocaleString('en-IN');
  }

  function updateCalculations() {
    const propVal = parseFloat(propSlider.value);
    const dpPercent = parseFloat(dpSlider.value);
    const annualRate = parseFloat(rateSlider.value);
    const tenureYears = parseFloat(tenureSlider.value);

    // Down payment & loan principal
    const dpAmount = (propVal * dpPercent) / 100;
    const loanPrincipal = propVal - dpAmount;

    // Monthly interest & months
    const monthlyRate = annualRate / 12 / 100;
    const totalMonths = tenureYears * 12;

    // EMI formula: P * r * (1+r)^n / ((1+r)^n - 1)
    let monthlyEmi = 0;
    if (monthlyRate > 0) {
      const factor = Math.pow(1 + monthlyRate, totalMonths);
      monthlyEmi = (loanPrincipal * monthlyRate * factor) / (factor - 1);
    } else {
      monthlyEmi = loanPrincipal / totalMonths;
    }

    const totalPayable = monthlyEmi * totalMonths;
    const totalInterest = totalPayable - loanPrincipal;

    // Update displays
    valPropDisplay.textContent = formatIndianCurrency(propVal);
    valDpDisplay.textContent = `${dpPercent}% (${formatIndianCurrency(dpAmount)})`;
    valRateDisplay.textContent = `${annualRate.toFixed(2)}%`;
    valTenureDisplay.textContent = `${tenureYears} Years`;

    emiResult.textContent = formatIndianCurrency(monthlyEmi);
    principalResult.textContent = formatIndianCurrency(loanPrincipal);
    interestResult.textContent = formatIndianCurrency(totalInterest);
    totalResult.textContent = formatIndianCurrency(totalPayable);

    // Update donut chart
    // Total circumference for r=40 is 2 * PI * 40 ≈ 251.3
    if (donutSegment && totalPayable > 0) {
      const circ = 251.3;
      const principalRatio = loanPrincipal / totalPayable;
      const offset = circ * (1 - principalRatio);
      donutSegment.style.strokeDasharray = `${circ}`;
      donutSegment.style.strokeDashoffset = `${offset}`;
    }
  }

  [propSlider, dpSlider, rateSlider, tenureSlider].forEach(slider => {
    slider.addEventListener('input', updateCalculations);
  });

  updateCalculations();

  if (calcInquireBtn) {
    calcInquireBtn.addEventListener('click', () => {
      openVipModal('Investment Consultation');
    });
  }
}

/* ==========================================================================
   7. VIP ACCESS MODAL
   ========================================================================== */
function initVipModal() {
  const modal = document.getElementById('vipModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const form = document.getElementById('modalInquiryForm');
  const headerBtn = document.getElementById('headerInquireBtn');
  const heroBtn = document.getElementById('heroInquireBtn');

  if (!modal) return;

  window.openVipModal = function(interestType) {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (interestType) {
      const radios = document.querySelectorAll('input[name="modalInterest"]');
      radios.forEach(radio => {
        if (radio.value.toLowerCase().includes(interestType.toLowerCase())) {
          radio.checked = true;
        }
      });
    }
  };

  window.closeVipModal = function() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  if (headerBtn) headerBtn.addEventListener('click', () => openVipModal());
  if (heroBtn) heroBtn.addEventListener('click', () => openVipModal());
  if (closeBtn) closeBtn.addEventListener('click', closeVipModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeVipModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeVipModal();
    }
  });

  // Modal Form Submission with Validation
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('modalName');
      const phoneInput = document.getElementById('modalPhone');
      const nameError = document.getElementById('modalNameError');
      const phoneError = document.getElementById('modalPhoneError');
      const submitBtn = document.getElementById('modalSubmitBtn');
      const submitText = submitBtn.querySelector('.btn-submit-text');
      const submitLoading = submitBtn.querySelector('.btn-submit-loading');
      const successScreen = document.getElementById('modalSuccessScreen');

      let valid = true;

      if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
        nameError.textContent = 'Please enter your full name.';
        valid = false;
      } else {
        nameError.textContent = '';
      }

      const phoneVal = phoneInput.value.trim().replace(/\D/g, '');
      if (!phoneVal || phoneVal.length < 10) {
        phoneError.textContent = 'Please enter a valid 10-digit mobile number.';
        valid = false;
      } else {
        phoneError.textContent = '';
      }

      if (!valid) return;

      submitText.style.display = 'none';
      submitLoading.style.display = 'inline-flex';
      submitBtn.disabled = true;

      // Simulate network request
      setTimeout(() => {
        submitLoading.style.display = 'none';
        submitText.style.display = 'inline-flex';
        submitBtn.disabled = false;
        form.style.display = 'none';
        if (successScreen) successScreen.style.display = 'block';
      }, 700);
    });
  }
}

/* ==========================================================================
   8. INLINE INQUIRY FORM
   ========================================================================== */
function initInlineForm() {
  const form = document.getElementById('inlineInquiryForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nameInput = document.getElementById('inlineName');
    const phoneInput = document.getElementById('inlinePhone');
    const nameError = document.getElementById('inlineNameError');
    const phoneError = document.getElementById('inlinePhoneError');
    const submitBtn = document.getElementById('inlineSubmitBtn');
    const btnText = submitBtn.querySelector('.btn-text');
    const btnLoader = submitBtn.querySelector('.btn-loader');
    const successMsg = document.getElementById('inlineSuccessMsg');

    let valid = true;

    if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
      nameError.textContent = 'Please enter your name.';
      valid = false;
    } else {
      nameError.textContent = '';
    }

    const phoneVal = phoneInput.value.trim().replace(/\D/g, '');
    if (!phoneVal || phoneVal.length < 10) {
      phoneError.textContent = 'Please enter a valid 10-digit mobile number.';
      valid = false;
    } else {
      phoneError.textContent = '';
    }

    if (!valid) return;

    btnText.style.display = 'none';
    btnLoader.style.display = 'inline';
    submitBtn.disabled = true;

    setTimeout(() => {
      btnLoader.style.display = 'none';
      btnText.style.display = 'inline';
      submitBtn.disabled = false;
      nameInput.value = '';
      phoneInput.value = '';
      const emailInput = document.getElementById('inlineEmail');
      if (emailInput) emailInput.value = '';
      if (successMsg) {
        successMsg.style.display = 'flex';
        setTimeout(() => {
          successMsg.style.display = 'none';
        }, 8000);
      }
    }, 600);
  });
}

/* ==========================================================================
   9. SCROLL REVEAL ANIMATIONS (INTERSECTION OBSERVER)
   ========================================================================== */
function initScrollAnimations() {
  const allElements = document.querySelectorAll('[data-scroll-reveal], [data-fade-in], [data-reveal-image]');
  const revealElements = Array.from(allElements).filter(el => !el.closest('#hero'));
  if (!revealElements.length) return;

  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -60px 0px',
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        obs.unobserve(entry.target);
      }
    });
  }, observerOptions);

  revealElements.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity 0.8s cubic-bezier(0.25, 1, 0.5, 1), transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    observer.observe(el);
  });

  // Dynamic reveal class
  const style = document.createElement('style');
  style.textContent = `
    .revealed {
      opacity: 1 !important;
      transform: translateY(0) !important;
    }
  `;
  document.head.appendChild(style);
}
