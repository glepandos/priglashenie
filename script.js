(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(pointer: fine)');
  const root = document.documentElement;
  const header = document.querySelector('header');
  const screens = [...document.querySelectorAll('.screen')];
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  let task = null;
  let frame = 0;

  function stopScroll() {
    cancelAnimationFrame(frame);
    frame = 0;
    task = null;
  }
  function position(surface) { return surface === window ? scrollY : surface.scrollTop; }
  function limit(surface) {
    return Math.max(0, surface === window
      ? document.documentElement.scrollHeight - innerHeight
      : surface.scrollHeight - surface.clientHeight);
  }
  function setPosition(surface, value) {
    if (surface === window) window.scrollTo(0, value);
    else surface.scrollTop = value;
  }
  function tick(now) {
    if (!task) return;
    const active = task;
    const current = active.current;
    active.target = Math.max(0, Math.min(limit(active.surface), active.target));
    const dt = Math.min(40, Math.max(1, now - active.last));
    active.last = now;
    const next = current + (active.target - current) * (1 - Math.exp(-dt / active.damping));
    if (Math.abs(active.target - next) < 1.1) {
      setPosition(active.surface, active.target);
      const done = active.done;
      stopScroll();
      if (done) done();
      return;
    }
    active.current = next;
    setPosition(active.surface, next);
    frame = requestAnimationFrame(tick);
  }
  function glide(surface, target, damping = 130, done) {
    stopScroll();
    const destination = Math.max(0, Math.min(limit(surface), target));
    if (reducedMotion.matches) {
      setPosition(surface, destination);
      if (done) done();
      return;
    }
    task = { surface, current: position(surface), target: destination, damping, done, last: performance.now() };
    frame = requestAnimationFrame(tick);
  }

  // Touch keeps the device's own momentum; wheel input receives a soft deceleration.
  window.addEventListener('wheel', event => {
    if (reducedMotion.matches || !finePointer.matches || event.ctrlKey || event.metaKey
      || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
    if (event.target.closest('input,textarea,select,[contenteditable="true"],[role="slider"]')) return;
    const unit = event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? innerHeight * 0.85 : 1;
    const delta = event.deltaY * unit;
    const body = event.target.closest('.screen-body');
    let surface = window;
    if (body && limit(body) > 2) {
      const currentTarget = task?.surface === body ? task.target : body.scrollTop;
      if ((delta > 0 && currentTarget < limit(body) - 1) || (delta < 0 && currentTarget > 1)) surface = body;
    }
    const start = task?.surface === surface ? task.target : position(surface);
    const destination = Math.max(0, Math.min(limit(surface), start + delta));
    if (Math.abs(destination - position(surface)) < 0.5) return;
    event.preventDefault();
    glide(surface, destination, 105);
  }, { passive: false });
  ['pointerdown', 'touchstart', 'keydown'].forEach(type => {
    window.addEventListener(type, stopScroll, { passive: true });
  });
  reducedMotion.addEventListener('change', () => {
    stopScroll();
    if (reducedMotion.matches) {
      document.querySelectorAll('.reveal-pending').forEach(element => element.classList.remove('reveal-pending'));
      document.getAnimations().forEach(animation => animation.finish());
    }
  });
  root.classList.add('motion-ready');

  function focusSection(section) {
    section.setAttribute('tabindex', '-1');
    section.focus({ preventScroll: true });
  }
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const id = anchor.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    const headerHeight = header?.getBoundingClientRect().height || 0;
    const top = target.getBoundingClientRect().top + scrollY - headerHeight;
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    glide(window, top, 175, () => focusSection(target));
  });

  function updateLayout() {
    root.style.setProperty('--header-height', `${Math.ceil(header?.getBoundingClientRect().height || 0)}px`);
    screens.forEach(section => {
      const body = section.querySelector('.screen-body');
      section.classList.toggle('has-overflow', body.scrollHeight > body.clientHeight + 4);
    });
  }
  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(updateLayout);
    if (header) resize.observe(header);
    screens.forEach(section => resize.observe(section.querySelector('.screen-body')));
  }
  window.addEventListener('resize', updateLayout, { passive: true });
  window.addEventListener('load', updateLayout, { once: true });
  if (document.fonts) document.fonts.ready.then(updateLayout);
  updateLayout();

  function selectDay(tab) {
    tabs.forEach(item => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (!reducedMotion.matches) {
      panel.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }], {
        duration: 480, easing: 'cubic-bezier(.22,1,.36,1)'
      });
    }
    requestAnimationFrame(updateLayout);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectDay(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); selectDay(tabs[next]); tabs[next].focus(); }
    });
  });

  if (!reducedMotion.matches && 'IntersectionObserver' in window && Element.prototype.animate) {
    const selector = '.screen-body > .eyebrow, h1, h2, .hero-sub, .photo, figcaption, .union, .hero-date, '
      + '.screen-body > .button, .letter .screen-body > p:not(.eyebrow), .signature, .section-heading > p, '
      + '.day-tabs, .day-intro, .timeline li, .mountains, .place .screen-body > div:last-child > p, '
      + '.place .button, .detail-grid article, .closing .screen-body > p, .welcome-copy, .welcome-date, '
      + '.welcome-symbol, .welcome > .eyebrow, .contact-section > p, .contacts article';
    const elements = [...document.querySelectorAll(selector)];
    const observer = new IntersectionObserver(entries => {
      let sequence = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        observer.unobserve(element);
        element.classList.remove('reveal-pending');
        if (reducedMotion.matches) return;
        const delay = Math.min(sequence++ * 75, 300);
        const photo = element.classList.contains('photo');
        element.animate([
          { opacity: 0, translate: `0 ${photo ? 24 : 18}px`, scale: photo ? '.97' : '1' },
          { opacity: 1, translate: '0 0', scale: '1' }
        ], { duration: photo ? 1100 : 850, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
      });
    }, { threshold: 0.12 });
    elements.forEach(element => { element.classList.add('reveal-pending'); observer.observe(element); });
  }
})();
