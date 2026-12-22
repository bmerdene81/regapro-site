/* RegaPro · ЭТТ · Лаборатори · «Санал болгосон хариу» (2026-12-22)
   Лабын асуулга бүрд дүрмээр хариу санал болгоно. Өөрөө юу ч хадгалахгүй — мэргэжилтэн «Загвар ашиглах» дарж, хянаад «Хариу хадгалах» дарна.
   Эх: лабын тэмдэглэл, дээжлэлтийн бүртгэл (урт, бүтэн эсэх, хатуулаг, литологи), захиалга, хийгдсэн туршилт. Гадагш юу ч илгээхгүй.
   ctx: { api, fphUrl, sumQuery, key, lang, tn(k), wo: Map sid→захиалга, si: бүртгэлийн мөрүүд, waiting: хүлээж буй асуулгууд, ready() } */
(function () {
  'use strict';
  const RULE = { spec: 12.5, prep: 2, triMin: 40, need: 3, dz: 100 };   // см: нэг дээжийн урт, бэлтгэлийн илүү, гурван тэнхлэгийн доод урт; бүлэгт хүрэлцэх тоо; нөөц дээжийн гүний зөрүү, м
  const T9N = {
    mn: {
      title: 'Санал болгосон хариу', by: 'Дүрмээр бэлдсэн · ЭТТ хадгалснаар хүчинтэй', wait: 'Санал бэлдэж байна…', err: 'Санал бэлдэж чадсангүй: {0}',
      high: 'Итгэлцэл: өндөр', mid: 'Итгэлцэл: дунд', low: 'Мэргэжилтэн үзэх шаардлагатай', sum: 'Санал бэлэн {0} · Мэргэжилтэн үзэх {1}',
      sub: 'Өөр туршилтаар солих', exist: 'Байгаа 2 дээжээр, 2 даралтаар хийх', why: 'Яагаад', check: 'Шалгах', alt: 'Өөр хувилбар',
      use: 'Загвар ашиглах', no: 'Тохирохгүй', back: 'Саналыг харуулах', add: 'Тайлбарт нэмэх', added: 'Нэмсэн', filled: 'Маягтад бөглөлөө. Хянаад «Хариу хадгалах» дарна уу.',
      h: { line: '«Загвар ашиглах» дарвал доорх маягт энэ саналаар бөглөгдөнө. Хариу хадгалагдахгүй.', more: 'Юу хийгдэх вэ?', dec: 'Шийдвэр сонгогдоно: ', tests: 'Солих туршилт сонгогдоно: ', cm: 'Лабд очих тайлбар бичигдэнэ. Өмнө нь тайлбар бичсэн бол солигдоно.', photo: 'Гол дээжийн зураг нээгдэнэ. Хагарлыг тэмдэглэхэд аль хэсгээс ямар туршилт авах зураглал гарч, тайлбарт нэмэгдэнэ.', cut: 'Зүссэн 3 дээж нээгдэнэ. Бүтэн, гэмтсэнийг нь тэмдэглэхэд аль дээжээр ямар туршилт хийх нь гарч, шийдвэр, тайлбар дагаж өөрчлөгдөнө.', end: 'Дараа нь бүгдийг гараар засаж болно. «Хариу хадгалах» дарж байж ЭТТ-ийн хариу болж, лабд илгээх Excel файлд орно.', d: { existing: 'Байгаа дээжээр хийх', substitute: 'Өөр туршилтаар солих', order: 'Захиалгаар хийх' } },
      f: { len: 'Дээж {0} см', pcs: '{0} хэсэг', rem: 'лаб: {0} дээж гарна', cond: { '1 piece solid': '1 бүтэн', '2 pieces solid': '2 бүтэн', '3 pieces solid': '3 бүтэн', '1 piece fractured': '1 ан цавтай', '2 pieces fractured': '2 ан цавтай', '3 pieces fractured': '3 ан цавтай', 'Broken pieces': 'бутархай' }, at: 'дээж авахад {0}', now: 'лабд {0}' },
      w: {
        pcs: '{0} хэсэг болсон тул гурван тэнхлэгийн дүрэм (1 бүтэн, {1} см-ээс урт) хангахгүй', rem: 'Гурван тэнхлэгт 3 дээж хэрэгтэй, {0} л гарна', short: 'Гурван тэнхлэгт 3 × 12.5 см, зүсэлттэй нь {0} см хэрэгтэй', brk: 'Бэлтгэх явцад гэмтсэн тул 3 дээж гарахгүй',
        ucsRem: 'Гарах {0} дээжээс нэг тэнхлэг хийх боломжтой', ucsLab: 'Лаб нэг тэнхлэг хийх боломжтой гэсэн', ucsPig: '{0} см дээж {1} хэсэг болсон тул хамгийн урт нь дор хаяж {2} см: нэг тэнхлэгт хүрэлцэнэ', ucsMay: 'Дээж {0} см тул нэг тэнхлэгийн 1 дээж ({1} см) гарах магадлал өндөр',
        ucsAvg: '{0} см дээж {1} хэсэг болсон (дунджаар {2} см): нэг тэнхлэгийн 12.5 см хэсэг гарч болох ч баталгаагүй', noUcs: '{0} см дээж {1} хэсэг болсон тул 12.5 см-ийн бүтэн хэсэг гарах магадлал бага', bts: 'Үлдсэн хэсгээс суналт хийнэ', ms: 'Шаварлаг чулуу: усанд задрах тэсвэр, чийгэнд мэдрэмтгий байдлыг хэсэг дээжээр хийж болно',
        dsh: 'Байгалийн ан цавгүй тул шилжилт хийх гадаргуу алга', scarce: 'Энэ цооногт {0} литологийн гурван тэнхлэг цөөн ({1}), нөөц дээж алга. Иймд үлдсэн 2 дээжээр хийх нь илүү үнэ цэнтэй'
      },
      c: {
        vert: 'Босоо хагаралтай: нэг тэнхлэгт зөвхөн хагаралгүй хэсгийг авна', dia: 'Диаметр шаардлага хангахгүй хэсгийг шахалтын туршилтад хэрэглэхгүй', two: '2 цэгээр гаргасан бат бөхийн муруйн нарийвчлал бага', photo: 'Хамгийн урт бүтэн хэсэг 12.5 см-ээс урт эсэхийг зургаас шалгана', saw: 'Зураг хөрөөдөхөөс өмнөх тул гэмтэл харагдахгүй. Хэдэн дээж бүтэн үлдсэнийг лабаас асууна.', weak: 'Хатуулаг {0}: дээж бэлтгэхэд дахин хагарч магадгүй',
        press: 'Зураг туршилтын өмнөх тул хагарал харагдахгүй. Лабаас асуух: бүтэн үлдсэн {0} дээж туршигдсан уу, ямар даралтад хагарсан бэ?', other: 'Тэмдэглэлээс туршилтын төрлийг таньсангүй. Мэргэжилтэн шийднэ.', nodata: 'Дээжлэлтийн бүртгэл олдсонгүй: урт, бүтэн эсэх тодорхойгүй'
      },
      a: { tri2: '2 даралтаар гурван тэнхлэг (муруй сул гарна)', ucsbts: 'Нэг тэнхлэг + суналт', dsh: 'Ан цав байгалийнх, гадаргуу нь бүтэн бол шилжилт', skip: 'Хийхгүй' },
      rep: 'Гурван тэнхлэгийн нөөц дээж', repWhy: 'энэ бүлэгт ({0}, {1}) гурван тэнхлэг: {2}', repNo: 'Энэ бүлэгт ({0}, {1}) гурван тэнхлэг цөөн: {2}. Лабд ирсэн, тохирох нөөц дээж олдсонгүй.', repEnough: 'Энэ бүлэгт ({0}, {1}) гурван тэнхлэг {2}. Заавал нөхөх шаардлагагүй.', cnt: 'хийгдсэн {0}, хүлээгдэж буй {1}', band: ['0–300 м', '300–600 м', '600 м-ээс доош']
    },
    en: {
      title: 'Suggested reply', by: 'Prepared by rules · valid only once ETT saves it', wait: 'Preparing suggestions…', err: 'Could not prepare suggestions: {0}',
      high: 'Confidence: high', mid: 'Confidence: medium', low: 'Needs a specialist', sum: 'Suggestion ready {0} · Needs a specialist {1}',
      sub: 'Replace with other tests', exist: 'Test the 2 remaining specimens at 2 pressures', why: 'Why', check: 'Check', alt: 'Alternatives',
      use: 'Use template', no: 'Not suitable', back: 'Show suggestion', add: 'Add to comment', added: 'Added', filled: 'Filled in the form. Review it, then press «Save reply».',
      h: { line: '«Use template» fills in the form below with this suggestion. It does not save the reply.', more: 'What will happen?', dec: 'The decision is selected: ', tests: 'The replacement tests are selected: ', cm: 'The comment for the lab is written. It replaces any comment you typed before.', photo: 'The core photo opens. Mark the breaks to see which test to take from which piece; this is added to the comment.', cut: 'The 3 cut specimens open. Mark them intact or damaged to see which test each one gets; the decision and comment follow.', end: 'You can change everything by hand. It becomes the ETT reply, and goes into the Excel file for the lab, only when you press «Save reply».', d: { existing: 'Test the remaining specimens', substitute: 'Replace with other tests', order: 'Test as ordered' } },
      f: { len: 'Sample {0} cm', pcs: '{0} pieces', rem: 'lab: {0} specimens possible', cond: {}, at: 'when sampled: {0}', now: 'at the lab: {0}' },
      w: {
        pcs: 'In {0} pieces, so it does not meet the triaxial rule (1 solid piece longer than {1} cm)', rem: 'Triaxial needs 3 specimens; only {0} can be cut', short: 'Triaxial needs 3 × 12.5 cm, {0} cm with cutting', brk: 'Damaged during preparation, so 3 specimens cannot be cut',
        ucsRem: 'A UCS specimen can be cut from the {0} possible', ucsLab: 'The lab says UCS is possible', ucsPig: '{0} cm in {1} pieces means the longest is at least {2} cm: enough for UCS', ucsMay: 'At {0} cm, one UCS specimen ({1} cm) is likely',
        ucsAvg: '{0} cm in {1} pieces ({2} cm on average): a 12.5 cm UCS piece is possible but not guaranteed', noUcs: '{0} cm in {1} pieces: a solid 12.5 cm piece is unlikely', bts: 'Tensile disc from the remaining core', ms: 'Mudstone: slake durability and moisture sensitivity can use fragments',
        dsh: 'No natural joint, so there is no surface for direct shear', scarce: 'Few triaxial tests for {0} in this hole ({1}) and no spare sample, so testing the 2 remaining specimens is worth more'
      },
      c: {
        vert: 'Vertical fracture: use only an unfractured part for UCS', dia: 'Do not use the part with the wrong diameter in compression tests', two: 'A strength envelope from 2 points is less accurate', photo: 'Check on the photo that the longest solid piece is over 12.5 cm', saw: 'The photo was taken before sawing, so the damage is not visible. Ask the lab how many specimens are intact.', weak: 'Strength {0}: may break again during preparation',
        press: 'The photo was taken before the test, so the break is not visible. Ask the lab: were the {0} intact specimens tested, and at what pressure did it break?', other: 'The note does not say which test. A specialist decides.', nodata: 'No sampling record: length and condition unknown'
      },
      a: { tri2: 'Triaxial at 2 pressures (weaker envelope)', ucsbts: 'UCS + tensile', dsh: 'Direct shear, if the joint is natural and its surface intact', skip: 'Do not test' },
      rep: 'Spare sample for triaxial', repWhy: 'triaxial in this group ({0}, {1}): {2}', repNo: 'Few triaxial tests in this group ({0}, {1}): {2}. No suitable spare sample at the lab.', repEnough: 'Triaxial in this group ({0}, {1}): {2}. A replacement is not essential.', cnt: '{0} done, {1} pending', band: ['0–300 m', '300–600 m', 'below 600 m']
    }
  };
  let CTX = null, ST = 'idle', ERR = '', F = new Map(), DONE = new Map(), TRI = new Map(), TRID = new Set(), PLAN = new Map(), OUT = new Map(), SIG = null;
  const L = () => T9N[CTX && CTX.lang === 'en' ? 'en' : 'mn'];
  const fmt = (s, ...a) => String(s).replace(/\{(\d)\}/g, (m, i) => (a[i] == null ? '' : a[i]));
  const band = (z) => (z == null ? 0 : z < 300 ? 0 : z < 600 ? 1 : 2);
  const rNum = (s) => { const m = /(\d)/.exec(s || ''); return m ? +m[1] : null; };

  const cnt = (s) => fmt(L().cnt, s.triN, s.triP);

  /* ---------- лабын тэмдэглэл → баримт ---------- */
  function parse(note) {
    const n = ' ' + String(note || '').toLowerCase().replace(/\s+/g, ' ') + ' ', o = { pcs: null, rem: null };
    let m = /(\d+)\s*хэсэг/.exec(n); if (m) o.pcs = +m[1];
    // «2ш дээж үлдсэн», «2ш дээж гарах боломжтой», «Үлдсэн 2 дээж» — «1дээж нь хагарч 2ш дээж үлдсэн»-д 2-ыг авна (завсарт тоо байхгүй)
    m = /(\d)\s*ш?\s*дээж[^\d.,?]{0,24}?үлдсэн/.exec(n) || /үлдсэн\s*(\d)\s*ш?\s*дээж/.exec(n) || /(\d)\s*ш?\s*дээж\s*(?:нь\s*)?(?:гарсан|гарах(?!\s*боломжгүй))/.exec(n);
    if (m && +m[1] < 3) o.rem = +m[1];
    o.press = /даралт\s*өг/.test(n);
    if (o.press) { const q = /([a-cавс](?:\s*,\s*[a-cавс])*)\s*дээж/.exec(n); o.left = q ? Math.max(0, 3 - q[1].split(',').length) : null; if (q) o.bad = q[1].replace(/[^a-cавс]/g, '').split('').map((k) => ({ a: 0, 'а': 0, b: 1, 'в': 1, c: 2, 'с': 2 })[k]); }
    o.saw = o.press || /хөрөө|өнгөл|бэлтгэх\s*явц/.test(n);   // зүсэх, өнгөлөх, турших үед гэмтсэн — зүсэхээс өмнөх зурагт харагдахгүй
    o.vert = /босоо/.test(n); o.dia = /диаметр/.test(n); o.brk = /эвдэр|имтэр|бутар|өнгөл|хөрөө/.test(n);
    o.ucs = /(^|[^\d])1\s*тэнхлэг[^.?]*боломжтой/.test(n); o.dsh = /shear|зүсэлт|шилжээс|шилжилт/.test(n); o.tri = /тэнхлэг|тэнхэлг|даралт/.test(n);
    return o;
  }

  /* ---------- нэг асуулгын санал ---------- */
  function suggest(x, taken) {
    const k = CTX.key(x.sid), f = F.get(k) || {}, wo = CTX.wo.get(x.sid) || { o: {} }, p = parse(x.note), W = [], C = [], A = [];
    const cm = f.thk != null ? Math.round(f.thk * 100) : wo.thk != null ? Math.round(wo.thk * 100) : null;
    const lith = String(f.lith || wo.lith || '?').toUpperCase(), z = f.from != null ? f.from : wo.from, b = band(z);
    const s = { sid: x.sid, facts: { cm, pcs: p.pcs, rem: p.rem, cond: f.cond }, lith, b, why: W, check: C, alt: A, dec: '', tests: [], conf: 'high', rep: null, cm: '', p, cp: pres(wo.cp) };
    const g = x.hole + '|' + lith + '|' + b; s.triN = TRI.get(g) || 0; s.triP = PLAN.get(g) || 0;
    if (p.press) {   // даралт өгөхөд хагарсан: бүтэн үлдсэн тоогоор саналын эх, мэргэжилтэн заавал үзнэ
      s.conf = 'low'; C.push(['press', p.left == null ? '' : p.left]); s.few = s.triN + s.triP < RULE.need; if (p.left == null) return s;
      const u = pick(s, p.left, wo); s.dec = u.dec; s.tests = u.tests; if (p.left === 2) { W.push(['rem', 2]); A.push('ucsbts'); C.push(['two']); } else { W.push(['rem', p.left]); }
      A.push('skip'); s.comment = comment(s, wo, p, s.tests.includes('ucs')); return s;
    }
    const isTri = wo.o.tri || p.tri, isDsh = !isTri && (wo.o.dsh || p.dsh);
    if (!isTri && !isDsh) { s.conf = 'low'; C.push(['other']); return s; }
    if (cm == null) { s.conf = 'mid'; C.push(['nodata']); }
    if (isDsh) W.push(['dsh']);
    else if (p.pcs > 1) W.push(['pcs', p.pcs, RULE.triMin]);
    else if (p.rem != null) W.push(['rem', p.rem]);
    else if (cm != null && cm <= RULE.triMin) W.push(['short', RULE.triMin]);
    else W.push(['brk']);
    // Нэг тэнхлэгийн 12.5 см хэсэг гарах уу. n хэсэгт хуваагдсан L см дээжийн хамгийн урт хэсэг ≥ L/n
    let ucs = false; const minLong = cm != null && p.pcs ? cm / p.pcs : null;
    if (p.rem >= 1) { ucs = true; W.push(['ucsRem', p.rem]); }
    else if (p.ucs) { ucs = true; W.push(['ucsLab']); }
    else if (minLong != null && minLong >= RULE.spec + RULE.prep) { ucs = true; W.push(['ucsPig', cm, p.pcs, Math.floor(minLong)]); if (p.brk) { s.conf = 'mid'; C.push(['photo']); } }
    else if (minLong != null && minLong >= 10) { ucs = true; s.conf = 'mid'; W.push(['ucsAvg', cm, p.pcs, Math.floor(minLong)]); C.push(['photo']); }
    else if (p.pcs) { W.push(['noUcs', cm == null ? '?' : cm, p.pcs]); s.conf = 'mid'; C.push(['photo']); }
    else if (cm != null && cm >= 2 * RULE.spec) { ucs = true; s.conf = 'mid'; W.push(['ucsMay', cm, RULE.spec]); C.push(['photo']); }
    else { s.conf = 'mid'; C.push(['photo']); }
    if (p.vert) { C.push(['vert']); if (p.rem == null) s.conf = 'mid'; }
    if (p.dia) C.push(['dia']);
    const r = rNum(f.r); if (r != null && r <= 1) { C.push(['weak', f.r]); s.conf = 'mid'; }
    const T = [];
    if (ucs) T.push('ucs');
    if (lith === 'MS') { T.push('slk', 'msn'); W.push(['ms']); } else { T.push('bts'); W.push(['bts']); }
    s.dec = 'substitute'; s.tests = T.filter((t) => !wo.o[t]);
    if (!s.tests.length) { s.dec = ''; s.conf = 'low'; C.push(['other']); return s; }
    if (isTri) {
      s.rep = s.triN + s.triP >= RULE.need ? { st: 'enough' } : spare(x, f, lith, z, taken);
      if (p.rem === 2 && s.rep.st === 'none') { s.dec = 'existing'; s.tests = []; W.length = 0; W.push(['rem', 2], ['scarce', lith, cnt(s)]); A.push('ucsbts'); C.push(['two']); s.conf = 'mid'; }
      else if (p.rem === 2) A.push('tri2');
      if (p.pcs > 1 && !p.vert) A.push('dsh');
    }
    A.push('skip');
    if (p.saw && p.rem == null) for (let i = 0; i < C.length; i++) if (C[i][0] === 'photo') C[i] = ['saw'];
    s.few = isTri && s.rep.st === 'none';
    s.comment = comment(s, wo, p, ucs);
    return s;
  }
  const pres = (v) => { const a = String(v || '').split(/[,;/\s]+/).filter(Boolean); return a.length === 3 && a.every((q) => +q > 0) && +a[0] < +a[1] && +a[1] < +a[2] ? a : []; };
  // Бүтэн үлдсэн n дээжээр: 3 → захиалгаар; 2 → гурван тэнхлэг цөөн бол 2 даралт, үгүй бол нэг тэнхлэг; 1 → нэг тэнхлэг; 0 → зөвхөн хэсгээр хийх туршилт
  function pick(s, n, wo, use) {
    if (n >= 3) return { dec: 'order', tests: [], use: 'order' };
    if (n === 2 && (use ? use === 'tri' : s.few)) return { dec: 'existing', tests: [], use: 'tri' };
    const T = (n ? ['ucs'] : []).concat(s.lith === 'MS' ? ['slk', 'msn'] : ['bts']).filter((k) => !wo.o[k]);
    return { dec: 'substitute', tests: T, use: n ? 'ucs' : '' };
  }
  // Лабд ирсэн, туршилтад хөндөгдөөгүй, ижил цооног / литологи / гүний бүсийн 1 бүтэн, ≥ 40 см дээж (хамгийн ойр гүн)
  function spare(x, f, lith, z, taken) {
    const r0 = rNum(f.r); let best = null;
    CTX.si.forEach((s) => {
      if (s.hole !== x.hole || s.flag || s.no || taken.has(s.sid)) return;
      const c = F.get(CTX.key(s.sid)); if (!c || c.lith !== lith || c.cond !== '1 piece solid' || c.thk == null || Math.round(c.thk * 100) < RULE.triMin || c.from == null || z == null) return;
      const r = rNum(c.r); if (band(c.from) !== band(z) || Math.abs(c.from - z) > RULE.dz || (r0 != null && r != null && Math.abs(r - r0) > 1)) return;
      const w = CTX.wo.get(s.sid), o = (w && w.o) || {}, d = (w && w.d) || {};
      if (['ucs', 'bts', 'tri', 'dsh'].some((k) => o[k] || d[k]) || DONE.has(CTX.key(s.sid))) return;
      const dz = Math.abs(c.from - z); if (!best || dz < best.dz) best = { st: 'ok', sid: s.sid, from: c.from, cm: Math.round(c.thk * 100), r: c.r, dz };
    });
    if (best) taken.add(best.sid);
    return best || { st: 'none' };
  }
  // Лабд очих тайлбар — үргэлж монголоор
  function comment(s, wo, p, ucs) {
    if (s.dec === 'existing') return 'Үлдсэн 2 дээжээр, захиалсан даралтаас 2-ыг (хамгийн бага ба их) сонгож гурван тэнхлэгийн туршилт хийнэ.';
    const N = { ucs: 'нэг тэнхлэгийн шахалт (хамгийн урт бүтэн хэсгээс 1 дээж)', bts: 'суналт (үлдсэн хэсгээс)', slk: 'усанд задрах тэсвэр', msn: 'чийгэнд мэдрэмтгий байдал (үлдсэн хэсгээс)' };
    let c = (wo.o.dsh && !wo.o.tri ? 'Шилжилтийн' : 'Гурван тэнхлэгийн') + ' туршилтын оронд: ' + s.tests.map((k) => N[k]).join(', ') + '.';
    if (ucs && (p.vert || p.dia)) c += ' Нэг тэнхлэгт хагаралгүй, диаметр нь шаардлага хангасан хэсгийг авна.';
    if (ucs && s.tests.length > 1) c += ' 12.5 см-ийн бүтэн хэсэг гарахгүй бол нэг тэнхлэгийг алгасна.';
    const keep = [['mc', 'чийг'], ['dens', 'нягт'], ['sg', 'хувийн жин'], ['slk', 'усанд задрах тэсвэр'], ['msn', 'чийгэнд мэдрэмтгий байдал']].filter(([k]) => wo.o[k] && !(wo.d && wo.d[k])).map((a) => a[1]);
    if (keep.length) c += ' Захиалсан ' + keep.join(', ') + ' хэвээр хийнэ.';
    return c;
  }

  /* ---------- өгөгдөл ---------- */
  async function load() {
    ST = 'load'; ERR = '';
    try {
      const rows = []; let off = 0;
      for (let g = 0; g < 40; g++) {
        const d = await CTX.api.get(CTX.fphUrl + '/query', { where: '1=1', outFields: 'objectid,sample_id,_from,thk,strenght,_condition,lith_rock,lith_coal_rock,lith_coal', orderByFields: 'objectid', resultOffset: off, resultRecordCount: 2000, returnGeometry: false });
        if (d.error) throw new Error(d.error.message || 'query');
        const fs = d.features || []; fs.forEach((q) => rows.push(q.attributes || q)); if (!d.exceededTransferLimit || !fs.length) break; off += fs.length;
      }
      F = new Map(); rows.forEach((a) => { if (a.sample_id) F.set(CTX.key(a.sample_id), { from: a._from, thk: a.thk, r: a.strenght, cond: a._condition, lith: String(a.lith_rock || a.lith_coal_rock || a.lith_coal || '').toUpperCase() }); });
      const sums = await CTX.sumQuery("test IN ('ucs','bts','tri','dsh')", 'OBJECTID,test,sample_id');
      DONE = new Map(); TRI = new Map(); TRID = new Set(); const seen = TRID, hole = new Map(CTX.si.map((s) => [CTX.key(s.sid), s.hole]));
      sums.forEach((a) => {
        const k = CTX.key(a.sample_id || ''); if (!k) return; DONE.set(k, 1);
        if (a.test !== 'tri' || seen.has(k)) return; seen.add(k);
        const f = F.get(k), h = hole.get(k); if (!f || !h) return; const g = h + '|' + f.lith + '|' + band(f.from); TRI.set(g, (TRI.get(g) || 0) + 1);
      });
      ST = 'ok'; SIG = null;
    } catch (e) { ST = 'err'; ERR = (e && e.message) || String(e); }
    CTX.ready();
  }
  function build() {
    const sig = CTX.waiting.map((x) => x.sid + x.nh).join('|') + '#' + CTX.wo.size; if (sig === SIG) return; SIG = sig;
    // Захиалсан, хараахан хийгээгүй, асуулгагүй гурван тэнхлэг — бүлгээр (цооног · литологи · гүн)
    PLAN = new Map(); const asked = new Set(CTX.si.filter((s) => s.flag).map((s) => s.sid));
    CTX.wo.forEach((w, sid) => { if (!w.o.tri || (w.d && w.d.tri) || asked.has(sid) || TRID.has(CTX.key(sid))) return; const f = F.get(CTX.key(sid)); if (!f) return; const g = w.hole + '|' + f.lith + '|' + band(f.from); PLAN.set(g, (PLAN.get(g) || 0) + 1); });
    OUT = new Map(); const taken = new Set();
    CTX.waiting.forEach((x) => OUT.set(x.sid, suggest(x, taken)));
  }
  // «Загвар ашиглах» дарсны дараа: дээжийн хуваарь (cutx.js) → маягтын тайлбар, туршилтыг тааруулна
  function cut(c, box, x, s, h) {
    const f = h.form, wo = CTX.wo.get(x.sid) || { o: {} }, keep = ['mc', 'dens', 'sg', 'slk', 'msn'].filter((k) => wo.o[k] && !(wo.d && wo.d[k]));
    const canS = !!(CTX.wo.get(x.sid) && wo.o.tri), mode = f.mode || (s.p.saw && canS ? 's' : 'p');
    const swap = !canS ? null : () => { f.mode = mode === 's' ? 'p' : 's'; f.dec = s.dec; f.tests = new Set(s.tests); f.cm = f.auto && f.cm.startsWith(f.auto) ? s.comment + f.cm.slice(f.auto.length) : f.cm.replace(window.CUTX.BLOCK, '').replace(window.CUTX.BLOCK_S, '').trim(); f.auto = f.cm.startsWith(s.comment) ? s.comment : null; f.cutT = f.sp = f.spDec = f.spSig = null; h.redraw(); };
    if (mode === 's') return cutS(c, box, x, s, h, wo, keep, swap);
    if (f.dec !== s.dec) return;
    const base = f.cutT || [...f.tests], p = CTX.photo && CTX.photo(x); let dirty = false;
    window.CUTX.mount(c, {
      swap, key: x.sid + '|' + x.nh, cm: s.facts.cm, pcs: s.facts.pcs, lang: CTX.lang, photo: p || null, tri: !!wo.o.tri && s.dec === 'substitute',
      need: () => (s.dec === 'existing' ? { spec: 'tri', n: 2, bts: 0, frag: keep } : { spec: 'ucs', n: base.includes('ucs') ? 1 : 0, bts: base.includes('bts') ? 1 : 0, frag: [...new Set(base.filter((k) => ['mc', 'dens', 'sg', 'slk', 'msn'].includes(k)).concat(keep))] }),
      change(r) {
        const old = f.cm;
        if (!r.any) { if (f.auto && f.cm.startsWith(f.auto)) { f.cm = s.comment + f.cm.slice(f.auto.length); f.auto = s.comment; } else f.cm = f.cm.replace(window.CUTX.BLOCK, '').trim(); }
        else {
          let sc = s.comment;   // хэсэг хүрэлцэхгүй туршилтыг тайлбараас ч хасна
          if (r.miss.includes('ucs')) sc = sc.replace(/нэг тэнхлэгийн шахалт \([^)]*\)(, )?/, '').replace(/ Нэг тэнхлэгт хагаралгүй[^.]*\./, '');
          if (r.miss.includes('bts')) sc = sc.replace(/(, )?суналт \([^)]*\)/, '');
          sc = sc.replace(/^(.+?)ийн туршилтын оронд: \./, '$1ийн туршилт хийхгүй: хүрэлцэх урт хэсэг алга.');
          const auto = sc.replace(/ \((хамгийн урт|үлдсэн хэсгээс)[^)]*\)/g, '').replace(/ 12\.5 см-ийн бүтэн хэсэг гарахгүй бол[^.]*\./, '') + ' ' + r.text;
          if (f.auto && f.cm.startsWith(f.auto)) { f.cm = auto + f.cm.slice(f.auto.length); f.auto = auto; }
          else f.cm = window.CUTX.BLOCK.test(f.cm) ? f.cm.replace(window.CUTX.BLOCK, () => r.text) : (f.cm.trim() + ' ' + r.text).trim();
        }
        if (s.dec === 'substitute') { const T = r.any ? base.filter((k) => !r.miss.includes(k)) : base; f.cutT = base; if (T.join() !== [...f.tests].join()) { f.tests = new Set(T); dirty = true; } }
        if (f.cm !== old) { const ta = box.querySelector('.qrow textarea'); if (ta) ta.value = f.cm; }
      },
      end() { if (dirty) { dirty = false; h.redraw(); } }
    });
  }
  // Зүссэн дээжээр шийдэх (зураггүй): төлөв солигдоход шийдвэр, туршилт, тайлбар дагана
  function cutS(c, box, x, s, h, wo, keep, swap) {
    const f = h.form, p = s.p, n0 = p.press ? p.left : p.rem, FR = ['mc', 'dens', 'sg', 'slk', 'msn'];
    if (!f.sp) f.sp = { st: p.bad ? [0, 1, 2].map((i) => (p.bad.includes(i) ? 'bad' : 'ok')) : n0 != null ? [0, 1, 2].map((i) => (i < n0 ? 'ok' : 'bad')) : ['?', '?', '?'], use: '' };
    if (f.spDec && f.dec !== f.spDec) return;   // шийдвэрийг гараар сольсон
    let dirty = false;
    window.CUTX.mountS(c, {
      swap, lang: CTX.lang, mem: f.sp, letters: !!p.bad, press: p.press, cp: s.cp, bts: s.lith !== 'MS' && !wo.o.bts, rec: (n) => pick(s, n, wo).use,
      frag: (use) => [...new Set((s.lith === 'MS' && use !== 'tri' ? ['slk', 'msn'] : []).concat(keep))].filter((k) => FR.includes(k)),
      change(r) {
        const u = r.any ? pick(s, r.n, wo, r.use) : { dec: s.dec, tests: s.tests };
        let a = s.comment;
        if (r.any) {
          a = u.dec === 'order' ? 'Захиалгын дагуу гурван тэнхлэгийн туршилт хийнэ.' : u.dec === 'existing' ? 'Үлдсэн 2 бүтэн дээжээр гурван тэнхлэгийн туршилт хийнэ.' : 'Гурван тэнхлэгийн туршилтыг хийхгүй, оронд нь доорхыг хийнэ.';
          a += ' ' + r.text; if (p.press && r.n) a += ' Бүтэн дээжийг аль хэдийн туршсан бол үр дүнг нь тайланд оруулна.';
        }
        const old = f.cm;
        if (f.auto && f.cm.startsWith(f.auto)) f.cm = a + f.cm.slice(f.auto.length);
        else if (r.any) f.cm = window.CUTX.BLOCK_S.test(f.cm) ? f.cm.replace(window.CUTX.BLOCK_S, () => r.text) : (f.cm.trim() + ' ' + r.text).trim();
        else f.cm = f.cm.replace(window.CUTX.BLOCK_S, '').trim();
        f.auto = f.cm.startsWith(a) ? a : null;
        const sig = u.dec + u.tests.join(), now = f.dec + [...f.tests].join(); if (sig !== now && (f.spSig !== sig || !f.spDec)) { f.dec = u.dec; f.tests = new Set(u.tests); dirty = true; } f.spDec = f.dec; f.spSig = sig;
        if (f.cm !== old) { const ta = box.querySelector('.qrow textarea'); if (ta) ta.value = f.cm; }
      },
      end() { if (dirty) dirty = false; h.redraw(); }
    });
  }
  const NO = { get() { try { return JSON.parse(localStorage.getItem('dr_lp_sugno') || '{}'); } catch (e) { return {}; } }, set(o) { try { localStorage.setItem('dr_lp_sugno', JSON.stringify(o)); } catch (e) { /* хаалттай */ } } };

  /* ---------- товчны тайлбар: [data-gt="түлхүүр"] дээр хулгана аваачих эсвэл Tab-аар очиход ---------- */
  const TIPS = {
    mn: {
      use: 'Доорх маягтыг энэ саналаар бөглөнө: шийдвэр, туршилт, тайлбар. Хариу хадгалагдахгүй.', no: 'Энэ саналыг нууна. Зөвхөн энэ хөтөч дээр нуугдана, хариунд нөлөөлөхгүй. Дараа нь буцааж харуулж болно.', back: 'Нуусан саналыг буцааж харуулна.', add: 'Гурван тэнхлэгийг энэ нөөц дээжээр нөхнө гэсэн өгүүлбэрийг тайлбарт нэмнэ.', more: '«Загвар ашиглах» дарахад юу өөрчлөгдөхийг алхмаар харуулна.',
      order: 'Захиалгын хуудсанд бичсэн туршилтыг өөрчлөлтгүй хийнэ.', existing: 'Бүтэн үлдсэн дээжээр захиалсан туршилтыг хийнэ. Дээжийн тоо захиалснаас цөөн байж болно.', substitute: 'Захиалсан туршилтын оронд өөр туршилт хийнэ. Дарахад туршилтын жагсаалт гарна.', skip: 'Энэ дээжид асуулгад дурдсан туршилтыг хийхгүй.',
      't-mc': 'Чулуун дахь усны хэмжээг (%) тодорхойлно. Хагарсан хэсгээр хийж болно.', 't-dens': 'Нэгж эзэлхүүний массыг (г/см³) тодорхойлно. Жижиг боловч бүтэн хэсэг хэрэгтэй.', 't-sg': 'Чулууны нягтыг усны нягттай харьцуулсан харьцаа. Хагарсан хэсгээр хийж болно.',
      't-bts': 'Суналтад тэсэх бат бөхийг (МПа) тодорхойлно. ≈ 3.6 см зузаан 1 дээж: 5 см-ээс урт бүтэн хэсэг хэрэгтэй.', 't-ucs': 'Хажуугийн даралтгүй үеийн шахалтын бат бөхийг (МПа) тодорхойлно. 12.5 см-ийн бүтэн 1 дээж: 14.5 см-ээс урт бүтэн хэсэг байвал найдвартай.', 't-tri': 'Хажуугийн даралттай үеийн бат бөхийг 3 өөр даралтаар тодорхойлно. 12.5 см-ийн бүтэн 3 дээж: 40 см-ээс урт, 1 бүтэн дээж хэрэгтэй.',
      't-dsh': 'Ан цавын гадаргуугийн дагуух шилжилтийн бат бөхийг тодорхойлно. Гадаргуу нь гэмтээгүй, байгалийн ан цавтай дээж хэрэгтэй.', 't-slk': 'Норж, хатах үед чулуу хэр задрахыг (%) тодорхойлно. Шаварлаг чулуунд чухал. Хагарсан хэсгээр хийж болно.', 't-msn': 'Чийгийн нөлөөгөөр чулуу хагарч, задрах эсэхийг үнэлнэ. Шаварлаг чулуунд чухал. Хагарсан хэсгээр хийж болно.',
      save: 'Шийдвэр, туршилт, тайлбарыг ЭТТ-ийн хариу болгож хадгална. Лабд илгээх Excel файлд орно.', change: 'Өгсөн хариуг өөрчилж, шинээр хадгална. Өмнөх хариу түүхэнд үлдэнэ.', cancel: 'Өөрчлөлтийг хадгалахгүй хаана.',
      bulk: 'Сонгосон бүх асуулгад ижил хариу өгөх маягт нээнэ.', close: 'Сонгосон асуулгуудыг өмнө нь шийдэгдсэн гэж хаана. Баталгаажуулахын тулд дахин дарна.', rep: 'Лабд илгээх Excel файлыг татна. Аль асуулгуудыг оруулахыг эхлээд сонгоно.',
      ok: 'Дээж хагаралгүй, 12.5 см-ийн туршилтад тохирно. Дахин дарвал тэмдэглэгээг арилгана.', bad: 'Дээж хагарсан, имтэрсэн тул шахалтын туршилтад тохирохгүй. Дахин дарвал тэмдэглэгээг арилгана.', tri: 'Бүтэн 2 дээжийг 2 өөр даралтаар турших. Үр дүн нь 3 дээжтэйгээс бага нарийвчлалтай.', ucs: 'Бүтэн 1 дээжээр нэг тэнхлэгийн шахалт хийж, нөгөөг нь нөөцөд үлдээнэ.',
      toP: 'Гол дээжийн зураг нээж, хагарлыг тэмдэглэнэ. Одоогийн тэмдэглэгээ арилна.', toS: 'Зургийн оронд зүссэн 3 дээж гаргана. Бүтэн, гэмтсэнийг нь тэмдэглэнэ.', full: 'Зургийг бүхэлд нь эсвэл зөвхөн дээжийн хэсгийг харуулна.', clr: 'Тэмдэглэсэн бүх хагарал, хаягдлыг арилгана.', whole: 'Дээжид хагарал байхгүй гэж тэмдэглэж, зураглал гаргана.', crack: 'Дарвал энэ тэмдэглэгээг арилгана.'
    },
    en: {
      use: 'Fills in the form below with this suggestion: decision, tests, comment. It does not save the reply.', no: 'Hides this suggestion in this browser only. It does not affect the reply, and you can show it again.', back: 'Shows the hidden suggestion again.', add: 'Adds a sentence to the comment: replace the triaxial with this spare sample.', more: 'Shows step by step what «Use template» changes.',
      order: 'Run the tests in the work order without changes.', existing: 'Run the ordered test with the intact specimens. There may be fewer than ordered.', substitute: 'Run other tests instead of the ordered one. A list of tests appears.', skip: 'Do not run the test asked about on this sample.',
      't-mc': 'Water content of the rock (%). Broken pieces can be used.', 't-dens': 'Mass per unit volume (g/cm³). Needs a small but solid piece.', 't-sg': 'Ratio of the rock density to that of water. Broken pieces can be used.',
      't-bts': 'Tensile strength (MPa). One disc about 3.6 cm thick: needs a solid piece longer than 5 cm.', 't-ucs': 'Compressive strength without confining pressure (MPa). One solid 12.5 cm specimen: a solid piece over 14.5 cm is safe.', 't-tri': 'Strength under confining pressure, at 3 pressures. Three solid 12.5 cm specimens: needs one solid piece over 40 cm.',
      't-dsh': 'Shear strength along a joint surface. Needs a natural joint with an undamaged surface.', 't-slk': 'How much the rock breaks down when wetted and dried (%). Important for clay-rich rock. Broken pieces can be used.', 't-msn': 'Whether moisture makes the rock crack and break down. Important for clay-rich rock. Broken pieces can be used.',
      save: 'Saves the decision, tests and comment as the ETT reply. It goes into the Excel file for the lab.', change: 'Changes the reply and saves a new one. The earlier reply stays in the history.', cancel: 'Closes without saving the changes.',
      bulk: 'Opens a form to give the same reply to all selected questions.', close: 'Closes the selected questions as resolved earlier. Click again to confirm.', rep: 'Downloads the Excel file for the lab. You first choose which questions to include.',
      ok: 'The specimen has no breaks and suits a 12.5 cm test. Click again to clear.', bad: 'The specimen is broken or chipped, so it does not suit compression tests. Click again to clear.', tri: 'Test the 2 intact specimens at 2 pressures. Less accurate than 3 specimens.', ucs: 'UCS on 1 intact specimen; keep the other as a spare.',
      toP: 'Opens the core photo to mark breaks. The current marks are cleared.', toS: 'Shows the 3 cut specimens instead of the photo, to mark intact or damaged.', full: 'Shows the whole photo or only the core.', clr: 'Removes all marked breaks and zones.', whole: 'Marks the sample as having no breaks and draws the plan.', crack: 'Click to remove this mark.'
    }
  };
  (function () {
    let tip = null, on = null, tm = 0;
    const hide = () => { clearTimeout(tm); if (on) on.removeAttribute('aria-describedby'); on = null; if (tip) tip.hidden = true; };
    const show = (b) => {
      const tx = TIPS[document.documentElement.lang === 'en' || (CTX && CTX.lang === 'en') ? 'en' : 'mn'][b.dataset.gt]; if (!tx || !b.isConnected) return;
      if (!tip) { tip = document.createElement('div'); tip.id = 'sgxTip'; tip.className = 'sgx-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
      tip.textContent = tx; tip.hidden = false; on = b; b.setAttribute('aria-describedby', 'sgxTip');
      const r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, above = r.top - h - 8 > 4;
      tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (above ? r.top - h - 8 : r.bottom + 8) + 'px';
    };
    const of = (e) => (e.target && e.target.closest ? e.target.closest('[data-gt]') : null);
    document.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const b = of(e); if (b === on) return; hide(); if (b) tm = setTimeout(() => show(b), 250); });
    document.addEventListener('focusin', (e) => { const b = of(e); if (b && b.matches(':focus-visible')) { hide(); show(b); } });
    document.addEventListener('focusout', hide); document.addEventListener('pointerdown', hide, true); document.addEventListener('click', hide, true); window.addEventListener('scroll', hide, true); document.addEventListener('pointerleave', hide);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  })();

  window.SUGX = {
    parse, RULE,
    prepare(ctx) { CTX = ctx; if (ST === 'idle' && ctx.api && ctx.waiting.length) load(); if (ST === 'ok') build(); },
    all: () => [...OUT.values()],
    head(box) {
      if (!CTX || !CTX.waiting.length) return; const d = document.createElement('div'); d.className = 'sgx-head';
      d.textContent = ST === 'ok' ? fmt(L().sum, [...OUT.values()].filter((s) => s.conf !== 'low').length, [...OUT.values()].filter((s) => s.conf === 'low').length) : ST === 'err' ? fmt(L().err, ERR) : L().wait; box.appendChild(d);
    },
    // h: { form: {dec, tests:Set, cm}, redraw() }
    card(box, x, h) {
      const s = OUT.get(x.sid); if (ST !== 'ok' || !s) return; const t = L();
      const el = (tag, cls, par, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; par.appendChild(n); return n; };
      const no = NO.get(), key = x.sid + '|' + x.nh;
      if (no[key]) { const b = el('button', 'linkbtn sgx-back', box, t.back); b.type = 'button'; b.dataset.gt = 'back'; b.addEventListener('click', () => { delete no[key]; NO.set(no); h.redraw(); }); return; }
      const c = el('section', 'sgx sgx-' + s.conf, box); c.setAttribute('aria-label', t.title);
      const hd = el('div', 'sgx-h', c); el('b', '', hd, t.title); el('span', 'sgx-cf', hd, t[s.conf]); el('span', 'sgx-by', hd, t.by);
      const names = s.tests.map((k) => CTX.tn(k)).join(' + ');
      if (s.dec) el('div', 'sgx-dec', c, s.dec === 'existing' ? t.exist : t.sub + ' → ' + names);
      const fa = s.facts, fx = [fa.cm != null && fmt(t.f.len, fa.cm), fa.cond && fmt(t.f.at, t.f.cond[fa.cond] || fa.cond), fa.pcs && fmt(t.f.now, fmt(t.f.pcs, fa.pcs)), fa.rem != null && fmt(t.f.rem, fa.rem)].filter(Boolean).join(' · ');
      if (fx) el('div', 'sgx-fx', c, fx);
      const list = (ttl, arr, dict, cls) => { if (!arr.length) return; el('div', 'sgx-t', c, ttl); const u = el('ul', cls, c); arr.forEach(([k, ...a]) => el('li', '', u, fmt(dict[k], ...a))); };
      list(t.why, s.why, t.w, ''); list(t.check, s.check, t.c, 'sgx-ck');
      if (s.rep && s.dec !== 'existing') {
        const r = el('div', 'sgx-rep', c), a = [s.lith, t.band[s.b], cnt(s)];
        if (s.rep.st === 'ok') {
          const tx = el('span', '', r); el('b', '', tx, t.rep + ': '); const hr = window.ETT && window.ETT.sampleHref ? window.ETT.sampleHref(s.rep.sid) : '';
          const n = el(hr ? 'a' : 'span', 'ett-slink', tx, s.rep.sid); if (hr) n.href = hr;
          tx.appendChild(document.createTextNode(' · ' + s.rep.from.toFixed(1) + ' м · ' + s.rep.cm + ' см · ' + (s.rep.r || '') + ' — ' + fmt(t.repWhy, ...a)));
          const line = 'Гурван тэнхлэгийг ' + s.rep.sid + ' дээжээр нөхнө.', has = h.form.cm.includes(line), b = el('button', 'btn sgx-b', r, has ? t.added : t.add); b.type = 'button'; b.dataset.gt = 'add'; b.disabled = has;
          b.addEventListener('click', () => { h.form.cm = (h.form.cm.trim() + ' ' + line).trim(); h.redraw(); });
        } else el('span', '', r, fmt(s.rep.st === 'enough' ? t.repEnough : t.repNo, ...a));
      }
      const go = el('div', 'sgx-go', c), row = el('div', 'sgx-row', c);
      if (s.dec) { const b = el('button', 'btn primary sgx-b', go, t.use); b.type = 'button'; b.dataset.gt = 'use'; b.addEventListener('click', () => { const extra = (/Гурван тэнхлэгийг \S+ дээжээр нөхнө\./.exec(h.form.cm) || [''])[0]; h.form.dec = s.dec; h.form.tests = new Set(s.tests); h.form.cm = (s.comment + ' ' + extra).trim(); h.form.auto = s.comment; h.form.cutT = null; h.form.sp = h.form.spDec = h.form.spSig = h.form.mode = null; h.form.sug = true; h.redraw(); }); }
      if (!s.dec) { go.remove(); row.remove(); return; }
      const nb = el('button', 'btn sgx-b', row, t.no); nb.type = 'button'; nb.dataset.gt = 'no'; nb.addEventListener('click', () => { no[key] = 1; NO.set(no); h.redraw(); });
      if (s.alt.length) el('span', 'sgx-alt', row, t.alt + ': ' + s.alt.map((k) => t.a[k]).join(' · '));
      const hp = el('div', 'sgx-hp', go); el('span', '', hp, t.h.line + ' ');
      const mb = el('button', 'linkbtn', hp, t.h.more); mb.type = 'button'; mb.dataset.gt = 'more'; mb.setAttribute('aria-expanded', String(!!h.form.help));
      const hb = el('div', 'sgx-hb', hp), ol = el('ol', '', hb); hb.hidden = !h.form.help; mb.addEventListener('click', () => { h.form.help = hb.hidden; hb.hidden = !hb.hidden; mb.setAttribute('aria-expanded', String(!hb.hidden)); });
      const li = (a, b) => { const q = el('li', '', ol, a); if (b) el('b', '', q, b); };
      li(t.h.dec, t.h.d[s.dec]); if (s.tests.length) li(t.h.tests, names); li(t.h.cm); if (window.CUTX) { const w = CTX.wo.get(x.sid); li(s.p.saw && w && w.o.tri ? t.h.cut : t.h.photo); }
      el('div', '', hb, t.h.end);
      if (h.form.sug) { const m = el('div', 'sgx-ok', c, t.filled); m.setAttribute('role', 'status'); if (window.CUTX && s.dec) cut(c, box, x, s, h); }
    }
  };
})();
