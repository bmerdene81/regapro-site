/* RegaPro · ЭТТ · Лаборатори · «Чанарын хяналт QC/QA» — 26.07.24-ний зөвлөмжийн дагуу давтан турших (DUP) дээжүүд + хадгалалтын нөлөө.
   Шалгуур: 1) UCS литологийн хязгаар · 2) UCS/TS > 30 · 3) Чийг литологийн хязгаар (доод хязгаарыг 1.0 → 0.5% болгосон)
            4) Чийгтэй нягт > 2.8 · 5) Хувийн жин (SSD) > 2.8, эсвэл литологийн медианаас огцом зөрсөн (|x − медиан| > 3 × 1.4826 × MAD, n ≥ 20).
   Анхны утга = DUP-гүй мөрүүдийн дундаж. DUP мөр: лабын дугаар «_D» / «_DUP»-аар төгссөн (эсвэл дээжийн дугаар ийм дагавартай).
   Хугацаа: анхдагчаар 2026-07-24-нөөс хойш туршсан дээж (зөвлөмж «дараагийн цооногоос эхлэн» мөрдөгдөнө).
   Төлөв: open — DUP хийгдээгүй · still — сүүлийн DUP хязгаараас гадуур · short — DUP-д дээж хүрэлцэхгүй (Дээжийн бүртгэлийн Duplicate CM) · ok — DUP-аар хэвийн.
   «Хугацаа хэтэрсэн»: DUP хийгдээгүй (open) мөр LATE_DAYS хоногоос удаан хүлээгдэж байгаа.
   Хадгалалтын нөлөө: дээж авсан огнооноос туршсан огноо хүртэлх хоног (S_DATE → T_DATE) ба чийг, UCS, TS-ийн медиан, литологиор.
   Хурдны шалгалт: speedx.js (window.SPEEDX).
   ctx: { rows (SM.rows), dataOf(oid), inspOf(sid), today, lang, lithName, labOnly(hole), holeRank(hole), onSample(sid), loadLib, saveBlob, stamp } */
(function () {
  'use strict';
  // Нэг тэнхлэг (UCS), MPa — Lab_Test_Result_Checker-ийн жагсаалт (зөвлөмжийн 5 бүлэг + CG, TF, XC, EW, WE)
  const UCS_LIM = { BMS: [7, 30], ZM: [7, 30], CG: [20, 60], CO: [null, 20], EW: [null, 20], WE: [null, 20], GV: [20, 60], MS: [10, 40], ST: [10, 40], XC: [10, 40], SS: [20, 60], TF: [20, 60] };
  // Чийг, % — зөвлөмжийн хүснэгт; доод хязгаар 1.0 → 0.5 (хэрэглэгчийн шийдвэр 2026-12-10)
  const MC_LO = 0.5;
  const MC_LIM = { ST: [MC_LO, 6], SS: [MC_LO, 4], MS: [MC_LO, 4], GV: [MC_LO, 6], TF: [MC_LO, 6], CO: [MC_LO, 6], ZM: [MC_LO, 6], BMS: [MC_LO, 6] };
  const DENS_MAX = 2.8, SG_MAX = 2.8, RATIO_MAX = 30, SG_Z = 3, SG_MIN_N = 20, PHYS_TOL = 0.05;   // хуурай нягт > илэрхий хувийн жин (A_GS) + 0.05 — тодорхой зөрчлийг л тэмдэглэнэ (дундаж зөрүү ~0.02 нь аргын хазайлт)
  // DUP хийхэд шаардлагатай дээжийн урт, см (UCS: Ø61 мм × 2 ≈ 12.5 см; суналтын диск ≈ 3.6 см)
  const NEED_CM = { ucs: 13, ratio: 4, mc: 0, dens: 4, sg: 0 };   // UCS 13 см, суналт 4 см (хэрэглэгч 2026-12-10); ан цавтай хэсэг тооцогдохгүй; TS диск, нягтын цилиндр 4 см; чийг, хувийн жин жижиг хэсэг хангалттай
  const STRENGTH = { ucs: 1, ratio: 1, dens: 1 };   // бүтэн цилиндр/диск шаарддаг — ан цав, бутрал DUP-ийг боломжгүй болгоно
  // Дээжийн бүртгэлийн тэмдэглэл + Duplicate CM → дээжийн байдал
  //  cond: intact · pieces (N хэсэг болсон) · natural (байгалийн хагарал / ан цавтай / босоо хагарал) · crushed (бутарсан, олон жижиг) · other · none
  function parseInsp(ins) {
    const note = String((ins && ins.note) || ''), dup = String((ins && ins.dup) || ''), n = note.toLowerCase().replace(/\s+/g, ' '), d = dup.toLowerCase().replace(/\s+/g, ' ');
    if (!note && !dup) return null;
    let cond = 'other', pcs = null;
    const pm = /(\d+)\s*хэсэг/.exec(n), hm = /(\d+)\s*хагар/.exec(n);
    if (/гэмтэлгүй/.test(n)) cond = 'intact';
    if (pm || hm || /хэсэг болсон/.test(n)) { cond = 'pieces'; pcs = pm ? +pm[1] : hm ? +hm[1] + 1 : 2; }
    if (/байгалийн|босоо хагарал|ан цав ихтэй|^(ан цавтай|хагаралтай)(\.|$| \|)/.test(n)) cond = 'natural';
    if (/бута?р|бутр|олон жижиг|олон хэсэг/.test(n)) cond = 'crushed';
    if (!note) cond = 'none';
    // Duplicate CM: хэсгүүдийн урт (см); «N хэсэг»-ийн тоог уртад тооцохгүй
    const dd = d.replace(/(\d+)\s*хэсэг/g, ' ').replace(/(\d+)\s*см/g, '$1');
    const lens = (dd.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => parseFloat(x.replace(',', '.'))).filter((x) => x > 0 && x < 200);
    const cracked = /ан\s*цав|хагарал/.test(d), yes = /\by(es)?\b|^тийм/.test(d);
    const none = /үлдээгүй|хүрэхгүй|б\.?\s*гүй|боломжгүй/.test(d) || /д[уү][пб][- ]?үлдээгүй|дуб хүрэхгүй|дүп хүрэхгүй/.test(n);
    const no = { ucs: /(нэг|1)\s*тэнхл[эе]г[^.|]*боломжгүй|боломжгүй[^.|]*(нэг|1)\s*тэнхл/.test(n), ts: /суналт[^.|]*боломжгүй|боломжгүй[^.|]*суналт/.test(n), idx: /(чийг|нягт|хувийн жин)[^.|]*боломжгүй/.test(n) };
    return { note, dup, cond, pcs, lens, cracked, yes, none, no };
  }
  // DUP хийх боломж: { ok: true|false|null, why }
  function dupFeas(P, rule) {
    if (!P) return { ok: null, why: 'noinfo' };
    if (P.none) return { ok: false, why: 'nosample' };
    if ((rule === 'ucs' && P.no.ucs) || (rule === 'ratio' && P.no.ts) || ((rule === 'mc' || rule === 'dens' || rule === 'sg') && P.no.idx)) return { ok: false, why: 'lab' };
    const need = NEED_CM[rule];
    if (STRENGTH[rule]) {
      if (P.cond === 'natural') return { ok: false, why: 'natural' };
      if (P.cond === 'crushed') return { ok: false, why: 'crushed' };
      if (P.lens.length) { const m = P.cracked ? 0 : Math.max(...P.lens); return m >= need ? { ok: true, why: 'len' } : { ok: false, why: P.cracked ? 'crackedPiece' : 'short' }; }
      if (P.yes || P.cond === 'intact' || P.cond === 'pieces') return { ok: true, why: P.yes ? 'yes' : 'cond' };
      return { ok: null, why: 'noinfo' };
    }
    return P.cond === 'crushed' ? { ok: true, why: 'crushedIdx', warn: true } : { ok: true, why: 'index' };   // чийг, хувийн жин — жижиг хэсэг ч хангалттай; бутарсан бол анхааруулна
  }
  // Зүүн талын шүүлтүүр самбар (Статистик табынхтай ижил хэв) — speedx.js-д мөн ашиглана
  const SIDE = {
    group: (title, body, extra) => '<div class="qf-g"><div class="qf-gl"><span>' + esc(title) + '</span>' + (extra || '') + '</div>' + body + '</div>',
    radio: (items, attr, cur) => items.map(([v, l, n, c]) => '<button type="button" class="qf-it' + (cur === v ? ' on' : '') + '" ' + attr + '="' + esc(v) + '">' + (c ? '<i class="qf-sw" style="background:' + c + '"></i>' : '') + '<span>' + esc(l) + '</span>' + (n != null ? '<small>' + n + '</small>' : '') + '</button>').join(''),
    checks: (items, attr, sel) => items.map(([v, l, n, c]) => { const on = !sel || sel.has(v); return '<button type="button" class="qf-ck' + (on ? ' on' : '') + (n === 0 ? ' nil' : '') + '" ' + attr + '="' + esc(v) + '" aria-pressed="' + on + '"><i class="qf-bx"></i>' + (c ? '<i class="qf-sw" style="background:' + c + '"></i>' : '') + '<span>' + esc(l) + '</span>' + (n != null ? '<small>' + n + '</small>' : '') + '</button>'; }).join(''),
    allNone: (attr, T) => '<button type="button" class="qf-a" ' + attr + '="all">' + esc(T.selAll) + '</button><button type="button" class="qf-a" ' + attr + '="none">' + esc(T.selNone) + '</button>',
    toggle: (sel, v, all) => { const s = sel ? new Set(sel) : new Set(all); if (s.has(v)) s.delete(v); else s.add(v); return all.every((x) => s.has(x)) ? null : s; },
    pick: (v, all) => (v === 'all' ? null : v === 'none' ? new Set() : null),
    has: (sel, v) => !sel || sel.has(v),
    // Унждаг жагсаалт: хаалттай үед сонголтын хураангуй харагдана; нээлттэй эсэхийг ST.dd-д хадгална
    dropdown: (key, summary, body, open) => '<details class="qf-dd" data-qdd="' + key + '"' + (open ? ' open' : '') + '><summary><span>' + summary + '</span><i aria-hidden="true">▾</i></summary><div class="qf-ddb">' + body + '</div></details>'
  };
  const LATE_DAYS = 14;
  const RULES = ['ucs', 'ratio', 'mc', 'dens', 'sg'];
  const RC = { ucs: '#e07b24', ratio: '#c0563a', mc: '#2a7fd4', dens: '#1f6fb8', sg: '#5b7fa8' };
  const DEC = { ucs: 1, ratio: 1, mc: 2, dens: 2, sg: 2 };
  const ST_ORDER = { open: 0, still: 1, short: 2, ok: 3 };
  const LETTER = '2026-07-24';
  // Хадгалалтын нөлөө
  const BINS = [[0, 60, '≤60'], [61, 90, '61–90'], [91, 120, '91–120'], [121, 180, '121–180'], [181, 240, '181–240'], [241, 1e9, '>240']];
  const SE_TESTS = [['mc', '%', 2], ['ucs', 'MPa', 1], ['bts', 'MPa', 2]];
  const SE_LC = { SS: '#c9a227', ST: '#7a8f3a', MUD: '#6b7a89', HARD: '#d07a2c', COAL: '#2f2f2f', BASE: '#8a5cd1', OTH: '#9aa4ad' };
  // Хадгалалтын нөлөөнд литологийг бүлэглэнэ (хэрэглэгчийн шийдвэр 2026-12-10)
  const LG_ORDER = ['SS', 'ST', 'MUD', 'HARD', 'COAL', 'BASE', 'OTH'];
  const lithGroup = (c) => { c = String(c || '').toUpperCase(); if (!c) return ''; if (c === 'SS' || c === 'ST') return c; if (c === 'MS' || c === 'ZM' || c === 'BMS') return 'MUD'; if (c === 'GV' || c === 'CG') return 'HARD'; if (c === 'CO' || c === 'EW' || c === 'WE') return 'COAL'; if (c === 'TF' || c === 'AND') return 'BASE'; return 'OTH'; };
  const SE_MIN_N = 5;
  const DEPTHS = [[0, 50, '0–50 m'], [50, 300, '50–300 m'], [300, 600, '300–600 m'], [600, 1e9, '>600 m']];
  const depthKey = (z) => { if (z == null || !(z >= 0)) return ''; const b = DEPTHS.find(([lo, hi]) => z >= lo && z < hi); return b ? b[2] : ''; };

  const TX = {
    mn: {
      lg: { SS: 'Элсэн чулуу', ST: 'Алевролит', MUD: 'Аргиллит', HARD: 'Хатуу чулуулаг', COAL: 'Нүүрс', BASE: 'Суурь чулуулаг', OTH: 'Бусад' },
      side: { per: 'Хугацаа', rule: 'Шалгуур', st: 'Төлөв', holes: 'Цооног', depth: 'Гүн', test: 'Туршилт', all: 'Бүгд', noDepth: 'Гүн тодорхойгүй', lith: 'Литологи', hard: 'Хатуулаг', noVal: 'Тодорхойгүй', allHoles: (n) => 'Бүх цооног (' + n + ')', nSel: (k, n) => k + ' / ' + n + ' цооног сонгосон' }, selAll: 'Бүгд', selNone: 'Арилгах',
      hNeed: 'Хэрэгтэй урт', hHave: 'Байгаа урт', small: 'жижиг', crk: 'ан цавтай', noLeft: 'үлдээгүй',
      vr: 'Зөвлөмж', vq: 'Давтан турших дээж', vs: 'Хадгалалтын нөлөө', vv: 'Хурдны шалгалт',
      rec: { h: 'Туршилтын төлөвлөгөөнд оруулах зөвлөмж · 26.07.24', sub: 'Дупликат дээжийн шинжилгээ, чанарын хяналт. Дараагийн цооногоос эхлэн мөрдөнө.', auto: 'Автоматаар шалгана', man: 'Лабораторид хянана',
        t: ['Нэг тэнхлэгийн шахалтын бат бөх (UCS)', 'Суналтын бат бөх (TS)', 'Чийгийн агууламж', 'Нягт', 'Хувийн жин (SSD)', 'Гурван тэнхлэгийн шахалтын бат бөх', 'Шилжилтийн бат бөх', 'DUP хийх боломж, хугацаа'],
        d: ['Литологийн бүлгийн UCS-ийн маш бага, маш өндөр утгыг давтан туршина. Хязгаарыг доорх хүснэгтээр (лабораторийн шалгагч програмын жагсаалт).',
          'TS-ийг UCS хийсэн дээжид дагалдуулан хийнэ. UCS / TS > 30 бол TS-ийг дупликат дээж дээр дахин туршина (_001_DUP). Харьцаа 30-аас их хэвээр бол _002_DUP гэх мэтээр найдвартай болтол үргэлжлүүлнэ.',
          'Литологийн бүлгийн хязгаараас хэтэрсэн бол дупликат дээж дээр дахин тодорхойлно («_DUP»).',
          'Чийгтэй нягт (DEN_MO) 2.8 г/см³-ээс их бол дупликат дээж дээр давтана.',
          'Хувийн жин 2.8-аас их, эсвэл литологийн хүрээнээс мэдэгдэхүйц зөрүүтэй бол дупликат дээж дээр давтана. Мөн хуурай нягт илэрхий хувийн жингээс (A_GS) 0.05-аас их бол физик зөрчил гэж тэмдэглэнэ.',
          'Хөндлөн даралтыг захиалгын хуудасны дагуу. Ан цав, хагарал, бутрал илэрсэн дээжийг тэмдэглэж, захиалагчтай зөвшилцөнө; цаашид ан цавтай дээжийг оруулахгүй.',
          'Боловсруулалтад зөвхөн эцсийн үр дүнг бус, бүх хэмжилтийг (ачаалал–шилжилт, хүчдэл) график хэлбэрээр тусгана.',
          'Дээжийн бүртгэлийн тэмдэглэл, Duplicate CM-ээр: байгалийн хагаралтай, бутарсан, «DUP үлдээгүй», лаб «боломжгүй» бол DUP боломжгүй. Хэсэг болсон бол хамгийн урт ан цавгүй хэсэг UCS ≥ 13 см, TS, нягт ≥ 4 см; чийг, хувийн жинд жижиг хэсэг хангалттай. 14 хоногоос удаан DUP хүлээгдэж буй бол «Хугацаа хэтэрсэн».'] },
      per: { after: '26.07.24-нөөс хойш', all: 'Бүх хугацаа' }, perNote: 'Зөвлөмж гарснаас хойш туршсан дээжүүд', perAll: 'Зөвлөмжөөс өмнөх туршилтууд ч орсон',
      r: { ucs: 'Нэг тэнхлэгийн шахалтын бат бөх (UCS)', ratio: 'UCS / TS харьцаа', mc: 'Чийгийн агууламж', dens: 'Чийгтэй нягт', sg: 'Хувийн жин (SSD)' },
      rs: { ucs: 'литологийн хязгаараас гадуур', ratio: 'харьцаа 30-аас их', mc: 'литологийн хязгаараас гадуур', dens: '2.8 г/см³-ээс их', sg: '2.8-аас их · литологиосоо зөрсөн · физик зөрчил' },
      flagged: 'давтан турших', of: (n) => n + ' дээж шалгасан', none: 'Илэрсэнгүй',
      ks: { open: 'хүлээгдэж буй', late: '↳ ' + LATE_DAYS + '+ хоног', still: 'хэвийн бус', short: 'DUP боломжгүй', ok: 'хэвийн болсон' },
      kOpen: (n) => n + ' хүлээгдэж буй', kLate: (n) => n + ' нь ' + LATE_DAYS + '+ хоног', kOk: (n) => n + ' хэвийн болсон', kStill: (n) => n + ' хэвийн бус хэвээр', kShort: (n) => n + ' дээж хүрэлцэхгүй',
      all: 'Бүгд', late: 'Хугацаа хэтэрсэн',
      st: { open: 'DUP хүлээгдэж буй', ok: 'DUP-аар хэвийн', still: 'Хэвийн бус хэвээр', short: 'DUP боломжгүй' },
      stLong: { open: 'Давтан туршилт хийгдээгүй', ok: 'Давтан туршилтаар хэвийн болсон', still: 'Давтан туршилт хийсэн ч хэвийн бус — дахин DUP шаардлагатай', short: 'Дээжийн бүртгэлийн тэмдэглэл, Duplicate CM-ээр DUP хийх боломжгүй' },
      allHoles: 'Бүх цооног', search: 'Дээжээр хайх', reset: 'Цэвэрлэх', rows: (n, m) => (n === m ? m + ' мөр' : n + ' / ' + m + ' мөр'),
      h: { sid: 'Дээж', hole: 'Цооног', lith: 'Литологи', rule: 'Шалгуур', val: 'Анхны утга', lim: 'Хязгаар', dup: 'DUP үр дүн', cm: 'Дээжийн байдал', wait: 'Хүлээсэн', st: 'Төлөв' },
      days: (n) => n + ' хоног', cm: 'см',
      cond: { intact: 'Гэмтэлгүй', pieces: (n) => n + ' хэсэг болсон', natural: 'Байгалийн хагарал / ан цав', crushed: 'Бутарсан', other: 'Бусад тэмдэглэл', none: 'Тэмдэглэлгүй' },
      why: { len: 'урт хүрнэ', yes: 'Duplicate CM: Yes', cond: 'тэмдэглэлээр', index: 'жижиг хэсэг хангалттай', crushedIdx: 'бутарсан — үр дүн эргэлзээтэй байж болно', nosample: 'DUP дээж үлдээгүй', lab: 'лаб: туршилт хийх боломжгүй', natural: 'байгалийн хагаралтай', crushed: 'бутарсан', crackedPiece: 'үлдсэн хэсэг ан цавтай', short: (n) => 'урт хүрэхгүй (≥ ' + n + ' см)', noinfo: 'бүртгэлд мэдээлэл алга' },
      phys: (d, a) => 'ρd ' + d + ' > A_GS ' + a + ' · физик зөрчил',
      fz: 'DUP хийх боломж', fzSub: 'давтан турших шаардлагатай (хэвийн болоогүй) дээжүүд · Дээжийн бүртгэлийн тэмдэглэл, Duplicate CM-ээр', fzOk: 'Боломжтой', fzNo: 'Боломжгүй', fzUnk: 'Мэдээлэлгүй',
      nt: 'Дээжийн бүртгэлийн тэмдэглэл', ntSub: (n) => 'бүх ' + n + ' дээж', ntPc: 'хэсгийн тоогоор',
      noRows: 'Энэ шүүлтүүрээр давтан турших дээж алга.', more: (n) => 'Цааш ' + n + ' мөр',
      lims: 'Шалгуурын хязгаар', limsSub: '26.07.24-ний зөвлөмж · UCS-д лабораторийн шалгагч програмын жагсаалт',
      lith: 'Литологи', lo: 'Доод', hi: 'Дээд', noLim: 'байхгүй',
      mcNote: 'Зөвлөмжид доод хязгаар 1.0% — хадгалалтын үед хатаж буйг тооцож 0.5% болгосон. Хүснэгтэд байхгүй литологийг шалгахгүй.',
      ratioTxt: 'UCS / TS > 30 бол TS-ийг дупликат дээж дээр дахин турших (_001_DUP, _002_DUP …)',
      densTxt: 'Чийгтэй нягт (DEN_MO) > 2.8 г/см³', sgTxt: 'Хувийн жин (SSD) > 2.8, литологийн медианаас 3 × MAD-аас их зөрсөн (тухайн литологид ≥ 20 дээж), эсвэл хуурай нягт (DEN_DR) илэрхий хувийн жингээс (A_GS) 0.05-аас их — физикийн хувьд боломжгүй тул нягт эсвэл хувийн жингийн аль нэг нь буруу',
      cmTxt: 'DUP хийх боломж: Дээжийн бүртгэлийн тэмдэглэл ба Duplicate CM. Байгалийн хагаралтай, бутарсан, «DUP үлдээгүй», лаб «боломжгүй» гэсэн бол боломжгүй. Хэсэг болсон бол хамгийн урт ан цавгүй хэсэг UCS ≥ 13 см, TS, нягт ≥ 4 см байх ёстой; чийг, хувийн жинд жижиг хэсэг хангалттай. «Хугацаа хэтэрсэн»: ' + LATE_DAYS + ' хоногоос удаан DUP хүлээгдэж буй.',
      sgLim: (lo, hi) => '≤ 2.8 · ' + lo + '–' + hi,
      skip: (n, r) => r + ': ' + n + ' дээж литологи эсвэл хязгааргүй тул шалгагдаагүй',
      noDens: 'Чийгтэй нягтын (DEN_MO) өгөгдөл олдсонгүй — нягтын шалгалт хийгдсэнгүй.',
      labOnly: 'зөвхөн лаб', excel: 'Excel', file: 'qc_dup',
      xs: 'QC_DUP', xr: { need: 'Шаардлагатай урт, см', have: 'Байгаа урт, см', sid: 'Дээж', hole: 'Цооног', from: 'FROM', lith: 'Литологи', rule: 'Шалгуур', val: 'Анхны утга', lim: 'Хязгаар', dup: 'DUP үр дүн', n: 'DUP тоо', cm: 'Дээжийн байдал', fz: 'DUP боломж', note: 'Бүртгэлийн тэмдэглэл', dcm: 'Duplicate CM', wait: 'Хүлээсэн хоног', st: 'Төлөв' },
      se: {
        sub: 'Дээж авснаас туршсан хүртэлх хоног (S_DATE → T_DATE) · литологи бүрийн медиан · ≥ ' + SE_MIN_N + ' дээжтэй цэгийг харуулна (гүн сонгосон үед ≥ 3, цөөн дээжтэйг бүдэг) · шугам хоосон хугацааг алгасна',
        t: { mc: 'Чийгийн агууламж', ucs: 'Нэг тэнхлэгийн шахалтын бат бөх (UCS)', bts: 'Суналтын бат бөх (TS)' },
        x: 'Хадгалсан хоног', all: 'Бүгд', n: 'n', med: 'Медиан', ch: 'Өөрчлөлт', chTip: 'Эхний ба сүүлийн бүлгийн медианы зөрүү',
        kpi: (n, med, mx) => n + ' дээж · медиан ' + med + ' хоног · хамгийн урт ' + mx + ' хоног', noDate: (n) => n + ' дээжид дээж авсан огноо байхгүй тул ороогүй',
        rho: 'Хамаарал (Spearman ρ)', rhoTip: 'Хадгалсан хоног ба утгын эрэмбийн хамаарал: −1…+1, 0 орчим бол хамааралгүй',
        none: 'Хадгалалтын хугацаа тооцох өгөгдөл алга.', grp: 'Литологиор',
        zAll: 'Бүх гүн', depth: 'Гүн (FROM)', zU: (z) => z.replace(' m', ' м')
      }
    },
    en: {
      lg: { SS: 'Sandstone', ST: 'Siltstone', MUD: 'Mudstone', HARD: 'Hard rock', COAL: 'Coal', BASE: 'Base', OTH: 'Other' },
      side: { per: 'Period', rule: 'Check', st: 'Status', holes: 'Holes', depth: 'Depth', test: 'Test', all: 'All', noDepth: 'No depth', lith: 'Lithology', hard: 'Hardness', noVal: 'Unknown', allHoles: (n) => 'All holes (' + n + ')', nSel: (k, n) => k + ' of ' + n + ' holes selected' }, selAll: 'All', selNone: 'None',
      hNeed: 'Length needed', hHave: 'Length avail.', small: 'small', crk: 'cracked', noLeft: 'none left',
      vr: 'Recommendation', vq: 'Samples to re-test', vs: 'Storage effect', vv: 'Speed checks',
      rec: { h: 'Recommendation for the test plan · 26.07.24', sub: 'Duplicate sample testing and quality control. Applies from the next hole onward.', auto: 'Checked automatically', man: 'Reviewed at the lab',
        t: ['Uniaxial compressive strength (UCS)', 'Tensile strength (TS)', 'Moisture content', 'Density', 'Specific gravity (SSD)', 'Triaxial compressive strength', 'Direct shear strength', 'DUP feasibility and timing'],
        d: ['Re-test very low and very high UCS values for each lithology group. Limits as below (lab checker program list).',
          'Run TS on samples that had UCS. If UCS / TS > 30, re-test TS on a duplicate (_001_DUP). If still above 30, continue with _002_DUP and so on until reliable.',
          'If moisture is outside the lithology range, re-test on a duplicate («_DUP»).',
          'If bulk density (DEN_MO) is above 2.8 g/cm³, re-test on a duplicate.',
          'If SG is above 2.8 or clearly outside the lithology range, re-test on a duplicate. Dry density more than 0.05 above apparent SG (A_GS) is also flagged as a physical conflict.',
          'Use the confining pressures in the work order. Record cracks or crushing before testing and agree with the client; do not test cracked samples in future.',
          'Report all measurements (load–displacement, stress) as charts, not only the final result.',
          'From the inspection note and Duplicate CM: natural fracture, crushed, «no DUP left» or a lab «not possible» note means no DUP. If broken into pieces, the longest uncracked piece must be UCS ≥ 13 cm, TS and density ≥ 4 cm; moisture and SG can use small pieces. DUP pending over 14 days is «Overdue».'] },
      per: { after: 'Since 26.07.24', all: 'All time' }, perNote: 'Samples tested after the recommendation was issued', perAll: 'Includes tests from before the recommendation',
      r: { ucs: 'Uniaxial (UCS)', ratio: 'UCS / TS ratio', mc: 'Moisture content', dens: 'Bulk density', sg: 'Specific gravity (SSD)' },
      rs: { ucs: 'outside the lithology range', ratio: 'ratio above 30', mc: 'outside the lithology range', dens: 'above 2.8 g/cm³', sg: 'above 2.8 · off its lithology · physical conflict' },
      flagged: 'to re-test', of: (n) => n + ' samples checked', none: 'None found',
      ks: { open: 'pending', late: '↳ ' + LATE_DAYS + '+ days', still: 'still off', short: 'no DUP', ok: 'resolved' },
      kOpen: (n) => n + ' pending', kLate: (n) => n + ' of them ' + LATE_DAYS + '+ days', kOk: (n) => n + ' resolved', kStill: (n) => n + ' still out of range', kShort: (n) => n + ' not enough sample',
      all: 'All', late: 'Overdue',
      st: { open: 'DUP pending', ok: 'Resolved by DUP', still: 'Still out of range', short: 'DUP not possible' },
      stLong: { open: 'Duplicate test not done yet', ok: 'Duplicate test is within range', still: 'Duplicate done but still out of range — another DUP needed', short: 'The inspection note or Duplicate CM shows a DUP cannot be run' },
      allHoles: 'All holes', search: 'Search sample', reset: 'Clear', rows: (n, m) => (n === m ? m + ' rows' : n + ' / ' + m + ' rows'),
      h: { sid: 'Sample', hole: 'Hole', lith: 'Lithology', rule: 'Check', val: 'Original', lim: 'Range', dup: 'DUP results', cm: 'Sample condition', wait: 'Waiting', st: 'Status' },
      days: (n) => n + ' days', cm: 'cm',
      cond: { intact: 'Intact', pieces: (n) => 'broken into ' + n + ' pieces', natural: 'Natural fracture / cracks', crushed: 'Crushed', other: 'Other note', none: 'No note' },
      why: { len: 'long enough', yes: 'Duplicate CM: Yes', cond: 'from the note', index: 'small piece is enough', crushedIdx: 'crushed — result may be unreliable', nosample: 'no DUP sample left', lab: 'lab: test not possible', natural: 'natural fracture', crushed: 'crushed', crackedPiece: 'remaining piece cracked', short: (n) => 'too short (≥ ' + n + ' cm)', noinfo: 'no info in the record' },
      phys: (d, a) => 'ρd ' + d + ' > A_GS ' + a + ' · physically impossible',
      fz: 'Can a DUP be run?', fzSub: 'samples still needing a re-test · from the inspection note and Duplicate CM', fzOk: 'Possible', fzNo: 'Not possible', fzUnk: 'No info',
      nt: 'Inspection notes', ntSub: (n) => 'all ' + n + ' samples', ntPc: 'by piece count',
      noRows: 'No samples to re-test with these filters.', more: (n) => 'Show ' + n + ' more rows',
      lims: 'Check limits', limsSub: '26.07.24 recommendation · UCS uses the lab checker program list',
      lith: 'Lithology', lo: 'Lower', hi: 'Upper', noLim: 'none',
      mcNote: 'The recommendation sets the lower limit at 1.0% — lowered to 0.5% to allow for drying in storage. Lithologies not in the table are not checked.',
      ratioTxt: 'If UCS / TS > 30, re-test TS on a duplicate (_001_DUP, _002_DUP …)',
      densTxt: 'Bulk density (DEN_MO) > 2.8 g/cm³', sgTxt: 'Specific gravity (SSD) > 2.8, more than 3 × MAD from its lithology median (lithologies with ≥ 20 samples), or dry density (DEN_DR) more than 0.05 above apparent SG (A_GS) — physically impossible, so either density or SG is wrong',
      cmTxt: 'DUP possible: from the inspection note and Duplicate CM. Natural fracture, crushed, «no DUP left» or a lab «not possible» note means no DUP. If broken into pieces, the longest uncracked piece must be UCS ≥ 13 cm, TS and density ≥ 4 cm; moisture and SG can use small pieces. «Overdue»: DUP pending for more than ' + LATE_DAYS + ' days.',
      sgLim: (lo, hi) => '≤ 2.8 · ' + lo + '–' + hi,
      skip: (n, r) => n + ' samples not checked for ' + r + ' (no lithology or no limit)',
      noDens: 'No bulk density (DEN_MO) data found — density check skipped.',
      labOnly: 'lab only', excel: 'Excel', file: 'qc_dup',
      xs: 'QC_DUP', xr: { need: 'Length needed, cm', have: 'Length available, cm', sid: 'Sample', hole: 'Hole', from: 'FROM', lith: 'Lithology', rule: 'Check', val: 'Original', lim: 'Range', dup: 'DUP results', n: 'DUP count', cm: 'Sample condition', fz: 'DUP possible', note: 'Inspection note', dcm: 'Duplicate CM', wait: 'Days waiting', st: 'Status' },
      se: {
        sub: 'Days from sampling to testing (S_DATE → T_DATE) · median by lithology · points with ≥ ' + SE_MIN_N + ' samples (≥ 3 when a depth is selected; small ones faded) · lines skip empty periods',
        t: { mc: 'Moisture content', ucs: 'Uniaxial (UCS)', bts: 'Tensile strength (TS)' },
        x: 'Days in storage', all: 'All', n: 'n', med: 'Median', ch: 'Change', chTip: 'Median of the last group minus the first',
        kpi: (n, med, mx) => n + ' samples · median ' + med + ' days · longest ' + mx + ' days', noDate: (n) => n + ' samples have no sampling date and are left out',
        rho: 'Correlation (Spearman ρ)', rhoTip: 'Rank correlation of days in storage and the value: −1…+1, near 0 means no link',
        none: 'No data to work out storage time.', grp: 'By lithology',
        zAll: 'All depths', depth: 'Depth (FROM)', zU: (z) => z
      }
    }
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { if (v == null || v === '') return null; const x = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null; };
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const lithKey = (l) => String(l || '').trim().toUpperCase().split(/[ ,;/]/)[0];
  const DUP_SID = /[-_ ]*(?:DUP|D)\d*$/i;
  const baseSid = (sid) => String(sid || '').trim().toUpperCase().replace(/\s+/g, '').replace(DUP_SID, '');
  const isDup = (r) => DUP_SID.test(String(r.sid || '').trim()) || /DUP/i.test(r.lab || '') || /[-_]D$/i.test(String(r.lab || '').trim());
  const fmtN = (v, d) => (v == null ? '–' : (+v).toFixed(d));
  const limTxt = (lo, hi, u) => (lo == null ? '≤ ' + hi : hi == null ? '≥ ' + lo : lo + '–' + hi) + (u ? ' ' + u : '');
  const outside = (v, lo, hi) => v != null && ((lo != null && v < lo) || (hi != null && v > hi));
  const dDiff = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : null);
  function findKey(d, re) { if (!d) return null; const k = Object.keys(d).find((x) => re.test(x)); return k ? d[k] : null; }

  // Туршилт бүрийн мөрийг дээжээр бүлэглэнэ: { base → { orig: [мөр], dup: [мөр] } }
  function groupRows(rows, k) {
    const m = new Map();
    rows.forEach((r) => {
      if (r.k !== k || !r.sid) return;
      const b = baseSid(r.sid); let g = m.get(b); if (!g) { g = { base: b, orig: [], dup: [] }; m.set(b, g); }
      (isDup(r) ? g.dup : g.orig).push(r);
    });
    m.forEach((g) => g.dup.sort((a, b) => String(a.td || '').localeCompare(String(b.td || '')) || String(a.lab || '').localeCompare(String(b.lab || '')) || (a.oid || 0) - (b.oid || 0)));
    return m;
  }
  const info = (g) => {
    const r = g.orig[0] || g.dup[0] || {}, l = (g.orig.find((x) => x.lith) || g.dup.find((x) => x.lith) || {}).lith || '';
    return { sid: r.sid ? String(r.sid).replace(DUP_SID, '') : g.base, hole: r.hole || '', fr: r.fr, lith: l, td: g.orig.map((x) => x.td).filter(Boolean).sort()[0] || '' };
  };

  function compute(ctx) {
    const rows = ctx.rows, out = [], checked = { ucs: [], ratio: [], mc: [], dens: [], sg: [] }, skipped = {}, val = (r) => num(r.v), tdOf = (g) => info(g).td;
    let densMissing = false;
    // Мөр нэмэх: DUP-ийн утга, сүүлийн DUP-ийн огноо, дээж хүрэлцэх эсэх, хүлээсэн хоног
    const push = (I, rule, v, lim, dupRows, dupVal, bad, extra) => {
      const ds = dupRows.map((r) => ({ v: dupVal(r), td: r.td })).filter((x) => x.v != null), dups = ds.map((x) => x.v);
      const P = parseInsp(ctx.inspOf(I.sid)), F = dupFeas(P, rule), need = NEED_CM[rule];
      let st = !dups.length ? 'open' : bad(dups[dups.length - 1]) ? 'still' : 'ok';
      if (st !== 'ok' && F.ok === false) st = 'short';
      const since = st === 'still' ? (ds[ds.length - 1].td || I.td) : I.td;
      const wait = st === 'open' || st === 'still' ? dDiff(since, ctx.today) : null;
      out.push(Object.assign(I, { rule, val: v, lim, dups, st, P, F, need, wait, late: st === 'open' && wait != null && wait > LATE_DAYS, extra }));
    };
    // 1) UCS — литологийн хязгаар
    const ucsG = groupRows(rows, 'ucs'); skipped.ucs = 0;
    ucsG.forEach((g) => {
      const o = mean(g.orig.map(val).filter((x) => x != null)); if (o == null) return;
      const I = info(g), L = UCS_LIM[lithKey(I.lith)];
      if (!L) { skipped.ucs++; return; }
      checked.ucs.push(I.td);
      const bad = (v) => outside(v, L[0], L[1]);
      if (bad(o)) push(I, 'ucs', o, limTxt(L[0], L[1], 'MPa'), g.dup, val, bad);
    });
    // 2) UCS / TS > 30 — TS-ийг DUP дээр давтана
    const btsG = groupRows(rows, 'bts');
    ucsG.forEach((g, b) => {
      const u = mean(g.orig.map(val).filter((x) => x != null)), t = btsG.get(b); if (u == null || !t) return;
      const ts = mean(t.orig.map(val).filter((x) => x != null && x > 0)); if (ts == null) return;
      checked.ratio.push(tdOf(g));
      const ratio = u / ts, bad = (v) => v > RATIO_MAX;
      if (bad(ratio)) push(info(g), 'ratio', ratio, '≤ ' + RATIO_MAX, t.dup, (r) => { const x = val(r); return x != null && x > 0 ? u / x : null; }, bad, { ucs: u, ts });
    });
    // 3) Чийг — литологийн хязгаар
    const mcG = groupRows(rows, 'mc'); skipped.mc = 0;
    mcG.forEach((g) => {
      const o = mean(g.orig.map(val).filter((x) => x != null)); if (o == null) return;
      const I = info(g), L = MC_LIM[lithKey(I.lith)];
      if (!L) { skipped.mc++; return; }
      checked.mc.push(I.td);
      const bad = (v) => outside(v, L[0], L[1]);
      if (bad(o)) push(I, 'mc', o, limTxt(L[0], L[1], '%'), g.dup, val, bad);
    });
    // 4) Чийгтэй нягт (DEN_MO) > 2.8
    const dv = (r) => num(findKey(ctx.dataOf(r.oid), /^den_mo$/i));
    const densG = groupRows(rows, 'dens'); let densAny = false;
    densG.forEach((g) => {
      const o = mean(g.orig.map(dv).filter((x) => x != null)); if (o == null) return;
      densAny = true; checked.dens.push(tdOf(g));
      const bad = (v) => v > DENS_MAX;
      if (bad(o)) push(info(g), 'dens', o, '≤ ' + DENS_MAX + ' g/cm³', g.dup, dv, bad);
    });
    if (densG.size && !densAny) densMissing = true;
    // 5) Хувийн жин (SSD) > 2.8, эсвэл литологийн медианаас огцом зөрсөн
    const sgG = groupRows(rows, 'sg'), sgV = [];
    sgG.forEach((g) => { const o = mean(g.orig.map(val).filter((x) => x != null)); if (o != null) sgV.push({ g, o, I: info(g) }); });
    const sgBand = new Map();
    [...new Set(sgV.map((x) => lithKey(x.I.lith)).filter(Boolean))].forEach((L) => {
      const v = sgV.filter((x) => lithKey(x.I.lith) === L).map((x) => x.o); if (v.length < SG_MIN_N) return;
      const m = median(v), mad = median(v.map((x) => Math.abs(x - m))) * 1.4826; if (!mad) return;
      sgBand.set(L, [m - SG_Z * mad, m + SG_Z * mad]);
    });
    // Хуурай нягт (DEN_DR) > илэрхий хувийн жин (A_GS) — физикийн хувьд боломжгүй
    const ddOf = new Map(); densG.forEach((g, b) => { const v = mean(g.orig.map(val).filter((x) => x != null)); if (v != null) ddOf.set(b, v); });
    const agOf = (r) => num(findKey(ctx.dataOf(r.oid), /^a_gs$/i));
    sgV.forEach(({ g, o, I }) => {
      checked.sg.push(I.td);
      const B = sgBand.get(lithKey(I.lith)), dd = ddOf.has(g.base) ? ddOf.get(g.base) : null, ag = mean(g.orig.map(agOf).filter((x) => x != null));
      const phys = dd != null && ag != null && dd > ag + PHYS_TOL, bad = (v) => v > SG_MAX || (!!B && (v < B[0] || v > B[1]));
      if (bad(o) || phys) push(I, 'sg', o, (B ? TX.mn.sgLim(B[0].toFixed(2), B[1].toFixed(2)) : '≤ ' + SG_MAX), g.dup, val, (v) => bad(v) || (phys && v === o), phys ? { dd, ag } : null);
    });
    return { list: out, checked, skipped, densMissing, sgBand };
  }

  // ---------- Хадгалалтын нөлөө ----------
  function rankArr(a) { const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = new Array(a.length); let i = 0; while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const rr = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = rr; i = j + 1; } return r; }
  function spearman(xs, ys) {
    if (xs.length < 10) return null;
    const rx = rankArr(xs), ry = rankArr(ys), n = xs.length, mx = (n + 1) / 2;
    let c = 0, vx = 0, vy = 0; for (let i = 0; i < n; i++) { c += (rx[i] - mx) * (ry[i] - mx); vx += (rx[i] - mx) ** 2; vy += (ry[i] - mx) ** 2; }
    return vx && vy ? c / Math.sqrt(vx * vy) : null;
  }
  // Хадгалалтын нөлөөний статистик: өгсөн цэгүүдээр (гүнээр шүүсний дараа) дахин тооцно
  function seStats(pts) {
    const liths = [...new Set(pts.map((p) => p.l).filter(Boolean))].map((l) => [l, pts.filter((p) => p.l === l).length]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const series = (ps) => BINS.map(([lo, hi]) => { const v = ps.filter((p) => p.d >= lo && p.d <= hi).map((p) => p.v); return { n: v.length, m: median(v) }; });
    const ds = pts.map((p) => p.d).sort((a, b) => a - b);
    return { pts, liths, all: series(pts), by: new Map(liths.map((l) => [l, series(pts.filter((p) => p.l === l))])),
      rho: spearman(pts.map((p) => p.d), pts.map((p) => p.v)), rhoBy: new Map(liths.map((l) => { const q = pts.filter((p) => p.l === l); return [l, spearman(q.map((p) => p.d), q.map((p) => p.v))]; })),
      dMed: ds.length ? ds[ds.length >> 1] : null, dMax: ds.length ? ds[ds.length - 1] : null };
  }
  function storage(ctx) {
    const out = {};
    SE_TESTS.forEach(([k]) => {
      const pts = [], noDate = new Set();
      groupRows(ctx.rows, k).forEach((g) => {
        const vs = g.orig.map((r) => num(r.v)).filter((x) => x != null); if (!vs.length) return;
        const r0 = g.orig.find((r) => r.sd && r.td) || g.orig[0], d = dDiff(r0.sd, r0.td);
        if (d == null || d < 0) { noDate.add(g.base); return; }
        const lc = lithKey((g.orig.find((x) => x.lith) || {}).lith);
        pts.push({ d, v: mean(vs), c: lc, l: lithGroup(lc), z: depthKey(num(r0.fr)), fr: num(r0.fr), h: r0.hole || '', r: ctx.hardOf ? ctx.hardOf(r0.sid, r0.hole, r0.fr) : null });
      });
      out[k] = Object.assign(seStats(pts), { allPts: pts, noDate: noDate.size });
    });
    return out;
  }
  function chartSvg(S, k, unit, dec, T, grp, minN) {
    minN = minN || SE_MIN_N;
    const W = 560, H = 250, m = { l: 46, r: 14, t: 14, b: 40 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const lines = [['ALL', S.all, '#12344a', 2.6, '4 3']].concat(grp.map((g) => [g.name, g.s, g.col, 1.8, '']));
    const vals = []; lines.forEach(([, s]) => s.forEach((p) => { if (p.n >= minN && p.m != null) vals.push(p.m); }));
    if (!vals.length) return '<p class="hint2">' + esc(T.se.none) + '</p>';
    let lo = Math.min(...vals), hi = Math.max(...vals); const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.1 || 1; lo = Math.max(0, lo - pad); hi += pad;
    const x = (i) => m.l + (i + 0.5) * pw / BINS.length, y = (v) => m.t + ph - (v - lo) / (hi - lo) * ph;
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4, yy = y(v).toFixed(1); g += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '" stroke="#eef1f4"/><text x="' + (m.l - 6) + '" y="' + (+yy + 4) + '" text-anchor="end" font-size="11" fill="#5b6670">' + v.toFixed(dec >= 2 ? 1 : 0) + '</text>'; }
    BINS.forEach((b, i) => { g += '<text x="' + x(i).toFixed(1) + '" y="' + (H - m.b + 16) + '" text-anchor="middle" font-size="11" fill="#5b6670">' + esc(b[2]) + '</text>'; });
    g += '<text x="' + (m.l + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#8a949c">' + esc(T.se.x) + '</text>';
    g += '<text x="12" y="' + (m.t + ph / 2) + '" text-anchor="middle" font-size="11" fill="#8a949c" transform="rotate(-90 12 ' + (m.t + ph / 2) + ')">' + esc(unit) + '</text>';
    lines.forEach(([name, s, col, w, dash]) => {
      // Хоосон хугацааг алгасаж нэг үргэлжилсэн шугам болгоно; цөөн дээжтэй цэгийг бүдэг харуулна
      const p = s.map((q, i) => (q.n >= minN && q.m != null ? [x(i), y(q.m), q] : null));
      let d = ''; p.filter(Boolean).forEach((q, i) => { d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); });
      if (d) g += '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linejoin="round"/>';
      p.forEach((q) => { if (q) g += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (name === 'ALL' ? 3.6 : 3) + '" fill="#fff" stroke="' + col + '" stroke-width="1.8"' + (q[2].n < SE_MIN_N ? ' opacity="0.45"' : '') + '><title>' + esc((name === 'ALL' ? T.se.all : name) + ' · ' + T.se.med + ' ' + q[2].m.toFixed(dec) + ' ' + unit + ' · n ' + q[2].n) + '</title></circle>'; });
    });
    return '<svg class="qx-se-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(T.se.t[k]) + '">' + g + '</svg>';
  }
  // Хоёр бариултай гулсуур: k = 'd' (гүн) | 'r' (хатуулаг); cur = [a, b] эсвэл null (бүгд)
  function rangeSl(k, min, max, step, cur, fmt, unit, T) {
    const D = cur || [min, max], pc = (v) => ((v - min) / (max - min) * 100).toFixed(1);
    return '<div class="qf-rng" data-k="' + k + '" data-min="' + min + '" data-max="' + max + '" data-u="' + esc(unit) + '"><div class="qf-rv"><b data-qdl>' + esc(fmt(D[0]) + '–' + fmt(D[1]) + (unit ? ' ' + unit : '')) + '</b>' + (cur ? '<button type="button" class="qf-a" data-qrr="' + k + '">' + esc(T.selAll) + '</button>' : '') + '</div>'
      + '<div class="qf-rt"><i style="left:' + pc(D[0]) + '%;right:' + (100 - pc(D[1])) + '%"></i>'
      + '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + D[0] + '" data-qd="0" aria-label="min">'
      + '<input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + D[1] + '" data-qd="1" aria-label="max"></div></div>';
  }
  function renderStorage(T, ctx) {
    if (!ST.se || ST.seKey !== ST.key) { ST.se = storage(ctx); ST.seKey = ST.key; }
    const SE = ST.se, zAll = DEPTHS.map((x) => x[2]).concat('');
    const fmtCh = (s, dec) => { const f = s.find((p) => p.n >= SE_MIN_N), l = s.slice().reverse().find((p) => p.n >= SE_MIN_N); if (!f || !l || f === l) return '–'; const d = l.m - f.m; return (d > 0 ? '+' : '') + d.toFixed(dec); };
    const rhoTxt = (r) => (r == null ? '–' : r.toFixed(2));
    const allPts = [].concat(...SE_TESTS.map(([k]) => (SE[k] ? SE[k].allPts : [])));
    const cntL = (l) => allPts.filter((p) => (p.l || '') === l).length;
    const holes = [...new Set(allPts.map((p) => p.h).concat(ctx.rows.map((r) => r.hole)).filter(Boolean))].sort((a, b) => ctx.holeRank(a) - ctx.holeRank(b) || a.localeCompare(b));
    ST.seHolesAll = holes;
    const dOk = (p) => !ST.seD || (p.fr != null && p.fr >= ST.seD[0] && p.fr <= ST.seD[1]);
    const rrOk = (p) => !ST.seRr || (!!p.r && +p.r.slice(1) >= ST.seRr[0] && +p.r.slice(1) <= ST.seRr[1]);
    const zOk0 = (p) => SIDE.has(ST.seZs, p.z) && dOk(p), hOk0 = (p) => SIDE.has(ST.seHs, p.h), lOk0 = (p) => SIDE.has(ST.seLs, p.l || ''), rOk0 = (p) => SIDE.has(ST.seRs, p.r || '') && rrOk(p);
    const zOk = (p) => zOk0(p) && lOk0(p) && rOk0(p), hOk = (p) => hOk0(p);
    const liths = [...new Set(allPts.map((p) => p.l || ''))].sort((a, b) => (a ? LG_ORDER.indexOf(a) : 99) - (b ? LG_ORDER.indexOf(b) : 99));
    const codesOf = (l) => [...new Set(allPts.filter((p) => p.l === l).map((p) => p.c).filter(Boolean))].sort().join(', ');
    const hards = allPts.some((p) => p.r != null) ? [...new Set(allPts.map((p) => p.r || ''))].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b)) : [];
    ST.seLithAll = liths; ST.seHardAll = hards;
    const cnt = (fn) => Math.max(0, ...SE_TESTS.map(([k]) => (SE[k] ? SE[k].allPts.filter(fn).length : 0)));   // туршилт бүрийн дээжийн тооны их нь
    const only = (skip) => (p) => (skip === 'z' || zOk0(p)) && (skip === 'h' || hOk0(p)) && (skip === 'l' || lOk0(p)) && (skip === 'r' || rOk0(p));
    const zItems = DEPTHS.map((x) => [x[2], T.se.zU(x[2]), cnt((p) => p.z === x[2] && dOk(p) && only('z')(p))]); if (allPts.some((p) => !p.z)) zItems.push(['', T.side.noDepth, cnt((p) => !p.z && dOk(p) && only('z')(p))]);
    const dMax = Math.max(50, Math.ceil(Math.max(0, ...allPts.map((p) => p.fr || 0)) / 50) * 50), D = ST.seD || [0, dMax];
    const um = T.cm === 'cm' ? 'm' : 'м';
    const slider = rangeSl('d', 0, dMax, 10, ST.seD, (v) => v, um, T);
    const rVals = hards.filter(Boolean).map((r) => +r.slice(1)), rMin = rVals.length ? Math.min(...rVals) : 1, rMax = rVals.length ? Math.max(...rVals) : 7;
    const rSlider = rMax > rMin ? rangeSl('r', rMin, rMax, 1, ST.seRr, (v) => 'R' + v, '', T) : '';
    const side = '<aside class="qf-side">'
      + SIDE.group(T.side.holes, SIDE.dropdown('seH', esc(!ST.seHs ? T.side.allHoles(holes.length) : ST.seHs.size === 1 ? [...ST.seHs][0] : T.side.nSel(ST.seHs.size, holes.length)),
        SIDE.checks(holes.map((h) => [h, h, cnt((p) => p.h === h && only('h')(p))]).sort((a, b) => (b[2] ? 1 : 0) - (a[2] ? 1 : 0)), 'data-qshc', ST.seHs), ST.dd.seH), SIDE.allNone('data-qsha', T))
      + SIDE.group(T.side.depth, slider + SIDE.checks(zItems, 'data-qzc', ST.seZs), SIDE.allNone('data-qza', T))
      + (hards.length ? SIDE.group(T.side.hard, rSlider + SIDE.checks(hards.map((r) => [r, r || T.side.noVal, cnt((p) => (p.r || '') === r && rrOk(p) && only('r')(p))]), 'data-qsrc', ST.seRs), SIDE.allNone('data-qsra', T)) : '')
      + SIDE.group(T.side.lith, SIDE.checks(liths.map((l) => [l, l ? T.lg[l] : T.side.noVal, cnt((p) => (p.l || '') === l && only('l')(p)), l ? SE_LC[l] || '#9aa4ad' : '']), 'data-qslc', ST.seLs), SIDE.allNone('data-qsla', T))
      + '</aside>';
    const filt = !!(ST.seZs || ST.seHs || ST.seLs || ST.seRs || ST.seD || ST.seRr);
    const zTag = filt ? ' · <b>' + esc([ST.seZs ? zItems.filter((x) => ST.seZs.has(x[0])).map((x) => x[1]).join(', ') || '–' : '', ST.seD ? ST.seD[0] + '–' + ST.seD[1] + ' ' + (T.cm === 'cm' ? 'm' : 'м') : '', ST.seRr ? 'R' + ST.seRr[0] + '–R' + ST.seRr[1] : '', ST.seLs ? [...ST.seLs].map((l) => (l ? T.lg[l] : T.side.noVal)).join(', ') : '', ST.seRs ? [...ST.seRs].map((r) => r || T.side.noVal).join(', ') : '', ST.seHs ? (ST.seHs.size + ' ' + T.side.holes.toLowerCase()) : ''].filter(Boolean).join(' · ')) + '</b>' : '';
    return '<div class="qf">' + side + '<div class="qf-main"><p class="qx-mute qx-se-sub">' + esc(T.se.sub) + '</p>' + SE_TESTS.map(([k, unit, dec]) => {
      const S0 = SE[k]; if (!S0 || !S0.allPts.length) return '';
      const S = Object.assign(seStats(S0.allPts.filter((p) => zOk(p) && hOk(p))), { noDate: filt ? 0 : S0.noDate });
      if (!S.pts.length) return '<div class="card mt qx-se"><div class="qx-se-h"><h3>' + esc(T.se.t[k]) + '</h3><span class="qx-mute">' + zTag + '</span></div><p class="hint2">' + esc(T.se.none) + '</p></div>';
      const groups = S.liths.map((l) => ({ name: T.lg[l] || l, s: S.by.get(l), rho: S.rhoBy.get(l), col: SE_LC[l] || '#9aa4ad', n: S.pts.filter((p) => p.l === l).length, sub: codesOf(l) }));
      const on = groups.filter((g) => g.n >= (filt ? 10 : 30)).slice(0, 7);
      const legend = '<div class="qx-se-lg"><span><i style="border-top:3px dashed #12344a"></i>' + esc(T.se.all) + '</span>' + on.map((g) => '<span><i style="background:' + g.col + '"></i>' + esc(g.name) + '</span>').join('') + '</div>';
      const head = '<tr><th>' + esc(T.lith) + '</th>' + BINS.map((b) => '<th class="num">' + esc(b[2]) + '</th>').join('') + '<th class="num" title="' + esc(T.se.chTip) + '">' + esc(T.se.ch) + '</th><th class="num qx-rho" title="' + esc(T.se.rhoTip) + '">ρ</th></tr>';
      const row = (g, bold) => '<tr' + (bold ? ' class="qx-se-all"' : '') + '><td>' + (bold ? '<b>' + esc(T.se.all) + '</b>' : '<b>' + esc(g.name) + '</b>' + (g.sub ? ' <span class="qx-mute">' + esc(g.sub) + '</span>' : '')) + '</td>'
        + g.s.map((p) => '<td class="num' + (p.n < SE_MIN_N ? ' qx-mute' : '') + '">' + (p.n ? (p.m != null ? p.m.toFixed(dec) : '–') + '<small> · ' + p.n + '</small>' : '<span class="qx-mute">–</span>') + '</td>').join('')
        + '<td class="num"><b>' + fmtCh(g.s, dec) + '</b></td><td class="num">' + rhoTxt(g.rho) + '</td></tr>';
      const tbl = '<div class="tblwrap"><table class="tbl qx-se-t"><thead>' + head + '</thead><tbody>' + row({ s: S.all, rho: S.rho }, true) + groups.filter((g) => g.n >= SE_MIN_N).map((g) => row(g)).join('') + '</tbody></table></div>';
      return '<div class="card mt qx-se"><div class="qx-se-h"><h3>' + esc(T.se.t[k]) + '</h3><span class="qx-mute">' + esc(T.se.kpi(S.pts.length, S.dMed, S.dMax)) + zTag + (S.noDate ? ' · ' + esc(T.se.noDate(S.noDate)) : '') + ' · ' + esc(T.se.rho) + ': <b>' + rhoTxt(S.rho) + '</b></span></div>'
        + '<div class="qx-se-g"><div>' + legend + chartSvg(S, k, unit, dec, T, on, filt ? 3 : SE_MIN_N) + '</div><div>' + tbl + '</div></div></div>';
    }).join('') + '</div></div>';
  }

  function renderRec(T, ctx, R) {
    const limRow = (k, L) => '<tr><td><b>' + esc(k) + '</b> <span class="qx-mute">' + esc(ctx.lithName(k) || '') + '</span></td><td class="num">' + (L[0] == null ? esc(T.noLim) : '< ' + L[0]) + '</td><td class="num">> ' + L[1] + '</td></tr>';
    const limTbl = (M, u) => '<table class="tbl qx-lt"><thead><tr><th>' + esc(T.lith) + '</th><th class="num">' + esc(T.lo) + (u ? ', ' + u : '') + '</th><th class="num">' + esc(T.hi) + (u ? ', ' + u : '') + '</th></tr></thead><tbody>' + Object.keys(M).map((k) => limRow(k, M[k])).join('') + '</tbody></table>';
    const sgTbl = R && R.sgBand && R.sgBand.size ? '<table class="tbl qx-lt"><thead><tr><th>' + esc(T.lith) + '</th><th class="num">' + esc(T.lo) + '</th><th class="num">' + esc(T.hi) + '</th></tr></thead><tbody>'
      + [...R.sgBand.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([l, B]) => '<tr><td><b>' + esc(l) + '</b> <span class="qx-mute">' + esc(ctx.lithName(l) || '') + '</span></td><td class="num">' + B[0].toFixed(2) + '</td><td class="num">' + B[1].toFixed(2) + '</td></tr>').join('') + '</tbody></table>' : '';
    const extra = [limTbl(UCS_LIM, 'MPa'), '', limTbl(MC_LIM, '%') + '<p class="qx-mute">' + esc(T.mcNote) + '</p>', '', sgTbl, '', '', ''];
    const auto = [1, 1, 1, 1, 1, 0, 0, 1];
    const card = (i) => '<div class="card qx-rc' + (auto[i] ? '' : ' man') + '"><div class="qx-rch"><span class="qx-rn">' + (i + 1 <= 7 ? i + 1 : '+') + '</span><h3>' + esc(T.rec.t[i]) + '</h3><span class="qx-rtag ' + (auto[i] ? 'a' : 'm') + '">' + esc(auto[i] ? T.rec.auto : T.rec.man) + '</span></div><p>' + esc(T.rec.d[i]) + '</p>' + extra[i] + '</div>';
    return '<div class="qx-rech"><h2>' + esc(T.rec.h) + '</h2><p class="qx-mute">' + esc(T.rec.sub) + '</p></div>'
      + '<div class="qx-recg"><div class="qx-recc">' + card(0) + card(1) + card(3) + '</div><div class="qx-recc">' + card(2) + card(4) + '</div><div class="qx-recc">' + card(7) + card(5) + card(6) + '</div></div>';
  }

  const ST = { view: 'r', dd: {}, seD: null, seRr: null, seZs: null, seHs: null, seLs: null, seRs: null, holes: null, rule: '', st: '', fz: '', hole: '', q: '', per: 'after', lim: 200, res: null, key: '', se: null, seKey: '' };

  function render(root, ctx) {
    const T = TX[ctx.lang === 'en' ? 'en' : 'mn'];
    const key = ctx.rows.length + '|' + ctx.stamp + '|' + ctx.inspN;
    if (!ST.res || ST.key !== key) { ST.res = compute(ctx); ST.key = key; }
    const views = '<div class="qx-views" role="tablist">' + [['r', T.vr], ['q', T.vq], ['s', T.vs], ['v', T.vv]].map(([v, l]) => '<button type="button" role="tab" data-qv="' + v + '" aria-selected="' + (ST.view === v) + '">' + esc(l) + '</button>').join('') + '</div>';
    if (ST.view === 'v' && window.SPEEDX) {
      root.innerHTML = views + '<div class="vx"></div>';
      if (!root.__qx) { root.__qx = true; wire(root); }
      root.__ctx = ctx; root.__list = []; root.__T = T;
      window.SPEEDX.render(root.querySelector('.vx'), ctx); return;
    }
    if (ST.view === 'r') {
      root.innerHTML = views + renderRec(T, ctx, ST.res);
      if (!root.__qx) { root.__qx = true; wire(root); }
      root.__ctx = ctx; root.__list = []; root.__T = T; return;
    }
    if (ST.view === 's') {
      root.innerHTML = views + renderStorage(T, ctx);
      if (!root.__qx) { root.__qx = true; wire(root); }
      root.__ctx = ctx; root.__list = []; root.__T = T; return;
    }
    const R = ST.res, inPer = (td) => ST.per === 'all' || (!!td && td >= LETTER), all = R.list.filter((x) => inPer(x.td));
    const holes = [...new Set(all.map((x) => x.hole).concat(ctx.rows.map((r) => r.hole)).filter(Boolean))].sort((a, b) => ctx.holeRank(a) - ctx.holeRank(b) || a.localeCompare(b));
    if (ST.holes) ST.holes = new Set([...ST.holes].filter((h) => holes.includes(h)));
    const q = ST.q.trim().toUpperCase();
    const pre = all.filter((x) => !q || String(x.sid).toUpperCase().includes(q));
    const base = pre.filter((x) => SIDE.has(ST.holes, x.hole));
    const stOk = (x, s) => !s || (s === 'late' ? x.late : x.st === s);
    const fzOf = (x) => (x.st === 'ok' ? '' : x.F.why);
    const list = base.filter((x) => (!ST.rule || x.rule === ST.rule) && stOk(x, ST.st) && (!ST.fz || fzOf(x) === ST.fz))
      .sort((a, b) => ST_ORDER[a.st] - ST_ORDER[b.st] || (b.wait || 0) - (a.wait || 0) || ctx.holeRank(a.hole) - ctx.holeRank(b.hole) || String(a.hole).localeCompare(String(b.hole)) || (a.fr == null ? 1e9 : a.fr) - (b.fr == null ? 1e9 : b.fr) || RULES.indexOf(a.rule) - RULES.indexOf(b.rule));

    // Шалгуурын картууд
    const cards = RULES.map((r) => {
      const xs = base.filter((x) => x.rule === r), n = (s) => xs.filter((x) => x.st === s).length, nl = xs.filter((x) => x.late).length;
      const on = ST.rule === r ? ' on' : '';
      const subs = xs.length ? [['o', T.ks.open, n('open')], ['l', T.ks.late, nl], ['w', T.ks.still, n('still')], ['p', T.ks.short, n('short')], ['g', T.ks.ok, n('ok')]]
        .map(([k, l, c]) => '<span class="qx-s ' + k + (c ? '' : ' z') + '"><b>' + c + '</b>' + esc(l) + '</span>').join('') : '<span class="qx-s g qx-none">' + esc(T.none) + '</span>';
      return '<button type="button" class="card qx-card' + on + '" data-qr="' + r + '" style="--c:' + RC[r] + '" aria-pressed="' + (!!on) + '">'
        + '<span class="qx-t">' + esc(T.r[r]) + '</span><span class="qx-d">' + esc(T.rs[r]) + '</span>'
        + '<span class="qx-v">' + xs.length + ' <small>' + esc(T.flagged) + '</small></span>'
        + '<span class="qx-subs">' + subs + '</span><span class="qx-n">' + esc(T.of(R.checked[r].filter(inPer).length)) + '</span></button>';
    }).join('');

    const seg = ['', 'open', 'late', 'still', 'short', 'ok'].map((s) => {
      const n = base.filter((x) => (!ST.rule || x.rule === ST.rule) && stOk(x, s)).length;
      return '<button type="button" class="qx-seg' + (ST.st === s ? ' on' : '') + (s ? ' ' + s : '') + '" data-qs="' + s + '">' + esc(s === 'late' ? T.late : s ? T.st[s] : T.all) + ' <b>' + n + '</b></button>';
    }).join('');
    const per = '<div class="qx-segs qx-per" role="group">' + ['after', 'all'].map((v) => '<button type="button" class="qx-seg' + (ST.per === v ? ' on' : '') + '" data-qp="' + v + '">' + esc(T.per[v]) + '</button>').join('') + '</div>';
    const inR = (x) => !ST.rule || x.rule === ST.rule;
    const side = '<aside class="qf-side">'
      + SIDE.group(T.side.per, SIDE.radio(['after', 'all'].map((v) => [v, T.per[v]]), 'data-qp', ST.per))
      + SIDE.group(T.side.rule, SIDE.radio([['', T.side.all, base.length]].concat(RULES.map((r) => [r, T.r[r], base.filter((x) => x.rule === r).length, RC[r]])), 'data-qr', ST.rule))
      + SIDE.group(T.side.st, SIDE.radio(['', 'open', 'late', 'still', 'short', 'ok'].map((st) => [st, st === 'late' ? T.late : st ? T.st[st] : T.side.all, base.filter((x) => inR(x) && stOk(x, st)).length]), 'data-qs', ST.st))
      + SIDE.group(T.side.holes, SIDE.dropdown('q', esc(!ST.holes ? T.side.allHoles(holes.length) : ST.holes.size === 1 ? [...ST.holes][0] : T.side.nSel(ST.holes.size, holes.length)), SIDE.checks(holes.map((h) => [h, h, pre.filter((x) => x.hole === h && inR(x) && stOk(x, ST.st)).length]).sort((a, b) => (b[2] ? 1 : 0) - (a[2] ? 1 : 0)), 'data-qhc', ST.holes), ST.dd.q), SIDE.allNone('data-qha', T))
      + '</aside>';
    const tools = '<div class="qx-tools"><span class="qx-fill"></span>'
      + '<input type="search" data-qq placeholder="' + esc(T.search) + '" aria-label="' + esc(T.search) + '" value="' + esc(ST.q) + '">'
      + ((ST.rule || ST.st || ST.fz || ST.holes || ST.q) ? '<button type="button" class="wtg" data-qreset>' + esc(T.reset) + '</button>' : '')
      + '<button type="button" class="btn" data-qx-xl><span aria-hidden="true">⤓</span> ' + esc(T.excel) + '</button></div>';

    const chip = (s) => '<span class="qx-chip ' + s + '" title="' + esc(T.stLong[s]) + '">' + esc(T.st[s]) + '</span>';
    const dupCell = (x) => (x.dups.length ? x.dups.map((v, i) => { const last = i === x.dups.length - 1; return '<span class="qx-dv' + (last ? (x.st === 'ok' ? ' g' : ' w') : '') + '" title="DUP ' + (i + 1) + '">' + fmtN(v, DEC[x.rule]) + '</span>'; }).join('<i>→</i>') : '<span class="qx-mute">–</span>');
    const condTxt = (P) => (!P ? '' : P.cond === 'pieces' ? T.cond.pieces(P.pcs) : T.cond[P.cond]);
    const whyTxt = (x) => (x.F.why === 'short' ? T.why.short(x.need) : T.why[x.F.why]);
    const cmCell = (x) => {
      const P = x.P, tip = P ? (P.note + (P.dup ? ' · Duplicate CM: ' + P.dup : '')) : '';
      const l1 = P ? esc(condTxt(P)) + (P.lens.length ? ' · ' + P.lens.join(', ') + ' ' + esc(T.cm) + (P.cracked ? '*' : '') : '') : '<span class="qx-mute">–</span>';
      const fz = x.st === 'ok' ? '' : '<span class="qx-fz ' + (x.F.warn ? 'w' : x.F.ok === true ? 'y' : x.F.ok === false ? 'n' : 'u') + '">' + (x.F.warn ? '⚠ ' : x.F.ok === true ? '✓ ' : x.F.ok === false ? '✕ ' : '? ') + esc(whyTxt(x)) + '</span>';
      return '<span class="qx-cond" title="' + esc(tip) + '">' + l1 + '</span>' + fz;
    };
    const needCell = (x) => (x.need ? '≥ ' + x.need + ' ' + esc(T.cm) : '<span class="qx-mute">' + esc(T.small) + '</span>');
    const haveCell = (x) => {
      const P = x.P; if (!P) return '<span class="qx-mute">–</span>';
      if (P.none) return '<span class="qx-len n">' + esc(T.noLeft) + '</span>';
      if (P.lens.length) { const m = Math.max(...P.lens), ok = !x.need || (!P.cracked && m >= x.need); return '<span class="qx-len ' + (ok ? 'y' : 'n') + '" title="' + esc(P.lens.join(', ') + ' ' + T.cm + (P.cracked ? ' · ' + T.crk : '')) + '">' + m + ' ' + esc(T.cm) + (P.cracked ? ' ✕' : '') + '</span>'; }
      return P.yes ? '<span class="qx-len y">Yes</span>' : '<span class="qx-mute">–</span>';
    };
    const waitCell = (x) => (x.wait == null ? '<span class="qx-mute">–</span>' : '<span class="' + (x.late ? 'qx-late' : '') + '">' + esc(T.days(x.wait)) + '</span>');
    const lith = (l) => { const k = lithKey(l), nm = ctx.lithName(k); return l ? '<b>' + esc(k) + '</b>' + (nm ? ' <span class="qx-mute">' + esc(nm) + '</span>' : '') : '<span class="qx-mute">–</span>'; };
    const show = list.slice(0, ST.lim);
    const body = show.map((x) => '<tr><td><button type="button" class="linkbtn qx-sid" data-qsid="' + esc(x.sid) + '">' + esc(x.sid) + '</button>' + (ctx.labOnly(x.hole) ? ' <span class="qtag o">' + esc(T.labOnly) + '</span>' : '') + '</td>'
      + '<td class="hole">' + esc(x.hole) + '</td><td>' + lith(x.lith) + '</td>'
      + '<td><span class="qx-rd" style="--c:' + RC[x.rule] + '"></span>' + esc(T.r[x.rule]) + '</td>'
      + '<td class="num qx-bad"' + (x.extra && x.extra.ucs != null ? ' title="UCS ' + fmtN(x.extra.ucs, 1) + ' / TS ' + fmtN(x.extra.ts, 2) + ' MPa"' : '') + '>' + fmtN(x.val, DEC[x.rule]) + (x.extra && x.extra.dd != null ? '<span class="qx-phys" title="ρd ' + fmtN(x.extra.dd, 3) + ' · A_GS ' + fmtN(x.extra.ag, 3) + '">' + esc(T.phys(fmtN(x.extra.dd, 2), fmtN(x.extra.ag, 2))) + '</span>' : '') + '</td>'
      + '<td class="num">' + esc(x.lim) + '</td><td class="num qx-dups">' + dupCell(x) + '</td><td class="num qx-nw">' + needCell(x) + '</td><td class="num qx-nw">' + haveCell(x) + '</td><td class="qx-condc">' + cmCell(x) + '</td><td class="num">' + waitCell(x) + '</td><td>' + chip(x.st) + '</td></tr>').join('');
    const th = (s, n) => '<th' + (n ? ' class="num"' : '') + '>' + esc(s) + '</th>';
    const tbl = list.length
      ? '<div class="tblwrap qx-tbl"><table class="tbl"><thead><tr>' + th(T.h.sid) + th(T.h.hole) + th(T.h.lith) + th(T.h.rule) + th(T.h.val, 1) + th(T.h.lim, 1) + th(T.h.dup, 1) + th(T.hNeed, 1) + th(T.hHave, 1) + th(T.h.cm) + th(T.h.wait, 1) + th(T.h.st) + '</tr></thead><tbody>' + body + '</tbody></table></div>'
        + (list.length > show.length ? '<button type="button" class="wtg qx-more" data-qmore>' + esc(T.more(Math.min(200, list.length - show.length))) + '</button>' : '')
      : '<p class="hint2 qx-empty">' + esc(T.noRows) + '</p>';

    // DUP хийх боломжийн хураангуй + бүх дээжийн тэмдэглэл
    const needX = base.filter((x) => x.st !== 'ok' && (!ST.rule || x.rule === ST.rule)), wc = new Map();
    needX.forEach((x) => wc.set(x.F.why, (wc.get(x.F.why) || 0) + 1));
    const wl = (why) => (why === 'short' ? T.why.short(ST.rule ? NEED_CM[ST.rule] : '13/4') : T.why[why]);
    const grp = [['y', T.fzOk, ['len', 'yes', 'cond', 'index', 'crushedIdx']], ['n', T.fzNo, ['natural', 'crushed', 'short', 'crackedPiece', 'nosample', 'lab']], ['u', T.fzUnk, ['noinfo']]];
    const fzHtml = grp.map(([k, l, ws]) => {
      const tot = ws.reduce((a, w) => a + (wc.get(w) || 0), 0);
      return '<div class="qx-fzg ' + k + '"><div class="qx-fzh"><b>' + tot + '</b>' + esc(l) + '</div>' + ws.filter((w) => wc.get(w)).map((w) => '<button type="button" class="qx-fzb' + (ST.fz === w ? ' on' : '') + '" data-qfz="' + w + '"><b>' + wc.get(w) + '</b>' + esc(wl(w)) + '</button>').join('') + '</div>';
    }).join('');
    const allIns = ctx.inspAll ? [...ctx.inspAll().values()].map(parseInsp).filter(Boolean) : [];
    const cc = (fn) => allIns.filter(fn).length, pcN = (a, b) => cc((P) => P.cond === 'pieces' && P.pcs >= a && P.pcs <= b);
    const ntRows = [['intact', cc((P) => P.cond === 'intact')], ['pieces', cc((P) => P.cond === 'pieces')], ['natural', cc((P) => P.cond === 'natural')], ['crushed', cc((P) => P.cond === 'crushed')], ['other', cc((P) => P.cond === 'other')]];
    const ntHtml = allIns.length ? '<div class="qx-nt"><h3>' + esc(T.nt) + ' <small>' + esc(T.ntSub(allIns.length)) + '</small></h3>'
      + ntRows.map(([k, n]) => '<div class="qx-ntr"><span>' + esc(k === 'pieces' ? T.cond.pieces('2+') : T.cond[k]) + '</span><i style="--w:' + (n / allIns.length * 100).toFixed(1) + '%"></i><b>' + n + '</b></div>').join('')
      + '<p class="qx-mute">' + esc(T.ntPc) + ': 2 · ' + pcN(2, 2) + ' | 3 · ' + pcN(3, 3) + ' | 4 · ' + pcN(4, 4) + ' | 5+ · ' + pcN(5, 99) + '</p></div>' : '';
    const fzCard = '<div class="card mt qx-fzc"><div class="qx-fzl"><h3>' + esc(T.fz) + ' <small>' + esc(T.fzSub) + '</small></h3><div class="qx-fzgs">' + fzHtml + '</div></div>' + ntHtml + '</div>';

    const notes = [];
    if (R.skipped.ucs) notes.push(T.skip(R.skipped.ucs, 'UCS'));
    if (R.skipped.mc) notes.push(T.skip(R.skipped.mc, T.r.mc.toLowerCase()));
    if (R.densMissing) notes.push(T.noDens);

    const act = document.activeElement, refocus = act && act.hasAttribute && act.hasAttribute('data-qq') && root.contains(act), pos = refocus ? act.selectionStart : 0;
    root.innerHTML = views + '<div class="qf">' + side + '<div class="qf-main"><p class="qx-mute qx-pnote">' + esc(ST.per === 'after' ? T.perNote : T.perAll) + '</p><div class="qx-cards">' + cards + '</div>' + (notes.length ? '<p class="sinote qx-note">' + notes.map(esc).join(' · ') + '</p>' : '')
      + fzCard + '<div class="card mt">' + tools + '<p class="qx-cnt">' + esc(T.rows(list.length, all.length)) + '</p>' + tbl + '</div></div></div>';
    if (refocus) { const i = root.querySelector('[data-qq]'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) { /* */ } }
    if (!root.__qx) { root.__qx = true; wire(root); }
    root.__ctx = ctx; root.__list = list; root.__T = T; root.__holes = holes;
  }

  function wire(root) {
    const re = () => render(root, root.__ctx);
    root.addEventListener('toggle', (e) => { const d = e.target; if (d.hasAttribute && d.hasAttribute('data-qdd')) ST.dd[d.dataset.qdd] = d.open; }, true);
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-qv')) { ST.view = b.dataset.qv; re(); }
      else if (b.hasAttribute('data-qhc')) { ST.holes = SIDE.toggle(ST.holes, b.dataset.qhc, root.__holes || []); ST.lim = 200; re(); }
      else if (b.hasAttribute('data-qha')) { ST.holes = SIDE.pick(b.dataset.qha); ST.lim = 200; re(); }
      else if (b.hasAttribute('data-qzc')) { ST.seZs = SIDE.toggle(ST.seZs, b.dataset.qzc, DEPTHS.map((x) => x[2]).concat('')); re(); }
      else if (b.hasAttribute('data-qza')) { ST.seZs = SIDE.pick(b.dataset.qza); if (b.dataset.qza === 'all') ST.seD = null; re(); }
      else if (b.hasAttribute('data-qrr')) { if (b.dataset.qrr === 'r') ST.seRr = null; else ST.seD = null; re(); }
      else if (b.hasAttribute('data-qshc')) { ST.seHs = SIDE.toggle(ST.seHs, b.dataset.qshc, ST.seHolesAll || []); re(); }
      else if (b.hasAttribute('data-qsha')) { ST.seHs = SIDE.pick(b.dataset.qsha); re(); }
      else if (b.hasAttribute('data-qslc')) { ST.seLs = SIDE.toggle(ST.seLs, b.dataset.qslc, ST.seLithAll || []); re(); }
      else if (b.hasAttribute('data-qsla')) { ST.seLs = SIDE.pick(b.dataset.qsla); re(); }
      else if (b.hasAttribute('data-qsrc')) { ST.seRs = SIDE.toggle(ST.seRs, b.dataset.qsrc, ST.seHardAll || []); re(); }
      else if (b.hasAttribute('data-qsra')) { ST.seRs = SIDE.pick(b.dataset.qsra); if (b.dataset.qsra === 'all') ST.seRr = null; re(); }
      else if (b.hasAttribute('data-qr')) { ST.rule = !b.dataset.qr || ST.rule === b.dataset.qr ? '' : b.dataset.qr; ST.lim = 200; re(); }
      else if (b.hasAttribute('data-qfz')) { ST.fz = ST.fz === b.dataset.qfz ? '' : b.dataset.qfz; ST.lim = 200; re(); }
      else if (b.hasAttribute('data-qp')) { ST.per = b.dataset.qp; ST.lim = 200; re(); }
      else if (b.hasAttribute('data-qs')) { ST.st = b.dataset.qs; ST.lim = 200; re(); }
      else if (b.hasAttribute('data-qreset')) { ST.rule = ''; ST.st = ''; ST.fz = ''; ST.holes = null; ST.q = ''; ST.lim = 200; re(); }
      else if (b.hasAttribute('data-qmore')) { ST.lim += 200; re(); }
      else if (b.hasAttribute('data-qsid')) root.__ctx.onSample(b.dataset.qsid);
      else if (b.hasAttribute('data-qx-xl')) exportXl(b, root);
    });
    root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.hasAttribute('data-qq')) { ST.q = t.value; ST.lim = 200; re(); return; }
      if (t.hasAttribute('data-qd')) {   // гулсуур чирэх үед зөвхөн шошго, зурвасыг шинэчилнэ
        const box = t.closest('.qf-rng'), ins = box.querySelectorAll('[data-qd]'), mn = +box.dataset.min, mx = +box.dataset.max, pc = (v) => (v - mn) / (mx - mn) * 100;
        let a = +ins[0].value, b = +ins[1].value; if (a > b) { if (t.dataset.qd === '0') { a = b; ins[0].value = a; } else { b = a; ins[1].value = b; } }
        const f = (v) => (box.dataset.k === 'r' ? 'R' + v : v);
        box.querySelector('[data-qdl]').textContent = f(a) + '–' + f(b) + (box.dataset.u ? ' ' + box.dataset.u : ''); const bar = box.querySelector('.qf-rt i'); bar.style.left = pc(a) + '%'; bar.style.right = (100 - pc(b)) + '%';
      }
    });
    root.addEventListener('change', (e) => {
      const t = e.target; if (!t.hasAttribute('data-qd')) return;
      const box = t.closest('.qf-rng'), ins = box.querySelectorAll('[data-qd]'), mn = +box.dataset.min, mx = +box.dataset.max, a = Math.min(+ins[0].value, +ins[1].value), b = Math.max(+ins[0].value, +ins[1].value);
      const v = a <= mn && b >= mx ? null : [a, b]; if (box.dataset.k === 'r') ST.seRr = v; else ST.seD = v; re();
    });
  }

  async function exportXl(btn, root) {
    const ctx = root.__ctx, T = root.__T, list = root.__list || [];
    if (!list.length) return;
    btn.disabled = true;
    try {
      await ctx.loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet(T.xs, { views: [{ state: 'frozen', ySplit: 1 }] });
      const X = T.xr, head = [X.sid, X.hole, X.from, 'T_DATE', X.lith, X.rule, X.val, X.lim, X.n, X.dup, X.need, X.have, X.cm, X.fz, X.wait, X.st, X.note, X.dcm];
      ws.addRow(head).font = { bold: true };
      list.forEach((x) => ws.addRow([x.sid, x.hole, x.fr == null ? null : +x.fr, x.td || null, lithKey(x.lith) || null, T.r[x.rule], +(+x.val).toFixed(DEC[x.rule]), x.lim, x.dups.length,
        x.dups.map((v) => (+v).toFixed(DEC[x.rule])).join(' → ') || null, x.need || null, x.P && x.P.lens.length ? Math.max(...x.P.lens) : null, x.P ? (x.P.cond === 'pieces' ? T.cond.pieces(x.P.pcs) : T.cond[x.P.cond]) : null, x.st === 'ok' ? null : (x.F.ok === true ? T.fzOk : x.F.ok === false ? T.fzNo : T.fzUnk) + ' · ' + (x.F.why === 'short' ? T.why.short(x.need) : T.why[x.F.why]), x.wait, (x.late ? T.late + ' · ' : '') + T.st[x.st], x.P ? x.P.note : null, x.P ? x.P.dup : null]));
      ws.columns.forEach((c, i) => { c.width = [24, 14, 9, 12, 10, 22, 11, 18, 9, 22, 22, 34, 12, 30, 50, 18][i] || 12; });
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: head.length } };
      ctx.saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), T.file + '_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    } catch (e) { alert(String(e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }

  window.QCX = { side: SIDE, render, compute, storage, state: ST, _lim: { UCS_LIM, MC_LIM, NEED_CM } };
})();
