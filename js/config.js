/**
 * KONFIGURASI UTAMA LMS MAN 1 MUSI BANYUASIN — SATU DATA (GANJIL & GENAP)
 * ----------------------------------------------------------------------------
 * Database Induk Google Sheets & Folder Semester Ganjil + Semester Genap
 * telah disiapkan otomatis di dalam folder Google Drive `TP 26/27`:
 *
 * - Folder TP 26/27        : https://drive.google.com/drive/folders/1kiizMzFn1iJXxmpTFY3jI4TVFdI4z8Ju
 * - Folder Semester Ganjil : https://drive.google.com/drive/folders/1vbTViDcg8lKerIgtWYPbEtdATNRsa0T8
 * - Folder Semester Genap  : https://drive.google.com/drive/folders/1dZA4zIUlByQwtC9LAc97JrO86MR0pISI
 * - Database Induk Sheets  : https://docs.google.com/spreadsheets/d/1t5EQPBhbLvmEWErxvFcYgdW43vnUaEVW2vRTEv2-eCE/edit
 *
 * Tempelkan URL Web App Google Apps Script (`https://script.google.com/macros/s/.../exec`)
 * pada `DEFAULT_GAS_WEB_APP_URL` di bawah ini agar seluruh perangkat siswa & guru
 * langsung terhubung ke Database Induk Satu Data di Google Sheets.
 */
window.LMS_CONFIG = {
  DEFAULT_GAS_WEB_APP_URL: 'https://script.google.com/macros/s/AKfycbwrBmMUjog6iaq8fy1bogCRTdBnRFy8YTFNzJqljiqhe2bKYLcTuJQnuPfB_w8rMwjklA/exec',
  MAX_UPLOAD_SIZE_MB: 8,
  TP_FOLDER_URL: 'https://drive.google.com/drive/folders/1kiizMzFn1iJXxmpTFY3jI4TVFdI4z8Ju',
  GANJIL_FOLDER_URL: 'https://drive.google.com/drive/folders/1vbTViDcg8lKerIgtWYPbEtdATNRsa0T8',
  GENAP_FOLDER_URL: 'https://drive.google.com/drive/folders/1dZA4zIUlByQwtC9LAc97JrO86MR0pISI',
  SPREADSHEET_URL: 'https://docs.google.com/spreadsheets/d/1t5EQPBhbLvmEWErxvFcYgdW43vnUaEVW2vRTEv2-eCE/edit',
  SCHOOL_PROFILE: {
    name: 'MAN 1 Musi Banyuasin',
    npsn: '10648929',
    accreditation: 'A (Unggul)',
    headmaster: 'Muhammad Yamin, S.Pd., M.Pd.',
    headmasterNip: '197805052005011008',
    motto: 'Madrasah Maju, Bermutu, Mendunia',
    address: 'Jl. Kolonel Wahid Udin No. 570, Kel. Serasan Jaya, Kec. Sekayu, Kab. Musi Banyuasin, Sumatera Selatan 30711',
    vision: 'Menjadi lembaga pendidikan Islami yang berbasis teknologi, unggul, berkarakter, dan berwawasan lingkungan.',
    curriculumRef: 'Keputusan Dirjen Pendis No. 3211 Tahun 2022, KMA No. 450 Tahun 2024 jo. KMA No. 1503 Tahun 2025 & Buku Teks Erlangga'
  }
};
