/* RegaPro · ЭТТ · Лаборатори · «Зөвлөмжийн хэрэгжилт» → «Хураангуй хүснэгт» (Summary Sheet)
   Босоо шүүлтүүр (цооног, бүс, давхарга, литологи, гүн), жижиг карт, үндсэн статистикийн хүснэгт, хамаарлын график.
   Өгөгдөл: app.js-ийн SM.rows-ийн хуулбар ({ k, sid, hole, fr, to, lith, td, qc, v }) + attachZones (дээжлэлтийн бүс, гүн) + attachSeams (лог дахь давхарга).
   Энд өгөгдөл хадгалахгүй. */
(function () {
  'use strict';
  const NUM = ['dens', 'mc', 'sg', 'bts', 'ucs', 'tri', 'dsh', 'slk', 'msn'];
  const ALL = ['prep'].concat(NUM);
  const META = { prep: { sym: '', unit: '' }, dens: { sym: 'ρd', unit: 'g/cm³' }, mc: { sym: 'w', unit: '%' }, sg: { sym: 'SG', unit: '' }, bts: { sym: 'σt', unit: 'MPa' }, ucs: { sym: 'σc', unit: 'MPa' }, tri: { sym: 'φ', unit: '°' }, dsh: { sym: 'φ', unit: '°' }, slk: { sym: 'Id2', unit: '%' }, msn: { sym: 'R', unit: '' } };
  const FC = { prep: '#8a5cd1', dens: '#2a7fd4', mc: '#2a7fd4', sg: '#2a7fd4', bts: '#e07b24', ucs: '#e07b24', tri: '#e07b24', dsh: '#e07b24', slk: '#1f9e74', msn: '#1f9e74' };
  const PAL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2'], OTH = '#a3acb4';
  const BANDS = [['0-300', 0, 300], ['300-600', 300, 600], ['600+', 600, 1e9]];
  const PRESETS = [['ucs', 'dens'], ['ucs', 'bts'], ['ucs', 'mc'], ['slk', 'mc'], ['ucs', 'depth'], ['dens', 'sg']];
  const TX = {
    mn: {
      noLith: 'Литологигүй', zone: 'Бүс', seam: 'Давхарга', seamOf: (s) => s + ' давхарга (дотор нь, эсвэл тааз/ул нь)', noSeamT: 'Давхарга тодорхойгүй', noZone: 'Тодорхойгүй', hole: 'Цооног', lith: 'Литологи', depth: 'Гүн', all: 'Бүгд', clear: 'Цэвэрлэх',
      more: (n) => '+' + n + ' бусад', less: 'Хураах', search: 'Хайх', allSel: 'бүгд', selAll: 'Бүгдийг сонгох', unsel: 'Бүгдийг болих', pick: 'Цооног, бүс, давхарга, литологиос сонгоно уу', noDepth: 'Гүн тодорхойгүй', m: 'м',
      kSamples: 'дээж', kHoles: (n) => n + ' цооног', kRecs: 'бичлэг', kQc: 'QC шалгасан', kLast: 'сүүлийн туршилт', ago: (n) => n <= 0 ? 'өнөөдөр' : n + ' хоногийн өмнө',
      med: 'медиан', samplesN: (n) => n + ' дээж', qc: 'QC', check: 'шалгалт', openTest: 'Дарвал туршилтын дэлгэрэнгүй нээгдэнэ',
      pivT: 'Үндсэн статистик', fPhys: 'Физик шинж чанар', fStr: 'Бат бөх', fDur: 'Тэсвэртэй байдал', rowsBy: 'Мөр', byLith: 'Литологи', byDepth: 'Гүнээр', byHole: 'Цооног',
      stat: 'Үзүүлэлт', sMed: 'Медиан', sMean: 'Дундаж', sRange: 'P10 – P90', sN: 'Тоо (n)', other: 'Бусад', total: 'Бүгд', nSmp: 'Дээж',
      pivHint: 'Мөрийн нэр дээр дарвал тухайн бүлгээр шүүнэ · нүдний өнгө = тухайн баганын доторх харьцангуй утга (бараан = их)',
      corr: 'Хамаарал', corrSub: 'дээж бүрийн утга (давтан туршилтын дундаж)', depthAx: 'Гүн, м', colBy: 'Өнгө', logX: 'лог X', logY: 'лог Y',
      nPts: (n) => n + ' цэг', r2: 'R²', noPts: 'Энэ хоёр туршилт хоёулаа хийгдсэн дээж алга', eqLin: 'шугаман', eqPow: 'зэрэгт',
      ratio: (v) => 'UCS / BTS медиан ' + v, over: (n) => n ? 'ρd > SG: ' + n + ' дээж — шалгах' : 'ρd ≤ SG — бүгд зөв', clipped: 'хүрээнээс гадуурх цэгийг захад үзүүлэв', ptHint: 'цэг дээр дарвал дээжийн паспорт',
      tn: { prep: 'Дээж бэлтгэл', dens: 'Нягт', mc: 'Чийгийн агууламж', sg: 'Хувийн жин', bts: 'Суналтын бат бөх', ucs: 'Нэг тэнхлэгийн шахалтын бат бөх', tri: 'Гурван тэнхлэгийн шахалтын бат бөх', dsh: 'Шилжилтийн бат бөх', slk: 'Усанд задрах тэсвэр', msn: 'Чийгэнд мэдрэмтгий байдал', depth: 'Гүн' }
    },
    en: {
      noLith: 'No lithology', zone: 'Zone', seam: 'Seam', seamOf: (s) => 'Seam ' + s + ' (in the seam, or its roof / floor)', noSeamT: 'No seam', noZone: 'Unknown', hole: 'Hole', lith: 'Lithology', depth: 'Depth', all: 'All', clear: 'Clear',
      more: (n) => '+' + n + ' more', less: 'Show less', search: 'Search', allSel: 'all', selAll: 'Select all', unsel: 'Unselect all', pick: 'Select at least one hole, zone, seam and lithology', noDepth: 'No depth', m: 'm',
      kSamples: 'samples', kHoles: (n) => n + ' holes', kRecs: 'records', kQc: 'QC checked', kLast: 'last test', ago: (n) => n <= 0 ? 'today' : n + ' days ago',
      med: 'median', samplesN: (n) => n + ' samples', qc: 'QC', check: 'check', openTest: 'Click to open the test details',
      pivT: 'Basic statistics', fPhys: 'Physical properties', fStr: 'Strength', fDur: 'Durability', rowsBy: 'Rows', byLith: 'Lithology', byDepth: 'Depth band', byHole: 'Hole',
      stat: 'Statistic', sMed: 'Median', sMean: 'Mean', sRange: 'P10 – P90', sN: 'Count (n)', other: 'Other', total: 'All', nSmp: 'Samples',
      pivHint: 'Click a row name to filter by it · cell shading = value relative to the rest of the column (darker = higher)',
      corr: 'Correlation', corrSub: 'one point per sample (repeat tests averaged)', depthAx: 'Depth, m', colBy: 'Colour', logX: 'log X', logY: 'log Y',
      nPts: (n) => n + ' points', r2: 'R²', noPts: 'No samples have both of these tests', eqLin: 'linear', eqPow: 'power',
      ratio: (v) => 'median UCS / BTS ' + v, over: (n) => n ? 'ρd > SG: ' + n + ' samples — check' : 'ρd ≤ SG for all', clipped: 'points outside the range are drawn at the edge', ptHint: 'click a point for the sample passport',
      tn: { prep: 'Sample preparation', dens: 'Density', mc: 'Moisture content', sg: 'Specific gravity', bts: 'Tensile strength (BTS)', ucs: 'Uniaxial compressive strength (UCS)', tri: 'Triaxial compressive strength', dsh: 'Direct shear strength', slk: 'Slake durability', msn: 'Moisture sensitivity', depth: 'Depth' }
    }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fI = (n) => Number(n || 0).toLocaleString('en-US');
  function fV(v) {
    if (v == null || !isFinite(v)) return '–';
    const a = Math.abs(v), d = a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : a === 0 ? 0 : 3;
    return v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
  }
  const q = (s, p) => { if (!s.length) return null; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
  function stats(vals) {
    const s = vals.filter((v) => typeof v === 'number' && isFinite(v)).sort((a, b) => a - b); if (!s.length) return null;
    return { n: s.length, min: s[0], max: s[s.length - 1], p10: q(s, 0.1), q1: q(s, 0.25), med: q(s, 0.5), q3: q(s, 0.75), p90: q(s, 0.9), mean: s.reduce((a, b) => a + b, 0) / s.length };
  }
  const dDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  const midD = (r) => (r.fr != null ? (r.to != null ? (r.fr + r.to) / 2 : r.fr) : null);
  const bandOf = (r) => { const d = midD(r); if (d == null) return ''; const b = BANDS.find(([, a, c]) => d >= a && d < c); return b ? b[0] : ''; };

  /* --- шүүлтүүр (app.js-ийн sumScope-той ижил + гүн) --- */
  function scope(rows, st, today, skip) {
    return rows.filter((r) => {
      if (skip !== 'hole' && st.holes && !st.holes.has(r.hole)) return false;
      if (skip !== 'lith' && st.liths && !st.liths.has(r.lith || '')) return false;
      if (skip !== 'depth' && st.depth && bandOf(r) !== st.depth) return false;
      if (skip !== 'zone' && st.zones && !st.zones.has(r.zone || '')) return false;
      if (skip !== 'seam' && st.seams && !st.seams.has(r.seam || '')) return false;
      return true;
    });
  }
  const countBy = (rows, f) => { const m = new Map(); rows.forEach((r) => { const k = f(r); if (k != null) m.set(k, (m.get(k) || 0) + 1); }); return m; };

  /* --- бүс (дээжлэлтийн sampling_unit) --- */
  const ZONES = ['IF', 'IR', 'MR', 'MF', 'IB', 'OB', 'CO'];
  const ZCOL = { OB: '#257de0', MR: '#f47230', IR: '#00b894', CO: '#f2a600', IF: '#ee7fac', MF: '#008a17', IB: '#6a4ce2' };
  const ZNAME = {
    mn: { OB: 'Хучаас', MR: 'Үндсэн тааз', IR: 'Гол тааз', CO: 'Нүүрсний давхарга', IF: 'Гол ул', MF: 'Үндсэн ул', IB: 'Давхраас хоорондох', '': 'Бүс тодорхойгүй' },
    en: { OB: 'Overburden', MR: 'Main roof', IR: 'Immediate roof', CO: 'Coal seam', IF: 'Immediate floor', MF: 'Main floor', IB: 'Interburden', '': 'No zone' }
  };
  const UNIT2Z = { OV: 'OB', OB: 'OB', MR: 'MR', IR: 'IR', CO: 'CO', IF: 'IF', MF: 'MF', IB: 'IB' };
  const LC = { SS: '#f6e7a8', ST: '#cfd8b0', GV: '#f2c894', MS: '#b9c3cc', CO: '#3a3a3a', ZM: '#7c7468', CG: '#e8b27c', XT: '#d9c7a6', ZT: '#9a8f80', ZC: '#6d665c', TF: '#d8c3e8', EW: '#e3d3b5', WE: '#e8dcc6', BMS: '#8f9aa5', AND: '#c9a3a3', XM: '#a99f92', XS: '#cbbf9f', XC: '#5d5a55', CS: '#c8b9a6', BR: '#b7a7a0', FB: '#a3908a' };
  const lithCol = (l) => (l ? LC[String(l).split(/[ ,;/]/)[0]] || '#d9dee3' : '#eef1f4');
  const zKey = (s) => { s = String(s || '').trim().toUpperCase().replace(/\s+/g, ''); const m = s.match(/^(.*?)-(?:GT-?)?0*(\d+)([A-Z]?)$/); return m ? m[1] + '#' + m[2] + m[3] : s; };
  /* дээжлэлтийн бичлэгээс (sample_id, hole_id, _from, _to, sampling_unit) мөр бүрт бүс өгнө: эхлээд дугаараар, олдохгүй бол цооног + гүнээр */
  function attachZones(rows, recs) {
    const byId = new Map(), byHole = new Map();
    recs.forEach((a) => {
      const z = UNIT2Z[String(a.sampling_unit || '').toUpperCase()] || '';
      const f = a._from != null && a._from !== '' ? +a._from : null, t = a._to != null && a._to !== '' ? +a._to : f;
      if (a.sample_id) byId.set(zKey(a.sample_id), { z, f, t });
      const h = String(a.hole_id || '').trim().toUpperCase(); if (h && f != null) (byHole.get(h) || byHole.set(h, []).get(h)).push([f, t, z]);
    });
    const memo = new Map();
    rows.forEach((r) => {
      let m = memo.get(r.sid);
      if (m === undefined) {
        m = byId.get(zKey(r.sid)) || null;
        if (!m) {
          const d = midD(r), L = byHole.get(String(r.hole || '').trim().toUpperCase());
          const hit = d != null && L ? L.find(([a, b]) => d >= a - 0.02 && d <= b + 0.02) : null;
          m = { z: hit ? hit[2] : '', f: null, t: null };
        }
        memo.set(r.sid, m);
      }
      r.zone = m.z;
      // лабын мөрөнд гүн байхгүй бол дээжлэлтийн бичлэгийн гүнийг авна
      if (r.fr == null && m.f != null) { r.fr = m.f; r.to = m.t; }
    });
    return rows;
  }
  /* --- давхарга (ETT_log_data LITH: Hole ID, From, To, Lith, Seam) ---
     S8A, S82, S8B1 … → S8; S112 → S11. Дээж давхарга дотор бол тэр давхарга; IR, MR, OB — доорх давхарга; IF, MF — дээрх давхарга; бусад — хамгийн ойр. */
  const seamBase = (s) => { const m = String(s || '').trim().toUpperCase().replace(/^SEAM\s*/, 'S').match(/^S(1[0-3]|\d)/); return m ? 'S' + m[1] : ''; };
  const seamNo = (s) => (s ? +s.slice(1) : -1);
  function attachSeams(rows, lith) {
    const by = new Map();
    lith.forEach((x) => { const h = String(x.hole || '').trim().toUpperCase(), s = seamBase(x.seam), f = +x.from, t = +x.to; if (!h || !s || !(t >= f)) return; (by.get(h) || by.set(h, []).get(h)).push({ f, t, s }); });
    by.forEach((L, h) => { L.sort((a, b) => a.f - b.f); const m = []; L.forEach((x) => { const p = m[m.length - 1]; if (p && p.s === x.s && x.f - p.t <= 3) p.t = Math.max(p.t, x.t); else m.push(Object.assign({}, x)); }); by.set(h, m); });
    const smp = new Map();
    rows.forEach((r) => { let s = smp.get(r.sid); if (!s) smp.set(r.sid, (s = { hole: r.hole, d: null, z: r.zone })); if (s.d == null) s.d = midD(r); if (!s.z && r.zone) s.z = r.zone; });
    smp.forEach((x) => {
      const L = by.get(String(x.hole || '').trim().toUpperCase()), d = x.d; x.s = '';
      if (!L || d == null) return;
      const inS = L.find((q) => d >= q.f - 0.05 && d <= q.t + 0.05), below = L.find((q) => q.f >= d), above = L.slice().reverse().find((q) => q.t <= d);
      if (inS) x.s = inS.s;
      else if (x.z === 'IR' || x.z === 'MR' || x.z === 'OB') x.s = below ? below.s : '';
      else if (x.z === 'IF' || x.z === 'MF') x.s = above ? above.s : '';
      else { const db = below ? below.f - d : 1e9, da = above ? d - above.t : 1e9; x.s = db <= da ? (below ? below.s : '') : (above ? above.s : ''); }
    });
    rows.forEach((r) => { r.seam = smp.get(r.sid).s; });
    return rows;
  }
  const SPAL = ['#6a4ce2', '#257de0', '#16a2b8', '#00b894', '#008a17', '#f2a600', '#f47230', '#c0392b', '#ee7fac', '#8d6e63', '#5d6d7e', '#b7950b', '#7d3c98', '#1abc9c'];
  const seamCol = (s) => (s ? SPAL[seamNo(s) % SPAL.length] : '#a3acb4');

  /* --- зүүн самбар --- */
  function side(el, ctx) {
    const T = TX[ctx.lang] || TX.mn, ZN = ZNAME[ctx.lang] || ZNAME.mn, st = ctx.st, rows = ctx.rows, today = ctx.today;
    st.ui = st.ui || { hMore: false, lMore: false, hq: '' };
    const hasZ = rows.some((r) => r.zone !== undefined);
    const hc = countBy(scope(rows, st, today, 'hole'), (r) => r.hole), lc = countBy(scope(rows, st, today, 'lith'), (r) => r.lith || ''), dc = countBy(scope(rows, st, today, 'depth'), bandOf);
    const zc = hasZ ? countBy(scope(rows, st, today, 'zone'), (r) => r.zone || '') : new Map();
    const hasS = rows.some((r) => r.seam !== undefined), sc = hasS ? countBy(scope(rows, st, today, 'seam'), (r) => r.seam || '') : new Map();
    const sAll = hasS ? [...new Set(rows.map((r) => r.seam || ''))].sort((a, b) => (a === '') - (b === '') || seamNo(b) - seamNo(a)) : [];
    const holesAll = [...new Set(rows.map((r) => r.hole))].filter(Boolean), lithAll = [...new Set(rows.map((r) => r.lith || ''))];
    const zAll = hasZ ? ZONES.filter((z) => rows.some((r) => r.zone === z)).concat(rows.some((r) => !r.zone) ? [''] : []) : [];
    const byCnt = (m) => (a, b) => (m.get(b) || 0) - (m.get(a) || 0) || a.localeCompare(b);
    const item = (attrs, label, n, on) => '<button type="button" class="sx-it' + (on ? ' on' : '') + '" ' + attrs + '><span>' + label + '</span><small>' + (n == null ? '' : fI(n)) + '</small></button>';
    const hMax = Math.max(1, ...hc.values()), lMax = Math.max(1, ...lc.values());
    const chk = (attr, val, label, n, on, max, sw, tip) => '<label class="sx-ck' + (on ? ' on' : '') + (n ? '' : ' nil') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><input type="checkbox" ' + attr + '="' + esc(val) + '"' + (on ? ' checked' : '') + '><b class="bx"></b>'
      + (sw ? '<i class="sw" style="background:' + sw + '"></i>' : '') + '<span>' + esc(label) + '</span><small>' + fI(n || 0) + '</small><em style="--w:' + ((n || 0) / max).toFixed(3) + '"></em></label>';
    const head = (label, on, all, key) => '<div class="sx-gl"><span>' + esc(label) + '</span><em>' + on + ' / ' + all + '</em><button type="button" class="sx-tg" data-all="' + key + '" data-v="' + (on === all ? 'none' : 'all') + '">' + esc(on === all ? T.unsel : T.selAll) + '</button></div>';
    const hq = st.ui.hq.trim().toUpperCase();
    let hl = holesAll.filter((h) => !hq || h.toUpperCase().includes(hq)).sort(byCnt(hc));
    const hMoreN = Math.max(0, hl.length - 8); if (!st.ui.hMore && !hq) hl = hl.slice(0, 8);
    let ll = lithAll.slice().sort((a, b) => (a === '') - (b === '') || byCnt(lc)(a, b)); const lMoreN = Math.max(0, ll.length - 8); if (!st.ui.lMore) ll = ll.slice(0, 8);
    const hOn = (h) => !st.holes || st.holes.has(h), lOn = (l) => !st.liths || st.liths.has(l), zOn = (z) => !st.zones || st.zones.has(z), sOn = (x) => !st.seams || st.seams.has(x);
    // цооногийн бүлэг (WTSBH, OBH, ETSBH …)
    const pre = (h) => String(h).split('_')[0];
    const grpN = new Map(); holesAll.forEach((h) => grpN.set(pre(h), (grpN.get(pre(h)) || 0) + 1));
    const grps = [...grpN.entries()].sort((a, b) => b[1] - a[1]);
    const gState = (g) => { const hs = holesAll.filter((h) => pre(h) === g), n = hs.filter(hOn).length; return n === hs.length ? 'full' : n ? 'part' : 'none'; };
    const nH = st.holes ? st.holes.size : holesAll.length, nL = st.liths ? st.liths.size : lithAll.length, nZ = st.zones ? st.zones.size : zAll.length, nS = st.seams ? st.seams.size : sAll.length;
    el.innerHTML = '<div class="sx-g">' + head(T.hole, nH, holesAll.length, 'hole')
      + (grps.length > 1 ? '<div class="sx-hg">' + grps.map(([g, n]) => '<button type="button" data-hg="' + esc(g) + '" class="' + gState(g) + '">' + esc(g) + '<small>' + n + '</small></button>').join('') + '</div>' : '')
      + '<input type="search" class="sx-q" data-hq placeholder="' + esc(T.search) + '" value="' + esc(st.ui.hq) + '">'
      + '<div class="sx-ls">' + hl.map((h) => chk('data-h', h, h, hc.get(h), hOn(h), hMax)).join('') + '</div>'
      + (hMoreN && !hq ? '<button type="button" class="sx-a sx-more" data-more="h">' + esc(st.ui.hMore ? T.less : T.more(hMoreN)) + '</button>' : '') + '</div>'
      + (zAll.length ? '<div class="sx-g">' + head(T.zone, nZ, zAll.length, 'zone')
        + '<div class="sx-zg">' + zAll.map((z) => '<button type="button" data-z="' + z + '" class="' + (zOn(z) ? 'on' : '') + (z ? '' : ' unk') + '" style="--z:' + (ZCOL[z] || '#a3acb4') + '" title="' + esc((z ? z + ' · ' : '') + ZN[z]) + '"><i></i><b>' + esc(z || T.noZone) + '</b><small>' + fI(zc.get(z) || 0) + '</small></button>').join('') + '</div></div>' : '')
      + (sAll.length ? '<div class="sx-g">' + head(T.seam, nS, sAll.length, 'seam')
        + '<div class="sx-zg sx-sg">' + sAll.map((x) => '<button type="button" data-s="' + x + '" class="' + (sOn(x) ? 'on' : '') + (x ? '' : ' unk') + '" style="--z:' + seamCol(x) + '" title="' + esc(x ? T.seamOf(x) : T.noSeamT) + '"><i></i><b>' + esc(x || T.noZone) + '</b><small>' + fI(sc.get(x) || 0) + '</small></button>').join('') + '</div></div>' : '')
      + '<div class="sx-g">' + head(T.lith, nL, lithAll.length, 'lith')
      + '<div class="sx-ls">' + ll.map((l) => chk('data-l', l, l || T.noLith, lc.get(l), lOn(l), lMax, lithCol(l), l && ctx.lithName ? ctx.lithName(l) : '')).join('') + '</div>'
      + (lMoreN ? '<button type="button" class="sx-a sx-more" data-more="l">' + esc(st.ui.lMore ? T.less : T.more(lMoreN)) + '</button>' : '') + '</div>'
      + '<div class="sx-g"><div class="sx-gl"><span>' + esc(T.depth) + '</span></div>'
      + item('data-d=""', esc(T.all), null, !st.depth) + BANDS.map(([k]) => item('data-d="' + k + '"', esc(k.replace('-', '–') + ' ' + T.m), dc.get(k) || 0, st.depth === k)).join('') + '</div>'
      + '<button type="button" class="btn sx-clear" data-clear>' + esc(T.clear) + '</button>';
    const go = () => ctx.onChange();
    el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => { st.depth = b.dataset.d; go(); }));
    const toggle = (key, all, val, on) => {
      const s = st[key] ? new Set(st[key]) : new Set(all);
      if (on) s.add(val); else s.delete(val);
      st[key] = s.size === all.length ? null : s; go();
    };
    el.querySelectorAll('[data-h]').forEach((c) => c.addEventListener('change', () => toggle('holes', holesAll, c.dataset.h, c.checked)));
    el.querySelectorAll('[data-l]').forEach((c) => c.addEventListener('change', () => toggle('liths', lithAll, c.dataset.l, c.checked)));
    el.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => toggle('zones', zAll, b.dataset.z, !zOn(b.dataset.z))));
    el.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => toggle('seams', sAll, b.dataset.s, !sOn(b.dataset.s))));
    el.querySelectorAll('[data-hg]').forEach((b) => b.addEventListener('click', () => {
      const g = b.dataset.hg, hs = holesAll.filter((h) => pre(h) === g), s = st.holes ? new Set(st.holes) : new Set(holesAll);
      if (gState(g) === 'full') hs.forEach((h) => s.delete(h)); else hs.forEach((h) => s.add(h));
      st.holes = s.size === holesAll.length ? null : s; go();
    }));
    el.querySelectorAll('[data-all]').forEach((b) => b.addEventListener('click', () => { st[{ hole: 'holes', lith: 'liths', zone: 'zones', seam: 'seams' }[b.dataset.all]] = b.dataset.v === 'all' ? null : new Set(); go(); }));
    el.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.more === 'h' ? 'hMore' : 'lMore'; st.ui[k] = !st.ui[k]; side(el, ctx); }));
    const qi = el.querySelector('[data-hq]');
    qi.addEventListener('input', () => { st.ui.hq = qi.value; const pos = qi.selectionStart; side(el, ctx); const n = el.querySelector('[data-hq]'); n.focus(); n.setSelectionRange(pos, pos); });
    el.querySelector('[data-clear]').addEventListener('click', () => { st.holes = null; st.liths = null; st.zones = null; st.seams = null; st.depth = ''; st.ui.hq = ''; go(); });
  }

  /* --- дээжийн хүснэгт (дээж бүр нэг мөр) --- */
  function bySample(sc) {
    const m = new Map();
    sc.forEach((r) => {
      let s = m.get(r.sid); if (!s) m.set(r.sid, (s = { sid: r.sid, hole: r.hole, lith: r.lith, zone: r.zone || '', seam: r.seam || '', d: midD(r), fr: r.fr, to: r.to, a: {} }));
      if (s.d == null) { s.d = midD(r); s.fr = r.fr; s.to = r.to; } if (!s.lith && r.lith) s.lith = r.lith;
      if (typeof r.v === 'number' && isFinite(r.v)) (s.a[r.k] = s.a[r.k] || []).push(r.v);
    });
    m.forEach((s) => { s.v = {}; Object.keys(s.a).forEach((k) => { const a = s.a[k]; s.v[k] = a.reduce((x, y) => x + y, 0) / a.length; }); if (s.d != null) s.v.depth = s.d; });
    return [...m.values()];
  }

  /* --- баруун тал: үзүүлэлт, карт, хүснэгт, график --- */
  function top(el, ctx) {
    const T = TX[ctx.lang] || TX.mn, st = ctx.st, today = ctx.today;
    st.piv = st.piv || { by: 'lith', stat: 'med' };
    st.xy = st.xy || { x: 'dens', y: 'ucs', col: 'lith', lx: false, ly: false };
    const sc = scope(ctx.rows, st, today);
    const smp = bySample(sc);
    const last = sc.reduce((m, r) => (r.td && r.td > m ? r.td : m), '');
    const qcN = sc.filter((r) => r.qc).length;
    const nm = (k) => (T.tn[k] || k);
    const kp = '<div class="sx-kp"><span><b>' + fI(smp.length) + '</b>' + esc(T.kSamples) + ' · ' + esc(T.kHoles(new Set(sc.map((r) => r.hole)).size)) + '</span>'
      + '<span><b>' + fI(sc.length) + '</b>' + esc(T.kRecs) + '</span>'
      + '<span><b>' + (sc.length ? Math.round(qcN / sc.length * 100) : 0) + '%</b>' + esc(T.kQc) + '</span>'
      + '<span><b>' + esc(last || '–') + '</b>' + esc(T.kLast) + (last ? ' · ' + esc(T.ago(dDiff(last, today))) : '') + '</span></div>';
    // жижиг карт
    const cards = ALL.map((k) => {
      const rs = sc.filter((r) => r.k === k), ns = new Set(rs.map((r) => r.sid)).size, s = stats(rs.map((r) => r.v)), qp = rs.length ? Math.round(rs.filter((r) => r.qc).length / rs.length * 100) : 0;
      const M = META[k], big = s ? fV(s.med) : (rs.length ? '✓' : '–');
      const sub = s ? (M.sym ? M.sym + ' ' : '') + (M.unit ? M.unit + ' · ' : '') + T.med : (rs.length ? T.check : '');
      const tip = nm(k) + (s ? ' · Q1–Q3 ' + fV(s.q1) + '–' + fV(s.q3) + ' · n ' + fI(s.n) : '') + ' · ' + T.openTest;
      return '<button type="button" class="sx-cd" data-k="' + k + '" style="--c:' + FC[k] + '" title="' + esc(tip) + '"><span class="n"><i></i><span>' + esc(nm(k)) + '</span></span><span class="v">' + esc(big) + '</span><span class="u">' + esc(sub) + '</span><span class="f">' + 'n ' + esc(fI(ns)) + '<em class="' + (qp >= 80 ? 'ok' : '') + '">' + esc(T.qc) + ' ' + qp + '%</em></span></button>';
    }).join('');
    // хувирдаг хүснэгт
    const ZN = ZNAME[ctx.lang] || ZNAME.mn;
    const P = st.piv; if ((P.by === 'zone' && !ctx.rows.some((r) => r.zone !== undefined)) || (P.by === 'seam' && !ctx.rows.some((r) => r.seam !== undefined))) P.by = 'lith';
    const keyOf = P.by === 'lith' ? (s) => s.lith || '–' : P.by === 'hole' ? (s) => s.hole || '–' : P.by === 'zone' ? (s) => s.zone || '?' : P.by === 'seam' ? (s) => s.seam || '?' : (s) => (s.d == null ? '' : (BANDS.find(([, a, c]) => s.d >= a && s.d < c) || [''])[0]);
    const grp = new Map(); smp.forEach((s) => { const g = keyOf(s) || '~'; (grp.get(g) || grp.set(g, []).get(g)).push(s); });
    const zIdx = (g) => (g === '?' ? 99 : ZONES.indexOf(g));
    let groups = [...grp.entries()].sort((a, b) => (P.by === 'depth' ? (a[0] === '~' ? 1 : b[0] === '~' ? -1 : BANDS.findIndex((x) => x[0] === a[0]) - BANDS.findIndex((x) => x[0] === b[0]))
      : P.by === 'zone' ? zIdx(a[0]) - zIdx(b[0]) : P.by === 'seam' ? (a[0] === '?') - (b[0] === '?') || seamNo(b[0]) - seamNo(a[0]) : (a[0] === '–') - (b[0] === '–') || b[1].length - a[1].length || a[0].localeCompare(b[0])));
    const cap = P.by === 'depth' || P.by === 'zone' || P.by === 'seam' ? 99 : 12;
    if (groups.length > cap) { const rest = groups.slice(cap - 1); groups = groups.slice(0, cap - 1).concat([['§other', [].concat(...rest.map((g) => g[1]))]]); }
    const cell = (arr, k) => stats(arr.map((x) => x.v[k]));
    const statV = (s) => (!s ? null : P.stat === 'mean' ? s.mean : P.stat === 'n' ? s.n : s.med);
    const colRange = {}; NUM.forEach((k) => { const vs = groups.map(([, a]) => statV(cell(a, k))).filter((v) => v != null); colRange[k] = vs.length ? [Math.min(...vs), Math.max(...vs)] : null; });
    const rgba = (hex, a) => 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a.toFixed(2) + ')';
    const shade = (k, v) => { const r = colRange[k]; if (v == null || !r) return ''; const f = r[1] > r[0] ? (v - r[0]) / (r[1] - r[0]) : 0.5; return ' style="background:' + rgba(FC[k], 0.05 + f * 0.30) + '"'; };
    const show = (s) => (!s ? '<span class="z">·</span>' : P.stat === 'range' ? fV(s.p10) + '–' + fV(s.p90) : P.stat === 'n' ? fI(s.n) : fV(statV(s)));
    const gName = (g) => (g === '§other' ? T.other : g === '~' ? (P.by === 'depth' ? T.noDepth : '–') : P.by === 'depth' ? g.replace('-', '–') + ' ' + T.m : P.by === 'zone' || P.by === 'seam' ? (g === '?' ? T.noZone : g) : g === '–' ? T.noLith : g);
    const gSub = (g) => (P.by === 'zone' && g !== '?' ? ZN[g] || '' : P.by === 'lith' && ctx.lithName && g !== '–' && g !== '§other' ? ctx.lithName(g) || '' : '');
    const gSw = (g) => (P.by === 'zone' ? '<i class="sw" style="background:' + (ZCOL[g] || '#c3cbd3') + '"></i>' : P.by === 'seam' ? '<i class="sw" style="background:' + (g === '?' ? '#c3cbd3' : seamCol(g)) + '"></i>' : P.by === 'lith' ? '<i class="sw" style="background:' + (g === '§other' ? '#fff' : lithCol(g === '–' ? '' : g)) + '"></i>' : '');
    const FAM = [['phys', ['dens', 'mc', 'sg']], ['str', ['bts', 'ucs', 'tri', 'dsh']], ['dur', ['slk', 'msn']]];
    const famName = { phys: T.fPhys, str: T.fStr, dur: T.fDur };
    const maxN = Math.max(1, ...groups.map(([, a]) => a.length));
    const byLbl = { lith: T.byLith, zone: T.zone, seam: T.seam, depth: T.byDepth, hole: T.byHole };
    let tb = '<table class="sx-pv"><colgroup><col class="cg">' + NUM.map(() => '<col>').join('') + '<col class="cn"></colgroup><thead><tr class="fam"><th></th>' + FAM.map(([f, ks]) => '<th colspan="' + ks.length + '" style="--c:' + FC[ks[0]] + '">' + esc(famName[f]) + '</th>').join('') + '<th></th></tr>'
      + '<tr><th class="g">' + esc(byLbl[P.by]) + '</th>' + NUM.map((k, i) => '<th class="' + ([2, 6].includes(i) ? 'sep' : '') + '" title="' + esc(nm(k)) + '">' + esc(nm(k)) + '<small>' + esc((META[k].sym || '') + (META[k].unit ? ', ' + META[k].unit : '')) + '</small></th>').join('') + '<th class="ns">' + esc(T.nSmp) + '</th></tr></thead><tbody>';
    groups.forEach(([g, a]) => {
      const clk = g !== '§other' && g !== '~', sub = gSub(g);
      tb += '<tr><td class="g" title="' + esc(gName(g) + (sub ? ' · ' + sub : '')) + '">' + gSw(g) + (clk ? '<button type="button" data-g="' + esc(g === '?' ? '' : g) + '">' + esc(gName(g)) + '</button>' : '<span>' + esc(gName(g)) + '</span>') + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</td>'
        + NUM.map((k, i) => { const s = cell(a, k); return '<td class="' + ([2, 6].includes(i) ? 'sep' : '') + '"' + (P.stat === 'range' ? '' : shade(k, statV(s))) + (s ? ' title="' + esc(nm(k) + ' · n ' + fI(s.n) + ' · Q1–Q3 ' + fV(s.q1) + '–' + fV(s.q3)) + '"' : '') + '>' + show(s) + '</td>'; }).join('')
        + '<td class="ns"><span class="nb"><em style="width:' + Math.round(a.length / maxN * 100) + '%"></em></span>' + fI(a.length) + '</td></tr>';
    });
    tb += '<tr class="tot"><td class="g"><span>' + esc(T.total) + '</span></td>' + NUM.map((k, i) => { const s = cell(smp, k); return '<td class="' + ([2, 6].includes(i) ? 'sep' : '') + '">' + show(s) + '</td>'; }).join('') + '<td class="ns">' + fI(smp.length) + '</td></tr></tbody></table>';
    const sel = (attr, opts, cur) => '<select ' + attr + '>' + opts.map(([v, l]) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
    const seg = (attr, opts, cur) => '<span class="sx-seg">' + opts.map(([v, l]) => '<button type="button" ' + attr + '="' + v + '" aria-pressed="' + (v === cur) + '">' + esc(l) + '</button>').join('') + '</span>';
    const hasZ = ctx.rows.some((r) => r.zone !== undefined), hasS = ctx.rows.some((r) => r.seam !== undefined);
    const pivot = '<div class="sx-card"><div class="sx-h"><b>' + esc(T.pivT) + '</b><span class="sp"></span>'
      + '<label>' + esc(T.rowsBy) + ' ' + seg('data-pby', [['lith', T.byLith]].concat(hasZ ? [['zone', T.zone]] : []).concat(hasS ? [['seam', T.seam]] : []).concat([['depth', T.byDepth], ['hole', T.byHole]]), P.by) + '</label>'
      + seg('data-pst', [['med', T.sMed], ['mean', T.sMean], ['range', T.sRange], ['n', 'n']], P.stat) + '</div>'
      + '<div class="sx-tw">' + tb + '</div><p class="sx-hint">' + esc(T.pivHint) + '</p></div>';
    // хамаарал
    const X = st.xy, opt = NUM.concat(['depth']).map((k) => [k, nm(k) + (META[k] && META[k].sym ? ' (' + META[k].sym + ')' : '')]);
    const corr = '<div class="sx-card"><div class="sx-h"><b>' + esc(T.corr) + '</b><small>' + esc(T.corrSub) + '</small><span class="sp"></span>'
      + '<label>Y ' + sel('data-y', opt, X.y) + '</label><label>X ' + sel('data-x', opt, X.x) + '</label>'
      + '<span class="sx-seg">' + [['lith', T.lith]].concat(hasZ ? [['zone', T.zone]] : []).concat(hasS ? [['seam', T.seam]] : []).concat([['hole', T.hole]]).map(([k, l]) => '<button type="button" data-col="' + k + '" aria-pressed="' + (X.col === k) + '">' + esc(l) + '</button>').join('') + '</span>'
      + '<label class="sx-lg"><input type="checkbox" data-ly' + (X.ly ? ' checked' : '') + '> ' + esc(T.logY) + '</label><label class="sx-lg"><input type="checkbox" data-lx' + (X.lx ? ' checked' : '') + '> ' + esc(T.logX) + '</label></div>'
      + '<div class="sx-pre">' + PRESETS.map(([y, x]) => '<button type="button" data-pre="' + y + '|' + x + '" aria-pressed="' + (X.y === y && X.x === x) + '">' + esc(nm(y) + ' – ' + nm(x)) + '</button>').join('') + '</div>'
      + '<div class="sx-sc" data-sc></div><div class="sx-leg" data-leg></div></div>';
    if (!sc.length) { el.innerHTML = kp + '<div class="sx-card sx-empty">' + esc(T.pick) + '</div>'; return; }
    el.innerHTML = kp + '<div class="sx-cards">' + cards + '</div><div class="sx-two">' + pivot + corr + '</div>';
    // үйлдэл
    const go = () => ctx.onChange();
    el.querySelectorAll('.sx-cd').forEach((b) => b.addEventListener('click', () => ctx.onTest && ctx.onTest(b.dataset.k)));
    el.querySelectorAll('[data-pby]').forEach((b) => b.addEventListener('click', () => { P.by = b.dataset.pby; top(el, ctx); }));
    el.querySelectorAll('[data-pst]').forEach((b) => b.addEventListener('click', () => { P.stat = b.dataset.pst; top(el, ctx); }));
    el.querySelectorAll('.sx-pv [data-g]').forEach((b) => b.addEventListener('click', () => {
      const g = b.dataset.g;
      if (P.by === 'lith') st.liths = new Set([g === '–' ? '' : g]); else if (P.by === 'hole') st.holes = new Set([g]); else if (P.by === 'zone') st.zones = new Set([g]); else if (P.by === 'seam') st.seams = new Set([g]); else st.depth = g;
      go();
    }));
    const redraw = () => scatter(el.querySelector('[data-sc]'), el.querySelector('[data-leg]'), smp, ctx);
    el.querySelector('[data-y]').addEventListener('change', (e) => { X.y = e.target.value; top(el, ctx); });
    el.querySelector('[data-x]').addEventListener('change', (e) => { X.x = e.target.value; top(el, ctx); });
    el.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { X.col = b.dataset.col; top(el, ctx); }));
    el.querySelector('[data-ly]').addEventListener('change', (e) => { X.ly = e.target.checked; redraw(); });
    el.querySelector('[data-lx]').addEventListener('change', (e) => { X.lx = e.target.checked; redraw(); });
    el.querySelectorAll('[data-pre]').forEach((b) => b.addEventListener('click', () => { const [y, x] = b.dataset.pre.split('|'); X.y = y; X.x = x; X.lx = false; X.ly = y === 'ucs' && x !== 'bts' && x !== 'depth' ? false : X.ly; top(el, ctx); }));
    redraw();
  }

  function scatter(box, leg, smp, ctx) {
    const T = TX[ctx.lang] || TX.mn, X = ctx.st.xy, nm = (k) => (T.tn[k] || k);
    const lbl = (k) => (k === 'depth' ? T.depthAx : nm(k) + (META[k].sym ? ', ' + META[k].sym : '') + (META[k].unit ? ' ' + META[k].unit : ''));
    const pts = smp.filter((s) => s.v[X.x] != null && s.v[X.y] != null);
    if (!pts.length) { box.innerHTML = '<p class="sx-hint" style="padding:30px 0;text-align:center">' + esc(T.noPts) + '</p>'; leg.innerHTML = ''; return; }
    const lx = X.lx && pts.every((p) => p.v[X.x] > 0), ly = X.ly && pts.every((p) => p.v[X.y] > 0);
    const W = Math.max(320, box.clientWidth || 600), H = 340, ml = 54, mr = 14, mt = 12, mb = 40;
    const rng = (vals, lg) => {
      const s = vals.slice().sort((a, b) => a - b); let a = q(s, 0.005), b = q(s, 0.995); if (!(b > a)) { a = s[0]; b = s[s.length - 1] || a + 1; if (b === a) b = a + 1; }
      if (lg) { const e0 = Math.floor(Math.log10(a)), e1 = Math.ceil(Math.log10(b)); return { a: Math.pow(10, e0), b: Math.pow(10, Math.max(e1, e0 + 1)), lg: true }; }
      const pad = (b - a) * 0.04; return { a: a - pad, b: b + pad, lg: false };
    };
    const RX = rng(pts.map((p) => p.v[X.x]), lx), RY = rng(pts.map((p) => p.v[X.y]), ly);
    const invY = X.y === 'depth', invX = false;
    const fx = (v) => { const t = RX.lg ? (Math.log10(v) - Math.log10(RX.a)) / (Math.log10(RX.b) - Math.log10(RX.a)) : (v - RX.a) / (RX.b - RX.a); return ml + (invX ? 1 - t : t) * (W - ml - mr); };
    const fy = (v) => { const t = RY.lg ? (Math.log10(v) - Math.log10(RY.a)) / (Math.log10(RY.b) - Math.log10(RY.a)) : (v - RY.a) / (RY.b - RY.a); return invY ? mt + t * (H - mt - mb) : H - mb - t * (H - mt - mb); };
    const ticks = (R) => {
      if (R.lg) { const o = []; for (let e = Math.round(Math.log10(R.a)); e <= Math.round(Math.log10(R.b)); e++) o.push(Math.pow(10, e)); return o; }
      const st = (R.b - R.a) / 5, mg = Math.pow(10, Math.floor(Math.log10(st))), f = st / mg, step = (f >= 5 ? 10 : f >= 2 ? 5 : f >= 1 ? 2 : 1) * mg, o = [];
      for (let v = Math.ceil(R.a / step) * step; v <= R.b + 1e-9; v += step) o.push(+v.toPrecision(10)); return o;
    };
    // өнгө
    const ck = X.col === 'hole' ? 'hole' : X.col === 'zone' ? 'zone' : X.col === 'seam' ? 'seam' : 'lith', cnt = new Map(); pts.forEach((p) => cnt.set(p[ck] || '–', (cnt.get(p[ck] || '–') || 0) + 1));
    const topK = ck === 'zone' ? ZONES.filter((z) => cnt.has(z)) : ck === 'seam' ? [...cnt.keys()].filter((k) => k !== '–').sort((a, b) => seamNo(b) - seamNo(a)) : [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k]) => k);
    const kc = (k, i) => (ck === 'zone' ? ZCOL[k] : ck === 'seam' ? seamCol(k) : PAL[i]), col = (p) => { const i = topK.indexOf(p[ck] || '–'); return i < 0 ? OTH : kc(topK[i], i); };
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + esc(lbl(X.y) + ' – ' + lbl(X.x)) + '" font-family="inherit">';
    ticks(RX).forEach((v) => { const x = fx(v); if (x < ml - 1 || x > W - mr + 1) return; g += '<line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="#eef1f4"/><text x="' + x.toFixed(1) + '" y="' + (H - mb + 15) + '" font-size="11" fill="#5b6670" text-anchor="middle">' + fV(v) + '</text>'; });
    ticks(RY).forEach((v) => { const y = fy(v); if (y < mt - 1 || y > H - mb + 1) return; g += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#eef1f4"/><text x="' + (ml - 6) + '" y="' + (y + 4).toFixed(1) + '" font-size="11" fill="#5b6670" text-anchor="end">' + fV(v) + '</text>'; });
    g += '<line x1="' + ml + '" x2="' + ml + '" y1="' + mt + '" y2="' + (H - mb) + '" stroke="#b9c3cb"/><line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + (H - mb) + '" y2="' + (H - mb) + '" stroke="#b9c3cb"/>';
    g += '<text x="' + ((ml + W - mr) / 2) + '" y="' + (H - 6) + '" font-size="12" fill="#3b4650" text-anchor="middle">' + esc(lbl(X.x)) + '</text>';
    g += '<text x="14" y="' + ((mt + H - mb) / 2) + '" font-size="12" fill="#3b4650" text-anchor="middle" transform="rotate(-90 14 ' + ((mt + H - mb) / 2) + ')">' + esc(lbl(X.y)) + '</text>';
    // туслах шугам: ρd = SG
    let note = '';
    const pair = [X.x, X.y].sort().join('|');
    if (pair === 'dens|sg') {
      const a = Math.max(RX.a, RY.a), b = Math.min(RX.b, RY.b);
      if (b > a) g += '<line x1="' + fx(a).toFixed(1) + '" y1="' + fy(a).toFixed(1) + '" x2="' + fx(b).toFixed(1) + '" y2="' + fy(b).toFixed(1) + '" stroke="#b3261e" stroke-dasharray="5 4" stroke-width="1.3"/>';
      note = T.over(pts.filter((p) => p.v.dens > p.v.sg + 1e-9).length);
    }
    if (pair === 'bts|ucs') { const rs = pts.filter((p) => p.v.bts > 0).map((p) => p.v.ucs / p.v.bts).sort((a, b) => a - b); if (rs.length) note = T.ratio(fV(q(rs, 0.5))); }
    // регресс
    const tx = (v) => (RX.lg ? Math.log10(v) : v), ty = (v) => (RY.lg ? Math.log10(v) : v);
    const xs = pts.map((p) => tx(p.v[X.x])), ys = pts.map((p) => ty(p.v[X.y])), n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
    const bb = sxx ? sxy / sxx : 0, aa = my - bb * mx, r2 = sxx && syy ? (sxy * sxy) / (sxx * syy) : 0;
    if (n >= 5 && sxx) {
      const steps = 40, pth = []; for (let i = 0; i <= steps; i++) { const xv = RX.lg ? Math.pow(10, Math.log10(RX.a) + (Math.log10(RX.b) - Math.log10(RX.a)) * i / steps) : RX.a + (RX.b - RX.a) * i / steps; const yv0 = aa + bb * tx(xv), yv = RY.lg ? Math.pow(10, yv0) : yv0; if (yv < RY.a || yv > RY.b) continue; pth.push((pth.length ? 'L' : 'M') + fx(xv).toFixed(1) + ' ' + fy(yv).toFixed(1)); }
      if (pth.length > 1) g += '<path d="' + pth.join('') + '" fill="none" stroke="#12344a" stroke-width="1.6" opacity=".75"/>';
    }
    // цэгүүд (саарлыг доор)
    let clip = 0;
    pts.slice().sort((a, b) => (col(a) === OTH ? -1 : 0) - (col(b) === OTH ? -1 : 0)).forEach((p) => {
      let xv = p.v[X.x], yv = p.v[X.y], out = false;
      if (xv < RX.a) { xv = RX.a; out = true; } if (xv > RX.b) { xv = RX.b; out = true; } if (yv < RY.a) { yv = RY.a; out = true; } if (yv > RY.b) { yv = RY.b; out = true; }
      if (out) clip++;
      const c = col(p), t = p.sid + ' · ' + p.hole + (p.d != null ? ' · ' + fV(p.d) + ' ' + T.m : '') + (p.lith ? ' · ' + p.lith : '') + (p.zone ? ' · ' + p.zone : '') + (p.seam ? ' · ' + p.seam : '') + '\n' + nm(X.y) + ' ' + fV(p.v[X.y]) + ' · ' + nm(X.x) + ' ' + fV(p.v[X.x]);
      g += '<circle cx="' + fx(xv).toFixed(1) + '" cy="' + fy(yv).toFixed(1) + '" r="3.4" fill="' + (out ? '#fff' : c) + '" stroke="' + c + '" stroke-width="' + (out ? 1.4 : 0.6) + '" fill-opacity=".72" data-sid="' + esc(p.sid) + '" style="cursor:pointer"><title>' + esc(t) + '</title></circle>';
    });
    box.innerHTML = g + '</svg>';
    box.querySelectorAll('circle[data-sid]').forEach((c) => c.addEventListener('click', () => ctx.onSample && ctx.onSample(c.dataset.sid)));
    const eq = n >= 5 && sxx ? (RX.lg && RY.lg ? T.eqPow : T.eqLin) : '';
    leg.innerHTML = topK.map((k, i) => '<span><i style="background:' + kc(k, i) + '"></i>' + esc(k) + '</span>').join('') + (cnt.size > topK.length ? '<span><i style="background:' + OTH + '"></i>' + esc(ck === 'zone' || ck === 'seam' ? T.noZone : T.other) + '</span>' : '')
      + '<span class="st"><b>' + esc(T.r2) + ' ' + r2.toFixed(2) + '</b> · ' + esc(T.nPts(fI(n))) + (eq ? ' · ' + esc(eq) : '') + (note ? ' · <em>' + esc(note) + '</em>' : '') + (clip ? ' · ' + esc(T.clipped) : '') + ' · ' + esc(T.ptHint) + '</span>';
  }

  const CSS = '.sx{display:grid;grid-template-columns:232px minmax(0,1fr);gap:18px;align-items:start}'
    + '.sx-side{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto;background:#fff;border:1px solid #e3e8ec;border-radius:12px;padding:12px 10px}'
    + '.sx-g{margin:0 0 14px}.sx-gl{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:11px;line-height:1.4;font-family:inherit;letter-spacing:.04em;text-transform:uppercase;color:#7d8a96;margin:0 4px 5px}.sx-gl em{font-style:normal;font-weight:600;text-transform:none;color:#9aa6b0}'
    + '.sx-it,.sx-ck{display:flex;align-items:center;gap:6px;width:100%;padding:4px 6px;border:0;border-radius:7px;background:none;font-weight:500;font-size:13px;line-height:1.35;font-family:inherit;color:#33404a;cursor:pointer;text-align:left}'
    + '.sx-it span,.sx-ck span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sx-it small,.sx-ck small{color:#8a949d;font-size:11.5px;font-variant-numeric:tabular-nums}'
    + '.sx-it:hover,.sx-ck:hover{background:#f1f4f7}.sx-it.on{background:#12344a;color:#fff}.sx-it.on small{color:#cfe0ee}.sx-ck input{margin:0;accent-color:#12344a}'
    + '.sx-a{border:0;background:none;color:#1b64be;font-weight:600;font-size:12px;font-family:inherit;cursor:pointer;padding:2px 4px}.sx-more{display:block;margin:2px 0 0 4px}'
    + '.sx-q{width:100%;box-sizing:border-box;height:30px;margin:0 0 4px;padding:0 8px;border:1px solid #d6dde3;border-radius:7px;font-size:13px;font-family:inherit;background:#fff}'
    + '.sx-clear{width:100%}.sx-tg{display:block;width:100%;margin:0 0 4px;padding:3px 6px;border:1px dashed #c3ced8;border-radius:7px;background:#f7f9fb;color:#1b64be;font-weight:600;font-size:12px;font-family:inherit;cursor:pointer;text-align:left}.sx-tg:hover{background:#eef4fb}.sx-empty{padding:40px 16px;text-align:center;color:#7d8a96;font-size:14px}'
    + '.sx-kp{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:baseline;background:#fff;border:1px solid #e3e8ec;border-radius:12px;padding:10px 16px;margin:0 0 12px;font-size:13px;color:#5b6670}.sx-kp b{font-weight:800;font-size:19px;line-height:1;font-family:inherit;color:#12344a;margin-right:6px;font-variant-numeric:tabular-nums}'
    + '.sx-cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:0 0 14px}@media(min-width:1500px){.sx-cards{grid-template-columns:repeat(10,minmax(0,1fr))}}@media(max-width:640px){.sx-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.sx-cd{display:flex;flex-direction:column;gap:1px;text-align:left;background:#fff;border:1px solid #e3e8ec;border-top:3px solid var(--c);border-radius:10px;padding:7px 10px 8px;cursor:pointer;font-family:inherit;color:#33404a;min-width:0}'
    + '.sx-cd:hover{border-color:#b9c7d3;border-top-color:var(--c);background:#fbfcfd}.sx-cd .n{display:flex;align-items:center;gap:5px;font-weight:700;font-size:12.5px;line-height:1.3;font-family:inherit;white-space:nowrap;overflow:hidden}.sx-cd .n i{width:7px;height:7px;border-radius:50%;background:var(--c);flex:none}'
    + '.sx-cd .n span{overflow:hidden;text-overflow:ellipsis}.sx-cd .f{display:flex;gap:6px;font-size:11px;color:#7d8a96;white-space:nowrap;overflow:hidden;margin-top:2px}.sx-cd .f em{margin-left:auto;font-style:normal;color:#a86400}.sx-cd .f em.ok{color:#2e7d32}.sx-cd .v{font-weight:800;font-size:22px;line-height:1.15;font-family:inherit;color:#12344a;font-variant-numeric:tabular-nums}'
    + '.sx-cd .u{font-size:11px;color:#7d8a96;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.sx-two{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;margin:0 0 14px}@media(max-width:2100px){.sx-two{grid-template-columns:minmax(0,1fr)}}'
    + '.sx-card{background:#fff;border:1px solid #e3e8ec;border-radius:12px;padding:12px 14px;min-width:0}'
    + '.sx-h{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 8px;font-size:12.5px;color:#5b6670}.sx-h b{font-weight:700;font-size:15px;line-height:1.3;font-family:inherit;color:#12344a}.sx-h small{color:#8a949d}.sx-h .sp{flex:1}'
    + '.sx-h select{height:28px;border:1px solid #d6dde3;border-radius:7px;padding:0 6px;font-size:12.5px;font-family:inherit;background:#fff;color:#33404a}'
    + '.sx-tw{overflow-x:auto}.sx-pv{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}'
    + '.sx-pv th{font-weight:600;font-size:11.5px;line-height:1.25;font-family:inherit;color:#5b6670;text-align:right;padding:5px 6px;border-bottom:1px solid #dfe5ea;white-space:nowrap;vertical-align:bottom}.sx-pv th small{display:block;font-weight:500;color:#9aa6b0;font-size:10.5px}.sx-pv th i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:4px;vertical-align:1px}'
    + '.sx-pv th:first-child,.sx-pv td.g{text-align:left}.sx-pv td{text-align:right;padding:4px 6px;border-bottom:1px solid #eef1f4;white-space:nowrap;color:#26323c}.sx-pv td .z{color:#c3cbd3}.sx-pv td.n{color:#7d8a96}'
    + '.sx-pv td.g button{border:0;background:none;padding:0;font-weight:700;font-size:12.5px;font-family:inherit;color:#1b64be;cursor:pointer}.sx-pv td.g button:hover{text-decoration:underline}.sx-pv tr.tot td{font-weight:700;border-top:1px solid #cfd8e0;background:#f7f9fb}'
    + '.sx-hint{margin:6px 0 0;font-size:11.5px;color:#8a949d}'
    + '.sx-seg{display:inline-flex;border:1px solid #d6dde3;border-radius:7px;overflow:hidden}.sx-seg button{border:0;background:#fff;padding:4px 9px;font-weight:600;font-size:12px;font-family:inherit;color:#5b6670;cursor:pointer}.sx-seg button[aria-pressed="true"]{background:#12344a;color:#fff}'
    + '.sx-lg{display:inline-flex;align-items:center;gap:4px;cursor:pointer}.sx-lg input{margin:0;accent-color:#12344a}'
    + '.sx-pre{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.sx-pre button{border:1px solid #d6dde3;background:#fff;border-radius:999px;padding:3px 10px;font-weight:600;font-size:11.5px;font-family:inherit;color:#33404a;cursor:pointer}.sx-pre button[aria-pressed="true"]{background:#e8f1fb;border-color:#9cc3ea;color:#12344a}'
    + '.sx-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:#5b6670;margin-top:4px}.sx-leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px;vertical-align:-1px}.sx-leg .st{flex-basis:100%;color:#7d8a96}.sx-leg .st b{color:#12344a}.sx-leg .st em{font-style:normal;color:#a86400;font-weight:600}'
    /* зүүн самбар v2 */
    + '.sx-gl{gap:6px;justify-content:flex-start;margin:0 2px 6px;white-space:nowrap}.sx-gl>span{color:#4d5a66}.sx-gl em{font-size:11.5px;letter-spacing:0}'
    + '.sx-tg{display:inline-block;width:auto;margin:0 0 0 auto;padding:2px 6px;border:0;border-radius:6px;background:none;color:#1b64be;font-weight:600;font-size:11.5px;letter-spacing:0;text-transform:none;white-space:nowrap}.sx-tg:hover{background:#eef4fb}'
    + '.sx-hg{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}.sx-hg button{border:1px solid #d6dde3;border-radius:999px;padding:2px 9px;background:#fff;font-weight:600;font-size:11.5px;font-family:inherit;color:#5b6670;cursor:pointer}.sx-hg button small{margin-left:5px;font-weight:500;color:#9aa6b0}'
    + '.sx-hg button.full{background:#12344a;border-color:#12344a;color:#fff}.sx-hg button.full small{color:#b9cddd}.sx-hg button.part{background:#e8f1fb;border-color:#9cc3ea;color:#12344a}'
    + '.sx-q{padding-left:28px;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 fill=%27none%27 stroke=%27%238a949d%27 stroke-width=%272%27%3E%3Ccircle cx=%276%27 cy=%276%27 r=%274.5%27/%3E%3Cpath d=%27M9.5 9.5L13 13%27/%3E%3C/svg%3E") no-repeat 9px 50%;margin:0 0 6px}'
    + '.sx-ls{display:flex;flex-direction:column;gap:1px}'
    + '.sx-it,.sx-ck{box-sizing:border-box}.sx-ck{position:relative;gap:7px;padding:5px 8px 7px;font-size:12.5px}.sx-ck input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}'
    + '.sx-ck .bx{flex:none;position:relative;width:14px;height:14px;box-sizing:border-box;border:1.5px solid #b7c2cc;border-radius:4px;background:#fff}'
    + '.sx-ck.on .bx{background:#12344a;border-color:#12344a}.sx-ck.on .bx:after{content:"";position:absolute;left:3.5px;top:0.5px;width:3.5px;height:7px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}'
    + '.sx-ck input:focus-visible+.bx{outline:2px solid #1b64be;outline-offset:1px}'
    + '.sx-ck .sw{flex:none;width:10px;height:10px;border-radius:3px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}'
    + '.sx-ck span{color:#8a949d}.sx-ck.on span{color:#12344a;font-weight:600}.sx-ck.nil span,.sx-ck.nil small{opacity:.5}'
    + '.sx-ck em{position:absolute;left:29px;bottom:2px;height:2px;border-radius:2px;width:calc((100% - 37px) * var(--w));background:#e1e7ed}.sx-ck.on em{background:#b3c8db}'
    + '.sx-zg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}'
    + '.sx-zg button{display:flex;align-items:center;gap:6px;padding:5px 8px;border:1px solid #e3e8ec;border-radius:8px;background:#f6f8fa;font-family:inherit;font-size:12px;color:#9aa6b0;cursor:pointer;text-align:left;min-width:0}'
    + '.sx-zg button i{flex:none;width:9px;height:9px;border-radius:3px;background:var(--z);opacity:.3}.sx-zg button b{font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sx-zg button small{margin-left:auto;font-size:11px;font-variant-numeric:tabular-nums}'
    + '.sx-zg button.on{background:#fff;border-color:#cfd8e0;box-shadow:inset 3px 0 0 var(--z);color:#5b6670}.sx-zg button.on i{opacity:1}.sx-zg button.on b{color:#12344a}.sx-zg button:hover{border-color:#b9c7d3}.sx-zg button.unk{grid-column:1/-1}'
    /* хүснэгт v2 */
    + '.sx-h .sx-seg button{padding:5px 10px}.sx-h label{display:inline-flex;align-items:center;gap:6px}'
    + '.sx-pv{table-layout:fixed;min-width:900px;font-size:13px}.sx-pv col.cg{width:184px}.sx-pv col.cn{width:118px}'
    + '.sx-pv tr.fam th{font-weight:700;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--c);text-align:center;padding:2px 6px 5px;border-bottom:2px solid var(--c);vertical-align:bottom}.sx-pv tr.fam th:first-child,.sx-pv tr.fam th:last-child{border-bottom:0}'
    + '.sx-pv thead tr:not(.fam) th{color:#33404a;font-weight:700;font-size:12px;line-height:1.2;padding:7px 10px 6px;border-bottom:1px solid #cfd8e0;white-space:normal}.sx-pv thead th small{font-weight:500;font-size:10.5px;color:#9aa6b0;margin-top:1px}'
    + '.sx-pv td{padding:7px 10px;color:#1f2a33;border-bottom:1px solid #edf1f4}.sx-pv .sep{border-right:1px solid #e3e8ec}'
    + '.sx-pv td.g{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sx-pv td.g .sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;vertical-align:-1px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}'
    + '.sx-pv td.g button{max-width:calc(100% - 20px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}.sx-pv td.g button,.sx-pv td.g span{font-weight:700;font-size:13px;color:#12344a}.sx-pv td.g button:hover{color:#1b64be}.sx-pv td.g small{margin-left:7px;font-size:11.5px;color:#8a949d}'
    + '.sx-pv tbody tr:hover td{box-shadow:inset 0 1px 0 #c3d0dc,inset 0 -1px 0 #c3d0dc}.sx-pv tbody tr:hover td.g{background:#f4f8fb}'
    + '.sx-pv td.ns{color:#5b6670}.sx-pv .nb{display:inline-block;width:52px;height:6px;margin-right:8px;border-radius:3px;background:#eef1f4;vertical-align:1px;overflow:hidden;text-align:left}.sx-pv .nb em{display:block;height:100%;border-radius:3px;background:#9fb6ca}'
    + '.sx-pv tr.tot td{background:#f4f7fa;border-top:2px solid #cfd8e0;border-bottom:0;font-weight:700}.sx-pv tr.tot td.g span{color:#12344a}'
    + '@media(max-width:900px){.sx{grid-template-columns:minmax(0,1fr)}.sx-side{position:static;max-height:none}}';
  function ensureCss() { if (document.getElementById('sxCss')) return; const s = document.createElement('style'); s.id = 'sxCss'; s.textContent = CSS; document.head.appendChild(s); }

  window.SUMX = {
    scope, bySample, stats, attachZones, attachSeams, seamBase, ZONES,
    render(sideEl, topEl, ctx) { ensureCss(); side(sideEl, ctx); top(topEl, ctx); }
  };
})();
