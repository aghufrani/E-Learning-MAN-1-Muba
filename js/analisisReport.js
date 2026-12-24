/**
 * GENERATOR LAPORAN ANALISIS PENILAIAN, REMEDIAL & PENGAYAAN (.XLSX EXCEL)
 * MAN 1 Musi Banyuasin — Terintegrasi dengan Ulangan Harian OMR & Nilai Modul LMS.
 * Mendukung ekspor Per Kelas maupun Keseluruhan menjadi 1 File Excel atau Beberapa File Excel.
 */
(function () {
  const META_STORAGE_KEY = 'lms_mansamuba_analisis_meta_v1';

  function loadSavedMeta() {
    const defaults = {
      schoolName: 'MAN 1 Musi Banyuasin',
      subject: 'Akidah Akhlak',
      semester: 'Ganjil',
      bentukTesAnalisis: 'Pilihan Ganda dan Pilihan Ganda Kompleks',
      kktp: 75,
      kdMateri: '',
      kdByGrade: {},
      kdByKey: {},
      subjectByGrade: {},
      bentukTesRemedial: 'Pemaparan materi dan penilaian sebaya',
      kegiatanRemedial: 'Mengerjakan tugas penilaian sebaya',
      remedialScoreMode: 'auto_range', // 'auto_range' | 'formula_rand' | 'kktp_flat' | 'empty'
      bentukTesPengayaan: 'Pemaparan materi dan penilaian sebaya',
      kegiatanPengayaan: 'Mengerjakan Tugas Penilaian Sebaya',
      pengayaanScoreMode: 'auto_range', // 'auto_range' | 'formula_rand' | 'keep_original' | 'empty'
      cityDate: 'Sekayu, 30 Juni 2026',
      headmasterTitle: 'Kepala Madrasah',
      headmasterName: 'Muhammad Yamin, S.Pd., M.Pd',
      headmasterNip: 'NIP. 197805052005011008',
      teacherTitlePrefix: 'Guru Mata Pelajaran',
      teacherName: 'Azzam Ghufrani, BA',
      teacherNip: 'NIP3K 199801072024211011',
      minTableRows: 36,
      includeUnscannedRoster: true,
      paperAnalisis: 'A4',
      orientAnalisis: 'landscape',
      paperRemedial: 'A4',
      orientRemedial: 'portrait',
      paperPengayaan: 'A4',
      orientPengayaan: 'portrait',
      compIndicators: null // akan diisi default holistik LMS bila null
    };
    try {
      const raw = localStorage.getItem(META_STORAGE_KEY);
      return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
    } catch (e) {
      return defaults;
    }
  }

  function saveMeta(meta) {
    try { localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta)); } catch (e) {}
  }

  const MANUAL_SCORES_KEY = 'lms_ar_manual_scores_v1';
  const MANUAL_ITEM_SCORES_KEY = 'lms_ar_manual_item_scores_v1';
  const COMP_OVERRIDES_KEY = 'lms_ar_comp_overrides_v1';
  const DEFAULT_COMP_INDICATORS = [
    { key: 'pretest', label: 'Pretes', group: 'Diagnostik', enabled: true },
    { key: 'refleksi', label: 'Refleksi', group: 'Modul LMS', enabled: true },
    { key: 'mandiri', label: 'Tgs Mandiri', group: 'Modul LMS', enabled: true },
    { key: 'proyek', label: 'Proyek', group: 'Modul LMS', enabled: true },
    { key: 'tes_akhir', label: 'Tes Akhir', group: 'Modul LMS', enabled: true },
    { key: 'nilai_modul', label: 'Akhir Modul', group: 'Rekap Modul', enabled: true },
    { key: 'omr', label: 'UH (OMR)', group: 'Ulangan Harian', enabled: true },
    { key: 'sebaya', label: 'Pen. Sebaya', group: 'Sebaya & Presentasi', enabled: true },
    { key: 'remedial', label: 'Rem/Peng', group: 'Tindak Lanjut', enabled: true },
    { key: 'harian', label: 'N. Harian', group: 'Diferensiasi', enabled: true },
    { key: 'uas', label: 'UAS', group: 'Sumatif Akhir', enabled: true }
  ];
  const COMP_PRESETS = {
    full_lms: ['pretest', 'refleksi', 'mandiri', 'proyek', 'tes_akhir', 'nilai_modul', 'omr', 'sebaya', 'remedial', 'harian', 'uas'],
    core_6: ['pretest', 'nilai_modul', 'omr', 'sebaya', 'harian', 'uas'],
    diff_5: ['pretest', 'nilai_modul', 'omr', 'sebaya', 'uas']
  };
  function getCompIndicators(metaObj) {
    const m = metaObj || arState.meta;
    if (Array.isArray(m.compIndicators) && m.compIndicators.length) {
      return m.compIndicators.map((it) => ({
        key: String(it.key || ''),
        label: String(it.label || it.key || 'Indikator'),
        group: String(it.group || 'Penilaian'),
        enabled: it.enabled !== false,
        isCustom: Boolean(it.isCustom)
      }));
    }
    return DEFAULT_COMP_INDICATORS.map((x) => ({ ...x }));
  }
  function loadCompOverrides() {
    try {
      const raw = localStorage.getItem(COMP_OVERRIDES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function saveCompOverrides(map) {
    try { localStorage.setItem(COMP_OVERRIDES_KEY, JSON.stringify(map || {})); } catch (e) {}
  }
  function loadManualScores() {
    try {
      const raw = localStorage.getItem(MANUAL_SCORES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function saveManualScores(map) {
    try { localStorage.setItem(MANUAL_SCORES_KEY, JSON.stringify(map || {})); } catch (e) {}
  }
  function loadManualItemScores() {
    try {
      const raw = localStorage.getItem(MANUAL_ITEM_SCORES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function saveManualItemScores(map) {
    try { localStorage.setItem(MANUAL_ITEM_SCORES_KEY, JSON.stringify(map || {})); } catch (e) {}
  }

  const arState = {
    loaded: false,
    omrExams: [],
    omrScans: [],
    omrClasses: null,
    remedialSubs: [],
    raporConfig: {
      formulaMode: 'adaptive_best',
      harianMode: 'max',
      wHigher: 60,
      wLower: 40,
      wModul: 40,
      wUlangan: 35,
      wUas: 25,
      remedialMaxCap: 78,
      pengayaanMaxCap: 95,
      kktp: 75
    },
    uasScores: {},
    peerAvgs: {},
    sourceType: 'omr', // 'omr' | 'lms_course' | 'comprehensive' | 'manual' | 'manipulatif'
    compModuleFilter: 'all', // 'all' | specific moduleId
    compOverrides: loadCompOverrides(), // key `${kelas}|${stuIdOrName}` -> { [indKey]: number }
    manipTargetPassPct: 80, // 50 | 80 | custom
    manipPassMin: 75,
    manipPassMax: 94,
    manipFailMin: 55,
    manipFailMax: 74,
    manualQuestionCount: 30,
    manualInputMode: 'auto_from_final', // 'auto_from_final' | 'per_item'
    manualScores: loadManualScores(), // key `${kelas}|${stuIdOrName}` -> number (0..100)
    manualItemScores: loadManualItemScores(), // key `${kelas}|${stuIdOrName}` -> number[] per item
    dataMode: 'real', // 'real' (Data Asli kenyataan + remedial online) | 'laporan' (Data Laporan administrasi KKTP)
    selectedExamId: '',
    selectedCourseId: '',
    selectedClasses: ['XII.A'],
    exportMode: 'single_3sheets', // 'single_3sheets' | 'single_multisheet' | 'multi_files'
    previewKelas: 'XII.A',
    previewSheet: 'analisis', // 'analisis' | 'remedial' | 'pengayaan'
    customStudentOverrides: {}, // key `${kelas}|${stuKey}` -> { remedialScore, remedialAct, pengayaanScore, pengayaanAct }
    meta: loadSavedMeta()
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  const KD_TEMPLATES = {
    '10|Ganjil|Fikih': 'Konsep Fikih dan Sejarah Perkembangannya; Ketentuan Pemulasaraan Jenazah; Zakat, Infak, Sedekah; Wakaf, Hibah, Hadiah; Ketentuan Kurban dan Akikah; Ketentuan Ibadah Haji dan Umrah beserta Problematikanya',
    '10|Genap|Fikih': 'Akad, Ihyaul Mawaat, Jual Beli, Khiyar, Salam, Hajr dan Riba; Musaqah, Muzara\'ah dan Mukhabarah; Mudharabah, Murabahah, Qiradl, Syirkah dan Syuf\'ah; Wakalah, Shulhu, Dlaman, Kafalah, Wadiah dan Rahn; Bank Syariah, Asuransi Syariah, Pinjaman & Transaksi Online',
    '10|Ganjil|Akidah Akhlak': 'Sifat Wajib, Mustahil dan Jaiz Allah Swt.; Asmaul Husna (al-Karim, al-Mu\'min, al-Wakil, al-Matin, al-Jami\', al-Hafiz, al-Rafi\', al-Wahhab, al-Raqib, al-Mubdi\', al-Muhyi, al-Hayyu, al-Qayyum, al-Akhir, al-Mujib, al-Awwal); Akhlak Terpuji (Hikmah, Iffah, Syaja\'ah, \'Adalah); Adab Berbakti kepada Orang Tua dan Guru',
    '10|Genap|Akidah Akhlak': 'Pemahaman Islam Wasathiyah (Moderat); Menghindari Akhlak Tercela (Hubbud Dunya, Hasad, Ujub, Sombong, Riya, Syahwat, Ghadhab, Licik, Tamak, Zhalim, Diskriminatif) melalui Tazkiyatun Nufus; Adab Mengunjungi Orang Sakit; Kisah Keteladanan Nabi Luth a.s.',
    '11|Ganjil|Akidah Akhlak': 'Sejarah Ilmu Kalam; Aliran-Aliran Ilmu Kalam (Khawarij, Syiah, Murji\'ah, Jabariyah, Qadariyah, Mu\'tazilah, Ahlussunnah wal Jama\'ah); Menghindari Dosa Besar (Membunuh, Liwat, LGBT, Khamar, Judi, Mencuri, Durhaka, Meninggalkan Salat, Harta Anak Yatim, Korupsi); Adab Berpakaian, Berhias, Perjalanan, Bertamu & Menerima Tamu; Kisah Fatimah Az-Zahra R.A. & Uwais Al-Qarni',
    '11|Genap|Akidah Akhlak': 'Menghindari Akhlak Tercela (Israf, Tabdzir, Bakhil); Syariat, Tarekat, Hakikat dan Makrifat; Inti Ajaran Tasawuf (Imam Junaid Al-Bagdadi, Rabi\'ah Al-Adawiyah, Al-Ghazali, Syekh Abdul Qadir Al-Jailani); Kisah Abdurrahman bin Auf & Abu Dzar Al-Ghifari R.A.',
    '12|Ganjil|Akidah Akhlak': 'Asmaul Husna (al-\'Afuww, ar-Razzaq, al-Malik, al-Hasib, al-Hadi, al-Khaliq, al-Hakim); Sikap Tasamuh, Musawah, Tawasuth, Ukhuwah; Menghindari Nifaq, Keras Hati, Ghadhab; Adab Bergaul dengan Sebaya, yang Lebih Tua, Lebih Muda & Lawan Jenis; Kisah Kesufian 4 Imam Mazhab (Hanafi, Malik, Syafi\'i, Ahmad bin Hambal)',
    '12|Genap|Akidah Akhlak': 'Dalil dan Fakta Kematian, Husnul Khatimah, Su\'ul Khatimah dan Alam Barzah; Akhlak Terpuji (Kerja Keras, Kolaboratif, Fastabiqul Khairat, Optimis, Dinamis, Kreatif, Inovatif & Etika Berorganisasi); Menghindari Fitnah, Hoaks, Namimah, Tajassus dan Ghibah; Kisah Keteladanan Kyai Khalil al-Bangkalani, KH. Hasyim Asy\'ari & KH. Ahmad Dahlan'
  };

  function parseGradeFromClass(kelasStr) {
    const u = String(kelasStr || '').toUpperCase();
    if (/^(XII|12)\b/.test(u)) return '12';
    if (/^(XI|11)\b/.test(u)) return '11';
    if (/^(X|10)\b/.test(u)) return '10';
    return '12';
  }

  function normalizeSemKey(sem) {
    return /genap/i.test(String(sem || '')) ? 'Genap' : 'Ganjil';
  }

  function normalizeSubjKey(subj) {
    return /fikih|fiqih/i.test(String(subj || '')) ? 'Fikih' : 'Akidah Akhlak';
  }

  function resolveSubjectForClass(kelasStr, metaObj) {
    const m = metaObj || arState.meta;
    const gr = parseGradeFromClass(kelasStr);
    if (m.subjectByGrade && norm(m.subjectByGrade[gr])) return norm(m.subjectByGrade[gr]);
    if (gr !== '10' && /fikih|fiqih/i.test(m.subject || '')) return 'Akidah Akhlak';
    return norm(m.subject) || 'Akidah Akhlak';
  }

  function kdCompositeKey(grade, metaObj) {
    const semKey = normalizeSemKey(metaObj && metaObj.semester);
    const subjVal = resolveSubjectForClass(grade, metaObj);
    const subjKey = normalizeSubjKey(subjVal);
    return `${grade}|${semKey}|${subjKey}`;
  }

  function resolveKdForClass(kelasStr, metaObj) {
    const m = metaObj || arState.meta;
    const gr = parseGradeFromClass(kelasStr);
    const key = kdCompositeKey(gr, m);
    if (m.kdByKey && norm(m.kdByKey[key])) return norm(m.kdByKey[key]);
    if (KD_TEMPLATES[key]) return KD_TEMPLATES[key];
    const fallbackAkidah = KD_TEMPLATES[`${gr}|${normalizeSemKey(m.semester)}|Akidah Akhlak`];
    return fallbackAkidah || norm(m.kdMateri) || '-';
  }

  function colLetter(col1) {
    let n = col1;
    let s = '';
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s || 'A';
  }

  function deterministicRange(seedStr, minV, maxV) {
    let h = 2166136261;
    const str = String(seedStr || 'stu');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const span = Math.max(1, maxV - minV + 1);
    return minV + (Math.abs(h) % span);
  }

  async function ensureOmrDataLoaded(force) {
    if (arState.loaded && !force) return;
    const [res, remRes] = await Promise.all([
      window.LmsApi.callApi('t_omrList', {}),
      window.LmsApi.callApi('t_remedialList', {}).catch(() => null)
    ]);
    if (remRes && remRes.ok) {
      if (Array.isArray(remRes.submissions)) arState.remedialSubs = remRes.submissions;
      if (remRes.raporConfig) arState.raporConfig = { ...arState.raporConfig, ...remRes.raporConfig };
      if (remRes.uasScores && typeof remRes.uasScores === 'object') arState.uasScores = remRes.uasScores;
      if (remRes.peerAvgs && typeof remRes.peerAvgs === 'object') arState.peerAvgs = remRes.peerAvgs;
    }
    if (res && res.ok) {
      arState.omrExams = res.exams || [];
      arState.omrScans = res.scans || [];
      arState.omrClasses = res.omrClasses || (window.OmrEngine ? window.OmrEngine.defaultClassConfig() : null);
      if (!arState.selectedExamId && arState.omrExams.length) {
        arState.selectedExamId = arState.omrExams[0].id;
        syncMetaFromSelectedSource(null);
      }
      arState.loaded = true;
    }
  }

  function listAllKnownClasses(host) {
    const fromStudents = (host && host.students || [])
      .filter((s) => s.jenis !== 'uji_coba' && s.kelas)
      .map((s) => norm(s.kelas).toUpperCase());
    const fromOmr = (window.OmrEngine && arState.omrClasses)
      ? window.OmrEngine.listEffectiveClasses(arState.omrClasses).map((k) => norm(k).toUpperCase())
      : [];
    const set = Array.from(new Set([...fromStudents, ...fromOmr])).filter(Boolean);
    return set.sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  }

  function syncMetaFromSelectedSource(host) {
    if (arState.sourceType === 'omr') {
      const ex = arState.omrExams.find((x) => x.id === arState.selectedExamId);
      if (!ex) return;
      arState.meta.subject = ex.subject || arState.meta.subject;
      arState.meta.semester = ex.semester || arState.meta.semester;
      if (ex.config && ex.config.kktp) arState.meta.kktp = Number(ex.config.kktp);
      if (ex.config && ex.config.author) arState.meta.teacherName = ex.config.author;

      const qs = ex.questions || [];
      const types = [];
      if (qs.some((q) => q.qType === 'pg')) types.push('Pilihan Ganda');
      if (qs.some((q) => q.qType === 'pgk')) types.push('Pilihan Ganda Kompleks');
      if (qs.some((q) => q.qType === 'isian')) types.push('Isian Singkat');
      if (types.length) arState.meta.bentukTesAnalisis = types.join(' dan ');

      const topics = Array.from(new Set(qs.map((q) => norm(q.topic)).filter(Boolean)));
      if (topics.length) arState.meta.kdMateri = topics.join('; ');
      else if (ex.title) arState.meta.kdMateri = ex.title;

      if (Array.isArray(ex.classes) && ex.classes.length) {
        arState.selectedClasses = ex.classes.slice();
        arState.previewKelas = ex.classes[0];
      }
    } else if (arState.sourceType === 'comprehensive') {
      arState.meta.bentukTesAnalisis = 'Asesmen Menyeluruh LMS (Pretes, Modul, Sebaya, UH OMR, Remedial → Rapor)';
      if (arState.raporConfig && arState.raporConfig.kktp) arState.meta.kktp = Number(arState.raporConfig.kktp);
    } else if (host) {
      const course = (host.courses || []).find((c) => c.id === arState.selectedCourseId) || (host.courses || [])[0];
      if (!course) return;
      arState.selectedCourseId = course.id;
      arState.meta.subject = course.subject || course.mapel || (course.title.toLowerCase().includes('fikih') ? 'Fikih' : 'Akidah Akhlak');
      const sem = (host.semesters || []).find((s) => s.id === course.semesterId);
      if (sem && sem.semester) arState.meta.semester = sem.semester;
      const cMods = (host.modules || []).filter((m) => m.courseId === course.id).sort((a, b) => (a.order || 0) - (b.order || 0));
      if (cMods.length) {
        arState.meta.kdMateri = cMods.map((m) => m.title).join('; ');
        arState.meta.kktp = Number(cMods[0].kkm || 75);
      }
      arState.meta.bentukTesAnalisis = 'Refleksi, Tugas Mandiri, Proyek & Tes Akhir Modul';
    }
    saveMeta(arState.meta);
  }

  function distributeManualScoreToItems(targetScore, items, seedStr) {
    const score = clamp(Number(targetScore || 0), 0, 100);
    const out = items.map(() => 0);
    if (score <= 0 || !items.length) return out;
    if (score >= 100) return items.map((it) => it.maxScore);
    const order = items.map((it, idx) => ({
      idx,
      maxScore: it.maxScore,
      rank: deterministicRange(`${seedStr}:q:${idx}`, 1, 10000)
    })).sort((a, b) => a.rank - b.rank);

    let rem = score;
    for (let i = 0; i < order.length && rem > 0.01; i++) {
      const o = order[i];
      if (rem >= o.maxScore - 0.01) {
        out[o.idx] = o.maxScore;
        rem = Math.round((rem - o.maxScore) * 100) / 100;
      } else if (i === order.length - 1 || rem < 2.5) {
        out[o.idx] = Math.round(clamp(rem, 0, o.maxScore) * 100) / 100;
        rem = 0;
      }
    }
    if (rem > 0.01) {
      for (let i = 0; i < order.length && rem > 0.01; i++) {
        const o = order[i];
        const room = Math.round((o.maxScore - out[o.idx]) * 100) / 100;
        if (room > 0.01) {
          const add = Math.min(room, rem);
          out[o.idx] = Math.round((out[o.idx] + add) * 100) / 100;
          rem = Math.round((rem - add) * 100) / 100;
        }
      }
    }
    return out;
  }

  /* ===================== KALKULATOR RAPOR MENYELURUH (SINKRON LMS) ===================== */
  function calculateRaporComp(avgModul, avgUlangan, avgPeerRaw, uasScore, cfg) {
    const c = cfg || arState.raporConfig || {};
    const fMode = c.formulaMode || 'adaptive_best';
    const hMode = c.harianMode || 'max';
    const wHigher = Number(c.wHigher ?? 60);
    const wLower = Number(c.wLower ?? 40);
    const hasMod = avgModul !== null && avgModul !== undefined && !isNaN(Number(avgModul));
    const hasUh = avgUlangan !== null && avgUlangan !== undefined && !isNaN(Number(avgUlangan));
    const hasPeer = avgPeerRaw !== null && avgPeerRaw !== undefined && avgPeerRaw !== '' && !isNaN(Number(avgPeerRaw));
    const vMod = hasMod ? clamp(Math.round(Number(avgModul)), 0, 98) : 0;
    const vUh = hasUh ? clamp(Math.round(Number(avgUlangan)), 0, 98) : 0;
    const vPeer = hasPeer ? clamp(Math.round(Number(avgPeerRaw)), 0, 98) : 0;

    let nilaiHarian = vMod;
    let harianSource = 'Modul LMS';
    let harianPathKey = 'modul';
    if (hMode === 'max') {
      const candidates = [
        { val: vMod, has: hasMod && vMod > 0, label: 'Modul LMS', key: 'modul' },
        { val: vUh, has: hasUh && vUh > 0, label: 'UH OMR', key: 'omr' },
        { val: vPeer, has: hasPeer && vPeer > 0, label: 'Penilaian Sebaya', key: 'sebaya' }
      ];
      candidates.sort((a, b) => b.val - a.val);
      nilaiHarian = candidates[0].val;
      const topList = candidates.filter((x) => x.val === nilaiHarian && x.val > 0);
      if (topList.length > 1) {
        harianSource = `Seimbang (${topList.map((x) => x.label).join(' = ')})`;
        harianPathKey = 'balanced';
      } else if (topList.length === 1) {
        harianSource = topList[0].label;
        harianPathKey = topList[0].key;
      } else {
        harianSource = 'Belum Ada Nilai';
        harianPathKey = 'none';
      }
    } else if (hMode === 'avg') {
      const activeVals = [hasMod && vMod > 0 ? vMod : null, hasUh && vUh > 0 ? vUh : null, hasPeer && vPeer > 0 ? vPeer : null].filter((v) => v !== null);
      nilaiHarian = activeVals.length ? Math.round(activeVals.reduce((a, b) => a + b, 0) / activeVals.length) : 0;
      harianSource = 'Rata-Rata Jalur Aktif';
      harianPathKey = 'balanced';
    } else if (hMode === 'ulangan_only') {
      nilaiHarian = vUh;
      harianSource = 'UH OMR';
      harianPathKey = 'omr';
    } else if (hMode === 'sebaya_only') {
      nilaiHarian = vPeer;
      harianSource = 'Penilaian Sebaya';
      harianPathKey = 'sebaya';
    } else {
      nilaiHarian = vMod;
      harianSource = 'Modul LMS';
      harianPathKey = 'modul';
    }

    const hasUas = uasScore !== null && uasScore !== undefined && uasScore !== '' && !isNaN(Number(uasScore));
    const numUas = hasUas ? clamp(Math.round(Number(uasScore)), 0, 98) : null;
    let raporEst = 0;
    if (!hasUas) {
      raporEst = clamp(nilaiHarian, 0, 98);
    } else if (fMode === 'weighted_classic') {
      const tw = Math.max(1, Number(c.wModul || 40) + Number(c.wUlangan || 35) + Number(c.wUas || 25));
      raporEst = clamp(Math.round((vMod * Number(c.wModul || 40) + vUh * Number(c.wUlangan || 35) + numUas * Number(c.wUas || 25)) / tw), 0, 98);
    } else {
      const hi = Math.max(nilaiHarian, numUas);
      const lo = Math.min(nilaiHarian, numUas);
      raporEst = clamp(Math.round((hi * wHigher + lo * wLower) / Math.max(1, wHigher + wLower)), 0, 98);
    }

    const harianLbl = hMode === 'max' ? 'Tertinggi (Modul/OMR/Sebaya)' : hMode === 'avg' ? 'Rata-Rata Jalur' : harianSource;
    const formulaLabel = fMode === 'weighted_classic'
      ? `Bobot Klasik (${c.wModul || 40}% Modul + ${c.wUlangan || 35}% UH + ${c.wUas || 25}% UAS)`
      : `Diferensiasi (${wHigher}% Tertinggi + ${wLower}% Terendah: Harian [${harianLbl}] vs UAS)`;

    return {
      nilaiHarian,
      harianSource,
      harianPathKey,
      hasUas,
      uasScore: numUas,
      raporEst,
      formulaLabel
    };
  }

  /* ===================== PENYUSUN DATA ANALISIS PER KELAS / GABUNGAN ===================== */
  function buildDatasetForClasses(host, classesList, combinedLabel) {
    const meta = arState.meta;
    const kktp = Number(meta.kktp || 75);
    const targetClasses = (classesList || []).map((k) => norm(k).toUpperCase()).filter(Boolean);
    const isComprehensive = arState.sourceType === 'comprehensive';

    // 1. Tentukan daftar butir soal / kolom penilaian (1..Q) beserta bobot maksimal skalanya (total = 100)
    let items = [];
    const activeOmrExam = arState.sourceType === 'omr'
      ? (arState.omrExams.find((x) => x.id === arState.selectedExamId) || arState.omrExams[0] || null)
      : null;

    if (isComprehensive) {
      const allInds = getCompIndicators(meta);
      const enabledInds = allInds.filter((ind) => ind.enabled !== false);
      const useInds = enabledInds.length ? enabledInds : DEFAULT_COMP_INDICATORS.slice(0, 6);
      items = useInds.map((ind, idx) => ({
        no: idx + 1,
        id: ind.key,
        key: ind.key,
        code: ind.key,
        qType: 'indikator',
        group: ind.group || 'Penilaian',
        label: norm(ind.label) || ind.key,
        isCustom: Boolean(ind.isCustom),
        rawMax: 100,
        maxScore: 98
      }));
    } else if (arState.sourceType === 'omr' && activeOmrExam && (activeOmrExam.questions || []).length) {
      // Urutkan soal: PG terlebih dahulu, lalu PGK, lalu Isian Singkat (persis pola contoh Excel guru 1..20 PG @2.5, 21..30 PGK @5)
      const orderRank = { pg: 1, pgk: 2, isian: 3 };
      const sortedQs = activeOmrExam.questions.slice().sort((a, b) => (orderRank[a.qType] || 9) - (orderRank[b.qType] || 9));
      const cfg = activeOmrExam.config || {};
      const resolveRawW = (q) => {
        if (cfg.weightMode === 'equal') return 1;
        if (cfg.weightMode === 'by_type') {
          return q.qType === 'isian' ? Number(cfg.customIsianWeight || 5) : q.qType === 'pgk' ? Number(cfg.customPgkWeight || 5) : Number(cfg.customPgWeight || 2.5);
        }
        return Number(q.weight || (q.qType === 'isian' ? 5 : q.qType === 'pgk' ? 4 : 2));
      };
      const rawSum = sortedQs.reduce((s, q) => s + resolveRawW(q), 0) || 100;
      const scale = 100 / rawSum;
      items = sortedQs.map((q, idx) => {
        const rawW = resolveRawW(q);
        const maxScore = Math.round(rawW * scale * 100) / 100;
        return {
          no: idx + 1,
          id: q.id,
          code: q.code,
          qType: q.qType,
          label: `${idx + 1}`,
          rawMax: rawW,
          maxScore
        };
      });
    } else if (arState.sourceType === 'lms_course') {
      const cid = arState.selectedCourseId || ((host.courses && host.courses[0] && host.courses[0].id) || '');
      const cMods = (host.modules || []).filter((m) => m.courseId === cid).sort((a, b) => (a.order || 0) - (b.order || 0));
      if (cMods.length) {
        const eachMax = Math.round((100 / cMods.length) * 100) / 100;
        items = cMods.map((m, idx) => ({
          no: idx + 1,
          id: m.id,
          code: m.id,
          qType: 'modul',
          label: `M${idx + 1}`,
          rawMax: 100,
          maxScore: idx === cMods.length - 1 ? Math.round((100 - eachMax * (cMods.length - 1)) * 100) / 100 : eachMax
        }));
      }
    } else if (arState.sourceType === 'manual' || arState.sourceType === 'manipulatif') {
      const cnt = clamp(Number(arState.manualQuestionCount || 30), 5, 50);
      if (cnt === 30) {
        for (let i = 1; i <= 30; i++) {
          items.push({ no: i, id: `M${i}`, code: `M${i}`, qType: i <= 20 ? 'pg' : 'pgk', label: `${i}`, rawMax: i <= 20 ? 2.5 : 5, maxScore: i <= 20 ? 2.5 : 5 });
        }
      } else {
        const each = Math.round((100 / cnt) * 100) / 100;
        for (let i = 1; i <= cnt; i++) {
          const ms = i === cnt ? Math.round((100 - each * (cnt - 1)) * 100) / 100 : each;
          items.push({ no: i, id: `M${i}`, code: `M${i}`, qType: 'pg', label: `${i}`, rawMax: ms, maxScore: ms });
        }
      }
    }

    // Fallback default 30 soal (20 PG @ 2.5 + 10 PGK @ 5 = 100, persis template contoh Excel) bila paket belum punya soal
    if (!items.length) {
      for (let i = 1; i <= 30; i++) {
        items.push({
          no: i,
          id: `Q${i}`,
          code: `Q${i}`,
          qType: i <= 20 ? 'pg' : 'pgk',
          label: `${i}`,
          rawMax: i <= 20 ? 2.5 : 5,
          maxScore: i <= 20 ? 2.5 : 5
        });
      }
    }

    // Peta aktivitas LMS untuk ringkasan jam aktif & integritas pada Analisis Menyeluruh
    const actByStu = {};
    ((host && host.activities) || []).forEach((a) => {
      if (a && a.siswaId) actByStu[a.siswaId] = a;
    });
    const examById = {};
    (arState.omrExams || []).forEach((ex) => { examById[ex.id] = ex; });

    // 2. Kumpulkan daftar siswa pada kelas terpilih (urut kelas lalu abjad nama)
    const rosterStudents = (host && host.students || [])
      .filter((s) => s.jenis !== 'uji_coba' && targetClasses.includes(norm(s.kelas).toUpperCase()))
      .sort((a, b) => {
        const ka = norm(a.kelas).toUpperCase(), kb = norm(b.kelas).toUpperCase();
        return ka === kb ? String(a.nama || '').localeCompare(String(b.nama || '')) : ka.localeCompare(kb, 'id', { numeric: true });
      });

    // Kumpulkan scan OMR yang cocok dengan kelas terpilih
    const examScans = activeOmrExam
      ? (arState.omrScans || []).filter((sc) => sc.examId === activeOmrExam.id && targetClasses.includes(norm(sc.kelas).toUpperCase()))
      : [];

    const usedScanIds = new Set();
    const rows = [];

    const buildRowFromStudentAndScan = (stu, scan, kelasName, rollIdxInClass) => {
      const itemScores = items.map(() => 0);
      const itemHasData = items.map(() => !isComprehensive);
      let hasAttempt = false;
      let compMeta = null;

      const stuName = (stu && stu.nama) || (scan && scan.studentName) || `Siswa #${rollIdxInClass}`;
      const stuIdVal = (stu && stu.id) || (scan && scan.siswaId) || '';
      const stuKey = `${kelasName}|${stuIdVal || stuName}`;

      if (isComprehensive) {
        const gr = parseGradeFromClass(kelasName);
        const semKey = normalizeSemKey(meta.semester);
        const subjEff = resolveSubjectForClass(kelasName, meta);
        const subjKey = normalizeSubjKey(subjEff);

        // Saring progres modul sesuai jenjang + semester + mapel kelas (fallback ke semua progres siswa jika kosong)
        const allMyProg = (host && host.progress || []).filter((pr) => pr.siswaId === stuIdVal);
        let filteredProg = allMyProg;
        if (arState.compModuleFilter && arState.compModuleFilter !== 'all') {
          filteredProg = allMyProg.filter((pr) => pr.moduleId === arState.compModuleFilter);
        } else if (allMyProg.length && host && Array.isArray(host.courses)) {
          const strictCourseIds = new Set(host.courses.filter((c) =>
            String(c.gradeLevel || '') === gr &&
            new RegExp(semKey, 'i').test(c.semesterId || c.title || '') &&
            normalizeSubjKey(c.subject || c.title || '') === subjKey
          ).map((c) => c.id));
          const subjCourseIds = new Set(host.courses.filter((c) =>
            String(c.gradeLevel || '') === gr &&
            normalizeSubjKey(c.subject || c.title || '') === subjKey
          ).map((c) => c.id));
          const strictHit = allMyProg.filter((pr) => strictCourseIds.has(pr.courseId));
          const subjHit = allMyProg.filter((pr) => subjCourseIds.has(pr.courseId));
          filteredProg = strictHit.length ? strictHit : (subjHit.length ? subjHit : allMyProg);
        }

        const avgField = (fn, guardFn) => {
          const vals = filteredProg
            .filter((p) => !guardFn || guardFn(p))
            .map(fn)
            .filter((v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v)))
            .map((v) => clamp(Number(v), 0, 98));
          return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
        };

        let vPretest = avgField((p) => p.pretestBest, (p) => Number(p.pretestAttempts || 0) > 0 || Number(p.pretestBest || 0) > 0);
        let vRefleksi = avgField((p) => p.reflectionScore, (p) => Boolean(p.reflectionSubmittedAt) || Number(p.reflectionScore || 0) > 0);
        let vMandiri = avgField((p) => p.independentScore, (p) => Boolean(p.independentSubmittedAt) || Number(p.independentScore || 0) > 0);
        let vProyek = avgField((p) => p.projectScore, (p) => Boolean(p.projectSubmittedAt) || Number(p.projectScore || 0) > 0);
        let vTesAkhir = avgField((p) => p.finalBest, (p) => Boolean(p.finalDoneAt) || Number(p.finalAttempts || 0) > 0 || Number(p.finalBest || 0) > 0);
        let vModul = avgField(
          (p) => (p.integrity && p.integrity.flagged && p.integrity.authenticScore != null) ? p.integrity.authenticScore : p.totalScore,
          (p) => Boolean(p.aiGradedAt || p.finalDoneAt) || Number(p.totalScore || 0) > 0
        );

        // Nilai Ulangan Harian OMR (sinkron mapel jika tersedia, fallback semua OMR siswa)
        const allMyScans = (arState.omrScans || []).filter((sc) =>
          (sc.siswaId && sc.siswaId === stuIdVal) ||
          (norm(sc.kelas).toUpperCase() === kelasName && norm(sc.studentName).toUpperCase() === norm(stuName).toUpperCase())
        );
        const subjScans = allMyScans.filter((sc) => {
          const ex = examById[sc.examId];
          return ex && normalizeSubjKey(ex.subject || ex.title || '') === subjKey;
        });
        const useScans = subjScans.length ? subjScans : allMyScans;
        let vOmr = null;
        if (useScans.length) {
          const scanVals = useScans.map((sc) => {
            const remMatch = (arState.remedialSubs || []).find((r) => r.siswaId === stuIdVal && r.examId === sc.examId);
            const best = remMatch ? Math.max(Number(sc.totalScore || 0), Number(remMatch.finalExamScore || remMatch.cappedScore || 0)) : Number(sc.totalScore || 0);
            return clamp(Math.round(best), 0, 98);
          });
          vOmr = Math.round(scanVals.reduce((a, b) => a + b, 0) / scanVals.length);
        }

        // Nilai Penilaian Sebaya & Presentasi
        const rawPeer = arState.peerAvgs && stuIdVal && arState.peerAvgs[stuIdVal] !== undefined && arState.peerAvgs[stuIdVal] !== ''
          ? clamp(Math.round(Number(arState.peerAvgs[stuIdVal])), 0, 98) : null;
        let vSebaya = rawPeer;

        // Nilai Remedial / Pengayaan online siswa
        const myRemSubs = (arState.remedialSubs || []).filter((r) => r.siswaId === stuIdVal);
        let vRemedial = null;
        if (myRemSubs.length) {
          const remVals = myRemSubs.map((r) => r.cappedScore ?? r.finalExamScore).filter((v) => v !== null && v !== undefined && v !== '' && !isNaN(Number(v))).map((v) => clamp(Math.round(Number(v)), 0, 98));
          if (remVals.length) vRemedial = Math.max(...remVals);
        }

        // Nilai UAS (dari tab Perkiraan Nilai Rapor)
        let vUas = (arState.uasScores && stuIdVal && arState.uasScores[stuIdVal] !== undefined && arState.uasScores[stuIdVal] !== '')
          ? clamp(Math.round(Number(arState.uasScores[stuIdVal])), 0, 98) : null;

        // Mode Laporan Administrasi: pertahankan nilai asli siswa, lengkapi komponen yang kosong secara realistis & terukur
        if (arState.dataMode === 'laporan') {
          const pct = clamp(Number(arState.manipTargetPassPct ?? 80), 0, 100);
          const hVal = deterministicRange(`compRep:${stuKey}`, 1, 100);
          const shouldPass = hVal <= pct;
          const baseTarget = shouldPass
            ? deterministicRange(`compPass:${stuKey}`, Math.max(kktp, 76), 94)
            : deterministicRange(`compFail:${stuKey}`, Math.max(52, kktp - 18), Math.max(55, kktp - 2));
          if (vPretest === null) vPretest = clamp(baseTarget - deterministicRange(`compPre:${stuKey}`, 12, 26), 40, 82);
          if (vRefleksi === null) vRefleksi = clamp(baseTarget + deterministicRange(`compRef:${stuKey}`, -4, 4), 50, 96);
          if (vMandiri === null) vMandiri = clamp(baseTarget + deterministicRange(`compMnd:${stuKey}`, -5, 5), 50, 96);
          if (vProyek === null) vProyek = clamp(baseTarget + deterministicRange(`compPrj:${stuKey}`, -3, 6), 52, 98);
          if (vTesAkhir === null) vTesAkhir = clamp(baseTarget + deterministicRange(`compFin:${stuKey}`, -6, 4), 48, 96);
          if (vModul === null) vModul = clamp(Math.round((vRefleksi * 0.2 + vMandiri * 0.25 + vProyek * 0.25 + vTesAkhir * 0.3)), 48, 98);
          if (vOmr === null) vOmr = clamp(baseTarget + deterministicRange(`compOmr:${stuKey}`, -6, 5), 48, 96);
          if (vSebaya === null) vSebaya = clamp(baseTarget + deterministicRange(`compSeb:${stuKey}`, -2, 6), 55, 96);
          if (vRemedial === null && Math.max(vModul, vOmr, vSebaya) < kktp) {
            vRemedial = deterministicRange(`compRem:${stuKey}`, kktp, Math.min(82, kktp + 4));
          }
        }

        // Terapkan override manual guru (edit langsung sel atau upload template Excel menyeluruh)
        const cOv = arState.compOverrides[stuKey] || {};
        const pickVal = (key, defVal) => (cOv[key] !== undefined && cOv[key] !== '' && cOv[key] !== null && !isNaN(Number(cOv[key])))
          ? clamp(Math.round(Number(cOv[key])), 0, 98) : defVal;

        vPretest = pickVal('pretest', vPretest);
        vRefleksi = pickVal('refleksi', vRefleksi);
        vMandiri = pickVal('mandiri', vMandiri);
        vProyek = pickVal('proyek', vProyek);
        vTesAkhir = pickVal('tes_akhir', vTesAkhir);
        vModul = pickVal('nilai_modul', vModul);
        vOmr = pickVal('omr', vOmr);
        vSebaya = pickVal('sebaya', vSebaya);
        vRemedial = pickVal('remedial', vRemedial);
        vUas = pickVal('uas', vUas);

        // Hitung Nilai Harian & Perkiraan Rapor sesuai rumus LMS (studentOutcomes.js)
        const raporCalc = calculateRaporComp(vModul, vOmr, vSebaya, vUas, arState.raporConfig);
        const vHarian = pickVal('harian', (vModul !== null || vOmr !== null || vSebaya !== null) ? raporCalc.nilaiHarian : null);
        // Jika guru override Nilai Harian manual, hitung ulang rapor berdasarkan Harian baru vs UAS
        let vRapor = raporCalc.raporEst;
        if (cOv.harian !== undefined && cOv.harian !== '' && vHarian !== null) {
          const c = arState.raporConfig || {};
          if (vUas === null) vRapor = clamp(vHarian, 0, 98);
          else {
            const wH = Number(c.wHigher ?? 60), wL = Number(c.wLower ?? 40);
            vRapor = clamp(Math.round((Math.max(vHarian, vUas) * wH + Math.min(vHarian, vUas) * wL) / Math.max(1, wH + wL)), 0, 98);
          }
        }

        const valByKey = {
          pretest: vPretest,
          refleksi: vRefleksi,
          mandiri: vMandiri,
          proyek: vProyek,
          tes_akhir: vTesAkhir,
          nilai_modul: vModul,
          omr: vOmr,
          sebaya: vSebaya,
          remedial: vRemedial,
          harian: vHarian,
          uas: vUas
        };

        items.forEach((it, idx) => {
          const rawV = it.isCustom ? pickVal(it.key, null) : valByKey[it.key];
          if (rawV !== null && rawV !== undefined && !isNaN(Number(rawV))) {
            itemScores[idx] = clamp(Math.round(Number(rawV)), 0, 98);
            itemHasData[idx] = true;
            hasAttempt = true;
          } else {
            itemScores[idx] = 0;
            itemHasData[idx] = false;
          }
        });

        // Jam aktif & status integritas LMS (bila modul LmsActivity & activities tersedia)
        const actRec = stuIdVal ? actByStu[stuIdVal] : null;
        const activeSec = Number((actRec && actRec.validActiveSec) || 0);
        const activeHours = Math.round((activeSec / 3600) * 10) / 10;
        let isActivityAnomaly = false;
        if (window.LmsActivity && stu) {
          try {
            const ev = window.LmsActivity.evaluateStudentActivity(stu, actRec, allMyProg, []);
            isActivityAnomaly = Boolean(ev && ev.isAnomaly);
          } catch (e) {}
        }

        const akhirRef = (vModul !== null && vModul > 0) ? vModul : ((vTesAkhir !== null && vTesAkhir > 0) ? vTesAkhir : ((vHarian !== null && vHarian > 0) ? vHarian : null));
        const gainVal = (vPretest !== null && vPretest > 0 && akhirRef !== null && akhirRef > 0) ? Math.round(akhirRef - vPretest) : null;

        compMeta = {
          valByKey,
          raporEst: vRapor,
          harianSource: raporCalc.harianSource,
          harianPathKey: raporCalc.harianPathKey,
          hasUas: vUas !== null,
          gain: gainVal,
          activeHours,
          activeSec,
          isActivityAnomaly,
          harianOverridden: cOv.harian !== undefined && cOv.harian !== ''
        };
      } else if (arState.sourceType === 'omr') {
        if (scan) {
          hasAttempt = true;
          usedScanIds.add(scan.id);
          const detByQid = {};
          const detByCode = {};
          (scan.details || []).forEach((d) => {
            if (d.status === 'kosong' || d.status === 'duplikat' || d.status === 'penalti_kuota' || d.status === 'kode_tidak_valid') return;
            if (d.questionId) detByQid[d.questionId] = d;
            if (d.code) detByCode[d.code] = d;
          });
          const isianByQid = {};
          const isianByCode = {};
          (scan.isianReview || []).forEach((ir) => {
            if (ir.questionId) isianByQid[ir.questionId] = ir;
            if (ir.code) isianByCode[ir.code] = ir;
          });

          items.forEach((it, idx) => {
            if (it.qType === 'isian') {
              const hit = isianByQid[it.id] || isianByCode[it.code];
              if (hit) {
                const ratio = hit.ratio !== undefined ? Number(hit.ratio) : (Number(hit.maxPoints) > 0 ? Number(hit.points || 0) / Number(hit.maxPoints) : 0);
                itemScores[idx] = Math.round(clamp(ratio, 0, 1) * it.maxScore * 100) / 100;
              }
            } else {
              const hit = detByQid[it.id] || detByCode[it.code];
              if (hit) {
                const ratio = hit.ratio !== undefined ? Number(hit.ratio) : (Number(hit.maxPoints) > 0 ? Number(hit.points || 0) / Number(hit.maxPoints) : 0);
                itemScores[idx] = Math.round(clamp(ratio, 0, 1) * it.maxScore * 100) / 100;
              }
            }
          });

          // Apabila nilai scan di-override guru atau jumlah soal di LJK < jumlah seluruh bank soal, sesuaikan proporsional agar Total Nilai akurat
          const sumItems = itemScores.reduce((a, b) => a + b, 0);
          const targetTot = Number(scan.totalScore || 0);
          if (targetTot > 0 && sumItems > 0 && Math.abs(Math.round(sumItems) - targetTot) >= 2) {
            const factor = targetTot / sumItems;
            for (let i = 0; i < itemScores.length; i++) {
              itemScores[i] = Math.round(Math.min(items[i].maxScore, itemScores[i] * factor) * 100) / 100;
            }
          } else if (targetTot > 0 && sumItems === 0) {
            // Scan manual override tanpa rincian slot: distribusikan proporsional
            const ratioAll = clamp(targetTot / 100, 0, 1);
            for (let i = 0; i < itemScores.length; i++) {
              itemScores[i] = Math.round(items[i].maxScore * ratioAll * 100) / 100;
            }
          }
        }
      } else if (arState.sourceType === 'manipulatif') {
        hasAttempt = true;
        const pct = clamp(Number(arState.manipTargetPassPct ?? 80), 0, 100);
        const hVal = deterministicRange(`manip:${kelasName}:${stu && stu.id ? stu.id : rollIdxInClass}`, 1, 100);
        const passMin = Math.max(Number(arState.meta.kktp || 75), Number(arState.manipPassMin || 75));
        const passMax = Math.min(98, Math.max(passMin, Number(arState.manipPassMax || 94)));
        const failMin = Math.max(0, Number(arState.manipFailMin || 55));
        const failMax = Math.min(passMin - 1, Math.max(failMin, Number(arState.manipFailMax || 74)));
        const targetScore = hVal <= pct
          ? deterministicRange(`manipS:${kelasName}:${stu && stu.id ? stu.id : rollIdxInClass}`, passMin, passMax)
          : deterministicRange(`manipF:${kelasName}:${stu && stu.id ? stu.id : rollIdxInClass}`, failMin, failMax);
        const dist = distributeManualScoreToItems(Math.min(98, targetScore), items, `${kelasName}|${(stu && stu.id) || rollIdxInClass}`);
        for (let i = 0; i < items.length; i++) itemScores[i] = dist[i];
      } else if (arState.sourceType === 'manual') {
        const mKey = stuKey;
        if (arState.manualInputMode === 'per_item') {
          const arr = arState.manualItemScores[mKey];
          if (Array.isArray(arr) && arr.length) {
            hasAttempt = arr.some((v) => Number(v || 0) > 0);
            for (let i = 0; i < items.length; i++) {
              itemScores[i] = Math.min(items[i].maxScore, Math.max(0, Number(arr[i] || 0)));
            }
          }
        } else {
          const rawManual = arState.manualScores[mKey];
          if (rawManual !== undefined && rawManual !== '' && rawManual !== null && !isNaN(Number(rawManual))) {
            hasAttempt = true;
            const dist = distributeManualScoreToItems(Number(rawManual), items, mKey);
            for (let i = 0; i < items.length; i++) itemScores[i] = dist[i];
          }
        }
      } else {
        // Sumber Nilai Modul LMS
        const stuId = stu && stu.id;
        items.forEach((it, idx) => {
          const p = (host.progress || []).find((pr) => pr.siswaId === stuId && pr.moduleId === it.id);
          if (p && p.totalScore !== null && p.totalScore !== '' && p.totalScore !== undefined) {
            hasAttempt = true;
            const ratio = clamp(Number(p.totalScore || 0) / 100, 0, 1);
            itemScores[idx] = Math.round(it.maxScore * ratio * 100) / 100;
          }
        });
      }

      const rawTotal = itemScores.reduce((a, b) => a + b, 0);
      const totalScore = isComprehensive
        ? clamp(Math.round(compMeta ? compMeta.raporEst : 0), 0, 98)
        : clamp((scan && scan.totalScore !== undefined && arState.sourceType === 'omr' && Math.abs(rawTotal - Number(scan.totalScore)) <= 2)
          ? Math.round(Number(scan.totalScore))
          : Math.round(rawTotal), 0, 98);

      const ov = arState.customStudentOverrides[stuKey] || {};
      const isTuntas = totalScore >= kktp;
      const predicate = totalScore >= 90 ? 'A' : totalScore >= 80 ? 'B' : totalScore >= kktp ? 'C' : 'D';

      // Cari pengajuan remedial / pengayaan online nyata siswa
      const matchedRemSub = (arState.remedialSubs || []).find((sub) =>
        sub.siswaId === stuIdVal &&
        sub.mode === 'remedial' &&
        (arState.sourceType !== 'omr' || !activeOmrExam || !sub.examId || sub.examId === activeOmrExam.id)
      );
      const matchedPengSub = (arState.remedialSubs || []).find((sub) =>
        sub.siswaId === stuIdVal &&
        sub.mode === 'pengayaan' &&
        (arState.sourceType !== 'omr' || !activeOmrExam || !sub.examId || sub.examId === activeOmrExam.id)
      );

      const MIX_REM_ACTS = [
        'Mengerjakan ulang soal yang masih keliru',
        'Membuat poster materi dan menjelaskannya',
        'Membuat 3-5 soal HOTS beserta pembahasan',
        'Pemaparan materi dan penilaian sebaya',
        'Infaq ke masjid/madrasah dan refleksi tertulis'
      ];
      const MIX_PENG_ACTS = [
        'Membuat project video pembelajaran',
        'Membuat poster materi dan menjelaskannya',
        'Menyusun soal HOTS dan pembahasan',
        'Pemaparan materi dan penilaian sebaya'
      ];
      const resolveDefaultRemAct = () => meta.kegiatanRemedial === '__MIX__'
        ? MIX_REM_ACTS[deterministicRange(stuKey + ':mixR', 0, MIX_REM_ACTS.length - 1)]
        : meta.kegiatanRemedial;
      const resolveDefaultPengAct = () => meta.kegiatanPengayaan === '__MIX__'
        ? MIX_PENG_ACTS[deterministicRange(stuKey + ':mixP', 0, MIX_PENG_ACTS.length - 1)]
        : meta.kegiatanPengayaan;

      let remScoreDefault = '';
      let remActDefault = resolveDefaultRemAct();
      let pengScoreDefault = '';
      let pengActDefault = resolveDefaultPengAct();

      if (arState.dataMode === 'real' && arState.sourceType !== 'manipulatif') {
        if (matchedRemSub) {
          const stLbl = matchedRemSub.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Dinilai AI';
          const shortTask = norm(matchedRemSub.submissionText) ? ` — ${norm(matchedRemSub.submissionText).slice(0, 60)}` : '';
          remScoreDefault = matchedRemSub.cappedScore ?? matchedRemSub.finalExamScore ?? '';
          remActDefault = `${matchedRemSub.optionLabel || resolveDefaultRemAct()}${shortTask} (${stLbl})`;
        } else {
          remScoreDefault = '';
          remActDefault = meta.kegiatanRemedial === '__MIX__' ? resolveDefaultRemAct() : 'Belum Mengajukan Remedial Online';
        }
        if (matchedPengSub) {
          const stLbl = matchedPengSub.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Dinilai AI';
          const shortTask = norm(matchedPengSub.submissionText) ? ` — ${norm(matchedPengSub.submissionText).slice(0, 60)}` : '';
          pengScoreDefault = matchedPengSub.cappedScore ?? matchedPengSub.finalExamScore ?? totalScore;
          pengActDefault = `${matchedPengSub.optionLabel || resolveDefaultPengAct()}${shortTask} (${stLbl})`;
        } else {
          pengScoreDefault = isTuntas ? totalScore : '';
          pengActDefault = meta.kegiatanPengayaan === '__MIX__' ? resolveDefaultPengAct() : 'Belum Mengajukan Pengayaan Online';
        }
      } else {
        // Mode Data Laporan Administrasi / Manipulatif: tetap mencatat data asli siswa yang benar-benar mengerjakan remedial/pengayaan
        // dengan nilai yang adil dan lebih tinggi daripada siswa yang hanya mendapat penyesuaian administratif KKTP.
        const adminRemBase = meta.remedialScoreMode === 'kktp_flat'
          ? kktp
          : meta.remedialScoreMode === 'empty'
          ? ''
          : deterministicRange(stuKey + ':rem', kktp, Math.min(82, kktp + 5));

        const adminPengBase = meta.pengayaanScoreMode === 'keep_original'
          ? totalScore
          : meta.pengayaanScoreMode === 'empty'
          ? ''
          : deterministicRange(stuKey + ':peng', Math.max(kktp + 1, totalScore), Math.min(92, Math.max(kktp + 4, totalScore + 3)));

        if (matchedRemSub) {
          const stLbl = matchedRemSub.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Dinilai AI';
          const shortTask = norm(matchedRemSub.submissionText) ? ` — ${norm(matchedRemSub.submissionText).slice(0, 60)}` : '';
          const realSc = Number(matchedRemSub.cappedScore ?? matchedRemSub.finalExamScore ?? kktp);
          const fairFloor = adminRemBase !== '' ? Math.min(95, Number(adminRemBase) + 3) : kktp;
          remScoreDefault = Math.max(realSc, fairFloor);
          remActDefault = `${matchedRemSub.optionLabel || resolveDefaultRemAct()}${shortTask} (${stLbl})`;
        } else {
          remScoreDefault = adminRemBase;
          remActDefault = resolveDefaultRemAct();
        }

        if (matchedPengSub) {
          const stLbl = matchedPengSub.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Dinilai AI';
          const shortTask = norm(matchedPengSub.submissionText) ? ` — ${norm(matchedPengSub.submissionText).slice(0, 60)}` : '';
          const realSc = Number(matchedPengSub.cappedScore ?? matchedPengSub.finalExamScore ?? totalScore);
          const fairFloor = adminPengBase !== '' ? Math.min(98, Number(adminPengBase) + 3) : Math.min(98, totalScore + 3);
          pengScoreDefault = Math.min(98, Math.max(realSc, fairFloor, totalScore));
          pengActDefault = `${matchedPengSub.optionLabel || resolveDefaultPengAct()}${shortTask} (${stLbl})`;
        } else {
          pengScoreDefault = adminPengBase;
          pengActDefault = resolveDefaultPengAct();
        }
      }

      rows.push({
        stuKey,
        siswaId: stuIdVal,
        nama: stuName,
        kelas: kelasName,
        setLabel: targetClasses.length > 1 ? kelasName : ((scan && scan.setCode) || ''),
        hasAttempt,
        itemScores,
        itemHasData,
        totalScore,
        predicate,
        dayaSerapPct: Math.round(totalScore),
        tuntas: isTuntas,
        keterangan: isTuntas ? 'Tuntas' : 'Remedial',
        compMeta,
        remedialAct: ov.remedialAct !== undefined ? ov.remedialAct : remActDefault,
        remedialScore: ov.remedialScore !== undefined ? (ov.remedialScore === '' ? '' : Math.min(98, Number(ov.remedialScore))) : (remScoreDefault === '' ? '' : Math.min(98, Number(remScoreDefault))),
        pengayaanAct: ov.pengayaanAct !== undefined ? ov.pengayaanAct : pengActDefault,
        pengayaanScore: ov.pengayaanScore !== undefined ? (ov.pengayaanScore === '' ? '' : Math.min(98, Number(ov.pengayaanScore))) : (pengScoreDefault === '' ? '' : Math.min(98, Number(pengScoreDefault)))
      });
    };

    // Cocokkan roster tiap kelas dengan hasil scan OMR
    const byClassRoster = {};
    rosterStudents.forEach((s) => {
      const k = norm(s.kelas).toUpperCase();
      (byClassRoster[k] = byClassRoster[k] || []).push(s);
    });

    targetClasses.forEach((kls) => {
      const clsRoster = byClassRoster[kls] || [];
      const clsScans = examScans.filter((sc) => norm(sc.kelas).toUpperCase() === kls);

      clsRoster.forEach((stu, idx) => {
        const rollPad = String(idx + 1).padStart(2, '0');
        const matchedScan = clsScans.find((sc) =>
          (sc.siswaId && sc.siswaId === stu.id) ||
          (norm(sc.rollNo).padStart(2, '0') === rollPad) ||
          (norm(sc.studentName).toUpperCase() === norm(stu.nama).toUpperCase())
        ) || null;

        if (matchedScan || meta.includeUnscannedRoster || arState.sourceType === 'lms_course' || arState.sourceType === 'manual' || isComprehensive) {
          buildRowFromStudentAndScan(stu, matchedScan, kls, idx + 1);
        }
      });

      // Tambahkan scan tambahan di kelas tsb yang namanya belum ada di roster Satu Data
      if (arState.sourceType === 'omr') {
        clsScans.forEach((sc) => {
          if (!usedScanIds.has(sc.id)) {
            buildRowFromStudentAndScan(null, sc, kls, clsRoster.length + 1);
          }
        });
      }
    });

    const remedialRows = rows.filter((r) => !r.tuntas);
    const pengayaanRows = rows.filter((r) => r.tuntas);
    const avgScore = rows.length ? Math.round((rows.reduce((s, r) => s + r.totalScore, 0) / rows.length) * 100) / 100 : 0;

    let compSummary = null;
    if (isComprehensive) {
      const indicatorStats = items.map((it, idx) => {
        const validVals = rows
          .filter((r) => r.itemHasData && r.itemHasData[idx])
          .map((r) => Number(r.itemScores[idx] || 0));
        const avg = validVals.length ? Math.round((validVals.reduce((a, b) => a + b, 0) / validVals.length) * 10) / 10 : 0;
        const max = validVals.length ? Math.max(...validVals) : 0;
        const minPos = validVals.length ? Math.min(...validVals) : 0;
        const tuntasCnt = validVals.filter((v) => v >= kktp).length;
        const tuntasPct = rows.length ? Math.round((tuntasCnt / rows.length) * 100) : 0;
        return { key: it.key, label: it.label, filledCount: validVals.length, avg, max, minPos, tuntasCount: tuntasCnt, tuntasPct };
      });
      const predCounts = { A: 0, B: 0, C: 0, D: 0 };
      const pathCounts = { modul: 0, omr: 0, sebaya: 0, balanced: 0, none: 0 };
      const gains = [];
      let totalActiveSec = 0;
      let activeStuCnt = 0;
      let anomalyCnt = 0;
      rows.forEach((r) => {
        predCounts[r.predicate] = (predCounts[r.predicate] || 0) + 1;
        if (r.compMeta) {
          pathCounts[r.compMeta.harianPathKey] = (pathCounts[r.compMeta.harianPathKey] || 0) + 1;
          if (r.compMeta.gain !== null && r.compMeta.gain !== undefined) gains.push(r.compMeta.gain);
          if (r.compMeta.activeSec > 0) {
            totalActiveSec += r.compMeta.activeSec;
            activeStuCnt++;
          }
          if (r.compMeta.isActivityAnomaly) anomalyCnt++;
        }
      });
      const avgGain = gains.length ? Math.round((gains.reduce((a, b) => a + b, 0) / gains.length) * 10) / 10 : null;
      const avgActiveSec = activeStuCnt ? Math.round(totalActiveSec / activeStuCnt) : 0;
      const avgActiveHours = activeStuCnt ? Math.round((avgActiveSec / 3600) * 10) / 10 : 0;
      const avgActiveLabel = !activeStuCnt
        ? ''
        : (window.LmsActivity && window.LmsActivity.formatDuration)
        ? window.LmsActivity.formatDuration(avgActiveSec)
        : (avgActiveSec >= 3600 ? `${Math.floor(avgActiveSec / 3600)}j ${Math.floor((avgActiveSec % 3600) / 60)}m` : `${Math.max(1, Math.round(avgActiveSec / 60))} mnt`);
      const sampleCalc = calculateRaporComp(80, 80, 80, 80, arState.raporConfig);
      compSummary = {
        indicatorStats,
        predCounts,
        pathCounts,
        avgGain,
        gainSampleCount: gains.length,
        avgActiveHours,
        avgActiveLabel,
        activeStuCnt,
        anomalyCnt,
        raporMax: rows.length ? Math.max(...rows.map((r) => r.totalScore)) : 0,
        raporMin: rows.length ? Math.min(...rows.map((r) => r.totalScore)) : 0,
        formulaLabel: sampleCalc.formulaLabel
      };
    }

    return {
      kelasLabel: combinedLabel || (targetClasses.length === 1 ? targetClasses[0] : targetClasses.join(', ')),
      targetClasses,
      kktp,
      isComprehensive,
      compSummary,
      items,
      rows,
      remedialRows,
      pengayaanRows,
      tuntasCount: pengayaanRows.length,
      remedialCount: remedialRows.length,
      tuntasPct: rows.length ? Math.round((pengayaanRows.length / rows.length) * 100) : 0,
      avgScore
    };
  }

  /* ===================== GENERATOR WORKBOOK EXCEL (.XLSX) PRESISI TINGGI ===================== */
  function sanitizeSheetName(name, fallback) {
    const clean = String(name || fallback || 'Sheet').replace(/[\\/?*[\]:]/g, '_').trim();
    return clean.slice(0, 31) || 'Sheet';
  }

  async function generateAndDownloadExcelUsingExcelJs(datasetsWithPrefix, filename) {
    const wb = new window.ExcelJS.Workbook();
    wb.creator = arState.meta.teacherName || 'LMS MAN 1 Musi Banyuasin';
    wb.created = new Date();

    const applyExcelPageSetup = (ws, paperName, orientation) => {
      const pMap = { A4: 9, Letter: 1, Legal: 5, F4: 5 };
      ws.properties.defaultRowHeight = paperName === 'F4' ? 16.5 : 15;
      ws.pageSetup = {
        paperSize: pMap[paperName] || 9,
        orientation: orientation === 'portrait' ? 'portrait' : 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 1,
        horizontalCentered: true,
        verticalCentered: false,
        margins: { left: 0.2, right: 0.2, top: 0.22, bottom: 0.22, header: 0.1, footer: 0.1 }
      };
    };

    const thinBorder = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } }
    };

    // Jika mode multi-sheet per kelas (>1 dataset), tambahkan sheet Rekap_Keseluruhan di paling depan
    if (datasetsWithPrefix.length > 1) {
      const wsSum = wb.addWorksheet('Rekap_Keseluruhan');
      applyExcelPageSetup(wsSum, arState.meta.paperAnalisis || 'A4', arState.meta.orientAnalisis || 'landscape');
      wsSum.mergeCells('A1:G1');
      const sumSubjs = Array.from(new Set(datasetsWithPrefix.map((e) => resolveSubjectForClass(e.dataset.kelasLabel, arState.meta)))).join(' & ');
      wsSum.getCell('A1').value = `REKAPITULASI ANALISIS ASESMEN — ${(sumSubjs || arState.meta.subject).toUpperCase()} (${arState.meta.schoolName})`;
      wsSum.getCell('A1').font = { bold: true, size: 12 };
      wsSum.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
      const hdr = ['No', 'Kelas', 'Jumlah Peserta Didik', 'Tuntas Individu', 'Belum Tuntas (Remedial)', 'Persentase Ketuntasan', 'Rata-Rata Nilai'];
      hdr.forEach((txt, idx) => {
        const c = wsSum.getCell(3, idx + 1);
        c.value = txt;
        c.font = { bold: true };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        c.border = thinBorder;
        c.alignment = { horizontal: 'center', vertical: 'middle' };
      });
      datasetsWithPrefix.forEach((entry, idx) => {
        const ds = entry.dataset;
        const rowVals = [idx + 1, ds.kelasLabel, ds.rows.length, ds.tuntasCount, ds.remedialCount, ds.rows.length ? ds.tuntasCount / ds.rows.length : 0, ds.avgScore];
        for (let col = 1; col <= 7; col++) {
          const cell = wsSum.getCell(4 + idx, col);
          cell.value = rowVals[col - 1];
          cell.border = thinBorder;
          if (col === 6) cell.numFmt = '0%';
          if (col === 7) cell.numFmt = '0.00';
          if (col !== 2) cell.alignment = { horizontal: 'center' };
        }
      });
      wsSum.columns = [{ width: 6 }, { width: 16 }, { width: 22 }, { width: 18 }, { width: 24 }, { width: 22 }, { width: 18 }];
      wsSum.pageSetup.printArea = `A1:G${3 + datasetsWithPrefix.length}`;
    }

    datasetsWithPrefix.forEach(({ prefix, dataset }) => {
      const meta = arState.meta;
      const kktp = dataset.kktp;
      const Q = dataset.items.length;
      const slotCount = Math.max(1, dataset.rows.length);
      const lastQColIdx = 2 + Q;
      const totColIdx = 3 + Q;
      const dsColIdx = 4 + Q;
      const ketColIdx = 5 + Q;
      const lastQCol = colLetter(lastQColIdx);
      const totCol = colLetter(totColIdx);
      const dsCol = colLetter(dsColIdx);
      const ketCol = colLetter(ketColIdx);

      const sAnalisisName = sanitizeSheetName(prefix ? `${prefix}_Analisis` : 'Analisis');
      const sRemedialName = sanitizeSheetName(prefix ? `${prefix}_Remedial` : 'Remedial');
      const sPengayaanName = sanitizeSheetName(prefix ? `${prefix}_Pengayaan` : 'Pengayaan');

      /* ---------- 1. SHEET ANALISIS ---------- */
      const isComp = Boolean(dataset.isComprehensive);
      const wsA = wb.addWorksheet(sAnalisisName);
      applyExcelPageSetup(wsA, arState.meta.paperAnalisis || 'A4', arState.meta.orientAnalisis || 'landscape');
      wsA.mergeCells(`A1:${ketCol}1`);
      wsA.getCell('A1').value = isComp ? 'LAPORAN ANALISIS PENILAIAN MENYELURUH & PERKIRAAN RAPOR' : 'ANALISIS ASESMEN';
      wsA.getCell('A1').font = { bold: true, size: 13 };
      wsA.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
      wsA.getRow(1).height = 24;

      const subjForCls = resolveSubjectForClass(dataset.kelasLabel, meta);
      const metaRowsA = [
        ['NAMA SEKOLAH', `: ${meta.schoolName}`],
        ['MATA PELAJARAN', `: ${subjForCls}`],
        ['KELAS ', `: ${dataset.kelasLabel}`],
        ['SEMESTER', `: ${meta.semester}`],
        [isComp ? 'CAKUPAN PENILAIAN' : 'BENTUK TES', `: ${meta.bentukTesAnalisis}`],
        [isComp ? 'KKTP & RUMUS RAPOR' : 'KKTP', isComp && dataset.compSummary ? `: ${kktp}  |  ${dataset.compSummary.formulaLabel}` : `: ${kktp}`],
        ['KD/Materi Pokok', `: ${resolveKdForClass(dataset.kelasLabel, meta)}`]
      ];
      metaRowsA.forEach(([lbl, val], i) => {
        const rn = 2 + i;
        wsA.getCell(rn, 2).value = lbl;
        wsA.getCell(rn, 2).font = { bold: true, size: 10 };
        const cVal = wsA.getCell(rn, 3);
        cVal.value = val;
        cVal.font = { size: 10 };
        if (lbl === 'KD/Materi Pokok' || (isComp && rn >= 6)) {
          wsA.mergeCells(rn, 3, rn, ketColIdx);
          cVal.alignment = { wrapText: true, vertical: 'top' };
          if (lbl === 'KD/Materi Pokok') {
            const estLines = Math.max(1, Math.ceil(String(val || '').length / 105));
            wsA.getRow(rn).height = Math.max(20, estLines * 14.5);
          }
        }
      });

      // Baris 9 & 10: Header Tabel Analisis (tanpa kolom SET)
      wsA.mergeCells('A9:B9');
      wsA.getCell('A9').value = isComp ? 'Identitas Peserta Didik' : 'Jenis Soal';
      wsA.mergeCells(`C9:${lastQCol}9`);
      wsA.getCell('C9').value = isComp ? 'Indikator Penilaian Menyeluruh LMS (Skala 0–98)' : 'Soal Nomor';
      wsA.mergeCells(`${totCol}9:${ketCol}9`);
      wsA.getCell(`${totCol}9`).value = isComp ? 'Capaian Rapor' : 'Hasil Analisis';

      wsA.getCell('A10').value = 'No';
      wsA.getCell('B10').value = 'Nama Peserta Didik';
      dataset.items.forEach((it, idx) => {
        wsA.getCell(10, 3 + idx).value = it.label || it.no;
      });
      wsA.getCell(10, totColIdx).value = isComp ? 'Nilai Rapor' : 'Total Nilai';
      wsA.getCell(10, dsColIdx).value = isComp ? 'Predikat' : 'Daya Serap';
      wsA.getCell(10, ketColIdx).value = 'Keterangan';

      [9, 10].forEach((rn) => {
        wsA.getRow(rn).height = (rn === 10 && isComp) ? 26 : 20;
        for (let c = 1; c <= ketColIdx; c++) {
          const cell = wsA.getCell(rn, c);
          cell.font = { bold: true, size: isComp && rn === 10 ? 9.5 : 10 };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isComp ? 'FFD1FAE5' : 'FFE2E8F0' } };
          cell.border = thinBorder;
          cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        }
      });

      // Peta indeks kolom indikator untuk rumus hidup Excel (Analisis Menyeluruh)
      const compColIdxByKey = {};
      if (isComp) {
        dataset.items.forEach((it, idx) => { compColIdxByKey[it.key] = 3 + idx; });
      }
      const cfgR = arState.raporConfig || {};
      const wH = Number(cfgR.wHigher ?? 60);
      const wL = Number(cfgR.wLower ?? 40);

      // Baris Siswa (11 .. 10 + slotCount, tanpa baris kosong berlebih)
      const startRow = 11;
      const endRow = 10 + slotCount;
      const sumRangeEnd = endRow;

      for (let i = 0; i < slotCount; i++) {
        const rn = startRow + i;
        const stu = dataset.rows[i] || null;
        wsA.getCell(rn, 1).value = i + 1;
        wsA.getCell(rn, 1).alignment = { horizontal: 'center' };
        if (stu) {
          wsA.getCell(rn, 2).value = stu.nama;
          dataset.items.forEach((it, qIdx) => {
            const c = wsA.getCell(rn, 3 + qIdx);
            c.alignment = { horizontal: 'center' };
            if (isComp) {
              const hasD = stu.itemHasData && stu.itemHasData[qIdx];
              const canFormulaHarian = it.key === 'harian' && (cfgR.harianMode || 'max') === 'max' &&
                !(stu.compMeta && stu.compMeta.harianOverridden) &&
                compColIdxByKey.nilai_modul && compColIdxByKey.omr && compColIdxByKey.sebaya;
              if (canFormulaHarian && hasD) {
                const mL = colLetter(compColIdxByKey.nilai_modul);
                const oL = colLetter(compColIdxByKey.omr);
                const sL = colLetter(compColIdxByKey.sebaya);
                c.value = { formula: `MAX(${mL}${rn},${oL}${rn},${sL}${rn})`, result: Number(stu.itemScores[qIdx] || 0) };
                c.numFmt = '0';
                c.font = { bold: true };
              } else if (hasD) {
                const val = Number(stu.itemScores[qIdx] || 0);
                c.value = val;
                c.numFmt = '0';
                if (it.key === 'harian') c.font = { bold: true };
                else if (it.key !== 'pretest' && val < kktp) c.font = { color: { argb: 'FFB45309' } };
              } else {
                c.value = null;
              }
            } else {
              c.value = Number(stu.itemScores[qIdx] || 0);
            }
          });

          const cTot = wsA.getCell(rn, totColIdx);
          if (isComp) {
            if ((cfgR.formulaMode || 'adaptive_best') === 'adaptive_best' && compColIdxByKey.harian && compColIdxByKey.uas) {
              const hL = colLetter(compColIdxByKey.harian);
              const uL = colLetter(compColIdxByKey.uas);
              cTot.value = {
                formula: `IF(ISNUMBER(${uL}${rn}),MIN(98,ROUND((MAX(IF(ISNUMBER(${hL}${rn}),${hL}${rn},0),${uL}${rn})*${wH}+MIN(IF(ISNUMBER(${hL}${rn}),${hL}${rn},0),${uL}${rn})*${wL})/${Math.max(1, wH + wL)},0)),IF(ISNUMBER(${hL}${rn}),MIN(98,${hL}${rn}),0))`,
                result: stu.totalScore
              };
            } else {
              cTot.value = stu.totalScore;
            }
          } else {
            cTot.value = { formula: `ROUND(SUM(C${rn}:${lastQCol}${rn}),0)`, result: stu.totalScore };
          }
          cTot.numFmt = '0';
          cTot.font = { bold: true };
          cTot.alignment = { horizontal: 'center' };

          const cDs = wsA.getCell(rn, dsColIdx);
          if (isComp) {
            cDs.value = { formula: `IF(${totCol}${rn}>=90,"A",IF(${totCol}${rn}>=80,"B",IF(${totCol}${rn}>=${kktp},"C","D")))`, result: stu.predicate };
            cDs.font = { bold: true };
          } else {
            cDs.value = { formula: `${totCol}${rn}/100`, result: stu.totalScore / 100 };
            cDs.numFmt = '0%';
          }
          cDs.alignment = { horizontal: 'center' };

          const cKet = wsA.getCell(rn, ketColIdx);
          cKet.value = { formula: `IF(${totCol}${rn}>${kktp - 1}, "Tuntas", "Remedial")`, result: stu.keterangan };
          cKet.alignment = { horizontal: 'center' };
          cKet.font = { bold: true, color: { argb: stu.tuntas ? 'FF047857' : 'FFB45309' } };
        }
        for (let c = 1; c <= ketColIdx; c++) {
          wsA.getCell(rn, c).border = thinBorder;
        }
      }

      // Baris Statistik Bawah (langsung rapat di bawah baris siswa)
      const f1 = endRow + 1;
      const f2 = f1 + 1;
      const f3 = f1 + 2;
      const f4 = f1 + 3;
      const f5 = f1 + 4;
      const filledEndRow = Math.max(startRow, startRow + dataset.rows.length - 1);
      const stuCnt = Math.max(1, dataset.rows.length);

      const footerLabels = isComp
        ? [
            [f1, 'Rata-Rata Kelas'],
            [f2, 'Nilai Tertinggi'],
            [f3, 'Nilai Terendah'],
            [f4, `Siswa Tuntas (≥${kktp})`],
            [f5, 'Persentase Ketuntasan']
          ]
        : [
            [f1, 'Jumlah Skor'],
            [f2, 'Jumlah Skor Maksimal'],
            [f3, 'Presentase Daya Serap'],
            [f4, 'Jumlah Siswa Tuntas'],
            [f5, 'Presentase siswa tuntas']
          ];
      footerLabels.forEach(([rn, lbl]) => {
        wsA.mergeCells(`A${rn}:B${rn}`);
        wsA.getCell(rn, 1).value = lbl;
        wsA.getCell(rn, 1).font = { bold: true, size: 10 };
        for (let c = 1; c <= ketColIdx; c++) {
          wsA.getCell(rn, c).border = thinBorder;
          wsA.getCell(rn, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });

      if (isComp) {
        const stats = (dataset.compSummary && dataset.compSummary.indicatorStats) || [];
        dataset.items.forEach((it, qIdx) => {
          const colIdx = 3 + qIdx;
          const L = colLetter(colIdx);
          const st = stats[qIdx] || { avg: 0, max: 0, minPos: 0, tuntasCount: 0, tuntasPct: 0 };

          const c1 = wsA.getCell(f1, colIdx);
          c1.value = { formula: `IF(COUNT(${L}${startRow}:${L}${sumRangeEnd})>0,AVERAGE(${L}${startRow}:${L}${sumRangeEnd}),0)`, result: st.avg };
          c1.numFmt = '0.0';
          c1.font = { bold: true };
          c1.alignment = { horizontal: 'center' };

          const c2 = wsA.getCell(f2, colIdx);
          c2.value = { formula: `IF(COUNT(${L}${startRow}:${L}${sumRangeEnd})>0,MAX(${L}${startRow}:${L}${sumRangeEnd}),0)`, result: st.max };
          c2.numFmt = '0';
          c2.alignment = { horizontal: 'center' };

          const c3 = wsA.getCell(f3, colIdx);
          c3.value = { formula: `IF(COUNT(${L}${startRow}:${L}${sumRangeEnd})>0,MIN(${L}${startRow}:${L}${sumRangeEnd}),0)`, result: st.minPos };
          c3.numFmt = '0';
          c3.alignment = { horizontal: 'center' };

          const c4 = wsA.getCell(f4, colIdx);
          c4.value = { formula: `COUNTIF(${L}${startRow}:${L}${sumRangeEnd},">=${kktp}")`, result: st.tuntasCount };
          c4.numFmt = '0';
          c4.alignment = { horizontal: 'center' };

          const c5 = wsA.getCell(f5, colIdx);
          c5.value = { formula: `IF(COUNTA($B$${startRow}:$B$${sumRangeEnd})>0,${L}${f4}/COUNTA($B$${startRow}:$B$${sumRangeEnd}),0)`, result: st.tuntasCount / stuCnt };
          c5.numFmt = '0%';
          c5.alignment = { horizontal: 'center' };
        });

        // Statistik kolom Nilai Rapor pada f1..f5
        const rAvg = wsA.getCell(f1, totColIdx);
        rAvg.value = { formula: `IF(COUNT(${totCol}${startRow}:${totCol}${sumRangeEnd})>0,AVERAGE(${totCol}${startRow}:${totCol}${sumRangeEnd}),0)`, result: dataset.avgScore };
        rAvg.numFmt = '0.0'; rAvg.font = { bold: true }; rAvg.alignment = { horizontal: 'center' };

        const rMax = wsA.getCell(f2, totColIdx);
        rMax.value = { formula: `IF(COUNT(${totCol}${startRow}:${totCol}${sumRangeEnd})>0,MAX(${totCol}${startRow}:${totCol}${sumRangeEnd}),0)`, result: dataset.compSummary ? dataset.compSummary.raporMax : 0 };
        rMax.numFmt = '0'; rMax.font = { bold: true }; rMax.alignment = { horizontal: 'center' };

        const rMin = wsA.getCell(f3, totColIdx);
        rMin.value = { formula: `IF(COUNT(${totCol}${startRow}:${totCol}${sumRangeEnd})>0,MIN(${totCol}${startRow}:${totCol}${sumRangeEnd}),0)`, result: dataset.compSummary ? dataset.compSummary.raporMin : 0 };
        rMin.numFmt = '0'; rMin.alignment = { horizontal: 'center' };

        const rTun = wsA.getCell(f4, totColIdx);
        rTun.value = { formula: `COUNTIF(${totCol}${startRow}:${totCol}${sumRangeEnd},">=${kktp}")`, result: dataset.tuntasCount };
        rTun.numFmt = '0'; rTun.font = { bold: true }; rTun.alignment = { horizontal: 'center' };

        const rPct = wsA.getCell(f5, totColIdx);
        rPct.value = { formula: `IF(COUNTA($B$${startRow}:$B$${sumRangeEnd})>0,${totCol}${f4}/COUNTA($B$${startRow}:$B$${sumRangeEnd}),0)`, result: dataset.rows.length ? dataset.tuntasCount / dataset.rows.length : 0 };
        rPct.numFmt = '0%'; rPct.font = { bold: true }; rPct.alignment = { horizontal: 'center' };

        wsA.getCell(f1, dsColIdx).value = dataset.avgScore >= 90 ? 'A' : dataset.avgScore >= 80 ? 'B' : dataset.avgScore >= kktp ? 'C' : 'D';
        wsA.getCell(f1, dsColIdx).font = { bold: true }; wsA.getCell(f1, dsColIdx).alignment = { horizontal: 'center' };
        wsA.getCell(f1, ketColIdx).value = { formula: `IF(${totCol}${f1}>=${kktp},"Tuntas","Belum Tuntas")`, result: dataset.avgScore >= kktp ? 'Tuntas' : 'Belum Tuntas' };
        wsA.getCell(f1, ketColIdx).font = { bold: true }; wsA.getCell(f1, ketColIdx).alignment = { horizontal: 'center' };
      } else {
        dataset.items.forEach((it, qIdx) => {
          const colIdx = 3 + qIdx;
          const L = colLetter(colIdx);
          const colSum = dataset.rows.reduce((s, r) => s + Number(r.itemScores[qIdx] || 0), 0);
          const colMax = stuCnt * it.maxScore;
          const colTuntasCnt = dataset.rows.filter((r) => Number(r.itemScores[qIdx] || 0) >= it.maxScore - 0.001).length;

          const c1 = wsA.getCell(f1, colIdx);
          c1.value = { formula: `SUM(${L}${startRow}:${L}${sumRangeEnd})`, result: Math.round(colSum * 100) / 100 };
          c1.alignment = { horizontal: 'center' };

          const c2 = wsA.getCell(f2, colIdx);
          c2.value = { formula: `(COUNTA($B$${startRow}:$B$${sumRangeEnd})*${it.maxScore})`, result: Math.round(colMax * 100) / 100 };
          c2.alignment = { horizontal: 'center' };

          const c3 = wsA.getCell(f3, colIdx);
          c3.value = { formula: `IF(${L}${f2}>0,${L}${f1}/${L}${f2},0)`, result: colMax > 0 ? colSum / colMax : 0 };
          c3.numFmt = '0%';
          c3.alignment = { horizontal: 'center' };

          const c4 = wsA.getCell(f4, colIdx);
          c4.value = { formula: `COUNTIF(${L}${startRow}:${L}${sumRangeEnd},${it.maxScore})`, result: colTuntasCnt };
          c4.alignment = { horizontal: 'center' };

          const c5 = wsA.getCell(f5, colIdx);
          c5.value = { formula: `IF(COUNTA($B$${startRow}:$B$${sumRangeEnd})>0,${L}${f4}/COUNTA($B$${startRow}:$B$${sumRangeEnd}),0)`, result: colTuntasCnt / stuCnt };
          c5.numFmt = '0%';
          c5.alignment = { horizontal: 'center' };
        });

        // Rata-rata Total Nilai di baris Jumlah Skor
        const cAvgTot = wsA.getCell(f1, totColIdx);
        cAvgTot.value = { formula: `IF(COUNTA($B$${startRow}:$B$${filledEndRow})>0,AVERAGE(${totCol}${startRow}:${totCol}${filledEndRow}),0)`, result: dataset.avgScore };
        cAvgTot.numFmt = '0.00';
        cAvgTot.font = { bold: true };
        cAvgTot.alignment = { horizontal: 'center' };

        const cAvgDs = wsA.getCell(f1, dsColIdx);
        cAvgDs.value = { formula: `${totCol}${f1}/100`, result: dataset.avgScore / 100 };
        cAvgDs.numFmt = '0%';
        cAvgDs.font = { bold: true };
        cAvgDs.alignment = { horizontal: 'center' };

        const cAvgKet = wsA.getCell(f1, ketColIdx);
        cAvgKet.value = { formula: `IF(${totCol}${f1}>=${kktp}, "Tuntas", "Belum Tuntas")`, result: dataset.avgScore >= kktp ? 'Tuntas' : 'Belum Tuntas' };
        cAvgKet.font = { bold: true };
        cAvgKet.alignment = { horizontal: 'center' };
      }

      // Ringkasan Bawah & Tanda Tangan
      const s1 = f5 + 2;
      const s2 = s1 + 1;
      wsA.getCell(s1, 2).value = isComp ? 'RINGKASAN EKSEKUTIF HOLISTIK LMS:' : 'HASIL ANALISIS DARI DATA YANG DIDAPAT:';
      wsA.getCell(s1, 2).font = { bold: true };

      if (isComp && dataset.compSummary) {
        const cs = dataset.compSummary;
        const spanCols = Math.max(3, ketColIdx - 2);
        const w1 = Math.max(1, Math.floor(spanCols / 3));
        const w2 = Math.max(1, Math.floor((spanCols - w1) / 2));
        const b1s = 3, b1e = Math.min(ketColIdx, b1s + w1 - 1);
        const b2s = Math.min(ketColIdx, b1e + 1), b2e = Math.min(ketColIdx, b2s + w2 - 1);
        const b3s = Math.min(ketColIdx, b2e + 1), b3e = ketColIdx;

        const gainTxt = cs.avgGain !== null ? `${cs.avgGain >= 0 ? '+' : ''}${cs.avgGain} poin` : '—';
        const boxes = [
          [b1s, b1e, 'TUNTAS RAPOR & RATA-RATA', `${dataset.tuntasCount}/${dataset.rows.length} (${dataset.tuntasPct}%) • Rata: ${dataset.avgScore}`],
          [b2s, b2e, 'DISTRIBUSI PREDIKAT (A/B/C/D)', `A: ${cs.predCounts.A}  |  B: ${cs.predCounts.B}  |  C: ${cs.predCounts.C}  |  D: ${cs.predCounts.D}`],
          [b3s, b3e, 'Δ GAIN PRETES→AKHIR & JALUR UNGGUL', `Gain: ${gainTxt} • Mod:${cs.pathCounts.modul} OMR:${cs.pathCounts.omr} Sby:${cs.pathCounts.sebaya}${cs.activeStuCnt ? ` • Aktif: ${cs.avgActiveLabel || cs.avgActiveHours + 'j'}` : ''}`]
        ];
        boxes.forEach(([cS, cE, hTxt, vTxt]) => {
          if (cE > cS) {
            wsA.mergeCells(s1, cS, s1, cE);
            wsA.mergeCells(s2, cS, s2, cE);
          }
          const ch = wsA.getCell(s1, cS);
          ch.value = hTxt; ch.font = { bold: true, size: 9 }; ch.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          ch.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
          const cv = wsA.getCell(s2, cS);
          cv.value = vTxt; cv.font = { bold: true, size: 9.5 }; cv.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          for (let cc = cS; cc <= cE; cc++) {
            wsA.getCell(s1, cc).border = thinBorder;
            wsA.getCell(s2, cc).border = thinBorder;
          }
        });
        wsA.getRow(s1).height = 18;
        wsA.getRow(s2).height = 22;
      } else {
        const b1End = Math.min(ketColIdx, 6);
        const b2Start = Math.min(ketColIdx, b1End + 1);
        const b2End = Math.min(ketColIdx, Math.max(b2Start, 10));
        if (b1End > 3) wsA.mergeCells(s1, 3, s1, b1End);
        wsA.getCell(s1, 3).value = 'TUNTAS INDIVIDU';
        wsA.getCell(s1, 3).font = { bold: true };
        wsA.getCell(s1, 3).alignment = { horizontal: 'center' };
        wsA.getCell(s1, 3).border = thinBorder;

        if (b2End > b2Start) wsA.mergeCells(s1, b2Start, s1, b2End);
        wsA.getCell(s1, b2Start).value = 'PERSENTASE SISWA TUNTAS';
        wsA.getCell(s1, b2Start).font = { bold: true };
        wsA.getCell(s1, b2Start).alignment = { horizontal: 'center' };
        wsA.getCell(s1, b2Start).border = thinBorder;

        if (b1End > 3) wsA.mergeCells(s2, 3, s2, b1End);
        wsA.getCell(s2, 3).value = { formula: `COUNTIF($${totCol}$${startRow}:$${totCol}$${sumRangeEnd}, ">${kktp - 1}")`, result: dataset.tuntasCount };
        wsA.getCell(s2, 3).numFmt = '0';
        wsA.getCell(s2, 3).font = { bold: true, size: 12 };
        wsA.getCell(s2, 3).alignment = { horizontal: 'center' };
        wsA.getCell(s2, 3).border = thinBorder;

        if (b2End > b2Start) wsA.mergeCells(s2, b2Start, s2, b2End);
        wsA.getCell(s2, b2Start).value = { formula: `IF(COUNTA($B$${startRow}:$B$${sumRangeEnd})>0,C${s2}/COUNTA($B$${startRow}:$B$${sumRangeEnd}),0)`, result: dataset.rows.length ? dataset.tuntasCount / dataset.rows.length : 0 };
        wsA.getCell(s2, b2Start).numFmt = '0%';
        wsA.getCell(s2, b2Start).font = { bold: true, size: 12 };
        wsA.getCell(s2, b2Start).alignment = { horizontal: 'center' };
        wsA.getCell(s2, b2Start).border = thinBorder;
      }

      // Penandatangan Kiri & Kanan proporsional terhadap ketColIdx agar Nama & NIP tidak pernah terpotong pada jumlah kolom berapa pun
      const sigStart = s2 + 2;
      const sig2 = sigStart + 1;
      const sigName = sigStart + 5;
      const sigNip = sigStart + 6;
      const rightEndCol = ketColIdx;
      const leftStartCol = 1;
      const leftEndCol = isComp
        ? Math.max(2, Math.floor(ketColIdx * 0.46))
        : Math.max(2, Math.min(9, Math.floor(ketColIdx * 0.45)));
      const rightSigCol = isComp
        ? Math.max(leftEndCol + 1, Math.min(ketColIdx - 2, Math.ceil(ketColIdx * 0.56)))
        : Math.max(leftEndCol + 1, ketColIdx - Math.min(10, Math.max(4, Math.floor(ketColIdx * 0.4))));
      [sigStart, sig2, sigName, sigNip].forEach((rn) => {
        if (leftEndCol > leftStartCol) wsA.mergeCells(rn, leftStartCol, rn, leftEndCol);
        if (rightEndCol > rightSigCol) wsA.mergeCells(rn, rightSigCol, rn, rightEndCol);
        wsA.getCell(rn, leftStartCol).font = { size: 10, bold: rn === sigName, underline: rn === sigName };
        wsA.getCell(rn, leftStartCol).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        wsA.getCell(rn, rightSigCol).font = { size: 10, bold: rn === sigName, underline: rn === sigName };
        wsA.getCell(rn, rightSigCol).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        wsA.getRow(rn).height = (rn === sigName || rn === sigNip) ? 22 : 18;
      });
      wsA.getRow(sigNip + 1).height = 8;
      wsA.pageSetup.printArea = `A1:${colLetter(ketColIdx)}${sigNip + 1}`;
      wsA.getCell(sigStart, leftStartCol).value = 'Mengetahui,';
      wsA.getCell(sig2, leftStartCol).value = meta.headmasterTitle;
      wsA.getCell(sigName, leftStartCol).value = meta.headmasterName;
      wsA.getCell(sigNip, leftStartCol).value = meta.headmasterNip;

      wsA.getCell(sigStart, rightSigCol).value = meta.cityDate;
      wsA.getCell(sig2, rightSigCol).value = `${meta.teacherTitlePrefix} ${subjForCls}`.trim();
      wsA.getCell(sigName, rightSigCol).value = meta.teacherName;
      wsA.getCell(sigNip, rightSigCol).value = meta.teacherNip;

      if (window.LmsTeacherSignature) {
        const b64 = window.LmsTeacherSignature.getPngBase64(meta.teacherName);
        if (b64) {
          const sigImgIdA = wb.addImage({ base64: b64, extension: 'png' });
          wsA.addImage(sigImgIdA, {
            tl: { col: rightSigCol - 1, row: sig2 },
            ext: { width: 120, height: 48 }
          });
        }
      }

      // Lebar kolom Sheet Analisis (indikator lebar proporsional vs soal OMR 30 nomor)
      const colsA = [{ width: 5 }, { width: isComp ? 34 : 38 }];
      const indWidth = isComp ? (Q <= 7 ? 12.5 : Q <= 11 ? 10 : 8.8) : 5.5;
      for (let i = 0; i < Q; i++) colsA.push({ width: indWidth });
      colsA.push({ width: 11 }, { width: isComp ? 10 : 11 }, { width: isComp ? 12 : 14 });
      wsA.columns = colsA;

      /* ---------- 2 & 3. HELPER SHEET REMEDIAL & PENGAYAAN ---------- */
      const buildFollowUpSheet = (sheetName, titleText, bentukTesVal, colHeaderAct, subRows, scoreMode) => {
        const ws = wb.addWorksheet(sheetName);
        const isRem = scoreMode === 'remedial';
        applyExcelPageSetup(
          ws,
          isRem ? (arState.meta.paperRemedial || 'A4') : (arState.meta.paperPengayaan || 'A4'),
          isRem ? (arState.meta.orientRemedial || 'portrait') : (arState.meta.orientPengayaan || 'portrait')
        );
        ws.mergeCells('A1:M1');
        ws.getCell('A1').value = titleText;
        ws.getCell('A1').font = { bold: true, size: 13 };
        ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(1).height = 24;

        const mList = [
          ['NAMA SEKOLAH', `: ${meta.schoolName}`],
          ['MATA PELAJARAN', `: ${subjForCls}`],
          ['KELAS ', `: ${dataset.kelasLabel}`],
          ['SEMESTER', `: ${meta.semester}`],
          ['BENTUK TES', `: ${bentukTesVal}`],
          ['KKTP', `: ${kktp}`],
          ['KD/Materi Pokok', `: ${resolveKdForClass(dataset.kelasLabel, meta)}`]
        ];
        mList.forEach(([lbl, val], i) => {
          const rn = 2 + i;
          ws.getCell(rn, 2).value = lbl;
          ws.getCell(rn, 2).font = { bold: true, size: 10 };
          const cVal = ws.getCell(rn, 3);
          if (rn === 8) {
            ws.mergeCells('C8:M8');
            cVal.alignment = { wrapText: true, vertical: 'top' };
            const estLines = Math.max(1, Math.ceil(String(val || '').length / 72));
            ws.getRow(rn).height = Math.max(20, estLines * 14.5);
          }
          cVal.value = val;
          cVal.font = { size: 10 };
        });

        ws.getCell('A9').value = 'No';
        ws.getCell('B9').value = ' Nama Peserta Didik';
        ws.mergeCells('C9:L9');
        ws.getCell('C9').value = colHeaderAct;
        ws.getCell('M9').value = 'Nilai';
        ws.getRow(9).height = 20;
        for (let c = 1; c <= 13; c++) {
          const hc = ws.getCell(9, c);
          hc.font = { bold: true, size: 10 };
          hc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
          hc.border = thinBorder;
          hc.alignment = { horizontal: 'center', vertical: 'middle' };
        }

        const totalSlotsFU = Math.max(5, subRows.length);
        for (let i = 0; i < totalSlotsFU; i++) {
          const rn = 10 + i;
          ws.mergeCells(`C${rn}:L${rn}`);
          ws.getCell(rn, 1).value = i + 1;
          ws.getCell(rn, 1).alignment = { horizontal: 'center' };
          const item = subRows[i] || null;
          if (item) {
            ws.getCell(rn, 2).value = item.nama;
            const actText = titleText.includes('REMEDIAL') ? item.remedialAct : item.pengayaanAct;
            const scVal = titleText.includes('REMEDIAL') ? item.remedialScore : item.pengayaanScore;
            ws.getCell(rn, 3).value = actText;
            const valCell = ws.getCell(rn, 13);
            if (scoreMode === 'formula_rand') {
              valCell.value = { formula: `RANDBETWEEN(${Math.max(75, kktp)},95)`, result: Number(scVal || Math.max(80, kktp)) };
              valCell.numFmt = '0';
            } else if (scVal !== '' && scVal !== null && scVal !== undefined) {
              valCell.value = Number(scVal);
              valCell.numFmt = '0';
            }
            valCell.alignment = { horizontal: 'center' };
            valCell.font = { bold: true };
          }
          for (let c = 1; c <= 13; c++) {
            ws.getCell(rn, c).border = thinBorder;
          }
        }

        const sigTop = 10 + totalSlotsFU + 2;
        [0, 1, 5, 6].forEach((off) => {
          const rn = sigTop + off;
          ws.mergeCells(`A${rn}:F${rn}`);
          ws.mergeCells(`G${rn}:M${rn}`);
          ws.getCell(rn, 1).font = { size: 10, bold: off === 5, underline: off === 5 };
          ws.getCell(rn, 1).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
          ws.getCell(rn, 7).font = { size: 10, bold: off === 5, underline: off === 5 };
          ws.getCell(rn, 7).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
          ws.getRow(rn).height = (off === 5 || off === 6) ? 22 : 18;
        });
        ws.getRow(sigTop + 7).height = 8;
        ws.getCell(sigTop, 1).value = 'Mengetahui,';
        ws.getCell(sigTop + 1, 1).value = meta.headmasterTitle;
        ws.getCell(sigTop + 5, 1).value = meta.headmasterName;
        ws.getCell(sigTop + 6, 1).value = meta.headmasterNip;

        ws.getCell(sigTop, 7).value = meta.cityDate;
        ws.getCell(sigTop + 1, 7).value = `${meta.teacherTitlePrefix} ${subjForCls}`.trim();
        ws.getCell(sigTop + 5, 7).value = meta.teacherName;
        ws.getCell(sigTop + 6, 7).value = meta.teacherNip;

        if (window.LmsTeacherSignature) {
          const b64 = window.LmsTeacherSignature.getPngBase64(meta.teacherName);
          if (b64) {
            const sigImgId = wb.addImage({ base64: b64, extension: 'png' });
            ws.addImage(sigImgId, {
              tl: { col: 6, row: sigTop + 1 },
              ext: { width: 120, height: 48 }
            });
          }
        }

        ws.columns = [
          { width: 6 }, { width: 38 },
          { width: 7 }, { width: 7 }, { width: 7 }, { width: 7 }, { width: 7 },
          { width: 7 }, { width: 7 }, { width: 7 }, { width: 7 }, { width: 7 },
          { width: 12 }
        ];
        ws.pageSetup.printArea = `A1:M${sigTop + 7}`;
      };

      buildFollowUpSheet(
        sRemedialName,
        'HASIL PELAKSANAAN REMEDIAL',
        meta.bentukTesRemedial,
        'Kegiatan Remedial',
        dataset.remedialRows,
        meta.remedialScoreMode
      );

      buildFollowUpSheet(
        sPengayaanName,
        'HASIL PELAKSANAAN PENGAYAAN',
        meta.bentukTesPengayaan,
        'Kegiatan Pengayaan',
        dataset.pengayaanRows,
        meta.pengayaanScoreMode
      );
    });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  // Fallback murni menggunakan SheetJS (window.XLSX) apabila CDN ExcelJS sedang offline
  function generateAndDownloadExcelUsingSheetJs(datasetsWithPrefix, filename) {
    if (!window.XLSX) throw new Error('Library pembuat Excel (ExcelJS / XLSX) belum termuat.');
    const wb = window.XLSX.utils.book_new();
    const meta = arState.meta;

    datasetsWithPrefix.forEach(({ prefix, dataset }) => {
      const kktp = dataset.kktp;
      const Q = dataset.items.length;
      const isComp = Boolean(dataset.isComprehensive);
      const slotCount = Math.max(1, dataset.rows.length);
      const aoa = [];
      aoa.push([isComp ? 'LAPORAN ANALISIS PENILAIAN MENYELURUH & PERKIRAAN RAPOR' : 'ANALISIS ASESMEN']);
      aoa.push(['', 'NAMA SEKOLAH', `: ${meta.schoolName}`]);
      const simpleSubj = resolveSubjectForClass(dataset.kelasLabel, meta);
      aoa.push(['', 'MATA PELAJARAN', `: ${simpleSubj}`]);
      aoa.push(['', 'KELAS ', `: ${dataset.kelasLabel}`]);
      aoa.push(['', 'SEMESTER', `: ${meta.semester}`]);
      aoa.push(['', isComp ? 'CAKUPAN PENILAIAN' : 'BENTUK TES', `: ${meta.bentukTesAnalisis}`]);
      aoa.push(['', 'KKTP', `: ${kktp}`]);
      aoa.push(['', 'KD/Materi Pokok', `: ${resolveKdForClass(dataset.kelasLabel, meta)}`]);

      const r9 = [isComp ? 'Identitas' : 'Jenis Soal', '', isComp ? 'Indikator Penilaian Menyeluruh' : 'Soal Nomor'];
      for (let i = 1; i < Q; i++) r9.push('');
      r9.push(isComp ? 'Capaian Rapor' : 'Hasil Analisis', '', '');
      aoa.push(r9);

      aoa.push(['No', 'Nama Peserta Didik', ...dataset.items.map((it) => it.label || it.no), isComp ? 'Nilai Rapor' : 'Total Nilai', isComp ? 'Predikat' : 'Daya Serap', 'Keterangan']);
      for (let i = 0; i < slotCount; i++) {
        const stu = dataset.rows[i];
        if (stu) {
          const vals = isComp
            ? stu.itemScores.map((v, qi) => (stu.itemHasData && stu.itemHasData[qi] ? v : ''))
            : stu.itemScores;
          aoa.push([i + 1, stu.nama, ...vals, stu.totalScore, isComp ? stu.predicate : `${stu.dayaSerapPct}%`, stu.keterangan]);
        } else {
          aoa.push([i + 1]);
        }
      }
      aoa.push([]);
      aoa.push(['Jumlah Skor', '', '', ...dataset.items.map((_, qi) => Math.round(dataset.rows.reduce((s, r) => s + Number(r.itemScores[qi] || 0), 0) * 100) / 100), dataset.avgScore, `${Math.round(dataset.avgScore)}%`, dataset.avgScore >= kktp ? 'Tuntas' : 'Belum Tuntas']);
      aoa.push(['Jumlah Skor Maksimal', '', '', ...dataset.items.map((it) => Math.round(Math.max(1, dataset.rows.length) * it.maxScore * 100) / 100)]);
      aoa.push([]);
      const sigRow1 = ['', 'HASIL ANALISIS DARI DATA YANG DIDAPAT:', 'TUNTAS INDIVIDU', '', '', '', 'PERSENTASE SISWA TUNTAS', '', '', '', 'Mengetahui,'];
      while (sigRow1.length < Math.max(12, 3 + Q)) sigRow1.push('');
      sigRow1.push(meta.cityDate);
      aoa.push(sigRow1);

      const sigRow2 = ['', '', dataset.tuntasCount, '', '', '', `${dataset.tuntasPct}%`, '', '', '', meta.headmasterTitle];
      while (sigRow2.length < Math.max(12, 3 + Q)) sigRow2.push('');
      sigRow2.push(`${meta.teacherTitlePrefix} ${simpleSubj}`.trim());
      aoa.push(sigRow2);
      aoa.push([], [], []);

      const sigRowName = ['', '', '', '', '', '', '', '', '', '', meta.headmasterName];
      while (sigRowName.length < Math.max(12, 3 + Q)) sigRowName.push('');
      sigRowName.push(meta.teacherName);
      aoa.push(sigRowName);

      const sigRowNip = ['', '', '', '', '', '', '', '', '', '', meta.headmasterNip];
      while (sigRowNip.length < Math.max(12, 3 + Q)) sigRowNip.push('');
      sigRowNip.push(meta.teacherNip);
      aoa.push(sigRowNip);

      const wsA = window.XLSX.utils.aoa_to_sheet(aoa);
      window.XLSX.utils.book_append_sheet(wb, wsA, sanitizeSheetName(prefix ? `${prefix}_Analisis` : 'Analisis'));

      const buildSimpleFU = (sName, title, bentuk, colHdr, list, isRem) => {
        const rows = [
          [title],
          ['', 'NAMA SEKOLAH', `: ${meta.schoolName}`],
          ['', 'MATA PELAJARAN', `: ${simpleSubj}`],
          ['', 'KELAS ', `: ${dataset.kelasLabel}`],
          ['', 'SEMESTER', `: ${meta.semester}`],
          ['', 'BENTUK TES', `: ${bentuk}`],
          ['', 'KKTP', `: ${kktp}`],
          ['', 'KD/Materi Pokok', `: ${resolveKdForClass(dataset.kelasLabel, meta)}`],
          ['No', ' Nama Peserta Didik', colHdr, '', '', '', '', '', '', '', '', '', 'Nilai']
        ];
        const cnt = Math.max(Number(meta.minTableRows || 36), list.length);
        for (let i = 0; i < cnt; i++) {
          const it = list[i];
          rows.push(it ? [i + 1, it.nama, isRem ? it.remedialAct : it.pengayaanAct, '', '', '', '', '', '', '', '', '', isRem ? it.remedialScore : it.pengayaanScore] : [i + 1]);
        }
        rows.push([], ['', 'Mengetahui,', '', '', '', '', '', '', meta.cityDate]);
        rows.push(['', meta.headmasterTitle, '', '', '', '', '', '', `${meta.teacherTitlePrefix} ${simpleSubj}`.trim()]);
        rows.push([], [], [], ['', meta.headmasterName, '', '', '', '', '', '', meta.teacherName]);
        rows.push(['', meta.headmasterNip, '', '', '', '', '', '', meta.teacherNip]);
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rows), sanitizeSheetName(sName));
      };

      buildSimpleFU(prefix ? `${prefix}_Remedial` : 'Remedial', 'HASIL PELAKSANAAN REMEDIAL', meta.bentukTesRemedial, 'Kegiatan Remedial', dataset.remedialRows, true);
      buildSimpleFU(prefix ? `${prefix}_Pengayaan` : 'Pengayaan', 'HASIL PELAKSANAAN PENGAYAAN', meta.bentukTesPengayaan, 'Kegiatan Pengayaan', dataset.pengayaanRows, false);
    });

    window.XLSX.writeFile(wb, filename);
  }

  async function downloadWorkbook(datasetsWithPrefix, filename) {
    if (window.ExcelJS) {
      await generateAndDownloadExcelUsingExcelJs(datasetsWithPrefix, filename);
    } else {
      generateAndDownloadExcelUsingSheetJs(datasetsWithPrefix, filename);
    }
  }

  /* ===================== RENDER UI TAB ANALISIS, REMEDIAL & PENGAYAAN ===================== */
  const AR_DRAFTS_KEY = 'lms_ar_saved_reports_v1';

  function loadSavedDrafts() {
    try {
      const raw = localStorage.getItem(AR_DRAFTS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveDraftsList(list) {
    try {
      localStorage.setItem(AR_DRAFTS_KEY, JSON.stringify(list || []));
    } catch (e) {}
  }

  function captureCurrentDraftSnapshot(name) {
    return {
      id: 'ARD-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      name: norm(name) || `Laporan ${arState.meta.subject || 'Mapel'} (${(arState.selectedClasses || []).join(', ') || 'Semua'})`,
      savedAt: new Date().toISOString(),
      sourceType: arState.sourceType,
      selectedExamId: arState.selectedExamId,
      selectedCourseId: arState.selectedCourseId,
      compModuleFilter: arState.compModuleFilter,
      compShowDelta: arState.compShowDelta,
      compIndicators: JSON.parse(JSON.stringify(arState.compIndicators || [])),
      selectedClasses: JSON.parse(JSON.stringify(arState.selectedClasses || [])),
      excelLayout: arState.excelLayout,
      paperSize: arState.paperSize,
      orientation: arState.orientation,
      fileMode: arState.fileMode,
      meta: JSON.parse(JSON.stringify(arState.meta || {})),
      manualScores: JSON.parse(JSON.stringify(arState.manualScores || {})),
      manualCorrectByQ: JSON.parse(JSON.stringify(arState.manualCorrectByQ || {})),
      manipSeed: arState.manipSeed,
      manipMode: arState.manipMode,
      remOption: arState.remOption,
      remMixOptions: JSON.parse(JSON.stringify(arState.remMixOptions || [])),
      manualRemItems: JSON.parse(JSON.stringify(arState.manualRemItems || {}))
    };
  }

  function applyDraftSnapshot(draft) {
    if (!draft) return;
    if (draft.sourceType) arState.sourceType = draft.sourceType;
    if (draft.selectedExamId !== undefined) arState.selectedExamId = draft.selectedExamId;
    if (draft.selectedCourseId !== undefined) arState.selectedCourseId = draft.selectedCourseId;
    if (draft.compModuleFilter !== undefined) arState.compModuleFilter = draft.compModuleFilter;
    if (draft.compShowDelta !== undefined) arState.compShowDelta = Boolean(draft.compShowDelta);
    if (Array.isArray(draft.compIndicators)) arState.compIndicators = JSON.parse(JSON.stringify(draft.compIndicators));
    if (Array.isArray(draft.selectedClasses)) arState.selectedClasses = JSON.parse(JSON.stringify(draft.selectedClasses));
    if (draft.excelLayout) arState.excelLayout = draft.excelLayout;
    if (draft.paperSize) arState.paperSize = draft.paperSize;
    if (draft.orientation) arState.orientation = draft.orientation;
    if (draft.fileMode) arState.fileMode = draft.fileMode;
    if (draft.meta) arState.meta = { ...arState.meta, ...JSON.parse(JSON.stringify(draft.meta)) };
    if (draft.manualScores) arState.manualScores = JSON.parse(JSON.stringify(draft.manualScores));
    if (draft.manualCorrectByQ) arState.manualCorrectByQ = JSON.parse(JSON.stringify(draft.manualCorrectByQ));
    if (draft.manipSeed !== undefined) arState.manipSeed = draft.manipSeed;
    if (draft.manipMode) arState.manipMode = draft.manipMode;
    if (draft.remOption) arState.remOption = draft.remOption;
    if (Array.isArray(draft.remMixOptions)) arState.remMixOptions = JSON.parse(JSON.stringify(draft.remMixOptions));
    if (draft.manualRemItems) arState.manualRemItems = JSON.parse(JSON.stringify(draft.manualRemItems));
  }

  function openSavedDraftsModal(host) {
    if (!host || !host.openModal) return;
    const drafts = loadSavedDrafts();
    host.openModal(`
      <div class="p-5 sm:p-6 space-y-4 text-xs max-w-2xl mx-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-extrabold text-[10px]">📂 DRAF LAPORAN TERSIMPAN</span>
            <h3 class="text-base font-extrabold text-slate-900 mt-1">Muat &amp; Edit Laporan Tersimpan (${drafts.length})</h3>
          </div>
          <button type="button" id="btnClsDraftsModal" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        ${
          drafts.length === 0
            ? `<div class="p-8 text-center text-slate-500 border border-dashed border-slate-300 rounded-xl">Belum ada draf laporan yang disimpan. Klik <strong>💾 Simpan Draf</strong> untuk menyimpan laporan saat ini.</div>`
            : `<div class="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
                ${drafts.map((d) => `
                  <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div class="min-w-0 space-y-0.5">
                      <div class="font-extrabold text-slate-900 text-sm truncate">${esc(d.name)}</div>
                      <div class="text-[11px] text-slate-500">
                        Sumber: <strong>${esc(d.sourceType)}</strong> • Kelas: <strong>${esc((d.selectedClasses || []).join(', ') || 'Semua')}</strong> • Disimpan: ${new Date(d.savedAt).toLocaleString('id-ID')}
                      </div>
                    </div>
                    <div class="flex flex-wrap gap-1.5 shrink-0">
                      <button type="button" data-ar-load-draft="${esc(d.id)}" class="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold">✏️ Muat &amp; Edit</button>
                      <button type="button" data-ar-overwrite-draft="${esc(d.id)}" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold" title="Timpa dengan kondisi laporan saat ini">💾 Timpa</button>
                      <button type="button" data-ar-del-draft="${esc(d.id)}" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">🗑️</button>
                    </div>
                  </div>
                `).join('')}
              </div>`
        }
      </div>
    `);
    document.getElementById('btnClsDraftsModal')?.addEventListener('click', host.closeModal);
    document.querySelectorAll('[data-ar-load-draft]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-ar-load-draft');
        const found = loadSavedDrafts().find((x) => x.id === id);
        if (!found) return;
        applyDraftSnapshot(found);
        host.closeModal();
        if (host.showToast) host.showToast(`Draf "${found.name}" dimuat! Silakan edit atau ekspor.`, 'success');
        if (host.render) host.render();
      });
    });
    document.querySelectorAll('[data-ar-overwrite-draft]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-ar-overwrite-draft');
        const list = loadSavedDrafts();
        const idx = list.findIndex((x) => x.id === id);
        if (idx < 0) return;
        const snap = captureCurrentDraftSnapshot(list[idx].name);
        snap.id = id;
        list[idx] = snap;
        saveDraftsList(list);
        if (host.showToast) host.showToast(`Draf "${snap.name}" diperbarui!`, 'success');
        openSavedDraftsModal(host);
      });
    });
    document.querySelectorAll('[data-ar-del-draft]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-ar-del-draft');
        const next = loadSavedDrafts().filter((x) => x.id !== id);
        saveDraftsList(next);
        if (host.showToast) host.showToast('Draf laporan dihapus.', 'info');
        openSavedDraftsModal(host);
        if (host.render) host.render();
      });
    });
  }

  function renderTab(host) {
    if (!arState.loaded) {
      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <div class="text-sm font-extrabold text-indigo-800">Memuat Generator Laporan Analisis Penilaian, Remedial &amp; Pengayaan...</div>
          <p class="text-xs text-slate-500">Menghubungkan data Ulangan OMR, Modul LMS, dan Satu Data Siswa MAN 1 Musi Banyuasin.</p>
        </div>
      `;
    }

    const allClasses = listAllKnownClasses(host);
    if (!arState.selectedClasses.length && allClasses.length) {
      arState.selectedClasses = [allClasses[0]];
    }
    if (!arState.selectedClasses.includes(arState.previewKelas)) {
      arState.previewKelas = arState.selectedClasses[0] || allClasses[0] || 'XII.A';
    }

    const meta = arState.meta;
    const getKdForKelas = (kelasStr) => {
      const u = String(kelasStr || '').toUpperCase();
      const gr = /^(XII|12)\b/.test(u) ? '12' : /^(XI|11)\b/.test(u) ? '11' : /^(X|10)\b/.test(u) ? '10' : '';
      return (gr && arState.meta.kdByGrade && norm(arState.meta.kdByGrade[gr])) || arState.meta.kdMateri;
    };
    const previewTargets = arState.previewKelas === '__ALL_SELECTED__'
      ? arState.selectedClasses
      : [arState.previewKelas];
    const previewDs = buildDatasetForClasses(host, previewTargets);

    return `
      <div class="space-y-5 text-xs">
        <!-- Header Banner -->
        <div class="bg-gradient-to-r from-indigo-900 via-slate-900 to-emerald-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 text-indigo-100">
              📈 Standar Dokumen Supervisi Madrasah • 3 Sheet Otomatis: Analisis • Remedial • Pengayaan
            </div>
            <h3 class="text-lg sm:text-xl font-extrabold mt-1.5">Generator Laporan Analisis Penilaian, Remedial &amp; Pengayaan (.XLSX)</h3>
            <p class="text-xs text-slate-200 mt-1 leading-relaxed">Buat laporan Excel siap cetak lengkap dengan rumus hidup Excel, daya serap per nomor soal, daftar remedial/pengayaan, serta tanda tangan Kepala Madrasah &amp; Guru Mapel.</p>
          </div>
          <div class="flex flex-wrap gap-2.5 shrink-0">
            <button type="button" id="btnArSaveDraft" class="min-h-[44px] px-3.5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-extrabold text-xs sm:text-sm shadow-sm inline-flex items-center gap-1.5 transition">
              💾 Simpan Draf
            </button>
            <button type="button" id="btnArOpenDrafts" class="min-h-[44px] px-3.5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 font-extrabold text-xs sm:text-sm shadow-sm inline-flex items-center gap-1.5 transition">
              📂 Draf (${loadSavedDrafts().length})
            </button>
            <button type="button" id="btnArPrintPdf" class="min-h-[44px] px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 font-extrabold text-xs sm:text-sm shadow-sm inline-flex items-center gap-2 transition">
              🖨️ Cetak / PDF Siap Print
            </button>
            <button type="button" id="btnArExportNow" class="min-h-[44px] px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-xs sm:text-sm shadow-lg inline-flex items-center gap-2 transition">
              ⬇ Download Laporan Excel (.XLSX)
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <!-- KOLOM KIRI: SUMBER DATA, PILIHAN KELAS, MODE FILE & IDENTITAS PEJABAT -->
          <div class="xl:col-span-5 space-y-4">
            <!-- 1. Sumber Data & Pilihan Kelas / Mode File -->
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
              <h4 class="text-sm font-extrabold text-slate-900 border-b pb-2">1. Sumber Nilai, Cakupan Kelas &amp; Format Output Excel</h4>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Sumber Data Penilaian</label>
                  <select id="arSourceType" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
                    <option value="comprehensive" ${arState.sourceType === 'comprehensive' ? 'selected' : ''}>🌟 Analisis Menyeluruh LMS (Pretes, Modul, Sebaya, OMR → Rapor)</option>
                    <option value="omr" ${arState.sourceType === 'omr' ? 'selected' : ''}>📝 Hasil Ulangan Harian OMR (${arState.omrExams.length} paket)</option>
                    <option value="lms_course" ${arState.sourceType === 'lms_course' ? 'selected' : ''}>📚 Nilai Modul / Tes Akhir LMS</option>
                    <option value="manual" ${arState.sourceType === 'manual' ? 'selected' : ''}>✍️ Input Nilai Akhir Manual (Analisis Otomatis)</option>
                    <option value="manipulatif" ${arState.sourceType === 'manipulatif' ? 'selected' : ''}>🎛️ Nilai Manipulatif Laporan (Target % Lulus + Variatif)</option>
                  </select>
                </div>
                <div>
                  ${
                    arState.sourceType === 'comprehensive'
                      ? (() => {
                          const selGr = new Set((arState.selectedClasses || []).map((k) => parseGradeFromClass(k)));
                          const semK = normalizeSemKey(meta.semester);
                          const cIds = new Set((host.courses || []).filter((c) => (!selGr.size || selGr.has(String(c.gradeLevel || ''))) && new RegExp(semK, 'i').test(c.semesterId || c.title || '')).map((c) => c.id));
                          const modOpts = (host.modules || []).filter((m) => !cIds.size || cIds.has(m.courseId));
                          return `<label class="block font-bold text-emerald-800 mb-1">Cakupan Modul (Pretes–Akhir Modul)</label>
                            <select id="arCompModuleFilter" class="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-bold">
                              <option value="all" ${arState.compModuleFilter === 'all' ? 'selected' : ''}>📊 Semua Modul Kelas (Rata-Rata Holistik)</option>
                              ${modOpts.map((m) => `<option value="${esc(m.id)}" ${arState.compModuleFilter === m.id ? 'selected' : ''}>${esc(m.courseId)} • ${esc(m.title)}</option>`).join('')}
                            </select>`;
                        })()
                      : arState.sourceType === 'omr'
                      ? `<label class="block font-bold text-slate-700 mb-1">Pilih Paket Ulangan OMR</label>
                         <select id="arSelectExam" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
                           ${
                             arState.omrExams.length
                               ? arState.omrExams.map((e) => `<option value="${esc(e.id)}" ${arState.selectedExamId === e.id ? 'selected' : ''}>${esc(e.title)} (${(e.questions || []).length} soal)</option>`).join('')
                               : '<option value="">(Belum ada paket — menggunakan template 30 soal)</option>'
                           }
                         </select>`
                      : arState.sourceType === 'manual'
                      ? `<label class="block font-bold text-emerald-800 mb-1">Jumlah Butir Soal Analisis</label>
                         <input type="number" id="arManualQCount" min="5" max="50" value="${arState.manualQuestionCount}" class="w-full px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-extrabold text-center" />`
                      : `<label class="block font-bold text-slate-700 mb-1">Pilih Mata Pelajaran &amp; Kelas LMS</label>
                         <select id="arSelectCourse" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
                           ${(host.courses || []).map((c) => `<option value="${esc(c.id)}" ${arState.selectedCourseId === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}
                         </select>`
                  }
                </div>
              </div>

              ${
                arState.sourceType === 'comprehensive'
                  ? (() => {
                      const allInds = getCompIndicators(meta);
                      const enabledCnt = allInds.filter((x) => x.enabled !== false).length;
                      return `
                        <div class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                          <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="font-extrabold text-emerald-950">🧩 Indikator Penilaian Menyeluruh (${enabledCnt} Kolom Aktif)</div>
                            <div class="flex flex-wrap gap-1 text-[10.5px]">
                              <button type="button" data-ar-comp-preset="full_lms" class="px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold">Lengkap (11)</button>
                              <button type="button" data-ar-comp-preset="core_6" class="px-2 py-1 rounded-lg bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold">Inti (6)</button>
                              <button type="button" data-ar-comp-preset="diff_5" class="px-2 py-1 rounded-lg bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold">Diferensiasi (5)</button>
                              <button type="button" id="btnArCompResetInd" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">↺ Reset</button>
                            </div>
                          </div>
                          <p class="text-[10.5px] text-emerald-900 leading-relaxed">Kolom nomor soal diganti menjadi <strong>indikator tiap penilaian LMS</strong> (Pretes → Tahap Modul → Akhir Modul → UH OMR → Penilaian Sebaya → Remedial → N. Harian → UAS → Rapor). Centang atau ubah nama kolom di bawah:</p>
                          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                            ${allInds.map((ind, idx) => `
                              <div class="flex items-center gap-1.5 p-1.5 rounded-lg border ${ind.enabled !== false ? 'bg-white border-emerald-300' : 'bg-slate-100/70 border-slate-200 opacity-65'}">
                                <input type="checkbox" data-ar-comp-toggle="${idx}" ${ind.enabled !== false ? 'checked' : ''} class="rounded text-emerald-700 shrink-0" />
                                <input type="text" data-ar-comp-label="${idx}" value="${esc(ind.label)}" class="w-full min-w-0 px-1.5 py-0.5 text-[11px] font-bold rounded border border-slate-200 bg-slate-50/70 focus:bg-white" title="Ubah nama header kolom (${esc(ind.group)})" />
                                <span class="text-[9.5px] text-slate-400 shrink-0 hidden sm:inline">${esc(ind.group)}</span>
                                ${ind.isCustom ? `<button type="button" data-ar-comp-del="${idx}" class="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px]" title="Hapus indikator kustom">✕</button>` : ''}
                              </div>
                            `).join('')}
                          </div>
                          <div class="flex gap-1.5 pt-1">
                            <input type="text" id="arNewCompIndLabel" placeholder="Tambah indikator kustom (mis: Praktik Ibadah, Hafalan)..." class="flex-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-[11px]" />
                            <button type="button" id="btnArAddCompInd" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px] whitespace-nowrap">+ Tambah</button>
                          </div>
                        </div>
                      `;
                    })()
                  : ''
              }

              <!-- Pilihan Kelas Fleksibel -->
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span class="font-bold text-slate-700">Kelas yang Dibuatkan Laporan (${arState.selectedClasses.length} kelas dipilih):</span>
                  <div class="flex flex-wrap gap-1.5 text-[11px]">
                    <button type="button" id="btnArClsExam" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-indigo-700 font-bold transition">Kelas Paket</button>
                    <button type="button" id="btnArClsAll" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-emerald-700 font-bold transition">Semua Kelas</button>
                    <button type="button" id="btnArClsClear" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition">Reset</button>
                  </div>
                </div>
                <div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  ${allClasses
                    .map((k) => {
                      const chk = arState.selectedClasses.includes(k);
                      return `<label class="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${chk ? 'bg-indigo-50 border-indigo-400 text-indigo-950' : 'bg-white border-slate-200 text-slate-600'}"><input type="checkbox" name="arClassPick" value="${esc(k)}" ${chk ? 'checked' : ''} class="rounded text-indigo-700" /> ${esc(k)}</label>`;
                    })
                    .join('')}
                </div>
              </div>

              ${
                arState.sourceType === 'manipulatif' || (arState.sourceType === 'comprehensive' && arState.dataMode === 'laporan')
                  ? `<div class="p-3 rounded-xl bg-purple-50/70 border border-purple-200 space-y-2">
                      <div class="font-extrabold text-purple-950">🎛️ ${arState.sourceType === 'comprehensive' ? 'Target % Lulus untuk Siswa yang Komponennya Masih Kosong (Mode Laporan)' : 'Pengaturan Nilai Manipulatif Laporan (Variatif per Siswa)'}</div>
                      <div class="grid grid-cols-3 gap-2">
                        <div>
                          <label class="block text-[10px] font-bold text-purple-900 mb-0.5">Target % Lulus</label>
                          <select id="arManipPresetPct" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold">
                            <option value="50" ${Number(arState.manipTargetPassPct) === 50 ? 'selected' : ''}>50% Lulus</option>
                            <option value="80" ${Number(arState.manipTargetPassPct) === 80 ? 'selected' : ''}>80% Lulus</option>
                            <option value="custom" ${![50, 80].includes(Number(arState.manipTargetPassPct)) ? 'selected' : ''}>Kustom (%)</option>
                          </select>
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-purple-900 mb-0.5">Persen Lulus (%)</label>
                          <input type="number" id="arManipPctInput" min="0" max="100" value="${Number(arState.manipTargetPassPct ?? 80)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                        </div>
                        <div>
                          <label class="block text-[10px] font-bold text-purple-900 mb-0.5">Rentang Lulus</label>
                          <div class="flex items-center gap-1">
                            <input type="number" id="arManipPassMin" min="50" max="98" value="${Number(arState.manipPassMin ?? 75)}" class="w-full px-1.5 py-1.5 rounded-lg border bg-white font-bold text-center" />
                            <span>–</span>
                            <input type="number" id="arManipPassMax" min="50" max="98" value="${Number(arState.manipPassMax ?? 94)}" class="w-full px-1.5 py-1.5 rounded-lg border bg-white font-bold text-center" />
                          </div>
                        </div>
                      </div>
                    </div>`
                  : ''
              }

              <!-- Mode Sumber Data: Data Asli vs Data Laporan -->
              <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <label class="block font-extrabold text-amber-950">Mode Data Nilai &amp; Remedial/Pengayaan:</label>
                <select id="arDataMode" class="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-extrabold text-slate-900">
                  <option value="real" ${arState.dataMode === 'real' ? 'selected' : ''}>📊 Data Asli (Nilai Nyata LMS/Scan + Pengajuan Remedial/Pengayaan Online)</option>
                  <option value="laporan" ${arState.dataMode === 'laporan' ? 'selected' : ''}>📋 Data Laporan Administrasi (Penyesuaian KKTP / Otomatis untuk Arsip)</option>
                </select>
                <p class="text-[11px] text-amber-900">
                  ${arState.dataMode === 'real'
                    ? (arState.sourceType === 'comprehensive'
                        ? 'Menarik angka murni dari LMS (Pretes, Modul, OMR, Penilaian Sebaya, Remedial & UAS) apa adanya; komponen yang belum dikerjakan tampil kosong (—).'
                        : 'Menampilkan nilai aktual siswa apa adanya beserta hasil tugas remedial/pengayaan online yang benar-benar dikumpulkan siswa.')
                    : (arState.sourceType === 'comprehensive'
                        ? 'Mempertahankan seluruh nilai asli siswa yang sudah mengerjakan dan melengkapi komponen yang masih kosong secara realistis & variatif (≤98) untuk laporan administrasi.'
                        : 'Menyesuaikan kolom nilai remedial/pengayaan sesuai kebijakan KKTP untuk kebutuhan dokumen laporan administrasi.')}
                </p>
              </div>

              <!-- Pilihan Output 1 File vs Beberapa File Excel -->
              <div class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <label class="block font-extrabold text-indigo-950">Mode Output File Excel (.XLSX):</label>
                <select id="arExportMode" class="w-full px-3 py-2 rounded-xl border border-indigo-300 bg-white font-extrabold text-slate-900">
                  <option value="single_3sheets" ${arState.exportMode === 'single_3sheets' ? 'selected' : ''}>📄 1 File Excel — 3 Sheet Standar (Analisis, Remedial, Pengayaan)</option>
                  <option value="single_multisheet" ${arState.exportMode === 'single_multisheet' ? 'selected' : ''}>📚 1 File Excel Utuh — Sheet Terpisah Per Kelas + Rekap Keseluruhan</option>
                  <option value="multi_files" ${arState.exportMode === 'multi_files' ? 'selected' : ''}>🗂️ Beberapa File Excel Terpisah (1 Kelas = 1 File .XLSX Masing-Masing)</option>
                </select>
                <label class="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer pt-1">
                  <input type="checkbox" id="arIncludeUnscanned" ${meta.includeUnscannedRoster ? 'checked' : ''} class="rounded text-indigo-700" />
                  <span>Sertakan seluruh siswa Satu Data di kelas terpilih (siswa belum ikut tes tercatat nilai 0 / Remedial)</span>
                </label>
              </div>
            </div>

            <!-- 2. Keterangan Dokumen, Guru, NIP & Kepala Madrasah (Bebas Diedit) -->
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div class="flex items-center justify-between border-b pb-2">
                <h4 class="text-sm font-extrabold text-slate-900">2. Keterangan Laporan, Guru, NIP &amp; Kepala Madrasah</h4>
                <span class="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold">Tersimpan Otomatis</span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="sm:col-span-2">
                  <label class="block font-bold text-slate-600 mb-0.5">Nama Sekolah / Madrasah</label>
                  <input type="text" data-ar-meta="schoolName" value="${esc(meta.schoolName)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" />
                </div>
                <div>
                  <label class="block font-bold text-slate-600 mb-0.5">Semester</label>
                  <select id="arSemesterSelect" class="w-full px-2.5 py-1.5 rounded-lg border bg-emerald-50/40 font-extrabold text-slate-900">
                    <option value="Ganjil" ${normalizeSemKey(meta.semester) === 'Ganjil' ? 'selected' : ''}>Ganjil</option>
                    <option value="Genap" ${normalizeSemKey(meta.semester) === 'Genap' ? 'selected' : ''}>Genap</option>
                  </select>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block font-bold text-emerald-800 mb-0.5">KKTP</label>
                    <input type="number" min="1" max="100" data-ar-meta="kktp" value="${Number(meta.kktp || 75)}" class="w-full px-2 py-1.5 rounded-lg border font-extrabold text-center" />
                  </div>
                  <div>
                    <label class="block font-bold text-slate-600 mb-0.5">Min. Baris Tabel</label>
                    <input type="number" min="10" max="100" data-ar-meta="minTableRows" value="${Number(meta.minTableRows || 36)}" class="w-full px-2 py-1.5 rounded-lg border font-bold text-center" />
                  </div>
                </div>
              </div>

              ${(() => {
                const selCls = arState.selectedClasses || [];
                const gradeSet = new Set();
                selCls.forEach((c) => {
                  const u = String(c || '').toUpperCase();
                  if (/^(XII|12)\b/.test(u)) gradeSet.add('12');
                  else if (/^(XI|11)\b/.test(u)) gradeSet.add('11');
                  else if (/^(X|10)\b/.test(u)) gradeSet.add('10');
                });
                const semKey = normalizeSemKey(meta.semester);
                const subjKey = normalizeSubjKey(meta.subject);
                const activeGrades = gradeSet.size ? Array.from(gradeSet).sort((a, b) => Number(a) - Number(b)) : ['12'];
                const classCourses = (host.courses || []).filter((c) => {
                  const matchGrade = !gradeSet.size || gradeSet.has(String(c.gradeLevel || ''));
                  const matchSem = new RegExp(semKey, 'i').test(c.semesterId || c.title || '');
                  const cSubj = normalizeSubjKey(c.subject || c.title || '');
                  const matchSubj = cSubj === subjKey;
                  return matchGrade && matchSem && matchSubj;
                });
                const classCourseIds = new Set(classCourses.map((c) => c.id));
                const classModules = (host.modules || []).filter((m) => classCourseIds.has(m.courseId));
                const kdFormsHtml = activeGrades.map((gr) => {
                  const effectiveSubj = resolveSubjectForClass(gr, meta);
                  const effSubjKey = normalizeSubjKey(effectiveSubj);
                  const slotKey = `${gr}|${semKey}|${effSubjKey}`;
                  const grCourses = (host.courses || []).filter((c) => {
                    const matchGrade = String(c.gradeLevel || '') === gr;
                    const matchSem = new RegExp(semKey, 'i').test(c.semesterId || c.title || '');
                    const matchSubj = normalizeSubjKey(c.subject || c.title || '') === effSubjKey;
                    return matchGrade && matchSem && matchSubj;
                  });
                  const grCourseIds = new Set(grCourses.map((c) => c.id));
                  const grMods = (host.modules || []).filter((m) => grCourseIds.has(m.courseId));
                  const tplResmi = KD_TEMPLATES[slotKey] || '';
                  const curVal = (meta.kdByKey && meta.kdByKey[slotKey] !== undefined) ? meta.kdByKey[slotKey] : tplResmi;
                  return `
                    <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <label class="block font-extrabold text-slate-800">📘 Kelas ${gr} (${semKey}) — Mapel &amp; KD / Materi Pokok</label>
                      </div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        <select data-ar-subj-preset-grade="${gr}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold text-[11px]">
                          <option value="Akidah Akhlak" ${effSubjKey === 'Akidah Akhlak' ? 'selected' : ''}>Mapel: Akidah Akhlak</option>
                          <option value="Fikih" ${effSubjKey === 'Fikih' ? 'selected' : ''}>Mapel: Fikih</option>
                        </select>
                        <input type="text" data-ar-subj-grade="${gr}" value="${esc(effectiveSubj)}" placeholder="Atau ketik nama mapel manual..." class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold text-[11px]" />
                      </div>
                      <select data-ar-kd-preset-key="${esc(slotKey)}" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold text-[11px]">
                        <option value="">-- Pilih Template Resmi / Modul Kelas ${gr} (${esc(effectiveSubj)} ${semKey}) --</option>
                        ${tplResmi ? `<option value="${esc(tplResmi)}">📋 Template Resmi Kelas ${gr} Smt ${semKey} (${esc(effectiveSubj)})</option>` : ''}
                        ${grMods.map((m) => `<option value="${esc(m.title)}">${esc(m.courseId)} • ${esc(m.title)}</option>`).join('')}
                      </select>
                      <textarea rows="2" data-ar-kd-key="${esc(slotKey)}" class="w-full p-2 rounded-lg border bg-white">${esc(curVal)}</textarea>
                    </div>
                  `;
                }).join('');
                return `
                  <div>
                    <label class="block font-bold text-slate-600 mb-0.5">Bentuk Tes (Sheet Analisis)</label>
                    <select id="arBentukTesPreset" class="w-full px-2.5 py-1.5 rounded-lg border bg-slate-50 font-bold mb-1">
                      <option value="">-- Pilih Preset Bentuk Tes (atau ketik manual di bawah) --</option>
                      <option value="Asesmen Menyeluruh LMS (Pretes, Modul, Sebaya, UH OMR, Remedial → Rapor)">Asesmen Menyeluruh LMS (Pretes, Modul, Sebaya, UH OMR, Remedial → Rapor)</option>
                      <option value="Pilihan Ganda dan Pilihan Ganda Kompleks">Pilihan Ganda dan Pilihan Ganda Kompleks</option>
                      <option value="Pilihan Ganda, PG Kompleks dan Isian Singkat">Pilihan Ganda, PG Kompleks dan Isian Singkat</option>
                      <option value="Pilihan Ganda (Tes Tertulis / OMR)">Pilihan Ganda (Tes Tertulis / OMR)</option>
                      <option value="Refleksi, Tugas Mandiri, Proyek & Tes Akhir Modul">Refleksi, Tugas Mandiri, Proyek &amp; Tes Akhir Modul</option>
                      <option value="Penilaian Sebaya, Presentasi & LKPD">Penilaian Sebaya, Presentasi &amp; LKPD</option>
                    </select>
                    <input type="text" data-ar-meta="bentukTesAnalisis" value="${esc(meta.bentukTesAnalisis)}" class="w-full px-2.5 py-1.5 rounded-lg border" />
                  </div>
                  <div class="space-y-2">${kdFormsHtml}</div>
                `;
              })()}

              <!-- Pengaturan Kegiatan & Nilai Remedial / Pengayaan -->
              <div class="p-3 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
                <div class="font-extrabold text-amber-950">Pengaturan Sheet Remedial &amp; Pengayaan</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Bentuk Tes Remedial</label>
                    <input type="text" data-ar-meta="bentukTesRemedial" value="${esc(meta.bentukTesRemedial)}" class="w-full px-2 py-1.5 rounded-lg border bg-white" />
                  </div>
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Kegiatan Remedial (Mix / Opsi / Manual)</label>
                    <select id="arRemActPreset" class="w-full px-2 py-1 rounded-lg border bg-slate-50 font-bold mb-1 text-[10.5px]">
                      <option value="">-- Pilih Opsi / Mix (atau ketik manual) --</option>
                      <option value="__MIX__" ${meta.kegiatanRemedial === '__MIX__' ? 'selected' : ''}>🎲 Mix Acak Semua Opsi (Variatif per Siswa)</option>
                      <option value="Mengerjakan ulang soal yang masih keliru">📝 Mengerjakan ulang soal yang masih keliru</option>
                      <option value="Membuat poster materi dan menjelaskannya">🎨 Membuat poster materi dan menjelaskannya</option>
                      <option value="Membuat 3-5 soal HOTS beserta pembahasan">✍️ Membuat 3-5 soal HOTS beserta pembahasan</option>
                      <option value="Pemaparan materi dan penilaian sebaya">🤝 Pemaparan materi dan penilaian sebaya</option>
                      <option value="Infaq ke masjid/madrasah dan refleksi tertulis">🕌 Infaq ke masjid/madrasah dan refleksi tertulis</option>
                    </select>
                    <input type="text" data-ar-meta="kegiatanRemedial" value="${meta.kegiatanRemedial === '__MIX__' ? '' : esc(meta.kegiatanRemedial)}" placeholder="${meta.kegiatanRemedial === '__MIX__' ? '🎲 Mode Mix Aktif — semua opsi dibagikan bervariasi ke tiap siswa' : 'Ketik kegiatan remedial manual...'}" class="w-full px-2 py-1.5 rounded-lg border bg-white" />
                  </div>
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Skema Nilai Remedial</label>
                    <select data-ar-meta="remedialScoreMode" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold">
                      <option value="auto_range" ${meta.remedialScoreMode === 'auto_range' ? 'selected' : ''}>Nilai Tuntas Otomatis (KKTP–93)</option>
                      <option value="formula_rand" ${meta.remedialScoreMode === 'formula_rand' ? 'selected' : ''}>Rumus Excel =RANDBETWEEN(75,95)</option>
                      <option value="kktp_flat" ${meta.remedialScoreMode === 'kktp_flat' ? 'selected' : ''}>Sebesar Nilai KKTP (${meta.kktp})</option>
                      <option value="empty" ${meta.remedialScoreMode === 'empty' ? 'selected' : ''}>Kosongkan (Isi Manual)</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Skema Nilai Pengayaan</label>
                    <select data-ar-meta="pengayaanScoreMode" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold">
                      <option value="auto_range" ${meta.pengayaanScoreMode === 'auto_range' ? 'selected' : ''}>Nilai Pengayaan Otomatis (76–95)</option>
                      <option value="formula_rand" ${meta.pengayaanScoreMode === 'formula_rand' ? 'selected' : ''}>Rumus Excel =RANDBETWEEN(75,95)</option>
                      <option value="keep_original" ${meta.pengayaanScoreMode === 'keep_original' ? 'selected' : ''}>Gunakan Nilai Asli Asesmen</option>
                      <option value="empty" ${meta.pengayaanScoreMode === 'empty' ? 'selected' : ''}>Kosongkan (Isi Manual)</option>
                    </select>
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Bentuk Tes Pengayaan</label>
                    <input type="text" data-ar-meta="bentukTesPengayaan" value="${esc(meta.bentukTesPengayaan)}" class="w-full px-2 py-1.5 rounded-lg border bg-white" />
                  </div>
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Kegiatan Pengayaan (Mix / Opsi / Manual)</label>
                    <select id="arPengActPreset" class="w-full px-2 py-1 rounded-lg border bg-slate-50 font-bold mb-1 text-[10.5px]">
                      <option value="">-- Pilih Opsi / Mix (atau ketik manual) --</option>
                      <option value="__MIX__" ${meta.kegiatanPengayaan === '__MIX__' ? 'selected' : ''}>🎲 Mix Acak Semua Opsi (Variatif per Siswa)</option>
                      <option value="Membuat project video pembelajaran">🎬 Membuat project video pembelajaran</option>
                      <option value="Membuat poster materi dan menjelaskannya">🎨 Membuat poster materi dan menjelaskannya</option>
                      <option value="Menyusun soal HOTS dan pembahasan">✍️ Menyusun soal HOTS dan pembahasan</option>
                      <option value="Pemaparan materi dan penilaian sebaya">🤝 Pemaparan materi dan penilaian sebaya</option>
                    </select>
                    <input type="text" data-ar-meta="kegiatanPengayaan" value="${meta.kegiatanPengayaan === '__MIX__' ? '' : esc(meta.kegiatanPengayaan)}" placeholder="${meta.kegiatanPengayaan === '__MIX__' ? '🎲 Mode Mix Aktif — semua opsi dibagikan bervariasi ke tiap siswa' : 'Ketik kegiatan pengayaan manual...'}" class="w-full px-2 py-1.5 rounded-lg border bg-white" />
                  </div>
                </div>
              </div>

              <!-- Pengaturan Ukuran Kertas & Orientasi Cetak Excel Per-Sheet -->
              <div class="p-3 rounded-xl bg-teal-50/60 border border-teal-200 space-y-2">
                <div class="font-extrabold text-teal-950">🖨️ Pengaturan Kertas &amp; Orientasi Excel (Fit-to-Page Anti-Terpotong)</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div class="p-2 rounded-lg bg-white border border-teal-100 space-y-1">
                    <div class="text-[10.5px] font-extrabold text-slate-700">1. Sheet Analisis</div>
                    <select data-ar-meta="paperAnalisis" class="w-full px-2 py-1 rounded border text-[11px] font-bold">
                      ${['A4', 'F4', 'Legal', 'Letter'].map((p) => `<option value="${p}" ${(meta.paperAnalisis || 'A4') === p ? 'selected' : ''}>Kertas ${p}</option>`).join('')}
                    </select>
                    <select data-ar-meta="orientAnalisis" class="w-full px-2 py-1 rounded border text-[11px] font-bold">
                      <option value="landscape" ${(meta.orientAnalisis || 'landscape') === 'landscape' ? 'selected' : ''}>Landscape</option>
                      <option value="portrait" ${meta.orientAnalisis === 'portrait' ? 'selected' : ''}>Portrait</option>
                    </select>
                  </div>
                  <div class="p-2 rounded-lg bg-white border border-teal-100 space-y-1">
                    <div class="text-[10.5px] font-extrabold text-slate-700">2. Sheet Remedial</div>
                    <select data-ar-meta="paperRemedial" class="w-full px-2 py-1 rounded border text-[11px] font-bold">
                      ${['A4', 'F4', 'Legal', 'Letter'].map((p) => `<option value="${p}" ${(meta.paperRemedial || 'A4') === p ? 'selected' : ''}>Kertas ${p}</option>`).join('')}
                    </select>
                    <select data-ar-meta="orientRemedial" class="w-full px-2 py-1 rounded border text-[11px] font-bold">
                      <option value="portrait" ${(meta.orientRemedial || 'portrait') === 'portrait' ? 'selected' : ''}>Portrait</option>
                      <option value="landscape" ${meta.orientRemedial === 'landscape' ? 'selected' : ''}>Landscape</option>
                    </select>
                  </div>
                  <div class="p-2 rounded-lg bg-white border border-teal-100 space-y-1">
                    <div class="text-[10.5px] font-extrabold text-slate-700">3. Sheet Pengayaan</div>
                    <select data-ar-meta="paperPengayaan" class="w-full px-2 py-1 rounded border text-[11px] font-bold">
                      ${['A4', 'F4', 'Legal', 'Letter'].map((p) => `<option value="${p}" ${(meta.paperPengayaan || 'A4') === p ? 'selected' : ''}>Kertas ${p}</option>`).join('')}
                    </select>
                    <select data-ar-meta="orientPengayaan" class="w-full px-2 py-1 rounded border text-[11px] font-bold">
                      <option value="portrait" ${(meta.orientPengayaan || 'portrait') === 'portrait' ? 'selected' : ''}>Portrait</option>
                      <option value="landscape" ${meta.orientPengayaan === 'landscape' ? 'selected' : ''}>Landscape</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- Pejabat Penandatangan -->
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="font-extrabold text-slate-800">Pejabat Penandatangan &amp; Titimangsa Laporan</div>
                  <button type="button" id="btnArConfigTtd" class="px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-extrabold text-[10.5px]">✍️ Atur PNG TTD</button>
                </div>
                <div>
                  <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Kota &amp; Tanggal Laporan</label>
                  <input type="text" data-ar-meta="cityDate" value="${esc(meta.cityDate)}" placeholder="Sekayu, 30 Juni 2026" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold" />
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div class="space-y-1.5">
                    <label class="block text-[10.5px] font-bold text-slate-600">Jabatan &amp; Nama Kepala Madrasah</label>
                    <input type="text" data-ar-meta="headmasterTitle" value="${esc(meta.headmasterTitle)}" class="w-full px-2 py-1 rounded border bg-white" />
                    <input type="text" data-ar-meta="headmasterName" value="${esc(meta.headmasterName)}" class="w-full px-2 py-1 rounded border bg-white font-bold" />
                    <input type="text" data-ar-meta="headmasterNip" value="${esc(meta.headmasterNip)}" class="w-full px-2 py-1 rounded border bg-white font-mono text-[11px]" />
                  </div>
                  <div class="space-y-1.5">
                    <label class="block text-[10.5px] font-bold text-slate-600">Jabatan &amp; Nama Guru Mapel</label>
                    <input type="text" data-ar-meta="teacherTitlePrefix" value="${esc(meta.teacherTitlePrefix)}" class="w-full px-2 py-1 rounded border bg-white" />
                    <input type="text" data-ar-meta="teacherName" value="${esc(meta.teacherName)}" class="w-full px-2 py-1 rounded border bg-white font-bold" />
                    <input type="text" data-ar-meta="teacherNip" value="${esc(meta.teacherNip)}" class="w-full px-2 py-1 rounded border bg-white font-mono text-[11px]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- KOLOM KANAN: PRATINJAU LANGSUNG 3 SHEET (ANALISIS, REMEDIAL, PENGAYAAN) -->
          <div class="xl:col-span-7 space-y-4">
            <!-- Ringkasan Statistik Pratinjau -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <div class="text-slate-500 font-semibold">Peserta (${esc(previewDs.kelasLabel)})</div>
                <div class="text-2xl font-extrabold text-slate-900 mt-1">${previewDs.rows.length}</div>
              </div>
              <div class="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
                <div class="text-emerald-800 font-semibold">Tuntas (Pengayaan)</div>
                <div class="text-2xl font-extrabold text-emerald-700 mt-1">${previewDs.tuntasCount} <span class="text-xs">(${previewDs.tuntasPct}%)</span></div>
              </div>
              <div class="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-sm">
                <div class="text-amber-800 font-semibold">Belum Tuntas (Remedial)</div>
                <div class="text-2xl font-extrabold text-amber-700 mt-1">${previewDs.remedialCount}</div>
              </div>
              <div class="bg-white p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 shadow-sm">
                <div class="text-indigo-800 font-semibold">Rata-Rata Nilai</div>
                <div class="text-2xl font-extrabold text-indigo-700 mt-1">${previewDs.avgScore}</div>
              </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div class="p-4 border-b flex flex-wrap items-center justify-between gap-3 bg-slate-50">
                <div class="flex flex-wrap items-center gap-2">
                  <button type="button" data-ar-sheet="analisis" class="min-h-[38px] px-3.5 py-2 rounded-xl font-extrabold text-xs transition ${arState.previewSheet === 'analisis' ? 'bg-indigo-700 text-white shadow-sm' : 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'}">Sheet 1: Analisis (${previewDs.rows.length})</button>
                  <button type="button" data-ar-sheet="remedial" class="min-h-[38px] px-3.5 py-2 rounded-xl font-extrabold text-xs transition ${arState.previewSheet === 'remedial' ? 'bg-amber-600 text-white shadow-sm' : 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'}">Sheet 2: Remedial (${previewDs.remedialRows.length})</button>
                  <button type="button" data-ar-sheet="pengayaan" class="min-h-[38px] px-3.5 py-2 rounded-xl font-extrabold text-xs transition ${arState.previewSheet === 'pengayaan' ? 'bg-emerald-700 text-white shadow-sm' : 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'}">Sheet 3: Pengayaan (${previewDs.pengayaanRows.length})</button>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-[11px] font-bold text-slate-500">Pratinjau Kelas:</span>
                  <select id="arPreviewKelas" class="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-extrabold text-xs">
                    ${arState.selectedClasses.map((k) => `<option value="${esc(k)}" ${arState.previewKelas === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
                    ${arState.selectedClasses.length > 1 ? `<option value="__ALL_SELECTED__" ${arState.previewKelas === '__ALL_SELECTED__' ? 'selected' : ''}>Gabungan (${arState.selectedClasses.length} Kelas)</option>` : ''}
                  </select>
                </div>
              </div>

              <!-- Isi Tabel Pratinjau Sheet -->
              <div class="p-4 space-y-3">
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] grid grid-cols-1 sm:grid-cols-2 gap-1">
                  <div><strong>NAMA SEKOLAH:</strong> ${esc(meta.schoolName)}</div>
                  <div><strong>MATA PELAJARAN:</strong> ${esc(resolveSubjectForClass(previewDs.kelasLabel, meta))}</div>
                  <div><strong>KELAS:</strong> ${esc(previewDs.kelasLabel)} • <strong>SEMESTER:</strong> ${esc(meta.semester)}</div>
                  <div><strong>KKTP:</strong> ${previewDs.kktp} • <strong>${previewDs.isComprehensive ? 'INDIKATOR PENILAIAN:' : 'BUTIR SOAL:'}</strong> ${previewDs.items.length} ${previewDs.isComprehensive ? 'Aspek LMS → Rapor' : 'Nomor'}</div>
                  ${previewDs.isComprehensive && previewDs.compSummary ? `<div class="sm:col-span-2 text-emerald-900"><strong>RUMUS RAPOR:</strong> ${esc(previewDs.compSummary.formulaLabel)}</div>` : ''}
                  <div class="sm:col-span-2 truncate"><strong>KD/Materi:</strong> ${esc(resolveKdForClass(previewDs.kelasLabel, meta))}</div>
                </div>

                ${
                  previewDs.isComprehensive && previewDs.compSummary
                    ? (() => {
                        const cs = previewDs.compSummary;
                        const gainTxt = cs.avgGain !== null ? `${cs.avgGain >= 0 ? '+' : ''}${cs.avgGain} poin` : 'Belum ada data pretes';
                        return `
                          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                            <div class="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200">
                              <div class="text-[10px] font-bold text-emerald-800 uppercase">📈 Δ Gain (Pretes → Akhir)</div>
                              <div class="font-extrabold text-sm text-emerald-950 mt-0.5">${gainTxt}</div>
                              <div class="text-[10px] text-emerald-700">Sampel ${cs.gainSampleCount} siswa • Rapor Min ${cs.raporMin} / Maks ${cs.raporMax}</div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-indigo-50/80 border border-indigo-200">
                              <div class="text-[10px] font-bold text-indigo-800 uppercase">🏅 Distribusi Predikat Rapor</div>
                              <div class="font-extrabold text-sm text-indigo-950 mt-0.5">A: ${cs.predCounts.A} &nbsp;|&nbsp; B: ${cs.predCounts.B} &nbsp;|&nbsp; C: ${cs.predCounts.C} &nbsp;|&nbsp; D: ${cs.predCounts.D}</div>
                              <div class="text-[10px] text-indigo-700">Tuntas ≥${previewDs.kktp}: ${previewDs.tuntasCount} siswa (${previewDs.tuntasPct}%)</div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200">
                              <div class="text-[10px] font-bold text-amber-800 uppercase">🎯 Jalur Diferensiasi &amp; Jam Aktif</div>
                              <div class="font-extrabold text-xs text-amber-950 mt-1">Modul: ${cs.pathCounts.modul} • OMR: ${cs.pathCounts.omr} • Sebaya: ${cs.pathCounts.sebaya}${cs.pathCounts.balanced ? ` • Seri: ${cs.pathCounts.balanced}` : ''}</div>
                              <div class="text-[10px] text-amber-800 mt-0.5">${cs.activeStuCnt ? `⏱️ Rata Aktif: ${esc(cs.avgActiveLabel || cs.avgActiveHours + ' jam')} (${cs.anomalyCnt ? `${cs.anomalyCnt} pantau` : 'Normal'})` : 'Data jam aktif otomatis ikut terekam'}</div>
                            </div>
                          </div>
                        `;
                      })()
                    : ''
                }

                ${
                  arState.previewSheet === 'analisis'
                    ? renderPreviewAnalisisTable(previewDs)
                    : arState.previewSheet === 'remedial'
                    ? renderPreviewFollowUpTable(previewDs.remedialRows, true)
                    : renderPreviewFollowUpTable(previewDs.pengayaanRows, false)
                }

                <!-- Pratinjau Blok Tanda Tangan -->
                <div class="pt-4 border-t grid grid-cols-2 gap-4 text-[11px] text-slate-700 px-2">
                  <div>
                    <div>Mengetahui,</div>
                    <div>${esc(meta.headmasterTitle)}</div>
                    <div class="h-8"></div>
                    <div class="font-extrabold underline">${esc(meta.headmasterName)}</div>
                    <div>${esc(meta.headmasterNip)}</div>
                  </div>
                  <div class="text-right sm:text-left sm:pl-12">
                    <div>${esc(meta.cityDate)}</div>
                    <div>${esc(`${meta.teacherTitlePrefix} ${resolveSubjectForClass(previewDs.kelasLabel, meta)}`.trim())}</div>
                    <div class="min-h-[46px] flex items-center">${window.LmsTeacherSignature ? window.LmsTeacherSignature.renderHtmlImg(meta.teacherName, 44, 'left') : ''}</div>
                    <div class="font-extrabold underline">${esc(meta.teacherName)}</div>
                    <div>${esc(meta.teacherNip)}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderPreviewAnalisisTable(ds) {
    if (!ds.rows.length) {
      return '<div class="p-8 text-center text-slate-400">Belum ada data siswa pada pilihan kelas ini.</div>';
    }
    const isComp = Boolean(ds.isComprehensive);
    const isManual = arState.sourceType === 'manual';
    const isPerItem = isManual && arState.manualInputMode === 'per_item';
    return `
      ${
        isComp
          ? `<div class="mb-2.5 p-3 rounded-xl bg-indigo-50/80 border border-indigo-200 space-y-2 text-[11px]">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-indigo-950 font-bold">🌟 <strong>Analisis Menyeluruh 1 Halaman:</strong> Seluruh nilai ditarik otomatis dari LMS (Pretes, Modul, OMR, Penilaian Sebaya, Remedial &amp; UAS). Anda juga dapat mengedit langsung angka indikator di tabel atau impor via Excel.</div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" id="btnArDlCompTpl" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-100 text-indigo-900 border border-indigo-300 font-extrabold whitespace-nowrap">⬇ Template Excel Menyeluruh</button>
                  <label class="px-2.5 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold whitespace-nowrap cursor-pointer inline-flex items-center gap-1">
                    📤 Upload Excel
                    <input type="file" id="arUploadCompExcel" accept=".xlsx,.xls" class="hidden" />
                  </label>
                  <button type="button" id="btnArClearCompOv" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold whitespace-nowrap" title="Hapus semua editan manual sel dan kembalikan ke nilai asli LMS">↺ Reset Edit</button>
                </div>
              </div>
            </div>`
          : isManual
          ? `<div class="mb-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-[11px]">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-emerald-200">
                  <button type="button" data-ar-manual-mode="auto_from_final" class="px-2.5 py-1 rounded-md font-extrabold transition ${!isPerItem ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}">⚡ Otomatis dari Nilai Akhir</button>
                  <button type="button" data-ar-manual-mode="per_item" class="px-2.5 py-1 rounded-md font-extrabold transition ${isPerItem ? 'bg-indigo-700 text-white' : 'text-slate-600 hover:bg-slate-100'}">✅ Input Benar Per Nomor Soal</button>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" id="btnArDlManualTpl" class="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold whitespace-nowrap">⬇ Template Excel (${isPerItem ? 'Per Soal' : 'Nilai Akhir'})</button>
                  <label class="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold whitespace-nowrap cursor-pointer inline-flex items-center gap-1">
                    📤 Upload Excel
                    <input type="file" id="arUploadManualExcel" accept=".xlsx,.xls" class="hidden" />
                  </label>
                  ${!isPerItem ? '<button type="button" id="btnArPasteManualScores" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold whitespace-nowrap">📋 Tempel Nilai</button>' : ''}
                </div>
              </div>
              <div class="text-emerald-950 font-semibold">${
                isPerItem
                  ? '✅ <strong>Mode Input Per Nomor Soal:</strong> Klik langsung kotak nomor soal (1..' + ds.items.length + ') untuk menandai <strong>Benar / Salah</strong> (atau upload dari Template Excel Per Soal). Total nilai &amp; daya serap otomatis dihitung!'
                  : '✍️ <strong>Mode Otomatis dari Nilai Akhir:</strong> Ketik/tempel/upload <strong>Nilai Akhir (0–98)</strong> — rincian skor per nomor soal, daya serap, remedial, dan pengayaan langsung terisi otomatis!'
              }</div>
            </div>`
          : ''
      }
      <div class="overflow-x-auto max-h-[500px] border rounded-xl">
        <table class="w-full text-left border-collapse text-[11px]">
          <thead class="bg-slate-100 border-b sticky top-0 z-10">
            <tr>
              <th class="py-2 px-2 border-r text-center">No</th>
              <th class="py-2 px-3 border-r min-w-[170px]">Nama Peserta Didik</th>
              ${ds.items.map((it) => `<th class="py-2 px-1.5 border-r text-center ${isComp ? 'min-w-[66px] bg-emerald-50/70 text-emerald-950 font-extrabold' : 'font-mono'}" title="${isComp ? esc(it.group + ': ' + it.label) : 'Maks ' + it.maxScore}">${esc(it.label || it.no)}</th>`).join('')}
              <th class="py-2 px-2 border-r text-center bg-indigo-50 text-indigo-950">${isComp ? 'Nilai Rapor' : (isManual && !isPerItem ? 'Nilai Akhir (Input)' : 'Total')}</th>
              <th class="py-2 px-2 border-r text-center bg-indigo-50 text-indigo-950">${isComp ? 'Predikat' : 'Daya Serap'}</th>
              <th class="py-2 px-2 text-center bg-indigo-50 text-indigo-950">Keterangan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${ds.rows
              .map(
                (r, idx) => `
              <tr class="hover:bg-slate-50">
                <td class="py-1.5 px-2 border-r text-center font-bold">${idx + 1}</td>
                <td class="py-1.5 px-3 border-r font-semibold text-slate-900">
                  <div>${esc(r.nama)}</div>
                  ${isComp && r.compMeta && r.compMeta.harianPathKey !== 'none' ? `<div class="text-[9.5px] text-slate-400">Jalur: ${esc(r.compMeta.harianSource)}${r.compMeta.gain !== null ? ` • Δ ${r.compMeta.gain >= 0 ? '+' : ''}${r.compMeta.gain}` : ''}</div>` : ''}
                </td>
                ${r.itemScores.map((sc, qIdx) => {
                  if (isComp) {
                    const it = ds.items[qIdx];
                    const hasD = r.itemHasData && r.itemHasData[qIdx];
                    const isLow = hasD && it.key !== 'pretest' && sc < ds.kktp;
                    return `<td class="py-1 px-1 border-r text-center"><input type="number" min="0" max="98" data-ar-comp-cell="${esc(r.stuKey)}::${esc(it.key)}" value="${hasD ? sc : ''}" placeholder="—" class="w-12 px-1 py-0.5 rounded border text-center font-mono text-[11px] ${it.key === 'harian' ? 'font-extrabold bg-teal-50/70 border-teal-200 text-teal-950' : isLow ? 'border-amber-300 bg-amber-50/50 text-amber-800 font-bold' : hasD ? 'border-slate-200 bg-white text-slate-900 font-semibold' : 'border-dashed border-slate-200 bg-slate-50/40 text-slate-400'}" /></td>`;
                  }
                  if (isPerItem) {
                    return `<td class="py-1 px-1 border-r text-center"><button type="button" data-ar-item-toggle="${esc(r.stuKey)}:${qIdx}:${ds.items[qIdx]?.maxScore || 2.5}" title="Klik toggle Benar (${ds.items[qIdx]?.maxScore || 2.5}) / Salah (0)" class="w-7 h-6 rounded font-mono font-bold text-[10px] border transition ${sc > 0 ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-slate-50 text-slate-400 border-slate-200 hover:border-indigo-400'}">${sc > 0 ? sc : '0'}</button></td>`;
                  }
                  return `<td class="py-1.5 px-1.5 border-r text-center font-mono ${sc > 0 ? 'text-slate-900' : 'text-slate-300'}">${sc}</td>`;
                }).join('')}
                <td class="py-1 px-2 border-r text-center font-extrabold ${isComp ? 'bg-indigo-50/40 text-indigo-950' : ''}">
                  ${
                    isManual && !isPerItem
                      ? `<input type="number" min="0" max="100" data-ar-manual-score="${esc(r.stuKey)}" value="${r.hasAttempt ? r.totalScore : ''}" placeholder="0-100" class="w-16 px-1.5 py-1 rounded-lg border-2 border-emerald-400 bg-white text-center font-extrabold text-slate-900" />`
                      : r.totalScore
                  }
                </td>
                <td class="py-1.5 px-2 border-r text-center font-bold">${isComp ? r.predicate : `${r.dayaSerapPct}%`}</td>
                <td class="py-1.5 px-2 text-center font-extrabold ${r.tuntas ? 'text-emerald-700' : 'text-amber-700'}">${r.keterangan}</td>
              </tr>`
              )
              .join('')}
          </tbody>
          ${
            isComp && ds.compSummary
              ? `<tfoot class="bg-emerald-50/80 border-t-2 border-emerald-200 font-bold text-[10.5px]">
                  <tr>
                    <td colspan="2" class="py-1.5 px-3 border-r text-right text-emerald-950">Rata-Rata Indikator</td>
                    ${ds.compSummary.indicatorStats.map((st) => `<td class="py-1.5 px-1 border-r text-center font-mono text-emerald-950">${st.filledCount ? st.avg : '—'}</td>`).join('')}
                    <td class="py-1.5 px-2 border-r text-center font-extrabold text-indigo-950">${ds.avgScore}</td>
                    <td class="py-1.5 px-2 border-r text-center">${ds.avgScore >= 90 ? 'A' : ds.avgScore >= 80 ? 'B' : ds.avgScore >= ds.kktp ? 'C' : 'D'}</td>
                    <td class="py-1.5 px-2 text-center text-emerald-800">${ds.tuntasPct}% Tuntas</td>
                  </tr>
                  <tr class="bg-slate-50">
                    <td colspan="2" class="py-1 px-3 border-r text-right text-slate-600">Ketuntasan ≥${ds.kktp} (%)</td>
                    ${ds.compSummary.indicatorStats.map((st) => `<td class="py-1 px-1 border-r text-center font-mono ${st.tuntasPct >= 75 ? 'text-emerald-700' : 'text-amber-700'}">${st.filledCount ? st.tuntasPct + '%' : '—'}</td>`).join('')}
                    <td colspan="3" class="py-1 px-2 text-center text-slate-700">${ds.tuntasCount}/${ds.rows.length} Siswa Tuntas Rapor</td>
                  </tr>
                </tfoot>`
              : ''
          }
        </table>
      </div>
    `;
  }

  function renderPreviewFollowUpTable(list, isRemedial) {
    if (!list.length) {
      return `<div class="p-8 text-center text-slate-400">Tidak ada siswa pada daftar ${isRemedial ? 'Remedial' : 'Pengayaan'} untuk kelas ini.</div>`;
    }
    return `
      <div class="space-y-2">
        <div class="text-[11px] text-slate-500">💡 Anda dapat menyesuaikan langsung teks kegiatan atau nilai per siswa di bawah ini sebelum men-download Excel:</div>
        <div class="overflow-x-auto max-h-[450px] border rounded-xl">
          <table class="w-full text-left border-collapse text-[11px]">
            <thead class="bg-slate-100 border-b sticky top-0 z-10">
              <tr>
                <th class="py-2 px-2.5 border-r text-center w-10">No</th>
                <th class="py-2 px-3 border-r">Nama Peserta Didik</th>
                <th class="py-2 px-2 border-r text-center w-20">Nilai Awal</th>
                <th class="py-2 px-3 border-r">${isRemedial ? 'Kegiatan Remedial' : 'Kegiatan Pengayaan'}</th>
                <th class="py-2 px-2.5 text-center w-24">Nilai ${isRemedial ? 'Remedial' : 'Pengayaan'}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${list
                .map(
                  (r, idx) => `
                <tr class="hover:bg-slate-50">
                  <td class="py-1.5 px-2.5 border-r text-center font-bold">${idx + 1}</td>
                  <td class="py-1.5 px-3 border-r font-bold text-slate-900">${esc(r.nama)}</td>
                  <td class="py-1.5 px-2 border-r text-center text-slate-500">${r.totalScore}</td>
                  <td class="py-1.5 px-2 border-r">
                    <input type="text" data-ar-stu-act="${esc(r.stuKey)}" data-ar-isrem="${isRemedial ? '1' : '0'}" value="${esc(isRemedial ? r.remedialAct : r.pengayaanAct)}" class="w-full px-2 py-1 rounded border border-slate-200 bg-white" />
                  </td>
                  <td class="py-1.5 px-2 text-center">
                    <input type="number" min="0" max="100" data-ar-stu-sc="${esc(r.stuKey)}" data-ar-isrem="${isRemedial ? '1' : '0'}" value="${esc(isRemedial ? r.remedialScore : r.pengayaanScore)}" class="w-16 px-2 py-1 rounded border border-slate-300 font-extrabold text-center" />
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ===================== BIND EVENTS ===================== */
  function bindEvents(host) {
    if (!arState.loaded) {
      ensureOmrDataLoaded(false).then(() => {
        if (!arState.selectedCourseId && host.courses && host.courses[0]) {
          arState.selectedCourseId = host.courses[0].id;
        }
        host.render();
      });
      return;
    }

    const selSrc = document.getElementById('arSourceType');
    if (selSrc) {
      selSrc.addEventListener('change', (e) => {
        arState.sourceType = e.target.value;
        syncMetaFromSelectedSource(host);
        host.render();
      });
    }

    const selEx = document.getElementById('arSelectExam');
    if (selEx) {
      selEx.addEventListener('change', (e) => {
        arState.selectedExamId = e.target.value;
        syncMetaFromSelectedSource(host);
        host.render();
      });
    }

    const selCr = document.getElementById('arSelectCourse');
    if (selCr) {
      selCr.addEventListener('change', (e) => {
        arState.selectedCourseId = e.target.value;
        syncMetaFromSelectedSource(host);
        host.render();
      });
    }

    document.getElementById('arCompModuleFilter')?.addEventListener('change', (e) => {
      arState.compModuleFilter = e.target.value || 'all';
      host.render();
    });

    document.querySelectorAll('[data-ar-comp-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pKey = btn.getAttribute('data-ar-comp-preset');
        const keys = COMP_PRESETS[pKey] || COMP_PRESETS.full_lms;
        const cur = getCompIndicators(arState.meta);
        cur.forEach((it) => { it.enabled = keys.includes(it.key) || Boolean(it.isCustom); });
        arState.meta.compIndicators = cur;
        saveMeta(arState.meta);
        host.render();
      });
    });

    document.getElementById('btnArCompResetInd')?.addEventListener('click', () => {
      arState.meta.compIndicators = DEFAULT_COMP_INDICATORS.map((x) => ({ ...x }));
      saveMeta(arState.meta);
      host.showToast('Daftar indikator menyeluruh dikembalikan ke standar LMS.', 'info');
      host.render();
    });

    document.querySelectorAll('[data-ar-comp-toggle]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const idx = Number(chk.getAttribute('data-ar-comp-toggle'));
        const cur = getCompIndicators(arState.meta);
        if (!cur[idx]) return;
        const enabledAfter = cur.filter((x, i) => (i === idx ? chk.checked : x.enabled !== false)).length;
        if (enabledAfter < 1) {
          chk.checked = true;
          return host.showToast('Minimal 1 indikator harus tetap aktif.', 'warning');
        }
        cur[idx].enabled = Boolean(chk.checked);
        arState.meta.compIndicators = cur;
        saveMeta(arState.meta);
        host.render();
      });
    });

    document.querySelectorAll('[data-ar-comp-label]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const idx = Number(inp.getAttribute('data-ar-comp-label'));
        const cur = getCompIndicators(arState.meta);
        if (!cur[idx]) return;
        const v = norm(inp.value);
        if (v) cur[idx].label = v;
        arState.meta.compIndicators = cur;
        saveMeta(arState.meta);
        host.render();
      });
    });

    document.querySelectorAll('[data-ar-comp-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-ar-comp-del'));
        const cur = getCompIndicators(arState.meta);
        if (!cur[idx] || !cur[idx].isCustom) return;
        cur.splice(idx, 1);
        arState.meta.compIndicators = cur;
        saveMeta(arState.meta);
        host.render();
      });
    });

    document.getElementById('btnArAddCompInd')?.addEventListener('click', () => {
      const inp = document.getElementById('arNewCompIndLabel');
      const lbl = norm(inp && inp.value);
      if (!lbl) return host.showToast('Ketik nama indikator baru terlebih dahulu.', 'warning');
      const cur = getCompIndicators(arState.meta);
      cur.push({ key: 'custom_' + Date.now(), label: lbl, group: 'Kustom', enabled: true, isCustom: true });
      arState.meta.compIndicators = cur;
      saveMeta(arState.meta);
      host.showToast(`Indikator "${lbl}" ditambahkan ke tabel analisis!`, 'success');
      host.render();
    });

    document.querySelectorAll('[data-ar-comp-cell]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const parts = String(inp.getAttribute('data-ar-comp-cell') || '').split('::');
        if (parts.length < 2) return;
        const indKey = parts.pop();
        const stuKey = parts.join('::');
        const raw = norm(inp.value);
        if (!arState.compOverrides[stuKey]) arState.compOverrides[stuKey] = {};
        if (raw === '') {
          delete arState.compOverrides[stuKey][indKey];
        } else {
          arState.compOverrides[stuKey][indKey] = clamp(Math.round(Number(raw)), 0, 98);
        }
        saveCompOverrides(arState.compOverrides);
        host.render();
      });
    });

    document.getElementById('btnArClearCompOv')?.addEventListener('click', () => {
      arState.compOverrides = {};
      saveCompOverrides({});
      host.showToast('Semua editan sel manual direset kembali ke nilai asli LMS.', 'info');
      host.render();
    });

    document.getElementById('btnArDlCompTpl')?.addEventListener('click', () => {
      if (!window.XLSX) return host.showToast('Library Excel belum termuat.', 'error');
      const targetCls = arState.selectedClasses.length ? arState.selectedClasses : [arState.previewKelas || 'XII.A'];
      const ds = buildDatasetForClasses(host, targetCls);
      if (!ds.rows.length) return host.showToast('Tidak ada siswa di kelas terpilih.', 'warning');
      const wb = window.XLSX.utils.book_new();
      const header = ['No', 'ID Siswa', 'Nama Siswa', 'Kelas', ...ds.items.map((it) => it.label)];
      const rows = [header];
      ds.rows.forEach((r, idx) => {
        rows.push([
          idx + 1,
          r.siswaId || '',
          r.nama || '',
          r.kelas || '',
          ...r.itemScores.map((v, qi) => (r.itemHasData && r.itemHasData[qi] ? v : ''))
        ]);
      });
      const ws = window.XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = [{ wch: 5 }, { wch: 12 }, { wch: 30 }, { wch: 10 }, ...ds.items.map(() => ({ wch: 13 }))];
      window.XLSX.utils.book_append_sheet(wb, ws, 'Analisis_Menyeluruh');
      const clsTag = targetCls.length === 1 ? targetCls[0].replace(/[^A-Z0-9.-]/gi, '_') : `${targetCls.length}_Kelas`;
      window.XLSX.writeFile(wb, `Template_Analisis_Menyeluruh_${clsTag}_MAN1Muba.xlsx`);
      host.showToast(`Template Excel Menyeluruh (${ds.rows.length} siswa × ${ds.items.length} indikator) diunduh!`, 'success');
    });

    document.getElementById('arUploadCompExcel')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f || !window.XLSX) return;
      try {
        const buf = await f.arrayBuffer();
        const wb = window.XLSX.read(buf, { type: 'array' });
        const allStu = (host.students || []).filter((s) => s.jenis !== 'uji_coba');
        const byId = {}, byNameCls = {}, byNameOnly = {};
        allStu.forEach((s) => {
          const kls = norm(s.kelas).toUpperCase();
          byId[norm(s.id).toUpperCase()] = s;
          byNameCls[`${norm(s.nama).toUpperCase()}|${kls}`] = s;
          byNameOnly[norm(s.nama).toUpperCase()] = s;
        });
        const activeInds = getCompIndicators(arState.meta).filter((x) => x.enabled !== false);
        const indByNormLbl = {};
        activeInds.forEach((it) => {
          indByNormLbl[norm(it.label).toLowerCase().replace(/[^a-z0-9]/g, '')] = it.key;
          indByNormLbl[norm(it.key).toLowerCase().replace(/[^a-z0-9]/g, '')] = it.key;
        });
        let matched = 0;
        wb.SheetNames.forEach((shName) => {
          const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[shName], { header: 1, defval: '' });
          if (rows.length < 2) return;
          const hdr = rows[0].map((h) => String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
          const colId = hdr.findIndex((h) => ['idsiswa', 'id'].includes(h));
          const colNama = hdr.findIndex((h) => ['namasiswa', 'nama', 'namapesertadidik'].includes(h));
          const colKls = hdr.findIndex((h) => ['kelas', 'rombel'].includes(h));
          const colIndMap = [];
          hdr.forEach((h, ci) => {
            if (ci <= 3 && (ci === colId || ci === colNama || ci === colKls || h === 'no')) return;
            if (indByNormLbl[h]) colIndMap.push({ ci, key: indByNormLbl[h] });
            else if (ci >= 4 && activeInds[ci - 4]) colIndMap.push({ ci, key: activeInds[ci - 4].key });
          });
          for (let i = 1; i < rows.length; i++) {
            const r = rows[i];
            const idV = colId >= 0 ? norm(r[colId]).toUpperCase() : norm(r[1]).toUpperCase();
            const nmV = colNama >= 0 ? norm(r[colNama]).toUpperCase() : norm(r[2]).toUpperCase();
            const klV = colKls >= 0 ? norm(r[colKls]).toUpperCase() : norm(r[3]).toUpperCase();
            const stu = byId[idV] || byNameCls[`${nmV}|${klV}`] || byNameOnly[nmV];
            if (!stu) continue;
            const stuKey = `${norm(stu.kelas).toUpperCase()}|${stu.id || stu.nama}`;
            let anyCol = false;
            colIndMap.forEach(({ ci, key }) => {
              const raw = norm(r[ci]);
              if (raw !== '' && !isNaN(Number(raw))) {
                if (!arState.compOverrides[stuKey]) arState.compOverrides[stuKey] = {};
                arState.compOverrides[stuKey][key] = clamp(Math.round(Number(raw)), 0, 98);
                anyCol = true;
              }
            });
            if (anyCol) matched++;
          }
        });
        if (!matched) return host.showToast('Tidak ada data indikator valid yang cocok. Gunakan Template Excel Menyeluruh.', 'warning');
        saveCompOverrides(arState.compOverrides);
        host.showToast(`${matched} baris nilai indikator menyeluruh berhasil diimpor!`, 'success');
        host.render();
      } catch (err) {
        host.showToast(err.message || 'Gagal membaca file Excel menyeluruh.', 'error');
      } finally {
        e.target.value = '';
      }
    });

    document.querySelectorAll('input[name="arClassPick"]').forEach((chk) => {
      chk.addEventListener('change', () => {
        arState.selectedClasses = Array.from(document.querySelectorAll('input[name="arClassPick"]:checked')).map((c) => c.value);
        host.render();
      });
    });

    document.getElementById('btnArClsExam')?.addEventListener('click', () => {
      const ex = arState.omrExams.find((x) => x.id === arState.selectedExamId);
      if (ex && Array.isArray(ex.classes) && ex.classes.length) {
        arState.selectedClasses = ex.classes.map((k) => norm(k).toUpperCase());
      } else {
        arState.selectedClasses = listAllKnownClasses(host).slice(0, 4);
      }
      host.render();
    });

    document.getElementById('btnArClsAll')?.addEventListener('click', () => {
      arState.selectedClasses = listAllKnownClasses(host);
      host.render();
    });

    document.getElementById('btnArClsClear')?.addEventListener('click', () => {
      const all = listAllKnownClasses(host);
      arState.selectedClasses = all.length ? [all[0]] : [];
      host.render();
    });

    document.getElementById('arManualQCount')?.addEventListener('change', (e) => {
      arState.manualQuestionCount = clamp(Number(e.target.value || 30), 5, 50);
      host.render();
    });

    document.querySelectorAll('[data-ar-manual-score]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const key = inp.getAttribute('data-ar-manual-score');
        const v = norm(inp.value);
        if (v === '') {
          delete arState.manualScores[key];
        } else {
          arState.manualScores[key] = clamp(Number(v), 0, 98);
        }
        saveManualScores(arState.manualScores);
        host.render();
      });
    });

    document.querySelectorAll('[data-ar-manual-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        arState.manualInputMode = btn.getAttribute('data-ar-manual-mode') === 'per_item' ? 'per_item' : 'auto_from_final';
        host.render();
      });
    });

    document.querySelectorAll('[data-ar-item-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parts = btn.getAttribute('data-ar-item-toggle').split(':');
        const maxSc = Number(parts.pop() || 2.5);
        const qIdx = Number(parts.pop() || 0);
        const stuKey = parts.join(':');
        const cnt = clamp(Number(arState.manualQuestionCount || 30), 5, 50);
        const cur = Array.isArray(arState.manualItemScores[stuKey]) ? arState.manualItemScores[stuKey].slice() : new Array(cnt).fill(0);
        while (cur.length < cnt) cur.push(0);
        cur[qIdx] = Number(cur[qIdx] || 0) > 0 ? 0 : maxSc;
        arState.manualItemScores[stuKey] = cur;
        saveManualItemScores(arState.manualItemScores);
        host.render();
      });
    });

    document.getElementById('btnArDlManualTpl')?.addEventListener('click', () => {
      if (!window.XLSX) return host.showToast('Library Excel belum termuat.', 'error');
      const targetCls = arState.selectedClasses.length ? arState.selectedClasses : [arState.previewKelas || 'XII.A'];
      const targetUpper = targetCls.map((c) => norm(c).toUpperCase());
      const stuList = (host.students || [])
        .filter((s) => s.jenis !== 'uji_coba' && targetUpper.includes(norm(s.kelas).toUpperCase()))
        .sort((a, b) => (a.kelas === b.kelas ? String(a.nama || '').localeCompare(String(b.nama || '')) : String(a.kelas || '').localeCompare(String(b.kelas || ''), 'id', { numeric: true })));
      if (!stuList.length) return host.showToast('Tidak ada siswa di kelas terpilih untuk dibuatkan template.', 'warning');
      const wb = window.XLSX.utils.book_new();
      const isPerItem = arState.manualInputMode === 'per_item';
      const qCnt = clamp(Number(arState.manualQuestionCount || 30), 5, 50);
      const header = isPerItem
        ? ['No', 'ID Siswa', 'NISN', 'Nama Siswa', 'Kelas', ...Array.from({ length: qCnt }, (_, i) => `S${i + 1}`)]
        : ['No', 'ID Siswa', 'NISN', 'Nama Siswa', 'Kelas', 'Nilai Akhir (0-98)'];
      const rows = [header];
      stuList.forEach((st, idx) => {
        const k1 = `${norm(st.kelas).toUpperCase()}|${st.id}`;
        const k2 = `${norm(st.kelas).toUpperCase()}|${st.nama}`;
        if (isPerItem) {
          const arr = arState.manualItemScores[k1] || arState.manualItemScores[k2] || [];
          rows.push([idx + 1, st.id || '', st.nisn || '', st.nama || '', norm(st.kelas).toUpperCase(), ...Array.from({ length: qCnt }, (_, i) => (arr[i] !== undefined ? arr[i] : ''))]);
        } else {
          const cur = arState.manualScores[k1] !== undefined ? arState.manualScores[k1] : (arState.manualScores[k2] !== undefined ? arState.manualScores[k2] : '');
          rows.push([idx + 1, st.id || '', st.nisn || '', st.nama || '', norm(st.kelas).toUpperCase(), cur]);
        }
      });
      const ws = window.XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = isPerItem
        ? [{ wch: 5 }, { wch: 12 }, { wch: 14 }, { wch: 30 }, { wch: 10 }, ...Array.from({ length: qCnt }, () => ({ wch: 5 }))]
        : [{ wch: 5 }, { wch: 12 }, { wch: 14 }, { wch: 32 }, { wch: 10 }, { wch: 18 }];
      window.XLSX.utils.book_append_sheet(wb, ws, isPerItem ? 'Nilai_Per_Soal' : 'Nilai_Manual');
      const clsTag = targetCls.length === 1 ? targetCls[0].replace(/[^A-Z0-9.-]/gi, '_') : `${targetCls.length}_Kelas`;
      window.XLSX.writeFile(wb, `Template_${isPerItem ? 'Nilai_Per_Soal' : 'Nilai_Manual'}_${clsTag}_MAN1Muba.xlsx`);
      host.showToast(`Template Excel (${stuList.length} siswa) berhasil diunduh!`, 'success');
    });

    document.getElementById('arUploadManualExcel')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f || !window.XLSX) return;
      try {
        const buf = await f.arrayBuffer();
        const wb = window.XLSX.read(buf, { type: 'array' });
        const allStu = (host.students || []).filter((s) => s.jenis !== 'uji_coba');
        const byId = {};
        const byNisn = {};
        const byNameCls = {};
        const byNameOnly = {};
        allStu.forEach((s) => {
          const kls = norm(s.kelas).toUpperCase();
          byId[norm(s.id).toUpperCase()] = s;
          if (norm(s.nisn)) byNisn[norm(s.nisn)] = s;
          byNameCls[`${norm(s.nama).toUpperCase()}|${kls}`] = s;
          byNameOnly[norm(s.nama).toUpperCase()] = s;
        });
        const isPerItem = arState.manualInputMode === 'per_item';
        const qCnt = clamp(Number(arState.manualQuestionCount || 30), 5, 50);
        const defaultMaxFor = (i) => (qCnt === 30 ? (i < 20 ? 2.5 : 5) : Math.round((100 / qCnt) * 100) / 100);
        let matched = 0;
        wb.SheetNames.forEach((shName) => {
          const rows = window.XLSX.utils.sheet_to_json(wb.Sheets[shName], { header: 1, defval: '' });
          if (rows.length < 2) return;
          const hdr = rows[0].map((h) => String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
          const colId = hdr.findIndex((h) => ['idsiswa', 'id'].includes(h));
          const colNisn = hdr.findIndex((h) => h === 'nisn');
          const colNama = hdr.findIndex((h) => ['namasiswa', 'nama', 'namapesertadidik'].includes(h));
          const colKls = hdr.findIndex((h) => ['kelas', 'rombel'].includes(h));
          let colNilai = hdr.findIndex((h) => h.includes('nilai') || h.includes('skor') || h.includes('total'));
          if (colNilai < 0) colNilai = 5;
          for (let i = 1; i < rows.length; i++) {
            const r = rows[i];
            const idVal = colId >= 0 ? norm(r[colId]).toUpperCase() : norm(r[1]).toUpperCase();
            const nisnVal = colNisn >= 0 ? norm(r[colNisn]) : norm(r[2]);
            const namaVal = colNama >= 0 ? norm(r[colNama]).toUpperCase() : norm(r[3]).toUpperCase();
            const klsVal = colKls >= 0 ? norm(r[colKls]).toUpperCase() : norm(r[4]).toUpperCase();
            const stu = byId[idVal] || byNisn[nisnVal] || byNameCls[`${namaVal}|${klsVal}`] || byNameOnly[namaVal];
            if (!stu) continue;
            const key = `${norm(stu.kelas).toUpperCase()}|${stu.id || stu.nama}`;
            if (isPerItem) {
              const arr = [];
              let anyVal = false;
              for (let q = 0; q < qCnt; q++) {
                const cell = norm(r[5 + q]).toUpperCase();
                const mx = defaultMaxFor(q);
                if (cell === 'B' || cell === 'BENAR' || cell === 'V' || cell === '✓') { arr.push(mx); anyVal = true; }
                else if (cell === 'S' || cell === 'SALAH' || cell === 'X' || cell === '') { arr.push(0); if (cell !== '') anyVal = true; }
                else if (!isNaN(Number(cell))) {
                  const num = Number(cell);
                  arr.push(num === 1 && mx > 1 ? mx : Math.min(mx, Math.max(0, num)));
                  anyVal = true;
                } else arr.push(0);
              }
              if (anyVal) { arState.manualItemScores[key] = arr; matched++; }
            } else {
              const rawVal = norm(r[colNilai]);
              if (rawVal === '' || isNaN(Number(rawVal))) continue;
              arState.manualScores[key] = clamp(Number(rawVal), 0, 98);
              matched++;
            }
          }
        });
        if (!matched) return host.showToast('Tidak ada baris nilai valid yang cocok dengan data siswa. Pastikan memakai Template Excel.', 'warning');
        if (isPerItem) saveManualItemScores(arState.manualItemScores);
        else saveManualScores(arState.manualScores);
        host.showToast(`${matched} data siswa dari Excel berhasil diimpor & analisis otomatis diperbarui!`, 'success');
        host.render();
      } catch (err) {
        host.showToast(err.message || 'Gagal membaca file Excel nilai manual.', 'error');
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('btnArPasteManualScores')?.addEventListener('click', () => {
      const raw = prompt('Tempel daftar nilai akhir siswa (1 angka per baris atau dipisahkan koma/spasi, sesuai urutan nama di tabel):');
      if (!raw) return;
      const nums = raw.split(/[\r\n,;\t\s]+/).map((x) => x.trim()).filter((x) => x !== '' && !isNaN(Number(x)));
      if (!nums.length) return host.showToast('Tidak ada angka nilai valid yang terbaca.', 'warning');
      const inputs = Array.from(document.querySelectorAll('[data-ar-manual-score]'));
      let applied = 0;
      inputs.forEach((inp, idx) => {
        if (idx < nums.length) {
          const key = inp.getAttribute('data-ar-manual-score');
          arState.manualScores[key] = clamp(Number(nums[idx]), 0, 98);
          applied++;
        }
      });
      saveManualScores(arState.manualScores);
      host.showToast(`${applied} nilai akhir berhasil diisi & analisis butir soal langsung diperbarui!`, 'success');
      host.render();
    });

    document.getElementById('arManipPresetPct')?.addEventListener('change', (e) => {
      if (e.target.value !== 'custom') {
        arState.manipTargetPassPct = Number(e.target.value);
        host.render();
      }
    });
    document.getElementById('arManipPctInput')?.addEventListener('change', (e) => {
      arState.manipTargetPassPct = clamp(Number(e.target.value || 80), 0, 100);
      host.render();
    });
    document.getElementById('arManipPassMin')?.addEventListener('change', (e) => {
      arState.manipPassMin = clamp(Number(e.target.value || 75), 50, 98);
      host.render();
    });
    document.getElementById('arManipPassMax')?.addEventListener('change', (e) => {
      arState.manipPassMax = clamp(Number(e.target.value || 94), 50, 98);
      host.render();
    });
    document.querySelectorAll('[data-ar-subj-preset-grade]').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const gr = sel.getAttribute('data-ar-subj-preset-grade');
        if (!arState.meta.subjectByGrade) arState.meta.subjectByGrade = {};
        arState.meta.subjectByGrade[gr] = e.target.value;
        arState.meta.subject = e.target.value;
        saveMeta(arState.meta);
        host.render();
      });
    });
    document.querySelectorAll('[data-ar-subj-grade]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const gr = inp.getAttribute('data-ar-subj-grade');
        if (!arState.meta.subjectByGrade) arState.meta.subjectByGrade = {};
        arState.meta.subjectByGrade[gr] = norm(inp.value);
        arState.meta.subject = norm(inp.value) || arState.meta.subject;
        saveMeta(arState.meta);
        host.render();
      });
    });
    document.getElementById('arSemesterSelect')?.addEventListener('change', (e) => {
      arState.meta.semester = e.target.value;
      saveMeta(arState.meta);
      host.render();
    });
    document.querySelectorAll('[data-ar-kd-preset-key]').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        if (!e.target.value) return;
        const k = sel.getAttribute('data-ar-kd-preset-key');
        if (!arState.meta.kdByKey) arState.meta.kdByKey = {};
        arState.meta.kdByKey[k] = e.target.value;
        arState.meta.kdMateri = e.target.value;
        saveMeta(arState.meta);
        host.render();
      });
    });
    document.querySelectorAll('[data-ar-kd-key]').forEach((ta) => {
      ta.addEventListener('change', () => {
        const k = ta.getAttribute('data-ar-kd-key');
        if (!arState.meta.kdByKey) arState.meta.kdByKey = {};
        arState.meta.kdByKey[k] = ta.value;
        arState.meta.kdMateri = ta.value;
        saveMeta(arState.meta);
        host.render();
      });
    });
    ['arBentukTesPreset', 'arRemActPreset', 'arPengActPreset'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', (e) => {
        if (!e.target.value) return;
        const map = { arBentukTesPreset: 'bentukTesAnalisis', arKdPreset: 'kdMateri', arRemActPreset: 'kegiatanRemedial', arPengActPreset: 'kegiatanPengayaan' };
        arState.meta[map[id]] = e.target.value;
        saveMeta(arState.meta);
        host.render();
      });
    });

    document.getElementById('arDataMode')?.addEventListener('change', (e) => {
      arState.dataMode = e.target.value === 'laporan' ? 'laporan' : 'real';
      host.render();
    });

    document.getElementById('arExportMode')?.addEventListener('change', (e) => {
      arState.exportMode = e.target.value;
    });

    document.getElementById('arIncludeUnscanned')?.addEventListener('change', (e) => {
      arState.meta.includeUnscannedRoster = Boolean(e.target.checked);
      saveMeta(arState.meta);
      host.render();
    });

    document.querySelectorAll('[data-ar-meta]').forEach((el) => {
      el.addEventListener('change', () => {
        const key = el.getAttribute('data-ar-meta');
        arState.meta[key] = el.type === 'number' ? Number(el.value || 0) : el.value;
        saveMeta(arState.meta);
        host.render();
      });
    });

    document.querySelectorAll('[data-ar-sheet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        arState.previewSheet = btn.getAttribute('data-ar-sheet');
        host.render();
      });
    });

    document.getElementById('arPreviewKelas')?.addEventListener('change', (e) => {
      arState.previewKelas = e.target.value;
      host.render();
    });

    document.querySelectorAll('[data-ar-stu-act]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const key = inp.getAttribute('data-ar-stu-act');
        const isRem = inp.getAttribute('data-ar-isrem') === '1';
        const cur = arState.customStudentOverrides[key] || {};
        if (isRem) cur.remedialAct = inp.value; else cur.pengayaanAct = inp.value;
        arState.customStudentOverrides[key] = cur;
      });
    });

    document.querySelectorAll('[data-ar-stu-sc]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const key = inp.getAttribute('data-ar-stu-sc');
        const isRem = inp.getAttribute('data-ar-isrem') === '1';
        const cur = arState.customStudentOverrides[key] || {};
        const val = inp.value === '' ? '' : Number(inp.value);
        if (isRem) cur.remedialScore = val; else cur.pengayaanScore = val;
        arState.customStudentOverrides[key] = cur;
      });
    });

    document.getElementById('btnArSaveDraft')?.addEventListener('click', () => {
      const defName = `Laporan ${arState.meta.subject || 'Mapel'} (${(arState.selectedClasses || []).join(', ') || 'Semua'})`;
      const name = prompt('Beri nama draf laporan ini agar mudah dibuka & diedit nanti:', defName);
      if (name === null) return;
      const list = loadSavedDrafts();
      const snap = captureCurrentDraftSnapshot(name);
      list.unshift(snap);
      saveDraftsList(list.slice(0, 30));
      if (host.showToast) host.showToast(`Draf "${snap.name}" disimpan!`, 'success');
      if (host.render) host.render();
    });
    document.getElementById('btnArOpenDrafts')?.addEventListener('click', () => {
      openSavedDraftsModal(host);
    });
    document.getElementById('btnArConfigTtd')?.addEventListener('click', () => {
      if (window.LmsTeacherSignature && window.LmsTeacherSignature.openConfigModal) {
        window.LmsTeacherSignature.openConfigModal(host, arState.meta.teacherName);
      }
    });
    document.getElementById('btnArPrintPdf')?.addEventListener('click', () => {
      openPrintPdfLaporan(host);
    });
    const btnExp = document.getElementById('btnArExportNow');
    if (btnExp) {
      btnExp.addEventListener('click', async () => {
        if (!arState.selectedClasses.length) {
          return host.showToast('Pilih minimal 1 kelas terlebih dahulu.', 'warning');
        }
        const safeSubj = norm(arState.meta.subject || 'Mapel').replace(/[^a-zA-Z0-9]+/g, '_');
        const filePrefix = arState.sourceType === 'comprehensive' ? 'Analisis_Menyeluruh_Rapor' : 'Analisis_Remedial_Pengayaan';
        const mode = document.getElementById('arExportMode')?.value || arState.exportMode;

        try {
          if (mode === 'single_3sheets') {
            host.setLoader(true, 'Menyusun Workbook Excel (3 Sheet)...', 'Menghasilkan sheet Analisis, Remedial, dan Pengayaan beserta rumus & tanda tangan.');
            const ds = buildDatasetForClasses(host, arState.selectedClasses);
            const clsTag = arState.selectedClasses.length === 1 ? arState.selectedClasses[0] : `${arState.selectedClasses.length}_Kelas`;
            await downloadWorkbook([{ prefix: '', dataset: ds }], `${filePrefix}_${safeSubj}_${clsTag}.xlsx`);
            host.setLoader(false);
            host.showToast(`File Excel (${clsTag}) berhasil di-generate!`, 'success');
          } else if (mode === 'single_multisheet') {
            host.setLoader(true, 'Menyusun 1 File Excel Multi-Kelas...', `Menggabungkan ${arState.selectedClasses.length} kelas ke dalam satu file Excel lengkap.`);
            const entries = arState.selectedClasses.map((kls) => ({
              prefix: kls,
              dataset: buildDatasetForClasses(host, [kls], kls)
            }));
            await downloadWorkbook(entries, `${filePrefix}_${safeSubj}_Semua_${arState.selectedClasses.length}_Kelas.xlsx`);
            host.setLoader(false);
            host.showToast(`1 File Excel berisi ${arState.selectedClasses.length} kelas berhasil diunduh!`, 'success');
          } else {
            // multi_files: 1 kelas = 1 file .xlsx terpisah (masing-masing 3 sheet standar Analisis, Remedial, Pengayaan)
            host.setLoader(true, `Men-generate ${arState.selectedClasses.length} File Excel Terpisah...`, 'Masing-masing kelas dibuatkan 1 file .xlsx berisi sheet Analisis, Remedial, dan Pengayaan.');
            for (let i = 0; i < arState.selectedClasses.length; i++) {
              const kls = arState.selectedClasses[i];
              const ds = buildDatasetForClasses(host, [kls], kls);
              await downloadWorkbook([{ prefix: '', dataset: ds }], `${filePrefix}_${safeSubj}_${kls}.xlsx`);
              if (i < arState.selectedClasses.length - 1) {
                await new Promise((r) => setTimeout(r, 350));
              }
            }
            host.setLoader(false);
            host.showToast(`Berhasil mengunduh ${arState.selectedClasses.length} file Excel per kelas!`, 'success');
          }
        } catch (err) {
          host.setLoader(false);
          host.showToast(err.message || 'Gagal membuat file Excel.', 'error');
        }
      });
    }
  }

  function openPrintPdfLaporan(host) {
    const meta = arState.meta;
    const targets = arState.selectedClasses.length ? arState.selectedClasses : [arState.previewKelas || 'XII.A'];
    const datasets = targets.map((cls) => buildDatasetForClasses(host, [cls]));

    const PAPER_MM = {
      A4: { w: 210, h: 297 },
      F4: { w: 215, h: 330 },
      Legal: { w: 216, h: 356 },
      Letter: { w: 216, h: 279 }
    };
    const getDims = (paper, orient) => {
      const base = PAPER_MM[paper] || PAPER_MM.A4;
      const isPort = orient === 'portrait';
      const pw = isPort ? base.w : base.h;
      const ph = isPort ? base.h : base.w;
      // Margin @page 6mm di semua sisi (12mm total), ditambah buffer aman 3mm vertikal agar TIDAK pernah meluber ke halaman 2
      return {
        pw,
        ph,
        innerW: pw - 13,
        innerH: ph - 15,
        css: `${paper === 'F4' ? '215mm 330mm' : (paper || 'A4')} ${isPort ? 'portrait' : 'landscape'}`
      };
    };

    const dimA = getDims(meta.paperAnalisis || 'A4', meta.orientAnalisis || 'landscape');
    const dimR = getDims(meta.paperRemedial || 'A4', meta.orientRemedial || 'portrait');
    const dimP = getDims(meta.paperPengayaan || 'A4', meta.orientPengayaan || 'portrait');

    const computeRowStyle = (rowCount, dim, isAnalisis) => {
      const n = Math.max(10, rowCount);
      const availPx = (dim.innerH - (isAnalisis ? 64 : 58)) * 3.7795;
      const perRowPx = availPx / (n + (isAnalisis ? 4.5 : 2));
      const padV = Math.max(1, Math.min(5, Math.floor((perRowPx - (isAnalisis ? 9.5 : 11)) / 2)));
      const fs = isAnalisis
        ? (perRowPx >= 17 ? 8.2 : perRowPx >= 13.5 ? 7.4 : 6.7)
        : (perRowPx >= 21 ? 9.8 : perRowPx >= 16 ? 8.8 : 8.0);
      return { padV, fs };
    };

    const sigHtml = (clsLabel, summaryHtml, subjEff) => `
      <div class="sheet-footer">
        ${summaryHtml || ''}
        <div class="sig-row">
          <div class="sig-box">
            <div>Mengetahui,</div>
            <div>${esc(meta.headmasterTitle)}</div>
            <div class="sig-space"></div>
            <div class="sig-name">${esc(meta.headmasterName)}</div>
            <div class="sig-nip">${esc(meta.headmasterNip)}</div>
          </div>
          <div class="sig-box">
            <div>${esc(meta.cityDate)}</div>
            <div>${esc(meta.teacherTitlePrefix)} ${esc(subjEff || resolveSubjectForClass(clsLabel, meta))}</div>
            <div class="sig-space">${window.LmsTeacherSignature ? window.LmsTeacherSignature.renderHtmlImg(meta.teacherName, 44, 'left') : ''}</div>
            <div class="sig-name">${esc(meta.teacherName)}</div>
            <div class="sig-nip">${esc(meta.teacherNip)}</div>
          </div>
        </div>
      </div>
    `;

    const metaHeader = (title, clsLabel, bentukTes, subjEff, extraInfo) => {
      const kdText = resolveKdForClass(clsLabel, { ...meta, subject: subjEff });
      return `
        <div class="doc-kop">
          <div class="doc-school">${esc(meta.schoolName)}</div>
          <div class="doc-title">${esc(title)}</div>
        </div>
        <table class="meta-tbl">
          <tr>
            <td class="mlbl">Mata Pelajaran</td><td class="mval">: ${esc(subjEff)}</td>
            <td class="mlbl">Kelas / Rombel</td><td class="mval">: ${esc(clsLabel)}</td>
          </tr>
          <tr>
            <td class="mlbl">Semester / KKTP</td><td class="mval">: ${esc(normalizeSemKey(meta.semester))} / ${Number(meta.kktp || 75)}</td>
            <td class="mlbl">${extraInfo ? 'Cakupan Asesmen' : 'Bentuk Tes'}</td><td class="mval">: ${esc(bentukTes)}</td>
          </tr>
          ${extraInfo ? `<tr><td class="mlbl">Rumus Nilai Rapor</td><td colspan="3" class="mval">: ${esc(extraInfo)}</td></tr>` : ''}
          <tr>
            <td class="mlbl" style="vertical-align:top;">KD / Materi Pokok</td>
            <td colspan="3" class="mval" style="white-space:normal;word-break:break-word;line-height:1.25;">: ${esc(kdText)}</td>
          </tr>
        </table>
      `;
    };

    const sections = [];
    datasets.forEach((ds) => {
      const subjEff = resolveSubjectForClass(ds.kelasLabel, meta);
      const pctTuntas = ds.rows.length ? Math.round((ds.tuntasCount / ds.rows.length) * 100) : 0;

      // 1. ANALISIS (Mode Menyeluruh Holistik vs Mode Butir Soal)
      const rsA = computeRowStyle(ds.rows.length, dimA, true);
      if (ds.isComprehensive && ds.compSummary) {
        const cs = ds.compSummary;
        const gainTxt = cs.avgGain !== null ? `${cs.avgGain >= 0 ? '+' : ''}${cs.avgGain} poin` : '—';
        const sumBarComp = `
          <div class="kpi-strip" style="flex-direction:column;gap:3px;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;width:100%;">
              <span>Peserta Didik: <strong>${ds.rows.length}</strong></span>
              <span>Tuntas Rapor (≥${ds.kktp}): <strong style="color:#047857;">${ds.tuntasCount} (${pctTuntas}%)</strong></span>
              <span>Belum Tuntas: <strong style="color:#be123c;">${ds.remedialCount}</strong></span>
              <span>Rata-Rata Rapor: <strong style="color:#1e3a8a;">${ds.avgScore}</strong> (Min ${cs.raporMin} / Maks ${cs.raporMax})</span>
              <span>Δ Gain Pretes→Akhir: <strong style="color:#047857;">${gainTxt}</strong></span>
            </div>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;width:100%;border-top:1px dashed #cbd5e1;padding-top:2px;">
              <span>Distribusi Predikat: <strong>A: ${cs.predCounts.A} • B: ${cs.predCounts.B} • C: ${cs.predCounts.C} • D: ${cs.predCounts.D}</strong></span>
              <span>Jalur Unggul Diferensiasi: <strong>Modul (${cs.pathCounts.modul}) • UH OMR (${cs.pathCounts.omr}) • Sebaya (${cs.pathCounts.sebaya})${cs.pathCounts.balanced ? ` • Seimbang (${cs.pathCounts.balanced})` : ''}</strong></span>
              ${cs.activeStuCnt ? `<span>Rata Jam Aktif LMS: <strong>${esc(cs.avgActiveLabel || cs.avgActiveHours + ' jam')}</strong> (${cs.anomalyCnt ? cs.anomalyCnt + ' pantau' : 'Normal'})</span>` : ''}
            </div>
          </div>
        `;
        sections.push(`
          <section class="sheet-page pg-analisis" data-kind="analisis" data-w-mm="${dimA.innerW}" data-h-mm="${dimA.innerH}" style="--pg-w:${dimA.innerW}mm;--pg-h:${dimA.innerH}mm;">
            <div class="sheet-inner">
              <div class="sheet-top">
                ${metaHeader('LAPORAN ANALISIS PENILAIAN MENYELURUH & PERKIRAAN RAPOR', ds.kelasLabel, meta.bentukTesAnalisis, subjEff, cs.formulaLabel)}
                <table class="grid" style="font-size:${Math.min(8.4, rsA.fs + 0.3)}pt;">
                  <thead>
                    <tr>
                      <th rowspan="2" style="width:20px;">No</th>
                      <th rowspan="2" style="min-width:135px;text-align:left;">Nama Peserta Didik</th>
                      <th colspan="${ds.items.length}">Indikator Penilaian Menyeluruh LMS (Skala 0–98)</th>
                      <th colspan="3" style="background:#dbeafe;color:#1e3a8a;">Capaian Akhir Rapor</th>
                    </tr>
                    <tr class="sub-head">
                      ${ds.items.map((it) => `<th style="background:#ecfdf5;color:#064e3b;">${esc(it.label)}</th>`).join('')}
                      <th style="width:34px;background:#eff6ff;color:#1e3a8a;">Rapor</th>
                      <th style="width:28px;background:#eff6ff;color:#1e3a8a;">Pred</th>
                      <th style="width:46px;background:#eff6ff;color:#1e3a8a;">Ket</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${ds.rows.map((r, i) => `
                      <tr class="${i % 2 === 1 ? 'alt' : ''}">
                        <td class="tc" style="padding:${rsA.padV}px 2px;">${i + 1}</td>
                        <td class="tl" style="padding:${rsA.padV}px 4px;white-space:nowrap;">${esc(r.nama)}</td>
                        ${r.itemScores.map((v, qi) => {
                          const it = ds.items[qi];
                          const hasD = r.itemHasData && r.itemHasData[qi];
                          const isLow = hasD && it.key !== 'pretest' && v < ds.kktp;
                          const clsCell = it.key === 'harian' ? 'fw7' : '';
                          const sty = it.key === 'harian' ? 'background:#f0fdfa;color:#0f766e;' : isLow ? 'color:#b45309;' : (!hasD ? 'color:#94a3b8;' : '');
                          return `<td class="tc ${clsCell}" style="padding:${rsA.padV}px 2px;${sty}">${hasD ? v : '—'}</td>`;
                        }).join('')}
                        <td class="tc fw7" style="padding:${rsA.padV}px 2px;background:#eff6ff;color:#1e3a8a;">${r.totalScore}</td>
                        <td class="tc fw7" style="padding:${rsA.padV}px 2px;">${r.predicate}</td>
                        <td class="tc fw7 ${r.tuntas ? 'ok' : 'rem'}" style="padding:${rsA.padV}px 2px;">${r.tuntas ? 'Tuntas' : 'Remedial'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                  <tfoot>
                    <tr class="foot-row">
                      <td colspan="2" class="tr fw7">Rata-Rata Indikator</td>
                      ${cs.indicatorStats.map((st) => `<td class="tc fw7">${st.filledCount ? st.avg : '—'}</td>`).join('')}
                      <td class="tc fw7" style="color:#1e3a8a;">${ds.avgScore}</td>
                      <td class="tc fw7">${ds.avgScore >= 90 ? 'A' : ds.avgScore >= 80 ? 'B' : ds.avgScore >= ds.kktp ? 'C' : 'D'}</td>
                      <td class="tc fw7" style="color:${ds.avgScore >= ds.kktp ? '#047857' : '#be123c'};">${ds.avgScore >= ds.kktp ? 'Tuntas' : 'Remedial'}</td>
                    </tr>
                    <tr class="foot-row" style="background:#f8fafc;">
                      <td colspan="2" class="tr fw7">Tertinggi / Terendah</td>
                      ${cs.indicatorStats.map((st) => `<td class="tc">${st.filledCount ? `${st.max}/${st.minPos}` : '—'}</td>`).join('')}
                      <td colspan="3" class="tc fw7">Rapor: ${cs.raporMax} / ${cs.raporMin}</td>
                    </tr>
                    <tr class="foot-row">
                      <td colspan="2" class="tr fw7">Ketuntasan ≥${ds.kktp} (%)</td>
                      ${cs.indicatorStats.map((st) => `<td class="tc fw7" style="color:${st.tuntasPct >= 75 ? '#047857' : '#be123c'};">${st.filledCount ? st.tuntasPct + '%' : '—'}</td>`).join('')}
                      <td colspan="3" class="tc fw7" style="color:#047857;">${ds.tuntasCount}/${ds.rows.length} (${pctTuntas}%) Tuntas</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              ${sigHtml(ds.kelasLabel, sumBarComp, subjEff)}
            </div>
          </section>
        `);
      } else {
        const itemSums = ds.items.map((_, idx) => Math.round(ds.rows.reduce((acc, r) => acc + Number(r.itemScores[idx] || 0), 0) * 10) / 10);
        const itemMaxAll = ds.items.map((it) => Math.round(Number(it.maxScore || 0) * Math.max(1, ds.rows.length) * 10) / 10);
        const itemSerap = ds.items.map((_, idx) => (itemMaxAll[idx] > 0 ? Math.round((itemSums[idx] / itemMaxAll[idx]) * 100) : 0));
        const sumBarA = `
          <div class="kpi-strip">
            <span>Peserta Didik: <strong>${ds.rows.length}</strong></span>
            <span>Tuntas (≥${ds.kktp}): <strong style="color:#047857;">${ds.tuntasCount} (${pctTuntas}%)</strong></span>
            <span>Belum Tuntas (Remedial): <strong style="color:#be123c;">${ds.remedialCount}</strong></span>
            <span>Rata-Rata Kelas: <strong>${ds.avgScore}</strong></span>
          </div>
        `;
        sections.push(`
          <section class="sheet-page pg-analisis" data-kind="analisis" data-w-mm="${dimA.innerW}" data-h-mm="${dimA.innerH}" style="--pg-w:${dimA.innerW}mm;--pg-h:${dimA.innerH}mm;">
            <div class="sheet-inner">
              <div class="sheet-top">
                ${metaHeader('ANALISIS HASIL ASESMEN PENILAIAN', ds.kelasLabel, meta.bentukTesAnalisis, subjEff)}
                <table class="grid" style="font-size:${rsA.fs}pt;">
                  <thead>
                    <tr>
                      <th style="width:18px;">No</th>
                      <th style="min-width:125px;text-align:left;">Nama Peserta Didik</th>
                      ${ds.items.map((it) => `<th>${esc(it.label)}</th>`).join('')}
                      <th style="width:28px;">Total</th>
                      <th style="width:44px;">Ket</th>
                    </tr>
                    <tr class="sub-head">
                      <th colspan="2" style="text-align:right;">Skor Maks / Bobot →</th>
                      ${ds.items.map((it) => `<th>${it.maxScore}</th>`).join('')}
                      <th>100</th>
                      <th>KKTP ${ds.kktp}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${ds.rows.map((r, i) => `
                      <tr class="${i % 2 === 1 ? 'alt' : ''}">
                        <td class="tc" style="padding:${rsA.padV}px 2px;">${i + 1}</td>
                        <td class="tl" style="padding:${rsA.padV}px 4px;white-space:nowrap;">${esc(r.nama)}</td>
                        ${r.itemScores.map((v) => `<td class="tc" style="padding:${rsA.padV}px 1px;">${v}</td>`).join('')}
                        <td class="tc fw7" style="padding:${rsA.padV}px 2px;">${r.totalScore}</td>
                        <td class="tc fw7 ${r.tuntas ? 'ok' : 'rem'}" style="padding:${rsA.padV}px 2px;">${r.tuntas ? 'Tuntas' : 'Remedial'}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                  <tfoot>
                    <tr class="foot-row"><td colspan="2" class="tr fw7">Jumlah Skor Per Butir</td>${itemSums.map((v) => `<td class="tc">${v}</td>`).join('')}<td colspan="2" class="tc fw7">Rata: ${ds.avgScore}</td></tr>
                    <tr class="foot-row"><td colspan="2" class="tr fw7">Daya Serap Butir (%)</td>${itemSerap.map((p) => `<td class="tc fw7" style="color:${p >= 75 ? '#047857' : '#be123c'};">${p}%</td>`).join('')}<td colspan="2" class="tc fw7">${pctTuntas}% Tuntas</td></tr>
                  </tfoot>
                </table>
              </div>
              ${sigHtml(ds.kelasLabel, sumBarA, subjEff)}
            </div>
          </section>
        `);
      }

      // 2. REMEDIAL
      const rsR = computeRowStyle(Math.max(ds.remedialRows.length, 10), dimR, false);
      const sumBarR = `<div class="kpi-strip"><span>Total Peserta Remedial: <strong>${ds.remedialRows.length} siswa</strong></span><span>KKTP: <strong>${ds.kktp}</strong></span><span>Kelas: <strong>${esc(ds.kelasLabel)}</strong></span></div>`;
      sections.push(`
        <section class="sheet-page pg-remedial" data-kind="remedial" data-w-mm="${dimR.innerW}" data-h-mm="${dimR.innerH}" style="--pg-w:${dimR.innerW}mm;--pg-h:${dimR.innerH}mm;">
          <div class="sheet-inner">
            <div class="sheet-top">
              ${metaHeader('PROGRAM & HASIL PELAKSANAAN REMEDIAL', ds.kelasLabel, meta.bentukTesRemedial, subjEff)}
              <table class="grid" style="font-size:${rsR.fs}pt;">
                <thead>
                  <tr>
                    <th style="width:28px;">No</th>
                    <th style="width:28%;text-align:left;">Nama Peserta Didik</th>
                    <th style="width:10%;">Nilai Awal</th>
                    <th style="text-align:left;">Bentuk / Kegiatan Remedial</th>
                    <th style="width:10%;">Nilai Akhir</th>
                  </tr>
                </thead>
                <tbody>
                  ${ds.remedialRows.length ? ds.remedialRows.map((r, i) => `
                    <tr class="${i % 2 === 1 ? 'alt' : ''}">
                      <td class="tc" style="padding:${rsR.padV}px 4px;">${i + 1}</td>
                      <td class="tl fw7" style="padding:${rsR.padV}px 6px;">${esc(r.nama)}</td>
                      <td class="tc" style="padding:${rsR.padV}px 4px;">${r.totalScore}</td>
                      <td class="tl" style="padding:${rsR.padV}px 6px;">${esc(r.remedialAct)}</td>
                      <td class="tc fw7 ok" style="padding:${rsR.padV}px 4px;">${r.remedialScore === '' ? '' : r.remedialScore}</td>
                    </tr>
                  `).join('') : '<tr><td colspan="5" class="tc" style="padding:14px;">Tidak ada siswa remedial (100% tuntas memenuhi KKTP).</td></tr>'}
                </tbody>
              </table>
            </div>
            ${sigHtml(ds.kelasLabel, sumBarR, subjEff)}
          </div>
        </section>
      `);

      // 3. PENGAYAAN
      const rsP = computeRowStyle(Math.max(ds.pengayaanRows.length, 10), dimP, false);
      const sumBarP = `<div class="kpi-strip"><span>Total Peserta Pengayaan: <strong>${ds.pengayaanRows.length} siswa</strong></span><span>KKTP: <strong>${ds.kktp}</strong></span><span>Kelas: <strong>${esc(ds.kelasLabel)}</strong></span></div>`;
      sections.push(`
        <section class="sheet-page pg-pengayaan" data-kind="pengayaan" data-w-mm="${dimP.innerW}" data-h-mm="${dimP.innerH}" style="--pg-w:${dimP.innerW}mm;--pg-h:${dimP.innerH}mm;">
          <div class="sheet-inner">
            <div class="sheet-top">
              ${metaHeader('PROGRAM & HASIL PELAKSANAAN PENGAYAAN', ds.kelasLabel, meta.bentukTesPengayaan, subjEff)}
              <table class="grid" style="font-size:${rsP.fs}pt;">
                <thead>
                  <tr>
                    <th style="width:28px;">No</th>
                    <th style="width:28%;text-align:left;">Nama Peserta Didik</th>
                    <th style="width:10%;">Nilai Awal</th>
                    <th style="text-align:left;">Bentuk / Kegiatan Pengayaan</th>
                    <th style="width:10%;">Nilai Akhir</th>
                  </tr>
                </thead>
                <tbody>
                  ${ds.pengayaanRows.length ? ds.pengayaanRows.map((r, i) => `
                    <tr class="${i % 2 === 1 ? 'alt' : ''}">
                      <td class="tc" style="padding:${rsP.padV}px 4px;">${i + 1}</td>
                      <td class="tl fw7" style="padding:${rsP.padV}px 6px;">${esc(r.nama)}</td>
                      <td class="tc" style="padding:${rsP.padV}px 4px;">${r.totalScore}</td>
                      <td class="tl" style="padding:${rsP.padV}px 6px;">${esc(r.pengayaanAct)}</td>
                      <td class="tc fw7 ok" style="padding:${rsP.padV}px 4px;">${r.pengayaanScore === '' ? '' : r.pengayaanScore}</td>
                    </tr>
                  `).join('') : '<tr><td colspan="5" class="tc" style="padding:14px;">Belum ada siswa pengayaan.</td></tr>'}
                </tbody>
              </table>
            </div>
            ${sigHtml(ds.kelasLabel, sumBarP, subjEff)}
          </div>
        </section>
      `);
    });

    const buildPrintHtml = (embedded) => `<!doctype html><html><head><meta charset="utf-8"/><title>Laporan Analisis, Remedial &amp; Pengayaan — ${esc(meta.schoolName)}</title>
      <style id="dynPageStyle">
        @page { size: ${dimA.css}; margin: 6mm; }
        @page pgA { size: ${dimA.css}; margin: 6mm; }
        @page pgR { size: ${dimR.css}; margin: 6mm; }
        @page pgP { size: ${dimP.css}; margin: 6mm; }
      </style>
      <style>
        *{box-sizing:border-box;}
        body{font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;margin:0;background:#e2e8f0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
        .toolbar{position:sticky;top:0;z-index:10;background:#0f172a;color:#fff;padding:10px 16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12px;}
        .toolbar .grp{display:flex;flex-wrap:wrap;gap:6px;align-items:center;}
        .tbtn{padding:6px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;font-weight:700;cursor:pointer;font-size:11.5px;}
        .tbtn.active{background:#10b981;color:#052e16;border-color:#10b981;}
        .tbtn-print{background:#059669;border-color:#059669;padding:7px 16px;}
        .tbtn-close{background:#be123c;border-color:#be123c;padding:7px 12px;}
        .fit-pill{font-size:11px;padding:4px 9px;border-radius:999px;background:rgba(16,185,129,.2);color:#6ee7b7;border:1px solid rgba(16,185,129,.4);font-weight:700;}
        .sheet-page{background:#fff;margin:12px auto;padding:6mm;box-shadow:0 4px 18px rgba(15,23,42,.15);overflow:hidden;page-break-after:always;break-after:page;page-break-inside:avoid;break-inside:avoid;}
        .sheet-page.is-last-visible{page-break-after:auto !important;break-after:auto !important;}
        .sheet-inner{display:flex;flex-direction:column;justify-content:space-between;width:100%;}
        .pg-analisis{page:pgA;width:${dimA.pw}mm;height:${dimA.ph}mm;}
        .pg-remedial{page:pgR;width:${dimR.pw}mm;height:${dimR.ph}mm;}
        .pg-pengayaan{page:pgP;width:${dimP.pw}mm;height:${dimP.ph}mm;}
        .doc-kop{text-align:center;border-bottom:2px double #0f172a;padding-bottom:3px;margin-bottom:4px;}
        .doc-school{font-size:10pt;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:#065f46;}
        .doc-title{font-size:11.5pt;font-weight:800;letter-spacing:.3px;text-transform:uppercase;}
        .meta-tbl{width:100%;border-collapse:collapse;font-size:8.4pt;margin-bottom:4px;background:#f8fafc;border:1px solid #cbd5e1;}
        .meta-tbl td{padding:2px 5px;border-bottom:1px solid #e2e8f0;}
        .meta-tbl .mlbl{width:112px;font-weight:700;color:#334155;white-space:nowrap;}
        .meta-tbl .mval{color:#0f172a;}
        table.grid{width:100%;border-collapse:collapse;table-layout:auto;}
        table.grid th,table.grid td{border:1px solid #475569;line-height:1.15;}
        table.grid th{background:#d1fae5;color:#064e3b;font-weight:700;padding:2.5px 2px;text-align:center;}
        table.grid tr.sub-head th{background:#f1f5f9;color:#334155;font-size:.9em;padding:1.5px 2px;}
        table.grid tr.alt td{background:#f8fafc;}
        table.grid tr.foot-row td{background:#ecfdf5;padding:2px 2px;}
        .tc{text-align:center;} .tl{text-align:left;} .tr{text-align:right;} .fw7{font-weight:700;}
        .ok{color:#047857;background:#ecfdf5 !important;} .rem{color:#be123c;background:#fff1f2 !important;}
        .sheet-footer{margin-top:5px;page-break-inside:avoid;break-inside:avoid;}
        .kpi-strip{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;padding:3px 8px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:4px;font-size:8.2pt;margin-bottom:6px;}
        .sig-row{display:flex;justify-content:space-between;align-items:flex-start;padding:0 16px;font-size:8.6pt;line-height:1.25;}
        .sig-box{min-width:210px;}
        .sig-space{height:30px;}
        .sig-name{font-weight:700;text-decoration:underline;white-space:nowrap;}
        .sig-nip{white-space:nowrap;font-size:8.2pt;color:#334155;}
        @media print{
          html,body{background:#fff;margin:0;padding:0;}
          .no-print{display:none !important;}
          .sheet-page{margin:0 !important;padding:0 !important;width:var(--pg-w) !important;height:var(--pg-h) !important;max-height:var(--pg-h) !important;overflow:hidden !important;box-shadow:none !important;}
        }
      </style></head><body>
      <div class="toolbar no-print">
        <div class="grp">
          <strong>Filter Cetak PDF:</strong>
          <button class="tbtn active" onclick="setMode('all',this)">📄 Semua (${datasets.length * 3} Hal)</button>
          <button class="tbtn" onclick="setMode('analisis',this)">📊 Analisis (${esc(meta.paperAnalisis || 'A4')} ${esc(meta.orientAnalisis || 'landscape')})</button>
          <button class="tbtn" onclick="setMode('remedial',this)">🔧 Remedial (${esc(meta.paperRemedial || 'A4')} ${esc(meta.orientRemedial || 'portrait')})</button>
          <button class="tbtn" onclick="setMode('pengayaan',this)">🌟 Pengayaan (${esc(meta.paperPengayaan || 'A4')} ${esc(meta.orientPengayaan || 'portrait')})</button>
          <span class="fit-pill" id="fitBadge">✓ Auto-Fit 1 Halaman/Lembar</span>
        </div>
        <div class="grp">
          <button class="tbtn tbtn-print" onclick="fitAllPages();setTimeout(function(){window.print();},60)">🖨️ Cetak / Simpan PDF</button>
          ${embedded ? '<button class="tbtn tbtn-close" onclick="window.parent.postMessage(\'ar_close_print_preview\', \'*\')">✕ Tutup</button>' : ''}
        </div>
      </div>
      ${sections.join('')}
      <script>
        var SIZE_MAP = { analisis: '${dimA.css}', remedial: '${dimR.css}', pengayaan: '${dimP.css}' };
        var MM_TO_PX = 96 / 25.4;

        function fitAllPages() {
          var pages = Array.prototype.slice.call(document.querySelectorAll('.sheet-page'));
          var visible = [];
          pages.forEach(function(sec) {
            sec.classList.remove('is-last-visible');
            if (sec.style.display === 'none') return;
            visible.push(sec);
            var inner = sec.querySelector('.sheet-inner');
            if (!inner) return;
            var maxWmm = parseFloat(sec.getAttribute('data-w-mm')) || 284;
            var maxHmm = parseFloat(sec.getAttribute('data-h-mm')) || 195;
            var maxWpx = maxWmm * MM_TO_PX;
            var maxHpx = maxHmm * MM_TO_PX;

            // Reset untuk pengukuran natural
            inner.style.zoom = '';
            inner.style.transform = '';
            inner.style.transformOrigin = '';
            inner.style.width = maxWmm + 'mm';
            inner.style.minHeight = maxHmm + 'mm';

            var h1 = inner.scrollHeight;
            var w1 = inner.scrollWidth;
            var scale = 1;

            if (h1 > maxHpx || w1 > maxWpx) {
              scale = Math.min(maxHpx / h1, maxWpx / w1);
              // Jika hanya meluber vertikal, lebarkan container sebesar 1/scale agar setelah di-zoom lebar tetap penuh 100% kertas
              if (w1 <= maxWpx + 2 && scale < 1) {
                inner.style.width = (maxWmm / scale).toFixed(2) + 'mm';
                inner.style.minHeight = (maxHmm / scale).toFixed(2) + 'mm';
                var h2 = inner.scrollHeight;
                var w2 = inner.scrollWidth;
                scale = Math.min(1, maxHpx / h2, maxWpx / w2);
                inner.style.width = (maxWmm / scale).toFixed(2) + 'mm';
                inner.style.minHeight = (maxHmm / scale).toFixed(2) + 'mm';
              }
              // Buffer aman 1.2% untuk perbedaan metrik font layar vs mesin cetak PDF
              scale = Math.min(1, scale * 0.988);
              if ('zoom' in inner.style) {
                inner.style.zoom = scale.toFixed(4);
              } else {
                inner.style.transformOrigin = 'top left';
                inner.style.transform = 'scale(' + scale.toFixed(4) + ')';
              }
            }
          });
          if (visible.length) {
            visible[visible.length - 1].classList.add('is-last-visible');
          }
        }

        function setMode(m, btn) {
          document.querySelectorAll('.toolbar .tbtn').forEach(function(b){ if (!b.classList.contains('tbtn-print') && !b.classList.contains('tbtn-close')) b.classList.remove('active'); });
          if (btn) btn.classList.add('active');
          document.querySelectorAll('.sheet-page').forEach(function(el){
            el.style.display = (m === 'all' || el.getAttribute('data-kind') === m) ? 'block' : 'none';
          });
          var sz = SIZE_MAP[m] || SIZE_MAP.analisis;
          document.getElementById('dynPageStyle').textContent = '@page{size:' + sz + ';margin:6mm;} @page pgA{size:${dimA.css};margin:6mm;} @page pgR{size:${dimR.css};margin:6mm;} @page pgP{size:${dimP.css};margin:6mm;}';
          fitAllPages();
        }

        window.addEventListener('DOMContentLoaded', fitAllPages);
        window.addEventListener('load', fitAllPages);
        window.addEventListener('beforeprint', fitAllPages);
        setTimeout(fitAllPages, 80);
      <\/script>
    </body></html>`;

    const w = window.open('', '_blank');
    if (w) {
      w.document.write(buildPrintHtml(false));
      w.document.close();
    window.ReportArchive?.attachPrint(w, 'analisis');
      return;
    }

    // Fallback tanpa pop-up (bekerja di mobile browser, pop-up blocker ketat, maupun webview)
    const oldOv = document.getElementById('arPrintPreviewOverlay');
    if (oldOv) oldOv.remove();
    const ov = document.createElement('div');
    ov.id = 'arPrintPreviewOverlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.88);display:flex;flex-direction:column;';
    const ifr = document.createElement('iframe');
    ifr.id = 'arPrintPreviewFrame';
    ifr.title = 'Pratinjau Cetak PDF Laporan Analisis';
    ifr.style.cssText = 'width:100%;height:100%;border:0;background:#e2e8f0;';
    ifr.srcdoc = buildPrintHtml(true);
    ov.appendChild(ifr);
    document.body.appendChild(ov);

    if (!window._arPrintMsgBound) {
      window._arPrintMsgBound = true;
      window.addEventListener('message', (ev) => {
        if (ev && ev.data === 'ar_close_print_preview') {
          const el = document.getElementById('arPrintPreviewOverlay');
          if (el) el.remove();
        }
      });
    }
  }

  window.AnalisisReport = {
    captureReport() {
      if (!arState.loaded) throw new Error('Tunggu data analisis selesai dimuat.');
      const {loaded, omrExams, omrScans, omrClasses, remedialSubs, raporConfig, uasScores, peerAvgs, ...settings} = arState;
      return structuredClone(settings);
    },
    async restoreReport(settings) {
      await ensureOmrDataLoaded(false);
      if (!arState.loaded) throw new Error('Sumber analisis belum dapat dimuat.');
      Object.assign(arState, structuredClone(settings));
    },
    renderTab,
    bindEvents,
    refresh() { arState.loaded = false; }
  };
})();
