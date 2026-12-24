/**
 * LOCAL MIRROR ENGINE v3.0 — LMS MAN 1 MUSI BANYUASIN (SATU DATA)
 * Mengimplementasikan 100% endpoint yang identik dengan `backend/Code.gs` v3.0,
 * membaca data awal dari `window.LMS_SEED_DATA` (`js/seedData.js`).
 */
(function () {
  const STORAGE_KEY = 'lms_mansamuba_v31_db_local';
  const LEVEL_POINTS = { '4': 100, '3': 85, '2': 70, '1': 55 };
  const PRIMARY_ADMIN_EMAIL = 'backuptugas.mansamuba@gmail.com';

  const RUBRIC_META = {
    reflection: [
      { key: 'c1', name: 'Pemahaman Konsep Materi', weight: 25 },
      { key: 'c2', name: 'Keterkaitan Pengalaman Pribadi & Orisinalitas', weight: 30 },
      { key: 'c3', name: 'Kedalaman Muhasabah & Analisis Diri', weight: 25 },
      { key: 'c4', name: 'Rencana Tindak Lanjut & Kejelasan Bahasa Sendiri', weight: 20 }
    ],
    independent: [
      { key: 'c1', name: 'Ketepatan Konsep & Dalil', weight: 25 },
      { key: 'c2', name: 'Penalaran Mandiri (Kata-Kata Sendiri)', weight: 30 },
      { key: 'c3', name: 'Kelengkapan Data Observasi / Kasus Nyata', weight: 20 },
      { key: 'c4', name: 'Orisinalitas & Integritas Akademik', weight: 25 }
    ],
    project: [
      { key: 'c1', name: 'Ketepatan Substansi Keislaman', weight: 30 },
      { key: 'c2', name: 'Kreativitas & Kebermanfaatan Karya', weight: 25 },
      { key: 'c3', name: 'Bukti Pelaksanaan & Refleksi Dampak', weight: 25 },
      { key: 'c4', name: 'Kerapian & Kejelasan Penyajian', weight: 20 }
    ]
  };

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function semSlotKey(sem) {
    if (!sem) return '';
    const m = /(\d{4})/.exec(String(sem.tahunPelajaran || sem.id || sem.label || ''));
    const yr = m ? m[1] : '2026';
    const sig = `${sem.semester || ''} ${sem.id || ''} ${sem.label || ''}`.toLowerCase();
    const kind = /genap|\b20\d\d[-_]2\b|[-_]s2\b/.test(sig) ? 'genap' : 'ganjil';
    return `${yr}|${kind}`;
  }

  function courseSlotKey(c) {
    if (!c) return '';
    const m = /(\d{4})/.exec(String(c.id || c.semesterId || c.description || ''));
    const yr = m ? m[1] : '2026';
    const sig = `${c.id || ''} ${c.semesterId || ''} ${c.title || ''} ${c.description || ''}`.toLowerCase();
    const kind = /genap|[-_]s2\b|\b20\d\d[-_]2\b/.test(sig) ? 'genap' : 'ganjil';
    return `${yr}|${kind}`;
  }

  function mergeDbWithSeed(existing, seed) {
    const db = existing && typeof existing === 'object' ? existing : buildInitialFromSeed(seed);
    db.seedVersion = (seed && seed.seedVersion) || db.seedVersion || 'v3.2';
    db.settings = { ...clone((seed && seed.settings) || {}), ...(db.settings || {}) };
    if (db.demoGeminiApiKey === undefined) db.demoGeminiApiKey = '';
    if (!Array.isArray(db.semesters) || !db.semesters.length) db.semesters = clone((seed && seed.semesters) || []);
    // Bersihkan semester kosong atau ganda & sinkronkan course.semesterId
    (function cleanSems() {
      const usedByCourses = new Set((db.courses || []).map((c) => norm(c.semesterId)).filter(Boolean));
      const seenId = new Map();
      const seenSlot = new Map();
      const out = [];
      db.semesters.forEach((s) => {
        if (!s || !norm(s.id) || !norm(s.label)) return;
        const slot = semSlotKey(s);
        const existing = seenId.get(s.id) || (slot ? seenSlot.get(slot) : null);
        if (existing) {
          const sHas = usedByCourses.has(norm(s.id));
          const exHas = usedByCourses.has(norm(existing.id));
          if (s.status === 'aktif') existing.status = 'aktif';
          if (sHas && !exHas) {
            if (existing.status === 'aktif') s.status = 'aktif';
            const idx = out.indexOf(existing);
            if (idx >= 0) out[idx] = s;
            seenId.set(s.id, s);
            if (slot) seenSlot.set(slot, s);
          }
          return;
        }
        seenId.set(s.id, s);
        if (slot) seenSlot.set(slot, s);
        out.push(s);
      });
      if (out.length && !out.some((x) => x.status === 'aktif')) out[0].status = 'aktif';
      db.semesters = out;
      const slotMap = {};
      db.semesters.forEach((s) => { slotMap[semSlotKey(s)] = s.id; });
      (db.courses || []).forEach((c) => {
        const targetSid = slotMap[courseSlotKey(c)];
        if (targetSid && c.semesterId !== targetSid) c.semesterId = targetSid;
      });
    })();
    if (!Array.isArray(db.courses) || !db.courses.length) db.courses = clone((seed && seed.courses) || []);
    if (!Array.isArray(db.guru) || !db.guru.length) db.guru = clone((seed && seed.guru) || []);
    if (!Array.isArray(db.siswa)) db.siswa = [];
    if (!Array.isArray(db.modules)) db.modules = [];
    if (!Array.isArray(db.questions)) db.questions = [];
    if (!Array.isArray(db.riwayat)) db.riwayat = [];
    if (!Array.isArray(db.attempts)) db.attempts = [];
    if (!Array.isArray(db.progress)) db.progress = [];
    if (!Array.isArray(db.requests)) db.requests = [];
    if (!Array.isArray(db.audit)) db.audit = [];
    if (!Array.isArray(db.overrides)) db.overrides = [];
    if (!Array.isArray(db.omrExams)) db.omrExams = [];
    if (!Array.isArray(db.omrScans)) db.omrScans = [];
    if (!Array.isArray(db.peerPosts)) db.peerPosts = [];
    if (!Array.isArray(db.peerReviews)) db.peerReviews = [];
    if (!Array.isArray(db.peerGroups)) db.peerGroups = [];
    if (!Array.isArray(db.peerInterviews)) db.peerInterviews = [];
    if (!Array.isArray(db.peerTasks)) db.peerTasks = [];
    if (!Array.isArray(db.peerTaskSubs)) db.peerTaskSubs = [];
    if (!db.omrClasses || typeof db.omrClasses !== 'object') db.omrClasses = null;

    // Non-destructive merge: hanya tambahkan entri seed baru yang belum ada, JANGAN timpa data/editan yang sudah ada!
    if (existing && existing.seedVersion !== seed.seedVersion) {
      const legacyTrialIds = new Set(['UJI01', 'UJI02', 'UJI03', 'SW0898', 'SW0899']);
      db.siswa = db.siswa.filter((s) => s && s.jenis !== 'uji_coba' && !legacyTrialIds.has(s.id));
      const realIds = new Set(db.siswa.filter((s) => s.jenis === 'reguler').map((s) => s.id));
      db.progress = db.progress.filter((p) => p && !realIds.has(p.siswaId) && !legacyTrialIds.has(p.siswaId));
      db.attempts = db.attempts.filter((a) => a && !realIds.has(a.siswaId) && !legacyTrialIds.has(a.siswaId));
      db.omrExams = (db.omrExams || []).filter((e) => e && !String(e.id || '').startsWith('OMR-DMY-'));
      db.omrScans = db.omrScans.filter((sc) => sc && !realIds.has(sc.siswaId) && !legacyTrialIds.has(sc.siswaId) && !String(sc.id || '').startsWith('SCAN-DMY'));
      db.remedialSubmissions = (db.remedialSubmissions || []).filter((r) => r && !String(r.id || '').startsWith('REM-DMY-'));
    }
    const siswaIds = new Set(db.siswa.map((s) => s.id));
    ((seed && seed.siswa) || []).forEach((s) => {
      if (!siswaIds.has(s.id)) db.siswa.push(clone(s));
    });
    const mergeArr = (arrName) => {
      if (!Array.isArray(db[arrName])) db[arrName] = [];
      const ids = new Set(db[arrName].map((x) => x && x.id).filter(Boolean));
      ((seed && seed[arrName]) || []).forEach((item) => {
        if (item && item.id && !ids.has(item.id)) db[arrName].push(clone(item));
      });
    };
    ['progress', 'attempts', 'omrExams', 'omrScans', 'remedialSubmissions', 'peerGroups', 'peerInterviews', 'peerPosts', 'peerReviews', 'peerTasks', 'peerTaskSubs', 'studentActivities'].forEach(mergeArr);
    const modIds = new Set(db.modules.map((m) => m.id));
    ((seed && seed.modules) || []).forEach((m) => {
      if (!modIds.has(m.id)) db.modules.push(clone(m));
    });
    const qIds = new Set(db.questions.map((q) => q.id));
    ((seed && seed.questions) || []).forEach((q) => {
      if (!qIds.has(q.id)) db.questions.push(clone(q));
    });
    return db;
  }

  // Store only teacher edits and deleted IDs for the bundled drafts.
  const revision = window.LMS_BANK_REVISION || { old: {}, drafts: [] };
  const draftJson = new Map(revision.drafts.map(q => [q.id, JSON.stringify(q)]));
  const originalTexts = new Map((window.LMS_SEED_DATA?.questions || []).map(q => [q.id, q.text]));

  function loadDb() {
    const db = readStoredDb();
    const skip = new Set(db.removedTemplateIds || []);
    for (const q of db.questions) skip.add(q.id);
    for (const [id, json] of draftJson) {
      if (!skip.has(id)) db.questions.push(JSON.parse(json));
    }
    return db;
  }

  function serializeDb(db) {
    const missing = new Set(draftJson.keys());
    const questions = db.questions.filter(q => {
      missing.delete(q.id);
      return !draftJson.has(q.id) || JSON.stringify(q) !== draftJson.get(q.id);
    });
    return JSON.stringify({ ...db, questions, removedTemplateIds: [...missing] });
  }

  function readStoredDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const seed = window.LMS_SEED_DATA || { settings: {}, semesters: [], courses: [], guru: [], siswa: [], modules: [], questions: [] };
      if (!raw) {
        const fresh = buildInitialFromSeed(seed);
        saveDb(fresh, false);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      if (
        !parsed.seedVersion ||
        parsed.seedVersion !== seed.seedVersion ||
        !Array.isArray(parsed.overrides) ||
        !Array.isArray(parsed.peerPosts) ||
        !Array.isArray(parsed.peerReviews) ||
        !Array.isArray(parsed.peerGroups) ||
        !Array.isArray(parsed.peerInterviews) ||
        !Array.isArray(parsed.peerTasks) ||
        !Array.isArray(parsed.peerTaskSubs)
      ) {
        const merged = mergeDbWithSeed(parsed, seed);
        saveDb(merged, false);
        return merged;
      }
      return parsed;
    } catch (e) {
      return buildInitialFromSeed(window.LMS_SEED_DATA || {});
    }
  }

  function buildInitialFromSeed(seed) {
    return {
      seedVersion: seed.seedVersion || 'v3.2',
      settings: clone(seed.settings || {}),
      demoGeminiApiKey: '',
      semesters: clone(seed.semesters || []),
      courses: clone(seed.courses || []),
      guru: clone(seed.guru || []),
      siswa: clone(seed.siswa || []),
      riwayat: [],
      modules: clone(seed.modules || []),
      questions: clone(seed.questions || []),
      overrides: [],
      omrExams: clone(seed.omrExams || []),
      omrScans: clone(seed.omrScans || []),
      omrClasses: null,
      remedialSubmissions: clone(seed.remedialSubmissions || []),
      peerPosts: clone(seed.peerPosts || []),
      peerReviews: clone(seed.peerReviews || []),
      peerGroups: clone(seed.peerGroups || []),
      peerInterviews: clone(seed.peerInterviews || []),
      peerTasks: clone(seed.peerTasks || []),
      peerTaskSubs: clone(seed.peerTaskSubs || []),
      attempts: clone(seed.attempts || []),
      progress: clone(seed.progress || []),
      studentActivities: clone(seed.studentActivities || []),
      requests: [],
      audit: []
    };
  }

  function applyOverrideToModule(mod, ov) {
    if (!ov) return mod;
    const m = clone(mod);
    if (norm(ov.title)) m.title = norm(ov.title);
    if (ov.kkm !== null && ov.kkm !== undefined && ov.kkm !== '') m.kkm = clamp(Number(ov.kkm), 0, 100);
    if (ov.materialMode === 'replace' && norm(ov.materialHtml)) {
      m.materialHtml = ov.materialHtml;
    } else if (ov.materialMode === 'append' && norm(ov.materialHtml)) {
      m.materialHtml = (m.materialHtml || '') + '<hr class="my-4"/><div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><h4>Materi Tambahan Khusus</h4>' + ov.materialHtml + '</div>';
    }
    if (ov.weights && typeof ov.weights === 'object') {
      m.weights = {
        reflection: Number(ov.weights.reflection ?? m.weights?.reflection ?? 15),
        independent: Number(ov.weights.independent ?? m.weights?.independent ?? 25),
        project: Number(ov.weights.project ?? m.weights?.project ?? 20),
        test: Number(ov.weights.test ?? m.weights?.test ?? 40)
      };
    }
    if (norm(ov.reflectionPrompt)) {
      m.reflection = { ...(m.reflection || {}), prompt: norm(ov.reflectionPrompt) };
    }
    if (norm(ov.independentPrompt)) {
      m.independent = { ...(m.independent || {}), prompt: norm(ov.independentPrompt) };
    }
    if (norm(ov.projectPrompt)) {
      m.project = { ...(m.project || {}), prompt: norm(ov.projectPrompt) };
    }
    if (ov.minWords !== null && ov.minWords !== undefined && ov.minWords !== '') {
      const mw = clamp(Number(ov.minWords), 5, 500);
      m.reflection = { ...(m.reflection || {}), minWords: mw, customMinWords: mw };
      m.independent = { ...(m.independent || {}), minWords: mw, customMinWords: mw };
    }
    m._overrideApplied = ov.scopeLabel || (ov.scopeType === 'siswa' ? 'Khusus Siswa' : 'Khusus Kelas');
    return m;
  }

  function resolveModuleForStudent(db, mod, sw) {
    if (!mod || !sw) return mod;
    const list = Array.isArray(db.overrides) ? db.overrides : [];
    const clsOv = list.find((o) => o.moduleId === mod.id && o.scopeType === 'kelas' && norm(o.scopeValue).toUpperCase() === norm(sw.kelas).toUpperCase());
    const stuOv = list.find((o) => o.moduleId === mod.id && o.scopeType === 'siswa' && o.scopeValue === sw.id);
    let out = mod;
    if (clsOv) out = applyOverrideToModule(out, clsOv);
    if (stuOv) out = applyOverrideToModule(out, stuOv);
    return out;
  }

  function syncProgressStudentMeta(db, sw) {
    if (!sw) return;
    (db.progress || []).forEach((p) => {
      if (p.siswaId === sw.id) {
        p.studentName = sw.nama;
        p.studentClass = sw.kelas;
      }
    });
  }

  function parseAcademicYear(tpRaw) {
    const clean = norm(tpRaw).replace(/^TP\s*/i, '').replace('-', '/');
    let y1 = 0, y2 = 0;
    const m4 = /^(\d{4})\/(\d{4})$/.exec(clean);
    const m2 = /^(\d{2})\/(\d{2})$/.exec(clean);
    if (m4) { y1 = Number(m4[1]); y2 = Number(m4[2]); }
    else if (m2) { y1 = 2000 + Number(m2[1]); y2 = 2000 + Number(m2[2]); }
    else throw new Error('Format Tahun Pelajaran harus YYYY/YYYY (contoh: 2027/2028).');
    if (y2 !== y1 + 1) throw new Error('Tahun akhir harus 1 tahun setelah tahun awal (contoh: 2027/2028).');
    return {
      full: `${y1}/${y2}`,
      startYear: String(y1),
      shortLabel: `TP ${String(y1).slice(-2)}/${String(y2).slice(-2)}`,
      ganjilId: `${y1}-GANJIL`,
      genapId: `${y1}-GENAP`
    };
  }

  function baseModuleIdOf(moduleId) {
    return String(moduleId || '').replace(/^\d{4}-/, '');
  }

  function normalizeQuestionChannels(q) {
    let raw = (q && q.channels && typeof q.channels === 'object') ? q.channels : null;
    if (!raw && q && typeof q.channelsJson === 'string' && q.channelsJson) {
      try { raw = JSON.parse(q.channelsJson); } catch (e) { raw = null; }
    }
    let ch;
    if (raw && typeof raw === 'object') {
      ch = {
        pretest: Boolean(raw.pretest),
        tam: Boolean(raw.tam),
        omr: Boolean(raw.omr),
        um: Boolean(raw.um),
        asas: Boolean(raw.asas),
        uas: Boolean(raw.uas)
      };
    } else if (q && q.testType === 'pretest') {
      ch = { pretest: true, tam: false, omr: false, um: false, asas: false, uas: false };
    } else if (q && q.testType === 'final') {
      ch = { pretest: false, tam: true, omr: false, um: false, asas: false, uas: false };
    } else {
      ch = { pretest: false, tam: false, omr: false, um: false, asas: false, uas: false };
    }
    const anyOn = ch.pretest || ch.tam || ch.omr || ch.um || ch.asas || ch.uas;
    const isDraft = (q && (q.isDraft === true || String(q.isDraft) === 'true')) || !anyOn;
    return { channels: ch, isDraft };
  }

  function buildQuestionMaps(db) {
    const modMap = {}, courseMap = {}, semMap = {};
    (db.semesters || []).forEach((s) => { semMap[s.id] = s; });
    (db.courses || []).forEach((c) => { courseMap[c.id] = c; });
    (db.modules || []).forEach((m) => {
      modMap[m.id] = m;
      const bm = baseModuleIdOf(m.id);
      if (bm && !modMap[bm]) modMap[bm] = m;
    });
    return { modMap, courseMap, semMap };
  }

  function enrichBankQuestion(db, q, maps) {
    const fields = revision.old[q.id];
    if (fields && originalTexts.get(q.id) === q.text) {
      q = { ...q };
      for (const [key, value] of Object.entries(fields)) {
        if (!q[key] || (key === 'indikator' && q[key] === 'Peserta didik mampu memahami ' + q.topic)) q[key] = value;
      }
    }
    const m = maps || buildQuestionMaps(db);
    const mod = q.moduleId ? (m.modMap[q.moduleId] || m.modMap[baseModuleIdOf(q.moduleId)] || null) : null;
    const course = mod && mod.courseId ? (m.courseMap[mod.courseId] || null) : null;
    const sem = course && course.semesterId ? (m.semMap[course.semesterId] || null) : null;
    const gradeLevel = norm(q.gradeLevel) || (course && course.gradeLevel ? String(course.gradeLevel) : '');
    const fase = norm(q.fase) || (gradeLevel === '10' ? 'Fase E' : (gradeLevel ? 'Fase F' : ''));
    const subject = norm(q.subject) || (course && course.subject ? norm(course.subject) : '');
    const semester = norm(q.semester) || (sem && sem.semester ? norm(sem.semester) : '');
    const bab = norm(q.bab) || (mod && mod.title ? norm(mod.title) : '');
    const firstObj = mod && Array.isArray(mod.objectives) && mod.objectives.length ? norm(mod.objectives[0]) : '';
    const qType = (q.qType === 'pgk' || q.qType === 'isian') ? q.qType : 'pg';
    const chInfo = normalizeQuestionChannels(q);
    return {
      id: q.id,
      moduleId: norm(q.moduleId),
      courseId: mod ? norm(mod.courseId) : '',
      testType: q.testType === 'pretest' ? 'pretest' : 'final',
      order: Number(q.order || 1),
      qType,
      text: String(q.text || ''),
      options: Array.isArray(q.options) ? q.options : [],
      answer: Array.isArray(q.answer) ? q.answer : [],
      explanation: norm(q.explanation),
      topic: norm(q.topic),
      qaFixed: norm(q.qaFixed),
      indikator: norm(q.indikator) || (norm(q.topic) ? `Peserta didik mampu memahami ${norm(q.topic)}` : ''),
      sumber: norm(q.sumber) || (course && course.bookRef ? norm(course.bookRef) : 'Buku Erlangga & KMA 1503/2025'),
      materi: norm(q.materi) || norm(q.topic),
      kesukaran: norm(q.kesukaran) || 'Sedang',
      atp: norm(q.atp) || (mod ? (norm(mod.cpRef) || firstObj) : ''),
      kognitif: norm(q.kognitif) || (qType === 'pgk' ? 'C4' : 'C3'),
      weight: q.weight !== undefined && q.weight !== '' ? Number(q.weight) : (qType === 'isian' ? 5 : (qType === 'pgk' ? 4 : 2)),
      gradeLevel,
      fase,
      subject,
      semester,
      bab,
      channels: chInfo.channels,
      isDraft: chInfo.isDraft
    };
  }

  function matchesStudentChannel(q, testType) {
    if (q.qType === 'isian') return false;
    const ch = normalizeQuestionChannels(q);
    if (ch.isDraft) return false;
    if (testType === 'pretest') return ch.channels.pretest === true;
    if (testType === 'final') return ch.channels.tam === true;
    return ch.channels.pretest === true || ch.channels.tam === true;
  }

  function questionsForModule(db, moduleId, testType) {
    const matchFn = (targetModId) => db.questions.filter((q) => {
      if (q.moduleId !== targetModId) return false;
      if (!testType) return true;
      return matchesStudentChannel(q, testType);
    });
    let qs = matchFn(moduleId);
    if (!qs.length) {
      const baseId = baseModuleIdOf(moduleId);
      if (baseId !== moduleId) qs = matchFn(baseId);
    }
    return qs.sort((a, c) => Number(a.order) - Number(c.order));
  }

  function provisionAcademicYearLocal(db, tahunPelajaran, opts = {}) {
    const py = parseAcademicYear(tahunPelajaran);
    const created = { semesters: 0, courses: 0, modules: 0, folders: [] };
    const defaultSpecs = [
      { code: 'AA10', subject: 'Akidah Akhlak', subjectCode: 'AA', gradeLevel: '10', title: 'Akidah Akhlak Kelas X', folder: 'AA-10', order: 1 },
      { code: 'FK10', subject: 'Fikih', subjectCode: 'FK', gradeLevel: '10', title: 'Fikih Kelas X', folder: 'FK-10', order: 2 },
      { code: 'AA11', subject: 'Akidah Akhlak', subjectCode: 'AA', gradeLevel: '11', title: 'Akidah Akhlak Kelas XI', folder: 'AA-11', order: 3 },
      { code: 'AA12', subject: 'Akidah Akhlak', subjectCode: 'AA', gradeLevel: '12', title: 'Akidah Akhlak Kelas XII', folder: 'AA-12', order: 4 }
    ];

    const semDefs = [
      { id: py.ganjilId, semester: 'Ganjil', suffix: 'S1', label: `Semester Ganjil TP ${py.full}` },
      { id: py.genapId, semester: 'Genap', suffix: 'S2', label: `Semester Genap TP ${py.full}` }
    ];

    semDefs.forEach((sd) => {
      let sem = db.semesters.find((s) => s.id === sd.id);
      if (!sem) {
        sem = {
          id: sd.id,
          label: sd.label,
          tahunPelajaran: py.full,
          semester: sd.semester,
          status: 'draft',
          driveFolderId: `LOCAL_${py.startYear}_${sd.semester.toUpperCase()}`,
          driveFolderUrl: window.LMS_CONFIG.TP_FOLDER_URL,
          uploadFolderId: `LOCAL_UP_${py.startYear}_${sd.semester.toUpperCase()}`,
          uploadFolderUrl: window.LMS_CONFIG.TP_FOLDER_URL
        };
        db.semesters.push(sem);
        created.semesters++;
      }
      created.folders.push(`${py.shortLabel}/${sd.label.split(' TP')[0]}/Upload Tugas Siswa`);

      defaultSpecs.forEach((sp, idx) => {
        const cid = py.startYear === '2026' ? `${sp.code}-${sd.suffix}` : `${py.startYear}-${sp.code}-${sd.suffix}`;
        const baseCid = `${sp.code}-${sd.suffix}`;
        if (!db.courses.some((c) => c.id === cid)) {
          db.courses.push({
            id: cid,
            semesterId: sd.id,
            subject: sp.subject,
            subjectCode: sp.subjectCode,
            gradeLevel: sp.gradeLevel,
            title: sp.title,
            description: `${sp.title} — ${sd.label}`,
            driveFolderId: `LOCAL_${cid}`,
            driveFolderUrl: window.LMS_CONFIG.TP_FOLDER_URL,
            order: (sd.suffix === 'S1' ? 0 : 10) + idx + 1
          });
          created.courses++;
        }
        // Kloning struktur modul dari template dasar jika belum ada untuk courseId ini
        const hasMods = db.modules.some((m) => m.courseId === cid);
        if (!hasMods) {
          const baseMods = db.modules.filter((m) => m.courseId === baseCid);
          baseMods.forEach((bm) => {
            const newMid = `${py.startYear}-${baseModuleIdOf(bm.id)}`;
            if (!db.modules.some((x) => x.id === newMid)) {
              const cp = clone(bm);
              cp.id = newMid;
              cp.courseId = cid;
              db.modules.push(cp);
              created.modules++;
            }
          });
        }
      });
    });

    if (opts.activateSemester === 'ganjil' || opts.activateSemester === 'genap') {
      const targetId = opts.activateSemester === 'genap' ? py.genapId : py.ganjilId;
      db.semesters.forEach((s) => {
        if (s.id === targetId) s.status = 'aktif';
        else if (s.status === 'aktif') s.status = 'selesai';
      });
    }
    return { tahunPelajaran: py.full, folderName: py.shortLabel, ganjilId: py.ganjilId, genapId: py.genapId, created };
  }

  function saveDb(db, hydrated = true) {
    try {
      localStorage.setItem(STORAGE_KEY, hydrated ? serializeDb(db) : JSON.stringify(db));
    } catch (e) {
      // Jika kuota localStorage penuh karena lampiran file besar, bersihkan base64 lama
      (db.progress || []).forEach((p) => {
        delete p._indB64;
        delete p._prjB64;
      });
      localStorage.setItem(STORAGE_KEY, hydrated ? serializeDb(db) : JSON.stringify(db));
    }
  }

  function norm(s) { return String(s == null ? '' : s).trim(); }
  function nz(s) { return String(s == null ? '' : s).replace(/\D/g, '').replace(/^0+/, ''); }
  function nowIso() { return new Date().toISOString(); }
  function uid(p) { return p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function wordCount(t) { const m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; }

  // === INTEGRITY, ANTI-AI DECOY, COLLUSION & IMPERSONATION ENGINE ===
  const CANARY_MARKERS = ['refleksi-terpandu-muba', 'konteks-evaluasi-muba', 'pengecoh-ai-mansamuba'];

  function normalizeForSim(txt) {
    return String(txt || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function ngramSet(txt, n = 3) {
    const words = normalizeForSim(txt).split(' ').filter(Boolean);
    const set = new Set();
    if (words.length < n) {
      if (words.length) set.add(words.join(' '));
      return set;
    }
    for (let i = 0; i <= words.length - n; i++) {
      set.add(words.slice(i, i + n).join(' '));
    }
    return set;
  }

  function jaccardSim(a, b) {
    const sA = ngramSet(a, 3);
    const sB = ngramSet(b, 3);
    if (!sA.size || !sB.size) return 0;
    let inter = 0;
    sA.forEach((x) => { if (sB.has(x)) inter++; });
    const uni = sA.size + sB.size - inter;
    return uni ? inter / uni : 0;
  }

  function ensureIntegrityObj(p) {
    if (!p.integrity || typeof p.integrity !== 'object') {
      p.integrity = { flagged: false, severity: 'bersih', penalty: 0, reportedScore: null, authenticScore: null, deviceId: '', flags: [] };
    }
    if (!Array.isArray(p.integrity.flags)) p.integrity.flags = [];
    return p.integrity;
  }

  function pushIntegrityFlag(p, code, stage, severity, penalty, message) {
    const ig = ensureIntegrityObj(p);
    const dup = ig.flags.find((f) => f.code === code && f.stage === stage);
    if (dup) {
      dup.message = message;
      dup.penalty = Math.max(dup.penalty || 0, penalty);
      dup.detectedAt = nowIso();
    } else {
      ig.flags.push({ code, stage, severity, penalty, message, detectedAt: nowIso() });
    }
    recomputeIntegritySummary(p);
  }

  function recomputeIntegritySummary(p) {
    const ig = ensureIntegrityObj(p);
    const uniquePenalties = {};
    let maxSev = 'bersih';
    ig.flags.forEach((f) => {
      const k = f.code;
      uniquePenalties[k] = Math.max(uniquePenalties[k] || 0, Number(f.penalty || 0));
      if (f.severity === 'berat') maxSev = 'berat';
      else if (f.severity === 'sedang' && maxSev !== 'berat') maxSev = 'sedang';
      else if (f.severity === 'ringan' && maxSev === 'bersih') maxSev = 'ringan';
    });
    const sumPen = Object.keys(uniquePenalties).reduce((acc, k) => acc + uniquePenalties[k], 0);
    ig.penalty = Math.min(65, sumPen);
    ig.flagged = ig.flags.length > 0;
    ig.severity = ig.flagged ? maxSev : 'bersih';
    ig.pendingReview = Boolean(ig.flagged && (ig.severity === 'sedang' || ig.severity === 'berat') && !ig.teacherApproved);
    p.integrityFlag = ig.flagged;
    if (p.totalScore !== null && p.totalScore !== undefined && p.totalScore !== '') {
      ig.reportedScore = Number(p.totalScore);
      ig.authenticScore = ig.flagged ? Math.max(10, ig.reportedScore - ig.penalty) : ig.reportedScore;
    }
    return ig;
  }

  function inspectClientTelemetry(db, sw, mod, p, stage, telemetry, text) {
    const t = telemetry && typeof telemetry === 'object' ? telemetry : {};
    const ig = ensureIntegrityObj(p);
    const devId = norm(t.deviceId);
    if (devId) ig.deviceId = devId;

    // 1. Canary / Zero-Width AI Decoy detection
    if (text) {
      const low = String(text).toLowerCase();
      const hitMarker = CANARY_MARKERS.find((m) => low.includes(m));
      const hasZeroWidth = /[\u200B\u200C\u200D\uFEFF]/.test(String(text));
      if (hitMarker || hasZeroWidth) {
        pushIntegrityFlag(
          p,
          'AI_DECOY_CANARY',
          stage,
          'berat',
          35,
          `Terdeteksi jebakan pengecoh AI pada ${stage} (${hitMarker ? 'frasa umpan AI terbaca' : 'karakter watermark tersembunyi disalin'}). Indikasi kuat menggunakan pemindai/ekstensi AI.`
        );
      }
    }

    // 2. Chrome Automation / Gemini Extension / Honeypot / Synthetic Input
    if (t.honeypotTriggered) {
      pushIntegrityFlag(p, 'AI_HONEYPOT', stage, 'berat', 35, `Jebakan anti-automasi (honeypot tersembunyi) terpicu pada ${stage}. Indikasi kuat pengerjaan oleh ekstensi/bot AI Chrome.`);
    }
    if (Number(t.untrustedEvents || 0) >= 1 || t.webdriver) {
      pushIntegrityFlag(p, 'AI_AUTOMATION', stage, 'berat', 30, `Terdeteksi interaksi otomatis non-manusia (${t.untrustedEvents || 0} klik/ketikan sintetis${t.webdriver ? ', mode webdriver' : ''}) pada ${stage}.`);
    }
    if (Number(t.bulkInserts || 0) >= 1 || Number(t.burstPasteCount || 0) >= 1) {
      pushIntegrityFlag(p, 'BULK_INJECT', stage, 'berat', 25, `Terdeteksi penyisipan teks massal / paste terselubung (${Number(t.bulkInserts || 0) + Number(t.burstPasteCount || 0)}x lonjakan >30 karakter instan) pada ${stage}.`);
    }
    if (text && String(text).length >= 160 && Number(t.backspaceCount || 0) === 0 && Number(t.keystrokes || 0) < Math.round(String(text).length * 0.35)) {
      pushIntegrityFlag(p, 'STEALTH_CADENCE', stage, 'sedang', 20, `Pola ketikan (typing cadence) tidak wajar pada ${stage}: ${String(text).length} karakter dengan ${Number(t.keystrokes || 0)} keydown & 0 Backspace.`);
    }
    if (text && wordCount(text) >= 20 && Number(t.keystrokes || 0) > 0 && Number(t.keystrokes) < wordCount(text) * 1.4) {
      pushIntegrityFlag(p, 'LOW_KEYSTROKE', stage, 'sedang', 20, `Jumlah ketikan keyboard (${t.keystrokes}) tidak wajar untuk tulisan ${wordCount(text)} kata pada ${stage}.`);
    }

    // 3. Copy / Paste / Tab Switching / Superhuman Speed
    if (Number(t.copyAttempts || 0) >= 1 || Number(t.pasteAttempts || 0) >= 1) {
      pushIntegrityFlag(p, 'COPY_PASTE', stage, 'sedang', 15, `Terdeteksi percobaan salin/tempel (${t.copyAttempts || 0}x salin, ${t.pasteAttempts || 0}x tempel) pada ${stage}.`);
    }
    if (Number(t.tabSwitches || 0) >= 2 || Number(t.awayMs || 0) >= 15000) {
      const sec = Math.round(Number(t.awayMs || 0) / 1000);
      pushIntegrityFlag(p, 'TAB_SWITCH', stage, 'sedang', 15, `Terdeteksi ${t.tabSwitches || 0}x berpindah tab/jendela (${sec} detik di luar halaman) saat mengerjakan ${stage}.`);
    }
    if (stage === 'final' && Number(t.questionCount || 0) >= 10 && Number(t.elapsedSec || 0) > 0) {
      const secPerQ = Number(t.elapsedSec) / Number(t.questionCount);
      if (secPerQ < 2.5) {
        pushIntegrityFlag(p, 'BOT_SPEED', stage, 'berat', 25, `Kecepatan pengerjaan Tes Akhir tidak wajar (${secPerQ.toFixed(1)} detik/soal untuk ${t.questionCount} soal).`);
      }
    }
    if (Number(t.fullscreenExits || 0) >= 1) {
      pushIntegrityFlag(p, 'FULLSCREEN_EXIT', stage, 'sedang', 15, `Terdeteksi ${t.fullscreenExits}x keluar dari mode Layar Penuh saat mengerjakan ${stage}.`);
    }
    if (Number(t.handsOffScanCount || 0) >= 2) {
      pushIntegrityFlag(
        p,
        'CAMERA_SCAN_PATTERN',
        stage,
        'berat',
        25,
        `Terdeteksi pola pemindaian kamera eksternal / Google Lens (${t.handsOffScanCount}x jeda lepas tangan >12 detik diikuti klik jawaban instan) pada ${stage}.`
      );
    }

    // 4. Impersonation / Same Device used by another student
    if (devId) {
      const sameDev = db.progress.find(
        (o) =>
          o.siswaId !== sw.id &&
          o.integrity &&
          o.integrity.deviceId === devId &&
          (o.moduleId === mod.id || Math.abs(Date.now() - new Date(o.updatedAt || 0).getTime()) < 24 * 3600000)
      );
      if (sameDev) {
        pushIntegrityFlag(
          p,
          'IMPERSONATION_DEVICE',
          stage,
          'berat',
          35,
          `Indikasi joki / mengerjakan milik siswa lain: perangkat yang sama digunakan bersama akun ${sameDev.studentName} (${sameDev.studentClass}).`
        );
      }
    }

    // 5. Cross-student Essay Collusion (Similarity >= 55%)
    if (text && wordCount(text) >= 15 && ['reflection', 'independent', 'project'].includes(stage)) {
      const others = db.progress.filter((o) => o.moduleId === mod.id && o.siswaId !== sw.id && norm(o[stage + 'Text']) && !isSkippedStamp(o[stage + 'SubmittedAt']));
      let bestSim = 0, bestOther = null;
      others.forEach((o) => {
        const sim = jaccardSim(text, o[stage + 'Text']);
        if (sim > bestSim) { bestSim = sim; bestOther = o; }
      });
      if (bestSim >= 0.55 && bestOther) {
        const pct = Math.round(bestSim * 100);
        pushIntegrityFlag(
          p,
          'COLLUSION_ESSAY',
          stage,
          'berat',
          30,
          `Indikasi kerja sama / plagiarisme pada ${stage}: kemiripan teks ${pct}% dengan ${bestOther.studentName} (${bestOther.studentClass}).`
        );
      }
    }
  }

  function inspectQuizCollusion(db, sw, mod, p, answers) {
    const ans = answers || {};
    const qIds = Object.keys(ans);
    if (qIds.length < 10) return;
    const now = Date.now();
    const recent = (db.attempts || []).filter(
      (a) =>
        a.moduleId === mod.id &&
        a.testType === 'final' &&
        a.siswaId !== sw.id &&
        a.answers &&
        Math.abs(now - new Date(a.submittedAt || 0).getTime()) <= 20 * 60000
    );
    for (const other of recent) {
      let common = 0, same = 0;
      qIds.forEach((qid) => {
        if (!other.answers[qid]) return;
        common++;
        const a1 = JSON.stringify((ans[qid] || []).slice().sort());
        const a2 = JSON.stringify((other.answers[qid] || []).slice().sort());
        if (a1 === a2) same++;
      });
      if (common >= 10 && same / common >= 0.88) {
        const otherStu = db.siswa.find((x) => x.id === other.siswaId);
        const pct = Math.round((same / common) * 100);
        pushIntegrityFlag(
          p,
          'COLLUSION_QUIZ',
          'final',
          'berat',
          25,
          `Indikasi kerja sama Tes Akhir: ${pct}% pola jawaban identik dalam selang waktu berdekatan dengan ${otherStu ? `${otherStu.nama} (${otherStu.kelas})` : other.siswaId}.`
        );
        break;
      }
    }
  }
  function isEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }
  function canonicalEmail(s) {
    s = norm(s).toLowerCase();
    const m = /^([^@]+)@(gmail\.com|googlemail\.com)$/.exec(s);
    if (!m) return s;
    return m[1].split('+')[0].replace(/\./g, '') + '@gmail.com';
  }
  function sameEmail(a, b) {
    if (!norm(a) || !norm(b)) return false;
    return canonicalEmail(a) === canonicalEmail(b);
  }
  function cleanOtp(s) {
    return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  }
  function generateOtpCode(kelas) {
    const prefix = String(kelas || 'MUBA').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4) || 'MUBA';
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let p1 = '', p2 = '';
    for (let i = 0; i < 4; i++) p1 += chars[Math.floor(Math.random() * chars.length)];
    for (let j = 0; j < 4; j++) p2 += chars[Math.floor(Math.random() * chars.length)];
    return `${prefix}-${p1}-${p2}`;
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function isSkippedStamp(v) { return String(v || '').startsWith('SKIPPED|'); }
  function calcEffortFactor(qCount) {
    const n = clamp(Number(qCount || 30), 10, 30);
    return Math.round((0.8 + 0.2 * ((n - 10) / 20)) * 1000) / 1000;
  }
  function effortLabelOf(qCount) {
    const n = clamp(Number(qCount || 30), 10, 30);
    if (n >= 28) return 'Kesungguhan Penuh (100%)';
    if (n >= 22) return 'Kesungguhan Tinggi (' + Math.round(calcEffortFactor(n) * 100) + '%)';
    if (n >= 15) return 'Kesungguhan Sedang (' + Math.round(calcEffortFactor(n) * 100) + '%)';
    return 'Kesungguhan Dasar (' + Math.round(calcEffortFactor(n) * 100) + '%)';
  }
  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function pickBalancedQuestions(qs, count) {
    const target = clamp(Number(count || qs.length), 1, qs.length);
    if (target >= qs.length) return qs.slice();
    const pg = shuffleArr(qs.filter((q) => q.qType !== 'pgk'));
    const pgk = shuffleArr(qs.filter((q) => q.qType === 'pgk'));
    const wantPgk = Math.min(pgk.length, Math.max(1, Math.round(target * 0.2)));
    const wantPg = Math.min(pg.length, target - wantPgk);
    let chosen = pg.slice(0, wantPg).concat(pgk.slice(0, wantPgk));
    if (chosen.length < target) {
      const used = new Set(chosen.map((x) => x.id));
      const rest = shuffleArr(qs.filter((x) => !used.has(x.id)));
      chosen = chosen.concat(rest.slice(0, target - chosen.length));
    }
    return chosen.sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
  }

  async function sha256Hex(str) {
    const enc = new TextEncoder().encode(str);
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function hashPw(plain, id) {
    return sha256Hex(`lms_mansamuba_v3_pepper_2026|${id}|${plain}`);
  }

  function makeToken(id, role) {
    return btoa(JSON.stringify({ s: id, r: role, e: Date.now() + 12 * 3600000 }));
  }

  function readToken(tok) {
    if (!tok) return null;
    try {
      const p = JSON.parse(atob(tok));
      return p && p.e > Date.now() ? p : null;
    } catch (e) {
      return null;
    }
  }

  function computePeerAvgsLocal(db) {
    const posts = db.peerPosts || [];
    const reviews = db.peerReviews || [];
    const taskSubs = db.peerTaskSubs || [];
    const postMap = {};
    posts.forEach((p) => { postMap[p.id] = p; });
    const buckets = {};
    const addScore = (sid, val) => {
      if (!sid || val === null || val === undefined || isNaN(Number(val))) return;
      (buckets[sid] = buckets[sid] || []).push(clamp(Number(val), 0, 98));
    };
    const byPostMember = {};
    reviews.forEach((r) => {
      const k = `${r.postId}|${r.targetMemberId}`;
      if (!byPostMember[k]) byPostMember[k] = { postId: r.postId, sid: r.targetMemberId, vals: [] };
      byPostMember[k].vals.push(Number(r.finalScore || 0));
    });
    Object.values(byPostMember).forEach((it) => {
      const p = postMap[it.postId];
      const ov = p && p.teacherOverrides && p.teacherOverrides[it.sid];
      if (ov && ov.score !== undefined && ov.score !== '') addScore(it.sid, ov.score);
      else if (it.vals.length) addScore(it.sid, Math.round(it.vals.reduce((a, b) => a + b, 0) / it.vals.length));
    });
    posts.forEach((p) => {
      const ovs = p.teacherOverrides || {};
      Object.keys(ovs).forEach((sid) => {
        if (!byPostMember[`${p.id}|${sid}`] && ovs[sid] && ovs[sid].score !== undefined && ovs[sid].score !== '') {
          addScore(sid, ovs[sid].score);
        }
      });
    });
    taskSubs.forEach((ts) => { if (ts.score !== null && ts.score !== undefined && ts.score !== '') addScore(ts.siswaId, ts.score); });
    const avgs = {};
    Object.keys(buckets).forEach((sid) => {
      const arr = buckets[sid];
      avgs[sid] = clamp(Math.round(arr.reduce((a, b) => a + b, 0) / arr.length), 0, 98);
    });
    return avgs;
  }

  function requireAuth(db, tok, role) {
    const p = readToken(tok);
    if (!p) throw new Error('Sesi berakhir. Silakan masuk kembali.');
    if (role === 'any') role = p.r === 'guru' ? 'guru' : 'siswa';
    if (role === 'guru') {
      if (p.r !== 'guru') throw new Error('Akses ditolak: khusus Guru.');
      const g = db.guru.find((x) => x.id === p.s && x.active !== false);
      if (!g) throw new Error('Akun guru tidak ditemukan.');
      return { role: 'guru', rec: g };
    }
    if (p.r !== 'siswa') throw new Error('Akses ditolak: khusus Siswa.');
    const s = db.siswa.find((x) => x.id === p.s);
    if (!s || s.statusSiswa !== 'aktif') throw new Error('Akun siswa tidak aktif.');
    if (role === 'siswa_onboard') {
      if (s.accountStatus !== 'aktif' && s.accountStatus !== 'sekali_login') throw new Error('Akun belum diizinkan.');
      return { role: 'siswa', rec: s };
    }
    if (s.mustCompleteOnboarding === true || String(s.mustCompleteOnboarding) === 'true' || s.accountStatus === 'sekali_login') {
      throw new Error('Wajib menyelesaikan perubahan kata sandi dan pengisian data diri terlebih dahulu.');
    }
    if (s.accountStatus !== 'aktif') throw new Error('Akun siswa belum/tidak aktif.');
    return { role: 'siswa', rec: s };
  }

  function normalizeRubric(kind, rawRubric) {
    const meta = RUBRIC_META[kind] || RUBRIC_META.reflection;
    if (Array.isArray(rawRubric) && rawRubric.length) return rawRubric;
    const obj = rawRubric && typeof rawRubric === 'object' ? rawRubric : {};
    return meta.map((m) => ({
      key: m.key,
      name: m.name,
      weight: m.weight,
      levels: obj[m.key] || { '4': 'Sangat baik', '3': 'Baik', '2': 'Cukup', '1': 'Perlu pendampingan' }
    }));
  }

  function weightsOf(m) {
    const w = m.weights || {};
    return {
      reflection: Number(w.reflection ?? 15),
      independent: Number(w.independent ?? 25),
      project: Number(w.project ?? 20),
      test: Number(w.test ?? 40)
    };
  }

  function stagesFor(m) {
    const w = weightsOf(m);
    const st = ['pretest', 'material'];
    if (w.reflection > 0) st.push('reflection');
    if (w.independent > 0) st.push('independent');
    if (w.project > 0) st.push('project');
    st.push('test');
    return st;
  }

  function clientModule(db, m, forTeacher) {
    const rf = clone(m.reflection || {});
    const ind = clone(m.independent || {});
    const pr = clone(m.project || {});
    rf.rubric = normalizeRubric('reflection', rf.rubric);
    ind.rubric = normalizeRubric('independent', ind.rubric);
    pr.rubric = normalizeRubric('project', pr.rubric);
    const out = {
      id: m.id,
      courseId: m.courseId,
      order: Number(m.order || 1),
      title: m.title,
      subtitle: m.subtitle || '',
      duration: m.duration || '4 JP',
      kkm: Number(m.kkm || 75),
      cpRef: m.cpRef || '',
      bookRef: m.bookRef || '',
      objectives: m.objectives || [],
      materialHtml: m.materialHtml || '',
      videoUrl: m.videoUrl || '',
      attachmentUrl: m.attachmentUrl || '',
      reflection: rf,
      independent: ind,
      project: pr,
      weights: weightsOf(m),
      pretestMax: Number(m.pretestMax || db.settings.pretestMax || 3),
      finalMax: Number(m.finalMax || db.settings.finalMax || 2),
      published: m.published !== false,
      stages: stagesFor(m)
    };
    if (forTeacher) out.aiRubricNotes = m.aiRubricNotes || '';
    return out;
  }

  function publicInfo(db) {
    const s = db.settings || {};
    const act = db.semesters.find((x) => x.status === 'aktif');
    return {
      portalTitle: s.portalTitle || 'LMS Akidah Akhlak & Fikih',
      schoolName: s.schoolName || 'MAN 1 Musi Banyuasin',
      schoolNpsn: s.schoolNpsn || '10648929',
      schoolAddress: s.schoolAddress || 'Jl. Kol. Wahid Udin No. 570, Sekayu',
      headName: s.headName || 'Muhammad Yamin, S.Pd., M.Pd.',
      teacherName: s.teacherName || 'Pengelola Utama LMS PAI MAN 1 Musi Banyuasin',
      adminEmail: s.adminEmail || PRIMARY_ADMIN_EMAIL,
      senderEmail: s.senderEmail || PRIMARY_ADMIN_EMAIL,
      teacherContact: s.teacherContact || PRIMARY_ADMIN_EMAIL,
      needRegCode: Boolean(norm(s.registrationCode)),
      blockPaste: String(s.blockPaste) !== 'false',
      quickVerifySec: clamp(Number(s.quickVerifySec || 45), 15, 180),
      materialMinSec: clamp(Number(s.materialMinSec ?? 60), 0, 300),
      dummyAccessEnabled: String(s.dummyAccessEnabled) !== 'false',
      activeSemester: act ? act.label : '',
      version: '3.0.0-local'
    };
  }

  function mapelOptions(db, gradeLevel) {
    const seen = {};
    db.courses.forEach((c) => {
      if (String(c.gradeLevel) === String(gradeLevel)) seen[c.subjectCode] = c.subject;
    });
    return Object.keys(seen).map((k) => ({ code: k, name: seen[k] }));
  }

  function studentUser(s) {
    return {
      role: 'siswa',
      id: s.id,
      nama: s.nama,
      email: s.email,
      kelas: s.kelas,
      gradeLevel: String(s.gradeLevel),
      jk: s.jk || 'L',
      nisn: s.nisn || '',
      nism: s.nism || '',
      tempatLahir: s.tempatLahir || '',
      tanggalLahir: s.tanggalLahir || '',
      namaOrtu: s.namaOrtu || '',
      hpOrtu: s.hpOrtu || '',
      alamat: s.alamat || '',
      accountStatus: s.accountStatus || 'aktif',
      backupEmailSentAt: s.backupEmailSentAt || '',
      registeredAt: s.registeredAt || '',
      approvedAt: s.approvedAt || '',
      mapel: Array.isArray(s.mapel) ? s.mapel : [],
      moduleAccessMode: s.moduleAccessMode || 'course_sequential',
      phone: s.phone || '',
      mustCompleteOnboarding: s.mustCompleteOnboarding === true || String(s.mustCompleteOnboarding) === 'true' || s.accountStatus === 'sekali_login'
    };
  }

  function onboardingPayload(db, s) {
    return {
      id: s.id,
      nama: s.nama,
      kelas: s.kelas,
      gradeLevel: String(s.gradeLevel),
      jk: s.jk || 'L',
      nisn: s.nisn || '',
      nisnLocked: Boolean(nz(s.nisn) && String(s.nisn).replace(/\D/g, '').length >= 9),
      nism: s.nism || '',
      email: s.email || '',
      phone: s.phone || '',
      tempatLahir: s.tempatLahir || '',
      tanggalLahir: s.tanggalLahir || '',
      namaOrtu: s.namaOrtu || '',
      hpOrtu: s.hpOrtu || '',
      alamat: s.alamat || '',
      mapelOptions: mapelOptions(db, s.gradeLevel),
      selectedMapel: Array.isArray(s.mapel) && s.mapel.length ? s.mapel : mapelOptions(db, s.gradeLevel).map((m) => m.code)
    };
  }

  function buildBackupPreview(db, sw) {
    const sender = (db.settings && db.settings.senderEmail) || PRIMARY_ADMIN_EMAIL;
    const school = (db.settings && db.settings.schoolName) || 'MAN 1 Musi Banyuasin';
    const mapelLabels = (Array.isArray(sw.mapel) ? sw.mapel : []).map((c) => (c === 'FK' ? 'Fikih' : 'Akidah Akhlak')).join(', ');
    return {
      from: sender,
      to: sw.email,
      subject: `[Backup Data Diri & Akun LMS] ${sw.nama} (${sw.kelas}) - ${school}`,
      waktu: new Date().toLocaleString('id-ID'),
      data: {
        idSiswa: sw.id,
        nama: sw.nama,
        jk: sw.jk === 'P' ? 'Perempuan (P)' : 'Laki-laki (L)',
        kelas: `${sw.kelas} (Tingkat ${sw.gradeLevel})`,
        nisn: sw.nisn || '-',
        nism: sw.nism || '-',
        tempatTanggalLahir: `${sw.tempatLahir || '-'}, ${sw.tanggalLahir || '-'}`,
        emailLogin: sw.email,
        whatsappSiswa: sw.phone || '-',
        namaOrangTua: sw.namaOrtu || '-',
        whatsappOrangTua: sw.hpOrtu || '-',
        alamat: sw.alamat || '-',
        mataPelajaran: mapelLabels || 'Akidah Akhlak'
      }
    };
  }

  function studentModules(db, sw) {
    let mods = db.modules.filter((m) => m.published !== false);
    if (sw.moduleAccessMode === 'specific_modules') {
      const al = Array.isArray(sw.allowedModules) ? sw.allowedModules : [];
      mods = mods.filter((m) => al.includes(m.id));
    } else {
      let actSems = db.semesters.filter((s) => s.status === 'aktif');
      if (!actSems.length && db.semesters.length) actSems = [db.semesters[0]];
      const actIds = actSems.map((s) => s.id);
      const actSlots = new Set(actSems.map((s) => semSlotKey(s)).filter(Boolean));
      const g = String(sw.gradeLevel || '');
      const isTestCls = sw.jenis === 'uji_coba' || norm(sw.kelas).toUpperCase() === 'CEK' || !['10', '11', '12'].includes(g);
      let mapel = Array.isArray(sw.mapel) ? sw.mapel : [];
      if (!mapel.length) mapel = isTestCls ? ['AA', 'FK'] : defaultMapel(g);
      const okCourses = db.courses
        .filter((c) => (actIds.includes(c.semesterId) || actSlots.has(courseSlotKey(c))) && (isTestCls || String(c.gradeLevel) === g) && mapel.includes(c.subjectCode))
        .map((c) => c.id);
      mods = mods.filter((m) => okCourses.includes(m.courseId));
    }
    return mods
      .map((m) => resolveModuleForStudent(db, m, sw))
      .sort((a, b) => (a.courseId === b.courseId ? Number(a.order) - Number(b.order) : a.courseId.localeCompare(b.courseId)));
  }

  function moduleLockedReason(sw, mod, allMods, plist) {
    if (sw.moduleAccessMode === 'specific_modules') return '';
    const same = allMods.filter((m) => m.courseId === mod.courseId);
    const idx = same.findIndex((m) => m.id === mod.id);
    if (idx <= 0) return '';
    const prev = same[idx - 1];
    const pp = plist.find((p) => p.moduleId === prev.id);
    if (pp && pp.integrity && pp.integrity.pendingReview && !pp.integrity.teacherApproved) {
      return `Modul ${prev.order} sedang berstatus Pending Review (Menunggu Verifikasi Guru) akibat catatan integritas.`;
    }
    if (pp && pp.passed) return '';
    return `Selesaikan dan lulus Modul ${prev.order} (Nilai Asli >= KKM ${prev.kkm || 75}) terlebih dahulu.`;
  }

  function stageDone(p, st) {
    if (!p) return false;
    if (st === 'pretest') return Number(p.pretestAttempts || 0) >= 1;
    if (st === 'material') return Boolean(p.materialDoneAt);
    if (st === 'reflection') return Boolean(p.reflectionSubmittedAt);
    if (st === 'independent') return Boolean(p.independentSubmittedAt);
    if (st === 'project') return Boolean(p.projectSubmittedAt);
    if (st === 'test') return Number(p.finalAttempts || 0) >= 1;
    return false;
  }

  function requireStage(mod, p, st) {
    const list = stagesFor(mod);
    const idx = list.indexOf(st);
    if (idx < 0) throw new Error('Tahap tidak aktif pada modul ini.');
    for (let i = 0; i < idx; i++) {
      if (!stageDone(p, list[i])) throw new Error('Selesaikan tahap sebelumnya terlebih dahulu.');
    }
  }

  function getOrCreateProgress(db, sw, mod) {
    const id = `${sw.id}|${mod.id}`;
    let p = db.progress.find((x) => x.id === id);
    if (!p) {
      p = {
        id,
        siswaId: sw.id,
        studentName: sw.nama,
        studentClass: sw.kelas,
        courseId: mod.courseId,
        moduleId: mod.id,
        pretestAttempts: 0,
        pretestBest: null,
        pretestDoneAt: '',
        materialDoneAt: '',
        reflectionText: '',
        reflectionSelf: {},
        reflectionSubmittedAt: '',
        reflectionLevels: {},
        reflectionScore: null,
        reflectionFeedback: '',
        independentText: '',
        independentSelf: {},
        independentFileName: '',
        independentFileUrl: '',
        independentSubmittedAt: '',
        independentLevels: {},
        independentScore: null,
        independentFeedback: '',
        projectText: '',
        projectSelf: {},
        projectFileName: '',
        projectFileUrl: '',
        projectSubmittedAt: '',
        projectLevels: {},
        projectScore: null,
        projectFeedback: '',
        finalAttempts: 0,
        finalBest: null,
        finalDoneAt: '',
        aiGradedAt: '',
        totalScore: null,
        predicate: '',
        overallSummary: '',
        strengths: [],
        improvements: [],
        integrityFlag: false,
        gradedBy: '',
        passed: false,
        teacherNote: '',
        updatedAt: nowIso()
      };
      db.progress.push(p);
    }
    return p;
  }

  function levelsToScore(rubric, levels) {
    let tw = 0, sum = 0;
    rubric.forEach((c) => {
      const lv = String((levels && levels[c.key]) || '');
      if (!LEVEL_POINTS[lv]) return;
      tw += Number(c.weight || 0);
      sum += Number(c.weight || 0) * LEVEL_POINTS[lv];
    });
    return tw ? Math.round(sum / tw) : null;
  }

  function predicateOf(s) {
    return s >= 90 ? 'A (Sangat Baik)' : s >= 80 ? 'B (Baik)' : s >= 70 ? 'C (Cukup)' : 'D (Perlu Penguatan)';
  }

  function applyTotals(mod, p, gradedBy) {
    const w = weightsOf(mod);
    const parts = [
      ['reflection', p.reflectionScore],
      ['independent', p.independentScore],
      ['project', p.projectScore],
      ['test', p.finalBest]
    ];
    let tw = 0, sum = 0, missing = false;
    parts.forEach(([k, val]) => {
      if (w[k] <= 0) return;
      if (val === null || val === undefined || val === '' || isNaN(Number(val))) {
        missing = true;
        return;
      }
      tw += w[k];
      sum += w[k] * Number(val);
    });
    if (missing || !tw) {
      p.totalScore = null;
      p.predicate = '';
      p.passed = false;
      return;
    }
    const tot = Math.round(sum / tw);
    p.totalScore = tot;
    if (gradedBy) p.gradedBy = gradedBy;
    const ig = recomputeIntegritySummary(p);
    const effScore = (ig && ig.flagged && ig.authenticScore != null) ? Number(ig.authenticScore) : tot;
    p.predicate = predicateOf(effScore);
    p.passed = !ig.pendingReview && effScore >= Number(mod.kkm || 75);
  }

  async function evaluateModuleLocal(db, sw, mod, p) {
    const apiKey = norm(db.demoGeminiApiKey);
    const w = weightsOf(mod);
    const skippedKinds = [];
    ['reflection', 'independent', 'project'].forEach((k) => {
      if (isSkippedStamp(p[k + 'SubmittedAt'])) {
        skippedKinds.push(k);
        p[k + 'Score'] = 0;
        p[k + 'Levels'] = {};
        p[k + 'Feedback'] = 'Tahap ini dilewati oleh siswa. Nilai komponen disesuaikan menjadi 0.';
      }
    });
    const kinds = ['reflection', 'independent', 'project'].filter((k) => w[k] > 0 && p[k + 'SubmittedAt'] && !isSkippedStamp(p[k + 'SubmittedAt']));

    if (apiKey && kinds.length) {
      try {
        const model = db.settings.geminiModel || 'gemini-2.5-flash';
        const plainMat = String(mod.materialHtml || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        const lines = [
          'Anda adalah Asesor PAI (Akidah Akhlak & Fikih) di MAN 1 Musi Banyuasin.',
          'Nilai jawaban siswa berdasarkan RUBRIK serta perhatikan KESUNGGUHAN dan NIAT BELAJAR siswa (kejujuran bahasa sendiri, pemahaman inti, bukan semata panjang tulisan; batas minimal 20 kata).',
          'Jangan menulis ulang jawaban jadi; berikan umpan balik analitis yang memotivasi + 2 pertanyaan penuntun (guidingQuestions).',
          `Modul: ${mod.title} | Kelas: ${sw.kelas}`,
          `Tahap yang dilewati siswa: ${skippedKinds.length ? skippedKinds.join(', ') : 'Tidak ada (mengerjakan seluruh tahap dengan sungguh-sungguh)'}`,
          `Ringkasan Materi: ${plainMat.substring(0, 2400)}`,
          `Catatan Asesor: ${mod.aiRubricNotes || '-'}`,
          ''
        ];
        kinds.forEach((k) => {
          const cfg = mod[k] || {};
          const rb = normalizeRubric(k, cfg.rubric);
          lines.push(`=== ${k.toUpperCase()} ===`);
          lines.push(`Instruksi: ${k === 'independent' ? 'Jelaskan apa saja yang telah Anda pelajari dalam modul ini dengan bahasa sendiri (min. 20 kata).' : cfg.prompt}`);
          lines.push('Rubrik:\n' + rb.map((c) => `${c.key} (${c.name}, ${c.weight}%): 4=${c.levels['4']} | 3=${c.levels['3']} | 2=${c.levels['2']} | 1=${c.levels['1']}`).join('\n'));
          lines.push(`Penilaian Diri Siswa: ${JSON.stringify(p[k + 'Self'] || {})}`);
          lines.push(`Jawaban Siswa (${wordCount(p[k + 'Text'])} kata): ${p[k + 'Text'] || '(kosong)'}`);
        });
        const sample = {};
        kinds.forEach((k) => {
          sample[k] = { levels: { c1: 3, c2: 3, c3: 3, c4: 3 }, feedback: 'umpan balik rubrik & kesungguhan', guidingQuestions: ['pertanyaan 1', 'pertanyaan 2'] };
        });
        sample.overallSummary = 'ringkasan 2 kalimat mencakup kesungguhan dan capaian siswa';
        sample.strengths = ['kekuatan 1', 'kekuatan 2'];
        sample.improvements = ['saran 1', 'saran 2'];
        sample.integrityFlag = false;
        lines.push('Keluarkan JSON murni: ' + JSON.stringify(sample));

        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: lines.join('\n') }] }],
              generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
            })
          }
        );
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const data = await resp.json();
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        const ai = JSON.parse(txt.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());

        kinds.forEach((k) => {
          const comp = ai[k] || {};
          const lv = {};
          ['c1', 'c2', 'c3', 'c4'].forEach((c) => {
            const v = Math.round(Number(comp.levels?.[c]));
            lv[c] = v >= 1 && v <= 4 ? v : 2;
          });
          p[k + 'Levels'] = lv;
          const rb = normalizeRubric(k, (mod[k] || {}).rubric);
          p[k + 'Score'] = levelsToScore(rb, lv);
          const qs = Array.isArray(comp.guidingQuestions) ? comp.guidingQuestions : [];
          p[k + 'Feedback'] = (comp.feedback || '') + (qs.length ? '\n\nPertanyaan penuntun:\n- ' + qs.join('\n- ') : '');
        });
        p.overallSummary = ai.overallSummary || '';
        p.strengths = Array.isArray(ai.strengths) ? ai.strengths : [];
        p.improvements = Array.isArray(ai.improvements) ? ai.improvements : [];
        p.integrityFlag = Boolean(ai.integrityFlag);
        p.aiGradedAt = nowIso();
        applyTotals(mod, p, 'AI Asesor (Gemini Rubrik & Kesungguhan)');
        return { warning: null };
      } catch (err) {
        // Fallback ke rubrik heuristik
      }
    }

    // Penilaian Rubrik Heuristik Berbasis Kesungguhan & Niat (tanpa API Key)
    const plain = String(mod.materialHtml || '').replace(/<[^>]*>/g, ' ').toLowerCase();
    const tokens = Array.from(new Set(plain.match(/[a-z]{6,}/g) || [])).slice(0, 45);
    kinds.forEach((k) => {
      const cfg = mod[k] || {};
      const rb = normalizeRubric(k, cfg.rubric);
      const txt = String(p[k + 'Text'] || '');
      const wc = wordCount(txt);
      const minW = 20;
      const hasFile = k !== 'reflection' && Boolean(p[k + 'FileName']);
      const low = txt.toLowerCase();
      const hits = tokens.filter((t) => low.includes(t)).length;
      const personal = /(saya|aku|kami|belajar|memahami|pelajari|di kelas|di rumah|madrasah|sekayu|muba|orang tua|guru|teman|pengalaman|niat|amal)/i.test(txt);
      const earnest = wc >= 55 && hits >= 3 ? 4 : wc >= 35 && hits >= 2 ? 3 : wc >= minW || hasFile ? 2 : 1;
      const lv = {
        c1: clamp((hits >= 4 ? earnest : Math.min(earnest, 2)) + (hits >= 7 && wc >= 45 ? 1 : 0), 1, 4),
        c2: clamp(personal && wc >= 30 ? earnest : Math.max(1, earnest - 1), 1, 4),
        c3: clamp(wc >= 40 && hits >= 2 ? earnest : Math.max(1, earnest - 1), 1, 4),
        c4: clamp(hasFile || (wc >= 30 && personal) ? earnest : Math.min(2, earnest), 1, 4)
      };
      p[k + 'Levels'] = lv;
      p[k + 'Score'] = levelsToScore(rb, lv);
      p[k + 'Feedback'] =
        `Penilaian berbasis kesungguhan & niat belajar (${wc} kata, ${hits} kata kunci materi). Apresiasi atas usaha menjelaskan dengan bahasa sendiri.\n\nPertanyaan penuntun:\n- Poin terpenting apa dari modul ini yang paling ingin Anda amalkan minggu ini?`;
    });
    const skipNote = skippedKinds.length
      ? ` Catatan: tahap ${skippedKinds.map((x) => (x === 'reflection' ? 'Refleksi' : x === 'independent' ? 'Tugas Mandiri' : 'Proyek')).join(' & ')} dilewati sehingga nilai akhir disesuaikan.`
      : ' Seluruh tahap diselesaikan dengan penuh kesungguhan.';
    p.overallSummary =
      'Rekap Nilai Akhir Modul dihitung dari kesungguhan & niat belajar pada tugas modul serta hasil Tes Akhir.' + skipNote;
    p.strengths = skippedKinds.length
      ? ['Menyelesaikan evaluasi akhir modul', 'Dapat kembali melengkapi tahap yang dilewati untuk meningkatkan nilai']
      : ['Menunjukkan kesungguhan dan niat belajar dengan menyelesaikan seluruh tahap modul', 'Mampu menjelaskan pemahaman materi dengan bahasa sendiri'];
    p.improvements = [
      'Terus asah pemahaman melalui menu Latihan Mandiri kapan saja',
      'Kaitkan konsep yang dipelajari dengan pengamalan sehari-hari'
    ];
    p.aiGradedAt = nowIso();
    applyTotals(mod, p, 'Asesor AI (Rubrik & Kesungguhan)');
    return { warning: null };
  }

  // SHA-256 murni JS (sinkron) untuk obfuskasi & verifikasi hash kunci jawaban di sisi klien
  function sha256Hex(ascii) {
    const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
    const maxWord = Math.pow(2, 32);
    const words = [];
    const s = unescape(encodeURIComponent(String(ascii || '')));
    const bitLen = s.length * 8;
    const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const k = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const msg = s + '\x80';
    for (let i = 0; i < msg.length; i++) words[i >> 2] |= msg.charCodeAt(i) << ((3 - (i % 4)) * 8);
    while ((words.length % 16) !== 14) words.push(0);
    words.push((bitLen / maxWord) | 0);
    words.push(bitLen | 0);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      let [a, b, c, d, e, f, g, h] = hash;
      for (let i = 0; i < 64; i++) {
        if (i >= 16) {
          const w15 = w[i - 15], w2 = w[i - 2];
          w[i] = (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0;
        }
        const t1 = (h + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0;
        const t2 = ((rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      hash[0] = (hash[0] + a) | 0; hash[1] = (hash[1] + b) | 0; hash[2] = (hash[2] + c) | 0; hash[3] = (hash[3] + d) | 0;
      hash[4] = (hash[4] + e) | 0; hash[5] = (hash[5] + f) | 0; hash[6] = (hash[6] + g) | 0; hash[7] = (hash[7] + h) | 0;
    }
    return hash.map((v) => ('00000000' + (v >>> 0).toString(16)).slice(-8)).join('');
  }

  function hashOptionChoice(qid, optId) {
    return sha256Hex(`MAN1MUBA_SALT_2026|${qid}|${String(optId || '').toUpperCase()}`);
  }

  function scoreQuestion(q, chosen) {
    const key = Array.isArray(q.answer) ? q.answer : [];
    const keyHashes = Array.isArray(q.answerHashes) && q.answerHashes.length
      ? q.answerHashes
      : key.map((opt) => hashOptionChoice(q.id, opt));
    const uniq = Array.from(new Set(Array.isArray(chosen) ? chosen : []));
    const chosenHashes = uniq.map((opt) => hashOptionChoice(q.id, opt));
    if (q.qType === 'pg') return chosenHashes.length === 1 && chosenHashes[0] === keyHashes[0] ? 1 : 0;
    const good = chosenHashes.filter((h) => keyHashes.includes(h)).length;
    const bad = chosenHashes.length - good;
    return clamp((good - bad) / (keyHashes.length || 1), 0, 1);
  }

  function addHistory(db, siswaId, aksi, dari, ke, oleh, catatan) {
    db.riwayat.unshift({
      id: uid('H'),
      siswaId,
      waktu: nowIso(),
      aksi,
      dari: dari || '',
      ke: ke || '',
      oleh: oleh || 'sistem',
      catatan: catatan || ''
    });
  }

  window.DemoBackend = {
    resetLocalDb() {
      localStorage.removeItem(STORAGE_KEY);
    },

    async dispatch(action, b) {
      const db = loadDb();
      try {
        switch (action) {
          case 'ping':
            return { ok: true, version: '3.0.0-local', info: publicInfo(db) };

          case 'classes': {
            const seen = {};
            db.siswa.forEach((s) => {
              if (s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba' && s.jenis !== 'dummy' && s.kelas) {
                seen[s.kelas] = String(s.gradeLevel);
              }
            });
            const list = Object.keys(seen).sort((a, c) =>
              seen[a] === seen[c] ? a.localeCompare(c) : Number(seen[a]) - Number(seen[c])
            );
            return { ok: true, classes: list.map((k) => ({ kelas: k, gradeLevel: seen[k] })) };
          }

          case 'roster': {
            if (!b.forOneTime) {
              const need = norm(db.settings.registrationCode);
              if (need && norm(b.kode).toLowerCase() !== need.toLowerCase()) {
                throw new Error('Kode pendaftaran tidak sesuai. Hubungi pengelola.');
              }
            }
            const kelas = norm(b.kelas);
            if (!kelas) throw new Error('Pilih kelas terlebih dahulu.');
            const list = db.siswa
              .filter((s) => s.kelas === kelas && s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba' && s.jenis !== 'dummy')
              .sort((a, c) => a.nama.localeCompare(c.nama))
              .map((s) => ({
                id: s.id,
                nama: s.nama,
                jk: s.jk,
                state: s.accountStatus,
                hasOneTime: s.accountStatus === 'sekali_login' && Boolean(s.oneTimeCodeHash),
                needNisn: !norm(s.nisn),
                gradeLevel: String(s.gradeLevel)
              }));
            const grade = list.length ? list[0].gradeLevel : '';
            return { ok: true, students: list, mapelOptions: grade ? mapelOptions(db, grade) : [] };
          }

          case 'register': {
            const need = norm(db.settings.registrationCode);
            if (need && norm(b.kode).toLowerCase() !== need.toLowerCase()) {
              throw new Error('Kode pendaftaran salah.');
            }
            const sw = db.siswa.find((s) => s.id === norm(b.siswaId) && s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba' && s.jenis !== 'dummy');
            if (!sw) throw new Error('Data siswa tidak ditemukan di daftar resmi. Hubungi guru mapel.');
            if (sw.accountStatus !== 'belum_daftar') {
              throw new Error(
                sw.accountStatus === 'menunggu'
                  ? 'Pendaftaran untuk nama ini sudah masuk dan sedang menunggu persetujuan Guru.'
                  : 'Nama siswa ini sudah memiliki akun terdaftar. Untuk perubahan email atau kendala akun, silakan gunakan formulir Hubungi Guru Mapel.'
              );
            }
            const email = norm(b.email).toLowerCase();
            if (!isEmail(email)) throw new Error('Format email pribadi tidak valid.');
            const pw = String(b.password || '');
            if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
              throw new Error('Password minimal 8 karakter dan wajib mengandung huruf serta angka.');
            }
            if (pw !== String(b.password2 || pw)) throw new Error('Konfirmasi password tidak cocok.');
            const phone = norm(b.phone).replace(/[^\d+]/g, '');
            if (phone.length < 9) throw new Error('Nomor WhatsApp / HP aktif minimal 9 digit.');

            const emailUsed =
              db.siswa.some((s) => s.id !== sw.id && norm(s.email).toLowerCase() === email) ||
              db.guru.some((g) => norm(g.email).toLowerCase() === email);
            if (emailUsed) {
              throw new Error('Email ini sudah terdaftar pada akun lain (data ganda ditolak). Gunakan email pribadi Anda sendiri.');
            }

            const typed = nz(b.nisn);
            if (typed.length < 8) throw new Error('NISN wajib diisi dengan benar (cek kartu pelajar/rapor).');
            const flags = [];
            const onFile = nz(sw.nisn);
            if (onFile) {
              if (typed !== onFile) {
                throw new Error('NISN yang Anda masukkan tidak cocok dengan data resmi madrasah. Periksa kembali atau hubungi Guru Mapel.');
              }
              if (db.siswa.some((s) => s.id !== sw.id && nz(s.nisn) === onFile)) flags.push('nisn_ganda_di_data');
            } else {
              if (db.siswa.some((s) => s.id !== sw.id && nz(s.nisn) === typed)) {
                throw new Error('NISN tersebut sudah tercatat milik siswa lain. Hubungi Guru Mapel.');
              }
              flags.push('nisn_diisi_siswa');
              sw.nisn = String(b.nisn).replace(/\D/g, '');
            }

            const opts = mapelOptions(db, sw.gradeLevel).map((o) => o.code);
            const mapel = (Array.isArray(b.mapel) ? b.mapel : []).filter((m) => opts.includes(m));
            if (!mapel.length) throw new Error('Pilih minimal satu mata pelajaran.');

            sw.email = email;
            sw.phone = phone;
            sw.passwordHash = await hashPw(pw, sw.id);
            sw.accountStatus = 'menunggu';
            sw.mapel = mapel;
            sw.registeredAt = nowIso();
            sw.flags = flags;
            sw.rejectReason = '';
            sw.updatedAt = nowIso();
            addHistory(db, sw.id, 'registrasi', '', email, sw.nama, flags.join(','));
            saveDb(db);
            return {
              ok: true,
              status: 'menunggu',
              message: 'Registrasi berhasil dikirim! Akun Anda berstatus MENUNGGU PERSETUJUAN (APPROVAL) Guru Mapel sebelum dapat digunakan masuk.'
            };
          }

          case 'contact': {
            const tipe = ['siswa_baru', 'ganti_email', 'lupa_password', 'lainnya'].includes(b.tipe) ? b.tipe : 'lainnya';
            const nama = norm(b.nama);
            const pesan = norm(b.pesan);
            const email = norm(b.email).toLowerCase();
            if (!nama || !pesan) throw new Error('Nama lengkap dan keterangan wajib diisi.');
            if (email && !isEmail(email)) throw new Error('Format email tidak valid.');
            db.requests.unshift({
              id: uid('R'),
              tipe,
              nama,
              kelas: norm(b.kelas),
              nisn: nz(b.nisn),
              email,
              pesan,
              status: 'baru',
              catatanGuru: '',
              createdAt: nowIso(),
              handledAt: ''
            });
            saveDb(db);
            return { ok: true, message: 'Permohonan konfirmasi berhasil dikirim ke Portal Guru Mapel.' };
          }

          case 'login': {
            const identifier = norm(b.email);
            const pw = String(b.password || '');
            if (!identifier || !pw) throw new Error('Identitas akun dan kata sandi wajib diisi.');

            const g = db.guru.find((x) => sameEmail(x.email, identifier));
            if (g) {
              const h = await hashPw(pw, g.id);
              if (g.active === false || g.passwordHash !== h) throw new Error('Email atau kata sandi pengelola salah.');
              return {
                ok: true,
                token: makeToken(g.id, 'guru'),
                user: { role: 'guru', isPrimaryAdmin: true, id: g.id, nama: g.nama, email: PRIMARY_ADMIN_EMAIL }
              };
            }

            const s = db.siswa.find((x) => (norm(x.email) && sameEmail(x.email, identifier)) || String(x.id).toUpperCase() === identifier.toUpperCase());
            if (s && s.accountStatus === 'sekali_login' && s.oneTimeCodeHash) {
              const clean = cleanOtp(pw);
              if (clean && s.oneTimeCodeHash === (await hashPw(clean, s.id + ':OTP'))) {
                s.oneTimeCodePlain = '';
                s.oneTimeCodeHash = '';
                s.oneTimeUsedAt = nowIso();
                s.mustCompleteOnboarding = true;
                s.updatedAt = nowIso();
                addHistory(db, s.id, 'login_sekali_pakai', 'sekali_login', 'mengisi_data_diri', s.nama, 'Kode sekali login dipakai & dihanguskan');
                saveDb(db);
                return { ok: true, token: makeToken(s.id, 'siswa'), mustCompleteOnboarding: true, user: studentUser(s), onboardingProfile: onboardingPayload(db, s) };
              }
            }

            if (!s || !s.passwordHash || s.passwordHash !== (await hashPw(pw, s.id))) {
              throw new Error('Email atau kata sandi salah. Bila Anda menggunakan Kode Akses Sekali Login, pilih tab "Akses Sekali Login".');
            }
            if (s.jenis === 'dummy' && String((db.settings || {}).dummyAccessEnabled) === 'false') {
              throw new Error('Akses kelas simulasi dummy (X.DUMMY) sedang dinonaktifkan oleh Guru Mapel.');
            }
            if (s.accountStatus === 'menunggu') {
              throw new Error('Akun Anda masih MENUNGGU PERSETUJUAN (Approve) dari Pengelola Utama.');
            }
            if (s.accountStatus === 'ditolak') {
              throw new Error('Pendaftaran akun ditolak' + (s.rejectReason ? ': ' + s.rejectReason : '') + '. Hubungi Pengelola.');
            }
            if (s.mustCompleteOnboarding === true || String(s.mustCompleteOnboarding) === 'true' || s.accountStatus === 'sekali_login') {
              return { ok: true, token: makeToken(s.id, 'siswa'), mustCompleteOnboarding: true, user: studentUser(s), onboardingProfile: onboardingPayload(db, s) };
            }
            if (s.accountStatus !== 'aktif' || s.statusSiswa !== 'aktif') {
              throw new Error('Akun tidak aktif. Hubungi Pengelola Utama.');
            }
            return { ok: true, token: makeToken(s.id, 'siswa'), user: studentUser(s) };
          }

          case 'oneTimeLogin': {
            const siswaId = norm(b.siswaId);
            const rawCode = cleanOtp(b.code);
            if (!rawCode || rawCode.length < 6) throw new Error('Masukkan Kode Akses Sekali Login yang valid.');
            let s = null;
            if (siswaId) {
              s = db.siswa.find((x) => x.id === siswaId);
            } else {
              for (const cand of db.siswa) {
                if (cand.accountStatus === 'sekali_login' && cand.oneTimeCodeHash) {
                  if (cand.oneTimeCodeHash === (await hashPw(rawCode, cand.id + ':OTP'))) {
                    s = cand;
                    break;
                  }
                }
              }
            }
            if (!s || s.statusSiswa !== 'aktif') throw new Error('Data siswa tidak ditemukan.');
            if (s.oneTimeUsedAt && s.accountStatus === 'aktif' && !s.mustCompleteOnboarding) {
              throw new Error('Kode Akses Sekali Login ini SUDAH PERNAH DIGUNAKAN dan tidak berlaku lagi. Silakan masuk dengan Email Pribadi & Kata Sandi Baru Anda.');
            }
            if (s.accountStatus !== 'sekali_login' || !s.oneTimeCodeHash) {
              throw new Error('Siswa ini tidak memiliki Kode Sekali Login aktif. Hubungi Pengelola Utama (' + PRIMARY_ADMIN_EMAIL + ').');
            }
            if (s.oneTimeCodeHash !== (await hashPw(rawCode, s.id + ':OTP'))) {
              throw new Error('Kode Akses Sekali Login tidak cocok. Periksa kembali kode Anda.');
            }
            // Hanguskan kode sekali login segera setelah dipakai!
            s.oneTimeCodePlain = '';
            s.oneTimeCodeHash = '';
            s.oneTimeUsedAt = nowIso();
            s.mustCompleteOnboarding = true;
            s.updatedAt = nowIso();
            addHistory(db, s.id, 'login_sekali_pakai', 'sekali_login', 'mengisi_data_diri', s.nama, 'Kode sekali login berhasil dipakai & dihanguskan');
            saveDb(db);
            return {
              ok: true,
              token: makeToken(s.id, 'siswa'),
              mustCompleteOnboarding: true,
              user: studentUser(s),
              onboardingProfile: onboardingPayload(db, s)
            };
          }

          case 'getOnboarding': {
            const actor = requireAuth(db, b.token, 'siswa_onboard');
            return {
              ok: true,
              mustCompleteOnboarding: actor.rec.mustCompleteOnboarding === true || String(actor.rec.mustCompleteOnboarding) === 'true' || actor.rec.accountStatus === 'sekali_login',
              user: studentUser(actor.rec),
              onboardingProfile: onboardingPayload(db, actor.rec)
            };
          }

          case 'completeOnboarding': {
            const actor = requireAuth(db, b.token, 'siswa_onboard');
            const sw = actor.rec;
            const email = norm(b.email).toLowerCase();
            if (!isEmail(email)) throw new Error('Masukkan alamat email pribadi yang aktif dan valid.');
            if (
              db.siswa.some((x) => x.id !== sw.id && sameEmail(x.email, email)) ||
              db.guru.some((g) => sameEmail(g.email, email))
            ) {
              throw new Error('Email ini sudah dipakai oleh akun lain. Gunakan email pribadi Anda sendiri.');
            }
            const pw = String(b.newPassword || '');
            if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
              throw new Error('Kata sandi baru minimal 8 karakter dengan kombinasi huruf dan angka.');
            }
            if (pw !== String(b.newPassword2 || '')) throw new Error('Konfirmasi kata sandi baru tidak cocok.');
            const phone = norm(b.phone).replace(/[^\d+]/g, '');
            if (phone.length < 9) throw new Error('Nomor WhatsApp aktif wajib diisi (minimal 9 digit).');

            if (!nz(sw.nisn)) {
              const typedNisn = String(b.nisn || '').replace(/\D/g, '');
              if (typedNisn.length < 8) throw new Error('NISN (10 digit) wajib dilengkapi.');
              if (db.siswa.some((x) => x.id !== sw.id && nz(x.nisn) === nz(typedNisn))) {
                throw new Error('NISN tersebut sudah tercatat milik siswa lain.');
              }
              sw.nisn = typedNisn;
            }

            const tempatLahir = norm(b.tempatLahir);
            const tanggalLahir = norm(b.tanggalLahir);
            const namaOrtu = norm(b.namaOrtu);
            const hpOrtu = norm(b.hpOrtu).replace(/[^\d+]/g, '');
            const alamat = norm(b.alamat);
            if (!tempatLahir || !tanggalLahir || !namaOrtu || !alamat) {
              throw new Error('Lengkapi Tempat Lahir, Tanggal Lahir, Nama Orang Tua/Wali, dan Alamat Tempat Tinggal.');
            }

            const opts = mapelOptions(db, sw.gradeLevel).map((o) => o.code);
            let mapel = (Array.isArray(b.mapel) ? b.mapel : opts).filter((m) => opts.includes(m));
            if (!mapel.length) mapel = opts;

            if (norm(b.jk)) sw.jk = norm(b.jk).toUpperCase().slice(0, 1);
            sw.email = email;
            sw.phone = phone;
            sw.tempatLahir = tempatLahir;
            sw.tanggalLahir = tanggalLahir;
            sw.namaOrtu = namaOrtu;
            sw.hpOrtu = hpOrtu;
            sw.alamat = alamat;
            sw.mapel = mapel;
            sw.passwordHash = await hashPw(pw, sw.id);
            sw.oneTimeCodePlain = '';
            sw.oneTimeCodeHash = '';
            if (!sw.oneTimeUsedAt) sw.oneTimeUsedAt = nowIso();
            sw.mustCompleteOnboarding = false;
            sw.accountStatus = 'aktif';
            sw.registeredAt = sw.registeredAt || nowIso();
            sw.approvedAt = nowIso();
            sw.approvedBy = PRIMARY_ADMIN_EMAIL + ' (Akses Sekali Login)';
            sw.backupEmailSentAt = nowIso();
            sw.updatedAt = nowIso();

            const preview = buildBackupPreview(db, sw);
            addHistory(db, sw.id, 'aktivasi_data_diri', 'sekali_login', email, sw.nama, 'Backup data diri disiapkan dari ' + PRIMARY_ADMIN_EMAIL);
            saveDb(db);

            return {
              ok: true,
              emailSent: true,
              emailWarning: null,
              backupPreview: preview,
              user: studentUser(sw)
            };
          }

          case 'bootstrap': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const mods = studentModules(db, sw);
            const plist = db.progress.filter((p) => p.siswaId === sw.id);
            const used = {};
            const outMods = mods.map((m) => {
              const cm = clientModule(db, m, false);
              cm.lockReason = moduleLockedReason(sw, m, mods, plist);
              used[m.courseId] = true;
              return cm;
            });
            const outCourses = db.courses
              .filter((c) => used[c.id])
              .sort((a, c) => Number(a.order || 0) - Number(c.order || 0));
            const myRequests = (db.requests || []).filter(
              (r) =>
                (norm(sw.email) && sameEmail(r.email, sw.email)) ||
                (nz(sw.nisn) && nz(r.nisn) === nz(sw.nisn)) ||
                (norm(r.nama).toUpperCase() === norm(sw.nama).toUpperCase() && norm(r.kelas).toUpperCase() === norm(sw.kelas).toUpperCase())
            );
            const practiceHistory = (db.attempts || [])
              .filter((a) => a.siswaId === sw.id && a.testType === 'practice')
              .sort((a, c) => String(c.submittedAt || '').localeCompare(String(a.submittedAt || '')))
              .slice(0, 30);
            return {
              ok: true,
              user: studentUser(sw),
              info: publicInfo(db),
              courses: outCourses,
              modules: outMods,
              progress: plist,
              semesters: db.semesters,
              myRequests,
              practiceHistory,
              activity: (db.studentActivities || []).find((a) => a.siswaId === sw.id) || null
            };
          }

          case 'submitProfileRequest': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const allowedTypes = ['ganti_email', 'ubah_biodata', 'pindah_kelas', 'lupa_password', 'lainnya'];
            const tipe = allowedTypes.includes(b.tipe) ? b.tipe : 'ubah_biodata';
            const pesan = norm(b.pesan);
            const emailBaru = norm(b.emailBaru).toLowerCase();
            if (!pesan) throw new Error('Tuliskan rincian perubahan data akun yang Anda ajukan.');
            if (emailBaru && !isEmail(emailBaru)) throw new Error('Format email baru tidak valid.');
            db.requests.unshift({
              id: uid('R'),
              tipe,
              nama: sw.nama,
              kelas: sw.kelas,
              nisn: nz(sw.nisn),
              email: emailBaru || sw.email || '',
              pesan: (emailBaru ? `[Pengajuan Email Baru: ${emailBaru}] ` : '') + pesan,
              status: 'baru',
              catatanGuru: '',
              createdAt: nowIso(),
              handledAt: ''
            });
            saveDb(db);
            const myRequests = db.requests.filter(
              (r) =>
                (norm(sw.email) && sameEmail(r.email, sw.email)) ||
                (nz(sw.nisn) && nz(r.nisn) === nz(sw.nisn)) ||
                (norm(r.nama).toUpperCase() === norm(sw.nama).toUpperCase() && norm(r.kelas).toUpperCase() === norm(sw.kelas).toUpperCase())
            );
            return { ok: true, message: 'Pengajuan perubahan detail akun telah dikirim ke Portal Guru Mapel.', myRequests };
          }

          case 'skipStage': {
            const actor = requireAuth(db, b.token, 'siswa');
            const kind = b.stage === 'reflection' || b.stage === 'independent' ? b.stage : '';
            if (!kind) throw new Error('Hanya tahap Refleksi dan Tugas Mandiri yang dapat dilewati.');
            const mods = studentModules(db, actor.rec);
            const mod = mods.find((m) => m.id === b.moduleId);
            if (!mod) throw new Error('Modul tidak ditemukan.');
            const p = getOrCreateProgress(db, actor.rec, mod);
            requireStage(mod, p, kind);
            p[kind + 'Text'] = '[DILEWATI OLEH SISWA]';
            p[kind + 'Self'] = {};
            p[kind + 'Levels'] = {};
            p[kind + 'Score'] = 0;
            p[kind + 'Feedback'] =
              kind === 'reflection'
                ? 'Tahap Refleksi dilewati oleh siswa. Nilai komponen disesuaikan menjadi 0 (Anda tetap dapat kembali mengerjakannya kapan saja).'
                : 'Tahap Tugas Mandiri dilewati oleh siswa. Nilai komponen disesuaikan menjadi 0 (Anda tetap dapat kembali mengerjakannya kapan saja).';
            p[kind + 'SubmittedAt'] = 'SKIPPED|' + nowIso();
            p.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, progress: p };
          }

          case 'materialDone': {
            const actor = requireAuth(db, b.token, 'siswa');
            const mods = studentModules(db, actor.rec);
            const mod = mods.find((m) => m.id === b.moduleId);
            if (!mod) throw new Error('Modul tidak ditemukan.');
            const p = getOrCreateProgress(db, actor.rec, mod);
            requireStage(mod, p, 'material');
            if (!p.materialDoneAt) p.materialDoneAt = nowIso();
            p.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, progress: p };
          }

          case 'submitReflection':
          case 'submitIndependent':
          case 'submitProject': {
            const kind = action === 'submitReflection' ? 'reflection' : action === 'submitIndependent' ? 'independent' : 'project';
            const actor = requireAuth(db, b.token, 'siswa');
            const mods = studentModules(db, actor.rec);
            const mod = mods.find((m) => m.id === b.moduleId);
            if (!mod) throw new Error('Modul tidak ditemukan.');
            const p = getOrCreateProgress(db, actor.rec, mod);
            requireStage(mod, p, kind);

            const text = String(b.text || '').trim();
            const cfg = mod[kind] || {};
            const minW = cfg.customMinWords ? Math.max(5, Number(cfg.customMinWords)) : 20;
            if (kind !== 'project' && wordCount(text) < minW) {
              throw new Error(`Jawaban minimal ${minW} kata (saat ini ${wordCount(text)} kata). Jelaskan pemahaman Anda dengan bahasa sendiri.`);
            }
            if (kind === 'project' && wordCount(text) < 20 && !(b.fileData && b.fileData.base64) && !p.projectFileName) {
              throw new Error('Tuliskan penjelasan karya (min. 20 kata) atau unggah berkas karya Anda.');
            }
            if (!b.honesty) throw new Error('Centang pernyataan kejujuran & kemandirian belajar terlebih dahulu.');

            const self = {};
            ['c1', 'c2', 'c3', 'c4'].forEach((c) => {
              const v = Number(b.self && b.self[c]);
              if (!(v >= 1 && v <= 4)) throw new Error('Pilih level penilaian diri (1–4) pada keempat kriteria rubrik.');
              self[c] = Math.round(v);
            });

            p[kind + 'Text'] = text;
            p[kind + 'Self'] = self;
            p[kind + 'Score'] = null;
            p[kind + 'Levels'] = {};
            p[kind + 'Feedback'] = '';
            if (kind !== 'reflection' && b.fileData && b.fileData.fileName) {
              p[kind + 'FileName'] = b.fileData.fileName;
              const course = db.courses.find((c) => c.id === mod.courseId);
              p[kind + 'FileUrl'] =
                b.fileData.base64 && b.fileData.base64.length < 1200000
                  ? `data:${b.fileData.mimeType || 'application/octet-stream'};base64,${b.fileData.base64}`
                  : (course && course.driveFolderUrl) || window.LMS_CONFIG.GANJIL_FOLDER_URL;
            }
            p[kind + 'SubmittedAt'] = nowIso();
            inspectClientTelemetry(db, actor.rec, mod, p, kind, b.telemetry, text);
            p.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, progress: p };
          }

          case 'getTest': {
            const actor = requireAuth(db, b.token, 'siswa');
            const tt = b.testType === 'final' ? 'final' : 'pretest';
            const mods = studentModules(db, actor.rec);
            const mod = mods.find((m) => m.id === b.moduleId);
            if (!mod) throw new Error('Modul tidak ditemukan.');
            const p = getOrCreateProgress(db, actor.rec, mod);
            if (tt === 'final') requireStage(mod, p, 'test');

            const prev = db.attempts.filter((a) => a.siswaId === actor.rec.id && a.moduleId === mod.id && a.testType === tt);
            const max = tt === 'pretest' ? Number(mod.pretestMax || 3) : Number(mod.finalMax || 2);
            if (prev.length >= max) {
              throw new Error(`Kesempatan mengerjakan sudah mencapai batas maksimal (${max}x).`);
            }
            const rawQs = questionsForModule(db, mod.id, tt);
            if (!rawQs.length) throw new Error('Bank soal belum tersedia.');
            const chosenQs = tt === 'final'
              ? pickBalancedQuestions(rawQs, clamp(Number(b.questionCount || 30), 10, Math.min(30, rawQs.length)))
              : rawQs;
            const qs = chosenQs.map((q) => ({
              id: q.id,
              type: q.qType,
              text: q.text,
              options: tt === 'final' ? shuffleArr(q.options || []) : (q.options || []),
              topic: q.topic
            }));
            const finalQs = tt === 'final' ? shuffleArr(qs) : qs;
            const eff = tt === 'final' ? calcEffortFactor(finalQs.length) : 1;
            return {
              ok: true,
              testType: tt,
              attemptNo: prev.length + 1,
              maxAttempts: max,
              questionCount: finalQs.length,
              effortFactor: eff,
              effortLabel: effortLabelOf(finalQs.length),
              questions: finalQs,
              notice:
                tt === 'pretest'
                  ? 'PERINGATAN PRE-TEST: Pre-test ini hanya untuk memetakan kesiapan awal (maksimal 3x) dan SAMA SEKALI TIDAK BERPENGARUH terhadap Nilai Akhir Modul. Kerjakan jujur tanpa bantuan AI.'
                  : `TES AKHIR MODUL (${finalQs.length} SOAL — ${effortLabelOf(finalQs.length)}): Soal & opsi diacak unik untuk Anda dan dilindungi mode Anti-OCR.`
            };
          }

          case 'submitTest': {
            const actor = requireAuth(db, b.token, 'siswa');
            const tt = b.testType === 'final' ? 'final' : 'pretest';
            const mods = studentModules(db, actor.rec);
            const mod = mods.find((m) => m.id === b.moduleId);
            if (!mod) throw new Error('Modul tidak ditemukan.');
            const p = getOrCreateProgress(db, actor.rec, mod);
            if (tt === 'final') requireStage(mod, p, 'test');

            const prev = db.attempts.filter((a) => a.siswaId === actor.rec.id && a.moduleId === mod.id && a.testType === tt);
            const max = tt === 'pretest' ? Number(mod.pretestMax || 3) : Number(mod.finalMax || 2);
            if (prev.length >= max) throw new Error('Kesempatan mengerjakan sudah habis.');

            let qs = questionsForModule(db, mod.id, tt);
            if (tt === 'final' && Array.isArray(b.questionIds) && b.questionIds.length >= 10) {
              const idSet = new Set(b.questionIds);
              const sub = qs.filter((q) => idSet.has(q.id));
              if (sub.length >= 10) qs = sub;
            }
            const ans = b.answers || {};
            let sum = 0, correctFull = 0;
            const perTopic = {}, review = [];
            qs.forEach((q) => {
              const pt = scoreQuestion(q, ans[q.id]);
              sum += pt;
              if (pt === 1) correctFull++;
              const t = q.topic || 'Umum';
              perTopic[t] = perTopic[t] || { benar: 0, total: 0 };
              perTopic[t].total++;
              perTopic[t].benar += pt;
              review.push({ id: q.id, point: pt, chosen: ans[q.id] || [], answer: q.answer, explanation: q.explanation });
            });
            const rawScore = Math.round((sum / (qs.length || 1)) * 100);
            const effortFactor = tt === 'final' ? calcEffortFactor(qs.length) : 1;
            const score = tt === 'final' ? Math.round(rawScore * effortFactor) : rawScore;
            const no = prev.length + 1;
            db.attempts.push({
              id: `${actor.rec.id}|${mod.id}|${tt}|${no}`,
              siswaId: actor.rec.id,
              moduleId: mod.id,
              testType: tt,
              attemptNo: no,
              answers: ans,
              score,
              rawScore,
              effortFactor,
              correct: correctFull,
              total: qs.length,
              submittedAt: nowIso()
            });

            const res = {
              ok: true,
              testType: tt,
              attemptNo: no,
              maxAttempts: max,
              score,
              rawScore,
              effortFactor,
              effortLabel: effortLabelOf(qs.length),
              correct: correctFull,
              total: qs.length,
              topics: Object.keys(perTopic).map((k) => ({
                topic: k,
                benar: Math.round(perTopic[k].benar * 10) / 10,
                total: perTopic[k].total
              }))
            };

            if (tt === 'pretest') {
              p.pretestAttempts = no;
              p.pretestBest = Math.max(Number(p.pretestBest || 0), score);
              if (!p.pretestDoneAt) p.pretestDoneAt = nowIso();
              p.updatedAt = nowIso();
              if (no >= max) res.reveal = review;
              saveDb(db);
              res.progress = p;
              return res;
            }

            p.finalAttempts = no;
            p.finalBest = Math.max(Number(p.finalBest || 0), score);
            p.finalDoneAt = nowIso();
            p.finalQuestionCount = qs.length;
            inspectClientTelemetry(db, actor.rec, mod, p, 'final', { ...(b.telemetry || {}), questionCount: qs.length }, '');
            inspectQuizCollusion(db, actor.rec, mod, p, ans);
            const ev = await evaluateModuleLocal(db, actor.rec, mod, p);
            p.updatedAt = nowIso();
            saveDb(db);
            res.progress = p;
            res.aiWarning = ev.warning;
            res.verifyPrompt = {
              topic: (res.topics && res.topics[0] && res.topics[0].topic) || mod.title,
              moduleTitle: mod.title
            };
            return res;
          }

          case 'submitQuickVerify': {
            const actor = requireAuth(db, b.token, 'siswa');
            const mods = studentModules(db, actor.rec);
            const mod = mods.find((m) => m.id === b.moduleId);
            if (!mod) throw new Error('Modul tidak ditemukan.');
            const p = getOrCreateProgress(db, actor.rec, mod);
            const txt = norm(b.text);
            const timedOut = Boolean(b.timedOut);
            const skipped = Boolean(b.skipped);
            const wc = wordCount(txt);
            const tel = b.telemetry || {};
            inspectClientTelemetry(db, actor.rec, mod, p, 'verifikasi_kilat', tel, txt);
            if (timedOut || skipped || wc < 6) {
              pushIntegrityFlag(
                p,
                'QUICK_VERIFY_FAIL',
                'verifikasi_kilat',
                'berat',
                25,
                timedOut
                  ? 'Gagal menyelesaikan Verifikasi Pemahaman Kilat (30 detik habis) pasca-tes. Indikasi tidak memahami jawaban sendiri / bantuan kamera AI eksternal.'
                  : 'Verifikasi Pemahaman Kilat dilewati atau jawaban terlalu singkat (< 6 kata). Indikasi tidak memahami jawaban sendiri.'
              );
            } else {
              const ig = ensureIntegrityObj(p);
              ig.quickVerifyText = txt;
              ig.quickVerifyPassed = true;
              recomputeIntegritySummary(p);
            }
            p.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, progress: p };
          }

          case 'getPractice': {
            const actor = requireAuth(db, b.token, 'siswa');
            const mods = studentModules(db, actor.rec);
            let targetModIds = mods.map((m) => m.id);
            if (b.moduleId && b.moduleId !== 'all') {
              targetModIds = targetModIds.filter((id) => id === b.moduleId);
            } else if (b.courseId && b.courseId !== 'all') {
              targetModIds = mods.filter((m) => m.courseId === b.courseId).map((m) => m.id);
            }
            const baseIds = new Set(targetModIds.map(baseModuleIdOf));
            const pool = db.questions.filter((q) => (targetModIds.includes(q.moduleId) || baseIds.has(q.moduleId)) && matchesStudentChannel(q, ''));
            if (!pool.length) throw new Error('Bank soal latihan belum tersedia untuk pilihan ini.');
            const count = clamp(Number(b.count || 10), 5, Math.min(30, pool.length));
            const picked = shuffleArr(pool).slice(0, count).map((q) => ({
              id: q.id,
              moduleId: q.moduleId,
              type: q.qType,
              text: q.text,
              options: q.options,
              topic: q.topic
            }));
            return { ok: true, questions: picked, totalAvailable: pool.length };
          }

          case 'submitPractice': {
            const actor = requireAuth(db, b.token, 'siswa');
            const qIds = Array.isArray(b.questionIds) ? b.questionIds : [];
            const ans = b.answers || {};
            const qMap = {};
            db.questions.forEach((q) => { qMap[q.id] = q; });
            const qs = qIds.map((id) => qMap[id]).filter(Boolean);
            if (!qs.length) throw new Error('Data soal latihan tidak ditemukan.');
            let sum = 0, correctFull = 0;
            const perTopic = {}, review = [];
            qs.forEach((q) => {
              const pt = scoreQuestion(q, ans[q.id]);
              sum += pt;
              if (pt === 1) correctFull++;
              const t = q.topic || 'Umum';
              perTopic[t] = perTopic[t] || { benar: 0, total: 0 };
              perTopic[t].total++;
              perTopic[t].benar += pt;
              review.push({
                id: q.id,
                type: q.qType,
                text: q.text,
                options: q.options,
                topic: t,
                point: pt,
                chosen: ans[q.id] || [],
                answer: q.answer,
                explanation: q.explanation
              });
            });
            const score = Math.round((sum / qs.length) * 100);
            const rec = {
              id: uid('PR'),
              siswaId: actor.rec.id,
              moduleId: norm(b.label) || 'Latihan Campuran',
              testType: 'practice',
              attemptNo: 1,
              score,
              correct: correctFull,
              total: qs.length,
              submittedAt: nowIso()
            };
            db.attempts.push(rec);
            saveDb(db);
            const practiceHistory = db.attempts
              .filter((a) => a.siswaId === actor.rec.id && a.testType === 'practice')
              .sort((a, c) => String(c.submittedAt || '').localeCompare(String(a.submittedAt || '')))
              .slice(0, 30);
            return {
              ok: true,
              score,
              correct: correctFull,
              total: qs.length,
              label: rec.moduleId,
              topics: Object.keys(perTopic).map((k) => ({
                topic: k,
                benar: Math.round(perTopic[k].benar * 10) / 10,
                total: perTopic[k].total
              })),
              review,
              practiceHistory
            };
          }

          /* ======================= PORTAL GURU ======================= */
          case 'activity_ping': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            if (!Array.isArray(db.studentActivities)) db.studentActivities = [];
            let cur = db.studentActivities.find((x) => x.siswaId === sw.id);
            const now = nowIso();
            const flags = cur && Array.isArray(cur.autoClickFlags) ? cur.autoClickFlags.slice() : [];
            if (Array.isArray(b.flags)) {
              b.flags.forEach((f) => {
                const s = norm(f);
                if (s && !flags.includes(s)) flags.push(s);
              });
            }
            const rec = {
              siswaId: sw.id,
              studentName: sw.nama,
              kelas: sw.kelas,
              totalActiveSec: (cur ? Number(cur.totalActiveSec || 0) : 0) + clamp(Number(b.deltaTotalSec || 0), 0, 300),
              validActiveSec: (cur ? Number(cur.validActiveSec || 0) : 0) + clamp(Number(b.deltaValidSec || 0), 0, 300),
              sessionCount: (cur ? Number(cur.sessionCount || 0) : 0) + (b.newSession ? 1 : 0),
              lastActiveAt: now,
              lastTab: norm(b.tab) || (cur ? cur.lastTab : 'dashboard'),
              totalClicks: (cur ? Number(cur.totalClicks || 0) : 0) + clamp(Number(b.clicks || 0), 0, 2000),
              totalScrolls: (cur ? Number(cur.totalScrolls || 0) : 0) + clamp(Number(b.scrolls || 0), 0, 2000),
              totalKeydowns: (cur ? Number(cur.totalKeydowns || 0) : 0) + clamp(Number(b.keydowns || 0), 0, 5000),
              syntheticClicks: (cur ? Number(cur.syntheticClicks || 0) : 0) + clamp(Number(b.syntheticClicks || 0), 0, 500),
              sameSpotClicks: (cur ? Number(cur.sameSpotClicks || 0) : 0) + clamp(Number(b.sameSpotClicks || 0), 0, 500),
              roboticBursts: (cur ? Number(cur.roboticBursts || 0) : 0) + clamp(Number(b.roboticBursts || 0), 0, 500),
              autoClickIncidents: (cur ? Number(cur.autoClickIncidents || 0) : 0) + clamp(Number(b.autoClickIncidents || 0), 0, 200),
              autoClickFlags: flags.slice(0, 12),
              updatedAt: now
            };
            const idx = db.studentActivities.findIndex((x) => x.siswaId === sw.id);
            if (idx >= 0) db.studentActivities[idx] = rec; else db.studentActivities.push(rec);
            saveDb(db);
            return { ok: true, activity: rec };
          }

          case 't_bootstrap': {
            requireAuth(db, b.token, 'guru');
            const cnt = { total: db.siswa.length, aktif: 0, sekali_login: 0, menunggu: 0, belum_daftar: 0, ditolak: 0, nonaktif: 0 };
            db.siswa.forEach((x) => {
              if (x.statusSiswa === 'aktif' && cnt[x.accountStatus] !== undefined) cnt[x.accountStatus]++;
            });
            return {
              ok: true,
              settings: db.settings,
              hasGeminiKey: Boolean(norm(db.demoGeminiApiKey)),
              counts: cnt,
              newRequests: db.requests.filter((r) => r.status === 'baru').length,
              semesters: db.semesters,
              courses: db.courses,
              modules: db.modules.map((m) => clientModule(db, m, true)),
              activities: db.studentActivities || [],
              info: publicInfo(db),
              dbUrl: window.LMS_CONFIG.SPREADSHEET_URL
            };
          }

          case 't_students': {
            requireAuth(db, b.token, 'guru');
            return {
              ok: true,
              students: db.siswa.map((s) => ({
                ...s,
                passwordHash: undefined,
                hasPassword: Boolean(s.passwordHash)
              }))
            };
          }

          case 't_saveStudent': {
            const actor = requireAuth(db, b.token, 'guru');
            const d = b.student || {};
            const nama = norm(d.nama).toUpperCase();
            if (!nama) throw new Error('Nama siswa wajib diisi.');
            const grade = String(d.gradeLevel || '10');
            const email = norm(d.email).toLowerCase();
            if (email && !isEmail(email)) throw new Error('Format email tidak valid.');
            if (
              email &&
              (db.siswa.some((s) => s.id !== d.id && norm(s.email).toLowerCase() === email) ||
                db.guru.some((g) => norm(g.email).toLowerCase() === email))
            ) {
              throw new Error('Email sudah dipakai oleh akun lain (tidak boleh ganda).');
            }
            const nisn = nz(d.nisn) ? String(d.nisn).replace(/\D/g, '') : '';
            if (nisn && !d.allowDupNisn && db.siswa.some((s) => s.id !== d.id && nz(s.nisn) === nz(nisn))) {
              throw new Error('NISN tersebut sudah tercatat pada siswa lain.');
            }

            let cur = d.id ? db.siswa.find((s) => s.id === d.id) : null;
            if (cur) {
              if (d.kelas && cur.kelas !== d.kelas) addHistory(db, cur.id, 'ubah_kelas', cur.kelas, d.kelas, actor.rec.email, '');
              if (String(cur.gradeLevel) !== grade) addHistory(db, cur.id, 'ubah_tingkat', cur.gradeLevel, grade, actor.rec.email, '');
              if (cur.email !== email) addHistory(db, cur.id, 'ubah_email', cur.email, email, actor.rec.email, '');
              cur.nama = nama;
              cur.nisn = nisn;
              cur.nism = norm(d.nism);
              cur.jk = norm(d.jk).toUpperCase().slice(0, 1) || cur.jk;
              cur.kelas = norm(d.kelas);
              cur.gradeLevel = grade;
              cur.statusSiswa = d.statusSiswa || cur.statusSiswa || 'aktif';
              cur.email = email;
              cur.phone = norm(d.phone);
              cur.catatan = norm(d.catatan);
              if (Array.isArray(d.mapel)) cur.mapel = d.mapel;
              if (d.moduleAccessMode) cur.moduleAccessMode = d.moduleAccessMode;
              if (Array.isArray(d.allowedModules)) cur.allowedModules = d.allowedModules;
              if (d.newPassword && String(d.newPassword).length >= 8) {
                cur.passwordHash = await hashPw(String(d.newPassword), cur.id);
              }
              if (d.accountStatus) cur.accountStatus = d.accountStatus;
              cur.updatedAt = nowIso();
              syncProgressStudentMeta(db, cur);
            } else {
              const max = db.siswa.reduce((m, s) => Math.max(m, Number(String(s.id).replace(/\D/g, '')) || 0), 0);
              cur = {
                id: 'SW' + String(max + 1).padStart(4, '0'),
                nisn,
                nism: norm(d.nism),
                nama,
                jk: norm(d.jk).toUpperCase().slice(0, 1) || 'L',
                kelas: norm(d.kelas) || 'X.A',
                gradeLevel: grade,
                statusSiswa: d.statusSiswa || 'aktif',
                email,
                phone: norm(d.phone),
                passwordHash: d.newPassword ? await hashPw(String(d.newPassword), 'SW' + String(max + 1).padStart(4, '0')) : '',
                accountStatus: d.newPassword && email ? 'aktif' : 'belum_daftar',
                mapel: Array.isArray(d.mapel) && d.mapel.length ? d.mapel : mapelOptions(db, grade).map((m) => m.code),
                moduleAccessMode: d.moduleAccessMode || 'course_sequential',
                allowedModules: Array.isArray(d.allowedModules) ? d.allowedModules : [],
                flags: [],
                catatan: norm(d.catatan) || 'Siswa baru ditambahkan Guru',
                jenis: 'reguler',
                updatedAt: nowIso()
              };
              db.siswa.push(cur);
              addHistory(db, cur.id, 'tambah_siswa', '', cur.kelas, actor.rec.email, 'Ditambahkan melalui Portal Guru');
            }
            saveDb(db);
            return { ok: true, student: { ...cur, passwordHash: undefined, hasPassword: Boolean(cur.passwordHash) } };
          }

          case 't_approve': {
            const actor = requireAuth(db, b.token, 'guru');
            const ids = Array.isArray(b.ids) ? b.ids : [b.id];
            let approved = 0;
            ids.forEach((id) => {
              const s = db.siswa.find((x) => x.id === id && x.accountStatus === 'menunggu');
              if (!s) return;
              s.accountStatus = 'aktif';
              s.approvedAt = nowIso();
              s.approvedBy = actor.rec.email;
              s.rejectReason = '';
              s.updatedAt = nowIso();
              addHistory(db, s.id, 'akun_disetujui', 'menunggu', 'aktif', actor.rec.email, '');
              approved++;
            });
            saveDb(db);
            return { ok: true, approved };
          }

          case 't_reject': {
            const actor = requireAuth(db, b.token, 'guru');
            const s = db.siswa.find((x) => x.id === b.id);
            if (!s) throw new Error('Siswa tidak ditemukan.');
            s.accountStatus = 'ditolak';
            s.rejectReason = norm(b.reason);
            s.updatedAt = nowIso();
            addHistory(db, s.id, 'akun_ditolak', 'menunggu', 'ditolak', actor.rec.email, s.rejectReason);
            saveDb(db);
            return { ok: true };
          }

          case 't_release': {
            const actor = requireAuth(db, b.token, 'guru');
            const s = db.siswa.find((x) => x.id === b.id);
            if (!s) throw new Error('Siswa tidak ditemukan.');
            addHistory(db, s.id, 'reset_pendaftaran', s.email, '', actor.rec.email, norm(b.note));
            s.email = '';
            s.passwordHash = '';
            s.phone = '';
            s.accountStatus = 'belum_daftar';
            s.updatedAt = nowIso();
            saveDb(db);
            return { ok: true };
          }

          case 't_changeStudentEmail': {
            const actor = requireAuth(db, b.token, 'guru');
            const s = db.siswa.find((x) => x.id === b.id);
            if (!s) throw new Error('Siswa tidak ditemukan.');
            const ne = norm(b.newEmail).toLowerCase();
            if (!isEmail(ne)) throw new Error('Format email baru tidak valid.');
            if (db.siswa.some((x) => x.id !== s.id && norm(x.email).toLowerCase() === ne)) {
              throw new Error('Email tersebut sudah dipakai akun lain.');
            }
            const old = s.email;
            s.email = ne;
            if (b.newPassword && String(b.newPassword).length >= 8) {
              s.passwordHash = await hashPw(String(b.newPassword), s.id);
            }
            s.updatedAt = nowIso();
            addHistory(db, s.id, 'konfirmasi_ganti_email', old, ne, actor.rec.email, norm(b.note));
            saveDb(db);
            return { ok: true, student: s };
          }

          case 't_tempPassword': {
            const actor = requireAuth(db, b.token, 'guru');
            const s = db.siswa.find((x) => x.id === b.id);
            if (!s || !s.email) throw new Error('Siswa belum memiliki email terdaftar.');
            const pw = 'Muba' + Math.floor(1000 + Math.random() * 9000) + 'a';
            s.passwordHash = await hashPw(pw, s.id);
            s.updatedAt = nowIso();
            addHistory(db, s.id, 'reset_password', '', '', actor.rec.email, 'Password sementara dibuat');
            saveDb(db);
            return { ok: true, tempPassword: pw };
          }

          case 't_history': {
            requireAuth(db, b.token, 'guru');
            return { ok: true, history: db.riwayat.filter((h) => h.siswaId === b.id) };
          }

          case 't_bulkMoveClass': {
            const actor = requireAuth(db, b.token, 'guru');
            const ids = Array.isArray(b.ids) ? b.ids : [];
            const targetKelas = norm(b.targetKelas).toUpperCase();
            const targetStatus = norm(b.targetStatus);
            if (!ids.length) throw new Error('Pilih minimal satu siswa.');
            const gm = /^(XII|XI|X)\b/.exec(targetKelas);
            const newGrade = gm ? { X: '10', XI: '11', XII: '12' }[gm[1]] : '';
            let moved = 0;
            ids.forEach((id) => {
              const s = db.siswa.find((x) => x.id === id);
              if (!s) return;
              if (targetKelas && s.kelas !== targetKelas) {
                const old = `${s.kelas} (Tingkat ${s.gradeLevel})`;
                s.kelas = targetKelas;
                if (newGrade && newGrade !== String(s.gradeLevel)) {
                  s.gradeLevel = newGrade;
                  s.mapel = mapelOptions(db, newGrade).map((m) => m.code);
                }
                addHistory(db, s.id, 'pindah_kelas', old, `${s.kelas} (Tingkat ${s.gradeLevel})`, actor.rec.email, norm(b.note));
              }
              if (targetStatus) {
                addHistory(db, s.id, 'ubah_status', s.statusSiswa, targetStatus, actor.rec.email, norm(b.note));
                s.statusSiswa = targetStatus;
                if (targetStatus !== 'aktif' && s.accountStatus === 'aktif') s.accountStatus = 'nonaktif';
              }
              s.updatedAt = nowIso();
              syncProgressStudentMeta(db, s);
              moved++;
            });
            saveDb(db);
            return { ok: true, moved };
          }

          case 't_promote': {
            const actor = requireAuth(db, b.token, 'guru');
            const active = db.siswa.filter((s) => s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba');
            const plan = { x_to_xi: 0, xi_to_xii: 0, xii_lulus: 0 };
            active.forEach((s) => {
              const g = String(s.gradeLevel);
              if (g === '10') plan.x_to_xi++;
              else if (g === '11') plan.xi_to_xii++;
              else if (g === '12') plan.xii_lulus++;
            });
            if (b.dryRun) return { ok: true, dryRun: true, plan, total: active.length };
            active.forEach((s) => {
              const g = String(s.gradeLevel);
              const old = s.kelas;
              if (g === '10') { s.gradeLevel = '11'; s.kelas = s.kelas.replace(/^X\./, 'XI.'); }
              else if (g === '11') { s.gradeLevel = '12'; s.kelas = s.kelas.replace(/^XI\./, 'XII.'); }
              else if (g === '12') { s.statusSiswa = 'lulus'; if (s.accountStatus === 'aktif') s.accountStatus = 'nonaktif'; }
              s.mapel = mapelOptions(db, s.gradeLevel).map((m) => m.code);
              s.updatedAt = nowIso();
              syncProgressStudentMeta(db, s);
              addHistory(db, s.id, g === '12' ? 'lulus' : 'naik_jenjang', old, s.statusSiswa === 'lulus' ? 'Alumni/Lulus' : s.kelas, actor.rec.email, norm(b.tahunPelajaran));
            });
            let provisioned = null;
            if (b.autoProvision !== false && norm(b.tahunPelajaran)) {
              provisioned = provisionAcademicYearLocal(db, b.tahunPelajaran, { activateSemester: 'ganjil' });
            }
            saveDb(db);
            return { ok: true, plan, total: active.length, provisioned, backup: { name: 'Snapshot Lokal Tersimpan', url: window.LMS_CONFIG.SPREADSHEET_URL } };
          }

          case 't_provisionAcademicYear': {
            const actor = requireAuth(db, b.token, 'guru');
            const res = provisionAcademicYearLocal(db, b.tahunPelajaran, { activateSemester: b.activateSemester || 'ganjil' });
            addHistory(db, 'SISTEM', 'buat_tahun_ajaran', '', res.tahunPelajaran, actor.rec.email, `${res.folderName} (+${res.created.semesters} sem, +${res.created.courses} mapel, +${res.created.modules} modul)`);
            saveDb(db);
            return { ok: true, ...res };
          }

          case 't_import': {
            const actor = requireAuth(db, b.token, 'guru');
            const lines = String(b.csv || '').trim().split(/\r?\n/).filter(Boolean);
            if (lines.length < 2) throw new Error('Data CSV minimal berisi baris header dan 1 baris data.');
            const delim = lines[0].includes(';') ? ';' : ',';
            const head = lines[0].split(delim).map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ''));
            const col = (arr) => head.findIndex((h) => arr.includes(h));
            const cNisn = col(['nisn']), cNism = col(['nism']), cNama = col(['nama', 'namasiswa']), cJk = col(['jk', 'lp']), cKelas = col(['kelas', 'kelasbaru']);
            let created = 0, updated = 0, unchanged = 0;
            const preview = [], skipped = [];
            for (let i = 1; i < lines.length; i++) {
              const cells = lines[i].split(delim).map((x) => x.replace(/^"|"$/g, '').trim());
              const nisn = cNisn >= 0 ? cells[cNisn].replace(/\D/g, '') : '';
              const nism = cNism >= 0 ? cells[cNism] : '';
              const nama = cNama >= 0 ? cells[cNama].toUpperCase() : '';
              const jk = cJk >= 0 ? cells[cJk].toUpperCase().slice(0, 1) : 'L';
              const kelas = cKelas >= 0 ? cells[cKelas].toUpperCase() : '';
              const gm = /^(XII|XI|X)\b/.exec(kelas);
              const tingkat = gm ? { X: '10', XI: '11', XII: '12' }[gm[1]] : '10';

              const ex =
                (nz(nisn) && db.siswa.find((s) => nz(s.nisn) === nz(nisn))) ||
                (nism && db.siswa.find((s) => s.nism === nism)) ||
                (nama && db.siswa.find((s) => s.nama === nama));

              if (ex) {
                const ch = [];
                if (kelas && ex.kelas !== kelas) ch.push(`kelas ${ex.kelas} → ${kelas}`);
                if (nisn && !ex.nisn) ch.push('lengkapi NISN');
                if (ch.length) {
                  updated++;
                  if (preview.length < 12) preview.push(`${ex.nama}: ${ch.join(', ')}`);
                  if (!b.dryRun) {
                    if (kelas && ex.kelas !== kelas) {
                      addHistory(db, ex.id, 'migrasi_csv', ex.kelas, kelas, actor.rec.email, '');
                      ex.kelas = kelas;
                      ex.gradeLevel = tingkat;
                    }
                    if (nisn && !ex.nisn) ex.nisn = nisn;
                    ex.updatedAt = nowIso();
                  }
                } else unchanged++;
              } else if (nama && kelas) {
                created++;
                if (preview.length < 12) preview.push(`BARU: ${nama} (${kelas})`);
                if (!b.dryRun) {
                  const max = db.siswa.reduce((m, s) => Math.max(m, Number(String(s.id).replace(/\D/g, '')) || 0), 0);
                  db.siswa.push({
                    id: 'SW' + String(max + 1).padStart(4, '0'),
                    nisn,
                    nism,
                    nama,
                    jk,
                    kelas,
                    gradeLevel: tingkat,
                    statusSiswa: 'aktif',
                    email: '',
                    phone: '',
                    passwordHash: '',
                    accountStatus: 'belum_daftar',
                    mapel: mapelOptions(db, tingkat).map((m) => m.code),
                    moduleAccessMode: 'course_sequential',
                    allowedModules: [],
                    flags: [],
                    catatan: 'Impor CSV',
                    jenis: 'reguler',
                    updatedAt: nowIso()
                  });
                }
              } else {
                skipped.push(`Baris ${i + 1}: data tidak lengkap`);
              }
            }
            if (!b.dryRun) saveDb(db);
            return { ok: true, dryRun: Boolean(b.dryRun), created, updated, unchanged, preview, skipped };
          }

          case 't_duplicates': {
            requireAuth(db, b.token, 'guru');
            const map = { nisn: {}, email: {}, nism: {} };
            db.siswa.forEach((s) => {
              if (nz(s.nisn)) (map.nisn[nz(s.nisn)] = map.nisn[nz(s.nisn)] || []).push(`${s.nama} (${s.kelas})`);
              if (norm(s.nism)) (map.nism[norm(s.nism)] = map.nism[norm(s.nism)] || []).push(`${s.nama} (${s.kelas})`);
              if (norm(s.email)) (map.email[norm(s.email).toLowerCase()] = map.email[norm(s.email).toLowerCase()] || []).push(`${s.nama} (${s.kelas})`);
            });
            const duplicates = [];
            Object.keys(map).forEach((field) => {
              Object.keys(map[field]).forEach((val) => {
                if (map[field][val].length > 1) duplicates.push({ field, value: val, ids: map[field][val] });
              });
            });
            return { ok: true, duplicates };
          }

          case 't_saveModule': {
            requireAuth(db, b.token, 'guru');
            const m = b.module || {};
            if (!norm(m.title)) throw new Error('Judul modul wajib diisi.');
            const w = m.weights || {};
            const wn = {
              reflection: Number(w.reflection ?? 15),
              independent: Number(w.independent ?? 25),
              project: Number(w.project ?? 20),
              test: Number(w.test ?? 40)
            };
            if (wn.test <= 0) throw new Error('Bobot Tes Akhir harus lebih dari 0.');
            if (wn.reflection + wn.independent + wn.project + wn.test !== 100) {
              throw new Error(`Total bobot harus 100% (saat ini ${wn.reflection + wn.independent + wn.project + wn.test}%).`);
            }
            const idx = db.modules.findIndex((x) => x.id === m.id);
            if (idx >= 0) {
              const cur = db.modules[idx];
              db.modules[idx] = {
                ...cur,
                ...m,
                weights: wn,
                reflection: { ...(cur.reflection || {}), ...(m.reflection || {}) },
                independent: { ...(cur.independent || {}), ...(m.independent || {}) },
                project: { ...(cur.project || {}), ...(m.project || {}) }
              };
            } else {
              db.modules.push({ ...m, id: m.id || uid('MOD'), weights: wn });
            }
            saveDb(db);
            return { ok: true, module: clientModule(db, db.modules[idx >= 0 ? idx : db.modules.length - 1], true) };
          }

          case 't_moduleOverrides': {
            requireAuth(db, b.token, 'guru');
            let list = Array.isArray(db.overrides) ? db.overrides : [];
            if (b.moduleId) list = list.filter((o) => o.moduleId === b.moduleId);
            return { ok: true, overrides: list };
          }

          case 't_saveModuleOverride': {
            requireAuth(db, b.token, 'guru');
            const ov = b.override || {};
            if (!norm(ov.moduleId)) throw new Error('Modul wajib dipilih.');
            const scopeType = ov.scopeType === 'siswa' ? 'siswa' : 'kelas';
            const scopeValue = norm(ov.scopeValue);
            if (!scopeValue) throw new Error(scopeType === 'siswa' ? 'Pilih siswa target.' : 'Pilih kelas target.');
            if (ov.weights && typeof ov.weights === 'object') {
              const w = ov.weights;
              const tot = Number(w.reflection || 0) + Number(w.independent || 0) + Number(w.project || 0) + Number(w.test || 0);
              if (Number(w.test || 0) <= 0) throw new Error('Bobot Tes Akhir harus lebih dari 0.');
              if (tot !== 100) throw new Error(`Total bobot override harus 100% (saat ini ${tot}%).`);
            }
            if (!Array.isArray(db.overrides)) db.overrides = [];
            const exIdx = db.overrides.findIndex(
              (x) =>
                (ov.id && x.id === ov.id) ||
                (x.moduleId === ov.moduleId && x.scopeType === scopeType && norm(x.scopeValue).toUpperCase() === scopeValue.toUpperCase())
            );
            const rec = {
              id: exIdx >= 0 ? db.overrides[exIdx].id : uid('OVR'),
              moduleId: ov.moduleId,
              scopeType,
              scopeValue: scopeType === 'kelas' ? scopeValue.toUpperCase() : scopeValue,
              scopeLabel: norm(ov.scopeLabel) || (scopeType === 'kelas' ? `Kelas ${scopeValue.toUpperCase()}` : scopeValue),
              title: norm(ov.title),
              kkm: ov.kkm === '' || ov.kkm == null ? null : clamp(Number(ov.kkm), 0, 100),
              materialMode: ['replace', 'append'].includes(ov.materialMode) ? ov.materialMode : 'keep',
              materialHtml: String(ov.materialHtml || ''),
              weights: ov.weights || null,
              reflectionPrompt: norm(ov.reflectionPrompt),
              independentPrompt: norm(ov.independentPrompt),
              projectPrompt: norm(ov.projectPrompt),
              minWords: ov.minWords === '' || ov.minWords == null ? null : clamp(Number(ov.minWords), 5, 500),
              updatedAt: nowIso()
            };
            if (exIdx >= 0) db.overrides[exIdx] = rec;
            else db.overrides.push(rec);
            saveDb(db);
            return { ok: true, override: rec, overrides: db.overrides.filter((o) => o.moduleId === rec.moduleId) };
          }

          case 't_deleteModuleOverride': {
            requireAuth(db, b.token, 'guru');
            db.overrides = (db.overrides || []).filter((o) => o.id !== b.id);
            saveDb(db);
            return { ok: true };
          }

          case 't_questions': {
            requireAuth(db, b.token, 'guru');
            return {
              ok: true,
              questions: questionsForModule(db, b.moduleId, '')
                .sort((a, c) => (a.testType === c.testType ? Number(a.order) - Number(c.order) : a.testType === 'pretest' ? -1 : 1))
            };
          }

          case 't_saveQuestion': {
            requireAuth(db, b.token, 'guru');
            const q = b.question || {};
            const idx = q.id ? db.questions.findIndex((x) => x.id === q.id) : -1;
            const cur = idx >= 0 ? db.questions[idx] : null;
            const type = (q.qType === 'pgk' || q.qType === 'isian') ? q.qType : 'pg';
            const prevCh = cur ? normalizeQuestionChannels(cur) : normalizeQuestionChannels({ testType: q.testType === 'final' ? 'final' : 'pretest' });
            const nextCh = q.channels ? normalizeQuestionChannels({ channels: q.channels, isDraft: q.isDraft }) : prevCh;
            const obj = {
              id: cur ? cur.id : uid('Q'),
              moduleId: cur ? (norm(q.moduleId) || cur.moduleId) : (b.moduleId || norm(q.moduleId)),
              testType: q.testType === 'final' ? 'final' : 'pretest',
              order: Number(q.order || (cur ? cur.order : 1)),
              qType: type,
              text: norm(q.text),
              options: type === 'isian' ? [] : (q.options || []),
              answer: q.answer || [],
              explanation: norm(q.explanation),
              topic: norm(q.topic),
              qaFixed: cur ? norm(cur.qaFixed) : '',
              indikator: q.indikator !== undefined ? norm(q.indikator) : (cur ? norm(cur.indikator) : ''),
              sumber: q.sumber !== undefined ? norm(q.sumber) : (cur ? norm(cur.sumber) : ''),
              materi: q.materi !== undefined ? norm(q.materi) : (cur ? norm(cur.materi) : norm(q.topic)),
              kesukaran: q.kesukaran !== undefined ? norm(q.kesukaran) : (cur ? norm(cur.kesukaran) : 'Sedang'),
              atp: q.atp !== undefined ? norm(q.atp) : (cur ? norm(cur.atp) : ''),
              kognitif: q.kognitif !== undefined ? norm(q.kognitif) : (cur ? norm(cur.kognitif) : (type === 'pgk' ? 'C4' : 'C3')),
              weight: q.weight !== undefined ? Number(q.weight) : (cur && cur.weight !== undefined ? Number(cur.weight) : (type === 'isian' ? 5 : (type === 'pgk' ? 4 : 2))),
              gradeLevel: q.gradeLevel !== undefined ? norm(q.gradeLevel) : (cur ? norm(cur.gradeLevel) : ''),
              fase: q.fase !== undefined ? norm(q.fase) : (cur ? norm(cur.fase) : ''),
              subject: q.subject !== undefined ? norm(q.subject) : (cur ? norm(cur.subject) : ''),
              semester: q.semester !== undefined ? norm(q.semester) : (cur ? norm(cur.semester) : ''),
              bab: q.bab !== undefined ? norm(q.bab) : (cur ? norm(cur.bab) : ''),
              channels: nextCh.channels,
              isDraft: nextCh.isDraft
            };
            if (idx >= 0) db.questions[idx] = obj;
            else db.questions.push(obj);
            saveDb(db);
            return { ok: true, id: obj.id };
          }

          case 't_deleteQuestion': {
            requireAuth(db, b.token, 'guru');
            db.questions = db.questions.filter((q) => q.id !== b.id);
            saveDb(db);
            return { ok: true };
          }

          case 't_progress': {
            requireAuth(db, b.token, 'guru');
            let list = db.progress;
            if (b.moduleId) list = list.filter((p) => p.moduleId === b.moduleId);
            return { ok: true, progress: list };
          }

          case 't_grade': {
            requireAuth(db, b.token, 'guru');
            const p = db.progress.find((x) => x.id === b.progressId);
            if (!p) throw new Error('Data pengerjaan tidak ditemukan.');
            const baseMod = db.modules.find((m) => m.id === p.moduleId);
            const sw = db.siswa.find((s) => s.id === p.siswaId);
            const mod = resolveModuleForStudent(db, baseMod, sw);
            ['reflection', 'independent', 'project'].forEach((k) => {
              if (b.levels && b.levels[k]) {
                p[k + 'Levels'] = b.levels[k];
                p[k + 'Score'] = levelsToScore(normalizeRubric(k, (mod[k] || {}).rubric), b.levels[k]);
              }
              if (b.feedback && b.feedback[k] !== undefined) p[k + 'Feedback'] = b.feedback[k];
            });
            if (b.overallSummary !== undefined) p.overallSummary = b.overallSummary;
            if (b.teacherNote !== undefined) p.teacherNote = b.teacherNote;
            applyTotals(mod, p, 'Diverifikasi Guru');
            if (b.customTotal !== undefined && b.customTotal !== '') {
              const t = clamp(Number(b.customTotal), 0, 100);
              p.totalScore = t;
              p.predicate = predicateOf(t);
              p.passed = t >= Number(mod.kkm || 75);
              p.gradedBy = 'Diverifikasi Guru';
            }
            if (b.requestRevision === true) {
              const rNote = norm(b.teacherNote) || 'Perlu perbaikan sesuai catatan guru.';
              p.passed = false;
              p.gradedBy = 'Perlu Perbaikan Siswa (Guru)';
              p.teacherNote = rNote.indexOf('[PERLU REVISI]') === 0 ? rNote : '[PERLU REVISI] ' + rNote;
            }
            p.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, progress: p };
          }

          case 't_regradeAI': {
            requireAuth(db, b.token, 'guru');
            const p = db.progress.find((x) => x.id === b.progressId);
            if (!p) throw new Error('Data tidak ditemukan.');
            const baseMod = db.modules.find((m) => m.id === p.moduleId);
            const sw = db.siswa.find((s) => s.id === p.siswaId);
            const mod = resolveModuleForStudent(db, baseMod, sw);
            const ev = await evaluateModuleLocal(db, sw, mod, p);
            saveDb(db);
            return { ok: true, progress: p, aiWarning: ev.warning };
          }

          case 't_addAttempt':
          case 't_resetAttempts': {
            requireAuth(db, b.token, 'guru');
            const p = db.progress.find((x) => x.id === b.progressId);
            if (!p) throw new Error('Data tidak ditemukan.');
            const tt = b.testType === 'pretest' || b.which === 'pretest' ? 'pretest' : 'final';
            db.attempts = db.attempts.filter((a) => !(a.siswaId === p.siswaId && a.moduleId === p.moduleId && a.testType === tt));
            if (tt === 'pretest') p.pretestAttempts = 0;
            else p.finalAttempts = Math.max(0, Number(p.finalAttempts || 1) - 1);
            saveDb(db);
            return { ok: true, progress: p };
          }

          case 't_requests': {
            requireAuth(db, b.token, 'guru');
            return { ok: true, requests: db.requests };
          }

          case 't_updateRequest': {
            requireAuth(db, b.token, 'guru');
            const r = db.requests.find((x) => x.id === b.id);
            if (!r) throw new Error('Permintaan tidak ditemukan.');
            r.status = b.status || 'selesai';
            r.catatanGuru = norm(b.note);
            r.handledAt = nowIso();
            saveDb(db);
            return { ok: true };
          }

          case 't_saveSettings': {
            requireAuth(db, b.token, 'guru');
            const s = b.settings || {};
            Object.keys(s).forEach((k) => {
              if (k === 'geminiApiKey') {
                if (norm(s[k])) db.demoGeminiApiKey = norm(s[k]);
              } else if (k === 'activeSemesterId') {
                const targetSem = db.semesters.find((sem) => sem.id === s[k]);
                if (targetSem && targetSem.tahunPelajaran) {
                  provisionAcademicYearLocal(db, targetSem.tahunPelajaran, { activateSemester: '' });
                }
                db.semesters.forEach((sem) => {
                  sem.status = sem.id === s[k] ? 'aktif' : (sem.status === 'aktif' ? 'selesai' : sem.status);
                });
              } else {
                db.settings[k] = s[k];
              }
            });
            saveDb(db);
            return this.dispatch('t_bootstrap', { token: b.token });
          }

          case 't_generateOneTime': {
            const actor = requireAuth(db, b.token, 'guru');
            const targetClasses = Array.isArray(b.classes) ? b.classes.map((c) => norm(c).toUpperCase()).filter(Boolean) : [];
            const targetIds = Array.isArray(b.ids) ? b.ids : [];
            const mode = b.mode || 'missing_only';
            if (!targetClasses.length && !targetIds.length) {
              throw new Error('Pilih minimal satu kelas atau satu siswa.');
            }
            const generated = [];
            const now = nowIso();
            for (const s of db.siswa) {
              if (s.statusSiswa !== 'aktif' || s.jenis === 'uji_coba') continue;
              const match = (targetIds.length && targetIds.includes(s.id)) || (targetClasses.length && targetClasses.includes(String(s.kelas).toUpperCase()));
              if (!match) continue;
              const isActivated = s.accountStatus === 'aktif' && !s.mustCompleteOnboarding;
              const hasUnused = s.accountStatus === 'sekali_login' && Boolean(s.oneTimeCodeHash);
              if (mode === 'missing_only' && (isActivated || hasUnused)) continue;
              if (mode === 'regenerate_unactivated' && isActivated) continue;

              const code = generateOtpCode(s.kelas);
              s.oneTimeCodePlain = code;
              s.oneTimeCodeHash = await hashPw(cleanOtp(code), s.id + ':OTP');
              s.oneTimeGeneratedAt = now;
              s.oneTimeUsedAt = '';
              s.mustCompleteOnboarding = true;
              s.accountStatus = 'sekali_login';
              if (mode === 'force_reset') s.passwordHash = '';
              s.updatedAt = now;
              generated.push({ id: s.id, nama: s.nama, kelas: s.kelas, code });
            }
            saveDb(db);
            addHistory(db, 'MASSAL', 'generate_sekali_login', mode, `${generated.length} kode`, actor.rec.email, targetClasses.join(','));
            return { ok: true, count: generated.length, generated };
          }

          case 't_revokeOneTime': {
            requireAuth(db, b.token, 'guru');
            const targetClasses = Array.isArray(b.classes) ? b.classes.map((c) => norm(c).toUpperCase()).filter(Boolean) : [];
            const targetIds = Array.isArray(b.ids) ? b.ids : [];
            let revoked = 0;
            db.siswa.forEach((s) => {
              const match = (targetIds.length && targetIds.includes(s.id)) || (targetClasses.length && targetClasses.includes(String(s.kelas).toUpperCase()));
              if (!match || s.accountStatus !== 'sekali_login') return;
              s.oneTimeCodePlain = '';
              s.oneTimeCodeHash = '';
              s.mustCompleteOnboarding = false;
              s.accountStatus = 'belum_daftar';
              s.updatedAt = nowIso();
              revoked++;
            });
            saveDb(db);
            return { ok: true, revoked };
          }

          case 't_resendBackupEmail': {
            requireAuth(db, b.token, 'guru');
            const s = db.siswa.find((x) => x.id === b.id);
            if (!s || !norm(s.email)) throw new Error('Siswa belum memiliki email terdaftar.');
            s.backupEmailSentAt = nowIso();
            saveDb(db);
            return {
              ok: true,
              message: `Backup data diri dikirim ulang dari ${PRIMARY_ADMIN_EMAIL} ke ${s.email}`,
              backupPreview: buildBackupPreview(db, s)
            };
          }

          case 't_backup':
            return { ok: true, name: 'Database Induk LMS MAN 1 Muba', url: window.LMS_CONFIG.SPREADSHEET_URL };

          /* ======================= ULANGAN HARIAN OMR ======================= */
          case 't_omrList': {
            requireAuth(db, b.token, 'guru');
            if (!Array.isArray(db.omrExams)) db.omrExams = [];
            if (!Array.isArray(db.omrScans)) db.omrScans = [];
            const scans = b.examId ? db.omrScans.filter((s) => s.examId === b.examId) : db.omrScans;
            return {
              ok: true,
              exams: db.omrExams.slice().sort((a, c) => String(c.updatedAt || '').localeCompare(String(a.updatedAt || ''))),
              scans: scans.slice().sort((a, c) => String(c.scannedAt || '').localeCompare(String(a.scannedAt || ''))),
              omrClasses: db.omrClasses || null
            };
          }

          case 't_omrBankQuestions': {
            requireAuth(db, b.token, 'guru');
            let modIds = null;
            if (b.moduleId && b.moduleId !== 'all') {
              modIds = new Set([b.moduleId, baseModuleIdOf(b.moduleId)]);
            } else if (b.courseId && b.courseId !== 'all') {
              modIds = new Set(db.modules.filter((m) => m.courseId === b.courseId).flatMap((m) => [m.id, baseModuleIdOf(m.id)]));
            }
            const chFilter = norm(b.channel).toLowerCase();
            const maps = buildQuestionMaps(db);
            const qs = db.questions
              .filter((q) => {
                if (modIds && !modIds.has(q.moduleId)) return false;
                if (chFilter && chFilter !== 'all') {
                  const ch = normalizeQuestionChannels(q);
                  if (chFilter === 'draft') return ch.isDraft === true;
                  if (ch.isDraft) return false;
                  return ch.channels[chFilter] === true;
                }
                return true;
              })
              .map((q) => enrichBankQuestion(db, q, maps));
            return { ok: true, questions: qs };
          }

          /* ======================= MASTER BANK SOAL TERPADU ======================= */
          case 't_bankList': {
            requireAuth(db, b.token, 'guru');
            const maps = buildQuestionMaps(db);
            return { ok: true, questions: (db.questions || []).map((q) => enrichBankQuestion(db, q, maps)) };
          }

          case 't_bankSaveQuestion': {
            requireAuth(db, b.token, 'guru');
            const q = b.question || {};
            if (!norm(q.text)) throw new Error('Teks pertanyaan wajib diisi.');
            const idx = q.id ? db.questions.findIndex((x) => x.id === q.id) : -1;
            const cur = idx >= 0 ? db.questions[idx] : null;
            const type = (q.qType === 'pgk' || q.qType === 'isian') ? q.qType : 'pg';
            const opts = type === 'isian' ? [] : (Array.isArray(q.options) ? q.options : []).map((o, i) => ({
              id: norm(o.id) || (type === 'pgk' ? String(i + 1) : String.fromCharCode(65 + i)),
              text: norm(o.text)
            })).filter((o) => o.id && o.text);
            let ans = [];
            if (type === 'isian') {
              ans = Array.isArray(q.answer) ? q.answer.map(norm).filter(Boolean) : (norm(q.answer) ? [norm(q.answer)] : []);
              if (ans.length < 1) throw new Error('Soal Isian Singkat wajib memiliki kunci jawaban.');
            } else {
              const rawAns = Array.isArray(q.answer) ? q.answer.map((x) => norm(x).toUpperCase()) : norm(q.answer).toUpperCase().split(/[,;\s|]+/).filter(Boolean);
              ans = rawAns.filter((a) => opts.some((o) => String(o.id).toUpperCase() === a));
              if (type === 'pg' && (opts.length < 2 || opts.length > 5)) throw new Error('Soal Pilihan Ganda harus memiliki 2–5 opsi terisi.');
              if (type === 'pg' && ans.length !== 1) throw new Error('Soal Pilihan Ganda harus memiliki tepat 1 kunci jawaban valid.');
              if (type === 'pgk' && (opts.length < 2 || opts.length > 5)) throw new Error('Soal PG Kompleks harus memiliki 2–5 pernyataan terisi.');
              if (type === 'pgk' && ans.length < 1) throw new Error('Soal PG Kompleks minimal memiliki 1 kunci jawaban valid.');
            }
            const chInfo = normalizeQuestionChannels({
              channels: q.channels !== undefined ? q.channels : (cur ? cur.channels : null),
              isDraft: q.isDraft !== undefined ? q.isDraft : (cur ? cur.isDraft : false),
              testType: q.testType || (cur ? cur.testType : 'final')
            });
            const gradeLevel = norm(q.gradeLevel !== undefined ? q.gradeLevel : (cur ? cur.gradeLevel : ''));
            const obj = {
              id: cur ? cur.id : (norm(q.id) || uid('BQ')),
              moduleId: norm(q.moduleId !== undefined ? q.moduleId : (cur ? cur.moduleId : '')),
              testType: (chInfo.channels.pretest && !chInfo.channels.tam) ? 'pretest' : (q.testType === 'pretest' ? 'pretest' : 'final'),
              order: Number(q.order || (cur ? cur.order : 99)),
              qType: type,
              text: norm(q.text),
              options: opts,
              answer: ans,
              explanation: norm(q.explanation !== undefined ? q.explanation : (cur ? cur.explanation : '')),
              topic: norm(q.topic !== undefined ? q.topic : (q.materi !== undefined ? q.materi : (cur ? cur.topic : ''))),
              qaFixed: cur ? norm(cur.qaFixed) : '',
              indikator: norm(q.indikator !== undefined ? q.indikator : (cur ? cur.indikator : '')),
              sumber: norm(q.sumber !== undefined ? q.sumber : (cur ? cur.sumber : '')),
              materi: norm(q.materi !== undefined ? q.materi : (cur ? cur.materi : '')),
              kesukaran: norm(q.kesukaran !== undefined ? q.kesukaran : (cur ? cur.kesukaran : 'Sedang')) || 'Sedang',
              atp: norm(q.atp !== undefined ? q.atp : (cur ? cur.atp : '')),
              kognitif: norm(q.kognitif !== undefined ? q.kognitif : (cur ? cur.kognitif : (type === 'pgk' ? 'C4' : 'C3'))) || 'C3',
              weight: q.weight !== undefined ? Number(q.weight) : (cur && cur.weight !== undefined ? Number(cur.weight) : (type === 'isian' ? 5 : (type === 'pgk' ? 4 : 2))),
              gradeLevel,
              fase: norm(q.fase !== undefined ? q.fase : (cur ? cur.fase : '')) || (gradeLevel === '10' ? 'Fase E' : (gradeLevel ? 'Fase F' : '')),
              subject: norm(q.subject !== undefined ? q.subject : (cur ? cur.subject : '')),
              semester: norm(q.semester !== undefined ? q.semester : (cur ? cur.semester : '')),
              bab: norm(q.bab !== undefined ? q.bab : (cur ? cur.bab : '')),
              channels: chInfo.channels,
              isDraft: chInfo.isDraft
            };
            if (idx >= 0) db.questions[idx] = obj;
            else db.questions.push(obj);
            saveDb(db);
            return { ok: true, question: enrichBankQuestion(db, obj, buildQuestionMaps(db)) };
          }

          case 't_bankBulkUpdateChannels': {
            requireAuth(db, b.token, 'guru');
            const updates = Array.isArray(b.updates) ? b.updates : [];
            if (!updates.length) return { ok: true, updated: 0 };
            const byId = {};
            db.questions.forEach((q) => { byId[String(q.id)] = q; });
            let updated = 0;
            updates.forEach((u) => {
              if (!u || !u.id) return;
              const q = byId[String(u.id)];
              if (!q) return;
              const chInfo = normalizeQuestionChannels({ channels: u.channels, isDraft: u.isDraft, testType: q.testType });
              q.channels = chInfo.channels;
              q.isDraft = chInfo.isDraft;
              if (chInfo.channels.pretest && !chInfo.channels.tam) q.testType = 'pretest';
              else if (chInfo.channels.tam) q.testType = 'final';
              updated++;
            });
            if (updated) saveDb(db);
            return { ok: true, updated };
          }

          case 't_bankBulkImport': {
            requireAuth(db, b.token, 'guru');
            const list = Array.isArray(b.questions) ? b.questions : [];
            if (!list.length) throw new Error('Daftar soal impor kosong.');
            const maps = buildQuestionMaps(db);
            const added = [];
            list.forEach((q) => {
              if (!q || !norm(q.text)) return;
              const type = (q.qType === 'pgk' || q.qType === 'isian') ? q.qType : 'pg';
              const opts = type === 'isian' ? [] : (Array.isArray(q.options) ? q.options : []).map((o, i) => ({
                id: norm(o.id) || (type === 'pgk' ? String(i + 1) : String.fromCharCode(65 + i)),
                text: norm(o.text)
              })).filter((o) => o.id && o.text);
              const ans = type === 'isian'
                ? (Array.isArray(q.answer) ? q.answer.map(norm).filter(Boolean) : (norm(q.answer) ? [norm(q.answer)] : []))
                : (Array.isArray(q.answer) ? q.answer.map((x) => norm(x).toUpperCase()) : norm(q.answer).toUpperCase().split(/[,;\s|]+/).filter(Boolean));
              const chInfo = normalizeQuestionChannels({ channels: q.channels, isDraft: q.isDraft, testType: q.testType || 'final' });
              const gradeLevel = norm(q.gradeLevel);
              const obj = {
                id: norm(q.id) || uid('BQ'),
                moduleId: norm(q.moduleId),
                testType: (chInfo.channels.pretest && !chInfo.channels.tam) ? 'pretest' : 'final',
                order: Number(q.order || 99),
                qType: type,
                text: norm(q.text),
                options: opts,
                answer: ans,
                explanation: norm(q.explanation),
                topic: norm(q.topic || q.materi),
                qaFixed: '',
                indikator: norm(q.indikator),
                sumber: norm(q.sumber),
                materi: norm(q.materi),
                kesukaran: norm(q.kesukaran) || 'Sedang',
                atp: norm(q.atp),
                kognitif: norm(q.kognitif) || (type === 'pgk' ? 'C4' : 'C3'),
                weight: Number(q.weight || (type === 'isian' ? 5 : (type === 'pgk' ? 4 : 2))),
                gradeLevel,
                fase: norm(q.fase) || (gradeLevel === '10' ? 'Fase E' : (gradeLevel ? 'Fase F' : '')),
                subject: norm(q.subject),
                semester: norm(q.semester),
                bab: norm(q.bab),
                channels: chInfo.channels,
                isDraft: chInfo.isDraft
              };
              db.questions.push(obj);
              added.push(enrichBankQuestion(db, obj, maps));
            });
            if (!added.length) throw new Error('Tidak ada soal valid yang dapat diimpor.');
            saveDb(db);
            return { ok: true, count: added.length, questions: added };
          }

          case 't_bankBulkDelete': {
            requireAuth(db, b.token, 'guru');
            const ids = Array.isArray(b.ids) ? b.ids : [];
            if (!ids.length) return { ok: true, deleted: 0 };
            const idSet = new Set(ids.map(String));
            const before = db.questions.length;
            db.questions = db.questions.filter((q) => !idSet.has(String(q.id)));
            const deleted = before - db.questions.length;
            if (deleted) saveDb(db);
            return { ok: true, deleted };
          }

          case 't_omrSaveClasses': {
            requireAuth(db, b.token, 'guru');
            db.omrClasses = b.omrClasses || null;
            saveDb(db);
            return { ok: true, omrClasses: db.omrClasses };
          }

          case 't_omrSaveExam': {
            const actor = requireAuth(db, b.token, 'guru');
            if (!Array.isArray(db.omrExams)) db.omrExams = [];
            const ex = b.exam || {};
            if (!norm(ex.title)) throw new Error('Judul Ulangan OMR wajib diisi.');
            const now = nowIso();
            const id = norm(ex.id) || uid('OMR-');
            const idx = db.omrExams.findIndex((x) => x.id === id);
            const cfg = { ...(ex.config || {}) };
            const scheduledDate = norm(ex.scheduledDate) || norm(cfg.scheduledDate) || '';
            const examStatus = norm(ex.examStatus) || norm(cfg.examStatus) || 'berlangsung';
            cfg.scheduledDate = scheduledDate;
            cfg.examStatus = examStatus;
            const rec = {
              id,
              title: norm(ex.title),
              subject: norm(ex.subject) || 'Akidah Akhlak',
              tahunPelajaran: norm(ex.tahunPelajaran) || '2026/2027',
              semester: norm(ex.semester) || 'Ganjil',
              scheduledDate,
              examStatus,
              classes: Array.isArray(ex.classes) ? ex.classes : [],
              config: cfg,
              questions: Array.isArray(ex.questions) ? ex.questions : [],
              codeMap: ex.codeMap || {},
              layout: ex.layout || {},
              createdBy: idx >= 0 ? db.omrExams[idx].createdBy : actor.rec.email,
              createdAt: idx >= 0 ? db.omrExams[idx].createdAt : now,
              updatedAt: now
            };
            if (idx >= 0) db.omrExams[idx] = rec;
            else db.omrExams.unshift(rec);
            saveDb(db);
            return { ok: true, exam: rec };
          }

          case 't_omrDeleteExam': {
            requireAuth(db, b.token, 'guru');
            const id = norm(b.id);
            db.omrExams = (db.omrExams || []).filter((x) => x.id !== id);
            if (b.deleteScans) {
              db.omrScans = (db.omrScans || []).filter((s) => s.examId !== id);
              db.nilaiOmr = (db.nilaiOmr || []).filter((n) => n.examId !== id);
            }
            saveDb(db);
            return { ok: true };
          }

          case 't_omrSubmitNilai': {
            requireAuth(db, b.token, 'guru');
            if (!Array.isArray(db.nilaiOmr)) db.nilaiOmr = [];
            const now = nowIso();
            const rowId = norm(b.id) || uid('NOMR-');
            const cropB64 = norm(b.base64_crop_isian_singkat);
            const cropUrl = cropB64
              ? (cropB64.startsWith('data:image/') ? cropB64 : `data:image/png;base64,${cropB64}`)
              : '';
            const rec = {
              id: rowId,
              timestamp: norm(b.timestamp) || now,
              examId: norm(b.examId),
              id_kelas: norm(b.id_kelas),
              id_siswa: norm(b.id_siswa),
              nama_siswa: norm(b.nama_siswa),
              rollNo: norm(b.rollNo),
              kode_unik_soal: Array.isArray(b.kode_unik_soal) ? b.kode_unik_soal.join('|') : norm(b.kode_unik_soal),
              skor_pg: Number(b.skor_pg || 0),
              skor_pgk: Number(b.skor_pgk || 0),
              skor_isian: Number(b.skor_isian || 0),
              skor_akhir: Number(b.skor_akhir !== undefined ? b.skor_akhir : (b.skor_pg || 0)),
              json_raw_jawaban: typeof b.json_raw_jawaban === 'string' ? b.json_raw_jawaban : JSON.stringify(b.json_raw_jawaban || {}),
              url_crop_isian_singkat: cropUrl
            };
            const idx = db.nilaiOmr.findIndex((x) => x.id === rowId);
            if (idx >= 0) db.nilaiOmr[idx] = rec;
            else db.nilaiOmr.unshift(rec);
            saveDb(db);
            return { ok: true, status: 'success', id: rowId, cropUrl };
          }

          case 't_omrSaveScan': {
            requireAuth(db, b.token, 'guru');
            if (!Array.isArray(db.omrScans)) db.omrScans = [];
            if (!Array.isArray(db.nilaiOmr)) db.nilaiOmr = [];
            const sc = b.scan || {};
            if (!norm(sc.examId)) throw new Error('Sesi Ulangan OMR tidak valid.');
            const now = nowIso();
            const id = norm(sc.id) || uid('SCAN-');
            const idx = db.omrScans.findIndex((x) => x.id === id);
            const rawCrop = norm(sc.base64_crop_isian_singkat || b.base64_crop_isian_singkat);
            const cropUrl = norm(sc.isianCropDriveUrl)
              || (rawCrop ? (rawCrop.startsWith('data:image/') ? rawCrop : `data:image/png;base64,${rawCrop}`) : (idx >= 0 ? db.omrScans[idx].isianCropDriveUrl || '' : ''));
            const rec = {
              id,
              examId: norm(sc.examId),
              kelas: norm(sc.kelas),
              rollNo: norm(sc.rollNo),
              siswaId: norm(sc.siswaId),
              studentName: norm(sc.studentName) || 'Siswa Tanpa Nama',
              totalScore: Number(sc.totalScore || 0),
              pgScore: Number(sc.pgScore || 0),
              pgkScore: Number(sc.pgkScore || 0),
              isianScore: Number(sc.isianScore || 0),
              duplicates: Array.isArray(sc.duplicates) ? sc.duplicates : [],
              details: Array.isArray(sc.details) ? sc.details : [],
              decodedBlocks: Array.isArray(sc.decodedBlocks) ? sc.decodedBlocks : [],
              isianReview: Array.isArray(sc.isianReview) ? sc.isianReview : [],
              isianCropDriveUrl: cropUrl,
              overrideNote: norm(sc.overrideNote),
              scannedAt: idx >= 0 ? db.omrScans[idx].scannedAt : (sc.scannedAt || now),
              updatedAt: now
            };
            if (idx >= 0) db.omrScans[idx] = rec;
            else db.omrScans.unshift(rec);

            const nRow = {
              id,
              timestamp: rec.scannedAt,
              examId: rec.examId,
              id_kelas: rec.kelas,
              id_siswa: rec.siswaId || `ABSEN-${rec.rollNo || '00'}`,
              nama_siswa: rec.studentName,
              rollNo: rec.rollNo,
              kode_unik_soal: rec.details.filter((d) => d && d.code && d.status !== 'kosong').map((d) => d.code).join('|'),
              skor_pg: rec.pgScore,
              skor_pgk: rec.pgkScore,
              skor_isian: rec.isianScore,
              skor_akhir: rec.totalScore,
              json_raw_jawaban: JSON.stringify({ decodedBlocks: rec.decodedBlocks, details: rec.details, isianReview: rec.isianReview }),
              url_crop_isian_singkat: cropUrl
            };
            const nIdx = db.nilaiOmr.findIndex((x) => x.id === id);
            if (nIdx >= 0) db.nilaiOmr[nIdx] = nRow;
            else db.nilaiOmr.unshift(nRow);

            saveDb(db);
            return { ok: true, status: 'success', id, cropUrl, scan: rec };
          }

          case 't_omrDeleteScan': {
            requireAuth(db, b.token, 'guru');
            db.omrScans = (db.omrScans || []).filter((s) => s.id !== b.id);
            db.nilaiOmr = (db.nilaiOmr || []).filter((n) => n.id !== b.id);
            saveDb(db);
            return { ok: true };
          }

          /* ======================= HASIL ULANGAN, REMEDIAL & RAPOR ======================= */
          case 'myOmrResults': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const cfg = {
              formulaMode: 'adaptive_best',
              harianMode: 'max',
              wHigher: 60,
              wLower: 40,
              wModul: 40,
              wUlangan: 35,
              wUas: 25,
              remedialMaxCap: 78,
              pengayaanMaxCap: 95,
              pengayaanMaxBonus: 5,
              kktp: 75,
              ...(db.raporConfig || {})
            };
            const exams = db.omrExams || [];
            const examMap = {};
            exams.forEach((e) => { examMap[e.id] = e; });
            const myScans = (db.omrScans || []).filter((s) =>
              (s.siswaId && s.siswaId === sw.id) ||
              (norm(s.kelas).toUpperCase() === norm(sw.kelas).toUpperCase() && norm(s.studentName).toUpperCase() === norm(sw.nama).toUpperCase())
            );
            const rems = (db.remedialSubmissions || []).filter((r) => r.siswaId === sw.id)
              .sort((a, c) => String(c.submittedAt || '').localeCompare(String(a.submittedAt || '')));
            const results = myScans.map((s) => {
              const ex = examMap[s.examId] || {};
              const qMap = {};
              (ex.questions || []).forEach((q) => { if (q.code) qMap[q.code] = q; if (q.id) qMap[q.id] = q; });
              const wrongQuestions = [];
              const wrongQuestionIds = [];
              (s.details || []).forEach((d) => {
                if (!d || d.status === 'benar' || d.status === 'kosong') return;
                const qObj = qMap[d.code] || qMap[d.questionId] || null;
                if (d.questionId) wrongQuestionIds.push(d.questionId);
                if (d.code) wrongQuestionIds.push(d.code);
                wrongQuestions.push({
                  slotNo: d.slotNo,
                  questionId: d.questionId || '',
                  status: d.status === 'parsial' ? 'kurang_tepat' : 'salah',
                  text: qObj ? qObj.text : '(Soal tidak tersedia)',
                  topic: qObj ? (qObj.materi || qObj.topic || '') : ''
                });
              });
              const retakeQuestions = (ex.questions || []).map((q) => ({
                id: q.id,
                qType: q.qType || 'pg',
                text: q.text || '',
                options: Array.isArray(q.options) ? q.options : [],
                topic: q.materi || q.topic || '',
                code: q.code || '',
                codeDisplay: q.codeDisplay || q.code || '',
                codePairs: q.codePairs || null,
                weight: Number(q.weight || (q.qType === 'isian' ? 5 : q.qType === 'pgk' ? 4 : 2))
              }));
              const latestRem = rems.find((r) => r.examId === s.examId) || null;
              return {
                scanId: s.id,
                examId: s.examId,
                examTitle: ex.title || s.examId,
                subject: ex.subject || 'Akidah Akhlak',
                scannedAt: s.scannedAt,
                totalScore: s.totalScore,
                pgScore: s.pgScore,
                pgkScore: s.pgkScore,
                isianScore: s.isianScore,
                wrongCount: wrongQuestions.length,
                wrongQuestions,
                wrongQuestionIds,
                retakeQuestions,
                examConfig: {
                  kktp: Number((ex.config && ex.config.kktp) || 75),
                  pgPgkSlots: Number((ex.config && ex.config.pgPgkSlots) || retakeQuestions.filter((q) => q.qType !== 'isian').length),
                  isianSlots: Number((ex.config && ex.config.isianSlots) || retakeQuestions.filter((q) => q.qType === 'isian').length)
                },
                remedial: latestRem
              };
            });
            const uasMap = db.uasScores || {};
            const myUasScore = uasMap[sw.id] !== undefined && uasMap[sw.id] !== '' ? clamp(Number(uasMap[sw.id]), 0, 98) : null;
            const peerAvgs = computePeerAvgsLocal(db);
            const myPeerAvg = peerAvgs[sw.id] !== undefined ? peerAvgs[sw.id] : null;
            return { ok: true, results, remedialSubmissions: rems, raporConfig: cfg, myUasScore, myPeerAvg };
          }

          case 'submitRemedialTask': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const cfg = db.raporConfig || { wModul: 40, wUlangan: 35, wUas: 25, remedialMaxCap: 78, pengayaanMaxCap: 95, pengayaanMaxBonus: 5, kktp: 75 };
            const mode = b.mode === 'pengayaan' ? 'pengayaan' : 'remedial';
            const retakeMode = (b.retakeMode === 'online' || b.retakeMode === 'omr_bubble') ? b.retakeMode : '';
            let subText = norm(b.submissionText);
            const hasFile = Boolean(norm(b.fileName) || (b.fileData && b.fileData.fileName));
            if (!retakeMode && subText.length < 15 && !hasFile) {
              throw new Error('Tuliskan penjelasan/refleksi atau unggah bukti tugas minimal 15 karakter.');
            }

            let retakeData = null;
            let rawAiScore = 0;
            let aiFeedback = '';

            if (retakeMode) {
              const ex = (db.omrExams || []).find((e) => e.id === norm(b.examId));
              if (!ex || !(ex.questions || []).length) throw new Error('Soal ujian untuk dikerjakan ulang tidak ditemukan.');
              const qs = ex.questions || [];
              const codeMap = ex.codeMap || {};
              const details = [];
              let earned = 0, maxTotal = 0, correctCount = 0, partialCount = 0, wrongCount = 0;

              if (retakeMode === 'omr_bubble') {
                const seenCodes = {};
                const blocks = Array.isArray(b.retakeBlocks) ? b.retakeBlocks : [];
                blocks.forEach((bl, idx) => {
                  const code = norm(bl.code).toUpperCase();
                  const mapped = codeMap[code];
                  if (!mapped) return;
                  const w = Number(mapped.weight || (mapped.qType === 'pgk' ? 4 : 2));
                  maxTotal += w;
                  const ans = Array.isArray(bl.answers) ? bl.answers : [];
                  const key = Array.isArray(mapped.answer) ? mapped.answer : [];
                  const isDup = Boolean(seenCodes[code]);
                  seenCodes[code] = true;
                  let ratio = 0, status = 'salah';
                  if (!isDup) {
                    if (mapped.qType === 'pg') {
                      if (ans.length === 1 && ans[0] === key[0]) { ratio = 1; status = 'benar'; }
                    } else {
                      const good = ans.filter((x) => key.includes(x)).length;
                      const bad = ans.length - good;
                      if (good === key.length && bad === 0) { ratio = 1; status = 'benar'; }
                      else { ratio = clamp((good - bad) / (key.length || 1), 0, 1); status = ratio > 0 ? 'parsial' : 'salah'; }
                    }
                  } else {
                    status = 'duplikat';
                  }
                  const pts = Math.round(ratio * w * 100) / 100;
                  earned += pts;
                  if (status === 'benar') correctCount++;
                  else if (status === 'parsial') partialCount++;
                  else wrongCount++;
                  details.push({ slotNo: bl.slotNo || (idx + 1), questionId: mapped.questionId, code, qType: mapped.qType, text: mapped.text || '', chosen: ans, key, status, ratio, points: pts, maxPoints: w });
                });
                qs.filter((q) => q.qType === 'isian').forEach((iq) => {
                  const w = Number(iq.weight || 5);
                  maxTotal += w;
                  const txt = norm(b.retakeIsian && (b.retakeIsian[iq.id] || b.retakeIsian[iq.code])).toLowerCase();
                  const keys = (iq.acceptAnswers && iq.acceptAnswers.length ? iq.acceptAnswers : (iq.answer || [])).map((k) => norm(k).toLowerCase()).filter(Boolean);
                  let ratio = 0, status = 'salah';
                  if (txt && keys.length) {
                    if (keys.some((k) => txt === k || txt.includes(k))) { ratio = 1; status = 'benar'; }
                    else if (keys.some((k) => k.split(/\s+/).some((wrd) => wrd.length >= 4 && txt.includes(wrd)))) { ratio = 0.5; status = 'parsial'; }
                  }
                  const pts = Math.round(ratio * w * 100) / 100;
                  earned += pts;
                  if (status === 'benar') correctCount++;
                  else if (status === 'parsial') partialCount++;
                  else wrongCount++;
                  details.push({ questionId: iq.id, code: iq.code, qType: 'isian', text: iq.text || '', chosen: txt ? [txt] : [], key: keys, status, ratio, points: pts, maxPoints: w });
                });
              } else {
                qs.forEach((q, idx) => {
                  const w = Number(q.weight || (q.qType === 'isian' ? 5 : q.qType === 'pgk' ? 4 : 2));
                  maxTotal += w;
                  let ratio = 0, status = 'salah', chosen = [];
                  if (q.qType === 'isian') {
                    const txt = norm(b.retakeIsian && (b.retakeIsian[q.id] || b.retakeIsian[q.code])).toLowerCase();
                    chosen = txt ? [txt] : [];
                    const keys = (q.acceptAnswers && q.acceptAnswers.length ? q.acceptAnswers : (q.answer || [])).map((k) => norm(k).toLowerCase()).filter(Boolean);
                    if (txt && keys.length) {
                      if (keys.some((k) => txt === k || txt.includes(k))) { ratio = 1; status = 'benar'; }
                      else if (keys.some((k) => k.split(/\s+/).some((wrd) => wrd.length >= 4 && txt.includes(wrd)))) { ratio = 0.5; status = 'parsial'; }
                    }
                  } else {
                    chosen = Array.isArray(b.retakeAnswers && b.retakeAnswers[q.id]) ? b.retakeAnswers[q.id] : [];
                    const key = Array.isArray(q.answer) ? q.answer : [];
                    if (q.qType === 'pg') {
                      if (chosen.length === 1 && chosen[0] === key[0]) { ratio = 1; status = 'benar'; }
                    } else {
                      const good = chosen.filter((x) => key.includes(x)).length;
                      const bad = chosen.length - good;
                      if (good === key.length && bad === 0) { ratio = 1; status = 'benar'; }
                      else { ratio = clamp((good - bad) / (key.length || 1), 0, 1); status = ratio > 0 ? 'parsial' : 'salah'; }
                    }
                  }
                  const pts = Math.round(ratio * w * 100) / 100;
                  earned += pts;
                  if (status === 'benar') correctCount++;
                  else if (status === 'parsial') partialCount++;
                  else wrongCount++;
                  details.push({ slotNo: idx + 1, questionId: q.id, code: q.code || '', qType: q.qType || 'pg', text: q.text || '', chosen, key: q.answer || [], status, ratio, points: pts, maxPoints: w });
                });
              }

              rawAiScore = maxTotal > 0 ? clamp(Math.round((earned / maxTotal) * 100), 0, 98) : 0;
              retakeData = {
                mode: retakeMode,
                earned: Math.round(earned * 100) / 100,
                maxTotal: Math.round(maxTotal * 100) / 100,
                correctCount,
                partialCount,
                wrongCount,
                totalCount: details.length,
                rawScore: rawAiScore,
                details
              };
              if (!subText) {
                subText = `Mengerjakan ulang mandiri via ${retakeMode === 'omr_bubble' ? 'OMR Bubble 5×5' : 'Online'} (${correctCount}/${details.length} benar, skor murni ${rawAiScore}).`;
              }
              aiFeedback = `Pengerjaan ulang mandiri (${retakeMode === 'omr_bubble' ? 'OMR Bubble 5×5' : 'Online'}): ${correctCount} benar, ${partialCount} parsial, ${wrongCount} salah (Skor murni ${rawAiScore}).`;
            } else {
              const wc = wordCount(subText);
              rawAiScore = clamp(68 + Math.min(28, Math.round(wc * 0.45)) + (hasFile ? 6 : 0), 60, 98);
              aiFeedback = `Tugas ${mode} dinilai otomatis (${wc} kata).` + (mode === 'remedial' && rawAiScore > cfg.remedialMaxCap ? ` Disesuaikan ke batas maksimal remedial (${cfg.remedialMaxCap}).` : '');
            }

            const origScore = Number(b.originalScore || 0);
            const cappedScore = mode === 'remedial'
              ? Math.min(rawAiScore, cfg.remedialMaxCap)
              : Math.min(Math.max(origScore, Math.min(origScore + cfg.pengayaanMaxBonus, rawAiScore)), cfg.pengayaanMaxCap);
            const finalExamScore = Math.min(98, Math.max(origScore, cappedScore));
            const targetScore = b.targetScore !== undefined && b.targetScore !== '' ? clamp(Number(b.targetScore), 0, 98) : '';
            const now = nowIso();
            if (!Array.isArray(db.remedialSubmissions)) db.remedialSubmissions = [];
            const reviseId = norm(b.reviseId);
            const revIdx = reviseId ? db.remedialSubmissions.findIndex((x) => x.id === reviseId && x.siswaId === sw.id) : -1;
            const prevRec = revIdx >= 0 ? db.remedialSubmissions[revIdx] : null;
            const fileNameOut = norm(b.fileName) || (b.fileData && norm(b.fileData.fileName)) || (prevRec ? norm(prevRec.fileName) : '');
            const fileUrlOut = (b.fileData && b.fileData.dataUrl && String(b.fileData.dataUrl).length <= 160000) ? b.fileData.dataUrl : (prevRec ? norm(prevRec.fileUrl) : '');

            const rec = {
              id: prevRec ? prevRec.id : uid('REM-'),
              siswaId: sw.id,
              studentName: sw.nama,
              kelas: sw.kelas,
              examId: norm(b.examId),
              examTitle: norm(b.examTitle) || norm(b.examId),
              mode,
              optionType: norm(b.optionType) || 'mengerjakan_ulang',
              optionLabel: norm(b.optionLabel) || norm(b.optionType),
              submissionText: subText,
              fileName: fileNameOut,
              fileUrl: fileUrlOut,
              targetScore,
              rawAiScore,
              cappedScore,
              finalExamScore,
              aiFeedback,
              status: 'dinilai_ai',
              submittedAt: now,
              gradedAt: now,
              retakeMode,
              retakeData,
              teacherFeedback: ''
            };
            if (revIdx >= 0) db.remedialSubmissions[revIdx] = rec;
            else db.remedialSubmissions.unshift(rec);
            saveDb(db);
            return { ok: true, submission: rec };
          }

          case 't_remedialList': {
            requireAuth(db, b.token, 'guru');
            const cfg = {
              formulaMode: 'adaptive_best',
              harianMode: 'max',
              wHigher: 60,
              wLower: 40,
              wModul: 40,
              wUlangan: 35,
              wUas: 25,
              remedialMaxCap: 78,
              pengayaanMaxCap: 95,
              pengayaanMaxBonus: 5,
              kktp: 75,
              ...(db.raporConfig || {})
            };
            return { ok: true, submissions: db.remedialSubmissions || [], raporConfig: cfg, uasScores: db.uasScores || {}, peerAvgs: computePeerAvgsLocal(db) };
          }

          case 't_saveUasScores': {
            requireAuth(db, b.token, 'guru');
            if (!db.uasScores || typeof db.uasScores !== 'object') db.uasScores = {};
            const incoming = b.scores || {};
            Object.keys(incoming).forEach((sid) => {
              const v = incoming[sid];
              if (v === '' || v === null || v === undefined) delete db.uasScores[sid];
              else db.uasScores[sid] = clamp(Number(v), 0, 98);
            });
            saveDb(db);
            return { ok: true, uasScores: db.uasScores };
          }

          case 't_saveRaporConfig': {
            requireAuth(db, b.token, 'guru');
            const c = b.raporConfig || {};
            const fMode = c.formulaMode === 'weighted_classic' ? 'weighted_classic' : 'adaptive_best';
            const hMode = ['max', 'avg', 'modul_only', 'ulangan_only', 'sebaya_only'].includes(c.harianMode) ? c.harianMode : 'max';
            db.raporConfig = {
              formulaMode: fMode,
              harianMode: hMode,
              wHigher: clamp(Number(c.wHigher ?? 60), 0, 100),
              wLower: clamp(Number(c.wLower ?? 40), 0, 100),
              wModul: clamp(Number(c.wModul ?? 40), 0, 100),
              wUlangan: clamp(Number(c.wUlangan ?? 35), 0, 100),
              wUas: clamp(Number(c.wUas ?? 25), 0, 100),
              remedialMaxCap: clamp(Number(c.remedialMaxCap ?? 78), 50, 98),
              pengayaanMaxCap: clamp(Number(c.pengayaanMaxCap ?? 95), 75, 98),
              pengayaanMaxBonus: clamp(Number(c.pengayaanMaxBonus ?? 5), 0, 25),
              kktp: clamp(Number(c.kktp ?? 75), 50, 100)
            };
            saveDb(db);
            return { ok: true, raporConfig: db.raporConfig };
          }

          case 't_overrideRemedial': {
            requireAuth(db, b.token, 'guru');
            if (!Array.isArray(db.remedialSubmissions)) db.remedialSubmissions = [];
            const item = db.remedialSubmissions.find((x) => x.id === norm(b.id));
            if (!item) throw new Error('Pengajuan remedial/pengayaan tidak ditemukan.');
            const st = norm(b.status);
            if (st) item.status = st;
            if (st === 'perlu_revisi') {
              const fb = norm(b.teacherFeedback) || norm(b.note) || 'Perlu perbaikan sesuai catatan guru.';
              item.teacherFeedback = fb;
              item.aiFeedback = fb;
              const scanRow = (db.omrScans || []).find((sc) => sc.examId === item.examId && sc.siswaId === item.siswaId);
              item.finalExamScore = scanRow ? Number(scanRow.totalScore || 0) : 0;
            } else {
              if (b.cappedScore !== undefined && b.cappedScore !== '') {
                const sc = clamp(Number(b.cappedScore), 0, 98);
                item.cappedScore = sc;
                item.finalExamScore = sc;
              }
              if (b.teacherFeedback !== undefined && norm(b.teacherFeedback)) item.teacherFeedback = norm(b.teacherFeedback);
              if (b.note !== undefined && norm(b.note)) item.aiFeedback = norm(b.note);
            }
            item.gradedAt = nowIso();
            saveDb(db);
            return { ok: true, submission: item };
          }

          case 't_reviewIntegrity': {
            const actor = requireAuth(db, b.token, 'guru');
            const p = db.progress.find((x) => x.id === norm(b.progressId));
            if (!p) throw new Error('Data progres modul tidak ditemukan.');
            const mod = db.modules.find((m) => m.id === p.moduleId);
            const ig = ensureIntegrityObj(p);
            if (norm(b.decision) === 'reset') {
              db.attempts = (db.attempts || []).filter((a) => !(a.siswaId === p.siswaId && a.moduleId === p.moduleId));
              p.pretestAttempts = 0; p.pretestBest = null; p.pretestDoneAt = '';
              p.materialDoneAt = '';
              p.reflectionText = ''; p.reflectionSelf = {}; p.reflectionSubmittedAt = ''; p.reflectionLevels = {}; p.reflectionScore = null; p.reflectionFeedback = '';
              p.independentText = ''; p.independentSelf = {}; p.independentSubmittedAt = ''; p.independentLevels = {}; p.independentScore = null; p.independentFeedback = '';
              p.projectText = ''; p.projectSelf = {}; p.projectSubmittedAt = ''; p.projectLevels = {}; p.projectScore = null; p.projectFeedback = '';
              p.finalAttempts = 0; p.finalBest = null; p.finalDoneAt = '';
              p.totalScore = null; p.predicate = ''; p.passed = false; p.gradedBy = '';
              p.integrityFlag = false;
              p.integrity = { flagged: false, severity: 'bersih', penalty: 0, pendingReview: false, teacherApproved: false, flags: [] };
              p.teacherNote = norm(b.note) || 'Tahapan modul direset oleh Guru untuk dikerjakan ulang secara jujur.';
              p.updatedAt = nowIso();
              saveDb(db);
              return { ok: true, progress: p };
            }
            ig.teacherApproved = true;
            ig.pendingReview = false;
            ig.approvedBy = actor.rec.email;
            ig.approvedAt = nowIso();
            if (norm(b.note)) p.teacherNote = norm(b.note);
            const kkm = mod ? Number(mod.kkm || 75) : 75;
            const eff = b.overrideScore !== undefined && b.overrideScore !== ''
              ? clamp(Number(b.overrideScore), 0, 100)
              : (ig.authenticScore != null ? Number(ig.authenticScore) : Number(p.totalScore || 0));
            if (b.overrideScore !== undefined && b.overrideScore !== '') {
              p.totalScore = eff;
              ig.authenticScore = eff;
            }
            p.predicate = predicateOf(eff);
            p.passed = eff >= kkm || Boolean(b.forceUnlock);
            p.gradedBy = `Diverifikasi Guru (${actor.rec.nama})`;
            p.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, progress: p };
          }

          case 't_bulkUpdateModules': {
            requireAuth(db, b.token, 'guru');
            const ids = Array.isArray(b.moduleIds) ? b.moduleIds : [];
            if (!ids.length) throw new Error('Pilih minimal satu modul untuk diubah massal.');
            let updated = 0;
            db.modules.forEach((m) => {
              if (!ids.includes(m.id)) return;
              if (b.weights && typeof b.weights === 'object') {
                const curW = weightsOf(m);
                m.weights = {
                  reflection: b.enableReflection === false ? 0 : (b.weights.reflection !== undefined ? Number(b.weights.reflection) : curW.reflection),
                  independent: b.enableIndependent === false ? 0 : (b.weights.independent !== undefined ? Number(b.weights.independent) : curW.independent),
                  project: b.enableProject === false ? 0 : (b.weights.project !== undefined ? Number(b.weights.project) : curW.project),
                  test: b.weights.test !== undefined ? Number(b.weights.test) : curW.test
                };
              }
              if (b.kkm !== undefined && b.kkm !== '') m.kkm = clamp(Number(b.kkm), 0, 100);
              if (b.published !== undefined && b.published !== '') m.published = Boolean(b.published === true || String(b.published) === 'true');
              if (b.minWords !== undefined && b.minWords !== '') {
                const mw = clamp(Number(b.minWords), 5, 500);
                ['reflection', 'independent', 'project'].forEach((k) => {
                  m[k] = { ...(m[k] || {}), minWords: mw };
                });
              }
              updated++;
            });
            saveDb(db);
            return { ok: true, updated };
          }

          /* ======================= PENILAIAN SEBAYA, PRESENTASI & KELOMPOK CERDAS ======================= */
          case 'peer_bootstrap': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const allGroups = db.peerGroups || [];
            const myGroups = allGroups.filter((g) => g.leaderId === sw.id || (g.members || []).some((m) => m.siswaId === sw.id));
            const myGroupIds = myGroups.map((g) => g.id);
            const isDummyActor = sw.jenis === 'dummy' || norm(sw.kelas).toUpperCase() === 'X.DUMMY';
            const dummyIdSet = new Set((db.siswa || []).filter((s) => s.jenis === 'dummy' || norm(s.kelas).toUpperCase() === 'X.DUMMY').map((s) => s.id));
            const posts = (db.peerPosts || []).filter((p) => {
              const pIsDummy = norm(p.kelas).toUpperCase() === 'X.DUMMY' || dummyIdSet.has(p.authorId);
              if (isDummyActor !== pIsDummy) return false;
              if (p.authorId === sw.id || (p.groupId && myGroupIds.includes(p.groupId))) return true;
              const sc = p.audienceScope || 'class';
              if (sc === 'school') return true;
              if (sc === 'grade') return String(p.gradeLevel) === String(sw.gradeLevel);
              if (sc === 'class') return norm(p.kelas).toUpperCase() === norm(sw.kelas).toUpperCase();
              if (sc === 'selected') {
                const tg = Array.isArray(p.audienceTargets) ? p.audienceTargets : [];
                return tg.includes(sw.id) || tg.includes(norm(sw.kelas).toUpperCase()) || myGroupIds.some((gid) => tg.includes(gid));
              }
              return norm(p.kelas).toUpperCase() === norm(sw.kelas).toUpperCase();
            }).sort((a, c) => String(c.createdAt || '').localeCompare(String(a.createdAt || '')));
            const visIds = new Set(posts.map((p) => p.id));
            const reviews = (db.peerReviews || []).filter((r) => visIds.has(r.postId));
            const classGroups = allGroups.filter((g) => norm(g.kelas).toUpperCase() === norm(sw.kelas).toUpperCase() || myGroupIds.includes(g.id));
            const myInterview = (db.peerInterviews || []).find((iv) => iv.siswaId === sw.id) || null;
            const classInterviewCount = (db.peerInterviews || []).filter((iv) => norm(iv.kelas).toUpperCase() === norm(sw.kelas).toUpperCase()).length;
            const tasks = (db.peerTasks || []).filter((t) => norm(t.kelas).toUpperCase() === norm(sw.kelas).toUpperCase() || t.creatorId === sw.id || (t.targetIds || []).includes(sw.id))
              .sort((a, c) => String(c.createdAt || '').localeCompare(String(a.createdAt || '')));
            const tIds = new Set(tasks.map((t) => t.id));
            const taskSubmissions = (db.peerTaskSubs || []).filter((s) => tIds.has(s.taskId));
            const peers = (db.siswa || []).filter((s) => s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba' && ((s.jenis === 'dummy' || norm(s.kelas).toUpperCase() === 'X.DUMMY') === isDummyActor)).map((s) => ({ id: s.id, nama: s.nama, kelas: s.kelas, gradeLevel: String(s.gradeLevel || '') }));
            return { ok: true, posts, reviews, groups: classGroups, myGroupIds, myInterview, classInterviewCount, tasks, taskSubmissions, peers };
          }

          case 'peer_savePost': {
            const actor = requireAuth(db, b.token, 'any');
            const sw = actor.rec;
            const p = b.post || {};
            if (!norm(p.title)) throw new Error('Judul karya atau presentasi wajib diisi.');
            const now = nowIso();
            const id = norm(p.id) || uid('PPOST-');
            const idx = (db.peerPosts || []).findIndex((x) => x.id === id);
            const cur = idx >= 0 ? db.peerPosts[idx] : null;
            if (cur && actor.role !== 'guru' && cur.authorId !== sw.id) {
              const curGrp = cur.groupId ? (db.peerGroups || []).find((g) => g.id === cur.groupId) : null;
              const inGrp = curGrp && (curGrp.leaderId === sw.id || (curGrp.members || []).some((m) => m.siswaId === sw.id));
              if (!inGrp) throw new Error('Hanya pembuat karya, anggota kelompok, atau guru yang dapat mengubah kiriman ini.');
            }
            const grp = norm(p.groupId) ? (db.peerGroups || []).find((g) => g.id === norm(p.groupId)) : null;
            const rec = {
              id,
              authorId: cur ? cur.authorId : (sw.id || sw.email || 'GURU'),
              authorName: cur ? cur.authorName : (sw.nama || 'Guru'),
              kelas: cur ? cur.kelas : (norm(p.kelas) || sw.kelas || ''),
              gradeLevel: cur ? cur.gradeLevel : String(p.gradeLevel || sw.gradeLevel || '10'),
              groupId: norm(p.groupId),
              groupName: norm(p.groupName) || (grp ? grp.name : ''),
              postKind: p.postKind === 'presentasi' ? 'presentasi' : 'karya',
              title: norm(p.title),
              topic: norm(p.topic),
              subject: norm(p.subject) || 'Akidah Akhlak',
              description: String(p.description || ''),
              fileUrl: norm(p.fileUrl) || (b.filePayload && b.filePayload.fileName ? `#local-file:${b.filePayload.fileName}` : (cur ? cur.fileUrl : '')),
              fileName: (b.filePayload && b.filePayload.fileName) || norm(p.fileName) || (cur ? cur.fileName : ''),
              plan: p.plan || {},
              audienceScope: norm(p.audienceScope) || 'class',
              audienceTargets: Array.isArray(p.audienceTargets) ? p.audienceTargets : [],
              assessorScope: norm(p.assessorScope) || 'class',
              assessorTargets: Array.isArray(p.assessorTargets) ? p.assessorTargets : [],
              rubricMode: p.rubricMode === 'custom' ? 'custom' : 'system',
              rubric: Array.isArray(p.rubric) ? p.rubric : [],
              assessmentEnabled: p.assessmentEnabled !== false,
              teacherOverrides: cur ? (cur.teacherOverrides || {}) : {},
              createdAt: cur ? cur.createdAt : now,
              updatedAt: now
            };
            if (!Array.isArray(db.peerPosts)) db.peerPosts = [];
            if (idx >= 0) db.peerPosts[idx] = rec; else db.peerPosts.push(rec);
            saveDb(db);
            return { ok: true, post: rec };
          }

          case 'peer_deletePost': {
            const actor = requireAuth(db, b.token, 'any');
            const sw = actor.rec;
            const id = norm(b.postId);
            const cur = (db.peerPosts || []).find((x) => x.id === id);
            if (!cur) throw new Error('Kiriman karya/presentasi tidak ditemukan.');
            if (actor.role !== 'guru' && cur.authorId !== sw.id) {
              const curGrp = cur.groupId ? (db.peerGroups || []).find((g) => g.id === cur.groupId) : null;
              const inGrp = curGrp && (curGrp.leaderId === sw.id || (curGrp.members || []).some((m) => m.siswaId === sw.id));
              if (!inGrp) throw new Error('Hanya pembuat karya, anggota kelompok, atau guru yang dapat menghapus kiriman ini.');
            }
            const linkedTaskIds = new Set((db.peerTasks || []).filter((t) => t.postId === id).map((t) => t.id));
            db.peerPosts = (db.peerPosts || []).filter((p) => p.id !== id);
            db.peerReviews = (db.peerReviews || []).filter((r) => r.postId !== id);
            db.peerTasks = (db.peerTasks || []).filter((t) => t.postId !== id);
            db.peerTaskSubs = (db.peerTaskSubs || []).filter((s) => !linkedTaskIds.has(s.taskId));
            saveDb(db);
            return { ok: true };
          }

          case 'peer_toggleAssess':
          case 't_peerTogglePost': {
            const actor = requireAuth(db, b.token, action === 't_peerTogglePost' ? 'guru' : 'siswa');
            const post = (db.peerPosts || []).find((x) => x.id === norm(b.postId));
            if (!post) throw new Error('Kiriman tidak ditemukan.');
            if (b.enabled !== undefined) post.assessmentEnabled = Boolean(b.enabled);
            if (b.allowInternalPeerAssess !== undefined || b.allowInternalSelfAssess !== undefined) {
              if (!post.plan || typeof post.plan !== 'object') post.plan = {};
              if (b.allowInternalPeerAssess !== undefined) {
                post.plan.allowInternalPeerAssess = Boolean(b.allowInternalPeerAssess);
                if (!post.plan.allowInternalPeerAssess) post.plan.allowInternalSelfAssess = false;
              }
              if (b.allowInternalSelfAssess !== undefined) {
                if (b.allowInternalSelfAssess && !post.plan.allowInternalPeerAssess) post.plan.allowInternalPeerAssess = true;
                post.plan.allowInternalSelfAssess = Boolean(b.allowInternalSelfAssess);
              }
            }
            post.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, post };
          }

          case 'peer_submitReview': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const post = (db.peerPosts || []).find((x) => x.id === norm(b.postId));
            if (!post) throw new Error('Karya/presentasi tidak ditemukan.');
            if (!post.assessmentEnabled) throw new Error('Penilaian sebaya untuk karya ini sedang dinonaktifkan.');
            const grp = post.groupId ? (db.peerGroups || []).find((g) => g.id === post.groupId) : null;
            const isSameGroup = (post.authorId === sw.id) || (grp && (grp.leaderId === sw.id || (grp.members || []).some((m) => m.siswaId === sw.id)));
            const plan = post.plan || {};
            const allowInt = Boolean(plan.allowInternalPeerAssess);
            const allowSelf = Boolean(allowInt && plan.allowInternalSelfAssess);
            if (isSameGroup && post.groupId && !allowInt) {
              throw new Error('Penilaian internal antar anggota kelompok sedang dinonaktifkan oleh ketua kelompok.');
            }
            const entries = Array.isArray(b.entries) ? b.entries : [];
            if (!entries.length) throw new Error('Minimal satu penilaian anggota/karya wajib diisi.');
            const now = nowIso();
            const saved = [];
            entries.forEach((ent) => {
              const targetId = norm(ent.targetMemberId) || post.authorId;
              const targetName = norm(ent.targetMemberName) || post.authorName;
              if (targetId === sw.id && !allowSelf) return;
              const rid = `PREV-${post.id}-${sw.id}-${targetId}`;
              const idx = (db.peerReviews || []).findIndex((x) => x.id === rid);
              const rec = {
                id: rid,
                postId: post.id,
                reviewerId: sw.id,
                reviewerName: sw.nama,
                reviewerKelas: sw.kelas,
                reviewerGroupId: norm(b.reviewerGroupId),
                reviewerGroupName: norm(b.reviewerGroupName),
                targetMemberId: targetId,
                targetMemberName: targetName,
                criteriaScores: ent.criteriaScores || {},
                commentText: norm(ent.commentText),
                suggestedScore: clamp(Number(ent.suggestedScore ?? 75), 0, 98),
                scoreMode: ent.scoreMode === 'manual' ? 'manual' : 'comment_auto',
                finalScore: clamp(Number(ent.finalScore ?? ent.suggestedScore ?? 75), 0, 98),
                reflection: b.reflection || {},
                fairnessFlags: Array.isArray(ent.fairnessFlags) ? ent.fairnessFlags : [],
                createdAt: idx >= 0 ? db.peerReviews[idx].createdAt : now,
                updatedAt: now
              };
              if (!Array.isArray(db.peerReviews)) db.peerReviews = [];
              if (idx >= 0) db.peerReviews[idx] = rec; else db.peerReviews.push(rec);
              saved.push(rec);
            });
            if (!saved.length) throw new Error('Anda tidak dapat menilai diri sendiri.');
            saveDb(db);
            return { ok: true, reviews: saved };
          }

          case 'peer_saveGroup': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const g = b.group || {};
            if (!norm(g.name)) throw new Error('Nama kelompok wajib diisi.');
            const now = nowIso();
            const id = norm(g.id) || uid('PGRP-');
            const idx = (db.peerGroups || []).findIndex((x) => x.id === id);
            const members = Array.isArray(g.members) ? g.members.slice() : [];
            if (!members.some((m) => m.siswaId === sw.id)) {
              members.unshift({ siswaId: sw.id, nama: sw.nama, role: 'Ketua / Koordinator' });
            }
            const rec = {
              id,
              kelas: norm(g.kelas) || sw.kelas,
              gradeLevel: String(g.gradeLevel || sw.gradeLevel || '10'),
              name: norm(g.name),
              topic: norm(g.topic),
              leaderId: norm(g.leaderId) || sw.id,
              leaderName: norm(g.leaderName) || sw.nama,
              members,
              creationMode: norm(g.creationMode) || 'manual',
              status: norm(g.status) || 'aktif',
              createdAt: idx >= 0 ? db.peerGroups[idx].createdAt : now,
              updatedAt: now
            };
            if (!Array.isArray(db.peerGroups)) db.peerGroups = [];
            if (idx >= 0) db.peerGroups[idx] = rec; else db.peerGroups.push(rec);
            saveDb(db);
            return { ok: true, group: rec };
          }

          case 'peer_submitInterview': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const iv = b.interview || {};
            const now = nowIso();
            const id = `PIV-${sw.id}`;
            const idx = (db.peerInterviews || []).findIndex((x) => x.id === id);
            const cur = idx >= 0 ? db.peerInterviews[idx] : null;
            const rec = {
              id,
              siswaId: sw.id,
              studentName: sw.nama,
              kelas: sw.kelas,
              gradeLevel: String(sw.gradeLevel || '10'),
              learningStyle: norm(iv.learningStyle) || 'Visual',
              preferredRole: norm(iv.preferredRole) || 'Pembicara',
              preferredTopics: Array.isArray(iv.preferredTopics) ? iv.preferredTopics : [],
              speakingComfort: clamp(Number(iv.speakingComfort ?? 3), 1, 5),
              collabNote: norm(iv.collabNote),
              status: cur && cur.status === 'terbentuk' && !b.reopen ? 'terbentuk' : 'siap',
              assignedGroupId: cur ? (cur.assignedGroupId || '') : '',
              updatedAt: now
            };
            if (!Array.isArray(db.peerInterviews)) db.peerInterviews = [];
            if (idx >= 0) db.peerInterviews[idx] = rec; else db.peerInterviews.push(rec);
            saveDb(db);
            return { ok: true, interview: rec };
          }

          case 'peer_saveTask': {
            const actor = requireAuth(db, b.token, 'any');
            const sw = actor.rec;
            const t = b.task || {};
            if (!norm(t.title) || !norm(t.instructions)) throw new Error('Judul dan instruksi tugas wajib diisi.');
            const now = nowIso();
            const id = norm(t.id) || uid('PTSK-');
            const idx = (db.peerTasks || []).findIndex((x) => x.id === id);
            const cur = idx >= 0 ? db.peerTasks[idx] : null;
            const rec = {
              id,
              postId: norm(t.postId),
              creatorId: cur ? cur.creatorId : (sw.id || sw.email || 'GURU'),
              creatorName: cur ? cur.creatorName : (sw.nama || 'Guru'),
              groupId: norm(t.groupId),
              groupName: norm(t.groupName),
              kelas: norm(t.kelas) || (cur ? cur.kelas : (sw.kelas || '')),
              title: norm(t.title),
              instructions: String(t.instructions || ''),
              targetType: norm(t.targetType) || 'class',
              targetIds: Array.isArray(t.targetIds) ? t.targetIds : [],
              rubric: Array.isArray(t.rubric) ? t.rubric : [],
              assessmentEnabled: t.assessmentEnabled !== false,
              createdAt: cur ? cur.createdAt : now,
              updatedAt: now
            };
            if (!Array.isArray(db.peerTasks)) db.peerTasks = [];
            if (idx >= 0) db.peerTasks[idx] = rec; else db.peerTasks.push(rec);
            saveDb(db);
            return { ok: true, task: rec };
          }

          case 'peer_deleteTask': {
            const actor = requireAuth(db, b.token, 'any');
            const sw = actor.rec;
            const id = norm(b.taskId);
            const cur = (db.peerTasks || []).find((x) => x.id === id);
            if (!cur) return { ok: true };
            if (actor.role !== 'guru' && cur.creatorId !== sw.id) {
              const curGrp = cur.groupId ? (db.peerGroups || []).find((g) => g.id === cur.groupId) : null;
              const inGrp = curGrp && (curGrp.leaderId === sw.id || (curGrp.members || []).some((m) => m.siswaId === sw.id));
              if (!inGrp) throw new Error('Hanya pembuat tugas, anggota kelompok, atau guru yang dapat menghapus tugas audiens ini.');
            }
            db.peerTasks = (db.peerTasks || []).filter((t) => t.id !== id);
            db.peerTaskSubs = (db.peerTaskSubs || []).filter((s) => s.taskId !== id);
            saveDb(db);
            return { ok: true };
          }

          case 'peer_submitTaskWork': {
            const actor = requireAuth(db, b.token, 'siswa');
            const sw = actor.rec;
            const taskId = norm(b.taskId);
            const now = nowIso();
            const id = `PTSUB-${taskId}-${sw.id}`;
            const idx = (db.peerTaskSubs || []).findIndex((x) => x.id === id);
            const cur = idx >= 0 ? db.peerTaskSubs[idx] : null;
            const rec = {
              id,
              taskId,
              siswaId: sw.id,
              studentName: sw.nama,
              kelas: sw.kelas,
              answerText: String(b.answerText || ''),
              fileUrl: norm(b.fileUrl) || (b.filePayload && b.filePayload.fileName ? `#local-file:${b.filePayload.fileName}` : (cur ? cur.fileUrl : '')),
              fileName: (b.filePayload && b.filePayload.fileName) || norm(b.fileName) || (cur ? cur.fileName : ''),
              score: cur ? cur.score : null,
              comment: cur ? cur.comment : '',
              gradedBy: cur ? cur.gradedBy : '',
              submittedAt: now,
              gradedAt: cur ? cur.gradedAt : ''
            };
            if (!Array.isArray(db.peerTaskSubs)) db.peerTaskSubs = [];
            if (idx >= 0) db.peerTaskSubs[idx] = rec; else db.peerTaskSubs.push(rec);
            saveDb(db);
            return { ok: true, submission: rec };
          }

          case 'peer_gradeTaskWork': {
            const actor = requireAuth(db, b.token, 'any');
            const sub = (db.peerTaskSubs || []).find((x) => x.id === norm(b.submissionId));
            if (!sub) throw new Error('Jawaban tugas tidak ditemukan.');
            sub.score = clamp(Number(b.score ?? 75), 0, 98);
            sub.comment = norm(b.comment);
            sub.gradedBy = actor.rec.nama + (actor.role === 'guru' ? ' (Guru)' : ' (Penilai Sebaya)');
            sub.gradedAt = nowIso();
            saveDb(db);
            return { ok: true, submission: sub };
          }

          case 't_peerBootstrap': {
            requireAuth(db, b.token, 'guru');
            return {
              ok: true,
              posts: (db.peerPosts || []).slice().sort((a, c) => String(c.createdAt || '').localeCompare(String(a.createdAt || ''))),
              reviews: db.peerReviews || [],
              groups: db.peerGroups || [],
              interviews: db.peerInterviews || [],
              tasks: db.peerTasks || [],
              taskSubmissions: db.peerTaskSubs || [],
              peerAvgs: computePeerAvgsLocal(db)
            };
          }

          case 't_peerGenerateGroups': {
            requireAuth(db, b.token, 'guru');
            const kelas = norm(b.kelas).toUpperCase();
            if (!kelas) throw new Error('Pilih kelas terlebih dahulu.');
            const groupCount = clamp(Number(b.groupCount || 4), 2, 12);
            const topics = Array.isArray(b.topics) ? b.topics.filter(Boolean) : [];
            const ivs = (db.peerInterviews || []).filter((iv) => norm(iv.kelas).toUpperCase() === kelas);
            if (ivs.length < 2) throw new Error(`Minimal 2 siswa di kelas ${kelas} sudah mengisi form wawancara kepribadian terlebih dahulu.`);
            const roleRank = { Pemimpin: 1, Pembicara: 2, 'Kreator Media': 3, 'Peneliti Materi': 4, Moderator: 5 };
            ivs.sort((a, c) => ((roleRank[a.preferredRole] || 9) - (roleRank[c.preferredRole] || 9)) || (Number(c.speakingComfort || 3) - Number(a.speakingComfort || 3)));
            const actualCount = Math.min(groupCount, ivs.length);
            const buckets = Array.from({ length: actualCount }, () => []);
            ivs.forEach((iv, idx) => {
              const round = Math.floor(idx / actualCount);
              const pos = idx % actualCount;
              const bi = round % 2 === 0 ? pos : (actualCount - 1 - pos);
              buckets[bi].push(iv);
            });
            const now = nowIso();
            const createdGroups = [];
            buckets.forEach((mList, idx) => {
              if (!mList.length) return;
              const leader = mList.slice().sort((a, c) => ((c.preferredRole === 'Pemimpin' ? 10 : 0) + Number(c.speakingComfort || 3)) - ((a.preferredRole === 'Pemimpin' ? 10 : 0) + Number(a.speakingComfort || 3)))[0];
              const tCnt = {};
              mList.forEach((m) => (m.preferredTopics || []).forEach((tp) => { tCnt[tp] = (tCnt[tp] || 0) + 1; }));
              const topTopic = topics[idx] || Object.keys(tCnt).sort((a, c) => tCnt[c] - tCnt[a])[0] || `Materi Kelompok ${idx + 1}`;
              const gid = uid('PGRP-');
              const grp = {
                id: gid,
                kelas,
                gradeLevel: leader.gradeLevel || '10',
                name: `Kelompok ${idx + 1} (${kelas})`,
                topic: topTopic,
                leaderId: leader.siswaId,
                leaderName: leader.studentName,
                members: mList.map((m) => ({ siswaId: m.siswaId, nama: m.studentName, role: m.preferredRole || 'Anggota', personality: m.learningStyle || 'Visual', speakingLevel: m.speakingComfort })),
                creationMode: 'interview_auto',
                status: 'aktif',
                createdAt: now,
                updatedAt: now
              };
              db.peerGroups.push(grp);
              createdGroups.push(grp);
              mList.forEach((m) => { m.status = 'terbentuk'; m.assignedGroupId = gid; m.updatedAt = now; });
            });
            saveDb(db);
            return { ok: true, groups: createdGroups };
          }

          case 't_peerOverrideScore': {
            const actor = requireAuth(db, b.token, 'guru');
            const post = (db.peerPosts || []).find((x) => x.id === norm(b.postId));
            if (!post) throw new Error('Karya/presentasi tidak ditemukan.');
            const sid = norm(b.siswaId);
            if (!post.teacherOverrides) post.teacherOverrides = {};
            if (b.score === '' || b.score === null || b.score === undefined) delete post.teacherOverrides[sid];
            else post.teacherOverrides[sid] = { score: clamp(Number(b.score), 0, 98), note: norm(b.note), updatedBy: actor.rec.nama, updatedAt: nowIso() };
            post.updatedAt = nowIso();
            saveDb(db);
            return { ok: true, post };
          }

          case 't_peerDeletePost': {
            requireAuth(db, b.token, 'guru');
            const id = norm(b.postId);
            const linkedTaskIds = new Set((db.peerTasks || []).filter((t) => t.postId === id).map((t) => t.id));
            db.peerPosts = (db.peerPosts || []).filter((p) => p.id !== id);
            db.peerReviews = (db.peerReviews || []).filter((r) => r.postId !== id);
            db.peerTasks = (db.peerTasks || []).filter((t) => t.postId !== id);
            db.peerTaskSubs = (db.peerTaskSubs || []).filter((s) => !linkedTaskIds.has(s.taskId));
            saveDb(db);
            return { ok: true };
          }

          default:
            throw new Error('Aksi belum didukung: ' + action);
        }
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : String(err) };
      }
    }
  };
})();
