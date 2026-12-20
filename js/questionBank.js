/**
 * MASTER BANK SOAL TERPADU v1.0 — MAN 1 MUSI BANYUASIN
 * - Tabel bergaya Excel dengan filter lengkap (Mapel, Kelas, Fase, Semester, Bab/Modul, Tipe, Kognitif, Kesukaran, Kanal).
 * - Seluruh soal LMS (Pretest hingga Tes Akhir Modul) otomatis mengalir ke sini.
 * - Kolom ceklis kanal publikasi di ujung kanan: PRE | TAM | OMR | UM | ASAS | UAS | DRAFT.
 * - Anti-Bocor: Soal berstatus DRAFT atau khusus OMR/UM/ASAS/UAS tidak pernah tampil ke siswa.
 * - Mendukung Tambah/Edit Lengkap (PG, PGK, Isian Singkat), Import/Export Template Excel 3-Tab (.xlsx),
 *   dan kirim langsung soal terpilih ke Generator Soal/Kisi-Kisi (Word/PDF) maupun Ulangan Harian OMR.
 */
(function () {
  const CHANNEL_DEFS = [
    { key: 'pretest', short: 'PRE', label: 'Pretest Modul', title: 'Tampilkan di Pre-Test siswa', cls: 'bg-sky-50 text-sky-900 border-sky-200' },
    { key: 'tam', short: 'TAM', label: 'Tes Akhir Modul', title: 'Tampilkan di Tes Akhir Modul & Latihan siswa', cls: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
    { key: 'omr', short: 'OMR', label: 'Ulangan Harian OMR', title: 'Khusus Ulangan Harian OMR (tersembunyi dari siswa)', cls: 'bg-indigo-50 text-indigo-900 border-indigo-200' },
    { key: 'um', short: 'UM', label: 'Ujian Madrasah', title: 'Khusus Ujian Madrasah (tersembunyi dari siswa)', cls: 'bg-purple-50 text-purple-900 border-purple-200' },
    { key: 'asas', short: 'ASAS', label: 'ASAS', title: 'Khusus Asesmen Sumatif Akhir Semester (tersembunyi dari siswa)', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
    { key: 'uas', short: 'UAS', label: 'UAS', title: 'Khusus Ujian Akhir Semester (tersembunyi dari siswa)', cls: 'bg-rose-50 text-rose-900 border-rose-200' }
  ];

  const qbState = {
    loaded: false,
    loading: false,
    questions: [],
    selectedIds: new Set(),
    expandedId: '',
    filters: {
      search: '',
      subject: 'all',
      grade: 'all',
      fase: 'all',
      semester: 'all',
      moduleId: 'all',
      qType: 'all',
      kognitif: 'all',
      kesukaran: 'all',
      channel: 'all'
    },
    bulkAction: 'omr',
    page: 1,
    pageSize: 50
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }
  function info(key, variant) { return window.LmsInfoTip ? window.LmsInfoTip.btn(key, variant) : ''; }

  function defaultChannelsFromTestType(tt) {
    if (tt === 'pretest') return { pretest: true, tam: false, omr: false, um: false, asas: false, uas: false };
    return { pretest: false, tam: true, omr: false, um: false, asas: false, uas: false };
  }

  function normalizeCh(q) {
    const raw = (q && q.channels && typeof q.channels === 'object') ? q.channels : defaultChannelsFromTestType(q && q.testType);
    const ch = {
      pretest: Boolean(raw.pretest),
      tam: Boolean(raw.tam),
      omr: Boolean(raw.omr),
      um: Boolean(raw.um),
      asas: Boolean(raw.asas),
      uas: Boolean(raw.uas)
    };
    const anyOn = ch.pretest || ch.tam || ch.omr || ch.um || ch.asas || ch.uas;
    const isDraft = Boolean(q && q.isDraft) || !anyOn;
    return { channels: ch, isDraft };
  }

  function channelsToCsv(q) {
    const infoCh = normalizeCh(q);
    if (infoCh.isDraft) return 'DRAFT';
    const tags = [];
    if (infoCh.channels.pretest) tags.push('PRE');
    if (infoCh.channels.tam) tags.push('TAM');
    if (infoCh.channels.omr) tags.push('OMR');
    if (infoCh.channels.um) tags.push('UM');
    if (infoCh.channels.asas) tags.push('ASAS');
    if (infoCh.channels.uas) tags.push('UAS');
    return tags.length ? tags.join(',') : 'DRAFT';
  }

  function parseChannelsCsv(str, fallbackChannels, fallbackDraft) {
    const txt = norm(str).toUpperCase();
    if (!txt) {
      return fallbackChannels ? normalizeCh({ channels: fallbackChannels, isDraft: fallbackDraft }) : {
        channels: { pretest: false, tam: false, omr: false, um: false, asas: false, uas: false },
        isDraft: true
      };
    }
    const tokens = txt.split(/[,;\s|/]+/).filter(Boolean);
    if (tokens.includes('DRAFT') || tokens.includes('DRAF')) {
      return {
        channels: { pretest: false, tam: false, omr: false, um: false, asas: false, uas: false },
        isDraft: true
      };
    }
    const ch = {
      pretest: tokens.some((t) => ['PRE', 'PRETEST', 'PRE-TEST'].includes(t)),
      tam: tokens.some((t) => ['TAM', 'FINAL', 'MODUL', 'AKHIR'].includes(t)),
      omr: tokens.some((t) => ['OMR', 'UH', 'ULANGAN'].includes(t)),
      um: tokens.some((t) => ['UM', 'UJIANMADRASAH', 'MADRASAH'].includes(t)),
      asas: tokens.some((t) => ['ASAS', 'PTS', 'PAS', 'STS'].includes(t)),
      uas: tokens.some((t) => ['UAS', 'PAT', 'SAT'].includes(t))
    };
    const anyOn = ch.pretest || ch.tam || ch.omr || ch.um || ch.asas || ch.uas;
    return { channels: ch, isDraft: !anyOn };
  }

  function normalizeGradeInput(val) {
    const u = norm(val).toUpperCase();
    if (u === '10' || u === 'X' || u.startsWith('X.') || u.startsWith('10')) return '10';
    if (u === '11' || u === 'XI' || u.startsWith('XI.') || u.startsWith('11')) return '11';
    if (u === '12' || u === 'XII' || u.startsWith('XII.') || u.startsWith('12')) return '12';
    return u;
  }

  function gradeDisplay(g) {
    if (g === '10') return 'X';
    if (g === '11') return 'XI';
    if (g === '12') return 'XII';
    return g || '-';
  }

  async function ensureLoaded(host, force) {
    if (qbState.loaded && !force) return;
    if (qbState.loading) return;
    qbState.loading = true;
    try {
      const res = await window.LmsApi.callApi('t_bankList', {});
      if (res && res.ok) {
        qbState.questions = (res.questions || []).map((q) => {
          const chInfo = normalizeCh(q);
          return { ...q, channels: chInfo.channels, isDraft: chInfo.isDraft };
        });
        qbState.loaded = true;
        // Bersihkan selectedIds yang sudah tidak ada
        const idSet = new Set(qbState.questions.map((q) => q.id));
        qbState.selectedIds = new Set(Array.from(qbState.selectedIds).filter((id) => idSet.has(id)));
      } else if (host && host.showToast) {
        host.showToast((res && res.error) || 'Gagal memuat daftar Bank Soal.', 'error');
      }
    } finally {
      qbState.loading = false;
    }
  }

  function getFilteredQuestions() {
    const f = qbState.filters;
    const qLow = norm(f.search).toLowerCase();
    return qbState.questions.filter((q) => {
      if (f.subject !== 'all' && norm(q.subject).toLowerCase() !== norm(f.subject).toLowerCase()) return false;
      if (f.grade !== 'all' && String(q.gradeLevel || '') !== String(f.grade)) return false;
      if (f.fase !== 'all' && norm(q.fase).toLowerCase() !== norm(f.fase).toLowerCase()) return false;
      if (f.semester !== 'all' && norm(q.semester).toLowerCase() !== norm(f.semester).toLowerCase()) return false;
      if (f.moduleId !== 'all' && q.moduleId !== f.moduleId) return false;
      if (f.qType !== 'all' && q.qType !== f.qType) return false;
      if (f.kognitif !== 'all' && norm(q.kognitif).toUpperCase() !== norm(f.kognitif).toUpperCase()) return false;
      if (f.kesukaran !== 'all' && norm(q.kesukaran).toLowerCase() !== norm(f.kesukaran).toLowerCase()) return false;
      if (f.channel !== 'all') {
        const ch = normalizeCh(q);
        if (f.channel === 'draft') {
          if (!ch.isDraft) return false;
        } else if (f.channel === 'student_visible') {
          if (ch.isDraft || (!ch.channels.pretest && !ch.channels.tam)) return false;
        } else if (f.channel === 'exam_protected') {
          if (ch.isDraft || ch.channels.pretest || ch.channels.tam) return false;
          if (!ch.channels.omr && !ch.channels.um && !ch.channels.asas && !ch.channels.uas) return false;
        } else {
          if (ch.isDraft || !ch.channels[f.channel]) return false;
        }
      }
      if (qLow) {
        const hay = `${q.id} ${q.text} ${q.topic} ${q.materi} ${q.bab} ${q.atp} ${q.indikator} ${q.subject} ${q.sumber} ${(q.answer || []).join(' ')}`.toLowerCase();
        if (!hay.includes(qLow)) return false;
      }
      return true;
    });
  }

  function getSelectedQuestions() {
    if (!qbState.selectedIds.size) return [];
    return qbState.questions.filter((q) => qbState.selectedIds.has(q.id));
  }

  function buildMetaHint(list) {
    const qs = list || [];
    if (!qs.length) return {};
    const countTop = (fn) => {
      const m = {};
      qs.forEach((q) => {
        const v = norm(fn(q));
        if (v) m[v] = (m[v] || 0) + 1;
      });
      return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    };
    const subject = countTop((q) => q.subject) || 'Akidah Akhlak';
    const grade = countTop((q) => q.gradeLevel);
    const semester = countTop((q) => q.semester) || 'Ganjil';
    const chCount = { uas: 0, um: 0, asas: 0, omr: 0, tam: 0, pretest: 0 };
    qs.forEach((q) => {
      const ch = normalizeCh(q);
      if (ch.isDraft) return;
      Object.keys(chCount).forEach((k) => { if (ch.channels[k]) chCount[k]++; });
    });
    const topCh = Object.entries(chCount).sort((a, b) => b[1] - a[1])[0];
    let examType = 'ASESMEN SUMATIF AKHIR SEMESTER ' + semester.toUpperCase();
    if (topCh && topCh[1] > 0) {
      if (topCh[0] === 'uas') examType = 'UJIAN AKHIR SEMESTER ' + semester.toUpperCase();
      else if (topCh[0] === 'um') examType = 'UJIAN MADRASAH';
      else if (topCh[0] === 'asas') examType = 'ASESMEN SUMATIF AKHIR SEMESTER ' + semester.toUpperCase();
      else if (topCh[0] === 'omr') examType = 'ULANGAN HARIAN';
      else if (topCh[0] === 'tam') examType = 'TES AKHIR MODUL';
      else if (topCh[0] === 'pretest') examType = 'PRE-TEST DIAGNOSTIK';
    }
    return {
      subject,
      grade,
      semester,
      kelasSemester: grade ? `${gradeDisplay(grade)} / ${semester}` : semester,
      examType,
      channel: topCh && topCh[1] > 0 ? topCh[0] : ''
    };
  }

  /* ===================== EXCEL TEMPLATE, IMPORT & EXPORT (3-TAB) ===================== */
  function downloadBankExcelTemplate() {
    if (!window.XLSX) throw new Error('Library SheetJS (XLSX) belum termuat.');
    const wb = window.XLSX.utils.book_new();

    const pgRows = [
      [
        'Soal', 'Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D', 'Pilihan E', 'Kunci', 'Bobot',
        'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)',
        'Kelas', 'Fase', 'Mata Pelajaran', 'Semester', 'Bab / Modul', 'Kanal Publikasi (PRE,TAM,OMR,UM,ASAS,UAS,DRAFT)'
      ],
      [
        'Amir sering berkata kepada teman-temannya bahwa ia sudah selesai mengerjakan tugas kelompok, padahal ia belum menyentuhnya sama sekali. Perilaku Amir mencerminkan tanda perilaku munafik (nifaq amali), yaitu...',
        'Khianat terhadap kepercayaan',
        'Berbohong dalam perkataan',
        'Ingkar terhadap janji',
        'Berbuat curang saat bertikai',
        'Menyembunyikan kekafiran',
        'B', 2,
        'Disajikan narasi perilaku siswa, peserta didik mampu mengidentifikasi tanda perilaku nifaq amali dengan tepat.',
        'Buku Akidah Akhlak Kelas XII Erlangga',
        'Menghindari Akhlak Tercela (Nifaq)',
        'Sedang',
        'Peserta didik mampu menghindari akhlak tercela nifaq, keras hati, dan ghadab',
        'C4',
        'XII', 'Fase F', 'Akidah Akhlak', 'Ganjil', 'Bab 3: Menghindari Nifaq', 'OMR,UAS'
      ]
    ];

    const pgkRows = [
      [
        'Soal', 'Pernyataan 1', 'Pernyataan 2', 'Pernyataan 3', 'Pernyataan 4', 'Pernyataan 5', 'Kunci (Contoh: 1,4)', 'Bobot',
        'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)',
        'Kelas', 'Fase', 'Mata Pelajaran', 'Semester', 'Bab / Modul', 'Kanal Publikasi (PRE,TAM,OMR,UM,ASAS,UAS,DRAFT)'
      ],
      [
        'Dalam sebuah diskusi kelas, Vina berjanji akan menyelesaikan bagian presentasinya pada malam hari. Namun keesokan harinya ia marah-marah karena belum selesai. Perilaku Vina bertentangan dengan...',
        'Tanda kemunafikan berupa ingkar janji.',
        'Tanda kemunafikan berupa berbohong.',
        'Etika bergaul berupa menghindari perdebatan tidak penting.',
        'Etika bergaul berupa bertutur kata yang baik.',
        'Sikap amanah (dapat dipercaya) dalam menjalankan tugas.',
        '1,5', 4,
        'Disajikan kasus diskusi kelas, peserta didik mampu menganalisis perilaku yang bertentangan dengan amanah dan janji.',
        'Buku Akidah Akhlak Kelas XII Erlangga',
        'Nifaq dan Etika Bergaul',
        'Sukar',
        'Peserta didik mampu membiasakan adab bergaul dengan sebaya',
        'C4',
        'XII', 'Fase F', 'Akidah Akhlak', 'Ganjil', 'Bab 3: Menghindari Nifaq', 'DRAFT'
      ]
    ];

    const isianRows = [
      [
        'Soal', 'Kunci Jawaban', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)',
        'Kelas', 'Fase', 'Mata Pelajaran', 'Semester', 'Bab / Modul', 'Kanal Publikasi (PRE,TAM,OMR,UM,ASAS,UAS,DRAFT)'
      ],
      [
        'Nifaq secara bahasa (etimologi) diambil dari kata nafiqa yang berarti salah satu lubang tikus. Istilah lain dari sikap menyembunyikan kekafiran di balik keimanan adalah...',
        'Kekufuran', 5,
        "Peserta didik mampu menyebutkan istilah lain dari nifaq i'tiqadi secara tepat.",
        'Buku Akidah Akhlak Kelas XII Erlangga',
        'Menghindari Akhlak Tercela (Nifaq)',
        'Mudah',
        'Peserta didik mampu menghindari akhlak tercela nifaq',
        'C1',
        'XII', 'Fase F', 'Akidah Akhlak', 'Ganjil', 'Bab 3: Menghindari Nifaq', 'UM,UAS'
      ]
    ];

    const addSheet = (name, rows, widths) => {
      const ws = window.XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = widths.map((wch) => ({ wch }));
      window.XLSX.utils.book_append_sheet(wb, ws, name);
    };
    addSheet('Pilihan Ganda', pgRows, [48, 24, 24, 24, 24, 24, 10, 8, 36, 26, 24, 14, 34, 14, 9, 10, 18, 11, 24, 22]);
    addSheet('PG Kompleks', pgkRows, [48, 24, 24, 24, 24, 24, 14, 8, 36, 26, 24, 14, 34, 14, 9, 10, 18, 11, 24, 22]);
    addSheet('Isian Singkat', isianRows, [50, 22, 8, 36, 26, 24, 14, 34, 14, 9, 10, 18, 11, 24, 22]);
    window.XLSX.writeFile(wb, 'Template_Bank_Soal_Terpadu_MAN1Muba.xlsx');
  }

  function exportQuestionsToExcel(list, labelSuffix) {
    if (!window.XLSX) throw new Error('Library SheetJS (XLSX) belum termuat.');
    if (!list.length) throw new Error('Tidak ada soal untuk diekspor.');
    const wb = window.XLSX.utils.book_new();
    const pgHdr = [
      'Soal', 'Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D', 'Pilihan E', 'Kunci', 'Bobot',
      'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)',
      'Kelas', 'Fase', 'Mata Pelajaran', 'Semester', 'Bab / Modul', 'Kanal Publikasi (PRE,TAM,OMR,UM,ASAS,UAS,DRAFT)'
    ];
    const pgkHdr = [
      'Soal', 'Pernyataan 1', 'Pernyataan 2', 'Pernyataan 3', 'Pernyataan 4', 'Pernyataan 5', 'Kunci (Contoh: 1,4)', 'Bobot',
      'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)',
      'Kelas', 'Fase', 'Mata Pelajaran', 'Semester', 'Bab / Modul', 'Kanal Publikasi (PRE,TAM,OMR,UM,ASAS,UAS,DRAFT)'
    ];
    const isianHdr = [
      'Soal', 'Kunci Jawaban', 'Bobot', 'Indikator Soal', 'Sumber Soal', 'Materi', 'Tingkat Kesukaran', 'ATP', 'Tingkat Kognitif (C1-C6)',
      'Kelas', 'Fase', 'Mata Pelajaran', 'Semester', 'Bab / Modul', 'Kanal Publikasi (PRE,TAM,OMR,UM,ASAS,UAS,DRAFT)'
    ];
    const pgRows = [pgHdr], pgkRows = [pgkHdr], isianRows = [isianHdr];
    list.forEach((q) => {
      const chCsv = channelsToCsv(q);
      if (q.qType === 'isian') {
        isianRows.push([
          q.text, (q.answer || []).join('; '), q.weight || 5, q.indikator || '', q.sumber || '', q.materi || '',
          q.kesukaran || 'Sedang', q.atp || '', q.kognitif || 'C2',
          gradeDisplay(q.gradeLevel), q.fase || '', q.subject || '', q.semester || '', q.bab || q.moduleId || '', chCsv
        ]);
      } else {
        const opts = q.options || [];
        const optTexts = [0, 1, 2, 3, 4].map((i) => (opts[i] && opts[i].text) || '');
        const row = [
          q.text, ...optTexts, (q.answer || []).join(','), q.weight || (q.qType === 'pgk' ? 4 : 2),
          q.indikator || '', q.sumber || '', q.materi || '', q.kesukaran || 'Sedang', q.atp || '', q.kognitif || 'C3',
          gradeDisplay(q.gradeLevel), q.fase || '', q.subject || '', q.semester || '', q.bab || q.moduleId || '', chCsv
        ];
        if (q.qType === 'pgk') pgkRows.push(row);
        else pgRows.push(row);
      }
    });
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(pgRows), 'Pilihan Ganda');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(pgkRows), 'PG Kompleks');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(isianRows), 'Isian Singkat');
    window.XLSX.writeFile(wb, `Bank_Soal_MAN1Muba_${labelSuffix || 'Export'}.xlsx`);
  }

  async function parseImportExcelFile(file, defaults) {
    if (!window.XLSX) throw new Error('Library SheetJS (XLSX) belum termuat.');
    const buf = await file.arrayBuffer();
    const wb = window.XLSX.read(buf, { type: 'array' });
    const imported = [];
    const defChInfo = parseChannelsCsv(defaults.defaultChannelCsv || 'DRAFT');
    const defGrade = normalizeGradeInput(defaults.gradeLevel || '');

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
          const gVal = normalizeGradeInput(r[9]) || defGrade;
          const chInfo = norm(r[14]) ? parseChannelsCsv(r[14]) : defChInfo;
          imported.push({
            qType: 'isian',
            text,
            options: [],
            answer: norm(r[1]) ? [norm(r[1])] : [''],
            weight: Number(r[2] || 5),
            indikator: norm(r[3]),
            sumber: norm(r[4]) || defaults.sumber || '',
            materi: norm(r[5]),
            kesukaran: norm(r[6]) || 'Sedang',
            atp: norm(r[7]),
            kognitif: norm(r[8]) || 'C2',
            gradeLevel: gVal,
            fase: norm(r[10]) || (gVal === '10' ? 'Fase E' : (gVal ? 'Fase F' : '')),
            subject: norm(r[11]) || defaults.subject || '',
            semester: norm(r[12]) || defaults.semester || '',
            bab: norm(r[13]) || defaults.bab || '',
            moduleId: defaults.moduleId || '',
            channels: chInfo.channels,
            isDraft: chInfo.isDraft
          });
        } else {
          const opts = [r[1], r[2], r[3], r[4], r[5]]
            .map((v, idx) => ({ id: qType === 'pgk' ? String(idx + 1) : String.fromCharCode(65 + idx), text: norm(v) }))
            .filter((o) => o.text);
          const rawKey = norm(r[6]).toUpperCase();
          const ans = rawKey.split(/[,;\s|]+/).map((x) => x.trim()).filter(Boolean);
          const gVal = normalizeGradeInput(r[14]) || defGrade;
          const chInfo = norm(r[19]) ? parseChannelsCsv(r[19]) : defChInfo;
          imported.push({
            qType,
            text,
            options: opts,
            answer: ans,
            weight: Number(r[7] || (qType === 'pgk' ? 4 : 2)),
            indikator: norm(r[8]),
            sumber: norm(r[9]) || defaults.sumber || '',
            materi: norm(r[10]),
            kesukaran: norm(r[11]) || 'Sedang',
            atp: norm(r[12]),
            kognitif: norm(r[13]) || (qType === 'pgk' ? 'C4' : 'C3'),
            gradeLevel: gVal,
            fase: norm(r[15]) || (gVal === '10' ? 'Fase E' : (gVal ? 'Fase F' : '')),
            subject: norm(r[16]) || defaults.subject || '',
            semester: norm(r[17]) || defaults.semester || '',
            bab: norm(r[18]) || defaults.bab || '',
            moduleId: defaults.moduleId || '',
            channels: chInfo.channels,
            isDraft: chInfo.isDraft
          });
        }
      }
    });

    if (!imported.length) throw new Error('Tidak ada soal valid yang terbaca dari file Excel.');
    return imported;
  }

  /* ===================== MODAL IMPORT EXCEL DENGAN KANAL DEFAULT AMAN ===================== */
  function openImportExcelModal(host) {
    const subjects = Array.from(new Set((qbState.questions.map((q) => norm(q.subject)).concat((host.courses || []).map((c) => norm(c.subject)))).filter(Boolean))).sort();
    const modules = (host.modules || []).slice().sort((a, b) => String(a.courseId).localeCompare(String(b.courseId)) || Number(a.order || 0) - Number(b.order || 0));

    host.openModal(`
      <form id="formQbImport" class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-2 border-b pb-3">
          <div>
            <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold text-[10.5px]">📤 IMPORT EXCEL 3-TAB (.XLSX)</span>
            <h3 class="text-base sm:text-lg font-extrabold text-slate-900 mt-1">Impor Soal ke Bank Soal Terpadu</h3>
            <p class="text-[11px] text-slate-500 mt-0.5">Mendukung format Template Lama (14 kolom A–N) maupun Template Baru Lengkap (20 kolom A–T).</p>
          </div>
          <button type="button" id="btnClsQbImp" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
          🔒 <strong>Perlindungan Anti-Bocor:</strong> Jika kolom <em>Kanal Publikasi</em> di Excel kosong, soal otomatis masuk ke kanal default pilihan Anda di bawah ini (disarankan <strong>Draft / Terkunci</strong> atau <strong>Khusus OMR / UAS</strong> agar tidak bocor ke siswa).
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-slate-700 mb-1">Kanal Publikasi Default (jika kolom Excel kosong)</label>
            <select name="defaultChannelCsv" class="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-extrabold text-slate-900">
              <option value="DRAFT" selected>🔒 Draft (Terkunci — Tidak Tampil ke Siswa)</option>
              <option value="OMR">📝 Khusus Ulangan Harian OMR</option>
              <option value="UM">🏛️ Khusus Ujian Madrasah (UM)</option>
              <option value="ASAS">📅 Khusus ASAS</option>
              <option value="UAS">🎓 Khusus UAS</option>
              <option value="TAM">📚 Tes Akhir Modul (Tampil ke Siswa)</option>
              <option value="PRE">🔍 Pre-Test Modul (Tampil ke Siswa)</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Mata Pelajaran Default</label>
            <input type="text" name="subject" list="qbSubjDataList" value="${esc(subjects[0] || 'Akidah Akhlak')}" class="w-full px-3 py-2 rounded-xl border font-bold" />
            <datalist id="qbSubjDataList">${subjects.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Kelas Default</label>
            <select name="gradeLevel" class="w-full px-3 py-2 rounded-xl border font-bold">
              <option value="">-- Sesuai Excel / Kosong --</option>
              <option value="10">Kelas X (Fase E)</option>
              <option value="11">Kelas XI (Fase F)</option>
              <option value="12">Kelas XII (Fase F)</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Semester Default</label>
            <select name="semester" class="w-full px-3 py-2 rounded-xl border font-bold">
              <option value="">-- Sesuai Excel / Kosong --</option>
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-700 mb-1">Tautkan ke Bab / Modul LMS (Opsional)</label>
            <select name="moduleId" class="w-full px-3 py-2 rounded-xl border font-semibold">
              <option value="">-- Tanpa Modul (Soal Lintas Bab / Ujian Akhir) --</option>
              ${modules.map((m) => `<option value="${esc(m.id)}">${esc(m.courseId)} • ${esc(m.title)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="p-4 rounded-xl border-2 border-dashed border-emerald-300 bg-slate-50 text-center space-y-2">
          <input type="file" id="qbImportFileInp" name="file" accept=".xlsx,.xls" required class="text-xs font-bold mx-auto block" />
          <div id="qbImpPreviewTxt" class="text-[11px] text-slate-500">Pilih file .xlsx (tab: Pilihan Ganda, PG Kompleks, Isian Singkat).</div>
        </div>

        <div class="flex flex-wrap justify-between items-center gap-2 pt-2 border-t">
          <button type="button" id="btnQbImpDlTpl" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">⬇ Unduh Template Excel Baru</button>
          <div class="flex gap-2">
            <button type="button" id="btnCancelQbImp" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">Batal</button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm">✓ Impor ke Bank Soal</button>
          </div>
        </div>
      </form>
    `);

    document.getElementById('btnClsQbImp')?.addEventListener('click', host.closeModal);
    document.getElementById('btnCancelQbImp')?.addEventListener('click', host.closeModal);
    document.getElementById('btnQbImpDlTpl')?.addEventListener('click', () => {
      try { downloadBankExcelTemplate(); host.showToast('Template Excel Bank Soal Terpadu (3-Tab) diunduh!', 'success'); }
      catch (err) { host.showToast(err.message, 'error'); }
    });
    document.getElementById('formQbImport')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = document.getElementById('qbImportFileInp')?.files?.[0];
      if (!f) return host.showToast('Pilih file Excel terlebih dahulu.', 'warning');
      const fd = new FormData(e.target);
      const modId = norm(fd.get('moduleId'));
      const modObj = modId ? (host.modules || []).find((m) => m.id === modId) : null;
      const defaults = {
        defaultChannelCsv: norm(fd.get('defaultChannelCsv')) || 'DRAFT',
        subject: norm(fd.get('subject')),
        gradeLevel: norm(fd.get('gradeLevel')),
        semester: norm(fd.get('semester')),
        moduleId: modId,
        bab: modObj ? norm(modObj.title) : ''
      };
      try {
        host.setLoader(true, 'Membaca & Mengimpor Soal Excel...', `Memproses ${f.name} ke Master Bank Soal Terpadu.`);
        const parsed = await parseImportExcelFile(f, defaults);
        const res = await window.LmsApi.callApi('t_bankBulkImport', { questions: parsed });
        host.setLoader(false);
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengimpor soal.', 'error');
        qbState.questions = qbState.questions.concat((res.questions || []).map((q) => {
          const ci = normalizeCh(q);
          return { ...q, channels: ci.channels, isDraft: ci.isDraft };
        }));
        host.closeModal();
        qbState.page = 1;
        host.showToast(`Berhasil mengimpor ${res.count || parsed.length} soal ke Bank Soal Terpadu!`, 'success');
        host.render();
      } catch (err) {
        host.setLoader(false);
        host.showToast(err.message || 'Gagal membaca file Excel.', 'error');
      }
    });
  }

  /* ===================== MODAL TAMBAH / EDIT SOAL LENGKAP ===================== */
  function openEditQuestionModal(host, qInput) {
    const isEdit = Boolean(qInput && qInput.id);
    const q = qInput || {
      id: '',
      qType: 'pg',
      text: '',
      options: [{ id: 'A', text: '' }, { id: 'B', text: '' }, { id: 'C', text: '' }, { id: 'D', text: '' }, { id: 'E', text: '' }],
      answer: [],
      explanation: '',
      topic: '',
      materi: '',
      atp: '',
      indikator: '',
      sumber: 'Buku Erlangga & KMA 1503/2025',
      kesukaran: 'Sedang',
      kognitif: 'C3',
      weight: 2,
      gradeLevel: qbState.filters.grade !== 'all' ? qbState.filters.grade : '10',
      fase: qbState.filters.grade === '10' ? 'Fase E' : 'Fase F',
      subject: qbState.filters.subject !== 'all' ? qbState.filters.subject : 'Akidah Akhlak',
      semester: qbState.filters.semester !== 'all' ? qbState.filters.semester : 'Ganjil',
      moduleId: qbState.filters.moduleId !== 'all' ? qbState.filters.moduleId : '',
      bab: '',
      channels: { pretest: false, tam: false, omr: true, um: false, asas: false, uas: false },
      isDraft: false
    };
    const chInfo = normalizeCh(q);
    const modules = (host.modules || []).slice().sort((a, b) => String(a.courseId).localeCompare(String(b.courseId)) || Number(a.order || 0) - Number(b.order || 0));
    const opts = q.options || [];
    const ansSet = new Set((q.answer || []).map((a) => String(a).toUpperCase()));

    host.openModal(`
      <form id="formQbEdit" class="p-6 space-y-3.5 text-xs max-h-[92vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-2 border-b pb-2.5">
          <div>
            <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-extrabold text-[10.5px]">${isEdit ? '✏️ EDIT BUTIR SOAL' : '+ TAMBAH SOAL BARU'}</span>
            <h3 class="text-base font-extrabold text-slate-900 mt-1">${isEdit ? `Edit Soal ${esc(q.id)}` : 'Tambah Soal ke Master Bank Soal Terpadu'}</h3>
          </div>
          <button type="button" id="btnClsQbEdit" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Tipe Soal</label>
            <select name="qType" id="qbEditType" class="w-full px-2.5 py-1.5 rounded-lg border font-bold bg-white">
              <option value="pg" ${q.qType === 'pg' ? 'selected' : ''}>Pilihan Ganda (PG)</option>
              <option value="pgk" ${q.qType === 'pgk' ? 'selected' : ''}>PG Kompleks (PGK)</option>
              <option value="isian" ${q.qType === 'isian' ? 'selected' : ''}>Isian Singkat</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Kognitif (C1–C6)</label>
            <select name="kognitif" class="w-full px-2.5 py-1.5 rounded-lg border font-bold bg-white">
              ${['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((c) => `<option value="${c}" ${(q.kognitif || 'C3') === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Kesukaran</label>
            <select name="kesukaran" class="w-full px-2.5 py-1.5 rounded-lg border font-bold bg-white">
              ${['Mudah', 'Sedang', 'Sukar'].map((lv) => `<option value="${lv}" ${(q.kesukaran || 'Sedang') === lv ? 'selected' : ''}>${lv}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Bobot Skor</label>
            <input type="number" name="weight" step="0.5" min="0.5" max="100" value="${Number(q.weight || 2)}" class="w-full px-2.5 py-1.5 rounded-lg border font-extrabold text-center" />
          </div>
        </div>

        <div>
          <label class="block font-bold text-slate-700 mb-0.5">Teks Pertanyaan *</label>
          <textarea name="text" rows="3" required class="w-full p-2.5 rounded-xl border font-medium">${esc(q.text)}</textarea>
        </div>

        <div id="qbEditObjBox" class="${q.qType === 'isian' ? 'hidden' : 'space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200'}">
          <div class="font-bold text-slate-700">Pilihan Jawaban / Pernyataan (centang kotak di kiri untuk Kunci Jawaban):</div>
          ${[0, 1, 2, 3, 4].map((i) => {
            const lid = q.qType === 'pgk' ? String(i + 1) : String.fromCharCode(65 + i);
            const oTxt = (opts[i] && opts[i].text) || '';
            const chk = ansSet.has(lid) || (opts[i] && ansSet.has(String(opts[i].id).toUpperCase()));
            return `
              <div class="flex items-center gap-2">
                <label class="inline-flex items-center gap-1 w-14 font-extrabold cursor-pointer shrink-0">
                  <input type="checkbox" name="ansChk" value="${i}" ${chk ? 'checked' : ''} class="rounded text-emerald-700" />
                  <span data-qb-opt-lbl="${i}">${lid}</span>
                </label>
                <input type="text" name="opt_${i}" value="${esc(oTxt)}" placeholder="Teks opsi / pernyataan ke-${i + 1} ${i === 4 ? '(opsional)' : ''}" class="flex-1 px-2.5 py-1.5 rounded-lg border bg-white" />
              </div>
            `;
          }).join('')}
        </div>

        <div id="qbEditIsianBox" class="${q.qType === 'isian' ? '' : 'hidden'} p-3 rounded-xl bg-amber-50/60 border border-amber-200">
          <label class="block font-bold text-amber-950 mb-1">Kunci Jawaban Isian Singkat (pisahkan dengan ; jika ada variasi benar)</label>
          <input type="text" name="isianAnswer" value="${esc(q.qType === 'isian' ? (q.answer || []).join('; ') : '')}" placeholder="Contoh: Kekufuran; Nifaq I'tiqadi" class="w-full px-3 py-2 rounded-lg border bg-white font-bold" />
        </div>

        <div>
          <label class="block font-bold text-slate-600 mb-0.5">Pembahasan / Penjelasan</label>
          <textarea name="explanation" rows="2" class="w-full p-2 rounded-lg border">${esc(q.explanation || '')}</textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Mata Pelajaran</label>
            <input type="text" name="subject" value="${esc(q.subject || 'Akidah Akhlak')}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" />
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Kelas / Fase</label>
            <div class="grid grid-cols-2 gap-1.5">
              <select name="gradeLevel" class="px-2 py-1.5 rounded-lg border font-bold bg-white">
                <option value="10" ${String(q.gradeLevel) === '10' ? 'selected' : ''}>Kelas X</option>
                <option value="11" ${String(q.gradeLevel) === '11' ? 'selected' : ''}>Kelas XI</option>
                <option value="12" ${String(q.gradeLevel) === '12' ? 'selected' : ''}>Kelas XII</option>
                <option value="" ${!q.gradeLevel ? 'selected' : ''}>Umum</option>
              </select>
              <input type="text" name="fase" value="${esc(q.fase || '')}" placeholder="Fase E/F" class="px-2 py-1.5 rounded-lg border" />
            </div>
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Semester</label>
            <select name="semester" class="w-full px-2.5 py-1.5 rounded-lg border font-bold bg-white">
              <option value="Ganjil" ${(q.semester || 'Ganjil') === 'Ganjil' ? 'selected' : ''}>Ganjil</option>
              <option value="Genap" ${q.semester === 'Genap' ? 'selected' : ''}>Genap</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-600 mb-0.5">Tautan Modul LMS (Bab)</label>
            <select name="moduleId" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-semibold">
              <option value="">-- Lintas Bab / Tanpa Modul --</option>
              ${modules.map((m) => `<option value="${esc(m.id)}" ${q.moduleId === m.id ? 'selected' : ''}>${esc(m.courseId)} • ${esc(m.title)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Label Bab (opsional)</label>
            <input type="text" name="bab" value="${esc(q.bab || '')}" placeholder="Bab / Tema" class="w-full px-2.5 py-1.5 rounded-lg border" />
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Materi Pokok / Topik</label>
            <input type="text" name="materi" value="${esc(q.materi || q.topic || '')}" class="w-full px-2.5 py-1.5 rounded-lg border" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-600 mb-0.5">TP / ATP (Tujuan Pembelajaran)</label>
            <input type="text" name="atp" value="${esc(q.atp || '')}" class="w-full px-2.5 py-1.5 rounded-lg border" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-600 mb-0.5">Indikator Soal</label>
            <input type="text" name="indikator" value="${esc(q.indikator || '')}" class="w-full px-2.5 py-1.5 rounded-lg border" />
          </div>
          <div>
            <label class="block font-bold text-slate-600 mb-0.5">Sumber Soal</label>
            <input type="text" name="sumber" value="${esc(q.sumber || '')}" class="w-full px-2.5 py-1.5 rounded-lg border" />
          </div>
        </div>

        <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
          <div class="font-extrabold text-emerald-950">Kanal Publikasi (Aliran Soal — Anti-Bocor):</div>
          <div class="flex flex-wrap gap-2">
            ${CHANNEL_DEFS.map((cd) => `
              <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border bg-white font-bold cursor-pointer ${cd.cls}">
                <input type="checkbox" name="ch_${cd.key}" ${!chInfo.isDraft && chInfo.channels[cd.key] ? 'checked' : ''} class="rounded" />
                <span>${cd.short}</span>
                <span class="text-[10px] opacity-75">(${cd.label})</span>
              </label>
            `).join('')}
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-400 bg-slate-100 text-slate-800 font-extrabold cursor-pointer">
              <input type="checkbox" name="ch_draft" id="qbEditDraftChk" ${chInfo.isDraft ? 'checked' : ''} class="rounded" />
              <span>🔒 DRAFT (Terkunci Anti-Bocor)</span>
            </label>
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t">
          <button type="button" id="btnCancelQbEdit" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm">✓ Simpan Perubahan Soal</button>
        </div>
      </form>
    `);

    const syncLabels = (t) => {
      const objBox = document.getElementById('qbEditObjBox');
      const isBox = document.getElementById('qbEditIsianBox');
      if (objBox) objBox.classList.toggle('hidden', t === 'isian');
      if (isBox) isBox.classList.toggle('hidden', t !== 'isian');
      for (let i = 0; i < 5; i++) {
        const sp = document.querySelector(`[data-qb-opt-lbl="${i}"]`);
        if (sp) sp.textContent = t === 'pgk' ? String(i + 1) : String.fromCharCode(65 + i);
      }
    };
    document.getElementById('qbEditType')?.addEventListener('change', (e) => syncLabels(e.target.value));
    document.getElementById('qbEditDraftChk')?.addEventListener('change', (e) => {
      if (e.target.checked) {
        CHANNEL_DEFS.forEach((cd) => {
          const inp = document.querySelector(`#formQbEdit input[name="ch_${cd.key}"]`);
          if (inp) inp.checked = false;
        });
      }
    });
    CHANNEL_DEFS.forEach((cd) => {
      document.querySelector(`#formQbEdit input[name="ch_${cd.key}"]`)?.addEventListener('change', (e) => {
        if (e.target.checked) {
          const dr = document.getElementById('qbEditDraftChk');
          if (dr) dr.checked = false;
        }
      });
    });

    document.getElementById('btnClsQbEdit')?.addEventListener('click', host.closeModal);
    document.getElementById('btnCancelQbEdit')?.addEventListener('click', host.closeModal);
    document.getElementById('formQbEdit')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const qType = fd.get('qType');
      let options = [];
      let answer = [];
      if (qType === 'isian') {
        answer = norm(fd.get('isianAnswer')).split(/[;]+/).map(norm).filter(Boolean);
        if (!answer.length) return host.showToast('Kunci jawaban isian singkat wajib diisi.', 'warning');
      } else {
        const checkedIdx = new Set(Array.from(e.target.querySelectorAll('input[name="ansChk"]:checked')).map((el) => Number(el.value)));
        for (let i = 0; i < 5; i++) {
          const txt = norm(fd.get('opt_' + i));
          const lid = qType === 'pgk' ? String(i + 1) : String.fromCharCode(65 + i);
          if (txt) {
            options.push({ id: lid, text: txt });
            if (checkedIdx.has(i)) answer.push(lid);
          }
        }
        if (qType === 'pg' && answer.length !== 1) return host.showToast('Soal Pilihan Ganda wajib mencentang tepat 1 kunci jawaban.', 'warning');
        if (qType === 'pgk' && answer.length < 1) return host.showToast('Soal PG Kompleks wajib mencentang minimal 1 kunci jawaban.', 'warning');
      }
      const channels = {};
      CHANNEL_DEFS.forEach((cd) => { channels[cd.key] = Boolean(fd.get('ch_' + cd.key)); });
      const anyOn = Object.values(channels).some(Boolean);
      const isDraft = Boolean(fd.get('ch_draft')) || !anyOn;
      if (isDraft) Object.keys(channels).forEach((k) => { channels[k] = false; });

      const payload = {
        id: q.id || '',
        qType,
        text: norm(fd.get('text')),
        options,
        answer,
        explanation: norm(fd.get('explanation')),
        topic: norm(fd.get('materi')),
        materi: norm(fd.get('materi')),
        atp: norm(fd.get('atp')),
        indikator: norm(fd.get('indikator')),
        sumber: norm(fd.get('sumber')),
        kesukaran: norm(fd.get('kesukaran')) || 'Sedang',
        kognitif: norm(fd.get('kognitif')) || 'C3',
        weight: Number(fd.get('weight') || 2),
        gradeLevel: norm(fd.get('gradeLevel')),
        fase: norm(fd.get('fase')),
        subject: norm(fd.get('subject')),
        semester: norm(fd.get('semester')),
        moduleId: norm(fd.get('moduleId')),
        bab: norm(fd.get('bab')),
        channels,
        isDraft
      };

      const res = await window.LmsApi.callApi('t_bankSaveQuestion', { question: payload });
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan soal.', 'error');
      const saved = res.question;
      const idx = qbState.questions.findIndex((x) => x.id === saved.id);
      if (idx >= 0) qbState.questions[idx] = saved;
      else qbState.questions.unshift(saved);
      host.closeModal();
      host.showToast(isEdit ? 'Soal berhasil diperbarui!' : 'Soal baru ditambahkan ke Bank Soal!', 'success');
      host.render();
    });
  }

  /* ===================== RENDER TAB UTAMA (TABEL GAYA EXCEL) ===================== */
  function renderTab(host) {
    if (!qbState.loaded) {
      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <div class="text-sm font-extrabold text-emerald-800">Memuat Master Bank Soal Terpadu...</div>
          <p class="text-xs text-slate-500">Menghimpun seluruh soal Pretest, Tes Akhir Modul, OMR, UM, ASAS, UAS, dan Draft.</p>
        </div>
      `;
    }

    const totalAll = qbState.questions.length;
    const studentVisibleCnt = qbState.questions.filter((q) => {
      const ch = normalizeCh(q);
      return !ch.isDraft && (ch.channels.pretest || ch.channels.tam);
    }).length;
    const protectedExamCnt = qbState.questions.filter((q) => {
      const ch = normalizeCh(q);
      return !ch.isDraft && !ch.channels.pretest && !ch.channels.tam && (ch.channels.omr || ch.channels.um || ch.channels.asas || ch.channels.uas);
    }).length;
    const draftCnt = qbState.questions.filter((q) => normalizeCh(q).isDraft).length;

    const subjects = Array.from(new Set(qbState.questions.map((q) => norm(q.subject)).filter(Boolean))).sort();
    const f = qbState.filters;
    const moduleOpts = (host.modules || []).filter((m) => {
      const course = (host.courses || []).find((c) => c.id === m.courseId);
      if (f.subject !== 'all' && course && norm(course.subject).toLowerCase() !== norm(f.subject).toLowerCase()) return false;
      if (f.grade !== 'all' && course && String(course.gradeLevel || '') !== String(f.grade)) return false;
      if (f.semester !== 'all' && course) {
        const sem = (host.semesters || []).find((s) => s.id === course.semesterId);
        if (sem && norm(sem.semester).toLowerCase() !== norm(f.semester).toLowerCase()) return false;
      }
      return true;
    }).sort((a, b) => String(a.courseId).localeCompare(String(b.courseId)) || Number(a.order || 0) - Number(b.order || 0));

    const filtered = getFilteredQuestions();
    const totalFiltered = filtered.length;
    const pageSize = qbState.pageSize === 0 ? Math.max(1, totalFiltered) : Number(qbState.pageSize || 50);
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    if (qbState.page > totalPages) qbState.page = totalPages;
    if (qbState.page < 1) qbState.page = 1;
    const startIdx = (qbState.page - 1) * pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + pageSize);
    const allPageChecked = pageRows.length > 0 && pageRows.every((q) => qbState.selectedIds.has(q.id));
    const selCount = qbState.selectedIds.size;

    return `
      <div class="space-y-4 text-xs">
        <!-- Header Banner -->
        <div class="bg-gradient-to-r from-slate-900 via-emerald-950 to-teal-900 text-white rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-100">
              🗃️ Master Bank Soal Terpadu • Anti-Bocor Lintas Ujian
            </div>
            <h3 class="text-lg sm:text-xl font-extrabold mt-1">Daftar Bank Soal &amp; Aliran Publikasi ${info('t_banksoal')}</h3>
            <p class="text-[11.5px] text-emerald-100/90 mt-1">Atur kanal setiap soal di kolom paling kanan (<strong>PRE / TAM / OMR / UM / ASAS / UAS / DRAFT</strong>). Soal khusus ujian atau Draft tidak akan bocor ke siswa.</p>
          </div>
          <div class="flex flex-wrap gap-2 shrink-0">
            <button type="button" id="btnQbAddNew" class="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold transition">+ Tambah Soal</button>
            <button type="button" id="btnQbDlTemplate" class="min-h-[38px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-extrabold transition">⬇ Template Excel</button>
            <button type="button" id="btnQbImportExcel" class="min-h-[38px] px-3.5 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold transition">📤 Import Excel</button>
            <button type="button" id="btnQbExportExcel" class="min-h-[38px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-extrabold transition">📊 Export (.XLSX)</button>
          </div>
        </div>

        <!-- KPI Strip -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div class="text-[11px] font-bold text-slate-500">Total Bank Soal</div>
            <div class="text-2xl font-extrabold text-slate-900 mt-0.5">${totalAll.toLocaleString('id-ID')}</div>
            <div class="text-[10.5px] text-slate-400">Terfilter: ${totalFiltered.toLocaleString('id-ID')} soal</div>
          </div>
          <div class="bg-white rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 shadow-sm">
            <div class="text-[11px] font-bold text-emerald-800">Aktif Siswa (PRE / TAM)</div>
            <div class="text-2xl font-extrabold text-emerald-700 mt-0.5">${studentVisibleCnt.toLocaleString('id-ID')}</div>
            <div class="text-[10.5px] text-emerald-700/80">Tampil di modul &amp; latihan</div>
          </div>
          <div class="bg-white rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 shadow-sm">
            <div class="text-[11px] font-bold text-indigo-800">Terlindungi (OMR/UM/ASAS/UAS)</div>
            <div class="text-2xl font-extrabold text-indigo-700 mt-0.5">${protectedExamCnt.toLocaleString('id-ID')}</div>
            <div class="text-[10.5px] text-indigo-700/80">🔒 Tidak bocor ke siswa</div>
          </div>
          <div class="bg-white rounded-2xl border border-slate-300 bg-slate-50 p-3.5 shadow-sm">
            <div class="text-[11px] font-bold text-slate-700">Draft / Belum Dipublikasikan</div>
            <div class="text-2xl font-extrabold text-slate-800 mt-0.5">${draftCnt.toLocaleString('id-ID')}</div>
            <div class="text-[10.5px] text-slate-500">Terkunci sepenuhnya</div>
          </div>
        </div>

        <!-- Filter Bar Gaya Spreadsheet -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            <div class="col-span-2">
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Cari Pertanyaan / Topik / ATP / ID</label>
              <input type="text" id="qbSearch" value="${esc(f.search)}" placeholder="Ketik kata kunci soal..." class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Mata Pelajaran</label>
              <select id="qbFilterSubject" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-bold">
                <option value="all">Semua Mapel</option>
                ${subjects.map((s) => `<option value="${esc(s)}" ${f.subject === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Kelas</label>
              <select id="qbFilterGrade" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-bold">
                <option value="all">Semua Kelas</option>
                <option value="10" ${f.grade === '10' ? 'selected' : ''}>Kelas X</option>
                <option value="11" ${f.grade === '11' ? 'selected' : ''}>Kelas XI</option>
                <option value="12" ${f.grade === '12' ? 'selected' : ''}>Kelas XII</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Fase</label>
              <select id="qbFilterFase" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-bold">
                <option value="all">Semua Fase</option>
                <option value="Fase E" ${f.fase === 'Fase E' ? 'selected' : ''}>Fase E (X)</option>
                <option value="Fase F" ${f.fase === 'Fase F' ? 'selected' : ''}>Fase F (XI–XII)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Semester</label>
              <select id="qbFilterSemester" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-bold">
                <option value="all">Semua Semester</option>
                <option value="Ganjil" ${f.semester === 'Ganjil' ? 'selected' : ''}>Ganjil</option>
                <option value="Genap" ${f.semester === 'Genap' ? 'selected' : ''}>Genap</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 items-end">
            <div class="col-span-2">
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Bab / Modul</label>
              <select id="qbFilterModule" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">
                <option value="all">Semua Bab / Modul</option>
                ${moduleOpts.map((m) => `<option value="${esc(m.id)}" ${f.moduleId === m.id ? 'selected' : ''}>${esc(m.courseId)} • ${esc(m.title)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Tipe Soal</label>
              <select id="qbFilterQType" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-bold">
                <option value="all">Semua Tipe</option>
                <option value="pg" ${f.qType === 'pg' ? 'selected' : ''}>PG</option>
                <option value="pgk" ${f.qType === 'pgk' ? 'selected' : ''}>PG Kompleks</option>
                <option value="isian" ${f.qType === 'isian' ? 'selected' : ''}>Isian Singkat</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Kognitif &amp; Kesukaran</label>
              <div class="grid grid-cols-2 gap-1">
                <select id="qbFilterKognitif" class="px-1.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[11px]">
                  <option value="all">C1–C6</option>
                  ${['C1', 'C2', 'C3', 'C4', 'C5', 'C6'].map((c) => `<option value="${c}" ${f.kognitif === c ? 'selected' : ''}>${c}</option>`).join('')}
                </select>
                <select id="qbFilterKesukaran" class="px-1.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[11px]">
                  <option value="all">Level</option>
                  <option value="Mudah" ${f.kesukaran === 'Mudah' ? 'selected' : ''}>Mudah</option>
                  <option value="Sedang" ${f.kesukaran === 'Sedang' ? 'selected' : ''}>Sedang</option>
                  <option value="Sukar" ${f.kesukaran === 'Sukar' ? 'selected' : ''}>Sukar</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-emerald-800 mb-0.5">Filter Kanal Publikasi</label>
              <select id="qbFilterChannel" class="w-full px-2 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50/40 font-extrabold text-emerald-950">
                <option value="all" ${f.channel === 'all' ? 'selected' : ''}>Semua Kanal</option>
                <option value="pretest" ${f.channel === 'pretest' ? 'selected' : ''}>PRE (Pre-Test)</option>
                <option value="tam" ${f.channel === 'tam' ? 'selected' : ''}>TAM (Tes Akhir Modul)</option>
                <option value="omr" ${f.channel === 'omr' ? 'selected' : ''}>OMR (Ulangan Harian)</option>
                <option value="um" ${f.channel === 'um' ? 'selected' : ''}>UM (Ujian Madrasah)</option>
                <option value="asas" ${f.channel === 'asas' ? 'selected' : ''}>ASAS</option>
                <option value="uas" ${f.channel === 'uas' ? 'selected' : ''}>UAS</option>
                <option value="draft" ${f.channel === 'draft' ? 'selected' : ''}>🔒 DRAFT (Terkunci)</option>
                <option value="student_visible" ${f.channel === 'student_visible' ? 'selected' : ''}>👁️ Tampil ke Siswa</option>
                <option value="exam_protected" ${f.channel === 'exam_protected' ? 'selected' : ''}>🛡️ Terlindungi Ujian</option>
              </select>
            </div>
            <div>
              <button type="button" id="btnQbResetFilters" class="w-full py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold border border-slate-200">↺ Reset Filter</button>
            </div>
          </div>
        </div>

        <!-- Bulk Action Bar (Selalu mudah dijangkau untuk pilih & alirkan soal) -->
        <div class="bg-white rounded-2xl border ${selCount ? 'border-emerald-400 bg-emerald-50/50 shadow-sm' : 'border-slate-200'} px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-1 rounded-lg ${selCount ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'} font-extrabold">${selCount} Soal Dipilih</span>
            <button type="button" id="btnQbSelectAllFiltered" class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 font-bold text-slate-700">Pilih Semua Filter (${totalFiltered})</button>
            ${selCount ? '<button type="button" id="btnQbClearSelection" class="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 font-bold text-rose-700">Bersihkan Pilihan</button>' : ''}
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="btnQbSendExamGen" ${selCount ? '' : 'disabled'} class="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-extrabold transition ${selCount ? '' : 'opacity-40 cursor-not-allowed'}">🚀 Generate Laporan Soal (Word/PDF)</button>
            <button type="button" id="btnQbSendOmr" ${selCount ? '' : 'disabled'} class="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold transition ${selCount ? '' : 'opacity-40 cursor-not-allowed'}">📝 Buat Ulangan OMR dari Pilihan</button>
            <div class="flex items-center gap-1 border-l border-slate-300 pl-2">
              <select id="qbBulkActionSel" class="px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-[11px]">
                <option value="omr" ${qbState.bulkAction === 'omr' ? 'selected' : ''}>Alirkan ke OMR</option>
                <option value="um" ${qbState.bulkAction === 'um' ? 'selected' : ''}>Alirkan ke UM</option>
                <option value="asas" ${qbState.bulkAction === 'asas' ? 'selected' : ''}>Alirkan ke ASAS</option>
                <option value="uas" ${qbState.bulkAction === 'uas' ? 'selected' : ''}>Alirkan ke UAS</option>
                <option value="tam" ${qbState.bulkAction === 'tam' ? 'selected' : ''}>Alirkan ke TAM (Siswa)</option>
                <option value="pretest" ${qbState.bulkAction === 'pretest' ? 'selected' : ''}>Alirkan ke Pretest (Siswa)</option>
                <option value="hide_student" ${qbState.bulkAction === 'hide_student' ? 'selected' : ''}>Cabut dari Siswa (Pre/TAM)</option>
                <option value="draft" ${qbState.bulkAction === 'draft' ? 'selected' : ''}>🔒 Kunci jadi Draft</option>
              </select>
              <button type="button" id="btnQbApplyBulk" ${selCount ? '' : 'disabled'} class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-extrabold ${selCount ? '' : 'opacity-40 cursor-not-allowed'}">Terapkan</button>
            </div>
            <button type="button" id="btnQbBulkDelete" ${selCount ? '' : 'disabled'} class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold ${selCount ? '' : 'opacity-40 cursor-not-allowed'}">🗑️</button>
          </div>
        </div>

        <!-- Tabel Gaya Excel -->
        <div class="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden">
          <div class="overflow-x-auto max-h-[680px]">
            <table class="w-full border-collapse text-[11px] bg-white">
              <thead class="sticky top-0 z-20">
                <tr class="bg-slate-200 text-slate-900">
                  <th rowspan="2" class="border border-slate-300 px-2 py-2 text-center w-9 bg-slate-200">
                    <input type="checkbox" id="qbCheckPageAll" ${allPageChecked ? 'checked' : ''} class="rounded text-emerald-700" title="Pilih semua baris di halaman ini" />
                  </th>
                  <th rowspan="2" class="border border-slate-300 px-1.5 py-2 text-center w-9 bg-slate-200">No</th>
                  <th rowspan="2" class="border border-slate-300 px-1.5 py-2 text-center w-14 bg-slate-200">Tipe</th>
                  <th rowspan="2" class="border border-slate-300 px-2.5 py-2 text-left min-w-[300px] bg-slate-200">Pertanyaan, Kunci &amp; Aksi (Klik untuk detail opsi)</th>
                  <th rowspan="2" class="border border-slate-300 px-2 py-2 text-left min-w-[100px] bg-slate-200">Mapel</th>
                  <th rowspan="2" class="border border-slate-300 px-1.5 py-2 text-center w-16 bg-slate-200">Kls / Fase</th>
                  <th rowspan="2" class="border border-slate-300 px-1.5 py-2 text-center w-14 bg-slate-200">Smt</th>
                  <th rowspan="2" class="border border-slate-300 px-2 py-2 text-left min-w-[140px] bg-slate-200">Bab / Modul</th>
                  <th rowspan="2" class="border border-slate-300 px-2 py-2 text-left min-w-[140px] bg-slate-200">TP / ATP</th>
                  <th rowspan="2" class="border border-slate-300 px-2 py-2 text-left min-w-[120px] bg-slate-200">Materi</th>
                  <th rowspan="2" class="border border-slate-300 px-2 py-2 text-left min-w-[140px] bg-slate-200">Indikator Soal</th>
                  <th rowspan="2" class="border border-slate-300 px-1.5 py-2 text-center min-w-[82px] bg-slate-200">C / Lev / Bbt</th>
                  <th colspan="7" class="border border-slate-300 px-2 py-1 text-center bg-emerald-800 text-white font-extrabold">Publikasi / Aliran Soal (Ceklis)</th>
                </tr>
                <tr class="text-[10px] font-extrabold">
                  ${CHANNEL_DEFS.map((cd) => `<th class="border border-slate-300 px-1.5 py-1 text-center w-11 ${cd.cls}" title="${esc(cd.title)}">${cd.short}</th>`).join('')}
                  <th class="border border-slate-300 px-1.5 py-1 text-center w-12 bg-slate-700 text-white" title="Kunci sebagai Draft (Anti-Bocor — tidak tampil ke siswa)">DRAFT</th>
                </tr>
              </thead>
              <tbody>
                ${
                  pageRows.length === 0
                    ? '<tr><td colspan="19" class="border border-slate-300 p-10 text-center text-slate-400">Tidak ada soal yang cocok dengan filter saat ini.</td></tr>'
                    : pageRows.map((q, idx) => {
                        const rowNo = startIdx + idx + 1;
                        const chInfo = normalizeCh(q);
                        const isSel = qbState.selectedIds.has(q.id);
                        const isExp = qbState.expandedId === q.id;
                        const rowBg = isSel ? 'bg-emerald-50/70' : chInfo.isDraft ? 'bg-slate-50/80' : (idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white');
                        return `
                          <tr class="${rowBg} hover:bg-indigo-50/30 transition-colors align-top">
                            <td class="border border-slate-300 px-1.5 py-1.5 text-center">
                              <input type="checkbox" data-qb-sel="${esc(q.id)}" ${isSel ? 'checked' : ''} class="rounded text-emerald-700" />
                            </td>
                            <td class="border border-slate-300 px-1.5 py-1.5 text-center font-mono text-slate-500">${rowNo}</td>
                            <td class="border border-slate-300 px-1 py-1.5 text-center">
                              <span class="px-1.5 py-0.5 rounded font-extrabold text-[10px] uppercase ${q.qType === 'pgk' ? 'bg-purple-100 text-purple-800' : q.qType === 'isian' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}">${esc(q.qType)}</span>
                            </td>
                            <td class="border border-slate-300 px-2 py-1.5">
                              <div class="flex items-start justify-between gap-2">
                                <div data-qb-expand="${esc(q.id)}" class="cursor-pointer min-w-0 flex-1">
                                  <div class="font-semibold text-slate-900 ${isExp ? '' : 'line-clamp-2'}">${esc(q.text)}</div>
                                  <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                    <span class="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">Kunci: ${esc((q.answer || []).join(', ') || '-')}</span>
                                    <span class="font-mono text-slate-400">${esc(q.id)}</span>
                                  </div>
                                </div>
                                <div class="flex gap-1 shrink-0">
                                  <button type="button" data-qb-edit="${esc(q.id)}" title="Edit soal lengkap" class="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-indigo-100 text-slate-700 border border-slate-200 font-bold">✏️</button>
                                  <button type="button" data-qb-del="${esc(q.id)}" title="Hapus soal" class="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">🗑️</button>
                                </div>
                              </div>
                              ${
                                isExp
                                  ? `<div class="mt-2 pt-2 border-t border-slate-200 space-y-1 text-[10.5px] text-slate-700">
                                      ${(q.options || []).map((o) => {
                                        const isKey = (q.answer || []).map(String).includes(String(o.id));
                                        return `<div class="${isKey ? 'font-extrabold text-emerald-800' : ''}">${esc(o.id)}. ${esc(o.text)} ${isKey ? '✓' : ''}</div>`;
                                      }).join('')}
                                      ${q.explanation ? `<div class="mt-1 p-1.5 rounded bg-amber-50 border border-amber-200 text-amber-950"><strong>Pembahasan:</strong> ${esc(q.explanation)}</div>` : ''}
                                      ${q.sumber ? `<div class="text-slate-400">Sumber: ${esc(q.sumber)}</div>` : ''}
                                    </div>`
                                  : ''
                              }
                            </td>
                            <td class="border border-slate-300 px-1.5 py-1.5 font-semibold text-slate-800">${esc(q.subject || '-')}</td>
                            <td class="border border-slate-300 px-1 py-1.5 text-center">
                              <div class="font-extrabold text-slate-800">${esc(gradeDisplay(q.gradeLevel))}</div>
                              <div class="text-[9.5px] text-slate-500">${esc(q.fase || '-')}</div>
                            </td>
                            <td class="border border-slate-300 px-1 py-1.5 text-center font-semibold">${esc(q.semester || '-')}</td>
                            <td class="border border-slate-300 px-1.5 py-1.5 text-slate-700"><div class="line-clamp-2" title="${esc(q.bab || q.moduleId)}">${esc(q.bab || q.moduleId || 'Lintas Bab')}</div></td>
                            <td class="border border-slate-300 px-1.5 py-1.5 text-slate-600"><div class="line-clamp-2" title="${esc(q.atp)}">${esc(q.atp || '-')}</div></td>
                            <td class="border border-slate-300 px-1.5 py-1.5 text-slate-700"><div class="line-clamp-2" title="${esc(q.materi)}">${esc(q.materi || '-')}</div></td>
                            <td class="border border-slate-300 px-1.5 py-1.5 text-slate-600"><div class="line-clamp-2" title="${esc(q.indikator)}">${esc(q.indikator || '-')}</div></td>
                            <td class="border border-slate-300 px-1 py-1.5 text-center">
                              <div class="font-extrabold text-indigo-800">${esc(q.kognitif || 'C3')}</div>
                              <div class="text-[9.5px] text-slate-600">${esc(q.kesukaran || 'Sedang')} • ${Number(q.weight || 2)}pt</div>
                            </td>
                            ${CHANNEL_DEFS.map((cd) => {
                              const checked = !chInfo.isDraft && chInfo.channels[cd.key];
                              return `
                                <td class="border border-slate-300 px-1 py-1.5 text-center ${checked ? cd.cls : ''}">
                                  <input type="checkbox" data-qb-ch="${esc(q.id)}::${cd.key}" ${checked ? 'checked' : ''} title="${esc(cd.title)}" class="rounded w-4 h-4 cursor-pointer accent-emerald-700" />
                                </td>
                              `;
                            }).join('')}
                            <td class="border border-slate-300 px-1 py-1.5 text-center ${chInfo.isDraft ? 'bg-slate-200' : ''}">
                              <input type="checkbox" data-qb-ch="${esc(q.id)}::draft" ${chInfo.isDraft ? 'checked' : ''} title="Kunci sebagai Draft (Anti-Bocor)" class="rounded w-4 h-4 cursor-pointer accent-slate-700" />
                            </td>
                          </tr>
                        `;
                      }).join('')
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination Footer -->
          <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div class="flex items-center gap-2 text-slate-600 font-semibold">
              <span>Menampilkan ${totalFiltered ? (startIdx + 1) : 0}–${Math.min(startIdx + pageSize, totalFiltered)} dari <strong>${totalFiltered.toLocaleString('id-ID')}</strong> soal</span>
              <select id="qbPageSize" class="px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold">
                ${[25, 50, 100, 250, 0].map((sz) => `<option value="${sz}" ${qbState.pageSize === sz ? 'selected' : ''}>${sz === 0 ? 'Semua' : sz + ' / hal'}</option>`).join('')}
              </select>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" id="btnQbPrevPage" ${qbState.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border bg-white font-bold ${qbState.page <= 1 ? 'opacity-40' : 'hover:bg-slate-100'}">‹ Prev</button>
              <span class="px-2 font-extrabold text-slate-800">Hal ${qbState.page} / ${totalPages}</span>
              <button type="button" id="btnQbNextPage" ${qbState.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg border bg-white font-bold ${qbState.page >= totalPages ? 'opacity-40' : 'hover:bg-slate-100'}">Next ›</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ===================== BIND EVENTS ===================== */
  function bindEvents(host) {
    if (!qbState.loaded) {
      ensureLoaded(host, false).then(() => host.render());
      return;
    }

    const bindFilter = (id, key, isSearch) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener(isSearch ? 'input' : 'change', () => {
        qbState.filters[key] = el.value;
        qbState.page = 1;
        if (!isSearch) host.render();
        else {
          clearTimeout(window._qbSearchTimer);
          window._qbSearchTimer = setTimeout(() => host.render(), 220);
        }
      });
    };
    bindFilter('qbSearch', 'search', true);
    bindFilter('qbFilterSubject', 'subject', false);
    bindFilter('qbFilterGrade', 'grade', false);
    bindFilter('qbFilterFase', 'fase', false);
    bindFilter('qbFilterSemester', 'semester', false);
    bindFilter('qbFilterModule', 'moduleId', false);
    bindFilter('qbFilterQType', 'qType', false);
    bindFilter('qbFilterKognitif', 'kognitif', false);
    bindFilter('qbFilterKesukaran', 'kesukaran', false);
    bindFilter('qbFilterChannel', 'channel', false);

    document.getElementById('btnQbResetFilters')?.addEventListener('click', () => {
      qbState.filters = { search: '', subject: 'all', grade: 'all', fase: 'all', semester: 'all', moduleId: 'all', qType: 'all', kognitif: 'all', kesukaran: 'all', channel: 'all' };
      qbState.page = 1;
      host.render();
    });

    document.getElementById('btnQbAddNew')?.addEventListener('click', () => openEditQuestionModal(host, null));
    document.getElementById('btnQbDlTemplate')?.addEventListener('click', () => {
      try { downloadBankExcelTemplate(); host.showToast('Template Excel Bank Soal Terpadu (3-Tab) berhasil diunduh!', 'success'); }
      catch (err) { host.showToast(err.message, 'error'); }
    });
    document.getElementById('btnQbImportExcel')?.addEventListener('click', () => openImportExcelModal(host));
    document.getElementById('btnQbExportExcel')?.addEventListener('click', () => {
      const sel = getSelectedQuestions();
      const target = sel.length ? sel : getFilteredQuestions();
      try {
        exportQuestionsToExcel(target, sel.length ? `Terpilih_${sel.length}` : `Filter_${target.length}`);
        host.showToast(`Export ${target.length} soal ke Excel (.xlsx) selesai!`, 'success');
      } catch (err) {
        host.showToast(err.message, 'error');
      }
    });

    document.getElementById('qbPageSize')?.addEventListener('change', (e) => {
      qbState.pageSize = Number(e.target.value);
      qbState.page = 1;
      host.render();
    });
    document.getElementById('btnQbPrevPage')?.addEventListener('click', () => {
      if (qbState.page > 1) { qbState.page--; host.render(); }
    });
    document.getElementById('btnQbNextPage')?.addEventListener('click', () => {
      qbState.page++;
      host.render();
    });

    // Selection checkboxes
    document.querySelectorAll('[data-qb-sel]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const id = chk.getAttribute('data-qb-sel');
        if (chk.checked) qbState.selectedIds.add(id);
        else qbState.selectedIds.delete(id);
        host.render();
      });
    });
    document.getElementById('qbCheckPageAll')?.addEventListener('change', (e) => {
      const filtered = getFilteredQuestions();
      const pageSize = qbState.pageSize === 0 ? Math.max(1, filtered.length) : Number(qbState.pageSize || 50);
      const startIdx = (qbState.page - 1) * pageSize;
      const pageRows = filtered.slice(startIdx, startIdx + pageSize);
      pageRows.forEach((q) => {
        if (e.target.checked) qbState.selectedIds.add(q.id);
        else qbState.selectedIds.delete(q.id);
      });
      host.render();
    });
    document.getElementById('btnQbSelectAllFiltered')?.addEventListener('click', () => {
      getFilteredQuestions().forEach((q) => qbState.selectedIds.add(q.id));
      host.render();
    });
    document.getElementById('btnQbClearSelection')?.addEventListener('click', () => {
      qbState.selectedIds.clear();
      host.render();
    });

    // Expand detail row
    document.querySelectorAll('[data-qb-expand]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-qb-expand');
        qbState.expandedId = qbState.expandedId === id ? '' : id;
        host.render();
      });
    });

    // Edit & Delete single question
    document.querySelectorAll('[data-qb-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-qb-edit');
        const found = qbState.questions.find((q) => q.id === id);
        if (found) openEditQuestionModal(host, found);
      });
    });
    document.querySelectorAll('[data-qb-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-qb-del');
        if (!confirm(`Hapus soal ${id} dari Bank Soal Terpadu?`)) return;
        const res = await window.LmsApi.callApi('t_bankBulkDelete', { ids: [id] });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menghapus soal.', 'error');
        qbState.questions = qbState.questions.filter((q) => q.id !== id);
        qbState.selectedIds.delete(id);
        host.showToast('Soal berhasil dihapus.', 'info');
        host.render();
      });
    });

    // Toggle channel checkbox di ujung kanan tabel (langsung tersimpan)
    document.querySelectorAll('[data-qb-ch]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        const parts = String(chk.getAttribute('data-qb-ch') || '').split('::');
        const qId = parts[0];
        const chKey = parts[1];
        const q = qbState.questions.find((x) => x.id === qId);
        if (!q) return;
        const cur = normalizeCh(q);
        const nextChannels = { ...cur.channels };
        let nextDraft = cur.isDraft;
        if (chKey === 'draft') {
          if (chk.checked) {
            Object.keys(nextChannels).forEach((k) => { nextChannels[k] = false; });
            nextDraft = true;
          } else {
            nextDraft = false;
            if (!Object.values(nextChannels).some(Boolean)) nextChannels.omr = true;
          }
        } else {
          nextChannels[chKey] = Boolean(chk.checked);
          if (chk.checked) nextDraft = false;
          else if (!Object.values(nextChannels).some(Boolean)) nextDraft = true;
        }
        const prevCh = q.channels, prevDr = q.isDraft;
        q.channels = nextChannels;
        q.isDraft = nextDraft;
        const res = await window.LmsApi.callApi('t_bankBulkUpdateChannels', {
          updates: [{ id: q.id, channels: nextChannels, isDraft: nextDraft }]
        });
        if (!res || !res.ok) {
          q.channels = prevCh;
          q.isDraft = prevDr;
          host.showToast((res && res.error) || 'Gagal menyimpan perubahan kanal soal.', 'error');
        } else {
          host.showToast(
            nextDraft ? `Soal ${q.id} dikunci sebagai Draft (Anti-Bocor).` : `Kanal soal ${q.id} diperbarui: ${channelsToCsv(q)}.`,
            'success'
          );
        }
        host.render();
      });
    });

    // Bulk actions
    document.getElementById('qbBulkActionSel')?.addEventListener('change', (e) => { qbState.bulkAction = e.target.value; });
    document.getElementById('btnQbApplyBulk')?.addEventListener('click', async () => {
      const sel = getSelectedQuestions();
      if (!sel.length) return;
      const act = document.getElementById('qbBulkActionSel')?.value || qbState.bulkAction;
      qbState.bulkAction = act;
      const updates = sel.map((q) => {
        const cur = normalizeCh(q);
        const ch = { ...cur.channels };
        let dr = cur.isDraft;
        if (act === 'draft') {
          Object.keys(ch).forEach((k) => { ch[k] = false; });
          dr = true;
        } else if (act === 'hide_student') {
          ch.pretest = false;
          ch.tam = false;
          if (!Object.values(ch).some(Boolean)) dr = true;
        } else if (ch[act] !== undefined) {
          ch[act] = true;
          dr = false;
        }
        return { id: q.id, channels: ch, isDraft: dr };
      });
      host.setLoader(true, 'Memperbarui Kanal Soal Massal...', `Menyimpan ${updates.length} soal terpilih.`);
      const res = await window.LmsApi.callApi('t_bankBulkUpdateChannels', { updates });
      host.setLoader(false);
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal memperbarui kanal massal.', 'error');
      const updMap = {};
      updates.forEach((u) => { updMap[u.id] = u; });
      qbState.questions.forEach((q) => {
        if (updMap[q.id]) {
          q.channels = updMap[q.id].channels;
          q.isDraft = updMap[q.id].isDraft;
        }
      });
      host.showToast(`${updates.length} soal berhasil diperbarui!`, 'success');
      host.render();
    });

    document.getElementById('btnQbBulkDelete')?.addEventListener('click', async () => {
      const ids = Array.from(qbState.selectedIds);
      if (!ids.length) return;
      if (!confirm(`Hapus permanen ${ids.length} soal yang dipilih dari Bank Soal Terpadu?`)) return;
      host.setLoader(true, 'Menghapus Soal Terpilih...', `${ids.length} soal sedang dihapus.`);
      const res = await window.LmsApi.callApi('t_bankBulkDelete', { ids });
      host.setLoader(false);
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menghapus soal massal.', 'error');
      const idSet = new Set(ids);
      qbState.questions = qbState.questions.filter((q) => !idSet.has(q.id));
      qbState.selectedIds.clear();
      host.showToast(`${res.deleted || ids.length} soal berhasil dihapus.`, 'info');
      host.render();
    });

    // Send selected to Exam Generator / OMR
    document.getElementById('btnQbSendExamGen')?.addEventListener('click', () => {
      const sel = getSelectedQuestions();
      if (!sel.length) return host.showToast('Ceklis minimal 1 soal terlebih dahulu.', 'warning');
      if (host.navigateToExamGen) host.navigateToExamGen(sel, buildMetaHint(sel));
    });

    document.getElementById('btnQbSendOmr')?.addEventListener('click', () => {
      const sel = getSelectedQuestions();
      if (!sel.length) return host.showToast('Ceklis minimal 1 soal terlebih dahulu.', 'warning');
      if (host.navigateToOmr) host.navigateToOmr(sel, buildMetaHint(sel));
    });
  }

  window.QuestionBankUi = {
    renderTab,
    bindEvents,
    refresh() { qbState.loaded = false; },
    getSelectedQuestions,
    getState() { return qbState; }
  };
})();
