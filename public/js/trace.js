/* "Follow a request": an SVG trace through the page, driven by GSAP ScrollTrigger. */
window.Trace = (function () {
  const hop = document.querySelector('.hop');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 900px)');
  let trigger, resizeObserver, frame, lastSize = '';

  function destroy() {
    if (trigger) trigger.kill();
    if (resizeObserver) resizeObserver.disconnect();
    cancelAnimationFrame(frame);
    trigger = resizeObserver = null;
    lastSize = '';
  }

  function build(home) {
    const svg = home.querySelector('.trace');
    const sections = [...home.querySelectorAll('section[data-route]')];
    if (!sections.length || home.hidden) return;
    const base = svg.querySelector('.trace-base');
    const live = svg.querySelector('.trace-live');
    const comet = svg.querySelector('.trace-comet');
    const nodes = svg.querySelector('.trace-nodes');
    const packet = svg.querySelector('.packet');

    const width = svg.clientWidth, height = home.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.style.height = height + 'px';

    const x = width / 2;
    const light = !wide.matches;
    home.querySelectorAll('.rail-live, .rail-dot').forEach(el => el.remove());
    const bend = wide.matches ? 16 : 0;
    /* Distance from the top of #home, also when a design positions the sections. offsetTop ignores animations. */
    const topIn = el => { let y = 0; for (; el && el !== home; el = el.offsetParent) y += el.offsetTop; return y; };
    const points = sections.map(s => topIn(s.querySelector('h1, h2')) + 18);
    let d = `M ${x} ${points[0]}`;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], mid = (a + b) / 2;
      const side = i % 2 ? bend : -bend;
      d += bend
        ? ` L ${x} ${mid - 60} L ${x + side} ${mid - 36} L ${x + side} ${mid + 36} L ${x} ${mid + 60} L ${x} ${b}`
        : ` L ${x} ${b}`;
    }
    base.setAttribute('d', d);
    live.setAttribute('d', d);
    comet.setAttribute('d', d);
    nodes.innerHTML = points.map(y => `<circle cx="${x}" cy="${y}" r="6"/>`).join('');
    const dots = [...nodes.children];
    const length = live.getTotalLength();
    live.style.strokeDasharray = length;

    /* The path only moves downward, so a sampled table maps a y position to a length. */
    const samples = [];
    for (let i = 0; i <= 240; i++) {
      const l = (length * i) / 240;
      samples.push([live.getPointAtLength(l).y, l]);
    }
    const lengthAt = y => {
      let i = samples.findIndex(s => s[0] >= y);
      if (i === -1) return length;
      if (i === 0) return 0;
      const [y0, l0] = samples[i - 1], [y1, l1] = samples[i];
      return l0 + ((y - y0) / (y1 - y0 || 1)) * (l1 - l0);
    };

    let current = -1, progress = -1;
    const bar = document.querySelector('.bar');
    let railLive, railDot;
    if (light && !reduced.matches) {
      const left = (parseFloat(getComputedStyle(svg).left) || 0) + x;   /* SVG elements have no offsetLeft */
      const make = name => { const el = home.appendChild(document.createElement('i')); el.className = name; el.setAttribute('aria-hidden', 'true'); el.style.left = left + 'px'; el.style.top = points[0] + 'px'; return el; };
      railLive = make('rail-live');
      railLive.style.height = points[points.length - 1] - points[0] + 'px';
      railDot = make('rail-dot');
    }
    /* Measured once per layout, so scrolling never forces a new layout. */
    const homeTop = home.getBoundingClientRect().top + scrollY;
    const viewHeight = innerHeight;
    const maxScroll = document.documentElement.scrollHeight - viewHeight;
    function ping(index) {
      if (reduced.matches || !window.gsap) return;
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ring.setAttribute('class', 'ping');
      ring.setAttribute('cx', x);
      ring.setAttribute('cy', points[index]);
      ring.setAttribute('r', 6);
      svg.appendChild(ring);
      gsap.fromTo(ring, { attr: { r: 6 }, opacity: 1 }, { attr: { r: 30 }, opacity: 0, duration: .9, ease: 'power2.out', onComplete: () => ring.remove() });
      gsap.fromTo(hop, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .35, overwrite: true });
    }

    function setHop(index) {
      if (index === current) return;
      const first = current === -1;
      current = index;
      dots.forEach((dot, i) => dot.classList.toggle('done', i <= index));
      sections.forEach((s, i) => s.classList.toggle('reached', i <= index));
      const section = sections[index];
      hop.textContent = section.dataset.route;
      if (!first) ping(index);
      hop.classList.toggle('ok', section.id === 'contact');
      document.querySelectorAll('[data-nav]').forEach(a => {
        if (a.dataset.nav === section.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    function draw() {
      const atEnd = scrollY >= maxScroll - 4;
      const y = atEnd ? points[points.length - 1] : scrollY - homeTop + viewHeight * 0.45;
      let index = 0;
      points.forEach((p, i) => { if (y >= p - 2) index = i; });
      setHop(index);
      const done = maxScroll > 0 ? Math.round(Math.min(1, Math.max(0, scrollY / maxScroll)) * 200) / 200 : 0;
      if (done !== progress) { progress = done; bar.style.setProperty('--progress', done); }
      if (reduced.matches) return;
      if (light) {
        const along = Math.min(points[points.length - 1], Math.max(points[0], y)) - points[0];
        railLive.style.transform = `scaleY(${along / (points[points.length - 1] - points[0] || 1)})`;
        railDot.style.transform = `translate3d(0, ${along}px, 0)`;
        return;
      }
      const l = lengthAt(y);
      const at = live.getPointAtLength(l);
      live.style.strokeDashoffset = length - l;
      packet.setAttribute('transform', `translate(${at.x} ${at.y})`);
      const tail = Math.min(l, 110);
      comet.style.strokeDasharray = `${tail} ${length + 110}`;
      comet.style.strokeDashoffset = tail - l;
    }

    svg.classList.toggle('still', reduced.matches);
    svg.classList.toggle('light', light && !reduced.matches);
    if (reduced.matches) live.style.strokeDashoffset = 0;

    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });   /* the address bar hiding must not recalculate the page */
      if (trigger) trigger.kill();
      trigger = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: draw, onRefresh: draw });
    } else {
      svg.classList.add('still');
      live.style.strokeDashoffset = 0;
    }
    draw();
  }

  function init(home) {
    destroy();
    build(home);
    /* Rebuild when the layout height changes (filters, fonts, images, rotation). */
    resizeObserver = new ResizeObserver(() => {
      const size = `${home.offsetWidth}x${home.offsetHeight}`;
      if (size === lastSize) return;
      lastSize = size;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => build(home));
    });
    resizeObserver.observe(home);
  }

  reduced.addEventListener('change', () => { const home = document.getElementById('home'); if (!home.hidden) init(home); });

  return { init, destroy };
})();
