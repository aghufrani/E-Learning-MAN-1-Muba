/**
 * API BRIDGE v3.0 (CLOUD GOOGLE APPS SCRIPT <-> LOCAL MIRROR ENGINE)
 * Mengirimkan token sesi otomatis di setiap panggilan serta menggunakan
 * Content-Type: text/plain;charset=utf-8 agar bebas masalah CORS Preflight.
 */
(function () {
  const URL_STORAGE_KEY = 'lms_mansamuba_v3_gas_url';
  const TOKEN_STORAGE_KEY = 'lms_mansamuba_v3_token';

  function getBackendUrl() {
    const saved = localStorage.getItem(URL_STORAGE_KEY);
    if (saved !== null && saved.trim() !== '') return saved.trim();
    return ((window.LMS_CONFIG && window.LMS_CONFIG.DEFAULT_GAS_WEB_APP_URL) || '').trim();
  }

  function setBackendUrl(url) {
    const clean = String(url || '').trim();
    if (clean) localStorage.setItem(URL_STORAGE_KEY, clean);
    else localStorage.removeItem(URL_STORAGE_KEY);
  }

  function getToken() {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  }

  function setToken(tok) {
    if (tok) localStorage.setItem(TOKEN_STORAGE_KEY, tok);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  function isCloudConnected() {
    return Boolean(getBackendUrl());
  }

  async function callApi(action, payload = {}) {
    const token = payload.token !== undefined ? payload.token : getToken();
    const fullPayload = { action, token, ...payload };
    const gasUrl = getBackendUrl();

    if (!gasUrl) {
      return window.DemoBackend.dispatch(action, fullPayload);
    }

    const maxAttempts = 4;
    let lastErr = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await fetch(gasUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(fullPayload)
        });

        if (response.status === 429 || response.status >= 500) {
          throw new Error(`HTTP ${response.status}`);
        }
        if (!response.ok) {
          throw new Error(`Koneksi server gagal (HTTP ${response.status}).`);
        }
        const json = await response.json();
        // Jika GAS mengembalikan pesan sibuk/antrean lock, coba ulang otomatis dengan jitter
        if (json && json.ok === false && /sibuk|padat|lock|timeout|exceeded/i.test(String(json.error || '')) && attempt < maxAttempts - 1) {
          const waitMs = Math.round(500 * Math.pow(2, attempt) + Math.random() * 450);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        return json;
      } catch (err) {
        lastErr = err;
        if (attempt < maxAttempts - 1) {
          const waitMs = Math.round(500 * Math.pow(2, attempt) + Math.random() * 450);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
      }
    }
    const msg = String((lastErr && lastErr.message) || '');
    if (/429|5\d\d|sibuk|padat|lock|timeout|exceeded|failed to fetch|network/i.test(msg)) {
      throw new Error('Sabar ya, lagi banyak teman kamu yang akses di waktu bersamaan. Lain kali yuk segerakan selesaikan lebih awal biar nggak antre dan macet begini 😊. Silakan klik kirim ulang beberapa detik lagi.');
    }
    throw lastErr || new Error('Sabar ya, lagi banyak teman kamu yang akses di waktu bersamaan. Lain kali yuk segerakan selesaikan lebih awal biar nggak macet begini.');
  }

  async function testGasUrl(testUrl) {
    const clean = String(testUrl || '').trim();
    if (!clean.startsWith('https://script.google.com/macros/s/')) {
      throw new Error('URL harus berawalan https://script.google.com/macros/s/ dan berakhiran /exec');
    }
    const resp = await fetch(`${clean}?action=ping`, { method: 'GET', redirect: 'follow' });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}: Pastikan akses Web App disetel ke "Anyone / Siapa saja".`);
    }
    const json = await resp.json();
    if (!json || !json.ok) {
      throw new Error((json && json.error) || 'Respons tidak valid dari Apps Script.');
    }
    return json;
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const maxMb = (window.LMS_CONFIG && window.LMS_CONFIG.MAX_UPLOAD_SIZE_MB) || 8;
      if (file.size > maxMb * 1024 * 1024) {
        reject(new Error(`Ukuran berkas maksimal ${maxMb} MB.`));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          size: file.size,
          base64: idx >= 0 ? res.substring(idx + 1) : res
        });
      };
      reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
      reader.readAsDataURL(file);
    });
  }

  window.LmsApi = {
    getBackendUrl,
    setBackendUrl,
    getToken,
    setToken,
    isCloudConnected,
    callApi,
    testGasUrl,
    readFileAsBase64
  };
})();
