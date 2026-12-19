/**
 * OMR GENERATOR v2.0 (jsPDF Vector Engine) — MAN 1 MUSI BANYUASIN
 * Mengekstrak pembuatan PDF LJK vektor murni berbasis jsPDF dengan merujuk langsung
 * pada geometri terkalibrasi dari window.OmrEngine (computeLjkLayout, FID, buildQrPayload):
 * - Mode Cetak A4 Dibagi 2 ('a4_split2'): A4 Landscape (297 x 210 mm), LJK Kiri (offsetX = 0 mm)
 *   dan LJK Kanan (offsetX = 148.5 mm) — rasio identik 1000 : 1414 sehingga titik koordinat (u, v)
 *   dan radius lingkaran 100% sinkron dengan OpenCV.js / Homografi di omrScanner.js.
 * - Mode Cetak A4 Penuh ('a4_full'): A4 Portrait (210 x 297 mm).
 * - QR Code Universal Fleksibel ('UNIVERSAL|...|S20I5|V2') sehingga LJK cetak lama
 *   tetap dapat dipakai langsung pada ujian-ujian baru tanpa perlu cetak ulang LJK.
 */
(function () {
  function norm(s) { return String(s == null ? '' : s).trim(); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function resolveJsPdfCtor() {
    if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF;
    if (window.jsPDF) return window.jsPDF;
    return null;
  }

  /**
   * Menggambar 1 panel LJK lengkap ke dokumen jsPDF pada posisi (offsetXMm, offsetYMm)
   * dengan ukuran panel (panelWMm x panelHMm).
   */
  function drawSingleLjkPanelPdf(doc, exam, layout, panelSpec) {
    const E = window.OmrEngine;
    const SVG_W = E.SVG_W; // 1000
    const SVG_H = E.SVG_H; // 1414
    const FID = E.FID;
    const ROWS = E.ROWS;
    const ALL_COLS = E.ALL_COLS;

    const ox = Number(panelSpec.offsetXMm || 0);
    const oy = Number(panelSpec.offsetYMm || 0);
    const pw = Number(panelSpec.panelWMm || 148.5);
    const ph = Number(panelSpec.panelHMm || 210);

    const sx = pw / SVG_W;
    const sy = ph / SVG_H;
    const sr = (sx + sy) / 2;

    const X = (ux) => ox + ux * sx;
    const Y = (uy) => oy + uy * sy;
    const W = (uw) => uw * sx;
    const H = (uh) => uh * sy;
    // Konversi ukuran font unit SVG (1000px) -> pt PDF (1 mm = 2.83465 pt)
    const pt = (svgPx) => Math.max(4.5, svgPx * sy * 2.76);

    const kelasLabel = norm(panelSpec.kelas);
    const halfIdx = panelSpec.halfIdx || 1;
    const isUniversal = panelSpec.universalQr !== false;
    const printBlankMeta = panelSpec.universalHeader === true || (isUniversal && panelSpec.universalHeader !== false);
    const qrPayload = E.buildQrPayload(exam, layout, {
      kelas: kelasLabel,
      halfIdx,
      universalQr: isUniversal,
      classCfg: panelSpec.classCfg
    });

    // 1. 4 FIDUCIAL MARKERS (Kotak hitam konsentris di 4 sudut untuk OpenCV contour detection)
    const drawFiducial = (cx, cy, size) => {
      const outer = size;
      const mid = size * 0.66;
      const inner = size * 0.34;
      doc.setFillColor(0, 0, 0);
      doc.rect(X(cx - outer / 2), Y(cy - outer / 2), W(outer), H(outer), 'F');
      doc.setFillColor(255, 255, 255);
      doc.rect(X(cx - mid / 2), Y(cy - mid / 2), W(mid), H(mid), 'F');
      doc.setFillColor(0, 0, 0);
      doc.rect(X(cx - inner / 2), Y(cy - inner / 2), W(inner), H(inner), 'F');
    };
    drawFiducial(FID.tl.x, FID.tl.y, FID.size);
    drawFiducial(FID.tr.x, FID.tr.y, FID.size);
    drawFiducial(FID.br.x, FID.br.y, FID.size);
    drawFiducial(FID.bl.x, FID.bl.y, FID.size);

    // Side Timing Marks
    doc.setFillColor(0, 0, 0);
    for (let ty = 216; ty <= 1224; ty += 144) {
      doc.rect(X(FID.tl.x - 6), Y(ty), W(12), H(12), 'F');
      doc.rect(X(FID.tr.x - 6), Y(ty), W(12), H(12), 'F');
    }

    // 2. HEADER IDENTITAS SISWA & UJIAN (x: 80..792, y: 58..176)
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.32);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(X(80), Y(58), W(712), H(118), 0.8, 0.8, 'FD');

    doc.setFillColor(15, 23, 42);
    doc.rect(X(80), Y(58), W(712), H(24), 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(pt(11.2));
    doc.setTextColor(255, 255, 255);
    doc.text('LEMBAR JAWABAN KOMPUTER (LJK) - MAN 1 MUSI BANYUASIN', X(92), Y(74));

    doc.setFontSize(pt(9.4));
    doc.setTextColor(226, 232, 240);
    doc.text('P-S: KODE SOAL | T: JAWABAN', X(780), Y(74), { align: 'right' });

    doc.setFillColor(248, 250, 252);
    doc.rect(X(81), Y(145), W(710), H(30), 'F');

    doc.setDrawColor(51, 65, 85);
    doc.setLineWidth(0.2);
    doc.line(X(80), Y(113), X(792), Y(113));
    doc.line(X(80), Y(145), X(792), Y(145));
    doc.line(X(522), Y(82), X(522), Y(145));

    const examTitle = printBlankMeta
      ? '..................................................'
      : norm((exam && exam.title) || 'Ulangan Harian OMR').slice(0, 34);
    const subjTitle = printBlankMeta
      ? '............................'
      : norm((exam && exam.subject) || 'Akidah Akhlak').slice(0, 20);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(pt(12));
    doc.text('NAMA :', X(92), Y(102));
    doc.text('TGL   :', X(534), Y(102));

    doc.setFontSize(pt(11.4));
    doc.text(`UJIAN : ${examTitle}`, X(92), Y(134));
    doc.text(`MAPEL : ${subjTitle}`, X(534), Y(134));

    doc.setFontSize(pt(9.5));
    doc.setTextColor(30, 41, 59);
    doc.text(
      'PETUNJUK: Hitamkan penuh. Isi NO. ABSEN & KELAS. P-Q-R-S = Kode Soal | T = Jawaban (PG: 1, PGK: 2-3). Abaikan nomor urut!',
      X(92),
      Y(164)
    );

    // 3. QR CODE VEKTOR FLEKSIBEL / UNIVERSAL (x: 802, y: 58, size: 118)
    const qb = layout.qrBox;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.28);
    doc.setFillColor(255, 255, 255);
    doc.rect(X(qb.x), Y(qb.y), W(qb.size), H(qb.size), 'FD');
    if (window.qrcode) {
      try {
        const qr = window.qrcode(0, 'M');
        qr.addData(qrPayload);
        qr.make();
        const count = qr.getModuleCount();
        const cellW = qb.size / (count + 2);
        doc.setFillColor(0, 0, 0);
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (qr.isDark(r, c)) {
              doc.rect(
                X(qb.x + (c + 1) * cellW),
                Y(qb.y + (r + 1) * cellW),
                W(cellW + 0.14),
                H(cellW + 0.14),
                'F'
              );
            }
          }
        }
      } catch (e) {}
    }

    // 4. KOTAK OMR NO. ABSEN & IDENTITAS KELAS (x: 80..494, y: 188..468)
    const co = layout.classOmr;
    const ibox = co.box;
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.3);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(X(ibox.x), Y(ibox.y), W(ibox.w), H(ibox.h), 0.8, 0.8, 'FD');

    doc.setFillColor(241, 245, 249);
    doc.rect(X(ibox.x + 1), Y(ibox.y + 1), W(ibox.w - 2), H(22), 'F');
    doc.setLineWidth(0.24);
    doc.line(X(ibox.x), Y(ibox.y + 23), X(ibox.x + ibox.w), Y(ibox.y + 23));
    doc.line(X(ibox.splitRollX), Y(ibox.y), X(ibox.splitRollX), Y(ibox.y + ibox.h));

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.18);
    if (doc.setLineDashPattern) doc.setLineDashPattern([0.7, 0.5], 0);
    doc.line(X(ibox.splitClassX), Y(ibox.y + 23), X(ibox.splitClassX), Y(ibox.y + ibox.h));
    if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);

    // 4A. NO. ABSEN (2 digit 0-9)
    const rollCenterX = (ibox.x + ibox.splitRollX) / 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(pt(10.6));
    doc.setTextColor(15, 23, 42);
    doc.text('NO. ABSEN', X(rollCenterX), Y(ibox.y + 16), { align: 'center' });

    doc.setDrawColor(71, 85, 105);
    doc.setLineWidth(0.2);
    doc.rect(X(layout.rollNo[0][0].x - 15), Y(ibox.y + 28), W(28), H(17));
    doc.rect(X(layout.rollNo[1][0].x - 15), Y(ibox.y + 28), W(28), H(17));

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    for (let num = 0; num <= 9; num++) {
      const cy = layout.rollNo[0][num].y;
      doc.setFontSize(pt(10));
      doc.setTextColor(51, 65, 85);
      doc.text(String(num), X(layout.rollNo[0][0].x - 18), Y(cy + 3.6), { align: 'right' });
      for (let d = 0; d < 2; d++) {
        const cell = layout.rollNo[d][num];
        doc.circle(X(cell.x), Y(cell.y), cell.r * sr, 'S');
      }
    }

    // 4B. IDENTITAS KELAS (KELAS 10/11/12 + CABANG A-I)
    const clsCenterX = (ibox.splitRollX + ibox.x + ibox.w) / 2;
    doc.setFontSize(pt(10.5));
    doc.setTextColor(15, 23, 42);
    doc.text('IDENTITAS KELAS (HITAMKAN)', X(clsCenterX), Y(ibox.y + 16), { align: 'center' });

    const gradeHdrX = (ibox.splitRollX + ibox.splitClassX) / 2;
    const branchHdrX = (ibox.splitClassX + ibox.x + ibox.w) / 2;
    doc.setFontSize(pt(9.6));
    doc.setTextColor(51, 65, 85);
    doc.text('KELAS', X(gradeHdrX), Y(ibox.y + 39), { align: 'center' });
    doc.text('CABANG', X(branchHdrX), Y(ibox.y + 39), { align: 'center' });

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.26);
    (co.grades || []).forEach((gCell) => {
      doc.setFontSize(pt(10.6));
      doc.setTextColor(15, 23, 42);
      doc.text(String(gCell.label), X(gCell.x - gCell.r - 7), Y(gCell.y + 3.8), { align: 'right' });
      doc.circle(X(gCell.x), Y(gCell.y), gCell.r * sr, 'S');
    });

    if ((co.grades || []).length <= 5) {
      const writeY = ibox.y + ibox.h - 46;
      doc.setFontSize(pt(8.4));
      doc.setTextColor(100, 116, 139);
      doc.text('TULIS KELAS:', X(gradeHdrX), Y(writeY), { align: 'center' });
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.2);
      doc.roundedRect(X(ibox.splitRollX + 10), Y(writeY + 5), W(ibox.splitClassX - ibox.splitRollX - 20), H(24), 0.5, 0.5, 'S');
      if (kelasLabel) {
        doc.setFontSize(pt(10.6));
        doc.setTextColor(15, 23, 42);
        doc.text(kelasLabel, X(gradeHdrX), Y(writeY + 21), { align: 'center' });
      }
    }

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    (co.branches || []).forEach((bCell) => {
      const fSize = bCell.label.length > 2 ? 8.5 : 10.2;
      doc.setFontSize(pt(fSize));
      doc.setTextColor(15, 23, 42);
      doc.text(String(bCell.label), X(bCell.x - bCell.r - 6), Y(bCell.y + 3.6), { align: 'right' });
      doc.circle(X(bCell.x), Y(bCell.y), bCell.r * sr, 'S');
    });

    // 5. MATRIKS GELEMBUNG KODE UNIK (A-E x P-S) & JAWABAN (Kolom T)
    (layout.blocks || []).forEach((blk) => {
      const rel = blk.relColX || { P: 46, Q: 76, R: 106, S: 136, T: 176 };
      const cardW = blk.w || 201;
      const cardH = blk.cardH || (24 + 4 * blk.cellRowStep + blk.bubbleR * 2 + 4);

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(X(blk.x), Y(blk.y), W(cardW), H(cardH), 0.7, 0.7, 'FD');

      // Badge nomor slot
      doc.setFillColor(15, 23, 42);
      doc.roundedRect(X(blk.x + 6), Y(blk.y + 4), W(23), H(14), 0.4, 0.4, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(pt(9.5));
      doc.setTextColor(255, 255, 255);
      doc.text(String(blk.slotNo), X(blk.x + 17.5), Y(blk.y + 14.3), { align: 'center' });

      // Bingkai kapsul kolom T (Jawaban PG/PGK)
      const tCx = blk.x + rel.T;
      doc.setDrawColor(100, 116, 139);
      doc.setLineWidth(0.18);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(X(tCx - 13), Y(blk.y + 3), W(26), H(cardH - 6), 0.5, 0.5, 'FD');
      doc.setFillColor(15, 23, 42);
      doc.roundedRect(X(tCx - 13), Y(blk.y + 3), W(26), H(14), 0.4, 0.4, 'F');

      // Header P Q R S | T
      doc.setFontSize(pt(10));
      ALL_COLS.forEach((colLbl) => {
        const cx = blk.x + rel[colLbl];
        if (colLbl === 'T') doc.setTextColor(255, 255, 255);
        else doc.setTextColor(15, 23, 42);
        doc.text(colLbl, X(cx), Y(blk.y + 13.6), { align: 'center' });
      });

      // Garis pemisah P-S dan T
      const sepX = blk.x + (rel.S + rel.T) / 2;
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.16);
      if (doc.setLineDashPattern) doc.setLineDashPattern([0.6, 0.6], 0);
      doc.line(X(sepX), Y(blk.y + 4), X(sepX), Y(blk.y + cardH - 4));
      if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);

      // Baris A-E & gelembung
      ROWS.forEach((rowLbl) => {
        const firstCell = blk.cells[rowLbl].P;
        doc.setFontSize(pt(9.8));
        doc.setTextColor(51, 65, 85);
        doc.text(rowLbl, X(blk.x + 18), Y(firstCell.y + 3.6), { align: 'center' });
        ALL_COLS.forEach((colLbl) => {
          const cell = blk.cells[rowLbl][colLbl];
          doc.setDrawColor(15, 23, 42);
          doc.setLineWidth(colLbl === 'T' ? 0.30 : 0.24);
          doc.circle(X(cell.x), Y(cell.y), cell.r * sr, 'S');
        });
      });
    });

    // 6. KOTAK BOUNDING BOX ISIAN SINGKAT
    if (layout.isianBox && layout.isianBox.rows > 0) {
      const ib = layout.isianBox;
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.32);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(X(ib.x), Y(ib.y), W(ib.w), H(ib.h), 0.8, 0.8, 'FD');

      doc.setFillColor(15, 23, 42);
      doc.rect(X(ib.x), Y(ib.y), W(ib.w), H(25), 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(pt(10.2));
      doc.setTextColor(255, 255, 255);
      doc.text('ISIAN SINGKAT - TULIS KODE SOAL (mis. IS-A2) DAN JAWABAN SINGKAT DENGAN JELAS', X(ib.x + 12), Y(ib.y + 16.8));

      const rowH = (ib.h - 25) / ib.rows;
      const codeColW = 148;
      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.24);
      doc.line(X(ib.x + codeColW), Y(ib.y + 25), X(ib.x + codeColW), Y(ib.y + ib.h));

      doc.setFontSize(pt(9));
      for (let i = 0; i < ib.rows; i++) {
        const ry = ib.y + 25 + i * rowH;
        if (i > 0) {
          doc.setDrawColor(148, 163, 184);
          doc.setLineWidth(0.18);
          doc.line(X(ib.x), Y(ry), X(ib.x + ib.w), Y(ry));
        }
        doc.setTextColor(148, 163, 184);
        doc.text(`Kode ${i + 1}:`, X(ib.x + 10), Y(ry + 14));
        doc.text('Jawaban:', X(ib.x + codeColW + 10), Y(ry + 14));
      }
    }
  }

  /**
   * Membuat instance dokumen jsPDF LJK siap unduh / pratinjau.
   * - Mode 'a4_split2': A4 Landscape (297 x 210 mm), LJK Kiri (offsetX = 0 mm) & LJK Kanan (offsetX = 148.5 mm).
   * - Mode 'a4_full': A4 Portrait (210 x 297 mm).
   */
  function generateLjkPdfDoc(exam, opts = {}) {
    const JsPDF = resolveJsPdfCtor();
    if (!JsPDF) {
      throw new Error('Library jsPDF belum termuat. Periksa koneksi internet atau gunakan tombol Cetak Browser.');
    }
    const E = window.OmrEngine;
    const classCfg = opts.classCfg || (exam && exam.config && exam.config.classOmrConfig) || E.defaultClassConfig();
    const effConfig = {
      ...((exam && exam.config) || {}),
      ...(opts.pgPgkSlots ? { pgPgkSlots: Number(opts.pgPgkSlots) } : {}),
      ...(opts.isianSlots !== undefined ? { isianSlots: Number(opts.isianSlots) } : {}),
      ...(opts.paperMode ? { paperMode: opts.paperMode } : {})
    };
    const layout = E.computeLjkLayout(effConfig, classCfg);
    const mode = opts.paperMode || effConfig.paperMode || 'a4_split2';
    const copies = clamp(Number(opts.copies || 2), 1, 80);
    const kelas = norm(opts.kelas);
    const universalQr = opts.universalQr !== false;
    const universalHeader = opts.universalHeader !== undefined ? opts.universalHeader : universalQr;

    if (mode === 'a4_split2') {
      const doc = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const sheetCount = Math.max(1, Math.ceil(copies / 2));
      for (let s = 0; s < sheetCount; s++) {
        if (s > 0) doc.addPage('a4', 'landscape');
        // Panel 1: Kiri (offsetX = 0 mm, lebar = 148.5 mm)
        drawSingleLjkPanelPdf(doc, exam, layout, {
          offsetXMm: 0,
          offsetYMm: 0,
          panelWMm: 148.5,
          panelHMm: 210,
          halfIdx: 1,
          kelas,
          classCfg,
          universalQr,
          universalHeader
        });
        // Garis potong tengah tepat di X = 148.5 mm
        doc.setDrawColor(100, 116, 139);
        doc.setLineWidth(0.25);
        if (doc.setLineDashPattern) doc.setLineDashPattern([1.6, 1.4], 0);
        doc.line(148.5, 4, 148.5, 206);
        if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);

        // Panel 2: Kanan (offsetX = 148.5 mm, lebar = 148.5 mm)
        drawSingleLjkPanelPdf(doc, exam, layout, {
          offsetXMm: 148.5,
          offsetYMm: 0,
          panelWMm: 148.5,
          panelHMm: 210,
          halfIdx: 2,
          kelas,
          classCfg,
          universalQr,
          universalHeader
        });
      }
      return { doc, layout, mode, sheetCount };
    }

    // Mode A4 Portrait Penuh (210 x 297 mm)
    const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    for (let s = 0; s < copies; s++) {
      if (s > 0) doc.addPage('a4', 'portrait');
      drawSingleLjkPanelPdf(doc, exam, layout, {
        offsetXMm: 0,
        offsetYMm: 0,
        panelWMm: 210,
        panelHMm: 297,
        halfIdx: 1,
        kelas,
        classCfg,
        universalQr,
        universalHeader
      });
    }
    return { doc, layout, mode, sheetCount: copies };
  }

  function downloadLjkPdf(exam, opts = {}) {
    const res = generateLjkPdfDoc(exam, opts);
    const universal = opts.universalQr !== false;
    const tag = universal
      ? `Universal_${res.layout.pgPgkSlots}Slot_${res.layout.isianSlots}Isian`
      : norm((exam && exam.title) || 'Ulangan').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 28);
    const modeTag = res.mode === 'a4_split2' ? 'A4_Bagi2' : 'A4_Penuh';
    const clsTag = opts.kelas ? `_${norm(opts.kelas).replace(/[^a-zA-Z0-9]+/g, '')}` : '';
    const fileName = `LJK_OMR_MAN1Muba_${tag}${clsTag}_${modeTag}.pdf`;
    res.doc.save(fileName);
    return { fileName, ...res };
  }

  function svgStringToImage(svgStr) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gagal merender gambar LJK.')); };
      img.src = url;
    });
  }

  /**
   * Mengekspor lembar LJK sebagai gambar JPG resolusi tinggi (siap cetak / bagikan):
   * - Mode 'a4_split2': 2480 x 1754 px (A4 Landscape dibagi 2 dengan garis potong tengah)
   * - Mode 'a4_full': 1754 x 2480 px (A4 Portrait penuh)
   */
  async function downloadLjkJpg(exam, opts = {}) {
    const E = window.OmrEngine;
    const classCfg = opts.classCfg || (exam && exam.config && exam.config.classOmrConfig) || E.defaultClassConfig();
    const effConfig = {
      ...((exam && exam.config) || {}),
      ...(opts.pgPgkSlots ? { pgPgkSlots: Number(opts.pgPgkSlots) } : {}),
      ...(opts.isianSlots !== undefined ? { isianSlots: Number(opts.isianSlots) } : {}),
      ...(opts.paperMode ? { paperMode: opts.paperMode } : {})
    };
    const layout = E.computeLjkLayout(effConfig, classCfg);
    const mode = opts.paperMode || effConfig.paperMode || 'a4_split2';
    const kelas = norm(opts.kelas);
    const universalQr = opts.universalQr !== false;
    const universalHeader = opts.universalHeader !== undefined ? opts.universalHeader : universalQr;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (mode === 'a4_split2') {
      const W = 2480;
      const H = 1754;
      canvas.width = W;
      canvas.height = H;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      const svgL = E.renderLjkSvg(exam, layout, { kelas, classCfg, halfIdx: 1, universalQr, universalHeader });
      const svgR = E.renderLjkSvg(exam, layout, { kelas, classCfg, halfIdx: 2, universalQr, universalHeader });
      const [imgL, imgR] = await Promise.all([svgStringToImage(svgL), svgStringToImage(svgR)]);

      const panelW = W / 2;
      ctx.drawImage(imgL, 0, 0, panelW, H);
      ctx.drawImage(imgR, panelW, 0, panelW, H);

      // Garis potong tengah di X = 50%
      ctx.save();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 14]);
      ctx.beginPath();
      ctx.moveTo(panelW, 24);
      ctx.lineTo(panelW, H - 24);
      ctx.stroke();
      ctx.restore();
    } else {
      const W = 1754;
      const H = 2480;
      canvas.width = W;
      canvas.height = H;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      const svg = E.renderLjkSvg(exam, layout, { kelas, classCfg, halfIdx: 1, universalQr, universalHeader });
      const img = await svgStringToImage(svg);
      ctx.drawImage(img, 0, 0, W, H);
    }

    const tag = universalQr
      ? `Universal_${layout.pgPgkSlots}Slot_${layout.isianSlots}Isian`
      : norm((exam && exam.title) || 'Ulangan').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 28);
    const modeTag = mode === 'a4_split2' ? 'A4_Bagi2' : 'A4_Penuh';
    const clsTag = kelas ? `_${kelas.replace(/[^a-zA-Z0-9]+/g, '')}` : '';
    const fileName = `LJK_OMR_MAN1Muba_${tag}${clsTag}_${modeTag}.jpg`;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    a.click();
    return { fileName, layout, mode };
  }

  window.OmrGenerator = {
    isJsPdfReady() { return Boolean(resolveJsPdfCtor()); },
    drawSingleLjkPanelPdf,
    generateLjkPdfDoc,
    downloadLjkPdf,
    downloadLjkJpg
  };
})();
