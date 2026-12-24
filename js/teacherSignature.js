/**
 * TEACHER SIGNATURE PNG GENERATOR & MANAGER — MAN 1 MUSI BANYUASIN
 * Menghasilkan template gambar TTD (.png transparan) secara otomatis untuk Guru Mapel,
 * mendukung unggah PNG kustom maupun gambar langsung dengan Mouse / Touch HP.
 */
(function () {
  const STORAGE_KEY = 'lms_teacher_ttd_png_v1';
  const ENABLED_KEY = 'lms_teacher_ttd_enabled_v1';
  const memCache = {};

  function isEnabled() {
    try {
      return localStorage.getItem(ENABLED_KEY) !== '0';
    } catch (e) {
      return true;
    }
  }

  function setEnabled(val) {
    try {
      localStorage.setItem(ENABLED_KEY, val ? '1' : '0');
    } catch (e) {}
  }

  function norm(s) {
    return String(s == null ? '' : s).trim();
  }

  function hasCustom() {
    try {
      const v = localStorage.getItem(STORAGE_KEY) || '';
      return v.indexOf('data:image/png;base64,') === 0;
    } catch (e) {
      return false;
    }
  }

  function generateAutoPng(teacherName) {
    const name = norm(teacherName) || 'Guru Mata Pelajaran';
    if (memCache[name]) return memCache[name];

    const w = 360;
    const h = 140;
    const can = document.createElement('canvas');
    can.width = w;
    can.height = h;
    const ctx = can.getContext('2d');
    if (!ctx) return '';

    ctx.clearRect(0, 0, w, h);

    let seed = 0;
    for (let i = 0; i < name.length; i++) {
      seed = (seed * 31 + name.charCodeAt(i)) >>> 0;
    }
    const jitter = (n) => (((seed >> (n % 16)) & 7) - 3.5);

    ctx.strokeStyle = '#0f172a';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(46, 92 + jitter(1));
    ctx.bezierCurveTo(68, 22 + jitter(2), 112, 18 + jitter(3), 104, 88 + jitter(4));
    ctx.bezierCurveTo(98, 114, 72, 82, 128, 66 + jitter(5));
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(126, 68);
    ctx.bezierCurveTo(146, 44 + jitter(6), 154, 92 + jitter(7), 174, 64);
    ctx.bezierCurveTo(192, 42 + jitter(8), 198, 86, 218, 60 + jitter(9));
    ctx.bezierCurveTo(234, 42, 246, 82 + jitter(10), 274, 58);
    ctx.bezierCurveTo(288, 48, 298, 72, 314, 52 + jitter(11));
    ctx.stroke();

    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(64, 108 + jitter(12));
    ctx.quadraticCurveTo(188, 94 + jitter(13), 312, 104 + jitter(14));
    ctx.stroke();

    const dataUrl = can.toDataURL('image/png');
    memCache[name] = dataUrl;
    return dataUrl;
  }

  function getPngDataUrl(teacherName, ignoreEnabled) {
    if (!ignoreEnabled && !isEnabled()) return '';
    try {
      const custom = localStorage.getItem(STORAGE_KEY) || '';
      if (custom.indexOf('data:image/png;base64,') === 0) return custom;
    } catch (e) {}
    return generateAutoPng(teacherName);
  }

  function getPngBase64(teacherName) {
    const url = getPngDataUrl(teacherName);
    const idx = url.indexOf('base64,');
    return idx >= 0 ? url.slice(idx + 7) : '';
  }

  function renderHtmlImg(teacherName, heightPx, align) {
    const url = getPngDataUrl(teacherName);
    if (!url) return '';
    const h = Number(heightPx || 46);
    const margin = align === 'center' ? '2px auto' : '2px 0';
    return `<img src="${url}" alt="TTD Guru Mapel" style="height:${h}px;width:auto;max-width:170px;object-fit:contain;display:block;margin:${margin};" />`;
  }

  function setCustomPng(dataUrl) {
    if (!dataUrl || dataUrl.indexOf('data:image/png;base64,') !== 0) {
      throw new Error('Format file harus berupa gambar PNG.');
    }
    localStorage.setItem(STORAGE_KEY, dataUrl);
  }

  function resetToAuto() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function openConfigModal(host, teacherName) {
    if (!host || !host.openModal) return;
    const curUrl = getPngDataUrl(teacherName, true);
    const isCust = hasCustom();
    const enabled = isEnabled();
    host.openModal(`
      <div class="p-5 sm:p-6 space-y-4 text-xs max-w-lg mx-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">✍️ TEMPLATE TTD GURU MAPEL (.PNG)</span>
            <h3 class="text-base font-extrabold text-slate-900 mt-1">Tanda Tangan Otomatis Laporan</h3>
          </div>
          <button type="button" id="btnClsTtdModal" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <label class="p-3 rounded-xl border ${enabled ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-slate-100 border-slate-300 text-slate-700'} flex items-center justify-between gap-3 cursor-pointer">
          <div>
            <div class="font-extrabold">Sertakan TTD PNG Otomatis di Semua Laporan</div>
            <div class="text-[10.5px] opacity-80">${enabled ? 'Aktif — TTD PNG otomatis muncul di kolom Guru Mapel.' : 'Nonaktif — Kolom TTD Guru Mapel dikosongkan untuk TTD basah.'}</div>
          </div>
          <input type="checkbox" id="chkTtdEnabled" ${enabled ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-700" />
        </label>

        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1.5 ${enabled ? '' : 'opacity-50'}">
          <div id="ttdStatusLabel" class="text-[11px] font-bold text-slate-600">Pratinjau TTD Aktif (${isCust ? 'PNG Kustom Anda' : 'Otomatis Tergenerate'}):</div>
          <div class="bg-white rounded-xl border border-dashed border-slate-300 p-2.5 flex items-center justify-center min-h-[76px]">
            <img id="ttdPreviewImg" src="${curUrl}" alt="TTD Guru Mapel" style="height:56px;width:auto;object-fit:contain;" />
          </div>
        </div>

        <!-- Opsi 1: Gambar Langsung dengan Mouse / Touch HP -->
        <div class="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="font-extrabold text-emerald-950">1. Gambar TTD Langsung (Mouse / Touch HP)</span>
            <button type="button" id="btnClearTtdPad" class="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold hover:bg-slate-100">🗑️ Bersihkan</button>
          </div>
          <canvas id="ttdDrawCanvas" width="420" height="160" style="touch-action:none;width:100%;height:150px;" class="bg-white rounded-xl border-2 border-dashed border-emerald-300 cursor-crosshair block"></canvas>
          <button type="button" id="btnSaveTtdPad" class="w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">✓ Simpan Gambar TTD Ini</button>
        </div>

        <!-- Opsi 2: Unggah File Gambar -->
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
          <label class="block font-extrabold text-slate-700">2. Atau Unggah File Gambar TTD (.PNG / .JPG):</label>
          <input type="file" id="inpCustomTtdPng" accept="image/png,image/jpeg,image/webp,image/*" class="w-full text-xs" />
        </div>

        <div class="flex flex-wrap justify-between gap-2 pt-2 border-t">
          <button type="button" id="btnResetTtdAuto" class="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700">↺ Gunakan TTD Otomatis</button>
          <button type="button" id="btnDoneTtdModal" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold">Tutup &amp; Terapkan</button>
        </div>
      </div>
    `);

    const updatePreview = (url, labelText) => {
      const img = document.getElementById('ttdPreviewImg');
      if (img) img.src = url;
      const lbl = document.getElementById('ttdStatusLabel');
      if (lbl && labelText) lbl.textContent = labelText;
    };

    function saveTemplate(url) {
      try {
        setCustomPng(url);
        return true;
      } catch (error) {
        host.showToast?.('TTD gagal disimpan. Periksa izin dan ruang penyimpanan browser.', 'error');
        return false;
      }
    }

    const closeAndRefresh = () => {
      host.closeModal();
      if (host.render) host.render();
    };
    document.getElementById('btnClsTtdModal')?.addEventListener('click', closeAndRefresh);
    document.getElementById('btnDoneTtdModal')?.addEventListener('click', closeAndRefresh);
    document.getElementById('chkTtdEnabled')?.addEventListener('change', (e) => {
      setEnabled(Boolean(e.target.checked));
      if (host.showToast) {
        host.showToast(e.target.checked ? 'TTD PNG otomatis diaktifkan!' : 'TTD PNG otomatis dinonaktifkan (kolom TTD dikosongkan).', 'info');
      }
      openConfigModal(host, teacherName);
    });

    // Canvas Drawing Pad (Mouse + Touch HP)
    const pad = document.getElementById('ttdDrawCanvas');
    let hasStroke = false;
    if (pad) {
      const pctx = pad.getContext('2d');
      pctx.strokeStyle = '#0f172a';
      pctx.lineWidth = 3;
      pctx.lineCap = 'round';
      pctx.lineJoin = 'round';
      let drawing = false;

      const getPos = (ev) => {
        const rect = pad.getBoundingClientRect();
        const clientX = ev.touches && ev.touches[0] ? ev.touches[0].clientX : ev.clientX;
        const clientY = ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY;
        return {
          x: ((clientX - rect.left) / (rect.width || 1)) * pad.width,
          y: ((clientY - rect.top) / (rect.height || 1)) * pad.height
        };
      };

      const startDraw = (ev) => {
        if (ev.cancelable) ev.preventDefault();
        drawing = true;
        hasStroke = true;
        const pt = getPos(ev);
        pctx.beginPath();
        pctx.moveTo(pt.x, pt.y);
      };
      const moveDraw = (ev) => {
        if (!drawing) return;
        if (ev.cancelable) ev.preventDefault();
        const pt = getPos(ev);
        pctx.lineTo(pt.x, pt.y);
        pctx.stroke();
      };
      const endDraw = () => { drawing = false; };

      pad.addEventListener('mousedown', startDraw);
      pad.addEventListener('mousemove', moveDraw);
      window.addEventListener('mouseup', endDraw);
      pad.addEventListener('touchstart', startDraw, { passive: false });
      pad.addEventListener('touchmove', moveDraw, { passive: false });
      pad.addEventListener('touchend', endDraw);

      document.getElementById('btnClearTtdPad')?.addEventListener('click', () => {
        pctx.clearRect(0, 0, pad.width, pad.height);
        hasStroke = false;
      });

      document.getElementById('btnSaveTtdPad')?.addEventListener('click', () => {
        if (!hasStroke) {
          if (host.showToast) host.showToast('Silakan gambar tanda tangan di kotak terlebih dahulu.', 'warning');
          return;
        }
        const pngUrl = pad.toDataURL('image/png');
        if (!saveTemplate(pngUrl)) return;
        updatePreview(pngUrl, 'Pratinjau TTD Aktif (Gambar Kustom Tersimpan):');
        if (host.showToast) host.showToast('Gambar TTD berhasil disimpan!', 'success');
      });
    }

    document.getElementById('btnResetTtdAuto')?.addEventListener('click', () => {
      resetToAuto();
      updatePreview(getPngDataUrl(teacherName), 'Pratinjau TTD Aktif (Otomatis Tergenerate):');
      if (host.showToast) host.showToast('Kembali menggunakan template TTD PNG otomatis!', 'info');
    });

    document.getElementById('inpCustomTtdPng')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 360;
          const maxH = 140;
          const sc = Math.min(1, maxW / (img.naturalWidth || 1), maxH / (img.naturalHeight || 1));
          const can = document.createElement('canvas');
          can.width = Math.max(1, Math.round(img.naturalWidth * sc));
          can.height = Math.max(1, Math.round(img.naturalHeight * sc));
          can.getContext('2d').drawImage(img, 0, 0, can.width, can.height);
          const pngUrl = can.toDataURL('image/png');
          if (!saveTemplate(pngUrl)) return;
          updatePreview(pngUrl, 'Pratinjau TTD Aktif (PNG Kustom Tersimpan):');
          if (host.showToast) host.showToast('Template TTD PNG kustom berhasil disimpan!', 'success');
        };
        img.onerror = () => {
          if (host.showToast) host.showToast('Gagal membaca file gambar TTD.', 'error');
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(f);
    });
  }

  window.LmsTeacherSignature = {
    isEnabled,
    setEnabled,
    getPngDataUrl,
    getPngBase64,
    renderHtmlImg,
    hasCustom,
    setCustomPng,
    resetToAuto,
    openConfigModal
  };
})();
