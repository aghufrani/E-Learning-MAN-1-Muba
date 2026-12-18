/**
 * ============================================================================
 * LMS AKIDAH AKHLAK & FIKIH - MAN 1 MUSI BANYUASIN  (Backend v3.0)
 * Google Apps Script Web App  |  Database: Google Sheets  |  Berkas: Google Drive
 * ----------------------------------------------------------------------------
 * - SATU data induk siswa (sheet "Siswa") untuk semua semester & jenjang.
 * - Registrasi siswa berbasis roster (pilih nama sendiri + verifikasi NISN),
 *   email unik, persetujuan guru (approve) sebelum akun aktif.
 * - Pre-test (maks 3x, tidak berpengaruh nilai) & Tes Akhir 30 soal dinilai di server.
 * - Refleksi/Tugas Mandiri/Tugas Akhir dinilai dengan RUBRIK (penilaian diri siswa +
 *   Gemini AI sebagai asesor kedua, guru tetap bisa override).
 * - Migrasi/kenaikan kelas, impor/ekspor, riwayat perubahan, cadangan database.
 *
 * CARA DEPLOY (sekali saja): lihat README.md bagian "Aktivasi".
 * ============================================================================
 */

var APP_VERSION = '3.7.0';
var DEFAULT_DB_ID = '1t5EQPBhbLvmEWErxvFcYgdW43vnUaEVW2vRTEv2-eCE';
var ROOT_TP_FOLDER_ID = '1kiizMzFn1iJXxmpTFY3jI4TVFdI4z8Ju';
var SCHEMA_VERSION = '3.7';
var PRIMARY_ADMIN_EMAIL = 'backuptugas.mansamuba@gmail.com';
var TOKEN_TTL_HOURS = 12;
var LEVEL_POINTS = { '4': 100, '3': 85, '2': 70, '1': 55 };
var STAGE_ORDER = ['pretest', 'material', 'reflection', 'independent', 'project', 'test'];
var SUPPORTED_AI_MIME = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain'];
var MAX_INLINE_AI_BYTES = 4 * 1024 * 1024;

/*SCHEMA_START*/
var SCHEMA = {
  "Settings": ["key", "value"],
  "Semesters": ["id", "label", "tahunPelajaran", "semester", "status", "driveFolderId", "driveFolderUrl", "uploadFolderId", "uploadFolderUrl"],
  "Courses": ["id", "semesterId", "subject", "subjectCode", "gradeLevel", "title", "description", "driveFolderId", "driveFolderUrl", "order", "cpRef", "bookRef"],
  "Siswa": ["id", "nisn", "nism", "nama", "jk", "kelas", "gradeLevel", "statusSiswa", "email", "phone", "passwordHash", "accountStatus", "mapel", "moduleAccessMode", "allowedModulesJson", "registeredAt", "approvedAt", "approvedBy", "rejectReason", "kelasDiajukan", "flagsJson", "catatan", "jenis", "updatedAt", "oneTimeCodePlain", "oneTimeCodeHash", "oneTimeGeneratedAt", "oneTimeUsedAt", "mustCompleteOnboarding", "tempatLahir", "tanggalLahir", "namaOrtu", "hpOrtu", "alamat", "backupEmailSentAt"],
  "RiwayatSiswa": ["id", "siswaId", "waktu", "aksi", "dari", "ke", "oleh", "catatan"],
  "Guru": ["id", "email", "nama", "role", "passwordHash", "active", "createdAt"],
  "Modules": ["id", "courseId", "order", "title", "subtitle", "duration", "kkm", "cpRef", "bookRef", "objectivesJson", "materialHtml", "videoUrl", "attachmentUrl", "reflectionJson", "independentJson", "projectJson", "aiRubricNotes", "weightsJson", "pretestMax", "finalMax", "published", "createdAt"],
  "Questions": ["id", "moduleId", "testType", "order", "qType", "text", "optionsJson", "answerJson", "explanation", "topic", "qaFixed"],
  "TestAttempts": ["id", "siswaId", "moduleId", "testType", "attemptNo", "answersJson", "score", "correct", "total", "submittedAt"],
  "Progress": ["id", "siswaId", "studentName", "studentClass", "courseId", "moduleId", "pretestAttempts", "pretestBest", "pretestDoneAt", "materialDoneAt", "reflectionText", "reflectionSelfJson", "reflectionSubmittedAt", "reflectionLevelsJson", "reflectionScore", "reflectionFeedback", "independentText", "independentSelfJson", "independentFileName", "independentFileUrl", "independentDriveFileId", "independentSubmittedAt", "independentLevelsJson", "independentScore", "independentFeedback", "projectText", "projectSelfJson", "projectFileName", "projectFileUrl", "projectDriveFileId", "projectSubmittedAt", "projectLevelsJson", "projectScore", "projectFeedback", "finalAttempts", "finalBest", "finalDoneAt", "aiGradedAt", "totalScore", "predicate", "overallSummary", "strengthsJson", "improvementsJson", "integrityFlag", "gradedBy", "passed", "teacherNote", "updatedAt", "integrityJson"],
  "Permintaan": ["id", "tipe", "nama", "kelas", "nisn", "email", "pesan", "status", "catatanGuru", "createdAt", "handledAt"],
  "ModuleOverrides": ["id", "moduleId", "scopeType", "scopeValue", "scopeLabel", "title", "kkm", "materialMode", "materialHtml", "weightsJson", "reflectionPrompt", "independentPrompt", "projectPrompt", "minWords", "updatedAt"],
  "OmrExams": ["id", "title", "subject", "tahunPelajaran", "semester", "classesJson", "configJson", "questionsJson", "codeMapJson", "layoutJson", "createdBy", "createdAt", "updatedAt"],
  "OmrScans": ["id", "examId", "kelas", "rollNo", "siswaId", "studentName", "totalScore", "pgScore", "pgkScore", "isianScore", "duplicatesJson", "detailsJson", "isianReviewJson", "overrideNote", "scannedAt", "updatedAt"],
  "LogAudit": ["id", "waktu", "aktor", "aksi", "target", "detail"]
};
/*SCHEMA_END*/

var DEFAULT_SETTINGS = {
  portalTitle: 'LMS Akidah Akhlak & Fikih',
  schoolName: 'MAN 1 Musi Banyuasin',
  schoolNpsn: '10648929',
  schoolAddress: 'Jl. Kolonel Wahid Udin No. 570, Serasan Jaya, Sekayu, Musi Banyuasin, Sumatera Selatan 30711',
  headName: 'Muhammad Yamin, S.Pd., M.Pd.',
  teacherName: 'Pengelola Utama LMS PAI MAN 1 Musi Banyuasin',
  adminEmail: 'backuptugas.mansamuba@gmail.com',
  senderEmail: 'backuptugas.mansamuba@gmail.com',
  teacherContact: 'backuptugas.mansamuba@gmail.com',
  registrationCode: '',
  geminiModel: 'gemini-2.5-flash',
  blockPaste: 'true',
  pretestMax: '3',
  finalMax: '2'
};

/* ============================ ENTRY POINTS ============================ */
function doGet(e) {
  var info = { ok: true, version: APP_VERSION, message: 'LMS MAN 1 Musi Banyuasin aktif.' };
  try { ensureReady_(); info.school = settingsMap_().schoolName; } catch (err) { info.ok = false; info.error = String(err.message || err); }
  return jsonOut_(info);
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return jsonOut_({ ok: false, error: 'Payload kosong.' });
    var body = JSON.parse(e.postData.contents);
    ensureReady_();
    __cache = {};
    return jsonOut_(route_(body));
  } catch (err) {
    var user = err && err.userFacing;
    if (!user) { try { Logger.log('ERR ' + (err && err.stack ? err.stack : err)); } catch (x) {} }
    return jsonOut_({ ok: false, error: user ? err.message : ('Terjadi kesalahan sistem: ' + (err && err.message ? err.message : err)) });
  }
}

function setupDatabase() { ensureSchema_(true); Logger.log('Skema database siap.'); }

function route_(body) {
  var a = ACTIONS[body.action];
  if (!a) fail_('Aksi tidak dikenal: ' + body.action);
  var actor = null;
  if (a.auth !== 'public') actor = auth_(body.token, a.auth);
  if (a.lock) return withLock_(function () { return a.fn(body, actor); });
  return a.fn(body, actor);
}

/* ============================ UTIL ============================ */
function fail_(msg) { var e = new Error(msg); e.userFacing = true; throw e; }
function jsonOut_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function norm_(s) { return String(s == null ? '' : s).trim(); }
function bool_(v) { return v === true || String(v) === 'true'; }
function num_(v, d) { if (v === '' || v == null) return d; var n = Number(v); return isNaN(n) ? d : n; }
function json_(v, d) { try { if (v === '' || v == null) return d; return typeof v === 'object' ? v : JSON.parse(v); } catch (e) { return d; } }
function nowIso_() { return new Date().toISOString(); }
function nz_(s) { return String(s == null ? '' : s).replace(/\D/g, '').replace(/^0+/, ''); }
function uid_(p) { return p + Utilities.getUuid().replace(/-/g, '').substring(0, 10); }
function wordCount_(t) { var m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; }
function isEmail_(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }
function canonicalEmail_(s) {
  s = norm_(s).toLowerCase();
  var m = /^([^@]+)@(gmail\.com|googlemail\.com)$/.exec(s);
  if (!m) return s;
  return m[1].split('+')[0].replace(/\./g, '') + '@gmail.com';
}
function sameEmail_(a, b) {
  if (!norm_(a) || !norm_(b)) return false;
  return canonicalEmail_(a) === canonicalEmail_(b);
}
function cleanOtp_(s) {
  return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
}
function generateOtpCode_(kelas) {
  var prefix = String(kelas || 'MUBA').replace(/[^A-Z0-9]/gi, '').toUpperCase().substring(0, 4) || 'MUBA';
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var p1 = '', p2 = '';
  for (var i = 0; i < 4; i++) p1 += chars.charAt(Math.floor(Math.random() * chars.length));
  for (var j = 0; j < 4; j++) p2 += chars.charAt(Math.floor(Math.random() * chars.length));
  return prefix + '-' + p1 + '-' + p2;
}
function stripHtml_(h) { return String(h || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
function clamp_(n, a, b) { return Math.max(a, Math.min(b, n)); }

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ============================ DB LAYER ============================ */
var __cache = {};
var __ss = null;

function ss_() {
  if (__ss) return __ss;
  var id = PropertiesService.getScriptProperties().getProperty('DB_ID') || DEFAULT_DB_ID;
  try { __ss = SpreadsheetApp.openById(id); } catch (e) { __ss = SpreadsheetApp.getActiveSpreadsheet(); }
  return __ss;
}

function ensureReady_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('SCHEMA_V') !== SCHEMA_VERSION) ensureSchema_(false);
}

function ensureSchema_(force) {
  var ss = ss_();
  Object.keys(SCHEMA).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    var headers = SCHEMA[name];
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.getRange(1, 1, 1, headers.length).setNumberFormat('@');
      sh.setFrozenRows(1);
    } else {
      var cur = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
      var missing = headers.filter(function (h) { return cur.indexOf(h) < 0; });
      if (missing.length) {
        sh.getRange(1, cur.filter(Boolean).length + 1, 1, missing.length).setValues([missing]);
      }
    }
  });
  var s = settingsMap_();
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (s[k] === undefined) upsert_('Settings', 'key', { key: k, value: DEFAULT_SETTINGS[k] });
  });
  PropertiesService.getScriptProperties().setProperty('SCHEMA_V', SCHEMA_VERSION);
  __cache = {};
}

function table_(name) {
  if (__cache[name]) return __cache[name];
  var sh = ss_().getSheetByName(name);
  if (!sh) fail_('Sheet "' + name + '" tidak ditemukan. Jalankan setupDatabase().');
  var values = sh.getDataRange().getValues();
  var headers = values.length ? values[0].map(String) : SCHEMA[name];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var o = {};
    for (var j = 0; j < headers.length; j++) o[headers[j]] = values[i][j] === undefined ? '' : values[i][j];
    o.__row = i + 1;
    rows.push(o);
  }
  __cache[name] = { sh: sh, headers: headers, rows: rows };
  return __cache[name];
}
function readAll_(name) { return table_(name).rows; }
function invalidate_(name) { delete __cache[name]; }

function rowValues_(headers, obj) {
  return headers.map(function (h) {
    var v = obj[h];
    if (v === undefined || v === null) return '';
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  });
}

function upsert_(name, key, obj) {
  var t = table_(name);
  var found = null;
  for (var i = 0; i < t.rows.length; i++) { if (String(t.rows[i][key]) === String(obj[key])) { found = t.rows[i]; break; } }
  var vals = [rowValues_(t.headers, obj)];
  if (found) {
    t.sh.getRange(found.__row, 1, 1, t.headers.length).setValues(vals);
  } else {
    var r = t.sh.getLastRow() + 1;
    t.sh.getRange(r, 1, 1, t.headers.length).setNumberFormat('@');
    t.sh.getRange(r, 1, 1, t.headers.length).setValues(vals);
  }
  invalidate_(name);
}

function appendMany_(name, objs) {
  if (!objs.length) return;
  var t = table_(name);
  var vals = objs.map(function (o) { return rowValues_(t.headers, o); });
  var r = t.sh.getLastRow() + 1;
  t.sh.getRange(r, 1, vals.length, t.headers.length).setNumberFormat('@');
  t.sh.getRange(r, 1, vals.length, t.headers.length).setValues(vals);
  invalidate_(name);
}

function updateMany_(name, key, objs) {
  // objs: array of full objects (must contain key). Writes only rows that exist.
  var t = table_(name);
  var idx = {};
  t.rows.forEach(function (r) { idx[String(r[key])] = r.__row; });
  objs.forEach(function (o) {
    var row = idx[String(o[key])];
    if (row) t.sh.getRange(row, 1, 1, t.headers.length).setValues([rowValues_(t.headers, o)]);
  });
  invalidate_(name);
}

function deleteWhere_(name, pred) {
  var t = table_(name);
  var rows = t.rows.filter(pred).map(function (r) { return r.__row; }).sort(function (a, b) { return b - a; });
  rows.forEach(function (r) { t.sh.deleteRow(r); });
  invalidate_(name);
  return rows.length;
}

function stripRow_(r) { var o = {}; Object.keys(r).forEach(function (k) { if (k !== '__row') o[k] = r[k]; }); return o; }
function findBy_(name, field, value) {
  var rows = readAll_(name);
  for (var i = 0; i < rows.length; i++) if (String(rows[i][field]) === String(value)) return rows[i];
  return null;
}

function settingsMap_() {
  var m = {};
  readAll_('Settings').forEach(function (r) { m[r.key] = r.value; });
  return m;
}
function setting_(k) { var m = settingsMap_(); return m[k] !== undefined ? m[k] : DEFAULT_SETTINGS[k]; }
function setSetting_(k, v) { upsert_('Settings', 'key', { key: k, value: v }); }

function audit_(actor, aksi, target, detail) {
  try {
    appendMany_('LogAudit', [{ id: uid_('L'), waktu: nowIso_(), aktor: actor || 'sistem', aksi: aksi, target: target || '', detail: typeof detail === 'string' ? detail : JSON.stringify(detail || '') }]);
  } catch (e) {}
}
function history_(siswaId, aksi, dari, ke, oleh, catatan) {
  appendMany_('RiwayatSiswa', [{ id: uid_('H'), siswaId: siswaId, waktu: nowIso_(), aksi: aksi, dari: dari || '', ke: ke || '', oleh: oleh || 'sistem', catatan: catatan || '' }]);
}

/* ============================ AUTH ============================ */
function secret_() {
  var p = PropertiesService.getScriptProperties();
  var s = p.getProperty('TOKEN_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('TOKEN_SECRET', s); }
  return s;
}
var DEFAULT_PEPPER = 'lms_mansamuba_v3_pepper_2026';
var RUBRIC_META = {
  reflection: [
    { key: 'c1', name: 'Pemahaman Konsep Materi', weight: 25 },
    { key: 'c2', name: 'Keterkaitan Pengalaman Pribadi & Orisinalitas', weight: 30 },
    { key: 'c3', name: 'Kedalaman Muhasabah & Analisis Diri', weight: 25 },
    { key: 'c4', name: 'Rencana Tindak Lanjut & Kejelasan Bahasa Sendiri', weight: 20 }
  ],
  independent: [
    { key: 'c1', name: 'Ketepatan Konsep & Dalil', weight: 25 },
    { key: 'c2', name: 'Penalaran Mandiri (Kata-Kata Sendiri)', weight: 30 },
    { key: 'c3', name: 'Kelengkapan Data Observasi / Kasus Nyata', weight: 20 },
    { key: 'c4', name: 'Orisinalitas & Integritas Akademik', weight: 25 }
  ],
  project: [
    { key: 'c1', name: 'Ketepatan Substansi Keislaman', weight: 30 },
    { key: 'c2', name: 'Kreativitas & Kebermanfaatan Karya', weight: 25 },
    { key: 'c3', name: 'Bukti Pelaksanaan & Refleksi Dampak', weight: 25 },
    { key: 'c4', name: 'Kerapian & Kejelasan Penyajian', weight: 20 }
  ]
};
function pepper_() {
  var p = PropertiesService.getScriptProperties();
  var s = p.getProperty('PW_PEPPER');
  if (!s) { s = DEFAULT_PEPPER; p.setProperty('PW_PEPPER', s); }
  return s;
}
function b64u_(bytes) { return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, ''); }
function hmac_(data) { return b64u_(Utilities.computeHmacSha256Signature(data, secret_())); }
function hashPwWith_(plain, saltId, pep) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, pep + '|' + saltId + '|' + plain, Utilities.Charset.UTF_8);
  return d.map(function (b) { var v = (b < 0 ? b + 256 : b).toString(16); return v.length === 1 ? '0' + v : v; }).join('');
}
function hashPw_(plain, saltId) {
  return hashPwWith_(plain, saltId, pepper_());
}
function verifyPw_(plain, saltId, storedHash) {
  if (!storedHash) return false;
  if (hashPw_(plain, saltId) === storedHash) return true;
  if (pepper_() !== DEFAULT_PEPPER && hashPwWith_(plain, saltId, DEFAULT_PEPPER) === storedHash) {
    PropertiesService.getScriptProperties().setProperty('PW_PEPPER', DEFAULT_PEPPER);
    return true;
  }
  return false;
}
function makeToken_(sub, role) {
  var payload = b64u_(Utilities.newBlob(JSON.stringify({ s: sub, r: role, e: Date.now() + TOKEN_TTL_HOURS * 3600000 })).getBytes());
  return payload + '.' + hmac_(payload);
}
function readToken_(tok) {
  if (!tok || String(tok).indexOf('.') < 0) return null;
  var parts = String(tok).split('.');
  if (hmac_(parts[0]) !== parts[1]) return null;
  var p;
  try { p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString()); } catch (e) { return null; }
  if (!p || p.e < Date.now()) return null;
  return p;
}
function auth_(token, role) {
  var p = readToken_(token);
  if (!p) fail_('Sesi berakhir. Silakan masuk kembali.');
  if (role === 'guru') {
    if (p.r !== 'guru') fail_('Akses ditolak: khusus Pengelola Utama / Guru.');
    var g = findBy_('Guru', 'id', p.s);
    if (!g || !bool_(g.active)) fail_('Akun pengelola tidak aktif.');
    return { role: 'guru', rec: g };
  }
  if (p.r !== 'siswa') fail_('Akses ditolak: khusus siswa.');
  var s = findBy_('Siswa', 'id', p.s);
  if (!s) fail_('Akun tidak ditemukan.');
  if (s.statusSiswa !== 'aktif') fail_('Status siswa tidak aktif.');
  if (role === 'siswa_onboard') {
    if (s.accountStatus !== 'aktif' && s.accountStatus !== 'sekali_login') fail_('Akun belum diizinkan.');
    return { role: 'siswa', rec: s };
  }
  if (bool_(s.mustCompleteOnboarding) || s.accountStatus === 'sekali_login') {
    fail_('Wajib menyelesaikan perubahan kata sandi dan pengisian data diri terlebih dahulu.');
  }
  if (s.accountStatus !== 'aktif') fail_('Akun belum/tidak aktif. Hubungi pengelola.');
  return { role: 'siswa', rec: s };
}

function throttle_(key, max, windowSec) {
  var c = CacheService.getScriptCache();
  var n = Number(c.get('th:' + key) || 0);
  if (n >= max) fail_('Terlalu banyak percobaan. Coba lagi beberapa menit lagi atau hubungi guru.');
  return { hit: function () { c.put('th:' + key, String(n + 1), windowSec); }, clear: function () { c.remove('th:' + key); } };
}

/* ============================ PUBLIC ============================ */
function publicInfo_() {
  var s = settingsMap_();
  var sems = readAll_('Semesters');
  var act = sems.filter(function (x) { return x.status === 'aktif'; })[0];
  return {
    portalTitle: s.portalTitle, schoolName: s.schoolName, schoolNpsn: s.schoolNpsn, schoolAddress: s.schoolAddress,
    headName: s.headName, teacherName: s.teacherName, teacherContact: s.teacherContact || PRIMARY_ADMIN_EMAIL,
    adminEmail: s.adminEmail || PRIMARY_ADMIN_EMAIL, senderEmail: s.senderEmail || PRIMARY_ADMIN_EMAIL,
    needRegCode: !!norm_(s.registrationCode), blockPaste: bool_(s.blockPaste),
    activeSemester: act ? act.label : '', version: APP_VERSION
  };
}

function aPing_() { return { ok: true, version: APP_VERSION, info: publicInfo_() }; }

function aClasses_() {
  var seen = {};
  readAll_('Siswa').forEach(function (s) {
    if (s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba' && s.kelas) seen[s.kelas] = String(s.gradeLevel);
  });
  var list = Object.keys(seen).sort(function (a, b) { return seen[a] === seen[b] ? (a < b ? -1 : 1) : Number(seen[a]) - Number(seen[b]); });
  return { ok: true, classes: list.map(function (k) { return { kelas: k, gradeLevel: seen[k] }; }) };
}

function checkRegCode_(kode) {
  var need = norm_(setting_('registrationCode'));
  if (need && norm_(kode).toLowerCase() !== need.toLowerCase()) fail_('Kode pendaftaran salah. Minta kode kepada guru mapel.');
}

function mapelOptions_(gradeLevel) {
  var seen = {};
  readAll_('Courses').forEach(function (c) { if (String(c.gradeLevel) === String(gradeLevel)) seen[c.subjectCode] = c.subject; });
  return Object.keys(seen).map(function (k) { return { code: k, name: seen[k] }; });
}

function aRoster_(b) {
  if (!bool_(b.forOneTime)) checkRegCode_(b.kode);
  var kelas = norm_(b.kelas);
  if (!kelas) fail_('Pilih kelas terlebih dahulu.');
  var list = readAll_('Siswa').filter(function (s) { return s.kelas === kelas && s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba'; })
    .sort(function (a, b) { return a.nama < b.nama ? -1 : 1; })
    .map(function (s) {
      return {
        id: s.id,
        nama: s.nama,
        jk: s.jk,
        state: s.accountStatus,
        hasOneTime: s.accountStatus === 'sekali_login' && !!norm_(s.oneTimeCodeHash),
        needNisn: !norm_(s.nisn),
        gradeLevel: String(s.gradeLevel)
      };
    });
  var grade = list.length ? list[0].gradeLevel : '';
  return { ok: true, students: list, mapelOptions: grade ? mapelOptions_(grade) : [] };
}

function aRegister_(b) {
  checkRegCode_(b.kode);
  var sw = findBy_('Siswa', 'id', norm_(b.siswaId));
  if (!sw || sw.statusSiswa !== 'aktif' || sw.jenis === 'uji_coba') fail_('Data siswa tidak ditemukan. Hubungi guru mapel.');
  var th = throttle_('reg:' + sw.id, 6, 900);
  if (sw.accountStatus !== 'belum_daftar') {
    var msg = sw.accountStatus === 'menunggu' ? 'Pendaftaran atas nama ini sudah masuk dan menunggu persetujuan guru.' : 'Nama ini sudah terdaftar. Jika email Anda berubah atau ini bukan Anda, hubungi guru mapel untuk konfirmasi.';
    fail_(msg);
  }
  var email = norm_(b.email).toLowerCase();
  if (!isEmail_(email)) fail_('Format email tidak valid.');
  var pw = String(b.password || '');
  if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) fail_('Password minimal 8 karakter dan mengandung huruf serta angka.');
  if (pw !== String(b.password2 || pw)) fail_('Konfirmasi password tidak sama.');
  var phone = norm_(b.phone).replace(/[^\d+]/g, '');
  if (phone.length < 9) fail_('Nomor HP/WhatsApp tidak valid.');
  // Email harus unik di seluruh sistem (termasuk ekuivalensi titik Gmail)
  var dupe = readAll_('Siswa').filter(function (s) { return s.id !== sw.id && sameEmail_(s.email, email); }).length +
             readAll_('Guru').filter(function (g) { return sameEmail_(g.email, email); }).length;
  if (dupe) fail_('Email ini sudah dipakai oleh akun lain. Gunakan email pribadi Anda sendiri atau hubungi guru.');

  var typed = nz_(b.nisn);
  if (typed.length < 8) fail_('NISN wajib diisi (10 digit, lihat kartu pelajar/rapor).');
  var flags = [];
  var onFile = nz_(sw.nisn);
  if (onFile) {
    if (typed !== onFile) { th.hit(); fail_('NISN tidak sesuai dengan data madrasah. Periksa kembali atau hubungi guru.'); }
    var sharedBy = readAll_('Siswa').filter(function (s) { return s.id !== sw.id && nz_(s.nisn) === onFile; }).length;
    if (sharedBy) flags.push('nisn_ganda_di_data');
    if (String(sw.nisn).replace(/\D/g, '').length !== 10) flags.push('format_nisn_tidak_standar');
  } else {
    var used = readAll_('Siswa').filter(function (s) { return s.id !== sw.id && nz_(s.nisn) === typed; }).length;
    if (used) fail_('NISN ini sudah tercatat pada siswa lain. Hubungi guru mapel.');
    flags.push('nisn_diisi_siswa');
  }
  var kelasPilih = norm_(b.kelas);
  var kelasDiajukan = '';
  if (kelasPilih && kelasPilih !== sw.kelas) { kelasDiajukan = kelasPilih; flags.push('kelas_berbeda'); }
  var opts = mapelOptions_(sw.gradeLevel).map(function (o) { return o.code; });
  var mapel = (Array.isArray(b.mapel) ? b.mapel : []).filter(function (m) { return opts.indexOf(m) >= 0; });
  if (!mapel.length) fail_('Pilih minimal satu mata pelajaran.');

  sw.nisn = onFile ? sw.nisn : typed;
  sw.email = email; sw.phone = phone; sw.passwordHash = hashPw_(pw, sw.id);
  sw.accountStatus = 'menunggu'; sw.mapel = JSON.stringify(mapel);
  sw.registeredAt = nowIso_(); sw.kelasDiajukan = kelasDiajukan; sw.flagsJson = JSON.stringify(flags);
  sw.rejectReason = ''; sw.updatedAt = nowIso_();
  upsert_('Siswa', 'id', stripRow_(sw));
  history_(sw.id, 'registrasi', '', email, sw.nama, flags.join(','));
  th.clear();
  return { ok: true, status: 'menunggu', message: 'Pendaftaran berhasil dikirim. Akun akan aktif setelah disetujui guru mapel.' };
}

function aContact_(b) {
  var tipe = ['siswa_baru', 'ganti_email', 'lupa_password', 'lainnya'].indexOf(b.tipe) >= 0 ? b.tipe : 'lainnya';
  var nama = norm_(b.nama), pesan = norm_(b.pesan);
  var email = norm_(b.email).toLowerCase();
  if (!nama || !pesan) fail_('Nama dan pesan wajib diisi.');
  if (email && !isEmail_(email)) fail_('Format email tidak valid.');
  var th = throttle_('contact:' + (email || nama.toLowerCase()), 5, 3600);
  th.hit();
  appendMany_('Permintaan', [{ id: uid_('R'), tipe: tipe, nama: nama.substring(0, 120), kelas: norm_(b.kelas).substring(0, 20), nisn: nz_(b.nisn).substring(0, 14), email: email, pesan: pesan.substring(0, 1500), status: 'baru', catatanGuru: '', createdAt: nowIso_(), handledAt: '' }]);
  return { ok: true, message: 'Permintaan terkirim. Guru mapel akan menindaklanjuti.' };
}

function aLogin_(b) {
  var identifier = norm_(b.email);
  var pw = String(b.password || '');
  if (!identifier || !pw) fail_('Identitas akun dan kata sandi / kode akses wajib diisi.');
  var th = throttle_('login:' + identifier.toLowerCase(), 7, 900);

  // 1. Cek Pengelola Utama / Guru (mendukung ekuivalensi titik Gmail untuk backuptugas.mansamuba@gmail.com)
  var g = readAll_('Guru').filter(function (x) { return sameEmail_(x.email, identifier); })[0];
  if (g) {
    if (!bool_(g.active) || !verifyPw_(pw, g.id, g.passwordHash)) { th.hit(); fail_('Email atau kata sandi pengelola salah.'); }
    th.clear();
    return { ok: true, token: makeToken_(g.id, 'guru'), user: { role: 'guru', isPrimaryAdmin: sameEmail_(g.email, PRIMARY_ADMIN_EMAIL) || g.role === 'pengelola_utama', id: g.id, nama: g.nama, email: PRIMARY_ADMIN_EMAIL } };
  }

  // 2. Cek Siswa dengan Email Pribadi (login reguler setelah aktivasi)
  var s = readAll_('Siswa').filter(function (x) {
    return (norm_(x.email) && sameEmail_(x.email, identifier)) || String(x.id).toUpperCase() === identifier.toUpperCase();
  })[0];

  // Jika siswa mencoba login memakai Kode Sekali Login pada form login biasa (ID Siswa + Kode Sekali Login)
  if (s && s.accountStatus === 'sekali_login' && norm_(s.oneTimeCodeHash)) {
    var cleanCode = cleanOtp_(pw);
    if (cleanCode && verifyPw_(cleanCode, s.id + ':OTP', s.oneTimeCodeHash)) {
      th.clear();
      return finishOneTimeLoginSession_(s);
    }
  }

  if (!s || !s.passwordHash || !verifyPw_(pw, s.id, s.passwordHash)) { th.hit(); fail_('Email atau kata sandi salah. Bila Anda menggunakan Kode Akses Sekali Login, gunakan tab "Akses Sekali Login".'); }
  th.clear();
  if (s.accountStatus === 'menunggu') fail_('Pendaftaran Anda menunggu persetujuan pengelola.');
  if (s.accountStatus === 'ditolak') fail_('Pendaftaran ditolak' + (s.rejectReason ? ': ' + s.rejectReason : '') + '. Hubungi pengelola.');
  if (s.accountStatus === 'sekali_login' || bool_(s.mustCompleteOnboarding)) {
    return { ok: true, token: makeToken_(s.id, 'siswa'), mustCompleteOnboarding: true, user: studentUser_(s), onboardingProfile: onboardingPayload_(s) };
  }
  if (s.accountStatus !== 'aktif') fail_('Akun tidak aktif. Hubungi pengelola.');
  if (s.statusSiswa !== 'aktif') fail_('Status siswa: ' + s.statusSiswa + '. Akun tidak dapat masuk.');
  return { ok: true, token: makeToken_(s.id, 'siswa'), user: studentUser_(s) };
}

function aOneTimeLogin_(b) {
  var siswaId = norm_(b.siswaId);
  var rawCode = cleanOtp_(b.code);
  if (!rawCode || rawCode.length < 6) fail_('Masukkan Kode Akses Sekali Login yang valid.');
  var th = throttle_('otp:' + (siswaId || rawCode.substring(0, 6)), 7, 900);

  var s = null;
  if (siswaId) {
    s = findBy_('Siswa', 'id', siswaId);
  } else {
    // Izinkan pencarian langsung menggunakan kode unik
    s = readAll_('Siswa').filter(function (x) {
      return x.accountStatus === 'sekali_login' && norm_(x.oneTimeCodeHash) && verifyPw_(rawCode, x.id + ':OTP', x.oneTimeCodeHash);
    })[0] || null;
  }

  if (!s || s.statusSiswa !== 'aktif') { th.hit(); fail_('Data siswa tidak ditemukan atau tidak aktif.'); }
  if (norm_(s.oneTimeUsedAt) && s.accountStatus === 'aktif' && !bool_(s.mustCompleteOnboarding)) {
    fail_('Kode Akses Sekali Login ini SUDAH PERNAH DIGUNAKAN dan tidak berlaku lagi. Silakan masuk menggunakan Email Pribadi dan Kata Sandi Baru Anda.');
  }
  if (s.accountStatus !== 'sekali_login' || !norm_(s.oneTimeCodeHash)) {
    th.hit();
    fail_('Siswa ini tidak memiliki Kode Akses Sekali Login aktif. Silakan masuk dengan Email & Sandi atau hubungi Pengelola Utama (' + PRIMARY_ADMIN_EMAIL + ').');
  }
  if (!verifyPw_(rawCode, s.id + ':OTP', s.oneTimeCodeHash)) {
    th.hit();
    fail_('Kode Akses Sekali Login salah. Periksa kembali huruf/angka kode Anda.');
  }
  th.clear();
  return finishOneTimeLoginSession_(s);
}

function finishOneTimeLoginSession_(s) {
  var o = stripRow_(s);
  // Hanguskan kode sekali login SEGERA saat berhasil login pertama kali!
  // Sesi token tetap aktif khusus untuk menyelesaikan pengisian data diri & sandi baru.
  o.oneTimeCodePlain = '';
  o.oneTimeCodeHash = '';
  o.oneTimeUsedAt = nowIso_();
  o.mustCompleteOnboarding = 'true';
  o.updatedAt = nowIso_();
  upsert_('Siswa', 'id', o);
  history_(o.id, 'login_sekali_pakai', 'sekali_login', 'mengisi_data_diri', o.nama, 'Kode sekali login berhasil dipakai & dihanguskan');
  return {
    ok: true,
    token: makeToken_(o.id, 'siswa'),
    mustCompleteOnboarding: true,
    user: studentUser_(o),
    onboardingProfile: onboardingPayload_(o)
  };
}

function onboardingPayload_(s) {
  return {
    id: s.id,
    nama: s.nama,
    kelas: s.kelas,
    gradeLevel: String(s.gradeLevel),
    jk: s.jk || 'L',
    nisn: s.nisn || '',
    nisnLocked: !!nz_(s.nisn) && String(s.nisn).replace(/\D/g, '').length >= 9,
    nism: s.nism || '',
    email: s.email || '',
    phone: s.phone || '',
    tempatLahir: s.tempatLahir || '',
    tanggalLahir: s.tanggalLahir || '',
    namaOrtu: s.namaOrtu || '',
    hpOrtu: s.hpOrtu || '',
    alamat: s.alamat || '',
    mapelOptions: mapelOptions_(s.gradeLevel),
    selectedMapel: json_(s.mapel, defaultMapel_(s.gradeLevel))
  };
}

function aGetOnboarding_(b, actor) {
  return {
    ok: true,
    mustCompleteOnboarding: bool_(actor.rec.mustCompleteOnboarding) || actor.rec.accountStatus === 'sekali_login',
    user: studentUser_(actor.rec),
    onboardingProfile: onboardingPayload_(actor.rec)
  };
}

function aCompleteOnboarding_(b, actor) {
  var sw = actor.rec;
  var email = norm_(b.email).toLowerCase();
  if (!isEmail_(email)) fail_('Masukkan alamat email pribadi yang aktif dan valid.');
  if (sameEmailOther_(email, sw.id)) fail_('Email tersebut sudah terdaftar pada akun lain. Gunakan email pribadi Anda sendiri.');

  var pw = String(b.newPassword || '');
  if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    fail_('Kata sandi baru minimal 8 karakter dan wajib mengandung kombinasi huruf serta angka.');
  }
  if (pw !== String(b.newPassword2 || '')) fail_('Konfirmasi kata sandi baru tidak cocok.');

  var phone = norm_(b.phone).replace(/[^\d+]/g, '');
  if (phone.length < 9) fail_('Nomor WhatsApp aktif wajib diisi (minimal 9 digit).');

  var nisnOnFile = nz_(sw.nisn);
  var typedNisn = String(b.nisn || '').replace(/\D/g, '');
  if (!nisnOnFile) {
    if (typedNisn.length < 8) fail_('NISN (10 digit) wajib dilengkapi.');
    var usedNisn = readAll_('Siswa').some(function (x) { return x.id !== sw.id && nz_(x.nisn) === nz_(typedNisn); });
    if (usedNisn) fail_('NISN tersebut sudah tercatat milik siswa lain. Periksa kembali atau hubungi Pengelola Utama.');
  }

  var tempatLahir = norm_(b.tempatLahir);
  var tanggalLahir = norm_(b.tanggalLahir);
  var namaOrtu = norm_(b.namaOrtu);
  var hpOrtu = norm_(b.hpOrtu).replace(/[^\d+]/g, '');
  var alamat = norm_(b.alamat);
  if (!tempatLahir || !tanggalLahir || !namaOrtu || !alamat) {
    fail_('Mohon lengkapi Tempat Lahir, Tanggal Lahir, Nama Orang Tua/Wali, dan Alamat Tempat Tinggal.');
  }

  var opts = mapelOptions_(sw.gradeLevel).map(function (o) { return o.code; });
  var mapel = (Array.isArray(b.mapel) ? b.mapel : opts).filter(function (m) { return opts.indexOf(m) >= 0; });
  if (!mapel.length) mapel = opts;

  var o = stripRow_(sw);
  if (!nisnOnFile) o.nisn = typedNisn;
  if (norm_(b.jk)) o.jk = norm_(b.jk).toUpperCase().substring(0, 1);
  o.email = email;
  o.phone = phone;
  o.tempatLahir = tempatLahir;
  o.tanggalLahir = tanggalLahir;
  o.namaOrtu = namaOrtu;
  o.hpOrtu = hpOrtu;
  o.alamat = alamat;
  o.mapel = JSON.stringify(mapel);
  o.passwordHash = hashPw_(pw, o.id);
  o.oneTimeCodePlain = '';
  o.oneTimeCodeHash = '';
  if (!norm_(o.oneTimeUsedAt)) o.oneTimeUsedAt = nowIso_();
  o.mustCompleteOnboarding = 'false';
  o.accountStatus = 'aktif';
  if (!norm_(o.registeredAt)) o.registeredAt = nowIso_();
  o.approvedAt = nowIso_();
  o.approvedBy = PRIMARY_ADMIN_EMAIL + ' (Akses Sekali Login)';
  o.updatedAt = nowIso_();

  var mailRes = sendStudentBackupEmail_(o);
  if (mailRes.sent) o.backupEmailSentAt = nowIso_();

  upsert_('Siswa', 'id', o);
  history_(o.id, 'aktivasi_data_diri', 'sekali_login', email, o.nama, mailRes.sent ? 'Backup email terkirim' : ('Email tertunda: ' + mailRes.error));
  audit_(o.nama, 'selesai_onboarding', o.id, email);

  return {
    ok: true,
    emailSent: mailRes.sent,
    emailWarning: mailRes.error || null,
    backupPreview: mailRes.preview,
    user: studentUser_(o)
  };
}

function sendStudentBackupEmail_(sw) {
  var senderAddr = setting_('senderEmail') || PRIMARY_ADMIN_EMAIL;
  var school = setting_('schoolName') || 'MAN 1 Musi Banyuasin';
  var mapelCodes = json_(sw.mapel, []);
  var mapelLabels = mapelCodes.map(function (c) { return c === 'FK' ? 'Fikih' : 'Akidah Akhlak'; }).join(', ');
  var subject = '[Backup Data Diri & Akun LMS] ' + sw.nama + ' (' + sw.kelas + ') - ' + school;
  var waktu = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Jakarta', 'dd MMMM yyyy HH:mm') + ' WIB';

  var preview = {
    from: senderAddr,
    to: sw.email,
    subject: subject,
    waktu: waktu,
    data: {
      idSiswa: sw.id,
      nama: sw.nama,
      jk: sw.jk === 'P' ? 'Perempuan (P)' : 'Laki-laki (L)',
      kelas: sw.kelas + ' (Tingkat ' + sw.gradeLevel + ')',
      nisn: sw.nisn || '-',
      nism: sw.nism || '-',
      tempatTanggalLahir: (sw.tempatLahir || '-') + ', ' + (sw.tanggalLahir || '-'),
      emailLogin: sw.email,
      whatsappSiswa: sw.phone || '-',
      namaOrangTua: sw.namaOrtu || '-',
      whatsappOrangTua: sw.hpOrtu || '-',
      alamat: sw.alamat || '-',
      mataPelajaran: mapelLabels || 'Akidah Akhlak'
    }
  };

  var plainBody = [
    'Assalamu\'alaikum warahmatullahi wabarakatuh,',
    '',
    'Berikut adalah salinan resmi (BACKUP DATA DIRI & AKTIVASI AKUN) Anda pada Sistem E-Learning Akidah Akhlak & Fikih ' + school + ':',
    '',
    'Waktu Aktivasi         : ' + waktu,
    'ID Satu Data Siswa     : ' + preview.data.idSiswa,
    'Nama Lengkap           : ' + preview.data.nama,
    'Jenis Kelamin          : ' + preview.data.jk,
    'Kelas / Tingkat        : ' + preview.data.kelas,
    'NISN / NISM            : ' + preview.data.nisn + ' / ' + preview.data.nism,
    'Tempat, Tanggal Lahir  : ' + preview.data.tempatTanggalLahir,
    'Email Login Resmi      : ' + preview.data.emailLogin,
    'No. WhatsApp Siswa     : ' + preview.data.whatsappSiswa,
    'Nama Orang Tua / Wali  : ' + preview.data.namaOrangTua,
    'No. HP/WA Orang Tua    : ' + preview.data.whatsappOrangTua,
    'Alamat Tempat Tinggal  : ' + preview.data.alamat,
    'Mata Pelajaran Aktif   : ' + preview.data.mataPelajaran,
    '',
    'CATATAN PENTING:',
    '1. Kode Akses Sekali Login Anda telah hangus dan tidak dapat dipakai kembali.',
    '2. Untuk login berikutnya, gunakan Email Login (' + sw.email + ') beserta Kata Sandi Baru yang telah Anda buat.',
    '3. Simpan email ini sebagai bukti dan cadangan (backup) resmi data diri Anda.',
    '4. Bila terdapat kekeliruan data atau perubahan email di kemudian hari, hubungi Pengelola Utama: ' + senderAddr,
    '',
    'Wassalamu\'alaikum warahmatullahi wabarakatuh,',
    'Pengelola Utama LMS PAI ' + school,
    senderAddr
  ].join('\n');

  var rowsHtml = [
    ['ID Satu Data Siswa', preview.data.idSiswa],
    ['Nama Lengkap', preview.data.nama],
    ['Jenis Kelamin', preview.data.jk],
    ['Kelas / Tingkat', preview.data.kelas],
    ['NISN / NISM', preview.data.nisn + ' / ' + preview.data.nism],
    ['Tempat, Tanggal Lahir', preview.data.tempatTanggalLahir],
    ['Email Login Terdaftar', preview.data.emailLogin],
    ['No. WhatsApp Siswa', preview.data.whatsappSiswa],
    ['Nama Orang Tua / Wali', preview.data.namaOrangTua],
    ['No. WA Orang Tua / Wali', preview.data.whatsappOrangTua],
    ['Alamat Tempat Tinggal', preview.data.alamat],
    ['Mata Pelajaran Diikuti', preview.data.mataPelajaran],
    ['Waktu Aktivasi', waktu]
  ].map(function (r) {
    return '<tr><td style="padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:bold;width:38%;color:#334155;">' + r[0] + '</td><td style="padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;">' + r[1] + '</td></tr>';
  }).join('');

  var htmlBody =
    '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #cbd5e1;border-radius:14px;overflow:hidden;">' +
      '<div style="background:#065f46;color:#ffffff;padding:18px 22px;">' +
        '<div style="font-size:12px;opacity:0.9;font-weight:bold;">' + school + ' • NPSN 10648929</div>' +
        '<h2 style="margin:4px 0 0;font-size:18px;">Backup Data Diri & Bukti Aktivasi Akun LMS</h2>' +
      '</div>' +
      '<div style="padding:20px 22px;color:#1e293b;font-size:13px;line-height:1.6;">' +
        '<p>Assalamu\'alaikum warahmatullahi wabarakatuh,</p>' +
        '<p>Akun belajar Anda telah berhasil diaktifkan dan kata sandi baru telah disimpan. Berikut adalah arsip cadangan (<strong>backup data diri</strong>) yang tercatat pada Database Induk Satu Data:</p>' +
        '<table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:13px;">' + rowsHtml + '</table>' +
        '<div style="background:#ecfdf5;border:1px solid #a7f3d0;padding:12px 14px;border-radius:10px;color:#064e3b;font-size:12px;">' +
          '<strong>Informasi Login Selanjutnya:</strong><br/>' +
          '• Kode Akses Sekali Login telah dinonaktifkan secara permanen.<br/>' +
          '• Gunakan <strong>' + sw.email + '</strong> dan <strong>Kata Sandi Baru</strong> Anda setiap kali masuk.<br/>' +
          '• Pengelola Utama: <strong>' + senderAddr + '</strong>' +
        '</div>' +
      '</div>' +
    '</div>';

  try {
    var opts = {
      name: 'LMS PAI ' + school + ' (' + senderAddr + ')',
      replyTo: senderAddr,
      htmlBody: htmlBody
    };
    try {
      var aliases = GmailApp.getAliases();
      for (var i = 0; i < aliases.length; i++) {
        if (aliases[i].toLowerCase() === senderAddr.toLowerCase()) {
          opts.from = aliases[i];
          break;
        }
      }
      GmailApp.sendEmail(sw.email, subject, plainBody, opts);
    } catch (ge) {
      MailApp.sendEmail(sw.email, subject, plainBody, {
        name: opts.name,
        replyTo: opts.replyTo,
        htmlBody: htmlBody
      });
    }
    return { sent: true, error: null, preview: preview };
  } catch (err) {
    return { sent: false, error: String(err.message || err), preview: preview };
  }
}

function studentUser_(s) {
  return {
    role: 'siswa',
    id: s.id,
    nama: s.nama,
    email: s.email,
    kelas: s.kelas,
    gradeLevel: String(s.gradeLevel),
    jk: s.jk || 'L',
    nisn: s.nisn || '',
    nism: s.nism || '',
    tempatLahir: s.tempatLahir || '',
    tanggalLahir: s.tanggalLahir || '',
    namaOrtu: s.namaOrtu || '',
    hpOrtu: s.hpOrtu || '',
    alamat: s.alamat || '',
    accountStatus: s.accountStatus || 'aktif',
    backupEmailSentAt: s.backupEmailSentAt || '',
    registeredAt: s.registeredAt || '',
    approvedAt: s.approvedAt || '',
    mapel: json_(s.mapel, []),
    moduleAccessMode: s.moduleAccessMode || 'course_sequential',
    phone: s.phone,
    mustCompleteOnboarding: bool_(s.mustCompleteOnboarding) || s.accountStatus === 'sekali_login'
  };
}

function isSkippedStamp_(v) { return String(v || '').indexOf('SKIPPED|') === 0; }
function calcEffortFactor_(qCount) {
  var n = clamp_(num_(qCount, 30), 10, 30);
  return Math.round((0.8 + 0.2 * ((n - 10) / 20)) * 1000) / 1000;
}
function effortLabelOf_(qCount) {
  var n = clamp_(num_(qCount, 30), 10, 30);
  if (n >= 28) return 'Kesungguhan Penuh (100%)';
  if (n >= 22) return 'Kesungguhan Tinggi (' + Math.round(calcEffortFactor_(n) * 100) + '%)';
  if (n >= 15) return 'Kesungguhan Sedang (' + Math.round(calcEffortFactor_(n) * 100) + '%)';
  return 'Kesungguhan Dasar (' + Math.round(calcEffortFactor_(n) * 100) + '%)';
}
function shuffleArr_(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}
function pickBalancedQuestions_(qs, count) {
  var target = clamp_(num_(count, qs.length), 1, qs.length);
  if (target >= qs.length) return qs.slice();
  var pg = shuffleArr_(qs.filter(function (q) { return q.qType !== 'pgk'; }));
  var pgk = shuffleArr_(qs.filter(function (q) { return q.qType === 'pgk'; }));
  var wantPgk = Math.min(pgk.length, Math.max(1, Math.round(target * 0.2)));
  var wantPg = Math.min(pg.length, target - wantPgk);
  var chosen = pg.slice(0, wantPg).concat(pgk.slice(0, wantPgk));
  if (chosen.length < target) {
    var used = {};
    chosen.forEach(function (x) { used[x.id] = true; });
    var rest = shuffleArr_(qs.filter(function (x) { return !used[x.id]; }));
    chosen = chosen.concat(rest.slice(0, target - chosen.length));
  }
  return chosen.sort(function (a, b) { return num_(a.order, 0) - num_(b.order, 0); });
}
function requestsForStudent_(sw) {
  return readAll_('Permintaan').filter(function (r) {
    return (norm_(sw.email) && sameEmail_(r.email, sw.email)) ||
      (nz_(sw.nisn) && nz_(r.nisn) === nz_(sw.nisn)) ||
      (norm_(r.nama).toUpperCase() === norm_(sw.nama).toUpperCase() && norm_(r.kelas).toUpperCase() === norm_(sw.kelas).toUpperCase());
  }).map(stripRow_).sort(function (a, b) { return String(b.createdAt || '') < String(a.createdAt || '') ? -1 : 1; });
}
function practiceHistoryFor_(sw) {
  return readAll_('TestAttempts').filter(function (a) {
    return a.siswaId === sw.id && a.testType === 'practice';
  }).map(stripRow_).sort(function (a, b) { return String(b.submittedAt || '') < String(a.submittedAt || '') ? -1 : 1; }).slice(0, 30);
}

function aChangePassword_(b, actor) {
  var old = String(b.oldPassword || ''), nw = String(b.newPassword || '');
  if (nw.length < 8 || !/[A-Za-z]/.test(nw) || !/\d/.test(nw)) fail_('Password baru minimal 8 karakter dengan huruf dan angka.');
  var rec = actor.rec;
  if (rec.passwordHash !== hashPw_(old, rec.id)) fail_('Password lama salah.');
  rec.passwordHash = hashPw_(nw, rec.id);
  if (actor.role === 'guru') upsert_('Guru', 'id', stripRow_(rec)); else { rec.updatedAt = nowIso_(); upsert_('Siswa', 'id', stripRow_(rec)); }
  return { ok: true };
}

/* ============================ AKSES SISWA ============================ */
function activeSemesterIds_() {
  return readAll_('Semesters').filter(function (s) { return s.status === 'aktif'; }).map(function (s) { return s.id; });
}

function applyOverrideToModule_(mod, ov) {
  if (!ov) return mod;
  var m = stripRow_(mod);
  if (norm_(ov.title)) m.title = norm_(ov.title);
  if (ov.kkm !== '' && ov.kkm != null) m.kkm = clamp_(num_(ov.kkm, 75), 0, 100);
  if (ov.materialMode === 'replace' && norm_(ov.materialHtml)) {
    m.materialHtml = String(ov.materialHtml);
  } else if (ov.materialMode === 'append' && norm_(ov.materialHtml)) {
    m.materialHtml = String(m.materialHtml || '') + '<hr class="my-4"/><div class="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><h4>Materi Tambahan Khusus</h4>' + String(ov.materialHtml) + '</div>';
  }
  var ovW = json_(ov.weightsJson, null);
  if (ovW && typeof ovW === 'object') {
    m.weightsJson = JSON.stringify({
      reflection: num_(ovW.reflection, 15),
      independent: num_(ovW.independent, 25),
      project: num_(ovW.project, 20),
      test: num_(ovW.test, 40)
    });
  }
  var rf = json_(m.reflectionJson, {});
  var ind = json_(m.independentJson, {});
  var pr = json_(m.projectJson, {});
  if (norm_(ov.reflectionPrompt)) rf.prompt = norm_(ov.reflectionPrompt);
  if (norm_(ov.independentPrompt)) ind.prompt = norm_(ov.independentPrompt);
  if (norm_(ov.projectPrompt)) pr.prompt = norm_(ov.projectPrompt);
  if (ov.minWords !== '' && ov.minWords != null) {
    var mw = clamp_(num_(ov.minWords, 20), 5, 500);
    rf.minWords = mw; rf.customMinWords = mw;
    ind.minWords = mw; ind.customMinWords = mw;
  }
  m.reflectionJson = JSON.stringify(rf);
  m.independentJson = JSON.stringify(ind);
  m.projectJson = JSON.stringify(pr);
  return m;
}

function resolveModuleForStudent_(mod, sw) {
  if (!mod || !sw) return mod;
  var list = readAll_('ModuleOverrides');
  var clsOv = list.filter(function (o) { return o.moduleId === mod.id && o.scopeType === 'kelas' && norm_(o.scopeValue).toUpperCase() === norm_(sw.kelas).toUpperCase(); })[0];
  var stuOv = list.filter(function (o) { return o.moduleId === mod.id && o.scopeType === 'siswa' && o.scopeValue === sw.id; })[0];
  var out = mod;
  if (clsOv) out = applyOverrideToModule_(out, clsOv);
  if (stuOv) out = applyOverrideToModule_(out, stuOv);
  return out;
}

function syncProgressStudentMeta_(sw) {
  if (!sw) return;
  var rows = readAll_('Progress').filter(function (p) { return p.siswaId === sw.id; });
  if (!rows.length) return;
  var updated = rows.map(function (p) {
    var o = stripRow_(p);
    o.studentName = sw.nama;
    o.studentClass = sw.kelas;
    return o;
  });
  updateMany_('Progress', 'id', updated);
}

function studentModules_(sw) {
  var courses = readAll_('Courses');
  var mods = readAll_('Modules').filter(function (m) { return bool_(m.published); });
  if (sw.moduleAccessMode === 'specific_modules') {
    var al = json_(sw.allowedModulesJson, []);
    mods = mods.filter(function (m) { return al.indexOf(m.id) >= 0; });
  } else {
    var act = activeSemesterIds_();
    var mapel = json_(sw.mapel, []);
    var ok = courses.filter(function (c) { return act.indexOf(c.semesterId) >= 0 && String(c.gradeLevel) === String(sw.gradeLevel) && mapel.indexOf(c.subjectCode) >= 0; }).map(function (c) { return c.id; });
    mods = mods.filter(function (m) { return ok.indexOf(m.courseId) >= 0; });
  }
  return mods.map(function (m) { return resolveModuleForStudent_(m, sw); }).sort(function (a, b) { return a.courseId === b.courseId ? num_(a.order, 0) - num_(b.order, 0) : (a.courseId < b.courseId ? -1 : 1); });
}

function progressFor_(sw) {
  return readAll_('Progress').filter(function (p) { return p.siswaId === sw.id; });
}

function moduleLocked_(sw, mod, allMods, progList) {
  if (sw.moduleAccessMode === 'specific_modules') return '';
  var sameCourse = allMods.filter(function (m) { return m.courseId === mod.courseId; });
  var idx = sameCourse.map(function (m) { return m.id; }).indexOf(mod.id);
  if (idx <= 0) return '';
  var prev = sameCourse[idx - 1];
  var pp = progList.filter(function (p) { return p.moduleId === prev.id; })[0];
  if (pp && bool_(pp.passed)) return '';
  return 'Selesaikan dan lulus Modul ' + prev.order + ' terlebih dahulu.';
}

function weights_(m) {
  var w = json_(m.weightsJson, {});
  return { reflection: num_(w.reflection, 15), independent: num_(w.independent, 25), project: num_(w.project, 20), test: num_(w.test, 40) };
}
function stagesFor_(m) {
  var w = weights_(m);
  var st = ['pretest', 'material'];
  if (w.reflection > 0) st.push('reflection');
  if (w.independent > 0) st.push('independent');
  if (w.project > 0) st.push('project');
  st.push('test');
  return st;
}
function stageDone_(p, st) {
  if (!p) return false;
  if (st === 'pretest') return num_(p.pretestAttempts, 0) >= 1;
  if (st === 'material') return !!norm_(p.materialDoneAt);
  if (st === 'reflection') return !!norm_(p.reflectionSubmittedAt);
  if (st === 'independent') return !!norm_(p.independentSubmittedAt);
  if (st === 'project') return !!norm_(p.projectSubmittedAt);
  if (st === 'test') return num_(p.finalAttempts, 0) >= 1;
  return false;
}
function requireStage_(mod, p, stage) {
  var st = stagesFor_(mod);
  var i = st.indexOf(stage);
  if (i < 0) fail_('Tahap tidak digunakan pada modul ini.');
  for (var k = 0; k < i; k++) if (!stageDone_(p, st[k])) fail_('Selesaikan tahap sebelumnya terlebih dahulu.');
}

function requireModuleAccess_(sw, moduleId) {
  var mods = studentModules_(sw);
  var mod = mods.filter(function (m) { return m.id === moduleId; })[0];
  if (!mod) fail_('Anda tidak memiliki akses ke modul ini.');
  var plist = progressFor_(sw);
  var lock = moduleLocked_(sw, mod, mods, plist);
  if (lock) fail_(lock);
  var p = plist.filter(function (x) { return x.moduleId === moduleId; })[0] || null;
  return { mod: mod, progress: p };
}

function newProgress_(sw, mod) {
  return { id: sw.id + '|' + mod.id, siswaId: sw.id, studentName: sw.nama, studentClass: sw.kelas, courseId: mod.courseId, moduleId: mod.id,
    pretestAttempts: 0, pretestBest: '', finalAttempts: 0, finalBest: '', passed: 'false', strengthsJson: '[]', improvementsJson: '[]', updatedAt: nowIso_() };
}
function saveProgress_(p) { p.updatedAt = nowIso_(); upsert_('Progress', 'id', stripRow_(p)); }
function locked_(p) { return !!norm_(p && p.gradedBy) && bool_(p.passed) && false; }

function normalizeRubric_(kind, rawRubric) {
  var meta = RUBRIC_META[kind] || RUBRIC_META.reflection;
  if (Array.isArray(rawRubric) && rawRubric.length) return rawRubric;
  var obj = rawRubric && typeof rawRubric === 'object' ? rawRubric : {};
  return meta.map(function (m) {
    return { key: m.key, name: m.name, weight: m.weight, levels: obj[m.key] || { '4': 'Sangat baik', '3': 'Baik', '2': 'Cukup', '1': 'Perlu pendampingan' } };
  });
}

function clientModule_(m, forTeacher) {
  var rf = json_(m.reflectionJson, {}), ind = json_(m.independentJson, {}), pr = json_(m.projectJson, {});
  rf.rubric = normalizeRubric_('reflection', rf.rubric);
  ind.rubric = normalizeRubric_('independent', ind.rubric);
  pr.rubric = normalizeRubric_('project', pr.rubric);
  var out = {
    id: m.id, courseId: m.courseId, order: num_(m.order, 1), title: m.title, subtitle: m.subtitle, duration: m.duration, kkm: num_(m.kkm, 75),
    cpRef: m.cpRef, bookRef: m.bookRef, objectives: json_(m.objectivesJson, []), materialHtml: m.materialHtml, videoUrl: m.videoUrl, attachmentUrl: m.attachmentUrl,
    reflection: rf, independent: ind, project: pr, weights: weights_(m), pretestMax: num_(m.pretestMax, num_(setting_('pretestMax'), 3)), finalMax: num_(m.finalMax, num_(setting_('finalMax'), 2)),
    published: bool_(m.published), stages: stagesFor_(m)
  };
  if (forTeacher) out.aiRubricNotes = m.aiRubricNotes;
  return out;
}

function clientProgress_(p) {
  var o = stripRow_(p);
  ['reflectionSelfJson', 'reflectionLevelsJson', 'independentSelfJson', 'independentLevelsJson', 'projectSelfJson', 'projectLevelsJson', 'strengthsJson', 'improvementsJson', 'integrityJson'].forEach(function (k) {
    o[k.replace('Json', '')] = json_(o[k], (k.indexOf('Self') > 0 || k.indexOf('Levels') > 0 || k === 'integrityJson') ? {} : []);
    delete o[k];
  });
  delete o.independentDriveFileId; delete o.projectDriveFileId;
  ['pretestAttempts', 'pretestBest', 'finalAttempts', 'finalBest', 'reflectionScore', 'independentScore', 'projectScore', 'totalScore'].forEach(function (k) { o[k] = o[k] === '' ? null : num_(o[k], null); });
  o.passed = bool_(o.passed); o.integrityFlag = bool_(o.integrityFlag);
  return o;
}

function aStudentBootstrap_(b, actor) {
  var sw = actor.rec;
  var mods = studentModules_(sw);
  var plist = progressFor_(sw);
  var courses = readAll_('Courses');
  var used = {};
  var outMods = mods.map(function (m) {
    var cm = clientModule_(m, false);
    cm.lockReason = moduleLocked_(sw, m, mods, plist);
    used[m.courseId] = true;
    return cm;
  });
  var outCourses = courses.filter(function (c) { return used[c.id]; }).sort(function (a, b) { return num_(a.order, 0) - num_(b.order, 0); }).map(function (c) { return { id: c.id, semesterId: c.semesterId, subject: c.subject, subjectCode: c.subjectCode, gradeLevel: String(c.gradeLevel), title: c.title, description: c.description }; });
  return {
    ok: true,
    user: studentUser_(sw),
    info: publicInfo_(),
    courses: outCourses,
    modules: outMods,
    progress: plist.map(clientProgress_),
    semesters: readAll_('Semesters').map(stripRow_),
    myRequests: requestsForStudent_(sw),
    practiceHistory: practiceHistoryFor_(sw)
  };
}

function aSubmitProfileRequest_(b, actor) {
  var sw = actor.rec;
  var allowed = ['ganti_email', 'ubah_biodata', 'pindah_kelas', 'lupa_password', 'lainnya'];
  var tipe = allowed.indexOf(b.tipe) >= 0 ? b.tipe : 'ubah_biodata';
  var pesan = norm_(b.pesan);
  var emailBaru = norm_(b.emailBaru).toLowerCase();
  if (!pesan) fail_('Tuliskan rincian perubahan detail akun yang Anda ajukan.');
  if (emailBaru && !isEmail_(emailBaru)) fail_('Format email baru tidak valid.');
  appendMany_('Permintaan', [{
    id: uid_('R'),
    tipe: tipe,
    nama: sw.nama,
    kelas: sw.kelas,
    nisn: nz_(sw.nisn),
    email: emailBaru || sw.email || '',
    pesan: ((emailBaru ? '[Pengajuan Email Baru: ' + emailBaru + '] ' : '') + pesan).substring(0, 1500),
    status: 'baru',
    catatanGuru: '',
    createdAt: nowIso_(),
    handledAt: ''
  }]);
  return { ok: true, message: 'Pengajuan perubahan detail akun telah dikirim ke Portal Guru Mapel.', myRequests: requestsForStudent_(sw) };
}

function aSkipStage_(b, actor) {
  var kind = b.stage === 'reflection' || b.stage === 'independent' ? b.stage : '';
  if (!kind) fail_('Hanya tahap Refleksi dan Tugas Mandiri yang dapat dilewati.');
  var a = requireModuleAccess_(actor.rec, norm_(b.moduleId));
  var p = a.progress || newProgress_(actor.rec, a.mod);
  requireStage_(a.mod, p, kind);
  p[kind + 'Text'] = '[DILEWATI OLEH SISWA]';
  p[kind + 'SelfJson'] = '{}';
  p[kind + 'LevelsJson'] = '{}';
  p[kind + 'Score'] = 0;
  p[kind + 'Feedback'] = kind === 'reflection'
    ? 'Tahap Refleksi dilewati oleh siswa. Nilai komponen disesuaikan menjadi 0.'
    : 'Tahap Tugas Mandiri dilewati oleh siswa. Nilai komponen disesuaikan menjadi 0.';
  p[kind + 'SubmittedAt'] = 'SKIPPED|' + nowIso_();
  saveProgress_(p);
  return { ok: true, progress: clientProgress_(p) };
}

/* ============================ PEMBELAJARAN ============================ */
function aMaterialDone_(b, actor) {
  var a = requireModuleAccess_(actor.rec, norm_(b.moduleId));
  var p = a.progress || newProgress_(actor.rec, a.mod);
  requireStage_(a.mod, p, 'material');
  if (!p.materialDoneAt) p.materialDoneAt = nowIso_();
  saveProgress_(p);
  return { ok: true, progress: clientProgress_(p) };
}

function validateSelf_(self) {
  var out = {};
  ['c1', 'c2', 'c3', 'c4'].forEach(function (k) {
    var v = Number(self && self[k]);
    if (!(v >= 1 && v <= 4)) fail_('Lengkapi penilaian diri pada seluruh kriteria rubrik (1-4).');
    out[k] = Math.round(v);
  });
  return out;
}

function saveWritten_(b, actor, kind) {
  var a = requireModuleAccess_(actor.rec, norm_(b.moduleId));
  var p = a.progress || newProgress_(actor.rec, a.mod);
  requireStage_(a.mod, p, kind);
  if (norm_(p.gradedBy) && num_(p.finalAttempts, 0) >= 1) fail_('Modul ini sudah dinilai. Hubungi guru bila perlu merevisi jawaban.');
  var cfg = json_(a.mod[kind + 'Json'], {});
  var text = String(b.text || '').trim();
  var minW = cfg.customMinWords ? Math.max(5, num_(cfg.customMinWords, 20)) : 20;
  if (kind !== 'project' && wordCount_(text) < minW) fail_('Jawaban minimal ' + minW + ' kata (saat ini ' + wordCount_(text) + ' kata). Jelaskan pemahaman Anda dengan bahasa sendiri.');
  if (kind === 'project' && !text && !(b.fileData && b.fileData.base64) && !p.projectFileName) fail_('Isi penjelasan karya atau unggah berkas.');
  if (kind === 'project' && wordCount_(text) < 20 && !(b.fileData && b.fileData.base64) && !p.projectFileName) fail_('Penjelasan terlalu singkat (minimal 20 kata) atau unggah berkas karya.');
  if (!bool_(b.honesty)) fail_('Centang pernyataan keaslian jawaban terlebih dahulu.');
  var self = validateSelf_(b.self);
  p[kind + 'Text'] = text;
  p[kind + 'SelfJson'] = JSON.stringify(self);
  if (kind !== 'reflection' && b.fileData && b.fileData.base64 && b.fileData.fileName) {
    var up = saveFile_(a.mod, kind === 'project' ? 'Tugas Akhir Modul' : 'Tugas Mandiri', actor.rec, b.fileData);
    p[kind + 'FileName'] = up.fileName; p[kind + 'FileUrl'] = up.fileUrl; p[kind + 'DriveFileId'] = up.fileId;
  }
  p[kind + 'SubmittedAt'] = nowIso_();
  // revisi mengosongkan penilaian lama komponen ini
  p[kind + 'LevelsJson'] = ''; p[kind + 'Score'] = ''; p[kind + 'Feedback'] = '';
  inspectClientTelemetry_(actor.rec, a.mod, p, kind, b.telemetry, text);
  saveProgress_(p);
  return { ok: true, progress: clientProgress_(p) };
}
function aSubmitReflection_(b, actor) { return saveWritten_(b, actor, 'reflection'); }
function aSubmitIndependent_(b, actor) { return saveWritten_(b, actor, 'independent'); }
function aSubmitProject_(b, actor) { return saveWritten_(b, actor, 'project'); }

function saveFile_(mod, label, sw, fp) {
  var course = findBy_('Courses', 'id', mod.courseId);
  var root = null;
  try {
    if (course && norm_(course.driveFolderId)) root = DriveApp.getFolderById(course.driveFolderId);
  } catch (e) { root = null; }
  if (!root && course) {
    // Auto-create folder Drive sesuai Tahun Ajaran & Semester jika belum ada
    var sem = findBy_('Semesters', 'id', course.semesterId);
    if (sem && norm_(sem.tahunPelajaran)) {
      provisionAcademicYear_(sem.tahunPelajaran, { activateSemester: '' });
      __cache = {};
      course = findBy_('Courses', 'id', mod.courseId);
      try { if (course && norm_(course.driveFolderId)) root = DriveApp.getFolderById(course.driveFolderId); } catch (e2) { root = null; }
    }
  }
  if (!root) fail_('Folder Drive untuk mapel ini belum dapat diakses. Periksa izin Drive di Apps Script.');
  var mf = sub_(root, 'Modul ' + mod.order + ' - ' + String(mod.title).substring(0, 50));
  var tf = sub_(mf, label);
  var safe = String(fp.fileName).replace(/[\\\/:*?"<>|]/g, '-').substring(0, 80);
  var allowed = /\.(pdf|png|jpe?g|webp|docx?|pptx?|txt)$/i.test(safe);
  if (!allowed) fail_('Format berkas tidak didukung (PDF, gambar, DOC/DOCX, PPT/PPTX, TXT).');
  var bytes = Utilities.base64Decode(fp.base64);
  if (bytes.length > 8 * 1024 * 1024) fail_('Ukuran berkas maksimal 8 MB.');
  var blob = Utilities.newBlob(bytes, fp.mimeType || 'application/octet-stream', sw.kelas + '_' + sw.nama + '_' + safe);
  var f = tf.createFile(blob);
  return { fileId: f.getId(), fileName: safe, fileUrl: f.getUrl() };
}
function sub_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

/* ---------- Auto-Provision Tahun Ajaran, Semester & Folder Drive ---------- */
function parseAcademicYear_(tpRaw) {
  var clean = norm_(tpRaw).replace(/^TP\s*/i, '').replace('-', '/');
  var y1 = 0, y2 = 0;
  var m4 = /^(\d{4})\/(\d{4})$/.exec(clean);
  var m2 = /^(\d{2})\/(\d{2})$/.exec(clean);
  if (m4) { y1 = Number(m4[1]); y2 = Number(m4[2]); }
  else if (m2) { y1 = 2000 + Number(m2[1]); y2 = 2000 + Number(m2[2]); }
  else fail_('Format Tahun Pelajaran harus YYYY/YYYY (contoh: 2027/2028).');
  if (y2 !== y1 + 1) fail_('Tahun akhir harus 1 tahun setelah tahun awal (contoh: 2027/2028).');
  return {
    full: y1 + '/' + y2,
    startYear: String(y1),
    shortLabel: 'TP ' + String(y1).slice(-2) + '/' + String(y2).slice(-2),
    ganjilId: y1 + '-GANJIL',
    genapId: y1 + '-GENAP'
  };
}

function baseModuleIdOf_(moduleId) {
  return String(moduleId || '').replace(/^\d{4}-/, '');
}

function getDriveBaseParent_() {
  try {
    var tp26 = DriveApp.getFolderById(ROOT_TP_FOLDER_ID);
    var parents = tp26.getParents();
    if (parents.hasNext()) return parents.next();
  } catch (e) {}
  return DriveApp.getRootFolder();
}

function provisionAcademicYear_(tahunPelajaran, opts) {
  opts = opts || {};
  var py = parseAcademicYear_(tahunPelajaran);
  var baseParent = getDriveBaseParent_();
  var tpFolder = py.startYear === '2026' ? (function () { try { return DriveApp.getFolderById(ROOT_TP_FOLDER_ID); } catch (e) { return sub_(baseParent, py.shortLabel); } })() : sub_(baseParent, py.shortLabel);

  var created = { semesters: 0, courses: 0, modules: 0, tpFolderUrl: tpFolder.getUrl(), folders: [] };
  var defaultSpecs = [
    { code: 'AA10', subject: 'Akidah Akhlak', subjectCode: 'AA', gradeLevel: '10', title: 'Akidah Akhlak Kelas X', folder: 'AA-10', order: 1 },
    { code: 'FK10', subject: 'Fikih', subjectCode: 'FK', gradeLevel: '10', title: 'Fikih Kelas X', folder: 'FK-10', order: 2 },
    { code: 'AA11', subject: 'Akidah Akhlak', subjectCode: 'AA', gradeLevel: '11', title: 'Akidah Akhlak Kelas XI', folder: 'AA-11', order: 3 },
    { code: 'AA12', subject: 'Akidah Akhlak', subjectCode: 'AA', gradeLevel: '12', title: 'Akidah Akhlak Kelas XII', folder: 'AA-12', order: 4 }
  ];
  var semDefs = [
    { id: py.ganjilId, semester: 'Ganjil', suffix: 'S1', folderName: 'Semester Ganjil', label: 'Semester Ganjil TP ' + py.full },
    { id: py.genapId, semester: 'Genap', suffix: 'S2', folderName: 'Semester Genap', label: 'Semester Genap TP ' + py.full }
  ];

  var existingSems = readAll_('Semesters');
  var existingCourses = readAll_('Courses');
  var existingMods = readAll_('Modules');
  var newModsToAppend = [];

  semDefs.forEach(function (sd) {
    var semFolder = sub_(tpFolder, sd.folderName);
    var upFolder = sub_(semFolder, 'Upload Tugas Siswa');
    created.folders.push(py.shortLabel + '/' + sd.folderName + '/Upload Tugas Siswa');

    var curSem = existingSems.filter(function (x) { return x.id === sd.id; })[0];
    var semObj = curSem ? stripRow_(curSem) : { id: sd.id, label: sd.label, tahunPelajaran: py.full, semester: sd.semester, status: 'draft' };
    semObj.label = sd.label;
    semObj.tahunPelajaran = py.full;
    semObj.semester = sd.semester;
    semObj.driveFolderId = semFolder.getId();
    semObj.driveFolderUrl = semFolder.getUrl();
    semObj.uploadFolderId = upFolder.getId();
    semObj.uploadFolderUrl = upFolder.getUrl();
    upsert_('Semesters', 'id', semObj);
    if (!curSem) created.semesters++;

    defaultSpecs.forEach(function (sp, idx) {
      var mapelFolder = sub_(upFolder, sp.folder);
      var cid = py.startYear === '2026' ? (sp.code + '-' + sd.suffix) : (py.startYear + '-' + sp.code + '-' + sd.suffix);
      var baseCid = sp.code + '-' + sd.suffix;
      var curCourse = existingCourses.filter(function (c) { return c.id === cid; })[0];
      var courseObj = curCourse ? stripRow_(curCourse) : {
        id: cid, semesterId: sd.id, subject: sp.subject, subjectCode: sp.subjectCode, gradeLevel: sp.gradeLevel,
        title: sp.title, description: sp.title + ' — ' + sd.label, order: (sd.suffix === 'S1' ? 0 : 10) + idx + 1,
        cpRef: 'KMA 1503/2025', bookRef: 'Erlangga'
      };
      courseObj.driveFolderId = mapelFolder.getId();
      courseObj.driveFolderUrl = mapelFolder.getUrl();
      upsert_('Courses', 'id', courseObj);
      if (!curCourse) created.courses++;

      var hasMods = existingMods.some(function (m) { return m.courseId === cid; });
      if (!hasMods) {
        var baseMods = existingMods.filter(function (m) { return m.courseId === baseCid; });
        baseMods.forEach(function (bm) {
          var newMid = py.startYear + '-' + baseModuleIdOf_(bm.id);
          if (!existingMods.some(function (x) { return x.id === newMid; })) {
            var cp = stripRow_(bm);
            cp.id = newMid;
            cp.courseId = cid;
            cp.createdAt = nowIso_();
            newModsToAppend.push(cp);
            created.modules++;
          }
        });
      }
    });
  });

  if (newModsToAppend.length) appendMany_('Modules', newModsToAppend);

  if (opts.activateSemester === 'ganjil' || opts.activateSemester === 'genap') {
    __cache = {};
    var targetId = opts.activateSemester === 'genap' ? py.genapId : py.ganjilId;
    var allSems = readAll_('Semesters');
    updateMany_('Semesters', 'id', allSems.map(function (x) {
      var o = stripRow_(x);
      o.status = x.id === targetId ? 'aktif' : (x.status === 'aktif' ? 'selesai' : x.status);
      return o;
    }));
  }
  __cache = {};
  return { tahunPelajaran: py.full, folderName: py.shortLabel, tpFolderUrl: tpFolder.getUrl(), ganjilId: py.ganjilId, genapId: py.genapId, created: created };
}

function tProvisionAcademicYear_(b, actor) {
  var res = provisionAcademicYear_(b.tahunPelajaran, { activateSemester: b.activateSemester || 'ganjil' });
  audit_(actor.rec.email, 'buat_tahun_ajaran', res.tahunPelajaran, res.folderName + ' (+' + res.created.semesters + ' sem, +' + res.created.courses + ' mapel, +' + res.created.modules + ' modul)');
  return { ok: true, tahunPelajaran: res.tahunPelajaran, folderName: res.folderName, tpFolderUrl: res.tpFolderUrl, ganjilId: res.ganjilId, genapId: res.genapId, created: res.created };
}

/* ---------- Tes (pre-test & tes akhir) ---------- */
function questionsFor_(moduleId, testType) {
  var all = readAll_('Questions');
  var qs = all.filter(function (q) { return q.moduleId === moduleId && (!testType || q.testType === testType); });
  if (!qs.length) {
    var baseId = baseModuleIdOf_(moduleId);
    if (baseId !== moduleId) {
      qs = all.filter(function (q) { return q.moduleId === baseId && (!testType || q.testType === testType); });
    }
  }
  return qs.sort(function (a, b) { return num_(a.order, 0) - num_(b.order, 0); });
}
function publicQ_(q) {
  return { id: q.id, type: q.qType, text: q.text, options: json_(q.optionsJson, []), topic: q.topic };
}
function attemptsOf_(sw, moduleId, testType) {
  return readAll_('TestAttempts').filter(function (a) { return a.siswaId === sw.id && a.moduleId === moduleId && a.testType === testType; });
}
function maxAttempts_(mod, testType) {
  return testType === 'pretest' ? num_(mod.pretestMax, num_(setting_('pretestMax'), 3)) : num_(mod.finalMax, num_(setting_('finalMax'), 2));
}

function aGetTest_(b, actor) {
  var tt = b.testType === 'final' ? 'final' : 'pretest';
  var a = requireModuleAccess_(actor.rec, norm_(b.moduleId));
  var p = a.progress || newProgress_(actor.rec, a.mod);
  if (tt === 'final') requireStage_(a.mod, p, 'test');
  var done = attemptsOf_(actor.rec, a.mod.id, tt).length;
  var max = maxAttempts_(a.mod, tt);
  if (done >= max) fail_('Kesempatan mengerjakan sudah habis (' + max + 'x). Hubungi guru bila perlu tambahan kesempatan.');
  var rawQs = questionsFor_(a.mod.id, tt);
  if (!rawQs.length) fail_('Soal belum tersedia untuk modul ini. Hubungi guru.');
  var qs = tt === 'final' ? pickBalancedQuestions_(rawQs, clamp_(num_(b.questionCount, 30), 10, Math.min(30, rawQs.length))) : rawQs;
  var mapped = qs.map(function (q) {
    var pub = publicQ_(q);
    if (tt === 'final') pub.options = shuffleArr_(pub.options || []);
    return pub;
  });
  if (tt === 'final') mapped = shuffleArr_(mapped);
  var eff = tt === 'final' ? calcEffortFactor_(mapped.length) : 1;
  return {
    ok: true,
    testType: tt,
    attemptNo: done + 1,
    maxAttempts: max,
    questionCount: mapped.length,
    effortFactor: eff,
    effortLabel: effortLabelOf_(mapped.length),
    questions: mapped,
    notice: tt === 'pretest'
      ? 'PRE-TEST: hanya untuk mengukur kesiapan awal. Nilai pre-test TIDAK mempengaruhi nilai akhir modul.'
      : 'TES AKHIR MODUL (' + mapped.length + ' SOAL — ' + effortLabelOf_(mapped.length) + '): Soal & opsi diacak unik untuk Anda dan dilindungi mode Anti-OCR.'
  };
}

function scoreQuestion_(q, chosen) {
  var key = json_(q.answerJson, []);
  chosen = (Array.isArray(chosen) ? chosen : []).filter(function (x, i, arr) { return arr.indexOf(x) === i; });
  if (q.qType === 'pg') return chosen.length === 1 && chosen[0] === key[0] ? 1 : 0;
  var good = chosen.filter(function (c) { return key.indexOf(c) >= 0; }).length;
  var bad = chosen.length - good;
  return clamp_((good - bad) / key.length, 0, 1);
}

function aSubmitTest_(b, actor) {
  var tt = b.testType === 'final' ? 'final' : 'pretest';
  var a = requireModuleAccess_(actor.rec, norm_(b.moduleId));
  var p = a.progress || newProgress_(actor.rec, a.mod);
  if (tt === 'final') requireStage_(a.mod, p, 'test');
  var prev = attemptsOf_(actor.rec, a.mod.id, tt);
  var max = maxAttempts_(a.mod, tt);
  if (prev.length >= max) fail_('Kesempatan mengerjakan sudah habis.');
  var qs = questionsFor_(a.mod.id, tt);
  if (tt === 'final' && Array.isArray(b.questionIds) && b.questionIds.length >= 10) {
    var idMap = {};
    b.questionIds.forEach(function (id) { idMap[id] = true; });
    var sub = qs.filter(function (q) { return idMap[q.id]; });
    if (sub.length >= 10) qs = sub;
  }
  if (!qs.length) fail_('Soal belum tersedia.');
  var ans = b.answers || {};
  var total = qs.length, sum = 0, correctFull = 0, perTopic = {}, review = [];
  qs.forEach(function (q) {
    var pt = scoreQuestion_(q, ans[q.id]);
    sum += pt;
    if (pt === 1) correctFull++;
    var t = q.topic || 'Umum';
    perTopic[t] = perTopic[t] || { benar: 0, total: 0 };
    perTopic[t].total++; perTopic[t].benar += pt;
    review.push({ id: q.id, point: pt, chosen: Array.isArray(ans[q.id]) ? ans[q.id] : [], topic: t });
  });
  var rawScore = Math.round(sum / total * 100);
  var effortFactor = tt === 'final' ? calcEffortFactor_(total) : 1;
  var score = tt === 'final' ? Math.round(rawScore * effortFactor) : rawScore;
  var no = prev.length + 1;
  appendMany_('TestAttempts', [{ id: actor.rec.id + '|' + a.mod.id + '|' + tt + '|' + no, siswaId: actor.rec.id, moduleId: a.mod.id, testType: tt, attemptNo: no, answersJson: JSON.stringify(ans), score: score, correct: correctFull, total: total, submittedAt: nowIso_() }]);
  var res = {
    ok: true,
    testType: tt,
    attemptNo: no,
    maxAttempts: max,
    score: score,
    rawScore: rawScore,
    effortFactor: effortFactor,
    effortLabel: effortLabelOf_(total),
    correct: correctFull,
    total: total,
    topics: Object.keys(perTopic).map(function (k) { return { topic: k, benar: Math.round(perTopic[k].benar * 10) / 10, total: perTopic[k].total }; })
  };
  if (tt === 'pretest') {
    p.pretestAttempts = no; p.pretestBest = Math.max(num_(p.pretestBest, 0), score); if (!p.pretestDoneAt) p.pretestDoneAt = nowIso_();
    saveProgress_(p);
    if (no >= max) {
      res.reveal = review.map(function (r) { var q = qs.filter(function (x) { return x.id === r.id; })[0]; return { id: r.id, point: r.point, answer: json_(q.answerJson, []), explanation: q.explanation, chosen: r.chosen }; });
    } else {
      res.reviewPoints = review.map(function (r) { return { id: r.id, point: r.point }; });
    }
    res.progress = clientProgress_(p);
    return res;
  }
  p.finalAttempts = no; p.finalBest = Math.max(num_(p.finalBest, 0), score); p.finalDoneAt = nowIso_();
  var tel = b.telemetry && typeof b.telemetry === 'object' ? b.telemetry : {};
  tel.questionCount = total;
  inspectClientTelemetry_(actor.rec, a.mod, p, 'final', tel, '');
  inspectQuizCollusion_(actor.rec, a.mod, p, ans);
  saveProgress_(p);
  var fin = finalizeModule_(actor.rec, a.mod, p.id, false);
  res.progress = clientProgress_(fin.progress);
  res.aiWarning = fin.warning || null;
  res.verifyPrompt = {
    topic: (res.topics && res.topics[0] && res.topics[0].topic) || a.mod.title,
    moduleTitle: a.mod.title
  };
  return res;
}

function aSubmitQuickVerify_(b, actor) {
  var a = requireModuleAccess_(actor.rec, norm_(b.moduleId));
  var p = a.progress || newProgress_(actor.rec, a.mod);
  var txt = norm_(b.text);
  var timedOut = bool_(b.timedOut);
  var skipped = bool_(b.skipped);
  var wc = wordCount_(txt);
  inspectClientTelemetry_(actor.rec, a.mod, p, 'verifikasi_kilat', b.telemetry || {}, txt);
  if (timedOut || skipped || wc < 6) {
    pushIntegrityFlag_(
      p,
      'QUICK_VERIFY_FAIL',
      'verifikasi_kilat',
      'berat',
      25,
      timedOut
        ? 'Gagal menyelesaikan Verifikasi Pemahaman Kilat (30 detik habis) pasca-tes. Indikasi tidak memahami jawaban sendiri / bantuan kamera AI eksternal.'
        : 'Verifikasi Pemahaman Kilat dilewati atau jawaban terlalu singkat (< 6 kata). Indikasi tidak memahami jawaban sendiri.'
    );
  } else {
    var ig = getIntegrityObj_(p);
    ig.quickVerifyText = txt;
    ig.quickVerifyPassed = true;
    p.integrityJson = JSON.stringify(ig);
    recomputeIntegritySummary_(p);
  }
  saveProgress_(p);
  return { ok: true, progress: clientProgress_(p) };
}

function aGetPractice_(b, actor) {
  var mods = studentModules_(actor.rec);
  var targetIds = mods.map(function (m) { return m.id; });
  if (b.moduleId && b.moduleId !== 'all') {
    targetIds = targetIds.filter(function (id) { return id === b.moduleId; });
  } else if (b.courseId && b.courseId !== 'all') {
    targetIds = mods.filter(function (m) { return m.courseId === b.courseId; }).map(function (m) { return m.id; });
  }
  var baseIds = {};
  targetIds.forEach(function (id) { baseIds[id] = true; baseIds[baseModuleIdOf_(id)] = true; });
  var pool = readAll_('Questions').filter(function (q) { return !!baseIds[q.moduleId]; });
  if (!pool.length) fail_('Bank soal latihan belum tersedia untuk pilihan ini.');
  var count = clamp_(num_(b.count, 10), 5, Math.min(30, pool.length));
  var picked = shuffleArr_(pool).slice(0, count).map(function (q) {
    var pub = publicQ_(q);
    pub.moduleId = q.moduleId;
    return pub;
  });
  return { ok: true, questions: picked, totalAvailable: pool.length };
}

function aSubmitPractice_(b, actor) {
  var qIds = Array.isArray(b.questionIds) ? b.questionIds : [];
  var ans = b.answers || {};
  var qMap = {};
  readAll_('Questions').forEach(function (q) { qMap[q.id] = q; });
  var qs = qIds.map(function (id) { return qMap[id]; }).filter(function (x) { return !!x; });
  if (!qs.length) fail_('Data soal latihan tidak ditemukan.');
  var sum = 0, correctFull = 0, perTopic = {}, review = [];
  qs.forEach(function (q) {
    var pt = scoreQuestion_(q, ans[q.id]);
    sum += pt;
    if (pt === 1) correctFull++;
    var t = q.topic || 'Umum';
    perTopic[t] = perTopic[t] || { benar: 0, total: 0 };
    perTopic[t].total++; perTopic[t].benar += pt;
    review.push({
      id: q.id,
      type: q.qType,
      text: q.text,
      options: json_(q.optionsJson, []),
      topic: t,
      point: pt,
      chosen: Array.isArray(ans[q.id]) ? ans[q.id] : [],
      answer: json_(q.answerJson, []),
      explanation: q.explanation
    });
  });
  var score = Math.round(sum / qs.length * 100);
  var label = norm_(b.label) || 'Latihan Campuran';
  appendMany_('TestAttempts', [{
    id: uid_('PR'),
    siswaId: actor.rec.id,
    moduleId: label.substring(0, 80),
    testType: 'practice',
    attemptNo: 1,
    answersJson: '',
    score: score,
    correct: correctFull,
    total: qs.length,
    submittedAt: nowIso_()
  }]);
  return {
    ok: true,
    score: score,
    correct: correctFull,
    total: qs.length,
    label: label,
    topics: Object.keys(perTopic).map(function (k) { return { topic: k, benar: Math.round(perTopic[k].benar * 10) / 10, total: perTopic[k].total }; }),
    review: review,
    practiceHistory: practiceHistoryFor_(actor.rec)
  };
}

/* ============================ PENILAIAN (RUBRIK + AI) ============================ */
function rubricOf_(mod, kind) {
  var cfg = json_(mod[kind + 'Json'], {});
  return normalizeRubric_(kind, cfg.rubric);
}
function levelsToScore_(rubric, levels) {
  var tw = 0, sum = 0;
  rubric.forEach(function (c) {
    var lv = String(levels && levels[c.key] != null ? levels[c.key] : '');
    if (!LEVEL_POINTS[lv]) return;
    tw += num_(c.weight, 0); sum += num_(c.weight, 0) * LEVEL_POINTS[lv];
  });
  return tw ? Math.round(sum / tw) : null;
}
function predicate_(s) { return s >= 90 ? 'A (Sangat Baik)' : s >= 80 ? 'B (Baik)' : s >= 70 ? 'C (Cukup)' : 'D (Perlu Penguatan)'; }

function computeTotal_(mod, p) {
  var w = weights_(mod);
  var parts = [['reflection', p.reflectionScore], ['independent', p.independentScore], ['project', p.projectScore], ['test', p.finalBest]];
  var tw = 0, sum = 0, missing = false;
  parts.forEach(function (pr) {
    if (w[pr[0]] <= 0) return;
    var v = pr[1];
    if (v === '' || v == null || isNaN(Number(v))) { missing = true; return; }
    tw += w[pr[0]]; sum += w[pr[0]] * Number(v);
  });
  if (missing || !tw) return null;
  return Math.round(sum / tw);
}

function applyTotals_(mod, p, gradedBy) {
  var total = computeTotal_(mod, p);
  if (total == null) { p.totalScore = ''; p.predicate = ''; p.passed = 'false'; return p; }
  p.totalScore = total; p.predicate = predicate_(total); p.passed = total >= num_(mod.kkm, 75) ? 'true' : 'false';
  if (gradedBy) p.gradedBy = gradedBy;
  recomputeIntegritySummary_(p);
  return p;
}

/* ============================ INTEGRITAS, ANTI-AI & ANTI-KERJA SAMA ============================ */
var CANARY_MARKERS_ = ['refleksi-terpandu-muba', 'konteks-evaluasi-muba', 'pengecoh-ai-mansamuba'];

function normalizeForSim_(txt) {
  return String(txt || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
function ngramMap_(txt) {
  var words = normalizeForSim_(txt).split(' ').filter(Boolean);
  var m = {};
  if (words.length < 3) { if (words.length) m[words.join(' ')] = true; return m; }
  for (var i = 0; i <= words.length - 3; i++) m[words.slice(i, i + 3).join(' ')] = true;
  return m;
}
function jaccardSim_(a, b) {
  var mA = ngramMap_(a), mB = ngramMap_(b);
  var kA = Object.keys(mA), kB = Object.keys(mB);
  if (!kA.length || !kB.length) return 0;
  var inter = 0;
  kA.forEach(function (k) { if (mB[k]) inter++; });
  var uni = kA.length + kB.length - inter;
  return uni ? inter / uni : 0;
}
function getIntegrityObj_(p) {
  var ig = json_(p.integrityJson, null);
  if (!ig || typeof ig !== 'object') ig = { flagged: false, severity: 'bersih', penalty: 0, reportedScore: null, authenticScore: null, deviceId: '', flags: [] };
  if (!Array.isArray(ig.flags)) ig.flags = [];
  return ig;
}
function recomputeIntegritySummary_(p) {
  var ig = getIntegrityObj_(p);
  var uniq = {};
  var maxSev = 'bersih';
  ig.flags.forEach(function (f) {
    uniq[f.code] = Math.max(uniq[f.code] || 0, num_(f.penalty, 0));
    if (f.severity === 'berat') maxSev = 'berat';
    else if (f.severity === 'sedang' && maxSev !== 'berat') maxSev = 'sedang';
    else if (f.severity === 'ringan' && maxSev === 'bersih') maxSev = 'ringan';
  });
  var sumPen = Object.keys(uniq).reduce(function (acc, k) { return acc + uniq[k]; }, 0);
  ig.penalty = Math.min(65, sumPen);
  ig.flagged = ig.flags.length > 0;
  ig.severity = ig.flagged ? maxSev : 'bersih';
  if (p.totalScore !== '' && p.totalScore != null && !isNaN(Number(p.totalScore))) {
    ig.reportedScore = Number(p.totalScore);
    ig.authenticScore = ig.flagged ? Math.max(10, ig.reportedScore - ig.penalty) : ig.reportedScore;
  }
  p.integrityFlag = ig.flagged ? 'true' : 'false';
  p.integrityJson = JSON.stringify(ig);
  return ig;
}
function pushIntegrityFlag_(p, code, stage, severity, penalty, message) {
  var ig = getIntegrityObj_(p);
  var dup = ig.flags.filter(function (f) { return f.code === code && f.stage === stage; })[0];
  if (dup) { dup.message = message; dup.penalty = Math.max(num_(dup.penalty, 0), penalty); dup.detectedAt = nowIso_(); }
  else ig.flags.push({ code: code, stage: stage, severity: severity, penalty: penalty, message: message, detectedAt: nowIso_() });
  p.integrityJson = JSON.stringify(ig);
  recomputeIntegritySummary_(p);
}
function inspectClientTelemetry_(sw, mod, p, stage, telemetry, text) {
  var t = telemetry && typeof telemetry === 'object' ? telemetry : {};
  var ig = getIntegrityObj_(p);
  var devId = norm_(t.deviceId);
  if (devId) { ig.deviceId = devId; p.integrityJson = JSON.stringify(ig); }
  if (text) {
    var low = String(text).toLowerCase();
    var hit = CANARY_MARKERS_.filter(function (m) { return low.indexOf(m) >= 0; })[0];
    var hasZw = /[\u200B\u200C\u200D\uFEFF]/.test(String(text));
    if (hit || hasZw) {
      pushIntegrityFlag_(p, 'AI_DECOY_CANARY', stage, 'berat', 35, 'Terdeteksi jebakan pengecoh AI pada ' + stage + ' (' + (hit ? 'frasa umpan AI terbaca' : 'watermark tersembunyi disalin') + '). Indikasi kuat menggunakan pemindai/ekstensi AI.');
    }
  }
  if (t.honeypotTriggered) pushIntegrityFlag_(p, 'AI_HONEYPOT', stage, 'berat', 35, 'Jebakan anti-automasi (honeypot tersembunyi) terpicu pada ' + stage + '. Indikasi pengerjaan oleh ekstensi/bot AI Chrome.');
  if (num_(t.untrustedEvents, 0) >= 1 || t.webdriver) pushIntegrityFlag_(p, 'AI_AUTOMATION', stage, 'berat', 30, 'Terdeteksi interaksi otomatis non-manusia (' + num_(t.untrustedEvents, 0) + ' klik/ketikan sintetis' + (t.webdriver ? ', webdriver' : '') + ') pada ' + stage + '.');
  if (num_(t.bulkInserts, 0) >= 1) pushIntegrityFlag_(p, 'BULK_INJECT', stage, 'berat', 25, 'Terdeteksi penyisipan teks massal instan (' + num_(t.bulkInserts, 0) + 'x) tanpa mengetik wajar pada ' + stage + '.');
  if (text && wordCount_(text) >= 20 && num_(t.keystrokes, 0) > 0 && num_(t.keystrokes, 0) < wordCount_(text) * 1.4) pushIntegrityFlag_(p, 'LOW_KEYSTROKE', stage, 'sedang', 20, 'Jumlah ketikan keyboard (' + t.keystrokes + ') tidak wajar untuk tulisan ' + wordCount_(text) + ' kata pada ' + stage + '.');
  if (num_(t.copyAttempts, 0) >= 1 || num_(t.pasteAttempts, 0) >= 1) pushIntegrityFlag_(p, 'COPY_PASTE', stage, 'sedang', 15, 'Terdeteksi percobaan salin/tempel (' + num_(t.copyAttempts, 0) + 'x salin, ' + num_(t.pasteAttempts, 0) + 'x tempel) pada ' + stage + '.');
  if (num_(t.tabSwitches, 0) >= 2 || num_(t.awayMs, 0) >= 15000) pushIntegrityFlag_(p, 'TAB_SWITCH', stage, 'sedang', 15, 'Terdeteksi ' + num_(t.tabSwitches, 0) + 'x berpindah tab/jendela (' + Math.round(num_(t.awayMs, 0) / 1000) + ' detik di luar halaman) saat mengerjakan ' + stage + '.');
  if (stage === 'final' && num_(t.questionCount, 0) >= 10 && num_(t.elapsedSec, 0) > 0 && (num_(t.elapsedSec, 0) / num_(t.questionCount, 0)) < 2.5) {
    pushIntegrityFlag_(p, 'BOT_SPEED', stage, 'berat', 25, 'Kecepatan pengerjaan Tes Akhir tidak wajar (' + (num_(t.elapsedSec, 0) / num_(t.questionCount, 0)).toFixed(1) + ' detik/soal).');
  }
  if (num_(t.fullscreenExits, 0) >= 1) {
    pushIntegrityFlag_(p, 'FULLSCREEN_EXIT', stage, 'sedang', 15, 'Terdeteksi ' + num_(t.fullscreenExits, 0) + 'x keluar dari mode Layar Penuh saat mengerjakan ' + stage + '.');
  }
  if (num_(t.handsOffScanCount, 0) >= 2) {
    pushIntegrityFlag_(p, 'CAMERA_SCAN_PATTERN', stage, 'berat', 25, 'Terdeteksi pola pemindaian kamera eksternal / Google Lens (' + num_(t.handsOffScanCount, 0) + 'x jeda lepas tangan >12 detik diikuti klik jawaban instan) pada ' + stage + '.');
  }
  var allProg = readAll_('Progress');
  if (devId) {
    var nowMs = Date.now();
    var sameDev = allProg.filter(function (o) {
      if (o.siswaId === sw.id) return false;
      var oig = json_(o.integrityJson, {});
      if (oig.deviceId !== devId) return false;
      return o.moduleId === mod.id || Math.abs(nowMs - new Date(o.updatedAt || 0).getTime()) < 24 * 3600000;
    })[0];
    if (sameDev) pushIntegrityFlag_(p, 'IMPERSONATION_DEVICE', stage, 'berat', 35, 'Indikasi joki / mengerjakan milik siswa lain: perangkat yang sama digunakan bersama akun ' + sameDev.studentName + ' (' + sameDev.studentClass + ').');
  }
  if (text && wordCount_(text) >= 15 && ['reflection', 'independent', 'project'].indexOf(stage) >= 0) {
    var bestSim = 0, bestOther = null;
    allProg.forEach(function (o) {
      if (o.moduleId !== mod.id || o.siswaId === sw.id || !norm_(o[stage + 'Text']) || isSkippedStamp_(o[stage + 'SubmittedAt'])) return;
      var sim = jaccardSim_(text, o[stage + 'Text']);
      if (sim > bestSim) { bestSim = sim; bestOther = o; }
    });
    if (bestSim >= 0.55 && bestOther) {
      pushIntegrityFlag_(p, 'COLLUSION_ESSAY', stage, 'berat', 30, 'Indikasi kerja sama / plagiarisme pada ' + stage + ': kemiripan teks ' + Math.round(bestSim * 100) + '% dengan ' + bestOther.studentName + ' (' + bestOther.studentClass + ').');
    }
  }
}
function inspectQuizCollusion_(sw, mod, p, answers) {
  var ans = answers || {};
  var qIds = Object.keys(ans);
  if (qIds.length < 10) return;
  var nowMs = Date.now();
  var recent = readAll_('TestAttempts').filter(function (a) {
    return a.moduleId === mod.id && a.testType === 'final' && a.siswaId !== sw.id && norm_(a.answersJson) && Math.abs(nowMs - new Date(a.submittedAt || 0).getTime()) <= 20 * 60000;
  });
  for (var i = 0; i < recent.length; i++) {
    var oAns = json_(recent[i].answersJson, {});
    var common = 0, same = 0;
    qIds.forEach(function (qid) {
      if (!oAns[qid]) return;
      common++;
      if (JSON.stringify((ans[qid] || []).slice().sort()) === JSON.stringify((oAns[qid] || []).slice().sort())) same++;
    });
    if (common >= 10 && (same / common) >= 0.88) {
      var oStu = findBy_('Siswa', 'id', recent[i].siswaId);
      pushIntegrityFlag_(p, 'COLLUSION_QUIZ', 'final', 'berat', 25, 'Indikasi kerja sama Tes Akhir: ' + Math.round((same / common) * 100) + '% pola jawaban identik dalam selang waktu berdekatan dengan ' + (oStu ? (oStu.nama + ' (' + oStu.kelas + ')') : recent[i].siswaId) + '.');
      break;
    }
  }
}

function heuristicRubricFallback_(mod, obj) {
  var matWords = stripHtml_(mod.materialHtml).toLowerCase().match(/[a-z]{6,}/g) || [];
  var concepts = {};
  matWords.slice(0, 120).forEach(function (w) { concepts[w] = true; });
  var conceptList = Object.keys(concepts).slice(0, 40);

  ['reflection', 'independent', 'project'].forEach(function (k) {
    if (isSkippedStamp_(obj[k + 'SubmittedAt'])) {
      obj[k + 'LevelsJson'] = '{}';
      obj[k + 'Score'] = 0;
      obj[k + 'Feedback'] = 'Tahap ini dilewati oleh siswa. Nilai komponen disesuaikan menjadi 0.';
      return;
    }
    if (weights_(mod)[k] <= 0 || !norm_(obj[k + 'SubmittedAt'])) return;
    var txt = String(obj[k + 'Text'] || '');
    var wc = wordCount_(txt);
    var minW = 20;
    var hasFile = k !== 'reflection' && !!norm_(obj[k + 'FileName']);
    var low = txt.toLowerCase();
    var hits = conceptList.filter(function (c) { return low.indexOf(c) >= 0; }).length;
    var selfObj = json_(obj[k + 'SelfJson'], {});

    var earnest = wc >= 45 ? 4 : (wc >= 30 ? 3 : (wc >= minW || hasFile ? 3 : 2));
    var c1 = clamp_((hits >= 4 ? earnest : Math.min(earnest, 3)) + (hits >= 7 ? 1 : 0), 1, 4);
    var personalMarkers = /(saya|aku|kami|belajar|memahami|pelajari|di kelas|di rumah|madrasah|sekayu|muba|orang tua|guru|teman|pengalaman|niat|amal)/i.test(txt);
    var c2 = clamp_(personalMarkers ? earnest : Math.max(2, earnest - 1), 1, 4);
    var c3 = clamp_(wc >= 35 && hits >= 2 ? earnest : Math.max(2, earnest - 1), 1, 4);
    var c4 = clamp_(hasFile || wc >= 25 ? earnest : 2, 1, 4);
    var lv = {
      c1: Math.round((c1 * 2 + clamp_(num_(selfObj.c1, c1), 1, 4)) / 3),
      c2: c2,
      c3: c3,
      c4: c4
    };
    obj[k + 'LevelsJson'] = JSON.stringify(lv);
    obj[k + 'Score'] = levelsToScore_(rubricOf_(mod, k), lv);
    obj[k + 'Feedback'] = 'Penilaian berbasis kesungguhan & niat belajar (' + wc + ' kata). Pertanyaan penuntun: Poin terpenting apa dari modul ini yang paling ingin Anda amalkan minggu ini?';
  });
  obj.overallSummary = 'Rekap nilai akhir modul dihitung berdasarkan kesungguhan & niat belajar pada tugas modul serta skor Tes Akhir. Guru dapat memverifikasi atau menilai ulang dengan AI.';
  return obj;
}

function finalizeModule_(sw, mod, progressId, force) {
  var p = findBy_('Progress', 'id', progressId);
  var warning = null;
  var needAi = force || !norm_(p.aiGradedAt) || ['reflection', 'independent', 'project'].some(function (k) { return weights_(mod)[k] > 0 && norm_(p[k + 'SubmittedAt']) && (p[k + 'Score'] === '' || p[k + 'Score'] == null); });
  var obj = stripRow_(p);
  if (needAi) {
    var r = gradeWrittenWithAI_(sw, mod, obj);
    if (r.ok) { obj = r.progress; obj.aiGradedAt = nowIso_(); obj.gradedBy = 'AI Asesor (Rubrik) + Tes 30 Soal'; }
    else {
      warning = r.warning;
      obj = heuristicRubricFallback_(mod, obj);
      obj.gradedBy = 'Rubrik Otomatis + Tes 30 Soal';
    }
  }
  applyTotals_(mod, obj, null);
  if (!norm_(obj.gradedBy)) obj.gradedBy = 'Tes Otomatis';
  saveProgress_(obj);
  return { progress: obj, warning: warning };
}

function pointsFromLevels_(mod, obj) {
  ['reflection', 'independent', 'project'].forEach(function (k) {
    var lv = json_(obj[k + 'LevelsJson'], null);
    if (lv && norm_(obj[k + 'SubmittedAt'])) {
      var s = levelsToScore_(rubricOf_(mod, k), lv);
      if (s != null) obj[k + 'Score'] = s;
    }
  });
}

function gradeWrittenWithAI_(sw, mod, obj) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || '';
  if (!apiKey) return { ok: false, warning: 'Gemini API Key belum diisi. Komponen tulisan menunggu penilaian guru.' };
  var w = weights_(mod);
  var kinds = ['reflection', 'independent', 'project'].filter(function (k) { return w[k] > 0 && norm_(obj[k + 'SubmittedAt']) && !isSkippedStamp_(obj[k + 'SubmittedAt']); });
  ['reflection', 'independent', 'project'].forEach(function (k) {
    if (isSkippedStamp_(obj[k + 'SubmittedAt'])) {
      obj[k + 'LevelsJson'] = '{}';
      obj[k + 'Score'] = 0;
      obj[k + 'Feedback'] = 'Tahap ini dilewati oleh siswa. Nilai komponen disesuaikan menjadi 0.';
    }
  });
  if (!kinds.length) return { ok: true, progress: obj };
  var prompt = buildAiPrompt_(sw, mod, obj, kinds);
  var parts = [{ text: prompt }];
  if (kinds.indexOf('independent') >= 0) addFilePart_(parts, obj.independentDriveFileId, 'Lampiran Tugas Mandiri');
  if (kinds.indexOf('project') >= 0) addFilePart_(parts, obj.projectDriveFileId, 'Lampiran Tugas Akhir Modul');
  var model = setting_('geminiModel') || 'gemini-2.5-flash';
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);
  var payload = JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } });
  var resp = null, lastErr = '';
  for (var t = 0; t < 3; t++) {
    try {
      resp = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: payload, muteHttpExceptions: true });
      var code = resp.getResponseCode();
      if (code >= 200 && code < 300) break;
      lastErr = 'HTTP ' + code + ' ' + resp.getContentText().substring(0, 160);
      resp = null;
      if (code === 429 || code >= 500) Utilities.sleep(1500 * (t + 1)); else break;
    } catch (e) { lastErr = String(e.message || e); resp = null; Utilities.sleep(1000); }
  }
  if (!resp) return { ok: false, warning: 'Penilaian AI gagal (' + lastErr + '). Komponen tulisan menunggu penilaian guru.' };
  try {
    var data = JSON.parse(resp.getContentText());
    var txt = data.candidates[0].content.parts[0].text;
    var ai = JSON.parse(String(txt).replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());
    kinds.forEach(function (k) {
      var comp = ai[k] || {};
      var lv = {};
      ['c1', 'c2', 'c3', 'c4'].forEach(function (c) { var v = Math.round(Number(comp.levels && comp.levels[c])); lv[c] = v >= 1 && v <= 4 ? v : 2; });
      obj[k + 'LevelsJson'] = JSON.stringify(lv);
      var fb = String(comp.feedback || '');
      var qs = Array.isArray(comp.guidingQuestions) ? comp.guidingQuestions.slice(0, 3) : [];
      obj[k + 'Feedback'] = fb + (qs.length ? '\n\nPertanyaan penuntun untuk berpikir lebih jauh:\n- ' + qs.join('\n- ') : '');
      obj[k + 'Score'] = levelsToScore_(rubricOf_(mod, k), lv);
    });
    obj.overallSummary = String(ai.overallSummary || '');
    obj.strengthsJson = JSON.stringify(Array.isArray(ai.strengths) ? ai.strengths.slice(0, 4) : []);
    obj.improvementsJson = JSON.stringify(Array.isArray(ai.improvements) ? ai.improvements.slice(0, 4) : []);
    obj.integrityFlag = ai.integrityFlag ? 'true' : 'false';
    if (ai.integrityFlag && ai.integrityNote) obj.teacherNote = '[Catatan AI - keaslian] ' + String(ai.integrityNote).substring(0, 400);
    return { ok: true, progress: obj };
  } catch (e) {
    return { ok: false, warning: 'Respons AI tidak dapat dibaca. Komponen tulisan menunggu penilaian guru.' };
  }
}

function addFilePart_(parts, fileId, label) {
  if (!fileId) return;
  try {
    var f = DriveApp.getFileById(fileId);
    var mime = f.getMimeType();
    if (SUPPORTED_AI_MIME.indexOf(mime) >= 0 && f.getSize() <= MAX_INLINE_AI_BYTES) {
      parts.push({ text: '[' + label + ': ' + f.getName() + ']' });
      parts.push({ inlineData: { mimeType: mime, data: Utilities.base64Encode(f.getBlob().getBytes()) } });
    }
  } catch (e) {}
}

function rubricText_(mod, kind) {
  return rubricOf_(mod, kind).map(function (c) {
    return c.key + ' "' + c.name + '" (bobot ' + c.weight + '): ' + ['4', '3', '2', '1'].map(function (l) { return l + '=' + (c.levels && c.levels[l] || ''); }).join(' | ');
  }).join('\n');
}

function buildAiPrompt_(sw, mod, obj, kinds) {
  var names = { reflection: 'REFLEKSI', independent: 'TUGAS MANDIRI', project: 'TUGAS AKHIR MODUL (PROYEK)' };
  var L = [
    'Anda adalah asesor pembelajaran PAI (Akidah Akhlak/Fikih) di MAN 1 Musi Banyuasin. Nilai pekerjaan siswa memakai RUBRIK yang diberikan; guru tetap berwenang mengubah nilai.',
    'TUJUAN PEDAGOGIS: siswa harus belajar BERPIKIR MANDIRI dan tidak bergantung pada AI. Karena itu:',
    '- JANGAN menulis ulang jawaban, memberi contoh kalimat pengganti, atau memberi jawaban benar. Beri umpan balik berupa petunjuk perbaikan dan 2-3 PERTANYAAN PENUNTUN yang memancing siswa memperbaiki sendiri.',
    '- Nilai TINGGI hanya bila jawaban menunjukkan pemikiran sendiri, contoh/pengalaman pribadi yang spesifik, dan penalaran bertahap. Jawaban generik, terlalu umum/seragam seperti teks buku/AI, atau tidak menyentuh pengalaman pribadi harus mendapat level rendah pada kriteria orisinalitas/pengalaman pribadi.',
    '- Bandingkan penilaian diri siswa dengan penilaian Anda; sebutkan secara singkat jika terlalu tinggi/rendah (melatih kalibrasi diri).',
    '- Bahasa: Indonesia, santun, ringkas, spesifik pada isi jawaban (rujuk kalimat/gagasan siswa).',
    '',
    'MODUL: ' + mod.title + ' | Siswa: kelas ' + sw.kelas,
    'Ringkasan materi: ' + stripHtml_(mod.materialHtml).substring(0, 2500),
    'Catatan asesor dari guru: ' + (mod.aiRubricNotes || '-'), ''
  ];
  kinds.forEach(function (k) {
    var cfg = json_(mod[k + 'Json'], {});
    L.push('=== ' + names[k] + ' ===');
    L.push('Instruksi: ' + cfg.prompt);
    L.push('RUBRIK (level 4=sangat baik .. 1=perlu pendampingan):\n' + rubricText_(mod, k));
    L.push('Penilaian diri siswa (level per kriteria): ' + (obj[k + 'SelfJson'] || '{}'));
    L.push('Jawaban siswa:\n' + (obj[k + 'Text'] || '(kosong)'));
    if (k !== 'reflection') L.push('Berkas terlampir: ' + (obj[k + 'FileName'] || '(tidak ada)'));
    L.push('');
  });
  var sample = {};
  kinds.forEach(function (k) { sample[k] = { levels: { c1: 3, c2: 2, c3: 3, c4: 2 }, feedback: 'umpan balik 2-4 kalimat berbasis rubrik', guidingQuestions: ['pertanyaan penuntun 1', 'pertanyaan penuntun 2'] }; });
  sample.overallSummary = 'ringkasan 2 kalimat';
  sample.strengths = ['kekuatan 1', 'kekuatan 2'];
  sample.improvements = ['saran 1', 'saran 2'];
  sample.integrityFlag = false;
  sample.integrityNote = '';
  L.push('Keluarkan HANYA JSON murni dengan struktur persis: ' + JSON.stringify(sample));
  return L.join('\n');
}

/* ============================ GURU: DASHBOARD & SISWA ============================ */
function clientStudentForTeacher_(s) {
  var o = stripRow_(s);
  delete o.passwordHash;
  o.mapel = json_(o.mapel, []); o.allowedModules = json_(o.allowedModulesJson, []); delete o.allowedModulesJson;
  o.flags = json_(o.flagsJson, []); delete o.flagsJson;
  o.hasPassword = !!s.passwordHash;
  return o;
}

function tBootstrap_() {
  var s = settingsMap_();
  var key = !!PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  var sw = readAll_('Siswa');
  var cnt = { total: sw.length, aktif: 0, sekali_login: 0, menunggu: 0, belum_daftar: 0, ditolak: 0, nonaktif: 0 };
  sw.forEach(function (x) { if (x.statusSiswa === 'aktif' && cnt[x.accountStatus] !== undefined) cnt[x.accountStatus]++; });
  var req = readAll_('Permintaan').filter(function (r) { return r.status === 'baru'; }).length;
  var settings = {}; Object.keys(s).forEach(function (k) { settings[k] = s[k]; });
  return { ok: true, settings: settings, hasGeminiKey: key, counts: cnt, newRequests: req, semesters: readAll_('Semesters').map(stripRow_), courses: readAll_('Courses').map(stripRow_), modules: readAll_('Modules').sort(function (a, b) { return a.courseId === b.courseId ? num_(a.order, 0) - num_(b.order, 0) : (a.courseId < b.courseId ? -1 : 1); }).map(function (m) { return clientModule_(m, true); }), info: publicInfo_(), dbUrl: ss_().getUrl() };
}

function sameEmailOther_(email, exceptId) {
  email = norm_(email).toLowerCase();
  if (!email) return false;
  return readAll_('Siswa').some(function (s) { return s.id !== exceptId && sameEmail_(s.email, email); }) || readAll_('Guru').some(function (g) { return sameEmail_(g.email, email); });
}

function tGenerateOneTimeCodes_(b, actor) {
  // Pengelola Utama men-generate akses sekali login berdasarkan daftar kelas atau daftar ID siswa
  var targetClasses = Array.isArray(b.classes) ? b.classes.map(function (c) { return norm_(c).toUpperCase(); }).filter(Boolean) : [];
  var targetIds = Array.isArray(b.ids) ? b.ids : [];
  var mode = b.mode || 'missing_only'; // 'missing_only' | 'regenerate_unactivated' | 'force_reset'

  if (!targetClasses.length && !targetIds.length) {
    fail_('Pilih minimal satu kelas atau satu siswa untuk dibuatkan Kode Akses Sekali Login.');
  }

  var all = readAll_('Siswa');
  var toUpdate = [];
  var generated = [];
  var now = nowIso_();

  all.forEach(function (s) {
    if (s.statusSiswa !== 'aktif' || s.jenis === 'uji_coba') return;
    var match = (targetIds.length && targetIds.indexOf(s.id) >= 0) || (targetClasses.length && targetClasses.indexOf(String(s.kelas).toUpperCase()) >= 0);
    if (!match) return;

    var isActivated = s.accountStatus === 'aktif' && !bool_(s.mustCompleteOnboarding);
    var hasUnusedCode = s.accountStatus === 'sekali_login' && !!norm_(s.oneTimeCodeHash);

    if (mode === 'missing_only' && (isActivated || hasUnusedCode)) return;
    if (mode === 'regenerate_unactivated' && isActivated) return;

    var o = stripRow_(s);
    var code = generateOtpCode_(o.kelas);
    var clean = cleanOtp_(code);
    o.oneTimeCodePlain = code;
    o.oneTimeCodeHash = hashPw_(clean, o.id + ':OTP');
    o.oneTimeGeneratedAt = now;
    o.oneTimeUsedAt = '';
    o.mustCompleteOnboarding = 'true';
    o.accountStatus = 'sekali_login';
    if (mode === 'force_reset') {
      o.passwordHash = '';
    }
    o.updatedAt = now;
    toUpdate.push(o);
    generated.push({ id: o.id, nama: o.nama, kelas: o.kelas, code: code });
  });

  if (toUpdate.length) {
    updateMany_('Siswa', 'id', toUpdate);
    audit_(actor.rec.email, 'generate_akses_sekali_login', targetClasses.join(',') || (targetIds.length + ' siswa'), 'mode=' + mode + ', dibuat=' + generated.length);
  }
  return { ok: true, count: generated.length, generated: generated };
}

function tRevokeOneTimeCodes_(b, actor) {
  var targetClasses = Array.isArray(b.classes) ? b.classes.map(function (c) { return norm_(c).toUpperCase(); }).filter(Boolean) : [];
  var targetIds = Array.isArray(b.ids) ? b.ids : [];
  var all = readAll_('Siswa');
  var toUpdate = [];
  all.forEach(function (s) {
    var match = (targetIds.length && targetIds.indexOf(s.id) >= 0) || (targetClasses.length && targetClasses.indexOf(String(s.kelas).toUpperCase()) >= 0);
    if (!match || s.accountStatus !== 'sekali_login') return;
    var o = stripRow_(s);
    o.oneTimeCodePlain = '';
    o.oneTimeCodeHash = '';
    o.mustCompleteOnboarding = 'false';
    o.accountStatus = 'belum_daftar';
    o.updatedAt = nowIso_();
    toUpdate.push(o);
  });
  if (toUpdate.length) updateMany_('Siswa', 'id', toUpdate);
  audit_(actor.rec.email, 'cabut_akses_sekali_login', targetClasses.join(','), toUpdate.length + ' akun');
  return { ok: true, revoked: toUpdate.length };
}

function tResendBackupEmail_(b, actor) {
  var s = findBy_('Siswa', 'id', b.id);
  if (!s || !norm_(s.email)) fail_('Siswa belum memiliki email terdaftar.');
  var o = stripRow_(s);
  var res = sendStudentBackupEmail_(o);
  if (!res.sent) fail_('Gagal mengirim email backup: ' + res.error);
  o.backupEmailSentAt = nowIso_();
  upsert_('Siswa', 'id', o);
  audit_(actor.rec.email, 'kirim_ulang_backup_email', o.id, o.email);
  return { ok: true, message: 'Email backup data diri berhasil dikirim ke ' + o.email };
}

function tStudents_() { return { ok: true, students: readAll_('Siswa').map(clientStudentForTeacher_) }; }

function tSaveStudent_(b, actor) {
  var d = b.student || {};
  var cur = d.id ? findBy_('Siswa', 'id', d.id) : null;
  var by = actor.rec.email;
  var nama = norm_(d.nama).toUpperCase();
  if (!nama) fail_('Nama wajib diisi.');
  var grade = String(d.gradeLevel || (cur && cur.gradeLevel) || '10');
  if (['10', '11', '12'].indexOf(grade) < 0) fail_('Tingkat harus 10, 11, atau 12.');
  var email = norm_(d.email).toLowerCase();
  if (email && !isEmail_(email)) fail_('Format email tidak valid.');
  if (email && sameEmailOther_(email, cur ? cur.id : '')) fail_('Email sudah dipakai akun lain.');
  var nisn = nz_(d.nisn) ? String(d.nisn).replace(/\D/g, '') : '';
  if (nisn && readAll_('Siswa').some(function (s) { return s.id !== (cur ? cur.id : '') && nz_(s.nisn) === nz_(nisn); }) && !bool_(d.allowDupNisn)) fail_('NISN sudah tercatat pada siswa lain. Periksa kembali.');
  var o;
  if (cur) {
    o = stripRow_(cur);
    if (norm_(d.kelas) !== '' && o.kelas !== norm_(d.kelas)) history_(o.id, 'ubah_kelas', o.kelas, norm_(d.kelas), by, '');
    if (String(o.gradeLevel) !== grade) history_(o.id, 'ubah_tingkat', o.gradeLevel, grade, by, '');
    if (d.statusSiswa && o.statusSiswa !== d.statusSiswa) history_(o.id, 'ubah_status', o.statusSiswa, d.statusSiswa, by, d.catatan || '');
    if (o.email !== email && (o.email || email)) history_(o.id, 'ubah_email', o.email, email, by, '');
  } else {
    var all = readAll_('Siswa');
    var max = all.reduce(function (m, s) { var n = Number(String(s.id).replace(/\D/g, '')); return n > m ? n : m; }, 0);
    o = { id: 'SW' + ('0000' + (max + 1)).slice(-4), accountStatus: 'belum_daftar', passwordHash: '', mapel: JSON.stringify(defaultMapel_(grade)), moduleAccessMode: 'course_sequential', allowedModulesJson: '[]', jenis: 'reguler', statusSiswa: 'aktif' };
    history_(o.id, 'tambah_siswa', '', norm_(d.kelas), by, 'ditambahkan manual');
  }
  o.nama = nama; o.nisn = nisn; o.nism = norm_(d.nism); o.jk = norm_(d.jk).toUpperCase().substring(0, 1);
  o.kelas = norm_(d.kelas); o.gradeLevel = grade; o.statusSiswa = d.statusSiswa || o.statusSiswa || 'aktif';
  o.email = email; o.phone = norm_(d.phone); o.catatan = norm_(d.catatan);
  if (Array.isArray(d.mapel)) o.mapel = JSON.stringify(d.mapel);
  if (d.moduleAccessMode) o.moduleAccessMode = d.moduleAccessMode === 'specific_modules' ? 'specific_modules' : 'course_sequential';
  if (Array.isArray(d.allowedModules)) o.allowedModulesJson = JSON.stringify(d.allowedModules);
    o.tempatLahir = d.tempatLahir !== undefined ? norm_(d.tempatLahir) : (o.tempatLahir || '');
    o.tanggalLahir = d.tanggalLahir !== undefined ? norm_(d.tanggalLahir) : (o.tanggalLahir || '');
    o.namaOrtu = d.namaOrtu !== undefined ? norm_(d.namaOrtu) : (o.namaOrtu || '');
    o.hpOrtu = d.hpOrtu !== undefined ? norm_(d.hpOrtu) : (o.hpOrtu || '');
    o.alamat = d.alamat !== undefined ? norm_(d.alamat) : (o.alamat || '');
  if (d.accountStatus && ['belum_daftar', 'sekali_login', 'menunggu', 'aktif', 'ditolak', 'nonaktif'].indexOf(d.accountStatus) >= 0) {
    if (d.accountStatus === 'aktif' && !o.passwordHash) fail_('Tidak dapat mengaktifkan akun tanpa password. Gunakan Akses Sekali Login atau Password Sementara.');
    o.accountStatus = d.accountStatus;
  }
  o.updatedAt = nowIso_();
  upsert_('Siswa', 'id', o);
  syncProgressStudentMeta_(o);
  audit_(by, 'simpan_siswa', o.id, o.nama);
  return { ok: true, student: clientStudentForTeacher_(o) };
}

function defaultMapel_(grade) { return mapelOptions_(grade).map(function (m) { return m.code; }); }

function tApprove_(b, actor) {
  var ids = Array.isArray(b.ids) ? b.ids : [b.id];
  var n = 0, objs = [];
  ids.forEach(function (id) {
    var s = findBy_('Siswa', 'id', id);
    if (!s || s.accountStatus !== 'menunggu') return;
    var o = stripRow_(s);
    if (norm_(o.kelasDiajukan) && bool_(b.acceptClass)) { history_(o.id, 'ubah_kelas', o.kelas, o.kelasDiajukan, actor.rec.email, 'dari pengajuan siswa'); o.kelas = o.kelasDiajukan; var m = /^(XII|XI|X)\./.exec(o.kelas); if (m) o.gradeLevel = { X: '10', XI: '11', XII: '12' }[m[1]]; }
    o.kelasDiajukan = '';
    o.accountStatus = 'aktif'; o.approvedAt = nowIso_(); o.approvedBy = actor.rec.email; o.rejectReason = ''; o.updatedAt = nowIso_();
    objs.push(o); n++;
    history_(o.id, 'akun_disetujui', 'menunggu', 'aktif', actor.rec.email, '');
  });
  updateMany_('Siswa', 'id', objs);
  audit_(actor.rec.email, 'approve', ids.join(','), n + ' akun');
  return { ok: true, approved: n };
}

function tReject_(b, actor) {
  var s = findBy_('Siswa', 'id', b.id);
  if (!s) fail_('Siswa tidak ditemukan.');
  var o = stripRow_(s);
  o.accountStatus = 'ditolak'; o.rejectReason = norm_(b.reason).substring(0, 200); o.updatedAt = nowIso_();
  upsert_('Siswa', 'id', o);
  history_(o.id, 'akun_ditolak', 'menunggu', 'ditolak', actor.rec.email, o.rejectReason);
  return { ok: true };
}

function tReleaseRegistration_(b, actor) {
  // Membuka kembali pendaftaran (mis. siswa ganti email): hapus email & password, siswa daftar ulang.
  var s = findBy_('Siswa', 'id', b.id);
  if (!s) fail_('Siswa tidak ditemukan.');
  var o = stripRow_(s);
  history_(o.id, 'reset_pendaftaran', o.email, '', actor.rec.email, norm_(b.note));
  o.email = ''; o.passwordHash = ''; o.accountStatus = 'belum_daftar'; o.phone = ''; o.registeredAt = ''; o.approvedAt = ''; o.approvedBy = ''; o.flagsJson = '[]'; o.kelasDiajukan = ''; o.updatedAt = nowIso_();
  upsert_('Siswa', 'id', o);
  audit_(actor.rec.email, 'reset_pendaftaran', o.id, o.nama);
  return { ok: true };
}

function tTempPassword_(b, actor) {
  var s = findBy_('Siswa', 'id', b.id);
  if (!s) fail_('Siswa tidak ditemukan.');
  if (!norm_(s.email)) fail_('Siswa belum punya email/akun.');
  var chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  var pw = ''; for (var i = 0; i < 9; i++) pw += chars.charAt(Math.floor(Math.random() * chars.length));
  pw += '7a';
  var o = stripRow_(s); o.passwordHash = hashPw_(pw, o.id); o.updatedAt = nowIso_();
  upsert_('Siswa', 'id', o);
  audit_(actor.rec.email, 'reset_password', o.id, o.nama);
  return { ok: true, tempPassword: pw };
}

function tHistory_(b) {
  return { ok: true, history: readAll_('RiwayatSiswa').filter(function (h) { return h.siswaId === b.id; }).map(stripRow_).sort(function (a, c) { return a.waktu < c.waktu ? 1 : -1; }) };
}

/* ---- Impor / migrasi ---- */
function parseCsv_(text) {
  var rows = [], row = [], cur = '', q = false, delim = null;
  text = String(text || '').replace(/^\uFEFF/, '');
  var first = text.split(/\r?\n/)[0] || '';
  delim = (first.split(';').length > first.split(',').length) ? ';' : (first.split('\t').length > first.split(',').length ? '\t' : ',');
  for (var i = 0; i < text.length; i++) {
    var c = text.charAt(i);
    if (q) { if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (x) { return norm_(x) !== ''; }); });
}

function tImport_(b, actor) {
  var rows = parseCsv_(b.csv);
  if (rows.length < 2) fail_('CSV kosong. Baris pertama harus berisi header: nisn, nism, nama, jk, kelas, tingkat (opsional).');
  var head = rows[0].map(function (h) { return norm_(h).toLowerCase().replace(/[^a-z]/g, ''); });
  function col(names) { for (var i = 0; i < names.length; i++) { var k = head.indexOf(names[i]); if (k >= 0) return k; } return -1; }
  var cI = { nisn: col(['nisn']), nism: col(['nism']), nama: col(['nama', 'namasiswa']), jk: col(['jk', 'lp']), kelas: col(['kelas', 'kelasbaru']), tingkat: col(['tingkat', 'gradelevel', 'kelasx']) };
  if (cI.nama < 0 && cI.nisn < 0 && cI.nism < 0) fail_('Header minimal harus memuat kolom nisn, nism, atau nama.');
  var all = readAll_('Siswa').map(stripRow_);
  var byNisn = {}, byNism = {}, byName = {};
  all.forEach(function (s) { if (nz_(s.nisn)) byNisn[nz_(s.nisn)] = s; if (norm_(s.nism)) byNism[norm_(s.nism)] = s; byName[String(s.nama).toUpperCase() + '|' + s.kelas] = s; });
  var dry = bool_(b.dryRun);
  var out = { created: 0, updated: 0, unchanged: 0, skipped: [], preview: [] };
  var maxId = all.reduce(function (m, s) { var n = Number(String(s.id).replace(/\D/g, '')); return n > m ? n : m; }, 0);
  var toCreate = [], toUpdate = [];
  for (var r = 1; r < rows.length; r++) {
    var R = rows[r];
    function g(k) { return cI[k] >= 0 ? norm_(R[cI[k]]) : ''; }
    var nisn = g('nisn').replace(/\D/g, ''), nism = g('nism'), nama = g('nama').toUpperCase(), kelas = g('kelas'), tingkat = g('tingkat'), jk = g('jk').toUpperCase().substring(0, 1);
    var m = /^(XII|XI|X)\b/.exec(kelas.toUpperCase());
    if (!tingkat && m) tingkat = { X: '10', XI: '11', XII: '12' }[m[1]];
    if (tingkat === 'X') tingkat = '10'; if (tingkat === 'XI') tingkat = '11'; if (tingkat === 'XII') tingkat = '12';
    var ex = (nz_(nisn) && byNisn[nz_(nisn)]) || (nism && byNism[nism]) || (nama && kelas && byName[nama + '|' + kelas]) || null;
    if (!ex && !nama) { out.skipped.push('Baris ' + (r + 1) + ': siswa tidak ditemukan dan tidak ada nama untuk membuat data baru'); continue; }
    if (ex) {
      var o = ex, ch = [];
      if (kelas && o.kelas !== kelas) { ch.push('kelas ' + (o.kelas || '-') + ' → ' + kelas); if (!dry) history_(o.id, 'ubah_kelas', o.kelas, kelas, actor.rec.email, 'impor'); o.kelas = kelas; }
      if (tingkat && String(o.gradeLevel) !== tingkat) { ch.push('tingkat ' + o.gradeLevel + ' → ' + tingkat); if (!dry) history_(o.id, 'ubah_tingkat', o.gradeLevel, tingkat, actor.rec.email, 'impor'); o.gradeLevel = tingkat; }
      if (nisn && !nz_(o.nisn)) { ch.push('isi NISN'); o.nisn = nisn; }
      if (nism && !norm_(o.nism)) { ch.push('isi NISM'); o.nism = nism; }
      if (jk && !o.jk) { o.jk = jk; }
      if (ch.length) { o.updatedAt = nowIso_(); toUpdate.push(o); out.updated++; if (out.preview.length < 15) out.preview.push(o.nama + ': ' + ch.join(', ')); } else out.unchanged++;
    } else {
      if (!kelas || !tingkat) { out.skipped.push('Baris ' + (r + 1) + ' (' + nama + '): kelas/tingkat wajib untuk siswa baru'); continue; }
      if (nz_(nisn) && byNisn[nz_(nisn)]) { out.skipped.push('Baris ' + (r + 1) + ': NISN ganda'); continue; }
      maxId++;
      var no = { id: 'SW' + ('0000' + maxId).slice(-4), nisn: nisn, nism: nism, nama: nama, jk: jk, kelas: kelas, gradeLevel: tingkat, statusSiswa: 'aktif', email: '', phone: '', passwordHash: '', accountStatus: 'belum_daftar', mapel: JSON.stringify(defaultMapel_(tingkat)), moduleAccessMode: 'course_sequential', allowedModulesJson: '[]', flagsJson: '[]', catatan: 'impor', jenis: 'reguler', updatedAt: nowIso_() };
      toCreate.push(no); out.created++; if (out.preview.length < 15) out.preview.push('BARU: ' + nama + ' (' + kelas + ')');
      if (nz_(nisn)) byNisn[nz_(nisn)] = no;
    }
  }
  if (!dry) {
    if (toUpdate.length) updateMany_('Siswa', 'id', toUpdate);
    if (toCreate.length) { appendMany_('Siswa', toCreate); toCreate.forEach(function (s) { history_(s.id, 'tambah_siswa', '', s.kelas, actor.rec.email, 'impor'); }); }
    audit_(actor.rec.email, 'impor_siswa', '', out.created + ' baru, ' + out.updated + ' diperbarui');
  }
  out.ok = true; out.dryRun = dry;
  return out;
}

function tBackup_(b, actor) {
  var file = DriveApp.getFileById(ss_().getId());
  var name = 'Cadangan Database LMS - ' + nowIso_().substring(0, 16).replace('T', ' ');
  var parent = null;
  try { var it = file.getParents(); if (it.hasNext()) parent = it.next(); } catch (e) {}
  var folder = parent ? sub_(parent, 'Cadangan Database') : null;
  var copy = folder ? file.makeCopy(name, folder) : file.makeCopy(name);
  audit_(actor.rec.email, 'cadangan', copy.getId(), name);
  return { ok: true, name: name, url: copy.getUrl() };
}

function tPromote_(b, actor) {
  var scope = Array.isArray(b.ids) && b.ids.length ? b.ids : null;
  var dry = bool_(b.dryRun);
  var students = readAll_('Siswa').filter(function (s) { return s.statusSiswa === 'aktif' && s.jenis !== 'uji_coba' && (!scope || scope.indexOf(s.id) >= 0); });
  var plan = { x_to_xi: 0, xi_to_xii: 0, xii_lulus: 0 };
  students.forEach(function (s) { var g = String(s.gradeLevel); if (g === '10') plan.x_to_xi++; else if (g === '11') plan.xi_to_xii++; else if (g === '12') plan.xii_lulus++; });
  if (dry) return { ok: true, dryRun: true, plan: plan, total: students.length };
  var backup = null;
  try { backup = tBackup_({}, actor); } catch (e) { fail_('Cadangan otomatis gagal, migrasi dibatalkan: ' + (e.message || e)); }
  var objs = [];
  students.forEach(function (s) {
    var o = stripRow_(s), g = String(o.gradeLevel), from = o.kelas;
    if (g === '10') { o.gradeLevel = '11'; o.kelas = from ? from.replace(/^X\./, 'XI.') : ''; }
    else if (g === '11') { o.gradeLevel = '12'; o.kelas = from ? from.replace(/^XI\./, 'XII.') : ''; }
    else if (g === '12') { o.statusSiswa = 'lulus'; o.accountStatus = o.accountStatus === 'aktif' ? 'nonaktif' : o.accountStatus; }
    o.mapel = JSON.stringify(defaultMapel_(o.gradeLevel));
    o.moduleAccessMode = 'course_sequential'; o.allowedModulesJson = '[]';
    o.updatedAt = nowIso_();
    objs.push(o);
    history_(o.id, g === '12' ? 'lulus' : 'naik_kelas', from + ' (tingkat ' + g + ')', g === '12' ? 'lulus' : (o.kelas || ('tingkat ' + o.gradeLevel)), actor.rec.email, norm_(b.tahunPelajaran));
  });
  updateMany_('Siswa', 'id', objs);
  objs.forEach(function (o) { syncProgressStudentMeta_(o); });
  var provisioned = null;
  if (b.autoProvision !== false && norm_(b.tahunPelajaran)) {
    provisioned = provisionAcademicYear_(b.tahunPelajaran, { activateSemester: 'ganjil' });
  }
  audit_(actor.rec.email, 'naik_kelas', '', JSON.stringify(plan));
  return { ok: true, plan: plan, total: students.length, backup: backup, provisioned: provisioned };
}

/* ============================ GURU: MODUL, SOAL, NILAI ============================ */
function tSaveModule_(b, actor) {
  var m = b.module || {};
  if (!norm_(m.title) || !norm_(m.courseId)) fail_('Judul dan mapel/kelas modul wajib diisi.');
  if (!findBy_('Courses', 'id', m.courseId)) fail_('Kelas mapel tidak ditemukan.');
  var cur = m.id ? findBy_('Modules', 'id', m.id) : null;
  var w = m.weights || {};
  var wn = { reflection: num_(w.reflection, 15), independent: num_(w.independent, 25), project: num_(w.project, 20), test: num_(w.test, 40) };
  if (wn.test <= 0) fail_('Bobot tes akhir harus lebih dari 0.');
  if (wn.reflection + wn.independent + wn.project + wn.test !== 100) fail_('Total bobot harus 100.');
  var o = {
    id: cur ? cur.id : (norm_(m.id) || uid_('MOD')), courseId: m.courseId, order: num_(m.order, 1), title: norm_(m.title), subtitle: norm_(m.subtitle), duration: norm_(m.duration) || '4 JP',
    kkm: clamp_(num_(m.kkm, 75), 0, 100), cpRef: norm_(m.cpRef), bookRef: norm_(m.bookRef), objectivesJson: JSON.stringify(m.objectives || []), materialHtml: String(m.materialHtml || ''),
    videoUrl: norm_(m.videoUrl), attachmentUrl: norm_(m.attachmentUrl), reflectionJson: JSON.stringify(m.reflection || {}), independentJson: JSON.stringify(m.independent || {}), projectJson: JSON.stringify(m.project || {}),
    aiRubricNotes: String(m.aiRubricNotes || ''), weightsJson: JSON.stringify(wn), pretestMax: num_(m.pretestMax, 3), finalMax: num_(m.finalMax, 2), published: m.published === false ? 'false' : 'true', createdAt: cur ? cur.createdAt : nowIso_()
  };
  upsert_('Modules', 'id', o);
  audit_(actor.rec.email, 'simpan_modul', o.id, o.title);
  return { ok: true, module: clientModule_(o, true) };
}

function tDeleteModule_(b, actor) {
  var used = readAll_('Progress').some(function (p) { return p.moduleId === b.id; });
  if (used) fail_('Modul sudah memiliki data pengerjaan siswa, tidak dapat dihapus. Nonaktifkan (jangan terbitkan) saja.');
  deleteWhere_('Modules', function (m) { return m.id === b.id; });
  deleteWhere_('Questions', function (q) { return q.moduleId === b.id; });
  audit_(actor.rec.email, 'hapus_modul', b.id, '');
  return { ok: true };
}

function tQuestions_(b) {
  return { ok: true, questions: questionsFor_(b.moduleId, '').sort(function (a, c) { return a.testType === c.testType ? num_(a.order, 0) - num_(c.order, 0) : (a.testType < c.testType ? 1 : -1); }).map(function (q) { var o = stripRow_(q); o.options = json_(o.optionsJson, []); o.answer = json_(o.answerJson, []); delete o.optionsJson; delete o.answerJson; return o; }) };
}

function tSaveQuestion_(b, actor) {
  var q = b.question || {};
  var type = q.qType === 'pgk' ? 'pgk' : 'pg';
  var opts = (q.options || []).map(function (o) { return { id: norm_(o.id), text: norm_(o.text) }; }).filter(function (o) { return o.id && o.text; });
  if (type === 'pg' && (opts.length < 4 || opts.length > 5)) fail_('Soal PG harus punya 4 atau 5 opsi terisi.');
  if (type === 'pgk' && (opts.length < 4 || opts.length > 5)) fail_('Soal PG Kompleks harus punya 4 atau 5 opsi terisi.');
  var ans = (q.answer || []).filter(function (a) { return opts.some(function (o) { return o.id === a; }); });
  if (type === 'pg' && ans.length !== 1) fail_('Pilihan ganda harus memiliki tepat 1 kunci.');
  if (type === 'pgk' && (ans.length < 2 || ans.length > 3)) fail_('Pilihan ganda kompleks harus memiliki 2-3 kunci.');
  if (!norm_(q.text)) fail_('Teks soal wajib diisi.');
  var cur = q.id ? findBy_('Questions', 'id', q.id) : null;
  var o = { id: cur ? cur.id : uid_('Q'), moduleId: cur ? cur.moduleId : b.moduleId, testType: q.testType === 'final' ? 'final' : 'pretest', order: num_(q.order, cur ? cur.order : 99), qType: type, text: norm_(q.text), optionsJson: JSON.stringify(opts), answerJson: JSON.stringify(ans), explanation: norm_(q.explanation), topic: norm_(q.topic), qaFixed: cur ? cur.qaFixed : '' };
  if (!o.moduleId) fail_('Modul tidak valid.');
  upsert_('Questions', 'id', o);
  audit_(actor.rec.email, 'simpan_soal', o.id, o.moduleId);
  return { ok: true, id: o.id };
}

function clientOverride_(o) {
  var c = stripRow_(o);
  c.weights = json_(c.weightsJson, null);
  delete c.weightsJson;
  c.kkm = c.kkm === '' || c.kkm == null ? null : num_(c.kkm, null);
  c.minWords = c.minWords === '' || c.minWords == null ? null : num_(c.minWords, null);
  return c;
}

function tModuleOverrides_(b) {
  var list = readAll_('ModuleOverrides');
  if (b.moduleId) list = list.filter(function (o) { return o.moduleId === b.moduleId; });
  return { ok: true, overrides: list.map(clientOverride_) };
}

function tSaveModuleOverride_(b, actor) {
  var ov = b.override || {};
  if (!norm_(ov.moduleId)) fail_('Modul wajib dipilih.');
  var scopeType = ov.scopeType === 'siswa' ? 'siswa' : 'kelas';
  var scopeValue = norm_(ov.scopeValue);
  if (!scopeValue) fail_(scopeType === 'siswa' ? 'Pilih siswa target.' : 'Pilih kelas target.');
  var weightsJson = '';
  if (ov.weights && typeof ov.weights === 'object') {
    var w = ov.weights;
    var tot = num_(w.reflection, 0) + num_(w.independent, 0) + num_(w.project, 0) + num_(w.test, 0);
    if (num_(w.test, 0) <= 0) fail_('Bobot Tes Akhir harus lebih dari 0.');
    if (tot !== 100) fail_('Total bobot override harus 100% (saat ini ' + tot + '%).');
    weightsJson = JSON.stringify({ reflection: num_(w.reflection, 0), independent: num_(w.independent, 0), project: num_(w.project, 0), test: num_(w.test, 100) });
  }
  var all = readAll_('ModuleOverrides');
  var ex = all.filter(function (x) {
    return (ov.id && x.id === ov.id) || (x.moduleId === ov.moduleId && x.scopeType === scopeType && norm_(x.scopeValue).toUpperCase() === scopeValue.toUpperCase());
  })[0];
  var rec = {
    id: ex ? ex.id : uid_('OVR'),
    moduleId: ov.moduleId,
    scopeType: scopeType,
    scopeValue: scopeType === 'kelas' ? scopeValue.toUpperCase() : scopeValue,
    scopeLabel: norm_(ov.scopeLabel) || (scopeType === 'kelas' ? 'Kelas ' + scopeValue.toUpperCase() : scopeValue),
    title: norm_(ov.title),
    kkm: ov.kkm === '' || ov.kkm == null ? '' : clamp_(num_(ov.kkm, 75), 0, 100),
    materialMode: (ov.materialMode === 'replace' || ov.materialMode === 'append') ? ov.materialMode : 'keep',
    materialHtml: String(ov.materialHtml || ''),
    weightsJson: weightsJson,
    reflectionPrompt: norm_(ov.reflectionPrompt),
    independentPrompt: norm_(ov.independentPrompt),
    projectPrompt: norm_(ov.projectPrompt),
    minWords: ov.minWords === '' || ov.minWords == null ? '' : clamp_(num_(ov.minWords, 20), 5, 500),
    updatedAt: nowIso_()
  };
  upsert_('ModuleOverrides', 'id', rec);
  audit_(actor.rec.email, 'simpan_override_modul', rec.moduleId, rec.scopeLabel);
  return { ok: true, override: clientOverride_(rec), overrides: readAll_('ModuleOverrides').filter(function (o) { return o.moduleId === rec.moduleId; }).map(clientOverride_) };
}

function tDeleteModuleOverride_(b, actor) {
  deleteWhere_('ModuleOverrides', function (o) { return o.id === b.id; });
  audit_(actor.rec.email, 'hapus_override_modul', b.id, '');
  return { ok: true };
}

function tDeleteQuestion_(b, actor) {
  deleteWhere_('Questions', function (q) { return q.id === b.id; });
  audit_(actor.rec.email, 'hapus_soal', b.id, '');
  return { ok: true };
}

function tProgress_(b) {
  var list = readAll_('Progress');
  if (b.moduleId) list = list.filter(function (p) { return p.moduleId === b.moduleId; });
  return { ok: true, progress: list.map(function (p) { var o = clientProgress_(p); o.independentFileUrl = p.independentFileUrl; o.projectFileUrl = p.projectFileUrl; return o; }) };
}

function tGrade_(b, actor) {
  var p = findBy_('Progress', 'id', b.progressId);
  if (!p) fail_('Data pengerjaan tidak ditemukan.');
  var mod = findBy_('Modules', 'id', p.moduleId);
  var o = stripRow_(p);
  ['reflection', 'independent', 'project'].forEach(function (k) {
    var lv = b.levels && b.levels[k];
    if (lv) {
      var clean = {};
      ['c1', 'c2', 'c3', 'c4'].forEach(function (c) { var v = Math.round(Number(lv[c])); clean[c] = v >= 1 && v <= 4 ? v : 2; });
      o[k + 'LevelsJson'] = JSON.stringify(clean);
      o[k + 'Score'] = levelsToScore_(rubricOf_(mod, k), clean);
    }
    if (b.feedback && b.feedback[k] !== undefined) o[k + 'Feedback'] = String(b.feedback[k]);
  });
  if (b.finalBest !== undefined && b.finalBest !== '') o.finalBest = clamp_(num_(b.finalBest, 0), 0, 100);
  if (b.overallSummary !== undefined) o.overallSummary = String(b.overallSummary);
  if (b.teacherNote !== undefined) o.teacherNote = String(b.teacherNote);
  applyTotals_(mod, o, 'Diverifikasi guru');
  if (b.customTotal !== undefined && b.customTotal !== '') { var t = clamp_(num_(b.customTotal, 0), 0, 100); o.totalScore = t; o.predicate = predicate_(t); o.passed = t >= num_(mod.kkm, 75) ? 'true' : 'false'; o.gradedBy = 'Diverifikasi guru (nilai akhir ditetapkan guru)'; }
  saveProgress_(o);
  audit_(actor.rec.email, 'nilai_guru', o.id, 'total ' + o.totalScore);
  return { ok: true, progress: clientProgress_(o) };
}

function tRegradeAI_(b, actor) {
  var p = findBy_('Progress', 'id', b.progressId);
  if (!p) fail_('Data pengerjaan tidak ditemukan.');
  var mod = findBy_('Modules', 'id', p.moduleId);
  var sw = findBy_('Siswa', 'id', p.siswaId);
  var fin = finalizeModule_(sw, mod, p.id, true);
  audit_(actor.rec.email, 'nilai_ulang_ai', p.id, '');
  return { ok: true, progress: clientProgress_(fin.progress), aiWarning: fin.warning };
}

function tResetAttempts_(b, actor) {
  var p = findBy_('Progress', 'id', b.progressId);
  if (!p) fail_('Data pengerjaan tidak ditemukan.');
  var which = b.which === 'pretest' ? 'pretest' : b.which === 'final' ? 'final' : 'all';
  var o = stripRow_(p);
  if (which === 'pretest' || which === 'all') { deleteWhere_('TestAttempts', function (a) { return a.siswaId === o.siswaId && a.moduleId === o.moduleId && a.testType === 'pretest'; }); o.pretestAttempts = 0; o.pretestBest = ''; o.pretestDoneAt = ''; }
  if (which === 'final' || which === 'all') { deleteWhere_('TestAttempts', function (a) { return a.siswaId === o.siswaId && a.moduleId === o.moduleId && a.testType === 'final'; }); o.finalAttempts = 0; o.finalBest = ''; o.finalDoneAt = ''; o.totalScore = ''; o.predicate = ''; o.passed = 'false'; o.gradedBy = ''; }
  saveProgress_(o);
  audit_(actor.rec.email, 'reset_kesempatan_' + which, o.id, '');
  return { ok: true, progress: clientProgress_(o) };
}

function tAddAttempt_(b, actor) {
  // Tambah kesempatan tes akhir (remedial) tanpa menghapus riwayat: kurangi hitungan percobaan.
  var p = findBy_('Progress', 'id', b.progressId);
  if (!p) fail_('Data tidak ditemukan.');
  var mod = findBy_('Modules', 'id', p.moduleId);
  var tt = b.testType === 'pretest' ? 'pretest' : 'final';
  var mx = maxAttempts_(mod, tt);
  var all = attemptsOf_({ id: p.siswaId }, p.moduleId, tt).sort(function (a, c) { return num_(a.attemptNo, 0) - num_(c.attemptNo, 0); });
  if (all.length < mx) return { ok: true, note: 'Masih ada kesempatan.' };
  var last = all[all.length - 1];
  deleteWhere_('TestAttempts', function (a) { return a.id === last.id; });
  audit_(actor.rec.email, 'tambah_kesempatan', p.id, tt);
  return { ok: true };
}

function tRequests_() { return { ok: true, requests: readAll_('Permintaan').map(stripRow_).sort(function (a, c) { return a.createdAt < c.createdAt ? 1 : -1; }) }; }
function tUpdateRequest_(b) {
  var r = findBy_('Permintaan', 'id', b.id);
  if (!r) fail_('Permintaan tidak ditemukan.');
  var o = stripRow_(r); o.status = ['baru', 'diproses', 'selesai'].indexOf(b.status) >= 0 ? b.status : o.status; o.catatanGuru = norm_(b.note); o.handledAt = nowIso_();
  upsert_('Permintaan', 'id', o);
  return { ok: true };
}

function tSaveSettings_(b, actor) {
  var s = b.settings || {};
  ['portalTitle', 'schoolName', 'schoolNpsn', 'schoolAddress', 'headName', 'teacherName', 'adminEmail', 'senderEmail', 'teacherContact', 'registrationCode', 'geminiModel', 'blockPaste', 'pretestMax', 'finalMax'].forEach(function (k) {
    if (s[k] !== undefined) setSetting_(k, String(s[k]));
  });
  if (s.geminiApiKey && norm_(s.geminiApiKey)) PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', norm_(s.geminiApiKey));
  if (s.activeSemesterId) {
    var sems = readAll_('Semesters');
    var targetSem = sems.filter(function (x) { return x.id === s.activeSemesterId; })[0];
    if (!targetSem) fail_('Semester tidak ditemukan.');
    if (norm_(targetSem.tahunPelajaran)) {
      provisionAcademicYear_(targetSem.tahunPelajaran, { activateSemester: '' });
      sems = readAll_('Semesters');
    }
    updateMany_('Semesters', 'id', sems.map(function (x) { var o = stripRow_(x); o.status = x.id === s.activeSemesterId ? 'aktif' : (x.status === 'aktif' ? 'selesai' : x.status); return o; }));
  }
  audit_(actor.rec.email, 'simpan_pengaturan', '', Object.keys(s).filter(function (k) { return k !== 'geminiApiKey'; }).join(','));
  return tBootstrap_();
}

function tChangeTeacherEmail_(b, actor) {
  var email = norm_(b.email).toLowerCase();
  if (!isEmail_(email)) fail_('Format email tidak valid.');
  if (sameEmailOther_(email, '') && email !== norm_(actor.rec.email).toLowerCase()) fail_('Email sudah dipakai.');
  var o = stripRow_(actor.rec); o.email = email; if (norm_(b.nama)) o.nama = norm_(b.nama);
  upsert_('Guru', 'id', o);
  return { ok: true };
}

function tDeleteTestAccounts_(b, actor) {
  var ids = readAll_('Siswa').filter(function (s) { return s.jenis === 'uji_coba'; }).map(function (s) { return s.id; });
  deleteWhere_('Progress', function (p) { return ids.indexOf(p.siswaId) >= 0; });
  deleteWhere_('TestAttempts', function (p) { return ids.indexOf(p.siswaId) >= 0; });
  deleteWhere_('Siswa', function (s) { return ids.indexOf(s.id) >= 0; });
  audit_(actor.rec.email, 'hapus_akun_uji_coba', '', ids.length + ' akun');
  return { ok: true, deleted: ids.length };
}

function tBulkMoveClass_(b, actor) {
  var ids = Array.isArray(b.ids) ? b.ids : [];
  var targetKelas = norm_(b.targetKelas).toUpperCase();
  var targetStatus = norm_(b.targetStatus);
  if (!ids.length) fail_('Pilih minimal satu siswa terlebih dahulu.');
  if (!targetKelas && !targetStatus) fail_('Tentukan kelas tujuan atau status baru.');
  var gradeMatch = /^(XII|XI|X)\b/.exec(targetKelas);
  var newGrade = gradeMatch ? { X: '10', XI: '11', XII: '12' }[gradeMatch[1]] : '';
  var objs = [], moved = 0;
  ids.forEach(function (id) {
    var s = findBy_('Siswa', 'id', id);
    if (!s) return;
    var o = stripRow_(s);
    var oldKelas = o.kelas, oldGrade = String(o.gradeLevel);
    if (targetKelas && o.kelas !== targetKelas) {
      o.kelas = targetKelas;
      if (newGrade && newGrade !== oldGrade) {
        o.gradeLevel = newGrade;
        o.mapel = JSON.stringify(defaultMapel_(newGrade));
      }
      history_(o.id, 'pindah_kelas', oldKelas + ' (Tingkat ' + oldGrade + ')', o.kelas + ' (Tingkat ' + o.gradeLevel + ')', actor.rec.email, norm_(b.note) || 'Migrasi kelas massal');
    }
    if (targetStatus && ['aktif', 'mutasi_keluar', 'lulus', 'nonaktif'].indexOf(targetStatus) >= 0 && o.statusSiswa !== targetStatus) {
      history_(o.id, 'ubah_status', o.statusSiswa, targetStatus, actor.rec.email, norm_(b.note));
      o.statusSiswa = targetStatus;
      if (targetStatus !== 'aktif' && o.accountStatus === 'aktif') o.accountStatus = 'nonaktif';
    }
    o.updatedAt = nowIso_();
    objs.push(o);
    moved++;
  });
  if (objs.length) updateMany_('Siswa', 'id', objs);
  audit_(actor.rec.email, 'migrasi_kelas_massal', targetKelas || targetStatus, moved + ' siswa');
  return { ok: true, moved: moved };
}

function tChangeEmailDirect_(b, actor) {
  var s = findBy_('Siswa', 'id', b.id);
  if (!s) fail_('Siswa tidak ditemukan.');
  var newEmail = norm_(b.newEmail).toLowerCase();
  if (!isEmail_(newEmail)) fail_('Format email baru tidak valid.');
  if (sameEmailOther_(newEmail, s.id)) fail_('Email baru tersebut sudah dipakai oleh siswa/akun lain.');
  var o = stripRow_(s);
  var oldEmail = o.email;
  o.email = newEmail;
  if (b.newPassword && String(b.newPassword).length >= 8) {
    o.passwordHash = hashPw_(String(b.newPassword), o.id);
  }
  o.updatedAt = nowIso_();
  upsert_('Siswa', 'id', o);
  history_(o.id, 'konfirmasi_ganti_email', oldEmail, newEmail, actor.rec.email, norm_(b.note) || 'Disetujui guru mapel');
  audit_(actor.rec.email, 'ganti_email_siswa', o.id, oldEmail + ' -> ' + newEmail);
  return { ok: true, student: clientStudentForTeacher_(o) };
}

function tDuplicateCheck_() {
  var dup = { nisn: {}, email: {}, nism: {} };
  readAll_('Siswa').forEach(function (s) {
    if (nz_(s.nisn)) (dup.nisn[nz_(s.nisn)] = dup.nisn[nz_(s.nisn)] || []).push(s.id);
    if (norm_(s.nism)) (dup.nism[norm_(s.nism)] = dup.nism[norm_(s.nism)] || []).push(s.id);
    if (norm_(s.email)) (dup.email[norm_(s.email).toLowerCase()] = dup.email[norm_(s.email).toLowerCase()] || []).push(s.id);
  });
  var out = [];
  Object.keys(dup).forEach(function (k) { Object.keys(dup[k]).forEach(function (v) { if (dup[k][v].length > 1) out.push({ field: k, value: v, ids: dup[k][v] }); }); });
  return { ok: true, duplicates: out };
}

/* ============================ ULANGAN HARIAN OMR ============================ */
function clientOmrExam_(r) {
  return {
    id: r.id,
    title: r.title,
    subject: r.subject,
    tahunPelajaran: r.tahunPelajaran,
    semester: r.semester,
    classes: json_(r.classesJson, []),
    config: json_(r.configJson, {}),
    questions: json_(r.questionsJson, []),
    codeMap: json_(r.codeMapJson, {}),
    layout: json_(r.layoutJson, {}),
    createdBy: r.createdBy,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt
  };
}
function clientOmrScan_(r) {
  return {
    id: r.id,
    examId: r.examId,
    kelas: r.kelas,
    rollNo: r.rollNo,
    siswaId: r.siswaId,
    studentName: r.studentName,
    totalScore: num_(r.totalScore, 0),
    pgScore: num_(r.pgScore, 0),
    pgkScore: num_(r.pgkScore, 0),
    isianScore: num_(r.isianScore, 0),
    duplicates: json_(r.duplicatesJson, []),
    details: json_(r.detailsJson, []),
    isianReview: json_(r.isianReviewJson, []),
    overrideNote: r.overrideNote,
    scannedAt: r.scannedAt,
    updatedAt: r.updatedAt
  };
}
function tOmrList_(b) {
  var exams = readAll_('OmrExams').map(clientOmrExam_).sort(function (a, c) { return String(c.updatedAt || '') < String(a.updatedAt || '') ? -1 : 1; });
  var scans = readAll_('OmrScans').map(clientOmrScan_);
  if (b.examId) scans = scans.filter(function (s) { return s.examId === b.examId; });
  scans.sort(function (a, c) { return String(c.scannedAt || '') < String(a.scannedAt || '') ? -1 : 1; });
  return { ok: true, exams: exams, scans: scans, omrClasses: json_(setting_('omrClassesJson'), null) };
}
function tOmrBankQuestions_(b) {
  var modMap = null;
  if (b.moduleId && b.moduleId !== 'all') {
    modMap = {}; modMap[b.moduleId] = true; modMap[baseModuleIdOf_(b.moduleId)] = true;
  } else if (b.courseId && b.courseId !== 'all') {
    modMap = {};
    readAll_('Modules').filter(function (m) { return m.courseId === b.courseId; }).forEach(function (m) {
      modMap[m.id] = true; modMap[baseModuleIdOf_(m.id)] = true;
    });
  }
  var qs = readAll_('Questions').filter(function (q) { return !modMap || modMap[q.moduleId]; }).map(function (q) {
    return { id: q.id, moduleId: q.moduleId, testType: q.testType, qType: q.qType === 'pgk' ? 'pgk' : 'pg', text: q.text, options: json_(q.optionsJson, []), answer: json_(q.answerJson, []), topic: q.topic || '' };
  });
  return { ok: true, questions: qs };
}
function tOmrSaveClasses_(b, actor) {
  setSetting_('omrClassesJson', JSON.stringify(b.omrClasses || null));
  audit_(actor.rec.email, 'omr_simpan_kelas', '', '');
  return { ok: true, omrClasses: b.omrClasses || null };
}
function tOmrSaveExam_(b, actor) {
  var ex = b.exam || {};
  if (!norm_(ex.title)) fail_('Judul Ulangan OMR wajib diisi.');
  var now = nowIso_();
  var id = norm_(ex.id) || uid_('OMR-');
  var cur = findBy_('OmrExams', 'id', id);
  var o = {
    id: id,
    title: norm_(ex.title),
    subject: norm_(ex.subject) || 'Akidah Akhlak',
    tahunPelajaran: norm_(ex.tahunPelajaran) || '2026/2027',
    semester: norm_(ex.semester) || 'Ganjil',
    classesJson: JSON.stringify(Array.isArray(ex.classes) ? ex.classes : []),
    configJson: JSON.stringify(ex.config || {}),
    questionsJson: JSON.stringify(Array.isArray(ex.questions) ? ex.questions : []),
    codeMapJson: JSON.stringify(ex.codeMap || {}),
    layoutJson: JSON.stringify(ex.layout || {}),
    createdBy: cur ? cur.createdBy : actor.rec.email,
    createdAt: cur ? cur.createdAt : now,
    updatedAt: now
  };
  upsert_('OmrExams', 'id', o);
  audit_(actor.rec.email, 'omr_simpan_ujian', id, o.title);
  return { ok: true, exam: clientOmrExam_(o) };
}
function tOmrDeleteExam_(b, actor) {
  var id = norm_(b.id);
  deleteWhere_('OmrExams', function (x) { return x.id === id; });
  if (bool_(b.deleteScans)) deleteWhere_('OmrScans', function (s) { return s.examId === id; });
  audit_(actor.rec.email, 'omr_hapus_ujian', id, '');
  return { ok: true };
}
function tOmrSaveScan_(b, actor) {
  var sc = b.scan || {};
  if (!norm_(sc.examId)) fail_('Sesi Ulangan OMR tidak valid.');
  var now = nowIso_();
  var id = norm_(sc.id) || uid_('SCAN-');
  var cur = findBy_('OmrScans', 'id', id);
  var o = {
    id: id,
    examId: norm_(sc.examId),
    kelas: norm_(sc.kelas),
    rollNo: norm_(sc.rollNo),
    siswaId: norm_(sc.siswaId),
    studentName: norm_(sc.studentName) || 'Siswa Tanpa Nama',
    totalScore: num_(sc.totalScore, 0),
    pgScore: num_(sc.pgScore, 0),
    pgkScore: num_(sc.pgkScore, 0),
    isianScore: num_(sc.isianScore, 0),
    duplicatesJson: JSON.stringify(Array.isArray(sc.duplicates) ? sc.duplicates : []),
    detailsJson: JSON.stringify(Array.isArray(sc.details) ? sc.details : []),
    isianReviewJson: JSON.stringify(Array.isArray(sc.isianReview) ? sc.isianReview : []),
    overrideNote: norm_(sc.overrideNote),
    scannedAt: cur ? cur.scannedAt : (norm_(sc.scannedAt) || now),
    updatedAt: now
  };
  upsert_('OmrScans', 'id', o);
  audit_(actor.rec.email, 'omr_simpan_scan', id, o.studentName + ' (' + o.totalScore + ')');
  return { ok: true, scan: clientOmrScan_(o) };
}
function tOmrDeleteScan_(b, actor) {
  deleteWhere_('OmrScans', function (s) { return s.id === b.id; });
  audit_(actor.rec.email, 'omr_hapus_scan', b.id, '');
  return { ok: true };
}

/* ============================ ROUTER TABLE ============================ */
var ACTIONS = {
  ping: { auth: 'public', fn: aPing_ },
  classes: { auth: 'public', fn: aClasses_ },
  roster: { auth: 'public', fn: aRoster_ },
  register: { auth: 'public', fn: aRegister_, lock: true },
  contact: { auth: 'public', fn: aContact_, lock: true },
  login: { auth: 'public', fn: aLogin_ },
  oneTimeLogin: { auth: 'public', fn: aOneTimeLogin_, lock: true },
  getOnboarding: { auth: 'siswa_onboard', fn: aGetOnboarding_ },
  completeOnboarding: { auth: 'siswa_onboard', fn: aCompleteOnboarding_, lock: true },
  changePassword: { auth: 'siswa', fn: aChangePassword_, lock: true },
  // siswa
  bootstrap: { auth: 'siswa', fn: aStudentBootstrap_ },
  submitProfileRequest: { auth: 'siswa', fn: aSubmitProfileRequest_, lock: true },
  materialDone: { auth: 'siswa', fn: aMaterialDone_, lock: true },
  skipStage: { auth: 'siswa', fn: aSkipStage_, lock: true },
  submitReflection: { auth: 'siswa', fn: aSubmitReflection_, lock: true },
  submitIndependent: { auth: 'siswa', fn: aSubmitIndependent_, lock: true },
  submitProject: { auth: 'siswa', fn: aSubmitProject_, lock: true },
  getTest: { auth: 'siswa', fn: aGetTest_ },
  submitTest: { auth: 'siswa', fn: aSubmitTest_ },
  submitQuickVerify: { auth: 'siswa', fn: aSubmitQuickVerify_, lock: true },
  getPractice: { auth: 'siswa', fn: aGetPractice_ },
  submitPractice: { auth: 'siswa', fn: aSubmitPractice_ },
  // guru
  t_changePassword: { auth: 'guru', fn: aChangePassword_, lock: true },
  t_bootstrap: { auth: 'guru', fn: tBootstrap_ },
  t_students: { auth: 'guru', fn: tStudents_ },
  t_saveStudent: { auth: 'guru', fn: tSaveStudent_, lock: true },
  t_approve: { auth: 'guru', fn: tApprove_, lock: true },
  t_reject: { auth: 'guru', fn: tReject_, lock: true },
  t_release: { auth: 'guru', fn: tReleaseRegistration_, lock: true },
  t_tempPassword: { auth: 'guru', fn: tTempPassword_, lock: true },
  t_history: { auth: 'guru', fn: tHistory_ },
  t_import: { auth: 'guru', fn: tImport_, lock: true },
  t_promote: { auth: 'guru', fn: tPromote_, lock: true },
  t_provisionAcademicYear: { auth: 'guru', fn: tProvisionAcademicYear_, lock: true },
  t_backup: { auth: 'guru', fn: tBackup_ },
  t_saveModule: { auth: 'guru', fn: tSaveModule_, lock: true },
  t_deleteModule: { auth: 'guru', fn: tDeleteModule_, lock: true },
  t_moduleOverrides: { auth: 'guru', fn: tModuleOverrides_ },
  t_saveModuleOverride: { auth: 'guru', fn: tSaveModuleOverride_, lock: true },
  t_deleteModuleOverride: { auth: 'guru', fn: tDeleteModuleOverride_, lock: true },
  t_questions: { auth: 'guru', fn: tQuestions_ },
  t_saveQuestion: { auth: 'guru', fn: tSaveQuestion_, lock: true },
  t_deleteQuestion: { auth: 'guru', fn: tDeleteQuestion_, lock: true },
  t_progress: { auth: 'guru', fn: tProgress_ },
  t_grade: { auth: 'guru', fn: tGrade_, lock: true },
  t_regradeAI: { auth: 'guru', fn: tRegradeAI_ },
  t_resetAttempts: { auth: 'guru', fn: tResetAttempts_, lock: true },
  t_addAttempt: { auth: 'guru', fn: tAddAttempt_, lock: true },
  t_requests: { auth: 'guru', fn: tRequests_ },
  t_updateRequest: { auth: 'guru', fn: tUpdateRequest_, lock: true },
  t_saveSettings: { auth: 'guru', fn: tSaveSettings_, lock: true },
  t_changeEmail: { auth: 'guru', fn: tChangeTeacherEmail_, lock: true },
  t_deleteTestAccounts: { auth: 'guru', fn: tDeleteTestAccounts_, lock: true },
  t_duplicates: { auth: 'guru', fn: tDuplicateCheck_ },
  t_bulkMoveClass: { auth: 'guru', fn: tBulkMoveClass_, lock: true },
  t_changeStudentEmail: { auth: 'guru', fn: tChangeEmailDirect_, lock: true },
  t_generateOneTime: { auth: 'guru', fn: tGenerateOneTimeCodes_, lock: true },
  t_revokeOneTime: { auth: 'guru', fn: tRevokeOneTimeCodes_, lock: true },
  t_resendBackupEmail: { auth: 'guru', fn: tResendBackupEmail_, lock: true },
  t_omrList: { auth: 'guru', fn: tOmrList_ },
  t_omrBankQuestions: { auth: 'guru', fn: tOmrBankQuestions_ },
  t_omrSaveClasses: { auth: 'guru', fn: tOmrSaveClasses_, lock: true },
  t_omrSaveExam: { auth: 'guru', fn: tOmrSaveExam_, lock: true },
  t_omrDeleteExam: { auth: 'guru', fn: tOmrDeleteExam_, lock: true },
  t_omrSaveScan: { auth: 'guru', fn: tOmrSaveScan_, lock: true },
  t_omrDeleteScan: { auth: 'guru', fn: tOmrDeleteScan_, lock: true }
};
