/*
 * Зургаан лабораторийн тайлангийн жижиг шалгалт. Жинхэнэ лабораторийн файл энд байхгүй.
 * Ажиллуулах: node labtool/report/check.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const assert = require('assert');

const sandbox = {
  console,
  Buffer,
  setTimeout,
  clearTimeout,
  TextEncoder,
  TextDecoder,
  Uint8Array,
  ArrayBuffer,
  DataView,
  Math,
  Date,
  JSON,
  URL,
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  crypto: require('crypto').webcrypto,
  performance: { now: () => Date.now() },
  navigator: { userAgent: 'node' },
};
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8'), sandbox, { filename: 'engine.js' });
const R = sandbox.LabReport;
assert.ok(R, 'LabReport bundle did not load');

const fonts = {
  regular: fs.readFileSync(path.join(__dirname, 'fonts/NotoSans-Regular.ttf')),
  bold: fs.readFileSync(path.join(__dirname, 'fonts/NotoSans-Bold.ttf')),
};

function tensileBook() {
  const header = ['SAM_ID', 'LAB_ID', 'HOLE_ID', 'FROM', 'TO', 'THK', 'LITH', 'S_DATE', 'T_DATE', 'H_1', 'H_2', 'H_3', 'D_1', 'D_2', 'D_3', 'MASS_G', 'PEAK_L', 'MAX_STR', 'TIME_S', 'TESTED', 'CHECKED'];
  const height = 30;
  const diameter = 50;
  const peak = 20000;
  const strength = (2 * peak) / (Math.PI * diameter * height);
  const row = ['WTSBH_26001-GT-001', '26001_001', 'WTSBH_26001', 10, 10.3, 0.3, 'SS', '2026-07-09', '2026-07-10', height, height, height, diameter, diameter, diameter, 150, peak, strength, 180, 'Lab', 'Baljinnyam.G'];
  return R.workbookBytes([{ name: 'tensile', rows: [['Six LAB'], ['synthetic'], ['header follows'], header, row] }]);
}

function triaxialBook() {
  const header = ['SAM_ID', 'LAB_ID', 'CODE', 'HOLE_ID', 'FROM', 'TO', 'THK', 'LITH', 'S_DATE', 'T_DATE', 'H_1', 'H_2', 'H_3', 'D_1', 'D_2', 'D_3', 'LOAD', 'CO_PRE', 'PEAK_L', 'MAX_STR', 'TIME_S', 'ESEC', 'ETAN', 'PO_RATIO', 'F_TYPE', 'Friction angel - φ', 'Cohesion - c', 'TESTED', 'CHECKED'];
  const height = 128;
  const diameter = 60;
  const area = Math.PI * (diameter / 2) ** 2;
  const rows = [['A', 2, 141, 32, 1.25], ['B', 3.5, 159, 34, 1.4], ['C', 7, 170, 36, 1.1]].map((spec, index) => {
    const peak = spec[2];
    return ['OBH_26059-GT-008', '26059_008', spec[0], 'OBH_26059', 24.62, 25.12, 0.5, 'GV', '2026-07-28', '2026-10-06', height, height, height, diameter, diameter, diameter, 0.2, spec[1], peak, (peak * 1000) / area, 200, 17, 15.6, 0.35, 'Simple_Shear', spec[3], spec[4], 'Lab', 'Baljinnyam.G'];
  });
  return R.workbookBytes([{ name: 'TRI', rows: [['Six LAB'], ['synthetic'], ['header follows'], header, ...rows] }]);
}

async function main() {
  assert.strictEqual(R.APP_VERSION, 'V27');
  assert.strictEqual(R.ENGINE_VERSION, '1.4.0');
  assert.ok(R.TEST_SPECS.direct_shear && R.TEST_SPECS.moisture_sensitivity && R.TEST_SPECS.slake);

  const tensile = R.auditFiles(
    { tests: { tensile: tensileBook() } },
    R.defaultRequest({ drillhole: 'WTSBH_26001', selectedDate: '2026-07-10', testTypes: ['tensile'] })
  );
  assert.strictEqual(tensile.length, 1);
  assert.notStrictEqual(tensile[0].status, 'BLOCKED', tensile[0].blockers && tensile[0].blockers.join(' | '));
  const tensilePdf = await R.renderV26Pdf(tensile, fonts, 'WTSBH_26001', { report_date: '2026-07-31' });
  assert.ok(tensilePdf[0] === 0x25 && tensilePdf[1] === 0x50, 'tensile output is a PDF');
  assert.strictEqual(pdfPages(tensilePdf), 1);

  const triaxial = R.auditFiles(
    { tests: { triaxial: triaxialBook() } },
    R.defaultRequest({ drillhole: 'OBH_26059', selectedDate: '2026-10-06', testTypes: ['triaxial'] })
  );
  assert.strictEqual(triaxial.length, 1, 'one triaxial group');
  assert.notStrictEqual(triaxial[0].status, 'BLOCKED', (triaxial[0].blockers || []).join(' | '));
  const pages = R.assertReportPages(triaxial, {});
  assert.strictEqual(pages.length, 3, 'one PDF page per A/B/C specimen');
  const view = R.buildRenderView(pages[0]);
  const cohesion = view.results.find((row) => row[0] === 'Cohesion, MPa');
  const friction = view.results.find((row) => row[0] === 'Internal Friction Angle');
  assert.ok(cohesion && cohesion[1] !== '', 'cohesion comes from the specimen row');
  assert.ok(friction && friction[1].indexOf('°') >= 0);
  const triPdf = await R.renderV26Pdf(triaxial, fonts, 'OBH_26059', { report_date: '2026-10-31' });
  assert.ok(triPdf.length > 1000);
  assert.strictEqual(pdfPages(triPdf), 3);

  const packed = zipStore([
    ['lab-logo.jpg', Buffer.from([1, 2, 3])],
    ['nested/mnas-17025.jpg', Buffer.from([4])],
    ['qa-signature.png', Buffer.from([5])],
    ['qc-signature.png', Buffer.from([6])],
  ]);
  const internalHeader = ['SAM_ID', 'LAB_ID', 'HOLE_ID', 'FROM', 'TO', 'THK', 'LITH', 'S_DATE', 'T_DATE', 'H_1', 'H_2', 'H_3', 'D_1', 'D_2', 'D_3', 'MASS_G', 'PEAK_L', 'MAX_STR', 'TIME_S', 'TESTED', 'CHECKED'];
  const internalRow = ['26_07-A-1', '26_07-A-1', 'Other', 1, 1.2, 0.2, 'SS', '2026-07-09', '2026-07-10', 30, 30, 30, 50, 50, 50, 150, 20000, (2 * 20000) / (Math.PI * 50 * 30), 180, 'Lab', 'Baljinnyam.G'];
  const internalBook = R.workbookBytes([{ name: 'QC', rows: [['Six LAB'], ['synthetic'], ['header follows'], internalHeader, internalRow] }]);
  const internal = R.auditFiles(
    { tests: { tensile: internalBook } },
    R.defaultRequest({ profile: 'internal_control', drillhole: '26_07', selectedDate: null, selectedMonth: '2026-07', testTypes: ['tensile'], allDates: false })
  );
  assert.strictEqual(internal.length, 1, 'internal batch row is selected');
  assert.notStrictEqual(internal[0].status, 'BLOCKED', (internal[0].blockers || []).join(' | '));

  const assets = await R.unzipAssets(packed);
  assert.deepStrictEqual(Object.keys(assets).sort(), ['lab-logo.jpg', 'mnas-17025.jpg', 'qa-signature.png', 'qc-signature.png']);

  const out = path.join('/tmp', 'lab-report-synthetic');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'tensile.pdf'), tensilePdf);
  fs.writeFileSync(path.join(out, 'triaxial.pdf'), triPdf);
  console.log('report checks passed', 'tensile', tensile[0].status, tensilePdf.length, 'triaxial pages', pages.length, 'cohesion', cohesion[1], triPdf.length);
}

function pdfPages(bytes) {
  const text = Buffer.from(bytes).toString('latin1');
  let extra = '';
  const re = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = re.exec(text))) {
    try { extra += zlib.inflateSync(Buffer.from(match[1], 'latin1')).toString('latin1'); } catch (e) { /* uncompressed */ }
  }
  return ((text + extra).match(/\/Type\s*\/Page(?!s)/g) || []).length;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function zipStore(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const nameBytes = Buffer.from(name);
    const crc = crc32(data);
    const local = Buffer.alloc(30 + nameBytes.length + data.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    nameBytes.copy(local, 30);
    data.copy(local, 30 + nameBytes.length);
    locals.push(local);
    const central = Buffer.alloc(46 + nameBytes.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    nameBytes.copy(central, 46);
    centrals.push(central);
    offset += local.length;
  }
  const centralStart = offset;
  const centralBytes = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBytes.length, 12);
  end.writeUInt32LE(centralStart, 16);
  return new Uint8Array(Buffer.concat([...locals, centralBytes, end]));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
