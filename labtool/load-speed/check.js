/*
 * Ачааллын хурдны жижиг шалгалт. Жинхэнэ лабораторийн файл энд байхгүй.
 * Ажиллуулах: node labtool/load-speed/check.js
 */
'use strict';

const assert = require('assert');
const path = require('path');
const ExcelJS = require(path.join(__dirname, '../../ett/shared/lib/exceljs.min.js'));
globalThis.ExcelJS = ExcelJS;
const LabCore = require('./core.js');
const LabSpeed = require('./speed.js');

function entry(relPath, text) {
  const bytes = new TextEncoder().encode(text);
  return { relPath: relPath, name: relPath.split(/[/\\]/).pop(), getBytes: async () => bytes };
}

function opts(extra) {
  return Object.assign({
    manualMinSpeed: 0.01,
    manualMaxSpeed: 0.02,
    manualMinDuration: 120,
    manualMaxDuration: 600,
    excludedSeconds: 10,
    useAutomaticProfiles: true,
    tolerance: 10
  }, extra);
}

async function workbookBytes(build) {
  const book = new ExcelJS.Workbook();
  build(book);
  const buf = await book.xlsx.writeBuffer();
  return new Uint8Array(buf);
}

async function main() {
  const uts = LabSpeed.PROFILES.UTS;
  const ucs = LabSpeed.PROFILES.UCS;
  const tat = LabSpeed.PROFILES.TAT;
  assert.strictEqual(uts.targetSpeed * 0.5, 0.01);
  assert.ok(Math.abs(uts.targetSpeed * 1.5 - 0.03) < 1e-12);
  assert.ok(Math.abs(ucs.targetSpeed * 0.9 - 0.18) < 1e-12);
  assert.ok(Math.abs(ucs.targetSpeed * 1.1 - 0.22) < 1e-12);
  assert.ok(Math.abs(ucs.targetSpeed * 0.5 - 0.1) < 1e-12);
  assert.ok(Math.abs(ucs.targetSpeed * 1.5 - 0.3) < 1e-12);
  assert.strictEqual(uts.minimumDuration, 60);
  assert.strictEqual(uts.maximumDuration, 600);
  assert.strictEqual(ucs.minimumDuration, 120);
  assert.strictEqual(ucs.maximumDuration, 900);
  assert.strictEqual(tat.targetSpeed, 0.2);
  assert.strictEqual(tat.minimumDuration, 120);
  assert.strictEqual(tat.maximumDuration, 900);

  assert.strictEqual(LabCore.fmt(0.209, 1, 1), '0.2');
  assert.strictEqual(LabCore.fmt(0.0204, 3), '0.02');
  assert.strictEqual(LabCore.fmt(0.183821, 4, 4), '0.1838');
  assert.strictEqual(LabCore.fmt(0.51, 1, 1), '0.5');

  const sheets = [[
    { cells: [{ col: 'A', value: 'SAM_ID' }, { col: 'B', value: 'LITH' }, { col: 'C', value: 'MAX_STR' }, { col: 'D', value: 'PO_RATIO' }, { col: 'E', value: 'TIME_S' }], map: { A: 'SAM_ID', B: 'LITH', C: 'MAX_STR', D: 'PO_RATIO', E: 'TIME_S' }, excelRow: 1 },
    { cells: [{ col: 'A', value: 'WTSBH_26001-GT-001' }, { col: 'B', value: 'SS' }, { col: 'C', value: '80' }, { col: 'D', value: '0.2' }, { col: 'E', value: '200' }], map: { A: 'WTSBH_26001-GT-001', B: 'SS', C: '80', D: '0.2', E: '200' }, excelRow: 2 },
    { cells: [{ col: 'A', value: 'WTSBH_26001-GT-002' }, { col: 'B', value: 'SS' }, { col: 'C', value: '40' }, { col: 'D', value: '0.51' }, { col: 'E', value: '200' }], map: { A: 'WTSBH_26001-GT-002', B: 'SS', C: '40', D: '0.51', E: '200' }, excelRow: 3 },
    { cells: [{ col: 'A', value: 'WTSBH_26001-GT-003' }, { col: 'B', value: 'SS' }, { col: 'C', value: '' }, { col: 'D', value: '0.2' }, { col: 'E', value: '200' }], map: { A: 'WTSBH_26001-GT-003', B: 'SS', C: '', D: '0.2', E: '200' }, excelRow: 4 }
  ]];
  const limits = LabCore.lithLimitsToMap(LabCore.defaultLithLimits());
  const checked = LabCore.checkMaxStr(LabCore.readUcsSamples(sheets), limits, 0.5, 120, 900);
  const byId = new Map(checked.map((r) => [r.sampleId, r]));
  assert.strictEqual(byId.get('WTSBH_26001-GT-001').overallStatus, 'АНХААРУУЛГА');
  assert.ok(byId.get('WTSBH_26001-GT-001').notes.indexOf('60-аас их') >= 0);
  const po = byId.get('WTSBH_26001-GT-002');
  assert.ok(Math.abs(po.poissonRatio - 0.51) < 1e-9);
  assert.strictEqual(po.poissonStatus, 'АНХААРУУЛГА');
  assert.strictEqual(LabCore.fmt(po.poissonRatio, 1, 1), '0.5');
  assert.strictEqual(byId.get('WTSBH_26001-GT-003').maxStrengthStatus, 'ӨГӨГДЛИЙН АЛДАА');

  const legacy = [
    'Load [kN],Time [s]',
    '0,0',
    '0,10',
    '0,11',
    '0,12',
    '2,14'
  ].join('\n');
  const samples = new Map([['SYN-001', { area: 1000, testType: 'UTS' }]]);
  const file = entry('1.UTS/SYN-001.txt', legacy);
  const qaqc = await LabSpeed.processFile(file, await file.getBytes(), samples, opts({ useQaqcReferenceRate: true }));
  const raw = await LabSpeed.processFile(file, await file.getBytes(), samples, opts({ useIncrementalRawRate: true }));
  assert.strictEqual(LabCore.fmt(qaqc.averageSpeed, 6, 6), '0.666667');
  const positive = await LabSpeed.processFile(file, await file.getBytes(), samples, opts({ usePositiveStressRate: true }));
  assert.strictEqual(positive.calculationMethod, 'Оргил ачаалал хүртэлх эерэг ΔStress/ΔTime интервалын дундаж');
  assert.strictEqual(LabCore.fmt(positive.averageSpeed, 6, 6), '1.000000');
  assert.strictEqual(positive.ignoredNonPositive, 1);
  const labeled = LabSpeed.speedCsv([qaqc], 'V3.6 / README арга (Load Increment × 1000 / S_AREA, бүх алхам)');
  assert.ok(labeled.indexOf('Applied method') >= 0);
  assert.ok(labeled.indexOf('V3.6 / README арга (Load Increment × 1000 / S_AREA, бүх алхам)') >= 0);
  assert.strictEqual(LabCore.fmt(raw.averageSpeed, 6, 6), '0.500000');
  assert.strictEqual(qaqc.speedStatus, 'АНХААРУУЛГА');
  assert.strictEqual(qaqc.durationStatus, 'АНХААРУУЛГА');
  assert.ok(qaqc.calculationMethod.indexOf('Load Increment') >= 0);
  assert.strictEqual(qaqc.includedPoints, 3);
  assert.strictEqual(raw.includedPoints, 2);

  const instrument = [
    '(min)\tkN',
    '0\t0',
    '0.2\t1',
    '0.4\t0.5',
    '0.6\t2'
  ].join('\n');
  const inst = await LabSpeed.processFile(entry('1.UTS/SYN-002.txt', instrument), new TextEncoder().encode(instrument), new Map([['SYN-002', { area: 1000, testType: 'UTS' }]]), opts({}));
  assert.strictEqual(inst.calculationMethod, 'Оргил ачаалал хүртэлх эерэг ΔStress/ΔTime интервалын дундаж');
  assert.strictEqual(inst.dataFormat, 'Instrument min–kN');
  assert.strictEqual(LabCore.fmt(inst.averageSpeed, 6, 6), '0.125000');
  assert.strictEqual(inst.ignoredNonPositive, 1);
  assert.strictEqual(LabCore.fmt(inst.duration, 1, 1), '36.0');
  assert.strictEqual(LabCore.fmt(inst.peakTime, 1, 1), '36.0');

  const flipLines = ['Load [kN],Time [s]', '0,0'];
  for (let sec = 1; sec <= 110; sec++) flipLines.push('0,' + sec);
  for (let sec = 111; sec <= 130; sec++) flipLines.push((sec - 110) + ',' + sec);
  const flipText = flipLines.join('\n');
  const flipSamples = new Map([['SYN-FLIP', { area: 5000, testType: 'UCS' }]]);
  const flipFile = entry('2.UCS/SYN-FLIP.txt', flipText);
  const flipBytes = await flipFile.getBytes();
  const flipV36 = await LabSpeed.processFile(flipFile, flipBytes, flipSamples, opts({ useQaqcReferenceRate: true }));
  const flipCsv = await LabSpeed.processFile(flipFile, flipBytes, flipSamples, opts({ usePositiveStressRate: true }));
  assert.strictEqual(LabCore.fmt(flipV36.averageSpeed, 6, 6), '0.033333');
  assert.strictEqual(flipV36.overallStatus, 'АНХААРУУЛГА');
  assert.strictEqual(LabCore.fmt(flipCsv.averageSpeed, 6, 6), '0.200000');
  assert.strictEqual(flipCsv.overallStatus, 'OK');
  assert.strictEqual(flipCsv.durationStatus, 'OK');

  const xlsx = await workbookBytes((book) => {
    const sheet = book.addWorksheet('data');
    sheet.addRow(['Load [kN]', 'Time [s]']);
    sheet.addRow([0, 0]);
    sheet.addRow([0, 10]);
    sheet.addRow([0, 11]);
    sheet.addRow([0, 12]);
    sheet.addRow([2, 14]);
  });
  const fromExcel = await LabSpeed.readMeasurements('1.UTS/SYN-001.xlsx', xlsx);
  assert.strictEqual(fromExcel.rows.length, 5);
  assert.strictEqual(fromExcel.rows[4].load, 2);
  assert.strictEqual(fromExcel.rows[4].time, 14);

  const areaBook = await workbookBytes((book) => {
    const sheet = book.addWorksheet('area');
    sheet.addRow(['ID', 'S_AREA', 'TYPE']);
    sheet.addRow(['SYN-001', 1000, 'UTS']);
  });
  const area = await LabSpeed.readAreaSamples(areaBook);
  assert.strictEqual(area.get('SYN-001').area, 1000);

  const ucsBook = await workbookBytes((book) => {
    const sheet = book.addWorksheet('ucs');
    sheet.addRow(['SAM_ID', 'LITH', 'MAX_STR', 'PO_RATIO', 'TIME_S']);
    sheet.addRow(['WTSBH_26001-GT-009', 'CO', 25, 0.2, 200]);
  });
  const ucsRows = LabCore.readUcsSamples(LabCore.workbookRows(await LabCore.readXlsxAsync(ucsBook)));
  const [co] = LabCore.checkMaxStr(ucsRows, limits, 0.5, 120, 900);
  assert.strictEqual(co.maxStrengthStatus, 'АНХААРУУЛГА');
  assert.ok(co.notes.indexOf('20-аас их') >= 0);

  console.log('load-speed checks passed');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
