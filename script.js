/* Hakim landing page — interactions */
(() => {
  const header = document.getElementById('siteHeader');
  const menuToggle = document.getElementById('menuToggle');
  const mobileMenu = document.getElementById('mobileMenu');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header state
  const setHeaderState = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  setHeaderState();
  window.addEventListener('scroll', setHeaderState, { passive: true });

  // Mobile menu
  const closeMenu = () => {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open menu');
    mobileMenu.classList.remove('is-open');
  };

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      if (isOpen) {
        closeMenu();
      } else {
        menuToggle.setAttribute('aria-expanded', 'true');
        menuToggle.setAttribute('aria-label', 'Close menu');
        mobileMenu.classList.add('is-open');
      }
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', (event) => {
      if (!mobileMenu.classList.contains('is-open')) return;
      if (mobileMenu.contains(event.target) || menuToggle.contains(event.target)) return;
      closeMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        closeMenu();
        menuToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1100) closeMenu();
    });

    window.addEventListener('scroll', () => {
      if (mobileMenu.classList.contains('is-open')) closeMenu();
    }, { passive: true });
  }

  // Scroll reveals
  const revealItems = document.querySelectorAll('[data-reveal]');
  revealItems.forEach((el) => {
    const delay = Number(el.getAttribute('data-delay') || 0);
    el.style.setProperty('--reveal-delay', `${delay * 90}ms`);
  });

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-in'));
  }

  // Medical case accordion
  const caseItems = Array.from(document.querySelectorAll('.case-item'));
  caseItems.forEach((item) => {
    const button = item.querySelector('.case-item-btn');
    if (!button) return;

    button.addEventListener('click', () => {
      const wasOpen = item.classList.contains('is-open');
      caseItems.forEach((other) => {
        other.classList.remove('is-open');
        const otherButton = other.querySelector('.case-item-btn');
        if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
        const otherPanel = other.querySelector('.case-panel');
        if (otherPanel) otherPanel.setAttribute('aria-hidden', 'true');
      });
      if (!wasOpen) {
        item.classList.add('is-open');
        button.setAttribute('aria-expanded', 'true');
        const panel = item.querySelector('.case-panel');
        if (panel) panel.setAttribute('aria-hidden', 'false');
      }
    });
  });

  // FAQ — keep one answer open where the native name attribute is unsupported
  const faqItems = Array.from(document.querySelectorAll('.faq-item'));
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  // Account dialog
  const authModal = document.getElementById('authModal');
  const authCard = authModal ? authModal.querySelector('.auth-card') : null;
  const authFormWrap = document.getElementById('authFormWrap');
  const authForm = document.getElementById('authForm');
  const authSuccess = document.getElementById('authSuccess');
  const authSuccessTitle = document.getElementById('authSuccessTitle');
  const authSuccessCopy = document.getElementById('authSuccessCopy');
  const authTitle = document.getElementById('authTitle');
  const authSub = document.getElementById('authSub');
  const authNameField = document.getElementById('authNameField');
  const authName = document.getElementById('authName');
  const authEmail = document.getElementById('authEmail');
  const authPassword = document.getElementById('authPassword');
  const authSubmitText = document.getElementById('authSubmitText');
  const authSwitchText = document.getElementById('authSwitchText');
  const authSwitch = document.getElementById('authSwitch');

  let authMode = 'signup';
  let authReturnFocus = null;
  const pageShells = [header, document.getElementById('main'), document.querySelector('.footer')].filter(Boolean);

  const focusAuthField = () => {
    const target = authMode === 'signup' ? authName : authEmail;
    if (target && !target.hidden) target.focus();
  };

  const setAuthMode = (mode) => {
    if (!authModal) return;
    authMode = mode === 'signin' ? 'signin' : 'signup';
    const isSignup = authMode === 'signup';

    authForm.reset();
    authFormWrap.hidden = false;
    authSuccess.hidden = true;
    authNameField.hidden = !isSignup;
    authName.disabled = !isSignup;
    authName.required = isSignup;
    authTitle.textContent = isSignup ? 'Create your Hakim account' : 'Welcome back';
    authSub.textContent = isSignup
      ? 'One account for every appointment, prescription, test, and follow-up.'
      : 'Sign in to pick up where your care left off.';
    authSubmitText.textContent = isSignup ? 'Create account' : 'Sign in';
    authSwitchText.textContent = isSignup ? 'Already have an account?' : 'New to Hakim?';
    authSwitch.textContent = isSignup ? 'Sign in' : 'Create an account';
    authPassword.setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    authCard.setAttribute('aria-labelledby', 'authTitle');
    authCard.setAttribute('aria-describedby', 'authSub');
  };

  const openAuth = (mode, trigger) => {
    if (!authModal) return;
    authReturnFocus = trigger;
    if (trigger && mobileMenu && mobileMenu.contains(trigger)) authReturnFocus = menuToggle;
    setAuthMode(mode);
    authModal.inert = false;
    pageShells.forEach((el) => { el.inert = true; });
    authModal.classList.add('is-open');
    document.body.classList.add('auth-open');
    window.setTimeout(focusAuthField, 180);
  };

  const closeAuth = () => {
    if (!authModal || !authModal.classList.contains('is-open')) return;
    authModal.classList.remove('is-open');
    authModal.inert = true;
    pageShells.forEach((el) => { el.inert = false; });
    document.body.classList.remove('auth-open');
    if (authReturnFocus && typeof authReturnFocus.focus === 'function') {
      authReturnFocus.focus({ preventScroll: true });
    }
  };

  if (authModal) {
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-auth-open]');
      if (trigger) {
        event.preventDefault();
        openAuth(trigger.getAttribute('data-auth-open'), trigger);
        return;
      }
      const closer = event.target.closest('[data-auth-close]');
      if (closer) {
        event.preventDefault();
        closeAuth();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!authModal.classList.contains('is-open')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeAuth();
        return;
      }
      if (event.key !== 'Tab' || !authCard) return;

      const focusable = Array.from(authCard.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href]'))
        .filter((el) => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    authSwitch.addEventListener('click', () => {
      setAuthMode(authMode === 'signup' ? 'signin' : 'signup');
      window.setTimeout(focusAuthField, 40);
    });

    authForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!authForm.reportValidity()) return;

      const isSignup = authMode === 'signup';
      const email = authEmail.value.trim();

      authFormWrap.hidden = true;
      authSuccess.hidden = false;
      authSuccessTitle.textContent = isSignup ? 'You\u2019re on your way.' : 'Welcome back.';
      authSuccessCopy.textContent = isSignup
        ? `In the live portal, we\u2019d send a confirmation link to ${email}. For this preview, step into Lina\u2019s dashboard.`
        : 'You\u2019re signed in. For this preview, step into Lina\u2019s patient dashboard.';
      authCard.setAttribute('aria-labelledby', 'authSuccessTitle');
      authCard.removeAttribute('aria-describedby');
      authSuccessTitle.focus({ preventScroll: true });
    });
  }

  // Footer year
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
