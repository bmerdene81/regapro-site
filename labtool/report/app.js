/* =====================================================================
   Лабын тайлан гаргагч — Six LAB V27, бүгд хөтөч дээр.
   Нэвтрэлт /labtool/ дээр бүртгэлтэй redirect-ийг дахин ашиглана.
   Лого, MNAS, гарын үсэг репод байхгүй: ETT_lab_report_assets эсвэл IndexedDB.
   ===================================================================== */
window.RP = (function () {
  'use strict';

  const CFG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    assetTitle: 'ETT_lab_report_assets'
  };
  const ASSETS = ['lab-logo.jpg', 'mnas-17025.jpg', 'qa-signature.png', 'qc-signature.png'];
  const TESTS = [
    ['tensile', 'Суналт', 'Tensile'],
    ['ucs', 'Нэг тэнхлэгт', 'Uniaxial'],
    ['triaxial', 'Гурван тэнхлэгт', 'Triaxial'],
    ['direct_shear', 'Шууд зүсэлт', 'Direct shear'],
    ['slake', 'Slake', 'Slake'],
    ['moisture_sensitivity', 'Чийгийн мэдрэмж', 'Moisture']
  ];
  const APPROVED_QC = 'Baljinnyam.G';
  const APPROVED_QA = 'Jamsran.G';

  const readLang = () => { try { return JSON.parse(localStorage.getItem('dr_lang')) === 'en' ? 'en' : 'mn'; } catch (e) { return 'mn'; } };
  const saveLang = (l) => { try { localStorage.setItem('dr_lang', JSON.stringify(l)); } catch (e) { /* хаалттай */ } };
  let LANG = readLang();

  const STR = {
    mn: {
      docTitle: 'Лабын тайлан гаргагч · RegaPro',
      title: 'Лабын тайлан гаргагч', back: '← Лабын хэрэгслүүд',
      h1: 'Лабын тайлан гаргагч (PDF)',
      lead: 'Six LAB V27. Суналт, UCS, гурван тэнхлэгт (cohesion), шууд зүсэлт, slake, чийгийн мэдрэмж. Excel хөтөч дээрээ үлдэнэ.',
      tabB: 'Үндсэн тайлан', tabI: 'Дотоод хяналт',
      excel: 'Excel файлууд', pick: 'Сонгох', hole: 'Цооног', scope: 'Хамрах', scopeDate: 'Нэг өдөр', scopeMonth: 'Сар', scopeAll: 'Бүх огноо',
      dup: 'Давхардсан', rdate: 'Тайлангийн огноо', sign: 'Гарын үсэгтэй', batch: 'Багц',
      hint: 'Гарын үсэг анхдагчаар хаалттай. Асаавал зөвхөн QC Baljinnyam.G, QA Jamsran.G дээр тавина. Блоктой мөр байвал PDF гарахгүй.',
      ihint: 'Дотоод хяналт нь YY_MM багцаар (жишээ нь 26_10-A-1) суналт, UCS, гурван тэнхлэгийг шалгана. Triaxial мөр бүр нэг хуудас.',
      qc: 'QC шалгах', pdf: 'PDF үүсгэх', help: 'Заавар',
      s1: '05–10 дугаартай Excel-ээ сонгоно. Нягт, чийг, хувийн жин, температурын файл хамт байж болно.',
      s2: 'Төрлөө сонгоод QC шалгана. Дараа нь PDF татна. Зураг байхгүй бол зургийн нүд хоосон үлдэнэ.',
      s3: 'Лого, MNAS тэмдэг, гарын үсгийг байгууллагын ETT_lab_report_assets багцаас авна. Олдохгүй бол дөрвөн файлаа энд сонгоно. Тэдгээр зураг репод орохгүй.',
      signout: 'Гарах', none: '—', files: '{0} файл',
      needHub: 'Нэвтрээгүй байна. Лабын хэрэгслүүдийн нүүрээр орно уу.',
      openHub: 'Лабын хэрэгслүүд рүү',
      errLib: 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.',
      busy: 'Бэлдэж байна…',
      sum: 'Шалгасан: {0} | PDF-д орно: {1} | Анхааруулга: {2} | Блок: {3}',
      empty: 'Excel сонгоод QC шалгана уу.',
      noRows: 'Энэ шүүлтүүрт мөр алга.',
      assetMissing: 'ETT_lab_report_assets олдсонгүй. PDF-ийг лого, MNAS тэмдэг, гарын үсэггүйгээр гаргаж болно. Дөрвөн зургаа энд сонговол зөвхөн энэ хөтөчид хадгалагдана.',
      assetPartial: 'Багцад зарим зураг дутуу байна. Дутууг доороос нөхнө үү.',
      assetOk: 'Зургууд ачаалагдсан ({0}).',
      pickAssets: 'Дөрвөн зураг сонгох',
      signBlock: 'Гарын үсэг зөвхөн QC Baljinnyam.G, QA Jamsran.G дээр тавигдана.',
      noPdf: 'PDF-д орох дээж алга.',
      made: 'PDF гарсан. {0} хуудас.'
    },
    en: {
      docTitle: 'Lab report generator · RegaPro',
      title: 'Lab report generator', back: '← Lab tools',
      h1: 'Lab report generator (PDF)',
      lead: 'Six LAB V27. Tensile, UCS, triaxial (with cohesion), direct shear, slake and moisture sensitivity. The Excel stays in this browser.',
      tabB: 'Borehole report', tabI: 'Internal control',
      excel: 'Excel files', pick: 'Choose', hole: 'Drillhole', scope: 'Scope', scopeDate: 'One day', scopeMonth: 'Month', scopeAll: 'All dates',
      dup: 'Duplicates', rdate: 'Report date', sign: 'With signatures', batch: 'Batch',
      hint: 'Signatures are off by default. When on, they are used only for QC Baljinnyam.G and QA Jamsran.G. A blocked row stops the PDF.',
      ihint: 'Internal control selects a YY_MM batch (for example 26_10-A-1) for tensile, UCS and triaxial. Each triaxial row is one page.',
      qc: 'Check QC', pdf: 'Build PDF', help: 'How to',
      s1: 'Choose the 05–10 Excel files. Density, moisture, specific gravity and the temperature file can come along.',
      s2: 'Pick the test types, run QC, then download the PDF. A missing photo leaves that panel blank.',
      s3: 'The logo, MNAS mark and signatures come from the organisation item ETT_lab_report_assets. If it is missing, choose the four files here. They are not stored in the repository.',
      signout: 'Sign out', none: '—', files: '{0} files',
      needHub: 'You are not signed in. Open Lab tools first.',
      openHub: 'Go to Lab tools',
      errLib: 'A required library did not load. Check the connection and reload.',
      busy: 'Working…',
      sum: 'Checked: {0} | In the PDF: {1} | Warnings: {2} | Blocked: {3}',
      empty: 'Choose the Excel files, then run QC.',
      noRows: 'Nothing matches.',
      assetMissing: 'ETT_lab_report_assets was not found. A PDF can still be built without the logo, MNAS mark and signatures. The four pictures you choose stay in this browser.',
      assetPartial: 'The asset pack is missing some pictures. Add the rest below.',
      assetOk: 'Pictures loaded ({0}).',
      pickAssets: 'Choose the four pictures',
      signBlock: 'Signatures are only applied for QC Baljinnyam.G and QA Jamsran.G.',
      noPdf: 'No sample is ready for a PDF.',
      made: 'PDF ready. {0} pages.'
    }
  };

  const t = (k, ...a) => String((STR[LANG] && STR[LANG][k] != null) ? STR[LANG][k] : STR.mn[k]).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (id) => document.getElementById(id);
  const R = () => window.LabReport;

  const state = {
    user: '', signout: null, mode: 'b',
    filesB: [], filesI: [], items: [], kind: '',
    assets: {}, assetSource: ''
  };

  function applyText() {
    document.documentElement.lang = LANG;
    document.title = t('docTitle');
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    const ub = $('userBtn');
    if (ub && state.user) ub.textContent = state.user + ' · ' + t('signout');
    paintFiles();
    paintAssets();
    render();
  }

  function testLabel(id) {
    const row = TESTS.find((item) => item[0] === id);
    return row ? row[LANG === 'en' ? 2 : 1] : id;
  }

  function paintTypes() {
    const draw = (host, ids, picked) => {
      host.innerHTML = ids.map((id) => '<button type="button" data-test="' + id + '" aria-pressed="' + (picked.has(id) ? 'true' : 'false') + '">' + esc(testLabel(id)) + '</button>').join('');
      host.querySelectorAll('button').forEach((button) => button.addEventListener('click', () => {
        button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      }));
    };
    draw($('typesB'), TESTS.map((row) => row[0]), new Set(['tensile']));
    draw($('typesI'), ['tensile', 'ucs', 'triaxial'], new Set(['tensile', 'ucs', 'triaxial']));
  }

  function selectedTypes(host) {
    return Array.from(host.querySelectorAll('button[aria-pressed=true]')).map((button) => button.dataset.test);
  }

  function paintFiles() {
    $('nameB').textContent = state.filesB.length ? t('files', state.filesB.length) : t('none');
    $('nameI').textContent = state.filesI.length ? t('files', state.filesI.length) : t('none');
  }

  function paintAssets() {
    const note = $('assetNotice');
    const have = ASSETS.filter((name) => state.assets[name]);
    const missing = ASSETS.filter((name) => !state.assets[name]);
    note.hidden = false;
    if (!missing.length) {
      note.innerHTML = '<strong>' + esc(t('assetOk', state.assetSource || 'browser')) + '</strong>';
    } else if (have.length) {
      note.innerHTML = '<strong>' + esc(t('assetPartial')) + '</strong> ' + esc(missing.join(', ')) + assetPicker();
    } else {
      note.innerHTML = '<strong>' + esc(t('assetMissing')) + '</strong>' + assetPicker();
    }
  }

  function assetPicker() {
    return '<div class="assets">' + ASSETS.map((name) => '<span class="' + (state.assets[name] ? 'ok' : 'miss') + '">' + esc(name) + '</span>').join('') +
      '</div><label class="btn ghost filebtn" style="margin-top:8px"><span>' + esc(t('pickAssets')) + '</span><input id="assetFiles" type="file" accept=".jpg,.jpeg,.png" multiple></label>';
  }

  function setTab(mode) {
    state.mode = mode;
    $('tabB').setAttribute('aria-selected', String(mode === 'b'));
    $('tabI').setAttribute('aria-selected', String(mode === 'i'));
    $('panelB').classList.toggle('on', mode === 'b');
    $('panelI').classList.toggle('on', mode === 'i');
    render();
  }

  async function filesToBucket(list) {
    const bucket = { tests: {}, ancillary: {} };
    for (const file of list) {
      const kind = R().fileForName(file.name);
      if (!kind) continue;
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (kind === 'inspection') bucket.inspection = bytes;
      else if (kind === 'density' || kind === 'moisture' || kind === 'specific_gravity') bucket.ancillary[kind] = bytes;
      else bucket.tests[kind] = bytes;
    }
    return bucket;
  }

  function boreholeRequest() {
    const scope = $('scope').value;
    return R().defaultRequest({
      drillhole: $('hole').value.trim() || 'WTSBH_26001',
      testTypes: selectedTypes($('typesB')),
      selectedDate: scope === 'date' ? $('day').value : null,
      selectedMonth: scope === 'month' ? $('month').value : null,
      allDates: scope === 'all',
      duplicateMode: $('dup').value,
      profile: 'standard',
      qcName: APPROVED_QC,
      qaName: APPROVED_QA
    });
  }

  function internalRequest() {
    const batch = ($('batch').value || '26_07').trim();
    const month = batch.length >= 5 ? '20' + batch.slice(0, 2) + '-' + batch.slice(3, 5) : '2026-07';
    return R().defaultRequest({
      drillhole: batch,
      testTypes: selectedTypes($('typesI')),
      selectedDate: null,
      selectedMonth: month,
      allDates: false,
      profile: 'internal_control',
      duplicateMode: 'all',
      qcName: APPROVED_QC,
      qaName: APPROVED_QA
    });
  }

  function statusClass(value) {
    if (value === 'PASS') return 'ok';
    if (value === 'PASS_WITH_WARNING' || value === 'NO_RESULT') return 'warn';
    return 'err';
  }

  function notesOf(item) {
    const bits = [].concat(item.blockers || [], item.warnings || []);
    return bits.join(' ');
  }

  function render() {
    const head = $('grid').querySelector('thead');
    const body = $('grid').querySelector('tbody');
    const active = state.kind === state.mode;
    if (!active || !state.items.length) {
      head.innerHTML = '';
      body.innerHTML = '<tr><td class="notes">' + esc(t('empty')) + '</td></tr>';
      return;
    }
    const cols = LANG === 'en' ? ['Sample', 'Lab ID', 'Type', 'Status', 'Notes'] : ['Дээж', 'Lab ID', 'Төрөл', 'Төлөв', 'Тайлбар'];
    head.innerHTML = '<tr>' + cols.map((name) => '<th>' + esc(name) + '</th>').join('') + '</tr>';
    body.innerHTML = state.items.map((item) => '<tr><td>' + esc(item.sample_id) + '</td><td>' + esc(item.lab_id) + '</td><td>' + esc(testLabel(item.test_type)) + '</td><td class="' + statusClass(item.status) + '">' + esc(item.status) + '</td><td class="notes">' + esc(notesOf(item)) + '</td></tr>').join('');
  }

  function summarise(id, items, err) {
    const el = $(id);
    if (err) { el.className = 'summary bad'; el.textContent = err; return; }
    const counts = R().countStatus(items);
    const warn = items.filter((item) => item.status === 'PASS_WITH_WARNING').length;
    const blocked = items.filter((item) => item.status === 'BLOCKED').length;
    el.className = 'summary ' + (blocked ? 'bad' : 'ok');
    el.textContent = t('sum', counts.selected, counts.renderable, warn, blocked);
  }

  async function run(which) {
    const button = $(which === 'b' ? 'runB' : 'runI');
    const prev = button.textContent;
    button.disabled = true;
    button.textContent = t('busy');
    try {
      const list = which === 'b' ? state.filesB : state.filesI;
      if (!list.length) throw new Error(t('empty'));
      const items = R().auditFiles(await filesToBucket(list), which === 'b' ? boreholeRequest() : internalRequest());
      state.kind = which;
      state.items = items;
      summarise(which === 'b' ? 'sumB' : 'sumI', items);
      $(which === 'b' ? 'pdfB' : 'pdfI').disabled = !items.length;
      render();
    } catch (err) {
      state.kind = which;
      state.items = [];
      summarise(which === 'b' ? 'sumB' : 'sumI', [], (err && err.message) || String(err));
      render();
    } finally {
      button.disabled = false;
      button.textContent = prev;
    }
  }

  function placeholderJpeg(label) {
    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 160;
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#e7eef3';
    pen.fillRect(0, 0, 280, 160);
    pen.strokeStyle = '#6d8494';
    pen.strokeRect(6, 6, 268, 148);
    pen.fillStyle = '#1c3344';
    pen.font = '700 18px sans-serif';
    pen.fillText(label, 24, 88);
    const raw = atob(canvas.toDataURL('image/jpeg', 0.85).split(',')[1]);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  async function publicMark() {
    try {
      const response = await fetch('../../images/logo-mark.png');
      if (!response.ok) return null;
      return new Uint8Array(await response.arrayBuffer());
    } catch (e) {
      return null;
    }
  }

  async function fontBytes() {
    const [regular, bold] = await Promise.all([
      fetch('fonts/NotoSans-Regular.ttf').then((response) => response.arrayBuffer()),
      fetch('fonts/NotoSans-Bold.ttf').then((response) => response.arrayBuffer())
    ]);
    return { regular: new Uint8Array(regular), bold: new Uint8Array(bold) };
  }

  async function buildPdf(which) {
    const button = $(which === 'b' ? 'pdfB' : 'pdfI');
    const prev = button.textContent;
    button.disabled = true;
    button.textContent = t('busy');
    try {
      const fonts = await fontBytes();
      const mark = await publicMark();
      const assets = {
        regular: fonts.regular,
        bold: fonts.bold,
        logo: state.assets['lab-logo.jpg'] || placeholderJpeg('ЛАБ'),
        mnas: state.assets['mnas-17025.jpg'] || placeholderJpeg('MNAS'),
        preparedMark: mark || placeholderJpeg('RegaPro'),
        qcSignature: state.assets['qc-signature.png'] || null,
        qaSignature: state.assets['qa-signature.png'] || null,
        withSignatures: which === 'b' && $('sign').checked && Boolean(state.assets['qc-signature.png'] && state.assets['qa-signature.png'])
      };
      if ($('sign').checked && which === 'b' && !assets.withSignatures) {
        /* Гарын үсгийн зураг байхгүй бол шугам үлдэнэ. */
      }
      const pdf = await R().renderV26Pdf(state.items, assets, which === 'b' ? $('hole').value.trim() : $('batch').value.trim(), {
        report_date: $(which === 'b' ? 'reportDate' : 'reportDateI').value,
        report_profile: which === 'b' ? 'standard' : 'internal_control'
      });
      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      $('pdfBox').hidden = false;
      $('pdfFrame').src = url;
      const a = document.createElement('a');
      a.href = url;
      a.download = (which === 'b' ? 'lab_report_' : 'internal_') + (which === 'b' ? $('hole').value.trim() : $('batch').value.trim()) + '.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      summarise(which === 'b' ? 'sumB' : 'sumI', state.items);
      const el = $(which === 'b' ? 'sumB' : 'sumI');
      el.textContent = el.textContent + ' ' + t('made', R().assertReportPages(state.items, {}).length);
    } catch (err) {
      summarise(which === 'b' ? 'sumB' : 'sumI', [], (err && err.message) || String(err));
    } finally {
      button.disabled = false;
      button.textContent = prev;
    }
  }

  function openStore() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('lab-report-assets', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function readStore() {
    try {
      const db = await openStore();
      const found = {};
      await new Promise((resolve) => {
        const tx = db.transaction('files', 'readonly');
        const store = tx.objectStore('files');
        ASSETS.forEach((name) => {
          const get = store.get(name);
          get.onsuccess = () => { if (get.result) found[name] = new Uint8Array(get.result); };
        });
        tx.oncomplete = resolve;
      });
      db.close();
      return found;
    } catch (e) {
      return {};
    }
  }

  async function writeStore(map) {
    const db = await openStore();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      const store = tx.objectStore('files');
      Object.keys(map).forEach((name) => store.put(map[name], name));
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }

  async function takeAssetFiles(list) {
    const map = {};
    for (const file of list) {
      const key = ASSETS.find((name) => name === file.name.toLowerCase());
      if (!key) continue;
      map[key] = new Uint8Array(await file.arrayBuffer());
    }
    if (!Object.keys(map).length) return;
    Object.assign(state.assets, map);
    state.assetSource = 'browser';
    try { await writeStore(map); } catch (e) { /* хувийн горим */ }
    paintAssets();
  }

  async function loadOrgAssets(esriRequest, sharing) {
    const data = (await esriRequest(sharing + '/rest/search', {
      query: { f: 'json', q: 'title:"' + CFG.assetTitle + '"', num: 20, sortField: 'modified', sortOrder: 'desc' },
      responseType: 'json'
    })).data;
    const item = (data.results || []).find((row) => String(row.title || '').replace(/\.zip$/i, '').toLowerCase() === CFG.assetTitle.toLowerCase());
    if (!item) return false;
    const bytes = new Uint8Array((await esriRequest(sharing + '/rest/content/items/' + item.id + '/data', { responseType: 'array-buffer' })).data);
    const unpacked = await R().unzipAssets(bytes);
    if (!Object.keys(unpacked).length) return false;
    state.assets = unpacked;
    state.assetSource = CFG.assetTitle;
    try { await writeStore(unpacked); } catch (e) { /* хадгалахгүй */ }
    return true;
  }

  function wire() {
    document.querySelectorAll('.lang button').forEach((button) => button.addEventListener('click', () => {
      LANG = button.dataset.lang === 'en' ? 'en' : 'mn';
      saveLang(LANG);
      const pickedB = new Set(selectedTypes($('typesB')));
      const pickedI = new Set(selectedTypes($('typesI')));
      applyText();
      paintTypes();
      $('typesB').querySelectorAll('button').forEach((node) => node.setAttribute('aria-pressed', String(pickedB.has(node.dataset.test))));
      $('typesI').querySelectorAll('button').forEach((node) => node.setAttribute('aria-pressed', String(pickedI.has(node.dataset.test))));
    }));
    $('userBtn').addEventListener('click', () => { if (state.signout) state.signout(); });
    $('tabB').addEventListener('click', () => setTab('b'));
    $('tabI').addEventListener('click', () => setTab('i'));
    $('filesB').addEventListener('change', () => { state.filesB = Array.from($('filesB').files || []); paintFiles(); });
    $('filesI').addEventListener('change', () => { state.filesI = Array.from($('filesI').files || []); paintFiles(); });
    $('runB').addEventListener('click', () => run('b'));
    $('runI').addEventListener('click', () => run('i'));
    $('pdfB').addEventListener('click', () => buildPdf('b'));
    $('pdfI').addEventListener('click', () => buildPdf('i'));
    document.body.addEventListener('change', (event) => {
      if (event.target && event.target.id === 'assetFiles') takeAssetFiles(event.target.files);
    });
  }

  function showApp(user) {
    state.user = user || '';
    $('app').hidden = false;
    $('gate').hidden = true;
    const ub = $('userBtn');
    ub.hidden = !state.user;
    ub.textContent = (state.user ? state.user + ' · ' : '') + t('signout');
  }

  function showGate(message) {
    $('app').hidden = true;
    const gate = $('gate');
    gate.hidden = false;
    gate.innerHTML = esc(message) + ' <a class="back" href="../">' + esc(t('openHub')) + '</a>';
  }

  function hubUrl() { return new URL('../', location.href); }

  async function afterSignIn(esriRequest, sharing) {
    const stored = await readStore();
    state.assets = stored;
    if (Object.keys(stored).length) state.assetSource = 'browser';
    if (esriRequest) {
      try { await loadOrgAssets(esriRequest, sharing); } catch (e) { /* мэдэгдэл доор */ }
    }
    paintAssets();
  }

  function boot() {
    wire();
    paintTypes();
    applyText();
    if (!window.LabReport) { showGate(t('errLib')); return; }
    if (window.LAB_PREVIEW) {
      state.signout = () => location.reload();
      showApp(window.LAB_PREVIEW.user || 'Preview');
      afterSignIn(null, '');
      return;
    }
    const hub = hubUrl();
    if (typeof window.require !== 'function') { showGate(t('errLib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CFG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({
        appId: CFG.appId,
        portalUrl: CFG.portalUrl,
        popup: false,
        flowType: 'auto',
        redirectUri: hub.origin + hub.pathname
      })]);
      state.signout = () => { esriId.destroyCredentials(); location.replace(hub.href); };
      esriId.checkSignInStatus(sharing).then(() => {
        showApp('');
        afterSignIn(esriRequest, sharing);
        new Portal({ url: CFG.portalUrl, authMode: 'immediate' }).load().then((portal) => {
          showApp((portal.user && (portal.user.fullName || portal.user.username)) || '');
        }).catch(() => {});
      }).catch(() => { location.replace(hub.href); });
    }, () => showGate(t('errLib')));
  }

  return { boot: boot };
})();
