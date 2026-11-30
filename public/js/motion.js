/* Motion layer. Content is fully usable without it: nothing is hidden unless GSAP runs and motion is allowed. */
window.Motion = (function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 899px)');
  let cleanups = [], ctx = null, introPlayed = false;
  const on = () => !!window.gsap && !reduced.matches;

  function clear() {
    cleanups.forEach(fn => fn());
    cleanups = [];
    if (ctx) ctx.revert();
    ctx = null;
  }

  /* Run fn once, the first time el enters the screen. */
  function whenSeen(el, fn) {
    const io = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      io.disconnect();
      ctx ? ctx.add(fn) : fn();
    }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    cleanups.push(() => io.disconnect());
  }

  function enter(el, from, extra) {
    gsap.set(el, from);
    whenSeen(el, () => gsap.to(el, Object.assign({
      x: 0, y: 0, scale: 1, rotation: 0, rotationX: 0, opacity: 1, duration: .75, ease: 'power3.out', clearProps: 'transform,opacity'
    }, extra)));
  }

  /* Types text into an element. The full text is restored if motion is cleared. */
  function type(el, delay) {
    const full = el.textContent;
    const state = { n: 0 };
    el.style.minHeight = el.offsetHeight + 'px';
    el.textContent = '';
    cleanups.push(() => { el.textContent = full; });
    return gsap.to(state, { n: full.length, delay, duration: Math.min(1, full.length * .035), ease: 'none',
      onUpdate: () => { el.textContent = full.slice(0, Math.round(state.n)); } });
  }

  /* ---------- Background: one full-screen canvas, with a coding scene for each section ---------- */
  function ambient(root, fixedScene) {
    const canvas = document.createElement('canvas');
    canvas.className = 'ambient';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const g = canvas.getContext('2d');
    let w = 0, h = 0, scene = '', wanted = '', fade = 0, state, frame, last = 0, checked = 0, accent, ok, muted;
    const phone = () => small.matches;
    const rand = (a, b) => a + Math.random() * (b - a);
    const any = list => list[Math.floor(Math.random() * list.length)];
    const MONO = size => `${size}px Mono, ui-monospace, monospace`;

    function dot(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    function write(text, x, y, color, alpha, size) { g.globalAlpha = alpha * (phone() ? .72 : 1); g.fillStyle = color; g.font = MONO(size || 12); g.fillText(text, x, y); }

    const SNIPPETS = [
      ['@RestController', 'class AboutController {', '  @GetMapping("/about")', '  Profile about() {', '    return service.find();', '  }', '}'],
      ["Route::get('/about', function () {", '    return Profile::first();', '});'],
      ['@Transactional', 'public void handle(Request r) {', '  validator.check(r);', '  repository.save(r);', '}'],
      ['$user = User::query()', "    ->where('active', true)", '    ->firstOrFail();'],
      ['return items.stream()', '  .filter(Item::isActive)', '  .map(mapper::toDto)', '  .toList();']
    ];
    const LOG = ['$ git pull origin main', '$ ./mvnw test', '> compiling sources', '> running tests', '✓ tests passed', '$ php artisan migrate', '> migrating tables', '✓ migration done', '$ docker compose up -d', '> starting services', '✓ services ready', '$ git commit -m "add endpoint"', '$ git push', '✓ pipeline passed', 'GET /api/projects 200', 'POST /api/contact 201'];

    const SCENES = {
      /* Packets travelling between services on right-angled routes. */
      net: {
        make() {
          const cols = phone() ? 4 : 8, rows = phone() ? 7 : 5, nodes = [];
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) nodes.push({ x: ((c + rand(.2, .8)) / cols) * w, y: ((r + rand(.2, .8)) / rows) * h, glow: 0 });
          const packet = () => {
            const a = Math.floor(Math.random() * nodes.length);
            const near = nodes.map((n, i) => [Math.hypot(n.x - nodes[a].x, n.y - nodes[a].y), i]).sort((p, q) => p[0] - q[0]).slice(1, 4);
            return { a, b: any(near)[1], t: 0, speed: rand(.25, .7) };
          };
          return { nodes, packet, packets: Array.from({ length: phone() ? 6 : 15 }, () => Object.assign(packet(), { t: Math.random() })) };
        },
        draw({ nodes, packets, packet }, dt) {
          g.lineWidth = 1.25; g.strokeStyle = accent; g.globalAlpha = .2 * fade;
          packets.forEach(p => { const a = nodes[p.a], b = nodes[p.b]; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, a.y); g.lineTo(b.x, b.y); g.stroke(); });
          nodes.forEach(n => {
            n.glow = Math.max(0, n.glow - dt * 1.4);
            g.globalAlpha = (.22 + n.glow * .6) * fade; g.fillStyle = n.glow > 0 ? accent : muted; g.fillRect(n.x - 3, n.y - 3, 6, 6);
            if (n.glow > 0) { const s = 6 + (1 - n.glow) * 18; g.strokeStyle = accent; g.strokeRect(n.x - s / 2, n.y - s / 2, s, s); }
          });
          g.fillStyle = accent;
          packets.forEach((p, i) => {
            p.t += dt * p.speed;
            if (p.t >= 1) { nodes[p.b].glow = 1; packets[i] = packet(); return; }
            const a = nodes[p.a], b = nodes[p.b], dx = b.x - a.x, dy = b.y - a.y, total = Math.abs(dx) + Math.abs(dy) || 1;
            for (let k = 0; k < 8; k++) {
              const d = (p.t - k * .022) * total; if (d < 0) break;
              const flat = d <= Math.abs(dx);
              g.globalAlpha = .75 * (1 - k / 8) * fade;
              dot(flat ? a.x + Math.sign(dx) * d : b.x, flat ? a.y : a.y + Math.sign(dy) * (d - Math.abs(dx)), 2.6 - k * .22);
            }
          });
        }
      },
      /* Blocks of backend code typing themselves, holding, then fading. */
      code: {
        make() {
          const slots = phone() ? 4 : 8;
          const block = i => ({ lines: any(SNIPPETS), x: phone() ? rand(30, Math.max(31, w - 270)) : ((i % 2) * .5 + rand(.04, .2)) * w, y: ((phone() ? i : Math.floor(i / 2)) / (phone() ? 4 : 4)) * h + rand(50, 90), n: 0, age: 0, speed: rand(16, 30) });
          return { block, blocks: Array.from({ length: slots }, (_, i) => Object.assign(block(i), { n: rand(0, 60) })) };
        },
        draw(st, dt) {
          st.blocks.forEach((b, i) => {
            const total = b.lines.join('').length;
            b.n += dt * b.speed;
            if (b.n >= total) b.age += dt;
            if (b.age > 3) { st.blocks[i] = st.block(i); return; }
            const alpha = .27 * fade * Math.min(1, 3 - b.age);
            let left = Math.floor(b.n);
            b.lines.forEach((line, row) => {
              if (left <= 0) return;
              const part = line.slice(0, left);
              write(part, b.x, b.y + row * 19, row === 0 ? accent : muted, row === 0 ? alpha * 1.4 : alpha);
              if (left < line.length) { g.fillStyle = accent; g.globalAlpha = .8 * fade; g.fillRect(b.x + g.measureText(part).width + 2, b.y + row * 19 - 11, 7, 14); }
              left -= line.length;
            });
          });
        }
      },
      /* Syntax symbols drifting upward. */
      symbols: {
        make() {
          const spawn = anywhere => ({ s: any(['{ }', '</>', '( )', '=>', '[ ]', ';', '&&', '!=', '::', '->', '@', '#', '++']), x: rand(0, w), y: anywhere ? rand(0, h) : h + 30, v: rand(18, 52), size: rand(13, phone() ? 26 : 34), phase: rand(0, 6) });
          return { spawn, items: Array.from({ length: phone() ? 20 : 46 }, () => spawn(true)) };
        },
        draw(st, dt, now) {
          st.items.forEach((p, i) => {
            p.y -= p.v * dt;
            if (p.y < -30) { st.items[i] = st.spawn(false); return; }
            write(p.s, p.x + Math.sin(now / 900 + p.phase) * 10, p.y, i % 3 ? muted : accent, (i % 3 ? .22 : .38) * fade, p.size);
          });
        }
      },
      /* A Git history: a main line, feature branches that merge back, commits moving down. */
      git: {
        make() { return { offset: 0, lanes: phone() ? [w - 62, w - 22] : [w * .66, w * .76, w * .86, w * .93] }; },
        draw(st, dt) {
          st.offset = (st.offset + dt * 34) % 100000;
          const main = st.lanes[0], step = 84;
          g.lineWidth = 2; g.strokeStyle = accent; g.globalAlpha = .22 * fade;
          g.beginPath(); g.moveTo(main, 0); g.lineTo(main, h); g.stroke();
          const first = Math.floor(-st.offset / step) - 2;
          for (let n = first; n < first + h / step + 5; n++) {
            const y = n * step + st.offset, k = ((n % 977) + 977) % 977;
            g.fillStyle = accent; g.globalAlpha = .55 * fade; dot(main, y, 5);
            if (k % 3 === 0) {
              const lane = st.lanes[1 + (k % (st.lanes.length - 1))];
              g.strokeStyle = ok; g.globalAlpha = .35 * fade;
              g.beginPath(); g.moveTo(main, y); g.bezierCurveTo(main, y + 42, lane, y + 28, lane, y + 70); g.lineTo(lane, y + 130); g.bezierCurveTo(lane, y + 172, main, y + 158, main, y + step * 2.4); g.stroke();
              g.fillStyle = ok; g.globalAlpha = .65 * fade; dot(lane, y + 82, 4); dot(lane, y + 122, 4);
            }
            const hash = ((k * 2654435761) >>> 0).toString(16).padStart(8, '0').slice(0, 7);
            write(hash, main - 70, y + 4, muted, .3 * fade, 11);
          }
        }
      },
      /* A terminal log scrolling by. */
      terminal: {
        make() {
          const cols = phone() ? 1 : 3;
          return { cols: Array.from({ length: cols }, (_, c) => ({ x: phone() ? 36 : w * (.06 + c * .33), lines: Array.from({ length: Math.ceil(h / 30) }, () => any(LOG)), shift: c * 11, speed: rand(20, 34) })) };
        },
        draw(st, dt) {
          st.cols.forEach(col => {
            col.shift += dt * col.speed;
            if (col.shift >= 30) { col.shift -= 30; col.lines.shift(); col.lines.push(any(LOG)); }
            col.lines.forEach((line, i) => {
              const good = line[0] === '✓';
              write(line, col.x, i * 30 - col.shift + 20, good ? ok : line[0] === '$' ? accent : muted, (good ? .38 : .23) * fade);
            });
          });
        }
      },
      /* Binary streams flowing into the response. */
      response: {
        make() {
          const spawn = anywhere => { const a = rand(0, Math.PI * 2); return { a, d: anywhere ? rand(.05, 1) : 1, v: rand(.12, .32), s: Math.random() < .12 ? '200 OK' : any(['0', '1', '01', '10', '{ }']) }; };
          return { spawn, items: Array.from({ length: phone() ? 34 : 80 }, () => spawn(true)), ring: 0 };
        },
        draw(st, dt) {
          const cx = w / 2, cy = h * .45, far = Math.hypot(w, h) / 2;
          st.ring = (st.ring + dt * .35) % 1;
          g.strokeStyle = ok; g.lineWidth = 1.5;
          [0, .5].forEach(o => { const t = (st.ring + o) % 1; g.globalAlpha = .28 * (1 - t) * fade; g.beginPath(); g.arc(cx, cy, 20 + t * far * .75, 0, 7); g.stroke(); });
          st.items.forEach((p, i) => {
            p.d -= p.v * dt;
            if (p.d <= .05) { st.items[i] = st.spawn(false); return; }
            const good = p.s === '200 OK';
            write(p.s, cx + Math.cos(p.a) * p.d * far, cy + Math.sin(p.a) * p.d * far, good ? ok : accent, (good ? .45 : .28) * fade * Math.min(1, p.d * 3), good ? 13 : 12);
          });
        }
      }
    };

    const BY_SECTION = { hero: 'net', about: 'code', skills: 'symbols', experience: 'git', projects: 'terminal', contact: 'response' };
    function pickScene() {
      if (fixedScene) return fixedScene;
      let id = 'hero';
      root.querySelectorAll('section[data-route]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .55) id = s.id; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4 && root.querySelector('#contact')) id = 'contact';
      return BY_SECTION[id] || 'net';
    }
    function colors() {
      const css = getComputedStyle(document.documentElement);
      accent = css.getPropertyValue('--accent').trim();
      ok = css.getPropertyValue('--ok').trim();
      muted = css.getPropertyValue('--muted').trim();
    }
    function size() {
      const nw = canvas.clientWidth, nh = canvas.clientHeight;
      if (nw === w && Math.abs(nh - h) < 2) return;
      const ratio = phone() ? 1 : Math.min(devicePixelRatio || 1, 1.5);
      w = nw; h = nh;
      canvas.width = w * ratio; canvas.height = h * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (scene) state = SCENES[scene].make();
    }
    function loop(now) {
      frame = requestAnimationFrame(loop);
      if (phone() && now - scrolledAt < 180) { last = now; return; }   /* hold the picture while scrolling */
      if (phone() && now - last < 40) return;               /* about 24 fps on phones */
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
      if (now - checked > 200) { checked = now; wanted = pickScene(); }
      if (wanted !== scene) {                                /* fade out, swap, fade in */
        fade = Math.max(0, fade - dt * 4);
        if (fade === 0) { scene = wanted; state = SCENES[scene].make(); canvas.dataset.scene = scene; }
      } else fade = Math.min(1, fade + dt * 2.5);
      g.clearRect(0, 0, w, h);
      if (scene) SCENES[scene].draw(state, dt, now);
      g.globalAlpha = 1;
    }
    let scrolledAt = -1000;
    const scrolled = () => { scrolledAt = performance.now(); };
    addEventListener('scroll', scrolled, { passive: true });
    cleanups.push(() => removeEventListener('scroll', scrolled));
    const run = () => { cancelAnimationFrame(frame); if (!document.hidden) frame = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(size);
    const theme = new MutationObserver(colors);
    colors(); size(); ro.observe(canvas);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme', 'data-light', 'data-dark'] });
    document.addEventListener('visibilitychange', run);
    run();
    cleanups.push(() => { cancelAnimationFrame(frame); ro.disconnect(); theme.disconnect(); document.removeEventListener('visibilitychange', run); canvas.remove(); });
  }

  /* ---------- Hero: one orchestrated opening sequence ---------- */
  function intro(hero) {
    const name = hero.querySelector('h1');
    const text = name.textContent;
    name.setAttribute('aria-label', text);
    name.innerHTML = '';
    [...text].forEach(ch => { const s = document.createElement('span'); s.className = 'letter'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch === ' ' ? ' ' : ch; name.appendChild(s); });
    cleanups.push(() => { name.textContent = text; name.removeAttribute('aria-label'); });
    if (introPlayed || scrollY > 40) return;
    introPlayed = true;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from(name.children, { yPercent: 110, rotation: 12, opacity: 0, stagger: .07, duration: .8, ease: 'back.out(1.7)' })
      .from(hero.querySelectorAll('.portrait, .headline, .lead'), { y: 24, opacity: 0, stagger: .14, duration: .65 }, '-=.35')
      .from(hero.querySelector('.request'), { scaleX: .6, opacity: 0, transformOrigin: 'left center', duration: .55 }, '-=.25')
      .from(hero.querySelectorAll('.actions > *'), { y: 18, opacity: 0, stagger: .1, duration: .45 }, '-=.1');
    hero.querySelectorAll('.request code').forEach((line, i) => tl.fromTo(line, { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0% 0 0)', duration: .8, ease: 'steps(24)', clearProps: 'clipPath' }, 1.25 + i * .8));
  }

  /* ---------- Home sections ---------- */
  function home(root) {
    clear();
    if (!on()) return;
    ctx = gsap.context(() => {});
    ctx.add(() => {
      const hero = root.querySelector('#hero');
      ambient(root);
      if (hero) intro(hero);
      root.querySelectorAll('section:not(#hero)').forEach(section => {
        const title = section.querySelector('h2'), code = section.querySelector('.route code');
        if (title) enter(title, { x: -36, opacity: 0 });
        if (code) { gsap.set(code, { opacity: 0 }); whenSeen(code, () => { gsap.set(code, { opacity: 1 }); type(code, .15); }); }
      });
      root.querySelectorAll('#about .prose').forEach((el, i) => enter(el, { y: 34, opacity: 0 }, { delay: i * .12 }));
      root.querySelectorAll('.sub > h3, .faq').forEach(el => enter(el, { y: 24, opacity: 0 }));
      root.querySelectorAll('.tiles > li').forEach((el, i) => enter(el, { y: 40, scale: .94, opacity: 0 }, { delay: small.matches ? 0 : (i % 3) * .1 }));
      root.querySelectorAll('.process > li').forEach(el => enter(el, { x: 40, opacity: 0 }));
      /* Skills pop in like services coming online. */
      root.querySelectorAll('.skills > div').forEach(group => {
        const chips = group.querySelectorAll('li');
        gsap.set(chips, { scale: .4, y: 18, opacity: 0 });
        whenSeen(group, () => gsap.to(chips, { scale: 1, y: 0, opacity: 1, stagger: .09, duration: .55, ease: 'back.out(2.2)', clearProps: 'transform,opacity' }));
      });
      root.querySelectorAll('.career > li, .tier, .console').forEach(el => enter(el, { x: 48, opacity: 0 }));
      root.querySelectorAll('.filters button').forEach((el, i) => enter(el, { y: 16, opacity: 0 }, { delay: i * .07, duration: .45 }));
      root.querySelectorAll('.cards > li').forEach((el, i) => enter(el,
        { y: 70, opacity: 0, rotationX: small.matches ? 0 : 14, scale: .94, transformPerspective: 900 },
        { delay: small.matches ? 0 : (i % 3) * .12, duration: .85 }));
      root.querySelectorAll('.contact-links li').forEach((el, i) => enter(el, { y: 30, opacity: 0 }, { delay: .5 + i * .1 }));
      const ok = root.querySelector('.ok-line span');
      if (ok) {
        gsap.set(ok, { scale: 2.6, rotation: -14, opacity: 0 });
        whenSeen(ok, () => {
          gsap.to(ok, { scale: 1, rotation: 0, opacity: 1, duration: .6, ease: 'back.out(2)', clearProps: 'transform,opacity' });
          burst(ok, small.matches ? 14 : 28);
        });
      }
    });
    if (!small.matches && matchMedia('(hover: hover)').matches) tilt(root);
  }

  /* Rings and sparks around the 200 OK badge. */
  function burst(target, count) {
    const holder = document.createElement('i');
    holder.className = 'burst';
    holder.setAttribute('aria-hidden', 'true');
    target.parentElement.appendChild(holder);
    holder.style.left = target.offsetLeft + target.offsetWidth / 2 + 'px';
    holder.style.top = target.offsetTop + target.offsetHeight / 2 + 'px';
    for (let i = 0; i < count; i++) {
      const dot = holder.appendChild(document.createElement('b'));
      const angle = (i / count) * Math.PI * 2, far = 55 + (i % 3) * 22;
      gsap.fromTo(dot, { x: 0, y: 0, opacity: 1 }, { x: Math.cos(angle) * far, y: Math.sin(angle) * far * .7, opacity: 0, delay: .3, duration: 1.1, ease: 'power2.out' });
    }
    for (let i = 0; i < 2; i++) {
      const ring = holder.appendChild(document.createElement('s'));
      gsap.fromTo(ring, { scale: .3, opacity: .9 }, { scale: 3.2 + i, opacity: 0, delay: .3 + i * .2, duration: 1.2, ease: 'power2.out' });
    }
    const timer = setTimeout(() => holder.remove(), 2200);
    cleanups.push(() => { clearTimeout(timer); holder.remove(); });
  }

  /* Pointer tilt is a desktop extra; nothing depends on it. */
  function tilt(root) {
    root.querySelectorAll('.card').forEach(card => {
      const move = e => {
        const r = card.getBoundingClientRect();
        gsap.to(card, { rotationY: ((e.clientX - r.left) / r.width - .5) * 8, rotationX: -((e.clientY - r.top) / r.height - .5) * 8, y: -6, transformPerspective: 800, duration: .35 });
      };
      const leave = () => gsap.to(card, { rotationX: 0, rotationY: 0, y: 0, duration: .5, clearProps: 'transform' });
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerleave', leave);
      cleanups.push(() => { card.removeEventListener('pointermove', move); card.removeEventListener('pointerleave', leave); gsap.set(card, { clearProps: 'transform' }); });
    });
  }

  /* Cards re-enter when the filter changes. */
  function filtered(items) {
    if (!on()) return;
    gsap.fromTo(items, { y: 36, scale: .92, opacity: 0 }, { y: 0, scale: 1, rotationX: 0, opacity: 1, stagger: .08, duration: .5, ease: 'back.out(1.4)', overwrite: true, clearProps: 'transform,opacity' });
  }

  /* ---------- Project pages ---------- */
  function detail(root) {
    clear();
    if (!on()) return;
    ctx = gsap.context(() => {});
    ctx.add(() => {
      ambient(root, 'terminal');
      gsap.from(root.querySelectorAll('.back, .detail-head > *'), { y: 26, opacity: 0, stagger: .09, duration: .55, ease: 'power3.out' });
      const cover = root.querySelector('.detail-cover');
      if (cover) gsap.from(cover, { y: 60, scale: .9, opacity: 0, delay: .25, duration: .8, ease: 'power3.out' });
      root.querySelectorAll('.block > h2, .block > .prose, .gallery, .pager a').forEach(el => enter(el, { y: 30, opacity: 0 }));
      root.querySelectorAll('.bullets, .chips, .roles, .steps, .layers').forEach(group => {
        if (group.closest('.layers') && !group.classList.contains('layers')) return;
        const items = [...group.children];
        const from = group.matches('.chips') ? { scale: .5, opacity: 0 } : group.matches('.layers') ? { y: -28, opacity: 0 } : { x: -30, opacity: 0 };
        gsap.set(items, from);
        whenSeen(group, () => gsap.to(items, { x: 0, y: 0, scale: 1, opacity: 1, stagger: group.matches('.steps, .layers') ? .28 : .08, duration: .5, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }));
      });
    });
  }

  return { home, detail, filtered, clear };
})();
