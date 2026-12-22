/* RegaPro · ЭТТ · Лаборатори · «Дээжийн хуваарь» (2026-12-22)
   Мэргэжилтэн гол дээжийн зураг дээр хагарлыг тэмдэглэнэ → хэсэг бүрийн урт (см) → аль хэсгээс ямар туршилт авах зураглал ба тайлбар.
   Зураг гадагш явахгүй. Тэмдэглэгээ энэ хөтөчид л (dr_lp_cut) үлдэнэ; хадгалсан хариуны тайлбараас зураглалыг дахин зурна (view).
   Хэмжээ: лабын бодит үр дүнгээр — нэг/гурван тэнхлэг ≈ 12.7 см, суналт ≈ 3.6 см (ихэвчлэн 1 дээж). */
(function () {
  'use strict';
  const SP = 12.7, SP_OK = 14.5, SP_MIN = 13, TRI1 = 40 / 3, BT = 3.6, BT_OK = 5, TRI_MIN = 40;   // см
  const FRAG = ['mc', 'dens', 'sg', 'slk', 'msn'];
  const NAME = { ucs: 'нэг тэнхлэг', tri: 'гурван тэнхлэг', bts: 'суналт', mc: 'чийг', dens: 'нягт', sg: 'хувийн жин', slk: 'усанд задрах тэсвэр', msn: 'чийгэнд мэдрэмтгий байдал' };   // лабд очих бичвэр — үргэлж монголоор
  const T9N = {
    mn: { ttl: 'Дээжийн хуваарь', s1: 'Дээд талын ногоон хоёр цэгийг чирж дээжийн хоёр захад тааруулна.', s2: 'Дээж дээрх хагарал бүр дээр дарна. Ташуу, бутарсан хэсэг (захыг нь оруулаад) бол дарж чирээд бүсээр тэмдэглэнэ.', whole: 'Хагаралгүй, бүтэн', want: 'Лаб {0} хэсэг гэсэн. {1} хагарлыг тэмдэглэвэл зураглал гарна.', want0: 'Хагарлыг тэмдэглэвэл зураглал гарна. Хагаралгүй бол «Хагаралгүй, бүтэн» дарна.', diff: 'Лаб {0} хэсэг гэсэн, одоо {1} хэсэг тэмдэглэсэн байна. Хагарлаа шалгана уу.', s3: 'Доорх зураглал, тайлбар өөрөө шинэчлэгдэнэ.', len: 'Дээжийн урт', cm: 'см', full: 'Зургийг бүтэн харах', crop: 'Дээжийг томруулах', clr: 'Бүгдийг арилгах', crack: 'Хагарал', zone: 'Хаягдал', del: 'арилгах', endL: 'Дээжийн зүүн зах', endR: 'Дээжийн баруун зах',
      pc: '{0}-р хэсэг', pcL: '{0}-р хэсэг ≈ {1} см', rest: 'Нөөц', lost: 'Хаягдал', noPh: 'Зураг алга. Хагарлын байрлалыг энэ зурвас дээр дарж тэмдэглэнэ.', err: 'Зураг ачаалагдсангүй. Зурвас дээр тэмдэглэж болно.', load: 'Зураг ачаалж байна…', none: 'Хагарал тэмдэглээгүй байна.',
      miss: '{0}: хүрэлцэх урт хэсэг алга. Туршилтаас хаслаа.', tight: '{0}: хэсэг {1} см, зах тэгшлэх илүү бага. Лаб хэмжиж баталгаажуулна.', tri: 'Нэг хэсэг ≈ {0} см: гурван тэнхлэгийн 40 см-ийн дүрэм хангаж байна. «Захиалгаар хийх» боломжтой эсэхийг дахин үзнэ үү.', apx: 'Урт нь зургаар ойролцоо (± 2 см). Лаб зүсэхийн өмнө хэмжинэ.',
      n: { ucs: 'Нэг тэнхлэг', tri: 'Гурван тэнхлэг', bts: 'Суналт', mc: 'чийг', dens: 'нягт', sg: 'хувийн жин', slk: 'усанд задрах', msn: 'чийгэнд мэдрэмтгий' } },
    en: { ttl: 'Cutting plan', s1: 'Drag the two green dots at the top to the ends of the core.', s2: 'Click each break on the core. For a slanted or crushed part (ends too), press and drag to mark the zone.', whole: 'No breaks, one piece', want: 'The lab says {0} pieces. Mark the {1} breaks to get the drawing.', want0: 'Mark the breaks to get the drawing. If there are none, press «No breaks, one piece».', diff: 'The lab says {0} pieces; {1} are marked now. Check the breaks.', s3: 'The drawing and the comment below update by themselves.', len: 'Sample length', cm: 'cm', full: 'Show whole photo', crop: 'Zoom to core', clr: 'Clear all', crack: 'Break', zone: 'Unusable', del: 'remove', endL: 'Left end of core', endR: 'Right end of core',
      pc: 'Piece {0}', pcL: 'Piece {0} ≈ {1} cm', rest: 'Spare', lost: 'Unusable', noPh: 'No photo. Click on this bar to mark the breaks.', err: 'The photo did not load. You can mark on the bar.', load: 'Loading photo…', none: 'No breaks marked.',
      miss: '{0}: no piece is long enough. Removed from the tests.', tight: '{0}: the piece is {1} cm, with little left for trimming. The lab should measure to confirm.', tri: 'One piece ≈ {0} cm meets the 40 cm triaxial rule. Check whether it can be tested as ordered.', apx: 'Lengths are approximate from the photo (± 2 cm). The lab measures before cutting.',
      n: { ucs: 'UCS', tri: 'Triaxial', bts: 'Tensile', mc: 'moisture', dens: 'density', sg: 'SG', slk: 'slake', msn: 'moisture sens.' } }
  };
  const fmt = (s, ...a) => String(s).replace(/\{(\d)\}/g, (m, i) => (a[i] == null ? '' : a[i]));
  const el = (tag, cls, par, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; if (par) par.appendChild(n); return n; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), r1 = (v) => Math.round(v * 10) / 10;

  /* ---------- хэсгүүд ба хуваарь ---------- */
  // marks: [{c, w}] см — төв ба өргөн (0 = нэг шугам хагарал)
  function pieces(len, marks) {
    const z = marks.map((m) => [clamp(m.c - m.w / 2, 0, len), clamp(m.c + m.w / 2, 0, len)]).sort((a, b) => a[0] - b[0]), out = []; let at = 0;
    z.concat([[len, len]]).forEach(([a, b]) => { if (a - at >= 1) out.push({ a: at, b: a }); at = Math.max(at, b); });
    return out;
  }
  const cap = (l) => (l >= TRI_MIN ? Math.floor(l / TRI1) : l >= 2 * TRI1 ? 2 : l >= SP_MIN ? 1 : 0);
  // need: { spec: 'ucs'|'tri'|'', n, bts: 0|1, frag: [түлхүүр] }
  function plan(ps, need) {
    const P = ps.map((p) => ({ a: p.a, b: p.b, segs: [], at: p.a })), len = (p) => p.b - p.a, miss = [], tight = [];
    let left = need.n;
    P.slice().sort((x, y) => len(y) - len(x)).forEach((p) => {
      let k = Math.min(left, cap(len(p))); if (!k) return; left -= k;
      if (len(p) < SP_OK) tight.push([need.spec, Math.floor(len(p))]);
      const trim = Math.min(1, (len(p) - k * SP) / 2); p.at = p.a + trim;
      while (k--) { p.segs.push({ k: need.spec, a: p.at, b: p.at + SP }); p.at += SP + 0.4; }
    });
    if (need.n && left) miss.push(need.spec);
    const free = (p) => p.b - p.at, small = (min) => P.filter((p) => free(p) >= min).sort((x, y) => free(x) - free(y))[0];
    if (need.bts) { const p = small(BT_OK) || small(BT + 0.4); if (!p) miss.push('bts'); else { const a = p.at + (p.segs.length ? 0.3 : 0.7); p.segs.push({ k: 'bts', a, b: a + BT }); p.at = a + BT + 0.4; } }
    if (need.frag.length) { const u = P.filter((p) => !p.segs.length && free(p) >= 2).sort((x, y) => free(x) - free(y))[0] || P.slice().sort((x, y) => free(y) - free(x))[0]; if (u) u.frag = need.frag; }
    return { P, miss, tight };
  }
  function text(pl) {
    return 'Хуваарь (зургийн зүүнээс): ' + pl.P.map((p, i) => {
      const n = {}; p.segs.forEach((s) => { n[s.k] = (n[s.k] || 0) + 1; });
      const w = Object.keys(n).map((k) => NAME[k] + ' ' + n[k] + ' дээж').concat((p.frag || []).map((k) => NAME[k]));
      return (i + 1) + '-р хэсэг (' + Math.round(p.a) + '–' + Math.round(p.b) + ' см): ' + (w.length ? w.join(', ') : 'нөөц');
    }).join('; ') + '.';
  }
  const BLOCK = /Хуваарь \(зургийн зүүнээс\):[\s\S]*?\.(?=\s|$)/;
  // Хадгалсан тайлбараас зураглал сэргээх
  function read(cm) {
    const b = BLOCK.exec(cm || ''); if (!b) return null; const P = []; let m; const re = /\d+-р хэсэг \((\d+)–(\d+) см\): ([^;]*)/g;
    while ((m = re.exec(b[0]))) {
      const p = { a: +m[1], b: +m[2], segs: [], frag: [] }; if (!(p.b > p.a)) return null; let at = p.a + 0.5;
      m[3].replace(/\.$/, '').split(', ').forEach((w) => {
        const q = /^(.*?) (\d) дээж$/.exec(w), k = Object.keys(NAME).find((x) => NAME[x] === (q ? q[1] : w)); if (!k) return;
        if (!q) { p.frag.push(k); return; }
        for (let i = 0; i < +q[2]; i++) { const L = k === 'bts' ? BT : SP; if (at + L > p.b + 0.6) return; p.segs.push({ k, a: at, b: Math.min(p.b, at + L) }); at += L + 0.4; }
      });
      if (!p.frag.length) p.frag = null; P.push(p);
    }
    return P.length ? { P, len: P[P.length - 1].b } : null;
  }

  /* ---------- зураглал ---------- */
  function draw(box, P, len, t) {
    box.innerHTML = ''; const W = box.clientWidth || 600, bar = el('div', 'ctx-bar', box), lab = el('div', 'ctx-lab', box), pc = (v) => (v / len * 100) + '%';
    bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', text({ P }));
    const put = (cls, a, b, txt, tip) => { const s = el('div', 'ctx-s ' + cls, bar); s.style.left = pc(a); s.style.width = pc(b - a); if (tip) s.title = tip; if (txt && (b - a) / len * W > txt.length * 6.6 + 8) el('span', '', s, txt); };
    const used = new Set(); let at = 0;
    P.forEach((p, i) => {
      if (p.a - at > 0.8) { put('lost', at, p.a, '', t.lost); used.add('lost'); } at = p.b;
      const fr = p.frag && p.frag.length, base = fr ? 'frag' : 'rest', name = fr ? p.frag.map((k) => t.n[k]).join(', ') : t.rest;
      const end = p.segs.length ? p.segs[p.segs.length - 1].b : p.a;
      put(base, p.a, p.b, '', name); if (p.b - end > 1.5) { used.add(base); const s = el('div', 'ctx-s ctx-tx', bar); s.style.left = pc(end); s.style.width = pc(p.b - end); if ((p.b - end) / len * W > name.length * 6.6 + 8) el('span', '', s, name); }
      p.segs.forEach((s) => { used.add(s.k); put(s.k, s.a, s.b, t.n[s.k] + (s.k === 'bts' ? '' : ' ' + SP), t.n[s.k] + ' ' + (s.k === 'bts' ? BT : SP) + ' ' + t.cm); });
      const l = el('div', 'ctx-l', lab), n = Math.round(p.b) - Math.round(p.a); l.style.left = pc(p.a); l.style.width = pc(p.b - p.a); l.textContent = (p.b - p.a) / len * W > 120 ? fmt(t.pcL, i + 1, n) : (p.b - p.a) / len * W > 46 ? n + ' ' + t.cm : String(n);
    });
    const lg = el('div', 'ctx-lg', box), frag = P.find((p) => p.frag && p.frag.length);
    [['ucs', t.n.ucs + ' ' + SP + ' ' + t.cm], ['tri', t.n.tri + ' ' + SP + ' ' + t.cm], ['bts', t.n.bts + ' ' + BT + ' ' + t.cm], ['frag', frag ? frag.frag.map((k) => t.n[k]).join(', ') : ''], ['rest', t.rest], ['lost', t.lost]].forEach(([k, n]) => { if (used.has(k)) { const s = el('span', '', lg); el('i', 'ctx-s ' + k, s); s.appendChild(document.createTextNode(n)); } });
  }

  const MEM = { all() { try { return JSON.parse(localStorage.getItem('dr_lp_cut') || '{}'); } catch (e) { return {}; } }, put(k, v) { try { const o = this.all(); if (v) o[k] = v; else delete o[k]; localStorage.setItem('dr_lp_cut', JSON.stringify(o)); } catch (e) { /* хаалттай */ } } };

  /* ---------- засварлагч ----------
     o: { key, cm, lang, photo: null | () => Promise<url>, need(): {…}, tri: bool, change({ text, miss }), end() } */
  function mount(box, o) {
    const t = T9N[o.lang === 'en' ? 'en' : 'mn'], S = Object.assign({ len: o.cm || 50, a: 0.03, b: 0.95, m: [] }, o.photo ? {} : { a: 0, b: 1 }, MEM.all()[o.key] || {});
    const c = el('section', 'ctx', box); c.setAttribute('aria-label', t.ttl);
    el('b', 'ctx-ttl', c, t.ttl); const ol = el('ol', '', c); [t.s1, t.s2, t.s3].slice(o.photo ? 0 : 1).forEach((s) => el('li', '', ol, s));
    const ph = el('div', 'ctx-ph' + (o.photo ? '' : ' np'), c), msg = el('div', 'ctx-m', ph, o.photo ? t.load : t.noPh), lay = el('div', 'ctx-ov', ph);
    if (o.photo) o.photo().then((u) => { const i = new Image(); i.alt = ''; i.draggable = false; i.onload = () => msg.remove(); i.src = u; ph.insertBefore(i, lay); }).catch(() => { msg.textContent = t.err; ph.classList.add('np'); });
    const dg = el('div', 'ctx-dg', c), tools = el('div', 'ctx-tl', c), chips = el('div', 'ctx-ch', c), nt = el('ul', 'ctx-nt', c);
    const lb = el('label', '', tools, t.len + ' '), inp = el('input', '', lb); inp.type = 'number'; inp.min = 5; inp.max = 150; inp.step = 1; inp.value = S.len; lb.appendChild(document.createTextNode(' ' + t.cm));
    inp.addEventListener('input', () => { const v = +inp.value; if (v >= 5 && v <= 150) { S.len = v; up(); } }); inp.addEventListener('change', () => o.end());
    if (o.photo) { const b = el('button', 'linkbtn', tools, t.full); b.type = 'button'; b.addEventListener('click', () => { b.textContent = ph.classList.toggle('all') ? t.crop : t.full; }); }
    const cl = el('button', 'linkbtn', tools, t.clr); cl.type = 'button'; cl.addEventListener('click', () => { S.m = []; S.whole = false; up(); o.end(); });
    const toCm = (x) => (x - S.a) / (S.b - S.a) * S.len;
    const marks = () => S.m.map((m) => ({ c: toCm(m.x), w: m.w / (S.b - S.a) * S.len })).filter((m) => m.c > 0 && m.c < S.len);
    function up() {
      lay.innerHTML = '';
      const line = (cls, x, w, name, set) => {
        const h = el('div', 'ctx-h ' + cls, lay); h.style.left = (x * 100) + '%'; if (w) { const z = el('div', 'ctx-z', lay); z.style.left = ((x - w / 2) * 100) + '%'; z.style.width = (w * 100) + '%'; lay.insertBefore(z, h); }
        h.tabIndex = 0; h.setAttribute('role', 'slider'); h.setAttribute('aria-label', name); h.setAttribute('aria-valuemin', 0); h.setAttribute('aria-valuemax', S.len); h.setAttribute('aria-valuenow', r1(toCm(x))); h.title = name; h.__set = set; return h;
      };
      if (o.photo) { line('e', S.a, 0, t.endL, (x) => { S.a = clamp(x, 0, S.b - 0.1); }); line('e', S.b, 0, t.endR, (x) => { S.b = clamp(x, S.a + 0.1, 1); }); }
      S.m.sort((p, q) => p.x - q.x).forEach((m) => line(m.w ? 'k z' : 'k', m.x, m.w, (m.w ? t.zone : t.crack) + ' ' + r1(toCm(m.x)) + ' ' + t.cm, (x) => { m.x = clamp(x, S.a, S.b); }));
      const need = o.need(), pl = plan(pieces(S.len, marks()), need);
      dg.style.marginLeft = (S.a * 100) + '%'; dg.style.width = ((S.b - S.a) * 100) + '%'; const any = S.m.length > 0 || !!S.whole; cl.hidden = !any;
      if (any) draw(dg, pl.P, S.len, t); else { dg.innerHTML = ''; el('div', 'ctx-want', dg, o.pcs > 1 ? fmt(t.want, o.pcs, o.pcs - 1) : t.want0); }
      chips.innerHTML = ''; if (!any && !(o.pcs > 1)) { const b = el('button', 'btn sgx-b', chips, t.whole); b.type = 'button'; b.addEventListener('click', () => { S.whole = true; up(); o.end(); }); } else if (!S.m.length && any) el('span', 'ctx-no', chips, t.none);
      S.m.forEach((m) => { const b = el('button', 'ctx-c', chips, (m.w ? t.zone + ' ' + r1(toCm(m.x - m.w / 2)) + '–' + r1(toCm(m.x + m.w / 2)) : t.crack + ' ' + r1(toCm(m.x))) + ' ' + t.cm + ' ×'); b.type = 'button'; b.setAttribute('aria-label', b.textContent + ' ' + t.del); b.addEventListener('click', () => { S.m = S.m.filter((q) => q !== m); up(); o.end(); }); });
      nt.innerHTML = ''; const big = Math.max(0, ...pl.P.map((p) => p.b - p.a));
      if (any && o.pcs > 1 && pl.P.length !== o.pcs) el('li', 'w', nt, fmt(t.diff, o.pcs, pl.P.length));
      if (o.tri && any && big >= TRI_MIN) el('li', 'w', nt, fmt(t.tri, Math.floor(big)));
      if (any) pl.miss.forEach((k) => el('li', 'w', nt, fmt(t.miss, t.n[k]))); if (any) pl.tight.forEach(([k, n]) => el('li', 'w', nt, fmt(t.tight, t.n[k], n))); el('li', '', nt, t.apx);
      MEM.put(o.key, S.m.length || o.photo ? S : null);
      o.change({ text: text(pl), miss: pl.miss, any });
    }
    /* Дарах = хагарал; чирэх = хаягдлын бүс; байгаа шугамыг чирэх = зөөх */
    let D = null; const px = (e) => { const r = lay.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
    lay.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.preventDefault(); let x = px(e); const w = lay.clientWidth, r = lay.getBoundingClientRect(), top = (e.clientY - r.top) / r.height < 0.2, reach = e.pointerType === 'touch' ? 16 : 9;
      const near = [...lay.querySelectorAll('.ctx-h')].map((h) => [Math.abs(parseFloat(h.style.left) / 100 - x) * w, h]).filter((q) => q[0] < reach && (top || !q[1].classList.contains('e'))).sort((p, q) => p[0] - q[0])[0];
      if (near) D = { set: near[1].__set, moved: true }; else { if (x < S.a - 0.04 || x > S.b + 0.04) return; x = clamp(x, S.a, S.b); S.whole = false; const m = { x, w: 0 }; S.m.push(m); D = { m, x0: x }; }
      try { lay.setPointerCapture(e.pointerId); } catch (q) { /* хуучин хөтөч */ } up();
    });
    lay.addEventListener('pointermove', (e) => {
      if (!D) return; const x = px(e);
      if (D.set) D.set(x); else { const w = Math.abs(clamp(x, S.a, S.b) - D.x0); D.m.w = w / (S.b - S.a) * S.len >= 1 ? w : 0; D.m.x = D.m.w ? (clamp(x, S.a, S.b) + D.x0) / 2 : D.x0; }
      up();
    });
    const fin = () => { if (!D) return; const m = D.m; D = null; if (m && !m.w && (toCm(m.x) < 1 || toCm(m.x) > S.len - 1)) { S.m = S.m.filter((q) => q !== m); up(); } o.end(); }; lay.addEventListener('pointerup', fin); lay.addEventListener('pointercancel', fin);
    lay.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], h = e.target; if (!d || !h.__set) return; e.preventDefault();
      const i = [...lay.querySelectorAll('.ctx-h')].indexOf(h); h.__set(parseFloat(h.style.left) / 100 + d * (S.b - S.a) / S.len / 2); up(); const n = lay.querySelectorAll('.ctx-h')[i]; if (n) n.focus();
    });
    up(); requestAnimationFrame(() => { if (dg.isConnected) up(); });
  }
  function view(box, cm, lang) { const r = read(cm); if (!r) return false; const d = el('div', 'ctx-dg ctx-v', box); draw(d, r.P, r.len, T9N[lang === 'en' ? 'en' : 'mn']); return true; }
  window.CUTX = { mount, view, read, plan, pieces, text, BLOCK };
})();
