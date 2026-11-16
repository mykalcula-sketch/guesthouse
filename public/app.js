// Guest house website — browser behaviour.
// The server re-checks everything; these checks only give faster feedback.
// All text comes from the page (#site-data), so English and Amharic share this file.
(function () {
  'use strict';

  var site = {};
  var T = {};
  var today = '';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(tpl, values) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return k in values ? String(values[k]) : m; }); }

  // ---------------------------------------------------------------- dates
  function todayString() {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', { timeZone: site.timezone || 'Africa/Addis_Ababa', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
      var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
      return get('year') + '-' + get('month') + '-' + get('day');
    } catch (_err) { // very old browsers without time-zone support
      return new Date().toISOString().slice(0, 10);
    }
  }
  function parseDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var ts = Date.UTC(y, mo - 1, d);
    var c = new Date(ts);
    if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) return null;
    return ts;
  }
  function addDays(v, n) {
    var ts = parseDate(v);
    return ts === null ? '' : new Date(ts + n * 86400000).toISOString().slice(0, 10);
  }
  function nights(a, b) {
    var x = parseDate(a), y = parseDate(b);
    return x === null || y === null ? null : Math.round((y - x) / 86400000);
  }
  function describe(n) {
    var d = T.duration || {};
    var nightStr = function (k) { return fmt(k === 1 ? d.night1 : d.nights, { n: k }); };
    var s = nightStr(n);
    if (n >= 28) {
      var mo = Math.floor(n / 30);
      return s + ' (' + (mo >= 1 ? fmt(mo === 1 ? d.month1 : d.months, { n: mo }) : d.aboutFourWeeks) + ')';
    }
    if (n >= 7) {
      var w = Math.floor(n / 7), r = n % 7;
      return s + ' (' + fmt(w === 1 ? d.week1 : d.weeks, { n: w }) + (r ? ' + ' + nightStr(r) : '') + ')';
    }
    return s;
  }
  function fmtDate(v) {
    var ts = parseDate(v);
    if (ts === null) return v;
    try {
      return new Intl.DateTimeFormat(site.dateLocale || 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ts));
    } catch (_err) {
      return v;
    }
  }

  function pairDates(form) {
    var ci = form.elements.checkIn, co = form.elements.checkOut;
    if (!ci || !co) return;
    ci.min = today;
    co.min = addDays(today, 1);
    ci.addEventListener('change', function () {
      if (parseDate(ci.value) !== null) {
        co.min = addDays(ci.value, 1);
        if (co.value && co.value <= ci.value) co.value = addDays(ci.value, 1);
      }
    });
  }

  // ---------------------------------------------------------------- validation
  var PHONE = /^\+[1-9]\d{7,14}$/;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function unitById(id) { return (site.units || []).find(function (u) { return u.id === id; }); }

  function validateStay(v, errors) {
    var e = T.errors || {};
    if (!v.checkIn) errors.checkIn = e.checkInRequired;
    else if (parseDate(v.checkIn) === null) errors.checkIn = e.checkInInvalid;
    else if (v.checkIn < today) errors.checkIn = e.checkInPast;
    if (!v.checkOut) errors.checkOut = e.checkOutRequired;
    else if (parseDate(v.checkOut) === null) errors.checkOut = e.checkOutInvalid;
    else if (!errors.checkIn && v.checkOut <= v.checkIn) errors.checkOut = e.checkOutAfter;
    var g = String(v.guests || '').trim();
    if (!/^-?\d+$/.test(g)) errors.guests = e.guestsRequired;
    else if (+g < 1) errors.guests = e.guestsMin;
    else if (+g > 30) errors.guests = e.guestsMax;
    else {
      var u = v.unitId && v.unitId !== 'any' ? unitById(v.unitId) : null;
      if (u && u.maxGuests && +g > u.maxGuests) errors.guests = fmt(e.unitMaxGuests, { unit: u.name, n: u.maxGuests });
    }
    return errors;
  }

  function validateBooking(v) {
    var e = T.errors || {};
    var errors = validateStay(v, {});
    if ((v.fullName || '').trim().length < 2) errors.fullName = e.nameRequired;
    var phone = (v.phone || '').replace(/[\s\-().]/g, '');
    if (!phone) errors.phone = e.phoneRequired;
    else if (!PHONE.test(phone)) errors.phone = e.phoneCountryCode;
    var email = (v.email || '').trim();
    if (email && !EMAIL.test(email)) errors.email = e.emailInvalid;
    if (!v.contactMethod) errors.contactMethod = e.contactMethod;
    else if (v.contactMethod === 'email' && !email) errors.email = e.emailRequired;
    return errors;
  }

  function formValues(form) {
    var out = {};
    new FormData(form).forEach(function (val, key) { out[key] = typeof val === 'string' ? val : ''; });
    return out;
  }

  function showErrors(form, errors) {
    $all('[data-error-for]', form).forEach(function (el) {
      var name = el.getAttribute('data-error-for');
      var msg = errors[name];
      var field = el.closest('.field');
      var input = form.elements[name];
      if (!el.id) el.id = 'err-' + (form.id || 'f') + '-' + name;
      el.textContent = msg || '';
      el.hidden = !msg;
      if (field) field.classList.toggle('has-error', !!msg);
      var inputs = input && input.length && !input.tagName ? Array.prototype.slice.call(input) : input ? [input] : [];
      inputs.forEach(function (i) {
        if (msg) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-errormessage', el.id); }
        else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-errormessage'); }
      });
    });
    var first = Object.keys(errors)[0];
    if (first && form.elements[first]) {
      var target = form.elements[first];
      if (target.length && !target.tagName) target = target[0];
      if (target.focus) target.focus();
    }
  }

  function setBusy(btn, busy) {
    if (!btn) return;
    if (!btn.dataset.labelIdle) btn.dataset.labelIdle = btn.textContent;
    btn.disabled = busy;
    btn.setAttribute('aria-busy', busy ? 'true' : 'false');
    btn.textContent = busy ? btn.dataset.labelBusy || '…' : btn.dataset.labelIdle;
  }

  function postJSON(url, body) {
    body.lang = site.lang || 'en';
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; }); });
  }

  // ---------------------------------------------------------------- WhatsApp message
  function whatsappText(extra) {
    var w = T.whatsapp || {};
    var bf = $('[data-booking-form]');
    var hf = $('[data-search-form]');
    var v = bf ? formValues(bf) : {};
    var h = hf ? formValues(hf) : {};
    var checkIn = v.checkIn || h.checkIn, checkOut = v.checkOut || h.checkOut;
    var unitId = v.unitId && v.unitId !== 'any' ? v.unitId : h.unitId;
    var guests = (v.checkIn ? v.guests : h.guests) || '';
    var lines = [w.hello];
    if (extra) lines.push(extra);
    if (checkIn && checkOut && parseDate(checkIn) !== null && parseDate(checkOut) !== null && checkOut > checkIn) {
      lines.push(fmt(w.dates, { from: fmtDate(checkIn), to: fmtDate(checkOut), duration: describe(nights(checkIn, checkOut)) }));
    }
    var unit = unitId && unitId !== 'any' ? unitById(unitId) : null;
    if (unit) lines.push(fmt(w.unit, { unit: unit.name }));
    if (guests && +guests > 0) lines.push(fmt(w.guests, { n: guests }));
    if (v.fullName) lines.push(fmt(w.name, { name: v.fullName.trim() }));
    return lines.join('\n');
  }

  // ---------------------------------------------------------------- page-wide listeners (attached once)
  var header, toggle, menu, mobileCta, heroEl, bookingEl;
  var heroVisible = true, bookingVisible = false;
  var observers = [];

  function setMenu(open) {
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    $('[data-icon-open]', toggle).hidden = open;
    $('[data-icon-close]', toggle).hidden = !open;
    $('[data-label-open]', toggle).hidden = open;
    $('[data-label-close]', toggle).hidden = !open;
  }

  var chromeState = '';
  var chromeQueued = false;
  function updateChrome() {
    var scrolled = window.scrollY > 8;
    var cta = !heroVisible && !bookingVisible;
    var state = scrolled + '|' + cta;
    if (state === chromeState) return; // nothing changed: no work during scrolling
    chromeState = state;
    if (header) header.classList.toggle('is-scrolled', scrolled);
    if (mobileCta) {
      mobileCta.hidden = false;
      mobileCta.classList.toggle('is-visible', cta);
    }
  }
  function onScroll() {
    if (chromeQueued) return;
    chromeQueued = true;
    window.requestAnimationFrame(function () { chromeQueued = false; updateChrome(); });
  }

  // ---------------------------------------------------------------- light / dark mode
  function currentTheme() {
    var set = document.documentElement.getAttribute('data-theme');
    if (set === 'dark' || set === 'light') return set;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function syncThemeButtons() {
    var dark = currentTheme() === 'dark';
    $all('[data-theme-toggle]').forEach(function (b) {
      var label = b.getAttribute(dark ? 'data-label-light' : 'data-label-dark');
      b.setAttribute('aria-label', label);
      b.setAttribute('title', label);
    });
  }
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', syncThemeButtons);
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    if (t.closest('[data-theme-toggle]')) {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { window.localStorage.setItem('gh-theme', next); } catch (_err) { /* not saved; still switches */ }
      syncThemeButtons();
    }
    var wa = t.closest('a[data-whatsapp]');
    if (wa) wa.href = 'https://wa.me/' + wa.getAttribute('data-whatsapp') + '?text=' + encodeURIComponent(whatsappText());

    if (toggle && t.closest('[data-nav-toggle]')) setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    if (menu && t.closest('[data-mobile-menu] a')) setMenu(false);

    var opener = t.closest('[data-open-dialog]');
    if (opener) {
      var d = document.getElementById(opener.getAttribute('data-open-dialog'));
      if (d && d.showModal) { d.showModal(); d._opener = opener; }
    }

    var req = t.closest('[data-request-unit]');
    if (req) {
      var dlg = req.closest('dialog');
      if (dlg) { dlg._requested = true; dlg.close(); }
      requestUnit(req.getAttribute('data-request-unit'));
    }

    var focus = t.closest('[data-focus-target]');
    if (focus) {
      var target = document.getElementById(focus.getAttribute('data-focus-target'));
      if (target) setTimeout(function () { target.focus({ preventScroll: true }); }, 450);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && toggle && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });
  window.addEventListener('scroll', onScroll, { passive: true });

  // Never show a broken image: swap to the illustration.
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    var fb = img.getAttribute('data-fallback');
    if (fb && img.getAttribute('src') !== fb) {
      img.src = fb;
      var fig = img.closest('.media');
      if (fig) fig.classList.add('is-fallback');
    }
  }, true);

  // ---------------------------------------------------------------- booking helpers
  function copyStayToBooking(values, unitId) {
    var bf = $('[data-booking-form]');
    if (!bf) return;
    ['checkIn', 'checkOut', 'guests'].forEach(function (k) { if (values[k]) bf.elements[k].value = values[k]; });
    if (bf.elements.checkIn.value) bf.elements.checkOut.min = addDays(bf.elements.checkIn.value, 1);
    if (unitId) bf.elements.unitId.value = unitId;
    updateDuration();
  }

  function requestUnit(unitId) {
    var sf = $('[data-search-form]');
    var bf = $('[data-booking-form]');
    var stay = sf ? formValues(sf) : {};
    var bv = bf ? formValues(bf) : {};
    copyStayToBooking(bv.checkIn ? {} : stay, unitId);
    var target = bf && bf.elements.fullName;
    if (target) setTimeout(function () { target.focus({ preventScroll: true }); }, 500);
  }

  function updateDuration() {
    var bf = $('[data-booking-form]');
    var durationEl = $('[data-duration]');
    var longStayEl = $('[data-long-stay]');
    if (!bf || !durationEl) return;
    var n = nights(bf.elements.checkIn.value, bf.elements.checkOut.value);
    durationEl.textContent = n && n > 0 ? describe(n) : (T.booking && T.booking.durationEmpty) || '';
    if (longStayEl) longStayEl.hidden = !(n && n >= 28);
    updateEstimate();
  }

  // ---------------------------------------------------------------- price estimate (monthly price, prorated; host confirms)
  function money(n) { return new Intl.NumberFormat('en-US').format(n) + ' ' + (site.currency || 'ETB'); }
  function estimateFor(unitId, n) {
    var u = (site.units || []).filter(function (x) { return x.id === unitId; })[0];
    if (!u || !u.monthly || !(n > 0)) return null;
    if (n < 28) return { unit: u, total: null };
    return { unit: u, total: Math.round((u.monthly * Math.max(1, n / 30)) / 1000) * 1000 };
  }
  function updateEstimate() {
    var bf = $('[data-booking-form]');
    var body = $('[data-estimate-body]');
    var note = $('[data-estimate-note]');
    if (!bf || !body || !T.booking || !T.booking.estimateChoose) return;
    var n = nights(bf.elements.checkIn.value, bf.elements.checkOut.value);
    var e = estimateFor(bf.elements.unitId && bf.elements.unitId.value, n);
    if (!e) { body.textContent = T.booking.estimateChoose; note.hidden = true; return; }
    if (e.total === null) {
      body.textContent = fmt(T.booking.estimateShort, { monthly: money(e.unit.monthly) });
    } else {
      body.innerHTML = '<strong>' + esc(fmt(T.booking.estimateTotal, { total: money(e.total) })) + '</strong><span>' +
        esc(fmt(T.booking.estimateLine, { nights: describe(n), monthly: money(e.unit.monthly) })) + '</span>';
    }
    note.hidden = false;
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  // ---------------------------------------------------------------- start (or restart after a language switch)
  function init() {
    var dataEl = document.getElementById('site-data');
    site = dataEl ? JSON.parse(dataEl.textContent || '{}') : { units: [], text: {} };
    T = site.text || {};
    today = todayString();

    header = $('[data-header]');
    toggle = $('[data-nav-toggle]');
    menu = $('[data-mobile-menu]');
    mobileCta = $('[data-mobile-cta]');
    heroEl = $('.hero-actions');
    bookingEl = $('#booking');
    heroVisible = true;
    bookingVisible = false;
    chromeState = '';

    observers.forEach(function (o) { o.disconnect(); });
    observers = [];
    if ('IntersectionObserver' in window) {
      var chromeObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.target === heroEl) heroVisible = en.isIntersecting;
          if (en.target === bookingEl) bookingVisible = en.isIntersecting;
        });
        updateChrome();
      }, { threshold: 0 });
      if (heroEl) chromeObserver.observe(heroEl);
      if (bookingEl) chromeObserver.observe(bookingEl);

      var links = $all('.nav-link');
      var navObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (l) { var s = $(l.getAttribute('href')); if (s) navObserver.observe(s); });

      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); revealObserver.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      $all('.reveal').forEach(function (el) { revealObserver.observe(el); });
      observers.push(chromeObserver, navObserver, revealObserver);
    } else {
      $all('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
    }

    $all('dialog').forEach(function (d) {
      d.addEventListener('click', function (e) {
        if (e.target === d || e.target.closest('[data-close-dialog]')) d.close();
      });
      d.addEventListener('close', function () { if (d._opener && !d._requested) d._opener.focus(); d._requested = false; });
    });

    initBookingForm();
    initSearchForm();
    initSlideshows();
    initCardShows();
    initCopyButtons();
    updateDuration();
    updateChrome();
    syncThemeButtons();
  }

  // ---------------------------------------------------------------- photo slideshow in "View details"
  // Plays on its own while the window is open (4.5 s per photo), like a short video.
  // Arrows, dots, swiping and a pause button; no autoplay for people who prefer reduced motion.
  function initSlideshows() {
    $all('[data-slideshow]').forEach(function (el) {
      if (el.getAttribute('data-ready')) return;
      el.setAttribute('data-ready', '1');
      var slides = $all('.ss-slide', el);
      var dots = $all('[data-ss-go]', el);
      var pauseBtn = $('[data-ss-pause]', el);
      var dlg = el.closest('dialog');
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var i = 0, timer = null, paused = reduce;
      function load(k) {
        var s = slides[(k + slides.length) % slides.length];
        var img = s && $('img', s);
        if (img && img.getAttribute('loading') === 'lazy') img.setAttribute('loading', 'eager');
      }
      function show(n) {
        i = (n + slides.length) % slides.length;
        slides.forEach(function (s, k) {
          s.classList.toggle('is-active', k === i);
          if (k === i) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
        });
        dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
        load(i + 1);
      }
      function stop() { if (timer) clearInterval(timer); timer = null; }
      function start() {
        stop();
        if (paused || (dlg && !dlg.open) || document.hidden) return;
        timer = setInterval(function () { show(i + 1); }, 4500);
      }
      function setPaused(p) {
        paused = p;
        el.classList.toggle('is-paused', p);
        if (pauseBtn) pauseBtn.setAttribute('aria-label', pauseBtn.getAttribute(p ? 'data-label-play' : 'data-label-pause'));
        if (p) stop(); else start();
      }
      function go(n) { show(n); start(); }
      el.addEventListener('click', function (e) {
        var t = e.target.closest('button');
        if (!t || !el.contains(t)) return;
        if (t.hasAttribute('data-ss-prev')) go(i - 1);
        else if (t.hasAttribute('data-ss-next')) go(i + 1);
        else if (t.hasAttribute('data-ss-go')) go(+t.getAttribute('data-ss-go'));
        else if (t.hasAttribute('data-ss-pause')) setPaused(!paused);
        else if (t.hasAttribute('data-ss-open')) openGallery(i);
      });
      // Tapping a photo opens the full-screen gallery at that photo.
      $('.ss-slides', el).addEventListener('click', function () { openGallery(i); });
      function openGallery(at) {
        stop();
        showLightbox(el, slides.map(function (s) { var img = $('img', s); return { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '' }; }), at, function (last) {
          show(last);
          start(); // keeps playing afterwards unless it was paused
        });
      }
      el.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      });
      var x0 = null, y0 = null;
      el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      el.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? i + 1 : i - 1);
        x0 = null;
      }, { passive: true });
      setPaused(paused);
      if (dlg && window.MutationObserver) {
        new MutationObserver(function () {
          if (dlg.open) { load(i); load(i + 1); start(); } else stop();
        }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
      } else if (!dlg) { load(1); start(); }
      document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
    });
  }

  // ---------------------------------------------------------------- full-screen photo gallery
  // One shared viewer: big photo, arrows, swipe, keyboard, and a row of small photos to jump to.
  function showLightbox(owner, photos, startAt, onClose) {
    var L = {
      open: owner.getAttribute('data-label-open') || 'Photos',
      close: owner.getAttribute('data-label-close') || 'Close',
      prev: owner.getAttribute('data-label-prev') || 'Previous',
      next: owner.getAttribute('data-label-next') || 'Next',
    };
    var box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', L.open);
    var chev = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5.5 6.5 6.5L9 18.5"/></svg>';
    box.innerHTML =
      '<div class="lb-top"><span class="lb-count" aria-live="polite"></span>' +
      '<button type="button" class="lb-close" data-lb-close aria-label="' + esc(L.close) + '"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5.5 5.5 13 13M18.5 5.5l-13 13"/></svg></button></div>' +
      '<div class="lb-stage"><img class="lb-img" alt=""></div>' +
      '<button type="button" class="lb-nav lb-prev" data-lb-prev aria-label="' + esc(L.prev) + '">' + chev + '</button>' +
      '<button type="button" class="lb-nav lb-next" data-lb-next aria-label="' + esc(L.next) + '">' + chev + '</button>' +
      '<div class="lb-thumbs">' + photos.map(function (p, k) {
        return '<button type="button" data-lb-go="' + k + '" aria-label="' + (k + 1) + ' / ' + photos.length + '"><img src="' + esc(p.src.replace(/\.jpg$/, '-800.jpg')) + '" data-full="' + esc(p.src) + '" alt="" loading="lazy"></button>';
      }).join('') + '</div>';
    document.body.appendChild(box);
    var img = $('.lb-img', box), count = $('.lb-count', box), thumbs = $all('[data-lb-go]', box);
    // Small copies exist only for real photos ("…-800.jpg"); otherwise use the photo itself.
    thumbs.forEach(function (b) { var t = $('img', b); t.addEventListener('error', function () { if (t.src !== t.getAttribute('data-full')) t.src = t.getAttribute('data-full'); }); });
    var i = startAt;
    function show(n) {
      i = (n + photos.length) % photos.length;
      img.classList.remove('is-in');
      img.src = photos[i].src;
      img.alt = photos[i].alt;
      count.textContent = (i + 1) + ' / ' + photos.length;
      thumbs.forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      if (thumbs[i] && thumbs[i].scrollIntoView) thumbs[i].scrollIntoView({ block: 'nearest', inline: 'center' });
      [i + 1, i - 1].forEach(function (k) { var pre = new Image(); pre.src = photos[(k + photos.length) % photos.length].src; });
    }
    img.addEventListener('load', function () { img.classList.add('is-in'); });
    box.addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (t && t.hasAttribute('data-lb-close')) return box.close();
      if (t && t.hasAttribute('data-lb-prev')) return show(i - 1);
      if (t && t.hasAttribute('data-lb-next')) return show(i + 1);
      if (t && t.hasAttribute('data-lb-go')) return show(+t.getAttribute('data-lb-go'));
      if (e.target === box || e.target.classList.contains('lb-stage')) box.close();
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(i + 1); }
    });
    var x0 = null, y0 = null;
    box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(dx < 0 ? i + 1 : i - 1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) box.close(); // swipe down closes
      x0 = null;
    }, { passive: true });
    box.addEventListener('close', function () { box.remove(); if (onClose) onClose(i); });
    show(i);
    if (box.showModal) box.showModal(); else box.setAttribute('open', '');
    $('.lb-close', box).focus();
  }

  // ---------------------------------------------------------------- room cards play their photos by themselves
  // Only while the card is on screen; each photo is loaded just before it is shown.
  var cardTimers = [];
  function initCardShows() {
    cardTimers.forEach(function (t) { clearInterval(t); clearTimeout(t); });
    cardTimers = [];
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $all('[data-card-show]').forEach(function (el) {
      var imgs = $all('.cs-img', el);
      if (imgs.length < 2 || reduce) return;
      var i = 0, timer = null, visible = false;
      function load(k) {
        var img = imgs[k % imgs.length];
        var src = img.getAttribute('data-src');
        if (src) { img.src = src; img.removeAttribute('data-src'); }
      }
      function step() {
        if (document.hidden || !visible) return;
        var next = (i + 1) % imgs.length;
        var nimg = imgs[next];
        load(next);
        var go = function () {
          imgs[i].classList.remove('is-active');
          nimg.classList.add('is-active');
          i = next;
          load(i + 1); // get the following photo ready
        };
        if (nimg.complete && nimg.naturalWidth) go(); else nimg.addEventListener('load', go, { once: true });
      }
      function start() {
        if (timer) return;
        load(1);
        // the three cards change at different moments, not all at once
        var offset = (+el.getAttribute('data-offset') || 0) * 1300;
        var t0 = setTimeout(function () { step(); timer = setInterval(step, 4000); cardTimers.push(timer); }, 2500 + offset);
        cardTimers.push(t0);
        timer = t0;
      }
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { visible = en.isIntersecting; if (visible) start(); });
        }, { threshold: 0.25 });
        io.observe(el);
        observers.push(io);
      } else { visible = true; start(); }
    });
  }

  // ---------------------------------------------------------------- copy a phone number
  function initCopyButtons() {
    $all('[data-copy]').forEach(function (btn) {
      if (btn.getAttribute('data-ready')) return;
      btn.setAttribute('data-ready', '1');
      btn.addEventListener('click', function () {
        var value = btn.getAttribute('data-copy');
        var label = $('span', btn);
        var original = label ? label.textContent : '';
        function done() {
          if (!label) return;
          label.textContent = btn.getAttribute('data-copied-label') || 'Copied';
          btn.classList.add('is-copied');
          setTimeout(function () { label.textContent = original; btn.classList.remove('is-copied'); }, 2000);
        }
        function fallback() {
          var ta = document.createElement('textarea');
          ta.value = value; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); done(); } catch (e) { window.prompt('', value); }
          ta.remove();
        }
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(value).then(done, fallback);
        else fallback();
      });
    });
  }

  function initBookingForm() {
    var bookingForm = $('[data-booking-form]');
    if (!bookingForm) return;
    pairDates(bookingForm);
    bookingForm.addEventListener('input', function (e) {
      if (e.target.name === 'checkIn' || e.target.name === 'checkOut') updateDuration();
      var err = $('[data-error-for="' + e.target.name + '"]', bookingForm);
      if (err && !err.hidden) { err.hidden = true; var f = err.closest('.field'); if (f) f.classList.remove('has-error'); e.target.removeAttribute('aria-invalid'); }
    });
    bookingForm.addEventListener('change', updateDuration);

    var alertEl = $('[data-form-alert]', bookingForm);
    var successEl = $('[data-booking-success]');
    var submitBtn = $('button[type="submit"]', bookingForm);
    var idempotencyKey = null;
    var sending = false;

    bookingForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var v = formValues(bookingForm);
      var errors = validateBooking(v);
      alertEl.hidden = true;
      showErrors(bookingForm, errors);
      if (Object.keys(errors).length) {
        alertEl.textContent = T.booking.errorTitle;
        alertEl.hidden = false;
        return;
      }
      // Same key for retries of the same submission → the server never stores duplicates.
      idempotencyKey = idempotencyKey || (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));
      v.idempotencyKey = idempotencyKey;
      sending = true;
      setBusy(submitBtn, true);
      postJSON('/api/booking-requests', v)
        .then(function (r) {
          if (r.status === 201 || r.status === 200) {
            bookingForm.hidden = true;
            successEl.hidden = false;
            $('[data-reference]', successEl).textContent = r.data.reference;
            var se = $('[data-success-estimate]', successEl);
            var est = estimateFor(v.unitId, nights(v.checkIn, v.checkOut));
            if (se) { se.hidden = !(est && est.total); if (est && est.total) se.textContent = fmt(T.booking.successEstimate, { total: money(est.total) }); }
            var wa = $('[data-whatsapp-followup]', successEl);
            if (wa && site.whatsapp) wa.href = 'https://wa.me/' + site.whatsapp + '?text=' + encodeURIComponent(whatsappText(fmt(T.whatsapp.sentRequest, { ref: r.data.reference })));
            successEl.focus();
            successEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
          if (r.data && r.data.errors) showErrors(bookingForm, r.data.errors);
          alertEl.textContent = (r.data && r.data.message) || T.booking.networkError;
          alertEl.hidden = false;
        })
        .catch(function () {
          alertEl.textContent = T.booking.networkError;
          alertEl.hidden = false;
        })
        .then(function () { sending = false; setBusy(submitBtn, false); });
    });

    var again = $('[data-new-request]');
    if (again) again.addEventListener('click', function () {
      bookingForm.reset();
      idempotencyKey = null;
      showErrors(bookingForm, {});
      successEl.hidden = true;
      bookingForm.hidden = false;
      updateDuration();
      bookingForm.elements.fullName.focus();
    });
  }

  function initSearchForm() {
    var searchForm = $('[data-search-form]');
    if (!searchForm) return;
    pairDates(searchForm);
    var results = $('[data-search-results]', searchForm);
    var searchBtn = $('button[type="submit"]', searchForm);

    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var A = T.availability || {};
      var v = formValues(searchForm);
      var errors = validateStay(v, {});
      showErrors(searchForm, errors);
      if (Object.keys(errors).length) return;
      copyStayToBooking(v, v.unitId !== 'any' ? v.unitId : '');
      setBusy(searchBtn, true);
      postJSON('/api/availability', v)
        .then(function (r) {
          if (r.status !== 200) {
            if (r.data && r.data.errors) { showErrors(searchForm, r.data.errors); results.hidden = true; return; }
            throw new Error('failed');
          }
          var d = r.data;
          var items = d.units.map(function (u) {
            var cls = u.status === 'available' ? '' : u.status === 'too_many_guests' ? 'is-warning' : 'is-unavailable';
            var label = u.status === 'available' ? A.free : u.status === 'too_many_guests' ? A.tooMany : A.booked;
            var btn = u.status === 'booked' ? '' : '<a href="#booking" class="btn btn-primary btn-sm" data-request-unit="' + esc(u.id) + '">' + esc(A.request) + '</a>';
            var name = (unitById(u.id) || u).name;
            return '<li class="result ' + cls + '"><span class="result-name">' + esc(name) + '</span><span class="result-status">' + esc(label) + '</span>' + btn + '</li>';
          }).join('');
          results.innerHTML = '<div class="results-head"><h3>' + esc(A.title) + '</h3><span class="muted">' + esc(fmtDate(d.checkIn)) + ' – ' + esc(fmtDate(d.checkOut)) + ' · ' + esc(describe(d.nights)) + '</span></div>' +
            '<ul class="result-list">' + items + '</ul><p class="results-note">' + esc(A.note) + '</p>';
          results.hidden = false;
        })
        .catch(function () {
          results.innerHTML = '<p class="results-note">' + esc(A.error) + ' <a href="#booking">→</a></p>';
          results.hidden = false;
        })
        .then(function () { setBusy(searchBtn, false); });
    });
  }

  window.guestHouseInit = init;
  init();
})();
