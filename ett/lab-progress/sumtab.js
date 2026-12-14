/* RegaPro · Лаборатори · «Нэгдсэн хүснэгт» — эх Excel-ийн хуудас бүр нэг таб, багана нь эх файлын дарааллаар.
   Зүүн босоо самбар: хайлт, цооног, литологи, хатуулаг, өнгө (Хураангуй хүснэгттэй ижил загвар).
   Мөр: { d: эх мөрийн өгөгдөл (data JSON), h: цооног, l: литологи, r: хатуулаг R1–R7 } — ctx.load(k) буцаана. */
(function () {
  'use strict';
  const TABS = [['prep', 'Дээж бэлтгэл', 'Sample preparation'], ['dens', 'Нягт', 'Density'], ['mc', 'Чийгийн агууламж', 'Moisture content'], ['sg', 'Хувийн жин', 'Specific gravity'], ['bts', 'Суналтын бат бөх', 'Tensile strength (BTS)'], ['ucs', 'Нэг тэнхлэгийн шахалтын бат бөх', 'Uniaxial compressive strength (UCS)'], ['tri', 'Гурван тэнхлэгийн шахалтын бат бөх', 'Triaxial compressive strength'], ['dsh', 'Шилжилтийн бат бөх', 'Direct shear strength'], ['slk', 'Усанд задрах тэсвэр', 'Slake durability'], ['msn', 'Чийгэнд мэдрэмтгий байдал', 'Moisture sensitivity']];
  const FCOL = { prep: '#8a5cd1', dens: '#2a7fd4', mc: '#2a7fd4', sg: '#2a7fd4', bts: '#e07b24', ucs: '#e07b24', tri: '#e07b24', dsh: '#e07b24', slk: '#1f9e74', msn: '#1f9e74' };
  const GRP = [['prep', 1, 'Бэлтгэл', 'Preparation'], ['dens', 3, 'Физик шинж чанар', 'Physical properties'], ['bts', 4, 'Бат бөх', 'Strength'], ['slk', 2, 'Тэсвэртэй байдал', 'Durability']];
  const RCOL = { R1: '#e8f1fa', R2: '#c3daf0', R3: '#93bde3', R4: '#5f98cf', R5: '#3474b4', R6: '#1d5390', R7: '#0e3460' };
  const RS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'];
  const LC = { SS: '#f6e7a8', ST: '#cfd8b0', GV: '#f2c894', MS: '#b9c3cc', CO: '#3a3a3a', ZM: '#7c7468', CG: '#e8b27c', XT: '#d9c7a6', ZT: '#9a8f80', ZC: '#6d665c', TF: '#d8c3e8', EW: '#e3d3b5', WE: '#e8dcc6', BMS: '#8f9aa5', AND: '#c9a3a3', XM: '#a99f92', XS: '#cbbf9f', XC: '#5d5a55', CS: '#c8b9a6', BR: '#b7a7a0', FB: '#a3908a' };
  const TX = {
    mn: { search: 'Хайх', searchPh: 'Дээж, лаб дугаар …', rows: (n, m) => (n === m ? m + ' мөр' : n + ' / ' + m + ' мөр'), more: (n) => 'Цааш ' + n + ' мөр', load: 'Ачаалж байна…', err: 'Ачаалж чадсангүй: ', none: 'Мөр алга', pick: 'Цооног, литологи, хатуулгаас сонгоно уу', sortHint: 'баганын нэр дээр дарж эрэмбэлнэ', hole: 'Цооног', lith: 'Литологи', noLith: 'Литологигүй', hard: 'Хатуулаг', noHard: 'Тодорхойгүй', hardT: 'Хатуулгийн зэрэг — чулуулгийн дээжлэлтийн бүртгэлээс', color: 'Өнгө', cLith: 'Литологи', cHard: 'Хатуулаг', cNone: 'Үгүй', selAll: 'Бүгдийг сонгох', unsel: 'Бүгдийг болих', mor: (n) => '+' + n + ' бусад', less: 'Хураах', clear: 'Цэвэрлэх', RN: { R1: 'Туйлын бага', R2: 'Хэт бага', R3: 'Бага', R4: 'Дунд зэрэг', R5: 'Өндөр', R6: 'Хэт өндөр', R7: 'Дээд зэрэг' } },
    en: { search: 'Search', searchPh: 'Sample, lab no. …', rows: (n, m) => (n === m ? m + ' rows' : n + ' / ' + m + ' rows'), more: (n) => 'Show ' + n + ' more rows', load: 'Loading…', err: 'Could not load: ', none: 'No rows', pick: 'Select at least one hole, lithology and strength grade', sortHint: 'click a column name to sort', hole: 'Hole', lith: 'Lithology', noLith: 'No lithology', hard: 'Strength', noHard: 'Unknown', hardT: 'Strength grade — from the rock sample logging', color: 'Colour', cLith: 'Lithology', cHard: 'Strength', cNone: 'None', selAll: 'Select all', unsel: 'Unselect all', mor: (n) => '+' + n + ' more', less: 'Show less', clear: 'Clear', RN: { R1: 'Extremely low', R2: 'Very low', R3: 'Low', R4: 'Medium', R5: 'High', R6: 'Very high', R7: 'Extremely high' } }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fI = (n) => Number(n || 0).toLocaleString('en-US');
  const isSid = (k) => /^(sam_?id|sample_?id)$/i.test(k);
  const isLith = (k) => /^lith(ology)?$/i.test(k);
  const isHoleCol = (k) => /^(hole[ _]?id|dri+lhole_?id|drillhole)$/i.test(k);
  const isWho = (k) => /^(tested|checked|prepared)$/i.test(k);
  const lithKey = (l) => String(l || '').trim().toUpperCase().split(/[ ,;/]/)[0];
  const lithCol = (l) => LC[lithKey(l)] || (l ? '#d9dee3' : '');
  const mix = (hex, a) => 'rgb(' + [1, 3, 5].map((i) => Math.round(255 + (parseInt(hex.slice(i, i + 2), 16) - 255) * a)).join(',') + ')';
  const dark = (hex) => { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return r * 0.299 + g * 0.587 + b * 0.114 < 140; };
  function cellTxt(k, v) {
    if (v == null || v === '') return '';
    if (typeof v === 'number') {
      if (/date/i.test(k) && v > 1e11) return new Date(v).toISOString().slice(0, 10);
      const a = Math.abs(v); return a >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: 1 }) : String(+v.toFixed(a >= 100 ? 1 : a >= 10 ? 2 : 3));
    }
    return String(v);
  }
  // null = бүгд; Set = зөвхөн эдгээр (хоосон Set = юу ч биш)
  const ST = { k: 'prep', q: '', lim: 300, sort: null, holes: null, liths: null, hards: null, cm: 'lith', ui: { hMore: false, lMore: false }, cache: {}, stat: {} };
  const keyH = (r) => r.h || '', keyL = (r) => lithKey(r.l), keyR = (r) => r.r || '';
  function scope(rows, skip) {
    const q = ST.q.trim().toLowerCase();
    return rows.filter((r) => (skip === 'h' || !ST.holes || ST.holes.has(keyH(r)))
      && (skip === 'l' || !ST.liths || ST.liths.has(keyL(r)))
      && (skip === 'r' || !ST.hards || ST.hards.has(keyR(r)))
      && (!q || Object.keys(r.d).some((c) => String(r.d[c] == null ? '' : r.d[c]).toLowerCase().includes(q))));
  }
  const countBy = (rows, f) => { const m = new Map(); rows.forEach((r) => { const k = f(r); m.set(k, (m.get(k) || 0) + 1); }); return m; };

  function side(T, all, ctx) {
    const hc = countBy(scope(all, 'h'), keyH), lc = countBy(scope(all, 'l'), keyL), rc = countBy(scope(all, 'r'), keyR);
    const hAll = [...new Set(all.map(keyH))].filter(Boolean), lAll = [...new Set(all.map(keyL))], rAll = RS.filter((x) => all.some((r) => keyR(r) === x)).concat(all.some((r) => !keyR(r)) ? [''] : []);
    const on = (set, v) => !set || set.has(v);
    const byCnt = (m) => (a, b) => (m.get(b) || 0) - (m.get(a) || 0) || a.localeCompare(b, undefined, { numeric: true });
    const head = (label, n, of, key, tip) => '<div class="st-gl"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><span>' + esc(label) + '</span><em>' + n + ' / ' + of + '</em><button type="button" class="st-tg" data-all="' + key + '" data-v="' + (n === of ? 'none' : 'all') + '">' + esc(n === of ? T.unsel : T.selAll) + '</button></div>';
    const chk = (attr, val, label, n, isOn, max, sw, tip, sub) => '<label class="st-ck' + (isOn ? ' on' : '') + (n ? '' : ' nil') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '><input type="checkbox" ' + attr + '="' + esc(val) + '"' + (isOn ? ' checked' : '') + '><b class="bx"></b>'
      + (sw ? '<i class="sw" style="background:' + sw + '"></i>' : '') + '<span>' + esc(label) + (sub ? ' <u>' + esc(sub) + '</u>' : '') + '</span><small>' + fI(n || 0) + '</small><em style="--w:' + ((n || 0) / max).toFixed(3) + '"></em></label>';
    // цооног: бүлэг (WTSBH, OBH, ETSBH …) + жагсаалт
    const pre = (h) => String(h).split('_')[0];
    const gN = new Map(); hAll.forEach((h) => gN.set(pre(h), (gN.get(pre(h)) || 0) + 1));
    const gSt = (g) => { const hs = hAll.filter((h) => pre(h) === g), n = hs.filter((h) => on(ST.holes, h)).length; return n === hs.length ? 'full' : n ? 'part' : 'none'; };
    let hl = hAll.slice().sort(byCnt(hc)); const hMore = Math.max(0, hl.length - 8); if (!ST.ui.hMore) hl = hl.slice(0, 8);
    let ll = lAll.slice().sort((a, b) => (a === '') - (b === '') || byCnt(lc)(a, b)); const lMore = Math.max(0, ll.length - 8); if (!ST.ui.lMore) ll = ll.slice(0, 8);
    const hMax = Math.max(1, ...hc.values()), lMax = Math.max(1, ...lc.values()), rMax = Math.max(1, ...rc.values());
    const nH = ST.holes ? ST.holes.size : hAll.length, nL = ST.liths ? ST.liths.size : lAll.length, nR = ST.hards ? ST.hards.size : rAll.length;
    return '<div class="st-g"><div class="st-gl"><span>' + esc(T.search) + '</span></div><input type="search" class="st-q" placeholder="' + esc(T.searchPh) + '" value="' + esc(ST.q) + '"></div>'
      + '<div class="st-g">' + head(T.hole, nH, hAll.length, 'h')
      + ([...gN.keys()].length > 1 ? '<div class="st-hg">' + [...gN.entries()].sort((a, b) => b[1] - a[1]).map(([g, n]) => '<button type="button" data-hg="' + esc(g) + '" class="' + gSt(g) + '">' + esc(g) + '<small>' + n + '</small></button>').join('') + '</div>' : '')
      + '<div class="st-ls">' + hl.map((h) => chk('data-h', h, h, hc.get(h), on(ST.holes, h), hMax)).join('') + '</div>'
      + (hMore ? '<button type="button" class="st-a" data-more="h">' + esc(ST.ui.hMore ? T.less : T.mor(hMore)) + '</button>' : '') + '</div>'
      + '<div class="st-g">' + head(T.lith, nL, lAll.length, 'l')
      + '<div class="st-ls">' + ll.map((l) => chk('data-l', l, l || T.noLith, lc.get(l), on(ST.liths, l), lMax, lithCol(l) || '#eef1f4', l && ctx.lithName ? ctx.lithName(l) : '')).join('') + '</div>'
      + (lMore ? '<button type="button" class="st-a" data-more="l">' + esc(ST.ui.lMore ? T.less : T.mor(lMore)) + '</button>' : '') + '</div>'
      + '<div class="st-g">' + head(T.hard, nR, rAll.length, 'r', T.hardT)
      + '<div class="st-ls">' + rAll.map((x) => chk('data-r', x, x || T.noHard, rc.get(x), on(ST.hards, x), rMax, RCOL[x] || '#eef1f4', x ? x + ' · ' + T.RN[x] : '', x ? T.RN[x] : '')).join('') + '</div></div>'
      + '<div class="st-g"><div class="st-gl"><span>' + esc(T.color) + '</span></div><div class="st-seg">' + [['lith', T.cLith], ['hard', T.cHard], ['', T.cNone]].map(([v, l]) => '<button type="button" data-cm="' + v + '" aria-pressed="' + (ST.cm === v) + '">' + esc(l) + '</button>').join('') + '</div></div>'
      + '<button type="button" class="st-clear" data-clear>' + esc(T.clear) + '</button>';
  }

  function table(T, all, ctx) {
    const cols = []; const seen = new Set(); all.forEach((r) => { for (const k in r.d) if (!seen.has(k)) { seen.add(k); cols.push(k); } });
    let list = scope(all);
    if (ST.sort && cols.includes(ST.sort.c)) {
      const c = ST.sort.c, d = ST.sort.d;
      list = list.slice().sort((a, b) => { const x = a.d[c], y = b.d[c]; if (x == null || x === '') return 1; if (y == null || y === '') return -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * d; });
    }
    ST.view = { cols, list };
    const show = list.slice(0, ST.lim), sidCol = cols.find(isSid), rAfter = cols.find(isLith) || sidCol || cols[0];
    const cell = (c, r) => {
      const v = r.d[c], t = cellTxt(c, v);
      if (isLith(c) && t) { const cc = lithCol(t); return '<td class="lt"><span class="lc" style="background:' + cc + ';color:' + (dark(cc) ? '#fff' : '#1f2a33') + '">' + esc(t) + '</span></td>'; }
      if (/^(pass|fail)$/i.test(t)) return '<td class="pf"><span class="' + t.toLowerCase() + '">' + esc(t) + '</span></td>';
      const cls = (typeof v === 'number' && !/date/i.test(c) ? 'n' : '') + (c === sidCol ? ' sid' : '') + (isWho(c) ? ' who' : '') + (/date/i.test(c) ? ' dt' : '') + (isHoleCol(c) ? ' hl' : '');
      return '<td class="' + cls + '">' + (c === sidCol && t && ctx.onSample ? '<button type="button" class="st-sid" data-sid="' + esc(t) + '">' + esc(t) + '</button>' : t ? esc(t) : '<span class="z">–</span>') + '</td>';
    };
    const rCell = (r) => '<td class="rh">' + (r.r ? '<span class="rb" style="background:' + RCOL[r.r] + ';color:' + (dark(RCOL[r.r]) ? '#fff' : '#12344a') + '" title="' + esc(r.r + ' · ' + T.RN[r.r]) + '">' + r.r + '</span>' : '<span class="z">–</span>') + '</td>';
    let h = '<table class="st-t' + (ST.cm ? ' tint' : '') + '"><thead><tr><th class="ix">#</th>' + cols.map((c) => '<th data-c="' + esc(c) + '" class="' + (c === sidCol ? 'sid ' : '') + (ST.sort && ST.sort.c === c ? 's' + (ST.sort.d > 0 ? 'a' : 'd') : '') + '">' + esc(c) + '</th>' + (c === rAfter ? '<th class="rh" title="' + esc(T.hardT) + '">R</th>' : '')).join('') + '</tr></thead><tbody>';
    show.forEach((r, i) => {
      const col = ST.cm === 'hard' ? RCOL[r.r] || '' : ST.cm === 'lith' ? lithCol(r.l) : '';
      h += '<tr' + (col ? ' style="--l:' + col + ';--lt:' + mix(col, ST.cm === 'hard' ? 0.32 : dark(col) ? 0.13 : 0.3) + '"' : '') + '><td class="ix">' + (i + 1) + '</td>' + cols.map((c) => cell(c, r) + (c === rAfter ? rCell(r) : '')).join('') + '</tr>';
    });
    const empty = !list.length ? '<p class="st-msg">' + esc((ST.holes && !ST.holes.size) || (ST.liths && !ST.liths.size) || (ST.hards && !ST.hards.size) ? T.pick : T.none) + '</p>' : '';
    return '<div class="st-info"><b>' + esc(T.rows(fI(list.length), fI(all.length))) + '</b> · ' + esc(T.sortHint) + (ctx.tools ? '<span class="sp"></span>' + ctx.tools : '') + '</div>'
      + '<div class="st-tw">' + h + '</tbody></table></div>' + (list.length > ST.lim ? '<button type="button" class="st-more">' + esc(T.more(Math.min(300, list.length - ST.lim))) + '</button>' : '') + empty;
  }

  function render(el, ctx) {
    const T = TX[ctx.lang] || TX.mn, L = ctx.lang === 'en' ? 2 : 1;
    const cnt = (k) => (ctx.countOf ? ctx.countOf(k, ST.holes) : ctx.counts && ctx.counts[k]);
    const grp = '<div class="st-grp" aria-hidden="true">' + GRP.map(([k, n, mn, en]) => '<span style="grid-column:span ' + n + ';--c:' + FCOL[k] + '">' + esc(L === 2 ? en : mn) + '</span>').join('') + '</div>';
    const tabs = '<div class="st-tabs" role="tablist">' + TABS.map(([k, mn, en]) => { const n = cnt(k); return '<button type="button" role="tab" data-t="' + k + '" aria-selected="' + (ST.k === k) + '" style="--c:' + FCOL[k] + '">' + esc(L === 2 ? en : mn) + '<small>' + (n != null ? fI(n) : '') + '</small></button>'; }).join('') + '</div>';
    const all = ST.cache[ST.k];
    let body, aside;
    if (ST.stat[ST.k] === 'err') { body = '<p class="st-msg">' + esc(T.err + (ST.err || '')) + '</p>'; aside = ''; }
    else if (!all) { body = '<p class="st-msg">' + esc(T.load) + '</p>'; aside = ''; }
    else { aside = side(T, all, ctx); body = table(T, all, ctx); }
    el.innerHTML = '<div class="st-lay"><aside class="st-side">' + (aside || '<p class="st-msg">' + esc(T.load) + '</p>') + '</aside><div class="st-main">' + grp + tabs + '<div class="st-card" style="--c:' + FCOL[ST.k] + '">' + body + '</div></div></div>';
    const re = () => render(el, ctx);
    const toggle = (key, all2, val, isOn) => { const s = ST[key] ? new Set(ST[key]) : new Set(all2); if (isOn) s.add(val); else s.delete(val); ST[key] = s.size === all2.length ? null : s; ST.lim = 300; re(); };
    el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { if (ST.k === b.dataset.t) return; ST.k = b.dataset.t; ST.lim = 300; ST.sort = null; open(el, ctx); }));
    if (all) {
      const hAll = [...new Set(all.map(keyH))].filter(Boolean), lAll = [...new Set(all.map(keyL))], rAll = RS.filter((x) => all.some((r) => keyR(r) === x)).concat(all.some((r) => !keyR(r)) ? [''] : []);
      el.querySelectorAll('[data-h]').forEach((c) => c.addEventListener('change', () => toggle('holes', hAll, c.dataset.h, c.checked)));
      el.querySelectorAll('[data-l]').forEach((c) => c.addEventListener('change', () => toggle('liths', lAll, c.dataset.l, c.checked)));
      el.querySelectorAll('[data-r]').forEach((c) => c.addEventListener('change', () => toggle('hards', rAll, c.dataset.r, c.checked)));
      el.querySelectorAll('[data-hg]').forEach((b) => b.addEventListener('click', () => {
        const g = b.dataset.hg, hs = hAll.filter((h) => String(h).split('_')[0] === g), s = ST.holes ? new Set(ST.holes) : new Set(hAll);
        if (b.classList.contains('full')) hs.forEach((h) => s.delete(h)); else hs.forEach((h) => s.add(h));
        ST.holes = s.size === hAll.length ? null : s; ST.lim = 300; re();
      }));
      el.querySelectorAll('[data-all]').forEach((b) => b.addEventListener('click', () => { const k = { h: 'holes', l: 'liths', r: 'hards' }[b.dataset.all]; ST[k] = b.dataset.v === 'all' ? null : new Set(); ST.lim = 300; re(); }));
    }
    el.querySelectorAll('[data-more]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.more === 'h' ? 'hMore' : 'lMore'; ST.ui[k] = !ST.ui[k]; re(); }));
    el.querySelectorAll('[data-cm]').forEach((b) => b.addEventListener('click', () => { ST.cm = b.dataset.cm; re(); }));
    const cl = el.querySelector('[data-clear]'); if (cl) cl.addEventListener('click', () => { ST.holes = ST.liths = ST.hards = null; ST.q = ''; ST.lim = 300; re(); });
    const qi = el.querySelector('.st-q');
    if (qi) qi.addEventListener('input', () => { ST.q = qi.value; ST.lim = 300; const p = qi.selectionStart; re(); const n = el.querySelector('.st-q'); n.focus(); n.setSelectionRange(p, p); });
    el.querySelectorAll('th[data-c]').forEach((th) => th.addEventListener('click', () => { const c = th.dataset.c; ST.sort = ST.sort && ST.sort.c === c ? (ST.sort.d > 0 ? { c, d: -1 } : null) : { c, d: 1 }; re(); }));
    const mb = el.querySelector('.st-more'); if (mb) mb.addEventListener('click', () => { ST.lim += 300; re(); });
    el.querySelectorAll('.st-sid').forEach((b) => b.addEventListener('click', () => ctx.onSample(b.dataset.sid)));
    if (ctx.onRender) ctx.onRender(el, ST);
  }
  function open(el, ctx) {
    render(el, ctx);
    if (ST.cache[ST.k] || ST.stat[ST.k] === 'load') return;
    const k = ST.k; ST.stat[k] = 'load';
    ctx.load(k).then((rows) => { ST.cache[k] = rows; ST.stat[k] = 'ok'; if (ST.k === k) render(el, ctx); }, (e) => { ST.stat[k] = 'err'; ST.err = (e && e.message) || String(e); if (ST.k === k) render(el, ctx); });
  }
  const CSS = '.st-lay{display:grid;grid-template-columns:232px minmax(0,1fr);gap:18px;align-items:start}'
    + '.st-side{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto;background:#fff;border:1px solid #e3e8ec;border-radius:12px;padding:12px 10px}'
    + '.st-g{margin:0 0 14px}.st-gl{display:flex;align-items:center;gap:6px;white-space:nowrap;font-weight:700;font-size:11px;line-height:1.4;letter-spacing:.04em;text-transform:uppercase;color:#4d5a66;margin:0 2px 6px}.st-gl em{font-style:normal;font-weight:600;font-size:11.5px;letter-spacing:0;text-transform:none;color:#9aa6b0}'
    + '.st-tg{margin-left:auto;padding:2px 6px;border:0;border-radius:6px;background:none;color:#1b64be;font-weight:600;font-size:11.5px;font-family:inherit;letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer}.st-tg:hover{background:#eef4fb}'
    + '.st-q{width:100%;box-sizing:border-box;height:32px;padding:0 8px 0 28px;border:1px solid #d6dde3;border-radius:8px;font-size:13px;font-family:inherit;background:#fff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2714%27 height=%2714%27 fill=%27none%27 stroke=%27%238a949d%27 stroke-width=%272%27%3E%3Ccircle cx=%276%27 cy=%276%27 r=%274.5%27/%3E%3Cpath d=%27M9.5 9.5L13 13%27/%3E%3C/svg%3E") no-repeat 9px 50%}'
    + '.st-hg{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}.st-hg button{border:1px solid #d6dde3;border-radius:999px;padding:2px 9px;background:#fff;font-weight:600;font-size:11.5px;font-family:inherit;color:#5b6670;cursor:pointer}.st-hg button small{margin-left:5px;font-weight:500;color:#9aa6b0}.st-hg button.full{background:#12344a;border-color:#12344a;color:#fff}.st-hg button.full small{color:#b9cddd}.st-hg button.part{background:#e8f1fb;border-color:#9cc3ea;color:#12344a}'
    + '.st-ls{display:flex;flex-direction:column;gap:1px}'
    + '.st-ck{position:relative;display:flex;align-items:center;gap:7px;box-sizing:border-box;width:100%;padding:5px 8px 7px;border-radius:7px;font-weight:500;font-size:12.5px;line-height:1.35;color:#33404a;cursor:pointer}.st-ck:hover{background:#f1f4f7}'
    + '.st-ck input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}'
    + '.st-ck .bx{flex:none;position:relative;width:14px;height:14px;box-sizing:border-box;border:1.5px solid #b7c2cc;border-radius:4px;background:#fff}.st-ck.on .bx{background:#12344a;border-color:#12344a}.st-ck.on .bx:after{content:"";position:absolute;left:3.5px;top:0.5px;width:3.5px;height:7px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}.st-ck input:focus-visible+.bx{outline:2px solid #1b64be;outline-offset:1px}'
    + '.st-ck .sw{flex:none;width:10px;height:10px;border-radius:3px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}'
    + '.st-ck span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#8a949d}.st-ck span u{text-decoration:none;font-weight:500;font-size:11.5px;color:#9aa6b0}.st-ck.on span{color:#12344a;font-weight:600}.st-ck small{color:#8a949d;font-size:11.5px;font-variant-numeric:tabular-nums}.st-ck.nil span,.st-ck.nil small{opacity:.5}'
    + '.st-ck em{position:absolute;left:29px;bottom:2px;height:2px;border-radius:2px;width:calc((100% - 37px) * var(--w));background:#e1e7ed}.st-ck.on em{background:#b3c8db}'
    + '.st-a{display:block;margin:2px 0 0 4px;border:0;background:none;color:#1b64be;font-weight:600;font-size:12px;font-family:inherit;cursor:pointer;padding:2px 4px}'
    + '.st-seg{display:flex}.st-seg button{flex:1;border:1px solid #d6dde3;background:#fff;padding:5px 4px;font-weight:600;font-size:12px;font-family:inherit;color:#5b6670;cursor:pointer;margin-left:-1px}.st-seg button:first-child{border-radius:7px 0 0 7px;margin-left:0}.st-seg button:last-child{border-radius:0 7px 7px 0}.st-seg button[aria-pressed="true"]{background:#12344a;border-color:#12344a;color:#fff;position:relative}'
    + '.st-clear{width:100%;border:1px solid #cfd8e0;background:#fff;border-radius:8px;padding:6px 10px;font-weight:600;font-size:12.5px;font-family:inherit;color:#33404a;cursor:pointer}.st-clear:hover{background:#f4f7fa}'
    + '.st-grp{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px;margin:0 0 5px}.st-grp span{font-weight:700;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--c);text-align:center;padding:0 4px 4px;border-bottom:2px solid var(--c);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.st-tabs{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px;margin:0;padding:0}'
    + '.st-tabs button{position:relative;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;row-gap:1px;min-width:0;text-align:center;line-height:1.25;border:1px solid #e3e8ec;border-bottom:0;background:#f6f8fa;padding:7px 3px 6px;border-radius:9px 9px 0 0;font-weight:600;font-size:12px;font-family:inherit;color:#5b6670;cursor:pointer;box-shadow:inset 0 4px 0 var(--c)}'
    + '.st-tabs button small{flex-basis:100%;font-weight:500;font-size:11px;color:#9aa6b0}.st-tabs button:hover{background:#fff;color:#12344a}'
    + '.st-tabs button[aria-selected="true"]{background:#fff;color:#12344a;border-color:#dfe5ea;margin-bottom:-1px;padding-bottom:7px;z-index:1}.st-tabs button[aria-selected="true"] small{color:var(--c);font-weight:700}'
    + '.st-card{background:#fff;border:1px solid #dfe5ea;border-radius:0 0 12px 12px;padding:10px 12px 12px}'
    + '.st-info{display:flex;align-items:center;gap:8px;margin:0 2px 8px;font-size:12px;color:#7d8a96}.st-info b{color:#12344a}.st-info .sp{flex:1}'
    + '.st-tw{overflow:auto;max-height:calc(100vh - 210px);border:1px solid #e3e8ec;border-radius:10px}'
    + '.st-t{border-collapse:separate;border-spacing:0;font-size:12.5px;font-variant-numeric:tabular-nums;min-width:100%}'
    + '.st-t th{position:sticky;top:0;z-index:2;background:#f4f7fa;color:#33404a;font-weight:700;font-size:11.5px;text-align:left;padding:8px 10px 7px;border-bottom:2px solid var(--c);white-space:nowrap;cursor:pointer;user-select:none}'
    + '.st-t th.sa:after{content:" ▲";font-size:9px;color:var(--c)}.st-t th.sd:after{content:" ▼";font-size:9px;color:var(--c)}.st-t th:hover{background:#e9eef2}'
    + '.st-t td{padding:4px 10px;border-bottom:1px solid #edf1f4;white-space:nowrap;color:#1f2a33;height:21px}'
    + '.st-t.tint tbody tr td{background:var(--lt,transparent)}.st-t tbody tr:hover td{box-shadow:inset 0 1px 0 #9fb3c4,inset 0 -1px 0 #9fb3c4}'
    + '.st-t td.n{text-align:right}.st-t td.dt{color:#4d5a66}.st-t td.who{color:#7d8a96;font-size:12px}.st-t td.hl{font-weight:600;color:#33404a}.st-t td .z{color:#c3cbd3}'
    + '.st-t .ix{position:sticky;left:0;z-index:1;box-sizing:border-box;width:50px;min-width:50px;max-width:50px;background:#fafbfc;color:#9aa6b0;text-align:right;font-size:11px;box-shadow:inset 4px 0 0 var(--l,transparent);padding-left:12px}.st-t th.ix{z-index:3;background:#eef2f5;cursor:default;box-shadow:none}.st-t.tint tbody tr td.ix{background:#fafbfc}'
    + '.st-t th.sid,.st-t td.sid{position:sticky;left:50px;z-index:1}.st-t th.sid{z-index:3}.st-t td.sid{background:#fff;box-shadow:inset -1px 0 0 #e3e8ec}.st-t.tint tbody tr td.sid{background:var(--lt,#fff)}'
    + '.st-t th.rh,.st-t td.rh{text-align:center;padding-left:6px;padding-right:6px}.st-t .rb{display:inline-block;min-width:24px;padding:1px 5px;border-radius:5px;font-weight:700;font-size:11px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.1)}'
    + '.st-t td.lt{padding-top:3px;padding-bottom:3px}.st-t .lc{display:inline-block;min-width:30px;padding:1px 7px;border-radius:5px;font-weight:700;font-size:11.5px;text-align:center;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}'
    + '.st-t td.pf span{display:inline-block;padding:1px 7px;border-radius:5px;font-weight:700;font-size:11px;text-transform:uppercase;letter-spacing:.02em}.st-t td.pf .pass{background:#e3f4e6;color:#1e7b34}.st-t td.pf .fail{background:#fde7e5;color:#b3261e}'
    + '.st-sid{border:0;background:none;padding:0;font:inherit;color:#1b64be;font-weight:700;cursor:pointer}.st-sid:hover{text-decoration:underline}'
    + '.st-more{display:block;margin:10px auto 0;border:1px solid #cfd8e0;background:#fff;border-radius:8px;padding:6px 14px;font-weight:600;font-size:12.5px;font-family:inherit;color:#1b64be;cursor:pointer}'
    + '.st-msg{padding:30px 10px;text-align:center;color:#7d8a96;font-size:13.5px;margin:0}'
    + '@media(max-width:1100px){.st-tabs{grid-template-columns:repeat(5,minmax(0,1fr))}.st-grp{display:none}}'
    + '@media(max-width:900px){.st-lay{grid-template-columns:minmax(0,1fr)}.st-side{position:static;max-height:none}}';
  function ensureCss() { let s = document.getElementById('stCss'); if (!s) { s = document.createElement('style'); s.id = 'stCss'; document.head.appendChild(s); } s.textContent = CSS; }
  window.SUMTAB = { TABS, FCOL, state: ST, open(el, ctx) { ensureCss(); open(el, ctx); }, render };
})();
