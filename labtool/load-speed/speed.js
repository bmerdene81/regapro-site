/*
 * Ачааллын хурдны тооцоо (1.QA/QC sample, 2.Regular Samples).
 * Windows програмын LoadSpeedService, TxtDataReader, XlsxAreaReader.ReadSamples,
 * FiveUndesDataReader, RawDataSpeedService-ийг JavaScript руу шилжүүлсэн.
 * Файлын жагсаалтын элемент: { relPath: 'a\\b\\c.txt', name: 'c.txt', getBytes: () => Promise<Uint8Array> }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.LabSpeed = factory(root.LabCore);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';

  var OK = C.STATUS_OK, WARN = C.STATUS_WARN, ERR = C.STATUS_ERROR;
  var fmt = C.fmt;
  var cmp = C.compareOrdinalIgnoreCase;

  var PROFILES = {
    UTS: { code: 'UTS', targetSpeed: 0.02, minimumDuration: 60, maximumDuration: 600 },
    UCS: { code: 'UCS', targetSpeed: 0.20, minimumDuration: 120, maximumDuration: 900 },
    TAT: { code: 'TAT', targetSpeed: 0.20, minimumDuration: 120, maximumDuration: 900 }
  };
  var LEGACY = 'LegacySeconds', INSTRUMENT = 'InstrumentMinutes';

  // ------------------------------------------------------------ path helpers
  function fileName(path) { var parts = path.split(/[\\/]/); return parts[parts.length - 1]; }
  function extension(path) {
    var name = fileName(path); var dot = name.lastIndexOf('.');
    return dot < 0 || dot === name.length - 1 ? '' : name.slice(dot);
  }
  function stem(path) {
    var name = fileName(path); var dot = name.lastIndexOf('.');
    return dot < 0 ? name : name.slice(0, dot);
  }
  function upper(s) { return String(s).toUpperCase(); }

  // ------------------------------------------------------------ text decoding (.NET File.ReadAllLines(UTF8))
  function decodeText(bytes) {
    var label = 'utf-8', offset = 0;
    if (bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) offset = 3;
    else if (bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) { label = 'utf-16le'; offset = 2; }
    else if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) { label = 'utf-16be'; offset = 2; }
    return new TextDecoder(label).decode(bytes.subarray(offset));
  }
  function readAllLines(bytes) {
    var text = decodeText(bytes);
    if (text === '') return [];
    var lines = text.split(/\r\n|\n|\r/);
    if (/(?:\r\n|\n|\r)$/.test(text)) lines.pop();
    return lines;
  }

  // ------------------------------------------------------------ TxtDataReader
  function normalizeHeaderWs(value) { return upper(String(value).trim()).replace(/\s+/g, ''); }
  function isLoadHeader(v) { return v.indexOf('LOAD') === 0 && v.indexOf('KN') >= 0; }
  function isLegacyTimeHeader(v) { return v.indexOf('TIME') === 0 && (v.indexOf('[S') >= 0 || v.indexOf('(S') >= 0 || v.indexOf('SECOND') >= 0); }
  function isInstrumentTimeHeader(v) { return v.indexOf('TIME') === 0 && v.indexOf('MIN') >= 0; }

  function splitCells(line) {
    if (line.indexOf('\t') >= 0) return line.split('\t');
    var commas = (line.match(/,/g) || []).length;
    var semis = (line.match(/;/g) || []).length;
    return line.split(semis > commas ? ';' : ',');
  }
  function findColumn(headers, predicate) {
    for (var i = 0; i < headers.length; i++) if (predicate(normalizeHeaderWs(headers[i]))) return i;
    return -1;
  }
  function parse(v) { var x = C.parseDouble(v); return x; }

  function readLegacySeconds(lines, headerIndex) {
    var headers = splitCells(lines[headerIndex]);
    var loadIndex = findColumn(headers, isLoadHeader);
    var timeIndex = findColumn(headers, isLegacyTimeHeader);
    if (loadIndex < 0 || timeIndex < 0) throw new Error("'Load [kN]' эсвэл 'Time [s]' багана танигдсангүй.");
    var rows = [];
    for (var i = headerIndex + 1; i < lines.length; i++) {
      if (lines[i].trim() === '') continue;
      var cells = splitCells(lines[i]);
      if (cells.length <= Math.max(loadIndex, timeIndex)) continue;
      var load = parse(cells[loadIndex]), time = parse(cells[timeIndex]);
      if (load !== null && time !== null) rows.push({ load: load, time: time });
    }
    return { rows: rows, format: LEGACY };
  }

  function readInstrumentMinutes(lines, unitIndex) {
    var units = splitCells(lines[unitIndex]).map(function (v) { return v.trim(); });
    var timeIndex = units.findIndex(function (v) { return v.toLowerCase() === '(min)'; });
    var loadIndex = units.findIndex(function (v) { return v.toLowerCase() === 'kn'; });
    if (timeIndex < 0 || loadIndex < 0) throw new Error("Instrument TXT файлаас '(min)' эсвэл 'kN' нэгжийн багана танигдсангүй.");
    var rows = [];
    for (var i = unitIndex + 1; i < lines.length; i++) {
      if (lines[i].trim() === '') continue;
      var cells = splitCells(lines[i]);
      if (cells.length <= Math.max(loadIndex, timeIndex)) continue;
      var load = parse(cells[loadIndex]), minutes = parse(cells[timeIndex]);
      if (load !== null && minutes !== null) rows.push({ load: load, time: minutes * 60.0 });
    }
    return { rows: rows, format: INSTRUMENT };
  }

  function readTextMeasurements(lines) {
    var headerIndex = lines.findIndex(function (l) { var x = l.toLowerCase(); return x.indexOf('load') >= 0 && x.indexOf('time') >= 0; });
    if (headerIndex >= 0) return readLegacySeconds(lines, headerIndex);
    var unitIndex = lines.findIndex(function (l) { var x = l.toLowerCase(); return x.indexOf('(min)') >= 0 && x.indexOf('kn') >= 0; });
    if (unitIndex >= 0) return readInstrumentMinutes(lines, unitIndex);
    throw new Error("Дэмжигдэх толгой олдсонгүй: 'Load [kN] / Time [s]' эсвэл '(min) / kN' формат шаардлагатай.");
  }

  function columnNumber(column) {
    var r = 0; var u = column.toUpperCase();
    for (var i = 0; i < u.length; i++) r = r * 26 + (u.charCodeAt(i) - 64);
    return r;
  }
  function findExcelColumn(row, prefix) {
    var ordered = row.cells.slice().sort(function (a, b) { return columnNumber(a.col) - columnNumber(b.col); });
    for (var i = 0; i < ordered.length; i++) {
      var v = normalizeHeaderWs(ordered[i].value);
      if (prefix === 'LOAD' ? isLoadHeader(v) : (isLegacyTimeHeader(v) || isInstrumentTimeHeader(v))) return ordered[i].col;
    }
    for (var j = 0; j < ordered.length; j++) {
      if (normalizeHeaderWs(ordered[j].value).indexOf(prefix) === 0) return ordered[j].col;
    }
    return '';
  }
  function cell(row, col) { return col && Object.prototype.hasOwnProperty.call(row.map, col) ? row.map[col] : undefined; }
  function isExcelMinutes(sheet, headerIndex, timeColumn) {
    for (var r = headerIndex; r < Math.min(sheet.length, headerIndex + 8); r++) {
      var v = cell(sheet[r], timeColumn);
      if (v !== undefined && normalizeHeaderWs(v).indexOf('MIN') >= 0) return true;
    }
    return false;
  }

  function readExcelMeasurements(bytes) {
    return C.readXlsxAsync(bytes).then(function (book) {
    var sheets = C.workbookRows(book);
    for (var s = 0; s < sheets.length; s++) {
      var sheet = sheets[s];
      var packed = sheet.map(function (row) { return row.cells.length === 1 ? row.cells[0].value : ''; });
      if (packed.some(function (l) { return l.indexOf('\t') >= 0; })) {
        try {
          var packedResult = readTextMeasurements(packed);
          if (packedResult.rows.length > 0) return packedResult;
        } catch (e) { /* дараагийн аргаар үргэлжлүүлнэ */ }
      }
      for (var h = 0; h < sheet.length; h++) {
        var header = sheet[h];
        var loadColumn = findExcelColumn(header, 'LOAD');
        var timeColumn = findExcelColumn(header, 'TIME');
        var minutes = isExcelMinutes(sheet, h, timeColumn);
        if ((!loadColumn || !timeColumn) && h + 1 < sheet.length) {
          var units = sheet[h + 1];
          var unitTime = '', unitLoad = '';
          for (var i = 0; i < units.cells.length; i++) {
            if (!unitTime && normalizeHeaderWs(units.cells[i].value).indexOf('MIN') >= 0) unitTime = units.cells[i].col;
          }
          for (var k = 0; k < units.cells.length; k++) {
            if (!unitLoad && normalizeHeaderWs(units.cells[k].value) === 'KN') unitLoad = units.cells[k].col;
          }
          if (unitTime && unitLoad) { timeColumn = unitTime; loadColumn = unitLoad; minutes = true; }
        }
        if (!loadColumn || !timeColumn) continue;
        var rows = [];
        for (var r = h + 1; r < sheet.length; r++) {
          var lt = cell(sheet[r], loadColumn), tt = cell(sheet[r], timeColumn);
          if (lt === undefined || tt === undefined) continue;
          var load = parse(lt), time = parse(tt);
          if (load !== null && time !== null) rows.push({ load: load, time: minutes ? time * 60.0 : time });
        }
        if (rows.length > 0) return { rows: rows, format: minutes ? INSTRUMENT : LEGACY };
      }
    }
    throw new Error("Excel файлаас 'Load [kN]' болон 'Time [s]' эсвэл 'Time (min)' багана олдсонгүй.");
    });
  }

  function readMeasurements(name, bytes) {
    var ext = extension(name).toLowerCase();
    if (ext === '.xls') return Promise.reject(new Error('Хуучин .xls файлыг уншихгүй. Excel-ээр .xlsx болгож хадгална уу.'));
    if (ext === '.xlsx' || ext === '.xlsm') return readExcelMeasurements(bytes);
    return Promise.resolve(readTextMeasurements(readAllLines(bytes)));
  }

  // ------------------------------------------------------------ S_area.xlsx (1-р tab)
  function readAreaSamples(bytes) {
    return C.readXlsxAsync(bytes).then(function (book) {
    var sheets = C.workbookRows(book);
    for (var s = 0; s < sheets.length; s++) {
      var rows = sheets[s];
      for (var h = 0; h < rows.length; h++) {
        var header = rows[h];
        var idCol = colByHeader(header, 'ID'), areaCol = colByHeader(header, 'S_AREA'), typeCol = colByHeader(header, 'TYPE');
        if (!idCol || !areaCol) continue;
        var result = new Map();
        for (var r = h + 1; r < rows.length; r++) {
          var id = cell(rows[r], idCol);
          if (id === undefined || id.trim() === '') continue;
          var areaText = cell(rows[r], areaCol);
          if (areaText === undefined) continue;
          var area = C.parseDouble(areaText);
          if (area === null || !(area > 0)) continue;
          var typeText = typeCol ? cell(rows[r], typeCol) : undefined;
          var key = upper(id.trim());
          if (result.has(key)) throw new Error("S_AREA Excel файлд '" + id + "' ID давхар байна.");
          result.set(key, { area: area, testType: typeText === undefined ? '' : typeText.trim() });
        }
        return result;
      }
    }
    throw new Error("Excel файлаас 'ID' болон 'S_AREA' багана олдсонгүй.");
    });
  }
  function normalizeHeader(v) { return upper(String(v).trim()).replace(/ /g, ''); }
  function colByHeader(row, name) {
    for (var i = 0; i < row.cells.length; i++) if (normalizeHeader(row.cells[i].value) === name) return row.cells[i].col;
    return '';
  }

  // ------------------------------------------------------------ LoadSpeedService
  function normalizeTestType(value) {
    var n = upper(String(value === undefined || value === null ? '' : value).trim());
    n = n.replace(/^\d+\.\s*/, '').trim();
    if (n === 'USC') n = 'UCS';
    if (n.indexOf('TENSILE') >= 0) n = 'UTS';
    if (n.indexOf('TRIAX') >= 0) n = 'TAT';
    return PROFILES[n] ? n : '';
  }
  function detectFolderType(relPath) {
    var segments = relPath.split(/[\\/]/);
    for (var i = 0; i < segments.length; i++) {
      var n = normalizeTestType(segments[i]);
      if (PROFILES[n]) return n;
    }
    return '';
  }
  function resolveSpeedLimits(profile, manualMin, manualMax, tol) {
    return profile ? { min: profile.targetSpeed * (1.0 - tol / 100.0), max: profile.targetSpeed * (1.0 + tol / 100.0) } : { min: manualMin, max: manualMax };
  }
  function errorResult(sampleId, sourceFile, testType, message, area, duration, excludedSeconds, metadata) {
    var m = metadata || null;
    return {
      sampleId: sampleId, sourceFile: sourceFile, testType: testType ? testType : 'MANUAL', dataFormat: '', calculationMethod: '',
      fromDepth: m ? nz(m.fromDepth) : null, toDepth: m ? nz(m.toDepth) : null, thickness: m ? nz(m.thickness) : null, lithology: m && m.lithology ? m.lithology : '',
      area: area !== undefined && area !== null ? area : (m ? m.area : null), duration: duration === undefined ? null : duration, peakTime: null,
      excludedSeconds: excludedSeconds || 0, includedPoints: 0, ignoredNonPositive: 0, averageSpeed: null,
      targetSpeed: null, minimumSpeed: null, maximumSpeed: null, speedLimitText: '',
      speedStatus: ERR, durationStatus: ERR, overallStatus: ERR, notes: message
    };
  }

  function nz(v) { return v === undefined ? null : v; }

  function findEligiblePeak(rows, excludedSeconds) {
    var best = -1;
    for (var i = 0; i < rows.length; i++) {
      if (!(rows[i].time > excludedSeconds)) continue;
      if (best < 0 || rows[i].load > rows[best].load) best = i;
    }
    return best;
  }

  /**
   * samples: Map(UPPER(sampleId) → {area, testType}); opts: {manualMinSpeed, manualMaxSpeed, manualMinDuration,
   * manualMaxDuration, excludedSeconds, useAutomaticProfiles, tolerance, useIncrementalRawRate,
   * useQaqcReferenceRate, usePositiveStressRate}
   */
  function processFile(entry, bytes, samples, o) {
    var sampleId = stem(entry.relPath).trim();
    var relativePath = entry.relPath;
    var folderType = detectFolderType(relativePath);
    var ex = o.excludedSeconds;
    var resolvedMetadata = null;
    try {
      var metadata = samples.get(upper(sampleId));
      if (!metadata || !(metadata.area > 0)) return errorResult(sampleId, relativePath, folderType, 'S_AREA утга олдсонгүй эсвэл 0 байна.', undefined, undefined, ex);
      resolvedMetadata = metadata;

      var excelType = normalizeTestType(metadata.testType);
      if (excelType && folderType && excelType !== folderType) {
        return errorResult(sampleId, relativePath, excelType, 'Төрлийн зөрүү: S_area.xlsx=' + excelType + ', хавтас=' + folderType + '. Профайлыг автоматаар сонгох боломжгүй.', metadata.area, undefined, ex, metadata);
      }
      var testType = excelType || folderType || 'MANUAL';
      var profile = o.useAutomaticProfiles ? PROFILES[testType] || null : null;
      var limits = resolveSpeedLimits(profile, o.manualMinSpeed, o.manualMaxSpeed, o.tolerance);
      var minSpeed = limits.min, maxSpeed = limits.max;
      var minDuration = profile ? profile.minimumDuration : o.manualMinDuration;
      var maxDuration = profile ? profile.maximumDuration : o.manualMaxDuration;
      var speedLimitText = fmt(minSpeed, 4) + '–' + fmt(maxSpeed, 4) + (profile ? ' (' + fmt(profile.targetSpeed, 4) + ' ±' + fmt(o.tolerance, 1) + '%)' : '');

      return readMeasurements(entry.relPath, bytes).then(function (series) {
      var rows = series.rows;
      if (rows.length < 2) return errorResult(sampleId, relativePath, testType, 'Хоёр ба түүнээс олон хүчинтэй мөр хэрэгтэй.', metadata.area, undefined, ex, metadata);
      var duration = rows[rows.length - 1].time;
      var rates = [];
      var ignoredNonPositive = 0, includedNonPositive = 0;
      var peakTime = null, method, peak, i, rate;

      if (o.useQaqcReferenceRate) {
        peak = findEligiblePeak(rows, ex);
        if (peak < 0) return errorResult(sampleId, relativePath, testType, 'Time > ' + fmt(ex, 1) + ' s мөр олдсонгүй.', metadata.area, duration, ex, metadata);
        peakTime = rows[peak].time;
        for (i = 1; i <= peak; i++) {
          if (rows[i].time <= ex) continue;
          rate = (rows[i].load - rows[i - 1].load) * 1000.0 / metadata.area;
          rates.push(rate);
          if (rate <= 0) includedNonPositive++;
        }
        method = 'QA/QC жишээ: Load Increment × 1000 / S_AREA; Time > хасах хугацаанаас хойших оргил ачаалал хүртэлх бүх мөрийн дундаж';
      } else if (series.format === INSTRUMENT || o.useIncrementalRawRate || o.usePositiveStressRate) {
        peak = findEligiblePeak(rows, ex);
        if (peak < 0) return errorResult(sampleId, relativePath, testType, 'Time > ' + fmt(ex, 1) + ' s мөр олдсонгүй.', metadata.area, duration, ex, metadata);
        peakTime = rows[peak].time;
        for (i = 1; i <= peak; i++) {
          var prev = rows[i - 1], cur = rows[i];
          if (prev.time <= ex || cur.time <= ex) continue;
          var dt = cur.time - prev.time;
          if (dt <= 0) continue;
          rate = ((cur.load - prev.load) / dt) * 1000.0 / metadata.area;
          if (o.useIncrementalRawRate) { rates.push(rate); if (rate <= 0) includedNonPositive++; }
          else if (rate > 0) rates.push(rate);
          else ignoredNonPositive++;
        }
        method = o.useIncrementalRawRate
          ? 'Raw Data: ΔLoad × 1000 / S_AREA / ΔTime; эхний хассан хугацааны дараах оргил хүртэлх бүх ΔTime>0 интервалын дундаж'
          : 'Оргил ачаалал хүртэлх эерэг ΔStress/ΔTime интервалын дундаж';
      } else {
        var maxIdx = 0;
        for (i = 1; i < rows.length; i++) if (rows[i].load > rows[maxIdx].load) maxIdx = i;
        peakTime = rows[maxIdx].time;
        for (i = 1; i < rows.length; i++) {
          if (rows[i].time > ex) rates.push(((rows[i].load - rows[i - 1].load) / rows[i].time) * 1000.0 / metadata.area);
        }
        method = 'Legacy жишээ: ΔLoad / тухайн мөрийн нийт Time / S_AREA';
      }

      if (rates.length === 0) return errorResult(sampleId, relativePath, testType, 'Time > ' + fmt(ex, 1) + ' s хүчинтэй ачааллын интервал олдсонгүй.', metadata.area, duration, ex, metadata);

      var sum = 0;
      for (i = 0; i < rates.length; i++) sum += rates[i];
      var average = sum / rates.length;
      var speedOk = average >= minSpeed && average <= maxSpeed;
      var durationOk = duration >= minDuration && duration <= maxDuration;
      var messages = [];
      if (!speedOk) messages.push('Дундаж хурд ' + fmt(average, 6, 6) + ' MPa/s нь ' + fmt(minSpeed, 4) + '–' + fmt(maxSpeed, 4) + ' хязгаараас гадуур.');
      if (!durationOk) messages.push('Хугацаа ' + fmt(duration, 1, 1) + ' s нь ' + fmt(minDuration, 1) + '–' + fmt(maxDuration, 1) + ' s хязгаараас гадуур.');
      for (i = 1; i < rows.length; i++) { if (rows[i].time <= rows[i - 1].time) { messages.push('Time баганад өсөхгүй дараалал илэрлээ.'); break; } }
      if (o.useQaqcReferenceRate && includedNonPositive > 0) messages.push('QA/QC жишээний арга: 0/сөрөг Load Increment-тэй ' + includedNonPositive + ' мөр дундажид орсон.');
      else if (o.useIncrementalRawRate && includedNonPositive > 0) messages.push('Raw Data Excel арга: 0/сөрөг өсөлттэй ' + includedNonPositive + ' интервал дундажид орсон.');
      else if (!o.useIncrementalRawRate && (series.format === INSTRUMENT || o.usePositiveStressRate) && ignoredNonPositive > 0) messages.push('Оргил хүртэлх 0/сөрөг өсөлттэй ' + ignoredNonPositive + ' интервалыг идэвхтэй ачааллын хурднаас хассан.');

      return {
        sampleId: sampleId, sourceFile: relativePath, testType: testType,
        fromDepth: nz(metadata.fromDepth), toDepth: nz(metadata.toDepth), thickness: nz(metadata.thickness), lithology: metadata.lithology || '',
        dataFormat: o.useQaqcReferenceRate ? 'QA/QC Load Increment' : series.format === INSTRUMENT ? 'Instrument min–kN' : o.useIncrementalRawRate ? 'Raw ΔLoad–ΔTime (s–kN)' : o.usePositiveStressRate ? 'Positive ΔStress/ΔTime' : 'Legacy s–kN',
        calculationMethod: method, area: metadata.area, duration: duration, peakTime: peakTime, excludedSeconds: ex,
        includedPoints: rates.length, ignoredNonPositive: ignoredNonPositive, averageSpeed: average,
        targetSpeed: profile ? profile.targetSpeed : null, minimumSpeed: minSpeed, maximumSpeed: maxSpeed, speedLimitText: speedLimitText,
        speedStatus: speedOk ? OK : WARN, durationStatus: durationOk ? OK : WARN, overallStatus: speedOk && durationOk ? OK : WARN,
        notes: messages.length === 0 ? 'Хязгаарууд хангаж байна.' : messages.join(' ')
      };
      }).catch(function (e) {
        return errorResult(sampleId, relativePath, folderType, e && e.message ? e.message : String(e), undefined, undefined, ex, resolvedMetadata);
      });
    } catch (e) {
      return Promise.resolve(errorResult(sampleId, relativePath, folderType, e && e.message ? e.message : String(e), undefined, undefined, ex, resolvedMetadata));
    }
  }

  /** Файлуудыг харьцангуй замаар нь эрэмбэлж, нэг нэгээр нь уншин тооцоолно. */
  function processFiles(entries, samples, opts, onProgress) {
    var seen = new Set();
    var files = entries.filter(function (e) { var k = upper(e.relPath); if (seen.has(k)) return false; seen.add(k); return true; })
      .sort(function (a, b) { return cmp(a.relPath, b.relPath); });
    if (files.length === 0) return Promise.reject(new Error('Шалгах raw файл олдсонгүй.'));
    var results = [];
    var index = 0;
    function next() {
      if (index >= files.length) return Promise.resolve(results);
      var entry = files[index++];
      return Promise.resolve(entry.getBytes()).then(function (bytes) {
        return Promise.resolve(processFile(entry, bytes, samples, opts)).then(function (result) { results.push(result); });
      }, function (err) {
        results.push(errorResult(stem(entry.relPath).trim(), entry.relPath, detectFolderType(entry.relPath), err && err.message ? err.message : String(err), undefined, undefined, opts.excludedSeconds));
      }).then(function () {
        if (onProgress) onProgress(index, files.length);
        return index % 25 === 0 ? new Promise(function (r) { setTimeout(r, 0); }).then(next) : next();
      });
    }
    return next();
  }

  var DATA1_EXT = ['.txt', '.csv', '.xls', '.xlsx', '.xlsm'];
  function qaqcFolderFiles(entries) {
    return entries.filter(function (e) {
      var ext = extension(e.relPath).toLowerCase();
      var name = upper(fileName(e.relPath));
      return DATA1_EXT.indexOf(ext) >= 0 && name.indexOf('LOAD_SPEED_CHECK_') !== 0 && name.indexOf('TAVAN_UNDES_LOAD_SPEED_CHECK_') !== 0 && name !== 'S_AREA.XLSX';
    });
  }

  // ------------------------------------------------------------ 2.Regular Samples: Data entry & Raw Data
  function extractSampleKey(value) {
    var m = /(\d{5})(?:[-_]?GT)?[-_](\d{1,4})([A-Za-z]?)/i.exec(value || '');
    if (!m) return upper(String(value || '').replace(/[^A-Za-z0-9]/g, ''));
    return m[1] + '_' + String(parseInt(m[2], 10)).padStart(3, '0');
  }
  function buildRawSampleKey(sampleId, code) {
    var base = extractSampleKey(sampleId);
    return !code || code.trim() === '' ? base : base + upper(code.trim());
  }
  function extractRawFileKey(fileStem) {
    var m = /(\d{5})_(\d{1,4})(?:_?([A-Za-z]))?(?:_(?:TEN|UCS|TRI))?$/i.exec(fileStem || '');
    if (!m) return extractSampleKey(fileStem || '');
    return m[1] + '_' + String(parseInt(m[2], 10)).padStart(3, '0') + (m[3] ? upper(m[3]) : '');
  }
  function readReplicateCode(row, codeCol, combCol) {
    var code = codeCol ? cell(row, codeCol) : undefined;
    if (code !== undefined) { code = upper(code.trim()); if (/^[A-Z]$/.test(code)) return code; }
    var comb = combCol ? cell(row, combCol) : undefined;
    if (comb !== undefined) { var m = /([A-Za-z])$/i.exec(comb || ''); if (m) return upper(m[1]); }
    return '';
  }

  function optNum(row, col) { var v = col ? cell(row, col) : undefined; return C.parseDouble(v === undefined ? '' : v); }

  var REQUIRED_WORKBOOKS = [['05_Tensile.xlsx', 'UTS'], ['06_UCS.xlsx', 'UCS'], ['07_Triaxial.xlsx', 'TAT']];

  /** workbooks: Map(UPPER(fileName) → Uint8Array) — Data entry хавтасны дээд түвшний файлууд. */
  function readFiveUndesSamples(workbooks) {
    var missing = REQUIRED_WORKBOOKS.map(function (w) { return w[0]; }).filter(function (n) { return !workbooks.has(upper(n)); });
    if (missing.length) return Promise.reject(new Error('Data entry хавтаст заавал байх файл олдсонгүй: ' + missing.join(', ') + '.'));
    return Promise.all(REQUIRED_WORKBOOKS.map(function (w) {
      return C.readXlsxAsync(workbooks.get(upper(w[0]))).then(function (book) { return { spec: w, sheets: C.workbookRows(book) }; });
    })).then(function (loaded) {
    var result = [];
    loaded.forEach(function (item) {
      var w = item.spec;
      item.sheets.forEach(function (sheet) {
        for (var h = 0; h < sheet.length; h++) {
          var header = sheet[h];
          var idCol = colByHeader(header, 'SAM_ID'), areaCol = colByHeader(header, 'AREA');
          var labCol = colByHeader(header, 'LAB_ID'), codeCol = colByHeader(header, 'CODE'), combCol = colByHeader(header, 'COMB');
          var fromCol = colByHeader(header, 'FROM'), toCol = colByHeader(header, 'TO'), thkCol = colByHeader(header, 'THK'), lithCol = colByHeader(header, 'LITH');
          if (!idCol || !areaCol) continue;
          for (var r = h + 1; r < sheet.length; r++) {
            var row = sheet[r];
            var sampleId = cell(row, idCol);
            if (sampleId === undefined || sampleId.trim() === '') continue;
            var areaText = cell(row, areaCol);
            var area = C.parseDouble(areaText === undefined ? '' : areaText);
            sampleId = sampleId.trim();
            var code = readReplicateCode(row, codeCol, combCol);
            var labId = labCol ? cell(row, labCol) : undefined;
            var keySource = labId !== undefined && labId.trim() !== '' ? labId.trim() : '';
            var sampleKey = keySource === ''
              ? buildRawSampleKey(sampleId, code)
              : extractRawFileKey(code !== '' && !/[A-Za-z]$/.test(keySource) ? keySource + code : keySource);
            result.push({
              borehole: C.extractBorehole(sampleId), sampleId: sampleId, sampleKey: sampleKey, replicateCode: code, testType: w[1], area: area,
              fromDepth: optNum(row, fromCol), toDepth: optNum(row, toCol), thickness: optNum(row, thkCol), lithology: C.normalizeLithology(lithCol ? cell(row, lithCol) : undefined),
              excelFile: w[0], excelRow: r + 1
            });
          }
          break;
        }
      });
    });
    if (result.length === 0) throw new Error('3 Excel файлаас SAM_ID болон AREA бүхий мөр олдсонгүй.');
    return result;
    });
  }

  var RAW_EXT = ['.txt', '.csv', '.xls', '.xlsx', '.xlsm'];
  function detectRawType(relPath) {
    var v = upper(relPath);
    if (v.indexOf('TENSILE') >= 0) return 'UTS';
    if (v.indexOf('TRIAX') >= 0) return 'TAT';
    if (v.indexOf('UCS') >= 0 || v.indexOf('USC') >= 0) return 'UCS';
    return '';
  }
  function findRawFiles(entries) {
    var files = [];
    entries.forEach(function (e) {
      if (RAW_EXT.indexOf(extension(e.relPath).toLowerCase()) < 0) return;
      var testType = detectRawType(e.relPath);
      if (!testType) return;
      var fstem = stem(e.relPath);
      var sampleKey = extractRawFileKey(fstem);
      var borehole = C.extractBorehole(sampleKey);
      if (!sampleKey || !borehole) return;
      files.push({ borehole: borehole, sampleKey: sampleKey, testType: testType, relPath: e.relPath, fileStem: fstem, entry: e });
    });
    files.sort(function (a, b) {
      return cmp(a.borehole, b.borehole) || cmp(a.testType, b.testType) || cmp(a.sampleKey, b.sampleKey) || cmp(a.relPath, b.relPath);
    });
    if (files.length === 0) throw new Error('3. Raw Data хавтсаас Tensile/UCS/Triaxial Time–Load файл олдсонгүй.');
    return files;
  }
  function tryRemoveTrailingCode(sampleKey) {
    var m = /^(\d{5}_\d{3})[A-Z]$/i.exec(sampleKey);
    return m ? m[1] : null;
  }
  /** → Map(UPPER(fileStem) → {area, testType}) */
  function mapRawFiles(samples, rawFiles) {
    var sources = new Map();
    samples.forEach(function (s) {
      if (!(s.area !== null && s.area > 0)) return;
      var key = upper(s.testType + '|' + s.sampleKey);
      var existing = sources.get(key);
      if (existing && Math.abs(existing.area - s.area) > 0.000001) throw new Error("AREA Excel-д '" + s.sampleKey + "' (" + s.testType + ') өөр өөр AREA-тай давхар байна.');
      sources.set(key, { area: s.area, testType: s.testType, fromDepth: s.fromDepth, toDepth: s.toDepth, thickness: s.thickness, lithology: s.lithology });
    });
    var result = new Map();
    rawFiles.forEach(function (f) {
      var meta = sources.get(upper(f.testType + '|' + f.sampleKey));
      if (!meta) { var base = tryRemoveTrailingCode(f.sampleKey); if (base) meta = sources.get(upper(f.testType + '|' + base)); }
      if (meta) result.set(upper(f.fileStem), meta);
    });
    return result;
  }
  function filterRawFiles(rawFiles, borehole, types) {
    return rawFiles.filter(function (f) { return upper(f.borehole) === upper(borehole) && types.indexOf(f.testType) >= 0; })
      .sort(function (a, b) { return cmp(a.testType, b.testType) || cmp(a.sampleKey, b.sampleKey) || cmp(a.relPath, b.relPath); });
  }
  function boreholesOfRaw(rawFiles) {
    var seen = new Map();
    rawFiles.forEach(function (f) { if (f.borehole && !seen.has(upper(f.borehole))) seen.set(upper(f.borehole), f.borehole); });
    return Array.from(seen.values()).sort(cmp);
  }

  // ------------------------------------------------------------ CSV
  function speedCsv(results, appliedMethod) {
    var q = function (v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'; };
    var lines = ['Sample ID,Test type,FROM,TO,THK,LITH,Source file,Data format,Calculation method,S_AREA [mm2],Duration [s],Peak time [s],Excluded initial time [s],Active intervals,Ignored non-positive intervals,Average load rate [MPa/s],Target rate [MPa/s],Minimum rate [MPa/s],Maximum rate [MPa/s],Speed status,Duration status,Overall status,Notes' + (appliedMethod ? ',Applied method' : '')];
    results.forEach(function (r) {
      var cells = [
        r.sampleId, r.testType, fmt(r.fromDepth, 6), fmt(r.toDepth, 6), fmt(r.thickness, 6), r.lithology, r.sourceFile, r.dataFormat, r.calculationMethod,
        fmt(r.area, 2), fmt(r.duration, 1, 1), fmt(r.peakTime, 1, 1), fmt(r.excludedSeconds, 1, 1),
        String(r.includedPoints), String(r.ignoredNonPositive),
        fmt(r.averageSpeed, 6, 6), fmt(r.targetSpeed, 6, 6), fmt(r.minimumSpeed, 6, 6), fmt(r.maximumSpeed, 6, 6),
        r.speedStatus, r.durationStatus, r.overallStatus, r.notes
      ];
      if (appliedMethod) cells.push(appliedMethod);
      lines.push(cells.map(q).join(','));
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
  }

  return {
    PROFILES: PROFILES, readMeasurements: readMeasurements, readAreaSamples: readAreaSamples,
    processFile: processFile, processFiles: processFiles, qaqcFolderFiles: qaqcFolderFiles,
    readFiveUndesSamples: readFiveUndesSamples, findRawFiles: findRawFiles, mapRawFiles: mapRawFiles,
    filterRawFiles: filterRawFiles, boreholesOfRaw: boreholesOfRaw, speedCsv: speedCsv,
    extractRawFileKey: extractRawFileKey, extractSampleKey: extractSampleKey, stem: stem, fileName: fileName
  };
});
