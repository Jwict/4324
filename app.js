const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const EN = document.documentElement.lang === 'en';

// mobil menü
const burger = $('.burger'), menu = $('#menu');
function setMenu(open) {
  menu.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));
matchMedia('(min-width:1240px)').addEventListener('change', () => setMenu(false));

// ana sayfa ürün sahnesi
const stage = $('[data-stage]');
if (stage) {
  const slides = $$('.slide', stage), dots = $$('.dots button', stage), strip = $('.dots', stage);
  let i = 0, timer;
  const go = n => {
    i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('on', k === i));
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    strip.scrollTo({ left: dots[i].offsetLeft - strip.clientWidth / 2, behavior: 'smooth' });
  };
  const stop = () => clearInterval(timer);
  const play = () => { stop(); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) timer = setInterval(() => go(i + 1), 3500); };
  dots.forEach((d, k) => d.addEventListener('click', () => { go(k); play(); }));
  let x = null;
  stage.addEventListener('touchstart', e => { x = e.touches[0].clientX; stop(); }, { passive: true });
  stage.addEventListener('touchend', e => {
    const d = e.changedTouches[0].clientX - x;
    if (Math.abs(d) > 40 && !e.target.closest('.dots')) go(i + (d < 0 ? 1 : -1));
    play();
  });
  stage.addEventListener('mouseenter', stop);
  stage.addEventListener('mouseleave', play);
  go(0); play();
}

// filtreler
function filterBar(bar, items, match) {
  bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('button', bar).forEach(x => { x.classList.toggle('on', x === b); if (x.role === 'tab') x.setAttribute('aria-selected', x === b); });
    items.forEach(it => { it.hidden = !match(it, b); });
  });
}
const cf = $('[data-classfilter]');
if (cf) filterBar(cf, $$('.model'), (m, b) => !b.dataset.class || m.dataset.classes.split(' ').includes(b.dataset.class));
const gf = $('[data-galleryfilter]');
if (gf) filterBar(gf, $$('.shot'), (s, b) => !b.dataset.key || s.dataset.keys.split(' ').includes(b.dataset.key));

// haber filtreleri: kartın kategori metnine göre
if (/\/(haberler-projeler|news-projects)\/?(\.html)?$/.test(location.pathname)) {
  const bar = $('main .filters');
  if (bar) {
    const cards = $$('main a.linkcard');
    filterBar(bar, cards, (c, b) => b === bar.firstElementChild || c.textContent.includes(b.textContent.trim()));
  }
}

// galeri büyütme
const shots = $$('.shot');
if (shots.length) {
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.innerHTML = `<img alt=""><p></p><div class="nav"><button data-d="-1" aria-label="${EN ? 'Previous' : 'Önceki'}">←</button><button data-d="0" aria-label="${EN ? 'Close' : 'Kapat'}">✕</button><button data-d="1" aria-label="${EN ? 'Next' : 'Sonraki'}">→</button></div>`;
  document.body.append(box);
  let list = shots, at = 0;
  const show = n => {
    at = (n + list.length) % list.length;
    $('img', box).src = list[at].dataset.full;
    $('img', box).alt = $('p', box).textContent = list[at].getAttribute('aria-label');
  };
  shots.forEach(s => s.addEventListener('click', () => { list = shots.filter(x => !x.hidden); show(list.indexOf(s)); box.showModal(); }));
  box.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target === box || b?.dataset.d === '0') box.close();
    else if (b) show(at + +b.dataset.d);
  });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
}

// ürün görseli yakınlaştırma
$$('[data-zoom]').forEach(f => {
  const img = $('img', f);
  const move = e => { const r = f.getBoundingClientRect(); img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; };
  f.addEventListener('click', e => { move(e); f.classList.toggle('zoom'); });
  f.addEventListener('pointermove', move);
  f.addEventListener('pointerleave', () => f.classList.remove('zoom'));
});

// formlar: sunucu bağlanana kadar e-posta uygulamasında taslak açar
$$('main form').forEach(form => {
  const note = document.createElement('p');
  note.className = 'form-note';
  note.setAttribute('role', 'status');
  note.hidden = true;
  form.append(note);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const lines = $$('input,select,textarea', form).filter(f => f.type !== 'file' && f.value).map(f => {
      const label = (f.id && $(`label[for="${f.id}"]`, form)) || f.parentElement.querySelector('label');
      const value = f.tagName === 'SELECT' ? f.options[f.selectedIndex].text : f.value;
      return `${label ? label.textContent.replace('*', '').trim() : f.name}: ${value}`;
    });
    const quote = !!$('#product_code', form);
    const to = 'info@eurokompozit.com';
    location.href = `mailto:${to}?subject=${encodeURIComponent(quote ? (EN ? 'Quote request' : 'Teklif talebi') : (EN ? 'Contact' : 'İletişim'))}&body=${encodeURIComponent(lines.join('\n'))}`;
    note.hidden = false;
    note.textContent = EN
      ? `A draft opens in your e-mail app. Please attach any files there and send it to ${to}.`
      : `E-posta uygulamanızda bir taslak açılır. Dosyalarınız varsa taslağa ekleyip ${to} adresine gönderin.`;
  });
});

// bağlantıyı kopyala
$$('main button[aria-label="Bağlantıyı kopyala"], main button[aria-label="Copy link"]').forEach(b =>
  b.addEventListener('click', async () => { await navigator.clipboard.writeText(location.href); b.textContent = '✓ ' + b.getAttribute('aria-label'); }));

// ürün ailesi rayı okları
const rail = $('.rail');
if (rail) $$('[data-rail]').forEach(b => b.addEventListener('click', () =>
  rail.scrollBy({ left: +b.dataset.rail * Math.min(rail.clientWidth * .8, 640), behavior: 'smooth' })));

// kaydırınca belirme
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px' });
  $$('.why-row, .steps li, .trust-grid li, .op-img').forEach(el => { el.classList.add('reveal'); io.observe(el); });
} else document.documentElement.classList.remove('js');
