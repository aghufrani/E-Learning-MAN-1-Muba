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
      kdMateri: 'Asmaul Husna; Tawasuth, Tasamuh, Ukhuwah; Ghadhab, Qaswah, Nifaq; Adab Bergaul; Kisah keteladanan 4 Imam Madzhab',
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
      includeUnscannedRoster: true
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
  function loadManualScores() {
    try {
      const raw = localStorage.getItem(MANUAL_SCORES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) { return {}; }
  }
  function saveManualScores(map) {
    try { localStorage.setItem(MANUAL_SCORES_KEY, JSON.stringify(map || {})); } catch (e) {}
  }

  const arState = {
    loaded: false,
    omrExams: [],
    omrScans: [],
    omrClasses: null,
    remedialSubs: [],
    sourceType: 'omr', // 'omr' | 'lms_course' | 'manual'
    manualQuestionCount: 30,
    manualScores: loadManualScores(), // key `${kelas}|${stuIdOrName}` -> number (0..100)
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
    if (remRes && remRes.ok && Array.isArray(remRes.submissions)) {
      arState.remedialSubs = remRes.submissions;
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

  /* ===================== PENYUSUN DATA ANALISIS PER KELAS / GABUNGAN ===================== */
  function buildDatasetForClasses(host, classesList, combinedLabel) {
    const meta = arState.meta;
    const kktp = Number(meta.kktp || 75);
    const targetClasses = (classesList || []).map((k) => norm(k).toUpperCase()).filter(Boolean);

    // 1. Tentukan daftar butir soal / kolom penilaian (1..Q) beserta bobot maksimal skalanya (total = 100)
    let items = [];
    const activeOmrExam = arState.sourceType === 'omr'
      ? (arState.omrExams.find((x) => x.id === arState.selectedExamId) || arState.omrExams[0] || null)
      : null;

    if (arState.sourceType === 'omr' && activeOmrExam && (activeOmrExam.questions || []).length) {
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
          label: `${idx + 1}`,
          rawMax: 100,
          maxScore: idx === cMods.length - 1 ? Math.round((100 - eachMax * (cMods.length - 1)) * 100) / 100 : eachMax
        }));
      }
    } else if (arState.sourceType === 'manual') {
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
      let hasAttempt = false;

      if (arState.sourceType === 'omr') {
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
      } else if (arState.sourceType === 'manual') {
        const stuNameTmp = (stu && stu.nama) || `Siswa #${rollIdxInClass}`;
        const stuIdTmp = (stu && stu.id) || '';
        const mKey = `${kelasName}|${stuIdTmp || stuNameTmp}`;
        const rawManual = arState.manualScores[mKey];
        if (rawManual !== undefined && rawManual !== '' && rawManual !== null && !isNaN(Number(rawManual))) {
          hasAttempt = true;
          const dist = distributeManualScoreToItems(Number(rawManual), items, mKey);
          for (let i = 0; i < items.length; i++) itemScores[i] = dist[i];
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
      const totalScore = clamp((scan && scan.totalScore !== undefined && arState.sourceType === 'omr' && Math.abs(rawTotal - Number(scan.totalScore)) <= 2)
        ? Math.round(Number(scan.totalScore))
        : Math.round(rawTotal), 0, 98);

      const stuName = (stu && stu.nama) || (scan && scan.studentName) || `Siswa #${rollIdxInClass}`;
      const stuIdVal = (stu && stu.id) || (scan && scan.siswaId) || '';
      const stuKey = `${kelasName}|${stuIdVal || stuName}`;
      const ov = arState.customStudentOverrides[stuKey] || {};
      const isTuntas = totalScore >= kktp;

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

      let remScoreDefault = '';
      let remActDefault = meta.kegiatanRemedial;
      let pengScoreDefault = '';
      let pengActDefault = meta.kegiatanPengayaan;

      if (arState.dataMode === 'real') {
        if (matchedRemSub) {
          const stLbl = matchedRemSub.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Dinilai AI';
          const shortTask = norm(matchedRemSub.submissionText) ? ` — ${norm(matchedRemSub.submissionText).slice(0, 60)}` : '';
          remScoreDefault = matchedRemSub.cappedScore ?? matchedRemSub.finalExamScore ?? '';
          remActDefault = `${matchedRemSub.optionLabel || meta.kegiatanRemedial}${shortTask} (${stLbl})`;
        } else {
          remScoreDefault = '';
          remActDefault = 'Belum Mengajukan Remedial Online';
        }
        if (matchedPengSub) {
          const stLbl = matchedPengSub.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Dinilai AI';
          const shortTask = norm(matchedPengSub.submissionText) ? ` — ${norm(matchedPengSub.submissionText).slice(0, 60)}` : '';
          pengScoreDefault = matchedPengSub.cappedScore ?? matchedPengSub.finalExamScore ?? totalScore;
          pengActDefault = `${matchedPengSub.optionLabel || meta.kegiatanPengayaan}${shortTask} (${stLbl})`;
        } else {
          pengScoreDefault = isTuntas ? totalScore : '';
          pengActDefault = 'Belum Mengajukan Pengayaan Online';
        }
      } else {
        // Mode Data Laporan Administrasi: tetap mencatat data asli siswa yang benar-benar mengerjakan remedial/pengayaan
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
          remActDefault = `${matchedRemSub.optionLabel || meta.kegiatanRemedial}${shortTask} (${stLbl})`;
        } else {
          remScoreDefault = adminRemBase;
          remActDefault = meta.kegiatanRemedial;
        }

        if (matchedPengSub) {
          const stLbl = matchedPengSub.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Dinilai AI';
          const shortTask = norm(matchedPengSub.submissionText) ? ` — ${norm(matchedPengSub.submissionText).slice(0, 60)}` : '';
          const realSc = Number(matchedPengSub.cappedScore ?? matchedPengSub.finalExamScore ?? totalScore);
          const fairFloor = adminPengBase !== '' ? Math.min(98, Number(adminPengBase) + 3) : Math.min(98, totalScore + 3);
          pengScoreDefault = Math.max(realSc, fairFloor, totalScore);
          pengActDefault = `${matchedPengSub.optionLabel || meta.kegiatanPengayaan}${shortTask} (${stLbl})`;
        } else {
          pengScoreDefault = adminPengBase;
          pengActDefault = meta.kegiatanPengayaan;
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
        totalScore,
        dayaSerapPct: Math.round(totalScore),
        tuntas: isTuntas,
        keterangan: isTuntas ? 'Tuntas' : 'Remedial',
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

        if (matchedScan || meta.includeUnscannedRoster || arState.sourceType === 'lms_course' || arState.sourceType === 'manual') {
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

    return {
      kelasLabel: combinedLabel || (targetClasses.length === 1 ? targetClasses[0] : targetClasses.join(', ')),
      targetClasses,
      kktp,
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

    const thinBorder = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } }
    };

    // Jika mode multi-sheet per kelas (>1 dataset), tambahkan sheet Rekap_Keseluruhan di paling depan
    if (datasetsWithPrefix.length > 1) {
      const wsSum = wb.addWorksheet('Rekap_Keseluruhan');
      wsSum.mergeCells('A1:G1');
      wsSum.getCell('A1').value = `REKAPITULASI ANALISIS ASESMEN — ${arState.meta.subject.toUpperCase()} (${arState.meta.schoolName})`;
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
    }

    datasetsWithPrefix.forEach(({ prefix, dataset }) => {
      const meta = arState.meta;
      const kktp = dataset.kktp;
      const Q = dataset.items.length;
      const slotCount = Math.max(Number(meta.minTableRows || 36), dataset.rows.length);
      const lastQColIdx = 3 + Q;
      const totColIdx = 4 + Q;
      const dsColIdx = 5 + Q;
      const ketColIdx = 6 + Q;
      const lastQCol = colLetter(lastQColIdx);
      const totCol = colLetter(totColIdx);
      const dsCol = colLetter(dsColIdx);
      const ketCol = colLetter(ketColIdx);

      const sAnalisisName = sanitizeSheetName(prefix ? `${prefix}_Analisis` : 'Analisis');
      const sRemedialName = sanitizeSheetName(prefix ? `${prefix}_Remedial` : 'Remedial');
      const sPengayaanName = sanitizeSheetName(prefix ? `${prefix}_Pengayaan` : 'Pengayaan');

      /* ---------- 1. SHEET ANALISIS ---------- */
      const wsA = wb.addWorksheet(sAnalisisName);
      wsA.mergeCells(`A1:${ketCol}1`);
      wsA.getCell('A1').value = 'ANALISIS ASESMEN';
      wsA.getCell('A1').font = { bold: true, size: 13 };
      wsA.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
      wsA.getRow(1).height = 24;

      const metaRowsA = [
        ['NAMA SEKOLAH', `: ${meta.schoolName}`],
        ['MATA PELAJARAN', `: ${meta.subject}`],
        ['KELAS ', `: ${dataset.kelasLabel}`],
        ['SEMESTER', `: ${meta.semester}`],
        ['BENTUK TES', `: ${meta.bentukTesAnalisis}`],
        ['KKTP', `: ${kktp}`],
        ['KD/Materi Pokok', `: ${meta.kdMateri}`]
      ];
      metaRowsA.forEach(([lbl, val], i) => {
        const rn = 2 + i;
        wsA.getCell(rn, 2).value = lbl;
        wsA.getCell(rn, 2).font = { bold: true, size: 10 };
        wsA.getCell(rn, 3).value = val;
        wsA.getCell(rn, 3).font = { size: 10 };
      });

      // Baris 9 & 10: Header Tabel Analisis
      wsA.mergeCells('A9:B9');
      wsA.getCell('A9').value = 'Jenis Soal';
      wsA.mergeCells(`D9:${lastQCol}9`);
      wsA.getCell('D9').value = 'Soal Nomor';
      wsA.mergeCells(`${totCol}9:${ketCol}9`);
      wsA.getCell(`${totCol}9`).value = 'Hasil Analisis';

      wsA.getCell('A10').value = 'No';
      wsA.getCell('B10').value = 'Nama Peserta Didik';
      wsA.getCell('C10').value = 'Set';
      dataset.items.forEach((it, idx) => {
        wsA.getCell(10, 4 + idx).value = it.no;
      });
      wsA.getCell(10, totColIdx).value = 'Total Nilai';
      wsA.getCell(10, dsColIdx).value = 'Daya Serap';
      wsA.getCell(10, ketColIdx).value = 'Keterangan';

      [9, 10].forEach((rn) => {
        wsA.getRow(rn).height = 20;
        for (let c = 1; c <= ketColIdx; c++) {
          const cell = wsA.getCell(rn, c);
          cell.font = { bold: true, size: 10 };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
          cell.border = thinBorder;
          cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        }
      });

      // Baris Siswa (11 .. 10 + slotCount)
      const startRow = 11;
      const endRow = 10 + slotCount;
      const sumRangeEnd = endRow + 1; // baris 47 jika 36 slot (sesuai persis formula contoh =SUM(D11:D47))

      for (let i = 0; i < slotCount; i++) {
        const rn = startRow + i;
        const stu = dataset.rows[i] || null;
        wsA.getCell(rn, 1).value = i + 1;
        wsA.getCell(rn, 1).alignment = { horizontal: 'center' };
        if (stu) {
          wsA.getCell(rn, 2).value = stu.nama;
          wsA.getCell(rn, 3).value = stu.setLabel || '';
          wsA.getCell(rn, 3).alignment = { horizontal: 'center' };
          dataset.items.forEach((_, qIdx) => {
            const val = Number(stu.itemScores[qIdx] || 0);
            const c = wsA.getCell(rn, 4 + qIdx);
            c.value = val;
            c.alignment = { horizontal: 'center' };
          });
          const cTot = wsA.getCell(rn, totColIdx);
          cTot.value = { formula: `ROUND(SUM(D${rn}:${lastQCol}${rn}),0)`, result: stu.totalScore };
          cTot.numFmt = '0';
          cTot.font = { bold: true };
          cTot.alignment = { horizontal: 'center' };

          const cDs = wsA.getCell(rn, dsColIdx);
          cDs.value = { formula: `${totCol}${rn}/100`, result: stu.totalScore / 100 };
          cDs.numFmt = '0%';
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

      // Baris Statistik Bawah (f1..f5 -> 48..52 bila 36 slot)
      const f1 = endRow + 2;
      const f2 = f1 + 1;
      const f3 = f1 + 2;
      const f4 = f1 + 3;
      const f5 = f1 + 4;
      const filledEndRow = Math.max(startRow, startRow + dataset.rows.length - 1);
      const stuCnt = Math.max(1, dataset.rows.length);

      const footerLabels = [
        [f1, 'Jumlah Skor'],
        [f2, 'Jumlah Skor Maksimal'],
        [f3, 'Presentase Daya Serap'],
        [f4, 'Jumlah Siswa Tuntas'],
        [f5, 'Presentase siswa tuntas']
      ];
      footerLabels.forEach(([rn, lbl]) => {
        wsA.mergeCells(`A${rn}:C${rn}`);
        wsA.getCell(rn, 1).value = lbl;
        wsA.getCell(rn, 1).font = { bold: true, size: 10 };
        for (let c = 1; c <= ketColIdx; c++) {
          wsA.getCell(rn, c).border = thinBorder;
          wsA.getCell(rn, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });

      dataset.items.forEach((it, qIdx) => {
        const colIdx = 4 + qIdx;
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

      // Rata-rata Total Nilai di baris Jumlah Skor (AH48, AI48, AJ48)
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

      // Ringkasan Bawah & Tanda Tangan (baris 54..60)
      const s1 = f5 + 2;
      const s2 = s1 + 1;
      const sName = s1 + 5;
      const sNip = s1 + 6;
      wsA.getCell(s1, 2).value = 'HASIL ANALISIS DARI DATA YANG DIDAPAT:';
      wsA.getCell(s1, 2).font = { bold: true };

      wsA.mergeCells(`C${s1}:F${s1}`);
      wsA.getCell(s1, 3).value = 'TUNTAS INDIVIDU';
      wsA.getCell(s1, 3).font = { bold: true };
      wsA.getCell(s1, 3).alignment = { horizontal: 'center' };
      wsA.getCell(s1, 3).border = thinBorder;

      wsA.mergeCells(`G${s1}:J${s1}`);
      wsA.getCell(s1, 7).value = 'PERSENTASE SISWA TUNTAS';
      wsA.getCell(s1, 7).font = { bold: true };
      wsA.getCell(s1, 7).alignment = { horizontal: 'center' };
      wsA.getCell(s1, 7).border = thinBorder;

      wsA.mergeCells(`C${s2}:F${s2}`);
      wsA.getCell(s2, 3).value = { formula: `COUNTIF($${totCol}$${startRow}:$${totCol}$${sumRangeEnd}, ">${kktp - 1}")`, result: dataset.tuntasCount };
      wsA.getCell(s2, 3).numFmt = '0';
      wsA.getCell(s2, 3).font = { bold: true, size: 12 };
      wsA.getCell(s2, 3).alignment = { horizontal: 'center' };
      wsA.getCell(s2, 3).border = thinBorder;

      wsA.mergeCells(`G${s2}:J${s2}`);
      wsA.getCell(s2, 7).value = { formula: `IF(COUNTA($B$${startRow}:$B$${sumRangeEnd})>0,C${s2}/COUNTA($B$${startRow}:$B$${sumRangeEnd}),0)`, result: dataset.rows.length ? dataset.tuntasCount / dataset.rows.length : 0 };
      wsA.getCell(s2, 7).numFmt = '0%';
      wsA.getCell(s2, 7).font = { bold: true, size: 12 };
      wsA.getCell(s2, 7).alignment = { horizontal: 'center' };
      wsA.getCell(s2, 7).border = thinBorder;

      // Penandatangan Kiri (Kepala Madrasah di Kolom K = 11) & Kanan (Guru Mapel)
      const rightSigCol = Math.max(13, lastQColIdx);
      wsA.getCell(s1, 11).value = 'Mengetahui,';
      wsA.getCell(s2, 11).value = meta.headmasterTitle;
      wsA.getCell(sName, 11).value = meta.headmasterName;
      wsA.getCell(sName, 11).font = { bold: true, underline: true };
      wsA.getCell(sNip, 11).value = meta.headmasterNip;

      wsA.getCell(s1, rightSigCol).value = meta.cityDate;
      wsA.getCell(s2, rightSigCol).value = `${meta.teacherTitlePrefix} ${meta.subject}`.trim();
      wsA.getCell(sName, rightSigCol).value = meta.teacherName;
      wsA.getCell(sName, rightSigCol).font = { bold: true, underline: true };
      wsA.getCell(sNip, rightSigCol).value = meta.teacherNip;

      // Lebar kolom Sheet Analisis
      const colsA = [{ width: 5 }, { width: 32 }, { width: 8 }];
      for (let i = 0; i < Q; i++) colsA.push({ width: 5.2 });
      colsA.push({ width: 11 }, { width: 11 }, { width: 13 });
      wsA.columns = colsA;

      /* ---------- 2 & 3. HELPER SHEET REMEDIAL & PENGAYAAN ---------- */
      const buildFollowUpSheet = (sheetName, titleText, bentukTesVal, colHeaderAct, subRows, scoreMode) => {
        const ws = wb.addWorksheet(sheetName);
        ws.mergeCells('A1:M1');
        ws.getCell('A1').value = titleText;
        ws.getCell('A1').font = { bold: true, size: 13 };
        ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
        ws.getRow(1).height = 24;

        const mList = [
          ['NAMA SEKOLAH', `: ${meta.schoolName}`],
          ['MATA PELAJARAN', `: ${meta.subject}`],
          ['KELAS ', `: ${dataset.kelasLabel}`],
          ['SEMESTER', `: ${meta.semester}`],
          ['BENTUK TES', `: ${bentukTesVal}`],
          ['KKTP', `: ${kktp}`],
          ['KD/Materi Pokok', `: ${meta.kdMateri}`]
        ];
        mList.forEach(([lbl, val], i) => {
          const rn = 2 + i;
          ws.getCell(rn, 2).value = lbl;
          ws.getCell(rn, 2).font = { bold: true, size: 10 };
          if (rn === 8) ws.mergeCells('C8:M8');
          ws.getCell(rn, 3).value = val;
          ws.getCell(rn, 3).font = { size: 10 };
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

        const totalSlotsFU = Math.max(Number(meta.minTableRows || 36), subRows.length);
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
        ws.getCell(sigTop, 2).value = 'Mengetahui,';
        ws.getCell(sigTop + 1, 2).value = meta.headmasterTitle;
        ws.getCell(sigTop + 5, 2).value = meta.headmasterName;
        ws.getCell(sigTop + 5, 2).font = { bold: true, underline: true };
        ws.getCell(sigTop + 6, 2).value = meta.headmasterNip;

        ws.getCell(sigTop, 9).value = meta.cityDate;
        ws.getCell(sigTop + 1, 9).value = `${meta.teacherTitlePrefix} ${meta.subject}`.trim();
        ws.getCell(sigTop + 5, 9).value = meta.teacherName;
        ws.getCell(sigTop + 5, 9).font = { bold: true, underline: true };
        ws.getCell(sigTop + 6, 9).value = meta.teacherNip;

        ws.columns = [
          { width: 6 }, { width: 34 },
          { width: 5.5 }, { width: 5.5 }, { width: 5.5 }, { width: 5.5 }, { width: 5.5 },
          { width: 5.5 }, { width: 5.5 }, { width: 5.5 }, { width: 5.5 }, { width: 5.5 },
          { width: 10 }
        ];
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
      const slotCount = Math.max(Number(meta.minTableRows || 36), dataset.rows.length);
      const aoa = [];
      aoa.push(['ANALISIS ASESMEN']);
      aoa.push(['', 'NAMA SEKOLAH', `: ${meta.schoolName}`]);
      aoa.push(['', 'MATA PELAJARAN', `: ${meta.subject}`]);
      aoa.push(['', 'KELAS ', `: ${dataset.kelasLabel}`]);
      aoa.push(['', 'SEMESTER', `: ${meta.semester}`]);
      aoa.push(['', 'BENTUK TES', `: ${meta.bentukTesAnalisis}`]);
      aoa.push(['', 'KKTP', `: ${kktp}`]);
      aoa.push(['', 'KD/Materi Pokok', `: ${meta.kdMateri}`]);

      const r9 = ['Jenis Soal', '', '', 'Soal Nomor'];
      for (let i = 1; i < Q; i++) r9.push('');
      r9.push('Hasil Analisis', '', '');
      aoa.push(r9);

      aoa.push(['No', 'Nama Peserta Didik', 'Set', ...dataset.items.map((it) => it.no), 'Total Nilai', 'Daya Serap', 'Keterangan']);
      for (let i = 0; i < slotCount; i++) {
        const stu = dataset.rows[i];
        if (stu) {
          aoa.push([i + 1, stu.nama, stu.setLabel || '', ...stu.itemScores, stu.totalScore, `${stu.dayaSerapPct}%`, stu.keterangan]);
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
      sigRow2.push(`${meta.teacherTitlePrefix} ${meta.subject}`.trim());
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
          ['', 'MATA PELAJARAN', `: ${meta.subject}`],
          ['', 'KELAS ', `: ${dataset.kelasLabel}`],
          ['', 'SEMESTER', `: ${meta.semester}`],
          ['', 'BENTUK TES', `: ${bentuk}`],
          ['', 'KKTP', `: ${kktp}`],
          ['', 'KD/Materi Pokok', `: ${meta.kdMateri}`],
          ['No', ' Nama Peserta Didik', colHdr, '', '', '', '', '', '', '', '', '', 'Nilai']
        ];
        const cnt = Math.max(Number(meta.minTableRows || 36), list.length);
        for (let i = 0; i < cnt; i++) {
          const it = list[i];
          rows.push(it ? [i + 1, it.nama, isRem ? it.remedialAct : it.pengayaanAct, '', '', '', '', '', '', '', '', '', isRem ? it.remedialScore : it.pengayaanScore] : [i + 1]);
        }
        rows.push([], ['', 'Mengetahui,', '', '', '', '', '', '', meta.cityDate]);
        rows.push(['', meta.headmasterTitle, '', '', '', '', '', '', `${meta.teacherTitlePrefix} ${meta.subject}`.trim()]);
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
                    <option value="omr" ${arState.sourceType === 'omr' ? 'selected' : ''}>📝 Hasil Ulangan Harian OMR (${arState.omrExams.length} paket)</option>
                    <option value="lms_course" ${arState.sourceType === 'lms_course' ? 'selected' : ''}>📚 Nilai Modul / Tes Akhir LMS</option>
                    <option value="manual" ${arState.sourceType === 'manual' ? 'selected' : ''}>✍️ Input Nilai Akhir Manual (Analisis Otomatis)</option>
                  </select>
                </div>
                <div>
                  ${
                    arState.sourceType === 'omr'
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

              <!-- Mode Sumber Data: Data Asli vs Data Laporan -->
              <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <label class="block font-extrabold text-amber-950">Mode Data Nilai Remedial &amp; Pengayaan:</label>
                <select id="arDataMode" class="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white font-extrabold text-slate-900">
                  <option value="real" ${arState.dataMode === 'real' ? 'selected' : ''}>📊 Data Asli (Nilai Nyata Scan + Pengajuan Remedial/Pengayaan Online)</option>
                  <option value="laporan" ${arState.dataMode === 'laporan' ? 'selected' : ''}>📋 Data Laporan Administrasi (Penyesuaian KKTP / Otomatis untuk Arsip)</option>
                </select>
                <p class="text-[11px] text-amber-900">
                  ${arState.dataMode === 'real'
                    ? 'Menampilkan nilai aktual siswa apa adanya beserta hasil tugas remedial/pengayaan online yang benar-benar dikumpulkan siswa.'
                    : 'Menyesuaikan kolom nilai remedial/pengayaan sesuai kebijakan KKTP untuk kebutuhan dokumen laporan administrasi.'}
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
                <div>
                  <label class="block font-bold text-slate-600 mb-0.5">Nama Sekolah / Madrasah</label>
                  <input type="text" data-ar-meta="schoolName" value="${esc(meta.schoolName)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" />
                </div>
                <div>
                  <label class="block font-bold text-slate-600 mb-0.5">Mata Pelajaran</label>
                  <input type="text" data-ar-meta="subject" value="${esc(meta.subject)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" />
                </div>
                <div>
                  <label class="block font-bold text-slate-600 mb-0.5">Semester</label>
                  <input type="text" data-ar-meta="semester" value="${esc(meta.semester)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold" />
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

              <div>
                <label class="block font-bold text-slate-600 mb-0.5">Bentuk Tes (Sheet Analisis)</label>
                <input type="text" data-ar-meta="bentukTesAnalisis" value="${esc(meta.bentukTesAnalisis)}" class="w-full px-2.5 py-1.5 rounded-lg border" />
              </div>
              <div>
                <label class="block font-bold text-slate-600 mb-0.5">KD / Materi Pokok</label>
                <textarea rows="2" data-ar-meta="kdMateri" class="w-full p-2 rounded-lg border">${esc(meta.kdMateri)}</textarea>
              </div>

              <!-- Pengaturan Kegiatan & Nilai Remedial / Pengayaan -->
              <div class="p-3 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2">
                <div class="font-extrabold text-amber-950">Pengaturan Sheet Remedial &amp; Pengayaan</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Bentuk Tes Remedial</label>
                    <input type="text" data-ar-meta="bentukTesRemedial" value="${esc(meta.bentukTesRemedial)}" class="w-full px-2 py-1.5 rounded-lg border bg-white" />
                  </div>
                  <div>
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Kegiatan Remedial Default</label>
                    <input type="text" data-ar-meta="kegiatanRemedial" value="${esc(meta.kegiatanRemedial)}" class="w-full px-2 py-1.5 rounded-lg border bg-white" />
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
                    <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Kegiatan Pengayaan Default</label>
                    <input type="text" data-ar-meta="kegiatanPengayaan" value="${esc(meta.kegiatanPengayaan)}" class="w-full px-2 py-1.5 rounded-lg border bg-white" />
                  </div>
                </div>
              </div>

              <!-- Pejabat Penandatangan -->
              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div class="font-extrabold text-slate-800">Pejabat Penandatangan &amp; Titimangsa Laporan</div>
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
                  <div><strong>MATA PELAJARAN:</strong> ${esc(meta.subject)}</div>
                  <div><strong>KELAS:</strong> ${esc(previewDs.kelasLabel)} • <strong>SEMESTER:</strong> ${esc(meta.semester)}</div>
                  <div><strong>KKTP:</strong> ${previewDs.kktp} • <strong>BUTIR SOAL:</strong> ${previewDs.items.length} Nomor</div>
                  <div class="sm:col-span-2 truncate"><strong>KD/Materi:</strong> ${esc(meta.kdMateri)}</div>
                </div>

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
                    <div>${esc(`${meta.teacherTitlePrefix} ${meta.subject}`.trim())}</div>
                    <div class="h-8"></div>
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
    const isManual = arState.sourceType === 'manual';
    return `
      ${
        isManual
          ? `<div class="mb-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div class="text-emerald-950 font-semibold">✍️ <strong>Mode Input Nilai Manual Aktif:</strong> Ketik <strong>Nilai Akhir (0–100)</strong> di kolom Total pada tabel di bawah — rincian skor per nomor soal, daya serap, remedial, dan pengayaan akan terisi otomatis!</div>
              <button type="button" id="btnArPasteManualScores" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold whitespace-nowrap">📋 Tempel Daftar Nilai</button>
            </div>`
          : ''
      }
      <div class="overflow-x-auto max-h-[480px] border rounded-xl">
        <table class="w-full text-left border-collapse text-[11px]">
          <thead class="bg-slate-100 border-b sticky top-0 z-10">
            <tr>
              <th class="py-2 px-2 border-r text-center">No</th>
              <th class="py-2 px-3 border-r min-w-[180px]">Nama Peserta Didik</th>
              <th class="py-2 px-2 border-r text-center">Set</th>
              ${ds.items.map((it) => `<th class="py-2 px-1.5 border-r text-center font-mono" title="Maks ${it.maxScore}">${it.no}</th>`).join('')}
              <th class="py-2 px-2 border-r text-center bg-indigo-50 text-indigo-950">${isManual ? 'Nilai Akhir (Input)' : 'Total'}</th>
              <th class="py-2 px-2 border-r text-center bg-indigo-50 text-indigo-950">Daya Serap</th>
              <th class="py-2 px-2 text-center bg-indigo-50 text-indigo-950">Keterangan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${ds.rows
              .map(
                (r, idx) => `
              <tr class="hover:bg-slate-50">
                <td class="py-1.5 px-2 border-r text-center font-bold">${idx + 1}</td>
                <td class="py-1.5 px-3 border-r font-semibold text-slate-900">${esc(r.nama)}</td>
                <td class="py-1.5 px-2 border-r text-center text-slate-500">${esc(r.setLabel)}</td>
                ${r.itemScores.map((sc) => `<td class="py-1.5 px-1.5 border-r text-center font-mono ${sc > 0 ? 'text-slate-900' : 'text-slate-300'}">${sc}</td>`).join('')}
                <td class="py-1 px-2 border-r text-center font-extrabold">
                  ${
                    isManual
                      ? `<input type="number" min="0" max="100" data-ar-manual-score="${esc(r.stuKey)}" value="${r.hasAttempt ? r.totalScore : ''}" placeholder="0-100" class="w-16 px-1.5 py-1 rounded-lg border-2 border-emerald-400 bg-white text-center font-extrabold text-slate-900" />`
                      : r.totalScore
                  }
                </td>
                <td class="py-1.5 px-2 border-r text-center">${r.dayaSerapPct}%</td>
                <td class="py-1.5 px-2 text-center font-extrabold ${r.tuntas ? 'text-emerald-700' : 'text-amber-700'}">${r.keterangan}</td>
              </tr>`
              )
              .join('')}
          </tbody>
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

    const btnExp = document.getElementById('btnArExportNow');
    if (btnExp) {
      btnExp.addEventListener('click', async () => {
        if (!arState.selectedClasses.length) {
          return host.showToast('Pilih minimal 1 kelas terlebih dahulu.', 'warning');
        }
        const safeSubj = norm(arState.meta.subject || 'Mapel').replace(/[^a-zA-Z0-9]+/g, '_');
        const mode = document.getElementById('arExportMode')?.value || arState.exportMode;

        try {
          if (mode === 'single_3sheets') {
            host.setLoader(true, 'Menyusun Workbook Excel (3 Sheet)...', 'Menghasilkan sheet Analisis, Remedial, dan Pengayaan beserta rumus & tanda tangan.');
            const ds = buildDatasetForClasses(host, arState.selectedClasses);
            const clsTag = arState.selectedClasses.length === 1 ? arState.selectedClasses[0] : `${arState.selectedClasses.length}_Kelas`;
            await downloadWorkbook([{ prefix: '', dataset: ds }], `Analisis_Remedial_Pengayaan_${safeSubj}_${clsTag}.xlsx`);
            host.setLoader(false);
            host.showToast(`File Excel (${clsTag}) berhasil di-generate!`, 'success');
          } else if (mode === 'single_multisheet') {
            host.setLoader(true, 'Menyusun 1 File Excel Multi-Kelas...', `Menggabungkan ${arState.selectedClasses.length} kelas ke dalam satu file Excel lengkap.`);
            const entries = arState.selectedClasses.map((kls) => ({
              prefix: kls,
              dataset: buildDatasetForClasses(host, [kls], kls)
            }));
            await downloadWorkbook(entries, `Analisis_Remedial_Pengayaan_${safeSubj}_Semua_${arState.selectedClasses.length}_Kelas.xlsx`);
            host.setLoader(false);
            host.showToast(`1 File Excel berisi ${arState.selectedClasses.length} kelas berhasil diunduh!`, 'success');
          } else {
            // multi_files: 1 kelas = 1 file .xlsx terpisah (masing-masing 3 sheet standar Analisis, Remedial, Pengayaan)
            host.setLoader(true, `Men-generate ${arState.selectedClasses.length} File Excel Terpisah...`, 'Masing-masing kelas dibuatkan 1 file .xlsx berisi sheet Analisis, Remedial, dan Pengayaan.');
            for (let i = 0; i < arState.selectedClasses.length; i++) {
              const kls = arState.selectedClasses[i];
              const ds = buildDatasetForClasses(host, [kls], kls);
              await downloadWorkbook([{ prefix: '', dataset: ds }], `Analisis_Remedial_Pengayaan_${safeSubj}_${kls}.xlsx`);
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

  window.AnalisisReport = {
    renderTab,
    bindEvents,
    refresh() { arState.loaded = false; }
  };
})();
