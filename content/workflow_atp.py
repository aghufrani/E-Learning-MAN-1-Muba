import json, os, re, asyncio

BASE = r"C:\Users\Azzam\.gemini\antigravity\scratch\lms-mapel-ai\content"
RAW = os.path.join(BASE, "raw_atp")
FINAL = os.path.join(BASE, "final_atp")
os.makedirs(RAW, exist_ok=True)
os.makedirs(FINAL, exist_ok=True)

CLS = {'10': 'X', '11': 'XI', '12': 'XII'}

CONTEXT = """KONTEKS MADRASAH (gunakan untuk contoh kontekstual, JANGAN memakai nama siswa/guru nyata):
MAN 1 Musi Banyuasin, Sekayu, Kab. Musi Banyuasin, Sumatera Selatan (Jl. Kol. Wahid Udin No. 570; NPSN 10648929; Akreditasi A).
Motto: Madrasah Maju, Bermutu, Mendunia. Program khas: Tahfidz Qur'an, salat Duha & Zuhur berjamaah, infak pagi, literasi, kelas Digital, budaya 5S.
Rujukan: ATP resmi guru MAN 1 Muba, Buku Teks Erlangga Kurikulum Merdeka, Kepdirjen Pendis No. 3211/2022, KMA No. 450/2024 jo. KMA No. 1503/2025."""

# 29 Modul Baru/Revisi agar seluruh 37 Modul 100% sesuai ATP Guru
MODULES = [
 # --- FIKIH KELAS 10 SMT 1 (sisanya: M03, M04, M05) ---
 dict(id="FK10-M03", course="FK10", sem=1, order=3,
      title="Zakat, Infak, Sedekah, Pengelolaan & Undang-Undangnya di Indonesia",
      cp="Fikih Ibadah & Sosial (Fase E - SMT 1)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: menganalisis dan mengomunikasikan ketentuan Zakat, infak, sedekah, dan pengelolaannya serta undang-undangnya di Indonesia agar menumbuhkan rasa peduli kepada kaum lemah serta mempunyai sikap sosial toleransi. Cakupan: pengertian/dalil/perbedaan zakat fitrah, zakat mal (nisab emas 85 gr, perak 595 gr, perniagaan 2,5%, pertanian 5%/10%, peternakan, rikaz 20%, profesi), infak, dan sedekah; 8 asnaf mustahik (QS. At-Taubah:60); UU No. 23 Tahun 2011 tentang Pengelolaan Zakat (BAZNAS, LAZ, UPZ, zakat produktif, transparansi)."),
 dict(id="FK10-M04", course="FK10", sem=1, order=4,
      title="Wakaf, Hibah, Hadiah, Pengelolaan & Undang-Undangnya di Indonesia",
      cp="Fikih Sosial (Fase E - SMT 1)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: menganalisis dan mengomunikasikan ketentuan wakaf, hibah, hadiah dan pengelolaannya serta undang-undangnya di Indonesia agar meningkatkan sikap kepedulian sosial dan suka membantu orang lain. Cakupan: pengertian, dalil, rukun, syarat, dan perbedaan wakaf (wakif, nazhir, mauquf, mauquf 'alaih, sighat, ikrar wakaf, wakaf produktif & wakaf uang), hibah (larangan mencabut hibah kecuali orang tua kepada anak), hadiah (perbedaan hadiah vs risywah/suap); UU No. 41 Tahun 2004 tentang Wakaf dan peran Badan Wakaf Indonesia (BWI)."),
 dict(id="FK10-M05", course="FK10", sem=1, order=5,
      title="Ketentuan Kurban dan Akikah sebagai Wujud Syukur kepada Allah",
      cp="Fikih Ibadah (Fase E - SMT 1)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: menganalisis dan mengomunikasikan ketentuan kurban dan akikah agar memiliki kesadaran dan ketaatan sebagai wujud syukur kepada Allah. Cakupan: pengertian, dalil (QS. Al-Kautsar:1-3, hadis kurban & akikah), hukum (sunnah muakkadah / wajib bila nadzar), syarat & umur hewan (kambing/domba, sapi/kerbau, unta), syarat bebas cacat, waktu penyembelihan kurban (10-13 Dzulhijjah / hari tasyrik), tata cara penyembelihan & pembagian daging kurban; ketentuan akikah (2 kambing anak laki-laki, 1 kambing anak perempuan, hari ke-7, mencukur rambut & memberi nama baik, pembagian daging masak); hikmah tasyri'."),
 # --- FIKIH KELAS 10 SMT 2 (M07 - M11) ---
 dict(id="FK10-M07", course="FK10", sem=2, order=1,
      title="Akad, Ihyaul Mawat, Jual Beli, Khiyar, Salam, Hajr, dan Riba",
      cp="Fikih Muamalah (Fase E - SMT 2)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: menerapkan konsep dan ketentuan Akad, ihyaaul mawaat, jual beli, khiyaar, salam, hajr dan riba disertai analisis dalil dan istidlalnya agar menumbuhkan sikap jujur, amanah dan tanggung jawab. Cakupan: rukun/syarat akad; ihyaul mawat (membuka lahan mati yang tak bertuan & ketentuan hukumnya); rukun/syarat jual beli dan jual beli terlarang; khiyar (majlis, syarat, 'aib); jual beli salam (pesanan dengan pembayaran di muka & spesifikasi jelas); hajr (pembatasan kewenangan bertasharruf harta bagi anak kecil, orang gila, safih/pemboros, pailit); riba (fadhl, nasi'ah, qardh, yad) beserta dalil pengharamannya (QS. Al-Baqarah:275)."),
 dict(id="FK10-M08", course="FK10", sem=2, order=2,
      title="Kerja Sama Pertanian dalam Islam: Musaqah, Muzara'ah, dan Mukhabarah",
      cp="Fikih Muamalah (Fase E - SMT 2)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: menganalisis dan mengomunikasikan tentang musaqah, muzara'ah, dan mukhabarah disertai analisis dalil dan istidlalnya agar menumbuhkan sikap jujur, amanah, tanggung jawab, dan tolong menolong. Cakupan: pengertian, dalil (hadis praktik Khaibar), rukun, syarat, hak/kewajiban, serta perbedaan tegas antara musaqah (perawatan kebun/tanaman keras seperti sawit/karet/kurma dengan bagi hasil), muzara'ah (kerja sama pengolahan lahan pertanian di mana benih berasal dari pemilik lahan), dan mukhabarah (benih berasal dari penggarap); relevansi di daerah agraris/perkebunan Musi Banyuasin."),
 dict(id="FK10-M09", course="FK10", sem=2, order=3,
      title="Mudlarabah, Murabahah, Qiradl, Syirkah, dan Syuf'ah",
      cp="Fikih Muamalah (Fase E - SMT 2)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: menganalisis mudlarabah, murabahah, qiradl, syirkah, dan syuf'ah disertai analisis dalil dan istidlalnya agar menumbuhkan sikap jujur, amanah, tanggung jawab, dan toleransi. Cakupan: mudlarabah & qiradl (kerja sama shahibul mal dan mudharib, pembagian nisbah untung & risiko kerugian, mudharabah muthlaqah vs muqayyadah); murabahah (jual beli dengan transparansi harga pokok + margin keuntungan disepakati); syirkah (inan, abdan, wujuh, mufawadhah, amlak vs uqud); syuf'ah (hak beli paksa/prioritas bagi mitra kepemilikan bersama atas tanah/properti yang dijual ke pihak luar untuk mencegah mudharat)."),
 dict(id="FK10-M10", course="FK10", sem=2, order=4,
      title="Wakalah, Shulhu, Dlaman, Kafalah, Wadiah, dan Rahn",
      cp="Fikih Muamalah (Fase E - SMT 2)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: mengomunikasikan wakalah, shulhu, dlaman, kafalah, wadiah dan rahn disertai analisis dalil dan istidlalnya agar menumbuhkan sikap jujur, amanah, tanggung jawab, dan toleransi. Cakupan: wakalah (perwakilan/kuasa); shulhu (perdamaian sengketa secara damai); dlaman & kafalah (penanggungan utang/harta dan penjaminan diri/kewajiban); wadiah (titipan murni: wadiah yad al-amanah vs yad adh-dhamanah); rahn (gadai syariah: rahin, murtahin, marhun, marhun bih, larangan memanfaatkan barang gadai secara ribawi)."),
 dict(id="FK10-M11", course="FK10", sem=2, order=5,
      title="Bank Syariah & Konvensional, Asuransi Syariah, Pinjaman Online, dan Transaksi Online",
      cp="Fikih Muamalah Kontemporer (Fase E - SMT 2)", book="Erlangga Fikih MA Kelas X",
      scope="ATP: menganalisis bank syariah dan konvensional, asuransi syariah, pinjaman online, dan transaksi online disertai analisis dalil dan istidlalnya agar tumbuh sikap jujur, amanah, dan tanggung jawab. Cakupan: perbedaan prinsip & operasional bank syariah (bagi hasil, akad wadiah/mudharabah/murabahah, DPS/DSN-MUI) vs bank konvensional (bunga); asuransi syariah/takaful (tolong-menolong/ta'awun, dana tabarru', bebas gharar-maysir-riba); pinjaman online (pinjol ilegal berbunga mencekik & teror vs fintech syariah terdaftar OJK); transaksi online/e-commerce, COD, dropship ditinjau fikih muamalah."),

 # --- AKIDAH AKHLAK KELAS 10 (sisanya: M02, M03, M04 SMT 1; M06, M07, M08 SMT 2) ---
 dict(id="AA10-M02", course="AA10", sem=1, order=2,
      title="16 Asmaul Husna Pilihan dan Pengamalannya",
      cp="Akhlak / Akidah (Fase E - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas X",
      scope="ATP: menganalisis 16 asma al-husna secara lengkap: al-Karim (Maha Mulia), al-Mu'min (Maha Pemberi Keamanan), al-Wakil (Maha Pemelihara), al-Matiin (Maha Kokoh), al-Jaami' (Maha Mengumpulkan), al-Hafiz (Maha Memelihara/Menjaga), al-Rofi' (Maha Meninggikan Derajat), al-Wahhab (Maha Pemberi Karunia), al-Rakib (Maha Mengawasi), al-Mubdi' (Maha Memulai Penciptaan), al-Muhyi (Maha Menghidupkan), al-Hayyu (Maha Hidup), al-Qayyum (Maha Berdiri Sendiri/Mengurus Makhluk), al-Akhir (Maha Akhir), al-Mujib (Maha Mengabulkan Doa), dan al-Awwal (Maha Awal). Sertakan makna, dalil, tabel ringkasan ke-16 nama, dan contoh perilaku siswa."),
 dict(id="AA10-M03", course="AA10", sem=1, order=3,
      title="Akhlak Terpuji: Hikmah, 'Iffah, Syaja'ah, dan 'Adalah",
      cp="Akhlak (Fase E - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas X",
      scope="ATP: menganalisis akhlak terpuji (hikmah, iffah, syajaah, dan 'adalah) sehingga terbentuk pribadi yang memiliki kesalehan individual dan sosial dalam kehidupan berbangsa dan bernegara. Cakupan: pengertian, dalil, keutamaan, dan penerapan empat induk keutamaan akhlak (ummahat al-fadhail menurut Imam Al-Ghazali): Hikmah (kebijaksanaan mengambil keputusan), 'Iffah (menjaga kehormatan dan kesucian diri dari syahwat/hal haram), Syaja'ah (keberanian yang terukur membela kebenaran bukan nekat/tahawwur), dan 'Adalah (keadilan proporsional)."),
 dict(id="AA10-M04", course="AA10", sem=1, order=4,
      title="Adab Berbakti kepada Orang Tua (Birrul Walidain) dan Menghormati Guru",
      cp="Adab (Fase E - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas X",
      scope="ATP: membiasakan dan mengevaluasi adab berbakti kepada orang tua dan guru berdasarkan dalil dalam konteks kehidupan global sehingga terbentuk pribadi peduli dan santun. Cakupan: dalil birrul walidain (QS. Al-Isra':23-24, QS. Luqman:14-15, hadis ridha Allah pada ridha orang tua), bentuk bakti saat orang tua masih hidup dan setelah wafat, bahaya uququl walidain; adab kepada guru (ketawadhuan penuntut ilmu, menjaga lisan di kelas & media sosial, mendoakan guru, mencari keberkahan ilmu)."),
 dict(id="AA10-M06", course="AA10", sem=2, order=2,
      title="Menghindari Akhlak Tercela melalui Tazkiyatun Nufus (Mujahadah & Riyadlah)",
      cp="Akhlak (Fase E - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas X",
      scope="ATP: menghindari akhlak tercela (hubbud dunya, hasad, ujub, sombong, riya dan sifat turunannya, serta syahwat, ghadab, licik, tamak, zhalim, dan diskriminatif) melalui tazkiyatun nufus dengan cara mujahadah dan riyadlah. Cakupan: pengertian/ciri/bahaya penyakit hati (hubbud dunya, hasad, ujub, takabur, riya/sum'ah), pengendalian nafsu syahwat dan ghadab, menghindari sifat licik, tamak, zalim, dan diskriminatif; metode penyucian jiwa (tazkiyatun nufus): takhalli, tahalli, tajalli melalui mujahadah (bersungguh-sungguh melawan hawa nafsu) dan riyadlah (latihan spiritual teratur)."),
 dict(id="AA10-M07", course="AA10", sem=2, order=3,
      title="Adab Mengunjungi Orang Sakit (Iyadatul Maridh) di Era Global",
      cp="Adab (Fase E - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas X",
      scope="ATP: membiasakan dan mengevaluasi adab mengunjungi orang sakit berdasarkan dalil dalam konteks kehidupan global sehingga terbentuk pribadi peduli dan santun. Cakupan: dalil keutamaan menjenguk orang sakit (hak muslim atas muslim lainnya - HR. Bukhari Muslim, didoakan 70.000 malaikat), adab sebelum dan saat menjenguk (memilih waktu tepat, tidak terlalu lama, menjaga ketenangan/protokol kesehatan, mendoakan kesembuhan 'La ba'sa thahurun insyaAllah', memberi ucapan optimis, tidak memfoto/mengunggah kondisi sakit pasien tanpa izin di medsos), serta adab ketika sakit menimpa diri sendiri."),
 dict(id="AA10-M08", course="AA10", sem=2, order=4,
      title="Kisah Keteladanan Nabi Luth a.s.: Kesabaran, Ketangguhan, dan Amar Ma'ruf Nahi Munkar",
      cp="Kisah Keteladanan (Fase E - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas X",
      scope="ATP: meneladani kisah Nabi Luth a.s. dalam kesabaran, ketangguhan dan keberanian menegakkan amar ma'ruf dan nahi munkar untuk menghadapi tantangan kehidupan hedonis, materialistis, dan sekuler di era global. Cakupan: riwayat dakwah Nabi Luth a.s. kepada kaum Sodom (QS. Hud:77-83, QS. Al-A'raf:80-84), tantangan berat termasuk penolakan dari lingkungan dan istrinya sendiri, keteguhan tauhid & keberanian menegakkan nilai moral, datangnya malaikat tamu dan azab Allah, serta ibrah ketangguhan moral pelajar madrasah di era globalisasi."),

 # --- AKIDAH AKHLAK KELAS 11 (SMT 1: M01-M05; SMT 2: M06-M09) ---
 dict(id="AA11-M01", course="AA11", sem=1, order=1,
      title="Sejarah Munculnya Ilmu Kalam dalam Islam",
      cp="Akidah (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menganalisis sejarah ilmu kalam sebagai upaya mewujudkan sikap toleran dan memegang teguh akidah yang benar. Cakupan: pengertian ilmu kalam (bahasa/istilah) dan nama lain (ilmu tauhid, ushuluddin, aqaid, al-fiqh al-akbar); ruang lingkup pembahasan ilmu kalam; faktor internal (pemahaman ayat mutasyabihat, konflik politik pasca wafatnya Utsman bin Affan, Perang Jamal & Shiffin, peristiwa Tahkim/arbitrase) dan faktor eksternal (interaksi dengan filsafat Yunani, Persia, dan perdebatan lintas agama); hikmah bersikap toleran dan tidak mudah mengafirkan."),
 dict(id="AA11-M02", course="AA11", sem=1, order=2,
      title="Tokoh Utama dan Ajaran Pokok Aliran-Aliran Ilmu Kalam",
      cp="Akidah (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menganalisis tokoh utama dan ajaran pokok aliran-aliran ilmu kalam: Khawarij, Syiah, Murji'ah, Jabariyah, Qadariyah, Mu'tazilah, dan Ahlussunnah wal Jama'ah (Asy'ariyah dan Maturidiyah). Cakupan: perbandingan komprehensif tokoh pendiri, latar belakang, serta doktrin pokok masing-masing aliran terutama mengenai status pelaku dosa besar, iman & kufur, perbuatan manusia (takdir vs ikhtiar/kasb), sifat-sifat Allah, dan peran akal-wahyu; penguatan paham moderat Ahlussunnah wal Jama'ah."),
 dict(id="AA11-M03", course="AA11", sem=1, order=3,
      title="Menghindari 10 Akhlak Tercela & Dosa Besar Destruktif",
      cp="Akhlak (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menghindari akhlak tercela membunuh, liwat, LGBT, meminum khamar, judi, mencuri, durhaka kepada orang tua, meninggalkan salat, memakan harta anak yatim, dan korupsi. Cakupan: pengertian, dalil larangan Al-Qur'an/Hadis (QS. Al-Isra':33, QS. Al-Ma'idah:90, QS. Al-An'am:152, QS. An-Nisa':10, dll.), dampak destruktif terhadap agama-jiwa-akal-keturunan-harta (maqashid syariah), serta upaya pencegahan & taubat untuk ke-10 dosa besar tersebut (disampaikan secara santun, edukatif, objektif, tanpa ujaran kebencian)."),
 dict(id="AA11-M04", course="AA11", sem=1, order=4,
      title="Adab Berpakaian, Berhias, Perjalanan, Bertamu, dan Menerima Tamu",
      cp="Adab (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: membiasakan dan mengevaluasi adab berpakaian, berhias, perjalanan, bertamu, dan menerima tamu di era digital agar tidak terjebak pergaulan bebas, hedonis, dan materialis. Cakupan: ketentuan dan dalil adab berpakaian (menutup aurat, tidak transparan/ketat, tidak tasyabbuh/sombong - QS. Al-A'raf:26, QS. Al-Ahzab:59), adab berhias (kebersihan, larangan tabarruj berlebihan & mengubah ciptaan Allah), adab perjalanan/safar (niat baik, doa safar, menjaga salat), adab bertamu (minta izin & salam maksimal 3x, menjaga pandangan) dan adab memuliakan tamu (HR. Bukhari Muslim)."),
 dict(id="AA11-M05", course="AA11", sem=1, order=5,
      title="Kisah Keteladanan Fatimah Az-Zahra R.A. dan Uwais Al-Qarni",
      cp="Kisah Keteladanan (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menganalisis dan meneladani kisah Fatimah Az-Zahra R.A. dan Uwais Al-Qarni dalam kedermawanan, kesetiaan memegang prinsip, menegakkan amar makruf nahi munkar, dan harmoni kehidupan majemuk. Cakupan: biografi & keutamaan Sayyidah Fatimah Az-Zahra R.A. (putri Rasulullah Saw., gelar Al-Batul/Ummu Abiha, kesederhanaan rumah tangga bersama Ali r.a., kedermawanan, menjaga kehormatan & ketabahan); kisah Uwais Al-Qarni (tabi'in terkenal di langit, bakti luar biasa kepada ibunya yang sakit/uzur hingga rela tidak bertemu Nabi Saw. demi merawat ibu, kerendahan hati & doa mustajab)."),
 dict(id="AA11-M06", course="AA11", sem=2, order=1,
      title="Menghindari Akhlak Tercela: Israf, Tabdzir, dan Bakhil",
      cp="Akhlak (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menghindari akhlak tercela israf, tabdzir, dan bakhil sehingga terbentuk pribadi yang memiliki kesalehan individual dan sosial. Cakupan: pengertian, dalil (QS. Al-A'raf:31, QS. Al-Isra':26-27, QS. Ali 'Imran:180), perbedaan halus antara Israf (berlebihan dalam hal yang halal/mubah), Tabdzir (membelanjakan harta pada hal sia-sia/maksiat — saudara setan), dan Bakhil/Kikir (menahan harta dari kewajiban/kebaikan); contoh nyata gaya hidup konsumtif remaja (belanja impulsif/FOMO) vs pola hidup sederhana (qana'ah & dermawan)."),
 dict(id="AA11-M07", course="AA11", sem=2, order=2,
      title="Memahami Syariat, Tarekat, Hakikat, dan Makrifat dalam Tasawuf",
      cp="Akhlak / Tasawuf (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menganalisis syariat, tarekat, hakikat, dan makrifat sehingga terbentuk pribadi yang memiliki kesalehan individual dan sosial. Cakupan: pengertian, dalil, dan analogi keterpaduan keempat jenjang tasawuf: Syariat (hukum lahiriah/ibadah sebagai fondasi wajib), Tarekat (jalan/metode latihan spiritual dan dzikir menuju kedekatan kepada Allah), Hakikat (esensi batiniah/kebenaran di balik amal), dan Makrifat (pengenalan mendalam kepada Allah dengan mata hati); penegasan bahwa hakikat/makrifat TIDAK PERNAH menggugurkan kewajiban syariat."),
 dict(id="AA11-M08", course="AA11", sem=2, order=3,
      title="Inti Ajaran Tasawuf 4 Tokoh Besar Islam",
      cp="Akhlak / Tasawuf (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menganalisis inti ajaran tasawuf menurut 4 tokoh utama: Imam Junaid Al-Bagdadi (tasawuf sunni moderat, konsep tauhid, fana', dan keselarasan tasawuf dengan Al-Qur'an-Sunnah), Rabi'ah Al-Adawiyah (konsep Al-Mahabbah / cinta tulus kepada Allah bukan semata takut neraka atau harap surga), Imam Al-Ghazali (tasawuf akhlaqi dalam Ihya' Ulumiddin, tazkiyatun nafs, integrasi fikih dan tasawuf), dan Syekh Abdul Qadir Al-Jailani (pendiri Tarekat Qadiriyah, konsep futuh/keterbukaan hati, dzikir, kedermawanan, dan istiqamah syariat)."),
 dict(id="AA11-M09", course="AA11", sem=2, order=4,
      title="Kisah Keteladanan Abdurrahman bin Auf R.A. dan Abu Dzar Al-Ghifari R.A.",
      cp="Kisah Keteladanan (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XI",
      scope="ATP: menganalisis dan meneladani kisah Abdurrahman bin Auf dan Abu Dzar Al-Ghifari R.A. dalam kedermawanan, kesetiaan memegang prinsip, dan amar ma'ruf nahi munkar. Cakupan: Abdurrahman bin Auf R.A. (salah satu dari 10 sahabat dijamin surga, etos kerja mandiri 'tunjukkan aku pasar', konglomerat dermawan penyumbang terbesar perjuangan Islam & fakir miskin); Abu Dzar Al-Ghifari R.A. (sahabat zuhud, jujur dan berani menyuarakan kebenaran/kritik sosial membela kaum lemah, hidup sederhana tanpa menimbun harta)."),

 # --- AKIDAH AKHLAK KELAS 12 (sisanya: M03, M04, M05 SMT 1; M07, M08, M09 SMT 2) ---
 dict(id="AA12-M03", course="AA12", sem=1, order=3,
      title="Menghindari Akhlak Tercela: Nifaq, Keras Hati (Qaswatul Qalb), dan Ghadlab",
      cp="Akhlak (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XII",
      scope="ATP: menghindari akhlak tercela nifaq, keras hati, dan ghadlab (pemarah) sehingga terbentuk pribadi saleh individual dan sosial. Cakupan: Nifaq (nifaq i'tiqadi vs nifaq amali; 3 tanda orang munafik HR. Bukhari Muslim: dusta, ingkar janji, khianat); Keras Hati/Qaswatul Qalb (QS. Al-Baqarah:74, penyebab hati membatu, cara melembutkan hati dengan dzikir, tadabbur Al-Qur'an, menyantuni yatim); Ghadlab/Pemarah (bahaya marah, hadis 'La taghdhab', teknik pengendalian emosi Islami dan keutamaan menahan amarah QS. Ali 'Imran:134)."),
 dict(id="AA12-M04", course="AA12", sem=1, order=4,
      title="Adab Bergaul dengan Sebaya, Lebih Tua, Lebih Muda, dan Lawan Jenis di Era Digital",
      cp="Adab (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XII",
      scope="ATP: membiasakan dan mengevaluasi adab bergaul dengan sebaya, yang lebih tua, yang lebih muda, dan lawan jenis di era digital agar tidak terjebak pergaulan bebas, hedonis, dan materialis. Cakupan: adab bergaul dengan teman sebaya (saling menasihati, solidaritas positif, menjauhi perundungan), adab kepada yang lebih tua (hormat, tutur kata lembut, mendahulukan - HR. Tirmidzi), adab kepada yang lebih muda (kasih sayang, memberi teladan), serta adab bergaul dengan lawan jenis (menjaga pandangan/ghadhdhul bashar QS. An-Nur:30-31, menjaga batasan khalwat/ikhtilat baik luring maupun chat/media sosial)."),
 dict(id="AA12-M05", course="AA12", sem=1, order=5,
      title="Kisah Kesufian Empat Imam Mazhab (Hanafi, Malik, Asy-Syafi'i, Ahmad bin Hambal)",
      cp="Kisah Keteladanan (Fase F - SMT 1)", book="Erlangga Akidah Akhlak MA Kelas XII",
      scope="ATP: menganalisis dan meneladani kisah kesufian Imam Abu Hanifah, Imam Malik bin Anas, Imam Muhammad bin Idris Asy-Syafi'i, dan Imam Ahmad bin Hambal sebagai inspirasi menghadapi kebinekaan global. Cakupan: sisi kezuhudan, wara', ketekunan ibadah, kejujuran berdagang Imam Abu Hanifah; takzim kepada hadis Nabi & ketegasan prinsip Imam Malik; semangat rihlah ilmiah, tawadhu', dan syair hikmah Imam Asy-Syafi'i; kesabaran luar biasa menghadapi ujian mihnah & kerendahan hati Imam Ahmad bin Hambal; teladan saling menghormati antar-imam meski berbeda ijtihad."),
 dict(id="AA12-M07", course="AA12", sem=2, order=2,
      title="Akhlak Terpuji: Kerja Keras, Kolaboratif, Fastabiq al-Khairat, Optimis, Dinamis, Kreatif, Inovatif & Etika Organisasi",
      cp="Akhlak & Adab (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XII",
      scope="ATP: menganalisis akhlak terpuji bekerja keras, kolaboratif, fastabiq al-khairat, optimis, dinamis, kreatif, inovatif, serta etika dalam berorganisasi dan bekerja. Cakupan: dalil dan makna kerja keras (QS. At-Taubah:105), kolaboratif/ta'awun (QS. Al-Ma'idah:2), berlomba dalam kebaikan/fastabiqul khairat (QS. Al-Baqarah:148), optimis (raja'/husnuzhan), dinamis (progresif menjemput perubahan QS. Ar-Ra'd:11), kreatif & inovatif; etika Islami dalam berorganisasi (OSIS/ekstrakurikuler/dunia kerja): amanah, syura/musyawarah, profesional/itqan, disiplin, dan bebas korupsi."),
 dict(id="AA12-M08", course="AA12", sem=2, order=3,
      title="Menghindari Akhlak Tercela: Fitnah, Berita Bohong (Hoaks), Namimah, Tajassus, dan Ghibah",
      cp="Akhlak (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XII",
      scope="ATP: menghindari akhlak tercela fitnah, berita bohong (hoaks), namimah, tajassus, dan ghibah sehingga terbentuk kesalehan individual dan sosial. Cakupan: pengertian, perbedaan, dalil larangan (QS. Al-Hujurat:6 & 12, QS. Al-Baqarah:191, hadis larangan namimah/adu domba & ghibah), bahaya memfitnah, menyebarkan berita bohong/hoaks tanpa tabayyun, namimah (mengadu domba), tajassus (memata-matai/mencari aib orang lain termasuk di media sosial), dan ghibah (menggunjing); strategi literasi digital Islami & menjaga lisan/jari."),
 dict(id="AA12-M09", course="AA12", sem=2, order=4,
      title="Kisah Keteladanan Kyai Khalil al-Bangkalani, Kyai Hasyim Asy'ari, dan Kyai Ahmad Dahlan",
      cp="Kisah Keteladanan (Fase F - SMT 2)", book="Erlangga Akidah Akhlak MA Kelas XII",
      scope="ATP: menganalisis dan meneladani kisah dan sifat positif Syaikhona KH. Muhammad Kholil al-Bangkalani, Hadratussyaikh KH. Hasyim Asy'ari, dan KH. Ahmad Dahlan dalam kedermawanan, kesetiaan memegang prinsip, amar ma'ruf nahi munkar, serta menjaga harmoni kebinekaan. Cakupan: peran Syaikhona Kholil Bangkalan sebagai guru para ulama Nusantara; perjuangan KH. Hasyim Asy'ari (pendiri NU, Pesantren Tebuireng, Resolusi Jihad, prinsip hubbul wathan minal iman); perjuangan KH. Ahmad Dahlan (pendiri Muhammadiyah, teologi Al-Ma'un, pembaruan pendidikan & layanan sosial/kesehatan); teladan persahabatan dan ukhuwah kedua tokoh besar bangsa."),
]

SCHEMA_TEXT = """STRUKTUR JSON (satu objek UTF-8) - simpan langsung dengan write_file:
{
 "objectives": ["3-5 tujuan pembelajaran operasional sesuai ATP"],
 "materialHtml": "HTML materi 800-1150 kata. Hanya tag: h3,h4,p,ul,ol,li,strong,em,blockquote,table,thead,tbody,tr,th,td. Wajib memuat: pengantar kontekstual, pembahasan sistematis seluruh sub-topik ATP beserta dalil (rujukan surat:ayat / perawi hadis / UU yang akurat), minimal SATU <table> ringkasan konsep, dan bagian <h3>Ringkasan Materi</h3>.",
 "reflection": {
   "prompt": "pertanyaan refleksi utama yang menuntut pengalaman nyata pribadi siswa + analisis jujur (bukan definisi teoritis AI)",
   "guidingQuestions": ["3-4 pertanyaan penuntun bertahap agar siswa merangkai pemikirannya sendiri"],
   "minWords": 80,
   "rubric": {"c1": {"4":"..","3":"..","2":"..","1":".."}, "c2": {"4":"..","3":"..","2":"..","1":".."}, "c3": {"4":"..","3":"..","2":"..","1":".."}, "c4": {"4":"..","3":"..","2":"..","1":".."}}
 },
 "independent": {
   "prompt": "tugas mandiri berbasis observasi/wawancara singkat/studi kasus nyata di lingkungan siswa sendiri (madrasah/keluarga/masyarakat Sekayu-Muba) sehingga menuntut berpikir mandiri dan sulit disalin dari AI",
   "steps": ["3-5 langkah kerja mandiri konkret"],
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
KRITERIA RUBRIK (level "4","3","2","1" spesifik topik modul ini):
- reflection: c1=Pemahaman Konsep, c2=Keterkaitan Pengalaman Pribadi & Orisinalitas, c3=Kedalaman Muhasabah & Analisis Diri, c4=Rencana Tindak Lanjut & Bahasa Sendiri.
- independent: c1=Ketepatan Konsep & Dalil, c2=Penalaran Mandiri (Kata-Kata Sendiri), c3=Kelengkapan Data Observasi/Kasus Nyata, c4=Orisinalitas & Integritas Akademik.
- project: c1=Ketepatan Substansi Materi, c2=Kreativitas & Kebermanfaatan Karya, c3=Bukti Aksi Nyata & Refleksi Dampak, c4=Kerapian & Kejelasan Penyajian.

FORMAT SOAL:
- PG (4 opsi A-D, 1 kunci): {"type":"pg","text":"...","options":[{"id":"A","text":".."},{"id":"B","text":".."},{"id":"C","text":".."},{"id":"D","text":".."}],"answer":["B"],"explanation":"...","topic":"sub-topik"}
- PG Kompleks (5 opsi A-E, 2 atau 3 kunci): {"type":"pgk","text":"... (Pilih SEMUA jawaban yang benar!)","options":[{"id":"A","text":".."},{"id":"B","text":".."},{"id":"C","text":".."},{"id":"D","text":".."},{"id":"E","text":".."}],"answer":["A","C","E"],"explanation":"...","topic":"sub-topik"}
WAJIB:
- pretest TEPAT 10 soal (7 pg + 3 pgk). finalTest TEPAT 30 soal (24 pg + 6 pgk).
- Tidak boleh ada soal duplikat atau opsi 'Semua jawaban benar/salah'.
- Sebarkan kunci PG merata A/B/C/D (maksimal 9 huruf sama pada finalTest, maksimal 3 pada pretest)."""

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
    need(isinstance(d["objectives"], list) and 3 <= len(d["objectives"]) <= 6, "objectives 3-6 butir")
    mat = d["materialHtml"]
    words = len(re.sub(r"<[^>]+>", " ", mat).split())
    need(words >= 680, f"materialHtml terlalu pendek ({words} kata, min 680)")
    need("<table" in mat, "materialHtml wajib punya minimal 1 <table>")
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
        need(isinstance(qs, list) and len(qs) == npg + npgk, f"{name}: jumlah harus {npg+npgk}, ada {len(qs) if isinstance(qs, list) else 'invalid'}")
        if not isinstance(qs, list):
            return
        pg = [q for q in qs if q.get("type") == "pg"]
        pgk = [q for q in qs if q.get("type") == "pgk"]
        need(len(pg) == npg and len(pgk) == npgk, f"{name}: harus {npg} pg + {npgk} pgk (ada {len(pg)} pg, {len(pgk)} pgk)")
        counts, texts = {}, set()
        for i, q in enumerate(qs, 1):
            t = q.get("type")
            exp_n = 4 if t == "pg" else 5
            opts = q.get("options", [])
            ids = [o.get("id") for o in opts if isinstance(o, dict)]
            need(isinstance(q.get("text"), str) and len(q["text"]) > 12, f"{name} #{i}: text pendek")
            need(ids == list(letters(exp_n)), f"{name} #{i}: opsi harus {letters(exp_n)}")
            need(all(isinstance(o.get("text"), str) and o["text"].strip() for o in opts if isinstance(o, dict)), f"{name} #{i}: teks opsi kosong")
            ans = q.get("answer", [])
            need(isinstance(ans, list) and all(a in ids for a in ans), f"{name} #{i}: answer invalid")
            if t == "pg":
                need(len(ans) == 1, f"{name} #{i}: pg harus 1 kunci")
                if len(ans) == 1:
                    counts[ans[0]] = counts.get(ans[0], 0) + 1
            elif t == "pgk":
                need(len(ans) in (2, 3), f"{name} #{i}: pgk harus 2-3 kunci")
            else:
                errs.append(f"{name} #{i}: type invalid")
            need(isinstance(q.get("explanation"), str) and len(q["explanation"]) > 12, f"{name} #{i}: explanation pendek")
            need(isinstance(q.get("topic"), str) and q["topic"].strip(), f"{name} #{i}: topic kosong")
            tx = (q.get("text") or "").strip().lower()
            need(tx not in texts, f"{name} #{i}: duplikat")
            texts.add(tx)
            low = " ".join(o.get("text", "").lower() for o in opts if isinstance(o, dict))
            need("semua jawaban benar" not in low and "semua benar" not in low and "semua salah" not in low, f"{name} #{i}: opsi semua benar/salah dilarang")
        if npg > 0 and counts:
            mx = max(counts.values())
            need(mx <= max(3, int(npg * 0.42)), f"{name}: distribusi kunci pg menumpuk ({counts})")
    check_qs("pretest", d["pretest"], 7, 3)
    check_qs("finalTest", d["finalTest"], 24, 6)
    if isinstance(d["pretest"], list) and isinstance(d["finalTest"], list):
        a = {q.get("text", "").strip().lower() for q in d["pretest"]}
        b = {q.get("text", "").strip().lower() for q in d["finalTest"]}
        need(not (a & b), "pretest duplikat dengan finalTest")
    return errs

def author_prompt(m):
    subj = 'Akidah Akhlak' if m['course'].startswith('AA') else 'Fikih'
    kls = CLS[m['course'][2:]]
    sem_lbl = 'Ganjil' if m['sem'] == 1 else 'Genap'
    return f"""Anda adalah Guru PAI Senior Madrasah Aliyah & Penulis Buku Ajar Akidah Akhlak / Fikih.
TUGAS: Susun konten lengkap modul sesuai ATP berikut dan langsung tulis dengan tool `write_file` (Overwrite=true) sebagai JSON UTF-8 valid ke path:
{RAW}\\{m['id']}.json

MODUL: {m['id']} — {m['title']}
Mata Pelajaran: {subj} Kelas {kls} (Semester {sem_lbl}, Modul ke-{m['order']})
CP: {m['cp']} | Rujukan: {m['book']}
CAKUPAN ATP WAJIB:
{m['scope']}

{CONTEXT}

{SCHEMA_TEXT}

INSTRUKSI:
1. Tidak perlu memanggil search_web/read_file; susun langsung dengan cermat dan akurat (Aswaja & Mazhab Syafi'i).
2. Pastikan seluruh butir dalam CAKUPAN ATP WAJIB dibahas di `materialHtml` dan diuji secara proporsional di `pretest` (7 PG + 3 PGK = 10 soal) serta `finalTest` (24 PG + 6 PGK = 30 soal).
3. Verifikasi setiap kunci jawaban terhadap opsi sebelum menulis file. Setelah `write_file` berhasil, langsung panggil `finish` dengan `"OK {m['id']}"`."""

def fix_prompt(m, errors):
    return f"""Baca dan perbaiki file JSON modul {m['id']} di path:
{RAW}\\{m['id']}.json
Perbaiki masalah validasi berikut:
""" + "\n".join("- " + e for e in errors) + """
Simpan kembali dengan `write_file` (Overwrite=true), lalu panggil `finish` dengan `"FIXED"`."""

def load_json(p):
    with open(p, "r", encoding="utf-8") as f:
        return json.load(f)

async def process(m):
    mid = m["id"]
    final_path = os.path.join(FINAL, mid + ".json")
    raw_path = os.path.join(RAW, mid + ".json")

    if os.path.exists(final_path):
        try:
            existing = load_json(final_path)
            if not validate(m, existing):
                return {"id": mid, "ok": True, "cached": True}
        except Exception:
            pass

    try:
        await agent(author_prompt(m), schema={"type": "string"}, role=f"Penulis {mid}", model="flash")
        data, errs = None, []
        for attempt in range(3):
            try:
                data = load_json(raw_path)
                errs = validate(m, data)
            except Exception as e:
                data = None
                errs = ["JSON belum valid: " + str(e)[:200]]
            if not errs:
                break
            log(f"{mid}: fix #{attempt+1}: {errs[:3]}")
            await agent(fix_prompt(m, errs[:20]), schema={"type": "string"}, role=f"Fix {mid}", model="flash")
        if errs:
            return {"id": mid, "ok": False, "errors": errs[:6]}

        for i, q in enumerate(data["pretest"], 1):
            q["qid"] = f"{mid}-P{i:02d}"
        for i, q in enumerate(data["finalTest"], 1):
            q["qid"] = f"{mid}-T{i:02d}"

        data["meta"] = {k: m[k] for k in ("id", "course", "sem", "order", "title", "cp", "book")}
        with open(final_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        words = len(re.sub(r"<[^>]+>", " ", data["materialHtml"]).split())
        log(f"{mid}: SELESAI ({words} kata, 10 pre + 30 akhir)")
        return {"id": mid, "ok": True, "words": words}
    except Exception as e:
        return {"id": mid, "ok": False, "errors": [str(e)[:220]]}

only = args.get("only") if isinstance(args, dict) else None
todo = [m for m in MODULES if (not only or m["id"] in only)]

WAVES = [todo[i:i+6] for i in range(0, len(todo), 6)]
all_results = []
for wi, wave in enumerate(WAVES, 1):
    phase(f"Gelombang {wi}/{len(WAVES)} ({len(wave)} modul)")
    res = await parallel(wave, lambda m: process(m))
    all_results.extend(res)
    if wi < len(WAVES):
        await asyncio.sleep(2)

failed_ids = {r["id"] for r in all_results if not r.get("ok")}
if failed_ids:
    phase(f"Retry {len(failed_ids)} modul")
    retry_mods = [m for m in todo if m["id"] in failed_ids]
    retry_res = await parallel(retry_mods, lambda m: process(m))
    rmap = {r["id"]: r for r in retry_res}
    all_results = [rmap.get(r["id"], r) for r in all_results]

phase("Ringkasan ATP")
ok = [r for r in all_results if r.get("ok")]
bad = [r for r in all_results if not r.get("ok")]
print(json.dumps({"ok_count": len(ok), "bad_count": len(bad), "bad": bad}, ensure_ascii=False))
