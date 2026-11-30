(function () {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const button = document.querySelector('.theme-btn');
  const radios = document.querySelectorAll('.modes input');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const byClock = () => { const h = new Date().getHours(); return h >= 6 && h < 18 ? 'light' : 'dark'; };
  const resolve = pref => (pref === 'auto' ? byClock() : pref);
  let pref = root.dataset.pref || 'auto';
  let timer;

  function paint() {
    const theme = resolve(pref);
    root.dataset.theme = theme;
    root.dataset.pref = pref;
    meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
    radios.forEach(r => { r.checked = r.value === pref; });
    const next = theme === 'light' ? 'dark' : 'light';
    button.setAttribute('aria-label', `Switch to ${next} theme${pref === 'auto' ? ' (now on Auto)' : ''}`);
  }

  /* Circular reveal that grows from the control that was used. */
  function apply(nextPref, origin) {
    const changes = resolve(nextPref) !== root.dataset.theme;
    const commit = () => { pref = nextPref; paint(); };
    if (!changes || !origin || reduced.matches || !document.startViewTransition) return commit();
    const box = origin.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('theme-switching');
    const transition = document.startViewTransition(commit);
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
    transition.finished.finally(() => root.classList.remove('theme-switching'));
  }

  function choose(nextPref, origin) {
    try { localStorage.setItem('theme-pref', nextPref); } catch (e) { /* choice lasts for this visit */ }
    apply(nextPref, origin);
    schedule();
  }

  /* Wake at the next 06:00 or 18:00, and at least once a minute in case the clock or time zone changes. */
  function schedule() {
    clearTimeout(timer);
    if (pref !== 'auto') return;
    const now = new Date(), next = new Date(now);
    const h = now.getHours();
    next.setHours(h < 6 ? 6 : h < 18 ? 18 : 30, 0, 0, 0);
    timer = setTimeout(sync, Math.min(next - now + 250, 60000));
  }
  function sync() {
    if (pref === 'auto' && resolve('auto') !== root.dataset.theme) paint();
    schedule();
  }

  button.addEventListener('click', () => choose(root.dataset.theme === 'light' ? 'dark' : 'light', button));
  radios.forEach(r => r.addEventListener('change', () => choose(r.value, r.nextElementSibling)));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('pageshow', sync);
  addEventListener('storage', e => { if (e.key === 'theme-pref') { pref = e.newValue || 'auto'; paint(); schedule(); } });

  paint();
  schedule();
})();
