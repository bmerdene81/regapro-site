/* =====================================================================
   Лабын тайлан гаргагч — Six LAB Report Generator V27 (вэб хувилбар).
   Компьютер дээрх програмын Python код (worker.js → Pyodide) яг хэвээрээ
   ажиллана. Энэ файл нь зөвхөн Tk цонхны оронд вэб дэлгэц, хавтас сонголт,
   нэвтрэлт, үр дүнг хадгалахыг хариуцна.
   Нэвтрэлт /labtool/ дээр бүртгэлтэй ArcGIS redirect-ийг дахин ашиглана.
   Лого, MNAS, гарын үсэг репод байхгүй: ETT_lab_report_assets эсвэл
   «Тод логонууд» хавтас → зөвхөн энэ хөтчийн IndexedDB-д.
   ===================================================================== */
window.RP = (function () {
  'use strict';

  const VERSION = '20261218a';
  const CFG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    assetTitle: 'ETT_lab_report_assets'
  };
  const TYPE_ORDER = ['tensile', 'ucs', 'triaxial', 'direct_shear', 'slake', 'moisture_sensitivity'];
  const TABS = {
    standard: {
      intro: '<b>6 төрлийн лабораторийн PDF тайлан.</b> Excel болон зургийн эх файлыг өөрчлөхгүй. Зураг дутуу бол хоосон талбар, анхааруулгатай PDF гарна.',
      scopeTitle: '2. Цооног ба хугацаа', profile: 'standard', out: 'out_standard', outDefault: 'LAB report',
      photoLabel: 'Дээжийн зургууд', outLabel: 'PDF гарах үндсэн хавтас', charts: false
    },
    appendix: {
      intro: '<b>Үндсэн report + хавсралт.</b> Үндсэн report-ийн ижил өгөгдөл, зураг, QC дүрмийг ашиглана. PDF бүрийг дээжийн нэрээр тусад нь гаргаж, UCS, Triaxial, Direct Shear туршилтын 4. Charts хавсралтыг араас нь нэгтгэнэ.',
      scopeTitle: '2. Цооног, хугацаа ба баталгаажуулалт', profile: 'standard', out: 'out_standard', outDefault: 'LAB report',
      photoLabel: 'Дээжийн зургууд', outLabel: 'PDF гарах хавтас', charts: true
    },
    internal: {
      intro: '<b>Дотоод хяналт Report.</b> Сар бүрийн дотоод хяналтын UCS, Triaxial, Tensile өгөгдлийг тусад нь шалгаж, зурагтай нь нэг багц болгон гаргана. Excel болон зурагт бичилт хийхгүй.',
      scopeTitle: '2. Багц ба баталгаажуулалт', profile: 'internal', out: 'out_internal', outDefault: 'Дотоод хяналт report',
      photoLabel: 'Дотоод хяналтын зургууд', outLabel: 'PDF гарах үндсэн хавтас', charts: 'mode'
    },
    other: {
      intro: '<b>Бусад Report.</b> Зөвхөн ETSBH_GTE_26201-001 хэлбэрийн дээжийг Excel-ээс уншиж, Бусад хавтасны зурагтай холбож PDF гаргана.',
      scopeTitle: '2. Цооног, хугацаа ба баталгаажуулалт', profile: 'other', out: 'out_other', outDefault: 'Бусад report',
      photoLabel: 'Бусад дээжийн зургууд', outLabel: 'PDF гарах хавтас', charts: false
    }
  };
  const ROLE_HINT = {
    data: '0. Data entry',
    photos: '2. Sample Photos',
    charts: '4. Charts',
    logos: 'Tailan\\logo (заавал биш)',
    out_standard: '2026 LAB report',
    out_internal: 'Дотоод хяналт report',
    out_other: 'Бусад report'
  };
  const ASSET_TARGETS = {
    'lab-logo.jpg': '/logo/logo 2.jpg',
    'mnas-17025.jpg': '/logo/MNAS 17025.jpg',
    'qc-signature.png': '/app/assets/qc_baljinnyam_signature.png',
    'qa-signature.png': '/app/assets/qa_jamsran_signature.png',
    'qc_baljinnyam_signature.png': '/app/assets/qc_baljinnyam_signature.png',
    'qa_jamsran_signature.png': '/app/assets/qa_jamsran_signature.png'
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fold = (s) => String(s || '').trim().toLocaleUpperCase();
  const canPick = typeof window.showDirectoryPicker === 'function';

  const state = {
    tab: 'standard', info: null, ready: false, busy: false,
    sources: {}, holes: { standard: null, other: null }, batches: [],
    qc: null, qcTab: '', qcKey: '', pending: [], urls: [],
    user: '', signout: null, assetZip: null, assetFiles: {}, assetStatus: null
  };

  /* --- Worker ----------------------------------------------------------- */
  let worker = null;
  let seq = 0;
  const waiting = new Map();

  function startWorker() {
    worker = new Worker('worker.js?v=' + VERSION);
    worker.onmessage = (event) => {
      const msg = event.data || {};
      if (msg.type === 'log') logLine(msg.text);
      else if (msg.type === 'progress') progress(msg.percent, msg.text);
      else if (msg.type === 'result') {
        const job = waiting.get(msg.id);
        if (!job) return;
        waiting.delete(msg.id);
        if (msg.ok) job.resolve(msg.result);
        else { const err = new Error(msg.error); err.detail = msg.detail; job.reject(err); }
      }
    };
    worker.onerror = (event) => { engineText('Програм ачаалахад алдаа гарлаа: ' + (event.message || 'тодорхойгүй'), true); };
  }

  function call(cmd, args) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, cmd, args: args || {} });
    });
  }

  /* --- IndexedDB (хавтас, лого) --------------------------------------- */
  function db() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('lab-report-v27', 1);
      req.onupgradeneeded = () => { req.result.createObjectStore('handles'); req.result.createObjectStore('assets'); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idb(store, mode, fn) {
    const handle = await db();
    try {
      return await new Promise((resolve, reject) => {
        const tx = handle.transaction(store, mode);
        const out = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(out && 'result' in out ? out.result : out);
        tx.onerror = () => reject(tx.error);
      });
    } finally { handle.close(); }
  }
  const idbPut = (store, key, value) => idb(store, 'readwrite', (s) => s.put(value, key)).catch(() => {});
  const idbDel = (store, key) => idb(store, 'readwrite', (s) => s.delete(key)).catch(() => {});
  async function idbAll(store) {
    try {
      const handle = await db();
      const out = {};
      await new Promise((resolve) => {
        const tx = handle.transaction(store, 'readonly');
        const req = tx.objectStore(store).openCursor();
        req.onsuccess = () => { const c = req.result; if (c) { out[c.key] = c.value; c.continue(); } };
        tx.oncomplete = resolve; tx.onerror = resolve;
      });
      handle.close();
      return out;
    } catch (e) { return {}; }
  }

  /* --- Хавтасны эх сурвалж ------------------------------------------- */
  /* handle: File System Access API (Chrome/Edge); list: <input webkitdirectory>. */
  function listSource(files) {
    const root = { dirs: {}, files: {} };
    let rootName = '';
    for (const file of files) {
      const parts = (file.webkitRelativePath || file.name).split('/');
      rootName = rootName || parts[0];
      let node = root;
      for (const seg of parts.slice(1, -1)) node = node.dirs[seg] || (node.dirs[seg] = { dirs: {}, files: {} });
      node.files[parts[parts.length - 1]] = file;
    }
    return { kind: 'list', name: rootName, tree: root };
  }

  async function entries(src, node) {
    /* node: handle (FS API) эсвэл tree (list). Буцаах: {dirs:[[name,node]], files:[[name,getter]]} */
    const out = { dirs: [], files: [] };
    if (src.kind === 'list') {
      for (const [n, d] of Object.entries(node.dirs)) out.dirs.push([n, d]);
      for (const [n, f] of Object.entries(node.files)) out.files.push([n, async () => f]);
      return out;
    }
    for await (const [n, h] of node.entries()) {
      if (h.kind === 'directory') out.dirs.push([n, h]);
      else out.files.push([n, () => h.getFile()]);
    }
    return out;
  }
  const rootNode = (src) => (src.kind === 'list' ? src.tree : src.handle);

  async function childDir(src, node, name) {
    const e = await entries(src, node);
    const hit = e.dirs.find(([n]) => fold(n) === fold(name));
    return hit ? hit : null;
  }

  async function walk(src, node, prefix, out, filter, depth) {
    const e = await entries(src, node);
    for (const [n, get] of e.files) {
      if (filter && !filter(n)) continue;
      out.push({ path: prefix ? prefix + '/' + n : n, get });
    }
    if (depth <= 0) return out;
    for (const [n, d] of e.dirs) await walk(src, d, prefix ? prefix + '/' + n : n, out, filter, depth - 1);
    return out;
  }

  async function materialise(list) {
    const out = [];
    for (const e of list) out.push({ path: e.path, file: await e.get() });
    return out;
  }

  /* Windows хавтасны нэр том/жижиг үсэг ялгахгүй. Хөтөч дотор ялгадаг тул
     програмын хүлээж буй нэр рүү (жишээ нь «01.UCS») тааруулна. */
  function canonFolder(seg) {
    const folders = Object.values((state.info && state.info.photo_folders) || {});
    const hit = folders.find((f) => fold(f) === fold(seg));
    return hit || seg;
  }
  function canonPath(path, depthIndex) {
    const parts = path.split('/');
    if (parts.length > depthIndex + 1) parts[depthIndex] = canonFolder(parts[depthIndex]);
    return parts.join('/');
  }

  const isImage = (n) => /\.(jpe?g|png)$/i.test(n);
  const isPdf = (n) => /\.pdf$/i.test(n);
  const isExcel = (n) => /\.(xlsx|xlsm)$/i.test(n) && !n.startsWith('~$');

  /* Хайх хавтсыг олно: сонгосон хавтас өөрөө эсвэл түүний хүүхэд. */
  async function locate(src, names, nested) {
    for (const name of names) {
      if (fold(src.name) === fold(name)) return { node: rootNode(src), prefix: src.name };
    }
    for (const parent of [null].concat(nested || [])) {
      let base = rootNode(src);
      let prefix = '';
      if (parent) {
        if (fold(src.name) === fold(parent)) { prefix = src.name; } else {
          const hit = await childDir(src, base, parent);
          if (!hit) continue;
          base = hit[1]; prefix = hit[0];
        }
      }
      for (const name of names) {
        const hit = await childDir(src, base, name);
        if (hit) return { node: hit[1], prefix: prefix ? prefix + '/' + hit[0] : hit[0] };
      }
    }
    return null;
  }

  async function collectPhotos(tab, p) {
    const src = state.sources.photos;
    if (!src) return [];
    const out = [];
    if (tab === 'internal') {
      const batch = String(p.batch || '').trim().toUpperCase();
      const found = await locate(src, [batch + ' QC'], ['QC']);
      if (found) {
        const list = await walk(src, found.node, found.prefix, [], isImage, 4);
        const depth = found.prefix.split('/').length;
        for (const e of list) { e.path = canonPath(e.path, depth); out.push(e); }
      }
    } else if (tab === 'other') {
      const found = await locate(src, ['Бусад'], []);
      if (found) {
        const list = await walk(src, found.node, found.prefix, [], isImage, 4);
        const depth = found.prefix.split('/').length;
        for (const e of list) { e.path = canonPath(e.path, depth); out.push(e); }
      }
    } else {
      for (const hole of p.holes) {
        const found = await locate(src, [hole], []);
        if (!found) continue;
        const list = await walk(src, found.node, hole, [], isImage, 4);
        for (const e of list) { e.path = canonPath(e.path, 1); out.push(e); }
      }
    }
    return materialise(out);
  }

  async function collectCharts(tab, p) {
    const src = state.sources.charts;
    if (!src) return [];
    const out = [];
    if (tab === 'internal') {
      const batch = String(p.batch || '').trim().toUpperCase();
      const found = await locate(src, [batch + ' QC', batch], ['QC']);
      if (found) await walk(src, found.node, found.prefix, out, isPdf, 4);
    } else {
      for (const hole of p.holes) {
        const found = await locate(src, [hole], []);
        if (found) await walk(src, found.node, found.prefix, out, isPdf, 4);
      }
    }
    return materialise(out);
  }

  async function collectData() {
    const src = state.sources.data;
    const list = await walk(src, rootNode(src), '', [], isExcel, 0);
    return materialise(list);
  }

  /* --- Зөвшөөрөл ------------------------------------------------------- */
  async function permitted(src, write) {
    if (!src || src.kind !== 'handle') return Boolean(src);
    const opts = { mode: write ? 'readwrite' : 'read' };
    try {
      if ((await src.handle.queryPermission(opts)) === 'granted') return true;
      return (await src.handle.requestPermission(opts)) === 'granted';
    } catch (e) { return false; }
  }

  async function ensureAccess(roles) {
    for (const role of roles) {
      const src = state.sources[role];
      if (!src) continue;
      if (!(await permitted(src, role.startsWith('out_')))) {
        throw new Error('«' + src.name + '» хавтсанд хандах зөвшөөрөл өгөөгүй байна. Дахин дарж «Зөвшөөрөх»-ийг сонгоно уу.');
      }
    }
  }

  /* --- Дэлгэц ---------------------------------------------------------- */
  function logLine(text) {
    const box = $('log');
    const time = new Date().toTimeString().slice(0, 8);
    box.textContent += '[' + time + '] ' + text + '\n';
    box.scrollTop = box.scrollHeight;
  }
  function logLines(lines) { (lines || []).forEach((line) => logLine(line)); }
  function progress(percent, text) {
    if (!state.ready) {
      $('engineBar').style.width = Math.max(0, Math.min(100, percent)) + '%';
      if (text) $('engineText').textContent = text;
      return;
    }
    $('progBar').style.width = Math.max(0, Math.min(100, percent || 0)) + '%';
    if (text) { status(text); logLine(text); }
  }
  function engineText(text, bad) {
    $('engineText').textContent = text;
    $('engine').classList.toggle('bad', Boolean(bad));
  }
  function status(text, kind) {
    const el = $('status');
    el.textContent = text;
    el.className = 'status' + (kind ? ' ' + kind : '');
  }

  function typeLabel(key) {
    const info = state.info && state.info.report_types[key];
    return info ? info.mn + ' (' + info.en + ')' : key;
  }

  function paintTypes() {
    const host = $('types');
    const keys = state.tab === 'internal' ? ((state.info && state.info.internal_types) || ['tensile', 'ucs', 'triaxial']) : TYPE_ORDER;
    const picked = new Set(form().types || keys);
    host.innerHTML = keys.map((key) => '<label><input type="checkbox" data-type="' + key + '"' + (picked.has(key) ? ' checked' : '') + '> ' + esc(typeLabel(key)) + '</label>').join('');
    $('typesTitle').textContent = state.tab === 'internal' ? '1. Дотоод хяналтын тайлан' : '1. Тайлангийн төрөл';
    $('typesHint').hidden = state.tab !== 'internal';
    $('typesHint').textContent = 'Triaxial нь нэг ширхэг B дээж бүрээр тусдаа хуудас гарна.';
  }

  function selectedTypes() {
    return Array.from($('types').querySelectorAll('input[data-type]:checked')).map((n) => n.dataset.type);
  }

  function radio(name) { const n = document.querySelector('input[name=' + name + ']:checked'); return n ? n.value : ''; }
  function setRadio(name, value) { document.querySelectorAll('input[name=' + name + ']').forEach((n) => { n.checked = n.value === value; }); }

  /* Табын маягтын утгыг localStorage-д хадгална. */
  let forms = {};
  try { forms = JSON.parse(localStorage.getItem('lab-report-v27-forms') || '{}') || {}; } catch (e) { forms = {}; }
  function form() { return forms[state.tab] || (forms[state.tab] = {}); }
  function saveForms() { try { localStorage.setItem('lab-report-v27-forms', JSON.stringify(forms)); } catch (e) { /* хаалттай */ } }

  function readForm() {
    const f = form();
    f.types = selectedTypes();
    f.holes = Array.from($('holeList').selectedOptions).map((o) => o.value);
    f.scope = radio('scope');
    f.date = $('date').value;
    f.month = $('month').value;
    f.report_date = $('reportDate').value;
    f.qc = $('qc').value;
    f.qa = $('qa').value;
    f.duplicate_mode = radio('dup');
    f.batch = $('batch').value.trim().toUpperCase();
    f.internal_mode = radio('imode') || 'batch';
    saveForms();
    return f;
  }

  function fillForm() {
    const f = form();
    const d = (state.info && state.info.defaults) || {};
    const today = (state.info && state.info.today) || new Date().toISOString().slice(0, 10);
    const std = state.tab === 'standard' || state.tab === 'appendix';
    setRadio('scope', f.scope || (state.tab === 'other' ? 'drillhole' : 'date'));
    $('date').value = f.date || (std ? d.date : today) || today;
    $('month').value = f.month || (std ? d.month : today.slice(0, 7)) || today.slice(0, 7);
    $('reportDate').value = f.report_date || d.report_date || today;
    $('qc').value = f.qc || d.qc || 'Baljinnyam.G';
    $('qa').value = f.qa || d.qa || 'Jamsran.G';
    setRadio('dup', f.duplicate_mode || 'all');
    $('batch').value = f.batch || (state.info && state.info.internal_batch) || '26_07';
    setRadio('imode', f.internal_mode || 'batch');
    syncBatchMonth();
    paintHoles();
    scopeState();
  }

  function syncBatchMonth() {
    const m = /^(\d{2})_(0[1-9]|1[0-2])$/.exec($('batch').value.trim().toUpperCase());
    $('batchMonth').value = m ? '20' + m[1] + '-' + m[2] : '';
  }

  function scopeState() {
    const s = radio('scope');
    $('date').disabled = s !== 'date';
    $('month').disabled = s !== 'month';
  }

  function holeProfile() { return state.tab === 'other' ? 'other' : 'standard'; }

  function paintHoles() {
    const list = $('holeList');
    const holes = state.holes[holeProfile()];
    const f = form();
    let values = holes ? holes.holes : [];
    let fallback = [];
    if (!holes) {
      fallback = state.tab === 'other'
        ? [state.info && state.info.other_default].filter(Boolean)
        : (state.tab === 'appendix' ? [state.info && state.info.appendix_default] : []).concat((state.info && state.info.defaults && state.info.defaults.drillhole) ? [state.info.defaults.drillhole] : []).filter(Boolean);
      values = Array.from(new Set((f.holes || []).concat(fallback)));
    }
    const picked = new Set((f.holes && f.holes.length ? f.holes : fallback.slice(0, 1)).map(fold));
    list.innerHTML = values.map((h) => {
      const count = holes && holes.counts && holes.counts[h];
      return '<option value="' + esc(h) + '"' + (picked.has(fold(h)) ? ' selected' : '') + '>' + esc(h) + (count ? '   (' + count + ')' : '') + '</option>';
    }).join('');
    if (values.length && !list.selectedOptions.length) list.options[0].selected = true;
    const first = list.selectedOptions[0];
    if (first) list.scrollTop = Math.max(0, first.offsetTop - list.clientHeight / 2);
    $('holeCount').textContent = holes ? 'Илэрсэн: ' + holes.holes.length + ' цооног' : 'Excel өгөгдлийн хавтсаа сонгоод «Цооног тоолох» дарна.';
  }

  function paintFolders() {
    const cfg = TABS[state.tab];
    const rows = [['data', 'Excel өгөгдөл'], ['photos', cfg.photoLabel]];
    if (cfg.charts === true || (cfg.charts === 'mode' && radio('imode') === 'appendix')) rows.push(['charts', 'Хавсралтын PDF (4. Charts)']);
    rows.push(['logos', 'Тод логонууд'], [cfg.out, cfg.outLabel]);
    $('folders').innerHTML = rows.map(([role, label]) => {
      const src = state.sources[role];
      const need = role === 'data' || role === 'charts';
      const cls = src ? 'name ok' : (need ? 'name need' : 'name');
      const text = src ? src.name : (role.startsWith('out_') ? 'Сонгоогүй — PDF .zip-ээр татагдана (жишээ: ' + ROLE_HINT[role] + ')' : 'Сонгоогүй (' + ROLE_HINT[role] + ')');
      return '<span class="lbl">' + esc(label) + '</span><div class="' + cls + '" title="' + esc(text) + '">' + esc(text) + '</div>' +
        '<div class="btns"><button class="btn ghost sm" type="button" data-pick="' + role + '">Сонгох…</button>' +
        (src ? '<button class="btn ghost sm" type="button" data-clear="' + role + '" title="Арилгах">✕</button>' : '') +
        (canPick ? '' : '<input type="file" webkitdirectory multiple hidden data-input="' + role + '">') + '</div>';
    }).join('');
    $('folderHint').textContent = canPick
      ? 'Хавтсыг нэг удаа сонговол хөтөч санана. Дахин нээхэд «Зөвшөөрөх» гэж асууж болно.'
      : 'Энэ хөтөч хавтас санахгүй тул хуудас нээх бүрт дахин сонгоно. PDF .zip-ээр татагдана. Chrome эсвэл Edge-д илүү тохиромжтой.';
  }

  function paintTab() {
    if (!state.info) return;
    const cfg = TABS[state.tab];
    document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === state.tab)));
    $('intro').innerHTML = cfg.intro;
    $('scopeTitle').textContent = cfg.scopeTitle;
    const internal = state.tab === 'internal';
    $('holeBlock').hidden = internal;
    $('batchBlock').hidden = !internal;
    $('internalMode').hidden = !internal;
    $('internalModeHint').hidden = !internal;
    $('dupRow').hidden = internal;
    paintTypes();
    fillForm();
    paintFolders();
    refreshButtons();
  }

  function paintAssets() {
    const note = $('assetNotice');
    const s = state.assetStatus;
    if (!s) { note.hidden = true; return; }
    const missing = [];
    if (!s.mnas) missing.push('MNAS 17025 тэмдэг');
    if (!s.logo) missing.push('Таван Үндэс лого');
    if (!s.qc_signature || !s.qa_signature) missing.push('гарын үсэг');
    note.hidden = false;
    if (!missing.length) {
      note.className = 'notice ok';
      note.innerHTML = '<strong>Лого, MNAS тэмдэг, гарын үсэг бэлэн.</strong> (' + esc(state.assetSource || 'хөтөч') + ')';
    } else {
      note.className = 'notice';
      note.innerHTML = '<strong>Дутуу: ' + esc(missing.join(', ')) + '.</strong> Байгууллагын ' + esc(CFG.assetTitle) +
        ' багц олдсонгүй эсвэл дутуу байна. «3. Эх үүсвэр» хэсгийн «Тод логонууд» мөрөөр лого, гарын үсгийн хавтсаа сонгоно уу (жишээ: програмын <i>assets</i> хавтас). Сонгоогүй ч PDF гарна, тухайн газар хоосон үлдэнэ.';
    }
  }

  /* --- QC хүчинтэй эсэх -------------------------------------------- */
  function params() {
    const f = readForm();
    const cfg = TABS[state.tab];
    const out = state.sources[cfg.out];
    const outName = out ? out.name : cfg.outDefault;
    return {
      types: f.types,
      holes: f.holes,
      scope: f.scope,
      date: f.date,
      month: f.month,
      report_date: f.report_date,
      qc: f.qc,
      qa: f.qa,
      duplicate_mode: f.duplicate_mode,
      batch: f.batch,
      internal_mode: f.internal_mode,
      allow_partial: $('allowPartial').checked,
      include_incomplete: $('includeIncomplete').checked,
      with_signatures: radio('sign') === 'signed',
      output_root: '/out/' + outName,
      output_label: outName
    };
  }
  function qcKey(p) {
    const copy = Object.assign({}, p, { allow_partial: false, include_incomplete: false, with_signatures: false });
    const roles = ['data', 'photos', 'charts', 'logos', TABS[state.tab].out].map((r) => (state.sources[r] ? state.sources[r].name + '#' + (state.sources[r].stamp || '') : '-'));
    return state.tab + '|' + JSON.stringify(copy) + '|' + roles.join('|');
  }

  function invalidate() {
    if (state.qc) {
      state.qc = null;
      status('Сонголт өөрчлөгдлөө. Эхлээд QC-г дахин ажиллуулна уу.');
    }
    refreshButtons();
  }

  function refreshButtons() {
    const busy = state.busy || !state.ready;
    $('runQc').disabled = busy;
    $('countHoles').disabled = busy;
    const valid = Boolean(state.ready && state.qc && state.qcTab === state.tab && state.qcKey === qcKey(params()));
    const allowed = valid && (!state.qc.blockers || $('allowPartial').checked || $('includeIncomplete').checked);
    $('runPdf').disabled = busy || !allowed;
    $('runExcel').disabled = busy || !valid;
  }

  function setBusy(on) {
    state.busy = on;
    refreshButtons();
  }

  /* --- QC хүснэгт ------------------------------------------------------- */
  function statusClass(value) {
    if (value === 'PASS') return 'ok';
    if (value === 'PASS_WITH_WARNING' || value === 'NO_RESULT') return 'warn';
    return 'err';
  }
  function paintGrid(rows) {
    $('qcCard').hidden = !rows.length;
    $('qcRows').textContent = rows.length;
    const multi = new Set(rows.map((r) => r.hole)).size > 1;
    const cols = (multi ? ['Цооног'] : []).concat(['Төрөл', 'Огноо', 'Дээж', 'Lab ID', 'Төлөв', 'Зураг', 'Тайлбар']);
    $('grid').querySelector('thead').innerHTML = '<tr>' + cols.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr>';
    $('grid').querySelector('tbody').innerHTML = rows.map((r) => {
      const label = state.info && state.info.report_types[r.type] ? state.info.report_types[r.type].en : r.type;
      return '<tr>' + (multi ? '<td>' + esc(r.hole) + '</td>' : '') + '<td>' + esc(label) + '</td><td>' + esc(r.date) + '</td><td>' + esc(r.sample) +
        '</td><td>' + esc(r.lab) + '</td><td class="' + statusClass(r.status) + '">' + esc(r.status) + '</td><td>' + esc(r.photo) +
        '</td><td class="notes">' + esc(r.notes) + '</td></tr>';
    }).join('');
  }

  /* --- Гаралт: хавтас руу бичих эсвэл татах ---------------------------- */
  async function listExisting(src) {
    const list = await walk(src, src.handle || src.tree, src.name, [], null, 6);
    return list.map((e) => e.path);
  }

  async function writeOut(src, rel, bytes) {
    const parts = rel.split('/');
    let dir = src.handle;
    for (const seg of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(seg, { create: true });
    const fileHandle = await dir.getFileHandle(parts[parts.length - 1], { create: true });
    const stream = await fileHandle.createWritable();
    await stream.write(bytes);
    await stream.close();
  }

  function download(name, bytes, type) {
    const url = URL.createObjectURL(new Blob([bytes], { type: type || 'application/octet-stream' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  /* Шинэ файлуудыг (PDF, QC JSON/Excel) хүргэнэ.
     Хавтас сонгосон бол шууд бичнэ; эс бөгөөс дараагийн .zip-д хүлээлгэнэ. */
  async function deliver(paths, p) {
    const out = state.sources[TABS[state.tab].out];
    const root = p.output_root + '/';
    const written = [];
    const left = [];
    if (out && out.kind === 'handle') {
      const files = paths.length ? await call('read', { paths }) : [];
      for (const f of files) {
        if (f.path.startsWith(root)) {
          await writeOut(out, f.path.slice(root.length), f.bytes);
          written.push({ path: f.path, rel: f.path.slice(root.length), bytes: f.bytes });
        } else left.push(f.path);
      }
      if (written.length) await call('release', { paths: written.map((w) => w.path), keepMarker: true });
    } else left.push(...paths);
    state.pending.push(...left);
    return written;
  }

  function showOutputs(written, outName) {
    state.urls.forEach((u) => URL.revokeObjectURL(u));
    state.urls = [];
    const pdfs = written.filter((w) => /\.pdf$/i.test(w.path));
    const html = [];
    if (pdfs.length) {
      html.push('<p>' + pdfs.length + ' PDF «' + esc(outName) + '» хавтсанд бичигдлээ:</p><div class="outlist">');
      for (const w of pdfs) {
        const url = URL.createObjectURL(new Blob([w.bytes], { type: 'application/pdf' }));
        state.urls.push(url);
        html.push('<a href="' + url + '" target="_blank" rel="noopener" data-preview="' + url + '">' + esc(outName + '\\' + w.rel.replace(/\//g, '\\')) + '</a>');
      }
      html.push('</div>');
    }
    $('outputs').innerHTML = html.join('');
    $('resultCard').hidden = !html.length;
    if (state.urls.length) { $('pdfBox').hidden = false; $('pdfFrame').src = state.urls[0]; }
  }

  async function deliverZip(p, label) {
    const paths = state.pending.slice();
    if (!paths.length) return;
    const pdfPaths = paths.filter((x) => /\.pdf$/i.test(x));
    const previews = pdfPaths.length ? await call('read', { paths: pdfPaths }) : [];
    const zip = await call('zip', { paths, root: p.output_root });
    await call('release', { paths, keepMarker: false });
    state.pending = [];
    const name = label.replace(/[^A-Za-z0-9_.\-]+/g, '_') + '.zip';
    download(name, zip, 'application/zip');
    state.urls.forEach((u) => URL.revokeObjectURL(u));
    state.urls = [];
    const root = p.output_root + '/';
    const html = ['<p>' + pdfPaths.length + ' PDF бүхий <b>' + esc(name) + '</b> татагдлаа. Задлаад «' + esc(ROLE_HINT[TABS[state.tab].out]) + '» хавтсандаа хуулна. Хавтас нь компьютер дээрх програмтай ижил бүтэцтэй.</p><div class="outlist">'];
    for (const f of previews) {
      const url = URL.createObjectURL(new Blob([f.bytes], { type: 'application/pdf' }));
      state.urls.push(url);
      const rel = f.path.startsWith(root) ? f.path.slice(root.length) : f.path.replace(/^\/out\//, '');
      html.push('<a href="' + url + '" target="_blank" rel="noopener">' + esc(rel.replace(/\//g, '\\')) + '</a>');
    }
    html.push('</div><p><button class="btn ghost sm" type="button" id="againZip">.zip-ийг дахин татах</button></p>');
    $('outputs').innerHTML = html.join('');
    $('resultCard').hidden = false;
    $('againZip').addEventListener('click', () => download(name, zip, 'application/zip'));
    if (state.urls.length) { $('pdfBox').hidden = false; $('pdfFrame').src = state.urls[0]; }
  }

  /* --- Үйлдлүүд --------------------------------------------------------- */
  async function mountFor(p, withPhotos) {
    if (!state.sources.data) throw new Error('Excel өгөгдлийн хавтсаа (0. Data entry) сонгоно уу.');
    const tab = state.tab;
    const needCharts = tab === 'appendix' || (tab === 'internal' && p.internal_mode === 'appendix');
    if (needCharts && !state.sources.charts) throw new Error('Хавсралтын chart PDF хавтсаа (4. Charts) сонгоно уу.');
    const roles = ['data'].concat(withPhotos ? ['photos'] : []).concat(needCharts ? ['charts'] : []);
    await ensureAccess(roles);
    logLine('Хавтсуудыг уншиж байна…');
    const data = await collectData();
    if (!data.length) throw new Error('«' + state.sources.data.name + '» хавтсанд Excel файл алга.');
    const photos = withPhotos ? await collectPhotos(tab, p) : [];
    const charts = needCharts ? await collectCharts(tab, p) : [];
    const r = await call('mount', { data, photos, charts });
    logLine('Excel ' + r.data + ' файл' + (withPhotos ? ', зураг ' + r.photos + ' файл' : '') + (needCharts ? ', chart PDF ' + r.charts + ' файл' : '') + ' холбогдлоо (зөвхөн уншина).');
  }

  async function countHoles() {
    if (state.busy) return;
    setBusy(true);
    try {
      const p = params();
      await mountFor(p, false);
      status('Excel-ээс цооногуудыг тоолж байна…');
      logLine('Цооног тоолол эхэллээ. Эх Excel файлууд зөвхөн уншигдана.');
      const profile = holeProfile();
      const inv = await call('discover', { profile });
      state.holes[profile] = inv;
      (inv.warnings || []).forEach((w) => logLine('[АНХААРУУЛГА] ' + w));
      paintHoles();
      if (inv.holes.length) {
        logLine('Илэрсэн цооногууд: ' + inv.holes.join(', '));
        status('Excel-ээс ' + inv.holes.length + ' цооног илрүүллээ. Нэг эсвэл хэд хэдийг сонгоно уу.');
      } else status('Цооногийн ID олдсонгүй. Excel өгөгдлийн хавтсыг шалгана уу.', 'bad');
      readForm();
      invalidate();
    } catch (err) {
      logLine('АЛДАА: ' + err.message);
      status(err.message, 'bad');
    } finally { setBusy(false); }
  }

  /* Хавтсанд зөвшөөрөл байгаа бол цооногийг автоматаар тоолно. */
  async function autoCount() {
    if (!state.ready || state.busy || state.tab === 'internal' || state.holes[holeProfile()]) return;
    const data = state.sources.data;
    if (!data) return;
    if (data.kind === 'handle') {
      try { if ((await data.handle.queryPermission({ mode: 'read' })) !== 'granted') return; } catch (e) { return; }
    }
    countHoles();
  }

  async function refreshBatches() {
    const src = state.sources.photos;
    const found = new Set();
    if (state.info && state.info.internal_batch) found.add(state.info.internal_batch);
    if (src) {
      try {
        if (!(src.kind === 'handle' && (await src.handle.queryPermission({ mode: 'read' })) !== 'granted')) {
          const scan = async (node) => {
            const e = await entries(src, node);
            for (const [n] of e.dirs) { const m = /^(\d{2}_(?:0[1-9]|1[0-2]))\s+QC$/i.exec(n); if (m) found.add(m[1].toUpperCase()); }
            return e;
          };
          const top = await scan(rootNode(src));
          const qc = top.dirs.find(([n]) => fold(n) === 'QC');
          if (qc) await scan(qc[1]);
        }
      } catch (e) { /* зөвшөөрөлгүй */ }
    }
    state.batches = Array.from(found).sort().reverse();
    $('batchList').innerHTML = state.batches.map((b) => '<option value="' + esc(b) + '">').join('');
  }

  async function runQc() {
    if (state.busy) return;
    setBusy(true);
    $('progBar').style.width = '0%';
    try {
      const p = params();
      const cfg = TABS[state.tab];
      if (state.tab !== 'internal' && !p.holes.length) throw new Error('Дор хаяж нэг цооног сонгоно уу.');
      const out = state.sources[cfg.out];
      const needCharts = state.tab === 'appendix' || (state.tab === 'internal' && p.internal_mode === 'appendix');
      /* Бүх зөвшөөрлийг товч дарсны дараа шууд асууна. */
      await ensureAccess(['data', 'photos'].concat(needCharts ? ['charts'] : []).concat(out ? [cfg.out] : []));
      await mountFor(p, true);
      if (out && out.kind === 'handle') {
        logLine('«' + out.name + '» хавтсанд байгаа файлуудыг шалгаж байна (дарж бичихгүйн тулд)…');
        await call('prepareOutput', { existing: await listExisting(out) });
      }
      const label = state.tab === 'internal' ? p.batch : p.holes.join(', ');
      status(label + ': Excel, зураг, QC болон температурыг шалгаж байна…');
      logLine('Урьдчилсан QC шалгалт эхэллээ: ' + label + '. Эх файлууд зөвхөн уншигдана.');
      $('progBar').style.width = '30%';
      const res = await call('preflight', { tab: state.tab, params: p });
      logLines(res.lines);
      paintGrid(res.rows || []);
      state.qc = res;
      state.qcTab = state.tab;
      state.qcKey = qcKey(p);
      const written = await deliver(res.new_files || [], p);
      if (written.length) logLine('QC log «' + out.name + '» хавтсанд хадгалагдлаа.');
      $('progBar').style.width = '100%';
      status(res.status, res.blockers ? 'bad' : 'ok');
    } catch (err) {
      state.qc = null;
      logLine('АЛДАА: ' + err.message);
      status(err.message, 'bad');
    } finally { setBusy(false); }
  }

  async function runExcel() {
    if (state.busy || !state.qc) return;
    setBusy(true);
    try {
      const p = params();
      const out = state.sources[TABS[state.tab].out];
      if (out) await ensureAccess([TABS[state.tab].out]);
      const res = await call('exportQc');
      const files = res.new_files || [];
      if (out && out.kind === 'handle') {
        const written = await deliver(files, p);
        const x = written.find((w) => /\.xlsx$/i.test(w.path));
        logLine('QC Excel export: ' + out.name + '\\' + (x ? x.rel.replace(/\//g, '\\') : ''));
      } else {
        const xl = files.filter((f) => /\.xlsx$/i.test(f));
        const read = await call('read', { paths: xl });
        for (const f of read) download(f.path.split('/').pop(), f.bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        await call('release', { paths: xl, keepMarker: false });
        state.pending.push(...files.filter((f) => !/\.xlsx$/i.test(f)));
        logLine('QC Excel export: татагдлаа (' + xl.map((f) => f.split('/').pop()).join(', ') + ').');
      }
      status('QC-ийн Excel мэдээлэл амжилттай гарлаа.', 'ok');
    } catch (err) {
      logLine('АЛДАА: ' + err.message);
      status(err.message, 'bad');
    } finally { setBusy(false); }
  }

  async function runPdf() {
    if (state.busy || !state.qc) return;
    setBusy(true);
    $('progBar').style.width = '0%';
    try {
      const p = params();
      const cfg = TABS[state.tab];
      const out = state.sources[cfg.out];
      if (out) await ensureAccess([cfg.out]);
      if (p.with_signatures && !(state.assetStatus && state.assetStatus.qc_signature && state.assetStatus.qa_signature)) {
        throw new Error('Гарын үсгийн зураг алга. «Тод логонууд» хавтсаар qc_baljinnyam_signature.png, qa_jamsran_signature.png-г оруулна уу, эсвэл «Гарын үсэггүй»-г сонгоно уу.');
      }
      const count = state.tab === 'internal' ? 1 : p.holes.length;
      status(count + ' цооногийн PDF файлуудыг үүсгэж байна…');
      logLine('PDF үүсгэлт эхэллээ. Одоо байгаа PDF дээр дарж хадгалахгүй.');
      const res = await call('generate', { tab: state.tab, params: p });
      logLines(res.lines);
      $('progBar').style.width = '100%';
      if (out && out.kind === 'handle') {
        const written = await deliver(res.new_files || [], p);
        written.filter((w) => /\.pdf$/i.test(w.path)).forEach((w) => logLine('PDF: ' + out.name + '\\' + w.rel.replace(/\//g, '\\')));
        showOutputs(written, out.name);
        if (state.pending.length) await deliverZip(p, 'nemelt_' + (state.tab === 'internal' ? p.batch : p.holes.join('_')));
      } else {
        state.pending.push(...(res.new_files || []));
        (res.outputs || []).forEach((o) => logLine('PDF: ' + o.replace(p.output_root + '/', '').replace(/\//g, '\\')));
        const scope = p.scope === 'date' ? p.date : p.scope === 'month' ? p.month : 'all_dates';
        await deliverZip(p, state.tab === 'internal'
          ? 'Dotood_hyanalt_' + p.batch
          : (state.tab === 'other' ? 'Busad_' : 'LAB_report_') + (p.holes.length > 1 ? p.holes.length + '_holes' : p.holes[0]) + '_' + scope);
      }
      status('Дууслаа: ' + res.pdf_count + ' PDF үүссэн.', 'ok');
    } catch (err) {
      logLine('АЛДАА: ' + err.message);
      status(err.message, 'bad');
      await salvage();
    } finally { setBusy(false); }
  }

  /* Алдаа гарахаас өмнө үүссэн PDF-үүдийг (компьютер дээрх програм шиг) хадгална. */
  async function salvage() {
    try {
      const p = params();
      const files = await call('collect');
      const out = state.sources[TABS[state.tab].out];
      if (out && out.kind === 'handle') {
        const written = await deliver(files, p);
        const pdfs = written.filter((w) => /\.pdf$/i.test(w.path));
        if (pdfs.length) { logLine('Алдаанаас өмнө үүссэн ' + pdfs.length + ' PDF «' + out.name + '» хавтсанд хадгалагдлаа.'); showOutputs(written, out.name); }
      } else {
        state.pending.push(...files);
        if (state.pending.some((f) => /\.pdf$/i.test(f))) {
          logLine('Алдаанаас өмнө үүссэн PDF-үүдийг .zip-ээр татлаа.');
          await deliverZip(p, 'dutuu_' + (state.tab === 'internal' ? p.batch : p.holes.join('_')));
        }
      }
    } catch (e) { /* алгасна */ }
  }

  /* --- Хавтас сонгох ----------------------------------------------------- */
  async function pick(role) {
    try {
      if (!canPick) {
        const input = document.querySelector('input[data-input="' + role + '"]');
        if (input) input.click();
        return;
      }
      const write = role.startsWith('out_');
      const handle = await window.showDirectoryPicker({ id: 'lab-' + role.replace('_', '-'), mode: write ? 'readwrite' : 'read' });
      await setSource(role, { kind: 'handle', handle, name: handle.name, stamp: Date.now() });
      await idbPut('handles', role, handle);
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      status('Хавтас сонгож чадсангүй: ' + err.message, 'bad');
    }
  }

  async function setSource(role, src) {
    state.sources[role] = src;
    if (role === 'data') { state.holes = { standard: null, other: null }; }
    if (role === 'logos') await loadLogoFolder();
    if (role === 'photos') refreshBatches();
    paintFolders();
    paintHoles();
    invalidate();
    if (role === 'data' && state.ready && !state.busy) countHoles();
  }

  async function clearSource(role) {
    delete state.sources[role];
    await idbDel('handles', role);
    if (role === 'logos') {
      state.assetFiles = {};
      await idbDel('assets', 'logo-files');
    }
    paintFolders();
    invalidate();
  }

  async function loadLogoFolder() {
    const src = state.sources.logos;
    if (!src) return;
    if (src.kind === 'handle' && !(await permitted(src, false))) return;
    const list = await walk(src, rootNode(src), '', [], isImage, 1);
    const files = {};
    for (const e of list) {
      const name = e.path.split('/').pop();
      const file = await e.get();
      files[name] = new Uint8Array(await file.arrayBuffer());
    }
    state.assetFiles = files;
    await idbPut('assets', 'logo-files', files);
    await pushAssets();
  }

  async function pushAssets() {
    if (!state.ready) return;
    const files = [];
    for (const [name, bytes] of Object.entries(state.assetFiles || {})) {
      const lower = name.toLowerCase();
      const target = ASSET_TARGETS[lower] || ('/logo/' + name);
      files.push({ target, bytes });
    }
    state.assetStatus = await call('assets', { zip: state.assetZip, files });
    if (Object.keys(state.assetFiles || {}).length) state.assetSource = (state.assetZip ? CFG.assetTitle + ' + ' : '') + 'Тод логонууд хавтас';
    else if (state.assetZip) state.assetSource = CFG.assetTitle;
    paintAssets();
  }

  /* --- Холбох --------------------------------------------------------- */
  function wire() {
    document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => {
      readForm();
      state.tab = b.dataset.tab;
      paintTab();
      if (state.tab === 'internal') refreshBatches();
      else autoCount();
    }));
    $('allTypes').addEventListener('click', () => { $('types').querySelectorAll('input').forEach((n) => { n.checked = true; }); readForm(); invalidate(); });
    $('noTypes').addEventListener('click', () => { $('types').querySelectorAll('input').forEach((n) => { n.checked = false; }); readForm(); invalidate(); });
    const onChange = () => { readForm(); scopeState(); invalidate(); };
    ['types', 'holeList', 'date', 'month', 'reportDate', 'qc', 'qa', 'batch'].forEach((id) => {
      $(id).addEventListener('change', onChange);
      $(id).addEventListener('input', onChange);
    });
    $('batch').addEventListener('input', syncBatchMonth);
    document.querySelectorAll('input[name=scope], input[name=dup]').forEach((n) => n.addEventListener('change', onChange));
    document.querySelectorAll('input[name=imode]').forEach((n) => n.addEventListener('change', () => { onChange(); paintFolders(); }));
    $('allowPartial').addEventListener('change', () => { if ($('allowPartial').checked) $('includeIncomplete').checked = false; refreshButtons(); });
    $('includeIncomplete').addEventListener('change', () => { if ($('includeIncomplete').checked) $('allowPartial').checked = false; refreshButtons(); });
    document.querySelectorAll('input[name=sign]').forEach((n) => n.addEventListener('change', refreshButtons));
    $('countHoles').addEventListener('click', countHoles);
    $('runQc').addEventListener('click', runQc);
    $('runPdf').addEventListener('click', runPdf);
    $('runExcel').addEventListener('click', runExcel);
    $('folders').addEventListener('click', (event) => {
      const t = event.target.closest('button');
      if (!t) return;
      if (t.dataset.pick) pick(t.dataset.pick);
      if (t.dataset.clear) clearSource(t.dataset.clear);
    });
    $('folders').addEventListener('change', (event) => {
      const input = event.target;
      if (!input.dataset || !input.dataset.input) return;
      const files = Array.from(input.files || []);
      if (files.length) setSource(input.dataset.input, Object.assign(listSource(files), { stamp: Date.now() }));
    });
    $('userBtn').addEventListener('click', () => { if (state.signout) state.signout(); });
  }

  async function restore() {
    if (!canPick) return;
    const handles = await idbAll('handles');
    for (const [role, handle] of Object.entries(handles)) {
      if (handle && handle.kind === 'directory') state.sources[role] = { kind: 'handle', handle, name: handle.name, stamp: 'saved' };
    }
    const assets = await idbAll('assets');
    if (assets['logo-files']) state.assetFiles = assets['logo-files'];
    if (assets['org-pack']) state.assetZip = assets['org-pack'];
  }

  async function startEngine() {
    startWorker();
    try {
      const info = await call('init', { base: new URL('./', location.href).href, version: VERSION, indexURL: window.LAB_PYODIDE_URL || '' });
      state.info = info;
      state.ready = true;
      $('ver').textContent = info.app_version;
      $('engine').classList.add('done');
      paintTab();
      await pushAssets();
      status('Програм бэлэн. Хавтсуудаа шалгаад «Цооног тоолох» эсвэл «1. Эхлээд QC шалгах» дарна уу.');
      logLine('Six LAB Report Generator ' + info.app_version + ' хөтөч дотор ачаалагдлаа.');
      if (state.tab === 'internal') refreshBatches();
      else autoCount();
    } catch (err) {
      engineText('Програм ачаалж чадсангүй: ' + err.message + '. Интернэт холболтоо шалгаад хуудсаа дахин ачаална уу.', true);
    }
  }

  /* --- Нэвтрэлт -------------------------------------------------------- */
  function showApp(user) {
    state.user = user || '';
    $('app').hidden = false;
    $('gate').hidden = true;
    const ub = $('userBtn');
    ub.hidden = !state.user;
    ub.textContent = (state.user ? state.user + ' · ' : '') + 'Гарах';
  }

  function showGate(message) {
    $('app').hidden = true;
    const gate = $('gate');
    gate.hidden = false;
    gate.innerHTML = esc(message) + ' <a class="back" href="../">Лабын хэрэгслүүд рүү</a>';
  }

  async function loadOrgAssets(esriRequest, sharing) {
    try {
      const data = (await esriRequest(sharing + '/rest/search', {
        query: { f: 'json', q: 'title:"' + CFG.assetTitle + '"', num: 20, sortField: 'modified', sortOrder: 'desc' },
        responseType: 'json'
      })).data;
      const item = (data.results || []).find((row) => String(row.title || '').replace(/\.zip$/i, '').toLowerCase() === CFG.assetTitle.toLowerCase());
      if (!item) return;
      const bytes = new Uint8Array((await esriRequest(sharing + '/rest/content/items/' + item.id + '/data', { responseType: 'array-buffer' })).data);
      state.assetZip = bytes;
      await idbPut('assets', 'org-pack', bytes);
      await pushAssets();
    } catch (e) { /* багц байхгүй: «Тод логонууд»-оор нөхнө */ }
  }

  let started = false;
  async function afterSignIn(esriRequest, sharing) {
    if (started) return;
    started = true;
    await restore();
    paintTab();
    startEngine();
    if (esriRequest) loadOrgAssets(esriRequest, sharing);
  }

  function boot() {
    wire();
    paintTab();
    if (window.LAB_PREVIEW) {
      state.signout = () => location.reload();
      showApp(window.LAB_PREVIEW.user || 'Preview');
      afterSignIn(null, '');
      return;
    }
    const hub = new URL('../', location.href);
    if (typeof window.require !== 'function') { showGate('Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.'); return; }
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
    }, () => showGate('Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.'));
  }

  return { boot: boot, _state: state, _setSource: setSource };
})();
