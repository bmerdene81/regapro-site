/* =====================================================================
   RegaPro · ЭТТ · Захиалгын хуудас — «Давхаргын тулгалт» таб (2026-12-22)
   Сонгосон цооног ба хамгийн ойрын цооногууд нэг зурагт: өрөмдсөн литологи (Trigtek), давхаргаас тооцоолсон бүс,
   давхаргын тулгалт, захиалсан ба шинэ шинжилгээ. Шинжилгээ бүс бүрт зөв сонгогдсон эсэхийг шалгахад зориулав.
   Тулгалт — «Модель» хуудасны engine.js (MDLE.correlate), бүс — «Дээжлэлтийн төлөвлөгөө»-ний engine.js (SPE.planHole).
   Өгөгдлийг нэвтэрсний дараа хөтөч дотор уншина — репод бодит өгөгдөл байхгүй.
   ===================================================================== */
(function () {
  'use strict';
  const SRC = { mdle: '../model/engine.js?v=20261222a', spe: '../sampling-plan/engine.js?v=20261207a' };
  const SVC = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const PROGS = ['Aug_2026/FeatureServer/0', 'july_2026_Phase2/FeatureServer/0', 'GT_planned/FeatureServer/0'];
  const LOG = 'ETT_log_data';
  const SEAM_C = { S13: '#d1c4e9', S12: '#b39ddb', S11: '#9575cd', S10: '#7e57c2', S9D: '#b3e5fc', S9C: '#64b5f6', S9B: '#2196f3', S9A: '#1565c0', S8D: '#dcedc8', S8C: '#a5d6a7', S8B: '#66bb6a', S8A: '#2e7d32', S7: '#fff59d', S4C: '#ffcc80', S4B: '#ffa726', S4A: '#ef6c00', S3: '#e53935', S0: '#ad1457' };
  const LX = { SO: '#996633', LO: '#c7a77a', CL: '#e8a090', KL: '#f3d6f0' }, LXN = { SO: ['Хөрс', 'Soil'], LO: ['Шавранцар', 'Loam'], CL: ['Шавар', 'Clay'], KL: ['Каолин', 'Kaolin'] };
  const FAM = ['S13', 'S12', 'S11', 'S10', 'S9', 'S8', 'S7', 'S4', 'S3', 'S0'];
  const PK = ['U', 'T', 'S', 'L'], ZK = ['MR', 'IR', 'CO', 'IF', 'MF'];
  const nh = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_');
  const RE = /^[A-Z]{2,6}_\d{3,6}[A-Z]?$/;
  const famOf = (n) => { const m = /S(\d+)/i.exec(n || ''); return m ? 'S' + m[1] : n ? 'C' : ''; };
  let X = null;
  const C = { st: '', err: '', at: null, H: null, per: null, Z: new Map(), hole: '', n: 4, only: true, focus: '', seen: '', ovN: 0 };
  const L = (mn, en) => (X && X.lang() === 'en' ? en : mn);
  const $ = (id) => document.getElementById(id);
  const f1 = (v) => X.fmt(v, 1), f0 = (v) => X.fmt(v, 0);
  const esc = (s) => X.esc(s);
  const lcol = (c) => { const g = String(c || '').split('/')[0]; return X.LC[g] || LX[g] || '#d5d9de'; };
  const lnm = (g) => X.LN[g] || (LXN[g] ? LXN[g][X.lang() === 'en' ? 1 : 0] : '');
  const lname = (c) => String(c || '–').split('/').map((g) => lnm(g) || g).join(' / ');
  const PL = () => (X.lang() === 'en' ? ['U', 'T', 'S', 'L'] : ['U', 'Т', 'Ш', 'С']);
  try { const s = JSON.parse(localStorage.getItem('dr_corr') || 'null'); if (s) { if ([2, 4, 6].includes(s.n)) C.n = s.n; C.only = s.only !== false; } } catch (e) { /* хаалттай */ }
  const keep = () => { try { localStorage.setItem('dr_corr', JSON.stringify({ n: C.n, only: C.only })); } catch (e) { /* хаалттай */ } };

  /* ---------- өгөгдөл ---------- */
  const SCR = {};
  function script(src, ok) {
    if (ok()) return Promise.resolve(); if (SCR[src]) return SCR[src];
    SCR[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = () => (ok() ? res() : rej(new Error(src))); s.onerror = () => { delete SCR[src]; rej(new Error(src)); }; document.head.appendChild(s); });
    return SCR[src];
  }
  // ExcelJS: газрын зургийн сангийн define-д хүрэхгүйгээр ажиллуулна — script-ээр ачаалбал AMD модуль болж бүртгэгдэн window.ExcelJS үүсэхгүй
  let XLP = null;
  function xl() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    if (XLP) return XLP;
    XLP = fetch('../shared/lib/exceljs.min.js').then((r) => { if (!r.ok) throw new Error('ExcelJS ' + r.status); return r.text(); }).then((t) => {
      new Function('define', 'module', 'exports', t + '\n//# sourceURL=exceljs.min.js').call(window);
      if (!window.ExcelJS) throw new Error('ExcelJS'); return window.ExcelJS;
    }).catch((e) => { XLP = null; throw e; });
    return XLP;
  }
  async function collars() {
    const api = X.api(), out = [];
    await Promise.all(PROGS.map(async (u) => {
      try {
        let off = 0;
        for (let g = 0; g < 30; g++) {
          const d = await api.query(SVC + u, { where: '1=1', outFields: 'Label', returnGeometry: true, outSR: 4326, resultOffset: off, resultRecordCount: 2000 });
          if (d.error) throw new Error(d.error.message || 'query');
          const fs = d.features || [];
          fs.forEach((f) => { const p = f.geometry; if (p && isFinite(p.x) && isFinite(p.y)) out.push({ id: f.attributes.Label, lon: p.x, lat: p.y }); });
          if (!d.exceededTransferLimit || !fs.length) break; off += fs.length;
        }
      } catch (e) { console.warn('corr collars', u, e); }
    }));
    return out;
  }
  async function logFile() {
    const api = X.api(), sh = X.portal + '/sharing/rest';
    const d = await api.get(sh + '/search', { q: 'title:"' + LOG + '" AND type:"Microsoft Excel"', num: 20, sortField: 'modified', sortOrder: 'desc' });
    const it = (d.results || []).find((i) => String(i.title || '').replace(/\.xlsx$/i, '').toLowerCase() === LOG.toLowerCase());
    if (!it) throw new Error(L('Цооногийн литологийн лог олдсонгүй', 'The drillhole log file was not found'));
    C.at = it.modified || null;
    return api.buf(sh + '/content/items/' + it.id + '/data');
  }
  async function parse(buf) {
    const XL = await xl(), wb = new XL.Workbook(); await wb.xlsx.load(buf);
    const xv = (v) => (v == null ? null : typeof v === 'object' && !(v instanceof Date) ? (v.result != null ? v.result : v.richText ? v.richText.map((r) => r.text).join('') : v.text != null ? v.text : null) : v);
    const rows = (n) => { const o = [], w = wb.getWorksheet(n); if (w) w.eachRow((r, i) => { if (i > 1) o.push(r.values.slice(1).map(xv)); }); return o; };
    return { LITH: rows('LITH'), TRIG: rows('TRIG') };
  }
  function build(cols, R) {
    const E = window.MDLE, H = new Map(), up = (s) => (s == null ? null : String(s).toUpperCase().trim().replace(/\s+/g, '/') || null);
    const ok = cols.filter((c) => isFinite(c.lon) && isFinite(c.lat)), zone = E.zoneOf(ok.length ? ok.reduce((a, c) => a + c.lon, 0) / ok.length : 105);
    const mk = (id) => ({ id, x: NaN, y: NaN, zg: 0, dip: null, az: 0, lith: [], trig: [], drilled: 0, at: false });
    ok.forEach((c) => { const id = nh(c.id); if (!RE.test(id) || H.has(id)) return; const q = mk(id), p = E.toUTM(c.lon, c.lat, zone); q.x = p[0]; q.y = p[1]; q.at = true; H.set(id, q); });
    const put = (rows, k) => rows.forEach((r) => {
      const id = nh(r[0]), f = +r[1], t = +r[2]; if (!id || !RE.test(id) || !(t > f)) return;
      let q = H.get(id); if (!q) { q = mk(id); H.set(id, q); }
      q[k].push({ f, t, c: up(r[3]), s: r[4] == null ? null : String(r[4]).trim() || null }); if (k === 'trig') q.drilled = Math.max(q.drilled, t);
    });
    put(R.LITH, 'lith'); put(R.TRIG, 'trig');
    H.forEach((q) => { q.lith.sort((a, b) => a.f - b.f); q.trig.sort((a, b) => a.f - b.f); });
    // «Модель» хуудсанд гараар зассан тулгалт (энэ хөтөчид хадгалагдсан бол)
    let ov = {}; try { ov = JSON.parse(localStorage.getItem('mdl_ov') || '{}') || {}; } catch (e) { ov = {}; }
    C.ovN = Object.keys(ov).filter((k) => H.has(k)).length;
    C.H = H; C.per = E.correlate([...H.values()], { src: 'drill', fill: false, ov }).per; C.Z = new Map();
  }
  async function load() {
    C.st = 'loading'; C.err = ''; draw();
    try {
      const fx = window.WO_FIXTURE && window.WO_FIXTURE.corr;   // зөвхөн локал туршилтад (зохиомол өгөгдөл)
      const got = await Promise.all([fx ? Promise.resolve(fx.collars) : collars(), fx ? fetch(fx.log).then((r) => r.arrayBuffer()) : logFile(), script(SRC.mdle, () => window.MDLE), script(SRC.spe, () => window.SPE)]);
      if (fx) C.at = fx.at || null;
      build(got[0], await parse(got[1])); C.st = 'ok';
    } catch (e) { console.warn('corr', e); C.st = 'err'; C.err = (e && e.message) || String(e); }
    if (X.tab() === 'corr') draw();
  }

  /* ---------- бүс (давхаргаас тооцоолсон) ---------- */
  function zonesOf(id) {
    if (C.Z.has(id)) return C.Z.get(id);
    const q = C.per.get(id), h = C.H.get(id); let out = null;
    if (h && h.trig.length && window.SPE) {
      const nm = q ? q.rows.filter((e) => (e.k === 'D' || e.k === 'M') && e.use) : [];
      const units = h.trig.map((u) => { const m = (u.f + u.t) / 2, e = nm.find((r) => m >= r.use.f - 0.05 && m <= r.use.t + 0.05); return { f: u.f, t: u.t, lith: String(u.c || '').split('/')[0], seam: e ? e.s : '' }; });
      const R = X.R(), cfg = window.SPE.config('guide', { zones: { IR: { w: +R.zIR }, MR: { w: +R.zMR }, IF: { w: +R.zIF }, MF: { w: +R.zMF } } });
      const p = window.SPE.planHole(units, cfg), segs = [];
      p.ints.forEach((it) => segs.push({ f: it.f, t: it.t, k: it.kind === 'SEAM' ? (it.thin ? '' : 'CO') : it.kind, fam: it.kind === 'SEAM' && it.thin ? '' : famOf(it.seam), nm: it.seam || '' }));
      segs.forEach((s, i) => { if (s.k) return; const a = segs[i - 1], b = segs[i + 1], g = a && a.k && a.k !== 'CO' ? a : b && b.k && b.k !== 'CO' ? b : null; s.k = g ? g.k : 'IB'; s.fam = g ? g.fam : ''; });
      const m = []; segs.forEach((s) => { const l = m[m.length - 1]; if (l && l.k === s.k && l.fam === s.fam && Math.abs(l.t - s.f) < 0.02) l.t = s.t; else m.push(Object.assign({}, s)); });
      out = { segs: m, auto: p.seams.some((s) => s.auto), named: nm.length };
    }
    C.Z.set(id, out); return out;
  }
  const zoneAt = (z, d) => (z ? z.segs.find((s) => d >= s.f && d < s.t) || null : null);

  /* ---------- дээж ба шинжилгээ ---------- */
  function samples(id) {
    const by = new Map(), S = X.S(), sh = X.WO().find((s) => nh(s.name) === id), rk = X.ETT().holes.find((h) => nh(h.h) === id);
    const T = (s) => (s.t != null && s.t > s.f ? s.t : s.f + 0.3);
    if (rk) rk.samples.forEach((s) => { if (s.f != null) by.set(X.normSid(s.sid), { sid: s.sid, f: s.f, t: T(s), lith: s.lith, o: null, d: null, nw: null }); });
    if (sh) sh.rows.forEach((r) => { if (r.f == null) return; const k = X.normSid(r.sid), e = by.get(k) || { sid: r.sid, f: r.f, t: T(r), lith: r.lith }; e.o = r.o; e.d = r.d; by.set(k, e); });
    const hasNew = !!(S.gen && S.samples.length && nh(S.hole) === id);
    if (hasNew) S.samples.forEach((s) => { if (s.f == null) return; const k = X.normSid(s.sid), e = by.get(k) || { sid: s.sid, f: s.f, t: T(s), lith: s.lith, o: null, d: null }; e.nw = s.tests; by.set(k, e); });
    const list = [...by.values()].sort((a, b) => a.f - b.f);
    list.forEach((e) => { e.eff = new Set([...(e.o || []), ...(e.nw || [])]); });
    return { list, hasNew, hasOrd: !!sh };
  }
  const tnames = (set) => [...set].map((k) => (X.T.find((t) => t.k === k) || { n: k }).n).join(', ');

  /* ---------- цооногууд ---------- */
  function holeList() {
    const S = X.S(), o = new Map();
    X.WO().forEach((s) => { const id = nh(s.name); if (RE.test(id)) o.set(id, { id, nOrd: s.rows.length, nS: 0 }); });
    X.ETT().holes.forEach((h) => { const id = nh(h.h); if (!RE.test(id)) return; const e = o.get(id) || { id, nOrd: 0, nS: 0 }; e.nS = h.samples.length; o.set(id, e); });
    const nw = S.gen && S.samples.length ? nh(S.hole) : '';
    return [...o.values()].map((e) => { const h = C.H.get(e.id); e.log = !!(h && h.trig.length); e.nw = e.id === nw; return e; }).sort((a, b) => b.log - a.log || a.id.localeCompare(b.id));
  }
  function pickSet(list) {
    const cur = C.H.get(C.hole); if (!cur) return [];
    const with_ = new Set(list.map((e) => e.id)), d = (q) => Math.hypot(q.x - cur.x, q.y - cur.y);
    const near = cur.at ? [...C.H.values()].filter((q) => q !== cur && q.at && q.trig.length && !X.LAB_ONLY.has(q.id) && (!C.only || with_.has(q.id))).sort((a, b) => d(a) - d(b)).slice(0, C.n) : [];
    const set = [cur, ...near];
    if (set.length > 2) {   // гол чиглэлийн дагуу (баруунаас зүүн тийш) эрэмбэлнэ
      const mx = set.reduce((a, q) => a + q.x, 0) / set.length, my = set.reduce((a, q) => a + q.y, 0) / set.length;
      let a = 0, b = 0, c = 0; set.forEach((q) => { const u = q.x - mx, v = q.y - my; a += u * u; b += u * v; c += v * v; });
      const th = 0.5 * Math.atan2(2 * b, a - c); let ux = Math.cos(th), uy = Math.sin(th); if (ux < 0) { ux = -ux; uy = -uy; }
      set.sort((p, q) => (p.x - mx) * ux + (p.y - my) * uy - ((q.x - mx) * ux + (q.y - my) * uy));
    } else set.sort((p, q) => p.x - q.x);
    return set.map((h) => ({ h, q: C.per.get(h.id) || null, sm: samples(h.id), z: zonesOf(h.id), dist: h === cur ? 0 : d(h), cur: h === cur }));
  }
  const matched = (q) => (q ? q.rows.filter((e) => (e.k === 'D' || e.k === 'M') && e.use) : []);

  /* ---------- зураг ---------- */
  function fence(cols, W, HH) {
    const foc = C.focus, hy = foc ? 12 : 0, top = 72 + hy, bot = HH - 12, m0 = 50, PKG = X.PKG;
    cols.forEach((c) => { const e = foc ? matched(c.q).find((r) => r.s === foc) : null; c.sh = e ? e.use.f : null; c.ft = e ? e.use.t - e.use.f : 0; c.gw = 37 + 30 + (c.sm.hasNew ? 38 : 0); });
    let d0 = 0, d1;
    if (foc) { d0 = -30; d1 = Math.max(5, ...cols.map((c) => c.ft)) + 30; } else d1 = Math.max(50, ...cols.map((c) => Math.max(c.h.drilled, ...c.sm.list.map((s) => s.t)))) + 10;
    const minSlot = 170, slot = Math.max(minSlot, (W - m0 - 8) / cols.length), WW = Math.max(W, m0 + 8 + slot * cols.length), k = (bot - top) / (d1 - d0);
    cols.forEach((c, i) => { c.gx = Math.round(m0 + slot * i + (slot - c.gw) / 2 + 14); });
    const Y = (c, d) => top + ((foc ? d - c.sh : d) - d0) * k, show = (c) => !foc || c.sh != null, o = [];
    o.push('<defs><clipPath id="crclip"><rect x="0" y="' + top + '" width="' + WW + '" height="' + (bot - top) + '"/></clipPath></defs>');
    const sel = cols.find((c) => c.cur); if (sel) o.push('<rect x="' + (sel.gx - 40) + '" y="2" width="' + (sel.gw + 52) + '" height="' + (HH - 4) + '" rx="8" fill="#f2f8f2"/>');
    // гүний тор
    const span = d1 - d0, step = foc ? (10 * k >= 26 ? 10 : 20) : (100 * k >= 34 ? 100 : 200);
    for (let d = Math.ceil(d0 / step) * step; d <= d1; d += step) { const y = top + (d - d0) * k; o.push('<line x1="' + (m0 - 4) + '" x2="' + WW + '" y1="' + y + '" y2="' + y + '" stroke="' + (foc && d === 0 ? '#c9d3db' : '#eef1f4') + '"/><text x="' + (m0 - 8) + '" y="' + (y + 3.5) + '" text-anchor="end" fill="#8a949d">' + (foc ? (d === 0 ? L('тааз', 'roof') : (d > 0 ? '+' : '−') + Math.abs(d)) : d) + '</text>'); }
    o.push('<text x="' + (m0 - 8) + '" y="' + (top - 8) + '" text-anchor="end" fill="#8a949d">' + (foc ? L('м', 'm') : L('м', 'm')) + '</text>');
    o.push('<g clip-path="url(#crclip)">');
    // давхаргын зурвас (цооног хооронд)
    cols.forEach((c, i) => {
      if (!i || !show(c) || !show(cols[i - 1])) return; const p = cols[i - 1], xa = p.gx + p.gw + 2, xb = c.gx - 34;
      matched(c.q).forEach((e) => { const r = matched(p.q).find((x) => x.s === e.s); if (!r) return; o.push('<path data-s="' + e.s + '" d="M' + xa + ',' + Y(p, r.use.f) + 'L' + xb + ',' + Y(c, e.use.f) + 'L' + xb + ',' + Y(c, e.use.t) + 'L' + xa + ',' + Y(p, r.use.t) + 'Z" fill="' + (SEAM_C[e.s] || '#9aa4ad') + '" fill-opacity=".38" stroke="' + (SEAM_C[e.s] || '#9aa4ad') + '" stroke-opacity=".75" style="cursor:pointer"><title>' + e.s + '</title></path>'); });
    });
    cols.forEach((c) => {
      const x = c.gx;
      if (!show(c)) { o.push('<rect x="' + x + '" y="' + top + '" width="' + c.gw + '" height="' + (bot - top) + '" fill="#f6f8f9" stroke="#c5ced6" stroke-dasharray="4 3"/>'); return; }
      const mt = matched(c.q);
      // нүүрсний давхаргын өнгө шинжилгээний баганын ард
      mt.forEach((e) => o.push('<rect x="' + (x + 34) + '" y="' + Y(c, e.use.f) + '" width="' + (c.gw - 34) + '" height="' + Math.max(1, (e.use.t - e.use.f) * k) + '" fill="' + (SEAM_C[e.s] || '#9aa4ad') + '" fill-opacity=".16"/>'));
      // бүс
      if (c.z) c.z.segs.forEach((s) => o.push('<rect x="' + x + '" y="' + Y(c, s.f) + '" width="9" height="' + Math.max(0.8, (s.t - s.f) * k) + '" fill="' + (X.ZC[s.k] || '#ccc') + '"><title>' + esc(s.k + ' · ' + (X.ZN[s.k] || '') + (s.fam ? ' · ' + (s.nm || s.fam) : '') + ' · ' + f1(s.f) + '–' + f1(s.t) + L(' м', ' m')) + '</title></rect>'));
      // литологи (Trigtek)
      const lu = []; c.h.trig.forEach((u) => { const l = lu[lu.length - 1]; if (l && l.c === u.c && Math.abs(l.t - u.f) < 0.02) l.t = u.t; else lu.push({ f: u.f, t: u.t, c: u.c }); });
      lu.forEach((u) => o.push('<rect x="' + (x + 11) + '" y="' + Y(c, u.f) + '" width="22" height="' + Math.max(0.6, (u.t - u.f) * k) + '" fill="' + lcol(u.c) + '"><title>' + esc((u.c || '–') + ' · ' + lname(u.c) + ' · ' + f1(u.f) + '–' + f1(u.t) + L(' м', ' m')) + '</title></rect>'));
      if (!c.h.trig.length) o.push('<rect x="' + (x + 11) + '" y="' + top + '" width="22" height="' + (bot - top) + '" fill="#f6f8f9" stroke="#c5ced6" stroke-dasharray="3 3"/>');
      // шинжилгээ
      const sub = [['o', x + 37]].concat(c.sm.hasNew ? [['nw', x + 75]] : []);
      c.sm.list.forEach((s) => {
        const y = Y(c, s.f), hh = Math.max(3, Math.min(10, (s.t - s.f) * k)), z = zoneAt(c.z, (s.f + s.t) / 2);
        let g = '';
        sub.forEach(([key, sx]) => {
          const set = s[key]; if (key === 'nw' && !set) return;
          if (key === 'o' && !set) { if (!c.sm.hasNew || !s.nw) g += '<rect x="' + (sx + 1) + '" y="' + (y + hh / 2 - 0.5) + '" width="26" height="1" fill="#d6dde3"/>'; return; }
          const p = X.pkgOf(set);
          if (!p) { if (set.size) g += '<rect x="' + (sx + 1) + '" y="' + (y + hh / 2 - 1) + '" width="26" height="2" fill="#9aa4ad"/>'; else g += '<rect x="' + (sx + 1) + '" y="' + (y + hh / 2 - 0.5) + '" width="26" height="1" fill="#d6dde3"/>'; return; }
          PK.forEach((q, i) => { if (p.includes(q)) g += '<rect x="' + (sx + 1 + i * 7) + '" y="' + y + '" width="6" height="' + hh + '" fill="' + PKG[q].c + '"/>'; });
        });
        const tt = s.sid + ' · ' + f1(s.f) + '–' + f1(s.t) + L(' м', ' m') + (s.lith ? ' · ' + s.lith : '') + (z ? ' · ' + z.k + (z.fam ? ' (' + (z.nm || z.fam) + ')' : '') : '') +
          '\n' + L('Өмнө: ', 'Ordered: ') + (s.o ? (s.o.size ? tnames(s.o) : L('шинжилгээгүй', 'no tests')) : L('захиалаагүй', 'not ordered')) + (s.nw ? '\n' + L('Шинэ: ', 'New: ') + (s.nw.size ? tnames(s.nw) : L('шинжилгээгүй', 'no tests')) : '');
        o.push('<g><title>' + esc(tt) + '</title>' + g + '</g>');
      });
      // давхаргын нэр
      let ly = -99; mt.slice().sort((a, b) => a.use.f - b.use.f).forEach((e) => { const yy = Math.max(Y(c, (e.use.f + e.use.t) / 2) + 4, ly + 12); ly = yy; o.push('<text data-s="' + e.s + '" x="' + (x - 4) + '" y="' + yy + '" text-anchor="end" font-weight="700" fill="#0c2839" stroke="#fff" stroke-width="3" paint-order="stroke" style="cursor:pointer">' + e.s + (e.k === 'M' ? '✎' : '') + '</text>'); });
    });
    o.push('</g>');
    // гарчиг
    cols.forEach((c) => {
      const x = c.gx, cx = x + c.gw / 2;
      o.push('<g data-h="' + c.h.id + '" style="cursor:' + (c.cur ? 'default' : 'pointer') + '"><text x="' + cx + '" y="15" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + (c.cur ? '#1b5e20' : '#0c2839') + '">' + esc(c.h.id) + '</text><text x="' + cx + '" y="28" text-anchor="middle">' + (c.cur ? L('сонгосон', 'selected') : f0(c.dist) + L(' м', ' m')) + '</text>' +
        (foc ? '<text x="' + cx + '" y="40" text-anchor="middle" fill="' + (c.sh == null ? '#a32d2d' : '#5b6670') + '">' + (c.sh == null ? esc(L(foc + ' алга', 'no ' + foc)) : L('тааз ', 'roof ') + f1(c.sh) + L(' м', ' m')) + '</text>' : '') + '</g>');
      const y1 = 52 + hy, y2 = 63 + hy, lt = (sx) => PL().map((q, i) => '<text x="' + (sx + 4 + i * 7) + '" y="' + y2 + '" text-anchor="middle" fill="#8a949d" font-size="8.5">' + q + '</text>').join('');
      o.push('<text x="' + (x + 4.5) + '" y="' + y1 + '" text-anchor="middle" fill="#8a949d" font-size="9.5">' + L('Б', 'Z') + '</text><text x="' + (x + 22) + '" y="' + y1 + '" text-anchor="middle" fill="#8a949d" font-size="9.5">' + L('Лит.', 'Lith') + '</text>');
      o.push('<text x="' + (x + 37) + '" y="' + y1 + '" fill="#5b6670" font-size="9.5" font-weight="700">' + L('Өмнө', 'Ordered') + '</text>' + lt(x + 37));
      if (c.sm.hasNew) o.push('<text x="' + (x + 75) + '" y="' + y1 + '" fill="#1b5e20" font-size="9.5" font-weight="700">' + L('Шинэ', 'New') + '</text>' + lt(x + 75));
    });
    return '<svg id="crsvg" viewBox="0 0 ' + WW + ' ' + HH + '" width="' + WW + '" height="' + HH + '" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="10.5" fill="#5b6670" role="img" aria-label="' + esc(L('Давхаргын тулгалт ба шинжилгээ', 'Seam correlation and tests')) + '">' + o.join('') + '</svg>';
  }

  /* ---------- бүсээр шинжилгээ ---------- */
  function grid(cols) {
    const R = X.R(), slk = new Set(X.list(R.slkZones)), PKG = X.PKG, keys = new Map();
    const fi = (f) => (f === 'C' ? 40 : FAM.indexOf(f) < 0 ? 30 : FAM.indexOf(f));
    const ord = (k, f) => (k === 'Cover' ? 0 : k === 'OB' ? 1 : k === 'IB' ? 999 : 10 + fi(f) * 10 + ZK.indexOf(k));
    cols.forEach((c) => { if (c.z) c.z.segs.forEach((s) => { const key = s.k + '|' + s.fam; if (!keys.has(key)) keys.set(key, { k: s.k, f: s.fam, o: ord(s.k, s.fam) }); }); });
    const rows = [...keys.values()].sort((a, b) => a.o - b.o), PLs = PL();
    if (!rows.length) return '<p class="hint" style="margin:0">' + L('Эдгээр цооногт Trigtek лог алга тул бүс тооцоолоогүй.', 'These holes have no Trigtek log, so zones were not worked out.') + '</p>';
    const head = '<tr><th>' + L('Бүс', 'Zone') + '</th>' + cols.map((c) => '<th class="' + (c.cur ? 'on' : '') + '">' + esc(c.h.id) + (c.sm.hasNew ? ' <span class="pill in">' + L('шинэ', 'new') + '</span>' : '') + '</th>').join('') + '</tr>';
    const body = rows.map((r) => {
      const lab = '<span class="zsw" style="background:' + (X.ZC[r.k] || '#ccc') + '"></span>' + (r.k === 'CO' ? '<b>' + esc(r.f) + '</b> ' + L('нүүрс', 'coal') : (r.f ? '<b>' + esc(r.f) + '</b> · ' : '') + '<b>' + r.k + '</b> <span class="sm">' + esc(X.ZN[r.k] || '') + '</span>');
      return '<tr data-f="' + esc(r.f) + '"' + (r.f && r.f !== 'C' ? ' class="fk"' : '') + '><td class="zl">' + lab + '</td>' + cols.map((c) => {
        const sg = c.z ? c.z.segs.filter((s) => s.k === r.k && s.fam === r.f) : [], th = sg.reduce((a, s) => a + s.t - s.f, 0);
        if (!th) return '<td class="na"></td>';
        const thT = f1(th) + L(' м', ' m'), key = !!r.f, ordH = c.sm.hasOrd || c.sm.hasNew;
        if (!c.sm.list.length) return '<td class="cn" title="' + esc(L('Энэ цооногоос дээж аваагүй', 'No samples from this hole')) + '">–<small>' + thT + '</small></td>';
        const ss = c.sm.list.filter((s) => { const m = (s.f + s.t) / 2; return sg.some((g) => m >= g.f && m < g.t); }), n = ss.length;
        if (!n) return '<td class="' + (key ? 'cw' : 'cn') + '" title="' + esc(L('Бүс байгаа ч дээж аваагүй', 'The zone is there, but no samples were taken')) + '">' + L('дээжгүй', 'no samples') + '<small>' + thT + '</small></td>';
        if (!ordH) return '<td class="cn" title="' + esc(L('Энэ цооногийн дээжийг хараахан захиалаагүй', 'Samples from this hole are not ordered yet')) + '"><b>' + n + '</b> ' + L('захиалаагүй', 'not ordered') + '<small>' + thT + '</small></td>';
        const cnt = { U: 0, T: 0, S: 0, L: 0 }; let tested = 0, nw = 0;
        ss.forEach((s) => { if (s.eff.size) tested++; if (s.nw && s.nw.size) nw++; const p = X.pkgOf(s.eff); PK.forEach((q) => { if (p.includes(q)) cnt[q]++; }); });
        const slkBad = slk.has(r.k) && X.pct(cnt.L, n) < R.zonePct, none = !tested;
        const bd = none ? '' : '<span class="pks">' + PK.map((q, i) => '<i class="pk' + (cnt[q] ? '' : ' z') + '" style="--c:' + PKG[q].c + '" title="' + esc(PKG[q].n) + '">' + PLs[i] + cnt[q] + '</i>').join('') + '</span>';
        const tip = n + L(' дээж, шинжилгээтэй ', ' samples, tested ') + tested + (slk.has(r.k) ? ' · ' + L('слайк ', 'slake ') + cnt.L + '/' + n + L(' (зорилт ', ' (target ') + R.zonePct + '%)' : '') + (nw ? ' · ' + L('шинэ захиалгад ', 'in the new order ') + nw : '');
        return '<td class="' + ((none && key) || slkBad ? 'cw' : 'cg') + '" title="' + esc(tip) + '"><b>' + n + '</b>' + (none ? ' ' + L('шинжилгээгүй', 'not tested') : '') + (slkBad ? '<span class="ic wn">!</span>' : '') + bd + '<small>' + thT + '</small></td>';
      }).join('') + '</tr>';
    }).join('');
    const foot = '<tr><td>' + L('Нийт дээж', 'All samples') + '</td>' + cols.map((c) => { const n = c.sm.list.length, t = c.sm.list.filter((s) => s.eff.size).length; return '<td>' + (!n ? '<span class="sm">' + L('дээжгүй', 'no samples') + '</span>' : c.sm.hasOrd || c.sm.hasNew ? '<b>' + n + '</b> · ' + L('шинжилгээтэй ', 'tested ') + t : '<b>' + n + '</b> · ' + L('захиалаагүй', 'not ordered')) + '</td>'; }).join('') + '</tr>';
    return '<div class="tblwrap crw"><table class="tbl crt"><thead>' + head + '</thead><tbody>' + body + '</tbody><tfoot>' + foot + '</tfoot></table></div>';
  }

  /* ---------- дэлгэц ---------- */
  function draw() {
    const A = $('aside'), M = $('main'); if (!A || !M) return;
    if (C.st !== 'ok') {
      A.innerHTML = '';
      M.innerHTML = C.st === 'err' ? '<div class="card"><p class="hint" style="margin:0;color:#8c1d18">' + esc(L('Литологийн лог ачаалж чадсангүй: ', 'Could not load the lithology log: ') + C.err) + '</p><button class="btn mt" type="button" id="crRetry">↻ ' + L('Дахин оролдох', 'Try again') + '</button></div>'
        : '<div class="card"><p class="hint" style="margin:0"><span class="spin" aria-hidden="true"></span> ' + L('Цооногийн литологийн лог (Trigtek) ачаалж байна…', 'Loading the drillhole lithology log (Trigtek)…') + '</p></div>';
      const b = $('crRetry'); if (b) b.onclick = () => load();
      if (!C.st) load();
      return;
    }
    const S = X.S(), list = holeList(), nw = S.gen && S.samples.length ? nh(S.hole) : '';
    if (nw && nw !== C.seen) { C.seen = nw; if (C.H.has(nw)) { C.hole = nw; C.focus = ''; } }
    if (!list.some((e) => e.id === C.hole && e.log)) { const f = list.find((e) => e.log && e.nOrd) || list.find((e) => e.log); C.hole = f ? f.id : ''; C.focus = ''; }
    const cols = C.hole ? pickSet(list) : [], cur = cols.find((c) => c.cur);
    const seams = cur ? matched(cur.q).map((e) => e.s) : []; if (C.focus && !seams.includes(C.focus)) C.focus = '';
    // зүүн самбар
    const lithIn = new Set(); cols.forEach((c) => c.h.trig.forEach((u) => lithIn.add(String(u.c || '').split('/')[0])));
    const zIn = new Set(); cols.forEach((c) => c.z && c.z.segs.forEach((s) => zIn.add(s.k)));
    A.innerHTML = '<div class="ahd">' + L('Давхаргын тулгалт', 'Seam correlation') + '</div>' +
      '<div class="sec"><h3>1. ' + L('Цооног', 'Drillhole') + ' <small>' + list.filter((e) => e.log).length + '</small></h3><ul class="hl crl">' + list.map((e) => '<li data-h="' + e.id + '" class="' + (e.id === C.hole ? 'on' : '') + (e.log ? '' : ' off') + '"' + (e.log ? '' : ' title="' + esc(L('Trigtek лог алга', 'No Trigtek log yet')) + '"') + '><span>' + esc(e.id) + '</span><span class="sm">' + (e.nw ? '<span class="pill in">' + L('шинэ', 'new') + '</span> ' : '') + (e.log ? (e.nOrd ? e.nOrd + L(' захиалсан', ' ordered') : e.nS ? e.nS + L(' дээж', ' samples') : '') : L('логгүй', 'no log')) + '</span></li>').join('') + '</ul></div>' +
      '<div class="sec"><h3>2. ' + L('Харагдац', 'View') + '</h3><table class="rt"><tr><td>' + L('Хөрш цооног', 'Nearby holes') + '</td><td><select class="sel" id="crN" style="width:64px">' + [2, 4, 6].map((v) => '<option value="' + v + '"' + (v === C.n ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></td></tr>' +
      '<tr><td>' + L('Гүн', 'Depth') + '</td><td><select class="sel" id="crF" style="width:132px"><option value="">' + L('Бүх гүн', 'Whole hole') + '</option>' + seams.map((s) => '<option value="' + s + '"' + (s === C.focus ? ' selected' : '') + '>' + s + L(' орчим', ' close-up') + '</option>').join('') + '</select></td></tr></table>' +
      '<label class="cbx"><input type="checkbox" id="crO"' + (C.only ? ' checked' : '') + '><span>' + L('Зөвхөн дээж авсан цооног', 'Only holes with samples') + '</span></label>' +
      '<p class="hint">' + L('Давхарга (зурвас эсвэл нэр) дээр дарвал тэр давхаргын орчмыг томруулна.', 'Click a seam (band or name) to zoom to it.') + '</p></div>' +
      '<div class="sec"><h3>3. ' + L('Тайлбар', 'Legend') + '</h3><div class="crlg">' +
      '<div><b>' + L('Шинжилгээ', 'Tests') + '</b>' + PK.map((q, i) => '<span><i style="background:' + X.PKG[q].c + '"></i>' + PL()[i] + ' ' + esc(X.PKG[q].n) + '</span>').join('') + '<span><i style="background:#9aa4ad;height:3px"></i>' + L('зөвхөн чийг, нягт…', 'moisture, density… only') + '</span><span><i style="background:#d6dde3;height:2px"></i>' + L('шинжилгээгүй дээж', 'sample, no tests') + '</span></div>' +
      '<div><b>' + L('Бүс', 'Zones') + '</b>' + Object.keys(X.ZC).filter((z) => zIn.has(z)).map((z) => '<span><i style="background:' + X.ZC[z] + '"></i>' + z + ' ' + esc(X.ZN[z]) + '</span>').join('') + '</div>' +
      '<div><b>' + L('Литологи (Trigtek)', 'Lithology (Trigtek)') + '</b>' + [...lithIn].filter(Boolean).sort((a, b) => (a === 'CO' ? -1 : b === 'CO' ? 1 : a.localeCompare(b))).map((c) => '<span><i style="background:' + lcol(c) + '"></i>' + esc(c) + ' ' + esc(lnm(c)) + '</span>').join('') + '</div></div></div>';
    // гол хэсэг
    if (!cols.length) { M.innerHTML = '<div class="card"><p class="hint" style="margin:0">' + L('Trigtek логтой, дээж авсан цооног олдсонгүй.', 'No sampled drillholes with a Trigtek log were found.') + '</p></div>'; bind(); return; }
    const z = cur.z, notes = [];
    if (!cur.h.at) notes.push(L('Энэ цооногийн байршил олдоогүй тул хөрш цооногийг харуулаагүй.', 'This hole has no location, so nearby holes are not shown.'));
    if (z && z.auto) notes.push(L('Давхаргын нэр тулгагдаагүй тул ≥ 1 м нүүрсийг дугаараар (C) бүсчилсэн.', 'Seam names could not be matched, so coal ≥ 1 m is zoned by number (C).'));
    if (C.ovN) notes.push(L('«Модель» хуудсанд энэ хөтөчөөр гараар зассан тулгалтыг (✎) ашигласан.', 'Hand edits to the correlation made on the Model page in this browser (✎) are used.'));
    const Rr = X.R();
    M.innerHTML = '<section class="card crc"><div class="hd"><h2>' + L('Давхаргын тулгалт ба шинжилгээ', 'Seam correlation and tests') + ' <small>' + esc(cur.h.id) + (cols.length > 1 ? L(' + хамгийн ойр ' + (cols.length - 1) + ' цооног', ' + nearest ' + (cols.length - 1) + ' holes') : '') + (C.focus ? ' · ' + C.focus + L(' орчим', ' close-up') : '') + '</small></h2>' + (C.focus ? '<button class="btn" type="button" id="crAll">' + L('Бүх гүн', 'Whole hole') + '</button>' : '') + '</div>' +
      '<p class="hint" style="margin:0 0 8px">' + L('Багана бүрт: бүс (Б), өрөмдсөн литологи (Trigtek), захиалсан ба шинэ шинжилгээ. Өнгөт зурвас — цооног хооронд холбогдсон давхарга. Хулганаа аваачвал дэлгэрэнгүй.', 'Each column: zone (Z), drilled lithology (Trigtek), ordered and new tests. Coloured bands join the same seam between holes. Hover for details.') + '</p>' +
      (notes.length ? '<div class="note">' + notes.map(esc).join(' ') + '</div>' : '') + '<div class="crbox" id="crbox"></div></section>' +
      '<section class="card mt"><div class="hd"><h2>' + L('Бүсээр шинжилгээ', 'Tests by zone') + ' <small>' + L('бүх гүн', 'whole hole') + '</small></h2></div>' + grid(cols) +
      '<p class="hint">' + L('Бүсийг өрөмдсөн нүүрснээс (Trigtek) «Дээжлэлтийн төлөвлөгөө»-ний дүрмээр тооцоолсон: зөвхөн 8, 4, 3, 0 давхарга, ≥ 1 м нүүрс; IR ', 'Zones are worked out from the drilled coal (Trigtek) with the Sampling plan rules: seams 8, 4, 3 and 0 only, coal ≥ 1 m; IR ') + f1(+Rr.zIR) + ', MR ' + f1(+Rr.zMR) + ', IF ' + f1(+Rr.zIF) + ', MF ' + f1(+Rr.zMF) + L(' м («Дүрэм ба зарчим»). Давхаргын нэрийг төлөвлөсөн литологиос дарааллаар нь автоматаар тулгасан. ', ' m (Rules tab). Seam names are matched automatically, in order, from the planned lithology. ') +
      '<span class="ic wn">!</span> ' + esc(X.list(Rr.slkZones).join('/')) + L(' бүсийн слайк ', ' zone slake below ') + Rr.zonePct + L('%-иас бага. «дээжгүй» — бүс байгаа ч дээж аваагүй.', '%. “no samples” — the zone is there, but no samples were taken.') + (C.at ? ' ' + L('Лог шинэчилсэн: ', 'Log updated: ') + new Date(C.at).toISOString().slice(0, 10) + '.' : '') + '</p></section>';
    sizeFence(cols); bind();
  }
  let COLS = null;
  function sizeFence(cols) {
    COLS = cols; const b = $('crbox'); if (!b) return;
    const W = Math.max(560, b.clientWidth - 2), H = Math.max(480, Math.min(920, window.innerHeight - 150));
    b.innerHTML = fence(cols, W, H);
  }
  function bind() {
    const A = $('aside');
    A.querySelectorAll('.crl [data-h]').forEach((li) => li.addEventListener('click', () => { if (li.classList.contains('off')) { X.toast(L('Энэ цооногийн Trigtek лог хараахан алга', 'This hole has no Trigtek log yet')); return; } C.hole = li.dataset.h; C.focus = ''; draw(); }));
    const n = $('crN'); if (n) n.onchange = () => { C.n = +n.value; keep(); draw(); };
    const f = $('crF'); if (f) f.onchange = () => { C.focus = f.value; draw(); };
    const o = $('crO'); if (o) o.onchange = () => { C.only = o.checked; keep(); draw(); };
    const a = $('crAll'); if (a) a.onclick = () => { C.focus = ''; draw(); };
    const b = $('crbox'); if (b) b.addEventListener('click', (e) => {
      const h = e.target.closest('[data-h]'); if (h && h.dataset.h !== C.hole) { C.hole = h.dataset.h; C.focus = ''; draw(); return; }
      const s = e.target.closest('[data-s]'); if (s && C.H.get(C.hole) && matched(C.per.get(C.hole)).some((r) => r.s === s.dataset.s)) { C.focus = s.dataset.s; draw(); window.scrollTo(0, 0); }
    });
    const t = document.querySelector('.crt tbody'); if (t) t.addEventListener('click', (e) => {
      const r = e.target.closest('tr.fk'); if (!r) return; const fam = r.dataset.f, e2 = matched(C.per.get(C.hole)).find((q) => famOf(q.s) === fam); if (e2) { C.focus = e2.s; draw(); window.scrollTo(0, 0); }
    });
  }
  let RT = 0;
  window.addEventListener('resize', () => { clearTimeout(RT); RT = setTimeout(() => { if (X && X.tab() === 'corr' && C.st === 'ok' && COLS && $('crbox')) sizeFence(COLS); }, 160); });

  window.WOCORR = {
    render(ctx) { X = ctx; draw(); },
    reset() { C.st = ''; C.H = null; C.per = null; C.Z = new Map(); }
  };
})();
