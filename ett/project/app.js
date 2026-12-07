/* =====================================================================
   RegaPro · ЭТТ · Төслийн тойм (Project overview) — ЗАГВАР
   Бүх агуулга (PROJECT) жишээ. Бодит агуулгыг нэвтэрсний дараа уншдаг
   эх сурвалжаас (репод биш) ачаалах нь зүйтэй — репо public.
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readLang = () => { try { return JSON.parse(localStorage.getItem('dr_lang')) === 'en' ? 'en' : 'mn'; } catch (e) { return 'mn'; } };
  const saveLang = (l) => { try { localStorage.setItem('dr_lang', JSON.stringify(l)); } catch (e) { /* хаалттай */ } };
  let LANG = readLang();

  const STR = {
    mn: {
      crumb: 'ЭТТ Геотехникийн судалгаа', title: 'Төслийн тойм', print: 'PDF / Хэвлэх',
      'tab.scope': 'Ажлын цар хүрээ', 'tab.schedule': 'Хуваарь', 'tab.team': 'Баг, холбоо барих', 'tab.docs': 'Баримт бичиг',
      draft: 'Загвар: нэр, тоо, огноо бүгд жишээ. Бодит агуулгаар солино.',
      'c.next': 'Гол үе шат', 'c.allSched': 'Бүтэн хуваарь →', 'c.ws': 'Ажлын хэсгүүд', 'c.wsSub': 'төлөвлөгөө ба гүйцэтгэл',
      'c.tests': 'Лабораторийн туршилт', 'c.testsSub': 'захиалсан ба хийгдсэн', 'c.excl': 'Хамрахгүй зүйл, таамаглал',
      'c.gantt': 'Төслийн хуваарь', 'c.ms': 'Гол үе шат', 'c.docs': 'Баримт бичиг ба тайлан',
      asof: (d) => 'Төлөв: ' + d + ' · тоо хэрэгслүүдээс автоматаар',
      client: 'Захиалагч', contractor: 'Гүйцэтгэгч', location: 'Байршил', period: 'Хугацаа', status: 'Төлөв', pm: 'Төслийн менежер', contract: 'Гэрээ',
      th: { n: '#', ws: 'Ажлын хэсэг', del: 'Үр дүн', qty: 'Төлөвлөгөө', prog: 'Гүйцэтгэл', tools: 'Хэрэгсэл', ms: 'Үе шат', plan: 'Төлөвлөсөн', fc: 'Таамаг / бодит', st: 'Төлөв', doc: 'Баримт', ver: 'Хувилбар', date: 'Огноо', owner: 'Хариуцагч' },
      st: { ok: 'Дууссан', go: 'Хэвийн', risk: 'Эрсдэлтэй', late: 'Хоцорсон', na: 'Эхлээгүй' },
      leg: { pl: 'Төлөвлөгөө', ac: 'Гүйцэтгэл', fc: 'Таамаг', ms: 'Үе шат', td: 'Өнөөдөр' },
      today: 'Өнөөдөр', ganttSub: (a, b) => a + ' – ' + b, done: 'хийгдсэн', of: '/', days: (n) => n + ' хоног', left: (n) => n + ' хоног үлдсэн', ago: (n) => n + ' хоногийн өмнө',
      months: ['1-р', '2-р', '3-р', '4-р', '5-р', '6-р', '7-р', '8-р', '9-р', '10-р', '11-р', '12-р'],
      kpi: { holes: 'GT цооног', m: 'Өрөмдсөн метр', samp: 'Дээж', lab: 'Лабын туршилт', time: 'Хугацааны явц', hse: 'Осолгүй хоног' },
      kpiSub: { holes: 'төлөвлөсөн', m: 'төлөвлөсөн', samp: 'захиалсан', lab: 'захиалсан', time: 'хугацаа өнгөрсөн', hse: 'сүүлийн тайлангаар' }
    },
    en: {
      crumb: 'ETT Geotechnical Investigation', title: 'Project overview', print: 'PDF / Print',
      'tab.scope': 'Scope of work', 'tab.schedule': 'Schedule', 'tab.team': 'Team & contacts', 'tab.docs': 'Documents',
      draft: 'Draft layout: all names, numbers and dates are examples, to be replaced with the real content.',
      'c.next': 'Key milestones', 'c.allSched': 'Full schedule →', 'c.ws': 'Workstreams', 'c.wsSub': 'planned vs actual',
      'c.tests': 'Laboratory testing', 'c.testsSub': 'ordered vs completed', 'c.excl': 'Exclusions and assumptions',
      'c.gantt': 'Project schedule', 'c.ms': 'Key milestones', 'c.docs': 'Documents and deliverables',
      asof: (d) => 'Status: ' + d + ' · figures pulled automatically from the tools',
      client: 'Client', contractor: 'Contractor', location: 'Location', period: 'Period', status: 'Status', pm: 'Project manager', contract: 'Contract',
      th: { n: '#', ws: 'Workstream', del: 'Deliverable', qty: 'Planned', prog: 'Progress', tools: 'Tools', ms: 'Milestone', plan: 'Planned', fc: 'Forecast / actual', st: 'Status', doc: 'Document', ver: 'Version', date: 'Date', owner: 'Owner' },
      st: { ok: 'Done', go: 'On track', risk: 'At risk', late: 'Late', na: 'Not started' },
      leg: { pl: 'Planned', ac: 'Actual', fc: 'Forecast', ms: 'Milestone', td: 'Today' },
      today: 'Today', ganttSub: (a, b) => a + ' – ' + b, done: 'done', of: 'of', days: (n) => n + ' days', left: (n) => n + ' days left', ago: (n) => n + ' days ago',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      kpi: { holes: 'GT holes', m: 'Metres drilled', samp: 'Samples', lab: 'Lab tests', time: 'Time elapsed', hse: 'Incident-free days' },
      kpiSub: { holes: 'planned', m: 'planned', samp: 'ordered', lab: 'ordered', time: 'of contract period', hse: 'per latest report' }
    }
  };
  const t = (k) => { const S = STR[LANG]; const v = k in S ? S[k] : k.split('.').reduce((o, p) => (o ? o[p] : undefined), S); return v == null ? k : v; };
  const L = (o) => (o && typeof o === 'object' && ('mn' in o || 'en' in o)) ? (o[LANG] || o.mn) : o;

  /* ---------- ЖИШЭЭ агуулга (бүгд зохиомол) ---------- */
  const PROJECT = {
    name: { mn: 'ЭТТ Геотехникийн судалгаа', en: 'ETT Geotechnical Investigation' },
    lead: {
      mn: 'Уурхайн хэсгийн чулуулаг, хөрсний геотехникийн нөхцөлийг тодорхойлох: геотехникийн өрөмдлөг, керний баримтжуулалт, дээжлэлт, геофизикийн каротаж, лабораторийн туршилт, 3D загвар болон тайлан.',
      en: 'Characterise rock and soil conditions across the mine area: geotechnical drilling, core logging, sampling, downhole geophysics, laboratory testing, a 3D model and reporting.'
    },
    facts: [
      ['client', { mn: '[Захиалагчийн нэр]', en: '[Client name]' }],
      ['contractor', 'RegaPro'],
      ['location', { mn: '[Талбай, аймаг]', en: '[Site, province]' }],
      ['contract', { mn: '[Гэрээний дугаар]', en: '[Contract no.]' }],
      ['period', '2026-01-05 – 2027-03-31'],
      ['pm', { mn: '[Нэр]', en: '[Name]' }]
    ],
    start: '2026-01-05', end: '2027-03-31',
    kpis: [
      { k: 'holes', v: 142, of: 160, u: '' },
      { k: 'm', v: 18450, of: 21000, u: 'м' },
      { k: 'samp', v: 2860, of: 3100, u: '' },
      { k: 'lab', v: 7420, of: 10600, u: '' },
      { k: 'time', pct: true },
      { k: 'hse', v: 214, u: { mn: 'хоног', en: 'days' }, hero: true }
    ],
    ws: [
      { nm: { mn: 'Геотехникийн өрөмдлөг', en: 'Geotechnical drilling' }, d: { mn: 'GT цооног, керн', en: 'GT holes, core' }, qty: { mn: '160 цооног · 21,000 м', en: '160 holes · 21,000 m' }, p: 0.88, tools: ['dailyreport', 'drilling-map'] },
      { nm: { mn: 'Керний баримтжуулалт', en: 'Core logging and photos' }, d: { mn: 'Run бүрийн зураг, лог', en: 'Run photos, logs' }, qty: { mn: 'бүх цооног', en: 'all holes' }, p: 0.86, tools: ['run-info', 'sample-log'] },
      { nm: { mn: 'Дээжлэлт', en: 'Rock and soil sampling' }, d: { mn: 'Дээж, сав, паспорт', en: 'Samples, coolers, passports' }, qty: { mn: '3,100 дээж', en: '3,100 samples' }, p: 0.92, tools: ['rock-sampling', 'sample-list'] },
      { nm: { mn: 'Геофизикийн каротаж', en: 'Downhole geophysics' }, d: { mn: 'Гамма, нягт, эсэргүүцэл, sonic, AC', en: 'Gamma, density, resistivity, sonic, televiewer' }, qty: { mn: '120 цооног', en: '120 holes' }, p: 0.71, tools: ['sample-log'] },
      { nm: { mn: 'Усны түвшний хэмжилт', en: 'Water level monitoring' }, d: { mn: 'Цооног дахь усны түвшин', en: 'Water level in holes' }, qty: { mn: 'бүх цооног', en: 'all holes' }, p: 0.83, tools: ['water-depth'] },
      { nm: { mn: 'Дээж тээвэрлэлт, хадгалалт', en: 'Sample transport and storage' }, d: { mn: 'Тээврийн акт, температур', en: 'Chain of custody, temperature' }, qty: { mn: 'бүх дээж', en: 'all samples' }, p: 0.9, tools: ['transportation', 'monitoring'] },
      { nm: { mn: 'Лабораторийн туршилт', en: 'Laboratory testing' }, d: { mn: '9 төрлийн туршилт', en: '9 test types' }, qty: { mn: '10,600 туршилт', en: '10,600 tests' }, p: 0.7, tools: ['lab-progress'] },
      { nm: { mn: '3D загвар, зүсэлт', en: '3D model and sections' }, d: { mn: 'Цооногийн 3D, геологийн зүсэлт', en: 'Drillhole 3D, geological sections' }, qty: { mn: '1 загвар', en: '1 model' }, p: 0.35, tools: ['3d'] },
      { nm: { mn: 'Тайлагнал', en: 'Reporting' }, d: { mn: 'Өдөр тутмын, ХАБ, эцсийн тайлан', en: 'Daily, HSE and final reports' }, qty: { mn: 'гэрээний дагуу', en: 'per contract' }, p: 0.5, tools: ['dailyreport', 'safety'] }
    ],
    tests: [
      ['Чийг', 'Moisture', 1900, 1640], ['Нягт', 'Density', 1800, 1420], ['Хувийн жин', 'Specific gravity', 1500, 1180],
      ['BTS (сунах)', 'Tensile (BTS)', 1200, 860], ['UCS', 'UCS', 1300, 820], ['Гурван тэнхлэгт', 'Triaxial', 700, 390],
      ['Шууд зүсэлт', 'Direct shear', 600, 300], ['Slake', 'Slake durability', 900, 520], ['Чийгт мэдрэмж', 'Moisture sensitivity', 700, 177]
    ],
    excl: [
      { mn: 'Гидрогеологийн шахалтын туршилт хамрахгүй', en: 'Hydrogeological pumping tests are excluded' },
      { mn: 'Талбайд нэвтрэх зам, хуаранг захиалагч хариуцна', en: 'Site access and camp provided by the client' },
      { mn: 'Цаг агаарын улмаас зогссон хоногийг хуваарьт тооцохгүй', en: 'Weather stand-down days are excluded from the schedule' },
      { mn: 'Лабын туршилтыг гэрээт лабораторид хийнэ', en: 'Testing is done at the contracted laboratory' }
    ],
    /* Хуваарь: [нэр, төлөвлөсөн эхлэл, дуусах, бодит эхлэл, бодит/таамаг дуусах, гүйцэтгэл 0–1, бүлэг] */
    tasks: [
      { g: { mn: 'Хээрийн ажил', en: 'Field work' } },
      { nm: { mn: 'Бэлтгэл, ажилчид байршуулах', en: 'Mobilisation' }, ps: '2026-01-05', pe: '2026-02-10', as: '2026-01-05', ae: '2026-02-14', p: 1 },
      { nm: { mn: 'Өрөмдлөг — 1-р үе', en: 'Drilling — phase 1' }, ps: '2026-02-10', pe: '2026-06-30', as: '2026-02-16', ae: '2026-07-04', p: 1 },
      { nm: { mn: 'Өрөмдлөг — 2-р үе', en: 'Drilling — phase 2' }, ps: '2026-07-01', pe: '2026-08-31', as: '2026-07-05', ae: '2026-09-08', p: 1 },
      { nm: { mn: 'Өрөмдлөг — 3-р үе', en: 'Drilling — phase 3' }, ps: '2026-09-01', pe: '2026-11-30', as: '2026-09-09', ae: '2026-12-20', p: 0.78 },
      { nm: { mn: 'Геофизикийн каротаж', en: 'Downhole geophysics' }, ps: '2026-03-01', pe: '2026-12-10', as: '2026-03-10', ae: '2026-12-28', p: 0.71 },
      { nm: { mn: 'Дээж тээвэрлэлт', en: 'Sample transport' }, ps: '2026-02-20', pe: '2026-12-15', as: '2026-02-24', ae: '2026-12-24', p: 0.9 },
      { g: { mn: 'Лаборатори ба тайлан', en: 'Laboratory and reporting' } },
      { nm: { mn: 'Лабораторийн туршилт', en: 'Laboratory testing' }, ps: '2026-01-20', pe: '2027-01-15', as: '2026-01-26', ae: '2027-02-05', p: 0.7 },
      { nm: { mn: '3D загвар, зүсэлт', en: '3D model and sections' }, ps: '2026-10-01', pe: '2027-02-10', as: '2026-10-05', ae: '2027-02-15', p: 0.35 },
      { nm: { mn: 'Тайлангийн төсөл', en: 'Draft report' }, ps: '2027-01-15', pe: '2027-02-28', p: 0 },
      { nm: { mn: 'Эцсийн тайлан', en: 'Final report' }, ps: '2027-03-01', pe: '2027-03-31', p: 0 }
    ],
    ms: [
      { nm: { mn: 'Ажил эхэлсэн', en: 'Project start' }, d: '2026-01-05', a: '2026-01-05', st: 'ok' },
      { nm: { mn: 'Өрөмдлөг 1-р үе дууссан', en: 'Drilling phase 1 complete' }, d: '2026-06-30', a: '2026-07-04', st: 'ok' },
      { nm: { mn: 'Хээрийн ажил дуусах', en: 'Field work complete' }, d: '2026-11-30', a: '2026-12-20', st: 'late' },
      { nm: { mn: 'Лабын туршилт дуусах', en: 'Laboratory testing complete' }, d: '2027-01-15', a: '2027-02-05', st: 'risk' },
      { nm: { mn: 'Тайлангийн төсөл хүлээлгэх', en: 'Draft report submitted' }, d: '2027-02-28', a: '2027-02-28', st: 'go' },
      { nm: { mn: 'Эцсийн тайлан хүлээлгэх', en: 'Final report submitted' }, d: '2027-03-31', a: '2027-03-31', st: 'go' }
    ],
    team: [
      { g: { mn: 'Захиалагч', en: 'Client' }, p: [
        { n: { mn: '[Нэр Овог]', en: '[Full name]' }, r: { mn: 'Төслийн хариуцагч', en: 'Project representative' }, o: { mn: '[Захиалагч]', en: '[Client]' }, c: 'name@client.mn · +976 ….', col: '#5b6670' },
        { n: { mn: '[Нэр Овог]', en: '[Full name]' }, r: { mn: 'Геотехникийн инженер', en: 'Geotechnical engineer' }, o: { mn: '[Захиалагч]', en: '[Client]' }, c: 'name@client.mn', col: '#5b6670' }] },
      { g: { mn: 'RegaPro', en: 'RegaPro' }, p: [
        { n: { mn: '[Нэр Овог]', en: '[Full name]' }, r: { mn: 'Төслийн менежер', en: 'Project manager' }, o: 'RegaPro', c: 'name@regapro.com · +976 ….', col: '#2E8B33' },
        { n: { mn: '[Нэр Овог]', en: '[Full name]' }, r: { mn: 'Ахлах геологич (талбай)', en: 'Senior site geologist' }, o: 'RegaPro', c: 'name@regapro.com', col: '#2E8B33' },
        { n: { mn: '[Нэр Овог]', en: '[Full name]' }, r: { mn: 'ХАБ-ын ажилтан', en: 'HSE officer' }, o: 'RegaPro', c: 'name@regapro.com', col: '#2E8B33' },
        { n: { mn: '[Нэр Овог]', en: '[Full name]' }, r: { mn: 'Өгөгдөл, GIS', en: 'Data and GIS' }, o: 'RegaPro', c: 'name@regapro.com', col: '#2E8B33' }] },
      { g: { mn: 'Туслан гүйцэтгэгч', en: 'Subcontractors' }, p: [
        { n: { mn: '[Компани]', en: '[Company]' }, r: { mn: 'Өрөмдлөг', en: 'Drilling' }, o: { mn: '[Холбоо барих хүн]', en: '[Contact person]' }, c: '+976 ….', col: '#f47230' },
        { n: { mn: '[Лаборатори]', en: '[Laboratory]' }, r: { mn: 'Лабораторийн туршилт', en: 'Laboratory testing' }, o: { mn: '[Холбоо барих хүн]', en: '[Contact person]' }, c: '+976 ….', col: '#00a07a' },
        { n: { mn: '[Компани]', en: '[Company]' }, r: { mn: 'Геофизикийн каротаж', en: 'Downhole geophysics' }, o: { mn: '[Холбоо барих хүн]', en: '[Contact person]' }, c: '+976 ….', col: '#6a4ce2' }] }
    ],
    docs: [
      { ic: 'PDF', col: '#c62828', n: { mn: 'Гэрээ ба ажлын даалгавар', en: 'Contract and scope of work' }, v: 'v1.0', d: '2026-01-05', o: 'RegaPro', st: 'ok' },
      { ic: 'PDF', col: '#c62828', n: { mn: 'Өрөмдлөгийн хөтөлбөр', en: 'Drilling programme' }, v: 'v2.1', d: '2026-07-01', o: 'RegaPro', st: 'ok' },
      { ic: 'PDF', col: '#c62828', n: { mn: 'ХАБ-ын төлөвлөгөө', en: 'HSE plan' }, v: 'v1.2', d: '2026-02-01', o: 'RegaPro', st: 'ok' },
      { ic: 'DOC', col: '#1f5fae', n: { mn: 'QA/QC төлөвлөгөө', en: 'QA/QC plan' }, v: 'v1.0', d: '2026-02-10', o: 'RegaPro', st: 'ok' },
      { ic: 'XLS', col: '#1d6f42', n: { mn: 'Лабын ажлын захиалга', en: 'Laboratory work orders' }, v: '—', d: '2026-11-28', o: { mn: 'Лаб', en: 'Lab' }, st: 'go' },
      { ic: 'PDF', col: '#c62828', n: { mn: 'Сарын тайлан — 11-р сар', en: 'Monthly report — November' }, v: 'v1.0', d: '2026-12-03', o: 'RegaPro', st: 'ok' },
      { ic: 'DOC', col: '#1f5fae', n: { mn: 'Тайлангийн төсөл', en: 'Draft report' }, v: '—', d: '2027-02-28', o: 'RegaPro', st: 'na' },
      { ic: 'PDF', col: '#c62828', n: { mn: 'Эцсийн тайлан', en: 'Final report' }, v: '—', d: '2027-03-31', o: 'RegaPro', st: 'na' }
    ]
  };

  /* ---------- Туслах ---------- */
  const D = (s) => new Date(s + 'T00:00:00');
  const DAY = 864e5;
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fmtI = (n) => Math.round(n).toLocaleString('en-US');
  const pct = (p) => Math.round(p * 100) + '%';
  const toolOf = (id) => (window.ETT_TOOLS || []).find((x) => x.id === id);
  const toolName = (id) => { const x = toolOf(id); return x ? (x[LANG] || x.mn).name : id; };
  const stChip = (s) => '<span class="st ' + s + '">' + esc(t('st.' + s)) + '</span>';
  const bar = (p, col) => '<div class="pbar"><i style="width:' + Math.max(0, Math.min(100, p * 100)).toFixed(1) + '%' + (col ? ';background:' + col : '') + '"></i></div>';

  /* ---------- Ажлын цар хүрээ ---------- */
  function renderScope() {
    const P = PROJECT, now = today();
    const s = D(P.start), e = D(P.end), tp = Math.max(0, Math.min(1, (now - s) / (e - s)));
    $('pjCard').innerHTML = '<h2 class="big">' + esc(L(P.name)) + '</h2><p class="lead">' + esc(L(P.lead)) + '</p>'
      + '<dl class="kv">' + P.facts.map(([k, v]) => '<dt>' + esc(t(k)) + '</dt><dd>' + esc(L(v)) + '</dd>').join('')
      + '<dt>' + esc(t('status')) + '</dt><dd>' + stChip('risk') + '</dd></dl>';
    $('kpis').innerHTML = P.kpis.map((k) => {
      if (k.pct) {
        const left = Math.round((e - now) / DAY);
        return '<div class="card kpi"><span class="lbl">' + esc(t('kpi.' + k.k)) + '</span><span class="val">' + pct(tp) + '</span>' + bar(tp, '#1B4560') + '<span class="dl">' + esc(t('left')(left)) + '</span></div>';
      }
      if (k.hero) return '<div class="card kpi"><span class="lbl">' + esc(t('kpi.' + k.k)) + '</span><span class="val" style="color:#1e5e2c">' + fmtI(k.v) + '<small>' + esc(L(k.u)) + '</small></span><span class="dl">' + esc(t('kpiSub.' + k.k)) + '</span></div>';
      const p = k.v / k.of;
      return '<div class="card kpi"><span class="lbl">' + esc(t('kpi.' + k.k)) + '</span><span class="val">' + fmtI(k.v) + (k.u ? '<small>' + esc(LANG === 'en' && k.u === 'м' ? 'm' : k.u) + '</small>' : '') + '</span>'
        + bar(p) + '<span class="dl"><b>' + pct(p) + '</b>' + esc(t('of')) + ' ' + fmtI(k.of) + ' ' + esc(t('kpiSub.' + k.k)) + '</span></div>';
    }).join('');
    const th = t('th');
    $('wsTbl').innerHTML = '<table class="tbl ws"><thead><tr><th>' + th.n + '</th><th>' + esc(th.ws) + '</th><th class="hide-s">' + esc(th.qty) + '</th><th>' + esc(th.prog) + '</th><th class="hide-s">' + esc(th.tools) + '</th></tr></thead><tbody>'
      + P.ws.map((w, i) => '<tr><td class="n">' + (i + 1) + '</td><td class="nm"><b>' + esc(L(w.nm)) + '</b><span>' + esc(L(w.d)) + '</span></td><td class="hide-s">' + esc(L(w.qty)) + '</td>'
        + '<td class="pr"><small><b>' + pct(w.p) + '</b> ' + esc(t('done')) + '</small>' + bar(w.p, w.p >= 0.85 ? '' : w.p >= 0.6 ? '#257de0' : '#f2a600') + '</td>'
        + '<td class="hide-s"><div class="tl">' + w.tools.map((id) => { const x = toolOf(id); return x ? '<a href="../' + esc(x.path) + '">' + esc(toolName(id)) + ' →</a>' : ''; }).join('') + '</div></td></tr>').join('')
      + '</tbody></table>';
    $('tests').innerHTML = P.tests.map(([mn, en, o, d]) => '<div class="tst"><b>' + esc(LANG === 'en' ? en : mn) + '</b><span>' + fmtI(d) + ' / ' + fmtI(o) + ' · ' + pct(d / o) + '</span>' + bar(d / o, '#00a07a') + '</div>').join('');
    $('excl').innerHTML = P.excl.map((x) => '<li>' + esc(L(x)) + '</li>').join('');
    $('msMini').innerHTML = '<table class="tbl"><tbody>' + P.ms.map((m) => {
      const dd = Math.round((D(m.a || m.d) - now) / DAY);
      return '<tr><td><b style="font-weight:600">' + esc(L(m.nm)) + '</b><div style="font-size:12px;color:var(--ink-3)">' + esc(m.a || m.d) + (m.st === 'ok' ? '' : ' · ' + esc(dd >= 0 ? t('left')(dd) : t('ago')(-dd))) + '</div></td><td class="num">' + stChip(m.st) + '</td></tr>';
    }).join('') + '</tbody></table>';
    $('asof').textContent = t('asof')(ymd(now));
  }

  /* ---------- Хуваарь (Гант) ---------- */
  function renderGantt() {
    const P = PROJECT, box = $('gantt');
    const s0 = D('2026-01-01'), e0 = D('2027-04-01'), now = today();
    const W = Math.max(980, box.parentElement.clientWidth), LW = Math.min(250, Math.max(190, W * 0.2)), RW = W - LW - 12;
    const rowH = 30, top = 54, rows = P.tasks.length, H = top + rows * rowH + 10;
    const x = (d) => LW + ((d - s0) / (e0 - s0)) * RW;
    let svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('c.gantt')) + '" font-family="Inter,Segoe UI,Arial,sans-serif">';
    // сарууд
    for (let d = new Date(s0); d < e0; d.setMonth(d.getMonth() + 1)) {
      const a = x(d), n = new Date(d); n.setMonth(n.getMonth() + 1); const b = x(n);
      const q = d.getMonth() % 2 === 0;
      if (q) svg += '<rect x="' + a + '" y="' + (top - 4) + '" width="' + (b - a) + '" height="' + (rows * rowH + 6) + '" fill="#f6f8fa"/>';
      svg += '<text x="' + ((a + b) / 2) + '" y="' + (top - 12) + '" text-anchor="middle" font-size="11.5" fill="#5b6670">' + esc(t('months')[d.getMonth()]) + '</text>';
      if (d.getMonth() === 0) svg += '<text x="' + (a + 3) + '" y="13" font-size="12" font-weight="700" fill="#191919">' + d.getFullYear() + '</text><line x1="' + a + '" x2="' + a + '" y1="18" y2="' + (H - 6) + '" stroke="#c2c2c2"/>';
    }
    P.tasks.forEach((tk, i) => {
      const y = top + i * rowH;
      svg += '<line x1="0" x2="' + W + '" y1="' + (y + rowH) + '" y2="' + (y + rowH) + '" stroke="#eef1f4"/>';
      if (tk.g) { svg += '<text x="4" y="' + (y + 19) + '" font-size="11" font-weight="700" letter-spacing=".05em" fill="#5b6670">' + esc(L(tk.g).toUpperCase()) + '</text>'; return; }
      svg += '<text x="14" y="' + (y + 19) + '" font-size="13" fill="#191919">' + esc(L(tk.nm)) + '</text>';
      const ps = x(D(tk.ps)), pe = x(D(tk.pe));
      svg += '<rect x="' + ps + '" y="' + (y + 7) + '" width="' + Math.max(3, pe - ps) + '" height="16" rx="4" fill="#e3eaf0" stroke="#b9c7d3"/>';
      if (tk.as) {
        const as = x(D(tk.as)), ae = x(D(tk.ae)), cut = Math.min(ae, x(now));
        const late = D(tk.ae) > D(tk.pe);
        if (tk.p >= 1) svg += '<rect x="' + as + '" y="' + (y + 10) + '" width="' + Math.max(3, ae - as) + '" height="10" rx="3" fill="#2E8B33"/>';
        else {
          svg += '<rect x="' + as + '" y="' + (y + 10) + '" width="' + Math.max(3, cut - as) + '" height="10" rx="3" fill="#2E8B33"/>';
          svg += '<rect x="' + cut + '" y="' + (y + 10) + '" width="' + Math.max(0, ae - cut) + '" height="10" rx="3" fill="url(#hatch)"/>';
        }
        svg += '<text x="' + (Math.max(ae, pe) + 6) + '" y="' + (y + 19) + '" font-size="11.5" font-weight="600" fill="' + (late && tk.p < 1 ? '#b3261e' : '#5b6670') + '">' + pct(tk.p) + (late && tk.p < 1 ? ' · +' + Math.round((D(tk.ae) - D(tk.pe)) / DAY) + 'd' : '') + '</text>';
      }
    });
    // үе шат
    P.ms.forEach((m) => {
      const cx = x(D(m.a || m.d)), cy = top - 2;
      svg += '<rect x="' + (cx - 5) + '" y="' + (cy - 5) + '" width="10" height="10" transform="rotate(45 ' + cx + ' ' + cy + ')" fill="' + (m.st === 'late' ? '#b3261e' : m.st === 'risk' ? '#d68a00' : '#12344A') + '"><title>' + esc(L(m.nm) + ' · ' + (m.a || m.d)) + '</title></rect>';
    });
    // өнөөдөр
    const tx = x(now);
    svg += '<line x1="' + tx + '" x2="' + tx + '" y1="18" y2="' + (H - 6) + '" stroke="#d93025" stroke-width="2" stroke-dasharray="4 3"/>'
      + '<rect x="' + (tx - 36) + '" y="1" width="72" height="17" rx="8.5" fill="#d93025"/><text x="' + tx + '" y="13.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">' + esc(t('today')) + ' ' + ymd(now).slice(5) + '</text>';
    svg += '<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#b9dfbe"/><rect width="4" height="8" fill="#7fbf86"/></pattern></defs></svg>';
    box.innerHTML = svg;
    $('ganttSub').textContent = t('ganttSub')(P.start, P.end);
    const lg = t('leg');
    $('glg').innerHTML = '<span><i class="pl"></i>' + esc(lg.pl) + '</span><span><i class="ac"></i>' + esc(lg.ac) + '</span><span><i class="fc"></i>' + esc(lg.fc) + '</span><span><i class="ms"></i>' + esc(lg.ms) + '</span><span><i class="td"></i>' + esc(lg.td) + '</span>';
    const th = t('th');
    $('msTbl').innerHTML = '<table class="tbl"><thead><tr><th>' + esc(th.ms) + '</th><th>' + esc(th.plan) + '</th><th>' + esc(th.fc) + '</th><th>' + esc(th.st) + '</th></tr></thead><tbody>'
      + P.ms.map((m) => { const dv = Math.round((D(m.a) - D(m.d)) / DAY); return '<tr><td><b style="font-weight:600">' + esc(L(m.nm)) + '</b></td><td>' + esc(m.d) + '</td><td>' + esc(m.a) + (dv > 0 ? ' <span style="color:#b3261e;font-weight:600">+' + dv + 'd</span>' : '') + '</td><td>' + stChip(m.st) + '</td></tr>'; }).join('')
      + '</tbody></table>';
  }

  /* ---------- Баг, баримт ---------- */
  function renderTeam() {
    $('teamBox').innerHTML = PROJECT.team.map((g) => '<p class="grp">' + esc(L(g.g)) + '</p><div class="team" style="margin-bottom:16px">' + g.p.map((p) => {
      const n = L(p.n), ini = n.replace(/[[\]]/g, '').split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase();
      return '<div class="pc"><div class="av" style="background:' + p.col + '">' + esc(ini) + '</div><div><b>' + esc(n) + '</b><div class="rl">' + esc(L(p.r)) + '</div><div class="org">' + esc(L(p.o)) + '</div><div class="ct">' + esc(p.c) + '</div></div></div>';
    }).join('') + '</div>').join('');
    const th = t('th');
    $('docTbl').innerHTML = '<table class="tbl docs"><thead><tr><th>' + esc(th.doc) + '</th><th>' + esc(th.ver) + '</th><th>' + esc(th.date) + '</th><th>' + esc(th.owner) + '</th><th>' + esc(th.st) + '</th></tr></thead><tbody>'
      + PROJECT.docs.map((d) => '<tr><td class="nm"><span class="ic" style="background:' + d.col + '">' + d.ic + '</span><a href="#" onclick="return false">' + esc(L(d.n)) + '</a></td><td>' + esc(d.v) + '</td><td>' + esc(d.d) + '</td><td>' + esc(L(d.o)) + '</td><td>' + stChip(d.st) + '</td></tr>').join('')
      + '</tbody></table>';
  }

  /* ---------- Таб, хэл ---------- */
  const TABS = ['scope', 'schedule', 'team', 'docs'];
  function showTab(id, push) {
    if (!TABS.includes(id)) id = 'scope';
    TABS.forEach((x) => {
      const b = $('t-' + x), p = $('p-' + x); if (!b || !p) return;
      b.setAttribute('aria-selected', String(x === id)); p.classList.toggle('on', x === id);
    });
    if (id === 'schedule') renderGantt();
    if (push) { const u = new URL(location.href); u.searchParams.set('tab', id); history.replaceState(null, '', u); }
  }
  function applyLang() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    document.title = t('title') + ' · RegaPro';
    renderScope(); renderTeam();
    if ($('p-schedule').classList.contains('on')) renderGantt();
  }
  function boot() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => showTab(b.id.slice(2), true)));
    document.querySelectorAll('[data-goto]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); showTab(a.dataset.goto, true); }));
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; saveLang(LANG); if (window.ETT) ETT.setLang(LANG); applyLang(); }));
    $('printBtn').addEventListener('click', () => window.print());
    let rt = null; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if ($('p-schedule').classList.contains('on')) renderGantt(); }, 150); });
    applyLang();
    showTab(new URLSearchParams(location.search).get('tab') || 'scope', false);
  }
  window.PRJ = { boot };
})();
