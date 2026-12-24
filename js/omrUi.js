/**
 * OMR UI CONTROLLER v1.0 — PORTAL GURU: ULANGAN HARIAN OMR & LEMBAR SOAL ACAK
 * Terintegrasi langsung ke tab "📝 Ulangan OMR" pada Portal Utama Guru (js/app.js).
 */
(function () {
  const omrState = {
    loaded: false,
    subTab: 'hub', // 'hub' | 'recap' | 'config' | 'print' | 'scan'
    hubFilter: 'all', // 'all' | 'planned' | 'active' | 'completed'
    hubKelas: 'all',
    exams: [],
    scans: [],
    classCfg: null,
    activeExamId: '',
    draftExam: null,
    // Bank soal LMS picker
    lmsPickCourse: 'all',
    lmsPickPg: 10,
    lmsPickPgk: 5,
    // Print & jsPDF options (QR Universal default ON agar LJK lama selalu bisa dipakai ulang!)
    printKelas: '',
    printCopies: 2,
    printUniversalQr: true,
    printPerSheet: 6,
    printTwoCol: true,
    printIncludeGuide: true,
    printPaperSize: 'A4', // 'A4' | 'F4' | 'Legal' | 'Letter'
    // Scanner state, Live OpenCV.js Stabilizer & Auto-Save 5 detik
    scanSheetMode: 'auto', // 'auto' | 'single' | 'a4_split2'
    scanKelas: '',
    cameraStream: null,
    cameraActive: false,
    liveAutoCapture: true,
    liveScannerCtrl: null,
    scanPanels: [], // hasil scan terkini (1 atau 2 panel jika A4 dibagi 2)
    autoSaveEnabled: (function () { try { return localStorage.getItem('lms_omr_autosave_enabled') !== '0'; } catch (e) { return true; } })(),
    autoSaveSeconds: (function () { try { return Math.max(2, Math.min(60, Number(localStorage.getItem('lms_omr_autosave_sec') || 5))); } catch (e) { return 5; } })(),
    autoSaveTimerId: null,
    slotViewAll: false,
    recentCropsByScanId: {},
    // Recap filter
    recapExamId: 'all',
    recapKelas: 'all'
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }
  function fmtDate(iso) {
    if (!iso) return '-';
    try { return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return iso; }
  }

  function fmtShortDate(ymd) {
    if (!ymd) return 'Jadwal Fleksibel';
    try {
      const d = new Date(ymd.length <= 10 ? `${ymd}T08:00:00` : ymd);
      if (isNaN(d.getTime())) return ymd;
      return d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { return ymd; }
  }

  function resolveExamLifecycle(exam, scanCount) {
    const cfg = (exam && exam.config) || {};
    const raw = norm((exam && exam.examStatus) || cfg.examStatus).toLowerCase();
    const sched = norm((exam && exam.scheduledDate) || cfg.scheduledDate);
    const todayYmd = new Date().toISOString().slice(0, 10);
    if (raw === 'arsip' || raw === 'archived') return 'archived';
    if (raw === 'selesai') return 'completed';
    if (raw === 'direncanakan') {
      if (scanCount > 0) return 'active';
      return 'planned';
    }
    if (raw === 'berlangsung') return 'active';
    if (scanCount > 0) return 'completed';
    if (sched && sched > todayYmd) return 'planned';
    return 'active';
  }

  function makeEmptyDraft(host) {
    const clsList = window.OmrEngine.listEffectiveClasses(omrState.classCfg);
    const activeSem = (host && host.semesters || []).find((s) => s.status === 'aktif');
    const todayYmd = new Date().toISOString().slice(0, 10);
    const draft = {
      id: '',
      title: 'Ulangan Harian 1 (Sistem Acak OMR)',
      subject: 'Akidah Akhlak',
      tahunPelajaran: (activeSem && activeSem.tahunPelajaran) || '2026/2027',
      semester: (activeSem && activeSem.semester) || 'Ganjil',
      scheduledDate: todayYmd,
      examStatus: 'direncanakan',
      classes: clsList.slice(0, 4),
      config: {
        author: 'Azzam Ghufrani, BA',
        scheduledDate: todayYmd,
        examStatus: 'direncanakan',
        universalQr: true,
        paperMode: 'a4_split2',
        pgPgkSlots: 20,
        totalObjTarget: 20,
        targetPgCount: 15,
        targetPgkCount: 5,
        isianSlots: 5,
        minPg: 0,
        minPgk: 5,
        minIsian: 0,
        quotaPenaltyMode: 'cap_slots',
        weightMode: 'from_bank',
        customPgWeight: 2.5,
        customPgkWeight: 5,
        customIsianWeight: 5,
        bonusPoints: 0,
        kktp: 75,
        pgkScoring: 'partial_strict',
        duplicateRule: 'one_wrong',
        questionsPerSheet: 6
      },
      questions: [],
      codeMap: {},
      layout: null
    };
    draft.config.classOmrConfig = omrState.classCfg || window.OmrEngine.defaultClassConfig();
    draft.layout = window.OmrEngine.computeLjkLayout(draft.config, draft.config.classOmrConfig);
    return draft;
  }

  function getActiveExam(host) {
    if (omrState.draftExam) return omrState.draftExam;
    if (omrState.activeExamId) {
      const found = omrState.exams.find((e) => e.id === omrState.activeExamId);
      if (found) return found;
    }
    if (omrState.exams.length) {
      omrState.activeExamId = omrState.exams[0].id;
      return omrState.exams[0];
    }
    omrState.draftExam = makeEmptyDraft(host);
    return omrState.draftExam;
  }

  async function ensureLoaded(host, force) {
    if (omrState.loaded && !force) return;
    const res = await window.LmsApi.callApi('t_omrList', {});
    if (res && res.ok) {
      omrState.exams = res.exams || [];
      omrState.scans = res.scans || [];
      omrState.classCfg = res.omrClasses || window.OmrEngine.defaultClassConfig();
      if (!omrState.activeExamId && omrState.exams.length) {
        omrState.activeExamId = omrState.exams[0].id;
        omrState.draftExam = JSON.parse(JSON.stringify(omrState.exams[0]));
      } else if (!omrState.draftExam) {
        omrState.draftExam = makeEmptyDraft(host);
      }
      omrState.loaded = true;
    }
  }

  function clearAutoSaveTimers() {
    if (omrState.autoSaveTimerId) {
      clearInterval(omrState.autoSaveTimerId);
      omrState.autoSaveTimerId = null;
    }
  }

  function stopCamera() {
    clearAutoSaveTimers();
    if (omrState.liveScannerCtrl) {
      omrState.liveScannerCtrl.stop();
      omrState.liveScannerCtrl = null;
    }
    if (omrState.cameraStream) {
      omrState.cameraStream.getTracks().forEach((t) => t.stop());
      omrState.cameraStream = null;
    }
    omrState.cameraActive = false;
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  /* ===================== RENDER UTAMA TAB OMR ===================== */
  function renderTab(host) {
    if (!omrState.loaded) {
      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <div class="text-sm font-extrabold text-emerald-800">Memuat Modul Ulangan Harian OMR &amp; Lembar Soal Acak...</div>
          <p class="text-xs text-slate-500">Menyiapkan daftar ujian, generator LJK jsPDF, pemindai OpenCV.js, dan data hasil pemindaian.</p>
        </div>
      `;
    }
    const ex = getActiveExam(host);
    const activeScansCnt = ex && ex.id ? omrState.scans.filter((s) => s.examId === ex.id).length : omrState.scans.length;
    const subTabs = [
      ['hub', `🗂️ Semua Ujian & Jadwal (${omrState.exams.length})`],
      ['recap', `📊 Laporan Ujian (${activeScansCnt})`],
      ['config', '⚙️ Konfigurasi & Bank Soal'],
      ['print', '📄 Soal Acak & Generator LJK (jsPDF)'],
      ['scan', '📷 Live Scanner OpenCV.js']
    ];

    return `
      <div class="space-y-6">
        <!-- Header Utama Modul OMR Serverless -->
        <div class="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="inline-flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-white/15 text-emerald-100">
              📝 OMR Serverless • OpenCV.js + jsPDF (A4÷2) • QR LJK Fleksibel Lintas-Ujian
            </div>
            <h3 class="text-lg sm:text-xl font-extrabold mt-1.5">Pusat Ujian OMR, Perencanaan Jadwal, Generator LJK &amp; Laporan Lengkap</h3>
            <p class="text-xs text-emerald-100/95 mt-1 leading-relaxed">
              Kelola seluruh ujian yang telah maupun akan dilaksanakan, klik ujian mana saja untuk membuka laporan lengkapnya, dan gunakan ulang lembar LJK lama pada ujian baru tanpa perlu cetak ulang.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 shrink-0">
            <button type="button" id="btnOmrQuickUniversalPdf" class="min-h-[42px] px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-extrabold inline-flex items-center gap-2 transition">
              ⬇ PDF LJK Universal (A4÷2)
            </button>
            <button type="button" id="btnOmrPlanNewExam" class="min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 text-xs font-extrabold shadow-md inline-flex items-center gap-2 transition">
              📅 + Rencanakan Ujian Baru
            </button>
          </div>
        </div>

        <!-- Bar Pilihan Cepat Ujian Aktif & 5 Sub-Tab Navigasi -->
        <div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div class="flex flex-wrap gap-2">
            ${subTabs
              .map(
                ([id, lbl]) => `
                <button type="button" data-omr-sub="${id}" class="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                  omrState.subTab === id
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }">${lbl}</button>
              `
              )
              .join('')}
          </div>
          <div class="flex flex-wrap items-center gap-2 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-100">
            <span class="text-[11px] font-bold text-slate-500">Ujian Aktif:</span>
            <select id="omrSelectExam" class="min-h-[38px] px-3 py-2 rounded-xl bg-slate-50 text-slate-900 text-xs font-extrabold border border-slate-200 max-w-xs">
              <option value="__new__" ${!ex.id ? 'selected' : ''}>+ Draft Ujian Baru (Belum Disimpan)</option>
              ${omrState.exams.map((e) => `<option value="${esc(e.id)}" ${ex.id === e.id ? 'selected' : ''}>${esc(e.title)} (${(e.questions || []).length} soal)</option>`).join('')}
            </select>
            <button type="button" id="btnOmrNewExam" class="min-h-[38px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 text-xs font-bold transition" title="Buat Draft Kosong">
              + Draft
            </button>
          </div>
        </div>

        ${
          omrState.subTab === 'hub'
            ? renderHubSubTab(host, ex)
            : omrState.subTab === 'config'
            ? renderConfigSubTab(host, ex)
            : omrState.subTab === 'print'
            ? renderPrintSubTab(host, ex)
            : omrState.subTab === 'scan'
            ? renderScanSubTab(host, ex)
            : renderRecapSubTab(host, ex)
        }
      </div>
    `;
  }

  /* ===================== SUB-TAB 0 (DEFAULT): HUB SELURUH UJIAN & PERENCANAAN UJIAN BARU ===================== */
  function renderHubSubTab(host, activeEx) {
    const examsWithStats = omrState.exams.map((e) => {
      const eScans = omrState.scans.filter((s) => s.examId === e.id);
      const lifecycle = resolveExamLifecycle(e, eScans.length);
      const kktp = Number((e.config && e.config.kktp) || 75);
      const scores = eScans.map((s) => Number(s.totalScore || 0));
      const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
      const tuntas = scores.filter((v) => v >= kktp).length;
      const tuntasPct = scores.length ? Math.round((tuntas / scores.length) * 100) : 0;
      const qs = e.questions || [];
      const pgCnt = qs.filter((q) => q.qType === 'pg').length;
      const pgkCnt = qs.filter((q) => q.qType === 'pgk').length;
      const isCnt = qs.filter((q) => q.qType === 'isian').length;
      const slots = Number((e.config && e.config.pgPgkSlots) || 20);
      const isSlots = Number((e.config && e.config.isianSlots) ?? 5);
      return { exam: e, eScans, lifecycle, kktp, avg, tuntas, tuntasPct, pgCnt, pgkCnt, isCnt, slots, isSlots };
    });

    const cntPlanned = examsWithStats.filter((x) => x.lifecycle === 'planned').length;
    const cntActive = examsWithStats.filter((x) => x.lifecycle === 'active').length;
    const cntDone = examsWithStats.filter((x) => x.lifecycle === 'completed').length;
    const cntArchived = examsWithStats.filter((x) => x.lifecycle === 'archived').length;

    const allHubClasses = Array.from(new Set([
      ...(host.students || []).filter((s) => s.jenis !== 'uji_coba' && s.kelas).map((s) => norm(s.kelas).toUpperCase()),
      ...omrState.exams.flatMap((e) => Array.isArray(e.classes) ? e.classes.map((c) => norm(c).toUpperCase()).filter(Boolean) : []),
      ...omrState.scans.map((sc) => norm(sc.kelas).toUpperCase()).filter(Boolean)
    ])).sort();

    const visibleExams = examsWithStats.filter((x) => {
      if (omrState.hubFilter === 'planned' && x.lifecycle !== 'planned') return false;
      else if (omrState.hubFilter === 'active' && x.lifecycle !== 'active') return false;
      else if (omrState.hubFilter === 'completed' && x.lifecycle !== 'completed') return false;
      else if (omrState.hubFilter === 'archived' && x.lifecycle !== 'archived') return false;
      else if (omrState.hubFilter === 'all' && x.lifecycle === 'archived') return false;
      if (omrState.hubKelas !== 'all') {
        const target = norm(omrState.hubKelas).toUpperCase();
        const clsArr = Array.isArray(x.exam.classes) ? x.exam.classes : [];
        const matchCls = !clsArr.length || clsArr.some((c) => norm(c).toUpperCase() === target);
        const matchScan = x.eScans.some((sc) => norm(sc.kelas).toUpperCase() === target);
        if (!matchCls && !matchScan) return false;
      }
      return true;
    });

    const lifecycleBadge = (lc, sched) => {
      const dateStr = fmtShortDate(sched);
      if (lc === 'archived') {
        return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-300 text-[11px] font-extrabold">🗄️ Diarsipkan • 📅 ${esc(dateStr)}</span>`;
      }
      if (lc === 'planned') {
        return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-extrabold">📅 Akan Dilaksanakan • ${esc(dateStr)}</span>`;
      }
      if (lc === 'completed') {
        return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold">✅ Telah Dilaksanakan • 📅 ${esc(dateStr)}</span>`;
      }
      return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-extrabold">🟢 Sedang Berlangsung • 📅 ${esc(dateStr)}</span>`;
    };

    return `
      <div class="space-y-5 text-xs">
        <!-- Ringkasan Eksekutif Seluruh Ujian -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Total Paket Ujian</div>
            <div class="text-2xl font-extrabold text-slate-900 mt-1">${omrState.exams.length}</div>
            <div class="text-[11px] text-slate-400 mt-0.5">Terdaftar di Google Sheets</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-indigo-200 bg-indigo-50/30 shadow-sm">
            <div class="text-indigo-800 font-semibold">Akan Dilaksanakan</div>
            <div class="text-2xl font-extrabold text-indigo-700 mt-1">${cntPlanned}</div>
            <div class="text-[11px] text-indigo-600/80 mt-0.5">Ujian direncanakan / terjadwal</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 shadow-sm">
            <div class="text-emerald-800 font-semibold">Berlangsung &amp; Selesai</div>
            <div class="text-2xl font-extrabold text-emerald-700 mt-1">${cntActive + cntDone}</div>
            <div class="text-[11px] text-emerald-700/80 mt-0.5">${cntActive} aktif • ${cntDone} selesai</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Total LJK Terpindai</div>
            <div class="text-2xl font-extrabold text-teal-700 mt-1">${omrState.scans.length}</div>
            <div class="text-[11px] text-slate-400 mt-0.5">Tersinkron ke Sheet Nilai_OMR</div>
          </div>
        </div>

        <!-- Info Fleksibilitas QR Code LJK Lintas-Ujian -->
        <div class="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start gap-3">
            <span class="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center text-base shrink-0">♻️</span>
            <div>
              <div class="font-extrabold text-emerald-950 text-xs sm:text-sm">Sistem QR Code LJK Fleksibel Lintas-Ujian Aktif</div>
              <p class="text-[11.5px] text-emerald-900/90 leading-relaxed mt-0.5">
                Stok <strong>LJK lama</strong> maupun <strong>LJK Universal</strong> tetap dapat langsung digunakan ketika Anda membuat <strong>Ujian Baru</strong> tanpa perlu men-generate atau mencetak ulang LJK. Scanner OpenCV otomatis menyesuaikan geometri fisik LJK dan menilainya menggunakan kunci ujian aktif.
              </p>
            </div>
          </div>
          <button type="button" id="btnHubPlanExam2" class="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shrink-0 transition">
            + Rencanakan Ujian
          </button>
        </div>

        <!-- Filter Daftar Ujian -->
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex flex-wrap gap-2">
            ${[
              ['all', `Semua Aktif (${omrState.exams.length - cntArchived})`],
              ['planned', `📅 Akan Dilaksanakan (${cntPlanned})`],
              ['active', `🟢 Sedang Berlangsung (${cntActive})`],
              ['completed', `✅ Telah Dilaksanakan (${cntDone})`],
              ['archived', `🗄️ Diarsipkan (${cntArchived})`]
            ]
              .map(
                ([fid, flbl]) => `
                <button type="button" data-omr-hub-filter="${fid}" class="min-h-[38px] px-3.5 py-2 rounded-xl font-extrabold transition ${
                  omrState.hubFilter === fid
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }">${flbl}</button>
              `
              )
              .join('')}
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="omrHubKelasFilter" class="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold">
              <option value="all">Semua Kelas (${allHubClasses.length})</option>
              ${allHubClasses.map((k) => `<option value="${esc(k)}" ${norm(omrState.hubKelas).toUpperCase() === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
            <div class="text-[11px] text-slate-500 font-semibold">
              💡 Klik kartu ujian untuk <strong>Laporan Lengkap</strong>
            </div>
          </div>
        </div>

        <!-- Daftar Kartu Ujian -->
        ${
          visibleExams.length === 0
            ? `
            <div class="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <div class="text-base font-extrabold text-slate-800">Belum Ada Ujian pada Kategori Ini</div>
              <p class="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Rencanakan ujian harian baru sekarang. Anda dapat mengambil soal otomatis dari database LMS, mengunggah CSV/XLSX, dan langsung menggunakan LJK Universal yang hemat kertas.
              </p>
              <div class="flex flex-wrap justify-center gap-2.5 pt-1">
                <button type="button" id="btnHubEmptyPlan" class="min-h-[42px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm transition">
                  📅 + Rencanakan Ujian Baru Sekarang
                </button>
              </div>
            </div>
          `
            : `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
              ${visibleExams
                .map(({ exam: e, eScans, lifecycle, kktp, avg, tuntas, tuntasPct, pgCnt, pgkCnt, isCnt, slots, isSlots }) => {
                  const isCurrent = activeEx && activeEx.id === e.id;
                  const sched = norm(e.scheduledDate || (e.config && e.config.scheduledDate));
                  const clsList = Array.isArray(e.classes) && e.classes.length ? e.classes : ['Semua Kelas'];
                  return `
                    <div
                      data-omr-open-exam="${esc(e.id)}"
                      class="group cursor-pointer bg-white rounded-2xl border-2 ${isCurrent ? 'border-emerald-500 ring-2 ring-emerald-500/10' : 'border-slate-200 hover:border-emerald-400'} p-5 shadow-sm hover:shadow-md transition space-y-4 flex flex-col justify-between"
                    >
                      <div class="space-y-3">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                          ${lifecycleBadge(lifecycle, sched)}
                          <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-mono font-bold text-[10.5px]">
                            ♻️ LJK ${slots} Slot + ${isSlots} Isian
                          </span>
                        </div>

                        <div>
                          <h4 class="text-base font-extrabold text-slate-900 group-hover:text-emerald-800 transition">
                            ${esc(e.title)}
                          </h4>
                          <div class="text-[11.5px] text-slate-500 font-semibold mt-0.5">
                            ${esc(e.subject || 'Akidah Akhlak')} • Semester ${esc(e.semester || 'Ganjil')} TP ${esc(e.tahunPelajaran || '2026/2027')} • KKTP ${kktp}
                          </div>
                        </div>

                        <div class="flex flex-wrap gap-1.5">
                          <span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 font-bold text-[10.5px]">PG: ${pgCnt}</span>
                          <span class="px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 font-bold text-[10.5px]">PGK: ${pgkCnt}</span>
                          <span class="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold text-[10.5px]">Isian: ${isCnt}</span>
                          <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[10.5px]">
                            Kelas: ${esc(clsList.slice(0, 6).join(', '))}${clsList.length > 6 ? ` +${clsList.length - 6}` : ''}
                          </span>
                        </div>

                        <!-- Statistik Ringkas Laporan pada Kartu Ujian -->
                        <div class="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
                          <div>
                            <div class="text-[10px] font-bold text-slate-500 uppercase">LJK Discan</div>
                            <div class="text-base font-extrabold text-slate-900 mt-0.5">${eScans.length}</div>
                          </div>
                          <div>
                            <div class="text-[10px] font-bold text-slate-500 uppercase">Rata-Rata</div>
                            <div class="text-base font-extrabold text-emerald-700 mt-0.5">${eScans.length ? avg : '—'}</div>
                          </div>
                          <div>
                            <div class="text-[10px] font-bold text-slate-500 uppercase">Tuntas KKTP</div>
                            <div class="text-base font-extrabold text-indigo-700 mt-0.5">${eScans.length ? `${tuntas} (${tuntasPct}%)` : '—'}</div>
                          </div>
                        </div>
                      </div>

                      <!-- Baris Tombol Aksi Cepat Kartu -->
                      <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <button type="button" data-omr-card-action="recap:${esc(e.id)}" class="min-h-[38px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold inline-flex items-center gap-1.5 transition">
                          📊 Buka Laporan Ujian
                        </button>
                        <div class="flex flex-wrap gap-1.5">
                          <button type="button" data-omr-card-action="scan:${esc(e.id)}" class="min-h-[38px] px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 font-bold transition">
                            📷 Scan
                          </button>
                          <button type="button" data-omr-card-action="print:${esc(e.id)}" class="min-h-[38px] px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold transition">
                            📄 Soal &amp; LJK
                          </button>
                          <button type="button" data-archive-exam="${esc(e.id)}" class="px-3 py-2 rounded-xl border border-emerald-200 text-emerald-800 font-bold">Simpan dokumentasi</button>
                          <button type="button" data-omr-card-action="config:${esc(e.id)}" class="min-h-[38px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition">
                            ⚙️ Edit
                          </button>
                          <button type="button" data-omr-card-archive="${esc(e.id)}" class="min-h-[38px] px-3 py-2 rounded-xl ${lifecycle === 'archived' ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'} font-bold transition" title="${lifecycle === 'archived' ? 'Pulihkan dari Arsip' : 'Arsipkan Ujian'}">
                            ${lifecycle === 'archived' ? '♻️ Pulihkan' : '🗄️ Arsip'}
                          </button>
                          <button type="button" data-omr-card-delete="${esc(e.id)}" class="min-h-[38px] px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold transition" title="Hapus Ujian">
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `
        }
      </div>
    `;
  }

  /* ===================== SUB-TAB 1: KONFIGURASI, KELAS & BANK SOAL ===================== */
  function renderConfigSubTab(host, ex) {
    const cfg = ex.config || {};
    const clsCfg = omrState.classCfg || window.OmrEngine.defaultClassConfig();
    const allClasses = window.OmrEngine.listEffectiveClasses(clsCfg);
    const qs = ex.questions || [];
    const cntPg = qs.filter((q) => q.qType === 'pg').length;
    const cntPgk = qs.filter((q) => q.qType === 'pgk').length;
    const cntIs = qs.filter((q) => q.qType === 'isian').length;

    return `
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <!-- Kiri: Identitas Ujian, Aturan Skor & Kelas Fleksibel -->
        <div class="xl:col-span-5 space-y-5">
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5 text-xs">
            <div class="flex items-center justify-between border-b pb-2.5">
              <h4 class="text-sm font-extrabold text-slate-900">1. Identitas &amp; Konfigurasi Penilaian</h4>
              ${ex.id ? `<span class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">${esc(ex.id)}</span>` : '<span class="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">Draft</span>'}
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Judul Ulangan Harian / Asesmen *</label>
              <input type="text" id="omrTitle" value="${esc(ex.title || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Mata Pelajaran</label>
                <input type="text" id="omrSubject" value="${esc(ex.subject || 'Akidah Akhlak')}" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Penyusun Soal</label>
                <input type="text" id="omrAuthor" value="${esc(cfg.author || 'Azzam Ghufrani, BA')}" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Tahun Pelajaran</label>
                <input type="text" id="omrTP" value="${esc(ex.tahunPelajaran || '2026/2027')}" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Semester</label>
                <select id="omrSem" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
                  <option value="Ganjil" ${ex.semester === 'Ganjil' ? 'selected' : ''}>Ganjil (I)</option>
                  <option value="Genap" ${ex.semester === 'Genap' ? 'selected' : ''}>Genap (II)</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block font-bold text-indigo-800 mb-1">📅 Tanggal Pelaksanaan</label>
                <input type="date" id="omrScheduledDate" value="${esc(ex.scheduledDate || cfg.scheduledDate || '')}" class="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/30 font-bold" />
              </div>
              <div>
                <label class="block font-bold text-indigo-800 mb-1">Status Pelaksanaan Ujian</label>
                <select id="omrExamStatus" class="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/30 font-bold">
                  <option value="direncanakan" ${(ex.examStatus || cfg.examStatus) === 'direncanakan' ? 'selected' : ''}>📅 Akan Dilaksanakan (Direncanakan)</option>
                  <option value="berlangsung" ${(!ex.examStatus && !cfg.examStatus) || (ex.examStatus || cfg.examStatus) === 'berlangsung' ? 'selected' : ''}>🟢 Sedang Berlangsung</option>
                  <option value="selesai" ${(ex.examStatus || cfg.examStatus) === 'selesai' ? 'selected' : ''}>✅ Telah Dilaksanakan (Selesai)</option>
                  <option value="arsip" ${(ex.examStatus || cfg.examStatus) === 'arsip' ? 'selected' : ''}>🗄️ Diarsipkan</option>
                </select>
              </div>
            </div>

            <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
              <div class="font-extrabold text-emerald-950">Komposisi LJK &amp; Tata Letak Kertas</div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Slot PG+PGK LJK</label>
                  <input type="number" id="omrSlotsPgPgk" min="5" max="36" value="${Number(cfg.pgPgkSlots || 20)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Target PG</label>
                  <input type="number" id="omrTargetPg" min="0" max="36" value="${Number(cfg.targetPgCount ?? cntPg)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Target PGK</label>
                  <input type="number" id="omrTargetPgk" min="0" max="30" value="${Number(cfg.targetPgkCount ?? cntPgk)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Kotak Isian</label>
                  <input type="number" id="omrSlotsIsian" min="0" max="10" value="${Number(cfg.isianSlots ?? 5)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Mode Cetak LJK</label>
                <select id="omrPaperMode" class="w-full px-3 py-2 rounded-lg border bg-white font-bold">
                  <option value="a4_split2" ${cfg.paperMode !== 'a4_full' ? 'selected' : ''}>A4 Landscape Dibagi 2 (2 LJK per Lembar A4 — Hemat 50% Kertas)</option>
                  <option value="a4_full" ${cfg.paperMode === 'a4_full' ? 'selected' : ''}>A4 Portrait Penuh (1 LJK per Lembar A4)</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Aturan Penilaian PGK</label>
                <select id="omrPgkRule" class="w-full px-2.5 py-2 rounded-xl border border-slate-300 font-bold">
                  <option value="partial_strict" ${cfg.pgkScoring === 'partial_strict' ? 'selected' : ''}>Parsial Ketat (Benar − Salah)</option>
                  <option value="partial_lenient" ${cfg.pgkScoring === 'partial_lenient' ? 'selected' : ''}>Parsial Lunak</option>
                  <option value="full_only" ${cfg.pgkScoring === 'full_only' ? 'selected' : ''}>Skor Penuh Saja (Harus Persis)</option>
                </select>
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Penalti Kode Soal Duplikat</label>
                <select id="omrDupRule" class="w-full px-2.5 py-2 rounded-xl border border-slate-300 font-bold">
                  <option value="one_wrong" ${cfg.duplicateRule === 'one_wrong' ? 'selected' : ''}>Salah satunya dianggap salah (PDF)</option>
                  <option value="both_wrong" ${cfg.duplicateRule === 'both_wrong' ? 'selected' : ''}>Keduanya dianggap salah (0)</option>
                  <option value="penalize_50" ${cfg.duplicateRule === 'penalize_50' ? 'selected' : ''}>Penalti 50% pada soal tsb</option>
                </select>
              </div>
            </div>

            <!-- Ketentuan Kuota Minimal Tipe Soal & Skema Bobot -->
            <div class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
              <div>
                <div class="font-extrabold text-indigo-950">⚖️ Kuota Minimal Soal Wajib &amp; Skema Bobot Nilai</div>
                <p class="text-[10.5px] text-indigo-800 leading-snug">Jika siswa mengerjakan PG seluruhnya padahal ada batas minimal PGK (mis. min. 5 PGK), otomatis kelebihan soal dianggap salah. Dapat diubah bebas juga setelah scan!</p>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Slot Dinilai</label>
                  <input type="number" id="omrTotalObjTarget" min="1" max="36" value="${Number(cfg.totalObjTarget || cfg.pgPgkSlots || 20)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-blue-800 mb-0.5">Min. Wajib PG</label>
                  <input type="number" id="omrMinPg" min="0" max="36" value="${Number(cfg.minPg ?? 0)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-purple-800 mb-0.5">Min. Wajib PGK</label>
                  <input type="number" id="omrMinPgk" min="0" max="36" value="${Number(cfg.minPgk ?? 0)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-amber-800 mb-0.5">Min. Wajib Isian</label>
                  <input type="number" id="omrMinIsian" min="0" max="15" value="${Number(cfg.minIsian ?? 0)}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Aturan Penalti Kuota Minimal</label>
                  <select id="omrQuotaMode" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold text-[11px]">
                    <option value="cap_slots" ${cfg.quotaPenaltyMode !== 'strict_deduct' ? 'selected' : ''}>Batas Kuota Slot (Kelebihan tipe lain dianggap salah)</option>
                    <option value="strict_deduct" ${cfg.quotaPenaltyMode === 'strict_deduct' ? 'selected' : ''}>Penalti Ketat (Kurang N wajib = gugurkan N soal benar)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Skema Bobot Soal</label>
                  <select id="omrWeightMode" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold text-[11px]">
                    <option value="from_bank" ${(!cfg.weightMode || cfg.weightMode === 'from_bank') ? 'selected' : ''}>Ikuti Bobot Tiap Soal di Bank Soal</option>
                    <option value="by_type" ${cfg.weightMode === 'by_type' ? 'selected' : ''}>Bobot Kustom Per Tipe (PG / PGK / Isian)</option>
                    <option value="equal" ${cfg.weightMode === 'equal' ? 'selected' : ''}>Bobot Sama Rata Semua Soal</option>
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Bobot PG</label>
                  <input type="number" step="0.5" id="omrCustomPgW" min="0.5" max="100" value="${Number(cfg.customPgWeight || 2.5)}" class="w-full px-2 py-1 rounded-lg border bg-white font-bold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Bobot PGK</label>
                  <input type="number" step="0.5" id="omrCustomPgkW" min="0.5" max="100" value="${Number(cfg.customPgkWeight || 5)}" class="w-full px-2 py-1 rounded-lg border bg-white font-bold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Bobot Isian</label>
                  <input type="number" step="0.5" id="omrCustomIsianW" min="0.5" max="100" value="${Number(cfg.customIsianWeight || 5)}" class="w-full px-2 py-1 rounded-lg border bg-white font-bold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-emerald-700 mb-0.5">Bonus Nilai</label>
                  <input type="number" id="omrBonusPts" min="-50" max="50" value="${Number(cfg.bonusPoints || 0)}" class="w-full px-2 py-1 rounded-lg border bg-white font-bold text-center" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-emerald-800 mb-0.5">KKTP</label>
                  <input type="number" id="omrKktp" min="0" max="100" value="${Number(cfg.kktp || 75)}" class="w-full px-2 py-1 rounded-lg border bg-white font-extrabold text-center" />
                </div>
              </div>
            </div>

            <div class="flex flex-wrap gap-2 pt-2 border-t">
              <button type="button" id="btnOmrSaveExam" class="flex-1 py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm">
                💾 Simpan Paket &amp; Generate Kode PQRST
              </button>
              ${ex.id ? '<button type="button" id="btnOmrDeleteExam" class="px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">🗑️</button>' : ''}
            </div>
          </div>

          <!-- Pengaturan Identitas Kelas Fleksibel -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-xs">
            <div class="flex items-center justify-between border-b pb-2">
              <h4 class="text-sm font-extrabold text-slate-900">2. Identitas Kelas Fleksibel (Preset + Kustom)</h4>
              <button type="button" id="btnOmrSaveClassCfg" class="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">Simpan Preset</button>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">Format Penulisan</label>
                <select id="omrClassFormat" class="w-full px-2.5 py-1.5 rounded-lg border font-bold">
                  <option value="roman_dot" ${clsCfg.format === 'roman_dot' ? 'selected' : ''}>Romawi Titik (X.A, XI.B)</option>
                  <option value="num_dot" ${clsCfg.format === 'num_dot' ? 'selected' : ''}>Angka Titik (10.A, 11.B)</option>
                  <option value="roman_space" ${clsCfg.format === 'roman_space' ? 'selected' : ''}>Romawi Spasi (X A, XI B)</option>
                  <option value="num_dash" ${clsCfg.format === 'num_dash' ? 'selected' : ''}>Angka Strip (10-A, 11-B)</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-600 mb-1">Tingkatan Aktif</label>
                <div class="flex gap-2 pt-1">
                  ${['10', '11', '12'].map((g) => `<label class="inline-flex items-center gap-1 font-bold"><input type="checkbox" name="omrPresetGrade" value="${g}" ${(clsCfg.grades || []).includes(g) ? 'checked' : ''} /> ${g}</label>`).join('')}
                </div>
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-600 mb-1">Cabang / Rombel Bulatan OMR (Kolom Kanan di Samping Kelas 10/11/12)</label>
              <div class="flex flex-wrap gap-2">
                ${['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((r) => `<label class="inline-flex items-center gap-1 px-2 py-0.5 rounded border bg-slate-50 font-bold"><input type="checkbox" name="omrPresetRombel" value="${r}" ${(clsCfg.rombels || []).includes(r) ? 'checked' : ''} /> ${r}</label>`).join('')}
              </div>
            </div>

            <div class="flex gap-2">
              <input type="text" id="omrCustomBranchInput" placeholder="Tambah cabang OMR (mis. J / IPA1 / AGM)..." class="flex-1 px-3 py-1.5 rounded-lg border border-slate-300" />
              <button type="button" id="btnOmrAddCustomBranch" class="px-3 py-1.5 rounded-lg bg-indigo-700 text-white font-bold">+ Cabang OMR</button>
            </div>
            ${
              (clsCfg.customBranches || []).length
                ? `<div class="flex flex-wrap gap-1.5">
                    ${clsCfg.customBranches.map((cb) => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold text-[11px]">Cabang: ${esc(cb)} <button type="button" data-omr-del-branch="${esc(cb)}" class="text-rose-600 font-extrabold">×</button></span>`).join('')}
                  </div>`
                : ''
            }

            <div class="flex gap-2">
              <input type="text" id="omrCustomClassInput" placeholder="Atau tambah nama kelas utuh (mis. XI IPA 1)..." class="flex-1 px-3 py-1.5 rounded-lg border border-slate-300" />
              <button type="button" id="btnOmrAddCustomClass" class="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-bold">+ Kelas</button>
            </div>
            ${
              (clsCfg.customClasses || []).length
                ? `<div class="flex flex-wrap gap-1.5">
                    ${clsCfg.customClasses.map((cc) => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[11px]">${esc(cc)} <button type="button" data-omr-del-custom="${esc(cc)}" class="text-rose-600 font-extrabold">×</button></span>`).join('')}
                  </div>`
                : ''
            }

            <div class="pt-2 border-t">
              <div class="flex items-center justify-between mb-1.5">
                <span class="font-bold text-slate-700">Kelas Peserta Ulangan Ini (${(ex.classes || []).length} dipilih):</span>
                <button type="button" id="btnOmrSelectAllCls" class="text-[11px] text-emerald-700 font-bold hover:underline">Pilih Semua / Reset</button>
              </div>
              <div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl bg-slate-50 border">
                ${allClasses
                  .map((k) => {
                    const chk = (ex.classes || []).includes(k);
                    return `<label class="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${chk ? 'bg-emerald-50 border-emerald-400 text-emerald-900' : 'bg-white border-slate-200 text-slate-600'}"><input type="checkbox" name="omrExamClass" value="${esc(k)}" ${chk ? 'checked' : ''} class="rounded text-emerald-700" /> ${esc(k)}</label>`;
                  })
                  .join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- Kanan: Bank Soal Paket (Pilih LMS + Upload CSV/XLSX + Tambah Manual) -->
        <div class="xl:col-span-7 space-y-4">
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div>
                <h4 class="text-sm font-extrabold text-slate-900">3. Bank Soal Paket Ulangan (${qs.length} Soal)</h4>
                <div class="flex gap-2 mt-1">
                  <span class="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold">PG: ${cntPg}</span>
                  <span class="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-bold">PGK: ${cntPgk}</span>
                  <span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold">Isian Singkat: ${cntIs}</span>
                </div>
              </div>
              <div class="flex flex-wrap gap-2">
                <button type="button" id="btnOmrDlTemplate" class="min-h-[38px] px-3 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 font-bold inline-flex items-center gap-1.5 transition">⬇ CSV</button>
                <button type="button" id="btnOmrDlExcelTpl" class="min-h-[38px] px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold inline-flex items-center gap-1.5 transition">⬇ Excel (.XLSX)</button>
                <label class="min-h-[38px] px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-extrabold cursor-pointer inline-flex items-center gap-1.5 transition">
                  📤 Upload CSV / XLSX
                  <input type="file" id="omrUploadBankFile" accept=".csv,.xlsx,.xls" class="hidden" />
                </label>
                <button type="button" id="btnOmrAddManualQ" class="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold inline-flex items-center gap-1.5 transition">
                  + Tambah Soal Manual
                </button>
              </div>
            </div>

            <!-- Ambil Otomatis dari Database Soal LMS (1.480 Soal) -->
            <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-2">
              <div class="flex-1 min-w-[160px]">
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Ambil dari Database LMS</label>
                <select id="omrLmsCoursePick" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold">
                  <option value="all">Semua Mapel &amp; Modul LMS</option>
                  ${(host.courses || []).map((c) => `<option value="${esc(c.id)}" ${omrState.lmsPickCourse === c.id ? 'selected' : ''}>${esc(c.title)} (${esc(c.semesterId)})</option>`).join('')}
                </select>
              </div>
              <div class="min-w-[120px]">
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Kanal Bank Soal</label>
                <select id="omrLmsChannelPick" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold">
                  <option value="all" ${(omrState.lmsPickChannel || 'all') === 'all' ? 'selected' : ''}>Semua Kanal</option>
                  <option value="omr" ${omrState.lmsPickChannel === 'omr' ? 'selected' : ''}>Khusus OMR</option>
                  <option value="um" ${omrState.lmsPickChannel === 'um' ? 'selected' : ''}>Khusus UM</option>
                  <option value="asas" ${omrState.lmsPickChannel === 'asas' ? 'selected' : ''}>Khusus ASAS</option>
                  <option value="uas" ${omrState.lmsPickChannel === 'uas' ? 'selected' : ''}>Khusus UAS</option>
                  <option value="tam" ${omrState.lmsPickChannel === 'tam' ? 'selected' : ''}>TAM</option>
                  <option value="draft" ${omrState.lmsPickChannel === 'draft' ? 'selected' : ''}>Draft</option>
                </select>
              </div>
              <div class="w-20">
                <label class="block text-[10px] font-bold text-slate-600 mb-1">Jml PG</label>
                <input type="number" id="omrLmsPickPg" min="0" max="50" value="${omrState.lmsPickPg}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold text-center" />
              </div>
              <div class="w-20">
                <label class="block text-[10px] font-bold text-slate-600 mb-1">Jml PGK</label>
                <input type="number" id="omrLmsPickPgk" min="0" max="30" value="${omrState.lmsPickPgk}" class="w-full px-2 py-1.5 rounded-lg border bg-white font-bold text-center" />
              </div>
              <button type="button" id="btnOmrImportFromLms" class="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-extrabold">
                ⚡ Ambil dari LMS
              </button>
              <button type="button" id="btnOmrOpenBank" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">
                🗃️ Pilih di Bank Soal
              </button>
            </div>

            <!-- Daftar Soal Paket -->
            ${
              qs.length === 0
                ? '<div class="p-8 text-center rounded-xl border border-dashed border-slate-300 text-slate-400">Belum ada soal di paket ini. Klik <strong>⚡ Ambil dari LMS</strong>, unggah <strong>CSV/XLSX</strong>, atau klik <strong>+ Tambah Soal Manual</strong>.</div>'
                : `
              <div class="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                ${qs
                  .map(
                    (q, idx) => `
                    <div class="p-3 rounded-xl border border-slate-200 hover:border-emerald-300 bg-white space-y-1">
                      <div class="flex items-start justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="px-2 py-0.5 rounded font-mono font-extrabold text-[10px] bg-slate-900 text-white">${esc(q.codeDisplay || q.code || 'Belum digenerate')}</span>
                          <span class="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${q.qType === 'pgk' ? 'bg-purple-100 text-purple-800' : q.qType === 'isian' ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-800'}">${esc(q.qType)}</span>
                          <span class="text-[10px] text-slate-500 font-bold">Bobot: ${q.weight || 2}</span>
                        </div>
                        <div class="flex gap-1 shrink-0">
                          <button type="button" data-omr-edit-q="${idx}" class="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-bold">✏️</button>
                          <button type="button" data-omr-del-q="${idx}" class="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-bold">🗑️</button>
                        </div>
                      </div>
                      <div class="font-semibold text-slate-800 leading-snug">${esc(q.text)}</div>
                      <div class="text-[11px] text-emerald-800 font-bold">
                        Kunci: ${q.qType === 'isian' ? esc((q.acceptAnswers || q.answer || []).join(' | ')) : esc((q.answer || []).join(', '))}
                      </div>
                    </div>
                  `
                  )
                  .join('')}
              </div>
              <div class="flex justify-between items-center pt-2 border-t text-[11px] text-slate-500">
                <span>Total bobot paket: <strong>${qs.reduce((s, q) => s + Number(q.weight || 2), 0)}</strong> poin</span>
                <button type="button" id="btnOmrClearAllQs" class="text-rose-600 font-bold hover:underline">Kosongkan Daftar Soal</button>
              </div>
            `
            }
          </div>
        </div>
      </div>
    `;
  }

  /* ===================== SUB-TAB 2: KODE UNIK, SOAL ACAK & CETAK LJK ===================== */
  function renderPrintSubTab(host, ex) {
    const qs = ex.questions || [];
    const layout = (ex.layout && ex.layout.version === 'omr-layout-v2')
      ? ex.layout
      : window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
    const previewSvg = window.OmrEngine.renderLjkSvg(ex, layout, {
      kelas: omrState.printKelas || '',
      classCfg: omrState.classCfg,
      halfIdx: 1,
      universalQr: omrState.printUniversalQr,
      universalHeader: omrState.printUniversalQr
    });
    const allClasses = (ex.classes && ex.classes.length) ? ex.classes : window.OmrEngine.listEffectiveClasses(omrState.classCfg);

    return `
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <!-- Kiri: Kontrol Cetak Soal Acak & Generator PDF LJK Dinamis (jsPDF) -->
        <div class="xl:col-span-6 space-y-5 text-xs">
          <!-- Generator PDF LJK via jsPDF -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
              <h4 class="text-sm font-extrabold text-slate-900">🖨 1. Generator PDF LJK Vektor (jsPDF • Siap Scan OpenCV.js)</h4>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10.5px] font-extrabold">Offset Kanan 148.5mm</span>
            </div>
            <p class="text-slate-600 leading-relaxed">
              Dilengkapi <strong>4 Fiducial Sudut</strong> patokan OpenCV, <strong>QR Code Fleksibel</strong>, <strong>No. Absen OMR (00–99)</strong>, <strong>Bulatan Kelas (${(layout.classOmr?.grades || []).map((g) => g.label).join('/')}) &amp; Cabang (${(layout.classOmr?.branches || []).map((b) => b.label).join(', ')})</strong>, <strong>${layout.pgPgkSlots} Matriks Kode Unik (A–E × P–T)</strong>, dan <strong>${layout.isianSlots} Bounding Box Isian Singkat</strong>.
            </p>

            <!-- Opsi QR Universal Lintas-Ujian -->
            <label class="p-3 rounded-xl bg-emerald-50/75 border border-emerald-200 flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" id="omrPrintUniversalQr" ${omrState.printUniversalQr ? 'checked' : ''} class="mt-0.5 w-4 h-4 rounded text-emerald-700" />
              <div>
                <div class="font-extrabold text-emerald-950">♻️ Gunakan QR Code Universal Fleksibel (Rekomendasi Hemat Kertas)</div>
                <div class="text-[11px] text-emerald-800 leading-snug mt-0.5">
                  LJK dicetak tanpa mengunci pada 1 ID ujian sehingga sisa stok LJK ini dapat dipakai langsung pada seluruh ulangan berikutnya tanpa generate ulang.
                </div>
              </div>
            </label>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Cetak Label Kelas (Opsional)</label>
                <select id="omrPrintKelas" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
                  <option value="">Universal — Siswa Hitamkan Bulatan Kelas &amp; Cabang</option>
                  ${allClasses.map((k) => `<option value="${esc(k)}" ${omrState.printKelas === k ? 'selected' : ''}>Khusus ${esc(k)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Jumlah Eksemplar LJK</label>
                <input type="number" id="omrPrintCopies" min="1" max="80" value="${omrState.printCopies}" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold" />
              </div>
            </div>

            <!-- Tombol Utama Download PDF & JPG -->
            <div class="flex flex-wrap gap-2.5 pt-1">
              <button type="button" id="btnOmrJsPdfSplit2" class="flex-1 min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm transition">
                ⬇ Download PDF LJK — A4 Dibagi 2 (jsPDF)
              </button>
              <button type="button" id="btnOmrJsPdfFull" class="min-h-[44px] py-2.5 px-4 rounded-xl bg-teal-800 hover:bg-teal-900 text-white font-bold transition">
                ⬇ PDF A4 Penuh
              </button>
            </div>

            <!-- Tombol Download Gambar JPG Resolusi Tinggi -->
            <div class="flex flex-wrap gap-2.5">
              <button type="button" id="btnOmrJpgSplit2" class="flex-1 min-h-[40px] py-2 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-extrabold transition">
                🖼 Download JPG (A4 Dibagi 2)
              </button>
              <button type="button" id="btnOmrJpgFull" class="min-h-[40px] py-2 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold transition">
                🖼 JPG A4 Penuh
              </button>
            </div>

            <!-- Opsi Cetak Langsung via Dialog Print Browser -->
            <div class="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
              <button type="button" id="btnOmrPrintSplit2" class="flex-1 min-h-[38px] py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition">
                🖨 Dialog Cetak Browser (A4÷2)
              </button>
              <button type="button" id="btnOmrPrintFull" class="min-h-[38px] py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition">
                🖨 Dialog Cetak (A4 Penuh)
              </button>
            </div>
          </div>

          <!-- Cetak Lembar Soal Acak Tanpa Nomor Urut -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
            <h4 class="text-sm font-extrabold text-slate-900 border-b pb-2">📄 2. Cetak Lembar Soal Acak Tanpa Nomor Urut</h4>
            <p class="text-slate-600 leading-relaxed">
              Soal dibagi ke dalam kartu/lembar acak tanpa nomor urut (hanya menampilkan <strong>Kode LJK</strong> seperti <code>AP, BQ, CR, DS</code> atau <code>IS-K4</code>) sehingga siswa bebas mengambil lembar secara acak.
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Ukuran Kertas Cetak</label>
                <select id="omrPrintPaperSize" class="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/40 font-extrabold text-slate-900">
                  <option value="A4" ${omrState.printPaperSize === 'A4' ? 'selected' : ''}>📄 A4 (21.0 × 29.7 cm)</option>
                  <option value="F4" ${omrState.printPaperSize === 'F4' ? 'selected' : ''}>📄 F4 / Folio (21.5 × 33.0 cm)</option>
                  <option value="Legal" ${omrState.printPaperSize === 'Legal' ? 'selected' : ''}>📄 Legal (21.6 × 35.6 cm)</option>
                  <option value="Letter" ${omrState.printPaperSize === 'Letter' ? 'selected' : ''}>📄 Letter (21.6 × 27.9 cm)</option>
                </select>
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Soal per Kartu</label>
                <input type="number" id="omrPrintPerSheet" min="3" max="15" value="${omrState.printPerSheet}" class="w-full px-3 py-2 rounded-xl border font-bold" />
              </div>
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              <label class="inline-flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" id="omrPrintTwoCol" ${omrState.printTwoCol ? 'checked' : ''} class="rounded text-emerald-700" /> 2 Kolom Hemat
              </label>
              <label class="inline-flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" id="omrPrintGuide" ${omrState.printIncludeGuide ? 'checked' : ''} class="rounded text-emerald-700" /> Sertakan Kop &amp; Petunjuk
              </label>
            </div>
            <div class="flex flex-wrap gap-2.5">
              <button type="button" id="btnOmrPrintQuestions" ${qs.length === 0 ? 'disabled' : ''} class="flex-1 min-h-[42px] py-2.5 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold shadow-sm transition ${qs.length === 0 ? 'opacity-50' : ''}">
                🖨 Cetak / PDF Lembar Soal Acak (${qs.length} Soal)
              </button>
              <button type="button" id="btnOmrRegenCodes" ${qs.length === 0 ? 'disabled' : ''} class="min-h-[42px] py-2.5 px-3.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold transition">
                🔀 Acak Ulang Kode
              </button>
              <button type="button" id="btnOmrExportKeyCsv" ${qs.length === 0 ? 'disabled' : ''} class="min-h-[42px] py-2.5 px-3.5 rounded-xl border border-slate-300 hover:bg-slate-50 font-bold transition">
                ⬇ Kunci CSV
              </button>
            </div>
          </div>

          <!-- Tabel Mapping Kode Unik -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
            <h4 class="text-sm font-extrabold text-slate-900">🔑 Tabel Mapping Kode Unik ↔ Kunci Jawaban (${qs.length})</h4>
            <div class="max-h-72 overflow-y-auto border rounded-xl">
              <table class="w-full text-left border-collapse text-[11px]">
                <thead class="bg-slate-50 border-b sticky top-0">
                  <tr>
                    <th class="py-2 px-3">Kode Unik</th>
                    <th class="py-2 px-2">Tipe</th>
                    <th class="py-2 px-2">Kunci</th>
                    <th class="py-2 px-2 text-center">Bobot</th>
                    <th class="py-2 px-3">Cuplikan Soal</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${qs
                    .map(
                      (q) => `
                      <tr>
                        <td class="py-1.5 px-3 font-mono font-extrabold text-slate-900 whitespace-nowrap">${esc(q.codeDisplay || q.code)}</td>
                        <td class="py-1.5 px-2 uppercase font-bold">${esc(q.qType)}</td>
                        <td class="py-1.5 px-2 font-extrabold text-emerald-700">${q.qType === 'isian' ? esc((q.acceptAnswers || q.answer || []).join(' | ')) : esc((q.answer || []).join(', '))}</td>
                        <td class="py-1.5 px-2 text-center">${q.weight}</td>
                        <td class="py-1.5 px-3 text-slate-600 truncate max-w-[190px]">${esc(q.text)}</td>
                      </tr>
                    `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Kanan: Pratinjau Langsung Vektor LJK -->
        <div class="xl:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="text-sm font-extrabold text-slate-900">👁 Pratinjau Langsung 1 Panel LJK (Rasio A5 / A4÷2)</h4>
            <span class="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">Vektor Presisi Siap Scan</span>
          </div>
          <div class="border-2 border-slate-300 rounded-xl overflow-hidden shadow-inner bg-white max-w-[520px] mx-auto">
            ${previewSvg}
          </div>
        </div>
      </div>
    `;
  }

  /* ===================== PANEL EDIT KETENTUAN NILAI PASCA-SCAN & MATRIKS INTERAKTIF 5x5 ===================== */
  function renderPostScanRulesCard(ex) {
    if (!ex) return '';
    const cfg = ex.config || {};
    const totalObj = Number(cfg.totalObjTarget || cfg.pgPgkSlots || 20);
    const minPg = Number(cfg.minPg ?? 0);
    const minPgk = Number(cfg.minPgk ?? 0);
    const minIsian = Number(cfg.minIsian ?? 0);
    return `
      <details class="bg-white rounded-2xl border-2 border-indigo-200 shadow-sm overflow-hidden group">
        <summary class="px-5 py-3.5 cursor-pointer bg-indigo-50/70 hover:bg-indigo-100/70 flex flex-wrap items-center justify-between gap-2 list-none">
          <div class="flex items-center gap-2">
            <span class="text-base">⚖️</span>
            <div>
              <span class="font-extrabold text-indigo-950 text-xs sm:text-sm">Atur / Edit Ketentuan Nilai &amp; Minimal Soal Wajib (Berlaku Bebas Setelah Scan)</span>
              <span class="block text-[11px] text-indigo-800">Saat ini: Target <strong>${totalObj}</strong> slot objektif • Min. PG: <strong>${minPg}</strong> • Min. PGK: <strong>${minPgk}</strong> • Min. Isian: <strong>${minIsian}</strong> • KKTP: <strong>${Number(cfg.kktp || 75)}</strong></span>
            </div>
          </div>
          <span class="px-3 py-1 rounded-lg bg-indigo-700 text-white font-extrabold text-[11px]">▾ Buka / Ubah Ketentuan</span>
        </summary>
        <div class="p-4 sm:p-5 space-y-3 border-t border-indigo-100 text-xs bg-white">
          <p class="text-[11px] text-slate-600 leading-relaxed">
            Ubah aturan di bawah ini kapan saja—termasuk <strong>setelah LJK selesai dipindai</strong>. Contoh: jika ditetapkan <strong>Min. Wajib PGK = 5</strong> pada 20 slot, maka siswa yang mengerjakan 20 soal PG seluruhnya (0 PGK) otomatis <strong>5 soal PG-nya dianggap salah</strong>. Klik tombol hitung ulang untuk memperbarui seluruh nilai siswa otomatis.
          </p>
          <div class="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
            <div>
              <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Total Slot Dinilai</label>
              <input type="number" id="psTotalObj" min="1" max="36" value="${totalObj}" class="w-full px-2.5 py-1.5 rounded-lg border font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-blue-800 mb-0.5">Min. Wajib PG</label>
              <input type="number" id="psMinPg" min="0" max="36" value="${minPg}" class="w-full px-2.5 py-1.5 rounded-lg border border-blue-300 bg-blue-50/40 font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-purple-800 mb-0.5">Min. Wajib PGK</label>
              <input type="number" id="psMinPgk" min="0" max="36" value="${minPgk}" class="w-full px-2.5 py-1.5 rounded-lg border border-purple-300 bg-purple-50/40 font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-amber-800 mb-0.5">Min. Wajib Isian</label>
              <input type="number" id="psMinIsian" min="0" max="15" value="${minIsian}" class="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50/40 font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-emerald-700 mb-0.5">Bonus / Koreksi Poin</label>
              <input type="number" id="psBonusPts" min="-50" max="50" value="${Number(cfg.bonusPoints || 0)}" class="w-full px-2.5 py-1.5 rounded-lg border font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-emerald-800 mb-0.5">KKTP</label>
              <input type="number" id="psKktp" min="0" max="100" value="${Number(cfg.kktp || 75)}" class="w-full px-2.5 py-1.5 rounded-lg border font-extrabold text-center" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div>
              <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Mode Penalti Kuota Minimal</label>
              <select id="psQuotaMode" class="w-full px-2.5 py-1.5 rounded-lg border font-bold">
                <option value="cap_slots" ${cfg.quotaPenaltyMode !== 'strict_deduct' ? 'selected' : ''}>Batas Kuota Slot (Kelebihan tipe lain salah)</option>
                <option value="strict_deduct" ${cfg.quotaPenaltyMode === 'strict_deduct' ? 'selected' : ''}>Penalti Ketat (Kurang N wajib = gugurkan N benar)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Skema Bobot Soal</label>
              <select id="psWeightMode" class="w-full px-2.5 py-1.5 rounded-lg border font-bold">
                <option value="from_bank" ${(!cfg.weightMode || cfg.weightMode === 'from_bank') ? 'selected' : ''}>Bobot Per Soal di Bank Soal</option>
                <option value="by_type" ${cfg.weightMode === 'by_type' ? 'selected' : ''}>Bobot Kustom Per Tipe (PG/PGK/Isian)</option>
                <option value="equal" ${cfg.weightMode === 'equal' ? 'selected' : ''}>Sama Rata Semua Soal</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Aturan Skor PGK</label>
              <select id="psPgkRule" class="w-full px-2.5 py-1.5 rounded-lg border font-bold">
                <option value="partial_strict" ${cfg.pgkScoring === 'partial_strict' ? 'selected' : ''}>Parsial Ketat (Benar − Salah)</option>
                <option value="partial_lenient" ${cfg.pgkScoring === 'partial_lenient' ? 'selected' : ''}>Parsial Lunak</option>
                <option value="full_only" ${cfg.pgkScoring === 'full_only' ? 'selected' : ''}>Harus Persis Semua (Penuh)</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-slate-700 mb-0.5">Penalti Kode Duplikat</label>
              <select id="psDupRule" class="w-full px-2.5 py-1.5 rounded-lg border font-bold">
                <option value="one_wrong" ${cfg.duplicateRule === 'one_wrong' ? 'selected' : ''}>Salah Satu Dianggap Salah</option>
                <option value="both_wrong" ${cfg.duplicateRule === 'both_wrong' ? 'selected' : ''}>Keduanya Salah (0)</option>
                <option value="penalize_50" ${cfg.duplicateRule === 'penalize_50' ? 'selected' : ''}>Penalti 50%</option>
              </select>
            </div>
          </div>

          <div class="flex flex-wrap items-end justify-between gap-3 pt-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[10.5px] font-bold text-slate-500">Bobot Kustom (jika mode Per Tipe):</span>
              <label class="inline-flex items-center gap-1 text-[11px] font-bold">PG <input type="number" step="0.5" id="psPgW" value="${Number(cfg.customPgWeight || 2.5)}" class="w-16 px-2 py-1 rounded border text-center" /></label>
              <label class="inline-flex items-center gap-1 text-[11px] font-bold">PGK <input type="number" step="0.5" id="psPgkW" value="${Number(cfg.customPgkWeight || 5)}" class="w-16 px-2 py-1 rounded border text-center" /></label>
              <label class="inline-flex items-center gap-1 text-[11px] font-bold">Isian <input type="number" step="0.5" id="psIsianW" value="${Number(cfg.customIsianWeight || 5)}" class="w-16 px-2 py-1 rounded border text-center" /></label>
            </div>
            <button type="button" id="btnApplyPostScanRules" class="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold shadow-sm">
              🔄 Terapkan Ketentuan &amp; Hitung Ulang Semua Hasil Scan
            </button>
          </div>
        </div>
      </details>
    `;
  }

  function renderInteractiveSlotMatrixList(opts) {
    const { details, decodedBlocks, slotCrops, objQs, modePrefix, panelIdx, showAll } = opts;
    const ROWS = window.OmrEngine.ROWS;
    const CODE_COLS = window.OmrEngine.CODE_COLS;
    const blkByNo = {};
    (decodedBlocks || []).forEach((b) => { blkByNo[Number(b.slotNo)] = b; });
    const detList = (details || []).filter((d) => showAll || d.status !== 'kosong');
    const filledCnt = (details || []).filter((d) => d.status !== 'kosong').length;
    const totalCnt = (details || []).length;

    const statusBadge = (st) => {
      if (st === 'benar') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      if (st === 'parsial') return 'bg-amber-100 text-amber-800 border-amber-300';
      if (st === 'penalti_kuota') return 'bg-purple-100 text-purple-900 border-purple-300';
      if (st === 'kosong') return 'bg-slate-100 text-slate-500 border-slate-200';
      return 'bg-rose-100 text-rose-800 border-rose-300';
    };

    return `
      <div class="border border-slate-200 rounded-2xl overflow-hidden bg-white">
        <div class="px-3.5 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="font-extrabold text-xs">🎯 Crop Per Nomor &amp; Lingkaran OMR Interaktif 5×5 (${filledCnt}/${totalCnt} slot terisi)</span>
            <span class="block text-[10px] text-slate-300">Klik langsung bulatan <strong>P Q R S</strong> (kode soal) atau bulatan <strong>T</strong> (jawaban A–E) sesuai hasil crop foto LJK</span>
          </div>
          <div class="inline-flex rounded-lg bg-slate-800 p-0.5 text-[10.5px] font-bold">
            <button type="button" data-toggle-slot-view="filled" class="px-2.5 py-1 rounded-md ${!showAll ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'}">Terisi (${filledCnt})</button>
            <button type="button" data-toggle-slot-view="all" class="px-2.5 py-1 rounded-md ${showAll ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'}">Semua (${totalCnt})</button>
          </div>
        </div>

        <div class="max-h-[460px] overflow-y-auto p-3 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50/70">
          ${
            detList.length === 0
              ? '<div class="md:col-span-2 p-6 text-center text-slate-400">Belum ada slot terisi. Klik tab <strong>Semua</strong> di kanan atas untuk melihat &amp; mengaktifkan slot kosong secara interaktif.</div>'
              : detList
                  .map((d) => {
                    const blk = blkByNo[Number(d.slotNo)] || { slotNo: d.slotNo, status: 'blank', code: d.code || '', answers: d.answers || [] };
                    const mat = window.OmrEngine.codeAnswersToMatrix(blk.code, blk.answers, blk.matrix);
                    const cropUrl = slotCrops && slotCrops[d.slotNo];
                    const isErr = d.status === 'kode_tidak_valid' || d.status === 'duplikat' || d.status === 'penalti_kuota';
                    const idArg = modePrefix === 'sp' ? `${panelIdx}:${d.slotNo}` : `${d.slotNo}`;

                    return `
                      <div class="rounded-xl border ${isErr ? 'border-rose-300 bg-rose-50/40' : d.status === 'kosong' ? 'border-slate-200 bg-white/80' : 'border-slate-200 bg-white'} p-2.5 shadow-sm space-y-2">
                        <!-- Baris Atas Slot: Nomor, Pilih Cepat Kode, Status & Poin -->
                        <div class="flex items-center justify-between gap-1.5 border-b border-slate-100 pb-1.5">
                          <span class="px-2 py-0.5 rounded-md bg-slate-900 text-white font-extrabold text-[11px]">#${d.slotNo}</span>
                          <select data-${modePrefix}-slot-code="${idArg}" class="flex-1 min-w-0 px-1.5 py-1 rounded-lg border ${d.status === 'kode_tidak_valid' ? 'border-rose-400 bg-rose-50 text-rose-900' : 'border-slate-300 bg-slate-50'} font-mono font-bold text-[10px]">
                            <option value="__BLANK__" ${d.status === 'kosong' ? 'selected' : ''}>🗑️ Kosongkan Slot #${d.slotNo}</option>
                            ${d.status === 'kode_tidak_valid' ? `<option value="${esc(d.code)}" selected>⚠ Kode Tak Dikenal: ${esc(d.code || '?')}</option>` : ''}
                            ${(objQs || [])
                              .map((oq) => `<option value="${esc(oq.code)}" ${d.code === oq.code ? 'selected' : ''}>${esc(oq.codeDisplay || oq.code)} [${oq.qType.toUpperCase()}] ${esc(oq.text.slice(0, 22))}...</option>`)
                              .join('')}
                          </select>
                          <span class="px-1.5 py-0.5 rounded border text-[9.5px] font-extrabold ${statusBadge(d.status)}">${esc(d.status)}</span>
                          <span class="font-extrabold text-[11px] text-slate-800 shrink-0">${d.points}/${d.maxPoints}</span>
                        </div>

                        <!-- Baris Tengah: Kiri = Crop Foto Asli Nomor Slot, Kanan = Matriks Lingkaran Interaktif 5x5 -->
                        <div class="grid grid-cols-12 gap-2 items-center">
                          <div class="col-span-5 flex flex-col items-center justify-center">
                            ${
                              cropUrl
                                ? `<img src="${cropUrl}" alt="Crop Slot #${d.slotNo}" class="w-full max-h-32 object-contain rounded-lg border border-slate-300 bg-white shadow-xs" />`
                                : `<div class="w-full h-24 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-[10px] text-slate-400 text-center p-1.5">
                                    <span>Slot #${d.slotNo}</span>
                                    <span class="text-[9px]">(Rekaman Tersimpan)</span>
                                  </div>`
                            }
                            <div class="mt-1 text-[9.5px] text-center font-bold text-slate-500">
                              Kunci: <strong class="text-emerald-700">${esc((d.key || []).join(', ') || '-')}</strong>
                            </div>
                          </div>

                          <!-- Matriks Lingkaran Interaktif 5x5 (ABCDE x PQRST) -->
                          <div class="col-span-7 bg-slate-50 rounded-xl border border-slate-200 p-2">
                            <div class="grid grid-cols-7 gap-0.5 items-center text-center text-[9.5px] font-extrabold text-slate-500 mb-1">
                              <span></span>
                              <span>P</span><span>Q</span><span>R</span><span>S</span>
                              <span class="text-slate-300">|</span>
                              <span class="text-emerald-800">T</span>
                            </div>
                            <div class="space-y-1">
                              ${ROWS.map((rLbl) => {
                                const keyHasRow = (d.key || []).includes(rLbl);
                                const tOn = Boolean(mat[rLbl] && mat[rLbl].T);
                                const tCls = tOn
                                  ? (d.status === 'benar' || (keyHasRow && d.qType === 'pgk')
                                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                                      : d.status === 'kosong'
                                      ? 'bg-slate-800 text-white border-slate-900'
                                      : 'bg-rose-600 text-white border-rose-700 shadow-sm')
                                  : (keyHasRow
                                      ? 'bg-emerald-50/70 text-emerald-700 border-emerald-300 hover:border-emerald-500'
                                      : 'bg-white text-slate-400 border-slate-300 hover:border-slate-500');
                                return `
                                  <div class="grid grid-cols-7 gap-0.5 items-center justify-items-center">
                                    <span class="text-[10px] font-extrabold text-slate-700">${rLbl}</span>
                                    ${CODE_COLS.map((cLbl) => {
                                      const on = Boolean(mat[rLbl] && mat[rLbl][cLbl]);
                                      return `<button
                                        type="button"
                                        title="Slot #${d.slotNo} Kode ${rLbl}${cLbl}"
                                        data-${modePrefix}-bubble="${idArg}:${rLbl}:${cLbl}"
                                        class="w-5 h-5 rounded-full border text-[8.5px] font-extrabold leading-none flex items-center justify-center transition ${
                                          on
                                            ? 'bg-sky-700 text-white border-sky-900 shadow-sm scale-105'
                                            : 'bg-white text-slate-400 border-slate-300 hover:border-sky-500 hover:text-sky-700'
                                        }"
                                      >${cLbl}</button>`;
                                    }).join('')}
                                    <span class="text-slate-300 text-[10px] select-none">|</span>
                                    <button
                                      type="button"
                                      title="Slot #${d.slotNo} Jawaban ${rLbl}"
                                      data-${modePrefix}-bubble="${idArg}:${rLbl}:T"
                                      class="w-5 h-5 rounded-full border-2 text-[9px] font-extrabold leading-none flex items-center justify-center transition ${tCls}"
                                    >${rLbl}</button>
                                  </div>
                                `;
                              }).join('')}
                            </div>
                          </div>
                        </div>

                        ${d.note ? `<div class="text-[10px] font-bold ${isErr ? 'text-rose-700' : 'text-slate-500'} px-1">ℹ️ ${esc(d.note)}</div>` : ''}
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  }

  /* ===================== SUB-TAB 3: SCANNER OMR KAMERA & UPLOAD ===================== */
  function renderScanSubTab(host, ex) {
    const allClasses = (ex.classes && ex.classes.length) ? ex.classes : window.OmrEngine.listEffectiveClasses(omrState.classCfg);
    const isianQs = (ex.questions || []).filter((q) => q.qType === 'isian');

    return `
      <div class="space-y-5 text-xs">
        <!-- Panel Kontrol Kamera, Upload & Pengaturan Auto-Save 5 Detik -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h4 class="text-sm font-extrabold text-slate-900">📷 Pemindai LJK Real-Time (OpenCV.js WebAssembly + jsQR)</h4>
                <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${window.OmrScanner.isOpenCvReady() ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-50 text-amber-800 border border-amber-200'}">
                  ${window.OmrScanner.isOpenCvReady() ? '🟢 OpenCV.js WASM Aktif' : '🟡 Homografi Siap (OpenCV Memuat)'}
                </span>
              </div>
              <p class="text-slate-500 mt-0.5">Otomatis mendeteksi 4 fiducial sudut (<code>cv.findContours</code>), meluruskan LJK miring (<code>cv.warpPerspective</code>), menerima LJK lama/universal, memotong PNG Isian Singkat ke Google Drive, dan mencatat nilai ke Sheet <strong>Nilai_OMR</strong>.</p>
            </div>
            <button type="button" id="btnOmrSimScan" ${(ex.questions || []).length === 0 ? 'disabled' : ''} class="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-extrabold transition ${(ex.questions || []).length === 0 ? 'opacity-50' : ''}">
              🧪 Uji Scan LJK Simulasi (1-Klik)
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div class="sm:col-span-4">
              <label class="block font-bold text-slate-700 mb-1">Mode Lembar yang Dipindai</label>
              <select id="omrScanSheetMode" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
                <option value="auto" ${omrState.scanSheetMode === 'auto' ? 'selected' : ''}>Deteksi Otomatis (Landscape = 2 LJK, Portrait = 1 LJK)</option>
                <option value="single" ${omrState.scanSheetMode === 'single' ? 'selected' : ''}>1 LJK Tunggal (Potongan A5 / A4 Penuh)</option>
                <option value="a4_split2" ${omrState.scanSheetMode === 'a4_split2' ? 'selected' : ''}>2 LJK Sekaligus dalam 1 Lembar A4 Utuh</option>
              </select>
            </div>
            <div class="sm:col-span-3">
              <label class="block font-bold text-slate-700 mb-1">Kelas Default (Jika OMR/QR Kosong)</label>
              <select id="omrScanKelas" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
                <option value="">-- Ikuti OMR Kelas / Pilih Manual --</option>
                ${allClasses.map((k) => `<option value="${esc(k)}" ${omrState.scanKelas === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
              </select>
            </div>
            <div class="sm:col-span-5 flex gap-2.5">
              <button type="button" id="btnOmrToggleCam" class="flex-1 min-h-[42px] py-2.5 px-4 rounded-xl ${omrState.cameraActive ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-700 hover:bg-emerald-800'} text-white font-extrabold shadow-sm inline-flex items-center justify-center gap-1.5 transition">
                ${omrState.cameraActive ? '⏹ Matikan Kamera' : '📷 Nyalakan Kamera'}
              </button>
              <label class="min-h-[42px] py-2.5 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold cursor-pointer shadow-sm inline-flex items-center justify-center gap-1.5 transition">
                📁 Upload Foto
                <input type="file" id="omrUploadPhoto" accept="image/*" class="hidden" />
              </label>
            </div>
          </div>

          <!-- Bar Skema Simpan Otomatis LJK (Default 5 Detik, Dapat Disesuaikan / Dinonaktifkan) -->
          <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <label class="inline-flex items-center gap-2 font-extrabold text-emerald-950 cursor-pointer">
              <input type="checkbox" id="omrAutoSaveToggle" ${omrState.autoSaveEnabled ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-700" />
              <span>⚡ Simpan Otomatis LJK Lengkap &amp; Tidak Ganda</span>
            </label>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] text-emerald-900 font-semibold">Jeda Waktu Simpan:</span>
              <input type="number" id="omrAutoSaveSec" min="2" max="60" value="${Number(omrState.autoSaveSeconds || 5)}" ${omrState.autoSaveEnabled ? '' : 'disabled'} class="w-16 px-2 py-1 rounded-lg border border-emerald-300 bg-white font-extrabold text-center" />
              <span class="text-[11px] text-emerald-900 font-bold">detik</span>
              <span class="text-[10.5px] text-slate-500">(Jika data ganda / sudah pernah discan, otomatis diblokir &amp; muncul Pop-Up peringatan)</span>
            </div>
          </div>

          <!-- Area Video Kamera Belakang Real-Time + Hidden Processing Canvas + Live HUD Overlay -->
          <div id="omrCameraWrap" class="${omrState.cameraActive ? '' : 'hidden'} relative rounded-2xl overflow-hidden bg-slate-950 border-2 border-emerald-500 max-w-2xl mx-auto">
            <div class="relative">
              <video id="omrVideoEl" autoplay playsinline muted class="w-full max-h-[440px] object-contain mx-auto block"></video>
              <canvas id="omrLiveOverlayCanvas" class="pointer-events-none absolute inset-0 w-full h-full object-contain"></canvas>
              <canvas id="omrHiddenProcCanvas" class="hidden"></canvas>
              <div class="pointer-events-none absolute inset-4 border-2 border-dashed border-emerald-400/70 rounded-xl flex items-end justify-center pb-2">
                <span id="omrLiveHudStatus" class="px-3 py-1 rounded-full bg-slate-900/85 text-emerald-200 text-[11px] font-bold">
                  Arahkan kamera belakang ke 4 kotak hitam sudut LJK...
                </span>
              </div>
            </div>
            <div class="p-3 bg-slate-900 flex flex-wrap items-center justify-between gap-3">
              <label class="inline-flex items-center gap-2 text-emerald-100 text-xs font-bold cursor-pointer">
                <input type="checkbox" id="omrLiveAutoCapToggle" ${omrState.liveAutoCapture ? 'checked' : ''} class="w-4 h-4 rounded text-emerald-500" />
                <span>🎯 Auto-Pindai Real-Time Saat 4 Fiducial Stabil</span>
              </label>
              <button type="button" id="btnOmrCaptureNow" class="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold text-xs sm:text-sm shadow-lg transition">
                📸 Jepret &amp; Pindai Manual
              </button>
            </div>
          </div>
        </div>

        <!-- Panel Ubah Ketentuan Nilai & Kuota Minimal Soal Bebas Setelah Scan -->
        ${renderPostScanRulesCard(ex)}

        <!-- Hasil Pemindaian (1 atau 2 Panel LJK) -->
        ${
          omrState.scanPanels.length === 0
            ? '<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">Belum ada LJK dipindai. Gunakan <strong>📷 Nyalakan Kamera</strong>, <strong>📁 Upload Foto</strong>, atau klik <strong>🧪 Uji Scan LJK Simulasi</strong> untuk mencoba langsung.</div>'
            : omrState.scanPanels
                .map((sp, pIdx) => {
                  const sc = sp.scoring || { totalScore: 0, pgScore: 0, pgkScore: 0, isianScore: 0, duplicates: [], quotaWarnings: [], details: [] };
                  const allDetails = sc.details || [];
                  const filledDetails = allDetails.filter((d) => d.status !== 'kosong');
                  const invalidCnt = filledDetails.filter((d) => d.status === 'kode_tidak_valid').length;
                  const quotaErrCnt = filledDetails.filter((d) => d.status === 'penalti_kuota').length;
                  const objQs = (ex.questions || []).filter((q) => q.qType !== 'isian');
                  const kelasVal = sp.kelas || sp.detectedKelas || (sp.qr && sp.qr.kelas) || omrState.scanKelas || (allClasses[0] || '');
                  const rosterList = getClassRoster(host, kelasVal);
                  const missingIdentity = !sp.rollNo || !/^\d+$/.test(norm(sp.rollNo)) || !kelasVal;

                  return `
                    <div id="omrScanPanelCard_${pIdx}" class="bg-white rounded-2xl border-2 ${sp.autoSaveStatus === 'duplicate_blocked' ? 'border-rose-500' : sc.duplicates.length || invalidCnt || quotaErrCnt ? 'border-amber-400' : 'border-emerald-300'} p-5 shadow-sm space-y-4">
                      <!-- Banner Status Auto-Save / Duplikat -->
                      ${
                        sp.autoSaveStatus === 'countdown'
                          ? `<div class="p-3 rounded-xl bg-indigo-50 border border-indigo-300 flex flex-wrap items-center justify-between gap-2 text-indigo-950">
                              <div class="font-bold">⏱️ Identitas lengkap &amp; tidak ganda — Otomatis tersimpan ke Rekap dalam <span id="spCountdownSec_${pIdx}" class="inline-block px-2 py-0.5 rounded bg-indigo-700 text-white font-extrabold">${sp.autoSaveRemaining}</span> detik...</div>
                              <button type="button" data-sp-cancel-autosave="${pIdx}" class="px-3 py-1 rounded-lg bg-white border border-indigo-300 text-indigo-900 font-extrabold hover:bg-indigo-100">⏸ Batalkan / Edit Dulu</button>
                            </div>`
                          : sp.autoSaveStatus === 'saved'
                          ? `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-2 text-emerald-950 font-bold">
                              <span>✅ LJK telah tersimpan otomatis ke Rekap Nilai (${esc(sp.savedScanId || 'Tersimpan')}). Anda tetap bisa mengedit bulatan di bawah lalu klik "💾 Perbarui Rekaman".</span>
                            </div>`
                          : sp.autoSaveStatus === 'duplicate_blocked'
                          ? `<div class="p-3 rounded-xl bg-rose-50 border-2 border-rose-400 flex flex-wrap items-center justify-between gap-2 text-rose-950">
                              <div><strong>🚫 LJK GANDA / SUDAH PERNAH DISCAN!</strong> Penyimpanan otomatis diblokir untuk mencegah data ganda (${esc(kelasVal)} Absen #${esc(sp.rollNo)} — ${esc(sp.studentName)}).</div>
                              <button type="button" data-sp-open-dup="${pIdx}" class="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-extrabold">🔔 Lihat Detail &amp; Opsi Timpa</button>
                            </div>`
                          : sp.autoSaveStatus === 'paused'
                          ? `<div class="p-2.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-700 font-semibold">⏸ Simpan otomatis dijeda agar Anda leluasa mengedit — klik <strong>💾 Simpan ke Rekap</strong> setelah selesai.</div>`
                          : ''
                      }

                      <div class="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                        <div>
                          <div class="flex flex-wrap items-center gap-1.5">
                            <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold">${esc(sp.panelLabel || 'Hasil Scan')}</span>
                            <span class="px-2 py-0.5 rounded-full ${sp.autoDetected ? 'bg-blue-50 text-blue-800' : 'bg-amber-100 text-amber-900'} font-bold text-[11px]">
                              ${sp.autoDetected ? `✓ 4 Fiducial (${esc(sp.cvEngine || 'opencv')})` : `⚠ Fiducial: ${sp.foundCount}/4`}
                            </span>
                            ${
                              sp.qrCompatibility && sp.qrCompatibility.reusedCrossExam
                                ? `<span class="px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 font-bold text-[11px]">
                                    ♻️ LJK Fleksibel (${sp.qrCompatibility.mode === 'universal' ? 'QR Universal' : 'LJK Ujian Lama'} • ${sp.qrCompatibility.physicalSlots} Slot)
                                  </span>`
                                : ''
                            }
                            <span class="px-2 py-0.5 rounded-full ${sp.detectedKelas ? 'bg-purple-100 text-purple-900' : 'bg-amber-100 text-amber-900'} font-bold text-[11px]">
                              ${sp.detectedKelas ? `✓ Kelas OMR: ${esc(sp.detectedKelas)} (${esc(sp.detectedGrade)}•${esc(sp.detectedBranch)})` : '⚠ Bulatan Kelas Belum Lengkap'}
                            </span>
                            <span class="px-2 py-0.5 rounded-full ${sp.rollNo && sp.rollNo.length === 2 ? 'bg-blue-100 text-blue-900' : 'bg-amber-100 text-amber-900'} font-bold text-[11px]">
                              ${sp.rollNo ? `Absen OMR: #${esc(sp.rollNo)}` : '⚠ Absen Kosong'}
                            </span>
                            ${sc.workedCounts ? `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">Dikerjakan: PG ${sc.workedCounts.pg} • PGK ${sc.workedCounts.pgk} • Isian ${sc.workedCounts.isian}</span>` : ''}
                          </div>
                          <div class="text-[11px] text-slate-500 mt-1">Ungu = Kelas &amp; Cabang • Biru = Absen &amp; Kode P–S • Hijau = Benar (T) • Merah = Salah/Duplikat/Penalti Kuota</div>
                        </div>
                        <div class="flex items-center gap-3">
                          <div class="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                            <div class="text-[10px] font-bold uppercase text-emerald-700">Nilai Akhir</div>
                            <div class="text-2xl font-extrabold text-emerald-900">${sc.totalScore}</div>
                          </div>
                          <button type="button" data-omr-save-panel="${pIdx}" class="px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm">
                            💾 ${sp.savedScanId ? 'Perbarui Rekaman' : 'Simpan ke Rekap'}
                          </button>
                        </div>
                      </div>

                      ${
                        missingIdentity
                          ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs">
                              <strong>⚠️ Identitas Kelas / No. Absen belum lengkap (Simpan Otomatis Ditahan).</strong> Pilih Kelas atau langsung pilih <strong>Nama Siswa dari Roster Kelas</strong> di bawah agar Absen &amp; Nama terisi otomatis.
                            </div>`
                          : ''
                      }

                      <!-- Identitas Siswa Hasil Auto-Match + Pilih Cepat Roster + Override Paksa Siswa Baru -->
                      <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <div class="sm:col-span-2">
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">1. Kelas</label>
                            <select data-sp-field="kelas" data-sp-idx="${pIdx}" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold">
                              ${allClasses.map((k) => `<option value="${esc(k)}" ${kelasVal === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
                              ${kelasVal && !allClasses.includes(kelasVal) ? `<option value="${esc(kelasVal)}" selected>${esc(kelasVal)}</option>` : ''}
                            </select>
                          </div>
                          <div class="sm:col-span-2">
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">2. No. Absen</label>
                            <input type="text" data-sp-field="rollNo" data-sp-idx="${pIdx}" value="${esc(sp.rollNo || '')}" placeholder="01-99" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-mono font-extrabold" />
                          </div>
                          <div class="sm:col-span-4">
                            <label class="block text-[10px] font-bold text-indigo-700 mb-0.5">⚡ Pilih dari Roster Kelas (Jika Lupa Absen)</label>
                            <select data-sp-roster="${pIdx}" class="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 font-bold text-slate-800">
                              <option value="">-- Pilih Siswa Kelas ${esc(kelasVal || '-')} (${rosterList.length}) --</option>
                              ${rosterList
                                .map((stu, rIdx) => {
                                  const rNo = String(rIdx + 1).padStart(2, '0');
                                  return `<option value="${rNo}|${esc(stu.id)}|${esc(stu.nama)}" ${sp.siswaId === stu.id ? 'selected' : ''}>${rNo} — ${esc(stu.nama)}</option>`;
                                })
                                .join('')}
                            </select>
                          </div>
                          <div class="sm:col-span-4">
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">3. Nama Siswa (Otomatis / Ketik Manual)</label>
                            <input type="text" data-sp-field="studentName" data-sp-idx="${pIdx}" value="${esc(sp.studentName || '')}" placeholder="Nama lengkap siswa baru..." class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-bold" />
                          </div>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/80">
                          <span class="text-[10.5px] text-slate-500">
                            ${
                              Number(sp.rollNo) > rosterList.length || sp.forceNewStudent
                                ? `<strong class="text-teal-800">🆕 Mode Siswa Baru Aktif:</strong> Absen #${esc(sp.rollNo || '?')} di luar roster (${rosterList.length} siswa) — ketik nama siswa di atas lalu simpan.`
                                : `Roster kelas ${esc(kelasVal || '-')} berisi ${rosterList.length} siswa. Untuk siswa baru yang belum terdaftar, gunakan absen &gt; ${rosterList.length}.`
                            }
                          </span>
                          <button type="button" data-sp-force-new="${pIdx}" class="px-3 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 font-extrabold text-[11px] transition">
                            🆕 Override Paksa Siswa Baru (Absen &gt; ${rosterList.length})
                          </button>
                        </div>
                      </div>

                      ${
                        (sc.duplicates && sc.duplicates.length) || invalidCnt || (sc.quotaWarnings && sc.quotaWarnings.length)
                          ? `<div class="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 space-y-1">
                              ${(sc.quotaWarnings || []).map((qw) => `<div><strong>⚖️ PENYESUAIAN KUOTA TIPE SOAL:</strong> ${esc(qw)}</div>`).join('')}
                              ${sc.duplicates && sc.duplicates.length ? `<div><strong>⚠️ TERDETEKSI KODE SOAL DUPLIKAT (${sc.duplicates.length}):</strong> ${sc.duplicates.map((d) => `<span class="inline-block ml-1 px-2 py-0.5 rounded bg-white border border-rose-200 font-mono font-bold">${esc(d.codeDisplay)} (Slot #${d.slots.join(' & #')})</span>`).join('')}</div>` : ''}
                              ${invalidCnt ? `<div><strong>🛠️ ADA ${invalidCnt} KODE SOAL TIDAK DIKENAL / SALAH BACA:</strong> Klik langsung bulatan <strong>P Q R S</strong> atau pilih kode pada kartu slot di kanan bawah.</div>` : ''}
                            </div>`
                          : ''
                      }

                      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                        <!-- Overlay Visual LJK Utuh -->
                        <div class="lg:col-span-4">
                          <div class="font-extrabold text-slate-700 mb-1.5">Hasil Koreksi Perspektif LJK Utuh:</div>
                          <img src="${sp.overlayDataUrl}" alt="Overlay LJK" class="w-full rounded-xl border border-slate-300 shadow-sm" />
                        </div>

                        <!-- Rincian Skor + Crop Isian Singkat + Crop Tiap Nomor & Lingkaran Interaktif 5x5 -->
                        <div class="lg:col-span-8 space-y-4">
                          <div class="grid grid-cols-3 gap-2">
                            <div class="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-center">
                              <div class="text-[10px] font-bold text-blue-700">PG (${sc.workedCounts ? sc.workedCounts.creditedPg + '/' + sc.workedCounts.pg : '-'})</div>
                              <div class="text-lg font-extrabold text-blue-900">${sc.pgScore}</div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-center">
                              <div class="text-[10px] font-bold text-purple-700">PG Kompleks (${sc.workedCounts ? sc.workedCounts.creditedPgk + '/' + sc.workedCounts.pgk : '-'})</div>
                              <div class="text-lg font-extrabold text-purple-900">${sc.pgkScore}</div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-center">
                              <div class="text-[10px] font-bold text-amber-700">Isian Singkat</div>
                              <div class="text-lg font-extrabold text-amber-900">${sc.isianScore}</div>
                            </div>
                          </div>

                          <!-- Crop Otomatis Area Isian Singkat -->
                          ${
                            sp.isianCropUrl
                              ? `
                            <div class="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2.5">
                              <div class="font-extrabold text-amber-950">✂ Crop Otomatis Area Isian Singkat (Verifikasi Cepat Guru):</div>
                              <img src="${sp.isianCropUrl}" alt="Crop Isian Singkat" class="w-full rounded-lg border border-amber-300 bg-white" />
                              ${
                                isianQs.length
                                  ? `<div class="space-y-1.5">
                                      ${isianQs
                                        .map((iq, iIdx) => {
                                          const rev = (sp.isianReview && sp.isianReview[iIdx]) || { code: iq.code, ratio: 0, points: 0, maxPoints: iq.weight || 5 };
                                          return `
                                            <div class="p-2 rounded-lg bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                                              <div class="min-w-0 flex-1">
                                                <span class="font-mono font-extrabold text-slate-900">${esc(iq.code)}</span>
                                                <span class="text-slate-500 ml-1">Kunci: <strong class="text-emerald-800">${esc((iq.acceptAnswers || iq.answer || []).join(' / '))}</strong> (Bobot ${iq.weight || 5})</span>
                                              </div>
                                              <div class="flex gap-1">
                                                <button type="button" data-omr-isian-grade="${pIdx}:${iIdx}:1" class="px-2 py-1 rounded font-bold border ${rev.ratio === 1 ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700'}">✓ Benar</button>
                                                <button type="button" data-omr-isian-grade="${pIdx}:${iIdx}:0.5" class="px-2 py-1 rounded font-bold border ${rev.ratio === 0.5 ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-50 text-slate-700'}">½ Parsial</button>
                                                <button type="button" data-omr-isian-grade="${pIdx}:${iIdx}:0" class="px-2 py-1 rounded font-bold border ${rev.ratio === 0 ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700'}">✕ Salah</button>
                                              </div>
                                            </div>
                                          `;
                                        })
                                        .join('')}
                                    </div>`
                                  : '<div class="text-slate-500 text-[11px]">Tidak ada soal Isian Singkat pada paket ini.</div>'
                              }
                            </div>
                          `
                              : ''
                          }

                          <!-- Crop Tiap Nomor Slot & Lingkaran OMR Interaktif 5x5 -->
                          ${renderInteractiveSlotMatrixList({
                            details: allDetails,
                            decodedBlocks: sp.decodedBlocks,
                            slotCrops: sp.slotCrops || {},
                            objQs,
                            modePrefix: 'sp',
                            panelIdx: pIdx,
                            showAll: omrState.slotViewAll
                          })}
                        </div>
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>
    `;
  }

  /* ===================== SUB-TAB 4: LAPORAN LENGKAP UJIAN & REKAP NILAI ===================== */
  function renderRecapSubTab(host, activeEx) {
    const allClasses = window.OmrEngine.listEffectiveClasses(omrState.classCfg);
    const ruleExam = omrState.recapExamId !== 'all'
      ? (omrState.exams.find((e) => e.id === omrState.recapExamId) || activeEx)
      : activeEx;
    const filtered = omrState.scans.filter((s) => {
      if (omrState.recapExamId !== 'all' && s.examId !== omrState.recapExamId) return false;
      if (omrState.recapKelas !== 'all' && norm(s.kelas).toUpperCase() !== norm(omrState.recapKelas).toUpperCase()) return false;
      return true;
    });
    const kktp = Number((ruleExam && ruleExam.config && ruleExam.config.kktp) || 75);
    const scores = filtered.map((s) => Number(s.totalScore || 0));
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const maxS = scores.length ? Math.max(...scores) : 0;
    const minS = scores.length ? Math.min(...scores) : 0;
    const tuntasCnt = scores.filter((v) => v >= kktp).length;
    const remedialCnt = scores.length - tuntasCnt;
    const tuntasPct = scores.length ? Math.round((tuntasCnt / scores.length) * 100) : 0;
    const dupCnt = filtered.filter((s) => (s.duplicates || []).length > 0).length;

    // 1. Rekap Ringkasan Per Kelas untuk Laporan Ujian
    const examAllScans = omrState.recapExamId !== 'all'
      ? omrState.scans.filter((s) => s.examId === omrState.recapExamId)
      : omrState.scans;
    const byClassMap = {};
    examAllScans.forEach((s) => {
      const k = norm(s.kelas) || 'Tanpa Kelas';
      if (!byClassMap[k]) byClassMap[k] = [];
      byClassMap[k].push(Number(s.totalScore || 0));
    });
    const classSummaryRows = Object.keys(byClassMap).sort().map((k) => {
      const arr = byClassMap[k];
      const cAvg = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
      const cTuntas = arr.filter((v) => v >= kktp).length;
      return { kelas: k, count: arr.length, avg: cAvg, tuntas: cTuntas, remedial: arr.length - cTuntas, pct: Math.round((cTuntas / arr.length) * 100) };
    });

    // 2. Analisis Daya Serap Butir Soal per Kode Unik (khusus saat melihat 1 ujian spesifik)
    const targetExamForItems = omrState.recapExamId !== 'all'
      ? omrState.exams.find((e) => e.id === omrState.recapExamId)
      : (omrState.exams.length === 1 ? omrState.exams[0] : null);
    const itemStats = targetExamForItems
      ? (targetExamForItems.questions || []).filter((q) => q.qType !== 'isian').map((q) => {
          let dijawab = 0, benar = 0, parsial = 0, salah = 0;
          filtered.forEach((s) => {
            (s.details || []).forEach((d) => {
              if (d.code === q.code && d.status !== 'kosong') {
                dijawab++;
                if (d.status === 'benar') benar++;
                else if (d.status === 'parsial') parsial++;
                else salah++;
              }
            });
          });
          const serap = dijawab ? Math.round(((benar + parsial * 0.5) / dijawab) * 100) : 0;
          return { q, dijawab, benar, parsial, salah, serap };
        })
      : [];

    const sched = ruleExam ? norm(ruleExam.scheduledDate || (ruleExam.config && ruleExam.config.scheduledDate)) : '';
    const curStatus = ruleExam ? norm(ruleExam.examStatus || (ruleExam.config && ruleExam.config.examStatus) || 'berlangsung') : 'berlangsung';

    return `
      <div class="space-y-5 text-xs">
        <!-- Header Laporan Ujian Terpilih -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" data-omr-sub="hub" class="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold transition">
                ← Daftar Semua Ujian
              </button>
              <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold text-[11px]">
                📊 Laporan Lengkap Ujian OMR
              </span>
              ${sched ? `<span class="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px]">📅 ${esc(fmtShortDate(sched))}</span>` : ''}
            </div>
            <h4 class="text-base sm:text-lg font-extrabold text-slate-900 pt-1">
              ${omrState.recapExamId === 'all' ? `Rekap Gabungan Seluruh Paket Ujian (${omrState.exams.length} Paket)` : esc((ruleExam && ruleExam.title) || 'Laporan Ujian')}
            </h4>
            ${
              ruleExam && omrState.recapExamId !== 'all'
                ? `<p class="text-slate-500 font-semibold">${esc(ruleExam.subject || 'Akidah Akhlak')} • Semester ${esc(ruleExam.semester || 'Ganjil')} TP ${esc(ruleExam.tahunPelajaran || '2026/2027')} • ${(ruleExam.questions || []).length} Soal • KKTP ${kktp}</p>`
                : '<p class="text-slate-500">Pilih ujian tertentu pada filter di bawah untuk melihat analisis butir soal per kode unik.</p>'
            }
          </div>

          <div class="flex flex-wrap items-center gap-2">
            ${
              ruleExam && ruleExam.id && omrState.recapExamId !== 'all'
                ? `
                <select id="omrQuickLifecycleSelect" class="min-h-[40px] px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/50 text-indigo-950 font-extrabold">
                  <option value="direncanakan" ${curStatus === 'direncanakan' ? 'selected' : ''}>📅 Status: Akan Dilaksanakan</option>
                  <option value="berlangsung" ${curStatus === 'berlangsung' ? 'selected' : ''}>🟢 Status: Sedang Berlangsung</option>
                  <option value="selesai" ${curStatus === 'selesai' ? 'selected' : ''}>✅ Status: Telah Dilaksanakan</option>
                  <option value="arsip" ${curStatus === 'arsip' ? 'selected' : ''}>🗄️ Status: Diarsipkan</option>
                </select>
                `
                : ''
            }
            <button type="button" data-omr-sub="scan" class="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold transition">
              📷 Scan LJK Ujian Ini
            </button>
            <button type="button" id="btnOmrExportRecapCsv" class="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold transition">
              ⬇ Ekspor CSV
            </button>
          </div>
        </div>

        <!-- 6 Kartu KPI Laporan Ujian -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Peserta Discan</div>
            <div class="text-2xl font-extrabold text-slate-900 mt-1">${filtered.length}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Rata-Rata Nilai</div>
            <div class="text-2xl font-extrabold text-emerald-700 mt-1">${avg}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
            <div class="text-emerald-800 font-semibold">Tuntas (≥ ${kktp})</div>
            <div class="text-2xl font-extrabold text-emerald-700 mt-1">${tuntasCnt} <span class="text-xs">(${tuntasPct}%)</span></div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-sm">
            <div class="text-amber-800 font-semibold">Remedial (&lt; ${kktp})</div>
            <div class="text-2xl font-extrabold text-amber-700 mt-1">${remedialCnt}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Max / Min</div>
            <div class="text-2xl font-extrabold text-indigo-700 mt-1">${maxS} / ${minS}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Kode Duplikat</div>
            <div class="text-2xl font-extrabold ${dupCnt ? 'text-rose-600' : 'text-slate-400'} mt-1">${dupCnt}</div>
          </div>
        </div>

        <!-- Ringkasan Ketuntasan Per Kelas -->
        ${
          classSummaryRows.length > 0
            ? `
            <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h5 class="text-xs sm:text-sm font-extrabold text-slate-900">🏫 Rekapitulasi Capaian &amp; Ketuntasan Per Kelas</h5>
                <span class="text-[11px] text-slate-500">Klik kartu kelas untuk memfilter daftar siswa</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                ${classSummaryRows
                  .map(
                    (cr) => `
                    <button
                      type="button"
                      data-omr-quick-cls="${esc(cr.kelas)}"
                      class="text-left p-3 rounded-xl border transition ${
                        norm(omrState.recapKelas).toUpperCase() === norm(cr.kelas).toUpperCase()
                          ? 'border-emerald-500 bg-emerald-50/70'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-white'
                      }"
                    >
                      <div class="flex items-center justify-between">
                        <span class="font-extrabold text-slate-900">${esc(cr.kelas)}</span>
                        <span class="text-[10.5px] font-bold text-slate-500">${cr.count} siswa</span>
                      </div>
                      <div class="mt-1 text-base font-extrabold text-emerald-700">Rata-rata ${cr.avg}</div>
                      <div class="text-[10.5px] text-slate-600 mt-0.5">Tuntas ${cr.tuntas} (${cr.pct}%) • Remidi ${cr.remedial}</div>
                    </button>
                  `
                  )
                  .join('')}
              </div>
            </div>
          `
            : ''
        }

        <!-- Analisis Daya Serap Butir Soal per Kode Unik PQRST -->
        ${
          itemStats.length > 0
            ? `
            <details class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <summary class="px-5 py-3.5 cursor-pointer bg-slate-50 hover:bg-slate-100 flex flex-wrap items-center justify-between gap-2 list-none">
                <div>
                  <span class="font-extrabold text-slate-900 text-xs sm:text-sm">🔬 Laporan Analisis Daya Serap Butir Soal (${itemStats.length} Kode Unik PQRST)</span>
                  <span class="block text-[11px] text-slate-500">Menampilkan tingkat keterjawaban dan ketepatan setiap soal acak berdasarkan hasil scan siswa</span>
                </div>
                <span class="px-3 py-1 rounded-lg bg-slate-800 text-white font-bold text-[11px]">▾ Lihat Analisis Soal</span>
              </summary>
              <div class="max-h-80 overflow-y-auto border-t border-slate-200">
                <table class="w-full text-left border-collapse text-[11.5px]">
                  <thead class="bg-slate-50 border-b sticky top-0">
                    <tr class="text-[10.5px] font-extrabold uppercase text-slate-500">
                      <th class="py-2.5 px-4">Kode LJK</th>
                      <th class="py-2.5 px-2">Tipe</th>
                      <th class="py-2.5 px-3">Pertanyaan</th>
                      <th class="py-2.5 px-2 text-center">Dijawab</th>
                      <th class="py-2.5 px-2 text-center">Benar</th>
                      <th class="py-2.5 px-2 text-center">Salah</th>
                      <th class="py-2.5 px-4 text-right">Daya Serap</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${itemStats
                      .map(
                        ({ q, dijawab, benar, parsial, salah, serap }) => `
                        <tr class="hover:bg-slate-50">
                          <td class="py-2 px-4 font-mono font-extrabold text-slate-900 whitespace-nowrap">${esc(q.codeDisplay || q.code)}</td>
                          <td class="py-2 px-2 uppercase font-bold">${esc(q.qType)}</td>
                          <td class="py-2 px-3 text-slate-700 truncate max-w-xs">${esc(q.text)}</td>
                          <td class="py-2 px-2 text-center font-bold">${dijawab}</td>
                          <td class="py-2 px-2 text-center text-emerald-700 font-bold">${benar}${parsial ? ` (+${parsial}p)` : ''}</td>
                          <td class="py-2 px-2 text-center text-rose-600 font-bold">${salah}</td>
                          <td class="py-2 px-4 text-right font-extrabold ${serap >= 75 ? 'text-emerald-700' : serap >= 50 ? 'text-amber-700' : 'text-rose-700'}">${dijawab ? `${serap}%` : '—'}</td>
                        </tr>
                      `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </details>
          `
            : ''
        }

        <!-- Panel Edit Ketentuan Nilai & Kuota Minimal Soal untuk Hitung Ulang Seluruh Rekap -->
        ${renderPostScanRulesCard(ruleExam)}

        <!-- Tabel Lengkap Nilai Siswa & Link Crop Isian Google Drive -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="p-4 border-b flex flex-wrap items-center justify-between gap-2.5">
            <div class="flex flex-wrap gap-2">
              <select id="omrRecapExamFilter" class="min-h-[38px] px-3 py-2 rounded-xl border border-slate-300 font-bold">
                <option value="all">Semua Paket Ulangan (${omrState.exams.length})</option>
                ${omrState.exams.map((e) => `<option value="${esc(e.id)}" ${omrState.recapExamId === e.id ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}
              </select>
              <select id="omrRecapKelasFilter" class="min-h-[38px] px-3 py-2 rounded-xl border border-slate-300 font-bold">
                <option value="all">Semua Kelas</option>
                ${allClasses.map((k) => `<option value="${esc(k)}" ${omrState.recapKelas === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
              </select>
            </div>
            <div class="text-[11px] text-slate-500 font-semibold">
              Menampilkan <strong>${filtered.length}</strong> hasil pemindaian siswa
            </div>
          </div>

          ${
            filtered.length === 0
              ? '<div class="p-10 text-center text-slate-400">Belum ada hasil pemindaian LJK tersimpan untuk ujian/kelas ini. Klik <strong>📷 Scan LJK Ujian Ini</strong> untuk mulai memindai.</div>'
              : `
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-slate-50 border-b text-[11px] font-extrabold uppercase text-slate-500">
                    <th class="py-3 px-4">Absen &amp; Siswa</th>
                    <th class="py-3 px-3">Kelas</th>
                    <th class="py-3 px-3">Ulangan</th>
                    <th class="py-3 px-2 text-center">PG</th>
                    <th class="py-3 px-2 text-center">PGK</th>
                    <th class="py-3 px-2 text-center">Isian</th>
                    <th class="py-3 px-2 text-center">Status / Crop</th>
                    <th class="py-3 px-3 text-center">Nilai Akhir</th>
                    <th class="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${filtered
                    .map((s) => {
                      const ex = omrState.exams.find((x) => x.id === s.examId);
                      const rowKktp = Number((ex && ex.config && ex.config.kktp) || 75);
                      const qPenCnt = (s.details || []).filter((d) => d.status === 'penalti_kuota').length;
                      const isPass = Number(s.totalScore) >= rowKktp;
                      const hasDriveCrop = s.isianCropDriveUrl && /^https?:\/\//i.test(s.isianCropDriveUrl);
                      return `
                        <tr class="hover:bg-slate-50">
                          <td class="py-3 px-4">
                            <div class="font-extrabold text-slate-900"><span class="font-mono text-emerald-700 mr-1">#${esc(s.rollNo || '--')}</span>${esc(s.studentName)}</div>
                            <div class="text-[10px] text-slate-400">${fmtDate(s.scannedAt)}${s.overrideNote ? ` • <em>${esc(s.overrideNote)}</em>` : ''}</div>
                          </td>
                          <td class="py-3 px-3 font-bold">${esc(s.kelas || '-')}</td>
                          <td class="py-3 px-3 text-slate-600">${esc(ex ? ex.title : s.examId)}</td>
                          <td class="py-3 px-2 text-center">${s.pgScore}</td>
                          <td class="py-3 px-2 text-center">${s.pgkScore}</td>
                          <td class="py-3 px-2 text-center">${s.isianScore}</td>
                          <td class="py-3 px-2 text-center space-x-1">
                            <span class="px-2 py-0.5 rounded-full font-bold text-[10px] ${isPass ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${isPass ? 'Tuntas' : 'Remedial'}</span>
                            ${(s.duplicates || []).length ? `<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">Dup:${s.duplicates.length}</span>` : ''}
                            ${qPenCnt ? `<span class="px-1.5 py-0.5 rounded bg-purple-100 text-purple-900 font-bold">Kuota:-${qPenCnt}</span>` : ''}
                            ${hasDriveCrop ? `<a href="${esc(s.isianCropDriveUrl)}" target="_blank" rel="noopener" class="inline-block px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-bold hover:underline" title="Buka PNG Crop Isian Singkat di Google Drive">🖼 Crop</a>` : ''}
                          </td>
                          <td class="py-3 px-3 text-center font-extrabold text-base ${isPass ? 'text-emerald-700' : 'text-amber-700'}">${s.totalScore}</td>
                          <td class="py-3 px-4 text-right whitespace-nowrap space-x-1">
                            <button type="button" data-omr-override-scan="${esc(s.id)}" class="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold transition">✏️ Koreksi</button>
                            <button type="button" data-omr-del-scan="${esc(s.id)}" class="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold transition">🗑️</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          `
          }
        </div>
      </div>
    `;
  }

  /* ===================== HELPER SYNC DRAFT, ROSTER, DUPLIKAT & SLOT REPAIR ===================== */
  function readDraftFieldsFromDom(ex) {
    const val = (id, def) => { const el = document.getElementById(id); return el ? el.value : def; };
    if (document.getElementById('omrTitle')) {
      ex.title = norm(val('omrTitle', ex.title));
      ex.subject = norm(val('omrSubject', ex.subject));
      ex.tahunPelajaran = norm(val('omrTP', ex.tahunPelajaran));
      ex.semester = norm(val('omrSem', ex.semester));
      ex.scheduledDate = norm(val('omrScheduledDate', ex.scheduledDate || ''));
      ex.examStatus = norm(val('omrExamStatus', ex.examStatus || 'berlangsung'));
      ex.classes = Array.from(document.querySelectorAll('input[name="omrExamClass"]:checked')).map((c) => c.value);
      const slotsVal = Number(val('omrSlotsPgPgk', 20));
      ex.config = {
        ...(ex.config || {}),
        author: norm(val('omrAuthor', 'Azzam Ghufrani, BA')),
        scheduledDate: ex.scheduledDate,
        examStatus: ex.examStatus,
        pgPgkSlots: slotsVal,
        totalObjTarget: Number(val('omrTotalObjTarget', slotsVal)),
        targetPgCount: Number(val('omrTargetPg', 15)),
        targetPgkCount: Number(val('omrTargetPgk', 5)),
        isianSlots: Number(val('omrSlotsIsian', 5)),
        minPg: Number(val('omrMinPg', 0)),
        minPgk: Number(val('omrMinPgk', 0)),
        minIsian: Number(val('omrMinIsian', 0)),
        quotaPenaltyMode: val('omrQuotaMode', 'cap_slots'),
        weightMode: val('omrWeightMode', 'from_bank'),
        customPgWeight: Number(val('omrCustomPgW', 2.5)),
        customPgkWeight: Number(val('omrCustomPgkW', 5)),
        customIsianWeight: Number(val('omrCustomIsianW', 5)),
        bonusPoints: Number(val('omrBonusPts', 0)),
        kktp: Number(val('omrKktp', 75)),
        paperMode: val('omrPaperMode', 'a4_split2'),
        pgkScoring: val('omrPgkRule', 'partial_strict'),
        duplicateRule: val('omrDupRule', 'one_wrong'),
        classOmrConfig: omrState.classCfg
      };
      ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
    }
  }

  function getClassRoster(host, kelas) {
    if (!kelas) return [];
    return (host.students || [])
      .filter((s) => norm(s.kelas).toUpperCase() === norm(kelas).toUpperCase() && s.jenis !== 'uji_coba')
      .sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || '')));
  }

  function autoMatchStudent(host, kelas, rollNo) {
    const rClean = norm(rollNo);
    if (!kelas || !rClean || !/^\d+$/.test(rClean)) return null;
    const list = getClassRoster(host, kelas);
    const idx = Number(rClean) - 1;
    return (idx >= 0 && idx < list.length) ? list[idx] : null;
  }

  function ensureSlotBlocks(decodedBlocks, totalSlots) {
    const byNo = {};
    (decodedBlocks || []).forEach((b) => {
      if (b && b.slotNo) {
        const code = b.code || '';
        const answers = Array.isArray(b.answers) ? b.answers.slice() : [];
        const matrix = window.OmrEngine.codeAnswersToMatrix(code, answers, b.matrix);
        byNo[Number(b.slotNo)] = {
          slotNo: Number(b.slotNo),
          status: b.status === 'blank' ? 'blank' : 'filled',
          code,
          answers,
          matrix
        };
      }
    });
    const maxS = Math.max(Number(totalSlots || 20), ...Object.keys(byNo).map(Number), 1);
    const out = [];
    for (let s = 1; s <= maxS; s++) {
      out.push(byNo[s] || { slotNo: s, status: 'blank', code: '', answers: [], matrix: window.OmrEngine.makeEmptySlotMatrix() });
    }
    return out;
  }

  function applyBubbleToggleOnBlock(blk, rowLbl, colLbl) {
    const mat = window.OmrEngine.codeAnswersToMatrix(blk.code, blk.answers, blk.matrix);
    if (colLbl === 'T') {
      mat[rowLbl].T = !mat[rowLbl].T;
    } else {
      const wasOn = Boolean(mat[rowLbl][colLbl]);
      window.OmrEngine.CODE_COLS.forEach((c) => { mat[rowLbl][c] = false; });
      mat[rowLbl][colLbl] = !wasOn;
    }
    const conv = window.OmrEngine.matrixToCodeAnswers(mat);
    blk.matrix = mat;
    blk.status = conv.status;
    blk.code = conv.code;
    blk.answers = conv.answers;
  }

  function applyQuickCodeOnBlock(blk, newCode) {
    if (newCode === '__BLANK__') {
      blk.status = 'blank';
      blk.code = '';
      blk.answers = [];
      blk.matrix = window.OmrEngine.makeEmptySlotMatrix();
    } else {
      blk.status = 'filled';
      blk.code = newCode;
      blk.matrix = window.OmrEngine.codeAnswersToMatrix(newCode, blk.answers, null);
    }
  }

  function findDuplicateSavedScan(examId, kelas, rollNo, siswaId, excludeId) {
    if (!examId) return null;
    const rClean = norm(rollNo);
    const kClean = norm(kelas).toUpperCase();
    const rPad = /^\d+$/.test(rClean) ? rClean.padStart(2, '0') : '';
    return (omrState.scans || []).find((s) => {
      if (s.examId !== examId) return false;
      if (excludeId && s.id === excludeId) return false;
      if (siswaId && s.siswaId && s.siswaId === siswaId) return true;
      const sr = norm(s.rollNo);
      const srPad = /^\d+$/.test(sr) ? sr.padStart(2, '0') : '';
      if (kClean && rPad && norm(s.kelas).toUpperCase() === kClean && srPad === rPad) return true;
      return false;
    }) || null;
  }

  async function saveScanPanelToDb(host, ex, pIdx, opts) {
    const options = opts || {};
    const sp = omrState.scanPanels[pIdx];
    if (!sp || sp.savingInProgress) return false;
    sp.savingInProgress = true;
    try {
      if (!ex.id) {
        const savedEx = await window.LmsApi.callApi('t_omrSaveExam', { exam: ex });
        if (savedEx && savedEx.ok) {
          ex.id = savedEx.exam.id;
          omrState.activeExamId = ex.id;
        }
      }
      // Jika bukan mode forceOverwrite, periksa sekali lagi apakah ganda
      if (!options.overwriteId && !sp.savedScanId) {
        const dup = findDuplicateSavedScan(ex.id, sp.kelas, sp.rollNo, sp.siswaId, null);
        if (dup) {
          sp.autoSaveStatus = 'duplicate_blocked';
          sp.duplicateOf = dup;
          sp.savingInProgress = false;
          openDuplicateScanPopup(host, ex, [{ pIdx, panel: sp, existing: dup }]);
          host.render();
          return false;
        }
      }
      const targetId = options.overwriteId || sp.savedScanId || '';
      const sc = sp.scoring || {};

      // Jika mode Siswa Baru aktif & belum punya siswaId, daftarkan langsung ke Database Utama (sheet "Siswa")
      const cleanName = norm(sp.studentName);
      if (sp.forceNewStudent && !sp.siswaId && cleanName && !/^Siswa (Baru|Absen) #/i.test(cleanName)) {
        try {
          const stRes = await window.LmsApi.callApi('t_saveStudent', {
            nama: cleanName,
            kelas: sp.kelas || '',
            statusSiswa: 'aktif',
            accountStatus: 'belum_daftar',
            catatan: `Ditambahkan otomatis dari Override Scan OMR (${ex.title || ex.id} • Absen #${sp.rollNo || '?'})`
          });
          if (stRes && stRes.ok && stRes.student && stRes.student.id) {
            sp.siswaId = stRes.student.id;
            if (Array.isArray(host.students)) host.students.push(stRes.student);
            host.showToast(`Siswa baru "${cleanName}" (${sp.kelas}) berhasil ditambahkan ke Database Utama!`, 'success');
          }
        } catch (stErr) {
          // Tetap lanjutkan simpan hasil scan meskipun tambah siswa gagal
        }
      }
      // Simpan decodedBlocks ringan tanpa gambar base64 agar sel Google Sheets tetap cepat
      const cleanBlocks = (sp.decodedBlocks || []).map((b) => ({
        slotNo: b.slotNo,
        status: b.status,
        code: b.code,
        answers: b.answers,
        matrix: b.matrix
      }));
      const payloadScan = {
        ...(targetId ? { id: targetId } : {}),
        examId: ex.id,
        kelas: sp.kelas || '',
        rollNo: /^\d+$/.test(norm(sp.rollNo)) ? norm(sp.rollNo).padStart(2, '0') : (sp.rollNo || ''),
        siswaId: sp.siswaId || '',
        studentName: sp.studentName || `Siswa Absen #${sp.rollNo || '?'}`,
        detectedGrade: sp.detectedGrade || '',
        detectedBranch: sp.detectedBranch || '',
        detectedKelas: sp.detectedKelas || '',
        totalScore: sc.totalScore || 0,
        pgScore: sc.pgScore || 0,
        pgkScore: sc.pgkScore || 0,
        isianScore: sc.isianScore || 0,
        duplicates: sc.duplicates || [],
        details: sc.details || [],
        decodedBlocks: cleanBlocks,
        isianReview: sp.isianReview || [],
        base64_crop_isian_singkat: sp.isianCropUrl || '',
        overrideNote: options.isAuto ? 'Tersimpan otomatis (identitas lengkap & valid)' : (options.note || '')
      };
      const res = await window.LmsApi.callApi('t_omrSaveScan', { scan: payloadScan });
      sp.savingInProgress = false;
      if (!res || !res.ok) {
        host.showToast((res && res.error) || 'Gagal menyimpan hasil scan.', 'error');
        return false;
      }
      const savedId = (res.scan && res.scan.id) || targetId;
      sp.savedScanId = savedId;
      sp.autoSaveStatus = 'saved';
      if (savedId && sp.slotCrops) {
        omrState.recentCropsByScanId[savedId] = sp.slotCrops;
      }
      await ensureLoaded(host, true);
      host.showToast(
        options.isAuto
          ? `⚡ Otomatis tersimpan: ${payloadScan.studentName} (${payloadScan.kelas} #${payloadScan.rollNo}) — Nilai ${payloadScan.totalScore}`
          : `Nilai ${payloadScan.studentName} (${payloadScan.totalScore}) berhasil disimpan ke Rekap OMR!`,
        'success'
      );
      host.render();
      return true;
    } catch (err) {
      sp.savingInProgress = false;
      host.showToast(err.message || 'Gagal menyimpan.', 'error');
      return false;
    }
  }

  function openDuplicateScanPopup(host, ex, dupEntries) {
    if (!dupEntries || !dupEntries.length) return;
    clearAutoSaveTimers();
    host.openModal(`
      <div class="p-6 space-y-4 text-xs">
        <div class="flex items-start justify-between gap-3 border-b pb-3">
          <div class="flex items-center gap-2.5">
            <span class="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center text-xl font-extrabold shrink-0">⚠️</span>
            <div>
              <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px]">NOTIFIKASI DETEKSI DATA GANDA / SUDAH DISCAN</span>
              <h3 class="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">LJK Siswa Ini Sudah Pernah Discan Sebelumnya!</h3>
            </div>
          </div>
          <button type="button" id="btnClsDupModal" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <p class="text-slate-600 leading-relaxed">
          Penyimpanan otomatis 5 detik <strong>dihentikan otomatis</strong> karena sistem mendeteksi identitas siswa yang sama sudah tercatat pada paket ulangan <strong>${esc(ex.title)}</strong>:
        </p>

        <div class="space-y-3">
          ${dupEntries
            .map(({ pIdx, panel, existing, sameSheetDup }) => {
              const newScore = (panel.scoring && panel.scoring.totalScore) ?? 0;
              return `
                <div class="p-4 rounded-2xl bg-rose-50/70 border border-rose-300 space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="font-extrabold text-sm text-rose-950">
                      ${esc(panel.panelLabel || `LJK #${pIdx + 1}`)} • Kelas ${esc(panel.kelas || '-')} • Absen #${esc(panel.rollNo || '--')} — ${esc(panel.studentName || 'Siswa')}
                    </div>
                    <span class="px-2.5 py-1 rounded-lg bg-white border border-rose-200 font-extrabold text-rose-800">Nilai Scan Baru: ${newScore}</span>
                  </div>
                  ${
                    sameSheetDup
                      ? `<div class="p-2.5 rounded-xl bg-white border border-rose-200 text-rose-900 font-semibold">
                          ⚠️ Kedua LJK pada lembar A4 yang sama memiliki Kelas &amp; Nomor Absen yang identik! Silakan koreksi nomor absen salah satu LJK terlebih dahulu.
                        </div>`
                      : existing
                      ? `<div class="p-2.5 rounded-xl bg-white border border-rose-200 text-slate-700 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div class="font-bold text-slate-900">Rekaman Sebelumnya (${esc(existing.id)}): Nilai <strong class="text-emerald-700">${existing.totalScore}</strong></div>
                            <div class="text-[11px] text-slate-500">Waktu scan lama: ${fmtDate(existing.scannedAt)} • PG ${existing.pgScore} / PGK ${existing.pgkScore} / Isian ${existing.isianScore}</div>
                          </div>
                          <button type="button" data-dup-overwrite="${pIdx}:${esc(existing.id)}" class="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-extrabold shadow-sm">
                            🔄 Timpa / Perbarui Nilai Lama
                          </button>
                        </div>`
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="flex flex-wrap justify-end gap-2 pt-2 border-t">
          <button type="button" id="btnDupEditIdentity" class="px-4 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold">
            ✏️ Tutup &amp; Perbaiki Absen / Pilih Siswa Lain
          </button>
        </div>
      </div>
    `);
    document.getElementById('btnClsDupModal')?.addEventListener('click', host.closeModal);
    document.getElementById('btnDupEditIdentity')?.addEventListener('click', host.closeModal);
    document.querySelectorAll('[data-dup-overwrite]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [pIdxStr, exId] = btn.getAttribute('data-dup-overwrite').split(':');
        host.closeModal();
        await saveScanPanelToDb(host, ex, Number(pIdxStr), { overwriteId: exId, note: 'Diperbarui (timpa scan ganda) oleh Guru' });
      });
    });
  }

  function startAutoSaveCountdown(host, ex) {
    clearAutoSaveTimers();
    if (!omrState.autoSaveEnabled) return;
    const hasActive = omrState.scanPanels.some((p) => p.autoSaveStatus === 'countdown');
    if (!hasActive) return;

    omrState.autoSaveTimerId = setInterval(async () => {
      let anyLeft = false;
      for (let i = 0; i < omrState.scanPanels.length; i++) {
        const sp = omrState.scanPanels[i];
        if (!sp || sp.autoSaveStatus !== 'countdown') continue;
        sp.autoSaveRemaining = Math.max(0, Number(sp.autoSaveRemaining || 0) - 1);
        const badgeEl = document.getElementById('spCountdownSec_' + i);
        if (badgeEl) badgeEl.textContent = String(sp.autoSaveRemaining);
        if (sp.autoSaveRemaining <= 0) {
          sp.autoSaveStatus = 'saving';
          clearAutoSaveTimers();
          await saveScanPanelToDb(host, ex, i, { isAuto: true });
          // Lanjutkan timer bila ada panel ke-2 pada lembar A4 yang juga sedang countdown
          startAutoSaveCountdown(host, ex);
          return;
        } else {
          anyLeft = true;
        }
      }
      if (!anyLeft) clearAutoSaveTimers();
    }, 1000);
  }

  function openManualQuestionModal(host, ex, editIdx) {
    const isEdit = editIdx !== null && editIdx !== undefined && editIdx >= 0;
    const q = isEdit ? ex.questions[editIdx] : {
      qType: 'pg', text: '', options: [{ id: 'A', text: '' }, { id: 'B', text: '' }, { id: 'C', text: '' }, { id: 'D', text: '' }, { id: 'E', text: '' }],
      answer: ['A'], acceptAnswers: [], weight: 2, topic: ''
    };
    const optMap = {};
    (q.options || []).forEach((o) => { optMap[o.id] = o.text; });
    const ansSet = new Set(q.answer || []);

    host.openModal(`
      <form id="formOmrManualQ" class="p-6 space-y-4 text-xs">
        <div class="flex justify-between items-center border-b pb-3">
          <h3 class="text-base font-extrabold text-slate-900">${isEdit ? '✏️ Edit Soal Ulangan OMR' : '+ Tambah Soal Baru (PG / PGK / Isian Singkat)'}</h3>
          <button type="button" id="btnClsOmrMQ" class="font-bold text-slate-400 text-base">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block font-bold mb-1">Tipe Soal</label>
            <select name="qType" id="omrMqType" class="w-full px-3 py-2 rounded-xl border font-bold">
              <option value="pg" ${q.qType === 'pg' ? 'selected' : ''}>Pilihan Ganda (PG)</option>
              <option value="pgk" ${q.qType === 'pgk' ? 'selected' : ''}>Pilihan Ganda Kompleks (PGK)</option>
              <option value="isian" ${q.qType === 'isian' ? 'selected' : ''}>Isian Singkat</option>
            </select>
          </div>
          <div>
            <label class="block font-bold mb-1">Bobot Nilai</label>
            <input type="number" name="weight" min="1" max="100" value="${Number(q.weight || 2)}" class="w-full px-3 py-2 rounded-xl border font-bold" />
          </div>
          <div>
            <label class="block font-bold mb-1">Topik (Opsional)</label>
            <input type="text" name="topic" value="${esc(q.topic || '')}" class="w-full px-3 py-2 rounded-xl border" />
          </div>
        </div>
        <div>
          <label class="block font-bold mb-1">Teks Pertanyaan *</label>
          <textarea name="text" rows="3" required class="w-full p-3 rounded-xl border border-slate-300">${esc(q.text || '')}</textarea>
        </div>
        <div id="omrMqObjBox" class="space-y-2" style="${q.qType === 'isian' ? 'display:none' : ''}">
          <div class="font-bold text-slate-700">Pilihan Jawaban &amp; Centang Kunci (PG: 1 kunci, PGK: ≥2 kunci):</div>
          ${['A', 'B', 'C', 'D', 'E'].map((lid) => `
            <div class="flex items-center gap-2">
              <label class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border bg-emerald-50 font-extrabold cursor-pointer">
                <input type="checkbox" name="mqAns" value="${lid}" ${ansSet.has(lid) ? 'checked' : ''} /> ${lid}
              </label>
              <input type="text" name="mqOpt_${lid}" value="${esc(optMap[lid] || '')}" placeholder="Opsi ${lid}${lid === 'E' ? ' (opsional)' : ''}" class="flex-1 px-3 py-1.5 rounded-lg border border-slate-300" />
            </div>
          `).join('')}
        </div>
        <div id="omrMqIsianBox" style="${q.qType === 'isian' ? '' : 'display:none'}">
          <label class="block font-bold mb-1">Kunci Jawaban &amp; Variasi Isian Singkat (pisahkan variasi dengan tanda <code>|</code>)</label>
          <input type="text" name="isianKeys" value="${esc((q.acceptAnswers && q.acceptAnswers.length ? q.acceptAnswers : q.answer || []).join(' | '))}" placeholder="Contoh: syahadat | dua kalimat syahadat | syahadatain" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
        </div>
        <div class="flex justify-end gap-2 pt-2 border-t">
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-extrabold">✓ Simpan Soal ke Paket</button>
        </div>
      </form>
    `);

    document.getElementById('btnClsOmrMQ').addEventListener('click', host.closeModal);
    document.getElementById('omrMqType').addEventListener('change', (e) => {
      const isIs = e.target.value === 'isian';
      document.getElementById('omrMqObjBox').style.display = isIs ? 'none' : '';
      document.getElementById('omrMqIsianBox').style.display = isIs ? '' : 'none';
    });
    document.getElementById('formOmrManualQ').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const qType = fd.get('qType');
      const item = {
        id: isEdit ? q.id : `MQ-${Date.now().toString(36)}`,
        qType,
        text: norm(fd.get('text')),
        weight: Number(fd.get('weight') || (qType === 'isian' ? 5 : qType === 'pgk' ? 4 : 2)),
        topic: norm(fd.get('topic')),
        options: [],
        answer: [],
        acceptAnswers: []
      };
      if (qType === 'isian') {
        item.acceptAnswers = norm(fd.get('isianKeys')).split(/[|;]/).map(norm).filter(Boolean);
        item.answer = item.acceptAnswers.length ? [item.acceptAnswers[0]] : [];
      } else {
        item.options = ['A', 'B', 'C', 'D', 'E'].map((lid) => ({ id: lid, text: norm(fd.get('mqOpt_' + lid)) })).filter((o) => o.text);
        item.answer = Array.from(e.target.querySelectorAll('input[name="mqAns"]:checked')).map((c) => c.value);
        if (item.options.length < 2) return host.showToast('Isi minimal 2 opsi jawaban.', 'warning');
        if (qType === 'pg' && item.answer.length !== 1) return host.showToast('Soal PG harus memilih tepat 1 kunci.', 'warning');
        if (qType === 'pgk' && item.answer.length < 2) return host.showToast('Soal PGK harus memilih minimal 2 kunci.', 'warning');
      }
      if (isEdit) ex.questions[editIdx] = { ...ex.questions[editIdx], ...item };
      else ex.questions.push(item);
      const assigned = window.OmrEngine.assignUniqueCodes(ex.questions, true);
      ex.questions = assigned.questions;
      ex.codeMap = assigned.codeMap;
      host.closeModal();
      host.showToast('Soal ditambahkan & kode unik diperbarui.', 'success');
      host.render();
    });
  }

  function openScanOverrideModal(host, scan) {
    const ex = omrState.exams.find((x) => x.id === scan.examId) || null;
    const allClasses = window.OmrEngine.listEffectiveClasses(omrState.classCfg);
    const totalSlots = Number((ex && ex.config && ex.config.pgPgkSlots) || 20);
    const initialBlocks = (Array.isArray(scan.decodedBlocks) && scan.decodedBlocks.length)
      ? scan.decodedBlocks
      : (scan.details || []).map((d) => ({
          slotNo: d.slotNo,
          status: d.status === 'kosong' ? 'blank' : 'filled',
          code: d.code || '',
          answers: Array.isArray(d.answers) ? d.answers.slice() : []
        }));

    const isianQs = ex ? (ex.questions || []).filter((q) => q.qType === 'isian') : [];
    const objQs = ex ? (ex.questions || []).filter((q) => q.qType !== 'isian') : [];
    const cachedSlotCrops = omrState.recentCropsByScanId[scan.id] || {};

    const ov = {
      showAllSlots: false,
      kelas: scan.kelas || (allClasses[0] || ''),
      rollNo: scan.rollNo || '',
      siswaId: scan.siswaId || '',
      studentName: scan.studentName || '',
      pgScore: Number(scan.pgScore || 0),
      pgkScore: Number(scan.pgkScore || 0),
      isianScore: Number(scan.isianScore || 0),
      totalScore: Number(scan.totalScore || 0),
      duplicates: Array.isArray(scan.duplicates) ? scan.duplicates.slice() : [],
      quotaWarnings: [],
      details: Array.isArray(scan.details) ? JSON.parse(JSON.stringify(scan.details)) : [],
      decodedBlocks: ensureSlotBlocks(initialBlocks, totalSlots),
      isianReview: isianQs.map((iq, idx) => {
        const prev = (scan.isianReview || []).find((r) => r.code === iq.code) || (scan.isianReview || [])[idx];
        const ratio = prev && prev.ratio !== undefined ? Number(prev.ratio) : 0;
        const maxPoints = Number(iq.weight || 5);
        return { code: iq.code, questionId: iq.id, ratio, points: Math.round(maxPoints * ratio * 100) / 100, maxPoints };
      }),
      overrideNote: scan.overrideNote || ''
    };
    if (ex && (!ov.details || ov.details.length < totalSlots)) {
      const initSc = window.OmrEngine.scoreOmrSubmission(ex, ov.decodedBlocks, ov.isianReview);
      ov.details = initSc.details;
      ov.quotaWarnings = initSc.quotaWarnings || [];
    }

    const recalcFromSlots = () => {
      if (!ex) return;
      const sc = window.OmrEngine.scoreOmrSubmission(ex, ov.decodedBlocks, ov.isianReview);
      ov.pgScore = sc.pgScore;
      ov.pgkScore = sc.pgkScore;
      ov.isianScore = sc.isianScore;
      ov.totalScore = sc.totalScore;
      ov.duplicates = sc.duplicates;
      ov.quotaWarnings = sc.quotaWarnings || [];
      ov.details = sc.details;
      if (!ov.overrideNote) ov.overrideNote = 'Diperbaiki melalui Lingkaran OMR Interaktif';
    };

    const renderOvModal = () => {
      const roster = getClassRoster(host, ov.kelas);

      host.openModal(`
        <form id="formOmrOverrideScan" class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
          <div class="flex justify-between items-center border-b pb-3">
            <div>
              <span class="font-mono text-emerald-700 font-bold">${esc(scan.id)}</span>
              <h3 class="text-base font-extrabold text-slate-900">✏️ Perbaiki Absen, Lingkaran OMR Interaktif 5×5 &amp; Nilai</h3>
            </div>
            <button type="button" id="btnClsOmrOv" class="font-bold text-slate-400 text-base">✕</button>
          </div>

          <!-- 1. Perbaikan Kelas, No. Absen & Pilih Roster Siswa -->
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div class="font-extrabold text-slate-800">1. Perbaikan Kelas &amp; Identitas Siswa (Jika Siswa Lupa Mencatat Absen / Kelas):</div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div class="sm:col-span-3">
                <label class="block font-bold text-slate-600 mb-1">Kelas</label>
                <select id="ovKelas" name="kelas" class="w-full px-2.5 py-2 rounded-xl border bg-white font-bold">
                  ${allClasses.map((k) => `<option value="${esc(k)}" ${ov.kelas === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
                  ${ov.kelas && !allClasses.includes(ov.kelas) ? `<option value="${esc(ov.kelas)}" selected>${esc(ov.kelas)}</option>` : ''}
                </select>
              </div>
              <div class="sm:col-span-2">
                <label class="block font-bold text-slate-600 mb-1">No. Absen</label>
                <input type="text" id="ovRollNo" name="rollNo" value="${esc(ov.rollNo)}" placeholder="01-99" class="w-full px-2.5 py-2 rounded-xl border bg-white font-mono font-extrabold" />
              </div>
              <div class="sm:col-span-7">
                <label class="block font-bold text-indigo-700 mb-1">⚡ Pilih Cepat dari Daftar Siswa Kelas ${esc(ov.kelas || '-')}</label>
                <select id="ovRosterPick" class="w-full px-2.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50/60 font-bold">
                  <option value="">-- Pilih Siswa (${roster.length} siswa terdaftar) --</option>
                  ${roster
                    .map((stu, idx) => {
                      const rNo = String(idx + 1).padStart(2, '0');
                      return `<option value="${rNo}|${esc(stu.id)}|${esc(stu.nama)}" ${ov.siswaId === stu.id ? 'selected' : ''}>${rNo} — ${esc(stu.nama)}</option>`;
                    })
                    .join('')}
                </select>
              </div>
            </div>
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label class="block font-bold text-slate-600">Nama Siswa Tercatat (atau Ketik Manual untuk Siswa Baru)</label>
                <button type="button" id="btnOvForceNewStudent" class="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 font-extrabold text-[10.5px] transition">
                  🆕 Override Paksa Siswa Baru (Absen &gt; ${roster.length})
                </button>
              </div>
              <input type="text" id="ovStudentName" name="studentName" value="${esc(ov.studentName)}" class="w-full px-3 py-2 rounded-xl border bg-white font-bold" />
            </div>
          </div>

          ${
            ov.quotaWarnings && ov.quotaWarnings.length
              ? `<div class="p-3 rounded-xl bg-purple-50 border border-purple-300 text-purple-950 font-semibold space-y-0.5">
                  ${ov.quotaWarnings.map((w) => `<div>⚖️ ${esc(w)}</div>`).join('')}
                </div>`
              : ''
          }

          <!-- 2. Editor Crop Per Nomor & Matriks Lingkaran Interaktif 5x5 -->
          ${
            ex
              ? `
            ${renderInteractiveSlotMatrixList({
              details: ov.details,
              decodedBlocks: ov.decodedBlocks,
              slotCrops: cachedSlotCrops,
              objQs,
              modePrefix: 'ov',
              panelIdx: 0,
              showAll: ov.showAllSlots
            })}
            ${
              isianQs.length
                ? `
              <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                <div class="font-extrabold text-amber-950">Verifikasi Nilai Isian Singkat:</div>
                ${isianQs
                  .map((iq, iIdx) => {
                    const rev = ov.isianReview[iIdx] || { ratio: 0 };
                    return `
                      <div class="p-2 rounded-lg bg-white border border-amber-200 flex flex-wrap items-center justify-between gap-2">
                        <div><span class="font-mono font-extrabold">${esc(iq.code)}</span> — Kunci: <strong class="text-emerald-800">${esc((iq.acceptAnswers || iq.answer || []).join(' / '))}</strong></div>
                        <div class="flex gap-1">
                          <button type="button" data-ov-isian="${iIdx}:1" class="px-2 py-0.5 rounded font-bold border ${rev.ratio === 1 ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50'}">✓ Benar</button>
                          <button type="button" data-ov-isian="${iIdx}:0.5" class="px-2 py-0.5 rounded font-bold border ${rev.ratio === 0.5 ? 'bg-amber-500 text-white border-amber-500' : 'bg-slate-50'}">½ Parsial</button>
                          <button type="button" data-ov-isian="${iIdx}:0" class="px-2 py-0.5 rounded font-bold border ${rev.ratio === 0 ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50'}">✕ Salah</button>
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>`
                : ''
            }
          `
              : ''
          }

          <!-- 3. Ringkasan Skor & Override Manual Bebas -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label class="block font-bold mb-1">Nilai PG</label>
              <input type="number" id="ovPgScore" name="pgScore" min="0" max="100" value="${Number(ov.pgScore || 0)}" class="w-full px-3 py-2 rounded-xl border font-bold text-center" />
            </div>
            <div>
              <label class="block font-bold mb-1">Nilai PGK</label>
              <input type="number" id="ovPgkScore" name="pgkScore" min="0" max="100" value="${Number(ov.pgkScore || 0)}" class="w-full px-3 py-2 rounded-xl border font-bold text-center" />
            </div>
            <div>
              <label class="block font-bold mb-1">Nilai Isian</label>
              <input type="number" id="ovIsianScore" name="isianScore" min="0" max="100" value="${Number(ov.isianScore || 0)}" class="w-full px-3 py-2 rounded-xl border font-bold text-center" />
            </div>
            <div>
              <label class="block font-bold mb-1 text-emerald-800">Nilai Akhir (0–100, Bebas Edit)</label>
              <input type="number" id="ovTotalScore" name="totalScore" min="0" max="100" value="${Number(ov.totalScore || 0)}" class="w-full px-3 py-2 rounded-xl border-2 border-emerald-500 font-extrabold text-center text-emerald-900" />
            </div>
          </div>
          <div>
            <label class="block font-bold mb-1">Catatan Koreksi Manual Guru</label>
            <input type="text" id="ovNote" name="overrideNote" value="${esc(ov.overrideNote || '')}" placeholder="Mis. Siswa lupa menghitamkan absen / koreksi lingkaran slot #4" class="w-full px-3 py-2 rounded-xl border" />
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t">
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">✓ Simpan Perbaikan Hasil Scan</button>
          </div>
        </form>
      `);

      const syncOvFieldsFromDom = () => {
        ov.kelas = norm(document.getElementById('ovKelas')?.value || ov.kelas);
        ov.rollNo = norm(document.getElementById('ovRollNo')?.value || '');
        ov.studentName = norm(document.getElementById('ovStudentName')?.value || '');
        ov.pgScore = Number(document.getElementById('ovPgScore')?.value || 0);
        ov.pgkScore = Number(document.getElementById('ovPgkScore')?.value || 0);
        ov.isianScore = Number(document.getElementById('ovIsianScore')?.value || 0);
        ov.totalScore = Number(document.getElementById('ovTotalScore')?.value || 0);
        ov.overrideNote = norm(document.getElementById('ovNote')?.value || '');
      };

      document.getElementById('btnClsOmrOv').addEventListener('click', host.closeModal);

      document.querySelectorAll('#formOmrOverrideScan [data-toggle-slot-view]').forEach((b) => {
        b.addEventListener('click', () => {
          syncOvFieldsFromDom();
          ov.showAllSlots = b.getAttribute('data-toggle-slot-view') === 'all';
          renderOvModal();
        });
      });

      document.getElementById('ovKelas')?.addEventListener('change', () => {
        syncOvFieldsFromDom();
        const m = autoMatchStudent(host, ov.kelas, ov.rollNo);
        if (m) {
          ov.siswaId = m.id;
          ov.studentName = m.nama;
        }
        renderOvModal();
      });

      document.getElementById('ovRollNo')?.addEventListener('change', () => {
        syncOvFieldsFromDom();
        const m = autoMatchStudent(host, ov.kelas, ov.rollNo);
        if (m) {
          ov.siswaId = m.id;
          ov.studentName = m.nama;
          renderOvModal();
        }
      });

      document.getElementById('ovRosterPick')?.addEventListener('change', (e) => {
        if (!e.target.value) return;
        syncOvFieldsFromDom();
        const [rNo, stuId, stuNama] = e.target.value.split('|');
        ov.rollNo = rNo;
        ov.siswaId = stuId;
        ov.studentName = stuNama;
        if (!ov.overrideNote) ov.overrideNote = 'Identitas absen dilengkapi dari roster kelas';
        renderOvModal();
      });

      document.getElementById('btnOvForceNewStudent')?.addEventListener('click', () => {
        syncOvFieldsFromDom();
        const rList = getClassRoster(host, ov.kelas);
        const curNum = Number(norm(ov.rollNo));
        const nextExtra = Math.max(rList.length + 1, curNum > rList.length ? curNum : rList.length + 1);
        ov.rollNo = String(nextExtra).padStart(2, '0');
        ov.siswaId = '';
        if (!ov.studentName || ov.studentName.startsWith('Siswa Absen #')) {
          ov.studentName = `Siswa Baru #${ov.rollNo}`;
        }
        ov.overrideNote = `Override paksa siswa baru (Absen #${ov.rollNo}, belum di roster)`;
        renderOvModal();
      });

      document.querySelectorAll('[data-ov-slot-code]').forEach((sel) => {
        sel.addEventListener('change', () => {
          syncOvFieldsFromDom();
          const slotNo = Number(sel.getAttribute('data-ov-slot-code'));
          const blk = ov.decodedBlocks.find((b) => Number(b.slotNo) === slotNo);
          if (!blk) return;
          applyQuickCodeOnBlock(blk, sel.value);
          recalcFromSlots();
          renderOvModal();
        });
      });

      document.querySelectorAll('[data-ov-bubble]').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncOvFieldsFromDom();
          const [slotStr, rLbl, cLbl] = btn.getAttribute('data-ov-bubble').split(':');
          const blk = ov.decodedBlocks.find((b) => Number(b.slotNo) === Number(slotStr));
          if (!blk) return;
          applyBubbleToggleOnBlock(blk, rLbl, cLbl);
          recalcFromSlots();
          renderOvModal();
        });
      });

      document.querySelectorAll('[data-ov-isian]').forEach((btn) => {
        btn.addEventListener('click', () => {
          syncOvFieldsFromDom();
          const [iIdxStr, ratioStr] = btn.getAttribute('data-ov-isian').split(':');
          const item = ov.isianReview[Number(iIdxStr)];
          if (!item) return;
          const ratio = Number(ratioStr);
          item.ratio = ratio;
          item.points = Math.round(Number(item.maxPoints || 5) * ratio * 100) / 100;
          recalcFromSlots();
          renderOvModal();
        });
      });

      document.getElementById('formOmrOverrideScan').addEventListener('submit', async (e) => {
        e.preventDefault();
        syncOvFieldsFromDom();
        const cleanBlocks = (ov.decodedBlocks || []).map((b) => ({
          slotNo: b.slotNo,
          status: b.status,
          code: b.code,
          answers: b.answers,
          matrix: b.matrix
        }));
        // Jika mode Siswa Baru aktif di modal koreksi, daftarkan langsung ke Database Utama (sheet "Siswa")
        const cleanOvName = norm(ov.studentName);
        if (!ov.siswaId && ov.overrideNote && ov.overrideNote.includes('Override paksa siswa baru') && cleanOvName && !/^Siswa (Baru|Absen) #/i.test(cleanOvName)) {
          try {
            const stRes = await window.LmsApi.callApi('t_saveStudent', {
              nama: cleanOvName,
              kelas: ov.kelas || '',
              statusSiswa: 'aktif',
              accountStatus: 'belum_daftar',
              catatan: `Ditambahkan otomatis dari Koreksi Scan OMR (Absen #${ov.rollNo || '?'})`
            });
            if (stRes && stRes.ok && stRes.student && stRes.student.id) {
              ov.siswaId = stRes.student.id;
              if (Array.isArray(host.students)) host.students.push(stRes.student);
              host.showToast(`Siswa baru "${cleanOvName}" (${ov.kelas}) ditambahkan ke Database Utama!`, 'success');
            }
          } catch (stErr) {}
        }
        const res = await window.LmsApi.callApi('t_omrSaveScan', {
          scan: {
            ...scan,
            kelas: ov.kelas,
            rollNo: /^\d+$/.test(norm(ov.rollNo)) ? norm(ov.rollNo).padStart(2, '0') : ov.rollNo,
            siswaId: ov.siswaId,
            studentName: ov.studentName || `Siswa Absen #${ov.rollNo || '?'}`,
            pgScore: ov.pgScore,
            pgkScore: ov.pgkScore,
            isianScore: ov.isianScore,
            totalScore: ov.totalScore,
            duplicates: ov.duplicates,
            details: ov.details,
            decodedBlocks: cleanBlocks,
            isianReview: ov.isianReview,
            overrideNote: ov.overrideNote
          }
        });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan koreksi.', 'error');
        host.closeModal();
        await ensureLoaded(host, true);
        host.showToast('Perbaikan identitas & nilai OMR berhasil disimpan!', 'success');
        host.render();
      });
    };

    renderOvModal();
  }

  /* ===================== MODAL PERENCANAAN UJIAN BARU (KOMPATIBEL LJK LAMA) ===================== */
  function openPlanExamModal(host, opts) {
    const prefilled = (opts && Array.isArray(opts.prefilledQuestions) && opts.prefilledQuestions.length)
      ? opts.prefilledQuestions
      : (Array.isArray(omrState.pendingBankQuestions) && omrState.pendingBankQuestions.length ? omrState.pendingBankQuestions : null);
    const metaHint = (opts && opts.metaHint) || omrState.pendingBankMeta || null;
    const prePg = prefilled ? prefilled.filter((q) => q.qType === 'pg').length : 0;
    const prePgk = prefilled ? prefilled.filter((q) => q.qType === 'pgk').length : 0;
    const preIsian = prefilled ? prefilled.filter((q) => q.qType === 'isian').length : 0;
    const clsCfg = omrState.classCfg || window.OmrEngine.defaultClassConfig();
    const allClasses = window.OmrEngine.listEffectiveClasses(clsCfg);
    const activeSem = (host && host.semesters || []).find((s) => s.status === 'aktif');
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    // Ambil profil slot dari LJK ujian terakhir agar LJK lama otomatis 100% cocok tanpa cetak ulang!
    const lastExam = omrState.exams[0] || null;
    const defSlots = Math.max(Number((lastExam && lastExam.config && lastExam.config.pgPgkSlots) || 20), prePg + prePgk);
    const defIsian = Math.max(Number((lastExam && lastExam.config && lastExam.config.isianSlots) ?? 5), preIsian);
    const defSubject = (metaHint && metaHint.subject) || 'Akidah Akhlak';
    const defTitle = prefilled && metaHint && metaHint.examType
      ? `${metaHint.examType} — ${defSubject}${metaHint.grade ? ' Kls ' + (metaHint.grade === '10' ? 'X' : metaHint.grade === '11' ? 'XI' : 'XII') : ''}`
      : '';

    host.openModal(`
      <form id="formOmrPlanExam" class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3 border-b pb-3">
          <div>
            <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold text-[10.5px]">
              📅 PERENCANAAN UJIAN BARU • KOMPATIBEL LJK LAMA / UNIVERSAL
            </span>
            <h3 class="text-base sm:text-lg font-extrabold text-slate-900 mt-1">Rencanakan Ujian Harian / Asesmen OMR Baru</h3>
          </div>
          <button type="button" id="btnClsPlanModal" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        ${
          prefilled
            ? `<div class="p-3 rounded-xl bg-indigo-50 border border-indigo-300 text-indigo-950 font-bold">
                ✓ ${prefilled.length} Soal dari Bank Soal Terpadu siap dipakai (PG: ${prePg}, PGK: ${prePgk}${preIsian ? ', Isian: ' + preIsian : ''})! Tinggal lengkapi judul, tanggal &amp; kelas di bawah lalu simpan.
              </div>`
            : `<div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 leading-relaxed">
                ♻️ <strong>Hemat Kertas:</strong> Ujian baru ini otomatis kompatibel dengan <strong>Lembar LJK lama / Universal</strong> yang sudah Anda cetak sebelumnya (tidak perlu men-generate LJK baru).
              </div>`
        }

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-700 mb-1">Judul Ujian / Ulangan Harian *</label>
            <input type="text" name="title" required value="${esc(defTitle)}" placeholder="Contoh: Ulangan Harian Bab 2 — Asmaul Husna & Akhlak Terpuji" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-bold" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Mata Pelajaran</label>
            <input type="text" name="subject" value="${esc(defSubject)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
          </div>
          <div>
            <label class="block font-bold text-indigo-800 mb-1">Tanggal Pelaksanaan</label>
            <input type="date" name="scheduledDate" value="${tomorrow}" class="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50/40 font-bold" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Status Awal Ujian</label>
            <select name="examStatus" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
              <option value="direncanakan" selected>📅 Akan Dilaksanakan (Direncanakan)</option>
              <option value="berlangsung">🟢 Sedang Berlangsung (Siap Scan Hari Ini)</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">KKTP Ketuntasan</label>
            <input type="number" name="kktp" min="0" max="100" value="75" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-extrabold" />
          </div>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
          <div class="font-extrabold text-slate-800">Komposisi LJK &amp; Ambil Cepat Bank Soal LMS (Opsional)</div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Slot LJK (PG+PGK)</label>
              <input type="number" name="pgPgkSlots" min="5" max="36" value="${defSlots}" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 mb-0.5">Kotak Isian LJK</label>
              <input type="number" name="isianSlots" min="0" max="10" value="${defIsian}" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10.5px] font-bold text-blue-800 mb-0.5">Auto-Ambil PG LMS</label>
              <input type="number" name="autoPg" min="0" max="30" value="15" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
            </div>
            <div>
              <label class="block text-[10.5px] font-bold text-purple-800 mb-0.5">Auto-Ambil PGK LMS</label>
              <input type="number" name="autoPgk" min="0" max="20" value="5" class="w-full px-2.5 py-1.5 rounded-lg border bg-white font-extrabold text-center" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 mb-1">Sumber Mapel Database LMS (ketika Auto-Ambil &gt; 0)</label>
              <select name="lmsCourseId" class="w-full px-3 py-2 rounded-lg border bg-white font-bold">
                <option value="all">Semua Mapel &amp; Modul LMS</option>
                ${(host.courses || []).map((c) => `<option value="${esc(c.id)}">${esc(c.title)} (${esc(c.semesterId)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 mb-1">Filter Kanal Bank Soal</label>
              <select name="lmsChannel" class="w-full px-3 py-2 rounded-lg border bg-white font-bold">
                <option value="all" selected>Semua Kanal</option>
                <option value="omr">Khusus OMR</option>
                <option value="um">Khusus UM</option>
                <option value="asas">Khusus ASAS</option>
                <option value="uas">Khusus UAS</option>
                <option value="tam">TAM</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <div class="flex justify-end">
            <button type="button" id="btnPlanOpenBank" class="px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px]">🗃️ Pilih Ceklis di Bank Soal</button>
          </div>
        </div>

        <div>
          <div class="font-bold text-slate-700 mb-1.5">Pilih Kelas Peserta Ujian:</div>
          <div class="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            ${allClasses
              .map((k, idx) => `<label class="inline-flex items-center gap-1 px-2 py-1 rounded-lg border bg-white text-[11px] font-bold cursor-pointer"><input type="checkbox" name="planCls" value="${esc(k)}" ${idx < 4 ? 'checked' : ''} class="rounded text-emerald-700" /> ${esc(k)}</label>`)
              .join('')}
          </div>
        </div>

        <div class="flex flex-wrap justify-end gap-2.5 pt-2 border-t">
          <button type="button" id="btnCancelPlanModal" class="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold">Batal</button>
          <button type="submit" class="min-h-[40px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm">
            ✓ Simpan Rencana Ujian &amp; Siapkan Kode Soal
          </button>
        </div>
      </form>
    `);

    document.getElementById('btnClsPlanModal')?.addEventListener('click', () => {
      omrState.pendingBankQuestions = null; omrState.pendingBankMeta = null; host.closeModal();
    });
    document.getElementById('btnCancelPlanModal')?.addEventListener('click', () => {
      omrState.pendingBankQuestions = null; omrState.pendingBankMeta = null; host.closeModal();
    });
    document.getElementById('btnPlanOpenBank')?.addEventListener('click', () => {
      omrState.pendingBankQuestions = null; omrState.pendingBankMeta = null;
      host.closeModal();
      if (host.openBankSoal) host.openBankSoal();
    });
    document.getElementById('formOmrPlanExam')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const draft = makeEmptyDraft(host);
      draft.title = norm(fd.get('title')) || 'Ulangan Harian Baru';
      draft.subject = norm(fd.get('subject')) || 'Akidah Akhlak';
      draft.tahunPelajaran = (activeSem && activeSem.tahunPelajaran) || '2026/2027';
      draft.semester = (activeSem && activeSem.semester) || 'Ganjil';
      draft.scheduledDate = norm(fd.get('scheduledDate'));
      draft.examStatus = norm(fd.get('examStatus')) || 'direncanakan';
      draft.classes = Array.from(e.target.querySelectorAll('input[name="planCls"]:checked')).map((c) => c.value);
      const slots = Math.max(5, Math.min(36, Number(fd.get('pgPgkSlots') || 20)));
      const isSlots = Math.max(0, Math.min(10, Number(fd.get('isianSlots') ?? 5)));
      const autoPg = Math.max(0, Number(fd.get('autoPg') || 0));
      const autoPgk = Math.max(0, Number(fd.get('autoPgk') || 0));

      draft.config = {
        ...draft.config,
        scheduledDate: draft.scheduledDate,
        examStatus: draft.examStatus,
        universalQr: true,
        pgPgkSlots: slots,
        totalObjTarget: slots,
        targetPgCount: autoPg || 15,
        targetPgkCount: autoPgk || 5,
        isianSlots: isSlots,
        minPgk: Math.min(slots, autoPgk > 0 ? Math.min(5, autoPgk) : 0),
        kktp: Number(fd.get('kktp') || 75),
        classOmrConfig: clsCfg
      };

      host.closeModal();
      host.setLoader(true, 'Menyimpan Rencana Ujian Baru...', 'Menyiapkan kode unik matriks PQRST yang kompatibel dengan LJK Universal/Lama.');
      if (prefilled && prefilled.length) {
        draft.questions = prefilled.map((q) => ({
          ...q,
          weight: Number(q.weight || (q.qType === 'isian' ? 5 : (q.qType === 'pgk' ? 4 : 2)))
        }));
        omrState.pendingBankQuestions = null;
        omrState.pendingBankMeta = null;
      } else if (autoPg + autoPgk > 0) {
        const qRes = await window.LmsApi.callApi('t_omrBankQuestions', { courseId: fd.get('lmsCourseId') || 'all', channel: fd.get('lmsChannel') || 'all' });
        if (qRes && qRes.ok) {
          const pool = qRes.questions || [];
          const pick = (type, n) => {
            const cand = pool.filter((q) => q.qType === type);
            for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
            return cand.slice(0, n).map((q) => ({ ...q, weight: type === 'pgk' ? 4 : 2 }));
          };
          draft.questions = pick('pg', autoPg).concat(pick('pgk', autoPgk));
        }
      }
      const assigned = window.OmrEngine.assignUniqueCodes(draft.questions, false);
      draft.questions = assigned.questions;
      draft.codeMap = assigned.codeMap;
      draft.layout = window.OmrEngine.computeLjkLayout(draft.config, clsCfg);

      const saved = await window.LmsApi.callApi('t_omrSaveExam', { exam: draft });
      host.setLoader(false);
      if (!saved || !saved.ok) return host.showToast((saved && saved.error) || 'Gagal merencanakan ujian.', 'error');
      omrState.activeExamId = saved.exam.id;
      omrState.recapExamId = saved.exam.id;
      omrState.draftExam = JSON.parse(JSON.stringify(saved.exam));
      await ensureLoaded(host, true);
      omrState.subTab = 'hub';
      host.showToast(`Ujian "${saved.exam.title}" berhasil dijadwalkan & siap menggunakan LJK lama/universal!`, 'success');
      host.render();
    });
  }

  /* ===================== BIND EVENTS ===================== */
  function bindEvents(host) {
    if (!omrState.loaded) {
      ensureLoaded(host, false).then(() => host.render());
      return;
    }
    const ex = getActiveExam(host);

    const selectAndOpenExam = (examId, targetSubTab) => {
      const found = omrState.exams.find((x) => x.id === examId);
      if (!found) return;
      if (omrState.subTab === 'scan' && targetSubTab !== 'scan') stopCamera();
      omrState.activeExamId = found.id;
      omrState.recapExamId = found.id;
      omrState.draftExam = JSON.parse(JSON.stringify(found));
      omrState.scanPanels = [];
      omrState.subTab = targetSubTab || 'recap';
      host.render();
    };

    // Tombol Perencanaan Ujian Baru & Download Cepat PDF LJK Universal
    ['btnOmrPlanNewExam', 'btnHubPlanExam2', 'btnHubEmptyPlan'].forEach((bid) => {
      const el = document.getElementById(bid);
      if (el) el.addEventListener('click', () => openPlanExamModal(host));
    });

    const btnQuickUniPdf = document.getElementById('btnOmrQuickUniversalPdf');
    if (btnQuickUniPdf) {
      btnQuickUniPdf.addEventListener('click', () => {
        try {
          const out = window.OmrGenerator.downloadLjkPdf(ex, {
            paperMode: 'a4_split2',
            copies: omrState.printCopies || 2,
            kelas: '',
            classCfg: omrState.classCfg,
            universalQr: true,
            universalHeader: true
          });
          host.showToast(`PDF LJK Universal (${out.fileName}) berhasil diunduh — dapat dipakai lintas ujian!`, 'success');
        } catch (err) {
          host.showToast(err.message || 'Gagal membuat PDF LJK.', 'error');
        }
      });
    }

    // Filter & Klik Kartu di Hub Daftar Ujian
    document.querySelectorAll('[data-omr-hub-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        omrState.hubFilter = b.getAttribute('data-omr-hub-filter') || 'all';
        host.render();
      });
    });
    document.getElementById('omrHubKelasFilter')?.addEventListener('change', (e) => {
      omrState.hubKelas = e.target.value || 'all';
      host.render();
    });

    document.querySelectorAll('[data-omr-card-action]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const [act, exId] = (b.getAttribute('data-omr-card-action') || '').split(':');
        selectAndOpenExam(exId, act || 'recap');
      });
    });

    document.querySelectorAll('[data-omr-card-archive]').forEach((b) => {
      b.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const exId = b.getAttribute('data-omr-card-archive');
        const found = omrState.exams.find((x) => x.id === exId);
        if (!found) return;
        const eScans = omrState.scans.filter((s) => s.examId === exId);
        const curLc = resolveExamLifecycle(found, eScans.length);
        const nextStatus = curLc === 'archived' ? (eScans.length > 0 ? 'selesai' : 'berlangsung') : 'arsip';
        found.examStatus = nextStatus;
        found.config = { ...(found.config || {}), examStatus: nextStatus };
        await window.LmsApi.callApi('t_omrSaveExam', { exam: found });
        await ensureLoaded(host, true);
        host.showToast(
          nextStatus === 'arsip' ? `Ujian "${found.title}" dipindahkan ke Arsip.` : `Ujian "${found.title}" dipulihkan dari Arsip.`,
          'info'
        );
        host.render();
      });
    });

    document.querySelectorAll('[data-omr-card-delete]').forEach((b) => {
      b.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const exId = b.getAttribute('data-omr-card-delete');
        const found = omrState.exams.find((x) => x.id === exId);
        if (!found) return;
        if (!confirm(`Hapus ujian "${found.title}" beserta hasil pindaian terkait?`)) return;
        await window.LmsApi.callApi('t_omrDeleteExam', { id: exId, deleteScans: true });
        if (omrState.activeExamId === exId) {
          omrState.activeExamId = '';
          omrState.draftExam = null;
        }
        if (omrState.recapExamId === exId) omrState.recapExamId = 'all';
        await ensureLoaded(host, true);
        host.showToast(`Ujian "${found.title}" berhasil dihapus.`, 'info');
        host.render();
      });
    });

    document.querySelectorAll('[data-omr-open-exam]').forEach((card) => {
      card.addEventListener('click', () => {
        selectAndOpenExam(card.getAttribute('data-omr-open-exam'), 'recap');
      });
    });

    // Header exam selector & sub-tabs
    const selEx = document.getElementById('omrSelectExam');
    if (selEx) {
      selEx.addEventListener('change', (e) => {
        const v = e.target.value;
        if (v === '__new__') {
          omrState.activeExamId = '';
          omrState.draftExam = makeEmptyDraft(host);
          omrState.subTab = 'config';
        } else {
          const found = omrState.exams.find((x) => x.id === v);
          if (found) {
            omrState.activeExamId = found.id;
            omrState.recapExamId = found.id;
            omrState.draftExam = JSON.parse(JSON.stringify(found));
          }
        }
        omrState.scanPanels = [];
        host.render();
      });
    }
    const btnNew = document.getElementById('btnOmrNewExam');
    if (btnNew) {
      btnNew.addEventListener('click', () => {
        omrState.activeExamId = '';
        omrState.draftExam = makeEmptyDraft(host);
        omrState.subTab = 'config';
        host.render();
      });
    }
    document.querySelectorAll('[data-omr-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        readDraftFieldsFromDom(ex);
        const nextSub = b.getAttribute('data-omr-sub');
        if (omrState.subTab === 'scan' && nextSub !== 'scan') stopCamera();
        if (nextSub === 'recap' && ex && ex.id) omrState.recapExamId = ex.id;
        omrState.subTab = nextSub;
        host.render();
      });
    });

    // ---- SUB-TAB 1: CONFIG & BANK SOAL ----
    const btnSaveExam = document.getElementById('btnOmrSaveExam');
    if (btnSaveExam) {
      btnSaveExam.addEventListener('click', async () => {
        readDraftFieldsFromDom(ex);
        if (!ex.title) return host.showToast('Judul ulangan wajib diisi.', 'warning');
        const assigned = window.OmrEngine.assignUniqueCodes(ex.questions || [], true);
        ex.questions = assigned.questions;
        ex.codeMap = assigned.codeMap;
        ex.config.classOmrConfig = omrState.classCfg;
        ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
        host.setLoader(true, 'Menyimpan Paket Ulangan OMR...', 'Menyimpan mapping kode PQRST dan konfigurasi LJK ke database.');
        const res = await window.LmsApi.callApi('t_omrSaveExam', { exam: ex });
        host.setLoader(false);
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan paket.', 'error');
        omrState.activeExamId = res.exam.id;
        omrState.draftExam = JSON.parse(JSON.stringify(res.exam));
        await ensureLoaded(host, true);
        host.showToast(`Paket "${res.exam.title}" tersimpan dengan ${res.exam.questions.length} kode unik PQRST!`, 'success');
        host.render();
      });
    }

    const btnDelExam = document.getElementById('btnOmrDeleteExam');
    if (btnDelExam) {
      btnDelExam.addEventListener('click', async () => {
        if (!confirm(`Hapus paket ulangan "${ex.title}"?`)) return;
        await window.LmsApi.callApi('t_omrDeleteExam', { id: ex.id, deleteScans: false });
        omrState.activeExamId = '';
        omrState.draftExam = null;
        await ensureLoaded(host, true);
        host.showToast('Paket ulangan dihapus.', 'info');
        host.render();
      });
    }

    // Class flexible config events
    const syncClassCfgFromDom = () => {
      const c = { ...(omrState.classCfg || window.OmrEngine.defaultClassConfig()) };
      const fmtEl = document.getElementById('omrClassFormat');
      if (fmtEl) c.format = fmtEl.value;
      c.grades = Array.from(document.querySelectorAll('input[name="omrPresetGrade"]:checked')).map((x) => x.value);
      c.rombels = Array.from(document.querySelectorAll('input[name="omrPresetRombel"]:checked')).map((x) => x.value);
      omrState.classCfg = c;
    };
    ['omrClassFormat'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { syncClassCfgFromDom(); readDraftFieldsFromDom(ex); host.render(); });
    });
    document.querySelectorAll('input[name="omrPresetGrade"], input[name="omrPresetRombel"]').forEach((el) => {
      el.addEventListener('change', () => { syncClassCfgFromDom(); readDraftFieldsFromDom(ex); host.render(); });
    });
    const btnAddCB = document.getElementById('btnOmrAddCustomBranch');
    if (btnAddCB) {
      btnAddCB.addEventListener('click', () => {
        syncClassCfgFromDom();
        readDraftFieldsFromDom(ex);
        const v = norm(document.getElementById('omrCustomBranchInput')?.value).toUpperCase().replace(/\s+/g, '');
        if (!v) return;
        omrState.classCfg.customBranches = Array.from(new Set([...(omrState.classCfg.customBranches || []), v]));
        ex.config.classOmrConfig = omrState.classCfg;
        ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
        host.render();
      });
    }
    document.querySelectorAll('[data-omr-del-branch]').forEach((b) => {
      b.addEventListener('click', () => {
        syncClassCfgFromDom();
        readDraftFieldsFromDom(ex);
        const target = b.getAttribute('data-omr-del-branch');
        omrState.classCfg.customBranches = (omrState.classCfg.customBranches || []).filter((x) => x !== target);
        ex.config.classOmrConfig = omrState.classCfg;
        ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
        host.render();
      });
    });
    const btnAddCC = document.getElementById('btnOmrAddCustomClass');
    if (btnAddCC) {
      btnAddCC.addEventListener('click', () => {
        syncClassCfgFromDom();
        readDraftFieldsFromDom(ex);
        const v = norm(document.getElementById('omrCustomClassInput')?.value);
        if (!v) return;
        omrState.classCfg.customClasses = Array.from(new Set([...(omrState.classCfg.customClasses || []), v]));
        if (!ex.classes.includes(v)) ex.classes.push(v);
        ex.config.classOmrConfig = omrState.classCfg;
        ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
        host.render();
      });
    }
    document.querySelectorAll('[data-omr-del-custom]').forEach((b) => {
      b.addEventListener('click', () => {
        syncClassCfgFromDom();
        readDraftFieldsFromDom(ex);
        const target = b.getAttribute('data-omr-del-custom');
        omrState.classCfg.customClasses = (omrState.classCfg.customClasses || []).filter((x) => x !== target);
        ex.config.classOmrConfig = omrState.classCfg;
        ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
        host.render();
      });
    });
    const btnSaveCC = document.getElementById('btnOmrSaveClassCfg');
    if (btnSaveCC) {
      btnSaveCC.addEventListener('click', async () => {
        syncClassCfgFromDom();
        const res = await window.LmsApi.callApi('t_omrSaveClasses', { omrClasses: omrState.classCfg });
        if (res && res.ok) host.showToast('Preset & daftar kelas kustom tersimpan!', 'success');
      });
    }
    const btnSelAllCls = document.getElementById('btnOmrSelectAllCls');
    if (btnSelAllCls) {
      btnSelAllCls.addEventListener('click', () => {
        readDraftFieldsFromDom(ex);
        const all = window.OmrEngine.listEffectiveClasses(omrState.classCfg);
        ex.classes = (ex.classes || []).length === all.length ? [] : all.slice();
        host.render();
      });
    }

    // Question bank actions
    const btnTpl = document.getElementById('btnOmrDlTemplate');
    if (btnTpl) {
      btnTpl.addEventListener('click', () => {
        downloadFile('Template_Bank_Soal_OMR_MAN1Muba.csv', '\uFEFF' + window.OmrEngine.buildSampleCsvTemplate(), 'text/csv;charset=utf-8');
      });
    }
    const btnExTpl = document.getElementById('btnOmrDlExcelTpl');
    if (btnExTpl) {
      btnExTpl.addEventListener('click', () => {
        try { window.OmrEngine.downloadSampleExcelTemplate(); host.showToast('Template Excel 3-Tab (.xlsx) diunduh!', 'success'); }
        catch (err) { host.showToast(err.message, 'error'); }
      });
    }
    const upBank = document.getElementById('omrUploadBankFile');
    if (upBank) {
      upBank.addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        readDraftFieldsFromDom(ex);
        try {
          const imported = await window.OmrEngine.parseQuestionFile(f);
          ex.questions = (ex.questions || []).concat(imported);
          const assigned = window.OmrEngine.assignUniqueCodes(ex.questions, true);
          ex.questions = assigned.questions;
          ex.codeMap = assigned.codeMap;
          host.showToast(`Berhasil mengimpor ${imported.length} soal dari ${f.name}!`, 'success');
          host.render();
        } catch (err) {
          host.showToast(err.message || 'Gagal membaca file soal.', 'error');
        }
      });
    }
    document.getElementById('btnOmrOpenBank')?.addEventListener('click', () => {
      if (host.openBankSoal) host.openBankSoal();
    });
    const btnImpLms = document.getElementById('btnOmrImportFromLms');
    if (btnImpLms) {
      btnImpLms.addEventListener('click', async () => {
        readDraftFieldsFromDom(ex);
        omrState.lmsPickCourse = document.getElementById('omrLmsCoursePick')?.value || 'all';
        omrState.lmsPickChannel = document.getElementById('omrLmsChannelPick')?.value || 'all';
        omrState.lmsPickPg = Number(document.getElementById('omrLmsPickPg')?.value || 10);
        omrState.lmsPickPgk = Number(document.getElementById('omrLmsPickPgk')?.value || 5);
        host.setLoader(true, 'Mengambil Soal dari Database LMS...', 'Memilih soal PG & PGK acak beserta kunci jawabannya.');
        const res = await window.LmsApi.callApi('t_omrBankQuestions', { courseId: omrState.lmsPickCourse, channel: omrState.lmsPickChannel });
        host.setLoader(false);
        if (!res || !res.ok) return host.showToast('Gagal memuat bank soal LMS.', 'error');
        const pool = res.questions || [];
        const existingIds = new Set((ex.questions || []).map((q) => q.id));
        const pick = (type, n) => {
          const cand = pool.filter((q) => q.qType === type && !existingIds.has(q.id));
          for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
          return cand.slice(0, n).map((q) => ({ ...q, weight: type === 'pgk' ? 4 : 2 }));
        };
        const added = pick('pg', omrState.lmsPickPg).concat(pick('pgk', omrState.lmsPickPgk));
        if (!added.length) return host.showToast('Tidak ada soal baru yang tersedia pada pilihan ini.', 'warning');
        ex.questions = (ex.questions || []).concat(added);
        const assigned = window.OmrEngine.assignUniqueCodes(ex.questions, true);
        ex.questions = assigned.questions;
        ex.codeMap = assigned.codeMap;
        host.showToast(`${added.length} soal LMS ditambahkan & diberi kode unik PQRST!`, 'success');
        host.render();
      });
    }
    const btnAddMQ = document.getElementById('btnOmrAddManualQ');
    if (btnAddMQ) btnAddMQ.addEventListener('click', () => { readDraftFieldsFromDom(ex); openManualQuestionModal(host, ex, -1); });
    document.querySelectorAll('[data-omr-edit-q]').forEach((b) => {
      b.addEventListener('click', () => { readDraftFieldsFromDom(ex); openManualQuestionModal(host, ex, Number(b.getAttribute('data-omr-edit-q'))); });
    });
    document.querySelectorAll('[data-omr-del-q]').forEach((b) => {
      b.addEventListener('click', () => {
        readDraftFieldsFromDom(ex);
        ex.questions.splice(Number(b.getAttribute('data-omr-del-q')), 1);
        const assigned = window.OmrEngine.assignUniqueCodes(ex.questions, true);
        ex.questions = assigned.questions;
        ex.codeMap = assigned.codeMap;
        host.render();
      });
    });
    const btnClrQ = document.getElementById('btnOmrClearAllQs');
    if (btnClrQ) {
      btnClrQ.addEventListener('click', () => {
        if (!confirm('Kosongkan seluruh soal di paket ini?')) return;
        ex.questions = []; ex.codeMap = {};
        host.render();
      });
    }

    // ---- SUB-TAB 2: PRINT LJK, GENERATOR PDF (jsPDF) & SOAL ACAK ----
    const chkUniQr = document.getElementById('omrPrintUniversalQr');
    if (chkUniQr) {
      chkUniQr.addEventListener('change', (e) => {
        omrState.printUniversalQr = Boolean(e.target.checked);
        host.render();
      });
    }
    const selPK = document.getElementById('omrPrintKelas');
    if (selPK) selPK.addEventListener('change', (e) => { omrState.printKelas = e.target.value; host.render(); });
    const inpPC = document.getElementById('omrPrintCopies');
    if (inpPC) inpPC.addEventListener('change', (e) => { omrState.printCopies = Number(e.target.value || 2); });
    const inpPS = document.getElementById('omrPrintPerSheet');
    if (inpPS) inpPS.addEventListener('change', (e) => { omrState.printPerSheet = Number(e.target.value || 6); });
    const chk2C = document.getElementById('omrPrintTwoCol');
    if (chk2C) chk2C.addEventListener('change', (e) => { omrState.printTwoCol = e.target.checked; });
    const chkGd = document.getElementById('omrPrintGuide');
    if (chkGd) chkGd.addEventListener('change', (e) => { omrState.printIncludeGuide = e.target.checked; });

    const btnPdfSplit = document.getElementById('btnOmrJsPdfSplit2');
    if (btnPdfSplit) {
      btnPdfSplit.addEventListener('click', () => {
        try {
          const out = window.OmrGenerator.downloadLjkPdf(ex, {
            paperMode: 'a4_split2',
            kelas: omrState.printKelas,
            copies: omrState.printCopies,
            classCfg: omrState.classCfg,
            universalQr: omrState.printUniversalQr,
            universalHeader: omrState.printUniversalQr
          });
          host.showToast(`File PDF (${out.fileName}) berhasil dibuat via jsPDF (2 LJK Landscape offset 148.5mm)!`, 'success');
        } catch (err) {
          host.showToast(err.message, 'error');
        }
      });
    }
    const btnPdfFull = document.getElementById('btnOmrJsPdfFull');
    if (btnPdfFull) {
      btnPdfFull.addEventListener('click', () => {
        try {
          const out = window.OmrGenerator.downloadLjkPdf(ex, {
            paperMode: 'a4_full',
            kelas: omrState.printKelas,
            copies: omrState.printCopies,
            classCfg: omrState.classCfg,
            universalQr: omrState.printUniversalQr,
            universalHeader: omrState.printUniversalQr
          });
          host.showToast(`File PDF (${out.fileName}) berhasil dibuat via jsPDF!`, 'success');
        } catch (err) {
          host.showToast(err.message, 'error');
        }
      });
    }
    const btnJpgSplit = document.getElementById('btnOmrJpgSplit2');
    if (btnJpgSplit) {
      btnJpgSplit.addEventListener('click', async () => {
        try {
          const out = await window.OmrGenerator.downloadLjkJpg(ex, {
            paperMode: 'a4_split2',
            kelas: omrState.printKelas,
            classCfg: omrState.classCfg,
            universalQr: omrState.printUniversalQr,
            universalHeader: omrState.printUniversalQr
          });
          host.showToast(`Gambar JPG (${out.fileName}) berhasil diunduh!`, 'success');
        } catch (err) {
          host.showToast(err.message || 'Gagal membuat JPG LJK.', 'error');
        }
      });
    }
    const btnJpgFull = document.getElementById('btnOmrJpgFull');
    if (btnJpgFull) {
      btnJpgFull.addEventListener('click', async () => {
        try {
          const out = await window.OmrGenerator.downloadLjkJpg(ex, {
            paperMode: 'a4_full',
            kelas: omrState.printKelas,
            classCfg: omrState.classCfg,
            universalQr: omrState.printUniversalQr,
            universalHeader: omrState.printUniversalQr
          });
          host.showToast(`Gambar JPG (${out.fileName}) berhasil diunduh!`, 'success');
        } catch (err) {
          host.showToast(err.message || 'Gagal membuat JPG LJK.', 'error');
        }
      });
    }

    const btnPrSplit = document.getElementById('btnOmrPrintSplit2');
    if (btnPrSplit) {
      btnPrSplit.addEventListener('click', () => {
        try { window.OmrEngine.openPrintLjkWindow(ex, { paperMode: 'a4_split2', kelas: omrState.printKelas, copies: omrState.printCopies, classCfg: omrState.classCfg, universalQr: omrState.printUniversalQr, universalHeader: omrState.printUniversalQr }); }
        catch (err) { host.showToast(err.message, 'error'); }
      });
    }
    const btnPrFull = document.getElementById('btnOmrPrintFull');
    if (btnPrFull) {
      btnPrFull.addEventListener('click', () => {
        try { window.OmrEngine.openPrintLjkWindow(ex, { paperMode: 'a4_full', kelas: omrState.printKelas, copies: omrState.printCopies, classCfg: omrState.classCfg, universalQr: omrState.printUniversalQr, universalHeader: omrState.printUniversalQr }); }
        catch (err) { host.showToast(err.message, 'error'); }
      });
    }
    const selPaper = document.getElementById('omrPrintPaperSize');
    if (selPaper) {
      selPaper.addEventListener('change', (e) => {
        omrState.printPaperSize = e.target.value || 'A4';
      });
    }
    const btnPrQs = document.getElementById('btnOmrPrintQuestions');
    if (btnPrQs) {
      btnPrQs.addEventListener('click', () => {
        try { window.OmrEngine.openPrintQuestionsWindow(ex, { perSheet: omrState.printPerSheet, twoColumn: omrState.printTwoCol, includeGuide: omrState.printIncludeGuide, paperSize: omrState.printPaperSize }); }
        catch (err) { host.showToast(err.message, 'error'); }
      });
    }
    const btnRegen = document.getElementById('btnOmrRegenCodes');
    if (btnRegen) {
      btnRegen.addEventListener('click', async () => {
        if (!confirm('Acak ulang seluruh kode unik PQRST pada paket ini? Pastikan LJK/soal lama tidak tercampur.')) return;
        const assigned = window.OmrEngine.assignUniqueCodes(ex.questions, false);
        ex.questions = assigned.questions;
        ex.codeMap = assigned.codeMap;
        if (ex.id) await window.LmsApi.callApi('t_omrSaveExam', { exam: ex });
        host.showToast('Kode unik PQRST baru telah digenerate!', 'success');
        host.render();
      });
    }
    const btnExpKey = document.getElementById('btnOmrExportKeyCsv');
    if (btnExpKey) {
      btnExpKey.addEventListener('click', () => {
        const lines = [['Kode Unik', 'Tipe', 'Kunci', 'Bobot', 'Pertanyaan'].join(',')];
        (ex.questions || []).forEach((q) => {
          const k = q.qType === 'isian' ? (q.acceptAnswers || q.answer || []).join(' | ') : (q.answer || []).join(', ');
          lines.push([q.codeDisplay || q.code, q.qType, k, q.weight, q.text].map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(','));
        });
        downloadFile(`Kunci_Kode_OMR_${ex.id || 'draft'}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
      });
    }

    // ---- SUB-TAB 3 & 4: POST-SCAN RULES, AUTO-SAVE 5 DETIK & SCANNER OMR ----
    const btnApplyPs = document.getElementById('btnApplyPostScanRules');
    if (btnApplyPs) {
      btnApplyPs.addEventListener('click', async () => {
        const targetExam = (omrState.subTab === 'recap' && omrState.recapExamId !== 'all')
          ? (omrState.exams.find((x) => x.id === omrState.recapExamId) || ex)
          : ex;
        if (!targetExam) return;
        const valNum = (id, def) => { const el = document.getElementById(id); return el ? Number(el.value) : def; };
        const valStr = (id, def) => { const el = document.getElementById(id); return el ? el.value : def; };
        targetExam.config = {
          ...(targetExam.config || {}),
          totalObjTarget: Math.max(1, valNum('psTotalObj', 20)),
          minPg: Math.max(0, valNum('psMinPg', 0)),
          minPgk: Math.max(0, valNum('psMinPgk', 0)),
          minIsian: Math.max(0, valNum('psMinIsian', 0)),
          bonusPoints: valNum('psBonusPts', 0),
          kktp: valNum('psKktp', 75),
          quotaPenaltyMode: valStr('psQuotaMode', 'cap_slots'),
          weightMode: valStr('psWeightMode', 'from_bank'),
          pgkScoring: valStr('psPgkRule', 'partial_strict'),
          duplicateRule: valStr('psDupRule', 'one_wrong'),
          customPgWeight: Math.max(0.1, valNum('psPgW', 2.5)),
          customPgkWeight: Math.max(0.1, valNum('psPgkW', 5)),
          customIsianWeight: Math.max(0.1, valNum('psIsianW', 5))
        };
        if (omrState.draftExam && (!omrState.draftExam.id || omrState.draftExam.id === targetExam.id)) {
          omrState.draftExam.config = { ...targetExam.config };
        }
        host.setLoader(true, 'Menghitung Ulang Seluruh Hasil Scan...', 'Menerapkan ketentuan nilai & batas minimal soal PG/PGK/Isian yang baru.');
        if (targetExam.id) {
          await window.LmsApi.callApi('t_omrSaveExam', { exam: targetExam });
        }
        // 1. Hitung ulang panel scan aktif di Sub-Tab 3
        omrState.scanPanels.forEach((sp) => {
          sp.scoring = window.OmrEngine.scoreOmrSubmission(targetExam, sp.decodedBlocks, sp.isianReview);
        });
        // 2. Hitung ulang seluruh hasil scan yang sudah tersimpan untuk paket ini
        let updatedCnt = 0;
        if (targetExam.id) {
          const totalSlots = Number((targetExam.config && targetExam.config.pgPgkSlots) || 20);
          const matchingScans = (omrState.scans || []).filter((s) => s.examId === targetExam.id);
          for (const s of matchingScans) {
            const rawBlocks = (Array.isArray(s.decodedBlocks) && s.decodedBlocks.length)
              ? s.decodedBlocks
              : (s.details || []).map((d) => ({
                  slotNo: d.slotNo,
                  status: d.status === 'kosong' ? 'blank' : 'filled',
                  code: d.code || '',
                  answers: Array.isArray(d.answers) ? d.answers.slice() : []
                }));
            const blocks = ensureSlotBlocks(rawBlocks, totalSlots);
            const newSc = window.OmrEngine.scoreOmrSubmission(targetExam, blocks, s.isianReview || []);
            await window.LmsApi.callApi('t_omrSaveScan', {
              scan: {
                ...s,
                pgScore: newSc.pgScore,
                pgkScore: newSc.pgkScore,
                isianScore: newSc.isianScore,
                totalScore: newSc.totalScore,
                duplicates: newSc.duplicates,
                details: newSc.details,
                decodedBlocks: blocks,
                isianReview: newSc.isianReview
              }
            });
            updatedCnt++;
          }
          await ensureLoaded(host, true);
        }
        host.setLoader(false);
        host.showToast(`Ketentuan penilaian diterapkan! ${updatedCnt} rekaman rekap & ${omrState.scanPanels.length} LJK aktif dihitung ulang.`, 'success');
        host.render();
      });
    }

    const chkAutoSave = document.getElementById('omrAutoSaveToggle');
    if (chkAutoSave) {
      chkAutoSave.addEventListener('change', (e) => {
        omrState.autoSaveEnabled = Boolean(e.target.checked);
        try { localStorage.setItem('lms_omr_autosave_enabled', omrState.autoSaveEnabled ? '1' : '0'); } catch (err) {}
        if (!omrState.autoSaveEnabled) {
          clearAutoSaveTimers();
          omrState.scanPanels.forEach((sp) => { if (sp.autoSaveStatus === 'countdown') sp.autoSaveStatus = 'paused'; });
        }
        host.render();
      });
    }
    const inpAutoSec = document.getElementById('omrAutoSaveSec');
    if (inpAutoSec) {
      inpAutoSec.addEventListener('change', (e) => {
        omrState.autoSaveSeconds = Math.max(2, Math.min(60, Number(e.target.value || 5)));
        try { localStorage.setItem('lms_omr_autosave_sec', String(omrState.autoSaveSeconds)); } catch (err) {}
        e.target.value = String(omrState.autoSaveSeconds);
      });
    }

    const selSm = document.getElementById('omrScanSheetMode');
    if (selSm) selSm.addEventListener('change', (e) => { omrState.scanSheetMode = e.target.value; });
    const selSk = document.getElementById('omrScanKelas');
    if (selSk) selSk.addEventListener('change', (e) => { omrState.scanKelas = e.target.value; });

    const runScanOnCanvas = async (canvas, forceSheetMode) => {
      clearAutoSaveTimers();
      if (!ex.id && (ex.questions || []).length) {
        const savedEx = await window.LmsApi.callApi('t_omrSaveExam', { exam: ex });
        if (savedEx && savedEx.ok) {
          ex.id = savedEx.exam.id;
          omrState.activeExamId = ex.id;
          await ensureLoaded(host, true);
        }
      }
      ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
      const results = window.OmrScanner.scanCanvas(canvas, ex, {
        sheetMode: forceSheetMode || omrState.scanSheetMode,
        classCfg: omrState.classCfg,
        allExams: omrState.exams
      });
      const isianQs = (ex.questions || []).filter((q) => q.qType === 'isian');
      const totalSlots = Number((ex.config && ex.config.pgPgkSlots) || 20);

      const panels = results.map((r) => {
        const kls = r.detectedKelas || (r.qr && r.qr.kelas) || omrState.scanKelas || ((ex.classes && ex.classes[0]) || '');
        const matched = autoMatchStudent(host, kls, r.rollNo);
        return {
          ...r,
          decodedBlocks: ensureSlotBlocks(r.decodedBlocks, totalSlots),
          kelas: kls,
          siswaId: matched ? matched.id : '',
          studentName: matched ? matched.nama : (r.rollNo && /^\d+$/.test(norm(r.rollNo)) ? `Siswa Absen #${r.rollNo}` : ''),
          isianReview: isianQs.map((iq) => ({ code: iq.code, questionId: iq.id, ratio: 0, points: 0, maxPoints: iq.weight || 5 })),
          autoSaveStatus: 'idle',
          autoSaveRemaining: omrState.autoSaveSeconds,
          savedScanId: ''
        };
      });

      // Evaluasi kelengkapan identitas, deteksi LJK ganda (dengan database maupun sesama panel A4), dan jadwalkan Auto-Save 5 detik
      const dupAlerts = [];
      const seenSheetKeys = {};
      panels.forEach((sp, idx) => {
        const rClean = norm(sp.rollNo);
        const kClean = norm(sp.kelas).toUpperCase();
        const isComplete = Boolean(kClean && rClean && /^\d+$/.test(rClean));
        if (!isComplete) {
          sp.autoSaveStatus = 'incomplete_identity';
          return;
        }
        const sheetKey = `${kClean}|${rClean.padStart(2, '0')}`;
        if (seenSheetKeys[sheetKey] !== undefined) {
          const firstIdx = seenSheetKeys[sheetKey];
          sp.autoSaveStatus = 'duplicate_blocked';
          panels[firstIdx].autoSaveStatus = 'duplicate_blocked';
          dupAlerts.push({ pIdx: idx, panel: sp, existing: null, sameSheetDup: true });
          return;
        }
        seenSheetKeys[sheetKey] = idx;

        const existingDup = findDuplicateSavedScan(ex.id, sp.kelas, sp.rollNo, sp.siswaId, null);
        if (existingDup) {
          sp.autoSaveStatus = 'duplicate_blocked';
          sp.duplicateOf = existingDup;
          dupAlerts.push({ pIdx: idx, panel: sp, existing: existingDup, sameSheetDup: false });
          return;
        }

        if (omrState.autoSaveEnabled) {
          sp.autoSaveStatus = 'countdown';
          sp.autoSaveRemaining = omrState.autoSaveSeconds;
        }
      });

      omrState.scanPanels = panels;
      host.render();

      if (dupAlerts.length) {
        openDuplicateScanPopup(host, ex, dupAlerts);
      } else {
        host.showToast(`Pemindaian selesai (${results.length} LJK diproses)!`, 'success');
        startAutoSaveCountdown(host, ex);
      }
    };

    const ensureLiveRealtimeLoop = () => {
      if (!omrState.cameraActive || !omrState.cameraStream) return;
      if (omrState.liveScannerCtrl) omrState.liveScannerCtrl.stop();
      omrState.liveScannerCtrl = window.OmrScanner.createRealtimeVideoScanner({
        intervalMs: 170,
        requiredStableFrames: 3,
        cooldownMs: 3800,
        getVideoEl: () => document.getElementById('omrVideoEl'),
        getProcCanvas: () => document.getElementById('omrHiddenProcCanvas'),
        getOverlayCanvas: () => document.getElementById('omrLiveOverlayCanvas'),
        autoCaptureEnabled: () => Boolean(omrState.liveAutoCapture),
        onStatus: (st) => {
          const hud = document.getElementById('omrLiveHudStatus');
          if (!hud) return;
          if (st.inCooldown) {
            hud.textContent = '✅ LJK Berhasil Dipindai — Ganti ke lembar LJK berikutnya...';
          } else if (st.autoDetected) {
            hud.textContent = `🎯 4 Fiducial Terkunci (${st.engine}) — Menstabilkan ${st.stableCount}/${st.requiredStable}...`;
          } else {
            hud.textContent = `Mencari 4 Kotak Sudut LJK (${st.foundCount}/4 terdeteksi • ${st.engine})...`;
          }
        },
        onStableCapture: (snapCanvas) => {
          runScanOnCanvas(snapCanvas);
        }
      });
      omrState.liveScannerCtrl.start();
    };

    const chkLiveAuto = document.getElementById('omrLiveAutoCapToggle');
    if (chkLiveAuto) {
      chkLiveAuto.addEventListener('change', (e) => {
        omrState.liveAutoCapture = Boolean(e.target.checked);
      });
    }

    const btnCam = document.getElementById('btnOmrToggleCam');
    if (btnCam) {
      btnCam.addEventListener('click', async () => {
        if (omrState.cameraActive) {
          stopCamera();
          host.render();
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          });
          omrState.cameraStream = stream;
          omrState.cameraActive = true;
          host.render();
          const vid = document.getElementById('omrVideoEl');
          if (vid) vid.srcObject = stream;
          ensureLiveRealtimeLoop();
        } catch (err) {
          host.showToast('Kamera tidak dapat diakses (' + (err.message || 'izin ditolak') + '). Gunakan tombol Upload Foto atau Uji Simulasi.', 'warning');
        }
      });
    }
    if (omrState.cameraActive && omrState.cameraStream) {
      const vid = document.getElementById('omrVideoEl');
      if (vid && vid.srcObject !== omrState.cameraStream) vid.srcObject = omrState.cameraStream;
      if (!omrState.liveScannerCtrl) ensureLiveRealtimeLoop();
    }

    const btnCap = document.getElementById('btnOmrCaptureNow');
    if (btnCap) {
      btnCap.addEventListener('click', () => {
        const vid = document.getElementById('omrVideoEl');
        if (!vid || !vid.videoWidth) return host.showToast('Kamera belum siap.', 'warning');
        const c = document.createElement('canvas');
        c.width = vid.videoWidth; c.height = vid.videoHeight;
        c.getContext('2d').drawImage(vid, 0, 0);
        runScanOnCanvas(c);
      });
    }

    const upPhoto = document.getElementById('omrUploadPhoto');
    if (upPhoto) {
      upPhoto.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const img = new Image();
        const url = URL.createObjectURL(f);
        img.onload = () => {
          URL.revokeObjectURL(url);
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext('2d').drawImage(img, 0, 0);
          runScanOnCanvas(c);
        };
        img.onerror = () => { URL.revokeObjectURL(url); host.showToast('Gagal memuat foto.', 'error'); };
        img.src = url;
      });
    }

    const btnSim = document.getElementById('btnOmrSimScan');
    if (btnSim) {
      btnSim.addEventListener('click', async () => {
        if (!(ex.questions || []).length) return host.showToast('Tambahkan soal terlebih dahulu di Sub-Tab 1.', 'warning');
        const assigned = window.OmrEngine.assignUniqueCodes(ex.questions, true);
        ex.questions = assigned.questions;
        ex.codeMap = assigned.codeMap;
        ex.layout = window.OmrEngine.computeLjkLayout(ex.config, omrState.classCfg);
        host.setLoader(true, 'Menjalankan Simulasi Scan LJK Nyata...', 'Merender LJK terisi miring + fiducial + QR + OMR Kelas/Cabang lalu memindainya lewat pipeline Homografi.');
        try {
          const simCanvas = await window.OmrScanner.generateSimulatedFilledLjkCanvas(ex, {
            kelas: omrState.scanKelas || (ex.classes && ex.classes[0]) || 'X.A',
            rollNo: '05',
            classCfg: omrState.classCfg
          });
          host.setLoader(false);
          await runScanOnCanvas(simCanvas, 'single');
        } catch (err) {
          host.setLoader(false);
          host.showToast(err.message || 'Gagal simulasi.', 'error');
        }
      });
    }

    const pauseAutoSaveOnEdit = (sp) => {
      if (sp && sp.autoSaveStatus === 'countdown') {
        sp.autoSaveStatus = 'paused';
        if (!omrState.scanPanels.some((p) => p.autoSaveStatus === 'countdown')) {
          clearAutoSaveTimers();
        }
      }
    };

    document.querySelectorAll('[data-sp-cancel-autosave]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = omrState.scanPanels[Number(btn.getAttribute('data-sp-cancel-autosave'))];
        pauseAutoSaveOnEdit(sp);
        host.render();
      });
    });

    document.querySelectorAll('[data-sp-open-dup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pIdx = Number(btn.getAttribute('data-sp-open-dup'));
        const sp = omrState.scanPanels[pIdx];
        if (!sp) return;
        const dup = sp.duplicateOf || findDuplicateSavedScan(ex.id, sp.kelas, sp.rollNo, sp.siswaId, null);
        openDuplicateScanPopup(host, ex, [{ pIdx, panel: sp, existing: dup, sameSheetDup: !dup }]);
      });
    });

    document.querySelectorAll('[data-toggle-slot-view]').forEach((btn) => {
      if (btn.closest('#formOmrOverrideScan')) return;
      btn.addEventListener('click', () => {
        omrState.slotViewAll = btn.getAttribute('data-toggle-slot-view') === 'all';
        host.render();
      });
    });

    // Update student fields, Class Roster picker, Interactive 5x5 Bubble Matrix & Isian Singkat verification
    const recheckDuplicateAfterIdentityEdit = (sp, pIdx) => {
      const dup = findDuplicateSavedScan(ex.id, sp.kelas, sp.rollNo, sp.siswaId, sp.savedScanId || null);
      if (dup) {
        sp.autoSaveStatus = 'duplicate_blocked';
        sp.duplicateOf = dup;
        openDuplicateScanPopup(host, ex, [{ pIdx, panel: sp, existing: dup, sameSheetDup: false }]);
      } else if (sp.autoSaveStatus === 'duplicate_blocked' || sp.autoSaveStatus === 'incomplete_identity') {
        sp.duplicateOf = null;
        const isComp = Boolean(sp.kelas && sp.rollNo && /^\d+$/.test(norm(sp.rollNo)));
        if (isComp && omrState.autoSaveEnabled && !sp.savedScanId) {
          sp.autoSaveStatus = 'countdown';
          sp.autoSaveRemaining = omrState.autoSaveSeconds;
          startAutoSaveCountdown(host, ex);
        } else {
          sp.autoSaveStatus = isComp ? 'paused' : 'incomplete_identity';
        }
      }
    };

    document.querySelectorAll('[data-sp-field]').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = Number(el.getAttribute('data-sp-idx'));
        const field = el.getAttribute('data-sp-field');
        const sp = omrState.scanPanels[idx];
        if (!sp) return;
        pauseAutoSaveOnEdit(sp);
        sp[field] = el.value;
        if (field === 'kelas' || field === 'rollNo') {
          const matched = autoMatchStudent(host, sp.kelas, sp.rollNo);
          if (matched) {
            sp.siswaId = matched.id;
            sp.studentName = matched.nama;
          }
          recheckDuplicateAfterIdentityEdit(sp, idx);
          host.render();
        }
      });
    });

    document.querySelectorAll('[data-sp-roster]').forEach((sel) => {
      sel.addEventListener('change', () => {
        if (!sel.value) return;
        const idx = Number(sel.getAttribute('data-sp-roster'));
        const sp = omrState.scanPanels[idx];
        if (!sp) return;
        pauseAutoSaveOnEdit(sp);
        const [rNo, stuId, stuNama] = sel.value.split('|');
        sp.rollNo = rNo;
        sp.siswaId = stuId;
        sp.studentName = stuNama;
        sp.forceNewStudent = false;
        recheckDuplicateAfterIdentityEdit(sp, idx);
        host.render();
      });
    });

    document.querySelectorAll('[data-sp-force-new]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-sp-force-new'));
        const sp = omrState.scanPanels[idx];
        if (!sp) return;
        pauseAutoSaveOnEdit(sp);
        const rList = getClassRoster(host, sp.kelas);
        const curNum = Number(norm(sp.rollNo));
        // Cari nomor absen ekstra (> jumlah roster) yang belum dipakai di rekap ujian ini
        let candidate = Math.max(rList.length + 1, curNum > rList.length ? curNum : rList.length + 1);
        while (candidate < 99 && findDuplicateSavedScan(ex.id, sp.kelas, String(candidate).padStart(2, '0'), '', sp.savedScanId || null)) {
          candidate++;
        }
        sp.rollNo = String(candidate).padStart(2, '0');
        sp.siswaId = '';
        sp.forceNewStudent = true;
        if (!sp.studentName || sp.studentName.startsWith('Siswa Absen #')) {
          sp.studentName = `Siswa Baru #${sp.rollNo}`;
        }
        recheckDuplicateAfterIdentityEdit(sp, idx);
        host.showToast(`Mode Siswa Baru aktif: Absen #${sp.rollNo} (di luar roster). Silakan ketik nama siswa lalu simpan.`, 'info');
        host.render();
      });
    });

    document.querySelectorAll('[data-sp-slot-code]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const [pIdxStr, slotNoStr] = sel.getAttribute('data-sp-slot-code').split(':');
        const sp = omrState.scanPanels[Number(pIdxStr)];
        if (!sp) return;
        pauseAutoSaveOnEdit(sp);
        const totalSlots = Number((ex.config && ex.config.pgPgkSlots) || 20);
        sp.decodedBlocks = ensureSlotBlocks(sp.decodedBlocks, totalSlots);
        const blk = sp.decodedBlocks.find((b) => Number(b.slotNo) === Number(slotNoStr));
        if (!blk) return;
        applyQuickCodeOnBlock(blk, sel.value);
        sp.scoring = window.OmrEngine.scoreOmrSubmission(ex, sp.decodedBlocks, sp.isianReview);
        host.render();
      });
    });

    document.querySelectorAll('[data-sp-bubble]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [pIdxStr, slotNoStr, rLbl, cLbl] = btn.getAttribute('data-sp-bubble').split(':');
        const sp = omrState.scanPanels[Number(pIdxStr)];
        if (!sp) return;
        pauseAutoSaveOnEdit(sp);
        const totalSlots = Number((ex.config && ex.config.pgPgkSlots) || 20);
        sp.decodedBlocks = ensureSlotBlocks(sp.decodedBlocks, totalSlots);
        const blk = sp.decodedBlocks.find((b) => Number(b.slotNo) === Number(slotNoStr));
        if (!blk) return;
        applyBubbleToggleOnBlock(blk, rLbl, cLbl);
        sp.scoring = window.OmrEngine.scoreOmrSubmission(ex, sp.decodedBlocks, sp.isianReview);
        host.render();
      });
    });

    document.querySelectorAll('[data-omr-isian-grade]').forEach((b) => {
      b.addEventListener('click', () => {
        const [pIdx, iIdx, ratioStr] = b.getAttribute('data-omr-isian-grade').split(':');
        const sp = omrState.scanPanels[Number(pIdx)];
        if (!sp || !sp.isianReview) return;
        pauseAutoSaveOnEdit(sp);
        const item = sp.isianReview[Number(iIdx)];
        const ratio = Number(ratioStr);
        item.ratio = ratio;
        item.points = Math.round(Number(item.maxPoints || 5) * ratio * 100) / 100;
        sp.scoring = window.OmrEngine.scoreOmrSubmission(ex, sp.decodedBlocks, sp.isianReview);
        host.render();
      });
    });

    document.querySelectorAll('[data-omr-save-panel]').forEach((b) => {
      b.addEventListener('click', async () => {
        const idx = Number(b.getAttribute('data-omr-save-panel'));
        clearAutoSaveTimers();
        await saveScanPanelToDb(host, ex, idx, { isAuto: false });
      });
    });

    // ---- SUB-TAB 4: LAPORAN LENGKAP UJIAN, RECAP & OVERRIDE ----
    const selQuickLc = document.getElementById('omrQuickLifecycleSelect');
    if (selQuickLc) {
      selQuickLc.addEventListener('change', async (e) => {
        const targetExam = omrState.recapExamId !== 'all'
          ? omrState.exams.find((x) => x.id === omrState.recapExamId)
          : ex;
        if (!targetExam || !targetExam.id) return;
        targetExam.examStatus = e.target.value;
        targetExam.config = { ...(targetExam.config || {}), examStatus: e.target.value };
        await window.LmsApi.callApi('t_omrSaveExam', { exam: targetExam });
        await ensureLoaded(host, true);
        host.showToast('Status pelaksanaan ujian diperbarui!', 'success');
        host.render();
      });
    }
    document.querySelectorAll('[data-omr-quick-cls]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.getAttribute('data-omr-quick-cls');
        omrState.recapKelas = norm(omrState.recapKelas).toUpperCase() === norm(k).toUpperCase() ? 'all' : k;
        host.render();
      });
    });
    const rfEx = document.getElementById('omrRecapExamFilter');
    if (rfEx) rfEx.addEventListener('change', (e) => { omrState.recapExamId = e.target.value; host.render(); });
    const rfKl = document.getElementById('omrRecapKelasFilter');
    if (rfKl) rfKl.addEventListener('change', (e) => { omrState.recapKelas = e.target.value; host.render(); });
    document.querySelectorAll('[data-omr-override-scan]').forEach((b) => {
      b.addEventListener('click', () => {
        const found = omrState.scans.find((s) => s.id === b.getAttribute('data-omr-override-scan'));
        if (found) openScanOverrideModal(host, found);
      });
    });
    document.querySelectorAll('[data-omr-del-scan]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Hapus data hasil scan siswa ini?')) return;
        await window.LmsApi.callApi('t_omrDeleteScan', { id: b.getAttribute('data-omr-del-scan') });
        await ensureLoaded(host, true);
        host.showToast('Data scan dihapus.', 'info');
        host.render();
      });
    });
    const btnExpRecap = document.getElementById('btnOmrExportRecapCsv');
    if (btnExpRecap) {
      btnExpRecap.addEventListener('click', () => {
        const filtered = omrState.scans.filter((s) => (omrState.recapExamId === 'all' || s.examId === omrState.recapExamId) && (omrState.recapKelas === 'all' || norm(s.kelas).toUpperCase() === norm(omrState.recapKelas).toUpperCase()));
        const lines = [['Absen', 'Nama Siswa', 'Kelas', 'Ulangan', 'Nilai PG', 'Nilai PGK', 'Nilai Isian', 'Jml Duplikat', 'Nilai Akhir', 'Catatan Guru', 'Waktu Scan'].join(',')];
        filtered.forEach((s) => {
          const exItem = omrState.exams.find((x) => x.id === s.examId);
          lines.push([s.rollNo, s.studentName, s.kelas, exItem ? exItem.title : s.examId, s.pgScore, s.pgkScore, s.isianScore, (s.duplicates || []).length, s.totalScore, s.overrideNote, s.scannedAt].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
        });
        downloadFile(`Rekap_Nilai_OMR_${omrState.recapKelas || 'Semua'}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
      });
    }
  }

  async function openPlanExamWithQuestions(host, questions, metaHint) {
    omrState.pendingBankQuestions = Array.isArray(questions) ? questions.slice() : [];
    omrState.pendingBankMeta = metaHint || null;
    if (!omrState.loaded) await ensureLoaded(host, false);
    omrState.subTab = 'hub';
    if (host.render) host.render();
    openPlanExamModal(host, { prefilledQuestions: omrState.pendingBankQuestions, metaHint });
  }

  window.OmrUi = {
    captureReport() {
      if (!omrState.loaded) throw new Error('Tunggu data ulangan selesai dimuat.');
      if (!['config','print'].includes(omrState.subTab)) return null;
      const exam = structuredClone(getActiveExam());
      readDraftFieldsFromDom(exam);
      const print = Object.fromEntries(Object.entries(omrState).filter(([k]) => k.startsWith('print')));
      return {exam, print};
    },
    async restoreReport({exam,print}) {
      await ensureLoaded({},false);
      if (!omrState.loaded) throw new Error('Data ulangan belum tersedia.');
      stopCamera();
      const draft = structuredClone(exam);
      draft.id = '';
      draft.examStatus = draft.config.examStatus = 'direncanakan';
      Object.assign(omrState, print, {activeExamId:'', draftExam:draft, subTab:'config',pendingBankQuestions:null});
    },
    renderTab,
    bindEvents,
    stopCamera,
    ensureLoaded,
    openPlanExamWithQuestions,
    getState() { return omrState; },
    reset() { stopCamera(); omrState.loaded = false; omrState.hubKelas = 'all'; omrState.pendingBankQuestions = null; omrState.pendingBankMeta = null; }
  };
})();
