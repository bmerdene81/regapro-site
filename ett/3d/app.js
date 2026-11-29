/* =====================================================================
   RegaPro · ЭТТ Геотех — Цооногийн 3D орчин
   1-р алхам: газрын гадарга, хил, бүх цооногийн аман хэсэг ба гүн (төлвөөр)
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
    elevation: 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer',
    tubeWidth: 9, planWidth: 3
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
      'err.lib': 'Номын сан ачаалагдсангүй. Хуудсыг дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалагдсангүй: {0}', 'err.scene': '3D орчин нээгдсэнгүй: {0}. Төхөөрөмж эсвэл хөтөч WebGL дэмжихгүй байж магадгүй.'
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
      'err.lib': 'Library failed to load. Please reload the page.', 'err.load': 'Data failed to load: {0}', 'err.scene': 'The 3D scene could not open: {0}. The device or browser may not support WebGL.'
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

  let API = null, ESRI = null, HOLES = [], BYH = new Map(), USER = '';
  let VIEW = null, MAP = null, L_COLLAR = null, L_TRACE = null, OVL = {}, LV = {}, HL = [], SEL = null;
  const F = { q: '', exSt: new Set(store.get('exSt', [])) };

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

  /* ---------------- 3D орчин ---------------- */
  // Налуу цооногийн ёроолын байршил (одоогоор бүгд босоо)
  function endPoint(h, depth) {
    const dip = h.dip != null && h.dip < 0 && h.dip >= -90 ? h.dip : -90, az = (h.az || 0) * Math.PI / 180, di = dip * Math.PI / 180;
    const horiz = depth * Math.cos(di), dz = depth * Math.sin(di);
    const dE = horiz * Math.sin(az), dN = horiz * Math.cos(az);
    const lat = h.lat + dN / 111320, lon = h.lon + dE / (111320 * Math.cos(h.lat * Math.PI / 180));
    return [lon, lat, h.gz + dz];
  }
  const tube = (rgb, w, op) => ({ type: 'line-3d', symbolLayers: [{ type: 'path', profile: 'circle', width: w, height: w, cap: 'round', join: 'round', material: { color: rgb.concat([op == null ? 1 : op]) } }] });
  function buildScene() {
    const [Map, SceneView, FeatureLayer, Basemap, TileLayer, ElevationLayer, Ground, Graphic, Polyline, Point, Multipoint] = ESRI;
    MAP = new Map({
      basemap: new Basemap({ baseLayers: [new TileLayer({ url: CONFIG.imagery })] }),
      ground: new Ground({ layers: [new ElevationLayer({ url: CONFIG.elevation })] })
    });
    MAP.ground.navigationConstraint = { type: 'none' };
    MAP.ground.opacity = store.get('groundOp', 55) / 100;
    $('groundOp').value = Math.round(MAP.ground.opacity * 100); $('groundOut').textContent = $('groundOp').value + '%';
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
    const [, , FeatureLayer, , , , , Graphic, Polyline, Point, Multipoint] = ESRI;
    const loc = HOLES.filter((h) => h.lon != null);
    // Газрын гадаргын өндөр (аман хэсгийг гадарга дээр яг байрлуулна)
    try {
      const mp = new Multipoint({ points: loc.map((h) => [h.lon, h.lat]), spatialReference: { wkid: 4326 } });
      const r = await MAP.ground.queryElevation(mp, { returnSampleInfo: false });
      r.geometry.points.forEach((p, i) => { loc[i].gz = p[2]; });
    } catch (e) { /* */ }
    loc.forEach((h) => { if (h.gz == null) h.gz = h.z || 0; });
    let oid = 1;
    const collars = [], traces = [];
    loc.forEach((h) => {
      h.oidC = oid; collars.push(new Graphic({ geometry: new Point({ x: h.lon, y: h.lat, z: h.gz, spatialReference: { wkid: 4326 } }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'collar' } }));
      h.oidT = [];
      const d = h.drilled || 0, p = h.planned || 0;
      if (d > 0) { h.oidT.push(oid); traces.push(new Graphic({ geometry: new Polyline({ paths: [[[h.lon, h.lat, h.gz], endPoint(h, d)]], spatialReference: { wkid: 4326 }, hasZ: true }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'drill' } })); }
      if (p > d) {
        const a = d > 0 ? endPoint(h, d) : [h.lon, h.lat, h.gz];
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
      renderer: {
        type: 'unique-value', valueExpression: "IIf($feature.kind == 'plan', 'plan', $feature.status)",
        defaultSymbol: tube(hexRgb(ST_COLOR.other), CONFIG.tubeWidth),
        uniqueValueInfos: [{ value: 'plan', symbol: tube([200, 208, 214], CONFIG.planWidth, 0.75) }].concat(ST_ORDER.map((k) => ({ value: k, symbol: tube(hexRgb(ST_COLOR[k]), CONFIG.tubeWidth) })))
      }
    });
    MAP.addMany([L_TRACE, L_COLLAR]);
    [LV.c, LV.t] = await Promise.all([VIEW.whenLayerView(L_COLLAR), VIEW.whenLayerView(L_TRACE)]);
    applyFilter();
    VIEW.on('click', async (e) => {
      const r = await VIEW.hitTest(e, { include: [L_COLLAR, L_TRACE] });
      const g = r.results.find((x) => x.graphic && x.graphic.attributes && x.graphic.attributes.hole);
      if (g) select(g.graphic.attributes.hole, true); else select(null);
    });
    VIEW.on('pointer-move', debounce(async (e) => {
      const r = await VIEW.hitTest(e, { include: [L_COLLAR, L_TRACE] });
      $('view').style.cursor = r.results.some((x) => x.graphic && x.graphic.attributes && x.graphic.attributes.hole) ? 'pointer' : '';
    }, 40));
  }
  function debounce(fn, ms) { let tm = null; return (...a) => { clearTimeout(tm); tm = setTimeout(() => fn(...a), ms); }; }
  function visibleHoles() { return HOLES.filter((h) => !F.exSt.has(h.status)); }
  function applyFilter() {
    if (!L_COLLAR) return;
    const sts = ST_ORDER.filter((k) => !F.exSt.has(k));
    const w = sts.length ? "status IN ('" + sts.join("','") + "')" : '1=0';
    L_COLLAR.definitionExpression = w;
    L_TRACE.definitionExpression = w + ($('lyPlan').checked ? '' : " AND kind <> 'plan'");
  }
  // Бүх цооногийг багтаасан камер: төвөөс өнцгөөр, хүрээний өргөн ба гүнээр зай тооцно
  function frameAll(tilt) {
    const vh = visibleHoles().filter((h) => h.lon != null); if (!vh.length || !VIEW) return;
    const xs = vh.map((h) => h.lon), ys = vh.map((h) => h.lat);
    const cLon = (Math.min(...xs) + Math.max(...xs)) / 2, cLat = (Math.min(...ys) + Math.max(...ys)) / 2, kx = 111320 * Math.cos(cLat * Math.PI / 180);
    const W = Math.max((Math.max(...xs) - Math.min(...xs)) * kx, (Math.max(...ys) - Math.min(...ys)) * 111320, 600);
    const top = Math.max(...vh.map((h) => h.gz || 0)), bot = Math.min(...vh.map((h) => (h.gz || 0) - Math.max(h.drilled || 0, h.planned || 0)));
    const T = tilt == null ? 60 : tilt, H = T === 0 ? 0 : VIEW.camera.heading, cz = T > 70 ? (top + bot) / 2 : top - (top - bot) * 0.25;
    const D = Math.max(W * 1.35, T > 70 ? (top - bot) * 1.9 : 0), tr = T * Math.PI / 180, hr = H * Math.PI / 180;
    const dh = D * Math.sin(tr), dz = D * Math.cos(tr);
    const pos = { x: cLon - dh * Math.sin(hr) / kx, y: cLat - dh * Math.cos(hr) / 111320, z: cz + dz, spatialReference: { wkid: 4326 } };
    return VIEW.goTo({ position: pos, heading: H, tilt: T }, { duration: 1400 }).catch(() => {});
  }
  function flyTo(h) {
    if (!VIEW || h.lon == null) return;
    const [, , , , , , , , , Point] = ESRI;
    const d = Math.max(h.drilled || 0, h.planned || 0, 150);
    const b = endPoint(h, d);
    VIEW.goTo({ target: [new Point({ x: h.lon, y: h.lat, z: h.gz, spatialReference: { wkid: 4326 } }), new Point({ x: b[0], y: b[1], z: b[2], spatialReference: { wkid: 4326 } })], tilt: 72 }, { duration: 1500 }).catch(() => {});
  }
  function select(hole, fly) {
    SEL = hole && BYH.has(hole) ? hole : null;
    HL.forEach((x) => x.remove()); HL = [];
    const h = SEL && BYH.get(SEL);
    if (h && LV.c && h.oidC) { HL.push(LV.c.highlight([h.oidC])); if (h.oidT.length) HL.push(LV.t.highlight(h.oidT)); }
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
    if (h.planned && h.drilled) { const bar = el('div', { class: 'bar' }, c); const s = el('span', null, bar); s.style.width = Math.min(100, h.drilled / h.planned * 100) + '%'; s.style.background = ST_COLOR[h.status]; }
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
  function renderAll() { applyI18n(); renderHeader(); renderStatus(); renderList(); renderCard(); }
  function showMsg(s, spin) { const m = $('msg'); m.innerHTML = ''; if (!s) { m.style.display = 'none'; return; } m.style.display = 'flex'; if (spin) el('span', { class: 'spin', 'aria-hidden': 'true' }, m); el('span', null, m, s); }

  function wire() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); renderAll(); }));
    $('groundOp').addEventListener('input', (e) => { const v = +e.target.value; $('groundOut').textContent = v + '%'; if (MAP) MAP.ground.opacity = v / 100; store.set('groundOp', v); });
    $('lyLabels').addEventListener('change', (e) => { if (L_COLLAR) L_COLLAR.labelsVisible = e.target.checked; });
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
      await buildScene();
      await placeHoles();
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
      'esri/Graphic', 'esri/geometry/Polyline', 'esri/geometry/Point', 'esri/geometry/Multipoint'
    ], (OAuthInfo, esriId, esriRequest, Portal, ...rest) => {
      ESRI = rest;
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = { query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data) };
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
