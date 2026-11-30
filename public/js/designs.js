/* Gear menu: choose the light and dark designs. Saved on this device. */
(function () {
  const root = document.documentElement;
  const dialog = document.getElementById('designs');
  const meta = document.querySelector('meta[name="theme-color"]');

  ['light', 'dark'].forEach(mode => {
    const key = `${mode}-style`;
    const inputs = dialog.querySelectorAll(`input[name="${key}"]`);
    const names = Array.from(inputs, i => i.value);   /* the first one is the default */

    function paint(name) {
      root.dataset[mode] = names.includes(name) ? name : names[0];
      inputs.forEach(i => { i.checked = i.value === root.dataset[mode]; });
      meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
    }

    /* click, not change: picking the already selected design must still switch the mode */
    inputs.forEach(input => input.addEventListener('click', () => {
      try { localStorage.setItem(key, input.value); } catch (e) { /* lasts for this visit */ }
      paint(input.value);
      dispatchEvent(new Event('resize'));   /* a design can move the sections, so measure the wire again */
      if (root.dataset.theme !== mode) document.querySelector(`.modes input[value="${mode}"]`).click();
    }));
    addEventListener('storage', e => { if (e.key === key) paint(e.newValue); });
    paint(root.dataset[mode]);
  });

  /* Yellow Dark: each big heading goes from thin to bold as it scrolls up the screen. */
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let queued = false;
  function weigh() {
    queued = false;
    const on = root.dataset.theme === 'dark' && root.dataset.dark === 'yellow' && !still.matches;
    document.querySelectorAll('#home > section:not(#hero) > h2').forEach(h2 => {
      if (!on) { h2.style.removeProperty('font-weight'); return; }
      const t = Math.min(1, Math.max(0, (innerHeight * 0.92 - h2.getBoundingClientRect().top) / (innerHeight * 0.45)));
      h2.style.fontWeight = Math.round(200 + t * 600);
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(weigh); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  new MutationObserver(queue).observe(root, { attributeFilter: ['data-theme', 'data-dark'] });
  new MutationObserver(queue).observe(document.getElementById('home'), { childList: true });

  document.querySelector('.gear-btn').addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.close-designs').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
})();
