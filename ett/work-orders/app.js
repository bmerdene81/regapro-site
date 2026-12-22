/* =====================================================================
   RegaPro · ЭТТ · Захиалгын хуудас (лабын шинжилгээний захиалга)
   1. Өмнөх захиалга   — «Захиалгын хуудас» хүснэгт (лабын захиалга, хийгдсэн тэмдэг), шалгуураар
   2. Захиалга бэлдэх  — «Чулуулгийн дээжлэлт»-ийн дээжээс дүрмээр санал болгох, Excel (лабын загвар)
   3. Дүрэм ба зарчим
   Өгөгдлийг нэвтэрсний дараа хөтөч дотор уншина — репод бодит өгөгдөл байхгүй.
   Англи бичвэр: en.js (Монгол бичвэр = түлхүүр).
   ===================================================================== */
(function () {
  'use strict';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    svc: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/service_e2a62e28a59f48c0a380402e682d994d/FeatureServer',
    wo: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/Work_order/FeatureServer/0'
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dr_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dr_' + k, JSON.stringify(v)); } catch (e) { /* хаалттай */ } }
  };
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  const EN = window.WO_EN || {}, MISS = new Set();
  function $t(s) { if (LANG !== 'en' || s == null) return s; const v = EN[s]; if (v == null) { MISS.add(s); return s; } return v; }
  const $f = (s, ...a) => $t(s).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  // [MN, EN] хос — хэлээр нь буцаана
  const bi = (o) => new Proxy(o, { get: (x, k) => { const v = x[k]; return Array.isArray(v) ? v[LANG === 'en' ? 1 : 0] : v; } });
  const nm$ = (o) => Object.defineProperty(o, 'n', { get() { return LANG === 'en' ? o.en : o.mn; }, enumerable: true });

  /* ---------- тогтмол ---------- */
  /* i18n:off */
  const T = [
    { k: 'prep', mn: 'Бэлтгэл', en: 'Prep', x: 'Prep', c: '#8a5cd1' }, { k: 'mc', mn: 'Чийг', en: 'Moisture', x: 'Moist', c: '#2a7fd4' }, { k: 'dens', mn: 'Нягт', en: 'Density', x: 'Density', c: '#5aa9e6' },
    { k: 'sg', mn: 'Хувийн жин', en: 'SG', x: 'SG', c: '#7fc4c9' }, { k: 'ucs', mn: 'Нэг тэнх. б.б.', en: 'UCS', x: 'UCS', c: '#f2b134' }, { k: 'bts', mn: 'Суналт б.б.', en: 'BTS', x: 'Tensile', c: '#e07b24' },
    { k: 'tri', mn: 'Гурван тэнх. б.б.', en: 'Triaxial', x: 'Triaxial', c: '#b5532a' }, { k: 'dsh', mn: 'Шилжилт б.б.', en: 'Shear', x: 'Shear', c: '#8c6d3f' }, { k: 'slk', mn: 'У. задрах тэсвэр', en: 'Slake', x: 'Slake Dur.', c: '#1f9e74' }, { k: 'msn', mn: 'Ч. мэдрэмтгий', en: 'Moist. sens.', x: 'Moist. Sens.', c: '#7a6fd6' }].map(nm$);
  // «Захиалгын хуудас» хүснэгтийн багана; хийгдсэн = Done_<багана>
  const WOF = { prep: 'Prep', mc: 'Moist', dens: 'Density', sg: 'SG', ucs: 'UCS', bts: 'Tensile', tri: 'Triaxial', dsh: 'Shear', slk: 'Slake_Dur', msn: 'Moist_sens' };
  const TK = T.map((t) => t.k), TC = Object.fromEntries(T.map((t) => [t.k, t.c]));
  const BASE = ['prep', 'mc', 'dens', 'sg'];
  const PKG = { U: nm$({ c: '#f2b134', mn: 'UCS+BTS', en: 'UCS+BTS' }), T: nm$({ c: '#b5532a', mn: 'Гурван тэнх. б.б.', en: 'Triaxial' }), S: nm$({ c: '#8c6d3f', mn: 'Шилжилт б.б.', en: 'Shear' }), L: nm$({ c: '#1f9e74', mn: 'У. задрах тэсвэр', en: 'Slake' }) };
  const LC = { SS: '#f6e7a8', ST: '#cfd8b0', GV: '#f2c894', MS: '#b9c3cc', CO: '#3a3a3a', ZM: '#7c7468', CG: '#e8b27c', XT: '#d9c7a6', ZT: '#9a8f80', ZC: '#6d665c', TF: '#d8c3e8', EW: '#e3d3b5', WE: '#e8dcc6', BMS: '#8f9aa5', AND: '#c9a3a3', XM: '#a99f92', XS: '#cbbf9f', XC: '#5d5a55', CS: '#c8b9a6', BR: '#b7a7a0', FB: '#a3908a' };
  const DARK = new Set(['CO', 'ZM', 'ZC', 'XC', 'BMS']);
  const LN = bi({ SS: ['Элсэн чулуу', 'Sandstone'], ST: ['Алевролит', 'Siltstone'], GV: ['Гравелит', 'Gravelstone'], MS: ['Аргиллит', 'Mudstone'], CO: ['Нүүрс', 'Coal'], CG: ['Конгломерат', 'Conglomerate'],
    ZM: ['Нүүрслэг аргиллит', 'Coaly mudstone'], ZT: ['Нүүрслэг алевролит', 'Coaly siltstone'], ZC: ['Нүүрслэг шаварлаг чулуу', 'Coaly claystone'], TF: ['Туф', 'Tuff'], BMS: ['Хар аргиллит', 'Black mudstone'], CS: ['Шаварлаг чулуу', 'Claystone'],
    BR: ['Брекчи', 'Breccia'], FB: ['Хагарлын брекчи', 'Fault breccia'], AND: ['Андезит', 'Andesite'], XM: ['Нүүрсжсэн аргиллит', 'Carbonaceous mudstone'], XT: ['Нүүрсжсэн алевролит', 'Carbonaceous siltstone'],
    XS: ['Нүүрсжсэн элсэн чулуу', 'Carbonaceous sandstone'], XC: ['Нүүрсжсэн шаварлаг чулуу', 'Carbonaceous claystone'], WE: ['Өгөршсөн нүүрс', 'Weathered coal'], EW: ['Исэлдсэн нүүрс', 'Oxidised coal'] });
  const CMN = bi({ '1 piece solid': ['1 бүтэн', '1 piece solid'], '1 piece fractured': ['1 ан цавтай', '1 piece fractured'], '2 pieces solid': ['2 бүтэн', '2 pieces solid'], '2 pieces fractured': ['2 ан цавтай', '2 pieces fractured'], '3 pieces solid': ['3 бүтэн', '3 pieces solid'], '3 pieces fractured': ['3 ан цавтай', '3 pieces fractured'], 'broken pieces': ['Хагархай', 'Broken pieces'] });
  const ZC = { Cover: '#a5835a', OB: '#3a86d4', MR: '#ef7d2d', IR: '#16a085', CO: '#f2c230', IF: '#f08cb4', MF: '#2e8b3a', IB: '#7b61d9' };
  const ZN = bi({ Cover: ['Хучаас', 'Cover'], OB: ['Дээд хучаас (эхний давхаргаас дээш)', 'Overburden (above the first seam)'], MR: ['Үндсэн дээвэр', 'Main roof'], IR: ['Шууд дээвэр', 'Immediate roof'], CO: ['Нүүрсний давхарга', 'Coal seam'], IF: ['Шууд ул', 'Immediate floor'], MF: ['Үндсэн ул', 'Main floor'], IB: ['Давхарга хоорондын завсар', 'Interburden'] });
  const WTH = bi({ E: ['хүчтэй өгөршсөн', 'extremely weathered'], D: ['тодорхой хэмжээгээр өгөршсөн', 'distinctly weathered'], S: ['бага зэрэг өгөршсөн', 'slightly weathered'], W: ['өгөршсөн', 'weathered'], F: ['өгөршөөгүй', 'fresh'] });
  /* i18n:on */
  const zoneTag = (z) => z ? '<span class="ztag" style="background:' + (ZC[z] || '#9aa4ad') + ';color:' + (z === 'CO' || z === 'IF' ? '#3d2a00' : '#fff') + '">' + esc(z) + '</span>' : '<span class="sm">–</span>';
  const RC = ['#c9d6e3', '#9fb9d4', '#6f97c2', '#4479b0', '#245d99', '#173f6e', '#0e2a4c'];
  const DEF = { baseTarget: 70, countTri: true, split: 300, rateS: 65, rateD: 88, rateV: 88, triS: 22, triD: 12, triMin: 0.40, triN: 3, triLen: 125, triFrac: true, triLith: 'SS ST GV MS', ucsMin: 0.20, excl: 'ZM CG TF ZT ZC', dshPer: 1, dshLith: 'SS ST GV CO MS', msPct: 80, stStep: 0, slkZones: 'IR IF MR MF', zonePct: 100, zIR: 4.5, zMR: 5, zIF: 4.5, zMF: 5, seamGap: 3, pS: '2.0, 3.5, 7.0', pD: '3.5, 7.0, 14.0', split2: 600, pV: '4.5, 9.0, 18.0' };
  let R = Object.assign({}, DEF);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n, d = 0) => (n == null || !isFinite(n)) ? '–' : Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const lc = (l) => LC[l] || '#d5d9de';
  const lithTag = (l) => '<span class="lith" style="background:' + lc(l) + ';color:' + (DARK.has(l) ? '#fff' : '#333') + '">' + esc(l || '–') + '</span>';
  const list = (s) => String(s || '').toUpperCase().split(/[\s,;]+/).filter(Boolean);
  const condKey = (c) => String(c || '').trim().toLowerCase();
  const condMn = (c) => CMN[condKey(c)] || (c ? c : '–');
  const pieces = (c) => { const k = condKey(c); if (!k) return ''; if (/broken/.test(k)) return 'B'; const m = /^(\d)/.exec(k); return m ? m[1] : ''; };
  const isOne = (c) => condKey(c) === '1 piece solid';
  const isBroken = (c) => /broken/.test(condKey(c));
  const isSolidish = (c) => /solid/.test(condKey(c)) || condKey(c) === '1 piece fractured';
  // Гурван тэнх. б.б.: 1 туршилтад triN дээж × triLen мм зүснэ (3 × 125 = 375 мм) + зүсэлтийн илүү → 1 бүтэн, ≥ triMin (40 см).
  // 1 ан цавтайг зөвхөн зайлшгүй үед (бүлэгт 1 бүтэн дээж байхгүй): ан цав хаана ч байсан 3 × 125 мм гарах урт = 40 + 12.5 = 52.5 см.
  const isFrac1 = (c) => condKey(c) === '1 piece fractured';
  const triMm = () => Math.max(Math.round(R.triMin * 1000), R.triN * R.triLen), triFracMm = () => triMm() + R.triLen;
  const cmTxt = (mm) => fmt(mm / 10, mm % 10 ? 1 : 0);
  function triFit(s) {
    const mm = s.thk == null ? null : Math.round(s.thk * 1000);
    if (!s.cond) return 'nocond';
    const one = isOne(s.cond), fr = isFrac1(s.cond);
    if (!one && !fr) return 'broken';
    if (mm == null || mm < (one ? triMm() : triFracMm())) return one ? 'short' : 'fshort';
    if (!list(R.triLith).includes(String(s.lith || '').toUpperCase())) return 'lith';
    return one ? 'ok' : 'frac';
  }
  const TRI_BAD = ['short', 'fshort', 'broken'];   // бүтэн биш / богино (өмнөх захиалгыг шалгахад)
  function triMsg(s, f) {
    const mm = s.thk == null ? null : Math.round(s.thk * 1000);
    switch (f || triFit(s)) {
      case 'frac': return $f('1 ан цавтай — зөвхөн зайлшгүй үед; ан цав {0} × {1} мм-ийн зүсэлтэд саад болохгүйг зургаас шалгана', R.triN, R.triLen);
      case 'lith': return $f('{0} литологи гурван тэнхлэгийн жагсаалтад ({1}) байхгүй', s.lith || '?', list(R.triLith).join(', '));
      case 'nocond': return $t('бүтэн эсэх тодорхойгүй — зургаас шалгана');
      case 'short': return mm == null ? $t('урт тодорхойгүй') : $f('{0} см < {1} см ({2} × {3} мм + зүсэлт)', cmTxt(mm), cmTxt(triMm()), R.triN, R.triLen);
      case 'fshort': return mm == null ? $t('урт тодорхойгүй') : $f('1 ан цавтай, {0} см < {1} см — ан цав зүсэлтэд саад болно', cmTxt(mm), cmTxt(triFracMm()));
      case 'broken': return $f('{0} — 1 бүтэн биш', condMn(s.cond));
    }
    return '';
  }
  const triMark = (s, set) => { if (!(set || s.tests).has('tri')) return ''; const f = triFit(s); return f === 'ok' ? '' : '<span class="trw' + (f === 'frac' ? ' fr' : '') + '" title="' + esc($t('Гурван тэнх. б.б.') + ': ' + triMsg(s, f)) + '">⚠</span>'; };
  const triNote = (o, set) => { if (!set || !set.has('tri')) return ''; const f = triFit(o); return f === 'ok' ? '' : '<div class="sp-why sp-warn' + (f === 'frac' ? ' fr' : '') + '"><b>⚠ ' + $t('Гурван тэнх. б.б.') + ':</b> ' + esc(triMsg(o, f)) + '</div>'; };
  function triWarn(arr) {
    const bad = arr.filter((s) => s.tests.has('tri') && triFit(s) !== 'ok');
    if (bad.length === 1) toast('⚠ ' + bad[0].sid.replace(/^.*-GT-?/i, '') + ' · ' + $t('Гурван тэнх. б.б.') + ': ' + triMsg(bad[0]));
    else if (bad.length) toast($f('⚠ {0} дээж гурван тэнхлэгт тохирохгүй — ⚠ тэмдэгтэй мөрийг шалгана', bad.length));
    return bad.length;
  }
  const maskToSet = (m) => new Set(TK.filter((k, i) => m & (1 << i)));
  const pkgOf = (set) => (set.has('ucs') || set.has('bts') ? 'U' : '') + (set.has('tri') ? 'T' : '') + (set.has('dsh') ? 'S' : '') + (set.has('slk') ? 'L' : '');
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600); }

  /* ---------- өгөгдөл: «Захиалгын хуудас» хүснэгт + «Чулуулгийн дээжлэлт» ---------- */
  let API = null, USER = '', WO = [], LOADED = false;
  // ETT.bySid: Sample ID → { oid, hole, sid, f, t, thk, lith, cond, r, wth, zone }; ETT.holes: [{ h, samples, last, wo }]
  const ETT = { bySid: new Map(), holes: [] };
  const ATT = new Map(), ATT_WAIT = new Map(), BLOBS = new Map();   // зураг: objectid → [{ url }]
  const normSid = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/_GT_/, '-GT-');
  const UNIT = { OV: 'OB', MR: 'MR', IR: 'IR', CO: 'CO', IF: 'IF', MF: 'MF', IB: 'IB' };
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map((x) => String(x).trim().toUpperCase().replace(/-/g, '_')));
  const holeLbl = (h) => String(h || '').replace(/^Бусад/, $t('Бусад'));
  const bandF = (f) => (f == null || f < R.split ? 0 : R.split2 > R.split && f >= R.split2 ? 2 : 1);
  const bandLbl = (b) => (b === 0 ? '0–' + R.split + $t(' м') : b === 1 ? (R.split2 > R.split ? R.split + '–' + R.split2 + $t(' м') : R.split + $t(' м-ээс доош')) : R.split2 + $t(' м-ээс доош'));
  const holeOf = (sid) => String(sid || '').replace(/(-GT)?[-_]?\d{3}[A-Z]?$/i, '');
  // Бүс: давхарга (нүүрс)-аас дээш IR → MR, доош IF → MF, бусад нь OB / IB. Бүс мэдэгдэхгүй дээжинд нүүрсний (CO) дээжээс тооцоолно.
  function inferZones(ss, seams) {
    const by = ss.filter((s) => s.f != null).slice().sort((a, b) => a.f - b.f);
    if (!seams) { seams = []; by.forEach((s) => { if (s.lith !== 'CO') return; const e = s.t != null ? s.t : s.f, last = seams[seams.length - 1]; if (last && s.f - last.b <= R.seamGap) last.b = Math.max(last.b, e); else seams.push({ a: s.f, b: e }); }); }
    ss.forEach((s) => {
      if (s.zone && !s.zoneInf) return; let z = '';
      if (s.f == null) z = ''; else if (s.lith === 'CO') z = 'CO';
      else if (seams.length) {
        const t = s.t != null ? s.t : s.f;
        const ov = seams.find((m) => s.f < m.b && t > m.a);
        if (ov) z = s.f >= ov.a && t <= ov.b ? 'CO' : s.f < ov.a ? 'IR' : 'IF';
        else {
          const below = seams.find((m) => m.a >= t), above = seams.filter((m) => m.b <= s.f).pop();
          const dr = below ? below.a - t : 1e9, df = above ? s.f - above.b : 1e9;
          const roof = dr <= R.zIR ? 'IR' : dr <= R.zIR + R.zMR ? 'MR' : '', floor = df <= R.zIF ? 'IF' : df <= R.zIF + R.zMF ? 'MF' : '';
          z = roof && floor ? (dr <= df ? roof : floor) : roof || floor || (above ? 'IB' : 'OB');
        }
      }
      s.zone = z; s.zoneInf = true;
    });
  }
  const isBase = (set) => set.has('ucs') || (R.countTri && set.has('tri'));
  function sheetStats(rows, key) {
    key = key || 'o';
    const N = rows.length, zset = new Set(list(R.slkZones)), st = { N, tested: 0, base: 0, cnt: {}, ms: 0, msS: 0, zN: 0, zS: 0, tests: 0, done: 0, nB: [0, 0, 0], bB: [0, 0, 0], dmin: null, dmax: null };
    TK.forEach((k) => (st.cnt[k] = 0));
    rows.forEach((r) => {
      const o = r[key]; if (o.size) st.tested++; const b = isBase(o); if (b) st.base++;
      o.forEach((k) => st.cnt[k]++); st.tests += o.size; if (r.d) st.done += [...o].filter((k) => r.d.has(k)).length;
      if (r.lith === 'MS') { st.ms++; if (o.has('slk')) st.msS++; }
      if (zset.has(r.zone)) { st.zN++; if (o.has('slk')) st.zS++; }
      if (r.f != null) { const bi = bandF(r.f); st.nB[bi]++; if (b) st.bB[bi]++; if (st.dmin == null || r.f < st.dmin) st.dmin = r.f; }
      if (r.t != null && (st.dmax == null || r.t > st.dmax)) st.dmax = r.t;
    });
    st.pBand = st.nB.map((n, i) => (n ? pct(st.bB[i], n) : null)); st.pS = st.pBand[0]; st.pD = st.nB[1] + st.nB[2] ? pct(st.bB[1] + st.bB[2], st.nB[1] + st.nB[2]) : null; st.pB = pct(st.base, N);
    return st;
  }

  /* ---------- төлөв ---------- */
  const S = { tab: 'past', past: '', src: '', gen: false, hole: '', samples: [], L: null, curves: null, cur: null, filt: 'all', grp: '', q: '', checked: new Set(), prep: '', rev: '', srcNote: () => '', dirty: false };

  function mk(o) { return Object.assign({ hole: '', sid: '', f: null, t: null, thk: null, lith: '', cond: '', r: null, photo: null, wth: '', lab: '', com: '', prev: null, zone: '', zoneInf: false, tests: new Set(), auto: true, why: [], cp: '', ns: '', oid: null }, o); }
  // «Чулуулгийн дээжлэлт»-ийн мэдээллээр (төлөв, хатуулаг, өгөршил, бүс, зураг) дээжийг баяжуулна
  const ettOf = (sid) => ETT.bySid.get(normSid(sid)) || null;
  function enrich(o) {
    const e = ettOf(o.sid); if (!e) return o;
    o.oid = e.oid;
    if (!o.cond && e.cond) o.cond = e.cond;
    if (o.r == null && e.r != null) o.r = e.r;
    if (!o.wth && e.wth) o.wth = e.wth;
    if (e.zone && (!o.zone || o.zoneInf)) { o.zone = e.zone; o.zoneInf = false; }
    if (!o.lith && e.lith) o.lith = e.lith;
    if (o.f == null && e.f != null) { o.f = e.f; o.t = e.t; }
    if (o.thk == null && e.thk != null) o.thk = e.thk;
    return o;
  }
  // true — зурагтай, false — зураггүй / олдоогүй, null — хараахан мэдэгдэхгүй
  const photoOf = (s) => (s.oid == null ? false : ATT.has(s.oid) ? ATT.get(s.oid).length > 0 : null);
  function attFor(ids) {
    ids = [...new Set(ids)].filter((x) => x != null && !ATT.has(x));
    const todo = ids.filter((x) => !ATT_WAIT.has(x));
    for (let i = 0; i < todo.length; i += 250) { const b = todo.slice(i, i + 250), p = attBatch(b); b.forEach((id) => ATT_WAIT.set(id, p)); }
    return Promise.all([...new Set(ids.map((x) => ATT_WAIT.get(x)).filter(Boolean))]);
  }
  async function attBatch(b) {
    for (let k = 0; k < 3; k++) {
      try {
        const d = await API.get(CONFIG.svc + '/1/queryAttachments', { objectIds: b.join(','), returnMetadata: false });
        if (d && d.error) throw new Error(d.error.message || 'att');
        const seen = new Set();
        (d.attachmentGroups || []).forEach((g) => {
          seen.add(g.parentObjectId);
          ATT.set(g.parentObjectId, (g.attachmentInfos || []).filter((a) => /^image\//i.test(a.contentType || 'image/')).map((a) => ({ id: a.id, url: CONFIG.svc + '/1/' + g.parentObjectId + '/attachments/' + a.id })));
        });
        b.forEach((id) => { if (!seen.has(id)) ATT.set(id, []); ATT_WAIT.delete(id); });
        return;
      } catch (e) { await new Promise((r) => setTimeout(r, 700 * (k + 1))); }
    }
    b.forEach((id) => ATT_WAIT.delete(id));   // уншиж чадаагүй — «зураггүй» гэж харуулахгүй
  }
  function needPhotos(ss) {
    const set = () => ss.forEach((s) => (s.photo = photoOf(s)));
    set();
    if (!ss.some((s) => s.photo === null)) return;
    attFor(ss.map((s) => s.oid)).then(() => { set(); if (S.tab === 'make' && S.samples === ss && $('tw')) refreshAfterEdit(); });
  }
  function defaultSrc() {
    const h = ETT.holes.find((x) => !x.wo) || ETT.holes[0];
    return h ? 'ett:' + h.h : WO.length ? 'wo:' + WO[0].name : '';
  }
  function loadSource(src, gen) {
    S.src = src || ''; S.gen = false; S.cur = null; S.checked.clear(); S.L = null; S.seams = null; S.curves = null; S.srcNote = () => ''; S.samples = []; S.hole = ''; S.grp = '';
    if (S.src.startsWith('ett:')) {
      const h = ETT.holes.find((x) => x.h === S.src.slice(4)); if (!h) return;
      const sh = WO.find((x) => x.name === h.h), ord = new Map(sh ? sh.rows.map((r) => [normSid(r.sid), r]) : []);
      S.hole = h.h;
      S.samples = h.samples.map((e) => { const r = ord.get(normSid(e.sid)); return mk({ hole: e.hole, sid: e.sid, f: e.f, t: e.t, thk: e.thk, lith: e.lith, cond: e.cond, r: e.r, wth: e.wth, zone: e.zone, oid: e.oid, lab: r ? r.lab : '', prev: sh ? (r ? r.o : new Set()) : null }); });
      const nz = S.samples.filter((s) => !s.zone).length, inOrd = sh ? S.samples.filter((s) => ord.has(normSid(s.sid))).length : 0, n = S.samples.length;
      S.srcNote = () => $f('{0} — «Чулуулгийн дээжлэлт»-ийн {1} дээж (литологи, бүс, хатуулаг, төлөв, зураг).', h.h, n) + (sh ? ' ' + $f('Өмнөх захиалгад {0} дээж бий — саарал хүрээгээр харуулна.', inOrd) : '') + (nz ? ' ' + $f('Бүсгүй {0} дээжийн бүсийг нүүрсний (CO) дээжээс тооцоолсон.', nz) : '');
    } else if (S.src.startsWith('wo:')) {
      const sh = WO.find((x) => x.name === S.src.slice(3)); if (!sh) return;
      S.hole = holeLbl(sh.name);
      S.samples = sh.rows.map((r) => mk({ hole: r.hole, sid: r.sid, f: r.f, t: r.t, thk: r.thk, lith: r.lith, cond: r.cond, r: r.r, wth: r.wth, zone: r.zoneInf ? '' : r.zone, oid: r.oid, lab: r.lab, com: r.com, prev: r.o }));
      const nm = S.samples.filter((s) => s.oid != null).length, nz = S.samples.filter((s) => !s.zone).length, n = S.samples.length;
      S.srcNote = () => $f('{0} — өмнөх захиалгын {1} дээж; өмнө захиалсныг саарал хүрээгээр харуулна.', holeLbl(sh.name), n) + ' ' + $f('«Чулуулгийн дээжлэлт»-тэй тулгасан: {0} / {1}.', nm, n) + (nz ? ' ' + $f('Бүсгүй {0} дээжийн бүсийг нүүрсний (CO) дээжээс тооцоолсон.', nz) : '');
    }
    S.gen = !!gen && S.samples.length > 0;
    if (S.gen) { suggest(); needPhotos(S.samples); }
  }
  // «Үүсгэх» — сонгосон цооногийн бүх дээжид дүрмээр шинжилгээ санал болгоно
  function generate() {
    if (!S.src || !S.samples.length) { toast($t('Эхлээд цооног сонгоно уу')); return; }
    S.gen = true; S.cur = null; suggest(); needPhotos(S.samples); renderMake(); window.scrollTo(0, 0);
    toast($f('{0}: {1} дээжид шинжилгээг санал болголоо', S.hole, S.samples.length));
  }

  /* ---------- санал болгох (дүрэм) ---------- */
  const band = (s) => bandF(s.f);
  const rcls = (r) => (r == null ? '' : r <= 2 ? $t('сул') : r <= 4 ? $t('дунд') : $t('хатуу'));
  // Бүлэг = литологи × хатуулаг (R1–2 · R3–4 · R5–7) × гүн; түлхүүр хэлнээс хамаарахгүй, нэрийг grpLbl() гаргана
  const grpOf = (s) => (s.lith || '?') + '|' + (s.r == null ? '' : s.r <= 2 ? 1 : s.r <= 4 ? 3 : 5) + '|' + band(s);
  const bandShort = (b) => (b === 0 ? '0–' + R.split : b === 1 ? (R.split2 > R.split ? R.split + '–' + R.split2 : R.split + '+') : R.split2 + '+');
  const grpLbl = (g) => { const p = String(g || '').split('|'); return p.length < 3 ? String(g || '') : p[0] + (p[1] !== '' ? ' · ' + rcls(+p[1]) : '') + ' · ' + bandShort(+p[2]); };
  const press = (s) => [R.pS, R.pD, R.pV][band(s)];
  function add(s, ks, why) { ks.forEach((k) => s.tests.add(k)); if (why && !s.why.some((w) => w.join('|') === why.join('|'))) s.why.push(why); }
  function evenPick(arr, k) { const out = []; if (k <= 0) return out; for (let i = 0; i < k; i++) out.push(arr[Math.floor((i + 0.5) * arr.length / k)]); return [...new Set(out)]; }
  function suggest() { runRules(S.samples); S.dirty = false; }
  function runRules(ss) {
    inferZones(ss); const triL = new Set(list(R.triLith)), ex = new Set(list(R.excl)), dshL = new Set(list(R.dshLith));
    ss.forEach((s) => { s.tests = new Set(); s.why = []; s.auto = true; s.grp = grpOf(s); });
    const okRock = (s) => !ex.has(s.lith);
    const triOK = (s) => triFit(s) === 'ok';   // 1 бүтэн, ≥ triMin ба triN × triLen; төлөв тодорхойгүй бол сонгохгүй
    const ucsOK = (s) => s.thk != null && s.thk >= R.ucsMin && okRock(s) && (s.cond ? isSolidish(s.cond) : true);
    const byD = ss.slice().sort((a, b) => (a.f || 0) - (b.f || 0));
    const groups = [...new Set(byD.map((s) => s.grp))];
    // 1. Гурван тэнх. б.б.: бүлэг бүрээс 1, дараа нь алхмаар
    groups.forEach((g) => { const c = byD.filter((s) => s.grp === g && triOK(s)); if (c.length) add(c[Math.floor(c.length / 2)], BASE.concat('tri'), ['triG', g]); else if (R.triFrac) { const fr = byD.filter((s) => s.grp === g && triFit(s) === 'frac').sort((a, b) => b.thk - a.thk); if (fr.length) add(fr[0], BASE.concat('tri'), ['triF', g]); } });
    let lt = -1e9; byD.forEach((s) => { const st = band(s) ? R.triD : R.triS; if (st > 0 && triOK(s) && !s.tests.has('tri') && s.f - lt >= st) add(s, BASE.concat('tri'), ['triS', st]); if (s.tests.has('tri')) lt = s.f; });
    // 2. Үндсэн багц (UCS + BTS): гүнээр хувь, адил төстэйг алгасна
    [0, 1, 2].forEach((b) => {
      const bs = byD.filter((s) => band(s) === b); if (!bs.length) return;
      const need = Math.round(bs.length * [R.rateS, R.rateD, R.rateV][b] / 100), have = R.countTri ? bs.filter((s) => s.tests.has('tri')).length : 0;
      const cand = bs.filter((s) => !s.tests.has('tri') && ucsOK(s));
      evenPick(cand, Math.min(cand.length, need - have)).forEach((s) => add(s, BASE.concat('ucs', 'bts'), ['baseB', b]));
    });
    const baseN = () => ss.filter((s) => isBase(s.tests)).length, target = Math.ceil(ss.length * R.baseTarget / 100);
    if (baseN() < target) {
      const rest = byD.filter((s) => !s.tests.has('tri') && !s.tests.has('ucs') && ucsOK(s)).sort((a, b) => band(b) - band(a));
      evenPick(rest.filter((s) => band(s)), Math.min(rest.filter((s) => band(s)).length, target - baseN())).forEach((s) => add(s, BASE.concat('ucs', 'bts'), ['baseT', R.baseTarget]));
      const rest2 = byD.filter((s) => !s.tests.has('tri') && !s.tests.has('ucs') && ucsOK(s));
      if (baseN() < target) evenPick(rest2, Math.min(rest2.length, target - baseN())).forEach((s) => add(s, BASE.concat('ucs', 'bts'), ['baseT', R.baseTarget]));
    }
    // 3. Шилжилт б.б.: бүлэг бүрээс (ан цавтай / хагархай)
    if (R.dshPer > 0) groups.forEach((g) => {
      const c = byD.filter((s) => s.grp === g && dshL.has(s.lith) && !s.tests.has('tri') && (s.cond ? !isOne(s.cond) : !s.tests.has('ucs')));
      evenPick(c, Math.min(R.dshPer, c.length)).forEach((s) => add(s, BASE.concat('dsh'), ['dshG']));
    });
    // 4. У. задрах тэсвэр + Ч. мэдрэмтгий: IR, IF, MR, MF бүсийн дээж + MS-ийн ихэнх (+ сонголтоор ST-ийн бутарсан үлдэгдэл)
    const zset = new Set(list(R.slkZones)), zs = byD.filter((s) => zset.has(s.zone));
    evenPick(zs, Math.round(zs.length * R.zonePct / 100)).forEach((s) => add(s, ['prep', 'slk', 'msn'], ['slkZ', s.zone, s.zoneInf ? 1 : 0]));
    const ms = byD.filter((s) => s.lith === 'MS'), msNeed = Math.round(ms.length * R.msPct / 100) - ms.filter((s) => s.tests.has('slk')).length, msRest = ms.filter((s) => !s.tests.has('slk'));
    evenPick(msRest, Math.min(msRest.length, msNeed)).forEach((s) => add(s, ['prep', 'slk', 'msn'], ['slkMS']));
    if (R.stStep > 0) { let ls = -1e9; byD.filter((s) => s.lith === 'ST').forEach((s) => { if (s.f - ls >= R.stStep && (s.tests.size || isBroken(s.cond))) { add(s, ['prep', 'slk', 'msn'], ['slkST']); ls = s.f; } }); }
    ss.forEach((s) => { s.cp = s.tests.has('tri') ? press(s) : ''; s.ns = s.tests.has('dsh') ? press(s) : ''; });
  }
  function toggle(s, k) {
    if (s.tests.has(k)) { s.tests.delete(k); if ([...s.tests].every((x) => BASE.includes(x))) { if (!['ucs', 'bts', 'tri', 'dsh'].some((x) => s.tests.has(x)) && !s.tests.has('slk')) s.tests.clear(); } }
    else { s.tests.add(k); s.tests.add('prep'); if (['ucs', 'bts', 'tri', 'dsh', 'mc', 'dens', 'sg'].includes(k)) BASE.forEach((x) => s.tests.add(x)); }
    s.auto = false; s.why = [['man']]; s.cp = s.tests.has('tri') ? press(s) : ''; s.ns = s.tests.has('dsh') ? press(s) : ''; if (k === 'tri' && s.tests.has('tri')) triWarn([s]);
  }
  function setPkg(s, p) {
    if (p === 'none') s.tests.clear();
    else if (p === 'U') { s.tests.delete('tri'); s.tests.delete('dsh'); BASE.concat('ucs', 'bts').forEach((k) => s.tests.add(k)); }
    else if (p === 'T') { ['ucs', 'bts', 'dsh'].forEach((k) => s.tests.delete(k)); BASE.concat('tri').forEach((k) => s.tests.add(k)); }
    else if (p === 'S') { ['ucs', 'bts', 'tri'].forEach((k) => s.tests.delete(k)); BASE.concat('dsh').forEach((k) => s.tests.add(k)); }
    else if (p === 'L') ['prep', 'slk', 'msn'].forEach((k) => s.tests.add(k));
    s.auto = false; s.why = [['man']]; s.cp = s.tests.has('tri') ? press(s) : ''; s.ns = s.tests.has('dsh') ? press(s) : '';
  }
  function crit() { return critOf(S.samples); }
  function critOf(ss) {
    const N = ss.length, b = ss.filter((s) => isBase(s.tests)).length;
    const exl = new Set(list(R.excl)), groups = [...new Set(ss.filter((s) => !exl.has(s.lith)).map((s) => s.grp))], miss = groups.filter((g) => !ss.some((s) => s.grp === g && s.tests.size)), exN = ss.filter((s) => exl.has(s.lith)).length;
    const sh = ss.filter((s) => !band(s)), dp = ss.filter((s) => band(s)), pp = (a) => (a.length ? pct(a.filter((s) => isBase(s.tests)).length, a.length) : null);
    const bands = [0, 1, 2].map((b) => ss.filter((s) => s.f != null && band(s) === b)), pBand = bands.map(pp), nBand = bands.map((a) => a.length);
    const ms = ss.filter((s) => s.lith === 'MS'), msS = ms.filter((s) => s.tests.has('slk')).length;
    const zset = new Set(list(R.slkZones)), zs = ss.filter((s) => zset.has(s.zone)), zS = zs.filter((s) => s.tests.has('slk')).length, zInf = ss.some((s) => s.zoneInf);
    return { zN: zs.length, zS, zInf, N, b, pB: pct(b, N), groups, miss, exN, pBand, nBand, pS: pp(sh), pD: pp(dp), nS: sh.length, nD: dp.length, ms: ms.length, msS, noPhoto: ss.filter((s) => s.photo === false).length, noCond: ss.filter((s) => !s.cond).length, triBad: ss.filter((s) => s.tests.has('tri') && !['ok', 'frac'].includes(triFit(s))).length, triFr: ss.filter((s) => s.tests.has('tri') && triFit(s) === 'frac').length, tested: ss.filter((s) => s.tests.size).length, man: ss.filter((s) => !s.auto).length };
  }

  /* ---------- рендер: таб ---------- */
  const TABS = ['past', 'make', 'corr', 'rules'];
  function render() {
    document.querySelectorAll('#tabs [data-t]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.t === S.tab)));
    document.querySelector('.layout').classList.toggle('full', S.tab === 'past');
    $('aside').style.maxHeight = '';
    hideTip(); closePicker();
    if (!LOADED && S.tab !== 'rules') { $('aside').innerHTML = ''; $('main').innerHTML = ''; return; }
    if (S.tab === 'past') renderPast(); else if (S.tab === 'make') renderMake(); else if (S.tab === 'corr') renderCorr(); else renderRules();
  }
  function setTab(t) {
    if (!TABS.includes(t)) return; S.tab = t;
    try { history.replaceState(null, '', location.pathname + location.search + '#' + t); } catch (e) { /* файл:// */ }
    render(); window.scrollTo(0, 0);
  }
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; setTab(b.dataset.t); });
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== S.tab) setTab(h); });
  const kpi = (l, v, s) => '<div class="card kpi"><span class="lbl">' + l + '</span><span class="val">' + v + '</span><span class="dl">' + s + '</span></div>';

  /* ---------- 1. Өмнөх захиалга ---------- */
  let PSTATS = [];
  function pastStats() {
    WO.forEach((sh) => inferZones(sh.rows));
    PSTATS = WO.map((sh) => { const st = Object.assign({ name: sh.name, noDone: sh.noDone }, sheetStats(sh.rows)); if (sh.noDone) st.done = null; return st; });
    return PSTATS;
  }
  function critIcons(r) {
    const z = list(R.slkZones).join('/'), out = [[r.pB >= R.baseTarget, $t('Б'), $t('Үндсэн багц ') + r.pB + $t('% (зорилт ≥ ') + R.baseTarget + '%)']];
    if (r.zN) out.push([pct(r.zS, r.zN) >= R.zonePct, $t('З'), z + $t(' бүсийн слайк ') + r.zS + ' / ' + r.zN + $t(' (зорилт ') + R.zonePct + '%)']);
    if (r.ms) out.push([pct(r.msS, r.ms) >= R.msPct, 'M', $t('MS-ийн слайк ') + r.msS + ' / ' + r.ms + $t(' (зорилт ≥ ') + R.msPct + '%)']);
    return out;
  }
  const ciHtml = (r) => critIcons(r).map(([ok, l, t]) => '<span class="ci ' + (ok ? 'ok' : 'wn') + '" title="' + esc(t) + '">' + l + '</span>').join('');
  function renderPast() {
    const stats = pastStats();
    if (!stats.length) { $('aside').innerHTML = ''; $('main').innerHTML = '<div class="card"><p class="hint" style="margin:0">' + $t('Захиалга олдсонгүй.') + '</p></div>'; return; }
    if (!stats.some((r) => r.name === S.past)) S.past = stats[0].name;
    const tot = stats.reduce((a, r) => ({ N: a.N + r.N, t: a.t + r.tested, b: a.b + r.base, k: a.k + r.tests, d: a.d + (r.done || 0), kd: a.kd + (r.noDone ? 0 : r.tests), tri: a.tri + r.cnt.tri, zN: a.zN + r.zN, zS: a.zS + r.zS, ms: a.ms + r.ms, msS: a.msS + r.msS }), { N: 0, t: 0, b: 0, k: 0, d: 0, kd: 0, tri: 0, zN: 0, zS: 0, ms: 0, msS: 0 });
    const nHoles = stats.filter((r) => !/^Бусад/.test(r.name)).length, nOther = stats.length - nHoles, ndN = stats.filter((r) => r.noDone).length;
    const okN = stats.filter((r) => critIcons(r).every((x) => x[0])).length;
    $('aside').innerHTML = '';
    const cfg = '<details class="cfg"' + (S.cfgOpen ? ' open' : '') + $t('><summary>⚙ Шалгуур: үндсэн багц ≥ ') + R.baseTarget + $t('% · бүсийн слайк ') + R.zonePct + '% · MS ≥ ' + R.msPct + $t('% · хил ') + R.split + ' / ' + R.split2 + $t(' м</summary><div class="cfgb">') + critForm(true) + $t('<p class="hint">Бүрэн тохиргоо — «Дүрэм ба зарчим» таб.</p></div></details>') +
      $t('<details class="cfg"><summary>ⓘ Эх сурвалж, бүс</summary><div class="cfgb">') + srcInfo(stats) + '</div></details>';
    let h = $t('<div class="psplit"><section class="card plist"><div class="hd"><h2>Өмнөх захиалга <small>') + nHoles + $t(' цооног') + (nOther ? ' + ' + nOther + $t(' бусад') : '') + '</small></h2><button class="btn" type="button" id="pastXls">⤓ Excel</button></div>' +
      cfg + '<div class="sumln">' + fmt(tot.N) + $t(' дээж · шинжилгээтэй ') + pct(tot.t, tot.N) + '% · ' + fmt(tot.k) + $t(' шинжилгээ · хийгдсэн ') + pct(tot.d, tot.kd) + '%' + (ndN ? ' <span class="sm">' + $f('({0} тэмдэггүй захиалгыг оруулаагүй)', ndN) + '</span>' : '') + '</div>' +
      $t('<div class="tblwrap"><table class="tbl pt"><thead><tr><th>Захиалга <span class="sm" style="text-transform:none;letter-spacing:0">· гүн</span></th><th class="num">Дээж</th><th>Үндсэн багц</th><th class="num opt">Гурван т.</th><th class="num" title="') + esc(list(R.slkZones).join('/')) + $t(' бүсийн усанд задрах тэсвэр · MS-ийн усанд задрах тэсвэр">У. задрах тэсвэр<br><span class="sm" style="text-transform:none;letter-spacing:0">бүс · MS</span></th><th class="dn">Хийгдсэн</th><th>Шалгуур</th></tr></thead><tbody>');
    stats.forEach((r) => {
      const dn = r.done == null ? null : pct(r.done, r.tests);
      h += '<tr data-p="' + esc(r.name) + '" class="' + (r.name === S.past ? 'on' : '') + '"><td class="hole">' + esc(holeLbl(r.name)) + ' <span class="sm">' + fmt(r.dmax) + $t(' м</span></td><td class="num">') + r.N + '</td>' +
        '<td><span class="mini' + (r.pB < R.baseTarget ? ' lo' : '') + '"><i style="width:' + r.pB + '%"></i></span><b>' + r.pB + '%</b></td><td class="num opt">' + r.cnt.tri + '</td>' +
        '<td class="num">' + (r.zN ? r.zS + '/' + r.zN : '–') + ' · ' + (r.ms ? r.msS + '/' + r.ms : '–') + '</td>' +
        (dn == null ? $t('<td class="sm dn" title="Хийгдсэн тэмдэггүй захиалга">–</td>') : '<td class="dn"><span class="mini' + (dn < 60 ? ' lo' : '') + '"><i style="width:' + dn + '%"></i></span>' + dn + '%</td>') + '<td class="cis">' + ciHtml(r) + '</td></tr>';
    });
    h += $t('</tbody><tfoot><tr><td>Нийт</td><td class="num">') + fmt(tot.N) + '</td><td><b>' + pct(tot.b, tot.N) + '%</b></td><td class="num opt">' + tot.tri + '</td><td class="num">' + tot.zS + '/' + tot.zN + ' · ' + tot.msS + '/' + tot.ms + '</td><td class="dn">' + pct(tot.d, tot.kd) + '%</td><td class="sm">' + okN + '/' + stats.length + ' ✓</td></tr></tfoot></table></div>' +
      $t('<p class="hint">Шалгуур: <span class="ci ok">Б</span> үндсэн багц ≥ ') + R.baseTarget + $t('% · <span class="ci ok">З</span> ') + esc(list(R.slkZones).join('/')) + $t(' бүсийн слайк · <span class="ci ok">M</span> MS-ийн слайк ≥ ') + R.msPct + $t('%. Ногоон — хангасан, шар — дутуу. Мөр сонгоод ↑ ↓ товчоор шилжинэ.</p></section>') +
      '<section class="card pdet" id="pastDet"></section><section class="card pph" id="pastPh"></section></div>';
    $('main').innerHTML = h;
    sizePast(); renderPastDet();
    $('main').querySelector('.pt tbody').addEventListener('click', (e) => { const r = e.target.closest('[data-p]'); if (r) pickPast(r.dataset.p); });
    bindCritForm(renderPast);
    document.querySelector('.plist details.cfg').addEventListener('toggle', (e) => (S.cfgOpen = e.target.open));
    $('pastXls').onclick = () => exportPastTable(stats);
  }
  function pickPast(name) {
    S.past = name;
    document.querySelectorAll('.pt tr[data-p]').forEach((tr) => tr.classList.toggle('on', tr.dataset.p === name));
    const tr = document.querySelector('.pt tr.on'); if (tr) tr.scrollIntoView({ block: 'nearest' });
    renderPastDet();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { const ov = $('pPh'); if (S.tab === 'past' && ov && !ov.hidden) closePast(); const mc = $('mkcard'); if (mc) mc.classList.remove('sd'); if (document.querySelector('.phv.fsx')) document.querySelector('.phv.fsx').classList.remove('fsx'); return; }
    if (S.tab === 'past' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); stepPast(e.key === 'ArrowRight' ? 1 : -1); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;
    const dd = e.key === 'ArrowDown' ? 1 : -1;
    if (S.tab === 'make') { e.preventDefault(); stepMake(dd); return; }
    if (S.tab !== 'past') return;
    const i = WO.findIndex((x) => x.name === S.past), j = i + (e.key === 'ArrowDown' ? 1 : -1);
    if (j < 0 || j >= WO.length) return; e.preventDefault(); pickPast(WO[j].name);
  });
  function renderPastDet() {
    const box = $('pastDet'); if (!box) return;
    const sh = WO.find((x) => x.name === S.past), st = PSTATS.find((x) => x.name === S.past);
    const temp = sh.rows.map((r) => mk({ hole: r.hole, sid: r.sid, f: r.f, t: r.t, thk: r.thk, lith: r.lith, cond: r.cond || '', zone: r.zone, zoneInf: r.zoneInf, r: r.r, wth: r.wth, oid: r.oid, prev: r.o }));
    runRules(temp); const sn = sheetStats(temp, 'tests');
    const lith = {}; sh.rows.forEach((r) => { const a = lith[r.lith || '?'] || (lith[r.lith || '?'] = [0, 0]); a[0]++; if (r.o.size) a[1]++; });
    const lt = Object.entries(lith).sort((a, b) => b[1][0] - a[1][0]);
    const zc = {}; sh.rows.forEach((r) => { if (!r.zone) return; const a = zc[r.zone] || (zc[r.zone] = [0, 0]); a[0]++; if (r.o.has('slk')) a[1]++; });
    const ok = (good) => (good === false ? ' bad' : good === true ? ' good' : '');
    const crow = (lbl, a, ag, b, bg, t) => '<tr><td>' + lbl + '</td><td class="num' + ok(ag) + '">' + a + '</td><td class="num nw' + ok(bg) + '">' + b + '</td><td class="num sm">' + t + '</td></tr>';
    const fr = (a, n) => (n ? a + ' / ' + n : '–');
    let ctab = crow($t('<b>Үндсэн багц</b>'), '<b>' + st.pB + '%</b>', st.pB >= R.baseTarget, '<b>' + sn.pB + '%</b>', sn.pB >= R.baseTarget, '≥ ' + R.baseTarget + '%');
    [0, 1, 2].forEach((b) => { if (!st.nB[b]) return; const rate = [R.rateS, R.rateD, R.rateV][b]; ctab += crow('&nbsp;&nbsp;' + bandLbl(b).replace($t(' м-ээс доош'), $t('+ м')) + ' <span class="sm">(' + st.nB[b] + ')</span>', st.pBand[b] + '%', st.pBand[b] >= rate, sn.pBand[b] + '%', sn.pBand[b] >= rate, rate + '%'); });
    const tbP = sh.rows.filter((r) => r.o.has('tri') && TRI_BAD.includes(triFit(r))).length, tbN = temp.filter((s) => s.tests.has('tri') && TRI_BAD.includes(triFit(s))).length;
    ctab += crow($t('Гурван тэнх. б.б.'), st.cnt.tri, null, sn.cnt.tri, null, $t('бүлэг бүрээс')) + crow('&nbsp;&nbsp;<span title="' + esc($f('1 бүтэн, ≥ {0} см ({1} × {2} мм + зүсэлт) биш', cmTxt(triMm()), R.triN, R.triLen)) + '">' + $t('бүтэн биш / богино') + '</span>', tbP, tbP ? false : null, tbN, tbN ? false : true, '0') + crow($t('Шилжилт б.б.'), st.cnt.dsh, null, sn.cnt.dsh, null, $t('бүлэг бүрээс')) +
      crow($t('У. задрах тэсвэр · бүс <span class="sm" title="') + esc(list(R.slkZones).join(', ')) + '">(IR…)</span>', fr(st.zS, st.zN), st.zN ? pct(st.zS, st.zN) >= R.zonePct : null, fr(sn.zS, sn.zN), sn.zN ? pct(sn.zS, sn.zN) >= R.zonePct : null, R.zonePct + '%') +
      crow($t('У. задрах тэсвэр · MS'), fr(st.msS, st.ms), st.ms ? pct(st.msS, st.ms) >= R.msPct : null, fr(sn.msS, sn.ms), sn.ms ? pct(sn.msS, sn.ms) >= R.msPct : null, '≥ ' + R.msPct + '%') +
      crow($t('Шинжилгээтэй'), pct(st.tested, st.N) + '%', null, pct(sn.tested, sn.N) + '%', null, '') + crow($t('Шинжилгээ'), fmt(st.tests), null, fmt(sn.tests), null, '');
    const PK = { U: 'UCS+BTS', T: $t('Гурван тэнх. б.б.'), S: $t('Шилжилт б.б.'), L: $t('У. задрах тэсвэр') };
    let h = '<div class="hd hdc"><h2>' + esc(holeLbl(sh.name)) + ' <small>' + st.N + $t(' дээж · ') + fmt(st.dmin, 1) + '–' + fmt(st.dmax, 1) + $t(' м · хийгдсэн ') + (st.done == null ? $t('тэмдэггүй') : pct(st.done, st.tests) + '%') + '</small></h2>' +
      $t('<div class="btnrow"><button class="btn primary" type="button" id="pReplan">Шинэ захиалга бэлдэх →</button><button class="btn" type="button" id="pTpl" title="Гүнээрх хувь, гурван тэнхлэгийн алхам, MS-ийн слайкийн хувийг дүрэмд хуулна">⧉ Загвар</button><button class="btn" type="button" id="pXls" title="Лабын загвараар Excel">⤓ Excel</button></div></div>') +
      '<div class="logbar"><div class="zlg">' + ['U', 'T', 'S', 'L'].map((c) => '<span title="' + esc(PKG[c].n) + '"><i style="background:' + PKG[c].c + '"></i>' + PK[c] + '</span>').join('') + '<span class="sm">|</span>' + Object.keys(ZC).filter((z) => zc[z]).map((z) => '<span title="' + esc(ZN[z]) + '"><i style="background:' + ZC[z] + '"></i>' + z + '</span>').join('') + '</div>' +
      '<div class="seg" id="pZoom"><button type="button" data-z="fit" class="' + (S.logZ !== 'big' ? 'on' : '') + $t('" title="Лог бүхэлдээ цонхонд багтана">Бүтэн</button><button type="button" data-z="big" class="') + (S.logZ === 'big' ? 'on' : '') + $t('">Томруулах</button></div></div>') +
      '<div class="pd2"><div class="logbox" id="pLog"></div><div class="pr" style="min-width:0">' +
      $t('<table class="cmp ctab"><thead><tr><th></th><th class="num">Өмнө</th><th class="num">Шинэ дүрмээр</th><th class="num">Зорилт</th></tr></thead><tbody>') + ctab + '</tbody></table>' +
      $t('<h3 class="h3s">Бүсээр') + (sh.rows.some((r) => r.zoneInf) ? $t(' <span class="sm">(тооцоолсон)</span>') : '') + $t('</h3><table class="cmp"><thead><tr><th>Бүс</th><th class="num">Дээж</th><th class="num">У. задрах тэсвэр · өмнө</th><th class="num">Шинэ дүрмээр</th></tr></thead><tbody>') +
      Object.keys(ZC).filter((z) => zc[z]).map((z) => '<tr><td>' + zoneTag(z) + ' <span class="sm">' + esc(ZN[z]) + '</span></td><td class="num">' + zc[z][0] + '</td><td class="num">' + zc[z][1] + '</td><td class="num">' + temp.filter((s) => s.zone === z && s.tests.has('slk')).length + '</td></tr>').join('') + '</tbody></table>' +
      $t('<h3 class="h3s">Литологиор</h3><table class="cmp"><thead><tr><th>Литологи</th><th class="num">Дээж</th><th class="num">Шинжилгээтэй</th><th></th></tr></thead><tbody>') +
      lt.map(([l, [n, t]]) => '<tr><td>' + lithTag(l) + ' <span class="sm">' + esc(LN[l] || '') + '</span></td><td class="num">' + n + '</td><td class="num">' + t + '</td><td><span class="mini' + (t / n < .5 ? ' lo' : '') + '"><i style="width:' + pct(t, n) + '%"></i></span>' + pct(t, n) + '%</td></tr>').join('') + '</tbody></table>' +
      '</div></div>';
    box.innerHTML = h; S.pastCur = null;
    PLOG = { sh, st, temp }; drawPastLog();
    { const k = sh.rows.findIndex((r) => r.f != null && r.o && r.o.size); openPast(k >= 0 ? k : 0); }
    attFor(sh.rows.map((r) => r.oid));   // цооногийн зургийн жагсаалтыг урьдчилан
    $('pZoom').onclick = (e) => { const b = e.target.closest('[data-z]'); if (!b) return; S.logZ = b.dataset.z; $('pZoom').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); drawPastLog(); };
    $('pReplan').onclick = () => { loadSource(ETT.holes.some((h) => h.h === S.past) ? 'ett:' + S.past : 'wo:' + S.past, true); setTab('make'); toast(holeLbl(S.past) + $t(' — шинэ дүрмээр санал болголоо')); };
    $('pTpl').onclick = () => { applyTemplate(sh, st); toast(holeLbl(sh.name) + $t('-ийн харьцааг дүрэмд хуулсан')); };
    $('pXls').onclick = () => exportLab(sh.name, sh.rows.map((r) => ({ hole: r.hole, sid: r.sid, f: r.f, t: r.t, thk: r.thk, lab: r.lab, lith: r.lith, tests: r.o, cp: r.cp, ns: r.ns, com: r.com })), null);
  }
  let PLOG = null;
  function sizePast() {
    const ps = document.querySelector('.psplit'); if (!ps) return;
    const wide = getComputedStyle(ps).gridTemplateColumns.trim().split(/\s+/).length > 1;
    const avail = Math.max(460, window.innerHeight - ps.getBoundingClientRect().top - window.scrollY * 0 - 14);
    ps.querySelectorAll(':scope > .card').forEach((c) => (c.style.maxHeight = wide ? avail + 'px' : ''));
    const ph = $('pastPh'); if (ph) ph.style.height = wide ? avail + 'px' : '';
  }
  function drawPastLog() {
    const box = $('pastDet'), lb = $('pLog'); if (!box || !lb || !PLOG) return;
    const D = Math.max(50, Math.ceil((PLOG.st.dmax || 100) / 50) * 50);
    let PX;
    if (S.logZ === 'big') PX = Math.max(1.5, Math.min(2.2, 1400 / D));
    else {
      const sticky = getComputedStyle(box).position === 'sticky', H = parseFloat(box.style.maxHeight) || window.innerHeight - 20, topOff = sticky ? lb.offsetTop : 0;
      const pd = lb.parentElement, side = getComputedStyle(pd).gridTemplateColumns.trim().split(/\s+/).length > 1, rightH = side && lb.nextElementSibling ? lb.nextElementSibling.offsetHeight : 0;
      PX = Math.max(0.3, Math.min(2.2, Math.max(H - topOff - 60, rightH - 50) / D));
    }
    lb.innerHTML = pastLog(PLOG.sh, PLOG.st, PLOG.temp, PX, D);
    const rows = PLOG.sh.rows, temp = PLOG.temp, sh = PLOG.sh;
    const pick = (e) => { const svg = lb.querySelector('svg'), r = svg.getBoundingClientRect(), m = (e.clientY - r.top - 40) / PX; let bi = -1, bd = 1e9; rows.forEach((x, i) => { if (x.f == null) return; const d = Math.abs(x.f - m); if (d < bd) { bd = d; bi = i; } }); return bd <= Math.max(1.5, 8 / PX) ? bi : -1; };
    const show = (e, pin) => { const i = pick(e), cur = $('pcur'); if (i < 0) { if (!tipPinned) { hideTip(); if (cur) cur.setAttribute('y1', -20), cur.setAttribute('y2', -20); } return; } const x = rows[i]; if (cur) { const yy = 40 + x.f * PX; cur.setAttribute('y1', yy); cur.setAttribute('y2', yy); }
      showTip(tipFor({ sid: x.sid, f: x.f, t: x.t, thk: x.thk, lith: x.lith, zone: x.zone, zoneInf: x.zoneInf, cond: x.cond, prev: x.o, tests: temp[i].tests, done: sh.noDone ? null : x.d, cp: x.cp, ns: x.ns, com: x.com }), e.clientX, e.clientY, pin); };
    lb.onmousemove = (e) => { if (!tipPinned) show(e, false); };
    lb.onmouseleave = () => { if (!tipPinned) { hideTip(); const cur = $('pcur'); if (cur) cur.setAttribute('y1', -20), cur.setAttribute('y2', -20); } };
    PLOG.px = PX; if (S.pastCur != null) markPast(S.pastCur);
    lb.onclick = (e) => { e.stopPropagation(); const i = pick(e); if (i < 0) return; hideTip(); openPast(i); };
  }
  function markPast(i) { const el = $('psel'), x = PLOG && PLOG.sh.rows[i]; if (!el) return; el.setAttribute('y', x && x.f != null ? 40 + x.f * PLOG.px - 5 : -50); }
  function openPast(i) {
    if (!PLOG) return; const x = PLOG.sh.rows[i], tm = PLOG.temp[i], box = $('pastPh'); if (!x || !box) return; S.pastCur = i;
    const o = { sid: x.sid, hole: x.hole || holeOf(x.sid), f: x.f, t: x.t, thk: x.thk, lith: x.lith, zone: x.zone, zoneInf: x.zoneInf, cond: x.cond || (CMN[condKey(x.com)] ? x.com : ''), r: x.r, wth: x.wth, oid: x.oid, grp: tm.grp, grpN: PLOG.temp.filter((s) => s.grp === tm.grp).length, lab: x.lab, cp: x.cp, ns: x.ns, com: x.com, prev: x.o, tests: tm.tests, done: PLOG.sh.noDone ? null : x.d };
    box.innerHTML = photoPanel(o, { nav: true, past: true, keys: '← →' });
    bindPhoto(box, { nav: stepPast, again: () => { if (S.pastCur === i && $('pastPh') === box) openPast(i); } }, o); markPast(i);
  }
  function closePast() { }
  function stepPast(d) { if (!PLOG || S.pastCur == null) return; const rows = PLOG.sh.rows; let i = S.pastCur + d; while (i >= 0 && i < rows.length && rows[i].f == null) i += d; if (i < 0 || i >= rows.length) return; openPast(i); }
  /* ---------- tooltip ---------- */
  const tip = document.createElement('div'); tip.id = 'wtip'; tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
  let tipPinned = false;
  function showTip(html, x, y, pin) {
    tip.innerHTML = html + (pin ? $t('<div class="tclose">дарж хаана</div>') : ''); tip.style.display = 'block'; tipPinned = !!pin; tip.classList.toggle('pin', !!pin);
    const w = tip.offsetWidth, h = tip.offsetHeight; let L = x + 16, Tp = y + 14;
    if (L + w > innerWidth - 8) L = x - w - 16; if (Tp + h > innerHeight - 8) Tp = Math.max(8, innerHeight - h - 8);
    tip.style.left = L + 'px'; tip.style.top = Tp + 'px';
  }
  function hideTip() { tip.style.display = 'none'; tipPinned = false; }
  document.addEventListener('click', () => { if (tipPinned) hideTip(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  const tnames = (set) => (set && set.size ? T.filter((t) => set.has(t.k)).map((t) => t.n).join(', ') : $t('шинжилгээгүй'));
  function tipFor(o) {
    const row = (l, v) => '<div class="tr"><span class="tl">' + l + '</span><div>' + v + '</div></div>';
    let h = '<div class="th">' + esc(o.sid) + '</div>' + row($t('Гүн'), fmt(o.f, 2) + '–' + fmt(o.t, 2) + $t(' м · ') + fmt(o.thk, 2) + $t(' м')) +
      row($t('Литологи'), lithTag(o.lith) + ' ' + esc(LN[o.lith] || '')) +
      (o.zone ? row($t('Бүс'), zoneTag(o.zone) + ' ' + esc(ZN[o.zone] || '') + (o.zoneInf ? $t(' <i>(тооц.)</i>') : '')) : '') +
      (o.cond ? row($t('Төлөв'), esc(condMn(o.cond))) : '');
    if (o.prev) h += row($t('Өмнө'), esc(tnames(o.prev)));
    if (o.tests) h += row(o.prev ? $t('Шинэ') : $t('Шинжилгээ'), esc(tnames(o.tests)));
    if (o.done && o.prev && o.prev.size) { const d = [...o.prev].filter((k) => o.done.has(k)); h += row($t('Хийгдсэн'), d.length + ' / ' + o.prev.size + (d.length < o.prev.size ? $t(' · үлдсэн: ') + esc(T.filter((t) => o.prev.has(t.k) && !o.done.has(t.k)).map((t) => t.n).join(', ')) : '')); }
    if (o.cp) h += row('Conf. Pre.', esc(o.cp)); if (o.ns) h += row('Normal St.', esc(o.ns));
    if (o.com) h += row($t('Тэмдэглэл'), esc(o.com));
    return h;
  }
  window.addEventListener('resize', () => { clearTimeout(drawPastLog.h); drawPastLog.h = setTimeout(() => { if (S.tab === 'past') { sizePast(); drawPastLog(); } else if (S.tab === 'make') { sizeMake(); drawMakeLog(); } }, 150); });
  function pastLog(sh, st, temp, PX, D) {
    const top = 40, y = (m) => top + m * PX;
    const X = { l: 34, z: 64, o: 84, n: 132 }, W = sh.noDone ? 180 : 230;
    let s = '<svg width="' + W + '" height="' + (y(D) + 8) + '" style="display:block;font:10.5px Inter,Segoe UI,Arial">';
    const hd = (x0, w, a, b) => { s += '<text x="' + (x0 + w / 2) + '" y="14" text-anchor="middle" fill="#5b6670" font-weight="700">' + a + '</text>' + (b ? '<text x="' + (x0 + w / 2) + '" y="28" text-anchor="middle" fill="#8a949d">' + b + '</text>' : ''); };
    hd(X.l, 26, $t('Лит.')); hd(X.z, 14, $t('Бүс')); hd(X.o, 44, $t('Өмнө'), $t('U Т Ш С')); hd(X.n, 44, $t('Шинэ'), $t('U Т Ш С')); if (!sh.noDone) hd(184, 40, $t('Хийгдсэн'));
    const gstep = 50 * PX >= 24 ? 50 : 100 * PX >= 24 ? 100 : 200;
    for (let m = 0; m <= D; m += gstep) s += '<line x1="30" x2="' + W + '" y1="' + y(m) + '" y2="' + y(m) + '" stroke="#eef1f4"/><text x="28" y="' + (y(m) + 3.5) + '" text-anchor="end" fill="#8a949d">' + m + '</text>';
    const marks = (set, x0, yy) => { const p = pkgOf(set); if (!p) return '<line x1="' + (x0 + 2) + '" x2="' + (x0 + 42) + '" y1="' + (yy + 2.6) + '" y2="' + (yy + 2.6) + '" stroke="#e3e8ed"/>'; let o = ''; ['U', 'T', 'S', 'L'].forEach((c, i) => { if (p.includes(c)) o += '<rect x="' + (x0 + 4 + i * 10) + '" y="' + yy + '" width="7" height="5.2" fill="' + PKG[c].c + '"/>'; }); return o; };
    sh.rows.forEach((r, i) => {
      if (r.f == null) return; const yy = y(r.f) - 2.6;
      const hh = Math.max(1.4, Math.min(2.6, (r.thk || 0.5) * PX * 2));
      s += '<rect x="' + X.l + '" y="' + (y(r.f) - hh / 2) + '" width="26" height="' + hh + '" fill="' + lc(r.lith) + '"/>';
      if (r.zone) s += '<rect x="' + X.z + '" y="' + (y(r.f) - hh / 2) + '" width="14" height="' + hh + '" fill="' + (ZC[r.zone] || '#ccc') + '"/>';
      s += marks(r.o, X.o, yy) + marks(temp[i].tests, X.n, yy);
      if (!sh.noDone && r.o.size) { const dn = [...r.o].filter((k) => r.d.has(k)).length / r.o.size; s += '<rect x="184" y="' + (y(r.f) - 1.5) + '" width="' + (40 * dn) + '" height="3" fill="#2e9e5b"/><rect x="' + (184 + 40 * dn) + '" y="' + (y(r.f) - 1.5) + '" width="' + (40 * (1 - dn)) + '" height="3" fill="#f3c9a0"/>'; }
    });
    [R.split, R.split2].forEach((m) => { if (m > 0 && D > m) s += '<line x1="30" x2="' + W + '" y1="' + y(m) + '" y2="' + y(m) + '" stroke="#dc3c3d" stroke-dasharray="4 3"/><text x="' + (W - 2) + '" y="' + (y(m) - 4) + '" text-anchor="end" fill="#a32d2d" font-weight="700">' + m + $t(' м</text>'); });
    s += '<line id="pcur" x1="30" x2="' + W + '" y1="-20" y2="-20" stroke="#0c2839" stroke-width="1" opacity=".7"/><rect id="psel" x="30" y="-50" width="' + (W - 32) + '" height="10" fill="none" stroke="#f2a600" stroke-width="1.6" rx="3"/>';
    return s + '</svg>';
  }
  function applyTemplate(sh, st) {
    if (st.pBand[0] != null) R.rateS = st.pBand[0]; if (st.pBand[1] != null) R.rateD = st.pBand[1]; if (st.pBand[2] != null) R.rateV = st.pBand[2];
    const tri = sh.rows.filter((r) => r.o.has('tri') && r.f != null).map((r) => r.f).sort((a, b) => a - b);
    const gap = (arr) => { const g = []; for (let i = 1; i < arr.length; i++) g.push(arr[i] - arr[i - 1]); g.sort((a, b) => a - b); return g.length ? Math.round(g[Math.floor(g.length / 2)]) : null; };
    const gS = gap(tri.filter((f) => f < R.split)), gD = gap(tri.filter((f) => f >= R.split)); if (gS) R.triS = gS; if (gD) R.triD = gD;
    if (st.ms) R.msPct = pct(st.msS, st.ms);
    S.dirty = true;
  }

  /* ---------- шалгуурын жижиг маягт (хуваалцсан) ---------- */
  function critForm(compact) {
    return $t('<table class="rt"><tr><td>Үндсэн багц<span class="cn">нийт дээжийн</span></td><td>≥ <input type="number" data-r="baseTarget" value="') + R.baseTarget + '" min="0" max="100"> %</td></tr>' +
      $t('<tr><td>Бүсийн усанд задрах тэсвэр<span class="cn">') + esc(list(R.slkZones).join(', ')) + '</span></td><td><input type="number" data-r="zonePct" value="' + R.zonePct + '" min="0" max="100"> %</td></tr>' +
      $t('<tr><td>MS-ийн усанд задрах тэсвэр</td><td>≥ <input type="number" data-r="msPct" value="') + R.msPct + '" min="0" max="100"> %</td></tr>' +
      $t('<tr><td>Гүний хил</td><td><input type="number" data-r="split" value="') + R.split + $t('" min="0" step="10"> м</td></tr></table>') +
      '<label class="cbx"><input type="checkbox" data-r="countTri"' + (R.countTri ? ' checked' : '') + $t('><span>Гурван тэнхлэгийн шахалтын бат бөхийн дээжийг үндсэн багцад тооцох<span class="hint" style="display:block;margin:0">тэдгээрт чийг, нягт хийгддэг</span></span></label>');
  }
  function bindCritForm(after) {
    document.querySelectorAll('[data-r]').forEach((inp) => inp.addEventListener('change', () => {
      const k = inp.dataset.r; R[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? Number(inp.value) : inp.value; S.dirty = true; after();
    }));
  }

  /* ---------- 2. Захиалга бэлдэх ---------- */
  function renderMake() {
    const gen = S.gen && S.samples.length > 0;
    if (gen && S.cur == null) S.cur = 0;
    const c = gen ? crit() : null, A = $('aside');
    // эх: цооног сонгогч (pickLbl / openPicker)
    const inp = (k, w) => '<input type="' + (typeof DEF[k] === 'number' ? 'number' : 'text') + '" data-r="' + k + '" value="' + esc(R[k]) + '"' + (w ? ' style="width:' + w + 'px"' : '') + (typeof DEF[k] === 'number' ? ' step="any" min="0"' : '') + '>';
    const ic = (good, warn) => '<span class="ic ' + (good ? 'ok">✓' : warn ? 'wn">!' : 'in">i') + '</span>';
    const aTop = $t('<div class="ahd">Захиалга <button class="linkbtn" type="button" id="resetAll">Анхдагч дүрэм</button></div>') +
      $t('<div class="sec"><h3>1. Цооног</h3><button type="button" class="hpick" id="hpBtn" aria-haspopup="dialog" aria-expanded="false">') + pickLbl() + '</button>' + (gen || !S.src ? '' : $t('<button class="btn primary w genb" type="button" id="genBtn">Үүсгэх →</button>')) + '<p class="hint">' + $t(gen || !S.src ? 'Дээжийн бүртгэлээс өрөмдсөн цооног сонгоно' : 'Дүрмийг доор тохируулж болно — «Үүсгэх» дарахад шинжилгээг санал болгоно') + '</p></div>' +
      $t('<div class="sec"><h3>2. Зарчим</h3><table class="rt">') +
      $t('<tr><td><span class="sw" style="background:#f2b134"></span>Үндсэн багц<span class="cn">Чийг, Нягт, UCS, BTS · нийт дээжийн</span></td><td>≥ ') + inp('baseTarget') + ' %</td></tr>' +
      $t('<tr><td colspan="2">Гүнээр, %<span class="cn">0–') + R.split + ' / ' + R.split + '–' + R.split2 + ' / ' + R.split2 + $t('+ м · дээд хэсэгт адил төстэйг алгасна</span><div class="r3">') + inp('rateS', 40) + inp('rateD', 40) + inp('rateV', 40) + '</div></td></tr>' +
      $t('<tr><td><span class="sw" style="background:#b5532a"></span>Гурван тэнх. б.б.<span class="cn">бүлэг бүрээс 1 + алхам, м · 1 бүтэн, ≥ ') + cmTxt(triMm()) + $t(' см (') + R.triN + ' × ' + R.triLen + $t(' мм)</span></td><td>') + inp('triS', 44) + ' / ' + inp('triD', 44) + '</td></tr>' +
      $t('<tr><td><span class="sw" style="background:#8c6d3f"></span>Шилжилт б.б.<span class="cn">бүлэг бүрээс · ан цавтай / хагархай</span></td><td>') + inp('dshPer', 44) + '</td></tr>' +
      $t('<tr><td><span class="sw" style="background:#1f9e74"></span>У. задрах тэсвэр + Ч. мэдрэмтгий<span class="cn">') + esc(list(R.slkZones).join(', ')) + $t(' бүсийн дээж, %</span></td><td>') + inp('zonePct', 52) + ' %</td></tr>' +
      $t('<tr><td>&nbsp;&nbsp;&nbsp;&nbsp;+ MS дээжийн<span class="cn">бүхэл, бутарсан</span></td><td>') + inp('msPct', 52) + ' %</td></tr></table>' +
      '<label class="cbx"><input type="checkbox" data-r="countTri"' + (R.countTri ? ' checked' : '') + $t('><span>Гурван тэнхлэгийн шахалтын бат бөхийг үндсэн багцад тооцох</span></label>') +
      $t('<details class="ahint"><summary>ⓘ Бүлэг, даралт</summary><p class="hint">Бүлэг = литологи × хатуулаг (R1–2 · R3–4 · R5–7) × гүн. Даралт, МПа: ') + R.split + $t(' м хүртэл ') + esc(R.pS) + ' · ' + R.split + '–' + R.split2 + $t(' м ') + esc(R.pD) + ' · ' + R.split2 + $t(' м-ээс доош ') + esc(R.pV) + $t('. Бусад тохиргоо — «Дүрэм ба зарчим».</p></details>') +
      (gen ? $t('<button class="btn primary w" type="button" id="runBtn">↻ Санал болгох</button>') + (S.dirty ? $t('<p class="hint" style="color:#8a4b00">Дүрэм өөрчлөгдсөн — «Санал болгох» дарвал шинэчлэгдэнэ (гараар засварласан мөрүүд дахин бодогдоно).</p>') : '') : '') + '</div>';
    if (!gen) { A.innerHTML = aTop; renderMakeStart(); return; }
    A.innerHTML = aTop +
      $t('<div class="sec"><h3>3. Шалгуур</h3><ul class="wchk">') +
      '<li>' + ic(c.pB >= R.baseTarget, true) + $t('<span>Үндсэн багц <b>') + c.pB + '%</b> (' + c.b + ' / ' + c.N + $t(')<small>зорилт ≥ ') + R.baseTarget + '%' + (R.countTri ? $t(' · гурван тэнхлэг орно') : '') + '</small></span></li>' +
      '<li>' + ic(!c.miss.length, true) + $t('<span>Бүлгийн төлөөлөл <b>') + (c.groups.length - c.miss.length) + ' / ' + c.groups.length + '</b>' + (c.miss.length ? $t('<small>дутуу: ') + esc(c.miss.slice(0, 3).map(grpLbl).join('; ')) + (c.miss.length > 3 ? ' …' : '') + '</small>' : '') + '</span></li>' +
      '<li>' + ic(c.pBand.every((v, k) => k === 0 || v == null || c.pBand[0] == null || v >= c.pBand[0]), true) + $t('<span>Гүнээр <b>') + c.pBand.map((v, k) => (c.nBand[k] ? (v == null ? '–' : v + '%') : null)).filter((v) => v != null).join(' → ') + '</b><small>' + [0, 1, 2].filter((k) => c.nBand[k]).map(bandLbl).join(' → ') + '</small></span></li>' +
      '<li>' + ic(!c.zN || pct(c.zS, c.zN) >= R.zonePct, true) + '<span>' + esc(list(R.slkZones).join('/')) + $t(' бүсийн усанд задрах тэсвэр <b>') + (c.zN ? c.zS + ' / ' + c.zN : '–') + $t('</b><small>зорилт ') + R.zonePct + '%' + (c.zInf ? $t(' · бүсийг нүүрсний дээжээс тооцоолсон') : '') + '</small></span></li>' +
      '<li>' + ic(!c.ms || pct(c.msS, c.ms) >= R.msPct, true) + $t('<span>MS-ийн усанд задрах тэсвэр <b>') + (c.ms ? c.msS + ' / ' + c.ms : '–') + $t('</b><small>зорилт ≥ ') + R.msPct + '%</small></span></li>' +
      (c.noPhoto ? '<li>' + ic(false, true) + $t('<span>Зураггүй дээж <b>') + c.noPhoto + $t('</b><small>зургаар шалгаж баталгаажуулна</small></span></li>') : '') +
      (c.triBad ? '<li>' + ic(false, true) + $t('<span>Гурван тэнх. б.б. тохиромжгүй дээж дээр <b>') + c.triBad + '</b><small>' + $f('1 бүтэн, ≥ {0} см ({1} × {2} мм + зүсэлт) байх ёстой — ⚠ мөрийг шалгана', cmTxt(triMm()), R.triN, R.triLen) + '</small></span></li>' : '') +
      (c.triFr ? '<li>' + ic(false, true) + $t('<span>Гурван тэнх. б.б. 1 ан цавтай дээж дээр <b>') + c.triFr + $t('</b><small>бүлэгт 1 бүтэн дээж алга — ан цав зүсэлтэд саад болохгүйг зургаас шалгана</small></span></li>') : '') +
      (c.exN ? '<li>' + ic(false, false) + $t('<span>Шинжлэхгүй литологи <b>') + c.exN + '</b><small>' + esc(R.excl) + $t(' — бүлгийн шалгуурт тооцоогүй</small></span></li>') : '') +
      (c.noCond ? '<li>' + ic(false, false) + $t('<span>Төлөв тодорхойгүй <b>') + c.noCond + $t('</b><small>бүтэн / хагархай мэдээлэлгүй — гурван тэнхлэгт сонгохгүй, бусдыг уртаар шүүсэн</small></span></li>') : '') + '</ul></div>' +
      $t('<div class="sec"><h3>4. Хянах, татах</h3><div class="revf"><span>Бэлтгэсэн</span><input id="prepBy" value="') + esc(S.prep) + $t('" placeholder="Нэр"><span>Хянасан</span><input id="revBy" value="') + esc(S.rev) + $t('" placeholder="ЭТТ мэргэжилтэн"></div>') +
      $t('<button class="btn primary w" type="button" id="xlsBtn">⤓ Excel — лабын загвараар</button><button class="btn w" type="button" id="prnBtn">⎙ Хэвлэх / PDF</button></div>');
    // гол хэсэг
    const prev = S.samples.some((s) => s.prev);
    const prevB = prev ? S.samples.filter((s) => s.prev && isBase(s.prev)).length : 0;
    const cnt = (k, key) => S.samples.filter((x) => (key === 'prev' ? x.prev && x.prev.has(k) : x.tests.has(k))).length;
    const dmin = Math.min(...S.samples.map((x) => (x.f == null ? 1e9 : x.f))), dmax = Math.max(...S.samples.map((x) => x.t || 0));
    const pv = (v) => (prev ? $t('<i>өмнө ') + v + '</i>' : '');
    const stat = '<div class="statln"><span><b>' + c.N + $t('</b> дээж · ') + fmt(dmin, 0) + '–' + fmt(dmax, 0) + $t(' м · ') + c.groups.length + $t(' бүлэг</span>') +
      '<span class="' + (c.pB >= R.baseTarget ? 'g' : 'w') + $t('" title="Чийг, нягт + UCS/BTS') + (R.countTri ? $t(' эсвэл гурван тэнхлэг') : '') + $t('">Үндсэн багц <b>') + c.pB + '%</b>' + pv(pct(prevB, c.N) + '%') + '</span>' +
      $t('<span>Гурван тэнх. б.б. <b>') + cnt('tri') + '</b>' + pv(cnt('tri', 'prev')) + $t('</span><span>Шилжилт б.б. <b>') + cnt('dsh') + '</b>' + pv(cnt('dsh', 'prev')) + '</span>' +
      $t('<span>У. задрах тэсвэр <b>') + cnt('slk') + '</b>' + pv(cnt('slk', 'prev')) + $t('</span><span>Шинжилгээгүй <b>') + (c.N - c.tested) + '</b></span>' + (c.man ? $t('<span>Гараар <b>') + c.man + '</b></span>' : '') + '</div>';
    let h = '<div class="card mkcard" id="mkcard"><div class="hd hdc"><h2>' + esc(S.hole) + '</h2>' + stat + '</div>' +
      '<div class="srcln" title="' + esc(S.srcNote()) + '">ⓘ ' + esc(S.srcNote()) + $t(' Програм санал болгоно — ЭТТ-ийн мэргэжилтэн засварлаж, хянана.</div>') +
      $t('<div class="wk"><div class="logcol"><div class="logbar"><div class="seg" id="mZoom" title="Лог · дээж дээр хулгана аваачих / дарах"><button type="button" data-z="fit" class="') + (S.mkZ !== 'big' ? 'on' : '') + $t('">Бүтэн</button><button type="button" data-z="big" class="') + (S.mkZ === 'big' ? 'on' : '') + $t('">Томруулах</button></div></div><div class="logbox" id="logbox"></div></div>') +
      $t('<div class="tcol"><div class="bar"><select id="fSel"><option value="all">Бүгд</option><option value="on">Шинжилгээтэй</option><option value="off">Шинжилгээгүй</option>') + (prev ? $t('<option value="diff">Өмнөхөөс өөр</option>') : '') + $t('<option value="man">Гараар засварласан</option></select>') +
      $t('<select id="gSel"><option value="">Бүлэг: бүгд</option>') + c.groups.map((g) => '<option value="' + esc(g) + '"' + (g === S.grp ? ' selected' : '') + '>' + esc(grpLbl(g)) + '</option>').join('') + $t('</select><input type="search" id="qIn" placeholder="Дээж хайх" value="') + esc(S.q) + '" style="width:120px"><span class="fill"></span>' +
      $t('<select id="bulk"><option value="">Сонгосонд (') + S.checked.size + $t(')…</option><option value="U">Үндсэн багц</option><option value="T">Гурван тэнх. б.б.</option><option value="S">Шилжилт б.б.</option><option value="L">+ У. задрах тэсвэр, Ч. мэдрэмтгий</option><option value="none">Нөөц (шинжилгээгүй)</option></select></div>') +
      '<div class="tblwrap" id="tw"></div></div><div id="det" class="dcol"></div></div></div>';
    $('main').innerHTML = h;
    $('fSel').value = S.filt;
    sizeMake(); drawMakeLog(); drawTable(); drawDet();
    $('mZoom').onclick = (e) => { const b = e.target.closest('[data-z]'); if (!b) return; S.mkZ = b.dataset.z; $('mZoom').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); drawMakeLog(); };
    // үйлдэл
    $('hpBtn').onclick = (e) => { e.stopPropagation(); openPicker(); };
    $('runBtn').onclick = () => { suggest(); renderMake(); toast($t('Дүрмээр санал болголоо')); };
    $('resetAll').onclick = () => { R = Object.assign({}, DEF); suggest(); renderMake(); toast($t('Анхдагч дүрэм')); };
    document.querySelectorAll('#aside [data-r]').forEach((inp) => inp.addEventListener('change', () => { const k = inp.dataset.r; R[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? Number(inp.value) : inp.value; S.dirty = true; if (k === 'countTri') { renderMake(); } else renderMake(); }));
    $('prepBy').oninput = (e) => (S.prep = e.target.value); $('revBy').oninput = (e) => (S.rev = e.target.value);
    $('xlsBtn').onclick = () => exportLab(S.hole, S.samples.map((s) => ({ hole: s.hole || '', sid: s.sid, f: s.f, t: s.t, thk: s.thk, lab: s.lab || pieces(s.cond), lith: s.lith, tests: s.tests, cp: s.cp, ns: s.ns, com: s.cond || '' })), crit());
    $('prnBtn').onclick = () => window.print();
    $('fSel').onchange = (e) => { S.filt = e.target.value; drawTable(); };
    $('gSel').onchange = (e) => { S.grp = e.target.value; drawTable(); };
    $('qIn').oninput = (e) => { S.q = e.target.value; drawTable(); };
    $('bulk').onchange = (e) => { const v = e.target.value; if (!v) return; if (!S.checked.size) { toast($t('Эхлээд мөр сонгоно уу')); e.target.value = ''; return; } const sel = S.samples.filter((s, i) => S.checked.has(i)); sel.forEach((s) => setPkg(s, v)); S.checked.clear(); renderMake(); if (!triWarn(sel)) toast($t('Сонгосон мөрүүдийг шинэчиллээ')); };
    $('logbox').addEventListener('click', (e) => { const svg = e.target.closest('svg'); if (!svg) return; const r = svg.getBoundingClientRect(), m = (e.clientY - r.top - LOGY.top) / LOGY.px; let bi = -1, bd = 1e9; S.samples.forEach((s, i) => { const dd = Math.abs((s.f || 0) - m); if (dd < bd) { bd = dd; bi = i; } }); if (bi >= 0) { S.cur = bi; drawTable(true); drawDet(); drawLogCursor(); openDet(); } });
    $('logbox').addEventListener('mousemove', (e) => { const svg = e.target.closest('svg'); if (!svg) { hideTip(); return; } const r = svg.getBoundingClientRect(), m = (e.clientY - r.top - LOGY.top) / LOGY.px; let bi = -1, bd = 1e9; S.samples.forEach((x, i) => { if (x.f == null) return; const d = Math.abs(x.f - m); if (d < bd) { bd = d; bi = i; } }); if (bi < 0 || bd > Math.max(1.5, 8 / LOGY.px)) { hideTip(); return; } const x = S.samples[bi]; showTip(tipFor({ sid: x.sid, f: x.f, t: x.t, thk: x.thk, lith: x.lith, zone: x.zone, zoneInf: x.zoneInf, cond: x.cond, prev: x.prev, tests: x.tests, cp: x.cp, ns: x.ns, com: x.com }), e.clientX, e.clientY, false); });
    $('logbox').addEventListener('mouseleave', () => hideTip());
  }
  // Эхлэл: цооног сонгоогүй, эсвэл сонгосон ч «Үүсгэх» дараагүй — хоосон дэлгэц, заавар
  function renderMakeStart() {
    const has = !!S.src && S.samples.length > 0;
    const step = (n, txt, st) => '<li class="' + st + '"><b>' + (st === 'done' ? '✓' : n) + '</b><span>' + txt + '</span></li>';
    let h = '<div class="card mkstart"><div class="mks">' +
      '<svg class="mks-ic" viewBox="0 0 48 48" aria-hidden="true"><rect x="19" y="4" width="10" height="40" rx="2" fill="#e8edf1" stroke="#9aa7b2"/><rect x="19" y="11" width="10" height="7" fill="#f2b134"/><rect x="19" y="22" width="10" height="4" fill="#2a2a2a"/><rect x="19" y="30" width="10" height="8" fill="#8fb3d9"/><path d="M14 16h4M14 24h4M14 34h4" stroke="#9aa7b2" stroke-width="1.5"/></svg>' +
      '<ol class="mks-steps">' + step(1, $t('Цооног сонгох'), has ? 'done' : 'on') + step(2, $t('Үүсгэх'), has ? 'on' : '') + step(3, $t('Хянах, засварлах, Excel татах'), '') + '</ol>';
    if (!has) {
      h += '<h2>' + $t('Цооног сонгоно уу') + '</h2><p>' + $t('Зүүн талын «1. Цооног»-оос өрөмдсөн цооног сонгоод «Үүсгэх» товч дарна. Програм дээжийн бүртгэлээс цооногийн бүх дээжийг ачаалж, «Дүрэм ба зарчим»-ын дагуу шинжилгээг санал болгоно. ЭТТ-ийн мэргэжилтэн хянаж, засварлана.') + '</p>' +
        '<button class="btn primary mks-btn" type="button" id="mksPick">' + $t('Цооног сонгох') + ' ▾</button>';
    } else {
      const ff = S.samples.filter((x) => x.f != null).map((x) => x.f), d0 = ff.length ? Math.min(...ff) : 0, d1 = Math.max(0, ...S.samples.map((x) => x.t || 0));
      const hh = ETT.holes.find((x) => 'ett:' + x.h === S.src), prevN = S.samples.filter((x) => x.prev && x.prev.size).length, hasPrev = S.samples.some((x) => x.prev);
      const zc = {}; S.samples.forEach((x) => { const z = x.zone || '–'; zc[z] = (zc[z] || 0) + 1; });
      const kv = (k, v) => '<div class="kv"><span class="k">' + k + '</span><span>' + v + '</span></div>';
      h += '<h2>' + esc(S.hole) + '</h2><p>' + $t('Цооног сонгогдлоо. Дүрмийг зүүн талд тохируулж болно. «Үүсгэх» дарахад програм дээж бүрт шинжилгээг санал болгоно.') + '</p>' +
        '<div class="mks-sum">' + kv($t('Дээж'), '<b>' + S.samples.length + '</b>') + kv($t('Гүн, м'), fmt(d0, 1) + '–' + fmt(d1, 1)) + (hh && hh.last ? kv($t('Сүүлд дээжилсэн'), ubDate(hh.last)) : '') +
        kv($t('Өмнөх захиалга'), hasPrev ? $f('{0} дээж өмнө захиалсан', prevN) : $t('байхгүй')) +
        kv($t('Бүс'), Object.keys(zc).sort((a, b) => zc[b] - zc[a]).map((z) => (z === '–' ? '<span class="sm">' + $t('бүсгүй') + '</span>' : zoneTag(z)) + ' ' + zc[z]).join(' ')) + '</div>' +
        '<div class="mks-act"><button class="btn primary mks-btn" type="button" id="mksGen">' + $t('Үүсгэх →') + '</button><button class="btn" type="button" id="mksPick">' + $t('Өөр цооног') + '</button></div>';
    }
    $('main').innerHTML = h + '</div></div>';
    const pick = (e) => { e.stopPropagation(); openPicker(); };
    $('hpBtn').onclick = pick; $('mksPick').onclick = pick;
    if ($('genBtn')) $('genBtn').onclick = generate;
    if ($('mksGen')) $('mksGen').onclick = generate;
    $('resetAll').onclick = () => { R = Object.assign({}, DEF); S.dirty = false; renderMake(); toast($t('Анхдагч дүрэм')); };
    document.querySelectorAll('#aside [data-r]').forEach((inp) => inp.addEventListener('change', () => { const k = inp.dataset.r; R[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? Number(inp.value) : inp.value; renderMake(); }));
  }
  const LOGY = { top: 70, px: 1.6 };
  function openDet() { const c = $('mkcard'); if (c) c.classList.add('sd'); }
  function sizeMake() {
    const c = $('mkcard'), a = $('aside'); if (!c) return;
    if (window.innerWidth < 1400) { c.style.height = ''; a.style.maxHeight = ''; return; }
    const top = c.getBoundingClientRect().top + window.scrollY, H = Math.max(520, window.innerHeight - top - 30);
    c.style.height = H + 'px'; a.style.maxHeight = H + 'px';
  }
  function drawMakeLog() {
    const lb = $('logbox'); if (!lb) return;
    const Dm = Math.max(50, Math.ceil(Math.max(...S.samples.map((s) => s.t || 0), 10) / 50) * 50);
    const px = S.mkZ === 'big' ? Math.max(1.4, Math.min(2.2, 1400 / Dm)) : Math.max(0.3, Math.min(2.2, ((lb.clientHeight || window.innerHeight * 0.7) - 84) / Dm));
    lb.innerHTML = makeLog(px); drawLogCursor();
  }
  function makeLog(pxo) {
    const ss = S.samples, Dm = Math.max(50, Math.ceil(Math.max(...ss.map((s) => s.t || 0), 10) / 50) * 50), PX = pxo || Math.min(1.6, 900 / Dm), top = 70, y = (m) => top + m * PX;
    LOGY.top = top; LOGY.px = PX;
    const hasCv = !!S.curves, hasR = ss.some((s) => s.r != null), prev = ss.some((s) => s.prev);
    const X = { l: 34, z: 64, r: 82 }; let x = hasR ? 100 : 82; if (hasCv) { X.gr = x; X.dn = x + 54; x += 108; } X.s = x; if (prev) X.p = x + 46; const W = (prev ? X.p + 46 : X.s + 46);
    let s = '<svg id="logsvg" width="' + W + '" height="' + (y(Dm) + 8) + '" style="display:block;font:10.5px Inter,Segoe UI,Arial">';
    const hd = (x0, w, a, b) => { s += '<text x="' + (x0 + w / 2) + '" y="14" text-anchor="middle" fill="#5b6670" font-weight="700">' + a + '</text>' + (b ? '<text x="' + (x0 + w / 2) + '" y="26" text-anchor="middle" fill="#8a949d">' + b + '</text>' : ''); };
    hd(X.l, 26, $t('Лит.')); hd(X.z, 14, $t('Бүс')); if (hasR) hd(X.r, 16, 'R'); if (hasCv) { hd(X.gr, 52, 'GR', 'API'); hd(X.dn, 52, $t('Нягт'), $t('г/см³')); } hd(X.s, 44, $t('Шинэ'), $t('U Т Ш С')); if (prev) hd(X.p, 44, $t('Өмнө'), $t('U Т Ш С'));
    for (let m = 0; m <= Dm; m += (50 * PX >= 24 ? 50 : 100 * PX >= 24 ? 100 : 200)) s += '<line x1="30" x2="' + W + '" y1="' + y(m) + '" y2="' + y(m) + '" stroke="#eef1f4"/><text x="28" y="' + (y(m) + 3.5) + '" text-anchor="end" fill="#8a949d">' + m + '</text>';
    if (S.L) S.L.forEach((it) => { s += '<rect x="' + X.l + '" y="' + y(it.f) + '" width="26" height="' + Math.max(0.6, (it.t - it.f) * PX) + '" fill="' + lc(it.c) + '"/>'; });
    else ss.forEach((it) => { if (it.f != null) s += '<rect x="' + X.l + '" y="' + (y(it.f) - 1.2) + '" width="26" height="' + Math.max(2.4, (it.thk || 0) * PX) + '" fill="' + lc(it.lith) + '"/>'; });
    ss.forEach((it) => { if (it.f != null && it.zone) s += '<rect x="' + X.z + '" y="' + (y(it.f) - 1.2) + '" width="14" height="' + Math.max(2.4, (it.thk || 0) * PX) + '" fill="' + (ZC[it.zone] || '#ccc') + '"/>'; });
    if (hasR) ss.forEach((it) => { if (it.r != null) s += '<rect x="' + X.r + '" y="' + (y(it.f) - 1) + '" width="' + (3 + it.r * 1.9) + '" height="2.4" fill="' + RC[it.r - 1] + '"/>'; });
    if (hasCv) {
      [X.gr, X.dn].forEach((x0) => { s += '<rect x="' + x0 + '" y="' + top + '" width="52" height="' + (Dm * PX) + '" fill="none" stroke="#e3e8ed"/>'; });
      let pg = '', pd = ''; S.curves.forEach(([m, g, d]) => { if (m > Dm) return; pg += (pg ? 'L' : 'M') + (X.gr + Math.max(1, Math.min(51, g / 200 * 52))).toFixed(1) + ',' + y(m).toFixed(1); pd += (pd ? 'L' : 'M') + (X.dn + Math.max(1, Math.min(51, (d - 1.2) / 1.6 * 52))).toFixed(1) + ',' + y(m).toFixed(1); });
      s += '<path d="' + pg + '" fill="none" stroke="#1b7f4e" stroke-width="0.9"/><path d="' + pd + '" fill="none" stroke="#c0392b" stroke-width="0.9"/>';
    }
    const marks = (set, x0, yy) => { const p = pkgOf(set); if (!p) return '<line x1="' + (x0 + 2) + '" x2="' + (x0 + 42) + '" y1="' + (yy + 3) + '" y2="' + (yy + 3) + '" stroke="#dde3e8"/>'; let o = ''; ['U', 'T', 'S', 'L'].forEach((c, i) => { if (p.includes(c)) o += '<rect x="' + (x0 + 4 + i * 10) + '" y="' + yy + '" width="7" height="6" fill="' + PKG[c].c + '"/>'; }); return o; };
    ss.forEach((it) => { if (it.f == null) return; const yy = y(it.f) - 3; s += marks(it.tests, X.s, yy); if (prev && it.prev) s += marks(it.prev, X.p, yy); });
    [R.split, R.split2].forEach((m) => { if (m > 0 && Dm > m) s += '<line x1="30" x2="' + W + '" y1="' + y(m) + '" y2="' + y(m) + '" stroke="#dc3c3d" stroke-dasharray="4 3"/><text x="' + (W - 2) + '" y="' + (y(m) - 4) + '" text-anchor="end" fill="#a32d2d" font-weight="700">' + m + $t(' м</text>'); });
    s += '<rect id="logcur" x="' + (X.l - 2) + '" y="-50" width="' + (W - X.l) + '" height="10" fill="none" stroke="#f2a600" stroke-width="1.6" rx="3"/>';
    return s + '</svg>';
  }
  function drawLogCursor() { const r = $('logcur'); if (!r) return; const s = S.samples[S.cur]; r.setAttribute('y', s && s.f != null ? LOGY.top + s.f * LOGY.px - 5 : -50); }
  function rowsView() {
    const q = S.q.trim().toLowerCase();
    return S.samples.map((s, i) => [s, i]).filter(([s]) => {
      if (S.filt === 'on' && !s.tests.size) return false; if (S.filt === 'off' && s.tests.size) return false; if (S.filt === 'man' && s.auto) return false;
      if (S.filt === 'diff' && (!s.prev || pkgOf(s.prev) === pkgOf(s.tests))) return false;
      if (S.grp && s.grp !== S.grp) return false; if (q && !s.sid.toLowerCase().includes(q)) return false; return true;
    });
  }
  function drawTable(scroll) {
    const prev = S.samples.some((s) => s.prev), rv = rowsView();
    let h = $t('<table class="tbl g"><thead><tr><th><input type="checkbox" id="chkAll"></th><th>Дээж</th><th class="num">Гүн, м</th><th class="num">Зуз.</th><th>Лит.</th><th>Бүс</th>') + (S.samples.some((s) => s.r != null) ? '<th>R</th>' : '') + $t('<th>Төлөв</th>') + T.map((t) => '<th class="t">' + t.n + '</th>').join('') + (prev ? $t('<th>Өмнө</th>') : '') + '<th></th></tr></thead><tbody>';
    const hasR = S.samples.some((s) => s.r != null);
    h += '<tr class="tot"><td></td><td colspan="' + (hasR ? 6 : 5) + $t('">Нийт · ') + S.samples.filter((s) => s.tests.size).length + ' / ' + S.samples.length + $t(' дээж</td>') + T.map((t) => '<td class="t">' + S.samples.filter((s) => s.tests.has(t.k)).length + '</td>').join('') + (prev ? '<td></td>' : '') + '<td></td></tr>';
    rv.forEach(([s, i]) => {
      const short = s.sid.replace(/^.*-GT-?/i, '');
      h += '<tr data-i="' + i + '" class="' + (s.tests.size ? '' : 'res') + (i === S.cur ? ' cur' : '') + '"><td><input type="checkbox" data-c="' + i + '"' + (S.checked.has(i) ? ' checked' : '') + '></td><td class="sid" title="' + esc(s.sid) + '">' + esc(short || s.sid) + (s.photo === false ? $t(' <span title="зураггүй" style="color:#c97a00">◌</span>') : '') + '</td><td class="num">' + fmt(s.f, 2) + '–' + fmt(s.t, 2) + '</td><td class="num">' + fmt(s.thk, 2) + '</td><td>' + lithTag(s.lith) + '</td><td title="' + esc((ZN[s.zone] || '') + (s.zoneInf ? $t(' (тооцоолсон)') : '')) + '">' + zoneTag(s.zone) + '</td>' +
        (hasR ? '<td>' + (s.r != null ? '<span class="rlv" style="background:' + RC[s.r - 1] + '">R' + s.r + '</span>' : '') + '</td>' : '') + '<td>' + esc(condMn(s.cond)) + triMark(s) + '</td>' +
        T.map((t) => '<td class="t" data-k="' + t.k + '">' + (s.tests.has(t.k) ? '<span style="background:' + t.c + '"' + (s.prev && s.prev.has(t.k) ? ' class="pv"' : '') + '></span>' : '<span class="e' + (s.prev && s.prev.has(t.k) ? ' pv' : '') + '"></span>') + '</td>').join('') +
        (prev ? '<td class="pvc">' + (s.prev ? ['U', 'T', 'S', 'L'].filter((c) => pkgOf(s.prev).includes(c)).map((c) => '<i style="background:' + PKG[c].c + '" title="' + PKG[c].n + '"></i>').join('') : '') + '</td>' : '') + '<td>' + (s.auto ? '' : $t('<span class="man">гараар</span>')) + '</td></tr>';
    });
    h += '</tbody></table>';
    const tw = $('tw'); tw.innerHTML = h;
    if (scroll && S.cur != null) { const row = tw.querySelector('tr[data-i="' + S.cur + '"]'); if (row) row.scrollIntoView({ block: 'center' }); }
    tw.onclick = (e) => {
      const cb = e.target.closest('input[data-c]'); if (cb) { const i = +cb.dataset.c; if (cb.checked) S.checked.add(i); else S.checked.delete(i); $('bulk').options[0].textContent = $t('Сонгосонд (') + S.checked.size + ')…'; return; }
      if (e.target.id === 'chkAll') { rowsView().forEach(([, i]) => (e.target.checked ? S.checked.add(i) : S.checked.delete(i))); drawTable(); $('bulk').options[0].textContent = $t('Сонгосонд (') + S.checked.size + ')…'; return; }
      const tr = e.target.closest('tr[data-i]'); if (!tr) return; const i = +tr.dataset.i; const td = e.target.closest('td.t');
      if (td && e.target.tagName === 'SPAN') { toggle(S.samples[i], td.dataset.k); S.cur = i; refreshAfterEdit(); return; }
      S.cur = i; tw.querySelectorAll('tr.cur').forEach((r) => r.classList.remove('cur')); tr.classList.add('cur'); drawDet(); drawLogCursor(); openDet();
    };
    drawLogCursor();
  }
  function refreshAfterEdit() { const st = $('tw').scrollTop; renderMake(); $('tw').scrollTop = st; }
  function sampleObj(s) { return { sid: s.sid, hole: s.hole || holeOf(s.sid) || S.hole, f: s.f, t: s.t, thk: s.thk, lith: s.lith, zone: s.zone, zoneInf: s.zoneInf, r: s.r, wth: s.wth, cond: s.cond, grp: s.grp, grpN: S.samples.filter((x) => x.grp === s.grp).length, lab: s.lab, cp: s.cp, ns: s.ns, photo: s.photo, tests: s.tests, prev: s.prev, why: s.why, com: s.com, oid: s.oid }; }
  function drawDet() {
    const s = S.samples[S.cur]; const box = $('det'); if (!box) return;
    if (!s) { box.innerHTML = $t('<div class="sp"><div class="phv"><div class="phv-none">Лог эсвэл хүснэгтээс дээж сонгоно уу</div></div></div>'); return; }
    const o = sampleObj(s); box.innerHTML = photoPanel(o, { edit: true, close: true, nav: true });
    bindPhoto(box, { close: () => $('mkcard').classList.remove('sd'), nav: (d) => stepMake(d), again: () => { if (S.samples[S.cur] === s) drawDet(); } }, o);
    const ch = box.querySelector('.chips'); if (ch) ch.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; toggle(s, b.dataset.k); refreshAfterEdit(); };
  }
  function stepMake(d) {
    const rv = rowsView(); if (!rv.length) return; let k = rv.findIndex(([, i]) => i === S.cur); k = k < 0 ? 0 : Math.max(0, Math.min(rv.length - 1, k + d)); S.cur = rv[k][1];
    const tw = $('tw'); if (!tw) return; tw.querySelectorAll('tr.cur').forEach((r) => r.classList.remove('cur')); const tr = tw.querySelector('tr[data-i="' + S.cur + '"]'); if (tr) { tr.classList.add('cur'); tr.scrollIntoView({ block: 'nearest' }); }
    drawDet(); drawLogCursor();
  }

  /* ---------- дээжийн зураг: «Чулуулгийн дээжлэлт»-ийн хавсралт («Дээжийн жагсаалт»-ын загвар) ---------- */
  const PIDX = new Map();   // олон зурагтай дээж: Sample ID → харуулж буй зургийн дугаар
  function blobUrl(url) {
    if (BLOBS.has(url)) return BLOBS.get(url);
    const pr = API.blob(url).then((b) => { if (b && b.type && !/^image\//i.test(b.type)) throw new Error('not image'); return URL.createObjectURL(b); });
    pr.catch(() => BLOBS.delete(url)); BLOBS.set(url, pr); return pr;
  }
  const bigUrl = (p) => p.url + (p.url.includes('?') ? '&' : '?') + 'w=1600';
  const passHref = (sid) => (window.ETT && window.ETT.sampleHref ? window.ETT.sampleHref(sid) : '../sample-list/?sample=' + encodeURIComponent(sid) + '#samples');
  function photoPanel(o, opt) {
    opt = opt || {};
    const kv = (k, v) => (v ? '<div class="kv"><span class="k">' + k + '</span><span>' + v + '</span></div>' : '');
    const st = o.oid == null ? false : photoOf(o), list = st === true ? ATT.get(o.oid) : [], noPh = st === false;
    const pi = Math.min(PIDX.get(o.sid) || 0, Math.max(0, list.length - 1));
    let h = '<div class="sp">' + (opt.close ? $t('<button type="button" class="sp-x" title="Хаах (Esc)">✕</button>') : '') +
      '<div class="phv">' + (noPh ? '<div class="phv-none">' + (o.oid == null ? $t('Энэ дээж «Чулуулгийн дээжлэлт»-д олдсонгүй — зураггүй') : $t('Зураг хавсаргаагүй — дээжийг шалгаж баталгаажуулна')) + '</div>'
        : '<div class="phv-img"><div class="phv-none"><span class="spin" aria-hidden="true"></span>&nbsp; ' + $t('Зураг ачаалж байна…') + '</div></div>' +
        (list.length > 1 ? $t('<div class="phv-pg"><button type="button" data-pg="-1" title="Өмнөх зураг">‹</button><span>') + (pi + 1) + ' / ' + list.length + $t('</span><button type="button" data-pg="1" title="Дараагийн зураг">›</button></div>') : '')) +
      (noPh ? '<div class="phv-id">' + esc(o.sid) + '</div>' : '') +
      (noPh ? '' : $t('<div class="phv-zoom"><button type="button" data-pz="-" title="Жижигрүүлэх">−</button><span class="pz">100%</span><button type="button" data-pz="+" title="Томруулах">+</button><button type="button" data-pz="fs" title="Бүтэн дэлгэцээр">⤢</button></div>')) + '</div>' +
      '<div class="sp-info"><div class="sp-h"><h3 title="' + esc(o.sid) + '">' + esc(o.sid) + '</h3>' + (opt.nav ? $t('<span class="sp-nav"><button type="button" data-nav="-1" title="Өмнөх дээж (↑)">‹</button><button type="button" data-nav="1" title="Дараагийн дээж (↓)">›</button></span>') : '') + '</div>' +
      '<div class="sp-m">' + esc(o.hole || holeOf(o.sid)) + ' · ' + fmt(o.f, 2) + '–' + fmt(o.t, 2) + $t(' м (') + fmt(o.thk, 2) + $t(' м)') + (o.oid != null ? ' · <a class="sp-link" href="' + esc(passHref(o.sid)) + '" target="_blank" rel="noopener">' + $t('Дээжийн паспорт ↗') + '</a>' : '') + '</div>' +
      '<div class="sp-g">' + kv($t('Бүс'), o.zone ? zoneTag(o.zone) + ' ' + esc(ZN[o.zone] || '') + (o.zoneInf ? $t(' <span class="sm">(тооц.)</span>') : '') : '–') + kv($t('Чулуулаг'), lithTag(o.lith) + ' ' + esc(LN[o.lith] || '')) +
      kv($t('Хатуулаг'), o.r != null ? 'R' + o.r + ' · ' + esc(rcls(o.r)) : '') + kv($t('Өгөршил'), o.wth ? esc(o.wth + (WTH[o.wth] ? ' · ' + WTH[o.wth] : '')) : '') + kv($t('Бүтэн байдал'), o.cond ? esc(condMn(o.cond)) : '') +
      kv($t('Бүлэг'), o.grp ? esc(grpLbl(o.grp)) + (o.grpN ? ' <span class="sm">(' + o.grpN + ')</span>' : '') : '') + kv('Lab ID', esc(o.lab || '')) + kv($t('Даралт'), o.cp || o.ns ? esc([o.cp, o.ns].filter(Boolean).join(' · ')) : '') + '</div>';
    if (opt.edit) {
      h += $t('<div class="sp-t"><span class="k">Шинжилгээ</span><span class="chips">') + T.map((t) => '<button type="button" data-k="' + t.k + '" class="' + (o.tests.has(t.k) ? 'on' : '') + '"><i style="background:' + (o.tests.has(t.k) ? t.c : '#dde3e8') + '"></i>' + t.n + '</button>').join('') + '</span></div>';
      if (o.prev) h += $t('<div class="sp-why"><b>Өмнө:</b> ') + esc(tnames(o.prev)) + '</div>';
      h += $t('<div class="sp-why"><b>Яагаад:</b> ') + esc((o.why || []).map(whyTxt).join('; ') || $t('адил төстэй дээж ойрхон шинжилгээтэй, эсвэл нөхцөл хангаагүй тул нөөц')) + '</div>' + triNote(o, o.tests);
    } else if (opt.past) {
      let dn = '';
      if (o.done && o.prev && o.prev.size) { const dd = [...o.prev].filter((k) => o.done.has(k)); dn = dd.length + ' / ' + o.prev.size + (dd.length < o.prev.size ? $t(' · үлдсэн: ') + esc(T.filter((t) => o.prev.has(t.k) && !o.done.has(t.k)).map((t) => t.n).join(', ')) : ''); }
      h += '<div class="sp-l">' + kv($t('Захиалсан'), esc(tnames(o.prev))) + kv($t('Шинэ дүрмээр'), esc(tnames(o.tests))) + kv($t('Хийгдсэн'), dn) + kv($t('Тэмдэглэл'), esc(o.com || '')) + '</div>' + triNote(o, o.prev);
    }
    h += '<div class="sp-ft">' + (noPh ? '' : $t('<button type="button" class="btn sm" data-pz="fs">Бүтэн дэлгэцээр</button>')) + '<span class="hint">' + (noPh ? '' : $t('Дугуйгаар томруулж, чирж зөөнө · 2 дарвал томорно · ')) + (opt.keys || '↑ ↓') + $t(' дараагийн дээж</span></div></div></div>');
    return h;
  }
  // Зургийг ачаалж .phv-img-д тавина; хавсралтын жагсаалт хараахан ирээгүй бол ирэхэд нь самбарыг дахин зурна
  function fillPhoto(root, o, again) {
    const box = root.querySelector('.phv-img'); if (!box) return;
    const fail = () => { if (box.isConnected) box.innerHTML = '<div class="phv-none">' + $t('Зураг ачаалж чадсангүй') + '</div>'; };
    const st = o.oid == null ? false : photoOf(o);
    if (st === null) { attFor([o.oid]).then(() => { if (!box.isConnected) return; if (photoOf(o) === null) fail(); else if (again) again(); }); return; }
    if (st !== true) return;
    const list = ATT.get(o.oid), p = list[Math.min(PIDX.get(o.sid) || 0, list.length - 1)];
    blobUrl(bigUrl(p)).catch(() => blobUrl(p.url)).then((u) => { if (box.isConnected) box.innerHTML = '<img alt="' + esc(o.sid) + '" src="' + u + '" draggable="false">'; }).catch(fail);
  }
  function bindPhoto(root, on, o) {
    on = on || {}; const pv = root.querySelector('.phv'), img = root.querySelector('.phv-img'), lab = root.querySelector('.pz');
    root.querySelectorAll('[data-nav]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); if (on.nav) on.nav(+b.dataset.nav); }));
    const xb = root.querySelector('.sp-x'); if (xb) xb.onclick = (e) => { e.stopPropagation(); if (on.close) on.close(); };
    root.querySelectorAll('[data-pg]').forEach((b) => (b.onclick = (e) => {
      e.stopPropagation(); const n = o ? (ATT.get(o.oid) || []).length : 0; if (!n) return;
      PIDX.set(o.sid, ((PIDX.get(o.sid) || 0) + +b.dataset.pg + n) % n); if (on.again) on.again();
    }));
    if (o) fillPhoto(root, o, on.again);
    if (!pv || !img) return;
    let z = 1, x = 0, y = 0, dn = null;
    const apply = () => { img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')'; if (lab) lab.textContent = Math.round(z * 100) + '%'; pv.classList.toggle('zoomed', z > 1.001); };
    const clamp = () => { const w = pv.clientWidth, hh = pv.clientHeight; x = Math.min(0, Math.max(w - w * z, x)); y = Math.min(0, Math.max(hh - hh * z, y)); };
    const zoomAt = (nz, cx, cy) => { nz = Math.max(1, Math.min(8, nz)); const rc = pv.getBoundingClientRect(), px = cx - rc.left, py = cy - rc.top; x = px - (px - x) * nz / z; y = py - (py - y) * nz / z; z = nz; clamp(); apply(); };
    const mid = () => { const rc = pv.getBoundingClientRect(); return [rc.left + rc.width / 2, rc.top + rc.height / 2]; };
    pv.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY); }, { passive: false });
    pv.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; zoomAt(z > 1.01 ? 1 : 2, e.clientX, e.clientY); });
    pv.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || z <= 1.001) return; dn = { px: e.clientX - x, py: e.clientY - y }; pv.setPointerCapture(e.pointerId); pv.classList.add('drag'); });
    pv.addEventListener('pointermove', (e) => { if (!dn) return; x = e.clientX - dn.px; y = e.clientY - dn.py; clamp(); apply(); });
    const up = () => { dn = null; pv.classList.remove('drag'); }; pv.addEventListener('pointerup', up); pv.addEventListener('pointercancel', up);
    pv.addEventListener('fullscreenchange', () => { z = 1; x = 0; y = 0; apply(); });
    root.querySelectorAll('[data-pz]').forEach((b) => (b.onclick = (e) => {
      e.stopPropagation(); const k = b.dataset.pz, [cx, cy] = mid();
      if (k === '+') zoomAt(z * 1.25, cx, cy); else if (k === '-') zoomAt(z / 1.25, cx, cy);
      else if (document.fullscreenElement) document.exitFullscreen(); else if (pv.requestFullscreen) pv.requestFullscreen().catch(() => pv.classList.toggle('fsx')); else pv.classList.toggle('fsx');
    }));
  }
  function whyTxt(w) {
    if (!Array.isArray(w)) return String(w || '');
    switch (w[0]) {
      case 'triG': return $f('Гурван тэнх. б.б. — бүлгийн төлөөлөл ({0})', grpLbl(w[1]));
      case 'triS': return $f('Гурван тэнх. б.б. — {0} м тутамд', w[1]);
      case 'triF': return $f('Гурван тэнх. б.б. — бүлгийн төлөөлөл ({0}); 1 бүтэн дээж алга тул 1 ан цавтай, ≥ {1} см', grpLbl(w[1]), cmTxt(triFracMm()));
      case 'baseB': return $f('Үндсэн багц ({0})', bandLbl(w[1]));
      case 'baseT': return $f('Үндсэн багц — {0}%-ийг хангах', w[1]);
      case 'dshG': return $t('Шилжилт б.б. — бүлгийн төлөөлөл');
      case 'slkZ': return $f('У. задрах тэсвэр, Ч. мэдрэмтгий — {0} бүс', w[1]) + (w[2] ? ' ' + $t('(тооцоолсон)') : '');
      case 'slkMS': return $t('У. задрах тэсвэр, Ч. мэдрэмтгий — MS дээж');
      case 'slkST': return $t('У. задрах тэсвэр — бусад туршилтын бутарсан үлдэгдэлд');
      case 'man': return $t('Гараар засварласан');
    }
    return w.join(' ');
  }

  /* ---------- цооног сонгох: Дээжийн бүртгэл («Чулуулгийн дээжлэлт»)-ийн өрөмдсөн цооног ---------- */
  const normHole = (h) => String(h || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_');
  const ubDate = (ms) => (ms ? new Date(ms + 8 * 3600e3).toISOString().slice(0, 10) : '');
  function pickLbl() {
    if (!S.src) return '<b>' + $t('Цооног сонгох') + '</b><i aria-hidden="true">▾</i>';
    const d = Math.max(0, ...S.samples.map((s) => s.t || 0));
    return '<b>' + esc(S.hole) + '</b><span>' + S.samples.length + ' ' + $t('дээж') + ' · ' + fmt(d, 0) + $t(' м') + '</span><i aria-hidden="true">▾</i>';
  }
  function pickRows() {
    const rows = ETT.holes.map((h) => {
      const sh = WO.find((x) => x.name === h.h), set = sh ? new Set(sh.rows.map((r) => normSid(r.sid))) : null;
      return { src: 'ett:' + h.h, h: h.h, n: h.samples.length, d: Math.max(0, ...h.samples.map((s) => s.t || 0)), last: h.last, ord: set ? h.samples.filter((s) => set.has(normSid(s.sid))).length : null };
    });
    const have = new Set(ETT.holes.map((h) => h.h));
    WO.filter((sh) => !have.has(sh.name)).forEach((sh) => rows.push({ src: 'wo:' + sh.name, h: holeLbl(sh.name), n: null, d: Math.max(0, ...sh.rows.map((r) => r.t || 0)), last: 0, ord: sh.rows.length, only: true }));
    return rows;
  }
  let PICK = null;
  function closePicker() { if (!PICK) return; PICK.remove(); PICK = null; document.removeEventListener('pointerdown', pickOut, true); const b = $('hpBtn'); if (b) b.setAttribute('aria-expanded', 'false'); }
  function pickOut(e) { if (PICK && !PICK.contains(e.target) && !e.target.closest('#hpBtn')) closePicker(); }
  function openPicker() {
    if (PICK) { closePicker(); return; }
    const b = $('hpBtn'); if (!b) return;
    const p = document.createElement('div'); p.className = 'hpp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', $t('Өрөмдсөн цооног'));
    p.innerHTML = '<div class="hpp-h"><b>' + $t('Өрөмдсөн цооног') + '</b><span class="sm">' + $t('Дээжийн бүртгэлээс') + ' · ' + ETT.holes.length + '</span><input type="search" id="hpQ" placeholder="' + $t('Цооног хайх') + '" autocomplete="off"></div>' +
      '<div class="hpp-b" id="hpB"></div><p class="hint">' + $t('«Захиалга» — өмнөх захиалгад орсон дээж / цооногийн бүх дээж. Цооног сонгоход бүх дээж нь ачаалагдаж, дүрмээр санал болгоно.') + '</p>';
    document.body.appendChild(p); PICK = p; b.setAttribute('aria-expanded', 'true');
    const r = b.getBoundingClientRect();
    p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + 'px'; p.style.top = (r.bottom + 6) + 'px';
    p.style.maxHeight = Math.max(280, innerHeight - r.bottom - 18) + 'px';
    const q = $('hpQ');
    const draw = () => {
      const s = normHole(q.value), rows = pickRows().filter((x) => !s || normHole(x.h).includes(s));
      $('hpB').innerHTML = rows.length ? '<table class="tbl hpt"><thead><tr><th>' + $t('Цооног') + '</th><th class="num">' + $t('Дээж') + '</th><th class="num">' + $t('Гүн, м') + '</th><th>' + $t('Сүүлд дээжилсэн') + '</th><th>' + $t('Захиалга') + '</th></tr></thead><tbody>' +
        rows.map((x) => '<tr data-src="' + esc(x.src) + '" class="' + (x.src === S.src ? 'on' : '') + '"><td class="hole">' + esc(x.h) + '</td><td class="num">' + (x.n == null ? '–' : x.n) + '</td><td class="num">' + fmt(x.d, 0) + '</td><td>' + (x.last ? ubDate(x.last) : '–') + '</td><td>' +
          (x.only ? '<span class="sm">' + $t('зөвхөн захиалга') + ' · ' + x.ord + '</span>' : x.ord == null ? '<span class="sm">–</span>' : '<span class="pill ' + (x.ord < x.n ? 'wn' : 'ok') + '">' + x.ord + ' / ' + x.n + '</span>') + '</td></tr>').join('') + '</tbody></table>'
        : '<p class="hint">' + $t('Цооног олдсонгүй') + '</p>';
    };
    draw(); q.addEventListener('input', draw); q.focus();
    q.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closePicker(); b.focus(); } if (e.key === 'Enter') { const tr = $('hpB').querySelector('tr[data-src]'); if (tr) pickSrc(tr.dataset.src); } });
    $('hpB').addEventListener('click', (e) => { const tr = e.target.closest('tr[data-src]'); if (tr) pickSrc(tr.dataset.src); });
    setTimeout(() => document.addEventListener('pointerdown', pickOut, true), 0);
  }
  function pickSrc(src) { closePicker(); loadSource(src); renderMake(); window.scrollTo(0, 0); toast($f('{0} сонгогдлоо — «Үүсгэх» дарна уу', S.hole)); }
  // ?hole=BTEBH_26006 — бусад хэрэгслийн «Захиалгын хуудас» холбоосоос
  function applyDeep() {
    const d = window.ETT && window.ETT.takeDeepLink ? window.ETT.takeDeepLink() : null;
    if (!d || !d.hole) return;
    const h = ETT.holes.find((x) => normHole(x.h) === normHole(d.hole)), sh = h ? null : WO.find((x) => normHole(x.name) === normHole(d.hole));
    if (!h && !sh) { setTimeout(() => toast($f('{0} цооног дээжийн бүртгэлд олдсонгүй', d.hole)), 300); return; }
    S.tab = 'make'; loadSource(h ? 'ett:' + h.h : 'wo:' + sh.name);
    try { history.replaceState(null, '', location.pathname + location.search + '#make'); } catch (e) { /* файл:// */ }
  }
  /* ---------- Excel: ExcelJS (../shared/lib), хэрэгтэй үед л ачаална ---------- */
  let XLP = null;
  function excel() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    if (XLP) return XLP;
    XLP = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = '../shared/lib/exceljs.min.js';
      s.onload = () => (window.ExcelJS ? res(window.ExcelJS) : rej(new Error('ExcelJS')));
      s.onerror = () => { XLP = null; rej(new Error('ExcelJS')); };
      document.head.appendChild(s);
    });
    return XLP;
  }
  /* ---------- Excel (лабын загвар) ---------- */
  const HDR = ['Hole ID', 'Sample ID', 'From', 'To', 'Thk', 'Lab ID', 'Lithology'].concat(T.map((t) => t.x)).concat(['Conf. Pre.', 'Normal Stress', 'Note', 'Comment']);
  const sheetName = (s, used) => { let b = String(s || 'Sheet').replace(/[[\]:*?/\\]/g, '_').slice(0, 31) || 'Sheet', n = b, i = 2; while (used.has(n)) n = b.slice(0, 28) + ' ' + i++; used.add(n); return n; };
  async function saveXlsx(sheets, fname) {
    const X = await excel(), wb = new X.Workbook(), used = new Set();
    sheets.forEach((sh) => {
      const ws = wb.addWorksheet(sheetName(sh.name, used));
      sh.aoa.forEach((r) => ws.addRow(r.map((v) => (v == null ? null : v))));
      (sh.cols || []).forEach((w, i) => (ws.getColumn(i + 1).width = w));
      if (sh.bold) sh.bold.forEach((rn) => (ws.getRow(rn).font = { bold: true }));
    });
    const buf = await wb.xlsx.writeBuffer();
    dl(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname + '.xlsx');
  }
  const csvOf = (aoa) => aoa.map((r) => r.map((v) => (v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v)).join(',')).join('\r\n');
  async function exportLab(hole, rows, c) {
    const aoa = [HDR].concat(rows.map((r) => [r.hole || hole, r.sid, r.f, r.t, r.thk, r.lab || null, r.lith || null].concat(T.map((t) => (r.tests.has(t.k) ? 1 : null))).concat([r.cp || null, r.ns || null, null, r.com || null])));
    const fname = String(hole).replace(/[^\wА-Яа-яЁёӨөҮү .-]/g, '_') + ' Zakhialgiin khuudas';
    const sheets = [{ name: hole || 'Sheet1', aoa, cols: HDR.map((h, i) => (i === 1 ? 20 : i >= 17 ? 16 : 11)), bold: [1] }];
    if (c) {
      const info = [[$t('Захиалгын хуудас — ') + hole], [], [$t('Огноо'), new Date().toISOString().slice(0, 10)], [$t('Бэлтгэсэн'), S.prep || ''], [$t('Хянасан'), S.rev || ''], [],
        [$t('Шалгуур'), $t('Утга'), $t('Зорилт')], [$t('Үндсэн багц') + (R.countTri ? $t(' (гурван тэнхлэг орно)') : ''), c.pB + '%', '≥ ' + R.baseTarget + '%'], [$t('Гүнээр (') + [0, 1, 2].filter((k) => c.nBand[k]).map(bandLbl).join(' → ') + ')', c.pBand.filter((v, k) => c.nBand[k]).map((v) => (v == null ? '–' : v + '%')).join(' → '), $t('доош нягт')],
        [$t('Бүлгийн төлөөлөл'), (c.groups.length - c.miss.length) + ' / ' + c.groups.length, $t('бүгд')], [list(R.slkZones).join('/') + $t(' бүсийн усанд задрах тэсвэр'), c.zN ? c.zS + ' / ' + c.zN : '–', R.zonePct + '%'], [$t('MS-ийн усанд задрах тэсвэр'), c.ms ? c.msS + ' / ' + c.ms : '–', '≥ ' + R.msPct + '%'], [$t('Шинжилгээтэй дээж'), c.tested + ' / ' + c.N, ''], [$t('Гараар засварласан'), c.man, '']].concat(c.triBad ? [[$t('Гурван тэнх. б.б. тохиромжгүй дээж дээр'), c.triBad, '0']] : []).concat(c.triFr ? [[$t('Гурван тэнх. б.б. 1 ан цавтай дээж дээр'), c.triFr, $t('зургаар шалгах')]] : []).concat([[],
        [$t('Шинжилгээ'), $t('Тоо')]].concat(T.map((t) => [t.x, rows.filter((r) => r.tests.has(t.k)).length])).concat([[], [$t('Дүрэм')], [$t('Гүнээр (0–') + R.split + ' / ' + R.split + '–' + R.split2 + ' / ' + R.split2 + $t('+ м), %'), R.rateS + ' / ' + R.rateD + ' / ' + R.rateV], [$t('Гурван тэнхлэгийн шахалтын бат бөхийн алхам, м'), R.triS + ' / ' + R.triD], [$t('Гурван тэнхлэгийн шахалтын бат бөхийн дээж'), $f('1 бүтэн, ≥ {2} см ({0} × {1} мм + зүсэлт)', R.triN, R.triLen, cmTxt(triMm())) + (R.triFrac ? $f('; зайлшгүй үед 1 ан цавтай ≥ {0} см', cmTxt(triFracMm())) : '')], [$t('Шилжилт б.б. бүлэг бүрээс'), R.dshPer], [$t('Даралт, МПа'), '< ' + R.split + $t(' м: ') + R.pS + ' | ' + R.split + '–' + R.split2 + $t(' м: ') + R.pD + ' | ≥ ' + R.split2 + $t(' м: ') + R.pV]]));
      sheets.push({ name: $t('Мэдээлэл'), aoa: info, cols: [36, 22, 14], bold: [1, 7] });
    }
    try { await saveXlsx(sheets, fname); toast(fname + '.xlsx'); }
    catch (e) { dl(new Blob(['﻿' + csvOf(aoa)], { type: 'text/csv' }), fname + '.csv'); toast($t('Excel хадгалагч ачаалагдсангүй — CSV татлаа')); }
  }
  async function exportPastTable(stats) {
    const aoa = [[$t('Захиалга'), $t('Гүн, м'), $t('Дээж'), $t('Шинжилгээтэй'), $t('Үндсэн багц %'), bandLbl(0) + ' %', bandLbl(1) + ' %', bandLbl(2) + ' %', $t('Гурван тэнх. б.б.'), $t('Шилжилт б.б.'), $t('У. задрах тэсвэр'), 'MS', $t('MS усанд задрах тэсвэр'), $t('Шинжилгээ'), $t('Хийгдсэн'), $t('Хийгдсэн %')]].concat(stats.map((r) => [holeLbl(r.name), r.dmax, r.N, r.tested, r.pB, r.pBand[0], r.pBand[1], r.pBand[2], r.cnt.tri, r.cnt.dsh, r.cnt.slk, r.ms, r.msS, r.tests, r.done, r.done == null ? null : pct(r.done, r.tests)]));
    const fname = LANG === 'en' ? 'Past work orders' : 'Umnukh zakhialga';
    try { await saveXlsx([{ name: $t('Өмнөх захиалга'), aoa, cols: [18].concat(aoa[0].slice(1).map(() => 12)), bold: [1] }], fname); toast(fname + '.xlsx'); }
    catch (e) { dl(new Blob(['﻿' + csvOf(aoa)], { type: 'text/csv' }), fname + '.csv'); toast($t('Excel хадгалагч ачаалагдсангүй — CSV татлаа')); }
  }
  function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  /* ---------- 3. Дүрэм ба зарчим ---------- */
  function renderRules() {
    $('aside').innerHTML = $t('<div class="ahd">Дүрэм ба зарчим</div><div class="sec"><p class="hint" style="margin:0">Энд өөрчилсөн тохиргоо «Захиалга бэлдэх» болон «Өмнөх захиалга»-ын шалгуурт шууд үйлчилнэ. «Захиалга бэлдэх» табд «Санал болгох» дарж шинэчилнэ.</p><button class="btn w" type="button" id="rReset">↺ Анхдагч руу буцаах</button></div>');
    const n = (k, unit, step) => '<input type="number" data-r="' + k + '" value="' + R[k] + '" step="' + (step || 'any') + '" min="0">' + (unit ? ' ' + unit : '');
    const tx = (k) => '<input type="text" data-r="' + k + '" value="' + esc(R[k]) + '">';
    let h = $t('<div class="rgrid"><div class="card rcard"><h3>Ерөнхий зааварчилгаа</h3><ol>') +
      $t('<li>Дээжийн фото зураг, литологийн багана, литологийн үндсэн тодорхойлолт; нэмэлтээр каротаж.</li><li>Төлөөлөл болох дээжийг литологийн болон хатуулгийн бүс бүрээс сонгоно.</li>') +
      $t('<li>Адил шинжтэй дээжийг алгасна, ялангуяа 0–300 м-т; 300 м-ээс доош туршилтыг түлхүү хийнэ.</li><li>Нийт дээжийн ≥ 70%-д багц туршилт: нягт, чийг, нэг тэнхлэгийн шахалтын бат бөх, суналтын бат бөх.</li>') +
      $t('<li>Усанд задрах тэсвэр, чийгэнд мэдрэмтгий байдлыг IF, IR, MF, MR бүсийн дээжинд заавал, мөн ихэнх MS дээжинд (бүхэл, бутарсан) хийнэ; бусад туршилтын бутарсан үлдэгдэлд хийж болно.</li><li>') + $f('Гурван тэнхлэгийн шахалтын бат бөхийн 1 туршилтад {0} дээж (тус бүр {1} мм) зүсдэг тул 1 бүтэн, ≥ {2} см (зүсэлтийн илүүтэй) дээж сонгоно. 1 ан цавтай дээжийг зөвхөн бүлэгт бүтэн дээж байхгүй, зайлшгүй үед, ≥ {3} см бол авна (ан цав хаана ч байсан {0} × {1} мм гарна) — зургаас шалгана. 2 ба түүнээс олон хэсэгтэй, хагархай, төлөв тодорхойгүй дээж дээр хийхгүй.', R.triN, R.triLen, cmTxt(triMm()), cmTxt(triFracMm())) + $t('</li></ol><p class="hint">Програм санал болгоно — ЭТТ-ийн мэргэжилтэн засварлаж, хянаж баталгаажуулна.</p></div>') +
      $t('<div class="card rcard"><h3>Тохиргоо</h3><table class="rt">') +
      $t('<tr><td>Үндсэн багц<span class="cn">нийт дээжийн</span></td><td>≥ ') + n('baseTarget', '%', 1) + '</td></tr>' +
      $t('<tr><td>Гурван тэнхлэгийн шахалтын бат бөхийг үндсэн багцад тооцох</td><td><input type="checkbox" data-r="countTri"') + (R.countTri ? ' checked' : '') + '></td></tr>' +
      $t('<tr><td>Гүний хил</td><td>') + n('split', $t('м'), 10) + '</td></tr>' +
      $t('<tr><td>Үндсэн багц — гүнээр, %<span class="cn">0–') + R.split + ' / ' + R.split + '–' + R.split2 + ' / ' + R.split2 + $t('+ м</span></td><td>') + n('rateS', '', 1) + ' ' + n('rateD', '', 1) + ' ' + n('rateV', '', 1) + '</td></tr>' +
      $t('<tr><td>Гурван тэнхлэгийн шахалтын бат бөхийн алхам<span class="cn">хилээс дээш / доош</span></td><td>') + n('triS') + ' / ' + n('triD', $t('м')) + '</td></tr>' +
      $t('<tr><td>Гурван тэнх. б.б. — хамгийн бага урт<span class="cn">1 бүтэн; дээжний урт + зүсэлт</span></td><td>') + n('triMin', $t('м'), 0.005) + '</td></tr>' +
      $t('<tr><td>Гурван тэнх. б.б. — 1 туршилтын дээж<span class="cn">тоо × урт</span></td><td>') + n('triN', '', 1) + ' × ' + n('triLen', $t('мм'), 1) + '</td></tr>' +
      $t('<tr><td>Гурван тэнх. б.б. — 1 ан цавтайг зайлшгүй үед<span class="cn">бүлэгт 1 бүтэн дээж байхгүй, ≥ ') + cmTxt(triFracMm()) + $t(' см</span></td><td><input type="checkbox" data-r="triFrac"') + (R.triFrac ? ' checked' : '') + '></td></tr>' +
      $t('<tr><td>Гурван тэнх. б.б. — литологи</td><td>') + tx('triLith') + '</td></tr>' +
      $t('<tr><td>UCS, BTS — хамгийн бага урт</td><td>') + n('ucsMin', $t('м'), 0.01) + '</td></tr>' +
      $t('<tr><td>Шинжлэхгүй литологи<span class="cn">үндсэн багцаас хасах</span></td><td>') + tx('excl') + '</td></tr>' +
      $t('<tr><td>Шилжилт б.б. — бүлэг бүрээс</td><td>') + n('dshPer', '', 1) + '</td></tr>' +
      $t('<tr><td>Шилжилт б.б. — литологи</td><td>') + tx('dshLith') + '</td></tr>' +
      $t('<tr><td>У. задрах тэсвэр — MS дээжийн</td><td>') + n('msPct', '%', 1) + '</td></tr>' +
      $t('<tr><td>У. задрах тэсвэр — бүсүүд<span class="cn">заавал хийх</span></td><td>') + tx('slkZones') + '</td></tr>' +
      $t('<tr><td>У. задрах тэсвэр — бүсийн дээжийн</td><td>') + n('zonePct', '%', 1) + '</td></tr>' +
      $t('<tr><td>У. задрах тэсвэр — ST-ийн үлдэгдэлд алхам<span class="cn">0 = унтраах</span></td><td>') + n('stStep', $t('м'), 1) + '</td></tr>' +
      $t('<tr><td>Бүс тооцоолох — дээвэр<span class="cn">IR / MR өргөн (бүсгүй дээжинд)</span></td><td>') + n('zIR', '', 0.1) + ' / ' + n('zMR', $t('м'), 0.1) + '</td></tr>' +
      $t('<tr><td>Бүс тооцоолох — ул<span class="cn">IF / MF өргөн</span></td><td>') + n('zIF', '', 0.1) + ' / ' + n('zMF', $t('м'), 0.1) + '</td></tr>' +
      $t('<tr><td>Нүүрсний дээжийг нэг давхарга гэж нэгтгэх зай</td><td>') + n('seamGap', $t('м'), 0.5) + '</td></tr>' +
      $t('<tr><td>Даралт (Conf. Pre. / Normal Stress), МПа<span class="cn">') + R.split + $t(' м хүртэл</span></td><td>') + tx('pS') + '</td></tr>' +
      $t('<tr><td>Даралт<span class="cn">') + R.split + $t(' м-ээс ') + R.split2 + $t(' м хүртэл</span></td><td>') + tx('pD') + '</td></tr>' +
      $t('<tr><td>Даралт — 2-р хил<span class="cn">энэ гүнээс доош (0 = унтраах)</span></td><td>') + n('split2', $t('м'), 10) + '</td></tr>' +
      $t('<tr><td>Даралт<span class="cn">') + R.split2 + $t(' м-ээс доош</span></td><td>') + tx('pV') + '</td></tr></table></div></div>';
    h += $t('<div class="card mt rcard"><h3>Шинжилгээний багц</h3><table class="cmp"><thead><tr><th>Багц</th><th>Шинжилгээ</th><th>Тохирох дээж</th><th>Тэмдэглэл</th></tr></thead><tbody>') +
      $t('<tr><td><b>Үндсэн (UCS + BTS)</b></td><td>Prep, Чийг, Нягт, Хувийн жин, UCS, BTS</td><td>бүтэн / 1 ан цавтай, ≥ ') + R.ucsMin + $t(' м; ') + esc(R.excl) + $t(' биш</td><td>0–') + R.split + $t(' м-т адил төстэйг алгасна</td></tr>') +
      $t('<tr><td><b>Гурван тэнх. б.б.</b></td><td>Prep, Чийг, Нягт, Хувийн жин, Triaxial</td><td>1 бүтэн, ≥ ') + cmTxt(triMm()) + $t(' см (') + R.triN + ' × ' + R.triLen + $t(' мм)') + (R.triFrac ? $t('; зайлшгүй үед 1 ан цавтай ≥ ') + cmTxt(triFracMm()) + $t(' см') : '') + '; ' + esc(R.triLith) + $t('</td><td>Conf. Pre. гүнээр</td></tr>') +
      $t('<tr><td><b>Шилжилт б.б.</b></td><td>Prep, Чийг, Нягт, Хувийн жин, Shear</td><td>ан цавтай / хагархай; ') + esc(R.dshLith) + $t('</td><td>Normal Stress гүнээр</td></tr>') +
      $t('<tr><td><b>У. задрах тэсвэр + Ч. мэдрэмтгий</b></td><td>Prep, Slake, Moist. Sens.</td><td>') + esc(list(R.slkZones).join(', ')) + $t(' бүсийн бүх дээж; ихэнх MS (бүхэл, бутарсан)</td><td>өөр багцтай давхар болно</td></tr>') +
      $t('<tr><td><b>Нөөц</b></td><td>—</td><td>адил төстэй, ойрхон дээж</td><td>дараа нэмж захиалж болно</td></tr></tbody></table>') +
      $t('<p class="hint">Дээжийн төлөв тодорхойгүй үед («Чулуулгийн дээжлэлт»-тэй тулгагдаагүй дээж) зөвхөн урт, литологиор шүүнэ; гурван тэнхлэгт сонгохгүй.</p></div>');
    h += $t('<div class="card mt rcard"><h3>Excel-ийн загвар</h3><p class="hint" style="margin:0 0 8px">ЭТТ-ийн захиалгын хуудастай ижил 21 багана — лабын нэгдсэн захиалгын файлд шууд хуулна. Lab ID = хэсгийн тоо (1/2/3/B), Comment = дээжийн төлөв. 2-р хуудас «Мэдээлэл»: бэлтгэсэн, хянасан, шалгуур, дүрэм.</p>') +
      '<div class="tblwrap"><table class="tbl" style="font-size:11.5px"><thead><tr>' + HDR.map((x) => '<th style="text-transform:none;letter-spacing:0">' + x + '</th>').join('') + '</tr></thead><tbody><tr><td>OBH_00001</td><td>OBH_00001-GT-005</td><td>23.11</td><td>23.70</td><td>0.59</td><td>1</td><td>ST</td><td>1</td><td>1</td><td>1</td><td>1</td><td>1</td><td>1</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td>1 piece solid</td></tr></tbody></table></div></div>';
    $('main').innerHTML = h;
    document.querySelectorAll('#main [data-r]').forEach((inp) => inp.addEventListener('change', () => { const k = inp.dataset.r; R[k] = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? Number(inp.value) : inp.value; S.dirty = true; toast($t('Тохиргоо хадгалагдлаа — «Санал болгох» дарж шинэчилнэ')); }));
    $('rReset').onclick = () => { R = Object.assign({}, DEF); S.dirty = true; renderRules(); toast($t('Анхдагч тохиргоо')); };
  }

  /* ---------- «Өмнөх захиалга»: эх сурвалжийн тайлбар ---------- */
  function srcInfo(stats) {
    const n = stats.reduce((a, r) => a + r.N, 0), m = WO.reduce((a, sh) => a + sh.rows.filter((r) => r.oid != null).length, 0), inf = WO.reduce((a, sh) => a + sh.rows.filter((r) => r.zoneInf).length, 0);
    const nd = WO.filter((sh) => sh.noDone).map((sh) => holeLbl(sh.name));
    return '<p class="hint" style="margin:0">' + $f('Өмнөх захиалга: ЭТТ-ийн «Захиалгын хуудас» хүснэгт — {0} захиалга, {1} дээж. Хийгдсэн шинжилгээг лаб тэмдэглэнэ.', stats.length, fmt(n)) + (nd.length ? ' ' + $f('Хийгдсэн тэмдэггүй: {0}.', esc(nd.join(', '))) : '') + '</p>' +
      '<p class="hint">' + $f('Литологи, бүс, хатуулаг, төлөв, зургийг «Чулуулгийн дээжлэлт»-ээс Sample ID-аар тулгасан: {0} / {1} дээж.', fmt(m), fmt(n)) +
      (inf ? ' ' + $f('Тулгагдаагүй {0} дээжийн бүсийг нүүрсний (CO) дээжээс тооцоолсон: дээвэр IR ≤ {1} м, MR дараагийн {2} м; ул IF ≤ {3} м, MF дараагийн {4} м.', fmt(inf), R.zIR, R.zMR, R.zIF, R.zMF) : '') + '</p>';
  }

  /* ---------- өгөгдөл ачаалах ---------- */
  const numv = (v) => (v == null || v === '' || !isFinite(+v)) ? null : +v;
  const normG = (g) => String(g || '').replace(/[{}]/g, '').toLowerCase();
  const ordered = (v) => v != null && String(v).trim() !== '' && String(v).trim() !== '0';
  const P_FIELDS = 'objectid,globalid,sample_date,drillhole_id,drillhole_id_other,CreationDate';
  const S_FIELDS = 'objectid,parentglobalid,sample_id,hole_id,hole_id_other,_from,_to,thk,sampling_unit,strenght,weathering,_condition,lith_coal,lith_coal_rock,lith_rock,CreationDate';
  const W_FIELDS = ['ObjectId', 'Hole_ID', 'Sample_ID', 'From_', 'To_', 'Thk', 'Lab_ID', 'Lithology', 'Conf_pre', 'Normal_stress'].concat(TK.map((k) => WOF[k]), TK.map((k) => 'Done_' + WOF[k])).join(',');
  async function queryAll(url, fields, ob) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, { where: '1=1', outFields: fields, returnGeometry: false, orderByFields: ob, resultOffset: off, resultRecordCount: 2000 });
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(feats.map((f) => f.attributes));
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  function ingest(parents, samples, orders) {
    const PAR = new Map(parents.map((a) => [normG(a.globalid), { hole: String((a.drillhole_id === 'other' ? a.drillhole_id_other : a.drillhole_id) || '').trim(), ms: a.sample_date || a.CreationDate || null }]));
    ETT.bySid = new Map(); const hm = new Map();
    samples.forEach((a) => {
      const p = PAR.get(normG(a.parentglobalid)) || null;
      const hole = String((a.hole_id === 'other' ? a.hole_id_other : a.hole_id) || (p && p.hole) || '').trim();
      const sid = String(a.sample_id || '').trim(); if (!sid) return;
      const f = numv(a._from), t = numv(a._to), th = numv(a.thk), rr = /R?([1-7])/i.exec(String(a.strenght || ''));
      const e = { oid: a.objectid, hole, sid, f, t, thk: th != null ? th : (f != null && t != null ? Math.round((t - f) * 100) / 100 : null),
        lith: String(a.lith_rock || a.lith_coal_rock || a.lith_coal || '').trim().toUpperCase(), cond: a._condition && a._condition !== 'other' ? String(a._condition) : '',
        r: rr ? +rr[1] : null, wth: a.weathering ? String(a.weathering) : '', zone: UNIT[a.sampling_unit] || '', ms: (p && p.ms) || a.CreationDate || 0 };
      ETT.bySid.set(normSid(sid), e);
      if (!hole || LAB_ONLY.has(hole.toUpperCase().replace(/\s+/g, '').replace(/-/g, '_'))) return;
      if (!hm.has(hole)) hm.set(hole, { h: hole, samples: [], last: 0 });
      const h = hm.get(hole); h.samples.push(e); if (e.ms > h.last) h.last = e.ms;
    });
    const by = new Map();
    orders.forEach((a) => {
      const sid = String(a.Sample_ID || '').trim(); if (!sid) return;
      const name = String(a.Hole_ID || '').trim() || holeOf(sid);
      if (!by.has(name)) by.set(name, { name, rows: [], noDone: true });
      const sh = by.get(name);
      if (TK.some((k) => a['Done_' + WOF[k]] != null)) sh.noDone = false;
      sh.rows.push(enrich({ hole: /^Бусад/.test(name) ? holeOf(sid) : name, sid, f: numv(a.From_), t: numv(a.To_), thk: numv(a.Thk), lab: a.Lab_ID == null ? '' : String(a.Lab_ID), lith: String(a.Lithology || '').trim().toUpperCase(),
        o: new Set(TK.filter((k) => ordered(a[WOF[k]]))), d: new Set(TK.filter((k) => +a['Done_' + WOF[k]] === 1)), cp: a.Conf_pre == null ? '' : String(a.Conf_pre), ns: a.Normal_stress == null ? '' : String(a.Normal_stress),
        com: '', cond: '', zone: '', zoneInf: false, r: null, wth: '', oid: null }));
    });
    WO = [...by.values()].sort((a, b) => (/^Бусад/.test(a.name) - /^Бусад/.test(b.name)) || a.name.localeCompare(b.name));
    WO.forEach((sh) => sh.rows.sort((a, b) => (a.f == null ? 1e9 : a.f) - (b.f == null ? 1e9 : b.f)));
    ETT.holes = [...hm.values()].sort((a, b) => b.last - a.last || a.h.localeCompare(b.h));
    ETT.holes.forEach((h) => { h.wo = by.has(h.h); h.samples.sort((a, b) => (a.f == null ? 1e9 : a.f) - (b.f == null ? 1e9 : b.f)); });
    LOADED = true; renderAsof();
  }
  function renderAsof() {
    const el = $('asof'); if (!el || !LOADED) return;
    el.textContent = $f('Өмнөх захиалга: {0} · {1} дээж · «Чулуулгийн дээжлэлт»: {2} цооног, {3} дээж', WO.length, fmt(WO.reduce((a, sh) => a + sh.rows.length, 0)), ETT.holes.length, fmt(ETT.holes.reduce((a, h) => a + h.samples.length, 0)));
  }
  function showError(msg) { const b = $('errbox'); if (!b) return; b.textContent = msg || ''; b.style.display = msg ? 'block' : 'none'; if (msg) $('loading').style.display = 'none'; }
  async function loadData() {
    const rb = $('refreshBtn'); if (rb) rb.disabled = true;
    try {
      const [ps, ss, ws] = await Promise.all([queryAll(CONFIG.svc + '/0', P_FIELDS, 'objectid'), queryAll(CONFIG.svc + '/1', S_FIELDS, 'objectid'), queryAll(CONFIG.wo, W_FIELDS, 'ObjectId')]);
      ingest(ps, ss, ws); showError(''); $('loading').style.display = 'none'; if (window.WOCORR) window.WOCORR.reset(); applyDeep(); render();
    } catch (e) { showError($f('Өгөгдөл ачаалж чадсангүй: {0}', (e && e.message) || e)); }
    finally { if (rb) rb.disabled = false; }
  }

  /* ---------- «Давхаргын тулгалт» (corr.js) ---------- */
  function renderCorr() {
    if (!window.WOCORR) { $('aside').innerHTML = ''; $('main').innerHTML = '<div class="card"><p class="hint" style="margin:0">' + $t('Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.') + '</p></div>'; return; }
    window.WOCORR.render({ lang: () => LANG, tab: () => S.tab, esc, fmt, pct, list, R: () => R, S: () => S, WO: () => WO, ETT: () => ETT, ZC, ZN, LC, LN, PKG, pkgOf, T, normSid, LAB_ONLY, api: () => API, portal: CONFIG.portalUrl, excel, toast });
  }

  /* ---------- хэл, эхлэл ---------- */
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = $t('Захиалгын хуудас') + ' · RegaPro';
    document.querySelectorAll('[data-i18n]').forEach((n) => { if (!n.dataset.mn) n.dataset.mn = n.textContent.trim(); n.textContent = $t(n.dataset.mn); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    const ub = $('userBtn'); if (ub && USER) ub.textContent = USER + ' · ' + $t('Гарах');
    renderAsof();
    if (window.ETT && window.ETT.setLang) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { if (LANG === b.dataset.lang) return; LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); render(); }));
    const rb = $('refreshBtn'); if (rb) rb.addEventListener('click', () => { if (API && window.WO_FIXTURE == null) loadData(); });
  }
  function boot() {
    applyI18n(); wire();
    const h = location.hash.slice(1); if (TABS.includes(h)) S.tab = h;
    render();
    if (window.WO_FIXTURE) {   // зөвхөн локал туршилтад (зохиомол өгөгдөл)
      const fx = window.WO_FIXTURE;
      API = {
        query: () => Promise.reject(new Error('fixture')),
        get: (url, q) => {
          if (/queryAttachments$/.test(url)) { const ids = String((q || {}).objectIds || '').split(',').map(Number); return Promise.resolve({ attachmentGroups: ids.filter((i) => fx.att[i]).map((i) => ({ parentObjectId: i, attachmentInfos: Array.from({ length: fx.att[i] }, (x, j) => ({ id: j + 1, contentType: 'image/jpeg' })) })) }); }
          return Promise.reject(new Error('fixture'));
        },
        blob: (url) => fetch(fx.photo(url)).then((r) => r.blob()),
        buf: () => Promise.reject(new Error('fixture'))
      };
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + $t('Гарах'); }
      ingest(fx.parents, fx.samples, fx.orders); $('loading').style.display = 'none'; applyDeep(); render();
      return;
    }
    if (typeof window.require !== 'function') { showError($t('Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        blob: (url) => esriRequest(url, { responseType: 'blob' }).then((r) => r.data),
        buf: (url) => esriRequest(url, { responseType: 'array-buffer' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + $t('Гарах');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
        }).catch(() => {});
        loadData();
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => showError($f('Нэвтэрч чадсангүй: {0}', (e && e.message) || e)));
      });
    }, () => showError($t('Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.')));
  }
  window.WOT = { boot, missing: () => [...MISS] };
})();
