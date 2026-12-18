# LMS Akidah Akhlak & Fikih v3.2 — MAN 1 Musi Banyuasin (Revisi ATP 37 Modul, Satu Data & Akses Sekali Login)

Sistem E-Learning terpadu berbasis **Satu Data** untuk mata pelajaran **Akidah Akhlak (Kelas X, XI, XII)** dan **Fikih (Kelas X)** di **MAN 1 Musi Banyuasin** (NPSN `10648929`, Akreditasi A, Jl. Kol. Wahid Udin No. 570, Sekayu).

---

## 1. Pengelola Utama & Pengirim Email Otomatis

| Peran | Email Login | Kata Sandi Default | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Pengelola Utama & Pengirim Email** | `backuptugas.mansamuba@gmail.com` | `Mansamuba2026!` | Generator Akses Sekali Login (per kelas / per siswa + cetak kartu), pengiriman email backup data diri siswa, approval & ubah email, migrasi kenaikan jenjang/pindah kelas, pengelolaan 37 modul ATP & 1.480 soal |
| **Akun Uji Coba Siswa (X / XI / XII)** | `uji.xa@mansamuba.id` / `uji.xia@mansamuba.id` / `uji.xiia@mansamuba.id` | `Siswa2026!` | Uji coba langsung ruang belajar siswa |

*(Catatan: Sistem mengenali ekuivalensi titik Gmail sehingga `backuptugas.mansamuba@gmail.com` maupun `backuptugasmansamuba@gmail.com` langsung masuk sebagai Pengelola Utama).*

---

## 2. Alur Akses Sekali Login (420 Siswa Kelas X, XI, XII — Rombel A, B, C, D)

1. **420 Kode Sekali Login Telah Siap Pakai:**
   - **Kelas X (`X.A`, `X.B`, `X.C`, `X.D`):** 136 siswa
   - **Kelas XI (`XI.A`, `XI.B`, `XI.C`, `XI.D`):** 145 siswa
   - **Kelas XII (`XII.A`, `XII.B`, `XII.C`, `XII.D`):** 139 siswa
   - Daftar lengkap kode tersimpan di tab `Siswa` pada Database Induk Google Sheets, berkas lokal [`Daftar_Kode_Sekali_Login_X_XI_XII_ABCD.csv`](./Daftar_Kode_Sekali_Login_X_XI_XII_ABCD.csv), serta dapat dicetak sebagai **Kartu Potong per Kelas** melalui **Portal Pengelola Utama → tab `🔑 Generator Sekali Login` → `🖨 Cetak Kartu Sekali Login Kelas Ini`**.
2. **Saat Siswa Login Pertama Kali (`🔑 Sekali Login`):**
   - Siswa memilih Kelas & Nama Lengkapnya lalu memasukkan **Kode Sekali Login** (contoh: `XA-XXXX-XXXX`).
   - Begitu kode diterima, **kode sekali login langsung hangus secara permanen** (tidak dapat digunakan kedua kalinya).
3. **Wajib Ubah Sandi & Isi Data Diri + Backup Otomatis ke Email Siswa:**
   - Sebelum dapat membuka modul apa pun, siswa wajib mengisi formulir aktivasi:
     - **Kata Sandi Baru** (min. 8 karakter kombinasi huruf & angka)
     - **Email Pribadi Aktif** (divalidasi unik, tidak boleh ganda) & **Nomor WhatsApp Siswa**
     - **NISN**, **Jenis Kelamin**, **Tempat & Tanggal Lahir**, **Nama & No. WA Orang Tua/Wali**, **Alamat Lengkap**, serta **Mata Pelajaran**.
   - Begitu disimpan, `Code.gs` otomatis mengirimkan **Email HTML Backup Data Diri & Bukti Aktivasi Resmi** dari **`backuptugas.mansamuba@gmail.com`** ke email pribadi masing-masing siswa sebagai cadangan/arsip resmi mereka.
   - Untuk login berikutnya, siswa masuk menggunakan **Email Pribadi + Kata Sandi Baru**.
4. **Generator Tambahan oleh Pengelola Utama:**
   - Melalui tab **`🔑 Generator Sekali Login`**, Pengelola Utama (`backuptugas.mansamuba@gmail.com`) dapat men-generate kode sekali login untuk kelas lainnya (`E` s.d. `I`), me-regenerate kode yang belum dipakai, mencabut kode, atau mereset siswa tertentu kembali ke mode Sekali Login.

---

## 3. Struktur 37 Modul Sesuai ATP (1.480 Soal)

Setiap modul dilengkapi **Pre-Test wajib** (10 soal: 7 PG + 3 PG Kompleks, maks. 3x percobaan, bobot 0% tidak memengaruhi nilai), **Materi Interaktif**, **Refleksi & Tugas Mandiri dengan Rubrik Anti-Ketergantungan AI** (4 kriteria × 4 level + self-assessment + anti-copy-paste + umpan balik AI Sokratik), serta **Tes Akhir Modul** (30 soal: 24 PG + 6 PG Kompleks).

| Mata Pelajaran & Jenjang | Semester Ganjil | Semester Genap | Total Modul | Total Soal |
| :--- | :---: | :---: | :---: | :---: |
| **Fikih Kelas X** | 6 Modul (`FK10-M01`–`M06`) | 5 Modul (`FK10-M07`–`M11`) | 11 Modul | 440 Soal |
| **Akidah Akhlak Kelas X** | 4 Modul (`AA10-M01`–`M04`) | 4 Modul (`AA10-M05`–`M08`) | 8 Modul | 320 Soal |
| **Akidah Akhlak Kelas XI** | 5 Modul (`AA11-M01`–`M05`) | 4 Modul (`AA11-M06`–`M09`) | 9 Modul | 360 Soal |
| **Akidah Akhlak Kelas XII** | 5 Modul (`AA12-M01`–`M05`) | 4 Modul (`AA12-M06`–`M09`) | 9 Modul | 360 Soal |
| **Total Keseluruhan** | **20 Modul** | **17 Modul** | **37 Modul** | **1.480 Soal** |

---

## 4. Tautan Google Drive & Database Induk Satu Data (`TP 26/27`)

- **Folder Induk `TP 26/27`:** https://drive.google.com/drive/folders/1kiizMzFn1iJXxmpTFY3jI4TVFdI4z8Ju
- **Database Induk Satu Data (`Database Induk LMS MAN 1 Musi Banyuasin - TP 2026/2027`):**  
  https://docs.google.com/spreadsheets/d/1t5EQPBhbLvmEWErxvFcYgdW43vnUaEVW2vRTEv2-eCE/edit
- **Folder `Semester Ganjil`:** https://drive.google.com/drive/folders/1vbTViDcg8lKerIgtWYPbEtdATNRsa0T8
- **Folder `Semester Genap`:** https://drive.google.com/drive/folders/1dZA4zIUlByQwtC9LAc97JrO86MR0pISI

---

## 5. Aktivasi Web App & Pengiriman Email Live (Sekali Saja)

1. Buka [Database Induk Google Sheets](https://docs.google.com/spreadsheets/d/1t5EQPBhbLvmEWErxvFcYgdW43vnUaEVW2vRTEv2-eCE/edit) menggunakan akun **`backuptugas.mansamuba@gmail.com`**.
2. Klik **Ekstensi → Apps Script**, tempel seluruh isi [`backend/Code.gs`](./backend/Code.gs), lalu klik **Save**.
3. Klik **Deploy → New deployment → Web app**:
   - **Execute as:** `Me (backuptugas.mansamuba@gmail.com)` *(memastikan seluruh email backup terkirim langsung dari akun ini)*
   - **Who has access:** `Anyone` (Siapa saja)
   - Klik **Deploy**, setujui izin akses (Sheets, Drive, dan Gmail/Mail untuk pengiriman email backup otomatis), lalu salin **Web App URL**.
4. Tempelkan **Web App URL** pada `DEFAULT_GAS_WEB_APP_URL` di [`js/config.js`](./js/config.js) (atau klik tombol **Koneksi Cloud & AI** di kanan atas [`index.html`](./index.html)).
