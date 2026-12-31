/* Korza — motion and interaction */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  $$('[data-book]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- smooth scroll (desktop only) ---------- */
  let lenis = null;
  if (window.Lenis && !reduce && fine) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]'); if (!a) return;
    const u = new URL(a.href);
    if (u.origin !== location.origin || u.pathname !== location.pathname || u.hash.length < 2) return;
    const t = $(u.hash); if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { offset: -90, duration: 1.4 });
    else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', u.hash);
  });

  /* ---------- reveal on scroll, staggered ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; io.unobserve(el);
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal') && !c.classList.contains('in'));
    const d = Math.min(sibs.indexOf(el), 5) * 0.09;
    el.style.setProperty('--d', d + 's');
    el.classList.add('in');
    setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); }, 1300 + d * 1000);
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- count-up stats ---------- */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, m = el.textContent.trim().match(/^(\d+)(\+?)$/);
    if (!m || reduce) return;
    const end = +m[1], t0 = performance.now(), dur = 1400;
    const tick = t => { const p = clamp((t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 4))); el.textContent = v + m[2]; if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* ---------- morphing headline word ---------- */
  $$('.morph').forEach(el => {
    const words = el.dataset.words.split(','), [a, b] = el.children;
    if (reduce || words.length < 2) return;
    let i = 0;
    const pad = el.offsetWidth - a.offsetWidth;
    const set = (node, f) => { node.style.filter = `blur(${Math.min(8 / Math.max(f, 0.001) - 8, 100)}px)`; node.style.opacity = Math.pow(f, 0.4); };
    const run = () => {
      const next = words[(i + 1) % words.length];
      el.style.width = el.offsetWidth + 'px';
      b.textContent = next; b.style.opacity = 0;
      const w = b.offsetWidth + pad;
      el.classList.add('morphing');
      requestAnimationFrame(() => { el.style.width = w + 'px'; });
      const t0 = performance.now(), dur = 1100;
      const step = t => {
        const f = clamp((t - t0) / dur);
        set(b, f); set(a, 1 - f);
        if (f < 1) return requestAnimationFrame(step);
        a.textContent = next; a.style.filter = ''; a.style.opacity = '';
        b.textContent = ''; b.style.filter = ''; b.style.opacity = 0;
        el.classList.remove('morphing'); i = (i + 1) % words.length;
        setTimeout(run, 2100);
      };
      requestAnimationFrame(step);
    };
    setTimeout(run, 2600);
    addEventListener('resize', () => { el.style.width = ''; });
  });

  /* ---------- scroll-lit statement ---------- */
  const scrubs = $$('.scrub').map(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    return { el, words: $$('.w', el) };
  });

  /* ---------- hero fan ---------- */
  const fan = $('[data-fan]');
  if (fan && !reduce) {
    fan.classList.add('pre');
    requestAnimationFrame(() => requestAnimationFrame(() => fan.classList.remove('pre')));
    setTimeout(() => fan.classList.add('live'), 2100);
  }

  /* ---------- mobile menu ---------- */
  const burger = $('.nav-burger');
  if (burger) {
    const nv = burger.closest('.nav');
    const set = o => { nv.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
    burger.addEventListener('click', () => set(!nv.classList.contains('open')));
    $$('.nav-links a', nv).forEach(l => l.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  /* ---------- sticky stacked cards ---------- */
  const stacks = $$('.stack').map(s => $$('.stack-card', s));

  /* ---------- scroll-driven updates ---------- */
  const bar = $('.progress'), nav = $('.nav');
  let lastY = scrollY, ticking = false;
  const update = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.setProperty('--p', clamp(y / max));
    if (nav) { nav.classList.toggle('hide', y > lastY && y > 500 && !nav.classList.contains('open')); nav.classList.toggle('solid', y > 40); }
    if (fan && y < vh * 1.6) fan.style.setProperty('--p', reduce ? 0 : clamp(y / (vh * 0.55)).toFixed(3));
    lastY = y;
    scrubs.forEach(({ el, words }) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const p = reduce ? 1 : clamp((vh * 0.82 - r.top) / (r.height + vh * 0.32));
      const n = Math.round(p * words.length);
      words.forEach((w, k) => w.classList.toggle('lit', k < n));
    });
    if (!reduce) stacks.forEach(cards => cards.forEach((c, k) => {
      const nx = cards[k + 1]; if (!nx) return;
      const d = nx.getBoundingClientRect().top - c.getBoundingClientRect().top;
      const p = clamp(1 - (d - 22) / c.offsetHeight);
      c.style.transform = `scale(${1 - 0.06 * p})`;
      c.style.filter = `brightness(${1 - 0.45 * p})`;
    }));
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();

  /* ---------- work tabs ---------- */
  $$('.wt').forEach(wt => {
    const tabs = $$('.wt-tab', wt), panels = $$('.wt-panel', wt), list = $('.wt-tabs', wt);
    let cur = 0, timer = null, auto = !reduce, visible = false, hover = false;
    const show = k => {
      cur = (k + tabs.length) % tabs.length;
      tabs.forEach((t, j) => { const on = j === cur; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p, j) => p.classList.toggle('on', j === cur));
      const t = tabs[cur];
      if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - 16, behavior: 'smooth' });
    };
    const play = () => {
      clearTimeout(timer); wt.classList.remove('auto');
      if (!auto || !visible || hover) return;
      void wt.offsetWidth; wt.classList.add('auto');
      timer = setTimeout(() => { show(cur + 1); play(); }, 6000);
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { auto = false; show(k); play(); });
      t.addEventListener('keydown', e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
        e.preventDefault(); auto = false; show(cur + d); tabs[cur].focus(); play();
      });
    });
    wt.addEventListener('mouseenter', () => { hover = true; play(); });
    wt.addEventListener('mouseleave', () => { hover = false; play(); });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; play(); }, { threshold: 0.35 }).observe(wt);
  });

  /* ---------- pointer: spotlight, tilt, magnetic, blob parallax ---------- */
  if (fine && !reduce) {
    document.addEventListener('pointermove', e => {
      const c = e.target.closest && e.target.closest('.card,.svc,.plan,.mk,.stack-card,.fq,.inc');
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    }, { passive: true });
    $$('.ig-card,.founder-photo,.plan').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = 'transform .12s linear';
        el.style.transform = `perspective(900px) rotateX(${-y * 5}deg) rotateY(${x * 6}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)'; el.style.transform = ''; });
    });
    $$('.btn-lg').forEach(el => {
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px,${(e.clientY - r.top - r.height / 2) * 0.3}px)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    const blobs = $$('.hero .blobs');
    if (blobs.length) addEventListener('pointermove', e => {
      const x = (e.clientX / innerWidth - 0.5) * 60, y = (e.clientY / innerHeight - 0.5) * 60;
      blobs.forEach(b => { b.style.setProperty('--px', x + 'px'); b.style.setProperty('--py', y + 'px'); });
    }, { passive: true });
  }

  /* ---------- live site previews ---------- */
  const sm = $('#smodal');
  if (sm) {
    const img = $('#sm-img'), ti = $('#sm-t'), de = $('#sm-d'), li = $('#sm-l'); let last = null;
    const close = () => { sm.classList.remove('on'); setTimeout(() => { sm.hidden = true; }, 350); document.documentElement.style.overflow = ''; if (lenis) lenis.start(); if (last) last.focus(); };
    $$('[data-site]').forEach(b => b.addEventListener('click', () => {
      last = b; img.src = b.dataset.img; img.alt = b.dataset.name + ' website'; ti.textContent = b.dataset.name; de.textContent = b.dataset.desc; li.href = b.dataset.url;
      sm.hidden = false; document.documentElement.style.overflow = 'hidden'; if (lenis) lenis.stop();
      requestAnimationFrame(() => requestAnimationFrame(() => sm.classList.add('on'))); $('#sm-x').focus();
    }));
    $('#sm-x').addEventListener('click', close);
    sm.addEventListener('click', e => { if (e.target === sm) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !sm.hidden) close(); });
  }

  /* ---------- landing page: day counter, timeline, sticky CTA ---------- */
  const dayEl = $('[data-day]');
  if (dayEl && !reduce) {
    const t0 = performance.now();
    setInterval(() => { const p = ((performance.now() - t0) % 9000) / 9000; dayEl.textContent = p > 0.78 ? 'Live' : 'Day ' + Math.min(7, 1 + Math.floor(p / 0.78 * 7)); }, 200);
  } else if (dayEl) dayEl.textContent = 'Day 7';
  const tl = $('[data-tl]'), sticky = $('.lp-sticky'), wlForm = $('#waitlist');
  if (tl || sticky) {
    const steps = tl ? $$('.tl-step', tl) : [];
    const f = () => {
      if (tl) { const r = tl.getBoundingClientRect(); const p = clamp((innerHeight * 0.78 - r.top) / (r.height + innerHeight * 0.2)); tl.style.setProperty('--tp', reduce ? 1 : p.toFixed(3)); steps.forEach((s, k) => s.classList.toggle('on', reduce || p > (k + 0.15) / steps.length)); }
      if (sticky && wlForm) { const r = wlForm.getBoundingClientRect(); sticky.classList.toggle('show', r.bottom < 0 || r.top > innerHeight); }
    };
    addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  }

  /* ---------- waitlist form ---------- */
  if (wlForm) {
    const src = wlForm.querySelector('input[type=hidden]');
    const q = new URLSearchParams(location.search), keep = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
    let saved = {}; try { saved = JSON.parse(sessionStorage.getItem('kz_src') || '{}'); } catch (e) {}
    keep.forEach(k => { if (q.get(k)) saved[k] = q.get(k).slice(0, 120); });
    if (!saved.ref && document.referrer && !document.referrer.includes(location.host)) saved.ref = document.referrer.slice(0, 120);
    try { sessionStorage.setItem('kz_src', JSON.stringify(saved)); } catch (e) {}
    const err = $('.wl-err', wlForm), btn = $('.wl-submit', wlForm);
    wlForm.addEventListener('submit', async e => {
      e.preventDefault(); err.hidden = true;
      if (wlForm.company_site.value) return;
      let ok = true;
      $$('[required]', wlForm).forEach(i => { const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value.trim())); i.classList.toggle('bad', bad); if (bad && ok) { i.focus(); ok = false; } });
      if (!ok) return;
      src.value = Object.entries(saved).map(([k, v]) => k + '=' + v).join(' | ') || 'direct';
      const data = new FormData(wlForm); data.delete('company_site');
      btn.disabled = true; btn.firstElementChild.textContent = 'Sending…';
      try {
        await fetch(wlForm.action, { method: 'POST', mode: 'no-cors', body: data });
        window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'waitlist_signup' });
        if (window.gtag) gtag('event', 'generate_lead', { form: 'website_waitlist' });
        if (window.fbq) fbq('track', 'Lead');
        if (window.clarity) clarity('event', 'waitlist_signup');
        location.href = wlForm.dataset.thanks;
      } catch (x) { err.hidden = false; btn.disabled = false; btn.firstElementChild.textContent = 'Join the waitlist'; }
    });
    $$('input,textarea', wlForm).forEach(i => i.addEventListener('input', () => i.classList.remove('bad')));
  }

  /* ---------- Instagram embeds, loaded when near ---------- */
  const igs = $('.ig-embeds');
  if (igs) new IntersectionObserver((es, o) => {
    if (!es[0].isIntersecting) return; o.disconnect();
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.instagram.com/embed.js'; document.body.appendChild(s);
  }, { rootMargin: '700px' }).observe(igs);
})();

/* announcement bar */
(function(){var b=document.querySelector('[data-topbar]');if(!b)return;
try{if(sessionStorage.getItem('kz_tb')==='0'){b.classList.add('off');return}}catch(e){}
var c=b.querySelector('.tb-close');if(c)c.addEventListener('click',function(){b.classList.add('off');try{sessionStorage.setItem('kz_tb','0')}catch(e){}});
})();
