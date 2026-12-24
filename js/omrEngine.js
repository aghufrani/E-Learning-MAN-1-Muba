/**
 * OMR ENGINE v1.0 — ULANGAN HARIAN OMR & LEMBAR SOAL ACAK (MAN 1 MUSI BANYUASIN)
 * - Generator Kode Unik Matriks 5x5 (ABCDE x PQRST: kolom P-S kode router, kolom T jawaban PG/PGK)
 * - Pengaturan Identitas Kelas Fleksibel (preset 10/11/12 x A-I + kustom bebas)
 * - Impor Bank Soal CSV / XLSX & Integrasi Bank Soal LMS
 * - Generator Lembar Soal Acak Tanpa Nomor Urut (Hemat Kertas)
 * - Generator LJK Dinamis SVG (Mode A4 Dibagi 2 & A4 Penuh) + QR + 4 Fiducial + Koordinat Terkalibrasi
 * - Mesin Penilaian PG, PGK (penuh/parsial), Isian Singkat & Penalti Duplikat Kode
 */
(function () {
  const ROWS = ['A', 'B', 'C', 'D', 'E'];
  const CODE_COLS = ['P', 'Q', 'R', 'S'];
  const ALL_COLS = ['P', 'Q', 'R', 'S', 'T'];
  const DEFAULT_GRADES = ['10', '11', '12'];
  const DEFAULT_ROMBELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];

  // Ruang koordinat internal 1 panel LJK (rasio A5/A4 = 1 : 1.414)
  const SVG_W = 1000;
  const SVG_H = 1414;
  // Pusat 4 titik fiducial sudut (kotak 36x36)
  const FID = {
    size: 36,
    tl: { x: 54, y: 54 },
    tr: { x: 946, y: 54 },
    br: { x: 946, y: 1360 },
    bl: { x: 54, y: 1360 }
  };
  const FID_W = FID.tr.x - FID.tl.x; // 892
  const FID_H = FID.bl.y - FID.tl.y; // 1306

  function norm(s) { return String(s == null ? '' : s).trim(); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ===================== 1. PENGATURAN KELAS FLEKSIBEL ===================== */
  function defaultClassConfig() {
    return {
      format: 'roman_dot', // 'roman_dot' (X.A) | 'num_dot' (10.A) | 'roman_space' (X A) | 'num_dash' (10-A)
      grades: ['10', '11', '12'],
      rombels: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'],
      customBranches: [], // cabang tambahan untuk bulatan OMR (mis. ['J', 'IPA1', 'AGM'])
      customClasses: [], // mis. ['XI IPA 1', 'X Unggulan']
      disabledPresets: [] // preset yang disembunyikan guru
    };
  }

  function gradeToRoman(g) {
    const s = String(g).trim().toUpperCase();
    return s === '10' ? 'X' : s === '11' ? 'XI' : s === '12' ? 'XII' : s;
  }

  function romanToGrade(g) {
    const s = String(g).trim().toUpperCase();
    return s === 'X' ? '10' : s === 'XI' ? '11' : s === 'XII' ? '12' : s;
  }

  function formatClassLabel(grade, rombel, fmt) {
    const gNorm = romanToGrade(grade);
    const gRom = gradeToRoman(gNorm);
    const r = norm(rombel);
    if (!gNorm && !r) return '';
    if (!r) return fmt === 'num_dot' || fmt === 'num_dash' ? gNorm : gRom;
    if (!gNorm) return r;
    if (fmt === 'num_dot') return `${gNorm}.${r}`;
    if (fmt === 'roman_space') return `${gRom} ${r}`;
    if (fmt === 'num_dash') return `${gNorm}-${r}`;
    return `${gRom}.${r}`;
  }

  /**
   * Mengekstrak daftar Tingkat (kolom kiri: 10, 11, 12, ...) dan Cabang/Rombel (kolom kanan: A-I, ...)
   * untuk bulatan OMR Identitas Kelas sesuai konfigurasi guru.
   */
  function extractClassOmrSpec(classCfg) {
    const c = { ...defaultClassConfig(), ...(classCfg || {}) };
    const gradeSet = new Set();
    const grades = [];
    (c.grades && c.grades.length ? c.grades : DEFAULT_GRADES).forEach((g) => {
      const clean = norm(g);
      if (clean && !gradeSet.has(clean.toUpperCase())) {
        gradeSet.add(clean.toUpperCase());
        grades.push(clean);
      }
    });

    const branchSet = new Set();
    const branches = [];
    const pushBranch = (b) => {
      const clean = norm(b);
      if (clean && !branchSet.has(clean.toUpperCase())) {
        branchSet.add(clean.toUpperCase());
        branches.push(clean);
      }
    };
    (c.rombels && c.rombels.length ? c.rombels : DEFAULT_ROMBELS).forEach(pushBranch);
    (c.customBranches || []).forEach(pushBranch);

    // Jika ada customClasses seperti "XI IPA 1" atau "10.UNGGUL", ekstrak tingkat & cabangnya agar ikut memiliki bulatan OMR
    (c.customClasses || []).forEach((cc) => {
      const m = /^(XII|XI|X|10|11|12)[\s.\-]+(.+)$/i.exec(norm(cc));
      if (m) {
        const g = romanToGrade(m[1]);
        if (!gradeSet.has(g.toUpperCase())) { gradeSet.add(g.toUpperCase()); grades.push(g); }
        const br = norm(m[2]).replace(/\s+/g, '');
        if (br.length <= 6) pushBranch(br.toUpperCase());
      }
    });

    return {
      format: c.format || 'roman_dot',
      grades: grades.slice(0, 6),
      branches: branches.slice(0, 20)
    };
  }

  function parseClassToGradeBranch(kelasStr) {
    const raw = norm(kelasStr);
    if (!raw) return { grade: '', branch: '' };
    const m = /^(XII|XI|X|10|11|12)[\s.\-]*(.+)$/i.exec(raw);
    if (!m) return { grade: '', branch: raw };
    return { grade: romanToGrade(m[1]), branch: norm(m[2]).replace(/\s+/g, '') };
  }

  function listEffectiveClasses(cfg) {
    const c = { ...defaultClassConfig(), ...(cfg || {}) };
    const disabled = new Set((c.disabledPresets || []).map((x) => norm(x).toUpperCase()));
    const out = [];
    const seen = new Set();
    const allRombels = [...(c.rombels || DEFAULT_ROMBELS), ...(c.customBranches || [])];
    (c.grades || DEFAULT_GRADES).forEach((g) => {
      allRombels.forEach((r) => {
        const lbl = formatClassLabel(g, r, c.format);
        const key = lbl.toUpperCase();
        if (lbl && !disabled.has(key) && !seen.has(key)) {
          seen.add(key);
          out.push(lbl);
        }
      });
    });
    (c.customClasses || []).forEach((cc) => {
      const lbl = norm(cc);
      if (lbl && !seen.has(lbl.toUpperCase())) {
        seen.add(lbl.toUpperCase());
        out.push(lbl);
      }
    });
    return out;
  }

  /* ===================== 2. GENERATOR KODE UNIK ABCDE x PQRST ===================== */
  function generateAll4RowCodes() {
    const list = [];
    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        for (let c = 0; c < 4; c++) {
          for (let d = 0; d < 4; d++) {
            // Hindari pola identik seluruhnya di kolom sama agar visual lebih variatif
            if (a === b && b === c && c === d) continue;
            list.push([
              ['A', CODE_COLS[a]],
              ['B', CODE_COLS[b]],
              ['C', CODE_COLS[c]],
              ['D', CODE_COLS[d]]
            ]);
          }
        }
      }
    }
    return list; // 252 kode unik 4-baris
  }

  function generateAll5RowCodes() {
    const list = [];
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++)
        for (let c = 0; c < 4; c++)
          for (let d = 0; d < 4; d++)
            for (let e = 0; e < 4; e++)
              list.push([['A', CODE_COLS[a]], ['B', CODE_COLS[b]], ['C', CODE_COLS[c]], ['D', CODE_COLS[d]], ['E', CODE_COLS[e]]]);
    return list; // 1024 kode unik 5-baris
  }

  function pairsToCanonical(pairs) {
    return (pairs || []).map(([r, c]) => `${r}${c}`).join('-');
  }
  function pairsToDisplay(pairs) {
    return (pairs || []).map(([r, c]) => `${r}${c}`).join(', ');
  }

  function generateShortIsianCodes(count) {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const digits = '23456789';
    const used = new Set();
    const out = [];
    while (out.length < count) {
      const code = `IS-${letters[Math.floor(Math.random() * letters.length)]}${digits[Math.floor(Math.random() * digits.length)]}`;
      if (!used.has(code)) {
        used.add(code);
        out.push(code);
      }
    }
    return out;
  }

  function assignUniqueCodes(questions, keepExisting) {
    const qs = (questions || []).map((q, idx) => ({
      id: q.id || `OQ-${idx + 1}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      qType: q.qType === 'pgk' ? 'pgk' : q.qType === 'isian' ? 'isian' : 'pg',
      text: norm(q.text),
      options: Array.isArray(q.options) ? q.options : [],
      answer: Array.isArray(q.answer) ? q.answer : (q.answer ? [String(q.answer)] : []),
      acceptAnswers: Array.isArray(q.acceptAnswers) ? q.acceptAnswers : [],
      weight: Number(q.weight || (q.qType === 'isian' ? 5 : q.qType === 'pgk' ? 4 : 2)),
      topic: norm(q.topic),
      code: keepExisting ? norm(q.code) : '',
      codeDisplay: keepExisting ? norm(q.codeDisplay) : '',
      codePairs: keepExisting && Array.isArray(q.codePairs) ? q.codePairs : null
    }));

    const objQs = qs.filter((q) => q.qType !== 'isian');
    const isianQs = qs.filter((q) => q.qType === 'isian');

    const pool = shuffle(objQs.length <= 240 ? generateAll4RowCodes() : generateAll5RowCodes());
    const usedObj = new Set(objQs.map((q) => q.code).filter(Boolean));
    let ptr = 0;
    objQs.forEach((q) => {
      if (!q.code || !q.codePairs) {
        while (ptr < pool.length && usedObj.has(pairsToCanonical(pool[ptr]))) ptr++;
        const pairs = pool[ptr++] || [['A', 'P'], ['B', 'Q'], ['C', 'R'], ['D', 'S']];
        q.codePairs = pairs;
        q.code = pairsToCanonical(pairs);
        q.codeDisplay = pairsToDisplay(pairs);
        usedObj.add(q.code);
      } else {
        q.codeDisplay = q.codeDisplay || pairsToDisplay(q.codePairs);
      }
    });

    const needIsian = isianQs.filter((q) => !q.code).length;
    const isianPool = generateShortIsianCodes(needIsian + 10);
    const usedIs = new Set(isianQs.map((q) => q.code).filter(Boolean));
    let iPtr = 0;
    isianQs.forEach((q) => {
      if (!q.code) {
        while (usedIs.has(isianPool[iPtr])) iPtr++;
        q.code = isianPool[iPtr++];
        q.codeDisplay = q.code;
        usedIs.add(q.code);
      } else {
        q.codeDisplay = q.codeDisplay || q.code;
      }
    });

    const codeMap = {};
    qs.forEach((q) => {
      codeMap[q.code] = {
        questionId: q.id,
        code: q.code,
        codeDisplay: q.codeDisplay,
        qType: q.qType,
        answer: q.answer,
        acceptAnswers: q.acceptAnswers,
        weight: q.weight,
        topic: q.topic,
        text: q.text
      };
    });

    return { questions: qs, codeMap };
  }

  /* ===================== 3. IMPOR CSV & XLSX BANK SOAL ===================== */
  function parseCsvText(raw) {
    const rows = [];
    let cur = '', row = [], inQ = false;
    const text = String(raw || '').replace(/^\uFEFF/, '');
    const firstLine = text.split(/\r?\n/)[0] || '';
    const delim = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : ',';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === delim) { row.push(cur.trim()); cur = ''; }
        else if (ch === '\n' || ch === '\r') {
          if (ch === '\r' && text[i + 1] === '\n') i++;
          row.push(cur.trim());
          if (row.some((c) => c !== '')) rows.push(row);
          row = []; cur = '';
        } else cur += ch;
      }
    }
    if (cur !== '' || row.length) {
      row.push(cur.trim());
      if (row.some((c) => c !== '')) rows.push(row);
    }
    return rows;
  }

  function rowsToOmrQuestions(rows) {
    if (!rows || rows.length < 2) throw new Error('File harus berisi baris header dan minimal 1 baris soal.');
    const head = rows[0].map((h) => String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
    const findCol = (names) => head.findIndex((h) => names.includes(h));
    const cText = findCol(['pertanyaan', 'soal', 'text', 'question']);
    const cType = findCol(['tipe', 'tipesoal', 'type', 'jenis']);
    const cA = findCol(['a', 'opsia', 'pilihan_a', 'pilihana']);
    const cB = findCol(['b', 'opsib', 'pilihan_b', 'pilihanb']);
    const cC = findCol(['c', 'opsic', 'pilihan_c', 'pilihanc']);
    const cD = findCol(['d', 'opsid', 'pilihan_d', 'pilihand']);
    const cE = findCol(['e', 'opsie', 'pilihan_e', 'pilihane']);
    const cKey = findCol(['kunci', 'kuncijawaban', 'jawaban', 'answer', 'key']);
    const cWeight = findCol(['bobot', 'weight', 'skor', 'nilai']);
    const cTopic = findCol(['topik', 'topic', 'materi', 'kd']);
    const cIndikator = findCol(['indikator', 'indikatorsoal', 'indikatorasesmen']);
    const cSumber = findCol(['sumber', 'sumbersoal', 'bukusumber']);
    const cKesukaran = findCol(['kesukaran', 'tingkatkesukaran', 'levelkesukaran']);
    const cAtp = findCol(['atp', 'tujuanpembelajaran', 'tp']);
    const cKognitif = findCol(['kognitif', 'tingkatkognitif', 'levelkognitif', 'aspekkognitif']);
    if (cText < 0) throw new Error('Kolom "pertanyaan" atau "soal" tidak ditemukan pada baris header.');

    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const text = norm(r[cText]);
      if (!text) continue;
      const rawType = cType >= 0 ? norm(r[cType]).toLowerCase() : 'pg';
      let qType = 'pg';
      if (rawType.includes('kompleks') || rawType === 'pgk' || rawType === 'multi') qType = 'pgk';
      else if (rawType.includes('isian') || rawType.includes('short') || rawType === 'essay') qType = 'isian';

      const options = [];
      [['A', cA], ['B', cB], ['C', cC], ['D', cD], ['E', cE]].forEach(([id, idx]) => {
        if (idx >= 0 && norm(r[idx])) options.push({ id, text: norm(r[idx]) });
      });
      const rawKey = cKey >= 0 ? norm(r[cKey]) : '';
      let answer = [];
      let acceptAnswers = [];
      if (qType === 'isian') {
        acceptAnswers = rawKey.split(/[|;]/).map((x) => norm(x)).filter(Boolean);
        answer = acceptAnswers.length ? [acceptAnswers[0]] : [];
      } else {
        answer = rawKey.toUpperCase().split(/[,;\s|]+/).map((x) => x.replace(/[^A-E]/g, '')).filter(Boolean);
        if (!answer.length && options.length) answer = [options[0].id];
      }
      const weight = cWeight >= 0 && Number(r[cWeight]) > 0 ? Number(r[cWeight]) : (qType === 'isian' ? 5 : qType === 'pgk' ? 4 : 2);
      const topic = cTopic >= 0 ? norm(r[cTopic]) : '';
      out.push({
        id: `IMP-${Date.now().toString(36)}-${i}`,
        qType,
        text,
        options,
        answer,
        acceptAnswers,
        weight,
        topic,
        materi: topic,
        indikator: cIndikator >= 0 ? norm(r[cIndikator]) : '',
        sumber: cSumber >= 0 ? norm(r[cSumber]) : '',
        kesukaran: cKesukaran >= 0 ? (norm(r[cKesukaran]) || 'Sedang') : 'Sedang',
        atp: cAtp >= 0 ? norm(r[cAtp]) : '',
        kognitif: cKognitif >= 0 ? (norm(r[cKognitif]) || 'C3') : 'C3'
      });
    }
    if (!out.length) throw new Error('Tidak ada baris soal valid yang berhasil dibaca.');
    return out;
  }

  async function parseQuestionFile(file) {
    const name = String(file && file.name || '').toLowerCase();
    if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
      if (!window.XLSX) throw new Error('Library SheetJS (XLSX) sedang tidak tersedia (offline). Simpan file sebagai .CSV lalu unggah kembali.');
      const buf = await file.arrayBuffer();
      const wb = window.XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      return rowsToOmrQuestions(rows);
    }
    const text = await file.text();
    return rowsToOmrQuestions(parseCsvText(text));
  }

  function buildSampleCsvTemplate() {
    return [
      'pertanyaan,tipe,A,B,C,D,E,kunci,bobot,materi,indikator,sumber,kesukaran,atp,kognitif',
      '"Apa rukun Islam yang pertama?",PG,"Shalat","Syahadat","Puasa","Zakat","Haji",B,2,"Rukun Islam","Siswa mampu menyebutkan rukun Islam pertama","Buku Fikih Erlangga","Mudah","Memahami konsep fikih","C1"',
      '"Pilih dua sifat wajib bagi Allah yang termasuk sifat Ma\'ani!",PGK,"Wujud","Qudrat","Iradat","Qidam","Baqa","B,C",4,"Sifat Wajib","Siswa mampu memilih sifat Ma\'ani","Buku Akidah Erlangga","Sedang","Menganalisis sifat wajib Allah","C3"',
      '"Sebutkan istilah Islam moderat yang menjadi prinsip moderasi beragama!",ISIAN,,,,,,,"wasathiyah|islam wasathiyah|tawasuth",5,"Moderasi Beragama","Siswa mampu menyebutkan istilah Islam moderat","KMA 1503/2025","Mudah","Memahami Islam wasathiyah","C1"'
    ].join('\n');
  }

  function downloadSampleExcelTemplate() {
    if (!window.XLSX) throw new Error('Library SheetJS (XLSX) belum termuat.');
    const wb = window.XLSX.utils.book_new();
    const pgRows = [
      ['Soal', 'A', 'B', 'C', 'D', 'E', 'Kunci', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif'],
      ['Apa rukun Islam yang pertama?', 'Shalat', 'Syahadat', 'Puasa', 'Zakat', 'Haji', 'B', 2, 'Peserta didik mampu menyebutkan rukun Islam pertama.', 'Buku Fikih Erlangga', 'Rukun Islam', 'Mudah', 'Memahami konsep fikih', 'C1']
    ];
    const pgkRows = [
      ['Soal', 'A', 'B', 'C', 'D', 'E', 'Kunci', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif'],
      ['Pilih dua sifat wajib bagi Allah yang termasuk sifat Ma\'ani!', 'Wujud', 'Qudrat', 'Iradat', 'Qidam', 'Baqa', 'B,C', 4, 'Peserta didik mampu mengidentifikasi sifat Ma\'ani.', 'Buku Akidah Erlangga', 'Sifat Wajib Allah', 'Sedang', 'Menganalisis sifat wajib Allah', 'C3']
    ];
    const isianRows = [
      ['Soal', 'Kunci', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif'],
      ['Sebutkan istilah Islam moderat yang menjadi prinsip moderasi beragama!', 'wasathiyah|islam wasathiyah|tawasuth', 5, 'Peserta didik mampu menyebutkan istilah Islam moderat.', 'KMA 1503/2025', 'Moderasi Beragama', 'Mudah', 'Memahami Islam wasathiyah', 'C1']
    ];
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(pgRows), 'Pilihan Ganda');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(pgkRows), 'PG Kompleks');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(isianRows), 'Isian Singkat');
    window.XLSX.writeFile(wb, 'Template_Bank_Soal_OMR_MAN1Muba.xlsx');
  }

  /* ===================== 4. GENERATOR LJK DINAMIS (A4/2 & A4 PENUH) ===================== */
  function toNorm(x, y) {
    return { u: (x - FID.tl.x) / FID_W, v: (y - FID.tl.y) / FID_H };
  }

  /**
   * Menghitung koordinat presisi 100% deterministik untuk LJK v2:
   * - Margin simetris x: 80..920 (4 kolom @ 201px, gap 12px)
   * - Header Identitas + QR Code rata atas-bawah (y: 58..176)
   * - Panel OMR Identitas Siswa (x: 80..494, y: 188..468):
   *     * Kiri: NO. ABSEN (2 digit 0-9)
   *     * Kanan: IDENTITAS KELAS -> Kolom kiri KELAS (10, 11, 12 / kustom) + Kolom kanan CABANG (A-I / kustom)
   * - Grid Blok Matriks 5x5 ABCDE x PQRST rata atas dalam kartu rapi, kolom T dipisahkan jelas dari P-S
   * - Kotak Isian Singkat di bagian bawah
   */
  function computeLjkLayout(config, classCfgArg) {
    const cfg = config || {};
    const pgPgkSlots = clamp(Number(cfg.pgPgkSlots || 20), 5, 36);
    const isianSlots = clamp(Number(cfg.isianSlots ?? 5), 0, 10);
    const paperMode = cfg.paperMode === 'a4_full' ? 'a4_full' : 'a4_split2';
    const classSpec = extractClassOmrSpec(classCfgArg || cfg.classOmrConfig || null);

    const colW = 201;
    const colGap = 12;
    const colStartX = [80, 80 + (colW + colGap), 80 + 2 * (colW + colGap), 80 + 3 * (colW + colGap)]; // [80, 293, 506, 719]

    const topPanelY = 188;
    const idBoxH = 280; // y: 188..468
    const idBoxBottom = topPanelY + idBoxH; // 468

    const isianH = isianSlots > 0 ? Math.min(264, 42 + isianSlots * 27) : 0;
    const gridBottom = isianSlots > 0 ? (1336 - isianH - 12) : 1336;

    // 1. Koordinat OMR NO. ABSEN (x: 80..220, y: 188..468)
    const rollColsX = [138, 178];
    const rollStartY = 251;
    const rollRowStep = 21.2;
    const rollBubbleR = 7.5;
    const rollNo = [];
    for (let d = 0; d < 2; d++) {
      const colDigits = [];
      for (let num = 0; num <= 9; num++) {
        const cx = rollColsX[d];
        const cy = Math.round((rollStartY + num * rollRowStep) * 10) / 10;
        const n = toNorm(cx, cy);
        colDigits.push({ digit: num, x: cx, y: cy, u: n.u, v: n.v, r: rollBubbleR });
      }
      rollNo.push(colDigits);
    }

    // 2. Koordinat OMR IDENTITAS KELAS di samping Nomor Absen (x: 220..494, y: 188..468)
    // Sub-kolom kiri (x: 220..324): KELAS / TINGKAT (10, 11, 12, ...)
    const gradeCells = classSpec.grades.map((g, idx) => {
      const step = classSpec.grades.length <= 4 ? 27 : 22;
      const cx = 290;
      const cy = Math.round((254 + idx * step) * 10) / 10;
      const n = toNorm(cx, cy);
      return { value: String(g), label: String(g), x: cx, y: cy, u: n.u, v: n.v, r: 7.8 };
    });

    // Sub-kolom kanan (x: 324..494): CABANG / ROMBEL (A-I atau kustom guru; otomatis 1 atau 2 lajur)
    const brList = classSpec.branches;
    const twoBranchCols = brList.length > 10;
    const branchRowsPerCol = twoBranchCols ? Math.ceil(brList.length / 2) : brList.length;
    const branchStepY = branchRowsPerCol <= 9 ? 21.2 : clamp(210 / Math.max(1, branchRowsPerCol), 16.5, 21.2);
    const branchBubbleR = branchStepY < 19 ? 6.8 : 7.5;
    const branchCells = brList.map((br, idx) => {
      const subCol = twoBranchCols ? Math.floor(idx / branchRowsPerCol) : 0;
      const rowIdx = twoBranchCols ? (idx % branchRowsPerCol) : idx;
      const cx = twoBranchCols ? (subCol === 0 ? 382 : 460) : 422;
      const cy = Math.round((251 + rowIdx * branchStepY) * 10) / 10;
      const n = toNorm(cx, cy);
      return { value: String(br), label: String(br), subCol, x: cx, y: cy, u: n.u, v: n.v, r: branchBubbleR };
    });

    const classOmr = {
      format: classSpec.format,
      box: { x: 80, y: topPanelY, w: 414, h: idBoxH, splitRollX: 220, splitClassX: 324 },
      grades: gradeCells,
      branches: branchCells
    };

    // 3. Distribusi Blok Soal 5x5 (ABCDE x PQRST) secara seimbang & rata atas di 4 kolom
    // Kolom 0 & 1 mulai di bawah Kotak Absen+Kelas (y = 480); Kolom 2 & 3 mulai dari atas (y = 188)
    const shortStartY = idBoxBottom + 12; // 480
    const fullStartY = topPanelY;         // 188
    const shortAvailH = Math.max(140, gridBottom - shortStartY);
    const fullAvailH = Math.max(240, gridBottom - fullStartY);

    let rowsFull = 5;
    let rowsShort = 3;
    for (let rf = 3; rf <= 12; rf++) {
      const stepCandidate = fullAvailH / rf;
      const rs = Math.max(1, Math.floor(shortAvailH / stepCandidate));
      if (2 * rs + 2 * rf >= pgPgkSlots) {
        rowsFull = rf;
        rowsShort = rs;
        break;
      }
      rowsFull = rf;
      rowsShort = rs;
    }

    // Sebar jumlah slot secara merata ke 4 kolom agar dasar tiap kolom seimbang
    const cap = [rowsShort, rowsShort, rowsFull, rowsFull];
    const colCounts = [0, 0, 0, 0];
    let rem = pgPgkSlots;
    while (rem > 0) {
      let progressed = false;
      // Prioritaskan kolom penuh terlebih dahulu agar proporsional dengan tingginya
      for (const ci of [2, 3, 0, 1]) {
        if (rem > 0 && colCounts[ci] < cap[ci]) {
          // Jaga selisih tinggi proporsional
          if ((ci < 2 && colCounts[ci] + (rowsFull - rowsShort) <= Math.max(colCounts[2], colCounts[3])) || colCounts[2] >= cap[2]) {
            colCounts[ci]++;
            rem--;
            progressed = true;
          }
        }
      }
      if (!progressed) {
        for (let ci = 0; ci < 4 && rem > 0; ci++) {
          if (colCounts[ci] < cap[ci]) { colCounts[ci]++; rem--; progressed = true; }
        }
      }
      if (!progressed) break;
    }

    const blockStepY = Math.min(142, Math.floor(fullAvailH / Math.max(1, rowsFull)));
    const cardH = blockStepY - 6;
    const cellRowStep = clamp(Math.floor((cardH - 24) / 5), 13.6, 20.5);
    const bubbleR = Math.round(clamp(cellRowStep * 0.37, 5.5, 7.8) * 10) / 10;
    // Posisi X ke-5 kolom di dalam kartu 201px: P, Q, R, S rapat rapi, lalu pemisah jelas ke kolom T
    const relColX = { P: 46, Q: 76, R: 106, S: 136, T: 176 };

    const blocks = [];
    let slotNo = 1;
    for (let colIdx = 0; colIdx < 4; colIdx++) {
      const countInCol = colCounts[colIdx];
      const startY = colIdx < 2 ? shortStartY : fullStartY;
      for (let r = 0; r < countInCol; r++) {
        const bx = colStartX[colIdx];
        const by = Math.round(startY + r * blockStepY);
        const cells = {};
        ROWS.forEach((rowLbl, rIdx) => {
          cells[rowLbl] = {};
          ALL_COLS.forEach((colLbl) => {
            const cx = bx + relColX[colLbl];
            const cy = Math.round((by + 25 + rIdx * cellRowStep) * 10) / 10;
            const n = toNorm(cx, cy);
            cells[rowLbl][colLbl] = { x: cx, y: cy, u: n.u, v: n.v, r: bubbleR };
          });
        });
        const c1 = toNorm(bx, by);
        const c2 = toNorm(bx + colW, by + cardH);
        blocks.push({
          slotNo,
          colIdx,
          x: bx,
          y: by,
          w: colW,
          cardH,
          u1: c1.u,
          v1: c1.v,
          u2: c2.u,
          v2: c2.v,
          cellRowStep,
          relColX,
          bubbleR,
          cells
        });
        slotNo++;
      }
    }

    const isianBox = isianSlots > 0
      ? {
          x: 80,
          y: gridBottom + 10,
          w: 840,
          h: isianH,
          rows: isianSlots,
          ...(() => {
            const p1 = toNorm(80, gridBottom + 10);
            const p2 = toNorm(80 + 840, gridBottom + 10 + isianH);
            return { u1: p1.u, v1: p1.v, u2: p2.u, v2: p2.v };
          })()
        }
      : null;

    // Area QR Code di pojok kanan header (sejajar tinggi dengan kotak identitas y: 58..176)
    const qrBox = {
      x: 802,
      y: 58,
      size: 118,
      ...(() => {
        const p1 = toNorm(802, 58);
        const p2 = toNorm(802 + 118, 58 + 118);
        return { u1: p1.u, v1: p1.v, u2: p2.u, v2: p2.v };
      })()
    };

    return {
      version: 'omr-layout-v2',
      paperMode,
      svgW: SVG_W,
      svgH: SVG_H,
      fiducials: FID,
      pgPgkSlots: blocks.length,
      isianSlots,
      qrBox,
      rollNo,
      classOmr,
      blocks,
      isianBox
    };
  }

  function renderQrSvgGroup(payload, x, y, size) {
    if (window.qrcode) {
      try {
        const qr = window.qrcode(0, 'M');
        qr.addData(payload);
        qr.make();
        const count = qr.getModuleCount();
        const cell = size / (count + 2);
        let rects = `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>`;
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              rects += `<rect x="${(x + (c + 1) * cell).toFixed(2)}" y="${(y + (r + 1) * cell).toFixed(2)}" width="${(cell + 0.15).toFixed(2)}" height="${(cell + 0.15).toFixed(2)}" fill="#000000"/>`;
            }
          }
        }
        return rects;
      } catch (e) {}
    }
    return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="#f8fafc" stroke="#0f172a" stroke-width="1.5"/><text x="${x + size / 2}" y="${y + size / 2 + 4}" font-size="11" text-anchor="middle" font-family="monospace">${esc(payload.slice(0, 12))}</text>`;
  }

  function renderFiducialSvg(cx, cy, size) {
    const h = size / 2;
    const inner1 = size * 0.66;
    const inner2 = size * 0.34;
    return `
      <rect x="${cx - h}" y="${cy - h}" width="${size}" height="${size}" fill="#000000"/>
      <rect x="${cx - inner1 / 2}" y="${cy - inner1 / 2}" width="${inner1}" height="${inner1}" fill="#ffffff"/>
      <rect x="${cx - inner2 / 2}" y="${cy - inner2 / 2}" width="${inner2}" height="${inner2}" fill="#000000"/>
    `;
  }

  function buildQrPayload(exam, layout, opts = {}) {
    const ly = (layout && layout.version === 'omr-layout-v2') ? layout : computeLjkLayout(exam && exam.config, opts.classCfg);
    const kelasLabel = norm(opts.kelas);
    const halfIdx = opts.halfIdx || 1;
    const isUniversal = opts.universalQr === true || (opts.universalQr === undefined && (!exam || !exam.id || (exam.config && exam.config.universalQr !== false)));
    const examToken = isUniversal ? 'UNIVERSAL' : ((exam && exam.id) || 'UNIVERSAL');
    return `MAN1OMR|${examToken}|${kelasLabel || 'OMR'}|${halfIdx}|S${ly.pgPgkSlots}I${ly.isianSlots}|V2`;
  }

  function renderLjkSvg(exam, layout, opts = {}) {
    const classCfg = opts.classCfg || (exam && exam.config && exam.config.classOmrConfig) || null;
    const ly = (layout && layout.version === 'omr-layout-v2') ? layout : computeLjkLayout(exam && exam.config, classCfg);
    const kelasLabel = norm(opts.kelas);
    const halfIdx = opts.halfIdx || 1;
    const isUniversal = opts.universalQr === true || (opts.universalQr === undefined && (!exam || !exam.id || (exam.config && exam.config.universalQr !== false)));
    const qrData = buildQrPayload(exam, ly, { ...opts, kelas: kelasLabel, halfIdx, universalQr: isUniversal, classCfg });
    const printBlankMeta = opts.universalHeader === true || (isUniversal && opts.universalHeader !== false);
    const examTitle = printBlankMeta
      ? '..................................................'
      : norm((exam && exam.title) || 'Ulangan Harian OMR').slice(0, 34);
    const subjTitle = printBlankMeta
      ? '..............................'
      : norm((exam && exam.subject) || 'Akidah Akhlak').slice(0, 20);

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SVG_W} ${SVG_H}" class="ljk-svg w-full h-auto block bg-white">`);
    parts.push(`<rect x="0" y="0" width="${SVG_W}" height="${SVG_H}" fill="#ffffff"/>`);

    // 4 Corner Finder Fiducials (kunci koreksi perspektif homografi 3x3)
    parts.push(renderFiducialSvg(FID.tl.x, FID.tl.y, FID.size));
    parts.push(renderFiducialSvg(FID.tr.x, FID.tr.y, FID.size));
    parts.push(renderFiducialSvg(FID.br.x, FID.br.y, FID.size));
    parts.push(renderFiducialSvg(FID.bl.x, FID.bl.y, FID.size));

    // Side Timing Marks sejajar vertikal dengan pusat fiducial kiri & kanan
    for (let sy = 216; sy <= 1224; sy += 144) {
      parts.push(`<rect x="${FID.tl.x - 6}" y="${sy}" width="12" height="12" fill="#000000"/>`);
      parts.push(`<rect x="${FID.tr.x - 6}" y="${sy}" width="12" height="12" fill="#000000"/>`);
    }

    // 1. HEADER IDENTITAS SISWA & UJIAN (x: 80..792, y: 58..176)
    parts.push(`<rect x="80" y="58" width="712" height="118" fill="#ffffff" stroke="#0f172a" stroke-width="1.8" rx="5"/>`);
    parts.push(`<rect x="80" y="58" width="712" height="24" fill="#0f172a" rx="4"/>`);
    parts.push(`<rect x="80" y="72" width="712" height="10" fill="#0f172a"/>`);
    parts.push(`<text x="92" y="74" font-size="11.5" font-weight="800" font-family="sans-serif" fill="#ffffff">LEMBAR JAWABAN KOMPUTER (LJK) — MAN 1 MUSI BANYUASIN</text>`);
    parts.push(`<text x="780" y="74" font-size="10" font-weight="700" text-anchor="end" font-family="sans-serif" fill="#e2e8f0">P-S: KODE SOAL  |  T: JAWABAN</text>`);

    parts.push(`<rect x="81" y="145" width="710" height="30" fill="#f8fafc"/>`);
    parts.push(`<line x1="80" y1="113" x2="792" y2="113" stroke="#334155" stroke-width="1"/>`);
    parts.push(`<line x1="80" y1="145" x2="792" y2="145" stroke="#334155" stroke-width="1"/>`);
    parts.push(`<line x1="522" y1="82" x2="522" y2="145" stroke="#334155" stroke-width="1"/>`);

    parts.push(`<text x="92" y="102" font-size="12.5" font-weight="800" font-family="sans-serif" fill="#0f172a">NAMA :</text>`);
    parts.push(`<text x="534" y="102" font-size="12.5" font-weight="800" font-family="sans-serif" fill="#0f172a">TGL   :</text>`);
    parts.push(`<text x="92" y="134" font-size="12" font-weight="700" font-family="sans-serif" fill="#0f172a">UJIAN : ${esc(examTitle)}</text>`);
    parts.push(`<text x="534" y="134" font-size="12" font-weight="700" font-family="sans-serif" fill="#0f172a">MAPEL : ${esc(subjTitle)}</text>`);
    parts.push(`<text x="92" y="164" font-size="10.2" font-weight="700" font-family="sans-serif" fill="#1e293b">PETUNJUK: Hitamkan penuh (●). Isi NO. ABSEN &amp; KELAS. P-Q-R-S = Kode Soal | T = Jawaban (PG: 1, PGK: 2-3). Abaikan urutan nomor!</text>`);

    // QR Code Identitas Sesi (x: 802, y: 58, size: 118)
    parts.push(renderQrSvgGroup(qrData, ly.qrBox.x, ly.qrBox.y, ly.qrBox.size));

    // 2. KOTAK OMR NO. ABSEN & IDENTITAS KELAS (x: 80..494, y: 188..468)
    const co = ly.classOmr;
    const ibox = co.box;
    parts.push(`<rect x="${ibox.x}" y="${ibox.y}" width="${ibox.w}" height="${ibox.h}" fill="#ffffff" stroke="#0f172a" stroke-width="1.6" rx="5"/>`);
    parts.push(`<rect x="${ibox.x + 1}" y="${ibox.y + 1}" width="${ibox.w - 2}" height="22" fill="#f1f5f9" rx="4"/>`);
    parts.push(`<line x1="${ibox.x}" y1="${ibox.y + 23}" x2="${ibox.x + ibox.w}" y2="${ibox.y + 23}" stroke="#0f172a" stroke-width="1.2"/>`);
    parts.push(`<line x1="${ibox.splitRollX}" y1="${ibox.y}" x2="${ibox.splitRollX}" y2="${ibox.y + ibox.h}" stroke="#0f172a" stroke-width="1.3"/>`);
    parts.push(`<line x1="${ibox.splitClassX}" y1="${ibox.y + 23}" x2="${ibox.splitClassX}" y2="${ibox.y + ibox.h}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3,2"/>`);

    // 2A. Panel Kiri: NO. ABSEN (2 digit 0-9)
    const rollCenterX = (ibox.x + ibox.splitRollX) / 2;
    parts.push(`<text x="${rollCenterX}" y="${ibox.y + 16}" font-size="11" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#0f172a">NO. ABSEN</text>`);
    parts.push(`<rect x="${ly.rollNo[0][0].x - 15}" y="${ibox.y + 28}" width="28" height="17" fill="#ffffff" stroke="#475569" stroke-width="1.1" rx="2"/>`);
    parts.push(`<rect x="${ly.rollNo[1][0].x - 15}" y="${ibox.y + 28}" width="28" height="17" fill="#ffffff" stroke="#475569" stroke-width="1.1" rx="2"/>`);
    for (let num = 0; num <= 9; num++) {
      const cy = ly.rollNo[0][num].y;
      parts.push(`<text x="${ly.rollNo[0][0].x - 18}" y="${cy + 3.8}" font-size="10.5" font-weight="800" text-anchor="end" font-family="sans-serif" fill="#334155">${num}</text>`);
      for (let d = 0; d < 2; d++) {
        const cell = ly.rollNo[d][num];
        parts.push(`<circle cx="${cell.x}" cy="${cell.y}" r="${cell.r}" fill="#ffffff" stroke="#0f172a" stroke-width="1.4"/>`);
      }
    }

    // 2B. Panel Kanan: IDENTITAS KELAS (Kiri = KELAS 10/11/12, Kanan = CABANG A-I / Kustom)
    const clsCenterX = (ibox.splitRollX + ibox.x + ibox.w) / 2;
    parts.push(`<text x="${clsCenterX}" y="${ibox.y + 16}" font-size="11" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#0f172a">IDENTITAS KELAS (HITAMKAN)</text>`);

    const gradeHdrX = (ibox.splitRollX + ibox.splitClassX) / 2;
    const branchHdrX = (ibox.splitClassX + ibox.x + ibox.w) / 2;
    parts.push(`<text x="${gradeHdrX}" y="${ibox.y + 39}" font-size="10" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#334155">KELAS</text>`);
    parts.push(`<text x="${branchHdrX}" y="${ibox.y + 39}" font-size="10" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#334155">CABANG</text>`);

    (co.grades || []).forEach((gCell) => {
      parts.push(`<text x="${gCell.x - gCell.r - 7}" y="${gCell.y + 4}" font-size="11" font-weight="800" text-anchor="end" font-family="sans-serif" fill="#0f172a">${esc(gCell.label)}</text>`);
      parts.push(`<circle cx="${gCell.x}" cy="${gCell.y}" r="${gCell.r}" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>`);
    });

    // Kotak tulis kelas kecil di bawah bulatan tingkat (jika tingkat <= 5)
    if ((co.grades || []).length <= 5) {
      const writeY = ibox.y + ibox.h - 46;
      parts.push(`<text x="${gradeHdrX}" y="${writeY}" font-size="8.8" font-weight="700" text-anchor="middle" font-family="sans-serif" fill="#64748b">TULIS KELAS:</text>`);
      parts.push(`<rect x="${ibox.splitRollX + 10}" y="${writeY + 5}" width="${ibox.splitClassX - ibox.splitRollX - 20}" height="24" fill="#ffffff" stroke="#64748b" stroke-width="1.1" rx="3"/>`);
      if (kelasLabel) {
        parts.push(`<text x="${gradeHdrX}" y="${writeY + 21}" font-size="11" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#0f172a">${esc(kelasLabel)}</text>`);
      }
    }

    (co.branches || []).forEach((bCell) => {
      const fSize = bCell.label.length > 2 ? '8.8' : '10.5';
      parts.push(`<text x="${bCell.x - bCell.r - 6}" y="${bCell.y + 3.8}" font-size="${fSize}" font-weight="800" text-anchor="end" font-family="sans-serif" fill="#0f172a">${esc(bCell.label)}</text>`);
      parts.push(`<circle cx="${bCell.x}" cy="${bCell.y}" r="${bCell.r}" fill="#ffffff" stroke="#0f172a" stroke-width="1.4"/>`);
    });

    // 3. GRID BLOK MATRIKS 5x5 (ABCDE x PQRST) BERBINGKAI RAPI
    ly.blocks.forEach((blk) => {
      const rel = blk.relColX || { P: 46, Q: 76, R: 106, S: 136, T: 176 };
      const cardW = blk.w || 201;
      const cardH = blk.cardH || (24 + 4 * blk.cellRowStep + blk.bubbleR * 2 + 4);

      // Bingkai kartu blok soal
      parts.push(`<rect x="${blk.x}" y="${blk.y}" width="${cardW}" height="${cardH}" rx="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.15"/>`);

      // Badge nomor slot di kiri atas
      parts.push(`<rect x="${blk.x + 6}" y="${blk.y + 4}" width="23" height="14" rx="3" fill="#0f172a"/>`);
      parts.push(`<text x="${blk.x + 17.5}" y="${blk.y + 14.5}" font-size="9.8" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#ffffff">${blk.slotNo}</text>`);

      // Kapsul bingkai tipis kolom T (Jawaban) dengan latar tetap putih bersih agar OMR 100% akurat
      const tCx = blk.x + rel.T;
      parts.push(`<rect x="${tCx - 13}" y="${blk.y + 3}" width="26" height="${cardH - 6}" rx="4" fill="#ffffff" stroke="#64748b" stroke-width="1"/>`);
      parts.push(`<rect x="${tCx - 13}" y="${blk.y + 3}" width="26" height="14" rx="3" fill="#0f172a"/>`);

      // Header huruf kolom P Q R S | T
      ALL_COLS.forEach((colLbl) => {
        const cx = blk.x + rel[colLbl];
        const isT = colLbl === 'T';
        parts.push(`<text x="${cx}" y="${blk.y + 13.8}" font-size="10.5" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="${isT ? '#ffffff' : '#0f172a'}">${colLbl}</text>`);
      });

      // Garis pemisah putus-putus antara kode (P-S) dan jawaban (T)
      const sepX = blk.x + (rel.S + rel.T) / 2;
      parts.push(`<line x1="${sepX}" y1="${blk.y + 4}" x2="${sepX}" y2="${blk.y + cardH - 4}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2.5,2.5"/>`);

      // Baris A, B, C, D, E & bulatan
      ROWS.forEach((rowLbl) => {
        const firstCell = blk.cells[rowLbl].P;
        parts.push(`<text x="${blk.x + 18}" y="${firstCell.y + 3.8}" font-size="10.2" font-weight="800" text-anchor="middle" font-family="sans-serif" fill="#334155">${rowLbl}</text>`);
        ALL_COLS.forEach((colLbl) => {
          const cell = blk.cells[rowLbl][colLbl];
          parts.push(`<circle cx="${cell.x}" cy="${cell.y}" r="${cell.r}" fill="#ffffff" stroke="#0f172a" stroke-width="${colLbl === 'T' ? '1.65' : '1.35'}"/>`);
        });
      });
    });

    // 4. KOTAK ISIAN SINGKAT DI BAWAH GRID
    if (ly.isianBox && ly.isianBox.rows > 0) {
      const ib = ly.isianBox;
      parts.push(`<rect x="${ib.x}" y="${ib.y}" width="${ib.w}" height="${ib.h}" fill="#ffffff" stroke="#0f172a" stroke-width="1.8" rx="5"/>`);
      parts.push(`<rect x="${ib.x}" y="${ib.y}" width="${ib.w}" height="25" fill="#0f172a" rx="4"/>`);
      parts.push(`<rect x="${ib.x}" y="${ib.y + 15}" width="${ib.w}" height="10" fill="#0f172a"/>`);
      parts.push(`<text x="${ib.x + 12}" y="${ib.y + 17}" font-size="10.8" font-weight="800" font-family="sans-serif" fill="#ffffff">ISIAN SINGKAT — TULIS KODE SOAL (mis. IS-A2) DAN JAWABAN SINGKAT DENGAN JELAS</text>`);
      const rowH = (ib.h - 25) / ib.rows;
      const codeColW = 148;
      parts.push(`<line x1="${ib.x + codeColW}" y1="${ib.y + 25}" x2="${ib.x + codeColW}" y2="${ib.y + ib.h}" stroke="#0f172a" stroke-width="1.3"/>`);
      for (let i = 0; i < ib.rows; i++) {
        const ry = ib.y + 25 + i * rowH;
        if (i > 0) parts.push(`<line x1="${ib.x}" y1="${ry}" x2="${ib.x + ib.w}" y2="${ry}" stroke="#94a3b8" stroke-width="1"/>`);
        parts.push(`<text x="${ib.x + 10}" y="${ry + 14}" font-size="9.5" font-weight="700" font-family="sans-serif" fill="#94a3b8">Kode ${i + 1}:</text>`);
        parts.push(`<text x="${ib.x + codeColW + 10}" y="${ry + 14}" font-size="9.5" font-weight="700" font-family="sans-serif" fill="#94a3b8">Jawaban:</text>`);
      }
    }

    parts.push(`</svg>`);
    return parts.join('');
  }

  function openPrintLjkWindow(exam, opts = {}) {
    const classCfg = opts.classCfg || (exam && exam.config && exam.config.classOmrConfig) || null;
    const layout = (exam && exam.layout && exam.layout.version === 'omr-layout-v2') ? exam.layout : computeLjkLayout(exam && exam.config, classCfg);
    const mode = opts.paperMode || (exam && exam.config && exam.config.paperMode) || 'a4_split2';
    const kelas = opts.kelas || '';
    const copies = clamp(Number(opts.copies || 1), 1, 40);

    let pagesHtml = '';
    const renderOptsBase = {
      kelas,
      classCfg,
      universalQr: opts.universalQr,
      universalHeader: opts.universalHeader
    };
    if (mode === 'a4_split2') {
      const sheetCount = Math.ceil(copies / 2);
      for (let s = 0; s < sheetCount; s++) {
        const svgL = renderLjkSvg(exam, layout, { ...renderOptsBase, halfIdx: 1 });
        const svgR = renderLjkSvg(exam, layout, { ...renderOptsBase, halfIdx: 2 });
        pagesHtml += `
          <div class="sheet-split2">
            <div class="half-panel">${svgL}</div>
            <div class="cut-line"><span>✂</span></div>
            <div class="half-panel">${svgR}</div>
          </div>
        `;
      }
    } else {
      for (let s = 0; s < copies; s++) {
        pagesHtml += `<div class="sheet-full">${renderLjkSvg(exam, layout, { ...renderOptsBase, halfIdx: 1 })}</div>`;
      }
    }

    const w = window.open('', '_blank');
    if (!w) throw new Error('Pop-up diblokir browser. Izinkan pop-up untuk mencetak LJK.');
    w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"/><title>Cetak LJK OMR — ${esc(exam.title)}</title>
      <style>
        @page { size: ${mode === 'a4_split2' ? 'A4 landscape' : 'A4 portrait'}; margin: 4mm; }
        * { box-sizing: border-box; }
        body { margin: 0; font-family: Arial, sans-serif; background: #e2e8f0; }
        .toolbar { padding: 10px 16px; background: #064e3b; color: #fff; display: flex; justify-content: space-between; align-items: center; font-size: 13px; }
        .toolbar button { background: #fff; color: #064e3b; border: none; padding: 7px 14px; border-radius: 8px; font-weight: 800; cursor: pointer; }
        .sheet-split2 { width: 289mm; height: 201mm; background: #fff; margin: 10px auto; display: flex; align-items: stretch; justify-content: space-between; page-break-after: always; padding: 2mm; }
        .half-panel { width: 141mm; height: 197mm; display: flex; align-items: center; justify-content: center; }
        .half-panel svg { width: 100%; height: 100%; }
        .cut-line { width: 3mm; border-left: 1.5px dashed #64748b; display: flex; align-items: center; justify-content: center; color: #64748b; font-size: 11px; }
        .sheet-full { width: 198mm; height: 284mm; background: #fff; margin: 10px auto; display: flex; align-items: center; justify-content: center; page-break-after: always; }
        .sheet-full svg { width: 100%; height: 100%; }
        @media print {
          body { background: #fff; }
          .toolbar { display: none; }
          .sheet-split2, .sheet-full { margin: 0; }
        }
      </style></head><body>
      <div class="toolbar">
        <div><strong>LJK OMR — ${esc(exam.title)}</strong> (${mode === 'a4_split2' ? 'Mode A4 Landscape Dibagi 2 • Hemat Kertas 50%' : 'Mode A4 Portrait Penuh'})</div>
        <button onclick="window.print()">🖨 Cetak / Simpan PDF</button>
      </div>
      ${pagesHtml}
      </body></html>`);
    w.document.close();
    window.ReportArchive?.attachPrint(w, 'omr');
  }

  /* ===================== 5. GENERATOR LEMBAR SOAL ACAK TANPA NOMOR URUT ===================== */
  const PAPER_SIZES = {
    A4: { label: 'A4 (210 × 297 mm)', cssSize: '210mm 297mm', wrapW: '192mm' },
    F4: { label: 'F4 / Folio (215 × 330 mm)', cssSize: '215mm 330mm', wrapW: '197mm' },
    Legal: { label: 'Legal (216 × 356 mm)', cssSize: '216mm 356mm', wrapW: '198mm' },
    Letter: { label: 'Letter (216 × 279 mm)', cssSize: '216mm 279mm', wrapW: '198mm' }
  };

  function openPrintQuestionsWindow(exam, opts = {}) {
    const perSheet = clamp(Number(opts.perSheet || (exam.config && exam.config.questionsPerSheet) || 6), 3, 15);
    const twoCol = opts.twoColumn !== false;
    const includeGuide = opts.includeGuide !== false;
    const paperKey = PAPER_SIZES[opts.paperSize] ? opts.paperSize : 'A4';
    const paper = PAPER_SIZES[paperKey];
    const qs = shuffle(exam.questions || []);
    const penyusun = norm((exam.config && exam.config.author) || 'Guru Mapel PAI MAN 1 Musi Banyuasin');
    const kelasStr = (exam.classes && exam.classes.length) ? exam.classes.join(', ') : 'Semua Kelas';

    const chunks = [];
    for (let i = 0; i < qs.length; i += perSheet) chunks.push(qs.slice(i, i + perSheet));

    const guideHtml = includeGuide
      ? `
      <div class="guide-box">
        <div class="kop">${window.lmsKop(`
          <div style="font-size:12px;font-weight:700;">KANTOR KEMENTERIAN AGAMA KABUPATEN MUSI BANYUASIN</div>
          <div style="font-size:15px;font-weight:900;">MADRASAH ALIYAH NEGERI 1 MUSI BANYUASIN</div>
          <div style="font-size:10px;font-style:italic;">Jalan Kolonel Wahid Udin No. 570, Kel. Serasan Jaya, Kec. Sekayu • Email: mansekayu@kemenag.go.id</div>`)}</div>
        <div style="text-align:center;font-weight:900;font-size:13px;margin:6px 0;">ASESMEN — ${esc(exam.title.toUpperCase())} (TP ${esc(exam.tahunPelajaran || '2026/2027')})</div>
        <table class="meta-tbl">
          <tr><td><strong>Mata Pelajaran</strong></td><td>: ${esc(exam.subject)}</td><td><strong>Bentuk Soal</strong></td><td>: PG, PG Kompleks, Isian Singkat</td></tr>
          <tr><td><strong>Kelas / Semester</strong></td><td>: ${esc(kelasStr)} / ${esc(exam.semester || 'Ganjil')}</td><td><strong>Jumlah Soal</strong></td><td>: ${qs.length} (Sistem Acak Tanpa Nomor)</td></tr>
          <tr><td><strong>Penyusun</strong></td><td>: ${esc(penyusun)}</td><td><strong>Aturan Duplikat</strong></td><td>: Kode soal sama dikerjakan 2x dianggap salah!</td></tr>
        </table>
        <div class="petunjuk">
          <strong>PETUNJUK PENGERJAAN:</strong> Pilih lembar soal secara acak dan kerjakan soal mana saja tanpa nomor berurutan.
          Pada LJK, hitamkan <strong>Kolom P-Q-R-S sesuai KODE LJK soal</strong> (mis. <code>AP, BQ, CR, DS</code> → Baris A pilih P, B pilih Q, C pilih R, D pilih S), lalu hitamkan <strong>Kolom T pada baris jawaban</strong> (PG: 1 bulatan; PGK: 2–3 bulatan).
          Untuk <strong>Isian Singkat</strong>, tulis manual <strong>Kode Soal &amp; Jawaban</strong> di tabel bawah LJK.
        </div>
      </div>`
      : '';

    const cardsHtml = chunks
      .map(
        (chunk, idx) => `
        <div class="soal-sheet">
          <div class="sheet-hdr">
            <span><strong>LEMBAR SOAL ACAK — KARTU ${String.fromCharCode(65 + (idx % 26))}${idx >= 26 ? idx : ''}</strong> (${chunk.length} Soal • Tanpa Nomor Urut)</span>
            <span>${esc(exam.subject)} • ${esc(exam.title)}</span>
          </div>
          <div class="soal-grid ${twoCol ? 'two-col' : ''}">
            ${chunk
              .map(
                (q) => `
                <div class="soal-item">
                  <div class="soal-code-bar">
                    <span class="kode-pill">${q.qType === 'isian' ? `Kode Isian: ${esc(q.codeDisplay || q.code)}` : `Kode LJK: ${esc(q.codeDisplay || q.code)}`}</span>
                    <span class="type-pill ${q.qType}">${q.qType === 'pgk' ? 'PG KOMPLEKS (Pilih ≥2)' : q.qType === 'isian' ? 'ISIAN SINGKAT' : 'PILIHAN GANDA'}</span>
                  </div>
                  <div class="soal-text">${esc(q.text)}</div>
                  ${
                    q.qType !== 'isian'
                      ? `<div class="opts">${(q.options || []).map((o) => `<div class="opt-row"><span class="opt-key">${esc(o.id)}.</span><span>${esc(o.text)}</span></div>`).join('')}</div>`
                      : `<div class="isian-hint"><em>(Tulis kode <strong>${esc(q.code)}</strong> dan jawaban singkat Anda di kotak Isian Singkat LJK)</em></div>`
                  }
                </div>
              `
              )
              .join('')}
          </div>
        </div>
      `
      )
      .join('');

    const w = window.open('', '_blank');
    if (!w) throw new Error('Pop-up diblokir browser. Izinkan pop-up untuk mencetak Lembar Soal.');
    w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"/><title>Lembar Soal Acak — ${esc(exam.title)}</title>
      <style id="dynPageStyle">@page { size: ${paper.cssSize}; margin: 9mm; }</style>
      <style>
        * { box-sizing: border-box; }
        body { font-family: "Times New Roman", Georgia, serif; margin: 0; color: #0f172a; background: #e2e8f0; font-size: 11pt; }
        .toolbar { font-family: Arial, sans-serif; padding: 10px 16px; background: #064e3b; color: #fff; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; font-size: 13px; position: sticky; top: 0; z-index: 10; }
        .toolbar-actions { display: flex; align-items: center; gap: 8px; }
        .toolbar select { background: #ecfdf5; color: #064e3b; border: 1px solid #a7f3d0; padding: 6px 10px; border-radius: 8px; font-weight: 700; font-size: 12px; cursor: pointer; }
        .toolbar button { background: #fff; color: #064e3b; border: none; padding: 7px 14px; border-radius: 8px; font-weight: 800; cursor: pointer; }
        .wrap { max-width: ${paper.wrapW}; margin: 12px auto; background: #fff; padding: 9mm; box-shadow: 0 4px 20px rgba(15,23,42,.12); }
        .kop { text-align: center; border-bottom: 3px double #000; padding-bottom: 6px; margin-bottom: 8px; }
        .meta-tbl { width: 100%; border-collapse: collapse; font-size: 10pt; margin-bottom: 8px; }
        .meta-tbl td { padding: 2px 4px; vertical-align: top; }
        .petunjuk { font-size: 9.5pt; background: #f8fafc; border: 1px solid #94a3b8; padding: 6px 8px; border-radius: 4px; margin-bottom: 12px; line-height: 1.45; }
        .soal-sheet { border: 1.5px dashed #64748b; padding: 8px 10px; margin-bottom: 12px; page-break-inside: avoid; }
        .sheet-hdr { font-family: Arial, sans-serif; font-size: 9pt; display: flex; justify-content: space-between; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px; color: #334155; }
        .soal-grid.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; }
        .soal-item { break-inside: avoid; margin-bottom: 8px; border-bottom: 1px dotted #e2e8f0; padding-bottom: 6px; }
        .soal-code-bar { font-family: Arial, sans-serif; display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px; }
        .kode-pill { font-weight: 900; font-size: 9.5pt; background: #0f172a; color: #fff; padding: 1px 6px; border-radius: 3px; letter-spacing: 0.3px; }
        .type-pill { font-size: 7.5pt; font-weight: 800; padding: 1px 5px; border-radius: 3px; border: 1px solid #94a3b8; }
        .type-pill.pgk { background: #f3e8ff; color: #6b21a8; border-color: #c084fc; }
        .type-pill.isian { background: #fef3c7; color: #92400e; border-color: #fbbf24; }
        .soal-text { font-size: 10.5pt; line-height: 1.4; margin-bottom: 4px; text-align: justify; }
        .opts { font-size: 10pt; padding-left: 4px; line-height: 1.36; }
        .opt-row { display: flex; gap: 5px; align-items: flex-start; margin-bottom: 1px; }
        .opt-key { font-weight: 700; min-width: 18px; }
        .isian-hint { font-size: 9pt; color: #475569; margin-top: 3px; }
        @media print { body { background: #fff; } .toolbar { display: none; } .wrap { margin: 0; padding: 0; max-width: none; box-shadow: none; } }
      </style></head><body>
      <div class="toolbar">
        <div><strong>Lembar Soal Acak (Tanpa Nomor Urut) — ${esc(exam.title)}</strong> • ${chunks.length} Kartu • Kertas: <span id="lblPaper">${esc(paper.label)}</span></div>
        <div class="toolbar-actions">
          <select id="selPaperQuick" onchange="(function(v){var m={A4:['210mm 297mm','192mm','A4 (210 × 297 mm)'],F4:['215mm 330mm','197mm','F4 / Folio (215 × 330 mm)'],Legal:['216mm 356mm','198mm','Legal (216 × 356 mm)'],Letter:['216mm 279mm','198mm','Letter (216 × 279 mm)']};var c=m[v]||m.A4;document.getElementById('dynPageStyle').textContent='@page { size: '+c[0]+'; margin: 9mm; }';document.querySelector('.wrap').style.maxWidth=c[1];document.getElementById('lblPaper').textContent=c[2];})(this.value)">
            <option value="A4" ${paperKey === 'A4' ? 'selected' : ''}>Kertas A4</option>
            <option value="F4" ${paperKey === 'F4' ? 'selected' : ''}>Kertas F4 / Folio</option>
            <option value="Legal" ${paperKey === 'Legal' ? 'selected' : ''}>Kertas Legal</option>
            <option value="Letter" ${paperKey === 'Letter' ? 'selected' : ''}>Kertas Letter</option>
          </select>
          <button onclick="window.print()">🖨 Cetak / Simpan PDF</button>
        </div>
      </div>
      <div class="wrap">${guideHtml}${cardsHtml}</div>
      </body></html>`);
    w.document.close();
    window.ReportArchive?.attachPrint(w, 'omr');
  }

  /* ===================== 6. MESIN PENILAIAN OMR & PENALTI DUPLIKAT ===================== */
  function matchIsianAnswer(studentText, acceptAnswers) {
    const clean = (s) => norm(s).toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ');
    const st = clean(studentText);
    if (!st) return false;
    return (acceptAnswers || []).some((acc) => {
      const a = clean(acc);
      return a && (st === a || (a.length >= 5 && st.includes(a)));
    });
  }

  /* ===================== KONVERSI MATRIKS INTERAKTIF 5x5 <-> KODE & JAWABAN ===================== */
  function makeEmptySlotMatrix() {
    const m = {};
    ROWS.forEach((r) => {
      m[r] = { P: false, Q: false, R: false, S: false, T: false };
    });
    return m;
  }

  function codeAnswersToMatrix(code, answers, existingMatrix) {
    if (existingMatrix && existingMatrix.A && typeof existingMatrix.A.P === 'boolean') {
      const clone = makeEmptySlotMatrix();
      ROWS.forEach((r) => {
        ALL_COLS.forEach((c) => {
          clone[r][c] = Boolean(existingMatrix[r] && existingMatrix[r][c]);
        });
      });
      return clone;
    }
    const m = makeEmptySlotMatrix();
    String(code || '')
      .toUpperCase()
      .split(/[-,\s]+/)
      .filter(Boolean)
      .forEach((tok) => {
        const r = tok[0];
        const c = tok[1];
        if (m[r] && CODE_COLS.includes(c)) m[r][c] = true;
      });
    (answers || []).forEach((r) => {
      if (m[r]) m[r].T = true;
    });
    return m;
  }

  function matrixToCodeAnswers(matrix) {
    const codePairs = [];
    const answers = [];
    ROWS.forEach((r) => {
      const rowObj = (matrix && matrix[r]) || {};
      CODE_COLS.forEach((c) => {
        if (rowObj[c]) codePairs.push([r, c]);
      });
      if (rowObj.T) answers.push(r);
    });
    const status = codePairs.length === 0 && answers.length === 0 ? 'blank' : 'filled';
    return {
      status,
      codePairs,
      code: codePairs.map(([r, c]) => `${r}${c}`).join('-'),
      answers
    };
  }

  function scoreOmrSubmission(exam, decodedBlocks, isianReviewList, overrideRules) {
    const baseCfg = (exam && exam.config) || {};
    const cfg = overrideRules ? { ...baseCfg, ...overrideRules } : baseCfg;
    const codeMap = (exam && exam.codeMap) || {};
    const allQs = (exam && exam.questions) || [];
    const pgkMode = cfg.pgkScoring || 'partial_strict'; // 'full_only' | 'partial_strict' | 'partial_lenient'
    const dupRule = cfg.duplicateRule || 'one_wrong'; // 'one_wrong' | 'both_wrong' | 'penalize_50'
    const weightMode = cfg.weightMode || 'from_bank'; // 'from_bank' | 'by_type' | 'equal'
    const customPgW = Math.max(0.1, Number(cfg.customPgWeight || 2.5));
    const customPgkW = Math.max(0.1, Number(cfg.customPgkWeight || 5));
    const customIsianW = Math.max(0.1, Number(cfg.customIsianWeight || 5));
    const quotaPenaltyMode = cfg.quotaPenaltyMode || 'cap_slots'; // 'cap_slots' | 'strict_deduct'
    const bonusPoints = Number(cfg.bonusPoints || 0);

    const resolveWeight = (qType, rawW) => {
      if (weightMode === 'equal') return 1;
      if (weightMode === 'by_type') {
        return qType === 'isian' ? customIsianW : qType === 'pgk' ? customPgkW : customPgW;
      }
      return Number(rawW || (qType === 'isian' ? 5 : qType === 'pgk' ? 4 : 2));
    };

    const seenSlotsByCode = {};
    const details = (decodedBlocks || []).map((b) => {
      if (b.status === 'blank') {
        return { slotNo: b.slotNo, code: '', answers: [], status: 'kosong', qType: '', points: 0, maxPoints: 0, note: 'Slot kosong' };
      }
      const mapped = codeMap[b.code];
      if (!mapped) {
        return { slotNo: b.slotNo, code: b.code, answers: b.answers || [], status: 'kode_tidak_valid', qType: '', points: 0, maxPoints: 0, note: 'Kode tidak terdaftar pada paket soal' };
      }
      const ans = Array.from(new Set(b.answers || []));
      const key = Array.isArray(mapped.answer) ? mapped.answer : [];
      const w = resolveWeight(mapped.qType, mapped.weight);
      let ratio = 0;
      let status = 'salah';
      let note = '';

      if (mapped.qType === 'pg') {
        if (ans.length === 1 && ans[0] === key[0]) {
          ratio = 1;
          status = 'benar';
        } else if (ans.length > 1) {
          ratio = 0;
          status = 'salah';
          note = 'PG terarsir lebih dari 1 opsi di kolom T';
        } else if (ans.length === 0) {
          ratio = 0;
          status = 'salah';
          note = 'Kolom T (jawaban) belum diarsir';
        }
      } else {
        // PGK
        const good = ans.filter((x) => key.includes(x)).length;
        const bad = ans.length - good;
        if (good === key.length && bad === 0) {
          ratio = 1;
          status = 'benar';
        } else if (pgkMode === 'full_only') {
          ratio = 0;
          status = 'salah';
        } else if (pgkMode === 'partial_lenient') {
          ratio = bad === 0 ? clamp(good / (key.length || 1), 0, 1) : clamp((good - bad * 0.5) / (key.length || 1), 0, 1);
          status = ratio > 0 ? 'parsial' : 'salah';
        } else {
          ratio = clamp((good - bad) / (key.length || 1), 0, 1);
          status = ratio > 0 ? 'parsial' : 'salah';
        }
      }

      const item = {
        slotNo: b.slotNo,
        questionId: mapped.questionId,
        code: mapped.code,
        codeDisplay: mapped.codeDisplay,
        qType: mapped.qType,
        answers: ans,
        key,
        ratio,
        points: Math.round(ratio * w * 100) / 100,
        maxPoints: w,
        status,
        note
      };
      (seenSlotsByCode[mapped.code] = seenSlotsByCode[mapped.code] || []).push(item);
      return item;
    });

    // 1. Terapkan aturan penalti KODE SOAL DUPLIKAT
    const duplicates = [];
    Object.keys(seenSlotsByCode).forEach((code) => {
      const list = seenSlotsByCode[code];
      if (list.length <= 1) return;
      duplicates.push({
        code,
        codeDisplay: list[0].codeDisplay || code,
        slots: list.map((x) => x.slotNo),
        rule: dupRule
      });
      if (dupRule === 'both_wrong') {
        list.forEach((it) => {
          it.points = 0;
          it.status = 'duplikat';
          it.note = 'Duplikat kode soal — semua dianggap salah';
        });
      } else if (dupRule === 'penalize_50') {
        list.forEach((it, idx) => {
          if (idx === 0) {
            it.points = Math.round(it.points * 0.5 * 100) / 100;
            it.note = 'Duplikat kode soal — penalti 50%';
          } else {
            it.points = 0;
            it.status = 'duplikat';
            it.note = 'Slot duplikat diabaikan';
          }
        });
      } else {
        list.forEach((it, idx) => {
          if (idx > 0) {
            it.points = 0;
            it.status = 'duplikat';
            it.note = 'Duplikat kode soal — salah satunya dianggap salah';
          }
        });
      }
    });

    // 2. Terapkan ATURAN KUOTA MINIMAL TIPE SOAL (PG / PGK / Isian Singkat)
    // Contoh: LJK 20 slot dengan minimal wajib 5 PGK -> maksimal PG yang boleh dihitung = 15 soal.
    // Jika siswa mengerjakan 20 soal PG seluruhnya (0 PGK), maka 5 soal PG terakhir dianggap salah (0 poin).
    const bankPgCnt = allQs.filter((q) => q.qType === 'pg').length;
    const bankPgkCnt = allQs.filter((q) => q.qType === 'pgk').length;
    const bankIsianCnt = allQs.filter((q) => q.qType === 'isian').length;

    const defaultTotalObj = Number(cfg.pgPgkSlots || (Number(cfg.targetPgCount ?? bankPgCnt) + Number(cfg.targetPgkCount ?? bankPgkCnt)) || 20);
    const totalObjTarget = Math.max(1, Number(cfg.totalObjTarget || defaultTotalObj));
    const minPg = clamp(Number(cfg.minPg ?? 0), 0, totalObjTarget);
    const minPgk = clamp(Number(cfg.minPgk ?? 0), 0, Math.max(0, totalObjTarget - minPg));
    const targetIsian = Math.max(0, Number(cfg.isianSlots ?? bankIsianCnt));
    const minIsian = clamp(Number(cfg.minIsian ?? 0), 0, Math.max(targetIsian, bankIsianCnt));

    const maxAllowedPg = Math.max(0, totalObjTarget - minPgk);
    const maxAllowedPgk = Math.max(0, totalObjTarget - minPg);

    const validPgItems = details.filter((d) => d.qType === 'pg' && d.status !== 'duplikat');
    const validPgkItems = details.filter((d) => d.qType === 'pgk' && d.status !== 'duplikat');
    const quotaWarnings = [];

    let invalidatedPgForPgk = 0;
    if (validPgItems.length > maxAllowedPg) {
      const excess = validPgItems.length - maxAllowedPg;
      validPgItems.slice(maxAllowedPg).forEach((it) => {
        it.points = 0;
        it.ratio = 0;
        it.status = 'penalti_kuota';
        it.note = minPgk > 0
          ? `Dianggap salah: wajib minimal ${minPgk} soal PGK (siswa mengerjakan ${validPgkItems.length} PGK)`
          : `Dianggap salah: melebihi batas kuota soal PG (${maxAllowedPg} soal)`;
      });
      invalidatedPgForPgk = excess;
      quotaWarnings.push(
        minPgk > 0
          ? `Kuota minimal PGK (${minPgk} soal) tidak terpenuhi (dikerjakan ${validPgkItems.length}) — ${excess} soal PG dianggap salah.`
          : `Melebihi kuota soal PG — ${excess} soal PG dianggap salah.`
      );
    }

    let invalidatedPgkForPg = 0;
    if (validPgkItems.length > maxAllowedPgk) {
      const excess = validPgkItems.length - maxAllowedPgk;
      validPgkItems.slice(maxAllowedPgk).forEach((it) => {
        it.points = 0;
        it.ratio = 0;
        it.status = 'penalti_kuota';
        it.note = minPg > 0
          ? `Dianggap salah: wajib minimal ${minPg} soal PG (siswa mengerjakan ${validPgItems.length} PG)`
          : `Dianggap salah: melebihi batas kuota soal PGK (${maxAllowedPgk} soal)`;
      });
      invalidatedPgkForPg = excess;
      quotaWarnings.push(
        minPg > 0
          ? `Kuota minimal PG (${minPg} soal) tidak terpenuhi (dikerjakan ${validPgItems.length}) — ${excess} soal PGK dianggap salah.`
          : `Melebihi kuota soal PGK — ${excess} soal PGK dianggap salah.`
      );
    }

    // Cek apabila total soal objektif aktif yang tersisa masih melebihi totalObjTarget
    const activeObjLeft = details.filter((d) => (d.qType === 'pg' || d.qType === 'pgk') && d.status !== 'duplikat' && d.status !== 'penalti_kuota');
    if (activeObjLeft.length > totalObjTarget) {
      activeObjLeft.slice(totalObjTarget).forEach((it) => {
        it.points = 0;
        it.ratio = 0;
        it.status = 'penalti_kuota';
        it.note = `Melebihi batas maksimal ${totalObjTarget} slot objektif yang dinilai`;
      });
      quotaWarnings.push(`Melebihi batas ${totalObjTarget} soal objektif — kelebihan slot tidak dihitung.`);
    }

    // Mode Penalti Ketat Langsung ('strict_deduct'): meskipun slot belum penuh, setiap kurang K soal tipe wajib tetap menggugurkan K soal benar tipe lain
    if (quotaPenaltyMode === 'strict_deduct') {
      const deficitPgk = Math.max(0, minPgk - validPgkItems.length) - invalidatedPgForPgk;
      if (deficitPgk > 0) {
        const candPg = details.filter((d) => d.qType === 'pg' && d.points > 0 && d.status !== 'penalti_kuota').slice(-deficitPgk);
        candPg.forEach((it) => {
          it.points = 0;
          it.ratio = 0;
          it.status = 'penalti_kuota';
          it.note = `Penalti ketat: kurang ${minPgk - validPgkItems.length} soal PGK wajib`;
        });
        if (candPg.length) {
          quotaWarnings.push(`Penalti ketat: kurang ${minPgk - validPgkItems.length} soal PGK wajib → ${candPg.length} soal PG benar digugurkan.`);
        }
      }
      const deficitPg = Math.max(0, minPg - validPgItems.length) - invalidatedPgkForPg;
      if (deficitPg > 0) {
        const candPgk = details.filter((d) => d.qType === 'pgk' && d.points > 0 && d.status !== 'penalti_kuota').slice(-deficitPg);
        candPgk.forEach((it) => {
          it.points = 0;
          it.ratio = 0;
          it.status = 'penalti_kuota';
          it.note = `Penalti ketat: kurang ${minPg - validPgItems.length} soal PG wajib`;
        });
        if (candPgk.length) {
          quotaWarnings.push(`Penalti ketat: kurang ${minPg - validPgItems.length} soal PG wajib → ${candPgk.length} soal PGK benar digugurkan.`);
        }
      }
    }

    // 3. Evaluasi Isian Singkat dengan bobot efektif
    const rawIsianList = Array.isArray(isianReviewList) ? isianReviewList : [];
    const isianList = rawIsianList.map((it) => {
      const iq = allQs.find((q) => q.id === it.questionId || q.code === it.code);
      const effMax = resolveWeight('isian', iq ? iq.weight : it.maxPoints);
      const ratio = clamp(Number(it.ratio || 0), 0, 1);
      return {
        ...it,
        ratio,
        maxPoints: effMax,
        points: Math.round(effMax * ratio * 100) / 100
      };
    });
    const workedIsianCnt = isianList.filter((it) => it.ratio > 0 || it.attempted).length;
    if (minIsian > 0 && workedIsianCnt < minIsian) {
      const shortIs = minIsian - workedIsianCnt;
      quotaWarnings.push(`Kuota minimal Isian Singkat (${minIsian} soal) baru terpenuhi ${workedIsianCnt} soal (kurang ${shortIs} soal).`);
      if (quotaPenaltyMode === 'strict_deduct') {
        const candObj = details.filter((d) => d.points > 0 && d.status !== 'penalti_kuota').slice(-shortIs);
        candObj.forEach((it) => {
          it.points = 0;
          it.ratio = 0;
          it.status = 'penalti_kuota';
          it.note = `Penalti ketat: kurang ${shortIs} soal Isian Singkat wajib`;
        });
      }
    }

    // 4. Hitung skor per kategori & penyebut total (0-100) secara presisi
    const pgEarned = details.filter((d) => d.qType === 'pg').reduce((s, d) => s + d.points, 0);
    const pgkEarned = details.filter((d) => d.qType === 'pgk').reduce((s, d) => s + d.points, 0);
    const isianEarned = isianList.reduce((s, it) => s + Number(it.points || 0), 0);

    const avgW = (type, def) => {
      if (weightMode === 'equal') return 1;
      if (weightMode === 'by_type') return resolveWeight(type, def);
      const sub = allQs.filter((q) => q.qType === type);
      return sub.length ? sub.reduce((a, q) => a + resolveWeight(type, q.weight), 0) / sub.length : resolveWeight(type, def);
    };
    const unitPgW = avgW('pg', 2);
    const unitPgkW = avgW('pgk', 4);
    const unitIsianW = avgW('isian', 5);

    const creditedPgItems = details.filter((d) => d.qType === 'pg' && d.status !== 'duplikat' && d.status !== 'penalti_kuota');
    const creditedPgkItems = details.filter((d) => d.qType === 'pgk' && d.status !== 'duplikat' && d.status !== 'penalti_kuota');

    const reqPgCnt = Math.max(minPg, creditedPgItems.length);
    const reqPgkCnt = Math.max(minPgk, creditedPgkItems.length);
    let remObjCnt = Math.max(0, totalObjTarget - (reqPgCnt + reqPgkCnt));

    // Alokasikan sisa slot kosong (bila siswa mengosongkan LJK) sesuai proporsi targetPgCount & targetPgkCount
    const cfgTargetPgk = Math.max(minPgk, Number(cfg.targetPgkCount ?? Math.min(bankPgkCnt, Math.round(totalObjTarget * 0.25))));
    const addPgkBlank = Math.min(remObjCnt, Math.max(0, cfgTargetPgk - reqPgkCnt));
    const addPgBlank = Math.max(0, remObjCnt - addPgkBlank);

    const pgItemsMaxSum = creditedPgItems.reduce((s, d) => s + d.maxPoints, 0) + Math.max(0, reqPgCnt - creditedPgItems.length + addPgBlank) * unitPgW;
    const pgkItemsMaxSum = creditedPgkItems.reduce((s, d) => s + d.maxPoints, 0) + Math.max(0, reqPgkCnt - creditedPgkItems.length + addPgkBlank) * unitPgkW;
    const effIsianTarget = Math.max(targetIsian, minIsian, isianList.length);
    const isianItemsMaxSum = isianList.reduce((s, it) => s + Number(it.maxPoints || unitIsianW), 0) + Math.max(0, effIsianTarget - isianList.length) * unitIsianW;

    const maxPg = Math.max(pgItemsMaxSum, pgEarned);
    const maxPgk = Math.max(pgkItemsMaxSum, pgkEarned);
    const maxIsian = Math.max(isianItemsMaxSum, isianEarned);
    const maxTotal = maxPg + maxPgk + maxIsian;

    const rawTotal = maxTotal > 0 ? ((pgEarned + pgkEarned + isianEarned) / maxTotal) * 100 : 0;
    const totalScore = clamp(Math.round(rawTotal + bonusPoints), 0, 98);
    const pgScore = maxPg > 0 ? clamp(Math.round((pgEarned / maxPg) * 100), 0, 98) : 0;
    const pgkScore = maxPgk > 0 ? clamp(Math.round((pgkEarned / maxPgk) * 100), 0, 98) : 0;
    const isianScore = maxIsian > 0 ? clamp(Math.round((isianEarned / maxIsian) * 100), 0, 98) : 0;

    return {
      totalScore,
      pgScore,
      pgkScore,
      isianScore,
      pgEarned: Math.round(pgEarned * 100) / 100,
      pgkEarned: Math.round(pgkEarned * 100) / 100,
      isianEarned: Math.round(isianEarned * 100) / 100,
      maxTotal: Math.round(maxTotal * 100) / 100,
      workedCounts: {
        pg: validPgItems.length,
        pgk: validPgkItems.length,
        isian: workedIsianCnt,
        creditedPg: creditedPgItems.length,
        creditedPgk: creditedPgkItems.length
      },
      quotas: { totalObjTarget, minPg, minPgk, minIsian, maxAllowedPg, maxAllowedPgk },
      quotaWarnings,
      duplicates,
      details,
      isianReview: isianList
    };
  }

  window.OmrEngine = {
    ROWS,
    CODE_COLS,
    ALL_COLS,
    SVG_W,
    SVG_H,
    FID,
    defaultClassConfig,
    formatClassLabel,
    extractClassOmrSpec,
    parseClassToGradeBranch,
    listEffectiveClasses,
    assignUniqueCodes,
    parseQuestionFile,
    buildSampleCsvTemplate,
    downloadSampleExcelTemplate,
    computeLjkLayout,
    buildQrPayload,
    renderLjkSvg,
    openPrintLjkWindow,
    openPrintQuestionsWindow,
    matchIsianAnswer,
    makeEmptySlotMatrix,
    codeAnswersToMatrix,
    matrixToCodeAnswers,
    scoreOmrSubmission
  };
})();
