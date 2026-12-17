/* =====================================================================
   TY Data QC Checker — вэб worker.
   Компьютер дээрх tyqc програмыг (Python) хөтөч дотор Pyodide-оор
   яг хэвээр нь ажиллуулна. Файлууд хөтчөөс гадагш гарахгүй.
   ===================================================================== */
'use strict';

const PYODIDE_VERSION = '0.27.7';
const DEFAULT_INDEX = 'https://cdn.jsdelivr.net/pyodide/v' + PYODIDE_VERSION + '/full/';
/* GitHub Pages (Jekyll) «_»-ээр эхэлсэн файлыг нийтэлдэггүй тул __init__.py, __main__.py-г
   pkg-init.py, pkg-main.py нэрээр хадгалж, энд жинхэнэ нэрээр нь бичнэ. */
const RENAME = { 'pkg-init.py': '__init__.py', 'pkg-main.py': '__main__.py' };
const TYQC = ['pkg-init.py', 'pkg-main.py', 'autofill.py', 'config.py', 'dup.py', 'engine.py', 'entry.py',
  'report.py', 'rules.py', 'rules_extra.py', 'server.py', 'sources.py', 'util.py'];
const WHEELS = ['et_xmlfile-2.0.0-py3-none-any.whl', 'openpyxl-3.1.5-py2.py3-none-any.whl', 'pypdf-5.4.0-py3-none-any.whl'];

let py = null;
let bridge = null;

function post(msg, transfer) { self.postMessage(msg, transfer || []); }

async function fetchBytes(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(url + ' (' + res.status + ')');
  return new Uint8Array(await res.arrayBuffer());
}

async function init(opts) {
  const base = opts.base;
  const v = '?v=' + (opts.version || '');
  const index = opts.indexURL || DEFAULT_INDEX;
  post({ type: 'boot', percent: 5, text: 'Python орчин ачаалж байна…' });
  importScripts(index + 'pyodide.js');
  py = await self.loadPyodide({ indexURL: index });
  post({ type: 'boot', percent: 40, text: 'Excel, PDF-ийн сангууд ачаалж байна…' });
  await py.loadPackage(['micropip'], { messageCallback: () => {} });
  const micropip = py.pyimport('micropip');
  py.FS.mkdirTree('/wheels');
  for (const name of WHEELS) {
    py.FS.writeFile('/wheels/' + name, await fetchBytes(base + 'py/wheels/' + name + v));
    await micropip.install('emfs:/wheels/' + name, { deps: false });
  }
  post({ type: 'boot', percent: 75, text: 'QC Checker програм ачаалж байна…' });
  py.FS.mkdirTree('/app/tyqc');
  for (const name of TYQC) py.FS.writeFile('/app/tyqc/' + (RENAME[name] || name), await fetchBytes(base + 'py/tyqc/' + name + v));
  py.FS.writeFile('/app/config.json', await fetchBytes(base + 'py/config.json' + v));
  py.FS.writeFile('/app/web_bridge.py', await fetchBytes(base + 'py/web_bridge.py' + v));
  for (const dir of ['/ty', '/out', '/work']) py.FS.mkdirTree(dir);
  py.runPython("import sys\nsys.path.insert(0, '/app')\nimport web_bridge");
  bridge = py.pyimport('web_bridge');
  post({ type: 'boot', percent: 100, text: 'Бэлэн.' });
  return { version: bridge.version() };
}

let mounted = false;
function mountTy(entries) {
  if (mounted) { try { py.FS.unmount('/ty'); } catch (e) { /* салсан */ } mounted = false; }
  try { py.FS.rmdir('/ty'); } catch (e) { /* алгасна */ }
  py.FS.mkdirTree('/ty');
  if (!entries.length) return 0;
  const WORKERFS = (py.FS.filesystems && py.FS.filesystems.WORKERFS) || py._module.WORKERFS;
  py.FS.mount(WORKERFS, { blobs: entries.map((e) => ({ name: e.path, data: e.file })) }, '/ty');
  mounted = true;
  for (const e of entries) {
    try { py.FS.lookupPath('/ty/' + e.path).node.timestamp = e.file.lastModified || 0; } catch (err) { /* алгасна */ }
  }
  return entries.length;
}

function writeFiles(list) {
  for (const f of list || []) {
    py.FS.mkdirTree(f.path.slice(0, f.path.lastIndexOf('/')));
    const bytes = f.bytes || new Uint8Array(new FileReaderSync().readAsArrayBuffer(f.file));
    py.FS.writeFile(f.path, bytes);
  }
}

function readFiles(paths) {
  const out = [];
  const transfer = [];
  for (const path of paths) {
    const bytes = py.FS.readFile(path);
    out.push({ path, bytes });
    transfer.push(bytes.buffer);
  }
  return { out, transfer };
}

function errorText(err) {
  const text = String((err && err.message) || err);
  const m = text.match(/(?:Error|Exception): ([^\n]+)\s*$/);
  return m ? m[1] : text;
}

self.onmessage = async (event) => {
  const { id, cmd, args } = event.data || {};
  try {
    let result;
    let transfer = [];
    if (cmd === 'init') result = await init(args);
    else if (cmd === 'mount') result = mountTy(args.entries || []);
    else if (cmd === 'seedCache') result = bridge.seed_cache(args.browser || '', args.desktop || '');
    else if (cmd === 'cache') result = bridge.cache_json();
    else if (cmd === 'run') result = JSON.parse(bridge.run(JSON.stringify(args.tests || null), (t) => post({ type: 'log', text: String(t) })));
    else if (cmd === 'state') result = JSON.parse(bridge.state());
    else if (cmd === 'findings') result = JSON.parse(bridge.findings(JSON.stringify(args.query || {})));
    else if (cmd === 'export') result = JSON.parse(bridge.export(JSON.stringify(args.body || {})));
    else if (cmd === 'neededEntry') result = JSON.parse(bridge.needed_entry_files(JSON.stringify(args.body || {})));
    else if (cmd === 'resetDir') { bridge.reset_dir(args.path); result = true; }
    else if (cmd === 'write') { writeFiles(args.files); result = true; }
    else if (cmd === 'errorlist') result = JSON.parse(bridge.errorlist(JSON.stringify(args.body || {}), args.path));
    else if (cmd === 'highlight') result = JSON.parse(bridge.highlight(JSON.stringify(args.body || {}), args.dir));
    else if (cmd === 'read') { const r = readFiles(args.paths); result = r.out; transfer = r.transfer; }
    else throw new Error('Unknown command ' + cmd);
    post({ type: 'result', id, ok: true, result }, transfer);
  } catch (err) {
    post({ type: 'result', id, ok: false, error: errorText(err), detail: String((err && err.message) || err) });
  }
};
