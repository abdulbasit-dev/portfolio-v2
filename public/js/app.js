(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const home = $('#home'), detail = $('#detail'), status = $('#status'), sheet = $('#sheet');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const TYPES = {
    system: { label: 'System', plural: 'Systems', frame: 'dashboard' },
    website: { label: 'Website', plural: 'Websites', frame: 'browser' },
    mobile: { label: 'Mobile app', plural: 'Mobile Apps', frame: 'phone' }
  };
  /* projects with "section": "concepts" are my own idea projects, shown in their own section */
  const isConcept = p => p.section === 'concepts';
  let profile = {}, projects = [], filter = 'all', homeScroll = 0, view = null;
  const homeTitle = document.title; /* the SEO title from index.html */

  /* ---------- Safe values ---------- */
  const str = v => (typeof v === 'string' ? v.trim() : '');
  const list = v => (Array.isArray(v) ? v.filter(Boolean) : []);
  const strings = v => list(v).map(str).filter(Boolean);
  const esc = v => str(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = v => {
    const u = str(v);
    if (!u) return '';
    return /^(https?:|mailto:|tel:)/i.test(u) || !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(u) ? u : '';
  };
  const asset = (folder, file) => {
    const f = str(file);
    return f && !f.includes('..') && !/[:\\]|^\//.test(f) ? `assets/${folder}/${f.split('/').map(encodeURIComponent).join('/')}` : '';
  };

  /* ---------- Building blocks ---------- */
  const image = (src, alt, eager) => src
    ? `<img src="${src}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy"'} decoding="async">`
    : `<span class="no-image">No preview image</span>`;

  document.addEventListener('error', e => {
    if (e.target.tagName !== 'IMG') return;
    const note = document.createElement('span');
    note.className = 'no-image';
    note.textContent = 'Image unavailable';
    e.target.replaceWith(note);
  }, true);

  const frame = (kind, inner) => `<div class="frame ${kind}">${kind === 'phone' || kind === 'plain' ? '' : '<i class="chrome"><b></b><b></b><b></b></i>'}<div class="screen">${inner}</div></div>`;

  function section(id, route, title, body) {
    return `<section id="${id}" data-route="${route}" aria-labelledby="${id}-title">
      <h2 id="${id}-title" tabindex="-1">${title}</h2><p class="route"><code>${route}</code></p>${body}</section>`;
  }

  /* ---------- Home ---------- */
  function heroHtml() {
    const cv = asset('files', profile.cv);
    const photo = asset('images', profile.photo);
    return `<section id="hero" data-route="GET /" aria-labelledby="hero-title">
      ${photo ? `<div class="portrait">${image(photo, profile.name, true)}</div>` : ''}
      <h1 id="hero-title" tabindex="-1">${esc(profile.name)}</h1>
      ${str(profile.headline) ? `<p class="headline">${esc(profile.headline)}</p>` : ''}
      ${str(profile.intro) ? `<p class="lead">${esc(profile.intro)}</p>` : ''}
      <div class="actions">
        <a class="btn" href="#${projects.length ? 'projects' : 'contact'}">${projects.length ? 'View projects' : 'Contact me'}</a>
        ${projects.length && list((profile.contact || {}).links).some(l => safeUrl(l.url)) ? '<a class="btn ghost" href="#contact">Contact me</a>' : ''}
        ${cv ? `<a class="btn ghost" href="${cv}" download>Download CV</a>` : ''}
      </div>
      ${profileLinks()}
      <div class="request" aria-hidden="true"><code><span>GET</span> /basit HTTP/1.1</code>${str(profile.location) ? `<code>X-Location: ${esc(profile.location)}</code>` : ''}</div>
    </section>`;
  }

  function profileLinks() {
    const links = list((profile.contact || {}).links).filter(l => /^https:/i.test(safeUrl(l.url)));
    return links.length ? `<ul class="hero-links">${links.map(l => `<li><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a></li>`).join('')}</ul>` : '';
  }

  /* Small helpers for the optional blocks inside each section. */
  const sub = (title, body) => body ? `<div class="sub"><h3>${title}</h3>${body}</div>` : '';
  const tiles = (items, cls) => {
    const rows = list(items).filter(i => str(i.title));
    return rows.length ? `<ul class="tiles ${cls}">${rows.map(i => `<li><h4>${esc(i.title)}</h4>${str(i.text) ? `<p>${esc(i.text)}</p>` : ''}</li>`).join('')}</ul>` : '';
  };

  function homeSections() {
    const out = [{ id: 'hero', label: 'Home', html: heroHtml() }];
    const add = (id, label, route, body) => out.push({ id, label, html: section(id, route, label, body) });

    const about = strings(profile.about);
    const roles = list(profile.services).map(s => str(s.title)).filter(Boolean);
    const aboutBody = about.map(p => `<p class="prose">${esc(p)}</p>`).join('') +
      (roles.length ? `<ul class="chips roles-line" aria-label="Roles">${roles.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : '') +
      sub('Focus areas', tiles(profile.focus, 'two')) + Features.consoleHtml();
    if (about.length) add('about', 'About', 'GET /about', aboutBody);

    const skills = list(profile.skills).filter(g => strings(g.items).length);
    const process = list(profile.process).filter(x => str(x.title));
    const stack = list(profile.stack).map(l => ({ layer: str(l.layer), items: list(l.items).filter(i => str(i.name)) })).filter(l => l.items.length);
    const skillsBody = Features.stackHtml(stack, esc) + (skills.length ? `<dl class="skills">${skills.map(g =>
      `<div><dt>${esc(g.group)}</dt><dd><ul class="chips">${strings(g.items).map(i => `<li>${esc(i)}</li>`).join('')}</ul></dd></div>`).join('')}</dl>` : '') +
      sub('How I work', process.length ? `<ol class="steps process">${process.map(x => `<li><strong>${esc(x.title)}</strong>${str(x.text) ? `<p>${esc(x.text)}</p>` : ''}</li>`).join('')}</ol>` : '');
    if (skillsBody) add('skills', 'Technology', 'GET /stack', skillsBody);

    const experience = list(profile.experience).filter(x => str(x.role) || str(x.company));
    const education = list(profile.education).filter(x => str(x.title));
    const educationBody = sub('Education', education.length ? `<ul class="tiles two">${education.map(x => `<li><h4>${esc(x.title)}</h4>
      <p class="meta">${[esc(x.place), esc(x.period)].filter(Boolean).join(', ')}</p>${str(x.text) ? `<p>${esc(x.text)}</p>` : ''}</li>`).join('')}</ul>` : '');
    if (experience.length || educationBody) add('experience', 'Career', 'GET /career', Features.careerHtml(experience, esc, strings) + educationBody);

    const work = projects.filter(p => !isConcept(p)), concepts = projects.filter(isConcept);
    if (work.length) {
      const present = Object.keys(TYPES).filter(t => work.some(p => p.type === t));
      const filters = present.length > 1 ? `<div class="filters" role="group" aria-label="Filter projects">
        ${[['all', 'All'], ...present.map(t => [t, TYPES[t].plural])].map(([v, l]) => `<button type="button" data-filter="${v}">${l}</button>`).join('')}</div>` : '';
      add('projects', 'Projects', 'GET /projects', `${filters}<p class="visually-hidden" aria-live="polite" id="count"></p><ul class="cards">${work.map(cardHtml).join('')}</ul>`);
    }
    if (concepts.length) add('concepts', 'Concepts', 'GET /concepts', `<p class="lead section-intro">Projects from my own ideas. I designed and built each one myself, from start to finish. They aren't client work.</p>
      <ul class="cards concept-cards">${concepts.map(cardHtml).join('')}</ul>`);

    const contact = profile.contact || {};
    const links = list(contact.links).filter(l => safeUrl(l.url));
    if (links.length) add('contact', 'Contact', 'POST /contact', `
      <p class="ok-line"><span>200 OK</span> You've reached the end of the request.</p>
      ${str(contact.message) ? `<p class="lead">${esc(contact.message)}</p>` : ''}
      <ul class="contact-links">${links.map(l => {
        const url = safeUrl(l.url);
        return `<li><a href="${esc(url)}" ${/^https?:/i.test(url) ? 'target="_blank" rel="noopener noreferrer"' : ''}><strong>${esc(l.label) || esc(url)}</strong>${str(l.text) ? `<span>${esc(l.text)}</span>` : ''}</a></li>`;
      }).join('')}</ul>${sub('Common questions', list(contact.faq || profile.faq).filter(f => str(f.question) && str(f.answer))
        .map(f => `<details class="faq"><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`).join(''))}`);
    return out;
  }

  function cardHtml(p) {
    const t = TYPES[p.type];
    const cover = p.private ? '' : asset(`projects/${p.slug}`, p.cover);
    const stage = p.private || cover
      ? `<div class="stage">${frame(p.coverFrame === 'plain' ? 'plain' : t.frame, p.private ? '<span class="no-image">Private project</span>' : image(cover, ''))}</div>` : '';
    return `<li data-type="${p.type}"><a class="card${stage ? '' : ' text-only'}" href="#/projects/${p.slug}">${stage}
      <div class="card-text"><h3>${esc(p.name)}</h3>
      <p class="meta">${t.label}${p.featured ? '<em>Featured</em>' : ''}${p.private ? '<em>Private</em>' : ''}</p>
      ${str(p.summary) ? `<p>${esc(p.summary)}</p>` : ''}
      ${str(p.role) ? `<p class="my-role"><strong>My role:</strong> ${esc(p.role)}</p>` : ''}
      <span class="open-project">View project</span></div></a></li>`;
  }

  function applyFilter(value) {
    filter = value;
    let shown = 0;
    $$('#projects .cards > li', home).forEach(li => { li.hidden = value !== 'all' && li.dataset.type !== value; if (!li.hidden) shown++; });
    $$('[data-filter]', home).forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === value));
    const count = $('#count');
    if (count) count.textContent = `${shown} ${shown === 1 ? 'project' : 'projects'} shown`;
  }

  function renderHome() {
    const sections = homeSections();
    home.insertAdjacentHTML('beforeend', sections.map(s => s.html).join(''));
    const nav = sections.map(s => `<a href="#${s.id}" data-nav="${s.id}">${s.label}</a>`).join('');
    $('.topnav').innerHTML = nav;
    $('nav', sheet).innerHTML = nav;
    home.addEventListener('click', e => { const b = e.target.closest('[data-filter]'); if (!b) return; applyFilter(b.dataset.filter); Motion.filtered($$('#projects .cards > li:not([hidden])', home)); });
    applyFilter(filter);
    const map = $('.stack-map', home);
    if (map) Features.bindStack(map);
    const box = $('.console', home);
    if (box) Features.bindConsole(box, endpoints());
  }

  /* Each question has a visual answer and the same facts as JSON. */
  function endpoints() {
    const sample = profile.sample === true ? '<p class="sample-tag">Includes sample entries</p>' : '';
    const out = [];
    const add = (path, question, data, html) => out.push({ path, question, data: profile.sample === true ? { sampleData: true, ...data } : data, html });

    if (str(profile.name)) add('/me', 'Who are you?',
      { name: str(profile.name), location: str(profile.location), summary: str(profile.intro) },
      `<div class="who"><span class="avatar" aria-hidden="true">${esc(profile.name.trim().charAt(0))}</span><div><h3>${esc(profile.name)}</h3>${str(profile.location) ? `<p>${esc(profile.location)}</p>` : ''}</div></div>
       ${str(profile.intro) ? `<p>${esc(profile.intro)}</p>` : ''}`);

    const layers = list(profile.stack).map(l => ({ layer: str(l.layer), items: list(l.items).filter(i => str(i.name)) })).filter(l => l.items.length);
    if (layers.length) add('/stack', "What's your stack?",
      { stack: layers.map(l => ({ layer: l.layer, technologies: l.items.map(i => ({ name: str(i.name), confirmed: i.confirmed === true })) })) },
      layers.map(l => `<h3>${esc(l.layer)}</h3><ul class="chips">${l.items.map(i => `<li${i.confirmed === true ? '' : ' class="open"'}>${Features.icon(i.icon)}${esc(i.name)}${i.confirmed === true ? '' : '<span class="visually-hidden"> (placeholder)</span>'}</li>`).join('')}</ul>`).join('') +
      (layers.some(l => l.items.some(i => i.confirmed !== true)) ? '<p class="legend"><span class="key"></span>Dashed: placeholder</p>' : ''));

    const jobs = list(profile.experience).filter(j => str(j.role) || str(j.company));
    if (jobs.length) add('/career', 'Where have you worked?',
      { jobs: jobs.map(j => ({ role: str(j.role), company: str(j.company), period: str(j.period) })) },
      `${sample}<ol class="mini-line">${jobs.map(j => `<li><strong>${esc(j.role) || esc(j.company)}</strong><span>${[str(j.role) && esc(j.company), esc(j.period)].filter(Boolean).join(', ')}</span></li>`).join('')}</ol>
       <a class="more" href="#experience">See career details</a>`);

    if (projects.length) {
      const top = projects.filter(p => !isConcept(p)).slice(0, 4);
      add('/projects', 'What have you built?',
        { projects: projects.map(p => ({ name: p.name, type: TYPES[p.type].label })) },
        `${sample}<ul class="mini-projects">${top.map(p => {
          const cover = p.private ? '' : asset(`projects/${p.slug}`, p.cover);
          return `<li><a href="#/projects/${p.slug}"><span class="thumb">${cover ? `<img src="${cover}" alt="">` : ''}</span><span><strong>${esc(p.name)}</strong><span>${TYPES[p.type].label}</span></span></a></li>`;
        }).join('')}</ul><a class="more" href="#projects">See all projects</a>`);
    }
    return out;
  }

  /* ---------- Project details ---------- */
  const block = (title, body, cls = '') => body ? `<section class="block ${cls}"><h2>${title}</h2>${body}</section>` : '';
  const para = v => str(v) ? `<p class="prose">${esc(v)}</p>` : '';
  const bullets = v => strings(v).length ? `<ul class="bullets">${strings(v).map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
  const chips = v => strings(v).length ? `<ul class="chips">${strings(v).map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
  const steps = v => strings(v).length ? `<ol class="steps">${strings(v).map(i => `<li>${esc(i)}</li>`).join('')}</ol>` : '';

  function scroller(items, label, cls) {
    if (!items.length) return '';
    return `<div class="gallery ${cls}">
      <ul class="track" tabindex="0" aria-label="${label}. Swipe or use the arrow keys.">${items.map(s => `<li><figure>
        ${frame(s.frame, image(s.url, s.caption || 'Project screenshot'))}${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ''}</figure></li>`).join('')}</ul>
      ${items.length > 1 ? `<div class="gallery-nav"><button type="button" class="btn ghost" data-slide="-1">Previous screen</button><button type="button" class="btn ghost" data-slide="1">Next screen</button></div>` : ''}
    </div>`;
  }

  function slide(track, direction) {
    const items = [...track.children];
    const origin = items[0].offsetLeft;
    let current = 0;
    items.forEach((li, i) => { if (Math.abs(li.offsetLeft - origin - track.scrollLeft) < Math.abs(items[current].offsetLeft - origin - track.scrollLeft)) current = i; });
    const next = items[Math.max(0, Math.min(items.length - 1, current + direction))];
    track.scrollTo({ left: next.offsetLeft - origin, behavior: reduced.matches ? 'auto' : 'smooth' });
  }

  function renderDetail(slug) {
    const index = projects.findIndex(p => p.slug === slug);
    const concept = isConcept(projects.find(p => p.slug === slug) || {});
    const back = concept ? '<a class="back" href="#concepts">Back to concepts</a>' : '<a class="back" href="#projects">Back to projects</a>';
    if (index === -1) {
      detail.innerHTML = `${back}<h1 tabindex="-1">Project not found</h1><p class="prose">There is no published project at this address. Go back to the project list to choose one.</p>`;
      document.title = 'Project not found | Basit';
      return;
    }
    const p = projects[index], t = TYPES[p.type];
    const shots = p.private ? [] : list(p.screenshots).map(s => {
      const device = s.device === 'mobile' || p.type === 'mobile' ? 'mobile' : 'desktop';
      return { device, caption: str(s.caption), url: asset(`projects/${p.slug}`, s.src), frame: device === 'mobile' ? 'phone' : p.type === 'system' ? 'dashboard' : 'browser' };
    }).filter(s => s.url);
    const cover = p.private ? '' : asset(`projects/${p.slug}`, p.cover);
    const links = p.private ? [] : list(p.links).filter(l => safeUrl(l.url));
    /* the project's own site: a link labelled like "Visit site", not the source code */
    const site = links.find(l => /visit|site|live|demo|website/i.test(str(l.label)) && !/source|code|github/i.test(str(l.label)));

    let special = '';
    if (p.type === 'system') {
      const roles = list(p.userRoles).filter(r => str(r.name));
      const layers = list(p.architecture).filter(a => strings(a.items).length);
      special =
        block('User roles', roles.length ? `<dl class="roles">${roles.map(r => `<div><dt>${esc(r.name)}</dt><dd>${esc(r.description)}</dd></div>`).join('')}</dl>` : '') +
        block('Modules', chips(p.modules)) +
        block('Workflow', steps(p.workflow)) +
        block('Architecture', layers.length ? `<ol class="layers">${layers.map(a => `<li><h3>${esc(a.layer)}</h3>${chips(a.items)}</li>`).join('')}</ol>` : '');
    } else if (p.type === 'website') {
      special =
        block('Desktop preview', scroller(shots.filter(s => s.device === 'desktop' && s.url !== cover).slice(0, 1), 'Desktop preview', 'wide')) +
        block('Mobile preview', scroller(shots.filter(s => s.device === 'mobile').slice(0, 1), 'Mobile preview', 'phones'));
    } else {
      special =
        block('App screens', scroller(shots, 'App screens', 'phones')) +
        block('Platforms', chips(p.platforms)) +
        block('User flow', steps(p.userFlow));
    }

    const group = projects.filter(x => isConcept(x) === concept), gi = group.indexOf(p);
    const prev = group[(gi - 1 + group.length) % group.length];
    const next = group[(gi + 1) % group.length];

    detail.innerHTML = `${back}
      <header class="detail-head"><h1 tabindex="-1">${site ? `<a class="title-link" href="${esc(safeUrl(site.url))}" target="_blank" rel="noopener noreferrer">${esc(p.name)}<span aria-hidden="true">↗</span><span class="visually-hidden"> (opens the website)</span></a>` : esc(p.name)}</h1>
        <p class="meta">${t.label}${concept ? '<em class="concept-tag">Concept</em>' : ''}${p.private ? '<em>Private</em>' : ''}</p>
        ${concept && str(p.conceptNote) ? `<p class="concept-note">${esc(p.conceptNote)}</p>` : ''}
        ${str(p.summary) ? `<p class="lead">${esc(p.summary)}</p>` : ''}</header>
      ${cover ? `<div class="detail-cover ${t.frame}">${frame(p.coverFrame === 'plain' ? 'plain' : t.frame, image(cover, `${p.name} cover`, true))}</div>` : ''}
      ${p.private ? '<p class="notice">This project is private, so screenshots and links are not shown.</p>' : ''}
      ${block('Overview', para(p.overview))}
      ${block('My role', para(p.role))}
      ${block('Problem', para(p.problem))}
      ${block('Solution', para(p.solution))}
      ${block('Features', bullets(p.features))}
      ${special}
      ${p.type === 'mobile' ? '' : block('Screenshot gallery', scroller(shots.length > 1 ? shots : [], 'Screenshot gallery', 'wide mixed'))}
      ${block('Tech stack', chips(p.stack))}
      ${block('Challenges', bullets(p.challenges))}
      ${block('Results', bullets(p.results))}
      ${block('Links', links.length ? `<div class="actions">${links.map(l => `<a class="btn ghost" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.label) || 'Open link'}</a>`).join('')}</div>` : '')}
      ${group.length > 1 ? `<nav class="pager" aria-label="More projects">
        <a href="#/projects/${prev.slug}" rel="prev"><span>Previous project</span><strong>${esc(prev.name)}</strong></a>
        <a href="#/projects/${next.slug}" rel="next"><span>Next project</span><strong>${esc(next.name)}</strong></a></nav>` : ''}`;
    document.title = `${p.name} | ${str(profile.name) || 'Portfolio'}`;
  }

  detail.addEventListener('click', e => {
    const b = e.target.closest('[data-slide]');
    if (b) slide($('.track', b.closest('.gallery')), Number(b.dataset.slide));
  });
  detail.addEventListener('keydown', e => {
    if (!e.target.classList.contains('track') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    slide(e.target, e.key === 'ArrowRight' ? 1 : -1);
  });

  /* ---------- Router ---------- */
  const jump = top => scrollTo({ top, behavior: 'instant' });

  function goTo(id, smooth) {
    const target = document.getElementById(id);
    if (!target || !home.contains(target)) return false;
    target.scrollIntoView({ behavior: smooth && !reduced.matches ? 'smooth' : 'instant' });
    const heading = $('h1, h2', target);
    if (heading) heading.focus({ preventScroll: true });
    return true;
  }

  function route() {
    const hash = location.hash;
    const match = hash.match(/^#\/projects\/([^/?#]+)\/?$/);
    if (sheet.open) sheet.close();
    if (match) {
      if (view === 'home') homeScroll = scrollY;
      view = 'detail';
      Motion.clear();
      Trace.destroy();
      home.hidden = true;
      detail.hidden = false;
      let slug = match[1];
      try { slug = decodeURIComponent(slug); } catch (e) { /* keep the raw value */ }
      renderDetail(slug);
      document.body.classList.add('on-detail');
      $('.hop').textContent = `GET /projects`;
      $('.hop').classList.remove('ok');
      jump(0);
      Motion.detail(detail);
      $('h1', detail).focus({ preventScroll: true });
    } else {
      const from = view;
      view = 'home';
      detail.hidden = true;
      detail.innerHTML = '';
      home.hidden = false;
      document.body.classList.remove('on-detail');
      document.title = homeTitle;
      Trace.init(home);
      if (from !== 'home') Motion.home(home);
      const id = hash.slice(1);
      if (from === 'detail' && id === 'projects' && homeScroll) jump(homeScroll);
      else if (!id || !goTo(id, from === 'home')) { if (from === 'detail') jump(0); }
    }
  }

  /* ---------- Menu ---------- */
  $('.menu-btn').addEventListener('click', () => sheet.showModal());
  $('.close-sheet').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    if (a.hasAttribute('data-skip')) { e.preventDefault(); $('#main').focus(); return; }
    if (sheet.open) sheet.close();
    /* Same hash again fires no hashchange, so scroll directly. */
    if (a.getAttribute('href') === location.hash && view === 'home') { e.preventDefault(); goTo(location.hash.slice(1), true); }
  });

  /* ---------- Loading ---------- */
  async function getJson(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    return response.json();
  }

  function fail(message) {
    status.hidden = false;
    status.innerHTML = `<h1>Couldn't load the portfolio</h1><p>${message}</p><button type="button" class="btn">Try again</button>`;
    $('button', status).addEventListener('click', load);
  }

  async function load() {
    status.hidden = false;
    status.textContent = 'Loading portfolio…';
    const [a, b] = await Promise.allSettled([getJson('data/profile.json'), getJson('data/projects.json')]);
    if (a.status === 'rejected' || !a.value || typeof a.value !== 'object') {
      console.error(a.reason);
      return fail('The profile data could not be read. Check your connection and try again.');
    }
    profile = a.value;
    const seen = new Set();
    projects = (b.status === 'fulfilled' && b.value ? list(b.value.projects) : [])
      .filter(p => p.published === true && /^[a-z0-9-]+$/.test(str(p.slug)) && str(p.name) && Object.hasOwn(TYPES, p.type))
      .filter(p => !seen.has(p.slug) && seen.add(p.slug))
      .sort((x, y) => (Number.isFinite(x.order) ? x.order : 1e9) - (Number.isFinite(y.order) ? y.order : 1e9));
    status.hidden = true;
    if (b.status === 'rejected') {
      console.error(b.reason);
      status.hidden = false;
      status.innerHTML = '<p>Projects could not be loaded. The rest of the portfolio is shown below. Reload the page to try again.</p>';
    }
    $('.brand').textContent = str(profile.name) || 'Portfolio';
    $('.sample-note').hidden = profile.draft !== true;
    renderHome();
    addEventListener('hashchange', route);
    route();
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  load();
})();
