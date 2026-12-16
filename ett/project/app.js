/* =====================================================================
   RegaPro · ЭТТ · Төслийн тойм (Project overview)
   «Хуваарь» таб — бодит огноо, нэвтэрсний дараа хөтөч дотор татна (репод өгөгдөл байхгүй).
   «Баг, холбоо барих» таб — нэр, и-мэйлийг ETT_Project_Contacts хүснэгтээс нэвтэрсний дараа татна
   (байгууллагад хуваалцсан, зөвхөн унших; засварыг ArcGIS дээр хийнэ).
   Бусад таб (PROJECT) — жишээ агуулга. Репо public: бодит өгөгдлийг энд бичихгүй.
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
      crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Төслийн тойм', print: 'PDF / Хэвлэх',
      'tab.scope': 'Ажлын цар хүрээ', 'tab.schedule': 'Хуваарь', 'tab.team': 'Баг, холбоо барих', 'tab.docs': 'Баримт бичиг',
      draft: 'Загвар: нэр, тоо, огноо бүгд жишээ. Бодит агуулгаар солино.',
      tm: {
        signHd: 'Холбоо барих мэдээллийг харахын тулд нэвтэрнэ үү',
        signP: 'Нэр, и-мэйл зөвхөн нэвтэрсэн хэрэглэгчид харагдана.',
        empty: 'Холбоо барих хүн бүртгэгдээгүй байна.'
      },
      'c.next': 'Гол үе шат', 'c.allSched': 'Бүтэн хуваарь →', 'c.ws': 'Ажлын хэсгүүд', 'c.wsSub': 'төлөвлөгөө ба гүйцэтгэл',
      'c.tests': 'Лабораторийн туршилт', 'c.testsSub': 'захиалсан ба хийгдсэн', 'c.excl': 'Хамрахгүй зүйл, таамаглал',
      'c.gantt': 'Төслийн хуваарь', 'c.ms': 'Гол үе шат', 'c.kd': 'Гол огноо', 'c.docs': 'Баримт бичиг ба тайлан',
      asof: (d) => 'Төлөв: ' + d + ' · тоо хэрэгслүүдээс автоматаар',
      pname: 'Төслийн нэр', dev: 'Боловсруулалт', advisor: 'Төслийн олон улсын зөвлөх',
      client: 'Захиалагч', contractor: 'Гүйцэтгэгч', location: 'Байршил', period: 'Хугацаа', status: 'Төлөв', pm: 'Төслийн менежер', contract: 'Гэрээ',
      th: { n: '#', ws: 'Ажлын хэсэг', del: 'Үр дүн', qty: 'Төлөвлөгөө', prog: 'Гүйцэтгэл', tools: 'Хэрэгсэл', ms: 'Үе шат', plan: 'Төлөвлөсөн', fc: 'Таамаг / бодит', st: 'Төлөв', doc: 'Баримт', ver: 'Хувилбар', date: 'Огноо', owner: 'Хариуцагч' },
      st: { ok: 'Дууссан', go: 'Хэвийн', risk: 'Эрсдэлтэй', late: 'Хоцорсон', na: 'Эхлээгүй', ongoing: 'Үргэлжилж байна' },
      leg: { pl: 'Төлөвлөгөө', ac: 'Гүйцэтгэл', fc: 'Таамаг', ms: 'Үе шат', td: 'Өнөөдөр' },
      today: 'Өнөөдөр', ganttSub: (a, b) => a + ' – ' + b, done: 'хийгдсэн', of: '/', days: (n) => n + ' хоног', left: (n) => n + ' хоног үлдсэн', ago: (n) => n + ' хоногийн өмнө',
      months: ['1-р', '2-р', '3-р', '4-р', '5-р', '6-р', '7-р', '8-р', '9-р', '10-р', '11-р', '12-р'],
      kpi: { holes: 'GT цооног', m: 'Өрөмдсөн метр', samp: 'Дээж', lab: 'Лабын туршилт', time: 'Хугацааны явц', hse: 'Осолгүй хоног' },
      kpiSub: { holes: 'төлөвлөсөн', m: 'төлөвлөсөн', samp: 'захиалсан', lab: 'захиалсан', time: 'хугацаа өнгөрсөн', hse: 'сүүлийн тайлангаар' },
      sc: {
        signHd: 'Бодит хуваарийг харахын тулд нэвтэрнэ үү',
        signP: 'Огноог өрөмдлөгийн өдөр тутмын мэдээ, лабын өдрийн тайлан, захиалгын хуудаснаас шууд татна.',
        signBtn: 'Нэвтрэх', loading: 'Өгөгдөл ачаалж байна…', err: 'Өгөгдөл ачаалж чадсангүй', retry: 'Дахин оролдох',
        libErr: 'Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин оролдоно уу.',
        expand: 'Бүгдийг дэлгэх', collapse: 'Бүгдийг хураах', links: 'Өрөмдлөг → туршилтын холбоос', refresh: 'Шинэчлэх',
        src: (tm) => 'Эх сурвалж: өрөмдлөгийн өдөр тутмын мэдээ, лабын өдрийн тайлан, захиалгын хуудас' + (tm ? ' · ' + tm + '-д татсан' : ''),
        src_: { lab: 'лабын өдрийн тайлан', order: 'захиалгын хуудас' },
        miss: (x) => 'Ачаалагдаагүй: ' + x + ' — лабын хэсэг дутуу байж болно.',
        sub: (a) => a + ' – өнөөдөр · бодит огноо',
        gDrill: 'Өрөмдлөг', gLab: 'Лабын туршилт',
        nHoles: (n) => n + ' цооног', nRun: (n) => n + ' өрөмдөж байна',
        drillSum: (n, m, smp) => n + ' цооног · ' + m + ' м · ' + smp + ' дээж',
        labSum: (p, d, pl) => p + ' · ' + d + ' / ' + pl + ' шинжилгээ',
        labSum2: (d, pl, n) => d + ' / ' + pl + ' шинжилгээ · ' + n + ' цооногийн захиалга',
        mSmp: (m, smp) => m + ' м · ' + smp + ' дээж',
        drilling: 'өрөмдөж байна', eta: (d) => 'дуусах ≈ ' + d, noEta: 'дуусах огноо тодорхойгүй',
        active: 'хийгдэж байна', paused: (d) => 'сүүлд ' + d, wait: 'эхлээгүй', noOrder: 'захиалгагүй', tests: (n) => n + ' шинжилгээ',
        tDrill: (sp, m, smp) => 'Өрөмдсөн: ' + sp + ' · ' + m + ' м · ' + smp + ' дээж', tPlan: (m) => 'Төлөвлөсөн гүн: ' + m + ' м',
        tSt: (x) => 'Хөтөлбөрийн төлөв: ' + x, tRate: (m) => 'Сүүлийн 7 хоногт өдөрт ≈ ' + m + ' м',
        tLab: (sp, d) => 'Туршилт: ' + sp + ' · ' + d + ' шинжилгээ', tSmp: (n) => 'Захиалгын хуудсанд ' + n + ' дээж', tLast: (d) => 'Сүүлийн бүртгэл: ' + d,
        leg: { drill: 'Өрөмдлөг', run: 'Өрөмдөж байна — дуусах таамаг', lab: 'Лабын туршилт (будсан хэсэг = гүйцэтгэл)', fc: 'Лаб дуусах таамаг', done: 'Дууссан', link: 'Өрөмдлөг → туршилт', today: 'Өнөөдөр' },
        k: { start: 'Өрөмдлөг эхэлсэн', holes: 'Өрөмдсөн цооног', lastDone: 'Хамгийн сүүлд дууссан цооног', run: 'Одоо өрөмдөж буй', plan: 'Хөтөлбөрт төлөвлөсөн, өрөмдөөгүй',
          labStart: 'Лабын туршилт эхэлсэн', labLast: 'Лабын сүүлийн бүртгэл', labPct: 'Лабын гүйцэтгэл', labEta: 'Лаб дуусах ≈' },
        th: { item: 'Үзүүлэлт', val: 'Огноо / утга', note: 'Тайлбар' },
        ago: (n) => n + ' хоногийн өмнө', unknown: 'тодорхойгүй', mu: 'м',
        paceNote: (n) => 'сүүлийн 4 долоо хоногийн хурдаар (≈ ' + n + ' шинжилгээ / 7 хоног), хамгийн удаан шинжилгээгээр',
        noPaceNote: (x) => 'сүүлийн 4 долоо хоногт ахиц алга: ' + x,
        tn: ['Дээж бэлтгэл', 'Чийг', 'Нягт', 'Хувийн жин', 'Суналтын бат бэх', 'UCS', 'Гурван тэнхлэг', 'Шилжээс', 'Слайк', 'Чийгний мэдрэмтгий']
      },
    },
    en: {
      crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Project overview', print: 'PDF / Print',
      'tab.scope': 'Scope of work', 'tab.schedule': 'Schedule', 'tab.team': 'Team & contacts', 'tab.docs': 'Documents',
      draft: 'Draft layout: all names, numbers and dates are examples, to be replaced with the real content.',
      tm: {
        signHd: 'Sign in to see the contacts',
        signP: 'Names and emails are shown to signed-in users only.',
        empty: 'No contacts have been added yet.'
      },
      'c.next': 'Key milestones', 'c.allSched': 'Full schedule →', 'c.ws': 'Workstreams', 'c.wsSub': 'planned vs actual',
      'c.tests': 'Laboratory testing', 'c.testsSub': 'ordered vs completed', 'c.excl': 'Exclusions and assumptions',
      'c.gantt': 'Project schedule', 'c.ms': 'Key milestones', 'c.kd': 'Key dates', 'c.docs': 'Documents and deliverables',
      asof: (d) => 'Status: ' + d + ' · figures pulled automatically from the tools',
      pname: 'Project name', dev: 'Developed by', advisor: 'International project advisor',
      client: 'Client', contractor: 'Contractor', location: 'Location', period: 'Period', status: 'Status', pm: 'Project manager', contract: 'Contract',
      th: { n: '#', ws: 'Workstream', del: 'Deliverable', qty: 'Planned', prog: 'Progress', tools: 'Tools', ms: 'Milestone', plan: 'Planned', fc: 'Forecast / actual', st: 'Status', doc: 'Document', ver: 'Version', date: 'Date', owner: 'Owner' },
      st: { ok: 'Done', go: 'On track', risk: 'At risk', late: 'Late', na: 'Not started', ongoing: 'In progress' },
      leg: { pl: 'Planned', ac: 'Actual', fc: 'Forecast', ms: 'Milestone', td: 'Today' },
      today: 'Today', ganttSub: (a, b) => a + ' – ' + b, done: 'done', of: 'of', days: (n) => n + ' days', left: (n) => n + ' days left', ago: (n) => n + ' days ago',
      months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      kpi: { holes: 'GT holes', m: 'Metres drilled', samp: 'Samples', lab: 'Lab tests', time: 'Time elapsed', hse: 'Incident-free days' },
      kpiSub: { holes: 'planned', m: 'planned', samp: 'ordered', lab: 'ordered', time: 'of contract period', hse: 'per latest report' },
      sc: {
        signHd: 'Sign in to see the real schedule',
        signP: 'Dates are pulled live from the daily drilling reports, the lab daily reports and the work orders.',
        signBtn: 'Sign in', loading: 'Loading data…', err: 'Could not load the data', retry: 'Try again',
        libErr: 'A required library did not load. Check the connection and try again.',
        expand: 'Expand all', collapse: 'Collapse all', links: 'Drilling → testing links', refresh: 'Refresh',
        src: (tm) => 'Source: daily drilling reports, lab daily reports, work orders' + (tm ? ' · pulled ' + tm : ''),
        src_: { lab: 'lab daily reports', order: 'work orders' },
        miss: (x) => 'Not loaded: ' + x + ' — the lab part may be incomplete.',
        sub: (a) => a + ' – today · actual dates',
        gDrill: 'Drilling', gLab: 'Laboratory testing',
        nHoles: (n) => n + (n === 1 ? ' hole' : ' holes'), nRun: (n) => n + ' drilling now',
        drillSum: (n, m, smp) => n + ' holes · ' + m + ' m · ' + smp + ' samples',
        labSum: (p, d, pl) => p + ' · ' + d + ' / ' + pl + ' tests',
        labSum2: (d, pl, n) => d + ' / ' + pl + ' tests · work orders for ' + n + ' holes',
        mSmp: (m, smp) => m + ' m · ' + smp + ' samples',
        drilling: 'drilling', eta: (d) => 'finish ≈ ' + d, noEta: 'finish date unknown',
        active: 'in progress', paused: (d) => 'last ' + d, wait: 'not started', noOrder: 'no work order', tests: (n) => n + ' tests',
        tDrill: (sp, m, smp) => 'Drilled: ' + sp + ' · ' + m + ' m · ' + smp + ' samples', tPlan: (m) => 'Planned depth: ' + m + ' m',
        tSt: (x) => 'Programme status: ' + x, tRate: (m) => 'Last 7 days ≈ ' + m + ' m per day',
        tLab: (sp, d) => 'Testing: ' + sp + ' · ' + d + ' tests', tSmp: (n) => n + ' samples in the work order', tLast: (d) => 'Last record: ' + d,
        leg: { drill: 'Drilling', run: 'Drilling now — forecast finish', lab: 'Lab testing (filled part = progress)', fc: 'Lab forecast finish', done: 'Complete', link: 'Drilling → testing', today: 'Today' },
        k: { start: 'Drilling started', holes: 'Holes drilled', lastDone: 'Most recently finished hole', run: 'Drilling now', plan: 'Planned in the programme, not drilled',
          labStart: 'Lab testing started', labLast: 'Latest lab record', labPct: 'Lab progress', labEta: 'Lab finish ≈' },
        th: { item: 'Item', val: 'Date / value', note: 'Notes' },
        ago: (n) => n + ' days ago', unknown: 'unknown', mu: 'm',
        paceNote: (n) => 'at the last 4 weeks’ pace (≈ ' + n + ' tests / week), by the slowest test',
        noPaceNote: (x) => 'no progress in the last 4 weeks: ' + x,
        tn: ['Sample prep', 'Moisture', 'Density', 'Specific gravity', 'Tensile strength', 'UCS', 'Triaxial', 'Direct shear', 'Slake durability', 'Moisture sensitivity']
      },
    }
  };
  const t = (k) => { const S = STR[LANG]; const v = k in S ? S[k] : k.split('.').reduce((o, p) => (o ? o[p] : undefined), S); return v == null ? k : v; };
  const L = (o) => (o && typeof o === 'object' && ('mn' in o || 'en' in o)) ? (o[LANG] || o.mn) : o;

  /* ---------- ЖИШЭЭ агуулга (бүгд зохиомол) ---------- */
  const PROJECT = {
    name: { mn: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', en: 'ETT Underground Mine Geotechnical Investigation' },
    lead: {
      mn: 'Уурхайн хэсгийн чулуулаг, хөрсний геотехникийн нөхцөлийг тодорхойлох: геотехникийн өрөмдлөг, керний баримтжуулалт, дээжлэлт, геофизикийн каротаж, лабораторийн туршилт, 3D загвар болон тайлан.',
      en: 'Characterise rock and soil conditions across the mine area: geotechnical drilling, core logging, sampling, downhole geophysics, laboratory testing, a 3D model and reporting.'
    },
    facts: [   // 2026-12-11: бодит мэдээлэл
      ['pname', { mn: 'Далд уурхайн чулуулаг, хөрс, геотехник, физик механикийн шинж чанарыг тодорхойлох шинжилгээ', en: 'Testing to determine the rock, soil, geotechnical and physical-mechanical properties for the underground mine' }],
      ['client', { mn: 'Эрдэнэс Тавантолгой ХК', en: 'Erdenes Tavantolgoi JSC' }],
      ['contractor', { mn: 'Таван Үндэс ХХК', en: 'Tavan Undes LLC' }],
      ['dev', 'RegaPro'],
      ['location', { mn: 'Цогтцэций, Өмнөговь, Монгол Улс', en: 'Tsogttsetsii, Umnugovi, Mongolia' }],
      ['contract', 'ЭТТ-2025-321'],
      ['period', { mn: '30 сар', en: '30 months' }],
      ['advisor', { mn: 'М.Эрхэмбаяр', en: 'M. Erkhembayar' }]
    ],
    status: 'ongoing',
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
    ms: [
      { nm: { mn: 'Ажил эхэлсэн', en: 'Project start' }, d: '2026-01-05', a: '2026-01-05', st: 'ok' },
      { nm: { mn: 'Өрөмдлөг 1-р үе дууссан', en: 'Drilling phase 1 complete' }, d: '2026-06-30', a: '2026-07-04', st: 'ok' },
      { nm: { mn: 'Хээрийн ажил дуусах', en: 'Field work complete' }, d: '2026-11-30', a: '2026-12-20', st: 'late' },
      { nm: { mn: 'Лабын туршилт дуусах', en: 'Laboratory testing complete' }, d: '2027-01-15', a: '2027-02-05', st: 'risk' },
      { nm: { mn: 'Тайлангийн төсөл хүлээлгэх', en: 'Draft report submitted' }, d: '2027-02-28', a: '2027-02-28', st: 'go' },
      { nm: { mn: 'Эцсийн тайлан хүлээлгэх', en: 'Final report submitted' }, d: '2027-03-31', a: '2027-03-31', st: 'go' }
    ],
    // Баг: нэр, и-мэйл кодонд байхгүй — нэвтэрсний дараа ETT_Project_Contacts-оос (grp = client · regapro · sub)
    teamGroups: [
      { k: 'client', g: { mn: 'Захиалагч', en: 'Client' }, col: '#5b6670' },
      { k: 'regapro', g: 'RegaPro', col: '#2E8B33' },
      { k: 'sub', g: { mn: 'Туслан гүйцэтгэгч', en: 'Subcontractors' }, col: '#f47230' }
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
      + '<dt>' + esc(t('status')) + '</dt><dd>' + stChip(P.status || 'risk') + '</dd></dl>';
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

  /* ---------- Хуваарь: бодит огноо ----------
     Өгөгдлийг нэвтэрсний дараа хөтөч дотор татна (репод өгөгдөл байхгүй):
     өрөмдлөгийн өдөр тутмын мэдээ → цооног бүрийн өрөмдсөн эхлэл/төгсгөл (өрөмдсөн метр > 0 өдрүүд), метр, дээж;
     лабын өдрийн тайлан + захиалгын хуудас → туршилтын эхлэл/төгсгөл, гүйцэтгэл (Лаборатори хуудастай ижил тооцоо);
     өрөмдлөгийн хөтөлбөр → өрөмдөж буй цооногийн төлөвлөсөн гүн, төлөвлөсөн цооног. */
  const SVC = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const SC = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com', appId: 'nZpUBgxKIR0dSIDO', jsapi: 'https://js.arcgis.com/4.32/',
    drill: { url: SVC + 'survey123_de52e203fb8f4910a02c81194d7b2607/FeatureServer/0', oid: 'objectid' },
    lab: { url: SVC + 'daily_report/FeatureServer/0', oid: 'FID' },
    order: { url: SVC + 'Work_order/FeatureServer/0', oid: 'ObjectId' },
    contacts: { url: SVC + 'ETT_Project_Contacts/FeatureServer/0', oid: 'OBJECTID' },   // item 391a06013ac8470d88e1f1b959337094
    programs: [
      { url: SVC + 'GT_planned/FeatureServer/0', plan: 'Planned_Depth' },
      { url: SVC + 'Aug_2026/FeatureServer/0', plan: 'PLANNED_DE' },
      { url: SVC + 'july_2026_Phase2/FeatureServer/0', plan: 'Final_Dept' }
    ],
    tzH: 8,            // Улаанбаатар
    paceDays: 28,      // лабын хурд (Лаборатори хуудастай ижил)
    drillPaceDays: 7,  // өрөмдлөгийн хурд
    activeDays: 14,    // сүүлийн N хоногт бүртгэлтэй бол «хийгдэж байна»
    runDays: 2         // хөтөлбөрт төлөвгүй цооног: сүүлийн N хоногт өрөмдсөн бол «өрөмдөж байна»
  };
  const LT = [['Sample_Prep', 'Prep'], ['Moisture', 'Moist'], ['Density', 'Density'], ['Spe_Grav', 'SG'], ['Tensile', 'Tensile'], ['Uniaxial', 'UCS'], ['Triaxial', 'Triaxial'], ['Direct_shear', 'Shear'], ['Slake_dur', 'Slake_Dur'], ['Moisture_sens', 'Moist_sens']];
  const HOLE_RE = /^[A-Z]{2,6}_\d{5}[A-Z]?$/;
  const holeKey = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_');
  const labHole = (s) => String(s || '').trim().replace(/\s+/g, ' ');
  const ubDate = (v) => (v == null || v === '' ? null : typeof v === 'number' ? new Date(v + SC.tzH * 3600e3).toISOString().slice(0, 10) : String(v).slice(0, 10));
  const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : null; };
  const ordered = (v) => v != null && String(v).trim() !== '' && String(v).trim() !== '0';
  const isCatchUp = (note) => /нөхөж|catch[\s-]?up/i.test(note || '');
  const dDiff = (a, b) => Math.round((D(b) - D(a)) / DAY);
  const addD = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
  const maxS = (arr) => arr.filter(Boolean).reduce((a, b) => (b > a ? b : a), '');
  const minS = (arr) => arr.filter(Boolean).reduce((a, b) => (!a || b < a ? b : a), '');

  function buildSched(dr, lab, wo, progs, T) {
    // өрөмдлөгийн хөтөлбөр: төлөв, төлөвлөсөн гүн
    const PG = new Map(), RANK = { Drilling: 6, 'Drilling finished': 5, 'Lab testing': 4, 'Work order': 4, Planned: 1, Rejected: 0 };
    (progs || []).forEach((rows, i) => (rows || []).forEach((a) => {
      const h = holeKey(a.Label); if (!HOLE_RE.test(h)) return;
      const st = String(a.GT_status || '').trim(), pl = num(a[SC.programs[i].plan]), o = PG.get(h);
      if (!o) PG.set(h, { st, plan: pl > 0 ? pl : null });
      else { if ((RANK[st] == null ? 2 : RANK[st]) > (RANK[o.st] == null ? 2 : RANK[o.st])) o.st = st; if (!o.plan && pl > 0) o.plan = pl; }
    }));
    // өрөмдлөг: цооног бүр
    const DR = new Map();
    (dr || []).forEach((a) => {
      let raw = String(a.drillholes || '').trim(); if (!raw || raw.toLowerCase() === 'other') raw = String(a.drillholes_other || '').trim();
      const h = holeKey(raw); if (!HOLE_RE.test(h)) return;   // хоосон эсвэл нэг мөрөнд хэд хэдэн цооног
      const d = ubDate(a._date); if (!d) return;
      const m = num(a.drilled_m_per_day) || 0;
      let o = DR.get(h); if (!o) DR.set(h, (o = { h, r0: d, r1: d, m0: null, m1: null, sm: 0, td: 0, ts: 0, sd: 0, days: [] }));
      if (d < o.r0) o.r0 = d; if (d > o.r1) o.r1 = d;
      if (m > 0) { if (!o.m0 || d < o.m0) o.m0 = d; if (!o.m1 || d > o.m1) o.m1 = d; o.sm += m; o.days.push([d, m]); }
      o.td = Math.max(o.td, num(a.total_depth_m) || 0); o.ts = Math.max(o.ts, num(a.total_sample) || 0); o.sd += num(a.sample_per_day) || 0;
    });
    const drill = [...DR.values()].map((o) => {
      const s = o.m0 || o.r0, e = o.m1 || o.r1, pg = PG.get(o.h) || null, plan = pg && pg.plan ? pg.plan : null;
      // нийт гүн / дээж: хуримтлагдсан утга ба өдрийн нийлбэрийн бага нь (буруу хуулсан нийт утгаас сэргийлнэ)
      const depth = o.td > 0 && o.sm > 0 ? Math.min(o.td, o.sm) : (o.td || o.sm), smp = o.ts > 0 && o.sd > 0 ? Math.min(o.ts, o.sd) : (o.ts || o.sd);
      const run = pg && pg.st ? pg.st === 'Drilling' : dDiff(e, T) <= SC.runDays;
      let pct = 1, eta = null, rate = 0;
      if (run) {
        pct = plan ? Math.min(0.99, Math.floor(depth / plan * 100) / 100) : null;
        const p0 = addD(T, -(SC.drillPaceDays - 1));
        rate = o.days.filter(([d]) => d >= p0 && d <= T).reduce((x, [, m]) => x + m, 0) / SC.drillPaceDays;
        if (plan && depth < plan && rate > 0) eta = addD(T, Math.ceil((plan - depth) / rate));
      }
      return { h: o.h, s, e: run ? T : e, last: e, depth, smp, run, plan, pct, eta, rate, st: pg ? pg.st : '' };
    }).sort((a, b) => a.s.localeCompare(b.s) || a.h.localeCompare(b.h));
    // лаб: захиалга (дээж бүр нэг мөр) ба өдрийн тайлан
    const PLAN = new Map(), NS = new Map();
    (wo || []).forEach((a) => {
      const h = labHole(a.Hole_ID); if (!h) return;
      if (!PLAN.has(h)) { PLAN.set(h, LT.map(() => 0)); NS.set(h, 0); }
      NS.set(h, NS.get(h) + 1); const p = PLAN.get(h); LT.forEach(([, w], i) => { if (ordered(a[w])) p[i]++; });
    });
    const seen = new Set();
    const rows = (lab || []).map((a) => {
      const c = LT.map(([f]) => { const v = num(a[f]); return v > 0 ? v : 0; });
      return { oid: a.FID != null ? a.FID : a.OBJECTID, date: ubDate(a.Testing_Date), hole: labHole(a.DRILLHOLE_ID) || '?', c, n: c.reduce((x, y) => x + y, 0), cu: isCatchUp(a['Note__Нэмэлт_тэмдэглэгээ_'] || a.Note) };
    }).filter((r) => r.date).sort((a, b) => a.date.localeCompare(b.date) || a.oid - b.oid);
    rows.forEach((r) => { const k = r.date + '|' + r.hole + '|' + r.c.join(','); r.dup = r.n > 0 && seen.has(k); seen.add(k); });
    const DONE = new Map(), SPAN = new Map();
    rows.forEach((r) => {
      if (r.dup || !r.n) return;
      if (!DONE.has(r.hole)) DONE.set(r.hole, LT.map(() => 0));
      const d = DONE.get(r.hole); r.c.forEach((v, i) => { d[i] += v; });
      const sp = SPAN.get(r.hole) || {}; const k0 = r.cu ? 'ca' : 'a', k1 = r.cu ? 'cb' : 'b';   // нөхөж оруулсан мөр хугацааг сунгахгүй
      if (!sp[k0] || r.date < sp[k0]) sp[k0] = r.date; if (!sp[k1] || r.date > sp[k1]) sp[k1] = r.date; SPAN.set(r.hole, sp);
    });
    const labH = [...new Set([...PLAN.keys(), ...DONE.keys()])].map((h) => {
      const p = PLAN.get(h) || null, d = DONE.get(h) || LT.map(() => 0), sp = SPAN.get(h) || {};
      const plan = p ? p.reduce((x, y) => x + y, 0) : 0, done = p ? p.reduce((x, v, i) => x + Math.min(v, d[i]), 0) : d.reduce((x, y) => x + y, 0);
      const s = sp.a || sp.ca || null, e = sp.b || sp.cb || null, pct = plan ? done / plan : null;
      const st = plan && pct >= 0.995 ? 'done' : !s ? 'wait' : dDiff(e, T) <= SC.activeDays ? 'active' : 'paused';
      return { h, key: holeKey(h), smp: NS.get(h) || 0, plan, done, pct, s, e, st, left: p ? LT.map((_, i) => p[i] - Math.min(p[i], d[i])) : null };
    }).sort((a, b) => (a.s || '9999').localeCompare(b.s || '9999') || a.h.localeCompare(b.h));
    // нийт гүйцэтгэл ба дуусах огноо: шинжилгээ бүрийн сүүлийн 4 долоо хоногийн хурдаар, хамгийн удаан нь
    const p0 = addD(T, -(SC.paceDays - 1)), leftK = LT.map(() => 0), recK = LT.map(() => 0);
    let tPlan = 0, tDone = 0;
    labH.forEach((x) => { if (!x.plan) return; tPlan += x.plan; tDone += x.done; x.left.forEach((v, i) => { leftK[i] += v; }); });
    rows.forEach((r) => { if (r.dup || r.cu || r.date < p0 || r.date > T || !PLAN.has(r.hole)) return; r.c.forEach((v, i) => { recK[i] += v; }); });
    const wk = SC.paceDays / 7, noPace = LT.map((_, i) => i).filter((i) => leftK[i] > 0 && !recK[i]);
    const labEta = tPlan && tDone < tPlan && !noPace.length ? maxS(LT.map((_, i) => (leftK[i] > 0 ? addD(T, Math.ceil(leftK[i] / (recK[i] / wk) * 7)) : ''))) : null;
    const planned = [...PG.entries()].filter(([h, o]) => o.st === 'Planned' && !DR.has(h)).map(([h]) => h).sort();
    return {
      T, drill, lab: labH, tPlan, tDone, labEta, noPace, perWeek: recK.reduce((x, y) => x + y, 0) / wk,
      lastLab: maxS(rows.filter((r) => !r.dup && r.n > 0).map((r) => r.date)) || null, planned, prog: PG.size > 0
    };
  }

  /* --- ачаалал, нэвтрэлт --- */
  let SAPI = null, SDATA = null, SSTATE = 'idle', SERR = '', SAT = null;
  const SVIEW = { open: { d: true, l: true }, links: true, scrolled: false };
  function loadJsApi() {
    return new Promise((res, rej) => {
      if (typeof window.require === 'function') return res();
      const s = document.createElement('script'); s.src = SC.jsapi; s.onload = () => res(); s.onerror = () => rej(new Error(t('sc.libErr'))); document.head.appendChild(s);
    });
  }
  function queryAll(src, outFields) {
    let out = [];
    const step = (off) => SAPI.q(src.url, { outFields, orderByFields: src.oid, resultOffset: off, resultRecordCount: 1000 }).then((d) => {
      if (d && d.error) throw new Error(d.error.message || 'query');
      const f = (d && d.features) || []; out = out.concat(f.map((x) => x.attributes));
      return d.exceededTransferLimit && f.length ? step(off + f.length) : out;
    });
    return step(0);
  }
  function fetchSched() {
    SSTATE = 'loading'; renderSchedule();
    const opt = (p) => p.catch(() => null);
    return Promise.all([
      queryAll(SC.drill, 'objectid,drillholes,drillholes_other,_date,drilled_m_per_day,total_depth_m,total_sample,sample_per_day'),
      opt(queryAll(SC.lab, '*')),
      opt(queryAll(SC.order, 'Hole_ID,' + LT.map((x) => x[1]).join(','))),
      Promise.all(SC.programs.map((p) => opt(queryAll({ url: p.url, oid: 'FID' }, 'Label,GT_status,' + p.plan))))
    ]).then(([dr, lab, wo, pg]) => {
      SDATA = buildSched(dr, lab || [], wo || [], pg, ymd(today()));
      SDATA.miss = [!lab && 'lab', !wo && 'order'].filter(Boolean);
      SAT = new Date(); SSTATE = 'ready'; renderSchedule();
    }).catch((e) => { SSTATE = 'error'; SERR = (e && e.message) || String(e); renderSchedule(); });
  }
  // Нэвтрэлт: хуваарь, баг хоёуланд нэг (true = нэвтэрсэн, false = нэвтрэх товч харуулна)
  function apiReady(interactive, tab) {
    if (window.PRJ_FIXTURE) {   // зөвхөн локал туршилтад (зохиомол эсвэл репод ороогүй өгөгдөл)
      const fx = window.PRJ_FIXTURE, pick = (url) => (url === SC.drill.url ? fx.drill : url === SC.lab.url ? fx.lab : url === SC.order.url ? fx.order : url === SC.contacts.url ? fx.contacts : (fx.programs || [])[SC.programs.findIndex((p) => p.url === url)]) || [];
      SAPI = { q: (url) => Promise.resolve({ features: pick(url).map((a) => ({ attributes: a })) }) };
      return Promise.resolve(true);
    }
    return loadJsApi().then(() => new Promise((res, rej) => { if (window.ETT && ETT.authHook) ETT.authHook(); window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request'], (O, I, R) => res([O, I, R]), rej); }))
      .then(([OAuthInfo, esriId, esriRequest]) => {
        const sharing = SC.portalUrl + '/sharing';
        if (!apiReady.reg) { esriId.registerOAuthInfos([new OAuthInfo({ appId: SC.appId, portalUrl: SC.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]); apiReady.reg = true; }
        SAPI = { q: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json', where: '1=1', returnGeometry: false }, q), responseType: 'json' }).then((r) => r.data) };
        return esriId.checkSignInStatus(sharing).then(() => true, () => {
          if (!interactive) return false;
          try { sessionStorage.setItem('prj_tab', tab); } catch (e) { /* хаалттай */ }
          return esriId.getCredential(sharing).then(() => true);
        });
      });
  }
  function startSched(interactive) {
    SSTATE = 'loading'; renderSchedule();
    apiReady(interactive, 'schedule')
      .then((ok) => { if (ok) return fetchSched(); SSTATE = 'signin'; renderSchedule(); return null; })
      .catch((e) => { SSTATE = 'error'; SERR = (e && e.message) || String(e); renderSchedule(); });
  }

  /* ---------- Баг: ETT_Project_Contacts ---------- */
  let TDATA = null, TSTATE = 'idle', TERR = '';
  function startTeam(interactive) {
    TSTATE = 'loading'; renderTeam();
    apiReady(interactive, 'team')
      .then((ok) => {
        if (!ok) { TSTATE = 'signin'; renderTeam(); return null; }
        return queryAll(SC.contacts, 'grp,sort,name_mn,name_en,role_mn,role_en,org_mn,org_en,email,phone')
          .then((rows) => { TDATA = rows; TSTATE = 'ready'; renderTeam(); });
      })
      .catch((e) => { TSTATE = 'error'; TERR = (e && e.message) || String(e); renderTeam(); });
  }

  /* --- зурах --- */
  const C = { dr: '#c06a1f', drL: '#f3d2b0', drS: '#56616b', lb: '#1f6fb5', lbL: '#d3e4f4', lbS: '#16507f', ok: '#2e8b33', amb: '#a86400', link: '#e39a55', grid: '#eef1f4', today: '#d93025' };
  const shortD = (s, ref) => (!s ? '–' : ref && s.slice(0, 4) === ref.slice(0, 4) ? s.slice(5) : s);
  const spanTxt = (a, b) => (!a ? '–' : a === b ? a : a + ' – ' + shortD(b, a));
  function scBar() {
    const s = t('sc');
    return '<div class="sc-bar">'
      + '<button type="button" class="sbtn" data-sc="open">' + esc(s.expand) + '</button>'
      + '<button type="button" class="sbtn" data-sc="close">' + esc(s.collapse) + '</button>'
      + '<label class="sck"><input type="checkbox" id="scLinks"' + (SVIEW.links ? ' checked' : '') + '> ' + esc(s.links) + '</label>'
      + '<button type="button" class="sbtn" data-sc="reload">⟳ ' + esc(s.refresh) + '</button>'
      + '<span class="src">' + esc(s.src(SAT ? ymd(SAT) + ' ' + String(SAT.getHours()).padStart(2, '0') + ':' + String(SAT.getMinutes()).padStart(2, '0') : '')) + '</span></div>';
  }
  function drawSched() {
    const S = SDATA, T = S.T, s = t('sc'), box = $('gantt');
    const drun = S.drill.filter((x) => x.run), dsum = { s: minS(S.drill.map((x) => x.s)), e: drun.length ? T : maxS(S.drill.map((x) => x.e)) };
    const lsum = { s: minS(S.lab.map((x) => x.s)), e: S.lab.some((x) => x.st === 'active') ? T : maxS(S.lab.map((x) => x.e)) };
    const etaShow = S.labEta && dDiff(T, S.labEta) <= 548 ? S.labEta : null;
    // хүснэгтийн мөрүүд
    const rows = [{ k: 'gd' }];
    if (SVIEW.open.d) S.drill.forEach((x) => rows.push({ k: 'd', x }));
    rows.push({ k: 'gl' });
    if (SVIEW.open.l) S.lab.forEach((x) => rows.push({ k: 'l', x }));
    // хугацааны хүрээ (сарын хилээр)
    let a = minS([dsum.s, lsum.s, T]), b = maxS([addD(T, 45), dsum.e, lsum.e, etaShow].concat(S.drill.map((x) => x.eta)));
    const d0 = D(a.slice(0, 7) + '-01'), d1 = D(b.slice(0, 7) + '-01'); d1.setMonth(d1.getMonth() + 2);
    const months = (d1.getFullYear() - d0.getFullYear()) * 12 + d1.getMonth() - d0.getMonth();
    const avail = Math.max(320, box.clientWidth || box.parentElement.clientWidth || 1000), narrow = avail < 760;
    const LW = narrow ? 168 : 340, RW = Math.max(avail - LW - 2, months * (narrow ? 46 : 58));
    const RH = 26, HD = 44, H = HD + rows.length * RH + 8, span = d1 - d0;
    const x = (sd) => ((D(sd) - d0) / span) * RW, xd = (dt) => ((dt - d0) / span) * RW;
    const tl = (str) => '<title>' + esc(str) + '</title>';
    // --- зүүн тал (HTML)
    let L = '<div class="gt-l" style="width:' + LW + 'px"><div class="gt-h" style="height:' + HD + 'px"></div>';
    rows.forEach((r) => {
      if (r.k === 'gd' || r.k === 'gl') {
        const g = r.k === 'gd' ? 'd' : 'l', o = SVIEW.open[g], sm = g === 'd' ? dsum : lsum;
        L += '<div class="gr grp-' + g + '" style="height:' + RH + 'px"><button type="button" class="car" data-g="' + g + '" aria-expanded="' + o + '">' + (o ? '▾' : '▸') + '</button><b>' + esc(g === 'd' ? s.gDrill : s.gLab) + '</b>'
          + '<small class="cnt">' + esc(g === 'd' ? s.nHoles(S.drill.length) : s.nHoles(S.lab.length)) + '</small>' + (narrow ? '' : '<span class="gd">' + esc(spanTxt(sm.s, sm.e)) + '</span>') + '</div>';
        return;
      }
      const v = r.x, d = r.k === 'd', href = window.ETT && HOLE_RE.test(v.key || v.h) ? ETT.toolHref(d ? 'dailyreport' : 'lab-progress', { hole: v.h }) : '';
      const hl = LANG === 'en' ? v.h.replace(/^Бусад/, 'Other') : v.h;
      const nm = href ? '<a href="' + esc(href) + '">' + esc(hl) + '</a>' : '<span>' + esc(hl) + '</span>';
      const n = d ? v.smp : v.smp || null;
      L += '<div class="gr" style="height:' + RH + 'px">' + nm + (n ? ' <small>(' + fmtI(n) + ')</small>' : '') + (narrow ? '' : '<span class="gd">' + esc(d ? spanTxt(v.s, v.run ? v.last : v.e) : spanTxt(v.s, v.e)) + '</span>') + '</div>';
    });
    L += '</div>';
    // --- баруун тал (SVG)
    let g = '<svg width="' + RW + '" height="' + H + '" viewBox="0 0 ' + RW + ' ' + H + '" role="img" aria-label="' + esc(t('c.gantt')) + '" font-family="Inter,Segoe UI,Arial,sans-serif">'
      + '<defs><pattern id="hD" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="' + C.drL + '"/><rect width="3" height="7" fill="#e0a065"/></pattern>'
      + '<pattern id="hL" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="' + C.lbL + '"/><rect width="3" height="7" fill="#8fb8de"/></pattern>'
      + '<marker id="arw" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="' + C.link + '"/></marker></defs>';
    const mlab = t('months');
    for (let m = new Date(d0), i = 0; m < d1; m.setMonth(m.getMonth() + 1), i++) {
      const n = new Date(m); n.setMonth(n.getMonth() + 1); const xa = xd(m), xb = xd(n);
      if (i % 2 === 0) g += '<rect x="' + xa.toFixed(1) + '" y="' + (HD - 18) + '" width="' + (xb - xa).toFixed(1) + '" height="' + (H - HD + 18) + '" fill="#f7f9fb"/>';
      g += '<text x="' + ((xa + xb) / 2).toFixed(1) + '" y="' + (HD - 5) + '" text-anchor="middle" font-size="11" fill="#5b6670">' + esc(mlab[m.getMonth()]) + '</text>';
      if (m.getMonth() === 0 || i === 0) g += '<text x="' + (xa + 4).toFixed(1) + '" y="14" font-size="12" font-weight="700" fill="#191919">' + m.getFullYear() + '</text>';
      if (m.getMonth() === 0) g += '<line x1="' + xa.toFixed(1) + '" x2="' + xa.toFixed(1) + '" y1="2" y2="' + H + '" stroke="#c9d1d8"/>';
    }
    const yOf = new Map();
    rows.forEach((r, i) => {
      const y = HD + i * RH;
      if (r.k === 'gd' || r.k === 'gl') g += '<rect x="0" y="' + y + '" width="' + RW + '" height="' + RH + '" fill="' + (r.k === 'gd' ? '#fbf3ea' : '#edf4fb') + '" opacity=".85"/>';
      g += '<line x1="0" x2="' + RW + '" y1="' + (y + RH) + '" y2="' + (y + RH) + '" stroke="' + C.grid + '"/>';
      if (r.k === 'd') yOf.set('d|' + r.x.h, y); if (r.k === 'l') yOf.set('l|' + r.x.key, y);
    });
    // холбоос: өрөмдлөг дууссан → туршилт эхэлсэн
    if (SVIEW.links && SVIEW.open.d && SVIEW.open.l) {
      S.lab.forEach((v) => {
        const yd = yOf.get('d|' + v.key), yl = yOf.get('l|' + v.key); if (yd == null || yl == null || !v.s) return;
        const dv = S.drill.find((q) => q.h === v.key); if (!dv) return;
        const x1 = x(dv.run ? dv.last : dv.e) + 3, x2 = x(v.s) - 1, xm = Math.min(x1 + 8, Math.max(x2 - 8, x1 + 2));
        g += '<path d="M' + x1.toFixed(1) + ' ' + (yd + RH / 2) + 'H' + xm.toFixed(1) + 'V' + (yl + RH / 2) + 'H' + x2.toFixed(1) + '" fill="none" stroke="' + C.link + '" stroke-width="1.3" opacity=".8" marker-end="url(#arw)"/>';
      });
    }
    const chk = (cx, cy) => '<circle cx="' + cx.toFixed(1) + '" cy="' + cy + '" r="6.5" fill="' + C.ok + '"/><path d="M' + (cx - 3).toFixed(1) + ' ' + cy + 'l2.2 2.3 4-4.6" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    const lbl = (xs, xe, y, str, col, w) => {   // баарын баруун талд; багтахгүй бол баарын зүүн талд
      const tw = str.length * 6.9 + 10, right = xe + tw < RW || xs - tw < 0;
      return '<text x="' + (right ? xe + 6 : xs - 6).toFixed(1) + '" y="' + (y + 17) + '"' + (right ? '' : ' text-anchor="end"') + ' font-size="11.5" font-weight="' + (w || 600) + '" fill="' + col + '">' + esc(str) + '</text>';
    };
    rows.forEach((r, i) => {
      const y = HD + i * RH;
      if (r.k === 'gd' && dsum.s) {
        const xa = x(dsum.s), xb = Math.max(xa + 4, x(dsum.e) + 2), tot = s.drillSum(fmtI(S.drill.length), fmtI(S.drill.reduce((q, v) => q + v.depth, 0)), fmtI(S.drill.reduce((q, v) => q + v.smp, 0)));
        g += '<g>' + tl(s.gDrill + ': ' + spanTxt(dsum.s, dsum.e) + ' · ' + tot) + '<rect x="' + xa.toFixed(1) + '" y="' + (y + 5) + '" width="' + (xb - xa).toFixed(1) + '" height="16" rx="4" fill="' + C.drS + '"/>';
        g += (xb - xa > tot.length * 6.6 + 16 ? '<text x="' + ((xa + xb) / 2).toFixed(1) + '" y="' + (y + 17) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">' + esc(tot) + '</text>' : lbl(xa, xb, y, tot, '#33404a', 700)) + '</g>';
      } else if (r.k === 'gl' && lsum.s) {
        const xa = x(lsum.s), xb = Math.max(xa + 4, x(lsum.e) + 2), pc = S.tPlan ? S.tDone / S.tPlan : 0;
        const tot = s.labSum(pct(pc), fmtI(S.tDone), fmtI(S.tPlan));
        g += '<g>' + tl(s.gLab + ': ' + spanTxt(lsum.s, lsum.e) + ' · ' + tot + (S.labEta ? ' · ' + s.eta(S.labEta) : '')) + '<rect x="' + xa.toFixed(1) + '" y="' + (y + 5) + '" width="' + (xb - xa).toFixed(1) + '" height="16" rx="4" fill="#7fa9cf"/>'
          + '<rect x="' + xa.toFixed(1) + '" y="' + (y + 5) + '" width="' + ((xb - xa) * pc).toFixed(1) + '" height="16" rx="4" fill="' + C.lbS + '"/>';
        let xe = xb;
        if (etaShow && etaShow > lsum.e) { const xf = x(etaShow); g += '<rect x="' + xb.toFixed(1) + '" y="' + (y + 7) + '" width="' + (xf - xb).toFixed(1) + '" height="12" rx="3" fill="url(#hL)"/>'; xe = xf; }
        g += (xb - xa > tot.length * 6.6 + 16 ? '<text x="' + ((xa + xb) / 2).toFixed(1) + '" y="' + (y + 17) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fff">' + esc(tot) + '</text>' : '')
          + lbl(xa, xe, y, (xb - xa > tot.length * 6.6 + 16 ? '' : tot + ' · ') + (S.labEta ? s.eta(S.labEta) : s.noEta), S.labEta ? '#16507f' : C.amb) + '</g>';
      } else if (r.k === 'd') {
        const v = r.x, xa = x(v.s), xb = Math.max(xa + 3, x(v.run ? v.last : v.e) + 3);
        const tip = v.h + '\n' + s.tDrill(spanTxt(v.s, v.run ? v.last : v.e), fmtI(v.depth), fmtI(v.smp)) + (v.plan ? '\n' + s.tPlan(fmtI(v.plan)) : '') + (v.st ? '\n' + s.tSt(v.st) : '') + (v.run && v.rate ? '\n' + s.tRate(fmtI(v.rate)) : '');
        g += '<g>' + tl(tip) + '<rect x="' + xa.toFixed(1) + '" y="' + (y + 7) + '" width="' + (xb - xa).toFixed(1) + '" height="12" rx="3" fill="' + C.dr + '"/>';
        if (v.run) {
          let xe = xb;
          if (v.eta) { const xf = x(v.eta); g += '<rect x="' + xb.toFixed(1) + '" y="' + (y + 7) + '" width="' + Math.max(2, xf - xb).toFixed(1) + '" height="12" rx="3" fill="url(#hD)"/>'; xe = xf; }
          g += lbl(xa, xe, y, (v.pct != null ? pct(v.pct) + ' · ' : '') + s.drilling + (v.eta ? ' · ' + s.eta(v.eta.slice(5)) : ''), C.dr);
        } else g += chk(xb + 9, y + 13);
        g += '</g>';
      } else if (r.k === 'l') {
        const v = r.x;
        if (!v.s) { g += lbl(x(T), x(T), y, s.wait + (v.plan ? ' · 0 / ' + fmtI(v.plan) : ''), '#7d8a96', 500); return; }
        const xa = x(v.s), xb = Math.max(xa + 3, x(v.st === 'active' ? T : v.e) + 3), w = xb - xa;
        const tip = v.h + '\n' + s.tLab(spanTxt(v.s, v.e), v.plan ? fmtI(v.done) + ' / ' + fmtI(v.plan) : fmtI(v.done)) + (v.pct != null ? ' · ' + pct(v.pct) : '') + '\n' + s.tSmp(fmtI(v.smp)) + (v.st === 'paused' ? '\n' + s.tLast(v.e) : '');
        g += '<g>' + tl(tip) + '<rect x="' + xa.toFixed(1) + '" y="' + (y + 7) + '" width="' + w.toFixed(1) + '" height="12" rx="3" fill="' + (v.plan ? C.lbL : '#dfe3e7') + '"/>';
        if (v.plan) g += '<rect x="' + xa.toFixed(1) + '" y="' + (y + 7) + '" width="' + Math.max(2, w * Math.min(1, v.pct)).toFixed(1) + '" height="12" rx="3" fill="' + C.lb + '"/>';
        if (v.st === 'done') g += chk(xb + 9, y + 13);
        else if (!v.plan) g += lbl(xa, xb, y, s.noOrder + ' · ' + s.tests(fmtI(v.done)), '#7d8a96', 500);
        else g += lbl(xa, xb, y, pct(v.pct) + (v.st === 'active' ? ' · ' + s.active : ' · ' + s.paused(shortD(v.e, T))), v.st === 'active' ? C.lb : C.amb);
        g += '</g>';
      }
    });
    // өнөөдөр
    const tx = x(T), tdl = t('today') + ' ' + T.slice(5), tdw = tdl.length * 6.6 + 14, tdx = Math.min(Math.max(tx - tdw / 2, 0), RW - tdw);
    g += '<line x1="' + tx.toFixed(1) + '" x2="' + tx.toFixed(1) + '" y1="18" y2="' + H + '" stroke="' + C.today + '" stroke-width="1.6"/>'
      + '<rect x="' + tdx.toFixed(1) + '" y="1" width="' + tdw.toFixed(1) + '" height="16" rx="8" fill="' + C.today + '"/><text x="' + (tdx + tdw / 2).toFixed(1) + '" y="12.5" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">' + esc(tdl) + '</text></svg>';
    const prevScroll = box.querySelector('.gt-r') ? box.querySelector('.gt-r').scrollLeft : null;
    box.innerHTML = scBar() + (S.miss && S.miss.length ? '<p class="sc-warn">' + esc(s.miss(S.miss.map((k) => s.src_[k]).join(', '))) + '</p>' : '')
      + '<div class="gt">' + L + '<div class="gt-r">' + g + '</div></div>';
    const sc = box.querySelector('.gt-r');
    if (prevScroll != null) sc.scrollLeft = prevScroll;
    else if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, tx - sc.clientWidth * 0.72);
    box.querySelectorAll('[data-g]').forEach((bt) => bt.addEventListener('click', () => { SVIEW.open[bt.dataset.g] = !SVIEW.open[bt.dataset.g]; drawSched(); }));
    box.querySelectorAll('[data-sc]').forEach((bt) => bt.addEventListener('click', () => {
      const k = bt.dataset.sc;
      if (k === 'reload') { if (window.PRJ_FIXTURE) fetchSched(); else startSched(false); return; }
      SVIEW.open.d = SVIEW.open.l = k === 'open'; drawSched();
    }));
    $('scLinks').addEventListener('change', (e) => { SVIEW.links = e.target.checked; drawSched(); });
    // тайлбар ба гол огноо
    const lg = s.leg;
    $('glg').innerHTML = '<span><i style="background:' + C.dr + '"></i>' + esc(lg.drill) + '</span><span><i style="background:repeating-linear-gradient(45deg,#e0a065 0 3px,' + C.drL + ' 3px 7px)"></i>' + esc(lg.run) + '</span>'
      + '<span><i style="background:linear-gradient(90deg,' + C.lb + ' 0 60%,' + C.lbL + ' 60%)"></i>' + esc(lg.lab) + '</span><span><i style="background:repeating-linear-gradient(45deg,#8fb8de 0 3px,' + C.lbL + ' 3px 7px)"></i>' + esc(lg.fc) + '</span>'
      + '<span><i class="ok">✓</i>' + esc(lg.done) + '</span><span><i style="width:16px;height:2px;background:' + C.link + '"></i>' + esc(lg.link) + '</span><span><i class="td"></i>' + esc(lg.today) + '</span>';
    $('ganttSub').textContent = s.sub(dsum.s || lsum.s || T);
    keyDates(S);
  }
  function keyDates(S) {
    const s = t('sc'), k = s.k, T = S.T, dr = S.drill, run = dr.filter((x) => x.run), fin = dr.filter((x) => !x.run);
    const first = dr[0] || null, lastF = fin.reduce((p, x) => (!p || x.e > p.e ? x : p), null), lab = S.lab.filter((x) => x.s), l0 = lab[0] || null;
    const R = [];
    if (first) R.push([k.start, first.s, first.h]);
    R.push([k.holes, s.nHoles(dr.length) + (run.length ? ' · ' + s.nRun(run.length) : ''), s.mSmp(fmtI(dr.reduce((q, v) => q + v.depth, 0)), fmtI(dr.reduce((q, v) => q + v.smp, 0)))]);
    if (lastF) R.push([k.lastDone, lastF.e, lastF.h]);
    run.forEach((v) => R.push([k.run, v.h, (v.pct != null ? pct(v.pct) + ' · ' + fmtI(v.depth) + ' / ' + fmtI(v.plan) + ' ' + s.mu : fmtI(v.depth) + ' ' + s.mu) + (v.eta ? ' · ' + s.eta(v.eta) : '')]));
    if (S.prog) R.push([k.plan, s.nHoles(S.planned.length), '', S.planned.join(', ')]);
    if (l0) R.push([k.labStart, l0.s, l0.h]);
    if (S.lastLab) R.push([k.labLast, S.lastLab, s.ago(dDiff(S.lastLab, T))]);
    if (S.tPlan) R.push([k.labPct, pct(S.tDone / S.tPlan), s.labSum2(fmtI(S.tDone), fmtI(S.tPlan), S.lab.filter((x) => x.plan).length)]);
    if (S.tPlan) R.push([k.labEta, S.labEta || s.unknown, S.labEta ? s.paceNote(fmtI(S.perWeek)) : s.noPaceNote(S.noPace.map((i) => s.tn[i]).join(', '))]);
    const th = s.th;
    $('msTbl').innerHTML = '<table class="tbl kd"><thead><tr><th>' + esc(th.item) + '</th><th>' + esc(th.val) + '</th><th>' + esc(th.note) + '</th></tr></thead><tbody>'
      + R.map(([a, b, c, tip]) => '<tr><td><b style="font-weight:600">' + esc(a) + '</b></td><td class="v">' + esc(b) + '</td><td' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + esc(c || (tip ? tip.split(', ').slice(0, 6).join(', ') + (tip.split(', ').length > 6 ? ' …' : '') : '')) + '</td></tr>').join('')
      + '</tbody></table>';
  }
  function renderSchedule() {
    const box = $('gantt'), s = t('sc');
    if (SSTATE === 'ready' && SDATA) { drawSched(); return; }
    $('glg').innerHTML = ''; $('msTbl').innerHTML = ''; $('ganttSub').textContent = '';
    if (SSTATE === 'signin') {
      box.innerHTML = '<div class="sc-gate"><b>' + esc(s.signHd) + '</b><span>' + esc(s.signP) + '</span><button type="button" class="btn primary" id="scSign">' + esc(s.signBtn) + '</button></div>';
      $('scSign').addEventListener('click', () => startSched(true));
    } else if (SSTATE === 'error') {
      box.innerHTML = '<div class="sc-gate err"><b>' + esc(s.err) + '</b><span>' + esc(SERR) + '</span><button type="button" class="btn" id="scRetry">' + esc(s.retry) + '</button></div>';
      $('scRetry').addEventListener('click', () => startSched(true));
    } else box.innerHTML = '<div class="sc-gate"><span class="spin" aria-hidden="true"></span><span>' + esc(s.loading) + '</span></div>';
  }

  /* ---------- Баг, баримт ---------- */
  const two = (mn, en) => (LANG === 'en' ? en || mn : mn || en) || '';
  function renderTeam() {
    const box = $('teamBox'), s = t('sc'), tm = t('tm');
    if (TSTATE === 'signin') {
      box.innerHTML = '<div class="sc-gate"><b>' + esc(tm.signHd) + '</b><span>' + esc(tm.signP) + '</span><button type="button" class="btn primary" id="tmSign">' + esc(s.signBtn) + '</button></div>';
      $('tmSign').addEventListener('click', () => startTeam(true)); return;
    }
    if (TSTATE === 'error') {
      box.innerHTML = '<div class="sc-gate err"><b>' + esc(s.err) + '</b><span>' + esc(TERR) + '</span><button type="button" class="btn" id="tmRetry">' + esc(s.retry) + '</button></div>';
      $('tmRetry').addEventListener('click', () => startTeam(true)); return;
    }
    if (TSTATE !== 'ready') { box.innerHTML = '<div class="sc-gate"><span class="spin" aria-hidden="true"></span><span>' + esc(s.loading) + '</span></div>'; return; }
    const rows = (TDATA || []).slice().sort((a, b) => (+a.sort || 0) - (+b.sort || 0));
    const html = PROJECT.teamGroups.map((g) => {
      const ps = rows.filter((r) => String(r.grp || '').trim().toLowerCase() === g.k);
      if (!ps.length) return '';
      return '<p class="grp">' + esc(L(g.g)) + '</p><div class="team" style="margin-bottom:16px">' + ps.map((p) => {
        const n = two(p.name_mn, p.name_en), ini = n.split(/[\s.]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
        const ct = [p.email && '<a href="mailto:' + esc(p.email) + '">' + esc(p.email) + '</a>', p.phone && esc(p.phone)].filter(Boolean).join(' · ');
        return '<div class="pc"><div class="av" style="background:' + g.col + '">' + esc(ini) + '</div><div><b>' + esc(n) + '</b><div class="rl">' + esc(two(p.role_mn, p.role_en)) + '</div><div class="org">' + esc(two(p.org_mn, p.org_en)) + '</div>' + (ct ? '<div class="ct">' + ct + '</div>' : '') + '</div></div>';
      }).join('') + '</div>';
    }).join('');
    box.innerHTML = html || '<div class="sc-gate"><span>' + esc(tm.empty) + '</span></div>';
  }
  function renderDocs() {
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
    const dft = document.querySelector('.draft'); if (dft) dft.style.display = id === 'schedule' || id === 'team' ? 'none' : '';   // хуваарь, баг — бодит өгөгдөл
    document.body.classList.toggle('sched-on', id === 'schedule');
    if (id === 'schedule') { if (SSTATE === 'idle') startSched(false); else renderSchedule(); }
    if (id === 'team' && TSTATE === 'idle') startTeam(false);
    if (push) { const u = new URL(location.href); u.searchParams.set('tab', id); history.replaceState(null, '', u); }
  }
  function applyLang() {
    document.documentElement.lang = LANG;
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    document.title = t('title') + ' · RegaPro';
    renderScope(); renderTeam(); renderDocs();
    if ($('p-schedule').classList.contains('on')) renderSchedule();
  }
  function boot() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => showTab(b.id.slice(2), true)));
    document.querySelectorAll('[data-goto]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); showTab(a.dataset.goto, true); }));
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; saveLang(LANG); if (window.ETT) ETT.setLang(LANG); applyLang(); }));
    $('printBtn').addEventListener('click', () => window.print());
    let rt = null; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if ($('p-schedule').classList.contains('on') && SSTATE === 'ready') drawSched(); }, 150); });
    applyLang();
    // нэвтрээд буцаж ирэхэд хуваарийн таб нээгдэнэ
    let back = ''; try { back = sessionStorage.getItem('prj_tab') || ''; sessionStorage.removeItem('prj_tab'); } catch (e) { /* хаалттай */ }
    const qs = new URLSearchParams(location.search);
    showTab(back || (qs.has('code') || /access_token=/.test(location.hash) ? 'schedule' : qs.get('tab') || 'scope'), false);
  }
  window.PRJ = { boot };
})();
