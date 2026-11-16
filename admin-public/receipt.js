/* Booking receipt — shared by the admin website and the admin preview.
 *
 *   GHReceipt.build(input)      → receipt content in English or Amharic (or { ok: false, reason })
 *   GHReceipt.html(receipt)     → printable HTML (all text escaped)
 *   GHReceipt.pdf(receipt)      → Promise<Blob> — an A4 PDF made in the browser (no outside services)
 *   GHReceipt.fileName(receipt) → e.g. "Receipt-GH-7K2P9Q.pdf"
 *
 * Only confirmed stays get a receipt, so a guest never receives a "confirmation"
 * for a booking that the team has not confirmed. No payment is processed here:
 * the amounts are what the team typed in after receiving the money.
 */
(function () {
  'use strict';

  var CONFIRMED = { CONFIRMED: 1, CHECKED_IN: 1, COMPLETED: 1 };

  var TEXT = {
    en: {
      receipt: 'Payment receipt', confirmation: 'Booking confirmation', both: 'Booking confirmation and receipt',
      reference: 'Booking reference', issued: 'Date issued', guest: 'Guest', name: 'Name', phone: 'Phone', email: 'Email',
      stay: 'Your stay', room: 'Room', location: 'Location', checkIn: 'Check-in', checkOut: 'Check-out', length: 'Length of stay',
      guests: 'Guests', from: 'from', until: 'until', payment: 'Payment', agreed: 'Agreed price', paid: 'Amount paid', balance: 'Balance to pay',
      paidFull: 'Paid in full', noPrice: 'The price will be agreed with the host.',
      stamp: { CONFIRMED: 'CONFIRMED', CHECKED_IN: 'CHECKED IN', COMPLETED: 'STAY COMPLETED' },
      welcome: 'Your booking is confirmed. We look forward to welcoming you.',
      thanks: 'Thank you for staying with us.',
      notTax: 'This is a booking receipt, not a tax invoice.',
      contact: 'Questions? Contact us', night: '1 night', nights: '{n} nights', guestsN: '{n}',
      city: 'Addis Ababa, Ethiopia', preview: 'PREVIEW — NOT A REAL RECEIPT',
    },
    am: {
      receipt: 'የክፍያ ደረሰኝ', confirmation: 'የቦታ ማስያዣ ማረጋገጫ', both: 'የቦታ ማስያዣ ማረጋገጫና ደረሰኝ',
      reference: 'የማስያዣ ቁጥር', issued: 'የተሰጠበት ቀን', guest: 'እንግዳ', name: 'ስም', phone: 'ስልክ', email: 'ኢሜይል',
      stay: 'ቆይታዎ', room: 'ክፍል', location: 'አድራሻ', checkIn: 'የሚገቡበት ቀን', checkOut: 'የሚወጡበት ቀን', length: 'የቆይታ ጊዜ',
      guests: 'የእንግዶች ብዛት', from: 'ከ', until: 'እስከ', payment: 'ክፍያ', agreed: 'የተስማማንበት ዋጋ', paid: 'የተከፈለ', balance: 'ቀሪ ክፍያ',
      paidFull: 'ሙሉ በሙሉ ተከፍሏል', noPrice: 'ዋጋው ከባለቤቱ ጋር ይስማማል።',
      stamp: { CONFIRMED: 'ተረጋግጧል', CHECKED_IN: 'ገብተዋል', COMPLETED: 'ቆይታው ተጠናቋል' },
      welcome: 'ቦታዎ ተረጋግጧል። እርስዎን ለመቀበል በጉጉት እንጠብቃለን።',
      thanks: 'ከእኛ ጋር ስለቆዩ እናመሰግናለን።',
      notTax: 'ይህ የቦታ ማስያዣ ደረሰኝ ነው፤ የግብር ደረሰኝ አይደለም።',
      contact: 'ጥያቄ ካለዎት ያግኙን', night: '1 ሌሊት', nights: '{n} ሌሊቶች', guestsN: '{n}',
      city: 'አዲስ አበባ፣ ኢትዮጵያ', preview: 'ማሳያ — እውነተኛ ደረሰኝ አይደለም',
    },
  };

  function fmt(t, v) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return k in v ? String(v[k]) : m; }); }
  function pick(x, lang) { return x && typeof x === 'object' ? (x[lang] || x.en || '') : (x || ''); }

  function money(amount, currency, lang) {
    var n = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
    if (currency === 'USD') return 'US$' + n;
    return n + ' ' + (lang === 'am' ? 'ብር' : 'ETB');
  }

  function dateText(iso, lang, withTime) {
    var parts = String(iso).slice(0, 10).split('-').map(Number);
    var d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    if (isNaN(d.getTime())) return String(iso);
    if (lang === 'am') {
      // Ethiopian calendar first (how most guests read dates), Gregorian date in brackets.
      var part = function (parts, type) { for (var i = 0; i < parts.length; i++) if (parts[i].type === type) return parts[i].value; return ''; };
      var greg = new Intl.DateTimeFormat('am-ET', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).formatToParts(d);
      var gText = part(greg, 'day') + ' ' + part(greg, 'month') + ' ' + part(greg, 'year');
      var eText = '';
      try {
        var eth = new Intl.DateTimeFormat('am-ET-u-ca-ethiopic', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d);
        var y = part(eth, 'year') || part(eth, 'relatedYear');
        if (part(eth, 'month') && y && !/^\d+$/.test(part(eth, 'month'))) eText = part(eth, 'month') + ' ' + part(eth, 'day') + ' ቀን ' + y.replace(/[^\d]/g, '') + ' ዓ.ም.';
      } catch (err) { eText = ''; }
      var wd = part(greg, 'weekday');
      return (wd ? wd + '፣ ' : '') + (eText ? eText + ' (' + gText + ')' : gText) + (withTime ? withTime : '');
    }
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d) + (withTime ? withTime : '');
  }

  function nightsBetween(a, b) {
    var x = Date.parse(String(a).slice(0, 10) + 'T00:00:00Z');
    var y = Date.parse(String(b).slice(0, 10) + 'T00:00:00Z');
    return Math.round((y - x) / 86400000);
  }

  /**
   * input: { lang, issued (YYYY-MM-DD), preview?, logoSvg?,
   *          business: { name, phone, whatsapp, email, checkInTime, checkOutTime },
   *          booking:  { reference, status, kind, fullName, phone, email, unitName {en,am}, location {en,am}, address,
   *                      checkIn, checkOut, guests, quotedAmount, quotedCurrency, paidAmount, paymentStatus } }
   */
  function build(input) {
    var lang = input.lang === 'am' ? 'am' : 'en';
    var T = TEXT[lang];
    var b = input.booking || {};
    if (b.kind === 'block' || !CONFIRMED[b.status]) return { ok: false, reason: 'not-confirmed' };
    var biz = input.business || {};
    var cur = b.quotedCurrency || 'ETB';
    var quoted = typeof b.quotedAmount === 'number' && b.quotedAmount > 0 ? b.quotedAmount : null;
    var paid = typeof b.paidAmount === 'number' && b.paidAmount > 0 ? b.paidAmount : (b.paymentStatus === 'PAID' && quoted ? quoted : 0);
    var fullyPaid = quoted !== null && paid >= quoted;
    var title = fullyPaid ? T.receipt : paid > 0 ? T.both : T.confirmation;
    var n = nightsBetween(b.checkIn, b.checkOut);

    var guest = [[T.name, b.fullName || ''], [T.phone, b.phone || '']];
    if (b.email) guest.push([T.email, b.email]);
    var stay = [[T.room, pick(b.unitName, lang)]];
    var loc = [pick(b.location, lang), b.address || ''].filter(Boolean).join(' — ');
    if (loc) stay.push([T.location, loc]);
    stay.push([T.checkIn, dateText(b.checkIn, lang, biz.checkInTime ? ' · ' + T.from + ' ' + biz.checkInTime : '')]);
    stay.push([T.checkOut, dateText(b.checkOut, lang, biz.checkOutTime ? ' · ' + T.until + ' ' + biz.checkOutTime : '')]);
    stay.push([T.length, n === 1 ? T.night : fmt(T.nights, { n: n })]);
    stay.push([T.guests, String(b.guests || '')]);

    var pay = [];
    if (quoted !== null) {
      pay.push([T.agreed, money(quoted, cur, lang)]);
      pay.push([T.paid, money(paid, cur, lang)]);
      pay.push(fullyPaid ? [T.balance, T.paidFull, 'ok'] : [T.balance, money(Math.max(0, quoted - paid), cur, lang), 'due']);
    } else if (paid > 0) {
      pay.push([T.paid, money(paid, cur, lang)]);
    }

    var contact = [biz.phone, biz.whatsapp && biz.whatsapp !== biz.phone ? 'WhatsApp ' + biz.whatsapp : '', biz.email].filter(Boolean).join('  ·  ');
    return {
      ok: true, lang: lang, preview: !!input.preview, logoSvg: input.logoSvg || '',
      businessName: biz.name || '', city: T.city, contact: contact, contactLabel: T.contact,
      title: title, reference: b.reference || '', referenceLabel: T.reference,
      issued: dateText(input.issued, lang), issuedLabel: T.issued,
      stamp: T.stamp[b.status], status: b.status,
      sections: [
        { title: T.guest, rows: guest },
        { title: T.stay, rows: stay },
        { title: T.payment, rows: pay, empty: quoted === null && !paid ? T.noPrice : '' },
      ],
      message: b.status === 'COMPLETED' ? T.thanks : T.welcome,
      notTax: T.notTax, previewNote: T.preview,
    };
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function html(r) {
    var out = '<article class="rc-sheet" lang="' + r.lang + '">';
    if (r.preview) out += '<p class="rc-preview">' + esc(r.previewNote) + '</p>';
    out += '<header class="rc-head"><div class="rc-brand">' + (r.logoSvg || '') + '<div><strong>' + esc(r.businessName) + '</strong><span>' + esc(r.city) + '</span></div></div>' +
      '<div class="rc-meta"><span>' + esc(r.referenceLabel) + '</span><strong>' + esc(r.reference) + '</strong><span>' + esc(r.issuedLabel) + '</span><strong>' + esc(r.issued) + '</strong></div></header>';
    out += '<div class="rc-title-row"><h2 class="rc-title">' + esc(r.title) + '</h2><span class="rc-stamp">' + esc(r.stamp) + '</span></div>';
    r.sections.forEach(function (s) {
      if (!s.rows.length && !s.empty) return;
      out += '<section class="rc-section"><h3>' + esc(s.title) + '</h3>';
      if (s.empty) out += '<p class="rc-empty">' + esc(s.empty) + '</p>';
      if (s.rows.length) {
        out += '<dl>' + s.rows.map(function (row) {
          return '<div class="' + (row[2] ? 'rc-' + row[2] : '') + '"><dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd></div>';
        }).join('') + '</dl>';
      }
      out += '</section>';
    });
    out += '<p class="rc-message">' + esc(r.message) + '</p>';
    if (r.contact) out += '<p class="rc-contact"><strong>' + esc(r.contactLabel) + ':</strong> ' + esc(r.contact) + '</p>';
    out += '<p class="rc-small">' + esc(r.notTax) + '</p></article>';
    return out;
  }

  // ------------------------------------------------------------------ PDF (drawn on a canvas, saved as a one-page A4 PDF)

  var W = 1654, H = 2339; // A4 at 200 dpi
  var C = { ink: '#221f1b', ink2: '#453e36', muted: '#6a6157', line: '#e4dccf', tint: '#f6f1e8', accent: '#a3502f', accentStrong: '#84401f', ok: '#2f6b3f', okSoft: '#e2efe3', due: '#7a5200', dueSoft: '#fff4d6' };

  function fontsFor(lang) {
    var body = lang === 'am' ? '"Noto Sans Ethiopic", "Atkinson Hyperlegible", sans-serif' : '"Atkinson Hyperlegible", "Noto Sans Ethiopic", sans-serif';
    var display = lang === 'am' ? '"Noto Sans Ethiopic", serif' : '"Fraunces", Georgia, serif';
    return { body: body, display: display };
  }

  function loadFonts(lang) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var f = fontsFor(lang);
    var tasks = ['400 30px ' + f.body, '700 30px ' + f.body, '600 60px ' + f.display].map(function (spec) {
      return document.fonts.load(spec, lang === 'am' ? 'ሀለሐ' : 'Aa').catch(function () {});
    });
    return Promise.race([Promise.all(tasks), new Promise(function (r) { setTimeout(r, 2500); })]);
  }

  function loadImage(svg) {
    return new Promise(function (resolve) {
      if (!svg) return resolve(null);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      var s = svg.indexOf('xmlns=') === -1 ? svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"') : svg;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
    });
  }

  function wrap(ctx, text, maxWidth) {
    var words = String(text).split(/(\s+)/);
    var lines = [], line = '';
    words.forEach(function (w) {
      var test = line + w;
      if (ctx.measureText(test).width > maxWidth && line.trim()) { lines.push(line.trim()); line = w.trim() ? w : ''; }
      else line = test;
    });
    if (line.trim()) lines.push(line.trim());
    return lines.length ? lines : [''];
  }

  function draw(r, logo) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var F = fontsFor(r.lang);
    var M = 120; // page margin
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = C.accent; g.fillRect(0, 0, W, 18);
    g.textBaseline = 'alphabetic';

    // Header: logo + name, reference + date
    var y = 150;
    if (logo) g.drawImage(logo, M, y - 70, 110, 110);
    var nx = logo ? M + 140 : M;
    g.fillStyle = C.ink; g.font = '600 50px ' + F.display; g.fillText(r.businessName, nx, y);
    g.fillStyle = C.muted; g.font = '400 30px ' + F.body; g.fillText(r.city, nx, y + 46);
    g.textAlign = 'right';
    g.fillStyle = C.muted; g.font = '400 26px ' + F.body; g.fillText(r.referenceLabel, W - M, y - 40);
    g.fillStyle = C.ink; g.font = '700 36px ' + F.body; g.fillText(r.reference, W - M, y + 2);
    g.fillStyle = C.muted; g.font = '400 26px ' + F.body; g.fillText(r.issuedLabel, W - M, y + 50);
    g.fillStyle = C.ink; g.font = '700 28px ' + F.body;
    var issuedLines = wrap(g, r.issued, 640);
    issuedLines.forEach(function (l, i) { g.fillText(l, W - M, y + 88 + i * 36); });
    g.textAlign = 'left';
    y += 120 + (issuedLines.length - 1) * 36;
    g.strokeStyle = C.line; g.lineWidth = 3; g.beginPath(); g.moveTo(M, y); g.lineTo(W - M, y); g.stroke();

    // Title + stamp
    y += 110;
    g.fillStyle = C.accentStrong; g.font = '600 66px ' + F.display;
    var titleLines = wrap(g, r.title, W - 2 * M - 420);
    titleLines.forEach(function (l, i) { g.fillText(l, M, y + i * 78); });
    g.font = '700 30px ' + F.body;
    var sw = g.measureText(r.stamp).width + 64;
    var sx = W - M - sw, sy = y - 56;
    g.strokeStyle = C.ok; g.lineWidth = 5; g.fillStyle = C.okSoft;
    roundRect(g, sx, sy, sw, 76, 14); g.fill(); g.stroke();
    g.fillStyle = C.ok; g.fillText(r.stamp, sx + 32, sy + 50);
    y += (titleLines.length - 1) * 78 + 70;

    // Sections
    r.sections.forEach(function (s) {
      if (!s.rows.length && !s.empty) return;
      y += 30;
      g.fillStyle = C.muted; g.font = '700 26px ' + F.body;
      g.fillText(s.title.toUpperCase(), M, y);
      y += 24;
      var boxTop = y;
      var rowsH = 0, layout = [];
      g.font = '700 32px ' + F.body;
      s.rows.forEach(function (row) {
        var lines = wrap(g, row[1], W - 2 * M - 560);
        layout.push(lines);
        rowsH += Math.max(1, lines.length) * 42 + 34;
      });
      if (s.empty) rowsH += 80;
      g.fillStyle = C.tint; roundRect(g, M, boxTop, W - 2 * M, rowsH + 20, 18); g.fill();
      var ry = boxTop + 58;
      if (s.empty) { g.fillStyle = C.ink2; g.font = '400 30px ' + F.body; g.fillText(s.empty, M + 40, ry); ry += 80; }
      s.rows.forEach(function (row, i) {
        if (row[2]) {
          g.fillStyle = row[2] === 'ok' ? C.okSoft : C.dueSoft;
          roundRect(g, M + 16, ry - 44, W - 2 * M - 32, layout[i].length * 42 + 22, 12); g.fill();
        }
        g.fillStyle = C.muted; g.font = '400 30px ' + F.body; g.fillText(row[0], M + 40, ry);
        g.fillStyle = row[2] === 'ok' ? C.ok : row[2] === 'due' ? C.due : C.ink; g.font = '700 32px ' + F.body;
        layout[i].forEach(function (l, k) { g.fillText(l, M + 520, ry + k * 42); });
        ry += Math.max(1, layout[i].length) * 42 + 34;
      });
      y = boxTop + rowsH + 20 + 20;
    });

    // Message, contact, small print
    y += 60;
    g.fillStyle = C.ink; g.font = '600 38px ' + F.display;
    wrap(g, r.message, W - 2 * M).forEach(function (l) { g.fillText(l, M, y); y += 50; });
    if (r.contact) {
      y += 10; g.fillStyle = C.ink2; g.font = '400 30px ' + F.body;
      wrap(g, r.contactLabel + ': ' + r.contact, W - 2 * M).forEach(function (l) { g.fillText(l, M, y); y += 42; });
    }
    g.fillStyle = C.muted; g.font = '400 24px ' + F.body;
    g.fillText(r.notTax, M, H - 110);
    g.fillStyle = C.accent; g.fillRect(0, H - 18, W, 18);

    if (r.preview) {
      g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 6);
      g.fillStyle = 'rgba(163, 50, 42, 0.13)'; g.font = '700 84px ' + F.body; g.textAlign = 'center';
      g.fillText(r.previewNote, 0, 0); g.restore();
    }
    return cv;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function canvasJpeg(cv) {
    return new Promise(function (resolve, reject) {
      if (cv.toBlob) cv.toBlob(function (blob) { blob ? blob.arrayBuffer().then(function (b) { resolve(new Uint8Array(b)); }, reject) : reject(new Error('no image')); }, 'image/jpeg', 0.9);
      else {
        var bin = atob(cv.toDataURL('image/jpeg', 0.9).split(',')[1]);
        var out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        resolve(out);
      }
    });
  }

  /** A minimal one-page PDF that shows one JPEG image across a whole A4 page. */
  function jpegToPdf(jpeg, width, height, title) {
    var enc = new TextEncoder();
    var parts = [], offsets = [], size = 0;
    function push(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; }
    function obj(n, body) { offsets[n] = size; push(n + ' 0 obj\n'); body(); push('\nendobj\n'); }
    var pw = 595.28, ph = 841.89;
    var safeTitle = String(title).replace(/[^\x20-\x7e]/g, '').replace(/[()\\]/g, '');
    var content = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, function () { push('<< /Type /Catalog /Pages 2 0 R >>'); });
    obj(2, function () { push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'); });
    obj(3, function () { push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'); });
    obj(4, function () {
      push('<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
      push(jpeg); push('\nendstream');
    });
    obj(5, function () { push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream'); });
    obj(6, function () { push('<< /Title (' + safeTitle + ') /Producer (Guest house admin) >>'); });
    var xref = size;
    var x = 'xref\n0 7\n0000000000 65535 f \n';
    for (var i = 1; i <= 6; i++) x += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    push(x + 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  function pdf(r) {
    return loadFonts(r.lang)
      .then(function () { return loadImage(r.logoSvg); })
      .then(function (logo) {
        var cv = draw(r, logo);
        return canvasJpeg(cv).then(function (jpeg) { return jpegToPdf(jpeg, cv.width, cv.height, 'Receipt ' + r.reference); });
      });
  }

  function fileName(r) {
    return 'Receipt-' + String(r.reference || 'booking').replace(/[^A-Za-z0-9-]/g, '') + '.pdf';
  }

  window.GHReceipt = { build: build, html: html, pdf: pdf, fileName: fileName, text: TEXT };
})();
