/**
 * EXAM GENERATOR & KISI-KISI / KARTU SOAL v1.0 — MAN 1 MUSI BANYUASIN
 * - Upload & Download Template Excel (.XLSX) Multi-Tab:
 *   Tab 1: "Pilihan Ganda" | Tab 2: "PG Kompleks" | Tab 3: "Isian Singkat"
 *   (Kolom A = Soal, B-F = Pilihan A-E / Pernyataan 1-5, Kunci, Bobot, Indikator Soal,
 *    Sumber Soal, Materi, Tingkat Kesukaran, ATP, Tingkat Kognitif C1-C6)
 * - Ambil Soal dari Database LMS, Tambah/Edit Manual, & Upload Excel
 * - Kustomisasi Penuh Kop/Header Madrasah & Kolom Tanda Tangan (Kamad & Guru)
 * - Export Word (.doc) & PDF siap cetak untuk:
 *   1) Lembar Soal + Kunci Jawaban
 *   2) Kisi-Kisi
 *   3) Kartu Soal
 */
(function () {
  const egState = {
    examType: 'ASESMEN SUMATIF AKHIR SEMESTER GANJIL',
    tahunPelajaran: '2026/2027',
    madrasah: 'MAN 1 Musi Banyuasin',
    kemenagLine1: 'KEMENTERIAN AGAMA REPUBLIK INDONESIA',
    kemenagLine2: 'KANTOR KEMENTERIAN AGAMA KABUPATEN MUSI BANYUASIN',
    kemenagLine3: 'MADRASAH ALIYAH NEGERI 1 MUSI BANYUASIN',
    alamat: 'Jalan Kolonel Wahid Udin No. 570, Kel. Serasan Jaya, Kec. Sekayu',
    kontak: 'Telp: (0714) 321413; Faksimili: (0714) 321413 Email : mansekayu@kemenag.go.id',
    subject: 'Akidah Akhlak',
    kelasSemester: 'XII / Ganjil',
    penyusun: 'Azzam Ghufrani, BA',
    cityDate: 'Sekayu, Oktober 2026',
    headmasterTitle: 'Kepala Madrasah',
    headmasterName: 'Muhammad Yamin, S.Pd, M.Pd',
    headmasterNip: 'NIP. 197805052005011008',
    teacherTitle: 'Guru Mata Pelajaran',
    teacherName: 'Azzam Ghufrani, BA',
    teacherNip: 'NIP. 199801072024211011',
    lmsCourse: 'all',
    lmsChannel: 'all',
    lmsCountPg: 10,
    lmsCountPgk: 5,
    omrExamId: '',
    paperSize: 'A4', // 'A4' | 'F4' | 'Legal' | 'Letter'
    questions: []
  };

  const presetKey = 'lms.examGenerator.presets.v1';
  const presetFields = Object.keys(egState).filter(key =>
    typeof egState[key] === 'string' && !key.startsWith('lms') && key !== 'omrExamId');
  let activePreset = '';
  function readPresets() {
    const list = JSON.parse(localStorage.getItem(presetKey) || '[]');
    if (!Array.isArray(list)) throw new Error('Format preset tidak valid');
    return list.filter(p => p && typeof p.name === 'string' && p.settings);
  }

  function presetControls() {
    let presets;
    try { presets = readPresets(); }
    catch { return '<p class="text-rose-700">Preset tidak dapat dibaca. Periksa penyimpanan browser.</p>'; }
    return `<div class="rounded-xl bg-slate-50 p-3 space-y-2">
      <div class="flex gap-2 flex-wrap">
        <select id="egPreset" aria-label="Preset tersimpan" class="flex-1 min-w-0 border rounded-lg p-2">
          <option value="">Pilih preset tersimpan</option>
          ${presets.map(p => `<option value="${esc(p.name)}" ${activePreset === p.name ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
        <button type="button" id="egApply" class="rounded-lg px-3 border bg-white font-bold">Terapkan</button>
        <button type="button" id="egDelete" class="text-rose-700 font-bold px-2">Hapus preset</button>
      </div>
      <div class="flex gap-2">
        <input id="egPresetName" aria-label="Nama preset" placeholder="Nama preset" maxlength="80" value="${esc(activePreset)}" class="flex-1 min-w-0 border rounded-lg p-2">
        <button type="button" id="egSave" class="rounded-lg px-3 bg-emerald-700 text-white font-bold">Simpan preset</button>
      </div>
      <p class="text-xs text-slate-600">Preset menyimpan pengaturan dokumen di browser ini. Soal dan gambar TTD disimpan terpisah.</p>
    </div>`;
  }

  function bindPresets(host) {
    const select = document.getElementById('egPreset');
    const input = document.getElementById('egPresetName');
    if (!select || !input) return;
    select.addEventListener('change', () => { input.value = select.value; });
    for (const action of ['Save', 'Apply', 'Delete']) {
      document.getElementById('eg' + action).addEventListener('click', () => {
        const name = action === 'Save' ? input.value.trim() : select.value;
        if (!name) return host.showToast(action === 'Save' ? 'Masukkan nama preset.' : 'Pilih preset dahulu.', 'warning');
        try {
          const list = readPresets();
          const item = list.find(p => p.name === name);
          if (action === 'Save') {
            if (item && !window.confirm(`Perbarui preset "${name}" dengan pengaturan saat ini?`)) return;
            const settings = Object.fromEntries(presetFields.map(k => [k, egState[k]]));
            if (item) item.settings = settings;
            else list.push({ name, settings });
            localStorage.setItem(presetKey, JSON.stringify(list));
          } else {
            if (!item) return host.showToast('Preset tidak ditemukan.', 'warning');
            if (action === 'Delete') {
              if (!window.confirm(`Hapus preset "${name}"?`)) return;
              localStorage.setItem(presetKey, JSON.stringify(list.filter(p => p !== item)));
            } else {
              for (const key of presetFields) {
                if (typeof item.settings[key] === 'string') egState[key] = item.settings[key];
              }
            }
          }
        } catch {
          return host.showToast('Preset gagal diproses. Periksa ruang penyimpanan browser.', 'error');
        }
        activePreset = action === 'Delete' ? '' : name;
        host.render();
        host.showToast({ Save: 'Preset disimpan.', Apply: 'Preset diterapkan.', Delete: 'Preset dihapus.' }[action], 'success');
      });
    }
  }

  const DOC_PAPERS = {
    A4: { label: 'A4 (21.0 × 29.7 cm)', cssSize: '210mm 297mm', sheetW: '210mm', wordSize: '21.0cm 29.7cm' },
    F4: { label: 'F4 / Folio (21.5 × 33.0 cm)', cssSize: '215mm 330mm', sheetW: '215mm', wordSize: '21.5cm 33.0cm' },
    Legal: { label: 'Legal (21.6 × 35.6 cm)', cssSize: '216mm 356mm', sheetW: '216mm', wordSize: '21.59cm 35.56cm' },
    Letter: { label: 'Letter (21.6 × 27.9 cm)', cssSize: '216mm 279mm', sheetW: '216mm', wordSize: '21.59cm 27.94cm' }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }

  /* ===================== 1. TEMPLATE EXCEL MULTI-TAB (.XLSX) ===================== */
  async function downloadExcelTemplate() {
    if (!window.XLSX) throw new Error('Library SheetJS (XLSX) belum termuat.');
    const wb = window.XLSX.utils.book_new();

    const pgRows = [
      ['Soal', 'Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D', 'Pilihan E', 'Kunci', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)'],
      [
        'Amir sering berkata kepada teman-temannya bahwa ia sudah selesai mengerjakan tugas kelompok, padahal ia belum menyentuhnya sama sekali. Perilaku Amir mencerminkan tanda perilaku munafik (nifaq amali), yaitu...',
        'Khianat terhadap kepercayaan',
        'Berbohong dalam perkataan',
        'Ingkar terhadap janji',
        'Berbuat curang saat bertikai',
        'Menyembunyikan kekafiran',
        'B',
        2,
        'Disajikan narasi perilaku siswa, peserta didik mampu mengidentifikasi tanda perilaku nifaq amali dengan tepat.',
        'Buku Akidah Akhlak Kelas XII Erlangga',
        'Menghindari Akhlak Tercela (Nifaq)',
        'Sedang',
        'Peserta didik mampu menghindari akhlak tercela nifaq, keras hati, dan ghadab',
        'C4'
      ]
    ];

    const pgkRows = [
      ['Soal', 'Pernyataan 1', 'Pernyataan 2', 'Pernyataan 3', 'Pernyataan 4', 'Pernyataan 5', 'Kunci (Contoh: 1,4)', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)'],
      [
        'Dalam sebuah diskusi kelas, Vina berjanji akan menyelesaikan bagian presentasinya pada malam hari. Namun keesokan harinya ia marah-marah karena belum selesai. Perilaku Vina bertentangan dengan...',
        'Tanda kemunafikan berupa ingkar janji.',
        'Tanda kemunafikan berupa berbohong.',
        'Etika bergaul berupa menghindari perdebatan tidak penting.',
        'Etika bergaul berupa bertutur kata yang baik.',
        'Sikap amanah (dapat dipercaya) dalam menjalankan tugas.',
        '1,5',
        4,
        'Disajikan kasus diskusi kelas, peserta didik mampu menganalisis perilaku yang bertentangan dengan amanah dan janji.',
        'Buku Akidah Akhlak Kelas XII Erlangga',
        'Nifaq dan Etika Bergaul',
        'Sukar',
        'Peserta didik mampu membiasakan adab bergaul dengan sebaya',
        'C4'
      ]
    ];

    const isianRows = [
      ['Soal', 'Kunci Jawaban', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)'],
      [
        'Nifaq secara bahasa (etimologi) diambil dari kata nafiqa yang berarti salah satu lubang tikus. Istilah lain dari sikap menyembunyikan kekafiran di balik keimanan adalah...',
        'Kekufuran',
        5,
        'Peserta didik mampu menyebutkan istilah lain dari nifaq i\'tiqadi secara tepat.',
        'Buku Akidah Akhlak Kelas XII Erlangga',
        'Menghindari Akhlak Tercela (Nifaq)',
        'Mudah',
        'Peserta didik mampu menghindari akhlak tercela nifaq',
        'C1'
      ]
    ];

    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(pgRows), 'Pilihan Ganda');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(pgkRows), 'PG Kompleks');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(isianRows), 'Isian Singkat');
    window.XLSX.writeFile(wb, 'Template_Bank_Soal_MAN1Muba.xlsx');
  }

  async function parseExcelMultiTab(file) {
    if (!window.XLSX) throw new Error('Library SheetJS (XLSX) belum termuat.');
    const buf = await file.arrayBuffer();
    const wb = window.XLSX.read(buf, { type: 'array' });
    const imported = [];

    wb.SheetNames.forEach((sheetName) => {
      const ws = wb.Sheets[sheetName];
      const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (!rows || rows.length < 2) return;
      const lowName = sheetName.toLowerCase();
      const qType = lowName.includes('kompleks') || lowName.includes('pgk')
        ? 'pgk'
        : lowName.includes('isian')
        ? 'isian'
        : 'pg';

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const text = norm(r[0]);
        if (!text) continue;

        if (qType === 'isian') {
          imported.push({
            id: `EG-${Date.now().toString(36)}-${imported.length + 1}`,
            qType: 'isian',
            text,
            options: [],
            answer: norm(r[1]) ? [norm(r[1])] : [],
            weight: Number(r[2] || 5),
            indikator: norm(r[3]),
            sumber: norm(r[4]),
            materi: norm(r[5]),
            kesukaran: norm(r[6]) || 'Sedang',
            atp: norm(r[7]),
            kognitif: norm(r[8]) || 'C2'
          });
        } else {
          const opts = [r[1], r[2], r[3], r[4], r[5]]
            .map((v, idx) => ({ id: qType === 'pgk' ? String(idx + 1) : String.fromCharCode(65 + idx), text: norm(v) }))
            .filter((o) => o.text);
          const rawKey = norm(r[6]).toUpperCase();
          const ans = rawKey.split(/[,;\s|]+/).map((x) => x.trim()).filter(Boolean);
          imported.push({
            id: `EG-${Date.now().toString(36)}-${imported.length + 1}`,
            qType,
            text,
            options: opts,
            answer: ans,
            weight: Number(r[7] || (qType === 'pgk' ? 4 : 2)),
            indikator: norm(r[8]),
            sumber: norm(r[9]),
            materi: norm(r[10]),
            kesukaran: norm(r[11]) || 'Sedang',
            atp: norm(r[12]),
            kognitif: norm(r[13]) || 'C3'
          });
        }
      }
    });

    if (!imported.length) throw new Error('Tidak ada soal valid yang terbaca dari file Excel.');
    return imported;
  }

  /* ===================== 2. BUILDER HTML DOKUMEN RESMI (WORD & PRINT PDF) ===================== */


  function buildKopAndMetaHtml(docTitle) {

    const pgCnt = egState.questions.filter((q) => q.qType === 'pg').length;
    const pgkCnt = egState.questions.filter((q) => q.qType === 'pgk').length;
    const isCnt = egState.questions.filter((q) => q.qType === 'isian').length;
    const bentuk = [pgCnt ? 'PG' : '', pgkCnt ? 'PG Kompleks' : '', isCnt ? 'Isian Singkat' : ''].filter(Boolean).join(', ') || 'PG';

    return `
      <div style="border-bottom:3.5px double #000;margin-bottom:10px;padding-bottom:8px;line-height:1.25;">${window.lmsKop(`<div style="font-size:11pt;font-weight:bold;letter-spacing:0.2px;">${esc(egState.kemenagLine1)}</div>
            <div style="font-size:11pt;font-weight:bold;">${esc(egState.kemenagLine2)}</div>
            <div style="font-size:13pt;font-weight:bold;">${esc(egState.kemenagLine3)}</div>
            <div style="font-size:9.5pt;font-style:italic;">${esc(egState.alamat)}</div>
            <div style="font-size:9pt;font-style:italic;">${esc(egState.kontak)}</div>
          `)}</div>
      <div style="text-align:center;font-weight:bold;font-size:11.5pt;margin:8px 0 10px;line-height:1.35;">
        <div>${esc(docTitle)}</div>
        <div>TAHUN PELAJARAN ${esc(egState.tahunPelajaran)}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:10.5pt;margin-bottom:12px;">
        <tr>
          <td style="width:17%;padding:2px 0;vertical-align:top;">Nama Madrasah</td>
          <td style="width:2%;padding:2px 0;vertical-align:top;">:</td>
          <td style="width:33%;padding:2px 6px 2px 0;vertical-align:top;">${esc(egState.madrasah)}</td>
          <td style="width:15%;padding:2px 0;vertical-align:top;">Bentuk Soal</td>
          <td style="width:2%;padding:2px 0;vertical-align:top;">:</td>
          <td style="width:31%;padding:2px 0;vertical-align:top;">${esc(bentuk)}</td>
        </tr>
        <tr>
          <td style="padding:2px 0;vertical-align:top;">Mata Pelajaran</td>
          <td style="padding:2px 0;vertical-align:top;">:</td>
          <td style="padding:2px 6px 2px 0;vertical-align:top;">${esc(egState.subject)}</td>
          <td style="padding:2px 0;vertical-align:top;">Jumlah Soal</td>
          <td style="padding:2px 0;vertical-align:top;">:</td>
          <td style="padding:2px 0;vertical-align:top;">${egState.questions.length} Butir</td>
        </tr>
        <tr>
          <td style="padding:2px 0;vertical-align:top;">Kelas/Semester</td>
          <td style="padding:2px 0;vertical-align:top;">:</td>
          <td style="padding:2px 6px 2px 0;vertical-align:top;">${esc(egState.kelasSemester)}</td>
          <td style="padding:2px 0;vertical-align:top;">Penyusun</td>
          <td style="padding:2px 0;vertical-align:top;">:</td>
          <td style="padding:2px 0;vertical-align:top;">${esc(egState.penyusun)}</td>
        </tr>
      </table>
    `;
  }

  function buildSignatureHtml() {
    return `
      <table style="width:100%;border-collapse:collapse;margin-top:24px;font-size:10.5pt;page-break-inside:avoid;">
        <tr>
          <td style="width:55%;vertical-align:top;">
            <div>&nbsp;</div>
            <div>${esc(egState.headmasterTitle)}</div>
            <div style="height:56px;"></div>
            <div style="font-weight:bold;">${esc(egState.headmasterName)}</div>
            <div>${esc(egState.headmasterNip)}</div>
          </td>
          <td style="width:45%;vertical-align:top;">
            <div>${esc(egState.cityDate)}</div>
            <div>${esc(egState.teacherTitle)}</div>
            <div style="min-height:56px;">${window.LmsTeacherSignature ? window.LmsTeacherSignature.renderHtmlImg(egState.teacherName, 48, 'left') : ''}</div>
            <div style="font-weight:bold;">${esc(egState.teacherName)}</div>
            <div>${esc(egState.teacherNip)}</div>
          </td>
        </tr>
      </table>
    `;
  }

  function buildLembarSoalHtml() {
    const pgQs = egState.questions.filter((q) => q.qType === 'pg');
    const pgkQs = egState.questions.filter((q) => q.qType === 'pgk');
    const isQs = egState.questions.filter((q) => q.qType === 'isian');
    let no = 1;
    let body = '';

    if (pgQs.length) {
      body += `<div style="font-weight:bold;font-size:11pt;margin:10px 0 6px;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">A. Pilihan Ganda</div>`;
      pgQs.forEach((q) => {
        q._num = no++;
        const optsRows = (q.options || [])
          .map(
            (o) => `
              <tr>
                <td style="width:20px;vertical-align:top;padding:1px 0;">${esc(o.id)}.</td>
                <td style="vertical-align:top;padding:1px 0;text-align:justify;">${esc(o.text)}</td>
              </tr>`
          )
          .join('');
        body += `
          <table style="width:100%;border-collapse:collapse;margin-bottom:9px;page-break-inside:avoid;">
            <tr>
              <td style="width:26px;vertical-align:top;font-weight:bold;">${q._num}.</td>
              <td style="vertical-align:top;text-align:justify;">
                <div>${esc(q.text)}</div>
                <table style="width:100%;border-collapse:collapse;margin-top:3px;font-size:10.5pt;">${optsRows}</table>
              </td>
            </tr>
          </table>
        `;
      });
    }

    if (pgkQs.length) {
      body += `<div style="font-weight:bold;font-size:11pt;margin:14px 0 6px;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">B. Pilihan Ganda Kompleks (Pilih lebih dari satu jawaban benar)</div>`;
      pgkQs.forEach((q) => {
        q._num = no++;
        body += `
          <table style="width:100%;border-collapse:collapse;margin-bottom:11px;page-break-inside:avoid;">
            <tr>
              <td style="width:26px;vertical-align:top;font-weight:bold;">${q._num}.</td>
              <td style="vertical-align:top;text-align:justify;">
                <div style="margin-bottom:5px;">${esc(q.text)}</div>
                <table style="width:100%;border-collapse:collapse;font-size:10pt;">
                  ${(q.options || [])
                    .map(
                      (o, idx) => `
                      <tr>
                        <td style="width:30px;border:1px solid #000;text-align:center;padding:4px;font-weight:bold;">${idx + 1}</td>
                        <td style="border:1px solid #000;padding:4px 8px;text-align:justify;">${esc(o.text)}</td>
                      </tr>
                    `
                    )
                    .join('')}
                </table>
              </td>
            </tr>
          </table>
        `;
      });
    }

    if (isQs.length) {
      body += `<div style="font-weight:bold;font-size:11pt;margin:14px 0 6px;border-bottom:1px solid #cbd5e1;padding-bottom:2px;">C. Isian Singkat</div>`;
      isQs.forEach((q) => {
        q._num = no++;
        body += `
          <table style="width:100%;border-collapse:collapse;margin-bottom:9px;page-break-inside:avoid;">
            <tr>
              <td style="width:26px;vertical-align:top;font-weight:bold;">${q._num}.</td>
              <td style="vertical-align:top;text-align:justify;">${esc(q.text)}</td>
            </tr>
          </table>`;
      });
    }

    // Halaman Kunci Jawaban (ringkas 2 kolom agar muat rapi bersama TTD)
    const keyGrid = (items, fmt) => {
      const half = Math.ceil(items.length / 2);
      const left = items.slice(0, half);
      const right = items.slice(half);
      return `
        <table style="width:100%;border-collapse:collapse;font-size:10.5pt;margin-top:4px;margin-bottom:8px;">
          ${left
            .map((lq, i) => {
              const rq = right[i];
              return `<tr>
                <td style="width:50%;padding:2px 8px 2px 12px;vertical-align:top;"><strong>${lq._num}.</strong> ${esc(fmt(lq))}</td>
                <td style="width:50%;padding:2px 8px;vertical-align:top;">${rq ? `<strong>${rq._num}.</strong> ${esc(fmt(rq))}` : ''}</td>
              </tr>`;
            })
            .join('')}
        </table>`;
    };
    let keyHtml = `<div style="page-break-before:always;"></div><div style="font-weight:bold;font-size:12pt;margin-bottom:8px;border-bottom:2px solid #000;padding-bottom:4px;">KUNCI JAWABAN — ${esc(egState.examType)}</div>`;
    if (pgQs.length) {
      keyHtml += `<div style="font-weight:bold;margin-top:6px;">A. Pilihan Ganda</div>${keyGrid(pgQs, (q) => (q.answer || []).join(', '))}`;
    }
    if (pgkQs.length) {
      keyHtml += `<div style="font-weight:bold;margin-top:6px;">B. Pilihan Ganda Kompleks</div>${keyGrid(pgkQs, (q) => (q.answer || []).join(', '))}`;
    }
    if (isQs.length) {
      keyHtml += `<div style="font-weight:bold;margin-top:6px;">C. Isian Singkat</div>${keyGrid(isQs, (q) => (q.answer || []).join(' / '))}`;
    }

    return buildKopAndMetaHtml(egState.examType) + body + keyHtml + buildSignatureHtml();
  }

  function buildKisiKisiHtml() {
    const rows = egState.questions
      .map((q, idx) => {
        const bentuk = q.qType === 'pgk' ? 'PG Kompleks' : q.qType === 'isian' ? 'Isian Singkat' : 'Pilihan Ganda';
        return `
          <tr>
            <td style="border:1px solid #000;padding:5px;vertical-align:top;">${esc(q.atp || '-')}</td>
            <td style="border:1px solid #000;padding:5px;vertical-align:top;">${esc(q.materi || '-')}</td>
            <td style="border:1px solid #000;padding:5px;vertical-align:top;">${esc(q.indikator || '-')}</td>
            <td style="border:1px solid #000;padding:5px;text-align:center;vertical-align:top;">${esc(bentuk)}</td>
            <td style="border:1px solid #000;padding:5px;text-align:center;vertical-align:top;">${idx + 1}</td>
            <td style="border:1px solid #000;padding:5px;text-align:center;vertical-align:top;">${esc(q.kognitif || 'C3')}</td>
            <td style="border:1px solid #000;padding:5px;text-align:center;vertical-align:top;">${esc(q.kesukaran || 'Sedang')}</td>
          </tr>
        `;
      })
      .join('');

    const tbl = `
      <table style="width:100%;border-collapse:collapse;font-size:9.5pt;">
        <thead>
          <tr style="background:#f1f5f9;font-weight:bold;text-align:center;">
            <th style="border:1px solid #000;padding:6px;width:20%;">Tujuan Pembelajaran</th>
            <th style="border:1px solid #000;padding:6px;width:15%;">Materi</th>
            <th style="border:1px solid #000;padding:6px;width:27%;">Indikator Asesmen (Indikator Soal)</th>
            <th style="border:1px solid #000;padding:6px;width:11%;">Bentuk Soal</th>
            <th style="border:1px solid #000;padding:6px;width:7%;">No. Soal</th>
            <th style="border:1px solid #000;padding:6px;width:10%;">Aspek Kognitif</th>
            <th style="border:1px solid #000;padding:6px;width:10%;">Tingkat Kesukaran</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
    return buildKopAndMetaHtml(`KISI-KISI ${egState.examType}`) + tbl + buildSignatureHtml();
  }

  function buildKartuSoalHtml() {
    const cards = egState.questions
      .map((q, idx) => {
        const jenis = q.qType === 'pgk' ? 'Pilihan Ganda Kompleks' : q.qType === 'isian' ? 'Isian Singkat' : 'Pilihan Ganda';
        const optsHtml = q.qType === 'isian'
          ? ''
          : q.qType === 'pgk'
          ? `<div style="margin-top:6px;">${(q.options || []).map((o, i) => `<div>${i + 1}. ${esc(o.text)}</div>`).join('')}</div>`
          : `<div style="margin-top:6px;">${(q.options || []).map((o) => `<div>${esc(o.id)}. ${esc(o.text)}</div>`).join('')}</div>`;
        return `
          <div style="page-break-inside:avoid;margin-bottom:18px;">
            ${idx === 0 ? buildKopAndMetaHtml(`KARTU SOAL ${egState.examType}`) : ''}
            <table style="width:100%;border-collapse:collapse;font-size:10pt;border:1.5px solid #000;">
              <tr>
                <td style="width:36%;border:1px solid #000;padding:6px;vertical-align:top;">
                  <div><strong>Tujuan Pembelajaran:</strong></div>
                  <div style="margin-top:3px;">${esc(q.atp || '-')}</div>
                </td>
                <td style="width:64%;border:1px solid #000;padding:6px;vertical-align:top;">
                  <table style="width:100%;border-collapse:collapse;font-size:9.5pt;">
                    <tr>
                      <td style="width:24%;border:1px solid #000;text-align:center;font-weight:bold;padding:3px;">No. Soal</td>
                      <td style="width:10px;"></td>
                      <td style="width:22%;border:1px solid #000;text-align:center;font-weight:bold;padding:3px;">Skor</td>
                      <td style="width:10px;"></td>
                      <td style="border:1px solid #000;text-align:center;font-weight:bold;padding:3px;">Buku Sumber</td>
                    </tr>
                    <tr>
                      <td style="border:1px solid #000;text-align:center;padding:4px;font-weight:bold;">${idx + 1}</td>
                      <td></td>
                      <td style="border:1px solid #000;text-align:center;padding:4px;font-weight:bold;">${q.weight || 2}</td>
                      <td></td>
                      <td style="border:1px solid #000;text-align:center;padding:4px;">${esc(q.sumber || '-')}</td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="border:1px solid #000;padding:6px;vertical-align:top;">
                  <div><strong>Materi:</strong> ${esc(q.materi || '-')}</div>
                  <div style="margin-top:8px;"><strong>Indikator Asesmen:</strong><br/>${esc(q.indikator || '-')}</div>
                  <div style="margin-top:8px;"><strong>Level Kognitif:</strong> ${esc(q.kognitif || 'C3')}</div>
                  <div style="margin-top:6px;"><strong>Jenis Soal:</strong> ${esc(jenis)}</div>
                </td>
                <td style="border:1px solid #000;padding:8px;vertical-align:top;">
                  <div style="font-weight:bold;margin-bottom:4px;">Rumusan Butir Soal:</div>
                  <div>${esc(q.text)}</div>
                  ${optsHtml}
                  <div style="margin-top:8px;padding-top:4px;border-top:1px dashed #64748b;">
                    <strong>Kunci Jawaban:</strong> ${esc((q.answer || []).join(', '))}
                  </div>
                </td>
              </tr>
            </table>
          </div>
        `;
      })
      .join('');
    return cards + buildSignatureHtml();
  }

  function downloadWordDoc(filename, bodyHtml) {
    const paper = DOC_PAPERS[egState.paperSize] || DOC_PAPERS.A4;
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"/><title>${esc(filename)}</title>
      <style>
        @page Section1 { size: ${paper.wordSize}; margin: 1.4cm 1.5cm 1.4cm 1.5cm; mso-header-margin: 1cm; mso-footer-margin: 1cm; }
        div.Section1 { page: Section1; }
        body { font-family: "Times New Roman", Georgia, serif; font-size: 11pt; color: #000; line-height: 1.38; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
      </style></head>
      <body><div class="Section1">${bodyHtml}</div></body></html>
    `;
    const blob = new Blob(['\uFEFF', html], { type: 'application/msword;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function openPdfPrintWindow(title, bodyHtml) {
    const pKey = DOC_PAPERS[egState.paperSize] ? egState.paperSize : 'A4';
    const paper = DOC_PAPERS[pKey];
    const buildHtml = (embedded) => `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"/><title>${esc(title)}</title>
      <style id="egDynPage">@page { size: ${paper.cssSize}; margin: 13mm; }</style>
      <style>
        body { font-family: "Times New Roman", Georgia, serif; font-size: 11pt; color: #000; line-height: 1.4; margin: 0; background: #e2e8f0; }
        .toolbar { font-family: Arial, sans-serif; padding: 10px 16px; background: #064e3b; color: #fff; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; font-size: 13px; position: sticky; top: 0; z-index: 10; }
        .toolbar-actions { display: flex; align-items: center; gap: 8px; }
        .toolbar select { background: #ecfdf5; color: #064e3b; border: 1px solid #a7f3d0; padding: 6px 10px; border-radius: 8px; font-weight: 700; font-size: 12px; cursor: pointer; }
        .toolbar button { background: #fff; color: #064e3b; border: none; padding: 7px 14px; border-radius: 8px; font-weight: 800; cursor: pointer; }
        .toolbar button.btn-close { background: #be123c; color: #fff; }
        .sheet { max-width: ${paper.sheetW}; margin: 12px auto; background: #fff; padding: 13mm; box-shadow: 0 2px 12px rgba(0,0,0,0.12); box-sizing: border-box; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        @media print { body { background: #fff; } .toolbar { display: none; } .sheet { margin: 0; padding: 0; box-shadow: none; max-width: none; } }
      </style></head><body>
      <div class="toolbar">
        <span><strong>${esc(title)}</strong> — Kertas: <span id="egLblPaper">${esc(paper.label)}</span></span>
        <div class="toolbar-actions">
          <select onchange="(function(v){var m={A4:['210mm 297mm','210mm','A4 (21.0 × 29.7 cm)'],F4:['215mm 330mm','215mm','F4 / Folio (21.5 × 33.0 cm)'],Legal:['216mm 356mm','216mm','Legal (21.6 × 35.6 cm)'],Letter:['216mm 279mm','216mm','Letter (21.6 × 27.9 cm)']};var c=m[v]||m.A4;document.getElementById('egDynPage').textContent='@page { size: '+c[0]+'; margin: 13mm; }';document.querySelector('.sheet').style.maxWidth=c[1];document.getElementById('egLblPaper').textContent=c[2];})(this.value)">
            <option value="A4" ${pKey === 'A4' ? 'selected' : ''}>Kertas A4</option>
            <option value="F4" ${pKey === 'F4' ? 'selected' : ''}>Kertas F4 / Folio</option>
            <option value="Legal" ${pKey === 'Legal' ? 'selected' : ''}>Kertas Legal</option>
            <option value="Letter" ${pKey === 'Letter' ? 'selected' : ''}>Kertas Letter</option>
          </select>
          <button onclick="window.print()">🖨 Simpan / Cetak PDF</button>
          ${embedded ? '<button class="btn-close" onclick="window.parent.postMessage(\'eg_close_print_preview\', \'*\')">✕ Tutup</button>' : ''}
        </div>
      </div>
      <div class="sheet">${bodyHtml}</div>
      </body></html>`;
    const w = window.open('', '_blank');
    if (w) {
      w.document.write(buildHtml(false));
      w.document.close();
    window.ReportArchive?.attachPrint(w, 'examgen');
      return;
    }
    const oldOv = document.getElementById('egPrintPreviewOverlay');
    if (oldOv) oldOv.remove();
    const ov = document.createElement('div');
    ov.id = 'egPrintPreviewOverlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.88);display:flex;flex-direction:column;';
    const ifr = document.createElement('iframe');
    ifr.title = 'Pratinjau Cetak PDF Soal';
    ifr.style.cssText = 'width:100%;height:100%;border:0;background:#e2e8f0;';
    ifr.srcdoc = buildHtml(true);
    ov.appendChild(ifr);
    document.body.appendChild(ov);
    if (!window._egPrintMsgBound) {
      window._egPrintMsgBound = true;
      window.addEventListener('message', (ev) => {
        if (ev && ev.data === 'eg_close_print_preview') {
          const el = document.getElementById('egPrintPreviewOverlay');
          if (el) el.remove();
        }
      });
    }
  }

  /* ===================== 3. RENDER UI & EVENT BINDING ===================== */
  function renderTab(host) {
    const pgCnt = egState.questions.filter((q) => q.qType === 'pg').length;
    const pgkCnt = egState.questions.filter((q) => q.qType === 'pgk').length;
    const isCnt = egState.questions.filter((q) => q.qType === 'isian').length;
    const omrExams = (window.OmrUi && window.OmrUi.getState && window.OmrUi.getState().exams) || [];

    return `
      <div class="space-y-6 text-xs">
        <div class="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-white/15 text-emerald-100">
              🗂️ Generator Dokumen Asesmen • Word (.DOC) &amp; PDF
            </div>
            <h3 class="text-lg sm:text-xl font-extrabold mt-1.5">Generator Lembar Soal, Kisi-Kisi &amp; Kartu Soal</h3>
            <p class="text-xs text-emerald-100 mt-1">Impor dari Template Excel per-tab, ambil dari Bank Soal LMS, atau buat manual — lalu unduh Word/PDF lengkap dengan Kop &amp; TTD.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="btnEgDlExcelTpl" class="min-h-[40px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-extrabold transition">
              ⬇ Template Excel (.XLSX)
            </button>
            <label class="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold cursor-pointer inline-flex items-center gap-1.5 transition">
              📤 Upload Excel (.XLSX)
              <input type="file" id="egUploadExcel" accept=".xlsx,.xls" class="hidden" />
            </label>
          </div>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <!-- Kiri: Kustomisasi Kop, Metadata & TTD -->
          <div class="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h4 class="text-sm font-extrabold text-slate-900 border-b pb-2">1. Kustomisasi Kop, Judul &amp; Kolom TTD</h4>
            ${presetControls()}
            <div>
              <label class="block font-bold text-slate-700 mb-0.5">Judul Ujian</label>
              <input type="text" data-eg-meta="examType" value="${esc(egState.examType)}" class="w-full px-3 py-2 rounded-xl border font-bold" />
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div><label class="block font-bold text-slate-600 mb-0.5">Mata Pelajaran</label><input type="text" data-eg-meta="subject" value="${esc(egState.subject)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" /></div>
              <div><label class="block font-bold text-slate-600 mb-0.5">Kelas / Semester</label><input type="text" data-eg-meta="kelasSemester" value="${esc(egState.kelasSemester)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" /></div>
              <div><label class="block font-bold text-slate-600 mb-0.5">Tahun Pelajaran</label><input type="text" data-eg-meta="tahunPelajaran" value="${esc(egState.tahunPelajaran)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" /></div>
              <div><label class="block font-bold text-slate-600 mb-0.5">Penyusun</label><input type="text" data-eg-meta="penyusun" value="${esc(egState.penyusun)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" /></div>
            </div>
            <div><label class="block font-bold text-slate-600 mb-0.5">Nama Madrasah (Kop Baris 3)</label><input type="text" data-eg-meta="kemenagLine3" value="${esc(egState.kemenagLine3)}" class="w-full px-2.5 py-1.5 rounded-lg border" /></div>
            <div><label class="block font-bold text-slate-600 mb-0.5">Alamat Kop</label><input type="text" data-eg-meta="alamat" value="${esc(egState.alamat)}" class="w-full px-2.5 py-1.5 rounded-lg border" /></div>
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div class="font-extrabold text-slate-800">Pejabat Penandatangan</div>
              <input type="text" data-eg-meta="cityDate" value="${esc(egState.cityDate)}" placeholder="Sekayu, Oktober 2026" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold" />
              <div class="grid grid-cols-2 gap-2">
                <div class="space-y-1">
                  <input type="text" data-eg-meta="headmasterName" value="${esc(egState.headmasterName)}" class="w-full px-2 py-1 rounded border bg-white font-bold" />
                  <input type="text" data-eg-meta="headmasterNip" value="${esc(egState.headmasterNip)}" class="w-full px-2 py-1 rounded border bg-white font-mono text-[11px]" />
                </div>
                <div class="space-y-1">
                  <input type="text" data-eg-meta="teacherName" value="${esc(egState.teacherName)}" class="w-full px-2 py-1 rounded border bg-white font-bold" />
                  <button type="button" id="btnEgTtd" class="rounded border px-2 py-1 bg-emerald-50 text-emerald-900">Gambar / Unggah TTD PNG</button>
                  <input type="text" data-eg-meta="teacherNip" value="${esc(egState.teacherNip)}" class="w-full px-2 py-1 rounded border bg-white font-mono text-[11px]" />
                </div>
              </div>
            </div>
          </div>

          <!-- Kanan: Bank Soal & Download 3 Dokumen -->
          <div class="xl:col-span-7 space-y-4">
            <!-- Download Word & PDF -->
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                <h4 class="text-sm font-extrabold text-slate-900">2. Download Dokumen Siap Cetak (${egState.questions.length} Soal)</h4>
                <div class="flex items-center gap-2">
                  <label class="text-[11px] font-bold text-slate-600">Ukuran Kertas:</label>
                  <select id="egPaperSize" class="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 font-extrabold text-slate-900">
                    <option value="A4" ${egState.paperSize === 'A4' ? 'selected' : ''}>A4 (21 × 29.7 cm)</option>
                    <option value="F4" ${egState.paperSize === 'F4' ? 'selected' : ''}>F4 / Folio (21.5 × 33 cm)</option>
                    <option value="Legal" ${egState.paperSize === 'Legal' ? 'selected' : ''}>Legal (21.6 × 35.6 cm)</option>
                    <option value="Letter" ${egState.paperSize === 'Letter' ? 'selected' : ''}>Letter (21.6 × 27.9 cm)</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                  <div class="font-extrabold text-emerald-950">📄 Lembar Soal + Kunci</div>
                  <div class="flex gap-2">
                    <button type="button" id="btnEgWordSoal" class="flex-1 min-h-[38px] py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-extrabold transition">Word</button>
                    <button type="button" id="btnEgPdfSoal" class="flex-1 min-h-[38px] py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-extrabold transition">PDF</button>
                  </div>
                </div>
                <div class="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
                  <div class="font-extrabold text-indigo-950">📊 Kisi-Kisi</div>
                  <div class="flex gap-2">
                    <button type="button" id="btnEgWordKisi" class="flex-1 min-h-[38px] py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-extrabold transition">Word</button>
                    <button type="button" id="btnEgPdfKisi" class="flex-1 min-h-[38px] py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-extrabold transition">PDF</button>
                  </div>
                </div>
                <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                  <div class="font-extrabold text-amber-950">🪪 Kartu Soal</div>
                  <div class="flex gap-2">
                    <button type="button" id="btnEgWordKartu" class="flex-1 min-h-[38px] py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-extrabold transition">Word</button>
                    <button type="button" id="btnEgPdfKartu" class="flex-1 min-h-[38px] py-2 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-extrabold transition">PDF</button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Ambil dari LMS + Tambah Manual + Daftar Soal -->
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                <div>
                  <h4 class="text-sm font-extrabold text-slate-900">3. Daftar Butir Soal (PG: ${pgCnt} • PGK: ${pgkCnt} • Isian: ${isCnt})</h4>
                </div>
                <button type="button" id="btnEgClear" ${egState.questions.length ? '' : 'disabled'} class="min-h-[36px] px-3 rounded-xl border border-rose-300 text-rose-700 font-bold disabled:opacity-40">Kosongkan soal</button>
                <button type="button" id="btnEgAddManual" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">
                  + Tambah Soal Manual
                </button>
              </div>

              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div class="flex flex-wrap items-end gap-2">
                  <div class="flex-1 min-w-[160px]">
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-1">Ambil dari Database LMS</label>
                    <select id="egLmsCourse" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold">
                      <option value="all">Semua Mapel &amp; Modul LMS</option>
                      ${(host.courses || []).map((c) => `<option value="${esc(c.id)}" ${egState.lmsCourse === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="min-w-[130px]">
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-1">Filter Kanal Soal</label>
                    <select id="egLmsChannel" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold">
                      <option value="all" ${egState.lmsChannel === 'all' ? 'selected' : ''}>Semua Kanal</option>
                      <option value="omr" ${egState.lmsChannel === 'omr' ? 'selected' : ''}>Khusus OMR</option>
                      <option value="um" ${egState.lmsChannel === 'um' ? 'selected' : ''}>Khusus UM</option>
                      <option value="asas" ${egState.lmsChannel === 'asas' ? 'selected' : ''}>Khusus ASAS</option>
                      <option value="uas" ${egState.lmsChannel === 'uas' ? 'selected' : ''}>Khusus UAS</option>
                      <option value="tam" ${egState.lmsChannel === 'tam' ? 'selected' : ''}>TAM (Akhir Modul)</option>
                      <option value="pretest" ${egState.lmsChannel === 'pretest' ? 'selected' : ''}>Pretest</option>
                      <option value="draft" ${egState.lmsChannel === 'draft' ? 'selected' : ''}>Draft</option>
                    </select>
                  </div>
                  <div class="w-14"><label class="block text-[10px] font-bold mb-1">PG</label><input type="number" id="egLmsPg" value="${egState.lmsCountPg}" class="w-full px-2 py-1.5 rounded-lg border bg-white text-center font-bold" /></div>
                  <div class="w-14"><label class="block text-[10px] font-bold mb-1">PGK</label><input type="number" id="egLmsPgk" value="${egState.lmsCountPgk}" class="w-full px-2 py-1.5 rounded-lg border bg-white text-center font-bold" /></div>
                  <button type="button" id="btnEgImportLms" class="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-extrabold">⚡ Ambil</button>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                  <span class="text-[10.5px] text-slate-500">Ingin memilih butir soal secara presisi dengan ceklis &amp; filter kelas/fase/bab?</span>
                  <button type="button" id="btnEgOpenBank" class="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px]">🗃️ Pilih Ceklis dari Bank Soal Terpadu</button>
                </div>
              </div>

              <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-end gap-2">
                <div class="flex-1 min-w-[200px]">
                  <label class="block text-[10.5px] font-bold text-emerald-900 mb-1">Ambil dari Paket Ujian OMR yang Pernah Dibuat (${omrExams.length} Paket)</label>
                  <select id="egOmrExamPick" class="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white font-bold">
                    ${
                      omrExams.length === 0
                        ? '<option value="">(Belum ada paket ujian OMR tersimpan)</option>'
                        : omrExams.map((ex) => `<option value="${esc(ex.id)}" ${egState.omrExamId === ex.id ? 'selected' : ''}>${esc(ex.title)} (${(ex.questions || []).length} soal)</option>`).join('')
                    }
                  </select>
                </div>
                <button type="button" id="btnEgImportOmr" ${omrExams.length === 0 ? 'disabled' : ''} class="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold ${omrExams.length === 0 ? 'opacity-50' : ''}">
                  📝 Ambil Paket OMR
                </button>
              </div>

              ${
                egState.questions.length === 0
                  ? '<div class="p-8 text-center rounded-xl border border-dashed border-slate-300 text-slate-400">Belum ada soal. Klik <strong>⚡ Ambil</strong> dari LMS, unggah <strong>Template Excel (.XLSX)</strong>, atau klik <strong>+ Tambah Soal Manual</strong>.</div>'
                  : `<div class="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                      ${egState.questions
                        .map(
                          (q, idx) => `
                        <div class="p-3 rounded-xl border border-slate-200 bg-white flex items-start justify-between gap-2">
                          <div class="min-w-0 flex-1 space-y-1">
                            <div class="flex flex-wrap gap-1.5">
                              <span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">#${idx + 1}</span>
                              <span class="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold uppercase">${esc(q.qType)}</span>
                              <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold">${esc(q.kognitif || 'C3')} • ${esc(q.kesukaran || 'Sedang')}</span>
                            </div>
                            <div class="font-semibold text-slate-800 line-clamp-2">${esc(q.text)}</div>
                            <div class="text-[10.5px] text-slate-500">ATP: ${esc(q.atp || '-')} | Materi: ${esc(q.materi || '-')}</div>
                          </div>
                          <button type="button" data-eg-edit="${idx}" class="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border font-bold">Edit</button>
                          <button type="button" data-eg-del="${idx}" class="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold">🗑️</button>
                        </div>`
                        )
                        .join('')}
                    </div>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function openManualModal(host, index = -1) {
    const current = egState.questions[index];
    host.openModal(`
      <form id="formEgManual" class="p-6 space-y-3 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-center border-b pb-2">
          <h3 class="text-base font-extrabold text-slate-900">${current ? 'Edit' : 'Tambah'} Butir Soal &amp; Kisi-Kisi</h3>
          <button type="button" id="btnClsEgM" class="font-bold text-slate-400">✕</button>
        </div>
        <div class="grid grid-cols-3 gap-2.5">
          <div><label class="block font-bold mb-1">Tipe</label><select name="qType" class="w-full px-2.5 py-2 rounded-lg border font-bold"><option value="pg">Pilihan Ganda</option><option value="pgk">PG Kompleks</option><option value="isian">Isian Singkat</option></select></div>
          <div><label class="block font-bold mb-1">Kognitif</label><select name="kognitif" class="w-full px-2.5 py-2 rounded-lg border font-bold">${['C1','C2','C3','C4','C5','C6'].map((c) => `<option value="${c}">${c}</option>`).join('')}</select></div>
          <div><label class="block font-bold mb-1">Kesukaran</label><select name="kesukaran" class="w-full px-2.5 py-2 rounded-lg border font-bold"><option>Mudah</option><option selected>Sedang</option><option>Sukar</option></select></div>
        </div>
        <div><label class="block font-bold mb-1">Teks Soal *</label><textarea name="text" rows="3" required class="w-full p-2.5 rounded-lg border"></textarea></div>
        <div class="grid grid-cols-2 gap-2">
          <input type="text" name="opt1" placeholder="Opsi A / Pernyataan 1" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="opt2" placeholder="Opsi B / Pernyataan 2" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="opt3" placeholder="Opsi C / Pernyataan 3" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="opt4" placeholder="Opsi D / Pernyataan 4" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="opt5" placeholder="Opsi E / Pernyataan 5" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="answer" placeholder="Kunci (mis: B atau 1,4 atau teks)" required class="px-2.5 py-1.5 rounded-lg border font-bold" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input type="text" name="atp" placeholder="ATP (Tujuan Pembelajaran)" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="materi" placeholder="Materi Pokok" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="indikator" placeholder="Indikator Soal" class="px-2.5 py-1.5 rounded-lg border" />
          <input type="text" name="sumber" placeholder="Sumber Soal (mis. Buku Erlangga)" class="px-2.5 py-1.5 rounded-lg border" />
        </div>
        <div class="flex justify-end pt-2 border-t"><button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-extrabold">✓ ${current ? 'Simpan perubahan' : 'Tambahkan'}</button></div>
      </form>
    `);
    if (current) {
      const form = document.getElementById('formEgManual');
      for (const key of ['qType','text','kognitif','kesukaran','atp','materi','indikator','sumber']) {
        if (current[key] != null) form.elements[key].value = current[key];
      }
      form.elements.answer.value = (current.answer || []).join(', ');
      (current.options || []).forEach((o,i) => {
        if (i < 5) form.elements['opt'+(i+1)].value = o.text;
      });
    }
    document.getElementById('btnClsEgM')?.addEventListener('click', host.closeModal);
    document.getElementById('formEgManual')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const qType = fd.get('qType');
      const opts = [1, 2, 3, 4, 5]
        .map((n) => ({ id: qType === 'pgk' ? String(n) : String.fromCharCode(64 + n), text: norm(fd.get('opt' + n)) }))
        .filter((o) => o.text);
      const revised = {
        id: `EGM-${Date.now().toString(36)}`,
        qType,
        text: norm(fd.get('text')),
        options: opts,
        answer: norm(fd.get('answer')).split(/[,;]+/).map((x) => x.trim()).filter(Boolean),
        weight: qType === 'isian' ? 5 : qType === 'pgk' ? 4 : 2,
        kognitif: fd.get('kognitif'),
        kesukaran: fd.get('kesukaran'),
        atp: norm(fd.get('atp')),
        materi: norm(fd.get('materi')),
        indikator: norm(fd.get('indikator')),
        sumber: norm(fd.get('sumber'))
      };
      if (current) {
        if (current.qType === qType) revised.weight = current.weight ?? revised.weight;
        egState.questions[index] = {...current, ...revised, id: current.id};
      } else egState.questions.push(revised);
      host.closeModal();
      host.render();
    });
  }

  function bindEvents(host) {
    bindPresets(host);
    document.getElementById('btnEgClear')?.addEventListener('click', () => {
      if (!egState.questions.length || !window.confirm(`Kosongkan ${egState.questions.length} soal dari generator? Soal manual yang belum disimpan akan hilang. Bank Soal dan preset tetap tersimpan.`)) return;
      egState.questions = [];
      host.render();
      host.showToast('Daftar soal dikosongkan.', 'success');
    });
    document.getElementById('btnEgTtd')?.addEventListener('click', () =>
      window.LmsTeacherSignature.openConfigModal(host, egState.teacherName));
    if (window.OmrUi && window.OmrUi.getState && !window.OmrUi.getState().loaded && window.OmrUi.ensureLoaded) {
      window.OmrUi.ensureLoaded(host, false).then(() => host.render());
    }
    document.querySelectorAll('[data-eg-meta]').forEach((el) => {
      el.addEventListener('input', () => {
        egState[el.getAttribute('data-eg-meta')] = el.value;
      });
    });
    document.getElementById('egPaperSize')?.addEventListener('change', (e) => {
      egState.paperSize = e.target.value || 'A4';
    });
    document.getElementById('btnEgDlExcelTpl')?.addEventListener('click', async () => {
      try { await downloadExcelTemplate(); host.showToast('Template Excel 3-Tab (.xlsx) diunduh!', 'success'); }
      catch (err) { host.showToast(err.message, 'error'); }
    });
    document.getElementById('egUploadExcel')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const list = await parseExcelMultiTab(f);
        egState.questions = egState.questions.concat(list);
        host.showToast(`${list.length} soal berhasil diimpor dari ${f.name}!`, 'success');
        host.render();
      } catch (err) {
        host.showToast(err.message, 'error');
      }
    });
    document.getElementById('btnEgOpenBank')?.addEventListener('click', () => {
      if (host.openBankSoal) host.openBankSoal();
    });
    document.getElementById('btnEgImportLms')?.addEventListener('click', async () => {
      egState.lmsCourse = document.getElementById('egLmsCourse')?.value || 'all';
      egState.lmsChannel = document.getElementById('egLmsChannel')?.value || 'all';
      egState.lmsCountPg = Number(document.getElementById('egLmsPg')?.value || 10);
      egState.lmsCountPgk = Number(document.getElementById('egLmsPgk')?.value || 5);
      const res = await window.LmsApi.callApi('t_omrBankQuestions', { courseId: egState.lmsCourse, channel: egState.lmsChannel });
      if (!res || !res.ok) return host.showToast('Gagal mengambil soal LMS.', 'error');
      const pool = res.questions || [];
      const pick = (type, n) => pool.filter((q) => q.qType === type).slice(0, n).map((q) => ({
        ...q,
        weight: Number(q.weight || (type === 'pgk' ? 4 : 2)),
        indikator: q.indikator || (q.topic ? `Peserta didik mampu memahami ${q.topic}` : '-'),
        sumber: q.sumber || 'Bank Soal LMS MAN 1 Muba',
        materi: q.materi || q.topic || '-',
        kesukaran: q.kesukaran || 'Sedang',
        atp: q.atp || '-',
        kognitif: q.kognitif || 'C3'
      }));
      const added = pick('pg', egState.lmsCountPg).concat(pick('pgk', egState.lmsCountPgk));
      if (!added.length) return host.showToast('Tidak ada soal pada kombinasi mapel & kanal ini.', 'warning');
      egState.questions = egState.questions.concat(added);
      host.showToast(`${added.length} soal LMS ditambahkan!`, 'success');
      host.render();
    });
    document.getElementById('btnEgImportOmr')?.addEventListener('click', () => {
      const omrExams = (window.OmrUi && window.OmrUi.getState && window.OmrUi.getState().exams) || [];
      const selId = document.getElementById('egOmrExamPick')?.value || (omrExams[0] && omrExams[0].id);
      egState.omrExamId = selId || '';
      const found = omrExams.find((x) => x.id === selId);
      if (!found || !(found.questions || []).length) {
        return host.showToast('Paket ujian OMR kosong atau tidak ditemukan.', 'warning');
      }
      const mapped = (found.questions || []).map((q) => ({
        id: q.id || `EGOMR-${Date.now().toString(36)}`,
        qType: q.qType === 'pgk' ? 'pgk' : q.qType === 'isian' ? 'isian' : 'pg',
        text: q.text || '',
        options: Array.isArray(q.options) ? q.options.map((o, i) => ({
          id: q.qType === 'pgk' ? String(i + 1) : (o.id || String.fromCharCode(65 + i)),
          text: o.text || ''
        })) : [],
        answer: Array.isArray(q.answer) ? q.answer : (q.acceptAnswers || []),
        weight: Number(q.weight || (q.qType === 'isian' ? 5 : q.qType === 'pgk' ? 4 : 2)),
        indikator: q.indikator || (q.topic ? `Peserta didik mampu memahami ${q.topic}` : '-'),
        sumber: q.sumber || `Paket OMR: ${found.title}`,
        materi: q.materi || q.topic || '-',
        kesukaran: q.kesukaran || 'Sedang',
        atp: q.atp || '-',
        kognitif: q.kognitif || 'C3'
      }));
      egState.questions = egState.questions.concat(mapped);
      host.showToast(`${mapped.length} soal dari ujian OMR "${found.title}" ditambahkan!`, 'success');
      host.render();
    });
    document.getElementById('btnEgAddManual')?.addEventListener('click', () => openManualModal(host));
    document.querySelectorAll('[data-eg-edit]').forEach(b => {
      b.onclick = () => openManualModal(host, Number(b.dataset.egEdit));
    });
    document.querySelectorAll('[data-eg-del]').forEach((b) => {
      b.addEventListener('click', () => {
        egState.questions.splice(Number(b.getAttribute('data-eg-del')), 1);
        host.render();
      });
    });

    const requireQs = () => {
      if (!egState.questions.length) {
        host.showToast('Tambahkan minimal 1 soal terlebih dahulu.', 'warning');
        return false;
      }
      return true;
    };
    document.getElementById('btnEgWordSoal')?.addEventListener('click', () => { if (requireQs()) downloadWordDoc(`Soal_${egState.subject}.doc`, buildLembarSoalHtml()); });
    document.getElementById('btnEgPdfSoal')?.addEventListener('click', () => { if (requireQs()) openPdfPrintWindow(egState.examType, buildLembarSoalHtml()); });
    document.getElementById('btnEgWordKisi')?.addEventListener('click', () => { if (requireQs()) downloadWordDoc(`Kisi_Kisi_${egState.subject}.doc`, buildKisiKisiHtml()); });
    document.getElementById('btnEgPdfKisi')?.addEventListener('click', () => { if (requireQs()) openPdfPrintWindow(`Kisi-Kisi ${egState.examType}`, buildKisiKisiHtml()); });
    document.getElementById('btnEgWordKartu')?.addEventListener('click', () => { if (requireQs()) downloadWordDoc(`Kartu_Soal_${egState.subject}.doc`, buildKartuSoalHtml()); });
    document.getElementById('btnEgPdfKartu')?.addEventListener('click', () => { if (requireQs()) openPdfPrintWindow(`Kartu Soal ${egState.examType}`, buildKartuSoalHtml()); });
  }

  function loadFromBank(questions, metaHint) {
    const list = Array.isArray(questions) ? questions : [];
    egState.questions = list.map((q, idx) => ({
      id: q.id || `EGB-${Date.now().toString(36)}-${idx + 1}`,
      qType: q.qType === 'pgk' ? 'pgk' : (q.qType === 'isian' ? 'isian' : 'pg'),
      text: q.text || '',
      options: Array.isArray(q.options) ? q.options.map((o, i) => ({
        id: q.qType === 'pgk' ? String(i + 1) : (o.id || String.fromCharCode(65 + i)),
        text: o.text || ''
      })) : [],
      answer: Array.isArray(q.answer) ? q.answer : (q.answer ? [String(q.answer)] : []),
      weight: Number(q.weight || (q.qType === 'isian' ? 5 : (q.qType === 'pgk' ? 4 : 2))),
      indikator: q.indikator || (q.topic ? `Peserta didik mampu memahami ${q.topic}` : '-'),
      sumber: q.sumber || 'Bank Soal Terpadu MAN 1 Muba',
      materi: q.materi || q.topic || '-',
      kesukaran: q.kesukaran || 'Sedang',
      atp: q.atp || '-',
      kognitif: q.kognitif || (q.qType === 'pgk' ? 'C4' : 'C3')
    }));
    if (metaHint && typeof metaHint === 'object') {
      if (metaHint.subject) egState.subject = metaHint.subject;
      if (metaHint.kelasSemester) egState.kelasSemester = metaHint.kelasSemester;
      if (metaHint.examType) egState.examType = metaHint.examType;
    }
  }

  window.ExamGenUi = {
    captureReport: () => structuredClone(egState),
    restoreReport(data) {
      for (const key of Object.keys(egState)) {
        if (Object.hasOwn(data,key)) egState[key] = structuredClone(data[key]);
      }
      activePreset = '';
    },
    renderTab, bindEvents, loadFromBank };
})();
