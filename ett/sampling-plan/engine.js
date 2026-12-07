/* =====================================================================
   RegaPro · ETT — Дээжлэлтийн төлөвлөгөө гаргагч: тооцооны хөдөлгүүр
   Оролт: цооногийн лог (Hole ID, From, To, Thickness, Lithology, Seam).
   Гаралт: бүс (Cover/OB/MR/IR/давхарга/IF/MF/IB), интервал, ТҮ дээж, PLT.
   Дүрэм: ЭТТ-ийн «Дээжлэлтийн төлөвлөгөө гаргах зааварчилгаа» (2026-12-06),
   жишээ — OBH_26100 v2.
   Хөтөч ба Node хоёуланд ажиллана (window.SPE / module.exports).
   ===================================================================== */
(function (root) {
  'use strict';

  const ZONES = ['Cover', 'OB', 'MR', 'IR', 'SEAM', 'IF', 'MF', 'IB'];
  // w — бүсийн өргөн (м, давхаргаас), cof — нэг дээж ногдох зузаан (м), min/max — интервалын дээжийн хязгаар
  const PRESETS = {
    // ЭТТ-ийн «Дээжлэлтийн төлөвлөгөө гаргах зааварчилгаа» (2026-12-06): COF — OB 3.0, MR 1.5, IR 0.8,
    // давхарга бүрээс 4 дээж, IF 0.8, MF 1.5; бүсийг зөвхөн 8, 4, 3, 0 давхаргад; жишээ — OBH_26100 v2
    // (Cover 2, IB 2, бүсийн өргөн, литологиор хуваах). Нийт дээж / гүн ≈ 70%.
    guide: {
      zones: {
        Cover: { cof: 2, min: 1 }, OB: { cof: 3, min: 1 },
        MR: { w: 5, cof: 1.5, min: 1 }, IR: { w: 4.5, cof: 0.8, min: 1 },
        SEAM: { cof: 0.5, min: 4, max: 4 },
        IF: { w: 4.5, cof: 0.8, min: 1 }, MF: { w: 5, cof: 1.5, min: 1 },
        IB: { cof: 2, min: 1 }
      },
      split: true, snap: 1, seamMinCoal: 1
    }
  };
  const BASE = {
    pltPer: 2,              // PLT = дээж × 2
    coverLith: ['SO', 'LO', 'CL'],
    coalLith: ['CO'],
    seamMinCoal: 1.5,       // үүнээс нимгэн давхаргыг бүсчлэхгүй (өөрийн интервалтай хэвээр)
    seamGap: 2,             // ойрхон (≤ м) хоёр давхаргыг нэг бүс болгоно
    minUnit: 1,             // литологиор хуваахад үүнээс нимгэнийг хөршид нийлүүлнэ
    autoSeamMin: 1,         // SEAM багана хоосон бол үүнээс зузаан нүүрсийг давхарга гэж үзнэ
    mainSeams: ['S8', 'S4', 'S3', 'S0'],   // бүсчлэх давхарга (зөвхөн эдгээр нэрээр эхэлсэн); хоосон бол бүгд
    mainN: 0,               // >0 бол үндсэн давхаргын MR, IR, IF, MF бүс бүрд энэ тооны дээж (анхдагч — унтраалттай)
    target: 0.7             // нийт дээж / цооногийн гүн ≈ 70% (зааварчилгаа)
  };
  function config(preset, over) {
    const p = PRESETS[preset] || PRESETS.guide;
    const c = JSON.parse(JSON.stringify(Object.assign({}, BASE, p)));
    if (over) {
      Object.keys(over).forEach((k) => {
        if (k === 'zones') Object.keys(over.zones).forEach((z) => { c.zones[z] = Object.assign({}, c.zones[z], over.zones[z]); });
        else c[k] = over[k];
      });
    }
    return c;
  }

  /* ---------- Оролтын мөрүүд ---------- */
  const norm = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/[\s_\-()./]+/g, '');
  const ALIAS = {
    hole: ['bhid', 'holeid', 'hole', 'drillholeid', 'drillhole', 'cooнoг', 'цооног'],
    from: ['from', 'fromm', 'depthfrom', 'mfrom', 'эхлэх'],
    to: ['to', 'tom', 'depthto', 'mto', 'дуусах'],
    thk: ['thickness', 'thk', 'thicknessm', 'зузаан'],
    lith: ['lithologyfirst', 'lithology', 'litho', 'lith', 'rock', 'литологи'],
    seam: ['seam', 'seamname', 'давхарга']
  };
  function mapHeader(header) {
    const h = header.map(norm), out = {};
    Object.keys(ALIAS).forEach((k) => {
      let i = h.findIndex((x) => ALIAS[k].includes(x));
      if (i < 0) i = h.findIndex((x) => ALIAS[k].some((a) => a.length > 3 && x.startsWith(a)));
      if (i >= 0) out[k] = i;
    });
    return out;
  }
  const toNum = (v) => { if (v == null || v === '') return null; if (typeof v === 'number') return isFinite(v) ? v : null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
  const r2 = (x) => Math.round(x * 100) / 100;

  // rows: [header, ...data] (массив массив). Буцаана: { holes: Map(hole -> units), warn: [], cols }
  function readRows(rows) {
    const warn = [];
    const hi = rows.findIndex((r) => { const m = mapHeader(r || []); return m.from != null && m.to != null; });
    if (hi < 0) return { holes: new Map(), warn: ['header'], cols: null };
    const cols = mapHeader(rows[hi]);
    const holes = new Map();
    for (let i = hi + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const f = toNum(r[cols.from]), t = toNum(r[cols.to]);
      if (f == null && t == null) continue;
      const hole = cols.hole != null ? String(r[cols.hole] == null ? '' : r[cols.hole]).trim() : 'HOLE';
      if (!hole) continue;
      if (f == null || t == null || t <= f) { warn.push({ row: i + 1, hole, code: 'badDepth' }); continue; }
      const lith = cols.lith != null ? String(r[cols.lith] == null ? '' : r[cols.lith]).trim().toUpperCase() : '';
      let seam = cols.seam != null ? String(r[cols.seam] == null ? '' : r[cols.seam]).trim() : '';
      if (seam && !/^S\d/i.test(seam)) seam = '';
      const thk = cols.thk != null ? toNum(r[cols.thk]) : null;
      if (thk != null && Math.abs(thk - (t - f)) > 0.02) warn.push({ row: i + 1, hole, code: 'thk', v: thk, calc: r2(t - f) });
      let a = holes.get(hole); if (!a) { a = []; holes.set(hole, a); }
      a.push({ f, t, lith, seam: seam.toUpperCase(), row: i + 1 });
    }
    holes.forEach((a, hole) => {
      a.sort((x, y) => x.f - y.f);
      for (let k = 1; k < a.length; k++) {
        const g = a[k].f - a[k - 1].t;
        if (g < -0.005) warn.push({ row: a[k].row, hole, code: 'overlap', v: r2(-g) });
        else if (g > 0.005) warn.push({ row: a[k].row, hole, code: 'gap', v: r2(g) });
      }
    });
    return { holes, warn, cols };
  }

  /* ---------- Давхарга ---------- */
  function findSeams(units, c) {
    const coal = (u) => c.coalLith.includes(u.lith);
    const named = units.some((u) => u.seam);
    let seams = [];
    if (named) {
      units.forEach((u) => {
        if (!u.seam) return;
        const s = seams[seams.length - 1];
        if (s && s.names[s.names.length - 1] === u.seam && u.f - s.t <= 1.0) { s.t = u.t; s.coal += coal(u) ? u.t - u.f : 0; }
        else seams.push({ names: [u.seam], f: u.f, t: u.t, coal: coal(u) ? u.t - u.f : 0, auto: false });
      });
      // SEAM нэргүй үлдсэн зузаан нүүрс → анхааруулга
    } else {
      units.forEach((u) => {
        if (!coal(u)) return;
        const s = seams[seams.length - 1];
        if (s && u.f - s.t <= 0.5) { s.t = u.t; s.coal += u.t - u.f; }
        else seams.push({ names: [], f: u.f, t: u.t, coal: u.t - u.f, auto: true });
      });
      seams = seams.filter((s) => s.coal >= c.autoSeamMin);
      seams.forEach((s, i) => { s.names = ['C' + (i + 1)]; });
    }
    // ойрхон давхаргуудыг нэгтгэнэ (жишээ нь S8B/S8A)
    const out = [];
    seams.forEach((s) => {
      const p = out[out.length - 1];
      if (p && s.f - p.t <= c.seamGap) { p.t = s.t; p.coal += s.coal; s.names.forEach((n) => { if (!p.names.includes(n)) p.names.push(n); }); p.auto = p.auto && s.auto; }
      else out.push(Object.assign({}, s, { names: s.names.slice() }));
    });
    out.forEach((s) => { s.name = s.names.join('/'); s.zoned = s.coal >= c.seamMinCoal; s.thk = s.t - s.f; s.main = isMain(s, c); });
    // Зааварчилгаа: бүс (MR, IR, давхарга, IF, MF, IB) зөвхөн 8, 4, 3, 0 давхаргад — бусад нь энгийн литологи
    if (c.mainSeams && c.mainSeams.length) return out.filter((s) => s.auto || s.main);
    return out;
  }

  /* ---------- Бүс ---------- */
  // segs: [{f, t, zone, seam}] — давхарга бүрт IR/MR дээр, IF/MF доор; зай хүрэхгүй бол харьцаагаар хуваана
  function zoneSegments(units, seams, c, pick) {
    const top = units[0].f, bot = units[units.length - 1].t;
    let cover = top;
    for (const u of units) { if (c.coverLith.includes(u.lith) && Math.abs(u.f - cover) < 0.01) cover = u.t; else break; }
    const Z = c.zones, segs = [];
    const add = (f, t, zone, seam, own) => { if (t - f > 1e-6) segs.push({ f, t, zone, seam: seam || null, own: own || null }); };
    const zoned = seams.filter((s) => (pick && pick[s.name] != null ? pick[s.name] : s.zoned));
    const seamsAll = seams.slice();
    // Хоосон зайг (давхаргын хооронд) бөглөх
    const fill = (f, t, above, below) => {
      // above — дээд давхарга (доод талд нь IF/MF), below — доод давхарга (дээд талд нь MR/IR)
      if (t - f <= 1e-6) return;
      const want = [];
      if (above) want.push(['IF', Z.IF.w], ['MF', Z.MF.w]);
      const tail = [];
      if (below) tail.push(['MR', Z.MR.w], ['IR', Z.IR.w]);
      const W = want.concat(tail).reduce((s, x) => s + x[1], 0), g = t - f;
      const k = W > g ? g / W : 1;
      let y = f;
      want.forEach(([z, w]) => { add(y, y + w * k, z, null, above); y += w * k; });
      let y2 = t; const tl = [];
      tail.slice().reverse().forEach(([z, w]) => { tl.unshift([y2 - w * k, y2, z]); y2 -= w * k; });
      add(y, y2, null);   // null → OB/IB/Cover доор шийднэ
      tl.forEach(([a, b, z]) => add(a, b, z, null, below));
    };
    let y = top, prev = null;
    zoned.forEach((s) => { fill(y, s.f, prev, s); add(s.f, s.t, 'SEAM', s.name); y = s.t; prev = s; });
    fill(y, bot, prev, null);
    // бүсгүй хэсэг → Cover / OB / IB
    const firstZ = zoned.length ? zoned[0].f : bot;
    const out = [];
    segs.forEach((s) => {
      if (s.zone) { out.push(s); return; }
      const parts = [];
      if (s.f < cover - 1e-6) parts.push({ f: s.f, t: Math.min(cover, s.t), zone: 'Cover' });
      const f2 = Math.max(s.f, cover);
      if (s.t - f2 > 1e-6) parts.push({ f: f2, t: s.t, zone: s.t <= firstZ + 1e-6 ? 'OB' : 'IB' });
      parts.forEach((p) => out.push(Object.assign(p, { seam: null })));
    });
    // Cover/MR/IR давхцал: Cover нь MR/IR-ийг таслана
    let res = [];
    out.forEach((s) => {
      if (s.zone !== 'Cover' && s.zone !== 'SEAM' && s.f < cover - 1e-6) { if (s.t > cover) res.push(Object.assign({}, s, { f: cover })); res.push(Object.assign({}, s, { zone: 'Cover', t: Math.min(cover, s.t) })); }
      else res.push(s);
    });
    res.sort((a, b) => a.f - b.f);
    // бүсчлээгүй (нимгэн) давхаргыг өөрийн интервал болгон таслана
    const thin = seamsAll.filter((s) => !zoned.includes(s));
    thin.forEach((s) => {
      const nx = [];
      res.forEach((g) => {
        if (g.zone === 'SEAM' || s.t <= g.f || s.f >= g.t) { nx.push(g); return; }
        if (s.f > g.f) nx.push(Object.assign({}, g, { t: s.f }));
        nx.push({ f: Math.max(s.f, g.f), t: Math.min(s.t, g.t), zone: 'SEAM', seam: s.name, thin: true, host: g.zone });
        if (s.t < g.t) nx.push(Object.assign({}, g, { f: s.t }));
      });
      res = nx;
    });
    // литологийн заагт наалдуулах (давхаргын ирмэг, Cover-ийн ёроолыг хөдөлгөхгүй)
    if (c.snap > 0) {
      const contacts = [...new Set(units.flatMap((u) => [u.f, u.t]))].sort((a, b) => a - b);
      const fixed = new Set([top, bot, cover].concat(seams.flatMap((s) => [s.f, s.t])).map((x) => x.toFixed(3)));
      for (let i = 1; i < res.length; i++) {
        const b = res[i].f;
        if (fixed.has(b.toFixed(3)) || res[i].zone === 'SEAM' || res[i - 1].zone === 'SEAM') continue;
        let best = null;
        contacts.forEach((x) => { if (Math.abs(x - b) <= c.snap && x > res[i - 1].f + 0.3 && x < res[i].t - 0.3 && (best == null || Math.abs(x - b) < Math.abs(best - b))) best = x; });
        if (best != null) { res[i - 1].t = best; res[i].f = best; }
      }
    }
    return { segs: res.filter((s) => s.t - s.f > 1e-6), cover };
  }

  /* ---------- Литологи ---------- */
  function lithMix(units, f, t) {
    const acc = new Map();
    units.forEach((u) => { const o = Math.min(u.t, t) - Math.max(u.f, f); if (o > 1e-6 && u.lith) acc.set(u.lith, (acc.get(u.lith) || 0) + o); });
    const tot = [...acc.values()].reduce((a, b) => a + b, 0);
    const list = [...acc.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, p: tot ? v / tot : 0 }));
    return { dom: list.length ? list[0].k : '', mix: list.filter((x) => x.p >= 0.05) };
  }
  function splitLith(units, f, t, minUnit) {
    let a = [];
    units.forEach((u) => { const lo = Math.max(u.f, f), hi = Math.min(u.t, t); if (hi - lo > 1e-6) a.push({ f: lo, t: hi, lith: u.lith }); });
    const merge = (x) => { const o = []; x.forEach((u) => { const p = o[o.length - 1]; if (p && p.lith === u.lith) p.t = u.t; else o.push(Object.assign({}, u)); }); return o; };
    a = merge(a);
    while (a.length > 1) {
      let i = -1, m = 1e9;
      a.forEach((u, k) => { const d = u.t - u.f; if (d < minUnit && d < m) { m = d; i = k; } });
      if (i < 0) break;
      const j = i === 0 ? 1 : i === a.length - 1 ? i - 1 : ((a[i - 1].t - a[i - 1].f) >= (a[i + 1].t - a[i + 1].f) ? i - 1 : i + 1);
      const lo = Math.min(i, j), hi = Math.max(i, j);
      a.splice(lo, 2, { f: a[lo].f, t: a[hi].t, lith: a[j].lith });
      a = merge(a);
    }
    return a;
  }

  /* ---------- Дээж ---------- */
  function count(thk, z) {
    let n = Math.ceil(thk / z.cof - 1e-9);
    const mn = thk < 1 ? 1 : (z.min || 1);
    n = Math.max(mn, n);
    if (z.max) n = Math.min(z.max, n);
    return n;
  }

  /* ---------- Үндсэн давхарга ---------- */
  // S8, S4, S3, S0 (S8A, S4B, S0D… мөн) — нэгтгэсэн нэрийн аль нэг нь таарвал үндсэн
  function isMain(seam, c) {
    if (!seam || !c.mainSeams || !c.mainSeams.length) return false;
    return (seam.names || [seam.name]).some((n) => c.mainSeams.some((p) => { const P = String(p).trim().toUpperCase(); return P && String(n).toUpperCase().startsWith(P) && !/\d/.test(String(n).charAt(P.length)); }));
  }

  /* ---------- Нэг цооног ---------- */
  function planHole(units, cfg, pick) {
    const c = cfg;
    const seams = findSeams(units, c);
    const { segs, cover } = zoneSegments(units, seams, c, pick);
    const ints = [];
    segs.forEach((s) => {
      const z = s.zone;
      const parts = (c.split && (z === 'OB' || z === 'IB')) ? splitLith(units, s.f, s.t, c.minUnit) : [{ f: s.f, t: s.t }];
      parts.forEach((p) => {
        const thk = p.t - p.f, lm = lithMix(units, p.f, p.t);
        let zc = c.zones[z === 'SEAM' ? (s.thin ? (s.host || 'IB') : 'SEAM') : z];
        const main = c.mainN > 0 && ['MR', 'IR', 'IF', 'MF'].includes(z) && isMain(s.own, c);
        // үндсэн давхаргын бүс: бүтэн өргөнд mainN дээж (зай хүрэхгүй бол харьцаагаар, доод тал нь min)
        if (main) zc = { cof: zc.w / c.mainN, min: Math.min(zc.min || 1, c.mainN), max: c.mainN, w: zc.w };
        const n = count(thk, z === 'SEAM' && s.thin ? Object.assign({}, zc, { min: 1 }) : zc);
        ints.push({ f: r2(p.f), t: r2(p.t), thk: r2(thk), zone: z === 'SEAM' ? s.seam : z, kind: z, seam: s.seam || (s.own ? s.own.name : null), thin: !!s.thin, main,
          lith: lm.dom, mix: lm.mix, n, plt: n * c.pltPer, cof: zc.cof, fixed: z === 'SEAM' && !s.thin && zc.min === zc.max });
      });
    });
    const tot = { n: 0, plt: 0, by: {} };
    ints.forEach((i) => { tot.n += i.n; tot.plt += i.plt; const k = i.kind; const b = tot.by[k] || (tot.by[k] = { n: 0, plt: 0, m: 0, k: 0 }); b.n += i.n; b.plt += i.plt; b.m += i.thk; b.k++; });
    return { seams, cover: r2(cover), top: units[0].f, bot: units[units.length - 1].t, ints, tot };
  }

  const SPE = { ZONES, PRESETS, BASE, config, readRows, findSeams, planHole, lithMix, count, isMain };
  if (typeof module !== 'undefined' && module.exports) module.exports = SPE; else root.SPE = SPE;
})(typeof window !== 'undefined' ? window : globalThis);
