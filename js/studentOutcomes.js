/**
 * STUDENT OUTCOMES & RAPOR FORECAST v1.0 — MAN 1 MUSI BANYUASIN
 * 1. Hasil Ulangan Siswa (hanya menampilkan soal yang dijawab salah tanpa kunci, kode, maupun jawaban siswa)
 * 2. Pengajuan Remedial / Pengayaan Online (6 pilihan tugas + penilaian otomatis AI + batas maksimal nilai adil)
 * 3. Tab Perkiraan Nilai Akhir Rapor (Siswa & Guru) dengan bobot & batas remedial yang dapat disesuaikan guru
 */
(function () {
  const soState = {
    stuLoaded: false,
    results: [],
    remedialSubmissions: [],
    myUasScore: null,
    uasScores: {},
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
    // Teacher state
    tLoaded: false,
    tSubmissions: [],
    tFilterKelas: 'all'
  };

  const OPTIONS = [
    { id: 'mengerjakan_ulang', label: '📝 Mengerjakan Ulang Soal Ulangan', hint: 'Tuliskan kembali analisis & jawaban perbaikan Anda untuk soal-soal yang masih keliru.' },
    { id: 'poster', label: '🎨 Membuat Poster Materi & Menjelaskannya', hint: 'Unggah poster materi yang telah dibuat lalu tuliskan penjelasan makna dan dalilnya.' },
    { id: 'buat_soal', label: '✍️ Membuat Soal Baru & Pembahasannya', hint: 'Susun 3–5 soal HOTS beserta pembahasan lengkap dengan bahasa Anda sendiri.' },
    { id: 'video', label: '🎬 Membuat Project Video Pembelajaran', hint: 'Sertakan tautan/nama video project Anda dan tuliskan ringkasan materi yang disampaikan.' },
    { id: 'infaq', label: '🕌 Infaq ke Masjid / Madrasah + Refleksi', hint: 'Unggah bukti infaq/sedekah ke masjid/madrasah dan tuliskan refleksi keikhlasan & kepedulian sosial.' },
    { id: 'lainnya', label: '✨ Opsi Lainnya (Sesuai Kesepakatan)', hint: 'Jelaskan bentuk tugas remedial/pengayaan pilihan Anda beserta bukti pelaksanaannya.' }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }

  async function ensureStudentLoaded(host, force) {
    if (soState.stuLoaded && !force) return;
    const res = await window.LmsApi.callApi('myOmrResults', {});
    if (res && res.ok) {
      soState.results = res.results || [];
      soState.remedialSubmissions = res.remedialSubmissions || [];
      if (res.raporConfig) soState.raporConfig = { ...soState.raporConfig, ...res.raporConfig };
      soState.myUasScore = res.myUasScore !== undefined && res.myUasScore !== null && res.myUasScore !== '' ? Number(res.myUasScore) : null;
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
      soState.tLoaded = true;
    }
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
          <h3 class="text-base sm:text-lg font-extrabold">Hasil Ulangan Harian &amp; Pengajuan Remedial / Pengayaan Online</h3>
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
                    <h4 class="text-sm font-extrabold text-slate-900">📋 Hasil Ulangan Anda (${soState.results.length})</h4>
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
                        <div class="font-extrabold text-slate-800">🔍 Soal yang Perlu Anda Pelajari Kembali (Tanpa Kunci &amp; Kode):</div>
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
                  <h4 class="text-sm font-extrabold text-slate-900">🚀 Ajukan &amp; Kirim Tugas Remedial / Pengayaan Online</h4>
                  <p class="text-[11px] text-slate-500 mt-0.5">Pilih jenis kegiatan di bawah ini untuk memperbaiki atau menambah nilai Anda. Penilaian dilakukan otomatis oleh sistem AI.</p>
                </div>

                <form id="formSoRemedial" class="space-y-3">
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label class="block font-bold text-slate-700 mb-1">Jenis Pengajuan</label>
                      <select id="soRemMode" name="mode" class="w-full px-3 py-2 rounded-xl border font-bold">
                        <option value="remedial" ${soState.remMode === 'remedial' ? 'selected' : ''}>🔧 Remedial (Maks ${cfg.remedialMaxCap})</option>
                        <option value="pengayaan" ${soState.remMode === 'pengayaan' ? 'selected' : ''}>🌟 Pengayaan (Maks ${cfg.pengayaanMaxCap})</option>
                      </select>
                    </div>
                    <div>
                      <label class="block font-bold text-slate-700 mb-1">Pilihan Tugas</label>
                      <select id="soRemOption" name="optionType" class="w-full px-3 py-2 rounded-xl border font-bold">
                        ${OPTIONS.map((o) => `<option value="${o.id}" ${soState.remOption === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block font-bold text-emerald-800 mb-1">🎯 Target Nilai Anda (Maks 98)</label>
                      <input type="number" name="targetScore" min="0" max="98" value="${Math.min(98, soState.remMode === 'remedial' ? cfg.remedialMaxCap : Math.min(cfg.pengayaanMaxCap, (activeRes ? activeRes.totalScore : 80) + cfg.pengayaanMaxBonus))}" required class="w-full px-3 py-2 rounded-xl border-2 border-emerald-300 bg-emerald-50/40 font-extrabold text-center text-emerald-950" />
                    </div>
                  </div>

                  <div class="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-indigo-950 font-semibold">
                    💡 ${esc(optObj.hint)}
                  </div>

                  <div>
                    <label class="block font-bold text-slate-700 mb-1">Penjelasan / Jawaban / Refleksi Tugas Anda *</label>
                    <textarea name="submissionText" rows="5" required placeholder="Tuliskan penjelasan lengkap, jawaban perbaikan, tautan video, atau refleksi kegiatan Anda dengan bahasa sendiri..." class="w-full p-3 rounded-xl border border-slate-300"></textarea>
                  </div>

                  <div>
                    <label class="block font-bold text-slate-700 mb-1">Lampirkan Bukti Foto / Poster / Dokumen (Opsional)</label>
                    <input type="file" id="soRemFile" accept="image/*,.pdf,.doc,.docx" class="w-full text-xs" />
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
  function calculateRaporFromComponents(avgModul, avgUlangan, uasScore, cfg) {
    const fMode = cfg.formulaMode || 'adaptive_best';
    const hMode = cfg.harianMode || 'max';
    const wHigher = Number(cfg.wHigher ?? 60);
    const wLower = Number(cfg.wLower ?? 40);

    let nilaiHarian = avgModul;
    let harianSource = 'Modul';
    if (hMode === 'max') {
      if (avgUlangan > avgModul) {
        nilaiHarian = avgUlangan;
        harianSource = 'Ulangan Harian';
      } else if (avgModul > avgUlangan) {
        nilaiHarian = avgModul;
        harianSource = 'Modul LMS';
      } else {
        nilaiHarian = avgModul;
        harianSource = 'Seimbang (Modul = Ulangan)';
      }
    } else if (hMode === 'avg') {
      nilaiHarian = Math.round((avgModul + avgUlangan) / 2);
      harianSource = 'Rata-Rata Modul & Ulangan';
    } else if (hMode === 'ulangan_only') {
      nilaiHarian = avgUlangan;
      harianSource = 'Ulangan Harian';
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

  function computeRaporForecastForStudent(student, progressList, omrScans, remedialList, cfg, uasScoresMap) {
    const myProg = (progressList || []).filter((p) => p.siswaId === student.id && p.totalScore != null);
    const avgModul = myProg.length ? Math.round(myProg.reduce((a, p) => a + Number(p.totalScore || 0), 0) / myProg.length) : 0;

    const myScans = (omrScans || []).filter((s) => s.siswaId === student.id || (norm(s.kelas).toUpperCase() === norm(student.kelas).toUpperCase() && norm(s.studentName).toUpperCase() === norm(student.nama).toUpperCase()));
    const scanScores = myScans.map((s) => {
      const rem = (remedialList || []).find((r) => r.siswaId === student.id && r.examId === s.examId);
      return rem ? Math.max(Number(s.totalScore || 0), Number(rem.finalExamScore || 0)) : Number(s.totalScore || 0);
    });
    const avgUlangan = scanScores.length ? Math.round(scanScores.reduce((a, b) => a + b, 0) / scanScores.length) : 0;
    const rawUas = uasScoresMap && uasScoresMap[student.id] !== undefined && uasScoresMap[student.id] !== '' ? Number(uasScoresMap[student.id]) : null;

    return calculateRaporFromComponents(avgModul, avgUlangan, rawUas, cfg);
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
    const calc = calculateRaporFromComponents(avgModul, avgUlangan, uasScore, cfg);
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
                ? `Sistem penilaian fleksibel aktif: Anda dapat memaksimalkan <strong>Modul LMS</strong> atau <strong>Ulangan Harian</strong>. Nilai Harian diambil dari <strong>${cfg.harianMode === 'max' ? 'nilai tertinggi antara Modul dan Ulangan Harian' : esc(calc.harianSource)}</strong>, lalu digabung dengan UAS memakai bobot <strong>${cfg.wHigher ?? 60}% nilai lebih tinggi + ${cfg.wLower ?? 40}% nilai lebih rendah</strong>.`
                : `Dihitung otomatis dari gabungan nilai Modul (${cfg.wModul}%), Ulangan Harian (${cfg.wUlangan}%), dan Ujian Akhir (${cfg.wUas}%) sesuai bobot Guru Mapel.`
            }
          </p>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div class="bg-white p-4 rounded-2xl border ${isAdaptive && cfg.harianMode === 'max' && calc.avgModul >= calc.avgUlangan ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'} shadow-sm">
            <div class="text-slate-500 font-semibold">Rata-Rata Modul</div>
            <div class="text-3xl font-extrabold text-slate-900 mt-1">${calc.avgModul}</div>
            ${isAdaptive && cfg.harianMode === 'max' && calc.avgModul >= calc.avgUlangan ? '<div class="text-[10px] font-extrabold text-emerald-700 mt-1">★ Dipilih sebagai Nilai Harian</div>' : ''}
          </div>
          <div class="bg-white p-4 rounded-2xl border ${isAdaptive && cfg.harianMode === 'max' && calc.avgUlangan > calc.avgModul ? 'border-blue-400 ring-1 ring-blue-200' : 'border-slate-200'} shadow-sm">
            <div class="text-slate-500 font-semibold">Rata-Rata Ulangan</div>
            <div class="text-3xl font-extrabold text-blue-700 mt-1">${calc.avgUlangan}</div>
            ${isAdaptive && cfg.harianMode === 'max' && calc.avgUlangan > calc.avgModul ? '<div class="text-[10px] font-extrabold text-blue-700 mt-1">★ Dipilih sebagai Nilai Harian</div>' : ''}
          </div>
          <div class="bg-white p-4 rounded-2xl border border-teal-200 bg-teal-50/40 shadow-sm">
            <div class="text-teal-800 font-bold">Nilai Harian Akhir</div>
            <div class="text-3xl font-extrabold text-teal-800 mt-1">${calc.nilaiHarian}</div>
            <div class="text-[10px] font-semibold text-teal-700 mt-1">Sumber: ${esc(calc.harianSource)}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Nilai UAS</div>
            <div class="text-3xl font-extrabold ${calc.hasUas ? 'text-indigo-700' : 'text-slate-300'} mt-1">${calc.hasUas ? calc.uasScore : '—'}</div>
            <div class="text-[10px] text-slate-500 mt-1">${calc.hasUas ? 'Ujian Akhir Semester' : 'Belum dilaksanakan / diinput'}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50/50 shadow-sm col-span-2 lg:col-span-1">
            <div class="text-emerald-900 font-extrabold">Perkiraan Rapor</div>
            <div class="text-3xl font-extrabold text-emerald-700 mt-1">${calc.raporEst}</div>
            <div class="text-[10px] font-bold ${calc.raporEst >= cfg.kktp ? 'text-emerald-700' : 'text-amber-700'} mt-1">${calc.raporEst >= cfg.kktp ? `✓ Tuntas (≥ KKTP ${cfg.kktp})` : `Perlu Ditingkatkan (< ${cfg.kktp})`}</div>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
          <h4 class="text-sm font-extrabold text-slate-900">📐 Rincian Perhitungan Nilai Rapor Anda</h4>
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
              <h4 class="text-sm font-extrabold text-slate-900">⚖️ Pengaturan Rumus Nilai Rapor &amp; Batas Remedial/Pengayaan</h4>
              <p class="text-[11px] text-slate-500">Pilih skema adaptif (siswa bisa fokus di Modul atau Ulangan Harian, lalu 60% nilai tertinggi + 40% nilai terendah antara Harian &amp; UAS) atau bobot tetap.</p>
            </div>
            <button type="submit" class="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">💾 Simpan Pengaturan</button>
          </div>

          <!-- Pilihan Mode Rumus & Sumber Nilai Harian -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200">
            <div>
              <label class="block font-extrabold text-indigo-950 mb-1">Mode Rumus Nilai Akhir Rapor</label>
              <select id="trFormulaMode" name="formulaMode" class="w-full px-3 py-2 rounded-xl border border-indigo-300 bg-white font-extrabold text-slate-900">
                <option value="adaptive_best" ${isAdaptive ? 'selected' : ''}>🎯 Adaptif (Nilai Harian Terbaik + Bobot Tertinggi/Terendah Harian vs UAS)</option>
                <option value="weighted_classic" ${!isAdaptive ? 'selected' : ''}>📊 Bobot Tetap Klasik (Modul % + Ulangan % + UAS %)</option>
              </select>
            </div>
            <div>
              <label class="block font-extrabold text-indigo-950 mb-1">Penentuan Nilai Harian (Fokus Siswa)</label>
              <select name="harianMode" class="w-full px-3 py-2 rounded-xl border border-indigo-300 bg-white font-bold text-slate-900">
                <option value="max" ${(cfg.harianMode || 'max') === 'max' ? 'selected' : ''}>🏆 Mana Lebih Tinggi antara Modul LMS vs Ulangan Harian</option>
                <option value="avg" ${cfg.harianMode === 'avg' ? 'selected' : ''}>⚖️ Rata-Rata Modul LMS &amp; Ulangan Harian</option>
                <option value="modul_only" ${cfg.harianMode === 'modul_only' ? 'selected' : ''}>📘 Hanya Nilai Modul LMS</option>
                <option value="ulangan_only" ${cfg.harianMode === 'ulangan_only' ? 'selected' : ''}>📝 Hanya Nilai Ulangan Harian</option>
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
                  <th class="py-2.5 px-3 text-center">Nilai Harian</th>
                  <th class="py-2.5 px-3 text-center">Nilai UAS (Input)</th>
                  <th class="py-2.5 px-4 text-center">Perkiraan Rapor</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${students.map((st) => {
                  const f = computeRaporForecastForStudent(st, host.progress, omrScans, soState.tSubmissions, cfg, soState.uasScores);
                  return `<tr class="hover:bg-slate-50">
                    <td class="py-2.5 px-4 font-bold text-slate-900">${esc(st.nama)}</td>
                    <td class="py-2.5 px-3 font-bold">${esc(st.kelas)}</td>
                    <td class="py-2.5 px-3 text-center">${f.avgModul}</td>
                    <td class="py-2.5 px-3 text-center">${f.avgUlangan}</td>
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
    document.getElementById('formSoRemedial')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const activeRes = soState.results.find((r) => r.examId === soState.selectedExamId) || soState.results[0];
      if (!activeRes) return;
      const optObj = OPTIONS.find((o) => o.id === fd.get('optionType')) || OPTIONS[0];
      const fEl = document.getElementById('soRemFile');
      const fileName = fEl && fEl.files && fEl.files[0] ? fEl.files[0].name : '';
      host.setLoader(true, 'Menilai Tugas dengan AI...', 'Menghitung skor sesuai rubrik & batas keadilan remedial.');
      const res = await window.LmsApi.callApi('submitRemedialTask', {
        examId: activeRes.examId,
        examTitle: activeRes.examTitle,
        originalScore: activeRes.totalScore,
        mode: fd.get('mode'),
        optionType: fd.get('optionType'),
        optionLabel: optObj.label,
        targetScore: fd.get('targetScore') !== null && fd.get('targetScore') !== '' ? Number(fd.get('targetScore')) : '',
        submissionText: fd.get('submissionText'),
        fileName
      });
      host.setLoader(false);
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengirim tugas.', 'error');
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
    const list = (soState.tSubmissions || []).filter((s) => soState.tFilterKelas === 'all' || s.kelas === soState.tFilterKelas);
    const classes = Array.from(new Set((soState.tSubmissions || []).map((s) => s.kelas).filter(Boolean))).sort();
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
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Total Pengajuan</div>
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

        ${
          list.length === 0
            ? `<div class="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-400">Belum ada pengajuan remedial atau pengayaan online dari siswa.</div>`
            : `<div class="space-y-3">
                ${list
                  .map(
                    (s) => `
                  <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="px-2.5 py-0.5 rounded-full font-extrabold text-[10.5px] ${s.mode === 'pengayaan' ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-900'}">${s.mode === 'pengayaan' ? '🌟 PENGAYAAN' : '🔧 REMEDIAL'}</span>
                          <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10.5px]">${esc(s.optionLabel || s.optionType)}</span>
                          <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px]">${esc(s.status || 'dinilai_ai')}</span>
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
                    ${s.aiFeedback ? `<div class="text-[11px] text-emerald-900 italic">💬 Umpan Balik: ${esc(s.aiFeedback)}</div>` : ''}

                    <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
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
                `
                  )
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
    document.querySelectorAll('[data-trem-approve-target]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-trem-approve-target');
        const targetVal = Number(btn.getAttribute('data-target-val') || 75);
        const res = await window.LmsApi.callApi('t_overrideRemedial', {
          id,
          cappedScore: targetVal,
          status: 'disetujui_guru'
        });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyetujui target.', 'error');
        await ensureTeacherLoaded(host, true);
        host.showToast(`Target nilai siswa (${targetVal}) disetujui!`, 'success');
        host.render();
      });
    });
    document.querySelectorAll('[data-trem-save]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-trem-save');
        const scoreVal = Number(document.getElementById('tRemScore_' + id)?.value || 75);
        const res = await window.LmsApi.callApi('t_overrideRemedial', {
          id,
          cappedScore: scoreVal,
          status: 'disetujui_guru'
        });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan.', 'error');
        await ensureTeacherLoaded(host, true);
        host.showToast(`Nilai remedial/pengayaan diperbarui menjadi ${scoreVal}!`, 'success');
        host.render();
      });
    });
  }

  window.StudentOutcomes = {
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
