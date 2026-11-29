/* =====================================================================
   RegaPro · ЭТТ Геотех — Цооногийн 3D орчин
   1-р алхам: газрын гадарга, хил, бүх цооногийн аман хэсэг ба гүн (төлвөөр)
   2-р алхам: цооногийг лог өгөгдлөөр өнгөлөх (Литологи · Trigtek · Геотех бүс), тайлбар, шүүлтүүр
   3-р алхам: гадарга — газрын зураг солих, рельеф (сүүдэр, изохипс, босоо өсгөлт), координат, хэмжилт
   4-р алхам: нүүрсний давхаргын загвар (үе давхарга бүрийн тааз/суурийг TIN гадаргуугаар)
   5-р алхам: зүсэлт — шугамын дагуух гадарга, давхарга, цооног, хагарал (PNG/SVG)
   ===================================================================== */
window.V3 = (function () {
  'use strict';
  const SVC = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    programs: [
      { id: 'aug26', url: SVC + 'Aug_2026/FeatureServer/0', fields: 'Label,PLANNED_DE,Final_Dept,GT_status,AZI,DIP' },
      { id: 'ph2', url: SVC + 'july_2026_Phase2/FeatureServer/0', fields: 'Label,Final_Dept,GT_status' },
      { id: 'gt', url: SVC + 'GT_planned/FeatureServer/0', fields: 'Label,Planned_Depth,Completed_Depth,GT_status,Elevation' }
    ],
    overlays: [
      { id: 'area', url: SVC + 'Project_area/FeatureServer/0', color: [242, 209, 107], width: 2.5, chk: 'lyArea' },
      { id: 'lic', url: SVC + 'License/FeatureServer/0', color: [255, 255, 255], width: 1.8, chk: 'lyLic' },
      { id: 'fault', url: SVC + 'Faults/FeatureServer/0', color: [255, 90, 90], width: 2, chk: 'lyFault' }
    ],
    dailyUrl: SVC + 'survey123_de52e203fb8f4910a02c81194d7b2607/FeatureServer/0',
    imagery: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
    ago: 'https://services.arcgisonline.com/ArcGIS/rest/services/',
    elevation: 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer',
    logTitle: 'ETT_log_data',   // лог багануудын өгөгдөл (Excel) — байгууллагын хаалттай файл
    tubeWidth: 9, planWidth: 3, thinWidth: 4, logWidth: 12
  };
  const $ = (id) => document.getElementById(id);
  const store = { get: (k, d) => { try { const v = localStorage.getItem('v3_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('v3_' + k, JSON.stringify(v)); } catch (e) { /* */ } } };

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Цооногийн 3D орчин · RegaPro', crumb: 'ЭТТ Геотех', title: 'Цооногийн 3D орчин',
      asof: '{0} цооног · {1} нь өрөмдөгдсөн · нийт {2} м', signout: 'Гарах', loading: 'Ачаалж байна…', 'scene.loading': '3D орчин бэлдэж байна…',
      's.view': 'Харагдац', 's.ground': 'Газрын гадарга', 's.labels': 'Цооногийн нэр', 's.plan': 'Төлөвлөсөн үлдсэн гүн', 's.area': 'Төслийн талбай', 's.lic': 'Лиценз', 's.fault': 'Хагарал',
      's.status': 'Төлөв', 's.holes': 'Цооног', 's.search': 'Цооног хайх', 's.noloc': 'Байршилгүй: {0}', 's.none': 'Олдсонгүй',
      'b.all': 'Бүх цооног', 'b.top': 'Дээрээс', 'b.side': 'Хажуугаас',
      hint: 'Зүүн товч: зөөх · Баруун товч: эргүүлэх · Дугуй: ойртуулах · Газар доорх цооногийг харахын тулд гадаргыг тунгалаг болгоно',
      'st.plan': 'Төлөвлөсөн', 'st.wo': 'Ажлын захиалга', 'st.drill': 'Өрөмдөж байна', 'st.done': 'Өрөмдлөг дууссан', 'st.lab': 'Лабораторид', 'st.rej': 'Цуцалсан', 'st.other': 'Бусад',
      'pg.aug26': '2026 · 8-р сар', 'pg.ph2': '2026 · 2-р үе', 'pg.gt': 'GT төлөвлөгөө', 'pg.none': 'Хөтөлбөрт ороогүй',
      'c.prog': 'Хөтөлбөр', 'c.planned': 'Төлөвлөсөн гүн', 'c.drilled': 'Өрөмдсөн гүн', 'c.collar': 'Аман хэсгийн өндөр', 'c.bottom': 'Ёроолын өндөр', 'c.dip': 'Налуу · азимут', 'c.coord': 'Байршил', 'c.open': 'Дээжийн бүртгэлд нээх ↗',
      'u.m': 'м', 'u.masl': 'м (д.т.д)', 'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Номын сан ачаалагдсангүй. Хуудсыг дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалагдсангүй: {0}', 'err.scene': '3D орчин нээгдсэнгүй: {0}. Төхөөрөмж эсвэл хөтөч WebGL дэмжихгүй байж магадгүй.',
      's.color': 'Өнгөөр ялгах', 'cb.status': 'Төлөв', 'cb.lith': 'Литологи', 'cb.trig': 'Trigtek лог', 'cb.zone': 'Геотех бүс',
      'cbs.lith': 'төлөвлөгөөт', 'cbs.trig': 'өрөмдлөгийн бодит', 'cbs.zone': 'бүс · давхарга',
      'lg.loading': 'Лог өгөгдөл ачаалж байна…', 'lg.none': 'Лог өгөгдлийн файл олдсонгүй.', 'lg.err': 'Лог өгөгдөл уншигдсангүй: {0}',
      'lg.holes': '{0} цооногт өгөгдөл байна · {1} м', 'lg.fade': 'Цайвар хэсэг — өрөмдөөгүй гүн (төлөвлөгөө)', 'lg.thin': 'Нимгэн шугам — энэ баганын өгөгдөлгүй цооног',
      'lg.allOn': 'Бүгдийг харуулах', 'lg.allOff': 'Бүгдийг нуух', 'lg.other': 'Бусад', 'lg.unk': 'Тодорхойгүй',
      'c.log': '{0} · гүнээр', 'c.noLog': 'Энэ цооногт {0} өгөгдөл алга', 'tip.drill': 'өрөмдсөн', 'tip.plan': 'төлөвлөсөн',
      's.bm': 'Газрын зураг', 'bm.img': 'Сансрын зураг', 'bm.imgl': 'Сансар + нэр', 'bm.topo': 'Топограф', 'bm.otm': 'Изохипстэй топо', 'bm.relief': 'Рельеф', 'bm.dark': 'Бараан',
      's.relief': 'Рельеф', 's.exag': 'Босоо өсгөлт', 's.hs': 'Рельефийн сүүдэр', 's.ct': 'Изохипс', 's.layers': 'Давхарга',
      'ct.busy': 'тооцоолж байна…', 'ct.done': '{0}–{1} м', 'ct.err': 'тооцоолж чадсангүй', 'exag.note': 'Өндрийг ×{0} өсгөсөн (цооногийн гүн ч мөн адил)',
      'b.meas': 'Хэмжих', 'm.title': 'Хэмжилт', 'm.hint': 'Газар дээр дарж цэг нэмнэ. 2 цэгээр зай, 3 ба түүнээс дээш цэгээр талбай гарна. Esc — дуусгах.',
      'm.h2': 'Хэвтээ зай', 'm.h3': 'Налуу зай', 'm.dz': 'Өндрийн зөрүү', 'm.slope': 'Дундаж налуу', 'm.az': 'Азимут', 'm.area': 'Талбай', 'm.per': 'Периметр', 'm.n': 'Цэг',
      'm.undo': 'Буцаах', 'm.clear': 'Арилгах', 'm.done': 'Дуусгах', 'm.close': 'Хаах', 'u.km': 'км', 'u.ha': 'га', 'u.m2': 'м²',
      's.seam': 'Нүүрсний давхарга', 'sm.show': 'Давхаргын загвар харуулах', 'sm.op': 'Тод байдал', 'sm.holes': '{0} цооног', 'sm.thk': '~{0} м',
      'sm.wait': 'Лог өгөгдөл ачаалсны дараа загвар үүснэ…', 'sm.err': 'Загвар үүсгэж чадсангүй', 'sm.tipH': '{0} давхарга', 'sm.tip': '{0} цооногоор', 'sm.elev': 'Энэ цэгийн өндөр ≈ {0} м (д.т.д)',
      'sm.note': 'Литологийн (төлөвлөгөөт) баганын давхаргын нэрээр цооног бүрийн нүүрсний тааз, суурийг авч, цооногуудын хооронд гурвалжин торон (TIN) гадаргуугаар холбосон ойролцоо загвар. Хагарлын шилжилтийг тооцоогүй, цооноггүй хэсэгт загвар байхгүй.',
      'sm.skip': '3-аас цөөн цооногт таарсан тул загварт ороогүй: {0}.', 'sm.unk': 'Үе нь (A, B, C…) тодорхойгүй тул орхисон цооногууд: {0}.',
      'sm.rules': 'Давхаргын нэрийг хэрхэн нэгтгэсэн бэ',
      'sm.rulesTx': 'Дарааллыг гүнээр нь тогтоосон: дээрээс доош S13 → S12 → S11 → S10 → S9 → S8 → S7 → S4 → S3 → S0.|Тоон үеийг үсэгтэй дүйцүүлсэн: S91–S94 = S9A–S9D, S81–S83 = S8A–S8C, S41–S43 = S4A–S4C (1→A, 2→B, 3→C, 4→D).|Дэд үеийг үндсэн үед нь нийлүүлсэн: S8A1, S8A2 → S8A; S941, S942 → S9D; S4B1–S4B3 → S4B.|S0 ба S3-ын бүх үеийг нэг давхарга болгосон (нягт, нимгэн завсартай).|S101/S102 → S10, S111/S112 → S11.|Нэг цооногт нэг үе олон интервалтай бол 10 м-ээс бага завсартайг нийлүүлж, хамгийн их нүүрстэй хэсгийг авсан.',
      'c.seams': 'Нүүрсний давхарга · гүн (м)',
      'b.sec': 'Зүсэлт', 'sec.title': 'Зүсэлт {0}', 'sec.draw': 'Зүсэлтийн шугам',
      'sec.hint': 'Газар эсвэл цооног дээр дарж шугамын цэгүүдийг нэмнэ (цооног дээр дарвал яг тэр цооногоор дайруулна). 2 ба түүнээс дээш цэг нэмээд «Зүсэлт гаргах» дарна (эсвэл Enter, давхар товшилт). Esc — болих.',
      'sec.make': 'Зүсэлт гаргах', 'sec.cancel': 'Болих', 'sec.meta': '{0} · {1} цооног · зурвас ±{2} м', 'sec.buf': 'Зурвас', 'sec.ve': 'Босоо өсгөлт', 'sec.auto': 'Авто',
      'sec.col': 'Багана: {0}', 'sec.busy': 'Зүсэлт тооцоолж байна…', 'sec.err': 'Зүсэлт гаргаж чадсангүй: {0}', 'sec.dist': 'Зай', 'sec.elev': 'Өндөр', 'sec.fault': 'Хагарал',
      'sec.terrain': 'Газрын гадарга', 'sec.off': 'шугамаас {0} м', 'sec.noHoles': 'Зурваст цооног алга — зурвасыг өргөсгөнө үү', 'sec.date': 'Огноо', 'sec.scale': 'Босоо өсгөлт ×{0}',
      'sec.axisX': 'Зай (м)', 'sec.axisZ': 'Өндөр (м, д.т.д)', 'sec.note': 'Нүүрсний давхаргын загвар ойролцоо (цооногуудын хооронд TIN); хагарлын шилжилтийг тооцоогүй. Цайвар хэсэг — өрөмдөөгүй гүн.',
      'z.OV': 'Хучаас', 'z.MR': 'Үндсэн тааз', 'z.IR': 'Гол тааз', 'z.CO': 'Нүүрсний давхарга', 'z.IF': 'Гол суурь', 'z.MF': 'Үндсэн суурь', 'z.IB': 'Хоорондын чулуулаг'
    },
    en: {
      docTitle: 'Drillhole 3D · RegaPro', crumb: 'ETT Geotech', title: 'Drillhole 3D',
      asof: '{0} holes · {1} drilled · {2} m in total', signout: 'Sign out', loading: 'Loading…', 'scene.loading': 'Preparing the 3D scene…',
      's.view': 'View', 's.ground': 'Ground surface', 's.labels': 'Hole names', 's.plan': 'Remaining planned depth', 's.area': 'Project area', 's.lic': 'Licence', 's.fault': 'Faults',
      's.status': 'Status', 's.holes': 'Holes', 's.search': 'Search holes', 's.noloc': 'No location: {0}', 's.none': 'Nothing found',
      'b.all': 'All holes', 'b.top': 'From above', 'b.side': 'From the side',
      hint: 'Left button: pan · Right button: rotate · Wheel: zoom · Make the ground see-through to view holes underground',
      'st.plan': 'Planned', 'st.wo': 'Work order', 'st.drill': 'Drilling', 'st.done': 'Drilling finished', 'st.lab': 'Lab testing', 'st.rej': 'Rejected', 'st.other': 'Other',
      'pg.aug26': '2026 · August', 'pg.ph2': '2026 · Phase 2', 'pg.gt': 'GT plan', 'pg.none': 'Not in a programme',
      'c.prog': 'Programme', 'c.planned': 'Planned depth', 'c.drilled': 'Drilled depth', 'c.collar': 'Collar elevation', 'c.bottom': 'Bottom elevation', 'c.dip': 'Dip · azimuth', 'c.coord': 'Location', 'c.open': 'Open in Sample log ↗',
      'u.m': 'm', 'u.masl': 'm a.s.l.', 'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'Library failed to load. Please reload the page.', 'err.load': 'Data failed to load: {0}', 'err.scene': 'The 3D scene could not open: {0}. The device or browser may not support WebGL.',
      's.color': 'Colour by', 'cb.status': 'Status', 'cb.lith': 'Lithology', 'cb.trig': 'Trigtek log', 'cb.zone': 'Geotech zone',
      'cbs.lith': 'planned', 'cbs.trig': 'as drilled', 'cbs.zone': 'zone · seam',
      'lg.loading': 'Loading log data…', 'lg.none': 'The log data file was not found.', 'lg.err': 'Log data could not be read: {0}',
      'lg.holes': 'Data for {0} holes · {1} m', 'lg.fade': 'Pale part — not yet drilled (plan)', 'lg.thin': 'Thin line — hole without data for this column',
      'lg.allOn': 'Show all', 'lg.allOff': 'Hide all', 'lg.other': 'Other', 'lg.unk': 'Unknown',
      'c.log': '{0} · by depth', 'c.noLog': 'No {0} data for this hole', 'tip.drill': 'drilled', 'tip.plan': 'planned',
      's.bm': 'Basemap', 'bm.img': 'Imagery', 'bm.imgl': 'Imagery + labels', 'bm.topo': 'Topographic', 'bm.otm': 'Topo with contours', 'bm.relief': 'Relief', 'bm.dark': 'Dark',
      's.relief': 'Relief', 's.exag': 'Vertical exaggeration', 's.hs': 'Hillshade', 's.ct': 'Contours', 's.layers': 'Layers',
      'ct.busy': 'calculating…', 'ct.done': '{0}–{1} m', 'ct.err': 'could not be calculated', 'exag.note': 'Heights exaggerated ×{0} (hole depths too)',
      'b.meas': 'Measure', 'm.title': 'Measurement', 'm.hint': 'Click the ground to add points. 2 points give a distance, 3 or more give an area. Esc — finish.',
      'm.h2': 'Horizontal distance', 'm.h3': 'Slope distance', 'm.dz': 'Height difference', 'm.slope': 'Average slope', 'm.az': 'Azimuth', 'm.area': 'Area', 'm.per': 'Perimeter', 'm.n': 'Points',
      'm.undo': 'Undo', 'm.clear': 'Clear', 'm.done': 'Finish', 'm.close': 'Close', 'u.km': 'km', 'u.ha': 'ha', 'u.m2': 'm²',
      's.seam': 'Coal seams', 'sm.show': 'Show seam model', 'sm.op': 'Opacity', 'sm.holes': '{0} holes', 'sm.thk': '~{0} m',
      'sm.wait': 'The model is built once log data has loaded…', 'sm.err': 'The model could not be built', 'sm.tipH': 'Seam {0}', 'sm.tip': 'from {0} holes', 'sm.elev': 'Elevation here ≈ {0} m a.s.l.',
      'sm.note': 'An approximate model: coal roof and floor per hole taken by seam name from the (planned) lithology column, joined between holes with a triangulated (TIN) surface. Fault offsets are not modelled and there is no model away from holes.',
      'sm.skip': 'Not modelled (fewer than 3 holes): {0}.', 'sm.unk': 'Left out because the ply (A, B, C…) is unknown: {0}.',
      'sm.rules': 'How seam names were merged',
      'sm.rulesTx': 'Order set by depth: top to bottom S13 → S12 → S11 → S10 → S9 → S8 → S7 → S4 → S3 → S0.|Numbered plies matched to lettered ones: S91–S94 = S9A–S9D, S81–S83 = S8A–S8C, S41–S43 = S4A–S4C (1→A, 2→B, 3→C, 4→D).|Sub-plies merged into their ply: S8A1, S8A2 → S8A; S941, S942 → S9D; S4B1–S4B3 → S4B.|All plies of S0 and S3 merged into one seam each (compact, thin partings).|S101/S102 → S10, S111/S112 → S11.|Where a ply has several intervals in one hole, intervals less than 10 m apart are joined and the part with the most coal is used.',
      'c.seams': 'Coal seams · depth (m)',
      'b.sec': 'Section', 'sec.title': 'Section {0}', 'sec.draw': 'Section line',
      'sec.hint': 'Click the ground or a hole to add line points (clicking a hole runs the line exactly through it). Add 2 or more points, then press “Make section” (or Enter, or double-click). Esc — cancel.',
      'sec.make': 'Make section', 'sec.cancel': 'Cancel', 'sec.meta': '{0} · {1} holes · corridor ±{2} m', 'sec.buf': 'Corridor', 'sec.ve': 'Vertical exaggeration', 'sec.auto': 'Auto',
      'sec.col': 'Column: {0}', 'sec.busy': 'Calculating the section…', 'sec.err': 'The section could not be made: {0}', 'sec.dist': 'Distance', 'sec.elev': 'Elevation', 'sec.fault': 'Fault',
      'sec.terrain': 'Ground surface', 'sec.off': '{0} m off the line', 'sec.noHoles': 'No holes in the corridor — widen it', 'sec.date': 'Date', 'sec.scale': 'Vertical exaggeration ×{0}',
      'sec.axisX': 'Distance (m)', 'sec.axisZ': 'Elevation (m a.s.l.)', 'sec.note': 'The coal seam model is approximate (TIN between holes); fault offsets are not modelled. Pale part — not yet drilled.',
      'z.OV': 'Overburden', 'z.MR': 'Main roof', 'z.IR': 'Immediate roof', 'z.CO': 'Coal seam', 'z.IF': 'Immediate floor', 'z.MF': 'Main floor', 'z.IB': 'Interburden'
    }
  };
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  const t = (k, ...a) => { let s = (I18N[LANG][k] != null ? I18N[LANG][k] : I18N.mn[k]); if (s == null) return k; a.forEach((v, i) => { s = s.split('{' + i + '}').join(v); }); return s; };
  const nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const fmt = (v, d) => (v == null || !isFinite(v) ? '–' : (d === 0 ? nf0 : nf1).format(v));
  const num = (v) => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
  function el(tag, attrs, parent, text) {
    const n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => { const v = attrs[k]; if (v == null || v === false) return; if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : v); });
    if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n;
  }

  /* ---------------- Цооног ---------------- */
  const HOLE_RE = /^[A-Z]{2,6}_\d{3,6}[A-Z]?$/;
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map((x) => String(x).trim().toUpperCase().replace(/-/g, '_')));
  function normHole(s) { const h = String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_'); return HOLE_RE.test(h) && !LAB_ONLY.has(h) ? h : null; }
  const ST_ORDER = ['drill', 'done', 'lab', 'wo', 'plan', 'rej', 'other'];
  const ST_COLOR = { plan: '#9aa4ad', wo: '#f2a600', drill: '#00b894', done: '#257de0', lab: '#6a4ce2', rej: '#ec4647', other: '#c2c9cf' };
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
  const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  /* ---------------- Лог: өнгө, нэр (Дээжийн бүртгэлийн Strater өнгөтэй ижил) ---------------- */
  const LCOL = {
    SO: '#996633', 'SC-OM': '#996633', LO: '#4b00d2', CL: '#ff2a2a', KL: '#ffccff', SD: '#fff2b3', SA: '#fff2b3', SS: '#ffff99', ST: '#99cccc', MS: '#c8c8c8', MD: '#c8c8c8',
    BMS: '#f2f2f2', CG: '#ff80ff', GV: '#ff9933', CO: '#111111', 'CO-PY': '#3a3a10', WE: '#4d4d4d', ZM: '#ffffff', ZT: '#d6ecec', ZC: '#bdbdbd', XM: '#606060', XT: '#4f7f7f',
    XS: '#a3a35c', TF: '#b8e08a', AND: '#88c830', RH: '#f4a6a6', RHY: '#f4a6a6', EW: '#d9c29a', GAS: '#cfe3f3', GT: '#d8b48c', FT: '#e57373', BR: '#c8a2c8', SI: '#c98a4b', OB: '#bfa58a'
  };
  const LNAME = {
    SO: ['Хөрс', 'Soil'], LO: ['Шавранцар', 'Loam'], CL: ['Шавар', 'Clay'], KL: ['Каолин', 'Kaolin'], SD: ['Элс', 'Sand'], SA: ['Элс', 'Sand'], SS: ['Элсэн чулуу', 'Sandstone'],
    ST: ['Алевролит', 'Siltstone'], MS: ['Аргиллит', 'Mudstone'], MD: ['Аргиллит', 'Mudstone'], BMS: ['Бентонитлог аргиллит', 'Bentonitic mudstone'], CG: ['Конгломерат', 'Conglomerate'],
    GV: ['Хайрга', 'Gravel'], CO: ['Нүүрс', 'Coal'], 'CO-PY': ['Пириттэй нүүрс', 'Coal with pyrite'], WE: ['Өгөршсөн нүүрс', 'Weathered coal'], ZM: ['Нүүрслэг аргиллит', 'Carbonaceous mudstone'],
    XM: ['Нүүрслэг алевролит', 'Carb. siltstone'], XT: ['Нүүрслэг алевролит', 'Carb. siltstone'], TF: ['Туф', 'Tuff'], AND: ['Андезит', 'Andesite'], RH: ['Риолит', 'Rhyolite'], RHY: ['Риолит', 'Rhyolite'],
    BR: ['Брекчи', 'Breccia'], GAS: ['Хий', 'Gas'], FT: ['Хагарлын бүс', 'Fault zone'], SI: ['Силт', 'Silt'], EW: ['Өгөршсөн', 'Weathered']
  };
  const lname = (c) => (c && LNAME[c] ? LNAME[c][LANG === 'en' ? 1 : 0] : '');
  const lcol = (c) => (!c ? '#e3e7eb' : LCOL[c] || LCOL[c.replace(/[^A-Z-]/g, '')] || '#e3e7eb');
  const Z_ORDER = ['OV', 'MR', 'IR', 'CO', 'IF', 'MF', 'IB'];
  const Z_COLOR = { OV: '#257de0', MR: '#f47230', IR: '#00b894', CO: '#f2a600', IF: '#ee7fac', MF: '#008a17', IB: '#6a4ce2', OT: '#9aa4ad' };
  function zoneKey(z) {
    const s = String(z).trim(), u = s.toUpperCase(), first = u.split(/\s+/)[0];
    if (['MR', 'IR', 'IF', 'MF', 'IB'].includes(first)) return first;
    if (/^(OB|OVERBURDEN|COVER)$/.test(first)) return 'OV';
    if (/^(S\d|SEAM)/.test(u)) return 'CO';
    return 'OT';
  }
  const LOG_COLS = ['lith', 'trig', 'zone'];
  const grpColor = (col, g) => (col === 'zone' ? Z_COLOR[g] || Z_COLOR.OT : g === '?' ? '#e3e7eb' : lcol(g));
  const grpName = (col, g) => (col === 'zone' ? (Z_COLOR[g] && g !== 'OT' ? t('z.' + g) : t('lg.other')) : g === '?' ? t('lg.unk') : lname(g));

  let API = null, ESRI = null, HOLES = [], BYH = new Map(), USER = '';
  let VIEW = null, MAP = null, L_COLLAR = null, L_TRACE = null, OVL = {}, LV = {}, HL = [], SEL = null;
  const F = { q: '', exSt: new Set(store.get('exSt', [])), exG: {} };
  LOG_COLS.forEach((c) => { F.exG[c] = new Set(store.get('exG_' + c, [])); });
  let COLOR_BY = store.get('colorBy', 'lith');
  if (COLOR_BY !== 'status' && !LOG_COLS.includes(COLOR_BY)) COLOR_BY = 'lith';
  // Лог өгөгдөл: by — цооног → { lith:[], trig:[], zone:[] }; L_LOG — баганын давхарга (сонгох үед үүсгэнэ)
  const LOG = { state: 'idle', by: new Map(), err: '', stats: {} };
  const L_LOG = {};
  let PLACED = null;

  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let i = 0; i < 40; i++) {
      const d = await API.query(url, Object.assign({ where: '1=1', returnGeometry: false, resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(params && params.returnGeometry ? feats : feats.map((f) => f.attributes));
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  function ingest(sets, daily) {
    BYH = new Map();
    CONFIG.programs.forEach((pg) => {
      (sets[pg.id] || []).forEach((f) => {
        const a = f.attributes || {}, g = f.geometry;
        const hole = normHole(a.Label); if (!hole) return;
        let h = BYH.get(hole);
        const planned = pg.id === 'aug26' ? num(a.Final_Dept) || num(a.PLANNED_DE) : pg.id === 'ph2' ? num(a.Final_Dept) : num(a.Planned_Depth);
        if (!h) {
          h = { hole, prog: pg.id, status: normStatus(a.GT_status), planned, layerDone: null, drilled: null, lon: null, lat: null, z: null, gz: null, dip: num(a.DIP), az: num(a.AZI) };
          BYH.set(hole, h);
        }
        if (h.planned == null && planned != null) h.planned = planned;
        if (pg.id === 'gt' && num(a.Completed_Depth) != null) h.layerDone = num(a.Completed_Depth);
        if (h.lon == null && g && isFinite(g.x) && isFinite(g.y)) { h.lon = g.x; h.lat = g.y; if (g.z != null && g.z > 0) h.z = g.z; }
        if (h.z == null && num(a.Elevation) > 0) h.z = num(a.Elevation);
      });
    });
    // Өдөр тутмын мэдээ: цооног бүрийн хамгийн их нийт гүн
    const dep = new Map(), last = new Map();
    daily.forEach((a) => {
      if (a.is_transport != null && a.is_transport !== '' && !/^(no|false|0|үгүй)$/i.test(String(a.is_transport))) return;
      const raw = String(a.drillholes || '').trim();
      const src = (!raw || raw.toLowerCase() === 'other') ? String(a.drillholes_other || '') : raw;
      const hole = src.split(/[,;/]+/).map(normHole).filter(Boolean)[0]; if (!hole) return;
      const d = num(a.total_depth_m); if (d != null && (!dep.has(hole) || d > dep.get(hole))) dep.set(hole, d);
      const ms = a._date || a.CreationDate; if (ms && (!last.has(hole) || ms > last.get(hole))) last.set(hole, ms);
    });
    dep.forEach((d, hole) => { if (!BYH.has(hole)) BYH.set(hole, { hole, prog: 'none', status: 'other', planned: null, layerDone: null, drilled: null, lon: null, lat: null, z: null, gz: null, dip: null, az: null }); });
    BYH.forEach((h) => {
      h.drilled = dep.has(h.hole) && dep.get(h.hole) > 0 ? dep.get(h.hole) : (h.layerDone > 0 ? h.layerDone : null);
      if (h.status === 'plan' && h.drilled > 0) h.status = 'drill';
      h.last = last.get(h.hole) || null;
    });
    HOLES = [...BYH.values()].sort((a, b) => a.hole.localeCompare(b.hole));
  }

  /* ---------------- Лог өгөгдөл (Excel) ---------------- */
  const LIB_EXCEL = ['../shared/lib/exceljs.min.js', 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'];
  let excelP = null;
  function loadExcel() {
    if (window.ExcelJS) return Promise.resolve();
    if (excelP) return excelP;
    // AMD ачаалагчтай зөрчилдөхгүйн тулд define-г түр нууна
    const tryUrl = (src) => new Promise((res, rej) => {
      const d = window.define; window.define = undefined;
      const sc = document.createElement('script'); sc.src = src; sc.async = true;
      sc.onload = () => { window.define = d; window.ExcelJS ? res() : rej(new Error('exceljs')); };
      sc.onerror = () => { window.define = d; sc.remove(); rej(new Error('exceljs')); };
      document.head.appendChild(sc);
    });
    excelP = LIB_EXCEL.reduce((p, u) => p.catch(() => tryUrl(u)), Promise.reject(new Error('start'))).catch((e) => { excelP = null; throw e; });
    return excelP;
  }
  const xv = (v) => { if (v == null) return null; if (typeof v === 'object' && !(v instanceof Date)) { if (v.result != null) return v.result; if (v.richText) return v.richText.map((r) => r.text).join(''); if (v.text != null) return v.text; return null; } return v; };
  const xs = (v) => { v = xv(v); if (v == null) return null; const s = String(v).trim(); return s || null; };
  const xn = (v) => num(xv(v));
  const xc = (v) => { const s = xs(v); return s ? s.toUpperCase().replace(/\s+/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, '') || null : null; };
  async function parseLog(buf) {
    await loadExcel();
    const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const by = new Map();
    const get = (h) => { let L = by.get(h); if (!L) { L = { lith: [], trig: [], zone: [] }; by.set(h, L); } return L; };
    const each = (name, fn) => { const ws = wb.getWorksheet(name); if (!ws) return; ws.eachRow((r, i) => { if (i > 1) fn(r.values); }); };
    const iv = (r, fn) => { const h = normHole(xs(r[1])), f = xn(r[2]), tt = xn(r[3]); if (!h || f == null || tt == null || !(tt > f)) return; fn(get(h), f, tt); };
    each('LITH', (r) => iv(r, (L, f, tt) => { const c = xc(r[4]); L.lith.push({ f, t: tt, c, g: c ? c.split('/')[0] : '?', s: xs(r[5]) }); }));
    each('TRIG', (r) => iv(r, (L, f, tt) => { const c = xc(r[4]); L.trig.push({ f, t: tt, c, g: c ? c.split('/')[0] : '?' }); }));
    each('ZONE', (r) => iv(r, (L, f, tt) => { const z = xs(r[4]); if (z) L.zone.push({ f, t: tt, c: z, g: zoneKey(z) }); }));
    by.forEach((L) => LOG_COLS.forEach((k) => {
      L[k].sort((a, b) => a.f - b.f || a.t - b.t);
      // Нэг интервал хоёр бүсэд хуваагдсан мөрүүдийг нэгтгэнэ (Strater)
      const out = [];
      L[k].forEach((r) => {
        const last = out[out.length - 1];
        if (last && Math.abs(last.f - r.f) < 1e-6 && Math.abs(last.t - r.t) < 1e-6) { if (r.c && !String(last.c).split(' · ').includes(r.c)) last.c += ' · ' + r.c; return; }
        out.push(Object.assign({}, r));
      });
      L[k] = out;
    }));
    return by;
  }
  async function loadLog() {
    if (!API || !API.findLog) return;
    LOG.state = 'loading'; renderLegend();
    try {
      const item = await API.findLog(CONFIG.logTitle);
      if (!item) { LOG.state = 'none'; }
      else { LOG.by = await parseLog(await API.file(item)); LOG.state = 'ok'; }
    } catch (e) { console.warn('log', e); LOG.state = 'err'; LOG.err = (e && e.message) || String(e); }
    await PLACED;
    if (LOG.state !== 'ok') COLOR_BY = 'status';   // хадгалсан сонголтыг өөрчлөхгүй
    if (LOG.state === 'ok') { computeLogStats(); if (COLOR_BY !== 'status') await setColorBy(COLOR_BY, true); }
    renderLegend(); renderCard();
    initSeams();
  }
  // Өрөмдсөн гүн: өдөр тутмын мэдээ ба Trigtek логийн аль гүн нь
  const reachOf = (h) => { const L = LOG.by.get(h.hole); return Math.max(h.drilled || 0, L && L.trig.length ? L.trig[L.trig.length - 1].t : 0); };
  function computeLogStats() {
    LOG_COLS.forEach((col) => {
      const m = new Map(); let holes = 0, len = 0;
      HOLES.forEach((h) => {
        if (h.lon == null) return; const L = LOG.by.get(h.hole); if (!L || !L[col].length) return;
        holes++;
        L[col].forEach((r) => { const d = r.t - r.f; len += d; m.set(r.g, (m.get(r.g) || 0) + d); });
      });
      LOG.stats[col] = { holes, len, groups: m };
    });
  }
  // Баганын давхарга: интервал бүр нэг хоолой. Өрөмдөөгүй гүнийх (төлөвлөгөө) цайвар.
  function buildLogLayer(col) {
    if (L_LOG[col]) return L_LOG[col];
    const { FeatureLayer, Graphic, Polyline } = ESRI;
    const feats = [], keys = new Map(), soft = col !== 'trig';
    let oid = 1;
    HOLES.forEach((h) => {
      h.seg = h.seg || {}; h.seg[col] = [];
      if (h.lon == null) return; const L = LOG.by.get(h.hole); if (!L || !L[col].length) return;
      const reach = reachOf(h);
      const push = (r, f, tt, below) => {
        if (!(tt - f > 1e-3)) return;
        const k = r.g + (below ? '~' : '');
        keys.set(k, grpColor(col, r.g));
        h.seg[col].push(oid);
        feats.push(new Graphic({
          geometry: new Polyline({ paths: [[endPoint(h, f), endPoint(h, tt)]], spatialReference: { wkid: 4326 }, hasZ: true }),
          attributes: { oid: oid++, hole: h.hole, status: h.status, g: r.g, k, code: r.c || '', f, t: tt, below: below ? 1 : 0 }
        }));
      };
      L[col].forEach((r) => {
        if (!soft || r.t <= reach + 1e-6) push(r, r.f, r.t, false);
        else if (r.f >= reach - 1e-6) push(r, r.f, r.t, true);
        else { push(r, r.f, reach, false); push(r, reach, r.t, true); }
      });
    });
    const sym = (hex, below) => ({ type: 'line-3d', symbolLayers: [{ type: 'path', profile: 'circle', width: CONFIG.logWidth, height: CONFIG.logWidth, cap: 'butt', join: 'miter', material: { color: hexRgb(hex).concat([below ? 0.38 : 1]) } }] });
    const ly = new FeatureLayer({
      source: feats, objectIdField: 'oid', geometryType: 'polyline', hasZ: true, spatialReference: { wkid: 4326 },
      fields: [{ name: 'oid', type: 'oid' }, { name: 'hole', type: 'string' }, { name: 'status', type: 'string' }, { name: 'g', type: 'string' }, { name: 'k', type: 'string' },
        { name: 'code', type: 'string' }, { name: 'f', type: 'double' }, { name: 't', type: 'double' }, { name: 'below', type: 'integer' }],
      elevationInfo: { mode: 'absolute-height' }, popupEnabled: false, outFields: ['*'], visible: false,
      renderer: { type: 'unique-value', field: 'k', defaultSymbol: sym('#e3e7eb'), uniqueValueInfos: [...keys.entries()].map(([k, hex]) => ({ value: k, symbol: sym(hex, k.endsWith('~')) })) }
    });
    L_LOG[col] = ly; MAP.add(ly, MAP.layers.indexOf(L_COLLAR));
    return ly;
  }
  function traceRenderer(thin) {
    const w = thin ? CONFIG.thinWidth : CONFIG.tubeWidth;
    return {
      type: 'unique-value', valueExpression: "IIf($feature.kind == 'plan', 'plan', $feature.status)",
      defaultSymbol: tube(hexRgb(ST_COLOR.other), w),
      uniqueValueInfos: [{ value: 'plan', symbol: tube([200, 208, 214], CONFIG.planWidth, 0.75) }].concat(ST_ORDER.map((k) => ({ value: k, symbol: tube(hexRgb(ST_COLOR[k]), w) })))
    };
  }
  async function setColorBy(mode, force) {
    if (mode !== 'status' && LOG.state !== 'ok') { COLOR_BY = mode; store.set('colorBy', mode); renderLegend(); return; }
    if (mode === COLOR_BY && !force && (mode === 'status' || (L_LOG[mode] && L_LOG[mode].visible))) return;
    COLOR_BY = mode; store.set('colorBy', mode);
    if (L_TRACE) {
      if (mode !== 'status') { const ly = buildLogLayer(mode); if (!LV[mode]) LV[mode] = await VIEW.whenLayerView(ly).catch(() => null); }
      LOG_COLS.forEach((c) => { if (L_LOG[c]) L_LOG[c].visible = c === mode; });
      L_TRACE.renderer = traceRenderer(mode !== 'status');
      applyFilter(); select(SEL, false);
    }
    renderLegend();
    if (SEC.data) renderSection();
  }

  /* ---------------- 3D орчин ---------------- */
  let EX = [1, 1.5, 2, 3].includes(store.get('ex', 1)) ? store.get('ex', 1) : 1;   // босоо өсгөлт
  let BASE_EL = null, ExagElev = null, HS = null;
  const BM = {};
  const SF = { bm: store.get('bm', 'img'), hs: !!store.get('hs', false), ct: !!store.get('ct', false), ctInt: [2, 5, 10, 20].includes(store.get('ctInt', 10)) ? store.get('ctInt', 10) : 10 };
  const BASEMAPS = ['img', 'imgl', 'topo', 'otm', 'relief', 'dark'];
  // Налуу цооногийн ёроолын байршил (одоогоор бүгд босоо). Өндрийг босоо өсгөлтөөр үржүүлнэ.
  function endPoint(h, depth) {
    const dip = h.dip != null && h.dip < 0 && h.dip >= -90 ? h.dip : -90, az = (h.az || 0) * Math.PI / 180, di = dip * Math.PI / 180;
    const horiz = depth * Math.cos(di), dz = depth * Math.sin(di);
    const dE = horiz * Math.sin(az), dN = horiz * Math.cos(az);
    const lat = h.lat + dN / 111320, lon = h.lon + dE / (111320 * Math.cos(h.lat * Math.PI / 180));
    return [lon, lat, (h.gz + dz) * EX];
  }
  const tube = (rgb, w, op) => ({ type: 'line-3d', symbolLayers: [{ type: 'path', profile: 'circle', width: w, height: w, cap: 'round', join: 'round', material: { color: rgb.concat([op == null ? 1 : op]) } }] });
  function basemapOf(id) {
    if (!BASEMAPS.includes(id)) id = 'img';
    if (BM[id]) return BM[id];
    const { Basemap, TileLayer, WebTileLayer, TileInfo } = ESRI, A = CONFIG.ago;
    const tl = (u) => new TileLayer({ url: A + u });
    const L = {
      img: () => ({ baseLayers: [new TileLayer({ url: CONFIG.imagery })] }),
      imgl: () => ({ baseLayers: [new TileLayer({ url: CONFIG.imagery })], referenceLayers: [tl('Reference/World_Boundaries_and_Places/MapServer')] }),
      topo: () => ({ baseLayers: [tl('World_Topo_Map/MapServer')] }),
      otm: () => ({ baseLayers: [new WebTileLayer({ urlTemplate: 'https://{subDomain}.tile.opentopomap.org/{level}/{col}/{row}.png', subDomains: ['a', 'b', 'c'], tileInfo: TileInfo.create({ size: 256, numLODs: 18, spatialReference: { wkid: 3857 } }), copyright: '© OpenStreetMap contributors, SRTM · © OpenTopoMap (CC-BY-SA)' })] }),
      relief: () => ({ baseLayers: [tl('Elevation/World_Hillshade/MapServer')] }),
      dark: () => ({ baseLayers: [tl('Canvas/World_Dark_Gray_Base/MapServer')] })
    };
    BM[id] = new Basemap(Object.assign({ id: 'bm-' + id }, L[id]()));
    return BM[id];
  }
  // Босоо өсгөлттэй өндрийн давхарга (×1 үед энгийн давхарга)
  function makeElevation() {
    const { BaseElevationLayer, ElevationLayer } = ESRI;
    if (EX === 1) return new ElevationLayer({ url: CONFIG.elevation });
    if (!ExagElev) {
      ExagElev = BaseElevationLayer.createSubclass({
        properties: { exaggeration: 1 },
        load() {
          this._e = new ElevationLayer({ url: CONFIG.elevation });
          this.addResolvingPromise(this._e.load().then(() => { this.tileInfo = this._e.tileInfo; this.spatialReference = this._e.spatialReference; this.fullExtent = this._e.fullExtent; }));
        },
        fetchTile(level, row, col, options) {
          return this._e.fetchTile(level, row, col, options).then((d) => {
            const ex = this.exaggeration, nd = d.noDataValue, v = d.values;
            for (let i = 0; i < v.length; i++) if (v[i] !== nd) v[i] *= ex;
            return d;
          });
        }
      });
    }
    return new ExagElev({ exaggeration: EX });
  }
  function buildScene() {
    const { Map, SceneView, FeatureLayer, Ground, TileLayer, ElevationLayer } = ESRI;
    BASE_EL = new ElevationLayer({ url: CONFIG.elevation });
    MAP = new Map({ basemap: basemapOf(SF.bm), ground: new Ground({ layers: [makeElevation()] }) });
    MAP.ground.navigationConstraint = { type: 'none' };
    MAP.ground.opacity = store.get('groundOp', 55) / 100;
    $('groundOp').value = Math.round(MAP.ground.opacity * 100); $('groundOut').textContent = $('groundOp').value + '%';
    HS = new TileLayer({ url: CONFIG.ago + 'Elevation/World_Hillshade/MapServer', opacity: 0.42, visible: SF.hs });
    MAP.add(HS);
    CONFIG.overlays.forEach((o) => {
      const line = { type: 'line-3d', symbolLayers: [{ type: 'line', size: o.width, material: { color: o.color } }] };
      const fill = { type: 'polygon-3d', symbolLayers: [{ type: 'fill', material: { color: o.color.concat([0]) }, outline: { color: o.color, size: o.width } }] };
      const ly = new FeatureLayer({ url: o.url, outFields: [], popupEnabled: false, renderer: { type: 'simple', symbol: o.id === 'fault' ? line : fill }, visible: $(o.chk).checked });
      OVL[o.id] = ly; MAP.add(ly);
    });
    VIEW = new SceneView({
      container: 'view', map: MAP, qualityProfile: 'high',
      environment: { atmosphereEnabled: true, starsEnabled: false, lighting: { type: 'virtual' } },
      popupEnabled: false
    });
    VIEW.ui.move(['zoom', 'navigation-toggle', 'compass'], 'top-right');
    return VIEW.when();
  }
  async function placeHoles() {
    const { Multipoint } = ESRI;
    const loc = HOLES.filter((h) => h.lon != null);
    // Газрын гадаргын жинхэнэ өндөр (өсгөлтгүй) — аман хэсгийг гадарга дээр яг байрлуулна
    try {
      const mp = new Multipoint({ points: loc.map((h) => [h.lon, h.lat]), spatialReference: { wkid: 4326 } });
      const r = await BASE_EL.queryElevation(mp, { returnSampleInfo: false });
      r.geometry.points.forEach((p, i) => { loc[i].gz = p[2]; });
    } catch (e) { /* */ }
    loc.forEach((h) => { if (h.gz == null) h.gz = h.z || 0; });
    await buildHoleLayers();
    wireView();
    if (SF.ct) buildContours();
  }
  async function buildHoleLayers() {
    const { FeatureLayer, Graphic, Polyline, Point } = ESRI;
    const loc = HOLES.filter((h) => h.lon != null);
    let oid = 1;
    const collars = [], traces = [];
    loc.forEach((h) => {
      h.oidC = oid; collars.push(new Graphic({ geometry: new Point({ x: h.lon, y: h.lat, z: h.gz * EX, spatialReference: { wkid: 4326 } }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'collar' } }));
      h.oidT = [];
      const d = h.drilled || 0, p = h.planned || 0, top = [h.lon, h.lat, h.gz * EX];
      if (d > 0) { h.oidT.push(oid); traces.push(new Graphic({ geometry: new Polyline({ paths: [[top, endPoint(h, d)]], spatialReference: { wkid: 4326 }, hasZ: true }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'drill' } })); }
      if (p > d) {
        const a = d > 0 ? endPoint(h, d) : top;
        h.oidT.push(oid); traces.push(new Graphic({ geometry: new Polyline({ paths: [[a, endPoint(h, p)]], spatialReference: { wkid: 4326 }, hasZ: true }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'plan' } }));
      }
    });
    const fields = [{ name: 'oid', type: 'oid' }, { name: 'hole', type: 'string' }, { name: 'status', type: 'string' }, { name: 'kind', type: 'string' }];
    const icon = (hex) => ({ type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 11, material: { color: hexRgb(hex) }, outline: { color: [255, 255, 255], size: 1.5 } }] });
    L_COLLAR = new FeatureLayer({
      source: collars, objectIdField: 'oid', fields, geometryType: 'point', hasZ: true, spatialReference: { wkid: 4326 },
      elevationInfo: { mode: 'absolute-height' }, popupEnabled: false, outFields: ['*'],
      renderer: { type: 'unique-value', field: 'status', defaultSymbol: icon(ST_COLOR.other), uniqueValueInfos: ST_ORDER.map((k) => ({ value: k, symbol: icon(ST_COLOR[k]) })) },
      labelingInfo: [{
        labelExpressionInfo: { expression: '$feature.hole' }, labelPlacement: 'above-center',
        symbol: { type: 'label-3d', symbolLayers: [{ type: 'text', material: { color: 'white' }, halo: { color: [8, 28, 41, 0.92], size: 1.4 }, size: 10, font: { weight: 'bold' } }],
          verticalOffset: { screenLength: 26, maxWorldLength: 600, minWorldLength: 10 }, callout: { type: 'line', size: 0.6, color: [255, 255, 255, 0.75], border: { color: [8, 28, 41, 0.6] } } }
      }],
      labelsVisible: $('lyLabels').checked,
      featureReduction: { type: 'selection' }
    });
    L_TRACE = new FeatureLayer({
      source: traces, objectIdField: 'oid', fields, geometryType: 'polyline', hasZ: true, spatialReference: { wkid: 4326 },
      elevationInfo: { mode: 'absolute-height' }, popupEnabled: false, outFields: ['*'],
      renderer: traceRenderer(COLOR_BY !== 'status' && LOG.state === 'ok')
    });
    MAP.addMany([L_TRACE, L_COLLAR]);
    [LV.c, LV.t] = await Promise.all([VIEW.whenLayerView(L_COLLAR), VIEW.whenLayerView(L_TRACE)]);
    applyFilter();
  }
  // Босоо өсгөлт солигдоход цооногийн бүх давхаргыг шинээр байгуулна
  async function rebuildHoles() {
    HL.forEach((x) => x.remove()); HL = [];
    const old = [L_COLLAR, L_TRACE].concat(LOG_COLS.map((c) => L_LOG[c]));
    LOG_COLS.forEach((c) => { delete L_LOG[c]; delete LV[c]; });
    old.forEach((l) => { if (l) { MAP.remove(l); l.destroy(); } });
    await buildHoleLayers();
    if (COLOR_BY !== 'status' && LOG.state === 'ok') await setColorBy(COLOR_BY, true); else select(SEL, false);
  }
  async function setExag(v) {
    if (v === EX) return;
    EX = v; store.set('ex', v); renderSurface();
    if (!MAP || !L_COLLAR) return;
    showMsg(t('scene.loading'), true);
    MAP.ground.layers.removeAll(); MAP.ground.layers.add(makeElevation());
    await rebuildHoles();
    if (SEAM.state === 'ok') drawSeams();
    if (SEC.data) drawSectionWall();
    showMsg('');
  }
  function setBasemap(id) {
    SF.bm = id; store.set('bm', id);
    if (MAP) MAP.basemap = basemapOf(id);
    if (CT.layer) CT.layer.renderer = ctRenderer();
    renderSurface();
  }
  function wireView() {
    const hitLayers = hitLayersAll, hitOf = holeHit;
    VIEW.on('click', async (e) => {
      if (M.on) { e.stopPropagation(); addMeasurePoint(e); return; }
      if (SEC.drawing) { e.stopPropagation(); addSectionPoint(e); return; }
      const g = hitOf(await VIEW.hitTest(e, { include: hitLayers() }));
      if (g) select(g.attributes.hole, true); else select(null);
    });
    VIEW.on('double-click', (e) => { if (M.on) e.stopPropagation(); if (SEC.drawing) { e.stopPropagation(); setTimeout(() => { if (SEC.pts.length >= 2) finishSection(); }, 250); } });
    VIEW.on('pointer-move', debounce(async (e) => {
      readCoord(e);
      if (M.on || SEC.drawing) { showTip(null); return; }
      const r = await VIEW.hitTest(e, { include: hitLayers().concat(SEAM.layer && SEAM.layer.visible ? [SEAM.layer] : []) });
      const g = hitOf(r);
      $('view').style.cursor = g ? 'pointer' : '';
      if (g) { showTip(g, e.x, e.y); return; }
      const sg = r.results.find((y) => y.graphic && y.graphic.attributes && y.graphic.attributes.seam);
      if (sg) showSeamTip(sg, e.x, e.y); else showTip(null);
    }, 40));
    VIEW.on('pointer-leave', () => { showTip(null); $('coord').hidden = true; });
  }

  /* ---------------- Координат (WGS84 · UTM) ба өндөр ---------------- */
  function toUtm(lat, lon) {
    const zone = Math.floor((lon + 180) / 6) + 1, l0 = ((zone - 1) * 6 - 177) * Math.PI / 180;
    const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    const ph = lat * Math.PI / 180, lm = lon * Math.PI / 180, sp = Math.sin(ph), cp = Math.cos(ph), tp = Math.tan(ph);
    const N = a / Math.sqrt(1 - e2 * sp * sp), T = tp * tp, C = ep2 * cp * cp, A = cp * (lm - l0);
    const M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * ph - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * ph)
      + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * ph) - (35 * e2 ** 3 / 3072) * Math.sin(6 * ph));
    const E = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
    let Nn = k0 * (M + N * tp * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    if (lat < 0) Nn += 10000000;
    return { zone, e: E, n: Nn };
  }
  let coordSeq = 0;
  const readCoord = debounce(async (e) => {
    const box = $('coord'); if (!VIEW) return;
    const p = VIEW.toMap({ x: e.x, y: e.y }); if (!p || p.longitude == null) { box.hidden = true; return; }
    const seq = ++coordSeq, lon = p.longitude, lat = p.latitude;
    let z = null;
    try { const r = await MAP.ground.queryElevation(new ESRI.Point({ longitude: lon, latitude: lat })); z = r.geometry.z / EX; } catch (er) { /* */ }
    if (seq !== coordSeq) return;
    const u = toUtm(lat, lon);
    box.textContent = lat.toFixed(5) + '°, ' + lon.toFixed(5) + '° · UTM ' + u.zone + 'N  ' + nf0.format(u.e) + ' E  ' + nf0.format(u.n) + ' N' + (z != null && isFinite(z) ? ' · ' + nf0.format(z) + ' ' + t('u.masl') : '');
    box.hidden = false;
  }, 60);

  /* ---------------- Изохипс (газрын өндрийн загвараас тооцно) ---------------- */
  const CT = { grid: null, gridP: null, layer: null, iv: null, busy: false, msg: '' };
  async function sampleGrid() {
    const loc = HOLES.filter((h) => h.lon != null); if (!loc.length) return null;
    const lats = loc.map((h) => h.lat), lons = loc.map((h) => h.lon);
    const cLat = (Math.min(...lats) + Math.max(...lats)) / 2 * Math.PI / 180;
    const ky = 111132.95 - 559.82 * Math.cos(2 * cLat), kx = 111412.84 * Math.cos(cLat) - 93.5 * Math.cos(3 * cLat), pad = 1500;
    const x0 = Math.min(...lons) - pad / kx, x1 = Math.max(...lons) + pad / kx, y0 = Math.min(...lats) - pad / ky, y1 = Math.max(...lats) + pad / ky;
    const Wm = (x1 - x0) * kx, Hm = (y1 - y0) * ky, step = Math.max(20, Math.max(Wm, Hm) / 260);
    const nx = Math.ceil(Wm / step) + 1, ny = Math.ceil(Hm / step) + 1, dx = (x1 - x0) / (nx - 1), dy = (y1 - y0) / (ny - 1);
    const pts = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pts.push([x0 + i * dx, y0 + j * dy]);
    const z = new Float64Array(nx * ny).fill(NaN);
    await BASE_EL.load();
    for (let s = 0; s < pts.length; s += 8000) {
      const r = await BASE_EL.queryElevation(new ESRI.Multipoint({ points: pts.slice(s, s + 8000), spatialReference: { wkid: 4326 } }), { demResolution: 'finest-contiguous', returnSampleInfo: false });
      r.geometry.points.forEach((q, k) => { z[s + k] = q[2]; });
    }
    return { nx, ny, x0, y0, dx, dy, z };
  }
  // Marching squares: нэг түвшний шугамуудыг холбосон зам болгон буцаана (торын координатаар)
  function contourPaths(G, L) {
    const { nx, ny, z } = G, at = (i, j) => z[j * nx + i];
    const H = (i, j) => (j * nx + i) * 2, V = (i, j) => (j * nx + i) * 2 + 1;
    const pos = new Map(), adj = new Map(), segs = [];
    const P = (key, i, j, horiz) => {
      if (!pos.has(key)) {
        const a = at(i, j), b = horiz ? at(i + 1, j) : at(i, j + 1);
        let tt = (L - a) / (b - a); if (!isFinite(tt)) tt = 0.5; tt = Math.min(1, Math.max(0, tt));
        pos.set(key, horiz ? [i + tt, j] : [i, j + tt]);
      }
      return key;
    };
    const add = (a, b) => { const k = segs.length; segs.push([a, b]); [a, b].forEach((x) => { let l = adj.get(x); if (!l) adj.set(x, (l = [])); l.push(k); }); };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const z0 = at(i, j), z1 = at(i + 1, j), z2 = at(i + 1, j + 1), z3 = at(i, j + 1);
      if (!(isFinite(z0) && isFinite(z1) && isFinite(z2) && isFinite(z3))) continue;
      const c = (z0 >= L ? 1 : 0) | (z1 >= L ? 2 : 0) | (z2 >= L ? 4 : 0) | (z3 >= L ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const e0 = () => P(H(i, j), i, j, true), e1 = () => P(V(i + 1, j), i + 1, j, false), e2 = () => P(H(i, j + 1), i, j + 1, true), e3 = () => P(V(i, j), i, j, false);
      switch (c) {
        case 1: case 14: add(e3(), e0()); break;
        case 2: case 13: add(e0(), e1()); break;
        case 3: case 12: add(e3(), e1()); break;
        case 4: case 11: add(e1(), e2()); break;
        case 6: case 9: add(e0(), e2()); break;
        case 7: case 8: add(e2(), e3()); break;
        default: {   // 5, 10 — эмээлэн хэлбэр: төвийн утгаар шийднэ
          const ctr = (z0 + z1 + z2 + z3) / 4 >= L;
          if ((c === 5) === ctr) { add(e0(), e1()); add(e2(), e3()); } else { add(e3(), e0()); add(e1(), e2()); }
        }
      }
    }
    const used = new Uint8Array(segs.length), paths = [];
    const other = (k, key) => (segs[k][0] === key ? segs[k][1] : segs[k][0]);
    const next = (key) => (adj.get(key) || []).find((k) => !used[k]);
    for (let s0 = 0; s0 < segs.length; s0++) {
      if (used[s0]) continue; used[s0] = 1;
      const fwd = [segs[s0][0], segs[s0][1]], back = [];
      let cur = segs[s0][1], k;
      while ((k = next(cur)) != null) { used[k] = 1; cur = other(k, cur); fwd.push(cur); }
      cur = segs[s0][0];
      while ((k = next(cur)) != null) { used[k] = 1; cur = other(k, cur); back.push(cur); }
      const keys = back.reverse().concat(fwd);
      if (keys.length >= 4) paths.push(keys.map((x) => pos.get(x)));
    }
    return paths;
  }
  function chaikin(p) {
    if (p.length < 4) return p;
    const closed = Math.abs(p[0][0] - p[p.length - 1][0]) < 1e-9 && Math.abs(p[0][1] - p[p.length - 1][1]) < 1e-9;
    const out = closed ? [] : [p[0]];
    for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
    if (closed) out.push(out[0]); else out.push(p[p.length - 1]);
    return out;
  }
  const lightBm = () => ['topo', 'otm', 'relief'].includes(SF.bm);
  function ctRenderer() {
    // Сансрын/бараан зураг дээр шар-улбар, цайвар зураг дээр хүрэн
    const lt = lightBm(), c0 = lt ? [150, 95, 40, 0.85] : [255, 200, 90, 0.95], c1 = lt ? [115, 65, 20, 1] : [255, 160, 40, 1];
    return { type: 'unique-value', field: 'idx', defaultSymbol: { type: 'simple-line', color: c0, width: 1.2 },
      uniqueValueInfos: [{ value: 0, symbol: { type: 'simple-line', color: c0, width: 1.2 } }, { value: 1, symbol: { type: 'simple-line', color: c1, width: 2.4 } }] };
  }
  async function buildContours() {
    if (!SF.ct) { if (CT.layer) CT.layer.visible = false; renderSurface(); return; }
    if (!MAP || !BASE_EL) return;
    if (CT.layer && CT.iv === SF.ctInt) { CT.layer.visible = true; renderSurface(); return; }
    if (CT.busy) return;
    CT.busy = true; CT.msg = t('ct.busy'); renderSurface();
    try {
      if (!CT.gridP) CT.gridP = sampleGrid();
      const G = CT.grid || (CT.grid = await CT.gridP);
      if (!G) throw new Error('grid');
      const iv = SF.ctInt;
      let mn = Infinity, mx = -Infinity; G.z.forEach((v) => { if (isFinite(v)) { if (v < mn) mn = v; if (v > mx) mx = v; } });
      const { FeatureLayer, Graphic, Polyline } = ESRI, feats = [];
      let oid = 1;
      for (let L = Math.ceil(mn / iv) * iv; L <= mx; L += iv) {
        contourPaths(G, L).forEach((gp) => {
          const path = chaikin(gp).map((q) => [G.x0 + q[0] * G.dx, G.y0 + q[1] * G.dy]);
          feats.push(new Graphic({ geometry: new Polyline({ paths: [path], spatialReference: { wkid: 4326 } }), attributes: { oid: oid++, elev: L, idx: L % (iv * 5) === 0 ? 1 : 0 } }));
        });
      }
      if (CT.layer) { MAP.remove(CT.layer); CT.layer.destroy(); }
      CT.layer = new FeatureLayer({
        source: feats, objectIdField: 'oid', geometryType: 'polyline', spatialReference: { wkid: 4326 },
        fields: [{ name: 'oid', type: 'oid' }, { name: 'elev', type: 'double' }, { name: 'idx', type: 'integer' }],
        elevationInfo: { mode: 'on-the-ground' }, popupEnabled: false, renderer: ctRenderer(), visible: SF.ct,
        labelingInfo: [{ where: 'idx = 1', labelExpressionInfo: { expression: "Text($feature.elev, '#,##0')" },
          symbol: { type: 'label-3d', symbolLayers: [{ type: 'text', material: { color: [255, 240, 210] }, halo: { color: [45, 28, 8, 0.85], size: 1 }, size: 9 }] } }]
      });
      MAP.add(CT.layer, MAP.layers.indexOf(HS) + 1);
      CT.iv = iv; CT.msg = t('ct.done', fmt(Math.ceil(mn / iv) * iv, 0), fmt(Math.floor(mx / iv) * iv, 0));
    } catch (e) { console.warn('contours', e); CT.msg = t('ct.err'); CT.gridP = null; }
    CT.busy = false; renderSurface();
    if (SF.ct && CT.iv !== SF.ctInt) buildContours();
  }

  /* ---------------- Хэмжилт: зай, азимут, налуу, талбай ---------------- */
  const M = { on: false, pts: [], layer: null };
  function toggleMeasure(on) {
    M.on = on == null ? !M.on : !!on;
    if (M.on) { if (SEC.drawing) toggleSection(false); select(null); showTip(null); }
    $('btnMeas').setAttribute('aria-pressed', String(M.on));
    $('view').style.cursor = M.on ? 'crosshair' : '';
    renderMeasure();
  }
  async function addMeasurePoint(e) {
    const p = VIEW.toMap({ x: e.x, y: e.y }); if (!p || p.longitude == null) return;
    let z = null;
    try { z = (await MAP.ground.queryElevation(new ESRI.Point({ longitude: p.longitude, latitude: p.latitude }))).geometry.z / EX; } catch (er) { /* */ }
    M.pts.push([p.longitude, p.latitude, z]);
    drawMeasure(); renderMeasure();
  }
  function drawMeasure() {
    const { GraphicsLayer, Graphic, Polyline, Polygon, Point } = ESRI;
    if (!M.layer) { M.layer = new GraphicsLayer({ elevationInfo: { mode: 'on-the-ground' } }); MAP.add(M.layer); }
    M.layer.removeAll();
    const sr = { wkid: 4326 }, pts = M.pts.map((q) => [q[0], q[1]]);
    if (pts.length >= 3) M.layer.add(new Graphic({ geometry: new Polygon({ rings: [pts.concat([pts[0]])], spatialReference: sr }), symbol: { type: 'simple-fill', color: [255, 196, 0, 0.2], outline: { color: [255, 196, 0, 0.6], width: 1, style: 'dash' } } }));
    if (pts.length >= 2) M.layer.add(new Graphic({ geometry: new Polyline({ paths: [pts], spatialReference: sr }), symbol: { type: 'simple-line', color: [255, 196, 0, 1], width: 2.5 } }));
    pts.forEach((q, i) => M.layer.add(new Graphic({ geometry: new Point({ x: q[0], y: q[1], spatialReference: sr }), symbol: { type: 'simple-marker', color: i === 0 ? [255, 255, 255] : [255, 196, 0], size: 8, outline: { color: [20, 20, 20], width: 1.2 } } })));
  }
  function measStats() {
    const P = M.pts; if (P.length < 2) return null;
    const lat0 = P[0][1], lon0 = P[0][0], la = lat0 * Math.PI / 180;
    const ky = 111132.95 - 559.82 * Math.cos(2 * la), kx = 111412.84 * Math.cos(la) - 93.5 * Math.cos(3 * la);
    const xy = P.map((q) => [(q[0] - lon0) * kx, (q[1] - lat0) * ky, q[2]]);
    let h2 = 0, h3 = 0;
    for (let i = 1; i < xy.length; i++) {
      const dx = xy[i][0] - xy[i - 1][0], dy = xy[i][1] - xy[i - 1][1], dz = xy[i][2] != null && xy[i - 1][2] != null ? xy[i][2] - xy[i - 1][2] : 0, d = Math.hypot(dx, dy);
      h2 += d; h3 += Math.hypot(d, dz);
    }
    const a = xy[xy.length - 2], b = xy[xy.length - 1];
    let az = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI; if (az < 0) az += 360;
    const z0 = P[0][2], z1 = P[P.length - 1][2], dz = z0 != null && z1 != null ? z1 - z0 : null;
    let area = null, per = null;
    if (xy.length >= 3) { let s = 0; for (let i = 0; i < xy.length; i++) { const p = xy[i], q = xy[(i + 1) % xy.length]; s += p[0] * q[1] - q[0] * p[1]; } area = Math.abs(s) / 2; per = h2 + Math.hypot(xy[0][0] - b[0], xy[0][1] - b[1]); }
    return { h2, h3, az, dz, slope: dz != null && h2 > 0 ? Math.atan2(dz, h2) * 180 / Math.PI : null, area, per, n: P.length };
  }
  const fmtLen = (m) => (m >= 1000 ? (m / 1000).toFixed(2) + ' ' + t('u.km') : fmt(m) + ' ' + t('u.m'));
  const fmtArea = (a) => (a >= 10000 ? (a / 10000).toFixed(2) + ' ' + t('u.ha') + ' · ' + nf0.format(a) + ' ' + t('u.m2') : nf0.format(a) + ' ' + t('u.m2'));
  function renderMeasure() {
    const box = $('meas'); if (!box) return;
    box.innerHTML = '';
    if (!M.on && !M.pts.length) { box.hidden = true; return; }
    box.hidden = false;
    el('h4', null, box, t('m.title'));
    const st = measStats();
    if (M.on && M.pts.length < 2) el('p', { class: 'mh' }, box, t('m.hint'));
    if (st) {
      const dl = el('dl', null, box);
      const row = (k, v) => { if (v == null) return; el('dt', null, dl, t(k)); el('dd', null, dl, v); };
      row('m.h2', fmtLen(st.h2));
      row('m.h3', fmtLen(st.h3));
      row('m.dz', st.dz != null ? (st.dz > 0 ? '+' : '') + fmt(st.dz) + ' ' + t('u.m') : null);
      row('m.slope', st.slope != null ? fmt(st.slope) + '° · ' + fmt(Math.tan(st.slope * Math.PI / 180) * 100) + '%' : null);
      row('m.az', fmt(st.az) + '°');
      if (st.area != null) { row('m.area', fmtArea(st.area)); row('m.per', fmtLen(st.per)); }
      row('m.n', String(st.n));
    }
    const bt = el('div', { class: 'mb' }, box);
    const b = (k, fn) => { const x = el('button', { type: 'button' }, bt, t(k)); x.addEventListener('click', fn); return x; };
    if (M.pts.length) { b('m.undo', () => { M.pts.pop(); drawMeasure(); renderMeasure(); }); b('m.clear', () => { M.pts = []; drawMeasure(); renderMeasure(); }); }
    if (M.on) b('m.done', () => toggleMeasure(false));
    else b('m.close', () => { M.pts = []; if (M.layer) M.layer.removeAll(); renderMeasure(); });
  }


  /* ---------------- Нүүрсний давхаргын загвар ----------------
     Литологийн (төлөвлөгөөт) баганын давхаргын нэрийг үе давхаргын түвшинд нэгтгэж,
     цооног бүрийн тааз/суурийн өндрийг цооногуудын хооронд гурвалжин торон (TIN) гадаргуугаар холбоно. */
  const SEAM_ORDER = ['S13', 'S12', 'S11', 'S10', 'S9D', 'S9C', 'S9B', 'S9A', 'S8D', 'S8C', 'S8B', 'S8A', 'S7', 'S4C', 'S4B', 'S4A', 'S3', 'S0'];
  const SEAM_COLOR = {
    S13: '#d1c4e9', S12: '#b39ddb', S11: '#9575cd', S10: '#7e57c2',
    S9D: '#b3e5fc', S9C: '#64b5f6', S9B: '#2196f3', S9A: '#1565c0',
    S8D: '#dcedc8', S8C: '#a5d6a7', S8B: '#66bb6a', S8A: '#2e7d32',
    S7: '#fff59d', S4C: '#ffcc80', S4B: '#ffa726', S4A: '#ef6c00', S3: '#e53935', S0: '#ad1457'
  };
  const SEAM = { picks: new Map(), models: [], skipped: [], unknown: [], layer: null, state: 'idle',
    on: store.get('seamOn', true) !== false, op: Math.min(100, Math.max(20, +store.get('seamOp', 100) || 100)), ex: new Set(store.get('exSeam', [])) };
  // Нэр нэгтгэх: S81→S8A, S942→S9D, S8A1→S8A, S3B1→S3, S101→S10. «?» = үе нь тодорхойгүй.
  function normSeam(name) {
    if (!name) return null;
    const u = String(name).toUpperCase().replace(/\s+/g, '').replace('SEAM', 'S');
    let m = /^S(1[0-3])\d*$/.exec(u); if (m) return 'S' + m[1];
    m = /^S(\d)([A-D])?(\d*)$/.exec(u); if (!m) return null;
    const main = m[1], ply = m[2], dig = m[3];
    if (main === '0' || main === '3') return 'S' + main;
    if (!'489'.includes(main)) return 'S' + main;
    if (ply) return 'S' + main + ply;
    if (dig && '1234'.includes(dig[0])) return 'S' + main + 'ABCD'[+dig[0] - 1];
    return 'S' + main + '?';
  }
  // Нэг цооногт нэг давхарга хэд хэдэн интервалтай бол 10 м-ээс бага завсартайг нийлүүлж, хамгийн их нүүрстэй хэсгийг авна
  function seamCluster(list) {
    const cl = [];
    list.sort((a, b) => a[0] - b[0]).forEach(([f, tt]) => { const l = cl[cl.length - 1]; if (l && f - l[1] <= 10) { l[1] = Math.max(l[1], tt); l[2] += tt - f; } else cl.push([f, tt, tt - f]); });
    return cl.reduce((a, b) => (b[2] > a[2] ? b : a));
  }
  function seamPicks() {
    const per = new Map();
    LOG.by.forEach((L, hole) => L.lith.forEach((r) => {
      if (!r.s || !r.c || !/^CO/.test(r.c)) return;
      const s = normSeam(r.s); if (!s) return;
      let m = per.get(s); if (!m) per.set(s, (m = new Map()));
      let l = m.get(hole); if (!l) m.set(hole, (l = [])); l.push([r.f, r.t]);
    }));
    const picks = new Map(), bySeam = new Map();
    per.forEach((m, s) => m.forEach((l, hole) => {
      const [f, tt, net] = seamCluster(l);
      const p = { s, f, t: tt, net };
      let a = picks.get(hole); if (!a) picks.set(hole, (a = [])); a.push(p);
      let b = bySeam.get(s); if (!b) bySeam.set(s, (b = [])); b.push(Object.assign({ hole }, p));
    }));
    picks.forEach((a) => a.sort((x, y) => x.f - y.f));
    return { picks, bySeam };
  }
  // Bowyer–Watson Delaunay (цөөн цэгт хангалттай)
  function delaunay(P) {
    const n = P.length; if (n < 3) return [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    P.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    const d = Math.max(x1 - x0, y1 - y0, 1) * 30, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const pts = P.concat([[mx - d, my - d], [mx, my + d], [mx + d, my - d]]);
    const circ = (t) => {
      const [ax, ay] = pts[t[0]], [bx, by] = pts[t[1]], [cx, cy] = pts[t[2]];
      const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(D) < 1e-12) return { x: 0, y: 0, r: Infinity };
      const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
      const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D, uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D;
      return { x: ux, y: uy, r: (ax - ux) ** 2 + (ay - uy) ** 2 };
    };
    let tris = [{ v: [n, n + 1, n + 2] }]; tris[0].c = circ(tris[0].v);
    for (let i = 0; i < n; i++) {
      const [px, py] = pts[i], bad = [], keep = [];
      tris.forEach((t) => ((px - t.c.x) ** 2 + (py - t.c.y) ** 2 < t.c.r ? bad : keep).push(t));
      const edges = new Map();
      bad.forEach((t) => { const v = t.v; [[v[0], v[1]], [v[1], v[2]], [v[2], v[0]]].forEach(([a, b]) => { const k = a < b ? a + ',' + b : b + ',' + a; edges.set(k, edges.has(k) ? null : [a, b]); }); });
      tris = keep;
      edges.forEach((e) => { if (e) { const t = { v: [e[0], e[1], i] }; t.c = circ(t.v); tris.push(t); } });
    }
    return tris.map((t) => t.v).filter((v) => v[0] < n && v[1] < n && v[2] < n).map((v) => {
      const [a, b, c] = v, cr = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
      return Math.abs(cr) < 1e-6 ? null : cr > 0 ? [a, b, c] : [a, c, b];
    }).filter(Boolean);
  }
  // Захын нарийн (≤12°) эсвэл хэт урт (>maxE) ирмэгтэй гурвалжнуудыг тайрна — алслагдсан цооногуудыг дур мэдэн холбохгүй
  function pruneTin(tris, P, maxE) {
    const len = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
    const minAng = ([a, b, c]) => { const A = len(b, c), B = len(a, c), C = len(a, b); const ang = (x, y, z) => Math.acos(Math.max(-1, Math.min(1, (y * y + z * z - x * x) / (2 * y * z)))); return Math.min(ang(A, B, C), ang(B, A, C), ang(C, A, B)) * 180 / Math.PI; };
    let changed = true;
    while (changed && tris.length) {
      changed = false;
      const cnt = new Map(); const k = (a, b) => (a < b ? a + ',' + b : b + ',' + a);
      tris.forEach(([a, b, c]) => [k(a, b), k(b, c), k(c, a)].forEach((e) => cnt.set(e, (cnt.get(e) || 0) + 1)));
      tris = tris.filter((t) => {
        const [a, b, c] = t, boundary = [k(a, b), k(b, c), k(c, a)].some((e) => cnt.get(e) === 1);
        if (!boundary) return true;
        if (Math.max(len(a, b), len(b, c), len(c, a)) > maxE || minAng(t) < 12) { changed = true; return false; }
        return true;
      });
    }
    return tris;
  }
  const merc = (lon, lat) => [lon * 20037508.342789244 / 180, Math.log(Math.tan((90 + lat) * Math.PI / 360)) * 6378137];
  function buildSeamModels() {
    SEAM.models = []; SEAM.skipped = []; SEAM.unknown = [];
    const { picks, bySeam } = seamPicks();
    SEAM.picks = picks;
    bySeam.forEach((arr, s) => { if (s.endsWith('?')) SEAM.unknown.push(s.slice(0, -1) + ' (' + arr.length + ')'); });
    SEAM_ORDER.forEach((s) => {
      const arr = (bySeam.get(s) || []).map((p) => Object.assign(p, { h: BYH.get(p.hole) })).filter((p) => p.h && p.h.lon != null && p.h.gz != null);
      // нэг байршилд давхацсан цооногийг (жишээ нь …R) нэгтгэнэ
      const pts = [];
      arr.forEach((p) => {
        const top = endPoint(p.h, p.f), bot = endPoint(p.h, p.t);
        const q = { hole: p.hole, lon: top[0], lat: top[1], top: top[2] / EX, bot: bot[2] / EX, thk: p.t - p.f };
        const dup = pts.find((o) => Math.abs(o.lon - q.lon) < 2e-5 && Math.abs(o.lat - q.lat) < 2e-5);
        if (dup) { dup.top = (dup.top + q.top) / 2; dup.bot = (dup.bot + q.bot) / 2; } else pts.push(q);
      });
      if (pts.length < 3) { if (pts.length) SEAM.skipped.push(s); return; }
      const la = pts.reduce((a, p) => a + p.lat, 0) / pts.length * Math.PI / 180;
      const kx = 111412.84 * Math.cos(la) - 93.5 * Math.cos(3 * la), ky = 111132.95 - 559.82 * Math.cos(2 * la);
      const P = pts.map((p) => [(p.lon - pts[0].lon) * kx, (p.lat - pts[0].lat) * ky]);
      const tris = pruneTin(delaunay(P), P, 7000);
      if (!tris.length) { SEAM.skipped.push(s); return; }
      const thk = pts.map((p) => p.top - p.bot).sort((a, b) => a - b);
      SEAM.models.push({ s, pts, tris, n: pts.length, thkMed: thk[thk.length >> 1], zMin: Math.min(...pts.map((p) => p.bot)), zMax: Math.max(...pts.map((p) => p.top)) });
    });
  }
  function seamGraphics() {
    const { Mesh, Graphic, Point } = ESRI, out = [];
    SEAM.models.forEach((M, k) => {
      const nv = M.pts.length, pos = [], faces = [];
      M.pts.forEach((p) => { const [x, y] = merc(p.lon, p.lat); pos.push(x, y, p.top * EX); });
      M.pts.forEach((p) => { const [x, y] = merc(p.lon, p.lat); pos.push(x, y, p.bot * EX); });
      const dir = new Set();
      M.tris.forEach(([a, b, c]) => { faces.push(a, b, c, nv + a, nv + c, nv + b); dir.add(a + '>' + b); dir.add(b + '>' + c); dir.add(c + '>' + a); });
      M.tris.forEach(([a, b, c]) => [[a, b], [b, c], [c, a]].forEach(([u, v]) => { if (!dir.has(v + '>' + u)) faces.push(u, nv + u, v, v, nv + u, nv + v); }));
      const col = SEAM_COLOR[M.s] || '#9aa4ad';
      const mesh = new Mesh({ spatialReference: { wkid: 3857 }, vertexAttributes: { position: new Float64Array(pos) }, components: [{ faces: new Uint32Array(faces), shading: 'flat' }] });
      out.push(new Graphic({ geometry: mesh, attributes: { seam: M.s, n: M.n },
        symbol: { type: 'mesh-3d', symbolLayers: [{ type: 'fill', material: { color: hexRgb(col).concat([1]), colorMixMode: 'replace' }, edges: { type: 'solid', color: [15, 20, 25, 0.45], size: 0.6 } }] } }));
      // Давхаргын нэр — давхарга бүрийг өөр цооног дээр (баруунаас зүүн тийш тараана), давхцахгүйн тулд
      const byLon = M.pts.slice().sort((a, b) => a.lon - b.lon), lp = byLon[Math.floor(((k * 0.618034) % 1) * byLon.length)];
      out.push(new Graphic({ geometry: new Point({ x: lp.lon, y: lp.lat, z: lp.top * EX, spatialReference: { wkid: 4326 } }), attributes: { seam: M.s, n: M.n, label: 1 },
        symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: M.s, size: 11, material: { color: col }, halo: { color: [10, 18, 24, 0.95], size: 1.6 }, font: { weight: 'bold' } }],
          verticalOffset: { screenLength: 22, maxWorldLength: 400, minWorldLength: 5 }, callout: { type: 'line', size: 1, color: hexRgb(col).concat([0.9]) } } }));
    });
    return out;
  }
  function drawSeams() {
    if (!MAP || LOG.state !== 'ok') return;
    if (!SEAM.layer) { SEAM.layer = new ESRI.GraphicsLayer({ elevationInfo: { mode: 'absolute-height' } }); MAP.add(SEAM.layer, L_TRACE ? MAP.layers.indexOf(L_TRACE) : undefined); }
    SEAM.layer.removeAll();
    try { SEAM.layer.addMany(seamGraphics()); SEAM.state = 'ok'; } catch (e) { console.warn('seams', e); SEAM.state = 'err'; }
    applySeamVis();
  }
  function applySeamVis() {
    if (!SEAM.layer) return;
    SEAM.layer.visible = SEAM.on; SEAM.layer.opacity = SEAM.op / 100;
    SEAM.layer.graphics.forEach((g) => { g.visible = !SEAM.ex.has(g.attributes.seam); });
    if (SEC.data) renderSection();
  }
  function initSeams() {
    if (LOG.state !== 'ok') { SEAM.state = LOG.state === 'loading' || LOG.state === 'idle' ? 'wait' : 'nolog'; renderSeams(); return; }
    try { buildSeamModels(); drawSeams(); } catch (e) { console.warn('seams', e); SEAM.state = 'err'; }
    renderSeams(); renderCard();
  }
  function renderSeams() {
    const box = $('seamBox'); if (!box) return;
    box.innerHTML = '';
    const top = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, top); cb.checked = SEAM.on;
    cb.addEventListener('change', () => { SEAM.on = cb.checked; store.set('seamOn', SEAM.on); applySeamVis(); renderSeams(); });
    el('span', null, top, t('sm.show'));
    if (SEAM.state !== 'ok') { el('div', { class: 'lgmsg' }, box, SEAM.state === 'err' ? t('sm.err') : SEAM.state === 'nolog' ? t('lg.none') : t('sm.wait')); return; }
    const rg = el('div', { class: 'rng' }, box);
    el('span', null, rg, t('sm.op'));
    const r = el('input', { type: 'range', min: '20', max: '100', step: '5', 'aria-label': t('sm.op') }, rg); r.value = SEAM.op;
    const o = el('output', null, rg, SEAM.op + '%');
    r.addEventListener('input', () => { SEAM.op = +r.value; o.textContent = SEAM.op + '%'; store.set('seamOp', SEAM.op); applySeamVis(); });
    const list = el('div', { class: 'smlist' }, box);
    SEAM.models.forEach((M) => {
      const lab = el('label', { class: 'chk' }, list);
      const c = el('input', { type: 'checkbox' }, lab); c.checked = !SEAM.ex.has(M.s);
      c.addEventListener('change', () => { if (c.checked) SEAM.ex.delete(M.s); else SEAM.ex.add(M.s); store.set('exSeam', [...SEAM.ex]); applySeamVis(); });
      const sw = el('i', { class: 'sw' }, lab); sw.style.background = SEAM_COLOR[M.s];
      el('b', null, lab, M.s);
      el('span', null, lab, t('sm.holes', M.n));
      el('em', null, lab, t('sm.thk', fmt(M.thkMed)));
    });
    const tg = el('div', { class: 'lgtog' }, box);
    const all = el('button', { type: 'button' }, tg, SEAM.ex.size ? t('lg.allOn') : t('lg.allOff'));
    all.addEventListener('click', () => { if (SEAM.ex.size) SEAM.ex.clear(); else SEAM.models.forEach((M) => SEAM.ex.add(M.s)); store.set('exSeam', [...SEAM.ex]); applySeamVis(); renderSeams(); });
    const nt = el('div', { class: 'smnote' }, box);
    el('p', null, nt, t('sm.note'));
    if (SEAM.skipped.length) el('p', null, nt, t('sm.skip', SEAM.skipped.join(', ')));
    if (SEAM.unknown.length) el('p', null, nt, t('sm.unk', SEAM.unknown.join(', ')));
    const det = el('details', null, nt); el('summary', null, det, t('sm.rules'));
    const ul = el('ul', null, det); t('sm.rulesTx').split('|').forEach((x) => el('li', null, ul, x));
  }


  /* ---------------- Зүсэлт ----------------
     Газар эсвэл цооног дээр дарж шугам зурна → шугамын дагуух газрын гадарга, нүүрсний давхаргын загвар,
     зурвас доторх цооногууд (идэвхтэй лог баганаар), хагарлын огтлолцлыг 2D зүсэлтээр харуулна. */
  const SEC = { drawing: false, pts: [], layer: null, wall: null, data: null, busy: false, faults: null,
    buf: [100, 250, 500, 1000].includes(+store.get('secBuf', 250)) ? +store.get('secBuf', 250) : 250,
    ve: store.get('secVe', 'auto'), h: Math.min(0.75, Math.max(0.25, +store.get('secH', 0.44) || 0.44)), view: null };
  const hitLayersAll = () => [L_COLLAR, L_TRACE].concat(LOG_COLS.filter((c) => L_LOG[c] && L_LOG[c].visible).map((c) => L_LOG[c]));
  const holeHit = (r) => { const x = r.results.find((y) => y.graphic && y.graphic.attributes && y.graphic.attributes.hole); return x ? x.graphic : null; };
  function toggleSection(on) {
    SEC.drawing = on == null ? !SEC.drawing : !!on;
    if (SEC.drawing) { if (M.on) toggleMeasure(false); select(null); showTip(null); if (!SEC.data) SEC.pts = []; else { SEC.pts = []; closeSectionPanel(true); } }
    $('btnSec').setAttribute('aria-pressed', String(SEC.drawing));
    $('view').style.cursor = SEC.drawing ? 'crosshair' : '';
    drawSectionLine(); renderSecDraw();
  }
  async function addSectionPoint(e) {
    let lon, lat, hole = null;
    try { const g = holeHit(await VIEW.hitTest(e, { include: [L_COLLAR, L_TRACE] })); if (g) { const h = BYH.get(g.attributes.hole); if (h && h.lon != null) { lon = h.lon; lat = h.lat; hole = h.hole; } } } catch (er) { /* */ }
    if (lon == null) { const p = VIEW.toMap({ x: e.x, y: e.y }); if (!p || p.longitude == null) return; lon = p.longitude; lat = p.latitude; }
    const last = SEC.pts[SEC.pts.length - 1];
    if (last && Math.abs(last[0] - lon) < 2e-5 && Math.abs(last[1] - lat) < 2e-5) return;   // давхар товшилт
    SEC.pts.push([lon, lat, hole]);
    drawSectionLine(); renderSecDraw();
  }
  const secLetter = (i, n) => (i === 0 ? 'A' : i === n - 1 ? 'A′' : String(i));
  function drawSectionLine() {
    if (!MAP) return;
    const { GraphicsLayer, Graphic, Polyline, Point } = ESRI;
    if (!SEC.layer) { SEC.layer = new GraphicsLayer({ elevationInfo: { mode: 'on-the-ground' } }); MAP.add(SEC.layer); }
    SEC.layer.removeAll();
    const P = SEC.pts, sr = { wkid: 4326 };
    if (P.length >= 2) SEC.layer.add(new Graphic({ geometry: new Polyline({ paths: [P.map((p) => [p[0], p[1]])], spatialReference: sr }), symbol: { type: 'simple-line', color: [255, 214, 0, 1], width: 3 } }));
    P.forEach((p, i) => {
      SEC.layer.add(new Graphic({ geometry: new Point({ x: p[0], y: p[1], spatialReference: sr }), symbol: { type: 'simple-marker', color: [255, 214, 0], size: 9, outline: { color: [20, 20, 20], width: 1.2 } } }));
      if (i === 0 || i === P.length - 1 || P.length > 2) SEC.layer.add(new Graphic({ geometry: new Point({ x: p[0], y: p[1], spatialReference: sr }),
        symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: P.length >= 2 ? secLetter(i, P.length) : 'A', size: 13, material: { color: [255, 214, 0] }, halo: { color: [10, 18, 24, 0.95], size: 1.8 }, font: { weight: 'bold' } }],
          verticalOffset: { screenLength: 34, maxWorldLength: 1500, minWorldLength: 10 }, callout: { type: 'line', size: 1.2, color: [255, 214, 0, 0.9] } } }));
    });
  }
  function renderSecDraw() {
    const box = $('secDraw'); if (!box) return;
    box.innerHTML = '';
    if (!SEC.drawing) { box.hidden = true; return; }
    box.hidden = false;
    el('h4', null, box, t('sec.draw'));
    el('p', { class: 'mh' }, box, t('sec.hint'));
    if (SEC.pts.length) {
      const dl = el('dl', null, box);
      el('dt', null, dl, t('m.n')); el('dd', null, dl, String(SEC.pts.length));
      const L = secLength(SEC.pts); if (L > 0) { el('dt', null, dl, t('m.h2')); el('dd', null, dl, fmtLen(L)); }
      const hs = SEC.pts.filter((p) => p[2]).map((p) => p[2]); if (hs.length) { el('dt', null, dl, t('s.holes')); el('dd', null, dl, hs.join(', ')); }
    }
    const bt = el('div', { class: 'mb' }, box);
    const b = (k, fn, primary, dis) => { const x = el('button', { type: 'button', class: primary ? 'pri' : null, disabled: dis ? true : null }, bt, t(k)); x.addEventListener('click', fn); };
    b('sec.make', finishSection, true, SEC.pts.length < 2);
    if (SEC.pts.length) b('m.undo', () => { SEC.pts.pop(); drawSectionLine(); renderSecDraw(); });
    b('sec.cancel', () => { SEC.pts = []; toggleSection(false); });
  }
  function secFrame(P) {
    const lat0 = P.reduce((a, p) => a + p[1], 0) / P.length, la = lat0 * Math.PI / 180, lon0 = P[0][0];
    const kx = 111412.84 * Math.cos(la) - 93.5 * Math.cos(3 * la), ky = 111132.95 - 559.82 * Math.cos(2 * la);
    const toXY = (lon, lat) => [(lon - lon0) * kx, (lat - lat0) * ky], toLL = (x, y) => [lon0 + x / kx, lat0 + y / ky];
    const V = P.map((p) => toXY(p[0], p[1])), segs = []; let cum = 0;
    for (let i = 0; i < V.length - 1; i++) { const len = Math.hypot(V[i + 1][0] - V[i][0], V[i + 1][1] - V[i][1]); segs.push({ a: V[i], b: V[i + 1], len, c0: cum }); cum += len; }
    const project = (x, y) => {
      let best = null;
      segs.forEach((g) => {
        const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], l2 = dx * dx + dy * dy || 1;
        const tt = Math.max(0, Math.min(1, ((x - g.a[0]) * dx + (y - g.a[1]) * dy) / l2));
        const px = g.a[0] + tt * dx, py = g.a[1] + tt * dy, d = Math.hypot(x - px, y - py);
        if (!best || d < best.d) best = { d, s: g.c0 + tt * g.len, side: Math.sign(dx * (y - g.a[1]) - dy * (x - g.a[0])) };
      });
      return best;
    };
    const at = (s) => { let g = segs[segs.length - 1]; for (const q of segs) { if (s <= q.c0 + q.len) { g = q; break; } } const tt = g.len ? Math.max(0, Math.min(1, (s - g.c0) / g.len)) : 0; return [g.a[0] + tt * (g.b[0] - g.a[0]), g.a[1] + tt * (g.b[1] - g.a[1])]; };
    return { toXY, toLL, V, segs, L: cum, project, at };
  }
  const secLength = (P) => (P.length < 2 ? 0 : secFrame(P).L);
  async function loadFaults() {
    if (SEC.faults) return SEC.faults;
    try {
      const r = await OVL.fault.queryFeatures({ where: '1=1', returnGeometry: true, outSpatialReference: { wkid: 4326 }, outFields: [] });
      SEC.faults = r.features.map((f) => (f.geometry && f.geometry.paths) || []).flat();
    } catch (e) { SEC.faults = []; }
    return SEC.faults;
  }
  async function finishSection() {
    if (SEC.pts.length < 2 || SEC.busy) return;
    SEC.drawing = false; $('btnSec').setAttribute('aria-pressed', 'false'); $('view').style.cursor = ''; renderSecDraw();
    SEC.busy = true; openSectionPanel(); $('secBody').innerHTML = ''; el('div', { class: 'lgmsg sp-wait' }, $('secBody'), t('sec.busy'));
    try { SEC.data = await computeSection(SEC.pts); drawSectionWall(); renderSection(); }
    catch (e) { console.warn('section', e); $('secBody').innerHTML = ''; el('div', { class: 'lgmsg sp-wait' }, $('secBody'), t('sec.err', (e && e.message) || e)); }
    SEC.busy = false;
  }
  async function computeSection(P) {
    const F0 = secFrame(P), L = F0.L; if (!(L > 1)) throw new Error('length');
    const n = Math.min(900, Math.max(80, Math.ceil(L / 4)));
    const samples = [];
    for (let k = 0; k < n; k++) { const s = L * k / (n - 1), [x, y] = F0.at(s), [lon, lat] = F0.toLL(x, y); samples.push({ s, x, y, lon, lat, z: null }); }
    await BASE_EL.load();
    const r = await BASE_EL.queryElevation(new ESRI.Multipoint({ points: samples.map((q) => [q.lon, q.lat]), spatialReference: { wkid: 4326 } }), { demResolution: 'finest-contiguous', returnSampleInfo: false });
    r.geometry.points.forEach((q, k) => { samples[k].z = q[2]; });
    // Давхаргын загварыг (TIN) шугамын дагуу огтолно
    const seams = [];
    SEAM.models.forEach((M) => {
      const Q = M.pts.map((p) => F0.toXY(p.lon, p.lat)), runs = []; let cur = null;
      samples.forEach((q) => {
        let hit = null;
        for (const [a, b, c] of M.tris) {
          const [ax, ay] = Q[a], [bx, by] = Q[b], [cx, cy] = Q[c], D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
          const w1 = ((by - cy) * (q.x - cx) + (cx - bx) * (q.y - cy)) / D, w2 = ((cy - ay) * (q.x - cx) + (ax - cx) * (q.y - cy)) / D, w3 = 1 - w1 - w2;
          if (w1 >= -1e-9 && w2 >= -1e-9 && w3 >= -1e-9) { hit = { s: q.s, top: w1 * M.pts[a].top + w2 * M.pts[b].top + w3 * M.pts[c].top, bot: w1 * M.pts[a].bot + w2 * M.pts[b].bot + w3 * M.pts[c].bot }; break; }
        }
        if (hit) { if (!cur) runs.push((cur = [])); cur.push(hit); } else cur = null;
      });
      if (runs.length) seams.push({ s: M.s, runs });
    });
    // Цооногууд: шугам хүртэлх зай, зүсэлт дээрх байрлал
    const holes = [];
    HOLES.forEach((h) => {
      if (h.lon == null || h.gz == null) return;
      const pr = F0.project(...F0.toXY(h.lon, h.lat));
      if (pr.d > 1000) return;
      const depth = Math.max(h.drilled || 0, h.planned || 0, (() => { const Lg = LOG.by.get(h.hole); return Lg ? Math.max(0, ...LOG_COLS.map((c) => (Lg[c].length ? Lg[c][Lg[c].length - 1].t : 0))) : 0; })());
      const xz = (d) => { const e = endPoint(h, d); return [F0.project(...F0.toXY(e[0], e[1])).s, e[2] / EX]; };
      holes.push({ h, s: pr.s, d: pr.d, side: pr.side, depth, xz });
    });
    // Хагарлын огтлолцол
    const faults = [];
    (await loadFaults()).forEach((path) => {
      for (let i = 0; i < path.length - 1; i++) {
        const [px, py] = F0.toXY(path[i][0], path[i][1]), [qx, qy] = F0.toXY(path[i + 1][0], path[i + 1][1]);
        F0.segs.forEach((g) => {
          const rx = g.b[0] - g.a[0], ry = g.b[1] - g.a[1], sx = qx - px, sy = qy - py, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) return;
          const u = ((px - g.a[0]) * sy - (py - g.a[1]) * sx) / den, v = ((px - g.a[0]) * ry - (py - g.a[1]) * rx) / den;
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) faults.push(g.c0 + u * g.len);
        });
      }
    });
    const bends = F0.segs.slice(1).map((g) => g.c0);
    return { P: P.slice(), L, samples, seams, holes, faults: faults.sort((a, b) => a - b), bends, F0 };
  }
  function drawSectionWall() {
    const D = SEC.data; if (!D || !MAP) return;
    const { GraphicsLayer, Graphic, Mesh } = ESRI;
    if (!SEC.wall) { SEC.wall = new GraphicsLayer({ elevationInfo: { mode: 'absolute-height' } }); MAP.add(SEC.wall); }
    SEC.wall.removeAll();
    const zb = secRange(D).zBot, pos = [], faces = [];
    const zAt = (s) => { let best = D.samples[0]; D.samples.forEach((q) => { if (Math.abs(q.s - s) < Math.abs(best.s - s)) best = q; }); return best.z; };
    const stations = [0].concat(D.bends, [D.L]);
    stations.forEach((s) => { const [x, y] = D.F0.at(s), [lon, lat] = D.F0.toLL(x, y), [X, Y] = merc(lon, lat); pos.push(X, Y, (zAt(s) + 2) * EX, X, Y, zb * EX); });
    for (let i = 0; i < stations.length - 1; i++) { const t0 = 2 * i, b0 = t0 + 1, t1 = t0 + 2, b1 = t0 + 3; faces.push(t0, b0, t1, t1, b0, b1, t0, t1, b0, t1, b1, b0); }
    SEC.wall.add(new Graphic({ geometry: new Mesh({ spatialReference: { wkid: 3857 }, vertexAttributes: { position: new Float64Array(pos) }, components: [{ faces: new Uint32Array(faces), shading: 'flat' }] }),
      symbol: { type: 'mesh-3d', symbolLayers: [{ type: 'fill', material: { color: [255, 214, 0, 0.16], colorMixMode: 'replace' }, edges: { type: 'solid', color: [255, 214, 0, 0.85], size: 1 } }] } }));
  }
  function secRange(D) {
    const hs = D.holes.filter((o) => o.d <= SEC.buf);
    let zTop = -Infinity, zBot = Infinity;
    D.samples.forEach((q) => { if (q.z != null) { zTop = Math.max(zTop, q.z); zBot = Math.min(zBot, q.z); } });
    hs.forEach((o) => { zTop = Math.max(zTop, o.h.gz); zBot = Math.min(zBot, o.xz(o.depth)[1]); });
    D.seams.forEach((sm) => { if (!SEAM.on || SEAM.ex.has(sm.s)) return; sm.runs.forEach((r) => r.forEach((q) => { zBot = Math.min(zBot, q.bot); })); });
    if (!isFinite(zTop)) { zTop = 0; zBot = -100; }
    if (zTop - zBot < 50) zBot = zTop - 50;
    const pad = (zTop - zBot) * 0.04;
    return { zTop: zTop + pad + 10, zBot: zBot - pad };
  }
  const niceStep = (range, target) => { const raw = range / Math.max(1, target), p = Math.pow(10, Math.floor(Math.log10(raw))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p; return 10 * p; };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const S = (tag, attrs, parent, text) => { const n = document.createElementNS(SVGNS, tag); if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) n.setAttribute(k, attrs[k]); }); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  function secColumn() { return COLOR_BY !== 'status' && LOG.state === 'ok' ? COLOR_BY : 'status'; }
  // Зүсэлтийн SVG. opts: { W, availH, exp } — exp=true бол гарчиг, тайлбартай (татаж авах)
  function sectionSvg(opts) {
    const D = SEC.data, W = opts.W, exp = !!opts.exp;
    const head = exp ? 70 : 0, m = { l: 66, r: 30, t: head + 88, b: 44 };
    const { zTop, zBot } = secRange(D), plotW = Math.max(200, W - m.l - m.r), xs = plotW / D.L;
    let ve = SEC.ve === 'auto' ? null : +SEC.ve;
    if (!ve) { const fit = Math.max(60, (opts.availH || 300) - m.t - m.b) / ((zTop - zBot) * xs); ve = [50, 40, 25, 20, 15, 10, 8, 5, 4, 3, 2.5, 2, 1.5, 1].find((v) => v <= fit) || 1; }
    const zs = xs * ve, plotH = (zTop - zBot) * zs;
    const legH = exp ? 70 : 0, H = Math.ceil(m.t + plotH + m.b + legH);
    const X = (s) => m.l + s * xs, Z = (z) => m.t + (zTop - z) * zs;
    const svg = S('svg', { xmlns: SVGNS, width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'font-family': "Inter, 'Segoe UI', Arial, sans-serif", class: 'secsvg' });
    SEC.view = { X, Z, xs, zs, m, zTop, zBot, ve, W, H };
    S('rect', { width: W, height: H, fill: '#fff' }, svg);
    const defs = S('defs', null, svg), clip = S('clipPath', { id: 'secClip' }, defs); S('rect', { x: m.l, y: m.t, width: plotW, height: plotH }, clip);
    // Сүлжээ
    const g0 = S('g', { 'font-size': 11, fill: '#5b6670' }, svg);
    const zStep = niceStep(zTop - zBot, Math.max(3, plotH / 46)), sStep = niceStep(D.L, Math.max(3, plotW / 110));
    for (let z = Math.ceil(zBot / zStep) * zStep; z <= zTop; z += zStep) { S('line', { x1: m.l, x2: m.l + plotW, y1: Z(z), y2: Z(z), stroke: '#eef1f4' }, g0); S('text', { x: m.l - 7, y: Z(z) + 4, 'text-anchor': 'end' }, g0, nf0.format(z)); }
    for (let s = 0; s <= D.L + 1e-6; s += sStep) { S('line', { x1: X(s), x2: X(s), y1: m.t, y2: m.t + plotH, stroke: '#f1f3f6' }, g0); S('text', { x: X(s), y: m.t + plotH + 16, 'text-anchor': 'middle' }, g0, nf0.format(s)); }
    S('text', { x: m.l + plotW / 2, y: m.t + plotH + 34, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#33404a', 'font-weight': 600 }, g0, t('sec.axisX'));
    const ya = S('text', { x: 16, y: m.t + plotH / 2, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#33404a', 'font-weight': 600, transform: `rotate(-90 16 ${m.t + plotH / 2})` }, g0, t('sec.axisZ'));
    void ya;
    const gp = S('g', { 'clip-path': 'url(#secClip)' }, svg);
    // Газар доорх хэсэг
    const terr = D.samples.filter((q) => q.z != null);
    S('path', { d: 'M' + terr.map((q) => X(q.s).toFixed(1) + ',' + Z(q.z).toFixed(1)).join('L') + `L${X(D.L)},${m.t + plotH}L${X(0)},${m.t + plotH}Z`, fill: '#f5f0e6' }, gp);
    // Нүүрсний давхарга
    const seamsShown = [];
    D.seams.forEach((Sm) => {
      if (!SEAM.on || SEAM.ex.has(Sm.s)) return;
      const col = SEAM_COLOR[Sm.s] || '#9aa4ad'; seamsShown.push(Sm.s);
      Sm.runs.forEach((run) => {
        if (run.length < 2) return;
        const d = 'M' + run.map((q) => X(q.s).toFixed(1) + ',' + Z(q.top).toFixed(1)).join('L') + 'L' + run.slice().reverse().map((q) => X(q.s).toFixed(1) + ',' + Z(q.bot).toFixed(1)).join('L') + 'Z';
        S('path', { d, fill: col, 'fill-opacity': 0.9, stroke: '#1d262d', 'stroke-opacity': 0.45, 'stroke-width': 0.7, 'data-tip': t('sm.tipH', Sm.s) }, gp);
      });
      const big = Sm.runs.reduce((a, r) => (r.length > a.length ? r : a), []);
      if (big.length > 2 && (big[big.length - 1].s - big[0].s) * xs > 34) {
        const q = big[Math.floor(big.length / 2)], yy = (Z(q.top) + Z(q.bot)) / 2;
        S('text', { x: X(q.s), y: yy + 4, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#0c1820', stroke: '#fff', 'stroke-width': 2.4, 'paint-order': 'stroke', 'pointer-events': 'none' }, gp, Sm.s);
      }
    });
    // Хагарал
    D.faults.forEach((s) => {
      let zt = zTop; let best = Infinity; D.samples.forEach((q) => { if (Math.abs(q.s - s) < best && q.z != null) { best = Math.abs(q.s - s); zt = q.z; } });
      S('line', { x1: X(s), x2: X(s), y1: Z(zt), y2: m.t + plotH, stroke: '#e53935', 'stroke-width': 1.6, 'stroke-dasharray': '7 5', 'data-tip': t('sec.fault') }, gp);
      S('text', { x: X(s) + 4, y: Z(zt) + 14, 'font-size': 10.5, fill: '#c62828', 'font-weight': 700 }, gp, t('sec.fault'));
    });
    // Цооногууд
    const col = secColumn(), cw = Math.max(5, Math.min(12, plotW / 90));
    const hs = D.holes.filter((o) => o.d <= SEC.buf).sort((a, b) => a.s - b.s);
    hs.forEach((o) => {
      const h = o.h, Lg = LOG.by.get(h.hole), rows = col !== 'status' && Lg ? Lg[col] : [];
      const g = S('g', { class: 'shole', 'data-hole': h.hole }, gp);
      const top = o.xz(0), bot = o.xz(o.depth || 1);
      S('line', { x1: X(top[0]), y1: Z(top[1]), x2: X(bot[0]), y2: Z(bot[1]), stroke: '#8d99a4', 'stroke-width': 1, 'stroke-dasharray': '3 2' }, g);
      const tip0 = h.hole + ' · ' + t('sec.off', nf0.format(o.d));
      if (rows.length) {
        const reach = reachOf(h);
        rows.forEach((rw) => {
          const a = o.xz(rw.f), b = o.xz(rw.t), x = (X(a[0]) + X(b[0])) / 2, y0 = Z(a[1]), y1 = Z(b[1]);
          const below = col !== 'trig' && rw.f >= reach - 1e-6;
          S('rect', { x: (x - cw / 2).toFixed(1), y: y0.toFixed(1), width: cw, height: Math.max(0.6, y1 - y0).toFixed(1), fill: grpColor(col, rw.g), 'fill-opacity': below ? 0.4 : 1,
            'data-tip': tip0 + '\n' + (rw.c || '?') + (col !== 'zone' && lname(rw.g) ? ' — ' + lname(rw.g) : '') + ' · ' + fmt(rw.f) + '–' + fmt(rw.t) + ' ' + t('u.m') }, g);
        });
        S('rect', { x: X(top[0]) - cw / 2, y: Z(top[1]), width: cw, height: Math.max(1, Z(o.xz(rows[rows.length - 1].t)[1]) - Z(top[1])), fill: 'none', stroke: '#1d262d', 'stroke-width': 0.6, 'pointer-events': 'none' }, g);
      } else {
        const d = h.drilled || 0, p = h.planned || 0;
        if (d > 0) { const b2 = o.xz(d); S('line', { x1: X(top[0]), y1: Z(top[1]), x2: X(b2[0]), y2: Z(b2[1]), stroke: ST_COLOR[h.status], 'stroke-width': Math.max(3, cw * 0.6), 'data-tip': tip0 + '\n' + t('st.' + h.status) + ' · ' + fmt(d) + ' ' + t('u.m') }, g); }
        if (p > d) { const a2 = o.xz(d), b2 = o.xz(p); S('line', { x1: X(a2[0]), y1: Z(a2[1]), x2: X(b2[0]), y2: Z(b2[1]), stroke: '#b9c2ca', 'stroke-width': 2.4, 'data-tip': tip0 + '\n' + t('tip.plan') + ' ' + fmt(p, 0) + ' ' + t('u.m') }, g); }
      }
      S('circle', { cx: X(top[0]), cy: Z(top[1]), r: 4, fill: ST_COLOR[h.status], stroke: '#fff', 'stroke-width': 1.4, 'data-tip': tip0 }, g);
    });
    // Газрын гадаргын шугам
    S('path', { d: 'M' + terr.map((q) => X(q.s).toFixed(1) + ',' + Z(q.z).toFixed(1)).join('L'), fill: 'none', stroke: '#7a5a2b', 'stroke-width': 1.8, 'data-tip': t('sec.terrain') }, gp);
    // Цооногийн нэр (гадаргаас дээш, босоо)
    const gl = S('g', { 'font-size': 10.5, 'font-weight': 600, fill: '#0c2839' }, svg);
    let lastX = -1e9;
    hs.forEach((o) => {
      const top = o.xz(0), x = X(top[0]), y = Z(top[1]) - 8;
      if (x - lastX < 11) return; lastX = x;
      S('text', { x, y, transform: `rotate(-90 ${x} ${y})`, 'dominant-baseline': 'middle' }, gl, o.h.hole);
    });
    // A, A′ ба нугалаа
    const gt = S('g', { 'font-size': 14, 'font-weight': 800, fill: '#0c2839' }, svg);
    S('text', { x: X(0), y: head + 18, 'text-anchor': 'start' }, gt, 'A');
    S('text', { x: X(D.L), y: head + 18, 'text-anchor': 'end' }, gt, 'A′');
    D.bends.forEach((s, i) => { S('path', { d: `M${X(s) - 5},${head + 8}L${X(s) + 5},${head + 8}L${X(s)},${head + 16}Z`, fill: '#0c2839' }, gt); S('text', { x: X(s), y: head + 30, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 600 }, gt, String(i + 1)); S('line', { x1: X(s), x2: X(s), y1: m.t, y2: m.t + plotH, stroke: '#c9d2da', 'stroke-dasharray': '2 3' }, svg); });
    S('rect', { x: m.l, y: m.t, width: plotW, height: plotH, fill: 'none', stroke: '#8d99a4' }, svg);
    S('text', { x: m.l + plotW, y: m.t + plotH + 34, 'text-anchor': 'end', 'font-size': 11, fill: '#5b6670' }, svg, t('sec.scale', ve));
    if (exp) {
      S('text', { x: m.l, y: 26, 'font-size': 18, 'font-weight': 800, fill: '#0c2839' }, svg, t('sec.title', 'A–A′'));
      S('text', { x: m.l, y: 48, 'font-size': 12, fill: '#5b6670' }, svg, secMeta() + ' · ' + t('sec.date') + ' ' + new Date().toISOString().slice(0, 10) + ' · ' + t('sec.col', t('cb.' + col)));
      S('text', { x: W - m.r, y: 26, 'font-size': 12, 'text-anchor': 'end', fill: '#5b6670' }, svg, 'RegaPro · ' + t('crumb'));
      const gy = m.t + plotH + m.b + 12; let x = m.l;
      const item = (c, label, op) => { S('rect', { x, y: gy, width: 14, height: 12, fill: c, 'fill-opacity': op || 1, stroke: 'rgba(0,0,0,.35)' }, svg); const tx = S('text', { x: x + 19, y: gy + 10, 'font-size': 11, fill: '#33404a' }, svg, label); x += 26 + label.length * 6.3; if (x > W - 160) { x = m.l; } void tx; };
      seamsShown.forEach((s) => item(SEAM_COLOR[s], s));
      secLegendItems(col, hs).forEach(([c, l]) => item(c, l));
      S('text', { x: m.l, y: gy + 36, 'font-size': 10.5, fill: '#8a949d' }, svg, t('sec.note'));
    }
    return { svg, seamsShown, holes: hs, col };
  }
  function secLegendItems(col, hs) {
    if (col === 'status') return [...new Set(hs.map((o) => o.h.status))].map((k) => [ST_COLOR[k], t('st.' + k)]);
    const m = new Map();
    hs.forEach((o) => { const Lg = LOG.by.get(o.h.hole); (Lg ? Lg[col] : []).forEach((r) => m.set(r.g, (m.get(r.g) || 0) + r.t - r.f)); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g]) => [grpColor(col, g), (col === 'zone' ? grpName(col, g) : g + (lname(g) ? ' ' + lname(g) : ''))]);
  }
  function secMeta() {
    const D = SEC.data; if (!D) return '';
    return t('sec.meta', fmtLen(D.L), D.holes.filter((o) => o.d <= SEC.buf).length, SEC.buf);
  }
  function openSectionPanel() {
    const p = $('secPanel'); p.hidden = false;
    $('view').parentNode.classList.add('has-sec'); $('view').parentNode.style.setProperty('--sech', Math.round(SEC.h * 100) + '%');
    $('secBuf').value = String(SEC.buf); $('secVe').value = String(SEC.ve);
  }
  function closeSectionPanel(keepLine) {
    $('secPanel').hidden = true; $('view').parentNode.classList.remove('has-sec');
    SEC.data = null; if (SEC.wall) SEC.wall.removeAll();
    if (!keepLine) { SEC.pts = []; drawSectionLine(); }
  }
  function renderSection() {
    const D = SEC.data, body = $('secBody'); if (!D || !body) return;
    $('secTtl').textContent = t('sec.title', 'A–A′'); $('secMeta').textContent = secMeta();
    body.innerHTML = '';
    const r = sectionSvg({ W: Math.max(320, body.clientWidth - 2), availH: body.clientHeight - 4 });
    body.appendChild(r.svg);
    const lg = $('secLeg'); lg.innerHTML = '';
    if (!r.holes.length) el('span', { class: 'warn' }, lg, t('sec.noHoles'));
    r.seamsShown.forEach((s) => { const c = el('span', null, lg); el('i', { style: 'background:' + SEAM_COLOR[s] }, c); c.appendChild(document.createTextNode(s)); });
    if (r.seamsShown.length) el('span', { class: 'sep' }, lg);
    el('span', { class: 'cap' }, lg, t('sec.col', t('cb.' + r.col)));
    secLegendItems(r.col, r.holes).forEach(([c, l]) => { const x = el('span', null, lg); el('i', { style: 'background:' + c }, x); x.appendChild(document.createTextNode(l)); });
    if (D.faults.length) { const x = el('span', null, lg); el('i', { class: 'flt' }, x); x.appendChild(document.createTextNode(t('sec.fault'))); }
  }
  function secPointer(e) {
    const tip = $('secTip'), V = SEC.view, svg = e.currentTarget.querySelector('svg'); if (!V || !svg) return;
    const rc = svg.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
    if (x < V.m.l || y < V.m.t || x > V.W - V.m.r || y > V.H - V.m.b) { tip.hidden = true; return; }
    const s = (x - V.m.l) / V.xs, z = V.zTop - (y - V.m.t) / V.zs;
    const tg = e.target.closest && e.target.closest('[data-tip]');
    tip.innerHTML = '';
    if (tg) tg.getAttribute('data-tip').split('\n').forEach((ln, i) => el(i ? 'div' : 'b', null, tip, ln));
    el('div', { class: 'd' }, tip, t('sec.dist') + ' ' + nf0.format(s) + ' ' + t('u.m') + ' · ' + t('sec.elev') + ' ' + nf0.format(z) + ' ' + t('u.m'));
    tip.hidden = false;
    const pr = $('secPanel').getBoundingClientRect(), tw = tip.offsetWidth;
    tip.style.left = Math.min(e.clientX - pr.left + 14, pr.width - tw - 8) + 'px'; tip.style.top = Math.max(4, e.clientY - pr.top - tip.offsetHeight - 10) + 'px';
  }
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  function exportSection(fmtType) {
    if (!SEC.data) return;
    const keep = SEC.view, body = $('secBody');
    const r = sectionSvg({ W: 1600, availH: Math.max(520, body.clientHeight * 1600 / Math.max(320, body.clientWidth)), exp: true });
    SEC.view = keep;
    const xml = new XMLSerializer().serializeToString(r.svg), name = 'zuselt_' + new Date().toISOString().slice(0, 10);
    if (fmtType === 'svg') { saveBlob(new Blob([xml], { type: 'image/svg+xml' }), name + '.svg'); return; }
    const img = new Image();
    img.onload = () => {
      const sc = 2, cv = document.createElement('canvas'); cv.width = r.svg.getAttribute('width') * sc; cv.height = r.svg.getAttribute('height') * sc;
      const cx = cv.getContext('2d'); cx.scale(sc, sc); cx.drawImage(img, 0, 0);
      cv.toBlob((b) => saveBlob(b, name + '.png'), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }
  function wireSection() {
    $('btnSec').addEventListener('click', () => toggleSection());
    $('secClose').addEventListener('click', () => closeSectionPanel(false));
    $('secBuf').addEventListener('change', (e) => { SEC.buf = +e.target.value; store.set('secBuf', SEC.buf); renderSection(); });
    $('secVe').addEventListener('change', (e) => { SEC.ve = e.target.value; store.set('secVe', SEC.ve); renderSection(); });
    $('secPng').addEventListener('click', () => exportSection('png'));
    $('secSvg').addEventListener('click', () => exportSection('svg'));
    const body = $('secBody');
    body.addEventListener('mousemove', secPointer);
    body.addEventListener('mouseleave', () => { $('secTip').hidden = true; });
    body.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('[data-hole]'); if (g) select(g.getAttribute('data-hole'), false); });
    if (window.ResizeObserver) new ResizeObserver(debounce(() => { const sp = $('secPanel'); if (SEC.data && sp && !sp.hidden) renderSection(); }, 120)).observe(body);
    // Самбарын өндрийг чирж өөрчилнө
    const grip = $('secGrip'), sc = $('view').parentNode;
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      const rc = sc.getBoundingClientRect();
      const mv = (ev) => { SEC.h = Math.min(0.75, Math.max(0.25, (rc.bottom - ev.clientY) / rc.height)); sc.style.setProperty('--sech', Math.round(SEC.h * 100) + '%'); };
      const up = () => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); store.set('secH', SEC.h); };
      grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up);
    });
  }

  // Газрын зураг ба рельефийн удирдлага
  function renderSurface() {
    const g = $('bmGrid'); if (!g) return;
    g.innerHTML = '';
    BASEMAPS.forEach((id) => {
      const b = el('button', { type: 'button', class: 'bm bm-' + id, role: 'radio', 'aria-checked': String(id === SF.bm) }, g);
      el('i', null, b); el('span', null, b, t('bm.' + id));
      b.addEventListener('click', () => setBasemap(id));
    });
    const ex = $('exSeg'); ex.innerHTML = '';
    [1, 1.5, 2, 3].forEach((v) => { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(v === EX) }, ex, '×' + v); b.addEventListener('click', () => setExag(v)); });
    $('exNote').hidden = EX === 1; $('exNote').textContent = t('exag.note', EX);
    $('lyHs').checked = SF.hs; $('lyCt').checked = SF.ct; $('ctInt').value = String(SF.ctInt);
    $('ctMsg').textContent = SF.ct ? CT.msg : '';
    $('ctMsg').classList.toggle('busy', CT.busy);
  }
  // Хулганы доорх хэсгийн товч мэдээлэл
  function showTip(g, x, y) {
    const tip = $('tip3'); if (!tip) return;
    const a = g && g.attributes, h = a && BYH.get(a.hole);
    if (!h) { tip.hidden = true; return; }
    tip.innerHTML = '';
    el('b', null, tip, h.hole);
    const row = el('div', null, tip);
    if (a.g != null && a.f != null) {
      const col = LOG_COLS.find((c) => L_LOG[c] && L_LOG[c].visible) || COLOR_BY;
      el('i', { style: 'background:' + grpColor(col, a.g) }, row);
      const nm = col === 'zone' ? a.code + (a.g !== 'OT' && a.code.toUpperCase() === a.g ? ' — ' + grpName(col, a.g) : '')
        : (a.code || '?') + (lname(a.g) ? ' — ' + a.code.split('/').map((c) => lname(c) || c).join(' / ') : '');
      row.appendChild(document.createTextNode(nm));
      el('div', { class: 'd' }, tip, fmt(a.f) + '–' + fmt(a.t) + ' ' + t('u.m') + ' · ' + fmt(a.t - a.f) + ' ' + t('u.m') + (a.below ? ' · ' + t('tip.plan') : ''));
    } else {
      el('i', { style: 'background:' + ST_COLOR[h.status] }, row); row.appendChild(document.createTextNode(t('st.' + h.status)));
      const parts = []; if (h.drilled) parts.push(fmt(h.drilled) + ' ' + t('u.m') + ' ' + t('tip.drill')); if (h.planned) parts.push(fmt(h.planned, 0) + ' ' + t('u.m') + ' ' + t('tip.plan'));
      if (parts.length) el('div', { class: 'd' }, tip, parts.join(' · '));
    }
    placeTip(tip, x, y);
  }
  function placeTip(tip, x, y) {
    tip.hidden = false;
    const sc = tip.parentNode.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.min(x + 14, sc.width - tw - 8) + 'px'; tip.style.top = Math.max(8, y - th - 12) + 'px';
  }
  function showSeamTip(hit, x, y) {
    const tip = $('tip3'); if (!tip) return;
    const a = hit.graphic.attributes, M = SEAM.models.find((m) => m.s === a.seam);
    tip.innerHTML = '';
    el('b', null, tip, t('sm.tipH', a.seam));
    const row = el('div', null, tip); el('i', { style: 'background:' + SEAM_COLOR[a.seam] }, row);
    row.appendChild(document.createTextNode(t('sm.tip', a.n) + (M ? ' · ' + t('sm.thk', fmt(M.thkMed)) : '')));
    const z = hit.mapPoint && hit.mapPoint.z != null ? hit.mapPoint.z / EX : null;
    if (z != null && isFinite(z)) el('div', { class: 'd' }, tip, t('sm.elev', nf0.format(z)));
    placeTip(tip, x, y);
  }
  function debounce(fn, ms) { let tm = null; return (...a) => { clearTimeout(tm); tm = setTimeout(() => fn(...a), ms); }; }
  function visibleHoles() { return HOLES.filter((h) => !F.exSt.has(h.status)); }
  function applyFilter() {
    if (!L_COLLAR) return;
    const sts = ST_ORDER.filter((k) => !F.exSt.has(k));
    const w = sts.length ? "status IN ('" + sts.join("','") + "')" : '1=0';
    L_COLLAR.definitionExpression = w;
    L_TRACE.definitionExpression = w + ($('lyPlan').checked ? '' : " AND kind <> 'plan'");
    LOG_COLS.forEach((c) => {
      if (!L_LOG[c]) return;
      const ex = F.exG[c], st = LOG.stats[c];
      const show = st ? [...st.groups.keys()].filter((g) => !ex.has(g)) : [];
      L_LOG[c].definitionExpression = w + (ex.size ? (show.length ? " AND g IN ('" + show.map((g) => g.replace(/'/g, "''")).join("','") + "')" : ' AND 1=0') : '');
    });
  }
  // Бүх цооногийг багтаасан камер: төвөөс өнцгөөр, хүрээний өргөн ба гүнээр зай тооцно
  function frameAll(tilt) {
    const vh = visibleHoles().filter((h) => h.lon != null); if (!vh.length || !VIEW) return;
    const xs = vh.map((h) => h.lon), ys = vh.map((h) => h.lat);
    const cLon = (Math.min(...xs) + Math.max(...xs)) / 2, cLat = (Math.min(...ys) + Math.max(...ys)) / 2, kx = 111320 * Math.cos(cLat * Math.PI / 180);
    const W = Math.max((Math.max(...xs) - Math.min(...xs)) * kx, (Math.max(...ys) - Math.min(...ys)) * 111320, 600);
    const top = Math.max(...vh.map((h) => h.gz || 0)) * EX, bot = Math.min(...vh.map((h) => (h.gz || 0) - Math.max(h.drilled || 0, h.planned || 0))) * EX;
    const T = tilt == null ? 60 : tilt, H = T === 0 ? 0 : VIEW.camera.heading, cz = T > 70 ? (top + bot) / 2 : top - (top - bot) * 0.25;
    const D = Math.max(W * 1.35, T > 70 ? (top - bot) * 1.9 : 0), tr = T * Math.PI / 180, hr = H * Math.PI / 180;
    const dh = D * Math.sin(tr), dz = D * Math.cos(tr);
    const pos = { x: cLon - dh * Math.sin(hr) / kx, y: cLat - dh * Math.cos(hr) / 111320, z: cz + dz, spatialReference: { wkid: 4326 } };
    return VIEW.goTo({ position: pos, heading: H, tilt: T }, { duration: 1400 }).catch(() => {});
  }
  function flyTo(h) {
    if (!VIEW || h.lon == null) return;
    const { Point } = ESRI;
    const d = Math.max(h.drilled || 0, h.planned || 0, 150);
    const b = endPoint(h, d);
    VIEW.goTo({ target: [new Point({ x: h.lon, y: h.lat, z: h.gz * EX, spatialReference: { wkid: 4326 } }), new Point({ x: b[0], y: b[1], z: b[2], spatialReference: { wkid: 4326 } })], tilt: 72 }, { duration: 1500 }).catch(() => {});
  }
  function select(hole, fly) {
    SEL = hole && BYH.has(hole) ? hole : null;
    HL.forEach((x) => x.remove()); HL = [];
    const h = SEL && BYH.get(SEL);
    if (h && LV.c && h.oidC) {
      HL.push(LV.c.highlight([h.oidC])); if (h.oidT.length) HL.push(LV.t.highlight(h.oidT));
      const c = COLOR_BY; if (c !== 'status' && LV[c] && h.seg && h.seg[c] && h.seg[c].length) HL.push(LV[c].highlight(h.seg[c]));
    }
    renderCard(); renderList();
    history.replaceState(null, '', SEL ? '#' + SEL : location.pathname + location.search);
    if (h && fly) flyTo(h);
    if (SEL) { const b = document.querySelector('#hList button[aria-current=true]'); if (b) b.scrollIntoView({ block: 'nearest' }); }
  }

  /* ---------------- Хажуугийн хэсэг ---------------- */
  function renderStatus() {
    const box = $('stList'); box.innerHTML = '';
    const cnt = {}; HOLES.forEach((h) => { cnt[h.status] = (cnt[h.status] || 0) + 1; });
    ST_ORDER.filter((k) => cnt[k]).forEach((k) => {
      const lab = el('label', { class: 'chk' }, box);
      const cb = el('input', { type: 'checkbox' }, lab); cb.checked = !F.exSt.has(k);
      cb.addEventListener('change', () => { if (cb.checked) F.exSt.delete(k); else F.exSt.add(k); store.set('exSt', [...F.exSt]); applyFilter(); renderList(); });
      el('i', { style: 'background:' + ST_COLOR[k] }, lab); el('span', null, lab, t('st.' + k)); el('em', null, lab, String(cnt[k]));
    });
  }
  // Өнгөөр ялгах: горим сонгох товч ба тайлбар (бүлэг бүрийг асааж/унтраана)
  function renderLegend() {
    const seg = $('cbSeg'); if (!seg) return;
    seg.innerHTML = '';
    ['status'].concat(LOG_COLS).forEach((m) => {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(m === COLOR_BY), disabled: m !== 'status' && (LOG.state === 'none' || LOG.state === 'err') ? true : null }, seg);
      el('span', null, b, t('cb.' + m)); if (m !== 'status') el('small', null, b, t('cbs.' + m));
      b.addEventListener('click', () => setColorBy(m));
    });
    const box = $('lgBox'); box.innerHTML = '';
    if (COLOR_BY === 'status') {
      box.hidden = !(LOG.state === 'none' || LOG.state === 'err');
      if (!box.hidden) el('div', { class: 'lgmsg' }, box, LOG.state === 'none' ? t('lg.none') : t('lg.err', LOG.err));
      return;
    }
    box.hidden = false;
    if (LOG.state !== 'ok') {
      const m = el('div', { class: 'lgmsg' }, box);
      if (LOG.state === 'loading' || LOG.state === 'idle') el('span', { class: 'spin', 'aria-hidden': 'true' }, m);
      el('span', null, m, LOG.state === 'none' ? t('lg.none') : LOG.state === 'err' ? t('lg.err', LOG.err) : t('lg.loading'));
      return;
    }
    const col = COLOR_BY, st = LOG.stats[col]; if (!st) return;
    const ex = F.exG[col];
    let items = [...st.groups.entries()];
    if (col === 'zone') items.sort((a, b) => (Z_ORDER.indexOf(a[0]) + 1 || 99) - (Z_ORDER.indexOf(b[0]) + 1 || 99));
    else items.sort((a, b) => b[1] - a[1]);
    el('div', { class: 'lgsum' }, box, t('lg.holes', st.holes, fmt(st.len, 0)));
    const list = el('div', { class: 'lglist' }, box);
    items.forEach(([g, m]) => {
      const lab = el('label', { class: 'chk' }, list);
      const cb = el('input', { type: 'checkbox' }, lab); cb.checked = !ex.has(g);
      cb.addEventListener('change', () => { if (cb.checked) ex.delete(g); else ex.add(g); store.set('exG_' + col, [...ex]); applyFilter(); });
      const sw = el('i', { class: 'sw' }, lab); sw.style.background = grpColor(col, g);
      el('b', null, lab, col === 'zone' ? (g === 'OT' ? '—' : g) : g);
      el('span', null, lab, grpName(col, g));
      el('em', null, lab, fmt(m, 0) + ' ' + t('u.m'));
    });
    const tg = el('div', { class: 'lgtog' }, box);
    const all = el('button', { type: 'button' }, tg, ex.size ? t('lg.allOn') : t('lg.allOff'));
    all.addEventListener('click', () => { if (ex.size) ex.clear(); else items.forEach(([g]) => ex.add(g)); store.set('exG_' + col, [...ex]); applyFilter(); renderLegend(); });
    const nt = el('div', { class: 'lgnote' }, box);
    if (col !== 'trig') { const p = el('div', null, nt); el('i', { class: 'sw fade' }, p); p.appendChild(document.createTextNode(t('lg.fade'))); }
    const p2 = el('div', null, nt); el('i', { class: 'ln' }, p2); p2.appendChild(document.createTextNode(t('lg.thin')));
  }
  function renderList() {
    const box = $('hList'); box.innerHTML = '';
    const q = F.q.trim().toUpperCase();
    const list = visibleHoles().filter((h) => !q || h.hole.includes(q));
    const withLoc = list.filter((h) => h.lon != null), noLoc = list.filter((h) => h.lon == null);
    $('hCount').textContent = '· ' + withLoc.length;
    if (!list.length) { el('div', { class: 'noloc' }, box, t('s.none')); return; }
    ST_ORDER.forEach((k) => {
      const g = withLoc.filter((h) => h.status === k); if (!g.length) return;
      el('div', { class: 'grp' }, box, t('st.' + k) + ' · ' + g.length);
      g.forEach((h) => {
        const b = el('button', { type: 'button', 'aria-current': h.hole === SEL ? 'true' : null }, box);
        el('i', { style: 'background:' + ST_COLOR[h.status] }, b); el('b', null, b, h.hole);
        el('small', null, b, h.drilled ? fmt(h.drilled) + (h.planned ? ' / ' + fmt(h.planned, 0) : '') + ' ' + t('u.m') : (h.planned ? fmt(h.planned, 0) + ' ' + t('u.m') : ''));
        b.addEventListener('click', () => select(h.hole, true));
      });
    });
    if (noLoc.length) el('div', { class: 'noloc' }, box, t('s.noloc', noLoc.map((h) => h.hole).join(', ')));
  }
  function renderCard() {
    const c = $('card'); c.innerHTML = '';
    const h = SEL && BYH.get(SEL); c.hidden = !h; if (!h) return;
    const x = el('button', { type: 'button', class: 'x', 'aria-label': '×' }, c, '×'); x.addEventListener('click', () => select(null));
    const hd = el('h3', null, c); el('span', null, hd, h.hole);
    const st = el('div', { class: 'st' }, c); el('i', { style: 'background:' + ST_COLOR[h.status] }, st); st.appendChild(document.createTextNode(t('st.' + h.status)));
    const dl = el('dl', null, c);
    const row = (k, v) => { if (v == null || v === '') return; el('dt', null, dl, t(k)); el('dd', null, dl, v); };
    row('c.prog', t('pg.' + h.prog));
    row('c.planned', h.planned ? fmt(h.planned, 0) + ' ' + t('u.m') : null);
    row('c.drilled', h.drilled ? fmt(h.drilled) + ' ' + t('u.m') + (h.planned ? ' (' + Math.round(h.drilled / h.planned * 100) + '%)' : '') : null);
    const collarZ = h.z || h.gz;
    row('c.collar', collarZ ? fmt(collarZ) + ' ' + t('u.masl') : null);
    const dd = h.drilled || h.planned;
    row('c.bottom', collarZ && dd ? fmt(collarZ - dd * Math.abs(Math.sin(((h.dip != null && h.dip < 0) ? h.dip : -90) * Math.PI / 180))) + ' ' + t('u.masl') : null);
    row('c.dip', (h.dip != null ? h.dip : -90) + '° · ' + (h.az || 0) + '°');
    row('c.coord', h.lat != null ? h.lat.toFixed(5) + ', ' + h.lon.toFixed(5) : null);
    if (h.planned && h.drilled && (COLOR_BY === 'status' || LOG.state !== 'ok')) { const bar = el('div', { class: 'bar' }, c); const s = el('span', null, bar); s.style.width = Math.min(100, h.drilled / h.planned * 100) + '%'; s.style.background = ST_COLOR[h.status]; }
    if (COLOR_BY !== 'status' && LOG.state === 'ok') {
      // Гүнээр нь нимгэн багана (зүүнээс баруун тийш = дээрээс доош)
      const col = COLOR_BY, L = LOG.by.get(h.hole), rows = L ? L[col] : [];
      if (!rows.length) el('div', { class: 'lgno' }, c, t('c.noLog', t('cb.' + col)));
      else {
        const bottom = Math.max(rows[rows.length - 1].t, h.planned || 0, h.drilled || 0), reach = reachOf(h);
        el('div', { class: 'lgcap' }, c, t('c.log', t('cb.' + col)));
        const strip = el('div', { class: 'strip' }, c);
        rows.forEach((r) => { const s = el('span', null, strip); s.style.left = (r.f / bottom * 100) + '%'; s.style.width = Math.max(0.25, (r.t - r.f) / bottom * 100) + '%'; s.style.background = grpColor(col, r.g); s.title = (r.c || '?') + ' · ' + fmt(r.f) + '–' + fmt(r.t) + ' ' + t('u.m'); });
        if (col !== 'trig' && reach < bottom) { const fd = el('span', { class: 'fade' }, strip); fd.style.left = (reach / bottom * 100) + '%'; fd.style.width = ((bottom - reach) / bottom * 100) + '%'; }
        const ax = el('div', { class: 'sax' }, c); el('span', null, ax, '0'); if (col !== 'trig' && reach > 0 && reach < bottom) { const m = el('span', { class: 'mk' }, ax, fmt(reach, 0)); m.style.left = (reach / bottom * 100) + '%'; } el('span', null, ax, fmt(bottom, 0) + ' ' + t('u.m'));
        const tot = new Map(); rows.forEach((r) => tot.set(r.g, (tot.get(r.g) || 0) + r.t - r.f));
        const sum = [...tot.values()].reduce((a, b) => a + b, 0);
        const top = el('div', { class: 'lgtop' }, c);
        [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([g, m]) => { const sp = el('span', null, top); el('i', { style: 'background:' + grpColor(col, g) }, sp); sp.appendChild(document.createTextNode((col === 'zone' ? grpName(col, g) : g) + ' ' + Math.round(m / sum * 100) + '%')); });
      }
    }
    const sp = SEAM.state === 'ok' && SEAM.on ? (SEAM.picks.get(h.hole) || []) : [];
    if (sp.length) {
      el('div', { class: 'lgcap' }, c, t('c.seams'));
      const chips = el('div', { class: 'schips' }, c);
      sp.forEach((p) => { const ch = el('span', null, chips); el('i', { style: 'background:' + (SEAM_COLOR[p.s] || '#9aa4ad') }, ch); ch.appendChild(document.createTextNode(p.s.replace('?', '') + ' ' + fmt(p.f, 0) + '–' + fmt(p.t, 0))); });
    }
    el('a', { class: 'lnk', href: '../sample-log/#plan:' + encodeURIComponent(h.hole) }, c, t('c.open'));
  }
  function renderHeader() {
    const loc = HOLES.filter((h) => h.lon != null), dr = loc.filter((h) => h.drilled > 0);
    $('asof').textContent = HOLES.length ? t('asof', loc.length, dr.length, fmt(dr.reduce((a, h) => a + h.drilled, 0), 0)) : '';
  }
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    if (USER) $('userBtn').textContent = USER + ' · ' + t('signout');
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function renderAll() { applyI18n(); renderHeader(); renderSurface(); renderLegend(); renderSeams(); renderStatus(); renderList(); renderCard(); renderMeasure(); }
  function showMsg(s, spin) { const m = $('msg'); m.innerHTML = ''; if (!s) { m.style.display = 'none'; return; } m.style.display = 'flex'; if (spin) el('span', { class: 'spin', 'aria-hidden': 'true' }, m); el('span', null, m, s); }

  function wire() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); renderAll(); }));
    $('groundOp').addEventListener('input', (e) => { const v = +e.target.value; $('groundOut').textContent = v + '%'; if (MAP) MAP.ground.opacity = v / 100; store.set('groundOp', v); });
    $('lyLabels').addEventListener('change', (e) => { if (L_COLLAR) L_COLLAR.labelsVisible = e.target.checked; });
    $('lyHs').addEventListener('change', (e) => { SF.hs = e.target.checked; store.set('hs', SF.hs); if (HS) HS.visible = SF.hs; });
    $('lyCt').addEventListener('change', (e) => { SF.ct = e.target.checked; store.set('ct', SF.ct); buildContours(); });
    $('ctInt').addEventListener('change', (e) => { SF.ctInt = +e.target.value; store.set('ctInt', SF.ctInt); if (!SF.ct) { SF.ct = true; store.set('ct', true); } buildContours(); });
    $('btnMeas').addEventListener('click', () => toggleMeasure());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && M.on) toggleMeasure(false); if (e.key === 'Escape' && SEC.drawing) { SEC.pts = []; toggleSection(false); } if (e.key === 'Enter' && SEC.drawing && SEC.pts.length >= 2) finishSection(); });
    wireSection();
    // Хэсгүүдийг нээж/хааж байсныг санана
    document.querySelectorAll('details[data-k]').forEach((d) => {
      const v = store.get('open_' + d.dataset.k, null); if (v != null) d.open = !!v;
      d.addEventListener('toggle', () => store.set('open_' + d.dataset.k, d.open));
    });
    $('lyPlan').addEventListener('change', applyFilter);
    CONFIG.overlays.forEach((o) => $(o.chk).addEventListener('change', (e) => { if (OVL[o.id]) OVL[o.id].visible = e.target.checked; }));
    let tq = null; $('hSearch').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; renderList(); }, 120); });
    $('hSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = document.querySelector('#hList button'); if (b) b.click(); } });
    $('btnAll').addEventListener('click', () => { select(null); frameAll(); });
    $('btnTop').addEventListener('click', () => frameAll(0));
    $('btnSide').addEventListener('click', () => frameAll(82));
    window.addEventListener('hashchange', () => { const h = normHole(location.hash.slice(1)); if (h && h !== SEL) select(h, true); });
  }

  async function loadAll() {
    try {
      const [progs, daily] = await Promise.all([
        Promise.all(CONFIG.programs.map((pg) => queryAll(pg.url, { outFields: pg.fields, returnGeometry: true, returnZ: true, outSR: 4326 }).then((r) => [pg.id, r]).catch(() => [pg.id, []]))),
        queryAll(CONFIG.dailyUrl, { outFields: 'objectid,_date,CreationDate,drillholes,drillholes_other,total_depth_m,is_transport' }).catch(() => [])
      ]);
      const sets = {}; progs.forEach(([id, r]) => { sets[id] = r; });
      ingest(sets, daily);
      renderAll();
      showMsg(t('scene.loading'), true);
      let placed; PLACED = new Promise((r) => { placed = r; });
      loadLog();   // лог өгөгдөл зэрэг ачаална — 3D бэлэн болмогц өнгөлнө
      await buildScene();
      await placeHoles();
      placed();
      showMsg('');
      const want = normHole(location.hash.slice(1));
      if (want && BYH.has(want)) select(want, true); else frameAll();
    } catch (e) {
      showMsg(VIEW ? t('err.load', (e && e.message) || e) : t('err.scene', (e && e.message) || e));
    }
  }

  // AMD ачаалагч зарим хөтөч/өргөтгөлтэй үед script оруулах цэгээ алдаж «insertBefore of null» өгдөг —
  // тэр үед модулийн script-ийг head-д шууд нэмнэ (3D орчин олон модулийг сүүлд ачаалдаг)
  function patchLoader() {
    const r = window.require; if (!r || !r.injectUrl || r.injectUrl.__v3) return;
    const orig = r.injectUrl;
    const fixed = function (url, cb, owner) {
      try { return orig.apply(this, arguments); } catch (e) {
        const n = owner && owner.node;
        if (n && !n.parentNode) { (document.head || document.documentElement).appendChild(n); return n; }
        throw e;
      }
    };
    fixed.__v3 = true; r.injectUrl = fixed;
  }
  function boot() {
    applyI18n(); wire();
    if (typeof window.require !== 'function') { showMsg(t('err.lib')); return; }
    patchLoader();
    window.require([
      'esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal',
      'esri/Map', 'esri/views/SceneView', 'esri/layers/FeatureLayer', 'esri/Basemap', 'esri/layers/TileLayer', 'esri/layers/ElevationLayer', 'esri/Ground',
      'esri/Graphic', 'esri/geometry/Polyline', 'esri/geometry/Point', 'esri/geometry/Multipoint',
      'esri/layers/BaseElevationLayer', 'esri/layers/WebTileLayer', 'esri/layers/support/TileInfo', 'esri/layers/GraphicsLayer', 'esri/geometry/Polygon', 'esri/geometry/Mesh'
    ], (OAuthInfo, esriId, esriRequest, Portal, ...rest) => {
      ESRI = {};
      ['Map', 'SceneView', 'FeatureLayer', 'Basemap', 'TileLayer', 'ElevationLayer', 'Ground', 'Graphic', 'Polyline', 'Point', 'Multipoint',
        'BaseElevationLayer', 'WebTileLayer', 'TileInfo', 'GraphicsLayer', 'Polygon', 'Mesh'].forEach((n, i) => { ESRI[n] = rest[i]; });
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        // Лог өгөгдлийн Excel: байгууллагын хаалттай файл, нэрээр нь хайна (хамгийн сүүлд шинэчлэгдсэн)
        findLog: async (title) => {
          const d = (await esriRequest(sharing + '/rest/search', { query: { f: 'json', q: 'title:"' + title + '" AND type:"Microsoft Excel"', num: 20, sortField: 'modified', sortOrder: 'desc' }, responseType: 'json' })).data;
          return (d.results || []).find((it) => String(it.title || '').replace(/\.xlsx$/i, '').toLowerCase() === title.toLowerCase()) || null;
        },
        file: (it) => esriRequest(sharing + '/rest/content/items/' + it.id + '/data', { responseType: 'array-buffer' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('signout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
        }).catch(() => {});
        loadAll();
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return; showMsg(''); $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => showMsg(t('err.load', (e && e.message) || e)));
      });
    }, () => showMsg(t('err.lib')));
  }
  return { boot };
})();
