/* =====================================================================
   RegaPro · ЭТТ · Мэдээллийн урсгал → «ArcGIS кредит» хэсэг (зөвхөн админ)
   Зарцуулалтыг ArcGIS-ийн хэрэглээний тайлангаас (portals/self/usage) шууд уншина.
   Худалдан авалтыг ArcGIS программаар өгдөггүй тул доорх PURCHASES жагсаалтад гараар бичнэ.
   ===================================================================== */
(function () {
  'use strict';

  /* ---- Худалдан авалтын бүртгэл (гараар). Огноо, кредит, үнэ ($), тэмдэглэл ----
     Жишээ: { date: '2026-09-28', credits: 1000, usd: 120, note: 'нэмэлт багц' } */
  const PURCHASES = [];
  const PRICE_DEFAULT = 0.12;   // 1 кредит ≈ $0.12 (Esri жишиг: 1,000 кредит ≈ $120)

  const DAY = 864e5, TZ = 8 * 3600e3;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dkey = (ms) => new Date(ms + TZ).toISOString().slice(0, 10);          // Улаанбаатарын өдөр
  const dms = (k) => Date.parse(k + 'T00:00:00Z') - TZ;
  const f1 = (v) => (v == null || isNaN(v)) ? '—' : (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : (Math.round(v * 10) / 10).toLocaleString('en-US'));
  const usd = (v) => '$' + (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : (Math.round(v * 10) / 10).toFixed(1));
  const MON = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

  const CATS = [
    { k: 'fs', n: 'Feature давхаргын хадгалалт', c: '#1B6FA8' },
    { k: 'nb', n: 'Notebook ажиллагаа', c: '#2E8B33' },
    { k: 'ns', n: 'Notebook-ийн файл хадгалалт', c: '#9fd3a5' },
    { k: 'fl', n: 'Файл, зүйлийн хадгалалт', c: '#8FB8D8' },
    { k: 'fr', n: 'Survey123 тайлан', c: '#7c5cc4' },
    { k: 'ot', n: 'Бусад', c: '#d9822b' }];
  const ZERO = () => ({ fs: 0, nb: 0, ns: 0, fl: 0, fr: 0, ot: 0 });
  function cat(st, et) {   // ArcGIS-ийн stype / etype → ангилал (бодит нэр: features/stg, schdnotebks/compusg, notebooks/stg, portal/stg, featurereport/svcusg …)
    const s = String(st || '').toLowerCase(), e = String(et || '').toLowerCase();
    if (/notebook|notebk/.test(s)) return /stg|storage/.test(e) ? 'ns' : 'nb';
    if (/featurereport|report/.test(s)) return 'fr';
    if (/stg|storage/.test(e)) return /^features?$|feat|hosted|^fs|sds/.test(s) ? 'fs' : 'fl';
    return 'ot';
  }
  const TNAME = { 'features / stg': 'Feature давхаргын хадгалалт', 'notebooks / stg': 'Notebook-ийн файл хадгалалт', 'schdnotebks / compusg': 'Хуваарьт notebook ажиллагаа',
    'portal / stg': 'Файл, зүйлийн хадгалалт (portal)', 'featurereport / svcusg': 'Survey123 тайлан (feature report)', 'tiles / stg': 'Tile давхаргын хадгалалт', 'scene / stg': 'Scene давхаргын хадгалалт', 'scene / tilegencnt': 'Scene tile үүсгэлт' };

  let PRICE = PRICE_DEFAULT;
  try { const p = parseFloat(localStorage.getItem('ett_credit_price')); if (p > 0) PRICE = p; } catch (e) { /* хаалттай */ }
  let ST = null, RANGE = 90;

  function css() {
    if ($('crCss')) return;
    const s = document.createElement('style'); s.id = 'crCss';
    s.textContent = '.crk{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:10px}'
      + '.crrow{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;margin-top:14px}'
      + '.crb{border:1px solid var(--line);border-radius:12px;padding:14px;background:#fff;min-width:0}.crb h3{margin:0 0 2px;font-size:14px;display:flex;align-items:center;gap:8px}.crb h3 .fill{flex:1}.crb>p{margin:0 0 8px;font-size:12px;color:var(--ink-2)}'
      + '.crb svg{width:100%;height:auto;display:block}.crlg{display:flex;flex-wrap:wrap;gap:14px;font-size:12px;color:#33414c;margin:2px 0 6px}.crlg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}'
      + '.crseg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.crseg button{border:0;background:#fff;font:600 12px var(--font);padding:4px 10px;cursor:pointer;color:#33414c}.crseg button.on{background:#1B4560;color:#fff}'
      + '.crt{width:100%;border-collapse:collapse;font-size:12.5px}.crt th{background:#f3f6f8;text-align:left;padding:7px 9px;color:#33414c;font-weight:600}.crt td{padding:7px 9px;border-top:1px solid #eef1f4}.crt .n{text-align:right;font-variant-numeric:tabular-nums}'
      + '.crprice{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px;color:#33414c;margin-top:10px}.crprice input{width:72px;padding:4px 6px;border:1px solid #cfd6dc;border-radius:6px;font:inherit}'
      + '.crnote{background:#f6f8fa;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#33414c;line-height:1.55;margin-top:14px}'
      + '@media(max-width:1100px){.crk{grid-template-columns:repeat(2,minmax(0,1fr))}.crrow{grid-template-columns:1fr}}';
    document.head.appendChild(s);
  }

  /* ---- өгөгдөл ---- */
  function addSeries(map, rows, perName) {
    (rows || []).forEach((r) => {
      const c = cat(r.stype, r.etype);
      (r.credits || []).forEach((p) => {
        const t = +p[0], v = parseFloat(p[1]); if (!t || !(v > 0)) return;
        const k = dkey(t); const d = map[k] || (map[k] = ZERO()); d[c] += v;
      });
      if (perName && r.name) {
        const tot = (r.credits || []).reduce((a, p) => a + (parseFloat(p[1]) || 0), 0);
        if (tot > 0) { const o = perName[r.name] || (perName[r.name] = { c: 0, cat: c, st: r.stype }); o.c += tot; }
      }
    });
  }
  async function fetchAll(API, P) {
    const portal = await API(P + '/portals/self');
    const end = Date.now(), start = end - 366 * DAY, step = 30 * DAY, jobs = [];
    for (let s = start; s < end; s += step) {
      jobs.push(API(P + '/portals/self/usage', { startTime: Math.round(s), endTime: Math.round(Math.min(s + step, end)), period: '1d', vars: 'credits,num', groupby: 'stype,etype' })
        .then((r) => ({ ok: true, r })).catch((e) => ({ ok: false, e })));
    }
    const res = await Promise.all(jobs);
    const days = {}, types = {};
    let okN = 0;
    res.forEach((x) => {
      if (!x.ok || !x.r || x.r.error) return; okN++;
      addSeries(days, x.r.data);
      (x.r.data || []).forEach((r) => { const k = (r.stype || '?') + ' / ' + (r.etype || '?'); types[k] = (types[k] || 0) + (r.credits || []).reduce((a, p) => a + (parseFloat(p[1]) || 0), 0); });
    });
    if (!okN) throw new Error((res.find((x) => !x.ok) || {}).e || 'usage');
    // notebook тус бүр (сүүлийн 30 хоног) — дэмжигдэхгүй бол алгасна
    let perName = null;
    try {
      const r = await API(P + '/portals/self/usage', { startTime: Math.round(end - 30 * DAY), endTime: Math.round(end), period: '1d', vars: 'credits,num', groupby: 'stype,etype,name' });
      if (r && !r.error && (r.data || []).some((d) => d.name)) {
        perName = {}; addSeries({}, r.data, perName);
        const ids = Object.keys(perName).filter((n) => /^[0-9a-f]{32}$/i.test(n)).slice(0, 40);
        await Promise.all(ids.map((id) => API(P + '/content/items/' + id).then((it) => { perName[id].title = it.title; }).catch(() => {})));
      }
    } catch (e) { perName = null; }
    return { portal, days, types, perName };
  }

  function build(raw) {
    const keys = []; for (let t = dms(dkey(Date.now() - 365 * DAY)); t <= Date.now(); t += DAY) keys.push(dkey(t));
    const daily = keys.map((k) => { const d = raw.days[k] || ZERO(); return { k, d, s: CATS.reduce((a, c) => a + d[c.k], 0) }; });
    const cur = raw.portal.availableCredits;
    // үлдэгдэл: өнөөдрийн үлдэгдлээс ухрааж тооцно (өдрийн төгсгөлийн үлдэгдэл), худалдан авалтыг хасна
    const buys = PURCHASES.map((p) => ({ ...p, k: String(p.date).slice(0, 10) })).sort((a, b) => a.k < b.k ? 1 : -1);
    let b = cur; const bal = new Array(daily.length);
    for (let i = daily.length - 1; i >= 0; i--) {
      bal[i] = b; b += daily[i].s;
      buys.filter((p) => p.k === daily[i].k).forEach((p) => { b -= (+p.credits || 0); });
    }
    let outDay = null;   // хамгийн сүүлд 5 кредитээс доош орсон өдөр
    if (cur != null && cur < 5) { for (let i = daily.length - 1; i > 0; i--) if (bal[i - 1] >= 5) { outDay = daily[i].k; break; } }
    const lastN = (n) => daily.slice(-n).reduce((a, x) => a + x.s, 0);
    const active = daily.slice(-30).filter((x) => x.d.nb > 0).length;
    const cum = []; daily.reduce((a, x, i) => (cum[i] = a + x.s), 0);
    const avg30 = lastN(30) / 30;
    // хэвийн үеийн (кредит дуусахаас өмнөх) өдрийн дундаж
    let base = daily; if (outDay) base = daily.filter((x) => x.k < outDay);
    const avgNorm = base.slice(-30).reduce((a, x) => a + x.s, 0) / Math.max(1, Math.min(30, base.length));
    const months = {}; daily.forEach((x) => { const m = x.k.slice(0, 7); const o = months[m] || (months[m] = Object.assign(ZERO(), { s: 0 })); CATS.forEach((c) => { o[c.k] += x.d[c.k]; }); o.s += x.s; });
    const mk = Object.keys(months).sort().slice(-12).filter((m) => months[m].s > 0 || m === dkey(Date.now()).slice(0, 7));
    return { daily, bal, cum, cur, outDay, avg30, avgNorm, active, months, mk, buys, sub: raw.portal.subscriptionInfo || {}, perName: raw.perName, types: raw.types, total: lastN(365) };
  }

  /* ---- зураг ---- */
  const axisY = (W, L, H, B, T, mx, step, fmt) => { let s = ''; for (let g = 0; g <= mx + 1e-9; g += step) { const y = H - B - g / mx * (H - B - T); s += '<line x1="' + L + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#eef1f4"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" font-size="10" fill="#8a949d" text-anchor="end">' + (fmt ? fmt(g) : f1(g)) + '</text>'; } return s; };
  const nice = (v) => { if (!(v > 0)) return { mx: 1, st: 0.25 }; const p = Math.pow(10, Math.floor(Math.log10(v / 4))); for (const m of [1, 2, 2.5, 5, 10]) { if (m * p * 4 >= v) return { mx: m * p * 4, st: m * p }; } return { mx: 10 * p * 4, st: 10 * p }; };
  const md = (k) => k.slice(5).replace('-', '-');

  function balSvg(S) {
    const n = RANGE, d = S.daily.slice(-n), W = 640, H = 230, L = 50, B = 22, T = 14;
    const c0 = S.cum[S.cum.length - n - 1] || 0, bal = S.buys.length ? S.bal.slice(-n) : S.cum.slice(-n).map((v) => v - c0);
    const { mx, st } = nice(Math.max(...bal, 1));
    const x = (i) => L + i / Math.max(1, n - 1) * (W - L - 8), y = (v) => H - B - Math.max(0, Math.min(v, mx)) / mx * (H - B - T);
    let s = axisY(W, L, H, B, T, mx, st);
    s += '<path d="M' + bal.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join('L') + '" fill="none" stroke="#1B4560" stroke-width="2.4"/>';
    S.buys.forEach((p) => { const i = d.findIndex((z) => z.k === p.k); if (i < 0) return; s += '<path d="M' + x(i) + ',' + (y(bal[i]) - 14) + 'l-6,10h12z" fill="#2E8B33"/><text x="' + (x(i) + 8) + '" y="' + (y(bal[i]) - 6) + '" font-size="11" fill="#2E8B33">+' + f1(p.credits) + ' (' + md(p.k) + ')</text>'; });
    if (S.outDay) { const i = d.findIndex((z) => z.k === S.outDay); if (i >= 0) s += '<circle cx="' + x(i) + '" cy="' + y(0) + '" r="6" fill="#b3261e"/><text x="' + (x(i) - 9) + '" y="' + (y(0) - 10) + '" font-size="11" fill="#b3261e" text-anchor="end">' + md(S.outDay) + ' дууссан</text>'; }
    const ticks = 4; for (let j = 0; j <= ticks; j++) { const i = Math.round(j / ticks * (n - 1)); s += '<text x="' + x(i) + '" y="' + (H - 5) + '" font-size="10" fill="#8a949d" text-anchor="' + (j === 0 ? 'start' : j === ticks ? 'end' : 'middle') + '">' + (n > 200 ? d[i].k.slice(0, 7) : md(d[i].k)) + '</text>'; }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Кредитийн үлдэгдэл">' + s + '</svg>';
  }
  function monSvg(S) {
    const ks = S.mk.slice(-6), W = 440, H = 230, L = 44, B = 22, T = 30;
    const { mx, st } = nice(Math.max(...ks.map((k) => S.months[k].s), 1));
    const gw = (W - L - 6) / Math.max(1, ks.length), bw = Math.min(58, gw * 0.62);
    let s = axisY(W, L, H, B, T, mx, st);
    ks.forEach((k, i) => {
      const m = S.months[k], x = L + i * gw + (gw - bw) / 2; let y = H - B;
      CATS.forEach((c) => { const h = m[c.k] / mx * (H - B - T); if (h <= 0) return; y -= h; s += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + c.c + '"><title>' + esc(c.n + ': ' + f1(m[c.k])) + '</title></rect>'; });
      const cx = x + bw / 2, part = k === dkey(Date.now()).slice(0, 7) ? '*' : '';
      s += '<text x="' + cx + '" y="' + (y - 15) + '" font-size="11" font-weight="700" text-anchor="middle" fill="#191919">' + f1(m.s) + '</text><text x="' + cx + '" y="' + (y - 4) + '" font-size="10" fill="#5b6670" text-anchor="middle">' + usd(m.s * PRICE) + '</text>'
        + '<text x="' + cx + '" y="' + (H - 5) + '" font-size="11" fill="#5b6670" text-anchor="middle">' + MON[+k.slice(5) - 1] + '-р сар' + part + '</text>';
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Сарын зарцуулалт">' + s + '</svg>';
  }
  function daySvg(S) {
    const n = Math.min(RANGE, 120), d = S.daily.slice(-n), W = 1100, H = 190, L = 40, B = 20, T = 8;
    const { mx, st } = nice(Math.max(...d.map((z) => z.s), 1));
    const bw = (W - L) / n; let s = axisY(W, L, H, B, T, mx, st);
    d.forEach((z, i) => { let y = H - B; CATS.forEach((c) => { const h = z.d[c.k] / mx * (H - B - T); if (h <= 0) return; y -= h; s += '<rect x="' + (L + i * bw + (bw > 4 ? 1 : 0)).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(1, bw - (bw > 4 ? 2 : 0)).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + c.c + '"><title>' + esc(z.k + ' · ' + c.n + ': ' + f1(z.d[c.k])) + '</title></rect>'; }); });
    const ticks = 6; for (let j = 0; j <= ticks; j++) { const i = Math.round(j / ticks * (n - 1)); s += '<text x="' + (L + i * bw + bw / 2) + '" y="' + (H - 4) + '" font-size="10" fill="#8a949d" text-anchor="' + (j === 0 ? 'start' : j === ticks ? 'end' : 'middle') + '">' + md(d[i].k) + '</text>'; }
    if (S.outDay) { const i = d.findIndex((z) => z.k === S.outDay); if (i >= 0) s += '<line x1="' + (L + i * bw) + '" x2="' + (L + i * bw) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#b3261e" stroke-dasharray="4 3"/><text x="' + (L + i * bw - 5) + '" y="' + (T + 12) + '" font-size="11" fill="#b3261e" text-anchor="end">кредит дууссан →</text>'; }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Өдөр тутмын зарцуулалт">' + s + '</svg>';
  }

  /* ---- харуулах ---- */
  function render() {
    const S = ST, box = $('crBody'); if (!S || !box) return;
    const cur = S.cur, out = cur != null && cur < 5;
    const daysLeft = !out && S.avgNorm > 0 ? Math.floor(cur / S.avgNorm) : null;
    const lastBuy = S.buys[0];
    const sub = S.sub && S.sub.expDate ? dkey(S.sub.expDate) : null;
    const k = []
      .concat('<div class="kp' + (out ? ' bad' : cur < 200 ? ' warn' : '') + '"><small>Үлдсэн кредит</small><b>' + f1(cur) + '</b><span>' + (out ? (S.outDay ? S.outDay + '-нд дууссан · notebook зогссон' : 'дууссан · notebook зогссон') : (daysLeft != null ? '≈ ' + daysLeft + ' хоногт хүрэлцэнэ' : 'байгууллагад')) + '</span></div>')
      .concat('<div class="kp"><small>Сүүлийн 30 хоног</small><b>' + f1(S.daily.slice(-30).reduce((a, x) => a + x.s, 0)) + '</b><span>кредит зарцуулсан · ≈ ' + usd(S.daily.slice(-30).reduce((a, x) => a + x.s, 0) * PRICE) + '</span></div>')
      .concat('<div class="kp"><small>Өдрийн дундаж</small><b>' + f1(S.avgNorm) + '</b><span>кредит/өдөр' + (S.outDay ? ' (дуусахаас өмнөх 30 хоног)' : ' (30 хоног)') + '</span></div>')
      .concat('<div class="kp"><small>Сарын төсөөлөл</small><b>≈ ' + f1(S.avgNorm * 30) + '</b><span>≈ ' + usd(S.avgNorm * 30 * PRICE) + ' / сар' + (S.avgNorm > 0 ? ' · 1,000 кредит ≈ ' + Math.round(1000 / S.avgNorm) + ' хоног' : '') + '</span></div>')
      .concat(lastBuy ? '<div class="kp"><small>Сүүлд нэмсэн</small><b>' + f1(lastBuy.credits) + '</b><span>' + esc(lastBuy.k) + (lastBuy.usd ? ' · ' + usd(lastBuy.usd) : '') + '</span></div>'
        : '<div class="kp"><small>Сүүлийн 1 жил</small><b>' + f1(S.total) + '</b><span>кредит · ≈ ' + usd(S.total * PRICE) + '</span></div>');
    const seg = '<span class="crseg">' + [30, 90, 365].map((r) => '<button type="button" data-r="' + r + '" class="' + (r === RANGE ? 'on' : '') + '">' + (r === 365 ? '1 жил' : r + ' х') + '</button>').join('') + '</span>';
    const lg = '<div class="crlg">' + CATS.map((c) => '<span><i style="background:' + c.c + '"></i>' + esc(c.n) + '</span>').join('') + '</div>';
    // notebook тус бүр
    let nbT;
    const pn = S.perName ? Object.entries(S.perName).filter(([, o]) => o.cat === 'nb').sort((a, b) => b[1].c - a[1].c) : [];
    if (pn.length) {
      const tot = pn.reduce((a, [, o]) => a + o.c, 0);
      nbT = '<table class="crt"><tr><th>Notebook</th><th class="n">Кредит</th><th class="n">Хувь</th><th class="n">≈ $</th></tr>' + pn.slice(0, 12).map(([n, o]) => '<tr><td>' + esc(o.title || n) + '</td><td class="n">' + f1(o.c) + '</td><td class="n">' + Math.round(o.c / tot * 100) + '%</td><td class="n">' + usd(o.c * PRICE) + '</td></tr>').join('') + '</table>';
    } else {
      const ty = Object.entries(S.types).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 10), tot = ty.reduce((a, [, v]) => a + v, 0);
      nbT = '<table class="crt"><tr><th>Юунд</th><th class="n">Кредит</th><th class="n">Хувь</th><th class="n">≈ $</th></tr>' + (ty.length ? ty.map(([n, v]) => '<tr><td>' + esc(TNAME[n] || n) + ' <span class="muted" style="font-size:11px">' + esc(n) + '</span></td><td class="n">' + f1(v) + '</td><td class="n">' + Math.round(v / tot * 100) + '%</td><td class="n">' + usd(v * PRICE) + '</td></tr>').join('') : '<tr><td colspan="4" class="muted">Зарцуулалт олдсонгүй</td></tr>') + '</table>';
    }
    const buyT = S.buys.length
      ? '<table class="crt"><tr><th>Огноо</th><th class="n">Кредит</th><th class="n">Үнэ</th><th>Тэмдэглэл</th></tr>' + S.buys.map((p) => '<tr><td>' + esc(p.k) + '</td><td class="n">' + f1(p.credits) + '</td><td class="n">' + (p.usd ? usd(p.usd) : '—') + '</td><td>' + esc(p.note || '') + '</td></tr>').join('') + '</table>'
      : '<p class="muted">Худалдан авалтын бүртгэл оруулаагүй байна. ArcGIS энэ мэдээллийг программаар өгдөггүй тул сайтын кодонд (credits.js → PURCHASES) гараар бичнэ.</p>';
    box.innerHTML = '<div class="crk">' + k.join('') + '</div>'
      + '<div class="crrow"><div class="crb"><h3>' + (S.buys.length ? 'Кредитийн үлдэгдэл' : 'Хуримтлагдсан зарцуулалт') + '<span class="fill"></span>' + seg + '</h3><p>' + (S.buys.length ? 'Худалдан авалт (▲) ба дууссан өдөр (●) тэмдэглэгдэнэ' : 'Сонгосон хугацааны эхнээс хэдэн кредит зарцуулсныг өсөхөөр харуулна. Худалдан авалтын бүртгэл нэмэгдвэл үлдэгдлийн график болно.') + '</p>' + balSvg(S) + '</div>'
      + '<div class="crb"><h3>Сарын зарцуулалт</h3><p>Төрөл тус бүрээр, кредит ба үнэ ($)</p>' + monSvg(S) + '</div></div>'
      + '<div class="crb" style="margin-top:14px"><h3>Өдөр тутмын зарцуулалт (сүүлийн ' + Math.min(RANGE, 120) + ' хоног)</h3>' + lg + daySvg(S) + '</div>'
      + '<div class="crrow"><div class="crb"><h3>' + (pn.length ? 'Notebook тус бүрийн зарцуулалт (30 хоног)' : 'Юунд зарцуулсан (1 жил)') + '</h3><p>' + (pn.length ? 'Аль notebook хамгийн их кредит зарцуулдгийг харуулна' : 'ArcGIS-ийн хэрэглээний тайлангийн ангиллаар') + '</p>' + nbT + '</div>'
      + '<div class="crb"><h3>Худалдан авалтын түүх</h3><p>Хэзээ, хэдэн кредит, ямар үнээр авсан</p>' + buyT
      + '<div class="crprice">1 кредитийн үнэ: <input id="crPrice" type="number" step="0.01" min="0" value="' + PRICE + '"> $ <span class="muted">(анхдагч $' + PRICE_DEFAULT + ', энэ хөтөчид хадгалагдана)</span></div>'
      + (sub ? '<p style="margin:8px 0 0;font-size:12.5px">ArcGIS захиалга дуусах огноо: <b>' + esc(sub) + '</b></p>' : '') + '</div></div>'
      + '<div class="crnote"><b>Кредит юунд зарцуулагддаг вэ?</b> Feature давхаргын хадгалалт (10 МБ тутамд сард 2.4 кредит, ихэвчлэн хамгийн том хэсэг), файл, хавсралт, notebook-ийн файлын хадгалалт (1 ГБ тутамд сард 1.2 кредит), хуваарьт notebook ажилласан хугацаа, Survey123-ийн тайлан үүсгэлт. Хадгалалтын кредит notebook зогссон ч өдөр бүр хасагдана. Кредит дуусахад хуваарьт notebook-ууд эхлэхгүй, лабын шинэ өгөгдөл сайтад орохгүй. Үнэ, доллар нь ойролцоо тооцоо.</div>';
    box.querySelectorAll('.crseg button').forEach((b) => b.addEventListener('click', () => { RANGE = +b.dataset.r; render(); }));
    const pi = $('crPrice'); if (pi) pi.addEventListener('change', () => { const v = parseFloat(pi.value); if (v > 0) { PRICE = v; try { localStorage.setItem('ett_credit_price', String(v)); } catch (e) { /* хаалттай */ } render(); } });
  }

  async function load(API, P) {
    css();
    const box = $('crBody'); if (!box) return;
    box.innerHTML = '<p class="muted">Кредитийн хэрэглээг уншиж байна…</p>';
    try { ST = build(await fetchAll(API, P)); render(); }
    catch (e) { box.innerHTML = '<p class="muted">Кредитийн хэрэглээний тайланг уншиж чадсангүй (зөвхөн байгууллагын админ эрхээр уншигдана).</p>'; }
  }
  window.DF_CREDITS = { load };
})();
