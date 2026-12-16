/* =====================================================================
   RegaPro · ЭТТ Геотех — Өрөмдлөгийн зураг
   Цооног: Aug_2026 > july_2026_Phase2 > GT_planned (дээжийн бүртгэлтэй ижил дараалал)
   Өдрийн явц: survey123 өдөр тутмын мэдээ
   Давхарга: Project_area, License, Faults, Outcrop (байгууллагын FeatureServer, нэвтрэлтээр)
   Хуудас өгөгдөл хадгалахгүй; бүгд нэвтэрсэн хэрэглэгчийн эрхээр уншигдана.
   ===================================================================== */
window.DM = (function () {
  'use strict';

  const SVC = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const CONFIG = {
    programs: [
      { id: 'aug26', url: SVC + 'Aug_2026/FeatureServer/0', fields: 'Label,PLANNED_DE,Final_Dept,BH_status,GT_status,ElevM,AZI,DIP' },
      { id: 'ph2', url: SVC + 'july_2026_Phase2/FeatureServer/0', fields: 'Label,Final_Dept,Phase,GT_status,ElevM' },
      { id: 'gt', url: SVC + 'GT_planned/FeatureServer/0', fields: 'Label,Planned_Depth,Completed_Depth,GT_status,Elevation' }
    ],
    overlays: [
      { id: 'area', url: SVC + 'Project_area/FeatureServer/0', color: [242, 209, 107], width: 2, style: 'solid', where: "Type IS NULL OR Type <> 'SEC LINES'" },   // «SEC LINES» шугамуудыг харуулахгүй
      { id: 'fault', url: SVC + 'Faults/FeatureServer/0', color: [255, 90, 90], width: 1.4, style: 'short-dash' },
      { id: 'lic', url: SVC + 'License/FeatureServer/0', color: [27, 108, 168], width: 2.2, style: 'solid', label: true },   // зөвхөн хүрээ, дүүргэлтгүй
      { id: 'outcrop', url: SVC + 'Outcrop/FeatureServer/0', color: [64, 62, 62], width: 1, opacity: 0.81, style: 'solid', fill: 0, fillClosed: true, dark: { color: [236, 234, 228], opacity: 0.85 }, point: true, icon: 'band', popup: true }   // «GT PLANNED HOLES» вэб газрын зурагтай ижил нарийн бараан саарал шугам, дүүргэлтгүй (0 = харагдахгүй ч дотор нь дарж болно); зөвхөн «Бараан» суурь зурагт цайвар
    ],
    dailyUrl: SVC + 'survey123_de52e203fb8f4910a02c81194d7b2607/FeatureServer/0',
    tzOffsetH: 8
  };
  /* Түлхүүргүй, CORS-той суурь зураг. Экспорт нь crossOrigin=anonymous-оор ижил хаягийг зурдаг. */
  const ESRI = 'https://services.arcgisonline.com/ArcGIS/rest/services/';
  const BM_ORDER = ['img', 'imgl', 'topo', 'otm', 'relief', 'dark'];
  const BASEMAPS = {
    img: { bg: '#0c2131', maxNative: 18, layers: [{ url: ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Imagery © Esri' }] },
    imgl: { bg: '#0c2131', maxNative: 18, layers: [
      { url: ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Imagery © Esri' },
      { url: ESRI + 'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', attr: 'Labels © Esri' }
    ] },
    topo: { bg: '#e7e1d4', maxNative: 19, layers: [{ url: ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', attr: 'Topo © Esri' }] },
    otm: { bg: '#f2efe4', maxNative: 17, layers: [{ url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', sub: 'abc', attr: '© OpenStreetMap contributors, SRTM · © OpenTopoMap (CC-BY-SA)' }] },
    relief: { bg: '#d0d0d0', maxNative: 16, layers: [{ url: ESRI + 'Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}', attr: 'Hillshade © Esri' }] },
    dark: { bg: '#1c1e21', maxNative: 16, layers: [{ url: ESRI + 'Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', attr: '© Esri, HERE, Garmin, FAO, NOAA, USGS' }] }
  };
  const basemapSpec = () => BASEMAPS[UI.basemap] || BASEMAPS.otm;
  const $ = (id) => document.getElementById(id);
  const readLang = () => { try { return JSON.parse(localStorage.getItem('dr_lang')) === 'en' ? 'en' : 'mn'; } catch (e) { return 'mn'; } };
  const saveLang = (l) => { try { localStorage.setItem('dr_lang', JSON.stringify(l)); } catch (e) { /* хаалттай */ } };
  const pref = (k, d) => { try { const v = localStorage.getItem('dm_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const savePref = (k, v) => { try { localStorage.setItem('dm_' + k, JSON.stringify(v)); } catch (e) { /* */ } };

  const I18N = {
    mn: {
      docTitle: 'Өрөмдлөгийн зураг · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Өрөмдлөгийн зураг',
      refresh: 'Шинэчлэх', signout: 'Гарах',
      checking: 'Нэвтрэлт шалгаж байна…', loading: 'Өгөгдөл ачаалж байна…',
      asof: '{0} цооног · сүүлийн мэдээ {1}', updated: 'Шинэчилсэн {0}',
      peek0: 'Цооногийн жагсаалт', peek: '{0} цооног · сүүлийн мэдээ {1}',
      's.kpi': 'Товч', filters: 'Шүүлтүүр', clear: 'Цэвэрлэх',
      'tab.sum': 'Тойм', 'tab.flt': 'Шүүлтүүр', 'tab.holes': 'Цооног', 'tab.map': 'Газар', 'side.close': 'Самбарыг хураах', 'side.open': 'Самбарыг дэлгэх',
      'f.program': 'Хөтөлбөр', 'f.status': 'Төлөв', 'f.group': 'Бүлэг', 'f.date': 'Сүүлийн мэдээний огноо',
      'f.latest': 'Сүүлийн өдөр', 'f.dateHint': 'Сүүлд энэ өдөр мэдээ ирсэн цооногийг үлдээнэ. Хамгийн сүүлийн мэдээ: {0}.',
      'f.noGroup': 'Бүлэггүй', 'f.none': 'Шүүлтүүргүй', 'f.search': 'Хайлт',
      's.holes': 'Цооног', 's.search': 'Цооног хайх', 's.none': 'Олдсонгүй', 's.nogeo': 'Байршилгүй',
      's.legend': 'Тайлбар', 's.layers': 'Давхарга', 's.labels': 'Цооногийн нэр',
      's.area': 'Төслийн талбай', 's.lic': 'Тусгай зөвшөөрөл', 's.fault': 'Хагарал', 's.outcrop': 'Гарш', 's.lyErr': 'ачаалагдсангүй', 's.bm': 'Газрын зураг', 's.exp': 'Экспорт',
      'cb.status': 'Төлөвөөр', 'cb.prog': 'Хөтөлбөрөөр',
      'bm.img': 'Сансрын зураг', 'bm.imgl': 'Сансар + нэр', 'bm.topo': 'Топограф', 'bm.otm': 'Изохипстэй топо', 'bm.relief': 'Рельеф', 'bm.dark': 'Бараан',
      'lg.hollow': 'Төлөвлөсөн (хоосон)', 'lg.filled': 'Өрөмдсөн / дууссан',
      'b.fit': 'Бүх цооног',
      'st.plan': 'Төлөвлөсөн', 'st.wo': 'Ажлын захиалга', 'st.drill': 'Өрөмдөж байна', 'st.done': 'Өрөмдлөг дууссан', 'st.lab': 'Лабораторид', 'st.rej': 'Цуцалсан', 'st.other': 'Бусад',
      'pg.aug26': '2026 · 8-р сар', 'pg.ph2': '2026 · 2-р үе', 'pg.gt': 'GT төлөвлөгөө', 'pg.none': 'Хөтөлбөрт ороогүй',
      'k.holes': 'Цооног', 'k.planned': 'Төлөвлөсөн', 'k.drilling': 'Өрөмдөж буй', 'k.done': 'Дууссан', 'k.metres': 'Өрөмдсөн', 'k.active': 'Идэвхтэй',
      'k.all': 'Бүгд', 'k.of': 'нийт {0}-оос', 'k.noRep': 'Мэдээ алга', 'k.pct': 'төлөвлөгөөний {0}',
      'u.m': 'м', yes: 'Тийм', no: 'Үгүй',
      'col.hole': 'Цооног', 'col.prog': 'Хөтөлбөр', 'col.group': 'Бүлэг', 'col.status': 'Төлөв',
      'col.planned': 'Төлөвлөсөн гүн, м', 'col.drilled': 'Өрөмдсөн гүн, м', 'col.pct': 'Гүйцэтгэл, %',
      'col.elev': 'Өндөр, м', 'col.az': 'Азимут', 'col.dip': 'Налуу', 'col.lat': 'Өргөрөг', 'col.lon': 'Уртраг',
      'col.geo': 'Байршилтай', 'col.last': 'Сүүлийн мэдээ', 'col.dayM': 'Тухайн өдрийн метр', 'col.note': 'Тэмдэглэл',
      'col.sumM': 'Өдрийн метрийн нийлбэр', 'col.days': 'Өрөмдсөн өдөр',
      'd.planned': 'Төлөвлөсөн гүн', 'd.drilled': 'Өрөмдсөн гүн', 'd.elev': 'Өндөр', 'd.azdip': 'Азимут / налуу',
      'd.coord': 'Солбицол', 'd.last': 'Сүүлийн мэдээ', 'd.dayM': 'Тухайн өдөр', 'd.note': 'Тэмдэглэл',
      'd.sum': 'Өдрийн метр (нийлбэр)', 'd.days': 'Өрөмдсөн өдөр', 'd.srcDaily': 'өдрийн мэдээ', 'd.srcLayer': 'GT давхарга',
      'd.noRep': 'Өдөр тутмын мэдээнд бүртгэгдээгүй.', 'd.noGeo': 'Байршилгүй — газрын зураг дээр харагдахгүй.',
      'd.dayNight': 'өдөр {0} · шөнө {1}',
      'exp.working': 'Бэлдэж байна…', 'exp.done': 'Татаж авлаа', 'exp.err': 'Экспорт амжилтгүй: {0}', 'exp.empty': 'Экспортлох цооног алга.',
      'exp.png': 'Газрын зураг', 'pdf.title': 'Өрөмдлөгийн зураг', 'pdf.sub': 'Байршлын зураг',
      'pdf.holes': 'Цооног', 'pdf.metres': 'Өрөмдсөн', 'pdf.date': 'Огноо', 'pdf.by': 'Боловсруулсан',
      'pdf.filters': 'Шүүлтүүр', 'pdf.scale': 'Масштаб', 'pdf.north': 'Хойд', 'pdf.page': 'Цооногийн жагсаалт',
      'pdf.nogeo': 'Байршилтай цооног алга', 'pdf.legend': 'Тэмдэглэгээ',
      'map.aria': 'Өрөмдлөгийн газрын зураг',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.p': 'Нэвтэрсний дараа цооногийн байршил, төлөв, өдрийн мэдээ газрын зураг дээр гарна.', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.',
      'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}',
      'err.part': 'Зарим өгөгдөл ачаалагдсангүй ({0}). Бусад нь хэвийн.', 'err.noHole': 'Холбоос дээрх цооног олдсонгүй: {0}',
      'err.map': 'Газрын зураг нээгдсэнгүй.'
    },
    en: {
      docTitle: 'Drilling map · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Drilling map',
      refresh: 'Refresh', signout: 'Sign out',
      checking: 'Checking sign-in…', loading: 'Loading data…',
      asof: '{0} holes · latest report {1}', updated: 'Updated {0}',
      peek0: 'Hole list', peek: '{0} holes · latest report {1}',
      's.kpi': 'Summary', filters: 'Filters', clear: 'Clear',
      'tab.sum': 'Overview', 'tab.flt': 'Filters', 'tab.holes': 'Holes', 'tab.map': 'Map', 'side.close': 'Collapse panel', 'side.open': 'Expand panel',
      'f.program': 'Programme', 'f.status': 'Status', 'f.group': 'Group', 'f.date': 'Date of last daily report',
      'f.latest': 'Latest day', 'f.dateHint': 'Keeps holes whose latest report is this day. Latest report in the data: {0}.',
      'f.noGroup': 'No group', 'f.none': 'No filters', 'f.search': 'Search',
      's.holes': 'Holes', 's.search': 'Search holes', 's.none': 'Nothing found', 's.nogeo': 'No location',
      's.legend': 'Legend', 's.layers': 'Layers', 's.labels': 'Hole names',
      's.area': 'Project area', 's.lic': 'License', 's.fault': 'Faults', 's.outcrop': 'Outcrop', 's.lyErr': 'did not load', 's.bm': 'Basemap', 's.exp': 'Export',
      'cb.status': 'By status', 'cb.prog': 'By programme',
      'bm.img': 'Imagery', 'bm.imgl': 'Imagery + labels', 'bm.topo': 'Topographic', 'bm.otm': 'Topo with contours', 'bm.relief': 'Relief', 'bm.dark': 'Dark',
      'lg.hollow': 'Planned (hollow)', 'lg.filled': 'Drilled / finished',
      'b.fit': 'All holes',
      'st.plan': 'Planned', 'st.wo': 'Work order', 'st.drill': 'Drilling', 'st.done': 'Drilling finished', 'st.lab': 'Lab testing', 'st.rej': 'Rejected', 'st.other': 'Other',
      'pg.aug26': '2026 · August', 'pg.ph2': '2026 · Phase 2', 'pg.gt': 'GT plan', 'pg.none': 'Not in a programme',
      'k.holes': 'Holes', 'k.planned': 'Planned', 'k.drilling': 'Drilling', 'k.done': 'Completed', 'k.metres': 'Drilled', 'k.active': 'Active',
      'k.all': 'All', 'k.of': 'of {0}', 'k.noRep': 'No reports', 'k.pct': '{0} of plan',
      'u.m': 'm', yes: 'Yes', no: 'No',
      'col.hole': 'Hole', 'col.prog': 'Programme', 'col.group': 'Group', 'col.status': 'Status',
      'col.planned': 'Planned depth, m', 'col.drilled': 'Drilled depth, m', 'col.pct': 'Progress, %',
      'col.elev': 'Elevation, m', 'col.az': 'Azimuth', 'col.dip': 'Dip', 'col.lat': 'Latitude', 'col.lon': 'Longitude',
      'col.geo': 'Has location', 'col.last': 'Latest report', 'col.dayM': 'Metres that day', 'col.note': 'Note',
      'col.sumM': 'Sum of daily metres', 'col.days': 'Drilling days',
      'd.planned': 'Planned depth', 'd.drilled': 'Drilled depth', 'd.elev': 'Elevation', 'd.azdip': 'Azimuth / dip',
      'd.coord': 'Coordinates', 'd.last': 'Latest report', 'd.dayM': 'That day', 'd.note': 'Note',
      'd.sum': 'Daily metres (sum)', 'd.days': 'Drilling days', 'd.srcDaily': 'daily report', 'd.srcLayer': 'GT layer',
      'd.noRep': 'Not in the daily reports.', 'd.noGeo': 'No location — it is not drawn on the map.',
      'd.dayNight': 'day {0} · night {1}',
      'exp.working': 'Preparing…', 'exp.done': 'Downloaded', 'exp.err': 'Export failed: {0}', 'exp.empty': 'Nothing to export.',
      'exp.png': 'Map', 'pdf.title': 'Drilling map', 'pdf.sub': 'Location plan',
      'pdf.holes': 'Holes', 'pdf.metres': 'Drilled', 'pdf.date': 'Date', 'pdf.by': 'Prepared by',
      'pdf.filters': 'Filters', 'pdf.scale': 'Scale', 'pdf.north': 'North', 'pdf.page': 'Hole list',
      'pdf.nogeo': 'No holes with a location', 'pdf.legend': 'Legend',
      'map.aria': 'Drilling map',
      'signin.h': 'Sign-in required', 'signin.p': 'After you sign in, hole locations, status and the daily reports appear on the map.', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.',
      'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}',
      'err.part': 'Some data did not load ({0}). The rest works.', 'err.noHole': 'The hole in the link was not found: {0}',
      'err.map': 'The map did not open.'
    }
  };
  let LANG = readLang();
  function t(k, ...a) {
    const L = I18N[LANG], v = (k in L) ? L[k] : (k in I18N.mn ? I18N.mn[k] : k);
    return typeof v === 'string' ? v.replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : '')) : v;
  }
  const nf = (d) => new Intl.NumberFormat('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const fmt = (v, d) => (v == null || !isFinite(+v)) ? '–' : nf(d == null ? 1 : d).format(+v);
  const fmtI = (v) => fmt(v, 0);
  const num = (v) => (v == null || v === '' || !isFinite(+v)) ? null : +v;
  const ubDate = (ms) => new Date(ms + CONFIG.tzOffsetH * 3600e3).toISOString().slice(0, 10);
  const ubNow = () => new Date(Date.now() + CONFIG.tzOffsetH * 3600e3).toISOString().slice(11, 16);
  const TODAY = () => ubDate(Date.now());
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(s) {
    if (!s) return '–';
    const y = s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    return LANG === 'en' ? d + ' ' + MONTHS_EN[m - 1] + ' ' + y : y + '.' + String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0');
  }
  function el(tag, attrs, parent, text) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') e.className = v;
      else e.setAttribute(k, v === true ? '' : String(v));
    });
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Төлөв, өнгө — дээжийн бүртгэл / 3D-тэй ижил */
  const ST_ORDER = ['plan', 'wo', 'drill', 'done', 'lab', 'rej', 'other'];
  const ST_COLOR = { plan: '#9aa4ad', wo: '#f2a600', drill: '#00b894', done: '#257de0', lab: '#6a4ce2', rej: '#ec4647', other: '#c2c9cf' };
  const PG_ORDER = ['aug26', 'ph2', 'gt', 'none'];
  const PG_COLOR = { aug26: '#2e8b33', ph2: '#257de0', gt: '#f2a600', none: '#9aa4ad' };
  function normStatus(s) {
    const v = String(s || '').trim().toLowerCase();
    if (!v) return 'plan';
    if (/^planned?$/.test(v)) return 'plan';
    if (/work\s*order/.test(v)) return 'wo';
    if (/finish|complete|дууссан/.test(v)) return 'done';
    if (/drill/.test(v)) return 'drill';
    if (/lab/.test(v)) return 'lab';
    if (/reject|cancel/.test(v)) return 'rej';
    return 'other';
  }
  const HOLE_RE = /^[A-Z]{2,6}_\d{3,6}[A-Z]?$/;
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map((x) => String(x).trim().toUpperCase().replace(/-/g, '_')));
  function normHole(s) {
    const h = String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_');
    return HOLE_RE.test(h) && !LAB_ONLY.has(h) ? h : null;
  }
  const stLbl = (k) => t('st.' + k);
  const pgLbl = (k) => t('pg.' + k);
  function isFilled(h) { return (h.drilled > 0) || h.status === 'drill' || h.status === 'done' || h.status === 'lab'; }
  function holeColor(h) { return UI.colorBy === 'prog' ? (PG_COLOR[h.prog] || PG_COLOR.none) : (ST_COLOR[h.status] || ST_COLOR.other); }

  let API = null, USER = '', HOLES = [], BYH = new Map(), FH = [], LAST_DATE = null, PARTIAL = [];
  let SEL = null, scrollSel = false, pendingHole = null;
  const F = { exProg: new Set(), exSt: new Set(), exGroup: new Set(), date: '', q: '' };
  const UI = {
    basemap: BM_ORDER.indexOf(pref('bm', 'otm')) >= 0 ? pref('bm', 'otm') : 'otm',
    colorBy: pref('cb', 'status') === 'prog' ? 'prog' : 'status',
    labels: pref('lb', true) !== false,
    layers: Object.assign({ area: true, lic: true, fault: true, outcrop: true }, pref('ly', {}) || {})
  };
  const MAP = { map: null, base: null, holes: null, ovGroup: null, ov: {}, gj: {}, meta: {}, ovErr: {}, ovReady: false };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function applyI18n() {
    document.documentElement.lang = LANG;
    document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    const map = $('map'); if (map) map.setAttribute('aria-label', t('map.aria'));
    const q = $('q'); if (q) q.setAttribute('aria-label', t('s.search'));
    const rd = $('repDate'); if (rd) rd.setAttribute('aria-label', t('f.date'));
    if (USER) { const ub = $('userBtn'); ub.hidden = false; ub.textContent = USER + ' · ' + t('signout'); }
    const cb = $('cbSeg'); if (cb) cb.setAttribute('aria-label', t('s.legend'));
    const bm = $('bmGrid'); if (bm) bm.setAttribute('aria-label', t('s.bm'));
  }
  function showError(msg) {
    const b = $('err'); if (!b) return;
    b.hidden = !msg; b.textContent = msg || '';
  }
  function showNote(msg) { const n = $('note'); n.hidden = !msg; n.textContent = msg || ''; }
  function showVeil(msg) { const v = $('veil'); v.hidden = false; $('veilTx').textContent = msg; }
  function hideVeil() { $('veil').hidden = true; }
  function setExp(on) { ['exCsv', 'exXlsx', 'exPng', 'exPdf'].forEach((id) => { $(id).disabled = !on; }); }

  /* ---------------- Өгөгдөл ---------------- */
  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, Object.assign({ where: '1=1', returnGeometry: false, resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(params && params.returnGeometry ? feats : feats.map((f) => f.attributes || f));
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  function asLonLat(g) {
    if (!g || !isFinite(+g.x) || !isFinite(+g.y)) return null;
    let lon = +g.x, lat = +g.y;
    if (Math.abs(lon) > 180 || Math.abs(lat) > 90) {
      lon = lon * 180 / 20037508.34;
      lat = Math.atan(Math.sinh(lat * Math.PI / 20037508.34)) * 180 / Math.PI;
    }
    if (!isFinite(lon) || !isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return null;
    return { lon: lon, lat: lat };
  }
  function blank(hole) {
    return {
      hole: hole, prog: 'none', group: null, status: 'other', statusRaw: '',
      planned: null, layerDone: null, elev: null, az: null, dip: null, lon: null, lat: null, sources: [],
      days: new Map(), last: null, lastRep: null, metresSum: 0, dayN: 0, depthDaily: null, drilled: null, drilledFrom: null
    };
  }
  function ingestPrograms(sets) {
    BYH = new Map();
    CONFIG.programs.forEach((pg) => {
      (sets[pg.id] || []).forEach((f) => {
        const a = f.attributes || f, g = f.geometry;
        const hole = normHole(a.Label); if (!hole) return;
        let h = BYH.get(hole);
        const first = !h;
        if (!h) { h = blank(hole); BYH.set(hole, h); }
        const st = normStatus(a.GT_status);
        const planned = pg.id === 'aug26' ? (num(a.Final_Dept) || num(a.PLANNED_DE)) : pg.id === 'ph2' ? num(a.Final_Dept) : num(a.Planned_Depth);
        h.sources.push({ prog: pg.id, status: st, raw: a.GT_status || '', planned: planned });
        if (first) {
          h.prog = pg.id; h.status = st; h.statusRaw = a.GT_status || ''; h.planned = planned;
          h.group = pg.id === 'aug26' ? (a.BH_status || null) : null;
          h.elev = num(a.ElevM != null ? a.ElevM : a.Elevation);
          if (!(h.elev > 0)) h.elev = null;
          h.az = num(a.AZI); h.dip = num(a.DIP);
        }
        if (h.planned == null && planned != null) h.planned = planned;
        if (h.elev == null) { const ev = num(a.ElevM != null ? a.ElevM : a.Elevation); if (ev > 0) h.elev = ev; }
        if (h.az == null && num(a.AZI) != null) h.az = num(a.AZI);
        if (h.dip == null && num(a.DIP) != null) h.dip = num(a.DIP);
        if (pg.id === 'gt' && num(a.Completed_Depth) != null) h.layerDone = num(a.Completed_Depth);
        if (h.lon == null) { const ll = asLonLat(g); if (ll) { h.lon = ll.lon; h.lat = ll.lat; } }
      });
    });
  }
  function holeNames(a) {
    const raw = String(a.drillholes || '').trim();
    const src = (!raw || raw.toLowerCase() === 'other') ? String(a.drillholes_other || '') : raw;
    const hs = [];
    src.split(/[,;/]+/).forEach((p) => { const h = normHole(p); if (h && hs.indexOf(h) < 0) hs.push(h); });
    return hs;
  }
  function ingestDaily(attrs) {
    (attrs || []).forEach((a) => {
      if (a.is_transport != null && a.is_transport !== '' && !/^(no|false|0|үгүй)$/i.test(String(a.is_transport))) return;
      const hs = holeNames(a); if (!hs.length) return;
      const hole = hs[0];
      let h = BYH.get(hole);
      if (!h) { h = blank(hole); BYH.set(hole, h); }
      const ms = a._date != null ? a._date : a.CreationDate;
      const date = ms ? ubDate(ms) : null; if (!date) return;
      const mDay = num(a.drilled_m_day), mNight = num(a.drilled_m_night);
      const metres = num(a.drilled_m_per_day) != null ? num(a.drilled_m_per_day) : ((mDay || 0) + (mNight || 0));
      let d = h.days.get(date);
      if (!d) { d = { date: date, metres: 0, notes: [], depth: null, day: 0, night: 0 }; h.days.set(date, d); }
      if (metres > 0) d.metres += metres;
      if (mDay > 0) d.day += mDay;
      if (mNight > 0) d.night += mNight;
      const note = String(a.note_ || '').trim();
      if (note && d.notes.indexOf(note) < 0) d.notes.push(note);
      const dep = num(a.total_depth_m);
      if (dep != null && (d.depth == null || dep > d.depth)) d.depth = dep;
    });
    BYH.forEach((h) => {
      let last = null, depth = null, sum = 0, n = 0;
      h.days.forEach((d) => {
        sum += d.metres;
        if (d.metres > 0) n++;
        if (d.depth != null && (depth == null || d.depth > depth)) depth = d.depth;
        if (!last || d.date > last.date) last = d;
      });
      h.metresSum = sum; h.dayN = n; h.depthDaily = depth;
      h.last = last ? last.date : null;
      h.lastRep = last ? { date: last.date, metres: last.metres, note: last.notes.join(' · '), depth: last.depth, day: last.day, night: last.night } : null;
      if (depth > 0) { h.drilled = depth; h.drilledFrom = 'daily'; }
      else if (h.layerDone > 0) { h.drilled = h.layerDone; h.drilledFrom = 'layer'; }
      else { h.drilled = null; h.drilledFrom = null; }
    });
    HOLES = Array.from(BYH.values()).sort((a, b) => a.hole.localeCompare(b.hole));
    LAST_DATE = HOLES.reduce((m, h) => (!h.last ? m : (!m || h.last > m) ? h.last : m), null);
  }
  async function loadAll(isRefresh) {
    showVeil(t('loading'));
    $('refreshBtn').disabled = true; PARTIAL = []; setExp(false);
    try {
      const progs = await Promise.all(CONFIG.programs.map((pg) => queryAll(pg.url, { outFields: pg.fields, returnGeometry: true, outSR: 4326 }).then((r) => [pg.id, r]).catch((e) => { PARTIAL.push(pg.id); console.warn(pg.id, e); return [pg.id, []]; })));
      const sets = {}; progs.forEach((pair) => { sets[pair[0]] = pair[1]; });
      if (!progs.some((pair) => pair[1].length)) throw new Error(PARTIAL.join(', ') || 'programs');
      let daily = [];
      try { daily = await queryAll(CONFIG.dailyUrl, { outFields: 'objectid,_date,CreationDate,drillholes,drillholes_other,drilled_m_per_day,drilled_m_day,drilled_m_night,total_depth_m,note_,is_transport' }); }
      catch (e) { PARTIAL.push('daily'); console.warn('daily', e); }
      ingestPrograms(sets); ingestDaily(daily);
      hideVeil();
      showError(PARTIAL.length ? t('err.part', PARTIAL.join(', ')) : '');
      $('asof').textContent = t('asof', fmtI(HOLES.length), LAST_DATE ? fmtDate(LAST_DATE) : '–');
      $('updated').textContent = t('updated', ubNow());
      renderFilters(); renderDateHint(); update(); setExp(true);
      const want = !isRefresh ? pendingHole : null;
      pendingHole = null;
      requestAnimationFrame(() => {
        if (!MAP.map) return;
        MAP.map.invalidateSize();
        if (!isRefresh) fitVisible(false);
        if (want) { if (BYH.has(want)) selectHole(want, true); else showNote(t('err.noHole', want)); }
      });
      loadOverlays();
    } catch (e) {
      hideVeil();
      showError(t('err.load', (e && e.message) || e));
    } finally { $('refreshBtn').disabled = false; }
  }

  /* ---------------- Шүүлтүүр ---------------- */
  const gKey = (h) => h.group || '__none';
  function pass(h) {
    if (F.exProg.has(h.prog) || F.exSt.has(h.status) || F.exGroup.has(gKey(h))) return false;
    if (F.date && h.last !== F.date) return false;
    if (F.q && h.hole.indexOf(F.q) < 0 && String(h.group || '').toUpperCase().indexOf(F.q) < 0) return false;
    return true;
  }
  function compute() { FH = HOLES.filter(pass); }
  function baseRows() {
    return HOLES.filter((h) => !F.exProg.has(h.prog) && !F.exSt.has(h.status) && !F.exGroup.has(gKey(h)) && !(F.q && h.hole.indexOf(F.q) < 0 && String(h.group || '').toUpperCase().indexOf(F.q) < 0));
  }
  function chk(box, label, count, on, color, fn) {
    const lab = el('label', { class: 'chip' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = on;
    cb.addEventListener('change', () => fn(cb.checked));
    if (color) { const i = el('i', { class: 'sw filled' }, lab); i.style.background = color; i.style.borderColor = '#fff'; }
    el('span', null, lab, label);
    el('em', null, lab, fmtI(count));
  }
  function renderFilters() {
    const cnt = (fn) => { const m = new Map(); HOLES.forEach((h) => { const k = fn(h); m.set(k, (m.get(k) || 0) + 1); }); return m; };
    const tog = (set, k) => (on) => { if (on) set.delete(k); else set.add(k); update(); };
    const pc = cnt((h) => h.prog), pl = $('progList'); pl.innerHTML = '';
    PG_ORDER.filter((k) => pc.get(k)).forEach((k) => chk(pl, pgLbl(k), pc.get(k), !F.exProg.has(k), PG_COLOR[k], tog(F.exProg, k)));
    const sc = cnt((h) => h.status), sl = $('statusList'); sl.innerHTML = '';
    ST_ORDER.filter((k) => sc.get(k)).forEach((k) => chk(sl, stLbl(k), sc.get(k), !F.exSt.has(k), ST_COLOR[k], tog(F.exSt, k)));
    const gc = cnt(gKey), gl = $('groupList'); gl.innerHTML = '';
    Array.from(gc.keys()).sort((a, b) => (a === '__none') - (b === '__none') || String(a).localeCompare(String(b))).forEach((k) => chk(gl, k === '__none' ? t('f.noGroup') : k, gc.get(k), !F.exGroup.has(k), null, tog(F.exGroup, k)));
  }
  function renderDateHint() { $('dateHint').textContent = LAST_DATE ? t('f.dateHint', fmtDate(LAST_DATE)) : ''; }
  function anyFilter() { return F.exProg.size || F.exSt.size || F.exGroup.size || F.date || F.q; }
  function filterSummary() {
    const parts = [];
    if (F.exProg.size) parts.push(t('f.program') + ': ' + PG_ORDER.filter((k) => !F.exProg.has(k)).map(pgLbl).join(', '));
    if (F.exSt.size) parts.push(t('f.status') + ': ' + ST_ORDER.filter((k) => !F.exSt.has(k)).map(stLbl).join(', '));
    if (F.exGroup.size) parts.push(t('f.group'));
    if (F.date) parts.push(t('f.date') + ': ' + F.date);
    if (F.q) parts.push(t('f.search') + ': ' + F.q);
    return parts.join(' · ') || t('f.none');
  }
  function kpiPack() {
    let planned = 0, drilling = 0, done = 0, metres = 0, got = 0, plan = 0;
    FH.forEach((h) => {
      if (h.status === 'plan' || h.status === 'wo') planned++;
      else if (h.status === 'drill') drilling++;
      else if (h.status === 'done' || h.status === 'lab') done++;
      if (h.drilled > 0) metres += h.drilled;
      if (h.planned > 0) { plan += h.planned; if (h.drilled > 0) got += h.drilled; }
    });
    const active = LAST_DATE ? baseRows().filter((h) => h.last === LAST_DATE).length : 0;
    return { n: FH.length, planned: planned, drilling: drilling, done: done, metres: metres, active: active, pct: plan > 0 ? Math.round(got / plan * 100) : null };
  }
  function renderKpis() {
    const k = kpiPack(), box = $('kpis'); box.innerHTML = '';
    const card = (label, value, sub) => { const d = el('div', { class: 'kpi' }, box); el('div', { class: 'l' }, d, label); const v = el('div', { class: 'v' }, d); v.appendChild(document.createTextNode(value)); el('div', { class: 's' }, d, sub || ''); return v; };
    card(t('k.holes'), fmtI(k.n), anyFilter() ? t('k.of', fmtI(HOLES.length)) : t('k.all'));
    card(t('k.planned'), fmtI(k.planned), '');
    card(t('k.drilling'), fmtI(k.drilling), '');
    card(t('k.done'), fmtI(k.done), '');
    const mv = card(t('k.metres'), fmt(k.metres, 0), k.pct != null ? t('k.pct', k.pct + '%') : '');
    mv.appendChild(document.createTextNode(' ')); const sm = el('small', null, mv, t('u.m')); mv.appendChild(sm);
    card(t('k.active'), LAST_DATE ? fmtI(k.active) : '–', LAST_DATE ? fmtDate(LAST_DATE) : t('k.noRep'));
    $('peekTx').textContent = HOLES.length ? t('peek', fmtI(FH.length), LAST_DATE ? fmtDate(LAST_DATE) : '–') : t('peek0');
    renderTabBadges();
  }
  function depthTxt(h) {
    const d = h.drilled != null ? fmt(h.drilled, 0) : '–';
    const p = h.planned != null ? fmt(h.planned, 0) : '–';
    return d + ' / ' + p + ' ' + t('u.m');
  }
  function renderList() {
    const host = $('hList'); host.innerHTML = '';
    const geo = FH.filter((h) => h.lon != null);
    const bare = FH.filter((h) => h.lon == null);
    if (!FH.length) { el('div', { class: 'empty' }, host, t('s.none')); return; }
    const add = (h) => {
      const b = el('button', { type: 'button' }, host);
      if (h.hole === SEL) b.setAttribute('aria-current', 'true');
      const sw = el('i', { class: 'sw ' + (isFilled(h) ? 'filled' : 'hollow') }, b);
      sw.style.borderColor = holeColor(h); if (isFilled(h)) sw.style.background = holeColor(h);
      const lab = el('span', { class: 'nm' }, b);
      el('b', null, lab, h.hole);
      if (h.lon == null) el('span', { class: 'flag' }, lab, t('s.nogeo'));
      el('small', null, b, depthTxt(h));
      b.title = pgLbl(h.prog) + (h.group ? ' · ' + h.group : '') + ' · ' + stLbl(h.status);
      b.addEventListener('click', () => selectHole(h.hole, true));
    };
    // Төлөв (эсвэл хөтөлбөр)-өөр бүлэглэнэ — бүлэг бүр хажуу самбарт эвхэгдэнэ (ett.js)
    const byProg = UI.colorBy === 'prog', kOf = (h) => (byProg ? h.prog : h.status), order = byProg ? PG_ORDER : ST_ORDER;
    order.concat([...new Set(geo.map(kOf))].filter((k) => !order.includes(k))).forEach((k) => {
      const g = geo.filter((h) => kOf(h) === k); if (!g.length) return;
      el('div', { class: 'grp' }, host, (byProg ? pgLbl(k) : stLbl(k)) + ' · ' + fmtI(g.length)); g.forEach(add);
    });
    if (bare.length) { el('div', { class: 'grp' }, host, t('s.nogeo') + ' · ' + fmtI(bare.length)); bare.forEach(add); }
    if (scrollSel) {
      const cur = host.querySelector('[aria-current="true"]');
      if (cur && cur.offsetParent) cur.scrollIntoView({ block: 'nearest' });
      scrollSel = false;
    }
  }
  function renderLegend() {
    const lg = $('legend'); lg.innerHTML = '';
    const keys = UI.colorBy === 'prog' ? PG_ORDER.filter((k) => HOLES.some((h) => h.prog === k)) : ST_ORDER.filter((k) => HOLES.some((h) => h.status === k));
    keys.forEach((k) => {
      const s = el('span', null, lg);
      const i = el('i', { class: 'sw filled' }, s);
      const c = UI.colorBy === 'prog' ? PG_COLOR[k] : ST_COLOR[k];
      i.style.background = c; i.style.borderColor = '#fff';
      s.appendChild(document.createTextNode(UI.colorBy === 'prog' ? pgLbl(k) : stLbl(k)));
    });
    const key = $('lgKey'); key.innerHTML = '';
    [{ cls: 'hollow', label: t('lg.hollow'), c: '#5b6670' }, { cls: 'filled', label: t('lg.filled'), c: '#5b6670' }].forEach((it) => {
      const s = el('span', null, key); const i = el('i', { class: 'sw ' + it.cls }, s);
      i.style.borderColor = it.c; if (it.cls === 'filled') i.style.background = it.c;
      s.appendChild(document.createTextNode(it.label));
    });
    CONFIG.overlays.forEach((o) => {
      if (!MAP.ov[o.id]) return;
      const s = el('span', null, key);
      const col = 'rgb(' + o.color.join(',') + ')';
      if (o.icon === 'band') el('i', { class: 'gsh' }, s);
      else if (o.point) { const i = el('i', { class: 'sw filled' }, s); i.style.background = col; i.style.borderColor = '#fff'; }
      else el('i', { class: 'ln' + (o.style === 'solid' ? '' : ' dash'), style: 'border-top-color:' + col }, s);
      s.appendChild(document.createTextNode(t('s.' + o.id)));
    });
  }
  function renderLayerNotes() {
    const n = $('lyNote'); if (!n) return;
    const bad = CONFIG.overlays.filter((o) => MAP.ovErr[o.id]);
    n.hidden = !bad.length;
    n.textContent = bad.map((o) => t('s.' + o.id) + ' — ' + t('s.lyErr')).join(' · ');
  }
  function update() { compute(); renderKpis(); renderList(); renderLegend(); refreshMarkers(); }

  /* ---------------- Газрын зураг ---------------- */
  function buildMap() {
    if (MAP.map || !window.L) { if (!window.L) showError(t('err.map')); return; }
    const map = window.L.map($('map'), { zoomControl: true, attributionControl: true, scrollWheelZoom: true });
    map.attributionControl.setPrefix(false);
    map.zoomControl.setPosition('topright');
    MAP.base = window.L.layerGroup().addTo(map);
    applyBasemap();
    MAP.ovGroup = window.L.layerGroup().addTo(map);
    MAP.holes = window.L.layerGroup().addTo(map);
    map.setView([45.5, 106.5], 5);
    map.on('zoomend', () => refreshMarkers());
    MAP.map = map;
    requestAnimationFrame(() => map.invalidateSize());
  }
  function labelOn(n) { return UI.labels && (n <= 40 || (MAP.map && MAP.map.getZoom() >= 13)); }
  function refreshMarkers() {
    if (!MAP.holes || !window.L) return;
    const L = window.L;
    MAP.holes.clearLayers();
    const pts = FH.filter((h) => h.lon != null);
    const show = labelOn(pts.length);
    pts.sort((a, b) => (isFilled(a) - isFilled(b)) || ((a.hole === SEL) - (b.hole === SEL)) || a.hole.localeCompare(b.hole)).forEach((h) => {
      const sel = h.hole === SEL, filled = isFilled(h), c = holeColor(h);
      const m = L.circleMarker([h.lat, h.lon], {
        radius: sel ? 9 : 6.5,
        color: sel ? '#ffeb3b' : (filled ? '#ffffff' : c),
        weight: sel ? 3 : (filled ? 1.5 : 2.5),
        fillColor: c,
        fillOpacity: filled ? 0.95 : 0,
        bubblingMouseEvents: false
      }).addTo(MAP.holes);
      const lab = show || sel;
      m.bindTooltip(esc(h.hole), { permanent: lab, direction: 'top', offset: [0, sel ? -12 : -8], className: 'hlabel' + (sel ? ' sel' : ''), opacity: 0.95 });
      m.on('click', () => selectHole(h.hole, false));
    });
  }
  function boundsOf(pts) {
    const L = window.L;
    if (pts.length === 1) {
      const h = pts[0];
      return L.latLngBounds([h.lat - 0.012, h.lon - 0.018], [h.lat + 0.012, h.lon + 0.018]);
    }
    return L.latLngBounds(pts.map((h) => [h.lat, h.lon])).pad(0.14);
  }
  function fitVisible(animate) {
    if (!MAP.map) return;
    const pts = FH.filter((h) => h.lon != null);
    if (!pts.length) return;
    MAP.map.invalidateSize();
    MAP.map.fitBounds(boundsOf(pts), { padding: [36, 36], maxZoom: 15, animate: !!animate });
  }
  // «Бараан» суурь зураг дээр «dark» тохиргоог хэрэглэнэ (сансарт бараан хэвээр). fillClosed: зөвхөн хаалттай хүрээг дүүргэнэ (нээлттэй шугамыг биш)
  const darkBm = () => UI.basemap === 'dark';
  const ovSpec = (o) => (o.dark && darkBm() ? Object.assign({}, o, o.dark) : o);
  const ringClosed = (c) => !!c && c.length >= 4 && Math.abs(c[0][0] - c[c.length - 1][0]) < 1e-7 && Math.abs(c[0][1] - c[c.length - 1][1]) < 1e-7;
  const featClosed = (g) => !!g && (/Polygon/.test(g.type) || (g.type === 'LineString' ? ringClosed(g.coordinates) : g.type === 'MultiLineString' && g.coordinates.length > 0 && g.coordinates.every(ringClosed)));
  const ovStyle = (o, ft) => {
    const s = ovSpec(o), col = 'rgb(' + s.color.join(',') + ')';
    return {
      color: col, weight: s.width, opacity: s.opacity || 0.95,
      fill: s.fill != null && (!s.fillClosed || !ft || featClosed(ft.geometry)), fillColor: col, fillOpacity: s.fill || 0,
      dashArray: s.style === 'solid' ? null : (s.style === 'dash' ? '8 6' : '4 4')
    };
  };
  function restyleOverlays() {
    CONFIG.overlays.forEach((o) => { const ly = MAP.ov && MAP.ov[o.id]; if (o.dark && ly && ly.setStyle) ly.setStyle((ft) => ovStyle(o, ft)); });
  }
  const SKIP_FIELD = /^(objectid|fid|globalid|shape|shape_length|shape_area|shape__length|shape__area|gdb_geomattr_data|created_user|created_date|last_edited_user|last_edited_date|st_area\(shape\)|st_length\(shape\))$/i;
  function fieldRank(name) {
    const n = String(name || '').toLowerCase();
    if (SKIP_FIELD.test(n)) return 90;
    if (/lith|rock|чулуу/.test(n)) return 0;
    if (/licen|permit|тусгай/.test(n)) return 1;
    if (/name|label|title|нэр/.test(n)) return 2;
    if (/desc|note|comment|remark|тайлбар/.test(n)) return 3;
    if (/date|time|огноо/.test(n)) return 4;
    if (/(^|_)(id|no|num|number|code)($|_)/.test(n)) return 5;
    return 20;
  }
  function showVal(v) {
    if (v == null || v === '') return '';
    if (typeof v === 'number' && v > 1e11 && v < 4e12) { try { return fmtDate(ubDate(v)); } catch (e) { return String(v); } }
    return String(v);
  }
  function propRows(props, fields) {
    const alias = {};
    (fields || []).forEach((f) => { if (f && f.name) alias[f.name] = f.alias || f.name; });
    return Object.keys(props || {}).filter((k) => showVal(props[k]) && fieldRank(k) < 80).sort((a, b) => fieldRank(a) - fieldRank(b) || a.localeCompare(b)).slice(0, 8).map((k) => [alias[k] || k, showVal(props[k])]);
  }
  function featureLabel(props) {
    const keys = Object.keys(props || {}).filter((k) => showVal(props[k]) && fieldRank(k) < 10);
    keys.sort((a, b) => fieldRank(a) - fieldRank(b));
    return keys.length ? showVal(props[keys[0]]) : '';
  }
  function popupHtml(title, props, fields) {
    const rows = propRows(props, fields);
    const body = rows.map((r) => '<div><b>' + esc(r[0]) + '</b> ' + esc(r[1]) + '</div>').join('');
    return '<div class="ovpop"><strong>' + esc(title) + '</strong>' + body + '</div>';
  }
  async function queryGeo(url, where) {
    let off = 0, all = [];
    for (let i = 0; i < 40; i++) {
      const d = await API.get(url + '/query', { f: 'geojson', where: where || '1=1', outFields: '*', returnGeometry: true, outSR: 4326, resultOffset: off, resultRecordCount: 2000 });
      if (d && d.error) throw new Error(d.error.message || 'query');
      const feats = (d && d.features) || [];
      all = all.concat(feats);
      if (!d || !d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  function overlayLayer(o, feats, geom) {
    const L = window.L;
    const isPoint = /Point/i.test(geom) || (feats[0] && feats[0].geometry && /Point/.test(feats[0].geometry.type));
    const opt = {
      interactive: !!(o.popup || o.label),
      style: (ft) => ovStyle(o, ft),
      pointToLayer: (ft, latlng) => L.circleMarker(latlng, { radius: 6, color: '#fff', weight: 1.5, fillColor: 'rgb(' + o.color.join(',') + ')', fillOpacity: 0.95 }),
      onEachFeature: (ft, layer) => {
        const props = ft.properties || {};
        if (o.label) {
          const lab = featureLabel(props);
          if (lab) layer.bindTooltip(esc(lab), { permanent: feats.length <= 40, direction: 'center', className: 'liclabel', opacity: 0.95 });
        }
        if (o.popup) layer.on('click', (e) => {
          L.popup({ maxWidth: 280, className: 'ovpopwrap' }).setLatLng(e.latlng).setContent(popupHtml(t('s.' + o.id), props, (MAP.meta[o.id] || {}).fields)).openOn(MAP.map);
          if (e.originalEvent) L.DomEvent.stopPropagation(e.originalEvent);
        });
      }
    };
    if (!isPoint) delete opt.pointToLayer;
    return L.geoJSON({ type: 'FeatureCollection', features: feats }, opt);
  }
  async function loadOverlays() {
    if (!API || !MAP.map || MAP.ovReady || !window.L) return;
    MAP.ovReady = true;
    await Promise.all(CONFIG.overlays.map(async (o) => {
      try {
        const meta = await API.get(o.url, { f: 'json' });
        if (meta && meta.error) throw new Error(meta.error.message || 'layer');
        const feats = await queryGeo(o.url, o.where);
        if (!feats.length) return;
        MAP.gj[o.id] = feats;
        MAP.meta[o.id] = { geom: (meta && meta.geometryType) || '', fields: (meta && meta.fields) || [] };
        MAP.ov[o.id] = overlayLayer(o, feats, MAP.meta[o.id].geom);
        delete MAP.ovErr[o.id];
      } catch (e) { MAP.ovErr[o.id] = (e && e.message) || String(e); }
    }));
    applyLayers(); renderLegend(); renderLayerNotes();
  }
  function applyLayers() {
    if (!MAP.ovGroup) return;
    CONFIG.overlays.forEach((o) => {
      const layer = MAP.ov[o.id]; if (!layer) return;
      const on = !!UI.layers[o.id];
      if (on && !MAP.ovGroup.hasLayer(layer)) layer.addTo(MAP.ovGroup);
      else if (!on && MAP.ovGroup.hasLayer(layer)) MAP.ovGroup.removeLayer(layer);
    });
  }
  function applyBasemap() {
    if (!MAP.base || !window.L) return;
    const spec = basemapSpec();
    MAP.base.clearLayers();
    spec.layers.forEach((ly) => {
      const opt = { maxZoom: 19, maxNativeZoom: spec.maxNative, attribution: ly.attr };
      if (ly.sub) opt.subdomains = ly.sub;
      window.L.tileLayer(ly.url, opt).addTo(MAP.base);
    });
    const box = $('map'); if (box) box.style.background = spec.bg;
  }
  function setBasemap(id) {
    if (BM_ORDER.indexOf(id) < 0) return;
    UI.basemap = id; savePref('bm', id);
    applyBasemap(); restyleOverlays();
    document.querySelectorAll('#bmGrid button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.bm === id)));
    if ($('bmName')) $('bmName').textContent = t('bm.' + id);
  }
  function renderBasemap() {
    const host = $('bmGrid'); if (!host) return;
    host.innerHTML = '';
    host.setAttribute('aria-label', t('s.bm'));
    BM_ORDER.forEach((id) => {
      const b = el('button', { type: 'button', class: 'bm bm-' + id, role: 'radio', 'data-bm': id, 'aria-checked': String(id === UI.basemap) }, host);
      el('i', { 'aria-hidden': 'true' }, b);
      el('span', null, b, t('bm.' + id)); b.title = t('bm.' + id);
      b.addEventListener('click', () => setBasemap(id));
    });
    if ($('bmName')) $('bmName').textContent = t('bm.' + UI.basemap);
  }
  function setColorBy(mode) {
    UI.colorBy = mode === 'prog' ? 'prog' : 'status'; savePref('cb', UI.colorBy);
    document.querySelectorAll('#cbSeg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.cb === UI.colorBy)));
    renderLegend(); renderList(); refreshMarkers();
    if (SEL && BYH.has(SEL)) renderDetail(BYH.get(SEL));
  }

  /* ---------------- Дэлгэрэнгүй ---------------- */
  function selectHole(id, fly) {
    const h = BYH.get(id); if (!h) return;
    SEL = id; scrollSel = true; writeUrl(id); showNote('');
    if (TAB !== 'holes') setTab('holes');
    renderList(); refreshMarkers(); renderDetail(h);
    if (fly && h.lon != null && MAP.map) {
      const z = Math.max(MAP.map.getZoom(), 15);
      MAP.map.flyTo([h.lat, h.lon], z, { duration: reduceMotion ? 0 : 0.65 });
      if (window.matchMedia && window.matchMedia('(max-width:900px)').matches) setSheet(false);
    }
  }
  function clearSel() {
    SEL = null; writeUrl(null); renderList(); refreshMarkers(); renderDetail(null);
  }
  function writeUrl(hole) {
    let u; try { u = new URL(location.href); } catch (e) { return; }
    if (hole) u.searchParams.set('hole', hole); else u.searchParams.delete('hole');
    const next = u.pathname + u.search + u.hash;
    if (next !== location.pathname + location.search + location.hash) history.replaceState(null, '', next);
  }
  function readHole() {
    let q = null; try { q = new URLSearchParams(location.search).get('hole'); } catch (e) { q = null; }
    if (!q) return null;
    if (window.ETT && ETT.normHoleId) return ETT.normHoleId(q);
    return String(q).trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_');
  }
  function renderDetail(h) {
    const box = $('detail');
    if (!h) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false; box.innerHTML = '';
    const x = el('button', { type: 'button', class: 'x', 'aria-label': '×' }, box, '×');
    x.addEventListener('click', clearSel);
    el('h3', null, box, h.hole);
    const st = el('div', { class: 'st' }, box);
    const dot = el('i', null, st); dot.style.background = ST_COLOR[h.status] || ST_COLOR.other;
    st.appendChild(document.createTextNode(stLbl(h.status) + ' · ' + pgLbl(h.prog) + (h.group ? ' · ' + h.group : '')));
    if (h.lon == null) el('div', { class: 'warn' }, box, t('d.noGeo'));
    const frac = h.planned > 0 && h.drilled != null ? h.drilled / h.planned : 0;
    const bar = el('div', { class: 'bar' }, box); const span = el('span', null, bar);
    span.style.width = Math.min(100, Math.round((frac || 0) * 100)) + '%';
    span.style.background = frac > 1.05 ? '#f47230' : holeColor(h);
    const lab = el('div', { class: 'barlab' }, box);
    el('span', null, lab, h.drilled != null && h.planned ? Math.round(h.drilled / h.planned * 100) + '%' : '–');
    el('span', null, lab, (h.drilled != null ? fmt(h.drilled, 1) : '–') + ' / ' + (h.planned != null ? fmt(h.planned, 0) : '–') + ' ' + t('u.m'));
    const dl = el('dl', null, box);
    const row = (k, v) => { el('dt', null, dl, k); el('dd', null, dl, v); };
    row(t('d.planned'), h.planned != null ? fmt(h.planned, 1) + ' ' + t('u.m') : '–');
    row(t('d.drilled'), h.drilled != null ? fmt(h.drilled, 1) + ' ' + t('u.m') + (h.drilledFrom ? ' · ' + t(h.drilledFrom === 'daily' ? 'd.srcDaily' : 'd.srcLayer') : '') : '–');
    row(t('d.elev'), h.elev != null ? fmt(h.elev, 1) + ' ' + t('u.m') : '–');
    row(t('d.azdip'), (h.az != null ? fmt(h.az, 1) + '°' : '–') + ' / ' + (h.dip != null ? fmt(h.dip, 1) + '°' : '–'));
    row(t('d.coord'), h.lon != null ? h.lat.toFixed(5) + ', ' + h.lon.toFixed(5) : '–');
    if (h.lastRep) {
      row(t('d.last'), fmtDate(h.lastRep.date));
      let day = fmt(h.lastRep.metres, 1) + ' ' + t('u.m');
      if (h.lastRep.day || h.lastRep.night) day += ' · ' + t('d.dayNight', fmt(h.lastRep.day, 1), fmt(h.lastRep.night, 1));
      row(t('d.dayM'), day);
      if (h.lastRep.note) row(t('d.note'), h.lastRep.note);
      row(t('d.sum'), fmt(h.metresSum, 1) + ' ' + t('u.m'));
      row(t('d.days'), fmtI(h.dayN));
    } else el('p', { class: 'note' }, box, t('d.noRep'));
    const slot = el('div', null, box);
    if (window.ETT && ETT.holeLinks) ETT.holeLinks(slot, h.hole, 'drilling-map');
  }

  /* ---------------- Экспорт ---------------- */
  function columns() {
    return [
      { h: 'col.hole', v: (h) => h.hole },
      { h: 'col.prog', v: (h) => pgLbl(h.prog) },
      { h: 'col.group', v: (h) => h.group || '' },
      { h: 'col.status', v: (h) => stLbl(h.status) },
      { h: 'col.planned', d: 1, v: (h) => h.planned },
      { h: 'col.drilled', d: 1, v: (h) => h.drilled },
      { h: 'col.pct', d: 1, v: (h) => (h.planned > 0 && h.drilled != null ? Math.round(h.drilled / h.planned * 1000) / 10 : null) },
      { h: 'col.elev', d: 1, v: (h) => h.elev },
      { h: 'col.az', d: 1, v: (h) => h.az },
      { h: 'col.dip', d: 1, v: (h) => h.dip },
      { h: 'col.lat', d: 5, v: (h) => h.lat },
      { h: 'col.lon', d: 5, v: (h) => h.lon },
      { h: 'col.geo', v: (h) => h.lon == null ? t('no') : t('yes') },
      { h: 'col.last', v: (h) => h.last || '' },
      { h: 'col.dayM', d: 1, v: (h) => h.lastRep ? h.lastRep.metres : null },
      { h: 'col.note', v: (h) => h.lastRep ? h.lastRep.note : '' },
      { h: 'col.sumM', d: 1, v: (h) => h.metresSum || null },
      { h: 'col.days', d: 0, v: (h) => h.dayN || null }
    ];
  }
  function saveBlob(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  const fileStub = () => 'drilling-map_' + TODAY();
  function expStatus(msg, err) { const n = $('expStat'); n.textContent = msg || ''; n.classList.toggle('err', !!err); }
  function csvCell(v) {
    if (v == null || v === '') return '';
    const s = typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v);
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCsv() {
    if (!FH.length) { expStatus(t('exp.empty'), true); return; }
    const cols = columns();
    const lines = [cols.map((c) => csvCell(t(c.h))).join(',')].concat(FH.map((h) => cols.map((c) => csvCell(c.v(h))).join(',')));
    saveBlob(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), fileStub() + '.csv');
    expStatus(t('exp.done'));
  }
  // ArcGIS AMD (`define`) байгаа үед UMD сан (jsPDF, ExcelJS) window дээр гарахгүй.
  function loadScript(src) {
    return new Promise((res, rej) => {
      const prev = window.define;
      let hidden = false;
      try { if (prev && prev.amd) { window.define = undefined; hidden = true; } } catch (e) { /* */ }
      const s = document.createElement('script');
      s.src = src;
      const finish = (err) => { if (hidden) window.define = prev; err ? rej(err) : res(); };
      s.onload = () => finish();
      s.onerror = () => finish(new Error(src));
      document.head.appendChild(s);
    });
  }
  async function exportXlsx() {
    if (!FH.length) { expStatus(t('exp.empty'), true); return; }
    expStatus(t('exp.working'));
    if (!window.ExcelJS) await loadScript('../shared/lib/exceljs.min.js');
    const cols = columns();
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const ws = wb.addWorksheet(t('title').slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.columns = cols.map((c) => ({ header: t(c.h), width: Math.min(36, Math.max(12, t(c.h).length + 2)) }));
    ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0C2839' } }; });
    FH.forEach((h) => {
      const row = ws.addRow(cols.map((c) => { const v = c.v(h); return v == null || v === '' ? null : v; }));
      cols.forEach((c, i) => { if (c.d != null && typeof c.v(h) === 'number') row.getCell(i + 1).numFmt = c.d === 0 ? '#,##0' : '0.' + '0'.repeat(c.d); });
    });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
    const buf = await wb.xlsx.writeBuffer();
    saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileStub() + '.xlsx');
    expStatus(t('exp.done'));
  }
  function tileUrl(ly, z, x, y) {
    const n = 2 ** z;
    const xx = ((x % n) + n) % n;
    let u = ly.url.replace('{z}', z).replace('{x}', xx).replace('{y}', y);
    if (u.indexOf('{s}') >= 0) u = u.replace('{s}', (ly.sub || 'a').charAt(Math.abs(x + y) % (ly.sub || 'a').length));
    return u;
  }
  async function paintTiles(ctx, frame, ly, spec) {
    const zView = frame.zoom;
    const z = Math.min(zView, spec.maxNative || zView);
    const scale = Math.pow(2, zView - z);
    const n = 2 ** z;
    const ox = frame.ox / scale, oy = frame.oy / scale;
    const minX = Math.floor(ox / 256), maxX = Math.floor((ox + frame.width / scale) / 256);
    const minY = Math.floor(oy / 256), maxY = Math.floor((oy + frame.height / scale) / 256);
    const jobs = [];
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        if (y < 0 || y >= n) continue;
        jobs.push({ url: tileUrl(ly, z, x, y), dx: x * 256 * scale - frame.ox, dy: y * 256 * scale - frame.oy, s: 256 * scale });
      }
    }
    const imgs = new Array(jobs.length); let cursor = 0;
    async function worker() { while (cursor < jobs.length) { const k = cursor++; imgs[k] = await loadImg(jobs[k].url); } }
    await Promise.all(Array.from({ length: Math.min(8, Math.max(1, jobs.length)) }, worker));
    imgs.forEach((img, i) => { if (img) ctx.drawImage(img, jobs[i].dx, jobs[i].dy, jobs[i].s, jobs[i].s); });
  }
  function loadImg(url) {
    return new Promise((res) => { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => res(img); img.onerror = () => res(null); img.src = url; });
  }
  function currentFrame() {
    const map = MAP.map; map.invalidateSize();
    const pb = map.getPixelBounds(), z = map.getZoom();
    return { zoom: z, ox: pb.min.x, oy: pb.min.y, width: Math.max(1, pb.max.x - pb.min.x), height: Math.max(1, pb.max.y - pb.min.y) };
  }
  function frameFor(bounds, maxW, maxH) {
    const map = MAP.map;
    let zoom = 16, nw, bw = 0, bh = 0;
    for (; zoom >= 3; zoom--) {
      nw = map.project(bounds.getNorthWest(), zoom);
      const se = map.project(bounds.getSouthEast(), zoom);
      bw = se.x - nw.x; bh = se.y - nw.y;
      if (bw <= maxW * 0.86 && bh <= maxH * 0.86) break;
    }
    const width = Math.round(maxW), height = Math.round(maxH);
    return { zoom: zoom, ox: nw.x - (width - bw) / 2, oy: nw.y - (height - bh) / 2, width: width, height: height };
  }
  async function drawMap(frame, holes) {
    const map = MAP.map, sc = 1;
    const cv = document.createElement('canvas');
    cv.width = Math.round(frame.width * sc); cv.height = Math.round(frame.height * sc);
    const ctx = cv.getContext('2d'); ctx.scale(sc, sc);
    const spec = basemapSpec();
    ctx.fillStyle = spec.bg;
    ctx.fillRect(0, 0, frame.width, frame.height);
    for (let li = 0; li < spec.layers.length; li++) await paintTiles(ctx, frame, spec.layers[li], spec);
    const z = frame.zoom;
    const toPx = (lat, lon) => { const p = map.project([lat, lon], z); return { x: p.x - frame.ox, y: p.y - frame.oy }; };
    CONFIG.overlays.forEach((o) => {
      if (!UI.layers[o.id] || !MAP.gj[o.id]) return;
      const sp = ovSpec(o), col = 'rgb(' + sp.color.join(',') + ')';
      (MAP.gj[o.id] || []).forEach((ft) => {
        const g = ft.geometry; if (!g) return;
        const drawRing = (ring, close) => {
          if (!ring || ring.length < 2) return;
          ctx.beginPath();
          ring.forEach((c, i) => { const p = toPx(c[1], c[0]); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
          if (close) ctx.closePath();
          if (sp.fill && (close || !sp.fillClosed || ringClosed(ring))) { ctx.globalAlpha = sp.fill; ctx.fillStyle = col; ctx.fill(); }
          ctx.globalAlpha = sp.opacity || 0.95; ctx.strokeStyle = col; ctx.lineWidth = sp.width;
          ctx.setLineDash(o.style === 'solid' ? [] : (o.style === 'dash' ? [8, 6] : [4, 4]));
          ctx.stroke(); ctx.setLineDash([]);
          if (o.label) {
            const lab = featureLabel(ft.properties || {});
            if (lab && ring.length) {
              let x = 0, y = 0; ring.forEach((c) => { const p = toPx(c[1], c[0]); x += p.x; y += p.y; });
              x /= ring.length; y /= ring.length;
              ctx.font = '700 12px Inter, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(lab, x, y); ctx.fillStyle = '#0c2839'; ctx.fillText(lab, x, y);
            }
          }
        };
        const drawPoint = (c) => {
          const p = toPx(c[1], c[0]);
          ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = col; ctx.globalAlpha = 0.95; ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
        };
        if (g.type === 'Point') drawPoint(g.coordinates);
        else if (g.type === 'MultiPoint') g.coordinates.forEach(drawPoint);
        else if (g.type === 'Polygon') g.coordinates.forEach((ring) => drawRing(ring, true));
        else if (g.type === 'MultiPolygon') g.coordinates.forEach((poly) => poly.forEach((ring) => drawRing(ring, true)));
        else if (g.type === 'LineString') drawRing(g.coordinates, false);
        else if (g.type === 'MultiLineString') g.coordinates.forEach((ring) => drawRing(ring, false));
      });
      ctx.globalAlpha = 1;
    });
    const showLab = UI.labels && holes.length <= 80;
    holes.slice().sort((a, b) => (isFilled(a) - isFilled(b))).forEach((h) => {
      const p = toPx(h.lat, h.lon); if (p.x < -20 || p.y < -20 || p.x > frame.width + 20 || p.y > frame.height + 20) return;
      const filled = isFilled(h), c = holeColor(h), r = h.hole === SEL ? 8 : 5.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.lineWidth = filled ? 1.5 : 2.2; ctx.strokeStyle = h.hole === SEL ? '#ffeb3b' : (filled ? '#fff' : c);
      if (filled) { ctx.fillStyle = c; ctx.fill(); }
      ctx.stroke();
      if (showLab || h.hole === SEL) {
        ctx.font = '700 12px Inter, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,28,41,.8)'; ctx.fillStyle = '#fff';
        ctx.strokeText(h.hole, p.x + 8, p.y - 8); ctx.fillText(h.hole, p.x + 8, p.y - 8);
      }
    });
    drawNorth(ctx, frame.width - 36, 40);
    drawScale(ctx, frame, 16, frame.height - 28);
    return cv;
  }
  function drawNorth(ctx, x, y) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0c2839'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(6, 8); ctx.lineTo(0, 3); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(6, 8); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
    ctx.font = '700 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#0c2839';
    ctx.strokeText('N', 0, -22); ctx.fillText('N', 0, -22);
    ctx.restore();
  }
  function metersPerPx(lat, zoom) { return 156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, zoom); }
  function drawScale(ctx, frame, x, y) {
    let lat = 45;
    try { lat = MAP.map.unproject([frame.ox + frame.width / 2, frame.oy + frame.height / 2], frame.zoom).lat; } catch (e) { /* */ }
    const mpp = metersPerPx(lat, frame.zoom);
    const raw = mpp * Math.min(frame.width * 0.28, 220);
    const p10 = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
    const frac = raw / p10;
    const nice = (frac >= 5 ? 5 : frac >= 2 ? 2 : 1) * p10;
    const w = nice / mpp;
    const label = nice >= 1000 ? (nice / 1000) + ' km' : Math.round(nice) + ' m';
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(x - 6, y - 16, w + 12, 24);
    ctx.strokeStyle = '#0c2839'; ctx.lineWidth = 2; ctx.strokeRect(x, y - 6, w, 8);
    ctx.fillStyle = '#0c2839'; ctx.fillRect(x, y - 6, w / 2, 8);
    ctx.font = '600 11px Inter, sans-serif'; ctx.fillStyle = '#0c2839'; ctx.textAlign = 'left';
    ctx.fillText(label, x + w + 6, y + 1);
    ctx.restore();
  }
  async function exportPng() {
    if (!MAP.map) { expStatus(t('err.map'), true); return; }
    expStatus(t('exp.working'));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const cv = await drawMap(currentFrame(), FH.filter((h) => h.lon != null));
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    saveBlob(blob, fileStub() + '.png');
    expStatus(t('exp.done'));
  }
  function toB64(buf) {
    const u = new Uint8Array(buf); let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }
  let FONTS = null;
  async function pdfFonts(doc) {
    if (!FONTS) {
      FONTS = Promise.all(['../dailyreport/lib/Inter-Regular.ttf', '../dailyreport/lib/Inter-SemiBold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(toB64)));
      FONTS.catch(() => { FONTS = null; });
    }
    const pair = await FONTS;
    doc.addFileToVFS('Inter-Regular.ttf', pair[0]); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    doc.addFileToVFS('Inter-SemiBold.ttf', pair[1]); doc.addFont('Inter-SemiBold.ttf', 'Inter', 'bold');
    doc.setFont('Inter', 'normal');
  }
  async function exportPdf() {
    expStatus(t('exp.working'));
    if (!window.jspdf) await loadScript('../shared/lib/jspdf.umd.min.js');
    let auto = true;
    try { if (!(window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable)) await loadScript('../dailyreport/lib/jspdf.plugin.autotable.min.js'); }
    catch (e) { auto = false; }
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: true });
    await pdfFonts(doc);
    doc.setProperties({ title: t('pdf.title'), creator: 'RegaPro' });
    const PW = 420, PH = 297, NAVY = [12, 40, 57], GRAY = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
    const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor(c[0], c[1], c[2]); };
    const pts = FH.filter((h) => h.lon != null);
    const Mw = 292, Mh = 273;
    let cv;
    if (pts.length && MAP.map) {
      const b = boundsOf(pts);
      cv = await drawMap(frameFor(b, 2000, Math.round(2000 * Mh / Mw)), pts);
    } else {
      cv = document.createElement('canvas'); cv.width = 1200; cv.height = Math.round(1200 * Mh / Mw);
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#eef2f4'; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#5b6670'; ctx.font = '600 28px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(t('pdf.nogeo'), cv.width / 2, cv.height / 2);
    }
    doc.addImage(cv.toDataURL('image/jpeg', 0.85), 'JPEG', 8, 12, Mw, Mh, undefined, 'FAST');
    let x = 306, y = 16;
    font('bold', 16, NAVY); doc.text(t('pdf.title'), x, y); y += 6;
    font('normal', 9, GRAY); doc.text('RegaPro · ' + t('crumb'), x, y); y += 8;
    const k = kpiPack();
    const stamp = [
      [t('pdf.date'), fmtDate(TODAY()) + ' ' + ubNow() + ' (UTC+8)'],
      [t('pdf.holes'), fmtI(k.n) + (pts.length !== k.n ? ' · ' + t('s.nogeo') + ' ' + fmtI(k.n - pts.length) : '')],
      [t('pdf.metres'), fmt(k.metres, 0) + ' ' + t('u.m')],
      [t('k.active'), (LAST_DATE ? fmtI(k.active) + ' · ' + fmtDate(LAST_DATE) : '–')],
      [t('pdf.by'), USER || '–'],
      [t('pdf.filters'), filterSummary()],
      [t('s.bm'), t('bm.' + (BASEMAPS[UI.basemap] ? UI.basemap : 'otm'))],
      [t('s.legend'), t(UI.colorBy === 'prog' ? 'cb.prog' : 'cb.status')]
    ];
    stamp.forEach((row) => {
      font('bold', 8, GRAY); doc.text(row[0], x, y);
      font('normal', 9, INK);
      const lines = doc.splitTextToSize(String(row[1]), 100);
      doc.text(lines, x, y + 4);
      y += 6 + lines.length * 4;
    });
    y += 2; font('bold', 9, NAVY); doc.text(t('pdf.legend'), x, y); y += 5;
    const chip = (color, label, hollow) => {
      if (hollow) { doc.setDrawColor(color[0], color[1], color[2]); doc.setLineWidth(0.6); doc.circle(x + 2, y - 1, 1.6); }
      else { doc.setFillColor(color[0], color[1], color[2]); doc.circle(x + 2, y - 1, 1.6, 'F'); }
      font('normal', 8, INK); doc.text(label, x + 6, y); y += 5;
    };
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    chip([91, 102, 112], t('lg.hollow'), true);
    chip([91, 102, 112], t('lg.filled'), false);
    const keys = UI.colorBy === 'prog' ? PG_ORDER.filter((kk) => FH.some((h) => h.prog === kk)) : ST_ORDER.filter((kk) => FH.some((h) => h.status === kk));
    keys.forEach((kk) => chip(hex(UI.colorBy === 'prog' ? PG_COLOR[kk] : ST_COLOR[kk]), UI.colorBy === 'prog' ? pgLbl(kk) : stLbl(kk), false));
    CONFIG.overlays.forEach((o) => {
      if (!UI.layers[o.id] || !MAP.gj[o.id]) return;
      const c = o.color;
      if (o.icon === 'band') {
        // Гарш: нумарсан зурвас (дэлгэц дээрх тэмдэгтэй ижил)
        doc.setLineCap('round');
        [[[64, 62, 62], 2.4], [[255, 255, 255], 1.6]].forEach(([cc, w]) => { doc.setDrawColor(cc[0], cc[1], cc[2]); doc.setLineWidth(w); doc.lines([[1.5, -0.4, 3.5, 0.2, 4.5, -1.4], [0.8, -1.2, 1.7, -1.4, 2.6, -1.6]], x + 0.6, y + 0.6, [1, 1], 'S'); });
        doc.setLineCap('butt');
        font('normal', 8, INK); doc.text(t('s.' + o.id), x + 10, y); y += 5;
        return;
      }
      doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(0.5);
      if (o.style !== 'solid') doc.setLineDashPattern([1.2, 0.8], 0);
      doc.line(x, y - 1, x + 8, y - 1); doc.setLineDashPattern([], 0);
      font('normal', 8, INK); doc.text(t('s.' + o.id), x + 10, y); y += 5;
    });
    font('normal', 7.5, GRAY);
    doc.text(t('pdf.sub') + ' · ' + fmtDate(TODAY()), 8, PH - 5);
    if (auto && FH.length && doc.autoTable) {
      doc.addPage();
      font('bold', 13, NAVY); doc.text(t('pdf.page'), 12, 16);
      font('normal', 9, GRAY); doc.text(filterSummary(), 12, 22);
      const cols = columns();
      doc.autoTable({
        startY: 26,
        head: [cols.map((c) => t(c.h))],
        body: FH.map((h) => cols.map((c) => { const v = c.v(h); if (v == null || v === '') return '–'; return typeof v === 'number' ? fmt(v, c.d == null ? 1 : c.d) : String(v); })),
        margin: { left: 12, right: 12, top: 14, bottom: 12 },
        theme: 'grid',
        styles: { font: 'Inter', fontSize: 7.5, cellPadding: 1.2, textColor: INK, lineColor: LINE, lineWidth: 0.1, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255, fontSize: 7 },
        alternateRowStyles: { fillColor: [248, 250, 251] }
      });
      const pages = doc.getNumberOfPages();
      for (let i = 1; i <= pages; i++) { doc.setPage(i); font('normal', 8, GRAY); doc.text(i + ' / ' + pages, PW - 12, PH - 5, { align: 'right' }); }
    }
    saveBlob(doc.output('blob'), fileStub() + '.pdf');
    expStatus(t('exp.done'));
  }
  async function runExp(fn) {
    ['exCsv', 'exXlsx', 'exPng', 'exPdf'].forEach((id) => { $(id).disabled = true; });
    try { await fn(); } catch (e) { expStatus(t('exp.err', (e && e.message) || e), true); }
    finally { setExp(!!HOLES.length); }
  }

  /* ---------------- Удирдлага ---------------- */
  // Зүүн самбарын табууд: Тойм / Шүүлтүүр / Цооног / Газар (сүүлд нээснийг санана)
  const TABS = ['sum', 'flt', 'holes', 'map'];
  let TAB = TABS.indexOf(pref('tab', 'sum')) >= 0 ? pref('tab', 'sum') : 'sum';
  let SIDE_MIN = pref('sideMin', false) === true;
  function setTab(k, focus) {
    if (TABS.indexOf(k) < 0) return;
    TAB = k; savePref('tab', k);
    document.querySelectorAll('.stabs [role=tab]').forEach((b) => { const on = b.dataset.tab === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    document.querySelectorAll('.tpane').forEach((p) => { p.hidden = p.dataset.pane !== k; });
  }
  function setSideMin(on) {
    SIDE_MIN = !!on; savePref('sideMin', SIDE_MIN);
    $('dm').classList.toggle('side-min', SIDE_MIN);
    const b = $('sideTog'); if (b) { const s = t(SIDE_MIN ? 'side.open' : 'side.close'); b.setAttribute('aria-expanded', String(!SIDE_MIN)); b.title = s; b.setAttribute('aria-label', s); }
    setTimeout(() => { if (MAP.map) MAP.map.invalidateSize(); }, 60);
  }
  function renderTabBadges() {
    document.querySelectorAll('.stabs [role=tab]').forEach((b) => { const s = b.querySelector('span'); if (s) b.title = s.textContent; });
    const a1 = $('tbFlt'), a2 = $('tbHoles');
    if (a1) { const n = (F.exProg.size ? 1 : 0) + (F.exSt.size ? 1 : 0) + (F.exGroup.size ? 1 : 0) + (F.date ? 1 : 0); a1.textContent = n ? String(n) : ''; a1.hidden = !n; }
    if (a2) { a2.textContent = HOLES.length ? fmtI(FH.length) : ''; a2.hidden = !HOLES.length; }
  }
  function wireTabs() {
    const bs = Array.from(document.querySelectorAll('.stabs [role=tab]'));
    bs.forEach((b, i) => {
      b.addEventListener('click', () => { if (SIDE_MIN) setSideMin(false); setTab(b.dataset.tab); });
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        e.preventDefault(); setTab(bs[(i + d + bs.length) % bs.length].dataset.tab, true);
      });
    });
    $('sideTog').addEventListener('click', () => setSideMin(!SIDE_MIN));
    setTab(TAB); setSideMin(SIDE_MIN);
  }
  function setSheet(open) {
    $('side').classList.toggle('open', open);
    $('peek').setAttribute('aria-expanded', String(open));
    setTimeout(() => { if (MAP.map) MAP.map.invalidateSize(); }, 60);
  }
  function seg(host, items, current, attr, onPick) {
    host.innerHTML = '';
    items.forEach((it) => {
      const b = el('button', { type: 'button', role: 'radio', [attr]: it.id, 'aria-checked': String(it.id === current) }, host, t(it.label));
      b.addEventListener('click', () => onPick(it.id));
    });
  }
  function wire() {
    wireTabs();
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => {
      LANG = b.dataset.lang === 'en' ? 'en' : 'mn'; saveLang(LANG);
      if (window.ETT && ETT.setLang) ETT.setLang(LANG);
      applyI18n(); segFill(); renderBasemap(); setSideMin(SIDE_MIN); renderTabBadges();
      if (HOLES.length) { renderFilters(); renderDateHint(); renderKpis(); renderList(); renderLegend(); renderLayerNotes(); if (SEL && BYH.has(SEL)) renderDetail(BYH.get(SEL)); }
    }));
    $('refreshBtn').addEventListener('click', () => { if (API) loadAll(true); });
    $('peek').addEventListener('click', () => setSheet(!$('side').classList.contains('open')));
    $('clearAll').addEventListener('click', () => {
      F.exProg.clear(); F.exSt.clear(); F.exGroup.clear(); F.date = ''; F.q = '';
      $('repDate').value = ''; $('q').value = '';
      renderFilters(); update();
    });
    $('repDate').addEventListener('change', () => { F.date = $('repDate').value || ''; update(); });
    $('repLatest').addEventListener('click', () => { if (!LAST_DATE) return; F.date = LAST_DATE; $('repDate').value = LAST_DATE; update(); });
    let tq = null;
    $('q').addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(() => { F.q = $('q').value.trim().toUpperCase(); update(); }, 80); });
    $('q').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      clearTimeout(tq);
      F.q = $('q').value.trim().toUpperCase();
      update();
      const exact = FH.find((h) => h.hole === F.q) || FH[0];
      if (exact) selectHole(exact.hole, true);
    });
    $('btnFit').addEventListener('click', () => fitVisible(true));
    $('lyLabels').checked = UI.labels;
    $('lyLabels').addEventListener('change', () => { UI.labels = $('lyLabels').checked; savePref('lb', UI.labels); refreshMarkers(); });
    [['lyArea', 'area'], ['lyLic', 'lic'], ['lyFault', 'fault'], ['lyOutcrop', 'outcrop']].forEach((pair) => {
      $(pair[0]).checked = !!UI.layers[pair[1]];
      $(pair[0]).addEventListener('change', () => { UI.layers[pair[1]] = $(pair[0]).checked; savePref('ly', UI.layers); applyLayers(); });
    });
    segFill();
    renderBasemap();
    $('exCsv').addEventListener('click', () => runExp(exportCsv));
    $('exXlsx').addEventListener('click', () => runExp(exportXlsx));
    $('exPng').addEventListener('click', () => runExp(exportPng));
    $('exPdf').addEventListener('click', () => runExp(exportPdf));
    renderLegend();
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && SEL) clearSel(); });
    window.addEventListener('resize', () => { if (MAP.map) MAP.map.invalidateSize(); });
  }
  function segFill() {
    seg($('cbSeg'), [{ id: 'status', label: 'cb.status' }, { id: 'prog', label: 'cb.prog' }], UI.colorBy, 'data-cb', setColorBy);
  }
  function showSignin() {
    hideVeil(); $('signin').style.display = 'flex';
  }
  function boot() {
    applyI18n(); wire(); buildMap(); pendingHole = readHole();
    showVeil(t('checking'));
    if (window.DM_FIXTURE) { startFixture(); return; }
    const cfg = window.ETT && ETT.CFG;
    if (!cfg || !cfg.appId || !cfg.portalUrl || typeof window.require !== 'function') { hideVeil(); showError(t('err.lib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = cfg.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: cfg.appId, portalUrl: cfg.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true;
        $('signin').style.display = 'none';
        new Portal({ url: cfg.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || '';
          const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('signout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
        }).catch(() => {});
        loadAll(false);
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return;
        showSignin();
        $('signinBtn').onclick = () => {
          const p = $('signinErr'); p.hidden = true; p.textContent = '';
          esriId.getCredential(sharing).then(start).catch((e) => {
            const msg = t('err.signin', (e && e.message) || e);
            showError(msg); p.hidden = false; p.textContent = msg;
          });
        };
      });
    }, () => { hideVeil(); showError(t('err.lib')); });
  }
  function startFixture() {
    const fx = window.DM_FIXTURE;
    API = {
      query: (url) => {
        const key = url.indexOf('Aug_2026') >= 0 ? 'aug' : url.indexOf('Phase2') >= 0 ? 'ph2' : url.indexOf('GT_planned') >= 0 ? 'gt' : url.indexOf('survey123') >= 0 ? 'daily' : '';
        return Promise.resolve({ features: fx[key] || [] });
      },
      get: (url) => {
        const key = url.indexOf('Project_area') >= 0 ? 'area' : url.indexOf('License') >= 0 ? 'lic' : url.indexOf('Faults') >= 0 ? 'fault' : url.indexOf('Outcrop') >= 0 ? 'outcrop' : '';
        if (url.indexOf('/query') < 0) return Promise.resolve((fx.meta && fx.meta[key]) || { geometryType: key === 'outcrop' ? 'esriGeometryPoint' : 'esriGeometryPolygon', fields: (fx.fields && fx.fields[key]) || [] });
        return Promise.resolve(fx[key] || { type: 'FeatureCollection', features: [] });
      }
    };
    USER = fx.user || '';
    if (USER) { const ub = $('userBtn'); ub.hidden = false; ub.textContent = USER + ' · ' + t('signout'); ub.onclick = () => location.reload(); }
    $('signin').style.display = 'none';
    loadAll(false);
  }
  return { boot: boot };
})();
