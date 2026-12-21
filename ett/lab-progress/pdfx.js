/* RegaPro · ЭТТ · Лаборатори · «Тайлан (PDF)» (2026-12-21)
   Туршилт хийгдсэн дээж бүрийн (Нэгдсэн хүснэгт) PDF тайлан бүрэн гарсан эсэхийг цооног × туршилт, дээж бүрээр харуулна.
   Утгын алдааны шалгалт энд биш — дараа «Өгөгдлийн чанар» руу (хэрэглэгчийн шийдвэр 2026-12-21).
   Админ «PDF тайлан шинэчлэх» → компьютер дээрх хавтсыг хөтөч (Chrome/Edge) шууд уншиж (File System Access),
   pdf.js-ээр хуудас бүрийн текстээс дээжийн дугаар, үр дүнг задлаад (pdfcore.js) Lab_Reports хүснэгтэд бичнэ.
   PDF файл сайт руу хуулагдахгүй. Өөрчлөгдөөгүй файлыг (нэр + хэмжээ + огноо) дахин уншихгүй.
   ctx: { api, url, admin, lang, idb(op,val,key), tested() → Нэгдсэн хүснэгтийн мөрүүд {lab,k,sid,hole,fr,to}, sumState() → {st,err}, onSample(sid), odBase } */
(function () {
  'use strict';
  const TESTS = ['bts', 'ucs', 'tri', 'dsh', 'slk', 'msn'];
  const DIR2T = [[/tensile/i, 'bts'], [/uniaxial/i, 'ucs'], [/triaxial/i, 'tri'], [/shear/i, 'dsh'], [/slake/i, 'slk'], [/moisture\s*sens/i, 'msn']];
  const I18N = {
    mn: {
      'n.bts': 'Суналт б.б.', 'n.ucs': 'Нэг тэнх. б.б.', 'n.tri': 'Гурван тэнх. б.б.', 'n.dsh': 'Шилжилт б.б.', 'n.slk': 'У. задрах тэсвэр', 'n.msn': 'Ч. мэдрэмтгий',
      'f.bts': 'Суналтын бат бөх', 'f.ucs': 'Нэг тэнхлэгийн шахалтын бат бөх', 'f.tri': 'Гурван тэнхлэгийн шахалтын бат бөх', 'f.dsh': 'Шилжилтийн бат бөх', 'f.slk': 'Усанд задрах тэсвэр', 'f.msn': 'Чийгэнд мэдрэмтгий байдал',
      hole: 'Цооног', allHoles: 'Бүх цооног', allTests: 'Бүх туршилт', q: 'Лаб № эсвэл дээжийн дугаар', lab: 'Лаб №', sid: 'Дээжийн дугаар', depth: 'Гүн, м', total: 'Нийт',
      mMiss: 'PDF дутуу', mExtra: 'Нэгдсэн хүснэгтэд ороогүй дээж', mAll: 'Бүх дээж', fHole: 'Цооног', fTest: 'Туршилт', fShow: 'Харуулах', fFind: 'Хайх', pdfView: 'PDF харах', help: 'Ногоон «PDF харах» товч дээр дарж тайланг OneDrive дээр нээнэ. Улаан «PDF алга» — PDF тайлан олдоогүй. Нүдний хоосон хэсэг дээр дарвал баруун талд дэлгэрэнгүй гарна.',
      ttMiss: 'Туршилт хийгдсэн ч PDF тайлан нь олдоогүй дээжүүд.', ttExtra: 'PDF бий, гэхдээ Нэгдсэн хүснэгтэд үр дүн нь алга.', ttAll: 'Туршилт хийгдсэн бүх дээж. Тайланг ногоон «PDF харах» товчоор нээнэ.', ttN: '{0} дээж',
      ttHoleSel: 'Доорх жагсаалтыг цооногоор шүүнэ. «Үндсэн цооног», «Лаб-д нэмэлт» гэж бүлгээр нь ч сонгож болно.', ttTestSel: 'Доорх жагсаалтыг нэг туршилтаар шүүнэ.', ttFind: 'Лабын дугаар (жишээ 25171_005) эсвэл дээжийн дугаараар хайна.',
      ttView: 'Дарахад OneDrive дээр шинэ цонхонд нээгдэнэ. Тэндээс «Download» товчоор татна.', ttNo: 'Нэгдсэн хүснэгтэд үр дүн бий боловч PDF тайлан олдсонгүй. Дарж дэлгэрэнгүйг харна.', ttExtraC: 'PDF бий, гэхдээ Нэгдсэн хүснэгтэд үр дүн нь алга. Дарж дэлгэрэнгүйг харна.', ttCell: 'Дарж дэлгэрэнгүйг харна',
      ttRow: 'Дарвал доорх «Дээж бүрээр» жагсаалт энэ цооногоор шүүгдэж, PDF харах товчнууд гарна.', ttGo: 'Сонгосон хавтасны шинэ болон өөрчлөгдсөн PDF-ийг уншиж жагсаалтыг шинэчилнэ. Өмнө уншсан файлыг алгасна.', ttPick: 'PDF хавтсыг дахин сонгоно («Lab Report - цооногоор ангилсан»).', ttStop: 'Уншиж буй ажлыг зогсооно. Уншсан хэсэг нь хадгалагдсан хэвээр.',
      kTested: 'туршилт хийгдсэн (Нэгдсэн хүснэгт)', kHave: 'PDF тайлантай · {0}', kMiss: 'PDF тайлан дутуу', kExtra: 'PDF бий, Нэгдсэн хүснэгтэд ороогүй', dupNote: 'Дубликат дээж (лаб дугаар _D) {0} — PDF тайланд ордоггүй тул тооцоогүй.', labTag: 'Лаб-д нэмэлт', labTip: 'Лабораторид нэмэлтээр ирсэн', kLab: 'Лаб-д нэмэлт: {0}', grpMain: 'Үндсэн цооног · {0} · PDF {1} / {2}', grpLab: 'Лаб-д нэмэлт · {0} · PDF {1} / {2}', mainHoles: 'Үндсэн цооног', labHoles: 'Лаб-д нэмэлт',
      matrix: 'Цооног × туршилт', matrixSub: '— мөр дээр дарвал доорх жагсаалт тэр цооногоор шүүгдэнэ', list: 'Дээж бүрээр', missN: '{0} дутуу', full: 'бүрэн',
      noPdf: 'PDF алга', subMiss: '{0} алга', extra: 'PDF бий · Нэгдсэн хүснэгтэд ороогүй', allOk: 'Шүүлтэд тохирох дутуу тайлан алга.', noData: 'PDF тайлан хараахан уншигдаагүй байна. Админ «PDF тайлан шинэчлэх» товчоор уншуулна.',
      sumWait: 'Нэгдсэн хүснэгтийг ачаалж байна…', sumErr: 'Нэгдсэн хүснэгт ачаалагдсангүй: {0}', legend: '✓ — туршилт хийгдсэн, PDF тайлан бий · улаан — Нэгдсэн хүснэгтэд үр дүн бий, PDF алга · цэнхэр — PDF бий, Нэгдсэн хүснэгтэд үр дүн нь алга · хоосон — туршилт хийгдээгүй.',
      go: 'PDF тайлан шинэчлэх', pick: 'Хавтас солих', stop: 'Зогсоох', dir: 'Хавтас: {0}', noDir: 'Эхний удаа «Lab Report - цооногоор ангилсан» хавтсыг сонгоно', last: 'сүүлд {0}',
      scan: 'Файлуудыг жагсааж байна… {0}', plan: '{0} PDF · шинэ/өөрчлөгдсөн {1} · өмнө уншсан {2}', read: 'Уншиж байна {0}/{1} · {2}', done: 'Дууслаа: {0} PDF уншиж {1} тайлан хадгаллаа{2}.', errs: ', {0} алдаа',
      upToDate: 'Бүх PDF өмнө уншигдсан — шинэчлэх зүйл алга.', browser: 'Энэ хөтөч компьютерийн хавтас уншиж чадахгүй — Chrome эсвэл Edge ашиглана уу.', perm: 'Хавтас унших зөвшөөрөл өгөгдсөнгүй.', lib: 'PDF уншигч (pdf.js) ачаалагдсангүй.',
      notReport: 'Тайлангийн хуудас олдсонгүй', adminNote: 'PDF файл сайт руу хуулагдахгүй — зөвхөн дээжийн дугаар, файлын нэр, хуудас хадгалагдана.',
      warnT: 'Анхааруулга: энд уншуулах PDF-үүд OneDrive дээрх PDF үр дүнгийн файлуудтай яг адилхан байх ёстой.',
      warn: ['Сонгох хавтас нь OneDrive-ийн «Laboratory / Results / Lab Report - цооногоор ангилсан» хавтасны компьютер дээрх синк хийгдсэн хуулбар байна. Өөр хавтас, өөр хуулбар сонгохгүй.',
        'Хавтас, файлын нэр, бүтэц OneDrive дээрхтэй ижил байна: цооног / туршилтын хавтас / файл (жишээ: WTSBH_25171 / 5. Tensile Strength / … .pdf). Сайтын «PDF харах» товч яг энэ замаар OneDrive дээрх файлыг нээдэг.',
        'Шинэ PDF-ийг эхлээд OneDrive-д оруулна. Компьютер дээр синк дууссаны дараа «PDF тайлан шинэчлэх» дарна.',
        'Зөвхөн компьютер дээрээ нэмсэн, нэрийг нь сольсон, өөр газар зөөсөн файлын «PDF харах» холбоос OneDrive дээр нээгдэхгүй.',
        'OneDrive-аас устгасан эсвэл нэрийг нь сольсон файлын хуучин мөр жагсаалтад үлдэнэ (одоогоор автоматаар цэвэрлэгддэггүй).'],
      dTested: 'Туршсан', dFile: 'Файл', dPage: '{0}-р хуудас', open: 'PDF нээх ({0}-р хуудас)', openOd: 'OneDrive хавтас нээх', odView: 'харах', odViewTip: 'PDF тайланг OneDrive дээр нээх', odOpen: 'OneDrive-д нээх ({0}-р хуудас)', odHint: 'OneDrive дээр нээгдэнэ — «Татах» (Download) товчоор татна. Файл олон хуудастай бол дээрх хуудас руу гүйлгэнэ. Нээгдэхгүй бол OneDrive-ийн хавтсанд эрх хэрэгтэй.', close: 'Хаах', dNoPdf: 'Нэгдсэн хүснэгтэд үр дүн бий боловч PDF тайлан олдсонгүй.', dExtra: 'PDF бий, гэхдээ Нэгдсэн хүснэгтэд энэ туршилтын үр дүн нь алга.'
    },
    en: {
      'n.bts': 'Tensile', 'n.ucs': 'UCS', 'n.tri': 'Triaxial', 'n.dsh': 'Direct shear', 'n.slk': 'Slake', 'n.msn': 'Moist. sens.',
      'f.bts': 'Tensile strength', 'f.ucs': 'Uniaxial compressive strength', 'f.tri': 'Triaxial compressive strength', 'f.dsh': 'Direct shear strength', 'f.slk': 'Slake durability', 'f.msn': 'Moisture sensitivity',
      hole: 'Hole', allHoles: 'All holes', allTests: 'All tests', q: 'Search lab no. or sample', lab: 'Lab no.', sid: 'Sample ID', depth: 'Depth, m', total: 'Total',
      mMiss: 'PDF missing', mExtra: 'Not in summary', mAll: 'All samples', fHole: 'Hole', fTest: 'Test', fShow: 'Show', fFind: 'Search', pdfView: 'View PDF', help: 'Click the green «View PDF» button to open the report in OneDrive. Red «no PDF» — no PDF report found. Click the empty part of a cell for details on the right.',
      ttMiss: 'Samples tested but with no PDF report found.', ttExtra: 'Samples with a PDF report but no result for this test in the summary sheet.', ttAll: 'All tested samples. Open the report with the green «View PDF» button.', ttN: '{0} samples',
      ttHoleSel: 'Filter the list below by hole, or by group: «Main holes» / «Lab extra».', ttTestSel: 'Filter the list below by one test.', ttFind: 'Search by lab number (e.g. 25171_005) or sample ID.',
      ttView: 'Opens in OneDrive in a new window. Use «Download» there to save it.', ttNo: 'The summary sheet has a result but no PDF report was found. Click for details.', ttExtraC: 'PDF exists but the summary sheet has no result for this test. Click for details.', ttCell: 'Click for details',
      ttRow: 'Click to filter the «By sample» list below by this hole and show the View PDF buttons.', ttGo: 'Read new and changed PDFs from the chosen folder and update the list. Already-read files are skipped.', ttPick: 'Choose the PDF folder again («Lab Report - цооногоор ангилсан»).', ttStop: 'Stop reading. What was read stays saved.',
      kTested: 'tests done (summary sheet)', kHave: 'with PDF report · {0}', kMiss: 'PDF report missing', kExtra: 'PDF exists, not in summary sheet', dupNote: 'Duplicate samples (lab ID _D) {0} — not in the PDF reports, so not counted.', labTag: 'Lab extra', labTip: 'Added to the lab separately', kLab: 'Lab extra: {0}', grpMain: 'Main holes · {0} · PDF {1} / {2}', grpLab: 'Lab extra · {0} · PDF {1} / {2}', mainHoles: 'Main holes', labHoles: 'Lab extra',
      matrix: 'Hole × test', matrixSub: '— click a row to filter the list below', list: 'By sample', missN: '{0} missing', full: 'complete',
      noPdf: 'no PDF', subMiss: '{0} missing', extra: 'PDF · not in summary', allOk: 'No missing reports for this filter.', noData: 'PDF reports have not been read yet. An admin reads them with «Update PDF reports».',
      sumWait: 'Loading the summary sheet…', sumErr: 'Summary sheet did not load: {0}', legend: '✓ — test done, PDF report exists · red — result in summary sheet, no PDF · blue — PDF exists, not in summary sheet · empty — test not done.',
      go: 'Update PDF reports', pick: 'Change folder', stop: 'Stop', dir: 'Folder: {0}', noDir: 'First time: choose the «Lab Report - цооногоор ангилсан» folder', last: 'last {0}',
      scan: 'Listing files… {0}', plan: '{0} PDF · new/changed {1} · already read {2}', read: 'Reading {0}/{1} · {2}', done: 'Done: read {0} PDF, saved {1} reports{2}.', errs: ', {0} errors',
      upToDate: 'All PDFs already read — nothing to update.', browser: 'This browser cannot read computer folders — use Chrome or Edge.', perm: 'Folder read permission was not given.', lib: 'PDF reader (pdf.js) did not load.',
      notReport: 'No report page found', adminNote: 'PDF files are not copied to the site — only sample IDs, file names and pages are stored.',
      warnT: 'Warning: the PDFs read here must be exactly the same as the PDF result files in OneDrive.',
      warn: ['Choose the computer’s synced copy of the OneDrive folder «Laboratory / Results / Lab Report - цооногоор ангилсан» — no other folder or copy.',
        'Folder names, file names and structure must match OneDrive: hole / test folder / file (e.g. WTSBH_25171 / 5. Tensile Strength / … .pdf). The site’s «View PDF» button opens the OneDrive file by exactly this path.',
        'Put new PDFs into OneDrive first. Press «Update PDF reports» after the computer has finished syncing.',
        '«View PDF» will not open files that were only added, renamed or moved on this computer.',
        'Rows for files deleted or renamed in OneDrive stay in the list (not cleaned up automatically yet).'],
      dTested: 'Tested', dFile: 'File', dPage: 'page {0}', open: 'Open PDF (page {0})', openOd: 'Open OneDrive folder', odView: 'view', odViewTip: 'Open the PDF report in OneDrive', odOpen: 'Open in OneDrive (page {0})', odHint: 'Opens in OneDrive — use «Download» to save it. In a multi-page file, scroll to the page above. If it does not open, you need access to the OneDrive folder.', close: 'Close', dNoPdf: 'The summary sheet has a result but no PDF report was found.', dExtra: 'The summary sheet has no result for this test.'
    }
  };
  // Нэршлийн стандарт: shared/tools.js → window.ETT_TEST_NAMES (s = товч, f = дэлгэрэнгүй)
  if (window.ETT_TEST_NAMES) TESTS.forEach((k) => { const n = window.ETT_TEST_NAMES[k]; if (n) { I18N.mn['n.' + k] = n.s; I18N.mn['f.' + k] = n.f; } });
  const S = { st: 'idle', err: '', rows: [], at: 0, hole: '', test: '', q: '', mode: 'miss', sel: null, run: false, stop: false, dirName: '', dirH: null, msg: '', msgKind: '' };
  let CTX = null, BODY = null;
  const $q = (s) => BODY.querySelector(s);
  const L = () => I18N[(CTX && CTX.lang) === 'en' ? 'en' : 'mn'];
  const t = (k, ...a) => { const D = L(), v = k in D ? D[k] : k.split('.').reduce((o, p) => (o ? o[p] : undefined), D); return String(v == null ? k : v).replace(/\{(\d)\}/g, (m, i) => (a[i] == null ? '' : a[i])); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v, d) => (v == null || v === '' ? '' : typeof v === 'number' ? (d === 'x' ? v.toFixed(2) : String(+v.toFixed(d == null ? 2 : d))) : String(v));
  const holeOfLab = (lab) => String(lab || '').split('_')[0];
  // «Лаб-д нэмэлт» цооног — «Өдөр тутмын бүртгэл»-тэй ижил (app.js typeOf === 'lab')
  const isLab = (h) => !!(h && h !== '—' && CTX && CTX.isLab && CTX.isLab(h));
  const labTag = () => '<span class="px-lt" title="' + esc(t('labTip')) + '">· ' + esc(t('labTag')) + '</span>';
  // OneDrive дээрх файл: CTX.odBase = «…/my?id=<хавтасны зам>» → «my?id=<файл>&parent=<хавтас>» (OneDrive-ийн үзүүлэгч, «Татах» товчтой)
  const odFile = (rel) => {
    if (!CTX || !CTX.odBase || !rel) return '';
    const i = CTX.odBase.indexOf('?id='); if (i < 0) return '';
    const root = CTX.odBase.slice(0, i), dir = decodeURIComponent(CTX.odBase.slice(i + 4)), parts = String(rel).split('/');
    return root + '?id=' + encodeURIComponent(dir + '/' + parts.join('/')) + '&parent=' + encodeURIComponent(dir + (parts.length > 1 ? '/' + parts.slice(0, -1).join('/') : ''));
  };
  const tt = (title, body) => ' data-tt="' + esc(title) + '" data-tb="' + esc(body || '') + '"';
  const repsOf = (c) => c.pAny.slice().sort((a, b) => String(a.sub).localeCompare(String(b.sub)) || a.page - b.page);
  const odLink = (c) => { const r = c.pAny.length ? repsOf(c)[0] : null, u = r && odFile(r.file); return u ? ' <a class="px-od" target="_blank" rel="noopener" href="' + esc(u) + '" title="' + esc(t('odViewTip')) + '">' + esc(t('odView')) + '</a>' : ''; };
  const holeHit = (h) => !S.hole || (S.hole === '@main' ? !isLab(h) : S.hole === '@lab' ? isLab(h) : h === S.hole);
  const store = { get(k, d) { try { const v = localStorage.getItem('lp_pdf_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('lp_pdf_' + k, JSON.stringify(v)); } catch (e) { /* */ } } };

  /* ---------- өгөгдөл ---------- */
  async function load(force) {
    if (S.st === 'load' || (S.st === 'ok' && !force)) return;
    S.st = 'load'; S.err = '';
    try {
      const A = CTX.api; let off = 0, out = [];
      for (let g = 0; g < 80; g++) {
        const d = await A.get(CTX.url + '/query', { where: '1=1', outFields: '*', orderByFields: 'OBJECTID', resultOffset: off, resultRecordCount: 2000, returnGeometry: false });
        if (d.error) throw new Error(d.error.message || 'query');
        const fs = d.features || []; out = out.concat(fs.map((f) => f.attributes || f));
        if (!d.exceededTransferLimit || !fs.length) break; off += fs.length;
      }
      S.rows = out.map((a) => { let v = {}; try { v = JSON.parse(a.vals || '{}'); } catch (e) { v = {}; }
        return { oid: a.OBJECTID, hole: a.hole || '', lab: a.lab_id || '', sid: a.sample_id || '', sub: a.sub_id || '', test: a.test || '', lith: a.lith || '', fr: a.from_m, to: a.to_m,
          td: a.t_date ? new Date(a.t_date).toISOString().slice(0, 10) : '', sd: a.s_date ? new Date(a.s_date).toISOString().slice(0, 10) : '', by: a.tested_by || '',
          main: a.main_val, empty: !!a.empty, v, file: a.file_rel || '', page: a.page || 1, mtime: a.file_mtime, size: a.file_size, at: a.parsed_at }; });
      S.at = S.rows.reduce((m, r) => Math.max(m, r.at || 0), 0);
      S.st = 'ok';
    } catch (e) { S.st = 'err'; S.err = (e && e.message) || String(e); }
    if (BODY) draw();
  }

  /* ---------- бүрэн эсэх: Нэгдсэн хүснэгт (туршилт хийгдсэн) ↔ PDF тайлан ---------- */
  const normLab = (x) => String(x || '').trim().toUpperCase().replace(/\s+/g, '').replace(/^GTE_(?=\d{5}_)/, '');   // НХ: «GTE_26201_001» = PDF: «26201_001»
  const isDup = (x) => /_D$/.test(normLab(x));   // дубликат дээж (25171_005_D) — PDF тайланд ордоггүй
  const baseLab = (x) => normLab(x).replace(/^(\d{5}_\d{3})_?([A-Z])$/, '$1');
  const subOf = (x) => { const m = /^\d{5}_\d{3}_?([A-Z])$/.exec(normLab(x)); return m ? m[1] : ''; };
  let COV = null;
  function coverage() {
    const sum = CTX.tested ? CTX.tested() : null; if (!sum) return null;
    if (COV && COV.n === S.rows.length && COV.sn === sum.length && COV.at === S.at) return COV;
    const M = new Map(), get = (lab, k) => { const key = baseLab(lab) + '|' + k; let c = M.get(key); if (!c) { c = { key, lab: baseLab(lab), k, hole: '', sid: '', fr: null, to: null, t: new Set(), tAny: false, p: new Map(), pAny: [] }; M.set(key, c); } return c; };
    let dup = 0;
    sum.forEach((r) => {
      if (!TESTS.includes(r.k) || !r.lab) return;
      if (isDup(r.lab)) { dup++; return; }
      const c = get(r.lab, r.k), sb = subOf(r.lab);
      if (sb) c.t.add(sb); else c.tAny = true;
      c.hole = c.hole || r.hole || ''; c.sid = c.sid || r.sid || ''; if (c.fr == null && r.fr != null) { c.fr = r.fr; c.to = r.to; }
    });
    S.rows.forEach((r) => {
      if (!TESTS.includes(r.test) || !r.lab) return;
      const c = get(r.lab, r.test), sb = subOf(r.sub) || subOf(r.lab);
      c.pAny.push(r); if (sb) { if (!c.p.has(sb)) c.p.set(sb, []); c.p.get(sb).push(r); }
      if (!c.hole) c.hole = r.hole || ''; if (!c.sid) c.sid = r.sid || ''; if (c.fr == null && r.fr != null) { c.fr = r.fr; c.to = r.to; }
    });
    // нэгж бүрийн төлөв: tested (Нэгдсэн хүснэгт) ба PDF
    M.forEach((c) => {
      const tested = c.tAny || c.t.size > 0;
      c.units = []; c.miss = []; c.extra = false;
      if (tested) {
        if (c.t.size) c.t.forEach((sb) => { const ok = c.p.has(sb) || (!c.p.size && c.pAny.length && c.t.size === 1); c.units.push({ sb, ok }); if (!ok) c.miss.push(sb); });
        else { const ok = c.pAny.length > 0; c.units.push({ sb: '', ok }); if (!ok) c.miss.push(''); }
      } else if (c.pAny.length) c.extra = true;
    });
    COV = { n: S.rows.length, sn: sum.length, at: S.at, M, list: [...M.values()], dup };
    return COV;
  }
  function holeOrder(a, b) { return String(a).localeCompare(String(b)); }
  function totals(cells) { let t = 0, h = 0, x = 0; cells.forEach((c) => { c.units.forEach((u) => { t++; if (u.ok) h++; }); if (c.extra) x++; }); return { t, h, m: t - h, x }; }

  /* ---------- зурах ---------- */
  function draw() {
    if (!BODY) return;
    if (CTX.tipHide) CTX.tipHide();
    const warn = '<div class="px-warn" role="note"><b>⚠ ' + esc(t('warnT')) + '</b><ul>' + (L().warn || []).map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul></div>';
    const adm = CTX.admin ? '<div class="px-adm">' + warn + '<div class="px-ab"><button type="button" class="btn primary" id="pxGo"' + tt(t('go'), t('ttGo')) + '>' + esc(t('go')) + '</button>' +
      '<button type="button" class="btn" id="pxPick"' + tt(t('pick'), t('ttPick')) + '>' + esc(t('pick')) + '</button><button type="button" class="btn" id="pxStop" hidden' + tt(t('stop'), t('ttStop')) + '>' + esc(t('stop')) + '</button>' +
      '<span class="px-dir" id="pxDir"></span></div><div class="px-msg" id="pxMsg" role="status" aria-live="polite"></div><div class="px-note">' + esc(t('adminNote')) + '</div></div>' : '';
    const sumSt = CTX.sumState ? CTX.sumState() : { st: 'ok' };
    if (S.st !== 'ok' || sumSt.st !== 'ok') {
      const m = S.st === 'err' ? esc(S.err) : sumSt.st === 'err' ? esc(t('sumErr', sumSt.err)) : sumSt.st !== 'ok' ? esc(t('sumWait')) : '…';
      BODY.innerHTML = adm + '<p class="muted">' + m + '</p>'; wireAdmin(); return;
    }
    const C = coverage(); if (!C) { BODY.innerHTML = adm + '<p class="muted">' + esc(t('sumWait')) + '</p>'; wireAdmin(); return; }
    const cells = C.list.filter((c) => c.units.length || c.extra);
    const holes = [...new Set(cells.map((c) => c.hole).filter(Boolean))].sort(holeOrder);
    if (S.hole && S.hole[0] !== '@' && !holes.includes(S.hole)) S.hole = '';
    const anyLab = holes.some(isLab);
    const all = totals(cells), pct = all.t ? (100 * all.h / all.t).toFixed(1) + '%' : '–';
    const lt = totals(cells.filter((c) => isLab(c.hole))), ks = (n) => (anyLab ? '<span class="px-ks">' + esc(t('kLab', n)) + '</span>' : '');
    // цооног × туршилт
    const byH = new Map(); cells.forEach((c) => { const h = c.hole || '—'; if (!byH.has(h)) byH.set(h, []); byH.get(h).push(c); });
    const hRow = (h) => {
      const cs = byH.get(h), tot = totals(cs);
      return '<tr class="px-hr' + (h === S.hole ? ' on' : '') + '" data-h="' + esc(h) + '"' + tt(h, t('ttRow')) + '><td><b>' + esc(h) + '</b>' + (isLab(h) ? labTag() : '') + '</td>' + TESTS.map((k) => {
        const tt = totals(cs.filter((c) => c.k === k)); if (!tt.t) return '<td class="px-m">' + (tt.x ? '<span class="px-ex">+' + tt.x + '</span>' : '—') + '</td>';
        const w = Math.round(100 * tt.h / tt.t);
        return '<td class="px-m">' + tt.h + '/' + tt.t + '<div class="px-b"><i style="width:' + w + '%"></i></div></td>';
      }).join('') + '<td>' + (!tot.t ? '<span class="px-ex">' + (tot.x ? '+' + tot.x : '—') + '</span>' : tot.m ? '<span class="px-no">' + esc(t('missN', tot.m)) + '</span>' : '<span class="px-ok">' + esc(t('full')) + '</span>') + '</td></tr>';
    };
    const hAll = [...byH.keys()].sort(holeOrder), hMain = hAll.filter((h) => !isLab(h)), hLab = hAll.filter(isLab);
    const grp = (hs, key, cls) => { const tt = totals(hs.flatMap((h) => byH.get(h))); return '<tr class="px-g' + cls + '"><td colspan="' + (TESTS.length + 2) + '">' + esc(t(key, hs.length, tt.h, tt.t)) + '</td></tr>'; };
    const mtx = hLab.length ? grp(hMain, 'grpMain', '') + hMain.map(hRow).join('') + grp(hLab, 'grpLab', ' lb') + hLab.map(hRow).join('') : hAll.map(hRow).join('');
    // дээжийн жагсаалт
    const q = S.q.trim().toLowerCase();
    let cs = cells.filter((c) => holeHit(c.hole) && (!S.test || c.k === S.test) && (!q || (c.lab + ' ' + c.sid).toLowerCase().includes(q)));
    if (S.mode === 'miss') cs = cs.filter((c) => c.miss.length);
    else if (S.mode === 'extra') cs = cs.filter((c) => c.extra);
    const bySample = new Map(); cs.forEach((c) => { if (!bySample.has(c.lab)) bySample.set(c.lab, { lab: c.lab, sid: c.sid, hole: c.hole, fr: c.fr, to: c.to, T: {} }); const s = bySample.get(c.lab); s.T[c.k] = c; if (!s.sid) s.sid = c.sid; if (s.fr == null) { s.fr = c.fr; s.to = c.to; } });
    const samples = [...bySample.values()].sort((a, b) => holeOrder(a.hole, b.hole) || (a.fr == null ? 1e9 : a.fr) - (b.fr == null ? 1e9 : b.fr) || a.lab.localeCompare(b.lab));
    const cols = TESTS.filter((k) => (!S.test || k === S.test) && cs.some((c) => c.k === k));
    const cellHtml = (c) => {
      if (!c) return '<td></td>';
      const nm = c.lab + ' · ' + t('f.' + c.k);
      const b = (cls, txt, body) => '<button type="button" class="px-v ' + cls + '" data-key="' + esc(c.key) + '"' + tt(nm, body) + '>' + txt + '</button>';
      const view = (r, lbl) => { const u = r && odFile(r.file); if (!u) return ''; return '<a class="px-pv" target="_blank" rel="noopener" href="' + esc(u) + '"' + tt(nm + (r.sub && r.sub !== c.lab ? ' · ' + r.sub : ''), r.file.split('/').pop() + ' · ' + t('dPage', r.page) + (r.td ? '\n' + t('dTested') + ': ' + r.td : '') + '\n' + t('ttView')) + '><span aria-hidden="true">📄</span> ' + esc(lbl) + '</a>'; };
      const reps = repsOf(c);
      const pv = () => { if (!reps.length) return ''; if (c.p.size > 1) return [...c.p.keys()].sort().map((sb) => view(c.p.get(sb)[0], sb)).join(' '); return view(reps[0], t('pdfView')); };
      const td = (inner) => '<td class="px-c" data-key="' + esc(c.key) + '">' + inner + '</td>';
      if (c.extra) return td(b('x', esc(t('extra')), t('ttExtraC')) + ' ' + pv());
      const viewHtml = pv() || b('ok', '✓', t('ttCell'));
      if (!c.miss.length) return td(viewHtml);
      if (c.miss.length === c.units.length) return td(b('no', esc(t('noPdf')) + (c.miss.join('') ? ' ' + esc(c.miss.join(', ')) : ''), t('ttNo')));
      return td(viewHtml + ' ' + b('no', esc(t('subMiss', c.miss.join(', '))), t('ttNo')));
    };
    // «Харуулах» товч бүрийн дээжийн тоо (цооног/туршилт/хайлтын шүүлтүүрээр)
    const base = cells.filter((c) => holeHit(c.hole) && (!S.test || c.k === S.test) && (!q || (c.lab + ' ' + c.sid).toLowerCase().includes(q)));
    const nS = (f) => new Set(base.filter(f).map((c) => c.lab)).size;
    const segN = { miss: nS((c) => c.miss.length), extra: nS((c) => c.extra), all: nS(() => true) };
    BODY.innerHTML = adm + (S.rows.length ? '' : '<p class="muted">' + esc(t('noData')) + '</p>') +
      '<div class="px-k"><div><b>' + all.t + '</b><small>' + esc(t('kTested')) + '</small>' + ks(lt.t) + '</div><div class="g"><b>' + all.h + '</b><small>' + esc(t('kHave', pct)) + '</small>' + ks(lt.h) + '</div>' +
      '<div class="' + (all.m ? 'r' : '') + '"><b>' + all.m + '</b><small>' + esc(t('kMiss')) + '</small>' + ks(lt.m) + '</div><div><b>' + all.x + '</b><small>' + esc(t('kExtra')) + '</small></div></div>' +
      (C.dup ? '<p class="px-note">' + esc(t('dupNote', C.dup)) + '</p>' : '') +
      '<h3 class="px-h">' + esc(t('matrix')) + ' <small>' + esc(t('matrixSub')) + '</small></h3>' +
      '<div class="px-tw px-mw"><table class="px-t"><thead><tr><th>' + esc(t('hole')) + '</th>' + TESTS.map((k) => '<th>' + esc(t('n.' + k)) + '</th>').join('') + '<th>' + esc(t('total')) + '</th></tr></thead><tbody>' + mtx + '</tbody></table></div>' +
      '<h3 class="px-h">' + esc(t('list')) + '</h3>' +
      '<div class="px-bar"><div class="px-f"' + tt(t('fHole'), t('ttHoleSel')) + '><label for="pxHole">' + esc(t('fHole')) + '</label><select id="pxHole"><option value="">' + esc(t('allHoles')) + '</option>' + (anyLab ? '<option value="@main"' + (S.hole === '@main' ? ' selected' : '') + '>' + esc(t('mainHoles')) + '</option><option value="@lab"' + (S.hole === '@lab' ? ' selected' : '') + '>' + esc(t('labHoles')) + '</option>' : '') + holes.map((h) => '<option' + (h === S.hole ? ' selected' : '') + '>' + esc(h) + '</option>').join('') + '</select></div>' +
      '<div class="px-f"' + tt(t('fTest'), t('ttTestSel')) + '><label for="pxTest">' + esc(t('fTest')) + '</label><select id="pxTest"><option value="">' + esc(t('allTests')) + '</option>' + TESTS.map((k) => '<option value="' + k + '"' + (k === S.test ? ' selected' : '') + '>' + esc(t('f.' + k)) + '</option>').join('') + '</select></div>' +
      '<div class="px-f"><label>' + esc(t('fShow')) + '</label><div class="px-seg" role="group" aria-label="' + esc(t('fShow')) + '">' + [['miss', 'mMiss', 'ttMiss'], ['extra', 'mExtra', 'ttExtra'], ['all', 'mAll', 'ttAll']].map(([m, l, d]) => '<button type="button" data-m="' + m + '" aria-pressed="' + (S.mode === m) + '"' + tt(t(l) + ' · ' + t('ttN', segN[m]), t(d)) + '>' + esc(t(l)) + ' <span class="px-n">' + segN[m] + '</span></button>').join('') + '</div></div>' +
      '<div class="px-f"' + tt(t('fFind'), t('ttFind')) + '><label for="pxQ">' + esc(t('fFind')) + '</label><input type="search" id="pxQ" placeholder="' + esc(t('q')) + '" value="' + esc(S.q) + '"></div></div>' +
      '<p class="px-help">ⓘ ' + esc(t('help')) + '</p>' +
      '<div class="px-lay"><div class="px-tw">' + (samples.length ? '<table class="px-t"><thead><tr><th>' + esc(t('lab')) + '</th><th>' + esc(t('sid')) + '</th><th>' + esc(t('depth')) + '</th>' + cols.map((k) => '<th>' + esc(t('n.' + k)) + '</th>').join('') + '</tr></thead><tbody>' +
      samples.slice(0, 800).map((s) => '<tr' + (S.sel && S.sel.startsWith(s.lab + '|') ? ' class="on"' : '') + '><td><b>' + esc(s.lab) + '</b>' + (isLab(s.hole) ? labTag() : '') + '</td><td>' + (CTX.onSample && s.sid ? '<a href="#" class="px-s" data-sid="' + esc(s.sid) + '">' + esc(s.sid) + '</a>' : esc(s.sid)) + '</td>' +
        '<td class="n">' + (s.fr != null ? esc(fmt(s.fr, 'x')) + '–' + esc(fmt(s.to, 'x')) : '') + '</td>' + cols.map((k) => cellHtml(s.T[k])).join('') + '</tr>').join('') + '</tbody></table>' +
      (samples.length > 800 ? '<p class="muted">… +' + (samples.length - 800) + '</p>' : '') : '<p class="muted px-pad">' + esc(t('allOk')) + '</p>') + '</div><aside class="px-d" id="pxD2">' + detail(C) + '</aside></div>' +
      '<p class="note">' + esc(t('legend')) + '</p>';
    wire(); wireAdmin();
  }
  function detail(C) {
    const c = S.sel && C.M.get(S.sel); if (!c) return '';
    const reps = repsOf(c);
    return '<div class="px-dh"><b>' + esc(c.lab) + ' · ' + esc(t('f.' + c.k)) + '</b><button type="button" class="px-x" id="pxClose" aria-label="' + esc(t('close')) + '">✕</button></div>' +
      '<div class="px-dm">' + esc(c.sid) + (c.fr != null ? ' · ' + esc(fmt(c.fr, 'x')) + '–' + esc(fmt(c.to, 'x')) + ' м' : '') + '</div>' +
      (c.miss.length && !c.extra ? '<p class="px-w px-pad">' + esc(t('dNoPdf')) + (c.miss.join('') ? ' (' + esc(c.miss.join(', ')) + ')' : '') + '</p>' : '') +
      (c.extra ? '<p class="px-pad" style="color:#0C447C">' + esc(t('dExtra')) + '</p>' : '') +
      reps.map((r, i) => '<dl><dt>' + esc(t('dFile')) + '</dt><dd class="px-f">' + esc(r.file.split('/').pop()) + ' · ' + esc(t('dPage', r.page)) + (r.sub && r.sub !== r.lab ? ' · ' + esc(r.sub) : '') + '</dd>' +
        '<dt>' + esc(t('dTested')) + '</dt><dd>' + esc(r.td) + '</dd></dl>' + (odFile(r.file) ? '<a class="btn primary" target="_blank" rel="noopener" href="' + esc(odFile(r.file)) + '">' + esc(t('odOpen', r.page)) + '</a>' : '') + (S.dirH ? '<button type="button" class="btn px-open" data-i="' + i + '">' + esc(t('open', r.page)) + '</button>' : '')).join('') +
      (CTX.odBase && reps[0] ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(CTX.odBase + encodeURIComponent('/' + reps[0].file.split('/').slice(0, -1).join('/'))) + '">' + esc(t('openOd')) + '</a><p class="px-note px-pad">' + esc(t('odHint')) + '</p>' : '');
  }
  function wire() {
    const on = (id, ev, fn) => { const e = $q('#' + id); if (e) e.addEventListener(ev, fn); };
    on('pxHole', 'change', (e) => { S.hole = e.target.value; S.sel = null; if (S.hole) S.mode = 'all'; draw(); });
    on('pxTest', 'change', (e) => { S.test = e.target.value; draw(); });
    let tq; on('pxQ', 'input', (e) => { clearTimeout(tq); tq = setTimeout(() => { S.q = e.target.value; draw(); const q = $q('#pxQ'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 220); });
    BODY.querySelectorAll('.px-seg button').forEach((b) => b.addEventListener('click', () => { S.mode = b.dataset.m; draw(); }));
    BODY.querySelectorAll('.px-hr').forEach((tr) => tr.addEventListener('click', () => { S.hole = S.hole === tr.dataset.h ? '' : tr.dataset.h; S.sel = null; if (S.hole) S.mode = 'all'; draw(); const l = $q('.px-bar'); if (S.hole && l) l.scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
    BODY.querySelectorAll('.px-c').forEach((c) => c.addEventListener('click', (e) => { if (e.target.closest('a')) return; S.sel = c.dataset.key; draw(); }));
    BODY.querySelectorAll('[data-tt]').forEach((n) => {
      if (n.dataset.tb0) return; n.dataset.tb0 = 1;
      const ti = n.dataset.tt, tb = n.dataset.tb || '';
      if (!CTX.tip) { n.title = ti + (tb ? '\n' + tb : ''); return; }
      CTX.tip(n, (T) => { const h = document.createElement('div'); h.className = 'th'; h.textContent = ti; T.appendChild(h); tb.split('\n').forEach((l) => { if (!l) return; const d = document.createElement('div'); d.className = 'px-tl'; d.textContent = l; T.appendChild(d); }); });
    });
    BODY.querySelectorAll('.px-s').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); CTX.onSample(a.dataset.sid); }));
    on('pxClose', 'click', () => { S.sel = null; draw(); });
    BODY.querySelectorAll('.px-open').forEach((b) => b.addEventListener('click', () => { const c = COV && COV.M.get(S.sel); if (!c) return; const reps = c.pAny.slice().sort((a, x) => String(a.sub).localeCompare(String(x.sub)) || a.page - x.page); openLocal(reps[+b.dataset.i]); }));
  }
  async function openLocal(r) {
    if (!r || !S.dirH) return;
    try {
      let h = S.dirH; const parts = r.file.split('/');
      for (let i = 0; i < parts.length - 1; i++) h = await h.getDirectoryHandle(parts[i]);
      const f = await (await h.getFileHandle(parts[parts.length - 1])).getFile();
      window.open(URL.createObjectURL(f) + '#page=' + r.page, '_blank', 'noopener');
    } catch (e) { msg(String((e && e.message) || e), 'err'); }
  }

  /* ---------- админ: компьютерийн хавтаснаас унших ---------- */
  function msg(s, kind) { S.msg = s; S.msgKind = kind || ''; const m = $q('#pxMsg'); if (m) { m.textContent = s; m.className = 'px-msg' + (kind ? ' ' + kind : ''); } }
  function adminUi() {
    const d = $q('#pxDir'); if (!d) return;
    const last = store.get('last', null), dn = S.dirName || store.get('dir', '');
    d.textContent = (dn ? t('dir', dn) : t('noDir')) + (last && last.at ? ' · ' + t('last', new Date(last.at + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ')) : '');
    $q('#pxGo').disabled = S.run; $q('#pxPick').disabled = S.run; $q('#pxStop').hidden = !S.run;
    if (!S.run && !picker()) { $q('#pxGo').disabled = true; $q('#pxPick').disabled = true; msg(t('browser'), 'err'); }
    else if (S.msg) msg(S.msg, S.msgKind);
  }
  function wireAdmin() {
    if (!CTX.admin || !$q('#pxGo')) return;
    $q('#pxGo').addEventListener('click', () => run(false));
    $q('#pxPick').addEventListener('click', () => run(true));
    $q('#pxStop').addEventListener('click', () => { S.stop = true; });
    if (CTX.tip) ['pxGo', 'pxPick', 'pxStop'].forEach((id) => { const n = $q('#' + id); if (n && !n.dataset.tb0) { n.dataset.tb0 = 1; CTX.tip(n, (T) => { const h = document.createElement('div'); h.className = 'th'; h.textContent = n.dataset.tt; T.appendChild(h); const d = document.createElement('div'); d.className = 'px-tl'; d.textContent = n.dataset.tb; T.appendChild(d); }); } });
    adminUi();
  }
  const picker = () => (window.LP_FIXTURE && window.LP_FIXTURE.pickPdfDir) || (window.showDirectoryPicker ? () => window.showDirectoryPicker({ id: 'ett-lab-reports', mode: 'read' }) : null);
  async function getDir(force) {
    let h = null;
    if (!force && CTX.idb) { try { h = await CTX.idb('get', null, 'pdfdir'); } catch (e) { h = null; } }
    if (h && h.queryPermission) {
      let st = await h.queryPermission({ mode: 'read' });
      if (st !== 'granted') st = await h.requestPermission({ mode: 'read' });
      if (st !== 'granted') throw new Error(t('perm'));
    }
    if (!h) { h = await picker()(); if (CTX.idb) { try { await CTX.idb('put', h, 'pdfdir'); } catch (e) { /* */ } } }
    S.dirName = h.name || ''; store.set('dir', S.dirName); S.dirH = h;
    return h;
  }
  const testOfDir = (n) => { const m = DIR2T.find(([re]) => re.test(n)); return m ? m[1] : ''; };
  // Хавтас: «Lab Report…»/<цооног>/<туршилт>/*.pdf — цооногийн эсвэл туршилтын хавтсыг шууд сонгосон байж болно
  async function scan(root, tick) {
    const out = [];
    async function walk(dir, path, depth) {
      for await (const [name, h] of dir.entries()) {
        if (S.stop) return;
        if (h.kind === 'directory') { if (depth < 4) await walk(h, path.concat(name), depth + 1); }
        else if (/\.pdf$/i.test(name)) {
          const tdir = [...path].reverse().find((p) => testOfDir(p)) || (testOfDir(root.name) ? root.name : '');
          if (!tdir && !testOfDir(name)) continue;
          out.push({ h, path: path.concat(name), rel: path.concat(name).join('/'), test: testOfDir(tdir || name) });
          if (out.length % 50 === 0) tick(out.length);
        }
      }
    }
    await walk(root, [], 0);
    return out;
  }
  async function pdfjs() {
    if (window.LP_FIXTURE && window.LP_FIXTURE.pdfjs) return window.LP_FIXTURE.pdfjs;
    if (window.pdfjsLib) return window.pdfjsLib;
    const urls = [['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'],
      ['https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js', 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js']];
    for (const [u, w] of urls) {
      try {
        await new Promise((ok, no) => { const d = window.define; window.define = undefined; const sc = document.createElement('script'); sc.src = u; sc.onload = () => { window.define = d; ok(); }; sc.onerror = () => { window.define = d; sc.remove(); no(new Error('pdf.js')); }; document.head.appendChild(sc); });
        if (window.pdfjsLib) { window.pdfjsLib.GlobalWorkerOptions.workerSrc = w; return window.pdfjsLib; }
      } catch (e) { /* дараагийн CDN */ }
    }
    throw new Error(t('lib'));
  }
  const parseDate = (s) => { if (!s) return null; const d = Date.parse(String(s).replace(/,/g, '') + ' 12:00 UTC'); return isNaN(d) ? null : d; };
  const chk = (d, what) => { if (!d || d.error) throw new Error((d && d.error && (d.error.message || (d.error.details || []).join(' '))) || what); return d; };
  async function readFile(lib, it) {
    const file = await it.h.getFile(); it.mtime = file.lastModified; it.size = file.size;
    const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), disableFontFace: true, isEvalSupported: false }).promise;
    const out = [];
    try {
      for (let p = 1; p <= doc.numPages; p++) {
        const pg = await doc.getPage(p); const tc = await pg.getTextContent(); pg.cleanup();
        const r = window.PDFX_CORE.parsePage(tc.items); if (r) { r.page = p; out.push(r); }
      }
    } finally { doc.destroy(); }
    return out;
  }
  async function run(force) {
    if (S.run || !CTX.admin) return;
    S.run = true; S.stop = false; adminUi();
    const A = CTX.api, errs = [];
    try {
      const root = await getDir(force); adminUi();
      if (S.st !== 'ok') await load(true);
      msg(t('scan', 0));
      const files = await scan(root, (n) => msg(t('scan', n)));
      const prev = new Map(); S.rows.forEach((r) => { if (!prev.has(r.file)) prev.set(r.file, { m: r.mtime, s: r.size, oids: [] }); prev.get(r.file).oids.push(r.oid); });
      const todo = [];
      for (const it of files) {
        const p = prev.get(it.rel);
        if (p) { const f = await it.h.getFile(); if (f.lastModified === p.m && f.size === p.s) continue; }
        todo.push(it);
      }
      msg(t('plan', files.length, todo.length, files.length - todo.length));
      if (!todo.length) { msg(t('upToDate'), 'ok'); store.set('last', { at: Date.now() }); return; }
      const lib = await pdfjs();
      let nFile = 0, nRep = 0;
      for (const it of todo) {
        if (S.stop) break;
        msg(t('read', nFile + 1, todo.length, it.rel));
        try {
          const reps = await readFile(lib, it);
          const now = Date.now();
          const feats = reps.map((r) => ({ attributes: {
            hole: (r.hole || it.path[0] || '').slice(0, 60), lab_id: (r.lab || '').slice(0, 40), sample_id: (r.sid || '').slice(0, 80), sub_id: (r.sub || '').slice(0, 40), test: r.test || it.test,
            lith: (r.lith || '').slice(0, 10), from_m: r.from == null ? null : r.from, to_m: r.to == null ? null : r.to, t_date: parseDate(r.tdate), s_date: parseDate(r.sdate), tested_by: (r.by || '').slice(0, 60),
            main_val: r.main, empty: r.empty ? 1 : 0, vals: JSON.stringify(r.v).slice(0, 2000), file_rel: it.rel.slice(0, 400), page: r.page, file_mtime: it.mtime, file_size: it.size, parsed_at: now } }));
          const p = prev.get(it.rel);
          if (p && p.oids.length) chk(await A.post(CTX.url + '/deleteFeatures', { objectIds: p.oids.join(',') }), 'deleteFeatures');
          for (let i = 0; i < feats.length; i += 200) chk(await A.post(CTX.url + '/addFeatures', { features: JSON.stringify(feats.slice(i, i + 200)) }), 'addFeatures');
          if (!feats.length) errs.push(it.rel + ': ' + t('notReport'));
          nRep += feats.length;
        } catch (e) { errs.push(it.rel + ': ' + ((e && e.message) || e)); }
        nFile++;
      }
      store.set('last', { at: Date.now() });
      msg(t('done', nFile, nRep, errs.length ? t('errs', errs.length) : ''), errs.length ? 'warn' : 'ok');
      if (errs.length && window.console) console.warn('PDF report errors', errs);
      await load(true);
    } catch (e) { msg(String((e && e.message) || e), 'err'); }
    finally { S.run = false; S.stop = false; adminUi(); }
  }

  window.PDFX = {
    state: S,
    render(body, ctx) { CTX = ctx; BODY = body; if (ctx.api && (S.st === 'idle' || S.st === 'err')) load(); draw(); },   // нэвтрэлт дуусаагүй (api алга) бол хүлээнэ
    reload() { return load(true); }
  };
})();
