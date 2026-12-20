/**
 * STUDENT OUTCOMES & RAPOR FORECAST v1.0 — MAN 1 MUSI BANYUASIN
 * 1. Hasil Ulangan Siswa (hanya menampilkan soal yang dijawab salah tanpa kunci, kode, maupun jawaban siswa)
 * 2. Pengajuan Remedial / Pengayaan Online (6 pilihan tugas + penilaian otomatis AI + batas maksimal nilai adil)
 * 3. Tab Perkiraan Nilai Akhir Rapor (Siswa & Guru) dengan bobot & batas remedial yang dapat disesuaikan guru
 */
(function () {
  const soState = {
    loadedUserId: '',
    stuLoaded: false,
    results: [],
    remedialSubmissions: [],
    myUasScore: null,
    uasScores: {},
    myPeerAvg: null,
    peerAvgs: {},
    raporConfig: {
      formulaMode: 'adaptive_best', // 'adaptive_best' | 'weighted_classic'
      harianMode: 'max',            // 'max' (tertinggi Modul vs Ulangan) | 'avg' | 'modul_only' | 'ulangan_only'
      wHigher: 60,                  // % untuk nilai lebih tinggi antara Harian vs UAS
      wLower: 40,                   // % untuk nilai lebih rendah antara Harian vs UAS
      wModul: 40,
      wUlangan: 35,
      wUas: 25,
      remedialMaxCap: 78,
      pengayaanMaxCap: 95,
      pengayaanMaxBonus: 5,
      kktp: 75
    },
    selectedExamId: '',
    remMode: 'remedial', // 'remedial' | 'pengayaan'
    remOption: 'mengerjakan_ulang',
    retakeMode: 'online', // 'online' | 'omr_bubble'
    retakeFilterWrong: false,
    retakeAnswers: {}, // { [examId]: { [qId]: ['A',...] } }
    retakeIsian: {},   // { [examId]: { [qId]: 'text' } }
    retakeBlocks: {},  // { [examId]: [{ slotNo, code, answers: [] }] }
    pendingFileData: null, // { fileName, mimeType, base64, dataUrl }
    reviseTargetId: '',
    // Teacher state
    tLoaded: false,
    tSubmissions: [],
    tFilterKelas: 'all',
    tFilterRemStatus: 'all'
  };

  const QUICK_FEEDBACK_CHIPS = [
    { key: 'lampiran_kosong', label: '📎 Lampiran Kosong', text: 'Lampiran bukti karya/tugas masih kosong. Silakan unggah foto/dokumen bukti pengerjaan Anda.' },
    { key: 'bukti_lemah', label: '🔍 Bukti Kurang Kuat', text: 'Bukti atau penjelasan masih kurang kuat. Lengkapi dengan dalil, langkah, atau dokumentasi yang lebih jelas.' },
    { key: 'perlu_perbaikan', label: '✏️ Perlu Diperbaiki', text: 'Beberapa bagian jawaban masih kurang tepat. Periksa kembali materi modul lalu perbaiki jawaban Anda.' },
    { key: 'nilai_kurang', label: '📉 Nilai Belum Mencukupi', text: 'Capaian skor masih di bawah batas ketuntasan. Silakan kerjakan ulang dengan lebih teliti.' }
  ];

  const OPTIONS = [
    { id: 'mengerjakan_ulang', label: '📝 Mengerjakan Ulang Soal Ulangan', hint: 'Tuliskan kembali analisis & jawaban perbaikan Anda untuk soal-soal yang masih keliru.' },
    { id: 'poster', label: '🎨 Membuat Poster Materi & Menjelaskannya', hint: 'Unggah poster materi yang telah dibuat lalu tuliskan penjelasan makna dan dalilnya.' },
    { id: 'buat_soal', label: '✍️ Membuat Soal Baru & Pembahasannya', hint: 'Susun 3–5 soal HOTS beserta pembahasan lengkap dengan bahasa Anda sendiri.' },
    { id: 'video', label: '🎬 Membuat Project Video Pembelajaran', hint: 'Sertakan tautan/nama video project Anda dan tuliskan ringkasan materi yang disampaikan.' },
    { id: 'infaq', label: '🕌 Infaq ke Masjid / Madrasah + Refleksi', hint: 'Unggah bukti infaq/sedekah ke masjid/madrasah dan tuliskan refleksi keikhlasan & kepedulian sosial.' },
    { id: 'lainnya', label: '✨ Opsi Lainnya (Sesuai Kesepakatan)', hint: 'Jelaskan bentuk tugas remedial/pengayaan pilihan Anda beserta bukti pelaksanaannya.' }
  ];

  function info(key, variant) {
    return window.LmsInfoTip ? window.LmsInfoTip.btn(key, variant) : '';
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }

  function getRemedialStatusBucket(status) {
    const st = norm(status);
    if (st === 'perlu_revisi') return 'perlu_revisi';
    if (st === 'disetujui_guru') return 'disetujui_guru';
    return 'need_review';
  }

  function getRemedialStatusMeta(status) {
    const bucket = getRemedialStatusBucket(status);
    if (bucket === 'disetujui_guru') {
      return { bucket, label: '✅ Sudah Ditinjau / Disetujui', cls: 'bg-emerald-100 text-emerald-900 border border-emerald-300' };
    }
    if (bucket === 'perlu_revisi') {
      return { bucket, label: '↩ Perlu Revisi', cls: 'bg-rose-100 text-rose-900 border border-rose-300' };
    }
    return { bucket, label: '⏳ Perlu Penilaian', cls: 'bg-amber-100 text-amber-900 border border-amber-300' };
  }

  function selectExam(examId) {
    soState.selectedExamId = examId || '';
  }

  function setTeacherFilters(kelas, status) {
    soState.tFilterKelas = kelas || 'all';
    soState.tFilterRemStatus = status || 'all';
  }

  function getStudentNotifications() {
    const kktp = Number((soState.raporConfig && soState.raporConfig.kktp) || 75);
    const items = [];
    const results = soState.results || [];
    const rems = soState.remedialSubmissions || [];
    const remByExam = {};
    rems.forEach((r) => {
      if (!r || !r.examId) return;
      if (!remByExam[r.examId]) remByExam[r.examId] = r;
    });

    rems.forEach((r) => {
      const bucket = getRemedialStatusBucket(r.status);
      const exTitle = r.examTitle || r.examId || 'Ulangan';
      const optLbl = r.optionLabel || r.optionType || 'Tugas';
      if (bucket === 'perlu_revisi') {
        items.push({
          severity: 'urgent',
          category: 'remedial_revisi',
          title: '↩ Tugas Remedial/Pengayaan Perlu Revisi',
          detail: `${exTitle} • ${optLbl}`,
          feedback: r.teacherFeedback || r.aiFeedback || 'Mohon perbaiki dan lengkapi kembali tugas Anda.',
          examId: r.examId || '',
          actionLabel: '✏️ Perbaiki Sekarang'
        });
      } else if (bucket === 'need_review') {
        items.push({
          severity: 'info',
          category: 'remedial_pending',
          title: '⏳ Remedial/Pengayaan Menunggu Penilaian Guru',
          detail: `${exTitle} • ${optLbl} • Skor Sementara: ${r.cappedScore ?? r.rawAiScore ?? '-'}`,
          feedback: r.teacherFeedback || '',
          examId: r.examId || '',
          actionLabel: 'Lihat Status'
        });
      } else if (bucket === 'disetujui_guru') {
        items.push({
          severity: 'success',
          category: 'remedial_approved',
          title: '✅ Remedial/Pengayaan Sudah Ditinjau & Disetujui',
          detail: `${exTitle} • ${optLbl} • Nilai Akhir Diakui: ${r.cappedScore ?? r.finalExamScore ?? '-'}`,
          feedback: r.teacherFeedback || '',
          examId: r.examId || '',
          actionLabel: 'Lihat Hasil'
        });
      }
    });

    results.forEach((res) => {
      const finalScore = res.remedial ? Number(res.remedial.finalExamScore ?? res.totalScore ?? 0) : Number(res.totalScore ?? 0);
      const matchedRem = remByExam[res.examId] || res.remedial || null;
      const isRev = matchedRem && getRemedialStatusBucket(matchedRem.status) === 'perlu_revisi';
      if (finalScore < kktp && !isRev) {
        items.push({
          severity: 'warning',
          category: 'omr_below_kkm',
          title: `📉 Nilai Ulangan Di Bawah KKM (${kktp})`,
          detail: `${res.examTitle || res.examId} • Nilai: ${finalScore} (${matchedRem ? `Status remedial: ${getRemedialStatusMeta(matchedRem.status).label}` : 'Belum mengajukan remedial'})`,
          feedback: '',
          examId: res.examId || '',
          actionLabel: '🩹 Ajukan / Cek Remedial'
        });
      }
    });

    return items;
  }

  function reset() {
    soState.loadedUserId = '';
    soState.stuLoaded = false;
    soState.results = [];
    soState.remedialSubmissions = [];
    soState.myUasScore = null;
    soState.myPeerAvg = null;
    soState.selectedExamId = '';
    soState.pendingFileData = null;
    soState.reviseTargetId = '';
    soState.tLoaded = false;
    soState.tSubmissions = [];
    soState.tFilterKelas = 'all';
    soState.tFilterRemStatus = 'all';
  }

  async function ensureStudentLoaded(host, force) {
    const uid = (host && host.user && host.user.id) || '';
    if (uid && soState.loadedUserId !== uid) force = true;
    if (soState.stuLoaded && !force) return;
    const res = await window.LmsApi.callApi('myOmrResults', {});
    if (res && res.ok) {
      soState.loadedUserId = uid;
      soState.results = res.results || [];
      soState.remedialSubmissions = res.remedialSubmissions || [];
      if (res.raporConfig) soState.raporConfig = { ...soState.raporConfig, ...res.raporConfig };
      soState.myUasScore = res.myUasScore !== undefined && res.myUasScore !== null && res.myUasScore !== '' ? Number(res.myUasScore) : null;
      soState.myPeerAvg = res.myPeerAvg !== undefined && res.myPeerAvg !== null && res.myPeerAvg !== '' ? Number(res.myPeerAvg) : null;
      if (!soState.selectedExamId && soState.results.length) {
        soState.selectedExamId = soState.results[0].examId;
      }
      soState.stuLoaded = true;
    }
  }

  async function ensureTeacherLoaded(host, force) {
    if (soState.tLoaded && !force) return;
    const res = await window.LmsApi.callApi('t_remedialList', {});
    if (res && res.ok) {
      soState.tSubmissions = res.submissions || [];
      if (res.raporConfig) soState.raporConfig = { ...soState.raporConfig, ...res.raporConfig };
      soState.uasScores = res.uasScores || {};
      soState.peerAvgs = res.peerAvgs || {};
      soState.tLoaded = true;
    }
  }

  function ensureRetakeBlocks(activeRes) {
    if (!activeRes) return [];
    const eid = activeRes.examId;
    const objQs = (activeRes.retakeQuestions || []).filter((q) => q.qType !== 'isian');
    if (!Array.isArray(soState.retakeBlocks[eid]) || soState.retakeBlocks[eid].length !== objQs.length) {
      soState.retakeBlocks[eid] = objQs.map((q, idx) => ({
        slotNo: idx + 1,
        code: q.code || '',
        codeDisplay: q.codeDisplay || q.code || '',
        qType: q.qType || 'pg',
        answers: []
      }));
    }
    return soState.retakeBlocks[eid];
  }

  function renderRetakeOnlineBox(activeRes) {
    const eid = activeRes.examId;
    const qs = activeRes.retakeQuestions || [];
    if (!qs.length) {
      return `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">Soal ujian belum tersedia di bank paket ini. Silakan tuliskan ringkasan perbaikan Anda di kolom penjelasan di bawah.</div>`;
    }
    const wrongSet = new Set(activeRes.wrongQuestionIds || []);
    const ansMap = soState.retakeAnswers[eid] || {};
    const isianMap = soState.retakeIsian[eid] || {};
    const displayQs = soState.retakeFilterWrong && wrongSet.size
      ? qs.filter((q) => wrongSet.has(q.id) || wrongSet.has(q.code))
      : qs;
    const answeredCnt = qs.filter((q) => q.qType === 'isian' ? Boolean(norm(isianMap[q.id] || isianMap[q.code])) : (ansMap[q.id] || []).length > 0).length;

    return `
      <div class="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="font-extrabold text-slate-900">💻 Pengerjaan Ulang Mandiri Online ${info('so_retake_online')}</div>
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-extrabold text-[11px]">Terjawab: ${answeredCnt}/${qs.length}</span>
            ${wrongSet.size ? `<button type="button" id="btnRetakeFilterWrong" class="px-2.5 py-1 rounded-lg border text-[11px] font-bold ${soState.retakeFilterWrong ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700'}">${soState.retakeFilterWrong ? `Menampilkan Keliru (${displayQs.length})` : `Soroti Keliru (${wrongSet.size})`}</button>` : ''}
          </div>
        </div>
        <div class="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
          ${displayQs.map((q, idx) => {
            const isWrong = wrongSet.has(q.id) || wrongSet.has(q.code);
            const isPgk = q.qType === 'pgk';
            const isIsian = q.qType === 'isian';
            const chosen = ansMap[q.id] || [];
            const isVal = isianMap[q.id] || isianMap[q.code] || '';
            return `
              <div class="p-3 rounded-xl bg-white border ${isWrong ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200'} space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-1.5">
                  <span class="font-extrabold text-slate-900">Soal ${idx + 1} ${isWrong ? '<span class="ml-1 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9.5px]">Keliru Sebelumnya</span>' : ''}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isIsian ? 'bg-amber-100 text-amber-800' : isPgk ? 'bg-purple-100 text-purple-800' : 'bg-blue-50 text-blue-800'}">${isIsian ? 'ISIAN SINGKAT' : isPgk ? 'PG KOMPLEKS (Pilih ≥1)' : 'PILIHAN GANDA'}</span>
                </div>
                <div class="text-slate-800 font-semibold leading-relaxed">${esc(q.text)}</div>
                ${
                  isIsian
                    ? `<input type="text" data-retake-isian="${esc(q.id)}" value="${esc(isVal)}" placeholder="Ketik jawaban singkat Anda..." class="w-full px-3 py-2 rounded-lg border border-amber-300 bg-amber-50/30 font-bold text-slate-900" />`
                    : `<div class="space-y-1.5">
                        ${(q.options || []).map((o) => {
                          const chk = chosen.includes(o.id);
                          return `
                            <label class="flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition ${chk ? 'bg-emerald-50 border-emerald-500 font-bold text-emerald-950' : 'bg-slate-50/50 border-slate-200 hover:border-slate-300'}">
                              <input type="${isPgk ? 'checkbox' : 'radio'}" name="retake_${esc(q.id)}" data-retake-qid="${esc(q.id)}" data-retake-type="${esc(q.qType)}" value="${esc(o.id)}" ${chk ? 'checked' : ''} class="mt-0.5 text-emerald-700" />
                              <span><strong>${esc(o.id)}.</strong> ${esc(o.text)}</span>
                            </label>
                          `;
                        }).join('')}
                      </div>`
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderRetakeOmrBubbleBox(activeRes) {
    const eid = activeRes.examId;
    const qs = activeRes.retakeQuestions || [];
    const objQs = qs.filter((q) => q.qType !== 'isian');
    const isianQs = qs.filter((q) => q.qType === 'isian');
    if (!qs.length) {
      return `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">Paket soal OMR belum tersedia untuk mode bubble.</div>`;
    }
    const blocks = ensureRetakeBlocks(activeRes);
    const isianMap = soState.retakeIsian[eid] || {};
    const ROWS = ['A', 'B', 'C', 'D', 'E'];
    const CODE_COLS = ['P', 'Q', 'R', 'S'];

    return `
      <div class="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="font-extrabold text-slate-900">🔘 Lembar OMR Bubble 5×5 Interaktif ${info('so_retake_omr')}</div>
            <div class="text-[10.5px] text-slate-500">Arsir lingkaran kolom <strong>T (A–E)</strong> sesuai kode unik soal pada daftar soal di samping.</div>
          </div>
          <span class="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-900 font-extrabold text-[11px]">${blocks.filter((b) => (b.answers || []).length > 0).length}/${objQs.length} Terarsir</span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <!-- Kiri: Soal dengan Kode Unik -->
          <div class="lg:col-span-6 space-y-2 max-h-[380px] overflow-y-auto pr-1">
            ${objQs.map((q, idx) => `
              <div class="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                <div class="flex items-center justify-between gap-1">
                  <span class="px-2 py-0.5 rounded bg-slate-900 text-white font-mono font-extrabold text-[10px]">Kode: ${esc(q.codeDisplay || q.code)}</span>
                  <span class="text-[10px] font-bold text-slate-500">#${idx + 1} • ${q.qType === 'pgk' ? 'PGK' : 'PG'}</span>
                </div>
                <div class="text-[11px] font-semibold text-slate-800">${esc(q.text)}</div>
                <div class="grid grid-cols-1 gap-0.5 text-[10.5px] text-slate-600">
                  ${(q.options || []).map((o) => `<div><strong>${esc(o.id)}.</strong> ${esc(o.text)}</div>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Kanan: Matriks Bubble 5x5 ABCDE x PQRST -->
          <div class="lg:col-span-6 space-y-2 max-h-[380px] overflow-y-auto pr-1">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              ${blocks.map((bl, bIdx) => {
                const codeTokens = new Set(String(bl.code || '').split('-').filter(Boolean));
                return `
                  <div class="p-2.5 rounded-xl bg-white border border-slate-300 space-y-1.5">
                    <div class="flex items-center justify-between text-[10px]">
                      <span class="font-extrabold text-slate-800">Slot #${bl.slotNo}</span>
                      <span class="font-mono font-bold text-indigo-700">${esc(bl.codeDisplay || bl.code)}</span>
                    </div>
                    <div class="grid grid-cols-6 gap-1 text-center text-[9.5px] font-extrabold text-slate-400">
                      <span></span><span>P</span><span>Q</span><span>R</span><span>S</span><span class="text-emerald-700">T</span>
                    </div>
                    ${ROWS.map((r) => `
                      <div class="grid grid-cols-6 gap-1 items-center text-center">
                        <span class="text-[10px] font-extrabold text-slate-600">${r}</span>
                        ${CODE_COLS.map((c) => {
                          const on = codeTokens.has(r + c);
                          return `<span class="w-5 h-5 mx-auto rounded-full border flex items-center justify-center text-[9px] font-bold ${on ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 text-slate-300 border-slate-200'}">${on ? '●' : ''}</span>`;
                        }).join('')}
                        <button type="button" data-omr-bubble-ans="${bIdx}:${r}" class="w-6 h-6 mx-auto rounded-full border-2 font-extrabold text-[10px] transition ${(bl.answers || []).includes(r) ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm' : 'bg-white text-slate-600 border-emerald-400 hover:bg-emerald-50'}">
                          ${r}
                        </button>
                      </div>
                    `).join('')}
                  </div>
                `;
              }).join('')}
            </div>

            ${isianQs.length ? `
              <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                <div class="font-extrabold text-amber-950 text-[11px]">Kotak Isian Singkat:</div>
                ${isianQs.map((iq) => `
                  <div>
                    <div class="text-[10.5px] font-bold text-slate-700 mb-0.5"><span class="font-mono">${esc(iq.code)}</span> — ${esc(iq.text)}</div>
                    <input type="text" data-retake-isian="${esc(iq.id)}" value="${esc(isianMap[iq.id] || isianMap[iq.code] || '')}" placeholder="Jawaban singkat..." class="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-bold text-xs" />
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  /* ===================== 1. TAB HASIL ULANGAN & REMEDIAL SISWA ===================== */
  function renderStudentExamsTab(host) {
    if (!soState.stuLoaded) {
      return `<div class="bg-white rounded-2xl border p-10 text-center text-xs font-bold text-emerald-800">Memuat Hasil Ulangan &amp; Opsi Remedial Anda...</div>`;
    }
    const cfg = soState.raporConfig;
    const activeRes = soState.results.find((r) => r.examId === soState.selectedExamId) || soState.results[0] || null;
    const optObj = OPTIONS.find((o) => o.id === soState.remOption) || OPTIONS[0];

    return `
      <div class="space-y-5 text-xs">
        <!-- Penjelasan Rinci Sistem Nilai & Kesungguhan untuk Siswa -->
        <div class="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-2xl p-5 shadow-sm space-y-2.5">
          <div class="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full bg-white/15 text-emerald-100">
            ⚖️ Sistem Penilaian Berkeadilan &amp; Kesungguhan Belajar
          </div>
          <h3 class="text-base sm:text-lg font-extrabold">Hasil Ulangan Harian &amp; Pengajuan Remedial / Pengayaan Online ${info('so_exam_results', 'light')}</h3>
          <div class="text-emerald-100 leading-relaxed space-y-1">
            <p>• <strong>Belajar Sungguh-Sungguh Sejak Awal:</strong> Siswa yang bersungguh-sungguh sejak awal dapat meraih nilai murni hingga <strong>100</strong>.</p>
            <p>• <strong>Batas Maksimal Nilai Remedial (${cfg.remedialMaxCap}):</strong> Remedial bertujuan membantu mencapai ketuntasan (KKTP ${cfg.kktp}), dengan batas nilai maksimal <strong>${cfg.remedialMaxCap}</strong> agar adil bagi teman-teman yang berjuang dari awal.</p>
            <p>• <strong>Pengayaan (+Maks ${cfg.pengayaanMaxBonus} Poin, Maks ${cfg.pengayaanMaxCap}):</strong> Siswa yang sudah tuntas dapat menambah pemahaman &amp; nilai melalui proyek kreatif.</p>
          </div>
        </div>

        ${
          soState.results.length === 0
            ? `<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">Belum ada hasil ulangan OMR yang tercatat untuk akun Anda.</div>`
            : `
            <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <!-- Kiri: Daftar Ulangan & Soal yang Dijawab Salah (Tanpa Kunci/Kode/Jawaban) -->
              <div class="xl:col-span-6 space-y-4">
                <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
                    <h4 class="text-sm font-extrabold text-slate-900">📋 Hasil Ulangan Anda (${soState.results.length}) ${info('so_exam_results')}</h4>
                    <select id="soSelectExam" class="px-3 py-1.5 rounded-xl border border-slate-300 font-bold">
                      ${soState.results.map((r) => `<option value="${esc(r.examId)}" ${activeRes && activeRes.examId === r.examId ? 'selected' : ''}>${esc(r.examTitle)} (Nilai: ${r.totalScore})</option>`).join('')}
                    </select>
                  </div>

                  ${
                    activeRes
                      ? `
                      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                          <div class="text-[10px] font-bold text-emerald-800 uppercase">Nilai Asli</div>
                          <div class="text-2xl font-extrabold text-emerald-900">${activeRes.totalScore}</div>
                        </div>
                        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                          <div class="text-[10px] font-bold text-slate-500 uppercase">PG / PGK / Isian</div>
                          <div class="text-sm font-extrabold text-slate-800 mt-1">${activeRes.pgScore} / ${activeRes.pgkScore} / ${activeRes.isianScore}</div>
                        </div>
                        <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-center">
                          <div class="text-[10px] font-bold text-rose-800 uppercase">Perlu Dipelajari</div>
                          <div class="text-xl font-extrabold text-rose-700 mt-0.5">${activeRes.wrongCount} Soal</div>
                        </div>
                        <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-center">
                          <div class="text-[10px] font-bold text-indigo-800 uppercase">Nilai Akhir</div>
                          <div class="text-2xl font-extrabold text-indigo-900">${activeRes.remedial ? activeRes.remedial.finalExamScore : activeRes.totalScore}</div>
                        </div>
                      </div>

                      <div class="pt-2 space-y-2">
                        <div class="font-extrabold text-slate-800">🔍 Soal yang Perlu Anda Pelajari Kembali (Tanpa Kunci &amp; Kode) ${info('so_exam_results')}:</div>
                        ${
                          activeRes.wrongQuestions.length === 0
                            ? '<div class="p-4 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-center">MasyaAllah! Tidak ada soal yang salah pada ulangan ini.</div>'
                            : `<div class="space-y-2 max-h-80 overflow-y-auto pr-1">
                                ${activeRes.wrongQuestions
                                  .map(
                                    (wq, idx) => `
                                    <div class="p-3 rounded-xl border border-rose-200 bg-rose-50/40 space-y-1">
                                      <div class="flex items-center justify-between gap-2">
                                        <span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-extrabold text-[10px]">Butir #${idx + 1} (${wq.status === 'kurang_tepat' ? 'Kurang Tepat' : 'Belum Tepat'})</span>
                                        ${wq.topic ? `<span class="text-[10px] font-bold text-slate-500">${esc(wq.topic)}</span>` : ''}
                                      </div>
                                      <div class="text-slate-800 font-semibold leading-relaxed">${esc(wq.text)}</div>
                                    </div>
                                  `
                                  )
                                  .join('')}
                              </div>`
                        }
                      </div>
                    `
                      : ''
                  }
                </div>
              </div>

              <!-- Kanan: Form Pengajuan Remedial / Pengayaan Online -->
              <div class="xl:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div class="border-b pb-2.5">
                  <h4 class="text-sm font-extrabold text-slate-900">🚀 Ajukan &amp; Kirim Tugas Remedial / Pengayaan Online ${info('so_remedial_type')}</h4>
                  <p class="text-[11px] text-slate-500 mt-0.5">Pilih jenis kegiatan di bawah ini untuk memperbaiki atau menambah nilai Anda. Penilaian dilakukan otomatis oleh sistem AI.</p>
                </div>

                <form id="formSoRemedial" class="space-y-3">
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label class="block font-bold text-slate-700 mb-1">Jenis Pengajuan ${info('so_remedial_type')}</label>
                      <select id="soRemMode" name="mode" class="w-full px-3 py-2 rounded-xl border font-bold">
                        <option value="remedial" ${soState.remMode === 'remedial' ? 'selected' : ''}>🔧 Remedial (Maks ${cfg.remedialMaxCap})</option>
                        <option value="pengayaan" ${soState.remMode === 'pengayaan' ? 'selected' : ''}>🌟 Pengayaan (Maks ${cfg.pengayaanMaxCap})</option>
                      </select>
                    </div>
                    <div>
                      <label class="block font-bold text-slate-700 mb-1">Pilihan Tugas ${info('so_remedial_task')}</label>
                      <select id="soRemOption" name="optionType" class="w-full px-3 py-2 rounded-xl border font-bold">
                        ${OPTIONS.map((o) => `<option value="${o.id}" ${soState.remOption === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block font-bold text-emerald-800 mb-1">🎯 Target Nilai Anda (Maks 98) ${info('so_target_score')}</label>
                      <input type="number" name="targetScore" min="0" max="98" value="${Math.min(98, soState.remMode === 'remedial' ? cfg.remedialMaxCap : Math.min(cfg.pengayaanMaxCap, (activeRes ? activeRes.totalScore : 80) + cfg.pengayaanMaxBonus))}" required class="w-full px-3 py-2 rounded-xl border-2 border-emerald-300 bg-emerald-50/40 font-extrabold text-center text-emerald-950" />
                    </div>
                  </div>

                  <div class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-indigo-950 font-semibold">
                    💡 ${esc(optObj.hint)}
                  </div>

                  ${
                    activeRes && activeRes.remedial && activeRes.remedial.status === 'perlu_revisi'
                      ? `<div class="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-950 space-y-1.5">
                          <div class="font-extrabold flex items-center justify-between gap-2">
                            <span>⚠️ Tugas Dikembalikan Guru — Perlu Diperbaiki</span>
                            <span class="px-2 py-0.5 rounded-full bg-rose-200 text-rose-900 text-[10px]">PERLU REVISI</span>
                          </div>
                          <div class="text-xs leading-relaxed"><strong>Catatan Guru:</strong> ${esc(activeRes.remedial.teacherFeedback || activeRes.remedial.aiFeedback || 'Mohon perbaiki dan lengkapi kembali tugas Anda.')}</div>
                        </div>`
                      : ''
                  }

                  ${
                    soState.remOption === 'mengerjakan_ulang' && activeRes
                      ? `<div class="space-y-2.5">
                          <div class="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-slate-100">
                            <button type="button" data-so-retake-mode="online" class="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg font-extrabold transition ${soState.retakeMode === 'online' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}">💻 Kerjakan Ulang Mandiri Online</button>
                            <button type="button" data-so-retake-mode="omr_bubble" class="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg font-extrabold transition ${soState.retakeMode === 'omr_bubble' ? 'bg-white text-indigo-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}">🔘 Lembar OMR Bubble 5×5</button>
                          </div>
                          ${soState.retakeMode === 'omr_bubble' ? renderRetakeOmrBubbleBox(activeRes) : renderRetakeOnlineBox(activeRes)}
                        </div>`
                      : ''
                  }

                  <div>
                    <label class="block font-bold text-slate-700 mb-1">Penjelasan / Jawaban / Refleksi Tugas Anda ${soState.remOption === 'mengerjakan_ulang' ? '(Opsional jika sudah mengisi soal di atas)' : '*'}</label>
                    <textarea name="submissionText" rows="${soState.remOption === 'mengerjakan_ulang' ? '2' : '5'}" ${soState.remOption === 'mengerjakan_ulang' ? '' : 'required'} placeholder="Tuliskan penjelasan lengkap, jawaban perbaikan, tautan video, atau refleksi kegiatan Anda dengan bahasa sendiri..." class="w-full p-3 rounded-xl border border-slate-300"></textarea>
                  </div>

                  <div>
                    <label class="block font-bold text-slate-700 mb-1">Lampirkan Bukti Foto / Poster / Dokumen (Opsional)</label>
                    <input type="file" id="soRemFile" accept="image/*,.pdf,.doc,.docx" class="w-full text-xs" />
                    ${soState.pendingFileData ? `<div class="mt-2 p-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5">${soState.pendingFileData.dataUrl ? `<img src="${soState.pendingFileData.dataUrl}" alt="Preview" class="w-12 h-12 object-cover rounded-lg border" />` : ''}<div class="text-[11px] font-bold text-emerald-900">✓ ${esc(soState.pendingFileData.fileName)} siap diunggah</div></div>` : ''}
                  </div>

                  <button type="submit" class="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm transition">
                    ✓ Kirim Tugas &amp; Nilai Otomatis Sekarang
                  </button>
                </form>

                ${
                  activeRes && activeRes.remedial
                    ? `<div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 space-y-1">
                        <div class="font-extrabold text-emerald-950">✅ Hasil Penilaian Terakhir (${esc(activeRes.remedial.optionLabel)}):</div>
                        <div class="text-slate-700">
                          ${activeRes.remedial.targetScore !== '' && activeRes.remedial.targetScore !== undefined ? `Target Anda: <strong>${activeRes.remedial.targetScore}</strong> • ` : ''}
                          Skor AI: <strong>${activeRes.remedial.rawAiScore}</strong> → Nilai Diakui: <strong class="text-emerald-800 text-sm">${activeRes.remedial.cappedScore}</strong>
                          <span class="ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${activeRes.remedial.status === 'disetujui_guru' ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-100 text-amber-900'}">${activeRes.remedial.status === 'disetujui_guru' ? 'Disetujui Guru' : 'Menunggu / Dinilai AI'}</span>
                        </div>
                        <div class="text-[11px] text-emerald-900 italic">"${esc(activeRes.remedial.aiFeedback)}"</div>
                      </div>`
                    : ''
                }
              </div>
            </div>
          `
        }
      </div>
    `;
  }

  /* ===================== 2. TAB PERKIRAAN NILAI RAPOR (SISWA & GURU) ===================== */
  function calculateRaporFromComponents(avgModul, avgUlangan, uasScore, cfg, avgPeerRaw) {
    const fMode = cfg.formulaMode || 'adaptive_best';
    const hMode = cfg.harianMode || 'max';
    const wHigher = Number(cfg.wHigher ?? 60);
    const wLower = Number(cfg.wLower ?? 40);
    const hasPeer = avgPeerRaw !== null && avgPeerRaw !== undefined && avgPeerRaw !== '' && !isNaN(Number(avgPeerRaw));
    const avgPeer = hasPeer ? Math.min(98, Number(avgPeerRaw)) : 0;

    let nilaiHarian = avgModul;
    let harianSource = 'Modul LMS';
    if (hMode === 'max') {
      const candidates = [
        { val: avgModul, label: 'Modul LMS' },
        { val: avgUlangan, label: 'Ulangan Harian' },
        { val: avgPeer, label: 'Penilaian Sebaya / Presentasi' }
      ];
      candidates.sort((a, b) => b.val - a.val);
      nilaiHarian = candidates[0].val;
      const topLabels = candidates.filter((c) => c.val === nilaiHarian && c.val > 0).map((c) => c.label);
      harianSource = topLabels.length > 1 ? `Seimbang (${topLabels.join(' = ')})` : (topLabels[0] || 'Modul LMS');
    } else if (hMode === 'avg') {
      const activeVals = [avgModul, avgUlangan, hasPeer ? avgPeer : null].filter((v) => v !== null && v > 0);
      nilaiHarian = activeVals.length ? Math.round(activeVals.reduce((a, b) => a + b, 0) / activeVals.length) : 0;
      harianSource = 'Rata-Rata Jalur Belajar Aktif';
    } else if (hMode === 'ulangan_only') {
      nilaiHarian = avgUlangan;
      harianSource = 'Ulangan Harian';
    } else if (hMode === 'sebaya_only') {
      nilaiHarian = avgPeer;
      harianSource = 'Penilaian Sebaya / Presentasi';
    } else {
      nilaiHarian = avgModul;
      harianSource = 'Modul LMS';
    }

    const hasUas = uasScore !== null && uasScore !== undefined && uasScore !== '' && !isNaN(Number(uasScore));
    const numUas = hasUas ? Math.min(98, Number(uasScore)) : null;

    let raporEst = 0;
    let higherLabel = 'Nilai Harian';
    let lowerLabel = 'UAS';
    let higherVal = nilaiHarian;
    let lowerVal = hasUas ? numUas : 0;

    if (!hasUas) {
      // UAS belum dilaksanakan / belum diinput: tampilkan perkiraan sementara dari Nilai Harian saja
      raporEst = Math.min(98, nilaiHarian);
    } else if (fMode === 'weighted_classic') {
      const totalW = Math.max(1, Number(cfg.wModul || 40) + Number(cfg.wUlangan || 35) + Number(cfg.wUas || 25));
      raporEst = Math.min(98, Math.round((avgModul * Number(cfg.wModul || 40) + avgUlangan * Number(cfg.wUlangan || 35) + numUas * Number(cfg.wUas || 25)) / totalW));
    } else {
      if (numUas > nilaiHarian) {
        higherVal = numUas;
        lowerVal = nilaiHarian;
        higherLabel = 'UAS';
        lowerLabel = 'Nilai Harian';
      } else {
        higherVal = nilaiHarian;
        lowerVal = numUas;
        higherLabel = 'Nilai Harian';
        lowerLabel = 'UAS';
      }
      const sumHL = Math.max(1, wHigher + wLower);
      raporEst = Math.min(98, Math.round((higherVal * wHigher + lowerVal * wLower) / sumHL));
    }

    return {
      avgModul,
      avgUlangan,
      avgPeer,
      hasPeer,
      nilaiHarian,
      harianSource,
      hasUas,
      uasScore: numUas,
      higherVal,
      lowerVal,
      higherLabel,
      lowerLabel,
      raporEst
    };
  }

  function computeRaporForecastForStudent(student, progressList, omrScans, remedialList, cfg, uasScoresMap, peerAvgsMap) {
    const myProg = (progressList || []).filter((p) => p.siswaId === student.id && p.totalScore != null);
    const avgModul = myProg.length ? Math.round(myProg.reduce((a, p) => a + Number(p.totalScore || 0), 0) / myProg.length) : 0;

    const myScans = (omrScans || []).filter((s) => s.siswaId === student.id || (norm(s.kelas).toUpperCase() === norm(student.kelas).toUpperCase() && norm(s.studentName).toUpperCase() === norm(student.nama).toUpperCase()));
    const scanScores = myScans.map((s) => {
      const rem = (remedialList || []).find((r) => r.siswaId === student.id && r.examId === s.examId);
      return rem ? Math.max(Number(s.totalScore || 0), Number(rem.finalExamScore || 0)) : Number(s.totalScore || 0);
    });
    const avgUlangan = scanScores.length ? Math.round(scanScores.reduce((a, b) => a + b, 0) / scanScores.length) : 0;
    const rawUas = uasScoresMap && uasScoresMap[student.id] !== undefined && uasScoresMap[student.id] !== '' ? Number(uasScoresMap[student.id]) : null;
    const rawPeer = peerAvgsMap && peerAvgsMap[student.id] !== undefined && peerAvgsMap[student.id] !== '' ? Number(peerAvgsMap[student.id]) : null;

    return calculateRaporFromComponents(avgModul, avgUlangan, rawUas, cfg, rawPeer);
  }

  function renderStudentRaporTab(host) {
    const cfg = soState.raporConfig;
    const u = host.user || {};
    // Privasi ketat: hanya menghitung progres milik siswa yang sedang login
    const myProg = (host.progress || []).filter((p) => (!p.siswaId || p.siswaId === u.id) && p.totalScore != null);
    const avgModul = myProg.length ? Math.round(myProg.reduce((a, p) => a + Number(p.totalScore || 0), 0) / myProg.length) : 0;
    const scanScores = (soState.results || []).map((r) => (r.remedial ? r.remedial.finalExamScore : r.totalScore));
    const avgUlangan = scanScores.length ? Math.round(scanScores.reduce((a, b) => a + b, 0) / scanScores.length) : 0;
    const uasScore = soState.myUasScore;
    const calc = calculateRaporFromComponents(avgModul, avgUlangan, uasScore, cfg, soState.myPeerAvg);
    const isAdaptive = (cfg.formulaMode || 'adaptive_best') !== 'weighted_classic';

    return `
      <div class="space-y-5 text-xs">
        <div class="bg-gradient-to-r from-indigo-900 to-emerald-900 text-white rounded-2xl p-6 shadow-sm space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-indigo-200">🎓 Perkiraan Output Nilai Akhir Rapor</div>
            <span class="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10.5px] font-bold text-emerald-100">🔒 Pribadi — Hanya Anda yang Dapat Melihat Nilai Ini</span>
          </div>
          <h3 class="text-xl font-extrabold">${esc(u.nama || 'Siswa')} (${esc(u.kelas || '-')})</h3>
          <p class="text-xs text-indigo-100 leading-relaxed">
            ${
              isAdaptive
                ? `Sistem diferensiasi aktif: Anda bebas memilih fokus maksimal di <strong>Modul LMS</strong>, <strong>Ulangan Harian</strong>, atau <strong>Penilaian Sebaya / Presentasi</strong>. Nilai Harian otomatis diambil dari <strong>${cfg.harianMode === 'max' ? 'nilai tertinggi dari ketiga jalur tersebut' : esc(calc.harianSource)}</strong>, lalu digabung dengan UAS memakai bobot <strong>${cfg.wHigher ?? 60}% nilai lebih tinggi + ${cfg.wLower ?? 40}% nilai lebih rendah</strong>.`
                : `Dihitung otomatis dari gabungan nilai Modul (${cfg.wModul}%), Ulangan Harian (${cfg.wUlangan}%), dan Ujian Akhir (${cfg.wUas}%) sesuai bobot Guru Mapel.`
            }
          </p>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
          <div class="bg-white p-4 rounded-2xl border ${isAdaptive && cfg.harianMode === 'max' && calc.avgModul > 0 && calc.avgModul === calc.nilaiHarian ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'} shadow-sm">
            <div class="text-slate-500 font-semibold">Modul LMS ${info('nav_modul')}</div>
            <div class="text-3xl font-extrabold text-slate-900 mt-1">${calc.avgModul}</div>
            ${isAdaptive && cfg.harianMode === 'max' && calc.avgModul > 0 && calc.avgModul === calc.nilaiHarian ? '<div class="text-[10px] font-extrabold text-emerald-700 mt-1">★ Terpilih</div>' : ''}
          </div>
          <div class="bg-white p-4 rounded-2xl border ${isAdaptive && cfg.harianMode === 'max' && calc.avgUlangan > 0 && calc.avgUlangan === calc.nilaiHarian ? 'border-blue-400 ring-1 ring-blue-200' : 'border-slate-200'} shadow-sm">
            <div class="text-slate-500 font-semibold">Ulangan Harian ${info('nav_ulangan')}</div>
            <div class="text-3xl font-extrabold text-blue-700 mt-1">${calc.avgUlangan}</div>
            ${isAdaptive && cfg.harianMode === 'max' && calc.avgUlangan > 0 && calc.avgUlangan === calc.nilaiHarian ? '<div class="text-[10px] font-extrabold text-blue-700 mt-1">★ Terpilih</div>' : ''}
          </div>
          <div class="bg-white p-4 rounded-2xl border ${isAdaptive && cfg.harianMode === 'max' && calc.avgPeer > 0 && calc.avgPeer === calc.nilaiHarian ? 'border-purple-400 ring-1 ring-purple-200' : 'border-slate-200'} shadow-sm">
            <div class="text-slate-500 font-semibold">Penilaian Sebaya ${info('nav_peer')}</div>
            <div class="text-3xl font-extrabold ${calc.hasPeer ? 'text-purple-700' : 'text-slate-300'} mt-1">${calc.hasPeer ? calc.avgPeer : '—'}</div>
            ${isAdaptive && cfg.harianMode === 'max' && calc.avgPeer > 0 && calc.avgPeer === calc.nilaiHarian ? '<div class="text-[10px] font-extrabold text-purple-700 mt-1">★ Terpilih</div>' : '<div class="text-[10px] text-slate-400 mt-1">Karya &amp; Presentasi</div>'}
          </div>
          <div class="bg-white p-4 rounded-2xl border border-teal-200 bg-teal-50/40 shadow-sm">
            <div class="text-teal-800 font-bold">Nilai Harian Akhir ${info('so_rapor_harian')}</div>
            <div class="text-3xl font-extrabold text-teal-800 mt-1">${calc.nilaiHarian}</div>
            <div class="text-[10px] font-semibold text-teal-700 mt-1">Sumber: ${esc(calc.harianSource)}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Nilai UAS ${info('so_rapor_uas')}</div>
            <div class="text-3xl font-extrabold ${calc.hasUas ? 'text-indigo-700' : 'text-slate-300'} mt-1">${calc.hasUas ? calc.uasScore : '—'}</div>
            <div class="text-[10px] text-slate-500 mt-1">${calc.hasUas ? 'Ujian Akhir Semester' : 'Belum dilaksanakan / diinput'}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50/50 shadow-sm col-span-2 lg:col-span-1">
            <div class="text-emerald-900 font-extrabold">Perkiraan Rapor ${info('so_rapor_formula')}</div>
            <div class="text-3xl font-extrabold text-emerald-700 mt-1">${calc.raporEst}</div>
            <div class="text-[10px] font-bold ${calc.raporEst >= cfg.kktp ? 'text-emerald-700' : 'text-amber-700'} mt-1">${calc.raporEst >= cfg.kktp ? `✓ Tuntas (≥ KKTP ${cfg.kktp})` : `Perlu Ditingkatkan (< ${cfg.kktp})`}</div>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
          <h4 class="text-sm font-extrabold text-slate-900">📐 Rincian Perhitungan Nilai Rapor Anda ${info('so_rapor_formula')}</h4>
          ${
            !calc.hasUas
              ? `<div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
                  <strong>⏳ Nilai UAS Belum Diinput:</strong> Karena UAS belum dilaksanakan, perkiraan rapor di atas (<strong>${calc.raporEst}</strong>) dihitung sementara dari <strong>Nilai Harian (${calc.nilaiHarian})</strong> yang diambil dari <em>${esc(calc.harianSource)}</em>.
                </div>`
              : isAdaptive
              ? `<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed space-y-1">
                  <div>1. <strong>Nilai Harian Terpilih:</strong> <strong>${calc.nilaiHarian}</strong> (diambil dari <em>${esc(calc.harianSource)}</em> antara Modul = ${calc.avgModul} dan Ulangan = ${calc.avgUlangan}).</div>
                  <div>2. <strong>Kombinasi Nilai Harian (${calc.nilaiHarian}) &amp; UAS (${calc.uasScore}):</strong></div>
                  <div class="pl-4 font-mono text-[11.5px] font-bold text-emerald-900">
                    (${cfg.wHigher ?? 60}% × ${calc.higherVal} [${esc(calc.higherLabel)} — Lebih Tinggi]) + (${cfg.wLower ?? 40}% × ${calc.lowerVal} [${esc(calc.lowerLabel)} — Lebih Rendah]) = <span class="text-base">${calc.raporEst}</span>
                  </div>
                </div>`
              : `<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-mono text-[11.5px]">
                  (${cfg.wModul}% × ${calc.avgModul}) + (${cfg.wUlangan}% × ${calc.avgUlangan}) + (${cfg.wUas}% × ${calc.uasScore}) = <strong>${calc.raporEst}</strong>
                </div>`
          }
        </div>
      </div>
    `;
  }

  function renderTeacherRaporTab(host) {
    if (!soState.tLoaded) {
      return `<div class="bg-white rounded-2xl border p-10 text-center text-xs font-bold text-emerald-800">Memuat Pengaturan Bobot Rapor &amp; Data Remedial...</div>`;
    }
    const cfg = soState.raporConfig;
    const isAdaptive = (cfg.formulaMode || 'adaptive_best') !== 'weighted_classic';
    const omrScans = (window.OmrUi && window.OmrUi.getState && window.OmrUi.getState().scans) || [];
    const students = (host.students || []).filter((s) => s.jenis !== 'uji_coba' && (soState.tFilterKelas === 'all' || s.kelas === soState.tFilterKelas)).slice(0, 120);
    const classes = Array.from(new Set((host.students || []).filter((s) => s.jenis !== 'uji_coba' && s.kelas).map((s) => s.kelas))).sort();

    return `
      <div class="space-y-5 text-xs">
        <!-- Pengaturan Rumus & Bobot Rapor + Batas Remedial/Pengayaan -->
        <form id="formTeacherRaporCfg" class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
            <div>
              <h4 class="text-sm font-extrabold text-slate-900">⚖️ Pengaturan Rumus Nilai Rapor &amp; Batas Remedial/Pengayaan ${info('so_rapor_formula')}</h4>
              <p class="text-[11px] text-slate-500">Pilih skema adaptif (siswa bisa fokus di Modul atau Ulangan Harian, lalu 60% nilai tertinggi + 40% nilai terendah antara Harian &amp; UAS) atau bobot tetap.</p>
            </div>
            <button type="submit" class="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">💾 Simpan Pengaturan</button>
          </div>

          <!-- Pilihan Mode Rumus & Sumber Nilai Harian -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200">
            <div>
              <label class="block font-extrabold text-indigo-950 mb-1">Mode Rumus Nilai Akhir Rapor ${info('so_rapor_formula')}</label>
              <select id="trFormulaMode" name="formulaMode" class="w-full px-3 py-2 rounded-xl border border-indigo-300 bg-white font-extrabold text-slate-900">
                <option value="adaptive_best" ${isAdaptive ? 'selected' : ''}>🎯 Adaptif (Nilai Harian Terbaik + Bobot Tertinggi/Terendah Harian vs UAS)</option>
                <option value="weighted_classic" ${!isAdaptive ? 'selected' : ''}>📊 Bobot Tetap Klasik (Modul % + Ulangan % + UAS %)</option>
              </select>
            </div>
            <div>
              <label class="block font-extrabold text-indigo-950 mb-1">Penentuan Nilai Harian (Fokus Siswa) ${info('so_rapor_harian')}</label>
              <select name="harianMode" class="w-full px-3 py-2 rounded-xl border border-indigo-300 bg-white font-bold text-slate-900">
                <option value="max" ${(cfg.harianMode || 'max') === 'max' ? 'selected' : ''}>🏆 Mana Lebih Tinggi (Modul vs Ulangan vs Penilaian Sebaya)</option>
                <option value="avg" ${cfg.harianMode === 'avg' ? 'selected' : ''}>⚖️ Rata-Rata Jalur Belajar Aktif</option>
                <option value="modul_only" ${cfg.harianMode === 'modul_only' ? 'selected' : ''}>📘 Hanya Nilai Modul LMS</option>
                <option value="ulangan_only" ${cfg.harianMode === 'ulangan_only' ? 'selected' : ''}>📝 Hanya Nilai Ulangan Harian</option>
                <option value="sebaya_only" ${cfg.harianMode === 'sebaya_only' ? 'selected' : ''}>🤝 Hanya Penilaian Sebaya / Presentasi</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <div class="${isAdaptive ? '' : 'opacity-60'}">
              <label class="block font-bold text-emerald-800 mb-1">Bobot Lebih Tinggi (%)</label>
              <input type="number" name="wHigher" min="0" max="100" value="${cfg.wHigher ?? 60}" class="w-full px-2.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-extrabold text-center" />
            </div>
            <div class="${isAdaptive ? '' : 'opacity-60'}">
              <label class="block font-bold text-teal-800 mb-1">Bobot Lebih Rendah (%)</label>
              <input type="number" name="wLower" min="0" max="100" value="${cfg.wLower ?? 40}" class="w-full px-2.5 py-2 rounded-xl border border-teal-300 bg-teal-50/40 font-extrabold text-center" />
            </div>
            <div><label class="block font-bold text-amber-800 mb-1">Maks Remedial</label><input type="number" name="remedialMaxCap" value="${cfg.remedialMaxCap}" class="w-full px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50/40 font-extrabold text-center" /></div>
            <div><label class="block font-bold text-indigo-800 mb-1">Bonus Pengayaan</label><input type="number" name="pengayaanMaxBonus" value="${cfg.pengayaanMaxBonus}" class="w-full px-2.5 py-2 rounded-xl border border-indigo-300 bg-indigo-50/40 font-extrabold text-center" /></div>
            <div><label class="block font-bold text-indigo-800 mb-1">Maks Pengayaan</label><input type="number" name="pengayaanMaxCap" value="${cfg.pengayaanMaxCap}" class="w-full px-2.5 py-2 rounded-xl border border-indigo-300 bg-indigo-50/40 font-extrabold text-center" /></div>
            <div><label class="block font-bold text-emerald-800 mb-1">KKTP</label><input type="number" name="kktp" value="${cfg.kktp}" class="w-full px-2.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-extrabold text-center" /></div>
          </div>

          <details class="p-3 rounded-xl bg-slate-50 border border-slate-200" ${!isAdaptive ? 'open' : ''}>
            <summary class="font-bold text-slate-700 cursor-pointer">Bobot Mode Klasik (aktif bila memilih "Bobot Tetap Klasik"): Modul ${cfg.wModul}% • Ulangan ${cfg.wUlangan}% • UAS ${cfg.wUas}%</summary>
            <div class="grid grid-cols-3 gap-3 mt-3">
              <div><label class="block font-bold text-slate-600 mb-1">Bobot Modul (%)</label><input type="number" name="wModul" value="${cfg.wModul}" class="w-full px-2.5 py-2 rounded-xl border bg-white font-extrabold text-center" /></div>
              <div><label class="block font-bold text-slate-600 mb-1">Bobot Ulangan (%)</label><input type="number" name="wUlangan" value="${cfg.wUlangan}" class="w-full px-2.5 py-2 rounded-xl border bg-white font-extrabold text-center" /></div>
              <div><label class="block font-bold text-slate-600 mb-1">Bobot UAS (%)</label><input type="number" name="wUas" value="${cfg.wUas}" class="w-full px-2.5 py-2 rounded-xl border bg-white font-extrabold text-center" /></div>
            </div>
          </details>
        </form>

        <!-- Tabel Perkiraan Nilai Rapor & Input Manual / Excel Nilai UAS -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="p-4 border-b flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h4 class="text-sm font-extrabold text-slate-900">🎓 Rekap Perkiraan Nilai Rapor &amp; Input Nilai UAS (${students.length})</h4>
              <p class="text-[11px] text-slate-500">Nilai UAS kosong hingga diinput manual atau diunggah dari Excel hasil Google Form / platform ujian.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="btnTrDlUasTpl" class="min-h-[36px] px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-extrabold transition">
                ⬇ Template Excel UAS (.XLSX)
              </button>
              <label class="min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-extrabold cursor-pointer inline-flex items-center gap-1 transition">
                📤 Upload Excel UAS
                <input type="file" id="trUploadUasExcel" accept=".xlsx,.xls" class="hidden" />
              </label>
              <select id="trFilterKelas" class="min-h-[36px] px-3 py-1.5 rounded-xl border font-bold">
                <option value="all">Semua Kelas</option>
                ${classes.map((k) => `<option value="${esc(k)}" ${soState.tFilterKelas === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="overflow-x-auto max-h-96">
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-50 border-b sticky top-0 text-[10.5px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th class="py-2.5 px-4">Nama Siswa</th>
                  <th class="py-2.5 px-3">Kelas</th>
                  <th class="py-2.5 px-3 text-center">Modul</th>
                  <th class="py-2.5 px-3 text-center">Ulangan</th>
                  <th class="py-2.5 px-3 text-center">Sebaya</th>
                  <th class="py-2.5 px-3 text-center">Nilai Harian</th>
                  <th class="py-2.5 px-3 text-center">Nilai UAS (Input)</th>
                  <th class="py-2.5 px-4 text-center">Perkiraan Rapor</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${students.map((st) => {
                  const f = computeRaporForecastForStudent(st, host.progress, omrScans, soState.tSubmissions, cfg, soState.uasScores, soState.peerAvgs);
                  return `<tr class="hover:bg-slate-50">
                    <td class="py-2.5 px-4 font-bold text-slate-900">${esc(st.nama)}</td>
                    <td class="py-2.5 px-3 font-bold">${esc(st.kelas)}</td>
                    <td class="py-2.5 px-3 text-center">${f.avgModul}</td>
                    <td class="py-2.5 px-3 text-center">${f.avgUlangan}</td>
                    <td class="py-2.5 px-3 text-center font-bold ${f.hasPeer ? 'text-purple-700' : 'text-slate-300'}">${f.hasPeer ? f.avgPeer : '—'}</td>
                    <td class="py-2.5 px-3 text-center font-bold text-teal-800">${f.nilaiHarian} <span class="block text-[9.5px] font-normal text-slate-500">${esc(f.harianSource)}</span></td>
                    <td class="py-1.5 px-3 text-center">
                      <input type="number" min="0" max="98" data-tr-uas-input="${esc(st.id)}" value="${f.hasUas ? f.uasScore : ''}" placeholder="Belum" class="w-20 px-2 py-1 rounded-lg border border-indigo-300 bg-indigo-50/30 text-center font-extrabold text-indigo-900" />
                    </td>
                    <td class="py-2.5 px-4 text-center font-extrabold text-sm ${f.raporEst >= cfg.kktp ? 'text-emerald-700' : 'text-amber-700'}">
                      ${f.raporEst}${!f.hasUas ? '<span class="block text-[9px] font-normal text-slate-400">Sementara</span>' : ''}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function bindStudentExamsEvents(host) {
    if (!soState.stuLoaded) { ensureStudentLoaded(host, false).then(() => host.render()); return; }
    document.getElementById('soSelectExam')?.addEventListener('change', (e) => { soState.selectedExamId = e.target.value; host.render(); });
    document.getElementById('soRemMode')?.addEventListener('change', (e) => { soState.remMode = e.target.value; host.render(); });
    document.getElementById('soRemOption')?.addEventListener('change', (e) => { soState.remOption = e.target.value; host.render(); });
    document.querySelectorAll('[data-so-retake-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soState.retakeMode = btn.getAttribute('data-so-retake-mode');
        host.render();
      });
    });
    document.getElementById('btnRetakeFilterWrong')?.addEventListener('click', () => {
      soState.retakeFilterWrong = !soState.retakeFilterWrong;
      host.render();
    });
    const activeResBind = soState.results.find((r) => r.examId === soState.selectedExamId) || soState.results[0] || null;
    if (activeResBind) {
      const eid = activeResBind.examId;
      document.querySelectorAll('[data-retake-qid]').forEach((inp) => {
        inp.addEventListener('change', () => {
          const qid = inp.getAttribute('data-retake-qid');
          const qt = inp.getAttribute('data-retake-type');
          if (!soState.retakeAnswers[eid]) soState.retakeAnswers[eid] = {};
          if (qt === 'pg') {
            soState.retakeAnswers[eid][qid] = [inp.value];
          } else {
            soState.retakeAnswers[eid][qid] = Array.from(document.querySelectorAll(`input[data-retake-qid="${qid}"]:checked`)).map((x) => x.value);
          }
          host.render();
        });
      });
      document.querySelectorAll('[data-retake-isian]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const qid = inp.getAttribute('data-retake-isian');
          if (!soState.retakeIsian[eid]) soState.retakeIsian[eid] = {};
          soState.retakeIsian[eid][qid] = inp.value;
        });
      });
      document.querySelectorAll('[data-omr-bubble-ans]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [bIdxStr, rowLbl] = btn.getAttribute('data-omr-bubble-ans').split(':');
          const blocks = ensureRetakeBlocks(activeResBind);
          const bl = blocks[Number(bIdxStr)];
          if (!bl) return;
          if (bl.qType === 'pg') {
            bl.answers = (bl.answers || []).includes(rowLbl) ? [] : [rowLbl];
          } else {
            const cur = new Set(bl.answers || []);
            if (cur.has(rowLbl)) cur.delete(rowLbl);
            else cur.add(rowLbl);
            bl.answers = Array.from(cur);
          }
          host.render();
        });
      });
    }
    document.getElementById('soRemFile')?.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) { soState.pendingFileData = null; return; }
      if (/^image\//i.test(f.type)) {
        const img = new Image();
        const url = URL.createObjectURL(f);
        img.onload = () => {
          URL.revokeObjectURL(url);
          const maxSide = 960;
          const sc = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const can = document.createElement('canvas');
          can.width = Math.max(1, Math.round(img.naturalWidth * sc));
          can.height = Math.max(1, Math.round(img.naturalHeight * sc));
          can.getContext('2d').drawImage(img, 0, 0, can.width, can.height);
          const dataUrl = can.toDataURL('image/jpeg', 0.72);
          soState.pendingFileData = { fileName: f.name, mimeType: 'image/jpeg', base64: dataUrl.split(',')[1] || '', dataUrl };
          host.render();
        };
        img.src = url;
      } else {
        soState.pendingFileData = { fileName: f.name, mimeType: f.type || 'application/octet-stream', base64: '', dataUrl: '' };
        host.render();
      }
    });
    document.getElementById('formSoRemedial')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const activeRes = soState.results.find((r) => r.examId === soState.selectedExamId) || soState.results[0];
      if (!activeRes) return;
      const optType = fd.get('optionType');
      const optObj = OPTIONS.find((o) => o.id === optType) || OPTIONS[0];
      const fEl = document.getElementById('soRemFile');
      const fileName = (soState.pendingFileData && soState.pendingFileData.fileName) || (fEl && fEl.files && fEl.files[0] ? fEl.files[0].name : '');
      const isRetake = optType === 'mengerjakan_ulang' && (activeRes.retakeQuestions || []).length > 0;
      const eid = activeRes.examId;
      host.setLoader(true, 'Menilai Tugas dengan AI...', 'Menghitung skor sesuai rubrik & batas keadilan remedial.');
      const res = await window.LmsApi.callApi('submitRemedialTask', {
        examId: activeRes.examId,
        examTitle: activeRes.examTitle,
        originalScore: activeRes.totalScore,
        mode: fd.get('mode'),
        optionType: optType,
        optionLabel: optObj.label,
        targetScore: fd.get('targetScore') !== null && fd.get('targetScore') !== '' ? Number(fd.get('targetScore')) : '',
        submissionText: fd.get('submissionText'),
        fileName,
        fileData: soState.pendingFileData,
        retakeMode: isRetake ? soState.retakeMode : '',
        retakeAnswers: isRetake ? (soState.retakeAnswers[eid] || {}) : undefined,
        retakeIsian: isRetake ? (soState.retakeIsian[eid] || {}) : undefined,
        retakeBlocks: isRetake && soState.retakeMode === 'omr_bubble' ? ensureRetakeBlocks(activeRes) : undefined,
        reviseId: activeRes.remedial && activeRes.remedial.status === 'perlu_revisi' ? activeRes.remedial.id : ''
      });
      host.setLoader(false);
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengirim tugas.', 'error');
      soState.pendingFileData = null;
      await ensureStudentLoaded(host, true);
      host.showToast(`Tugas dinilai! Nilai diakui: ${res.submission.cappedScore}`, 'success');
      host.render();
    });
  }

  function bindStudentRaporEvents(host) {
    if (!soState.stuLoaded) ensureStudentLoaded(host, false).then(() => host.render());
  }

  function bindTeacherRaporEvents(host) {
    if (!soState.tLoaded) { ensureTeacherLoaded(host, false).then(() => host.render()); return; }
    document.getElementById('trFilterKelas')?.addEventListener('change', (e) => { soState.tFilterKelas = e.target.value; host.render(); });

    document.querySelectorAll('[data-tr-uas-input]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const sid = inp.getAttribute('data-tr-uas-input');
        const raw = norm(inp.value);
        const val = raw === '' ? '' : Math.max(0, Math.min(98, Number(raw)));
        const res = await window.LmsApi.callApi('t_saveUasScores', { scores: { [sid]: val } });
        if (res && res.ok) {
          soState.uasScores = res.uasScores || soState.uasScores;
          host.showToast('Nilai UAS disimpan!', 'success');
          host.render();
        }
      });
    });

    document.getElementById('btnTrDlUasTpl')?.addEventListener('click', () => {
      if (!window.XLSX) return host.showToast('Library Excel belum termuat.', 'error');
      const list = (host.students || []).filter((s) => s.jenis !== 'uji_coba' && (soState.tFilterKelas === 'all' || s.kelas === soState.tFilterKelas));
      const rows = [['No', 'ID Siswa', 'NISN', 'Nama Siswa', 'Kelas', 'Nilai UAS (0-98)']];
      list.forEach((st, idx) => {
        const cur = soState.uasScores[st.id];
        rows.push([idx + 1, st.id, st.nisn || '', st.nama, st.kelas, cur !== undefined && cur !== '' ? cur : '']);
      });
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rows), 'Nilai_UAS');
      window.XLSX.writeFile(wb, `Template_Nilai_UAS_${soState.tFilterKelas === 'all' ? 'Semua_Kelas' : soState.tFilterKelas}.xlsx`);
      host.showToast('Template Excel Nilai UAS diunduh!', 'success');
    });

    document.getElementById('trUploadUasExcel')?.addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f || !window.XLSX) return;
      try {
        const buf = await f.arrayBuffer();
        const wb = window.XLSX.read(buf, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const allStu = (host.students || []).filter((s) => s.jenis !== 'uji_coba');
        const byId = {};
        const byNisn = {};
        const byNameCls = {};
        allStu.forEach((s) => {
          byId[norm(s.id)] = s.id;
          if (norm(s.nisn)) byNisn[norm(s.nisn)] = s.id;
          byNameCls[`${norm(s.nama).toUpperCase()}|${norm(s.kelas).toUpperCase()}`] = s.id;
        });
        const updates = {};
        let matched = 0;
        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          const sid = byId[norm(r[1])] || byNisn[norm(r[2])] || byNameCls[`${norm(r[3]).toUpperCase()}|${norm(r[4]).toUpperCase()}`];
          const rawScore = norm(r[5]);
          if (sid && rawScore !== '' && !isNaN(Number(rawScore))) {
            updates[sid] = Math.max(0, Math.min(98, Number(rawScore)));
            matched++;
          }
        }
        if (!matched) return host.showToast('Tidak ada nilai UAS valid yang cocok dengan daftar siswa.', 'warning');
        const res = await window.LmsApi.callApi('t_saveUasScores', { scores: updates });
        if (res && res.ok) {
          soState.uasScores = res.uasScores || {};
      soState.peerAvgs = res.peerAvgs || {};
          host.showToast(`${matched} nilai UAS berhasil diimpor!`, 'success');
          host.render();
        }
      } catch (err) {
        host.showToast(err.message || 'Gagal membaca file Excel UAS.', 'error');
      }
    });
    document.getElementById('formTeacherRaporCfg')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await window.LmsApi.callApi('t_saveRaporConfig', {
        raporConfig: {
          formulaMode: fd.get('formulaMode') || 'adaptive_best',
          harianMode: fd.get('harianMode') || 'max',
          wHigher: Number(fd.get('wHigher') ?? 60),
          wLower: Number(fd.get('wLower') ?? 40),
          wModul: Number(fd.get('wModul') ?? 40),
          wUlangan: Number(fd.get('wUlangan') ?? 35),
          wUas: Number(fd.get('wUas') ?? 25),
          remedialMaxCap: Number(fd.get('remedialMaxCap') ?? 78),
          pengayaanMaxBonus: Number(fd.get('pengayaanMaxBonus') ?? 5),
          pengayaanMaxCap: Number(fd.get('pengayaanMaxCap') ?? 95),
          kktp: Number(fd.get('kktp') ?? 75)
        }
      });
      if (res && res.ok) {
        soState.raporConfig = res.raporConfig;
        host.showToast('Pengaturan bobot rapor & batas remedial tersimpan!', 'success');
        host.render();
      }
    });
  }

  /* ===================== 3. TAB GURU: PENGAJUAN REMEDIAL & PENGAYAAN ONLINE ===================== */
  function renderTeacherRemedialTab(host) {
    if (!soState.tLoaded) {
      return `<div class="bg-white rounded-2xl border p-10 text-center text-xs font-bold text-emerald-800">Memuat Daftar Pengajuan Remedial &amp; Pengayaan Siswa...</div>`;
    }
    const cfg = soState.raporConfig;
    const classList = (soState.tSubmissions || []).filter((s) => soState.tFilterKelas === 'all' || s.kelas === soState.tFilterKelas);
    const cntNeedReview = classList.filter((s) => getRemedialStatusBucket(s.status) === 'need_review').length;
    const cntRevise = classList.filter((s) => getRemedialStatusBucket(s.status) === 'perlu_revisi').length;
    const cntApproved = classList.filter((s) => getRemedialStatusBucket(s.status) === 'disetujui_guru').length;
    const list = classList.filter((s) => soState.tFilterRemStatus === 'all' || getRemedialStatusBucket(s.status) === soState.tFilterRemStatus);
    const classes = Array.from(new Set([
      ...(host.students || []).filter((s) => s.jenis !== 'uji_coba' && s.kelas).map((s) => s.kelas),
      ...(soState.tSubmissions || []).map((s) => s.kelas).filter(Boolean)
    ])).sort();
    const remCnt = list.filter((s) => s.mode === 'remedial').length;
    const pengCnt = list.filter((s) => s.mode === 'pengayaan').length;

    return `
      <div class="space-y-5 text-xs">
        <div class="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full bg-white/15 text-emerald-100">
              🩹 Pengajuan Remedial &amp; Pengayaan Online Siswa
            </div>
            <h3 class="text-lg font-extrabold mt-1">Verifikasi &amp; Penilaian Tugas Remedial / Pengayaan</h3>
            <p class="text-emerald-100 mt-0.5">Batas saat ini: Maksimal Remedial <strong>${cfg.remedialMaxCap}</strong> • Bonus Pengayaan <strong>+${cfg.pengayaanMaxBonus}</strong> (Maks <strong>${cfg.pengayaanMaxCap}</strong>). Anda dapat meninjau dan menyesuaikan nilai siswa secara langsung.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <select id="tRemFilterKelas" class="min-h-[38px] px-3 py-2 rounded-xl bg-white text-slate-900 font-bold">
              <option value="all">Semua Kelas (${soState.tSubmissions.length})</option>
              ${classes.map((k) => `<option value="${esc(k)}" ${soState.tFilterKelas === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
            <select id="tRemFilterStatus" class="min-h-[38px] px-3 py-2 rounded-xl bg-white text-slate-900 font-bold">
              <option value="all" ${soState.tFilterRemStatus === 'all' ? 'selected' : ''}>Semua Status (${classList.length})</option>
              <option value="need_review" ${soState.tFilterRemStatus === 'need_review' ? 'selected' : ''}>⏳ Perlu Penilaian (${cntNeedReview})</option>
              <option value="perlu_revisi" ${soState.tFilterRemStatus === 'perlu_revisi' ? 'selected' : ''}>↩ Perlu Revisi (${cntRevise})</option>
              <option value="disetujui_guru" ${soState.tFilterRemStatus === 'disetujui_guru' ? 'selected' : ''}>✅ Sudah Ditinjau (${cntApproved})</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Total Pengajuan (Terfilter)</div>
            <div class="text-2xl font-extrabold text-slate-900 mt-1">${list.length}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-sm">
            <div class="text-amber-800 font-semibold">Pengajuan Remedial</div>
            <div class="text-2xl font-extrabold text-amber-700 mt-1">${remCnt}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 shadow-sm">
            <div class="text-indigo-800 font-semibold">Pengajuan Pengayaan</div>
            <div class="text-2xl font-extrabold text-indigo-700 mt-1">${pengCnt}</div>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-2.5 shadow-sm flex flex-wrap items-center gap-2">
          <span class="px-2 font-extrabold text-slate-600 flex items-center gap-1">Filter Status ${info('t_rem_status_filter')}:</span>
          ${[
            ['all', `Semua (${classList.length})`, 'bg-slate-900 text-white border-slate-900', 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'],
            ['need_review', `⏳ Perlu Penilaian (${cntNeedReview})`, 'bg-amber-600 text-white border-amber-600', 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'],
            ['perlu_revisi', `↩ Perlu Revisi (${cntRevise})`, 'bg-rose-600 text-white border-rose-600', 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100'],
            ['disetujui_guru', `✅ Sudah Ditinjau (${cntApproved})`, 'bg-emerald-700 text-white border-emerald-700', 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100']
          ].map(([key, lbl, actCls, idleCls]) => `
            <button type="button" data-trem-status-filter="${key}" class="min-h-[34px] px-3 py-1.5 rounded-xl border font-extrabold transition ${soState.tFilterRemStatus === key ? actCls + ' shadow-sm' : idleCls}">
              ${lbl}
            </button>
          `).join('')}
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <label class="inline-flex items-center gap-2 font-extrabold text-slate-800 cursor-pointer">
            <input type="checkbox" id="tRemCheckAll" class="rounded text-emerald-700" />
            <span>Pilih Semua (${list.length})</span>
          </label>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="btnTRemBulkAi" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold transition">
              ✅ Approve Nilai AI (Terceklis / Semua)
            </button>
            <button type="button" id="btnTRemBulkTarget" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold transition">
              🎯 Approve Target Siswa (Terceklis / Semua)
            </button>
            <div class="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <input type="number" id="tRemBulkCustomScore" min="0" max="98" placeholder="Nilai" class="w-20 px-2.5 py-1.5 rounded-xl border font-extrabold text-center" />
              <button type="button" id="btnTRemBulkCustom" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold transition">
                ✓ Approve Nilai Kustom
              </button>
            </div>
          </div>
        </div>

        ${
          list.length === 0
            ? `<div class="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-400">Tidak ada pengajuan pada filter kelas &amp; status ini.</div>`
            : `<div class="space-y-3">
                ${list
                  .map((s) => {
                    const sm = getRemedialStatusMeta(s.status);
                    const fbBoxCls = sm.bucket === 'perlu_revisi'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : sm.bucket === 'disetujui_guru'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900';
                    return `
                  <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div class="flex flex-wrap items-center gap-1.5">
                          <input type="checkbox" class="tRemCheck rounded text-emerald-700 mr-1" value="${esc(s.id)}" />
                          <span class="px-2.5 py-0.5 rounded-full font-extrabold text-[10.5px] ${s.mode === 'pengayaan' ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-900'}">${s.mode === 'pengayaan' ? '🌟 PENGAYAAN' : '🔧 REMEDIAL'}</span>
                          <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10.5px]">${esc(s.optionLabel || s.optionType)}</span>
                          <span class="px-2 py-0.5 rounded-full font-extrabold text-[10px] ${sm.cls}">${esc(sm.label)}</span>
                        </div>
                        <div class="font-extrabold text-sm text-slate-900 mt-1">${esc(s.studentName)} <span class="text-slate-500 font-semibold">(${esc(s.kelas)})</span></div>
                        <div class="text-[11px] text-slate-500">Ujian: <strong>${esc(s.examTitle || s.examId)}</strong>${s.fileName ? ` • Lampiran: <strong>${esc(s.fileName)}</strong>` : ''}</div>
                      </div>
                      <div class="flex items-center gap-2">
                        ${
                          s.targetScore !== '' && s.targetScore !== undefined
                            ? `<div class="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-center">
                                <div class="text-[9.5px] font-bold text-amber-800">🎯 Target Siswa</div>
                                <div class="font-extrabold text-amber-900">${s.targetScore}</div>
                              </div>`
                            : ''
                        }
                        <div class="px-3 py-1.5 rounded-xl bg-slate-50 border text-center">
                          <div class="text-[9.5px] font-bold text-slate-500">Skor AI</div>
                          <div class="font-extrabold text-slate-800">${s.rawAiScore ?? '-'}</div>
                        </div>
                        <div class="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                          <div class="text-[9.5px] font-bold text-emerald-800">Nilai Diakui</div>
                          <div class="text-base font-extrabold text-emerald-700">${s.cappedScore ?? '-'}</div>
                        </div>
                      </div>
                    </div>

                    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 leading-relaxed whitespace-pre-wrap">${esc(s.submissionText || '(Tidak ada teks)')}</div>
                    ${
                      s.teacherFeedback
                        ? `<div class="p-2.5 rounded-xl border ${fbBoxCls} text-[11px]"><strong>📝 Catatan Guru Sebelumnya:</strong> ${esc(s.teacherFeedback)}</div>`
                        : ''
                    }
                    ${
                      s.fileUrl && /^data:image\//i.test(s.fileUrl)
                        ? `<div class="p-2.5 rounded-xl bg-emerald-50/50 border border-emerald-200 flex items-center gap-3"><img src="${s.fileUrl}" alt="Lampiran" class="w-20 h-20 object-cover rounded-lg border" /><div class="text-[11px] font-bold text-emerald-900">📎 ${esc(s.fileName || 'Lampiran Gambar')}</div></div>`
                        : s.fileUrl
                        ? `<div class="text-[11px]"><a href="${esc(s.fileUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold">📎 Buka Lampiran (${esc(s.fileName || 'Berkas')}) ↗</a></div>`
                        : s.optionType !== 'mengerjakan_ulang'
                        ? `<div class="text-[11px] font-bold text-amber-700">⚠️ Lampiran bukti belum diunggah siswa.</div>`
                        : ''
                    }
                    ${
                      s.retakeData && Array.isArray(s.retakeData.details)
                        ? `<div class="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 text-[11px] space-y-2">
                            <div class="font-extrabold text-indigo-950">📊 Hasil Pengerjaan Ulang (${s.retakeMode === 'omr_bubble' ? 'OMR Bubble 5×5' : 'Online'}): ${s.retakeData.correctCount} Benar • ${s.retakeData.partialCount} Parsial • ${s.retakeData.wrongCount} Salah (Skor Murni ${s.retakeData.rawScore})</div>
                            <div class="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                              ${s.retakeData.details.map((d, idx) => `
                                <div class="p-2 rounded-lg bg-white border border-indigo-100 space-y-0.5">
                                  <div class="flex items-center justify-between gap-2">
                                    <span class="font-bold text-slate-900">${idx + 1}. ${esc(d.text || d.code || d.questionId)}</span>
                                    <span class="shrink-0 px-2 py-0.5 rounded font-extrabold text-[10px] ${d.status === 'benar' ? 'bg-emerald-100 text-emerald-800' : d.status === 'parsial' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}">${esc(d.status)} (${d.points}/${d.maxPoints})</span>
                                  </div>
                                  <div class="text-[10.5px] text-slate-600">Jawaban Siswa: <strong>${esc((d.chosen || []).join(', ') || '(Kosong)')}</strong> • Kunci: <strong class="text-emerald-800">${esc((d.key || []).join(', '))}</strong></div>
                                </div>
                              `).join('')}
                            </div>
                          </div>`
                        : ''
                    }
                    ${s.aiFeedback ? `<div class="text-[11px] text-emerald-900 italic">💬 Umpan Balik: ${esc(s.aiFeedback)}</div>` : ''}

                    <div class="p-3 rounded-xl bg-slate-50/80 border border-slate-200 space-y-2">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="text-[10.5px] font-extrabold text-slate-600 mr-1">⚡ Feedback Cepat ${info('t_quick_feedback')}:</span>
                        ${QUICK_FEEDBACK_CHIPS.map((ch) => `<button type="button" data-trem-chip="${esc(s.id)}" data-chip-text="${esc(ch.text)}" class="px-2 py-1 rounded-lg bg-white hover:bg-amber-50 border border-slate-300 text-[10.5px] font-bold text-slate-700 transition">${esc(ch.label)}</button>`).join('')}
                      </div>
                      <textarea id="tRemFeedback_${esc(s.id)}" rows="2" placeholder="Catatan / alasan revisi untuk siswa (opsional)..." class="w-full p-2 rounded-lg border border-slate-300 bg-white text-xs">${esc(s.teacherFeedback || '')}</textarea>
                    </div>

                    <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button type="button" data-trem-revise="${esc(s.id)}" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold transition">
                        ↩ Kembalikan untuk Revisi Siswa
                      </button>
                      ${
                        s.targetScore !== '' && s.targetScore !== undefined
                          ? `<button type="button" data-trem-approve-target="${esc(s.id)}" data-target-val="${Number(s.targetScore)}" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold transition">
                              ✅ Setujui Target Siswa (${s.targetScore})
                            </button>`
                          : ''
                      }
                      <input type="number" min="0" max="98" id="tRemScore_${esc(s.id)}" value="${Math.min(98, Number(s.cappedScore || 75))}" class="w-20 px-2.5 py-1.5 rounded-xl border font-extrabold text-center" />
                      <button type="button" data-trem-save="${esc(s.id)}" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold transition">
                        ✓ Simpan Nilai Sesuai Guru
                      </button>
                    </div>
                  </div>
                `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    `;
  }

  function bindTeacherRemedialEvents(host) {
    if (!soState.tLoaded) { ensureTeacherLoaded(host, false).then(() => host.render()); return; }
    document.getElementById('tRemFilterKelas')?.addEventListener('change', (e) => {
      soState.tFilterKelas = e.target.value;
      host.render();
    });
    document.getElementById('tRemFilterStatus')?.addEventListener('change', (e) => {
      soState.tFilterRemStatus = e.target.value;
      host.render();
    });
    document.querySelectorAll('[data-trem-status-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soState.tFilterRemStatus = btn.getAttribute('data-trem-status-filter') || 'all';
        host.render();
      });
    });
    document.getElementById('tRemCheckAll')?.addEventListener('change', (e) => {
      const chk = e.target.checked;
      document.querySelectorAll('.tRemCheck').forEach((c) => { c.checked = chk; });
    });
    const runBulkApprove = async (mode) => {
      const list = (soState.tSubmissions || []).filter((s) =>
        (soState.tFilterKelas === 'all' || s.kelas === soState.tFilterKelas) &&
        (soState.tFilterRemStatus === 'all' || getRemedialStatusBucket(s.status) === soState.tFilterRemStatus)
      );
      const checkedIds = Array.from(document.querySelectorAll('.tRemCheck:checked')).map((c) => c.value);
      const targets = checkedIds.length ? list.filter((s) => checkedIds.includes(s.id)) : list;
      if (!targets.length) return host.showToast('Tidak ada pengajuan untuk di-approve.', 'warning');
      let customVal = null;
      if (mode === 'custom') {
        const raw = norm(document.getElementById('tRemBulkCustomScore')?.value || '');
        if (raw === '' || isNaN(Number(raw))) return host.showToast('Masukkan nilai kustom (0–98) terlebih dahulu.', 'warning');
        customVal = Math.max(0, Math.min(98, Number(raw)));
      }
      host.setLoader(true, 'Menyetujui Nilai Massal...', `Memproses ${targets.length} pengajuan.`);
      let okCnt = 0;
      for (const s of targets) {
        const sc = mode === 'custom'
          ? customVal
          : mode === 'target'
          ? (s.targetScore !== '' && s.targetScore !== undefined ? Number(s.targetScore) : Number(s.cappedScore || 75))
          : Number(s.cappedScore || s.rawAiScore || 75);
        const fb = norm(document.getElementById('tRemFeedback_' + s.id)?.value || '');
        const res = await window.LmsApi.callApi('t_overrideRemedial', { id: s.id, cappedScore: Math.max(0, Math.min(98, sc)), status: 'disetujui_guru', teacherFeedback: fb || undefined });
        if (res && res.ok) okCnt++;
      }
      host.setLoader(false);
      await ensureTeacherLoaded(host, true);
      if (host.onDataChanged) await host.onDataChanged();
      host.showToast(`${okCnt} pengajuan berhasil disetujui!`, 'success');
      host.render();
    };
    document.getElementById('btnTRemBulkAi')?.addEventListener('click', () => runBulkApprove('ai'));
    document.getElementById('btnTRemBulkTarget')?.addEventListener('click', () => runBulkApprove('target'));
    document.getElementById('btnTRemBulkCustom')?.addEventListener('click', () => runBulkApprove('custom'));
    document.querySelectorAll('[data-trem-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-trem-chip');
        const txt = btn.getAttribute('data-chip-text') || '';
        const ta = document.getElementById('tRemFeedback_' + id);
        if (ta) {
          ta.value = ta.value.trim() ? `${ta.value.trim()}\n${txt}` : txt;
          ta.focus();
        }
      });
    });
    document.querySelectorAll('[data-trem-revise]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-trem-revise');
        const fb = norm(document.getElementById('tRemFeedback_' + id)?.value || '') || 'Perlu perbaikan dan kelengkapan bukti tugas sesuai catatan guru.';
        const res = await window.LmsApi.callApi('t_overrideRemedial', {
          id,
          status: 'perlu_revisi',
          teacherFeedback: fb,
          note: fb
        });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengembalikan tugas.', 'error');
        await ensureTeacherLoaded(host, true);
        if (host.onDataChanged) await host.onDataChanged();
        host.showToast('Tugas dikembalikan ke siswa untuk diperbaiki!', 'info');
        host.render();
      });
    });
    document.querySelectorAll('[data-trem-approve-target]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-trem-approve-target');
        const targetVal = Number(btn.getAttribute('data-target-val') || 75);
        const fb = norm(document.getElementById('tRemFeedback_' + id)?.value || '');
        const res = await window.LmsApi.callApi('t_overrideRemedial', {
          id,
          cappedScore: targetVal,
          status: 'disetujui_guru',
          teacherFeedback: fb || undefined
        });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyetujui target.', 'error');
        await ensureTeacherLoaded(host, true);
        if (host.onDataChanged) await host.onDataChanged();
        host.showToast(`Target nilai siswa (${targetVal}) disetujui!`, 'success');
        host.render();
      });
    });
    document.querySelectorAll('[data-trem-save]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-trem-save');
        const scoreVal = Number(document.getElementById('tRemScore_' + id)?.value || 75);
        const fb = norm(document.getElementById('tRemFeedback_' + id)?.value || '');
        const res = await window.LmsApi.callApi('t_overrideRemedial', {
          id,
          cappedScore: scoreVal,
          status: 'disetujui_guru',
          teacherFeedback: fb || undefined
        });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan.', 'error');
        await ensureTeacherLoaded(host, true);
        if (host.onDataChanged) await host.onDataChanged();
        host.showToast(`Nilai remedial/pengayaan diperbarui menjadi ${scoreVal}!`, 'success');
        host.render();
      });
    });
  }

  window.StudentOutcomes = {
    reset,
    ensureStudentLoaded,
    selectExam,
    setTeacherFilters,
    getStudentNotifications,
    renderStudentExamsTab,
    bindStudentExamsEvents,
    renderStudentRaporTab,
    bindStudentRaporEvents,
    renderTeacherRaporTab,
    bindTeacherRaporEvents,
    renderTeacherRemedialTab,
    bindTeacherRemedialEvents
  };
})();
