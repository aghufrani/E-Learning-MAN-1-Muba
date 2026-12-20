/**
 * GLOBAL INFO BUBBLE POPUP (i) — LMS MAN 1 MUSI BANYUASIN
 * Menyediakan tombol (i) di akhir label fitur/aspek yang memunculkan bubble popup
 * berisi penjelasan ringkas + contoh konkret yang mudah dipahami siswa & guru.
 */
(function () {
  const CATALOG = {
    // ===== NAVIGASI SIDEBAR SISWA =====
    nav_dashboard: {
      title: 'Dashboard Siswa',
      desc: 'Halaman beranda yang merangkum biodata singkat, jumlah modul yang sudah lulus, dan rekomendasi belajar berikutnya.',
      example: 'Kamu bisa langsung melihat progres 60% dan klik tombol "Lanjut Belajar" ke modul yang belum selesai.'
    },
    nav_profil: {
      title: 'Profil & Biodata Akun',
      desc: 'Menampilkan data dirimu yang terdaftar di Satu Data MAN 1 Musi Banyuasin serta form pengajuan perbaikan data.',
      example: 'Jika email atau nomor WhatsApp berubah, ajukan pembaruan di sini agar disetujui guru mapel.'
    },
    nav_modul: {
      title: 'Modul Belajar Interaktif',
      desc: 'Jalur belajar mandiri bertahap sesuai ATP & Buku Erlangga: mulai dari Pre-Test, Materi, Refleksi, Mandiri, Proyek, hingga Tes Akhir.',
      example: 'Kerjakan Modul 1 sampai Nilai Asli ≥ 75 (KKM) supaya Modul 2 otomatis terbuka.'
    },
    nav_peer: {
      title: 'Penilaian Sebaya & Presentasi',
      desc: 'Jalur pembelajaran aktif alternatif selain Modul & Ulangan: kamu bisa mengunggah karya, presentasi, membuat LKPD/rubrik, dan menilai teman secara objektif.',
      example: 'Kelompokmu mempresentasikan materi Tasamuh, lalu teman sekelas menilai kontribusi tiap anggota secara jujur.'
    },
    nav_latihan: {
      title: 'Latihan Mandiri Kapanpun',
      desc: 'Bank soal latihan bebas yang bisa kamu kerjakan berulang kali kapan saja lengkap dengan kunci & pembahasan, tanpa mengurangi nilai rapor.',
      example: 'Pilih 10 soal acak Bab Zakat untuk latihan sebelum Ulangan Harian besok.'
    },
    nav_ulangan: {
      title: 'Hasil Ulangan & Remedial Online',
      desc: 'Melihat nilai ulangan harian, mengecek nomor soal yang masih keliru untuk dipelajari, serta mengajukan tugas remedial/pengayaan secara online.',
      example: 'Nilai ulanganmu 70? Pilih tugas "Buat Poster + Penjelasan" dan kirim di sini untuk memperbaiki nilai.'
    },
    nav_rapor: {
      title: 'Perkiraan Nilai Rapor',
      desc: 'Menghitung estimasi nilai akhir rapormu secara transparan dari jalur terbaik (Modul, Ulangan, atau Penilaian Sebaya) dikombinasikan dengan nilai UAS.',
      example: 'Jika nilai Penilaian Sebaya (90) lebih tinggi dari Modul (82), sistem memakai 90 sebagai Nilai Harianmu.'
    },

    // ===== DASHBOARD & PROFIL SISWA =====
    dash_progres: {
      title: 'Progres Kelulusan Modul',
      desc: 'Persentase modul yang sudah tuntas dengan Nilai Asli memenuhi KKM (≥ 75) dan tanpa status Pending Review.',
      example: 'Lulus 3 dari 5 modul berarti progres kelulusanmu 60%.'
    },
    dash_rata_modul: {
      title: 'Rata-rata Nilai Modul',
      desc: 'Nilai rata-rata dari seluruh modul yang sudah kamu selesaikan pada semester aktif (maksimal 98).',
      example: 'Modul 1 dapat 88 dan Modul 2 dapat 92, maka rata-rata modulmu adalah 90.'
    },
    profil_tiket: {
      title: 'Pengajuan Perubahan Data Akun',
      desc: 'Form resmi untuk meminta perbaikan nama, kelas, email, atau nomor WA tanpa membuat akun ganda.',
      example: 'Salah ketik email saat awal daftar? Kirim tiket perubahan, guru akan memverifikasi dan memperbaruinya.'
    },

    // ===== 6 TAHAPAN MODUL =====
    mod_pretest: {
      title: 'Tahap 1: Pre-Test Diagnostik',
      desc: 'Tes singkat awal (maksimal 3× coba) untuk mengukur pemahaman awalmu sebelum membaca materi. Tidak memengaruhi nilai akhir.',
      example: 'Kerjakan dengan jujur sesuai pengetahuan awalmu agar tahu bagian materi mana yang perlu diperdalam.'
    },
    stu_active_hours: {
      title: 'Total Jam Aktif & Kewajaran Belajar',
      desc: 'Menghitung waktu belajar nyata saat tab LMS terbuka aktif dan ada interaksi manusia wajar. Sistem otomatis menjeda hitungan jika mendeteksi auto-klik/bot atau tab ditinggal diam.',
      example: 'Jika nilai tinggi (≥80) tetapi durasi aktif sangat minim (<10 mnt/modul), status akan ditandai agar Anda belajar lebih teliti.'
    },
    stu_notifications: {
      title: 'Pemberitahuan & Status Penilaian Terbaru',
      desc: 'Menampilkan seluruh info penting yang perlu Anda tindak lanjuti: tugas remedial/pengayaan yang perlu direvisi, hasil yang sudah disetujui guru, serta nilai modul/ulangan yang masih di bawah KKM.',
      example: 'Klik tombol "Perbaiki Sekarang" pada kartu merah untuk langsung membuka ulangan/remedial terkait beserta catatan guru.'
    },
    t_below_kkm: {
      title: 'Daftar Nilai Di Bawah KKM',
      desc: 'Memantau seluruh siswa yang memiliki nilai Modul LMS (memakai Nilai Asli bila ada flag integritas), Ulangan Harian OMR, atau UAS di bawah KKM (75).',
      example: 'Gunakan filter kelas dan sumber nilai, lalu ekspor ke Excel untuk tindak lanjut remedial.'
    },
    t_rem_status_filter: {
      title: 'Filter Status Pengajuan Remedial',
      desc: 'Menyaring pengajuan remedial/pengayaan menjadi Perlu Penilaian (belum ditinjau guru), Perlu Revisi (dikembalikan ke siswa), atau Sudah Ditinjau/Disetujui.',
      example: 'Pilih "Perlu Penilaian" lalu gunakan Approve Nilai AI untuk menyetujui massal dengan cepat.'
    },
    t_approval_kelas_filter: {
      title: 'Filter Kelas Approval & Tiket',
      desc: 'Menyaring antrean persetujuan akun siswa baru dan tiket perubahan email berdasarkan rombel kelas tertentu.',
      example: 'Tombol "Approve Semua" hanya menyetujui siswa pada kelas yang sedang dipilih.'
    },
    t_dashboard: {
      title: 'Dashboard Pemantauan Guru',
      desc: 'Pusat pantauan nilai kosong, tugas yang belum dinilai, pengajuan remedial/pengayaan, siswa belum mengerjakan sama sekali, serta inspeksi karya.',
      example: 'Klik kartu "Belum Mengerjakan" untuk langsung melihat siswa dengan progres 0%.'
    },
    t_quick_feedback: {
      title: 'Feedback Cepat Revisi Siswa',
      desc: 'Pilih chip alasan cepat (Lampiran Kosong, Bukti Kurang Kuat, Perlu Diperbaiki, atau Nilai Belum Mencukupi) lalu kembalikan tugas ke siswa.',
      example: 'Siswa langsung melihat catatan Anda dan dapat memperbaiki serta mengirim ulang tugasnya.'
    },
    t_empty_scores: {
      title: 'Matriks Nilai Kosong',
      desc: 'Menampilkan kelengkapan nilai Modul, Ulangan OMR, Penilaian Sebaya, dan UAS per siswa beserta input cepat nilai UAS.',
      example: 'Ketik nilai UAS langsung di tabel atau ekspor matriks ke Excel.'
    },
    so_retake_online: {
      title: 'Kerjakan Ulang Mandiri Online',
      desc: 'Mengerjakan ulang soal ujian yang sama secara langsung di browser dengan penilaian otomatis.',
      example: 'Gunakan filter "Soroti Keliru" untuk fokus mempelajari soal yang sebelumnya salah.'
    },
    so_retake_omr: {
      title: 'Lembar OMR Bubble 5×5 Interaktif',
      desc: 'Mengerjakan ulang soal acak menggunakan simulasi lingkaran LJK (ABCDE × PQRST) seperti lembar ujian OMR.',
      example: 'Arsir lingkaran kolom T sesuai kode unik soal pada daftar di samping.'
    },
    t_activity_report: {
      title: 'Laporan Jam Aktif & Deteksi Anomali',
      desc: 'Memantau total jam aktif setiap siswa dan menandai siswa yang nilainya tinggi namun durasi aktifnya sangat sedikit atau terindikasi auto-klik.',
      example: 'Gunakan filter "Nilai Tinggi + Durasi Minim" untuk menindaklanjuti siswa yang menyelesaikan modul terlalu cepat.'
    },
    t_autoclick_detect: {
      title: 'Deteksi Auto-Klik & Bot',
      desc: 'Mendeteksi klik sintetis (!isTrusted), klik berulang di koordinat piksel yang sama tanpa gerak kursor, serta interval klik robotik.',
      example: 'Saat terdeteksi, hitungan jam aktif dibekukan 30 detik dan insiden tercatat di laporan guru.'
    },
    t_dummy_toggle: {
      title: 'Akses Kelas Dummy (X.DUMMY • 36 Siswa)',
      desc: 'Mengaktifkan atau menonaktifkan akses login kelas simulasi X.DUMMY (36 siswa) di halaman masuk LMS.',
      example: 'Biarkan Aktif selama masa uji coba siswa/guru, lalu ubah ke Nonaktif saat kelas simulasi tidak lagi diperlukan.'
    },
    dash_todo_panel: {
      title: 'Agenda Tugas & Penilaian Anda',
      desc: 'Merangkum seluruh modul yang sedang berjalan, tugas audiens yang perlu dikerjakan/dikumpulkan, serta karya teman dan jawaban audiens yang perlu Anda nilai.',
      example: 'Klik langsung tombol "Kerjakan" atau "Nilai" di kartu ini tanpa perlu mencari satu per satu.'
    },
    pa_gallery_tasks_tab: {
      title: 'Tab Kerjakan / Nilai Tugas di Galeri',
      desc: 'Menampilkan semua Tugas Audiens yang perlu Anda kerjakan serta jawaban audiens yang perlu Anda nilai memakai Rubrik Audiens.',
      example: 'Angka di tab menunjukkan jumlah tugas yang belum dikerjakan + jawaban audiens yang belum dinilai.'
    },
    pa_internal_assess: {
      title: 'Penilaian Internal Kelompok & Diri Sendiri',
      desc: 'Ketua kelompok dapat mengaktifkan/menonaktifkan penilaian antar anggota sekelompok. Jika aktif, rekan sekelompok bisa saling menilai tetapi tidak menilai diri sendiri — kecuali Ketua juga mengaktifkan "Nilai Diri".',
      example: 'Default: Nonaktif agar kelompok hanya dinilai audiens luar; aktifkan bila ingin ada evaluasi internal tim.'
    },
    pa_group_report: {
      title: 'Laporan Akhir Kelompok & Arsip',
      desc: 'Menyusun rekap komprehensif seluruh karya, nilai per peran (tim, audiens luar, internal, diri), komentar, dan tugas audiens dalam format PDF & Excel untuk arsip.',
      example: 'Klik "Cetak / Simpan PDF Arsip" untuk mencetak dokumen resmi lengkap dengan kolom tanda tangan.'
    },
    mod_materi: {
      title: 'Tahap 2: Materi Pembelajaran',
      desc: 'Ringkasan materi resmi Buku Erlangga & KMA 1503/2025. Kamu perlu membaca hingga bagian bawah selama durasi minimum sebelum lanjut.',
      example: 'Baca perlahan, pahami dalil & contoh nyatanya, lalu klik tombol "Saya Sudah Membaca Materi" di bawah.'
    },
    mod_refleksi: {
      title: 'Tahap 3: Tugas Refleksi',
      desc: 'Tulisan singkat (minimal 20 kata) berisi pengalaman pribadi & hikmah nyata yang kamu rasakan. Bisa dilewati, namun bobot nilainya menyesuaikan.',
      example: 'Ceritakan 1 pengalaman nyata saat kamu menahan amarah di kelas dan bagaimana kamu mempraktikkan adab Islam.'
    },
    mod_mandiri: {
      title: 'Tahap 4: Tugas Mandiri',
      desc: 'Ringkasan dengan kata-katamu sendiri (minimal 20 kata) mengenai hal-hal penting yang baru kamu pelajari di modul ini.',
      example: 'Jelaskan 3 poin penting tentang syarat kurban yang baru kamu pahami tanpa menyalin mentah dari internet/AI.'
    },
    mod_proyek: {
      title: 'Tahap 5: Proyek & Bukti Belajar Nyata',
      desc: 'Karya nyata yang dilengkapi bukti fisik (foto catatan tulisan tangan/poster atau rekaman suara 30–60 detik) agar keaslian belajarmu terjamin.',
      example: 'Foto catatan mind-map tulisan tanganmu atau rekam suara 40 detik menjelaskan inti materi, lalu unggah di sini.'
    },
    mod_tes_akhir: {
      title: 'Tahap 6: Tes Akhir Modul & Verifikasi Kilat',
      desc: 'Evaluasi akhir modul (kamu bisa memilih 10–30 soal) diikuti verifikasi pemahaman kilat. Syarat lulus modul adalah Nilai Asli ≥ 75.',
      example: 'Pilih 20 soal untuk tes akhir, kerjakan mandiri tanpa berpindah tab agar tidak terkena penalti kejujuran.'
    },
    mod_lewati: {
      title: 'Opsi Lewati Tahap (Opsional)',
      desc: 'Memungkinkanmu melompati Refleksi atau Tugas Mandiri jika sedang mengejar waktu, tetapi nilai pada bagian yang dilewati menjadi 0.',
      example: 'Jika Refleksi (bobot 15%) dilewati, nilai maksimal modulmu hanya berasal dari sisa bobot 85%.'
    },
    mod_nilai_asli: {
      title: 'Nilai Asli & Kejujuran Akademik',
      desc: 'Nilai akhir setelah memperhitungkan keaslian pengerjaan. Jika terdeteksi copy-paste atau otomatisasi AI, modul berstatus Pending Review menunggu verifikasi guru.',
      example: 'Menulis sendiri dengan bahasa sederhana jauh lebih aman dan langsung lulus daripada menyalin teks AI.'
    },

    // ===== LATIHAN MANDIRI =====
    lat_mapel: {
      title: 'Filter Mata Pelajaran Latihan',
      desc: 'Pilih mata pelajaran yang ingin kamu latih (Akidah Akhlak atau Fikih sesuai kelasmu).',
      example: 'Siswa kelas X bisa memilih khusus Fikih atau campuran Akidah Akhlak & Fikih.'
    },
    lat_modul: {
      title: 'Topik / Modul Latihan',
      desc: 'Pilih satu bab tertentu yang ingin kamu perdalam atau pilih campuran semua modul.',
      example: 'Pilih "Modul 3: Zakat & Infak" jika kamu ingin fokus berlatih soal hitungan zakat.'
    },
    lat_jumlah: {
      title: 'Jumlah Soal Latihan',
      desc: 'Tentukan banyaknya soal acak (5–30 soal) yang ingin dikerjakan dalam satu sesi latihan.',
      example: 'Pilih 5 soal untuk pemanasan singkat 3 menit, atau 20 soal untuk simulasi ulangan.'
    },

    // ===== PENILAIAN SEBAYA: SUB-TAB & GALERI =====
    pa_gallery: {
      title: 'Galeri Karya & Penilaian Sebaya',
      desc: 'Etalase semua karya & presentasi yang dipublikasikan siswa/kelompok. Di sini kamu bisa melihat karya teman dan memberi penilaian objektif.',
      example: 'Buka poster karya Kelompok 2 tentang Anti-Ghibah, baca penjelasannya, lalu klik "⭐ Nilai Sekarang".'
    },
    pa_planner: {
      title: 'Panduan LKPD, Tugas & Rubrik',
      desc: 'Alat bantu otomatis maupun manual untuk merancang LKPD, alur presentasi, tugas audiens, dan rubrik penilaian 4-level yang sesuai modul berjalan.',
      example: 'Pilih Modul 2 → klik "Generate Otomatis" → cetak PDF atau langsung pakai untuk publikasi presentasi!'
    },
    pa_studio: {
      title: 'Presentasi & Tugas Audiens',
      desc: 'Panduan 4 langkah persiapan presentasi agar penjelasan mudah dipahami teman, serta daftar tugas yang dibuat penyaji untuk dikerjakan audiens.',
      example: 'Setelah Kelompok 1 tampil, audiens mengerjakan tugas studi kasus singkat yang muncul di tab ini.'
    },
    pa_groups: {
      title: 'Kelompok & Wawancara Kepribadian',
      desc: 'Tempat membentuk kelompok secara manual atau mengisi Form Wawancara Kepribadian agar guru bisa meng-generate kelompok acak yang adil & seimbang.',
      example: 'Isi gaya belajarmu (mis. Visual) dan peran favorit (Kreator Media), lalu tunggu guru membagi tim seimbang.'
    },
    pa_upload_karya: {
      title: 'Unggah Karya / Tugas',
      desc: 'Publikasikan hasil karyamu (poster, infografis, video, esai, atau tautan Canva/Drive) agar bisa dilihat dan dinilai oleh teman yang kamu tentukan.',
      example: 'Unggah file PDF/JPG poster atau tempel tautan Canva karyamu, lalu pilih penilai teman sekelas.'
    },
    pa_prep_pres: {
      title: 'Siapkan Presentasi',
      desc: 'Menyusun rencana presentasi individu atau kelompok lengkap dengan metode kreatif, 3 poin inti, dalil, rundown waktu, dan rubrik penilaiannya.',
      example: 'Tentukan siapa moderator, siapa pemateri, dan 3 hal inti yang wajib diingat teman sekelas.'
    },
    pa_plan_mode: {
      title: 'Mode Dipandu LMS vs Mode Bebas',
      desc: 'Mode Dipandu membantumu mengisi langkah terstruktur (metode, dalil, 3 poin inti, rundown); Mode Bebas memberi keleluasaan penuh mengatur konsep sendiri.',
      example: 'Jika baru pertama kali presentasi, pilih Mode Dipandu agar penjelasanmu runtut dan tidak membingungkan.'
    },
    pa_method: {
      title: 'Metode Penyampaian (Joyful Learning)',
      desc: 'Cara kreatif menyajikan materi agar kelas hidup dan teman tidak mengantuk (bukan sekadar membaca teks slide).',
      example: 'Pilih "Role-Playing / Simulasi Peran" untuk mempraktikkan adab bertamu secara langsung di depan kelas.'
    },
    pa_dalil: {
      title: 'Dalil / Referensi Utama',
      desc: 'Ayat Al-Qur\'an, Hadis, atau rujukan Buku Erlangga yang menjadi dasar kebenaran materi yang kamu bahas.',
      example: 'Misalnya: QS. Al-Hujurat ayat 12 tentang larangan berprasangka buruk dan ghibah.'
    },
    pa_keypoints: {
      title: '3 Poin Inti yang Wajib Dipahami Audiens',
      desc: 'Tiga kalimat ringkas paling penting yang harus tetap diingat temanmu setelah presentasimu selesai.',
      example: '1) Pengertian tasamuh, 2) Batas toleransi dalam akidah vs sosial, 3) Contoh sikap toleran di madrasah.'
    },
    pa_rundown: {
      title: 'Rundown & Pembagian Peran Nyata',
      desc: 'Urutan waktu tampil sekaligus pembagian tugas jelas tiap anggota kelompok supaya semua berperan aktif.',
      example: '0–10m Pembukaan (Ani), 10–30m Studi Kasus (Budi & Citra), 30–45m Tanya Jawab & Kuis (Deni).'
    },
    pa_audience: {
      title: 'Pengaturan Audiens (Siapa yang Boleh Melihat)',
      desc: 'Menentukan siapa saja yang dapat melihat karya atau rencanamu: teman satu kelas, satu angkatan, seluruh madrasah, atau orang terpilih saja.',
      example: 'Pilih "Satu Kelas (XII.A)" untuk tugas presentasi kelas, atau "Seluruh Madrasah" untuk poster kampanye.'
    },
    pa_assessor: {
      title: 'Pengaturan Penilai Sebaya',
      desc: 'Menentukan siapa yang berhak memberi nilai: seluruh teman sekelas, kelompok lain di kelas yang sama, individu tertentu, satu angkatan, atau seluruh madrasah.',
      example: 'Pilih "Kelompok di Kelas yang Sama" jika tiap kelompok penilai bertugas menilai kelompok yang sedang maju.'
    },
    pa_toggle_assess: {
      title: 'Status Penilaian Aktif / Nonaktif',
      desc: 'Sakelar untuk membuka atau menutup penerimaan nilai dari teman kapan saja.',
      example: 'Nonaktifkan saat karyamu masih berupa draf, lalu aktifkan kembali saat sesi presentasi dimulai.'
    },
    pa_rubric_mode: {
      title: 'Rubrik Standar Sistem vs Rubrik Mandiri',
      desc: 'Kamu bisa memakai Rubrik Standar (4 aspek + Anti Free-Rider) atau membuat/mengedit kriteria rubrikmu sendiri sesuai sifat karya/tugas.',
      example: 'Untuk karya poster, kamu bisa menambahkan kriteria "Kejelasan Pesan Visual (30%)" di Rubrik Mandiri.'
    },
    pa_score_comment: {
      title: 'Kalibrasi Skor dari Rubrik & Komentar',
      desc: 'Sistem otomatis menghitung saran nilai berdasarkan level rubrik + kualitas komentarmu. Kamu tetap boleh menyesuaikannya secara manual (maks. 98).',
      example: 'Pilih Level 4 pada 3 aspek dan Level 3 pada 1 aspek + tulis komentar membangun → saran skor otomatis muncul 94.'
    },
    pa_antifreerider: {
      title: 'Penilaian Individual & Anti Free-Rider',
      desc: 'Setiap anggota kelompok dinilai masing-masing sesuai kontribusi nyatanya agar anggota yang aktif mendapat nilai tinggi dan yang pasif tidak menumpang nilai.',
      example: 'Ani yang aktif menyiapkan materi & menjawab pertanyaan dapat 94, sedangkan teman yang pasif total dinilai 72.'
    },
    pa_bias_flag: {
      title: 'Deteksi Bias & Objektivitas Penilaian',
      desc: 'Sistem memberi tanda pengingat jika komentar terlalu pendek/tidak sesuai angka nilai, atau jika semua anggota diberi nilai identik tanpa alasan.',
      example: 'Memberi nilai 98 tapi komentarnya cuma "bagus" akan ditandai agar kamu menuliskan alasan yang lebih jujur.'
    },
    pa_refleksi_kbc: {
      title: '3 Refleksi Integritas (Meneladani Al-Hasīb)',
      desc: 'Pertanyaan refleksi singkat setelah menilai teman untuk melatih kejujuran, ilmu yang dipetik, dan evaluasi diri sesuai Kurikulum Berbasis Cinta.',
      example: 'Tulis jujur: "Saya menilai sesuai kontribusi nyata saat diskusi, bukan karena teman dekat."'
    },

    // ===== PLANNER LKPD, RENCANA TUGAS & RUBRIK =====
    pl_mode_auto: {
      title: 'Mode Generate Otomatis dari Modul Berjalan',
      desc: 'Mengisi otomatis seluruh rancangan LKPD, 3 poin inti, rencana tugas audiens, dan rubrik 4-level langsung dari isi modul semester aktif.',
      example: 'Pilih Modul "Menghindari Fitnah & Hoaks" + bentuk "Studi Kasus" → 1 klik langsung jadi kerangka lengkap!'
    },
    pl_mode_manual: {
      title: 'Mode Buat Sendiri (Manual Kustom)',
      desc: 'Memberi kebebasan penuh bagimu untuk menulis sendiri seluruh perencanaan LKPD, tugas audiens, dan kriteria rubrik dari nol sesuai ide kreatifmu.',
      example: 'Klik "Kosongkan" lalu susun sendiri langkah kerja LKPD dan kriteria rubrik sesuai kesepakatan kelompokmu.'
    },
    pl_module: {
      title: 'Pilihan Modul Berjalan',
      desc: 'Daftar modul yang sedang aktif di semester sekarang. Sistem membaca tujuan pembelajaran (ATP), sub-materi, dan dalil dari modul yang kamu pilih.',
      example: 'Pilih modul bab yang mendapat giliran presentasi kelompokmu minggu ini.'
    },
    pl_format: {
      title: 'Bentuk LKPD & Metode Aktivitas',
      desc: 'Menentukan model lembar kerja dan kegiatan kelas: Studi Kasus, Poster Kampanye, Simulasi/Role-Play, Peta Konsep & Kuis, atau Video/Podcast.',
      example: 'Jika anggota tim banyak yang suka menggambar/desain, pilih "Poster / Infografis Kampanye Panca Cinta".'
    },
    pl_rubric_focus: {
      title: 'Fokus Rubrik Penilaian',
      desc: 'Menyesuaikan 4 kriteria rubrik dengan jenis kegiatan yang dinilai agar penilai tahu persis apa yang harus diamati.',
      example: 'Pilih "Produk Karya" jika yang dinilai adalah poster/video, atau "Presentasi Kelompok" jika tampil di depan kelas.'
    },
    pl_custom_ctx: {
      title: 'Konteks / Isu Khusus di Kelas (Opsional)',
      desc: 'Tambahkan isu nyata di sekitarmu agar pemantik, langkah LKPD, dan tugas audiens terasa dekat dengan kehidupan sehari-hari siswa.',
      example: 'Ketik: "Etika berkomentar di grup WhatsApp kelas" atau "Kedisiplinan antre di kantin madrasah".'
    },
    pl_duration: {
      title: 'Durasi Sesi (Menit)',
      desc: 'Total waktu yang tersedia untuk presentasi/LKPD di kelas; sistem otomatis membagi rundown Pembukaan, Inti, Diskusi, dan Penutup.',
      example: 'Isi 60 menit untuk 1,5 jam pelajaran, atau 90 menit untuk 2 jam pelajaran penuh.'
    },
    pl_objectives: {
      title: 'Tujuan Pembelajaran (ATP Modul)',
      desc: 'Target kemampuan yang ingin dicapai siswa setelah mempelajari modul ini. Otomatis diambil dari ATP modul berjalan dan bisa disesuaikan.',
      example: 'Menganalisis bahaya ghibah & hoaks di era digital serta membiasakan sikap tabayyun.'
    },
    pl_pemantik: {
      title: 'Pertanyaan Pemantik Kontekstual (Panca Cinta)',
      desc: 'Pertanyaan pembuka yang menarik rasa ingin tahu audiens di awal presentasi agar kelas langsung fokus dan berpikir kritis.',
      example: '"Pernahkah kamu meneruskan pesan viral di WA tanpa mengecek kebenarannya? Apa dampaknya?"'
    },
    pl_lkpd_steps: {
      title: 'Langkah Kerja LKPD (Lembar Kerja)',
      desc: 'Urutan tahapan kerja konkret (4 langkah) dari riset dalil, bedah kasus/pembuatan karya, pembagian peran tim, hingga penyajian di kelas.',
      example: 'Langkah 1: Catat dalil utama → Langkah 2: Bedah 1 kasus nyata → Langkah 3: Buat solusi → Langkah 4: Presentasi.'
    },
    pl_task_plan: {
      title: 'Rencana Tugas Relevan untuk Audiens',
      desc: 'Tugas singkat yang disiapkan penyaji agar teman audiens tidak hanya duduk mendengarkan, tapi ikut berpikir dan mempraktikkan materi.',
      example: 'Audiens diminta menuliskan 1 solusi nyata menghadapi hoaks di medsos dalam 3–5 kalimat.'
    },
    pl_rubric_editor: {
      title: 'Editor Rubrik Penilaian 4-Level (Maks. 98)',
      desc: 'Panduan penilaian terukur dari Level 4 (Sangat Baik: 93–98) hingga Level 1 (Perlu Bimbingan: 0–74) agar penilaian sebaya adil dan tidak asal menebak angka.',
      example: 'Total bobot seluruh kriteria idealnya 100% (mis. 40% + 30% + 30%).'
    },
    pl_dual_rubric: {
      title: 'Perbedaan Rubrik Presenter vs Rubrik Audiens',
      desc: 'Penilaian berjalan dua arah agar semua siswa aktif: Audiens menilai Penyaji memakai Rubrik Presenter, dan Kelompok Presenter menilai Audiens memakai Rubrik Audiens.',
      example: 'Kelompok 1 maju presentasi → audiens menilai Kelompok 1 (Overall + Peran Individu). Setelah itu Kelompok 1 menilai jawaban tugas & keaktifan audiens.'
    },
    pl_rubric_presenter: {
      title: 'Rubrik Presenter (Audiens → Menilai Presenter)',
      desc: 'Dipakai audiens untuk menilai performa kelompok presenter secara keseluruhan (Overall Kelompok 40%) dan kontribusi peran tiap anggota (Peran Individu 60%, Anti Free-Rider).',
      example: 'Meskipun presentasi tim sangat keren (Overall 94), anggota yang pasif total tetap dinilai objektif sesuai peran individunya.'
    },
    pl_rubric_audience: {
      title: 'Rubrik Audiens (Presenter → Menilai Audiens)',
      desc: 'Dipakai kelompok presenter untuk menilai keaktifan audiens bertanya/berdiskusi, ketepatan jawaban Tugas Audiens, refleksi Panca Cinta, dan adab menyimak.',
      example: 'Saat menilai jawaban Tugas Audiens di tab Presentasi, kelompok presenter cukup memilih Level 1–4 pada Rubrik Audiens.'
    },
    pa_overall_group: {
      title: 'Nilai Overall Kelompok (40% Bobot Nilai Presenter)',
      desc: 'Skor kualitas karya/presentasi tim secara keseluruhan: penguasaan materi & dalil kelompok, kreativitas media/LKPD, kekompakan, dan pengelolaan tanya jawab.',
      example: 'Kelompok 2 menyiapkan poster rapi, penjelasan dalil jelas, dan kompak menjawab pertanyaan → Nilai Overall Kelompok 93.'
    },
    pa_indiv_role: {
      title: 'Nilai Peran Individu Anggota (60% • Anti Free-Rider)',
      desc: 'Skor khusus kontribusi nyata masing-masing anggota sesuai perannya (Ketua, Pemateri, Kreator Media, Moderator). Jika pasif total (<75), skor tidak terdongkrak nilai kelompok.',
      example: 'Ani (Pemateri) aktif & jelas = 95, Budi (Media) sigap = 90, sedangkan teman yang diam saja tanpa berkontribusi = 70.'
    },
    pa_role_specific: {
      title: 'Rubrik Khusus Per Peran Anggota Kelompok',
      desc: 'Setiap anggota kelompok dinilai sesuai peran spesifiknya (Ketua, Presenter/Pemateri, Moderator, Editor Video/Media, Pembuat Tugas & LKPD, atau peran kustom buatan ketua kelompok). Kriteria penilaian Ahmad sebagai Pemateri otomatis berbeda dengan Budi sebagai Editor Video.',
      example: 'Ketua kelompok memilih template "Presenter / Pemateri" untuk Ahmad dan "Editor Video / Media" untuk Budi, lalu bisa mengedit atau menambah kriteria khusus via tombol + Kriteria.'
    },
    pa_grading_mode: {
      title: 'Mode Penilaian: Kolektif Kelompok vs Individu',
      desc: 'Mengatur cara teman/audiens memberi nilai di Galeri Karya: Mode Kolektif Kelompok (1 nilai mewakili 1 kelompok penilai, mencegah skor dobel) atau Mode Individu (setiap siswa memberi nilai pribadi secara terpisah).',
      example: 'Pilih "Kolektif Per Kelompok" saat sesi presentasi antar-kelompok, atau pilih "Individu" untuk pameran karya mandiri.'
    },
    pa_unified_task: {
      title: 'Upload Terpadu: Karya/Presentasi + Tugas Audiens Opsional',
      desc: 'Kelompok cukup 1 kali publikasi di "Upload Tugas & Karya" untuk memposting karya/presentasi sekaligus membagikan Tugas Audiens beserta Rubrik Audiens-nya. Jika tidak ada tugas untuk audiens, cukup hilangkan centang agar nonaktif.',
      example: 'Di Galeri Karya, siswa lain bisa langsung membaca karya, menilai & berkomentar, mengerjakan Tugas Audiens, serta kelompok penyaji langsung menilai jawabannya.'
    },
    pl_level4: {
      title: 'Level 4 — Sangat Baik (93–98)',
      desc: 'Indikator pencapaian terbaik: sangat jelas, tuntas, orisinal, disertai dalil/contoh nyata, dan berperan aktif menggerakkan tim.',
      example: 'Menjelaskan materi lancar tanpa membaca teks + aktif menjawab pertanyaan dengan santun.'
    },
    pl_level3: {
      title: 'Level 3 — Baik (85–92)',
      desc: 'Indikator pencapaian baik: memahami inti materi dan menjalankan peran kelompok dengan kolaboratif meski masih ada sedikit kekurangan.',
      example: 'Penjelasan cukup runtut dengan sesekali melihat catatan poin utama.'
    },
    pl_level2: {
      title: 'Level 2 — Cukup (75–84)',
      desc: 'Indikator pencapaian minimalis: hadir dan mengerjakan sebagian kecil tugas, namun masih kurang jelas atau terlalu terpaku membaca teks.',
      example: 'Hanya membacakan 1 paragraf pendek di slide tanpa memahami maksudnya.'
    },
    pl_level1: {
      title: 'Level 1 — Perlu Bimbingan (0–74)',
      desc: 'Indikator belum tuntas/pasif total: tidak ikut berkontribusi menyusun materi maupun saat sesi berlangsung.',
      example: 'Tidak mengerjakan bagian tugas yang disepakati dan diam saja sepanjang diskusi.'
    },
    pl_print_pdf: {
      title: 'Cetak / Simpan PDF LKPD & Rubrik',
      desc: 'Membuka dokumen rapi ber-Kop MAN 1 Musi Banyuasin yang siap dicetak ke kertas atau disimpan sebagai file PDF untuk pegangan kelompok/guru.',
      example: 'Klik tombol ini lalu pilih "Save as PDF" di jendela cetak browser untuk dibagikan ke grup kelompok.'
    },

    // ===== TUGAS AUDIENS & KELOMPOK CERDAS =====
    pa_task_target: {
      title: 'Target Penerima Tugas Audiens',
      desc: 'Pilih siapa yang wajib mengerjakan tugas ini: seluruh teman sekelas, beberapa siswa tertentu, atau kelompok tertentu saja.',
      example: 'Pilih "Seluruh Audiens Sekelas" untuk refleksi umum, atau "Siswa Tertentu" untuk tugas khusus.'
    },
    pa_group_manual: {
      title: 'Pembentukan Kelompok Manual',
      desc: 'Membuat kelompok belajar bersama teman pilihanmu sekaligus menetapkan peran nyata setiap anggota sejak awal.',
      example: 'Bentuk Kelompok 1 beranggotakan 5 orang dengan peran Ketua, Pemateri, Kreator Media, dan Moderator.'
    },
    pa_interview: {
      title: 'Form Wawancara Kepribadian (Kelompok Acak Cerdas)',
      desc: 'Kuesioner singkat tentang gaya belajar, peran favorit, dan topik yang kamu sukai agar guru dapat membentuk kelompok acak yang saling melengkapi.',
      example: 'Dalam 1 kelompok akan digabungkan siswa Visual, Auditori, Analitis, dan Kinestetik agar kompak!'
    },
    pa_learning_style: {
      title: 'Gaya Belajar Dominan',
      desc: 'Cara belajar yang paling membuatmu cepat paham dan nyaman berkarya.',
      example: 'Visual suka desain poster/slide; Auditori suka berbicara/diskusi; Kinestetik suka simulasi; Analitis suka riset dalil.'
    },
    pa_team_role: {
      title: 'Peran Favorit dalam Tim',
      desc: 'Tugas utama yang paling siap kamu pegang di kelompok agar pembagian kerja adil sejak awal.',
      example: 'Jika kamu teliti menyusun bahan, pilih "Peneliti Materi"; jika percaya diri tampil, pilih "Pembicara".'
    },
    pa_speaking: {
      title: 'Kenyamanan Berbicara di Depan Kelas (1–5)',
      desc: 'Skala rasa percaya dirimu berbicara di depan audiens (1 = masih pemalu, 5 = sangat percaya diri) agar tiap kelompok punya pembicara yang seimbang.',
      example: 'Siswa dengan skala 2 akan dipasangkan dengan siswa skala 4–5 supaya saling melatih percaya diri.'
    },

    // ===== HASIL ULANGAN, REMEDIAL & RAPOR =====
    so_exam_results: {
      title: 'Hasil Ulangan & Evaluasi Butir Salah',
      desc: 'Menampilkan skor ulanganmu beserta daftar pertanyaan yang masih dijawab salah (tanpa membocorkan kunci) agar kamu tahu bagian mana yang harus dipelajari ulang.',
      example: 'Lihat soal yang ditandai salah, baca lagi materinya di modul, lalu ajukan perbaikan nilai jika perlu.'
    },
    so_remedial_type: {
      title: 'Jenis Pengajuan: Remedial vs Pengayaan',
      desc: 'Remedial ditujukan untuk memperbaiki nilai yang masih di bawah KKTP (75); Pengayaan untuk menambah poin dan memperdalam pemahaman bagi yang sudah tuntas.',
      example: 'Nilai ulangan 68 → pilih Remedial. Nilai ulangan 84 ingin naik → pilih Pengayaan.'
    },
    so_remedial_task: {
      title: 'Pilihan Tugas Remedial / Pengayaan Kreatif',
      desc: 'Kamu bebas memilih bentuk tugas sesuai bakatmu: kerjakan ulang soal, buat poster + penjelasan, buat soal sendiri, video edukasi, infaq madrasah, atau ide lain.',
      example: 'Suka menggambar? Pilih "Membuat Poster + Penjelasan" lalu unggah fotonya.'
    },
    so_target_score: {
      title: 'Target Nilai yang Diajukan Siswa (Maks. 98)',
      desc: 'Kamu boleh menuliskan target nilai yang diharapkan dari usaha tugas tambahanmu; guru akan meninjau kualitas tugas dan batas adil remedial/pengayaan.',
      example: 'Ajukan target nilai yang wajar (mis. 82) disertai pengerjaan tugas yang sungguh-sungguh.'
    },
    so_rapor_harian: {
      title: 'Nilai Harian Adaptif (Diferensiasi Pembelajaran)',
      desc: 'Sistem memilih nilai terbaik dari jalur belajar yang kamu tekuni (Modul LMS, Ulangan Harian, atau Penilaian Sebaya & Presentasi) sesuai aturan guru.',
      example: 'Modul = 80, Ulangan = 76, Penilaian Sebaya = 91 → Nilai Harianmu diambil yang tertinggi (91)!'
    },
    so_rapor_uas: {
      title: 'Nilai UAS (Ujian Akhir Semester)',
      desc: 'Nilai ujian akhir semester yang diinput resmi oleh guru setelah UAS dilaksanakan (kosong/tanda "—" sebelum UAS berlangsung).',
      example: 'Setelah UAS selesai dan guru mengunggah rekap Excel UAS, perkiraan nilai rapormu otomatis terhitung penuh.'
    },
    so_rapor_formula: {
      title: 'Rumus Kombinasi Nilai Akhir Rapor (60% / 40%)',
      desc: 'Nilai yang lebih tinggi antara Nilai Harian dan UAS mendapat bobot lebih besar (default 60%), dan yang lebih rendah mendapat 40% (nilai akhir maksimal 98).',
      example: 'Jika Nilai Harian = 90 dan UAS = 80, maka Rapor = (60% × 90) + (40% × 80) = 54 + 32 = 86.'
    },

    // ===== PORTAL GURU (SIDEBAR & ASPEK UTAMA) =====
    t_onetime: {
      title: 'Generator Sekali Login',
      desc: 'Membuat dan mencetak kartu kode akses sekali login per kelas untuk aktivasi awal akun siswa.',
      example: 'Pilih kelas X.A lalu cetak kartu kode login agar siswa langsung masuk dan mengisi email pribadinya.'
    },
    t_approval: {
      title: 'Approval Akun, Tiket & Review Kejujuran',
      desc: 'Menyetujui pendaftaran siswa baru, tiket perubahan profil, serta memverifikasi modul siswa berstatus Pending Review.',
      example: 'Cek log anomali siswa yang terdeteksi curang, lalu pilih Setujui & Buka Modul atau Reset Tahapan.'
    },
    t_students: {
      title: 'Satu Data Siswa (897 Siswa)',
      desc: 'Pusat manajemen seluruh data siswa, kelas, status akun, serta tambah/edit siswa tanpa duplikasi.',
      example: 'Cari nama siswa berdasarkan kelas atau NISN, lalu ubah akses modul atau reset sandi sementara.'
    },
    t_migration: {
      title: 'Migrasi & Naik Jenjang',
      desc: 'Memindahkan kelas siswa secara massal saat kenaikan jenjang atau mutasi tanpa menghapus riwayat nilai.',
      example: 'Naikkan seluruh siswa X.A ke XI.A sekaligus pada pergantian tahun pelajaran.'
    },
    t_modules: {
      title: 'Semester & Modul (Edit Massal/Bulk)',
      desc: 'Mengaktifkan semester Ganjil/Genap, membuat tahun ajaran otomatis, mengedit modul/soal, serta mengatur bobot & akses secara bulk.',
      example: 'Klik "Edit Massal (Bulk)" untuk mengatur bobot atau menonaktifkan tugas mandiri di banyak modul sekaligus.'
    },
    t_peer: {
      title: 'Monitor Penilaian Sebaya & Generator LKPD',
      desc: 'Memantau objektivitas nilai sebaya, meng-approve kelompok wawancara kepribadian, mediasi/override nilai, men-generate LKPD/rubrik, dan ekspor Excel.',
      example: 'Buka tab Approval Kelompok Wawancara untuk membentuk 5 kelompok seimbang secara otomatis.'
    },
    t_banksoal: {
      title: 'Master Bank Soal Terpadu (Anti-Bocor)',
      desc: 'Tabel bergaya Excel berisi seluruh soal LMS (Pretest hingga Tes Akhir Modul) lengkap dengan filter Mapel, Kelas, Fase, Semester, Bab/Modul, TP/ATP, Kognitif C1–C6, dan ceklis kanal publikasi di ujung kanan (PRE/TAM/OMR/UM/ASAS/UAS/DRAFT).',
      example: 'Centang soal khusus UAS/OMR atau Draft agar tidak bocor ke siswa, lalu pilih beberapa soal dan klik "Generate Laporan Soal" atau "Buat Ulangan OMR".'
    },
    t_omr: {
      title: 'Ulangan Harian OMR & LJK A4/2',
      desc: 'Merencanakan ujian soal acak (PG/PGK/Isian), mencetak LJK 2-per-A4 hemat kertas, dan memindai langsung via kamera HP/laptop.',
      example: 'Arahkan kamera ke LJK siswa → sistem membaca QR, kode soal, arsiran jawaban, dan menyimpan nilai otomatis.'
    },
    t_examgen: {
      title: 'Generator Soal, Kisi-Kisi & Kartu Soal',
      desc: 'Membuat dokumen Word (.doc) dan PDF resmi siap cetak berisi Lembar Soal, Kisi-Kisi, dan Kartu Soal dari bank soal LMS, OMR, atau Excel.',
      example: 'Impor bank soal Excel, sesuaikan Kop & TTD, lalu unduh 3 dokumen sekaligus.'
    },
    t_analisis: {
      title: 'Laporan Analisis Menyeluruh, Remedial & Pengayaan',
      desc: 'Menghasilkan laporan Excel & PDF 1 halaman: Analisis Menyeluruh LMS (Pretes, Modul, Penilaian Sebaya, UH OMR, Remedial hingga Rapor dengan indikator fleksibel) maupun analisis butir soal OMR/manual.',
      example: 'Pilih sumber "Analisis Menyeluruh LMS" untuk mengganti nomor soal menjadi indikator tiap penilaian hingga Nilai Rapor dalam 1 halaman.'
    },
    t_grades: {
      title: 'Rekap Nilai Modul & Penilaian AI',
      desc: 'Melihat seluruh progres & nilai modul siswa, serta menjalankan penilaian otomatis berbasis Gemini AI untuk Refleksi dan Tugas Mandiri.',
      example: 'Filter kelas XI.A lalu klik "Nilai Otomatis AI" pada tugas refleksi siswa.'
    },
    t_remedial: {
      title: 'Verifikasi Remedial & Pengayaan Online',
      desc: 'Meninjau kiriman tugas remedial/pengayaan siswa, menilai otomatis dengan AI, atau menyetujui Target Nilai yang diajukan siswa.',
      example: 'Klik "✅ Setujui Target Siswa" jika karya poster remedial siswa sudah sangat baik.'
    },
    t_rapor: {
      title: 'Perkiraan Nilai Rapor & Input Nilai UAS',
      desc: 'Mengatur rumus adaptif rapor (60%/40%), batas maksimal remedial/pengayaan (maks. 98), serta menginput/upload Excel nilai UAS.',
      example: 'Unduh template Excel UAS per kelas, isi nilai dari Google Form, lalu unggah kembali.'
    },
    t_settings: {
      title: 'Pengelola Utama & Koneksi AI',
      desc: 'Pengaturan identitas madrasah, koneksi Google Apps Script (Cloud Sheets/Drive), model Gemini AI, dan email backup (khusus Admin Utama).',
      example: 'Perbarui URL Web App Apps Script atau uji koneksi cloud di menu ini.'
    }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function btn(key, opts) {
    const o = typeof opts === 'string' ? { variant: opts } : (opts || {});
    const variantCls = o.variant === 'light' ? ' lms-info-btn-light' : '';
    const extraCls = o.className ? ' ' + o.className : '';
    return `<span role="button" tabindex="0" class="lms-info-btn${variantCls}${extraCls}" data-info-key="${esc(key)}" title="Klik untuk melihat penjelasan & contoh" aria-label="Informasi fitur">i</span>`;
  }

  function custom(title, desc, example, opts) {
    const o = typeof opts === 'string' ? { variant: opts } : (opts || {});
    const variantCls = o.variant === 'light' ? ' lms-info-btn-light' : '';
    const extraCls = o.className ? ' ' + o.className : '';
    return `<span role="button" tabindex="0" class="lms-info-btn${variantCls}${extraCls}" data-info-title="${esc(title)}" data-info-desc="${esc(desc)}" data-info-example="${esc(example || '')}" title="Klik untuk melihat penjelasan & contoh" aria-label="Informasi ${esc(title)}">i</span>`;
  }

  let activeAnchor = null;

  function getBubbleEl() {
    let el = document.getElementById('lmsInfoBubble');
    if (!el) {
      el = document.createElement('div');
      el.id = 'lmsInfoBubble';
      el.className = 'lms-info-bubble hidden';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function hideBubble() {
    const el = document.getElementById('lmsInfoBubble');
    if (el) el.classList.add('hidden');
    if (activeAnchor) {
      activeAnchor.classList.remove('is-active');
      activeAnchor = null;
    }
  }

  function showBubble(anchor) {
    if (!anchor) return;
    if (activeAnchor === anchor) {
      hideBubble();
      return;
    }
    const key = anchor.getAttribute('data-info-key');
    const entry = (key && CATALOG[key]) || {
      title: anchor.getAttribute('data-info-title') || 'Informasi Fitur',
      desc: anchor.getAttribute('data-info-desc') || 'Penjelasan fitur ini membantu kamu memahami langkah pengerjaan dengan lebih mudah.',
      example: anchor.getAttribute('data-info-example') || ''
    };

    if (activeAnchor) activeAnchor.classList.remove('is-active');
    activeAnchor = anchor;
    activeAnchor.classList.add('is-active');

    const el = getBubbleEl();
    el.innerHTML = `
      <div class="lms-info-arrow" id="lmsInfoArrow"></div>
      <div class="flex items-start justify-between gap-2 pb-2 border-b border-slate-100">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black shrink-0">i</span>
          <div class="font-extrabold text-slate-900 text-[12.5px] leading-snug">${esc(entry.title)}</div>
        </div>
        <button type="button" id="btnCloseLmsInfo" class="text-slate-400 hover:text-slate-700 font-bold text-xs px-1 leading-none shrink-0" aria-label="Tutup">✕</button>
      </div>
      <p class="text-[11.5px] text-slate-700 leading-relaxed mt-2">${esc(entry.desc)}</p>
      ${
        entry.example
          ? `<div class="mt-2.5 p-2.5 rounded-xl bg-emerald-50/85 border border-emerald-200/80 text-[11px] text-emerald-950 leading-relaxed">
              <strong class="text-emerald-800">💡 Contoh:</strong> ${esc(entry.example)}
            </div>`
          : ''
      }
    `;

    el.classList.remove('hidden');
    el.style.visibility = 'hidden';
    el.style.top = '0px';
    el.style.left = '0px';

    const rect = anchor.getBoundingClientRect();
    const bw = el.offsetWidth || 300;
    const bh = el.offsetHeight || 160;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 12;

    let left = rect.left + rect.width / 2 - bw / 2;
    left = Math.max(pad, Math.min(vw - bw - pad, left));

    let placeAbove = false;
    let top = rect.bottom + 10;
    if (top + bh > vh - pad && rect.top - bh - 10 >= pad) {
      top = rect.top - bh - 10;
      placeAbove = true;
    } else if (top + bh > vh - pad) {
      top = Math.max(pad, vh - bh - pad);
    }

    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    el.classList.toggle('is-above', placeAbove);

    const arrow = document.getElementById('lmsInfoArrow');
    if (arrow) {
      const arrowLeft = Math.max(16, Math.min(bw - 16, rect.left + rect.width / 2 - left));
      arrow.style.left = Math.round(arrowLeft) + 'px';
    }

    el.style.visibility = 'visible';
    document.getElementById('btnCloseLmsInfo')?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      hideBubble();
    });
  }

  // Global delegated click & keyboard support (works across all re-renders & modals)
  document.addEventListener(
    'click',
    function (e) {
      const infoBtn = e.target && e.target.closest ? e.target.closest('.lms-info-btn') : null;
      if (infoBtn) {
        e.preventDefault();
        e.stopPropagation();
        showBubble(infoBtn);
        return;
      }
      const bubble = document.getElementById('lmsInfoBubble');
      if (bubble && !bubble.classList.contains('hidden') && !bubble.contains(e.target)) {
        hideBubble();
      }
    },
    true
  );

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      hideBubble();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains('lms-info-btn')) {
      e.preventDefault();
      e.stopPropagation();
      showBubble(e.target);
    }
  });

  window.addEventListener('resize', hideBubble, { passive: true });
  window.addEventListener('scroll', hideBubble, { passive: true, capture: true });

  window.LmsInfoTip = {
    CATALOG,
    btn,
    custom,
    hide: hideBubble
  };
})();
