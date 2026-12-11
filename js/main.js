import { DIVISIONS, PRODUCTS, AWARDS, DOCS, CONTACT } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const divById = Object.fromEntries(DIVISIONS.map(d => [d.id, d]));
$('#yr').textContent = new Date().getFullYear();
$$('[data-count]').forEach(el => { el.textContent = PRODUCTS.length; });

/* ───────── The four kingdoms (every product belongs to exactly one) ───────── */
const KINGDOMS = [
  { id: 'people', name: 'People', divs: ['nutra', 'seasoning', 'pharma'], pattern: 'Ridges, like a fingerprint',
    line: 'Ingredients for supplements, tonics, tablets, capsules, fortified foods and savoury flavours — made for the companies that formulate what people take and eat.' },
  { id: 'animals', name: 'Animals', divs: ['feed'], pattern: 'Segments, like coat markings',
    line: 'Protein Digest, chelated minerals, ready multi-mineral premixes and yeast products that support growth, milk production and immunity in cattle and poultry.' },
  { id: 'plants', name: 'Plants', divs: ['agri'], pattern: 'Branches, like coral and roots',
    line: 'ECOCERT-approved amino acid fertilisers, micronutrient chelates, bio-stimulant foliar sprays and root-zone oxygen — organic nutrition for crops.' },
  { id: 'microbes', name: 'Microbes', divs: ['media'], pattern: 'Colonies, dividing',
    line: 'Peptones, tryptone, pancreatic digests and extracts — the organic nitrogen that culture media feed to microorganisms in laboratories and fermentation.' },
];
const NOTES = { people: 'People: ridges like a fingerprint.', animals: 'Animals: segments like coat markings.', plants: 'Plants: branches like coral and roots.', microbes: 'Microbes: colonies that grow and divide.' };

function dish(p) {
  if (!p.img) return `<span class="dish is-none" aria-hidden="true"></span>`;
  const at = p.at ? ` style="left:${p.at[0]}%;top:${p.at[1]}%"` : '';
  return `<span class="dish"${p.crop ? ` data-crop="${p.crop}"` : ''}><img src="${p.img}"${at} alt="${esc(p.name)} — sample from Chaitanya’s product photo" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('is-none');this.remove()"></span>`;
}

$('#kingdoms').innerHTML = KINGDOMS.map(k => {
  const groups = k.divs.map(id => ({ d: divById[id], items: PRODUCTS.filter(p => p.div === id) }));
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return `<section class="kingdom" id="${k.id}" aria-labelledby="k-${k.id}">
    <div class="k-side">
      <h2 class="k-name" id="k-${k.id}">${k.name}</h2>
      <figure class="k-tile" data-regime="${k.id}"><canvas aria-hidden="true"></canvas><figcaption>${k.pattern}</figcaption></figure>
      <p class="k-line">${esc(k.line)}</p>
      <ul class="k-serves">${groups.map(g => `<li>${esc(g.d.name)}<span>${g.items.length}</span></li>`).join('')}${groups.length > 1 ? `<li>Total<span>${total}</span></li>` : ''}</ul>
    </div>
    <div class="k-main">${groups.map(g => `
      ${groups.length > 1 ? `<h3 class="k-group">${esc(g.d.name)}<small>${g.items.length} ingredients</small></h3>` : ''}
      <ul class="idx">${g.items.map(p => `
        <li class="row" data-id="${p.id}">
          <button class="row-btn" aria-expanded="false" aria-controls="b-${p.id}" id="r-${p.id}">
            <span class="row-name">${esc(p.name)}</span><span class="row-spec">${esc(p.specs[0][0])}: ${esc(p.specs[0][1])}</span><span class="row-plus" aria-hidden="true"></span>
          </button>
          <div class="row-body" id="b-${p.id}" role="region" aria-labelledby="r-${p.id}" hidden><div><div class="row-in">
            ${dish(p)}
            <div>
              <p class="row-sum">${esc(p.summary)}</p>
              <dl class="row-specs">${p.specs.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
              <ul class="row-uses" aria-label="Applications">${p.uses.map(u => `<li>${esc(u)}</li>`).join('')}</ul>
              <div class="row-go"><button class="btn btn-ink" data-enquire="${p.id}">Enquire about this ingredient</button><small>CoA and MSDS shared on enquiry</small></div>
            </div>
          </div></div></div>
        </li>`).join('')}</ul>`).join('')}
    </div>
  </section>`;
}).join('');

/* rows expand in place */
$('#kingdoms').addEventListener('click', (e) => {
  const enq = e.target.closest('[data-enquire]');
  if (enq) return enquireAbout(enq.dataset.enquire);
  const btn = e.target.closest('.row-btn'); if (!btn) return;
  const row = btn.closest('.row'), body = row.querySelector('.row-body'), open = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(open));
  if (open) { body.hidden = false; requestAnimationFrame(() => row.classList.add('is-open')); hidePeek(); }
  else { row.classList.remove('is-open'); setTimeout(() => { if (!row.classList.contains('is-open')) body.hidden = true; }, reduced ? 0 : 450); }
});

/* cursor-following specimen preview (desktop) */
const peek = $('#peek');
let peekOn = false, px = 0, py = 0, tx = 0, ty = 0, peekId = null;
function hidePeek() { peek.classList.remove('is-on'); peekOn = false; peekId = null; }
if (finePointer) {
  $('#kingdoms').addEventListener('pointermove', (e) => {
    tx = e.clientX + 110; ty = e.clientY;
    const btn = e.target.closest('.row-btn');
    if (!btn || btn.getAttribute('aria-expanded') === 'true') { if (peekOn) hidePeek(); return; }
    const id = btn.closest('.row').dataset.id;
    if (id !== peekId) { const p = PRODUCTS.find(x => x.id === id); if (!p.img) { hidePeek(); return; } peek.innerHTML = dish(p); peekId = id; }
    if (!peekOn) { px = tx; py = ty; peek.classList.add('is-on'); peekOn = true; }
  });
  $('#kingdoms').addEventListener('pointerleave', hidePeek);
  addEventListener('scroll', () => peekOn && hidePeek(), { passive: true });
  (function follow() { requestAnimationFrame(follow); if (!peekOn) return; px += (tx - px) * (reduced ? 1 : 0.18); py += (ty - py) * (reduced ? 1 : 0.18); peek.style.left = px + 'px'; peek.style.top = py + 'px'; })();
}

/* ───────── Proof, record ───────── */
$('#docs').innerHTML = DOCS.map(([t, s]) => `<li><b>${esc(t)}</b><span>${esc(s)}</span></li>`).join('');
$('#awards').innerHTML = AWARDS.slice().reverse().map(a => {
  const [by, why] = a.from.split(' — ');
  return `<li class="aw" data-year="${a.year}"><span class="aw-y">${a.year}</span><p class="aw-n">${esc(a.name)}</p><p class="aw-f">${esc(by)}${why ? `. ${esc(why[0].toUpperCase() + why.slice(1))}.` : ''}</p></li>`;
}).join('');
const bigYear = $('#bigYear');
const awIO = new IntersectionObserver((ents) => ents.forEach(en => {
  if (!en.isIntersecting) return;
  $$('.aw').forEach(a => a.classList.toggle('is-current', a === en.target));
  bigYear.textContent = en.target.dataset.year;
}), { rootMargin: '-45% 0px -50% 0px' });
$$('.aw').forEach(a => awIO.observe(a));
$('.aw').classList.add('is-current');

/* ───────── Enquiry form ───────── */
const pick = $('#pick');
KINGDOMS.forEach(k => k.divs.forEach(id => {
  const g = document.createElement('optgroup'); g.label = `${k.name} — ${divById[id].name}`;
  PRODUCTS.filter(p => p.div === id).forEach(p => g.append(new Option(p.name, p.id))); pick.append(g);
}));
$('#docPick').innerHTML = DOCS.map(([t]) => `<label><input type="checkbox" name="docs" value="${esc(t)}">${esc(t.replace('Material Safety Data Sheet', 'MSDS').replace('Certificate of Analysis', 'CoA'))}</label>`).join('');
function enquireAbout(id) {
  pick.value = id;
  $$('#docPick input').forEach(i => { i.checked = ['Certificate of Analysis', 'Material Safety Data Sheet'].includes(i.value); });
  $('#contact').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  setTimeout(() => $('#form [name=name]').focus({ preventScroll: true }), reduced ? 0 : 800);
}
$('[data-all-docs]').addEventListener('click', () => {
  $$('#docPick input').forEach(i => { i.checked = true; });
  $('#contact').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  setTimeout(() => $('#form [name=name]').focus({ preventScroll: true }), reduced ? 0 : 800);
});
const form = $('#form'), err = $('#formErr');
const openUrl = (u) => (window.__openUrl ? window.__openUrl(u) : (location.href = u));   // single exit point (QA can observe it)
function compose() {
  const f = new FormData(form), prod = PRODUCTS.find(p => p.id === f.get('product')), docs = f.getAll('docs');
  const opt = (k, l) => (f.get(k) || '').trim() ? `${l}: ${f.get(k).trim()}` : null;
  const lines = [opt('name', 'Name'), opt('company', 'Company'), opt('email', 'Email'), opt('phone', 'Phone'), opt('country', 'Country'),
    `Ingredient: ${prod ? prod.name : 'Not decided'}`, docs.length ? `Documents requested: ${docs.join(', ')}` : null, '', (f.get('msg') || '').trim()].filter(x => x !== null);
  return { subject: `Enquiry: ${prod ? prod.name : 'Chaitanya ingredients'}${(f.get('company') || '').trim() ? ' — ' + f.get('company').trim() : ''}`, body: lines.join('\n') };
}
function validate() {
  let first = null;
  ['name', 'email', 'msg'].forEach(n => {
    const el = form.elements[n], v = el.value.trim();
    const bad = !v || (n === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v));
    el.setAttribute('aria-invalid', String(bad)); if (bad && !first) first = el;
  });
  if (first) { err.textContent = 'Add your name, a valid email address and a few words about what you need.'; err.hidden = false; first.focus(); return false; }
  err.hidden = true; return true;
}
form.addEventListener('submit', (e) => {
  e.preventDefault(); if (!validate()) return;
  const { subject, body } = compose();
  openUrl(`mailto:${CONTACT.emailPrimary}?cc=${CONTACT.emailAlt}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
});
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) e.target.setAttribute('aria-invalid', 'false'); });
$('#wa').addEventListener('click', (e) => {
  const f = new FormData(form); if (!(f.get('msg') || '').trim() && !f.get('product')) return;
  e.preventDefault(); window.open(`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(compose().body)}`, '_blank', 'noopener');
});

/* ───────── Top bar tone + current section ───────── */
const top = $('.top');
const toneOf = (el) => el.classList.contains('hero') ? 'over' : (el.matches('.record, .contact') ? 'on-ink' : (el.matches('.process, .foot') ? 'on-sun' : 'on-paper'));
const blocks = () => $$('main > section, main > #kingdoms > section, .foot');
function updateBar() {
  // tone: whatever sits under the bar itself; current section: whatever sits just below the bar
  const barY = 32, navY = 64 + 12; let tone = 'over', cur = null;
  for (const el of blocks()) {
    const r = el.getBoundingClientRect();
    if (r.top <= barY && r.bottom > barY) tone = toneOf(el);
    if (r.top <= navY && r.bottom > navY && (el.classList.contains('kingdom') || el.id === 'contact')) cur = el.id;
  }
  top.classList.remove('on-ink', 'on-sun', 'on-paper'); if (tone !== 'over') top.classList.add(tone);
  $$('.kingdom-nav a, .dock a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + cur));
}
addEventListener('scroll', updateBar, { passive: true }); updateBar();

/* ───────── Process: the words physically expand as they reach the centre ───────── */
const words = $$('.process-words li');
function updateWords() {
  if (reduced) return;
  const mid = innerHeight / 2;
  words.forEach(li => {
    const r = li.getBoundingClientRect(), c = r.top + r.height / 2;
    const d = Math.min(1, Math.abs(c - mid) / (innerHeight * 0.36)); const t = 1 - d * d * (3 - 2 * d);
    li.querySelector('.pw').style.setProperty('--w', `${Math.round(62 + 63 * t)}%`);
  });
}
addEventListener('scroll', updateWords, { passive: true }); addEventListener('resize', updateWords); updateWords();

/* ───────── Hero: the living surface ───────── */
const hero = $('#hero'), sw = $('.switch'), note = $('#swNote');
let life = null, regime = 'people', userChose = false, cycle = null;
try {
  const { createLife } = await import('./life.js');
  const small = innerWidth < 700;
  life = createLife($('#life'), { scale: small ? 0.34 : 0.45, steps: small ? 10 : 16, regime });
  if (life) life.warm(reduced ? 1800 : 500);   // open on an established pattern, not a blank dish
  if (life && reduced) life.setRunning(false);
} catch (e) { console.warn('Living surface unavailable:', e); }
if (!life) root.classList.add('no-life');

function setRegime(r, fromUser) {
  regime = r;
  $$('button', sw).forEach(b => { const on = b.dataset.r === r; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  note.textContent = NOTES[r];
  if (life) { life.setRegime(r); if (reduced) life.warm(1800); }
  if (fromUser) { userChose = true; clearInterval(cycle); }
}
sw.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setRegime(b.dataset.r, true); });
sw.addEventListener('keydown', (e) => {
  if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  const all = $$('button', sw), i = all.indexOf(document.activeElement), n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + 4) % 4];
  n.focus(); setRegime(n.dataset.r, true);
});
setRegime('people');
// gently tour the kingdoms until the visitor takes over
if (life && !reduced) { const order = ['people', 'animals', 'plants', 'microbes']; cycle = setInterval(() => { if (!userChose) setRegime(order[(order.indexOf(regime) + 1) % 4]); }, 9000); }

// touch or point to seed growth
if (life) {
  const canvas = $('#life');
  const seedAt = (e) => { const r = canvas.getBoundingClientRect(); life.setBrush((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, innerWidth < 700 ? 0.03 : 0.014); };
  hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) seedAt(e); });
  hero.addEventListener('pointerdown', seedAt);
  hero.addEventListener('pointerleave', () => life.setBrush(null));
  hero.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') life.setBrush(null); });
  new IntersectionObserver(([en]) => life.setVisible(en.isIntersecting)).observe(hero);
}

/* kingdom tiles: small live surfaces, grown when they first come into view */
const tileIO = new IntersectionObserver((ents) => ents.forEach(async (en) => {
  const fig = en.target;
  if (!fig._life && en.isIntersecting && life) {
    const { createLife } = await import('./life.js');
    const L = createLife(fig.querySelector('canvas'), { scale: 0.5, steps: 0, regime: fig.dataset.regime, seed: 'random' });
    if (!L) return;
    fig._life = L; L.setRunning(false);
    // grow it up quickly, in slices so scrolling stays smooth
    let n = 0; (function grow() { L.warm(60); n += 60; if (n < 2600) requestAnimationFrame(grow); else if (!reduced) { L.setRunning(true); } })();
    L.setSteps && L.setSteps(3);
  }
  if (fig._life) fig._life.setVisible(en.isIntersecting);
}), { rootMargin: '200px 0px' });
$$('.k-tile').forEach(f => tileIO.observe(f));

/* one orchestrated entrance */
const gsap = window.gsap;
if (gsap && !reduced) {
  gsap.timeline({ delay: 0.1 })
    .fromTo('.hero-h span', { opacity: 0, fontStretch: '62%' }, { opacity: 1, fontStretch: '122%', duration: 1.4, ease: 'expo.out', stagger: 0.12 })
    .fromTo('.hero-p, .hero-switch', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, '-=0.9');
} else { $$('.hero-h span, .hero-p, .hero-switch').forEach(el => { el.style.opacity = 1; }); }
