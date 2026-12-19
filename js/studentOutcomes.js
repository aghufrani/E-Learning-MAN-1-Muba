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
    raporConfig: { wModul: 40, wUlangan: 35, wUas: 25, remedialMaxCap: 78, pengayaanMaxCap: 95, pengayaanMaxBonus: 5, kktp: 75 },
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
      if (res.raporConfig) soState.raporConfig = res.raporConfig;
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
      if (res.raporConfig) soState.raporConfig = res.raporConfig;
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
                  <div class="grid grid-cols-2 gap-2.5">
                    <div>
                      <label class="block font-bold text-slate-700 mb-1">Jenis Pengajuan</label>
                      <select id="soRemMode" name="mode" class="w-full px-3 py-2 rounded-xl border font-bold">
                        <option value="remedial" ${soState.remMode === 'remedial' ? 'selected' : ''}>🔧 Remedial (Maks Nilai ${cfg.remedialMaxCap})</option>
                        <option value="pengayaan" ${soState.remMode === 'pengayaan' ? 'selected' : ''}>🌟 Pengayaan (+Maks ${cfg.pengayaanMaxBonus}, Maks ${cfg.pengayaanMaxCap})</option>
                      </select>
                    </div>
                    <div>
                      <label class="block font-bold text-slate-700 mb-1">Pilihan Tugas</label>
                      <select id="soRemOption" name="optionType" class="w-full px-3 py-2 rounded-xl border font-bold">
                        ${OPTIONS.map((o) => `<option value="${o.id}" ${soState.remOption === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                      </select>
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
                        <div class="text-slate-700">Skor AI: <strong>${activeRes.remedial.rawAiScore}</strong> → Nilai Diakui (Setelah Batas): <strong class="text-emerald-800 text-sm">${activeRes.remedial.cappedScore}</strong></div>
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
  function computeRaporForecastForStudent(student, progressList, omrScans, remedialList, cfg) {
    const myProg = (progressList || []).filter((p) => p.siswaId === student.id && p.totalScore != null);
    const avgModul = myProg.length ? Math.round(myProg.reduce((a, p) => a + Number(p.totalScore || 0), 0) / myProg.length) : 0;

    const myScans = (omrScans || []).filter((s) => s.siswaId === student.id || (norm(s.kelas).toUpperCase() === norm(student.kelas).toUpperCase() && norm(s.studentName).toUpperCase() === norm(student.nama).toUpperCase()));
    const scanScores = myScans.map((s) => {
      const rem = (remedialList || []).find((r) => r.siswaId === student.id && r.examId === s.examId);
      return rem ? Math.max(Number(s.totalScore || 0), Number(rem.finalExamScore || 0)) : Number(s.totalScore || 0);
    });
    const avgUlangan = scanScores.length ? Math.round(scanScores.reduce((a, b) => a + b, 0) / scanScores.length) : avgModul;
    const uasScore = scanScores.length ? scanScores[scanScores.length - 1] : avgModul;

    const totalW = Math.max(1, Number(cfg.wModul || 40) + Number(cfg.wUlangan || 35) + Number(cfg.wUas || 25));
    const raporEst = Math.round((avgModul * cfg.wModul + avgUlangan * cfg.wUlangan + uasScore * cfg.wUas) / totalW);
    return { avgModul, avgUlangan, uasScore, raporEst };
  }

  function renderStudentRaporTab(host) {
    const cfg = soState.raporConfig;
    const u = host.user || {};
    const myProg = (host.progress || []).filter((p) => p.totalScore != null);
    const avgModul = myProg.length ? Math.round(myProg.reduce((a, p) => a + Number(p.totalScore || 0), 0) / myProg.length) : 0;
    const scanScores = (soState.results || []).map((r) => (r.remedial ? r.remedial.finalExamScore : r.totalScore));
    const avgUlangan = scanScores.length ? Math.round(scanScores.reduce((a, b) => a + b, 0) / scanScores.length) : avgModul;
    const uasScore = scanScores.length ? scanScores[scanScores.length - 1] : avgModul;
    const totalW = Math.max(1, cfg.wModul + cfg.wUlangan + cfg.wUas);
    const raporEst = Math.round((avgModul * cfg.wModul + avgUlangan * cfg.wUlangan + uasScore * cfg.wUas) / totalW);

    return `
      <div class="space-y-5 text-xs">
        <div class="bg-gradient-to-r from-indigo-900 to-emerald-900 text-white rounded-2xl p-6 shadow-sm">
          <div class="text-[11px] font-extrabold uppercase tracking-wider text-indigo-200">🎓 Perkiraan Output Nilai Akhir Rapor</div>
          <h3 class="text-xl font-extrabold mt-1">${esc(u.nama || 'Siswa')} (${esc(u.kelas || '-')})</h3>
          <p class="text-xs text-indigo-100 mt-1">Dihitung otomatis dari gabungan nilai Modul, Ulangan Harian (termasuk Remedial/Pengayaan), dan Ujian Akhir sesuai bobot Guru Mapel.</p>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Rata-Rata Modul (${cfg.wModul}%)</div>
            <div class="text-3xl font-extrabold text-slate-900 mt-1">${avgModul}</div>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Rata-Rata Ulangan (${cfg.wUlangan}%)</div>
            <div class="text-3xl font-extrabold text-blue-700 mt-1">${avgUlangan}</div>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Ujian Akhir (${cfg.wUas}%)</div>
            <div class="text-3xl font-extrabold text-indigo-700 mt-1">${uasScore}</div>
          </div>
          <div class="bg-white p-5 rounded-2xl border-2 border-emerald-400 bg-emerald-50/40 shadow-sm">
            <div class="text-emerald-800 font-extrabold">Perkiraan Nilai Rapor</div>
            <div class="text-3xl font-extrabold text-emerald-700 mt-1">${raporEst}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderTeacherRaporTab(host) {
    if (!soState.tLoaded) {
      return `<div class="bg-white rounded-2xl border p-10 text-center text-xs font-bold text-emerald-800">Memuat Pengaturan Bobot Rapor &amp; Data Remedial...</div>`;
    }
    const cfg = soState.raporConfig;
    const omrScans = (window.OmrUi && window.OmrUi.getState && window.OmrUi.getState().scans) || [];
    const students = (host.students || []).filter((s) => s.jenis !== 'uji_coba' && (soState.tFilterKelas === 'all' || s.kelas === soState.tFilterKelas)).slice(0, 120);
    const classes = Array.from(new Set((host.students || []).filter((s) => s.jenis !== 'uji_coba' && s.kelas).map((s) => s.kelas))).sort();

    return `
      <div class="space-y-5 text-xs">
        <!-- Pengaturan Bobot Rapor & Batas Remedial/Pengayaan -->
        <form id="formTeacherRaporCfg" class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
            <div>
              <h4 class="text-sm font-extrabold text-slate-900">⚖️ Pengaturan Bobot Nilai Rapor &amp; Batas Maksimal Remedial/Pengayaan</h4>
              <p class="text-[11px] text-slate-500">Atur agar siswa yang bersungguh-sungguh sejak awal mendapat nilai lebih tinggi daripada yang menunggu remedial di akhir.</p>
            </div>
            <button type="submit" class="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">💾 Simpan Pengaturan</button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div><label class="block font-bold text-slate-600 mb-1">Bobot Modul (%)</label><input type="number" name="wModul" value="${cfg.wModul}" class="w-full px-2.5 py-2 rounded-xl border font-extrabold text-center" /></div>
            <div><label class="block font-bold text-slate-600 mb-1">Bobot Ulangan (%)</label><input type="number" name="wUlangan" value="${cfg.wUlangan}" class="w-full px-2.5 py-2 rounded-xl border font-extrabold text-center" /></div>
            <div><label class="block font-bold text-slate-600 mb-1">Bobot UAS (%)</label><input type="number" name="wUas" value="${cfg.wUas}" class="w-full px-2.5 py-2 rounded-xl border font-extrabold text-center" /></div>
            <div><label class="block font-bold text-amber-800 mb-1">Maks Remedial</label><input type="number" name="remedialMaxCap" value="${cfg.remedialMaxCap}" class="w-full px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50/40 font-extrabold text-center" /></div>
            <div><label class="block font-bold text-indigo-800 mb-1">Bonus Pengayaan</label><input type="number" name="pengayaanMaxBonus" value="${cfg.pengayaanMaxBonus}" class="w-full px-2.5 py-2 rounded-xl border border-indigo-300 bg-indigo-50/40 font-extrabold text-center" /></div>
            <div><label class="block font-bold text-indigo-800 mb-1">Maks Pengayaan</label><input type="number" name="pengayaanMaxCap" value="${cfg.pengayaanMaxCap}" class="w-full px-2.5 py-2 rounded-xl border border-indigo-300 bg-indigo-50/40 font-extrabold text-center" /></div>
            <div><label class="block font-bold text-emerald-800 mb-1">KKTP</label><input type="number" name="kktp" value="${cfg.kktp}" class="w-full px-2.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50/40 font-extrabold text-center" /></div>
          </div>
        </form>

        <!-- Tabel Perkiraan Nilai Rapor Siswa -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="p-4 border-b flex flex-wrap items-center justify-between gap-2">
            <h4 class="text-sm font-extrabold text-slate-900">🎓 Rekap Perkiraan Nilai Akhir Rapor Siswa (${students.length})</h4>
            <select id="trFilterKelas" class="px-3 py-1.5 rounded-xl border font-bold">
              <option value="all">Semua Kelas</option>
              ${classes.map((k) => `<option value="${esc(k)}" ${soState.tFilterKelas === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
            </select>
          </div>
          <div class="overflow-x-auto max-h-96">
            <table class="w-full text-left border-collapse">
              <thead class="bg-slate-50 border-b sticky top-0 text-[10.5px] font-extrabold uppercase text-slate-500">
                <tr><th class="py-2.5 px-4">Nama Siswa</th><th class="py-2.5 px-3">Kelas</th><th class="py-2.5 px-3 text-center">Modul</th><th class="py-2.5 px-3 text-center">Ulangan</th><th class="py-2.5 px-3 text-center">UAS</th><th class="py-2.5 px-4 text-center">Perkiraan Rapor</th></tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${students.map((st) => {
                  const f = computeRaporForecastForStudent(st, host.progress, omrScans, soState.tSubmissions, cfg);
                  return `<tr class="hover:bg-slate-50"><td class="py-2.5 px-4 font-bold text-slate-900">${esc(st.nama)}</td><td class="py-2.5 px-3 font-bold">${esc(st.kelas)}</td><td class="py-2.5 px-3 text-center">${f.avgModul}</td><td class="py-2.5 px-3 text-center">${f.avgUlangan}</td><td class="py-2.5 px-3 text-center">${f.uasScore}</td><td class="py-2.5 px-4 text-center font-extrabold text-sm ${f.raporEst >= cfg.kktp ? 'text-emerald-700' : 'text-amber-700'}">${f.raporEst}</td></tr>`;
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
    document.getElementById('formTeacherRaporCfg')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await window.LmsApi.callApi('t_saveRaporConfig', {
        raporConfig: {
          wModul: Number(fd.get('wModul') || 40),
          wUlangan: Number(fd.get('wUlangan') || 35),
          wUas: Number(fd.get('wUas') || 25),
          remedialMaxCap: Number(fd.get('remedialMaxCap') || 78),
          pengayaanMaxBonus: Number(fd.get('pengayaanMaxBonus') || 5),
          pengayaanMaxCap: Number(fd.get('pengayaanMaxCap') || 95),
          kktp: Number(fd.get('kktp') || 75)
        }
      });
      if (res && res.ok) {
        soState.raporConfig = res.raporConfig;
        host.showToast('Pengaturan bobot rapor & batas remedial tersimpan!', 'success');
        host.render();
      }
    });
  }

  window.StudentOutcomes = {
    renderStudentExamsTab,
    bindStudentExamsEvents,
    renderStudentRaporTab,
    bindStudentRaporEvents,
    renderTeacherRaporTab,
    bindTeacherRaporEvents
  };
})();
