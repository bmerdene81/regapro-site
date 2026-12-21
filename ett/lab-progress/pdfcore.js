/* PDF тайлангийн хуудаснаас үр дүн задлах цөм — хөтөч ба node-д ижил.
   page items: pdf.js getTextContent().items ({str, transform:[a,b,c,d,x,y]}) */
(function (root) {
  'use strict';
  // мөр болгон бүлэглэх (y ойролцоо), мөр дотор x-ээр эрэмбэлэх
  function lines(items) {
    const it = items.filter((x) => x.str && x.str.trim()).map((x) => ({ s: x.str.replace(/\s+/g, ' ').trim(), x: x.transform[4], y: x.transform[5] }));
    it.sort((a, b) => b.y - a.y || a.x - b.x);
    const L = [];
    it.forEach((o) => {
      const l = L.length ? L[L.length - 1] : null;
      if (l && Math.abs(l.y - o.y) <= 2.5) l.c.push(o); else L.push({ y: o.y, c: [o] });
    });
    return L.map((l) => { l.c.sort((a, b) => a.x - b.x); return { y: l.y, c: l.c, t: l.c.map((c) => c.s).join(' ') }; });
  }
  const num = (s) => { if (s == null) return null; const m = String(s).replace(/,(?=\d{3}\b)/g, '').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : null; };
  const TESTS = [
    ['tri', /TRIAXIAL/i], ['ucs', /UNIAXIAL COMPRESSIVE/i], ['bts', /TENSILE STRENGTH/i],
    ['dsh', /DIRECT SHEAR/i], ['slk', /SLAKE DURABILITY/i], ['msn', /MOISTURE SENSITIVITY/i]
  ];
  // Шошгоны баруун талын утга: тухайн мөрөнд шошгоны дараах эхний тоо/текст; олдохгүй бол дараагийн 3 мөрөөс шошгоны x-ээс баруун талд байгаа ганц тоо
  function after(L, re, opt) {
    opt = opt || {};
    for (let i = 0; i < L.length; i++) {
      const c = L[i].c;
      for (let j = 0; j < c.length; j++) {
        if (!re.test(c[j].s)) continue;
        // ижил мөрөнд, шошгоноос баруун тийш, дараагийн шошго хүртэл
        const lx = c[j].x, maxX = opt.maxDx ? lx + opt.maxDx : Infinity;
        for (let k = j + 1; k < c.length; k++) {
          if (c[k].x > maxX) break;
          if (opt.text) { if (/Duration|, ?sec$|^Comment|[:,]$/i.test(c[k].s)) return null; return c[k].s; }
          else { const v = num(c[k].s); if (v != null && /^[-\d.,\s%]+$/.test(c[k].s)) return v; if (/[A-Za-z]{3,}/.test(c[k].s)) break; }
        }
        // доорх мөрүүд (шошго 2 мөрөнд хуваагдсан тохиолдол)
        if (opt.below !== false) {
          for (let d = 1; d <= (opt.rows || 3) && i + d < L.length; d++) {
            const cc = L[i + d].c.filter((o) => o.x > lx && o.x < maxX);
            const hit = cc.find((o) => (opt.text ? !/[:,]$|Duration|, ?sec$|^Comment/i.test(o.s) : /^-?[\d.,]+%?$/.test(o.s)));
            if (hit) return opt.text ? hit.s : num(hit.s);
            if (cc.some((o) => /[A-Za-z]{4,}/.test(o.s) && !/^(MPa|GPa|\(g\)|%|kN)$/i.test(o.s))) break;
          }
        }
        return null;
      }
    }
    return null;
  }
  function textAfter(L, re) {
    for (const l of L) { const m = l.t.match(re); if (m) return m[1].trim(); }
    return '';
  }
  // Нэг хуудсыг задлах. Тайлангийн нүүр хуудас биш бол null.
  function parsePage(items) {
    const L = lines(items), all = L.map((l) => l.t).join('\n');
    if (!/Lab Sample ID/i.test(all)) return null;
    const head = (all.match(/^.*TEST RESULTS.*$/mi) || [''])[0];
    const tt = TESTS.find(([, re]) => re.test(head)) || TESTS.find(([, re]) => re.test(all));
    const R = { test: tt ? tt[0] : '', v: {} };
    R.lab = textAfter(L, /Lab Sample ID\s+(\S+)/i);
    R.sid = textAfter(L, /(?:^|\s)Sample ID\s+(\S+)/i);
    if (R.sid === R.lab) { const m = all.match(/\bSample ID\s+([A-Z]+_\d+-GT-\S+)/); if (m) R.sid = m[1]; }
    R.hole = textAfter(L, /Drillhole ID\s+(\S+)/i);
    R.lith = textAfter(L, /Lithology\s+([A-Z]{1,4})\b/);
    const iv = all.match(/Interval \(m\)\s+([\d.]+)\s*[–-]\s*([\d.]+)/);
    if (iv) { R.from = +iv[1]; R.to = +iv[2]; }
    R.tdate = textAfter(L, /Date of testing\s+(.+)/i);
    R.sdate = textAfter(L, /Date sampled\s+(.+)/i);
    R.by = textAfter(L, /Tested by\s+(\S+)/i);
    const V = R.v, put = (k, x) => { if (x != null && x !== '') V[k] = x; };
    put('mc', after(L, /^Moisture content/i));
    put('dens', after(L, /^Density, g/i));
    if (R.test === 'bts' || R.test === 'ucs' || R.test === 'tri') {
      put('load', after(L, /^Peak [Ll]oad/));
      put('sig', after(L, /^Maximum strength/i, { maxDx: 260, rows: 3 }));
      put('fail', after(L, /^Failure mode/i, { text: true, maxDx: 260 }));
    }
    if (R.test === 'ucs' || R.test === 'tri') {
      put('esec', after(L, /^Esec/i)); put('etan', after(L, /^Etan/i)); put('nu', after(L, /^Poisson/i));
    }
    if (R.test === 'tri') {
      R.sub = textAfter(L, /Sub Sample ID\s+(\S+)/i) || R.lab;
      put('s3', after(L, /^Confining Pressure/i, { rows: 3 }));
    }
    if (R.test === 'slk') {
      // утга нь 2 мөрт шошгоны дунд (дээр/доор) байрлана — y-ийн мужаар хайна
      const ia = L.findIndex((x) => /Slake Durability Index/i.test(x.t)), ib = L.findIndex((x) => /Index 2, Id/i.test(x.t));
      if (ia >= 0 && ib >= 0) {
        const lab2 = L[ib].c.find((o) => /Index 2, Id/i.test(o.s)), y0 = Math.min(L[ia].y, L[ib].y) - 3, y1 = Math.max(L[ia].y, L[ib].y) + 3;
        const ns = []; L.forEach((l) => { if (l.y >= y0 && l.y <= y1) l.c.forEach((o) => { if (/^-?[\d.,]+$/.test(o.s)) ns.push(o); }); });
        const a1 = ns.find((o) => o.x < lab2.x), a2 = ns.find((o) => o.x > lab2.x);
        if (a1) V.id1 = num(a1.s); if (a2) V.id2 = num(a2.s);
      }
      const ty = all.match(/\bTYPE\s*\n\s*(I{1,3}V?)\b/); if (ty) V.type = ty[1];
    }
    if (R.test === 'msn') {
      put('crack', after(L, /^Cracking/i)); put('talus', after(L, /^Talus/i)); put('brk', after(L, /^Breaking/i));
      put('app', after(L, /^\(0–3\)$|^Appearance of water/i, { rows: 2 }));
      put('rating', after(L, /^Rating, R/i));
    }
    if (R.test === 'dsh') {
      const row = (re) => { const l = L.find((x) => re.test(x.t)); return l ? l.c.map((o) => o.s).filter((s) => /^-?[\d.,]+$/.test(s)).map(num) : []; };
      const rowB = (re) => { const i = L.findIndex((x) => re.test(x.t)); if (i < 0) return []; for (let d = 0; d <= 3; d++) { const n = (L[i + d] ? L[i + d].c : []).map((o) => o.s).filter((s) => /^-?[\d.,]+$/.test(s)).map(num); if (n.length >= 2) return n; } return []; };
      const ns = row(/^Normal Stress/i), ps = rowB(/^Peak Shear Stress/i), rs = rowB(/^Residual Shear/i);
      if (ns.length) V.sn = ns; if (ps.length) V.tp = ps; if (rs.length) V.tr = rs;
      put('c', after(L, /^Apparent Cohesion/i, { maxDx: 220 })); put('phi', after(L, /^Angle of Shear Resistance/i));
      put('cr', after(L, /^Residual Cohesion/i, { maxDx: 220 })); put('phir', after(L, /^Residual Angle of Shear/i, { rows: 3 }) ?? after(L, /^Resistance$/i, { rows: 2 }));
      const sp = L.findIndex((x) => /Moisture content, %\s+Bulk specific gravity/i.test(x.t));
      if (sp >= 0 && L[sp + 1]) { const n = L[sp + 1].c.map((o) => num(o.s)).filter((x) => x != null); if (n.length === 3) { V.mc = n[0]; V.sg = n[1]; V.dens = n[2]; } }
    }
    // гол утга
    const main = { bts: 'sig', ucs: 'sig', tri: 'sig', slk: 'id2', msn: 'rating', dsh: 'c' }[R.test];
    R.main = main && V[main] != null ? V[main] : null;
    R.empty = main ? V[main] == null : true;
    return R;
  }
  const API = { lines, parsePage, num };
  if (typeof module !== 'undefined') module.exports = API; else root.PDFX_CORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
