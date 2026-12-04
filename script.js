/* ==========================================================================
   Alfredo Lomeli · Acabados y colocación de pisos — «A nivel 0»
   Un solo archivo, sin dependencias duras (anime.js es opcional con respaldo).
   ========================================================================== */

/* ÚNICO lugar donde vive el número (formato 52 + 10 dígitos). Vacío = se ocultan CTAs y envío. */
const WHATSAPP_NUMBER = "523221578331";

(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const desk = matchMedia('(min-width: 1024px)');
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const hasAnime = () => typeof window.anime === 'function';
  const ptr = { x: innerWidth / 2, y: innerHeight / 2, has: false };

  /* ---------- WhatsApp: todos los enlaces con data-wa ---------- */
  const waLink = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  function setupWA() {
    if (!WHATSAPP_NUMBER) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener noreferrer'; });
    const digits = WHATSAPP_NUMBER.replace(/\D/g, '');
    const l = digits.slice(-10);
    const pretty = `${l.slice(0, 3)} ${l.slice(3, 6)} ${l.slice(6)}`;
    $$('[data-tel]').forEach((a) => { a.href = 'tel:+' + digits; if (a.dataset.tel === 'text' && a.textContent.trim() === 'Teléfono') a.textContent = 'Tel. ' + pretty; });
  }

  /* ---------- Cargador ---------- */
  let heroStarted = false;
  function heroGo() {
    if (heroStarted) return; heroStarted = true;
    const words = $$('h1 .w');
    if (hasAnime() && !reduce) {
      root.classList.add('hero-anime');
      root.classList.add('hero-go');
      try {
        window.anime({ targets: words, translateY: ['112%', '0%'], duration: 1300, delay: window.anime.stagger(90), easing: 'easeOutExpo',
          complete: () => { words.forEach((w) => (w.style.transform = '')); root.classList.remove('hero-anime'); } });
      } catch (e) { root.classList.remove('hero-anime'); }
      setTimeout(() => { root.classList.remove('hero-anime'); words.forEach((w) => (w.style.transform = '')); }, 3800);
      const deg = { v: 3.2 }, out = $('#hud-deg');
      try { window.anime({ targets: deg, v: 0, duration: 2200, easing: 'easeOutQuad', update: () => { out.textContent = deg.v.toFixed(1); } }); } catch (e) { /* respaldo: queda 0.0 */ }
    } else root.classList.add('hero-go');
  }
  function loader() {
    const el = $('#loader'), cnt = $('#loader-count');
    const dur = reduce ? 400 : 1800;
    const set = (k) => { cnt.textContent = String(Math.round(k * 100)).padStart(2, '0') + ' %'; };
    if (hasAnime() && !reduce) {
      const o = { v: 0 };
      try { window.anime({ targets: o, v: 1, duration: dur - 100, easing: 'easeInOutQuad', update: () => set(o.v), complete: () => set(1) }); } catch (e) { set(1); }
    } else {
      const t0 = performance.now();
      const step = (now) => { const k = clamp((now - t0) / (dur - 100)); set(1 - Math.pow(1 - k, 3)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    setTimeout(() => { root.classList.remove('loading'); heroGo(); }, dur);
    setTimeout(() => { el.classList.add('gone'); }, dur + 600);
  }

  /* ---------- Revelado (IntersectionObserver + respaldo por geometría) ---------- */
  const revealEls = [];
  function reveal() {
    $$('.rv,.wipe,.ic,.card').forEach((e) => revealEls.push(e));
    const show = (el) => el.classList.add('in');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      revealEls.forEach((e) => io.observe(e));
    }
    const geo = (strict) => {
      const vh = innerHeight;
      revealEls.forEach((el) => {
        if (el.classList.contains('in')) return;
        const r = el.getBoundingClientRect();
        if (r.height === 0 && r.width === 0) return;
        if (r.top < vh * (strict ? 0.9 : 1) && r.bottom > 0) show(el);
      });
    };
    let q = false;
    const sched = () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; geo(true); }); };
    addEventListener('scroll', sched, { passive: true });
    addEventListener('resize', sched);
    setTimeout(() => geo(true), 2000);
    setTimeout(() => geo(false), 4000);
    setTimeout(() => revealEls.forEach(show), 7000); /* última red: nada queda oculto */
    geo(true);
  }

  /* ---------- Header, menú, scroll-spy ---------- */
  function header() {
    const hdr = $('#hdr'), burger = $('#burger'), menu = $('#menu');
    const setMenu = (open) => {
      menu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      root.classList.toggle('menu-open', open);
    };
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    desk.addEventListener && desk.addEventListener('change', () => { if (desk.matches) setMenu(false); });
    return { hdr };
  }

  /* ---------- Veta viva (canvas) ---------- */
  class VeinField {
    constructor(cv) {
      this.cv = cv; this.ctx = cv.getContext('2d'); this.dark = cv.dataset.vein === 'dark';
      this.sets = []; this.visible = false; this.t = 0; this.w = 0; this.h = 0;
      this.resize(true);
    }
    resize(force) {
      const r = this.cv.getBoundingClientRect();
      if (!force && Math.abs(r.width - this.w) < 2 && Math.abs(r.height - this.h) < 80) return;
      const dpr = Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.5 : 2);
      this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
      this.cv.width = Math.round(this.w * dpr); this.cv.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.sets = []; this.spawn();
      if (reduce) { this.sets[0].age = 999; this.draw(); }
    }
    col(k) {
      return this.dark ? [[244, 241, 235, 0.16], [63, 167, 163, 0.2], [232, 112, 42, 0.35]][k]
                       : [[20, 24, 26, 0.14], [63, 167, 163, 0.18], [232, 112, 42, 0.35]][k];
    }
    walk(list, x, y, ang, steps, w, k, delay, dur, depth) {
      const pts = [{ x, y }], br = [];
      const maxBr = depth === 0 ? 3 : 1;
      for (let i = 0; i < steps; i++) {
        ang += (Math.random() - 0.5) * 0.7; x += Math.cos(ang) * 14; y += Math.sin(ang) * 14;
        pts.push({ x, y });
        if (depth < 2 && br.length < maxBr && i > 4 && Math.random() < 0.12) br.push({ i, x, y, ang });
        if (x < -40 || x > this.w + 40 || y < -40 || y > this.h + 40) break;
      }
      list.push({ pts, w, k, delay, dur });
      br.forEach((b) => {
        const frac = b.i / pts.length;
        this.walk(list, b.x, b.y, b.ang + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6),
          Math.floor(8 + Math.random() * steps * 0.35), w * 0.65, Math.random() < 0.4 ? 1 : k, delay + frac * dur, dur * 0.5, depth + 1);
      });
    }
    spawn() {
      const n = 7 + Math.floor(Math.random() * 3), veins = [];
      for (let i = 0; i < n; i++) {
        const side = Math.floor(Math.random() * 4);
        let x, y;
        if (side === 0) { x = Math.random() * this.w; y = -10; } else if (side === 1) { x = this.w + 10; y = Math.random() * this.h; }
        else if (side === 2) { x = Math.random() * this.w; y = this.h + 10; } else { x = -10; y = Math.random() * this.h; }
        const ang = Math.atan2(this.h / 2 - y, this.w / 2 - x) + (Math.random() - 0.5) * 1.6;
        const steps = Math.min(170, Math.floor(((this.w + this.h) / 14) * (0.5 + Math.random() * 0.5)));
        const k = i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        this.walk(veins, x, y, ang, steps, k === 0 ? 1.4 + Math.random() : k === 1 ? 1 : 0.9, k, i * 0.5, 6 + Math.random() * 3, 0);
      }
      this.sets.push({ veins, age: 0, fade: 1, dying: false });
    }
    step(dt) {
      if (reduce) return;
      this.t += dt;
      const newest = this.sets[this.sets.length - 1];
      this.sets.forEach((s) => { s.age += dt; if (s.dying) s.fade = Math.max(0, s.fade - dt / 2.5); });
      if (newest && !newest.dying && newest.age > 16) { newest.dying = true; this.spawn(); }
      this.sets = this.sets.filter((s) => s.fade > 0);
    }
    draw() {
      const c = this.ctx; c.clearRect(0, 0, this.w, this.h);
      c.lineJoin = 'round'; c.lineCap = 'round';
      this.sets.forEach((s) => s.veins.forEach((v) => {
        const k = clamp((s.age - v.delay) / v.dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        const n = Math.floor(e * (v.pts.length - 1)) + 1;
        if (n < 2) return;
        const col = this.col(v.k);
        const breath = reduce ? 1 : 1 + 0.29 * Math.sin(this.t * 0.9 + v.delay);
        c.globalAlpha = col[3] * breath * s.fade;
        c.strokeStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
        c.lineWidth = v.w;
        c.beginPath(); c.moveTo(v.pts[0].x, v.pts[0].y);
        for (let j = 1; j < n - 1; j++) {
          const p = v.pts[j], q = v.pts[j + 1];
          c.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
        }
        c.lineTo(v.pts[n - 1].x, v.pts[n - 1].y); c.stroke();
      }));
      c.globalAlpha = 1;
    }
  }

  /* ---------- Estado compartido del bucle maestro ---------- */
  const fields = [];
  const progItems = [];
  const glowItems = [];
  let cursorEl = null, cur = { x: 0, y: 0 };
  let tiltEl = null, tilt = { x: 0, y: 0 };
  let marqAnims = [], marqRate = 1;
  let lens = null;
  let words = [], wordsOn = -1, manifEl = null;
  let steps = [], pframe = null, procActive = -1;
  let hc = null;
  let levelLbl = null, lastLvl = -1;
  let hdrEl = null, navLinks = [], spyIds = [];
  let cards = [], cardsVisible = false;
  let waF = null, formEl = null, heroEl = null, wasAway = false, showTip = () => {};
  let lastY = -1, lastScrollY = scrollY;

  function setupProgress() {
    $$('[data-p]').forEach((el) => progItems.push({ el, v: null, mode: el.dataset.p, vis: true }));
  }
  function targetP(el, mode) {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    if (mode === 'hero') return clamp(-r.top / Math.max(1, r.height));
    if (mode === 'obra') return clamp(-r.top / Math.max(1, r.height - vh));
    return clamp((vh - r.top) / (vh + r.height));
  }

  /* ---------- Manifiesto: palabras que se encienden ---------- */
  function setupManifest() {
    manifEl = $('#manif-text'); if (!manifEl) return;
    const text = manifEl.textContent.trim();
    manifEl.textContent = '';
    text.split(/\s+/).forEach((w, i, arr) => {
      const s = document.createElement('span'); s.className = 'wd'; s.textContent = w; manifEl.appendChild(s); words.push(s);
      if (i < arr.length - 1) manifEl.appendChild(document.createTextNode(' '));
    });
    if (reduce) words.forEach((w) => w.classList.add('on'));
  }

  /* ---------- Servicios ---------- */
  function setupServices() {
    const rows = $$('.svc'); if (!rows.length) return;
    let openIdx = 0;
    const sync = () => rows.forEach((r, i) => {
      const b = $('.svc__btn', r);
      const o = desk.matches ? true : i === openIdx;
      r.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o));
    });
    rows.forEach((r, i) => $('.svc__btn', r).addEventListener('click', () => {
      if (desk.matches) return;
      openIdx = openIdx === i ? -1 : i; sync();
    }));
    desk.addEventListener && desk.addEventListener('change', sync);
    sync();
    hc = { el: $('#hovercard'), img: $('#hovercard img'), x: 0, y: 0, on: false, init: false };
    if (!fine || !hc.el) { hc = null; return; }
    const show = (r) => {
      if (!desk.matches) return;
      hc.img.src = r.dataset.img; hc.img.style.objectPosition = r.dataset.pos || '50% 50%'; hc.img.style.filter = r.dataset.filter || '';
      hc.on = true; hc.el.classList.add('on');
    };
    const hide = () => { hc.on = false; hc.el.classList.remove('on'); };
    rows.forEach((r) => {
      r.addEventListener('mouseenter', () => show(r)); r.addEventListener('mouseleave', hide);
      r.addEventListener('focusin', () => { if (!hc.init) { hc.x = innerWidth * 0.6; hc.y = r.getBoundingClientRect().top; hc.init = true; } show(r); });
      r.addEventListener('focusout', hide);
    });
  }

  /* ---------- Proceso ---------- */
  function setupProcess() {
    steps = $$('.pstep'); pframe = $('#pframe'); if (!steps.length) return;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setStep(+e.target.dataset.i); }), { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach((s) => io.observe(s));
    }
    setStep(0);
  }
  const stepNames = ['REVISAMOS LA BASE', 'NIVELADORES Y PRIMERA PIEZA', 'CORTE Y AJUSTE', 'REJUNTE, PULIDO Y ENTREGA'];
  function setStep(i) {
    if (i === procActive || !pframe) return; procActive = i;
    steps.forEach((s, k) => s.classList.toggle('active', k === i));
    $$('.pframe__layer', pframe).forEach((l, k) => l.classList.toggle('on', k <= i));
    $('#pframe-lbl').textContent = `PASO 0${i + 1} / 04 — ${stepNames[i]}`;
    pframe.style.setProperty('--pp', (i + 1) / 4 * 0.92 + 0.04);
    pframe.parentElement.style.setProperty('--pp', (i + 1) / 4 * 0.92 + 0.04);
    $('.pframe__plus', pframe).style.top = `${((i + 1) / 4 * 0.92 + 0.04) * 100}%`;
  }

  /* ---------- Lupa ---------- */
  function setupLens() {
    const frame = $('#lens-frame'); if (!frame) return;
    lens = { frame, el: $('#lens'), tag: $('#lens-tag'), img: $('img', frame), x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hold: false, last: '' };
    const move = (e) => {
      const r = frame.getBoundingClientRect();
      lens.tx = clamp((e.clientX - r.left) / r.width, 0.05, 0.95); lens.ty = clamp((e.clientY - r.top) / r.height, 0.05, 0.95); lens.hold = true;
    };
    frame.addEventListener('pointermove', move); frame.addEventListener('pointerdown', move);
    ['pointerleave', 'pointerup', 'pointercancel'].forEach((ev) => frame.addEventListener(ev, () => { lens.hold = false; }));
  }
  function updateLens(t, dt) {
    if (!lens) return;
    const r = lens.frame.getBoundingClientRect();
    if (r.bottom < -50 || r.top > innerHeight + 50) return;
    if (!lens.hold) { lens.tx = clamp(0.5 + 0.28 * Math.sin(0.6 * t), 0.05, 0.95); lens.ty = clamp(0.5 + 0.34 * Math.sin(0.43 * t + 1), 0.05, 0.95); }
    const k = reduce ? 1 : 1 - Math.pow(1 - 0.12, dt * 60);
    lens.x = lerp(lens.x, lens.tx, k); lens.y = lerp(lens.y, lens.ty, k);
    const W = lens.frame.offsetWidth, H = lens.frame.offsetHeight, Z = 2.3;
    const imgH = W * 16 / 9, offY = (H - imgH) * 0.4;
    const fx = lens.x * W, fy = lens.y * H;
    const ls = lens.el.offsetWidth;
    const bw = W * Z, ix = fx * Z, iy = (fy - offY) * Z;
    lens.el.style.transform = `translate3d(${fx - W / 2}px,${fy - H / 2}px,0)`;
    lens.el.style.backgroundSize = `${bw}px auto`;
    lens.el.style.backgroundPosition = `${ls / 2 - ix}px ${ls / 2 - iy}px`;
    const tag = lens.y < 0.25 ? 'CENEFA' : lens.y > 0.72 ? 'ESQUINA' : lens.x < 0.4 ? 'JUNTA' : 'VITRAL';
    if (tag !== lens.last) { lens.tag.textContent = tag; lens.last = tag; }
  }

  /* ---------- Galería: filtros FLIP + lightbox ---------- */
  function setupGallery() {
    const bento = $('#bento'); if (!bento) return;
    const tiles = $$('.tile', bento);
    $$('.chipf').forEach((b) => b.addEventListener('click', () => {
      $$('.chipf').forEach((o) => { o.classList.toggle('is-on', o === b); o.setAttribute('aria-pressed', String(o === b)); });
      const f = b.dataset.f;
      const first = new Map(tiles.map((t) => [t, t.getBoundingClientRect()]));
      tiles.forEach((t) => { t.hidden = !(f === 'todos' || t.dataset.cat.split(' ').includes(f)); });
      bento.classList.toggle('filtered', f !== 'todos');
      if (reduce) return;
      tiles.filter((t) => !t.hidden).forEach((t) => {
        const a = first.get(t), n = t.getBoundingClientRect();
        if (!t.animate) return;
        if (!a.width) { t.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: ease }); return; }
        t.animate([{ transform: `translate(${a.left - n.left}px,${a.top - n.top}px) scale(${a.width / n.width},${a.height / n.height})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 550, easing: ease });
      });
    }));
    const dlg = $('#lb'), img = $('#lb-img'), cap = $('#lb-cap'), num = $('#lb-n');
    let list = [], idx = 0, opener = null;
    const render = () => {
      const t = list[idx], im = $('img', t);
      img.src = im.currentSrc || im.src; img.alt = im.alt; cap.textContent = im.alt;
      num.textContent = `${String(idx + 1).padStart(2, '0')}/${String(list.length).padStart(2, '0')}`;
    };
    const go = (d) => { idx = (idx + d + list.length) % list.length; render(); };
    tiles.forEach((t) => $('.tile__btn', t).addEventListener('click', () => {
      list = tiles.filter((x) => !x.hidden); idx = list.indexOf(t); opener = $('.tile__btn', t); render();
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    }));
    $('#lb-x').addEventListener('click', () => dlg.close());
    $('#lb-p').addEventListener('click', () => go(-1));
    $('#lb-n-btn').addEventListener('click', () => go(1));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { if (opener) opener.focus(); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
    let sx = 0;
    dlg.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
  }

  /* ---------- FAQ animado ---------- */
  function setupFaq() {
    $$('.faq details').forEach((d) => {
      const s = $('summary', d), c = $('.faq__a', d);
      s.addEventListener('click', (e) => {
        if (!c.animate || reduce) return;
        e.preventDefault();
        if (d.open) {
          const a = c.animate([{ height: c.offsetHeight + 'px' }, { height: '0px' }], { duration: 400, easing: ease });
          a.onfinish = () => { d.open = false; };
        } else {
          d.open = true;
          c.animate([{ height: '0px' }, { height: c.scrollHeight + 'px' }], { duration: 500, easing: ease });
        }
      });
    });
  }

  /* ---------- Curvas de nivel ---------- */
  function setupContours() {
    const g = $('#contours'); if (!g) return;
    g.textContent = '';
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 1; i <= 12; i++) {
      const R = 14 + i * 13.5, ph = [rnd() * 6, rnd() * 6, rnd() * 6], N = 40, pts = [];
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2;
        const r = R * (1 + 0.12 * Math.sin(2 * a + ph[0]) + 0.07 * Math.sin(3 * a + ph[1]) + 0.04 * Math.sin(5 * a + ph[2]));
        pts.push([200 + Math.cos(a) * r * 1.12, 200 + Math.sin(a) * r * 0.9]);
      }
      let d = '';
      pts.forEach((p, k) => {
        const q = pts[(k + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        d += k === 0 ? `M${((pts[N - 1][0] + p[0]) / 2).toFixed(1)} ${((pts[N - 1][1] + p[1]) / 2).toFixed(1)} ` : '';
        d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)} `;
      });
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d + 'Z'); path.setAttribute('class', 'contour');
      path.setAttribute('stroke-opacity', String(0.35 + (i % 4 === 0 ? 0.35 : 0)));
      path.style.animationDelay = `${-(i * 0.55).toFixed(2)}s`;
      g.appendChild(path);
    }
  }

  /* ---------- Formulario → WhatsApp ---------- */
  function setupForm() {
    formEl = $('#form'); if (!formEl) return;
    const btn = $('#form-submit'), live = $('#form-live'), txt = $('.btn__t', btn);
    const nombre = $('#f-nombre');
    const setErr = (id, field, msg) => { $('#' + id).textContent = msg; field.classList.toggle('bad', !!msg); };
    nombre.addEventListener('input', () => setErr('e-nombre', nombre.closest('.field'), ''));
    $$('input[name=tipo]', formEl).forEach((r) => r.addEventListener('change', () => setErr('e-tipo', $('#e-tipo').closest('.field'), '')));
    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      const v = (n) => (formEl.elements[n].value || '').trim();
      const tipoEl = formEl.querySelector('input[name=tipo]:checked');
      let ok = true;
      if (v('nombre').length < 2) { setErr('e-nombre', nombre.closest('.field'), 'Dime tu nombre para saber con quién platico.'); ok = false; }
      if (!tipoEl) { setErr('e-tipo', $('#e-tipo').closest('.field'), 'Elige qué vamos a colocar.'); ok = false; }
      if (!ok) { live.textContent = 'Revisa los campos marcados.'; (formEl.querySelector('.bad input') || nombre).focus(); return; }
      const parts = [`Hola Alfredo, soy ${v('nombre')}.`, `Quiero cotizar: ${tipoEl.value}.`];
      if (v('zona')) parts.push(`Zona: ${v('zona')}.`);
      if (v('m2')) parts.push(`Medidas aprox.: ${v('m2')} m².`);
      if (v('msg')) parts.push(v('msg'));
      parts.push('(Escribo desde tu página web).');
      const url = waLink(parts.join(' '));
      btn.classList.add('sent'); txt.textContent = '¡Listo! Abriendo WhatsApp…'; live.textContent = '¡Listo! Abriendo WhatsApp…';
      const w = window.open(url, '_blank');
      if (!w) location.href = url;
      setTimeout(() => { btn.classList.remove('sent'); txt.textContent = 'Enviar mi proyecto por WhatsApp'; live.textContent = ''; }, 4500);
    });
  }

  /* ---------- Tarjetas "por qué" (borde de luz) ---------- */
  function setupCards() {
    cards = $$('.card');
    cards.forEach((c) => c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
    const grid = $('.cards');
    if (grid && 'IntersectionObserver' in window) new IntersectionObserver((es) => { cardsVisible = es[0].isIntersecting; }).observe(grid); else cardsVisible = true;
  }

  /* ---------- Hero: celdas resaltadas ---------- */
  function setupCells() {
    const cells = $$('.cell'); heroEl = $('#inicio'); if (!cells.length || !heroEl || reduce) return;
    let vis = true;
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(heroEl);
    let n = 0;
    setInterval(() => {
      if (!vis || document.hidden) return;
      const size = parseFloat(getComputedStyle(heroEl).getPropertyValue('--cell')) || 64;
      const w = heroEl.clientWidth, h = heroEl.clientHeight;
      const c = cells[n++ % cells.length];
      c.style.transform = `translate(${Math.floor(Math.random() * (w / size)) * size}px,${Math.floor(Math.random() * (h / size)) * size}px)`;
      c.classList.add('lit'); setTimeout(() => c.classList.remove('lit'), 1600);
    }, 900);
  }

  /* ---------- Marquee (WAAPI + velocidad de scroll) ---------- */
  function setupMarquee() {
    if (reduce) { $$('.marq__track').forEach((t) => { t.style.animation = 'none'; }); return; }
    $$('.marq__track').forEach((t) => {
      if (!t.animate) return;
      t.style.animation = 'none';
      const rev = t.dataset.dir === 'rev';
      marqAnims.push(t.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: (rev ? 46 : 38) * 1000, iterations: Infinity, direction: rev ? 'reverse' : 'normal', easing: 'linear' }));
    });
  }

  /* ---------- WhatsApp flotante ---------- */
  function setupWaFloat() {
    waF = $('#wa-float'); const tip = $('#wa-tip'); if (!waF) return;
    let tmr;
    showTip = () => { tip.classList.add('show'); clearTimeout(tmr); tmr = setTimeout(() => tip.classList.remove('show'), 6000); };
    setTimeout(showTip, 4000);
  }

  /* ---------- Un solo bucle maestro ---------- */
  function setupInput() {
    addEventListener('pointermove', (e) => {
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.has = e.pointerType === 'mouse' || e.pointerType === 'pen';
      if (cursorEl && ptr.has) cursorEl.classList.add('on');
    }, { passive: true });
    if (fine) {
      cursorEl = $('.cursor');
      document.addEventListener('mouseover', (e) => {
        if (!cursorEl) return;
        const t = e.target.closest && e.target.closest('a,button,label,summary,.tile');
        cursorEl.classList.toggle('big', !!t);
        cursorEl.classList.toggle('view', !!(e.target.closest && e.target.closest('.tile')));
      });
      document.addEventListener('mouseleave', () => cursorEl && cursorEl.classList.remove('on'));
    }
    tiltEl = $('#tilt');
    $$('[data-glow]').forEach((el) => {
      const o = { el, x: 0, y: 0, vis: true };
      if ('IntersectionObserver' in window) new IntersectionObserver((es) => { o.vis = es[0].isIntersecting; }).observe(el);
      glowItems.push(o);
    });
    $$('canvas[data-vein]').forEach((cv) => {
      try {
        const f = new VeinField(cv); fields.push(f);
        if ('IntersectionObserver' in window) new IntersectionObserver((es) => { f.visible = es[0].isIntersecting; }).observe(cv); else f.visible = true;
      } catch (e) { /* sin canvas: no pasa nada */ }
    });
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => fields.forEach((f) => f.resize()), 200); });
    levelLbl = $('#level-lbl'); hdrEl = $('#hdr');
    navLinks = $$('.hdr__nav a'); spyIds = navLinks.map((a) => a.getAttribute('href').slice(1));
    heroEl = heroEl || $('#inicio');
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - loop.last) / 1000 || 0.016); loop.last = now;
    const t = now / 1000, vh = innerHeight, y = scrollY;
    const kk = (f) => 1 - Math.pow(1 - f, dt * 60);

    /* progreso por sección (con lerp .08) */
    progItems.forEach((it) => {
      const tg = targetP(it.el, it.mode);
      it.v = it.v === null || reduce ? tg : lerp(it.v, tg, it.mode === 'tile' ? kk(0.14) : kk(0.08));
      if (Math.abs(it.v - tg) < 0.0004) it.v = tg;
      const s = it.v.toFixed(4);
      if (it.s !== s) { it.s = s; it.el.style.setProperty('--p', s); }
    });

    /* cursor */
    if (cursorEl && ptr.has) {
      cur.x = lerp(cur.x, ptr.x, kk(0.18)); cur.y = lerp(cur.y, ptr.y, kk(0.18));
      cursorEl.style.transform = `translate3d(${cur.x}px,${cur.y}px,0)`;
    }

    /* reflejo de luz pulida */
    glowItems.forEach((g) => {
      if (!g.vis) return;
      const r = g.el.getBoundingClientRect();
      let tx, ty;
      if (ptr.has) { tx = ptr.x - r.left; ty = ptr.y - r.top; }
      else { tx = r.width * (0.5 + 0.3 * Math.sin(t * 0.4)); ty = Math.min(r.height, vh) * (0.4 + 0.25 * Math.sin(t * 0.31 + 1)); }
      g.x = lerp(g.x || tx, tx, kk(0.08)); g.y = lerp(g.y || ty, ty, kk(0.08));
      g.el.style.setProperty('--mx', g.x.toFixed(1) + 'px'); g.el.style.setProperty('--my', g.y.toFixed(1) + 'px');
    });

    /* inclinación de las losas */
    if (tiltEl && !reduce) {
      const tx = ptr.has ? (ptr.x / innerWidth - 0.5) * 16 : Math.sin(t * 0.3) * 5;
      const ty = ptr.has ? -(ptr.y / vh - 0.5) * 12 : Math.cos(t * 0.24) * 3;
      tilt.x = lerp(tilt.x, tx, kk(0.06)); tilt.y = lerp(tilt.y, ty, kk(0.06));
      tiltEl.style.setProperty('--rx', tilt.x.toFixed(2) + 'deg'); tiltEl.style.setProperty('--ry', tilt.y.toFixed(2) + 'deg');
    }

    /* venas */
    fields.forEach((f) => { if (f.visible && !document.hidden) { f.step(dt); f.draw(); } });

    /* marquee: velocidad ligada al scroll */
    if (marqAnims.length) {
      const v = Math.abs(y - lastY);
      marqRate = lerp(marqRate, 1 + Math.min(3, v / 10), kk(0.08));
      marqAnims.forEach((a) => { a.playbackRate = marqRate; });
    }

    /* lupa */
    updateLens(t, dt);

    /* tarjeta que sigue al cursor (servicios) */
    if (hc && hc.on) {
      const tx = ptr.x + 28, ty = ptr.y - 170;
      if (!hc.init) { hc.x = tx; hc.y = ty; hc.init = true; }
      const px = hc.x; hc.x = lerp(hc.x, tx, kk(0.14)); hc.y = lerp(hc.y, ty, kk(0.14));
      const rot = clamp((hc.x - px) * 1.2, -6, 6);
      hc.el.style.transform = `translate3d(${hc.x}px,${hc.y}px,0) rotate(${rot}deg)`;
    }

    /* tarjetas "por qué": ángulo del borde de luz */
    if (cardsVisible && !reduce) cards.forEach((c, i) => c.style.setProperty('--ang', ((t * 24 + i * 70) % 360).toFixed(1) + 'deg'));

    /* cosas que solo cambian al hacer scroll */
    if (y !== lastY) {
      const max = Math.max(1, document.documentElement.scrollHeight - vh), sp = clamp(y / max);
      root.style.setProperty('--sp', sp.toFixed(4));
      const pct = Math.round(sp * 100);
      if (levelLbl && pct !== lastLvl) { levelLbl.textContent = `NIVEL ${pct} %`; lastLvl = pct; }
      if (hdrEl) hdrEl.classList.toggle('compact', y > 80);
      /* scroll-spy */
      let cur2 = '';
      spyIds.forEach((id) => { const s = document.getElementById(id); if (!s) return; const r = s.getBoundingClientRect(); if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) cur2 = id; });
      navLinks.forEach((a) => { if (a.getAttribute('href') === '#' + cur2) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      /* proceso: paso activo y conectores (respaldo por geometría) */
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        if (r.top < vh * 0.85) s.classList.add('seen');
        if (desk.matches && r.top < vh * 0.55 && r.bottom > vh * 0.45) setStep(i);
      });
      /* manifiesto */
      if (manifEl && !reduce) {
        const r = manifEl.getBoundingClientRect();
        const k = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
        const n = Math.round(k * words.length * 1.12);
        if (n !== wordsOn) { wordsOn = n; words.forEach((w, i) => w.classList.toggle('on', i < n)); }
      }
      /* WhatsApp flotante */
      if (waF) {
        if (formEl) { const fr = formEl.getBoundingClientRect(); waF.classList.toggle('lift', fr.top < vh && fr.bottom > 0); }
        if (y > vh * 1.1) wasAway = true;
        if (wasAway && y < vh * 0.4) { wasAway = false; showTip(); }
      }
    }
    lastY = y;
    requestAnimationFrame(loop);
  }
  loop.last = performance.now();

  /* ---------- Volver arriba ---------- */
  function setupTop() {
    const b = $('#totop'); if (b) b.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  }

  /* ---------- Arranque ---------- */
  function init() {
    setupWA(); header(); loader(); reveal();
    setupManifest(); setupServices(); setupProcess(); setupLens(); setupGallery(); setupFaq(); setupContours();
    setupForm(); setupCards(); setupMarquee(); setupWaFloat(); setupTop(); setupProgress(); setupInput(); setupCells();
    requestAnimationFrame(loop);
    /* si anime.js llega tarde, el cargador y el hero ya corren con sus respaldos CSS */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
