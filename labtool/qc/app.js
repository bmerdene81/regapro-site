/* =====================================================================
   TY Data QC Checker — regapro.com/labtool/qc
   Компьютер дээрх QC Checker-ийн (tyqc) Python код worker.js → Pyodide-оор
   хөтөч дотор ажиллана. Дэлгэц нь програмын өөрийн веб хуудас (ui.html),
   түүний /api/* дуудлагыг энд хүлээн авч worker руу дамжуулна.
   Нэвтрэлт /labtool/ дээр бүртгэлтэй ArcGIS redirect-ийг дахин ашиглана.
   ===================================================================== */
window.QC = (function () {
  'use strict';

  const VERSION = '20261218a';
  const CFG = { portalUrl: 'https://indi2435f4406830.maps.arcgis.com', appId: 'nZpUBgxKIR0dSIDO' };
  /* config.json-ийн хавтасны нэрс (програмынхтай ижил) */
  const DIRS = { entry: '0. Data entry', photos: '2. Sample Photos', raw: '3. Raw Data', charts: '4. Charts',
    errors: '5. Lab Error Records', out: '6. QC Checker/output' };
  const ERROR_LIST = 'LAB error list.xlsx';

  const $ = (id) => document.getElementById(id);
  const fold = (s) => String(s || '').trim().toLocaleLowerCase();
  const canPick = typeof window.showDirectoryPicker === 'function';

  const S = { ready: false, busy: false, log: [], root: null, result: false, last: {}, user: '', signout: null };

  /* --- Worker ----------------------------------------------------------- */
  let worker = null;
  let seq = 0;
  const waiting = new Map();
  function startWorker() {
    worker = new Worker('worker.js?v=' + VERSION);
    worker.onmessage = (e) => {
      const m = e.data || {};
      if (m.type === 'boot') { $('pbarIn').style.width = m.percent + '%'; msg(m.text); }
      else if (m.type === 'log') addLog(m.text);
      else if (m.type === 'result') {
        const job = waiting.get(m.id);
        if (!job) return;
        waiting.delete(m.id);
        if (m.ok) job.resolve(m.result); else job.reject(new Error(m.error));
      }
    };
    worker.onerror = (e) => msg('Програм ачаалахад алдаа гарлаа: ' + (e.message || ''), true);
  }
  function call(cmd, args) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, cmd, args: args || {} });
    });
  }

  function msg(text, bad) { const el = $('msg'); el.textContent = text; el.className = 'msg' + (bad ? ' bad' : ''); }
  function addLog(text) { S.log.push(String(text)); S.log.splice(0, Math.max(0, S.log.length - 40)); msg(text); }

  /* --- IndexedDB -------------------------------------------------------- */
  function db() {
    return new Promise((resolve, reject) => {
      const r = indexedDB.open('ty-qc-checker', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }
  async function kvGet(key) {
    try {
      const d = await db();
      const v = await new Promise((res) => { const q = d.transaction('kv').objectStore('kv').get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); });
      d.close();
      return v;
    } catch (e) { return undefined; }
  }
  async function kvSet(key, value) {
    try {
      const d = await db();
      await new Promise((res) => { const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put(value, key); tx.oncomplete = res; tx.onerror = res; });
      d.close();
    } catch (e) { /* хадгалж чадсангүй */ }
  }

  /* --- Хавтас ----------------------------------------------------------- */
  async function child(dir, name, kind) {
    for await (const [n, h] of dir.entries()) {
      if (h.kind === (kind || 'directory') && fold(n) === fold(name)) return [n, h];
    }
    return null;
  }
  async function resolvePath(rel, kind) {
    let dir = S.root;
    const parts = rel.split('/');
    for (let i = 0; i < parts.length; i++) {
      const last = i === parts.length - 1;
      const hit = await child(dir, parts[i], last ? (kind || 'directory') : 'directory');
      if (!hit) return null;
      dir = hit[1];
    }
    return dir;
  }
  async function walk(dir, prefix, out, opts, depth) {
    for await (const [n, h] of dir.entries()) {
      const p = prefix + '/' + n;
      if (h.kind === 'directory') {
        if (depth > 0 && !(opts.skipDir && opts.skipDir(n))) await walk(h, p, out, opts, depth - 1);
      } else if (!opts.filter || opts.filter(n)) {
        out.push({ path: p, file: opts.names ? new File([], n, { lastModified: 0 }) : await h.getFile() });
      }
    }
    return out;
  }

  async function permission(write) {
    if (!S.root) return false;
    const mode = { mode: write ? 'readwrite' : 'read' };
    try {
      if ((await S.root.queryPermission(mode)) === 'granted') return true;
      return (await S.root.requestPermission(mode)) === 'granted';
    } catch (e) { return false; }
  }
  async function hasPermission(write) {
    try { return (await S.root.queryPermission({ mode: write ? 'readwrite' : 'read' })) === 'granted'; } catch (e) { return false; }
  }

  async function paintFolder() {
    const el = $('folderName');
    el.textContent = S.root ? S.root.name : 'Сонгоогүй';
    el.className = 'folder' + (S.root ? ' ok' : '');
    $('grant').hidden = !S.root || (await hasPermission(true));
  }

  async function pick() {
    if (!canPick) { msg('Энэ хөтөч хавтас сонгохыг дэмжихгүй. Chrome эсвэл Edge ашиглана уу.', true); return; }
    try {
      const h = await window.showDirectoryPicker({ id: 'ty-data', mode: 'readwrite' });
      S.root = h;
      await kvSet('root', h);
      S.result = false;
      await paintFolder();
      if (S.ready) rescan();
    } catch (e) { if (e && e.name !== 'AbortError') msg('Хавтас сонгож чадсангүй: ' + e.message, true); }
  }

  async function grant() {
    if (await permission(true)) { await paintFolder(); if (S.ready && !S.result && !S.busy) rescan(); }
    else msg('Зөвшөөрөл өгөөгүй байна.', true);
  }

  /* --- Шалгалт --------------------------------------------------------- */
  async function collect() {
    const entries = [];
    const mapped = async (key, opts, depth) => {
      const dir = await resolvePath(DIRS[key]);
      if (!dir) return 0;
      const n = entries.length;
      await walk(dir, DIRS[key], entries, opts, depth);
      return entries.length - n;
    };
    addLog('Хавтсыг уншиж байна: ' + DIRS.entry + '…');
    const nEntry = await mapped('entry', { filter: (n) => /\.(xlsx|xlsm)$/i.test(n) && !n.startsWith('~$') }, 0);
    if (!nEntry) throw new Error('«' + S.root.name + '» дотор «' + DIRS.entry + '» хавтас эсвэл Excel файл олдсонгүй. TY Data хавтсаа сонгоно уу.');
    addLog('Хавтсыг уншиж байна: ' + DIRS.raw + '…');
    await mapped('raw', { filter: (n) => /\.(xls|txt|csv)$/i.test(n) }, 2);
    addLog('Хавтсыг уншиж байна: ' + DIRS.charts + '…');
    await mapped('charts', { filter: (n) => /\.pdf$/i.test(n) }, 2);
    addLog('Хавтсыг уншиж байна: ' + DIRS.photos + ' (зөвхөн нэр)…');
    await mapped('photos', { names: true, filter: (n) => /\.(jpe?g|png|heic|webp)$/i.test(n) }, 6);
    return entries;
  }

  async function readDesktopCache() {
    try {
      const out = await resolvePath(DIRS.out);
      if (!out) return '';
      const hit = await child(out, '.cache.json', 'file');
      return hit ? await (await hit[1].getFile()).text() : '';
    } catch (e) { return ''; }
  }

  async function rescan(tests) {
    if (S.busy) return;
    if (!S.root) { S.log = ['Дээд хэсгээс «TY Data» хавтсаа сонгоно уу.']; msg(S.log[0]); return; }
    S.busy = true;
    S.log = [];
    try {
      if (!(await permission(false))) throw new Error('«' + S.root.name + '» хавтсанд хандах зөвшөөрөл алга. «Зөвшөөрөх» дарна уу.');
      await paintFolder();
      const entries = await collect();
      const n = await call('mount', { entries });
      addLog(n + ' файл холбогдлоо (зөвхөн уншина).');
      const seeded = await call('seedCache', { browser: (await kvGet('cache')) || '', desktop: await readDesktopCache() });
      if (seeded) addLog('Өмнөх шалгалтын кэш: ' + seeded + ' файл.');
      await call('run', { tests: tests || null });
      S.result = true;
      kvSet('cache', await call('cache'));
    } catch (e) {
      S.result = false;
      addLog('АЛДАА: ' + e.message);
      msg('АЛДАА: ' + e.message, true);
    } finally { S.busy = false; }
  }

  /* --- Файл бичих / татах ------------------------------------------- */
  async function writeRel(rel, bytes) {
    const parts = rel.split('/');
    let dir = S.root;
    for (const seg of parts.slice(0, -1)) {
      const hit = await child(dir, seg);
      dir = hit ? hit[1] : await dir.getDirectoryHandle(seg, { create: true });
    }
    const name = parts[parts.length - 1];
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(bytes);
    await w.close();
  }
  function download(name, bytes) {
    const url = URL.createObjectURL(new Blob([bytes]));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const winPath = (rel) => S.root.name + '\\' + rel.replace(/\//g, '\\');

  async function doExport(body) {
    const r = await call('export', { body });
    const [file] = await call('read', { paths: [r.file] });
    const rel = DIRS.out + '/' + r.name;
    S.last[winPath(rel)] = { name: r.name, bytes: file.bytes };
    if (await permission(true)) {
      await writeRel(rel, file.bytes);
      return { path: winPath(rel), count: r.count };
    }
    download(r.name, file.bytes);
    return { path: r.name + ' (татагдлаа)', count: r.count };
  }

  async function doErrorList(body) {
    if (!(await permission(true))) throw new Error('Засвар бичих зөвшөөрөл алга. Дээрх «Зөвшөөрөх» товчийг дараад дахин оролдоно уу.');
    const dir = await resolvePath(DIRS.errors);
    const hit = dir && await child(dir, ERROR_LIST, 'file');
    if (!hit) throw new Error('олдсонгүй: ' + winPath(DIRS.errors + '/' + ERROR_LIST));
    await call('resetDir', { path: '/work/el' });
    const path = '/work/el/' + hit[0];
    await call('write', { files: [{ path, file: await hit[1].getFile() }] });
    const r = await call('errorlist', { body, path });
    const files = await call('read', { paths: r.changed });
    for (const f of files) await writeRel(DIRS.errors + '/' + f.path.split('/').pop(), f.bytes);
    return { added: r.added, path: winPath(DIRS.errors + '/' + hit[0]) };
  }

  async function doHighlight(body) {
    if (!(await permission(true))) throw new Error('Засвар бичих зөвшөөрөл алга. Дээрх «Зөвшөөрөх» товчийг дараад дахин оролдоно уу.');
    const names = await call('neededEntry', { body });
    const dir = await resolvePath(DIRS.entry);
    await call('resetDir', { path: '/work/entry' });
    const files = [];
    for (const name of names) {
      const hit = await child(dir, name, 'file');
      if (hit) files.push({ path: '/work/entry/' + hit[0], file: await hit[1].getFile() });
    }
    await call('write', { files });
    const r = await call('highlight', { body, dir: '/work/entry' });
    const out = await call('read', { paths: r.changed });
    for (const f of out) await writeRel(DIRS.entry + '/' + f.path.slice('/work/entry/'.length), f.bytes);
    return { files: r.files, count: r.count };
  }

  async function doOpen(path) {
    if (!path) return { ok: false };
    if (S.last[path]) { download(S.last[path].name, S.last[path].bytes); return { ok: true }; }
    /* Data entry файл: хуулбарыг татна (хөтөч Excel-ийг шууд нээж чадахгүй). */
    const rel = path.replace(/\\/g, '/');
    for (const base of [DIRS.entry, DIRS.out, '']) {
      try {
        const fh = await resolvePath((base ? base + '/' : '') + rel, 'file');
        if (fh) { const f = await fh.getFile(); download(f.name, new Uint8Array(await f.arrayBuffer())); return { ok: true }; }
      } catch (e) { /* дараагийнх */ }
    }
    return { ok: false, error: 'олдсонгүй: ' + path };
  }

  /* --- ui.html-ийн /api/* ------------------------------------------------ */
  async function api(path, opts) {
    const u = new URL(path, location.href);
    const q = Object.fromEntries(u.searchParams.entries());
    let body = {};
    try { body = opts && opts.body ? JSON.parse(opts.body) : {}; } catch (e) { body = {}; }
    try {
      switch (u.pathname.replace(/^.*\/api\//, '/api/')) {
        case '/api/state': {
          if (!S.ready || S.busy || !S.result) return { ready: false, busy: S.busy, log: S.log.length ? S.log : [S.root ? 'Шалгалт хүлээгдэж байна…' : 'Дээд хэсгээс «TY Data» хавтсаа сонгоно уу.'] };
          const s = await call('state');
          s.busy = false;
          s.root = S.root ? S.root.name : '';
          return s;
        }
        case '/api/findings': return await call('findings', { query: q });
        case '/api/progress': return { busy: S.busy, log: S.log };
        case '/api/rescan': rescan(body.tests || null); return { started: true };
        case '/api/export': return await doExport(body);
        case '/api/errorlist': return await doErrorList(body);
        case '/api/highlight': return await doHighlight(body);
        case '/api/open': return await doOpen(q.path || '');
        default: return { error: 'not found' };
      }
    } catch (e) {
      return { error: e.message };
    }
  }

  /* --- Эхлэл ------------------------------------------------------------ */
  async function start() {
    $('pick').addEventListener('click', pick);
    $('grant').addEventListener('click', grant);
    const saved = await kvGet('root');
    if (saved && saved.kind === 'directory') S.root = saved;
    await paintFolder();
    startWorker();
    $('ui').src = 'ui.html?v=' + VERSION;
    try {
      await call('init', { base: new URL('./', location.href).href, version: VERSION, indexURL: window.QC_PYODIDE_URL || '' });
      S.ready = true;
      $('pbar').hidden = true;
      if (!S.root) { msg('«TY Data» хавтсаа сонгоно уу.'); return; }
      if (await hasPermission(false)) rescan();
      else msg('«' + S.root.name + '» хавтсанд хандахын тулд «Зөвшөөрөх» дарна уу.');
    } catch (e) {
      msg('Програм ачаалж чадсангүй: ' + e.message + '. Хуудсаа дахин ачаална уу.', true);
    }
  }

  function showApp(user) {
    S.user = user || '';
    $('app').hidden = false;
    $('gate').hidden = true;
    const ub = $('userBtn');
    ub.hidden = !S.user;
    ub.textContent = (S.user ? S.user + ' · ' : '') + 'Гарах';
  }
  function showGate(text) {
    $('app').hidden = true;
    $('gate').hidden = false;
    $('gate').textContent = text;
  }

  let started = false;
  function boot() {
    $('userBtn').addEventListener('click', () => { if (S.signout) S.signout(); });
    const go = () => { if (!started) { started = true; start(); } };
    if (window.QC_PREVIEW) { showApp(window.QC_PREVIEW.user || 'Preview'); go(); return; }
    const hub = new URL('../', location.href);
    if (typeof window.require !== 'function') { showGate('Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.'); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/portal/Portal'], (OAuthInfo, esriId, Portal) => {
      const sharing = CFG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CFG.appId, portalUrl: CFG.portalUrl, popup: false, flowType: 'auto', redirectUri: hub.origin + hub.pathname })]);
      S.signout = () => { esriId.destroyCredentials(); location.replace(hub.href); };
      esriId.checkSignInStatus(sharing).then(() => {
        showApp('');
        go();
        new Portal({ url: CFG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          showApp((p.user && (p.user.fullName || p.user.username)) || '');
        }).catch(() => {});
      }).catch(() => location.replace(hub.href));
    }, () => showGate('Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.'));
  }

  return { boot, api, _S: S, _setRoot: async (h) => { S.root = h; await paintFolder(); } };
})();
