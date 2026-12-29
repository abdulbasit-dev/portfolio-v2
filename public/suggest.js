/* Sends suggestion forms to Basit's WhatsApp or Gmail. No design in here: every project draws its own form.

   1. Load it once:   <script src="https://www.basit.dev/suggest.js" defer></script>
   2. Mark your form: <form data-suggest="Project name"> with any layout and any CSS, using these names:

        name="kind"               optional radios or select; the value is written in the message
        name="message"            required textarea
        name="name"               optional input
        data-send="whatsapp"      button that sends by WhatsApp
        data-send="gmail"         button that sends by email
        data-send="copy"          optional button that copies the message
        data-status               optional empty element for short notes to the visitor

   Any other named field is added to the message as "data-label: value" (or its name).
   It also works for forms added later (React, Vue, Livewire), with nothing to start or import.
   Notes are in Sorani, Arabic or English, from the page's lang; replace one with data-text-empty, -whatsapp, -gmail or -copy on the form.
   Events on the form: "suggest:empty" and "suggest:sent" (detail.by).
   Nothing is stored: the message opens in the visitor's own app, and they press send there. */
(() => {
  if (window.basitSuggest) return;
  const PHONE = '9647504259180', MAIL = ['basit99dev', 'gmail.com'].join('@');
  const TEXT = {
    ckb: { empty: 'سەرەتا نامەکەت بنووسە.', whatsapp: 'واتسئاپ دەکرێتەوە. لەوێ دوگمەی ناردن دابگرە.', gmail: 'ئیمەیڵەکە ئامادەیە. لەوێ دوگمەی ناردن دابگرە.', copy: 'نامەکە کۆپی کرا.', name: 'ناو' },
    ar: { empty: 'اكتب رسالتك أولاً.', whatsapp: 'يتم فتح واتساب. اضغط زر الإرسال هناك.', gmail: 'البريد جاهز. اضغط زر الإرسال هناك.', copy: 'تم نسخ الرسالة.', name: 'الاسم' },
    en: { empty: 'Write your message first.', whatsapp: 'WhatsApp is opening. Press send there.', gmail: 'Your email is ready. Press send there.', copy: 'Message copied.', name: 'Name' }
  };
  const words = form => {
    const lang = (form.closest('[lang]')?.lang || 'en').toLowerCase();
    return TEXT[/^(ckb|ku)/.test(lang) ? 'ckb' : lang.startsWith('ar') ? 'ar' : 'en'];
  };
  const read = form => {
    const data = new FormData(form), get = k => String(data.get(k) || '').trim(), t = words(form);
    const title = [get('kind'), form.dataset.suggest || document.title].filter(Boolean).join(' | '), more = [];
    if (get('name')) more.push(`${t.name}: ${get('name')}`);
    for (const [k, v] of data) if (!['kind', 'message', 'name'].includes(k) && typeof v === 'string' && v.trim()) more.push(`${form.querySelector(`[name="${CSS.escape(k)}"]`)?.dataset.label || k}: ${v.trim()}`);
    more.push(location.origin + location.pathname);
    return { title, message: get('message'), text: `${title}\n\n${get('message')}\n\n${more.join('\n')}` };
  };
  // A real link, not window.open: a page's own code may have replaced that function.
  const visit = url => {
    const a = document.createElement('a');
    a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.hidden = true;
    document.body.append(a); a.click(); a.remove();
  };
  const ways = {
    whatsapp: m => visit(`https://wa.me/${PHONE}?text=${encodeURIComponent(m.text)}`),
    // Phones open their mail app. Computers often have none, so they get Gmail in the browser.
    gmail: m => {
      const s = encodeURIComponent(m.title), b = encodeURIComponent(m.text);
      if (matchMedia('(pointer:coarse)').matches) location.href = `mailto:${MAIL}?subject=${s}&body=${b}`;
      else visit(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(MAIL)}&su=${s}&body=${b}`);
    },
    copy: m => navigator.clipboard.writeText(m.text)
  };
  const say = (form, key) => { const e = form.querySelector('[data-status]'); if (e) e.textContent = key ? form.getAttribute('data-text-' + key) || words(form)[key] : ''; };
  async function send(form, by) {
    const m = read(form), box = form.querySelector('[name=message]');
    if (!m.message) {
      box?.setAttribute('aria-invalid', 'true'); box?.focus(); say(form, 'empty');
      form.dispatchEvent(new CustomEvent('suggest:empty', { bubbles: true }));
      return false;
    }
    await ways[by](m); say(form, by);
    form.dispatchEvent(new CustomEvent('suggest:sent', { bubbles: true, detail: { by } }));
    return true;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-send]'), form = b?.closest('[data-suggest]');
    if (form && ways[b.dataset.send]) { e.preventDefault(); send(form, b.dataset.send); }
  });
  // Enter in the name field must not reload the page.
  document.addEventListener('submit', e => { if (e.target.matches?.('[data-suggest]')) e.preventDefault(); });
  document.addEventListener('input', e => {
    const form = e.target.closest?.('[data-suggest]');
    if (form && e.target.name === 'message' && e.target.hasAttribute('aria-invalid')) { e.target.removeAttribute('aria-invalid'); say(form); }
  });
  window.basitSuggest = { send };
})();
