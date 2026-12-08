/*
 * Лабораторийн туршилтын үр дүн шалгагч — вэб хувилбарын тооцооны цөм.
 * Windows програмын (V3.6, Program.cs) логикийг JavaScript руу шилжүүлсэн.
 * Хөтөч болон Node.js аль алинд ажиллана; DOM-оос хамааралгүй.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LabCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STATUS_OK = 'OK';
  var STATUS_WARN = 'АНХААРУУЛГА';
  var STATUS_ERROR = 'ӨГӨГДЛИЙН АЛДАА';
  var ALL_BOREHOLES = 'БҮХ ЦООНОГ';

  // ---------------------------------------------------------------- numbers

  // .NET double.TryParse(Float | AllowThousands, InvariantCulture) → дараа нь ',' → '.' орлуулж оролдоно.
  var INVARIANT_RE = /^[+-]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  var PLAIN_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  function parseDouble(value) {
    if (value === null || value === undefined) return null;
    var text = String(value).trim();
    if (text === '') return null;
    if (INVARIANT_RE.test(text)) return Number(text.replace(/,/g, ''));
    var lowered = text.toLowerCase();
    if (lowered === 'nan') return NaN;
    if (lowered === 'infinity' || lowered === '+infinity' || text === '∞') return Infinity;
    if (lowered === '-infinity' || text === '-∞') return -Infinity;
    var swapped = text.replace(/,/g, '.');
    if (PLAIN_RE.test(swapped)) return Number(swapped);
    return null;
  }

  // .NET custom format "0.###" (maxDecimals=3), "0.0" (min=max=1), "0.000000" гэх мэт.
  function fmt(value, maxDecimals, minDecimals) {
    if (value === null || value === undefined) return '';
    if (Number.isNaN(value)) return 'NaN';
    if (value === Infinity) return 'Infinity';
    if (value === -Infinity) return '-Infinity';
    minDecimals = minDecimals || 0;
    var text = value.toFixed(maxDecimals);
    if (maxDecimals > minDecimals && text.indexOf('.') >= 0) {
      var cut = text.length;
      var dot = text.indexOf('.');
      while (cut > dot + 1 + minDecimals && text.charAt(cut - 1) === '0') cut--;
      if (cut === dot + 1) cut = dot;
      text = text.slice(0, cut);
    }
    if (/^-0(?:\.0*)?$/.test(text) && value > -1) {
      // .NET Core 3+ сөрөг тэгийг "-0" хэлбэрээр үлдээдэг.
      return text;
    }
    return text;
  }

  function compareOrdinalIgnoreCase(a, b) {
    var x = String(a).toUpperCase();
    var y = String(b).toUpperCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }

  // ---------------------------------------------------------------- workbook

  function columnNumber(column) {
    var result = 0;
    var upper = column.toUpperCase();
    for (var i = 0; i < upper.length; i++) result = result * 26 + (upper.charCodeAt(i) - 64);
    return result;
  }

  function cellText(cell) {
    if (!cell) return '';
    switch (cell.t) {
      case 'z': return '';
      case 'b': return cell.v ? '1' : '0';
      case 'e': return cell.w !== undefined ? String(cell.w) : '';
      case 'n': return cell.v === undefined ? '' : String(cell.v);
      case 'd': return cell.w !== undefined ? String(cell.w) : String(cell.v);
      default: return cell.v === undefined || cell.v === null ? '' : String(cell.v);
    }
  }

  /**
   * SheetJS workbook-ийг Windows програмын XlsxAreaReader.ReadWorkbookRows-тэй ижил бүтэц болгоно:
   * хуудас бүр = мөрүүдийн жагсаалт; мөр бүр = [{col:'A', value:'...'}] (баганын дарааллаар).
   * Нэг ч нүдгүй мөрийг алгасна. Workbook-ийг { sheetStubs: true }-ээр уншсан байх ёстой.
   */
  function orderedWorksheetNames(workbook) {
    // Windows програм xl/worksheets/*.xml-ийг zip доторх дарааллаар уншдаг (chartsheet, macrosheet-ийг алгасна).
    var names = workbook.SheetNames.slice();
    var paths = workbook.Directory && workbook.Directory.sheets;
    var keys = workbook.keys;
    if (!paths || !keys || paths.length !== names.length) {
      return names.filter(function (n) { var t = workbook.Sheets[n] && workbook.Sheets[n]['!type']; return !t || t === 'sheet'; });
    }
    var items = names.map(function (name, i) {
      var path = String(paths[i] || '').replace(/^\//, '');
      return { name: name, path: path, order: keys.indexOf(path) };
    }).filter(function (item) {
      return /^xl\/worksheets\/[^/]+\.xml$/i.test(item.path) && workbook.Sheets[item.name];
    });
    items.sort(function (a, b) { return (a.order < 0 ? 1e9 : a.order) - (b.order < 0 ? 1e9 : b.order); });
    return items.map(function (item) { return item.name; });
  }

  function columnName(n) {
    var s = '';
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function excelCell(cell) {
    var v = cell && cell.value;
    if (v == null || v === '') return null;
    if (typeof v === 'object') {
      if (Object.prototype.hasOwnProperty.call(v, 'result')) v = v.result;
      else if (v.richText) v = v.richText.map(function (part) { return part.text || ''; }).join('');
      else if (typeof v.text === 'string') v = v.text;
      else if (v instanceof Date) v = String(v);
    }
    if (v == null || v === '') return null;
    if (typeof v === 'boolean') return { t: 'b', v: v };
    if (typeof v === 'number' && isFinite(v)) return { t: 'n', v: v };
    return { t: 's', v: String(v) };
  }
  function readXlsxAsync(bytes) {
    var ExcelJS = (typeof globalThis !== 'undefined' && globalThis.ExcelJS) || null;
    if (!ExcelJS) return Promise.reject(new Error('ExcelJS ачаалагдаагүй байна.'));
    var book = new ExcelJS.Workbook();
    var buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return book.xlsx.load(buf).then(function () {
      var SheetNames = [];
      var Sheets = {};
      book.worksheets.forEach(function (ws) {
        SheetNames.push(ws.name);
        var sheet = {};
        ws.eachRow({ includeEmpty: false }, function (row, rowNumber) {
          row.eachCell({ includeEmpty: false }, function (cell, colNumber) {
            var parsed = excelCell(cell);
            if (!parsed) return;
            sheet[columnName(colNumber) + rowNumber] = parsed;
          });
        });
        Sheets[ws.name] = sheet;
      });
      return { SheetNames: SheetNames, Sheets: Sheets };
    });
  }

  function workbookRows(workbook) {
    var sheets = [];
    orderedWorksheetNames(workbook).forEach(function (name) {
      var ws = workbook.Sheets[name];
      var byRow = new Map();
      Object.keys(ws).forEach(function (key) {
        if (key.charAt(0) === '!') return;
        var match = /^([A-Z]+)(\d+)$/.exec(key);
        if (!match) return;
        var rowNumber = Number(match[2]);
        if (!byRow.has(rowNumber)) byRow.set(rowNumber, []);
        byRow.get(rowNumber).push({ col: match[1], value: cellText(ws[key]).trim() });
      });
      var rows = Array.from(byRow.keys()).sort(function (a, b) { return a - b; }).map(function (rowNumber) {
        var cells = byRow.get(rowNumber);
        cells.sort(function (a, b) { return columnNumber(a.col) - columnNumber(b.col); });
        var map = Object.create(null);
        cells.forEach(function (cell) { map[cell.col] = cell.value; });
        return { cells: cells, map: map, excelRow: rowNumber };
      });
      sheets.push(rows);
    });
    return sheets;
  }

  function findColumn(row, predicate) {
    for (var i = 0; i < row.cells.length; i++) {
      if (predicate(row.cells[i].value)) return row.cells[i].col;
    }
    return null;
  }

  function get(row, column) {
    if (!column) return undefined;
    return Object.prototype.hasOwnProperty.call(row.map, column) ? row.map[column] : undefined;
  }

  function normalizeHeader(value) {
    return String(value).trim().toUpperCase().replace(/ /g, '');
  }

  // ---------------------------------------------------------------- samples

  function extractBorehole(value) {
    var match = /(?<!\d)(\d{5})(?!\d)/.exec(value || '');
    return match ? 'WTSBH_' + match[1] : '';
  }

  function normalizeLithology(value) {
    return String(value === undefined || value === null ? '' : value).trim().toUpperCase().replace(/\s+/g, '');
  }

  function optionalNumber(row, column) { var v = get(row, column); return parseDouble(v === undefined ? '' : v); }

  var UCS_HEADERS = ['SAM_ID', 'LITH', 'MAX_STR', 'PO_RATIO', 'TIME_S'];

  function readUcsSamples(sheets) {
    for (var s = 0; s < sheets.length; s++) {
      var sheet = sheets[s];
      for (var h = 0; h < sheet.length; h++) {
        var header = sheet[h];
        var columns = {};
        var complete = UCS_HEADERS.every(function (name) {
          columns[name] = findColumn(header, function (v) { return normalizeHeader(v) === name; });
          return !!columns[name];
        });
        if (!complete) continue;
        var labIdColumn = findColumn(header, function (v) { return normalizeHeader(v) === 'LAB_ID'; });
        var opt = {};
        ['FROM', 'TO', 'THK', 'E_AVE'].forEach(function (name) { opt[name] = findColumn(header, function (v) { return normalizeHeader(v) === name; }); });
        var result = [];
        for (var r = h + 1; r < sheet.length; r++) {
          var row = sheet[r];
          var sampleId = get(row, columns.SAM_ID);
          if (sampleId === undefined || sampleId.trim() === '') continue;
          var labId = get(row, labIdColumn);
          result.push({
            borehole: extractBorehole(sampleId),
            sampleId: sampleId.trim(),
            labId: labId === undefined ? '' : labId.trim(),
            fromDepth: optionalNumber(row, opt.FROM), toDepth: optionalNumber(row, opt.TO), thickness: optionalNumber(row, opt.THK),
            elasticModulusAverage: optionalNumber(row, opt.E_AVE),
            lithology: normalizeLithology(get(row, columns.LITH)),
            maxStrength: parseDouble(get(row, columns.MAX_STR)),
            poissonRatio: parseDouble(get(row, columns.PO_RATIO)),
            timeSeconds: parseDouble(get(row, columns.TIME_S)),
            sourceRow: r + 1,
            excelRow: row.excelRow
          });
        }
        if (result.length > 0) return result;
      }
    }
    throw new Error('06_UCS.xlsx файлаас SAM_ID, LITH, MAX_STR, PO_RATIO, TIME_S баганатай өгөгдөл олдсонгүй.');
  }

  function boreholesOf(samples) {
    var seen = new Map();
    samples.forEach(function (s) {
      if (s.borehole && !seen.has(s.borehole.toUpperCase())) seen.set(s.borehole.toUpperCase(), s.borehole);
    });
    return Array.from(seen.values()).sort(compareOrdinalIgnoreCase);
  }

  // ---------------------------------------------------------------- LITH limits

  function defaultLithLimits() {
    return [
      { lithology: 'BMS', minimum: 7, maximum: 30 },
      { lithology: 'CG', minimum: 20, maximum: 60 },
      { lithology: 'CO', minimum: null, maximum: 20 },
      { lithology: 'EW', minimum: null, maximum: 20 },
      { lithology: 'GV', minimum: 20, maximum: 60 },
      { lithology: 'MS', minimum: 10, maximum: 40 },
      { lithology: 'SS', minimum: 20, maximum: 60 },
      { lithology: 'ST', minimum: 10, maximum: 40 },
      { lithology: 'TF', minimum: 20, maximum: 60 },
      { lithology: 'WE', minimum: null, maximum: 20 },
      { lithology: 'XC', minimum: 10, maximum: 40 },
      { lithology: 'ZM', minimum: 7, maximum: 30 }
    ];
  }

  function lithLimitsToMap(limits) {
    var result = new Map();
    limits.forEach(function (limit) {
      var lithology = normalizeLithology(limit.lithology);
      var hasMin = limit.minimum !== null && limit.minimum !== undefined;
      var hasMax = limit.maximum !== null && limit.maximum !== undefined;
      if (!lithology) {
        if (hasMin || hasMax) throw new Error('LITH хоосон мөрөнд MIN/MAX утга оруулсан байна.');
        return;
      }
      if (!hasMin && !hasMax) throw new Error("'" + lithology + "' литологид MIN эсвэл MAX утга оруулна уу.");
      if (hasMin && hasMax && limit.minimum > limit.maximum) throw new Error("'" + lithology + "' литологийн MIN нь MAX-аас их байна.");
      if (result.has(lithology.toUpperCase())) throw new Error("LITH хязгаарын хүснэгтэд '" + lithology + "' давхар байна.");
      result.set(lithology.toUpperCase(), { lithology: lithology, minimum: hasMin ? limit.minimum : null, maximum: hasMax ? limit.maximum : null });
    });
    return result;
  }

  function formatRange(minimum, maximum) {
    if (minimum === null) return '≤ ' + fmt(maximum, 3);
    if (maximum === null) return '≥ ' + fmt(minimum, 3);
    return fmt(minimum, 3) + '–' + fmt(maximum, 3);
  }

  // ---------------------------------------------------------------- MAX_STR QC

  function checkMaxStrOne(sample, limits, poMax, tMin, tMax) {
    var notes = [];
    var lithology = normalizeLithology(sample.lithology);
    var maxStatus = STATUS_OK;
    var limitText = '';
    var limit = lithology ? limits.get(lithology.toUpperCase()) : undefined;
    if (!lithology) {
      maxStatus = STATUS_ERROR;
      notes.push('LITH хоосон тул MAX_STR хязгаар шалгах боломжгүй.');
    } else if (!limit) {
      maxStatus = STATUS_ERROR;
      notes.push("LITH '" + lithology + "'-д MIN/MAX хязгаар олдсонгүй.");
    } else {
      limitText = formatRange(limit.minimum, limit.maximum);
      var v = sample.maxStrength;
      if (v === null) {
        maxStatus = STATUS_ERROR;
        notes.push('MAX_STR хоосон эсвэл тоо биш байна.');
      } else if (limit.minimum !== null && v < limit.minimum) {
        maxStatus = STATUS_WARN;
        notes.push('MAX_STR ' + fmt(v, 3) + ' нь ' + fmt(limit.minimum, 3) + '-аас бага.');
      } else if (limit.maximum !== null && v > limit.maximum) {
        maxStatus = STATUS_WARN;
        notes.push('MAX_STR ' + fmt(v, 3) + ' нь ' + fmt(limit.maximum, 3) + '-аас их.');
      }
    }

    var poissonStatus = STATUS_OK;
    if (sample.poissonRatio === null) {
      poissonStatus = STATUS_ERROR;
      notes.push('PO_RATIO хоосон эсвэл тоо биш байна.');
    } else if (sample.poissonRatio > poMax) {
      poissonStatus = STATUS_WARN;
      notes.push('PO_RATIO ' + fmt(sample.poissonRatio, 3) + ' нь ' + fmt(poMax, 3) + '-аас их.');
    }

    var timeStatus = STATUS_OK;
    if (sample.timeSeconds === null) {
      timeStatus = STATUS_ERROR;
      notes.push('TIME_S хоосон эсвэл тоо биш байна.');
    } else if (sample.timeSeconds < tMin || sample.timeSeconds > tMax) {
      timeStatus = STATUS_WARN;
      notes.push('TIME_S ' + fmt(sample.timeSeconds, 1, 1) + ' s нь ' + fmt(tMin, 1) + '–' + fmt(tMax, 1) + ' s хязгаараас гадуур.');
    }

    var statuses = [maxStatus, poissonStatus, timeStatus];
    var overall = statuses.indexOf(STATUS_ERROR) >= 0 ? STATUS_ERROR : statuses.indexOf(STATUS_WARN) >= 0 ? STATUS_WARN : STATUS_OK;
    return {
      sampleId: sample.sampleId,
      labId: sample.labId,
      lithology: lithology,
      sourceRow: sample.sourceRow,
      excelRow: sample.excelRow,
      fromDepth: sample.fromDepth, toDepth: sample.toDepth, thickness: sample.thickness,
      maxStrength: sample.maxStrength,
      elasticModulusAverage: sample.elasticModulusAverage,
      lithLimitText: limitText,
      maxStrengthStatus: maxStatus,
      poissonRatio: sample.poissonRatio,
      poissonLimitText: '≤ ' + fmt(poMax, 3),
      poissonStatus: poissonStatus,
      timeSeconds: sample.timeSeconds,
      timeLimitText: fmt(tMin, 1) + '–' + fmt(tMax, 1),
      timeStatus: timeStatus,
      overallStatus: overall,
      notes: notes.length === 0 ? 'Хязгаарууд хангаж байна.' : notes.join(' ')
    };
  }

  function checkMaxStr(samples, limits, poMax, tMin, tMax) {
    var results = samples.map(function (s) { return checkMaxStrOne(s, limits, poMax, tMin, tMax); });
    // Array.prototype.sort нь тогтвортой (stable) — .NET OrderBy-тэй адил.
    return results.sort(function (a, b) { return compareOrdinalIgnoreCase(a.sampleId, b.sampleId); });
  }

  // ---------------------------------------------------------------- CSV

  function csvCell(value) {
    return '"' + String(value === null || value === undefined ? '' : value).replace(/"/g, '""') + '"';
  }

  function maxStrCsv(results) {
    var lines = ['Sample ID,LAB_ID,Source row,FROM,TO,THK,LITH,MAX_STR,E_AVE,MIN/MAX MAX_STR,MAX_STR status,PO_RATIO,PO_RATIO limit,PO_RATIO status,TIME_S [s],TIME_S limit [s],TIME_S status,Overall status,Notes'];
    results.forEach(function (r) {
      lines.push([
        r.sampleId, r.labId, String(r.sourceRow),
        fmt(r.fromDepth, 6), fmt(r.toDepth, 6), fmt(r.thickness, 6), r.lithology,
        fmt(r.maxStrength, 6), fmt(r.elasticModulusAverage, 6), r.lithLimitText, r.maxStrengthStatus,
        fmt(r.poissonRatio, 6), r.poissonLimitText, r.poissonStatus,
        fmt(r.timeSeconds, 1, 1), r.timeLimitText, r.timeStatus,
        r.overallStatus, r.notes
      ].map(csvCell).join(','));
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
  }

  function timestamp(date) {
    var d = date || new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }

  return {
    STATUS_OK: STATUS_OK, STATUS_WARN: STATUS_WARN, STATUS_ERROR: STATUS_ERROR, ALL_BOREHOLES: ALL_BOREHOLES,
    parseDouble: parseDouble, fmt: fmt, compareOrdinalIgnoreCase: compareOrdinalIgnoreCase,
    readXlsxAsync: readXlsxAsync, workbookRows: workbookRows, extractBorehole: extractBorehole, normalizeLithology: normalizeLithology,
    readUcsSamples: readUcsSamples, boreholesOf: boreholesOf,
    defaultLithLimits: defaultLithLimits, lithLimitsToMap: lithLimitsToMap,
    checkMaxStr: checkMaxStr, maxStrCsv: maxStrCsv, timestamp: timestamp
  };
});
