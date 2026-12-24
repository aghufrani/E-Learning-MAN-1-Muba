/* Teacher report versions. Only copies are editable here, never the student database. */
(() => {
  const labels = {
    dashboard: 'Ringkasan guru', grades: 'Rekap nilai', activity: 'Jam aktif',
    rapor: 'Rapor', remedial: 'Remedial dan pengayaan', peer: 'Penilaian sebaya',
    examgen: 'Generator soal', analisis: 'Analisis', omr: 'Ulangan OMR',
    banksoal: 'Bank soal', students: 'Daftar siswa'
  };
  const adapters = () => ({examgen: window.ExamGenUi, analisis: window.AnalisisReport, omr: window.OmrUi});
  const primary = 'px-3 py-2 rounded-lg bg-emerald-700 text-white font-bold';
  const secondary = 'px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 font-bold';
  const owner = u => u?.role === 'guru' ? String(u.email || u.id || '').toLowerCase() : '';
  let dialog;
  function toolbar(tab) {
    const caption = labels[tab];
    return `<div id="archiveBar" class="flex flex-wrap items-center gap-2 p-3 mb-3 bg-white rounded-xl border text-xs">
      <div class="mr-auto"><strong>Dokumentasi laporan</strong><div class="text-slate-500">Versi tersimpan di browser ini untuk akun guru Anda.</div></div>
      ${caption ? `<button class="${primary}" type="button" id="archiveSave">Simpan dokumentasi</button>` : ''}
      <button class="${secondary}" type="button" id="archiveOpen">Buka arsip</button>
    </div>`;
  }

  function store(user, op, value) {
    return new Promise((resolve,reject) => {
      if (!user) return reject(new Error('Akun guru tidak tersedia.'));
      const req = indexedDB.open('lms-report-versions', 1);
      req.onupgradeneeded = () => {
        const table = req.result.createObjectStore('reports', {keyPath:'id', autoIncrement:true});
        table.createIndex('owner','owner');
      };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('reports',op === 'list' ? 'readonly' : 'readwrite');
        const table = tx.objectStore('reports');
        let result;
        tx.oncomplete = () => { db.close(); resolve(result); };
        tx.onabort = () => { db.close(); reject(tx.error || new Error('Penyimpanan gagal.')); };
        try {
          if (op === 'save') {
            table.add({...value, owner:user, time:Date.now()});
          } else if (op === 'list') {
            result = [];
            const cursor = table.index('owner').openCursor(user,'prev');
            cursor.onsuccess = () => {
              const c = cursor.result;
              if (!c) return;
              const {id,title,tab,time,data,html} = c.value;
              result.push({id,title,tab,time,dual:!!data && !!html});
              c.continue();
            };
          } else {
            const get = table.get(value);
            get.onsuccess = () => {
              if (get.result?.owner !== user) return tx.abort();
              if (op === 'delete') table.delete(value);
              else result = get.result;
            };
          }
        } catch { tx.abort(); }
      };
    });
  }

  // Copy printable text, form values and tables without scripts, links or handlers.
  const tags = new Set('DIV P SPAN STRONG B I EM H1 H2 H3 H4 H5 H6 TABLE THEAD TBODY TFOOT TR TD TH BR UL OL LI SMALL SECTION ARTICLE PRE'.split(' '));
  function copy(node, target) {
    if (node.nodeType === 3) { target.append(node.data); return; }
    if (node.nodeType !== 1 || node.matches('script,style,button,svg,canvas,video,iframe,object,template,.hidden,.no-print,.noprint,.toolbar,[hidden],input[type=hidden],input[type=password],input[type=file]')) return;
    if (node.matches('input,textarea,select')) {
      const val = node.tagName === 'SELECT' ? [...node.selectedOptions].map(o => o.text).join(', ')
        : node.matches('[type=checkbox],[type=radio]') ? (node.checked ? '[x]' : '[ ]') : node.value;
      target.append(' ' + val + ' ');
      return;
    }
    if (node.tagName === 'IMG') {
      if (/^data:image\/(png|jpeg|webp);base64,/i.test(node.src)) {
        const img = document.createElement('img');
        img.src = node.src;
        img.width = Math.min(640,node.width || 90);
        target.append(img);
      }
      return;
    }
    const el = document.createElement(tags.has(node.tagName) ? node.tagName : 'div');
    if (node.matches('td,th')) {
      el.colSpan = node.colSpan;
      el.rowSpan = node.rowSpan;
    }
    for (const child of node.childNodes) copy(child,el);
    if (el.textContent.trim() || el.childElementCount || el.matches('br,td,th')) target.append(el);
  }
  function snapshot(root) {
    const out = document.createElement('div');
    for (const node of root.childNodes) copy(node,out);
    return out.innerHTML;
  }
  const sheetCss = '.reportCopy{color:#172033;background:white;font:14px/1.5 Arial;padding:16px;overflow:auto}.reportCopy table{border-collapse:collapse;width:100%;margin:10px 0}.reportCopy th,.reportCopy td{border:1px solid #94a3b8;padding:5px}.reportCopy th{background:#eef2f6}.reportCopy h1,.reportCopy h2,.reportCopy h3,.reportCopy h4{font-weight:bold;margin:10px 0}.reportCopy img{display:inline-block}.reportCopy pre{white-space:pre-wrap}@media print{.reportCopy{overflow:visible;font-size:10pt}}';
  function panel(title, parent = null) {
    if (!parent) dialog?.close();
    const d = document.createElement('dialog');
    dialog = d;
    d.style.cssText = 'margin:auto;width:min(1050px,96vw);max-height:90vh;overflow:auto;padding:18px;border-radius:16px;color:#172033;background:#f8fafc;font-size:13px';
    d.innerHTML = `<style>${sheetCss}</style><header class="flex gap-3 items-center mb-3"><strong class="text-lg mr-auto"></strong><button class="${secondary}">Tutup</button></header><div class="text-rose-700" role="alert"></div>`;
    d.querySelector('strong').textContent = title;
    d.querySelector('button').onclick = () => d.close();
    d.onclose = () => {
      if (dialog === d) dialog = parent?.open ? parent : null;
      d.remove();
    };
    document.body.append(d);
    d.showModal();
    return d;
  }
  function button(parent,label,fn,main=false) {
    const b = document.createElement('button');
    b.className = main ? primary : secondary;
    b.textContent = label;
    b.onclick = async () => {
      b.disabled = true;
      try { await fn(); }
      catch (e) {
        const alert = dialog?.querySelector('[role=alert]');
        if (alert) alert.textContent = e.name === 'QuotaExceededError' ? 'Penyimpanan penuh. Hapus arsip yang tidak diperlukan.' : 'Gagal memproses dokumentasi. ' + e.message;
      } finally { b.disabled = false; }
    };
    parent.append(b);
  }
  function field(d,placeholder,value='') {
    const el = document.createElement('input');
    el.className = 'w-full p-2 border rounded-lg mb-3';
    el.placeholder = placeholder;
    el.setAttribute('aria-label',placeholder);
    el.value = value;
    el.maxLength = 150;
    d.append(el);
    return el;
  }
  function saveAs(ctx,tab,title,make, parent = null) {
    const d = panel('Simpan versi baru', parent);
    const input = field(d,'Nama dokumentasi',title);
    input.select();
    button(d,'Simpan dokumentasi',async () => {
      if (!input.value.trim()) throw new Error('Isi nama dokumentasi.');
      const payload = make();
      if (!payload.html && !payload.data) throw new Error('Belum ada data laporan.');
      await store(ctx.user,'save',{tab,title:input.value.trim(),...payload});
      d.close();
      parent?.close();
      ctx.toast('Versi baru tersimpan di arsip.', 'success');
    },true);
  }
  function edit(ctx,row) {
    const d = panel(row.title);
    const controls = document.createElement('div');
    controls.className = 'flex gap-2 flex-wrap mb-2';
    d.append(controls);
    const area = document.createElement('div');
    area.className = 'reportCopy border rounded-lg';
    area.contentEditable = 'plaintext-only';
    area.setAttribute('aria-label','Salinan laporan yang dapat diedit');
    const parsed = new DOMParser().parseFromString(row.html,'text/html');
    for (const n of parsed.body.childNodes) copy(n,area);
    d.append(area);
    button(controls,'Simpan salinan baru',()=>saveAs(ctx,row.tab,row.title+' - revisi',()=>({html:snapshot(area)}),d),true);
    if (area.querySelector('table') && window.XLSX) button(controls,'Unduh tabel Excel',()=>{
      const book = window.XLSX.utils.book_new();
      const tables = [...area.querySelectorAll('table')].filter(t => !t.querySelector('table') && t.rows.length);
      for (const table of tables) {
        const sheet = window.XLSX.utils.table_to_sheet(table,{raw:true});
        window.XLSX.utils.book_append_sheet(book,sheet,'Tabel '+(book.SheetNames.length+1));
      }
      if (!book.SheetNames.length) throw new Error('Tidak ada tabel berisi data.');
      window.XLSX.writeFile(book,'Dokumentasi_Laporan.xlsx');
    });
    button(controls,'Cetak / PDF',()=>{
      const w = window.open('','_blank');
      if (!w) throw new Error('Izinkan jendela cetak.');
      w.document.title = row.title;
      const style = w.document.createElement('style');
      style.textContent = sheetCss;
      w.document.head.append(style);
      w.document.body.className = 'reportCopy';
      w.document.body.innerHTML = snapshot(area);
      w.print();
    });
    controls.append('Edit teks atau angka pada salinan ini. Nilai asli siswa tidak berubah.');
  }
  async function list(ctx) {
    const d = panel('Arsip dokumentasi');
    const search = field(d,'Cari nama atau jenis laporan');
    const help = document.createElement('p');
    help.className = 'text-xs text-slate-600 mb-2';
    help.textContent = 'Ulangan dibuka sebagai draf baru. Analisis memakai data LMS terkini. Pilih Lihat salinan untuk membaca tampilan saat disimpan.';
    d.append(help);
    const results = document.createElement('div');
    d.append(results);
    const rows = await store(ctx.user,'list');
    function draw() {
      results.replaceChildren();
      for (const item of rows) {
        const label = labels[item.tab] || item.tab;
        if (!(label+' '+item.title).toLowerCase().includes(search.value.toLowerCase())) continue;
        const line = document.createElement('div');
        line.className = 'flex items-center flex-wrap gap-2 border-b py-3';
        const desc = document.createElement('div');
        desc.className = 'mr-auto';
        const name = document.createElement('strong');
        name.textContent = item.title;
        desc.append(name,document.createElement('br'),label+' · '+new Date(item.time).toLocaleString('id-ID'));
        line.append(desc);
        button(line,'Buka / edit',async ()=>{
          const row = await store(ctx.user,'get',item.id);
          if (!row.data) return edit(ctx,row);
          if (!confirm('Buka versi ini di editor? Simpan pekerjaan yang belum disimpan terlebih dahulu. Arsip asli tetap tersedia.')) return;
          await adapters()[row.tab].restoreReport(row.data);
          d.close();
          ctx.go(row.tab);
        },true);
        if (item.dual) button(line,'Lihat salinan',async () => edit(ctx,await store(ctx.user,'get',item.id)));
        button(line,'Hapus',async ()=>{
          if (!confirm('Hapus permanen versi “'+item.title+'” dari arsip?')) return;
          await store(ctx.user,'delete',item.id);
          rows.splice(rows.indexOf(item),1);
          draw();
        });
        results.append(line);
      }
      if (!results.childElementCount) results.textContent = rows.length ? 'Tidak ada laporan yang cocok.' : 'Belum ada dokumentasi tersimpan.';
    }
    search.oninput = draw;
    draw();
  }
  function bind(state,go,toast) {
    const tab = state.tTab;
    const user = owner(state.user);
    const ctx = {user,go,toast};
    const save = document.getElementById('archiveSave');
    const open = document.getElementById('archiveOpen');
    if (!user || !open) return;
    document.getElementById('archiveBar').archiveContext = ctx;
    open.onclick = () => list(ctx).catch(e=>toast('Arsip tidak dapat dibuka. '+e.message,'error'));
    if (!save) return;
    if (tab === 'omr') {
      document.querySelectorAll('[data-archive-exam]').forEach(b => {
        b.onclick = () => {
          const exam = window.OmrUi.getState().exams.find(e => String(e.id) === b.dataset.archiveExam);
          if (!exam) return toast('Ulangan tidak ditemukan.', 'error');
          saveAs(ctx,tab,exam.title || 'Ulangan',()=>({data:{exam:structuredClone(exam),print:{}}}));
        };
      });
    }
    save.onclick = () => {
      const api = adapters()[tab];
      const subject = tab === 'examgen' ? document.querySelector('[data-eg-meta=examType]')?.value
        : tab === 'omr' ? document.getElementById('omrTitle')?.value : '';
      const title = (subject || labels[tab])+' - '+new Date().toLocaleDateString('id-ID');
      saveAs(ctx,tab,title,()=>{
        if (api?.captureReport) {
          const data = api.captureReport();
          if (data) return {data, html:snapshot(document.getElementById('reportContent'))};
        }
        return {html:snapshot(document.getElementById('reportContent'))};
      });
    };
  }
  // Keep a copy of the rendered report before the underlying grade data changes.
  function attachPrint(w,tab) {
    const bar = document.getElementById('archiveBar');
    const ctx = bar?.archiveContext;
    if (!ctx || !w?.document?.body) return;
    const print = w.document.querySelector('button[onclick*="print"]');
    if (!print) return;
    const save = w.document.createElement('button');
    save.textContent = 'Simpan dokumentasi';
    save.style.marginLeft = '8px';
    save.onclick = async () => {
      if (!bar.isConnected || bar.archiveContext !== ctx) return w.alert('Buka ulang pratinjau dari halaman guru.');
      const title = w.prompt('Nama dokumentasi', w.document.title || labels[tab])?.trim();
      if (!title) return;
      save.disabled = true;
      try {
        const html = snapshot(w.document.body);
        await store(ctx.user,'save',{tab,title,html});
        w.alert('Dokumentasi tersimpan. Buka arsip di halaman guru untuk mengedit salinan.');
      } catch (e) { w.alert('Gagal menyimpan. '+e.message); }
      finally { save.disabled = false; }
    };
    print.after(save);
  }
  window.ReportArchive = {toolbar,bind,attachPrint};
})();
