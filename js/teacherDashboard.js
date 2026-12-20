/**
 * TEACHER MONITORING DASHBOARD v1.0 — MAN 1 MUSI BANYUASIN
 * - Memantau nilai kosong, perlu dinilai manual, perlu disetujui nilai/integritas,
 *   pengajuan remedial/pengayaan, serta siswa yang belum mengerjakan sama sekali.
 * - Inspeksi langsung hasil pengerjaan & karya yang diupload + Feedback Cepat Revisi.
 */
(function () {
  const tdState = {
    subTab: 'queue', // 'queue' | 'below_kkm' | 'empty' | 'inactive' | 'gallery'
    filterKelas: 'all',
    search: '',
    kkmSource: 'all' // 'all' | 'modul' | 'omr' | 'uas'
  };

  const QUICK_CHIPS = [
    { label: '📎 Lampiran Kosong', text: 'Lampiran bukti karya/tugas masih kosong. Silakan unggah foto/dokumen bukti pengerjaan Anda.' },
    { label: '🔍 Bukti Kurang Kuat', text: 'Bukti atau penjelasan masih kurang kuat. Lengkapi dengan dalil, langkah, atau dokumentasi yang lebih jelas.' },
    { label: '✏️ Perlu Diperbaiki', text: 'Beberapa bagian jawaban masih kurang tepat. Periksa kembali materi modul lalu perbaiki jawaban Anda.' },
    { label: '📉 Nilai Belum Mencukupi', text: 'Capaian skor masih di bawah batas ketuntasan. Silakan kerjakan ulang dengan lebih teliti.' }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }
  function info(key) { return window.LmsInfoTip ? window.LmsInfoTip.btn(key) : ''; }

  function reset() {
    tdState.subTab = 'queue';
    tdState.filterKelas = 'all';
    tdState.search = '';
    tdState.kkmSource = 'all';
  }

  function computeSummary(host) {
    const kkm = Number((host.raporConfig && host.raporConfig.kktp) || 75);
    const students = (host.students || []).filter((s) => s.jenis !== 'uji_coba');
    const clsFilter = tdState.filterKelas;
    const q = tdState.search.toLowerCase();
    const matchStu = (s) => {
      if (!s) return false;
      if (clsFilter !== 'all' && norm(s.kelas).toUpperCase() !== clsFilter.toUpperCase()) return false;
      if (q && !String(s.nama || '').toLowerCase().includes(q) && !String(s.id || '').toLowerCase().includes(q)) return false;
      return true;
    };
    const matchRecord = (name, sid, cls) => {
      if (clsFilter !== 'all' && norm(cls).toUpperCase() !== clsFilter.toUpperCase()) return false;
      if (q && !String(name || '').toLowerCase().includes(q) && !String(sid || '').toLowerCase().includes(q)) return false;
      return true;
    };
    const filteredStudents = students.filter(matchStu);
    const stuById = {};
    students.forEach((s) => { stuById[s.id] = s; });
    const modById = {};
    (host.modules || []).forEach((m) => { modById[m.id] = m; });
    const examById = {};
    (host.omrExams || []).forEach((e) => { examById[e.id] = e; });

    const progress = (host.progress || []).filter((p) => {
      const s = stuById[p.siswaId];
      return (!s || matchStu(s)) && matchRecord(p.studentName, p.siswaId, p.studentClass);
    });
    const omrScans = (host.omrScans || []).filter((sc) => matchRecord(sc.studentName, sc.siswaId, sc.kelas));
    const remedials = (host.remedials || []).filter((r) => matchRecord(r.studentName, r.siswaId, r.kelas));
    const peerPosts = (host.peerPosts || []).filter((p) => matchRecord(p.authorName, p.authorId, p.kelas));
    const peerTaskSubs = (host.peerTaskSubs || []).filter((ts) => matchRecord(ts.studentName, ts.siswaId, ts.kelas));
    const uasScores = host.uasScores || {};

    // 1. Perlu Dinilai Manual
    const ungradedModules = progress.filter((p) => (p.reflectionSubmittedAt || p.independentSubmittedAt || p.projectSubmittedAt || p.finalDoneAt) && (p.totalScore === null || p.totalScore === '' || p.totalScore === undefined));
    const ungradedPeerSubs = peerTaskSubs.filter((ts) => ts.score === null || ts.score === '' || ts.score === undefined);

    // 2. Perlu Disetujui Nilai / Integritas
    const pendingIntegrity = progress.filter((p) => p.integrity && p.integrity.pendingReview);
    const dupOmrScans = omrScans.filter((sc) => Array.isArray(sc.duplicates) && sc.duplicates.length > 0);

    // 3. Pengajuan Remedial & Pengayaan
    const activeRemedials = remedials.filter((r) => r.status === 'menunggu_guru' || r.status === 'dinilai_ai' || r.status === 'perlu_revisi');

    // 4 & 5. Matriks Nilai Kosong & Siswa Belum Mengerjakan Sama Sekali
    const progByStu = {};
    (host.progress || []).forEach((p) => { (progByStu[p.siswaId] = progByStu[p.siswaId] || []).push(p); });
    const scanByStu = {};
    (host.omrScans || []).forEach((sc) => { (scanByStu[sc.siswaId] = scanByStu[sc.siswaId] || []).push(sc); });
    const remByStu = {};
    (host.remedials || []).forEach((r) => { (remByStu[r.siswaId] = remByStu[r.siswaId] || []).push(r); });
    const postByStu = {};
    (host.peerPosts || []).forEach((p) => { (postByStu[p.authorId] = postByStu[p.authorId] || []).push(p); });
    const subByStu = {};
    (host.peerTaskSubs || []).forEach((ts) => { (subByStu[ts.siswaId] = subByStu[ts.siswaId] || []).push(ts); });

    const matrixRows = filteredStudents.map((s) => {
      const sp = progByStu[s.id] || [];
      const ssc = scanByStu[s.id] || [];
      const srem = remByStu[s.id] || [];
      const spost = postByStu[s.id] || [];
      const ssub = subByStu[s.id] || [];
      const modScores = sp.filter((p) => p.totalScore !== null && p.totalScore !== '' && p.totalScore !== undefined).map((p) => Number(p.totalScore));
      const avgMod = modScores.length ? Math.round(modScores.reduce((a, b) => a + b, 0) / modScores.length) : null;
      const omrScores = ssc.map((sc) => Number(sc.totalScore || 0));
      const avgOmr = omrScores.length ? Math.round(omrScores.reduce((a, b) => a + b, 0) / omrScores.length) : null;
      const uasVal = uasScores[s.id] !== undefined && uasScores[s.id] !== '' ? Number(uasScores[s.id]) : null;
      const peerCnt = spost.length + ssub.length;
      const anyWork = sp.length > 0 || ssc.length > 0 || srem.length > 0 || peerCnt > 0 || uasVal !== null;
      const missingCount = (avgMod === null ? 1 : 0) + (avgOmr === null ? 1 : 0) + (uasVal === null ? 1 : 0);
      return { student: s, avgMod, avgOmr, peerCnt, uasVal, remCount: srem.length, anyWork, missingCount };
    });

    const inactiveStudents = matrixRows.filter((r) => !r.anyWork);
    const partialEmptyStudents = matrixRows.filter((r) => r.anyWork && r.missingCount > 0);
    const pendingAccounts =
      students.filter((s) => s.accountStatus === 'menunggu' && matchStu(s)).length +
      (host.requests || []).filter((r) => r.status === 'baru' && matchRecord(r.nama, r.siswaId || '', r.kelas)).length;

    const belowKkmRows = [];
    filteredStudents.forEach((s) => {
      const sp = progByStu[s.id] || [];
      const ssc = scanByStu[s.id] || [];
      const srem = remByStu[s.id] || [];
      const uasVal = uasScores[s.id] !== undefined && uasScores[s.id] !== '' ? Number(uasScores[s.id]) : null;

      const belowMods = [];
      sp.forEach((p) => {
        const hasScore = p.totalScore !== null && p.totalScore !== '' && p.totalScore !== undefined;
        const hasAuth = p.integrity && p.integrity.flagged && p.integrity.authenticScore != null && !p.integrity.teacherApproved;
        if (!hasScore && !hasAuth) return;
        const modObj = modById[p.moduleId];
        const modKkm = Number((modObj && modObj.kkm) || kkm);
        const effScore = hasAuth ? Number(p.integrity.authenticScore) : Number(p.totalScore);
        if (effScore < modKkm) {
          belowMods.push({
            progressId: p.id,
            moduleId: p.moduleId,
            title: (modObj && modObj.title) || p.moduleId,
            score: effScore,
            kkm: modKkm,
            gap: modKkm - effScore,
            isRevision: Boolean(p.teacherNote && String(p.teacherNote).indexOf('[PERLU REVISI]') === 0)
          });
        }
      });

      const belowOmrs = [];
      ssc.forEach((sc) => {
        const rem = srem.find((r) => r.examId === sc.examId);
        const rawScore = Number(sc.totalScore || 0);
        const effScore = rem && rem.status === 'disetujui_guru'
          ? Math.max(rawScore, Number(rem.finalExamScore ?? rem.cappedScore ?? 0))
          : rawScore;
        if (effScore < kkm) {
          const exObj = examById[sc.examId];
          belowOmrs.push({
            examId: sc.examId,
            title: (exObj && exObj.title) || sc.examId,
            rawScore,
            score: effScore,
            gap: kkm - effScore,
            remStatus: rem ? rem.status : 'belum',
            remId: rem ? rem.id : ''
          });
        }
      });

      const belowUas = uasVal !== null && uasVal < kkm ? { score: uasVal, gap: kkm - uasVal } : null;
      if (belowMods.length || belowOmrs.length || belowUas) {
        const allScores = [
          ...belowMods.map((m) => m.score),
          ...belowOmrs.map((o) => o.score),
          ...(belowUas ? [belowUas.score] : [])
        ];
        const allGaps = [
          ...belowMods.map((m) => m.gap),
          ...belowOmrs.map((o) => o.gap),
          ...(belowUas ? [belowUas.gap] : [])
        ];
        belowKkmRows.push({
          student: s,
          belowMods,
          belowOmrs,
          belowUas,
          lowestScore: Math.min(...allScores),
          maxGap: Math.max(...allGaps),
          totalIssues: belowMods.length + belowOmrs.length + (belowUas ? 1 : 0)
        });
      }
    });
    belowKkmRows.sort((a, b) => a.lowestScore - b.lowestScore || b.maxGap - a.maxGap);

    return {
      kkm,
      allClasses: Array.from(new Set(students.map((s) => s.kelas).filter(Boolean))).sort(),
      ungradedModules,
      ungradedPeerSubs,
      pendingIntegrity,
      dupOmrScans,
      activeRemedials,
      remedials,
      peerPosts,
      progressWithUploads: progress.filter((p) => p.independentFileName || p.projectFileName || p.independentFileUrl || p.projectFileUrl),
      matrixRows,
      belowKkmRows,
      inactiveStudents,
      partialEmptyStudents,
      pendingAccounts
    };
  }

  function renderTab(host) {
    const sum = computeSummary(host);
    const needGradeTotal = sum.ungradedModules.length + sum.ungradedPeerSubs.length;
    const needApproveTotal = sum.pendingIntegrity.length + sum.dupOmrScans.length;

    return `
      <div class="space-y-5 text-xs">
        <!-- Header & Filter -->
        <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-extrabold text-slate-900">🏠 Dashboard Pemantauan &amp; Verifikasi Guru ${info('t_dashboard')}</h3>
            <p class="text-[11px] text-slate-500 mt-0.5">Pantau nilai kosong, tugas belum dinilai, pengajuan remedial/pengayaan, siswa belum aktif, serta periksa karya secara langsung.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="tdFilterKelas" class="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-bold">
              <option value="all">Semua Kelas (${sum.allClasses.length})</option>
              ${sum.allClasses.map((k) => `<option value="${esc(k)}" ${tdState.filterKelas === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
            <input type="text" id="tdSearchInput" value="${esc(tdState.search)}" placeholder="Cari nama / ID siswa..." class="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white min-w-[170px]" />
            <button type="button" id="tdBtnRefresh" class="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">🔄 Muat Ulang</button>
          </div>
        </div>

        <!-- 7 Kartu KPI Interaktif -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          <button type="button" data-td-sub="queue" class="text-left p-3.5 rounded-2xl border ${needGradeTotal ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-white'} shadow-sm hover:ring-2 hover:ring-amber-200 transition">
            <div class="text-[10.5px] font-bold text-amber-900">📝 Perlu Dinilai Manual</div>
            <div class="text-2xl font-extrabold text-amber-700 mt-1">${needGradeTotal}</div>
            <div class="text-[10px] text-slate-500">${sum.ungradedModules.length} modul • ${sum.ungradedPeerSubs.length} sebaya</div>
          </button>
          <button type="button" data-td-sub="queue" class="text-left p-3.5 rounded-2xl border ${needApproveTotal ? 'border-rose-300 bg-rose-50/50' : 'border-slate-200 bg-white'} shadow-sm hover:ring-2 hover:ring-rose-200 transition">
            <div class="text-[10.5px] font-bold text-rose-900">🛡️ Perlu Disetujui</div>
            <div class="text-2xl font-extrabold text-rose-700 mt-1">${needApproveTotal}</div>
            <div class="text-[10px] text-slate-500">${sum.pendingIntegrity.length} integritas • ${sum.dupOmrScans.length} OMR</div>
          </button>
          <button type="button" data-td-sub="below_kkm" class="text-left p-3.5 rounded-2xl border ${sum.belowKkmRows.length ? 'border-rose-300 bg-rose-50/60' : 'border-emerald-200 bg-emerald-50/30'} shadow-sm hover:ring-2 hover:ring-rose-300 transition">
            <div class="text-[10.5px] font-bold text-rose-900">📉 Di Bawah KKM (&lt;${sum.kkm}) ${info('t_below_kkm')}</div>
            <div class="text-2xl font-extrabold ${sum.belowKkmRows.length ? 'text-rose-700' : 'text-emerald-700'} mt-1">${sum.belowKkmRows.length}</div>
            <div class="text-[10px] text-slate-500">${sum.belowKkmRows.reduce((a, r) => a + r.belowMods.length, 0)} modul • ${sum.belowKkmRows.reduce((a, r) => a + r.belowOmrs.length, 0)} OMR</div>
          </button>
          <button type="button" data-td-sub="queue" class="text-left p-3.5 rounded-2xl border ${sum.activeRemedials.length ? 'border-indigo-300 bg-indigo-50/50' : 'border-slate-200 bg-white'} shadow-sm hover:ring-2 hover:ring-indigo-200 transition">
            <div class="text-[10.5px] font-bold text-indigo-900">🩹 Remedial &amp; Pengayaan</div>
            <div class="text-2xl font-extrabold text-indigo-700 mt-1">${sum.activeRemedials.length}</div>
            <div class="text-[10px] text-slate-500">Menunggu verifikasi/revisi</div>
          </button>
          <button type="button" data-td-sub="empty" class="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:ring-2 hover:ring-blue-200 transition">
            <div class="text-[10.5px] font-bold text-blue-900">📭 Nilai Kosong ${info('t_empty_scores')}</div>
            <div class="text-2xl font-extrabold text-blue-700 mt-1">${sum.partialEmptyStudents.length}</div>
            <div class="text-[10px] text-slate-500">Siswa ada nilai kosong</div>
          </button>
          <button type="button" data-td-sub="inactive" class="text-left p-3.5 rounded-2xl border ${sum.inactiveStudents.length ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-white'} shadow-sm hover:ring-2 hover:ring-rose-200 transition">
            <div class="text-[10.5px] font-bold text-rose-900">🚫 Belum Mengerjakan</div>
            <div class="text-2xl font-extrabold text-rose-700 mt-1">${sum.inactiveStudents.length}</div>
            <div class="text-[10px] text-slate-500">0% progres semua jalur</div>
          </button>
          <button type="button" id="tdBtnGoApproval" class="text-left p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:ring-2 hover:ring-emerald-200 transition">
            <div class="text-[10.5px] font-bold text-emerald-900">📋 Approval &amp; Tiket</div>
            <div class="text-2xl font-extrabold text-emerald-700 mt-1">${sum.pendingAccounts}</div>
            <div class="text-[10px] text-slate-500">Klik buka tab Approval</div>
          </button>
        </div>

        <!-- Sub-Tab Navigasi -->
        <div class="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <button type="button" data-td-sub="queue" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${tdState.subTab === 'queue' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">⚡ Antrean Tindakan &amp; Verifikasi</button>
          <button type="button" data-td-sub="below_kkm" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${tdState.subTab === 'below_kkm' ? 'bg-rose-700 text-white shadow-sm' : 'text-rose-800 hover:bg-rose-50'}">📉 Di Bawah KKM &lt; ${sum.kkm} (${sum.belowKkmRows.length})</button>
          <button type="button" data-td-sub="empty" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${tdState.subTab === 'empty' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">📭 Matriks Nilai Kosong (${sum.matrixRows.length})</button>
          <button type="button" data-td-sub="inactive" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${tdState.subTab === 'inactive' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">🚫 Belum Mengerjakan (${sum.inactiveStudents.length})</button>
          <button type="button" data-td-sub="gallery" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${tdState.subTab === 'gallery' ? 'bg-emerald-700 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'}">🖼️ Pantau Karya &amp; Upload</button>
        </div>

        ${
          tdState.subTab === 'queue'
            ? renderQueueSubTab(sum)
            : tdState.subTab === 'below_kkm'
            ? renderBelowKkmSubTab(sum)
            : tdState.subTab === 'empty'
            ? renderEmptyMatrixSubTab(sum)
            : tdState.subTab === 'inactive'
            ? renderInactiveSubTab(sum)
            : renderGallerySubTab(sum)
        }
      </div>
    `;
  }

  function renderQueueSubTab(sum) {
    return `
      <div class="space-y-5">
        <!-- A. Remedial & Pengayaan -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div class="flex items-center justify-between border-b pb-2">
            <h4 class="text-sm font-extrabold text-slate-900">🩹 A. Pengajuan Remedial &amp; Pengayaan (${sum.activeRemedials.length})</h4>
          </div>
          ${
            sum.activeRemedials.length === 0
              ? `<div class="p-6 text-center text-slate-400">Tidak ada pengajuan remedial/pengayaan yang menunggu tindakan.</div>`
              : `<div class="space-y-2.5">${sum.activeRemedials.map((r) => `
                  <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${r.mode === 'pengayaan' ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-900'}">${r.mode === 'pengayaan' ? 'PENGAYAAN' : 'REMEDIAL'}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'perlu_revisi' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}">${esc(r.status)}</span>
                        <span class="font-extrabold text-slate-900">${esc(r.studentName)} (${esc(r.kelas)})</span>
                      </div>
                      <div class="text-[11px] text-slate-600 truncate">${esc(r.examTitle || r.examId)} • ${esc(r.optionLabel || r.optionType)} • Nilai Diakui: <strong>${r.cappedScore ?? '-'}</strong></div>
                    </div>
                    <div class="flex flex-wrap gap-2 shrink-0">
                      <button type="button" data-td-inspect-rem="${esc(r.id)}" class="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold">👁️ Periksa &amp; Feedback Cepat</button>
                    </div>
                  </div>
                `).join('')}</div>`
          }
        </div>

        <!-- B. Modul Perlu Dinilai / Pending Review -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div class="flex items-center justify-between border-b pb-2">
            <h4 class="text-sm font-extrabold text-slate-900">🛡️ B. Modul Perlu Dinilai Manual / Pending Review Integritas (${sum.ungradedModules.length + sum.pendingIntegrity.length})</h4>
          </div>
          ${
            sum.ungradedModules.length + sum.pendingIntegrity.length === 0
              ? `<div class="p-6 text-center text-slate-400">Semua modul yang dikumpulkan sudah dinilai dan bebas antrean Pending Review.</div>`
              : `<div class="space-y-2.5">${[...sum.pendingIntegrity, ...sum.ungradedModules.filter((u) => !sum.pendingIntegrity.some((p) => p.id === u.id))].slice(0, 30).map((p) => `
                  <div class="p-3.5 rounded-xl border ${p.integrity && p.integrity.pendingReview ? 'border-rose-300 bg-rose-50/40' : 'border-amber-200 bg-amber-50/30'} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                      <div class="font-extrabold text-slate-900">${esc(p.studentName)} <span class="text-slate-500 font-semibold">(${esc(p.studentClass)})</span></div>
                      <div class="text-[11px] text-slate-600">Modul: <strong>${esc(p.moduleId)}</strong> • ${p.integrity && p.integrity.pendingReview ? '<span class="text-rose-700 font-bold">Pending Review Integritas</span>' : 'Belum ada nilai akhir'}</div>
                    </div>
                    <button type="button" data-td-inspect-mod="${esc(p.id)}" class="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shrink-0">👁️ Lihat Hasil &amp; Feedback</button>
                  </div>
                `).join('')}</div>`
          }
        </div>

        <!-- C. Tugas Audiens Penilaian Sebaya Belum Dinilai -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div class="flex items-center justify-between border-b pb-2">
            <h4 class="text-sm font-extrabold text-slate-900">🤝 C. Jawaban Tugas Audiens Belum Dinilai (${sum.ungradedPeerSubs.length})</h4>
          </div>
          ${
            sum.ungradedPeerSubs.length === 0
              ? `<div class="p-6 text-center text-slate-400">Semua jawaban tugas audiens sudah dinilai.</div>`
              : `<div class="space-y-2.5">${sum.ungradedPeerSubs.slice(0, 25).map((ts) => `
                  <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                      <div class="font-extrabold text-slate-900">${esc(ts.studentName)} (${esc(ts.kelas)})</div>
                      <div class="text-[11px] text-slate-600 truncate">${esc(ts.answerText || '(Lampiran)')}</div>
                    </div>
                    <button type="button" data-td-grade-peer="${esc(ts.id)}" class="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold shrink-0">👁️ Nilai Cepat</button>
                  </div>
                `).join('')}</div>`
          }
        </div>
      </div>
    `;
  }

  function filterBelowKkmBySource(rows) {
    if (tdState.kkmSource === 'modul') return rows.filter((r) => r.belowMods.length > 0);
    if (tdState.kkmSource === 'omr') return rows.filter((r) => r.belowOmrs.length > 0);
    if (tdState.kkmSource === 'uas') return rows.filter((r) => Boolean(r.belowUas));
    return rows;
  }

  function renderBelowKkmSubTab(sum) {
    const filtered = filterBelowKkmBySource(sum.belowKkmRows);
    const cntMod = sum.belowKkmRows.filter((r) => r.belowMods.length > 0).length;
    const cntOmr = sum.belowKkmRows.filter((r) => r.belowOmrs.length > 0).length;
    const cntUas = sum.belowKkmRows.filter((r) => Boolean(r.belowUas)).length;
    const remBadge = (st) => {
      if (st === 'perlu_revisi') return '<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9.5px] font-extrabold">Perlu Revisi</span>';
      if (st === 'disetujui_guru') return '<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9.5px] font-extrabold">Disetujui</span>';
      if (st === 'dinilai_ai' || st === 'menunggu_guru') return '<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9.5px] font-extrabold">Menunggu Guru</span>';
      return '<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-bold">Belum Remedial</span>';
    };

    return `
      <div class="bg-white rounded-2xl border border-rose-200 shadow-sm overflow-hidden">
        <div class="p-4 border-b border-rose-100 flex flex-wrap items-center justify-between gap-2.5 bg-rose-50/40">
          <div>
            <h4 class="text-sm font-extrabold text-rose-950">📉 Daftar Siswa Nilai Di Bawah KKM (&lt; ${sum.kkm}) ${info('t_below_kkm')}</h4>
            <p class="text-[11px] text-slate-600">Menampilkan siswa dengan nilai Modul LMS (memakai Nilai Asli bila ada flag integritas), Ulangan Harian OMR, atau UAS di bawah KKM.</p>
          </div>
          <button type="button" id="tdBtnExportBelowKkmXlsx" class="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-extrabold">📥 Ekspor Daftar &lt; KKM (.xlsx)</button>
        </div>

        <div class="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center gap-2 bg-white">
          <span class="font-bold text-slate-500">Sumber Nilai:</span>
          ${[
            ['all', `Semua Sumber (${sum.belowKkmRows.length})`],
            ['modul', `📘 Modul LMS (${cntMod})`],
            ['omr', `📝 Ulangan OMR (${cntOmr})`],
            ['uas', `🎓 UAS (${cntUas})`]
          ].map(([k, lbl]) => `
            <button type="button" data-td-kkm-src="${k}" class="px-3 py-1.5 rounded-xl border font-extrabold text-[11px] transition ${tdState.kkmSource === k ? 'bg-rose-700 text-white border-rose-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-rose-50'}">${lbl}</button>
          `).join('')}
        </div>

        ${
          filtered.length === 0
            ? `<div class="p-8 text-center text-emerald-700 font-bold">Tidak ada siswa dengan nilai di bawah KKM (${sum.kkm}) pada filter ini.</div>`
            : `<div class="overflow-x-auto max-h-[520px]">
                <table class="w-full text-left border-collapse">
                  <thead class="bg-slate-50 border-b sticky top-0 text-[10.5px] font-extrabold uppercase text-slate-500">
                    <tr>
                      <th class="py-2.5 px-4">Siswa &amp; Kelas</th>
                      <th class="py-2.5 px-3 text-center">Terendah &amp; Selisih</th>
                      <th class="py-2.5 px-3">Rincian Nilai &lt; KKM (Modul / OMR / UAS)</th>
                      <th class="py-2.5 px-3 text-center">Status Remedial</th>
                      <th class="py-2.5 px-4 text-right">Aksi Cepat</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${filtered.slice(0, 150).map((r) => {
                      const firstRem = r.belowOmrs.find((o) => o.remId);
                      const firstMod = r.belowMods[0];
                      const remStatusSummary = r.belowOmrs.length
                        ? r.belowOmrs.map((o) => remBadge(o.remStatus)).join(' ')
                        : '<span class="text-[10px] text-slate-400">—</span>';
                      return `
                        <tr class="hover:bg-rose-50/30">
                          <td class="py-2.5 px-4">
                            <div class="font-extrabold text-slate-900">${esc(r.student.nama)}</div>
                            <div class="text-[10.5px] text-slate-500">Kelas <strong>${esc(r.student.kelas)}</strong> • ${esc(r.student.id)}</div>
                          </td>
                          <td class="py-2.5 px-3 text-center whitespace-nowrap">
                            <div class="text-sm font-extrabold text-rose-700">${r.lowestScore}</div>
                            <div class="text-[10px] font-bold text-rose-600">−${r.maxGap} dari KKM</div>
                          </td>
                          <td class="py-2.5 px-3 space-y-1 text-[11px]">
                            ${r.belowMods.map((m) => `<div><span class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px]">Modul</span> <strong>${esc(m.title)}</strong>: <span class="text-rose-700 font-extrabold">${m.score}</span>/${m.kkm}${m.isRevision ? ' <span class="text-rose-600 font-bold">(Revisi)</span>' : ''}</div>`).join('')}
                            ${r.belowOmrs.map((o) => `<div><span class="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[10px]">OMR</span> <strong>${esc(o.title)}</strong>: <span class="text-rose-700 font-extrabold">${o.score}</span>/${sum.kkm}</div>`).join('')}
                            ${r.belowUas ? `<div><span class="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[10px]">UAS</span> Nilai UAS: <span class="text-rose-700 font-extrabold">${r.belowUas.score}</span>/${sum.kkm}</div>` : ''}
                          </td>
                          <td class="py-2.5 px-3 text-center space-y-1">${remStatusSummary}</td>
                          <td class="py-2.5 px-4 text-right space-x-1 whitespace-nowrap">
                            ${firstMod ? `<button type="button" data-td-inspect-mod="${esc(firstMod.progressId)}" class="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[10.5px]">Periksa Modul</button>` : ''}
                            ${firstRem ? `<button type="button" data-td-inspect-rem="${esc(firstRem.remId)}" class="px-2.5 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-[10.5px]">Cek Remedial</button>` : ''}
                            <button type="button" data-td-go-remedial="${esc(r.student.kelas)}" class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10.5px]">Buka Remedial</button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;
  }

  function renderEmptyMatrixSubTab(sum) {
    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="p-4 border-b flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 class="text-sm font-extrabold text-slate-900">📭 Matriks Nilai Kosong &amp; Input Manual UAS (${sum.matrixRows.length} Siswa)</h4>
            <p class="text-[11px] text-slate-500">Isi langsung nilai UAS pada kolom input atau ekspor ke Excel.</p>
          </div>
          <button type="button" id="tdBtnExportEmptyXlsx" class="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">📥 Ekspor Excel (.xlsx)</button>
        </div>
        <div class="overflow-x-auto max-h-[500px]">
          <table class="w-full text-left border-collapse">
            <thead class="bg-slate-50 border-b sticky top-0 text-[10.5px] font-extrabold uppercase text-slate-500">
              <tr>
                <th class="py-2.5 px-4">Siswa &amp; Kelas</th>
                <th class="py-2.5 px-3 text-center">Modul</th>
                <th class="py-2.5 px-3 text-center">Ulangan OMR</th>
                <th class="py-2.5 px-3 text-center">Sebaya</th>
                <th class="py-2.5 px-3 text-center">UAS (Input Manual)</th>
                <th class="py-2.5 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${sum.matrixRows.slice(0, 150).map((r) => `
                <tr class="${!r.anyWork ? 'bg-rose-50/40' : r.missingCount > 0 ? 'bg-amber-50/20' : 'hover:bg-slate-50'}">
                  <td class="py-2.5 px-4"><div class="font-extrabold text-slate-900">${esc(r.student.nama)}</div><div class="text-[10.5px] text-slate-500">${esc(r.student.kelas)} • ${esc(r.student.id)}</div></td>
                  <td class="py-2.5 px-3 text-center font-bold ${r.avgMod === null ? 'text-rose-500' : 'text-slate-900'}">${r.avgMod !== null ? r.avgMod : 'Kosong'}</td>
                  <td class="py-2.5 px-3 text-center font-bold ${r.avgOmr === null ? 'text-rose-500' : 'text-blue-700'}">${r.avgOmr !== null ? r.avgOmr : 'Kosong'}</td>
                  <td class="py-2.5 px-3 text-center font-bold ${r.peerCnt === 0 ? 'text-slate-400' : 'text-purple-700'}">${r.peerCnt > 0 ? `${r.peerCnt} karya/tgs` : 'Kosong'}</td>
                  <td class="py-1.5 px-3 text-center"><input type="number" min="0" max="98" data-td-uas-input="${esc(r.student.id)}" value="${r.uasVal !== null ? r.uasVal : ''}" placeholder="Kosong" class="w-20 px-2 py-1 rounded-lg border border-indigo-300 bg-indigo-50/30 text-center font-extrabold text-indigo-900" /></td>
                  <td class="py-2.5 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${!r.anyWork ? 'bg-rose-100 text-rose-800' : r.missingCount > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">${!r.anyWork ? 'Kosong Total' : r.missingCount > 0 ? 'Sebagian Kosong' : 'Lengkap'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderInactiveSubTab(sum) {
    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="p-4 border-b flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 class="text-sm font-extrabold text-rose-900">🚫 Siswa Belum Mengerjakan Sama Sekali (${sum.inactiveStudents.length})</h4>
            <p class="text-[11px] text-slate-500">Siswa dengan 0 progres di Modul, Ulangan OMR, Penilaian Sebaya, maupun Remedial.</p>
          </div>
          <button type="button" id="tdBtnExportInactiveXlsx" class="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-extrabold">📥 Ekspor Daftar (.xlsx)</button>
        </div>
        ${
          sum.inactiveStudents.length === 0
            ? `<div class="p-8 text-center text-emerald-700 font-bold">Semua siswa pada filter ini sudah memiliki aktivitas pengerjaan.</div>`
            : `<div class="overflow-x-auto max-h-[500px]">
                <table class="w-full text-left border-collapse">
                  <thead class="bg-slate-50 border-b sticky top-0 text-[10.5px] font-extrabold uppercase text-slate-500">
                    <tr>
                      <th class="py-2.5 px-4">Nama &amp; ID</th>
                      <th class="py-2.5 px-3">Kelas</th>
                      <th class="py-2.5 px-3">Status Akun</th>
                      <th class="py-2.5 px-3">Kontak (Email / WA)</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${sum.inactiveStudents.slice(0, 150).map((r) => `
                      <tr class="hover:bg-rose-50/30">
                        <td class="py-2.5 px-4 font-extrabold text-slate-900">${esc(r.student.nama)} <span class="text-[10.5px] font-mono text-slate-400">(${esc(r.student.id)})</span></td>
                        <td class="py-2.5 px-3 font-bold">${esc(r.student.kelas)}</td>
                        <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">${esc(r.student.accountStatus)}</span></td>
                        <td class="py-2.5 px-3 text-[11px] text-slate-600">${esc(r.student.email || '-')} • WA: ${esc(r.student.phone || '-')}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;
  }

  function renderGallerySubTab(sum) {
    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div>
          <h4 class="text-sm font-extrabold text-slate-900">🖼️ Pantau Semua Karya &amp; Hasil Upload Siswa</h4>
          <p class="text-[11px] text-slate-500">Klik tombol Periksa untuk melihat lampiran/teks secara penuh dan mengirim feedback revisi cepat.</p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${sum.remedials.slice(0, 20).map((r) => `
            <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="font-extrabold text-slate-900">${esc(r.studentName)} (${esc(r.kelas)})</span>
                <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">${esc(r.optionLabel || r.mode)}</span>
              </div>
              <div class="text-[11px] text-slate-600 line-clamp-2">${esc(r.submissionText || '')}</div>
              ${r.fileUrl && /^data:image\//i.test(r.fileUrl) ? `<img src="${r.fileUrl}" alt="Karya" class="w-full h-28 object-cover rounded-lg border" />` : ''}
              <div class="flex justify-end">
                <button type="button" data-td-inspect-rem="${esc(r.id)}" class="px-3 py-1 rounded-lg bg-indigo-700 text-white font-bold text-[11px]">👁️ Periksa &amp; Feedback</button>
              </div>
            </div>
          `).join('')}
          ${sum.progressWithUploads.slice(0, 20).map((p) => `
            <div class="p-3.5 rounded-xl border border-slate-200 bg-emerald-50/30 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="font-extrabold text-slate-900">${esc(p.studentName)} (${esc(p.studentClass)})</span>
                <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">Modul ${esc(p.moduleId)}</span>
              </div>
              <div class="text-[11px] text-slate-600">Lampiran: <strong>${esc(p.projectFileName || p.independentFileName || 'Berkas')}</strong></div>
              <div class="flex justify-end">
                <button type="button" data-td-inspect-mod="${esc(p.id)}" class="px-3 py-1 rounded-lg bg-emerald-700 text-white font-bold text-[11px]">👁️ Periksa &amp; Feedback</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function openRemedialInspectModal(host, remId) {
    const r = (host.remedials || []).find((x) => x.id === remId);
    if (!r) return;
    host.openModal(`
      <div class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex justify-between items-start border-b pb-3">
          <div>
            <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10px]">${esc(r.mode)} • ${esc(r.optionLabel || r.optionType)}</span>
            <h3 class="text-base font-extrabold text-slate-900 mt-1">${esc(r.studentName)} (${esc(r.kelas)})</h3>
            <div class="text-[11px] text-slate-500">${esc(r.examTitle || r.examId)}</div>
          </div>
          <button type="button" id="tdClsModal" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 whitespace-pre-wrap text-slate-800 leading-relaxed">${esc(r.submissionText || '(Tidak ada teks)')}</div>

        ${
          r.fileUrl && /^data:image\//i.test(r.fileUrl)
            ? `<div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2"><div class="font-bold text-emerald-900">📎 Lampiran Gambar (${esc(r.fileName)}):</div><img src="${r.fileUrl}" alt="Lampiran" class="max-h-64 rounded-xl border mx-auto" /></div>`
            : r.fileUrl
            ? `<a href="${esc(r.fileUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">📎 Buka Lampiran (${esc(r.fileName)}) ↗</a>`
            : r.optionType !== 'mengerjakan_ulang'
            ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 font-bold text-amber-900">⚠️ Lampiran bukti belum diunggah oleh siswa.</div>`
            : ''
        }

        ${
          r.retakeData && Array.isArray(r.retakeData.details)
            ? `<div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1.5">
                <div class="font-extrabold text-indigo-950">📊 Rincian Pengerjaan Ulang (${r.retakeMode === 'omr_bubble' ? 'OMR Bubble 5×5' : 'Online'}): ${r.retakeData.correctCount} Benar • ${r.retakeData.partialCount} Parsial • ${r.retakeData.wrongCount} Salah (Skor Murni ${r.retakeData.rawScore})</div>
                <div class="max-h-40 overflow-y-auto space-y-1">
                  ${r.retakeData.details.map((d, idx) => `<div class="p-1.5 rounded bg-white border text-[10.5px] flex justify-between gap-2"><span class="truncate">${idx + 1}. ${esc(d.text || d.code)}</span><strong class="${d.status === 'benar' ? 'text-emerald-700' : d.status === 'parsial' ? 'text-amber-700' : 'text-rose-700'}">${esc(d.status)} (${d.points}/${d.maxPoints})</strong></div>`).join('')}
                </div>
              </div>`
            : ''
        }

        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div class="flex flex-wrap gap-1.5">
            ${QUICK_CHIPS.map((c) => `<button type="button" data-td-chip="${esc(c.text)}" class="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-50 border border-slate-300 font-bold text-[10.5px]">${esc(c.label)}</button>`).join('')}
          </div>
          <textarea id="tdModalFeedback" rows="2" placeholder="Catatan / alasan revisi untuk siswa..." class="w-full p-2.5 rounded-xl border border-slate-300 bg-white">${esc(r.teacherFeedback || '')}</textarea>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
          <div class="flex items-center gap-2">
            <label class="font-bold text-slate-700">Nilai Akhir:</label>
            <input type="number" id="tdModalScore" min="0" max="98" value="${Math.min(98, Number(r.cappedScore || 75))}" class="w-20 px-2.5 py-1.5 rounded-xl border font-extrabold text-center" />
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="tdBtnModalRevise" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold">↩ Kembalikan untuk Revisi Siswa</button>
            <button type="button" id="tdBtnModalApprove" class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">✓ Setujui &amp; Simpan Nilai</button>
          </div>
        </div>
      </div>
    `);
    document.getElementById('tdClsModal')?.addEventListener('click', host.closeModal);
    document.querySelectorAll('[data-td-chip]').forEach((b) => {
      b.addEventListener('click', () => {
        const ta = document.getElementById('tdModalFeedback');
        const txt = b.getAttribute('data-td-chip') || '';
        if (ta) { ta.value = ta.value.trim() ? `${ta.value.trim()}\n${txt}` : txt; ta.focus(); }
      });
    });
    document.getElementById('tdBtnModalRevise')?.addEventListener('click', async () => {
      const fb = norm(document.getElementById('tdModalFeedback')?.value || '') || 'Perlu perbaikan sesuai catatan guru.';
      const res = await window.LmsApi.callApi('t_overrideRemedial', { id: r.id, status: 'perlu_revisi', teacherFeedback: fb, note: fb });
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengembalikan.', 'error');
      host.closeModal();
      if (host.reloadAll) await host.reloadAll();
      host.showToast('Tugas dikembalikan ke siswa untuk diperbaiki!', 'info');
      host.render();
    });
    document.getElementById('tdBtnModalApprove')?.addEventListener('click', async () => {
      const sc = Number(document.getElementById('tdModalScore')?.value || 75);
      const fb = norm(document.getElementById('tdModalFeedback')?.value || '');
      const res = await window.LmsApi.callApi('t_overrideRemedial', { id: r.id, cappedScore: sc, status: 'disetujui_guru', teacherFeedback: fb, note: fb || undefined });
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan.', 'error');
      host.closeModal();
      if (host.reloadAll) await host.reloadAll();
      host.showToast(`Nilai ${sc} disetujui & disimpan!`, 'success');
      host.render();
    });
  }

  function bindEvents(host) {
    document.getElementById('tdFilterKelas')?.addEventListener('change', (e) => { tdState.filterKelas = e.target.value; host.render(); });
    document.getElementById('tdSearchInput')?.addEventListener('input', (e) => {
      tdState.search = e.target.value;
      host.render();
      const el = document.getElementById('tdSearchInput');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    document.getElementById('tdBtnRefresh')?.addEventListener('click', async () => {
      if (host.reloadAll) await host.reloadAll();
      host.showToast('Data pemantauan diperbarui!', 'success');
      host.render();
    });
    document.getElementById('tdBtnGoApproval')?.addEventListener('click', () => {
      if (host.goTab) host.goTab('approval');
    });
    document.querySelectorAll('[data-td-sub]').forEach((b) => {
      b.addEventListener('click', () => { tdState.subTab = b.getAttribute('data-td-sub'); host.render(); });
    });
    document.querySelectorAll('[data-td-kkm-src]').forEach((b) => {
      b.addEventListener('click', () => { tdState.kkmSource = b.getAttribute('data-td-kkm-src') || 'all'; host.render(); });
    });
    document.querySelectorAll('[data-td-go-remedial]').forEach((b) => {
      b.addEventListener('click', () => {
        const cls = b.getAttribute('data-td-go-remedial') || 'all';
        if (host.goRemedialFor) host.goRemedialFor(cls, 'all');
        else if (host.goTab) host.goTab('remedial');
      });
    });
    document.querySelectorAll('[data-td-inspect-rem]').forEach((b) => {
      b.addEventListener('click', () => openRemedialInspectModal(host, b.getAttribute('data-td-inspect-rem')));
    });
    document.querySelectorAll('[data-td-inspect-mod]').forEach((b) => {
      b.addEventListener('click', () => {
        const p = (host.progress || []).find((x) => x.id === b.getAttribute('data-td-inspect-mod'));
        if (p && host.openGradeModal) host.openGradeModal(p);
      });
    });
    document.querySelectorAll('[data-td-grade-peer]').forEach((b) => {
      b.addEventListener('click', () => {
        if (host.goTab) host.goTab('peer');
      });
    });
    document.querySelectorAll('[data-td-uas-input]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const sid = inp.getAttribute('data-td-uas-input');
        const raw = norm(inp.value);
        const val = raw === '' ? '' : Math.max(0, Math.min(98, Number(raw)));
        const res = await window.LmsApi.callApi('t_saveUasScores', { scores: { [sid]: val } });
        if (res && res.ok) {
          if (host.reloadAll) await host.reloadAll();
          host.showToast('Nilai UAS disimpan!', 'success');
          host.render();
        }
      });
    });
    const exportRows = (rows, filename) => {
      if (!window.XLSX) return host.showToast('Library Excel belum termuat.', 'error');
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rows), 'Pemantauan');
      window.XLSX.writeFile(wb, filename);
    };
    document.getElementById('tdBtnExportEmptyXlsx')?.addEventListener('click', () => {
      const sum = computeSummary(host);
      const rows = [['ID', 'Nama Siswa', 'Kelas', 'Modul', 'Ulangan OMR', 'Sebaya', 'UAS', 'Status']];
      sum.matrixRows.forEach((r) => rows.push([r.student.id, r.student.nama, r.student.kelas, r.avgMod ?? 'Kosong', r.avgOmr ?? 'Kosong', r.peerCnt || 'Kosong', r.uasVal ?? 'Kosong', !r.anyWork ? 'Kosong Total' : r.missingCount > 0 ? 'Sebagian Kosong' : 'Lengkap']));
      exportRows(rows, 'Matriks_Nilai_Kosong_MAN1Muba.xlsx');
    });
    document.getElementById('tdBtnExportInactiveXlsx')?.addEventListener('click', () => {
      const sum = computeSummary(host);
      const rows = [['ID', 'Nama Siswa', 'Kelas', 'Status Akun', 'Email', 'WhatsApp']];
      sum.inactiveStudents.forEach((r) => rows.push([r.student.id, r.student.nama, r.student.kelas, r.student.accountStatus, r.student.email || '-', r.student.phone || '-']));
      exportRows(rows, 'Siswa_Belum_Mengerjakan_MAN1Muba.xlsx');
    });
    document.getElementById('tdBtnExportBelowKkmXlsx')?.addEventListener('click', () => {
      const sum = computeSummary(host);
      const filtered = filterBelowKkmBySource(sum.belowKkmRows);
      const rows = [['ID', 'Nama Siswa', 'Kelas', 'Nilai Terendah', 'Selisih KKM', 'Modul < KKM', 'OMR < KKM', 'UAS < KKM', 'Status Remedial']];
      filtered.forEach((r) => {
        rows.push([
          r.student.id,
          r.student.nama,
          r.student.kelas,
          r.lowestScore,
          r.maxGap,
          r.belowMods.map((m) => `${m.title} (${m.score}/${m.kkm})`).join('; ') || '-',
          r.belowOmrs.map((o) => `${o.title} (${o.score}/${sum.kkm})`).join('; ') || '-',
          r.belowUas ? r.belowUas.score : '-',
          r.belowOmrs.map((o) => o.remStatus).join('; ') || '-'
        ]);
      });
      exportRows(rows, `Siswa_Di_Bawah_KKM_${tdState.filterKelas === 'all' ? 'Semua_Kelas' : tdState.filterKelas}.xlsx`);
    });
  }

  window.TeacherDashboard = { reset, renderTab, bindEvents };
})();
