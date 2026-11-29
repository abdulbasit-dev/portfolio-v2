/* Signature pieces: an API console, the technology stack as a system, and the career as a version history. */
window.Features = (function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Technology stack ---------- */
  /* Icons are one-colour SVG files used as masks, so they follow the theme. */
  const icon = name => `<span class="icon" aria-hidden="true" data-icon="${/^[a-z0-9-]+$/.test(name || '') ? name : 'code'}"></span>`;
  function paintIcons(root) {
    root.querySelectorAll('.icon[data-icon]').forEach(el => {
      const set = file => el.style.setProperty('--icon', `url("${new URL(`assets/icons/${file}.svg`, document.baseURI).href}")`);
      set(el.dataset.icon);
      if (el.dataset.icon === 'code') return;
      const probe = new Image();                    /* fall back if the file is missing */
      probe.onerror = () => set('code');
      probe.src = `assets/icons/${el.dataset.icon}.svg`;
    });
  }

  function stackHtml(layers, esc) {
    if (!layers.length) return '';
    const hasOpen = layers.some(l => l.items.some(i => i.confirmed !== true));
    return `<div class="stack-map">
      <p class="prose">Tap a technology to send a request down to its layer.</p>
      <ol>${layers.map(l => `<li class="tier"><h3>${esc(l.layer)}</h3><div class="nodes">${l.items.map(i =>
        `<button type="button" class="node${i.confirmed === true ? '' : ' open'}" aria-pressed="false" data-note="${esc(i.note)}" data-layer="${esc(l.layer)}">${icon(i.icon)}<span>${esc(i.name)}</span></button>`).join('')}</div></li>`).join('')}</ol>
      ${hasOpen ? '<p class="legend"><span class="key"></span>Dashed border: placeholder, not yet confirmed.</p>' : ''}
      <div class="inspector" role="status" hidden><strong></strong><p></p></div></div>`;
  }

  function bindStack(map) {
    paintIcons(map);
    map.addEventListener('click', e => {
      const node = e.target.closest('.node');
      if (!node) return;
      map.querySelectorAll('.node').forEach(n => n.setAttribute('aria-pressed', n === node));
      const tiers = [...map.querySelectorAll('.tier')];
      const reach = tiers.indexOf(node.closest('.tier'));
      tiers.forEach((t, i) => {
        t.classList.remove('hit');
        if (i > reach) return;
        void t.offsetWidth;                         /* restart the pulse */
        t.style.setProperty('--delay', reduced.matches ? '0s' : `${i * .18}s`);
        t.classList.add('hit');
      });
      const box = map.querySelector('.inspector');
      node.closest('.tier').appendChild(box);
      box.hidden = false;
      box.querySelector('strong').textContent = `${node.textContent} (${node.dataset.layer})${node.classList.contains('open') ? ', placeholder' : ''}`;
      box.querySelector('p').textContent = node.dataset.note || '';
      box.querySelector('p').hidden = !node.dataset.note;
      window.ScrollTrigger && ScrollTrigger.refresh();
      const over = box.getBoundingClientRect().bottom - (innerHeight - 90);
      if (over > 0) scrollBy({ top: over, behavior: reduced.matches ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Career ---------- */
  function careerHtml(jobs, esc, strings) {
    if (!jobs.length) return '';
    const detailed = j => !!(j.summary || strings(j.highlights).length || strings(j.stack).length);
    const first = jobs.findIndex(detailed);
    return `<ol class="career">${jobs.map((j, i) => `<li class="${j.current === true ? 'now' : ''}${detailed(j) ? '' : ' bare'}">
      <details ${i === first ? 'open' : ''}><summary${detailed(j) ? '' : ' tabindex="-1"'}>
        ${/^[A-Za-z0-9_-]+\.(svg|png|webp|jpg)$/.test(j.logo || '') ? `<img class="logo ${j.logoBg === 'light' ? 'on-light' : ''}" src="assets/images/${j.logo}" alt="">` : ''}
        <span class="version">v${jobs.length - i}.0${j.current === true ? '<em>Current</em>' : ''}</span>
        <h3>${esc(j.role) || esc(j.company)}</h3>
        <span class="meta">${[j.role && esc(j.company), esc(j.period)].filter(Boolean).join(', ')}</span></summary>
        ${j.summary ? `<p>${esc(j.summary)}</p>` : ''}
        ${strings(j.highlights).length ? `<ul class="bullets">${strings(j.highlights).map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
        ${strings(j.stack).length ? `<ul class="chips">${strings(j.stack).map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
      </details></li>`).join('')}</ol>`;
  }

  /* ---------- API console: visual answers by default, raw JSON on request ---------- */
  const consoleHtml = () => `<div class="console">
    <h2>Ask my API</h2><p>Pick a question. The answer comes back as a response from this portfolio.</p>
    <div class="endpoints" role="group" aria-label="Questions"></div>
    <div class="response" hidden>
      <div class="flight" aria-hidden="true"><i></i></div>
      <div class="response-bar"><code class="req"></code><code class="code"></code></div>
      <div class="answer"></div>
      <pre tabindex="0" aria-label="Response as JSON" hidden><code class="body"></code></pre>
      <button type="button" class="view-json" aria-pressed="false">View JSON</button>
    </div>
    <p class="visually-hidden" role="status"></p></div>`;

  function bindConsole(box, endpoints) {
    const $ = s => box.querySelector(s);
    const group = $('.endpoints'), response = $('.response'), answer = $('.answer'), pre = $('pre'), body = $('.body'), toggle = $('.view-json'), code = $('.code');
    let timer, raw = false, ready = false;
    const paint = (el, text) => {                   /* colour JSON keys without using innerHTML */
      el.textContent = '';
      text.split(/("(?:[^"\\]|\\.)*"(?=\s*:))/).forEach((part, i) => {
        if (i % 2) { const k = document.createElement('b'); k.textContent = part; el.appendChild(k); }
        else el.appendChild(document.createTextNode(part));
      });
    };
    const show = () => {
      answer.hidden = !ready || raw;
      pre.hidden = !ready || !raw;
      toggle.hidden = !ready;
      toggle.setAttribute('aria-pressed', raw);
      toggle.textContent = raw ? 'View card' : 'View JSON';
    };
    toggle.addEventListener('click', () => { raw = !raw; show(); });

    endpoints.forEach(item => {
      const button = group.appendChild(document.createElement('button'));
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.appendChild(document.createElement('span')).textContent = item.question;
      button.appendChild(document.createElement('code')).textContent = `GET ${item.path}`;
      button.addEventListener('click', () => {
        clearTimeout(timer);
        group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === button));
        response.hidden = false;
        ready = false; show();
        $('.req').textContent = `GET ${item.path}`;
        code.textContent = 'Sending';
        response.classList.remove('sending', 'arrived');
        void response.offsetWidth;                  /* restart the animation */
        response.classList.add('sending');
        timer = setTimeout(() => {
          answer.innerHTML = item.html;             /* built with escaped values in app.js */
          paintIcons(answer);
          paint(body, JSON.stringify(item.data, null, 2));
          ready = true; show();
          code.textContent = '200 OK';
          response.classList.replace('sending', 'arrived');
          $('[role=status]').textContent = `Answer ready: ${item.question}`;
          const over = response.getBoundingClientRect().bottom - (innerHeight - 90);
          if (over > 0) scrollBy({ top: Math.min(over, button.getBoundingClientRect().top - 80), behavior: reduced.matches ? 'auto' : 'smooth' });
        }, reduced.matches ? 0 : 750);
      });
    });
  }

  return { icon, stackHtml, bindStack, careerHtml, consoleHtml, bindConsole };
})();
