import { getCompareIds } from './storage.js';

export function initNavigation() {
  const burger = document.getElementById('burger-btn');
  const nav = document.getElementById('site-nav');

  if (burger && nav) {
    const closeMenu = () => {
      nav.classList.remove('site-nav--open');
      burger.classList.remove('burger-btn--open');
      burger.setAttribute('aria-expanded', 'false');
    };

    burger.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('site-nav--open');
      burger.classList.toggle('burger-btn--open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (event) => {
      if (!nav.classList.contains('site-nav--open')) return;
      if (!nav.contains(event.target) && !burger.contains(event.target)) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  updateCompareBadge();
  window.addEventListener('comparechange', updateCompareBadge);

  const scrollTopBtn = document.getElementById('scroll-top-btn');
  if (scrollTopBtn) {
    const onScroll = () => {
      scrollTopBtn.classList.toggle('scroll-top--visible', window.scrollY > 320);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    onScroll();
  }

  initScrollReveal();
}

export function initScrollReveal() {
  if (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !('IntersectionObserver' in window)
  ) {
    return;
  }

  const targets = document.querySelectorAll('.o-section, .card, .case-card, .cap-board, .explorer');
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('t-reveal--visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.05, rootMargin: '0px 0px -24px 0px' }
  );

  targets.forEach((el, idx) => {
    const rect = el.getBoundingClientRect();
    if (rect.top > window.innerHeight * 0.92) {
      el.classList.add('t-reveal');
      el.style.setProperty('--reveal-delay', `${(idx % 4) * 60}ms`);
      observer.observe(el);
    }
  });
}

export function updateCompareBadge() {
  const badge = document.getElementById('nav-compare-badge');
  if (!badge) return;
  const count = getCompareIds().length;
  badge.textContent = String(count);
  badge.setAttribute('aria-label', `В сравнении: ${count}`);
}
