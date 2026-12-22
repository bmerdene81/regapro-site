/* RegaPro · ЭТТ · Модел — тооцооны хэсэг (2026-12-22). Дэлгэцээс хамааралгүй, цэвэр функцууд.
   Цооног × давхаргын огтлолцол → гадаргуу (кригинг эсвэл IDW, алдааг нь цооног бүрийг хасаж шалгана) → блок → тонн, найдвар
   → далд уурхайн панелийн байршил, хуваарь, баганын нөөц коэффициент. Координат: UTM (WGS84), метр. */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180;
  /* ---------- UTM (Krüger) ---------- */
  const A = 6378137, FL = 1 / 298.257223563, K0 = 0.9996, N3 = FL / (2 - FL), AA = A / (1 + N3) * (1 + N3 ** 2 / 4 + N3 ** 4 / 64);
  const AL = [N3 / 2 - 2 * N3 ** 2 / 3 + 5 * N3 ** 3 / 16, 13 * N3 ** 2 / 48 - 3 * N3 ** 3 / 5, 61 * N3 ** 3 / 240];
  const BE = [N3 / 2 - 2 * N3 ** 2 / 3 + 37 * N3 ** 3 / 96, N3 ** 2 / 48 + N3 ** 3 / 15, 17 * N3 ** 3 / 480];
  const DE = [2 * N3 - 2 * N3 ** 2 / 3 - 2 * N3 ** 3, 7 * N3 ** 2 / 3 - 8 * N3 ** 3 / 5, 56 * N3 ** 3 / 15];
  const zoneOf = (lon) => Math.floor((lon + 180) / 6) + 1;
  function toUTM(lon, lat, zone) {
    const l = (lon - (zone * 6 - 183)) * RAD, s = Math.sin(lat * RAD), k = 2 * Math.sqrt(N3) / (1 + N3);
    const t = Math.sinh(Math.atanh(s) - k * Math.atanh(k * s)), xi = Math.atan2(t, Math.cos(l)), et = Math.atanh(Math.sin(l) / Math.sqrt(1 + t * t));
    let x = et, y = xi; AL.forEach((a, i) => { const j = 2 * (i + 1); x += a * Math.cos(j * xi) * Math.sinh(j * et); y += a * Math.sin(j * xi) * Math.cosh(j * et); });
    return [500000 + K0 * AA * x, K0 * AA * y];
  }
  function fromUTM(E, N, zone) {
    const xi = N / (K0 * AA), et = (E - 500000) / (K0 * AA); let x = xi, y = et;
    BE.forEach((b, i) => { const j = 2 * (i + 1); x -= b * Math.sin(j * xi) * Math.cosh(j * et); y -= b * Math.cos(j * xi) * Math.sinh(j * et); });
    const c = Math.asin(Math.sin(x) / Math.cosh(y)); let p = c; DE.forEach((d, i) => { p += d * Math.sin(2 * (i + 1) * c); });
    return [(zone * 6 - 183) + Math.atan2(Math.sinh(y), Math.cos(x)) / RAD, p / RAD];
  }
  /* ---------- Геометр ---------- */
  const inRing = (R, x, y) => { let k = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const a = R[i], b = R[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) k = !k; } return k; };
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / q)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const lineD = (L, x, y) => { let d = Infinity; L.forEach((P) => { for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(x, y, P[i], P[i + 1])); }); return d; };
  function hull(P) {
    const Q = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (Q.length < 3) return Q;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const h = (L) => { const r = []; L.forEach((p) => { while (r.length > 1 && cr(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop(); r.push(p); }); r.pop(); return r; };
    return h(Q).concat(h(Q.slice().reverse()));
  }
  const median = (a) => { const b = a.filter((v) => isFinite(v)).sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const rms = (a) => Math.sqrt(mean(a.map((v) => v * v)) || 0);
  /* ---------- Давхаргын нэр, огтлолцол («Цооногийн 3D орчин»-той ижил дүрэм) ---------- */
  const SEAM_ORDER = ['S13', 'S12', 'S11', 'S10', 'S9D', 'S9C', 'S9B', 'S9A', 'S8D', 'S8C', 'S8B', 'S8A', 'S7', 'S4C', 'S4B', 'S4A', 'S3', 'S0'];
  function normSeam(name) {
    if (!name) return null;
    const u = String(name).toUpperCase().replace(/\s+/g, '').replace('SEAM', 'S');
    let m = /^S(1[0-3])\d*$/.exec(u); if (m) return 'S' + m[1];
    m = /^S(\d)([A-D])?(\d*)$/.exec(u); if (!m) return null;
    const main = m[1], ply = m[2], dig = m[3];
    if (main === '0' || main === '3' || !'489'.includes(main)) return 'S' + main;
    if (ply) return 'S' + main + ply;
    return dig && '1234'.includes(dig[0]) ? 'S' + main + 'ABCD'[+dig[0] - 1] : 'S' + main + '?';
  }
  function cluster(list) {   // 10 м-ээс бага завсартай хэсгүүдийг нийлүүлж, хамгийн их нүүрстэйг авна
    const cl = []; list.sort((a, b) => a[0] - b[0]).forEach(([f, t]) => { const l = cl[cl.length - 1]; if (l && f - l[1] <= 10) { l[1] = Math.max(l[1], t); l[2] += t - f; } else cl.push([f, t, t - f]); });
    return cl.reduce((a, b) => (b[2] > a[2] ? b : a));
  }
  const isCoal = (c) => /^CO/.test(c || '');
  // Төлөвлөсөн литологи дахь нэртэй давхаргууд. amb — үе нь тодорхойгүй («S8» гэж ганц нэрлэсэн)
  function planned(h) {
    const m = new Map(), amb = [], P = []; (h.lith || []).forEach((r) => { if (!r.s || !isCoal(r.c)) return; const s = normSeam(r.s); if (!s) return; if (!m.has(s)) m.set(s, []); m.get(s).push([r.f, r.t]); });
    m.forEach((l, s) => { if (s.endsWith('?')) { amb.push(s.slice(0, -1)); return; } const [f, t, net] = cluster(l); P.push({ s, f, t, net }); });
    P.sort((a, b) => SEAM_ORDER.indexOf(a.s) - SEAM_ORDER.indexOf(b.s)); return { P, amb };
  }
  // Бодитоор өрөмдсөн (Trigtek) нүүрсний биетүүд: 0.6 м хүртэлх завсрыг нийлүүлнэ, 0.3 м-ээс нимгэнийг авахгүй
  function bodies(h) { const c = []; (h.trig || []).forEach((r) => { if (!isCoal(r.c)) return; const q = c[c.length - 1]; if (q && r.f - q.t <= 0.6) { q.t = Math.max(q.t, r.t); q.net += r.t - r.f; } else c.push({ f: r.f, t: r.t, net: r.t - r.f }); }); return c.filter((q) => q.net >= 0.3); }
  /* Давхаргын тулгалт (автомат): төлөвлөсөн давхаргуудыг дарааллыг нь эвдэлгүйгээр өрөмдсөн нүүрсний биетүүдэд оноож, нийт зардал хамгийн бага хувилбарыг олно.
     Зардал = гүний зөрүү + зузааны харьцаа + хөрш давхаргуудын зөрүү огцом өөрчлөгдөх + олдоогүй давхарга. */
  function match(pr, B) {
    const SD = 40, SK = 5, WIN = 80, runs = [], mid = (q) => (q.f + q.t) / 2;
    for (let i = 0; i < B.length; i++) { let net = 0; for (let j = i; j < B.length && j < i + 14; j++) { net += B[j].net; if (j > i && B[j].f - B[j - 1].t > 6) break; if (net / (B[j].t - B[i].f) >= 0.45) runs.push({ i, j, f: B[i].f, t: B[j].t, net }); } }
    const n = pr.length, R = runs.length, C = [], K = [], out = new Map(); if (!n || !R) return out;
    for (let k = 0; k < n; k++) {
      C.push(new Float64Array(R).fill(1e9)); K.push(new Int32Array(R).fill(-1));
      for (let r = 0; r < R; r++) {
        const d = mid(runs[r]) - mid(pr[k]); if (Math.abs(d) > WIN) continue;
        const u = Math.abs(d) / SD + 0.9 * Math.abs(Math.log((runs[r].net + 0.6) / (pr[k].net + 0.6))) - Math.min(1.2, runs[r].net * 0.12); let b = k * SK + 0.2, p = -1;
        for (let q = 0; q < k; q++) { const sp = 3 + 0.05 * Math.max(10, pr[k].f - pr[q].f); for (let e = 0; e < R; e++) { if (C[q][e] > 1e8 || runs[e].j >= runs[r].i) continue; const c = C[q][e] + (k - q - 1) * SK + Math.abs(d - mid(runs[e]) + mid(pr[q])) / sp; if (c < b) { b = c; p = q * R + e; } } }
        C[k][r] = b + u; K[k][r] = p;
      }
    }
    let best = n * SK, at = -1; for (let k = 0; k < n; k++) for (let r = 0; r < R; r++) { const c = C[k][r] + (n - 1 - k) * SK; if (c < best) { best = c; at = k * R + r; } }
    while (at >= 0) { const k = Math.floor(at / R), r = at % R; out.set(pr[k].s, { f: runs[r].f, t: runs[r].t, net: runs[r].net }); at = K[k][r]; }
    return out;
  }
  /* holes: [{ id, x, y, zg, drilled, dip, az, lith:[{f,t,c,s}], trig:[{f,t,c}] }]
     o: { src:'drill'|'plan', fill (хараахан өрөмдөөгүй гүнийг төлөвлөснөөр нөхөх), ov: { цооног: { давхарга: [f,t] | 'plan' | 'none' } } }
     → by: давхарга → цэгүүд (k: 'D' өрөмдсөн, 'M' гараар, 'P' төлөвлөсөн), per: цооног → тулгалт */
  function correlate(holes, o) {
    const by = new Map(), per = new Map(), barren = new Map();
    holes.forEach((h) => {
      if (!(h.lith || []).length && !(h.trig || []).length) return;
      const { P, amb } = planned(h), B = bodies(h), reach = Math.max(0, ...(h.trig || []).map((r) => r.t)), M = o.src === 'plan' ? new Map() : match(P, B), ov = (o.ov || {})[h.id] || {}, rows = [];
      const di = (h.dip != null && h.dip < 0 && h.dip >= -90 ? h.dip : -90) * RAD, az = (h.az || 0) * RAD, sn = Math.abs(Math.sin(di)), at = (d) => [h.x + d * Math.cos(di) * Math.sin(az), h.y + d * Math.cos(di) * Math.cos(az), h.zg + d * Math.sin(di)];
      [...new Set(P.map((p) => p.s).concat(Object.keys(ov)))].sort((a, b) => SEAM_ORDER.indexOf(a) - SEAM_ORDER.indexOf(b)).forEach((s) => {
        const p = P.find((q) => q.s === s) || null, w = ov[s]; let m = M.get(s) || null, k = m ? 'D' : null;
        if (Array.isArray(w)) { const c = B.filter((b) => b.t > w[0] - 0.05 && b.f < w[1] + 0.05); m = { f: w[0], t: w[1], net: c.length ? c.reduce((q, b) => q + b.net, 0) : w[1] - w[0] }; k = 'M'; } else if (w === 'plan') { m = p; k = 'P'; } else if (w === 'none') { m = null; k = 'N'; }
        else if (!m && p && (o.src === 'plan' || !reach || (o.fill && p.t > reach))) { m = p; k = 'P'; }   // өрөмдөөд олдоогүй давхаргыг төлөвлөснөөр нөхөхгүй
        const r = { s, plan: p, use: m, k, hand: w != null }; rows.push(r); if (!m) return;
        const a = at(m.f), b = at(m.t), q = { hole: h.id, s, f: m.f, t: m.t, x: a[0], y: a[1], roof: a[2], floor: b[2], gross: (m.t - m.f) * sn, net: Math.min(m.net, m.t - m.f) * sn, k };
        if (!by.has(s)) by.set(s, []); by.get(s).push(q);
      });
      per.set(h.id, { h, rows, B, amb });
    });
    by.forEach((L, s) => { const u = [], rk = { M: 0, D: 1, P: 2 }; L.sort((a, b) => rk[a.k] - rk[b.k]).forEach((p) => { if (!u.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 15)) u.push(p); }); by.set(s, u); });
    // Давхарга тэмдэглэгдээгүй цооног: дээд, доод давхарга нь хоёулаа байгаа, нэр нь эргэлзээгүй
    SEAM_ORDER.forEach((s, i) => { if (!by.has(s)) return; const L = []; per.forEach(({ h, rows, amb }) => { const e = rows.find((r) => r.s === s); if ((e && e.use) || amb.includes(s.slice(0, 2))) return; const ix = rows.map((r) => SEAM_ORDER.indexOf(r.s)); if (ix.some((j) => j < i) && ix.some((j) => j > i)) L.push({ hole: h.id, x: h.x, y: h.y }); }); if (L.length) barren.set(s, L); });
    return { by, per, barren };
  }
  /* ---------- PLT → нэг тэнхлэгийн бат бөх ----------
     Is50 = P/De²·(De/50)^0.45 (тэнхлэгийн дагуу: De² = 4WD/π). Коэффициент K-г ижил цооног, ижил чулуулаг, 1.5 м дотор байгаа лабын үр дүнгээс тооцно. */
  const is50 = (kN, W, D) => { const q = 4 * W * D / Math.PI; return kN * 1000 / q * Math.pow(Math.sqrt(q) / 50, 0.45); };
  function pltCal(plt, ucs) { const L0 = (c) => String(c || '').split('/')[0], r = [], by = new Map(); plt.forEach((p) => { if (!by.has(p.h)) by.set(p.h, []); by.get(p.h).push(p); }); ucs.forEach((u) => { const m = (u.f + u.t) / 2, l = (by.get(u.h) || []).filter((p) => Math.abs((p.f + p.t) / 2 - m) < 1.5 && L0(p.l) === L0(u.l)); if (l.length) r.push(u.v / median(l.map((p) => p.is))); }); return { K: r.length >= 20 ? median(r) : 24, n: r.length }; }
  /* ---------- Интерполяци ---------- */
  function invert(M) {   // Гаусс–Жордан, мөр сэлгэлттэй
    const n = M.length, a = M.map((r, i) => { const q = new Float64Array(2 * n); q.set(r); q[n + i] = 1; return q; });
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      if (Math.abs(a[p][c]) < 1e-12) return null; const t = a[c]; a[c] = a[p]; a[p] = t;
      const d = a[c][c], rc = a[c]; for (let j = c; j < 2 * n; j++) rc[j] /= d;
      for (let r = 0; r < n; r++) { if (r === c) continue; const f = a[r][c]; if (!f) continue; const rr = a[r]; for (let j = c; j < 2 * n; j++) rr[j] -= f * rc[j]; }
    }
    return a.map((r) => r.subarray(n));
  }
  const sph = (h) => (h >= 1 ? 0 : 1 - 1.5 * h + 0.5 * h * h * h);
  function plane(P, v) {   // хамгийн бага квадратын хавтгай z = a + b·x + c·y
    const n = P.length, mx = mean(P.map((p) => p[0])), my = mean(P.map((p) => p[1])), mv = mean(v); let xx = 0, xy = 0, yy = 0, xv = 0, yv = 0;
    for (let i = 0; i < n; i++) { const x = P[i][0] - mx, y = P[i][1] - my, w = v[i] - mv; xx += x * x; xy += x * y; yy += y * y; xv += x * w; yv += y * w; }
    const D = xx * yy - xy * xy; if (n < 4 || Math.abs(D) < 1e-6 * xx * yy) return { a: mv, b: 0, c: 0, mx, my, f: () => mv };
    const b = (xv * yy - yv * xy) / D, c = (yv * xx - xv * xy) / D; return { a: mv, b, c, mx, my, f: (x, y) => mv + b * (x - mx) + c * (y - my) };
  }
  function idwFit(P, v, drift, skip) {
    const Q = skip == null ? P : P.filter((_, i) => i !== skip), w = skip == null ? v : v.filter((_, i) => i !== skip), T = drift ? plane(Q, w) : { f: () => 0 }, r = w.map((q, i) => q - T.f(Q[i][0], Q[i][1])), n = Q.length;
    return (x, y) => { let s = 0, t = 0; for (let i = 0; i < n; i++) { const d2 = (x - Q[i][0]) ** 2 + (y - Q[i][1]) ** 2, k = 1 / (d2 * d2 + 1); s += k * r[i]; t += k; } return T.f(x, y) + s / t; };   // зайн 4 зэрэг: ойрын цооног давамгайлна
  }
  // Кригинг. q: { R (зай), ng (санамсаргүй хэсэг), kr, az (анизотроп), dr (чиг хандлага), g (гаусс эсвэл бөмбөлөг) }
  function krig(P, v, q, need) {
    const n = P.length, mx = mean(P.map((p) => p[0])), my = mean(P.map((p) => p[1])), nd = q.dr ? 3 : 1; if (n < nd + 4) return null;
    const c = Math.cos((q.az || 0) * RAD), s = Math.sin((q.az || 0) * RAD), kr = q.kr || 1, cv = q.g ? (h) => Math.exp(-3 * h * h) : sph;
    const di = (dx, dy) => Math.hypot(dx * c + dy * s, (dy * c - dx * s) * kr) / q.R, Fd = (x, y) => (nd === 3 ? [1, (x - mx) / 1000, (y - my) / 1000] : [1]), M = [];
    for (let i = 0; i < n + nd; i++) M.push(new Float64Array(n + nd));
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = i === j ? 1 : (1 - q.ng) * cv(di(P[i][0] - P[j][0], P[i][1] - P[j][1])); Fd(P[i][0], P[i][1]).forEach((f, e) => { M[i][n + e] = f; M[n + e][i] = f; }); }
    const V = invert(M); if (!V) return null; const b = V.map((r) => { let t = 0; for (let j = 0; j < n; j++) t += r[j] * v[j]; return t; }), err = []; for (let i = 0; i < n; i++) err.push(b[i] / V[i][i]);   // цооног бүрийг хассан алдаа (Dubrule, 1983)
    if (err.some((e) => !isFinite(e))) return null; if (!need) return { err };
    return { m: 'krig', q, err, rmse: rms(err), f: (x, y) => { let t = 0; for (let i = 0; i < n; i++) { const h = di(x - P[i][0], y - P[i][1]); t += b[i] * (h < 1e-6 ? 1 : (1 - q.ng) * cv(h)); } const F = Fd(x, y); for (let e = 0; e < nd; e++) t += b[n + e] * F[e]; return t; } };
  }
  const idwE = (P, v, drift) => { const e = v.map((q, i) => q - idwFit(P, v, drift, i)(P[i][0], P[i][1])); return { m: 'idw', err: e, rmse: rms(e), f: idwFit(P, v, drift) }; };
  // Бүтэц (таазны өндөр): атираа, налуу нь бүх давхаргад нийтлэг тул параметрийг бүх давхаргын нийт алдаагаар нэг дор сонгоно
  function structure(S) {
    const T = S.filter((q) => q.L.length >= 8); let best = null; if (!T.length) return null;
    [1500, 3000, 6000, 12000].forEach((R) => [0.02, 0.1].forEach((ng) => [[1, 0], [2, 0], [2, 30], [2, 60], [2, 90], [2, 120], [2, 150]].forEach(([kr, az]) => [0, 1].forEach((dr) => { const q = { R, ng, kr, az, dr, g: 1 }, e = []; for (const t of T) { const r = krig(t.P, t.z, q); if (!r) return; e.push(...r.err); } const m = rms(e); if (!best || m < best.rmse) best = { q, rmse: m, med: median(e.map(Math.abs)), n: e.length }; }))));
    return best;
  }
  function thick(P, v, method) {
    const I = idwE(P, v, false); if (method === 'idw' || P.length < 5) return I; let best = null;
    [600, 1200, 2500, 5000].forEach((R) => [0.1, 0.3, 0.6, 0.9].forEach((ng) => { const k = krig(P, v, { R, ng, dr: 0 }); if (k) { const m = rms(k.err); if (!best || m < best.m) best = { m, q: { R, ng, dr: 0 } }; } }));
    const K = best && krig(P, v, best.q, true); return K && (method === 'krig' || K.rmse <= I.rmse) ? K : I;
  }
  /* ---------- Газрын гадарга (тогтмол тор, шугаман) ---------- */
  function terrain(g) { return (x, y) => { const u = Math.max(0, Math.min(g.nx - 1.001, (x - g.x0) / g.dx)), w = Math.max(0, Math.min(g.ny - 1.001, (y - g.y0) / g.dy)), i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, k = j * g.nx + i; return (g.z[k] * (1 - a) + g.z[k + 1] * a) * (1 - b) + (g.z[k + g.nx] * (1 - a) + g.z[k + g.nx + 1] * a) * b; }; }
  /* ---------- Модел: давхарга бүрийн гадаргуу + блок ---------- */
  // D: { holes, area:[rings], faults:[paths], ground(x,y), rock: Map hole→[{m (гүн), v (МПа), lab}] }
  // o: { src, fill, ov, method, B, d1, d2, dmax, ext, useArea, barren, roofH }
  function surfaces(D, o) {
    const C = correlate(D.holes, o), S = [], few = [], hm = new Map(D.holes.map((h) => [h.id, h]));
    SEAM_ORDER.forEach((s) => { const L = C.by.get(s); if (!L) return; if (L.length < 3) { few.push([s, L.length]); return; } S.push({ s, L, P: L.map((p) => [p.x, p.y]), z: L.map((p) => p.roof) }); });
    const st = o.method === 'idw' ? null : structure(S);
    S.forEach((q) => { const K = st && q.L.length >= 5 + (st.q.dr ? 2 : 0) ? krig(q.P, q.z, st.q, true) : null, I = K && o.method === 'krig' ? null : idwE(q.P, q.z, true); q.R = K && (!I || K.rmse <= I.rmse || q.L.length >= 8) ? K : I || idwE(q.P, q.z, true); });
    // Цөөн цэгтэй давхарга: ойрын сайн судлагдсан давхаргын хэлбэрийг дагуулна (хоорондын зай)
    S.forEach((q) => { if (q.L.length >= 8) return; let ref = null; S.forEach((r) => { if (r.L.length < 8) return; const c = q.L.filter((p) => r.L.some((e) => e.hole === p.hole)); if (c.length >= 3 && (!ref || c.length > ref.c.length || (c.length === ref.c.length && Math.abs(S.indexOf(r) - S.indexOf(q)) < Math.abs(S.indexOf(ref.r) - S.indexOf(q))))) ref = { r, c }; });
      if (!ref) return; const P = ref.c.map((p) => [p.x, p.y]), v = ref.c.map((p) => p.roof - ref.r.L.find((e) => e.hole === p.hole).roof), I = idwE(P, v, false), rf = ref.r.R.f, er = ref.c.map((p, i) => { const j = ref.r.L.findIndex((e) => e.hole === p.hole); return ref.r.R.err[j] + I.err[i]; }); q.R = { m: 'ref', ref: ref.r.s, err: er, rmse: rms(er), f: (x, y) => rf(x, y) + I.f(x, y) }; });
    S.forEach((q) => {
      q.G = thick(q.P, q.L.map((p) => p.gross), o.method); q.N = thick(q.P, q.L.map((p) => p.net), o.method); q.sd = rms(q.L.map((p) => p.net - mean(q.L.map((e) => e.net))));
      const zone = (a, b) => { const l = []; q.L.forEach((p) => { const e = (D.rock.get(p.hole) || []).filter((r) => r.m >= a(p) && r.m <= b(p)), u = e.filter((r) => r.lab), w = u.length >= 2 ? u : e; if (w.length >= 2) l.push({ x: p.x, y: p.y, hole: p.hole, v: median(w.map((r) => r.v)), n: w.length, lab: u.length >= 2 }); }); return l; };
      q.top = zone((p) => p.f - o.roofH, (p) => p.f); q.bot = zone((p) => p.t, (p) => p.t + o.roofH);
      q.rl = q.L.map((p) => { const h = hm.get(p.hole), src = p.k !== 'P' && h.trig.length ? h.trig : h.lith, m = new Map(); src.forEach((r) => { const a = Math.max(r.f, p.f - 5), b = Math.min(r.t, p.f); if (b > a) { const c = String(r.c || '?').split('/')[0]; m.set(c, (m.get(c) || 0) + b - a); } }); return [...m.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0])[0] || '?'; });
      q.hull = hull(q.P); q.barren = o.barren ? C.barren.get(q.s) || [] : [];
    });
    return { S, C, few, st };
  }
  function grid(D, M, o) {
    const B = o.B, all = M.S.flatMap((q) => q.L), rg = (k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))], X = rg('x'), Y = rg('y');
    const x0 = Math.floor((X[0] - o.ext) / B) * B, y0 = Math.floor((Y[0] - o.ext) / B) * B, nx = Math.ceil((X[1] + o.ext - x0) / B), ny = Math.ceil((Y[1] + o.ext - y0) / B), n = nx * ny;
    const zg = new Float32Array(n), fd = new Float32Array(n), inA = new Uint8Array(n);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = x0 + (i + 0.5) * B, y = y0 + (j + 0.5) * B; zg[k] = D.ground(x, y); fd[k] = D.faults.length ? lineD(D.faults, x, y) : 1e9; inA[k] = !o.useArea || !D.area.length || D.area.some((R) => inRing(R, x, y)) ? 1 : 0; }
    const G = { B, x0, y0, nx, ny, n, zg, fd, seams: [] }, segs = D.faults.flatMap((P) => P.slice(1).map((b, i) => [P[i], b])), cx = new Map();
    const sd = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), across = (k, h, a, b) => { if (fd[k] > Math.hypot(a[0] - b[0], a[1] - b[1])) return false; const e = k + '|' + h; if (cx.has(e)) return cx.get(e); const r = segs.some(([p, q]) => sd(a, b, p) * sd(a, b, q) < 0 && sd(p, q, a) * sd(p, q, b) < 0); cx.set(e, r); return r; };
    M.S.forEach((q) => {
      const a = { s: q.s, roof: new Float32Array(n), gross: new Float32Array(n), net: new Float32Array(n), dist: new Float32Array(n), ucs: new Float32Array(n).fill(-1), near: new Int16Array(n).fill(-1), cf: new Int8Array(n).fill(-1) };
      const maxT = Math.max(...q.L.map((p) => p.gross)) * 1.15;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i; if (!inA[k]) continue; const x = x0 + (i + 0.5) * B, y = y0 + (j + 0.5) * B;
        let d = Infinity, w = -1; q.L.forEach((p, e) => { const h = Math.hypot(p.x - x, p.y - y); if (h < d) { d = h; w = e; } });
        if (d > o.dmax) continue;
        if (!inRing(q.hull, x, y) && lineD([q.hull.concat([q.hull[0]])], x, y) > o.ext) continue;
        if (q.barren.some((p) => Math.hypot(p.x - x, p.y - y) < d)) continue;
        const g = Math.min(maxT, q.G.f(x, y)), t = Math.min(g, q.N.f(x, y)), r = q.R.f(x, y); if (!(t > 0.1) || !(zg[k] - r > 3)) continue;
        a.roof[k] = r; a.gross[k] = g; a.net[k] = t; a.dist[k] = d; a.near[k] = w; a.cf[k] = d > o.d2 || across(k, q.L[w].hole, [x, y], [q.L[w].x, q.L[w].y]) ? 2 : d <= o.d1 && q.L[w].k !== 'P' ? 0 : 1;   // хагарлын цаад тал — найдвар бага; төлөвлөсөн цэг — өндөр болохгүй
        if (q.top.length) { let s = 0, u = 0, dm = Infinity; q.top.forEach((p) => { const h2 = (p.x - x) ** 2 + (p.y - y) ** 2; dm = Math.min(dm, h2); s += p.v / (h2 + 100); u += 1 / (h2 + 100); }); if (dm <= 1500 ** 2) a.ucs[k] = s / u; }
      }
      G.seams.push(a);
    });
    // Давхарга хоорондоо огтлолцвол доод давхаргын таазыг дээд давхаргын ул хүртэл буулгана; тоог нь шалгалтад харуулна
    G.cross = 0; G.used = 0; for (let k = 0; k < n; k++) { let f = null; G.seams.forEach((a) => { if (a.cf[k] < 0) return; G.used++; if (f != null && a.roof[k] > f) { if (a.roof[k] > f + 0.5) G.cross++; a.roof[k] = f; } f = a.roof[k] - a.gross[k]; }); }
    return G;
  }
  // Шүүлтүүртэй нийлбэр: { minT, maxD, cf:[bool×3] }
  const pass = (G, a, k, f) => a.cf[k] >= 0 && (!f.cf || f.cf[a.cf[k]]) && a.net[k] >= (f.minT || 0) && G.zg[k] - a.roof[k] <= (f.maxD || 1e9);
  function sums(G, a, rho, f) { const r = { n: 0, ha: 0, t: 0, net: 0, gross: 0, dep: 0, cf: [0, 0, 0], ton: 0 }, ar = G.B * G.B; for (let k = 0; k < G.n; k++) { if (!pass(G, a, k, f)) continue; const m = ar * a.net[k] * rho; r.n++; r.net += a.net[k]; r.gross += a.gross[k]; r.dep += G.zg[k] - a.roof[k]; r.cf[a.cf[k]] += m; r.ton += m; } r.ha = r.n * ar / 1e4; if (r.n) { r.net /= r.n; r.gross /= r.n; r.dep /= r.n; } return r; }
  /* ---------- Геомеханик (урьдчилсан) ----------
     Баганын бат бөх: Mark–Bieniawski  σp = S1·(0.64 + 0.54·w/h − 0.18·w²/(h·L)).
     Урт хана: ALPS (Mark, 1990) — нээлтийн ачаа + хажуугийн тулгуур даралт ×1.7, β = 21°.  Тасалгаа: хуваарилагдсан талбайн ачаа. */
  const GAM = 0.025, TB = Math.tan(21 * RAD);
  const pStr = (S1, w, h, L) => S1 * (0.64 + 0.54 * w / h - 0.18 * w * w / (h * L));
  function sfLong(H, P, w, h, S1, B, L) { const wt = w + 2 * B, Ls = P / 2 >= H * TB ? GAM * H * H * TB / 2 : GAM * (H * P / 2 - P * P / (8 * TB)); return pStr(S1, w, h, Math.max(L, w)) * w * L / (L + B) / (GAM * H * wt + 1.7 * Ls); }
  function sfRoom(H, w, h, S1, B) { return pStr(S1, w, h, w) * w * w / (GAM * H * (w + B) * (w + B)); }
  function needW(o, H, h) { for (let w = 8; w <= 200; w += 1) if ((o.method === 'room' ? sfRoom(H, w, h, o.S1, o.ent) : sfLong(H, o.W, w, h, o.S1, o.ent, 100)) >= o.sf) return w; return null; }
  /* ---------- Уурхайн төлөвлөлт ---------- */
  // o: { method:'long'|'room', W, L, Lmin, P (багана), ent (хонгил), main, F, minT, maxD, hmax, rec, rate, ang (°), off, S1, sf, rho, cf }
  function layout(G, a, o) {
    const c = Math.cos(o.ang * RAD), s = Math.sin(o.ang * RAD), f = { minT: o.minT, maxD: o.maxD, cf: o.cf }; let sx = 0, sy = 0, n = 0;
    const ok = new Uint8Array(G.n); for (let k = 0; k < G.n; k++) if (pass(G, a, k, f) && G.fd[k] >= o.F) { ok[k] = 1; sx += k % G.nx; sy += Math.floor(k / G.nx); n++; }
    if (!n) return []; const cx = G.x0 + (sx / n + 0.5) * G.B, cy = G.y0 + (sy / n + 0.5) * G.B;
    const XY = (u, v) => [cx + u * c - v * s, cy + u * s + v * c], idx = (x, y) => { const i = Math.floor((x - G.x0) / G.B), j = Math.floor((y - G.y0) / G.B); return i < 0 || j < 0 || i >= G.nx || j >= G.ny ? -1 : j * G.nx + i; };
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (let k = 0; k < G.n; k++) if (ok[k]) { const x = G.x0 + (k % G.nx + 0.5) * G.B - cx, y = G.y0 + (Math.floor(k / G.nx) + 0.5) * G.B - cy, u = x * c + y * s, v = -x * s + y * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const gap = o.method === 'room' ? o.P + 2 * o.ent : o.P + 2 * o.ent, st = o.W + gap, band = 2 * o.L + o.main + 60, out = [], q = 25;
    const good = (u, v) => { const [x, y] = XY(u, v), k = idx(x, y); return k >= 0 && ok[k]; };
    const bmin = Math.floor((v0 - o.off) / band - 0.5), bmax = Math.ceil((v1 - o.off) / band + 0.5);
    for (let b = bmin; b <= bmax; b++) { const vm = o.off + b * band; [1, -1].forEach((sg) => { for (let i = Math.floor(u0 / st) - 1; i * st < u1 + st; i++) {
      const ua = i * st, ub = ua + o.W, us = [ua, ua + o.W / 3, ua + 2 * o.W / 3, ub]; let r0 = null, bs = null;
      for (let d = 0; d <= o.L + 0.1; d += q) { const v = vm + sg * (o.main / 2 + d), g = us.every((u) => good(u, v)); if (g && r0 == null) r0 = d; if ((!g || d + q > o.L + 0.1) && r0 != null) { const e = g ? d : d - q; if (!bs || e - r0 > bs[1] - bs[0]) bs = [r0, e]; r0 = null; } }
      if (!bs || bs[1] - bs[0] < o.Lmin || bs[0] > 200) continue; out.push({ b, sg, i, ua, ub, va: vm + sg * (o.main / 2 + bs[0]), vb: vm + sg * (o.main / 2 + bs[1]), len: bs[1] - bs[0], vm });
    } }); }
    const ex = o.method === 'room' ? 1 - (o.P / (o.P + o.ent)) ** 2 : o.rec;
    out.forEach((p) => {
      let T = 0, net = 0, dep = 0, u = 0, un = 0, h = 0, m = 0, lo = 0; const lv = Math.min(p.va, p.vb), hv = Math.max(p.va, p.vb), nu = Math.max(4, Math.round(o.W / 25)), nv = Math.max(4, Math.round(p.len / 25)), da = (o.W / nu) * ((hv - lv) / nv);
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [x, y] = XY(p.ua + (i + 0.5) * o.W / nu, lv + (j + 0.5) * (hv - lv) / nv), k = idx(x, y); if (k < 0 || a.cf[k] < 0) continue; const t = Math.min(a.net[k], o.hmax); T += da * t * o.rho; net += a.net[k]; h += Math.min(a.gross[k], o.hmax); dep += G.zg[k] - a.roof[k]; if (a.ucs[k] >= 0) { u += a.ucs[k]; un++; } if (a.cf[k] === 2) lo++; m++; }
      p.ton = T * ex; p.net = net / m; p.h = h / m; p.dep = dep / m; p.ucs = un > m / 2 ? u / un : null; p.low = lo / m; p.P = [XY(p.ua, p.va), XY(p.ub, p.va), XY(p.ub, p.vb), XY(p.ua, p.vb)];
      p.sf = o.method === 'room' ? sfRoom(p.dep, o.P, p.h, o.S1, o.ent) : sfLong(p.dep, o.W, o.P, p.h, o.S1, o.ent, 100); p.need = needW(o, p.dep, p.h);
    });
    // Дараалал: хамгийн гүехэн захаас эхэлж, гол хонгилын хоёр талаар ээлжлэн
    const L = out.filter((p) => p.ton > 0), bd = [...new Set(L.map((p) => p.b))], md = (b) => mean(L.filter((p) => p.b === b).map((p) => p.dep)); bd.sort((x, y) => md(x) - md(y));
    const R = []; bd.forEach((b) => { const q2 = L.filter((p) => p.b === b), is = [...new Set(q2.map((p) => p.i))].sort((x, y) => x - y), dl = (i) => mean(q2.filter((p) => p.i === i).map((p) => p.dep)); if (is.length > 1 && dl(is[0]) > dl(is[is.length - 1])) is.reverse(); is.forEach((i) => { q2.filter((p) => p.i === i).sort((x, y) => y.sg - x.sg).forEach((p) => { p.rev = is.length > 1 && is[0] > is[is.length - 1]; R.push(p); }); }); });
    let t0 = 0; R.forEach((p, i) => { p.id = i + 1; p.t0 = t0; p.t1 = t0 += p.ton / (o.rate * 1e6); });
    R.XY = XY; R.mains = bd.map((b) => { const q2 = R.filter((p) => p.b === b), rv = q2[0].rev, ua = Math.min(...q2.map((p) => p.ua)), ub = Math.max(...q2.map((p) => p.ub)); return { b, vm: q2[0].vm, u0: ua - 80, u1: ub + 80, rev: rv }; }); R.ex = ex; return R;
  }
  function optimise(G, a, o) {   // чиглэл ба байрлалыг туршиж хамгийн их тонныг олно
    let best = null; const band = 2 * o.L + o.main + 60, n = Math.min(8, Math.max(3, Math.round(band / 300)));
    for (let ang = 0; ang < 180; ang += 15) for (let k = 0; k < n; k++) { const q = Object.assign({}, o, { ang, off: Math.round((k / n - 0.5) * band / 25) * 25 }), R = layout(G, a, q), T = R.reduce((s, p) => s + p.ton, 0); if (!best || T > best.T) best = { T, ang, off: q.off }; }
    return best;
  }
  // Зүсэлт: шугамын дагуу давхарга бүрийн тааз, ул (м)
  function section(D, M, G, P, n) { const L = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), out = { L, g: [], seams: [], holes: [] }; for (let i = 0; i <= n; i++) { const t = i / n, x = P[0][0] + t * (P[1][0] - P[0][0]), y = P[0][1] + t * (P[1][1] - P[0][1]); out.g.push([t * L, D.ground(x, y), x, y]); }
    G.seams.forEach((a, si) => { const q = M.S[si], runs = []; let c = null; out.g.forEach(([d, , x, y]) => { const i = Math.floor((x - G.x0) / G.B), j = Math.floor((y - G.y0) / G.B), k = i < 0 || j < 0 || i >= G.nx || j >= G.ny ? -1 : j * G.nx + i; if (k < 0 || a.cf[k] < 0) { c = null; return; } if (!c) runs.push(c = []); const r = q.R.f(x, y); c.push([d, r, r - Math.max(0.1, q.G.f(x, y)), a.cf[k]]); }); if (runs.length) out.seams.push({ s: a.s, runs }); });
    return out; }
  root.MDLE = { toUTM, fromUTM, zoneOf, inRing, lineD, hull, median, mean, rms, SEAM_ORDER, normSeam, planned, bodies, correlate, is50, pltCal, krig, structure, idwFit, plane, terrain, surfaces, grid, pass, sums, sfLong, sfRoom, needW, layout, optimise, section };
})(typeof window !== 'undefined' ? window : globalThis);
