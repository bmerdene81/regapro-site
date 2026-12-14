/* RegaPro · ЭТТ · Лаборатори · «Чанарын хяналт QC/QA» → «Хурдны шалгалт» (UTS / UCS / TAT ачааллын хурд).
   Лабораторийн туршилтын үр дүн шалгагчийн (вэб/Windows V3.6) «2.Regular Samples» тооцоог хуулбарласан:
   - «TY Data» хавтсыг хөтөч дээр сонгоно (файлууд интернэтэд илгээгдэхгүй, тооцоо хөтөч дотор).
   - AREA: «0. Data entry» → 05_Tensile.xlsx (UTS), 06_UCS.xlsx (UCS), 07_Triaxial.xlsx (TAT) — SAM_ID, LAB_ID, CODE/COMB, AREA, FROM, TO, LITH.
   - Raw: «3. Raw Data» → <цооног>/<Tensile|UCS|Triaxial>/<12345_678[_X]_ten|ucs|tri>.(xls|txt|csv|xlsx|xlsm) — Time–Load мөрүүд.
   - Хурд: ΔLoad × 1000 / AREA / ΔTime; эхний хасах хугацааны (10 s) дараах оргил ачаалал хүртэлх бүх ΔTime > 0 интервалын дундаж (useIncrementalRawRate).
   - Профайл: UTS 0.02 MPa/s · 60–600 s; UCS, TAT 0.20 MPa/s · 120–900 s; хурдны хүлцэл ±10%.
   ctx: { lang, lithName, holeRank, onSample(sid), loadLib, saveBlob } */
(function () {
  'use strict';
  const PROFILES = { UTS: { t: 0.02, dmin: 60, dmax: 600 }, UCS: { t: 0.20, dmin: 120, dmax: 900 }, TAT: { t: 0.20, dmin: 120, dmax: 900 } };
  const TYPES = ['UTS', 'UCS', 'TAT'], TC = { UTS: '#e07b24', UCS: '#c0563a', TAT: '#8a5cd1' };
  const WB = [['05_TENSILE.XLSX', 'UTS'], ['06_UCS.XLSX', 'UCS'], ['07_TRIAXIAL.XLSX', 'TAT']];
  const RAW_EXT = /\.(txt|csv|xls|xlsx|xlsm)$/i;
  const LEGACY = 'legacy', INSTR = 'instr';

  const TX = {
    mn: {
      intro: 'Лабораторийн машины Time–Load файлаас UTS, UCS, TAT туршилтын ачааллын хурд, хугацааг шалгана. OneDrive-ийн «TY Data» хавтсыг сонгоно — файлууд интернэтэд илгээгдэхгүй, тооцоо энэ хөтөч дотор хийгдэнэ.',
      pick: 'TY Data хавтас сонгох', again: 'Дахин шалгах', stop: 'Зогсоох', ex: 'Эхний хасах хугацаа, s', tol: 'Хурдны хүлцэл, ±%',
      need: 'Хавтас сонгоход «0. Data entry» (05_Tensile, 06_UCS, 07_Triaxial) болон «3. Raw Data» хоёулаа байх ёстой.',
      noPicker: 'Энэ хөтөч хавтас сонгохыг дэмжихгүй байна. Chrome эсвэл Edge ашиглана уу.',
      readWb: 'AREA уншиж байна…', scan: (n) => 'Файл хайж байна… ' + n, calc: (i, n) => 'Шалгаж байна… ' + i + ' / ' + n,
      done: (n, d, w) => n + ' файл шалгасан · ' + d + ' · анхааруулга/алдаа ' + w, prof: 'UTS 0.02 MPa/s · 60–600 s | UCS, TAT 0.20 MPa/s · 120–900 s',
      eWb: (f) => '«0. Data entry» хавтаснаас ' + f + ' олдсонгүй.', eRaw: '«3. Raw Data» хавтаснаас Tensile / UCS / Triaxial файл олдсонгүй.', eDir: 'Хавтас уншиж чадсангүй: ',
      tyS: { UTS: 'UTS · суналт', UCS: 'UCS · нэг тэнхл.', TAT: 'TAT · гурван тэнхл.' },
      ty: { UTS: 'Суналтын бат бөх (UTS)', UCS: 'Нэг тэнхлэгийн шахалтын бат бөх (UCS)', TAT: 'Гурван тэнхлэгийн шахалтын бат бөх (TAT)' },
      k: { n: 'файл', ok: 'хэвийн', sp: 'хурд зөрсөн', du: 'хугацаа зөрсөн', er: 'өгөгдлийн алдаа' },
      st: { OK: 'Хэвийн', WARN: 'Анхааруулга', ERR: 'Өгөгдлийн алдаа' }, all: 'Бүгд', issues: 'Зөвхөн асуудалтай',
      sd: { test: 'Туршилт', st: 'Төлөв', holes: 'Цооног', allHoles: (n) => 'Бүх цооног (' + n + ')', nSel: (k, n) => k + ' / ' + n + ' цооног сонгосон' }, selAll: 'Бүгд', selNone: 'Арилгах',
      allTypes: 'Бүх туршилт', allHoles: 'Бүх цооног', search: 'Дээжээр хайх', rows: (n, m) => (n === m ? m + ' мөр' : n + ' / ' + m + ' мөр'), more: (n) => 'Цааш ' + n + ' мөр',
      auto: 'Лабораторийн машины raw файлаас (Time–Load) өдөр бүр автоматаар тооцоолно — шинэ файл нэмэгдэхэд дараагийн шинэчлэлтэд орно. «Хураангуй» баганууд: Data entry-ийн TIME_S, MAX_STR-аар бодсон нийт хугацаа, дундаж хурд.',
      manual: 'Хавтаснаас гараар шалгах', backAuto: '← Өдөр бүрийн үр дүн рүү буцах',
      h: { sumT: 'Хураангуй хугацаа, s', sumR: 'Хураангуй хурд, MPa/s', sid: 'Дээж', hole: 'Цооног', ty: 'Туршилт', lith: 'Литологи', file: 'Файл', sp: 'Дундаж хурд, MPa/s', lim: 'Зөвшөөрөх хурд', du: 'Хугацаа, s', pk: 'Оргил, s', n: 'Интервал', st: 'Төлөв', note: 'Тайлбар' },
      n: { area: 'AREA олдсонгүй (Data entry-д энэ дээж алга эсвэл 0).', rows: 'Хоёроос цөөн хүчинтэй мөр.', peak: (ex) => ex + ' s-ээс хойш мөр алга.', none: 'Хүчинтэй ачааллын интервал алга.',
        sp: (v, a, b) => 'Хурд ' + v + ' MPa/s нь ' + a + '–' + b + ' хязгаараас гадуур.', du: (v, a, b) => 'Хугацаа ' + v + ' s нь ' + a + '–' + b + ' s хязгаараас гадуур.', mono: 'Time багана өсөхгүй дараалалтай.', neg: (n) => n + ' сөрөг/0 интервал дундажид орсон.', ok: 'Хязгаарт багтсан.', read: 'Файл уншиж чадсангүй: ' },
      saved: 'сүүлд шалгасан үр дүн (энэ хөтөчид хадгалсан)',
      hs: 'Цооногоор', hsSub: 'файлын тоо · хэвийн · хурд зөрсөн · хугацаа зөрсөн · алдаа · медиан хурд (MPa/s); цооног дээр дарвал шүүнэ', hc: { n: 'Файл', ok: 'Хэвийн', sp: 'Хурд', du: 'Хугацаа', er: 'Алдаа', md: 'Медиан' },
      empty: 'Хавтас сонгоод шалгана уу. Сүүлийн үр дүн энэ хөтөчид хадгалагдаж, дараа нээхэд шууд харагдана.', none: 'Энэ шүүлтүүрээр мөр алга.', excel: 'Excel', file: 'speed_check'
    },
    en: {
      intro: 'Checks the loading rate and test duration of UTS, UCS and TAT tests from the lab machine Time–Load files. Pick the OneDrive «TY Data» folder — files are not sent over the internet; everything is calculated in this browser.',
      pick: 'Pick TY Data folder', again: 'Check again', stop: 'Stop', ex: 'Excluded start, s', tol: 'Rate tolerance, ±%',
      need: 'The folder must contain both «0. Data entry» (05_Tensile, 06_UCS, 07_Triaxial) and «3. Raw Data».',
      noPicker: 'This browser cannot pick folders. Please use Chrome or Edge.',
      readWb: 'Reading AREA…', scan: (n) => 'Finding files… ' + n, calc: (i, n) => 'Checking… ' + i + ' / ' + n,
      done: (n, d, w) => n + ' files checked · ' + d + ' · warnings/errors ' + w, prof: 'UTS 0.02 MPa/s · 60–600 s | UCS, TAT 0.20 MPa/s · 120–900 s',
      eWb: (f) => f + ' not found in «0. Data entry».', eRaw: 'No Tensile / UCS / Triaxial files found in «3. Raw Data».', eDir: 'Could not read the folder: ',
      tyS: { UTS: 'UTS · tensile', UCS: 'UCS · uniaxial', TAT: 'TAT · triaxial' },
      ty: { UTS: 'Tensile strength (UTS)', UCS: 'Uniaxial compressive strength (UCS)', TAT: 'Triaxial compressive strength (TAT)' },
      k: { n: 'files', ok: 'OK', sp: 'rate off', du: 'duration off', er: 'data errors' },
      st: { OK: 'OK', WARN: 'Warning', ERR: 'Data error' }, all: 'All', issues: 'Issues only',
      sd: { test: 'Test', st: 'Status', holes: 'Holes', allHoles: (n) => 'All holes (' + n + ')', nSel: (k, n) => k + ' of ' + n + ' holes selected' }, selAll: 'All', selNone: 'None',
      allTypes: 'All tests', allHoles: 'All holes', search: 'Search sample', rows: (n, m) => (n === m ? m + ' rows' : n + ' / ' + m + ' rows'), more: (n) => 'Show ' + n + ' more rows',
      auto: 'Calculated automatically every day from the lab machine raw files (Time–Load) — new files are included at the next update. «Summary» columns: total time and average rate from TIME_S and MAX_STR in Data entry.',
      manual: 'Check from a folder manually', backAuto: '← Back to the daily results',
      h: { sumT: 'Summary time, s', sumR: 'Summary rate, MPa/s', sid: 'Sample', hole: 'Hole', ty: 'Test', lith: 'Lithology', file: 'File', sp: 'Mean rate, MPa/s', lim: 'Allowed rate', du: 'Duration, s', pk: 'Peak, s', n: 'Intervals', st: 'Status', note: 'Note' },
      n: { area: 'No AREA (sample missing from Data entry, or 0).', rows: 'Fewer than two valid rows.', peak: (ex) => 'No rows after ' + ex + ' s.', none: 'No valid loading interval.',
        sp: (v, a, b) => 'Rate ' + v + ' MPa/s outside ' + a + '–' + b + '.', du: (v, a, b) => 'Duration ' + v + ' s outside ' + a + '–' + b + ' s.', mono: 'Time column is not increasing.', neg: (n) => n + ' zero/negative intervals included in the mean.', ok: 'Within limits.', read: 'Could not read the file: ' },
      saved: 'last results (kept in this browser)',
      hs: 'By hole', hsSub: 'files · OK · rate off · duration off · errors · median rate (MPa/s); click a hole to filter', hc: { n: 'Files', ok: 'OK', sp: 'Rate', du: 'Dur.', er: 'Err.', md: 'Median' },
      empty: 'Pick the folder to run the check. The last results are kept in this browser and show next time.', none: 'No rows with these filters.', excel: 'Excel', file: 'speed_check'
    }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const up = (s) => String(s == null ? '' : s).toUpperCase();
  const f = (v, d) => (v == null || !Number.isFinite(v) ? '–' : (+v).toFixed(d));

  // ---------- Тоо унших (.NET double.TryParse InvariantCulture → ',' → '.') ----------
  const INV = /^[+-]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/, PLAIN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
  function pnum(v) {
    if (v == null) return null; if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    const t = String(v).trim(); if (!t) return null;
    if (INV.test(t)) return Number(t.replace(/,/g, ''));
    const s = t.replace(/,/g, '.'); return PLAIN.test(s) ? Number(s) : null;
  }

  // ---------- Time–Load файл ----------
  function decode(bytes) {
    let label = 'utf-8', off = 0;
    if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) off = 3;
    else if (bytes[0] === 0xFF && bytes[1] === 0xFE) { label = 'utf-16le'; off = 2; } else if (bytes[0] === 0xFE && bytes[1] === 0xFF) { label = 'utf-16be'; off = 2; }
    const text = new TextDecoder(label).decode(bytes.subarray(off)); if (!text) return [];
    const lines = text.split(/\r\n|\n|\r/); if (/(?:\r\n|\n|\r)$/.test(text)) lines.pop(); return lines;
  }
  const hws = (v) => up(String(v).trim()).replace(/\s+/g, '');
  const isLoad = (v) => v.indexOf('LOAD') === 0 && v.indexOf('KN') >= 0;
  const isTimeS = (v) => v.indexOf('TIME') === 0 && (v.indexOf('[S') >= 0 || v.indexOf('(S') >= 0 || v.indexOf('SECOND') >= 0);
  const isTimeMin = (v) => v.indexOf('TIME') === 0 && v.indexOf('MIN') >= 0;
  function cells(line) { if (line.indexOf('\t') >= 0) return line.split('\t'); const c = (line.match(/,/g) || []).length, s = (line.match(/;/g) || []).length; return line.split(s > c ? ';' : ','); }
  function readText(lines) {
    let hi = lines.findIndex((l) => { const x = l.toLowerCase(); return x.indexOf('load') >= 0 && x.indexOf('time') >= 0; });
    if (hi >= 0) {
      const H = cells(lines[hi]).map(hws), li = H.findIndex(isLoad), ti = H.findIndex(isTimeS);
      if (li < 0 || ti < 0) throw new Error('Load [kN] / Time [s]');
      const rows = [];
      for (let i = hi + 1; i < lines.length; i++) { if (!lines[i].trim()) continue; const c = cells(lines[i]); if (c.length <= Math.max(li, ti)) continue; const L = pnum(c[li]), T = pnum(c[ti]); if (L != null && T != null) rows.push({ load: L, time: T }); }
      return { rows, fmt: LEGACY };
    }
    hi = lines.findIndex((l) => { const x = l.toLowerCase(); return x.indexOf('(min)') >= 0 && x.indexOf('kn') >= 0; });
    if (hi >= 0) {
      const U = cells(lines[hi]).map((v) => v.trim().toLowerCase()), ti = U.indexOf('(min)'), li = U.indexOf('kn');
      if (ti < 0 || li < 0) throw new Error('(min) / kN');
      const rows = [];
      for (let i = hi + 1; i < lines.length; i++) { if (!lines[i].trim()) continue; const c = cells(lines[i]); if (c.length <= Math.max(li, ti)) continue; const L = pnum(c[li]), M = pnum(c[ti]); if (L != null && M != null) rows.push({ load: L, time: M * 60 }); }
      return { rows, fmt: INSTR };
    }
    throw new Error('Load [kN] / Time [s] | (min) / kN');
  }
  // ExcelJS → [{ cells: [{ col, value }], map }] (хуудас бүр)
  const xv = (v) => { if (v == null) return ''; if (v instanceof Date) return v.toISOString(); if (typeof v === 'object') { if (v.result != null) return String(v.result); if (v.richText) return v.richText.map((r) => r.text).join(''); if (v.text != null) return String(v.text); return ''; } return String(v); };
  function wbRows(wb) {
    return wb.worksheets.map((ws) => { const out = []; ws.eachRow({ includeEmpty: false }, (row) => { const cs = [], map = {}; row.eachCell({ includeEmpty: false }, (c, n) => { const v = xv(c.value); if (v === '') return; cs.push({ col: n, value: v }); map[n] = v; }); out.push({ cells: cs, map }); }); return out; });
  }
  function readXl(sheets) {
    for (const sh of sheets) {
      const packed = sh.map((r) => (r.cells.length === 1 ? r.cells[0].value : ''));
      if (packed.some((l) => l.indexOf('\t') >= 0)) { try { const p = readText(packed); if (p.rows.length) return p; } catch (e) { /* дараагийн арга */ } }
      for (let h = 0; h < sh.length; h++) {
        const cs = sh[h].cells.slice().sort((a, b) => a.col - b.col);
        let lc = (cs.find((c) => isLoad(hws(c.value))) || cs.find((c) => hws(c.value).indexOf('LOAD') === 0) || {}).col;
        let tc = (cs.find((c) => isTimeS(hws(c.value)) || isTimeMin(hws(c.value))) || cs.find((c) => hws(c.value).indexOf('TIME') === 0) || {}).col;
        let mins = false; for (let r = h; r < Math.min(sh.length, h + 8); r++) { const v = tc && sh[r].map[tc]; if (v && hws(v).indexOf('MIN') >= 0) { mins = true; break; } }
        if ((!lc || !tc) && h + 1 < sh.length) {
          const u = sh[h + 1].cells, ut = (u.find((c) => hws(c.value).indexOf('MIN') >= 0) || {}).col, ul = (u.find((c) => hws(c.value) === 'KN') || {}).col;
          if (ut && ul) { tc = ut; lc = ul; mins = true; }
        }
        if (!lc || !tc) continue;
        const rows = [];
        for (let r = h + 1; r < sh.length; r++) { const L = pnum(sh[r].map[lc]), T = pnum(sh[r].map[tc]); if (L != null && T != null) rows.push({ load: L, time: mins ? T * 60 : T }); }
        if (rows.length) return { rows, fmt: mins ? INSTR : LEGACY };
      }
    }
    throw new Error('Excel: Load / Time');
  }

  // ---------- Дээжийн түлхүүр (шалгагчтай ижил) ----------
  function sampleKey(v) { const m = /(\d{5})(?:[-_]?GT)?[-_](\d{1,4})([A-Za-z]?)/i.exec(v || ''); return m ? m[1] + '_' + String(+m[2]).padStart(3, '0') : up(String(v || '').replace(/[^A-Za-z0-9]/g, '')); }
  // «_triax» дагаварыг шалгагч танихгүй байсан — нэмсэн
  function rawKey(stem) { const m = /(\d{5})_(\d{1,4})(?:_?([A-Za-z]))?(?:_(?:TEN|UCS|TRIAX|TRI))?$/i.exec(stem || ''); return m ? m[1] + '_' + String(+m[2]).padStart(3, '0') + (m[3] ? up(m[3]) : '') : sampleKey(stem || ''); }
  const rawType = (p) => { const v = up(p); return v.indexOf('TENSILE') >= 0 ? 'UTS' : v.indexOf('TRIAX') >= 0 ? 'TAT' : v.indexOf('UCS') >= 0 || v.indexOf('USC') >= 0 ? 'UCS' : ''; };
  const holeOf = (sid) => { const m = /^([A-Z]+)[_-]?(?:GTE[_-])?(\d{5})/i.exec(String(sid || '')); return m ? up(m[1]) + '_' + m[2] : ''; };

  // AREA: 05/06/07 Excel → Map(type|key → meta)
  function readAreas(sheetsByType) {
    const out = new Map();
    sheetsByType.forEach(([type, sheets]) => sheets.forEach((sh) => {
      for (let h = 0; h < sh.length; h++) {
        const col = (n) => (sh[h].cells.find((c) => up(String(c.value).trim()).replace(/ /g, '') === n) || {}).col;
        const ic = col('SAM_ID'), ac = col('AREA'); if (!ic || !ac) continue;
        const lc = col('LAB_ID'), cc = col('CODE'), bc = col('COMB'), fc = col('FROM'), tc = col('TO'), lic = col('LITH');
        for (let r = h + 1; r < sh.length; r++) {
          const R = sh[r].map, sid = String(R[ic] || '').trim(); if (!sid) continue;
          const area = pnum(R[ac]); if (!(area > 0)) continue;
          let code = cc ? up(String(R[cc] || '').trim()) : ''; if (!/^[A-Z]$/.test(code)) { const m = /([A-Za-z])$/.exec(bc ? String(R[bc] || '') : ''); code = m ? up(m[1]) : ''; }
          const lab = lc ? String(R[lc] || '').trim() : '';
          const key = lab ? rawKey(code && !/[A-Za-z]$/.test(lab) ? lab + code : lab) : sampleKey(sid) + code;
          const k = type + '|' + up(key);
          if (!out.has(k)) out.set(k, { area, sid, lab, fr: pnum(R[fc]), to: pnum(R[tc]), lith: lic ? up(String(R[lic] || '').trim()) : '' });
        }
        break;
      }
    }));
    return out;
  }

  // ---------- Нэг файл ----------
  function check(file, series, meta, o, T) {
    const prof = PROFILES[file.type], min = prof.t * (1 - o.tol / 100), max = prof.t * (1 + o.tol / 100), ex = o.ex;
    const base = { sid: meta ? meta.sid : file.key, key: file.key, hole: meta ? holeOf(meta.sid) : holeOf(file.path.split('/')[0]) || file.path.split('/')[0], type: file.type, file: file.path, lith: meta ? meta.lith : '', fr: meta ? meta.fr : null,
      area: meta ? meta.area : null, min, max, sp: null, du: null, pk: null, n: 0, st: 'ERR', spOk: false, duOk: false, note: '' };
    if (!meta) return Object.assign(base, { note: T.n.area });
    const rows = series.rows; if (rows.length < 2) return Object.assign(base, { note: T.n.rows });
    const du = rows[rows.length - 1].time; base.du = du;
    let pk = -1; rows.forEach((r, i) => { if (r.time > ex && (pk < 0 || r.load > rows[pk].load)) pk = i; });
    if (pk < 0) return Object.assign(base, { note: T.n.peak(ex) });
    base.pk = rows[pk].time;
    const rates = []; let neg = 0;
    for (let i = 1; i <= pk; i++) {
      const p = rows[i - 1], c = rows[i]; if (p.time <= ex || c.time <= ex) continue;
      const dt = c.time - p.time; if (dt <= 0) continue;
      const r = (c.load - p.load) / dt * 1000 / meta.area; rates.push(r); if (r <= 0) neg++;
    }
    if (!rates.length) return Object.assign(base, { note: T.n.none });
    const sp = rates.reduce((a, b) => a + b, 0) / rates.length, spOk = sp >= min && sp <= max, duOk = du >= prof.dmin && du <= prof.dmax, msg = [];
    if (!spOk) msg.push(T.n.sp(f(sp, 4), f(min, 3), f(max, 3)));
    if (!duOk) msg.push(T.n.du(f(du, 1), prof.dmin, prof.dmax));
    for (let i = 1; i < rows.length; i++) if (rows[i].time <= rows[i - 1].time) { msg.push(T.n.mono); break; }
    if (neg) msg.push(T.n.neg(neg));
    return Object.assign(base, { sp, n: rates.length, spOk, duOk, st: spOk && duOk ? 'OK' : 'WARN', note: msg.length ? msg.join(' ') : T.n.ok });
  }

  // ---------- Хавтас ----------
  async function walk(dir, path, depth, out, tick, stop) {
    for await (const [name, h] of dir.entries()) {
      if (stop()) return;
      if (h.kind === 'directory') { if (depth < 6) await walk(h, path.concat(name), depth + 1, out, tick, stop); }
      else out.push({ h, path: path.concat(name).join('/'), name });
      if (out.length % 200 === 0) tick(out.length);
    }
  }
  const fileOf = (e) => (e.file ? Promise.resolve(e.file) : e.h.getFile());

  async function run(entries, o, T, ctx, prog) {
    const top = (p) => up(p.split('/')[0]), inDE = (e) => e.path.split('/').some((s) => /^0\.\s*DATA\s*ENTRY$/i.test(s.trim())), inRaw = (e) => e.path.split('/').some((s) => /^3\.\s*RAW\s*DATA$/i.test(s.trim()));
    // AREA
    prog(T.readWb);
    await ctx.loadLib('exceljs');
    const sheets = [];
    for (const [fn, type] of WB) {
      const e = entries.find((x) => up(x.name) === fn && inDE(x)) || entries.find((x) => up(x.name) === fn);
      if (!e) throw new Error(T.eWb(fn));
      const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await (await fileOf(e)).arrayBuffer());
      sheets.push([type, wbRows(wb)]);
    }
    const areas = readAreas(sheets);
    // Raw файлууд
    let raw = entries.filter((e) => RAW_EXT.test(e.name) && (inRaw(e) || !entries.some(inRaw)) && !inDE(e)).map((e) => {
      const rel = inRaw(e) ? e.path.split('/').slice(e.path.split('/').findIndex((s) => /^3\.\s*RAW\s*DATA$/i.test(s.trim())) + 1).join('/') : e.path;
      const type = rawType(rel), stem = e.name.replace(/\.[^.]+$/, '');
      return { e, path: rel, type, stem, key: rawKey(stem) };
    }).filter((x) => x.type && /\d{5}_\d/.test(x.key));
    if (!raw.length) throw new Error(T.eRaw);
    raw.sort((a, b) => a.path.localeCompare(b.path));
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      if (ST.stop) break;
      const r = raw[i];
      let meta = areas.get(r.type + '|' + up(r.key)); if (!meta) { const m = /^(\d{5}_\d{3})[A-Z]$/i.exec(r.key); if (m) meta = areas.get(r.type + '|' + up(m[1])); }
      try {
        const file = await fileOf(r.e), ext = r.e.name.split('.').pop().toLowerCase();
        let series;
        if (ext === 'xlsx' || ext === 'xlsm') { const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); series = readXl(wbRows(wb)); }
        else series = readText(decode(new Uint8Array(await file.arrayBuffer())));
        out.push(check(r, series, meta, o, T));
      } catch (err) {
        out.push(Object.assign(check(r, { rows: [] }, meta, o, T), { st: 'ERR', note: T.n.read + (err && err.message ? err.message : err) }));
      }
      if (i % 25 === 0) { prog(T.calc(i + 1, raw.length)); await new Promise((res) => setTimeout(res, 0)); }
    }
    return out;
  }

  // ---------- Өдөр бүрийн автомат тооцоо (Lab_Speed хүснэгт) → үр дүн; тайлбарыг одоогийн хэлээр үүсгэнэ ----------
  function noteOf(x, T) {
    if (x.err === 'area') return T.n.area; if (x.err === 'rows') return T.n.rows; if (x.err === 'peak') return T.n.peak(10);
    if (x.err === 'none') return T.n.none; if (x.err === 'read') return T.n.read.replace(/[:\s]+$/, '');
    const m = [];
    if (!x.spOk) m.push(T.n.sp(f(x.sp, 4), f(x.min, 3), f(x.max, 3)));
    if (!x.duOk) m.push(T.n.du(f(x.du, 1), PROFILES[x.type].dmin, PROFILES[x.type].dmax));
    if (x.mono) m.push(T.n.mono); if (x.neg) m.push(T.n.neg(x.neg));
    return m.length ? m.join(' ') : T.n.ok;
  }
  function fromTable(rows, T) {
    let at = 0;
    const res = rows.map((a) => {
      if (a.checked_at > at) at = a.checked_at;
      const x = { sid: a.sample_id || a.lab_key || '', key: a.lab_key || '', hole: a.hole_id || '', type: a.test, file: a.file || '', lith: a.lith || '', fr: a.from_m, area: a.area,
        sp: a.rate, min: a.rate_min, max: a.rate_max, du: a.dur_s, pk: a.peak_s, n: a.n_int || 0, st: a.status || 'ERR', spOk: !!a.sp_ok, duOk: !!a.du_ok,
        err: a.err || '', mono: !!a.mono, neg: a.neg || 0, sumT: a.sum_time_s, sumR: a.sum_time_s > 0 && a.sum_max_str != null ? a.sum_max_str / a.sum_time_s : null };
      x.note = noteOf(x, T); return x;
    }).filter((x) => PROFILES[x.type]);
    const d = at ? new Date(at) : null, p2 = (n) => String(n).padStart(2, '0');
    return { res, at: d ? d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : '' };
  }

  // ---------- Сүүлийн үр дүнг энэ хөтөчид хадгална (IndexedDB) — хуудсаа дахин нээхэд жагсаалт шууд харагдана ----------
  const DB = 'ett-speed', OS = 'runs';
  function idb(mode, val) {
    return new Promise((res, rej) => {
      try {
        const rq = indexedDB.open(DB, 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore(OS);
        rq.onerror = () => rej(rq.error);
        rq.onsuccess = () => { const tx = rq.result.transaction(OS, mode === 'get' ? 'readonly' : 'readwrite'), st = tx.objectStore(OS), r = mode === 'get' ? st.get('last') : st.put(val, 'last'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); };
      } catch (e) { rej(e); }
    });
  }

  // ---------- Төлөв, дэлгэц ----------
  const ST = { res: null, loaded: false, msg: '', err: '', busy: false, stop: false, at: '', ex: 10, tol: 10, ty: '', st: '', hole: '', q: '', lim: 200, root: null, ctx: null };

  async function pickAndRun() {
    const T = TX[ST.ctx.lang === 'en' ? 'en' : 'mn'];
    let entries = null;
    try {
      if (window.showDirectoryPicker) {
        const dir = await window.showDirectoryPicker({ id: 'ett-ty-data', mode: 'read' });
        ST.busy = true; ST.stop = false; ST.err = ''; draw();
        entries = []; await walk(dir, [], 0, entries, (n) => setMsg(T.scan(n)), () => ST.stop);
      } else {
        const inp = ST.root.querySelector('[data-sxin]'); if (!inp) throw new Error(T.noPicker); inp.click(); return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; ST.busy = false; ST.err = T.eDir + (e && e.message ? e.message : e); draw(); return; }
    await runEntries(entries);
  }
  async function runEntries(entries) {
    const T = TX[ST.ctx.lang === 'en' ? 'en' : 'mn'];
    ST.busy = true; ST.stop = false; ST.err = ''; draw();
    try {
      const o = { ex: ST.ex, tol: ST.tol };
      ST.res = await run(entries, o, T, ST.ctx, setMsg);
      const d = new Date(), p2 = (n) => String(n).padStart(2, '0'); ST.at = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
      try { await idb('put', { at: ST.at, ex: ST.ex, tol: ST.tol, res: ST.res }); } catch (e) { /* хадгалж чадахгүй бол зөвхөн энэ удаа харагдана */ }
    } catch (e) { ST.err = (e && e.message) || String(e); }
    ST.busy = false; ST.msg = ''; ST.saved = false; draw();
  }
  function setMsg(m) { ST.msg = m; const el = ST.root && ST.root.querySelector('.vx-prog'); if (el) el.textContent = m; }
  function draw() { if (ST.root && ST.root.isConnected) render(ST.root, ST.ctx); }

  function render(root, ctx) {
    ST.root = root; ST.ctx = ctx;
    const useTable = Array.isArray(ctx.speedRows) && ctx.speedRows.length && !ST.manual;
    if (useTable) {
      const k = ctx.speedRows.length + '|' + ctx.lang + '|' + (ctx.speedStamp || 0);
      if (ST.tKey !== k) { const r = fromTable(ctx.speedRows, TX[ctx.lang === 'en' ? 'en' : 'mn']); ST.res = r.res; ST.at = r.at; ST.tKey = k; ST.saved = false; }
      ST.loaded = true;
    }
    if (!ST.loaded) {
      ST.loaded = true;
      idb('get').then((v) => { if (v && v.res && !ST.res && !ST.busy) { ST.res = v.res; ST.at = v.at; ST.ex = v.ex; ST.tol = v.tol; ST.saved = true; draw(); } }).catch(() => {});
    }
    const T = TX[ctx.lang === 'en' ? 'en' : 'mn'];
    const head = useTable
      ? '<div class="card vx-head"><p>' + esc(T.auto) + '</p><div class="vx-row"><span class="qx-mute">' + esc(T.prof) + '</span>'
        + (ctx.admin ? '<span class="qx-fill"></span><button type="button" class="wtg" data-sxman>' + esc(T.manual) + '</button>' : '') + '</div></div>'
      : '<div class="card vx-head"><p>' + esc(T.intro) + '</p><div class="vx-row">'
      + '<button type="button" class="btn primary" data-sxpick' + (ST.busy ? ' disabled' : '') + '>' + esc(ST.res ? T.again : T.pick) + '</button>'
      + (ST.busy ? '<button type="button" class="btn" data-sxstop>' + esc(T.stop) + '</button>' : '')
      + '<label>' + esc(T.ex) + ' <input type="number" min="0" max="600" step="1" data-sxex value="' + ST.ex + '"' + (ST.busy ? ' disabled' : '') + '></label>'
      + '<label>' + esc(T.tol) + ' <input type="number" min="0" max="50" step="1" data-sxtol value="' + ST.tol + '"' + (ST.busy ? ' disabled' : '') + '></label>'
      + '<span class="qx-mute">' + esc(T.prof) + '</span>'
      + '<input type="file" data-sxin webkitdirectory multiple hidden></div>'
      + '<p class="qx-mute vx-need">' + esc(T.need) + '</p>'
      + (ST.busy ? '<p class="vx-prog">' + esc(ST.msg) + '</p>' : '') + (ST.err ? '<p class="sierr vx-err">' + esc(ST.err) + '</p>' : '')
      + (Array.isArray(ctx.speedRows) && ctx.speedRows.length ? '<p><button type="button" class="wtg" data-sxauto>' + esc(T.backAuto) + '</button></p>' : '') + '</div>';
    if (!ST.res) { root.innerHTML = head + (ST.busy ? '' : '<p class="hint2 qx-empty">' + esc(T.empty) + '</p>'); wire(root); return; }

    const all = ST.res, holes = [...new Set(all.map((x) => x.hole).filter(Boolean))].sort((a, b) => ctx.holeRank(a) - ctx.holeRank(b) || a.localeCompare(b));
    const SD = window.QCX.side;
    if (ST.holes) ST.holes = new Set([...ST.holes].filter((h) => holes.includes(h)));
    const q = ST.q.trim().toUpperCase();
    const pre = all.filter((x) => !q || up(x.sid).includes(q) || up(x.file).includes(q));
    const base = pre.filter((x) => SD.has(ST.holes, x.hole));
    const tyOk = (x) => SD.has(ST.tys, x.type);
    const stOk = (x, s) => !s || (s === 'issues' ? x.st !== 'OK' : s === 'sp' ? x.st !== 'ERR' && !x.spOk : s === 'du' ? x.st !== 'ERR' && !x.duOk : x.st === s);
    const list = base.filter((x) => tyOk(x) && stOk(x, ST.st))
      .sort((a, b) => ({ ERR: 0, WARN: 1, OK: 2 }[a.st] - { ERR: 0, WARN: 1, OK: 2 }[b.st]) || ctx.holeRank(a.hole) - ctx.holeRank(b.hole) || a.hole.localeCompare(b.hole) || TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || a.file.localeCompare(b.file));
    const cards = TYPES.map((ty) => {
      const xs = base.filter((x) => x.type === ty), c = (fn) => xs.filter(fn).length, on = ST.tys && ST.tys.size === 1 && ST.tys.has(ty) ? ' on' : '';
      return '<button type="button" class="card qx-card' + on + '" data-sxty="' + ty + '" style="--c:' + TC[ty] + '"><span class="qx-t">' + esc(T.ty[ty]) + '</span>'
        + '<span class="qx-d">' + PROFILES[ty].t.toFixed(2) + ' MPa/s ±' + ST.tol + '% · ' + PROFILES[ty].dmin + '–' + PROFILES[ty].dmax + ' s</span>'
        + '<span class="qx-v">' + xs.length + ' <small>' + esc(T.k.n) + '</small></span><span class="qx-subs vx-subs">'
        + [['g', T.k.ok, c((x) => x.st === 'OK')], ['o', T.k.sp, c((x) => x.st !== 'ERR' && !x.spOk)], ['w', T.k.du, c((x) => x.st !== 'ERR' && !x.duOk)], ['p', T.k.er, c((x) => x.st === 'ERR')]]
          .map(([k, l, n]) => '<span class="qx-s ' + k + (n ? '' : ' z') + '"><b>' + n + '</b>' + esc(l) + '</span>').join('') + '</span></button>';
    }).join('');
    const side = '<aside class="qf-side">'
      + SD.group(T.sd.test, SD.checks(TYPES.map((ty) => [ty, T.tyS[ty], base.filter((x) => x.type === ty && stOk(x, ST.st)).length, TC[ty]]), 'data-sxtc', ST.tys), SD.allNone('data-sxta', T))
      + SD.group(T.sd.st, SD.radio([['', T.all], ['issues', T.issues], ['sp', T.h.sp.split(',')[0]], ['du', T.h.du.split(',')[0]], ['ERR', T.st.ERR]].map(([v, l]) => [v, l, base.filter((x) => tyOk(x) && stOk(x, v)).length]), 'data-sxst', ST.st))
      + SD.group(T.sd.holes, SD.dropdown('v', esc(!ST.holes ? T.sd.allHoles(holes.length) : ST.holes.size === 1 ? [...ST.holes][0] : T.sd.nSel(ST.holes.size, holes.length)), SD.checks(holes.map((h) => [h, h, pre.filter((x) => x.hole === h && tyOk(x) && stOk(x, ST.st)).length]).sort((a, b) => (b[2] ? 1 : 0) - (a[2] ? 1 : 0)), 'data-sxhc', ST.holes), (window.QCX.state.dd || {}).v), SD.allNone('data-sxha', T))
      + '</aside>';
    ST.holesAll = holes;
    const tools = '<div class="qx-tools"><span class="qx-fill"></span>'
      + '<input type="search" data-sxq placeholder="' + esc(T.search) + '" value="' + esc(ST.q) + '"><button type="button" class="btn" data-sxxl><span aria-hidden="true">⤓</span> ' + esc(T.excel) + '</button></div>';
    const chip = (x) => '<span class="qx-chip ' + (x.st === 'OK' ? 'ok' : x.st === 'WARN' ? 'still' : 'short') + '">' + esc(T.st[x.st]) + '</span>';
    const lith = (l) => (l ? '<b>' + esc(l) + '</b>' + (ctx.lithName(l) ? ' <span class="qx-mute">' + esc(ctx.lithName(l)) + '</span>' : '') : '<span class="qx-mute">–</span>');
    const show = list.slice(0, ST.lim), hasSum = all.some((x) => x.sumT != null);
    const body = show.map((x) => '<tr><td>' + (x.st === 'ERR' && !x.area ? esc(x.sid) : '<button type="button" class="linkbtn qx-sid" data-sxsid="' + esc(x.sid) + '">' + esc(x.sid) + '</button>') + '</td>'
      + '<td class="hole">' + esc(x.hole) + '</td><td><span class="qx-rd" style="--c:' + TC[x.type] + '"></span>' + esc(x.type) + '</td><td>' + lith(x.lith) + '</td>'
      + '<td class="num' + (x.st !== 'ERR' && !x.spOk ? ' qx-bad' : '') + '">' + f(x.sp, 4) + '</td><td class="num">' + f(x.min, 3) + '–' + f(x.max, 3) + '</td>'
      + '<td class="num' + (x.st !== 'ERR' && !x.duOk ? ' qx-bad' : '') + '">' + f(x.du, 1) + '</td><td class="num">' + f(x.pk, 1) + '</td><td class="num">' + (x.n || '–') + '</td>'
      + (hasSum ? '<td class="num vx-sum">' + f(x.sumT, 0) + '</td><td class="num vx-sum' + (x.sumR != null && (x.sumR < x.min || x.sumR > x.max) ? ' qx-bad' : '') + '">' + f(x.sumR, 4) + '</td>' : '')
      + '<td>' + chip(x) + '</td><td class="vx-note" title="' + esc(x.file) + '">' + esc(x.note) + '</td></tr>').join('');
    const H = T.h, th = (s, n) => '<th' + (n ? ' class="num"' : '') + '>' + esc(s) + '</th>';
    const tbl = list.length ? '<div class="tblwrap qx-tbl"><table class="tbl"><thead><tr>' + th(H.sid) + th(H.hole) + th(H.ty) + th(H.lith) + th(H.sp, 1) + th(H.lim, 1) + th(H.du, 1) + th(H.pk, 1) + th(H.n, 1) + (hasSum ? th(H.sumT, 1) + th(H.sumR, 1) : '') + th(H.st) + th(H.note) + '</tr></thead><tbody>' + body + '</tbody></table></div>'
      + (list.length > show.length ? '<button type="button" class="wtg qx-more" data-sxmore>' + esc(T.more(Math.min(200, list.length - show.length))) + '</button>' : '') : '<p class="hint2 qx-empty">' + esc(T.none) + '</p>';
    const warn = all.filter((x) => x.st !== 'OK').length;
    // Цооног × туршилт хураангуй: файл · хэвийн · хурд · хугацаа · алдаа · дундаж хурд
    const hc = (xs) => { const ok = xs.filter((x) => x.st === 'OK').length, sp = xs.filter((x) => x.st !== 'ERR' && !x.spOk).length, du = xs.filter((x) => x.st !== 'ERR' && !x.duOk).length, er = xs.filter((x) => x.st === 'ERR').length, v = xs.map((x) => x.sp).filter((x) => x != null).sort((a, b) => a - b);
      return xs.length ? '<td class="num">' + xs.length + '</td><td class="num vx-g">' + ok + '</td><td class="num' + (sp ? ' vx-o' : '') + '">' + sp + '</td><td class="num' + (du ? ' vx-w' : '') + '">' + du + '</td><td class="num' + (er ? ' vx-p' : '') + '">' + er + '</td><td class="num">' + (v.length ? f(v[v.length >> 1], 3) : '–') + '</td>' : '<td class="num qx-mute" colspan="6">–</td>'; };
    const hb = base.filter(tyOk), tys = TYPES.filter((ty) => SD.has(ST.tys, ty));
    const hsum = '<div class="card mt vx-hs"><h3>' + esc(T.hs) + ' <small>' + esc(T.hsSub) + '</small></h3><div class="tblwrap"><table class="tbl"><thead><tr><th rowspan="2">' + esc(T.h.hole) + '</th>'
      + tys.map((ty) => '<th colspan="6" class="vx-ty" style="--c:' + TC[ty] + '">' + esc(T.ty[ty]) + '</th>').join('') + '</tr><tr>'
      + tys.map(() => '<th class="num">' + esc(T.hc.n) + '</th><th class="num">' + esc(T.hc.ok) + '</th><th class="num">' + esc(T.hc.sp) + '</th><th class="num">' + esc(T.hc.du) + '</th><th class="num">' + esc(T.hc.er) + '</th><th class="num">' + esc(T.hc.md) + '</th>').join('') + '</tr></thead><tbody>'
      + holes.filter((h) => hb.some((x) => x.hole === h)).map((h) => '<tr><td class="hole"><button type="button" class="linkbtn" data-sxhole="' + esc(h) + '">' + esc(h) + '</button></td>' + tys.map((ty) => hc(hb.filter((x) => x.hole === h && x.type === ty))).join('') + '</tr>').join('')
      + '</tbody></table></div></div>';
    root.innerHTML = '<div class="qf">' + side + '<div class="qf-main">' + head + '<p class="qx-mute vx-done">' + esc(T.done(all.length, ST.at, warn)) + (ST.saved ? ' · ' + esc(T.saved) : '') + '</p><div class="qx-cards vx-cards">' + cards + '</div>' + hsum + '<div class="card mt">' + tools + '<p class="qx-cnt">' + esc(T.rows(list.length, all.length)) + '</p>' + tbl + '</div></div></div>';
    wire(root);
  }

  function wire(root) {
    if (root.__sx) return; root.__sx = true;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-sxpick')) pickAndRun();
      else if (b.hasAttribute('data-sxstop')) ST.stop = true;
      else if (b.hasAttribute('data-sxty')) { const t = b.dataset.sxty; ST.tys = ST.tys && ST.tys.size === 1 && ST.tys.has(t) ? null : new Set([t]); ST.lim = 200; draw(); }
      else if (b.hasAttribute('data-sxtc')) { ST.tys = window.QCX.side.toggle(ST.tys, b.dataset.sxtc, TYPES); ST.lim = 200; draw(); }
      else if (b.hasAttribute('data-sxta')) { ST.tys = window.QCX.side.pick(b.dataset.sxta); ST.lim = 200; draw(); }
      else if (b.hasAttribute('data-sxhc')) { ST.holes = window.QCX.side.toggle(ST.holes, b.dataset.sxhc, ST.holesAll || []); ST.lim = 200; draw(); }
      else if (b.hasAttribute('data-sxha')) { ST.holes = window.QCX.side.pick(b.dataset.sxha); ST.lim = 200; draw(); }
      else if (b.hasAttribute('data-sxst')) { ST.st = b.dataset.sxst; ST.lim = 200; draw(); }
      else if (b.hasAttribute('data-sxmore')) { ST.lim += 200; draw(); }
      else if (b.hasAttribute('data-sxsid')) ST.ctx.onSample(b.dataset.sxsid);
      else if (b.hasAttribute('data-sxman')) { ST.manual = true; ST.res = null; ST.tKey = ''; draw(); }
      else if (b.hasAttribute('data-sxauto')) { ST.manual = false; ST.tKey = ''; draw(); }
      else if (b.hasAttribute('data-sxhole')) { const h = b.dataset.sxhole; ST.holes = ST.holes && ST.holes.size === 1 && ST.holes.has(h) ? null : new Set([h]); ST.lim = 200; draw(); }
      else if (b.hasAttribute('data-sxxl')) exportXl(b);
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (t.hasAttribute('data-sxex')) { const v = +t.value; if (v >= 0) ST.ex = v; }
      else if (t.hasAttribute('data-sxtol')) { const v = +t.value; if (v >= 0) ST.tol = v; }
      else if (t.hasAttribute('data-sxin')) {
        const fs = Array.from(t.files || []); t.value = '';
        if (fs.length) runEntries(fs.map((file) => ({ file, name: file.name, path: (file.webkitRelativePath || file.name).split('/').slice(1).join('/') || file.name })));
      }
    });
    root.addEventListener('input', (e) => {
      if (e.target.hasAttribute('data-sxq')) { ST.q = e.target.value; ST.lim = 200; const pos = e.target.selectionStart; draw(); const i = root.querySelector('[data-sxq]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { /* */ } } }
    });
  }

  async function exportXl(btn) {
    const ctx = ST.ctx, T = TX[ctx.lang === 'en' ? 'en' : 'mn'], H = T.h, list = ST.res || [];
    if (!list.length) return;
    btn.disabled = true;
    try {
      await ctx.loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet('SPEED', { views: [{ state: 'frozen', ySplit: 1 }] });
      const head = [H.sid, H.hole, H.ty, 'FROM', H.lith, 'AREA, mm²', H.sp, 'MIN', 'MAX', H.du, H.pk, H.n, H.st, H.note, H.file];
      ws.addRow(head).font = { bold: true };
      list.forEach((x) => ws.addRow([x.sid, x.hole, x.type, x.fr, x.lith || null, x.area, x.sp == null ? null : +x.sp.toFixed(6), +x.min.toFixed(4), +x.max.toFixed(4), x.du == null ? null : +x.du.toFixed(1), x.pk == null ? null : +x.pk.toFixed(1), x.n || null, T.st[x.st], x.note, x.file]));
      ws.columns.forEach((c, i) => { c.width = [24, 14, 7, 9, 8, 11, 14, 9, 9, 11, 10, 10, 16, 50, 40][i] || 12; });
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: head.length } };
      ctx.saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), T.file + '_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    } catch (e) { alert(String(e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }

  window.SPEEDX = { render, _: { readText, decode, readAreas, wbRows, readXl, rawKey, check, run, PROFILES }, state: ST };
})();
