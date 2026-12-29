// Anti-harvesting e-mail addresses (see mEnc in src/data/site.ts): decode data-m into a mailto link and visible text.
const mDec = (v: string) => { try { return atob(v).split('').reverse().join(''); } catch { return ''; } };
const revealMail = () => document.querySelectorAll<HTMLElement>('[data-m]').forEach(el => {
  const e = mDec(el.dataset.m || ''); if (!e) return;
  if (el instanceof HTMLAnchorElement) el.href = `mailto:${e}${el.dataset.ms ? `?subject=${encodeURIComponent(el.dataset.ms)}` : ''}`;
  if (el.hasAttribute('data-m-text')) el.textContent = e;
  el.querySelectorAll<HTMLElement>('[data-m-text]').forEach(t => { t.textContent = e; });
});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', revealMail); else revealMail();
const siteFaDigits = document.documentElement.lang === 'fa';
const siteNum = (s: string | number) => { const t = String(s); return siteFaDigits ? t.replace(/(\d),(?=\d{3}(?!\d))/g, '$1٬').replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]) : t; };
const nav = document.getElementById('main-nav');
const menuButton = document.querySelector<HTMLButtonElement>('.menu-toggle');
const siteHeader = document.querySelector<HTMLElement>('.site-header');
// Mobile menu. Scroll is locked by fixing <body> at the current offset (iOS Safari ignores overflow:hidden for
// this and, worse, un-sticks the sticky header, which left the header and the menu off-screen mid-page).
let lockedY = 0;
// focusing the button can scroll the page (it sits under scroll-padding-top), so read the offset at press time
let pressY: number | null = null;
menuButton?.addEventListener('pointerdown', () => { pressY = window.scrollY; });
function setMenu(open: boolean, restoreFocus = false) {
  if (!menuButton) return;
  const root = document.documentElement;
  if (open === root.classList.contains('nav-open')) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? (menuButton.dataset.labelClose || 'Close navigation') : (menuButton.dataset.labelOpen || 'Open navigation'));
  if (open) {
    lockedY = pressY ?? window.scrollY; pressY = null;
    root.style.setProperty('--hdr-h', `${siteHeader?.offsetHeight || 0}px`);
    document.body.style.top = `-${lockedY}px`;
    root.classList.add('nav-open');
    nav?.classList.add('is-open');
  } else {
    nav?.classList.remove('is-open');
    root.classList.remove('nav-open');
    document.body.style.top = '';
    window.scrollTo({ top: lockedY, left: 0, behavior: 'instant' as ScrollBehavior });
    if (restoreFocus) menuButton.focus();
  }
}
menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
// close the menu when a link inside it is followed (same-page anchors otherwise leave it open over the target)
nav?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false); });
// close it when the viewport grows to the desktop layout
window.matchMedia('(min-width:1001px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
window.addEventListener('pageshow', () => setMenu(false));
const onScroll = () => siteHeader?.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
const dropdowns = Array.from(document.querySelectorAll<HTMLDetailsElement>('.nav-dropdown'));
dropdowns.forEach((dropdown) => dropdown.addEventListener('toggle', () => {
  if (dropdown.open) dropdowns.forEach(other => { if (other !== dropdown) other.open = false; });
}));
document.addEventListener('click', (event) => {
  const target = event.target as Node;
  dropdowns.forEach(dropdown => { if (!dropdown.contains(target)) dropdown.open = false; });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    const opened = dropdowns.find(dropdown => dropdown.open);
    dropdowns.forEach(dropdown => { dropdown.open = false; });
    opened?.querySelector<HTMLElement>('summary')?.focus();
    if (menuButton?.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  }
});

function installTabKeys(buttons: HTMLButtonElement[]) {
  buttons.forEach((button, index) => button.addEventListener('keydown', (event) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else return;
    event.preventDefault();
    buttons[next]?.click();
    buttons[next]?.focus();
  }));
}
const guide = document.querySelector<HTMLElement>('[data-guide]');
if (guide) {
  const descriptions: Record<string, {text:string;label:string;href:string}> = {
    sourcing: { text:'Sourcing a product or ingredient? Share the name, specification, quantity and target market.', label:'Start a sourcing enquiry', href:'/contact-us-1?type=sourcing' },
    regulatory: { text:'Registering a product? Share the API or FDF, target market, dossier status and support needed.', label:'Start a regulatory enquiry', href:'/contact-us-1?type=regulatory' },
    cdmo: { text:'Planning an FDF CDMO project? Share the dosage form, formulation stage and development scope.', label:'Start a CDMO enquiry', href:'/contact-us-1?type=cdmo' },
  };
  const tabs = Array.from(guide.querySelectorAll<HTMLButtonElement>('[data-guide-type]'));
  const result = guide.querySelector<HTMLElement>('#guide-result');
  tabs.forEach(tab => tab.addEventListener('click', () => {
    tabs.forEach(other => { other.setAttribute('aria-selected', String(other === tab)); other.tabIndex = other === tab ? 0 : -1; });
    const data = descriptions[tab.dataset.guideType || 'sourcing'];
    const description = guide.querySelector<HTMLElement>('[data-guide-description]');
    const link = guide.querySelector<HTMLAnchorElement>('[data-guide-link]');
    if (description) description.textContent = data.text;
    if (link) { link.href = data.href; if (link.firstChild) link.firstChild.textContent = data.label + ' '; }
    result?.setAttribute('aria-labelledby', tab.id);
  }));
  installTabKeys(tabs);
}

const escHtml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
type CatRow = { html: string; search: string; status: string };
async function loadCatalogueRows(catalogue: HTMLElement): Promise<CatRow[]> {
  const tbody = catalogue.querySelector('tbody');
  // the server-rendered first page is the fallback when the full list cannot be fetched
  const fallback = (): CatRow[] => Array.from(catalogue.querySelectorAll<HTMLTableRowElement>('[data-catalogue-row]')).map(r => ({ html: r.outerHTML, search: r.dataset.search || '', status: r.dataset.status || '' }));
  const src = catalogue.dataset.src; if (!src || !tbody) return fallback();
  try {
    const data = await fetch(src).then(r => r.json()) as [string, string, string, string, string?, string?][];
    const locLang = catalogue.dataset.locLang || 'en';
    const base = catalogue.dataset.base || ''; const type = catalogue.dataset.type || 'fdf';
    const enq = (JSON.parse(catalogue.dataset.i18n || '{}').enquire) || 'Enquire';
    return data.map(([n, c, g, col4, loc, enExtra], i) => {
      if (type === 'exc') {
        const fn = col4 || '';
        const name = '<span class="cat-ico" aria-hidden="true"></span><span class="cat-text">' + `<span class="cat-plain">${escHtml(n)}</span>` + (loc ? `<span class="cat-loc" lang="${locLang}" dir="auto">${escHtml(loc)}</span>` : '') + '</span>';
        const code = escHtml(c || '—');
        const search = (n + ' ' + (loc || '') + ' ' + c + ' ' + (enExtra || '') + ' ' + fn).toLowerCase();
        return { search, status: g, html: `<tr data-catalogue-row data-status="${escHtml(g)}" data-index="${i}"><td dir="ltr" class="table-name cat-cell">${name}</td><td class="table-function">${escHtml(fn)}</td><td class="table-code" dir="ltr">${code}</td><td><a class="table-request" href="${base}/contact-us-1?type=sourcing&product=${encodeURIComponent(n)}" aria-label="${escHtml(enq)}: ${escHtml(n)}">${escHtml(enq)}</a></td></tr>` };
      }
      const sl = col4 || '';
      const href = sl.startsWith('/') ? sl : sl ? `${base}/${type === 'fdf' ? 'fdf' : 'api'}/${sl}` : '';
      const name = '<span class="cat-ico" aria-hidden="true"></span><span class="cat-text">' + (href ? `<a class="table-link" href="${href}">${escHtml(n)}</a>` : `<span class="cat-plain">${escHtml(n)}</span>`) + (loc ? `<span class="cat-loc" lang="${locLang}" dir="auto">${escHtml(loc)}</span>` : '') + '</span>';
      const code = href && c ? `<a class="table-link table-link-muted" href="${href}">${escHtml(c)}</a>` : escHtml(c || '—');
      const search = (n + ' ' + (loc || '') + ' ' + c).toLowerCase();
      return { search, status: g, html: `<tr data-catalogue-row data-status="${escHtml(g)}" data-index="${i}"><td dir="ltr" class="cat-cell">${name}</td><td class="table-code" dir="ltr">${code}</td><td><a class="table-request" href="${base}/contact-us-1?type=sourcing&product=${encodeURIComponent(n)}" aria-label="${escHtml(enq)}: ${escHtml(n)}">${escHtml(enq)}</a></td></tr>` };
    });
  } catch {
    const st = catalogue.querySelector('[data-catalogue-status]');
    const lg = document.documentElement.lang.slice(0, 2);
    const isExc = catalogue.dataset.type === 'exc';
    if (st) st.textContent = isExc
      ? (({ fa: 'فهرست کامل بارگیری نشد؛ لطفاً صفحه را دوباره بارگیری کنید یا درخواست خود را مستقیم بفرستید.', zh: '完整列表未能加载；请刷新页面重试或直接发送询盘。', tr: 'Tam liste yüklenemedi; lütfen sayfayı yenileyin veya doğrudan talep gönderin.', ru: 'Не удалось загрузить полный перечень; обновите страницу или отправьте запрос напрямую.' } as Record<string, string>)[lg] || 'The full list could not be loaded; please reload the page or send your enquiry directly.')
      : (({ fa: 'فهرست کامل بارگیری نشد؛ همهٔ موارد در فهرست الفبایی پایین صفحه در دسترس است.', zh: '完整列表未能加载；全部条目见下方 A–Z 索引。', tr: 'Tam liste yüklenemedi; tüm kayıtlar aşağıdaki A–Z dizininde.', ru: 'Не удалось загрузить полный перечень; все позиции есть в указателе A–Z ниже.' } as Record<string, string>)[lg] || 'The full list could not be loaded; every entry is in the A–Z index below.');
    return fallback();
  }
}
// The full list (~500 KB JSON) is fetched only when the table comes near the viewport or the search box is used,
// so it never competes with the hero, fonts and first screen on load. The server-rendered first page is shown meanwhile.
for (const catalogue of document.querySelectorAll<HTMLElement>('[data-catalogue]')) {
  let started = false;
  const start = () => { if (started) return; started = true; io?.disconnect(); void initCatalogue(catalogue); };
  const preSelect = catalogue.querySelector<HTMLSelectElement>('[data-catalogue-filter-select]');
  const preReset = catalogue.querySelector<HTMLButtonElement>('[data-catalogue-reset]');
  (catalogue as HTMLElement & { setFilter?: (v: string) => void }).setFilter = (v: string) => {
    if (preSelect) { preSelect.value = v; preSelect.dispatchEvent(new Event('change')); }
    if (preReset) preReset.hidden = !v;
    start();
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) start(); }, { rootMargin: '900px 0px' }) : null;
  if (io) io.observe(catalogue); else start();
  catalogue.querySelector('[data-catalogue-search]')?.addEventListener('focus', start, { once: true });
  catalogue.addEventListener('pointerdown', start, { once: true });
  if (location.hash.length > 1 && catalogue.contains(document.getElementById(location.hash.slice(1)))) start();
}
async function initCatalogue(catalogue: HTMLElement) {
  // Only the visible page is in the DOM (the full list is ~4,000 rows): filtering runs on the in-memory array and
  // re-renders 25 rows, so typing stays instant on phones. Input is debounced lightly.
  const rows = await loadCatalogueRows(catalogue);
  const tbody = catalogue.querySelector('tbody');
  const input = catalogue.querySelector<HTMLInputElement>('[data-catalogue-search]');
  const pageSize = Number(catalogue.dataset.pageSize || '25');
  const i18n = JSON.parse(catalogue.dataset.i18n || '{}') as { inList?:string; matching?:string; none?:string; showing?:string };
  let matching = rows;
  let page = 0;
  const filters = Array.from(catalogue.querySelectorAll<HTMLButtonElement>('[data-catalogue-filter]'));
  const select = catalogue.querySelector<HTMLSelectElement>('[data-catalogue-filter-select]');
  const reset = catalogue.querySelector<HTMLButtonElement>('[data-catalogue-reset]');
  let statusFilter = select?.value || '';
  if (reset) reset.hidden = !statusFilter;
  const status = catalogue.querySelector<HTMLElement>('[data-catalogue-status]');
  const count = catalogue.querySelector<HTMLElement>('[data-filter-count]');
  const suffix = catalogue.querySelector<HTMLElement>('[data-count-suffix]');
  const pageLabel = catalogue.querySelector<HTMLElement>('[data-page-label]');
  const empty = catalogue.querySelector<HTMLElement>('[data-catalogue-empty]');
  const prev = catalogue.querySelector<HTMLButtonElement>('[data-catalogue-prev]');
  const next = catalogue.querySelector<HTMLButtonElement>('[data-catalogue-next]');
  const pager = catalogue.querySelector<HTMLElement>('[data-catalogue-pager]');
  const locale = document.documentElement.lang === 'tr' ? 'tr-TR' : document.documentElement.lang === 'ru' ? 'ru-RU' : 'en-US';
  function render() {
    const start = page * pageSize;
    const end = Math.min(start + pageSize, matching.length);
    if (tbody) tbody.innerHTML = matching.slice(start, end).map(r => r.html).join('');
    if (count) count.textContent = siteNum(matching.length.toLocaleString(locale));
    if (suffix) suffix.textContent = (input?.value || statusFilter) ? (i18n.matching || 'matching your search') : (i18n.inList || 'in the list');
    if (status) status.textContent = matching.length ? siteNum((i18n.showing || 'Showing {a}–{b} of {n} entries').replace('{a}', String(start+1)).replace('{b}', String(end)).replace('{n}', matching.length.toLocaleString(locale))) : (i18n.none || 'No entries match your search.');
    if (pageLabel) pageLabel.textContent = siteNum(`${page+1} / ${Math.max(1,Math.ceil(matching.length/pageSize))}`);
    if (empty) empty.hidden = matching.length !== 0;
    if (prev) prev.disabled = page === 0;
    if (next) next.disabled = end >= matching.length;
    if (pager) pager.hidden = matching.length <= pageSize;
  }
  function applyFilters() {
    const search = (input?.value || '').trim().toLowerCase();
    matching = rows.filter(row => row.search.includes(search) && (!statusFilter || row.status === statusFilter));
    page = 0;
    render();
  }
  let timer: number | undefined;
  input?.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(applyFilters, 90); });
  filters.forEach(button => button.addEventListener('click', () => {
    statusFilter = button.dataset.catalogueFilter || '';
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    applyFilters();
  }));
  select?.addEventListener('change', () => { statusFilter = select.value; if (reset) reset.hidden = !statusFilter; applyFilters(); });
  reset?.addEventListener('click', () => { if (select) select.value = ''; statusFilter = ''; reset.hidden = true; applyFilters(); });
  (catalogue as HTMLElement & { setFilter?: (v: string) => void }).setFilter = (v: string) => { if (select) { select.value = v; select.dispatchEvent(new Event('change')); } };
  prev?.addEventListener('click', () => { if (page > 0) { page--; render(); } });
  next?.addEventListener('click', () => { if ((page+1)*pageSize < matching.length) { page++; render(); } });
  applyFilters(); // not render(): words typed while the list was still loading must count
}

const insightsSearch = document.getElementById('insights-search') as HTMLInputElement | null;
if (insightsSearch) {
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-insight-card]'));
  insightsSearch.addEventListener('input', () => {
    const query = insightsSearch.value.trim().toLowerCase();
    let matches = 0;
    cards.forEach(card => { const match = (card.dataset.search || '').includes(query); card.hidden = !match; if (match) matches++; });
    const count = document.getElementById('insights-count');
    if (count) count.textContent = siteNum((insightsSearch.dataset.countTpl || '{n} archived articles').replace('{n}', String(matches))) + (query ? (insightsSearch.dataset.matching || ' matching your search') : '');
    const empty = document.getElementById('insights-empty');
    if (empty) empty.hidden = matches !== 0;
  });
}

const form = document.getElementById('brief-form') as HTMLFormElement | null;
if (form) {
  const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-enquiry-type]'));
  const parameters = new URLSearchParams(window.location.search);
  const allowedTypes = ['sourcing','regulatory','cdmo'];
  let type = allowedTypes.includes(parameters.get('type') || '') ? parameters.get('type')! : 'sourcing';
  const formI18n = JSON.parse(form.dataset.i18n || '{}') as { v?: Record<string, string>; corpOnly?: boolean; labels?: Record<string, { product:string; specification:string; message:string; heading:string }>; notConnected?:string; sent?:string; failed?:string; sending?:string; send?:string };
  const labels: Record<string, { product:string; specification:string; message:string; heading:string }> = formI18n.labels || {
    sourcing: { product:'Product or ingredient name', specification:'Specification, grade or strength', message:'Documentation needs and other details', heading:'Sourcing enquiry' },
    regulatory: { product:'Product / API / FDF', specification:'Dossier format and current status', message:'Regulatory support needed', heading:'Regulatory affairs enquiry' },
    cdmo: { product:'Product or project name', specification:'Dosage form, strength and project stage', message:'Development / manufacturing support needed', heading:'FDF CDMO enquiry' },
  };
  const status = document.getElementById('brief-status');
  const raSelect = document.getElementById('ra-service') as HTMLSelectElement | null;
  const raOtherField = document.getElementById('ra-other-field') as HTMLElement | null;
  const raOther = document.getElementById('ra-other') as HTMLInputElement | null;
  const syncRaOther = () => { const on = !!raSelect && raSelect.value === 'other'; if (raOtherField) raOtherField.hidden = !on; if (raOther) { raOther.required = on; raOther.disabled = !on || !!raSelect?.disabled; if (!on) raOther.value = ''; } };
  raSelect?.addEventListener('change', syncRaOther);
  function selectType(selected: string) {
    type = selected;
    tabs.forEach(tab => {
      const active = tab.dataset.enquiryType === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active) form!.setAttribute('aria-labelledby', tab.id);
    });
    const productLabel = document.querySelector<HTMLElement>('[data-product-label]');
    const specLabel = document.querySelector<HTMLElement>('[data-spec-label]');
    const messageLabel = document.querySelector<HTMLElement>('[data-message-label]');
    if (productLabel) productLabel.textContent = labels[type].product;
    if (specLabel) specLabel.textContent = labels[type].specification;
    if (messageLabel) messageLabel.textContent = labels[type].message;
    const typeField = form!.querySelector<HTMLInputElement>('[data-type-field]');
    const subject = form!.querySelector<HTMLInputElement>('[data-subject]');
    if (typeField) typeField.value = labels[type].heading;
    if (subject) subject.value = `${labels[type].heading} — website`;
    // Regulatory enquiries use their own set of fields; the hidden block is disabled so it is neither validated nor sent
    const raBlock = form!.querySelector<HTMLElement>('[data-ra-fields]'), stdBlock = form!.querySelector<HTMLElement>('[data-std-fields]');
    const isRa = type === 'regulatory';
    if (raBlock) { raBlock.hidden = !isRa; raBlock.querySelectorAll<HTMLInputElement>('input, select, textarea').forEach(el => { el.disabled = !isRa; }); }
    if (stdBlock) { stdBlock.hidden = isRa; stdBlock.querySelectorAll<HTMLInputElement>('input, select, textarea').forEach(el => { el.disabled = isRa; }); }
    form!.querySelectorAll<HTMLElement>('.has-error').forEach(el => el.classList.remove('has-error'));
    if (isRa) syncRaOther();
    const email = mDec(type === 'regulatory' ? (form!.dataset.raEmail || '') : (form!.dataset.email || ''));
    const cc = form!.querySelector<HTMLInputElement>('[data-cc-field]');
    if (cc) cc.value = type === 'regulatory' ? mDec(form!.dataset.raEmail || '') : '';
    const orEmail = form!.querySelector<HTMLAnchorElement>('[data-or-email]');
    if (orEmail && email) { orEmail.href = `mailto:${email}`; const span = orEmail.querySelector('span'); if (span) span.textContent = email; }
  }
  tabs.forEach(tab => tab.addEventListener('click', () => selectType(tab.dataset.enquiryType || 'sourcing')));
  installTabKeys(tabs);
  selectType(type);
  // ?service=N (from a regulatory service page) preselects that item in the RA "What you need" list
  const svcIdx = Number(parameters.get('service') || 0);
  if (type === 'regulatory' && raSelect && svcIdx > 0 && svcIdx < raSelect.options.length - 1) { raSelect.selectedIndex = svcIdx; syncRaOther(); }
  const raMarket = document.getElementById('ra-market') as HTMLInputElement | null;
  const mk = (parameters.get('market') || '').slice(0, 80);
  if (type === 'regulatory' && raMarket && mk && !raMarket.value) raMarket.value = mk;
  const product = document.getElementById('brief-product') as HTMLInputElement | null;
  if (product && parameters.get('product')) product.value = parameters.get('product')!.slice(0,500);
  const chips = Array.from(form.querySelectorAll<HTMLButtonElement>('[data-chip-for]'));
  const syncChips = () => chips.forEach(chip => { const input = document.getElementById(chip.dataset.chipFor || '') as HTMLInputElement | null; chip.setAttribute('aria-pressed', String(!!input && input.value === chip.dataset.chipValue)); });
  chips.forEach(chip => chip.addEventListener('click', () => { const input = document.getElementById(chip.dataset.chipFor || '') as HTMLInputElement | null; if (!input) return; input.value = input.value === chip.dataset.chipValue ? '' : (chip.dataset.chipValue || ''); syncChips(); }));
  chips.forEach(chip => document.getElementById(chip.dataset.chipFor || '')?.addEventListener('input', syncChips));
  // "Urgent" chosen → ask for the reason (required while the box is shown)
  const urgentChip = form.querySelector<HTMLButtonElement>('[data-urgent]');
  const urgPairs: [string, string, string][] = [['brief-timing', 'urgency-field', 'brief-urgency'], ['ra-timing', 'ra-urgency-field', 'ra-urgency']];
  const syncUrgency = () => urgPairs.forEach(([tId, fId, iId]) => {
    const timingInput = document.getElementById(tId) as HTMLInputElement | null, urgField = document.getElementById(fId), urgInput = document.getElementById(iId) as HTMLTextAreaElement | null;
    const v = (timingInput?.value || '').trim().toLowerCase();
    const on = !!urgentChip && v === (urgentChip.dataset.chipValue || '').toLowerCase() || /urgent|acil|紧急|فوری/.test(v);
    if (urgField) urgField.hidden = !on;
    if (urgInput) { urgInput.required = on; urgInput.disabled = !on || !!timingInput?.disabled; if (!on) { urgInput.value = ''; urgInput.closest('.form-field')?.classList.remove('has-error'); } }
  });
  urgPairs.forEach(([tId]) => document.getElementById(tId)?.addEventListener('input', syncUrgency)); chips.forEach(chip => chip.addEventListener('click', syncUrgency)); syncUrgency();
  const button = form.querySelector<HTMLButtonElement>('[data-send-brief]');
  // The form has no action and its button starts disabled: nothing can be sent until this script (validation,
  // corporate-email rule, captcha) is running. Before, a tap on a slow connection posted the raw form to Web3Forms.
  if (button) button.disabled = false;
  const formStart = Date.now();
  // Inline validation: every visible field is required; messages in the page language, shown under the field.
  const V = formI18n.v || {};
  // hide the captcha box if its script could not load within 12 s, so the form never becomes unsendable
  setTimeout(() => { const cb = form.querySelector<HTMLElement>('.form-captcha'); if (cb && !cb.querySelector('iframe')) cb.hidden = true; }, 12000);
  const fields = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]):not(.botcheck), textarea, select'));
  const errOf = (el: HTMLElement) => { const w = el.closest('.form-field'); let e = w?.querySelector<HTMLElement>('.field-error'); if (!e && w) { e = document.createElement('p'); e.className = 'field-error'; e.setAttribute('role', 'alert'); w.appendChild(e); } return e; };
  // Free/personal mailbox providers: not accepted as a company address (all languages except Chinese, where corporate mail is often on QQ/163)
  const FREE = /^(gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|aol|icloud|me|mac|protonmail|proton|pm|zoho|yandex|mail|gmx|web|inbox|fastmail|tutanota|tuta|hushmail|chmail|email|usa|duck|duckduckgo|hey|mailinator|guerrillamail|10minutemail|temp-mail|yopmail|qq|163|126|foxmail|sina|sohu)\.(com|ru|net|org|ir|me|de|co\.uk|fr|cn|co|io|app|email)$/i;
  // Free-mail brands are blocked under any ending, with no ending ("x@gmail") and with common typos ("gmial", "gmail.con").
  const FREE_BRAND = /^(g(oogle)?mail|gmai|gmial|gamil|gmal|gmil|gmaill|yahoo|yaho|yahooo|ymail|rocketmail|hotmail|hotmial|hotmal|outlook|outlok|live|msn|aol|icloud|protonmail|proton|zoho|zohomail|yandex|gmx|fastmail|tutanota|tuta|hushmail|chmail|duckduckgo|mailinator|guerrillamail|10minutemail|temp-mail|yopmail|qq|163|126|foxmail|sina|sohu)$/i;
  const isFree = (v: string) => { const d = v.trim().toLowerCase().split('@')[1] || ''; return FREE.test(d) || FREE_BRAND.test(d.split('.')[0]) || /^(gmail|yahoo|hotmail|outlook|live|icloud|protonmail|yandex|gmx)\./.test(d); };
  // The browser accepts "name@company" without a dot; a real address needs a domain such as company.com
  const badDomain = (v: string) => !/^[^@\s]+@[^@\s]+\.[a-z\u0600-\u06ff]{2,}$/i.test(v.trim());
  const check = (el: HTMLInputElement | HTMLTextAreaElement) => {
    const msg = el.validity.valueMissing || (el.required && !el.value.trim()) ? (V.required || 'This field is required.') : (el.validity.typeMismatch || (el.type === 'email' && badDomain(el.value))) ? (V.email || 'Please enter a valid email address.') : (formI18n.corpOnly && el.type === 'email' && isFree(el.value)) ? (V.corp || 'Please use your company email address.') : '';
    el.closest('.form-field')?.classList.toggle('has-error', !!msg); el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    const e = errOf(el); if (e) e.textContent = msg; return !msg;
  };
  fields.forEach(el => { el.addEventListener('blur', () => check(el)); el.addEventListener('input', () => { if (el.closest('.form-field')?.classList.contains('has-error')) check(el); }); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    let ok = true, first: HTMLElement | null = null;
    fields.forEach(el => { if ((el as HTMLElement).closest('[hidden]') || (el as HTMLInputElement).disabled) return; if (!check(el)) { ok = false; first ||= el; } });
    const cap = form.querySelector<HTMLTextAreaElement>('textarea[name="h-captcha-response"]');
    const capBox = form.querySelector<HTMLElement>('.form-captcha');
    // the widget is required only when it actually loaded (hCaptcha may be unreachable on some networks); the honeypot and timing checks still apply
    const capLoaded = !!capBox?.querySelector('iframe');
    const capOk = !capBox || !capLoaded || (!!cap && cap.value.length > 0);
    if (capBox) { capBox.classList.toggle('has-error', !capOk); let e = capBox.querySelector<HTMLElement>('.field-error'); if (!e) { e = document.createElement('p'); e.className = 'field-error'; e.setAttribute('role', 'alert'); capBox.appendChild(e); } e.textContent = capOk ? '' : (V.captcha || 'Please tick the “I am human” box.'); }
    if (!ok || !capOk) { if (status) status.textContent = V.fix || 'Please complete the highlighted fields.'; (first || capBox)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); (first as HTMLInputElement | null)?.focus(); return; }
    // Bot filter: the hidden honeypot is ticked, or the form was "filled" faster than a person can (under 4 s).
    // Pretend success so the bot learns nothing, and send nothing.
    const trap = form.querySelector<HTMLInputElement>('.botcheck');
    if (trap && trap.checked) {
      form.reset(); selectType(type); syncChips();
      if (status) status.textContent = formI18n.sent || 'Thank you. Your enquiry has been received by our Tehran office; we will reply by email.';
      return;
    }
    // Sent within 4 s of opening the page (often autofill): keep everything and ask the visitor to send again — never a false "sent".
    if (Date.now() - formStart < 4000) {
      const wait = ({ fa: 'لطفاً اطلاعات را دوباره بررسی کنید و چند ثانیهٔ دیگر روی «ارسال درخواست» بزنید.', zh: '请再核对一下信息，几秒钟后再次点击发送。', tr: 'Lütfen bilgileri bir kez daha kontrol edip birkaç saniye sonra yeniden gönderin.', ru: 'Пожалуйста, ещё раз проверьте данные и через несколько секунд снова нажмите «Отправить».' } as Record<string, string>)[document.documentElement.lang.slice(0, 2)] || 'Please review your details and submit again in a few seconds.';
      if (status) status.textContent = wait;
      return;
    }
    if (form.dataset.accessKey?.startsWith('PENDING')) {
      if (status) status.textContent = formI18n.notConnected || 'The form is currently unavailable. Please email contact@hanpars.com directly.';
      return;
    }
    if (button) { button.disabled = true; button.textContent = formI18n.sending || 'Sending…'; }
    if (status) status.textContent = '';
    // Copy of the fields for the Hanpars project tracker (supply requests only), taken before the form is reset.
    const fd = new FormData(form);
    const trackerCopy: Record<string, string> = {};
    for (const k of ['enquiry_type','language','product','specification','quantity','market','timing','urgency_reason','message','name','company','email','phone']) trackerCopy[k] = String(fd.get(k) ?? '');
    try {
      const response = await fetch(form.dataset.action || '', { method:'POST', headers:{ 'Accept':'application/json' }, body:fd });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result && result.success === true) {
        // Also file sourcing requests in the internal tracker; never blocks or changes what the visitor sees.
        // the hidden type field carries the visible label ("Sourcing enquiry", «درخواست تأمین»…), so test the tab key itself
        trackerCopy.enquiry_type = type;
        if (type === 'sourcing') {
          try { fetch('https://ra.teohan.com/api/intake', { method:'POST', mode:'cors', keepalive:true, headers:{ 'Content-Type':'text/plain' }, body: JSON.stringify(trackerCopy) }).catch(() => {}); } catch {}
        }
        form.reset(); selectType(type); syncChips(); syncUrgency(); syncRaOther(); try { (window as any).hcaptcha?.reset(); } catch {}
        if (status) status.textContent = formI18n.sent || 'Thank you. Your enquiry has been received by our Tehran office; we will reply by email.';
      } else {
        throw new Error(result.message || 'Submission failed');
      }
    } catch {
      if (status) status.textContent = formI18n.failed || 'Your message could not be sent. Please try again or email contact@hanpars.com.';
    } finally {
      if (button) { button.disabled = false; button.textContent = formI18n.send || 'Send enquiry'; }
    }
  });
}

// Remember a visitor's explicit language choice so the home page does not auto-redirect them again.
const langCode = (tag: string) => (tag.startsWith('zh') ? 'zh' : tag.slice(0, 2));
document.querySelectorAll<HTMLAnchorElement>('.lang-panel a[hreflang], .mobile-langs a[hreflang]').forEach(a => a.addEventListener('click', () => {
  try { localStorage.setItem('hp-lang', langCode(a.getAttribute('hreflang') || 'en')); } catch { /* storage unavailable */ }
}));
