/* =====================================================================
   Лабын тайлан гаргагч — вэб worker.
   Six LAB V27-ийн Python програмыг (app_shell.py, core_engine.py,
   pdf_renderer.py) хөтөч дотор Pyodide-оор яг хэвээр нь ажиллуулна.
   Файлууд хөтчөөс гадагш гарахгүй.
   ===================================================================== */
'use strict';

const PYODIDE_VERSION = '0.27.7';
const DEFAULT_INDEX = 'https://cdn.jsdelivr.net/pyodide/v' + PYODIDE_VERSION + '/full/';
const PY_FILES = ['app_shell.py', 'core_engine.py', 'pdf_renderer.py', 'config.json', 'web_bridge.py'];
const WHEELS = [
  'et_xmlfile-2.0.0-py3-none-any.whl',
  'openpyxl-3.1.5-py2.py3-none-any.whl',
  'pypdf-5.9.0-py3-none-any.whl',
  'reportlab-4.5.1-py3-none-any.whl'
];
const FONTS = ['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf', 'NotoSans-Italic.ttf'];

let py = null;
let bridge = null;
let base = '';
let version = '';

function post(msg, transfer) { self.postMessage(msg, transfer || []); }
function log(text) { post({ type: 'log', text: String(text) }); }

async function fetchBytes(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(url + ' (' + res.status + ')');
  return new Uint8Array(await res.arrayBuffer());
}

function mkdirs(path) { py.FS.mkdirTree(path); }

async function init(opts) {
  base = opts.base;
  version = opts.version || '';
  const index = opts.indexURL || DEFAULT_INDEX;
  post({ type: 'progress', percent: 5, text: 'Python орчин ачаалж байна…' });
  importScripts(index + 'pyodide.js');
  py = await self.loadPyodide({ indexURL: index });
  post({ type: 'progress', percent: 35, text: 'Зураг, PDF-ийн сангууд ачаалж байна…' });
  await py.loadPackage(['pillow', 'micropip', 'charset-normalizer'], { messageCallback: () => {}, errorCallback: (m) => log(m) });
  const micropip = py.pyimport('micropip');
  mkdirs('/wheels');
  for (const name of WHEELS) {
    py.FS.writeFile('/wheels/' + name, await fetchBytes(base + 'py/wheels/' + name + '?v=' + version));
    await micropip.install('emfs:/wheels/' + name, { deps: false });
  }
  post({ type: 'progress', percent: 70, text: 'V27 програм ачаалж байна…' });
  mkdirs('/app/assets/fonts');
  for (const name of PY_FILES) {
    py.FS.writeFile('/app/' + name, await fetchBytes(base + 'py/' + name + '?v=' + version));
  }
  mkdirs('/logo/fonts');
  for (const name of FONTS) {
    const bytes = await fetchBytes(base + 'fonts/' + name + '?v=' + version);
    py.FS.writeFile('/logo/fonts/' + name, bytes);
    py.FS.writeFile('/app/assets/fonts/' + name, bytes);
  }
  py.FS.writeFile('/logo/image (1).png', await fetchBytes(base + 'img/regapro_logo.png?v=' + version));
  for (const dir of ['/data', '/photos', '/charts', '/out']) mkdirs(dir);
  py.runPython("import sys\nsys.path.insert(0, '/app')\nimport web_bridge");
  bridge = py.pyimport('web_bridge');
  post({ type: 'progress', percent: 100, text: 'Бэлэн.' });
  return JSON.parse(bridge.info());
}

/* --- Хавтас холбох ---------------------------------------------------- */
const mounted = {};

function unmount(point) {
  if (mounted[point]) {
    try { py.FS.unmount(point); } catch (e) { /* аль хэдийн салсан */ }
    mounted[point] = false;
  }
  try { py.FS.rmdir(point); } catch (e) { /* хоосон биш эсвэл байхгүй */ }
  mkdirs(point);
}

function mountBlobs(point, entries) {
  unmount(point);
  if (!entries || !entries.length) return 0;
  const WORKERFS = (py.FS.filesystems && py.FS.filesystems.WORKERFS) || py._module.WORKERFS;
  py.FS.mount(WORKERFS, { blobs: entries.map((e) => ({ name: e.path, data: e.file })) }, point);
  mounted[point] = true;
  for (const e of entries) {
    try { py.FS.lookupPath(point + '/' + e.path).node.timestamp = e.file.lastModified || Date.now(); } catch (err) { /* алгасна */ }
  }
  return entries.length;
}

function copyFiles(point, entries) {
  unmount(point);
  const reader = new FileReaderSync();
  for (const e of entries || []) {
    const target = point + '/' + e.path;
    mkdirs(target.slice(0, target.lastIndexOf('/')));
    py.FS.writeFile(target, new Uint8Array(reader.readAsArrayBuffer(e.file)));
    try { py.FS.utime(target, e.file.lastModified, e.file.lastModified); } catch (err) { /* алгасна */ }
  }
  return (entries || []).length;
}

function writeAssets(list) {
  for (const a of list || []) {
    const target = a.target;
    mkdirs(target.slice(0, target.lastIndexOf('/')));
    py.FS.writeFile(target, a.bytes);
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
  /* Python-ий traceback-аас AppError-ийн мөрийг ялгана. */
  const m = text.match(/(?:AppError|EngineError|ValueError|FileNotFoundError|RuntimeError): ([^\n]+)\s*$/);
  return m ? m[1] : text;
}

self.onmessage = async (event) => {
  const { id, cmd, args } = event.data || {};
  try {
    let result;
    let transfer = [];
    if (cmd === 'init') result = await init(args);
    else if (cmd === 'mount') {
      result = {
        data: copyFiles('/data', args.data),
        photos: mountBlobs('/photos', args.photos),
        charts: mountBlobs('/charts', args.charts)
      };
    } else if (cmd === 'assets') {
      if (args.zip) bridge.install_assets(args.zip);
      writeAssets(args.files);
      result = JSON.parse(bridge.asset_status());
    } else if (cmd === 'discover') result = JSON.parse(bridge.discover(args.profile || 'standard'));
    else if (cmd === 'batches') result = JSON.parse(bridge.discover_batches());
    else if (cmd === 'prepareOutput') { bridge.prepare_output(JSON.stringify(args.existing || [])); result = true; }
    else if (cmd === 'preflight') {
      result = JSON.parse(bridge.preflight(args.tab, JSON.stringify(args.params), (text) => log(text)));
    } else if (cmd === 'exportQc') result = JSON.parse(bridge.export_qc());
    else if (cmd === 'generate') {
      result = JSON.parse(bridge.generate(args.tab, JSON.stringify(args.params), (percent, text) => post({ type: 'progress', percent, text })));
    } else if (cmd === 'read') {
      const r = readFiles(args.paths);
      result = r.out; transfer = r.transfer;
    } else if (cmd === 'release') { bridge.release(JSON.stringify(args.paths), Boolean(args.keepMarker)); result = true; }
    else if (cmd === 'zip') {
      const proxy = bridge.zip_files(JSON.stringify(args.paths), args.root || '/out');
      const bytes = proxy.toJs();
      proxy.destroy();
      result = bytes; transfer = [bytes.buffer];
    } else throw new Error('Unknown command ' + cmd);
    post({ type: 'result', id, ok: true, result }, transfer);
  } catch (err) {
    post({ type: 'result', id, ok: false, error: errorText(err), detail: String((err && err.message) || err) });
  }
};
