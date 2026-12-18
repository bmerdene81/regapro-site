/* =====================================================================
   RegaPro · ETT Geotech — Run-ийн мэдээлэл
   Өгөгдөл: Survey123 «R1 Geotech Drilling Run Photos» (ArcGIS Online)
     0: ROCK RUN PHOTOS (өдөр, цооног, бүртгэгч, дээжлэгч, цаг агаар)
     1: run_repeat (run бүр — гүн, урт, хэсэг, ач холбогдол, чиглэл/RQD тэмдэглэгээ, зураг)
   Нэвтрэлт: ArcGIS OAuth (ЭТТ төвийн нийтлэг апп). Хуудас өгөгдөл хадгалахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    svc: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/service_c8efe5127ff14b08829de32219ec6bf5/FeatureServer',
    formItemId: '178af6b90f9c4a66acbf7cff0e479e75',
    tzOffsetH: 8,
    refreshMin: 10,
    pageSize: 100,
    gapTol: 0.05     // м — дараалсан run-ийн хоорондох зөрүүг тасалдал гэж үзэх босго
  };
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Run-ийн мэдээлэл · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Run-ийн мэдээлэл',
      asof: 'Сүүлийн бүртгэл: {0} · {1} run · {2} цооног', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      'tab.overview': 'Тойм', 'tab.holes': 'Цооногоор', 'tab.runs': 'Run-ий жагсаалт', 'tab.daily': 'Өдрөөр', 'tab.dq': 'Өгөгдлийн чанар',
      filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', 'f.period': 'Хугацаа', 'f.from': 'Эхлэх', 'f.to': 'Дуусах', 'f.holes': 'Цооног', 'f.none': 'Бүгдийг арилгах', 'f.all': 'Бүгдийг сонгох',
      'f.unit': 'Хэсэг', 'f.zone': 'Ач холбогдол', 'f.phase': 'Үе шат', 'p.7': '7 хоног', 'p.30': '30 хоног', 'p.90': '90 хоног', 'p.month': 'Энэ сар', 'p.all': 'Бүгд',
      loading: 'Өгөгдөл ачаалж байна…', nonstd: 'стандарт бус', noData: 'Сонгосон шүүлтүүрт run алга.', unknown: 'Тодорхойгүй', other: 'Бусад', yes: 'Тийм', no: 'Үгүй',
      'k.runs': 'Нийт run', 'k.holes': 'Цооног', 'k.len': 'Зурагжуулсан урт', 'k.flags': 'Чиглэл тэмдэглэсэн', 'k.photo': 'Зураг',
      'k.last7': 'Сүүлийн 7 хоногт: {0}', 'k.active': 'Сүүлийн 7 хоногт идэвхтэй: {0}', 'k.avgLen': 'Дундаж run: {0} м', 'k.rqd': 'RQD баталгаажсан: {0}',
      'k.perRun': 'Run бүрт дунджаар {0}', 'k.noPhoto': 'Зураггүй run: {0}', 'k.photoLoading': 'Зураг шалгаж байна…', 'k.m7': 'Сүүлийн 7 хоногт: {0} м',
      'c.weekly': 'Долоо хоног бүрийн зурагжуулсан урт (м)', 'c.weeks': '· {0} долоо хоног', 'c.sessions': 'Сүүлийн бүртгэлүүд', 'c.unit': 'Хэсгээр (метр)', 'c.people': 'Бүртгэсэн хүмүүс (run)',
      'c.len': 'Run-ий урт', 'c.dir': 'Чиглэлийн тэмдэглэгээ', 'c.rqd': 'RQD баталгаажуулалт', 'c.week': '{0} – {1}', 'c.total': 'Нийт', 'c.runs': 'run', 'c.logger': 'Логгер', 'c.sampler': 'Дээжлэгч',
      'z.1': 'Гол анхаарах', 'z.2': 'Анхаарах',
      'h.title': 'Цооног тус бүрийн run', 'h.hint': 'Мөр дээр дарж цооногийн run-ий баганыг харна. Улаан зурвас — зурагжуулаагүй тасалдал.',
      'col.hole': 'Цооног', 'col.runs': 'Run', 'col.depth': 'Гүний хүрээ, м', 'col.len': 'Нийт урт, м', 'col.cover': 'Бүрхэлт', 'col.gaps': 'Тасалдал', 'col.dates': 'Огноо', 'col.days': 'Өдөр',
      'col.dir': 'Чиглэл', 'col.rqd': 'RQD', 'col.photo': 'Зураг', 'col.issues': 'Асуудал', 'col.date': 'Огноо', 'col.no': '№', 'col.run': 'Run', 'col.fromto': 'Гүн, м', 'col.l': 'Урт, м',
      'col.unit': 'Хэсэг', 'col.unitName': 'Хэсгийн нэр', 'col.zone': 'Ач холб.', 'col.flags': 'Тэмдэглэгээ', 'col.note': 'Тэмдэглэл', 'col.edit': '', 'col.value': 'Утга', 'col.who': 'Бүртгэсэн', 'col.weather': 'Цаг агаар', 'col.phase': 'Үе шат',
      'col.logger': 'Логгер', 'col.sampler': 'Дээжлэгч', 'col.photos': 'Зураг, ш',
      'hd.meta': '{0} run · {1}–{2} м · нийт {3} м · бүрхэлт {4}', 'hd.gaps': 'Тасалдал: {0} ({1} м)', 'hd.strip.unit': 'Хэсэг', 'hd.strip.zone': 'Ач холб.', 'hd.strip.flag': 'Тэмд.',
      'hd.who': 'Бүртгэсэн: {0}', 'hd.3d': '3D орчинд харах ↗', 'hd.gap': 'Тасалдал', 'hd.flagOk': 'Чиглэл ба RQD тэмдэглэсэн', 'hd.flagPart': 'Аль нэг нь «Үгүй»', 'hd.flagNone': 'Бичигдээгүй',
      'r.title': 'Run-ий жагсаалт', 'r.search': 'Цооног, гүн, тэмдэглэл, хүнээр хайх', 'r.count': '{0} run', 'r.page': '{0}–{1} / {2}', prev: '‹ Өмнөх', next: 'Дараах ›',
      'r.lbl': 'Run {0}', 'r.pick': 'Жагсаалтаас run сонгоно уу', 'r.noPhoto': 'Энэ run-д зураг хавсаргаагүй', 'r.noPhotoShort': 'зураггүй', 'r.keys': '↑ ↓ — дараагийн run · ← → — дараагийн зураг',
      'd.title': 'Өдөр тутмын бүртгэл', 'd.hint': 'Өдөр бүр аль цооногийн хэдэн run зурагжуулсан, хэн бүртгэсэн.', 'd.sub': '{0} өдөр · {1} бүртгэл', 'd.tot': '{0} run · {1} м · {2} цооног',
      edit: 'Засах ↗', photo: 'Зураг', 'ph.loading': 'Ачаалж байна…', 'ph.err': 'Зураг ачаалагдсангүй', 'ph.open': 'Бүтэн хэмжээгээр татах', 's.zoom': 'Бүтэн дэлгэцээр',
      'z.in': 'Томруулах (+)', 'z.out': 'Жижигрүүлэх (−)', 'z.fit': 'Анхны хэмжээ (0)', 'z.hint': 'Хулганы дугуйгаар томруулж, чирж зөөнө · 2 дарвал томорно', 'ph.n': '{0} / {1}', 'ph.none': '–',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Асуудал илрээгүй', 'sev.critical': 'Ноцтой', 'sev.serious': 'Чухал', 'sev.warning': 'Анхааруулга', 'sev.info': 'Мэдээлэл',
      'dq.interval': 'Гүний интервал буруу (хүртэл ≤ эхлэх)', 'dq.interval.w': 'Run-ий «To» гүн «From»-оос их байх ёстой.',
      'dq.dup': 'Давхардсан run', 'dq.dup.w': 'Нэг цооногт ижил гүнтэй run хоёр ба түүнээс олон удаа бүртгэгдсэн.',
      'dq.overlap': 'Нэг цооногт давхцсан run', 'dq.overlap.w': 'Өмнөх run-ий «To» гүнээс өмнө дараагийн run эхэлсэн.',
      'dq.gap': 'Run хоорондын тасалдал', 'dq.gap.w': 'Өмнөх run дууссан гүн ба дараагийн run эхэлсэн гүний хооронд зурагжуулаагүй хэсэг бий.',
      'dq.unit': 'Хэсгийн код стандарт жагсаалтад байхгүй', 'dq.unit.w': 'OV, MR, IR, CO, IF, MF, IB-ээс өөр код бичигдсэн (жишээ нь BA).',
      'dq.nounit': 'Хэсэг бичигдээгүй', 'dq.nounit.w': 'Run-ий хэсэг (Unit) хоосон.',
      'dq.hole': 'Run-ий цооног бүртгэлийн цооногоос ялгаатай', 'dq.hole.w': 'Run-ий мөрийн цооног ба толгой бүртгэлийн цооног зөрсөн.',
      'dq.thk': 'Урт (Thk) гүнтэй таарахгүй', 'dq.thk.w': 'Thk ≠ To − From (2 см-ээс их зөрүү).',
      'dq.long': 'Хэт урт run (6 м-ээс их)', 'dq.long.w': 'Нэг run-ий урт 6 м-ээс их бичигдсэн — гүнээ шалгана уу.',
      'dq.photo': 'Зураггүй run', 'dq.photo.w': 'Маягтад run-ий зураг хавсаргаагүй.',
      'dq.dir': 'Чиглэл тэмдэглээгүй', 'dq.dir.w': '«Direction Marked» = No эсвэл хоосон.',
      'dq.rqd': 'RQD баталгаажаагүй', 'dq.rqd.w': '«RQD Verified» = No эсвэл хоосон.',
      'exp.btn': 'Тайлан татах', 'exp.title': 'Тайлан татах', 'exp.fmt': 'Файлын төрөл', 'exp.xlsx': 'Run, цооног, өдөр, чанарын шалгалт — тусдаа хуудсаар', 'exp.xlsxNA': 'Run, цооног, өдөр — тусдаа хуудсаар', 'exp.csv': 'Run-ий жагсаалт, бусад программд',
      'exp.scope': 'Одоогийн шүүлтүүрээр: {0} run, {1} цооног, {2} – {3}.', 'exp.go': 'Татах', cancel: 'Болих', 'exp.busy': 'Бэлтгэж байна…', 'exp.done': 'Татаж авлаа ✓', 'exp.err': 'Алдаа: {0}',
      'sh.runs': 'Run', 'sh.holes': 'Цооног', 'sh.daily': 'Өдрөөр', 'sh.dq': 'Чанар', 'sh.gaps': 'Тасалдал',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.p': '', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}',
      'u.m': 'м', 'u.pcs': 'ш', wd: ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя']
    },
    en: {
      docTitle: 'Run info · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Run info',
      asof: 'Latest record: {0} · {1} runs · {2} holes', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      'tab.overview': 'Overview', 'tab.holes': 'By hole', 'tab.runs': 'Run list', 'tab.daily': 'By day', 'tab.dq': 'Data quality',
      filters: 'Filters', clear: 'Clear', 'f.period': 'Period', 'f.from': 'From', 'f.to': 'To', 'f.holes': 'Hole', 'f.none': 'Clear all', 'f.all': 'Select all',
      'f.unit': 'Unit', 'f.zone': 'Priority', 'f.phase': 'Phase', 'p.7': '7 days', 'p.30': '30 days', 'p.90': '90 days', 'p.month': 'This month', 'p.all': 'All',
      loading: 'Loading data…', nonstd: 'non-standard', noData: 'No runs for the selected filters.', unknown: 'Not recorded', other: 'Other', yes: 'Yes', no: 'No',
      'k.runs': 'Runs', 'k.holes': 'Holes', 'k.len': 'Photographed length', 'k.flags': 'Direction marked', 'k.photo': 'Photos',
      'k.last7': 'Last 7 days: {0}', 'k.active': 'Active in last 7 days: {0}', 'k.avgLen': 'Average run: {0} m', 'k.rqd': 'RQD verified: {0}',
      'k.perRun': '{0} per run on average', 'k.noPhoto': 'Runs without photo: {0}', 'k.photoLoading': 'Checking photos…', 'k.m7': 'Last 7 days: {0} m',
      'c.weekly': 'Photographed length per week (m)', 'c.weeks': '· {0} weeks', 'c.sessions': 'Latest records', 'c.unit': 'By unit (metres)', 'c.people': 'People recording (runs)',
      'c.len': 'Run length', 'c.dir': 'Direction marking', 'c.rqd': 'RQD verification', 'c.week': '{0} – {1}', 'c.total': 'Total', 'c.runs': 'runs', 'c.logger': 'Logger', 'c.sampler': 'Sampler',
      'z.1': 'Critical', 'z.2': 'Important',
      'h.title': 'Runs by hole', 'h.hint': 'Click a row to see the hole’s run column. Red bands are depth not photographed.',
      'col.hole': 'Hole', 'col.runs': 'Runs', 'col.depth': 'Depth range, m', 'col.len': 'Total length, m', 'col.cover': 'Coverage', 'col.gaps': 'Gaps', 'col.dates': 'Dates', 'col.days': 'Days',
      'col.dir': 'Direction', 'col.rqd': 'RQD', 'col.photo': 'Photo', 'col.issues': 'Issues', 'col.date': 'Date', 'col.no': '#', 'col.run': 'Run', 'col.fromto': 'Depth, m', 'col.l': 'Length, m',
      'col.unit': 'Unit', 'col.unitName': 'Unit name', 'col.zone': 'Priority', 'col.flags': 'Marks', 'col.note': 'Note', 'col.edit': '', 'col.value': 'Value', 'col.who': 'Recorded by', 'col.weather': 'Weather', 'col.phase': 'Phase',
      'col.logger': 'Logger', 'col.sampler': 'Sampler', 'col.photos': 'Photos',
      'hd.meta': '{0} runs · {1}–{2} m · total {3} m · coverage {4}', 'hd.gaps': 'Gaps: {0} ({1} m)', 'hd.strip.unit': 'Unit', 'hd.strip.zone': 'Priority', 'hd.strip.flag': 'Marks',
      'hd.who': 'Recorded by: {0}', 'hd.3d': 'View in 3D ↗', 'hd.gap': 'Gap', 'hd.flagOk': 'Direction and RQD marked', 'hd.flagPart': 'One of them “No”', 'hd.flagNone': 'Not recorded',
      'r.title': 'Run list', 'r.search': 'Search hole, depth, note, person', 'r.count': '{0} runs', 'r.page': '{0}–{1} of {2}', prev: '‹ Previous', next: 'Next ›',
      'r.lbl': 'Run {0}', 'r.pick': 'Select a run in the list', 'r.noPhoto': 'No photo attached to this run', 'r.noPhotoShort': 'no photo', 'r.keys': '↑ ↓ — next run · ← → — next photo',
      'd.title': 'Daily record', 'd.hint': 'Which hole’s runs were photographed each day, and who recorded them.', 'd.sub': '{0} days · {1} records', 'd.tot': '{0} runs · {1} m · {2} holes',
      edit: 'Edit ↗', photo: 'Photo', 'ph.loading': 'Loading…', 'ph.err': 'Photo did not load', 'ph.open': 'Download full size', 's.zoom': 'Full screen',
      'z.in': 'Zoom in (+)', 'z.out': 'Zoom out (−)', 'z.fit': 'Fit (0)', 'z.hint': 'Scroll to zoom, drag to pan · double-click to zoom', 'ph.n': '{0} of {1}', 'ph.none': '–',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found', 'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.interval': 'Invalid depth interval (To ≤ From)', 'dq.interval.w': 'A run’s To depth must be greater than its From depth.',
      'dq.dup': 'Duplicate run', 'dq.dup.w': 'A run with the same depths was recorded more than once in one hole.',
      'dq.overlap': 'Overlapping runs in a hole', 'dq.overlap.w': 'A run starts before the previous run’s To depth.',
      'dq.gap': 'Gap between runs', 'dq.gap.w': 'Depth between the end of one run and the start of the next was not photographed.',
      'dq.unit': 'Unit code not in the standard list', 'dq.unit.w': 'A code other than OV, MR, IR, CO, IF, MF, IB was recorded (e.g. BA).',
      'dq.nounit': 'Unit missing', 'dq.nounit.w': 'The run’s unit is empty.',
      'dq.hole': 'Run hole differs from the record hole', 'dq.hole.w': 'The repeat row’s hole and the parent record’s hole disagree.',
      'dq.thk': 'Thk does not match the depths', 'dq.thk.w': 'Thk ≠ To − From (more than 2 cm apart).',
      'dq.long': 'Run too long (over 6 m)', 'dq.long.w': 'A run longer than 6 m was recorded — check the depths.',
      'dq.photo': 'Run without photo', 'dq.photo.w': 'No run photo attached in the form.',
      'dq.dir': 'Direction not marked', 'dq.dir.w': 'Direction Marked = No or empty.',
      'dq.rqd': 'RQD not verified', 'dq.rqd.w': 'RQD Verified = No or empty.',
      'exp.btn': 'Download report', 'exp.title': 'Download report', 'exp.fmt': 'File type', 'exp.xlsx': 'Runs, holes, days, data checks — one sheet each', 'exp.xlsxNA': 'Runs, holes, days — one sheet each', 'exp.csv': 'Run list for other software',
      'exp.scope': 'Current filters: {0} runs, {1} holes, {2} – {3}.', 'exp.go': 'Download', cancel: 'Cancel', 'exp.busy': 'Preparing…', 'exp.done': 'Downloaded ✓', 'exp.err': 'Error: {0}',
      'sh.runs': 'Runs', 'sh.holes': 'Holes', 'sh.daily': 'By day', 'sh.dq': 'Data quality', 'sh.gaps': 'Gaps',
      'signin.h': 'Sign-in required', 'signin.p': '', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}',
      'u.m': 'm', 'u.pcs': '', wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    }
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dr_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dr_' + k, JSON.stringify(v)); } catch (e) { /* хаалттай */ } }
  };
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  function t(k, ...a) {
    const L = I18N[LANG], v = (k in L) ? L[k] : (k in I18N.mn ? I18N.mn[k] : k);
    return typeof v === 'string' ? v.replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : '')) : v;
  }

  /* ---------------- Туслах ---------------- */
  const fmt = (v, d = 1) => (v == null || !isFinite(v)) ? '–' : Number(v).toLocaleString('en-US', { maximumFractionDigits: d });
  const fmtI = (v) => fmt(v, 0);
  const fmt2 = (v) => (v == null || !isFinite(v)) ? '–' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
  const ubDate = (ms) => new Date(ms + CONFIG.tzOffsetH * 3600e3).toISOString().slice(0, 10);
  const ubNow = () => new Date(Date.now() + CONFIG.tzOffsetH * 3600e3).toISOString().slice(11, 16);
  const toMs = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const addDays = (s, n) => new Date(toMs(s) + n * DAY).toISOString().slice(0, 10);
  const weekday = (s) => new Date(toMs(s)).getUTCDay();
  const weekStart = (s) => addDays(s, -((weekday(s) + 6) % 7));
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(s, style) {
    if (!s) return '–';
    const y = s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (LANG === 'en') return style === 'short' ? d + ' ' + MONTHS_EN[m - 1] : d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
    return style === 'short' ? String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0') : y + '.' + String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0');
  }
  const fmtDateAuto = (s) => (s && DATA_MAX && s.slice(0, 4) === DATA_MAX.slice(0, 4)) ? fmtDate(s, 'short') : fmtDate(s);
  function el(tag, attrs, parent, text) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) { if (attrs[k] == null) continue; if (k === 'class') e.className = attrs[k]; else if (k === 'style') e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function S(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function nice(max, n) {
    n = n || 5; max = Math.max(max, 1e-9);
    const raw = max / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    const top = Math.ceil(max / step - 1e-9) * step, ticks = [];
    for (let v = 0; v <= top + 1e-9; v += step) ticks.push(+v.toFixed(6));
    return { top, ticks };
  }
  function colPath(x, y, w, h, r) { if (h <= 0) return ''; r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; }
  function hbarPath(x, y, w, h, r) { if (w <= 0) return ''; r = Math.min(r, w, h / 2); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`; }
  const num = (v) => (v == null || v === '' || !isFinite(+v)) ? null : +v;
  const normG = (g) => String(g || '').replace(/[{}]/g, '').toLowerCase();
  const normHole = (h) => String(h || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_');
  const tip = () => $('tip');
  function tipShow(x, y, build) {
    const T = tip(); T.innerHTML = ''; build(T); T.style.display = 'block';
    const pad = 14, w = T.offsetWidth, h = T.offsetHeight;
    let left = x + pad, top = y + pad;
    if (left + w > innerWidth - 8) left = x - w - pad;
    if (top + h > innerHeight - 8) top = y - h - pad;
    T.style.left = Math.max(4, left) + 'px'; T.style.top = Math.max(4, top) + 'px';
  }
  function tipHide() { tip().style.display = 'none'; }
  function tipHead(T, text) { el('div', { class: 'th' }, T, text); }
  function tipRow(T, color, value, label) { const r = el('div', { class: 'tr' }, T); const k = el('span', { class: 'k box' }, r); k.style.background = color || 'transparent'; el('b', null, r, value); el('span', null, r, label); }
  function tipSep(T) { el('div', { class: 'sepl' }, T); }
  function bindTip(node, build) {
    node.addEventListener('pointermove', (e) => tipShow(e.clientX, e.clientY, build));
    node.addEventListener('pointerleave', tipHide);
    node.addEventListener('focus', () => { const b = node.getBoundingClientRect(); tipShow(b.right, b.top, build); });
    node.addEventListener('blur', tipHide);
  }
  function legend(box, items) {
    box.innerHTML = '';
    items.forEach((it) => { const s = el('span', null, box); const i = el('i', null, s); i.style.background = it.color; s.appendChild(document.createTextNode(it.label)); });
  }

  /* ---------------- Ангилал, өнгө ---------------- */
  // Хэсгийн код — «Чулуулгийн дээжлэлт»-тэй ижил стандарт жагсаалт, өнгө (dataviz: тогтсон дараалал)
  const UNIT_ORDER = ['OV', 'MR', 'IR', 'CO', 'IF', 'MF', 'IB'];
  const UNIT_COLOR = { OV: '#257de0', MR: '#f47230', IR: '#00b894', CO: '#f2a600', IF: '#ee7fac', MF: '#008a17', IB: '#6a4ce2' };
  const UNIT_NAME = {
    OV: { mn: 'Хучаас', en: 'Overburden' }, MR: { mn: 'Үндсэн тааз', en: 'Main roof' }, IR: { mn: 'Гол тааз', en: 'Immediate roof' },
    CO: { mn: 'Нүүрсний давхраас', en: 'Seam' }, IF: { mn: 'Гол ул', en: 'Immediate floor' }, MF: { mn: 'Үндсэн ул', en: 'Main floor' },
    IB: { mn: 'Давхраас хоорондын чулуулаг', en: 'Interburden' }
  };
  const GRAY = '#9aa4ad';
  const ZONE_COLOR = { 1: '#f47230', 2: '#257de0' };
  const YES = '#2e8540', NO = '#f18a59', GAP = '#dc3c3d';
  const ROLE_COLOR = { logger: '#6a4ce2', sampler: '#00a88f' };
  const unitColor = (u) => UNIT_COLOR[u] || GRAY;
  const unitStd = (u) => UNIT_ORDER.includes(u);
  const unitLbl = (u) => !u ? t('unknown') : (UNIT_NAME[u] ? UNIT_NAME[u][LANG] : u);
  const unitLong = (u) => !u ? t('unknown') : (UNIT_NAME[u] ? u + ' · ' + UNIT_NAME[u][LANG] : u + ' · ' + t('nonstd'));
  const zoneLbl = (z) => (z === '1' || z === '2' ? t('z.' + z) : t('unknown'));
  const ynLbl = (v) => v === 'Yes' ? t('yes') : v === 'No' ? t('no') : t('unknown');
  const flagOf = (r) => (r.dir === 'Yes' && r.rqd === 'Yes') ? 'ok' : (r.dir === 'No' || r.rqd === 'No') ? 'part' : 'none';
  const FLAG_COLOR = { ok: YES, part: NO, none: GRAY };

  /* ---------------- Домэйн (маягтын сонголтууд) ---------------- */
  const DOM = {};
  const CYR = /[Ѐ-ӿ]/;
  const cap = (x) => x ? x.charAt(0).toUpperCase() + x.slice(1) : x;
  function bal(x) {
    x = String(x || '').trim();
    while (x.endsWith(')') && (x.match(/\)/g) || []).length > (x.match(/\(/g) || []).length) x = x.slice(0, -1).trim();
    return x;
  }
  function parseName(code, name) {
    if (String(code).toLowerCase() === 'other') return { en: 'Other', mn: 'Бусад' };
    let s = bal(name == null ? code : name);
    let m = /^[A-Z0-9]{1,5}\s*\((.*)\)$/.exec(s);
    if (m) s = bal(m[1]);
    else if ((m = /^[A-Z]{1,5}\s+(?!\()(.*)$/.exec(s)) && /[a-zЀ-ӿ]/.test(m[1])) s = m[1].trim();
    let en = s, mn = s;
    const k = s.indexOf('/');
    if (k > 0) { en = s.slice(0, k).trim(); mn = s.slice(k + 1).trim() || en; }
    else if ((m = /^(.*)\s*\(([^()]*)\)$/.exec(s))) { en = m[1].trim(); mn = CYR.test(m[2]) ? m[2].trim() : s; }
    en = bal(en) || String(code); mn = bal(mn) || en;
    return { en: cap(en), mn: CYR.test(mn) ? cap(mn) : cap(en) };
  }
  function loadDomains(fields) {
    (fields || []).forEach((f) => {
      if (!f.domain || !f.domain.codedValues) return;
      const m = DOM[f.name] || (DOM[f.name] = new Map());
      f.domain.codedValues.forEach((c) => m.set(String(c.code), parseName(c.code, c.name)));
    });
  }
  function lbl(field, code) {
    if (code == null || code === '') return t('unknown');
    const d = DOM[field] && DOM[field].get(String(code));
    return d ? d[LANG] : String(code);
  }
  // Хүний нэр: кодыг (AME, PUK…) маягтын нэрээр, «Бусад» бол бичсэн нэрээр
  const person = (field, code) => code ? lbl(field, code) : '';
  const who = (p) => p ? [person('logger', p.logger), person('sampler', p.sampler)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ') : '';
  const runTitle = (r) => r.hole + ' · ' + fmt2(r.from) + '–' + fmt2(r.to) + ' ' + t('u.m');

  /* ---------------- Төлөв ---------------- */
  let API = null, RECS = [], FREC = [], PAR = new Map(), HOLES = [], DATA_MIN = null, DATA_MAX = null, LAST = 0, USER = '';
  const ATT = new Map(); let ATT_DONE = false;
  const BLOBS = new Map();
  const F = { preset: 'all', from: null, to: null, exHoles: new Set(), exUnits: new Set(), exZones: new Set(), exPhase: new Set() };
  let TAB = 'overview', SELHOLE = null;
  const SS = { key: 'date', dir: -1, q: '', page: 0 };

  /* ---------------- Өгөгдөл ---------------- */
  const P_FIELDS = 'objectid,globalid,_date,weather,phase,drillhole_id,drillhole_id_other,logger,logger_other,sampler,sampler_other,CreationDate';
  const R_FIELDS = 'objectid,globalid,parentglobalid,_from,_to,thk,direction_marked,rqd_verified,zone,unit,hole_id,additional_text,CreationDate';
  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, Object.assign({ where: '1=1', returnGeometry: false, orderByFields: 'objectid', resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(feats.map((f) => f.attributes));
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  // Лабын нэмэлт шинжилгээний тусдаа ажлын цооногууд — жагсаалтад оруулахгүй (../shared/tools.js)
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map(normHole));
  function parseParent(a) {
    const ms = a._date || a.CreationDate || null;
    const hole = (a.drillhole_id === 'other' ? a.drillhole_id_other : a.drillhole_id) || '';
    return {
      oid: a.objectid, gid: normG(a.globalid), ms, date: ms ? ubDate(ms) : null, hole: normHole(hole),
      logger: a.logger === 'other' ? (a.logger_other || null) : (a.logger || null), sampler: a.sampler === 'other' ? (a.sampler_other || null) : (a.sampler || null),
      phase: a.phase || null, weather: a.weather || null
    };
  }
  function parseRun(a) {
    const p = PAR.get(normG(a.parentglobalid)) || null;
    const raw = a.hole_id && a.hole_id !== 'other' ? normHole(a.hole_id) : '';
    const hole = raw || (p && p.hole) || '';
    const from = num(a._from), to = num(a._to);
    const ms = (p && p.ms) || a.CreationDate || null;
    const u = String(a.unit || '').trim().toUpperCase();
    return {
      oid: a.objectid, gid: normG(a.globalid), p, hole, raw, from, to,
      len: (from != null && to != null) ? +(to - from).toFixed(3) : null, thk: num(a.thk),
      zone: a.zone == null || a.zone === '' ? null : String(a.zone), unit: u || null,
      dir: a.direction_marked || null, rqd: a.rqd_verified || null, note: String(a.additional_text || '').trim(),
      ms, date: ms ? ubDate(ms) : null, no: null
    };
  }
  function ingest(parents, runs) {
    PAR = new Map(parents.map(parseParent).map((p) => [p.gid, p]));
    RECS = runs.map(parseRun).filter((r) => !LAB_ONLY.has(r.hole)).sort((a, b) => (a.hole.localeCompare(b.hole)) || ((a.from == null ? 1e9 : a.from) - (b.from == null ? 1e9 : b.from)) || (a.oid - b.oid));
    // Цооног доторх run-ий дугаар (гүнээр эрэмбэлсэн дараалал)
    let cur = null, k = 0; RECS.forEach((r) => { if (r.hole !== cur) { cur = r.hole; k = 0; } r.no = ++k; });
    const ds = RECS.map((r) => r.date).filter(Boolean).sort();
    DATA_MIN = ds[0] || null; DATA_MAX = ds[ds.length - 1] || null;
    const hm = new Map(); RECS.forEach((r) => hm.set(r.hole, (hm.get(r.hole) || 0) + 1));
    HOLES = [...hm].sort((a, b) => a[0].localeCompare(b[0])).map(([h, n]) => ({ h, n }));
    LAST = Date.now(); ISSUE_CACHE = null;
  }
  async function loadData(isRefresh) {
    const main = $('main'); if (isRefresh) main.classList.add('busy');
    $('refreshBtn').disabled = true;
    try {
      const [m0, m1] = await Promise.all([API.get(CONFIG.svc + '/0'), API.get(CONFIG.svc + '/1')]);
      loadDomains(m0.fields); loadDomains(m1.fields);
      const [ps, rs] = await Promise.all([queryAll(CONFIG.svc + '/0', { outFields: P_FIELDS }), queryAll(CONFIG.svc + '/1', { outFields: R_FIELDS })]);
      ingest(ps, rs);
      if (!F.from || F.preset !== 'custom') setPreset(F.preset === 'custom' ? 'all' : F.preset);
      showError(''); $('loading').style.display = 'none';
      renderFilters(); update(); deepGo();
      if (ADMIN && WANT_DQ) setTab('dq', true);
      ATT_DONE = false; loadAttachments().then(() => { ATT_DONE = true; ISSUE_CACHE = null; renderTab(); });
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
  // Зургийн жагсаалт: 250-аар багцлан, 3 зэрэг; түр алдаа гарвал 2 удаа дахин оролдоно
  const ATT_MISS = new Set();
  async function loadAttachments() {
    const ids = RECS.map((r) => r.oid), batches = [];
    for (let i = 0; i < ids.length; i += 250) batches.push(ids.slice(i, i + 250));
    const one = async (b) => {
      for (let k = 0; k < 3; k++) {
        try {
          const d = await API.get(CONFIG.svc + '/1/queryAttachments', { objectIds: b.join(','), returnMetadata: false });
          if (d && d.error) throw new Error(d.error.message || 'att');
          const seen = new Set();
          (d.attachmentGroups || []).forEach((g) => {
            seen.add(g.parentObjectId);
            ATT.set(g.parentObjectId, (g.attachmentInfos || []).filter((a) => /^image\//i.test(a.contentType || 'image/')).sort((x, y) => x.id - y.id).map((a) => ({ id: a.id, name: a.name, url: CONFIG.svc + '/1/' + g.parentObjectId + '/attachments/' + a.id })));
          });
          b.forEach((id) => { ATT_MISS.delete(id); if (!seen.has(id)) ATT.delete(id); });
          return;
        } catch (e) { await new Promise((r) => setTimeout(r, 700 * (k + 1))); }
      }
      b.forEach((id) => ATT_MISS.add(id));
    };
    let next = 0;
    await Promise.all([0, 1, 2].map(async () => { while (next < batches.length) await one(batches[next++]); }));
  }
  const nPh = (r) => (ATT.get(r.oid) || []).length;
  const noPhoto = (r) => ATT_DONE && !ATT_MISS.has(r.oid) && !nPh(r);
  function showError(msg) { const b = $('errbox'); b.textContent = msg || ''; b.style.display = msg ? 'block' : 'none'; if (msg) $('loading').style.display = 'none'; }

  /* ---------------- Шүүлтүүр ---------------- */
  function setPreset(p) {
    F.preset = p;
    const end = DATA_MAX || new Date().toISOString().slice(0, 10);
    if (p === 'all') { F.from = DATA_MIN || end; F.to = end; }
    else if (p === 'month') { F.from = end.slice(0, 8) + '01'; F.to = end; }
    else { F.from = addDays(end, -(+p - 1)); F.to = end; }
    if (DATA_MIN && F.from < DATA_MIN) F.from = DATA_MIN;
  }
  const key = (v) => (v == null || v === '' ? '__none' : v);
  const phaseOf = (r) => r.p ? r.p.phase : null;
  function passBase(r) {
    return !F.exHoles.has(r.hole) && !F.exUnits.has(key(r.unit)) && !F.exZones.has(key(r.zone)) && !F.exPhase.has(key(phaseOf(r)));
  }
  const inPeriod = (r) => !r.date || (r.date >= F.from && r.date <= F.to);
  function compute() { FREC = RECS.filter((r) => passBase(r) && inPeriod(r)); }
  function chkRow(box, label, count, checked, onChange, color) {
    const lab = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    if (color) { const d = el('span', { class: 'dot' }, lab); d.style.background = color; d.style.borderRadius = '2px'; }
    el('span', null, lab, label);
    el('span', { class: 'meta' }, lab, fmtI(count));
  }
  // Цооногийн жагсаалт — лабын хуудасны загвар (shared/holepick.js)
  function renderHolePick() {
    const hl = $('holeList');
    const items = HOLES.map(({ h, n }) => ({ key: h, label: h || t('unknown'), meta: fmtI(n), lab: LAB_ONLY.has(h) }));
    items.sort((a, b) => (a.lab ? 1 : 0) - (b.lab ? 1 : 0));
    if (window.ETTHolePick) ETTHolePick.render(hl, { id: 'run-info', lang: LANG, items, ex: F.exHoles, onChange: () => { renderHolePick(); update(); } });
    $('holesToggle').style.display = 'none';
  }
  function renderFilters() {
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    $('dFrom').min = $('dTo').min = DATA_MIN || ''; $('dFrom').max = $('dTo').max = DATA_MAX || '';
    renderHolePick();
    const cnt = (fn) => { const m = new Map(); RECS.forEach((r) => { const k = key(fn(r)); m.set(k, (m.get(k) || 0) + 1); }); return m; };
    const uc = cnt((r) => r.unit), ul = $('unitList'); ul.innerHTML = '';
    [...UNIT_ORDER, ...[...uc.keys()].filter((k) => !UNIT_ORDER.includes(k)).sort()].filter((u) => uc.get(u)).forEach((u) =>
      chkRow(ul, u === '__none' ? t('unknown') : unitLong(u), uc.get(u), !F.exUnits.has(u), (on) => { if (on) F.exUnits.delete(u); else F.exUnits.add(u); update(); }, unitColor(u)));
    const zc = cnt((r) => r.zone), zl = $('zoneList'); zl.innerHTML = '';
    ['1', '2', '__none'].filter((z) => zc.get(z)).forEach((z) => chkRow(zl, z === '__none' ? t('unknown') : zoneLbl(z), zc.get(z), !F.exZones.has(z), (on) => { if (on) F.exZones.delete(z); else F.exZones.add(z); update(); }, ZONE_COLOR[z] || GRAY));
    const pc = cnt(phaseOf), pl = $('phaseList'); pl.innerHTML = '';
    [...pc.keys()].sort((a, b) => (a === '__none') - (b === '__none') || (a === 'other') - (b === 'other') || a.localeCompare(b)).forEach((p) =>
      chkRow(pl, p === '__none' ? t('unknown') : lbl('phase', p), pc.get(p), !F.exPhase.has(p), (on) => { if (on) F.exPhase.delete(p); else F.exPhase.add(p); update(); }));
  }
  function update() {
    compute();
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    $('holesToggle').textContent = F.exHoles.size ? t('f.all') : t('f.none');
    const lastP = [...PAR.values()].filter((p) => p.date && !LAB_ONLY.has(p.hole)).sort((a, b) => b.ms - a.ms)[0];
    $('asof').textContent = t('asof', fmtDate(lastP ? lastP.date : DATA_MAX), fmtI(RECS.length), fmtI(HOLES.length));
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    renderTab();
  }

  /* ---------------- Табууд ---------------- */
  const TABS = ['overview', 'holes', 'runs', 'daily', 'dq'];
  // Эрх: «Өгөгдлийн чанар» таб, «Засах» товч, асуудлын тэмдэг зөвхөн байгууллагын Administrator-т (body.is-admin)
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    document.querySelectorAll('[data-i18n="exp.xlsx"],[data-i18n="exp.xlsxNA"]').forEach((n) => { n.dataset.i18n = ADMIN ? 'exp.xlsx' : 'exp.xlsxNA'; n.textContent = t(n.dataset.i18n); });
    if (ADMIN && WANT_DQ && RECS.length) { setTab('dq'); return; }
    if (!ADMIN && TAB === 'dq') setTab('overview');
  }
  function setTab(name, noHash) {
    if (!TABS.includes(name)) name = 'overview';
    if (name === 'dq' && !ADMIN) { WANT_DQ = true; name = 'overview'; noHash = true; } else WANT_DQ = false;
    TAB = name;
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.id === 't-' + name)));
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.id === 'p-' + name));
    if (!noHash) history.replaceState(null, '', '#' + name);
    tipHide(); renderTab();
  }
  function renderTab() {
    if (!RECS.length) return;
    if (TAB === 'overview') renderOverview();
    else if (TAB === 'holes') renderHoles();
    else if (TAB === 'runs') renderRuns();
    else if (TAB === 'daily') renderDaily();
    else if (TAB === 'dq') renderDQ();
  }

  /* ---------------- 1. Тойм ---------------- */
  function kpi(box, label, value, unit, lines) {
    const c = el('div', { class: 'card kpi' }, box);
    el('div', { class: 'lbl' }, c, label);
    const v = el('div', { class: 'val' }, c, value); if (unit) el('small', null, v, unit);
    (lines || []).forEach((l) => el('div', { class: 'sub2' }, c, l));
    return c;
  }
  const sumLen = (rs) => rs.reduce((a, r) => a + (r.len > 0 ? r.len : 0), 0);
  function renderOverview() {
    const box = $('kpis'); box.innerHTML = '';
    if (!FREC.length) { el('div', { class: 'card empty' }, box, t('noData')); }
    const n = FREC.length, end = F.to, s7 = addDays(end, -6);
    const last7 = FREC.filter((r) => r.date && r.date >= s7 && r.date <= end);
    const holes = new Set(FREC.map((r) => r.hole));
    const len = sumLen(FREC), lens = FREC.filter((r) => r.len > 0);
    const dirY = FREC.filter((r) => r.dir === 'Yes').length, rqdY = FREC.filter((r) => r.rqd === 'Yes').length;
    kpi(box, t('k.runs'), fmtI(n), '', [t('k.last7', fmtI(last7.length))]);
    kpi(box, t('k.holes'), fmtI(holes.size), '', [t('k.active', fmtI(new Set(last7.map((r) => r.hole)).size))]);
    kpi(box, t('k.len'), fmt(len), t('u.m'), [t('k.avgLen', lens.length ? fmt2(len / lens.length) : '–'), t('k.m7', fmt(sumLen(last7)))]);
    kpi(box, t('k.flags'), pct(dirY, n), '', [t('k.rqd', pct(rqdY, n))]);
    const tot = FREC.reduce((a, r) => a + nPh(r), 0), nop = FREC.filter(noPhoto).length;
    kpi(box, t('k.photo'), ATT_DONE ? fmtI(tot) : '…', ATT_DONE ? t('u.pcs') : '', ATT_DONE ? [t('k.perRun', n ? fmt(tot / n, 1) : '–'), t('k.noPhoto', fmtI(nop))] : [t('k.photoLoading')]);
    renderWeekly(); renderSessions(); renderUnitChart(); renderPeople();
    renderLenDist();
    renderYN($('dirChart'), (r) => r.dir);
    renderYN($('rqdChart'), (r) => r.rqd);
  }
  function renderWeekly() {
    const host = $('weeklyChart'); host.innerHTML = '';
    legend($('weeklyLegend'), [{ color: ZONE_COLOR[1], label: t('z.1') }, { color: ZONE_COLOR[2], label: t('z.2') }]);
    if (!FREC.length || !F.from) { el('div', { class: 'empty' }, host, t('noData')); return; }
    const weeks = []; for (let w = weekStart(F.from); w <= F.to; w = addDays(w, 7)) weeks.push(w);
    $('weeklySub').textContent = t('c.weeks', weeks.length);
    const agg = new Map(weeks.map((w) => [w, { c: 0, i: 0, u: 0, n: 0, holes: new Map() }]));
    FREC.forEach((r) => {
      if (!r.date) return; const a = agg.get(weekStart(r.date)); if (!a) return;
      const l = r.len > 0 ? r.len : 0; a.n++;
      if (r.zone === '1') a.c += l; else if (r.zone === '2') a.i += l; else a.u += l;
      a.holes.set(r.hole, (a.holes.get(r.hole) || 0) + l);
    });
    const W = Math.max(320, host.clientWidth || 640), H = W < 560 ? 240 : 330, m = { l: 44, r: 10, t: 10, b: 26 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const vals = weeks.map((w) => agg.get(w)), mx = Math.max(1, ...vals.map((v) => v.c + v.i + v.u));
    const { top, ticks } = nice(mx * 1.05, 4), y = (v) => m.t + ph - v / top * ph;
    const band = pw / weeks.length, bw = Math.max(2, Math.min(26, band * 0.7));
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('c.weekly') }, host);
    ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v ? '#e7e7e7' : '#c2c2c2', 'shape-rendering': 'crispEdges' }, svg); S('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#5b6670' }, svg, fmtI(v)); });
    let lastLab = -1e9;
    vals.forEach((v, i) => {
      const x = m.l + i * band + (band - bw) / 2;
      let base = y(0);
      [[v.c, ZONE_COLOR[1]], [v.i, ZONE_COLOR[2]], [v.u, GRAY]].forEach(([n, col], k, arr) => {
        if (!n) return;
        const h = y(0) - y(n), isTop = arr.slice(k + 1).every((z) => !z[0]);
        const gap = k > 0 && base < y(0) ? 2 : 0;
        S('path', { d: isTop ? colPath(x, base - h + gap, bw, Math.max(0.5, h - gap), 3) : `M${x},${base}V${base - h + gap}H${x + bw}V${base}Z`, fill: col }, svg);
        base -= h;
      });
      const d = weeks[i];
      if (m.l + i * band - lastLab > 56 && (d.slice(8, 10) <= '07' || weeks.length <= 10)) { S('text', { x: m.l + i * band + band / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#5b6670' }, svg, weeks.length > 16 ? (LANG === 'en' ? MONTHS_EN[+d.slice(5, 7) - 1] : d.slice(5, 7) + '-р сар') : fmtDate(d, 'short')); lastLab = m.l + i * band; }
      const hit = S('rect', { x: m.l + i * band, y: m.t, width: band, height: ph, fill: 'transparent' }, svg);
      bindTip(hit, (T) => {
        tipHead(T, t('c.week', fmtDate(d, 'short'), fmtDate(addDays(d, 6), 'short')));
        tipRow(T, null, fmt(v.c + v.i + v.u) + ' ' + t('u.m'), t('c.total') + ' · ' + fmtI(v.n) + ' ' + t('c.runs'));
        if (v.c) tipRow(T, ZONE_COLOR[1], fmt(v.c) + ' ' + t('u.m'), t('z.1'));
        if (v.i) tipRow(T, ZONE_COLOR[2], fmt(v.i) + ' ' + t('u.m'), t('z.2'));
        if (v.u) tipRow(T, GRAY, fmt(v.u) + ' ' + t('u.m'), t('unknown'));
        if (v.holes.size) { tipSep(T); [...v.holes].sort((a, b) => b[1] - a[1]).slice(0, 5).forEach(([h, n]) => tipRow(T, null, fmt(n) + ' ' + t('u.m'), h)); }
      });
    });
  }
  // Нэг бүртгэл (маягтын нэг илгээлт) = нэг өдөр, нэг цооногийн run-ууд
  function sessionsOf(recs) {
    const m = new Map();
    recs.forEach((r) => { const k = r.p ? r.p.gid : 'x' + r.date + r.hole; let s = m.get(k); if (!s) { s = { p: r.p, date: r.date, ms: r.ms || 0, hole: r.hole, n: 0, len: 0, min: Infinity, max: -Infinity, recs: [] }; m.set(k, s); } s.n++; s.recs.push(r); if (r.len > 0) s.len += r.len; if (r.from != null) s.min = Math.min(s.min, r.from); if (r.to != null) s.max = Math.max(s.max, r.to); });
    return [...m.values()].sort((a, b) => b.ms - a.ms || a.hole.localeCompare(b.hole));
  }
  function renderSessions() {
    const ul = $('sessList'); ul.innerHTML = '';
    const ss = sessionsOf(FREC).slice(0, 8);
    if (!ss.length) { el('li', { class: 'empty' }, ul, t('noData')); return; }
    ss.forEach((s) => {
      const li = el('li', null, ul);
      el('time', { datetime: s.date || '' }, li, fmtDateAuto(s.date));
      const mid = el('div', null, li); el('b', null, mid, s.hole);
      const w = who(s.p); if (w) el('div', { class: 'who' }, mid, w);
      const n = el('div', { class: 'n' }, li, fmtI(s.n) + ' ' + t('c.runs')); el('small', null, n, isFinite(s.min) ? fmt(s.min) + '–' + fmt(s.max) + ' ' + t('u.m') : '');
    });
  }
  function hbarChart(host, rows, opts) {
    host.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, host, t('noData')); return; }
    const vf = opts.fmt || fmtI;
    const W = Math.max(300, host.clientWidth || 480), rowH = 26, lw = opts.lw || 150, rw = opts.rw || 64, H = rows.length * rowH + 8;
    const mx = Math.max(1e-9, ...rows.map((r) => r.total)), pw = W - lw - rw;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': opts.title || '' }, host);
    rows.forEach((r, i) => {
      const yy = 4 + i * rowH, bh = 16;
      const maxCh = Math.floor((lw - (r.dot ? 26 : 10)) / 6.6);
      S('text', { x: lw - (r.dot ? 22 : 8), y: yy + bh - 3, 'text-anchor': 'end', 'font-size': 12, fill: '#191919' }, svg, r.label.length > maxCh ? r.label.slice(0, maxCh - 1) + '…' : r.label);
      if (r.dot) S('rect', { x: lw - 17, y: yy + 3.5, width: 9, height: 9, rx: 2, fill: r.dot }, svg);
      let x = lw;
      const segs = r.segs || [{ v: r.total, color: opts.color }];
      segs.forEach((s, k) => {
        if (!s.v) return;
        const w = s.v / mx * pw, isLast = segs.slice(k + 1).every((z) => !z.v);
        const g = k > 0 && x > lw ? 2 : 0;
        S('path', { d: isLast ? hbarPath(x + g, yy, Math.max(0.5, w - g), bh, 3) : `M${x + g},${yy}H${x + w}V${yy + bh}H${x + g}Z`, fill: s.color }, svg);
        x += w;
      });
      S('text', { x: x + 6, y: yy + bh - 3, 'font-size': 12, fill: '#191919', 'font-weight': 600, style: 'font-variant-numeric:tabular-nums' }, svg, vf(r.total) + (opts.pctOf ? '  ' + pct(r.total, opts.pctOf) : ''));
      const hit = S('rect', { x: 0, y: yy - 4, width: W, height: rowH, fill: 'transparent' }, svg);
      bindTip(hit, (T) => { tipHead(T, r.tip || r.label); tipRow(T, null, vf(r.total) + (opts.unit ? ' ' + opts.unit : ''), t('c.total') + (opts.pctOf ? ' · ' + pct(r.total, opts.pctOf) : '')); (r.segs || []).forEach((s) => { if (s.v) tipRow(T, s.color, vf(s.v) + (opts.unit ? ' ' + opts.unit : ''), s.label); }); (r.extra || []).forEach((e) => tipRow(T, null, e[0], e[1])); });
    });
  }
  function renderUnitChart() {
    legend($('unitLegend'), [{ color: ZONE_COLOR[1], label: t('z.1') }, { color: ZONE_COLOR[2], label: t('z.2') }]);
    const m = new Map(); FREC.forEach((r) => { const k = r.unit || '__none'; const o = m.get(k) || { c: 0, i: 0, u: 0, n: 0 }; const l = r.len > 0 ? r.len : 0; o.n++; if (r.zone === '1') o.c += l; else if (r.zone === '2') o.i += l; else o.u += l; m.set(k, o); });
    const order = [...UNIT_ORDER, ...[...m.keys()].filter((k) => !UNIT_ORDER.includes(k)).sort()];
    const tot = sumLen(FREC);
    const rows = order.filter((k) => m.get(k)).map((k) => { const o = m.get(k); return { label: k === '__none' ? t('unknown') : unitLong(k), dot: unitColor(k), total: o.c + o.i + o.u, extra: [[fmtI(o.n), t('c.runs')]], segs: [{ v: o.c, color: ZONE_COLOR[1], label: t('z.1') }, { v: o.i, color: ZONE_COLOR[2], label: t('z.2') }, { v: o.u, color: GRAY, label: t('unknown') }] }; });
    hbarChart($('unitChart'), rows, { lw: 220, rw: 84, title: t('c.unit'), pctOf: tot, unit: t('u.m') });
  }
  function renderPeople() {
    legend($('peopleLegend'), [{ color: ROLE_COLOR.logger, label: t('c.logger') }, { color: ROLE_COLOR.sampler, label: t('c.sampler') }]);
    const m = new Map();
    const add = (field, code, role, r) => { if (!code) return; const k = field + ':' + code; const name = person(field, code); const o = m.get(name) || { name, logger: 0, sampler: 0, days: new Set() }; o[role]++; if (r.date) o.days.add(r.date); m.set(name, o); };
    FREC.forEach((r) => { if (!r.p) return; add('logger', r.p.logger, 'logger', r); add('sampler', r.p.sampler, 'sampler', r); });
    let rows = [...m.values()].map((o) => ({ label: o.name, total: o.logger + o.sampler, extra: [[fmtI(o.days.size), t('col.days')]], segs: [{ v: o.logger, color: ROLE_COLOR.logger, label: t('c.logger') }, { v: o.sampler, color: ROLE_COLOR.sampler, label: t('c.sampler') }] })).sort((a, b) => b.total - a.total);
    if (rows.length > 12) rows = rows.slice(0, 12);
    hbarChart($('peopleChart'), rows, { lw: 150, title: t('c.people') });
  }
  // Босоо баганан тархалт
  function distChart(host, keys, counts, colorOf, shortLbl, longLbl, total) {
    host.innerHTML = '';
    keys = keys.filter((k) => counts.get(k));
    if (!keys.length) { el('div', { class: 'empty' }, host, t('noData')); return; }
    const W = Math.max(240, host.clientWidth || 300), H = 200, m2 = { l: 8, r: 8, t: 18, b: 24 }, pw = W - m2.l - m2.r, ph = H - m2.t - m2.b;
    const mx = Math.max(1, ...keys.map((k) => counts.get(k))), band = pw / keys.length, bw = Math.min(40, band * 0.68);
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img' }, host);
    S('line', { x1: m2.l, x2: W - m2.r, y1: m2.t + ph, y2: m2.t + ph, stroke: '#c2c2c2' }, svg);
    keys.forEach((k, i) => {
      const v = counts.get(k), h = v / mx * ph, x = m2.l + i * band + (band - bw) / 2, col = colorOf(k);
      S('path', { d: colPath(x, m2.t + ph - h, bw, Math.max(0.5, h), 4), fill: col }, svg);
      S('text', { x: x + bw / 2, y: m2.t + ph - h - 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: '#191919' }, svg, fmtI(v));
      S('text', { x: x + bw / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#5b6670' }, svg, shortLbl(k));
      const hit = S('rect', { x: m2.l + i * band, y: 0, width: band, height: H, fill: 'transparent' }, svg);
      bindTip(hit, (T) => { tipHead(T, longLbl(k)); tipRow(T, col, fmtI(v) + ' ' + t('c.runs'), pct(v, total)); });
    });
  }
  const LEN_BINS = [['0', (l) => l <= 0], ['0–1', (l) => l <= 1], ['1–2', (l) => l <= 2], ['2–3', (l) => l <= 3], ['3–4', (l) => l <= 4], ['4–5', (l) => l <= 5], ['5–6', (l) => l <= 6], ['>6', () => true]];
  function renderLenDist() {
    const c = new Map();
    FREC.forEach((r) => { if (r.len == null) return; const b = LEN_BINS.find((x) => x[1](r.len)); c.set(b[0], (c.get(b[0]) || 0) + 1); });
    distChart($('lenChart'), LEN_BINS.map((b) => b[0]), c, (k) => (k === '0' || k === '>6') ? NO : '#257de0', (k) => k, (k) => k + ' ' + t('u.m'), FREC.length);
  }
  function renderYN(host, get) {
    const c = new Map(); FREC.forEach((r) => { const k = get(r) === 'Yes' || get(r) === 'No' ? get(r) : '__none'; c.set(k, (c.get(k) || 0) + 1); });
    distChart(host, ['Yes', 'No', '__none'], c, (k) => k === 'Yes' ? YES : k === 'No' ? NO : GRAY, (k) => k === '__none' ? '?' : ynLbl(k), ynLbl, FREC.length);
  }

  /* ---------------- 2. Цооногоор ---------------- */
  function holeStats(recs) {
    const m = new Map();
    recs.forEach((r) => {
      let h = m.get(r.hole);
      if (!h) { h = { hole: r.hole, n: 0, len: 0, min: Infinity, max: -Infinity, first: null, last: null, days: new Set(), who: new Set(), dirY: 0, rqdY: 0, photo: 0, photos: 0, z1: 0, recs: [] }; m.set(r.hole, h); }
      h.n++; if (r.len > 0) h.len += r.len; if (r.zone === '1') h.z1++;
      if (r.from != null) h.min = Math.min(h.min, r.from); if (r.to != null) h.max = Math.max(h.max, r.to);
      if (r.date) { if (!h.first || r.date < h.first) h.first = r.date; if (!h.last || r.date > h.last) h.last = r.date; h.days.add(r.date); }
      if (r.dir === 'Yes') h.dirY++; if (r.rqd === 'Yes') h.rqdY++;
      const k = nPh(r); if (k) { h.photo++; h.photos += k; }
      const w = who(r.p); if (w) w.split(', ').forEach((x) => h.who.add(x));
      h.recs.push(r);
    });
    const out = [...m.values()];
    out.forEach((h) => {
      h.recs.sort((a, b) => (a.from == null ? 1e9 : a.from) - (b.from == null ? 1e9 : b.from) || a.oid - b.oid);
      // Зурагжуулсан хэсгийг нэгтгэж, хоорондын тасалдлыг олно
      const iv = h.recs.filter((r) => r.from != null && r.to != null && r.to > r.from);
      let cov = 0, cs = null, ce = null; h.gaps = [];
      iv.forEach((r) => {
        if (cs == null) { cs = r.from; ce = r.to; return; }
        if (r.from - ce > CONFIG.gapTol) { cov += ce - cs; h.gaps.push({ from: ce, to: r.from, len: +(r.from - ce).toFixed(3), next: r }); cs = r.from; ce = r.to; }
        else ce = Math.max(ce, r.to);
      });
      if (cs != null) cov += ce - cs;
      h.cov = cov; h.span = isFinite(h.min) && isFinite(h.max) ? h.max - h.min : 0;
      h.gapLen = h.gaps.reduce((a, g) => a + g.len, 0);
    });
    return out.sort((a, b) => (b.last || '').localeCompare(a.last || '') || a.hole.localeCompare(b.hole));
  }
  const covPct = (h) => h.span > 0 ? Math.min(100, h.cov / h.span * 100) : null;
  function miniBar(td, frac, color, w) { const bm = el('span', { class: 'bar-mini', style: 'width:' + (w || 54) + 'px;margin-right:8px' }, td); const sp = el('span', null, bm); sp.style.width = Math.max(0, Math.min(100, frac * 100)) + '%'; sp.style.background = color; }
  // Бусад хэрэгслээс ?hole= гэж ирсэн бол тухайн цооногийг нээнэ
  function deepGo() {
    const d = window.ETT && window.ETT.takeDeepLink && window.ETT.takeDeepLink(); if (!d || !d.hole) return;
    setPreset('all'); F.exHoles.clear(); renderFilters(); update(); SELHOLE = d.hole; setTab('holes');
  }
  function renderHoles() {
    const hs = holeStats(FREC), issues = issuesByOid();
    $('holesSub').textContent = '· ' + fmtI(hs.length) + ' ' + t('col.hole').toLowerCase();
    const wrap = $('holesTbl'); wrap.innerHTML = '';
    if (!hs.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('holeCard').hidden = true; return; }
    const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.hole'], ['col.runs', 1], ['col.depth', 1], ['col.len', 1], ['col.cover', 1], ['col.gaps', 1], ['col.dates'], ['col.days', 1], ['col.dir', 1], ['col.rqd', 1], ['col.photo', 1], ['col.issues', 1]].forEach(([k, n]) => el('th', { class: ((n ? 'num' : '') + (k === 'col.issues' ? ' adm' : '')).trim() || null, scope: 'col' }, thr, t(k)));
    const body = el('tbody', null, tb), mx = Math.max(...hs.map((h) => h.n));
    if (!SELHOLE || !hs.some((h) => h.hole === SELHOLE)) SELHOLE = hs[0].hole;
    hs.forEach((h) => {
      const tr = el('tr', { tabindex: 0, class: h.hole === SELHOLE ? 'sel' : null }, body);
      el('td', { class: 'hole' }, tr, h.hole);
      const tdn = el('td', { class: 'num' }, tr); miniBar(tdn, h.n / mx, '#257de0'); tdn.appendChild(document.createTextNode(fmtI(h.n)));
      el('td', { class: 'num' }, tr, isFinite(h.min) ? fmt(h.min) + ' – ' + fmt(h.max) : '–');
      el('td', { class: 'num' }, tr, fmt(h.len));
      const cp = covPct(h), tdc = el('td', { class: 'num' }, tr);
      if (cp == null) tdc.textContent = '–'; else { miniBar(tdc, cp / 100, cp >= 99 ? YES : NO, 44); tdc.appendChild(document.createTextNode(Math.floor(cp) + '%')); }
      el('td', { class: 'num', style: h.gaps.length ? 'color:#b3261e;font-weight:700' : null, title: h.gaps.length ? fmt2(h.gapLen) + ' ' + t('u.m') : null }, tr, h.gaps.length ? fmtI(h.gaps.length) + ' · ' + fmt(h.gapLen) + ' ' + t('u.m') : '–');
      el('td', { style: 'white-space:nowrap' }, tr, h.first === h.last ? fmtDateAuto(h.first) : fmtDateAuto(h.first) + ' – ' + fmtDateAuto(h.last));
      el('td', { class: 'num' }, tr, fmtI(h.days.size));
      el('td', { class: 'num' }, tr, pct(h.dirY, h.n));
      el('td', { class: 'num' }, tr, pct(h.rqdY, h.n));
      el('td', { class: 'num', title: ATT_DONE ? fmtI(h.photos) + ' ' + t('u.pcs') : null }, tr, ATT_DONE ? pct(h.photo, h.n) : '…');
      const iss = h.recs.filter((r) => issues.has(r.oid)).length;
      el('td', { class: 'num adm', style: iss ? 'color:#b3261e;font-weight:700' : null }, tr, iss ? fmtI(iss) : '–');
      const pick = () => { SELHOLE = h.hole; body.querySelectorAll('tr').forEach((x) => x.classList.toggle('sel', x === tr)); renderHoleDetail(h, issues); };
      tr.addEventListener('click', pick); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    $('holeCard').hidden = false;
    renderHoleDetail(hs.find((h) => h.hole === SELHOLE), issues);
  }
  function ynBadge(box, label, v) { el('span', { class: 'yn ' + (v === 'Yes' ? 'y' : v === 'No' ? 'n' : 'u'), title: label + ': ' + ynLbl(v) }, box, label); }
  function renderHoleDetail(h, issues) {
    if (!h) return;
    $('hdTitle').textContent = h.hole;
    if (window.ETT && window.ETT.holeLinks) window.ETT.holeLinks($('hdTitle').parentNode, h.hole, 'run-info');
    const a3 = $('hd3d'); a3.href = '../3d/#' + encodeURIComponent(h.hole); a3.textContent = t('hd.3d');
    const cp = covPct(h);
    $('hdMeta').textContent = t('hd.meta', fmtI(h.n), isFinite(h.min) ? fmt(h.min) : '–', isFinite(h.max) ? fmt(h.max) : '–', fmt(h.len), cp == null ? '–' : Math.floor(cp) + '%') +
      (h.gaps.length ? ' · ' + t('hd.gaps', fmtI(h.gaps.length), fmt(h.gapLen)) : '') + (h.who.size ? ' · ' + t('hd.who', [...h.who].join(', ')) : '');
    // Бүтэц (хэсгээр, метрээр)
    const comp = $('hdComp'); comp.innerHTML = '';
    const um = new Map(); h.recs.forEach((r) => { const k = r.unit || '__none'; um.set(k, (um.get(k) || 0) + (r.len > 0 ? r.len : 0)); });
    const order = [...UNIT_ORDER, ...[...um.keys()].filter((k) => !UNIT_ORDER.includes(k))].filter((k) => um.get(k));
    const tl = Math.max(1e-9, h.len);
    const bar = el('div', { class: 'comp', role: 'img', 'aria-label': order.map((k) => unitLbl(k) + ' ' + fmt(um.get(k)) + ' ' + t('u.m')).join(', ') }, comp);
    order.forEach((k) => { const s = el('span', null, bar); s.style.width = (um.get(k) / tl * 100) + '%'; s.style.background = unitColor(k); s.style.borderRight = '2px solid #fff'; bindTip(s, (T) => { tipHead(T, k === '__none' ? t('unknown') : unitLong(k)); tipRow(T, unitColor(k), fmt(um.get(k)) + ' ' + t('u.m'), pct(um.get(k), tl)); }); });
    const lg = el('div', { class: 'legend' }, comp);
    order.forEach((k) => { const s = el('span', null, lg); const i = el('i', null, s); i.style.background = unitColor(k); s.appendChild(document.createTextNode((k === '__none' ? t('unknown') : unitLong(k)) + ' ' + fmt(um.get(k)) + ' ' + t('u.m'))); });
    // Гүний багана: хэсэг, ач холбогдол, тэмдэглэгээ; тасалдал — улаанаар
    const recs = h.recs;
    const host = $('hdStrip'); host.innerHTML = '';
    const W = 300, H = 680, m = { t: 30, b: 12, l: 46 }, ph = H - m.t - m.b;
    const maxD = Math.max(10, ...recs.map((r) => r.to || r.from || 0));
    const { top, ticks } = nice(maxD, 8), y = (d) => m.t + d / top * ph;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': h.hole }, host);
    const cols = [{ x: 56, w: 84, k: 'hd.strip.unit' }, { x: 146, w: 70, k: 'hd.strip.zone' }, { x: 222, w: 70, k: 'hd.strip.flag' }];
    const minH = recs.length * 2 > ph ? 1 : 2;
    cols.forEach((c) => { S('rect', { x: c.x, y: m.t, width: c.w, height: ph, fill: '#f3f6f8', rx: 4 }, svg); S('text', { x: c.x + c.w / 2, y: 18, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#5b6670' }, svg, t(c.k)); });
    ticks.forEach((v) => { S('line', { x1: m.l, x2: W - 6, y1: y(v), y2: y(v), stroke: '#e3e8ed', 'shape-rendering': 'crispEdges' }, svg); S('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: '#5b6670' }, svg, fmtI(v)); });
    S('text', { x: 10, y: m.t + ph / 2, 'font-size': 11, fill: '#5b6670', transform: `rotate(-90 10 ${m.t + ph / 2})`, 'text-anchor': 'middle' }, svg, t('col.fromto'));
    const hl = (oid) => { const row = document.getElementById('hr-' + oid); if (row) { document.querySelectorAll('#hdList tr.hl').forEach((x) => x.classList.remove('hl')); row.classList.add('hl'); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); } };
    recs.forEach((r) => {
      if (r.from == null) return;
      const y0 = y(r.from), hh = Math.max(minH, y(r.to != null && r.to > r.from ? r.to : r.from + 0.3) - y0);
      const g = S('g', { tabindex: 0, role: 'listitem', 'aria-label': t('r.lbl', r.no) + ' ' + fmt2(r.from) + '–' + fmt2(r.to) }, svg);
      S('rect', { x: cols[0].x + 4, y: y0, width: cols[0].w - 8, height: hh, fill: unitColor(r.unit) }, g);
      S('rect', { x: cols[1].x + 4, y: y0, width: cols[1].w - 8, height: hh, fill: ZONE_COLOR[r.zone] || GRAY }, g);
      S('rect', { x: cols[2].x + 4, y: y0, width: cols[2].w - 8, height: hh, fill: FLAG_COLOR[flagOf(r)] }, g);
      S('rect', { x: m.l, y: y0 - 1, width: W - m.l, height: hh + 2, fill: 'transparent' }, g);
      bindTip(g, (T) => {
        tipHead(T, t('r.lbl', r.no) + ' · ' + fmt2(r.from) + '–' + fmt2(r.to) + ' ' + t('u.m'));
        tipRow(T, unitColor(r.unit), r.unit || '?', unitLbl(r.unit));
        tipRow(T, ZONE_COLOR[r.zone] || GRAY, '', zoneLbl(r.zone));
        tipRow(T, r.dir === 'Yes' ? YES : r.dir === 'No' ? NO : GRAY, ynLbl(r.dir), t('col.dir'));
        tipRow(T, r.rqd === 'Yes' ? YES : r.rqd === 'No' ? NO : GRAY, ynLbl(r.rqd), t('col.rqd'));
        if (ATT_DONE) tipRow(T, null, fmtI(nPh(r)), t('col.photos'));
        if (r.note) { tipSep(T); el('div', { style: 'max-width:240px;white-space:normal' }, T, r.note); }
      });
      g.addEventListener('click', () => hl(r.oid));
    });
    h.gaps.forEach((gp) => {
      const y0 = y(gp.from), hh = Math.max(2, y(gp.to) - y0);
      const g = S('g', { tabindex: 0, 'aria-label': t('hd.gap') + ' ' + fmt2(gp.from) + '–' + fmt2(gp.to) }, svg);
      S('rect', { x: cols[0].x, y: y0, width: cols[2].x + cols[2].w - cols[0].x, height: hh, fill: GAP, opacity: 0.85 }, g);
      S('rect', { x: m.l, y: y0 - 2, width: W - m.l, height: hh + 4, fill: 'transparent' }, g);
      bindTip(g, (T) => { tipHead(T, t('hd.gap')); tipRow(T, GAP, fmt2(gp.len) + ' ' + t('u.m'), fmt2(gp.from) + '–' + fmt2(gp.to) + ' ' + t('u.m')); });
      g.addEventListener('click', () => { const row = document.getElementById('hg-' + gp.next.oid); if (row) row.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    });
    const sl = el('div', { class: 'legend', style: 'max-width:300px;margin-top:6px' }, host);
    [[ZONE_COLOR[1], t('z.1')], [ZONE_COLOR[2], t('z.2')], [YES, t('hd.flagOk')], [NO, t('hd.flagPart')], [GRAY, t('hd.flagNone')], [GAP, t('hd.gap')]].forEach(([c, l]) => { const sp = el('span', null, sl); el('i', { style: 'background:' + c }, sp); sp.appendChild(document.createTextNode(l)); });
    // Жагсаалт
    const wrap = $('hdList'); wrap.innerHTML = '';
    const tb = el('table', { class: 'tbl stbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.no', 1], ['col.fromto', 1], ['col.unit'], ['col.flags'], ['col.date'], ['col.note'], ['photo'], ['col.edit']].forEach(([k, n]) => el('th', { class: ((n ? 'num' : '') + (k === 'col.edit' ? ' adm' : '')).trim() || null, scope: 'col' }, thr, t(k)));
    const body = el('tbody', null, tb);
    const gapAt = new Map(h.gaps.map((g) => [g.next.oid, g]));
    recs.forEach((r) => {
      const gp = gapAt.get(r.oid);
      if (gp) { const tg = el('tr', { class: 'gaprow', id: 'hg-' + r.oid }, body); el('td', { colspan: 8 }, tg, '▲ ' + t('hd.gap') + ': ' + fmt2(gp.from) + '–' + fmt2(gp.to) + ' ' + t('u.m') + ' (' + fmt2(gp.len) + ' ' + t('u.m') + ')'); }
      const tr = el('tr', { id: 'hr-' + r.oid }, body);
      const tn = el('td', { class: 'num' }, tr, String(r.no)); if (issues.has(r.oid)) el('span', { class: 'flag adm', title: issues.get(r.oid).join(' · ') }, tn, '!');
      const td = el('td', { class: 'num' }, tr, fmt2(r.from) + '–' + fmt2(r.to)); el('span', { class: 'sub' }, td, fmt2(r.len) + ' ' + t('u.m'));
      unitCell(tr, r);
      const tf = el('td', { style: 'white-space:nowrap' }, tr); ynBadge(tf, t('col.dir'), r.dir); ynBadge(tf, 'RQD', r.rqd);
      el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(r.date));
      noteCell(tr, r);
      photoCell(tr, r, recs);
      const te = el('td', { class: 'adm' }, tr); const u = editUrl(r); if (u) el('a', { href: u, target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
    });
  }
  function unitCell(tr, r) {
    const td = el('td', null, tr); const c = el('span', { class: 'uchip', title: r.unit ? unitLong(r.unit) : null }, td); const i = el('i', null, c); i.style.background = unitColor(r.unit); c.appendChild(document.createTextNode(r.unit || '–'));
    if (r.unit && !unitStd(r.unit)) el('span', { class: 'flag', title: t('dq.unit') }, c, '?');
    if (r.zone === '1') el('span', { class: 'sub zone1' }, td, t('z.1'));
    return td;
  }
  function noteCell(tr, r) {
    const tn = el('td', { class: 'notecell', style: 'min-width:120px;max-width:260px' }, tr);
    if (r.note) { const d = el('div', { class: 'clamp', tabindex: 0 }, tn, r.note); d.addEventListener('click', () => d.classList.toggle('open')); }
    return tn;
  }

  /* ---------------- Зураг ---------------- */
  function blobUrl(url) {
    if (BLOBS.has(url)) return BLOBS.get(url);
    const pr = API.blob(url).then((b) => { if (b && b.type && !/^image\//i.test(b.type)) throw new Error('not image'); return URL.createObjectURL(b); });
    pr.catch(() => BLOBS.delete(url)); BLOBS.set(url, pr); return pr;
  }
  const thumbUrl = (p, w) => p.url + (p.url.includes('?') ? '&' : '?') + 'w=' + (w || 320);
  const WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1101px)') : { matches: true };
  let SEL = null, PVI = 0, RISS = null, CUR = null;
  let lazyObs = null;
  function lazyImg(box, p, w) {
    const ph = el('div', { class: 'ph-ph' }, box, '…');
    const load = () => {
      blobUrl(thumbUrl(p, w)).catch(() => blobUrl(p.url)).then((u) => {
        const img = el('img', { alt: p.name || '', decoding: 'async' }); img.onload = () => ph.remove(); img.onerror = () => { img.remove(); ph.textContent = '×'; }; img.src = u; box.appendChild(img);
      }).catch(() => { ph.textContent = '×'; });
    };
    if (!('IntersectionObserver' in window)) { load(); return; }
    if (!lazyObs) lazyObs = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { lazyObs.unobserve(e.target); if (e.target.__load) e.target.__load(); } }), { rootMargin: '300px' });
    box.__load = load; lazyObs.observe(box);
  }
  const photoItems = (list) => { const items = []; list.forEach((x) => (ATT.get(x.oid) || []).forEach((p) => items.push({ p, r: x }))); return items; };
  function photoCell(tr, r, list, w) {
    const td = el('td', { class: 'photocell' }, tr);
    const ps = ATT.get(r.oid) || [];
    if (!ps.length) { td.textContent = ATT_DONE && !ATT_MISS.has(r.oid) ? '–' : '…'; if (ATT_MISS.has(r.oid)) td.title = t('ph.err'); return; }
    const b = el('button', { class: 'thumb', type: 'button', 'aria-label': t('photo') + ' ' + runTitle(r), title: ps.length > 1 ? t('ph.n', 1, ps.length) : null }, td);
    lazyImg(b, ps[0], w);
    if (ps.length > 1) el('span', { class: 'n' }, b, String(ps.length));
    b.addEventListener('click', () => { const items = photoItems(list); openPhotos(items, Math.max(0, items.findIndex((it) => it.r === r))); });
  }
  let PV = { items: [], i: 0 };
  function openPhotos(items, i) { PV = { items, i }; showPhoto(); const d = $('photoDlg'); if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
  function showPhoto() {
    const it = PV.items[PV.i]; if (!it) return; const r = it.r;
    const ps = ATT.get(r.oid) || [], k = ps.indexOf(it.p);
    $('photoTtl').textContent = runTitle(r) + ' · ' + t('r.lbl', r.no) + (ps.length > 1 ? ' · ' + t('ph.n', k + 1, ps.length) : '');
    $('photoCount').textContent = PV.items.length > 1 ? t('ph.n', PV.i + 1, PV.items.length) : '';
    $('photoNote').textContent = [r.unit ? unitLong(r.unit) : null, r.zone === '1' ? t('z.1') : null, r.note].filter(Boolean).join(' · ');
    $('photoPrev').disabled = PV.i <= 0; $('photoNext').disabled = PV.i >= PV.items.length - 1;
    const box = $('photoBox'); box.innerHTML = ''; const ph = el('div', { class: 'ph-ph' }, box, t('ph.loading'));
    const open = $('photoOpen'); open.removeAttribute('href');
    blobUrl(it.p.url).then((u) => { if (PV.items[PV.i] !== it) return; ph.remove(); el('img', { alt: runTitle(r), src: u }, box); open.href = u; open.setAttribute('download', it.p.name || (r.hole + '_' + fmt2(r.from) + '.jpg')); }).catch(() => { ph.textContent = t('ph.err'); });
    if (PV.items[PV.i + 1]) blobUrl(PV.items[PV.i + 1].p.url).catch(() => {});
  }

  /* ---------------- 3. Run-ий жагсаалт ---------------- */
  const holeKey = (r) => r.hole + '|' + String(Math.round((r.from == null ? 99999 : r.from) * 100)).padStart(9, '0');
  const RCOLS = [
    { k: 'date', h: 'col.date', v: (r) => r.date || '' },
    { k: 'run', h: 'col.run', v: holeKey },
    { k: 'from', h: 'col.fromto', num: 1, v: (r) => r.from == null ? -1 : r.from },
    { k: 'unit', h: 'col.unit', v: (r) => (UNIT_ORDER.indexOf(r.unit) + 1 || 99) * 10 + (r.zone === '1' ? 0 : 1) },
    { k: 'flags', h: 'col.flags', v: (r) => ({ ok: 2, part: 0, none: 1 })[flagOf(r)] },
    { k: 'note', h: 'col.note', v: (r) => r.note || '~' },
    { k: 'photo', h: 'photo', v: (r) => nPh(r) },
    { k: 'edit', h: 'col.edit' }
  ];
  // Өргөн дэлгэцэнд: жагсаалт нарийн (run, гүн, хэсэг, зураг), баруун талд том зураг ба мэдээлэл
  const runCols = () => WIDE_MQ.matches ? RCOLS.filter((x) => ['run', 'from', 'unit', 'photo'].includes(x.k)) : RCOLS;
  function runRows() {
    const q = SS.q.trim().toLowerCase();
    const toks = q ? q.split(/\s+/) : [];
    let rows = toks.length ? FREC.filter((r) => { const s = [r.hole, fmt2(r.from), fmt2(r.to), r.from, r.to, r.unit, r.note, who(r.p), r.date].join(' ').toLowerCase(); return toks.every((k) => s.includes(k)); }) : FREC.slice();
    const c = RCOLS.find((x) => x.k === SS.key) || RCOLS[0];
    rows.sort((a, b) => { const va = c.v(a), vb = c.v(b); const d = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb)); return (d || holeKey(a).localeCompare(holeKey(b))) * SS.dir; });
    return rows;
  }
  const editUrl = (r) => r.p ? `https://survey123.arcgis.com/share/${CONFIG.formItemId}?mode=edit&objectId=${r.p.oid}` : null;
  function renderRuns() {
    const rows = runRows(), issues = issuesByOid();
    RISS = issues;
    $('runSub').textContent = '· ' + t('r.count', fmtI(rows.length));
    const pages = Math.max(1, Math.ceil(rows.length / CONFIG.pageSize)); if (SS.page >= pages) SS.page = pages - 1;
    const slice = rows.slice(SS.page * CONFIG.pageSize, (SS.page + 1) * CONFIG.pageSize);
    CUR = { slice, pages };
    const wrap = $('runTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('pager').innerHTML = ''; $('runPv').innerHTML = ''; CUR = null; return; }
    const wide = WIDE_MQ.matches;
    const tb = el('table', { class: 'tbl stbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    const COLS = runCols();
    COLS.forEach((c) => {
      const th = el('th', { class: c.num ? 'num' : null, scope: 'col', 'aria-sort': SS.key === c.k ? (SS.dir > 0 ? 'ascending' : 'descending') : null }, thr);
      if (c.k === 'edit') th.classList.add('adm');
      if (!c.v) { th.textContent = t(c.h); return; }
      const b = el('button', { class: 'sortb', type: 'button' }, th, t(c.h) + (SS.key === c.k ? (SS.dir > 0 ? ' ▲' : ' ▼') : ''));
      b.addEventListener('click', () => { if (SS.key === c.k) SS.dir = -SS.dir; else { SS.key = c.k; SS.dir = c.k === 'date' || c.k === 'photo' ? -1 : 1; } SS.page = 0; renderRuns(); });
    });
    const body = el('tbody', null, tb);
    const CELL = {
      date: (tr, r) => el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(r.date)),
      run: (tr, r) => {
        const td = el('td', { class: 'id' }, tr); el('span', null, td, r.hole); el('span', { class: 'rno' }, td, ' · ' + t('r.lbl', r.no));
        if (issues.has(r.oid)) el('span', { class: 'flag adm', title: issues.get(r.oid).join(' · ') }, td, '!');
        if (wide) { const lg = r.p ? person('logger', r.p.logger) : ''; el('span', { class: 'sub dc' }, td, [fmtDateAuto(r.date), lg].filter((x) => x && x !== '–').join(' · ')); }
        if (wide && noPhoto(r)) el('span', { class: 'sub nophoto' }, td, t('r.noPhotoShort'));
      },
      from: (tr, r) => { const td = el('td', { class: 'num' }, tr, fmt2(r.from) + '–' + fmt2(r.to)); el('span', { class: 'sub' }, td, fmt2(r.len) + ' ' + t('u.m')); },
      unit: (tr, r) => unitCell(tr, r),
      flags: (tr, r) => { const tf = el('td', { style: 'white-space:nowrap' }, tr); ynBadge(tf, t('col.dir'), r.dir); ynBadge(tf, 'RQD', r.rqd); },
      note: (tr, r) => noteCell(tr, r),
      photo: (tr, r) => wide ? miniThumb(tr, r) : photoCell(tr, r, slice),
      edit: (tr, r) => { const te = el('td', { class: 'adm' }, tr); const u = editUrl(r); if (u) el('a', { href: u, target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit')); }
    };
    if (!slice.some((r) => r.oid === SEL)) { SEL = slice[0].oid; PVI = 0; }
    slice.forEach((r) => {
      const tr = el('tr', { 'data-oid': r.oid, class: r.oid === SEL ? 'sel' : null }, body);
      COLS.forEach((c) => CELL[c.k](tr, r));
    });
    body.addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-oid]'); if (!tr || e.target.closest('a,button,.clamp')) return;
      const r = slice.find((x) => x.oid === +tr.dataset.oid); if (!r || !wide) return;
      selectRun(r);
    });
    if (wide) renderPreview(slice.find((x) => x.oid === SEL), slice); else $('runPv').innerHTML = '';
    const pg = $('pager'); pg.innerHTML = '';
    el('span', null, pg, t('r.page', fmtI(SS.page * CONFIG.pageSize + 1), fmtI(Math.min(rows.length, (SS.page + 1) * CONFIG.pageSize)), fmtI(rows.length)));
    const pb = el('button', { type: 'button' }, pg, t('prev')); pb.disabled = SS.page <= 0; pb.addEventListener('click', () => { SS.page--; SEL = null; renderRuns(); $('runTbl').scrollTop = 0; });
    const nb = el('button', { type: 'button' }, pg, t('next')); nb.disabled = SS.page >= pages - 1; nb.addEventListener('click', () => { SS.page++; SEL = null; renderRuns(); $('runTbl').scrollTop = 0; });
  }
  function miniThumb(tr, r) {
    const td = el('td', { class: 'photocell' }, tr);
    const ps = ATT.get(r.oid) || [];
    if (!ps.length) { td.textContent = ATT_DONE && !ATT_MISS.has(r.oid) ? '–' : '…'; return; }
    const b = el('span', { class: 'thumb sm', 'aria-hidden': 'true' }, td);
    lazyImg(b, ps[0]);
    if (ps.length > 1) el('span', { class: 'n' }, b, String(ps.length));
  }
  function selectRun(r, scroll) {
    if (!CUR) return;
    SEL = r.oid; PVI = 0;
    document.querySelectorAll('#runTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', +tr.dataset.oid === r.oid));
    if (scroll) { const tr = document.querySelector('#runTbl tbody tr.sel'); if (tr) { const w = $('runTbl'), b = tr.getBoundingClientRect(), wb = w.getBoundingClientRect(); if (b.top < wb.top + 34) w.scrollTop -= wb.top + 34 - b.top; else if (b.bottom > wb.bottom) w.scrollTop += b.bottom - wb.bottom; } }
    renderPreview(r, CUR.slice);
  }
  // Гараар: ↑ ↓ — run, ← → — зураг (оруулах талбар дээр биш, цонх нээлттэй биш үед)
  function onRunKey(e) {
    if (TAB !== 'runs' || !WIDE_MQ.matches || !CUR || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
    const list = CUR.slice, i = list.findIndex((x) => x.oid === SEL);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const j = i + (e.key === 'ArrowDown' ? 1 : -1);
      if (j >= 0 && j < list.length) { selectRun(list[j], true); return; }
      if (j >= list.length && SS.page < CUR.pages - 1) { SS.page++; SEL = null; renderRuns(); $('runTbl').scrollTop = 0; }
      else if (j < 0 && SS.page > 0) { SS.page--; renderRuns(); const l = CUR.slice; SEL = l[l.length - 1].oid; selectRun(l[l.length - 1], true); }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const r = list[i]; if (!r) return; const n = nPh(r), k = PVI + (e.key === 'ArrowRight' ? 1 : -1);
      if (k < 0 || k >= n) return;
      e.preventDefault(); PVI = k; renderPreview(r, list);
    }
  }
  const bigUrl = (p) => blobUrl(thumbUrl(p, 1280)).catch(() => blobUrl(p.url));
  // Зургийг байранд нь томруулах: хулганы дугуй, чирэх, 2 дарах, хоёр хуруугаар чимхэх, +/−/0 товч
  function zoomer(box, img, lab, onHi) {
    let z = 1, x = 0, y = 0, fw = 1, fh = 1, cw = 1, ch = 1;
    const fit = () => { cw = box.clientWidth; ch = box.clientHeight; const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1, k = Math.min(cw / nw, ch / nh); fw = nw * k; fh = nh * k; img.style.width = fw + 'px'; img.style.height = fh + 'px'; };
    const apply = () => {
      const w = fw * z, h = fh * z;
      x = w <= cw ? (cw - w) / 2 : Math.min(0, Math.max(cw - w, x));
      y = h <= ch ? (ch - h) / 2 : Math.min(0, Math.max(ch - h, y));
      img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')';
      box.classList.toggle('zoomed', z > 1.001); if (lab) lab.textContent = Math.round(z * 100) + '%';
      if (z > 1.3 && onHi) { const f = onHi; onHi = null; f(); }
    };
    const at = (nz, cx, cy) => { nz = Math.max(1, Math.min(12, nz)); x = cx - (cx - x) * (nz / z); y = cy - (cy - y) * (nz / z); z = nz; apply(); };
    const reset = () => { fit(); z = 1; apply(); };
    const pos = (e) => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    reset();
    box.addEventListener('wheel', (e) => { e.preventDefault(); const [cx, cy] = pos(e); at(z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), cx, cy); }, { passive: false });
    const pts = new Map(); let pinch = null;
    box.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      box.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e));
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z }; }
      box.classList.add('drag');
    });
    box.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId), cur = pos(e); pts.set(e.pointerId, cur);
      if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; at(pinch.z * (Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
      if (z > 1.001) { x += cur[0] - prev[0]; y += cur[1] - prev[1]; apply(); }
    });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) box.classList.remove('drag'); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; const [cx, cy] = pos(e); if (z > 1.05) reset(); else at(2.5, cx, cy); });
    box.addEventListener('keydown', (e) => {
      if (e.key === '+' || e.key === '=') { e.preventDefault(); at(z * 1.5, cw / 2, ch / 2); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); at(z / 1.5, cw / 2, ch / 2); }
      else if (e.key === '0') { e.preventDefault(); reset(); }
    });
    if (window.ResizeObserver) { let lw = cw, lh = ch; new ResizeObserver(() => { if (!box.isConnected) return; if (box.clientWidth !== lw || box.clientHeight !== lh) { lw = box.clientWidth; lh = box.clientHeight; reset(); } }).observe(box); }
    return { by: (k) => at(z * k, cw / 2, ch / 2), reset };
  }
  // Баруун талын хэсэг: сонгосон run-ий том зураг, бүх зургийн жижиг мөр, мэдээлэл
  function renderPreview(r, list) {
    const box = $('runPv'); if (!box) return;
    const keepStrip = box.querySelector('.pstrip'), stripLeft = keepStrip && box.dataset.oid === String(r && r.oid) ? keepStrip.scrollLeft : 0;
    box.innerHTML = ''; box.className = 'spv';
    if (!r) { box.classList.add('empty'); box.textContent = t('r.pick'); return; }
    box.dataset.oid = r.oid;
    const ps = ATT.get(r.oid) || [];
    if (PVI >= ps.length) PVI = 0;
    const pi = el('div', { class: 'pimg', tabindex: ps.length ? 0 : null }, box);
    const want = r.oid + ':' + PVI; box.dataset.want = want;
    const zoom = () => { const items = photoItems([r]); openPhotos(items, Math.max(0, PVI)); };
    if (!ps.length) el('div', { class: 'ph' }, pi, noPhoto(r) ? t('r.noPhoto') : (ATT_MISS.has(r.oid) ? t('ph.err') : t('ph.loading')));
    else {
      const ph = el('div', { class: 'ph' }, pi, t('ph.loading'));
      const zc = el('div', { class: 'zc' }, pi);
      const zOut = el('button', { type: 'button', title: t('z.out'), 'aria-label': t('z.out') }, zc, '−');
      const zLab = el('button', { type: 'button', class: 'zl', title: t('z.fit'), 'aria-label': t('z.fit') }, zc, '100%');
      const zIn = el('button', { type: 'button', title: t('z.in'), 'aria-label': t('z.in') }, zc, '+');
      const zFull = el('button', { type: 'button', title: t('s.zoom'), 'aria-label': t('s.zoom') }, zc, '⤢');
      const p = ps[PVI];
      bigUrl(p).then((u) => {
        if (box.dataset.want !== want) return;
        const img = el('img', { alt: runTitle(r), draggable: 'false' });
        img.onload = () => {
          if (box.dataset.want !== want) return; ph.remove();
          const zv = zoomer(pi, img, zLab, () => blobUrl(p.url).then((full) => { if (box.dataset.want === want && full !== img.src) img.src = full; }).catch(() => {}));
          zIn.onclick = () => zv.by(1.5); zOut.onclick = () => zv.by(1 / 1.5); zLab.onclick = () => zv.reset();
        };
        img.onerror = () => { if (box.dataset.want === want) ph.textContent = t('ph.err'); };
        img.src = u; pi.insertBefore(img, pi.firstChild);
      }).catch(() => { if (box.dataset.want === want) ph.textContent = t('ph.err'); });
      zFull.onclick = zoom;
      if (ps.length > 1) {
        const l = el('button', { type: 'button', class: 'pn l', 'aria-label': t('prev') }, pi, '‹'); l.disabled = PVI <= 0;
        const rr = el('button', { type: 'button', class: 'pn r', 'aria-label': t('next') }, pi, '›'); rr.disabled = PVI >= ps.length - 1;
        l.addEventListener('click', () => { if (PVI > 0) { PVI--; renderPreview(r, list); } });
        rr.addEventListener('click', () => { if (PVI < ps.length - 1) { PVI++; renderPreview(r, list); } });
        el('span', { class: 'pc' }, pi, t('ph.n', PVI + 1, ps.length));
        // Бүх зургийн жижиг мөр
        const st = el('div', { class: 'pstrip', role: 'listbox', 'aria-label': t('col.photos') }, box);
        ps.forEach((q, k) => {
          const b = el('button', { type: 'button', class: 'pt' + (k === PVI ? ' on' : ''), role: 'option', 'aria-selected': String(k === PVI), title: t('ph.n', k + 1, ps.length) }, st);
          lazyImg(b, q, 200); el('span', { class: 'k' }, b, String(k + 1));
          b.addEventListener('click', () => { PVI = k; renderPreview(r, list); });
        });
        st.scrollLeft = stripLeft;
        const on = st.querySelector('.pt.on'); if (on) { const ol = on.offsetLeft, ow = on.offsetWidth; if (ol < st.scrollLeft) st.scrollLeft = ol - 6; else if (ol + ow > st.scrollLeft + st.clientWidth) st.scrollLeft = ol + ow - st.clientWidth + 6; }
        [PVI + 1, PVI - 1].forEach((k) => { if (ps[k]) bigUrl(ps[k]).catch(() => {}); });
      }
    }
    const info = el('div', { class: 'pinfo' }, box);
    el('h3', null, info, runTitle(r));
    el('div', { class: 'ps' }, info, [t('r.lbl', r.no), r.len != null ? fmt2(r.len) + ' ' + t('u.m') : null, r.date ? fmtDate(r.date) : null].filter(Boolean).join(' · '));
    const dl = el('dl', null, info);
    const row = (k, v) => { if (v == null || v === '') return; el('dt', null, dl, t(k)); el('dd', null, dl, v); };
    row('col.unit', r.unit ? unitLong(r.unit) : t('unknown'));
    row('col.zone', zoneLbl(r.zone));
    row('col.dir', ynLbl(r.dir));
    row('col.rqd', ynLbl(r.rqd));
    if (r.p) { row('col.logger', person('logger', r.p.logger)); row('col.sampler', person('sampler', r.p.sampler)); row('col.weather', r.p.weather ? lbl('weather', r.p.weather) : null); row('col.phase', r.p.phase ? lbl('phase', r.p.phase) : null); }
    if (ATT_DONE) row('col.photos', fmtI(ps.length));
    if (r.thk != null && r.len != null && Math.abs(r.thk - r.len) > 0.02) row('col.l', 'Thk ' + fmt2(r.thk));
    if (r.note) el('p', { class: 'pnote' }, info, r.note);
    const iss = RISS && RISS.get(r.oid);
    if (iss && iss.length) el('div', { class: 'adm', style: 'margin-top:8px;color:#b4232a;font-size:12.5px' }, info, '! ' + iss.join(' · '));
    const act = el('div', { class: 'pact' }, info);
    if (ps.length) { const b = el('button', { type: 'button' }, act, t('s.zoom')); b.addEventListener('click', zoom); }
    const a3 = el('a', { href: '../3d/#' + encodeURIComponent(r.hole), target: '_blank', rel: 'noopener', class: 'editl' }, act, t('hd.3d'));
    a3.title = r.hole;
    const u = editUrl(r); if (u) el('a', { href: u, target: '_blank', rel: 'noopener', class: 'editl adm' }, act, t('edit'));
    el('div', { class: 'phint' }, info, t('r.keys') + (ps.length ? ' · ' + t('z.hint') : ''));
    // Дараагийн run-ий эхний зургийг урьдчилан ачаална
    const i = list.indexOf(r); [list[i + 1], list[i - 1]].forEach((x) => { const q = x && (ATT.get(x.oid) || [])[0]; if (q) bigUrl(q).catch(() => {}); });
  }

  /* ---------------- 4. Өдрөөр ---------------- */
  function renderDaily() {
    const ss = sessionsOf(FREC);
    const groups = []; let g = null;
    ss.forEach((s) => { const d = s.date || ''; if (!g || g.date !== d) { g = { date: d, ss: [] }; groups.push(g); } g.ss.push(s); });
    $('dailySub').textContent = '· ' + t('d.sub', fmtI(groups.length), fmtI(ss.length));
    const wrap = $('dailyTbl'); wrap.innerHTML = '';
    if (!ss.length) { el('div', { class: 'empty' }, wrap, t('noData')); return; }
    const tb = el('table', { class: 'tbl dtbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.hole'], ['col.runs', 1], ['col.fromto', 1], ['col.l', 1], ['col.logger'], ['col.sampler'], ['col.weather'], ['col.phase'], ['col.photos', 1], ['col.edit']].forEach(([k, n]) => el('th', { class: ((n ? 'num' : '') + (k === 'col.edit' ? ' adm' : '')).trim() || null, scope: 'col' }, thr, t(k)));
    const body = el('tbody', null, tb), wd = t('wd');
    groups.forEach((gr) => {
      const n = gr.ss.reduce((a, s) => a + s.n, 0), len = gr.ss.reduce((a, s) => a + s.len, 0), hs = new Set(gr.ss.map((s) => s.hole));
      const th = el('tr', { class: 'dgrp' }, body);
      const td = el('td', { colspan: 10 }, th);
      el('b', null, td, gr.date ? fmtDate(gr.date) : t('unknown')); if (gr.date) el('span', { class: 'wd' }, td, wd[weekday(gr.date)]);
      el('span', { class: 'tot' }, td, t('d.tot', fmtI(n), fmt(len), fmtI(hs.size)));
      gr.ss.forEach((s) => {
        const tr = el('tr', { tabindex: 0, class: 'dses', title: t('r.title') + ' →' }, body);
        el('td', { class: 'hole' }, tr, s.hole || t('unknown'));
        el('td', { class: 'num' }, tr, fmtI(s.n));
        el('td', { class: 'num' }, tr, isFinite(s.min) ? fmt2(s.min) + ' – ' + fmt2(s.max) : '–');
        el('td', { class: 'num' }, tr, fmt(s.len));
        el('td', null, tr, s.p ? person('logger', s.p.logger) || '–' : '–');
        el('td', null, tr, s.p ? person('sampler', s.p.sampler) || '–' : '–');
        el('td', null, tr, s.p && s.p.weather ? lbl('weather', s.p.weather) : '–');
        el('td', null, tr, s.p && s.p.phase ? lbl('phase', s.p.phase) : '–');
        el('td', { class: 'num' }, tr, ATT_DONE ? fmtI(s.recs.reduce((a, r) => a + nPh(r), 0)) : '…');
        const te = el('td', { class: 'adm' }, tr); const u = s.p ? `https://survey123.arcgis.com/share/${CONFIG.formItemId}?mode=edit&objectId=${s.p.oid}` : null; if (u) el('a', { href: u, target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
        const go = (e) => { if (e.target.closest('a')) return; SS.q = s.hole + ' ' + (s.date || ''); SS.key = 'run'; SS.dir = 1; SS.page = 0; SEL = null; $('runSearch').value = SS.q; setTab('runs'); };
        tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(e); });
      });
    });
  }

  /* ---------------- 5. Өгөгдлийн чанар ---------------- */
  function runChecks(recs) {
    const C = [];
    const add = (id, sev, rows, val) => C.push({ id, sev, rows, val });
    add('interval', 'critical', recs.filter((r) => r.from == null || r.to == null || r.to <= r.from), (r) => (r.from == null ? '∅' : fmt2(r.from)) + ' → ' + (r.to == null ? '∅' : fmt2(r.to)));
    const dk = (r) => r.hole + '|' + fmt2(r.from) + '|' + fmt2(r.to);
    const dm = new Map(); recs.forEach((r) => { if (r.from != null && r.to != null) dm.set(dk(r), (dm.get(dk(r)) || 0) + 1); });
    add('dup', 'critical', recs.filter((r) => r.from != null && r.to != null && dm.get(dk(r)) > 1), (r) => '×' + dm.get(dk(r)));
    const ov = new Map(); const byH = new Map();
    recs.forEach((r) => { if (r.from != null && r.to != null && r.to > r.from) { if (!byH.has(r.hole)) byH.set(r.hole, []); byH.get(r.hole).push(r); } });
    byH.forEach((rs) => { rs.sort((a, b) => a.from - b.from || a.to - b.to); let pv = null; rs.forEach((r) => { if (pv && r.from < pv.to - 0.005 && dk(r) !== dk(pv)) ov.set(r, pv); if (!pv || r.to > pv.to) pv = r; }); });
    add('overlap', 'serious', [...ov.keys()], (r) => { const p = ov.get(r); return t('r.lbl', p.no) + ' ' + fmt2(p.from) + '–' + fmt2(p.to); });
    add('unit', 'serious', recs.filter((r) => r.unit && !unitStd(r.unit)), (r) => r.unit);
    const gm = new Map(); holeStats(recs).forEach((h) => h.gaps.forEach((g) => gm.set(g.next, g)));
    add('gap', 'warning', [...gm.keys()], (r) => { const g = gm.get(r); return fmt2(g.from) + '–' + fmt2(g.to) + ' (' + fmt2(g.len) + ' ' + t('u.m') + ')'; });
    add('nounit', 'warning', recs.filter((r) => !r.unit), () => '∅');
    add('hole', 'warning', recs.filter((r) => r.raw && r.p && r.p.hole && r.raw !== r.p.hole), (r) => r.p.hole + ' ≠ ' + r.raw);
    add('thk', 'warning', recs.filter((r) => r.thk != null && r.len != null && Math.abs(r.thk - r.len) > 0.02), (r) => 'Thk ' + fmt2(r.thk) + ' / ' + fmt2(r.len));
    add('long', 'warning', recs.filter((r) => r.len != null && r.len > 6), (r) => fmt2(r.len) + ' ' + t('u.m'));
    if (ATT_DONE) add('photo', 'info', recs.filter(noPhoto), () => '∅');
    add('dir', 'info', recs.filter((r) => r.dir !== 'Yes'), (r) => r.dir || '∅');
    add('rqd', 'info', recs.filter((r) => r.rqd !== 'Yes'), (r) => r.rqd || '∅');
    return C;
  }
  let ISSUE_CACHE = null;
  function issuesByOid() {
    if (ISSUE_CACHE && ISSUE_CACHE.n === FREC && ISSUE_CACHE.a === ATT_DONE && ISSUE_CACHE.l === LANG) return ISSUE_CACHE.m;
    const m = new Map();
    runChecks(FREC).filter((c) => c.sev !== 'info').forEach((c) => c.rows.forEach((r) => { if (!m.has(r.oid)) m.set(r.oid, []); m.get(r.oid).push(t('dq.' + c.id)); }));
    ISSUE_CACHE = { n: FREC, a: ATT_DONE, l: LANG, m }; return m;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const checks = runChecks(FREC);
    const box = $('dqKpis'); box.innerHTML = '';
    const tot = checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0);
    kpi(box, t('dq.total'), fmtI(tot), '', [fmtI(FREC.length) + ' ' + t('c.runs')]);
    ['critical', 'serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq' }, list); if (c.sev === 'critical') d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d);
      const tb = el('table', { class: 'tbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
      [['col.date'], ['col.hole'], ['col.run'], ['col.fromto', 1], ['col.value'], ['col.edit']].forEach(([k, n]) => el('th', { class: n ? 'num' : null, scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb);
      const rows = c.rows.slice().sort((a, b) => a.hole.localeCompare(b.hole) || (a.from || 0) - (b.from || 0));
      rows.slice(0, 500).forEach((r) => {
        const tr = el('tr', null, body);
        el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(r.date)); el('td', { class: 'hole' }, tr, r.hole || '–'); el('td', null, tr, t('r.lbl', r.no));
        el('td', { class: 'num' }, tr, fmt2(r.from) + '–' + fmt2(r.to)); el('td', null, tr, c.val(r));
        const te = el('td', null, tr); const u = editUrl(r); if (u) el('a', { href: u, target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
      });
      if (rows.length > 500) el('div', { class: 'why' }, d, '… +' + fmtI(rows.length - 500));
    });
  }

  /* ---------------- Тайлан татах ---------------- */
  const libCache = {};
  function loadExcel() {
    if (window.ExcelJS) return Promise.resolve();
    if (libCache.x) return libCache.x;
    const tryUrl = (src) => new Promise((res, rej) => {
      const d = window.define; window.define = undefined;
      const sc = document.createElement('script'); sc.src = src; sc.async = true;
      sc.onload = () => { window.define = d; window.ExcelJS ? res() : rej(new Error('exceljs')); };
      sc.onerror = () => { window.define = d; sc.remove(); rej(new Error('exceljs')); };
      document.head.appendChild(sc);
    });
    libCache.x = tryUrl('../shared/lib/exceljs.min.js').catch(() => tryUrl('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js')).catch((e) => { delete libCache.x; throw e; });
    return libCache.x;
  }
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  function runTable(recs) {
    const cols = [t('col.date'), t('col.hole'), t('col.no'), 'From', 'To', t('col.l'), 'Thk', t('col.unit'), t('col.unitName'), t('col.zone'), t('col.dir'), t('col.rqd'), t('col.note'), t('col.photos'), t('col.logger'), t('col.sampler'), t('col.weather'), t('col.phase')];
    const rows = recs.map((r) => [r.date || '', r.hole, r.no, r.from, r.to, r.len, r.thk, r.unit || '', r.unit ? unitLbl(r.unit) : '', r.zone ? zoneLbl(r.zone) : '', r.dir ? ynLbl(r.dir) : '', r.rqd ? ynLbl(r.rqd) : '', r.note, ATT_DONE ? nPh(r) : null,
      r.p ? person('logger', r.p.logger) : '', r.p ? person('sampler', r.p.sampler) : '', r.p && r.p.weather ? lbl('weather', r.p.weather) : '', r.p && r.p.phase ? lbl('phase', r.p.phase) : '']);
    return { cols, rows };
  }
  async function runExport() {
    const fmtSel = (document.querySelector('input[name=expFmt]:checked') || {}).value || 'xlsx';
    const st = $('expStatus'); st.className = ''; st.innerHTML = '<span class="spin"></span> ' + t('exp.busy'); $('expGo').disabled = true;
    const recs = FREC.slice().sort((a, b) => a.hole.localeCompare(b.hole) || (a.from || 0) - (b.from || 0));
    const base = 'ETT-Geotech_run-info_' + (F.to || '');
    try {
      const rt = runTable(recs);
      if (fmtSel === 'csv') {
        const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
        const csv = '﻿' + [rt.cols, ...rt.rows].map((r) => r.map(esc).join(',')).join('\r\n');
        saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), base + '.csv');
      } else {
        await loadExcel();
        const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro';
        const sheet = (name, cols, rows, widths, numFmt) => {
          const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
          ws.addRow(cols); rows.forEach((r) => ws.addRow(r));
          const h = ws.getRow(1); h.font = { bold: true, color: { argb: 'FFFFFFFF' } }; h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0C2839' } };
          ws.columns.forEach((c, i) => { c.width = widths[i] || 14; if (numFmt && numFmt[i]) c.numFmt = numFmt[i]; });
          ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
        };
        sheet(t('sh.runs'), rt.cols, rt.rows, [12, 15, 6, 9, 9, 9, 8, 8, 22, 14, 10, 10, 40, 8, 16, 16, 18, 12], [null, null, null, '0.00', '0.00', '0.00', '0.00']);
        const hs = holeStats(recs).sort((a, b) => a.hole.localeCompare(b.hole));
        sheet(t('sh.holes'), [t('col.hole'), t('col.runs'), 'From min', 'To max', t('col.len'), t('col.cover'), t('col.gaps'), t('col.gaps') + ', ' + t('u.m'), t('col.dates') + ' 1', t('col.dates') + ' 2', t('col.days'), t('col.dir'), t('col.rqd'), t('col.photo'), t('col.photos')],
          hs.map((h) => { const cp = covPct(h); return [h.hole, h.n, isFinite(h.min) ? h.min : null, isFinite(h.max) ? h.max : null, +h.len.toFixed(2), cp == null ? null : +(cp / 100).toFixed(4), h.gaps.length, +h.gapLen.toFixed(2), h.first, h.last, h.days.size, h.n ? +(h.dirY / h.n).toFixed(4) : null, h.n ? +(h.rqdY / h.n).toFixed(4) : null, ATT_DONE ? h.photo : null, ATT_DONE ? h.photos : null]; }),
          [16, 8, 10, 10, 12, 10, 9, 11, 12, 12, 8, 10, 10, 9, 9], [null, null, '0.00', '0.00', '0.00', '0%', null, '0.00', null, null, null, '0%', '0%']);
        const gp = []; hs.forEach((h) => h.gaps.forEach((g) => gp.push([h.hole, g.from, g.to, g.len, g.next.no])));
        sheet(t('sh.gaps'), [t('col.hole'), 'From', 'To', t('col.l'), t('col.no')], gp, [16, 10, 10, 10, 8], [null, '0.00', '0.00', '0.00']);
        const ss = sessionsOf(recs);
        sheet(t('sh.daily'), [t('col.date'), t('col.hole'), t('col.runs'), 'From min', 'To max', t('col.l'), t('col.logger'), t('col.sampler'), t('col.weather'), t('col.phase'), t('col.photos')],
          ss.map((s) => [s.date || '', s.hole, s.n, isFinite(s.min) ? s.min : null, isFinite(s.max) ? s.max : null, +s.len.toFixed(2), s.p ? person('logger', s.p.logger) : '', s.p ? person('sampler', s.p.sampler) : '', s.p && s.p.weather ? lbl('weather', s.p.weather) : '', s.p && s.p.phase ? lbl('phase', s.p.phase) : '', ATT_DONE ? s.recs.reduce((a, r) => a + nPh(r), 0) : null]),
          [12, 16, 8, 10, 10, 10, 16, 16, 18, 12, 8], [null, null, null, '0.00', '0.00', '0.00']);
        if (ADMIN) {
          const dq = []; runChecks(recs).forEach((c) => c.rows.forEach((r) => dq.push([t('sev.' + c.sev), t('dq.' + c.id), r.date || '', r.hole, r.no, r.from, r.to, String(c.val(r))])));
          sheet(t('sh.dq'), ['Severity', 'Check', t('col.date'), t('col.hole'), t('col.no'), 'From', 'To', t('col.value')], dq, [12, 44, 12, 15, 6, 9, 9, 30], [null, null, null, null, null, '0.00', '0.00']);
        }
        const buf = await wb.xlsx.writeBuffer();
        saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), base + '.xlsx');
      }
      st.textContent = t('exp.done');
    } catch (e) { st.className = 'err'; st.textContent = t('exp.err', (e && e.message) || e); }
    finally { $('expGo').disabled = false; }
  }
  function openExport() {
    $('expScope').textContent = t('exp.scope', fmtI(FREC.length), fmtI(new Set(FREC.map((r) => r.hole)).size), fmtDate(F.from), fmtDate(F.to));
    $('expStatus').textContent = ''; const d = $('expDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  /* ---------------- Хэл, үйл явдал ---------------- */
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    if (USER) $('userBtn').textContent = USER + ' · ' + t('signout');
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => setTab(b.id.slice(2))));
    $('presets').addEventListener('click', (e) => { const b = e.target.closest('button[data-days]'); if (!b || !RECS.length) return; setPreset(b.dataset.days); update(); });
    const onDate = () => { let a = $('dFrom').value, b = $('dTo').value; if (!a || !b) return; if (a > b) { const x = a; a = b; b = x; } F.from = a; F.to = b; F.preset = 'custom'; update(); };
    $('dFrom').addEventListener('change', onDate); $('dTo').addEventListener('change', onDate);
    $('holesToggle').addEventListener('click', () => { if (F.exHoles.size) F.exHoles.clear(); else HOLES.forEach((h) => F.exHoles.add(h.h)); renderFilters(); update(); });
    $('clearAll').addEventListener('click', () => { F.exHoles.clear(); F.exUnits.clear(); F.exZones.clear(); F.exPhase.clear(); setPreset('all'); renderFilters(); update(); });
    let sq = null; $('runSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { SS.q = e.target.value; SS.page = 0; renderRuns(); }, 160); });
    $('refreshBtn').addEventListener('click', () => { if (API) loadData(true); });
    $('filterToggle').addEventListener('click', () => { const f = $('filters'); const o = !f.classList.contains('open'); f.classList.toggle('open', o); $('filterToggle').setAttribute('aria-expanded', String(o)); });
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); ISSUE_CACHE = null; if (RECS.length) { renderFilters(); update(); } }));
    $('expBtn').addEventListener('click', openExport); $('expBtnTop').addEventListener('click', openExport);
    $('expClose').addEventListener('click', () => $('expDlg').close()); $('expCancel').addEventListener('click', () => $('expDlg').close()); $('expGo').addEventListener('click', runExport);
    $('photoClose').addEventListener('click', () => $('photoDlg').close());
    if (WIDE_MQ.addEventListener) WIDE_MQ.addEventListener('change', () => { if (TAB === 'runs' && RECS.length) renderRuns(); });
    $('photoPrev').addEventListener('click', () => { if (PV.i > 0) { PV.i--; showPhoto(); } });
    $('photoNext').addEventListener('click', () => { if (PV.i < PV.items.length - 1) { PV.i++; showPhoto(); } });
    $('photoDlg').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') $('photoPrev').click(); if (e.key === 'ArrowRight') $('photoNext').click(); });
    $('photoDlg').addEventListener('click', (e) => { if (e.target === $('photoDlg')) $('photoDlg').close(); });
    document.addEventListener('keydown', onRunKey);
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== TAB) setTab(h, true); });
    if (window.ResizeObserver) { let rt = null, lw = 0; new ResizeObserver(() => { const w = $('main').clientWidth; if (Math.abs(w - lw) < 4) return; lw = w; clearTimeout(rt); rt = setTimeout(renderTab, 140); }).observe($('main')); }
    setInterval(() => { if (!document.hidden && API && RECS.length) loadData(true); }, CONFIG.refreshMin * 60e3);
  }

  /* ---------------- Эхлэл ---------------- */
  function boot() {
    applyI18n(); wire();
    const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h, true);
    if (window.RI_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.RI_FIXTURE;
      API = { query: () => Promise.reject(new Error('fixture')), get: (url, q) => {
        if (/queryAttachments$/.test(url)) { const ids = String((q || {}).objectIds || '').split(',').map(Number); return Promise.resolve({ attachmentGroups: ids.filter((i) => fx.att[i]).map((i) => ({ parentObjectId: i, attachmentInfos: Array.from({ length: fx.att[i] }, (_, k) => ({ id: k + 1, name: 'run' + i + '_' + (k + 1) + '.jpg', contentType: 'image/jpeg' })) })) }); }
        return Promise.reject(new Error('fixture')); }, blob: (url) => { const k = +(/attachments\/(\d+)/.exec(url) || [0, 1])[1]; return fetch(fx.photos[(k - 1) % fx.photos.length]).then((r) => r.blob()); } };
      loadDomains(fx.fields0); loadDomains(fx.fields1);
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      ingest(fx.parents, fx.runs); setPreset('all'); $('loading').style.display = 'none'; renderFilters(); update(); setAdmin(fx.admin !== false); deepGo();
      loadAttachments().then(() => { ATT_DONE = true; ISSUE_CACHE = null; renderTab(); });
      return;
    }
    if (typeof window.require !== 'function') { showError(t('err.lib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        blob: (url) => esriRequest(url, { responseType: 'blob' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('signout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
          setAdmin(!!(p.user && p.user.role === 'org_admin'));
        }).catch(() => {});
        loadData(false);
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => showError(t('err.signin', (e && e.message) || e)));
      });
    }, () => showError(t('err.lib')));
  }
  window.RI = { boot, _state: F };
})();
