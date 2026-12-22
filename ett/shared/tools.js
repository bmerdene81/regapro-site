/* =====================================================================
   RegaPro · ЭТТ хэрэгслийн жагсаалт
   Шинэ хэрэгсэл нэмэх: /ett/<path>/ хавтас үүсгээд энд нэг мөр нэмнэ.
   status: 'ready' (бэлэн) · 'soon' (удахгүй) · 'planned' (төлөвлөгөө)
   section: 'pulse' (GeoPulse) · 'log' (GeoLog) · 'strata' (GeoStrata)
   ===================================================================== */
window.ETT_TOOLS = [
  { id: 'feedback', section: 'pulse', path: 'feedback/', status: 'ready', icon: 'chat', legacy: 'Feedback',
    mn: { name: 'Асуулт, хүсэлт', short: 'Асуулт, хүсэлт', desc: 'Сайтын талаар асуулт, санал, алдааны мэдэгдэл илгээх; хариу, төлөвийг харах.' },
    en: { name: 'Questions and requests', short: 'Feedback', desc: 'Send questions, suggestions and bug reports about the site; see replies and status.' } },
  { id: 'work-orders', section: 'pulse', path: 'work-orders/', status: 'ready', icon: 'order', legacy: 'Work orders',
    mn: { name: 'Захиалгын хуудас', short: 'Захиалгын хуудас', desc: 'Лабын шинжилгээний захиалга: өмнөх захиалгыг шалгуураар харьцуулах, дээжийн зурагтай лог, дүрмээр шинэ захиалга бэлдэх, Excel (лабын загвар).', tabs: ['Өмнөх захиалга', 'Захиалга бэлдэх', 'Дүрэм ба зарчим'] },
    en: { name: 'Work orders', short: 'Work orders', desc: 'Lab test orders: past orders against the criteria, sample log with photos, rule-based new order, Excel in the lab template.', tabs: ['Past orders', 'Prepare order', 'Rules & principles'] } },
  { id: 'guides', section: 'pulse', path: 'guides/', status: 'ready', icon: 'guide', legacy: 'User guides',
    mn: { name: 'Ашиглах заавар', short: 'Ашиглах заавар', desc: 'Функц бүрийг хэрхэн ашиглах видео заавар: ангиллаар каталог, агуулгын цагаар үсрэх, хайлт.', tabs: ['Каталог', 'Видео заавар'] },
    en: { name: 'User guides', short: 'Guides', desc: 'Video guides for every tool: a catalogue by category, jump by chapter, search.', tabs: ['Catalogue', 'Video guides'] } },
  { id: 'data-flow', section: 'pulse', path: 'data-flow/', status: 'ready', icon: 'flow', adminOnly: true, legacy: 'Data flow',
    mn: { name: 'Мэдээллийн урсгал', short: 'Урсгал', desc: 'Өгөгдөл хаанаас ирж, хаана хадгалагдаж, функц бүрт хэрхэн харагддаг вэ: урсгалын зураг, notebook-ууд, шинэлэг байдал.', tabs: ['Урсгалын зураг', 'Notebook', 'Шинэлэг байдал'] },
    en: { name: 'Data flow', short: 'Data flow', desc: 'Where the data comes from, where it is stored and how each tool shows it.', tabs: ['Flow map', 'Notebooks', 'Freshness'] } },
  { id: 'changelog', section: 'pulse', path: 'changelog/', status: 'ready', icon: 'sched', adminOnly: true, legacy: 'Changelog',
    mn: { name: 'Шинэчлэлтийн мэдээлэл', short: 'Шинэчлэлт', desc: 'Сайтад хэн, хэзээ, юу өөрчилсөн: бүх өөрчлөлтийн жагсаалт, хүн ба функцээр шүүх, өөрчлөгдсөн хуудас руу шилжих.', tabs: ['Өөрчлөлтүүд'] },
    en: { name: 'Change log', short: 'Changes', desc: 'Who changed what on the site and when: every change, filter by person and tool, jump to the changed page.', tabs: ['Changes'] } },
  { id: 'usage', section: 'pulse', path: 'usage/', status: 'ready', icon: 'chart', adminOnly: true, legacy: 'Usage',
    mn: { name: 'Хэрэглээний мэдээлэл', short: 'Хэрэглээ', desc: 'Хэн, хэзээ, аль төхөөрөмжөөс сайтын аль хэсгийг ашигласан: хэрэглэгч, төхөөрөмж, үйлдлийн бүртгэл.', tabs: ['Хэрэглээ'] },
    en: { name: 'Usage', short: 'Usage', desc: 'Who used which part of the site, when and from which device.', tabs: ['Usage'] } },
  { id: 'project', section: 'pulse', path: 'project/', status: 'ready', icon: 'proj', legacy: 'Project overview',
    mn: { name: 'Төслийн тойм', short: 'Төсөл', desc: 'Ажлын цар хүрээний товч, төлөвлөгөө ба гүйцэтгэл, төслийн хуваарь (Гант), гол үе шат, баг, баримт бичиг.', tabs: ['Ажлын цар хүрээ', 'Хуваарь', 'Баг, холбоо барих', 'Баримт бичиг'] },
    en: { name: 'Project overview', short: 'Project', desc: 'Scope of work summary, planned vs actual, project schedule (Gantt), milestones, team and documents.', tabs: ['Scope of work', 'Schedule', 'Team & contacts', 'Documents'] } },
  { id: 'dailyreport', section: 'pulse', path: 'dailyreport/', status: 'ready', icon: 'chart', legacy: 'Daily Report',
    mn: { name: 'Өдөр тутмын тайлан', short: 'Өдөр тутмын', desc: 'Өрөмдсөн метр, дээж, ээлжийн бүтээмж, өгөгдлийн чанар. PDF · Word · Excel тайлан татах.', tabs: ['Өдрийн тойм', 'Цооногийн явц', 'Бүтээмж', 'Өгөгдлийн чанар'] },
    en: { name: 'Daily report', short: 'Daily', desc: 'Metres drilled, samples, shift productivity, data quality. PDF · Word · Excel export.', tabs: ['Daily overview', 'Hole progress', 'Productivity', 'Data quality'] } },
  { id: 'rock-sampling', section: 'log', path: 'rock-sampling/', status: 'ready', icon: 'rock', legacy: 'Rock Sampling',
    mn: { name: 'Чулуулгийн дээжлэлт', short: 'Чулуулгийн дээж', desc: 'Дээж бүрийн гүн, хэсэг, хатуулаг, сав, зураг. Цооногийн дээжийн багана, өгөгдлийн шалгалт, Excel тайлан.', tabs: ['Тойм', 'Цооногоор', 'Дээжийн жагсаалт', 'Сав', 'Өгөгдлийн чанар'] },
    en: { name: 'Rock sampling', short: 'Rock samples', desc: 'Depth, unit, strength, cooler and photo of every sample. Hole sample column, data checks, Excel export.', tabs: ['Overview', 'By hole', 'Sample list', 'Coolers', 'Data quality'] } },
  { id: 'run-info', section: 'log', path: 'run-info/', status: 'ready', icon: 'run', legacy: 'Run Info',
    mn: { name: 'Run-ийн мэдээлэл', short: 'Run мэдээ', desc: 'Run бүрийн зураг, гүн, хэсэг, тэмдэглэгээ — цооног ба өдрөөр.' },
    en: { name: 'Run info', short: 'Run info', desc: 'Photos, depths, units and marks of every run — by hole and by day.' } },
  { id: 'monitoring', section: 'pulse', path: 'monitoring/', status: 'ready', icon: 'pulse', legacy: 'Monitoring',
    mn: { name: 'Мониторинг', short: 'Мониторинг', desc: 'Дээж хадгалалтын температур, байдлын хяналт.' },
    en: { name: 'Monitoring', short: 'Monitoring', desc: 'Sample storage temperature and condition checks.' } },
  { id: 'transportation', section: 'pulse', path: 'transportation/', status: 'ready', icon: 'truck', legacy: 'Transportation',
    mn: { name: 'Дээж тээвэрлэлт', short: 'Тээвэр', desc: 'Талбайгаас илгээсэн, лабд хүлээн авсан дээжийг тулгаж зөрүү илрүүлнэ. Сав бүрийн жагсаалт, замын хугацаа, тээврийн акт, PDF · Word · Excel тайлан.', tabs: ['Тойм', 'Тээвэрлэлт', 'Цооног ба дээж', 'Машины байршил', 'Өгөгдлийн чанар'] },
    en: { name: 'Sample transport', short: 'Transport', desc: 'Matches site dispatch and lab receipt, finds discrepancies. Cooler lists, transit time, transport form, PDF · Word · Excel reports.', tabs: ['Overview', 'Shipments', 'Holes & samples', 'Data quality'] } },
  { id: 'water-depth', section: 'log', path: 'water-depth/', status: 'ready', icon: 'drop', legacy: 'Water Depth',
    mn: { name: 'Усны түвшин', short: 'Усны түвшин', desc: 'Цооног дахь усны түвшин өрөмдлөгийн гүнтэй хамт: цооног бүрийн профайл, медиан, хамгийн бага, их, хэмжигч, давхар болон алдаатай бичлэгийн шалгалт. Цооногийн тайлан (PDF), PDF · Word · Excel тайлан.', tabs: ['Тойм', 'Цооног', 'Хэмжилтүүд', 'Өгөгдлийн чанар'] },
    en: { name: 'Water level', short: 'Water level', desc: 'Water level in holes against drilled depth: profile per hole, median, min and max, loggers, duplicate and error checks. Hole report (PDF), PDF · Word · Excel reports.', tabs: ['Overview', 'Holes', 'Measurements', 'Data quality'] } },
  { id: 'safety', section: 'pulse', path: 'safety/', status: 'ready', icon: 'shield', legacy: 'Safety Reports',
    mn: { name: 'Аюулгүй ажиллагаа', short: 'ХАБ', desc: 'Долоо хоног бүрийн ХАБЭА-н тайлан: осол, зөрчилгүй хоног, баг, хийгдсэн ажил, сэдвийн ангилал, зураг, гарын үсэг. 7 хоногийн тайлан (PDF), PDF · Word · Excel тайлан.', tabs: ['Тойм', '7 хоногийн тайлан', 'Ажилтнууд', 'Өгөгдлийн чанар'] },
    en: { name: 'Safety', short: 'Safety', desc: 'Weekly HSE reports: incident-free days, team, work done, topics, photos and signatures. Weekly report (PDF), PDF · Word · Excel reports.', tabs: ['Overview', 'Weekly reports', 'People', 'Data quality'] } },
  { id: 'sample-list', section: 'pulse', path: 'sample-list/', status: 'ready', icon: 'list', legacy: 'Sample List',
    mn: { name: 'Дээжийн жагсаалт', short: 'Дээжийн жагс.', desc: 'Дээж бүрийн паспорт: дээжилснээс лабд хүрч, туршигдах хүртэлх явц, тээвэрлэлт, лабын үзлэг, 9 төрлийн туршилтын үр дүн. Цооног × туршилт, хайлт, цооногийн тайлан (PDF), PDF · Word · Excel тайлан.', tabs: ['Тойм', 'Дээж', 'Цооног', 'Туршилт', 'Өгөгдлийн чанар'] },
    en: { name: 'Sample list', short: 'Samples', desc: 'A passport for every sample: progress from sampling to lab receipt and testing, transport, lab inspection and results of 9 test types. Hole × test matrix, search, hole report (PDF), PDF · Word · Excel reports.', tabs: ['Overview', 'Samples', 'Holes', 'Tests', 'Data quality'] } },
  { id: 'lab-progress', section: 'pulse', path: 'lab-progress/', status: 'ready', icon: 'flask', legacy: 'Lab progress',
    mn: { name: 'Лаборатори', short: 'Лаборатори', desc: 'Ажлын захиалгын шинжилгээ бүрийн гүйцэтгэл, хурд, дуусах огноо, өдөр тутмын бүртгэл, цооног × шинжилгээ. PDF · Excel · CSV тайлан.', tabs: ['Өдөр тутмын бүртгэл', 'Тойм', 'Цооногоор', 'Захиалгын хуудас', 'Дээжийн бүртгэл (ЭТТ хариу)', 'Өгөгдлийн чанар'] },
    en: { name: 'Laboratory', short: 'Laboratory', desc: 'Work-order progress for every test, pace and finish date, daily entries, hole × test. PDF · Excel · CSV reports.', tabs: ['Daily entries', 'Overview', 'By hole', 'Work orders', 'Sample register (ETT reply)', 'Data quality'] } },
  { id: 'drilling-map', section: 'strata', path: 'drilling-map/', status: 'ready', icon: 'map', legacy: 'Drilling Map',
    mn: { name: 'Өрөмдлөгийн зураг', short: 'Газрын зураг', desc: 'Цооногийн байршил, төлөв, өрөмдсөн метр газрын зураг дээр. Шүүлтүүр, өдрийн явц, CSV · Excel · PNG · A3 PDF.' },
    en: { name: 'Drilling map', short: 'Map', desc: 'Drillhole locations, status and metres drilled on a map. Filters, daily progress, CSV · Excel · PNG · A3 PDF.' } },
  { id: 'sampling-plan', section: 'log', path: 'sampling-plan/', status: 'ready', icon: 'log',
    mn: { name: 'Дээжлэлтийн төлөвлөгөө', short: 'Төлөвлөгөө', desc: 'Цооногийн логийн Excel-ээс бүс (MR, IR, давхарга, IF, MF, IB), бүс тус бүрд авах ТҮ дээж, PLT туршилтын тоог тооцно. Лог, хүснэгт, Excel · PDF.', tabs: ['Төлөвлөгөө гаргах', 'Дүрэм ба шалгалт'] },
    en: { name: 'Sampling plan', short: 'Plan', desc: 'From a hole log Excel file: zones (MR, IR, seam, IF, MF, IB) and the lab samples and PLT tests for each zone. Log, table, Excel · PDF.', tabs: ['Create plan', 'Rules and checks'] } },
  { id: 'sample-log', section: 'log', path: 'sample-log/', status: 'ready', icon: 'log', legacy: 'Sample Log',
    mn: { name: 'Дээжийн бүртгэл', short: 'Дээжийн бүртгэл', desc: 'Цооног бүрийн лог багана (Lith, ZONE, Trigtek, GT дээж, PLT), дээжлэлтийн төлөвлөгөө ба гүйцэтгэл, газрын зураг. Word · Excel · PDF тайлан.', tabs: ['Тойм', 'Цооногийн бүртгэл', 'Дээжлэлтийн төлөвлөгөө', 'Өгөгдлийн чанар'] },
    en: { name: 'Sample log', short: 'Sample log', desc: 'Strater-style log columns (Lith, Zone, Trigtek, GT samples, PLT), sampling plan and progress, map for every hole. Word · Excel · PDF reports.', tabs: ['Overview', 'Hole register', 'Sampling plan', 'Data quality'] } },
  { id: '3d', section: 'strata', path: '3d/', status: 'ready', icon: 'cube', legacy: 'Drillhole 3D',
    mn: { name: 'Цооногийн 3D орчин', short: '3D орчин', desc: 'Бүх цооног газрын гадаргатай хамт гурван хэмжээст орчинд: гүн, төлөв, лог багана, дээж.' },
    en: { name: 'Drillhole 3D', short: '3D', desc: 'All drillholes in 3D with the terrain: depth, status, log columns, samples.' } },
  { id: 'model', section: 'strata', path: 'model/', status: 'ready', icon: 'model', adminOnly: true,
    mn: { name: 'Модель', short: 'Модель', desc: 'Өрөмдсөн цооногоос нүүрсний давхаргын блок модель: зузаан, гүн, тонн, таазны бат бөх, найдвар. Далд уурхайн панелийн төлөвлөлт, хувилбар харьцуулах. PDF · Excel · CSV · DXF.', tabs: ['Геологийн модель', 'Газрын зураг ба зүсэлт', 'Уурхайн төлөвлөлт', 'Давхаргын тулгалт', 'Тооцоо ба шалгалт', 'Тооцооны арга', 'Нэмэлт мэдээлэл'] },
    en: { name: 'Model', short: 'Model', desc: 'Coal seam block model from the drilled holes: thickness, depth, tonnes, roof strength, confidence. Underground panel planning and option comparison. PDF · Excel · CSV · DXF.', tabs: ['Geological model', 'Map and section', 'Mine planning', 'Seam correlation', 'Results and checks', 'Method', 'More information'] } }
];

/* Бүтээгдэхүүний хэсгүүд. tools — харагдах дараалал. Тоог хуудас өөрөө тоолно. */
/* Зүүн цэс (2026-12-06, шинэчилсэн): бүлэг бүр НЭГ товч (дэлгэдэг дэд цэсгүй), өөрийн өнгөтэй (color).
   Товч нь бүлгийн эхний хэрэгслийг нээнэ. Бүлэг 2+ хэрэгсэлтэй бол хуудасны таб мөрөнд бүлгийн
   бүх хэрэгслийн табууд хажуу хажуудаа (хэрэгсэл бүр гарчигтай) харагдана — ETT_TABS-аас.
   1 хэрэгсэлтэй бүлэг: өөрийн таб мөр хэвээр (гарчиггүй); hide = нуух таб, soonTabs = «удахгүй» таб.
   q / soon мөрүүд цэсэнд харагдахгүй.
   Хуучин тайлбар: items: хэрэгслийн id, эсвэл
   { tool, mn, en, q } — нэрийг өөрчлөх / хаягт ?q нэмэх, { soon: true, mn, en } — удахгүй (идэвхгүй).
   Нэг л идэвхтэй хэрэгсэлтэй бүлэг шууд холбоос болно. */
window.ETT_NAV = [
  { id: 'guides', color: '#9ad0ff', icon: 'guide', mn: { name: 'Ашиглах заавар', short: 'Ашиглах заавар' }, en: { name: 'User guides', short: 'User guides' }, items: ['guides', 'data-flow', 'changelog', 'usage'] },
  { id: 'project', color: '#8fd16a', icon: 'sched', mn: { name: 'Төслийн тойм', short: 'Төсөл' }, en: { name: 'Project overview', short: 'Project' }, items: ['project'] },
  /* Дээжлэлтийн төлөвлөгөө — тусдаа хэрэгсэл (ett/sampling-plan/) */
  { id: 'plan', band: 'log', color: '#f2c230', icon: 'corecol', mn: { name: 'Дээжлэлтийн төлөвлөгөө', short: 'Дээжийн төлөвлөгөө' }, en: { name: 'Sampling plan', short: 'Sampling plan' },
    items: ['sampling-plan'] },
  { id: 'drill', band: 'log', color: '#f59e4c', icon: 'rig', mn: { name: 'Өрөмдлөг', short: 'Өрөмдлөг' }, en: { name: 'Drilling', short: 'Drilling' },
    items: ['dailyreport', 'run-info', 'rock-sampling'] },
  { id: 'samples', band: 'log', color: '#f2c230', icon: 'corebox', mn: { name: 'Дээжийн бүртгэл', short: 'Дээжийн бүртгэл' }, en: { name: 'Sample register', short: 'Samples' },
    items: ['sample-list', 'sample-log'] },
  { id: 'monitor', band: 'pulse', color: '#3fd0b0', icon: 'trend', mn: { name: 'Мониторинг ба тээвэр', short: 'Мониторинг тээвэр' }, en: { name: 'Monitoring and transport', short: 'Monitoring' },
    items: ['monitoring', 'transportation', 'water-depth'] },
  /* Захиалгын хуудас — өөрийн хуудас (одоо байгаа / үүсгэх); Лабораторийн өнгөтэй */
  { id: 'orders', band: 'pulse', color: '#b49cff', icon: 'stamp', mn: { name: 'Захиалгын хуудас', short: 'Захиалгын хуудас' }, en: { name: 'Work orders', short: 'Work orders' },
    items: ['work-orders'] },
  { id: 'lab', band: 'pulse', color: '#b49cff', icon: 'crackcore', mn: { name: 'Лаборатори', short: 'Лаборатори' }, en: { name: 'Laboratory', short: 'Lab' },
    items: ['lab-progress'], hide: ['orders'] /* «Захиалгын хуудас» таб тусдаа хуудас руу шилжсэн */ },
  { id: 'hse', band: 'pulse', color: '#ff8a80', icon: 'shield', mn: { name: 'ХАБ', short: 'ХАБ' }, en: { name: 'HSE', short: 'HSE' },
    items: ['safety'] },
  { id: 'map', band: 'strata', color: '#5fb4ff', icon: 'maph', mn: { name: 'Өрөмдлөгийн зураг', short: 'Газрын зураг' }, en: { name: 'Drilling map', short: 'Map' },
    items: ['drilling-map'] },
  { id: '3d', band: 'strata', color: '#f48fc0', icon: 'block', mn: { name: 'Цооногийн 3D орчин', short: '3D орчин' }, en: { name: 'Drillhole 3D', short: '3D' },
    items: ['3d'] },
  { id: 'model', band: 'strata', color: '#f2c230', icon: 'model', mn: { name: 'Модель', short: 'Модель' }, en: { name: 'Model', short: 'Model' },
    items: ['model'] },
  { id: 'feedback', band: 'foot', color: '#6cc04a', icon: 'chat', mn: { name: 'Асуулт, хүсэлт илгээх', short: 'Асуулт, хүсэлт' }, en: { name: 'Questions and requests', short: 'Feedback' },
    items: ['feedback'] }
];

/* Төвийн бүлгүүдийн дараалал (2026-12-15): GeoLog → GeoPulse → GeoStrata (зүүн цэстэй ижил) */
window.ETT_SECTIONS = [
  { id: 'log', accent: '#e8892b', iconBg: '#e8892b', mark: 'Log', icon: 'log',
    tools: ['rock-sampling', 'run-info', 'sample-log', 'sampling-plan', 'water-depth'],
    mn: { tag: 'Хээрийн программ', kicker: 'ХЭЭРИЙН ЦАХИМ БҮРТГЭЛ / DIGITAL LOGGING', desc: 'Керний хайрцагаас өгөгдлийн сан руу — цаасгүйгээр.', chips: ['Офлайн ажиллана', 'MN / EN', 'Мэдээлэл татах'] },
    en: { tag: 'Field software', kicker: 'DIGITAL LOGGING', desc: 'From the core box into the database — without paper.', chips: ['Works offline', 'MN / EN', 'Download data'] } },
  { id: 'pulse', accent: '#3fd0b0', iconBg: '#124e48', mark: 'Pulse', icon: 'pulse',
    tools: ['dailyreport', 'monitoring', 'transportation', 'safety', 'sample-list', 'lab-progress'],
    mn: { tag: 'Хяналтын / Оффисын программ', kicker: 'БОДИТ ЦАГИЙН ХЯНАЛТ / REAL-TIME MONITORING', desc: 'Өрөмдлөг, дээжлэлтийн мэдээлэл — нэг дор, бодит цагаар.', chips: ['Шууд дашбоард', 'MN / EN', 'Тайлан гаргах'] },
    en: { tag: 'Monitoring / office software', kicker: 'REAL-TIME MONITORING', desc: 'Drilling and sampling data — in one place, in real time.', chips: ['Live dashboard', 'MN / EN', 'Produce reports'] } },
  { id: 'strata', accent: '#f2c230', iconBg: '#1c3d2e', mark: 'Strata', icon: 'strata',
    tools: ['3d', 'model', 'drilling-map'],
    mn: { tag: 'Мэдээллийн боловсруулалт, загварчлал', kicker: '3D ДҮРСЛЭЛ / 3D VIEW', desc: 'Өгөгдлөөс 3D загвар — загвараас шийдвэр.', chips: ['Веб 3D дүрслэл', 'MN / EN', 'Cross section', 'Тайлан, зүсэлт гаргах'] },
    en: { tag: 'Data processing and modelling', kicker: '3D VIEW', desc: 'From data to a 3D model — from the model to a decision.', chips: ['Web 3D view', 'MN / EN', 'Cross section', 'Reports and sections'] } }
];

/* Сүүлийн шинэчлэлтүүд (шинэ нь дээрээ) */
// Лабын нэмэлт шинжилгээний тусдаа ажил (өөр цооногоос лаб руу цөөн дээж нэмж оруулсан).
// Эдгээрийг өрөмдлөгийн цооногийн жагсаалт, тайланд оруулахгүй — дараа «Лаб» хэсэгт харуулна.
window.ETT_LAB_ONLY_HOLES = ['WTSBH_26229', 'WTSBH_26238', 'WTSBH_26231'];

// Лабын туршилтын нэршлийн стандарт (2026-12-21). Бүх хуудас эндээс уншина.
//   s = товч нэр (хүснэгтийн толгой, нарийн багана), f = дэлгэрэнгүй нэр (тайлбар, жагсаалт, сонголт), g = бүлэг
window.ETT_TEST_GROUPS = ['Бэлтгэл', 'Физик шинж чанар', 'Бат бөх', 'Тэсвэртэй байдал'];
window.ETT_TEST_NAMES = {
  prep: { s: 'Бэлтгэл', f: 'Дээж бэлтгэл', g: 'Бэлтгэл' },
  mc: { s: 'Чийг', f: 'Чийгийн агууламж', g: 'Физик шинж чанар' },
  dens: { s: 'Нягт', f: 'Нягт', g: 'Физик шинж чанар' },
  sg: { s: 'Хувийн жин', f: 'Хувийн жин', g: 'Физик шинж чанар' },
  bts: { s: 'Суналт б.б.', f: 'Суналтын бат бөх', g: 'Бат бөх' },
  ucs: { s: 'Нэг тэнх. б.б.', f: 'Нэг тэнхлэгийн шахалтын бат бөх', g: 'Бат бөх' },
  tri: { s: 'Гурван тэнх. б.б.', f: 'Гурван тэнхлэгийн шахалтын бат бөх', g: 'Бат бөх' },
  dsh: { s: 'Шилжилт б.б.', f: 'Шилжилтийн бат бөх', g: 'Бат бөх' },
  slk: { s: 'У. задрах тэсвэр', f: 'Усанд задрах тэсвэр', g: 'Тэсвэртэй байдал' },
  msn: { s: 'Ч. мэдрэмтгий', f: 'Чийгэнд мэдрэмтгий байдал', g: 'Тэсвэртэй байдал' }
};

window.ETT_NEWS = [
  { date: '2026-12-22', tool: 'model', mn: 'Шинэ функц: «Модель» — өрөмдсөн цооногоос нүүрсний давхаргын 3D блок модель (зузаан, гүн, тонн, таазны бат бөх, найдвар), далд уурхайн панелийн төлөвлөлт, хувилбар харьцуулах, тайлан', en: 'New tool: «Model» — 3D block model of the coal seams from drilled holes (thickness, depth, tonnes, roof strength, confidence), underground panel planning, option comparison, reports' },
  { date: '2026-12-10', tool: 'guides', mn: 'Шинэ хэсэг: «Ашиглах заавар» — функц бүрийн видео заавар ангиллаар, агуулгын цагаар үсэрч үзнэ', en: 'New: «User guides» — video guides for each tool by category, jump by chapter' },
  { date: '2026-12-07', tool: 'sampling-plan', mn: 'Шинэ функц: дээжлэлтийн төлөвлөгөө — цооногийн логоос бүс, ТҮ дээж, PLT-ийн тоог ерөнхий зааврын дагуу тооцож, лог, Excel, PDF гаргана; өмнөх төлөвлөгөөнүүдийг харьцуулна.', en: 'New tool: sampling plan — zones, lab samples and PLT tests from a hole log by the General Guideline, as a log, Excel and PDF; compare the existing plans.' },
  { date: '2026-12-09', tool: 'lab-progress', mn: 'Лаборатори: «Нэгдсэн хүснэгт» таб — Summary Sheet-ийн 10 туршилт нэг дор: литологиор статистик, гүнээр график, дээжийн нэгдсэн хүснэгт, дээжийн паспорт', en: 'Laboratory: new «Summary sheet» tab — all 10 tests from the Summary Sheet: stats by lithology, depth plots, a unified sample table and sample passports' },
  { date: '2026-12-07', tool: 'lab-progress', mn: 'Лаборатори: «Чанарын хяналт QC/QA» таб — QC Checker-ийн бүх шалгалтын алдаа нэг дор, нээлттэй/засагдсан, туршилт, цооногоор, «юу хийх» зөвлөмжтэй', en: 'Laboratory: new «Quality control QC/QA» tab — all QC Checker issues in one place, open/fixed, by test and hole, with what to do' },
  { date: '2026-12-03', tool: 'lab-progress', mn: 'Шинэ функц: лабын гүйцэтгэл — ажлын захиалгын шинжилгээ бүрийн гүйцэтгэл, хурд, дуусах огноо, цооног × шинжилгээ', en: 'New tool: lab progress — work-order progress per test, pace and finish date, hole × test' },
  { date: '2026-12-02', tool: 'drilling-map', mn: 'Шинэ функц: өрөмдлөгийн зураг — цооногийн байршил, төлөв, гүний гүйцэтгэл, өдрийн мэдээ, шүүлтүүр, CSV · Excel · PNG · A3 байршлын зураг', en: 'New tool: drilling map — hole locations, status, depth progress, daily reports, filters, CSV · Excel · PNG · A3 location plan' },
  { date: '2026-12-01', tool: 'sample-list', mn: 'Шинэ функц: дээжийн жагсаалт — дээж бүрийн явц (дээжилсэн → илгээсэн → лабд хүрсэн → туршсан), лабын үзлэг, 9 төрлийн туршилтын үр дүн, цооног × туршилтын хүснэгт, цооногийн тайлан (PDF), PDF · Word · Excel · CSV тайлан', en: 'New tool: sample list — progress of every sample (sampled → dispatched → at lab → tested), lab inspection, results of 9 test types, hole × test matrix, hole report (PDF), PDF · Word · Excel · CSV reports' },
  { date: '2026-12-01', tool: 'water-depth', mn: 'Шинэ функц: усны түвшин — цооног бүрийн усны түвшин ба өрөмдлөгийн гүнгийн профайл, хэмжилт бүрийн жагсаалт, давхар болон алдаатай бичлэгийн шалгалт, цооногийн тайлан (PDF), PDF · Word · Excel · CSV тайлан', en: 'New tool: water level — water level vs drilled depth for each hole, every reading, duplicate and error checks, hole report (PDF), PDF · Word · Excel · CSV reports' },
  { date: '2026-12-01', tool: 'safety', mn: 'Шинэ функц: аюулгүй ажиллагаа — 7 хоног бүрийн ХАБЭА-н тайлан, осол, зөрчилгүй хоног, ажилтны ирц, ХАБ-ын сэдвийн ангилал, зураг, 7 хоногийн тайлан (PDF), PDF · Word · Excel · CSV тайлан', en: 'New tool: safety — weekly HSE reports, incident-free days, attendance by person, HSE topic classification, photos, weekly report (PDF), PDF · Word · Excel · CSV reports' },
  { date: '2026-12-01', tool: 'transportation', mn: 'Шинэ функц: дээж тээвэрлэлт — талбайн илгээлт ба лабын хүлээн авалтыг тулгах, сав бүрийн жагсаалт, замын хугацаа, дээж хайх, тээврийн акт (PDF), PDF · Word · Excel · CSV тайлан', en: 'New tool: sample transport — site dispatch matched with lab receipt, cooler lists, transit time, sample search, transport form (PDF), PDF · Word · Excel · CSV reports' },
  { date: '2026-11-30', tool: 'monitoring', mn: 'Шинэ функц: дээж хадгалалтын температур — байршил, сав бүрийн явц, хязгаараас гарсан хэмжилт, хяналтын хуанли, PDF · Word · Excel · CSV · PNG · SVG тайлан', en: 'New tool: sample storage temperature — trend per location and cooler, out-of-range readings, check calendar, PDF · Word · Excel · CSV · PNG · SVG reports' },
  { date: '2026-11-30', tool: 'run-info', mn: 'Шинэ функц: run бүрийн зураг, цооногийн run-ий багана ба тасалдал, өдөр тутмын бүртгэл, 12 төрлийн шалгалт', en: 'New tool: photos of every run, hole run column with gaps, daily record, 12 data checks' },
  { date: '2026-11-29', tool: '3d', mn: 'Шинэ функц (туршилт): Цооногийн 3D орчин — газрын гадарга, бүх цооногийн гүн, төлөв', en: 'New tool (preview): Drillhole 3D — terrain, every hole with depth and status' },
  { date: '2026-11-29', tool: 'sample-log', mn: 'Дээжийн бүртгэлд лог баганууд: Lith, ZONE, Trigtek, GT дээж, PLT A/D, интервал бүрийн төлөвлөгөө ба гүйцэтгэл', en: 'Log columns in Sample log: Lith, Zone, Trigtek, GT samples, PLT A/D, plan vs done per interval' },
  { date: '2026-11-29', tool: 'sample-log', mn: 'Шинэ функц: цооног бүрийн дээжлэлтийн төлөвлөгөө, гүний гүйцэтгэл, газрын зураг, Word · Excel · PDF тайлан', en: 'New tool: sampling plan per hole, depth progress, map, Word · Excel · PDF reports' },
  { date: '2026-11-28', tool: 'rock-sampling', mn: 'Шинэ функц: цооногийн дээжийн багана, сав, зураг, 13 төрлийн шалгалт', en: 'New tool: hole sample column, coolers, photos, 13 data checks' },
  { date: '2026-11-27', tool: '', mn: 'GeoXplore платформ нээгдлээ — бүх функц нэг дор, нэг нэвтрэлтээр', en: 'ETT tools hub opened — all tools in one place, one sign-in' },
  { date: '2026-11-26', tool: 'dailyreport', mn: 'Метр, дээж нэг графикт; ээлжийн график Бүтээмж табд', en: 'Metres and samples in one chart; shift chart in the Productivity tab' },
  { date: '2026-11-26', tool: 'dailyreport', mn: 'PDF, Word, Excel тайлан татах', en: 'Download reports as PDF, Word, Excel' }
];

/* Хэрэгсэл бүрийн табууд (2026-12-06) — нэг бүлгийн хуудсанд бусад хэрэгслийн табыг холбоос болгон харуулахад.
   [түлхүүр, MN, EN, 1 = зөвхөн админ]. Түлхүүр = товчны id-ийн «t-» дараах хэсэг (эсвэл data-tab).
   Хэрэгсэл бүр табаа хаягийн #түлхүүр-ээс нээдэг; ETT_TAB_QUERY дахь хэрэгслүүд ?tab=түлхүүр ашиглана. */
window.ETT_TABS = {
  'dailyreport': [['overview', 'Өдрийн тойм', 'Daily overview'], ['holes', 'Цооногийн явц', 'Hole progress'], ['prod', 'Бүтээмж', 'Productivity'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'run-info': [['overview', 'Тойм', 'Overview'], ['holes', 'Цооногоор', 'By hole'], ['runs', 'Run-ий жагсаалт', 'Run list'], ['daily', 'Өдрөөр', 'By day'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'rock-sampling': [['overview', 'Тойм', 'Overview'], ['holes', 'Цооногоор', 'By hole'], ['samples', 'Дээжийн жагсаалт', 'Sample list'], ['coolers', 'Сав', 'Coolers'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'sample-list': [['overview', 'Тойм', 'Overview'], ['samples', 'Дээж', 'Samples'], ['holes', 'Цооног', 'Holes'], ['tests', 'Туршилт', 'Tests'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'sample-log': [['overview', 'Тойм', 'Overview'], ['holes', 'Цооногийн бүртгэл', 'Hole register'], ['plan', 'Дээжийн лог ба интервал', 'Sample log & intervals'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'monitoring': [['overview', 'Тойм', 'Overview'], ['loc', 'Байршлаар', 'By location'], ['recs', 'Хэмжилтүүд', 'Records'], ['alerts', 'Анхааруулга', 'Alerts'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'transportation': [['overview', 'Тойм', 'Overview'], ['trips', 'Тээвэрлэлт', 'Shipments'], ['holes', 'Цооног ба дээж', 'Holes & samples'], ['gps', 'Машины байршил', 'Vehicle location'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'water-depth': [['overview', 'Тойм', 'Overview'], ['holes', 'Цооног', 'Holes'], ['sessions', 'Хэмжилтүүд', 'Measurements'], ['dq', 'Өгөгдлийн чанар', 'Data quality', 1]],
  'drilling-map': [['sum', 'Тойм', 'Overview'], ['flt', 'Шүүлтүүр', 'Filters'], ['holes', 'Цооног', 'Holes'], ['map', 'Газар', 'Map']],
  '3d': [['map', 'Газар', 'Map'], ['holes', 'Цооног', 'Holes'], ['geo', 'Геологи', 'Geology'], ['sec', 'Зүсэлт', 'Sections']],
  'work-orders': [['past', 'Өмнөх захиалга', 'Past orders'], ['make', 'Захиалга бэлдэх', 'Prepare order'], ['rules', 'Дүрэм ба зарчим', 'Rules & principles']]
};
window.ETT_TAB_QUERY = ['drilling-map', '3d'];
