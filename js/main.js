/**
 * PSE Landing Page – main.js
 * Handles: Hero dual-axis slider, Logo ticker, School card slider,
 *          Exhibition slider, Mobile nav, Form validation, Footer year
 * Accessibility: ARIA live regions, keyboard nav, prefers-reduced-motion
 */

'use strict';

/* ============================================================
   UTILITY
============================================================ */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ============================================================
   1. MOBILE NAVIGATION
============================================================ */
function initMobileNav() {
  const toggle = $('.site-nav__toggle');
  const navList = $('.site-nav__list');
  if (!toggle || !navList) return;

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    navList.classList.toggle('is-open', !expanded);
    document.body.style.overflow = expanded ? '' : 'hidden';
  });

  // Close on nav link click
  $$('.site-nav__link', navList).forEach(link => {
    link.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', 'false');
      navList.classList.remove('is-open');
      document.body.style.overflow = '';
    });
  });

  // Close on outside click
  document.addEventListener('click', e => {
    if (!navList.contains(e.target) && !toggle.contains(e.target)) {
      toggle.setAttribute('aria-expanded', 'false');
      navList.classList.remove('is-open');
      document.body.style.overflow = '';
    }
  });

  // Keyboard: Escape closes
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navList.classList.contains('is-open')) {
      toggle.setAttribute('aria-expanded', 'false');
      navList.classList.remove('is-open');
      document.body.style.overflow = '';
      toggle.focus();
    }
  });
}


/* ============================================================
   2. HERO DUAL-AXIS SLIDER
   Horizontal: swipe / prev+next / dots / auto-play
   Vertical:   Up/Down buttons (navigate between slide groups if > 5)
============================================================ */
function initHeroSlider() {
  const track      = $('#hero-track');
  const prevBtn    = $('#hero-prev');
  const nextBtn    = $('#hero-next');
  const pauseBtn   = $('#hero-pause');
  const dotsWrap   = $('#hero-dots');
  const progressBar = $('#hero-progress-bar');
  const upBtn      = $('#hero-up');
  const downBtn    = $('#hero-down');

  if (!track) return;

  const slides      = $$('.hero__slide', track);
  const total       = slides.length;
  let current       = 0;
  let isPlaying     = !prefersReducedMotion();
  let autoTimer     = null;
  const INTERVAL    = 5000;

  // --- Build dots ---
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'hero__dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    dot.setAttribute('aria-controls', `hero-slide-${i}`);
    slides[i].id = `hero-slide-${i}`;
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });

  function updateSlider(idx) {
    slides.forEach((slide, i) => {
      const active = i === idx;
      slide.setAttribute('aria-hidden', String(!active));
      slide.style.visibility = active ? 'visible' : 'hidden';
    });
    track.style.transform = `translateX(-${idx * 100}%)`;

    const dots = $$('.hero__dot', dotsWrap);
    dots.forEach((dot, i) => {
      const sel = i === idx;
      dot.classList.toggle('hero__dot--active', sel);
      dot.setAttribute('aria-selected', String(sel));
    });

    // Announce to screen readers
    track.setAttribute('aria-label', `Slide ${idx + 1} of ${total}`);

    // Reset progress bar
    if (progressBar) {
      progressBar.style.transition = 'none';
      progressBar.style.width = '0%';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (isPlaying && !prefersReducedMotion()) {
            progressBar.style.transition = `width ${INTERVAL}ms linear`;
            progressBar.style.width = '100%';
          }
        });
      });
    }
  }

  function goTo(idx) {
    current = (idx + total) % total;
    updateSlider(current);
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  function startAutoPlay() {
    if (prefersReducedMotion()) return;
    clearInterval(autoTimer);
    autoTimer = setInterval(next, INTERVAL);
    isPlaying = true;
    if (progressBar) {
      progressBar.style.transition = `width ${INTERVAL}ms linear`;
      progressBar.style.width = '100%';
    }
  }

  function stopAutoPlay() {
    clearInterval(autoTimer);
    isPlaying = false;
    if (progressBar) {
      progressBar.style.transition = 'none';
      progressBar.style.width = '0%';
    }
  }

  // Pause/play button
  pauseBtn && pauseBtn.addEventListener('click', () => {
    const paused = pauseBtn.getAttribute('aria-pressed') === 'true';
    if (paused) {
      pauseBtn.setAttribute('aria-pressed', 'false');
      pauseBtn.setAttribute('aria-label', 'Pause auto-play');
      pauseBtn.querySelector('.icon-pause').style.display = '';
      pauseBtn.querySelector('.icon-play').style.display = 'none';
      startAutoPlay();
    } else {
      pauseBtn.setAttribute('aria-pressed', 'true');
      pauseBtn.setAttribute('aria-label', 'Resume auto-play');
      pauseBtn.querySelector('.icon-pause').style.display = 'none';
      pauseBtn.querySelector('.icon-play').style.display = '';
      stopAutoPlay();
    }
  });

  prevBtn && prevBtn.addEventListener('click', () => { prev(); resetTimer(); });
  nextBtn && nextBtn.addEventListener('click', () => { next(); resetTimer(); });

  function resetTimer() {
    if (isPlaying) { stopAutoPlay(); startAutoPlay(); }
  }

  // Pause on hover
  const heroSection = $('.hero');
  heroSection && heroSection.addEventListener('mouseenter', () => {
    if (isPlaying) { clearInterval(autoTimer); }
  });
  heroSection && heroSection.addEventListener('mouseleave', () => {
    if (isPlaying) startAutoPlay();
  });

  // Keyboard navigation
  heroSection && heroSection.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { prev(); resetTimer(); }
    if (e.key === 'ArrowRight') { next(); resetTimer(); }
  });

  // Touch / swipe (horizontal)
  let touchStartX = 0;
  let touchStartY = 0;
  let isDragging  = false;

  const outer = $('.hero__track-outer');
  outer && outer.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    isDragging  = true;
  }, { passive: true });

  outer && outer.addEventListener('touchend', e => {
    if (!isDragging) return;
    isDragging = false;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      dx < 0 ? next() : prev();
      resetTimer();
    }
  }, { passive: true });

  // Vertical nav (group traversal — wraps at ends)
  upBtn  && upBtn.addEventListener('click',  () => { prev(); resetTimer(); });
  downBtn && downBtn.addEventListener('click', () => { next(); resetTimer(); });

  // Init
  updateSlider(0);
  if (!prefersReducedMotion()) startAutoPlay();
}


/* ============================================================
   3. SCHOOL CARD SLIDER (mobile only)
============================================================ */
function initSchoolSlider() {
  const track    = $('#school-track');
  const dotsWrap = $('#school-dots');
  const prevBtn  = $('#school-prev');
  const nextBtn  = $('#school-next');

  if (!track) return;

  const cards  = $$('.school-card', track);
  const total  = cards.length;
  let current  = 0;
  let isMobile = false;

  function buildDots() {
    dotsWrap.innerHTML = '';
    cards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'choose-school__dot' + (i === 0 ? ' choose-school__dot--active' : '');
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `School category ${i + 1}`);
      dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      dot.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(dot);
    });
  }

  function updateDots() {
    $$('.choose-school__dot', dotsWrap).forEach((dot, i) => {
      const active = i === current;
      dot.classList.toggle('choose-school__dot--active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  }

  function goTo(idx) {
    current = (idx + total) % total;
    if (isMobile) {
      const cardW = cards[0].offsetWidth + 24; // gap
      track.style.transform = `translateX(-${current * cardW}px)`;
    }
    cards.forEach((c, i) => c.setAttribute('aria-hidden', i !== current ? 'true' : 'false'));
    updateDots();
  }

  prevBtn && prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn && nextBtn.addEventListener('click', () => goTo(current + 1));

  // Touch
  let touchStartX = 0;
  track.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) dx < 0 ? goTo(current + 1) : goTo(current - 1);
  }, { passive: true });

  function checkBreakpoint() {
    const mobile = window.innerWidth < 768;
    if (mobile !== isMobile) {
      isMobile = mobile;
      if (mobile) {
        buildDots();
        track.style.display = 'flex';
        goTo(0);
      } else {
        track.style.transform = '';
        track.style.display = '';
        cards.forEach(c => c.removeAttribute('aria-hidden'));
        dotsWrap.innerHTML = '';
      }
    }
  }

  checkBreakpoint();
  window.addEventListener('resize', checkBreakpoint);
}


/* ============================================================
   4. EXHIBITION SLIDER
============================================================ */
function initExhibitionSlider() {
  const track    = $('#exhibition-track');
  const dotsWrap = $('#exhibition-dots');
  const prevBtn  = $('#exhibition-prev');
  const nextBtn  = $('#exhibition-next');

  if (!track) return;

  const cards      = $$('.exhibition__card', track);
  const total      = cards.length;
  let current      = 0;
  let isPlaying    = !prefersReducedMotion();
  let autoTimer    = null;
  const INTERVAL   = 4500;

  function getSlidesPerView() {
    if (window.innerWidth < 768)  return 1;
    if (window.innerWidth < 1024) return 2;
    return 3;
  }

  function getMaxIndex() {
    return Math.max(0, total - getSlidesPerView());
  }

  function buildDots() {
    dotsWrap.innerHTML = '';
    const max = getMaxIndex();
    for (let i = 0; i <= max; i++) {
      const dot = document.createElement('button');
      dot.className = 'exhibition__dot' + (i === 0 ? ' exhibition__dot--active' : '');
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Exhibition highlights page ${i + 1}`);
      dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      dot.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(dot);
    }
  }

  function updateDots() {
    $$('.exhibition__dot', dotsWrap).forEach((dot, i) => {
      const active = i === current;
      dot.classList.toggle('exhibition__dot--active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  }

  function goTo(idx) {
    const max = getMaxIndex();
    current = Math.max(0, Math.min(idx, max));
    const cardW = cards[0].offsetWidth + 24;
    track.style.transform = `translateX(-${current * cardW}px)`;

    cards.forEach((c, i) => {
      const spv = getSlidesPerView();
      const visible = i >= current && i < current + spv;
      c.setAttribute('aria-hidden', String(!visible));
    });
    updateDots();
  }

  function next() {
    const max = getMaxIndex();
    goTo(current < max ? current + 1 : 0);
  }

  function startAutoPlay() {
    if (prefersReducedMotion()) return;
    clearInterval(autoTimer);
    autoTimer = setInterval(next, INTERVAL);
  }
  function stopAutoPlay() { clearInterval(autoTimer); }

  prevBtn && prevBtn.addEventListener('click', () => { goTo(current - 1); if (isPlaying) { stopAutoPlay(); startAutoPlay(); } });
  nextBtn && nextBtn.addEventListener('click', () => { goTo(current + 1); if (isPlaying) { stopAutoPlay(); startAutoPlay(); } });

  // Pause on hover
  const section = $('.exhibition');
  section && section.addEventListener('mouseenter', stopAutoPlay);
  section && section.addEventListener('mouseleave', () => { if (isPlaying) startAutoPlay(); });

  // Touch
  let touchStartX = 0;
  track.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) { dx < 0 ? next() : goTo(current - 1); }
  }, { passive: true });

  // Keyboard
  const exSlider = $('.exhibition__slider');
  exSlider && exSlider.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') goTo(current - 1);
    if (e.key === 'ArrowRight') next();
  });

  function init() {
    buildDots();
    goTo(0);
    if (!prefersReducedMotion()) startAutoPlay();
  }

  init();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      buildDots();
      goTo(0);
    }, 150);
  });
}


/* ============================================================
   5. LOGO TICKER ACCESSIBILITY
   Pause on focus (keyboard users tabbing through items)
============================================================ */
function initLogoTicker() {
  $$('.logos-ticker').forEach(ticker => {
    const track = ticker.querySelector('.logos-ticker__track');
    if (!track) return;

    ticker.addEventListener('focusin', () => {
      track.style.animationPlayState = 'paused';
    });
    ticker.addEventListener('focusout', () => {
      track.style.animationPlayState = '';
    });
  });
}


/* ============================================================
   6. FORM VALIDATION
============================================================ */
function initContactForm() {
  const form = $('.contact-form');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;

    // Clear previous errors
    $$('[aria-describedby^="err-"]', form).forEach(input => {
      const errId = input.getAttribute('aria-describedby');
      const errEl = document.getElementById(errId);
      if (errEl) errEl.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    });

    const required = $$('[required]', form);
    required.forEach(input => {
      if (!input.value.trim()) {
        markInvalid(input, 'This field is required.');
        valid = false;
      } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
        markInvalid(input, 'Please enter a valid email address.');
        valid = false;
      }
    });

    if (valid) {
      showSuccess(form);
    } else {
      // Focus first error
      const firstErr = form.querySelector('[aria-invalid="true"]');
      if (firstErr) firstErr.focus();
    }
  });

  function markInvalid(input, message) {
    const id = 'err-' + input.id;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', id);
    const msg = document.createElement('span');
    msg.id = id;
    msg.className = 'contact-form__error';
    msg.textContent = message;
    msg.style.cssText = 'display:block;font-size:0.75rem;color:#DC2626;margin-top:4px;';
    msg.setAttribute('role', 'alert');
    input.parentNode.appendChild(msg);
  }

  function showSuccess(form) {
    form.innerHTML = `
      <div style="text-align:center;padding:2rem;display:flex;flex-direction:column;align-items:center;gap:1rem;" role="status" aria-live="polite">
        <div style="width:60px;height:60px;border-radius:50%;background:rgba(201,168,76,0.15);border:2px solid #C9A84C;display:flex;align-items:center;justify-content:center;">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M6 14l6 6 10-12" stroke="#C9A84C" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <h3 style="font-family:'Playfair Display',serif;font-size:1.5rem;font-weight:700;color:#0D1B2A;">You're registered!</h3>
        <p style="font-size:0.875rem;color:#5C6F83;max-width:30ch;line-height:1.6;">We'll send your confirmation and event details to your email shortly.</p>
      </div>`;
  }
}


/* ============================================================
   7. SCROLL HEADER ELEVATION
============================================================ */
function initHeaderScroll() {
  const header = $('.site-header');
  if (!header) return;

  let lastY = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y > 60) {
      header.style.boxShadow = '0 4px 24px rgba(0,0,0,0.25)';
    } else {
      header.style.boxShadow = '';
    }
    lastY = y;
  }, { passive: true });
}


/* ============================================================
   8. SMOOTH SCROLL FOR ANCHOR LINKS
============================================================ */
function initSmoothScroll() {
  $$('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const id = anchor.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
        const top = target.getBoundingClientRect().top + window.scrollY - navH - 8;
        window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    });
  });
}


/* ============================================================
   9. FOOTER YEAR
============================================================ */
function initFooterYear() {
  const el = $('#footer-year');
  if (el) el.textContent = new Date().getFullYear();
}


/* ============================================================
   10. INTERSECTION OBSERVER – Fade-in sections
============================================================ */
function initScrollReveal() {
  if (prefersReducedMotion()) return;

  const style = document.createElement('style');
  style.textContent = `
    .js-reveal { opacity: 0; transform: translateY(24px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .js-reveal.is-visible { opacity: 1; transform: translateY(0); }
  `;
  document.head.appendChild(style);

  const targets = $$([
    '.school-card',
    '.exhibition__card',
    '.stats-section__item',
    '.logos-section__header',
    '.contact-section__content',
    '.contact-section__form-wrapper'
  ].join(','));

  targets.forEach((el, i) => {
    el.classList.add('js-reveal');
    el.style.transitionDelay = `${(i % 4) * 80}ms`;
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(el => observer.observe(el));
}


/* ============================================================
   INIT ALL
============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initHeroSlider();
  initSchoolSlider();
  initExhibitionSlider();
  initLogoTicker();
  initContactForm();
  initHeaderScroll();
  initSmoothScroll();
  initFooterYear();
  initScrollReveal();
});
