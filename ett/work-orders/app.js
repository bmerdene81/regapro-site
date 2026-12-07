/* =====================================================================
   RegaPro · ЭТТ · Захиалгын хуудас (Work orders) — ЗАГВАР
   Бүх өгөгдөл (SAMPLE) зохиомол. Бодит хувилбарт нэвтэрсэн хэрэглэгчийн
   эрхээр хүснэгтээс уншиж, шинэ захиалгыг бичнэ (репод өгөгдөл байхгүй).
   Төлөв: draft → pending (хянуулахаар) → reviewed → sent (батлагдаж лабд илгээгдсэн)
          → progress → done;  returned (буцаасан, тайлбартай)
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readLang = () => { try { return JSON.parse(localStorage.getItem('dr_lang')) === 'en' ? 'en' : 'mn'; } catch (e) { return 'mn'; } };
  let LANG = readLang();

  const TESTS = [
    ['prep', 'Бэлтгэл', 'Prep'], ['mc', 'Чийг', 'Moisture'], ['dens', 'Нягт', 'Density'], ['sg', 'Хувийн жин', 'SG'],
    ['bts', 'BTS', 'BTS'], ['ucs', 'UCS', 'UCS'], ['tri', 'Гурван тэнхл.', 'Triaxial'], ['dsh', 'Шууд зүсэлт', 'Direct shear'],
    ['slk', 'Slake', 'Slake'], ['msn', 'Чийгт мэдр.', 'Moist. sens.']
  ];
  const STR = {
    mn: {
      crumb: 'ЭТТ Геотехникийн судалгаа', title: 'Захиалгын хуудас', 'tab.list': 'Одоо байгаа захиалга', 'tab.create': 'Захиалга үүсгэх',
      draft: 'Загвар: бүх дугаар, нэр, дээж жишээ. Хадгалах үйлдэл хараахан ажиллахгүй.',
      'c.list': 'Захиалгууд', s1: 'Цооног ба дээж', s2: 'Шинжилгээ', s2sub: 'дээж бүрт · дээд мөрөөр сонгосон бүх дээжид', s3: 'Тайлбар ба гарын үсэг',
      'f.hole': 'Цооног', 'f.no': 'Захиалгын дугаар', 'f.comment': 'Тайлбар', 'f.need': 'Хэрэгтэй огноо', 'f.prio': 'Ач холбогдол', 'f.prep': 'Бэлтгэсэн', 'f.rev': 'Хянах', 'f.app': 'Батлах',
      'b.draft': 'Ноорог хадгалах', 'b.submit': 'Хянуулахаар илгээх',
      st: { draft: 'Ноорог', pending: 'Хянах хүлээгдэж буй', reviewed: 'Хянасан', sent: 'Батлагдсан · лабд илгээсэн', progress: 'Лабд хийгдэж буй', done: 'Дууссан', returned: 'Буцаасан' },
      all: 'Бүгд', th: { no: 'Дугаар', hole: 'Цооног', smp: 'Дээж', tests: 'Шинжилгээ', st: 'Төлөв', prep: 'Бэлтгэсэн', prog: 'Гүйцэтгэл' },
      sig: { prep: 'Бэлтгэсэн', rev: 'Хянасан', app: 'Баталсан', wait: 'Хүлээгдэж байна' },
      act: { review: '✓ Хянасан', approve: '✓ Батлах ба лабд илгээх', ret: 'Тайлбартай буцаах', pdf: 'PDF', xls: 'Excel', recv: 'Лаб хүлээн авсан' },
      lines: 'Дээж ба шинжилгээ', hist: 'Түүх', comment: 'Тайлбар', samples: (n) => n + ' дээж', tests: (n) => n + ' шинжилгээ', ofTotal: (a, b) => a + ' / ' + b,
      smpTh: { pick: '', id: 'Дээж', ft: 'Гүн (м)', lith: 'Чулуулаг', where: 'Байршил', ordered: 'Өмнө захиалсан' }, where: { lab: 'Лабд', transit: 'Замд', site: 'Талбайд' },
      applyAll: 'Сонгосон бүх дээжид', warn: (n) => n + ' дээж лабд хүрээгүй байна — захиалж болно, гэхдээ лаб хүлээн авсны дараа эхэлнэ.',
      dup: 'Шар нүд: энэ шинжилгээ өмнө захиалагдсан.', prio: { n: 'Энгийн', u: 'Яаралтай' }, toastDraft: 'Загвар: хадгалагдаагүй (жишээ).',
      toastSubmit: (no) => no + ' — «Хянах хүлээгдэж буй» төлөвт орж, хянагчид мэдэгдэнэ (жишээ, хадгалагдаагүй).', asof: 'Захиалга үүсгэх → хянах → батлах → лабд илгээх',
      sumSel: 'Сонгосон', h: { created: 'Үүсгэсэн', submitted: 'Хянуулахаар илгээсэн', reviewed: 'Хянасан', approved: 'Баталж лабд илгээсэн', received: 'Лаб хүлээн авсан', returned: 'Буцаасан', imported: 'Excel-ээс оруулсан' },
      imported: 'Excel-ээс', flow: ['Ноорог', 'Хянах хүлээгдэж буй', 'Хянасан', 'Батлагдсан · лабд илгээсэн', 'Лабд хийгдэж буй', 'Дууссан']
    },
    en: {
      crumb: 'ETT Geotechnical Investigation', title: 'Work orders', 'tab.list': 'Existing work orders', 'tab.create': 'Create work order',
      draft: 'Draft layout: all numbers, names and samples are examples. Saving does not work yet.',
      'c.list': 'Work orders', s1: 'Hole and samples', s2: 'Tests', s2sub: 'per sample · the top row applies to all selected samples', s3: 'Comment and sign-off',
      'f.hole': 'Hole', 'f.no': 'Work order no.', 'f.comment': 'Comment', 'f.need': 'Needed by', 'f.prio': 'Priority', 'f.prep': 'Prepared by', 'f.rev': 'Reviewer', 'f.app': 'Approver',
      'b.draft': 'Save draft', 'b.submit': 'Submit for review',
      st: { draft: 'Draft', pending: 'Pending review', reviewed: 'Reviewed', sent: 'Approved · sent to lab', progress: 'In progress at lab', done: 'Completed', returned: 'Returned' },
      all: 'All', th: { no: 'No.', hole: 'Hole', smp: 'Samples', tests: 'Tests', st: 'Status', prep: 'Prepared by', prog: 'Progress' },
      sig: { prep: 'Prepared by', rev: 'Reviewed by', app: 'Approved by', wait: 'Waiting' },
      act: { review: '✓ Mark reviewed', approve: '✓ Approve and send to lab', ret: 'Return with comment', pdf: 'PDF', xls: 'Excel', recv: 'Lab received' },
      lines: 'Samples and tests', hist: 'History', comment: 'Comment', samples: (n) => n + ' samples', tests: (n) => n + ' tests', ofTotal: (a, b) => a + ' / ' + b,
      smpTh: { pick: '', id: 'Sample', ft: 'Depth (m)', lith: 'Lithology', where: 'Location', ordered: 'Already ordered' }, where: { lab: 'At lab', transit: 'In transit', site: 'On site' },
      applyAll: 'All selected samples', warn: (n) => n + ' samples have not reached the lab yet — you can order them, testing starts after the lab receives them.',
      dup: 'Yellow cell: this test was already ordered.', prio: { n: 'Normal', u: 'Urgent' }, toastDraft: 'Draft layout: not saved (example).',
      toastSubmit: (no) => no + ' is now "Pending review" and the reviewer is notified (example, not saved).', asof: 'Create → review → approve → send to lab',
      sumSel: 'Selected', h: { created: 'Created', submitted: 'Submitted for review', reviewed: 'Reviewed', approved: 'Approved and sent to lab', received: 'Lab received', returned: 'Returned', imported: 'Imported from Excel' },
      imported: 'From Excel', flow: ['Draft', 'Pending review', 'Reviewed', 'Approved · sent to lab', 'In progress at lab', 'Completed']
    }
  };
  const t = (k) => { const S = STR[LANG]; const v = k in S ? S[k] : k.split('.').reduce((o, p) => (o ? o[p] : undefined), S); return v == null ? k : v; };
  const tn = (k) => { const x = TESTS.find((y) => y[0] === k); return x ? (LANG === 'en' ? x[2] : x[1]) : k; };

  /* ---------- ЖИШЭЭ өгөгдөл (зохиомол) ---------- */
  const P = { bold: { mn: 'Б. Болд', en: 'B. Bold' }, saraa: { mn: 'Д. Сараа', en: 'D. Saraa' }, temuulen: { mn: 'Э. Тэмүүлэн', en: 'E. Temuulen' }, lab: { mn: 'Лаб: Н. Ану', en: 'Lab: N. Anu' } };
  const L = (o) => (o && typeof o === 'object' ? o[LANG] || o.mn : o);
  const mkLines = (hole, n, tests, done) => Array.from({ length: n }, (_, i) => ({ id: hole.replace('HOLE-', 'S') + '-' + String(i + 1).padStart(3, '0'), tests: tests.filter((_, j) => (i + j) % 3 !== 2 || j < 2), done: done }));
  const WOS = [
    { no: 'WO-2026-024', hole: 'HOLE-A07', st: 'pending', prep: ['bold', '2026-12-05'], rev: null, app: null, need: '2026-12-20', prio: 'u', comment: { mn: 'UCS-ийг эхэлж хийнэ үү. 3 дээж хагарсан тул нягт л хийнэ.', en: 'Please run UCS first. Three samples are cracked, density only.' },
      lines: mkLines('HOLE-A07', 18, ['prep', 'mc', 'dens', 'sg', 'ucs', 'bts'], 0), hist: [['2026-12-05', 'created', 'bold'], ['2026-12-05', 'submitted', 'bold']] },
    { no: 'WO-2026-023', hole: 'HOLE-A05', st: 'reviewed', prep: ['bold', '2026-12-02'], rev: ['saraa', '2026-12-03'], app: null, need: '2026-12-18', prio: 'n', comment: { mn: 'Гурван тэнхлэгт: 2, 4, 8 МПа.', en: 'Triaxial at 2, 4 and 8 MPa.' },
      lines: mkLines('HOLE-A05', 12, ['prep', 'mc', 'dens', 'tri', 'dsh'], 0), hist: [['2026-12-02', 'created', 'bold'], ['2026-12-02', 'submitted', 'bold'], ['2026-12-03', 'reviewed', 'saraa']] },
    { no: 'WO-2026-022', hole: 'HOLE-B02', st: 'sent', prep: ['temuulen', '2026-11-28'], rev: ['saraa', '2026-11-29'], app: ['bold', '2026-11-30'], need: '2026-12-15', prio: 'n', comment: { mn: '', en: '' },
      lines: mkLines('HOLE-B02', 24, ['prep', 'mc', 'dens', 'sg', 'slk', 'msn'], 0), hist: [['2026-11-28', 'created', 'temuulen'], ['2026-11-28', 'submitted', 'temuulen'], ['2026-11-29', 'reviewed', 'saraa'], ['2026-11-30', 'approved', 'bold']] },
    { no: 'WO-2026-021', hole: 'HOLE-A03', st: 'progress', prep: ['bold', '2026-11-20'], rev: ['saraa', '2026-11-21'], app: ['bold', '2026-11-21'], need: '2026-12-10', prio: 'n', comment: { mn: '', en: '' },
      lines: mkLines('HOLE-A03', 30, ['prep', 'mc', 'dens', 'sg', 'ucs', 'bts', 'tri'], 0.62), hist: [['2026-11-20', 'created', 'bold'], ['2026-11-21', 'reviewed', 'saraa'], ['2026-11-21', 'approved', 'bold'], ['2026-11-22', 'received', 'lab']] },
    { no: 'WO-2026-020', hole: 'HOLE-B01', st: 'returned', prep: ['temuulen', '2026-11-18'], rev: ['saraa', '2026-11-19'], app: null, need: '2026-12-05', prio: 'n', comment: { mn: 'Хянагч: 6 дээжийн гүн давхардсан, засаад дахин илгээнэ үү.', en: 'Reviewer: six samples have overlapping depths, please fix and resubmit.' },
      lines: mkLines('HOLE-B01', 10, ['prep', 'mc', 'ucs'], 0), hist: [['2026-11-18', 'created', 'temuulen'], ['2026-11-19', 'returned', 'saraa']] },
    { no: 'WO-2026-019', hole: 'HOLE-A01', st: 'done', prep: ['bold', '2026-10-30'], rev: ['saraa', '2026-10-31'], app: ['bold', '2026-10-31'], need: '2026-11-25', prio: 'n', comment: { mn: '', en: '' },
      lines: mkLines('HOLE-A01', 26, ['prep', 'mc', 'dens', 'sg', 'ucs', 'bts'], 1), hist: [['2026-10-30', 'created', 'bold'], ['2026-10-31', 'approved', 'bold'], ['2026-11-01', 'received', 'lab']] },
    { no: 'Excel · HOLE-C04', hole: 'HOLE-C04', st: 'done', imported: true, prep: null, rev: null, app: null, comment: { mn: '', en: '' },
      lines: mkLines('HOLE-C04', 40, ['prep', 'mc', 'dens', 'sg', 'ucs'], 1), hist: [['2026-06-14', 'imported', null]] }
  ];
  const HOLES = ['HOLE-A08', 'HOLE-A09', 'HOLE-B03'];
  const SMP = { 'HOLE-A08': Array.from({ length: 9 }, (_, i) => ({ id: 'SA08-' + String(i + 1).padStart(3, '0'), from: (12 + i * 6.5).toFixed(1), to: (12.4 + i * 6.5).toFixed(1), lith: [{ mn: 'Элсэн чулуу', en: 'Sandstone' }, { mn: 'Алевролит', en: 'Siltstone' }, { mn: 'Аргиллит', en: 'Mudstone' }][i % 3], where: i < 6 ? 'lab' : i < 8 ? 'transit' : 'site', ordered: i === 2 ? ['mc', 'dens'] : [] })) };
  HOLES.forEach((h) => { if (!SMP[h]) SMP[h] = SMP['HOLE-A08'].map((s) => Object.assign({}, s, { id: s.id.replace('SA08', 'S' + h.slice(5)) })); });

  /* ---------- Одоо байгаа захиалга ---------- */
  let FILTER = 'all', SEL = WOS[0].no;
  const nTests = (w) => w.lines.reduce((a, l) => a + l.tests.length, 0);
  const stChip = (s) => '<span class="st ' + s + '">' + esc(t('st.' + s)) + '</span>';
  function renderList() {
    const order = ['pending', 'reviewed', 'sent', 'progress', 'done', 'returned'];
    $('kpis').innerHTML = ['all'].concat(order).map((s) => {
      const n = s === 'all' ? WOS.length : WOS.filter((w) => w.st === s).length;
      return '<button type="button" class="card kpi' + (FILTER === s ? ' on' : '') + '" data-f="' + s + '"><span class="lbl">' + esc(s === 'all' ? t('all') : t('st.' + s)) + '</span><span class="val">' + n + '</span></button>';
    }).join('');
    const rows = WOS.filter((w) => FILTER === 'all' || w.st === FILTER), th = t('th');
    $('listSub').textContent = rows.length;
    $('woTbl').innerHTML = '<table class="tbl wo"><thead><tr><th>' + esc(th.no) + '</th><th>' + esc(th.hole) + '</th><th class="num">' + esc(th.smp) + '</th><th>' + esc(th.st) + '</th><th>' + esc(th.prep) + '</th><th>' + esc(th.prog) + '</th></tr></thead><tbody>'
      + rows.map((w) => { const tt = nTests(w), dn = Math.round(tt * (w.lines[0] ? w.lines[0].done : 0));
        return '<tr data-no="' + esc(w.no) + '"' + (w.no === SEL ? ' class="sel"' : '') + '><td class="no">' + esc(w.no) + (w.prio === 'u' ? ' <span class="st returned" style="padding:0 7px">!</span>' : '') + '</td><td>' + esc(w.hole) + '</td><td class="num">' + w.lines.length + '<small>' + esc(t('tests')(tt)) + '</small></td><td>' + stChip(w.st) + '</td><td>' + (w.prep ? esc(L(P[w.prep[0]])) + '<small>' + esc(w.prep[1]) + '</small>' : '<small>' + esc(t('imported')) + '</small>') + '</td><td><small>' + esc(t('ofTotal')(dn, tt)) + '</small><div class="pbar"><i style="width:' + (tt ? (dn / tt * 100).toFixed(0) : 0) + '%"></i></div></td></tr>'; }).join('')
      + '</tbody></table>';
    renderDetail();
  }
  function sigBox(lbl, s) { return '<div' + (s ? '' : ' class="wait"') + '><b>' + esc(lbl) + '</b><span>' + esc(s ? L(P[s[0]]) : t('sig.wait')) + '</span><em>' + esc(s ? s[1] : '—') + '</em></div>'; }
  function renderDetail() {
    const w = WOS.find((x) => x.no === SEL) || WOS[0], a = t('act');
    const acts = w.st === 'pending' ? '<button class="btn2 pri" type="button">' + esc(a.review) + '</button><button class="btn2 warn" type="button">' + esc(a.ret) + '</button>'
      : w.st === 'reviewed' ? '<button class="btn2 pri" type="button">' + esc(a.approve) + '</button><button class="btn2 warn" type="button">' + esc(a.ret) + '</button>'
      : w.st === 'sent' ? '<button class="btn2" type="button">' + esc(a.recv) + '</button>' : '';
    const used = TESTS.filter((x) => w.lines.some((l) => l.tests.includes(x[0])));
    $('woDetail').innerHTML = '<div class="hd"><h2>' + esc(w.no) + ' <small>' + esc(w.hole) + ' · ' + esc(t('samples')(w.lines.length)) + ' · ' + esc(t('tests')(nTests(w))) + '</small></h2>' + stChip(w.st) + '</div>'
      + (w.imported ? '' : '<div class="sig">' + sigBox(t('sig.prep'), w.prep) + sigBox(t('sig.rev'), w.rev) + sigBox(t('sig.app'), w.app) + '</div>')
      + (L(w.comment) ? '<div class="note"><b>' + esc(t('comment')) + ':</b> ' + esc(L(w.comment)) + '</div>' : '')
      + '<div class="acts2">' + acts + '<button class="btn2" type="button">' + esc(a.pdf) + '</button><button class="btn2" type="button">' + esc(a.xls) + '</button></div>'
      + '<h3 style="font-size:13px;margin:12px 0 6px">' + esc(t('lines')) + '</h3><div class="tblwrap" style="max-height:260px"><table class="tbl tt"><thead><tr><th>' + esc(t('smpTh').id) + '</th>' + used.map((x) => '<th>' + esc(tn(x[0])) + '</th>').join('') + '</tr></thead><tbody>'
      + w.lines.map((l, i) => '<tr><td>' + esc(l.id) + '</td>' + used.map((x) => '<td>' + (l.tests.includes(x[0]) ? (l.done >= 1 || (l.done > 0 && i < w.lines.length * l.done) ? '<span class="ck">✓</span>' : '•') : '') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'
      + '<h3 style="font-size:13px;margin:12px 0 4px">' + esc(t('hist')) + '</h3><ul class="hist">' + w.hist.map((h) => '<li><time>' + esc(h[0]) + '</time><span>' + esc(t('h.' + h[1])) + (h[2] ? ' · ' + esc(L(P[h[2]])) : '') + '</span></li>').join('') + '</ul>';
  }

  /* ---------- Захиалга үүсгэх ---------- */
  let HOLE = HOLES[0], PICK = new Set(), GRID = {};
  function renderCreate() {
    $('flow').innerHTML = t('flow').map((s, i) => '<span' + (i === 0 ? ' class="here"' : '') + '>' + esc(s) + '</span>').join('<i>→</i>');
    $('fHole').innerHTML = HOLES.map((h) => '<option' + (h === HOLE ? ' selected' : '') + '>' + esc(h) + '</option>').join('');
    $('fNo').value = 'WO-2026-025';
    const smp = SMP[HOLE] || [], th = t('smpTh');
    if (!PICK.size) smp.slice(0, 6).forEach((s) => PICK.add(s.id));
    $('smpTbl').innerHTML = '<table class="tbl grid2"><thead><tr><th></th><th>' + esc(th.id) + '</th><th>' + esc(th.ft) + '</th><th>' + esc(th.lith) + '</th><th>' + esc(th.where) + '</th><th>' + esc(th.ordered) + '</th></tr></thead><tbody>'
      + smp.map((s) => '<tr' + (PICK.has(s.id) ? '' : ' class="off"') + '><td><input type="checkbox" data-s="' + esc(s.id) + '"' + (PICK.has(s.id) ? ' checked' : '') + '></td><td>' + esc(s.id) + '</td><td>' + esc(s.from + ' – ' + s.to) + '</td><td>' + esc(L(s.lith)) + '</td><td>' + esc(t('where')[s.where]) + '</td><td>' + esc(s.ordered.map(tn).join(', ')) + '</td></tr>').join('') + '</tbody></table>';
    const away = smp.filter((s) => PICK.has(s.id) && s.where !== 'lab').length;
    $('smpWarn').textContent = away ? t('warn')(away) : '';
    const pk = smp.filter((s) => PICK.has(s.id));
    if (!Object.keys(GRID).length) pk.forEach((s, i) => { GRID[s.id] = new Set(['prep', 'mc', 'dens'].concat(i % 2 ? ['ucs'] : ['bts'])); });
    $('testTbl').innerHTML = '<table class="tbl tt grid2"><thead><tr><th>' + esc(th.id) + '</th>' + TESTS.map((x) => '<th>' + esc(tn(x[0])) + '</th>').join('') + '</tr></thead><tbody>'
      + '<tr class="ap"><td>' + esc(t('applyAll')) + '</td>' + TESTS.map((x) => '<td><input type="checkbox" data-all="' + x[0] + '"' + (pk.length && pk.every((s) => GRID[s.id] && GRID[s.id].has(x[0])) ? ' checked' : '') + '></td>').join('') + '</tr>'
      + pk.map((s) => '<tr><td>' + esc(s.id) + '</td>' + TESTS.map((x) => { const dup = s.ordered.includes(x[0]); return '<td' + (dup ? ' class="warnc" title="' + esc(t('dup')) + '"' : '') + '><input type="checkbox" data-g="' + esc(s.id) + '|' + x[0] + '"' + (GRID[s.id] && GRID[s.id].has(x[0]) ? ' checked' : '') + '></td>'; }).join('') + '</tr>').join('')
      + '</tbody></table>' + (pk.some((s) => s.ordered.length) ? '<div class="wmsg">' + esc(t('dup')) + '</div>' : '');
    const counts = {}; pk.forEach((s) => (GRID[s.id] || new Set()).forEach((k) => { counts[k] = (counts[k] || 0) + 1; }));
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    $('sum').innerHTML = '<span><b>' + esc(t('sumSel')) + ':</b> ' + esc(t('samples')(pk.length)) + ' · ' + esc(t('tests')(total)) + '</span>' + TESTS.filter((x) => counts[x[0]]).map((x) => '<span>' + esc(tn(x[0])) + ' <b>' + counts[x[0]] + '</b></span>').join('');
    $('fPrio').innerHTML = ['n', 'u'].map((k) => '<option value="' + k + '">' + esc(t('prio')[k]) + '</option>').join('');
    $('fPrep').value = L(P.bold) + ' · 2026-12-06';
    $('fRev').innerHTML = '<option>' + esc(L(P.saraa)) + '</option><option>' + esc(L(P.temuulen)) + '</option>';
    $('fApp').innerHTML = '<option>' + esc(L(P.bold)) + '</option><option>' + esc(L(P.saraa)) + '</option>';
    if (!$('fComment').value) $('fComment').placeholder = LANG === 'en' ? 'Instructions for the lab, e.g. confining pressures, priorities' : 'Лабд өгөх заавар, жишээ нь бүслэх даралт, эрэмбэ';
  }

  /* ---------- Таб, хэл ---------- */
  function toast(m) { const e = $('toast'); e.textContent = m; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => { e.style.display = 'none'; }, 3500); }
  function setTab(id) {
    ['list', 'create'].forEach((x) => { $('t-' + x).setAttribute('aria-selected', String(x === id)); $('p-' + x).classList.toggle('on', x === id); });
    history.replaceState(null, '', '#' + id);
  }
  function applyLang() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    document.title = t('title') + ' · RegaPro';
    $('asof').textContent = t('asof');
    renderList(); renderCreate();
  }
  function boot() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => setTab(b.id.slice(2))));
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; try { localStorage.setItem('dr_lang', JSON.stringify(LANG)); } catch (e) { /* хаалттай */ } if (window.ETT) ETT.setLang(LANG); applyLang(); }));
    $('kpis').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; FILTER = b.dataset.f; renderList(); });
    $('woTbl').addEventListener('click', (e) => { const r = e.target.closest('tr[data-no]'); if (!r) return; SEL = r.dataset.no; renderList(); });
    $('fHole').addEventListener('change', (e) => { HOLE = e.target.value; PICK = new Set(); GRID = {}; renderCreate(); });
    $('smpTbl').addEventListener('change', (e) => { const s = e.target.dataset.s; if (!s) return; if (e.target.checked) PICK.add(s); else PICK.delete(s); renderCreate(); });
    $('testTbl').addEventListener('change', (e) => {
      const g = e.target.dataset.g, all = e.target.dataset.all;
      if (g) { const [s, k] = g.split('|'); GRID[s] = GRID[s] || new Set(); if (e.target.checked) GRID[s].add(k); else GRID[s].delete(k); }
      if (all) (SMP[HOLE] || []).filter((s) => PICK.has(s.id)).forEach((s) => { GRID[s.id] = GRID[s.id] || new Set(); if (e.target.checked) GRID[s.id].add(all); else GRID[s.id].delete(all); });
      renderCreate();
    });
    $('bDraft').addEventListener('click', () => toast(t('toastDraft')));
    $('bSubmit').addEventListener('click', () => toast(t('toastSubmit')($('fNo').value)));
    applyLang();
    const h = (location.hash || '').slice(1); setTab(h === 'create' ? 'create' : 'list');
  }
  window.WO = { boot };
})();
