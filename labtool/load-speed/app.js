/* =====================================================================
   Ачааллын хурд шалгагч — V3.6 (Program.cs) логик, бүгд хөтөч дээр.
   Нэвтрэлт: /labtool/ дээр бүртгэлтэй redirect-ийг дахин ашиглана.
   Энэ хуудас өөрөө OAuth эхлүүлэхгүй тул шинэ redirect URI хэрэггүй.
   ===================================================================== */
window.LS = (function () {
  'use strict';

  const CFG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO'
  };

  const readLang = () => { try { return JSON.parse(localStorage.getItem('dr_lang')) === 'en' ? 'en' : 'mn'; } catch (e) { return 'mn'; } };
  const saveLang = (l) => { try { localStorage.setItem('dr_lang', JSON.stringify(l)); } catch (e) { /* хаалттай */ } };
  let LANG = readLang();

  const STR = {
    mn: {
      docTitle: 'Ачааллын хурд шалгагч · RegaPro',
      title: 'Ачааллын хурд шалгагч',
      back: '← Лабын хэрэгслүүд',
      h1: 'Ачааллын хурд шалгагч',
      lead: 'UTS, UCS, TAT ачааллын хурд (±10%) болон UCS-ийн бат бэх, Poisson, хугацааг шалгана. Файл хөтөчнөөс гадагш гарахгүй.',
      tabQ: '1. QA/QC', tabR: '2. Regular Samples', tabU: '3. UCS TAT',
      qFolder: 'Data 1 — хэмжилтийн хавтас', qArea: 'Data 2 — S_AREA Excel',
      drop: 'TXT, CSV, Excel-ээ чирж тавина', pickFolder: 'Хавтас', pickFiles: 'Файлууд',
      ex: 'Эхний хасах хугацаа (s)', auto: 'UTS / UCS / TAT автомат профайл', tol: 'Хүлцэл ±%',
      manual: 'Гараар (профайл унтраалттай)', spd: 'Хурд', dur: 'Хугацаа (s)',
      qHint: 'Хүлцэл зөвхөн хурдад. UTS 0.02 MPa/s · 60–600 s. UCS ба TAT 0.20 MPa/s · 120–900 s. Томьёо: Load Increment × 1000 / S_AREA. Хуучин .xls уншигдахгүй.',
      rRaw: 'Raw Data хавтас', rEntry: 'Data entry (05, 06, 07)',
      rHint: 'AREA-г 05_Tensile, 06_UCS, 07_Triaxial-аас авна. Хурд: ΔLoad × 1000 / AREA / ΔTime. 0 ба сөрөг өсөлт дундажид орно.',
      po: 'PO_RATIO дээд', time: 'TIME_S',
      uHint: 'MAX_STR-ийг LITH-ийн MIN–MAX-тай тулгана. PO_RATIO дэлгэцэнд нэг оронтой, шалгалт бүтэн утгаар.',
      run: 'Шалгах', onlyBad: 'Зөвхөн анхааруулга / алдаа',
      help: 'Заавар',
      hQ: '1. QA/QC', hR: '2. Regular Samples', hU: '3. UCS TAT',
      s1: 'Хэмжилтийн хавтас (TXT, CSV, Excel) болон ID, S_AREA баганатай Excel-ээ сонгоно.',
      s2: 'Эхний 10 секундыг хасна. Автомат профайл асаалттай бол UTS 0.018–0.022, UCS/TAT 0.18–0.22 MPa/s.',
      s3: 'Шалгах дарж, дараа нь CSV эсвэл Excel татна. Эх файл өөрчлөгдөхгүй.',
      s4: 'Raw Data хавтас (Tensile, UCS, Triaxial) болон 05_Tensile.xlsx, 06_UCS.xlsx, 07_Triaxial.xlsx-ээ өгнө.',
      s5: 'AREA, FROM, TO, THK, LITH-г Data entry-ээс SAM_ID-тай тааруулна. Triaxial-ийн A/B/C кодыг файлын нэртэй нийлүүлнэ.',
      s6: '06_UCS.xlsx-ийн MAX_STR-ийг чулуулгийн хязгаартай, PO_RATIO-г 0.5-аас, TIME_S-ийг 120–900 с-тэй тулгана.',
      formula: 'QA/QC: (Load − өмнөх Load) × 1000 / S_AREA. Үр дүнгийн дээд талын унтраалгаар хуучин CSV аргыг (зөвхөн эерэг ΔStress/ΔTime) сольж болно. Regular: (ΔLoad / ΔTime) × 1000 / AREA. Хугацааны цонх хүлцлээр хөдлөхгүй.',
      methodV36: 'V3.6 / README арга (Load Increment × 1000 / S_AREA, бүх алхам)',
      methodCsv: 'Хуучин CSV арга (зөвхөн эерэг ΔStress/ΔTime алхмын дундаж)',
      methodNow: 'Идэвхтэй арга: {0}',
      methodDiff: 'Арга солиход {0} дээжийн дүгнэлт өөрчлөгдөнө',
      methodGroup: 'Ачааллын хурдны арга',
      signout: 'Гарах', files: '{0} файл', none: '—',
      needHub: 'Нэвтрээгүй байна. Лабын хэрэгслүүдийн нүүрээр орно уу.',
      openHub: 'Лабын хэрэгслүүд рүү',
      errLib: 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.',
      busy: 'Шалгаж байна…',
      sum: 'Шалгасан: {0} | OK: {1} | Анхааруулга/алдаа: {2}',
      empty: 'Файл сонгоод Шалгах дарна уу.',
      search: 'Дээж хайх',
      shown: '{0} мөр',
      noRows: 'Энэ шүүлтүүрт мөр алга.'
    },
    en: {
      docTitle: 'Load Speed Checker · RegaPro',
      title: 'Load Speed Checker',
      back: '← Lab tools',
      h1: 'Load Speed Checker',
      lead: 'Checks the UTS, UCS and TAT load rate (±10%), plus UCS strength, Poisson’s ratio and duration. Files never leave this browser.',
      tabQ: '1. QA/QC', tabR: '2. Regular Samples', tabU: '3. UCS TAT',
      qFolder: 'Data 1 — measurement folder', qArea: 'Data 2 — S_AREA Excel',
      drop: 'Drop TXT, CSV or Excel here', pickFolder: 'Folder', pickFiles: 'Files',
      ex: 'Skip the first (s)', auto: 'Automatic UTS / UCS / TAT profile', tol: 'Tolerance ±%',
      manual: 'Manual (when the profile is off)', spd: 'Rate', dur: 'Duration (s)',
      qHint: 'Tolerance applies to the rate only. UTS 0.02 MPa/s · 60–600 s. UCS and TAT 0.20 MPa/s · 120–900 s. Formula: Load Increment × 1000 / S_AREA. Old .xls files are not read.',
      rRaw: 'Raw Data folder', rEntry: 'Data entry (05, 06, 07)',
      rHint: 'AREA comes from 05_Tensile, 06_UCS and 07_Triaxial. Rate: ΔLoad × 1000 / AREA / ΔTime. Zero and negative steps stay in the average.',
      po: 'PO_RATIO max', time: 'TIME_S',
      uHint: 'MAX_STR is checked against the LITH min–max. PO_RATIO is shown to one decimal and checked at full precision.',
      run: 'Check', onlyBad: 'Warnings and errors only',
      help: 'How to',
      hQ: '1. QA/QC', hR: '2. Regular Samples', hU: '3. UCS TAT',
      s1: 'Choose the measurement folder (TXT, CSV, Excel) and the Excel file with ID and S_AREA.',
      s2: 'The first 10 seconds are left out. With the automatic profile, UTS is 0.018–0.022 and UCS/TAT is 0.18–0.22 MPa/s.',
      s3: 'Press Check, then download CSV or Excel. The source files are not changed.',
      s4: 'Give the Raw Data folder (Tensile, UCS, Triaxial) and 05_Tensile.xlsx, 06_UCS.xlsx, 07_Triaxial.xlsx.',
      s5: 'AREA, FROM, TO, THK and LITH are matched to SAM_ID. A triaxial A/B/C code is matched to the file name.',
      s6: 'MAX_STR in 06_UCS.xlsx is checked against the lithology cap, PO_RATIO against 0.5, and TIME_S against 120–900 s.',
      formula: 'QA/QC: (Load − previous Load) × 1000 / S_AREA. The switch above the results selects the older CSV method (positive ΔStress/ΔTime steps only). Regular: (ΔLoad / ΔTime) × 1000 / AREA. The duration window does not move with the tolerance.',
      methodV36: 'V3.6 / README method (Load Increment × 1000 / S_AREA, every step)',
      methodCsv: 'Older CSV method (average of positive ΔStress/ΔTime steps only)',
      methodNow: 'Active method: {0}',
      methodDiff: 'Switching method changes the verdict for {0} samples',
      methodGroup: 'Load-rate method',
      signout: 'Sign out', files: '{0} files', none: '—',
      needHub: 'You are not signed in. Open Lab tools first.',
      openHub: 'Go to Lab tools',
      errLib: 'A required library did not load. Check the connection and reload.',
      busy: 'Checking…',
      sum: 'Checked: {0} | OK: {1} | Warnings/errors: {2}',
      empty: 'Choose files, then press Check.',
      search: 'Find a sample',
      shown: '{0} rows',
      noRows: 'Nothing matches this filter.'
    }
  };

  const SPEED_HEAD = {
    mn: ['Дээж', 'Төрөл', 'Ерөнхий', 'Хурд', 'Хугацаа', 'Дундаж хурд', 'Хязгаар', 'S_AREA', 'Хугацаа (s)', 'Оргил (s)', 'Хассан (s)', 'Интервал', 'Тайлбар'],
    en: ['Sample', 'Type', 'Overall', 'Rate', 'Duration', 'Average rate', 'Limit', 'S_AREA', 'Duration (s)', 'Peak (s)', 'Skipped (s)', 'Intervals', 'Notes']
  };
  const REG_HEAD = {
    mn: ['Дээж', 'Төрөл', 'FROM', 'TO', 'THK', 'LITH', 'Ерөнхий', 'Хурд', 'Хугацаа', 'Дундаж хурд', 'Хязгаар', 'S_AREA', 'Хугацаа (s)', 'Оргил (s)', 'Тайлбар'],
    en: ['Sample', 'Type', 'FROM', 'TO', 'THK', 'LITH', 'Overall', 'Rate', 'Duration', 'Average rate', 'Limit', 'S_AREA', 'Duration (s)', 'Peak (s)', 'Notes']
  };
  const UCS_HEAD = {
    mn: ['Дээж', 'LAB_ID', 'LITH', 'FROM', 'TO', 'MAX_STR', 'Хязгаар', 'Төлөв', 'PO_RATIO', 'Хязгаар', 'Төлөв', 'TIME_S', 'Хязгаар', 'Төлөв', 'Ерөнхий', 'Тайлбар'],
    en: ['Sample', 'LAB_ID', 'LITH', 'FROM', 'TO', 'MAX_STR', 'Limit', 'Status', 'PO_RATIO', 'Limit', 'Status', 'TIME_S', 'Limit', 'Status', 'Overall', 'Notes']
  };

  const t = (k, ...a) => String((STR[LANG] && STR[LANG][k] != null) ? STR[LANG][k] : STR.mn[k]).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (id) => document.getElementById(id);
  const C = () => window.LabCore;
  const S = () => window.LabSpeed;

  const METHOD_KEY = 'lab_speed_method';
  const readMethod = () => { try { return localStorage.getItem(METHOD_KEY) === 'csv' ? 'csv' : 'v36'; } catch (e) { return 'v36'; } };
  const saveMethod = (m) => { try { localStorage.setItem(METHOD_KEY, m); } catch (e) { /* хаалттай */ } };

  const state = {
    user: '', signout: null, mode: 'q', method: readMethod(),
    qFiles: [], qArea: null, rFiles: [], rEntry: [], uFile: null,
    kind: '', rows: [], byMethod: null
  };

  function num(id, fallback) {
    const v = parseFloat($(id).value);
    return Number.isFinite(v) ? v : fallback;
  }

  function speedDisplay(value, testType, compact) {
    if (value === null || value === undefined || Number.isNaN(value)) return '';
    if (!compact) return C().fmt(value, 4, 4);
    return String(testType).toUpperCase() === 'UTS' ? C().fmt(value, 3) : C().fmt(value, 1, 1);
  }

  function poissonDisplay(value) {
    if (value === null || value === undefined || Number.isNaN(value)) return '';
    return C().fmt(value, 1, 1);
  }

  function statusClass(value) {
    if (value === 'OK') return 'ok';
    if (value === 'АНХААРУУЛГА') return 'warn';
    return 'err';
  }

  function applyText() {
    document.documentElement.lang = LANG;
    document.title = t('docTitle');
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
    document.querySelectorAll('[data-t-ph]').forEach((n) => { n.placeholder = t(n.dataset.tPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    const group = $('methodSwitch');
    if (group) group.setAttribute('aria-label', t('methodGroup'));
    paintMethod();
    const ub = $('userBtn');
    if (ub && state.user) ub.textContent = state.user + ' · ' + t('signout');
    paintNames();
    render();
  }

  function paintNames() {
    const q = $('dropQ');
    if (q) q.textContent = state.qFiles.length ? t('files', state.qFiles.length) : t('drop');
    const a = $('nameQArea');
    if (a) a.textContent = state.qArea ? state.qArea.name : t('none');
    const r = $('dropR');
    if (r) r.textContent = state.rFiles.length ? t('files', state.rFiles.length) : t('drop');
    const e = $('nameREntry');
    if (e) e.textContent = state.rEntry.length ? state.rEntry.map((f) => f.name).join(', ') : t('none');
    const u = $('nameU');
    if (u) u.textContent = state.uFile ? state.uFile.name : t('none');
    const manual = $('qManual');
    if (manual) manual.style.opacity = $('qAuto') && $('qAuto').checked ? '0.45' : '1';
  }

  function setTab(mode) {
    state.mode = mode;
    [['q', 'tabQ', 'panelQ'], ['r', 'tabR', 'panelR'], ['u', 'tabU', 'panelU']].forEach(([id, tab, panel]) => {
      $(tab).setAttribute('aria-selected', String(id === mode));
      $(panel).classList.toggle('on', id === mode);
    });
    paintMethod();
    render();
  }

  function methodKeyName() { return state.method === 'csv' ? 'methodCsv' : 'methodV36'; }

  function differCount() {
    const both = state.byMethod;
    if (!both || !both.v36 || !both.csv) return 0;
    const other = new Map(both.csv.map((r) => [r.sampleId + '\n' + r.sourceFile, r.overallStatus]));
    return both.v36.filter((r) => other.get(r.sampleId + '\n' + r.sourceFile) !== r.overallStatus).length;
  }

  function paintMethod() {
    const bar = $('methodBar');
    if (!bar) return;
    bar.hidden = state.mode !== 'q';
    $('methodV36').setAttribute('aria-pressed', String(state.method !== 'csv'));
    $('methodCsv').setAttribute('aria-pressed', String(state.method === 'csv'));
    $('methodLine').textContent = t('methodNow', t(methodKeyName()));
    const note = $('methodDiff');
    const n = differCount();
    note.hidden = !(state.mode === 'q' && state.byMethod && n > 0);
    note.textContent = note.hidden ? '' : t('methodDiff', n);
  }

  function setMethod(method) {
    state.method = method === 'csv' ? 'csv' : 'v36';
    saveMethod(state.method);
    if (state.byMethod && state.kind === 'q') {
      state.rows = state.byMethod[state.method];
      showSummary('sumQ', state.rows);
    }
    paintMethod();
    render();
  }

  function toEntry(file) {
    const rel = file.webkitRelativePath || file.name;
    return {
      relPath: rel,
      name: file.name,
      getBytes: () => file.arrayBuffer().then((buf) => new Uint8Array(buf))
    };
  }

  function takeFiles(list, pred) {
    return Array.from(list || []).filter((f) => !pred || pred(f));
  }

  function bindDrop(id, onFiles) {
    const el = $(id);
    el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('over'); });
    el.addEventListener('dragleave', () => el.classList.remove('over'));
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('over');
      onFiles(e.dataTransfer.files);
    });
  }

  function qOpts() {
    return {
      manualMinSpeed: num('qMinS', 0.01),
      manualMaxSpeed: num('qMaxS', 0.02),
      manualMinDuration: num('qMinD', 120),
      manualMaxDuration: num('qMaxD', 600),
      excludedSeconds: num('qEx', 10),
      useAutomaticProfiles: $('qAuto').checked,
      tolerance: num('qTol', 10)
    };
  }

  function rOpts() {
    return {
      manualMinSpeed: 0.01,
      manualMaxSpeed: 0.02,
      manualMinDuration: 120,
      manualMaxDuration: 900,
      excludedSeconds: num('rEx', 10),
      useAutomaticProfiles: true,
      tolerance: num('rTol', 10),
      useIncrementalRawRate: true
    };
  }

  function setBusy(button, on) {
    button.disabled = on;
    button.dataset.label = button.dataset.label || button.textContent;
    button.textContent = on ? t('busy') : t('run');
  }

  function summarize(rows) {
    const bad = rows.filter((r) => r.overallStatus !== 'OK').length;
    return { n: rows.length, ok: rows.length - bad, bad: bad };
  }

  function showSummary(id, rows, err) {
    const el = $(id);
    if (err) { el.className = 'summary bad'; el.textContent = err; return; }
    const s = summarize(rows);
    el.className = 'summary ' + (s.bad ? 'bad' : 'ok');
    el.textContent = t('sum', s.n, s.ok, s.bad);
  }

  async function bytesOf(file) {
    return new Uint8Array(await file.arrayBuffer());
  }

  async function runQ() {
    const btn = $('runQ');
    setBusy(btn, true);
    try {
      if (!state.qFiles.length || !state.qArea) throw new Error(LANG === 'en' ? 'Choose the measurement folder and the S_AREA file.' : 'Хэмжилтийн хавтас болон S_AREA файлаа сонгоно уу.');
      const samples = await S().readAreaSamples(await bytesOf(state.qArea));
      const entries = S().qaqcFolderFiles(state.qFiles.map(toEntry));
      const base = qOpts();
      const v36 = await S().processFiles(entries, samples, Object.assign({}, base, { useQaqcReferenceRate: true }));
      const csv = await S().processFiles(entries, samples, Object.assign({}, base, { usePositiveStressRate: true }));
      state.kind = 'q';
      state.byMethod = { v36: v36, csv: csv };
      state.rows = state.byMethod[state.method];
      showSummary('sumQ', state.rows);
      paintMethod();
      $('csvQ').disabled = false;
      $('xlsxQ').disabled = false;
      render();
    } catch (e) {
      state.kind = 'q';
      state.rows = [];
      state.byMethod = null;
      showSummary('sumQ', [], (e && e.message) || String(e));
      paintMethod();
      render();
    } finally { setBusy(btn, false); }
  }

  async function runR() {
    const btn = $('runR');
    setBusy(btn, true);
    try {
      const types = [];
      if ($('rUts').checked) types.push('UTS');
      if ($('rUcs').checked) types.push('UCS');
      if ($('rTat').checked) types.push('TAT');
      if (!types.length) throw new Error(LANG === 'en' ? 'Choose at least one of UTS, UCS, TAT.' : 'UTS, UCS, TAT-аас дор хаяж нэгийг сонгоно уу.');
      if (!state.rFiles.length || !state.rEntry.length) throw new Error(LANG === 'en' ? 'Choose the Raw Data folder and the three data-entry files.' : 'Raw Data хавтас болон гурван data entry файлаа сонгоно уу.');
      const books = new Map();
      for (const file of state.rEntry) books.set(file.name.toUpperCase(), await bytesOf(file));
      const samples = await S().readFiveUndesSamples(books);
      const raw = S().findRawFiles(state.rFiles.map(toEntry));
      const meta = S().mapRawFiles(samples, raw);
      const picked = raw.filter((f) => types.indexOf(f.testType) >= 0);
      const rows = await S().processFiles(picked.map((f) => f.entry), meta, rOpts());
      state.kind = 'r';
      state.rows = rows;
      showSummary('sumR', rows);
      $('csvR').disabled = false;
      $('xlsxR').disabled = false;
      render();
    } catch (e) {
      state.kind = 'r';
      state.rows = [];
      showSummary('sumR', [], (e && e.message) || String(e));
      render();
    } finally { setBusy(btn, false); }
  }

  async function runU() {
    const btn = $('runU');
    setBusy(btn, true);
    try {
      if (!state.uFile) throw new Error(LANG === 'en' ? 'Choose 06_UCS.xlsx.' : '06_UCS.xlsx файлаа сонгоно уу.');
      const book = await C().readXlsxAsync(await bytesOf(state.uFile));
      const samples = C().readUcsSamples(C().workbookRows(book));
      const rows = C().checkMaxStr(samples, C().lithLimitsToMap(C().defaultLithLimits()), num('uPo', 0.5), num('uMin', 120), num('uMax', 900));
      state.kind = 'u';
      state.rows = rows;
      showSummary('sumU', rows);
      $('csvU').disabled = false;
      $('xlsxU').disabled = false;
      render();
    } catch (e) {
      state.kind = 'u';
      state.rows = [];
      showSummary('sumU', [], (e && e.message) || String(e));
      render();
    } finally { setBusy(btn, false); }
  }

  function visibleRows() {
    const q = ($('q').value || '').trim().toUpperCase();
    const bad = $('onlyBad').checked;
    return state.rows.filter((r) => {
      if (state.kind !== state.mode) return false;
      if (bad && r.overallStatus === 'OK') return false;
      if (!q) return true;
      return String(r.sampleId || '').toUpperCase().indexOf(q) >= 0 || String(r.lithology || '').toUpperCase().indexOf(q) >= 0;
    });
  }

  function td(text, cls, right) {
    return '<td class="' + (right ? 'r ' : '') + (cls || '') + '">' + esc(text) + '</td>';
  }

  function speedCells(r, compact, withDepth) {
    const depth = withDepth
      ? td(C().fmt(r.fromDepth, 2), '', true) + td(C().fmt(r.toDepth, 2), '', true) + td(C().fmt(r.thickness, 2), '', true) + td(r.lithology || '')
      : '';
    return td(r.sampleId) + td(r.testType) + depth +
      td(r.overallStatus, statusClass(r.overallStatus)) +
      td(r.speedStatus, statusClass(r.speedStatus)) +
      td(r.durationStatus, statusClass(r.durationStatus)) +
      td(speedDisplay(r.averageSpeed, r.testType, compact), '', true) +
      td(r.speedLimitText || '') +
      td(C().fmt(r.area, 2), '', true) +
      td(C().fmt(r.duration, 1, 1), '', true) +
      td(C().fmt(r.peakTime, 1, 1), '', true) +
      (withDepth ? '' : td(C().fmt(r.excludedSeconds, 1, 1), '', true) + td(String(r.includedPoints), '', true)) +
      td(r.notes || '', 'notes');
  }

  function ucsCells(r) {
    return td(r.sampleId) + td(r.labId || '') + td(r.lithology || '') +
      td(C().fmt(r.fromDepth, 2), '', true) + td(C().fmt(r.toDepth, 2), '', true) +
      td(C().fmt(r.maxStrength, 2, 2), '', true) + td(r.lithLimitText || '') + td(r.maxStrengthStatus, statusClass(r.maxStrengthStatus)) +
      td(poissonDisplay(r.poissonRatio), '', true) + td(r.poissonLimitText || '') + td(r.poissonStatus, statusClass(r.poissonStatus)) +
      td(C().fmt(r.timeSeconds, 1, 1), '', true) + td(r.timeLimitText || '') + td(r.timeStatus, statusClass(r.timeStatus)) +
      td(r.overallStatus, statusClass(r.overallStatus)) + td(r.notes || '', 'notes');
  }

  function render() {
    const head = $('grid').querySelector('thead');
    const body = $('grid').querySelector('tbody');
    if (!state.rows.length || state.kind !== state.mode) {
      head.innerHTML = '';
      body.innerHTML = '<tr><td class="notes">' + esc(t('empty')) + '</td></tr>';
      $('count').textContent = '';
      return;
    }
    const headers = state.kind === 'u' ? UCS_HEAD[LANG] : state.kind === 'r' ? REG_HEAD[LANG] : SPEED_HEAD[LANG];
    head.innerHTML = '<tr>' + headers.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr>';
    const rows = visibleRows();
    body.innerHTML = rows.length
      ? rows.map((r) => '<tr>' + (state.kind === 'u' ? ucsCells(r) : speedCells(r, state.kind === 'r', state.kind === 'r')) + '</tr>').join('')
      : '<tr><td class="notes" colspan="' + headers.length + '">' + esc(t('noRows')) + '</td></tr>';
    $('count').textContent = t('shown', rows.length);
  }

  function download(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function stamp() { return C().timestamp(new Date()); }

  function parseCsv(text) {
    const rows = [];
    let row = [], cell = '', q = false;
    const src = text.replace(/^\uFEFF/, '').replace(/\r\n$/, '').replace(/\n$/, '');
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (q) {
        if (ch === '"') {
          if (src[i + 1] === '"') { cell += '"'; i++; }
          else q = false;
        } else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || (ch === '\r' && src[i + 1] === '\n')) {
        if (ch === '\r') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function exportText() {
    if (state.kind === 'u') return C().maxStrCsv(state.rows);
    return S().speedCsv(state.rows, state.kind === 'q' ? t(methodKeyName()) : '');
  }

  function exportCsv() {
    if (!state.rows.length) return;
    const text = exportText();
    const name = state.kind === 'u' ? 'UCS_TAT_check_' : state.kind === 'r' ? 'Tavan_Undes_load_speed_check_' : 'Load_speed_check_' + state.method + '_';
    download(name + stamp() + '.csv', new Blob([text], { type: 'text/csv;charset=utf-8' }));
  }

  async function exportXlsx() {
    if (!state.rows.length || !window.ExcelJS) return;
    const book = new window.ExcelJS.Workbook();
    const sheet = book.addWorksheet(state.kind === 'u' ? 'UCS TAT' : 'Load speed');
    const text = exportText();
    parseCsv(text).forEach((cells, i) => {
      const row = sheet.addRow(cells);
      if (i === 0) row.font = { bold: true };
    });
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    const buf = await book.xlsx.writeBuffer();
    const name = state.kind === 'u' ? 'UCS_TAT_check_' : state.kind === 'r' ? 'Tavan_Undes_load_speed_check_' : 'Load_speed_check_' + state.method + '_';
    download(name + stamp() + '.xlsx', new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  }

  function wire() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => {
      LANG = b.dataset.lang === 'en' ? 'en' : 'mn';
      saveLang(LANG);
      applyText();
    }));
    $('userBtn').addEventListener('click', () => { if (state.signout) state.signout(); });
    $('tabQ').addEventListener('click', () => setTab('q'));
    $('tabR').addEventListener('click', () => setTab('r'));
    $('tabU').addEventListener('click', () => setTab('u'));
    $('filesQ').addEventListener('change', () => { state.qFiles = takeFiles($('filesQ').files); paintNames(); });
    $('filesQFlat').addEventListener('change', () => { state.qFiles = takeFiles($('filesQFlat').files); paintNames(); });
    $('fileQArea').addEventListener('change', () => { state.qArea = $('fileQArea').files[0] || null; paintNames(); });
    $('filesR').addEventListener('change', () => { state.rFiles = takeFiles($('filesR').files); paintNames(); });
    $('filesEntry').addEventListener('change', () => { state.rEntry = takeFiles($('filesEntry').files); paintNames(); });
    $('fileU').addEventListener('change', () => { state.uFile = $('fileU').files[0] || null; paintNames(); });
    bindDrop('dropQ', (files) => { state.qFiles = takeFiles(files); paintNames(); });
    bindDrop('dropR', (files) => { state.rFiles = takeFiles(files); paintNames(); });
    $('qAuto').addEventListener('change', paintNames);
    $('runQ').addEventListener('click', runQ);
    $('runR').addEventListener('click', runR);
    $('runU').addEventListener('click', runU);
    $('csvQ').addEventListener('click', exportCsv);
    $('csvR').addEventListener('click', exportCsv);
    $('csvU').addEventListener('click', exportCsv);
    $('xlsxQ').addEventListener('click', exportXlsx);
    $('xlsxR').addEventListener('click', exportXlsx);
    $('xlsxU').addEventListener('click', exportXlsx);
    $('methodV36').addEventListener('click', () => setMethod('v36'));
    $('methodCsv').addEventListener('click', () => setMethod('csv'));
    $('onlyBad').addEventListener('change', render);
    $('q').addEventListener('input', render);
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
    const g = $('gate');
    g.hidden = false;
    g.innerHTML = esc(message) + ' <a class="back" href="../">' + esc(t('openHub')) + '</a>';
  }

  function hubUrl() {
    return new URL('../', location.href);
  }

  function boot() {
    wire();
    applyText();
    if (window.LAB_PREVIEW) {
      state.signout = () => location.reload();
      showApp(window.LAB_PREVIEW.user || 'Preview');
      return;
    }
    const hub = hubUrl();
    if (typeof window.require !== 'function') { showGate(t('errLib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/portal/Portal'], (OAuthInfo, esriId, Portal) => {
      const sharing = CFG.portalUrl + '/sharing';
      /* Редирект яг бүртгэлтэй https://regapro.com/labtool/ дээр үлдэнэ. */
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
        new Portal({ url: CFG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          showApp((p.user && (p.user.fullName || p.user.username)) || '');
        }).catch(() => {});
      }).catch(() => { location.replace(hub.href); });
    }, () => showGate(t('errLib')));
  }

  return { boot: boot, speedDisplay: speedDisplay, poissonDisplay: poissonDisplay };
})();
