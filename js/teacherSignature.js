/**
 * TEACHER SIGNATURE PNG GENERATOR & MANAGER — MAN 1 MUSI BANYUASIN
 * Menghasilkan template gambar TTD (.png transparan) secara otomatis untuk Guru Mapel
 * (hanya untuk Guru Mapel, bukan Kepala Madrasah/Siswa) dan menyisipkannya ke:
 * - Laporan Analisis, Remedial & Pengayaan (Excel .xlsx & PDF Siap Print)
 * - Generator Soal, Kisi-Kisi & Kartu Soal (Word .doc & PDF)
 * - Laporan Akhir Kelompok Penilaian Sebaya (PDF/Print)
 */
(function () {
  const STORAGE_KEY = 'lms_teacher_ttd_png_v1';
  const memCache = {};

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

    // Deterministic seed from teacher name so signature shape is consistent
    let seed = 0;
    for (let i = 0; i < name.length; i++) {
      seed = (seed * 31 + name.charCodeAt(i)) >>> 0;
    }
    const jitter = (n) => (((seed >> (n % 16)) & 7) - 3.5);

    ctx.strokeStyle = '#0f172a';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Initial capital flourish
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(46, 92 + jitter(1));
    ctx.bezierCurveTo(68, 22 + jitter(2), 112, 18 + jitter(3), 104, 88 + jitter(4));
    ctx.bezierCurveTo(98, 114, 72, 82, 128, 66 + jitter(5));
    ctx.stroke();

    // Flowing mid-strokes
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(126, 68);
    ctx.bezierCurveTo(146, 44 + jitter(6), 154, 92 + jitter(7), 174, 64);
    ctx.bezierCurveTo(192, 42 + jitter(8), 198, 86, 218, 60 + jitter(9));
    ctx.bezierCurveTo(234, 42, 246, 82 + jitter(10), 274, 58);
    ctx.bezierCurveTo(288, 48, 298, 72, 314, 52 + jitter(11));
    ctx.stroke();

    // Signature underline swoosh
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(64, 108 + jitter(12));
    ctx.quadraticCurveTo(188, 94 + jitter(13), 312, 104 + jitter(14));
    ctx.stroke();

    const dataUrl = can.toDataURL('image/png');
    memCache[name] = dataUrl;
    return dataUrl;
  }

  function getPngDataUrl(teacherName) {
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
    const curUrl = getPngDataUrl(teacherName);
    const isCust = hasCustom();
    host.openModal(`
      <div class="p-6 space-y-4 text-xs max-w-md mx-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">✍️ TEMPLATE TTD GURU MAPEL (.PNG)</span>
            <h3 class="text-base font-extrabold text-slate-900 mt-1">Tanda Tangan Otomatis Laporan</h3>
          </div>
          <button type="button" id="btnClsTtdModal" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
          <div class="text-[11px] font-bold text-slate-500">Pratinjau TTD Aktif (${isCust ? 'PNG Kustom Anda' : 'Otomatis Tergenerate'}):</div>
          <div class="bg-white rounded-xl border border-dashed border-slate-300 p-3 flex items-center justify-center min-h-[84px]">
            <img id="ttdPreviewImg" src="${curUrl}" alt="TTD Guru Mapel" style="height:58px;width:auto;object-fit:contain;" />
          </div>
          <div class="text-[10.5px] text-slate-500">Otomatis disisipkan ke Excel (.xlsx), PDF, Word (.doc), &amp; Laporan Sebaya <strong>hanya pada kolom Guru Mapel</strong>.</div>
        </div>

        <div class="space-y-2">
          <label class="block font-bold text-slate-700">Unggah Gambar TTD Kustom (.PNG transparan, opsional):</label>
          <input type="file" id="inpCustomTtdPng" accept="image/png,image/*" class="w-full text-xs" />
        </div>

        <div class="flex flex-wrap justify-between gap-2 pt-2 border-t">
          <button type="button" id="btnResetTtdAuto" class="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-700">↺ Gunakan TTD Otomatis</button>
          <button type="button" id="btnDoneTtdModal" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">✓ Selesai</button>
        </div>
      </div>
    `);
    document.getElementById('btnClsTtdModal')?.addEventListener('click', host.closeModal);
    document.getElementById('btnDoneTtdModal')?.addEventListener('click', () => {
      host.closeModal();
      if (host.render) host.render();
    });
    document.getElementById('btnResetTtdAuto')?.addEventListener('click', () => {
      resetToAuto();
      const img = document.getElementById('ttdPreviewImg');
      if (img) img.src = getPngDataUrl(teacherName);
      if (host.showToast) host.showToast('Kembali menggunakan template TTD PNG otomatis!', 'info');
    });
    document.getElementById('inpCustomTtdPng')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const img = new Image();
      const objUrl = URL.createObjectURL(f);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxW = 360;
        const maxH = 140;
        const sc = Math.min(1, maxW / (img.naturalWidth || 1), maxH / (img.naturalHeight || 1));
        const can = document.createElement('canvas');
        can.width = Math.max(1, Math.round(img.naturalWidth * sc));
        can.height = Math.max(1, Math.round(img.naturalHeight * sc));
        can.getContext('2d').drawImage(img, 0, 0, can.width, can.height);
        const pngUrl = can.toDataURL('image/png');
        setCustomPng(pngUrl);
        const prev = document.getElementById('ttdPreviewImg');
        if (prev) prev.src = pngUrl;
        if (host.showToast) host.showToast('Template TTD PNG kustom berhasil disimpan!', 'success');
      };
      img.src = objUrl;
    });
  }

  window.LmsTeacherSignature = {
    getPngDataUrl,
    getPngBase64,
    renderHtmlImg,
    hasCustom,
    setCustomPng,
    resetToAuto,
    openConfigModal
  };
})();
