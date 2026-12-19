/**
 * WEB OMR SCANNER ENGINE v2.0 (OpenCV.js WebAssembly + Native Homography Fallback) — MAN 1 MUSI BANYUASIN
 * Pipeline Computer Vision & OMR Real-Time murni di browser (Serverless Client-Side):
 * 1. Real-Time <video> stream (kamera belakang) + <canvas> tersembunyi + Live HUD Overlay Stabilizer
 * 2. OpenCV.js (Grayscale -> Blur -> Adaptive Threshold -> findContours 4 Fiducials -> getPerspectiveTransform & warpPerspective)
 *    dengan fallback otomatis ke mesin DLT Homografi 3x3 internal bila WASM OpenCV sedang memuat / offline
 * 3. Auto-Split 2 LJK dalam 1 Lembar A4 Landscape Utuh atau 1 LJK Potongan
 * 4. Kepadatan Piksel Hitam (Adaptive Threshold Integral Image) pada Matriks Kode Unik (A-E x P-S) & Jawaban (T)
 * 5. Fleksibilitas QR Code Lintas-Ujian (jsQR): LJK Universal maupun LJK cetak ujian lama otomatis dikenali
 *    geometri slotnya dan dinilai menggunakan kunci ujian baru yang sedang aktif tanpa perlu cetak LJK baru
 * 6. Pemotongan (Crop) Kotak Isian Singkat ke Base64 PNG + Pengiriman fetch() ke Google Apps Script (Sheet "Nilai_OMR" & Drive)
 */
(function () {
  const RECT_W = 892;  // Exact match dengan FID_W di OmrEngine
  const RECT_H = 1306; // Exact match dengan FID_H di OmrEngine

  function isOpenCvReady() {
    return Boolean(
      window.cv &&
      typeof window.cv.Mat === 'function' &&
      typeof window.cv.findContours === 'function' &&
      typeof window.cv.getPerspectiveTransform === 'function' &&
      typeof window.cv.warpPerspective === 'function'
    );
  }

  /* ===================== UTIL GRAYSCALE & THRESHOLD ===================== */
  function toGrayscale(imageData) {
    const d = imageData.data;
    const n = imageData.width * imageData.height;
    const gray = new Uint8Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      gray[i] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8;
    }
    return gray;
  }

  function otsuThreshold(gray) {
    const hist = new Uint32Array(256);
    for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
    const total = gray.length;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sumB = 0, wB = 0, varMax = 0, threshold = 135;
    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (!wB) continue;
      const wF = total - wB;
      if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const v = wB * wF * (mB - mF) * (mB - mF);
      if (v > varMax) { varMax = v; threshold = t; }
    }
    return Math.max(70, Math.min(205, threshold));
  }

  /* ===================== DETEKSI 4 FIDUCIAL SUDUT ===================== */
  function detectFinderInRegion(gray, w, h, rx0, ry0, rx1, ry1, thresh, cornerPref) {
    // Downsample 2x jika gambar besar untuk deteksi komponen cepat
    const rw = rx1 - rx0;
    const rh = ry1 - ry0;
    const visited = new Uint8Array(rw * rh);
    const minArea = Math.max(25, Math.round(w * h * 0.00018));
    const maxArea = Math.round(w * h * 0.018);
    const candidates = [];
    const stackX = new Int32Array(rw * rh);
    const stackY = new Int32Array(rw * rh);

    for (let ly = 1; ly < rh - 1; ly++) {
      for (let lx = 1; lx < rw - 1; lx++) {
        const idx = ly * rw + lx;
        if (visited[idx]) continue;
        const gx = rx0 + lx, gy = ry0 + ly;
        if (gray[gy * w + gx] > thresh) continue;

        // Flood fill 4-connected
        let top = 0;
        stackX[top] = lx; stackY[top] = ly; top++;
        visited[idx] = 1;
        let minX = lx, maxX = lx, minY = ly, maxY = ly, area = 0;
        while (top > 0) {
          top--;
          const cx = stackX[top], cy = stackY[top];
          area++;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (let d = 0; d < 4; d++) {
            const nx = cx + dirs[d][0], ny = cy + dirs[d][1];
            if (nx < 0 || nx >= rw || ny < 0 || ny >= rh) continue;
            const nIdx = ny * rw + nx;
            if (visited[nIdx]) continue;
            if (gray[(ry0 + ny) * w + (rx0 + nx)] <= thresh) {
              visited[nIdx] = 1;
              stackX[top] = nx; stackY[top] = ny; top++;
            }
          }
        }
        if (area < minArea || area > maxArea) continue;
        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        const ratio = bw / (bh || 1);
        if (ratio < 0.65 || ratio > 1.55) continue;
        if (bw < 8 || bh < 8) continue;

        // Cek pola konsentris Finder (Hitam luar -> Putih ring -> Hitam inti)
        const cGx = Math.round(rx0 + (minX + maxX) / 2);
        const cGy = Math.round(ry0 + (minY + maxY) / 2);
        const centerDark = gray[cGy * w + cGx] <= thresh + 15;
        const ringOff = Math.max(2, Math.round(bw * 0.25));
        let whiteRingHits = 0;
        [[ringOff, 0], [-ringOff, 0], [0, ringOff], [0, -ringOff]].forEach(([dx, dy]) => {
          const px = Math.max(0, Math.min(w - 1, cGx + dx));
          const py = Math.max(0, Math.min(h - 1, cGy + dy));
          if (gray[py * w + px] > thresh - 10) whiteRingHits++;
        });
        const fillRatio = area / (bw * bh);
        const isConcentric = centerDark && whiteRingHits >= 3 && fillRatio >= 0.35 && fillRatio <= 0.85;
        const isSolidSq = fillRatio >= 0.72 && bw >= 12;
        if (!isConcentric && !isSolidSq) continue;

        // Skor: utamakan finder konsentris dan yang paling mendekati sudut luar
        let cornerDist = 0;
        if (cornerPref === 'tl') cornerDist = cGx + cGy;
        else if (cornerPref === 'tr') cornerDist = (w - cGx) + cGy;
        else if (cornerPref === 'br') cornerDist = (w - cGx) + (h - cGy);
        else cornerDist = cGx + (h - cGy);

        const score = (isConcentric ? 10000 : 2000) - cornerDist;
        candidates.push({ x: cGx, y: cGy, bw, bh, isConcentric, score });
      }
    }

    if (!candidates.length) return null;
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0];
  }

  function detectFourCorners(canvas) {
    // Bekerja pada resolusi deteksi maks 900px agar instan (<40ms)
    const scale = Math.min(1, 900 / Math.max(canvas.width, canvas.height));
    const dw = Math.round(canvas.width * scale);
    const dh = Math.round(canvas.height * scale);
    const tmp = document.createElement('canvas');
    tmp.width = dw; tmp.height = dh;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(canvas, 0, 0, dw, dh);
    const imgData = tctx.getImageData(0, 0, dw, dh);
    const gray = toGrayscale(imgData);
    const thresh = otsuThreshold(gray);

    const qW = Math.round(dw * 0.38);
    const qH = Math.round(dh * 0.32);
    const tl = detectFinderInRegion(gray, dw, dh, 0, 0, qW, qH, thresh, 'tl');
    const tr = detectFinderInRegion(gray, dw, dh, dw - qW, 0, dw, qH, thresh, 'tr');
    const br = detectFinderInRegion(gray, dw, dh, dw - qW, dh - qH, dw, dh, thresh, 'br');
    const bl = detectFinderInRegion(gray, dw, dh, 0, dh - qH, qW, dh, thresh, 'bl');

    const autoOk = Boolean(tl && tr && br && bl);
    const inv = 1 / scale;
    const marginX = canvas.width * 0.054;
    const marginY = canvas.height * 0.038;
    const corners = {
      tl: tl ? { x: tl.x * inv, y: tl.y * inv } : { x: marginX, y: marginY },
      tr: tr ? { x: tr.x * inv, y: tr.y * inv } : { x: canvas.width - marginX, y: marginY },
      br: br ? { x: br.x * inv, y: br.y * inv } : { x: canvas.width - marginX, y: canvas.height - marginY },
      bl: bl ? { x: bl.x * inv, y: bl.y * inv } : { x: marginX, y: canvas.height - marginY }
    };
    return { corners, autoDetected: autoOk, foundCount: [tl, tr, br, bl].filter(Boolean).length, engine: 'native' };
  }

  /* ===================== OPENCV.JS CONTOUR & PERSPECTIVE ENGINE ===================== */
  function detectFourCornersOpenCV(canvas) {
    if (!isOpenCvReady()) return detectFourCorners(canvas);
    const cv = window.cv;
    const scale = Math.min(1, 900 / Math.max(canvas.width, canvas.height));
    const dw = Math.max(64, Math.round(canvas.width * scale));
    const dh = Math.max(64, Math.round(canvas.height * scale));
    const tmp = document.createElement('canvas');
    tmp.width = dw;
    tmp.height = dh;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(canvas, 0, 0, dw, dh);

    let src = null, gray = null, blurred = null, bin = null, contours = null, hierarchy = null;
    try {
      const imgData = tctx.getImageData(0, 0, dw, dh);
      src = cv.matFromImageData(imgData);
      gray = new cv.Mat();
      blurred = new cv.Mat();
      bin = new cv.Mat();
      contours = new cv.MatVector();
      hierarchy = new cv.Mat();

      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY, 0);
      cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);
      cv.adaptiveThreshold(blurred, bin, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, 25, 7);
      cv.findContours(bin, contours, hierarchy, cv.RETR_TREE, cv.CHAIN_APPROX_SIMPLE);

      const minArea = Math.max(24, dw * dh * 0.00016);
      const maxArea = dw * dh * 0.022;
      const qW = dw * 0.40;
      const qH = dh * 0.34;
      const best = { tl: null, tr: null, br: null, bl: null };
      const hData = hierarchy.data32S;

      for (let i = 0; i < contours.size(); i++) {
        const cnt = contours.get(i);
        const area = cv.contourArea(cnt);
        if (area < minArea || area > maxArea) { cnt.delete(); continue; }
        const rect = cv.boundingRect(cnt);
        const ratio = rect.width / (rect.height || 1);
        if (ratio < 0.62 || ratio > 1.58 || rect.width < 8 || rect.height < 8) { cnt.delete(); continue; }

        const peri = cv.arcLength(cnt, true);
        const approx = new cv.Mat();
        cv.approxPolyDP(cnt, approx, 0.045 * peri, true);
        const verts = approx.rows;
        approx.delete();
        cnt.delete();
        if (verts < 4 || verts > 7) continue;

        const cx = rect.x + rect.width / 2;
        const cy = rect.y + rect.height / 2;
        const fillRatio = area / (rect.width * rect.height);
        if (fillRatio < 0.32) continue;

        // Hirarki RETR_TREE: [next, prev, first_child, parent]
        const childIdx = hData ? hData[i * 4 + 2] : -1;
        const hasNestedChild = childIdx >= 0;
        const quadBonus = (verts === 4 ? 2500 : 800) + (hasNestedChild ? 9500 : 1500);

        const consider = (key, inRegion, dist) => {
          if (!inRegion) return;
          const sc = quadBonus - dist;
          if (!best[key] || sc > best[key].score) {
            best[key] = { x: cx, y: cy, score: sc };
          }
        };
        consider('tl', cx <= qW && cy <= qH, cx + cy);
        consider('tr', cx >= dw - qW && cy <= qH, (dw - cx) + cy);
        consider('br', cx >= dw - qW && cy >= dh - qH, (dw - cx) + (dh - cy));
        consider('bl', cx <= qW && cy >= dh - qH, cx + (dh - cy));
      }

      const foundCount = ['tl', 'tr', 'br', 'bl'].filter((k) => Boolean(best[k])).length;
      if (foundCount < 4) {
        // Gabungkan hasil OpenCV dengan detektor komponen native agar ekstra tangguh di segala pencahayaan
        const fallback = detectFourCorners(canvas);
        if (fallback.foundCount >= foundCount) {
          return { ...fallback, engine: isOpenCvReady() ? 'opencv+native' : 'native' };
        }
      }

      const inv = 1 / scale;
      const marginX = canvas.width * 0.054;
      const marginY = canvas.height * 0.038;
      return {
        corners: {
          tl: best.tl ? { x: best.tl.x * inv, y: best.tl.y * inv } : { x: marginX, y: marginY },
          tr: best.tr ? { x: best.tr.x * inv, y: best.tr.y * inv } : { x: canvas.width - marginX, y: marginY },
          br: best.br ? { x: best.br.x * inv, y: best.br.y * inv } : { x: canvas.width - marginX, y: canvas.height - marginY },
          bl: best.bl ? { x: best.bl.x * inv, y: best.bl.y * inv } : { x: marginX, y: canvas.height - marginY }
        },
        autoDetected: foundCount === 4,
        foundCount,
        engine: 'opencv'
      };
    } catch (err) {
      return detectFourCorners(canvas);
    } finally {
      if (src) src.delete();
      if (gray) gray.delete();
      if (blurred) blurred.delete();
      if (bin) bin.delete();
      if (contours) contours.delete();
      if (hierarchy) hierarchy.delete();
    }
  }

  function warpPerspectiveOpenCV(srcCanvas, corners) {
    if (!isOpenCvReady()) return warpRectifiedCanvas(srcCanvas, corners);
    const cv = window.cv;
    let srcMat = null, dstMat = null, srcTri = null, dstTri = null, M = null;
    try {
      const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
      const srcImg = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
      srcMat = cv.matFromImageData(srcImg);
      dstMat = new cv.Mat();
      srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
        corners.tl.x, corners.tl.y,
        corners.tr.x, corners.tr.y,
        corners.br.x, corners.br.y,
        corners.bl.x, corners.bl.y
      ]);
      dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
        0, 0,
        RECT_W - 1, 0,
        RECT_W - 1, RECT_H - 1,
        0, RECT_H - 1
      ]);
      M = cv.getPerspectiveTransform(srcTri, dstTri);
      cv.warpPerspective(
        srcMat,
        dstMat,
        M,
        new cv.Size(RECT_W, RECT_H),
        cv.INTER_LINEAR,
        cv.BORDER_CONSTANT,
        new cv.Scalar(255, 255, 255, 255)
      );
      const dstCanvas = document.createElement('canvas');
      dstCanvas.width = RECT_W;
      dstCanvas.height = RECT_H;
      cv.imshow(dstCanvas, dstMat);
      return dstCanvas;
    } catch (err) {
      return warpRectifiedCanvas(srcCanvas, corners);
    } finally {
      if (srcMat) srcMat.delete();
      if (dstMat) dstMat.delete();
      if (srcTri) srcTri.delete();
      if (dstTri) dstTri.delete();
      if (M) M.delete();
    }
  }

  /* ===================== HOMOGRAFI 3x3 & BILINEAR WARP ===================== */
  function solveLinear8(A, b) {
    const n = 8;
    const M = A.map((row, i) => row.concat([b[i]]));
    for (let col = 0; col < n; col++) {
      let maxRow = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
      }
      const tmp = M[col]; M[col] = M[maxRow]; M[maxRow] = tmp;
      const piv = M[col][col] || 1e-12;
      for (let j = col; j <= n; j++) M[col][j] /= piv;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = M[r][col];
        for (let j = col; j <= n; j++) M[r][j] -= f * M[col][j];
      }
    }
    return M.map((row) => row[n]);
  }

  // Menghitung matriks homografi H yang memetakan titik tujuan (rectified) -> sumber (foto)
  function computeHomography(dstPts, srcPts) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const x = dstPts[i].x, y = dstPts[i].y;
      const u = srcPts[i].x, v = srcPts[i].y;
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = solveLinear8(A, b);
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }

  function warpRectifiedCanvas(srcCanvas, corners) {
    const sw = srcCanvas.width, sh = srcCanvas.height;
    const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
    const srcImg = sctx.getImageData(0, 0, sw, sh);
    const sd = srcImg.data;

    const dstCanvas = document.createElement('canvas');
    dstCanvas.width = RECT_W;
    dstCanvas.height = RECT_H;
    const dctx = dstCanvas.getContext('2d', { willReadFrequently: true });
    const dstImg = dctx.createImageData(RECT_W, RECT_H);
    const dd = dstImg.data;

    const dstPts = [
      { x: 0, y: 0 },
      { x: RECT_W - 1, y: 0 },
      { x: RECT_W - 1, y: RECT_H - 1 },
      { x: 0, y: RECT_H - 1 }
    ];
    const srcPts = [corners.tl, corners.tr, corners.br, corners.bl];
    const H = computeHomography(dstPts, srcPts);

    for (let y = 0; y < RECT_H; y++) {
      const h1y = H[1] * y + H[2];
      const h4y = H[4] * y + H[5];
      const h7y = H[7] * y + H[8];
      for (let x = 0; x < RECT_W; x++) {
        const denom = H[6] * x + h7y;
        const sx = (H[0] * x + h1y) / denom;
        const sy = (H[3] * x + h4y) / denom;
        const di = (y * RECT_W + x) * 4;
        const x0 = sx | 0, y0 = sy | 0;
        if (x0 >= 0 && x0 < sw - 1 && y0 >= 0 && y0 < sh - 1) {
          const fx = sx - x0, fy = sy - y0;
          const w00 = (1 - fx) * (1 - fy);
          const w10 = fx * (1 - fy);
          const w01 = (1 - fx) * fy;
          const w11 = fx * fy;
          const i00 = (y0 * sw + x0) * 4;
          const i10 = i00 + 4;
          const i01 = i00 + sw * 4;
          const i11 = i01 + 4;
          dd[di] = sd[i00] * w00 + sd[i10] * w10 + sd[i01] * w01 + sd[i11] * w11;
          dd[di + 1] = sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11;
          dd[di + 2] = sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11;
          dd[di + 3] = 255;
        } else {
          dd[di] = dd[di + 1] = dd[di + 2] = 255; dd[di + 3] = 255;
        }
      }
    }
    dctx.putImageData(dstImg, 0, 0);
    return dstCanvas;
  }

  /* ===================== QR CODE DECODER ===================== */
  function decodeQrFromCanvas(rectCanvas, layout) {
    if (!window.jsQR) return null;
    try {
      const ctx = rectCanvas.getContext('2d', { willReadFrequently: true });
      const qb = layout && layout.qrBox;
      if (qb) {
        const x0 = Math.max(0, Math.floor(qb.u1 * RECT_W) - 18);
        const y0 = Math.max(0, Math.floor(qb.v1 * RECT_H) - 18);
        const x1 = Math.min(RECT_W, Math.ceil(qb.u2 * RECT_W) + 18);
        const y1 = Math.min(RECT_H, Math.ceil(qb.v2 * RECT_H) + 18);
        const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
        const hit = window.jsQR(data.data, data.width, data.height, { inversionAttempts: 'dontInvert' });
        if (hit && hit.data) return parseQrString(hit.data);
      }
      // Fallback: pindai seperempat atas kanan
      const rw = Math.floor(RECT_W * 0.45), rh = Math.floor(RECT_H * 0.25);
      const data2 = ctx.getImageData(RECT_W - rw, 0, rw, rh);
      const hit2 = window.jsQR(data2.data, data2.width, data2.height, { inversionAttempts: 'attemptBoth' });
      if (hit2 && hit2.data) return parseQrString(hit2.data);
    } catch (e) {}
    return null;
  }

  function parseQrString(str) {
    const raw = String(str || '').trim();
    const parts = raw.split('|');
    if (parts[0] === 'MAN1OMR') {
      const exTok = parts[1] || '';
      const isUniversal = !exTok || exTok === 'UNIVERSAL' || exTok === 'DRAFT';
      const k = parts[2] || '';
      const halfIdx = Number(parts[3] || 1);
      const geoTok = parts[4] || '';
      const geoMatch = /^S(\d+)I(\d+)$/i.exec(geoTok);
      return {
        raw,
        examId: isUniversal ? '' : exTok,
        isUniversal,
        kelas: (k === 'ALL' || k === 'OMR') ? '' : k,
        halfIdx,
        pgPgkSlots: geoMatch ? Number(geoMatch[1]) : 0,
        isianSlots: geoMatch ? Number(geoMatch[2]) : -1,
        version: parts[5] || 'V2'
      };
    }
    return { raw, examId: '', isUniversal: true, kelas: '', halfIdx: 1, pgPgkSlots: 0, isianSlots: -1, version: '' };
  }

  /* ===================== ADAPTIVE THRESHOLD PIXEL DENSITY MAP ===================== */
  function buildIntegralGray(gray, w, h) {
    const stride = w + 1;
    const integ = new Uint32Array(stride * (h + 1));
    for (let y = 1; y <= h; y++) {
      let rowSum = 0;
      const gOff = (y - 1) * w;
      const iOff = y * stride;
      const pOff = (y - 1) * stride;
      for (let x = 1; x <= w; x++) {
        rowSum += gray[gOff + (x - 1)];
        integ[iOff + x] = integ[pOff + x] + rowSum;
      }
    }
    return { integ, stride, w, h };
  }

  function buildAdaptiveBinary(gray, w, h) {
    const { integ, stride } = buildIntegralGray(gray, w, h);
    const bin = new Uint8Array(w * h);
    const winHalf = 14;
    const cOffset = 18;
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - winHalf);
      const y1 = Math.min(h, y + winHalf + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - winHalf);
        const x1 = Math.min(w, x + winHalf + 1);
        const area = (x1 - x0) * (y1 - y0);
        const sum = integ[y1 * stride + x1] - integ[y0 * stride + x1] - integ[y1 * stride + x0] + integ[y0 * stride + x0];
        const localThresh = (sum / area) - cOffset;
        bin[y * w + x] = gray[y * w + x] < localThresh ? 1 : 0;
      }
    }
    return bin;
  }

  /* ===================== PEMBACAAN BUBBLE OMR (ADAPTIVE DENSITY + LUMINANCE) ===================== */
  function sampleBubbleFill(gray, w, h, cx, cy, r, adaptiveBin) {
    // Sampling inti lingkaran (0.68 * r) agar garis tepi lingkaran cetak tidak ikut terhitung sebagai arsiran
    const innerR = Math.max(2.5, r * 0.68);
    const r2 = innerR * innerR;
    const x0 = Math.max(0, Math.floor(cx - innerR));
    const x1 = Math.min(w - 1, Math.ceil(cx + innerR));
    const y0 = Math.max(0, Math.floor(cy - innerR));
    const y1 = Math.min(h - 1, Math.ceil(cy + innerR));

    let sumLum = 0, darkHits = 0, cnt = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          const idx = y * w + x;
          sumLum += gray[idx];
          if (adaptiveBin && adaptiveBin[idx]) darkHits++;
          cnt++;
        }
      }
    }
    const meanLum = cnt ? sumLum / cnt : 255;
    const lumScore = Math.max(0, Math.min(1, (240 - meanLum) / 195));
    if (!adaptiveBin || !cnt) return lumScore;
    const densityScore = darkHits / cnt;
    // Kombinasi kepadatan piksel hitam adaptive threshold (60%) + kontras luminansi (40%)
    return Math.max(0, Math.min(1, densityScore * 0.58 + lumScore * 0.42));
  }

  function readBubblesAndOverlay(rectCanvas, exam, layout) {
    const ctx = rectCanvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, RECT_W, RECT_H);
    const gray = toGrayscale(img);
    const adaptiveBin = buildAdaptiveBinary(gray, RECT_W, RECT_H);

    // 1. Baca Roll No (2 digit 0-9)
    const rollDigits = [];
    const rollVisuals = [];
    (layout.rollNo || []).forEach((colList) => {
      const scores = colList.map((cell) => {
        const cx = cell.u * RECT_W;
        const cy = cell.v * RECT_H;
        return { digit: cell.digit, cx, cy, r: cell.r, dark: sampleBubbleFill(gray, RECT_W, RECT_H, cx, cy, cell.r, adaptiveBin) };
      });
      const sorted = scores.slice().sort((a, b) => b.dark - a.dark);
      const med = sorted[Math.floor(sorted.length / 2)].dark;
      const best = sorted[0];
      if (best && best.dark > Math.max(0.32, med + 0.18)) {
        rollDigits.push(String(best.digit));
        rollVisuals.push(best);
      } else {
        rollDigits.push('');
      }
    });
    const rollNo = rollDigits.every((d) => d !== '') ? rollDigits.join('') : rollDigits.join('');

    // 1B. Baca OMR Identitas Kelas (Kolom kiri: KELAS 10/11/12, Kolom kanan: CABANG A-I / Kustom)
    let detectedGrade = '';
    let detectedBranch = '';
    const classVisuals = [];
    if (layout.classOmr) {
      const pickSingleBest = (cellList) => {
        if (!cellList || !cellList.length) return null;
        const scored = cellList.map((cell) => {
          const cx = cell.u * RECT_W;
          const cy = cell.v * RECT_H;
          return { value: cell.value, label: cell.label, cx, cy, r: cell.r, dark: sampleBubbleFill(gray, RECT_W, RECT_H, cx, cy, cell.r, adaptiveBin) };
        });
        const sorted = scored.slice().sort((a, b) => b.dark - a.dark);
        const med = sorted[Math.floor(sorted.length / 2)].dark;
        const second = sorted[1] ? sorted[1].dark : 0;
        const best = sorted[0];
        if (best && best.dark > Math.max(0.30, med + 0.16) && best.dark >= second + 0.08) {
          return best;
        }
        return null;
      };
      const bestG = pickSingleBest(layout.classOmr.grades);
      const bestB = pickSingleBest(layout.classOmr.branches);
      if (bestG) { detectedGrade = bestG.value; classVisuals.push(bestG); }
      if (bestB) { detectedBranch = bestB.value; classVisuals.push(bestB); }
    }
    const detectedKelas = (detectedGrade && detectedBranch)
      ? window.OmrEngine.formatClassLabel(detectedGrade, detectedBranch, (layout.classOmr && layout.classOmr.format) || 'roman_dot')
      : '';

    // 2. Baca seluruh blok matriks 5x5 (ABCDE x PQRST) + Crop tiap slot nomor untuk editor interaktif
    const ROWS = window.OmrEngine.ROWS;
    const CODE_COLS = window.OmrEngine.CODE_COLS;
    const ALL_COLS = window.OmrEngine.ALL_COLS;
    const decodedBlocks = [];
    const blockVisuals = [];
    const slotCrops = {};

    (layout.blocks || []).forEach((blk) => {
      const darkGrid = {};
      const allVals = [];
      ROWS.forEach((rLbl) => {
        darkGrid[rLbl] = {};
        ALL_COLS.forEach((cLbl) => {
          const cell = blk.cells[rLbl][cLbl];
          const cx = cell.u * RECT_W;
          const cy = cell.v * RECT_H;
          const dark = sampleBubbleFill(gray, RECT_W, RECT_H, cx, cy, cell.r, adaptiveBin);
          darkGrid[rLbl][cLbl] = { dark, cx, cy, r: cell.r };
          allVals.push(dark);
        });
      });

      // Kalibrasi adaptif per blok: baseline kertas kosong = rata-rata 15 bulatan paling terang di blok ini
      const sortedVals = allVals.slice().sort((a, b) => a - b);
      const emptyBase = sortedVals.slice(0, 15).reduce((s, v) => s + v, 0) / 15;
      const fillThresh = Math.max(0.30, emptyBase + 0.22);

      // Rekam pattern matriks 5x5 yang terdeteksi scanner untuk ditampilkan sebagai lingkaran interaktif di web
      const matrix = window.OmrEngine.makeEmptySlotMatrix();

      // Decode kode router dari kolom P, Q, R, S (baris A, B, C, D [+ E jika diarsir])
      const codePairs = [];
      ['A', 'B', 'C', 'D', 'E'].forEach((rLbl) => {
        let bestC = null, bestD = 0;
        CODE_COLS.forEach((cLbl) => {
          const v = darkGrid[rLbl][cLbl].dark;
          if (v > bestD) { bestD = v; bestC = cLbl; }
        });
        if (bestC && bestD >= fillThresh) {
          codePairs.push([rLbl, bestC]);
          matrix[rLbl][bestC] = true;
        }
      });

      // Decode jawaban siswa dari kolom T (mendukung PG 1 bulatan & PGK >=2 bulatan)
      const answers = [];
      ROWS.forEach((rLbl) => {
        if (darkGrid[rLbl].T.dark >= fillThresh) {
          answers.push(rLbl);
          matrix[rLbl].T = true;
        }
      });

      // Crop bersih bagian kartu slot nomor ini dari rectCanvas (sebelum digambar ring debug)
      try {
        let sx0, sy0, sx1, sy1;
        if (blk.u1 !== undefined && blk.u2 !== undefined) {
          sx0 = Math.max(0, Math.floor(blk.u1 * RECT_W) - 2);
          sy0 = Math.max(0, Math.floor(blk.v1 * RECT_H) - 2);
          sx1 = Math.min(RECT_W, Math.ceil(blk.u2 * RECT_W) + 2);
          sy1 = Math.min(RECT_H, Math.ceil(blk.v2 * RECT_H) + 2);
        } else {
          sx0 = Math.max(0, Math.floor(darkGrid.A.P.cx - 46));
          sy0 = Math.max(0, Math.floor(darkGrid.A.P.cy - 26));
          sx1 = Math.min(RECT_W, Math.ceil(darkGrid.E.T.cx + 26));
          sy1 = Math.min(RECT_H, Math.ceil(darkGrid.E.T.cy + 18));
        }
        const sw = Math.max(24, sx1 - sx0);
        const sh = Math.max(24, sy1 - sy0);
        const sCan = document.createElement('canvas');
        sCan.width = sw;
        sCan.height = sh;
        sCan.getContext('2d').drawImage(rectCanvas, sx0, sy0, sw, sh, 0, 0, sw, sh);
        slotCrops[blk.slotNo] = sCan.toDataURL('image/jpeg', 0.80);
      } catch (e) {}

      const status = codePairs.length === 0 && answers.length === 0 ? 'blank' : 'filled';
      const code = codePairs.map(([r, c]) => `${r}${c}`).join('-');
      decodedBlocks.push({ slotNo: blk.slotNo, status, code, codePairs, answers, matrix });
      blockVisuals.push({ slotNo: blk.slotNo, codePairs, answers, darkGrid, status });
    });

    // 3. Hitung nilai menggunakan OmrEngine
    const scoring = window.OmrEngine.scoreOmrSubmission(exam, decodedBlocks, []);

    // 4. Crop bersih area Isian Singkat sebagai PNG Base64 (untuk konversi Utilities.newBlob PNG ke Google Drive)
    let isianCropUrl = '';
    if (layout.isianBox && layout.isianBox.rows > 0) {
      const ib = layout.isianBox;
      const cx0 = Math.max(0, Math.floor(ib.u1 * RECT_W));
      const cy0 = Math.max(0, Math.floor(ib.v1 * RECT_H));
      const cw = Math.max(20, Math.min(RECT_W - cx0, Math.ceil((ib.u2 - ib.u1) * RECT_W)));
      const ch = Math.max(20, Math.min(RECT_H - cy0, Math.ceil((ib.v2 - ib.v1) * RECT_H)));
      const cCan = document.createElement('canvas');
      cCan.width = cw; cCan.height = ch;
      cCan.getContext('2d').drawImage(rectCanvas, cx0, cy0, cw, ch, 0, 0, cw, ch);
      isianCropUrl = cCan.toDataURL('image/png');
    }

    // 5. Gambar overlay debug visual di atas salinan rectified canvas
    const ovCanvas = document.createElement('canvas');
    ovCanvas.width = RECT_W; ovCanvas.height = RECT_H;
    const octx = ovCanvas.getContext('2d');
    octx.drawImage(rectCanvas, 0, 0);

    // Highlight Roll No (Biru) & Identitas Kelas/Cabang (Ungu)
    rollVisuals.forEach((rv) => {
      octx.strokeStyle = '#2563eb';
      octx.lineWidth = 3;
      octx.beginPath(); octx.arc(rv.cx, rv.cy, rv.r + 2, 0, Math.PI * 2); octx.stroke();
    });
    classVisuals.forEach((cv) => {
      octx.strokeStyle = '#7c3aed';
      octx.lineWidth = 3;
      octx.beginPath(); octx.arc(cv.cx, cv.cy, cv.r + 2.2, 0, Math.PI * 2); octx.stroke();
    });

    // Highlight setiap blok
    blockVisuals.forEach((bv, idx) => {
      const det = scoring.details[idx];
      if (!det || det.status === 'kosong') return;
      const codeColor = (det.status === 'duplikat' || det.status === 'penalti_kuota') ? '#e11d48' : det.status === 'kode_tidak_valid' ? '#d97706' : '#0284c7';
      bv.codePairs.forEach(([r, c]) => {
        const pt = bv.darkGrid[r][c];
        octx.strokeStyle = codeColor;
        octx.lineWidth = 2.6;
        octx.beginPath(); octx.arc(pt.cx, pt.cy, pt.r + 2, 0, Math.PI * 2); octx.stroke();
      });
      const ansColor = det.status === 'benar' ? '#059669' : det.status === 'parsial' ? '#d97706' : '#e11d48';
      bv.answers.forEach((r) => {
        const pt = bv.darkGrid[r].T;
        octx.strokeStyle = ansColor;
        octx.lineWidth = 3;
        octx.beginPath(); octx.arc(pt.cx, pt.cy, pt.r + 2.5, 0, Math.PI * 2); octx.stroke();
      });
    });

    return {
      rollNo,
      detectedGrade,
      detectedBranch,
      detectedKelas,
      decodedBlocks,
      slotCrops,
      scoring,
      isianCropUrl,
      overlayDataUrl: ovCanvas.toDataURL('image/jpeg', 0.82)
    };
  }

  /* ===================== RESOLUSI GEOMETRI LJK FLEKSIBEL LINTAS-UJIAN ===================== */
  function resolvePhysicalLayoutForSheet(exam, qr, classCfg, allExams) {
    const activeLayout = (exam && exam.layout && exam.layout.version === 'omr-layout-v2')
      ? exam.layout
      : window.OmrEngine.computeLjkLayout(exam && exam.config, classCfg || (exam && exam.config && exam.config.classOmrConfig));

    if (!qr) {
      return { layout: activeLayout, qrCompatibility: { mode: 'active', reusedCrossExam: false } };
    }

    // 1. Jika QR memiliki informasi geometri eksplisit S<slots>I<isian> (LJK Universal maupun LJK v2)
    if (qr.pgPgkSlots > 0) {
      const sameGeo = qr.pgPgkSlots === activeLayout.pgPgkSlots && (qr.isianSlots < 0 || qr.isianSlots === activeLayout.isianSlots);
      const physicalLayout = sameGeo
        ? activeLayout
        : window.OmrEngine.computeLjkLayout(
            {
              ...((exam && exam.config) || {}),
              pgPgkSlots: qr.pgPgkSlots,
              isianSlots: qr.isianSlots >= 0 ? qr.isianSlots : activeLayout.isianSlots
            },
            classCfg || (exam && exam.config && exam.config.classOmrConfig)
          );
      const isOtherExam = Boolean(qr.examId && exam && exam.id && qr.examId !== exam.id);
      return {
        layout: physicalLayout,
        qrCompatibility: {
          mode: qr.isUniversal ? 'universal' : (isOtherExam ? 'reused_old_ljk' : 'matched_exam'),
          reusedCrossExam: qr.isUniversal || isOtherExam,
          qrExamId: qr.examId || 'UNIVERSAL',
          physicalSlots: physicalLayout.pgPgkSlots,
          physicalIsian: physicalLayout.isianSlots
        }
      };
    }

    // 2. Jika LJK adalah cetakan lama (v1 tanpa tag S<slots>I<isian>) dari ujian sebelumnya:
    //    ambil geometri fisik dari paket ujian lama bila terdaftar, namun TETAP nilai menggunakan kunci ujian aktif!
    if (qr.examId && exam && qr.examId !== exam.id && Array.isArray(allExams)) {
      const oldExam = allExams.find((x) => x && x.id === qr.examId);
      if (oldExam) {
        const oldLayout = (oldExam.layout && oldExam.layout.version === 'omr-layout-v2')
          ? oldExam.layout
          : window.OmrEngine.computeLjkLayout(oldExam.config, classCfg || (oldExam.config && oldExam.config.classOmrConfig));
        return {
          layout: oldLayout,
          qrCompatibility: {
            mode: 'reused_old_ljk',
            reusedCrossExam: true,
            qrExamId: qr.examId,
            oldExamTitle: oldExam.title || qr.examId,
            physicalSlots: oldLayout.pgPgkSlots,
            physicalIsian: oldLayout.isianSlots
          }
        };
      }
    }

    return {
      layout: activeLayout,
      qrCompatibility: {
        mode: qr.isUniversal ? 'universal' : (qr.examId && exam && qr.examId !== exam.id ? 'reused_old_ljk' : 'matched_exam'),
        reusedCrossExam: Boolean(qr.isUniversal || (qr.examId && exam && qr.examId !== exam.id)),
        qrExamId: qr.examId || 'UNIVERSAL',
        physicalSlots: activeLayout.pgPgkSlots,
        physicalIsian: activeLayout.isianSlots
      }
    };
  }

  /* ===================== API UTAMA SCAN PANEL / A4 UTUH ===================== */
  function scanSinglePanelCanvas(panelCanvas, exam, customCorners, classCfg, allExams) {
    const baseLayout = (exam && exam.layout && exam.layout.version === 'omr-layout-v2')
      ? exam.layout
      : window.OmrEngine.computeLjkLayout(exam && exam.config, classCfg || (exam && exam.config && exam.config.classOmrConfig));

    const det = customCorners
      ? { corners: customCorners, autoDetected: true, foundCount: 4, engine: isOpenCvReady() ? 'opencv' : 'native' }
      : detectFourCornersOpenCV(panelCanvas);

    // Luruskan perspektif kertas LJK menggunakan cv.getPerspectiveTransform & cv.warpPerspective (atau fallback DLT)
    const rectCanvas = warpPerspectiveOpenCV(panelCanvas, det.corners);
    const qr = decodeQrFromCanvas(rectCanvas, baseLayout);
    const resolved = resolvePhysicalLayoutForSheet(exam, qr, classCfg, allExams);
    const result = readBubblesAndOverlay(rectCanvas, exam, resolved.layout);

    return {
      qr,
      qrCompatibility: resolved.qrCompatibility,
      cvEngine: det.engine || (isOpenCvReady() ? 'opencv' : 'native'),
      corners: det.corners,
      autoDetected: det.autoDetected,
      foundCount: det.foundCount,
      sourceWidth: panelCanvas.width,
      sourceHeight: panelCanvas.height,
      ...result
    };
  }

  /**
   * Memindai canvas/gambar (mendukung mode 'single', 'a4_split2' untuk 2 LJK sekaligus dalam 1 lembar A4 utuh, atau 'auto').
   */
  function scanCanvas(fullCanvas, exam, opts = {}) {
    const mode = opts.sheetMode || 'auto';
    const isLandscape = fullCanvas.width > fullCanvas.height * 1.12;
    const doSplit = mode === 'a4_split2' || (mode === 'auto' && isLandscape);

    if (!doSplit) {
      return [
        {
          panelLabel: 'LJK Tunggal',
          halfIdx: 1,
          ...scanSinglePanelCanvas(fullCanvas, exam, opts.customCorners || null, opts.classCfg, opts.allExams)
        }
      ];
    }

    // Potong A4 Landscape Utuh menjadi 2 panel (Kiri & Kanan) dengan sedikit overlap aman 2%
    const halfW = Math.round(fullCanvas.width * 0.51);
    const rightX = Math.max(0, fullCanvas.width - halfW);

    const leftC = document.createElement('canvas');
    leftC.width = halfW; leftC.height = fullCanvas.height;
    leftC.getContext('2d').drawImage(fullCanvas, 0, 0, halfW, fullCanvas.height, 0, 0, halfW, fullCanvas.height);

    const rightC = document.createElement('canvas');
    rightC.width = halfW; rightC.height = fullCanvas.height;
    rightC.getContext('2d').drawImage(fullCanvas, rightX, 0, halfW, fullCanvas.height, 0, 0, halfW, fullCanvas.height);

    return [
      { panelLabel: 'LJK Kiri (Potongan 1)', halfIdx: 1, ...scanSinglePanelCanvas(leftC, exam, null, opts.classCfg, opts.allExams) },
      { panelLabel: 'LJK Kanan (Potongan 2)', halfIdx: 2, ...scanSinglePanelCanvas(rightC, exam, null, opts.classCfg, opts.allExams) }
    ];
  }

  /* ===================== PENGIRIMAN PAYLOAD REST API KE GOOGLE APPS SCRIPT ===================== */
  function buildGasNilaiPayload(panel, exam) {
    const sc = (panel && panel.scoring) || {};
    const details = Array.isArray(sc.details) ? sc.details : [];
    const kodeUnikList = details
      .filter((d) => d && d.code && d.status !== 'kosong')
      .map((d) => d.code);
    return {
      timestamp: new Date().toISOString(),
      examId: (exam && exam.id) || '',
      id_kelas: (panel && panel.kelas) || '',
      id_siswa: (panel && panel.siswaId) || `ABSEN-${(panel && panel.rollNo) || '00'}`,
      nama_siswa: (panel && panel.studentName) || '',
      rollNo: (panel && panel.rollNo) || '',
      kode_unik_soal: kodeUnikList.join('|'),
      skor_pg: Number(sc.pgScore || 0),
      skor_pgk: Number(sc.pgkScore || 0),
      skor_isian: Number(sc.isianScore || 0),
      skor_akhir: Number(sc.totalScore || 0),
      json_raw_jawaban: {
        qr: panel && panel.qr,
        qrCompatibility: panel && panel.qrCompatibility,
        decodedBlocks: (panel && panel.decodedBlocks) || [],
        details,
        isianReview: (panel && panel.isianReview) || [],
        duplicates: sc.duplicates || []
      },
      base64_crop_isian_singkat: (panel && panel.isianCropUrl) || ''
    };
  }

  async function submitNilaiToGas(panel, exam) {
    const payload = buildGasNilaiPayload(panel, exam);
    const gasUrl = window.LmsApi && typeof window.LmsApi.getBackendUrl === 'function'
      ? window.LmsApi.getBackendUrl()
      : '';
    if (gasUrl) {
      const token = window.LmsApi.getToken ? window.LmsApi.getToken() : '';
      const resp = await fetch(gasUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ ...payload, token })
      });
      if (!resp.ok) throw new Error(`Gagal mengirim ke GAS (HTTP ${resp.status})`);
      return await resp.json();
    }
    if (window.LmsApi && typeof window.LmsApi.callApi === 'function') {
      return await window.LmsApi.callApi('t_omrSubmitNilai', payload);
    }
    throw new Error('Bridge API tidak tersedia.');
  }

  /* ===================== REAL-TIME LIVE VIDEO STABILIZER & AUTO-SCANNER ===================== */
  function createRealtimeVideoScanner(opts = {}) {
    let timerId = null;
    let prevCorners = null;
    let stableCount = 0;
    let cooldownUntil = 0;

    const cornerDist = (a, b) => Math.hypot((a.x || 0) - (b.x || 0), (a.y || 0) - (b.y || 0));

    const drawHud = (overlayCanvas, vw, vh, det, stableFrames, requiredFrames, inCooldown) => {
      if (!overlayCanvas) return;
      if (overlayCanvas.width !== vw || overlayCanvas.height !== vh) {
        overlayCanvas.width = vw;
        overlayCanvas.height = vh;
      }
      const ctx = overlayCanvas.getContext('2d');
      ctx.clearRect(0, 0, vw, vh);
      if (!det || !det.corners) return;
      const c = det.corners;
      const locked = det.autoDetected;
      ctx.save();
      ctx.strokeStyle = inCooldown
        ? '#10b981'
        : locked
        ? (stableFrames >= requiredFrames - 1 ? '#22c55e' : '#38bdf8')
        : 'rgba(251, 191, 36, 0.75)';
      ctx.lineWidth = locked ? 4 : 2.5;
      if (!locked) ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(c.tl.x, c.tl.y);
      ctx.lineTo(c.tr.x, c.tr.y);
      ctx.lineTo(c.br.x, c.br.y);
      ctx.lineTo(c.bl.x, c.bl.y);
      ctx.closePath();
      ctx.stroke();

      if (locked) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
        ctx.fill();
        [c.tl, c.tr, c.br, c.bl].forEach((pt) => {
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
    };

    const start = () => {
      stop();
      const intervalMs = Number(opts.intervalMs || 160);
      const requiredStable = Number(opts.requiredStableFrames || 3);
      timerId = setInterval(() => {
        const videoEl = typeof opts.getVideoEl === 'function' ? opts.getVideoEl() : opts.videoEl;
        const procCanvas = typeof opts.getProcCanvas === 'function' ? opts.getProcCanvas() : opts.procCanvas;
        const overlayCanvas = typeof opts.getOverlayCanvas === 'function' ? opts.getOverlayCanvas() : opts.overlayCanvas;
        if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight || videoEl.paused) return;

        const vw = videoEl.videoWidth;
        const vh = videoEl.videoHeight;
        const pCan = procCanvas || document.createElement('canvas');
        if (pCan.width !== vw || pCan.height !== vh) {
          pCan.width = vw;
          pCan.height = vh;
        }
        pCan.getContext('2d', { willReadFrequently: true }).drawImage(videoEl, 0, 0, vw, vh);

        const det = detectFourCornersOpenCV(pCan);
        const now = Date.now();
        const inCooldown = now < cooldownUntil;
        drawHud(overlayCanvas, vw, vh, det, stableCount, requiredStable, inCooldown);

        if (typeof opts.onStatus === 'function') {
          opts.onStatus({
            foundCount: det.foundCount,
            autoDetected: det.autoDetected,
            engine: det.engine,
            stableCount,
            requiredStable,
            inCooldown
          });
        }

        if (!det.autoDetected) {
          stableCount = 0;
          prevCorners = null;
          return;
        }

        if (inCooldown) return;
        if (opts.autoCaptureEnabled && !opts.autoCaptureEnabled()) return;

        if (prevCorners) {
          const maxShift = Math.max(
            cornerDist(det.corners.tl, prevCorners.tl),
            cornerDist(det.corners.tr, prevCorners.tr),
            cornerDist(det.corners.br, prevCorners.br),
            cornerDist(det.corners.bl, prevCorners.bl)
          );
          const tol = Math.max(14, vw * 0.018);
          if (maxShift <= tol) stableCount++;
          else stableCount = 1;
        } else {
          stableCount = 1;
        }
        prevCorners = det.corners;

        if (stableCount >= requiredStable) {
          stableCount = 0;
          prevCorners = null;
          cooldownUntil = Date.now() + Number(opts.cooldownMs || 3600);
          const snap = document.createElement('canvas');
          snap.width = vw;
          snap.height = vh;
          snap.getContext('2d').drawImage(pCan, 0, 0);
          if (typeof opts.onStableCapture === 'function') {
            opts.onStableCapture(snap, det);
          }
        }
      }, intervalMs);
    };

    const stop = () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      stableCount = 0;
      prevCorners = null;
    };

    return { start, stop };
  }

  /* ===================== SIMULATOR UJI SCAN LJK NYATA ===================== */
  /**
   * Menghasilkan foto LJK terisi secara realistis (dengan fiducial, QR, arsiran Roll No, Kelas & Cabang, PG, PGK,
   * 1 contoh kode duplikat, & tulisan Isian Singkat + kemiringan 2.2 derajat) untuk uji pipeline OMR 1-klik.
   */
  function generateSimulatedFilledLjkCanvas(exam, opts = {}) {
    const classCfg = opts.classCfg || (exam && exam.config && exam.config.classOmrConfig) || null;
    const layout = (exam && exam.layout && exam.layout.version === 'omr-layout-v2')
      ? exam.layout
      : window.OmrEngine.computeLjkLayout(exam && exam.config, classCfg);
    const kelas = opts.kelas || ((exam.classes && exam.classes[0]) || 'X.A');
    const rollStr = String(opts.rollNo || '05').padStart(2, '0');
    const objQs = (exam.questions || []).filter((q) => q.qType !== 'isian');
    const isianQs = (exam.questions || []).filter((q) => q.qType === 'isian');

    // Render SVG dasar tanpa mengunci kelas di QR agar pembacaan bulatan OMR Kelas+Cabang teruji murni!
    const svgStr = window.OmrEngine.renderLjkSvg(exam, layout, { kelas: '', classCfg, halfIdx: 1 });
    return new Promise((resolve, reject) => {
      const img = new Image();
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const base = document.createElement('canvas');
        base.width = 1000; base.height = 1414;
        const ctx = base.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 1000, 1414);
        ctx.drawImage(img, 0, 0, 1000, 1414);

        // Gambar arsiran Roll No
        ctx.fillStyle = '#18181b';
        [0, 1].forEach((dIdx) => {
          const digit = Number(rollStr[dIdx]);
          const cell = layout.rollNo[dIdx][digit];
          if (cell) {
            ctx.beginPath(); ctx.arc(cell.x, cell.y, cell.r * 0.85, 0, Math.PI * 2); ctx.fill();
          }
        });

        // Gambar arsiran OMR Kelas (10/11/12) & Cabang (A-I / Kustom)
        if (layout.classOmr) {
          const parsed = window.OmrEngine.parseClassToGradeBranch(kelas);
          const gTarget = (layout.classOmr.grades || []).find((g) => g.value.toUpperCase() === String(parsed.grade).toUpperCase()) || (layout.classOmr.grades && layout.classOmr.grades[0]);
          const bTarget = (layout.classOmr.branches || []).find((b) => b.value.toUpperCase() === String(parsed.branch).toUpperCase()) || (layout.classOmr.branches && layout.classOmr.branches[0]);
          if (gTarget) { ctx.beginPath(); ctx.arc(gTarget.x, gTarget.y, gTarget.r * 0.85, 0, Math.PI * 2); ctx.fill(); }
          if (bTarget) { ctx.beginPath(); ctx.arc(bTarget.x, bTarget.y, bTarget.r * 0.85, 0, Math.PI * 2); ctx.fill(); }
        }

        // Gambar arsiran soal acak pada slot LJK (sebagian benar, 1 salah, 1 duplikat untuk pengujian!)
        const fillCount = Math.min(layout.blocks.length, Math.max(1, objQs.length));
        for (let i = 0; i < fillCount; i++) {
          const blk = layout.blocks[i];
          // Pada slot terakhir (jika >=4 soal), sengaja buat duplikat soal ke-0 agar deteksi duplikat teruji!
          const q = (i === fillCount - 1 && fillCount >= 4) ? objQs[0] : objQs[i % objQs.length];
          if (!q || !q.codePairs) continue;
          // Hitamkan kode router (P-S)
          q.codePairs.forEach(([r, c]) => {
            const pt = blk.cells[r] && blk.cells[r][c];
            if (pt) { ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * 0.85, 0, Math.PI * 2); ctx.fill(); }
          });
          // Hitamkan jawaban di kolom T (1 soal sengaja salah agar nilai realistis)
          const ansToMark = (i === 2 && q.qType === 'pg') ? [(q.answer[0] === 'A' ? 'B' : 'A')] : (q.answer || ['A']);
          ansToMark.forEach((r) => {
            const pt = blk.cells[r] && blk.cells[r].T;
            if (pt) { ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * 0.85, 0, Math.PI * 2); ctx.fill(); }
          });
        }

        // Tulis contoh tulisan tangan pada kotak Isian Singkat
        if (layout.isianBox && isianQs.length) {
          const ib = layout.isianBox;
          const rowH = (ib.h - 28) / ib.rows;
          ctx.fillStyle = '#1e293b';
          ctx.font = 'italic 600 16px Georgia, serif';
          isianQs.slice(0, ib.rows).forEach((iq, idx) => {
            const ry = ib.y + 28 + idx * rowH + rowH * 0.68;
            ctx.fillText(iq.code || `IS-${idx + 1}`, ib.x + 48, ry);
            const ansSample = (iq.acceptAnswers && iq.acceptAnswers[0]) || (iq.answer && iq.answer[0]) || 'Syahadat';
            ctx.fillText(ansSample, ib.x + 195, ry);
          });
        }

        // Simulasikan foto kamera HP dengan latar meja abu-abu & rotasi ringan 2.2 derajat
        const cam = document.createElement('canvas');
        cam.width = 1120; cam.height = 1520;
        const cctx = cam.getContext('2d');
        cctx.fillStyle = '#cbd5e1';
        cctx.fillRect(0, 0, cam.width, cam.height);
        cctx.save();
        cctx.translate(cam.width / 2, cam.height / 2);
        cctx.rotate(0.035);
        cctx.drawImage(base, -500, -707);
        cctx.restore();
        resolve(cam);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gagal merender simulasi LJK.')); };
      img.src = url;
    });
  }

  window.OmrScanner = {
    RECT_W,
    RECT_H,
    isOpenCvReady,
    detectFourCorners,
    detectFourCornersOpenCV,
    warpPerspectiveOpenCV,
    scanSinglePanelCanvas,
    scanCanvas,
    buildGasNilaiPayload,
    submitNilaiToGas,
    createRealtimeVideoScanner,
    generateSimulatedFilledLjkCanvas
  };
})();
