/**
 * PENILAIAN SEBAYA, STUDIO PRESENTASI & KELOMPOK CERDAS v1.0 — MAN 1 MUSI BANYUASIN
 * Implementasi Kurikulum Merdeka Berbasis Cinta (KBC) & Diferensiasi Pembelajaran:
 * 1. Galeri Karya & Penilaian Sebaya Fleksibel (audiens, penilai, aktif/nonaktif, rubrik sistem/mandiri, skor komentar/manual, deteksi bias).
 * 2. Studio Persiapan Presentasi Dipandu LMS (atau Bebas) + Tugas Relevan untuk Audiens/Kelompok Tertentu.
 * 3. Pembentukan Kelompok Manual & Kelompok Acak Cerdas Berbasis Form Wawancara Kepribadian + Approval Guru.
 * 4. Monitoring Real-Time Guru, Mediasi/Override Nilai & Export Rekap Excel (.XLSX) ala Daftar Nilai.
 */
(function () {
  const SYSTEM_RUBRIC = [
    {
      id: 'rg1',
      scope: 'group',
      name: 'Penguasaan, Kejelasan Materi & Dalil Kelompok',
      weight: 40,
      desc4: 'Penjelasan tim sangat runtut, mudah dipahami audiens, disertai dalil sahih & contoh nyata tanpa membaca teks.',
      desc3: 'Cukup jelas & runtut, tim menguasai konsep utama dengan sedikit melihat catatan.',
      desc2: 'Kurang runtut atau masih terlalu terpaku membaca slide sehingga sulit dipahami.',
      desc1: 'Tim tidak menguasai materi dan penjelasan tidak dapat dipahami audiens.'
    },
    {
      id: 'rg2',
      scope: 'group',
      name: 'Kreativitas Media / LKPD & Joyful Learning',
      weight: 30,
      desc4: 'Media/LKPD kelompok sangat menarik, kreatif, interaktif, dan membangkitkan antusiasme audiens.',
      desc3: 'Media/LKPD rapi dan cukup membantu pemahaman audiens.',
      desc2: 'Media seadanya/padat teks, kurang melibatkan audiens.',
      desc1: 'Tidak menyiapkan media/LKPD atau metode penyampaian yang memadai.'
    },
    {
      id: 'rg3',
      scope: 'group',
      name: 'Kekompakan Tim & Pengelolaan Tanya Jawab',
      weight: 30,
      desc4: 'Alur transisi antar anggota sangat kompak, tepat waktu, serta menjawab pertanyaan audiens dengan santun & tepat.',
      desc3: 'Tim cukup kompak dan mampu menjawab sebagian besar pertanyaan audiens.',
      desc2: 'Tim kurang terkoordinasi atau kesulitan mengelola sesi tanya jawab.',
      desc1: 'Tidak ada koordinasi tim dan pertanyaan audiens tidak ditanggapi.'
    },
    {
      id: 'ri1',
      scope: 'individual',
      name: 'Kontribusi Nyata Sesuai Peran Individu (Anti Free-Rider • Al-Hasīb)',
      weight: 55,
      desc4: '[93–98] Solutif & Motor Penggerak: menuntaskan perannya secara penuh sejak persiapan LKPD hingga sigap membantu tim saat tampil.',
      desc3: '[85–92] Aktif & Kolaboratif: menjalankan perannya dengan baik & ikut aktif saat tanya jawab.',
      desc2: '[75–84] Minimalis: hadir tapi kontribusi minim atau hanya membaca bagian pendek.',
      desc1: '[0–74] Pasif Total: tidak berkontribusi menyusun materi dan diam saat sesi berlangsung.'
    },
    {
      id: 'ri2',
      scope: 'individual',
      name: 'Kejelasan Penyampaian, Sikap & Adab Panca Cinta Individu',
      weight: 45,
      desc4: 'Suara jelas, percaya diri, menghargai perbedaan pendapat (tasamuh), dan menunjukkan adab penuh cinta.',
      desc3: 'Penyampaian cukup jelas, sopan, dan kooperatif terhadap audiens.',
      desc2: 'Suara kurang jelas/ragu-ragu atau kurang komunikatif saat berinteraksi.',
      desc1: 'Tidak mau berbicara/berpartisipasi atau bersikap kurang santun.'
    }
  ];

  const SYSTEM_AUDIENCE_RUBRIC = [
    {
      id: 'ra1',
      scope: 'audience',
      name: 'Pemahaman Materi & Ketepatan Jawaban Tugas Audiens',
      weight: 35,
      desc4: 'Jawaban tugas audiens sangat tepat, memakai bahasa sendiri, lengkap dengan dalil/contoh relevan dari pemaparan.',
      desc3: 'Jawaban tepat dan mencakup inti materi yang dipresentasikan dengan cukup jelas.',
      desc2: 'Jawaban masih terlalu singkat/umum atau kurang nyambung dengan inti materi.',
      desc1: 'Tidak mengerjakan tugas audiens atau jawaban tidak relevan / asal-asalan.'
    },
    {
      id: 'ra2',
      scope: 'audience',
      name: 'Keaktifan Bertanya, Menanggapi & Diskusi Sehat',
      weight: 25,
      desc4: 'Aktif mengajukan pertanyaan kritis, memberi tanggapan membangun, atau ikut menjawab tantangan kuis.',
      desc3: 'Sesekali menanggapi atau ikut berpartisipasi aktif saat diskusi berlangsung.',
      desc2: 'Hanya menyimak pasif tanpa memberi pertanyaan maupun tanggapan.',
      desc1: 'Tidak fokus, mengobrol sendiri, atau mengganggu jalannya diskusi.'
    },
    {
      id: 'ra3',
      scope: 'audience',
      name: 'Kedalaman Refleksi & Aksi Nyata Panca Cinta',
      weight: 20,
      desc4: 'Menuliskan refleksi jujur & rencana aksi nyata yang konkret untuk diterapkan di madrasah/sehari-hari.',
      desc3: 'Refleksi cukup jujur dan menyertakan contoh penerapan yang masuk akal.',
      desc2: 'Refleksi masih normatif/klise tanpa langkah nyata.',
      desc1: 'Tidak menuliskan refleksi atau hikmah pembelajaran.'
    },
    {
      id: 'ra4',
      scope: 'audience',
      name: 'Adab Menyimak & Objektivitas Penilaian Sebaya',
      weight: 20,
      desc4: 'Menyimak dengan penuh hormat (tasamuh), memberi komentar jujur & santun sesuai bukti nyata.',
      desc3: 'Tertib menyimak dan memberi tanggapan dengan bahasa yang sopan.',
      desc2: 'Kurang memperhatikan penyaji atau komentar penilaian terlalu singkat.',
      desc1: 'Tidak menghargai penyaji atau memberi penilaian tidak jujur/asal-asalan.'
    }
  ];

  const PRESENTATION_METHODS = [
    'Storytelling & Kisah Inspiratif',
    'Studi Kasus Nyata & Diskusi Panel',
    'Role-Playing / Simulasi Peran',
    'Debat Pro-Kontra Sehat (Tasamuh)',
    'Kuis Interaktif & Permainan Edukatif',
    'Pameran Poster / Infografis & Galeri Berjalan',
    'Presentasi Video / Podcast Singkat',
    'Metode Kustom Kreasi Sendiri'
  ];

  const LEARNING_STYLES = [
    { id: 'Visual', label: '🎨 Visual (Suka Desain, Slide, Poster, Diagram)' },
    { id: 'Auditori', label: '🎙️ Auditori (Suka Berbicara, Diskusi, Storytelling)' },
    { id: 'Kinestetik', label: '🎭 Kinestetik (Suka Simulasi, Role-Play, Proyek Nyata)' },
    { id: 'Analitis', label: '📚 Analitis (Suka Riset Dalil, Menulis & Menyusun Konsep)' }
  ];

  const TEAM_ROLES = ['Ketua Kelompok', 'Presenter / Pemateri', 'Moderator', 'Editor Video / Media', 'Pembuat Tugas & LKPD', 'Peran Kustom'];

  const ROLE_RUBRIC_TEMPLATES = {
    ketua: {
      key: 'ketua',
      label: 'Ketua Kelompok',
      rubric: [
        {
          id: 'rk1',
          scope: 'individual',
          name: 'Koordinasi Tim & Pembagian Tugas Adil',
          weight: 50,
          desc4: '[93–98] Mengoordinasikan seluruh anggota secara adil, memastikan semua paham perannya & tidak ada free-rider.',
          desc3: '[85–92] Pembagian tugas jelas dan tim berjalan cukup kompak.',
          desc2: '[75–84] Koordinasi kurang rapi sehingga ada anggota yang bingung tugasnya.',
          desc1: '[0–74] Tidak menjalankan peran koordinasi dan membiarkan tim berjalan sendiri-sendiri.'
        },
        {
          id: 'rk2',
          scope: 'individual',
          name: 'Kepemimpinan Solutif & Tanggung Jawab Penyelesaian LKPD',
          weight: 50,
          desc4: 'Sigap membantu anggota yang kesulitan, mengawal kualitas LKPD & tepat waktu dengan sikap santun (Panca Cinta).',
          desc3: 'Bertanggung jawab mengawal progres hingga selesai dengan baik.',
          desc2: 'Kurang aktif mengecek kesiapan karya/presentasi tim.',
          desc1: 'Lepas tangan terhadap hasil kerja kelompok.'
        }
      ]
    },
    presenter: {
      key: 'presenter',
      label: 'Presenter / Pemateri',
      rubric: [
        {
          id: 'rp1',
          scope: 'individual',
          name: 'Penguasaan Materi, Dalil & Kejelasan Penjelasan',
          weight: 55,
          desc4: '[93–98] Menjelaskan materi sangat runtut, mudah dipahami audiens tanpa membaca teks, disertai dalil & contoh nyata.',
          desc3: '[85–92] Menguasai konsep utama dengan cukup jelas, sesekali melihat catatan poin.',
          desc2: '[75–84] Masih terpaku membaca slide/teks sehingga audiens kurang menangkap inti materi.',
          desc1: '[0–74] Tidak menguasai bagian materinya atau diam saat giliran memaparkan.'
        },
        {
          id: 'rp2',
          scope: 'individual',
          name: 'Intonasi, Kepercayaan Diri & Ketepatan Menjawab Pertanyaan',
          weight: 45,
          desc4: 'Suara jelas, kontak mata ramah, menjawab pertanyaan audiens tepat & santun (tasamuh).',
          desc3: 'Cukup percaya diri dan mampu menjawab sebagian besar pertanyaan dengan sopan.',
          desc2: 'Suara kurang jelas/ragu-ragu atau kesulitan menanggapi pertanyaan.',
          desc1: 'Tidak responsif saat ditanya atau bersikap kurang santun.'
        }
      ]
    },
    moderator: {
      key: 'moderator',
      label: 'Moderator',
      rubric: [
        {
          id: 'rm1',
          scope: 'individual',
          name: 'Pengelolaan Alur, Waktu & Pembukaan/Penutupan Sesi',
          weight: 50,
          desc4: '[93–98] Membuka & menutup sesi dengan hangat (Panca Cinta), menjaga transisi antar pemateri mulus & tepat waktu.',
          desc3: '[85–92] Alur sesi berjalan tertib dan waktu cukup terkendali.',
          desc2: '[75–84] Kurang aktif mengatur alur atau waktu meleset jauh dari rencana.',
          desc1: '[0–74] Pasif dan tidak memandu jalannya presentasi.'
        },
        {
          id: 'rm2',
          scope: 'individual',
          name: 'Pengaturan Tanya Jawab, Netralitas & Adab Tasamuh',
          weight: 50,
          desc4: 'Adil memberi kesempatan audiens bertanya, merangkum poin diskusi tajam, dan menjaga suasana penuh rasa hormat.',
          desc3: 'Mampu memandu tanya jawab dengan sopan dan cukup komunikatif.',
          desc2: 'Kurang sigap menghidupkan diskusi atau belum merangkum kesimpulan.',
          desc1: 'Membiarkan sesi tanya jawab tidak terkendali atau bersikap tidak santun.'
        }
      ]
    },
    editor_video: {
      key: 'editor_video',
      label: 'Editor Video / Media',
      rubric: [
        {
          id: 're1',
          scope: 'individual',
          name: 'Kualitas Visual/Audio, Kerapian Editing & Keterbacaan Media',
          weight: 55,
          desc4: '[93–98] Slide/poster/video sangat rapi, audio & teks jelas terbaca, transisi halus, dan mendukung pemahaman audiens.',
          desc3: '[85–92] Tampilan media rapi, jelas terbaca, dan layak tampil.',
          desc2: '[75–84] Media terlalu penuh teks/kurang rapi atau audio/visual kurang jelas.',
          desc1: '[0–74] Tidak menyiapkan media atau hasil editing asal-asalan.'
        },
        {
          id: 're2',
          scope: 'individual',
          name: 'Kreativitas Desain & Kesesuaian Media dengan Inti Materi',
          weight: 45,
          desc4: 'Desain sangat kreatif, orisinal (Joyful Learning), dan visualnya tepat menggambarkan dalil/isi modul.',
          desc3: 'Cukup kreatif dan sesuai dengan topik yang dipresentasikan.',
          desc2: 'Desain monoton atau kurang relevan dengan isi materi.',
          desc1: 'Media tidak sesuai materi atau menjiplak mentah tanpa penyesuaian.'
        }
      ]
    },
    pembuat_tugas: {
      key: 'pembuat_tugas',
      label: 'Pembuat Tugas & LKPD',
      rubric: [
        {
          id: 'rt1',
          scope: 'individual',
          name: 'Relevansi Butir Tugas Audiens & LKPD dengan Tujuan Modul',
          weight: 55,
          desc4: '[93–98] Butir tugas & LKPD sangat relevan dengan ATP modul, menantang berpikir kritis (HOTS), dan kontekstual.',
          desc3: '[85–92] Tugas sesuai dengan materi presentasi dan cukup mudah dipahami audiens.',
          desc2: '[75–84] Pertanyaan terlalu umum/hafalan dangkal atau kurang nyambung dengan pemaparan.',
          desc1: '[0–74] Tidak menyiapkan LKPD/tugas audiens sesuai kesepakatan tim.'
        },
        {
          id: 'rt2',
          scope: 'individual',
          name: 'Kejelasan Instruksi, Rubrik Audiens & Ketelitian Mengoreksi',
          weight: 45,
          desc4: 'Instruksi sangat jelas, menyiapkan Rubrik Audiens objektif, serta aktif menilai jawaban teman dengan komentar membangun.',
          desc3: 'Instruksi cukup jelas dan ikut menilai jawaban audiens.',
          desc2: 'Instruksi membingungkan atau kurang teliti memberi umpan balik.',
          desc1: 'Tidak memberikan instruksi jelas maupun penilaian pada tugas audiens.'
        }
      ]
    },
    custom: {
      key: 'custom',
      label: 'Peran Kustom (Tulis Sendiri)',
      rubric: [
        {
          id: 'rc1',
          scope: 'individual',
          name: 'Pelaksanaan Tugas Spesifik Sesuai Peran Kustom',
          weight: 55,
          desc4: '[93–98] Menuntaskan peran kustomnya secara maksimal, kreatif, dan berdampak nyata bagi keberhasilan tim.',
          desc3: '[85–92] Menjalankan peran kustomnya dengan baik dan kolaboratif.',
          desc2: '[75–84] Menjalankan sebagian kecil perannya, masih perlu banyak diarahkan.',
          desc1: '[0–74] Tidak menjalankan peran yang telah disepakati.'
        },
        {
          id: 'rc2',
          scope: 'individual',
          name: 'Kolaborasi Tim & Adab Panca Cinta',
          weight: 45,
          desc4: 'Sangat kooperatif, santun, dan proaktif membantu kelancaran sesi.',
          desc3: 'Bekerja sama dengan baik dan bersikap sopan.',
          desc2: 'Kurang komunikatif dengan anggota tim lainnya.',
          desc1: 'Pasif atau menghambat kerja sama tim.'
        }
      ]
    }
  };

  function inferRoleKeyFromLabel(label) {
    const t = String(label || '').toLowerCase();
    if (t.includes('ketua') || t.includes('pemimpin') || t.includes('koordinator')) return 'ketua';
    if (t.includes('presenter') || t.includes('pemateri') || t.includes('pembicara')) return 'presenter';
    if (t.includes('moderator') || t.includes('mc')) return 'moderator';
    if (t.includes('editor') || t.includes('video') || t.includes('media') || t.includes('kreator') || t.includes('desain')) return 'editor_video';
    if (t.includes('tugas') || t.includes('lkpd') || t.includes('soal') || t.includes('peneliti')) return 'pembuat_tugas';
    return 'custom';
  }

  function cloneRoleRubric(roleKey) {
    const tpl = ROLE_RUBRIC_TEMPLATES[roleKey] || ROLE_RUBRIC_TEMPLATES.custom;
    return tpl.rubric.map((r, i) => ({ ...r, id: `${roleKey}_${i + 1}` }));
  }

  const LKPD_FORMATS = [
    {
      id: 'studi_kasus',
      label: '🔍 Studi Kasus Nyata & Analisis Dalil',
      method: 'Studi Kasus Nyata & Diskusi Panel',
      desc: 'Siswa membedah kasus kontekstual di lingkungan madrasah/digital menggunakan dalil Al-Qur\'an, Hadis & konsep modul.'
    },
    {
      id: 'poster_kampanye',
      label: '🎨 Poster / Infografis Kampanye Panca Cinta',
      method: 'Pameran Poster / Infografis & Galeri Berjalan',
      desc: 'Siswa merancang karya visual/infografis ringkas dan memandu galeri berjalan bersama audiens.'
    },
    {
      id: 'roleplay_simulasi',
      label: '🎭 Simulasi / Role-Playing & Refleksi',
      method: 'Role-Playing / Simulasi Peran',
      desc: 'Siswa memerankan skenario nyata penerapan akhlak/fikih lalu membedah hikmahnya bersama audiens.'
    },
    {
      id: 'kuis_petakonsep',
      label: '🧩 Peta Konsep & Kuis Interaktif',
      method: 'Kuis Interaktif & Permainan Edukatif',
      desc: 'Siswa meringkas materi modul menjadi peta konsep visual yang jelas diikuti kuis cepat untuk audiens.'
    },
    {
      id: 'video_podcast',
      label: '🎬 Video Pendek / Podcast Edukasi',
      method: 'Presentasi Video / Podcast Singkat',
      desc: 'Siswa memproduksi tayangan singkat/podcast 3–5 menit yang komunikatif dan dilanjutkan sesi tanya jawab.'
    }
  ];

  const RUBRIC_FOCUSES = [
    { id: 'presentasi_kelompok', label: '🎤 Presentasi Kelompok & Kontribusi Individu (Anti Free-Rider)' },
    { id: 'produk_karya', label: '🎨 Produk Karya / Poster / Media Kreatif' },
    { id: 'lkpd_kasus', label: '🔍 LKPD Analisis Kasus, Dalil & Solusi Nyata' },
    { id: 'debat_diskusi', label: '🗣️ Diskusi Panel / Debat Sehat (Tasamuh)' }
  ];

  const paState = {
    stuLoaded: false,
    stuSubTab: 'gallery', // 'gallery' | 'planner' | 'studio' | 'groups'
    galleryFilter: 'all', // 'all' | 'karya' | 'presentasi' | 'mine'
    posts: [],
    reviews: [],
    groups: [],
    myGroupIds: [],
    myInterview: null,
    classInterviewCount: 0,
    tasks: [],
    taskSubmissions: [],
    peers: [],
    // Planner LKPD, Rencana Tugas & Rubrik Otomatis/Manual
    planner: {
      mode: 'auto', // 'auto' | 'manual'
      moduleId: '',
      productFormat: 'studi_kasus',
      rubricFocus: 'presentasi_kelompok',
      duration: '60',
      customContext: '',
      draft: null
    },
    // Teacher state
    tLoaded: false,
    tSubTab: 'monitor', // 'monitor' | 'planner' | 'groups' | 'recap'
    tFilterKelas: 'all',
    tPosts: [],
    tReviews: [],
    tGroups: [],
    tInterviews: [],
    tTasks: [],
    tTaskSubs: [],
    tPeerAvgs: {}
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s == null ? '' : s).trim(); }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function wordCount(t) { const m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; }
  function fmtDate(iso) {
    if (!iso) return '-';
    try { return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return iso; }
  }
  function info(key, variant) {
    return window.LmsInfoTip ? window.LmsInfoTip.btn(key, variant) : '';
  }
  function infoCustom(title, desc, example, variant) {
    return window.LmsInfoTip ? window.LmsInfoTip.custom(title, desc, example, variant) : '';
  }

  /* ===================== KALIBRASI SKOR DARI RUBRIK + KOMENTAR & DETEKSI BIAS ===================== */
  function computeSuggestedScoreFromRubricAndComment(rubric, criteriaScores, commentText) {
    const rub = Array.isArray(rubric) && rubric.length ? rubric : SYSTEM_RUBRIC;
    const lvlPts = { 4: 96, 3: 88, 2: 78, 1: 62 };
    let wSum = 0;
    let scSum = 0;
    rub.forEach((r) => {
      const w = Number(r.weight || 25);
      const lv = clamp(Number((criteriaScores && criteriaScores[r.id]) || 3), 1, 4);
      wSum += w;
      scSum += w * (lvlPts[lv] || 85);
    });
    let base = wSum > 0 ? scSum / wSum : 82;

    const low = norm(commentText).toLowerCase();
    const posWords = ['jelas', 'runtut', 'menguasai', 'kreatif', 'aktif', 'kolaboratif', 'bagus', 'menarik', 'mudah dipahami', 'santun', 'sigap', 'solutif', 'lengkap', 'dalil', 'inspiratif'];
    const negWords = ['pasif', 'diam', 'tidak berkontribusi', 'tidak membantu', 'hanya membaca', 'baca teks', 'kurang jelas', 'sulit dipahami', 'bingung', 'minim', 'kurang siap', 'tidak hadir', 'asal', 'kurang kompak', 'belum menguasai'];
    let posHits = 0;
    let negHits = 0;
    posWords.forEach((w) => { if (low.includes(w)) posHits++; });
    negWords.forEach((w) => { if (low.includes(w)) negHits++; });

    const wc = wordCount(commentText);
    let delta = 0;
    if (negHits > posHits) delta -= Math.min(14, (negHits - posHits) * 4);
    else if (posHits > negHits && wc >= 6) delta += Math.min(3, posHits - negHits);
    if (low.includes('tidak berkontribusi') || low.includes('pasif total') || low.includes('tidak hadir')) {
      base = Math.min(base, 72);
    }
    return clamp(Math.round(base + delta), 0, 98);
  }

  function detectFairnessFlags(entries) {
    const flagsByTarget = {};
    const scores = entries.map((e) => Number(e.finalScore || 0));
    const comments = entries.map((e) => norm(e.commentText).toLowerCase());
    const allSameHigh = entries.length >= 3 && new Set(scores).size === 1 && scores[0] >= 90;
    const allSameComment = entries.length >= 3 && new Set(comments).size === 1;

    entries.forEach((e) => {
      const fl = [];
      const wc = wordCount(e.commentText);
      if (Number(e.finalScore) >= 92 && wc < 5) {
        fl.push('Komentar terlalu singkat untuk nilai tinggi (≥92)');
      }
      if (e.scoreMode === 'manual' && Math.abs(Number(e.finalScore) - Number(e.suggestedScore)) >= 13) {
        fl.push(`Nilai manual (${e.finalScore}) selisih jauh dari rubrik+komentar (${e.suggestedScore})`);
      }
      if (allSameHigh) {
        fl.push('Seluruh anggota kelompok diberi nilai tinggi yang identik');
      }
      if (allSameComment && wc > 0) {
        fl.push('Komentar salin-tempel identik untuk semua anggota');
      }
      flagsByTarget[e.targetMemberId] = fl;
    });
    return flagsByTarget;
  }

  function scopeLabel(scope) {
    const map = {
      class: 'Satu Kelas',
      grade: 'Satu Angkatan',
      school: 'Seluruh Madrasah',
      selected: 'Audiens Terpilih',
      individual: 'Individu Tertentu',
      same_class_groups: 'Kelompok Sekelas'
    };
    return map[scope] || scope || 'Satu Kelas';
  }

  function canStudentAssessPost(post, user, myGroupIds) {
    if (!post || !post.assessmentEnabled) return false;
    if (!user) return false;
    const isSameGroup = Boolean(post.groupId && (myGroupIds || []).includes(post.groupId)) || (!post.groupId && post.authorId === user.id);
    if (isSameGroup) {
      if (post.groupId) return Boolean(post.plan && post.plan.allowInternalPeerAssess);
      return false;
    }
    const sc = post.assessorScope || 'class';
    if (sc === 'school') return true;
    if (sc === 'grade') return String(post.gradeLevel) === String(user.gradeLevel);
    if (sc === 'class') return norm(post.kelas).toUpperCase() === norm(user.kelas).toUpperCase();
    if (sc === 'same_class_groups') {
      if (norm(post.kelas).toUpperCase() !== norm(user.kelas).toUpperCase()) return false;
      const tg = Array.isArray(post.assessorTargets) ? post.assessorTargets : [];
      if (!tg.length) return true; // semua kelompok lain di kelas yang sama
      return (myGroupIds || []).some((gid) => tg.includes(gid));
    }
    if (sc === 'individual') {
      const tg = Array.isArray(post.assessorTargets) ? post.assessorTargets : [];
      return tg.includes(user.id) || tg.includes(norm(user.kelas).toUpperCase());
    }
    return norm(post.kelas).toUpperCase() === norm(user.kelas).toUpperCase();
  }

  function getPostTargets(post, groupsList) {
    const mrr = post && post.plan && Array.isArray(post.plan.memberRoleRubrics) ? post.plan.memberRoleRubrics : [];
    const mrrById = {};
    mrr.forEach((item) => {
      if (item && item.siswaId) mrrById[item.siswaId] = item;
    });
    if (post.groupId) {
      const grp = (groupsList || []).find((g) => g.id === post.groupId);
      if (grp && Array.isArray(grp.members) && grp.members.length) {
        return grp.members.map((m) => {
          const cfg = mrrById[m.siswaId];
          const roleLabel = (cfg && cfg.roleLabel) || m.role || 'Anggota';
          return {
            siswaId: m.siswaId,
            nama: m.nama,
            role: roleLabel,
            roleKey: (cfg && cfg.roleKey) || inferRoleKeyFromLabel(roleLabel),
            customRubric: cfg && Array.isArray(cfg.rubric) && cfg.rubric.length ? cfg.rubric : null
          };
        });
      }
      if (mrr.length) {
        return mrr.map((cfg) => ({
          siswaId: cfg.siswaId || post.authorId,
          nama: cfg.nama || post.authorName,
          role: cfg.roleLabel || 'Anggota',
          roleKey: cfg.roleKey || inferRoleKeyFromLabel(cfg.roleLabel),
          customRubric: Array.isArray(cfg.rubric) && cfg.rubric.length ? cfg.rubric : null
        }));
      }
      if (post.plan && Array.isArray(post.plan.roles) && post.plan.roles.length) {
        return post.plan.roles.map((r) => ({
          siswaId: r.siswaId || post.authorId,
          nama: r.nama || post.authorName,
          role: r.role || 'Anggota',
          roleKey: inferRoleKeyFromLabel(r.role),
          customRubric: null
        }));
      }
    }
    const selfCfg = mrrById[post.authorId] || (mrr.length === 1 ? mrr[0] : null);
    const selfRole = (selfCfg && selfCfg.roleLabel) || 'Penyaji / Pembuat Karya';
    return [{
      siswaId: post.authorId,
      nama: post.authorName,
      role: selfRole,
      roleKey: (selfCfg && selfCfg.roleKey) || inferRoleKeyFromLabel(selfRole),
      customRubric: selfCfg && Array.isArray(selfCfg.rubric) && selfCfg.rubric.length ? selfCfg.rubric : null
    }];
  }

  function computePostMemberScores(post, allReviews, groupsList) {
    const targets = getPostTargets(post, groupsList);
    const postRevs = (allReviews || []).filter((r) => r.postId === post.id);
    const ovs = post.teacherOverrides || {};
    const isCollective = Boolean(post && post.plan && post.plan.assessorGradingMode === 'group_collective');
    return targets.map((t) => {
      const revs = postRevs.filter((r) => r.targetMemberId === t.siswaId);
      let effectiveRevs = revs;
      if (isCollective && revs.length > 1) {
        const byUnit = {};
        revs.forEach((rv) => {
          const key = rv.reviewerGroupId ? `G:${rv.reviewerGroupId}` : `I:${rv.reviewerId}`;
          const prev = byUnit[key];
          if (!prev || String(rv.updatedAt || rv.createdAt || '') >= String(prev.updatedAt || prev.createdAt || '')) {
            byUnit[key] = rv;
          }
        });
        effectiveRevs = Object.values(byUnit);
      }
      const avg = effectiveRevs.length ? clamp(Math.round(effectiveRevs.reduce((a, r) => a + Number(r.finalScore || 0), 0) / effectiveRevs.length), 0, 98) : null;
      const ov = ovs[t.siswaId];
      const finalScore = ov && ov.score !== undefined && ov.score !== '' ? clamp(Number(ov.score), 0, 98) : avg;
      const flagCnt = revs.reduce((a, r) => a + ((r.fairnessFlags || []).length > 0 ? 1 : 0), 0);
      return { ...t, reviewCount: effectiveRevs.length, rawReviewCount: revs.length, peerAvg: avg, teacherOverride: ov || null, finalScore, flagCnt, reviews: revs };
    });
  }

  /* ===================== LOADERS ===================== */
  async function ensureStudentLoaded(host, force) {
    if (paState.stuLoaded && !force) return;
    const res = await window.LmsApi.callApi('peer_bootstrap', {});
    if (res && res.ok) {
      paState.posts = res.posts || [];
      paState.reviews = res.reviews || [];
      paState.groups = res.groups || [];
      paState.myGroupIds = res.myGroupIds || [];
      paState.myInterview = res.myInterview || null;
      paState.classInterviewCount = Number(res.classInterviewCount || 0);
      paState.tasks = res.tasks || [];
      paState.taskSubmissions = res.taskSubmissions || [];
      paState.peers = res.peers || [];
      paState.stuLoaded = true;
    }
  }

  async function ensureTeacherLoaded(host, force) {
    if (paState.tLoaded && !force) return;
    const res = await window.LmsApi.callApi('t_peerBootstrap', {});
    if (res && res.ok) {
      paState.tPosts = res.posts || [];
      paState.tReviews = res.reviews || [];
      paState.tGroups = res.groups || [];
      paState.tInterviews = res.interviews || [];
      paState.tTasks = res.tasks || [];
      paState.tTaskSubs = res.taskSubmissions || [];
      paState.tPeerAvgs = res.peerAvgs || {};
      paState.tLoaded = true;
    }
  }

  /* ===================== PANDUAN RUBRIK, PERENCANAAN LKPD & RENCANA TUGAS (SESUAI MODUL BERJALAN) ===================== */
  function stripHtml(html) {
    return String(html || '')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractModuleInsights(mod, courses) {
    if (!mod) {
      return {
        courseTitle: 'Akidah Akhlak / Fikih',
        shortTopic: 'Materi Modul Berjalan',
        objectives: ['Menganalisis konsep utama materi modul secara kritis dan menerapkannya dalam kehidupan sehari-hari.'],
        headings: ['Pengertian & Dasar Konsep', 'Analisis Dalil & Ketentuan', 'Implementasi Panca Cinta di Madrasah'],
        dalils: 'Dalil Al-Qur\'an, Hadis Shahih & rujukan Buku Erlangga / KMA 1503/2025',
        reflectionSnippet: '',
        independentSnippet: '',
        projectSnippet: ''
      };
    }
    const course = (courses || []).find((c) => c.id === mod.courseId) || null;
    const courseTitle = course ? course.title : (mod.subtitle || 'Mapel PAI MAN 1 Musi Banyuasin');
    const shortTopic = String(mod.title || 'Materi Modul').replace(/^Modul\s*\d+\s*[:.-]\s*/i, '').trim() || mod.title;
    const html = String(mod.materialHtml || '');
    const headings = [];
    const hRe = /<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/gi;
    let m;
    while ((m = hRe.exec(html)) !== null && headings.length < 4) {
      const txt = stripHtml(m[1]);
      if (txt && txt.length >= 4 && !headings.includes(txt)) headings.push(txt);
    }
    const plain = stripHtml(html);
    const dalilMatches = plain.match(/(?:Q\.?S\.?\s+[A-Za-zÀ-ÿ''\-\s]{2,28}:\s*\d+(?:-\d+)?|H\.?R\.?\s+[A-Za-zÀ-ÿ''\-\s]{2,26})/g) || [];
    const uniqueDalils = Array.from(new Set(dalilMatches.map((x) => x.trim()))).slice(0, 3);
    const objs = Array.isArray(mod.objectives) && mod.objectives.length
      ? mod.objectives.slice(0, 4)
      : [`Menganalisis dan mempraktikkan nilai-nilai pada materi ${shortTopic} secara kontekstual.`];
    return {
      courseTitle,
      shortTopic,
      objectives: objs,
      headings: headings.length ? headings : [
        `Konsep Inti & Dasar Pemahaman ${shortTopic}`,
        `Analisis Dalil & Relevansi Kontekstual ${shortTopic}`,
        `Penerapan Nyata dalam Kehidupan Pelajar MAN 1 Musi Banyuasin`
      ],
      dalils: uniqueDalils.length
        ? uniqueDalils.join('; ')
        : `Dalil Al-Qur'an/Hadis terkait ${shortTopic} (${mod.bookRef || 'Buku Erlangga & KMA 1503/2025'})`,
      reflectionSnippet: mod.reflection && mod.reflection.prompt ? stripHtml(mod.reflection.prompt).slice(0, 220) : '',
      independentSnippet: mod.independent && mod.independent.prompt ? stripHtml(mod.independent.prompt).slice(0, 220) : '',
      projectSnippet: mod.project && mod.project.prompt ? stripHtml(mod.project.prompt).slice(0, 220) : ''
    };
  }

  function buildAudienceRubric(shortTopic) {
    const topicLabel = (shortTopic || 'Materi Modul Berjalan').slice(0, 36);
    return [
      {
        id: 'ra1',
        scope: 'audience',
        name: `Pemahaman & Ketepatan Tugas Audiens (${topicLabel})`,
        weight: 35,
        desc4: `Jawaban tugas audiens sangat tepat sesuai materi ${topicLabel}, memakai bahasa sendiri, lengkap dengan dalil/contoh nyata.`,
        desc3: `Jawaban mencakup inti materi ${topicLabel} dengan cukup jelas dan logis.`,
        desc2: 'Jawaban terlalu singkat/umum atau belum mengaitkan inti pemaparan penyaji.',
        desc1: 'Tidak mengumpulkan tugas audiens atau jawaban asal-asalan/tidak relevan.'
      },
      {
        id: 'ra2',
        scope: 'audience',
        name: 'Keaktifan Bertanya, Menanggapi & Diskusi Kelas',
        weight: 25,
        desc4: 'Aktif mengajukan pertanyaan bermutu, menanggapi studi kasus/kuis, dan menghidupkan diskusi.',
        desc3: 'Berpartisipasi menjawab atau menanggapi saat diskusi berlangsung.',
        desc2: 'Menyimak saja namun pasif tanpa terlibat dalam sesi tanya jawab.',
        desc1: 'Tidak fokus, mengobrol sendiri, atau mengganggu jalannya presentasi.'
      },
      {
        id: 'ra3',
        scope: 'audience',
        name: 'Kedalaman Refleksi & Aksi Nyata Panca Cinta',
        weight: 20,
        desc4: `Menuliskan refleksi jujur & rencana aksi nyata penerapan ${topicLabel} di MAN 1 Musi Banyuasin.`,
        desc3: 'Refleksi jujur dan menyertakan contoh penerapan yang masuk akal.',
        desc2: 'Refleksi masih terlalu umum/klise tanpa langkah nyata.',
        desc1: 'Tidak menuliskan refleksi atau hikmah pembelajaran.'
      },
      {
        id: 'ra4',
        scope: 'audience',
        name: 'Adab Menyimak & Objektivitas Penilaian Sebaya',
        weight: 20,
        desc4: 'Menyimak dengan penuh hormat (tasamuh) serta memberi nilai & komentar sebaya yang jujur berbasis bukti.',
        desc3: 'Tertib menyimak dan memberi komentar dengan bahasa yang sopan.',
        desc2: 'Kurang fokus menyimak atau komentar penilaian terlalu singkat.',
        desc1: 'Tidak menghargai penyaji atau menilai secara tidak jujur/asal-asalan.'
      }
    ];
  }

  function buildModuleAlignedRubric(rubricFocus, shortTopic, formatObj) {
    const topicLabel = (shortTopic || 'Materi Modul Berjalan').slice(0, 34);
    if (rubricFocus === 'produk_karya') {
      return [
        {
          id: 'rg1',
          scope: 'group',
          name: `Ketepatan Isi & Dalil Karya Kelompok (${topicLabel})`,
          weight: 40,
          desc4: `Isi karya sangat akurat sesuai konsep ${topicLabel}, menyertakan dalil sahih, dan mudah dicerna audiens.`,
          desc3: `Isi karya tepat dan mencakup konsep utama ${topicLabel} dengan sedikit kekurangan detail.`,
          desc2: `Sebagian konsep ${topicLabel} kurang lengkap atau kurang nyambung dengan tujuan modul.`,
          desc1: `Isi karya menyimpang dari materi ${topicLabel} atau sekadar salin-tempel tanpa pemahaman.`
        },
        {
          id: 'rg2',
          scope: 'group',
          name: 'Orisinalitas, Estetika & Daya Tarik Karya (Joyful)',
          weight: 35,
          desc4: 'Desain/format karya sangat rapi, orisinal, komunikatif secara visual/audio, dan menarik perhatian teman sebaya.',
          desc3: 'Tampilan karya rapi, mudah dibaca, dan cukup kreatif.',
          desc2: 'Tampilan kurang rapi/padat teks sehingga audiens agak kesulitan menangkap pesan utama.',
          desc1: 'Karya dibuat asal-asalan tanpa memperhatikan keterbacaan atau orisinalitas.'
        },
        {
          id: 'rg3',
          scope: 'group',
          name: 'Dampak Edukatif & Nilai Panca Cinta bagi Audiens',
          weight: 25,
          desc4: `Karya memicu refleksi nyata & mengajak audiens mengamalkan nilai ${topicLabel} dengan bahasa santun & inspiratif.`,
          desc3: 'Pesan moral dan ajakan kebaikan tersampaikan dengan baik dan sopan.',
          desc2: 'Pesan moral masih terlalu umum dan belum menyentuh konteks pelajar madrasah.',
          desc1: 'Tidak ada pesan refleksi/penerapan nyata yang dapat dipetik audiens.'
        }
      ];
    }
    if (rubricFocus === 'lkpd_kasus') {
      return [
        {
          id: 'rg1',
          scope: 'group',
          name: `Identifikasi Masalah & Analisis Dalil Kelompok (${topicLabel})`,
          weight: 40,
          desc4: `Tim mampu menguraikan akar kasus nyata secara tajam dan mengaitkannya dengan dalil & kaidah ${topicLabel} secara tepat.`,
          desc3: `Analisis kasus logis dan merujuk pada konsep ${topicLabel} dengan cukup baik.`,
          desc2: 'Analisis masih dangkal (deskriptif saja) dan belum mengaitkan dalil/konsep modul secara utuh.',
          desc1: 'Tidak mampu menganalisis kasus atau jawaban tidak relevan dengan materi modul.'
        },
        {
          id: 'rg2',
          scope: 'group',
          name: 'Solusi Kontekstual & Aksi Nyata Panca Cinta',
          weight: 35,
          desc4: 'Menawarkan solusi praktis, realistis, dan santun yang dapat langsung diterapkan di lingkungan MAN 1 Musi Banyuasin.',
          desc3: 'Solusi masuk akal dan relevan dengan kehidupan sehari-hari siswa.',
          desc2: 'Solusi terlalu normatif/teoretis tanpa langkah nyata.',
          desc1: 'Tidak memberikan solusi atau rekomendasi sikap yang jelas.'
        },
        {
          id: 'rg3',
          scope: 'group',
          name: 'Sistematika LKPD & Pengelolaan Tanya Jawab Kelompok',
          weight: 25,
          desc4: 'Sistematika LKPD sangat jelas, mudah dipahami audiens, serta tim mampu menjawab sanggahan secara argumentatif & santun.',
          desc3: 'Penyajian runtut dan mampu menjawab sebagian besar pertanyaan audiens.',
          desc2: 'Penyajian kurang terstruktur atau terburu-buru.',
          desc1: 'Hasil LKPD tidak lengkap dan tidak mampu menjelaskan isinya.'
        }
      ];
    }
    if (rubricFocus === 'debat_diskusi') {
      return [
        {
          id: 'rg1',
          scope: 'group',
          name: `Kekuatan Argumen & Landasan Dalil Tim (${topicLabel})`,
          weight: 40,
          desc4: `Argumen tim sangat terstruktur, berbasis fakta & dalil sahih terkait ${topicLabel}, serta mudah diikuti seluruh kelas.`,
          desc3: `Argumen logis dan didukung konsep utama materi ${topicLabel}.`,
          desc2: 'Argumen masih bersifat opini pribadi tanpa dukungan dalil/data yang jelas.',
          desc1: 'Tidak menyampaikan argumen yang relevan dengan topik diskusi.'
        },
        {
          id: 'rg2',
          scope: 'group',
          name: 'Etika Tasamuh, Mendengar Aktif & Bahasa Santun Tim',
          weight: 30,
          desc4: 'Tim menghargai perbedaan pendapat, tidak memotong pembicaraan, dan menyanggah dengan bahasa elegan & penuh adab.',
          desc3: 'Bersikap sopan dan terbuka terhadap masukan audiens.',
          desc2: 'Sesekali emosional atau kurang menyimak pertanyaan lawan bicara.',
          desc1: 'Menjatuhkan pendapat teman atau bersikap tidak santun saat forum berlangsung.'
        },
        {
          id: 'rg3',
          scope: 'group',
          name: 'Ketajaman Sanggahan & Kesimpulan Bersama',
          weight: 30,
          desc4: 'Mampu merangkum titik temu diskusi menjadi kesimpulan yang mencerahkan dan membumi bagi audiens.',
          desc3: 'Mampu menanggapi pertanyaan dan menutup diskusi dengan ringkasan cukup jelas.',
          desc2: 'Kesimpulan kurang menyatukan hasil tanya jawab.',
          desc1: 'Tidak ada kesimpulan atau jawaban melenceng dari pertanyaan audiens.'
        }
      ];
    }
    return [
      {
        id: 'rg1',
        scope: 'group',
        name: `Penguasaan, Kejelasan Materi & Dalil Kelompok (${topicLabel})`,
        weight: 40,
        desc4: `Penjelasan kelompok tentang ${topicLabel} sangat runtut, mudah dipahami audiens tanpa membaca teks, lengkap dengan dalil & contoh nyata.`,
        desc3: `Menguasai konsep inti ${topicLabel} dengan cukup runtut dan sesekali melihat poin catatan.`,
        desc2: 'Masih terlalu terpaku membaca slide/teks sehingga audiens kesulitan menangkap inti materi.',
        desc1: `Tidak menguasai materi ${topicLabel} dan penjelasan tidak dapat dipahami audiens.`
      },
      {
        id: 'rg2',
        scope: 'group',
        name: `Kreativitas Metode ${formatObj ? formatObj.label.replace(/^[^\s]+\s/, '').slice(0, 24) : 'Penyampaian'} & Media LKPD`,
        weight: 30,
        desc4: 'Media/LKPD sangat menarik, ringkas, interaktif, dan berhasil membuat audiens antusias terlibat.',
        desc3: 'Media rapi dan cukup membantu audiens memahami alur presentasi.',
        desc2: 'Media seadanya/penuh teks panjang sehingga suasana kurang hidup.',
        desc1: 'Tidak menyiapkan media/alat bantu presentasi yang memadai.'
      },
      {
        id: 'rg3',
        scope: 'group',
        name: 'Kekompakan Tim, Pengelolaan Waktu & Tugas Audiens',
        weight: 30,
        desc4: 'Alur tim sangat kompak, menjawab pertanyaan tepat & santun, mengelola tugas audiens dengan jelas, serta suasana penuh cinta.',
        desc3: 'Tim cukup kompak dan mampu menjawab sebagian besar pertanyaan audiens dengan sopan.',
        desc2: 'Koordinasi tim kurang rapi atau kurang memberi arahan pada tugas audiens.',
        desc1: 'Tidak kompak, diam saat ditanya, atau pengelolaan sesi kacau.'
      }
    ];
  }

  function buildDefaultMemberRoleRubrics(group, fallbackUser) {
    const seqKeys = ['ketua', 'presenter', 'moderator', 'editor_video', 'pembuat_tugas'];
    if (group && Array.isArray(group.members) && group.members.length) {
      return group.members.map((m, idx) => {
        let rk = inferRoleKeyFromLabel(m.role);
        const rawLower = String(m.role || '').trim().toLowerCase();
        if (!rawLower || rawLower === 'anggota' || rawLower === 'peserta') {
          rk = seqKeys[idx % seqKeys.length];
        }
        const tpl = ROLE_RUBRIC_TEMPLATES[rk] || ROLE_RUBRIC_TEMPLATES.presenter;
        const roleLabel = rk === 'custom' ? (norm(m.role) || 'Peran Kustom') : tpl.label;
        return {
          siswaId: m.siswaId,
          nama: m.nama,
          fromGroup: true,
          roleKey: rk,
          roleLabel,
          rubric: cloneRoleRubric(rk)
        };
      });
    }
    const u = fallbackUser || {};
    return [
      {
        siswaId: u.id || 'M1',
        nama: u.nama || 'Anggota 1 (Ketua)',
        fromGroup: false,
        roleKey: 'ketua',
        roleLabel: ROLE_RUBRIC_TEMPLATES.ketua.label,
        rubric: cloneRoleRubric('ketua')
      }
    ];
  }

  function generateModulePlanDraft(mod, opts, courses) {
    const ins = extractModuleInsights(mod, courses);
    const fmt = LKPD_FORMATS.find((f) => f.id === (opts && opts.productFormat)) || LKPD_FORMATS[0];
    const focus = (opts && opts.rubricFocus) || 'presentasi_kelompok';
    const dur = Math.max(20, Math.min(180, Number((opts && opts.duration) || 60)));
    const ctx = norm(opts && opts.customContext);
    const tOpen = Math.max(5, Math.round(dur * 0.15));
    const tCore = Math.max(10, Math.round(dur * 0.45));
    const tAct = Math.max(8, Math.round(dur * 0.25));
    const tClose = Math.max(5, dur - tOpen - tCore - tAct);

    const keyPoints = [
      `Memahami inti ${ins.headings[0] || ins.shortTopic} secara jelas dengan bahasa sendiri (bukan sekadar membaca definisi buku).`,
      `Mengaitkan ${ins.headings[1] || ins.shortTopic} dengan landasan dalil (${ins.dalils.slice(0, 90)}) serta contoh fakta sehari-hari.`,
      `Merumuskan aksi nyata penerapan ${ins.shortTopic} di lingkungan MAN 1 Musi Banyuasin${ctx ? ` khususnya terkait: ${ctx}` : ' dan pergaulan era digital'}.`
    ];

    const pemantik = ctx
      ? `Mengapa pemahaman mendalam terhadap "${ins.shortTopic}" menjadi kunci penting untuk menjawab tantangan "${ctx}" di lingkungan remaja MAN 1 Musi Banyuasin saat ini? Bagaimana nilai Panca Cinta (Cinta Allah, Cinta Ilmu, Cinta Sesama) membimbing sikap kita?`
      : `Di tengah arus media sosial dan kehidupan pelajar MAN 1 Musi Banyuasin hari ini, tantangan nyata apa yang paling sering muncul terkait "${ins.shortTopic}"? Bagaimana dalil dan keteladanan Islam membimbing kita mengambil sikap yang adil, santun, dan solutif?`;

    let lkpdSteps = [];
    let taskTitle = '';
    let taskInstructions = '';

    if (fmt.id === 'poster_kampanye') {
      lkpdSteps = [
        `Eksplorasi Konsep & Dalil: Pelajari ringkasan modul "${ins.shortTopic}", catat 1 dalil utama (${ins.dalils.slice(0, 80)}) dan 3 pesan kunci yang wajib diketahui teman sekelas.`,
        `Perancangan Pesan Visual: Susun draf poster/infografis (Canva/gambar tangan) berisi judul kuat, 3 poin ringkas tanpa paragraf panjang, dan 1 ajakan aksi nyata Panca Cinta${ctx ? ` bertema ${ctx}` : ''}.`,
        `Pembagian Peran Tim: Tetapkan peran nyata setiap anggota (Peneliti Dalil, Desainer Visual, Juru Bicara Galeri, Moderator Tanya Jawab) sebelum tampil.`,
        `Pameran & Uji Pemahaman: Presentasikan poster secara interaktif selama ${tCore} menit lalu pandu audiens memberikan 1 komitmen aksi nyata dan penilaian sebaya objektif.`
      ];
      taskTitle = `Kampanye Mini & Komitmen Aksi: ${ins.shortTopic}`;
      taskInstructions = `Setelah menyimak pameran poster tentang "${ins.shortTopic}":\n1. Tuliskan 2 poin paling penting yang baru kamu pahami dari penjelasan penyaji.\n2. Buat 1 slogan atau rencana aksi nyata 3 hari ke depan di lingkungan MAN 1 Musi Banyuasin yang mencerminkan materi "${ins.shortTopic}"${ctx ? ` (konteks: ${ctx})` : ''}.\n3. Berikan 1 saran konstruktif agar pesan kampanye kelompok penyaji makin mudah dipahami.`;
    } else if (fmt.id === 'roleplay_simulasi') {
      lkpdSteps = [
        `Pemetaan Skenario Nyata: Pilih 1 situasi keseharian pelajar madrasah yang berkaitan erat dengan "${ins.shortTopic}"${ctx ? ` (fokus: ${ctx})` : ''}.`,
        `Penulisan Naskah Singkat & Dalil: Buat dialog singkat (maks. 5–7 menit) yang memperlihatkan kontras antara sikap kurang tepat dan sikap ideal sesuai dalil (${ins.dalils.slice(0, 75)}).`,
        `Distribusi Peran Merata: Pastikan setiap anggota memegang peran aktif (Pemeran, Narator Konsep, Pengulas Dalil, Pemandu Diskusi Audiens).`,
        `Pementasan & Bedah Hikmah: Tampilkan simulasi lalu ajak audiens membedah penyebab masalah, landasan hukum/akhlaknya, dan hikmah yang dapat diamalkan.`
      ];
      taskTitle = `Bedah Kasus Simulasi: ${ins.shortTopic}`;
      taskInstructions = `Berdasarkan simulasi/role-play materi "${ins.shortTopic}" yang baru kamu saksikan:\n1. Identifikasi 1 sikap yang harus dihindari dan 1 sikap teladan yang ditampilkan dalam adegan tersebut.\n2. Kaitkan adegan tersebut dengan minimal 1 konsep atau dalil dari modul "${ins.shortTopic}".\n3. Jika kamu berada di posisi tokoh utama, langkah nyata apa yang akan kamu ambil agar tetap menjaga nilai Panca Cinta?`;
    } else if (fmt.id === 'kuis_petakonsep') {
      lkpdSteps = [
        `Peta Konsep 1 Halaman: Ringkas seluruh submateri "${ins.shortTopic}" (${ins.headings.slice(0, 3).join(', ')}) menjadi bagan visual/mind-map yang mudah dibaca dalam 1 pandangan.`,
        `Penyusunan 5 Pertanyaan Pemantik: Buat 5 soal kuis interaktif berbasis kasus (HOTS) bukan sekadar hafalan definisi, lengkap dengan penjelasan jawabannya.`,
        `Pembagian Tugas Penyaji: Bagi tugas pemaparan cabang peta konsep secara merata ke setiap anggota agar tidak ada yang pasif.`,
        `Sesi Kuis & Klarifikasi: Pandu kuis cepat bersama audiens, bahas jawaban yang masih keliru secara ramah (joyful), lalu simpulkan 3 poin kunci materi.`
      ];
      taskTitle = `Refleksi Peta Konsep & Tantangan HOTS: ${ins.shortTopic}`;
      taskInstructions = `Setelah mengikuti pemaparan peta konsep dan kuis interaktif "${ins.shortTopic}":\n1. Jelaskan kembali dengan bahasamu sendiri (3–5 kalimat) hubungan antar konsep utama pada materi "${ins.shortTopic}".\n2. Pilih 1 pertanyaan kuis yang menurutmu paling menantang dan jelaskan alasan jawaban benarnya.\n3. Tuliskan 1 contoh penerapan materi ini dalam keseharianmu sebagai siswa MAN 1 Musi Banyuasin.`;
    } else if (fmt.id === 'video_podcast') {
      lkpdSteps = [
        `Riset & Storyboard Ringkas: Susun naskah video pendek/podcast 3–5 menit yang membahas "${ins.shortTopic}" secara santai, jelas, dan berlandaskan dalil (${ins.dalils.slice(0, 75)}).`,
        `Produksi Kolaboratif: Bagi peran (Host/Pewawancara, Narasumber Materi, Editor/Kameramen, Pembuat Pertanyaan Audiens) sehingga seluruh anggota berkontribusi nyata.`,
        `Penayangan & Penguatan Langsung: Tayangkan karya di kelas/galeri LMS, lalu berikan penguatan langsung tanpa mengulang bacaan teks.`,
        `Forum Tanya Jawab & Tugas Audiens: Ajak audiens menanggapi isi video/podcast dan mengisi tugas refleksi relevan di LMS.`
      ];
      taskTitle = `Tanggapan Kritis Video/Podcast: ${ins.shortTopic}`;
      taskInstructions = `Setelah menyimak tayangan video/podcast tentang "${ins.shortTopic}":\n1. Bagian penjelasan mana yang paling membantumu memahami materi ini? Mengapa?\n2. Berikan 1 contoh kasus tambahan di media sosial/lingkungan sekitar yang relevan dengan materi "${ins.shortTopic}".\n3. Rumuskan 1 pertanyaan kritis atau saran pengembangan untuk kelompok penyaji.`;
    } else {
      // studi_kasus
      lkpdSteps = [
        `Pemahaman Konsep & Dalil: Baca ulang modul "${ins.shortTopic}", tuliskan poin inti dari ${ins.headings.slice(0, 3).join('; ')}, serta catat dalil utamanya (${ins.dalils.slice(0, 80)}).`,
        `Bedah Studi Kasus Kontekstual: Angkat 1 fenomena nyata di madrasah/masyarakat${ctx ? ` terkait ${ctx}` : ''} lalu analisis sebab, dampak, dan tinjauan syariat/akhlaknya.`,
        `Perumusan Solusi & Pembagian Peran: Rumuskan 3 langkah solusi praktis ala Panca Cinta dan tetapkan pembagian tugas bicara yang adil untuk setiap anggota.`,
        `Presentasi Panel & Uji Pemahaman: Sajikan hasil LKPD secara lugas (tanpa membaca teks penuh), buka tanya jawab santun, dan berikan tugas analisis mini ke audiens.`
      ];
      taskTitle = `Analisis Studi Kasus Audiens: ${ins.shortTopic}`;
      taskInstructions = `Setelah menyimak pemaparan studi kasus tentang "${ins.shortTopic}":\n1. Ringkas dengan bahasamu sendiri inti permasalahan dan landasan dalil/konsep yang dipaparkan penyaji.\n2. Berikan 1 solusi nyata tambahan yang bisa dilakukan siswa MAN 1 Musi Banyuasin${ctx ? ` terkait ${ctx}` : ''}.\n3. Apa pelajaran terpenting (hikmah) yang akan langsung kamu praktikkan mulai hari ini?`;
    }

    const rundownItems = [
      { time: `0–${tOpen} mnt`, activity: 'Pembukaan, Pemantik Panca Cinta & Perkenalan Peran Tim', owner: 'Moderator / Ketua' },
      { time: `${tOpen}–${tOpen + tCore} mnt`, activity: `Pemaparan 3 Poin Inti & Eksekusi ${fmt.label.replace(/^[^\s]+\s/, '')}`, owner: 'Pemateri & Kreator Media' },
      { time: `${tOpen + tCore}–${tOpen + tCore + tAct} mnt`, activity: 'Tanya Jawab Interaktif & Pengerjaan Tugas Audiens', owner: 'Seluruh Anggota Tim' },
      { time: `${tOpen + tCore + tAct}–${dur} mnt`, activity: 'Kesimpulan Bersama, Refleksi & Penilaian Sebaya Objektif', owner: 'Moderator & Audiens' }
    ];
    const rundown = rundownItems.map((it) => `${it.time}: ${it.activity}${it.owner ? ` (${it.owner})` : ''}`).join(' | ');
    const taskItems = taskInstructions
      .split(/\r?\n/)
      .map((x) => x.replace(/^\d+\.\s*/, '').trim())
      .filter((x) => x && !/^Setelah\s+/i.test(x));

    return {
      moduleId: mod ? mod.id : '',
      moduleTitle: mod ? mod.title : 'Materi Kustom',
      courseTitle: ins.courseTitle,
      cpRef: (mod && mod.cpRef) || 'Kurikulum Merdeka Berbasis Cinta (KMA 1503/2025)',
      bookRef: (mod && mod.bookRef) || 'Buku Erlangga PAI MA',
      title: `${fmt.label.replace(/^[^\s]+\s/, '')}: ${ins.shortTopic}`,
      topic: ins.shortTopic,
      method: fmt.method,
      duration: dur,
      dalil: ins.dalils,
      objectives: ins.objectives,
      pemantik,
      lkpdSteps,
      keyPoints,
      rundownItems,
      rundown,
      taskTitle,
      taskItems: taskItems.length ? taskItems : [taskInstructions],
      taskInstructions,
      rubric: buildModuleAlignedRubric(focus, ins.shortTopic, fmt),
      audienceRubricEnabled: true,
      audienceRubric: buildAudienceRubric(ins.shortTopic)
    };
  }

  function createBlankPlanDraft(mod, courses) {
    const ins = extractModuleInsights(mod, courses);
    return {
      moduleId: mod ? mod.id : '',
      moduleTitle: mod ? mod.title : 'Rencana Mandiri Siswa',
      courseTitle: ins.courseTitle,
      cpRef: (mod && mod.cpRef) || 'Kurikulum Merdeka Berbasis Cinta (KMA 1503/2025)',
      bookRef: (mod && mod.bookRef) || 'Buku Erlangga PAI MA',
      title: mod ? `Rencana Mandiri: ${ins.shortTopic}` : '',
      topic: mod ? ins.shortTopic : '',
      method: PRESENTATION_METHODS[0],
      duration: 60,
      dalil: '',
      objectives: mod ? ins.objectives.slice(0, 1) : [''],
      pemantik: '',
      lkpdSteps: ['', ''],
      keyPoints: ['', ''],
      rundownItems: [
        { time: '0–10 mnt', activity: '', owner: '' },
        { time: '10–35 mnt', activity: '', owner: '' }
      ],
      rundown: '',
      taskTitle: '',
      taskItems: ['', ''],
      taskInstructions: '',
      rubric: [
        { id: 'rg1', scope: 'group', name: 'Penguasaan Materi & Dalil Kelompok', weight: 50, desc4: '', desc3: '', desc2: '', desc1: '' },
        { id: 'rg2', scope: 'group', name: 'Kreativitas Media / LKPD & Kekompakan Tim', weight: 50, desc4: '', desc3: '', desc2: '', desc1: '' }
      ],
      groupId: '',
      memberRoleRubrics: [],
      audienceRubricEnabled: true,
      audienceRubric: [
        { id: 'ra1', scope: 'audience', name: 'Pemahaman & Ketepatan Jawaban Tugas Audiens', weight: 40, desc4: '', desc3: '', desc2: '', desc1: '' },
        { id: 'ra2', scope: 'audience', name: 'Keaktifan Bertanya & Diskusi Kelas', weight: 30, desc4: '', desc3: '', desc2: '', desc1: '' },
        { id: 'ra3', scope: 'audience', name: 'Adab Menyimak & Refleksi Panca Cinta', weight: 30, desc4: '', desc3: '', desc2: '', desc1: '' }
      ]
    };
  }

  function ensurePlannerDraft(host) {
    const mods = host.modules || [];
    if (!paState.planner.moduleId && mods.length) {
      paState.planner.moduleId = mods[0].id;
    }
    const selMod = mods.find((m) => m.id === paState.planner.moduleId) || mods[0] || null;
    if (!paState.planner.draft) {
      paState.planner.draft = paState.planner.mode === 'manual'
        ? createBlankPlanDraft(selMod, host.courses)
        : generateModulePlanDraft(selMod, paState.planner, host.courses);
    }
    return { mods, selMod, draft: paState.planner.draft };
  }

  function openPrintLkpdAndRubricWindow(draft, mod, user) {
    const d = draft || {};
    const rub = Array.isArray(d.rubric) && d.rubric.length ? d.rubric : SYSTEM_RUBRIC;
    const rubGroup = rub.filter((r) => (r.scope || 'group') === 'group');
    const rubIndiv = rub.filter((r) => r.scope === 'individual');
    const rubAud = Array.isArray(d.audienceRubric) && d.audienceRubric.length ? d.audienceRubric : SYSTEM_AUDIENCE_RUBRIC;
    const wGrp = rubGroup.reduce((a, r) => a + Number(r.weight || 0), 0);
    const wInd = rubIndiv.reduce((a, r) => a + Number(r.weight || 0), 0);
    const wAud = rubAud.reduce((a, r) => a + Number(r.weight || 0), 0);
    const rItems = Array.isArray(d.rundownItems) && d.rundownItems.length ? d.rundownItems : [];
    const tItems = Array.isArray(d.taskItems) && d.taskItems.length ? d.taskItems.filter(Boolean) : [];
    const renderRubTable = (list) => `
      <table>
        <thead>
          <tr>
            <th style="width:19%">Kriteria &amp; Bobot</th>
            <th style="width:20%">Level 4 (Sangat Baik: 93–98)</th>
            <th style="width:20%">Level 3 (Baik: 85–92)</th>
            <th style="width:20%">Level 2 (Cukup: 75–84)</th>
            <th style="width:21%">Level 1 (Perlu Bimbingan: 0–74)</th>
          </tr>
        </thead>
        <tbody>
          ${list.map((r, i) => `
            <tr>
              <td><strong>${i + 1}. ${esc(r.name)}</strong><br/><em>Bobot: ${Number(r.weight || 0)}%</em></td>
              <td>${esc(r.desc4 || '-')}</td>
              <td>${esc(r.desc3 || '-')}</td>
              <td>${esc(r.desc2 || '-')}</td>
              <td>${esc(r.desc1 || '-')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    const win = window.open('', '_blank', 'width=960,height=800');
    if (!win) return;
    win.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Perencanaan LKPD, Tugas &amp; Rubrik — ${esc(d.title || 'MAN 1 Musi Banyuasin')}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; font-size: 11.5px; line-height: 1.48; margin: 0; padding: 14px; }
    .kop { display: flex; align-items: center; gap: 14px; border-bottom: 3px double #065f46; padding-bottom: 10px; margin-bottom: 14px; }
    .kop img { width: 54px; height: 54px; object-fit: contain; }
    .kop-t { flex: 1; text-align: center; }
    .kop-t h1 { font-size: 14px; margin: 0; text-transform: uppercase; color: #064e3b; }
    .kop-t h2 { font-size: 16px; margin: 2px 0; text-transform: uppercase; }
    .kop-t p { font-size: 10.5px; margin: 0; color: #475569; }
    h3 { font-size: 12.5px; background: #ecfdf5; border-left: 4px solid #047857; padding: 5px 10px; margin: 14px 0 8px; color: #064e3b; }
    h4 { font-size: 11.5px; margin: 10px 0 4px; color: #1e293b; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; color: #0f172a; }
    .meta td { border: none; padding: 3px 6px; }
    .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #f8fafc; margin-bottom: 8px; }
    ol, ul { margin: 4px 0 6px 18px; padding: 0; }
    li { margin-bottom: 4px; }
    .noprint { text-align: right; margin-bottom: 10px; }
    .noprint button { background: #047857; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    @media print { .noprint { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="noprint"><button onclick="window.print()">🖨 Cetak / Simpan sebagai PDF</button></div>
  <div class="kop">
    <img src="assets/logo-man1muba.png" onerror="this.style.display='none'" />
    <div class="kop-t">
      <h1>Kementerian Agama Republik Indonesia — Kabupaten Musi Banyuasin</h1>
      <h2>MAN 1 MUSI BANYUASIN (NPSN 10648929)</h2>
      <p>Panduan Perencanaan LKPD, Rencana Tugas Audiens &amp; Dual Rubrik Penilaian Sebaya (KBC Panca Cinta)</p>
    </div>
  </div>

  <table class="meta">
    <tr><td style="width:155px"><strong>Judul Rencana / LKPD</strong></td><td>: ${esc(d.title || '-')}</td><td style="width:120px"><strong>Penyusun</strong></td><td>: ${esc((user && user.nama) || 'Siswa / Guru')}${user && user.kelas ? ` (${esc(user.kelas)})` : ''}</td></tr>
    <tr><td><strong>Modul Berjalan</strong></td><td>: ${esc(d.moduleTitle || (mod && mod.title) || '-')}</td><td><strong>Mapel / Fase</strong></td><td>: ${esc(d.courseTitle || '-')}</td></tr>
    <tr><td><strong>Metode &amp; Durasi</strong></td><td>: ${esc(d.method || '-')} (${esc(d.duration || 60)} menit)</td><td><strong>Referensi</strong></td><td>: ${esc(d.bookRef || 'Buku Erlangga & KMA 1503/2025')}</td></tr>
    <tr><td><strong>Dalil / Landasan</strong></td><td colspan="3">: ${esc(d.dalil || '-')}</td></tr>
  </table>

  <h3>A. Tujuan Pembelajaran &amp; Pemantik Kontekstual (Panca Cinta)</h3>
  <div class="box">
    <strong>Tujuan Pembelajaran (ATP Modul):</strong>
    <ul>${(d.objectives || []).filter(Boolean).map((o) => `<li>${esc(o)}</li>`).join('') || '<li>Sesuai ATP modul berjalan</li>'}</ul>
    <strong>Pertanyaan Pemantik:</strong><br/>${esc(d.pemantik || '-')}
  </div>

  <h3>B. Perencanaan Langkah Kerja LKPD &amp; Alur Presentasi</h3>
  <div class="box">
    <strong>Langkah Kerja LKPD:</strong>
    <ol>${(d.lkpdSteps || []).filter(Boolean).map((s) => `<li>${esc(s)}</li>`).join('') || '<li>-</li>'}</ol>
    <strong>Poin Inti yang Wajib Dipahami Audiens:</strong>
    <ol>${(d.keyPoints || []).filter(Boolean).map((k) => `<li>${esc(k)}</li>`).join('') || '<li>-</li>'}</ol>
    <strong>Rundown Waktu &amp; Pembagian Peran:</strong>
    ${
      rItems.length
        ? `<table><thead><tr><th style="width:18%">Waktu</th><th>Agenda / Kegiatan</th><th style="width:26%">Penanggung Jawab</th></tr></thead><tbody>${rItems.map((it) => `<tr><td>${esc(it.time || '-')}</td><td>${esc(it.activity || '-')}</td><td>${esc(it.owner || '-')}</td></tr>`).join('')}</tbody></table>`
        : `<div>${esc(d.rundown || '-')}</div>`
    }
  </div>

  <h3>C. Rencana Tugas Relevan untuk Audiens</h3>
  <div class="box">
    ${
      d.audienceRubricEnabled === false
        ? '<em>Tidak ada tugas audiens (dinonaktifkan oleh penyaji).</em>'
        : `<strong>Judul Tugas:</strong> ${esc(d.taskTitle || '-')}<br/>
           <strong>Butir Tugas / Instruksi Audiens:</strong>
           ${tItems.length ? `<ol>${tItems.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : `<div style="white-space:pre-line;margin-top:4px;">${esc(d.taskInstructions || '-')}</div>`}`
    }
  </div>

  <h3>D1. RUBRIK PRESENTER (Digunakan Audiens untuk Menilai Kelompok &amp; Peran Khusus Tiap Anggota • Maks. 98)</h3>
  <p style="margin:2px 0 6px;color:#475569;"><em>Penilaian Presenter terdiri atas <strong>Nilai Overall Kelompok (40%)</strong> dan <strong>Nilai Peran Khusus Masing-Masing Anggota (60%, Anti Free-Rider)</strong>.</em></p>
  <h4>1) Aspek Overall Kelompok (Total Bobot: ${wGrp}%)</h4>
  ${renderRubTable(rubGroup.length ? rubGroup : rub)}
  ${
    Array.isArray(d.memberRoleRubrics) && d.memberRoleRubrics.length
      ? `<h4>2) Rubrik Khusus Per Peran Anggota Kelompok — Anti Free-Rider (${d.memberRoleRubrics.length} Anggota)</h4>
         ${d.memberRoleRubrics.map((mr, mIdx) => {
           const mw = (mr.rubric || []).reduce((a, r) => a + Number(r.weight || 0), 0);
           return `<div style="margin:6px 0 4px;font-weight:700;color:#312e81;">${mIdx + 1}. ${esc(mr.nama)} — Peran: ${esc(mr.roleLabel || 'Belum diisi')} (Total Bobot: ${mw}%)</div>${renderRubTable(mr.rubric || [])}`;
         }).join('')}`
      : (rubIndiv.length ? `<h4>2) Aspek Peran Individu Anggota Kelompok — Anti Free-Rider (Total Bobot: ${wInd}%)</h4>${renderRubTable(rubIndiv)}` : '')
  }

  <h3>D2. RUBRIK AUDIENS (Digunakan Kelompok Presenter untuk Menilai Keaktifan &amp; Jawaban Tugas Audiens • Total Bobot: ${wAud}%)</h3>
  ${
    d.audienceRubricEnabled === false
      ? '<div class="box"><em>Rubrik Audiens dinonaktifkan karena tidak ada tugas untuk audiens.</em></div>'
      : `<p style="margin:2px 0 6px;color:#475569;"><em>Digunakan kelompok presenter untuk menilai ketepatan jawaban tugas audiens, keaktifan diskusi, dan adab menyimak.</em></p>
         ${renderRubTable(rubAud)}`
  }

  <h3>E. Refleksi Integritas Penilaian Sebaya (Meneladani Al-Hasīb)</h3>
  <div class="box">
    <ol>
      <li><strong>Integritas Penilaian:</strong> Apakah nilai yang saya berikan murni berdasarkan kontribusi nyata dan kualitas karya, bukan sekadar rasa sungkan pertemanan?</li>
      <li><strong>Poin Pembelajaran:</strong> Satu ilmu atau hikmah baru apa yang paling berkesan dari modul &amp; presentasi hari ini?</li>
      <li><strong>Evaluasi Diri:</strong> Kontribusi nyata apa yang akan saya tingkatkan pada sesi berikutnya?</li>
    </ol>
  </div>
</body>
</html>`);
    win.document.close();
  }

  function renderPlannerWorkspace(host, isTeacher) {
    const { mods, selMod, draft } = ensurePlannerDraft(host);
    const courses = host.courses || [];
    if (!Array.isArray(draft.objectives) || !draft.objectives.length) draft.objectives = [''];
    if (!Array.isArray(draft.lkpdSteps) || !draft.lkpdSteps.length) draft.lkpdSteps = [''];
    if (!Array.isArray(draft.keyPoints) || !draft.keyPoints.length) draft.keyPoints = [''];
    if (!Array.isArray(draft.rundownItems) || !draft.rundownItems.length) {
      draft.rundownItems = [{ time: '0–15 mnt', activity: draft.rundown || '', owner: '' }];
    }
    if (!Array.isArray(draft.taskItems) || !draft.taskItems.length) {
      draft.taskItems = draft.taskInstructions ? [draft.taskInstructions] : [''];
    }
    if (!Array.isArray(draft.rubric) || !draft.rubric.length) draft.rubric = SYSTEM_RUBRIC.map((x) => ({ ...x }));
    if (!Array.isArray(draft.audienceRubric) || !draft.audienceRubric.length) {
      draft.audienceRubric = buildAudienceRubric(draft.topic);
    }

    const groupRub = draft.rubric.map((r, i) => ({ r, i })).filter((x) => (x.r.scope || 'group') === 'group');
    const audRub = draft.audienceRubric;

    const availGroups = isTeacher
      ? (paState.tGroups || [])
      : (paState.groups || []).filter((g) => paState.myGroupIds.includes(g.id));
    if (!Array.isArray(draft.memberRoleRubrics) || !draft.memberRoleRubrics.length) {
      const selGrp = availGroups.find((g) => g.id === draft.groupId) || availGroups[0] || null;
      draft.groupId = selGrp ? selGrp.id : '';
      draft.memberRoleRubrics = buildDefaultMemberRoleRubrics(selGrp, host.user);
    }
    const mrrList = draft.memberRoleRubrics;

    const wGrp = groupRub.reduce((a, x) => a + Number(x.r.weight || 0), 0);
    const wAud = audRub.reduce((a, r) => a + Number(r.weight || 0), 0);

    const renderRubricCard = (r, idx, kind, colorCls, canDelete) => `
      <div class="p-3.5 rounded-xl ${colorCls} space-y-2.5">
        <div class="grid grid-cols-12 gap-2 items-center">
          <div class="col-span-8 sm:col-span-9">
            <label class="block text-[10.5px] font-extrabold text-slate-800 mb-0.5">Kriteria ${idx + 1}</label>
            <input type="text" data-rb-kind="${kind}" data-rb-field="name" data-rb-idx="${idx}" value="${esc(r.name || '')}" placeholder="Nama aspek yang dinilai..." class="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-extrabold text-slate-900" />
          </div>
          <div class="col-span-3 sm:col-span-2">
            <label class="block text-[10.5px] font-extrabold text-slate-800 mb-0.5">Bobot (%)</label>
            <input type="number" min="5" max="100" data-rb-kind="${kind}" data-rb-field="weight" data-rb-idx="${idx}" value="${Number(r.weight || 25)}" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-extrabold text-center" />
          </div>
          <div class="col-span-1 flex items-end justify-end pt-4">
            ${canDelete ? `<button type="button" data-pa-del-rub="${kind}:${idx}" title="Hapus kriteria" class="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">✕</button>` : ''}
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
          <div>
            <label class="block font-extrabold text-emerald-800 mb-0.5">Level 4 • Sangat Baik (93–98) ${info('pl_level4')}</label>
            <textarea rows="2" data-rb-kind="${kind}" data-rb-field="desc4" data-rb-idx="${idx}" placeholder="Indikator sangat baik..." class="w-full p-2 rounded-lg border border-emerald-200 bg-white">${esc(r.desc4 || '')}</textarea>
          </div>
          <div>
            <label class="block font-extrabold text-sky-800 mb-0.5">Level 3 • Baik (85–92) ${info('pl_level3')}</label>
            <textarea rows="2" data-rb-kind="${kind}" data-rb-field="desc3" data-rb-idx="${idx}" placeholder="Indikator baik..." class="w-full p-2 rounded-lg border border-sky-200 bg-white">${esc(r.desc3 || '')}</textarea>
          </div>
          <div>
            <label class="block font-extrabold text-amber-800 mb-0.5">Level 2 • Cukup (75–84) ${info('pl_level2')}</label>
            <textarea rows="2" data-rb-kind="${kind}" data-rb-field="desc2" data-rb-idx="${idx}" placeholder="Indikator cukup..." class="w-full p-2 rounded-lg border border-amber-200 bg-white">${esc(r.desc2 || '')}</textarea>
          </div>
          <div>
            <label class="block font-extrabold text-rose-800 mb-0.5">Level 1 • Perlu Bimbingan (0–74) ${info('pl_level1')}</label>
            <textarea rows="2" data-rb-kind="${kind}" data-rb-field="desc1" data-rb-idx="${idx}" placeholder="Indikator kurang/pasif..." class="w-full p-2 rounded-lg border border-rose-200 bg-white">${esc(r.desc1 || '')}</textarea>
          </div>
        </div>
      </div>
    `;

    return `
      <div class="space-y-5">
        <!-- Header & Mode Switcher -->
        <div class="bg-white rounded-2xl border border-emerald-200 p-5 shadow-sm space-y-4">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div>
              <div class="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                📘 Panduan &amp; Generator Otomatis • Sesuai Modul Berjalan (${mods.length} Modul Aktif)
              </div>
              <h4 class="text-base font-extrabold text-slate-900 mt-1">Perencanaan LKPD, Rencana Tugas Audiens &amp; Dual Rubrik Objektif ${info('pa_planner')}</h4>
              <p class="text-[11.5px] text-slate-600 mt-0.5">
                Pilih modul berjalan untuk <strong>generate otomatis</strong>, atau klik <strong>+</strong> pada setiap form terpisah untuk menambah tujuan, langkah LKPD, poin inti, rundown, tugas audiens, dan kriteria rubrik kreasi Anda sendiri.
              </p>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              <button type="button" data-pa-plan-mode="auto" class="min-h-[38px] px-3.5 py-2 rounded-xl font-extrabold border transition ${paState.planner.mode === 'auto' ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'}">
                ✨ Generate Otomatis ${info('pl_mode_auto', paState.planner.mode === 'auto' ? 'light' : '')}
              </button>
              <button type="button" data-pa-plan-mode="manual" class="min-h-[38px] px-3.5 py-2 rounded-xl font-extrabold border transition ${paState.planner.mode === 'manual' ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'}">
                ✏️ Buat Sendiri (Manual) ${info('pl_mode_manual', paState.planner.mode === 'manual' ? 'light' : '')}
              </button>
            </div>
          </div>

          <!-- Form Pengaturan Generator Otomatis -->
          <div class="p-4 rounded-2xl ${paState.planner.mode === 'auto' ? 'bg-emerald-50/60 border border-emerald-200' : 'bg-indigo-50/50 border border-indigo-200'} space-y-3">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div class="md:col-span-2">
                <label class="block font-extrabold text-slate-800 mb-1">1. Pilih Modul Berjalan (Semester Aktif) ${info('pl_module')}</label>
                <select id="paPlanModuleId" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900">
                  ${
                    mods.length
                      ? mods.map((m) => {
                          const cr = courses.find((c) => c.id === m.courseId);
                          const lbl = cr ? `[${cr.subject} Kls ${cr.gradeLevel}] ${m.title}` : m.title;
                          return `<option value="${esc(m.id)}" ${paState.planner.moduleId === m.id ? 'selected' : ''}>${esc(lbl)}</option>`;
                        }).join('')
                      : '<option value="">Belum ada modul aktif (Gunakan Mode Manual)</option>'
                  }
                </select>
              </div>
              <div>
                <label class="block font-extrabold text-slate-800 mb-1">2. Bentuk LKPD &amp; Metode ${info('pl_format')}</label>
                <select id="paPlanFormat" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900">
                  ${LKPD_FORMATS.map((f) => `<option value="${esc(f.id)}" ${paState.planner.productFormat === f.id ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block font-extrabold text-slate-800 mb-1">3. Fokus Rubrik Presenter ${info('pl_rubric_focus')}</label>
                <select id="paPlanRubricFocus" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900">
                  ${RUBRIC_FOCUSES.map((rf) => `<option value="${esc(rf.id)}" ${paState.planner.rubricFocus === rf.id ? 'selected' : ''}>${esc(rf.label)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div class="md:col-span-7">
                <label class="block font-bold text-slate-700 mb-1">4. Konteks / Isu Khusus di Kelas atau Madrasah (Opsional) ${info('pl_custom_ctx')}</label>
                <input type="text" id="paPlanCustomCtx" value="${esc(paState.planner.customContext || '')}" placeholder="Mis. Etika berkomentar di grup WA kelas / budaya anti-ghibah di kantin madrasah..." class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white" />
              </div>
              <div class="md:col-span-2">
                <label class="block font-bold text-slate-700 mb-1">Durasi (Menit) ${info('pl_duration')}</label>
                <input type="number" id="paPlanDuration" min="20" max="180" value="${esc(paState.planner.duration || 60)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-center" />
              </div>
              <div class="md:col-span-3 flex flex-wrap gap-2">
                <button type="button" id="btnPaGeneratePlan" class="flex-1 min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm transition">
                  ⚡ Generate Otomatis
                </button>
                <button type="button" id="btnPaResetManualPlan" title="Kosongkan form untuk menulis sendiri dari awal" class="min-h-[38px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold">
                  🧹 Kosongkan
                </button>
              </div>
            </div>
            ${
              selMod
                ? `<div class="text-[11px] text-emerald-950 bg-white/80 rounded-xl px-3 py-2 border border-emerald-200/80">
                    <strong>📚 Referensi Modul Terpilih:</strong> ${esc(selMod.title)} • <span class="text-slate-600">${esc(selMod.cpRef || '')} • ${esc(selMod.bookRef || '')}</span>
                  </div>`
                : ''
            }
          </div>
        </div>

        <!-- BAGIAN 1 & 2: FORM TERPISAH DENGAN TOMBOL (+) -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div class="flex items-center justify-between border-b pb-2">
              <h5 class="text-sm font-extrabold text-slate-900">📋 1. Perencanaan LKPD &amp; Identitas ${info('pl_lkpd_steps')}</h5>
              <span class="text-[10.5px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">Form Terpisah (+)</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div class="sm:col-span-2">
                <label class="block font-bold text-slate-700 mb-1">Judul Rencana LKPD / Presentasi</label>
                <input type="text" id="paDraftTitle" value="${esc(draft.title || '')}" placeholder="Tulis judul LKPD atau presentasi Anda..." class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Topik / Materi Pokok</label>
                <input type="text" id="paDraftTopic" value="${esc(draft.topic || '')}" placeholder="Topik sesuai modul berjalan" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Metode Penyampaian ${info('pa_method')}</label>
                ${(() => {
                  const isCustomMethod = draft.method && !PRESENTATION_METHODS.slice(0, -1).includes(draft.method);
                  const customVal = isCustomMethod && draft.method !== 'Metode Kustom Kreasi Sendiri' ? draft.method : (draft.customMethod || '');
                  return `
                    <select id="paDraftMethod" class="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold">
                      ${PRESENTATION_METHODS.map((m) => `<option value="${esc(m)}" ${(isCustomMethod ? m === 'Metode Kustom Kreasi Sendiri' : draft.method === m) ? 'selected' : ''}>${esc(m)}</option>`).join('')}
                    </select>
                    <input type="text" id="paDraftMethodCustom" value="${esc(customVal)}" placeholder="Tulis model penyajian kreasi sendiri (mis. Talkshow Islami, Drama Monolog, Komik Strip)..." class="${isCustomMethod ? '' : 'hidden'} mt-1.5 w-full px-3 py-1.5 rounded-xl border border-indigo-300 bg-indigo-50/40 font-semibold text-indigo-950" />
                  `;
                })()}
              </div>
              <div class="sm:col-span-2">
                <label class="block font-bold text-slate-700 mb-1">Dalil Al-Qur'an / Hadis / Referensi Utama ${info('pa_dalil')}</label>
                <input type="text" id="paDraftDalil" value="${esc(draft.dalil || '')}" placeholder="Mis. QS. Al-Hujurat: 13 / HR. Bukhari..." class="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
            </div>

            <!-- Tujuan Pembelajaran (Form Terpisah +) -->
            <div class="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div class="flex items-center justify-between gap-2">
                <label class="font-extrabold text-slate-800">Tujuan Pembelajaran (${draft.objectives.length}) ${info('pl_objectives')}</label>
                <button type="button" data-pa-add-list="objectives" class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px]">+ Tambah Tujuan</button>
              </div>
              <div class="space-y-1.5">
                ${draft.objectives.map((obj, idx) => `
                  <div class="flex items-center gap-1.5">
                    <span class="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-900 font-extrabold text-[10.5px] flex items-center justify-center shrink-0">${idx + 1}</span>
                    <input type="text" data-plan-list="objectives" data-plan-idx="${idx}" value="${esc(obj)}" placeholder="Tuliskan tujuan pembelajaran ke-${idx + 1}..." class="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white" />
                    ${draft.objectives.length > 1 ? `<button type="button" data-pa-del-list="objectives:${idx}" class="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Pertanyaan Pemantik Kontekstual (Panca Cinta) ${info('pl_pemantik')}</label>
              <textarea id="paDraftPemantik" rows="2" placeholder="Tuliskan pertanyaan pemantik yang menggugah kesadaran audiens..." class="w-full p-2.5 rounded-xl border border-slate-300">${esc(draft.pemantik || '')}</textarea>
            </div>

            <!-- Langkah Kerja LKPD (Form Terpisah +) -->
            <div class="space-y-2 p-3 rounded-xl bg-emerald-50/50 border border-emerald-200">
              <div class="flex items-center justify-between gap-2">
                <label class="font-extrabold text-emerald-950">Langkah Kerja LKPD (${draft.lkpdSteps.length} Langkah) ${info('pl_lkpd_steps')}</label>
                <button type="button" data-pa-add-list="lkpdSteps" class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px]">+ Tambah Langkah</button>
              </div>
              <div class="space-y-2">
                ${draft.lkpdSteps.map((st, idx) => `
                  <div class="flex items-start gap-1.5">
                    <span class="mt-1 px-2 py-0.5 rounded-lg bg-emerald-700 text-white font-extrabold text-[10px] shrink-0">L${idx + 1}</span>
                    <textarea rows="2" data-plan-list="lkpdSteps" data-plan-idx="${idx}" placeholder="Tuliskan instruksi Langkah Kerja LKPD ke-${idx + 1}..." class="flex-1 p-2 rounded-lg border border-emerald-200 bg-white">${esc(st)}</textarea>
                    ${draft.lkpdSteps.length > 1 ? `<button type="button" data-pa-del-list="lkpdSteps:${idx}" class="mt-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- BAGIAN 2: POIN INTI (+), RUNDOWN (+) & BUTIR TUGAS AUDIENS (+) -->
          <div class="space-y-5">
            <div class="bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-4">
              <div class="flex items-center justify-between border-b pb-2">
                <h5 class="text-sm font-extrabold text-indigo-950">🎯 2. Poin Inti &amp; Rundown Sesi ${info('pa_keypoints')}</h5>
                <span class="text-[10.5px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">Form Terpisah (+)</span>
              </div>

              <!-- Poin Inti (Form Terpisah +) -->
              <div class="space-y-2 p-3 rounded-xl bg-indigo-50/50 border border-indigo-200">
                <div class="flex items-center justify-between gap-2">
                  <label class="font-extrabold text-indigo-950">Poin Inti Materi (${draft.keyPoints.length} Poin) ${info('pa_keypoints')}</label>
                  <button type="button" data-pa-add-list="keyPoints" class="px-2.5 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold text-[11px]">+ Tambah Poin</button>
                </div>
                <div class="space-y-1.5">
                  ${draft.keyPoints.map((kp, idx) => `
                    <div class="flex items-center gap-1.5">
                      <span class="w-6 h-6 rounded-lg bg-indigo-700 text-white font-extrabold text-[10.5px] flex items-center justify-center shrink-0">${idx + 1}</span>
                      <input type="text" data-plan-list="keyPoints" data-plan-idx="${idx}" value="${esc(kp)}" placeholder="Poin penting ke-${idx + 1} yang wajib dipahami audiens..." class="flex-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-white" />
                      ${draft.keyPoints.length > 1 ? `<button type="button" data-pa-del-list="keyPoints:${idx}" class="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">✕</button>` : ''}
                    </div>
                  `).join('')}
                </div>
              </div>

              <!-- Rundown Terstruktur (Form Terpisah +) -->
              <div class="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div class="flex items-center justify-between gap-2">
                  <label class="font-extrabold text-slate-800">Rundown Waktu &amp; Pembagian Peran (${draft.rundownItems.length} Sesi) ${info('pa_rundown')}</label>
                  <button type="button" id="btnPaAddRundown" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-extrabold text-[11px]">+ Tambah Sesi</button>
                </div>
                <div class="space-y-2">
                  ${draft.rundownItems.map((it, idx) => `
                    <div class="grid grid-cols-12 gap-1.5 items-center bg-white p-2 rounded-lg border border-slate-200">
                      <input type="text" data-rd-field="time" data-rd-idx="${idx}" value="${esc(it.time || '')}" placeholder="0–10 mnt" class="col-span-3 px-2 py-1.5 rounded border font-bold text-center" />
                      <input type="text" data-rd-field="activity" data-rd-idx="${idx}" value="${esc(it.activity || '')}" placeholder="Agenda / Kegiatan..." class="col-span-5 px-2 py-1.5 rounded border" />
                      <input type="text" data-rd-field="owner" data-rd-idx="${idx}" value="${esc(it.owner || '')}" placeholder="PIC / Anggota" class="col-span-3 px-2 py-1.5 rounded border font-semibold" />
                      <div class="col-span-1 text-right">
                        ${draft.rundownItems.length > 1 ? `<button type="button" data-pa-del-rd="${idx}" class="px-1.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">✕</button>` : ''}
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <!-- Rencana Tugas Audiens (Form Terpisah +) -->
            ${(() => {
              const audEnabled = draft.audienceRubricEnabled !== false;
              return `
            <div class="bg-white rounded-2xl border border-emerald-200 p-5 shadow-sm space-y-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <h5 class="text-sm font-extrabold text-emerald-950">📝 3. Rencana Tugas Relevan untuk Audiens ${info('pl_task_plan')}</h5>
                <label class="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 font-extrabold text-emerald-900 text-[11px] cursor-pointer">
                  <input type="checkbox" id="paPlanAudTaskToggle" ${audEnabled ? 'checked' : ''} class="rounded text-emerald-700" />
                  <span>Aktifkan Tugas &amp; Rubrik Audiens</span>
                </label>
              </div>
              ${
                !audEnabled
                  ? '<div class="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-slate-600 text-[11.5px]">⏸️ <strong>Tidak ada tugas untuk audiens</strong> — Rubrik Audiens ikut dinonaktifkan. Centang kembali kapan saja bila ingin menyertakan tugas audiens.</div>'
                  : `<div>
                      <label class="block font-bold text-slate-700 mb-1">Judul Tugas Audiens</label>
                      <input type="text" id="paDraftTaskTitle" value="${esc(draft.taskTitle || '')}" placeholder="Mis. Analisis Kasus & Komitmen Aksi..." class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
                    </div>
                    <div class="space-y-2 p-3 rounded-xl bg-emerald-50/50 border border-emerald-200">
                      <div class="flex items-center justify-between gap-2">
                        <label class="font-extrabold text-emerald-950">Daftar Butir / Soal Tugas Audiens (${draft.taskItems.length} Butir) ${info('pl_task_plan')}</label>
                        <button type="button" data-pa-add-list="taskItems" class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px]">+ Tambah Butir Tugas</button>
                      </div>
                      <div class="space-y-2">
                        ${draft.taskItems.map((ti, idx) => `
                          <div class="flex items-start gap-1.5">
                            <span class="mt-1 px-2 py-0.5 rounded-lg bg-emerald-700 text-white font-extrabold text-[10px] shrink-0">T${idx + 1}</span>
                            <textarea rows="2" data-plan-list="taskItems" data-plan-idx="${idx}" placeholder="Tuliskan soal/instruksi ke-${idx + 1} untuk audiens..." class="flex-1 p-2 rounded-lg border border-emerald-200 bg-white">${esc(ti)}</textarea>
                            ${draft.taskItems.length > 1 ? `<button type="button" data-pa-del-list="taskItems:${idx}" class="mt-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">✕</button>` : ''}
                          </div>
                        `).join('')}
                      </div>
                    </div>`
              }
            </div>`;
            })()}
          </div>
        </div>

        <!-- PENJELASAN PERBEDAAN 2 RUBRIK: RUBRIK PRESENTER VS RUBRIK AUDIENS -->
        <div class="bg-gradient-to-r from-amber-50 via-white to-sky-50 rounded-2xl border border-amber-200 p-5 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h5 class="text-sm font-extrabold text-slate-900">⚖️ 4. Memahami Perbedaan 2 Rubrik Penilaian Sebaya (Skor Maks. 98) ${info('pl_dual_rubric')}</h5>
            <span class="text-[11px] font-bold text-slate-600">Penilaian saling melengkapi &amp; objektif dua arah</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11.5px]">
            <div class="p-3.5 rounded-xl bg-amber-50/80 border border-amber-300 space-y-1">
              <div class="font-extrabold text-amber-950">🎤 Rubrik A — Rubrik Presenter (Audiens → Menilai Presenter) ${info('pl_rubric_presenter')}</div>
              <p class="text-slate-700 leading-relaxed">
                Digunakan oleh <strong>audiens / kelompok penilai</strong> untuk menilai penyaji yang tampil, terbagi menjadi 2 nilai transparan:
                <strong>(1) Nilai Overall Kelompok (40%)</strong> untuk kualitas materi, media LKPD &amp; kekompakan tim, dan
                <strong>(2) Nilai Peran Individu Anggota (60% • Anti Free-Rider)</strong> untuk menilai kontribusi nyata masing-masing peran (Ketua, Pemateri, Media, Moderator).
              </p>
            </div>
            <div class="p-3.5 rounded-xl bg-sky-50/80 border border-sky-300 space-y-1">
              <div class="font-extrabold text-sky-950">🙋 Rubrik B — Rubrik Audiens (Kelompok Presenter → Menilai Audiens) ${info('pl_rubric_audience')}</div>
              <p class="text-slate-700 leading-relaxed">
                Digunakan oleh <strong>kelompok presenter</strong> untuk menilai teman-teman audiens saat mengerjakan <strong>Tugas Audiens</strong>, keaktifan bertanya/menanggapi diskusi, kedalaman refleksi, dan adab menyimak selama sesi berlangsung.
              </p>
            </div>
          </div>
        </div>

        <!-- RUBRIK 4A: RUBRIK PRESENTER (OVERALL KELOMPOK + PERAN INDIVIDU) -->
        <div class="bg-white rounded-2xl border border-amber-300 p-5 shadow-sm space-y-4">
          <div class="border-b border-amber-100 pb-2.5">
            <h5 class="text-sm font-extrabold text-amber-950">🎤 4A. Editor Rubrik Presenter (Audiens Menilai Kelompok &amp; Peran Individu) ${info('pl_rubric_presenter')}</h5>
            <p class="text-[11px] text-slate-600 mt-0.5">Saat audiens menilai presentasi kelompok, sistem menghitung <strong>Nilai Overall Kelompok</strong> + <strong>Nilai Peran Individu</strong> tiap anggota agar adil &amp; anti free-rider.</p>
          </div>

          <!-- Sub-Bagian 1: Overall Kelompok -->
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-extrabold text-amber-900">🏆 Bagian 1: Kriteria Nilai Overall Kelompok (${groupRub.length} Kriteria) ${info('pa_overall_group')}</div>
              <div class="flex flex-wrap items-center gap-2">
                <span id="paWeightGrpBadge" class="px-2.5 py-1 rounded-lg font-extrabold text-[11px] ${wGrp === 100 ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-800'}">Bobot Kelompok: ${wGrp}% ${wGrp === 100 ? '✓' : '(Ideal 100%)'}</span>
                <button type="button" data-pa-add-rub="group" class="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px]">+ Tambah Kriteria Kelompok</button>
              </div>
            </div>
            <div class="space-y-2.5">
              ${groupRub.map(({ r, i }) => renderRubricCard(r, i, 'presenter', 'bg-amber-50/40 border border-amber-200', groupRub.length > 1)).join('')}
            </div>
          </div>

          <!-- Sub-Bagian 2: Peran & Rubrik Khusus Per Anggota Kelompok (Wajib Per Siswa) -->
          <div class="space-y-3 pt-3 border-t border-amber-100">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-extrabold text-indigo-950">👤 Bagian 2: Peran &amp; Rubrik Khusus Setiap Anggota Kelompok — Anti Free-Rider (${mrrList.length} Anggota) ${info('pa_role_specific')}</div>
                <p class="text-[11px] text-slate-600 mt-0.5">Setiap anggota kelompok <strong>wajib memiliki peran</strong> dan rubriknya masing-masing (mis. Ahmad = Ketua → rubrik Ketua saja). Pilih kelompok di bawah untuk memuat anggota otomatis, lalu kustomisasi bebas.</p>
              </div>
              <span class="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-900 font-extrabold text-[11px]">${mrrList.length} Anggota • Wajib Peran</span>
            </div>

            <div class="p-3 rounded-xl bg-purple-50/70 border border-purple-200 flex flex-wrap items-center gap-2">
              <label class="font-extrabold text-purple-950">👥 Kelompok:</label>
              <select id="paPlanGroupId" class="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-purple-300 bg-white font-bold text-slate-900">
                ${availGroups.length
                  ? availGroups.map((g) => `<option value="${esc(g.id)}" ${draft.groupId === g.id ? 'selected' : ''}>${esc(g.name)} (${(g.members || []).length} anggota • ${esc(g.kelas)})</option>`).join('')
                  : '<option value="">Belum ada kelompok tersimpan — isi manual di bawah</option>'
                }
              </select>
              <button type="button" id="btnPaPlanAddMember" class="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-extrabold text-[11px]">+ Tambah Anggota</button>
            </div>

            <div class="space-y-3">
              ${mrrList.map((m, mIdx) => {
                const rk = m.roleKey || inferRoleKeyFromLabel(m.roleLabel);
                const mCrits = Array.isArray(m.rubric) && m.rubric.length ? m.rubric : cloneRoleRubric(rk);
                const mw = mCrits.reduce((a, r) => a + Number(r.weight || 0), 0);
                const customLbl = rk === 'custom' && m.roleLabel && m.roleLabel !== 'Peran Kustom' ? m.roleLabel : '';
                return `
                  <div class="p-4 rounded-xl bg-indigo-50/40 border border-indigo-200 space-y-3" data-pmrr-card="${mIdx}">
                    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 pb-2.5">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="px-2 py-0.5 rounded-lg bg-indigo-700 text-white font-extrabold text-[11px]">#${mIdx + 1}</span>
                        ${m.fromGroup
                          ? `<strong class="text-sm text-slate-900">${esc(m.nama)}</strong>`
                          : `<input type="text" data-pmrr-name="${mIdx}" value="${esc(m.nama)}" required placeholder="Nama anggota kelompok..." class="px-2.5 py-1 rounded-lg border border-indigo-300 bg-white font-extrabold text-slate-900 text-xs" />`
                        }
                        <select data-pmrr-role="${mIdx}" class="px-2.5 py-1 rounded-lg border border-purple-300 bg-white font-bold text-[11px]">
                          ${Object.values(ROLE_RUBRIC_TEMPLATES).map((t) => `<option value="${esc(t.key)}" ${rk === t.key ? 'selected' : ''}>Peran: ${esc(t.label)}</option>`).join('')}
                        </select>
                        <input type="text" data-pmrr-custom="${mIdx}" value="${esc(customLbl)}" placeholder="Wajib tulis nama peran kustom..." class="${rk === 'custom' ? '' : 'hidden'} px-2.5 py-1 rounded-lg border border-purple-400 bg-white font-bold text-[11px]" />
                      </div>
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span id="paPmrrWeight_${mIdx}" class="px-2.5 py-1 rounded-lg font-extrabold text-[11px] ${mw === 100 ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-800'}">Bobot Peran: ${mw}% ${mw === 100 ? '✓' : '(Ideal 100%)'}</span>
                        <button type="button" data-pmrr-add-crit="${mIdx}" class="px-2.5 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold text-[11px]">+ Tambah Kriteria</button>
                        ${!m.fromGroup && mrrList.length > 1 ? `<button type="button" data-pmrr-del-member="${mIdx}" title="Hapus anggota" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">✕</button>` : ''}
                      </div>
                    </div>

                    <div class="space-y-2">
                      ${mCrits.map((cr, cIdx) => `
                        <div class="p-3 rounded-xl bg-white border border-indigo-200/80 space-y-2">
                          <div class="grid grid-cols-12 gap-2 items-center">
                            <div class="col-span-8 sm:col-span-9">
                              <label class="block text-[10.5px] font-extrabold text-slate-700 mb-0.5">Kriteria ${cIdx + 1} (Khusus Peran ${esc(m.roleLabel || 'Anggota')})</label>
                              <input type="text" data-pmrr-midx="${mIdx}" data-pmrr-cidx="${cIdx}" data-pmrr-cfield="name" value="${esc(cr.name || '')}" placeholder="Nama kriteria khusus peran ini..." class="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-extrabold text-slate-900" />
                            </div>
                            <div class="col-span-3 sm:col-span-2">
                              <label class="block text-[10.5px] font-extrabold text-slate-700 mb-0.5">Bobot (%)</label>
                              <input type="number" min="5" max="100" data-pmrr-midx="${mIdx}" data-pmrr-cidx="${cIdx}" data-pmrr-cfield="weight" value="${Number(cr.weight || 50)}" class="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white font-extrabold text-center" />
                            </div>
                            <div class="col-span-1 flex items-end justify-end pt-4">
                              ${mCrits.length > 1 ? `<button type="button" data-pmrr-del-crit="${mIdx}:${cIdx}" title="Hapus kriteria" class="px-2 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold">✕</button>` : ''}
                            </div>
                          </div>
                          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                            <div>
                              <label class="block font-extrabold text-emerald-800 mb-0.5">Level 4 • Sangat Baik (93–98) ${info('pl_level4')}</label>
                              <textarea rows="2" data-pmrr-midx="${mIdx}" data-pmrr-cidx="${cIdx}" data-pmrr-cfield="desc4" class="w-full p-2 rounded-lg border border-emerald-200 bg-white">${esc(cr.desc4 || '')}</textarea>
                            </div>
                            <div>
                              <label class="block font-extrabold text-sky-800 mb-0.5">Level 3 • Baik (85–92) ${info('pl_level3')}</label>
                              <textarea rows="2" data-pmrr-midx="${mIdx}" data-pmrr-cidx="${cIdx}" data-pmrr-cfield="desc3" class="w-full p-2 rounded-lg border border-sky-200 bg-white">${esc(cr.desc3 || '')}</textarea>
                            </div>
                            <div>
                              <label class="block font-extrabold text-amber-800 mb-0.5">Level 2 • Cukup (75–84) ${info('pl_level2')}</label>
                              <textarea rows="2" data-pmrr-midx="${mIdx}" data-pmrr-cidx="${cIdx}" data-pmrr-cfield="desc2" class="w-full p-2 rounded-lg border border-amber-200 bg-white">${esc(cr.desc2 || '')}</textarea>
                            </div>
                            <div>
                              <label class="block font-extrabold text-rose-800 mb-0.5">Level 1 • Perlu Bimbingan (0–74) ${info('pl_level1')}</label>
                              <textarea rows="2" data-pmrr-midx="${mIdx}" data-pmrr-cidx="${cIdx}" data-pmrr-cfield="desc1" class="w-full p-2 rounded-lg border border-rose-200 bg-white">${esc(cr.desc1 || '')}</textarea>
                            </div>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- RUBRIK 4B: RUBRIK AUDIENS (KELOMPOK PRESENTER MENILAI AUDIENS) -->
        ${(() => {
          const audEnabled = draft.audienceRubricEnabled !== false;
          return `
        <div class="bg-white rounded-2xl border border-sky-300 p-5 shadow-sm space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-3">
            <div>
              <h5 class="text-sm font-extrabold text-sky-950">🙋 4B. Editor Rubrik Audiens (Kelompok Presenter Menilai Audiens) ${info('pl_rubric_audience')}</h5>
              <p class="text-[11px] text-slate-600 mt-0.5">Otomatis terpasang saat Anda membagikan <strong>Tugas Audiens</strong>, dan bisa dinonaktifkan bila memang tidak ada tugas untuk audiens.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <label class="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sky-50 border border-sky-200 font-extrabold text-sky-950 text-[11px] cursor-pointer">
                <input type="checkbox" id="paPlanAudRubricToggle" ${audEnabled ? 'checked' : ''} class="rounded text-sky-700" />
                <span>Aktifkan Rubrik Audiens</span>
              </label>
              ${
                audEnabled
                  ? `<span id="paWeightAudBadge" class="px-2.5 py-1 rounded-lg font-extrabold text-[11px] ${wAud === 100 ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-800'}">Bobot Audiens: ${wAud}% ${wAud === 100 ? '✓' : '(Ideal 100%)'}</span>
                     <button type="button" data-pa-add-rub="audience" class="px-3 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-[11px]">+ Tambah Kriteria Audiens</button>`
                  : ''
              }
            </div>
          </div>
          ${
            !audEnabled
              ? '<div class="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-slate-600 text-[11.5px]">⏸️ <strong>Rubrik Audiens dinonaktifkan</strong> karena tidak ada tugas untuk audiens.</div>'
              : `<div class="space-y-2.5">
                  ${audRub.map((r, i) => renderRubricCard(r, i, 'audience', 'bg-sky-50/40 border border-sky-200', audRub.length > 1)).join('')}
                </div>`
          }
        </div>`;
        })()}

        <!-- ACTION BAR 1-KLIK -->
        <div class="bg-gradient-to-r from-emerald-900 to-indigo-900 text-white rounded-2xl p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="font-extrabold text-sm">🚀 Terapkan Rencana LKPD, Tugas &amp; Dual Rubrik Ini Sekarang</div>
            <div class="text-[11px] text-emerald-100 mt-0.5">Rubrik Presenter (Overall + Individu) terpasang ke Publikasi Presentasi/Karya, dan Rubrik Audiens terpasang ke Tugas Audiens.</div>
          </div>
          <div class="flex flex-wrap gap-2">
            ${
              !isTeacher
                ? `<button type="button" id="btnPaUseForPres" class="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold shadow-sm">
                    🎤 Pakai untuk Publikasi Presentasi
                  </button>
                  <button type="button" id="btnPaUseForKarya" class="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-extrabold">
                    🎨 Pakai untuk Unggah Karya
                  </button>`
                : ''
            }
            <button type="button" id="btnPaPrintLkpd" class="min-h-[40px] px-4 py-2 rounded-xl bg-white text-emerald-950 hover:bg-emerald-50 font-extrabold shadow-sm">
              🖨 Cetak / Simpan PDF LKPD &amp; Rubrik ${info('pl_print_pdf')}
            </button>
            <button type="button" id="btnPaCopyPlanText" class="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold">
              📋 Salin Teks
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function syncPlannerDraftFromDom() {
    if (!paState.planner.draft) return null;
    const d = paState.planner.draft;
    const v = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : null;
    };
    const title = v('paDraftTitle');
    if (title !== null) d.title = title;
    const topic = v('paDraftTopic');
    if (topic !== null) d.topic = topic;
    const method = v('paDraftMethod');
    if (method !== null) {
      if (method === 'Metode Kustom Kreasi Sendiri') {
        const cm = norm(v('paDraftMethodCustom') || '');
        d.customMethod = cm;
        d.method = cm || 'Metode Kustom Kreasi Sendiri';
      } else {
        d.customMethod = '';
        d.method = method;
      }
    }
    const dalil = v('paDraftDalil');
    if (dalil !== null) d.dalil = dalil;
    const pemantik = v('paDraftPemantik');
    if (pemantik !== null) d.pemantik = pemantik;
    const taskTitle = v('paDraftTaskTitle');
    if (taskTitle !== null) d.taskTitle = taskTitle;
    const audRubTgl = document.getElementById('paPlanAudRubricToggle') || document.getElementById('paPlanAudTaskToggle');
    if (audRubTgl) d.audienceRubricEnabled = Boolean(audRubTgl.checked);

    // Separate list inputs (objectives, lkpdSteps, keyPoints, taskItems)
    ['objectives', 'lkpdSteps', 'keyPoints', 'taskItems'].forEach((listName) => {
      const nodes = document.querySelectorAll(`[data-plan-list="${listName}"]`);
      if (nodes.length) {
        d[listName] = Array.from(nodes).map((el) => el.value);
      }
    });
    if (Array.isArray(d.taskItems)) {
      const nonEmpty = d.taskItems.map((x) => String(x || '').trim()).filter(Boolean);
      d.taskInstructions = nonEmpty.map((x, i) => `${i + 1}. ${x}`).join('\n');
    }

    // Separate rundown structured rows
    const rdNodes = document.querySelectorAll('[data-rd-field]');
    if (rdNodes.length && Array.isArray(d.rundownItems)) {
      rdNodes.forEach((el) => {
        const idx = Number(el.getAttribute('data-rd-idx'));
        const field = el.getAttribute('data-rd-field');
        if (d.rundownItems[idx]) d.rundownItems[idx][field] = el.value;
      });
      d.rundown = d.rundownItems
        .filter((it) => norm(it.time) || norm(it.activity))
        .map((it) => `${norm(it.time) || 'Sesi'}: ${norm(it.activity)}${norm(it.owner) ? ` (${norm(it.owner)})` : ''}`)
        .join(' | ');
    }

    // Dual Rubric fields (presenter & audience)
    document.querySelectorAll('[data-rb-field]').forEach((el) => {
      const kind = el.getAttribute('data-rb-kind') || 'presenter';
      const idx = Number(el.getAttribute('data-rb-idx'));
      const field = el.getAttribute('data-rb-field');
      const arr = kind === 'audience' ? d.audienceRubric : d.rubric;
      if (arr && arr[idx]) {
        arr[idx][field] = field === 'weight' ? Number(el.value || 0) : el.value;
      }
    });

    // Per-member role & rubric sync
    const pGrpSel = document.getElementById('paPlanGroupId');
    if (pGrpSel) d.groupId = pGrpSel.value;
    if (Array.isArray(d.memberRoleRubrics)) {
      document.querySelectorAll('[data-pmrr-card]').forEach((card) => {
        const mIdx = Number(card.getAttribute('data-pmrr-card'));
        const item = d.memberRoleRubrics[mIdx];
        if (!item) return;
        const nameInp = card.querySelector(`[data-pmrr-name="${mIdx}"]`);
        if (nameInp) item.nama = nameInp.value;
        const roleSel = card.querySelector(`[data-pmrr-role="${mIdx}"]`);
        const customInp = card.querySelector(`[data-pmrr-custom="${mIdx}"]`);
        if (roleSel) {
          item.roleKey = roleSel.value;
          const tpl = ROLE_RUBRIC_TEMPLATES[item.roleKey] || ROLE_RUBRIC_TEMPLATES.custom;
          item.roleLabel = item.roleKey === 'custom' ? norm(customInp ? customInp.value : '') : tpl.label;
        }
        card.querySelectorAll('[data-pmrr-cfield]').forEach((inp) => {
          const cIdx = Number(inp.getAttribute('data-pmrr-cidx'));
          const field = inp.getAttribute('data-pmrr-cfield');
          if (item.rubric && item.rubric[cIdx]) {
            item.rubric[cIdx][field] = field === 'weight' ? Number(inp.value || 0) : inp.value;
          }
        });
      });
    }
    return d;
  }

  function bindPlannerEvents(host, isTeacher) {
    const mods = host.modules || [];
    const courses = host.courses || [];

    document.querySelectorAll('[data-pa-plan-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const mode = btn.getAttribute('data-pa-plan-mode');
        paState.planner.mode = mode;
        const selMod = mods.find((m) => m.id === paState.planner.moduleId) || mods[0] || null;
        if (mode === 'auto') {
          paState.planner.draft = generateModulePlanDraft(selMod, paState.planner, courses);
          host.showToast('Rencana LKPD, Tugas & Dual Rubrik otomatis disesuaikan dengan modul berjalan!', 'success');
        } else {
          host.showToast('Mode Buat Sendiri aktif: gunakan tombol (+) untuk menambah item & rubrik kreasi Anda.', 'info');
        }
        host.render();
      });
    });

    const readPlannerControls = () => {
      const mEl = document.getElementById('paPlanModuleId');
      const fEl = document.getElementById('paPlanFormat');
      const rEl = document.getElementById('paPlanRubricFocus');
      const cEl = document.getElementById('paPlanCustomCtx');
      const dEl = document.getElementById('paPlanDuration');
      if (mEl) paState.planner.moduleId = mEl.value;
      if (fEl) paState.planner.productFormat = fEl.value;
      if (rEl) paState.planner.rubricFocus = rEl.value;
      if (cEl) paState.planner.customContext = cEl.value;
      if (dEl) paState.planner.duration = dEl.value || '60';
    };

    const regenerate = (toastMsg) => {
      readPlannerControls();
      const selMod = mods.find((m) => m.id === paState.planner.moduleId) || mods[0] || null;
      paState.planner.mode = 'auto';
      paState.planner.draft = generateModulePlanDraft(selMod, paState.planner, courses);
      if (toastMsg) host.showToast(toastMsg, 'success');
      host.render();
    };

    document.getElementById('paPlanModuleId')?.addEventListener('change', () => {
      readPlannerControls();
      if (paState.planner.mode === 'auto') regenerate('Rencana LKPD & Dual Rubrik diperbarui sesuai modul terpilih!');
    });
    document.getElementById('paPlanFormat')?.addEventListener('change', () => {
      readPlannerControls();
      if (paState.planner.mode === 'auto') regenerate('Format LKPD & Rencana Tugas disesuaikan!');
    });
    document.getElementById('paPlanRubricFocus')?.addEventListener('change', () => {
      readPlannerControls();
      if (paState.planner.mode === 'auto') regenerate('Kriteria Rubrik Presenter diperbarui!');
    });
    document.getElementById('paDraftMethod')?.addEventListener('change', (e) => {
      const cmEl = document.getElementById('paDraftMethodCustom');
      if (cmEl) {
        const isC = e.target.value === 'Metode Kustom Kreasi Sendiri';
        cmEl.classList.toggle('hidden', !isC);
        if (isC) cmEl.focus();
      }
    });
    document.getElementById('btnPaGeneratePlan')?.addEventListener('click', () => {
      regenerate('✨ LKPD, Rencana Tugas & Dual Rubrik berhasil di-generate otomatis dari modul berjalan!');
    });
    document.getElementById('btnPaResetManualPlan')?.addEventListener('click', () => {
      readPlannerControls();
      const selMod = mods.find((m) => m.id === paState.planner.moduleId) || mods[0] || null;
      paState.planner.mode = 'manual';
      paState.planner.draft = createBlankPlanDraft(selMod, courses);
      host.showToast('Form dikosongkan ke Mode Buat Sendiri. Gunakan tombol (+) untuk menambah item!', 'info');
      host.render();
    });

    ['paPlanAudTaskToggle', 'paPlanAudRubricToggle'].forEach((tid) => {
      document.getElementById(tid)?.addEventListener('change', (e) => {
        syncPlannerDraftFromDom();
        if (paState.planner.draft) paState.planner.draft.audienceRubricEnabled = Boolean(e.target.checked);
        host.render();
      });
    });

    // Separate list + / x handlers (objectives, lkpdSteps, keyPoints, taskItems)
    document.querySelectorAll('[data-pa-add-list]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const key = btn.getAttribute('data-pa-add-list');
        const d = paState.planner.draft;
        if (!d) return;
        d[key] = Array.isArray(d[key]) ? d[key] : [];
        d[key].push('');
        host.render();
      });
    });
    document.querySelectorAll('[data-pa-del-list]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const [key, idxStr] = String(btn.getAttribute('data-pa-del-list') || '').split(':');
        const idx = Number(idxStr);
        const d = paState.planner.draft;
        if (d && Array.isArray(d[key]) && d[key].length > 1) {
          d[key].splice(idx, 1);
          host.render();
        }
      });
    });

    // Rundown + / x handlers
    document.getElementById('btnPaAddRundown')?.addEventListener('click', () => {
      syncPlannerDraftFromDom();
      const d = paState.planner.draft;
      if (!d) return;
      d.rundownItems = Array.isArray(d.rundownItems) ? d.rundownItems : [];
      d.rundownItems.push({ time: '', activity: '', owner: '' });
      host.render();
    });
    document.querySelectorAll('[data-pa-del-rd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const idx = Number(btn.getAttribute('data-pa-del-rd'));
        const d = paState.planner.draft;
        if (d && Array.isArray(d.rundownItems) && d.rundownItems.length > 1) {
          d.rundownItems.splice(idx, 1);
          host.render();
        }
      });
    });

    // Live total bobot update for group, audience, and per-member role rubrics
    const refreshWeightBadges = () => {
      const d = paState.planner.draft;
      if (!d) return;
      const rub = d.rubric || [];
      const aud = d.audienceRubric || [];
      const wG = rub.filter((r) => (r.scope || 'group') === 'group').reduce((a, r) => a + Number(r.weight || 0), 0);
      const wA = aud.reduce((a, r) => a + Number(r.weight || 0), 0);
      const setB = (id, lbl, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = `${lbl}: ${val}% ${val === 100 ? '✓' : '(Ideal 100%)'}`;
        el.className = `px-2.5 py-1 rounded-lg font-extrabold text-[11px] ${val === 100 ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-800'}`;
      };
      setB('paWeightGrpBadge', 'Bobot Kelompok', wG);
      setB('paWeightAudBadge', 'Bobot Audiens', wA);
      (d.memberRoleRubrics || []).forEach((m, mIdx) => {
        const mw = (m.rubric || []).reduce((a, r) => a + Number(r.weight || 0), 0);
        setB(`paPmrrWeight_${mIdx}`, 'Bobot Peran', mw);
      });
    };
    document.querySelectorAll('[data-rb-field="weight"], [data-pmrr-cfield="weight"]').forEach((inp) => {
      inp.addEventListener('input', () => {
        syncPlannerDraftFromDom();
        refreshWeightBadges();
      });
    });

    // Per-member role & rubric events in Planner
    const availGroups = isTeacher
      ? (paState.tGroups || [])
      : (paState.groups || []).filter((g) => paState.myGroupIds.includes(g.id));
    document.getElementById('paPlanGroupId')?.addEventListener('change', (e) => {
      syncPlannerDraftFromDom();
      const d = paState.planner.draft;
      if (!d) return;
      d.groupId = e.target.value;
      const selGrp = availGroups.find((g) => g.id === d.groupId) || null;
      d.memberRoleRubrics = buildDefaultMemberRoleRubrics(selGrp, host.user);
      host.render();
    });
    document.getElementById('btnPaPlanAddMember')?.addEventListener('click', () => {
      syncPlannerDraftFromDom();
      const d = paState.planner.draft;
      if (!d) return;
      d.memberRoleRubrics = Array.isArray(d.memberRoleRubrics) ? d.memberRoleRubrics : [];
      const seqKeys = ['ketua', 'presenter', 'moderator', 'editor_video', 'pembuat_tugas'];
      const rk = seqKeys[d.memberRoleRubrics.length % seqKeys.length];
      const tpl = ROLE_RUBRIC_TEMPLATES[rk] || ROLE_RUBRIC_TEMPLATES.presenter;
      d.memberRoleRubrics.push({
        siswaId: `M_${Date.now()}_${d.memberRoleRubrics.length + 1}`,
        nama: `Anggota ${d.memberRoleRubrics.length + 1}`,
        fromGroup: false,
        roleKey: rk,
        roleLabel: tpl.label,
        rubric: cloneRoleRubric(rk)
      });
      host.render();
    });
    document.querySelectorAll('[data-pmrr-del-member]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const mIdx = Number(btn.getAttribute('data-pmrr-del-member'));
        const d = paState.planner.draft;
        if (d && Array.isArray(d.memberRoleRubrics) && d.memberRoleRubrics.length > 1) {
          d.memberRoleRubrics.splice(mIdx, 1);
          host.render();
        }
      });
    });
    document.querySelectorAll('[data-pmrr-role]').forEach((sel) => {
      sel.addEventListener('change', () => {
        syncPlannerDraftFromDom();
        const mIdx = Number(sel.getAttribute('data-pmrr-role'));
        const d = paState.planner.draft;
        const item = d && d.memberRoleRubrics && d.memberRoleRubrics[mIdx];
        if (!item) return;
        const newKey = sel.value;
        const tpl = ROLE_RUBRIC_TEMPLATES[newKey] || ROLE_RUBRIC_TEMPLATES.custom;
        item.roleKey = newKey;
        item.roleLabel = newKey === 'custom' ? '' : tpl.label;
        item.rubric = cloneRoleRubric(newKey);
        host.render();
      });
    });
    document.querySelectorAll('[data-pmrr-add-crit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const mIdx = Number(btn.getAttribute('data-pmrr-add-crit'));
        const d = paState.planner.draft;
        const item = d && d.memberRoleRubrics && d.memberRoleRubrics[mIdx];
        if (!item) return;
        item.rubric = Array.isArray(item.rubric) ? item.rubric : [];
        item.rubric.push({
          id: `pm_${mIdx}_${item.rubric.length + 1}`,
          scope: 'individual',
          name: `Kriteria Tambahan ${item.rubric.length + 1}`,
          weight: 20,
          desc4: 'Sangat baik menjalankan perannya',
          desc3: 'Baik & kolaboratif sesuai peran',
          desc2: 'Cukup / minimalis dalam menjalankan peran',
          desc1: 'Pasif / tidak menjalankan perannya'
        });
        host.render();
      });
    });
    document.querySelectorAll('[data-pmrr-del-crit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const [mStr, cStr] = String(btn.getAttribute('data-pmrr-del-crit') || '').split(':');
        const mIdx = Number(mStr);
        const cIdx = Number(cStr);
        const d = paState.planner.draft;
        const item = d && d.memberRoleRubrics && d.memberRoleRubrics[mIdx];
        if (item && Array.isArray(item.rubric) && item.rubric.length > 1) {
          item.rubric.splice(cIdx, 1);
          host.render();
        }
      });
    });

    // Add / delete rubric criteria per scope (group, individual, audience)
    document.querySelectorAll('[data-pa-add-rub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const scope = btn.getAttribute('data-pa-add-rub');
        const d = paState.planner.draft;
        if (!d) return;
        if (scope === 'audience') {
          d.audienceRubric = d.audienceRubric || [];
          d.audienceRubric.push({
            id: 'ra' + (d.audienceRubric.length + 1),
            scope: 'audience',
            name: `Kriteria Audiens ${d.audienceRubric.length + 1}`,
            weight: 10,
            desc4: 'Sangat baik & memenuhi indikator',
            desc3: 'Baik & cukup jelas',
            desc2: 'Cukup, perlu ditingkatkan',
            desc1: 'Kurang / tidak aktif'
          });
        } else {
          d.rubric = d.rubric || [];
          const prefix = scope === 'individual' ? 'ri' : 'rg';
          d.rubric.push({
            id: prefix + (d.rubric.length + 1),
            scope: scope === 'individual' ? 'individual' : 'group',
            name: scope === 'individual' ? `Kriteria Peran Individu ${d.rubric.length + 1}` : `Kriteria Kelompok ${d.rubric.length + 1}`,
            weight: 10,
            desc4: 'Sangat baik & objektif',
            desc3: 'Baik & cukup jelas',
            desc2: 'Cukup, perlu perbaikan',
            desc1: 'Kurang / pasif'
          });
        }
        host.render();
      });
    });

    document.querySelectorAll('[data-pa-del-rub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncPlannerDraftFromDom();
        const [kind, idxStr] = String(btn.getAttribute('data-pa-del-rub') || '').split(':');
        const idx = Number(idxStr);
        const d = paState.planner.draft;
        if (!d) return;
        if (kind === 'audience' && Array.isArray(d.audienceRubric) && d.audienceRubric.length > 1) {
          d.audienceRubric.splice(idx, 1);
          host.render();
        } else if (kind === 'presenter' && Array.isArray(d.rubric) && d.rubric.length > 1) {
          d.rubric.splice(idx, 1);
          host.render();
        }
      });
    });

    const validatePlannerMemberRoles = (d) => {
      const list = (d && d.memberRoleRubrics) || [];
      for (let i = 0; i < list.length; i++) {
        if (!norm(list[i].nama) || !norm(list[i].roleLabel)) {
          host.showToast('Setiap anggota kelompok wajib memiliki peran! Lengkapi nama & peran terlebih dahulu.', 'warning');
          return false;
        }
      }
      return true;
    };

    document.getElementById('btnPaUseForPres')?.addEventListener('click', () => {
      const d = syncPlannerDraftFromDom();
      if (!validatePlannerMemberRoles(d)) return;
      openPostCreatorModal(host, 'presentasi', d);
    });
    document.getElementById('btnPaUseForKarya')?.addEventListener('click', () => {
      const d = syncPlannerDraftFromDom();
      if (!validatePlannerMemberRoles(d)) return;
      openPostCreatorModal(host, 'karya', d);
    });
    document.getElementById('btnPaPrintLkpd')?.addEventListener('click', () => {
      const d = syncPlannerDraftFromDom();
      const selMod = mods.find((m) => m.id === (d && d.moduleId)) || mods[0] || null;
      openPrintLkpdAndRubricWindow(d, selMod, host.user);
    });
    document.getElementById('btnPaCopyPlanText')?.addEventListener('click', async () => {
      const d = syncPlannerDraftFromDom();
      if (!d) return;
      const rubG = (d.rubric || []).filter((r) => (r.scope || 'group') === 'group');
      const rubM = d.memberRoleRubrics || [];
      const rubA = d.audienceRubric || [];
      const lines = [
        `=== PERENCANAAN LKPD, TUGAS & DUAL RUBRIK (${d.moduleTitle || d.topic}) ===`,
        `Judul: ${d.title}`,
        `Metode: ${d.method} (${d.duration} menit) | Dalil: ${d.dalil}`,
        ``,
        `PEMANTIK PANCA CINTA:\n${d.pemantik}`,
        ``,
        `LANGKAH KERJA LKPD:\n${(d.lkpdSteps || []).filter(Boolean).map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
        ``,
        `POIN INTI PRESENTASI:\n${(d.keyPoints || []).filter(Boolean).map((k, i) => `${i + 1}. ${k}`).join('\n')}`,
        ``,
        `RUNDOWN:\n${d.rundown}`,
        ``,
        `RENCANA TUGAS AUDIENS — ${d.audienceRubricEnabled === false ? 'Tidak ada (dinonaktifkan)' : `${d.taskTitle}:\n${d.taskInstructions}`}`,
        ``,
        `RUBRIK PRESENTER (OVERALL KELOMPOK):\n${rubG.map((r, i) => `${i + 1}. ${r.name} (${r.weight}%) | L4: ${r.desc4}`).join('\n')}`,
        `RUBRIK PERAN KHUSUS ANGGOTA:\n${rubM.map((m, i) => `${i + 1}. ${m.nama} — Peran: ${m.roleLabel || '-'}\n   ${(m.rubric || []).map((r, j) => `(${j + 1}) ${r.name} (${r.weight}%)`).join(' | ')}`).join('\n')}`,
        `RUBRIK AUDIENS (DINILAI OLEH PRESENTER):\n${d.audienceRubricEnabled === false ? 'Dinonaktifkan (tidak ada tugas audiens)' : rubA.map((r, i) => `${i + 1}. ${r.name} (${r.weight}%) | L4: ${r.desc4}`).join('\n')}`
      ];
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        host.showToast('Ringkasan LKPD, Tugas & Dual Rubrik disalin ke clipboard!', 'success');
      } catch (e) {
        host.showToast('Silakan gunakan tombol Cetak / PDF untuk menyimpan dokumen.', 'info');
      }
    });
  }

  /* ===================== 1. PORTAL SISWA: PENILAIAN SEBAYA & PRESENTASI ===================== */
  function renderStudentTab(host) {
    if (!paState.stuLoaded) {
      return `<div class="bg-white rounded-2xl border p-10 text-center text-xs font-bold text-emerald-800">Memuat Ruang Penilaian Sebaya, Presentasi &amp; Kelompok...</div>`;
    }
    const u = host.user || {};
    const myPostsCnt = paState.posts.filter((p) => p.authorId === u.id || paState.myGroupIds.includes(p.groupId)).length;
    const myReviewsCnt = paState.reviews.filter((r) => r.reviewerId === u.id).length;

    return `
      <div class="space-y-5 text-xs">
        <!-- Header Banner KBC Diferensiasi -->
        <div class="bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div class="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full bg-white/15 text-emerald-100">
                🤝 Diferensiasi Pembelajaran (KBC Panca Cinta) • Jalur Karya, Presentasi &amp; Penilaian Sebaya
              </div>
              <h3 class="text-lg sm:text-xl font-extrabold mt-1.5">Penilaian Sebaya, Studio Presentasi &amp; Kelompok Cerdas</h3>
              <p class="text-emerald-100 mt-1 leading-relaxed">
                Opsi pembelajaran aktif selain Modul &amp; Ulangan Harian! Unggah karya/presentasi Anda, pilih audiens &amp; penilai, buat rubrik objektif sendiri, dan nilai kontribusi nyata setiap teman secara jujur (meneladani <em>al-Hasīb</em>).
              </p>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              <button type="button" id="btnPaNewKarya" class="min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold shadow-sm transition">
                + Upload Tugas &amp; Karya ${info('pa_upload_karya')}
              </button>
              <button type="button" id="btnPaNewPresentasi" class="min-h-[42px] px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-extrabold transition">
                🎤 Upload Presentasi + Tugas ${info('pa_prep_pres', 'light')}
              </button>
            </div>
          </div>

          <!-- Sub-Tabs Navigasi -->
          <div class="flex flex-wrap gap-2 pt-2 border-t border-white/15">
            <button type="button" data-pa-stu-sub="gallery" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.stuSubTab === 'gallery' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              🖼️ Galeri Karya &amp; Penilaian (${paState.posts.length}) ${info('pa_gallery', paState.stuSubTab === 'gallery' ? '' : 'light')}
            </button>
            <button type="button" data-pa-stu-sub="planner" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.stuSubTab === 'planner' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              📘 Panduan LKPD, Tugas &amp; Rubrik ${info('pa_planner', paState.stuSubTab === 'planner' ? '' : 'light')}
            </button>
            <button type="button" data-pa-stu-sub="studio" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.stuSubTab === 'studio' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              🎤 Presentasi &amp; Tugas Audiens (${paState.tasks.length}) ${info('pa_studio', paState.stuSubTab === 'studio' ? '' : 'light')}
            </button>
            <button type="button" data-pa-stu-sub="groups" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.stuSubTab === 'groups' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              👥 Kelompok &amp; Wawancara (${paState.groups.length}) ${info('pa_groups', paState.stuSubTab === 'groups' ? '' : 'light')}
            </button>
            <div class="ml-auto hidden sm:flex items-center gap-3 text-[11px] text-emerald-100 font-bold">
              <span>Karya Anda: <strong class="text-white">${myPostsCnt}</strong></span>
              <span>•</span>
              <span>Penilaian Diberikan: <strong class="text-white">${myReviewsCnt}</strong></span>
            </div>
          </div>
        </div>

        ${
          paState.stuSubTab === 'gallery'
            ? renderStudentGallerySub(host)
            : paState.stuSubTab === 'planner'
            ? renderPlannerWorkspace(host, false)
            : paState.stuSubTab === 'studio'
            ? renderStudentStudioSub(host)
            : renderStudentGroupsSub(host)
        }
      </div>
    `;
  }

  function renderStudentGallerySub(host) {
    const u = host.user || {};
    const todoTasks = (paState.tasks || []).filter((t) => !(t.creatorId === u.id || paState.myGroupIds.includes(t.groupId)));
    const myCreatedTasks = (paState.tasks || []).filter((t) => t.creatorId === u.id || paState.myGroupIds.includes(t.groupId));
    const todoPendingCnt = todoTasks.filter((t) => !(paState.taskSubmissions || []).some((s) => s.taskId === t.id && s.siswaId === u.id)).length;
    const toGradePendingCnt = myCreatedTasks.reduce((acc, t) => acc + (paState.taskSubmissions || []).filter((s) => s.taskId === t.id && s.score === null).length, 0);

    const list = paState.posts.filter((p) => {
      if (paState.galleryFilter === 'karya') return p.postKind !== 'presentasi';
      if (paState.galleryFilter === 'presentasi') return p.postKind === 'presentasi';
      if (paState.galleryFilter === 'mine') return p.authorId === u.id || paState.myGroupIds.includes(p.groupId);
      return true;
    });

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
          <div class="flex flex-wrap gap-1.5">
            ${[
              ['all', `Semua (${paState.posts.length})`],
              ['karya', '🎨 Karya / Tugas'],
              ['presentasi', '🎤 Presentasi'],
              ['mine', '📌 Milik Saya / Kelompok Saya'],
              ['tasks', `📝 Kerjakan / Nilai Tugas (${todoPendingCnt + toGradePendingCnt})`]
            ].map(([k, lbl]) => `
              <button type="button" data-pa-gal-filter="${k}" class="px-3 py-1.5 rounded-xl font-extrabold transition ${paState.galleryFilter === k ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}">${lbl}</button>
            `).join('')}
          </div>
          <span class="text-[11px] text-slate-500 font-semibold">Penilaian objektif berbasis rubrik &amp; komentar (maks. 98)</span>
        </div>

        ${
          paState.galleryFilter === 'tasks'
            ? `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="bg-white rounded-2xl border border-emerald-200 p-5 shadow-sm space-y-3">
                  <div class="flex items-center justify-between border-b pb-2">
                    <h4 class="text-sm font-extrabold text-emerald-950">✍️ Tugas Audiens untuk Anda Kerjakan (${todoTasks.length}) ${info('pa_gallery_tasks_tab')}</h4>
                    <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10.5px]">${todoPendingCnt} Belum Dikerjakan</span>
                  </div>
                  ${
                    todoTasks.length === 0
                      ? '<div class="p-6 text-center text-slate-400">Tidak ada tugas audiens dari teman/kelompok lain saat ini.</div>'
                      : todoTasks.map((t) => {
                          const mySub = (paState.taskSubmissions || []).find((s) => s.taskId === t.id && s.siswaId === u.id);
                          return `
                            <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                              <div class="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div class="font-extrabold text-slate-900">${esc(t.title)}</div>
                                  <div class="text-[10.5px] text-slate-500">Oleh ${esc(t.groupName ? `${t.groupName} (${t.creatorName})` : t.creatorName)}</div>
                                </div>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${mySub ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}">
                                  ${mySub ? (mySub.score !== null ? `✓ Dinilai (${mySub.score})` : '✓ Terkumpul') : '⏳ Belum Dikerjakan'}
                                </span>
                              </div>
                              <p class="text-[11px] text-slate-600 line-clamp-2 whitespace-pre-line">${esc(t.instructions || '')}</p>
                              <div class="flex justify-end">
                                <button type="button" data-pa-do-task="${esc(t.id)}" class="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px]">
                                  ${mySub ? '✏️ Perbarui Jawaban' : '✍️ Kerjakan Tugas Sekarang'}
                                </button>
                              </div>
                            </div>
                          `;
                        }).join('')
                  }
                </div>

                <div class="bg-white rounded-2xl border border-sky-200 p-5 shadow-sm space-y-3">
                  <div class="flex items-center justify-between border-b pb-2">
                    <h4 class="text-sm font-extrabold text-sky-950">📋 Jawaban Audiens untuk Anda Nilai (${myCreatedTasks.length})</h4>
                    <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10.5px]">${toGradePendingCnt} Menunggu Nilai</span>
                  </div>
                  ${
                    myCreatedTasks.length === 0
                      ? '<div class="p-6 text-center text-slate-400">Anda/kelompok belum membuat Tugas Audiens.</div>'
                      : myCreatedTasks.map((t) => {
                          const subs = (paState.taskSubmissions || []).filter((s) => s.taskId === t.id);
                          const ungraded = subs.filter((s) => s.score === null).length;
                          return `
                            <div class="p-3.5 rounded-xl border border-sky-200 bg-sky-50/40 space-y-2">
                              <div class="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div class="font-extrabold text-slate-900">${esc(t.title)}</div>
                                  <div class="text-[10.5px] text-slate-500">${subs.length} jawaban masuk • ${ungraded} belum dinilai</div>
                                </div>
                                <button type="button" data-pa-view-task-subs="${esc(t.id)}" class="px-3.5 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-[11px]">
                                  📋 Lihat &amp; Nilai (${subs.length})
                                </button>
                              </div>
                            </div>
                          `;
                        }).join('')
                  }
                </div>
              </div>`
            : list.length === 0
            ? `<div class="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
                <div class="text-2xl">🤝</div>
                <div class="font-extrabold text-slate-700">Belum ada karya atau presentasi yang dipublikasikan.</div>
                <p class="text-slate-500">Klik <strong>+ Upload Tugas &amp; Karya</strong> atau <strong>🎤 Upload Presentasi + Tugas</strong> di atas untuk memulai penilaian sebaya!</p>
              </div>`
            : `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${list.map((p) => renderPostCard(p, u, false)).join('')}
              </div>`
        }
      </div>
    `;
  }

  function renderPostCard(p, user, isTeacher) {
    const isOwner = !isTeacher && (p.authorId === user.id || paState.myGroupIds.includes(p.groupId));
    const canAssess = !isTeacher && canStudentAssessPost(p, user, paState.myGroupIds);
    const reviewsList = isTeacher ? paState.tReviews : paState.reviews;
    const groupsList = isTeacher ? paState.tGroups : paState.groups;
    const tasksList = isTeacher ? paState.tTasks : paState.tasks;
    const subsList = isTeacher ? paState.tTaskSubs : paState.taskSubmissions;
    const memberScores = computePostMemberScores(p, reviewsList, groupsList);
    const postRevs = (reviewsList || []).filter((r) => r.postId === p.id);
    const totalReviews = postRevs.length;
    const totalFlags = memberScores.reduce((a, m) => a + m.flagCnt, 0);
    const plan = p.plan || {};
    const isCollective = plan.assessorGradingMode === 'group_collective';
    const grpVals = postRevs
      .map((rv) => (rv.criteriaScores && rv.criteriaScores._groupOverallScore !== undefined ? Number(rv.criteriaScores._groupOverallScore) : null))
      .filter((v) => v !== null && !isNaN(v));
    const avgGroupOverall = grpVals.length ? clamp(Math.round(grpVals.reduce((a, b) => a + b, 0) / grpVals.length), 0, 98) : null;
    const recentComments = [];
    const seenCmt = new Set();
    postRevs.slice().sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))).forEach((rv) => {
      const txt = norm(rv.commentText);
      const key = `${rv.reviewerId}|${txt}`;
      if (txt && !seenCmt.has(key) && recentComments.length < 2) {
        seenCmt.add(key);
        recentComments.push(rv);
      }
    });
    const linkedTasks = (tasksList || []).filter((t) => t.postId === p.id);

    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-3.5">
        <div class="space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${p.postKind === 'presentasi' ? 'bg-indigo-100 text-indigo-900' : 'bg-emerald-100 text-emerald-900'}">
                ${p.postKind === 'presentasi' ? '🎤 PRESENTASI' : '🎨 KARYA / TUGAS'}
              </span>
              <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">Kelas ${esc(p.kelas)}</span>
              <span class="px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-bold text-[10px]">👁 Audiens: ${esc(scopeLabel(p.audienceScope))}</span>
              <span class="px-2 py-0.5 rounded-full bg-purple-50 text-purple-800 font-bold text-[10px]">⚖️ Penilai: ${esc(scopeLabel(p.assessorScope))}</span>
              <span class="px-2 py-0.5 rounded-full ${isCollective ? 'bg-amber-100 text-amber-900' : 'bg-teal-50 text-teal-800'} font-bold text-[10px]">
                ${isCollective ? '👥 Nilai Kolektif Kelompok' : '👤 Nilai Individu'}
              </span>
              ${plan.allowInternalPeerAssess ? `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 font-bold text-[10px]">🤝 Nilai Internal${plan.allowInternalSelfAssess ? ' + Diri' : ''}</span>` : ''}
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${p.assessmentEnabled ? 'bg-emerald-50 text-emerald-800 border border-emerald-300' : 'bg-slate-100 text-slate-500 border border-slate-300'}">
              ${p.assessmentEnabled ? '🟢 Penilaian Aktif' : '⏸️ Penilaian Nonaktif'}
            </span>
          </div>

          <div>
            <h4 class="text-sm sm:text-base font-extrabold text-slate-900">${esc(p.title)}</h4>
            <div class="text-[11px] text-slate-500 mt-0.5">
              Oleh <strong>${esc(p.groupName ? `${p.groupName} (Ketua: ${p.authorName})` : p.authorName)}</strong>
              ${p.topic ? ` • Topik: <strong>${esc(p.topic)}</strong>` : ''} • ${fmtDate(p.createdAt)}
            </div>
          </div>

          ${p.description ? `<p class="text-slate-700 leading-relaxed whitespace-pre-line">${esc(p.description)}</p>` : ''}

          ${
            p.postKind === 'presentasi' && (plan.method || (plan.keyPoints && plan.keyPoints.length))
              ? `<div class="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-1 text-[11px]">
                  ${plan.method ? `<div><strong>Metode Penyampaian:</strong> ${esc(plan.method)} ${plan.mode === 'guided' ? '<span class="px-1.5 py-0.5 rounded bg-indigo-200 text-indigo-900 font-bold text-[9.5px]">Dipandu LMS</span>' : ''}</div>` : ''}
                  ${plan.keyPoints && plan.keyPoints.length ? `<div><strong>Poin Inti Pemahaman:</strong> ${esc(plan.keyPoints.join(' • '))}</div>` : ''}
                  ${plan.dalil ? `<div><strong>Dalil/Referensi:</strong> <em>${esc(plan.dalil)}</em></div>` : ''}
                </div>`
              : ''
          }

          ${
            p.fileUrl
              ? `<div class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span>📎</span>
                  <a href="${esc(p.fileUrl)}" target="_blank" rel="noopener" class="font-extrabold text-emerald-700 hover:underline truncate">${esc(p.fileName || p.fileUrl)}</a>
                </div>`
              : ''
          }

          <!-- Rincian Nilai Overall Kelompok & Per Peran Individu (Anti Free-Rider) -->
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div class="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-extrabold text-slate-700">
              <span>📊 Nilai Objektif Per Peran Individu (${totalReviews} ulasan • Rubrik ${p.rubricMode === 'custom' ? 'Mandiri Siswa' : 'Sistem'})</span>
              <div class="flex items-center gap-1.5">
                ${avgGroupOverall !== null ? `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900">🏆 Tim: ${avgGroupOverall}</span>` : ''}
                ${isTeacher && totalFlags > 0 ? `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800">🚨 ${totalFlags} Bias</span>` : ''}
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              ${memberScores.map((ms) => `
                <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200">
                  <div class="min-w-0">
                    <div class="font-bold text-slate-900 truncate">${esc(ms.nama)}</div>
                    <div class="text-[9.5px] text-slate-500 truncate">🎯 ${esc(ms.role)} • ${ms.reviewCount} ${isCollective ? 'kel./penilai' : 'penilai'}${ms.customRubric ? ' • Rubrik Khusus' : ''}${ms.teacherOverride ? ' • ✓ Mediasi' : ''}</div>
                  </div>
                  <span class="px-2 py-0.5 rounded-lg font-extrabold text-xs ${ms.finalScore != null ? (ms.finalScore >= 75 ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900') : 'bg-slate-100 text-slate-400'}">
                    ${ms.finalScore != null ? ms.finalScore : '—'}
                  </span>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Komentar Sebaya Terbaru Langsung di Galeri -->
          ${
            recentComments.length
              ? `<div class="p-2.5 rounded-xl bg-amber-50/50 border border-amber-200/80 space-y-1 text-[11px]">
                  <div class="font-extrabold text-amber-950 text-[10.5px]">💬 Komentar Terbaru (${totalReviews} total ulasan):</div>
                  ${recentComments.map((rv) => `
                    <div class="bg-white/90 px-2.5 py-1.5 rounded-lg border border-amber-100 flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <span class="font-bold text-slate-800">${esc(rv.reviewerGroupName ? `${rv.reviewerGroupName} (${rv.reviewerName})` : rv.reviewerName)}</span>
                        <span class="text-slate-500">→ ${esc(rv.targetMemberName)}:</span>
                        <span class="text-slate-700">"${esc(rv.commentText.slice(0, 120))}${rv.commentText.length > 120 ? '...' : ''}"</span>
                      </div>
                      <span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 font-extrabold text-[10px] shrink-0">${rv.finalScore}</span>
                    </div>
                  `).join('')}
                </div>`
              : ''
          }

          <!-- Tugas Audiens Terpadu Langsung di Galeri Karya -->
          ${
            linkedTasks.length
              ? `<div class="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2 text-[11px]">
                  ${linkedTasks.map((t) => {
                    const tSubs = (subsList || []).filter((s) => s.taskId === t.id);
                    const mySub = !isTeacher ? tSubs.find((s) => s.siswaId === user.id) : null;
                    return `
                      <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                          <div class="font-extrabold text-sky-950">📝 Tugas Audiens: ${esc(t.title)}</div>
                          <span class="px-2 py-0.5 rounded-full bg-white border border-sky-200 text-sky-800 font-bold text-[10px]">${tSubs.length} jawaban masuk</span>
                        </div>
                        <div class="text-slate-600 line-clamp-2 whitespace-pre-line">${esc(t.instructions || '')}</div>
                        <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                          ${
                            !isTeacher && !isOwner
                              ? `<button type="button" data-pa-do-task="${esc(t.id)}" class="min-h-[32px] px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px] transition">
                                  ${mySub ? `✏️ Edit Jawaban${mySub.score !== null ? ` (Nilai: ${mySub.score})` : ''}` : '✍️ Kerjakan Tugas'}
                                </button>`
                              : ''
                          }
                          <button type="button" data-pa-view-task-subs="${esc(t.id)}" class="min-h-[32px] px-3 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-[11px] transition">
                            📋 Lihat &amp; Nilai Jawaban (${tSubs.length})
                          </button>
                        </div>
                      </div>
                    `;
                  }).join('<hr class="border-sky-200 my-1.5" />')}
                </div>`
              : ''
          }
        </div>

        <!-- Tombol Aksi -->
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-pa-view-detail="${esc(p.id)}" class="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 font-bold text-slate-700 transition">
              💬 Komentar &amp; Rubrik
            </button>
            ${
              isOwner || isTeacher
                ? `<button type="button" data-pa-edit-post="${esc(p.id)}" class="min-h-[36px] px-3 py-1.5 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold transition">
                    ✏️ Edit Karya
                  </button>
                  <button type="button" data-pa-toggle-assess="${esc(p.id)}" data-next-enabled="${p.assessmentEnabled ? '0' : '1'}" class="min-h-[36px] px-3 py-1.5 rounded-xl border font-bold transition ${p.assessmentEnabled ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100' : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'}">
                    ${p.assessmentEnabled ? '⏸️ Nonaktifkan Nilai' : '▶️ Aktifkan Nilai'}
                  </button>
                  ${
                    p.groupId
                      ? `<button type="button" data-pa-toggle-int-peer="${esc(p.id)}" data-next-val="${plan.allowInternalPeerAssess ? '0' : '1'}" class="min-h-[36px] px-3 py-1.5 rounded-xl border font-bold transition ${plan.allowInternalPeerAssess ? 'border-indigo-300 bg-indigo-50 text-indigo-900' : 'border-slate-300 bg-slate-50 text-slate-600'}">
                          ${plan.allowInternalPeerAssess ? '🤝 Nilai Tim: ON' : '🤝 Nilai Tim: OFF'}
                        </button>
                        ${
                          plan.allowInternalPeerAssess
                            ? `<button type="button" data-pa-toggle-int-self="${esc(p.id)}" data-next-val="${plan.allowInternalSelfAssess ? '0' : '1'}" class="min-h-[36px] px-3 py-1.5 rounded-xl border font-bold transition ${plan.allowInternalSelfAssess ? 'border-purple-300 bg-purple-50 text-purple-900' : 'border-slate-300 bg-slate-50 text-slate-600'}">
                                ${plan.allowInternalSelfAssess ? '🪞 Nilai Diri: ON' : '🪞 Nilai Diri: OFF'}
                              </button>`
                            : ''
                        }
                        <button type="button" data-pa-group-report="${esc(p.groupId)}" class="min-h-[36px] px-3 py-1.5 rounded-xl border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold transition">
                          📄 Laporan Akhir
                        </button>`
                      : ''
                  }
                  <button type="button" data-pa-del-post="${esc(p.id)}" class="min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold transition">
                    🗑️ Hapus
                  </button>`
                : ''
            }
          </div>
          ${
            canAssess
              ? `<button type="button" data-pa-open-assess="${esc(p.id)}" class="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm transition">
                  ⭐ Nilai &amp; Komentari
                </button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  /* ===================== SUB-TAB 2 SISWA: STUDIO PRESENTASI & TUGAS AUDIENS ===================== */
  function renderStudentStudioSub(host) {
    const u = host.user || {};
    return `
      <div class="space-y-5">
        <!-- Panduan Konsep Presentasi Dipandu LMS -->
        <div class="bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 class="text-sm font-extrabold text-indigo-950">🧭 Konsep Persiapan Presentasi Dipandu LMS (Agar Mudah Dipahami Audiens)</h4>
              <p class="text-[11px] text-slate-600 mt-0.5">Menjawab refleksi semester sebelumnya: setiap penyaji/kelompok dipandu menyusun 4 langkah terstruktur (atau memilih Mode Bebas) sebelum tampil di kelas.</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button type="button" id="btnPaOpenPlannerShortcut" class="min-h-[38px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold shadow-sm">
                📘 Generate LKPD &amp; Rubrik
              </button>
              <button type="button" id="btnPaStartGuidedPres" class="min-h-[38px] px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold shadow-sm">
                🎤 Buat Rencana Presentasi
              </button>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px]">
            <div class="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200">
              <div class="font-extrabold text-indigo-900">1. Peran Nyata Anggota ${info('pa_antifreerider')}</div>
              <p class="text-slate-600 mt-1">Setiap anggota wajib memiliki peran terukur (Pemateri, Media, Moderator, Notulis) agar tidak ada penumpang gelap.</p>
            </div>
            <div class="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200">
              <div class="font-extrabold text-emerald-900">2. Peta 3 Poin Inti &amp; Dalil ${info('pa_keypoints')}</div>
              <p class="text-slate-600 mt-1">Tulis 3 hal terpenting + dalil/contoh nyata supaya audiens langsung paham isi materi tanpa membaca teks panjang.</p>
            </div>
            <div class="p-3 rounded-xl bg-amber-50/60 border border-amber-200">
              <div class="font-extrabold text-amber-900">3. Metode Joyful Learning ${info('pa_method')}</div>
              <p class="text-slate-600 mt-1">Pilih metode aktif (Storytelling, Studi Kasus, Role-Play, Debat, Kuis) lengkap dengan rundown waktu.</p>
            </div>
            <div class="p-3 rounded-xl bg-purple-50/60 border border-purple-200">
              <div class="font-extrabold text-purple-900">4. Tugas Relevan &amp; Rubrik ${info('pl_task_plan')}</div>
              <p class="text-slate-600 mt-1">Buat tugas relevan bagi audiens/kelompok tertentu serta tentukan rubrik penilaian objektif mandiri.</p>
            </div>
          </div>
        </div>

        <!-- Daftar Tugas Relevan dari Penyaji / Kelompok untuk Audiens -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
            <h4 class="text-sm font-extrabold text-slate-900">📝 Tugas Relevan dari Penyaji / Kelompok untuk Audiens (${paState.tasks.length}) ${info('pl_task_plan')}</h4>
            <span class="text-[11px] text-slate-500">Audiens mengerjakan langsung &amp; penyaji/teman sebaya menilai secara objektif</span>
          </div>
          ${
            paState.tasks.length === 0
              ? '<div class="p-8 text-center rounded-xl border border-dashed border-slate-300 text-slate-400">Belum ada tugas audiens di kelas Anda. Tugas audiens dapat langsung disertakan saat mempublikasikan <strong>🎤 Buat Rencana Presentasi</strong> atau <strong>+ Upload Tugas &amp; Karya</strong>.</div>'
              : `<div class="space-y-3">
                  ${paState.tasks.map((t) => {
                    const subs = paState.taskSubmissions.filter((s) => s.taskId === t.id);
                    const mySub = subs.find((s) => s.siswaId === u.id);
                    const isCreator = t.creatorId === u.id || paState.myGroupIds.includes(t.groupId);
                    return `
                      <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div class="flex flex-wrap items-center gap-1.5">
                              <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 font-extrabold text-[10px]">Tugas Audiens • ${esc(t.kelas)}</span>
                              <span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold text-[10px]">Target: ${t.targetType === 'students' ? 'Siswa Tertentu' : t.targetType === 'groups' ? 'Kelompok Tertentu' : 'Seluruh Kelas'}</span>
                            </div>
                            <div class="font-extrabold text-sm text-slate-900 mt-1">${esc(t.title)}</div>
                            <div class="text-[11px] text-slate-500">Dibuat oleh <strong>${esc(t.groupName ? `${t.groupName} (${t.creatorName})` : t.creatorName)}</strong> • ${subs.length} jawaban masuk</div>
                          </div>
                          <div class="flex flex-wrap gap-1.5">
                            ${
                              !isCreator
                                ? `<button type="button" data-pa-do-task="${esc(t.id)}" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">
                                    ${mySub ? '✏️ Perbarui Jawaban' : '✍️ Kerjakan Tugas'}
                                  </button>`
                                : ''
                            }
                            <button type="button" data-pa-view-task-subs="${esc(t.id)}" class="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-extrabold">
                              📋 Lihat &amp; Nilai Jawaban (${subs.length})
                            </button>
                          </div>
                        </div>
                        <p class="text-slate-700 leading-relaxed whitespace-pre-line">${esc(t.instructions)}</p>
                        ${
                          mySub
                            ? `<div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 font-semibold">
                                ✓ Anda sudah mengumpulkan jawaban${mySub.score !== null ? ` • Nilai: <strong>${mySub.score}</strong> (${esc(mySub.comment || 'Dinilai')})` : ' • Menunggu penilaian sebaya'}
                              </div>`
                            : ''
                        }
                      </div>
                    `;
                  }).join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }

  /* ===================== SUB-TAB 3 SISWA: KELOMPOK MANUAL & WAWANCARA KEPRIBADIAN ===================== */
  function renderStudentGroupsSub(host) {
    const u = host.user || {};
    const iv = paState.myInterview || {};
    const topicOptions = Array.from(new Set((host.modules || []).map((m) => m.title).filter(Boolean))).slice(0, 14);
    const chosenTopics = Array.isArray(iv.preferredTopics) ? iv.preferredTopics : [];

    return `
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <!-- Kiri: Form Wawancara Kepribadian & Minat Materi untuk Kelompok Acak Cerdas -->
        <form id="formPaInterview" class="xl:col-span-6 bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-3.5">
          <div class="flex flex-wrap items-start justify-between gap-2 border-b pb-2.5">
            <div>
              <h4 class="text-sm font-extrabold text-indigo-950">🧠 Form Wawancara Kepribadian &amp; Minat Materi (Kelompok Acak Cerdas) ${info('pa_interview')}</h4>
              <p class="text-[11px] text-slate-600 mt-0.5">Isi jujur sesuai karakter Anda. Setelah semua peserta kelas mengisi, Guru akan meng-approve dan men-generate kelompok seimbang (campuran pemimpin, pembicara, kreator &amp; peneliti).</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${iv.status === 'terbentuk' ? 'bg-emerald-100 text-emerald-900' : iv.siswaId ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}">
              ${iv.status === 'terbentuk' ? '✅ Kelompok Terbentuk' : iv.siswaId ? '⏳ Menunggu Approval Guru' : 'Belum Mengisi'}
            </span>
          </div>

          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700">
            Partisipasi Kelas ${esc(u.kelas)}: <strong class="text-indigo-800">${paState.classInterviewCount} siswa</strong> telah mengisi form wawancara ini.
          </div>

          <div>
            <label class="block font-bold text-slate-700 mb-1">1. Gaya Belajar &amp; Kepribadian Dominan Anda ${info('pa_learning_style')}</label>
            <select name="learningStyle" class="w-full px-3 py-2 rounded-xl border font-bold bg-white">
              ${LEARNING_STYLES.map((ls) => `<option value="${esc(ls.id)}" ${iv.learningStyle === ls.id ? 'selected' : ''}>${esc(ls.label)}</option>`).join('')}
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-slate-700 mb-1">2. Peran Paling Nyaman di Kelompok ${info('pa_team_role')}</label>
              <select name="preferredRole" class="w-full px-3 py-2 rounded-xl border font-bold bg-white">
                ${TEAM_ROLES.map((r) => `<option value="${esc(r)}" ${iv.preferredRole === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">3. Kenyamanan Bicara di Depan Kelas (1–5) ${info('pa_speaking')}</label>
              <select name="speakingComfort" class="w-full px-3 py-2 rounded-xl border font-bold bg-white">
                <option value="1" ${Number(iv.speakingComfort) === 1 ? 'selected' : ''}>1 — Sangat Gugup (Lebih nyaman di balik layar)</option>
                <option value="2" ${Number(iv.speakingComfort) === 2 ? 'selected' : ''}>2 — Agak Gugup (Bisa bicara bagian singkat)</option>
                <option value="3" ${Number(iv.speakingComfort || 3) === 3 ? 'selected' : ''}>3 — Cukup Percaya Diri</option>
                <option value="4" ${Number(iv.speakingComfort) === 4 ? 'selected' : ''}>4 — Percaya Diri &amp; Komunikatif</option>
                <option value="5" ${Number(iv.speakingComfort) === 5 ? 'selected' : ''}>5 — Sangat Suka Public Speaking / Memimpin</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block font-bold text-slate-700 mb-1">4. Pilih 1–2 Materi yang Paling Menarik untuk Anda Presentasikan</label>
            <div class="max-h-36 overflow-y-auto p-2.5 rounded-xl bg-slate-50 border space-y-1">
              ${
                topicOptions.length
                  ? topicOptions.map((tp) => `
                    <label class="flex items-center gap-2 cursor-pointer text-[11px] font-semibold">
                      <input type="checkbox" name="prefTopic" value="${esc(tp)}" ${chosenTopics.includes(tp) ? 'checked' : ''} class="rounded text-indigo-700" />
                      <span>${esc(tp)}</span>
                    </label>
                  `).join('')
                  : `<input type="text" name="customPrefTopic" value="${esc(chosenTopics.join(', '))}" placeholder="Tuliskan topik materi yang Anda minati..." class="w-full px-2.5 py-1.5 rounded-lg border bg-white" />`
              }
            </div>
          </div>

          <div>
            <label class="block font-bold text-slate-700 mb-1">5. Catatan Kolaborasi / Kekuatan Diri Anda</label>
            <textarea name="collabNote" rows="2" placeholder="Mis. Saya mahir Canva & editing video, senang diskusi aktif..." class="w-full p-2.5 rounded-xl border">${esc(iv.collabNote || '')}</textarea>
          </div>

          <button type="submit" class="w-full min-h-[42px] py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold shadow-sm transition">
            ✓ Simpan Form Wawancara &amp; Daftar Kelompok Acak
          </button>
        </form>

        <!-- Kanan: Kelompok Manual & Daftar Kelompok Kelas -->
        <div class="xl:col-span-6 space-y-4">
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
              <div>
                <h4 class="text-sm font-extrabold text-slate-900">👥 Kelompok di Kelas ${esc(u.kelas)} (${paState.groups.length})</h4>
                <p class="text-[11px] text-slate-500">Bisa bentuk kelompok sendiri (manual) atau menggunakan kelompok hasil wawancara.</p>
              </div>
              <button type="button" id="btnPaCreateManualGroup" class="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">
                + Buat Kelompok Manual
              </button>
            </div>

            ${
              paState.groups.length === 0
                ? '<div class="p-8 text-center rounded-xl border border-dashed border-slate-300 text-slate-400">Belum ada kelompok di kelas Anda. Buat kelompok manual atau isi form wawancara di samping.</div>'
                : `<div class="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    ${paState.groups.map((g) => {
                      const isMine = paState.myGroupIds.includes(g.id);
                      return `
                        <div class="p-3.5 rounded-xl border ${isMine ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/60'} space-y-2">
                          <div class="flex flex-wrap items-center justify-between gap-1.5">
                            <div class="font-extrabold text-sm text-slate-900">${esc(g.name)} ${isMine ? '<span class="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[9.5px]">Kelompok Anda</span>' : ''}</div>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${g.creationMode === 'interview_auto' ? 'bg-indigo-100 text-indigo-900' : 'bg-slate-200 text-slate-700'}">
                              ${g.creationMode === 'interview_auto' ? '🧠 Hasil Wawancara (Approve Guru)' : '✋ Manual Siswa'}
                            </span>
                          </div>
                          ${g.topic ? `<div class="text-[11px] font-semibold text-emerald-900">📚 Materi: ${esc(g.topic)}</div>` : ''}
                          <div class="flex flex-wrap gap-1.5">
                            ${(g.members || []).map((m) => `
                              <span class="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[10.5px] font-semibold">
                                <strong>${esc(m.nama)}</strong> <span class="text-slate-500">(${esc(m.role || 'Anggota')}${m.personality ? ` • ${esc(m.personality)}` : ''})</span>
                              </span>
                            `).join('')}
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  /* ===================== 2. PORTAL GURU: MONITORING PENILAIAN SEBAYA, KELOMPOK & REKAP EXCEL ===================== */
  function renderTeacherTab(host) {
    if (!paState.tLoaded) {
      return `<div class="bg-white rounded-2xl border p-10 text-center text-xs font-bold text-emerald-800">Memuat Monitor Penilaian Sebaya, Presentasi &amp; Kelompok Cerdas...</div>`;
    }
    const allClasses = Array.from(new Set((host.students || []).filter((s) => s.jenis !== 'uji_coba' && s.kelas).map((s) => norm(s.kelas).toUpperCase()))).sort();
    const flaggedCount = paState.tReviews.filter((r) => (r.fairnessFlags || []).length > 0).length;
    const pendingIvCount = paState.tInterviews.filter((iv) => iv.status !== 'terbentuk').length;

    return `
      <div class="space-y-5 text-xs">
        <div class="bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div class="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider px-3 py-0.5 rounded-full bg-white/15 text-emerald-100">
                🤝 Monitor Langsung Guru • Triangulasi Asesmen &amp; Diferensiasi Pembelajaran
              </div>
              <h3 class="text-lg sm:text-xl font-extrabold mt-1.5">Monitor Penilaian Sebaya, Presentasi &amp; Kelompok Wawancara</h3>
              <p class="text-emerald-100 mt-1">Pantau karya &amp; objektivitas penilaian siswa, approve pengelompokan acak berbasis wawancara kepribadian, lakukan mediasi/override nilai, dan ekspor Excel rekap nilai sebaya.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select id="paTeacherFilterKelas" class="min-h-[38px] px-3 py-2 rounded-xl bg-white text-slate-900 font-extrabold">
                <option value="all">Semua Kelas</option>
                ${allClasses.map((k) => `<option value="${esc(k)}" ${paState.tFilterKelas === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
              </select>
              <button type="button" id="btnPaExportExcel" class="min-h-[38px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-extrabold shadow-sm">
                ⬇ Export Rekap Excel (.XLSX)
              </button>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 pt-2 border-t border-white/15">
            <button type="button" data-pa-t-sub="monitor" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.tSubTab === 'monitor' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              📊 Monitor Karya &amp; Objektivitas (${paState.tPosts.length})${flaggedCount ? ` • 🚨 ${flaggedCount}` : ''} ${info('pa_bias_flag', paState.tSubTab === 'monitor' ? '' : 'light')}
            </button>
            <button type="button" data-pa-t-sub="planner" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.tSubTab === 'planner' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              📘 Generator LKPD, Tugas &amp; Rubrik ${info('pa_planner', paState.tSubTab === 'planner' ? '' : 'light')}
            </button>
            <button type="button" data-pa-t-sub="groups" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.tSubTab === 'groups' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              👥 Approval Kelompok Wawancara (${pendingIvCount} siap) ${info('pa_interview', paState.tSubTab === 'groups' ? '' : 'light')}
            </button>
            <button type="button" data-pa-t-sub="recap" class="min-h-[38px] px-4 py-2 rounded-xl font-extrabold transition ${paState.tSubTab === 'recap' ? 'bg-white text-emerald-950 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}">
              📋 Rekap Daftar Nilai Sebaya ${info('t_peer', paState.tSubTab === 'recap' ? '' : 'light')}
            </button>
          </div>
        </div>

        ${
          paState.tSubTab === 'monitor'
            ? renderTeacherMonitorSub(host)
            : paState.tSubTab === 'planner'
            ? renderPlannerWorkspace(host, true)
            : paState.tSubTab === 'groups'
            ? renderTeacherGroupsSub(host, allClasses)
            : renderTeacherRecapSub(host)
        }
      </div>
    `;
  }

  function renderTeacherMonitorSub(host) {
    const posts = paState.tPosts.filter((p) => paState.tFilterKelas === 'all' || norm(p.kelas).toUpperCase() === paState.tFilterKelas);
    const flaggedReviews = paState.tReviews.filter((r) => (r.fairnessFlags || []).length > 0);
    return `
      <div class="space-y-4">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Total Karya &amp; Presentasi</div>
            <div class="text-2xl font-extrabold text-slate-900 mt-1">${posts.length}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Total Penilaian Sebaya</div>
            <div class="text-2xl font-extrabold text-emerald-700 mt-1">${paState.tReviews.length}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div class="text-slate-500 font-semibold">Tugas Audiens Aktif</div>
            <div class="text-2xl font-extrabold text-indigo-700 mt-1">${paState.tTasks.length}</div>
          </div>
          <div class="bg-white p-4 rounded-2xl border ${flaggedReviews.length ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200'} shadow-sm">
            <div class="${flaggedReviews.length ? 'text-rose-800' : 'text-slate-500'} font-semibold">Indikasi Bias / Tidak Objektif</div>
            <div class="text-2xl font-extrabold ${flaggedReviews.length ? 'text-rose-700' : 'text-slate-400'} mt-1">${flaggedReviews.length}</div>
          </div>
        </div>

        ${
          posts.length === 0
            ? '<div class="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-400">Belum ada karya atau presentasi siswa pada filter kelas ini.</div>'
            : `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${posts.map((p) => renderPostCard(p, host.user, true)).join('')}
              </div>`
        }
      </div>
    `;
  }

  function renderTeacherGroupsSub(host, allClasses) {
    const targetCls = paState.tFilterKelas !== 'all' ? paState.tFilterKelas : (allClasses[0] || 'XII.A');
    const ivs = paState.tInterviews.filter((iv) => norm(iv.kelas).toUpperCase() === targetCls);
    const grps = paState.tGroups.filter((g) => paState.tFilterKelas === 'all' || norm(g.kelas).toUpperCase() === paState.tFilterKelas);

    return `
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <!-- Kiri: Panel Approval & Generate Kelompok Seimbang -->
        <form id="formPaTeacherGenGroups" class="xl:col-span-5 bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-3.5">
          <div class="border-b pb-2.5">
            <h4 class="text-sm font-extrabold text-indigo-950">✅ Approve &amp; Generate Kelompok Acak Seimbang</h4>
            <p class="text-[11px] text-slate-600 mt-0.5">Algoritma otomatis membagi siswa berdasarkan hasil form wawancara agar setiap kelompok memiliki campuran Pemimpin, Pembicara, Kreator Media &amp; Peneliti Materi.</p>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block font-bold text-slate-700 mb-1">Kelas Target</label>
              <select id="paGenKelas" name="kelas" class="w-full px-3 py-2 rounded-xl border font-extrabold bg-white">
                ${allClasses.map((k) => `<option value="${esc(k)}" ${targetCls === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Jumlah Kelompok</label>
              <input type="number" name="groupCount" min="2" max="12" value="5" class="w-full px-3 py-2 rounded-xl border font-extrabold text-center" />
            </div>
          </div>
          <div class="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div class="flex items-center justify-between gap-2">
              <label class="font-bold text-slate-700">Daftar Materi Kelompok (Opsional)</label>
              <button type="button" id="btnPaAddGenTopic" class="px-2.5 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold text-[11px]">+ Tambah Materi</button>
            </div>
            <div id="paGenTopicsList" class="space-y-1.5">
              ${[1, 2, 3].map((n) => `
                <div class="flex items-center gap-1.5" data-gen-topic-row>
                  <span class="w-6 h-6 rounded bg-indigo-100 text-indigo-900 font-extrabold text-[10px] flex items-center justify-center shrink-0">K${n}</span>
                  <input type="text" name="genTopicItem" placeholder="Materi Kelompok ${n} (mis. Bab ${n}...)" class="flex-1 px-2.5 py-1.5 rounded-lg border bg-white" />
                  <button type="button" data-del-gen-topic class="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 font-bold">
            Siswa Kelas <strong>${esc(targetCls)}</strong> yang sudah mengisi wawancara: <strong class="text-base">${ivs.length}</strong> siswa.
          </div>
          <button type="submit" ${ivs.length < 2 ? 'disabled' : ''} class="w-full min-h-[42px] py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold shadow-sm ${ivs.length < 2 ? 'opacity-50' : ''}">
            ⚡ Approve &amp; Generate Kelompok Kelas ${esc(targetCls)}
          </button>

          <!-- Daftar Responden Wawancara Kelas Ini -->
          <div class="pt-2 border-t space-y-1.5 max-h-64 overflow-y-auto">
            <div class="font-extrabold text-slate-700 text-[11px]">Daftar Siswa Sudah Mengisi Wawancara (${ivs.length}):</div>
            ${
              ivs.length === 0
                ? '<div class="text-slate-400 italic">Belum ada siswa di kelas ini yang mengisi wawancara.</div>'
                : ivs.map((iv) => `
                  <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-[11px]">
                    <div>
                      <div class="font-bold text-slate-900">${esc(iv.studentName)}</div>
                      <div class="text-[10px] text-slate-500">${esc(iv.learningStyle)} • Peran: <strong>${esc(iv.preferredRole)}</strong> • Bicara: ${iv.speakingComfort}/5</div>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${iv.status === 'terbentuk' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">${iv.status === 'terbentuk' ? 'Terbentuk' : 'Siap'}</span>
                  </div>
                `).join('')
            }
          </div>
        </form>

        <!-- Kanan: Daftar Seluruh Kelompok Terbentuk -->
        <div class="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h4 class="text-sm font-extrabold text-slate-900 border-b pb-2">👥 Kelompok Aktif (${grps.length} Kelompok)</h4>
          ${
            grps.length === 0
              ? '<div class="p-8 text-center text-slate-400">Belum ada kelompok yang terbentuk.</div>'
              : `<div class="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  ${grps.map((g) => `
                    <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="font-extrabold text-sm text-slate-900">${esc(g.name)} <span class="text-slate-500 font-semibold">• Ketua: ${esc(g.leaderName)}</span></div>
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${g.creationMode === 'interview_auto' ? 'bg-indigo-100 text-indigo-900' : 'bg-slate-200 text-slate-700'}">
                          ${g.creationMode === 'interview_auto' ? '🧠 Auto-Wawancara' : '✋ Manual'}
                        </span>
                      </div>
                      ${g.topic ? `<div class="text-[11px] font-bold text-emerald-800">📚 Materi: ${esc(g.topic)}</div>` : ''}
                      <div class="flex flex-wrap gap-1.5">
                        ${(g.members || []).map((m) => `<span class="px-2 py-1 rounded-lg bg-white border text-[10.5px] font-semibold">${esc(m.nama)} <span class="text-slate-500">(${esc(m.role || 'Anggota')})</span></span>`).join('')}
                      </div>
                    </div>
                  `).join('')}
                </div>`
          }
        </div>
      </div>
    `;
  }

  function renderTeacherRecapSub(host) {
    const students = (host.students || []).filter((s) => s.jenis !== 'uji_coba' && (paState.tFilterKelas === 'all' || norm(s.kelas).toUpperCase() === paState.tFilterKelas)).slice(0, 150);
    const posts = paState.tPosts.filter((p) => paState.tFilterKelas === 'all' || norm(p.kelas).toUpperCase() === paState.tFilterKelas).slice(0, 8);

    return `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="p-4 border-b flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 class="text-sm font-extrabold text-slate-900">📋 Rekap Daftar Nilai Penilaian Sebaya &amp; Presentasi (${students.length} Siswa)</h4>
            <p class="text-[11px] text-slate-500">Format mengikuti Daftar Nilai per pemaparan/karya + Rata-Rata Akhir (NAH) otomatis masuk ke Perkiraan Rapor.</p>
          </div>
        </div>
        <div class="overflow-x-auto max-h-[480px]">
          <table class="w-full text-left border-collapse text-[11px]">
            <thead class="bg-slate-50 border-b sticky top-0 text-[10px] font-extrabold uppercase text-slate-500">
              <tr>
                <th class="py-2.5 px-3">No</th>
                <th class="py-2.5 px-3 min-w-[170px]">Nama Siswa</th>
                <th class="py-2.5 px-2">Kelas</th>
                ${posts.map((p, i) => `<th class="py-2.5 px-2 text-center" title="${esc(p.title)}">Karya/Pemaparan ${i + 1}</th>`).join('')}
                <th class="py-2.5 px-3 text-center bg-emerald-50 text-emerald-900">NAH Sebaya</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${students.map((st, idx) => {
                const avg = paState.tPeerAvgs[st.id];
                return `<tr class="hover:bg-slate-50">
                  <td class="py-2 px-3 font-bold">${idx + 1}</td>
                  <td class="py-2 px-3 font-bold text-slate-900">${esc(st.nama)}</td>
                  <td class="py-2 px-2 font-bold">${esc(st.kelas)}</td>
                  ${posts.map((p) => {
                    const ms = computePostMemberScores(p, paState.tReviews, paState.tGroups).find((x) => x.siswaId === st.id);
                    const sc = ms && ms.finalScore != null ? ms.finalScore : '—';
                    return `<td class="py-2 px-2 text-center font-bold ${sc !== '—' ? 'text-slate-900' : 'text-slate-300'}">${sc}</td>`;
                  }).join('')}
                  <td class="py-2 px-3 text-center font-extrabold text-sm ${avg != null ? 'text-emerald-700 bg-emerald-50/40' : 'text-slate-300'}">${avg != null ? avg : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ===================== MODALS: UPLOAD & EDIT TUGAS / KARYA TERPADU + TUGAS AUDIENS + RUBRIK PER PERAN ===================== */
  function openPostCreatorModal(host, kind, prefill, editOpts) {
    const u = host.user || {};
    const ep = editOpts && editOpts.post ? editOpts.post : null;
    const isEdit = Boolean(ep);
    const isTeacherEdit = Boolean(editOpts && editOpts.isTeacher);
    const epPlan = ep && ep.plan ? ep.plan : {};
    const effectiveKind = isEdit ? (ep.postKind === 'presentasi' ? 'presentasi' : 'karya') : kind;
    const isPres = effectiveKind === 'presentasi';
    const pf = prefill || null;
    const mods = host.modules || [];
    const courses = host.courses || [];
    const allGroupsList = isTeacherEdit ? (paState.tGroups || []) : (paState.groups || []);
    const allTasksList = isTeacherEdit ? (paState.tTasks || []) : (paState.tasks || []);
    const existingLinkedTask = isEdit ? (allTasksList.find((t) => t.postId === ep.id) || null) : null;
    const targetKelas = isEdit ? (ep.kelas || u.kelas || '') : (u.kelas || '');
    const targetGrade = isEdit ? (ep.gradeLevel || u.gradeLevel || '10') : (u.gradeLevel || '10');
    const myGroups = isTeacherEdit
      ? allGroupsList.filter((g) => !targetKelas || norm(g.kelas).toUpperCase() === norm(targetKelas).toUpperCase() || (ep && g.id === ep.groupId))
      : paState.groups.filter((g) => paState.myGroupIds.includes(g.id) || (ep && g.id === ep.groupId));
    const allPeers = isTeacherEdit
      ? (host.students || []).filter((s) => s.jenis !== 'uji_coba').map((s) => ({ id: s.id, nama: s.nama, kelas: s.kelas }))
      : (paState.peers || []);
    const peersSameClass = allPeers.filter((p) => p.id !== u.id && norm(p.kelas).toUpperCase() === norm(targetKelas).toUpperCase());
    const peersOtherClass = allPeers.filter((p) => norm(p.kelas).toUpperCase() !== norm(targetKelas).toUpperCase()).slice(0, 120);
    const otherGroupsInClass = allGroupsList.filter((g) => norm(g.kelas).toUpperCase() === norm(targetKelas).toUpperCase() && !(isTeacherEdit ? (ep && g.id === ep.groupId) : paState.myGroupIds.includes(g.id)));

    const initTitle = isEdit ? (ep.title || '') : (pf ? pf.title : '');
    const initTopic = isEdit ? (ep.topic || '') : (pf ? pf.topic : '');
    const initGroupId = isEdit ? (ep.groupId || '') : ((pf && pf.groupId) ? pf.groupId : (myGroups[0] && isPres ? myGroups[0].id : ''));
    const initPlanMode = isEdit ? (epPlan.mode || 'guided') : 'guided';
    const initMethod = isEdit ? (epPlan.method || '') : (pf ? pf.method : '');
    const initDalil = isEdit ? (epPlan.dalil || '') : (pf ? pf.dalil : '');
    const initKeyPoints = isEdit
      ? (Array.isArray(epPlan.keyPoints) && epPlan.keyPoints.length ? epPlan.keyPoints : ['', '', ''])
      : ((pf && Array.isArray(pf.keyPoints) && pf.keyPoints.length) ? pf.keyPoints : ['', '', '']);
    const initRundown = isEdit
      ? (Array.isArray(epPlan.rundownItems) && epPlan.rundownItems.length ? epPlan.rundownItems : [{ time: '0–10 mnt', activity: '', owner: '' }, { time: '10–35 mnt', activity: '', owner: '' }])
      : ((pf && Array.isArray(pf.rundownItems) && pf.rundownItems.length) ? pf.rundownItems : [{ time: '0–10 mnt', activity: '', owner: '' }, { time: '10–35 mnt', activity: '', owner: '' }]);
    const initFileUrl = isEdit ? (ep.fileUrl && !String(ep.fileUrl).startsWith('#local-file:') ? ep.fileUrl : '') : '';
    const initAudienceScope = isEdit ? (ep.audienceScope || 'class') : 'class';
    const initAssessorScope = isEdit ? (ep.assessorScope || 'class') : 'class';
    const initAssessorTargets = isEdit && Array.isArray(ep.assessorTargets) ? ep.assessorTargets : [];
    const initGradingMode = isEdit && epPlan.assessorGradingMode === 'group_collective' ? 'group_collective' : 'individual';
    const initAssessEnabled = isEdit ? (ep.assessmentEnabled !== false) : true;
    const initRubricMode = isEdit ? (ep.rubricMode === 'custom' ? 'custom' : 'system') : (pf && Array.isArray(pf.rubric) && pf.rubric.length ? 'custom' : 'system');
    const preRubric = isEdit
      ? (Array.isArray(ep.rubric) && ep.rubric.length ? ep.rubric : null)
      : (pf && Array.isArray(pf.rubric) && pf.rubric.length ? pf.rubric : null);

    const savedMrrMap = {};
    const sourceMrr = isEdit && Array.isArray(epPlan.memberRoleRubrics)
      ? epPlan.memberRoleRubrics
      : (pf && Array.isArray(pf.memberRoleRubrics) ? pf.memberRoleRubrics : []);
    sourceMrr.forEach((m) => {
      if (!m) return;
      if (m.siswaId) savedMrrMap[m.siswaId] = m;
      if (m.nama) savedMrrMap['name:' + norm(m.nama).toLowerCase()] = m;
    });

    const initIncludeAudTask = isEdit ? Boolean(existingLinkedTask) : Boolean(pf && pf.audienceRubricEnabled !== false && pf.taskTitle);
    const initAudTaskTitle = isEdit ? (existingLinkedTask ? existingLinkedTask.title : '') : (pf ? pf.taskTitle : '');
    const initAudTaskTargetType = isEdit && existingLinkedTask ? (existingLinkedTask.targetType || 'class') : 'class';
    const preAudRubric = isEdit && existingLinkedTask && Array.isArray(existingLinkedTask.rubric) && existingLinkedTask.rubric.length
      ? existingLinkedTask.rubric
      : (isEdit && Array.isArray(epPlan.audienceRubric) && epPlan.audienceRubric.length
        ? epPlan.audienceRubric
        : (pf && Array.isArray(pf.audienceRubric) && pf.audienceRubric.length ? pf.audienceRubric : SYSTEM_AUDIENCE_RUBRIC));
    const preTaskItems = isEdit && existingLinkedTask && existingLinkedTask.instructions
      ? existingLinkedTask.instructions.split(/\r?\n/).map((x) => x.replace(/^\d+\.\s*/, '').trim()).filter(Boolean)
      : (pf && Array.isArray(pf.taskItems) && pf.taskItems.filter(Boolean).length
        ? pf.taskItems.filter(Boolean)
        : pf && pf.taskInstructions
        ? pf.taskInstructions.split(/\r?\n/).map((x) => x.replace(/^\d+\.\s*/, '').trim()).filter(Boolean)
        : ['']);
    const preMethodIsCustom = Boolean(initMethod) && !PRESENTATION_METHODS.slice(0, -1).includes(initMethod);
    const preMethodCustomVal = preMethodIsCustom && initMethod !== 'Metode Kustom Kreasi Sendiri' ? initMethod : (pf && pf.customMethod ? pf.customMethod : '');
    const preDesc = isEdit
      ? (ep.description || '')
      : (pf
        ? [
            pf.pemantik ? `Pemantik: ${pf.pemantik}` : '',
            Array.isArray(pf.lkpdSteps) && pf.lkpdSteps.length ? `Langkah LKPD:\n${pf.lkpdSteps.map((s, i) => `${i + 1}. ${s}`).join('\n')}` : ''
          ].filter(Boolean).join('\n\n')
        : '');

    host.openModal(`
      <form id="formPaCreatePost" class="p-6 space-y-4 text-xs max-h-[92vh] overflow-y-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold ${isEdit ? 'text-indigo-700' : 'text-emerald-700'} uppercase">${isEdit ? '✏️ Edit Karya, Presentasi &amp; Tugas Terpublikasi' : '🚀 Upload Tugas, Karya &amp; Presentasi Terpadu (1 Kali Post)'}</span>
            <h3 class="text-lg font-extrabold text-slate-900">${isEdit ? `Perbarui: ${esc(ep.title)}` : 'Publikasikan Karya/Presentasi + Atur Peran Anggota &amp; Tugas Audiens'}</h3>
            <p class="text-[11px] text-slate-500 mt-0.5">${isEdit ? 'Perubahan tersimpan langsung tanpa menghapus nilai atau komentar sebaya yang sudah masuk.' : 'Kelompok cukup posting <strong>satu kali</strong> di sini: karya/slide, rubrik khusus tiap peran anggota, mode penilaian, serta tugas untuk audiens (bisa dinonaktifkan bila tidak ada).'}</p>
          </div>
          <button type="button" id="btnClsPaCreate" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        ${
          !isEdit && mods.length
            ? `<div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center gap-2">
                <span class="font-extrabold text-emerald-950">✨ Auto-Isi dari Modul Berjalan:</span>
                <select id="paModalAutoMod" class="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white font-bold">
                  ${mods.map((m) => {
                    const cr = courses.find((c) => c.id === m.courseId);
                    return `<option value="${esc(m.id)}" ${pf && pf.moduleId === m.id ? 'selected' : ''}>${esc(cr ? `[${cr.subject}] ` : '')}${esc(m.title)}</option>`;
                  }).join('')}
                </select>
                <button type="button" id="btnPaModalAutoFillPost" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">
                  ⚡ Isi Otomatis
                </button>
              </div>`
            : ''
        }

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-700 mb-1">Judul Tugas / Karya / Presentasi *</label>
            <input type="text" name="title" required value="${esc(initTitle)}" placeholder="Mis. Pemaparan & Poster Bab 2: Tasamuh & Musawah di Era Digital" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Jenis Publikasi</label>
            <select name="postKind" id="paPostKindSel" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white">
              <option value="presentasi" ${isPres ? 'selected' : ''}>🎤 Presentasi &amp; Karya</option>
              <option value="karya" ${!isPres ? 'selected' : ''}>🎨 Karya / Tugas Mandiri</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Topik / Bab Materi</label>
            <input type="text" name="topic" value="${esc(initTopic)}" placeholder="Mis. Asmaul Husna / Etika Bergaul" class="w-full px-3 py-2 rounded-xl border border-slate-300" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-slate-700 mb-1">Individu atau Kelompok (Pilih Kelompok untuk Mengatur Peran &amp; Rubrik Per Anggota)</label>
            <select name="groupId" id="paPostGroupId" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white">
              <option value="" ${!initGroupId ? 'selected' : ''}>👤 Individu (${esc(isEdit ? ep.authorName : u.nama)})</option>
              ${myGroups.map((g) => `<option value="${esc(g.id)}" ${initGroupId === g.id ? 'selected' : ''}>👥 ${esc(g.name)} (${(g.members || []).length} anggota)</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- PANEL PERENCANAAN PRESENTASI (MUNCUL SAAT JENIS = PRESENTASI) -->
        <div id="paPresPlanBox" class="${isPres ? '' : 'hidden'} p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-extrabold text-indigo-950">🧭 Perencanaan Presentasi &amp; Model Penyajian ${info('pa_plan_mode')}</div>
            <select name="planMode" class="px-2.5 py-1 rounded-lg border border-indigo-300 bg-white font-bold">
              <option value="guided" ${initPlanMode === 'guided' ? 'selected' : ''}>✨ Dipandu Sistem LMS (Terstruktur)</option>
              <option value="free" ${initPlanMode === 'free' ? 'selected' : ''}>🕊️ Mode Bebas (Atur Sendiri)</option>
            </select>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="block font-bold text-indigo-900 mb-1">Metode Penyampaian (Joyful Learning) ${info('pa_method')}</label>
              <select name="planMethod" id="paModalPlanMethod" class="w-full px-2.5 py-2 rounded-lg border bg-white font-bold">
                ${PRESENTATION_METHODS.map((m) => `<option value="${esc(m)}" ${(preMethodIsCustom ? m === 'Metode Kustom Kreasi Sendiri' : initMethod === m) ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
              <input type="text" name="planMethodCustom" id="paModalMethodCustom" value="${esc(preMethodCustomVal)}" placeholder="Tulis model penyajian kreasi sendiri (mis. Talkshow Islami, Drama Monolog, Komik Strip)..." class="${preMethodIsCustom ? '' : 'hidden'} mt-1.5 w-full px-2.5 py-1.5 rounded-lg border border-indigo-400 bg-white font-semibold text-indigo-950" />
            </div>
            <div>
              <label class="block font-bold text-indigo-900 mb-1">Dalil / Referensi Utama ${info('pa_dalil')}</label>
              <input type="text" name="planDalil" value="${esc(initDalil)}" placeholder="Mis. QS. Al-Hujurat: 13 / Hadis Akhlak" class="w-full px-2.5 py-2 rounded-lg border bg-white" />
            </div>
          </div>
          <div class="space-y-2 p-3 rounded-xl bg-white/80 border border-indigo-200">
            <div class="flex items-center justify-between gap-2">
              <label class="font-extrabold text-indigo-900">Poin Inti yang Wajib Dipahami Audiens ${info('pa_keypoints')}</label>
              <button type="button" id="btnPaModalAddKp" class="px-2.5 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold text-[11px]">+ Tambah Poin</button>
            </div>
            <div id="paModalKpList" class="space-y-1.5">
              ${initKeyPoints.map((kp, i) => `
                <div class="flex items-center gap-1.5" data-modal-kp-row>
                  <span class="w-5 h-5 rounded bg-indigo-100 text-indigo-900 font-extrabold text-[10px] flex items-center justify-center shrink-0">${i + 1}</span>
                  <input type="text" name="planKeyPointItem" value="${esc(kp)}" placeholder="Poin inti ke-${i + 1}..." class="flex-1 px-2.5 py-1.5 rounded-lg border bg-white" />
                  <button type="button" data-modal-del-row class="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="space-y-2 p-3 rounded-xl bg-white/80 border border-indigo-200">
            <div class="flex items-center justify-between gap-2">
              <label class="font-extrabold text-indigo-900">Rundown &amp; Pembagian Tugas Nyata Per Anggota ${info('pa_rundown')}</label>
              <button type="button" id="btnPaModalAddRd" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-extrabold text-[11px]">+ Tambah Sesi</button>
            </div>
            <div id="paModalRdList" class="space-y-1.5">
              ${initRundown.map((rd) => `
                <div class="grid grid-cols-12 gap-1.5 items-center" data-modal-rd-row>
                  <input type="text" name="rdTime" value="${esc(rd.time || '')}" placeholder="0–10 mnt" class="col-span-3 px-2 py-1.5 rounded border bg-white font-bold text-center" />
                  <input type="text" name="rdAct" value="${esc(rd.activity || '')}" placeholder="Agenda / Kegiatan..." class="col-span-5 px-2 py-1.5 rounded border bg-white" />
                  <input type="text" name="rdOwner" value="${esc(rd.owner || '')}" placeholder="PIC / Anggota" class="col-span-3 px-2 py-1.5 rounded border bg-white font-semibold" />
                  <button type="button" data-modal-del-row class="col-span-1 px-1.5 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- PANEL PEMETAAN PERAN SPESIFIK & RUBRIK INDIVIDU PER ANGGOTA KELOMPOK -->
        <div id="paMemberRoleRubricBox" class="hidden p-4 rounded-xl bg-purple-50/60 border border-purple-200 space-y-3">
          <div>
            <div class="font-extrabold text-purple-950">👥 Konfigurasi Peran &amp; Rubrik Khusus Per Anggota Kelompok (Oleh Ketua) ${info('pa_role_specific')}</div>
            <p class="text-[11px] text-purple-900 mt-0.5">Tentukan peran spesifik tiap anggota (Ketua, Presenter, Moderator, Editor Video, Pembuat Tugas, atau Kustom) agar audiens menilai masing-masing siswa sesuai rubrik perannya!</p>
          </div>
          <div id="paMemberRoleRubricList" class="space-y-2.5"></div>
        </div>

        <div>
          <label class="block font-bold text-slate-700 mb-1">Deskripsi Karya / Ringkasan LKPD &amp; Materi</label>
          <textarea name="description" rows="3" placeholder="Jelaskan maksud karya/tugas Anda agar audiens & penilai sebaya memahaminya dengan baik..." class="w-full p-2.5 rounded-xl border border-slate-300">${esc(preDesc)}</textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div>
            <label class="block font-bold text-slate-700 mb-1">📎 Unggah Berkas Karya / Slide / Foto (Maks 8 MB)</label>
            <input type="file" id="paPostFile" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx" class="w-full text-xs" />
            ${isEdit && ep.fileName ? `<div class="text-[10.5px] text-emerald-800 font-semibold mt-1">Lampiran saat ini: <strong>${esc(ep.fileName)}</strong> (unggah baru untuk mengganti)</div>` : ''}
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">🔗 Atau Tautan Canva / Drive / YouTube (Opsional)</label>
            <input type="url" name="fileUrl" value="${esc(initFileUrl)}" placeholder="https://canva.com/... atau https://youtube.com/..." class="w-full px-3 py-1.5 rounded-lg border bg-white" />
          </div>
        </div>

        <!-- Pengaturan Audiens, Penilai & Mode Kolektif vs Individu -->
        <div class="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
          <div class="font-extrabold text-emerald-950">👁️ Pengaturan Audiens, Penilai &amp; Mode Penilaian Kelompok ${info('pa_audience')}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div>
              <label class="block font-bold text-slate-700 mb-1">Siapa Boleh Melihat ${info('pa_audience')}</label>
              <select name="audienceScope" class="w-full px-2.5 py-2 rounded-lg border bg-white font-bold">
                <option value="class" ${initAudienceScope === 'class' ? 'selected' : ''}>🏫 Satu Kelas (${esc(targetKelas)})</option>
                <option value="grade" ${initAudienceScope === 'grade' ? 'selected' : ''}>🎓 Satu Angkatan (Kelas ${esc(targetGrade)})</option>
                <option value="school" ${initAudienceScope === 'school' ? 'selected' : ''}>🕌 Seluruh Madrasah</option>
                <option value="selected" ${initAudienceScope === 'selected' ? 'selected' : ''}>🎯 Audiens Terpilih Saja</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Siapa Boleh Menilai ${info('pa_assessor')}</label>
              <select name="assessorScope" id="paAssessorScope" class="w-full px-2.5 py-2 rounded-lg border bg-white font-bold">
                <option value="class" ${initAssessorScope === 'class' ? 'selected' : ''}>🏫 Seluruh Teman Sekelas</option>
                <option value="same_class_groups" ${initAssessorScope === 'same_class_groups' ? 'selected' : ''}>👥 Kelompok di Kelas yang Sama</option>
                <option value="individual" ${initAssessorScope === 'individual' ? 'selected' : ''}>👤 Individu Tertentu (Sekelas / Lintas Kelas)</option>
                <option value="grade" ${initAssessorScope === 'grade' ? 'selected' : ''}>🎓 Satu Angkatan</option>
                <option value="school" ${initAssessorScope === 'school' ? 'selected' : ''}>🕌 Seluruh Madrasah</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-slate-700 mb-1">Cara Kelompok Penilai Menilai ${info('pa_grading_mode')}</label>
              <select name="assessorGradingMode" class="w-full px-2.5 py-2 rounded-lg border bg-white font-bold">
                <option value="individual" ${initGradingMode === 'individual' ? 'selected' : ''}>👤 Individu (Tiap Anggota Menilai Sendiri)</option>
                <option value="group_collective" ${initGradingMode === 'group_collective' ? 'selected' : ''}>👥 Kolektif (1 Nilai Kesepakatan Per Kelompok)</option>
              </select>
            </div>
            <div class="flex items-end pb-1">
              <label class="inline-flex items-center gap-2 font-extrabold text-emerald-900 cursor-pointer">
                <input type="checkbox" name="assessmentEnabled" ${initAssessEnabled ? 'checked' : ''} class="rounded text-emerald-700" />
                <span>🟢 Aktifkan Penilaian ${info('pa_toggle_assess')}</span>
              </label>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-white/90 border border-indigo-200 flex flex-wrap items-center gap-4 text-[11px]">
            <label class="inline-flex items-center gap-2 font-extrabold text-indigo-950 cursor-pointer">
              <input type="checkbox" id="paAllowInternalPeer" name="allowInternalPeerAssess" ${epPlan.allowInternalPeerAssess ? 'checked' : ''} class="rounded text-indigo-700" />
              <span>🤝 Aktifkan Penilaian Internal Rekan Sekelompok ${info('pa_internal_assess')}</span>
            </label>
            <label class="inline-flex items-center gap-2 font-extrabold text-purple-950 cursor-pointer">
              <input type="checkbox" id="paAllowInternalSelf" name="allowInternalSelfAssess" ${epPlan.allowInternalPeerAssess && epPlan.allowInternalSelfAssess ? 'checked' : ''} ${epPlan.allowInternalPeerAssess ? '' : 'disabled'} class="rounded text-purple-700" />
              <span>🪞 Izinkan Penilaian Diri Sendiri (Khusus Ketua Kelompok)</span>
            </label>
          </div>

          <div id="paTargetIndividualsBox" class="${initAssessorScope === 'individual' ? '' : 'hidden'} p-3 rounded-xl bg-white border border-emerald-200 space-y-2">
            <div class="font-bold text-slate-700">Pilih Siswa Penilai Tertentu (Sekelas &amp; Lintas Kelas):</div>
            <div class="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
              ${peersSameClass.concat(peersOtherClass).map((pr) => `
                <label class="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" name="assessorTarget" value="${esc(pr.id)}" ${initAssessorTargets.includes(pr.id) ? 'checked' : ''} class="rounded text-emerald-700" />
                  <span>${esc(pr.nama)} <span class="text-slate-400">(${esc(pr.kelas)})</span></span>
                </label>
              `).join('')}
            </div>
          </div>

          <div id="paTargetGroupsBox" class="${initAssessorScope === 'same_class_groups' ? '' : 'hidden'} p-3 rounded-xl bg-white border border-emerald-200 space-y-1.5">
            <div class="font-bold text-slate-700">Pilih Kelompok Penilai di Kelas ${esc(targetKelas)} (kosongkan = semua kelompok lain):</div>
            <div class="flex flex-wrap gap-2">
              ${otherGroupsInClass.length ? otherGroupsInClass.map((g) => `<label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border font-bold cursor-pointer"><input type="checkbox" name="assessorGroupTarget" value="${esc(g.id)}" ${initAssessorTargets.includes(g.id) ? 'checked' : ''} /> ${esc(g.name)}</label>`).join('') : '<span class="text-slate-400 italic">Belum ada kelompok lain di kelas ini (semua teman sekelas tetap dapat menilai).</span>'}
            </div>
          </div>
        </div>

        <!-- Pilihan Rubrik: Sistem atau Buat Rubrik Sendiri -->
        <div class="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-extrabold text-amber-950">⚖️ Rubrik Penilaian Objektif</div>
            <select name="rubricMode" id="paRubricMode" class="px-2.5 py-1 rounded-lg border border-amber-300 bg-white font-bold">
              <option value="system">🛡️ Rubrik Standar Sistem (4 Aspek + Anti Free-Rider)</option>
              <option value="custom">✏️ Buat Rubrik Sendiri (Kustom Siswa)</option>
            </select>
          </div>
          <div id="paCustomRubricBox" class="hidden space-y-2">
            <p class="text-[11px] text-amber-900">Tuliskan kriteria penilaian buatan Anda sendiri (Total bobot idealnya 100%):</p>
            ${[1, 2, 3, 4].map((n) => `
              <div class="grid grid-cols-12 gap-2">
                <input type="text" name="crName${n}" placeholder="Kriteria ${n} (mis. Kedalaman Analisis Dalil)" class="col-span-6 px-2.5 py-1.5 rounded-lg border bg-white font-bold" />
                <input type="number" name="crWeight${n}" value="25" min="5" max="100" class="col-span-2 px-2 py-1.5 rounded-lg border bg-white text-center font-bold" />
                <input type="text" name="crDesc${n}" placeholder="Indikator nilai tinggi (Level 4)..." class="col-span-4 px-2.5 py-1.5 rounded-lg border bg-white" />
              </div>
            `).join('')}
          </div>
        </div>

        <!-- TUGAS UNTUK AUDIENS TERPADU (BISA DIAKTIFKAN / DINONAKTIFKAN) -->
        <div class="p-4 rounded-xl bg-sky-50/60 border border-sky-200 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="font-extrabold text-sky-950">📝 Tugas untuk Audiens &amp; Rubrik Audiens (Terpadu 1 Post) ${info('pa_unified_task')}</div>
              <div class="text-[11px] text-sky-900">Langsung tampil di Galeri Karya agar audiens bisa mengerjakan &amp; kelompok presenter bisa menilai. Nonaktifkan jika tidak ada tugas.</div>
            </div>
            <label class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-sky-300 font-extrabold text-sky-950 cursor-pointer">
              <input type="checkbox" id="paIncludeAudTask" name="includeAudTask" ${initIncludeAudTask ? 'checked' : ''} class="rounded text-sky-700" />
              <span>Sertakan Tugas &amp; Rubrik Audiens</span>
            </label>
          </div>

          <div id="paUnifiedAudTaskBox" class="${initIncludeAudTask ? '' : 'hidden'} space-y-3 pt-2 border-t border-sky-200">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="block font-bold text-sky-950 mb-1">Judul Tugas untuk Audiens</label>
                <input type="text" name="audTaskTitle" value="${esc(initAudTaskTitle)}" placeholder="Mis. Analisis Studi Kasus & Komitmen Aksi..." class="w-full px-3 py-1.5 rounded-lg border bg-white font-bold" />
              </div>
              <div>
                <label class="block font-bold text-sky-950 mb-1">Target Penerima Tugas ${info('pa_task_target')}</label>
                <select name="audTaskTargetType" class="w-full px-3 py-1.5 rounded-lg border bg-white font-bold">
                  <option value="class" ${initAudTaskTargetType === 'class' ? 'selected' : ''}>🏫 Seluruh Audiens Sekelas (${esc(targetKelas)})</option>
                  <option value="groups" ${initAudTaskTargetType === 'groups' ? 'selected' : ''}>👥 Kelompok Audiens</option>
                </select>
              </div>
            </div>
            <div class="space-y-1.5">
              <div class="flex items-center justify-between">
                <label class="font-bold text-sky-950">Butir Tugas / Pertanyaan Audiens</label>
                <button type="button" id="btnPaUnifiedAddTi" class="px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-[11px]">+ Tambah Butir</button>
              </div>
              <div id="paUnifiedTiList" class="space-y-1.5">
                ${preTaskItems.map((it, i) => `
                  <div class="flex items-start gap-1.5" data-modal-uti-row>
                    <span class="mt-1 px-2 py-0.5 rounded bg-sky-700 text-white font-extrabold text-[10px]">T${i + 1}</span>
                    <textarea rows="2" name="audTaskItemText" placeholder="Tuliskan pertanyaan / tugas ke-${i + 1}..." class="flex-1 p-2 rounded-lg border bg-white">${esc(it)}</textarea>
                    <button type="button" data-modal-del-row class="mt-1 px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
                  </div>
                `).join('')}
              </div>
            </div>
            <div class="space-y-1.5">
              <div class="flex items-center justify-between">
                <label class="font-bold text-sky-950">🙋 Rubrik Audiens (Dipakai Kelompok Presenter Menilai Audiens) ${info('pl_rubric_audience')}</label>
                <button type="button" id="btnPaUnifiedAddAr" class="px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-[11px]">+ Tambah Kriteria</button>
              </div>
              <div id="paUnifiedArList" class="space-y-1.5">
                ${preAudRubric.map((r, i) => `
                  <div class="grid grid-cols-12 gap-1.5 items-center bg-white p-2 rounded-lg border border-sky-200" data-modal-uar-row>
                    <input type="text" name="uarName" value="${esc(r.name || '')}" placeholder="Kriteria audiens ${i + 1}..." class="col-span-6 px-2 py-1 rounded border font-bold" />
                    <input type="number" name="uarWeight" value="${Number(r.weight || 25)}" min="5" max="100" class="col-span-2 px-2 py-1 rounded border text-center font-bold" />
                    <input type="text" name="uarDesc4" value="${esc(r.desc4 || '')}" placeholder="Level 4 (93–98)..." class="col-span-3 px-2 py-1 rounded border bg-emerald-50/40" />
                    <button type="button" data-modal-del-row class="col-span-1 px-1.5 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t">
          <button type="button" id="btnCanPaCreate" class="px-4 py-2 rounded-xl border font-bold">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl ${isEdit ? 'bg-indigo-700 hover:bg-indigo-800' : 'bg-emerald-700 hover:bg-emerald-800'} text-white font-extrabold shadow-sm">
            ${isEdit ? '✓ Simpan Perubahan Karya' : '✓ Publikasikan Tugas &amp; Karya Sekarang'}
          </button>
        </div>
      </form>
    `);

    document.getElementById('btnClsPaCreate')?.addEventListener('click', host.closeModal);
    document.getElementById('btnCanPaCreate')?.addEventListener('click', host.closeModal);

    // Toggle Presentation Plan Box when postKind changes
    document.getElementById('paPostKindSel')?.addEventListener('change', (e) => {
      document.getElementById('paPresPlanBox')?.classList.toggle('hidden', e.target.value !== 'presentasi');
    });

    // Toggle manual custom presentation method input
    document.getElementById('paModalPlanMethod')?.addEventListener('change', (e) => {
      const cm = document.getElementById('paModalMethodCustom');
      if (cm) {
        const isC = e.target.value === 'Metode Kustom Kreasi Sendiri';
        cm.classList.toggle('hidden', !isC);
        if (isC) cm.focus();
      }
    });

    // Toggle Internal Self Assess availability
    document.getElementById('paAllowInternalPeer')?.addEventListener('change', (e) => {
      const selfEl = document.getElementById('paAllowInternalSelf');
      if (selfEl) {
        selfEl.disabled = !e.target.checked;
        if (!e.target.checked) selfEl.checked = false;
      }
    });

    // Toggle Unified Audience Task Box
    document.getElementById('paIncludeAudTask')?.addEventListener('change', (e) => {
      document.getElementById('paUnifiedAudTaskBox')?.classList.toggle('hidden', !e.target.checked);
    });

    // Dynamic (+) form handlers inside Post Creator Modal
    const wireDelRows = (container) => {
      if (!container) return;
      container.querySelectorAll('[data-modal-del-row]').forEach((b) => {
        if (b.dataset.wired) return;
        b.dataset.wired = '1';
        b.addEventListener('click', () => {
          const row = b.closest('[data-modal-kp-row],[data-modal-rd-row],[data-modal-rb-row],[data-modal-uti-row],[data-modal-uar-row],[data-mrr-crit-row]');
          if (row && container.children.length > 1) row.remove();
        });
      });
    };
    wireDelRows(document.getElementById('paModalKpList'));
    wireDelRows(document.getElementById('paModalRdList'));
    wireDelRows(document.getElementById('paUnifiedTiList'));
    wireDelRows(document.getElementById('paUnifiedArList'));

    document.getElementById('btnPaModalAddKp')?.addEventListener('click', () => {
      const box = document.getElementById('paModalKpList');
      if (!box) return;
      const n = box.children.length + 1;
      const div = document.createElement('div');
      div.className = 'flex items-center gap-1.5';
      div.setAttribute('data-modal-kp-row', '');
      div.innerHTML = `<span class="w-5 h-5 rounded bg-indigo-100 text-indigo-900 font-extrabold text-[10px] flex items-center justify-center shrink-0">${n}</span><input type="text" name="planKeyPointItem" placeholder="Poin inti ke-${n}..." class="flex-1 px-2.5 py-1.5 rounded-lg border bg-white" /><button type="button" data-modal-del-row class="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>`;
      box.appendChild(div);
      wireDelRows(box);
    });
    document.getElementById('btnPaModalAddRd')?.addEventListener('click', () => {
      const box = document.getElementById('paModalRdList');
      if (!box) return;
      const div = document.createElement('div');
      div.className = 'grid grid-cols-12 gap-1.5 items-center';
      div.setAttribute('data-modal-rd-row', '');
      div.innerHTML = `<input type="text" name="rdTime" placeholder="Waktu" class="col-span-3 px-2 py-1.5 rounded border bg-white font-bold text-center" /><input type="text" name="rdAct" placeholder="Agenda / Kegiatan..." class="col-span-5 px-2 py-1.5 rounded border bg-white" /><input type="text" name="rdOwner" placeholder="PIC / Anggota" class="col-span-3 px-2 py-1.5 rounded border bg-white font-semibold" /><button type="button" data-modal-del-row class="col-span-1 px-1.5 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>`;
      box.appendChild(div);
      wireDelRows(box);
    });
    document.getElementById('btnPaUnifiedAddTi')?.addEventListener('click', () => {
      const box = document.getElementById('paUnifiedTiList');
      if (!box) return;
      const n = box.children.length + 1;
      const div = document.createElement('div');
      div.className = 'flex items-start gap-1.5';
      div.setAttribute('data-modal-uti-row', '');
      div.innerHTML = `<span class="mt-1 px-2 py-0.5 rounded bg-sky-700 text-white font-extrabold text-[10px]">T${n}</span><textarea rows="2" name="audTaskItemText" placeholder="Tuliskan pertanyaan / tugas ke-${n}..." class="flex-1 p-2 rounded-lg border bg-white"></textarea><button type="button" data-modal-del-row class="mt-1 px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>`;
      box.appendChild(div);
      wireDelRows(box);
    });
    document.getElementById('btnPaUnifiedAddAr')?.addEventListener('click', () => {
      const box = document.getElementById('paUnifiedArList');
      if (!box) return;
      const n = box.children.length + 1;
      const div = document.createElement('div');
      div.className = 'grid grid-cols-12 gap-1.5 items-center bg-white p-2 rounded-lg border border-sky-200';
      div.setAttribute('data-modal-uar-row', '');
      div.innerHTML = `<input type="text" name="uarName" placeholder="Kriteria audiens ${n}..." class="col-span-6 px-2 py-1 rounded border font-bold" /><input type="number" name="uarWeight" value="20" min="5" max="100" class="col-span-2 px-2 py-1 rounded border text-center font-bold" /><input type="text" name="uarDesc4" placeholder="Level 4 (93–98)..." class="col-span-3 px-2 py-1 rounded border bg-emerald-50/40" /><button type="button" data-modal-del-row class="col-span-1 px-1.5 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>`;
      box.appendChild(div);
      wireDelRows(box);
    });

    // === PER-MEMBER ROLE & SPECIFIC RUBRIC CONFIGURATOR (BY KETUA KELOMPOK) ===
    const buildMemberCritRowHtml = (r) => `
      <div class="grid grid-cols-12 gap-1.5 items-center bg-slate-50 p-1.5 rounded-lg border border-slate-200" data-mrr-crit-row>
        <input type="text" data-mrr-cname value="${esc(r.name || '')}" placeholder="Kriteria khusus peran..." class="col-span-5 px-2 py-1 rounded border bg-white font-bold text-[11px]" />
        <input type="number" data-mrr-cweight value="${Number(r.weight || 50)}" min="5" max="100" class="col-span-2 px-1.5 py-1 rounded border bg-white text-center font-bold text-[11px]" />
        <input type="text" data-mrr-cdesc4 value="${esc(r.desc4 || '')}" placeholder="Indikator Level 4 (93–98)..." class="col-span-4 px-2 py-1 rounded border bg-emerald-50/50 text-[10.5px]" />
        <input type="hidden" data-mrr-cdesc3 value="${esc(r.desc3 || '')}" />
        <input type="hidden" data-mrr-cdesc2 value="${esc(r.desc2 || '')}" />
        <input type="hidden" data-mrr-cdesc1 value="${esc(r.desc1 || '')}" />
        <button type="button" data-modal-del-row class="col-span-1 px-1.5 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
      </div>
    `;

    const renderMemberRoleRubricEditor = (gid) => {
      const box = document.getElementById('paMemberRoleRubricBox');
      const list = document.getElementById('paMemberRoleRubricList');
      if (!box || !list) return;
      const grp = myGroups.find((g) => g.id === gid);
      if (!grp || !Array.isArray(grp.members) || !grp.members.length) {
        box.classList.add('hidden');
        list.innerHTML = '';
        return;
      }
      box.classList.remove('hidden');
      list.innerHTML = grp.members.map((m, idx) => {
        const saved = savedMrrMap[m.siswaId] || savedMrrMap['name:' + norm(m.nama).toLowerCase()] || null;
        const rk = saved ? (saved.roleKey || inferRoleKeyFromLabel(saved.roleLabel)) : inferRoleKeyFromLabel(m.role);
        const rubRows = saved && Array.isArray(saved.rubric) && saved.rubric.length ? saved.rubric : cloneRoleRubric(rk);
        const rawLbl = saved ? saved.roleLabel : m.role;
        const customLbl = rk === 'custom' && rawLbl && rawLbl !== 'Peran Kustom' ? rawLbl : '';
        return `
          <div class="p-3 rounded-xl bg-white border border-purple-200 space-y-2" data-mrr-card="${esc(m.siswaId)}" data-mrr-nama="${esc(m.nama)}">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="font-extrabold text-slate-900">
                <span class="px-1.5 py-0.5 rounded bg-purple-700 text-white text-[10px] mr-1">#${idx + 1}</span>
                ${esc(m.nama)}
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                <select data-mrr-role-sel="${esc(m.siswaId)}" class="px-2.5 py-1 rounded-lg border border-purple-300 bg-purple-50/50 font-bold text-[11px]">
                  ${Object.values(ROLE_RUBRIC_TEMPLATES).map((t) => `<option value="${esc(t.key)}" ${rk === t.key ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                </select>
                <input type="text" data-mrr-custom-role="${esc(m.siswaId)}" value="${esc(customLbl)}" placeholder="Tulis nama peran kustom..." class="${rk === 'custom' ? '' : 'hidden'} px-2.5 py-1 rounded-lg border border-purple-300 bg-white font-bold text-[11px]" />
                <button type="button" data-mrr-add-crit="${esc(m.siswaId)}" class="px-2 py-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-extrabold text-[10.5px]">+ Kriteria</button>
              </div>
            </div>
            <div data-mrr-crit-list="${esc(m.siswaId)}" class="space-y-1.5">
              ${rubRows.map((r) => buildMemberCritRowHtml(r)).join('')}
            </div>
          </div>
        `;
      }).join('');

      grp.members.forEach((m) => {
        const cList = list.querySelector(`[data-mrr-crit-list="${m.siswaId}"]`);
        wireDelRows(cList);
        list.querySelector(`[data-mrr-role-sel="${m.siswaId}"]`)?.addEventListener('change', (ev) => {
          const key = ev.target.value;
          const customInp = list.querySelector(`[data-mrr-custom-role="${m.siswaId}"]`);
          if (customInp) customInp.classList.toggle('hidden', key !== 'custom');
          if (cList) {
            cList.innerHTML = cloneRoleRubric(key).map((r) => buildMemberCritRowHtml(r)).join('');
            wireDelRows(cList);
          }
        });
        list.querySelector(`[data-mrr-add-crit="${m.siswaId}"]`)?.addEventListener('click', () => {
          if (!cList) return;
          const wrap = document.createElement('div');
          wrap.innerHTML = buildMemberCritRowHtml({ name: '', weight: 25, desc4: '' });
          cList.appendChild(wrap.firstElementChild);
          wireDelRows(cList);
        });
      });
    };

    const grpSel = document.getElementById('paPostGroupId');
    if (grpSel) {
      grpSel.addEventListener('change', () => renderMemberRoleRubricEditor(grpSel.value));
      renderMemberRoleRubricEditor(grpSel.value);
    }

    const buildModalRubricRowHtml = (r, idx) => `
      <div class="p-2.5 rounded-lg bg-white border border-amber-200 space-y-1.5" data-modal-rb-row>
        <div class="grid grid-cols-12 gap-1.5 items-center">
          <select name="crScope" class="col-span-3 px-2 py-1.5 rounded-lg border bg-amber-50/70 font-bold text-[11px]">
            <option value="group" ${(r && r.scope === 'individual') ? '' : 'selected'}>🏆 Overall Kelompok</option>
            <option value="individual" ${(r && r.scope === 'individual') ? 'selected' : ''}>👤 Peran Individu (Umum)</option>
          </select>
          <input type="text" name="crName" value="${esc(r ? r.name : '')}" placeholder="Nama kriteria ${idx + 1}..." class="col-span-6 px-2.5 py-1.5 rounded-lg border bg-white font-bold" />
          <input type="number" name="crWeight" value="${r ? Number(r.weight || 25) : 25}" min="5" max="100" class="col-span-2 px-2 py-1.5 rounded-lg border bg-white text-center font-bold" />
          <button type="button" data-modal-del-row class="col-span-1 px-1.5 py-1.5 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px]">
          <input type="text" name="crDesc4" value="${esc(r ? r.desc4 : '')}" placeholder="Level 4 (93–98) — Sangat Baik..." class="px-2 py-1 rounded border bg-emerald-50/40" />
          <input type="text" name="crDesc3" value="${esc(r ? r.desc3 : '')}" placeholder="Level 3 (85–92) — Baik..." class="px-2 py-1 rounded border bg-sky-50/40" />
          <input type="text" name="crDesc2" value="${esc(r ? r.desc2 : '')}" placeholder="Level 2 (75–84) — Cukup..." class="px-2 py-1 rounded border bg-amber-50/40" />
          <input type="text" name="crDesc1" value="${esc(r ? r.desc1 : '')}" placeholder="Level 1 (0–74) — Perlu Bimbingan..." class="px-2 py-1 rounded border bg-rose-50/40" />
        </div>
      </div>
    `;
    const rbBox = document.getElementById('paCustomRubricBox');
    if (rbBox) {
      const initRows = preRubric && preRubric.length ? preRubric : SYSTEM_RUBRIC;
      rbBox.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-[11px] text-amber-900"><strong>Rubrik Overall Kelompok / Karya</strong> (dan cadangan rubrik individu). Klik <strong>+</strong> untuk menambah kriteria:</p>
          <button type="button" id="btnPaModalAddRb" class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px]">+ Tambah Kriteria</button>
        </div>
        <div id="paModalRbList" class="space-y-2">${initRows.map((r, i) => buildModalRubricRowHtml(r, i)).join('')}</div>
      `;
      wireDelRows(document.getElementById('paModalRbList'));
      document.getElementById('btnPaModalAddRb')?.addEventListener('click', () => {
        const list = document.getElementById('paModalRbList');
        if (!list) return;
        const wrap = document.createElement('div');
        wrap.innerHTML = buildModalRubricRowHtml({ scope: 'group', name: '', weight: 20, desc4: '', desc3: '', desc2: '', desc1: '' }, list.children.length);
        list.appendChild(wrap.firstElementChild);
        wireDelRows(list);
      });
      if (initRubricMode === 'custom') {
        const rmEl = document.getElementById('paRubricMode');
        if (rmEl) rmEl.value = 'custom';
        rbBox.classList.remove('hidden');
      }
    }
    document.getElementById('btnPaModalAutoFillPost')?.addEventListener('click', () => {
      const mid = document.getElementById('paModalAutoMod')?.value;
      const selMod = mods.find((m) => m.id === mid) || mods[0] || null;
      if (!selMod) return;
      const curKind = document.getElementById('paPostKindSel')?.value || kind;
      const gen = generateModulePlanDraft(selMod, {
        productFormat: curKind === 'presentasi' ? 'studi_kasus' : 'poster_kampanye',
        rubricFocus: curKind === 'presentasi' ? 'presentasi_kelompok' : 'produk_karya',
        duration: 60
      }, courses);
      host.showToast('Form tugas, karya & rubrik diisi otomatis sesuai modul berjalan!', 'success');
      openPostCreatorModal(host, curKind, gen);
    });
    document.getElementById('paAssessorScope')?.addEventListener('change', (e) => {
      document.getElementById('paTargetIndividualsBox')?.classList.toggle('hidden', e.target.value !== 'individual');
      document.getElementById('paTargetGroupsBox')?.classList.toggle('hidden', e.target.value !== 'same_class_groups');
    });
    document.getElementById('paRubricMode')?.addEventListener('change', (e) => {
      document.getElementById('paCustomRubricBox')?.classList.toggle('hidden', e.target.value !== 'custom');
    });

    document.getElementById('formPaCreatePost')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const chosenKind = fd.get('postKind') === 'presentasi' ? 'presentasi' : 'karya';
      const rubricMode = fd.get('rubricMode') === 'custom' ? 'custom' : 'system';
      let rubric = SYSTEM_RUBRIC;
      if (rubricMode === 'custom') {
        const rows = Array.from(form.querySelectorAll('[data-modal-rb-row]'));
        const custom = rows.map((row, idx) => ({
          id: `c${idx + 1}`,
          scope: row.querySelector('[name="crScope"]')?.value === 'individual' ? 'individual' : 'group',
          name: norm(row.querySelector('[name="crName"]')?.value),
          weight: Number(row.querySelector('[name="crWeight"]')?.value || 25),
          desc4: norm(row.querySelector('[name="crDesc4"]')?.value) || 'Sangat baik & objektif',
          desc3: norm(row.querySelector('[name="crDesc3"]')?.value) || 'Baik & cukup jelas',
          desc2: norm(row.querySelector('[name="crDesc2"]')?.value) || 'Cukup, perlu perbaikan',
          desc1: norm(row.querySelector('[name="crDesc1"]')?.value) || 'Kurang / tidak berkontribusi'
        })).filter((x) => x.name);
        if (custom.length) rubric = custom;
      }

      // Collect per-member specific roles & custom rubrics configured by group leader
      const memberRoleRubrics = [];
      let missingRoleMember = '';
      form.querySelectorAll('[data-mrr-card]').forEach((card) => {
        const sid = card.getAttribute('data-mrr-card');
        const mNama = card.getAttribute('data-mrr-nama');
        const rKey = card.querySelector(`[data-mrr-role-sel="${sid}"]`)?.value || 'presenter';
        const customRoleTxt = norm(card.querySelector(`[data-mrr-custom-role="${sid}"]`)?.value);
        if (rKey === 'custom' && !customRoleTxt) {
          missingRoleMember = mNama || 'Anggota';
        }
        const tpl = ROLE_RUBRIC_TEMPLATES[rKey] || ROLE_RUBRIC_TEMPLATES.custom;
        const roleLabel = rKey === 'custom' ? (customRoleTxt || 'Peran Kustom') : tpl.label;
        const crits = Array.from(card.querySelectorAll('[data-mrr-crit-row]')).map((rEl, idx) => ({
          id: `${sid}_c${idx + 1}`,
          scope: 'individual',
          name: norm(rEl.querySelector('[data-mrr-cname]')?.value),
          weight: Number(rEl.querySelector('[data-mrr-cweight]')?.value || 50),
          desc4: norm(rEl.querySelector('[data-mrr-cdesc4]')?.value) || 'Sangat baik menjalankan perannya',
          desc3: norm(rEl.querySelector('[data-mrr-cdesc3]')?.value) || 'Baik & kolaboratif sesuai peran',
          desc2: norm(rEl.querySelector('[data-mrr-cdesc2]')?.value) || 'Cukup / minimalis dalam menjalankan peran',
          desc1: norm(rEl.querySelector('[data-mrr-cdesc1]')?.value) || 'Pasif / tidak menjalankan perannya'
        })).filter((x) => x.name);
        memberRoleRubrics.push({
          siswaId: sid,
          nama: mNama,
          roleKey: rKey,
          roleLabel,
          rubric: crits.length ? crits : cloneRoleRubric(rKey)
        });
      });
      if (missingRoleMember) {
        return host.showToast(`Setiap anggota wajib memiliki nama peran! Lengkapi peran kustom untuk ${missingRoleMember}.`, 'warning');
      }

      const assessorScope = fd.get('assessorScope') || 'class';
      let assessorTargets = [];
      if (assessorScope === 'individual') {
        assessorTargets = Array.from(form.querySelectorAll('input[name="assessorTarget"]:checked')).map((x) => x.value);
      } else if (assessorScope === 'same_class_groups') {
        assessorTargets = Array.from(form.querySelectorAll('input[name="assessorGroupTarget"]:checked')).map((x) => x.value);
      }

      const fileEl = document.getElementById('paPostFile');
      let filePayload = null;
      if (fileEl && fileEl.files && fileEl.files[0]) {
        try { filePayload = await window.LmsApi.readFileAsBase64(fileEl.files[0]); }
        catch (err) { return host.showToast(err.message, 'error'); }
      }

      const rawMethod = fd.get('planMethod') || '';
      const customMethodTxt = norm(fd.get('planMethodCustom'));
      const finalMethod = rawMethod === 'Metode Kustom Kreasi Sendiri' ? (customMethodTxt || 'Model Kreasi Sendiri') : rawMethod;

      const kpItems = Array.from(form.querySelectorAll('input[name="planKeyPointItem"]')).map((x) => norm(x.value)).filter(Boolean);
      const rdRows = Array.from(form.querySelectorAll('[data-modal-rd-row]')).map((row) => ({
        time: norm(row.querySelector('[name="rdTime"]')?.value),
        activity: norm(row.querySelector('[name="rdAct"]')?.value),
        owner: norm(row.querySelector('[name="rdOwner"]')?.value)
      })).filter((r) => r.time || r.activity);
      const rundownStr = rdRows.map((it) => `${it.time || 'Sesi'}: ${it.activity}${it.owner ? ` (${it.owner})` : ''}`).join(' | ');

      const includeAudTask = Boolean(fd.get('includeAudTask'));
      const audRubRows = Array.from(form.querySelectorAll('[data-modal-uar-row]')).map((row, idx) => ({
        id: `ra${idx + 1}`,
        scope: 'audience',
        name: norm(row.querySelector('[name="uarName"]')?.value),
        weight: Number(row.querySelector('[name="uarWeight"]')?.value || 25),
        desc4: norm(row.querySelector('[name="uarDesc4"]')?.value) || 'Sangat baik & tepat',
        desc3: 'Baik & cukup jelas',
        desc2: 'Cukup, perlu dilengkapi',
        desc1: 'Kurang / tidak relevan'
      })).filter((x) => x.name);
      const finalAudRubric = audRubRows.length ? audRubRows : SYSTEM_AUDIENCE_RUBRIC;
      const assessorGradingMode = fd.get('assessorGradingMode') === 'group_collective' ? 'group_collective' : 'individual';

      const allowInternalPeerAssess = Boolean(fd.get('allowInternalPeerAssess'));
      const allowInternalSelfAssess = Boolean(allowInternalPeerAssess && fd.get('allowInternalSelfAssess'));

      const plan = {
        ...(chosenKind === 'presentasi' ? {
          mode: fd.get('planMode') || 'guided',
          method: finalMethod,
          dalil: norm(fd.get('planDalil')),
          keyPoints: kpItems,
          rundownItems: rdRows,
          rundown: rundownStr
        } : {}),
        memberRoleRubrics,
        roles: memberRoleRubrics.map((m) => ({ siswaId: m.siswaId, nama: m.nama, role: m.roleLabel })),
        assessorGradingMode,
        allowInternalPeerAssess,
        allowInternalSelfAssess,
        audienceTaskEnabled: includeAudTask,
        audienceRubric: finalAudRubric
      };

      host.setLoader(true, isEdit ? 'Menyimpan Perubahan Karya...' : 'Mempublikasikan Tugas & Karya...', 'Menyimpan rincian, rubrik peran, dan tugas audiens ke database LMS.');
      const res = await window.LmsApi.callApi('peer_savePost', {
        post: {
          ...(isEdit ? { id: ep.id, kelas: ep.kelas, gradeLevel: ep.gradeLevel } : {}),
          postKind: chosenKind,
          title: fd.get('title'),
          topic: fd.get('topic'),
          groupId: fd.get('groupId') || '',
          description: fd.get('description'),
          fileUrl: fd.get('fileUrl'),
          plan,
          audienceScope: fd.get('audienceScope') || 'class',
          audienceTargets: assessorTargets,
          assessorScope,
          assessorTargets,
          rubricMode,
          rubric,
          assessmentEnabled: Boolean(fd.get('assessmentEnabled'))
        },
        filePayload
      });
      if (!res || !res.ok) {
        host.setLoader(false);
        return host.showToast((res && res.error) || 'Gagal menyimpan karya.', 'error');
      }

      if (includeAudTask) {
        const uTaskItems = Array.from(form.querySelectorAll('textarea[name="audTaskItemText"]')).map((x) => norm(x.value)).filter(Boolean);
        const uTaskTitle = norm(fd.get('audTaskTitle')) || `Tugas Audiens: ${norm(fd.get('title'))}`;
        const uTaskInst = uTaskItems.length
          ? uTaskItems.map((x, i) => `${i + 1}. ${x}`).join('\n')
          : `Tuliskan ringkasan 2 poin penting dan refleksi aksi nyata dari "${norm(fd.get('title'))}".`;
        const gid = fd.get('groupId') || '';
        const grp = myGroups.find((g) => g.id === gid);
        await window.LmsApi.callApi('peer_saveTask', {
          task: {
            ...(existingLinkedTask ? { id: existingLinkedTask.id } : {}),
            postId: res.post ? res.post.id : (isEdit ? ep.id : ''),
            kelas: targetKelas,
            title: uTaskTitle,
            groupId: gid,
            groupName: grp ? grp.name : '',
            targetType: fd.get('audTaskTargetType') || 'class',
            targetIds: [],
            instructions: uTaskInst,
            rubric: finalAudRubric,
            assessmentEnabled: true
          }
        });
      } else if (isEdit && existingLinkedTask) {
        await window.LmsApi.callApi('peer_deleteTask', { taskId: existingLinkedTask.id });
      }

      host.setLoader(false);
      host.closeModal();
      if (isTeacherEdit) await ensureTeacherLoaded(host, true);
      else await ensureStudentLoaded(host, true);
      host.showToast(
        isEdit
          ? 'Perubahan karya & pengaturan berhasil disimpan!'
          : (includeAudTask ? 'Karya/Presentasi & Tugas Audiens berhasil dipublikasikan sekaligus!' : 'Karya/Presentasi berhasil dipublikasikan di Galeri!'),
        'success'
      );
      host.render();
    });
  }

  function openAssessModal(host, postId) {
    const u = host.user || {};
    const post = paState.posts.find((p) => p.id === postId);
    if (!post) return;
    const plan = post.plan || {};
    const isSameGroup = Boolean(post.groupId && paState.myGroupIds.includes(post.groupId));
    const allowSelf = Boolean(isSameGroup && plan.allowInternalPeerAssess && plan.allowInternalSelfAssess);
    const rubric = Array.isArray(post.rubric) && post.rubric.length ? post.rubric : SYSTEM_RUBRIC;
    const targets = getPostTargets(post, paState.groups).filter((t) => allowSelf || t.siswaId !== u.id);
    if (!targets.length) {
      return host.showToast('Anda tidak dapat menilai karya milik Anda sendiri. Pilih karya teman lain.', 'warning');
    }
    const myGroups = paState.groups.filter((g) => paState.myGroupIds.includes(g.id));
    const myGroup = myGroups[0] || null;
    const gradingMode = plan.assessorGradingMode === 'group_collective' ? 'group_collective' : 'individual';
    const existingGroupRev = myGroup
      ? (paState.reviews || []).find((r) => r.postId === post.id && r.reviewerGroupId === myGroup.id && r.reviewerId !== u.id)
      : null;

    const isGroupEval = Boolean(post.groupId) || targets.length > 1;
    const groupRub = rubric.filter((r) => (r.scope || 'group') === 'group');
    const indivRub = rubric.filter((r) => r.scope === 'individual');
    const useSplitGroupAndIndiv = isGroupEval && groupRub.length > 0 && (indivRub.length > 0 || targets.some((t) => Array.isArray(t.customRubric) && t.customRubric.length));
    const perTargetRub = useSplitGroupAndIndiv ? (indivRub.length ? indivRub : rubric) : rubric;

    // Peta rubrik khusus per peran anggota (Ahmad sbg Pemateri, Budi sbg Editor Video, dst.)
    const memberRubMap = {};
    targets.forEach((t) => {
      if (Array.isArray(t.customRubric) && t.customRubric.length) {
        memberRubMap[t.siswaId] = t.customRubric;
      } else if (useSplitGroupAndIndiv) {
        memberRubMap[t.siswaId] = cloneRoleRubric(t.roleKey || inferRoleKeyFromLabel(t.role));
      } else {
        memberRubMap[t.siswaId] = perTargetRub;
      }
    });

    host.openModal(`
      <form id="formPaSubmitReview" class="p-6 space-y-4 text-xs max-h-[92vh] overflow-y-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold text-emerald-700 uppercase">⭐ Rubrik Presenter — Audiens Menilai Penyaji (Maks. 98) ${info('pl_rubric_presenter')}</span>
            <h3 class="text-lg font-extrabold text-slate-900">${esc(post.title)}</h3>
            <p class="text-[11px] text-slate-500">
              ${
                useSplitGroupAndIndiv
                  ? 'Penilaian terbagi 2 bagian jelas: <strong>(1) Nilai Overall Kelompok (40%)</strong> dan <strong>(2) Nilai Peran Spesifik Tiap Anggota (60% • Anti Free-Rider)</strong>.'
                  : 'Nilai penyaji secara <strong>jujur &amp; objektif</strong> sesuai rubrik. Komentar yang jelas otomatis mengkalibrasi saran nilai.'
              }
            </p>
          </div>
          <button type="button" id="btnClsPaAss" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <!-- Mode Penilaian Penilai (Kolektif Kelompok vs Individu) -->
        <div class="p-3.5 rounded-xl border ${gradingMode === 'group_collective' ? 'bg-amber-50/70 border-amber-300' : 'bg-teal-50/60 border-teal-200'} space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-extrabold ${gradingMode === 'group_collective' ? 'text-amber-950' : 'text-teal-950'}">
              ${gradingMode === 'group_collective' ? '👥 Mode Penilai: Kolektif Per Kelompok' : '👤 Mode Penilai: Individu'} ${info('pa_grading_mode')}
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${gradingMode === 'group_collective' ? 'bg-amber-200 text-amber-950' : 'bg-teal-200 text-teal-950'}">
              ${gradingMode === 'group_collective' ? '1 Nilai Mewakili Kelompok Penilai' : 'Setiap Siswa Menilai Mandiri'}
            </span>
          </div>
          ${
            gradingMode === 'group_collective'
              ? (myGroups.length
                  ? `<div class="flex flex-wrap items-center gap-2 text-[11px]">
                       <label class="font-bold text-amber-950">Menilai atas nama kelompok:</label>
                       <select id="paReviewerGroupPick" class="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white font-bold">
                         ${myGroups.map((g) => `<option value="${esc(g.id)}">${esc(g.name)} (${esc(g.kelas)})</option>`).join('')}
                         <option value="">Individu (${esc(u.nama)} — tanpa kelompok)</option>
                       </select>
                     </div>
                     ${existingGroupRev ? `<div class="text-[10.5px] font-bold text-amber-900 bg-white/80 px-2.5 py-1.5 rounded-lg border border-amber-200">ℹ️ Catatan: Rekan kelompok Anda (<strong>${esc(existingGroupRev.reviewerName)}</strong>) sudah pernah mengirim nilai atas nama <strong>${esc(myGroup.name)}</strong>. Mengirim sekarang akan memperbarui skor kolektif kelompok Anda.</div>` : ''}`
                  : `<div class="text-[11px] text-amber-900">Anda belum tergabung di kelompok mana pun — nilai Anda tetap tercatat atas nama individu <strong>${esc(u.nama)}</strong>.</div>`)
              : `<div class="flex flex-wrap items-center gap-2 text-[11px] text-teal-900">
                   <span>Menilai sebagai: <strong>${esc(u.nama)} (${esc(u.kelas)})</strong></span>
                   ${myGroups.length ? `<select id="paReviewerGroupPick" class="px-2 py-1 rounded-lg border border-teal-300 bg-white font-bold text-[11px]"><option value="">Penilaian Pribadi (Individu)</option>${myGroups.map((g) => `<option value="${esc(g.id)}">Sertakan label ${esc(g.name)}</option>`).join('')}</select>` : ''}
                 </div>`
          }
        </div>

        ${
          useSplitGroupAndIndiv
            ? `<!-- BAGIAN 1: PENILAIAN OVERALL KELOMPOK -->
               <div class="p-4 rounded-2xl border-2 border-amber-300 bg-amber-50/50 space-y-3">
                 <div class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 pb-2">
                   <div>
                     <span class="px-2 py-0.5 rounded bg-amber-600 text-white font-extrabold text-[10px]">BAGIAN 1 • OVERALL KELOMPOK</span>
                     <div class="font-extrabold text-sm text-amber-950 mt-1">🏆 Penilaian Keseluruhan Tim: ${esc(post.groupName || post.title)} ${info('pa_overall_group')}</div>
                   </div>
                   <div class="flex items-center gap-2">
                     <span class="text-[11px] font-bold text-amber-900">Skor Overall Kelompok:</span>
                     <span id="paGroupOverallBadge" class="px-3 py-1 rounded-xl bg-amber-600 text-white font-extrabold text-sm">88</span>
                   </div>
                 </div>
                 <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                   ${groupRub.map((r) => `
                     <div class="bg-white p-2.5 rounded-xl border border-amber-200">
                       <label class="block font-bold text-slate-800 mb-1">${esc(r.name)} (${r.weight}%) ${infoCustom(`${r.name} (Overall Kelompok • ${r.weight}%)`, `L4 (93–98): ${r.desc4 || '-'} | L3 (85–92): ${r.desc3 || '-'}`, `L2 (75–84): ${r.desc2 || '-'} | L1 (0–74): ${r.desc1 || '-'}`)}</label>
                       <select data-pa-grp-crit="${esc(r.id)}" class="w-full px-2 py-1.5 rounded-lg border font-bold bg-white">
                         <option value="4">Level 4 — Sangat Unggul (93–98)</option>
                         <option value="3" selected>Level 3 — Aktif &amp; Baik (85–92)</option>
                         <option value="2">Level 2 — Cukup / Minimalis (75–84)</option>
                         <option value="1">Level 1 — Kurang Memadai (0–74)</option>
                       </select>
                     </div>
                   `).join('')}
                 </div>
                 <div>
                   <label class="block font-bold text-amber-950 mb-1">Komentar Umum untuk Kelompok Presenter (Kualitas Materi, Media &amp; Alur) *</label>
                   <textarea id="paGroupComment" rows="2" required placeholder="Contoh: Alur pemaparan kelompok runtut, studi kasusnya dekat dengan keseharian madrasah, slide sangat rapi..." class="w-full p-2.5 rounded-xl border border-amber-200 bg-white"></textarea>
                 </div>
               </div>`
            : `<!-- Panduan Rubrik -->
               <details class="p-3 rounded-xl bg-amber-50/70 border border-amber-200" open>
                 <summary class="font-extrabold text-amber-950 cursor-pointer">📋 Panduan Skoring Rubrik Presenter (${post.rubricMode === 'custom' ? 'Rubrik Mandiri Siswa' : 'Rubrik Standar Sistem'})</summary>
                 <div class="mt-2 space-y-1.5 text-[11px] text-amber-950">
                   ${rubric.map((r) => `<div><strong>${esc(r.name)} (${r.weight}%):</strong> L4: ${esc(r.desc4)} | L1: ${esc(r.desc1)}</div>`).join('')}
                 </div>
               </details>`
        }

        <!-- BAGIAN 2: FORM PERAN INDIVIDU SPESIFIK PER ANGGOTA (ANTI FREE-RIDER) -->
        <div class="space-y-3">
          ${
            useSplitGroupAndIndiv
              ? `<div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                   <div class="font-extrabold text-sm text-indigo-950">👤 Bagian 2: Penilaian Rubrik Khusus Peran Masing-Masing Anggota (${targets.length} Orang) ${info('pa_role_specific')}</div>
                   <span class="text-[10.5px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">Rumus: 40% Overall Kelompok + 60% Rubrik Peran Individu</span>
                 </div>`
              : ''
          }
          ${targets.map((t, idx) => {
            const mRub = memberRubMap[t.siswaId] || perTargetRub;
            return `
            <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3" data-pa-target-card="${esc(t.siswaId)}">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded bg-slate-900 text-white font-bold">#${idx + 1}</span>
                  <strong class="text-sm text-slate-900">${esc(t.nama)}</strong>
                  ${t.siswaId === u.id ? '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10px]">🪞 Penilaian Diri Sendiri</span>' : ''}
                  <span class="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-900 font-extrabold text-[10.5px]">🎯 Rubrik Peran: ${esc(t.role)}</span>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  ${useSplitGroupAndIndiv ? `<span class="text-[10.5px] text-slate-600 font-bold">Skor Peran: <strong id="paIndOnly_${esc(t.siswaId)}" class="text-indigo-800">88</strong></span><span class="text-slate-300">•</span>` : ''}
                  <span class="text-[11px] text-slate-600 font-bold">Saran Nilai Akhir ${info('pa_score_comment')}:</span>
                  <span id="paSug_${esc(t.siswaId)}" class="px-2.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-900 font-extrabold">88</span>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${mRub.map((r) => `
                  <div class="bg-white p-2.5 rounded-xl border border-slate-200">
                    <label class="block font-bold text-slate-700 mb-1">${esc(r.name)} (${r.weight}%) ${infoCustom(`${r.name} — Peran ${t.role} (${r.weight}%)`, `L4 (93–98): ${r.desc4 || '-'} | L3 (85–92): ${r.desc3 || '-'}`, `L2 (75–84): ${r.desc2 || '-'} | L1 (0–74): ${r.desc1 || '-'}`)}</label>
                    <select data-pa-crit="${esc(t.siswaId)}" data-crit-id="${esc(r.id)}" class="w-full px-2 py-1.5 rounded-lg border font-bold bg-white">
                      <option value="4">Level 4 — Sangat Unggul (93–98)</option>
                      <option value="3" selected>Level 3 — Aktif &amp; Baik (85–92)</option>
                      <option value="2">Level 2 — Minimalis / Cukup (75–84)</option>
                      <option value="1">Level 1 — Pasif / Tidak Berkontribusi (0–74)</option>
                    </select>
                  </div>
                `).join('')}
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-1">Komentar Objektif untuk ${esc(t.nama)} sebagai ${esc(t.role)} * ${info('pa_bias_flag')}</label>
                <textarea data-pa-comment="${esc(t.siswaId)}" rows="2" required placeholder="Contoh: Sebagai ${esc(t.role)}, ${esc(t.nama)} menjalankan tugasnya dengan sangat baik, jelas, dan membantu tim..." class="w-full p-2.5 rounded-xl border bg-white"></textarea>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center bg-white p-3 rounded-xl border border-emerald-200">
                <div>
                  <label class="block font-bold text-emerald-900 mb-1">Mode Penentuan Nilai Akhir ${info('pa_score_comment')}</label>
                  <select data-pa-scmode="${esc(t.siswaId)}" class="w-full px-2.5 py-1.5 rounded-lg border font-bold bg-white">
                    <option value="comment_auto">✨ Otomatis (Overall + Rubrik Peran + Komentar)</option>
                    <option value="manual">✏️ Atur Nilai Sendiri (Manual)</option>
                  </select>
                </div>
                <div>
                  <label class="block font-bold text-emerald-900 mb-1">Nilai Akhir ${esc(t.nama)} (0–98) ${info('pa_antifreerider')}</label>
                  <input type="number" min="0" max="98" data-pa-final="${esc(t.siswaId)}" value="88" readonly class="w-full px-3 py-1.5 rounded-lg border-2 border-emerald-400 bg-emerald-50/40 font-extrabold text-center text-base text-emerald-950" />
                </div>
              </div>
            </div>
          `;
          }).join('')}
        </div>

        <!-- 3 Pertanyaan Refleksi KBC Penilai Sebaya -->
        <div class="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-2.5">
          <div class="font-extrabold text-indigo-950">🪞 Refleksi Penilai Sebaya (Kurikulum Berbasis Cinta) ${info('pa_refleksi_kbc')}</div>
          <div>
            <label class="block font-bold text-indigo-900 mb-1">1. Integritas Penilaian: Apakah nilai di atas benar-benar objektif tanpa rasa tidak enak / kedekatan pertemanan? Jelaskan:</label>
            <input type="text" name="refIntegritas" required placeholder="Ya, penilaian berdasarkan kontribusi nyata saat presentasi..." class="w-full px-3 py-2 rounded-xl border bg-white" />
          </div>
          <div>
            <label class="block font-bold text-indigo-900 mb-1">2. Poin Pembelajaran: Apa 1 wawasan paling berharga yang Anda dapat dari materi/karya ini?</label>
            <input type="text" name="refPoin" required placeholder="Saya jadi memahami..." class="w-full px-3 py-2 rounded-xl border bg-white" />
          </div>
          <div>
            <label class="block font-bold text-indigo-900 mb-1">3. Evaluasi Diri: Jika Anda di posisi penyaji, apa 1 hal yang akan Anda lakukan lebih baik lagi?</label>
            <input type="text" name="refEval" required placeholder="Saya akan menyiapkan contoh kasus yang lebih dekat..." class="w-full px-3 py-2 rounded-xl border bg-white" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t">
          <button type="button" id="btnCanPaAss" class="px-4 py-2 rounded-xl border font-bold">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm">
            ✓ Kirim Penilaian Sebaya
          </button>
        </div>
      </form>
    `);

    const calcGroupOverall = () => {
      if (!useSplitGroupAndIndiv) return { score: null, scores: {}, comment: '' };
      const gScores = {};
      document.querySelectorAll('[data-pa-grp-crit]').forEach((sel) => {
        gScores[sel.getAttribute('data-pa-grp-crit')] = Number(sel.value || 3);
      });
      const gCmt = document.getElementById('paGroupComment')?.value || '';
      const gScore = computeSuggestedScoreFromRubricAndComment(groupRub, gScores, gCmt);
      const badge = document.getElementById('paGroupOverallBadge');
      if (badge) badge.textContent = String(gScore);
      return { score: gScore, scores: gScores, comment: norm(gCmt) };
    };

    const recalcFor = (sid, gInfo) => {
      const grp = gInfo || calcGroupOverall();
      const critScores = {};
      document.querySelectorAll(`[data-pa-crit="${sid}"]`).forEach((sel) => {
        critScores[sel.getAttribute('data-crit-id')] = Number(sel.value || 3);
      });
      const cmt = document.querySelector(`[data-pa-comment="${sid}"]`)?.value || '';
      const activeMemberRub = memberRubMap[sid] || perTargetRub;
      const indScore = computeSuggestedScoreFromRubricAndComment(activeMemberRub, critScores, cmt);
      let sug = indScore;
      if (useSplitGroupAndIndiv && grp.score !== null) {
        const indEl = document.getElementById('paIndOnly_' + sid);
        if (indEl) indEl.textContent = String(indScore);
        // 40% Overall Kelompok + 60% Rubrik Peran Individu, dengan batas Anti Free-Rider bila individu pasif (< 75)
        let blended = Math.round(grp.score * 0.4 + indScore * 0.6);
        if (indScore < 75) blended = Math.min(blended, indScore + 3);
        sug = clamp(blended, 0, 98);
      }
      const sugEl = document.getElementById('paSug_' + sid);
      if (sugEl) sugEl.textContent = String(sug);
      const modeEl = document.querySelector(`[data-pa-scmode="${sid}"]`);
      const finEl = document.querySelector(`[data-pa-final="${sid}"]`);
      if (finEl && modeEl) {
        if (modeEl.value === 'comment_auto') {
          finEl.value = String(sug);
          finEl.readOnly = true;
        } else {
          finEl.readOnly = false;
        }
      }
      return { critScores, indScore, sug, grp };
    };

    const recalcAll = () => {
      const grp = calcGroupOverall();
      targets.forEach((t) => recalcFor(t.siswaId, grp));
    };

    if (useSplitGroupAndIndiv) {
      document.querySelectorAll('[data-pa-grp-crit]').forEach((el) => el.addEventListener('change', recalcAll));
      document.getElementById('paGroupComment')?.addEventListener('input', recalcAll);
    }
    targets.forEach((t) => {
      document.querySelectorAll(`[data-pa-crit="${t.siswaId}"]`).forEach((el) => el.addEventListener('change', () => recalcFor(t.siswaId)));
      document.querySelector(`[data-pa-comment="${t.siswaId}"]`)?.addEventListener('input', () => recalcFor(t.siswaId));
      document.querySelector(`[data-pa-scmode="${t.siswaId}"]`)?.addEventListener('change', () => recalcFor(t.siswaId));
    });
    recalcAll();

    document.getElementById('btnClsPaAss')?.addEventListener('click', host.closeModal);
    document.getElementById('btnCanPaAss')?.addEventListener('click', host.closeModal);
    document.getElementById('formPaSubmitReview')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const grp = calcGroupOverall();
      const pickedGrpId = document.getElementById('paReviewerGroupPick')?.value || '';
      const pickedGrp = myGroups.find((g) => g.id === pickedGrpId) || null;
      const entries = targets.map((t) => {
        const calc = recalcFor(t.siswaId, grp);
        const commentText = norm(document.querySelector(`[data-pa-comment="${t.siswaId}"]`)?.value || '');
        const scoreMode = document.querySelector(`[data-pa-scmode="${t.siswaId}"]`)?.value || 'comment_auto';
        const finalScore = clamp(Number(document.querySelector(`[data-pa-final="${t.siswaId}"]`)?.value || calc.sug), 0, 98);
        const mergedCriteria = {
          ...calc.critScores,
          _roleLabel: t.role,
          _gradingMode: gradingMode,
          _reviewScope: t.siswaId === u.id ? 'self' : (isSameGroup ? 'internal_peer' : 'external_audience'),
          ...(useSplitGroupAndIndiv ? {
            _groupOverallScore: grp.score,
            _individualRoleScore: calc.indScore,
            _groupComment: grp.comment,
            _groupCriteriaScores: grp.scores
          } : {})
        };
        return {
          targetMemberId: t.siswaId,
          targetMemberName: t.nama,
          criteriaScores: mergedCriteria,
          commentText,
          suggestedScore: calc.sug,
          scoreMode,
          finalScore
        };
      });
      const flagsMap = detectFairnessFlags(entries);
      entries.forEach((ent) => { ent.fairnessFlags = flagsMap[ent.targetMemberId] || []; });

      host.setLoader(true, 'Menyimpan Penilaian Sebaya...', 'Merekam skor objektif, komentar & refleksi Anda.');
      const res = await window.LmsApi.callApi('peer_submitReview', {
        postId: post.id,
        reviewerGroupId: pickedGrp ? pickedGrp.id : '',
        reviewerGroupName: pickedGrp ? pickedGrp.name : '',
        entries,
        reflection: {
          integritas: norm(fd.get('refIntegritas')),
          poinPembelajaran: norm(fd.get('refPoin')),
          evaluasiDiri: norm(fd.get('refEval'))
        }
      });
      host.setLoader(false);
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengirim penilaian.', 'error');
      host.closeModal();
      await ensureStudentLoaded(host, true);
      host.showToast(
        pickedGrp && gradingMode === 'group_collective'
          ? `Penilaian kolektif atas nama ${pickedGrp.name} berhasil disimpan!`
          : 'Penilaian sebaya Anda berhasil disimpan! Terima kasih telah menilai secara objektif.',
        'success'
      );
      host.render();
    });
  }

  function openPostDetailModal(host, postId, isTeacher) {
    const postsList = isTeacher ? paState.tPosts : paState.posts;
    const reviewsList = isTeacher ? paState.tReviews : paState.reviews;
    const groupsList = isTeacher ? paState.tGroups : paState.groups;
    const post = postsList.find((p) => p.id === postId);
    if (!post) return;
    const memberScores = computePostMemberScores(post, reviewsList, groupsList);
    const rubric = Array.isArray(post.rubric) && post.rubric.length ? post.rubric : SYSTEM_RUBRIC;
    const rubGrp = rubric.filter((r) => (r.scope || 'group') === 'group');
    const rubInd = rubric.filter((r) => r.scope === 'individual');
    const postRevs = reviewsList.filter((r) => r.postId === post.id);
    const grpVals = postRevs
      .map((rv) => (rv.criteriaScores && rv.criteriaScores._groupOverallScore !== undefined ? Number(rv.criteriaScores._groupOverallScore) : null))
      .filter((v) => v !== null && !isNaN(v));
    const avgGroupOverall = grpVals.length ? clamp(Math.round(grpVals.reduce((a, b) => a + b, 0) / grpVals.length), 0, 98) : null;

    host.openModal(`
      <div class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold text-emerald-700 uppercase">💬 Detail Penilaian Sebaya &amp; Rubrik Presenter</span>
            <h3 class="text-lg font-extrabold text-slate-900">${esc(post.title)}</h3>
          </div>
          <button type="button" id="btnClsPaDet" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        ${
          avgGroupOverall !== null
            ? `<div class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2">
                 <div>
                   <div class="font-extrabold text-amber-950">🏆 Rata-rata Nilai Overall Kelompok ${info('pa_overall_group')}</div>
                   <div class="text-[11px] text-amber-900">Gabungan penilaian kualitas materi, media LKPD &amp; kekompakan tim dari audiens penilai.</div>
                 </div>
                 <span class="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white font-extrabold text-base">${avgGroupOverall} / 98</span>
               </div>`
            : ''
        }

        <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <div class="font-extrabold text-amber-950">🎤 Rubrik Presenter (${post.rubricMode === 'custom' ? 'Kustom Siswa' : 'Standar Sistem'}):</div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${(post.plan && post.plan.assessorGradingMode === 'group_collective') ? 'bg-amber-200 text-amber-950' : 'bg-teal-100 text-teal-900'}">
              ${(post.plan && post.plan.assessorGradingMode === 'group_collective') ? '👥 Penilaian Kolektif Kelompok' : '👤 Penilaian Individu'}
            </span>
          </div>
          ${rubGrp.length ? `<div class="text-[10.5px] font-extrabold text-amber-900 uppercase pt-1">🏆 Aspek Overall Kelompok:</div>${rubGrp.map((r) => `<div>• <strong>${esc(r.name)} (${r.weight}%):</strong> ${esc(r.desc4)}</div>`).join('')}` : ''}
          ${
            post.plan && Array.isArray(post.plan.memberRoleRubrics) && post.plan.memberRoleRubrics.length
              ? `<div class="text-[10.5px] font-extrabold text-purple-900 uppercase pt-1.5">🎯 Rubrik Khusus Per Peran Anggota:</div>
                 <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                   ${post.plan.memberRoleRubrics.map((mr) => `
                     <div class="p-2 rounded-lg bg-white border border-purple-200">
                       <div class="font-extrabold text-purple-950">${esc(mr.nama)} — <span class="text-purple-700">${esc(mr.roleLabel)}</span></div>
                       ${(mr.rubric || []).map((r) => `<div class="text-[10.5px] text-slate-700">• <strong>${esc(r.name)} (${r.weight}%):</strong> ${esc(r.desc4 || '')}</div>`).join('')}
                     </div>
                   `).join('')}
                 </div>`
              : (rubInd.length ? `<div class="text-[10.5px] font-extrabold text-indigo-900 uppercase pt-1">👤 Aspek Peran Individu Anggota (Anti Free-Rider):</div>${rubInd.map((r) => `<div>• <strong>${esc(r.name)} (${r.weight}%):</strong> ${esc(r.desc4)}</div>`).join('')}` : '')
          }
        </div>

        <div class="space-y-3">
          ${memberScores.map((ms) => `
            <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                <div>
                  <strong class="text-sm text-slate-900">${esc(ms.nama)}</strong>
                  <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 font-bold text-[10.5px] ml-1">Peran: ${esc(ms.role)}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-extrabold">
                    Nilai Akhir: ${ms.finalScore != null ? ms.finalScore : '—'}
                  </span>
                  ${
                    isTeacher
                      ? `<input type="number" min="0" max="98" id="paOvSc_${esc(ms.siswaId)}" value="${ms.finalScore != null ? ms.finalScore : ''}" placeholder="Mediasi" class="w-20 px-2 py-1 rounded-lg border font-extrabold text-center bg-white" />
                         <button type="button" data-pa-t-override="${esc(ms.siswaId)}" class="px-3 py-1 rounded-lg bg-indigo-700 text-white font-extrabold">Simpan Override</button>`
                      : ''
                  }
                </div>
              </div>
              ${
                ms.reviews.length === 0
                  ? '<div class="text-slate-400 italic">Belum ada ulasan dari teman sebaya.</div>'
                  : ms.reviews.map((rv) => {
                    const cs = rv.criteriaScores || {};
                    const hasSplit = cs._groupOverallScore !== undefined && cs._individualRoleScore !== undefined;
                    return `
                    <div class="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div class="flex flex-wrap items-center justify-between gap-1">
                        <span class="font-bold text-slate-800">${esc(rv.reviewerName)} (${esc(rv.reviewerKelas)})${rv.reviewerGroupName ? ` • ${esc(rv.reviewerGroupName)}` : ''}</span>
                        <span class="font-extrabold text-emerald-800">
                          ${hasSplit ? `<span class="text-amber-700 mr-1.5">Tim: ${cs._groupOverallScore}</span><span class="text-indigo-700 mr-1.5">Peran: ${cs._individualRoleScore}</span>` : ''}
                          Akhir: ${rv.finalScore} <span class="text-[10px] font-normal text-slate-500">(${rv.scoreMode === 'manual' ? 'Manual' : 'Otomatis'})</span>
                        </span>
                      </div>
                      ${cs._groupComment ? `<div class="text-[11px] text-amber-900 bg-amber-50/60 px-2 py-1 rounded">🏆 Catatan Tim: "${esc(cs._groupComment)}"</div>` : ''}
                      <div class="text-slate-700">"${esc(rv.commentText)}"</div>
                      ${
                        (rv.fairnessFlags || []).length
                          ? `<div class="text-[10.5px] font-bold text-rose-700 bg-rose-50 px-2 py-1 rounded-lg">🚨 ${esc(rv.fairnessFlags.join(' | '))}</div>`
                          : ''
                      }
                      ${
                        rv.reflection && (rv.reflection.integritas || rv.reflection.poinPembelajaran)
                          ? `<div class="text-[10.5px] text-indigo-900 bg-indigo-50/50 px-2 py-1 rounded-lg">🪞 Integritas: ${esc(rv.reflection.integritas || '-')} • Poin: ${esc(rv.reflection.poinPembelajaran || '-')}</div>`
                          : ''
                      }
                    </div>
                  `;
                  }).join('')
              }
            </div>
          `).join('')}
        </div>
      </div>
    `);

    document.getElementById('btnClsPaDet')?.addEventListener('click', host.closeModal);
    if (isTeacher) {
      document.querySelectorAll('[data-pa-t-override]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const sid = btn.getAttribute('data-pa-t-override');
          const sc = document.getElementById('paOvSc_' + sid)?.value;
          const res = await window.LmsApi.callApi('t_peerOverrideScore', { postId: post.id, siswaId: sid, score: sc, note: 'Mediasi & Verifikasi Guru' });
          if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan override.', 'error');
          await ensureTeacherLoaded(host, true);
          host.showToast('Nilai mediasi guru berhasil disimpan!', 'success');
          openPostDetailModal(host, postId, true);
        });
      });
    }
  }

  function openManualGroupModal(host) {
    const u = host.user || {};
    const classmates = paState.peers.filter((p) => p.id !== u.id && norm(p.kelas).toUpperCase() === norm(u.kelas).toUpperCase());
    host.openModal(`
      <form id="formPaManualGroup" class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold text-emerald-700 uppercase">👥 Pembentukan Kelompok Manual</span>
            <h3 class="text-lg font-extrabold text-slate-900">Buat Kelompok Baru Kelas ${esc(u.kelas)}</h3>
          </div>
          <button type="button" id="btnClsPaGrp" class="font-bold text-slate-400 text-base">✕</button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-slate-700 mb-1">Nama Kelompok *</label>
            <input type="text" name="name" required placeholder="Mis. Kelompok 1 — Al-Hasib" class="w-full px-3 py-2 rounded-xl border font-bold" />
          </div>
          <div>
            <label class="block font-bold text-slate-700 mb-1">Materi / Topik Presentasi</label>
            <input type="text" name="topic" placeholder="Mis. Bab 2: Tasamuh & Musawah" class="w-full px-3 py-2 rounded-xl border" />
          </div>
        </div>
        <div>
          <label class="block font-bold text-slate-700 mb-1">Pilih Anggota Kelompok &amp; Tentukan Peran Nyatanya (Anda otomatis sebagai Ketua):</label>
          <div class="max-h-56 overflow-y-auto p-3 rounded-xl bg-slate-50 border space-y-1.5">
            ${classmates.map((c) => `
              <div class="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border">
                <label class="flex items-center gap-2 font-bold cursor-pointer">
                  <input type="checkbox" name="grpMember" value="${esc(c.id)}" data-mname="${esc(c.nama)}" class="rounded text-emerald-700" />
                  <span>${esc(c.nama)}</span>
                </label>
                <select id="paRole_${esc(c.id)}" class="px-2 py-1 rounded border text-[11px] font-semibold">
                  ${TEAM_ROLES.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
                </select>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2 border-t">
          <button type="button" id="btnCanPaGrp" class="px-4 py-2 rounded-xl border font-bold">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-extrabold">✓ Simpan Kelompok</button>
        </div>
      </form>
    `);
    document.getElementById('btnClsPaGrp')?.addEventListener('click', host.closeModal);
    document.getElementById('btnCanPaGrp')?.addEventListener('click', host.closeModal);
    document.getElementById('formPaManualGroup')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const members = [{ siswaId: u.id, nama: u.nama, role: 'Ketua / Koordinator' }];
      form.querySelectorAll('input[name="grpMember"]:checked').forEach((chk) => {
        const sid = chk.value;
        members.push({ siswaId: sid, nama: chk.getAttribute('data-mname'), role: document.getElementById('paRole_' + sid)?.value || 'Anggota' });
      });
      const res = await window.LmsApi.callApi('peer_saveGroup', {
        group: { name: fd.get('name'), topic: fd.get('topic'), members, creationMode: 'manual' }
      });
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal membuat kelompok.', 'error');
      host.closeModal();
      await ensureStudentLoaded(host, true);
      host.showToast('Kelompok berhasil dibentuk!', 'success');
      host.render();
    });
  }

  function openCreateTaskModal(host, prefill) {
    const u = host.user || {};
    const pf = prefill || null;
    const mods = host.modules || [];
    const courses = host.courses || [];
    const myGroups = paState.groups.filter((g) => paState.myGroupIds.includes(g.id));
    const classmates = paState.peers.filter((p) => p.id !== u.id && norm(p.kelas).toUpperCase() === norm(u.kelas).toUpperCase());
    const initTaskItems = pf && Array.isArray(pf.taskItems) && pf.taskItems.filter(Boolean).length
      ? pf.taskItems.filter(Boolean)
      : pf && pf.taskInstructions
      ? pf.taskInstructions.split(/\r?\n/).map((x) => x.replace(/^\d+\.\s*/, '').trim()).filter(Boolean)
      : ['', ''];
    const initAudRubric = pf && Array.isArray(pf.audienceRubric) && pf.audienceRubric.length
      ? pf.audienceRubric
      : SYSTEM_AUDIENCE_RUBRIC;

    const buildAudRubRow = (r, idx) => `
      <div class="p-2 rounded-lg bg-white border border-sky-200 space-y-1.5" data-modal-ar-row>
        <div class="grid grid-cols-12 gap-1.5 items-center">
          <input type="text" name="arName" value="${esc(r ? r.name : '')}" placeholder="Kriteria Penilaian Audiens ${idx + 1}..." class="col-span-7 px-2.5 py-1.5 rounded-lg border font-bold bg-white" />
          <input type="number" name="arWeight" value="${r ? Number(r.weight || 25) : 25}" min="5" max="100" class="col-span-2 px-2 py-1.5 rounded-lg border text-center font-bold bg-white" />
          <input type="text" name="arDesc4" value="${esc(r ? r.desc4 : '')}" placeholder="Level 4 (93–98)..." class="col-span-2 px-2 py-1.5 rounded-lg border bg-emerald-50/40" />
          <button type="button" data-modal-del-ar class="col-span-1 px-1.5 py-1.5 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
        </div>
      </div>
    `;

    host.openModal(`
      <form id="formPaCreateTask" class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold text-emerald-700 uppercase">📝 Tugas Relevan untuk Audiens + Rubrik Audiens</span>
            <h3 class="text-lg font-extrabold text-slate-900">Buat Tugas Audiens / Kelompok Tertentu</h3>
          </div>
          <button type="button" id="btnClsPaTsk" class="font-bold text-slate-400 text-base">✕</button>
        </div>
        ${
          mods.length
            ? `<div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center gap-2">
                <span class="font-extrabold text-emerald-950">✨ Generate Rencana Tugas &amp; Rubrik Audiens dari Modul:</span>
                <select id="paModalTaskMod" class="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white font-bold">
                  ${mods.map((m) => {
                    const cr = courses.find((c) => c.id === m.courseId);
                    return `<option value="${esc(m.id)}" ${pf && pf.moduleId === m.id ? 'selected' : ''}>${esc(cr ? `[${cr.subject}] ` : '')}${esc(m.title)}</option>`;
                  }).join('')}
                </select>
                <button type="button" id="btnPaModalAutoFillTask" class="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold">
                  ⚡ Generate Otomatis
                </button>
              </div>`
            : ''
        }
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold mb-1">Judul Tugas *</label>
            <input type="text" name="title" required value="${esc(pf ? pf.taskTitle : '')}" placeholder="Mis. Analisis Kasus Hoaks Media Sosial" class="w-full px-3 py-2 rounded-xl border font-bold" />
          </div>
          <div>
            <label class="block font-bold mb-1">Atas Nama Kelompok (Opsional)</label>
            <select name="groupId" class="w-full px-3 py-2 rounded-xl border bg-white font-bold">
              <option value="">Individu (${esc(u.nama)})</option>
              ${myGroups.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block font-bold mb-1">Target Penerima Tugas ${info('pa_task_target')}</label>
          <select name="targetType" id="paTaskTargetType" class="w-full px-3 py-2 rounded-xl border bg-white font-bold">
            <option value="class">🏫 Seluruh Audiens Sekelas (${esc(u.kelas)})</option>
            <option value="students">👤 Siswa Tertentu</option>
            <option value="groups">👥 Kelompok Tertentu</option>
          </select>
        </div>
        <div id="paTaskTargetPickBox" class="hidden p-3 rounded-xl bg-slate-50 border max-h-32 overflow-y-auto space-y-1">
          ${classmates.map((c) => `<label class="inline-flex items-center gap-1.5 mr-3"><input type="checkbox" name="taskTargetId" value="${esc(c.id)}" /> ${esc(c.nama)}</label>`).join('')}
        </div>

        <!-- Daftar Butir Tugas Audiens (Form Terpisah +) -->
        <div class="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label class="font-extrabold text-emerald-950">Butir Pertanyaan / Instruksi Tugas Audiens * ${info('pl_task_plan')}</label>
            <button type="button" id="btnPaModalAddTaskItem" class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px]">+ Tambah Butir</button>
          </div>
          <div id="paModalTaskItemList" class="space-y-2">
            ${initTaskItems.map((it, i) => `
              <div class="flex items-start gap-1.5" data-modal-ti-row>
                <span class="mt-1 px-2 py-0.5 rounded bg-emerald-700 text-white font-extrabold text-[10px] shrink-0">T${i + 1}</span>
                <textarea rows="2" name="taskItemText" placeholder="Tuliskan pertanyaan / tugas ke-${i + 1}..." class="flex-1 p-2 rounded-lg border bg-white">${esc(it)}</textarea>
                <button type="button" data-modal-del-ti class="mt-1 px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Rubrik Audiens (Dipakai Kelompok Presenter Menilai Audiens) -->
        <div class="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="font-extrabold text-sky-950">🙋 Rubrik Audiens (Untuk Kelompok Presenter Menilai Audiens) ${info('pl_rubric_audience')}</div>
              <div class="text-[10.5px] text-sky-800">Dipakai sebagai panduan skoring saat menilai jawaban &amp; partisipasi setiap siswa audiens.</div>
            </div>
            <button type="button" id="btnPaModalAddAudRub" class="px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-extrabold text-[11px]">+ Tambah Kriteria</button>
          </div>
          <div id="paModalAudRubList" class="space-y-1.5">
            ${initAudRubric.map((r, i) => buildAudRubRow(r, i)).join('')}
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t">
          <button type="button" id="btnCanPaTsk" class="px-4 py-2 rounded-xl border font-bold">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-extrabold">✓ Bagikan Tugas Audiens</button>
        </div>
      </form>
    `);
    document.getElementById('btnClsPaTsk')?.addEventListener('click', host.closeModal);
    document.getElementById('btnCanPaTsk')?.addEventListener('click', host.closeModal);

    const wireTaskDel = () => {
      const tiBox = document.getElementById('paModalTaskItemList');
      tiBox?.querySelectorAll('[data-modal-del-ti]').forEach((b) => {
        if (b.dataset.wired) return;
        b.dataset.wired = '1';
        b.addEventListener('click', () => {
          if (tiBox.children.length > 1) b.closest('[data-modal-ti-row]')?.remove();
        });
      });
      const arBox = document.getElementById('paModalAudRubList');
      arBox?.querySelectorAll('[data-modal-del-ar]').forEach((b) => {
        if (b.dataset.wired) return;
        b.dataset.wired = '1';
        b.addEventListener('click', () => {
          if (arBox.children.length > 1) b.closest('[data-modal-ar-row]')?.remove();
        });
      });
    };
    wireTaskDel();
    document.getElementById('btnPaModalAddTaskItem')?.addEventListener('click', () => {
      const box = document.getElementById('paModalTaskItemList');
      if (!box) return;
      const n = box.children.length + 1;
      const div = document.createElement('div');
      div.className = 'flex items-start gap-1.5';
      div.setAttribute('data-modal-ti-row', '');
      div.innerHTML = `<span class="mt-1 px-2 py-0.5 rounded bg-emerald-700 text-white font-extrabold text-[10px] shrink-0">T${n}</span><textarea rows="2" name="taskItemText" placeholder="Tuliskan pertanyaan / tugas ke-${n}..." class="flex-1 p-2 rounded-lg border bg-white"></textarea><button type="button" data-modal-del-ti class="mt-1 px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>`;
      box.appendChild(div);
      wireTaskDel();
    });
    document.getElementById('btnPaModalAddAudRub')?.addEventListener('click', () => {
      const box = document.getElementById('paModalAudRubList');
      if (!box) return;
      const wrap = document.createElement('div');
      wrap.innerHTML = buildAudRubRow({ name: '', weight: 20, desc4: '' }, box.children.length);
      box.appendChild(wrap.firstElementChild);
      wireTaskDel();
    });

    document.getElementById('btnPaModalAutoFillTask')?.addEventListener('click', () => {
      const mid = document.getElementById('paModalTaskMod')?.value;
      const selMod = mods.find((m) => m.id === mid) || mods[0] || null;
      if (!selMod) return;
      const gen = generateModulePlanDraft(selMod, { productFormat: 'studi_kasus', rubricFocus: 'lkpd_kasus', duration: 60 }, courses);
      host.showToast('Rencana tugas & Rubrik Audiens otomatis diisi dari modul berjalan!', 'success');
      openCreateTaskModal(host, gen);
    });
    document.getElementById('paTaskTargetType')?.addEventListener('change', (e) => {
      document.getElementById('paTaskTargetPickBox')?.classList.toggle('hidden', e.target.value !== 'students');
    });
    document.getElementById('formPaCreateTask')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const gid = fd.get('groupId') || '';
      const grp = myGroups.find((g) => g.id === gid);
      const targetIds = Array.from(form.querySelectorAll('input[name="taskTargetId"]:checked')).map((x) => x.value);
      const tItems = Array.from(form.querySelectorAll('textarea[name="taskItemText"]')).map((x) => norm(x.value)).filter(Boolean);
      if (!tItems.length) return host.showToast('Minimal isi 1 butir instruksi tugas audiens.', 'warning');
      const instructions = tItems.map((x, i) => `${i + 1}. ${x}`).join('\n');
      const audRub = Array.from(form.querySelectorAll('[data-modal-ar-row]')).map((row, idx) => ({
        id: `ra${idx + 1}`,
        scope: 'audience',
        name: norm(row.querySelector('[name="arName"]')?.value),
        weight: Number(row.querySelector('[name="arWeight"]')?.value || 25),
        desc4: norm(row.querySelector('[name="arDesc4"]')?.value) || 'Sangat baik & tepat',
        desc3: 'Baik & cukup jelas',
        desc2: 'Cukup, perlu dilengkapi',
        desc1: 'Kurang / tidak relevan'
      })).filter((x) => x.name);

      const res = await window.LmsApi.callApi('peer_saveTask', {
        task: {
          title: fd.get('title'),
          groupId: gid,
          groupName: grp ? grp.name : '',
          targetType: fd.get('targetType') || 'class',
          targetIds,
          instructions,
          rubric: audRub.length ? audRub : SYSTEM_AUDIENCE_RUBRIC,
          assessmentEnabled: true
        }
      });
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal membuat tugas.', 'error');
      host.closeModal();
      await ensureStudentLoaded(host, true);
      host.showToast('Tugas audiens & Rubrik Audiens berhasil dibagikan!', 'success');
      host.render();
    });
  }

  function openDoTaskModal(host, taskId) {
    const t = paState.tasks.find((x) => x.id === taskId);
    if (!t) return;
    const u = host.user || {};
    const existing = paState.taskSubmissions.find((s) => s.taskId === taskId && s.siswaId === u.id);
    host.openModal(`
      <form id="formPaDoTask" class="p-6 space-y-4 text-xs">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold text-emerald-700 uppercase">✍️ Pengerjaan Tugas Audiens</span>
            <h3 class="text-lg font-extrabold text-slate-900">${esc(t.title)}</h3>
          </div>
          <button type="button" id="btnClsPaDo" class="font-bold text-slate-400 text-base">✕</button>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border text-slate-700 whitespace-pre-line">${esc(t.instructions)}</div>
        <div>
          <label class="block font-bold mb-1">Jawaban / Refleksi Anda *</label>
          <textarea name="answerText" rows="5" required class="w-full p-3 rounded-xl border">${esc(existing ? existing.answerText : '')}</textarea>
        </div>
        <div>
          <label class="block font-bold mb-1">Lampiran Berkas / Foto (Opsional)</label>
          <input type="file" id="paTaskWorkFile" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" class="w-full text-xs" />
        </div>
        <div class="flex justify-end gap-2 pt-2 border-t">
          <button type="button" id="btnCanPaDo" class="px-4 py-2 rounded-xl border font-bold">Batal</button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-extrabold">✓ Kirim Jawaban</button>
        </div>
      </form>
    `);
    document.getElementById('btnClsPaDo')?.addEventListener('click', host.closeModal);
    document.getElementById('btnCanPaDo')?.addEventListener('click', host.closeModal);
    document.getElementById('formPaDoTask')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const fileEl = document.getElementById('paTaskWorkFile');
      let filePayload = null;
      if (fileEl && fileEl.files && fileEl.files[0]) {
        try { filePayload = await window.LmsApi.readFileAsBase64(fileEl.files[0]); }
        catch (err) { return host.showToast(err.message, 'error'); }
      }
      const res = await window.LmsApi.callApi('peer_submitTaskWork', { taskId, answerText: fd.get('answerText'), filePayload });
      if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengirim jawaban.', 'error');
      host.closeModal();
      await ensureStudentLoaded(host, true);
      host.showToast('Jawaban tugas audiens berhasil dikirim!', 'success');
      host.render();
    });
  }

  function openTaskSubsModal(host, taskId, isTeacher) {
    const tasksList = isTeacher ? paState.tTasks : paState.tasks;
    const subsList = isTeacher ? paState.tTaskSubs : paState.taskSubmissions;
    const t = (tasksList || []).find((x) => x.id === taskId);
    if (!t) return;
    const subs = (subsList || []).filter((s) => s.taskId === taskId);
    const u = host.user || {};
    const audRub = Array.isArray(t.rubric) && t.rubric.length ? t.rubric : SYSTEM_AUDIENCE_RUBRIC;
    host.openModal(`
      <div class="p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold text-sky-700 uppercase">🙋 Rubrik Audiens — Kelompok Presenter Menilai Audiens ${info('pl_rubric_audience')}</span>
            <h3 class="text-lg font-extrabold text-slate-900">${esc(t.title)} (${subs.length} Jawaban)</h3>
          </div>
          <button type="button" id="btnClsPaSub" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <details class="p-3 rounded-xl bg-sky-50/70 border border-sky-200" open>
          <summary class="font-extrabold text-sky-950 cursor-pointer">📋 Panduan Rubrik Audiens (Digunakan Presenter Menilai Jawaban &amp; Partisipasi Audiens)</summary>
          <div class="mt-2 space-y-1 text-[11px] text-sky-950">
            ${audRub.map((r) => `<div>• <strong>${esc(r.name)} (${r.weight}%):</strong> L4: ${esc(r.desc4)}</div>`).join('')}
          </div>
        </details>

        ${
          subs.length === 0
            ? '<div class="p-8 text-center text-slate-400">Belum ada jawaban audiens yang masuk.</div>'
            : subs.map((s) => `
              <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <strong>${esc(s.studentName)} (${esc(s.kelas)})</strong>
                  <span class="px-2.5 py-0.5 rounded-lg font-extrabold ${s.score !== null ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200 text-slate-600'}">
                    ${s.score !== null ? `Nilai: ${s.score}` : 'Belum Dinilai'}
                  </span>
                </div>
                <div class="p-2.5 rounded-lg bg-white border whitespace-pre-line">${esc(s.answerText)}</div>
                ${s.fileUrl ? `<a href="${esc(s.fileUrl)}" target="_blank" class="text-emerald-700 font-bold hover:underline">📎 ${esc(s.fileName || 'Lampiran')}</a>` : ''}
                ${
                  !isTeacher && s.siswaId !== u.id
                    ? `<div class="p-3 rounded-xl bg-sky-50/50 border border-sky-200 space-y-2">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          ${audRub.map((r) => `
                            <div class="bg-white p-2 rounded-lg border border-sky-100">
                              <label class="block text-[10.5px] font-bold text-slate-700 mb-0.5">${esc(r.name)} (${r.weight}%) ${infoCustom(`${r.name} (${r.weight}%)`, `L4: ${r.desc4 || '-'} | L3: ${r.desc3 || '-'}`, `L2: ${r.desc2 || '-'} | L1: ${r.desc1 || '-'}`)}</label>
                              <select data-pa-aud-crit="${esc(s.id)}" data-crit-id="${esc(r.id)}" class="w-full px-2 py-1 rounded border font-bold bg-white text-[11px]">
                                <option value="4">L4 — Sangat Baik (93–98)</option>
                                <option value="3" selected>L3 — Baik (85–92)</option>
                                <option value="2">L2 — Cukup (75–84)</option>
                                <option value="1">L1 — Kurang (0–74)</option>
                              </select>
                            </div>
                          `).join('')}
                        </div>
                        <div class="flex flex-wrap items-center gap-2 pt-1">
                          <input type="number" min="0" max="98" id="paTsSc_${esc(s.id)}" value="${s.score !== null ? s.score : 88}" class="w-20 px-2 py-1.5 rounded-lg border-2 border-sky-400 font-extrabold text-center bg-white" />
                          <input type="text" id="paTsCm_${esc(s.id)}" value="${esc(s.comment || '')}" placeholder="Komentar objektif untuk audiens..." class="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border bg-white" />
                          <button type="button" data-pa-grade-ts="${esc(s.id)}" class="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-extrabold">✓ Simpan Nilai</button>
                        </div>
                      </div>`
                    : ''
                }
              </div>
            `).join('')
        }
      </div>
    `);
    document.getElementById('btnClsPaSub')?.addEventListener('click', host.closeModal);
    // Auto-calculate audience score from Audience Rubric levels
    subs.forEach((s) => {
      const sels = document.querySelectorAll(`[data-pa-aud-crit="${s.id}"]`);
      const recalcAud = () => {
        const cs = {};
        sels.forEach((el) => { cs[el.getAttribute('data-crit-id')] = Number(el.value || 3); });
        const cmt = document.getElementById('paTsCm_' + s.id)?.value || '';
        const sc = computeSuggestedScoreFromRubricAndComment(audRub, cs, cmt);
        const inp = document.getElementById('paTsSc_' + s.id);
        if (inp) inp.value = String(sc);
      };
      sels.forEach((el) => el.addEventListener('change', recalcAud));
    });
    document.querySelectorAll('[data-pa-grade-ts]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sid = btn.getAttribute('data-pa-grade-ts');
        const score = clamp(Number(document.getElementById('paTsSc_' + sid)?.value || 80), 0, 98);
        const comment = document.getElementById('paTsCm_' + sid)?.value || '';
        const res = await window.LmsApi.callApi('peer_gradeTaskWork', { submissionId: sid, score, comment });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan nilai.', 'error');
        await ensureStudentLoaded(host, true);
        host.showToast('Nilai tugas audiens berdasarkan Rubrik Audiens tersimpan!', 'success');
        openTaskSubsModal(host, taskId);
      });
    });
  }

  function exportTeacherPeerExcel(host) {
    if (!window.XLSX) return host.showToast('Library Excel belum termuat.', 'error');
    const students = (host.students || []).filter((s) => s.jenis !== 'uji_coba' && (paState.tFilterKelas === 'all' || norm(s.kelas).toUpperCase() === paState.tFilterKelas));
    const posts = paState.tPosts.filter((p) => paState.tFilterKelas === 'all' || norm(p.kelas).toUpperCase() === paState.tFilterKelas);
    const header = ['No', 'Nama Siswa', 'Kelas', ...posts.map((p, i) => `${i + 1}. ${p.title.slice(0, 28)}`), 'NAH Sebaya'];
    const rows = [header];
    students.forEach((st, idx) => {
      const cols = posts.map((p) => {
        const ms = computePostMemberScores(p, paState.tReviews, paState.tGroups).find((x) => x.siswaId === st.id);
        return ms && ms.finalScore != null ? ms.finalScore : '';
      });
      const avg = paState.tPeerAvgs[st.id];
      rows.push([idx + 1, st.nama, st.kelas, ...cols, avg != null ? avg : '']);
    });
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(rows), 'Daftar_Nilai_Sebaya');
    window.XLSX.writeFile(wb, `Daftar_Nilai_Penilaian_Sebaya_${paState.tFilterKelas === 'all' ? 'Semua_Kelas' : paState.tFilterKelas}.xlsx`);
    host.showToast('Rekap Excel Penilaian Sebaya berhasil diunduh!', 'success');
  }

  /* ===================== EVENT BINDINGS ===================== */
  function bindStudentEvents(host) {
    if (!paState.stuLoaded) { ensureStudentLoaded(host, false).then(() => host.render()); return; }
    document.querySelectorAll('[data-pa-stu-sub]').forEach((b) => {
      b.addEventListener('click', () => { paState.stuSubTab = b.getAttribute('data-pa-stu-sub'); host.render(); });
    });
    document.querySelectorAll('[data-pa-gal-filter]').forEach((b) => {
      b.addEventListener('click', () => { paState.galleryFilter = b.getAttribute('data-pa-gal-filter'); host.render(); });
    });
    document.getElementById('btnPaNewKarya')?.addEventListener('click', () => openPostCreatorModal(host, 'karya'));
    document.getElementById('btnPaNewPresentasi')?.addEventListener('click', () => openPostCreatorModal(host, 'presentasi'));
    document.getElementById('btnPaOpenPlannerShortcut')?.addEventListener('click', () => {
      paState.stuSubTab = 'planner';
      host.render();
    });
    document.getElementById('btnPaStartGuidedPres')?.addEventListener('click', () => openPostCreatorModal(host, 'presentasi'));
    document.getElementById('btnPaCreateManualGroup')?.addEventListener('click', () => openManualGroupModal(host));
    if (paState.stuSubTab === 'planner') bindPlannerEvents(host, false);

    document.querySelectorAll('[data-pa-open-assess]').forEach((b) => {
      b.addEventListener('click', () => openAssessModal(host, b.getAttribute('data-pa-open-assess')));
    });
    document.querySelectorAll('[data-pa-view-detail]').forEach((b) => {
      b.addEventListener('click', () => openPostDetailModal(host, b.getAttribute('data-pa-view-detail'), false));
    });
    document.querySelectorAll('[data-pa-edit-post]').forEach((b) => {
      b.addEventListener('click', () => {
        const post = paState.posts.find((p) => p.id === b.getAttribute('data-pa-edit-post'));
        if (post) openPostCreatorModal(host, post.postKind || 'karya', null, { post, isTeacher: false });
      });
    });
    document.querySelectorAll('[data-pa-del-post]').forEach((b) => {
      b.addEventListener('click', async () => {
        const pid = b.getAttribute('data-pa-del-post');
        const post = paState.posts.find((p) => p.id === pid);
        if (!confirm(`Hapus karya "${post ? post.title : ''}" beserta seluruh ulasan dan tugas audiens terkait? Tindakan ini tidak dapat dibatalkan.`)) return;
        host.setLoader(true, 'Menghapus Karya...', 'Membersihkan karya, ulasan & tugas audiens terkait.');
        const res = await window.LmsApi.callApi('peer_deletePost', { postId: pid });
        host.setLoader(false);
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menghapus karya.', 'error');
        await ensureStudentLoaded(host, true);
        host.showToast('Karya/presentasi berhasil dihapus dari Galeri.', 'success');
        host.render();
      });
    });
    document.querySelectorAll('[data-pa-toggle-assess]').forEach((b) => {
      b.addEventListener('click', async () => {
        const postId = b.getAttribute('data-pa-toggle-assess');
        const enabled = b.getAttribute('data-next-enabled') === '1';
        const res = await window.LmsApi.callApi('peer_toggleAssess', { postId, enabled });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengubah status.', 'error');
        await ensureStudentLoaded(host, true);
        host.showToast(`Penilaian sebaya kini ${enabled ? 'Diaktifkan' : 'Dinonaktifkan'}.`, 'success');
        host.render();
      });
    });
    document.querySelectorAll('[data-pa-toggle-int-peer]').forEach((b) => {
      b.addEventListener('click', async () => {
        const postId = b.getAttribute('data-pa-toggle-int-peer');
        const nextVal = b.getAttribute('data-next-val') === '1';
        const res = await window.LmsApi.callApi('peer_toggleAssess', { postId, allowInternalPeerAssess: nextVal });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengubah status penilaian tim.', 'error');
        await ensureStudentLoaded(host, true);
        host.showToast(`Penilaian internal rekan sekelompok ${nextVal ? 'Diaktifkan' : 'Dinonaktifkan'}.`, 'success');
        host.render();
      });
    });
    document.querySelectorAll('[data-pa-toggle-int-self]').forEach((b) => {
      b.addEventListener('click', async () => {
        const postId = b.getAttribute('data-pa-toggle-int-self');
        const nextVal = b.getAttribute('data-next-val') === '1';
        const res = await window.LmsApi.callApi('peer_toggleAssess', { postId, allowInternalSelfAssess: nextVal });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengubah status penilaian diri.', 'error');
        await ensureStudentLoaded(host, true);
        host.showToast(`Penilaian diri sendiri ${nextVal ? 'Diaktifkan' : 'Dinonaktifkan'}.`, 'success');
        host.render();
      });
    });
    document.querySelectorAll('[data-pa-group-report]').forEach((b) => {
      b.addEventListener('click', () => openGroupFinalReportModal(host, b.getAttribute('data-pa-group-report'), false));
    });
    document.querySelectorAll('[data-pa-do-task]').forEach((b) => {
      b.addEventListener('click', () => openDoTaskModal(host, b.getAttribute('data-pa-do-task')));
    });
    document.querySelectorAll('[data-pa-view-task-subs]').forEach((b) => {
      b.addEventListener('click', () => openTaskSubsModal(host, b.getAttribute('data-pa-view-task-subs')));
    });

    const fIv = document.getElementById('formPaInterview');
    if (fIv) {
      fIv.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(fIv);
        const picked = Array.from(fIv.querySelectorAll('input[name="prefTopic"]:checked')).map((x) => x.value);
        const customTp = norm(fd.get('customPrefTopic'));
        const preferredTopics = picked.length ? picked : (customTp ? customTp.split(/[,;]+/).map((x) => x.trim()).filter(Boolean) : []);
        const res = await window.LmsApi.callApi('peer_submitInterview', {
          interview: {
            learningStyle: fd.get('learningStyle'),
            preferredRole: fd.get('preferredRole'),
            speakingComfort: Number(fd.get('speakingComfort') || 3),
            preferredTopics,
            collabNote: fd.get('collabNote')
          }
        });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menyimpan wawancara.', 'error');
        await ensureStudentLoaded(host, true);
        host.showToast('Form wawancara tersimpan! Menunggu guru menyetujui & membentuk kelompok seimbang.', 'success');
        host.render();
      });
    }
  }

  function bindTeacherEvents(host) {
    if (!paState.tLoaded) { ensureTeacherLoaded(host, false).then(() => host.render()); return; }
    document.querySelectorAll('[data-pa-t-sub]').forEach((b) => {
      b.addEventListener('click', () => { paState.tSubTab = b.getAttribute('data-pa-t-sub'); host.render(); });
    });
    document.getElementById('paTeacherFilterKelas')?.addEventListener('change', (e) => {
      paState.tFilterKelas = e.target.value;
      host.render();
    });
    document.getElementById('paGenKelas')?.addEventListener('change', (e) => {
      paState.tFilterKelas = e.target.value;
      host.render();
    });
    document.getElementById('btnPaExportExcel')?.addEventListener('click', () => exportTeacherPeerExcel(host));
    if (paState.tSubTab === 'planner') bindPlannerEvents(host, true);

    document.querySelectorAll('[data-pa-view-detail]').forEach((b) => {
      b.addEventListener('click', () => openPostDetailModal(host, b.getAttribute('data-pa-view-detail'), true));
    });
    document.querySelectorAll('[data-pa-edit-post]').forEach((b) => {
      b.addEventListener('click', () => {
        const post = paState.tPosts.find((p) => p.id === b.getAttribute('data-pa-edit-post'));
        if (post) openPostCreatorModal(host, post.postKind || 'karya', null, { post, isTeacher: true });
      });
    });
    document.querySelectorAll('[data-pa-view-task-subs]').forEach((b) => {
      b.addEventListener('click', () => openTaskSubsModal(host, b.getAttribute('data-pa-view-task-subs'), true));
    });
    document.querySelectorAll('[data-pa-toggle-assess]').forEach((b) => {
      b.addEventListener('click', async () => {
        const postId = b.getAttribute('data-pa-toggle-assess');
        const enabled = b.getAttribute('data-next-enabled') === '1';
        const res = await window.LmsApi.callApi('t_peerTogglePost', { postId, enabled });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal mengubah status.', 'error');
        await ensureTeacherLoaded(host, true);
        host.showToast(`Status penilaian karya diperbarui!`, 'success');
        host.render();
      });
    });
    document.querySelectorAll('[data-pa-group-report]').forEach((b) => {
      b.addEventListener('click', () => openGroupFinalReportModal(host, b.getAttribute('data-pa-group-report'), true));
    });
    document.querySelectorAll('[data-pa-del-post]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!confirm('Hapus kiriman karya ini beserta seluruh ulasan dan tugas audiens terkait?')) return;
        const res = await window.LmsApi.callApi('t_peerDeletePost', { postId: b.getAttribute('data-pa-del-post') });
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal menghapus.', 'error');
        await ensureTeacherLoaded(host, true);
        host.showToast('Kiriman karya telah dihapus.', 'success');
        host.render();
      });
    });

    const fGen = document.getElementById('formPaTeacherGenGroups');
    if (fGen) {
      const wireGenTopicDel = () => {
        const box = document.getElementById('paGenTopicsList');
        box?.querySelectorAll('[data-del-gen-topic]').forEach((b) => {
          if (b.dataset.wired) return;
          b.dataset.wired = '1';
          b.addEventListener('click', () => {
            if (box.children.length > 1) b.closest('[data-gen-topic-row]')?.remove();
          });
        });
      };
      wireGenTopicDel();
      document.getElementById('btnPaAddGenTopic')?.addEventListener('click', () => {
        const box = document.getElementById('paGenTopicsList');
        if (!box) return;
        const n = box.children.length + 1;
        const div = document.createElement('div');
        div.className = 'flex items-center gap-1.5';
        div.setAttribute('data-gen-topic-row', '');
        div.innerHTML = `<span class="w-6 h-6 rounded bg-indigo-100 text-indigo-900 font-extrabold text-[10px] flex items-center justify-center shrink-0">K${n}</span><input type="text" name="genTopicItem" placeholder="Materi Kelompok ${n}..." class="flex-1 px-2.5 py-1.5 rounded-lg border bg-white" /><button type="button" data-del-gen-topic class="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">✕</button>`;
        box.appendChild(div);
        wireGenTopicDel();
      });
      fGen.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(fGen);
        const topics = Array.from(fGen.querySelectorAll('input[name="genTopicItem"]')).map((x) => norm(x.value)).filter(Boolean);
        host.setLoader(true, 'Men-generate Kelompok Seimbang...', 'Memetakan kepribadian, peran & minat materi siswa.');
        const res = await window.LmsApi.callApi('t_peerGenerateGroups', {
          kelas: fd.get('kelas'),
          groupCount: Number(fd.get('groupCount') || 5),
          topics
        });
        host.setLoader(false);
        if (!res || !res.ok) return host.showToast((res && res.error) || 'Gagal membentuk kelompok.', 'error');
        await ensureTeacherLoaded(host, true);
        host.showToast(`${(res.groups || []).length} kelompok seimbang berhasil di-approve & dibentuk!`, 'success');
        host.render();
      });
    }
  }

  /* ===================== LAPORAN AKHIR KELOMPOK KOMPREHENSIF & ARSIP ===================== */
  function buildGroupFinalReportData(groupId, host, isTeacher) {
    const groupsList = isTeacher ? paState.tGroups : paState.groups;
    const postsList = isTeacher ? paState.tPosts : paState.posts;
    const reviewsList = isTeacher ? paState.tReviews : paState.reviews;
    const tasksList = isTeacher ? paState.tTasks : paState.tasks;
    const subsList = isTeacher ? paState.tTaskSubs : paState.taskSubmissions;
    const grp = (groupsList || []).find((g) => g.id === groupId);
    if (!grp) return null;

    const grpPosts = (postsList || []).filter((p) => p.groupId === grp.id);
    const postIds = new Set(grpPosts.map((p) => p.id));
    const grpReviews = (reviewsList || []).filter((r) => postIds.has(r.postId));
    const grpTasks = (tasksList || []).filter((t) => t.groupId === grp.id || postIds.has(t.postId));
    const taskIds = new Set(grpTasks.map((t) => t.id));
    const grpTaskSubs = (subsList || []).filter((s) => taskIds.has(s.taskId));
    const memberIds = new Set((grp.members || []).map((m) => m.siswaId));

    const memberRows = (grp.members || []).map((m) => {
      const mRevs = grpReviews.filter((r) => r.targetMemberId === m.siswaId);
      const extRevs = mRevs.filter((r) => r.reviewerId !== m.siswaId && !memberIds.has(r.reviewerId));
      const intRevs = mRevs.filter((r) => r.reviewerId !== m.siswaId && memberIds.has(r.reviewerId));
      const selfRevs = mRevs.filter((r) => r.reviewerId === m.siswaId);
      const avgOf = (arr) => arr.length ? clamp(Math.round(arr.reduce((a, r) => a + Number(r.finalScore || 0), 0) / arr.length), 0, 98) : null;
      const extAvg = avgOf(extRevs);
      const intAvg = avgOf(intRevs);
      const selfAvg = avgOf(selfRevs);
      const overallVals = mRevs.map((r) => (r.criteriaScores && r.criteriaScores._groupOverallScore !== undefined ? Number(r.criteriaScores._groupOverallScore) : null)).filter((v) => v !== null && !isNaN(v));
      const teamOverall = overallVals.length ? clamp(Math.round(overallVals.reduce((a, b) => a + b, 0) / overallVals.length), 0, 98) : null;

      let ovScore = null;
      grpPosts.forEach((p) => {
        const ov = p.teacherOverrides && p.teacherOverrides[m.siswaId];
        if (ov && ov.score !== undefined && ov.score !== '') ovScore = clamp(Number(ov.score), 0, 98);
      });
      const allAvg = avgOf(mRevs);
      const finalScore = ovScore !== null ? ovScore : allAvg;
      const pred = finalScore === null ? 'Belum Dinilai' : (finalScore >= 90 ? 'Sangat Baik' : (finalScore >= 80 ? 'Baik' : (finalScore >= 75 ? 'Cukup (Tuntas)' : 'Perlu Bimbingan')));
      return {
        siswaId: m.siswaId,
        nama: m.nama,
        role: m.role || 'Anggota',
        teamOverall,
        extAvg,
        intAvg,
        selfAvg,
        ovScore,
        finalScore,
        pred,
        reviewCount: mRevs.length
      };
    });

    return { grp, grpPosts, grpReviews, grpTasks, grpTaskSubs, memberRows };
  }

  function openPrintGroupFinalReportWindow(rep, isTeacher) {
    if (!rep) return;
    const win = window.open('', '_blank', 'width=960,height=800');
    if (!win) return;
    const { grp, grpPosts, grpReviews, grpTasks, grpTaskSubs, memberRows } = rep;
    win.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Laporan Akhir Kelompok — ${esc(grp.name)}</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 11px; color: #0f172a; margin: 20px 26px; line-height: 1.45; }
  .kop { text-align: center; border-bottom: 3px double #065f46; padding-bottom: 8px; margin-bottom: 12px; }
  .kop h2 { margin: 0; font-size: 14px; color: #065f46; }
  .kop p { margin: 2px 0 0; font-size: 10px; color: #475569; }
  h3 { font-size: 12px; color: #065f46; border-left: 4px solid #065f46; padding-left: 8px; margin: 14px 0 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: bold; }
  .ttd { display: flex; justify-content: space-between; margin-top: 28px; text-align: center; }
  .ttd > div { width: 30%; }
  @media print { .no-print { display: none; } }
</style></head><body>
  <div class="no-print" style="margin-bottom:10px;text-align:right;"><button onclick="window.print()" style="padding:7px 14px;background:#065f46;color:#fff;border:none;border-radius:6px;font-weight:bold;cursor:pointer;">🖨️ Cetak / Simpan PDF Arsip</button></div>
  <div class="kop">
    <h2>MADRASAH ALIYAH NEGERI 1 MUSI BANYUASIN</h2>
    <p>Jl. Kol. Wahid Udin No. 570, Sekayu • Arsip Resmi Laporan Akhir Kelompok Penilaian Sebaya (KMA 1503/2025)</p>
  </div>
  <h3>A. Identitas Kelompok</h3>
  <table>
    <tr><th style="width:24%">Nama Kelompok</th><td><strong>${esc(grp.name)}</strong> (${esc(grp.kelas)})</td><th style="width:20%">Ketua Kelompok</th><td>${esc(grp.leaderName || '-')}</td></tr>
    <tr><th>Topik / Materi</th><td>${esc(grp.topic || '-')}</td><th>Mode Pembentukan</th><td>${grp.creationMode === 'interview_auto' ? 'Wawancara Kepribadian' : 'Kelompok Mandiri'}</td></tr>
  </table>
  <h3>B. Rekapitulasi Nilai Akhir Anggota (Plafon Maks. 98)</h3>
  <table>
    <thead><tr><th>No</th><th>Nama Siswa</th><th>Peran</th><th>Tim</th><th>Audiens Luar</th><th>Internal Tim</th><th>Nilai Diri</th><th>Mediasi Guru</th><th>Nilai Akhir</th><th>Predikat</th></tr></thead>
    <tbody>${memberRows.map((m, i) => `<tr><td>${i + 1}</td><td><strong>${esc(m.nama)}</strong></td><td>${esc(m.role)}</td><td>${m.teamOverall ?? '—'}</td><td>${m.extAvg ?? '—'}</td><td>${m.intAvg ?? '—'}</td><td>${m.selfAvg ?? '—'}</td><td>${m.ovScore ?? '—'}</td><td><strong>${m.finalScore ?? '—'}</strong></td><td>${esc(m.pred)}</td></tr>`).join('')}</tbody>
  </table>
  <h3>C. Karya &amp; Presentasi yang Dipublikasikan (${grpPosts.length})</h3>
  <table>
    <thead><tr><th>Judul &amp; Jenis</th><th>Metode &amp; Dalil</th><th>Deskripsi</th></tr></thead>
    <tbody>${grpPosts.length ? grpPosts.map((p) => `<tr><td><strong>${esc(p.title)}</strong><br/>(${p.postKind})</td><td>${esc((p.plan && p.plan.method) || '-')}<br/><em>${esc((p.plan && p.plan.dalil) || '')}</em></td><td>${esc(p.description || '-')}</td></tr>`).join('') : '<tr><td colspan="3">Belum ada karya dipublikasikan.</td></tr>'}</tbody>
  </table>
  <h3>D. Ringkasan Komentar Penilai Sebaya (${grpReviews.length} Ulasan)</h3>
  <table>
    <thead><tr><th>Penilai</th><th>Anggota Dinilai</th><th>Skor</th><th>Komentar</th></tr></thead>
    <tbody>${grpReviews.length ? grpReviews.slice(0, 40).map((r) => `<tr><td>${esc(r.reviewerName)}</td><td>${esc(r.targetMemberName)}</td><td>${r.finalScore}</td><td>${esc(r.commentText)}</td></tr>`).join('') : '<tr><td colspan="4">Belum ada ulasan.</td></tr>'}</tbody>
  </table>
  <h3>E. Tugas Audiens Terkait (${grpTasks.length} Tugas • ${grpTaskSubs.length} Jawaban)</h3>
  <table>
    <thead><tr><th>Judul Tugas</th><th>Instruksi</th><th>Jumlah Jawaban</th></tr></thead>
    <tbody>${grpTasks.length ? grpTasks.map((t) => `<tr><td><strong>${esc(t.title)}</strong></td><td>${esc(t.instructions)}</td><td>${grpTaskSubs.filter((s) => s.taskId === t.id).length} siswa</td></tr>`).join('') : '<tr><td colspan="3">Tidak ada tugas audiens.</td></tr>'}</tbody>
  </table>
  <div class="ttd">
    <div>Mengetahui,<br/>Kepala Madrasah<br/><br/><br/><strong>Muhammad Yamin, S.Pd., M.Pd.</strong><br/>NIP. 197805052005011008</div>
    <div>Guru Mata Pelajaran<div style="min-height:48px;">${isTeacher && window.LmsTeacherSignature ? window.LmsTeacherSignature.renderHtmlImg('Pengelola Utama LMS PAI', 44, 'center') : ''}</div><strong>Pengelola Utama LMS PAI</strong></div>
    <div>Sekayu, ${new Date().toLocaleDateString('id-ID')}<br/>Ketua Kelompok<br/><br/><br/><strong>${esc(grp.leaderName || '-')}</strong></div>
  </div>
</body></html>`);
    win.document.close();
  }

  function exportGroupFinalReportExcel(rep) {
    if (!rep || !window.XLSX) return false;
    const { grp, grpPosts, grpReviews, grpTasks, grpTaskSubs, memberRows } = rep;
    const wb = window.XLSX.utils.book_new();
    const s1 = [
      ['LAPORAN AKHIR KELOMPOK — LMS MAN 1 MUSI BANYUASIN'],
      ['Nama Kelompok', grp.name, 'Kelas', grp.kelas],
      ['Ketua Kelompok', grp.leaderName, 'Topik', grp.topic || '-'],
      ['Tanggal Arsip', new Date().toLocaleString('id-ID'), 'Jumlah Karya', grpPosts.length]
    ];
    const s2 = [['No', 'ID Siswa', 'Nama Siswa', 'Peran', 'Overall Tim', 'Audiens Luar', 'Internal Tim', 'Nilai Diri', 'Mediasi Guru', 'Nilai Akhir', 'Predikat']];
    memberRows.forEach((m, i) => s2.push([i + 1, m.siswaId, m.nama, m.role, m.teamOverall ?? '-', m.extAvg ?? '-', m.intAvg ?? '-', m.selfAvg ?? '-', m.ovScore ?? '-', m.finalScore ?? '-', m.pred]));
    const s3 = [['Penilai', 'Kelas Penilai', 'Anggota Dinilai', 'Skor Akhir', 'Komentar', 'Refleksi Integritas']];
    grpReviews.forEach((r) => s3.push([r.reviewerName, r.reviewerKelas, r.targetMemberName, r.finalScore, r.commentText, (r.reflection && r.reflection.integritas) || '-']));
    const s4 = [['Judul Tugas', 'Nama Audiens', 'Kelas', 'Jawaban', 'Skor', 'Komentar']];
    grpTaskSubs.forEach((sub) => {
      const tk = grpTasks.find((t) => t.id === sub.taskId);
      s4.push([tk ? tk.title : sub.taskId, sub.studentName, sub.kelas, sub.answerText, sub.score !== null ? sub.score : 'Belum Dinilai', sub.comment || '-']);
    });
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(s1), 'Ringkasan_Kelompok');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(s2), 'Rekap_Nilai_Anggota');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(s3), 'Ulasan_Komentar');
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(s4), 'Tugas_Audiens');
    window.XLSX.writeFile(wb, `Laporan_Akhir_${String(grp.name || 'Kelompok').replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
    return true;
  }

  function openGroupFinalReportModal(host, groupId, isTeacher) {
    const rep = buildGroupFinalReportData(groupId, host, isTeacher);
    if (!rep) return host.showToast('Data kelompok tidak ditemukan.', 'warning');
    const { grp, grpPosts, grpReviews, grpTasks, grpTaskSubs, memberRows } = rep;
    host.openModal(`
      <div class="p-6 space-y-4 text-xs max-h-[92vh] overflow-y-auto">
        <div class="flex items-start justify-between border-b pb-3">
          <div>
            <span class="font-extrabold text-teal-700 uppercase">📄 Arsip &amp; Laporan Akhir Kelompok Komprehensif ${info('pa_group_report')}</span>
            <h3 class="text-lg font-extrabold text-slate-900">${esc(grp.name)} • Kelas ${esc(grp.kelas)}</h3>
            <p class="text-[11px] text-slate-500">Ketua: <strong>${esc(grp.leaderName || '-')}</strong> • Topik: <strong>${esc(grp.topic || '-')}</strong> • ${grpPosts.length} Karya • ${grpReviews.length} Ulasan • ${grpTasks.length} Tugas Audiens</p>
          </div>
          <button type="button" id="btnClsPaGrpRep" class="font-bold text-slate-400 text-base">✕</button>
        </div>

        <div class="flex flex-wrap gap-2">
          ${isTeacher ? '<button type="button" class="px-3 rounded border bg-white" id="btnPaTtd">Gambar / Unggah TTD PNG</button>' : ''}
          <button type="button" id="btnPaPrintGrpRep"  class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold shadow-sm">
            🖨️ Cetak / Simpan PDF Arsip
          </button>
          <button type="button" id="btnPaExcelGrpRep" class="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold shadow-sm">
            📥 Unduh Arsip Excel (.xlsx)
          </button>
        </div>

        <div class="overflow-x-auto rounded-xl border border-slate-200">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 border-b text-[10.5px] text-slate-600 uppercase">
                <th class="p-2.5">Anggota &amp; Peran</th>
                <th class="p-2.5 text-center">Tim</th>
                <th class="p-2.5 text-center">Audiens Luar</th>
                <th class="p-2.5 text-center">Internal Tim</th>
                <th class="p-2.5 text-center">Nilai Diri</th>
                <th class="p-2.5 text-center">Akhir</th>
                <th class="p-2.5">Predikat</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${memberRows.map((m) => `
                <tr>
                  <td class="p-2.5"><div class="font-extrabold text-slate-900">${esc(m.nama)}</div><div class="text-[10px] text-slate-500">${esc(m.role)}</div></td>
                  <td class="p-2.5 text-center font-bold">${m.teamOverall ?? '—'}</td>
                  <td class="p-2.5 text-center font-bold">${m.extAvg ?? '—'}</td>
                  <td class="p-2.5 text-center font-bold">${m.intAvg ?? '—'}</td>
                  <td class="p-2.5 text-center font-bold">${m.selfAvg ?? '—'}</td>
                  <td class="p-2.5 text-center font-extrabold text-emerald-800">${m.finalScore ?? '—'}</td>
                  <td class="p-2.5 font-bold">${esc(m.pred)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
          <div class="font-extrabold text-slate-800">💬 Ringkasan Komentar Penilai (${grpReviews.length} Ulasan)</div>
          ${grpReviews.length === 0 ? '<div class="text-slate-400 italic">Belum ada ulasan.</div>' : grpReviews.slice(0, 8).map((r) => `<div class="p-2 rounded-lg bg-white border border-slate-200"><strong>${esc(r.reviewerName)} → ${esc(r.targetMemberName)} (${r.finalScore}):</strong> "${esc(r.commentText)}"</div>`).join('')}
        </div>

        <div class="p-3.5 rounded-xl bg-sky-50/60 border border-sky-200 space-y-1.5">
          <div class="font-extrabold text-sky-950">📝 Tugas Audiens Terkait (${grpTasks.length} Tugas • ${grpTaskSubs.length} Jawaban)</div>
          ${grpTasks.length === 0 ? '<div class="text-slate-500 italic">Tidak ada tugas audiens.</div>' : grpTasks.map((t) => `<div class="p-2 rounded-lg bg-white border border-sky-200"><strong>${esc(t.title)}</strong> — ${grpTaskSubs.filter((s) => s.taskId === t.id).length} jawaban masuk</div>`).join('')}
        </div>
      </div>
    `);
    document.getElementById('btnClsPaGrpRep')?.addEventListener('click', host.closeModal);
    if (isTeacher) document.getElementById('btnPaTtd')?.addEventListener('click', () => {
      window.LmsTeacherSignature.openConfigModal({
        ...host, render: () => openGroupFinalReportModal(host, groupId, true)
      }, 'Pengelola Utama LMS PAI');
    });
    document.getElementById('btnPaPrintGrpRep')?.addEventListener('click', () => openPrintGroupFinalReportWindow(rep, isTeacher));
    document.getElementById('btnPaExcelGrpRep')?.addEventListener('click', () => {
      if (exportGroupFinalReportExcel(rep)) host.showToast('Arsip Excel Laporan Akhir Kelompok berhasil diunduh!', 'success');
    });
  }

  function getStudentActionSummary(user) {
    const u = user || {};
    const myGroupIds = paState.myGroupIds || [];
    const myGroups = (paState.groups || []).filter((g) => myGroupIds.includes(g.id));
    const todoTasks = [];
    const submittedTasks = [];
    const toGradeTasks = [];

    (paState.tasks || []).forEach((t) => {
      const isCreator = t.creatorId === u.id || myGroupIds.includes(t.groupId);
      const subs = (paState.taskSubmissions || []).filter((s) => s.taskId === t.id);
      if (isCreator) {
        const ungraded = subs.filter((s) => s.score === null).length;
        if (ungraded > 0) toGradeTasks.push({ task: t, totalSubs: subs.length, ungradedCount: ungraded });
      } else {
        const mySub = subs.find((s) => s.siswaId === u.id);
        if (mySub) submittedTasks.push({ task: t, submission: mySub });
        else todoTasks.push(t);
      }
    });

    const reviewedPostIds = new Set((paState.reviews || []).filter((r) => r.reviewerId === u.id).map((r) => r.postId));
    const toAssessPosts = (paState.posts || []).filter((p) => canStudentAssessPost(p, u, myGroupIds) && !reviewedPostIds.has(p.id));

    return {
      loaded: paState.stuLoaded,
      todoTasks,
      submittedTasks,
      toGradeTasks,
      toAssessPosts,
      reviewsGivenCount: reviewedPostIds.size,
      myGroups
    };
  }

  window.PeerAssessment = {
    SYSTEM_RUBRIC,
    SYSTEM_AUDIENCE_RUBRIC,
    ROLE_RUBRIC_TEMPLATES,
    LKPD_FORMATS,
    RUBRIC_FOCUSES,
    buildAudienceRubric,
    generateModulePlanDraft,
    computeSuggestedScoreFromRubricAndComment,
    detectFairnessFlags,
    ensureStudentData: (host) => ensureStudentLoaded(host, false),
    getStudentActionSummary,
    openDoTask: openDoTaskModal,
    openTaskSubs: openTaskSubsModal,
    openAssess: openAssessModal,
    openGroupReport: openGroupFinalReportModal,
    renderStudentTab,
    bindStudentEvents,
    renderTeacherTab,
    bindTeacherEvents
  };
})();
