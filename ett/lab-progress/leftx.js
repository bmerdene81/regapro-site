/* RegaPro · ЭТТ · Лаборатори · «Үлдсэн дээж» (2026-12-22)
   Захиалгын хуудасны дээж − Нэгдсэн хүснэгт (үр дүн) − Дээжийн бүртгэл (лабд хүлээн авсан) → юу үлдсэнийг дараагийн алхмаар нь 5 бүлэгт хуваана:
     away  — үр дүн ч, бүртгэл ч алга        wait — бүртгэгдсэн, туршилт эхлээгүй     part — зарим туршилт үлдсэн
     q     — лабын асуулга ЭТТ-ийн хариу хүлээж буй     no — лаб «Testing = No» (боломжгүй) гэсэн
   Дээж бэлтгэл (prep) тооцохгүй. ЭТТ-ийн хариугаар болиулсан/сольсон туршилтыг үлдэгдлээс хасна (сольсныг нэмнэ).
   ctx: { wo, si, sum() → мөрүүд | null, sumState() → {st,err}, siErr, resp: Map sid→{last:{dec,tests}}, waiting(x), today, lang, holeRank(a,b), loadLib, saveBlob, href(sid), lith(code) } */
(function () {
  'use strict';
  const TK = ['mc', 'dens', 'sg', 'bts', 'ucs', 'tri', 'dsh', 'slk', 'msn'], GK = ['away', 'wait', 'part', 'q', 'no'], OLD = 90, PAGE = 10;
  const I18N = {
    mn: {
      ts: { mc: 'Чийг', dens: 'Нягт', sg: 'Хувийн жин', bts: 'Суналт б.б.', ucs: 'Нэг тэнх. б.б.', tri: 'Гурван тэнх. б.б.', dsh: 'Шилжилт б.б.', slk: 'У. задрах тэсвэр', msn: 'Ч. мэдрэмтгий' },
      tf: { mc: 'Чийгийн агууламж', dens: 'Нягт', sg: 'Хувийн жин', bts: 'Суналтын бат бөх', ucs: 'Нэг тэнхлэгийн шахалтын бат бөх', tri: 'Гурван тэнхлэгийн шахалтын бат бөх', dsh: 'Шилжилтийн бат бөх', slk: 'Усанд задрах тэсвэр', msn: 'Чийгэнд мэдрэмтгий байдал' },
      g: { away: 'Лабд бүртгэгдээгүй', wait: 'Туршилт эхлээгүй', part: 'Туршилт дутуу', q: 'ЭТТ хариу хүлээж буй', no: 'Лаб боломжгүй гэсэн', all: 'Бүх үлдсэн дээж' },
      gs: { away: 'Бүртгэгдээгүй', wait: 'Эхлээгүй', part: 'Дутуу', q: 'ЭТТ хариу', no: 'Лаб боломжгүй гэсэн' },
      gd: { away: 'Үр дүн ч, бүртгэл ч алга', wait: 'Лабд бүртгэгдсэн. Хамгийн удаан нь {0} хоног', wait0: 'Лабд бүртгэгдсэн', part: 'Зарим туршилт хийгдсэн, үлдсэн нь бий', q: 'Лаб асуулт тавьсан', no: '{0}-д нь чийг, нягт, хувийн жин үлдсэн', no0: 'Лаб туршилт хийх боломжгүй гэж бичсэн' },
      gw: { away: 'Дээжийг лабд хүргэх', wait: 'Лаб эхлүүлэх', part: 'Лаб гүйцээх', q: 'ЭТТ хариулах', no: 'ЭТТ шийдэх' },
      load: 'Нэгдсэн хүснэгтийг ачаалж байна…', err: 'Нэгдсэн хүснэгт ачаалагдсангүй: {0}', errSi: 'Дээжийн бүртгэл ачаалагдсангүй: {0}. Бүртгэлгүйгээр үлдэгдлийг зөв бодох боломжгүй.',
      ttl: 'Үлдсэн дээж: {0}', sub: 'туршилт захиалсан {0} дээжээс {1} нь ({2}%) дууссан', done: 'Дууссан {0}', src: 'Захиалгын хуудас, Нэгдсэн хүснэгт, Дээжийн бүртгэлийг дээжийн дугаараар тулгасан. Дээж бэлтгэлийг тооцоогүй. ЭТТ-ийн хариугаар шийдэгдсэн {0} дээжийн туршилтыг хассан.',
      att: 'Анхаарах зүйл', attSub: 'өгөгдлөөс өөрөө илрүүлнэ', see: 'Харах',
      aSkip: ['Алгасагдсан байж магадгүй: {0}', '. Ижил цооногийн {1} м хүртэлх захиалсан дээж бүртгэгдсэн, харин {2} бүртгэлгүй.'], this: 'энэ нь', these: 'эдгээр нь',
      aRun: ['{0}: {1} дээж', ' ({2} … {3}, {4}–{5} м) бүртгэгдээгүй. Бүртгэл {6}-нд {7} м дээр зогссон.'],
      aOld: ['{0}: {1} дээж ' + OLD + ' хоногоос удаан', ' эхлээгүй. Хамгийн удаан нь {2} хоног.{3}'], aTri: ' {0} нь гурван тэнхлэг.',
      aNoReg: ['{0}: {1} дээж', ' үлдсэн. Энэ цооног Дээжийн бүртгэлд байхгүй (бүртгэл {2}-нөөс эхэлсэн). Үр дүн нь дутуу орсон байж магадгүй.'],
      aPhys: ['{0} дээжид чийг, нягт, хувийн жин үлдсэн', '. Лаб бат бөхийн туршилт боломжгүй гэсэн ч эдгээрийг хагарсан хэсгээр хийх боломжтой эсэхийг тодруулна.'],
      hole: 'Цооногоор', holeSub: 'дарж шүүнэ', tests: 'Үлдсэн туршилт: {0}', testsSub: 'төрлөөр, дарж шүүнэ', cnt: '{0} дээж', cntT: '{0} туршилт', by: 'Бүлэглэх', b: { hole: 'Цооногоор', test: 'Туршилтаар', lith: 'Литологиор', age: 'Хүлээсэн хугацаагаар' },
      find: 'Дээж, лабын № хайх', xlsA: 'Лабд хүргэх жагсаалт (Excel)', xls: 'Excel татах', clr: 'Шүүлтүүр арилгах', none: 'Тохирох дээж алга.', all0: 'Үлдсэн дээж алга. Бүх захиалсан туршилт дууссан.',
      cS: 'Дээж', cZ: 'Гүн, м', cL: 'Урт', cLi: 'Лит.', cT: 'Захиалсан туршилт', cN: 'Тэмдэглэл', cA: 'Лабд ирснээс', d: '{0} хоног', cm: 'см', m: 'м', skip: 'Алгасагдсан?', noReg: 'Бүртгэлгүй', lgD: 'хийгдсэн', lgL: 'үлдсэн', lgS: 'ЭТТ хариугаар сольсон',
      more: 'Бусад {0} дээжийг харуулах', less: 'Хураах', run: 'Бүртгэл зогссон гүнээс доош {0} дээж · {1}–{2} м', other: 'бусад', ageB: ['30 хүртэл хоног', '31–90 хоног', '91–150 хоног', '150-аас дээш хоног', 'Бүртгэлгүй'],
      x: { sheet: 'Үлдсэн дээж', no: '№', hole: 'Цооног', sid: 'Дээжийн дугаар', lab: 'Лаб №', a: 'Эхлэх, м', b: 'Төгсөх, м', l: 'Урт, см', li: 'Литологи', g: 'Бүлэг', nx: 'Дараагийн алхам', dt: 'Лабд бүртгэсэн', age: 'Хоног', nt: 'Лабын тэмдэглэл', dl: 'Хүргэсэн огноо', rm: 'Тайлбар', key: '● үлдсэн, ✓ хийгдсэн', cnt: 'Нийт {0} дээж, {1} туршилт үлдсэн · {2}' }, xErr: 'Excel үүсгэж чадсангүй: {0}',
      tip: { g: 'Дарвал доорх жагсаалт энэ бүлгээр шүүгдэнэ. Дахин дарвал бүх бүлэг гарна.', h: 'Дарвал энэ цооногоор шүүнэ. Дахин дарвал болино.', t: 'Дарвал энэ туршилт үлдсэн дээжийг шүүнэ. Дахин дарвал болино.' }
    },
    en: {
      ts: { mc: 'Moisture', dens: 'Density', sg: 'SG', bts: 'BTS', ucs: 'UCS', tri: 'Triaxial', dsh: 'Shear', slk: 'Slake', msn: 'M. sensitivity' },
      tf: { mc: 'Moisture content', dens: 'Density', sg: 'Specific gravity', bts: 'Tensile strength (BTS)', ucs: 'Uniaxial compressive strength (UCS)', tri: 'Triaxial compressive strength', dsh: 'Direct shear strength', slk: 'Slake durability', msn: 'Moisture sensitivity' },
      g: { away: 'Not registered at the lab', wait: 'Testing not started', part: 'Tests incomplete', q: 'Awaiting ETT reply', no: 'Lab says not possible', all: 'All remaining samples' },
      gs: { away: 'Not registered', wait: 'Not started', part: 'Incomplete', q: 'ETT reply', no: 'Lab says not possible' },
      gd: { away: 'No result and no register entry', wait: 'Registered at the lab. Longest wait {0} days', wait0: 'Registered at the lab', part: 'Some tests done, some remaining', q: 'The lab asked a question', no: '{0} still need moisture, density or SG', no0: 'The lab wrote that the test is not possible' },
      gw: { away: 'Deliver to the lab', wait: 'Lab to start', part: 'Lab to finish', q: 'ETT to reply', no: 'ETT to decide' },
      load: 'Loading the summary table…', err: 'The summary table did not load: {0}', errSi: 'The sample register did not load: {0}. Without it the remaining samples cannot be worked out.',
      ttl: 'Remaining samples: {0}', sub: '{1} of {0} samples with ordered tests are finished ({2}%)', done: 'Finished {0}', src: 'Work orders, the summary table and the sample register are matched by sample number. Sample preparation is not counted. Tests settled by an ETT reply were removed for {0} samples.',
      att: 'Needs attention', attSub: 'found automatically in the data', see: 'Show',
      aSkip: ['Possibly skipped: {0}', '. Ordered samples from the same hole are registered down to {1} m, but {2} not.'], this: 'this one is', these: 'these are',
      aRun: ['{0}: {1} samples', ' ({2} … {3}, {4}–{5} m) are not registered. The register stopped on {6} at {7} m.'],
      aOld: ['{0}: {1} samples not started for over ' + OLD + ' days', '. The longest wait is {2} days.{3}'], aTri: ' {0} are triaxial.',
      aNoReg: ['{0}: {1} samples', ' remain. This hole is not in the sample register (which starts on {2}). Its results may be incomplete.'],
      aPhys: ['{0} samples still need moisture, density or SG', '. The lab says the strength test is not possible, but ask whether these can be done on broken pieces.'],
      hole: 'By hole', holeSub: 'click to filter', tests: 'Remaining tests: {0}', testsSub: 'by type, click to filter', cnt: '{0} samples', cntT: '{0} tests', by: 'Group by', b: { hole: 'Hole', test: 'Test', lith: 'Lithology', age: 'Waiting time' },
      find: 'Search sample, lab no.', xlsA: 'Delivery list (Excel)', xls: 'Download Excel', clr: 'Clear filters', none: 'No matching samples.', all0: 'No samples remain. All ordered tests are finished.',
      cS: 'Sample', cZ: 'Depth, m', cL: 'Length', cLi: 'Lith.', cT: 'Ordered tests', cN: 'Note', cA: 'At the lab for', d: '{0} days', cm: 'cm', m: 'm', skip: 'Skipped?', noReg: 'Not registered', lgD: 'done', lgL: 'remaining', lgS: 'replaced by ETT reply',
      more: 'Show {0} more samples', less: 'Show fewer', run: '{0} samples below the last registered depth · {1}–{2} m', other: 'other', ageB: ['Up to 30 days', '31–90 days', '91–150 days', 'Over 150 days', 'Not registered'],
      x: { sheet: 'Remaining samples', no: 'No.', hole: 'Hole', sid: 'Sample ID', lab: 'Lab no.', a: 'From, m', b: 'To, m', l: 'Length, cm', li: 'Lithology', g: 'Group', nx: 'Next step', dt: 'Registered', age: 'Days', nt: 'Lab note', dl: 'Delivered on', rm: 'Remarks', key: '● remaining, ✓ done', cnt: '{0} samples, {1} tests remaining · {2}' }, xErr: 'Could not create the Excel file: {0}',
      tip: { g: 'Click to filter the list by this group. Click again to show all groups.', h: 'Click to filter by this hole. Click again to clear.', t: 'Click to show samples still needing this test. Click again to clear.' }
    }
  };
  const S = { g: 'away', hole: '', test: '', by: 'hole', q: '', ids: null, open: new Set() };
  let C = null, BOX = null, L = I18N.mn, DATA = null, SIG = '';
  const fmt = (s, ...a) => String(s).replace(/\{(\d)\}/g, (m, i) => (a[i] == null ? '' : a[i]));
  const N = (n) => Number(n).toLocaleString('en-US');
  const el = (tag, cls, par, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; if (par) par.appendChild(n); return n; };
  const btn = (cls, par, txt) => { const b = el('button', cls, par, txt); b.type = 'button'; return b; };
  const dep = (v) => (v == null ? '' : Number(v).toFixed(2).replace(/0$/, '').replace(/\.0$/, ''));
  const isNum = (v) => typeof v === 'number' && isFinite(v);

  /* Дээжийн түлхүүр: WTSBH_25241-GT-006 = WTSBH_25241-006 = 25241_006; дубликат (_D) тусдаа */
  function key(s) {
    s = String(s || '').trim().toUpperCase().replace(/\s+/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    const m = /(\d{5})[-_](?:GT[-_])?(\d{1,4})([A-Z]?)(_D.*)?$/.exec(s); return m ? m[1] + '_' + (+m[2]) + (m[3] || '') + (m[4] ? '_D' : '') : s;
  }
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

  /* ---------- тооцоо ---------- */
  function build(rows) {
    const R = new Map(), I = new Map(), P = new Map(), regMax = new Map(), regHole = new Set(); let reg0 = '';
    rows.forEach((r) => { const add = (k) => { if (!R.has(k)) R.set(k, new Set()); R.get(k).add(r.k); }, k = key(r.sid), l = key(r.lab); add(k); if (l !== k && /^\d{5}_\d+/.test(l)) add(l); });
    C.si.forEach((x) => { const k = key(x.sid), p = I.get(k); if (!p || x.flag || !p.flag) I.set(k, x); if (x.date && (!reg0 || x.date < reg0)) reg0 = x.date; });
    C.resp.forEach((v, sid) => { if (v && v.last) P.set(key(sid), v.last); });
    let settled = 0;
    const all = C.wo.map((w) => {
      const k = key(w.sid), done = R.get(k) || new Set(), reg = I.get(k) || null, a = P.get(k), sw = [];
      let need = TK.filter((t) => w.o[t]);
      if (reg && reg.flag && a && a.dec && !C.waiting(reg) && ['closed', 'skip', 'substitute'].includes(a.dec)) {   // асуусан туршилт дахин хийгдэхгүй
        const asked = /^tri/.test(reg.qt) ? 'tri' : reg.qt === 'dsh' ? 'dsh' : ''; const n0 = need.filter((t) => !done.has(t)).length;
        if (asked && !done.has(asked)) need = need.filter((t) => t !== asked);
        if (a.dec === 'substitute') a.tests.forEach((t) => { if (TK.includes(t) && !need.includes(t)) { need.push(t); sw.push(t); } });
        if (need.filter((t) => !done.has(t)).length !== n0 || sw.length) settled++;
      }
      const had = TK.some((t) => w.o[t]); if (!had) return null;
      const left = need.filter((t) => !done.has(t));
      const g = !left.length ? 'done' : reg && reg.flag && C.waiting(reg) ? 'q' : reg && reg.no ? 'no' : left.length < need.length ? 'part' : reg ? 'wait' : 'away';
      if (reg) { regHole.add(w.hole); const p = regMax.get(w.hole); if (isNum(w.from) && (!p || w.from > p.z)) regMax.set(w.hole, { z: w.from, dt: reg.date }); }
      return { sid: w.sid, hole: w.hole, from: w.from, to: w.to, cm: isNum(w.thk) ? Math.round(w.thk * 100) : isNum(w.from) && isNum(w.to) ? Math.round((w.to - w.from) * 100) : null, lith: String(w.lith || '–').toUpperCase(), need, left, sw, g, reg, lab: reg ? reg.lab : '', dt: reg ? reg.date : '', age: reg && reg.date ? Math.max(0, days(reg.date, C.today)) : null, note: reg ? reg.note : '' };
    }).filter(Boolean);
    const X = all.filter((x) => x.g !== 'done');
    X.forEach((x) => { const m = regMax.get(x.hole); x.skip = x.g === 'away' && !!m && isNum(x.from) && x.from < m.z; });
    return { all, X, regMax, regHole, reg0, settled, holes: [...new Set(X.map((x) => x.hole))] };
  }
  function alerts() {
    const A = [], D = DATA, short = (s) => String(s).replace(/^.*-(GT-)/, '$1'), by = (f) => { const m = new Map(); D.X.filter(f).forEach((x) => { if (!m.has(x.hole)) m.set(x.hole, []); m.get(x.hole).push(x); }); return [...m.entries()].sort((a, b) => b[1].length - a[1].length); };
    const go = (g, hole, xs) => ({ g, hole, ids: xs ? new Set(xs.map((x) => x.sid)) : null });
    by((x) => x.skip).slice(0, 2).forEach(([h, xs]) => { const m = D.regMax.get(h); A.push([L.aSkip, [xs.length <= 3 ? xs.map((x) => x.sid).join(', ') : h + ' · ' + fmt(L.cnt, xs.length), Math.floor(m.z), xs.length === 1 ? L.this : L.these], go('away', h, xs)]); });
    by((x) => x.g === 'away' && !x.skip && D.regHole.has(x.hole)).slice(0, 2).forEach(([h, xs]) => { const s = xs.slice().sort((a, b) => a.from - b.from), m = D.regMax.get(h), z = s[s.length - 1]; A.push([L.aRun, [h, xs.length, short(s[0].sid), short(z.sid), s[0].from.toFixed(1), z.to.toFixed(1), m.dt, Math.floor(m.z)], go('away', h, xs)]); });
    by((x) => x.g === 'wait' && x.age > OLD).slice(0, 2).forEach(([h, xs]) => { const tr = xs.filter((x) => x.left.includes('tri')).length; A.push([L.aOld, [h, xs.length, Math.max(...xs.map((x) => x.age)), tr ? fmt(L.aTri, tr) : ''], go('wait', h, xs)]); });
    by((x) => !D.regHole.has(x.hole)).filter((e) => e[1].length >= 10).slice(0, 2).forEach(([h, xs]) => A.push([L.aNoReg, [h, xs.length, D.reg0], go('', h, null)]));
    const ph = D.X.filter((x) => x.g === 'no' && ['mc', 'dens', 'sg'].some((t) => x.left.includes(t))); if (ph.length) A.push([L.aPhys, [ph.length], go('no', '', ph)]);
    return A;
  }
  const pass = (x, no) => (no === 'hole' || !S.hole || x.hole === S.hole) && (no === 'test' || !S.test || x.left.includes(S.test));
  function listed() {
    const q = S.q.trim().toLowerCase();
    return DATA.X.filter((x) => (!S.g || x.g === S.g) && pass(x) && (!S.ids || S.ids.has(x.sid)) && (!q || (x.sid + ' ' + x.lab + ' ' + x.note).toLowerCase().includes(q)));
  }

  /* ---------- зураглал ---------- */
  function draw() {
    const D = DATA; BOX.innerHTML = '';
    if (!D.X.length) { el('div', 'card empty', BOX, L.all0); return; }
    top(el('section', 'card', BOX)); att(BOX);
    const two = el('div', 'lx-two', BOX); byHole(el('section', 'card', two)); byTest(el('section', 'card', two));
    list(el('section', 'card', BOX));
  }
  const h2 = (c, t, s) => { const h = el('h2', 'lx-h', c, t); if (s) el('span', 'lx-sub', h, ' · ' + s); return h; };
  function redraw(focus) { const y = window.scrollY; draw(); window.scrollTo(0, y); if (focus) { const n = BOX.querySelector(focus); if (n) n.focus({ preventScroll: true }); } }
  function pickG(g) { S.g = S.g === g ? '' : g; S.ids = null; S.open.clear(); redraw('[data-g="' + g + '"]'); }
  function top(c) {
    const D = DATA, base = D.all.filter((x) => (!S.hole || x.hole === S.hole)), cnt = {}; base.forEach((x) => { if (x.g === 'done' || pass(x)) cnt[x.g] = (cnt[x.g] || 0) + 1; });
    const done = cnt.done || 0, rem = GK.reduce((s, g) => s + (cnt[g] || 0), 0), tot = base.length;
    h2(c, fmt(L.ttl, N(rem)) + (S.hole ? ' · ' + S.hole : ''), S.test ? L.tf[S.test] : fmt(L.sub, N(tot), N(done), tot ? Math.floor(done / tot * 100) : 0));
    const f = el('div', 'lx-flow', c); f.setAttribute('aria-hidden', 'true'); const W = (S.test ? rem : tot) || 1;
    (S.test ? [] : ['done']).concat(['part', 'wait', 'away', 'q', 'no']).forEach((g) => { const n = cnt[g] || 0; if (!n) return; const tx = g === 'done' ? fmt(L.done, N(n)) : N(n); el('i', 'lx-' + g, f, n / W * f.clientWidth > tx.length * 7.5 + 4 ? tx : '').style.flexGrow = n; });
    const gr = el('div', 'lx-gs', c);
    GK.forEach((g) => {
      const xs = D.X.filter((x) => x.g === g && pass(x)), b = btn('lx-g', gr); b.dataset.g = g; b.title = L.tip.g; b.setAttribute('aria-pressed', String(S.g === g)); b.addEventListener('click', () => pickG(g));
      const k = el('span', 'lx-k', b); el('i', 'lx-' + g, k); k.appendChild(document.createTextNode(L.g[g])); el('b', '', b, N(xs.length));
      const mx = Math.max(0, ...xs.map((x) => x.age || 0)), ph = xs.filter((x) => ['mc', 'dens', 'sg'].some((t) => x.left.includes(t))).length;
      el('span', 'lx-d', b, g === 'wait' ? (mx ? fmt(L.gd.wait, mx) : L.gd.wait0) : g === 'no' ? (ph ? fmt(L.gd.no, ph) : L.gd.no0) : L.gd[g]); el('span', 'lx-w', b, '→ ' + L.gw[g]);
    });
    el('p', 'lx-src', c, fmt(L.src, D.settled));
  }
  function att(par) {
    const A = alerts(); if (!A.length) return; const c = el('section', 'card', par); h2(c, L.att, L.attSub); const g = el('div', 'lx-al', c);
    A.forEach(([t, a, f]) => {
      const d = el('div', 'lx-a', g); el('b', '', d, fmt(t[0], ...a)); d.appendChild(document.createTextNode(fmt(t[1], ...a) + ' '));
      btn('linkbtn', d, L.see).addEventListener('click', () => { S.g = f.g; S.hole = f.hole; S.ids = f.ids; S.test = ''; S.q = ''; S.by = 'hole'; S.open.clear(); draw(); const l = BOX.querySelector('.lx-list'); if (l) l.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
  }
  function byHole(c) {
    h2(c, L.hole, L.holeSub); const lg = el('div', 'lx-lg', c); GK.forEach((g) => { const s = el('span', '', lg); el('i', 'lx-' + g, s); s.appendChild(document.createTextNode(L.gs[g])); });
    const rows = DATA.holes.map((h) => { const xs = DATA.X.filter((x) => x.hole === h && pass(x, 'hole')), n = {}; xs.forEach((x) => { n[x.g] = (n[x.g] || 0) + 1; }); return { h, n, t: xs.length }; }).filter((r) => r.t || r.h === S.hole).sort((a, b) => b.t - a.t || a.h.localeCompare(b.h)), mx = Math.max(1, ...rows.map((r) => r.t));
    rows.forEach((r) => {
      const b = btn('lx-r', c); b.dataset.h = r.h; b.title = L.tip.h; b.setAttribute('aria-pressed', String(S.hole === r.h)); b.setAttribute('aria-label', r.h + ': ' + GK.filter((g) => r.n[g]).map((g) => L.gs[g] + ' ' + r.n[g]).join(', '));
      b.addEventListener('click', () => { S.hole = S.hole === r.h ? '' : r.h; S.ids = null; S.open.clear(); redraw('[data-h="' + r.h + '"]'); });
      el('span', 'lx-n', b, r.h); const w = el('span', 'lx-b', b); GK.forEach((g) => { const n = r.n[g]; if (!n) return; const i = el('i', 'lx-' + g, w, n / mx * w.clientWidth > N(n).length * 7 + 4 ? N(n) : ''); i.style.width = (n / mx * 100) + '%'; i.title = L.gs[g] + ': ' + n; }); el('b', '', b, N(r.t));
    });
  }
  function byTest(c) {
    const n = {}; DATA.X.filter((x) => pass(x, 'test')).forEach((x) => x.left.forEach((t) => { n[t] = (n[t] || 0) + 1; }));
    const ks = TK.filter((t) => n[t] || t === S.test).sort((a, b) => (n[b] || 0) - (n[a] || 0)), mx = Math.max(1, ...ks.map((t) => n[t] || 0));
    h2(c, fmt(L.tests, N(ks.reduce((s, t) => s + (n[t] || 0), 0))), L.testsSub);
    ks.forEach((t) => { const b = btn('lx-r lx-rt', c); b.dataset.t = t; b.title = L.tf[t] + '. ' + L.tip.t; b.setAttribute('aria-pressed', String(S.test === t)); b.addEventListener('click', () => { S.test = S.test === t ? '' : t; S.ids = null; S.open.clear(); redraw('[data-t="' + t + '"]'); }); el('span', 'lx-n', b, L.ts[t]); const w = el('span', 'lx-b', b); el('i', 'lx-wait', w).style.width = ((n[t] || 0) / mx * 100) + '%'; el('b', '', b, N(n[t] || 0)); });
  }
  const ageB = (x) => (x.age == null ? 4 : x.age <= 30 ? 0 : x.age <= 90 ? 1 : x.age <= 150 ? 2 : 3);
  function groups(xs) {
    const m = new Map(), put = (k, x) => { if (!m.has(k)) m.set(k, []); m.get(k).push(x); };
    xs.forEach((x) => { if (S.by === 'hole') put(x.hole, x); else if (S.by === 'lith') put(x.lith, x); else if (S.by === 'age') put(ageB(x), x); else x.left.forEach((t) => { if (!S.test || t === S.test) put(t, x); }); });
    const e = [...m.entries()]; if (S.by === 'age') e.sort((a, b) => [3, 2, 1, 0, 4].indexOf(a[0]) - [3, 2, 1, 0, 4].indexOf(b[0])); else e.sort((a, b) => b[1].length - a[1].length || String(a[0]).localeCompare(String(b[0])));
    const z = (a, b) => (a.hole === b.hole ? 0 : a.hole.localeCompare(b.hole)) || (a.from == null ? 1e9 : a.from) - (b.from == null ? 1e9 : b.from);
    e.forEach((g) => g[1].sort(S.by === 'age' ? (a, b) => (b.age || 0) - (a.age || 0) || z(a, b) : (a, b) => (b.skip ? 1 : 0) - (a.skip ? 1 : 0) || z(a, b)));
    return e;
  }
  const gName = (k) => (S.by === 'test' ? L.tf[k] : S.by === 'age' ? L.ageB[k] : S.by === 'lith' ? k + (C.lith(k) ? ' · ' + C.lith(k) : '') : k);
  const liths = (xs) => { const n = new Map(); xs.forEach((x) => n.set(x.lith, (n.get(x.lith) || 0) + 1)); const e = [...n.entries()].sort((a, b) => b[1] - a[1]), r = e.slice(4).reduce((s, a) => s + a[1], 0); return e.slice(0, 4).map(([k, v]) => k + ' ' + v).join(' · ') + (r ? ' · ' + L.other + ' ' + r : ''); };
  function list(c) {
    c.classList.add('lx-list'); const xs = listed(), head = h2(c, (S.g ? L.g[S.g] : L.g.all) + ': ' + fmt(L.cnt, N(xs.length)), fmt(L.cntT, N(xs.reduce((s, x) => s + (S.test ? 1 : x.left.length), 0)))); head.id = 'lxList';
    const tl = el('div', 'lx-tl', c); el('span', 'lx-sub', tl, L.by + ':');
    ['hole', 'test', 'lith', 'age'].forEach((k) => { const b = btn('wtg', tl, L.b[k]); b.dataset.by = k; b.setAttribute('aria-pressed', String(S.by === k)); b.addEventListener('click', () => { S.by = k; S.open.clear(); redraw('[data-by="' + k + '"]'); }); });
    const q = el('input', 'lx-q', tl); q.type = 'search'; q.placeholder = L.find; q.setAttribute('aria-label', L.find); q.value = S.q; q.addEventListener('input', () => { S.q = q.value; body(); });
    if (S.hole || S.test || S.ids) { const f = btn('wtg lx-f', tl, [S.hole, S.test && L.ts[S.test], S.ids && fmt(L.cnt, S.ids.size)].filter(Boolean).join(' · ') + ' ×'); f.title = L.clr; f.setAttribute('aria-label', L.clr); f.addEventListener('click', () => { S.hole = S.test = ''; S.ids = null; S.open.clear(); redraw('.lx-q'); }); }
    const x = btn('btn primary lx-x', tl, '⤓ ' + (S.g === 'away' ? L.xlsA : L.xls)); x.addEventListener('click', () => xlsx(x));
    const lg = el('div', 'lx-lg', c); el('span', 'lx-t d', lg, '✓ ' + L.lgD); el('span', 'lx-t n', lg, L.lgL); if (xs.some((r) => r.sw.length)) el('span', 'lx-t s', lg, '↔ ' + L.lgS);
    const w = el('div', 'tblwrap', c); body();
    function body() {
      const ys = listed(); w.innerHTML = ''; head.firstChild.textContent = (S.g ? L.g[S.g] : L.g.all) + ': ' + fmt(L.cnt, N(ys.length)); head.lastChild.textContent = ' · ' + fmt(L.cntT, N(ys.reduce((q2, y) => q2 + (S.test ? 1 : y.left.length), 0))); x.disabled = !ys.length;
      if (!ys.length) { el('div', 'empty', w, L.none); return; }
      const tb = el('table', 'lx-tb', w), hr = el('tr', '', el('thead', '', tb)); [[L.cS, ''], [L.cZ, 'r'], [L.cL, 'r'], [L.cLi, ''], [L.cT, ''], [S.g === 'away' ? L.cN : L.cA, S.g === 'away' ? '' : 'r']].forEach(([t, k]) => { el('th', k, hr, t).scope = 'col'; });
      const G = groups(ys), bd = el('tbody', '', tb);
      G.forEach(([k, gs]) => {
        const id = S.by + '|' + k, op = S.open.has(id), lim = op ? 1e9 : G.length === 1 ? 25 : G.length > 6 ? 5 : PAGE;
        const r = el('tr', 'lx-gr', bd), td = el('td', '', r, gName(k) + ' · ' + fmt(L.cnt, N(gs.length))); td.colSpan = 6; if (S.by !== 'lith') el('span', 'lx-sub', td, ' · ' + liths(gs));
        const run = S.by === 'hole' && S.g === 'away' && gs.some((y) => y.skip) ? gs.filter((y) => !y.skip) : []; let sub = false;
        gs.slice(0, lim).forEach((y) => {
          if (run.length && !y.skip && !sub) { sub = true; const s = el('td', '', el('tr', 'lx-gr2', bd), fmt(L.run, N(run.length), run[0].from.toFixed(1), run[run.length - 1].to.toFixed(1))); s.colSpan = 6; }
          const tr = el('tr', '', bd), a = el('td', 'id', tr), u = C.href(y.sid); if (u) { const h = el('a', 'ett-slink', a, y.sid); h.href = u; } else a.textContent = y.sid; if (y.lab) el('div', 'lx-sub', a, y.lab);
          el('td', 'r', tr, dep(y.from) + '–' + dep(y.to)); el('td', 'r', tr, y.cm == null ? '' : y.cm + ' ' + L.cm); const li = el('td', '', tr, y.lith); if (C.lith(y.lith)) li.title = C.lith(y.lith);
          const t = el('td', '', tr); y.need.forEach((k2) => { const dn = !y.left.includes(k2), s = el('span', 'lx-t ' + (dn ? 'd' : y.sw.includes(k2) ? 's' : 'n'), t, (dn ? '✓ ' : y.sw.includes(k2) ? '↔ ' : '') + L.ts[k2]); s.title = L.tf[k2]; });
          if (y.note && (y.g === 'q' || y.g === 'no')) el('div', 'lx-nt', t, y.note);
          const z = el('td', S.g === 'away' ? '' : 'r', tr); if (!S.g) { const p = el('div', 'lx-gt', z); el('i', 'lx-' + y.g, p); p.appendChild(document.createTextNode(L.gs[y.g])); }
          if (y.skip) el('span', 'lx-fl', z, L.skip); else if (y.age != null) { const v = el('span', y.age > OLD ? 'lx-fl' : '', z, fmt(L.d, y.age)); v.title = y.dt; } else if (S.g && S.g !== 'away') el('span', 'lx-sub', z, L.noReg);
        });
        if (gs.length > lim || op && gs.length > PAGE) { const m = el('td', '', el('tr', '', bd)); m.colSpan = 6; btn('linkbtn', m, op ? L.less : fmt(L.more, N(gs.length - lim))).addEventListener('click', () => { if (op) S.open.delete(id); else S.open.add(id); body(); }); }
      });
    }
  }
  async function xlsx(b) {
    const xs = listed().slice().sort((a, c) => a.hole.localeCompare(c.hole) || (a.from || 0) - (c.from || 0)); if (!xs.length) return; b.disabled = true;
    try {
      await C.loadLib('exceljs'); const X = L.x, away = S.g === 'away', wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet(X.sheet, { views: [{ state: 'frozen', ySplit: 4, xSplit: 3 }], pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '4:4' } });
      const cols = [[X.no, 5], [X.hole, 14], [X.sid, 22]].concat(away ? [] : [[X.lab, 12]], [[X.a, 9], [X.b, 9], [X.l, 8], [X.li, 9]], TK.map((t) => [L.ts[t], 9]), away ? [[X.dl, 14], [X.rm, 26]] : [[X.g, 22], [X.nx, 18], [X.dt, 12], [X.age, 7], [X.nt, 60]]);
      ws.columns = cols.map((c) => ({ width: c[1] })); ws.getCell('A1').value = (S.g ? L.g[S.g] : L.g.all) + (S.hole ? ' · ' + S.hole : '') + (S.test ? ' · ' + L.tf[S.test] : ''); ws.getCell('A1').font = { bold: true, size: 14 };
      ws.getCell('A2').value = fmt(X.cnt, N(xs.length), N(xs.reduce((s, x) => s + x.left.length, 0)), C.today) + ' · ' + X.key; ws.getCell('A2').font = { size: 10, color: { argb: 'FF6B7280' } };
      const hr = ws.getRow(4); hr.values = cols.map((c) => c[0]); hr.height = 34; hr.eachCell((c) => { c.font = { bold: true, size: 10 }; c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCE6F1' } }; });
      const t0 = away ? 8 : 9;
      xs.forEach((x, i) => {
        const r = ws.addRow([i + 1, x.hole, x.sid].concat(away ? [] : [x.lab], [x.from, x.to, x.cm, x.lith], TK.map((t) => (x.left.includes(t) ? '●' : x.need.includes(t) ? '✓' : '')), away ? ['', x.skip ? L.skip : ''] : [L.g[x.g], L.gw[x.g], x.dt, x.age, x.note]));
        for (let j = 0; j < TK.length; j++) { const c = r.getCell(t0 + j); c.alignment = { horizontal: 'center' }; if (c.value === '●') { c.font = { color: { argb: 'FF8A4B00' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF4E5' } }; } else if (c.value) c.font = { color: { argb: 'FF1E5E2C' } }; }
        [t0 - 4, t0 - 3].forEach((j) => { r.getCell(j).numFmt = '0.00'; }); r.eachCell({ includeEmpty: true }, (c) => { c.border = { bottom: { style: 'hair', color: { argb: 'FFB8C4CE' } } }; });
      });
      ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: cols.length } };
      C.saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Uldsen_deej' + (S.g ? '_' + { away: 'burtgegdeegui', wait: 'ehleegui', part: 'dutuu', q: 'ETT_hariu', no: 'bolomjgui' }[S.g] : '') + (S.hole ? '_' + S.hole.replace(/[^\w-]+/g, '') : '') + '_' + C.today + '.xlsx');
    } catch (e) { alert(fmt(L.xErr, (e && e.message) || e)); } finally { b.disabled = false; }
  }

  window.LEFTX = {
    key, state: S, data: () => DATA,
    render(box, ctx) {
      C = ctx; BOX = box; L = I18N[ctx.lang === 'en' ? 'en' : 'mn']; const st = ctx.sumState(), rows = ctx.sum();
      if (ctx.siErr) { box.innerHTML = ''; el('div', 'card empty', box, fmt(L.errSi, ctx.siErr)); return; }
      if (!rows || !ctx.wo.length) { box.innerHTML = ''; el('div', 'card empty', box, st.st === 'err' ? fmt(L.err, st.err) : L.load); return; }
      DATA = build(rows); if (S.hole && !DATA.holes.includes(S.hole)) S.hole = ''; draw();
    }
  };
})();
