import json, os, re

BASE = r"C:\Users\Azzam\.gemini\antigravity\scratch\lms-mapel-ai\content"
RAW = os.path.join(BASE, "raw")
FINAL = os.path.join(BASE, "final")
os.makedirs(RAW, exist_ok=True)
os.makedirs(FINAL, exist_ok=True)

CLS = {'10': 'X', '11': 'XI', '12': 'XII'}

CONTEXT = """KONTEKS MADRASAH (gunakan secara proporsional untuk contoh/skenario kontekstual, JANGAN memakai nama siswa/guru nyata):
MAN 1 Musi Banyuasin, Sekayu, Kab. Musi Banyuasin, Sumatera Selatan (Jl. Kol. Wahid Udin No. 570; NPSN 10648929; Akreditasi A Unggul).
Motto: Madrasah Maju, Bermutu, Mendunia. Visi: Menjadi lembaga pendidikan Islami yang berbasis teknologi, unggul, berkarakter, dan berwawasan lingkungan.
Program khas: Tahfidz Qur'an, salat Duha dan Zuhur berjamaah, infak pagi, tahsin, literasi & budaya menulis, kelas Digital, budaya 5S (Senyum, Sapa, Salam, Sopan, Santun).
Rujukan kurikulum: Keputusan Dirjen Pendis No. 3211 Tahun 2022 (CP PAI & Bahasa Arab), KMA No. 450 Tahun 2024 jo. KMA No. 1503 Tahun 2025 (Pembelajaran Mendalam & Kurikulum Berbasis Cinta / P5RA), serta Buku Teks Penerbit Erlangga Kurikulum Merdeka."""

MODULES = [
 # ---------------- AKIDAH AKHLAK X ----------------
 dict(id="AA10-M01", course="AA10", sem=1, order=1, title="Menganalisis Sifat Wajib, Mustahil, dan Jaiz bagi Allah Swt.",
      cp="Akidah (Fase E)", book="Erlangga Akidah Akhlak MA Kelas X - Bab 1",
      scope="Pengertian sifat wajib/mustahil/jaiz; 20 sifat wajib dikelompokkan Nafsiyah (wujud), Salbiyah (qidam, baqa', mukhalafatu lil hawaditsi, qiyamuhu binafsihi, wahdaniyah), Ma'ani (qudrat, iradat, 'ilmu, hayat, sama', bashar, kalam), Ma'nawiyah (7 sifat kelaziman Ma'ani); pasangan 20 sifat mustahil; sifat jaiz (fi'lu kulli mumkinin au tarkuhu); dalil naqli (QS. Al-Ikhlas:1-4, QS. Asy-Syura:11, QS. Al-Hadid:3, QS. Yasin:82) dan dalil aqli; dampak keyakinan pada perilaku (muraqabah, jujur, tawakal)."),
 dict(id="AA10-M02", course="AA10", sem=1, order=2, title="Indahnya Asmaul Husna",
      cp="Akidah (Fase E)", book="Erlangga Akidah Akhlak MA Kelas X - Bab 2",
      scope="Pengertian dan dalil Asmaul Husna (QS. Al-A'raf:180, QS. Thaha:8); makna dan keteladanan Asmaul Husna pilihan Fase E: Al-Karim (Maha Mulia/Dermawan), Al-Mu'min (Maha Pemberi Rasa Aman), Al-Wakil (Maha Pemelihara/Tempat Berserah), Al-Matin (Maha Kokoh), Al-Jami' (Maha Mengumpulkan), Al-'Adl (Maha Adil), Al-Hakam (Maha Menetapkan Hukum), Al-Haqq (Maha Benar), Al-Akhir (Maha Akhir); cara meneladani dalam kehidupan pelajar madrasah."),
 dict(id="AA10-M03", course="AA10", sem=1, order=3, title="Menghindari Akhlak Tercela (Bagian 1): Hubbud-Dunya, Hasad, 'Ujub, Sombong, dan Riya'",
      cp="Akhlak (Fase E)", book="Erlangga Akidah Akhlak MA Kelas X - Bab 3",
      scope="Pengertian, dalil, ciri-ciri, bahaya, dan cara menghindari penyakit hati: hubbud-dunya (cinta dunia berlebihan), hasad (dengki), 'ujub (membanggakan diri), takabur/sombong (menolak kebenaran & meremehkan manusia), dan riya'/sum'ah (pamer amal); metode penyucian jiwa (tazkiyatun nufus, mujahadah, riyadah); sikap lawan: zuhud, qana'ah, tawadhu', ikhlas."),
 dict(id="AA10-M04", course="AA10", sem=1, order=4, title="Menundukkan Nafsu Syahwat dan Ghadab",
      cp="Akhlak (Fase E)", book="Erlangga Akidah Akhlak MA Kelas X - Bab 4",
      scope="Tingkatan nafsu (ammarah bis-su', lawwamah, muthmainnah); hakikat nafsu syahwat dan cara menundukkannya ('iffah, ghadhdhul bashar, puasa sunnah, menjaga adab pergaulan); hakikat ghadab (marah), dalil hadis 'La taghdhab' (HR. Bukhari), dampak buruk ghadab, terapi meredam marah sesuai sunnah (ta'awudz, diam, duduk/berbaring, berwudu), serta keutamaan sifat hilm dan sabar."),
 dict(id="AA10-M05", course="AA10", sem=2, order=5, title="Membiasakan Akhlak Terpuji: Taubat, Hikmah, 'Iffah, Syaja'ah, dan 'Adalah",
      cp="Akhlak & Adab (Fase E)", book="Erlangga Akidah Akhlak MA Kelas X - Bab 5",
      scope="Pengertian, dalil, syarat taubat nasuha (terhadap hak Allah dan hak adami); empat induk akhlak mulia (hikmah/kebijaksanaan, 'iffah/menjaga kehormatan diri, syaja'ah/keberanian membela kebenaran, 'adalah/keadilan); serta implementasi adab berbakti kepada orang tua dan menghormati guru."),
 dict(id="AA10-M06", course="AA10", sem=2, order=6, title="Menghindari Akhlak Tercela (Bagian 2): Licik, Tamak, Zalim, dan Diskriminatif",
      cp="Akhlak (Fase E)", book="Erlangga Akidah Akhlak MA Kelas X - Bab 6",
      scope="Pengertian, dalil larangan, bentuk nyata, dampak negatif, dan cara menghindari perilaku licik/curang, tamak/rakus (thama'), zalim (kepada Allah, diri sendiri, sesama, lingkungan), dan diskriminatif/perundungan; membangun integritas akademik, qana'ah, keadilan, dan kesetaraan di madrasah."),
 dict(id="AA10-M07", course="AA10", sem=2, order=7, title="Moderasi Beragama: Islam Wasathiyah sebagai Rahmatan lil 'Alamin",
      cp="Akidah & Akhlak Sosial (Fase E)", book="Erlangga Akidah Akhlak MA Kelas X - Bab 7",
      scope="Konsep ummatan wasathan (QS. Al-Baqarah:143) dan rahmatan lil 'alamin (QS. Al-Anbiya':107); menghindari sikap ekstrem ifrath dan tafrith; nilai-nilai wasathiyah (tawassuth, tawazun, i'tidal, tasamuh, musawah, syura, islah, muwathanah); 4 indikator moderasi beragama (komitmen kebangsaan, toleransi, anti-kekerasan, penerimaan tradisi yang tidak bertentangan syariat); pencegahan paham radikal."),
 # ---------------- FIKIH X ----------------
 dict(id="FK10-M01", course="FK10", sem=1, order=1, title="Konsep Fikih dan Sejarah Perkembangannya",
      cp="Fikih Ibadah (Fase E)", book="Erlangga Fikih MA Kelas X - Bab 1",
      scope="Perbedaan syariah, fikih, dan ushul fikih; ruang lingkup fikih (ibadah, muamalah, munakahat, jinayat, siyasah); sumber hukum Islam (Al-Qur'an, Sunnah, Ijma', Qiyas); hukum taklifi (wajib, sunnah, mubah, makruh, haram); periodisasi sejarah perkembangan fikih (masa Nabi Saw., Khulafaur Rasyidin/Sahabat, Tabi'in & kodifikasi empat mazhab besar: Abu Hanifah, Malik bin Anas, Asy-Syafi'i, Ahmad bin Hanbal, masa taklid, hingga kebangkitan kontemporer)."),
 dict(id="FK10-M02", course="FK10", sem=1, order=2, title="Ketentuan Pemulasaraan Jenazah",
      cp="Fikih Ibadah (Fase E)", book="Erlangga Fikih MA Kelas X - Bab 2",
      scope="Adab menghadapi orang sakaratul maut; hukum fardhu kifayah pemulasaraan jenazah; syarat dan tata cara memandikan jenazah; ketentuan mengafani jenazah laki-laki (3 lembar) dan perempuan (5 lembar); syarat, rukun, posisi imam, dan bacaan 4 takbir salat jenazah serta salat gaib; tata cara menguburkan jenazah (liang lahat/syaq); ketentuan jenazah syahid; adab takziah dan ziarah kubur menurut mazhab Syafi'i."),
 dict(id="FK10-M03", course="FK10", sem=1, order=3, title="Zakat dan Pengelolaannya",
      cp="Fikih Ibadah & Sosial (Fase E)", book="Erlangga Fikih MA Kelas X - Bab 3",
      scope="Pengertian, dasar hukum, syarat wajib, dan hikmah zakat; ketentuan zakat fitrah (waktu wajib/afdhal/haram, takaran 2,5 kg atau 3,5 liter makanan pokok); ketentuan dan perhitungan zakat mal (emas 85 gram & perak 595 gram kadar 2,5% haul 1 tahun; perniagaan 2,5%; pertanian nisab 5 wasaq/653 kg gabah kadar 10% tadah hujan atau 5% irigasi; hewan ternak; rikaz 20%; zakat penghasilan/profesi); 8 golongan mustahik (QS. At-Taubah:60); pengelolaan zakat di Indonesia (UU No. 23 Tahun 2011, BAZNAS, LAZ, zakat produktif)."),
 dict(id="FK10-M04", course="FK10", sem=2, order=4, title="Instrumen Sosial Islam: Infak, Sedekah, Wakaf, Hibah, Hadiah, Kurban, dan Akikah",
      cp="Fikih Ibadah & Sosial (Fase E)", book="Erlangga Fikih MA Kelas X - Bab 4",
      scope="Pengertian, dasar hukum, rukun, dan perbedaan infak, sedekah, hibah (serta larangan menarik kembali hibah kecuali orang tua kepada anak), dan hadiah (perbedaan hadiah dengan suap/risywah); ketentuan wakaf (rukun wakaf, syarat harta wakaf, wakaf tunai/produktif, UU No. 41 Tahun 2004); ketentuan ibadah kurban (hukum sunnah muakkadah, jenis & umur hewan, syarat bebas cacat, waktu penyembelihan 10-13 Dzulhijjah, pembagian daging) dan akikah (hukum, jumlah kambing laki-laki 2 & perempuan 1, waktu hari ke-7)."),
 dict(id="FK10-M05", course="FK10", sem=2, order=5, title="Ketentuan Ibadah Haji dan Umrah",
      cp="Fikih Ibadah (Fase E)", book="Erlangga Fikih MA Kelas X - Bab 5",
      scope="Pengertian, dalil (QS. Ali 'Imran:97), dan syarat wajib haji/umrah (Islam, baligh, berakal, merdeka, istitha'ah); rukun haji (ihram, wukuf di Arafah 9 Dzulhijjah, tawaf ifadhah, sa'i, tahallul, tertib) dan perbedaannya dengan wajib haji (ihram dari miqat, mabit di Muzdalifah, mabit di Mina, melontar jumrah, tawaf wada'); rukun dan wajib umrah; macam pelaksanaan haji (ifrad, tamattu', qiran); larangan ihram dan jenis dam; penyelenggaraan haji di Indonesia (UU No. 8 Tahun 2019) & badal haji."),
 dict(id="FK10-M06", course="FK10", sem=2, order=6, title="Ketentuan Muamalah: Kepemilikan, Akad, Khiyar, dan Jual Beli",
      cp="Fikih Muamalah (Fase E)", book="Erlangga Fikih MA Kelas X - Bab 6",
      scope="Konsep kepemilikan (milkiyah: penuh vs manfaat) dan sebab kepemilikan dalam Islam (ihrazul mubahat, akad, khalafiyah/waris, tawallud minal mamluk); pengertian, rukun, dan syarat akad; ketentuan jual beli yang sah dan jual beli terlarang (riba, gharar, najasy, ihtikar/penimbunan, tadlis/penipuan, jual beli barang haram); macam-macam khiyar (majlis, syarat, 'aib); jual beli salam, istishna', dan tinjauan fikih transaksi e-commerce/marketplace modern."),
 # ---------------- AKIDAH AKHLAK XI ----------------
 dict(id="AA11-M01", course="AA11", sem=1, order=1, title="Sejarah Munculnya Ilmu Kalam dan Aliran-Alirannya",
      cp="Akidah (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XI - Bab Ilmu Kalam",
      scope="Pengertian ilmu kalam dan nama lainnya (ilmu tauhid, ushuluddin, aqaid, al-fiqh al-akbar); faktor internal dan eksternal lahirnya ilmu kalam; latar belakang politik peristiwa Tahkim pasca Perang Shiffin; sejarah, tokoh utama, dan doktrin pokok aliran Khawarij, Syiah, Murji'ah, Jabariyah (Jahm bin Shafwan), Qadariyah (Ma'bad Al-Juhani & Ghailan Ad-Dimasyqi), serta Mu'tazilah (Washil bin Atha' dan Al-Ushul Al-Khamsah); hikmah mempelajari perbedaan aliran secara dewasa dan anti-takfiri."),
 dict(id="AA11-M02", course="AA11", sem=1, order=2, title="Teologi Moderat Ahlussunnah wal Jama'ah: Asy'ariyah dan Maturidiyah",
      cp="Akidah (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XI - Bab Aswaja",
      scope="Biografi singkat dan latar belakang pemikiran Imam Abu Hasan Al-Asy'ari serta Imam Abu Mansur Al-Maturidi (Samarkand & Bukhara); doktrin pokok Ahlussunnah wal Jama'ah (penetapan sifat Allah, Al-Qur'an kalamullah, konsep kasb/ikhtiar manusia dan takdir, ru'yatullah di akhirat, kedudukan pelaku dosa besar adalah mukmin fasik bukan kafir, posisi seimbang wahyu dan akal); perbandingan Asy'ariyah vs Maturidiyah vs Mu'tazilah; prinsip moderasi Aswaja dalam menjaga persatuan umat."),
 dict(id="AA11-M03", course="AA11", sem=1, order=3, title="Hakikat Kematian, Alam Barzah, dan Meraih Husnul Khatimah",
      cp="Akidah (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XI - Bab Alam Barzah",
      scope="Kepastian kematian dalam Al-Qur'an (QS. Ali 'Imran:185, QS. Al-Jumu'ah:8, QS. Al-Munafiqun:10-11); peristiwa sakaratul maut; hakikat alam barzah sebagai dinding pemisah dunia dan akhirat (QS. Al-Mu'minun:100); pertanyaan malaikat Munkar dan Nakir, nikmat kubur dan azab kubur menurut akidah Ahlussunnah; tanda-tanda serta ikhtiar meraih husnul khatimah dan menjauhi su'ul khatimah; amalan yang pahalanya terus mengalir (sedekah jariyah, ilmu bermanfaat, doa anak saleh - HR. Muslim)."),
 dict(id="AA11-M04", course="AA11", sem=2, order=4, title="Menghindari Perbuatan Keji dan Dosa Besar Destruktif",
      cp="Akhlak (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XI - Bab Akhlak Tercela",
      scope="Pengertian fahisyah dan kaba'ir (dosa besar); bahaya, dalil larangan, dampak psikologis-sosial-kesehatan-hukum, serta pencegahan: pergaulan bebas dan zina (QS. Al-Isra':32), penyimpangan perilaku seksual menurut syariat Islam (disampaikan secara edukatif, santun, tanpa ujaran kebencian), penyalahgunaan khamr/minuman keras dan narkoba (QS. Al-Ma'idah:90-91), serta perjudian termasuk judi daring/online; strategi membentengi diri remaja dan pintu taubat/rehabilitasi."),
 dict(id="AA11-M05", course="AA11", sem=2, order=5, title="Tasawuf dalam Islam: Syariat, Tarekat, Hakikat, Makrifat, dan Tazkiyatun Nafs",
      cp="Akhlak & Tasawuf (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XI - Bab Tasawuf",
      scope="Pengertian, asal-usul kata, dan dasar Al-Qur'an/Hadis tasawuf; tokoh sufi terkemuka (Hasan Al-Bashri, Rabi'ah Al-'Adawiyah, Al-Junaid Al-Baghdadi, Imam Al-Ghazali, Syekh Abdul Qadir Al-Jailani); keterpaduan tak terpisahkan antara syariat, tarekat, hakikat, dan makrifat; maqamat (taubat, wara', zuhud, fakir, sabar, tawakal, ridha) dan ahwal (muraqabah, khauf, raja', mahabbah); tipologi tasawuf akhlaqi/amali dan penerapannya bagi keseimbangan mental-spiritual generasi muda modern."),
 dict(id="AA11-M06", course="AA11", sem=2, order=6, title="Etos Kerja Islami: Kerja Keras, Kolaboratif, dan Inovatif",
      cp="Akhlak & Adab (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XI - Bab Etos Kerja",
      scope="Konsep dan dalil kerja keras dalam Islam (QS. At-Taubah:105, QS. Al-Jumu'ah:10, QS. Al-Insyirah:7-8); prinsip kerja itqan/profesional, disiplin waktu (QS. Al-'Asr:1-3), dan amanah; semangat kolaboratif/ta'awun dalam kebaikan dan ketakwaan (QS. Al-Ma'idah:2); berpikir kreatif, inovatif, dan mandiri untuk kemaslahatan umat (QS. Ar-Ra'd:11); kemandirian belajar tanpa ketergantungan pasif pada orang lain atau kecerdasan buatan."),
 # ---------------- AKIDAH AKHLAK XII ----------------
 dict(id="AA12-M01", course="AA12", sem=1, order=1, title="Pendalaman Asmaul Husna: Al-'Afuww, Ar-Razzaq, Al-Malik, Al-Hasib, Al-Hadi, Al-Khaliq, dan Al-Hakim",
      cp="Akidah (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XII - Bab Asmaul Husna",
      scope="Analisis makna, dalil Al-Qur'an, dan internalisasi karakter dari 7 Asmaul Husna: Al-'Afuww (Maha Pemaaf), Ar-Razzaq (Maha Pemberi Rezeki), Al-Malik (Maha Merajai/Penguasa), Al-Hasib (Maha Pembuat Perhitungan), Al-Hadi (Maha Pemberi Petunjuk), Al-Khaliq (Maha Pencipta), dan Al-Hakim (Maha Bijaksana); implikasinya pada kesiapan siswa kelas XII dalam kepemimpinan, muhasabah, etika ikhtiar menjemput rezeki halal, kreativitas, dan pengambilan keputusan hidup."),
 dict(id="AA12-M02", course="AA12", sem=1, order=2, title="Refleksi Mendalam Enam Rukun Iman dalam Kehidupan",
      cp="Akidah (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XII - Bab Rukun Iman",
      scope="Hakikat iman (pembenaran hati, ikrar lisan, pengamalan perbuatan; iman bertambah dengan ketaatan dan berkurang dengan kemaksiatan); keterpaduan sistemik enam rukun iman (Allah, malaikat, kitab-kitab dan keotentikan Al-Qur'an, para rasul & ulul 'azmi, hari akhir & tahapan yaumul ba'ats-mahsyar-hisab-mizan-shirath, serta qada dan qadar: takdir mubram vs mu'allaq, ikhtiar, doa, tawakal); buah keimanan pada ketangguhan mental dan integritas moral."),
 dict(id="AA12-M03", course="AA12", sem=1, order=3, title="Menghindari Penyimpangan Akidah dalam Masyarakat Modern",
      cp="Akidah (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XII - Bab Penyimpangan Akidah",
      scope="Bahaya syirik (QS. An-Nisa':48, QS. Luqman:13) serta perbedaan syirik akbar dan syirik asghar; bentuk penyimpangan akidah: tahayul, khurafat, perdukunan/kahanah dan ramalan bintang/nasib, pemujaan keramat yang melampaui batas syariat, ghuluw/ekstremisme beragama, serta aliran sempalan/ajaran sesat (kriteria pokok aliran menyimpang menurut MUI); sikap bijak membedakan tradisi budaya ('urf shahih) dari praktik syirik; literasi kritis menghadapi konten pseudoreligius di media sosial."),
 dict(id="AA12-M04", course="AA12", sem=2, order=4, title="Membiasakan Sikap Tasamuh, Musawah, Tawasuth, dan Ukhuwah",
      cp="Akhlak Sosial (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XII - Bab Akhlak Sosial",
      scope="Pengertian, dalil Al-Qur'an/Hadis, dan penerapan: tasamuh/toleransi beserta batas tegasnya (toleran dalam muamalah sosial, tegas dalam akidah/ibadah - QS. Al-Kafirun:1-6, QS. Al-Mumtahanah:8), musawah/kesetaraan martabat manusia (QS. Al-Hujurat:13), tawasuth/sikap tengah-adil, serta tiga dimensi ukhuwah (Islamiyah, Wathaniyah, Basyariyah/Insaniyah); teladan Piagam Madinah dan harmoni kebangsaan Indonesia."),
 dict(id="AA12-M05", course="AA12", sem=2, order=5, title="Adab Bermedia Sosial dan Akhlak di Era Digital",
      cp="Adab & Akhlak Kontemporer (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XII - Bab Adab Digital",
      scope="Prinsip tabayyun dalam menerima dan menyebarkan berita (QS. Al-Hujurat:6) untuk menangkal hoaks dan fitnah; larangan ghibah, namimah, tajassus (mencari kesalahan orang), su'uzhan, dan olok-olok/perundungan siber (QS. Al-Hujurat:11-12); menjaga pandangan, privasi, dan jejak digital; etika kekayaan intelektual, kejujuran akademik, dan bijak menggunakan teknologi AI sebagai alat bantu belajar tanpa plagiarisme; dakwah kreatif yang santun (QS. An-Nahl:125)."),
 dict(id="AA12-M06", course="AA12", sem=2, order=6, title="Keteladanan Rasulullah Saw., Khulafaur Rasyidin, dan Ulama Nusantara",
      cp="Kisah Keteladanan (Fase F)", book="Erlangga Akidah Akhlak MA Kelas XII - Bab Kisah Keteladanan",
      scope="Keteladanan paripurna Rasulullah Saw. (uswatun hasanah - QS. Al-Ahzab:21; siddiq, amanah, tabligh, fathanah, kasih sayang); keutamaan karakter empat Khulafaur Rasyidin (ketegasan & ketulusan Abu Bakar Ash-Shiddiq, keadilan & keberanian Umar bin Khattab, kedermawanan & kesantunan Utsman bin Affan, keilmuan & kebijaksanaan Ali bin Abi Thalib); keteladanan dakwah damai dan keilmuan tokoh Islam Nusantara (Wali Songo, KH. Hasyim Asy'ari, KH. Ahmad Dahlan, serta tokoh Kesultanan Palembang Darussalam seperti Syekh Abdus Samad Al-Palimbani / Sultan Mahmud Badaruddin II)."),
]

SCHEMA_TEXT = """STRUKTUR JSON (satu objek UTF-8) - simpan langsung dengan write_file:
{
 "objectives": ["3-5 tujuan pembelajaran operasional"],
 "materialHtml": "HTML materi 800-1150 kata. Hanya tag: h3,h4,p,ul,ol,li,strong,em,blockquote,table,thead,tbody,tr,th,td. Wajib memuat: pengantar kontekstual, pembahasan sistematis seluruh sub-topik beserta dalil (rujukan surat:ayat atau perawi hadis yang sahih/pasti), minimal SATU <table> ringkasan konsep, dan bagian <h3>Ringkasan Materi</h3>.",
 "reflection": {
   "prompt": "pertanyaan refleksi utama yang menuntut pengalaman nyata pribadi siswa + analisis jujur (tidak bisa dijawab hanya dengan definisi teoritis AI)",
   "guidingQuestions": ["3-4 pertanyaan penuntun bertahap agar siswa merangkai pemikirannya sendiri"],
   "minWords": 80,
   "rubric": {"c1": {"4":"..","3":"..","2":"..","1":".."}, "c2": {"4":"..","3":"..","2":"..","1":".."}, "c3": {"4":"..","3":"..","2":"..","1":".."}, "c4": {"4":"..","3":"..","2":"..","1":".."}}
 },
 "independent": {
   "prompt": "tugas mandiri berbasis observasi/wawancara singkat/studi kasus nyata di lingkungan siswa sendiri (madrasah/keluarga/masyarakat Sekayu-Muba) sehingga menuntut berpikir mandiri dan tidak bisa disalin dari AI",
   "steps": ["3-5 langkah kerja mandiri yang konkret"],
   "minWords": 120,
   "rubric": {"c1": {"4":"..","3":"..","2":"..","1":".."}, "c2": {"4":"..","3":"..","2":"..","1":".."}, "c3": {"4":"..","3":"..","2":"..","1":".."}, "c4": {"4":"..","3":"..","2":"..","1":".."}}
 },
 "project": {
   "prompt": "tugas akhir / aksi nyata modul beserta bentuk produk karya yang diunggah ke Google Drive",
   "deliverable": "format berkas (mis. PDF/PNG/JPG 1-2 halaman)",
   "rubric": {"c1": {"4":"..","3":"..","2":"..","1":".."}, "c2": {"4":"..","3":"..","2":"..","1":".."}, "c3": {"4":"..","3":"..","2":"..","1":".."}, "c4": {"4":"..","3":"..","2":"..","1":".."}}
 },
 "aiRubricNotes": "catatan 2-3 kalimat untuk asesor: konsep kunci wajib, indikator orisinalitas pemikiran siswa, dan miskonsepsi umum",
 "pretest": [ 10 soal: 7 pg lalu 3 pgk ],
 "finalTest": [ 30 soal: 24 pg lalu 6 pgk ]
}
KRITERIA RUBRIK (tulis deskriptor level "4","3","2","1" yang spesifik pada topik modul ini):
- reflection: c1=Pemahaman Konsep, c2=Keterkaitan Pengalaman Pribadi & Orisinalitas (bukan teks generik AI), c3=Kedalaman Muhasabah & Analisis Diri, c4=Rencana Tindak Lanjut & Bahasa Sendiri.
- independent: c1=Ketepatan Konsep & Dalil, c2=Penalaran Mandiri (Kata-Kata Sendiri), c3=Kelengkapan Data Observasi/Kasus Nyata, c4=Orisinalitas & Integritas Akademik.
- project: c1=Ketepatan Substansi Materi, c2=Kreativitas & Kebermanfaatan Karya, c3=Bukti Aksi Nyata & Refleksi Dampak, c4=Kerapian & Kejelasan Penyajian.

FORMAT SOAL:
- PG (4 opsi A-D, 1 kunci): {"type":"pg","text":"...","options":[{"id":"A","text":".."},{"id":"B","text":".."},{"id":"C","text":".."},{"id":"D","text":".."}],"answer":["B"],"explanation":"penjelasan mengapa kunci benar dan opsi lain kurang tepat","topic":"sub-topik"}
- PG Kompleks (5 opsi A-E, 2 atau 3 kunci): {"type":"pgk","text":"... (Pilih SEMUA jawaban yang benar!)","options":[{"id":"A","text":".."},{"id":"B","text":".."},{"id":"C","text":".."},{"id":"D","text":".."},{"id":"E","text":".."}],"answer":["A","C","E"],"explanation":"penjelasan tiap kunci benar","topic":"sub-topik"}
WAJIB:
- pretest TEPAT 10 soal (7 pg + 3 pgk). finalTest TEPAT 30 soal (24 pg + 6 pgk).
- Tidak boleh ada teks soal yang sama/duplikat, dan dilarang memakai opsi 'Semua jawaban benar' atau 'Semua salah'.
- Sebarkan kunci jawaban PG merata di antara A, B, C, D (jangan ada satu huruf melebihi 9 kali pada finalTest atau 3 kali pada pretest)."""

def letters(n):
    return "ABCDE"[:n]

def validate(m, d):
    errs = []
    def need(cond, msg):
        if not cond:
            errs.append(msg)
    if not isinstance(d, dict):
        return ["root bukan objek JSON"]
    for k in ["objectives", "materialHtml", "reflection", "independent", "project", "aiRubricNotes", "pretest", "finalTest"]:
        need(k in d, "kunci hilang: " + k)
    if errs:
        return errs
    need(isinstance(d["objectives"], list) and 3 <= len(d["objectives"]) <= 6, "objectives harus 3-6 butir")
    mat = d["materialHtml"]
    words = len(re.sub(r"<[^>]+>", " ", mat).split())
    need(words >= 680, f"materialHtml terlalu pendek ({words} kata, minimal 680)")
    need("<table" in mat, "materialHtml wajib memuat minimal satu <table>")
    for sec in ("reflection", "independent"):
        s = d[sec]
        need(isinstance(s.get("prompt"), str) and len(s["prompt"]) > 40, f"{sec}.prompt pendek")
        need(isinstance(s.get("minWords"), int), f"{sec}.minWords harus integer")
    need(isinstance(d["reflection"].get("guidingQuestions"), list) and len(d["reflection"]["guidingQuestions"]) >= 3, "reflection.guidingQuestions min 3")
    need(isinstance(d["independent"].get("steps"), list) and len(d["independent"]["steps"]) >= 3, "independent.steps min 3")
    need(isinstance(d["project"].get("prompt"), str) and len(d["project"]["prompt"]) > 40, "project.prompt pendek")
    need(isinstance(d["project"].get("deliverable"), str) and d["project"]["deliverable"], "project.deliverable kosong")
    for sec in ("reflection", "independent", "project"):
        rb = d[sec].get("rubric", {})
        for c in ("c1", "c2", "c3", "c4"):
            lv = rb.get(c, {})
            for L in ("4", "3", "2", "1"):
                need(isinstance(lv.get(L), str) and len(lv.get(L, "")) > 10, f"{sec}.rubric.{c}.{L} kosong")
    def check_qs(name, qs, npg, npgk):
        need(isinstance(qs, list) and len(qs) == npg + npgk, f"{name}: jumlah soal harus {npg+npgk}, ada {len(qs) if isinstance(qs, list) else 'invalid'}")
        if not isinstance(qs, list):
            return
        pg = [q for q in qs if q.get("type") == "pg"]
        pgk = [q for q in qs if q.get("type") == "pgk"]
        need(len(pg) == npg and len(pgk) == npgk, f"{name}: komposisi harus {npg} pg + {npgk} pgk (ada {len(pg)} pg, {len(pgk)} pgk)")
        counts = {}
        texts = set()
        for i, q in enumerate(qs, 1):
            t = q.get("type")
            exp_n = 4 if t == "pg" else 5
            opts = q.get("options", [])
            ids = [o.get("id") for o in opts if isinstance(o, dict)]
            need(isinstance(q.get("text"), str) and len(q["text"]) > 12, f"{name} no.{i}: text pendek")
            need(ids == list(letters(exp_n)), f"{name} no.{i}: opsi harus {letters(exp_n)}")
            need(all(isinstance(o.get("text"), str) and o["text"].strip() for o in opts if isinstance(o, dict)), f"{name} no.{i}: teks opsi kosong")
            ans = q.get("answer", [])
            need(isinstance(ans, list) and all(a in ids for a in ans), f"{name} no.{i}: answer invalid")
            if t == "pg":
                need(len(ans) == 1, f"{name} no.{i}: pg harus 1 kunci")
                if len(ans) == 1:
                    counts[ans[0]] = counts.get(ans[0], 0) + 1
            elif t == "pgk":
                need(len(ans) in (2, 3), f"{name} no.{i}: pgk harus 2-3 kunci")
            else:
                errs.append(f"{name} no.{i}: type harus pg/pgk")
            need(isinstance(q.get("explanation"), str) and len(q["explanation"]) > 12, f"{name} no.{i}: explanation pendek")
            need(isinstance(q.get("topic"), str) and q["topic"].strip(), f"{name} no.{i}: topic kosong")
            tx = (q.get("text") or "").strip().lower()
            need(tx not in texts, f"{name} no.{i}: duplikat")
            texts.add(tx)
            low = " ".join(o.get("text", "").lower() for o in opts if isinstance(o, dict))
            need("semua jawaban benar" not in low and "semua benar" not in low and "semua salah" not in low, f"{name} no.{i}: opsi semua benar/salah dilarang")
        if npg > 0 and counts:
            mx = max(counts.values())
            need(mx <= max(3, int(npg * 0.42)), f"{name}: distribusi kunci pg menumpuk ({counts}); sebarkan A-D")
    check_qs("pretest", d["pretest"], 7, 3)
    check_qs("finalTest", d["finalTest"], 24, 6)
    if isinstance(d["pretest"], list) and isinstance(d["finalTest"], list):
        a = {q.get("text", "").strip().lower() for q in d["pretest"]}
        b = {q.get("text", "").strip().lower() for q in d["finalTest"]}
        need(not (a & b), "ada soal pretest identik dengan finalTest")
    return errs

def author_prompt(m):
    subj = 'Akidah Akhlak' if m['course'].startswith('AA') else 'Fikih'
    kls = CLS[m['course'][2:]]
    sem_lbl = 'Ganjil' if m['sem'] == 1 else 'Genap'
    return f"""Anda adalah Guru PAI Senior Madrasah Aliyah & Penulis Buku Teks Akidah Akhlak / Fikih.
TUGAS: Susun konten lengkap modul berikut dan langsung tulis menggunakan tool `write_file` (Overwrite=true) sebagai JSON UTF-8 valid ke path:
{RAW}\\{m['id']}.json

MODUL: {m['id']} — {m['title']}
Mata Pelajaran: {subj} Kelas {kls} (Semester {sem_lbl}, Urutan Modul {m['order']})
Elemen CP: {m['cp']} | Rujukan Buku: {m['book']}
CAKUPAN MATERI WAJIB:
{m['scope']}

{CONTEXT}

{SCHEMA_TEXT}

INSTRUKSI EKSEKUSI CEPAT & AKURAT:
1. TIDAK PERLU memanggil `search_web` atau `read_file` sebelum menulis; susun langsung dengan cermat sesuai akidah Ahlussunnah wal Jama'ah dan fikih mazhab Syafi'i.
2. Pastikan kutipan dalil (nama surah & nomor ayat, perawi hadis, angka nisab/kadar/rukun) 100% akurat.
3. Hitung dengan teliti sebelum `write_file`: `pretest` = tepat 7 `pg` + 3 `pgk` (total 10), `finalTest` = tepat 24 `pg` + 6 `pgk` (total 30), kunci jawaban PG tersebar seimbang A/B/C/D, dan setiap kunci jawaban sudah Anda periksa kebenarannya terhadap teks opsi.
4. Setelah `write_file` berhasil, langsung panggil `finish` dengan ringkasan singkat `"OK {m['id']}"`."""

def fix_prompt(m, errors):
    return f"""Baca dan perbaiki file JSON modul {m['id']} di path:
{RAW}\\{m['id']}.json
Masalah validasi yang wajib diperbaiki:
""" + "\n".join("- " + e for e in errors) + """
Simpan kembali dengan `write_file` (Overwrite=true), lalu panggil `finish` dengan `"FIXED"`."""

def qa_prompt(m, blind_qs):
    lines = []
    for q in blind_qs:
        lines.append(f"[{q['qid']}] ({'PG 1 kunci' if q['type']=='pg' else 'PGK 2-3 kunci'}) {q['text']}")
        for o in q["options"]:
            lines.append(f"  {o['id']}. {o['text']}")
    qtext = "\n".join(lines)
    return f"""Anda adalah Penelaah Independen Soal PAI Madrasah Aliyah (Ahlussunnah wal Jama'ah & Mazhab Syafi'i) untuk modul "{m['title']}".
JANGAN membaca file lokal apa pun! Jawablah ke-40 soal berikut secara mandiri, dan tandai `flag=true` hanya bila soal tersebut jelas salah konsep atau mustahil dijawab karena tidak ada opsi benar.
{qtext}

Kembalikan array JSON berisi 40 item {{"qid":"...","answer":["..."],"flag":false,"note":""}}."""

QA_SCHEMA = {
    "type": "array",
    "items": {
        "type": "object",
        "properties": {
            "qid": {"type": "string"},
            "answer": {"type": "array", "items": {"type": "string"}},
            "flag": {"type": "boolean"},
            "note": {"type": "string"}
        },
        "required": ["qid", "answer", "flag"]
    }
}

ARB_SCHEMA = {
    "type": "array",
    "items": {
        "type": "object",
        "properties": {
            "qid": {"type": "string"},
            "action": {"type": "string"},
            "text": {"type": "string"},
            "options": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {"id": {"type": "string"}, "text": {"type": "string"}},
                    "required": ["id", "text"]
                }
            },
            "answer": {"type": "array", "items": {"type": "string"}},
            "explanation": {"type": "string"}
        },
        "required": ["qid", "action", "answer"]
    }
}

def arbiter_prompt(m, disputes):
    blocks = []
    for d in disputes:
        q = d["q"]
        opts = "\n".join(f"  {o['id']}. {o['text']}" for o in q["options"])
        blocks.append(
            f"[{q['qid']}] ({q['type']}) {q['text']}\n{opts}\n"
            f"  Kunci Penulis: {q['answer']} | Pembahasan: {q['explanation']}\n"
            f"  Penjawab Independen: {d['solver']['answer']} (flag={d['solver'].get('flag')}, note={d['solver'].get('note','')})"
        )
    return (
        f"Anda adalah Arbiter Akademik PAI Madrasah Aliyah untuk modul '{m['title']}'. "
        "Putuskan kunci yang paling tepat secara keilmuan (Aswaja & Mazhab Syafi'i).\n"
        "- Pilih `action: 'keep'` bila kunci penulis sudah benar dan soal jelas (kosongkan text/options, isi answer = kunci penulis).\n"
        "- Pilih `action: 'fix'` bila kunci penulis keliru atau soal ambigu; berikan `text`, `options` lengkap (A-D untuk pg, A-E untuk pgk), `answer` (1 kunci untuk pg, 2-3 kunci untuk pgk), dan `explanation` perbaikan.\n\n"
        + "\n\n".join(blocks)
    )

def load_json(p):
    with open(p, "r", encoding="utf-8") as f:
        return json.load(f)

async def process(m):
    mid = m["id"]
    final_path = os.path.join(FINAL, mid + ".json")
    raw_path = os.path.join(RAW, mid + ".json")

    # Idempotent: skip if already validated and saved in FINAL
    if os.path.exists(final_path):
        try:
            existing = load_json(final_path)
            if not validate(m, existing):
                return {"id": mid, "ok": True, "cached": True, "words": len(re.sub(r"<[^>]+>", " ", existing["materialHtml"]).split())}
        except Exception:
            pass

    try:
        await agent(author_prompt(m), schema={"type": "string"}, role=f"Penulis {mid}", model="flash")
        data = None
        errs = []
        for attempt in range(3):
            try:
                data = load_json(raw_path)
                errs = validate(m, data)
            except Exception as e:
                data = None
                errs = ["File JSON belum valid: " + str(e)[:200]]
            if not errs:
                break
            log(f"{mid}: perbaikan struktur #{attempt+1}: {errs[:3]}")
            await agent(fix_prompt(m, errs[:20]), schema={"type": "string"}, role=f"Fix {mid}", model="flash")

        if errs:
            return {"id": mid, "ok": False, "errors": errs[:8]}

        for i, q in enumerate(data["pretest"], 1):
            q["qid"] = f"{mid}-P{i:02d}"
        for i, q in enumerate(data["finalTest"], 1):
            q["qid"] = f"{mid}-T{i:02d}"

        allq = data["pretest"] + data["finalTest"]
        blind = [{"qid": q["qid"], "type": q["type"], "text": q["text"], "options": q["options"]} for q in allq]
        sol = await agent(qa_prompt(m, blind), schema=QA_SCHEMA, role=f"QA {mid}", model="flash")
        solmap = {s["qid"]: s for s in sol}
        disputes = []
        for q in allq:
            s = solmap.get(q["qid"])
            if s is None or sorted(s.get("answer", [])) != sorted(q["answer"]) or s.get("flag"):
                disputes.append({"q": q, "solver": s or {"answer": [], "flag": True, "note": "missing"}})

        fixed = 0
        if disputes:
            dec = await agent(arbiter_prompt(m, disputes), schema=ARB_SCHEMA, role=f"Arbiter {mid}", model="flash")
            decmap = {x["qid"]: x for x in dec}
            for q in allq:
                x = decmap.get(q["qid"])
                if x and x.get("action") == "fix":
                    exp_n = 4 if q["type"] == "pg" else 5
                    opts = x.get("options") or q["options"]
                    ids = [o["id"] for o in opts]
                    ans = x.get("answer") or []
                    if ids == list(letters(exp_n)) and all(a in ids for a in ans) and (len(ans) == 1 if q["type"] == "pg" else len(ans) in (2, 3)):
                        if x.get("text"):
                            q["text"] = x["text"]
                        q["options"] = opts
                        q["answer"] = ans
                        if x.get("explanation"):
                            q["explanation"] = x["explanation"]
                        q["qaFixed"] = True
                        fixed += 1

        data["qa"] = {"disputed": len(disputes), "fixed": fixed}
        data["meta"] = {k: m[k] for k in ("id", "course", "sem", "order", "title", "cp", "book")}
        with open(final_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        words = len(re.sub(r"<[^>]+>", " ", data["materialHtml"]).split())
        log(f"{mid}: SELESAI ({words} kata, QA sengketa={len(disputes)}, diperbaiki={fixed})")
        return {"id": mid, "ok": True, "words": words, "disputed": len(disputes), "fixed": fixed}
    except Exception as e:
        return {"id": mid, "ok": False, "errors": [str(e)[:260]]}

only = args.get("only") if isinstance(args, dict) else None
todo = [m for m in MODULES if (not only or m["id"] in only)]

# Jalankan dalam gelombang kecil (4 modul per gelombang) agar bebas rate-limit 429
import asyncio
WAVES = [todo[i:i+4] for i in range(0, len(todo), 4)]
all_results = []
for wi, wave in enumerate(WAVES, 1):
    phase(f"Gelombang {wi}/{len(WAVES)} ({len(wave)} modul)")
    res = await parallel(wave, lambda m: process(m))
    all_results.extend(res)
    if wi < len(WAVES):
        await asyncio.sleep(2)

# Jika ada yang gagal karena glitch jaringan sementara, ulangi sekali
failed_ids = {r["id"] for r in all_results if not r.get("ok")}
if failed_ids:
    phase(f"Retry {len(failed_ids)} modul")
    retry_mods = [m for m in todo if m["id"] in failed_ids]
    retry_res = await parallel(retry_mods, lambda m: process(m))
    rmap = {r["id"]: r for r in retry_res}
    all_results = [rmap.get(r["id"], r) for r in all_results]

phase("Ringkasan Akhir")
ok = [r for r in all_results if r.get("ok")]
bad = [r for r in all_results if not r.get("ok")]
print(json.dumps({"ok_count": len(ok), "bad_count": len(bad), "bad": bad, "stats": ok}, ensure_ascii=False))
