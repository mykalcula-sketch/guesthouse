// Admin pages: light / dark switch, photo uploads and the guest receipt.
// Photos are shrunk in the browser before upload — the website loads fast and hidden
// location data (EXIF) from phone photos is removed.
(function () {
  'use strict';
  var AM = document.documentElement.lang === 'am';
  var TXT = AM
    ? { uploading: 'በመጫን ላይ…', failed: 'መጫን አልተሳካም', confirmDelete: 'ይህን ፎቶ ከድረ ገጹ ላይ ይሰርዙት? መልሶ ማምጣት አይቻልም።' }
    : { uploading: 'Uploading…', failed: 'Upload failed', confirmDelete: 'Delete this photo from the website? This cannot be undone.' };

  // ---- Light / dark mode (remembered on this device)
  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-theme-toggle]'), function (btn) {
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { window.localStorage.setItem('gh-admin-theme', next); } catch (e) { /* not saved */ }
    });
  });

  var dataEl = document.getElementById('admin-data');
  var csrf = dataEl ? JSON.parse(dataEl.textContent || '{}').csrf : '';
  var errorEl = document.querySelector('[data-upload-error]');
  var MAX_SIDE = 2000;

  function showError(msg) {
    if (!errorEl) return;
    errorEl.textContent = msg;
    errorEl.hidden = false;
    errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function shrink(file) {
    if (!window.createImageBitmap) return Promise.resolve(file);
    return window.createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bmp) {
      var scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) { resolve(blob || file); }, 'image/jpeg', 0.85);
      });
    }).catch(function () { return file; });
  }

  function upload(place, kind, blob) {
    return fetch('/admin/photos/' + encodeURIComponent(place) + '/' + encodeURIComponent(kind) + '/upload', {
      method: 'POST',
      headers: { 'Content-Type': blob.type || 'application/octet-stream', 'X-CSRF-Token': csrf },
      body: blob,
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.message || TXT.failed + ' (' + res.status + ').');
      });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('input[data-upload]'), function (input) {
    input.addEventListener('change', function () {
      var place = input.getAttribute('data-upload');
      var kind = input.getAttribute('data-kind');
      var file = input.files && input.files[0];
      if (!file) return;
      var progress = document.querySelector('[data-progress="' + place + '-' + kind + '"]');
      input.disabled = true;
      if (errorEl) errorEl.hidden = true;
      if (progress) { progress.hidden = false; progress.textContent = TXT.uploading; }
      shrink(file)
        .then(function (blob) { return upload(place, kind, blob); })
        .then(function () { window.location.href = '/admin/photos?msg=uploaded#place-' + place; })
        .catch(function (err) {
          input.disabled = false;
          if (progress) progress.hidden = true;
          showError(file.name + ': ' + err.message);
        });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('form[data-confirm-delete]'), function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.confirm(TXT.confirmDelete)) e.preventDefault();
    });
  });

  // ---- Receipt page: show the receipt, then Download PDF / Send / Print
  var inputEl = document.getElementById('receipt-input');
  var view = document.querySelector('[data-receipt-view]');
  if (inputEl && view && window.GHReceipt) {
    var rt = JSON.parse((document.getElementById('receipt-text') || {}).textContent || '{}');
    var statusEl = document.querySelector('[data-receipt-status]');
    var receipt = window.GHReceipt.build(JSON.parse(inputEl.textContent || '{}'));
    view.innerHTML = receipt.ok ? window.GHReceipt.html(receipt) : '';
    var say = function (t) { if (statusEl) statusEl.textContent = t || ''; };
    var making = null;
    var makePdf = function () {
      if (!making) making = window.GHReceipt.pdf(receipt).catch(function (err) { making = null; throw err; });
      return making;
    };
    var pdfBtn = document.querySelector('[data-receipt-pdf]');
    var shareBtn = document.querySelector('[data-receipt-share]');
    var printBtn = document.querySelector('[data-receipt-print]');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    if (pdfBtn) pdfBtn.addEventListener('click', function () {
      say(rt.making); pdfBtn.disabled = true;
      makePdf().then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = window.GHReceipt.fileName(receipt);
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        say(rt.ready);
      }).catch(function () { say(rt.failed); }).then(function () { pdfBtn.disabled = false; });
    });
    // "Send to guest" uses the phone's share sheet (WhatsApp, Telegram, email …) where available.
    if (shareBtn && navigator.canShare && window.File) {
      try {
        if (navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })) {
          shareBtn.hidden = false;
          makePdf().catch(function () {}); // prepare it now, so tapping "Send" opens the share sheet straight away
        }
      } catch (e) { /* sharing files not supported */ }
      shareBtn.addEventListener('click', function () {
        say(rt.making);
        makePdf().then(function (blob) {
          var file = new File([blob], window.GHReceipt.fileName(receipt), { type: 'application/pdf' });
          say('');
          return navigator.share({ files: [file], title: rt.shareText + ' ' + receipt.reference });
        }).catch(function (err) { if (!err || err.name !== 'AbortError') say(rt.failed); });
      });
    }
  }
})();
