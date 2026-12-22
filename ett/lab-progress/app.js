/* =====================================================================
   RegaPro · ETT Geotech — Лабын гүйцэтгэл (лабораторийн шинжилгээний явц)
   Өгөгдөл: «daily report» — лабын өдөр тутмын бүртгэл (огноо, цооног, хүн,
     шинжилгээ тус бүрийн хийсэн тоо, тэмдэглэл); «Work_order» — ажлын
     захиалга (дээж бүрт аль шинжилгээ хийхийг тэмдэглэсэн).
   Нэвтрэлт: ArcGIS OAuth (ЭТТ төвийн нийтлэг апп). Хуудас өгөгдөл хадгалахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const SV = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    daily: SV + 'daily_report/FeatureServer/0',
    order: SV + 'Work_order/FeatureServer/0',
    insp: SV + 'Sample_inspection/FeatureServer/0',   // Sample_Inspection.xlsx-ийн хуулбар
    resp: SV + 'ETT_response/FeatureServer/0',        // ЭТТ-ийн хариу (сайтаас нэмэгдэнэ)
    sph: SV + 'service_810a15df63ab45f48b17368b74562228/FeatureServer/1',   // хуучин дээжийн зураг (8-р сар хүртэл, хавсралт)
    rep: SV + 'Lab_Reports/FeatureServer/0',         // «Тайлан (PDF)»: компьютер дээрх «Lab Report - цооногоор ангилсан» PDF → админы «PDF тайлан шинэчлэх» (pdfx.js)
    repOd: 'https://tavanundesmn-my.sharepoint.com/my?id=%2Fpersonal%2Fett_geotech_sample_tavanundes_mn%2FDocuments%2FLaboratory%2FResults%2FLab%20Report%20-%20%D1%86%D0%BE%D0%BE%D0%BD%D0%BE%D0%B3%D0%BE%D0%BE%D1%80%20%D0%B0%D0%BD%D0%B3%D0%B8%D0%BB%D1%81%D0%B0%D0%BD',
    phot: SV + 'Sample_photos/FeatureServer/0',       // дээжийн зураг: OneDrive «00.Sample Inspection» → сайтын «Зураг шинэчлэх» (админ)
    fph: SV + 'service_e2a62e28a59f48c0a380402e682d994d/FeatureServer/1',   // дээж авах үеийн (талбайн) зураг — Дээжийн бүртгэл
    phMax: 2048,       // хуулахдаа зургийн урт талыг ийм px болгож багасгана
    speed: SV + 'Lab_Speed/FeatureServer/0',          // Хурдны шалгалт — raw файлаас өдөр бүр тооцоолсон (хуваарьт ажил)
    sum: SV + 'Lab_Summary/FeatureServer/0',          // Summary Sheet_all.xlsx (админ товчоор)
    qa: SV + 'Lab_QA/FeatureServer/0',                 // QC/QA алдааны нэгдсэн жагсаалт (QA_web.xlsx, сард 1 удаа)
    logTitle: 'ETT_log_data',                         // лог өгөгдлийн Excel (давхарга) — Зөвлөмжийн хэрэгжилт
    tzOffsetH: 8,
    refreshMin: 15,
    paceDays: 28,      // дуусах огноог тооцох хурд: сүүлийн 4 долоо хоног
    staleDays: 30      // үлдэгдэлтэй атлаа ийм хугацаанд хийгдээгүй бол «зогссон»
  };
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;
  const FONT_SVG = 'Inter, Segoe UI, Arial, sans-serif';

  /* ---------------- Шинжилгээнүүд ---------------- */
  // dr: өдөр тутмын бүртгэлийн талбар · wo: ажлын захиалгын талбар · fam: бүлэг (графикийн өнгө)
  const TESTS = [
    { k: 'prep', dr: 'Sample_Prep', wo: 'Prep', fam: 'prep' },
    { k: 'mc', dr: 'Moisture', wo: 'Moist', fam: 'phys' },
    { k: 'dens', dr: 'Density', wo: 'Density', fam: 'phys' },
    { k: 'sg', dr: 'Spe_Grav', wo: 'SG', fam: 'phys' },
    { k: 'bts', dr: 'Tensile', wo: 'Tensile', fam: 'str' },
    { k: 'ucs', dr: 'Uniaxial', wo: 'UCS', fam: 'str' },
    { k: 'tri', dr: 'Triaxial', wo: 'Triaxial', fam: 'str' },
    { k: 'dsh', dr: 'Direct_shear', wo: 'Shear', fam: 'str' },
    { k: 'slk', dr: 'Slake_dur', wo: 'Slake_Dur', fam: 'dur' },
    { k: 'msn', dr: 'Moisture_sens', wo: 'Moist_sens', fam: 'dur' }
  ];
  const TK = TESTS.map((x) => x.k);
  // dataviz: 4 бүлэг — шалгасан категорийн өнгө (validate_palette PASS)
  const FAMS = ['prep', 'phys', 'str', 'dur'];
  const FAM_C = { prep: '#8a5cd1', phys: '#2a7fd4', str: '#e07b24', dur: '#1f9e74' };
  const famOf = (k) => TESTS.find((x) => x.k === k).fam;
  const DONE_C = '#2e9e5b', PART_C = '#9fd4b4', OVER_C = '#dc3c3d';
  const CU_FILL = '#e4e8ec', CU_EDGE = '#7d8a96';   // нөхөж оруулсан (catch-up) багана
  // Өдөр тутмын бүртгэл: шинжилгээ бүрийн өнгө (бүлгийн өнгөний хүрээнд)
  const TC = { prep: '#8a5cd1', mc: '#2a7fd4', dens: '#5aa9e6', sg: '#7fc4c9', bts: '#e07b24', ucs: '#f2b134', tri: '#b5532a', dsh: '#8c6d3f', slk: '#1f9e74', msn: '#7a6fd6' };

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Лаборатори · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Лаборатори',
      asof: 'Сүүлийн бүртгэл: {0} · {1} цооног · ажлын захиалга {2} дээж', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      'exp.btn': 'Тайлан татах', cancel: 'Болих', filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', loading: 'Өгөгдөл ачаалж байна…', noData: 'Сонгосон хугацаанд бүртгэл алга',
      'tab.overview': 'Тойм', 'tab.holes': 'Цооногоор', 'tab.days': 'Өдөр тутмын бүртгэл', 'tab.orders': 'Захиалгын хуудас', 'tab.insp': 'Дээжийн бүртгэл (ЭТТ хариу)', 'tab.dq': 'Өгөгдлийн чанар',
      'wo.k.samples': 'Дээж', 'wo.k.samplesSub': '{0} нь шинжилгээтэй', 'wo.k.tests': 'Захиалсан шинжилгээ', 'wo.k.testsSub': 'дээжинд дунджаар {0}',
      'wo.k.done': 'Хийгдсэн (хуудсаар)', 'wo.k.doneSub': '{0} / {1} · үлдсэн {2}', 'wo.k.depth': 'Гүн', 'wo.k.left': 'Үлдсэн дээж', 'wo.k.leftSub': 'дор хаяж нэг шинжилгээ үлдсэн',
      'wo.onlyOrd': 'Зөвхөн шинжилгээтэй', 'wo.onlyLeft': 'Зөвхөн үлдсэн', 'wo.lith': 'Литологи', 'wo.test': 'Шинжилгээ', 'wo.any': 'бүгд', 'wo.search': 'Дээж, лабын дугаараар хайх',
      'wo.c.sample': 'Дээж', 'wo.c.lab': 'Лабын №', 'wo.c.depth': 'Гүн, м', 'wo.c.thk': 'Зузаан', 'wo.c.lith': 'Лит.', 'wo.c.press': 'Даралт', 'wo.c.state': 'Хийгдсэн', 'wo.c.withT': 'Шинжилгээтэй', 'wo.total': 'Нийт',
      'wo.lgO': 'захиалсан', 'wo.lgD': 'хийгдсэн', 'wo.lgL': 'үлдсэн', 'wo.lgX': 'захиалгагүй атлаа «хийгдсэн»', 'wo.count': '{0} дээж', 'wo.more': 'Эхний {0} мөрийг харуулж байна — шүүлтүүрээр нарийсгана уу (татах файлд бүгд орно)',
      'wo.sum': 'Цооног бүрээр', 'wo.sumSub': 'мөр дээр дарвал тэр цооногийг сонгоно', 'wo.list': 'Дээжийн жагсаалт', 'wo.src': 'Захиалгын хуудаснаас (All work order.xlsx) шөнө бүр шинэчлэгдэнэ · хугацааны шүүлтүүр энд үйлчлэхгүй',
      'wo.cp': 'Conf.', 'wo.ns': 'Normal', 'wo.dl': 'Татах', 'wo.dlX': 'Excel', 'wo.dlC': 'CSV', 'wo.f.hole': 'Цооног', 'wo.f.from': 'Эхлэх, м', 'wo.f.to': 'Дуусах, м', 'wo.f.ord': 'Захиалга', 'wo.f.done': 'Хийгдсэн',
      'dq.woOdd': 'Захиалгагүй атлаа «хийгдсэн»', 'dq.woOdd.w': 'Захиалгын хуудасны баруун хүснэгтэд «хийгдсэн» гэж тэмдэглэсэн боловч зүүн талд захиалаагүй шинжилгээ.',
      'si.src': 'Sample_Inspection.xlsx-ээс өдөрт 4 удаа (09, 12, 15, 18 цагт) шинэчлэгдэнэ', 'si.at': 'сүүлд {0}', 'si.err': 'Дээжийн бүртгэл ачаалагдсангүй: {0}',
      'si.k.reg': 'Бүртгэсэн дээж', 'si.k.regSub': '{0} цооног', 'si.k.q': 'Лабын асуулга', 'si.k.qSub': 'Flag = Yes', 'si.k.wait': 'Хариу хүлээж буй', 'si.k.waitSub': 'хамгийн удаан {0} хоног', 'si.k.waitNone': 'бүгд хариулагдсан',
      'si.k.done': 'Хариулсан', 'si.k.no': 'Туршилт хийхгүй', 'si.k.noSub': 'Testing = No',
      'si.qs': 'Лабын асуулга', 'si.qsSub': 'Хариу шууд хадгалагдана. Сүүлд өгсөн хариу хүчинтэй.', 'si.st.wait': 'Хариу хүлээж буй', 'si.st.done': 'Хариулсан', 'si.st.all': 'Бүгд',
      'si.q.tri2': 'Гурван тэнхлэгийн шахалтын бат бөх · 2 дээж үлдсэн', 'si.q.tri1': 'Гурван тэнхлэгийн шахалтын бат бөх · 1 дээж үлдсэн', 'si.q.tri0': 'Гурван тэнхлэгийн шахалтын бат бөх хийх боломжгүй', 'si.q.dsh': 'Шилжилтийн бат бөх гарахгүй', 'si.q.other': 'Бусад',
      'si.search': 'Дээж, лабын №, тэмдэглэлээр хайх', 'si.all': 'Харагдаж буйг бүгдийг сонгох', 'si.selN': '{0} сонгосон', 'si.bulk': 'Сонгосонд нэг хариу өгөх', 'si.close': 'Өмнө нь шийдэгдсэн гэж хаах', 'si.closeSure': 'Дахин дарж баталгаажуулна ({0})',
      'si.bulkFor': 'Сонгосон {0} асуулгад нэг хариу', 'si.count': '{0} асуулга', 'si.none': 'Хариу хүлээж буй асуулга алга', 'si.noMatch': 'Тохирох асуулга алга', 'si.pick': '{0}-ийг сонгох',
      'si.b.wait': '{0} хоног хүлээж байна', 'si.b.done': 'Хариулсан', 'si.b.changed': 'Асуулт шинэчлэгдсэн', 'si.order': 'Захиалга', 'si.noWo': 'Захиалгын хуудсанд энэ дээж алга', 'si.xShort': 'захиалгагүй хийсэн',
      'si.hint': 'Лаб {0} хийсэн байна (захиалгагүй) — шийдэгдсэн байж магадгүй.', 'si.ett': 'ЭТТ:', 'si.prev': 'Өмнөх хариу:', 'si.nAns': '{0} удаа хариулсан',
      'si.d.order': 'Захиалгаар хийх', 'si.d.existing': 'Байгаа дээжээр хийх', 'si.d.substitute': 'Өөр туршилтаар солих', 'si.d.skip': 'Хийхгүй', 'si.d.closed': 'Өмнө нь шийдэгдсэн', 'si.d.reopen': 'Дахин нээсэн',
      'si.dec': 'ЭТТ-ийн шийдвэр', 'si.tests': 'Солих туршилт', 'si.cm': 'Тайлбар', 'si.cmPh': 'Тайлбар (заавал биш)', 'si.save': 'Хариу хадгалах', 'si.saving': 'Хадгалж байна…', 'si.change': 'Хариу өөрчлөх',
      'si.e.dec': 'Шийдвэрээ сонгоно уу', 'si.e.tests': 'Солих туршилтаа сонгоно уу', 'si.e.save': 'Хадгалж чадсангүй: {0}',
      'si.reg': 'Бүртгэлийн жагсаалт', 'si.r.all': 'Бүгд', 'si.r.no': 'Туршилт хийхгүй', 'si.r.q': 'Асуулгатай', 'si.regSearch': 'Дээж, цооног, тэмдэглэлээр хайх',
      'si.c.note': 'Тэмдэглэл', 'si.c.test': 'Туршилт', 'si.c.q': 'Асуулга', 'si.c.dup': 'Duplicate CM', 'si.c.temp': 'Өрөө 1 / 2, °C', 'si.c.who': 'Бүртгэсэн', 'si.no': 'Хийхгүй',
      'si.c.ph': 'Зураг', 'si.r.ph': 'Зурагтай', 'si.k.phSub': '{0} нь зурагтай', 'si.phOf': 'Дээжийн зураг: {0}', 'si.phField': 'Дээж авах үед', 'si.phLab': 'Лабд хүлээн авахад', 'ph.n': '{0}/{1}', 'ph.loading': 'Зураг ачаалж байна…', 'ph.err': 'Зураг ачаалагдсангүй', 'ph.full': 'Бүтэн хэмжээгээр татах', 'ph.prev': 'Өмнөх', 'ph.next': 'Дараах', 'ph.close': 'Хаах',
      'ps.h': 'Дээжийн зураг шинэчлэх', 'ps.only': 'зөвхөн админд харагдана', 'ps.sub': 'Компьютер дээрх OneDrive-ийн «2. Sample Photos» хавтаснаас цооног бүрийн «00.Sample Inspection» доторх шинэ болон өөрчлөгдсөн зургийг уншиж сайт руу хуулна. Өдөрт нэг удаа дарахад хангалттай.',
      'ps.go': 'Зураг шинэчлэх', 'ps.pick': 'Хавтас солих', 'ps.stop': 'Зогсоох', 'ps.dir': 'Хавтас: {0}', 'ps.noDir': 'Хавтас сонгоогүй — эхний удаа «2. Sample Photos» хавтсыг сонгоно', 'ps.last': 'сүүлд {0}',
      'ps.scan': 'Хавтас уншиж байна… {0} зураг', 'ps.cmp': 'Сайт дээрх зурагтай тулгаж байна…', 'ps.plan': '{0} зураг · {1} шинэ · {2} өөрчлөгдсөн', 'ps.up': 'Хуулж байна {0}/{1} · {2}', 'ps.eta': '≈{0} мин үлдсэн',
      'ps.done': 'Дууслаа: {0} шинэ, {1} шинэчилсэн, {2} алдаа. Нийт {3} зураг сайт дээр.', 'ps.none': 'Шинэ зураг алга — хавтсын {0} зураг бүгд сайт дээр байна.', 'ps.stopped': 'Зогсоолоо: {0}/{1} хуулагдсан. Дахин дарахад үлдсэнээс нь үргэлжилнэ.',
      'ps.missing': '{0} зураг сайт дээр байгаа ч хавтаст олдсонгүй (устгаагүй).', 'ps.e.browser': 'Энэ үйлдэл компьютерийн Chrome эсвэл Edge хөтөч дээр ажиллана.', 'ps.e.perm': 'Хавтас унших зөвшөөрөл өгөгдсөнгүй.',
      'ps.e.none': 'Сонгосон хавтаст «Sample Inspection» хавтас олдсонгүй. «2. Sample Photos» хавтсыг сонгоно уу.', 'ps.e.fail': 'Алдаа: {0}', 'ps.e.n': '{0} зураг хуулагдсангүй (дахин дарахад дахин оролдоно):', 'ps.leave': 'Зураг хуулж байна — хуудсыг хаавал зогсоно.',
      'si.rep': 'Хариулсан файлыг татах (Excel)', 'si.repTxt': 'Хариу өгсний дараа энэ файлыг татаж, гүйцэтгэгч (Таван Үндэс) рүү мэйлээр илгээнэ. Файлд лабын асуулга бүрийн ЭТТ-ийн шийдвэр, солих туршилт, тайлбар орсон.', 'si.rm.done': 'Хариулсан асуулгууд', 'si.rm.doneD': 'Flag = Yes, ЭТТ хариулсан · {0}', 'si.rm.q': 'Бүх асуулга', 'si.rm.qD': 'хариу хүлээж буйг хоосон баганатай · {0}', 'si.rm.all': 'Бүх бүртгэл', 'si.rm.allD': 'Sample Records-ийн бүх мөр + хариу · {0}', 'si.xTitle': 'Туршилтанд оруулахаас өмнөх дээж бүртгэл — ЭТТ-ийн хариу', 'si.xSub': 'Захиалагч: ЭТТ · Гүйцэтгэгч: Таван Үндэс · Гаргасан {0} · {1} мөр', 'si.xSum': 'Хураангуй', 'si.xWait': 'Хариу хүлээж буй', 'si.xTotal': 'Нийт', 'si.xN': 'Тоо', 'si.f.dec': 'ЭТТ шийдвэр', 'si.f.tests': 'Солих туршилт', 'si.f.cm': 'ЭТТ тайлбар', 'si.f.by': 'Хариулсан', 'si.f.at': 'Хариулсан огноо',
      'dq.siWait': 'ЭТТ-ийн хариу хүлээж буй асуулга', 'dq.siWait.w': 'Лабын асуулга (Flag = Yes) 3-аас олон хоног хариугүй байна.',
      'dq.woDiff': 'Хуудас ба бүртгэлийн зөрүү', 'dq.woDiff.w': 'Захиалгын хуудасны «хийгдсэн» тэмдгийн тоо өдөр тутмын бүртгэлийн нийлбэрээс зөрж байна.', 'dq.woDiffV': '{0}: хуудсаар {1}, бүртгэлээр {2}',
      'f.period': 'Хугацаа', 'f.month': 'Сараар', 'f.older': 'Өмнөх сарууд…', 'f.mTip': '{0}: {1} шинжилгээ', 'f.from': 'Эхлэх', 'f.to': 'Дуусах', 'f.hole': 'Цооног', 'hp.find': 'Цооног хайх…', 'hp.multi': 'Олноор сонгох', 'hp.allRow': 'Бүх цооног', 'hp.noMatch': 'Олдсонгүй', 'hp.lab': 'Лаб-д нэмэлт', 'hp.labTip': 'Лабораторид нэмэлтээр ирсэн', 'f.periodNote': 'Хугацаа нь өдөр тутмын хийсэн тоонд нөлөөлнө. Ажлын захиалгын гүйцэтгэл үргэлж нийт дүнгээр.',
      'p.30': '30 хоног', 'p.90': '90 хоног', 'p.year': 'Энэ он', 'p.all': 'Бүгд',
      'b.day': 'Өдөр', 'b.week': '7 хоног',
      't.prep': 'Дээж бэлтгэл', 't.mc': 'Чийгийн агууламж', 't.dens': 'Нягт', 't.sg': 'Хувийн жин', 't.bts': 'Суналтын бат бөх', 't.ucs': 'Нэг тэнхлэгийн шахалтын бат бөх', 't.tri': 'Гурван тэнхлэгийн шахалтын бат бөх', 't.dsh': 'Шилжилтийн бат бөх', 't.slk': 'Усанд задрах тэсвэр', 't.msn': 'Чийгэнд мэдрэмтгий байдал',
      'ts.prep': 'Бэлтгэл', 'ts.mc': 'Чийг', 'ts.dens': 'Нягт', 'ts.sg': 'Хувийн жин', 'ts.bts': 'Суналт б.б.', 'ts.ucs': 'Нэг тэнх. б.б.', 'ts.tri': 'Гурван тэнх. б.б.', 'ts.dsh': 'Шилжилт б.б.', 'ts.slk': 'У. задрах тэсвэр', 'ts.msn': 'Ч. мэдрэмтгий',
      'fam.prep': 'Дээж бэлтгэл', 'fam.phys': 'Физик шинж чанар (чийгийн агууламж, нягт, хувийн жин)', 'fam.str': 'Бат бөх (суналт, нэг ба гурван тэнхлэгийн шахалт, шилжилт)', 'fam.dur': 'Тэсвэртэй байдал (усанд задрах, чийгэнд мэдрэмтгий)',
      'u.n': 'ш', 'u.d': 'хоног', 'u.w': '7 хоног',
      'k.total': 'Хийсэн шинжилгээ', 'k.totalSub': '{0} бүртгэл · {1} өдөр', 'k.week': 'Сүүлийн 7 хоногт', 'k.weekSub': 'өмнөх 7 хоногт {0}', 'k.cuNote': 'нөхөж оруулсан {0} тооцоогүй', 'c.cu': 'Нөхөж оруулсан (өмнө хийсэн)', 'c.cuTip': 'Өмнө хийсэн шинжилгээг энэ өдөр нөхөж оруулсан — хурд, сүүлийн 7 хоногт тооцохгүй',
      'k.prog': 'Ажлын захиалга', 'k.progSub': '{0} / {1} шинжилгээ хийгдсэн', 'k.left': 'Үлдсэн', 'k.leftSub': 'хамгийн их: {0}',
      'k.last': 'Сүүлийн бүртгэл', 'k.lastSub': '{0} · {1}',
      'c.prog': 'Ажлын захиалгын гүйцэтгэл', 'c.progSub': 'хийсэн / захиалсан · үлдсэн · сүүлийн 4 долоо хоногийн хурдаар дуусах огноо',
      'c.daily': 'Өдөр бүр хийсэн шинжилгээ', 'c.latest': 'Сүүлийн бүртгэл', 'c.matrix': 'Цооног × шинжилгээ', 'c.matrixSub': 'хийсэн / захиалсан · мөрөн дээр дарж цооногийг нээнэ',
      'tc.left': '{0} үлдсэн', 'tc.done': 'Бүрэн дууссан', 'tc.pace': '≈ {0} / 7 хоног · дуусах ≈ {1}', 'tc.stale': 'Сүүлийн {0} хоногт хийгдээгүй', 'tc.noPlan': 'Захиалгагүй', 'tc.over': 'Захиалгаас {0}-аар илүү',
      'tc.tip': 'Дарж зөвхөн энэ шинжилгээг харах', 'tc.period': 'Энэ хугацаанд: {0}',
      'm.total': 'Нийт', 'm.noPlan': 'захиалгагүй', 'm.lab': 'лабын нэмэлт',
      'mxg.prep': 'Бэлтгэл', 'mxg.phys': 'Физик шинж чанар', 'mxg.str': 'Бат бөх', 'mxg.dur': 'Тэсвэртэй байдал',
      'mx.sortBy': 'Эрэмбэ', 'mx.sort.new': 'Сүүлд туршсан', 'mx.sort.wo': 'Хуваарийн дараалал', 'mx.sort.name': 'Нэрээр', 'mx.sep': 'Хуваарьт ороогүй — лабын нэмэлт, захиалгагүй',
      'mx.sortTip.new': 'Сүүлд шинжилгээ хийсэн цооног дээрээ', 'mx.sortTip.wo': 'Лабын хуваарийн дарааллаар (ажлын захиалгад орсон дараалал) — сүүлийн цооног дээрээ; лабын нэмэлт, захиалгагүй цооног доор тусдаа', 'mx.sortTip.name': 'Цооногийн нэрээр',
      'mx.period': '{0} – {1} · энэ хугацаанд хийсэн / захиалсан', 'mx.inPer': 'энэ хугацаанд', 'mx.all': 'нийт (бүх хугацаа)',
      'col.hole': 'Цооног', 'col.prog': 'Гүйцэтгэл', 'col.last': 'Сүүлд', 'col.date': 'Огноо', 'col.name': 'Хүн', 'col.reg': 'Бүртгэсэн', 'fg.prep': 'Бэлтгэл', 'fg.phys': 'Физик шинж чанар', 'fg.str': 'Бат бөх', 'fg.dur': 'Тэсвэртэй байдал', 'tsd.prep': 'Бэлтгэл', 'tsd.mc': 'Чийг', 'tsd.dens': 'Нягт', 'tsd.sg': 'Хувийн жин', 'tsd.bts': 'Суналт б.б.', 'tsd.ucs': 'Нэг тэнх. б.б.', 'tsd.tri': 'Гурван тэнх. б.б.', 'tsd.dsh': 'Шилжилт б.б.', 'tsd.slk': 'У. задрах тэсвэр', 'tsd.msn': 'Ч. мэдрэмтгий', 'col.note': 'Тэмдэглэл', 'col.sum': 'Нийт', 'col.test': 'Шинжилгээ',
      'col.done': 'Хийсэн', 'col.plan': 'Захиалсан', 'col.left': 'Үлдсэн', 'col.pct': '%', 'col.pace': '7 хоногийн хурд', 'col.eta': 'Дуусах ≈', 'col.value': 'Утга', 'col.period': 'Хугацаа',
      'h.search': 'Цооног хайх', 'h.count': '{0} цооног', 'h.pick': 'Жагсаалтаас цооног сонгоно уу', 'h.sum': '{0} – {1} · {2} бүртгэл · {3} шинжилгээ', 'h.entries': 'Бүртгэлүүд', 'h.samples': 'Захиалгад {0} дээж',
      'h.noOrder': 'Энэ цооног ажлын захиалгад алга (лабын нэмэлт шинжилгээ)', 'h.timeline': 'Хийсэн шинжилгээ огноогоор',
      'd.search': 'Огноо, цооног, хүн, тэмдэглэлээр хайх', 'd.count': '{0} бүртгэл · {1} шинжилгээ',
      'dy.holes': 'Цооног', 'dy.holesHint': 'сонгоход бүх хэсэг шүүгдэнэ', 'dy.kAt': '{0}-ний байдлаар', 'dy.kIn': 'энэ хугацаанд', 'dy.kAvg': 'Өдөрт дунджаар', 'dy.kProg': 'Захиалгын гүйцэтгэл', 'dy.kHoles': '{0} цооног', 'dy.kHolesTip': 'Энэ хугацаанд ажилласан цооног: {0}', 'dy.kNone': 'энэ хугацаанд бүртгэлгүй', 'dy.kAvgSub': 'ажилласан {0} өдрөөр', 'dy.all': 'Бүгд', 'dy.allHoles': 'Бүх цооног', 'dy.prog': '{0} — захиалгын гүйцэтгэл', 'dy.progSub': 'хийсэн / захиалсан · бүх хугацаа', 'dy.progAt': '{0}-ний байдлаар · цайвар — өмнө нь, тод — сонгосон хугацаанд', 'dy.perTip': 'Сонгосон хугацаанд: +{0} ({1})', 'dy.chart': 'Өдөр бүр, шинжилгээгээр', 'dy.chartHint': 'баганад дарвал тэр өдрийн мөр тодорно · тайлбар дээр дарвал шинжилгээг нууна', 'dy.sum': 'Цооног бүрээр нийт', 'dy.sumSub': 'сонгосон хугацаанд · мөр дээр дарвал тэр цооногийг сонгоно', 'dy.days': 'Өдөр', 'dy.noPlan': 'захиалгагүй', 'dy.dayOn': '{0}-ний мөрүүд тодорсон', 'dy.clear': 'Арилгах',
      'sev.critical': 'Ноцтой', 'sev.serious': 'Анхаарах', 'sev.warning': 'Сануулга', 'sev.info': 'Мэдээлэл',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Асуудал илрээгүй',
      'dq.over': 'Захиалгаас илүү хийгдсэн', 'dq.over.w': 'Цооногийн тухайн шинжилгээний хийсэн нийт тоо ажлын захиалгынхаас их. Бүртгэлийн тоо буруу эсвэл захиалга дутуу байж болно.',
      'dq.dup': 'Давхардсан бүртгэл', 'dq.dup.w': 'Ижил огноо, цооног, ижил тоонуудтай бүртгэл дахин орсон — нийт дүнг өсгөнө.',
      'dq.noOrder': 'Захиалгад байхгүй цооног', 'dq.noOrder.w': 'Ажлын захиалгад байхгүй цооногт шинжилгээ бүртгэсэн (лабын нэмэлт ажил эсвэл нэрийн алдаа).',
      'dq.future': 'Ирээдүйн огноотой', 'dq.future.w': 'Шинжилгээний огноо өнөөдрөөс хойш байна.',
      'dq.empty': 'Хоосон бүртгэл', 'dq.empty.w': 'Ямар ч шинжилгээний тоо бөглөөгүй.',
      'dq.noName': 'Хүнгүй бүртгэл', 'dq.noName.w': 'Бүртгэсэн хүнийг бөглөөгүй.',
      'dq.stale': 'Зогссон шинжилгээ', 'dq.stale.w': 'Үлдэгдэлтэй атлаа сүүлийн 30 хоногт хийгдээгүй шинжилгээ.',
      'exp.title': 'Тайлан татах', 'exp.fmt': 'Хэлбэр', 'exp.scope': 'Хамрах хүрээ: {0} – {1} · {2} цооног · {3} бүртгэл',
      'exp.pdfD': 'Гүйцэтгэл, график, цооног бүрийн хүснэгт', 'exp.xlsxD': 'Гүйцэтгэл, цооног × шинжилгээ, бүх бүртгэл', 'exp.csvD': 'Өдөр тутмын бүртгэл мөрөөр',
      'exp.go': 'Татах', 'exp.busy': 'Бэлтгэж байна…', 'exp.done': 'Татаж авлаа ✓', 'exp.err': 'Алдаа: {0}',
      'rep.title': 'Лабораторийн шинжилгээний гүйцэтгэлийн тайлан', 'rep.period': 'Хугацаа', 'rep.made': 'Бэлтгэсэн', 'rep.by': 'Бэлтгэсэн хүн', 'rep.sum': 'Хураангуй',
      'rep.tProg': 'Шинжилгээ бүрийн гүйцэтгэл', 'rep.tMatrix': 'Цооног × шинжилгээ (хийсэн / захиалсан)', 'rep.tDays': 'Өдөр тутмын бүртгэл', 'rep.tDq': 'Өгөгдлийн чанар', 'rep.xMain': 'Хураангуй',
      'rep.cDaily': 'Зураг 1. Өдөр бүр хийсэн шинжилгээ', 'rep.cProg': 'Зураг 2. Ажлын захиалгын гүйцэтгэл', 'rep.more': 'Эхний мөрүүдийг харууллаа, бүтэн жагсаалт: {0} мөр — Excel-ээс үзнэ үү',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}',
      'all': 'Бүгд', 'none': '–', 'type.WTSBH': 'WTSBH', 'type.OBH': 'OBH', 'type.lab': 'Лабын нэмэлт'
    },
    en: {
      docTitle: 'Laboratory · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Laboratory',
      asof: 'Latest entry: {0} · {1} holes · work order {2} samples', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      'exp.btn': 'Download report', cancel: 'Cancel', filters: 'Filters', clear: 'Clear', loading: 'Loading data…', noData: 'No entries in the selected period',
      'tab.overview': 'Overview', 'tab.holes': 'By hole', 'tab.days': 'Daily entries', 'tab.orders': 'Work orders', 'tab.insp': 'Sample register (ETT reply)', 'tab.dq': 'Data quality',
      'wo.k.samples': 'Samples', 'wo.k.samplesSub': '{0} with tests', 'wo.k.tests': 'Tests ordered', 'wo.k.testsSub': '{0} per sample on average',
      'wo.k.done': 'Done (per sheet)', 'wo.k.doneSub': '{0} / {1} · {2} left', 'wo.k.depth': 'Depth', 'wo.k.left': 'Samples left', 'wo.k.leftSub': 'at least one test left',
      'wo.onlyOrd': 'With tests only', 'wo.onlyLeft': 'Remaining only', 'wo.lith': 'Lithology', 'wo.test': 'Test', 'wo.any': 'all', 'wo.search': 'Search sample or lab number',
      'wo.c.sample': 'Sample', 'wo.c.lab': 'Lab no.', 'wo.c.depth': 'Depth, m', 'wo.c.thk': 'Thk', 'wo.c.lith': 'Lith.', 'wo.c.press': 'Pressure', 'wo.c.state': 'Done', 'wo.c.withT': 'With tests', 'wo.total': 'Total',
      'wo.lgO': 'ordered', 'wo.lgD': 'done', 'wo.lgL': 'remaining', 'wo.lgX': 'marked done but not ordered', 'wo.count': '{0} samples', 'wo.more': 'Showing the first {0} rows — narrow the filters (downloads include all)',
      'wo.sum': 'By hole', 'wo.sumSub': 'click a row to select the hole', 'wo.list': 'Sample list', 'wo.src': 'From the work order sheets (All work order.xlsx), updated nightly · the period filter does not apply here',
      'wo.cp': 'Conf.', 'wo.ns': 'Normal', 'wo.dl': 'Download', 'wo.dlX': 'Excel', 'wo.dlC': 'CSV', 'wo.f.hole': 'Hole', 'wo.f.from': 'From, m', 'wo.f.to': 'To, m', 'wo.f.ord': 'Ordered', 'wo.f.done': 'Done',
      'dq.woOdd': 'Marked done but not ordered', 'dq.woOdd.w': 'The right-hand table of the work order marks the test done, but it is not ordered on the left.',
      'si.src': 'Updated 4 times a day (09, 12, 15, 18 h) from Sample_Inspection.xlsx', 'si.at': 'last {0}', 'si.err': 'Could not load the sample register: {0}',
      'si.k.reg': 'Registered samples', 'si.k.regSub': '{0} holes', 'si.k.q': 'Lab questions', 'si.k.qSub': 'Flag = Yes', 'si.k.wait': 'Awaiting reply', 'si.k.waitSub': 'oldest {0} days', 'si.k.waitNone': 'all answered',
      'si.k.done': 'Answered', 'si.k.no': 'Not tested', 'si.k.noSub': 'Testing = No',
      'si.qs': 'Lab questions', 'si.qsSub': 'Replies are saved right away. The latest reply counts.', 'si.st.wait': 'Awaiting reply', 'si.st.done': 'Answered', 'si.st.all': 'All',
      'si.q.tri2': 'Triaxial compressive strength · 2 specimens left', 'si.q.tri1': 'Triaxial compressive strength · 1 specimen left', 'si.q.tri0': 'Triaxial compressive strength not possible', 'si.q.dsh': 'Direct shear strength not possible', 'si.q.other': 'Other',
      'si.search': 'Search sample, lab no., note', 'si.all': 'Select all shown', 'si.selN': '{0} selected', 'si.bulk': 'Reply to selected', 'si.close': 'Close as resolved earlier', 'si.closeSure': 'Click again to confirm ({0})',
      'si.bulkFor': 'One reply for {0} selected questions', 'si.count': '{0} questions', 'si.none': 'No questions awaiting a reply', 'si.noMatch': 'No matching questions', 'si.pick': 'Select {0}',
      'si.b.wait': 'waiting {0} days', 'si.b.done': 'Answered', 'si.b.changed': 'Question changed', 'si.order': 'Order', 'si.noWo': 'Sample not on the work order', 'si.xShort': 'done, not ordered',
      'si.hint': 'The lab already did {0} (not ordered) — this may be resolved.', 'si.ett': 'ETT:', 'si.prev': 'Previous reply:', 'si.nAns': 'answered {0} times',
      'si.d.order': 'Test as ordered', 'si.d.existing': 'Test with remaining specimens', 'si.d.substitute': 'Replace with other tests', 'si.d.skip': 'Do not test', 'si.d.closed': 'Resolved earlier', 'si.d.reopen': 'Reopened',
      'si.dec': 'ETT decision', 'si.tests': 'Replacement tests', 'si.cm': 'Comment', 'si.cmPh': 'Comment (optional)', 'si.save': 'Save reply', 'si.saving': 'Saving…', 'si.change': 'Change reply',
      'si.e.dec': 'Choose a decision', 'si.e.tests': 'Choose the replacement tests', 'si.e.save': 'Could not save: {0}',
      'si.reg': 'Register', 'si.r.all': 'All', 'si.r.no': 'Not tested', 'si.r.q': 'With question', 'si.regSearch': 'Search sample, hole, note',
      'si.c.note': 'Note', 'si.c.test': 'Testing', 'si.c.q': 'Question', 'si.c.dup': 'Duplicate CM', 'si.c.temp': 'Room 1 / 2, °C', 'si.c.who': 'Registered by', 'si.no': 'No',
      'si.c.ph': 'Photo', 'si.r.ph': 'With photo', 'si.k.phSub': '{0} with photo', 'si.phOf': 'Sample photo: {0}', 'si.phField': 'At sampling', 'si.phLab': 'At lab receipt', 'ph.n': '{0}/{1}', 'ph.loading': 'Loading photo…', 'ph.err': 'Photo could not be loaded', 'ph.full': 'Download full size', 'ph.prev': 'Previous', 'ph.next': 'Next', 'ph.close': 'Close',
      'ps.h': 'Update sample photos', 'ps.only': 'visible to admins only', 'ps.sub': 'Reads new and changed photos from each hole\'s «00.Sample Inspection» folder inside the OneDrive «2. Sample Photos» folder on this computer and copies them to the site. Once a day is enough.',
      'ps.go': 'Update photos', 'ps.pick': 'Change folder', 'ps.stop': 'Stop', 'ps.dir': 'Folder: {0}', 'ps.noDir': 'No folder chosen — pick «2. Sample Photos» the first time', 'ps.last': 'last {0}',
      'ps.scan': 'Reading folder… {0} photos', 'ps.cmp': 'Comparing with photos on the site…', 'ps.plan': '{0} photos · {1} new · {2} changed', 'ps.up': 'Uploading {0}/{1} · {2}', 'ps.eta': '≈{0} min left',
      'ps.done': 'Done: {0} new, {1} updated, {2} failed. {3} photos on the site.', 'ps.none': 'No new photos — all {0} photos in the folder are on the site.', 'ps.stopped': 'Stopped: {0}/{1} uploaded. Press again to continue with the rest.',
      'ps.missing': '{0} photos are on the site but not in the folder (not deleted).', 'ps.e.browser': 'This works in desktop Chrome or Edge.', 'ps.e.perm': 'Permission to read the folder was not granted.',
      'ps.e.none': 'No «Sample Inspection» folder found in the chosen folder. Pick «2. Sample Photos».', 'ps.e.fail': 'Error: {0}', 'ps.e.n': '{0} photos failed (they will be retried next time):', 'ps.leave': 'Uploading photos — closing the page stops it.',
      'si.rep': 'Download the reply file (Excel)', 'si.repTxt': 'After replying, download this file and email it to the contractor (Tavan Undes). It holds the ETT decision, replacement tests and comment for each lab question.', 'si.rm.done': 'Answered questions', 'si.rm.doneD': 'Flag = Yes, answered by ETT · {0}', 'si.rm.q': 'All questions', 'si.rm.qD': 'awaiting ones with blank reply columns · {0}', 'si.rm.all': 'Whole register', 'si.rm.allD': 'every Sample Records row + replies · {0}', 'si.xTitle': 'Sample register before testing — ETT replies', 'si.xSub': 'Client: ETT · Contractor: Tavan Undes · Issued {0} · {1} rows', 'si.xSum': 'Summary', 'si.xWait': 'Awaiting reply', 'si.xTotal': 'Total', 'si.xN': 'Count', 'si.f.dec': 'ETT decision', 'si.f.tests': 'Replacement tests', 'si.f.cm': 'ETT comment', 'si.f.by': 'Answered by', 'si.f.at': 'Answered at',
      'dq.siWait': 'Lab questions awaiting ETT reply', 'dq.siWait.w': 'A lab question (Flag = Yes) has had no reply for more than 3 days.',
      'dq.woDiff': 'Sheet vs daily entries', 'dq.woDiff.w': 'The number of done marks on the work order differs from the daily entry total.', 'dq.woDiffV': '{0}: sheet {1}, entries {2}',
      'f.period': 'Period', 'f.month': 'By month', 'f.older': 'Earlier months…', 'f.mTip': '{0}: {1} tests', 'f.from': 'From', 'f.to': 'To', 'f.hole': 'Hole', 'hp.find': 'Find hole…', 'hp.multi': 'Select several', 'hp.allRow': 'All holes', 'hp.noMatch': 'No match', 'hp.lab': 'Lab extra', 'hp.labTip': 'Added at the laboratory', 'f.periodNote': 'The period affects daily counts. Work order progress is always the overall total.',
      'p.30': '30 days', 'p.90': '90 days', 'p.year': 'This year', 'p.all': 'All',
      'b.day': 'Day', 'b.week': 'Week',
      't.prep': 'Sample preparation', 't.mc': 'Moisture content', 't.dens': 'Density', 't.sg': 'Specific gravity', 't.bts': 'Tensile strength (BTS)', 't.ucs': 'Uniaxial compressive strength (UCS)', 't.tri': 'Triaxial compressive strength', 't.dsh': 'Direct shear strength', 't.slk': 'Slake durability', 't.msn': 'Moisture sensitivity',
      'ts.prep': 'Prep', 'ts.mc': 'Moisture', 'ts.dens': 'Density', 'ts.sg': 'SG', 'ts.bts': 'BTS', 'ts.ucs': 'UCS', 'ts.tri': 'Triaxial', 'ts.dsh': 'Shear', 'ts.slk': 'Slake', 'ts.msn': 'M. sensitivity',
      'fam.prep': 'Sample preparation', 'fam.phys': 'Physical (moisture content, density, SG)', 'fam.str': 'Strength (tensile, uniaxial, triaxial, direct shear)', 'fam.dur': 'Durability (slake, moisture sensitivity)',
      'u.n': '', 'u.d': 'days', 'u.w': 'week',
      'k.total': 'Tests done', 'k.totalSub': '{0} entries · {1} days', 'k.week': 'Last 7 days', 'k.weekSub': 'previous 7 days {0}', 'k.cuNote': '{0} catch-up not counted', 'c.cu': 'Catch-up (done earlier)', 'c.cuTip': 'Tests done earlier, entered on this day — not counted in pace or last 7 days',
      'k.prog': 'Work order', 'k.progSub': '{0} / {1} tests done', 'k.left': 'Remaining', 'k.leftSub': 'most: {0}',
      'k.last': 'Latest entry', 'k.lastSub': '{0} · {1}',
      'c.prog': 'Work order progress', 'c.progSub': 'done / ordered · remaining · finish date at the last 4 weeks’ pace',
      'c.daily': 'Tests done per day', 'c.latest': 'Latest entries', 'c.matrix': 'Hole × test', 'c.matrixSub': 'done / ordered · click a row to open the hole',
      'tc.left': '{0} left', 'tc.done': 'Complete', 'tc.pace': '≈ {0} / week · finish ≈ {1}', 'tc.stale': 'Not done in the last {0} days', 'tc.noPlan': 'Not ordered', 'tc.over': '{0} over the order',
      'tc.tip': 'Click to show only this test', 'tc.period': 'In the period: {0}',
      'm.total': 'Total', 'm.noPlan': 'no order', 'm.lab': 'lab extra',
      'mxg.prep': 'Preparation', 'mxg.phys': 'Physical properties', 'mxg.str': 'Strength', 'mxg.dur': 'Durability',
      'mx.sortBy': 'Sort', 'mx.sort.new': 'Last tested', 'mx.sort.wo': 'Schedule order', 'mx.sort.name': 'Name', 'mx.sep': 'Not in the schedule — extra lab work, no work order',
      'mx.sortTip.new': 'Most recently tested hole on top', 'mx.sortTip.wo': 'Same order as the lab schedule (the order holes were added to the work order) — latest hole on top; extra lab holes and holes without a work order are listed separately below', 'mx.sortTip.name': 'By hole name',
      'mx.period': '{0} – {1} · done in this period / ordered', 'mx.inPer': 'in this period', 'mx.all': 'total (all time)',
      'col.hole': 'Hole', 'col.prog': 'Progress', 'col.last': 'Last', 'col.date': 'Date', 'col.name': 'Person', 'col.reg': 'Logged by', 'fg.prep': 'Prep', 'fg.phys': 'Physical', 'fg.str': 'Strength', 'fg.dur': 'Durability', 'tsd.prep': 'Prep', 'tsd.mc': 'Moisture', 'tsd.dens': 'Density', 'tsd.sg': 'SG', 'tsd.bts': 'BTS', 'tsd.ucs': 'UCS', 'tsd.tri': 'Triaxial', 'tsd.dsh': 'Shear', 'tsd.slk': 'Slake', 'tsd.msn': 'M. sensitivity', 'col.note': 'Note', 'col.sum': 'Total', 'col.test': 'Test',
      'col.done': 'Done', 'col.plan': 'Ordered', 'col.left': 'Left', 'col.pct': '%', 'col.pace': 'Per week', 'col.eta': 'Finish ≈', 'col.value': 'Value', 'col.period': 'Period',
      'h.search': 'Find hole', 'h.count': '{0} holes', 'h.pick': 'Pick a hole from the list', 'h.sum': '{0} – {1} · {2} entries · {3} tests', 'h.entries': 'Entries', 'h.samples': '{0} samples in the order',
      'h.noOrder': 'This hole is not in the work order (extra lab tests)', 'h.timeline': 'Tests done by date',
      'd.search': 'Search date, hole, person, note', 'd.count': '{0} entries · {1} tests',
      'dy.holes': 'Hole', 'dy.holesHint': 'select to filter everything', 'dy.kAt': 'as of {0}', 'dy.kIn': 'in this period', 'dy.kAvg': 'Per day (avg)', 'dy.kProg': 'Work order progress', 'dy.kHoles': '{0} holes', 'dy.kHolesTip': 'Holes worked in this period: {0}', 'dy.kNone': 'no entries in this period', 'dy.kAvgSub': 'over {0} working days', 'dy.all': 'All', 'dy.allHoles': 'All holes', 'dy.prog': '{0} — work order progress', 'dy.progSub': 'done / ordered · all time', 'dy.progAt': 'as of {0} · light — earlier, solid — in the selected period', 'dy.perTip': 'In the selected period: +{0} ({1})', 'dy.chart': 'Per day, by test', 'dy.chartHint': 'click a bar to highlight that day · click the legend to hide a test', 'dy.sum': 'Totals by hole', 'dy.sumSub': 'in the period · click a row to select the hole', 'dy.days': 'Days', 'dy.noPlan': 'not ordered', 'dy.dayOn': 'Rows of {0} highlighted', 'dy.clear': 'Clear',
      'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found',
      'dq.over': 'More done than ordered', 'dq.over.w': 'The total done for the hole and test exceeds the work order. The entry may be wrong or the order incomplete.',
      'dq.dup': 'Duplicate entry', 'dq.dup.w': 'Same date, hole and counts entered again — inflates the totals.',
      'dq.noOrder': 'Hole not in the work order', 'dq.noOrder.w': 'Tests entered for a hole that is not in the work order (extra lab work or a name error).',
      'dq.future': 'Date in the future', 'dq.future.w': 'Testing date is after today.',
      'dq.empty': 'Empty entry', 'dq.empty.w': 'No test count entered.',
      'dq.noName': 'Entry without person', 'dq.noName.w': 'The person who entered it is missing.',
      'dq.stale': 'Stalled test', 'dq.stale.w': 'Remaining work but nothing done in the last 30 days.',
      'exp.title': 'Download report', 'exp.fmt': 'Format', 'exp.scope': 'Scope: {0} – {1} · {2} holes · {3} entries',
      'exp.pdfD': 'Progress, chart, per-hole table', 'exp.xlsxD': 'Progress, hole × test, every entry', 'exp.csvD': 'One row per daily entry',
      'exp.go': 'Download', 'exp.busy': 'Preparing…', 'exp.done': 'Downloaded ✓', 'exp.err': 'Error: {0}',
      'rep.title': 'Laboratory testing progress report', 'rep.period': 'Period', 'rep.made': 'Prepared', 'rep.by': 'Prepared by', 'rep.sum': 'Summary',
      'rep.tProg': 'Progress per test', 'rep.tMatrix': 'Hole × test (done / ordered)', 'rep.tDays': 'Daily entries', 'rep.tDq': 'Data quality', 'rep.xMain': 'Summary',
      'rep.cDaily': 'Figure 1. Tests done per day', 'rep.cProg': 'Figure 2. Work order progress', 'rep.more': 'First rows shown; full list of {0} rows is in the Excel file',
      'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}',
      'all': 'All', 'none': '–', 'type.WTSBH': 'WTSBH', 'type.OBH': 'OBH', 'type.lab': 'Lab extra'
    }
  };

  Object.assign(I18N.mn, {
      "tab.sum": "Нэгдсэн хүснэгт",
      "tab.rel": "Статистик",
      "rl.sub": "Лабораторийн шинжилгээний үр дүн · бүс, давхарга, литологи, гүнээр",
      "qx.sub": "Давтан турших (DUP) дээжүүд · 26.07.24-ний зөвлөмжийн дагуу",
      "rl.sheet": "Хураангуй хүснэгт",
      "rl.wait": "Хураангуй хүснэгтийг ачаалж байна…",
      "sm.err": "Нэгдсэн хүснэгт ачаалагдсангүй: {0}",
      "sm.wait": "Нэгдсэн хүснэгтийг ачаалж байна…",
      "sm.none": "Нэгдсэн хүснэгт хоосон байна — өдөр бүрийн автомат шинэчлэлт хараахан ажиллаагүй байна.",
      "sm.k.samples": "Шинжилсэн дээж",
      "sm.k.samplesSub": "{0} цооног",
      "sm.k.recs": "Туршилтын бичлэг",
      "sm.k.recsSub": "{0} төрлийн туршилт",
      "sm.k.qc": "QC шалгасан",
      "sm.k.qcSub": "{0} бичлэг хүлээгдэж буй",
      "sm.k.last": "Сүүлийн туршилт",
      "sm.k.file": "шинэчлэгдсэн {0}",
      "sm.all": "Бүгд",
      "sm.srcAll": "Дээж бүрийн туршилтын гол үзүүлэлт нэг мөрөнд · давхар туршилтын дундаж (дээд тоо нь давхардлын тоо) · дээж дээр дарвал паспорт нээгдэнэ",
      "sm.src": "Summary Sheet_all.xlsx · «{0}» хуудас · өдөр бүр шөнө шинэчлэгдэнэ · дээж дээр дарвал паспорт нээгдэнэ",
      "sm.byTest": "Туршилт бүрээр",
      "sm.byTestSub": "мөр дээр дарвал тухайн туршилтыг нээнэ",
      "sm.matrix": "Цооног × туршилт",
      "sm.matrixSub": "бичлэгийн тоо · нүд дээр дарвал шүүнэ",
      "sm.c.test": "Туршилт",
      "sm.c.recs": "Бичлэг",
      "sm.c.samples": "Дээж",
      "sm.c.median": "Медиан",
      "sm.c.last": "Сүүлд",
      "sm.c.lab": "Лаб №",
      "sm.c.depth": "Гүн, м",
      "sm.c.lith": "Литологи",
      "sm.c.mean": "Дундаж",
      "sm.c.spread": "Тархалт",
      "sm.c.tdate": "Туршсан огноо",
      "sm.c.tested": "Туршсан",
      "sm.c.checked": "Шалгасан",
      "sm.c.check": "Шалгалт",
      "sm.c.share": "Тэнцсэн",
      "sm.listAll": "Дээжийн нэгдсэн хүснэгт",
      "sm.nSamples": "{0} дээж",
      "sm.nRecs": "{0} бичлэг",
      "sm.meanOf": "{0} туршилтын дундаж",
      "sm.more": "Дараагийн {0} мөр (нийт {1})",
      "sm.check": "Шалгалт",
      "sm.byLith": "{0} — литологиор",
      "sm.loadingCols": "Багануудыг ачаалж байна…",
      "sm.noNum": "Тоон үзүүлэлт алга",
      "sm.allLith": "Бүх литологи",
      "sm.boxNote": "Хайрцаг: 25–75%, зураас: медиан, шугам: min–max. Мөр дээр дарвал тухайн литологиор шүүнэ.",
      "sm.depth": "Гүнээр",
      "sm.param": "Үзүүлэлт",
      "sm.log": "Лог",
      "sm.noDepth": "Гүний мэдээлэлтэй тоон утга алга",
      "sm.depthAx": "Гүн, м",
      "sm.nPts": "{0} цэг",
      "sm.clipNote": "▶ — хэмжээсээс давсан утга",
      "sm.listTest": "{0} — үр дүнгийн жагсаалт",
      "sm.qcWait": "Хүлээгдэж буй",
      "sm.notTested": "туршаагүй",
      "sm.search": "Дээж, лаб №, литологи, ажилтнаар хайх",
      "sm.t.prep": "Дээж бэлтгэл",
      "sm.t.dens": "Нягт",
      "sm.t.mc": "Чийгийн агууламж",
      "sm.t.sg": "Хувийн жин",
      "sm.t.bts": "Суналтын бат бөх",
      "sm.t.ucs": "Нэг тэнхлэгийн шахалтын бат бөх",
      "sm.t.tri": "Гурван тэнхлэгийн шахалтын бат бөх",
      "sm.t.dsh": "Шилжилтийн бат бөх",
      "sm.t.slk": "Усанд задрах тэсвэр",
      "sm.t.msn": "Чийгэнд мэдрэмтгий байдал",
      "sm.ts.prep": "Бэлтгэл",
      "sm.ts.dens": "Нягт",
      "sm.ts.mc": "Чийг",
      "sm.ts.sg": "Хувийн жин",
      "sm.ts.bts": "Суналт б.б.",
      "sm.ts.ucs": "Нэг тэнх. б.б.",
      "sm.ts.tri": "Гурван тэнх. б.б.",
      "sm.ts.dsh": "Шилжилт б.б.",
      "sm.ts.slk": "У. задрах тэсвэр",
      "sm.ts.msn": "Ч. мэдрэмтгий",
      "sm.chk.Par_check": "Параллель",
      "sm.chk.Flat_check": "Хавтгай",
      "sm.chk.Perp_check": "Перпендикуляр",
      "sm.chk.Straight_check": "Шулуун",
      "sm.chk.Overall_check": "Нийт",
      "sm.lith.SS": "Элсэн чулуу",
      "sm.lith.ST": "Алевролит",
      "sm.lith.MS": "Аргиллит",
      "sm.lith.CG": "Конгломерат",
      "sm.lith.CO": "Нүүрс",
      "sm.lith.GV": "Хайрга",
      "sm.lith.TF": "Туф",
      "sm.lith.AND": "Андезит",
      "sm.filters": "Шүүлтүүр",
      "sm.period": "Хугацаа",
      "sm.p30": "30 хоног",
      "sm.p90": "90 хоног",
      "sm.pyear": "Энэ он",
      "sm.pall": "Бүгд",
      "sm.clear": "Цэвэрлэх",
      "sm.week": "Туршилтын явц · долоо хоногоор",
      "sm.weekSub": "бичлэг",
      "sm.notes": "Анхаарах зүйл",
      "sm.notesSub": "автомат",
      "sm.hmHint": "→ Хажуу тийш гүйлгэж бүх туршилтыг харна",
      "sm.tblHint": "→ Хажуу тийш гүйлгэж бүх туршилтыг харна",
      "sm.card": "▦ Карт",
      "sm.table": "☰ Хүснэгт",
      "sm.fAll": "Бүгд",
      "sm.fQc": "QC хүлээгдэж буй",
      "sm.fGap": "Дутуу туршилттай",
      "sm.daysAgo": "{0} хоногийн өмнө",
      "sm.today": "өнөөдөр",
      "sm.vs7": "сүүлийн 7 хоногт (өмнөх 7: {0})",
      "sm.holesN": "{0} цооног · 7 хоногоор",
      "sm.pendingN": "{0} бичлэг хүлээгдэж буй",
      "sm.cov": "Хамрах хүрээ",
      "sm.qcLbl": "QC шалгасан",
      "sm.qRange": "Q1–Q3",
      "sm.passLine": "Overall PASS {0}",
      "sm.noteHole": "QC хүлээгдэж буй хамгийн олон",
      "sm.noteQc": "QC шалгалт хамгийн бага туршилт",
      "sm.noteCov": "Хамрах хүрээ бага туршилт",
      "sm.note30": "Сүүлийн 30 хоногийн явц",
      "sm.noteDate": "Огноогүй бичлэг",
      "sm.noteDateSub": "{0} бичлэг — долоо хоногийн графикт ороогүй",
      "sm.noteNext": "дараагийнх: {0} ({1})",
      "sm.prev30": "өмнөх 30 хоног: {0}",
      "sm.rangeNote": "утга бүрийн доорх зураас = тухайн туршилтын хэмжээс доторх байрлал",
      "sm.hmScale": "бага — олон · цооног бичлэгийн тоогоор эрэмбэлсэн",
      "sm.fam.prep": "Бэлтгэл",
      "sm.fam.phys": "Физик шинж чанар",
      "sm.fam.str": "Бат бөх",
      "sm.fam.dur": "Тэсвэртэй байдал",
      "sm.month": "{0}-р сар",
      "sm.updated": "Summary Sheet_all.xlsx · өдөр бүр шөнө автоматаар шинэчлэгдэнэ · сүүлд шинэчлэгдсэн {0}",
      "sm.recsWord": "бичлэг",
      "sm.samplesWord": "дээж"
  });
  Object.assign(I18N.en, {
      "tab.sum": "Summary sheet",
      "tab.rel": "Statistics",
      "rl.sub": "Laboratory test results · by zone, seam, lithology and depth",
      "qx.sub": "Samples to re-test on a duplicate (DUP) · per the 26.07.24 recommendation",
      "rl.sheet": "Summary table",
      "rl.wait": "Loading the summary table…",
      "sm.err": "The summary sheet did not load: {0}",
      "sm.wait": "Loading the summary sheet…",
      "sm.none": "The summary sheet is empty — the daily update has not run yet.",
      "sm.k.samples": "Samples tested",
      "sm.k.samplesSub": "{0} holes",
      "sm.k.recs": "Test records",
      "sm.k.recsSub": "{0} test types",
      "sm.k.qc": "QC checked",
      "sm.k.qcSub": "{0} records pending",
      "sm.k.last": "Latest test",
      "sm.k.file": "updated {0}",
      "sm.all": "All",
      "sm.srcAll": "Key result of every test per sample in one row · duplicates are averaged (superscript = count) · click a sample for its passport",
      "sm.src": "Summary Sheet_all.xlsx · «{0}» sheet · updated nightly · click a sample for its passport",
      "sm.byTest": "By test",
      "sm.byTestSub": "click a row to open the test",
      "sm.matrix": "Hole × test",
      "sm.matrixSub": "record counts · click a cell to filter",
      "sm.c.test": "Test",
      "sm.c.recs": "Records",
      "sm.c.samples": "Samples",
      "sm.c.median": "Median",
      "sm.c.last": "Latest",
      "sm.c.lab": "Lab no.",
      "sm.c.depth": "Depth, m",
      "sm.c.lith": "Lithology",
      "sm.c.mean": "Mean",
      "sm.c.spread": "Spread",
      "sm.c.tdate": "Test date",
      "sm.c.tested": "Tested by",
      "sm.c.checked": "Checked by",
      "sm.c.check": "Check",
      "sm.c.share": "Pass rate",
      "sm.listAll": "Unified sample table",
      "sm.nSamples": "{0} samples",
      "sm.nRecs": "{0} records",
      "sm.meanOf": "mean of {0} tests",
      "sm.more": "Next {0} rows (of {1})",
      "sm.check": "Check",
      "sm.byLith": "{0} — by lithology",
      "sm.loadingCols": "Loading the columns…",
      "sm.noNum": "No numeric values",
      "sm.allLith": "All lithologies",
      "sm.boxNote": "Box: 25–75%, bar: median, line: min–max. Click a row to filter by lithology.",
      "sm.depth": "By depth",
      "sm.param": "Parameter",
      "sm.log": "Log",
      "sm.noDepth": "No numeric values with depth",
      "sm.depthAx": "Depth, m",
      "sm.nPts": "{0} points",
      "sm.clipNote": "▶ — beyond the axis",
      "sm.listTest": "{0} — results",
      "sm.qcWait": "Pending",
      "sm.notTested": "not tested",
      "sm.search": "Search sample, lab no., lithology, staff",
      "sm.t.prep": "Sample preparation",
      "sm.t.dens": "Density",
      "sm.t.mc": "Moisture content",
      "sm.t.sg": "Specific gravity",
      "sm.t.bts": "Tensile strength (BTS)",
      "sm.t.ucs": "Uniaxial compressive strength (UCS)",
      "sm.t.tri": "Triaxial compressive strength",
      "sm.t.dsh": "Direct shear strength",
      "sm.t.slk": "Slake durability",
      "sm.t.msn": "Moisture sensitivity",
      "sm.ts.prep": "Prep",
      "sm.ts.dens": "Density",
      "sm.ts.mc": "Moisture",
      "sm.ts.sg": "SG",
      "sm.ts.bts": "BTS",
      "sm.ts.ucs": "UCS",
      "sm.ts.tri": "Triaxial",
      "sm.ts.dsh": "Shear",
      "sm.ts.slk": "Slake",
      "sm.ts.msn": "M. sensitivity",
      "sm.chk.Par_check": "Parallelism",
      "sm.chk.Flat_check": "Flatness",
      "sm.chk.Perp_check": "Perpendicularity",
      "sm.chk.Straight_check": "Straightness",
      "sm.chk.Overall_check": "Overall",
      "sm.lith.SS": "Sandstone",
      "sm.lith.ST": "Siltstone",
      "sm.lith.MS": "Mudstone",
      "sm.lith.CG": "Conglomerate",
      "sm.lith.CO": "Coal",
      "sm.lith.GV": "Gravel",
      "sm.lith.TF": "Tuff",
      "sm.lith.AND": "Andesite",
      "sm.filters": "Filters",
      "sm.period": "Period",
      "sm.p30": "30 days",
      "sm.p90": "90 days",
      "sm.pyear": "This year",
      "sm.pall": "All",
      "sm.clear": "Clear",
      "sm.week": "Testing pace · by week",
      "sm.weekSub": "records",
      "sm.notes": "Watch items",
      "sm.notesSub": "automatic",
      "sm.hmHint": "→ Scroll sideways to see every test",
      "sm.tblHint": "→ Scroll sideways to see every test",
      "sm.card": "▦ Cards",
      "sm.table": "☰ Table",
      "sm.fAll": "All",
      "sm.fQc": "QC pending",
      "sm.fGap": "Missing tests",
      "sm.daysAgo": "{0} days ago",
      "sm.today": "today",
      "sm.vs7": "in the last 7 days (previous 7: {0})",
      "sm.holesN": "{0} holes · by week",
      "sm.pendingN": "{0} records pending",
      "sm.cov": "Coverage",
      "sm.qcLbl": "QC checked",
      "sm.qRange": "Q1–Q3",
      "sm.passLine": "Overall PASS {0}",
      "sm.noteHole": "Most QC-pending records",
      "sm.noteQc": "Lowest QC %",
      "sm.noteCov": "Lowest coverage",
      "sm.note30": "Last 30 days vs the 30 before",
      "sm.noteDate": "Records with no date",
      "sm.noteDateSub": "{0} records — left out of the weekly chart",
      "sm.noteNext": "next: {0} ({1})",
      "sm.prev30": "previous 30 days: {0}",
      "sm.rangeNote": "the bar under each value is its place in that test’s range",
      "sm.hmScale": "few — many · holes sorted by record count",
      "sm.fam.prep": "Prep",
      "sm.fam.phys": "Physical",
      "sm.fam.str": "Strength",
      "sm.fam.dur": "Durability",
      "sm.month": "{0}",
      "sm.updated": "Summary Sheet_all.xlsx · updated automatically each night · last update {0}",
      "sm.recsWord": "records",
      "sm.samplesWord": "samples"
  });
  Object.assign(I18N.mn, {
    'tab.qa': 'Боловсруулалтын хяналт', 'tab.pdf': 'Тайлан (PDF)', 'tab.left': 'Үлдсэн дээж', 'tab.qcx': 'Чанарын хяналт QC/QA', 'qx.wait': 'Шинжилгээний үр дүнг ачаалж байна…', 'qa.err': 'QC/QA жагсаалт ачаалагдсангүй: {0}', 'qa.wait': 'QC/QA жагсаалтыг ачаалж байна…',
    'qa.src': 'Зөвхөн мэдээлэл: QC Checker-ийн тайлангуудаас (сарын QA-1, QC ажиллалт, бие даасан шалгалт) уншсан алдаа. Сонгосон хугацаанд туршсан огноогоор (огноогүй бол илэрсэн огноогоор) харуулна, сард нэг удаа шинэчлэгдэнэ', 'qa.built': 'файл {0}',
    'qa.k.total': 'Илэрсэн алдаа', 'qa.k.totalSub': '{0}', 'qa.k.samples': 'Дээж', 'qa.k.samplesSub': '{0} цооногт', 'qa.per.all': 'бүх хугацаанд', 'qa.byMonth': 'Сараар', 'qa.monthSub': 'дарвал тэр сарыг сонгоно', 'qa.c.total': 'Нийт', 'qa.c.samples': 'Дээж', 'qa.c.dates': 'Огноо', 'qa.c.date': 'Огноо', 'qa.found': '(илэрсэн)',
    'qa.k.sevSub.N': 'үр дүнд нөлөөлөх', 'qa.k.sevSub.E': 'засах ёстой', 'qa.k.sevSub.W': 'шалгах',
    'qa.sev.N': 'Ноцтой', 'qa.sev.E': 'Алдаа', 'qa.sev.W': 'Анхаарах',
    'qa.st.open': 'Нээлттэй', 'qa.st.fixed': 'Засагдсан', 'qa.st.all': 'Бүгд', 'qa.st1.open': 'Нээлттэй', 'qa.st1.fixed': 'Засагдсан',
    'qa.kind.all': 'Бүх шалгалт', 'qa.kind.QA1': 'Сарын QA-1', 'qa.kind.QC': 'QC Checker', 'qa.kind.IQA': 'Бие даасан шалгалт',
    'qa.f.st': 'Төлөв', 'qa.f.kind': 'Шалгалт', 'qa.f.sev': 'Хүндрэл', 'qa.f.hole': 'Цооног', 'qa.f.test': 'Туршилт', 'qa.f.et': 'Алдаа', 'qa.reset': 'Шүүлтүүр цэвэрлэх',
    'qa.byTest': 'Туршилтаар', 'qa.byType': 'Хамгийн их давтагдсан алдаа', 'qa.barSub': 'мөр дээр дарвал шүүнэ', 'qa.tipOn': 'Дарвал энэгээр шүүнэ', 'qa.tipOff': 'Дарвал шүүлтүүрийг арилгана',
    'qa.holes': 'Цооногоор', 'qa.holesSub': 'мөр дээр дарвал тэр цооногийг сонгоно', 'qa.c.open': 'Нээлттэй', 'qa.c.fixed': 'Засагдсан', 'qa.c.fixedPct': 'Засагдсан %', 'qa.c.lastSeen': 'Сүүлд илэрсэн',
    'qa.list': 'Алдааны төрөл ба гүйцэтгэгчийн засвар', 'qa.introH': 'Лабораторийн боловсруулалтын хяналт', 'qa.intro': 'Гүйцэтгэгч лаборатори туршилтын үр дүнг Excel-д боловсруулахад гарсан алдааг бид цооног дуусахад болон сар бүр шалгаж илрүүлсэн. Илэрсэн алдааг гүйцэтгэгчид мэдэгдэж, гүйцэтгэгч бүгдийг зассан. Энэ хуудас ямар алдаа хэр их гарсан, хэрхэн хянаж засуулсныг харуулна.', 'qa.s1': '1. Илрүүлсэн', 'qa.s1d': 'QC Checker, сарын QA-1', 'qa.s2': '2. Мэдэгдсэн', 'qa.s2d': 'гүйцэтгэгчид тайлангаар', 'qa.s2v': 'сар бүр', 'qa.s3': '3. Гүйцэтгэгч зассан', 'qa.s3d': 'Excel-ийн өгөгдлийг', 'qa.s4': '4. Дахин шалгасан', 'qa.s4d': 'дараагийн сарын QA-1-ээр', 'qa.s4v': 'баталгаажсан', 'qa.k.fixed': 'Засагдсан', 'qa.k.fixedSub': 'гүйцэтгэгч зассан', 'qa.c.type': 'Алдааны төрөл', 'qa.c.n': 'Тоо', 'qa.c.what': 'Юу буруу байсан', 'qa.c.how': 'Хэрхэн зассан', 'qa.c.st': 'Төлөв', 'qa.fixedGen': 'Гүйцэтгэгч Excel-ийн утгыг зөв болгож зассан', 'qa.dlAll': 'Бүрэн жагсаалт', 'qa.typeSub': 'мөр дээр дарвал тэр алдаагаар шүүнэ', 'qa.count': '{0} алдаа', 'qa.search': 'Дээж, алдаа, ажилтнаар хайх', 'qa.more': 'Эхний {0} мөрийг харууллаа. Бүгдийг Excel-ээр татна уу.',
    'qa.c.sev': 'Хүндрэл', 'qa.c.sample': 'Дээж', 'qa.c.test': 'Туршилт', 'qa.c.err': 'Алдаа', 'qa.c.val': 'Excel утга', 'qa.c.fix': 'Юу хийх', 'qa.c.where': 'Байршил', 'qa.c.who': 'Гүйцэтгэсэн', 'qa.c.state': 'Төлөв',
    'qa.expect': 'Байх ёстой:', 'qa.fixHow': 'Засах арга:', 'qa.checked': 'Хянасан:', 'qa.row': '{0}-р мөр', 'qa.seenTip': 'Анх {0} · сүүлд {1} · {2} удаа илэрсэн',
    'qa.x.lab': 'Лабын дугаар', 'qa.x.date': 'Туршсан огноо', 'qa.x.col': 'Багана', 'qa.x.code': 'Код', 'qa.x.descr': 'Тайлбар', 'qa.x.file': 'Excel файл', 'qa.x.cell': 'Нүд / мөр', 'qa.x.tested': 'Гүйцэтгэсэн',
    'qa.x.kind': 'Шалгалтын төрөл', 'qa.x.src': 'Эх тайлан', 'qa.x.first': 'Анх илэрсэн', 'qa.x.last': 'Сүүлд илэрсэн', 'qa.x.n': 'Удаа',
    'qa.t.daily': 'Өдрийн тайлан', 'qa.t.other': 'Бусад'
  });
  Object.assign(I18N.en, {
    'tab.qa': 'Processing control', 'tab.pdf': 'Reports (PDF)', 'tab.left': 'Remaining samples', 'tab.qcx': 'Quality control QC/QA', 'qx.wait': 'Loading the test results…', 'qa.err': 'QC/QA list did not load: {0}', 'qa.wait': 'Loading the QC/QA list…',
    'qa.src': 'Information only: errors read from the QC Checker reports (monthly QA-1, QC runs, independent checks), shown by test date in the selected period (detection date when no test date), updated monthly', 'qa.built': 'file {0}',
    'qa.k.total': 'Errors detected', 'qa.k.totalSub': '{0}', 'qa.k.samples': 'Samples', 'qa.k.samplesSub': 'in {0} holes', 'qa.per.all': 'all time', 'qa.byMonth': 'By month', 'qa.monthSub': 'click to select the month', 'qa.c.total': 'Total', 'qa.c.samples': 'Samples', 'qa.c.dates': 'Dates', 'qa.c.date': 'Date', 'qa.found': '(detected)',
    'qa.k.sevSub.N': 'affects results', 'qa.k.sevSub.E': 'must be fixed', 'qa.k.sevSub.W': 'to check',
    'qa.sev.N': 'Critical', 'qa.sev.E': 'Error', 'qa.sev.W': 'Warning',
    'qa.st.open': 'Open', 'qa.st.fixed': 'Fixed', 'qa.st.all': 'All', 'qa.st1.open': 'Open', 'qa.st1.fixed': 'Fixed',
    'qa.kind.all': 'All checks', 'qa.kind.QA1': 'Monthly QA-1', 'qa.kind.QC': 'QC Checker', 'qa.kind.IQA': 'Independent check',
    'qa.f.st': 'Status', 'qa.f.kind': 'Check', 'qa.f.sev': 'Severity', 'qa.f.hole': 'Hole', 'qa.f.test': 'Test', 'qa.f.et': 'Error', 'qa.reset': 'Clear filters',
    'qa.byTest': 'By test', 'qa.byType': 'Most frequent errors', 'qa.barSub': 'click a row to filter', 'qa.tipOn': 'Click to filter by this', 'qa.tipOff': 'Click to clear the filter',
    'qa.holes': 'By hole', 'qa.holesSub': 'click a row to select the hole', 'qa.c.open': 'Open', 'qa.c.fixed': 'Fixed', 'qa.c.fixedPct': 'Fixed %', 'qa.c.lastSeen': 'Last seen',
    'qa.list': 'Error types and the contractor’s corrections', 'qa.introH': 'Lab data processing control', 'qa.intro': 'We checked the contractor lab’s Excel processing of test results when each hole was completed and every month. Each error found was reported to the contractor, and the contractor corrected all of them. This page shows which errors occurred, how often, and how they were controlled and corrected.', 'qa.s1': '1. Detected', 'qa.s1d': 'QC Checker, monthly QA-1', 'qa.s2': '2. Reported', 'qa.s2d': 'to the contractor in reports', 'qa.s2v': 'monthly', 'qa.s3': '3. Corrected by contractor', 'qa.s3d': 'in the Excel data', 'qa.s4': '4. Re-checked', 'qa.s4d': 'in the next monthly QA-1', 'qa.s4v': 'confirmed', 'qa.k.fixed': 'Corrected', 'qa.k.fixedSub': 'by the contractor', 'qa.c.type': 'Error type', 'qa.c.n': 'Count', 'qa.c.what': 'What was wrong', 'qa.c.how': 'How it was corrected', 'qa.c.st': 'Status', 'qa.fixedGen': 'The contractor corrected the Excel value', 'qa.dlAll': 'Full list', 'qa.typeSub': 'click a row to filter by that error', 'qa.count': '{0} errors', 'qa.search': 'Search sample, error, staff', 'qa.more': 'Showing the first {0} rows. Download Excel for all.',
    'qa.c.sev': 'Severity', 'qa.c.sample': 'Sample', 'qa.c.test': 'Test', 'qa.c.err': 'Error', 'qa.c.val': 'Excel value', 'qa.c.fix': 'What to do', 'qa.c.where': 'Location', 'qa.c.who': 'Tested by', 'qa.c.state': 'Status',
    'qa.expect': 'Should be:', 'qa.fixHow': 'How to fix:', 'qa.checked': 'Checked:', 'qa.row': 'row {0}', 'qa.seenTip': 'First {0} · last {1} · seen {2} times',
    'qa.x.lab': 'Lab ID', 'qa.x.date': 'Test date', 'qa.x.col': 'Column', 'qa.x.code': 'Code', 'qa.x.descr': 'Description', 'qa.x.file': 'Excel file', 'qa.x.cell': 'Cell / row', 'qa.x.tested': 'Tested by',
    'qa.x.kind': 'Check type', 'qa.x.src': 'Source report', 'qa.x.first': 'First seen', 'qa.x.last': 'Last seen', 'qa.x.n': 'Times',
    'qa.t.daily': 'Daily report', 'qa.t.other': 'Other'
  });
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dr_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dr_' + k, JSON.stringify(v)); } catch (e) { /* хаалттай */ } }
  };
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  function t(k, ...a) {
    const L = I18N[LANG], v = (k in L) ? L[k] : (k in I18N.mn ? I18N.mn[k] : k);
    return typeof v === 'string' ? v.replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : '')) : v;
  }

  /* ---------------- Туслах ---------------- */
  const fmt = (v, d = 1) => (v == null || !isFinite(v)) ? '–' : Number(v).toLocaleString('en-US', { maximumFractionDigits: d });
  const fmtI = (v) => fmt(v, 0);
  const pctN = (a, b) => (b ? (a >= b ? 100 : Math.min(99, Math.floor(a / b * 100))) : null);   // бүрэн биш бол 100% гэж харуулахгүй
  const pctF = (a, b) => { const p = pctN(a, b); return p == null ? '–' : p + '%'; };
  const perQ = (bef, cum, plan) => { const d = pctN(cum, plan) - pctN(bef, plan); return cum > bef && d < 1 ? '<1%' : d + '%'; };   // харуулсан хоёр хувийн зөрүү
  const ubIso = (ms) => new Date(ms + CONFIG.tzOffsetH * 3600e3).toISOString().slice(0, 16);
  const ubDate = (ms) => ubIso(ms).slice(0, 10);
  const ubNow = () => ubIso(Date.now()).slice(11, 16);
  const toMs = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const addDays = (s, n) => new Date(toMs(s) + n * DAY).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
  const weekStart = (s) => addDays(s, -((new Date(toMs(s)).getUTCDay() + 6) % 7));
  const nextMonth = (s) => { let y = +s.slice(0, 4), m = +s.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } return y + '-' + String(m).padStart(2, '0') + '-01'; };
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(s, style) {
    if (!s) return '–';
    const y = s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (LANG === 'en') return style === 'short' ? d + ' ' + MONTHS_EN[m - 1] : d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
    return style === 'short' ? s.slice(5, 10) : s.slice(0, 10);
  }
  function el(tag, attrs, parent, text) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) { if (attrs[k] == null) continue; if (k === 'class') e.className = attrs[k]; else if (k === 'style') e.style.cssText = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function S(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function nice(lo, hi, n) {
    n = n || 5; if (hi - lo < 1e-9) { hi = lo + 1; }
    const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    const a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step, ticks = [];
    for (let v = a; v <= b + 1e-9; v += step) ticks.push(+v.toFixed(6));
    return { lo: a, hi: b, ticks, step };
  }
  function colPath(x, y, w, h, r) { if (h <= 0) return ''; r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; }
  const num = (v) => (v == null || v === '' || !isFinite(+v)) ? null : +v;
  const uniq = (a) => [...new Set(a)];
  const sumT = (o) => TK.reduce((a, k) => a + (o[k] || 0), 0);
  const zero = () => Object.fromEntries(TK.map((k) => [k, 0]));
  const tip = () => $('tip');
  function tipShow(x, y, build) {
    const T = tip(); T.innerHTML = ''; build(T); T.style.display = 'block';
    const pad = 14, w = T.offsetWidth, h = T.offsetHeight;
    let left = x + pad, top = y + pad;
    if (left + w > innerWidth - 8) left = x - w - pad;
    if (top + h > innerHeight - 8) top = y - h - pad;
    T.style.left = Math.max(4, left) + 'px'; T.style.top = Math.max(4, top) + 'px';
  }
  function tipHide() { tip().style.display = 'none'; }
  function tipHead(T, text) { el('div', { class: 'th' }, T, text); }
  function tipRow(T, color, value, label) { const r = el('div', { class: 'tr' }, T); const k = el('span', { class: 'k box' }, r); k.style.background = color || 'transparent'; el('b', null, r, value); el('span', null, r, label); }
  function tipSep(T) { el('div', { class: 'sepl' }, T); }
  function bindTip(node, build) {
    node.addEventListener('pointermove', (e) => tipShow(e.clientX, e.clientY, build));
    node.addEventListener('pointerleave', tipHide);
    node.addEventListener('focus', () => { const b = node.getBoundingClientRect(); tipShow(b.right, b.top, build); });
    node.addEventListener('blur', tipHide);
  }
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map((x) => String(x).trim().toUpperCase().replace(/-/g, '_')));
  const normHole = (s) => String(s || '').trim().replace(/\s+/g, ' ');
  const typeOf = (h) => { const m = /^(WTSBH|OBH)_/i.exec(h || ''); return m && !LAB_ONLY.has(h.toUpperCase()) ? m[1].toUpperCase() : 'lab'; };
  const TYPES = ['WTSBH', 'OBH', 'lab'];

  /* ---------------- Төлөв ---------------- */
  let API = null, USER = '', ROWS = [], WO = [], WO_DONE = false, PLAN = new Map(), SAMPLES = new Map(), HOLES = [], DONE = new Map(), LASTD = new Map(), DATA_MIN = null, DATA_MAX = null, LAST = 0;
  let FROWS = [], FHOLES = [];
  const F = { preset: 'all', from: null, to: null, exHole: new Set(), test: null };
  let TAB = 'days', SELH = null, BIN = store.get('lp_bin', 'auto');
  // «Тойм» хүснэгтийн эрэмбэ: wo = лабын хуваарийн дараалал (анхдагч; ажлын захиалгад сүүлд орсон нь эхэнд), new = сүүлд туршсан огноо шинээс, name = цооногийн төрөл/нэрээр
  let MXSORT = ['new', 'wo', 'name'].includes(store.get('lp_mxsort', 'wo')) ? store.get('lp_mxsort', 'wo') : 'wo';
  // Ажлын захиалгад цооног орсон дараалал (захиалгын хүснэгтийн мөрийн дарааллаар; 0 = хамгийн эхэнд захиалсан)
  let WOSEQ = new Map();
  let DSEL = '', DDAY = null; const DHIDE = new Set();   // Өдөр тутмын бүртгэл: сонгосон цооног, тодруулсан өдөр, нуусан шинжилгээ
  const SS = { hq: '', dq: '' };

  /* ---------------- Өгөгдөл ---------------- */
  // Ажлын захиалга: дээж бүрт тухайн шинжилгээний талбар хоосон биш бол захиалсан гэж тооцно
  // Нөхөж оруулсан (catch-up) мөр: өмнө хийсэн үр дүнг оруулсан өдрийн огноогоор бүртгэсэн — нийт дүнд орно, хурд/7 хоног/графикт тусад нь
  const isCatchUp = (note) => /нөхөж|catch[\s-]?up/i.test(note || '');
  const ordered = (v) => v != null && String(v).trim() !== '' && String(v).trim() !== '0';
  function ingest(drRows, woRows) {
    PLAN = new Map(); SAMPLES = new Map(); WOSEQ = new Map();
    woRows.forEach((r) => {
      const a = r.attributes || r, h = normHole(a.Hole_ID); if (!h) return;
      if (!PLAN.has(h)) { PLAN.set(h, zero()); SAMPLES.set(h, 0); }
      if (!WOSEQ.has(h)) WOSEQ.set(h, WOSEQ.size);
      const p = PLAN.get(h); SAMPLES.set(h, SAMPLES.get(h) + 1);
      TESTS.forEach((x) => { if (ordered(a[x.wo])) p[x.k]++; });
    });
    // Захиалгын хуудасны мөр бүр (дээж): захиалсан ба «хийгдсэн» (Done_*) тэмдэг
    WO_DONE = woRows.some((r) => { const a = r.attributes || r; return Object.prototype.hasOwnProperty.call(a, 'Done_Prep'); });
    WO = woRows.map((r) => {
      const a = r.attributes || r, h = normHole(a.Hole_ID); if (!h) return null;
      const o = {}, d = {}; let no = 0;
      TESTS.forEach((x) => { o[x.k] = ordered(a[x.wo]); d[x.k] = ordered(a['Done_' + x.wo]); if (o[x.k]) no++; });
      const str = (v) => (v == null ? '' : String(v).trim());
      return { hole: h, sid: str(a.Sample_ID), lab: str(a.Lab_ID), from: num(a.From_), to: num(a.To_), thk: num(a.Thk), lith: str(a.Lithology), cp: str(a.Conf_pre), ns: str(a.Normal_stress), o, d, no };
    }).filter(Boolean).sort((p, q) => p.hole.localeCompare(q.hole) || (p.from == null ? 1e9 : p.from) - (q.from == null ? 1e9 : q.from) || p.sid.localeCompare(q.sid));
    ROWS = drRows.map((r) => {
      const a = r.attributes || r;
      let date = a.Testing_Date; if (typeof date === 'number') date = ubDate(date); date = date ? String(date).slice(0, 10) : null;
      const c = {}; TESTS.forEach((x) => { const v = num(a[x.dr]); c[x.k] = v != null && v > 0 ? v : 0; });
      const note = String(a['Note__Нэмэлт_тэмдэглэгээ_'] || a.Note || '').trim();
      return { oid: a.FID != null ? a.FID : a.OBJECTID, date, hole: normHole(a.DRILLHOLE_ID) || '?', name: String(a.Name || '').trim(), c, n: sumT(c), note, cu: isCatchUp(note) };
    }).filter((r) => r.date).sort((a, b) => a.date.localeCompare(b.date) || a.oid - b.oid);
    // давхардал: ижил огноо, цооног, тоо
    const seen = new Map();
    ROWS.forEach((r) => { const k = r.date + '|' + r.hole + '|' + TK.map((x) => r.c[x]).join(','); r.dup = seen.has(k) && r.n > 0 ? seen.get(k) : null; if (!seen.has(k)) seen.set(k, r); });
    // Цооног бүрийн нийт хийсэн (бүх хугацаа)
    DONE = new Map(); LASTD = new Map();
    ROWS.forEach((r) => { if (!DONE.has(r.hole)) DONE.set(r.hole, zero()); const d = DONE.get(r.hole); TK.forEach((k) => { d[k] += r.c[k]; if (r.c[k] && !r.cu) { const lk = r.hole + '|' + k; if (!LASTD.has(lk) || LASTD.get(lk) < r.date) LASTD.set(lk, r.date); } }); });
    HOLES = uniq([...PLAN.keys(), ...DONE.keys()]).sort((a, b) => TYPES.indexOf(typeOf(a)) - TYPES.indexOf(typeOf(b)) || a.localeCompare(b));
    DATA_MIN = ROWS.length ? ROWS[0].date : null; DATA_MAX = ROWS.length ? ROWS[ROWS.length - 1].date : null;
    const today = ubDate(Date.now()); if (!DATA_MAX || DATA_MAX < today) DATA_MAX = today;
    LAST = Date.now(); DQ_CACHE = null;
  }
  async function queryAll(url, oidField) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, { where: '1=1', outFields: '*', orderByFields: oidField, resultOffset: off, resultRecordCount: 2000, returnGeometry: false });
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || []; all = all.concat(feats);
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  async function loadData(isRefresh) {
    const main = $('main'); if (isRefresh) main.classList.add('busy');
    $('refreshBtn').disabled = true;
    try {
      const soft = (p) => p.catch((e) => ({ err: (e && e.message) || String(e) }));
      const [dr, wo, si, er] = await Promise.all([queryAll(CONFIG.daily, 'FID'), queryAll(CONFIG.order, 'ObjectId'), soft(queryAll(CONFIG.insp, 'OBJECTID')), soft(queryAll(CONFIG.resp, 'OBJECTID'))]);
      ingest(dr, wo);
      SI_ERR = si.err || er.err || ''; ingestSI(si.err ? [] : si); ingestResp(er.err ? [] : er);
      if (API.info) API.info(CONFIG.insp).then((d) => { const ei = (d && d.editingInfo) || {}; SI_AT = ei.dataLastEditDate || ei.lastEditDate || null; if (TAB === 'insp') renderInsp(); }).catch(() => {});
      if (!F.from || F.preset !== 'custom') setPreset(F.preset === 'custom' ? 'all' : F.preset);
      showError(''); $('loading').style.display = 'none';
      if (isRefresh && QA_ST === 'ok') QA_ST = 'idle';
      if (isRefresh) PH_STALE = true;
      if (isRefresh && SM.st !== 'load') SM.st = 'idle';
      renderFilters(); update(); deepGo();
      if (ADMIN && WANT_DQ) setTab('dq', true);
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
  function showError(msg) { const b = $('errbox'); b.textContent = msg || ''; b.style.display = msg ? 'block' : 'none'; if (msg) $('loading').style.display = 'none'; }

  /* ---------------- Тооцоо ---------------- */
  // Шинжилгээ бүрийн гүйцэтгэл (сонгосон цооногуудаар, бүх хугацаа), хурд, дуусах огноо
  function progress(holes) {
    const end = ubDate(Date.now()), p0 = addDays(end, -(CONFIG.paceDays - 1));
    const hs = new Set(holes);
    return TESTS.map((x) => {
      let plan = 0, done = 0, doneP = 0, over = 0, last = null, recent = 0;
      holes.forEach((h) => { const p = PLAN.get(h), d = DONE.get(h); const pv = p ? p[x.k] : 0, dv = d ? d[x.k] : 0; if (pv) { plan += pv; done += Math.min(dv, pv); doneP += dv; if (dv > pv) over += dv - pv; } const l = LASTD.get(h + '|' + x.k); if (l && (!last || l > last)) last = l; });
      ROWS.forEach((r) => { if (hs.has(r.hole) && !r.dup && !r.cu && r.date >= p0 && r.date <= end && PLAN.has(r.hole)) recent += r.c[x.k]; });
      const left = Math.max(0, plan - done), perWeek = recent / (CONFIG.paceDays / 7);
      const eta = left > 0 && perWeek > 0 ? addDays(end, Math.ceil(left / perWeek * 7)) : null;
      const stale = left > 0 && (!last || dayDiff(last, end) > CONFIG.staleDays);
      const inPeriod = FROWS.filter((r) => hs.has(r.hole) && !r.dup).reduce((a, r) => a + r.c[x.k], 0);
      return { k: x.k, fam: x.fam, plan, done, over, left, perWeek, eta, last, stale, inPeriod, extra: holes.filter((h) => !PLAN.has(h)).reduce((a, h) => a + ((DONE.get(h) || {})[x.k] || 0), 0) };
    });
  }
  function holeRow(h) {
    const p = PLAN.get(h) || null, d = DONE.get(h) || zero(), rows = ROWS.filter((r) => r.hole === h && !r.dup);
    const pl = p ? sumT(p) : 0, dn = p ? TK.reduce((a, k) => a + Math.min(d[k], p[k]), 0) : sumT(d);
    return { id: h, type: typeOf(h), plan: p, done: d, pl, dn, rows, first: rows.length ? rows[0].date : null, last: rows.length ? rows[rows.length - 1].date : null, samples: SAMPLES.get(h) || 0 };
  }

  /* ---------------- Шүүлтүүр ---------------- */
  function setPreset(p) {
    F.preset = p;
    const end = DATA_MAX || ubDate(Date.now());
    if (/^m:\d{4}-\d{2}$/.test(p)) { const ym = p.slice(2), last = addDays(nextMonth(ym + '-01'), -1); F.from = ym + '-01'; F.to = last < end ? last : end; }
    else if (p === 'all') { F.from = DATA_MIN || end; F.to = end; }
    else if (p === 'year') { F.from = end.slice(0, 4) + '-01-01'; F.to = end; }
    else { F.from = addDays(end, -(+p - 1)); F.to = end; }
    if (DATA_MIN && F.from < DATA_MIN) F.from = DATA_MIN;
  }
  // Сараар: сүүлийн 4 сар товчоор (одоогийн сар үргэлж), түүнээс өмнөх бүртгэлтэй сарууд жагсаалтаар
  const MONTHS_MN = (m) => (+m) + '-р сар';
  function monthLabel(ym, withYear) {
    const y = ym.slice(0, 4), m = +ym.slice(5, 7);
    if (LANG === 'en') return MONTHS_EN[m - 1] + (withYear ? ' ' + y : '');
    return (withYear ? y + ' · ' : '') + MONTHS_MN(m);
  }
  function monthList() {
    const now = ubDate(Date.now()).slice(0, 7), first = (DATA_MIN || ubDate(Date.now())).slice(0, 7), out = [];
    const hs = new Set(HOLES.filter((h) => !F.exHole.has(h))), cnt = new Map();
    ROWS.forEach((r) => { if (!r.dup && hs.has(r.hole)) { const k = r.date.slice(0, 7); cnt.set(k, (cnt.get(k) || 0) + r.n); } });
    for (let ym = first, g = 0; ym <= now && g < 240; ym = nextMonth(ym + '-01').slice(0, 7), g++) out.push({ ym, n: cnt.get(ym) || 0 });
    return { now, list: out };
  }
  function renderMonths() {
    const box = $('months'), sel = $('mOlder'); if (!box || !sel) return;
    const { now, list } = monthList(), yr = now.slice(0, 4), recent = list.slice(-4), older = list.slice(0, -4).filter((x) => x.n > 0).reverse();
    box.innerHTML = '';
    recent.forEach((x) => {
      const b = el('button', { type: 'button', 'data-m': x.ym, 'aria-pressed': String(F.preset === 'm:' + x.ym), title: t('f.mTip', monthLabel(x.ym, true), fmtI(x.n)) }, box, monthLabel(x.ym, x.ym.slice(0, 4) !== yr));
      el('small', null, b, fmtI(x.n));
    });
    sel.innerHTML = '';
    el('option', { value: '' }, sel, t('f.older'));
    older.forEach((x) => { const o = el('option', { value: x.ym }, sel, monthLabel(x.ym, x.ym.slice(0, 4) !== yr) + ' · ' + fmtI(x.n)); if (F.preset === 'm:' + x.ym) o.selected = true; });
    sel.style.display = older.length ? '' : 'none';
    sel.classList.toggle('on', older.some((x) => F.preset === 'm:' + x.ym));
  }
  function compute() {
    FHOLES = HOLES.filter((h) => !F.exHole.has(h));
    const hs = new Set(FHOLES);
    FROWS = ROWS.filter((r) => r.date >= F.from && r.date <= F.to && hs.has(r.hole));
  }
  function chkRow(box, label, count, checked, onChange, tag) {
    const lab = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    const sp = el('span', null, lab, label); if (tag) el('span', { class: 'tag' }, sp, tag);
    el('span', { class: 'meta' }, lab, count);
  }
  function renderFilters() {
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    $('dFrom').min = $('dTo').min = DATA_MIN || ''; $('dFrom').max = $('dTo').max = DATA_MAX || '';
    renderHolePick();
  }
  /* Цооног сонгох: дарвал зөвхөн тэр цооног; «Олноор сонгох» асаалттай бол нэмж/хасна.
     Хайлтад тохирохгүй мөрийг нуудаг (устгахгүй) — хураасан үеийн «2 / 14» тоо зөв гарна. */
  let HMULTI = !!store.get('lp_hmulti', false), HQ = '';
  const hpVis = () => { const q = HQ.trim().toLowerCase(); return q ? HOLES.filter((h) => h.toLowerCase().includes(q)) : HOLES.slice(); };
  function hpSet(fn) { fn(); renderHolePick(); update(); }
  function hpClick(h) {
    hpSet(() => {
      if (!HMULTI) { F.exHole = new Set(HOLES.filter((x) => x !== h)); return; }
      if (!F.exHole.size) { F.exHole = new Set(HOLES.filter((x) => x !== h)); return; }
      if (F.exHole.has(h)) F.exHole.delete(h); else F.exHole.add(h);
      if (F.exHole.size >= HOLES.length) F.exHole.clear();
    });
  }
  function hpRow(box, cls, label, meta, color, tag, onClick) {
    const r = el('div', { class: 'hrow' + cls, role: 'button', tabindex: '0', title: label }, box);
    return { r, fin() {
      el('span', { class: 'nm' }, r, label);
      if (tag) { const g = el('span', { class: 'hplab' }, r.lastChild, '· ' + tag); bindTip(g, (T) => el('div', null, T, t('hp.labTip'))); }
      if (color) el('span', { class: 'dot', style: 'background:' + color }, r);
      el('span', { class: 'meta' }, r, meta);
      r.addEventListener('click', onClick);
      r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } });
    } };
  }
  function renderHolePick() {
    const box = $('holeList'); if (!box) return;
    const st = box.scrollTop, all = !F.exHole.size;
    box.innerHTML = ''; box.classList.toggle('multi', HMULTI);
    const mt = $('hpMulti'); if (mt) mt.setAttribute('aria-checked', String(HMULTI));
    const none = F.exHole.size >= HOLES.length;
    const a = hpRow(box, ' hall' + (all ? ' on' : ''), t('hp.allRow'), fmtI(HOLES.length), null, null, () => hpSet(() => { if (HMULTI && all) HOLES.forEach((h) => F.exHole.add(h)); else F.exHole.clear(); }));
    el('span', { class: 'fcb' + (all ? ' on' : none ? '' : ' mid'), 'aria-hidden': 'true' }, a.r);
    a.fin();
    const vis = hpVis(), vs = new Set(vis);
    let prevLab = true;
    HOLES.forEach((h) => {
      const r = holeRow(h), sel = !F.exHole.has(h), p = r.pl ? pctN(r.dn, r.pl) : null, lab = r.type === 'lab';
      if (lab && !prevLab) el('div', { class: 'hpsep' }, box); prevLab = lab;
      const color = lab ? null : p == null ? '#b8c0c7' : p >= 100 ? '#1f9e74' : p >= 50 ? '#2a7fd4' : '#e07b24';
      const o = hpRow(box, (sel && !all ? ' on' : '') + (vs.has(h) ? '' : ' hhide') + (lab ? ' hlab' : ''), h, r.pl ? pctF(r.dn, r.pl) : fmtI(r.dn), color, lab ? t('hp.lab') : null, () => hpClick(h));
      const cb = el('input', { type: 'checkbox', tabindex: '-1', 'aria-hidden': 'true' }, o.r); cb.checked = sel;
      o.fin();
    });
    if (!vis.length) el('div', { class: 'hpnone' }, box, t('hp.noMatch'));
    box.scrollTop = st;
  }
  function hpInit() {
    const f = $('hpFind'), m = $('hpMulti'); if (!f) return;
    f.addEventListener('input', () => { HQ = f.value; renderHolePick(); });
    m.addEventListener('click', () => { HMULTI = !HMULTI; store.set('lp_hmulti', HMULTI); renderHolePick(); });
  }
  function update() {
    compute();
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    renderMonths();
    const lr = ROWS[ROWS.length - 1], ns = [...SAMPLES.values()].reduce((a, b) => a + b, 0);
    $('asof').textContent = lr ? t('asof', fmtDate(lr.date), fmtI(HOLES.length), fmtI(ns)) : '';
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    renderTab();
  }

  /* ---------------- Табууд ---------------- */
  // «Цооногоор» (holes) таб 2026-12-14-нд хасагдсан — #holes / ?tab=holes нь «Өдөр тутмын бүртгэл» рүү очно
  const TABS = ['days', 'overview', 'orders', 'insp', 'qa', 'qcx', 'sum', 'rel', 'pdf', 'left', 'dq'];
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    if (ADMIN && WANT_DQ && ROWS.length) { setTab('dq'); return; }
    if (!ADMIN && TAB === 'dq') setTab('days');
    DQ_CACHE = null; if (ROWS.length || TAB === 'pdf') renderTab();
  }
  function setTab(name, noHash) {
    if (!TABS.includes(name)) name = 'days';
    if (name === 'dq' && !ADMIN) { WANT_DQ = true; name = 'days'; noHash = true; } else WANT_DQ = false;
    TAB = name;
    document.body.classList.toggle('is-sum', name === 'sum' || name === 'rel' || name === 'qcx' || name === 'pdf' || name === 'left');
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.id === 't-' + name)));
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.id === 'p-' + name));
    if (!noHash) history.replaceState(null, '', '#' + name);
    tipHide(); renderTab();
  }
  function renderTab() {
    if (!ROWS.length && !PLAN.size && TAB !== 'sum' && TAB !== 'rel' && TAB !== 'qcx' && TAB !== 'pdf') return;
    if (TAB === 'overview') renderOverview();
    else if (TAB === 'holes') renderHoles();
    else if (TAB === 'days') renderDays();
    else if (TAB === 'orders') renderOrders();
    else if (TAB === 'insp') renderInsp();
    else if (TAB === 'qa') renderQA();
    else if (TAB === 'sum') renderSum();
    else if (TAB === 'rel') renderRel();
    else if (TAB === 'qcx') renderQcx();
    else if (TAB === 'pdf') renderPdf();
    else if (TAB === 'left') renderLeft();
    else if (TAB === 'dq') renderDQ();
  }
  // Цооногийн холбоос (бусад хэрэгсэл, хүснэгтийн мөр): «Өдөр тутмын бүртгэл»-ийг тухайн цооногоор шүүж нээнэ
  function openHole(id) { SELH = id; if (F.exHole.has(id)) { F.exHole.delete(id); renderFilters(); compute(); } DSEL = id; DDAY = null; setTab('days'); }
  function deepGo() { const d = window.ETT && window.ETT.takeDeepLink && window.ETT.takeDeepLink(); if (d && d.hole && HOLES.includes(d.hole)) openHole(d.hole); }

  /* ---------------- Графикууд ---------------- */
  const tx = (svg, x, y, s, o) => S('text', Object.assign({ x, y, 'font-size': 11, fill: '#5b6670', 'font-family': FONT_SVG }, o || {}), svg, s);
  const head = (svg, W, H, o) => { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title, { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); if (o.sub) tx(svg, W - 16, 24, o.sub, { 'text-anchor': 'end' }); };
  // Гүйцэтгэлийн цагираг
  function ring(p, size, color) {
    const r = size / 2 - 5, c = 2 * Math.PI * r, svg = S('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, 'aria-hidden': 'true' });
    S('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: '#eef1f4', 'stroke-width': 7 }, svg);
    if (p != null && p > 0) S('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-linecap': p >= 100 ? 'butt' : 'round', 'stroke-dasharray': (c * Math.min(1, p / 100)).toFixed(1) + ' ' + c.toFixed(1), transform: `rotate(-90 ${size / 2} ${size / 2})` }, svg);
    tx(svg, size / 2, size / 2 + 4.5, p == null ? '–' : p + '%', { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#191919' });
    return svg;
  }
  // Хоёр өнгөтэй цагираг: цайвар = өмнө нь хийсэн, тод = сонгосон хугацаанд хийсэн
  function ring2(pb, pm, label, size, color) {
    const r = size / 2 - 5, c = 2 * Math.PI * r, svg = S('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, 'aria-hidden': 'true' });
    const cx = size / 2, rot = `rotate(-90 ${cx} ${cx})`, fa = Math.min(1, Math.max(0, pb / 100)), fb = Math.min(1 - fa, Math.max(0, pm / 100));
    S('circle', { cx, cy: cx, r, fill: 'none', stroke: '#eef1f4', 'stroke-width': 7 }, svg);
    if (fa > 0) S('circle', { cx, cy: cx, r, fill: 'none', stroke: color, 'stroke-opacity': 0.32, 'stroke-width': 7, 'stroke-dasharray': (c * fa).toFixed(1) + ' ' + c.toFixed(1), transform: rot }, svg);
    if (fb > 0) S('circle', { cx, cy: cx, r, fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-dasharray': Math.max(1, c * fb).toFixed(1) + ' ' + c.toFixed(1), 'stroke-dashoffset': (-c * fa).toFixed(1), transform: rot }, svg);
    tx(svg, cx, cx + 4.5, label == null ? '–' : label + '%', { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#191919' });
    return svg;
  }
  // Сонгосон хугацааны эцэс дэх гүйцэтгэл: өмнө нь + хугацаанд (цооног бүрээр захиалгаар хязгаарлана)
  function periodProgress(holes) {
    const hs = new Set(holes), whole = (!DATA_MIN || F.from <= DATA_MIN) && F.to >= ubDate(Date.now()), acc = new Map();
    ROWS.forEach((r) => { if (r.dup || !hs.has(r.hole) || r.date > F.to) return; if (!acc.has(r.hole)) acc.set(r.hole, { b: zero(), p: zero() }); const x = acc.get(r.hole), tg = r.date < F.from ? x.b : x.p; TK.forEach((k) => { tg[k] += r.c[k]; }); });
    return TK.map((k) => {
      let plan = 0, bef = 0, cum = 0, extra = 0;
      holes.forEach((h) => { const pv = (PLAN.get(h) || {})[k] || 0, x = acc.get(h), b = x ? x.b[k] : 0, p = x ? x.p[k] : 0; if (pv) { plan += pv; bef += Math.min(pv, b); cum += Math.min(pv, b + p); } else extra += b + p; });
      return { k, plan, bef, cum, per: cum - bef, extra, whole };
    });
  }
  // Өдөр / 7 хоног бүрийн хийсэн шинжилгээ: бүлгээр давхарласан багана
  function binOf(from, to) { return BIN === 'auto' ? (dayDiff(from, to) > 120 ? 'week' : 'day') : BIN; }
  function dailyChart(rows, o) {
    const W = o.W, exp = !!o.exp, H = o.H || 300, m = { l: 44, r: 12, t: exp ? 52 : 14, b: 34 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const bin = o.bin, keyOf = (d) => (bin === 'week' ? weekStart(d) : d);
    const a = keyOf(o.from), b = keyOf(o.to), step = bin === 'week' ? 7 : 1, n = Math.max(1, dayDiff(a, b) / step + 1);
    const by = new Map(); rows.forEach((r) => { if (r.dup) return; const k = keyOf(r.date); if (!by.has(k)) by.set(k, { c: zero(), cu: zero(), rows: [] }); const x = by.get(k); TK.forEach((t2) => { x[r.cu ? 'cu' : 'c'][t2] += r.c[t2]; }); x.rows.push(r); });
    const keys = F.test ? [F.test] : TK;
    const famSum = (c) => { const o2 = {}; FAMS.forEach((f) => { o2[f] = 0; }); keys.forEach((k) => { o2[famOf(k)] += c[k]; }); return o2; };
    const mx = Math.max(1, ...[...by.values()].map((v) => keys.reduce((s, k) => s + v.c[k] + v.cu[k], 0))), ny = nice(0, mx, 4);
    const x = (k) => m.l + (dayDiff(a, k) / step + 0.5) / n * pw, bw = Math.max(1.5, Math.min(26, pw / n - (n > 60 ? 1 : 3))), y = (v) => m.t + ph - v / ny.hi * ph;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.daily') });
    if (exp) head(svg, W, H, o);
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    let mo = a.slice(0, 7) + '-01'; if (mo < a) mo = nextMonth(mo); let lastX = -1e9;
    for (let g = 0; g < 40 && mo <= b; g++, mo = nextMonth(mo)) { const xx = x(mo); if (xx - lastX > 44) { tx(svg, xx, H - 12, LANG === 'en' ? MONTHS_EN[+mo.slice(5, 7) - 1] : mo.slice(0, 7), { 'font-size': 10.5 }); lastX = xx; } S('line', { x1: xx, x2: xx, y1: m.t + ph, y2: m.t + ph + 5, stroke: '#c2c2c2' }, svg); }
    [...by.entries()].forEach(([k, v]) => {
      const fs = famSum(v.c), tot = FAMS.reduce((s, f) => s + fs[f], 0), cuN = keys.reduce((s, kk) => s + v.cu[kk], 0); if (!tot && !cuN) return;
      const g = S('g', { tabindex: exp ? null : 0 }, svg); let acc = 0;
      FAMS.forEach((f) => { if (!fs[f]) return; const y0 = y(acc + fs[f]), y1 = y(acc); S('rect', { x: x(k) - bw / 2, y: y0, width: bw, height: Math.max(0.8, y1 - y0 - (acc ? 1 : 0)), fill: FAM_C[f] }, g); acc += fs[f]; });
      if (cuN) { const y0 = y(acc + cuN), y1 = y(acc), hh = Math.max(0.8, y1 - y0 - (acc ? 1 : 0)); S('rect', { x: x(k) - bw / 2 + 0.5, y: y0 + 0.5, width: Math.max(0.5, bw - 1), height: Math.max(0.5, hh - 1), fill: CU_FILL, stroke: CU_EDGE, 'stroke-width': 1, 'stroke-dasharray': '3 2' }, g); }
      if (!exp) {
        S('rect', { x: x(k) - Math.max(bw, 6) / 2, y: m.t, width: Math.max(bw, 6), height: ph, fill: 'transparent' }, g);
        bindTip(g, (T) => { tipHead(T, (bin === 'week' ? fmtDate(k) + ' – ' + fmtDate(addDays(k, 6)) : fmtDate(k)) + ' · ' + fmtI(tot + cuN)); keys.forEach((tk) => { if (v.c[tk]) tipRow(T, FAM_C[famOf(tk)], fmtI(v.c[tk]), t('t.' + tk)); }); if (cuN) { tipSep(T); keys.forEach((tk) => { if (v.cu[tk]) tipRow(T, CU_FILL, fmtI(v.cu[tk]), t('t.' + tk) + ' · ' + t('c.cu')); }); el('div', { style: 'font-size:11.5px;max-width:240px' }, T, t('c.cuTip')); } tipSep(T); el('div', { style: 'font-size:11.5px' }, T, uniq(v.rows.map((r) => r.hole)).join(', ')); });
      }
    });
    if (exp) { let lx = m.l; FAMS.forEach((f) => { S('rect', { x: lx, y: 34, width: 11, height: 11, rx: 2, fill: FAM_C[f] }, svg); const l = t('fam.' + f).split(' (')[0]; tx(svg, lx + 15, 44, l, { fill: '#191919' }); lx += 30 + l.length * 6.6; });
      if (rows.some((r) => r.cu && !r.dup)) { S('rect', { x: lx + 0.5, y: 34.5, width: 10, height: 10, rx: 2, fill: CU_FILL, stroke: CU_EDGE, 'stroke-dasharray': '3 2' }, svg); tx(svg, lx + 15, 44, t('c.cu'), { fill: '#191919' }); } }
    return svg;
  }
  // Тайланд: шинжилгээ бүрийн гүйцэтгэлийн хэвтээ багана
  function progChart(P, o) {
    const W = o.W, rowH = 30, lw = 190, rw = 150, top = 52, H = top + P.length * rowH + 14, pw = W - lw - rw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title });
    head(svg, W, H, o);
    P.forEach((p, i) => {
      const yy = top + i * rowH, pc = pctN(p.done, p.plan) || 0;
      tx(svg, lw - 10, yy + 19, t('t.' + p.k), { 'text-anchor': 'end', fill: '#191919', 'font-size': 12.5 });
      S('rect', { x: lw, y: yy + 7, width: pw, height: 16, rx: 8, fill: '#eef1f4' }, svg);
      if (pc > 0) S('rect', { x: lw, y: yy + 7, width: Math.max(8, pw * pc / 100), height: 16, rx: 8, fill: FAM_C[p.fam] }, svg);
      tx(svg, lw + pw + 10, yy + 19, fmtI(p.done) + ' / ' + fmtI(p.plan) + '  ·  ' + pctF(p.done, p.plan), { fill: '#191919', 'font-size': 12, 'font-weight': 600 });
    });
    return svg;
  }

  /* ---------------- 1. Тойм ---------------- */
  function kpi(box, label, value, unit, lines, cls) {
    const c = el('div', { class: 'card kpi' + (cls ? ' ' + cls : '') }, box);
    el('div', { class: 'lbl' }, c, label);
    const v = el('div', { class: 'val' }, c, value); if (unit) el('small', null, v, unit);
    (lines || []).forEach((l) => { if (l instanceof Node) { const d = el('div', { class: 'sub2' }, c); d.appendChild(l); } else el('div', { class: 'sub2' }, c, l); });
    return c;
  }
  function renderOverview() {
    renderMatrix();
    // «Цооног × шинжилгээ» эхэнд. Доорх KPI, цагираг, өдрийн график, сүүлийн бүртгэл (#ovMore) нуугдсан бол зурахгүй
    const more = $('ovMore'); if (more && more.hidden) return;
    const box = $('kpis'); box.innerHTML = '';
    const P = progress(FHOLES), rows = FROWS.filter((r) => !r.dup);
    const keys = F.test ? [F.test] : TK, sumK = (rs) => rs.reduce((a, r) => a + keys.reduce((s, k) => s + r.c[k], 0), 0);
    const end = ubDate(Date.now()), w1 = sumK(ROWS.filter((r) => !r.dup && !r.cu && FHOLES.includes(r.hole) && r.date > addDays(end, -7))), w0 = sumK(ROWS.filter((r) => !r.dup && !r.cu && FHOLES.includes(r.hole) && r.date > addDays(end, -14) && r.date <= addDays(end, -7)));
    const wcu = sumK(ROWS.filter((r) => !r.dup && r.cu && FHOLES.includes(r.hole) && r.date > addDays(end, -7)));
    const pl = P.filter((p) => keys.includes(p.k)).reduce((a, p) => a + p.plan, 0), dn = P.filter((p) => keys.includes(p.k)).reduce((a, p) => a + p.done, 0);
    const lr = FROWS[FROWS.length - 1];
    kpi(box, t('k.total') + (F.test ? ' · ' + t('ts.' + F.test) : ''), fmtI(sumK(rows)), '', [t('k.totalSub', fmtI(rows.length), fmtI(uniq(rows.map((r) => r.date)).length))]);
    const wl = el('span'); const d = w1 - w0; if (w0 || w1) { const s = el('span', { class: d >= 0 ? 'up' : 'dn' }, wl, (d >= 0 ? '▲ ' : '▼ ') + fmtI(Math.abs(d))); s.setAttribute('aria-label', d >= 0 ? '+' : '−'); wl.appendChild(document.createTextNode(' · ' + t('k.weekSub', fmtI(w0)))); }
    kpi(box, t('k.week'), fmtI(w1), '', wcu ? [wl, t('k.cuNote', fmtI(wcu))] : [wl]);
    kpi(box, t('k.prog'), pctF(dn, pl), '', [t('k.progSub', fmtI(dn), fmtI(pl))], 'hero');
    const big = P.filter((p) => keys.includes(p.k)).sort((a, b) => b.left - a.left)[0];
    kpi(box, t('k.left'), fmtI(pl - dn), '', big && big.left ? [t('k.leftSub', t('t.' + big.k) + ' ' + fmtI(big.left))] : []);
    kpi(box, t('k.last'), lr ? fmtDate(lr.date, 'short') : '–', '', lr ? [lr.date.slice(0, 4) + ' · ' + t('k.lastSub', lr.hole, lr.name || '–')] : []);
    renderTestGrid(P);
    renderDaily(rows);
    renderLatest();
  }
  function renderTestGrid(P) {
    const g = $('testGrid'); g.innerHTML = '';
    P.forEach((p) => {
      const b = el('button', { type: 'button', class: 'tc', 'aria-pressed': String(F.test === p.k), title: t('tc.tip') }, g);
      const pc = pctN(p.done, p.plan);
      b.appendChild(ring(pc, 62, pc >= 100 ? DONE_C : FAM_C[p.fam]));
      const tb = el('div', null, b);
      const nm = el('div', { class: 'tn' }, tb); el('span', { class: 'fam', style: 'background:' + FAM_C[p.fam] }, nm); nm.appendChild(document.createTextNode(t('t.' + p.k)));
      const v = el('div', { class: 'tv' }, tb, fmtI(p.done)); el('small', null, v, ' / ' + (p.plan ? fmtI(p.plan) : '–'));
      if (!p.plan) el('div', { class: 'ts' }, tb, t('tc.noPlan'));
      else if (!p.left) el('div', { class: 'ts' }, tb, t('tc.done'));
      else {
        el('div', { class: 'ts' }, tb, t('tc.left', fmtI(p.left)));
        if (p.stale) el('div', { class: 'ts warn' }, tb, t('tc.stale', CONFIG.staleDays));
        else if (p.eta) el('div', { class: 'ts' }, tb, t('tc.pace', fmtI(Math.round(p.perWeek)), fmtDate(p.eta)));
      }
      b.addEventListener('click', () => { F.test = F.test === p.k ? null : p.k; renderOverview(); });
      bindTip(b, (T) => { tipHead(T, t('t.' + p.k)); tipRow(T, FAM_C[p.fam], fmtI(p.done) + ' / ' + fmtI(p.plan), t('col.done') + ' / ' + t('col.plan').toLowerCase()); tipRow(T, null, fmtI(p.inPeriod), t('tc.period', '').replace(/: $/, '')); if (p.over) tipRow(T, OVER_C, '+' + fmtI(p.over), t('dq.over')); if (p.extra) tipRow(T, null, fmtI(p.extra), t('m.noPlan')); if (p.last) tipRow(T, null, fmtDate(p.last), t('col.last').toLowerCase()); tipSep(T); el('div', { style: 'font-size:11.5px' }, T, t('tc.tip')); });
    });
  }
  function renderDaily(rows) {
    const lg = $('famLegend'); lg.innerHTML = '';
    const keys = F.test ? [F.test] : TK, fams = uniq(keys.map(famOf));
    fams.forEach((f) => { const s = el('span', { class: 'lgs' }, lg); el('i', { style: 'background:' + FAM_C[f] }, s); el('span', null, s, F.test ? t('t.' + F.test) : t('fam.' + f)); });
    if (rows.some((r) => r.cu && keys.some((k) => r.c[k]))) { const s = el('span', { class: 'lgs', title: t('c.cuTip') }, lg); el('i', { class: 'cu' }, s); el('span', null, s, t('c.cu')); }
    const bin = binOf(F.from, F.to);
    document.querySelectorAll('#binSeg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.b === bin)));
    $('dailySub').textContent = fmtDate(F.from) + ' – ' + fmtDate(F.to);
    const c = $('dailyChart'); c.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, c, t('noData')); return; }
    c.appendChild(dailyChart(rows, { W: Math.max(360, c.clientWidth || 700), from: F.from, to: F.to, bin }));
  }
  function chipsOf(box, c) { const ch = el('div', { class: 'chips' }, box); TK.forEach((k) => { if (!c[k]) return; const s = el('span', { class: 'chip' }, ch, t('ts.' + k)); el('b', null, s, fmtI(c[k])); }); }
  function renderLatest() {
    const box = $('latest'); box.innerHTML = '';
    const rs = FROWS.filter((r) => !r.dup).slice(-6).reverse();
    if (!rs.length) { el('div', { class: 'empty' }, box, t('noData')); return; }
    rs.forEach((r) => {
      const d = el('div', { class: 'li' }, box), h = el('div', { class: 'h1' }, d);
      const b = el('button', { type: 'button', class: 'linkbtn' }, h); el('b', null, b, r.hole); b.addEventListener('click', () => openHole(r.hole));
      el('span', null, h, fmtDate(r.date) + ' · ' + (r.name || '–') + ' · ' + fmtI(r.n));
      chipsOf(d, r.c);
      if (r.note) el('div', { class: 'note' }, d, r.note);
    });
  }
  // fam өгвөл шинжилгээний бүлгийн өнгөөр (Нэгдсэн хүснэгтийн табтай ижил): цайвар дэвсгэр, хувиараа өнгөт зурвас, дууссан бол бүтэн өнгө + цагаан бичиг
  function cell(td, dn, pl, fam) {
    const c = el('div', { class: 'cell' }, td);
    if (!pl && !dn) { c.classList.add('na'); el('span', null, c, '·'); return c; }
    const pc = pl ? Math.min(100, dn / pl * 100) : 100, fc = fam && pl ? FAM_C[fam] : null;
    if (fc) { c.classList.add('fam'); c.style.setProperty('--fc', fc); if (dn >= pl) c.classList.add('full'); }
    el('i', { style: `width:${pc}%;background:${fc ? 'var(--fc)' : !pl ? '#dfe5ea' : dn >= pl ? '#bfe3cc' : PART_C}` }, c);
    el('span', null, c, pl ? fmtI(dn) + '/' + fmtI(pl) : fmtI(dn));
    if (pl && dn >= pl) c.classList.add('done'); if (pl && dn > pl) c.classList.add('over');
    return c;
  }
  function renderMatrix() {
    const box = $('matrix'); box.innerHTML = '';
    // Эрэмбэ: хуваарийн дараалал (анхдагч) · сүүлд туршсан · нэрээр
    const bar = $('mxBar');
    if (bar) {
      bar.innerHTML = ''; el('span', { class: 'lb' }, bar, t('mx.sortBy'));
      const sg = el('div', { class: 'seg2', role: 'group', 'aria-label': t('mx.sortBy') }, bar);
      ['wo', 'new', 'name'].forEach((m) => {
        const b = el('button', { type: 'button', title: t('mx.sortTip.' + m), 'aria-pressed': String(MXSORT === m) }, sg, t('mx.sort.' + m));
        b.addEventListener('click', () => { if (MXSORT === m) return; MXSORT = m; store.set('lp_mxsort', m); renderMatrix(); });
      });
    }
    // Багана: цооног (тогтмол), 10 шинжилгээ (тэнцүү өргөн), гүйцэтгэл (тогтмол)
    const tb = el('table', { class: 'mx' }, box), cg = el('colgroup', null, tb), thd = el('thead', null, tb), thg = el('tr', { class: 'grp' }, thd), thr = el('tr', null, thd);
    el('col', { class: 'ch' }, cg); TK.forEach(() => el('col', { class: 'ct' }, cg)); el('col', { class: 'cp' }, cg);
    // Бүлгийн гарчиг (Бэлтгэл · Физик шинж чанар · Бат бөх · Тэсвэртэй байдал)
    el('th', { class: 'g0' }, thg);
    uniq(TK.map(famOf)).forEach((f) => el('th', { colspan: String(TK.filter((k) => famOf(k) === f).length), class: 'g', style: '--c:' + FAM_C[f] }, thg, t('mxg.' + f)));
    el('th', { class: 'g0' }, thg);
    el('th', { scope: 'col' }, thr, t('col.hole'));
    TK.forEach((k) => el('th', { scope: 'col', title: t('t.' + k) }, thr, t('ts.' + k))); el('th', { scope: 'col' }, thr, t('col.prog'));
    const body = el('tbody', null, tb), tot = { d: zero(), p: zero() };
    // Хугацаа сонгосон бол («Бүгд» биш) зөвхөн тэр хугацаанд хийсэн тоог захиалгатай харьцуулна (давхардсан мөр тооцохгүй)
    const whole = (!DATA_MIN || F.from <= DATA_MIN) && F.to >= ubDate(Date.now()), per = whole ? null : new Map();
    if (per) FROWS.forEach((r) => { if (r.dup) return; if (!per.has(r.hole)) per.set(r.hole, zero()); const d = per.get(r.hole); TK.forEach((k) => { d[k] += r.c[k]; }); });
    const note = $('mxNote'); if (note) { note.hidden = whole; note.textContent = whole ? '' : t('mx.period', fmtDate(F.from), fmtDate(F.to)); }
    // Эрэмбэ: «wo» = лабын хуваарь буюу захиалгад орсон дараалал, сүүлийнх нь дээр; лабын нэмэлт ба захиалгагүй цооног тусдаа доор
    //         «new» = сүүлд туршсан огноогоор (туршаагүй нь доор) · «name» = анхны дараалал
    const hrows = FHOLES.map((h) => ({ h, r: holeRow(h) }));
    const seq = (h) => (WOSEQ.has(h) ? WOSEQ.get(h) : -1);
    if (MXSORT === 'new') hrows.sort((a, b) => (!a.r.last) - (!b.r.last) || (b.r.last || '').localeCompare(a.r.last || '') || a.h.localeCompare(b.h));
    const xtra = (r) => (r.type === 'lab' || !r.plan ? 1 : 0);
    if (MXSORT === 'wo') hrows.sort((a, b) => xtra(a.r) - xtra(b.r) || seq(b.h) - seq(a.h) || a.h.localeCompare(b.h));
    let sep = MXSORT === 'wo' && hrows.some((x) => !xtra(x.r));
    hrows.forEach(({ h, r }) => {
      if (sep && xtra(r)) { sep = false; el('td', { colspan: String(TK.length + 2) }, el('tr', { class: 'mxsep' }, body), t('mx.sep')); }
      const tr = el('tr', { tabindex: 0 }, body), done = per ? (per.get(h) || zero()) : r.done;
      const rdn = per ? (r.plan ? TK.reduce((a, k) => a + Math.min(done[k], r.plan[k]), 0) : sumT(done)) : r.dn;
      const th = el('td', { class: 'h' }, tr, h); if (r.type === 'lab' || !r.plan) el('span', { class: 'tag' }, th, r.plan ? t('m.lab') : t('m.noPlan'));
      el('span', { class: 'sub' }, th, r.last ? fmtDate(r.last) : '–');
      TK.forEach((k) => { const td = el('td', null, tr), pl = r.plan ? r.plan[k] : 0, dn = done[k], all = r.done[k]; const c = cell(td, dn, pl, famOf(k)); if (r.plan) { tot.p[k] += pl; tot.d[k] += Math.min(dn, pl); } if (pl || dn || all) bindTip(c, (T) => { tipHead(T, h + ' · ' + t('t.' + k)); tipRow(T, FAM_C[famOf(k)], fmtI(dn) + (pl ? ' / ' + fmtI(pl) : ''), (pl ? pctF(dn, pl) : t('m.noPlan')) + (per ? ' · ' + t('mx.inPer') : '')); if (per) tipRow(T, null, fmtI(all) + (pl ? ' / ' + fmtI(pl) : ''), t('mx.all')); if (pl && all < pl) tipRow(T, null, fmtI(pl - all), t('col.left').toLowerCase()); if (all > pl && pl) tipRow(T, OVER_C, '+' + fmtI(all - pl), t('dq.over')); const l = LASTD.get(h + '|' + k); if (l) tipRow(T, null, fmtDate(l), t('col.last').toLowerCase()); }); });
      const pt = el('td', null, tr); if (r.pl) { const pb = el('div', { class: 'pbar', title: pctF(rdn, r.pl) }, pt); el('i', { style: 'width:' + Math.min(100, rdn / r.pl * 100) + '%' }, pb); el('div', { style: 'font-size:11.5px;color:var(--ink-2);margin-top:2px;text-align:right' }, pt, pctF(rdn, r.pl)); }
      tr.addEventListener('click', () => openHole(h)); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') openHole(h); });
    });
    const tf = el('tr', null, el('tfoot', null, tb)); el('td', null, tf, t('m.total'));
    TK.forEach((k) => { const td = el('td', null, tf); cell(td, tot.d[k], tot.p[k], famOf(k)); });
    const all = TK.reduce((a, k) => a + tot.p[k], 0), dn = TK.reduce((a, k) => a + tot.d[k], 0); el('td', { style: 'text-align:right' }, tf, pctF(dn, all));
  }

  /* ---------------- 2. Цооногоор ---------------- */
  let HCUR = null;
  function renderHoles() {
    const q = SS.hq.trim().toLowerCase();
    const rows = FHOLES.map(holeRow).filter((r) => !q || r.id.toLowerCase().includes(q));
    $('holeSub').textContent = '· ' + t('h.count', fmtI(rows.length));
    const wrap = $('holeTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('holePv').innerHTML = ''; HCUR = null; return; }
    if (!SELH || !rows.some((r) => r.id === SELH)) SELH = rows[0].id;
    HCUR = { rows };
    const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.hole'], ['col.prog'], ['col.last', 'opt']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb);
    rows.forEach((r, i) => {
      const tr = el('tr', { 'data-i': i, class: r.id === SELH ? 'sel' : null }, body);
      const td = el('td', null, tr); el('b', null, td, r.id); if (!r.plan) el('span', { class: 'tag' }, td, t('m.noPlan')); else if (r.type === 'lab') el('span', { class: 'tag' }, td, t('m.lab'));
      el('span', { class: 'sub' }, td, r.plan ? t('h.samples', fmtI(r.samples)) : fmtI(r.dn) + ' ' + t('u.n'));
      const pt = el('td', null, tr); if (r.pl) { const pb = el('div', { class: 'pbar' }, pt); el('i', { style: 'width:' + Math.min(100, r.dn / r.pl * 100) + '%' }, pb); el('span', { class: 'sub' }, pt, fmtI(r.dn) + ' / ' + fmtI(r.pl) + ' · ' + pctF(r.dn, r.pl)); } else el('span', { class: 'sub' }, pt, '–');
      el('td', { class: 'opt nw' }, tr, r.last ? fmtDate(r.last) : '–');
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; selectHole(rows[+tr.dataset.i].id); });
    renderHoleDetail(rows.find((r) => r.id === SELH));
  }
  function selectHole(id) {
    if (!HCUR) return; SELH = id;
    document.querySelectorAll('#holeTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', HCUR.rows[+tr.dataset.i].id === id));
    renderHoleDetail(HCUR.rows.find((r) => r.id === id));
  }
  function renderHoleDetail(r) {
    const pv = $('holePv'); pv.innerHTML = ''; pv.classList.toggle('empty', !r);
    if (!r) { pv.textContent = t('h.pick'); return; }
    el('h3', null, pv, r.id);
    const sub = el('div', { class: 'tdsub' }, pv, r.first ? t('h.sum', fmtDate(r.first), fmtDate(r.last), fmtI(r.rows.length), fmtI(sumT(r.done))) : '–');
    if (window.ETT && window.ETT.holeLinks && r.type !== 'lab') window.ETT.holeLinks(sub, r.id, 'lab-progress');
    if (!r.plan) el('div', { class: 'note', style: 'margin-top:10px' }, pv, t('h.noOrder'));
    const bars = el('div', { class: 'tbars' }, pv);
    TESTS.forEach((x) => {
      const pl = r.plan ? r.plan[x.k] : 0, dn = r.done[x.k]; if (!pl && !dn) return;
      el('div', null, bars, t('t.' + x.k));
      const b = el('div', { class: 'bar' }, bars); el('i', { style: `width:${pl ? Math.min(100, dn / pl * 100) : 100}%;background:${pl && dn >= pl ? DONE_C : FAM_C[x.fam]}` }, b);
      el('div', { class: 'v' }, bars, pl ? fmtI(dn) + ' / ' + fmtI(pl) : fmtI(dn));
    });
    if (r.rows.length) {
      el('h4', { style: 'margin:14px 0 6px;font:700 13px/1.3 var(--font)' }, pv, t('h.timeline'));
      const ch = el('div', { class: 'chart' }, pv);
      requestAnimationFrame(() => { ch.innerHTML = ''; const a = r.first, b = r.last > a ? r.last : addDays(a, 1); ch.appendChild(dailyChart(r.rows, { W: Math.max(300, ch.clientWidth || 500), H: 190, from: a, to: b, bin: dayDiff(a, b) > 120 ? 'week' : 'day' })); });
      el('h4', { style: 'margin:14px 0 6px;font:700 13px/1.3 var(--font)' }, pv, t('h.entries'));
      dayTable(el('div', { class: 'tblwrap', style: 'max-height:360px' }, pv), r.rows.slice().reverse(), { noHole: true });
    }
  }

  /* ---------------- 3. Өдөр тутмын бүртгэл ---------------- */
  // Өдөр тутмын хүснэгтүүд: шинжилгээний 4 бүлгийн гарчиг, өнгөт эрчимтэй тоо, «Нийт» зурвас
  function famHeadRow(thead, lead) {
    const g = el('tr', { class: 'fgrow' }, thead); el('th', { colspan: lead }, g, '');
    FAMS.forEach((f) => { const n = TK.filter((k) => famOf(k) === f).length; el('th', { colspan: n, class: 'fgh f-' + f, style: 'color:' + FAM_C[f] + ';border-bottom-color:' + FAM_C[f] }, g, t('fg.' + f)); });
    el('th', null, g, '');
  }
  function colGroup(tb, lead) { const cg = el('colgroup', null, tb); lead.forEach((c) => el('col', { class: c }, cg)); TK.forEach((k) => el('col', { class: k === 'msn' ? 'ct ctw' : 'ct' }, cg)); return cg; }
  function testHeads(thr) { TK.forEach((k) => el('th', { scope: 'col', class: 'num', title: t('t.' + k) }, thr, t('tsd.' + k))); }
  function hvCell(tr, v, k, mx) {
    if (!v) { el('td', { class: 'num z' }, tr, '·'); return; }
    const td = el('td', { class: 'num f-' + famOf(k) }, tr), a = Math.round((0.08 + 0.32 * Math.min(1, v / (mx || 1))) * 255);
    el('span', { class: 'hv', style: 'background:' + FAM_C[famOf(k)] + a.toString(16).padStart(2, '0') }, td, fmtI(v));
  }
  function totCell(tr, v, mx) { const td = el('td', { class: 'num dtot' }, tr); el('b', null, td, fmtI(v)); el('i', { style: 'width:' + Math.max(2, Math.round(v / (mx || 1) * 60)) + 'px' }, td); }
  const WD_MN = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'], WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const wdOf = (d) => (LANG === 'en' ? WD_EN : WD_MN)[new Date(d + 'T00:00:00Z').getUTCDay()];
  function dayTable(wrap, rows, o) {
    o = o || {};
    const tb = el('table', { class: 'tbl dtbl dpretty' }, wrap);
    const cg = colGroup(tb, o.noHole ? ['cdate', 'creg'] : ['cdate', 'chole', 'creg']); el('col', { class: 'ctot' }, cg); el('col', { class: 'cnote' }, cg);
    const th = el('thead', null, tb);
    famHeadRow(th, o.noHole ? 2 : 3);
    const thr = el('tr', null, th);
    el('th', { scope: 'col', class: 'cdate' }, thr, t('col.date')); if (!o.noHole) el('th', { scope: 'col', class: 'chole' }, thr, t('col.hole')); el('th', { scope: 'col', class: 'opt creg' }, thr, t('col.reg'));
    testHeads(thr); el('th', { scope: 'col', class: 'num dtot' }, thr, t('col.sum')); el('th', { scope: 'col', class: 'cnote' }, thr, t('col.note'));
    const body = el('tbody', null, tb), list = rows.slice(0, 1500);
    const mx = Math.max(1, ...list.map((r) => Math.max(...TK.map((k) => r.c[k] || 0)))), mxN = Math.max(1, ...list.map((r) => r.n));
    let prev = null;
    list.forEach((r) => {
      const first = r.date !== prev; prev = r.date;
      const tr = el('tr', { class: [first ? 'dfirst' : '', o.hl && o.hl(r) ? 'hl' : ''].join(' ').trim() || null }, body);
      const dt = el('td', { class: 'nw ddate' }, tr); if (first || o.everyDate) { el('b', null, dt, fmtDate(r.date)); if (!o.everyDate) el('small', null, dt, ' ' + wdOf(r.date)); }
      if (!o.noHole) { const td = el('td', { class: 'nw' }, tr); const b = el('button', { type: 'button', class: 'linkbtn hlink' }, td, r.hole); b.addEventListener('click', () => openHole(r.hole)); }
      el('td', { class: 'opt nw dmut' }, tr, r.name || '–');
      TK.forEach((k) => hvCell(tr, r.c[k], k, mx));
      totCell(tr, r.n, mxN);
      const nt = el('td', { class: 'note2', title: r.note || null }, tr, r.note || ''); if (r.dup) el('span', { class: 'flag' }, nt, t('dq.dup'));
    });
    return tb;
  }
  function renderDays() {
    if (DSEL && !FHOLES.includes(DSEL)) { DSEL = ''; DDAY = null; }
    const base = FROWS.filter((r) => !DSEL || r.hole === DSEL);
    const pp = periodProgress(DSEL ? [DSEL] : FHOLES);
    renderDayKpis(base.filter((r) => !r.dup), pp); renderDayHoles(); renderDayGauges(pp); renderDayChart(base.filter((r) => !r.dup)); renderDaySum();
    const q = SS.dq.trim().toLowerCase();
    const rows = base.filter((r) => !q || (r.date + ' ' + r.hole + ' ' + r.name + ' ' + r.note).toLowerCase().includes(q)).slice().reverse();
    $('daySub').textContent = '· ' + (DSEL ? DSEL + ' · ' : '') + t('d.count', fmtI(rows.length), fmtI(rows.filter((r) => !r.dup).reduce((a, r) => a + r.n, 0)));
    const w = $('dayTbl'); w.innerHTML = '';
    const db = $('dyDay'); db.innerHTML = '';
    if (DDAY) { el('span', null, db, t('dy.dayOn', DDAY.label)); const x = el('button', { type: 'button', class: 'linkbtn' }, db, t('dy.clear')); x.addEventListener('click', () => { DDAY = null; renderDays(); }); }
    if (!rows.length) { el('div', { class: 'empty' }, w, t('noData')); return; }
    dayTable(w, rows, { noHole: !!DSEL, everyDate: true, hl: DDAY ? (r) => r.date >= DDAY.a && r.date <= DDAY.b : null });
    if (DDAY) { const tr = w.querySelector('tr.hl'); if (tr) tr.scrollIntoView({ block: 'nearest' }); }
  }
  function dsel(h) { DSEL = h; DDAY = null; renderDays(); }
  function renderDayHoles() {
    const box = $('dyHoles'); box.innerHTML = '';
    const cnt = new Map(); FROWS.forEach((r) => { if (!r.dup) cnt.set(r.hole, (cnt.get(r.hole) || 0) + 1); });
    const add = (h, label, n) => { const b = el('button', { type: 'button', class: n ? null : 'z', 'aria-pressed': String(DSEL === h) }, box, label); el('small', null, b, fmtI(n)); b.addEventListener('click', () => dsel(h)); };
    add('', t('dy.all'), [...cnt.values()].reduce((a, b) => a + b, 0));
    FHOLES.forEach((h) => add(h, h, cnt.get(h) || 0));
  }
  // Дээд талын үзүүлэлтүүд: хугацаа + сонгосон цооногоор
  // Дээд талын үзүүлэлтүүд. Хугацаа сонгосон (бүх хугацаа биш) ба цооног сонгоогүй үед
  // «Захиалгын гүйцэтгэл», «Үлдсэн» нь зөвхөн тухайн хугацаанд ажилласан цооногоор тооцогдоно.
  function renderDayKpis(rows, pp) {
    const box = $('dyKpis'); box.innerHTML = '';
    const tot = rows.reduce((a, r) => a + r.n, 0), days = uniq(rows.map((r) => r.date)).length, whole = pp[0].whole;
    const scoped = !whole && !DSEL, act = scoped ? FHOLES.filter((h) => PLAN.has(h) && rows.some((r) => r.hole === h)) : null;
    const P = scoped ? (act.length ? periodProgress(act) : null) : pp;
    const plan = P ? P.reduce((a, p) => a + p.plan, 0) : 0, cum = P ? P.reduce((a, p) => a + p.cum, 0) : 0, bef = P ? P.reduce((a, p) => a + p.bef, 0) : 0, per = cum - bef;
    const sfx = scoped && act.length ? ' · ' + t('dy.kHoles', fmtI(act.length)) : '';
    kpi(box, t('k.total'), fmtI(tot), '', [t('k.totalSub', fmtI(rows.length), fmtI(days))]);
    const lines = [plan ? fmtI(cum) + ' / ' + fmtI(plan) + (whole ? '' : ' · ' + t('dy.kAt', fmtDate(F.to))) : t(scoped ? 'dy.kNone' : 'dy.noPlan')];
    if (plan) {
      const bar = el('div', { class: 'kbar', role: 'img', 'aria-label': pctF(cum, plan) });
      el('i', { class: 'b', style: 'width:' + (bef / plan * 100).toFixed(2) + '%' }, bar); el('i', { class: 'p', style: 'width:' + (per / plan * 100).toFixed(2) + '%' }, bar);
      lines.push(bar);
      if (!whole) { const sp = el('span'); el('span', { class: per ? 'up' : null }, sp, '+' + fmtI(per) + ' · +' + perQ(bef, cum, plan)); sp.appendChild(document.createTextNode(' ' + t('dy.kIn'))); lines.push(sp); }
    }
    const hc = kpi(box, t('dy.kProg') + sfx, plan ? pctF(cum, plan) : '–', '', lines, 'hero');
    const kb = hc.querySelector('.kbar'); if (kb) kb.parentNode.classList.add('kbw');
    let sub = [];
    if (scoped && act.length) {
      const lh = act.map((h) => ({ h, left: periodProgress([h]).reduce((a, p) => a + Math.max(0, p.plan - p.cum), 0) })).sort((a, b) => b.left - a.left);
      sub = [lh.slice(0, 3).map((x) => x.h + ' ' + fmtI(x.left)).join(' · ') + (lh.length > 3 ? ' · +' + fmtI(lh.length - 3) : '')];
    } else if (P) {
      const big = P.map((p) => ({ k: p.k, left: Math.max(0, p.plan - p.cum) })).sort((a, b) => b.left - a.left)[0];
      if (big && big.left) sub = [t('k.leftSub', t('t.' + big.k) + ' ' + fmtI(big.left))];
    }
    const lc = kpi(box, t('k.left') + sfx, plan ? fmtI(plan - cum) : '–', '', sub);
    if (sfx) hc.title = lc.title = t('dy.kHolesTip', act.join(', '));
    kpi(box, t('dy.kAvg'), days ? fmtI(Math.round(tot / days)) : '–', '', days ? [t('dy.kAvgSub', fmtI(days))] : []);
  }
  function renderDayGauges(pp) {
    const whole = pp[0].whole;
    $('dyProgT').textContent = t('dy.prog', DSEL || t('dy.allHoles'));
    $('dyProgS').textContent = whole ? t('dy.progSub') : t('dy.progAt', fmtDate(F.to));
    const g = $('dyGauges'); g.innerHTML = '';
    pp.forEach((p) => {
      const pc = pctN(p.cum, p.plan), c = el('div', { class: 'dyc' }, g), col = pc >= 100 ? DONE_C : TC[p.k];
      c.appendChild(p.plan ? ring2(p.bef / p.plan * 100, p.per / p.plan * 100, pc, 54, col) : ring(null, 54, TC[p.k]));
      const tx2 = el('div', null, c); el('b', null, tx2, t('t.' + p.k));
      el('span', null, tx2, p.plan ? fmtI(p.cum) + ' / ' + fmtI(p.plan) : (p.extra ? fmtI(p.extra) + ' · ' : '') + t('dy.noPlan'));
      let tip = t('t.' + p.k) + (p.plan ? ': ' + fmtI(p.cum) + ' / ' + fmtI(p.plan) + ' (' + pctF(p.cum, p.plan) + ')' : '');
      if (!whole && p.plan) {
        const qs = perQ(p.bef, p.cum, p.plan);
        const e = el('em', p.per ? null : { class: 'z' }, tx2); el('i', { style: 'background:' + col }, e); el('span', null, e, '+' + fmtI(p.per) + ' · +' + qs);
        tip += ' · ' + t('dy.perTip', fmtI(p.per), qs);
      }
      c.title = tip;
    });
  }
  // Өдөр (7 хоног) бүрт шинжилгээ бүр тусдаа багана; нөхөж оруулсан хэсэг тасархай
  function renderDayChart(rows) {
    const lg = $('dyLegend'); lg.innerHTML = '';
    TK.forEach((k) => { const s = el('button', { type: 'button', class: 'lgs lgb', 'aria-pressed': String(!DHIDE.has(k)), title: t('t.' + k) }, lg); el('i', { style: 'background:' + TC[k] }, s); el('span', null, s, t('t.' + k)); s.addEventListener('click', () => { if (DHIDE.has(k)) DHIDE.delete(k); else DHIDE.add(k); renderDays(); }); });
    if (rows.some((r) => r.cu)) { const s = el('span', { class: 'lgs', title: t('c.cuTip') }, lg); el('i', { class: 'cu' }, s); el('span', null, s, t('c.cu')); }
    const bin = binOf(F.from, F.to), keyOf = (d) => (bin === 'week' ? weekStart(d) : d);
    $('dyChartSub').textContent = '· ' + fmtDate(F.from) + ' – ' + fmtDate(F.to) + (bin === 'week' ? ' · ' + t('b.week') : '');
    const c = $('dyChart'); c.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, c, t('noData')); return; }
    const keys = TK.filter((k) => !DHIDE.has(k));
    const W = Math.max(360, c.clientWidth || 700), H = 300, m = { l: 44, r: 12, t: 12, b: 34 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const a = keyOf(F.from), b = keyOf(F.to), step = bin === 'week' ? 7 : 1, n = Math.max(1, dayDiff(a, b) / step + 1);
    const by = new Map(); rows.forEach((r) => { const k = keyOf(r.date); if (!by.has(k)) by.set(k, { c: zero(), cu: zero(), rows: [] }); const x = by.get(k); TK.forEach((t2) => { x[r.cu ? 'cu' : 'c'][t2] += r.c[t2]; }); x.rows.push(r); });
    const mx = Math.max(1, ...[...by.values()].map((v) => Math.max(0, ...keys.map((k) => v.c[k] + v.cu[k])))), ny = nice(0, mx, 4);
    const slot = pw / n, x = (k) => m.l + (dayDiff(a, k) / step + 0.5) * slot, y = (v) => m.t + ph - v / ny.hi * ph;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('dy.chart') });
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    let mo = a.slice(0, 7) + '-01'; if (mo < a) mo = nextMonth(mo);
    if (n <= 62) { const every = n <= 16 ? 1 : n <= 35 ? 3 : 7; for (let i = 0; i < n; i += every) { const k = addDays(a, i * step); tx(svg, x(k), H - 12, fmtDate(k, 'short'), { 'text-anchor': 'middle', 'font-size': 10.5 }); } }
    else { let lastX = -1e9; for (let g2 = 0; g2 < 40 && mo <= b; g2++, mo = nextMonth(mo)) { const xx = x(mo); if (xx - lastX > 44) { tx(svg, xx, H - 12, LANG === 'en' ? MONTHS_EN[+mo.slice(5, 7) - 1] : mo.slice(0, 7), { 'font-size': 10.5 }); lastX = xx; } } }
    [...by.entries()].forEach(([k, v]) => {
      const on = keys.filter((kk) => v.c[kk] + v.cu[kk] > 0); if (!on.length) return;
      const gw = Math.min(slot * 0.86, on.length * 14), bw = Math.max(1.2, gw / on.length), x0 = x(k) - gw / 2;
      const isSel = DDAY && DDAY.k === k;
      const g = S('g', { tabindex: 0, class: 'dyb' + (isSel ? ' sel' : ''), style: 'cursor:pointer' }, svg);
      if (isSel) S('rect', { x: x(k) - slot / 2, y: m.t, width: slot, height: ph, fill: '#e8f0f7' }, g);
      on.forEach((kk, i) => {
        const xx = x0 + i * bw, v1 = v.c[kk], v2 = v.cu[kk];
        if (v1) S('rect', { x: xx, y: y(v1), width: Math.max(0.8, bw - (bw > 3 ? 1 : 0)), height: Math.max(0.8, y(0) - y(v1)), fill: TC[kk] }, g);
        if (v2) S('rect', { x: xx + 0.5, y: y(v1 + v2) + 0.5, width: Math.max(0.5, bw - (bw > 3 ? 2 : 1)), height: Math.max(0.5, y(v1) - y(v1 + v2) - 1), fill: CU_FILL, stroke: TC[kk], 'stroke-dasharray': '3 2' }, g);
      });
      S('rect', { x: x(k) - slot / 2, y: m.t, width: slot, height: ph, fill: 'transparent' }, g);
      const lab = bin === 'week' ? fmtDate(k) + ' – ' + fmtDate(addDays(k, 6)) : fmtDate(k);
      bindTip(g, (T) => { tipHead(T, lab + ' · ' + fmtI(keys.reduce((s2, kk) => s2 + v.c[kk] + v.cu[kk], 0))); keys.forEach((kk) => { const tot = v.c[kk] + v.cu[kk]; if (tot) tipRow(T, TC[kk], fmtI(tot), t('t.' + kk) + (v.cu[kk] ? ' · ' + t('c.cu') + ' ' + fmtI(v.cu[kk]) : '')); }); tipSep(T); el('div', { style: 'font-size:11.5px' }, T, uniq(v.rows.map((r) => r.hole)).join(', ')); });
      const pick = () => { DDAY = isSel ? null : { k, a: k, b: bin === 'week' ? addDays(k, 6) : k, label: lab }; renderDays(); };
      g.addEventListener('click', pick); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    c.appendChild(svg);
  }
  function renderDaySum() {
    const w = $('dySum'); w.innerHTML = '';
    const by = new Map(); FROWS.forEach((r) => { if (r.dup) return; if (!by.has(r.hole)) by.set(r.hole, { c: zero(), d: new Set(), n: 0 }); const x = by.get(r.hole); TK.forEach((k) => { x.c[k] += r.c[k]; }); x.d.add(r.date); x.n += r.n; });
    const hs = FHOLES.filter((h) => by.has(h));
    if (!hs.length) { el('div', { class: 'empty' }, w, t('noData')); return; }
    hs.sort((x, y) => by.get(y).n - by.get(x).n);   // нийт шинжилгээгээр, ихээс бага
    const tb = el('table', { class: 'tbl dtbl dsum dpretty' }, w);
    el('col', { class: 'ctot' }, colGroup(tb, ['chole', 'cdays']));
    const th = el('thead', null, tb);
    famHeadRow(th, 2);
    const thr = el('tr', null, th);
    el('th', { scope: 'col', class: 'chole' }, thr, t('col.hole')); el('th', { scope: 'col', class: 'num cdays' }, thr, t('dy.days'));
    testHeads(thr); el('th', { scope: 'col', class: 'num dtot' }, thr, t('col.sum'));
    const body = el('tbody', null, tb), tot = { c: zero(), d: new Set(), n: 0 };
    const mx = Math.max(1, ...hs.map((h) => Math.max(...TK.map((k) => by.get(h).c[k])))), mxN = Math.max(1, ...hs.map((h) => by.get(h).n));
    hs.forEach((h) => {
      const x = by.get(h), tr = el('tr', { class: DSEL === h ? 'sel' : null, tabindex: 0 }, body);
      const hc = el('td', { class: 'hole' }, tr); el('span', { class: 'hlink' }, hc, h); el('td', { class: 'num dmut' }, tr, fmtI(x.d.size));
      TK.forEach((k) => { hvCell(tr, x.c[k], k, mx); tot.c[k] += x.c[k]; });
      totCell(tr, x.n, mxN); x.d.forEach((d) => tot.d.add(d)); tot.n += x.n;
      const go = () => dsel(DSEL === h ? '' : h); tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
    const ft = el('tr', null, el('tfoot', null, tb));
    el('td', null, ft, t('dy.allHoles')); el('td', { class: 'num' }, ft, fmtI(tot.d.size));
    TK.forEach((k) => el('td', { class: 'num' }, ft, tot.c[k] ? fmtI(tot.c[k]) : '·')); el('td', { class: 'num dtot' }, ft, fmtI(tot.n));
  }

  /* ---------------- 4. Захиалгын хуудас ---------------- */
  // All work order.xlsx-ийн дээж бүр: захиалсан шинжилгээ, баруун хүснэгтийн «хийгдсэн» тэмдэг (Done_*)
  const WS = { sel: '', q: '', lith: '', test: '', ord: true, left: false };
  const WO_MAX = 400;
  const woLeft = (r) => TK.some((k) => r.o[k] && !r.d[k]);
  const woDoneN = (r) => TK.filter((k) => r.o[k] && r.d[k]).length;
  const escH = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const unitM = () => (LANG === 'en' ? ' m' : ' м');
  function woFiltered() {
    const hs = new Set(FHOLES), q = WS.q.trim().toLowerCase();
    return WO.filter((r) => hs.has(r.hole) && (!WS.sel || r.hole === WS.sel) && (!WS.ord || r.no) && (!WS.left || !WO_DONE || woLeft(r))
      && (!WS.lith || r.lith === WS.lith) && (!WS.test || r.o[WS.test]) && (!q || (r.sid + ' ' + r.lab).toLowerCase().includes(q)));
  }
  function renderOrders() {
    const hs = new Set(FHOLES), base = WO.filter((r) => hs.has(r.hole));
    if (WS.sel && !base.some((r) => r.hole === WS.sel)) WS.sel = '';
    const hb = $('woHoles'); hb.innerHTML = '';
    const cnt = new Map(); base.forEach((r) => cnt.set(r.hole, (cnt.get(r.hole) || 0) + 1));
    const chip = (h, label, n) => { const b = el('button', { type: 'button', 'aria-pressed': String(WS.sel === h) }, hb, label); el('small', null, b, fmtI(n)); b.addEventListener('click', () => { WS.sel = h; renderOrders(); }); };
    chip('', t('dy.all'), base.length);
    FHOLES.filter((h) => cnt.has(h)).forEach((h) => chip(h, h, cnt.get(h)));
    const scope = base.filter((r) => !WS.sel || r.hole === WS.sel);
    // Үзүүлэлтүүд
    const box = $('woKpis'); box.innerHTML = '';
    const withT = scope.filter((r) => r.no), nT = scope.reduce((a, r) => a + r.no, 0);
    kpi(box, t('wo.k.samples'), fmtI(scope.length), '', [t('wo.k.samplesSub', fmtI(withT.length))]);
    kpi(box, t('wo.k.tests'), fmtI(nT), '', withT.length ? [t('wo.k.testsSub', fmt(nT / withT.length, 1))] : []);
    if (WO_DONE) {
      const nD = scope.reduce((a, r) => a + woDoneN(r), 0);
      kpi(box, t('wo.k.done'), pctF(nD, nT), '', [t('wo.k.doneSub', fmtI(nD), fmtI(nT), fmtI(nT - nD))], 'hero');
      kpi(box, t('wo.k.left'), fmtI(scope.filter(woLeft).length), '', [t('wo.k.leftSub')]);
    }
    const fr = scope.map((r) => r.from).filter((v) => v != null), to = scope.map((r) => r.to).filter((v) => v != null);
    const lc = new Map(); scope.forEach((r) => { if (r.lith) lc.set(r.lith, (lc.get(r.lith) || 0) + 1); });
    kpi(box, t('wo.k.depth'), fr.length ? fmt(Math.min(...fr), 0) + '–' + fmt(Math.max(...to), 0) + unitM() : '–', '', [[...lc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => k + ' ' + fmtI(n)).join(' · ')]);
    // Цооног бүрээр (зөвхөн «Бүгд» үед)
    $('woSumCard').hidden = !!WS.sel;
    if (!WS.sel) renderWoSum(base);
    // Шүүлтүүрүүд
    $('woOrd').setAttribute('aria-pressed', String(WS.ord));
    $('woLeft').hidden = !WO_DONE; $('woLeft').setAttribute('aria-pressed', String(WS.left && WO_DONE));
    const ls = $('woLith'), liths = [...lc.keys()].sort();
    if (WS.lith && !liths.includes(WS.lith)) WS.lith = '';
    ls.innerHTML = ''; el('option', { value: '' }, ls, t('wo.any')); liths.forEach((k) => el('option', { value: k }, ls, k + ' (' + fmtI(lc.get(k)) + ')')); ls.value = WS.lith;
    const ts = $('woTest'); ts.innerHTML = ''; el('option', { value: '' }, ts, t('wo.any')); TESTS.forEach((x) => el('option', { value: x.k }, ts, t('t.' + x.k))); ts.value = WS.test;
    // Тайлбар
    const lg = $('woLegend'); lg.innerHTML = '';
    const li = (c, k) => { const s = el('span', null, lg); el('i', { class: 'wi ' + c }, s); el('span', null, s, ' ' + t(k)); };
    if (WO_DONE) { li('d', 'wo.lgD'); li('l', 'wo.lgL'); li('x', 'wo.lgX'); } else li('o', 'wo.lgO');
    renderWoTable(woFiltered());
  }
  function renderWoSum(base) {
    const w = $('woSum'); w.innerHTML = '';
    const by = new Map(); base.forEach((r) => { if (!by.has(r.hole)) by.set(r.hole, { n: 0, nt: 0, o: 0, d: 0, left: 0 }); const x = by.get(r.hole); x.n++; if (r.no) x.nt++; x.o += r.no; x.d += woDoneN(r); if (woLeft(r)) x.left++; });
    const hs = FHOLES.filter((h) => by.has(h)); if (!hs.length) { el('div', { class: 'empty' }, w, t('noData')); return; }
    const tb = el('table', { class: 'tbl wsum' }, w), thr = el('tr', null, el('thead', null, tb));
    const cols = [['col.hole'], ['wo.k.samples', 'num'], ['wo.c.withT', 'num'], ['col.plan', 'num']];
    if (WO_DONE) cols.push(['col.done', 'num'], ['col.left', 'num'], ['wo.k.left', 'num']);
    cols.forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb), tot = { n: 0, nt: 0, o: 0, d: 0, left: 0 };
    hs.forEach((h) => {
      const x = by.get(h), tr = el('tr', { tabindex: 0 }, body); Object.keys(tot).forEach((k) => { tot[k] += x[k]; });
      el('td', { class: 'hole' }, tr, h); el('td', { class: 'num' }, tr, fmtI(x.n)); el('td', { class: 'num' }, tr, fmtI(x.nt)); el('td', { class: 'num' }, tr, fmtI(x.o));
      if (WO_DONE) {
        const td = el('td', { class: 'num' }, tr); td.textContent = fmtI(x.d) + ' · ' + pctF(x.d, x.o);
        el('td', { class: 'num' }, tr, fmtI(x.o - x.d)); el('td', { class: 'num' }, tr, fmtI(x.left));
      }
      const go = () => { WS.sel = h; renderOrders(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
    const ft = el('tr', null, el('tfoot', null, tb));
    el('td', null, ft, t('wo.total')); el('td', { class: 'num' }, ft, fmtI(tot.n)); el('td', { class: 'num' }, ft, fmtI(tot.nt)); el('td', { class: 'num' }, ft, fmtI(tot.o));
    if (WO_DONE) { el('td', { class: 'num' }, ft, fmtI(tot.d) + ' · ' + pctF(tot.d, tot.o)); el('td', { class: 'num' }, ft, fmtI(tot.o - tot.d)); el('td', { class: 'num' }, ft, fmtI(tot.left)); }
  }
  function renderWoTable(rows) {
    $('woSub').textContent = '· ' + (WS.sel ? WS.sel + ' · ' : '') + t('wo.count', fmtI(rows.length));
    const w = $('woTbl'), more = $('woMore');
    if (!rows.length) { w.innerHTML = ''; el('div', { class: 'empty' }, w, t('noData')); more.hidden = true; return; }
    const shown = rows.slice(0, WO_MAX), href = (id) => (window.ETT && window.ETT.sampleHref ? window.ETT.sampleHref(id) : '');
    let h = '<table class="tbl"><thead><tr><th scope="col">' + escH(t('wo.c.sample')) + '</th><th scope="col" class="opt">' + escH(t('wo.c.lab')) + '</th><th scope="col" class="num">' + escH(t('wo.c.depth')) + '</th><th scope="col">' + escH(t('wo.c.lith')) + '</th>';
    TESTS.forEach((x) => { h += '<th scope="col" class="wc" title="' + escH(t('t.' + x.k)) + '">' + escH(t('ts.' + x.k)) + '</th>'; });
    h += (WO_DONE ? '<th scope="col" class="num">' + escH(t('wo.c.state')) + '</th>' : '') + '<th scope="col" class="opt">' + escH(t('wo.c.press')) + '</th></tr></thead><tbody>';
    // Нийт мөр (шүүлтүүрийн дагуу бүх мөрөөр)
    h += '<tr class="tot"><td colspan="4">' + escH(t('wo.total')) + '</td>';
    TESTS.forEach((x) => { const o = rows.filter((r) => r.o[x.k]).length, d = rows.filter((r) => r.o[x.k] && r.d[x.k]).length; h += '<td class="wc">' + (o ? (WO_DONE ? fmtI(d) + '<br><span class="sub">/ ' + fmtI(o) + '</span>' : fmtI(o)) : '') + '</td>'; });
    if (WO_DONE) { const o = rows.reduce((a, r) => a + r.no, 0), d = rows.reduce((a, r) => a + woDoneN(r), 0); h += '<td class="num">' + pctF(d, o) + '</td>'; }
    h += '<td class="opt"></td></tr>';
    shown.forEach((r) => {
      const hr = href(r.sid), dep = r.from != null && r.to != null ? fmt(r.from, 2) + '–' + fmt(r.to, 2) : '–';
      h += '<tr><td class="nw">' + (hr ? '<a class="ett-slink" href="' + escH(hr) + '">' + escH(r.sid) + '</a>' : escH(r.sid)) + '</td><td class="opt nw">' + escH(r.lab) + '</td><td class="num">' + dep + '</td><td>' + escH(r.lith) + '</td>';
      TESTS.forEach((x) => {
        const o = r.o[x.k], d = r.d[x.k], nm = t('t.' + x.k);
        let c = '', tip = '';
        if (o && !WO_DONE) { c = 'o'; tip = t('wo.lgO'); } else if (o && d) { c = 'd'; tip = t('wo.lgD'); } else if (o) { c = 'l'; tip = t('wo.lgL'); } else if (d) { c = 'x'; tip = t('wo.lgX'); }
        h += '<td class="wc">' + (c ? '<i class="wi ' + c + '" title="' + escH(nm + ': ' + tip) + '"></i>' : '') + '</td>';
      });
      if (WO_DONE) h += '<td class="num' + (r.no && woDoneN(r) === r.no ? ' ok' : '') + '">' + (r.no ? woDoneN(r) + '/' + r.no : '') + '</td>';
      const pr = [r.cp ? t('wo.cp') + ' ' + r.cp : '', r.ns ? t('wo.ns') + ' ' + r.ns : ''].filter(Boolean).join(' · ');
      h += '<td class="opt nw">' + escH(pr) + '</td></tr>';
    });
    w.innerHTML = h + '</tbody></table>';
    more.hidden = rows.length <= WO_MAX; more.textContent = t('wo.more', fmtI(WO_MAX));
  }
  async function woExport(kind) {
    const rows = woFiltered(); if (!rows.length) return;
    const head = [t('wo.f.hole'), t('wo.c.sample'), t('wo.c.lab'), t('wo.f.from'), t('wo.f.to'), t('wo.c.thk'), t('wo.lith')]
      .concat(TESTS.map((x) => t('wo.f.ord') + ': ' + t('t.' + x.k))).concat(WO_DONE ? TESTS.map((x) => t('wo.f.done') + ': ' + t('t.' + x.k)) : []).concat(['Conf. pre.', 'Normal stress']);
    const data = rows.map((r) => [r.hole, r.sid, r.lab, r.from, r.to, r.thk, r.lith].concat(TESTS.map((x) => (r.o[x.k] ? 1 : null))).concat(WO_DONE ? TESTS.map((x) => (r.d[x.k] ? 1 : null)) : []).concat([r.cp || null, r.ns || null]));
    const name = 'lab_work_orders_' + (WS.sel || 'all') + '_' + ubDate(Date.now());
    if (kind === 'csv') {
      const q = (v) => (v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
      saveBlob(new Blob(['﻿' + [head].concat(data).map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), name + '.csv');
      return;
    }
    const btn = $('woXlsx'); btn.disabled = true;
    try {
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet(t('tab.orders').slice(0, 31), { views: [{ state: 'frozen', ySplit: 1, xSplit: 2 }] });
      ws.addRow(head).font = { bold: true }; data.forEach((r) => ws.addRow(r));
      ws.columns.forEach((c, i) => { c.width = i < 3 ? 22 : i < 7 ? 10 : 9; });
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: head.length } };
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name + '.xlsx');
    } catch (e) { alert(t('exp.err', e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }

  /* ---------------- 5. Чанарын хяналт QC/QA (зөвхөн мэдээлэл) ---------------- */
  // QC Checker-ийн тайлангууд → QA_web.xlsx → Lab_QA. Сонгосон хугацаанд гаргасан алдааг харуулна
  // (туршсан огноогоор; огноогүй бол анх илэрсэн огноогоор).
  let QA = [], QA_ERR = '', QA_ST = 'idle', QA_BUILT = '';
  const QS = { kind: '', sev: new Set(['N', 'E', 'W']), test: '', et: '', hole: '', q: '' };
  const QA_MAX = 300;
  const SEVS = ['N', 'E', 'W'];
  const SEV_C = { N: '#c62828', E: '#ef6c00', W: '#f2b134' };   // статус өнгө (ноцтой · алдаа · анхаарах)
  const QA_KINDS = ['QA1', 'QC', 'IQA'];
  const qaTest = (k) => (TK.includes(k) ? t('t.' + k) : t('qa.t.' + (k || 'other')));
  const qStr = (v) => (v == null ? '' : String(v).trim());
  const isD = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
  function ingestQA(rows) {
    QA = (rows || []).map((r) => {
      const a = r.attributes || r, date = qStr(a.t_date).slice(0, 10), first = qStr(a.first_seen);
      const d = isD(date) ? date : (isD(first.slice(0, 10)) ? first.slice(0, 10) : '');
      return { sev: SEVS.includes(a.sev) ? a.sev : 'W', tk: qStr(a.tkey) || 'other', test: qStr(a.test), hole: normHole(a.hole), sid: qStr(a.sam_id), lab: qStr(a.lab_id), date, d, dFound: !isD(date) && !!d,
        col: qStr(a.col), code: qStr(a.code), et: qStr(a.etype) || qStr(a.code) || '–', descr: qStr(a.descr), xval: qStr(a.xval), expect: qStr(a.expect), fix: qStr(a.fix), tested: qStr(a.tested), checked: qStr(a.checked),
        xfile: qStr(a.xfile), xrow: a.xrow, cell: qStr(a.cell), kind: QA_KINDS.includes(a.kind) ? a.kind : 'QC', src: qStr(a.src), first, n: +a.n_seen || 1 };
    });
    QA_BUILT = (rows || []).reduce((m, r) => { const b = qStr((r.attributes || r).built); return b > m ? b : m; }, '');
    QA_ST = 'ok';
  }
  async function loadQA() {
    if (QA_ST === 'loading') return; QA_ST = 'loading';
    try { ingestQA(await queryAll(CONFIG.qa, 'ObjectId')); QA_ERR = ''; } catch (e) { QA_ERR = (e && e.message) || String(e); QA_ST = 'err'; }
    if (TAB === 'qa') renderQA();
  }
  // Цооногийн шүүлтүүр (+ хугацаа, «Бүгд» үед хугацаагаар шүүхгүй)
  function qaScope(noPeriod) {
    const hs = new Set(FHOLES), known = new Set(HOLES), all = noPeriod || F.preset === 'all';
    return QA.filter((x) => (!x.hole || hs.has(x.hole) || !known.has(x.hole)) && (all || (x.d && x.d >= F.from && x.d <= F.to)));
  }
  function qaPass(x, skip) {
    const sk = new Set([].concat(skip || []));
    return (sk.has('kind') || !QS.kind || x.kind === QS.kind) && (sk.has('sev') || QS.sev.has(x.sev))
      && (sk.has('test') || !QS.test || x.tk === QS.test) && (sk.has('et') || !QS.et || x.et === QS.et) && (sk.has('hole') || !QS.hole || x.hole === QS.hole);
  }
  function qaSearch(rows) {
    const q = QS.q.trim().toLowerCase(); if (!q) return rows;
    return rows.filter((x) => (x.sid + ' ' + x.lab + ' ' + x.hole + ' ' + x.et + ' ' + x.descr + ' ' + x.tested + ' ' + x.checked + ' ' + x.col).toLowerCase().includes(q));
  }
  const sevBadge = (s) => '<span class="qsev s' + s + '">' + escH(t('qa.sev.' + s)) + '</span>';
  function qaChip(box, label, on, n, fn, color) {
    const b = el('button', { type: 'button', class: 'wtg', 'aria-pressed': String(!!on) }, box);
    if (color) el('i', { class: 'qdot', style: 'background:' + color }, b);
    b.appendChild(document.createTextNode(label)); if (n != null) el('small', null, b, fmtI(n));
    b.addEventListener('click', fn); return b;
  }
  function qaPeriodText() {
    if (F.preset === 'all') return t('qa.per.all');
    if (/^m:/.test(F.preset)) return monthLabel(F.preset.slice(2), true);
    return fmtDate(F.from) + ' – ' + fmtDate(F.to);
  }
  function renderQA() {
    const eb = $('qaErr'); eb.hidden = !QA_ERR; eb.textContent = QA_ERR ? t('qa.err', QA_ERR) : '';
    if (QA_ST === 'idle') { loadQA(); }
    $('qaWait').hidden = QA_ST !== 'loading' && QA_ST !== 'idle';
    $('qaBody').hidden = QA_ST !== 'ok';
    if (QA_ST !== 'ok') return;
    const sc = qaScope();
    if (QS.hole && !sc.some((x) => x.hole === QS.hole)) QS.hole = '';
    // Үзүүлэлтүүд: сонгосон хугацаа + шалгалт/туршилт/алдаа/цооногийн шүүлтүүр (хүндрэлээс бусад)
    const kb = sc.filter((x) => qaPass(x, 'sev')), box = $('qaKpis'); box.innerHTML = '';
    kpi(box, t('qa.k.total'), fmtI(kb.length), '', [t('qa.k.totalSub', qaPeriodText())], 'hero');
    SEVS.forEach((s) => { const c = kpi(box, '', fmtI(kb.filter((x) => x.sev === s).length), '', [t('qa.k.sevSub.' + s)]); c.querySelector('.lbl').innerHTML = '<span class="qdot" style="background:' + SEV_C[s] + '"></span> ' + escH(t('qa.sev.' + s)); });
    kpi(box, t('qa.k.samples'), fmtI(new Set(kb.map((x) => x.sid).filter(Boolean)).size), '', [t('qa.k.samplesSub', fmtI(new Set(kb.map((x) => x.hole).filter(Boolean)).size))]);
    kpi(box, t('qa.k.fixed'), kb.length ? '100' : '–', kb.length ? '%' : '', [fmtI(kb.length) + ' · ' + t('qa.k.fixedSub')], 'qok');
    // Хяналтын явц: илрүүлсэн → мэдэгдсэн → гүйцэтгэгч зассан → дахин шалгасан
    const stp = $('qaSteps'); stp.innerHTML = '';
    [['qa.s1', 'qa.s1d', fmtI(kb.length), ''], ['qa.s2', 'qa.s2d', t('qa.s2v'), ''], ['qa.s3', 'qa.s3d', fmtI(kb.length) + ' · 100%', 'ok'], ['qa.s4', 'qa.s4d', t('qa.s4v'), 'ok']].forEach(([h, d, v, c]) => {
      const b = el('div', { class: 'qstep' + (c ? ' ' + c : '') }, stp); el('b', null, b, t(h)); el('span', null, b, t(d)); el('strong', null, b, v);
    });
    $('qaSrc').textContent = t('qa.src') + (QA_BUILT ? ' · ' + t('qa.built', QA_BUILT) : '');
    // Шүүлтүүр
    const fk = $('qaKind'); fk.innerHTML = '';
    qaChip(fk, t('qa.kind.all'), !QS.kind, null, () => { QS.kind = ''; renderQA(); });
    QA_KINDS.forEach((k) => qaChip(fk, t('qa.kind.' + k), QS.kind === k, sc.filter((x) => qaPass(x, 'kind') && x.kind === k).length, () => { QS.kind = QS.kind === k ? '' : k; renderQA(); }));
    const fv = $('qaSev'); fv.innerHTML = '';
    SEVS.forEach((s) => qaChip(fv, t('qa.sev.' + s), QS.sev.has(s), sc.filter((x) => qaPass(x, 'sev') && x.sev === s).length, () => { if (QS.sev.has(s) && QS.sev.size > 1) QS.sev.delete(s); else QS.sev.add(s); renderQA(); }, SEV_C[s]));
    const act = $('qaAct'); act.innerHTML = '';
    const pill = (label, clear) => { const b = el('button', { type: 'button', class: 'qpill' }, act, label + ' ✕'); b.addEventListener('click', clear); };
    if (QS.hole) pill(t('qa.f.hole') + ': ' + QS.hole, () => { QS.hole = ''; renderQA(); });
    if (QS.test) pill(t('qa.f.test') + ': ' + qaTest(QS.test), () => { QS.test = ''; renderQA(); });
    if (QS.et) pill(t('qa.f.et') + ': ' + QS.et, () => { QS.et = ''; renderQA(); });
    act.hidden = !act.children.length;
    // Сараар (хугацааны шүүлтүүрээс үл хамаарна) — дарвал зүүн талын хугацааг тэр сараар сонгоно
    const selM = /^m:/.test(F.preset) ? F.preset.slice(2) : '';
    const mrows = qaScope(true).filter((x) => qaPass(x) && x.d);
    renderQABars($('qaByMonth'), mrows, (x) => x.d.slice(0, 7), (k) => monthLabel(k, true), selM, (k) => { setPreset(selM === k ? 'all' : 'm:' + k); update(); }, 24, (a, b) => b[0].localeCompare(a[0]));
    renderQABars($('qaByTest'), sc.filter((x) => qaPass(x, 'test')), (x) => x.tk, (k) => qaTest(k), QS.test, (k) => { QS.test = QS.test === k ? '' : k; renderQA(); }, 12);
    renderQABars($('qaByType'), sc.filter((x) => qaPass(x, 'et')), (x) => x.et, (k) => k, QS.et, (k) => { QS.et = QS.et === k ? '' : k; renderQA(); }, 10);
    renderQAHoles(sc.filter((x) => qaPass(x, 'hole')));
    renderQATypes(sc.filter((x) => qaPass(x, 'et')));
  }
  // Хэвтээ багана (N · E · W давхарласан), мөр дээр дарвал шүүнэ
  function renderQABars(box, rows, keyOf, labelOf, sel, onPick, top, order) {
    box.innerHTML = '';
    const m = new Map(); rows.forEach((x) => { const k = keyOf(x); if (!m.has(k)) m.set(k, { N: 0, E: 0, W: 0, n: 0 }); const o = m.get(k); o[x.sev]++; o.n++; });
    let list = [...m.entries()].sort(order || ((a, b) => b[1].n - a[1].n));
    if (sel && !list.slice(0, top).some(([k]) => k === sel)) { const s = list.find(([k]) => k === sel); list = list.slice(0, top - 1).concat(s ? [s] : []); } else list = list.slice(0, top);
    if (!list.length) { el('div', { class: 'empty' }, box, t('noData')); return; }
    const mx = Math.max(...list.map(([, o]) => o.n));
    list.forEach(([k, o]) => {
      const r = el('button', { type: 'button', class: 'qbar' + (sel === k ? ' on' : ''), 'aria-pressed': String(sel === k) }, box);
      el('span', { class: 'ql', title: labelOf(k) }, r, labelOf(k));
      const tr = el('span', { class: 'qtr' }, r);
      SEVS.forEach((s) => { if (o[s]) el('i', { style: 'width:' + (o[s] / mx * 100) + '%;background:' + SEV_C[s] }, tr); });
      el('b', null, r, fmtI(o.n));
      bindTip(r, (T) => { tipHead(T, labelOf(k)); SEVS.forEach((s) => { if (o[s]) tipRow(T, SEV_C[s], fmtI(o[s]), t('qa.sev.' + s)); }); tipSep(T); el('div', null, T, t(sel === k ? 'qa.tipOff' : 'qa.tipOn')); });
      r.addEventListener('click', () => { tipHide(); onPick(k); });
    });
  }
  function renderQAHoles(rows) {
    const w = $('qaHoles'); w.innerHTML = '';
    const by = new Map(); rows.forEach((x) => { const h = x.hole || '–'; if (!by.has(h)) by.set(h, { N: 0, E: 0, W: 0, n: 0, s: new Set(), lo: '', hi: '' }); const o = by.get(h); o.n++; o[x.sev]++; if (x.sid) o.s.add(x.sid); if (x.d) { if (!o.lo || x.d < o.lo) o.lo = x.d; if (x.d > o.hi) o.hi = x.d; } });
    const hs = [...by.keys()].sort((a, b) => by.get(b).n - by.get(a).n || a.localeCompare(b));
    if (!hs.length) { el('div', { class: 'empty' }, w, t('noData')); return; }
    const tb = el('table', { class: 'tbl wsum' }, w), thr = el('tr', null, el('thead', null, tb));
    [['col.hole'], ['qa.c.total', 'num'], ['qa.sev.N', 'num'], ['qa.sev.E', 'num'], ['qa.sev.W', 'num'], ['qa.c.samples', 'num'], ['qa.c.dates', 'opt']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb), tot = { n: 0, N: 0, E: 0, W: 0, s: 0 };
    hs.forEach((h) => {
      const o = by.get(h), tr = el('tr', { tabindex: 0, class: QS.hole === h ? 'sel' : null }, body);
      tot.n += o.n; SEVS.forEach((s) => { tot[s] += o[s]; }); tot.s += o.s.size;
      el('td', { class: 'hole' }, tr, h); el('td', { class: 'num' }, tr, fmtI(o.n));
      SEVS.forEach((s) => { const td = el('td', { class: 'num' }, tr, o[s] ? fmtI(o[s]) : ''); if (o[s] && s === 'N') td.classList.add('qn'); });
      el('td', { class: 'num' }, tr, fmtI(o.s.size)); el('td', { class: 'opt nw' }, tr, o.lo ? (o.lo === o.hi ? o.lo : o.lo + ' – ' + o.hi) : '–');
      const go = () => { if (h === '–') return; QS.hole = QS.hole === h ? '' : h; renderQA(); };
      tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
    const ft = el('tr', null, el('tfoot', null, tb)); el('td', null, ft, t('wo.total')); el('td', { class: 'num' }, ft, fmtI(tot.n)); SEVS.forEach((s) => el('td', { class: 'num' }, ft, fmtI(tot[s]))); el('td', { class: 'num' }, ft, fmtI(tot.s)); el('td', { class: 'opt' }, ft, '');
  }
  // Алдааны төрөл бүр: тоо, юу буруу байсан, гүйцэтгэгч хэрхэн зассан (QC Checker-ийн тайлбараас)
  function renderQATypes(rows) {
    const by = new Map();
    rows.forEach((x) => { const k = x.et; if (!by.has(k)) by.set(k, { n: 0, N: 0, E: 0, W: 0, d: new Map(), f: new Map(), tk: new Map() }); const o = by.get(k); o.n++; o[x.sev]++;
      const dd = x.descr && x.descr !== x.et ? x.descr : ''; if (dd) o.d.set(dd, (o.d.get(dd) || 0) + 1);
      const ff = x.fix; if (ff) o.f.set(ff, (o.f.get(ff) || 0) + 1); o.tk.set(x.tk, (o.tk.get(x.tk) || 0) + 1); });
    const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0];
    const cut = (v, n) => (v.length > n ? v.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : v);
    const list = [...by.entries()].sort((a, b) => b[1].n - a[1].n);
    $('qaSub').textContent = '· ' + t('qa.count', fmtI(rows.length));
    const w = $('qaTbl'); w.innerHTML = '';
    if (!list.length) { el('div', { class: 'empty' }, w, t('noData')); return; }
    let h = '<table class="tbl qtyp"><thead><tr><th scope="col">' + escH(t('qa.c.type')) + '</th><th scope="col" class="num">' + escH(t('qa.c.n')) + '</th><th scope="col">' + escH(t('qa.c.what')) + '</th><th scope="col">' + escH(t('qa.c.how')) + '</th><th scope="col">' + escH(t('qa.c.st')) + '</th></tr></thead><tbody>';
    list.forEach(([k, o]) => {
      const d = top(o.d), f = top(o.f), tk = top(o.tk), sv = SEVS.find((s) => o[s]);
      const fx = f ? cut(f[0], 170) : t('qa.fixedGen');
      h += '<tr tabindex="0" data-et="' + escH(k) + '"' + (QS.et === k ? ' class="sel"' : '') + '><td><b>' + escH(k) + '</b><div class="sub">' + escH(tk ? qaTest(tk[0]) : '') + ' · ' + sevBadge(sv) + '</div></td>'
        + '<td class="num">' + fmtI(o.n) + '</td><td class="qwhat">' + escH(d ? cut(d[0], 180) : '–') + '</td><td class="qhow">' + escH(fx) + '</td><td><span class="qdone">' + escH(t('qa.st1.fixed')) + '</span></td></tr>';
    });
    w.innerHTML = h + '</tbody></table>';
    w.querySelectorAll('tr[data-et]').forEach((tr) => { const go = () => { const k = tr.getAttribute('data-et'); QS.et = QS.et === k ? '' : k; renderQA(); }; tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); });
  }
  async function qaExport(kind) {
    const rows = qaSearch(qaScope().filter((x) => qaPass(x))).sort((a, b) => (b.d || '').localeCompare(a.d || '')); if (!rows.length) return;
    const head = ['qa.c.date', 'qa.c.sev', 'col.hole', 'qa.c.sample', 'qa.x.lab', 'qa.c.test', 'qa.x.col', 'qa.x.code', 'qa.c.err', 'qa.x.descr', 'qa.c.val', 'qa.expect', 'qa.fixHow', 'qa.x.file', 'qa.x.cell', 'qa.x.tested', 'qa.checked', 'qa.x.kind', 'qa.x.src', 'qa.x.first', 'qa.x.n'].map((k) => t(k).replace(/:$/, ''));
    const data = rows.map((x) => [x.d, t('qa.sev.' + x.sev), x.hole, x.sid, x.lab, qaTest(x.tk), x.col, x.code, x.et, x.descr, x.xval, x.expect, x.fix, x.xfile, x.cell || (x.xrow || ''), x.tested, x.checked, t('qa.kind.' + x.kind), x.src, x.first, x.n]);
    const per = F.preset === 'all' ? 'all' : /^m:/.test(F.preset) ? F.preset.slice(2) : F.from + '_' + F.to;
    const name = 'lab_qa_' + per + (QS.hole ? '_' + QS.hole : '');
    if (kind === 'csv') {
      const q = (v) => (v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
      saveBlob(new Blob(['\ufeff' + [head].concat(data).map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), name + '.csv');
      return;
    }
    const btn = $('qaXlsx'); btn.disabled = true;
    try {
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet('QC-QA', { views: [{ state: 'frozen', ySplit: 1, xSplit: 4 }] });
      ws.addRow(head).font = { bold: true }; data.forEach((r) => ws.addRow(r));
      ws.columns.forEach((c, i) => { c.width = [11, 9, 13, 22, 12, 14, 12, 10, 30, 40, 14, 26, 32, 18, 10, 16, 16, 14, 26, 16, 6][i] || 12; });
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: head.length } };
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name + '.xlsx');
    } catch (e) { alert(t('exp.err', e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }
  function wireQA() {
    $('qaXlsx').addEventListener('click', () => qaExport('xlsx')); $('qaCsv').addEventListener('click', () => qaExport('csv'));
    $('qaReset').addEventListener('click', () => { Object.assign(QS, { kind: '', test: '', et: '', hole: '', q: '' }); QS.sev = new Set(SEVS); renderQA(); });
  }

  /* ---------------- 4б. Дээжийн бүртгэл (ЭТТ хариу) ---------------- */
  // Sample_Inspection.xlsx → Sample_inspection (notebook цаг тутам). ЭТТ-ийн хариу → ETT_response (зөвхөн нэмэгдэнэ; сүүлийнх нь хүчинтэй)
  let SI = [], SI_ERR = '', SI_AT = null, RESP = new Map(), WOBY = new Map();
  const IS = { st: 'wait', ty: '', q: '', sel: new Set(), vis: [], phv: [], reg: 'all', rq: '', open: new Set(), bulk: false, arm: false };
  const FORM = new Map();   // дээж (эсвэл 'bulk') → бөглөж буй хариу
  const SI_MAX = 300;
  const DEC = ['order', 'existing', 'substitute', 'skip'];
  const QTYPES = ['tri2', 'tri1', 'tri0', 'dsh', 'other'];
  function qType(note) {   // лабын асуултыг төрөлд ангилна
    const n = String(note || '').toLowerCase();
    if (/shear|зүсэлт|шилжээс/.test(n)) return 'dsh';
    if (/(^|[^0-9])2\s*ш?\s*дээж\s*(нь\s*)?(гарах|гарсан|үлдсэн)|(^|[^0-9])2\s*дээж\s*үлдсэн/.test(n)) return 'tri2';
    if (/(^|[^0-9])1\s*ш?\s*дээж\s*(нь\s*)?(гарах|гарсан|үлдсэн)|(^|[^0-9])1\s*дээж\s*үлдсэн/.test(n)) return 'tri1';
    if (/тэнхлэг|тэнхэлг|хөндлөнгийн даралт/.test(n)) return 'tri0';
    return 'other';
  }
  const siHole = (h) => { h = normHole(h); return /^ETSBH/i.test(h) && HOLES.includes('Бусад (ETSBH)') ? 'Бусад (ETSBH)' : h; };
  const sStr = (v) => (v == null ? '' : String(v).trim());
  function ingestSI(rows) {
    SI = (rows || []).map((r) => {
      const a = r.attributes || r, note = sStr(a.note);
      return { oid: a.OBJECTID, hole: siHole(a.hole_id), raw: sStr(a.hole_id), date: sStr(a.insp_date).slice(0, 10), sid: sStr(a.sample_id), lab: sStr(a.lab_code), note,
        no: sStr(a.testing).toLowerCase() === 'no', flag: +a.flag === 1, dup: sStr(a.dup_cm), t1: num(a.room1_t), t2: num(a.room2_t), who: sStr(a.registrar), row: a.row_no || 0, nh: sStr(a.note_hash), qt: qType(note) };
    }).filter((x) => x.sid).sort((p, q) => p.date.localeCompare(q.date) || p.row - q.row);
    WOBY = new Map(); WO.forEach((r) => WOBY.set(r.sid, r));
  }
  function ingestResp(rows) {
    RESP = new Map();
    (rows || []).map((r) => r.attributes || r).sort((p, q) => (p.CreationDate || 0) - (q.CreationDate || 0) || p.OBJECTID - q.OBJECTID).forEach((a) => {
      const sid = sStr(a.sample_id); if (!sid) return;
      const x = { dec: sStr(a.decision), tests: sStr(a.tests).split(',').map((s) => s.trim()).filter(Boolean), cm: sStr(a.comment), nh: sStr(a.note_hash), by: sStr(a.Creator), at: a.CreationDate || null };
      const R = RESP.get(sid) || { hist: [] }; R.hist.push(x); R.last = x; RESP.set(sid, R);
    });
  }
  function siState(x) {   // wait · done · changed (хариулсны дараа асуулт өөрчлөгдсөн)
    const R = RESP.get(x.sid), L = R && R.last;
    if (!L || L.dec === 'reopen') return 'wait';
    return L.nh && x.nh && L.nh !== x.nh ? 'changed' : 'done';
  }
  const siWaiting = (x) => siState(x) !== 'done';
  const siAge = (x) => (x.date ? Math.max(0, dayDiff(x.date, ubDate(Date.now()))) : 0);
  const siWhen = (ms) => (ms ? ubIso(ms).replace('T', ' ') : '');
  function siScope() { const hs = new Set(FHOLES), known = new Set(HOLES); return SI.filter((x) => hs.has(x.hole) || !known.has(x.hole)); }
  const decText = (L) => t('si.d.' + L.dec) + (L.dec === 'substitute' && L.tests.length ? ' → ' + L.tests.map((k) => t('t.' + k)).join(', ') : '');

  function renderInsp() {
    const eb = $('siErr'); eb.hidden = !SI_ERR; eb.textContent = SI_ERR ? t('si.err', SI_ERR) : '';
    $('siSrc').textContent = t('si.src') + (SI_AT ? ' · ' + t('si.at', siWhen(SI_AT)) : '');
    const sc = siScope(), qs = sc.filter((x) => x.flag), wait = qs.filter(siWaiting), done = qs.length - wait.length;
    const box = $('siKpis'); box.innerHTML = '';
    loadPh(); if (ADMIN && !PS.run) psUi();
    kpi(box, t('si.k.reg'), fmtI(sc.length), '', [t('si.k.regSub', fmtI(new Set(sc.map((x) => x.hole)).size))].concat(PH_ST === 'ok' ? [t('si.k.phSub', fmtI(sc.filter(hasPh).length))] : []));
    kpi(box, t('si.k.q'), fmtI(qs.length), '', [t('si.k.qSub')]);
    kpi(box, t('si.k.wait'), fmtI(wait.length), '', [wait.length ? t('si.k.waitSub', fmtI(Math.max(...wait.map(siAge)))) : t('si.k.waitNone')], wait.length ? 'warnk' : 'hero');
    kpi(box, t('si.k.done'), fmtI(done), '', [pctF(done, qs.length)]);
    kpi(box, t('si.k.no'), fmtI(sc.filter((x) => x.no).length), '', [t('si.k.noSub')]);
    renderInspQ(qs); renderInspReg(sc);
  }
  function chipRow(box, keys, cur, label, count, pick) {
    box.innerHTML = '';
    keys.forEach((k) => { const n = count(k); if (n == null) return; const b = el('button', { type: 'button', class: 'wtg', 'aria-pressed': String(cur === k) }, box, label(k) + ' '); el('small', null, b, fmtI(n)); b.addEventListener('click', () => pick(k)); });
  }
  function renderInspQ(qs) {
    const inSt = (x, st) => st === 'all' || (st === 'wait' ? siWaiting(x) : !siWaiting(x));
    chipRow($('siSt'), ['wait', 'done', 'all'], IS.st, (k) => t('si.st.' + k), (k) => qs.filter((x) => inSt(x, k)).length, (k) => { IS.st = k; IS.sel.clear(); IS.bulk = false; renderInsp(); });
    const bySt = qs.filter((x) => inSt(x, IS.st));
    chipRow($('siTy'), QTYPES, IS.ty, (k) => t('si.q.' + k), (k) => { const n = bySt.filter((x) => x.qt === k).length; return n || IS.ty === k ? n : null; }, (k) => { IS.ty = IS.ty === k ? '' : k; IS.sel.clear(); renderInsp(); });
    const q = IS.q.trim().toLowerCase();
    const list = bySt.filter((x) => (!IS.ty || x.qt === IS.ty) && (!q || (x.sid + ' ' + x.lab + ' ' + x.note).toLowerCase().includes(q)));
    const lastAt = (x) => { const R = RESP.get(x.sid); return (R && R.last && R.last.at) || 0; };
    list.sort(IS.st === 'done' ? (a, b) => lastAt(b) - lastAt(a) : (a, b) => a.date.localeCompare(b.date) || a.sid.localeCompare(b.sid));
    // Бөөнөөр хариулах / хаах
    IS.vis = list.filter(siWaiting).map((x) => x.sid);
    const vis = new Set(IS.vis); [...IS.sel].forEach((s) => { if (!vis.has(s)) IS.sel.delete(s); });
    const all = $('siAll'); all.checked = IS.vis.length > 0 && IS.sel.size === IS.vis.length; all.indeterminate = IS.sel.size > 0 && IS.sel.size < IS.vis.length;
    $('siBulk').hidden = !IS.vis.length;
    $('siSelN').textContent = t('si.selN', fmtI(IS.sel.size));
    $('siBulkAns').hidden = !IS.sel.size; $('siBulkClose').hidden = !IS.sel.size;
    $('siBulkClose').textContent = IS.arm ? t('si.closeSure', fmtI(IS.sel.size)) : t('si.close');
    const bf = $('siBulkForm'); bf.innerHTML = ''; bf.hidden = !(IS.bulk && IS.sel.size);
    if (IS.bulk && IS.sel.size) ansForm(bf, null, [...IS.sel]);
    // Асуулгын картууд
    $('siSub').textContent = '· ' + t('si.count', fmtI(list.length));
    const w = $('siList'); w.innerHTML = '';
    if (!list.length) { el('div', { class: 'empty' }, w, SI_ERR ? '–' : t(IS.st === 'wait' && !q && !IS.ty ? 'si.none' : 'si.noMatch')); return; }
    if (window.SUGX) { sugPrep(); if (IS.st !== 'done') window.SUGX.head(w); }
    IS.phv = list.slice(0, 200);
    IS.phv.forEach((x) => qCard(w, x));
  }
  // Санал болгосон хариу (sugx.js) — дүрмээр; зөвхөн маягт бөглөнө, хадгалахгүй
  function sugPrep() {
    window.SUGX.prepare({ api: phApi(), fphUrl: CONFIG.fph, sumQuery, key: phKey, get lang() { return LANG; }, tn: (k) => t('t.' + k), wo: WOBY, si: SI, waiting: SI.filter((x) => x.flag && siWaiting(x)),
      photo: (x) => { const p = photosOf(x)[0]; return p ? () => blobUrl(sizedUrl(p, 1600)).catch(() => blobUrl(p.url)) : null; },
      ready: () => { if (TAB === 'insp') renderInsp(); } });
  }
  function qCard(w, x) {
    const st = siState(x), R = RESP.get(x.sid), L = R && R.last, wo = WOBY.get(x.sid);
    const c = el('article', { class: 'qc' + (st === 'done' ? ' qok' : '') }, w);
    const hd = el('div', { class: 'qh' }, c);
    if (st !== 'done') {
      const cb = el('input', { type: 'checkbox', 'aria-label': t('si.pick', x.sid) }, hd); cb.checked = IS.sel.has(x.sid);
      cb.addEventListener('change', () => { if (cb.checked) IS.sel.add(x.sid); else IS.sel.delete(x.sid); IS.arm = false; renderInsp(); });
    }
    const nm = el('div', { class: 'qn' }, hd);
    const href = window.ETT && window.ETT.sampleHref ? window.ETT.sampleHref(x.sid) : '';
    if (href) el('a', { class: 'ett-slink', href }, nm, x.sid); else el('b', null, nm, x.sid);
    const dep = wo && wo.from != null && wo.to != null ? fmt(wo.from, 2) + '–' + fmt(wo.to, 2) + unitM() : '';
    el('span', { class: 'qm' }, nm, ' · ' + [x.lab, dep, wo && wo.lith, fmtDate(x.date), x.who].filter(Boolean).join(' · '));
    el('span', { class: 'qb ' + (st === 'done' ? 'd' : st === 'changed' ? 'c' : 'l') }, hd, st === 'done' ? t('si.b.done') : st === 'changed' ? t('si.b.changed') : t('si.b.wait', fmtI(siAge(x))));
    el('blockquote', { class: 'qt' }, c, x.note || '–');
    phStrip(c, x);
    if (wo) {
      const ch = el('div', { class: 'qo' }, c); el('span', { class: 'qk' }, ch, t('si.order') + ':');
      TK.forEach((k) => {
        if (!wo.o[k] && !(WO_DONE && wo.d[k])) return;
        const s = !WO_DONE ? 'o' : wo.o[k] && wo.d[k] ? 'd' : wo.o[k] ? 'l' : 'x';
        el('span', { class: 'qtag ' + s, title: t('wo.lg' + s.toUpperCase()) }, ch, t('t.' + k) + (s === 'x' ? ' · ' + t('si.xShort') : ''));
      });
      const extra = WO_DONE ? TK.filter((k) => wo.d[k] && !wo.o[k]) : [];
      if (extra.length && st !== 'done') el('div', { class: 'qhint' }, c, t('si.hint', extra.map((k) => t('t.' + k)).join(', ')));
    } else el('div', { class: 'qo qk' }, c, t('si.noWo'));
    if (L && L.dec !== 'reopen') {
      const d = el('div', { class: 'qa' + (st === 'changed' ? ' old' : '') }, c);
      el('b', null, d, (st === 'changed' ? t('si.prev') : t('si.ett')) + ' ' + decText(L));
      if (L.cm) { el('div', null, d, L.cm); if (window.CUTX) window.CUTX.view(d, L.cm, LANG); }
      el('div', { class: 'qm' }, d, [L.by, siWhen(L.at), R.hist.length > 1 ? t('si.nAns', fmtI(R.hist.length)) : ''].filter(Boolean).join(' · '));
    }
    if (st !== 'done' && window.SUGX) {
      if (!FORM.has(x.sid)) FORM.set(x.sid, { dec: '', tests: new Set(), cm: '' });
      window.SUGX.card(c, x, { form: FORM.get(x.sid), redraw: renderInsp });
    }
    if (st !== 'done' || IS.open.has(x.sid)) ansForm(el('div', { class: 'qf' }, c), x, [x.sid]);
    else { const b = el('button', { type: 'button', class: 'linkbtn qchg', 'data-gt': 'change' }, c, t('si.change')); b.addEventListener('click', () => { IS.open.add(x.sid); renderInsp(); }); }
  }
  function ansForm(box, x, sids) {
    const key = x ? x.sid : 'bulk';
    const f = FORM.get(key) || { dec: '', tests: new Set(), cm: '' }; FORM.set(key, f);
    if (!x) el('div', { class: 'qk' }, box, t('si.bulkFor', fmtI(sids.length)));
    const db = el('div', { class: 'qd' }, box); el('span', { class: 'qk' }, db, t('si.dec'));
    DEC.forEach((k) => { const b = el('button', { type: 'button', class: 'wtg', 'data-gt': k, 'aria-pressed': String(f.dec === k) }, db, t('si.d.' + k)); b.addEventListener('click', () => { f.dec = k; renderInsp(); }); });
    if (f.dec === 'substitute') {
      const tb = el('div', { class: 'qd' }, box); el('span', { class: 'qk' }, tb, t('si.tests'));
      TK.filter((k) => k !== 'prep').forEach((k) => { const b = el('button', { type: 'button', class: 'wtg', 'data-gt': 't-' + k, 'aria-pressed': String(f.tests.has(k)) }, tb, t('t.' + k)); b.addEventListener('click', () => { if (f.tests.has(k)) f.tests.delete(k); else f.tests.add(k); renderInsp(); }); });
    }
    const row = el('div', { class: 'qrow' }, box);
    const ta = el('textarea', { rows: 2, maxlength: 2000, placeholder: t('si.cmPh'), 'aria-label': t('si.cm') }, row); ta.value = f.cm;
    ta.addEventListener('input', () => { f.cm = ta.value; });
    const sv = el('button', { type: 'button', class: 'btn primary', 'data-gt': 'save' }, row, t('si.save'));
    if (x && IS.open.has(x.sid)) { const cx = el('button', { type: 'button', class: 'btn', 'data-gt': 'cancel' }, row, t('cancel')); cx.addEventListener('click', () => { IS.open.delete(x.sid); FORM.delete(key); renderInsp(); }); }
    const msg = el('div', { class: 'qmsg', role: 'status' }, box);
    const bad = (k) => { msg.textContent = t(k); msg.className = 'qmsg err'; };
    sv.addEventListener('click', async () => {
      if (!f.dec) return bad('si.e.dec');
      if (f.dec === 'substitute' && !f.tests.size) return bad('si.e.tests');
      sv.disabled = true; msg.textContent = t('si.saving'); msg.className = 'qmsg';
      try {
        await respAdd(sids.map((sid) => ({ sid, dec: f.dec, tests: f.dec === 'substitute' ? [...f.tests] : [], cm: f.cm.trim() })));
        FORM.delete(key); sids.forEach((s) => { IS.sel.delete(s); IS.open.delete(s); }); if (!x) IS.bulk = false;
        await respReload(); renderInsp();
      } catch (e) { sv.disabled = false; msg.textContent = t('si.e.save', (e && e.message) || e); msg.className = 'qmsg err'; }
    });
  }
  async function respAdd(list) {
    const by = new Map(SI.map((x) => [x.sid, x]));
    const feats = list.map((r) => { const x = by.get(r.sid) || {}; return { attributes: { sample_id: r.sid, hole_id: x.raw || null, decision: r.dec, tests: r.tests.join(',') || null, comment: r.cm ? r.cm.slice(0, 2000) : null, note_hash: x.nh || null } }; });
    for (let i = 0; i < feats.length; i += 100) {
      const d = await API.add(CONFIG.resp, feats.slice(i, i + 100));
      if (!d || d.error) throw new Error((d && d.error && d.error.message) || 'addFeatures');
      const bad = (d.addResults || []).filter((r) => !r.success);
      if (bad.length) throw new Error((bad[0].error && bad[0].error.description) || 'addFeatures');
    }
  }
  async function respReload() { ingestResp(await queryAll(CONFIG.resp, 'OBJECTID')); DQ_CACHE = null; }
  async function siBulkClose(btn) {
    if (!IS.sel.size) return;
    if (!IS.arm) { IS.arm = true; btn.textContent = t('si.closeSure', fmtI(IS.sel.size)); setTimeout(() => { if (IS.arm) { IS.arm = false; if (TAB === 'insp') renderInsp(); } }, 6000); return; }
    IS.arm = false; btn.disabled = true; const m = $('siBulkMsg'); m.textContent = t('si.saving'); m.className = 'qmsg';
    try { await respAdd([...IS.sel].map((sid) => ({ sid, dec: 'closed', tests: [], cm: '' }))); IS.sel.clear(); IS.bulk = false; await respReload(); m.textContent = ''; renderInsp(); }
    catch (e) { m.textContent = t('si.e.save', (e && e.message) || e); m.className = 'qmsg err'; }
    finally { btn.disabled = false; }
  }
  function siRows() {
    const q = IS.rq.trim().toLowerCase();
    return siScope().filter((x) => (IS.reg === 'all' || (IS.reg === 'no' ? x.no : IS.reg === 'ph' ? hasPh(x) : x.flag)) && (!q || (x.sid + ' ' + x.lab + ' ' + x.note + ' ' + x.hole).toLowerCase().includes(q))).slice().reverse();
  }
  function renderInspReg(sc) {
    const cnt = { all: sc.length, no: sc.filter((x) => x.no).length, q: sc.filter((x) => x.flag).length, ph: PH_ST === 'ok' ? sc.filter(hasPh).length : null };
    if (IS.reg === 'ph' && PH_ST !== 'ok') IS.reg = 'all';
    chipRow($('siRegF'), ['all', 'no', 'q', 'ph'], IS.reg, (k) => t('si.r.' + k), (k) => cnt[k], (k) => { IS.reg = k; renderInsp(); });
    const rows = siRows();
    $('siRegSub').textContent = '· ' + t('wo.count', fmtI(rows.length));
    const w = $('siReg'), more = $('siRegMore');
    if (!rows.length) { w.innerHTML = ''; el('div', { class: 'empty' }, w, t('noData')); more.hidden = true; return; }
    const cols = [['col.date'], ['col.hole'], ['wo.c.sample'], ['si.c.ph'], ['wo.c.lab', 'opt'], ['si.c.note'], ['si.c.test'], ['si.c.q'], ['si.c.dup', 'opt'], ['si.c.temp', 'num opt'], ['si.c.who', 'opt']];
    let h = '<table class="tbl dtbl sireg"><thead><tr>' + cols.map(([k, c]) => '<th scope="col"' + (c ? ' class="' + c + '"' : '') + '>' + escH(t(k)) + '</th>').join('') + '</tr></thead><tbody>';
    rows.slice(0, SI_MAX).forEach((x) => {
      const st = x.flag ? siState(x) : '', R = RESP.get(x.sid);
      const qcell = x.flag ? '<span class="qtag ' + (st === 'done' ? 'd' : 'l') + '" title="' + escH(st === 'done' && R ? decText(R.last) : '') + '">' + escH(t(st === 'done' ? 'si.b.done' : 'si.st.wait')) + '</span>' : '';
      h += '<tr><td class="nw">' + escH(fmtDate(x.date)) + '</td><td class="nw">' + escH(x.hole) + '</td><td class="nw">' + escH(x.sid) + '</td><td class="phc" data-k="' + escH(x.sid) + '">' + (PH_ST === 'ok' ? (hasPh(x) || fieldOf(x).length ? '' : '–') : PH_ST === 'load' ? '…' : '') + '</td><td class="nw opt">' + escH(x.lab) + '</td>'
        + '<td class="note2" title="' + escH(x.note) + '">' + escH(x.note.length > 140 ? x.note.slice(0, 140) + '…' : x.note) + '</td>'
        + '<td>' + (x.no ? '<span class="qtag x">' + escH(t('si.no')) + '</span>' : '') + '</td><td>' + qcell + '</td><td class="opt">' + escH(x.dup) + '</td>'
        + '<td class="num opt nw">' + [x.t1, x.t2].map((v) => (v == null ? '–' : fmt(v, 1))).join(' / ') + '</td><td class="opt nw">' + escH(x.who) + '</td></tr>';
    });
    w.innerHTML = h + '</tbody></table>';
    if (PH_ST === 'ok') { const shown = rows.slice(0, SI_MAX), by = new Map(shown.map((x) => [x.sid, x])); w.querySelectorAll('td.phc').forEach((td) => { const x = by.get(td.dataset.k); if (x && (hasPh(x) || fieldOf(x).length)) phThumb(td, x, photosOf(x)[0] || fieldOf(x)[0], shown, 'sm'); }); }
    more.hidden = rows.length <= SI_MAX; more.textContent = t('wo.more', fmtI(SI_MAX));
  }
  async function siExport(kind) {
    const rows = siRows(); if (!rows.length) return;
    const head = [t('col.date'), t('col.hole'), t('wo.c.sample'), t('wo.c.lab'), t('si.c.note'), 'Testing', 'Flag', t('si.c.dup'), t('si.c.temp') + ' 1', t('si.c.temp') + ' 2', t('si.c.who'), t('si.f.dec'), t('si.f.tests'), t('si.f.cm'), t('si.f.by'), t('si.f.at')];
    const data = rows.map((x) => { const R = RESP.get(x.sid), L = R && R.last && R.last.dec !== 'reopen' ? R.last : null;
      return [x.date, x.raw || x.hole, x.sid, x.lab, x.note, x.no ? 'No' : '', x.flag ? 'Yes' : '', x.dup, x.t1, x.t2, x.who, L ? t('si.d.' + L.dec) : '', L ? L.tests.map((k) => t('t.' + k)).join(', ') : '', L ? L.cm : '', L ? L.by : '', L ? siWhen(L.at) : '']; });
    const name = 'sample_register_' + ubDate(Date.now());
    if (kind === 'csv') {
      const q = (v) => (v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
      saveBlob(new Blob(['﻿' + [head].concat(data).map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), name + '.csv');
      return;
    }
    const btn = $('siXlsx'); btn.disabled = true;
    try {
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet('Sample register', { views: [{ state: 'frozen', ySplit: 1, xSplit: 3 }] });
      ws.addRow(head).font = { bold: true }; data.forEach((r) => ws.addRow(r));
      ws.columns.forEach((c, i) => { c.width = [11, 14, 22, 11, 60, 8, 6, 12, 9, 9, 14, 20, 24, 40, 18, 16][i] || 12; });
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: head.length } };
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name + '.xlsx');
    } catch (e) { alert(t('exp.err', e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }

  // Гүйцэтгэгч рүү илгээх хариуны файл — Sample_Inspection.xlsx-ийн бүтцээр (A–K) + ЭТТ-ийн хариуны 5 багана
  const siRepRows = (mode) => { const sc = siScope(); return mode === 'all' ? sc : mode === 'q' ? sc.filter((x) => x.flag) : sc.filter((x) => x.flag && !siWaiting(x)); };
  function siRepMenu(open) {
    const m = $('siRepMenu'); if (!m) return;
    if (open === false || !m.hidden) { m.hidden = true; return; }
    m.innerHTML = '';
    [['done', 'si.rm.done', 'si.rm.doneD'], ['q', 'si.rm.q', 'si.rm.qD'], ['all', 'si.rm.all', 'si.rm.allD']].forEach(([k, a, d]) => {
      const n = siRepRows(k).length, b = el('button', { type: 'button', disabled: n ? null : true }, m); el('b', null, b, t(a)); el('small', null, b, t(d, fmtI(n)));
      b.addEventListener('click', () => { m.hidden = true; siReplyExport(k); });
    });
    m.hidden = false;
    setTimeout(() => { const off = (e) => { if (!m.contains(e.target) && e.target !== $('siRep')) { m.hidden = true; document.removeEventListener('click', off, true); } }; document.addEventListener('click', off, true); }, 0);
  }
  async function siReplyExport(mode) {
    const rows = siRepRows(mode); if (!rows.length) return;
    const btn = $('siRep'); btn.disabled = true;
    try {
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet('Sample Records', { views: [{ state: 'frozen', ySplit: 3, xSplit: 3 }] });
      const head = ['DRILLHOLE ID', 'Date', 'Sample code', 'LAB code', 'Note', 'Testing', 'Flag', 'Duplicate CM', 'Room 1 Temperature, C', 'Room 2 Temperature, C', 'Name /бүртгэсэн нэр/', t('si.f.dec'), t('si.f.tests'), t('si.f.cm'), t('si.f.by'), t('si.f.at')];
      const W = [15.5, 13.7, 21.9, 13.7, 57.7, 10.7, 13, 19.5, 20.1, 13, 22, 22, 24, 44, 18, 17], NEW = 11;
      ws.columns = W.map((w) => ({ width: w }));
      const today = ubDate(Date.now());
      ws.getCell('A1').value = t('si.xTitle'); ws.getCell('A1').font = { bold: true, size: 14 };
      ws.getCell('A2').value = t('si.xSub', today, fmtI(rows.length)); ws.getCell('A2').font = { size: 10, color: { argb: 'FF6B7280' } };
      const hr = ws.getRow(3); hr.values = head; hr.height = 32;
      hr.eachCell((c, i) => { c.font = { bold: true, color: { argb: 'FF1F2937' } }; c.alignment = { wrapText: true, vertical: 'middle' }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i > NEW ? 'FFC8E6C9' : 'FFDCE6F1' } }; c.border = { bottom: { style: 'thin', color: { argb: 'FF9CA3AF' } } }; });
      const cnt = new Map();
      rows.forEach((x) => {
        const R = RESP.get(x.sid), L = R && R.last && R.last.dec !== 'reopen' && !siWaiting(x) ? R.last : null;
        const k = x.flag ? (L ? L.dec : 'wait') : ''; if (k) cnt.set(k, (cnt.get(k) || 0) + 1);
        const r = ws.addRow([x.raw || x.hole, x.date ? new Date(x.date + 'T00:00:00Z') : null, x.sid, x.lab, x.note, x.no ? 'No' : '', x.flag ? 'Yes' : '', x.dup, x.t1, x.t2, x.who,
          L ? t('si.d.' + L.dec) : '', L ? L.tests.map((q) => t('t.' + q)).join(', ') : '', L ? L.cm : '', L ? L.by : '', L && L.at ? siWhen(L.at) : '']);
        r.getCell(2).numFmt = 'yyyy-mm-dd'; r.getCell(5).alignment = { wrapText: true, vertical: 'top' }; r.getCell(14).alignment = { wrapText: true, vertical: 'top' };
        for (let i = NEW + 1; i <= head.length; i++) r.getCell(i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F8F1' } };
        r.eachCell({ includeEmpty: true }, (c) => { if (!c.alignment) c.alignment = { vertical: 'top' }; });
      });
      ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: head.length } };
      const su = wb.addWorksheet(t('si.xSum').slice(0, 31));
      su.columns = [{ width: 30 }, { width: 12 }];
      su.addRow([t('si.xTitle')]).font = { bold: true, size: 13 }; su.addRow([t('si.xSub', today, fmtI(rows.length))]).font = { size: 10, color: { argb: 'FF6B7280' } }; su.addRow([]);
      const sh = su.addRow([t('si.f.dec'), t('si.xN')]); sh.font = { bold: true }; sh.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC8E6C9' } }; });
      let tot = 0; DEC.concat(['closed', 'wait']).forEach((k) => { const n = cnt.get(k) || 0; if (!n) return; tot += n; su.addRow([k === 'wait' ? t('si.xWait') : t('si.d.' + k), n]); });
      su.addRow([t('si.xTotal'), tot]).font = { bold: true };
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Sample_Inspection_ETT_hariu_' + today + '.xlsx');
    } catch (e) { alert(t('exp.err', e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }

  /* ---- Дээжийн зураг (00.Sample Inspection → хавсралт) ---- */
  // Зураг нь дээжийн QR код (эсвэл лабын дугаар)-аар холбогдоно. Табыг анх нээхэд л ачаална.
  let PH = new Map(), PHN = new Map(), PHF = new Map(), PH_ST = 'idle', PH_STALE = false, PH_BUSY = false;   // PH_ST: idle · load · ok · err
  const BLOBS = new Map();
  const phKey = (s) => sStr(s).toUpperCase();
  const phApi = () => (window.LP_FIXTURE && window.LP_FIXTURE.phApi) || API;
  // Шинэ хүснэгтэд байвал түүнийг, үгүй бол хуучныг харуулна
  const photosOf = (x) => (x.lab && PHN.get(phKey(x.lab))) || PH.get(phKey(x.sid)) || (x.lab ? PH.get('L:' + phKey(x.lab)) : null) || [];
  const hasPh = (x) => photosOf(x).length > 0;
  const fieldOf = (x) => PHF.get(phKey(x.sid)) || [];
  const groupOf = (x, p) => (p.src === 'field' ? fieldOf(x) : photosOf(x));
  async function phRows(A, url, fields, oid) {
    let off = 0, rows = [];
    for (let g = 0; g < 40; g++) {
      const d = await A.get(url + '/query', { where: '1=1', outFields: fields, orderByFields: oid, resultOffset: off, resultRecordCount: 1000, returnGeometry: false });
      if (d.error) throw new Error(d.error.message || 'query');
      const fs = d.features || []; rows = rows.concat(fs.map((f) => f.attributes || f));
      if (!d.exceededTransferLimit || !fs.length) break; off += fs.length;
    }
    return rows;
  }
  async function phAtt(A, url, ids, take) {   // хавсралтын жагсаалт (250-аар)
    for (let i = 0; i < ids.length; i += 250) {
      const d = await A.get(url + '/queryAttachments', { objectIds: ids.slice(i, i + 250).join(','), returnMetadata: false });
      if (d.error) throw new Error(d.error.message || 'queryAttachments');
      (d.attachmentGroups || []).forEach((g) => take(g.parentObjectId, (g.attachmentInfos || []).filter((x) => /^image\//i.test(x.contentType || 'image/')).sort((p, q) => p.id - q.id)));
    }
  }
  const vOrd = (v) => (!v ? 0 : /^d$/i.test(v) ? 1 : 2);
  async function loadPh() {
    const A = phApi(); if (!A || PH_BUSY || ((PH_ST === 'ok' || PH_ST === 'err') && !PH_STALE)) return;
    const prev = PH_ST; PH_STALE = false; PH_BUSY = true; if (prev !== 'ok') PH_ST = 'load';
    const soft = (p) => p.then(() => true).catch((e) => { if (window.console) console.warn('sample photos:', (e && e.message) || e); return false; });
    const M = new Map(), N = new Map(), put = (map, k, ps) => { if (!k || k === 'L:') return; map.set(k, (map.get(k) || []).concat(ps)); };
    const oldSrc = soft((async () => {   // хуучин (Survey123-ын хавсралт): QR код эсвэл лабын №-оор
      const rows = await phRows(A, CONFIG.sph, 'objectid,qr_code_1,lab_code_1', 'objectid'), by = new Map(rows.map((a) => [a.objectid, a]));
      await phAtt(A, CONFIG.sph, rows.map((a) => a.objectid), (oid, infos) => {
        const a = by.get(oid); if (!a || !infos.length) return;
        const ps = infos.map((x) => ({ id: x.id, name: x.name, v: '', url: CONFIG.sph + '/' + oid + '/attachments/' + x.id }));
        put(M, phKey(a.qr_code_1), ps); put(M, 'L:' + phKey(a.lab_code_1), ps);
      });
    })());
    const newSrc = soft((async () => {   // шинэ (Sample_photos): лабын №-оор
      const rows = await phRows(A, CONFIG.phot, 'OBJECTID,lab_code,variant,file_name', 'OBJECTID'), by = new Map(rows.map((a) => [a.OBJECTID, a]));
      await phAtt(A, CONFIG.phot, rows.map((a) => a.OBJECTID), (oid, infos) => {
        const a = by.get(oid); if (!a || !infos.length) return; const x = infos[infos.length - 1];
        put(N, phKey(a.lab_code), [{ id: x.id, name: sStr(a.file_name) || x.name, v: sStr(a.variant), url: CONFIG.phot + '/' + oid + '/attachments/' + x.id }]);
      });
      N.forEach((ps) => ps.sort((p, q) => vOrd(p.v) - vOrd(q.v) || p.name.localeCompare(q.name)));
    })());
    const FM = new Map();
    const fieldSrc = soft((async () => {   // дээж авах үеийн зураг: зөвхөн бүртгэлд байгаа дээжийнх
      const want = new Set(SI.map((x) => phKey(x.sid)));
      const rows = (await phRows(A, CONFIG.fph, 'objectid,sample_id', 'objectid')).filter((a) => want.has(phKey(a.sample_id)));
      const by = new Map(rows.map((a) => [a.objectid, a]));
      await phAtt(A, CONFIG.fph, rows.map((a) => a.objectid), (oid, infos) => {
        const a = by.get(oid); if (!a || !infos.length) return;
        put(FM, phKey(a.sample_id), infos.map((x) => ({ id: x.id, name: x.name, v: '', src: 'field', url: CONFIG.fph + '/' + oid + '/attachments/' + x.id })));
      });
    })());
    const [okOld, okNew, okField] = await Promise.all([oldSrc, newSrc, fieldSrc]);
    if (okField) PHF = FM;
    if (okOld || okNew || okField) { PH = M; PHN = N; PH_ST = 'ok'; } else if (prev !== 'ok') PH_ST = 'err';
    PH_BUSY = false;
    if (TAB === 'insp') renderInsp();
  }
  function blobUrl(url) {
    if (BLOBS.has(url)) return BLOBS.get(url);
    const pr = phApi().blob(url).then((b) => { if (b && b.type && !/^image\//i.test(b.type)) throw new Error('not image'); return URL.createObjectURL(b); });
    pr.catch(() => BLOBS.delete(url)); BLOBS.set(url, pr); return pr;
  }
  const sizedUrl = (p, w) => p.url + (p.url.includes('?') ? '&' : '?') + 'w=' + w;
  let lazyObs = null;
  function lazyImg(box, p, w) {
    const ph = el('div', { class: 'ph-ph' }, box, '…');
    const load = () => {
      blobUrl(sizedUrl(p, w)).catch(() => blobUrl(p.url)).then((u) => {
        const img = el('img', { alt: '', decoding: 'async' }); img.onload = () => ph.remove(); img.onerror = () => { img.remove(); ph.textContent = '×'; }; img.src = u; box.appendChild(img);
      }).catch(() => { ph.textContent = '×'; });
    };
    if (!('IntersectionObserver' in window)) { load(); return; }
    if (!lazyObs) lazyObs = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { lazyObs.unobserve(e.target); if (e.target.__load) e.target.__load(); } }), { rootMargin: '300px' });
    box.__load = load; lazyObs.observe(box);
  }
  // Дараалал: дээж бүрийн талбайн зураг → лабд хүлээн авахад авсан зураг
  const phItems = (list) => { const it = []; list.forEach((x) => fieldOf(x).concat(photosOf(x)).forEach((p) => it.push({ p, x }))); return it; };
  function phThumb(parent, x, p, list, size) {
    const ps = fieldOf(x).concat(photosOf(x));
    const b = el('button', { class: 'thumb' + (size ? ' ' + size : ''), type: 'button', 'aria-label': t('si.phOf', x.sid) }, parent);
    lazyImg(b, p, size === 'sm' ? 240 : 400);
    if (size === 'sm' && ps.length > 1) el('span', { class: 'n' }, b, String(ps.length));
    b.addEventListener('click', () => { const items = phItems(list); openPhotos(items, Math.max(0, items.findIndex((it) => it.p === p))); });
  }
  function phStrip(c, x) {
    const fp = fieldOf(x), lp = photosOf(x); if (!fp.length && !lp.length) return;
    const s = el('div', { class: 'qph' }, c);
    [[fp, 'si.phField', 'f'], [lp, 'si.phLab', 'l']].forEach(([ps, k, cls]) => {
      if (!ps.length) return;
      const g = el('div', { class: 'qpg ' + cls }, s); el('div', { class: 'qpl' }, g, t(k) + (ps.length > 1 ? ' · ' + ps.length : ''));
      const r = el('div', { class: 'qpr' }, g); ps.slice(0, 6).forEach((p) => phThumb(r, x, p, IS.phv || [x], ''));
    });
  }
  let PV = { items: [], i: 0 };
  function openPhotos(items, i) { if (!items.length) return; PV = { items, i }; showPhoto(); const d = $('photoDlg'); if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
  function showPhoto() {
    const it = PV.items[PV.i]; if (!it) return; const x = it.x, ps = groupOf(x, it.p), k = ps.indexOf(it.p);
    $('photoTtl').textContent = [x.sid, x.lab, x.hole].filter(Boolean).join(' · ') + ' · ' + t(it.p.src === 'field' ? 'si.phField' : 'si.phLab') + (ps.length > 1 ? ' ' + t('ph.n', k + 1, ps.length) : '');
    $('photoCount').textContent = PV.items.length > 1 ? t('ph.n', PV.i + 1, PV.items.length) : '';
    $('photoNote').textContent = [it.p.name, fmtDate(x.date), x.who, x.note].filter(Boolean).join(' · ');
    $('photoPrev').disabled = PV.i <= 0; $('photoNext').disabled = PV.i >= PV.items.length - 1;
    const box = $('photoBox'); box.innerHTML = ''; const ph = el('div', { class: 'ph-ph' }, box, t('ph.loading'));
    blobUrl(sizedUrl(it.p, 1600)).catch(() => blobUrl(it.p.url)).then((u) => { if (PV.items[PV.i] !== it) return; ph.remove(); el('img', { alt: x.sid, src: u }, box); }).catch(() => { ph.textContent = t('ph.err'); });
    const nx = PV.items[PV.i + 1]; if (nx) blobUrl(sizedUrl(nx.p, 1600)).catch(() => {});
  }
  async function photoFull(btn) {
    const it = PV.items[PV.i]; if (!it) return; btn.disabled = true;
    try { const b = await phApi().blob(it.p.url); saveBlob(b, it.p.name || (it.x.sid + '.jpg')); }
    catch (e) { $('photoNote').textContent = t('ph.err'); } finally { btn.disabled = false; }
  }
  function wirePhotos() {
    const d = $('photoDlg');
    $('photoClose').addEventListener('click', () => d.close());
    $('photoPrev').addEventListener('click', () => { if (PV.i > 0) { PV.i--; showPhoto(); } });
    $('photoNext').addEventListener('click', () => { if (PV.i < PV.items.length - 1) { PV.i++; showPhoto(); } });
    $('photoFull').addEventListener('click', (e) => photoFull(e.currentTarget));
    d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') $('photoPrev').click(); if (e.key === 'ArrowRight') $('photoNext').click(); });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    $('psGo').addEventListener('click', () => psRun(false));
    $('psPick').addEventListener('click', () => psRun(true));
    $('psStop').addEventListener('click', () => { PS.stop = true; $('psStop').disabled = true; setTimeout(() => { $('psStop').disabled = false; }, 1500); });
  }

  /* ---- Зураг шинэчлэх (зөвхөн админ): компьютер дээрх OneDrive хавтас → Sample_photos ----
     Хөтөч (Chrome/Edge) компьютерийн хавтсыг шууд уншина (File System Access). OneDrive-ийн
     «Files On-Demand» файлыг уншихад OneDrive өөрөө татаж өгнө. Нэвтрэлт нь сайтын одоогийн
     нэвтрэлт — нууц үг, токен хадгалахгүй. Шинэ/өөрчлөгдсөн зургийг багасгаад хавсаргана. */
  const PS = { run: false, stop: false, errs: [] };
  const PS_RE = /^(\d{5}_\d{3})(?:_(.+))?\.(jpe?g|png)$/i;
  const isInsp = (n) => /sample\s*insp/i.test(n || '');
  function idb(op, val, key) {
    key = key || 'dir';
    return new Promise((ok, no) => {
      if (!window.indexedDB) { no(new Error('idb')); return; }
      const rq = indexedDB.open('lp_photo', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('h');
      rq.onerror = () => no(rq.error);
      rq.onsuccess = () => {
        try { const st = rq.result.transaction('h', op === 'get' ? 'readonly' : 'readwrite').objectStore('h'), r = op === 'get' ? st.get(key) : st.put(val, key); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }
        catch (e) { no(e); }
      };
    });
  }
  const fsPick = () => (window.LP_FIXTURE && window.LP_FIXTURE.pickDir) || (window.showDirectoryPicker ? () => window.showDirectoryPicker({ id: 'ett-sample-photos', mode: 'read' }) : null);
  async function psDir(forcePick) {
    let h = null;
    if (!forcePick) { try { h = await idb('get'); } catch (e) { h = null; } }
    if (h && h.queryPermission) {
      let st = await h.queryPermission({ mode: 'read' });
      if (st !== 'granted') st = await h.requestPermission({ mode: 'read' });
      if (st !== 'granted') throw new Error(t('ps.e.perm'));
    }
    if (!h) { h = await fsPick()(); try { await idb('put', h); } catch (e) { /* хадгалж чадахгүй бол дараа дахин сонгоно */ } }
    store.set('ps_dir', h.name || '');
    return h;
  }
  async function psScan(root, tick) {
    const out = [];
    async function walk(dir, path, depth, ins) {
      for await (const [name, h] of dir.entries()) {
        if (PS.stop) return;
        if (h.kind === 'directory') { if (depth < 5) await walk(h, path.concat(name), depth + 1, ins >= 0 ? ins : (isInsp(name) ? path.length : -1)); }
        else if (ins >= 0 && /\.(jpe?g|png)$/i.test(name)) {
          const hole = ins > 0 ? path[ins - 1] : (isInsp(root.name) ? '' : (root.name || ''));
          out.push({ h, name, hole, key: name.toLowerCase() });   // файлын нэр (лабын №) давтагддаггүй тул түлхүүр нь нэр
          if (out.length % 100 === 0) tick(out.length);
        }
      }
    }
    await walk(root, [], 0, isInsp(root.name) ? 0 : -1);
    return out;
  }
  async function psShrink(file) {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, CONFIG.phMax / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h); if (bmp.close) bmp.close();
    const blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('jpeg'))), 'image/jpeg', 0.86));
    return { blob, w, h };
  }
  const psChk = (d, what) => { if (!d || d.error) throw new Error((d && d.error && (d.error.message || (d.error.details || []).join(' '))) || what); return d; };
  function psHole(name) {   // нэг цооногийн хавтсыг сонгосон үед цооногийг лабын №-оос олно
    const m = /^(\d{5})_/.exec(name); if (!m) return '';
    const h = HOLES.find((x) => x.includes(m[1])) || (SI.find((x) => x.lab.startsWith(m[1] + '_')) || {}).raw; return h || '';
  }
  async function psOne(A, it, row) {
    const file = it.file, img = await psShrink(file), m = PS_RE.exec(it.name);
    const attrs = { photo_key: it.name, hole_dir: it.hole || psHole(it.name), lab_code: m ? m[1] : it.name.replace(/\.[^.]+$/, ''), variant: m && m[2] ? m[2] : null, file_name: it.name,
      file_size: file.size, file_mtime: file.lastModified, img_w: img.w, img_h: img.h, uploaded: Date.now() };
    const att = () => { const fd = new FormData(); fd.append('attachment', img.blob, it.name.replace(/\.[^.]+$/, '') + '.jpg'); return fd; };
    if (!row) {
      const d = psChk(await A.post(CONFIG.phot + '/addFeatures', { features: JSON.stringify([{ attributes: attrs }]) }), 'addFeatures');
      const r = (d.addResults || [])[0]; if (!r || !r.success) throw new Error((r && r.error && r.error.description) || 'addFeatures');
      try { const a = psChk(await A.form(CONFIG.phot + '/' + r.objectId + '/addAttachment', att()), 'addAttachment'); if (!a.addAttachmentResult || !a.addAttachmentResult.success) throw new Error('addAttachment'); }
      catch (e) { await A.post(CONFIG.phot + '/deleteFeatures', { objectIds: String(r.objectId) }).catch(() => {}); throw e; }
      return 'add';
    }
    const ai = psChk(await A.get(CONFIG.phot + '/' + row.OBJECTID + '/attachments', {}), 'attachments').attachmentInfos || [];
    const fd = att(); let a;
    if (ai.length) { fd.append('attachmentId', String(ai[ai.length - 1].id)); a = psChk(await A.form(CONFIG.phot + '/' + row.OBJECTID + '/updateAttachment', fd), 'updateAttachment'); if (!a.updateAttachmentResult || !a.updateAttachmentResult.success) throw new Error('updateAttachment'); }
    else { a = psChk(await A.form(CONFIG.phot + '/' + row.OBJECTID + '/addAttachment', fd), 'addAttachment'); if (!a.addAttachmentResult || !a.addAttachmentResult.success) throw new Error('addAttachment'); }
    attrs.OBJECTID = row.OBJECTID;
    psChk(await A.post(CONFIG.phot + '/updateFeatures', { features: JSON.stringify([{ attributes: attrs }]) }), 'updateFeatures');
    return 'upd';
  }
  function psUi() {
    const last = store.get('ps_last', null), dir = store.get('ps_dir', '');
    $('psDir').textContent = (dir ? t('ps.dir', dir) : t('ps.noDir')) + (last && last.at ? ' · ' + t('ps.last', ubIso(last.at).replace('T', ' ')) : '');
    $('psGo').disabled = PS.run || !API && !(window.LP_FIXTURE && window.LP_FIXTURE.phApi); $('psPick').disabled = PS.run; $('psStop').hidden = !PS.run;
    if (!PS.run && !fsPick()) { $('psGo').disabled = true; $('psPick').disabled = true; psMsg(t('ps.e.browser'), 'err'); }
  }
  function psMsg(txt, cls) { const m = $('psMsg'); m.textContent = txt || ''; m.className = 'psmsg' + (cls ? ' ' + cls : ''); }
  function psBar(f) { const b = $('psBar'); b.hidden = f == null; if (f != null) b.firstElementChild.style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + '%'; }
  function psErrs() {
    const ul = $('psErr'); ul.innerHTML = ''; ul.hidden = !PS.errs.length; if (!PS.errs.length) return;
    el('li', { class: 'h' }, ul, t('ps.e.n', fmtI(PS.errs.length)));
    PS.errs.slice(0, 12).forEach((e) => el('li', null, ul, e));
  }
  const psLeave = (e) => { e.preventDefault(); e.returnValue = t('ps.leave'); return e.returnValue; };
  async function psRun(forcePick) {
    if (PS.run) return;
    const A = phApi(); if (!A || !fsPick()) { psUi(); return; }
    PS.run = true; PS.stop = false; PS.errs = []; psErrs(); psUi(); psBar(null);
    window.addEventListener('beforeunload', psLeave);
    let nAdd = 0, nUpd = 0, done = 0, todo = [];
    try {
      const root = await psDir(forcePick); psUi();
      psMsg(t('ps.scan', 0));
      const files = await psScan(root, (n) => psMsg(t('ps.scan', fmtI(n))));
      if (PS.stop) throw new Error('stop');
      if (!files.length) throw new Error(t('ps.e.none'));
      psMsg(t('ps.cmp'));
      const rows = await phRows(A, CONFIG.phot, 'OBJECTID,photo_key,file_size,file_mtime', 'OBJECTID'), have = new Map();
      rows.forEach((r) => have.set(sStr(r.photo_key).split('/').pop().toLowerCase(), r));
      const seen = new Set();
      for (let i = 0; i < files.length; i++) {
        const it = files[i]; if (seen.has(it.key)) continue; seen.add(it.key);
        it.file = await it.h.getFile();
        const r = have.get(it.key);
        if (!r) todo.push({ it, row: null });
        else if (+r.file_size !== it.file.size || Math.abs((+r.file_mtime || 0) - it.file.lastModified) > 2000) todo.push({ it, row: r });
        if (i % 200 === 0) psMsg(t('ps.cmp') + ' ' + fmtI(i) + '/' + fmtI(files.length));
      }
      const nNew = todo.filter((x) => !x.row).length, missing = [...have.keys()].filter((k) => !seen.has(k)).length;
      const plan = t('ps.plan', fmtI(seen.size), fmtI(nNew), fmtI(todo.length - nNew)) + (missing ? ' · ' + t('ps.missing', fmtI(missing)) : '');
      if (!todo.length) { psMsg(t('ps.none', fmtI(seen.size)) + (missing ? ' ' + t('ps.missing', fmtI(missing)) : ''), 'ok'); store.set('ps_last', { at: Date.now(), n: 0 }); return; }
      const t0 = Date.now(); let next = 0;
      const show = (name) => {
        const el2 = (Date.now() - t0) / 1000, left = done ? Math.ceil(el2 / done * (todo.length - done) / 60) : null;
        psMsg(plan + '\n' + t('ps.up', fmtI(done), fmtI(todo.length), name || '') + (left != null && done >= 3 ? ' · ' + t('ps.eta', fmtI(left)) : '')); psBar(done / todo.length);
      };
      show('');
      const worker = async () => {
        while (!PS.stop && next < todo.length) {
          const job = todo[next++], nm = job.it.hole + '/' + job.it.name;
          try { const r = await psOne(A, job.it, job.row); if (r === 'add') nAdd++; else nUpd++; }
          catch (e) { PS.errs.push(nm + ' — ' + ((e && e.message) || e)); psErrs(); }
          job.it.file = null; done++; show(nm);
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      store.set('ps_last', { at: Date.now(), n: nAdd + nUpd });
      if (PS.stop) psMsg(t('ps.stopped', fmtI(done), fmtI(todo.length)), 'warn');
      else psMsg(t('ps.done', fmtI(nAdd), fmtI(nUpd), fmtI(PS.errs.length), fmtI(rows.length + nAdd)), PS.errs.length ? 'warn' : 'ok');
    } catch (e) {
      const msg = (e && e.message) || String(e);
      if (msg === 'stop') psMsg(t('ps.stopped', fmtI(done), fmtI(todo.length)), 'warn');
      else if (e && e.name === 'AbortError') psMsg('');   // хавтас сонгохоо болисон
      else psMsg(t('ps.e.fail', msg), 'err');
    } finally {
      PS.run = false; window.removeEventListener('beforeunload', psLeave); psUi();
      if (nAdd + nUpd) { PH_STALE = true; loadPh(); }
      if (!PS.errs.length && !PS.stop) setTimeout(() => { if (!PS.run) psBar(null); }, 4000);
    }
  }

  /* ================= Нэгдсэн хүснэгт (Summary Sheet_all.xlsx → Lab_Summary) =================
     Мөр бүр: туршилт × дээж; үндсэн талбарууд тусдаа, Excel-ийн бүх багана `data` (JSON)-д.
     Сайт эхлээд үндсэн талбаруудыг (хөнгөн) ачаална; багануудыг туршилт сонгоход л татна.
     Хүснэгтийг «Summary Sheet → Lab_Summary» notebook өдөр бүр OneDrive-ийн файлаас шинэчилнэ. */
  const SUMT = [
    { k: 'prep', sh: /prep/i, main: /^overall_check$/i, cat: true },
    { k: 'dens', sh: /dens/i, main: /^den_dr$/i, sym: 'ρd', unit: 'g/cm³' },
    { k: 'mc', sh: /moist(?!.*sen)/i, main: /^w%$/i, sym: 'w', unit: '%' },
    { k: 'sg', sh: /\bsg\b|specific/i, main: /^ssd$/i, sym: 'SG', unit: '' },
    { k: 'bts', sh: /tens/i, main: /^max_str$/i, sym: 'σt', unit: 'MPa' },
    { k: 'ucs', sh: /ucs/i, main: /^max_str$/i, sym: 'σc', unit: 'MPa' },
    { k: 'tri', sh: /triax/i, main: /friction/i, sym: 'φ', unit: '°' },
    { k: 'dsh', sh: /shear/i, main: /^ang_sh$/i, sym: 'φ', unit: '°' },
    { k: 'slk', sh: /slake/i, main: /^index_2$/i, sym: 'Id2', unit: '%' },
    { k: 'msn', sh: /sen/i, main: /^rating$/i, sym: 'R', unit: '' }
  ];
  const SUMK = SUMT.map((x) => x.k), SUMBY = Object.fromEntries(SUMT.map((x) => [x.k, x]));
  const SUM_SHEET_ORDER = ['prep', 'dens', 'msn', 'mc', 'sg', 'bts', 'ucs', 'tri', 'dsh', 'slk'];   // «sen»-ийг «moist»-оос өмнө шалгана
  const sumTestOfSheet = (name) => { const k = SUM_SHEET_ORDER.find((q) => SUMBY[q].sh.test(name)); return k ? SUMBY[k] : null; };
  const SUM_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2'], SUM_OTHER = '#a3acb4';
  const SUM_STD = /^(sam_id|sample_id|sample id|lab_id|hole[_ ]?id|hole id|driilhole_id|drillhole_id|from|to|lith|s_date|t_date|test_date|date|tested|prepared|checked|qc)$/i;
  const SM = { st: 'idle', err: '', rows: [], test: 'all', lith: '', hole: '', q: '', color: 'hole', param: {}, log: {}, lim: 300, data: {}, dataSt: {}, at: 0, colOf: {}, period: 'year', holes: null, liths: null, view: 'card', samp: 'all', fbOpen: false };
  const SUM_FAM = { prep: 'prep', dens: 'phys', mc: 'phys', sg: 'phys', bts: 'str', ucs: 'str', tri: 'str', dsh: 'str', slk: 'dur', msn: 'dur' };
  const SUM_FC = { prep: '#8a5cd1', phys: '#2a7fd4', str: '#e07b24', dur: '#1f9e74' };
  const normSumHole = (h) => String(h || '').trim().replace(/-GT$/i, '');

  async function sumQuery(where, fields) {
    const A = phApi(); let off = 0, out = [];
    for (let g = 0; g < 60; g++) {
      const d = await A.get(CONFIG.sum + '/query', { where, outFields: fields, orderByFields: 'OBJECTID', resultOffset: off, resultRecordCount: 2000, returnGeometry: false });
      if (d.error) throw new Error(d.error.message || 'query');
      const fs = d.features || []; out = out.concat(fs.map((f) => f.attributes || f));
      if (!d.exceededTransferLimit || !fs.length) break; off += fs.length;
    }
    return out;
  }
  const msDay = (ms) => (ms == null ? '' : new Date(ms).toISOString().slice(0, 10));
  async function loadSum(force) {
    if (SM.st === 'load' || (SM.st === 'ok' && !force) || !phApi()) return;
    SM.st = 'load'; SM.err = '';
    try {
      const a = await sumQuery('1=1', 'OBJECTID,test,sample_id,lab_id,hole_id,from_m,to_m,lith,s_date,t_date,tested,checked,qc,main_val,src_mtime');
      let at = 0;
      SM.rows = a.filter((x) => SUMBY[x.test] && x.sample_id).map((x) => {
        if (x.src_mtime > at) at = x.src_mtime;
        return { oid: x.OBJECTID, k: x.test, sid: sStr(x.sample_id), lab: sStr(x.lab_id), hole: normSumHole(sStr(x.hole_id) || sStr(x.sample_id).split('-')[0]), fr: x.from_m, to: x.to_m,
          lith: sStr(x.lith).toUpperCase(), td: msDay(x.t_date), sd: msDay(x.s_date), tested: sStr(x.tested), checked: sStr(x.checked), qc: sStr(x.qc), v: x.main_val };
      });
      SM.at = at; SM.data = {}; SM.dataSt = {};
      // Өнгө: нийт бичлэгээр хамгийн олон 7 цооног / литологи — шүүлтүүрээр өөрчлөгдөхгүй
      const top = (key) => { const c = new Map(); SM.rows.forEach((r) => { if (r[key]) c.set(r[key], (c.get(r[key]) || 0) + 1); }); return new Map([...c.entries()].sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0])).slice(0, 7).map(([n], i) => [n, SUM_COLORS[i]])); };
      SM.colOf = { hole: top('hole'), lith: top('lith') };
      SM.st = 'ok';
    } catch (e) { SM.st = 'err'; SM.err = (e && e.message) || String(e); }
    if (window.SUMTAB) { window.SUMTAB.state.cache = {}; window.SUMTAB.state.stat = {}; }
    RL.st = 'idle'; QX.st = 'idle';
    if (TAB === 'sum') renderSum(); else if (TAB === 'rel') renderRel(); else if (TAB === 'qcx') renderQcx(); else if (TAB === 'pdf') renderPdf(); else if (TAB === 'left') renderLeft();
  }
  async function sumLoadData(k) {   // тухайн туршилтын бүх багана
    if (SM.dataSt[k] === 'ok' || SM.dataSt[k] === 'load') return;
    SM.dataSt[k] = 'load';
    try {
      const a = await sumQuery("test = '" + k + "'", 'OBJECTID,data');
      a.forEach((x) => { try { SM.data[x.OBJECTID] = JSON.parse(x.data || '{}'); } catch (e) { SM.data[x.OBJECTID] = {}; } });
      SM.dataSt[k] = 'ok';
    } catch (e) { SM.dataSt[k] = 'err'; }
    if (TAB === 'sum') renderSum();
  }
  const sumTest = (k) => t('sm.t.' + k);
  const sumMainLbl = (T) => T.cat ? t('sm.check') : T.sym + (T.unit ? ', ' + T.unit : '');
  function sumScope(skipLith) {
    const today = ubDate(Date.now());
    let from = '';
    if (SM.period === '30') from = addDays(today, -29);
    else if (SM.period === '90') from = addDays(today, -89);
    else if (SM.period === 'year') from = today.slice(0, 4) + '-01-01';
    return SM.rows.filter((r) => {
      if (SM.holes && SM.holes.size && !SM.holes.has(r.hole)) return false;
      if (!skipLith && SM.liths && SM.liths.size && !SM.liths.has(r.lith)) return false;
      if (SM.hole && r.hole !== SM.hole) return false;
      if (SM.lith && !skipLith && r.lith !== SM.lith) return false;
      if (SM.period !== 'all') { if (!r.td || r.td < from || r.td > today) return false; }
      return true;
    });
  }
  function sumBase() {
    return SM.rows.filter((r) => {
      if (SM.holes && SM.holes.size && !SM.holes.has(r.hole)) return false;
      if (SM.liths && SM.liths.size && !SM.liths.has(r.lith)) return false;
      return true;
    });
  }
  function fmtV(v) {
    if (v == null || v === '') return '';
    if (typeof v !== 'number') return String(v);
    const a = Math.abs(v), d = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 1 : a >= 1 ? 2 : a === 0 ? 0 : 3;
    return v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
  }
  const depthTxt = (r) => (r.fr != null ? fmtV(r.fr) + (r.to != null ? '–' + fmtV(r.to) : '') : '');
  const qnt = (s, p) => { if (!s.length) return null; const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
  function stats(vals) {
    const s = vals.filter((v) => typeof v === 'number' && isFinite(v)).sort((a, b) => a - b); if (!s.length) return null;
    return { n: s.length, min: s[0], max: s[s.length - 1], q1: qnt(s, 0.25), med: qnt(s, 0.5), q3: qnt(s, 0.75), mean: s.reduce((a, b) => a + b, 0) / s.length, p02: qnt(s, 0.02), p98: qnt(s, 0.98) };
  }
  function niceTicks(a, b, n) {
    if (!(b > a)) { b = a + 1; }
    const step0 = (b - a) / (n || 5), mag = Math.pow(10, Math.floor(Math.log10(step0))), f = step0 / mag;
    const step = (f >= 5 ? 10 : f >= 2 ? 5 : f >= 1 ? 2 : 1) * mag, lo = Math.floor(a / step) * step, hi = Math.ceil(b / step) * step, out = [];
    for (let v = lo; v <= hi + step / 2; v += step) out.push(+v.toPrecision(10));
    return out;
  }
  const lithName = (c) => { const k = 'sm.lith.' + c, v = t(k); return v === k ? '' : v; };
  const holeRank = (h) => { const i = HOLES.indexOf(h); return i < 0 ? 1e4 : i; };
  const sumSort = (a, b) => holeRank(a.hole) - holeRank(b.hole) || a.hole.localeCompare(b.hole) || (a.fr == null ? 1e9 : a.fr) - (b.fr == null ? 1e9 : b.fr) || a.sid.localeCompare(b.sid);
  const sumColor = (r) => (SM.colOf[SM.color] && SM.colOf[SM.color].get(SM.color === 'hole' ? r.hole : r.lith)) || SUM_OTHER;

  const sumQcN = (rs) => rs.filter((r) => r.qc).length;
  const sumPct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const sumFam = (k) => SUM_FAM[k] || 'phys';
  function sumBetween(rows, a, b) { return rows.filter((r) => r.td && r.td >= a && r.td <= b).length; }

  function renderSumV1() {   // хуучин загвар — ашиглахгүй
    const err = $('smErr'); err.hidden = SM.st !== 'err'; if (SM.st === 'err') err.textContent = t('sm.err', SM.err);
    if (SM.st === 'idle') { loadSum(); }
    if (SM.st !== 'ok') { $('smBody').hidden = true; $('smEmpty').hidden = SM.st !== 'load'; $('smEmpty').textContent = t('sm.wait'); return; }
    $('smEmpty').hidden = !!SM.rows.length; $('smEmpty').textContent = t('sm.none'); $('smBody').hidden = !SM.rows.length;
    if (!SM.rows.length) return;
    const today = ubDate(Date.now());
    const sc = sumScope();
    const base = sumBase();
    const dated = sc.filter((r) => r.td);
    const last = dated.reduce((m, r) => (r.td > m ? r.td : m), '');
    const samples = new Set(sc.map((r) => r.sid));
    const holesAll = [...new Set(SM.rows.map((r) => r.hole))].filter(Boolean).sort();
    const lithAll = [...new Set(SM.rows.map((r) => r.lith))].filter(Boolean).sort();
    const nHoleOn = SM.holes && SM.holes.size ? SM.holes.size : holesAll.length;
    $('smSrc').textContent = t('sm.updated', SM.at ? fmtDate(ubDate(SM.at)) : '–');
    $('smFtn').textContent = t('sm.p' + (SM.period === '30' ? '30' : SM.period === '90' ? '90' : SM.period === 'year' ? 'year' : 'all')) + ' · ' + nHoleOn + '/' + holesAll.length;
    $('smFb').classList.toggle('open', SM.fbOpen);
    $('smFtog').setAttribute('aria-expanded', String(SM.fbOpen));
    $('smPeriod').innerHTML = [['30', 'sm.p30'], ['90', 'sm.p90'], ['year', 'sm.pyear'], ['all', 'sm.pall']].map(([k, key]) => '<button type="button" data-p="' + k + '" aria-pressed="' + (SM.period === k) + '">' + escH(t(key)) + '</button>').join('');
    const hSum = $('smHoles'); const wasOpen = hSum.open;
    hSum.innerHTML = '<summary>' + escH(t('sm.all')) + ': <b>' + nHoleOn + ' / ' + holesAll.length + '</b> ▾</summary><div class="smpop"><label><input type="checkbox" data-hall ' + (!SM.holes || !SM.holes.size ? 'checked' : '') + '> ' + escH(t('sm.all')) + '</label>'
      + holesAll.map((h) => '<label><input type="checkbox" data-h="' + escH(h) + '" ' + ((!SM.holes || SM.holes.has(h)) ? 'checked' : '') + '> ' + escH(h) + '</label>').join('') + '</div>';
    hSum.open = wasOpen;
    $('smLiths').innerHTML = '<button type="button" data-lith="" aria-pressed="' + (!SM.liths || !SM.liths.size) + '">' + escH(t('sm.all')) + '</button>'
      + lithAll.map((l) => '<button type="button" data-lith="' + escH(l) + '" aria-pressed="' + (!!(SM.liths && SM.liths.has(l))) + '">' + escH(l) + '</button>').join('');
    const end7a = addDays(today, -6), prevA = addDays(today, -13), prevB = addDays(today, -7);
    const thisW = sumBetween(base, end7a, today), prevW = sumBetween(base, prevA, prevB), cmp = thisW - prevW;
    const sparkDays = [];
    for (let i = 6; i >= 0; i--) { const d = addDays(today, -i); sparkDays.push(new Set(base.filter((r) => r.td === d).map((r) => r.sid)).size); }
    const spM = Math.max(1, ...sparkDays);
    const spark = '<svg width="104" height="42" viewBox="0 0 104 42" aria-hidden="true">' + sparkDays.map((n, i) => { const bw = 104 / 7; const h = n / spM * 40; return '<rect x="' + (i * bw + 1).toFixed(1) + '" y="' + (42 - h).toFixed(1) + '" width="' + (bw * 0.72).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1" fill="#2e8b33" opacity="' + (0.35 + 0.65 * i / 6).toFixed(2) + '"/>'; }).join('') + '</svg>';
    const famN = { prep: 0, phys: 0, str: 0, dur: 0 };
    sc.forEach((r) => { famN[sumFam(r.k)]++; });
    let sx = 0; const stack = '<svg width="110" height="14" viewBox="0 0 100 14" aria-hidden="true">' + ['prep', 'phys', 'str', 'dur'].map((f) => { const w = sc.length ? famN[f] / sc.length * 100 : 0; const bit = '<rect x="' + sx + '" width="' + w + '" height="14" fill="' + SUM_FC[f] + '"/>'; sx += w; return bit; }).join('') + '</svg>';
    const qcd = sumQcN(sc), qcp = sumPct(qcd, sc.length), R = 30, C = 2 * Math.PI * R;
    const ago = last ? dayDiff(last, today) : null;
    const kpis = [
      ['#2e8b33', '⬡', t('sm.k.samples'), fmtI(samples.size), '', t('sm.holesN', fmtI(new Set(sc.map((r) => r.hole)).size)), spark],
      ['#2a7fd4', '≡', t('sm.k.recs'), fmtI(sc.length), '', '<span class="' + (cmp >= 0 ? 'up' : 'dn') + '">' + (cmp >= 0 ? '▲ +' : '▼ −') + fmtI(Math.abs(cmp)) + '</span> ' + t('sm.vs7', fmtI(prevW)), stack],
      ['#1f9e74', '✓', t('sm.k.qc'), qcp + '<small>%</small>', '', t('sm.pendingN', fmtI(Math.max(0, sc.length - qcd))), '<svg class="donut" width="76" height="76" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="' + R + '" fill="none" stroke="#fdebd0" stroke-width="9"/><circle cx="38" cy="38" r="' + R + '" fill="none" stroke="#1f9e74" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (C * qcp / 100) + ' ' + C + '" transform="rotate(-90 38 38)"/></svg>'],
      ['#e07b24', '◷', t('sm.k.last'), ago == null ? '–' : (ago <= 0 ? t('sm.today') : ago + '<small> ' + (LANG === 'en' ? 'days ago' : 'хоногийн өмнө') + '</small>'), '', (last ? last : '–') + (SM.at ? ' · ' + ubDate(SM.at) : ''), '']
    ];
    $('smKpis').innerHTML = kpis.map(([c, ic, l, v, , s, viz]) => '<div class="card smkpi" style="--c:' + c + '"><div class="l"><i>' + ic + '</i>' + escH(l) + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div><div class="viz">' + viz + '</div></div>').join('');
    $('smFam').innerHTML = ['prep', 'phys', 'str', 'dur'].map((f) => '<span><i style="background:' + SUM_FC[f] + '"></i>' + escH(t('sm.fam.' + f)) + '</span>').join('');
    $('smView').innerHTML = '<button type="button" data-v="card" aria-pressed="' + (SM.view !== 'table') + '">' + escH(t('sm.card')) + '</button><button type="button" data-v="table" aria-pressed="' + (SM.view === 'table') + '">' + escH(t('sm.table')) + '</button>';
    const byK = {};
    SUMT.forEach((T) => { byK[T.k] = sc.filter((r) => r.k === T.k); });
    if (SM.view === 'table') {
      let h = '<table class="tbl smt"><thead><tr><th>' + escH(t('sm.c.test')) + '</th><th class="num">' + escH(t('sm.c.recs')) + '</th><th class="num">' + escH(t('sm.c.samples')) + '</th><th class="num">' + escH(t('sm.c.median')) + '</th><th>' + escH(t('sm.c.last')) + '</th><th class="num">QC</th></tr></thead><tbody>';
      SUMT.forEach((T) => {
        const rs = byK[T.k]; const st = stats(rs.map((r) => r.v)); const ld = rs.reduce((m, r) => (r.td > m ? r.td : m), '');
        h += '<tr><td><i class="fam" style="background:' + SUM_FC[sumFam(T.k)] + '"></i><b>' + escH(t('sm.ts.' + T.k)) + '</b></td><td class="num">' + fmtI(rs.length) + '</td><td class="num">' + fmtI(new Set(rs.map((r) => r.sid)).size) + '</td><td class="num">' + (st ? '<b>' + fmtV(st.med) + '</b> <span class="u">' + escH((T.sym || '') + (T.unit ? ' ' + T.unit : '')) + '</span>' : (T.cat ? '✓' : '–')) + '</td><td>' + escH(ld || '–') + '</td><td class="num">' + (rs.length ? sumPct(sumQcN(rs), rs.length) + '%' : '–') + '</td></tr>';
      });
      $('smTests').innerHTML = '<div class="card" style="margin-bottom:18px"><div class="tblwrap">' + h + '</tbody></table></div></div>';
    } else {
      $('smTests').innerHTML = '<div class="tgrid">' + SUMT.map((T, i) => {
        const rs = byK[T.k]; const ss = new Set(rs.map((r) => r.sid)).size; const q = rs.length ? sumPct(sumQcN(rs), rs.length) : 0;
        const st = stats(rs.map((r) => r.v).filter((v) => typeof v === 'number'));
        const cov = samples.size ? sumPct(ss, samples.size) : 0;
        const ld = rs.reduce((m, r) => (r.td > m ? r.td : m), '');
        let box = '';
        if (st) {
          const W = 96, lo = st.min, hi = st.max > lo ? st.max : lo + 1, X = (v) => Math.max(0, Math.min(W, (v - lo) / (hi - lo) * W));
          box = '<svg width="100%" height="18" viewBox="0 0 ' + W + ' 16" preserveAspectRatio="none" aria-hidden="true"><line x1="' + X(st.min) + '" x2="' + X(st.max) + '" y1="8" y2="8" stroke="#b4c0ca"/><line x1="' + X(st.min) + '" x2="' + X(st.min) + '" y1="4" y2="12" stroke="#b4c0ca"/><line x1="' + X(st.max) + '" x2="' + X(st.max) + '" y1="4" y2="12" stroke="#b4c0ca"/><rect x="' + X(st.q1) + '" y="3" width="' + Math.max(2, X(st.q3) - X(st.q1)) + '" height="10" rx="3" fill="' + SUM_FC[sumFam(T.k)] + '" fill-opacity=".25" stroke="' + SUM_FC[sumFam(T.k)] + '"/><line x1="' + X(st.med) + '" x2="' + X(st.med) + '" y1="1" y2="15" stroke="#0e3d7e" stroke-width="2"/></svg><div>' + escH(t('sm.qRange')) + ': ' + fmtV(st.q1) + '–' + fmtV(st.q3) + '</div>';
        }
        const qc = q >= 80 ? '#1e5e2c' : q >= 70 ? '#8a4b00' : '#b3261e';
        const qb = q >= 80 ? '#2e9e5b' : q >= 70 ? '#f2a600' : '#dc3c3d';
        const mid = st ? fmtV(st.med) : (T.cat ? '✓' : '–');
        const unit = st ? escH((T.sym ? T.sym + ' ' : '') + (T.unit || '') + ' · ' + t('sm.c.median')) : (T.cat ? escH(t('sm.check')) : '');
        return '<div class="card smtc" style="--c:' + SUM_FC[sumFam(T.k)] + '"><div class="n"><i class="dot"></i><b>' + escH(t('sm.ts.' + T.k)) + '</b><span>' + (i + 1) + '</span></div><div class="m">' + mid + '<small>' + unit + '</small></div><div class="bx">' + box + '</div><div class="row2"><span>' + escH(t('sm.cov')) + '</span><b>' + fmtI(ss) + ' / ' + fmtI(samples.size) + '</b></div><div class="bar"><i style="width:' + cov + '%;background:' + SUM_FC[sumFam(T.k)] + '"></i></div><div class="row2"><span>' + escH(t('sm.qcLbl')) + '</span><b style="color:' + qc + '">' + (rs.length ? q + '%' : '–') + '</b></div><div class="bar"><i style="width:' + q + '%;background:' + qb + '"></i></div><div class="row2"><span>' + escH(t('sm.c.last')) + '</span><b>' + escH(ld || '–') + '</b></div></div>';
      }).join('') + '</div>';
    }
    sumWeek(dated, today);
    sumNotes(sc, base, today, samples.size);
    sumHeat(sc);
    sumSamples(sc, samples.size);
  }

  function sumWeek(dated, today) {
    const lg = $('smLg');
    if (!dated.length) { $('smWeek').innerHTML = '<p class="hint2">–</p>'; lg.innerHTML = ''; return; }
    const first = dated.reduce((m, r) => (!m || r.td < m ? r.td : m), '');
    const last = dated.reduce((m, r) => (r.td > m ? r.td : m), '');
    const weeks = [];
    for (let a = weekStart(first); a <= last; a = addDays(a, 7)) {
      const b = addDays(a, 6); const o = { a, tot: 0, prep: 0, phys: 0, str: 0, dur: 0 };
      dated.forEach((r) => { if (r.td >= a && r.td <= b) { const f = sumFam(r.k); o[f]++; o.tot++; } });
      weeks.push(o);
    }
    const Wd = 760, Hh = 220, PL = 36, w = (Wd - PL) / Math.max(1, weeks.length);
    const wm = Math.max(1, ...weeks.map((o) => o.tot));
    const step = Math.max(1, Math.ceil(wm / 4 / 10) * 10); const top = Math.max(step * 4, wm);
    let svg = '<svg viewBox="0 0 ' + Wd + ' ' + (Hh + 36) + '" width="100%" role="img" aria-label="' + escH(t('sm.week')) + '">';
    for (let v = 0; v <= top; v += step) { const y = Hh - v / top * (Hh - 16); svg += '<line x1="' + PL + '" x2="' + Wd + '" y1="' + y + '" y2="' + y + '" stroke="#e7e7e7"/><text x="' + (PL - 6) + '" y="' + (y + 3) + '" font-size="11" text-anchor="end" fill="#8a949d">' + v + '</text>'; }
    const months = [];
    weeks.forEach((o, i) => {
      let y = Hh; const x = PL + i * w;
      ['prep', 'phys', 'str', 'dur'].forEach((f) => { const h = o[f] / top * (Hh - 16); y -= h; if (h) svg += '<rect x="' + (x + w * 0.18).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (w * 0.64).toFixed(1) + '" height="' + h.toFixed(1) + '" fill="' + SUM_FC[f] + '"/>'; });
      const mo = +o.a.slice(5, 7), yr = o.a.slice(0, 4), prev = months[months.length - 1];
      if (!prev || prev.mo !== mo || prev.yr !== yr) months.push({ mo, yr, i0: i, i1: i }); else prev.i1 = i;
    });
    months.forEach((mm) => {
      const x0 = PL + mm.i0 * w, x1 = PL + (mm.i1 + 1) * w, cx = (x0 + x1) / 2, wide = (x1 - x0) >= 52;
      const label = wide ? (LANG === 'en' ? MONTHS_EN[mm.mo - 1] : t('sm.month', mm.mo)) : String(mm.mo);
      svg += '<line x1="' + x0.toFixed(1) + '" x2="' + x0.toFixed(1) + '" y1="' + Hh + '" y2="' + (Hh + 6) + '" stroke="#b4c0ca"/>';
      svg += '<text x="' + cx.toFixed(1) + '" y="' + (Hh + 22) + '" font-size="11" text-anchor="middle" fill="#5b6670">' + escH(label) + '</text>';
    });
    $('smWeek').innerHTML = svg + '</svg>';
    lg.innerHTML = ['prep', 'phys', 'str', 'dur'].map((f) => '<span><i style="background:' + SUM_FC[f] + '"></i>' + escH(t('sm.fam.' + f)) + '</span>').join('') + '<span>' + weeks.length + ' · ' + first + ' – ' + last + '</span>';
  }

  function sumNotes(sc, base, today, nSamples) {
    const holeN = new Map();
    base.forEach((r) => { if (!r.qc) { const x = holeN.get(r.hole) || [r.hole, 0]; x[1]++; holeN.set(r.hole, x); } });
    const holePend = [...holeN.values()].sort((a, b) => b[1] - a[1]);
    const covT = SUMT.map((T) => [t('sm.ts.' + T.k), nSamples ? sumPct(new Set(sc.filter((r) => r.k === T.k).map((r) => r.sid)).size, nSamples) : 0]).sort((a, b) => a[1] - b[1]);
    const qcT = SUMT.map((T) => { const rs = sc.filter((r) => r.k === T.k); return [t('sm.ts.' + T.k), rs.length ? sumPct(sumQcN(rs), rs.length) : 0]; }).sort((a, b) => a[1] - b[1]);
    const nod = base.filter((r) => !r.td);
    const m30 = sumBetween(base, addDays(today, -29), today), p30 = sumBetween(base, addDays(today, -59), addDays(today, -30));
    const dlt = p30 ? Math.round((m30 - p30) / p30 * 100) : (m30 ? 100 : 0);
    const notes = [
      ['#dc3c3d', t('sm.noteHole'), holePend[0] ? holePend[0][0] + ' · ' + fmtI(holePend[0][1]) + ' ' + t('sm.recsWord') + (holePend[1] ? ' · ' + t('sm.noteNext', holePend[1][0], fmtI(holePend[1][1])) : '') : '–'],
      ['#dc3c3d', t('sm.noteQc'), qcT.slice(0, 2).map((x) => x[0] + ' (' + x[1] + '%)').join(' · ')],
      ['#f2a600', t('sm.noteCov'), covT.slice(0, 2).map((x) => x[0] + ' (' + x[1] + '%)').join(' · ')],
      [m30 >= p30 ? '#2e9e5b' : '#2a7fd4', t('sm.note30'), fmtI(m30) + ' ' + t('sm.recsWord') + ' · ' + t('sm.prev30', fmtI(p30)) + ' (' + (dlt >= 0 ? '+' : '−') + Math.abs(dlt) + '%)'],
      ['#8a949d', t('sm.noteDate'), t('sm.noteDateSub', fmtI(nod.length)) + (nod.length ? ' (' + [...new Set(nod.map((r) => t('sm.ts.' + r.k)))].slice(0, 3).join(', ') + ')' : '')]
    ];
    $('smNotes').innerHTML = notes.map(([c, a, b]) => '<div class="note"><i style="background:' + c + '"></i><div><b>' + escH(a) + '</b><span>' + escH(b) + '</span></div></div>').join('');
  }

  function sumHeat(sc) {
    const holes = [...new Set(sc.map((r) => r.hole))].sort((a, b) => sc.filter((r) => r.hole === b).length - sc.filter((r) => r.hole === a).length || a.localeCompare(b));
    const cnt = new Map(); let mx = 1;
    sc.forEach((r) => { const k = r.hole + '|' + r.k, n = (cnt.get(k) || 0) + 1; cnt.set(k, n); if (n > mx) mx = n; });
    const col = (n) => { const f = Math.sqrt(n / mx), a = [232, 241, 251], b = [18, 52, 74], c = a.map((v, i) => Math.round(v + (b[i] - v) * f)); return 'background:rgb(' + c.join(',') + ');color:' + (f > 0.55 ? '#fff' : '#12344a'); };
    let h = '<table class="hm"><thead><tr><th></th>' + SUMT.map((T) => '<th title="' + escH(sumTest(T.k)) + '">' + escH(t('sm.ts.' + T.k)) + '</th>').join('') + '<th>Σ</th><th>QC</th></tr></thead><tbody>';
    holes.forEach((ho) => {
      const hr = sc.filter((r) => r.hole === ho);
      h += '<tr><td class="h">' + escH(ho) + '</td>' + SUMT.map((T) => { const n = cnt.get(ho + '|' + T.k) || 0; return '<td class="c" data-h="' + escH(ho) + '" style="' + (n ? col(n) : 'color:#c3cbd3') + '">' + (n ? fmtI(n) : '·') + '</td>'; }).join('') + '<td class="t">' + fmtI(hr.length) + '</td><td class="t">' + (hr.length ? sumPct(sumQcN(hr), hr.length) + '%' : '–') + '</td></tr>';
    });
    h += '<tr class="s"><td class="h">Σ</td>' + SUMT.map((T) => '<td class="t">' + fmtI(sc.filter((r) => r.k === T.k).length) + '</td>').join('') + '<td class="t">' + fmtI(sc.length) + '</td><td class="t">' + (sc.length ? sumPct(sumQcN(sc), sc.length) + '%' : '–') + '</td></tr></tbody></table>';
    $('smHm').innerHTML = h + '<div style="display:flex;gap:6px;align-items:center;font-size:11px;color:#8a949d;margin-top:6px">' + escH(t('sm.hmScale')) + '</div>';
    $('smHm').querySelectorAll('td.c').forEach((td) => td.addEventListener('click', () => { if (!td.dataset.h || td.textContent === '·') return; SM.holes = new Set([td.dataset.h]); SM.lim = 300; renderSum(); }));
  }

  function sumSamples(sc, nSamples) {
    const by = new Map();
    sc.forEach((r) => {
      let s = by.get(r.sid);
      if (!s) { s = { sid: r.sid, lab: r.lab, hole: r.hole, fr: r.fr, to: r.to, lith: r.lith, v: {}, n: 0, nq: 0 }; by.set(r.sid, s); }
      if (s.fr == null && r.fr != null) { s.fr = r.fr; s.to = r.to; }
      if (!s.lith && r.lith) s.lith = r.lith;
      if (!s.lab && r.lab) s.lab = r.lab;
      (s.v[r.k] = s.v[r.k] || []).push(r.v);
      s.n++; if (r.qc) s.nq++;
    });
    let list = [...by.values()];
    const q = SM.q.trim().toLowerCase();
    if (q) list = list.filter((s) => (s.sid + ' ' + s.lab + ' ' + s.lith + ' ' + s.hole).toLowerCase().includes(q));
    if (SM.samp === 'qc') list = list.filter((s) => s.nq < s.n);
    if (SM.samp === 'gap') list = list.filter((s) => Object.keys(s.v).length < SUMT.length);
    const holeCount = new Map();
    sc.forEach((r) => holeCount.set(r.hole, (holeCount.get(r.hole) || 0) + 1));
    const order = [...new Set(list.map((s) => s.hole))].sort((a, b) => (holeCount.get(b) || 0) - (holeCount.get(a) || 0) || a.localeCompare(b));
    const ordered = [];
    order.forEach((h) => ordered.push(...list.filter((s) => s.hole === h).sort((a, b) => (a.fr == null ? 1e9 : a.fr) - (b.fr == null ? 1e9 : b.fr) || a.sid.localeCompare(b.sid))));
    $('smCount').textContent = t('sm.nSamples', fmtI(ordered.length)) + ' · ' + t('sm.rangeNote');
    $('smSamp').innerHTML = [['all', 'sm.fAll'], ['qc', 'sm.fQc'], ['gap', 'sm.fGap']].map(([k, key]) => '<button type="button" data-s="' + k + '" aria-pressed="' + (SM.samp === k) + '">' + escH(t(key)) + '</button>').join('');
    const rg = {};
    SUMT.forEach((T) => { if (!T.cat) rg[T.k] = stats(sc.filter((r) => r.k === T.k && typeof r.v === 'number').map((r) => r.v)); });
    const show = SUMT.filter((T) => !T.cat);
    let tb = '<table class="smtb"><thead><tr><th>' + escH(t('wo.c.sample')) + '</th><th class="r">' + escH(t('sm.c.depth')) + '</th><th>' + escH(t('sm.c.lith')) + '</th><th>' + escH(t('sm.ts.prep')) + '</th>'
      + show.map((T) => '<th class="r"><span class="fam" style="background:' + SUM_FC[sumFam(T.k)] + '"></span>' + escH(t('sm.ts.' + T.k)) + '<small>' + escH((T.sym || '') + (T.unit ? ', ' + T.unit : '')) + '</small></th>').join('') + '<th>QC</th></tr></thead><tbody>';
    let g = '';
    ordered.slice(0, SM.lim).forEach((s) => {
      if (s.hole !== g) {
        g = s.hole; const hr = sc.filter((r) => r.hole === g); const ns = new Set(hr.map((r) => r.sid)).size;
        tb += '<tr class="g"><td colspan="' + (5 + show.length) + '">' + escH(g) + '<span>' + fmtI(ns) + ' ' + escH(t('sm.samplesWord')) + '</span><span>' + fmtI(hr.length) + ' ' + escH(t('sm.recsWord')) + '</span><span>QC ' + (hr.length ? sumPct(sumQcN(hr), hr.length) : 0) + '%</span></td></tr>';
      }
      tb += '<tr><td><button type="button" class="smlink" data-sid="' + escH(s.sid) + '">' + escH(s.sid) + '</button></td><td class="r">' + escH(depthTxt(s) || '–') + '</td><td>' + (s.lith ? escH(s.lith) : '–') + '</td><td style="text-align:center;color:' + (s.v.prep ? '#2e9e5b' : '#c3cbd3') + '">' + (s.v.prep ? '✓' : '·') + '</td>';
      tb += show.map((T) => {
        const a = (s.v[T.k] || []).filter((v) => typeof v === 'number');
        if (!s.v[T.k]) return '<td class="r" style="color:#d3d9de">·</td>';
        if (!a.length) return '<td class="r">✓</td>';
        const m = a.reduce((x, y) => x + y, 0) / a.length; const r = rg[T.k];
        let p = 0.5; if (r) { const lo = r.min, hi = r.max > lo ? r.max : lo + 1; p = Math.max(0, Math.min(1, (m - lo) / (hi - lo))); }
        return '<td class="r"><div class="cell" style="--c:' + SUM_FC[sumFam(T.k)] + '"><b>' + fmtV(m) + (a.length > 1 ? '<sup> ' + a.length + '</sup>' : '') + '</b><span style="width:' + (8 + p * 32).toFixed(0) + 'px"></span></div></td>';
      }).join('');
      const dots = s.n <= 8 ? '<span class="qd">' + Array.from({ length: s.n }, (_, j) => '<i style="background:' + (j < s.nq ? '#2e9e5b' : '#e3c27a') + '"></i>').join('') + '</span> ' : '';
      tb += '<td>' + dots + '<span class="qcpill' + (s.nq === s.n ? ' ok' : '') + '">' + s.nq + '/' + s.n + '</span></td></tr>';
    });
    sumTable(tb + '</tbody></table>', ordered.length);
    SM._export = ordered;
  }
  function sumCatTxt(rs) {
    const c = {}; rs.forEach((r) => { const d = SM.data[r.oid]; const v = d && d.Overall_check; if (v) c[v] = (c[v] || 0) + 1; });
    const k = Object.keys(c); return k.length ? k.map((x) => x + ' ' + c[x]).join(' · ') : '✓';
  }
  function sumTable(html, total) {
    const w = $('smTbl'); w.innerHTML = html;
    w.querySelectorAll('.smlink').forEach((b) => b.addEventListener('click', () => sumOpen(b.dataset.sid)));
    const more = $('smMore'); more.hidden = total <= SM.lim; more.textContent = t('sm.more', fmtI(Math.min(300, total - SM.lim)), fmtI(total));
  }

  /* ---- Нэг туршилт ---- */
  function sumNumCols(T, rs) {
    const cnt = {}, num = {};
    rs.forEach((r) => { const d = SM.data[r.oid]; if (!d) return; for (const k in d) { if (SUM_STD.test(k) || /^(thk|dup|type|s1|s2|s3)$/i.test(k)) continue; cnt[k] = (cnt[k] || 0) + 1; if (typeof d[k] === 'number') num[k] = (num[k] || 0) + 1; } });
    return Object.keys(cnt).filter((k) => (num[k] || 0) >= Math.max(3, cnt[k] * 0.6));
  }
  function sumCols(rs) {   // Excel-ийн дараалал хадгална (эхний мөрөөс)
    const order = [], seen = new Set();
    rs.forEach((r) => { const d = SM.data[r.oid]; if (!d) return; for (const k in d) if (!seen.has(k)) { seen.add(k); order.push(k); } });
    return order.filter((k) => !SUM_STD.test(k));
  }
  function renderSumTest(T, rs, rsAllLith) {
    const ready = SM.dataSt[T.k] === 'ok';
    const mainKey = ready ? (sumCols(rs).find((k) => T.main.test(k)) || '') : '';
    const nums = ready ? sumNumCols(T, rs) : [];
    let pk = SM.param[T.k]; if (!pk || !nums.includes(pk)) pk = nums.includes(mainKey) ? mainKey : nums[0];
    const val = (r) => { if (pk === mainKey && typeof r.v === 'number') return r.v; const d = SM.data[r.oid]; const v = d && d[pk]; return typeof v === 'number' ? v : null; };
    const pLbl = pk === mainKey && !T.cat ? T.sym + (T.unit ? ', ' + T.unit : '') + ' (' + pk + ')' : (pk || '');
    // зүүн: литологиор
    $('smLeftH').textContent = t('sm.byLith', sumTest(T.k)); $('smLeftSub').textContent = pk ? pLbl : '';
    const L = $('smLeft');
    if (T.cat && ready) {
      const ks = ['Par_check', 'Flat_check', 'Perp_check', 'Straight_check', 'Overall_check'];
      let h = '<table class="tbl smt"><thead><tr><th>' + escH(t('sm.c.check')) + '</th><th class="num">PASS</th><th class="num">FAIL</th><th>' + escH(t('sm.c.share')) + '</th></tr></thead><tbody>';
      ks.forEach((k) => { let p = 0, f = 0; rs.forEach((r) => { const v = String((SM.data[r.oid] || {})[k] || '').toUpperCase(); if (v === 'PASS') p++; else if (v === 'FAIL') f++; });
        if (!p && !f) return; const tot = p + f; h += '<tr><td><b>' + escH(t('sm.chk.' + k)) + '</b></td><td class="num">' + fmtI(p) + '</td><td class="num' + (f ? ' bad' : '') + '">' + fmtI(f) + '</td><td><span class="smpf"><i style="width:' + (p / tot * 100).toFixed(1) + '%"></i></span> ' + Math.round(p / tot * 100) + '%</td></tr>'; });
      L.innerHTML = '<div class="tblwrap smlw">' + h + '</tbody></table></div>';
    } else if (!ready) { L.innerHTML = '<p class="hint2">' + escH(t('sm.loadingCols')) + '</p>'; }
    else {
      const lv = new Map(); rsAllLith.forEach((r) => { const v = val(r); if (v == null) return; const k = r.lith || '–'; (lv.get(k) || lv.set(k, []).get(k)).push(v); });
      const all = stats([].concat(...lv.values()));
      if (!all) { L.innerHTML = '<p class="hint2">' + escH(t('sm.noNum')) + '</p>'; }
      else {
        const lo = all.p02, hi = all.p98 > lo ? all.p98 : all.max, W = 130, X = (v) => Math.max(0, Math.min(W, (v - lo) / (hi - lo || 1) * W));
        const box = (s) => '<svg class="smbox" viewBox="0 0 ' + W + ' 16" width="' + W + '" height="16" aria-hidden="true"><line x1="' + X(s.min) + '" x2="' + X(s.max) + '" y1="8" y2="8" stroke="#8fa3b3" stroke-width="1.2"/>'
          + '<rect x="' + X(s.q1) + '" y="3" width="' + Math.max(1.5, X(s.q3) - X(s.q1)) + '" height="10" rx="2" fill="#b6d5f8" stroke="#1b64be" stroke-width="1"/><line x1="' + X(s.med) + '" x2="' + X(s.med) + '" y1="2" y2="14" stroke="#0e3d7e" stroke-width="2"/></svg>';
        const rowsL = [...lv.entries()].map(([k, a]) => [k, stats(a)]).sort((a, b) => b[1].n - a[1].n);
        const rng = (s) => ' title="Min ' + fmtV(s.min) + ' · Q1 ' + fmtV(s.q1) + ' · ' + escH(t('sm.c.median')) + ' ' + fmtV(s.med) + ' · Q3 ' + fmtV(s.q3) + ' · Max ' + fmtV(s.max) + '"';
        let h = '<table class="tbl smt smlt"><thead><tr><th>' + escH(t('sm.c.lith')) + '</th><th class="num">n</th><th class="num">' + escH(t('sm.c.median')) + '</th><th class="num">' + escH(t('sm.c.mean')) + '</th><th>' + escH(t('sm.c.spread')) + ' <span class="u">min–max</span></th></tr></thead><tbody>';
        rowsL.forEach(([k, s]) => { const nm = lithName(k); h += '<tr class="clk' + (SM.lith === k ? ' on' : '') + '" data-l="' + escH(k) + '"' + rng(s) + '><td class="nw"><b>' + escH(k) + '</b>' + (nm ? ' <span class="u">' + escH(nm) + '</span>' : '') + '</td><td class="num">' + fmtI(s.n) + '</td><td class="num"><b>' + fmtV(s.med) + '</b></td><td class="num">' + fmtV(s.mean) + '</td><td>' + box(s) + '<span class="smr">' + fmtV(s.min) + '–' + fmtV(s.max) + '</span></td></tr>'; });
        h += '<tr class="tot"' + rng(all) + '><td>' + escH(t('sm.allLith')) + '</td><td class="num">' + fmtI(all.n) + '</td><td class="num"><b>' + fmtV(all.med) + '</b></td><td class="num">' + fmtV(all.mean) + '</td><td>' + box(all) + '<span class="smr">' + fmtV(all.min) + '–' + fmtV(all.max) + '</span></td></tr>';
        L.innerHTML = '<div class="tblwrap smlw">' + h + '</tbody></table></div><p class="hint2 smnote">' + escH(t('sm.boxNote')) + '</p>';
        L.querySelectorAll('tr.clk').forEach((tr) => tr.addEventListener('click', () => { SM.lith = SM.lith === tr.dataset.l ? '' : tr.dataset.l; SM.lim = 300; renderSum(); }));
      }
    }
    // баруун: гүнээр
    $('smRightH').textContent = t('sm.depth'); $('smRightSub').textContent = pk ? pLbl : '';
    const ctl = $('smCtl'); ctl.innerHTML = '';
    if (ready && nums.length) {
      const sel = el('select', { 'aria-label': t('sm.param') }, ctl); nums.forEach((k) => { const o = el('option', { value: k }, sel, k === mainKey && !T.cat ? T.sym + ' · ' + k : k); if (k === pk) o.selected = true; });
      sel.addEventListener('change', () => { SM.param[T.k] = sel.value; renderSum(); });
      const seg = el('span', { class: 'smseg' }, ctl); [['hole', t('col.hole')], ['lith', t('sm.c.lith')]].forEach(([k, l]) => { const b = el('button', { type: 'button', 'aria-pressed': String(SM.color === k) }, seg, l); b.addEventListener('click', () => { SM.color = k; renderSum(); }); });
      const lg = el('label', { class: 'smlog' }, ctl); const cb = el('input', { type: 'checkbox' }, lg); cb.checked = !!SM.log[T.k]; el('span', null, lg, t('sm.log')); cb.addEventListener('change', () => { SM.log[T.k] = cb.checked; renderSum(); });
    }
    sumDepth(T, rs, val, pk, mainKey);
    // жагсаалт
    sumTestList(T, rs, mainKey, ready);
  }
  function sumDepth(T, rs, val, pk, mainKey) {
    const R = $('smRight'); R.innerHTML = ''; const lgd = $('smLeg'); lgd.innerHTML = '';
    if (SM.dataSt[T.k] !== 'ok') { R.innerHTML = '<p class="hint2">' + escH(t('sm.loadingCols')) + '</p>'; return; }
    const pts = rs.map((r) => ({ r, v: val(r), d: r.fr != null ? (r.to != null ? (r.fr + r.to) / 2 : r.fr) : null })).filter((p) => p.v != null && p.d != null);
    if (!pts.length) { R.innerHTML = '<p class="hint2">' + escH(t('sm.noDepth')) + '</p>'; return; }
    const logOn = !!SM.log[T.k] && pts.every((p) => p.v > 0);
    const W = Math.max(320, R.clientWidth || 560), H = 360, ml = 52, mr = 14, mt = 10, mb = 38;
    const vs = pts.map((p) => p.v).sort((a, b) => a - b), ds = pts.map((p) => p.d);
    let x0 = Math.min(0, vs[0]), x1 = qnt(vs, 0.995); if (x1 <= x0) x1 = vs[vs.length - 1] || x0 + 1;
    let xt; if (logOn) { const a = Math.floor(Math.log10(vs[0])), b = Math.ceil(Math.log10(vs[vs.length - 1])); x0 = Math.pow(10, a); x1 = Math.pow(10, b); xt = []; for (let e = a; e <= b; e++) xt.push(Math.pow(10, e)); }
    else { xt = niceTicks(x0, x1, Math.max(3, Math.floor((W - ml) / 80))); x0 = xt[0]; x1 = xt[xt.length - 1]; }
    const dt = niceTicks(0, Math.max(...ds), 6), d1 = dt[dt.length - 1];
    const X = (v) => ml + (logOn ? (Math.log10(Math.max(v, x0)) - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0)) : (Math.min(v, x1) - x0) / (x1 - x0)) * (W - ml - mr);
    const Y = (d) => mt + d / d1 * (H - mt - mb);
    const svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H, role: 'img', 'aria-label': t('sm.depth') + ' · ' + sumTest(T.k), class: 'smsvg' }, R);
    dt.forEach((d) => { S('line', { x1: ml, x2: W - mr, y1: Y(d), y2: Y(d), stroke: '#eef1f4' }, svg); tx(svg, ml - 8, Y(d) + 4, fmtV(d), { 'text-anchor': 'end' }); });
    xt.forEach((v) => { S('line', { x1: X(v), x2: X(v), y1: mt, y2: H - mb, stroke: '#eef1f4' }, svg); tx(svg, X(v), H - mb + 16, fmtV(v), { 'text-anchor': 'middle' }); });
    S('line', { x1: ml, x2: ml, y1: mt, y2: H - mb, stroke: '#b9c3cb' }, svg); S('line', { x1: ml, x2: W - mr, y1: H - mb, y2: H - mb, stroke: '#b9c3cb' }, svg);
    tx(svg, (ml + W - mr) / 2, H - 6, pk === mainKey && !T.cat ? T.sym + (T.unit ? ', ' + T.unit : '') : pk, { 'text-anchor': 'middle', fill: '#3b4650', 'font-size': 12 });
    tx(svg, 14, (mt + H - mb) / 2, t('sm.depthAx'), { 'text-anchor': 'middle', fill: '#3b4650', 'font-size': 12, transform: 'rotate(-90 14 ' + ((mt + H - mb) / 2) + ')' });
    const g = S('g', null, svg); const used = new Map();
    pts.sort((a, b) => (sumColor(a.r) === SUM_OTHER ? -1 : 0) - (sumColor(b.r) === SUM_OTHER ? -1 : 0));
    pts.forEach((p) => {
      const c = sumColor(p.r), key = SM.color === 'hole' ? p.r.hole : (p.r.lith || '–'); used.set(c === SUM_OTHER ? '__o' : key, c);
      const cx = X(p.v), cy = Y(p.d), clip = !logOn && p.v > x1;
      const dot = S(clip ? 'path' : 'circle', clip ? { d: 'M' + (cx - 4) + ' ' + (cy - 4.5) + 'L' + (cx + 4) + ' ' + cy + 'L' + (cx - 4) + ' ' + (cy + 4.5) + 'Z', fill: c, stroke: '#fff', 'stroke-width': 1.5 } : { cx, cy, r: 4, fill: c, 'fill-opacity': 0.9, stroke: '#fff', 'stroke-width': 1.5 }, g);
      dot.style.cursor = 'pointer';
      bindTip(dot, (Tp) => { tipHead(Tp, p.r.sid); tipRow(Tp, c, fmtV(p.v) + (pk === mainKey && T.unit ? ' ' + T.unit : ''), pk === mainKey && !T.cat ? T.sym : pk); tipRow(Tp, null, depthTxt(p.r) + ' м', t('sm.c.depth')); tipRow(Tp, null, (p.r.lith || '–') + (lithName(p.r.lith) ? ' · ' + lithName(p.r.lith) : ''), t('sm.c.lith')); tipRow(Tp, null, p.r.hole, t('col.hole')); });
      dot.addEventListener('click', () => { tipHide(); sumOpen(p.r.sid); });
    });
    const order = [...(SM.colOf[SM.color] || new Map()).keys()].filter((k) => used.has(k));
    order.forEach((k) => { const s = el('span', null, lgd); el('i', { style: 'background:' + used.get(k) }, s); el('span', null, s, k + (SM.color === 'lith' && lithName(k) ? ' · ' + lithName(k) : '')); });
    if (used.has('__o')) { const s = el('span', null, lgd); el('i', { style: 'background:' + SUM_OTHER }, s); el('span', null, s, t('qa.t.other')); }
    const n = el('span', { class: 'smn' }, lgd, t('sm.nPts', fmtI(pts.length)) + (!logOn && pts.some((p) => p.v > x1) ? ' · ' + t('sm.clipNote') : ''));
  }
  function sumTestList(T, rs, mainKey, ready) {
    let list = rs.slice(); const q = SM.q.trim().toLowerCase();
    if (q) list = list.filter((r) => (r.sid + ' ' + r.lab + ' ' + r.lith + ' ' + r.hole + ' ' + r.tested + ' ' + r.checked).toLowerCase().includes(q));
    list.sort(sumSort);
    $('smListH').textContent = t('sm.listTest', sumTest(T.k)); $('smCount').textContent = t('sm.nRecs', fmtI(list.length));
    const cols = ready ? sumCols(rs) : [];
    let h = '<table class="tbl smt sml"><thead><tr><th>' + escH(t('wo.c.sample')) + '</th><th>' + escH(t('sm.c.lab')) + '</th><th class="num">' + escH(t('sm.c.depth')) + '</th><th>' + escH(t('sm.c.lith')) + '</th>'
      + cols.map((k) => '<th class="' + (k === mainKey ? 'mk ' : '') + '">' + escH(k) + '</th>').join('') + '<th>' + escH(t('sm.c.tdate')) + '</th><th>' + escH(t('sm.c.tested')) + '</th><th>' + escH(t('sm.c.checked')) + '</th><th>QC</th></tr></thead><tbody>';
    list.slice(0, SM.lim).forEach((r) => {
      const d = SM.data[r.oid] || {};
      h += '<tr><td class="nw"><button type="button" class="smlink" data-sid="' + escH(r.sid) + '">' + escH(r.sid) + '</button></td><td class="nw">' + escH(r.lab) + '</td><td class="num nw">' + escH(depthTxt(r)) + '</td><td>' + escH(r.lith) + '</td>'
        + cols.map((k) => { const v = d[k]; const isN = typeof v === 'number'; const s = fmtV(v); return '<td class="' + (isN ? 'num' : 'tx') + (k === mainKey ? ' mk' : '') + (/^(pass|fail)$/i.test(String(v)) ? ' pf ' + String(v).toLowerCase() : '') + '"' + (!isN && s.length > 28 ? ' title="' + escH(s) + '"' : '') + '>' + escH(!isN && s.length > 28 ? s.slice(0, 26) + '…' : s) + '</td>'; }).join('')
        + '<td class="nw">' + escH(r.td ? fmtDate(r.td) : '') + '</td><td class="nw">' + escH(r.tested) + '</td><td class="nw">' + escH(r.checked) + '</td><td class="nw">' + (r.qc ? '<span class="smqc">' + escH(r.qc) + '</span>' : '<span class="smqc w">' + escH(t('sm.qcWait')) + '</span>') + '</td></tr>';
    });
    sumTable(h + '</tbody></table>', list.length);
  }

  /* ---- Дээжийн паспорт ---- */
  async function sumOpen(sid) {
    const d = $('smDlg'); const rs = SM.rows.filter((r) => r.sid === sid); if (!rs.length) return;
    const need = rs.filter((r) => !SM.data[r.oid]);
    $('smDlgTtl').textContent = sid; const r0 = rs.find((r) => r.fr != null) || rs[0];
    $('smDlgSub').textContent = [r0.lab, r0.hole, depthTxt(r0) ? depthTxt(r0) + ' м' : '', r0.lith + (lithName(r0.lith) ? ' · ' + lithName(r0.lith) : '')].filter(Boolean).join(' · ');
    const body = $('smDlgBody'); body.innerHTML = '<p class="hint2">' + escH(t('sm.loadingCols')) + '</p>';
    if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
    if (need.length) {
      try { const a = await sumQuery("sample_id = '" + sid.replace(/'/g, "''") + "'", 'OBJECTID,data'); a.forEach((x) => { try { SM.data[x.OBJECTID] = JSON.parse(x.data || '{}'); } catch (e) { SM.data[x.OBJECTID] = {}; } }); }
      catch (e) { body.innerHTML = '<p class="hint2">' + escH(t('sm.err', (e && e.message) || e)) + '</p>'; return; }
    }
    body.innerHTML = '';
    // гол утгууд
    const top = el('div', { class: 'smpass' }, body);
    SUMT.forEach((T) => { const a = rs.filter((r) => r.k === T.k); const c = el('div', { class: a.length ? '' : 'no' }, top); el('small', null, c, sumTest(T.k));
      if (!a.length) { el('b', null, c, '—'); el('i', null, c, t('sm.notTested')); return; }
      if (T.cat) { const v = (SM.data[a[0].oid] || {}).Overall_check || '✓'; el('b', { class: /fail/i.test(v) ? 'bad' : '' }, c, v); return; }
      const nums = a.map((r) => r.v).filter((v) => typeof v === 'number'); el('b', null, c, nums.length ? fmtV(nums.reduce((x, y) => x + y, 0) / nums.length) : '✓'); el('i', null, c, T.sym + (T.unit ? ' ' + T.unit : '') + (nums.length > 1 ? ' · ' + t('sm.meanOf', nums.length) : '')); });
    // зураг (ачаалагдсан бол)
    if (PH_ST === 'ok') { const ps = fieldOf({ sid }).concat(photosOf({ sid, lab: r0.lab })); if (ps.length) { const g = el('div', { class: 'qph smph' }, body); ps.slice(0, 8).forEach((p) => phThumb(g, { sid, lab: r0.lab, hole: r0.hole }, p, [{ sid, lab: r0.lab, hole: r0.hole }], '')); } }
    // туршилт бүрийн бүх багана
    SUMT.forEach((T) => rs.filter((r) => r.k === T.k).forEach((r, i, arr) => {
      const dd = SM.data[r.oid] || {}, sec = el('section', { class: 'smsec' }, body);
      el('h3', null, sec, sumTest(T.k) + (arr.length > 1 ? ' · ' + (i + 1) + '/' + arr.length : '') + (r.td ? ' · ' + fmtDate(r.td) : ''));
      const gr = el('dl', { class: 'smkv' }, sec); const mk = Object.keys(dd).find((k) => T.main.test(k));
      Object.keys(dd).filter((k) => !/^(sam_id|sample_id|lab_id|hole[_ ]?id|hole id|driilhole_id|from|to|thk|lith|t_date|test_date|date)$/i.test(k)).forEach((k) => { const w = el('div', { class: k === mk ? 'mk' : '' }, gr); el('dt', null, w, k); el('dd', null, w, fmtV(dd[k])); });
    }));
  }

  function wireSumV1() {   // хуучин загвар — ашиглахгүй
    let qq = null; $('smSearch').addEventListener('input', (e) => { clearTimeout(qq); qq = setTimeout(() => { SM.q = e.target.value; SM.lim = 300; renderSum(); }, 180); });
    $('smMore').addEventListener('click', () => { SM.lim += 300; renderSum(); });
    $('smXlsx').addEventListener('click', () => sumExport('xlsx')); $('smCsv').addEventListener('click', () => sumExport('csv'));
    $('p-sum').addEventListener('click', (e) => {
      const p = e.target.closest('#smPeriod button'); if (p) { SM.period = p.dataset.p; SM.lim = 300; renderSum(); return; }
      const lith = e.target.closest('#smLiths button');
      if (lith) {
        if (!lith.dataset.lith) SM.liths = null;
        else { const set = new Set(SM.liths || []); if (set.has(lith.dataset.lith)) set.delete(lith.dataset.lith); else set.add(lith.dataset.lith); SM.liths = set.size ? set : null; }
        SM.lim = 300; renderSum(); return;
      }
      const view = e.target.closest('#smView button'); if (view) { SM.view = view.dataset.v; renderSum(); return; }
      const samp = e.target.closest('#smSamp button'); if (samp) { SM.samp = samp.dataset.s; SM.lim = 300; renderSum(); return; }
      if (e.target.closest('#smFtog')) { SM.fbOpen = !SM.fbOpen; renderSum(); return; }
      if (e.target.closest('#smClear')) { SM.period = 'year'; SM.holes = null; SM.liths = null; SM.samp = 'all'; SM.q = ''; if ($('smSearch')) $('smSearch').value = ''; SM.lim = 300; renderSum(); }
    });
    $('p-sum').addEventListener('change', (e) => {
      const input = e.target;
      if (!input || input.type !== 'checkbox' || !$('smHoles').contains(input)) return;
      const all = [...new Set(SM.rows.map((r) => r.hole))].filter(Boolean);
      if (input.hasAttribute('data-hall')) { SM.holes = null; renderSum(); return; }
      const set = new Set(SM.holes || all);
      if (input.checked) set.add(input.dataset.h); else set.delete(input.dataset.h);
      SM.holes = set.size && set.size < all.length ? set : null;
      renderSum();
    });
    const d = $('smDlg'); $('smDlgClose').addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    let rt = null; window.addEventListener('resize', () => { if (TAB !== 'sum') return; clearTimeout(rt); rt = setTimeout(renderSum, 200); });
  }
  async function sumExport(kind) {
    const sc = sumScope(); if (!sc.length) return;
    let head, data, name;
    const q = SM.q.trim().toLowerCase(), pass = (r) => !q || (r.sid + ' ' + r.lab + ' ' + r.lith + ' ' + r.hole + ' ' + r.tested + ' ' + r.checked).toLowerCase().includes(q);
    const sorter = sumSort;
    if (!SM.test || SM.test === 'all') {
      const rows = (SM._export || []).filter((s) => !q || (s.sid + ' ' + s.lab + ' ' + s.lith + ' ' + s.hole).toLowerCase().includes(q));
      const ks = SUMT.filter((T) => !T.cat);
      head = [t('wo.c.sample'), t('sm.c.lab'), t('col.hole'), 'FROM', 'TO', t('sm.c.lith'), t('sm.ts.prep')].concat(ks.map((T) => sumTest(T.k) + (T.sym ? ' ' + T.sym : '') + (T.unit ? ' (' + T.unit + ')' : '')), ['QC']);
      data = rows.map((s) => [s.sid, s.lab, s.hole, s.fr, s.to, s.lith, s.v.prep ? 1 : 0].concat(ks.map((T) => { const a = (s.v[T.k] || []).filter((v) => typeof v === 'number'); return a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toPrecision(6) : null; }), s.nq + '/' + s.n));
      name = 'lab_summary_all';
    } else {
      const T = SUMBY[SM.test]; await sumLoadData(T.k); const rs = sc.filter((r) => r.k === T.k && pass(r)).sort(sorter), cols = sumCols(rs);
      head = [t('wo.c.sample'), t('sm.c.lab'), t('col.hole'), 'FROM', 'TO', t('sm.c.lith')].concat(cols, [t('sm.c.tdate'), t('sm.c.tested'), t('sm.c.checked'), 'QC']);
      data = rs.map((r) => { const d = SM.data[r.oid] || {}; return [r.sid, r.lab, r.hole, r.fr, r.to, r.lith].concat(cols.map((k) => (d[k] == null ? null : d[k])), [r.td, r.tested, r.checked, r.qc]); });
      name = 'lab_summary_' + T.k;
    }
    if (kind === 'csv') {
      const qf = (v) => (v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
      saveBlob(new Blob(['﻿' + [head].concat(data).map((r) => r.map(qf).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), name + '.csv'); return;
    }
    const btn = $('smXlsx'); btn.disabled = true;
    try {
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet(SM.test === 'all' ? 'Summary' : SM.test, { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] });
      ws.addRow(head).font = { bold: true }; data.forEach((r) => ws.addRow(r));
      ws.columns.forEach((c, i) => { c.width = i === 0 ? 22 : 12; });
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: head.length } };
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name + '.xlsx');
    } catch (e) { alert(t('exp.err', e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }

  /* ================= Нэгдсэн хүснэгт v2 (sumtab.js) ба Зөвлөмжийн хэрэгжилт (sumx.js) =================
     «Нэгдсэн хүснэгт» — эх Excel-ийн хуудас бүр нэг таб, зүүн самбарт хайлт · цооног · литологи · хатуулаг.
     «Зөвлөмжийн хэрэгжилт» → «Хураангуй хүснэгт» — бүс, давхарга, литологи, гүнээр шүүх статистик, хамаарал.
     Нэмэлт эх сурвалж (зөвхөн эдгээр таб нээгдэхэд ачаална): дээжлэлтийн бүртгэл (бүс, гүн, хатуулаг) — CONFIG.fph,
     лог өгөгдлийн Excel (давхарга) — CONFIG.logTitle. Аль нэг нь ачаалагдахгүй бол тухайн шүүлтүүр л нуугдана. */
  const sumKey = (s) => { s = String(s || '').trim().toUpperCase().replace(/\s+/g, ''); const m = s.match(/^(.*?)-(?:GT-?)?0*(\d+)([A-Z]?)$/); return m ? m[1] + '#' + m[2] + m[3] : s; };
  const SR = { p: null, recs: [], hard: new Map(), byHole: new Map() };
  function sumRock() {   // дээжлэлтийн бүртгэл: бүс, гүн, хатуулаг (R1–R7)
    if (SR.p) return SR.p;
    SR.p = (async () => {
      const A = phApi(); if (!A) throw new Error('api');
      let off = 0, out = [];
      for (let g = 0; g < 40; g++) {
        const d = await A.get(CONFIG.fph + '/query', { where: '1=1', outFields: 'OBJECTID,sample_id,hole_id,_from,_to,sampling_unit,strenght', orderByFields: 'OBJECTID', resultOffset: off, resultRecordCount: 2000, returnGeometry: false });
        if (d.error) throw new Error(d.error.message || 'query');
        const fs = d.features || []; out = out.concat(fs.map((f) => f.attributes || f));
        if (!d.exceededTransferLimit || !fs.length) break; off += fs.length;
      }
      SR.recs = out; SR.hard = new Map(); SR.byHole = new Map();
      out.forEach((a) => {
        const r = String(a.strenght || '').trim().toUpperCase(), v = /^R[1-7]$/.test(r) ? r : '';
        if (a.sample_id) SR.hard.set(sumKey(a.sample_id), v);
        const h = normSumHole(sStr(a.hole_id)).toUpperCase(); if (h && a._from != null) (SR.byHole.get(h) || SR.byHole.set(h, []).get(h)).push([+a._from, a._to != null ? +a._to : +a._from, v]);
      });
      return SR;
    })();
    SR.p.catch(() => { SR.p = null; });
    return SR.p;
  }
  const sumHard = (sid, hole, fr) => {
    const v = SR.hard.get(sumKey(sid)); if (v !== undefined) return v;
    const L = SR.byHole.get(String(hole || '').toUpperCase());
    if (L && fr != null && fr !== '') { const d = +fr + 0.01, hit = L.find(([a, b]) => d >= a - 0.02 && d <= b + 0.02); if (hit) return hit[2]; }
    return '';
  };
  let SEAM_P = null;
  function sumSeams() {   // лог өгөгдлийн Excel-ийн LITH хуудас: Hole ID, From, To, Lith, Seam
    if (SEAM_P) return SEAM_P;
    SEAM_P = (async () => {
      const A = phApi(); if (!A) throw new Error('api');
      const sharing = CONFIG.portalUrl + '/sharing';
      const d = await A.get(sharing + '/rest/search', { q: 'title:"' + CONFIG.logTitle + '" AND type:"Microsoft Excel"', num: 20, sortField: 'modified', sortOrder: 'desc' });
      const it = (d.results || []).find((x) => String(x.title || '').replace(/\.xlsx$/i, '').toLowerCase() === CONFIG.logTitle.toLowerCase());
      if (!it) throw new Error('log');
      const blob = await A.blob(sharing + '/rest/content/items/' + it.id + '/data');
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await blob.arrayBuffer());
      const ws = wb.getWorksheet('LITH'); if (!ws) throw new Error('LITH');
      const xv = (v) => { if (v == null) return null; if (typeof v === 'object' && !(v instanceof Date)) { if (v.result != null) return v.result; if (v.richText) return v.richText.map((r) => r.text).join(''); if (v.text != null) return v.text; } return v; };
      const out = []; ws.eachRow((r, i) => { if (i < 2) return; const v = r.values; out.push({ hole: normSumHole(sStr(xv(v[1]))), from: xv(v[2]), to: xv(v[3]), seam: xv(v[5]) }); });
      return out;
    })();
    SEAM_P.catch(() => { SEAM_P = null; });
    return SEAM_P;
  }

  // «Нэгдсэн хүснэгт»: туршилтын бүх багана (эх Excel-ийн дараалал) + цооног, литологи, хатуулаг
  async function sumSheetRows(k) {
    if (SM.dataSt[k] !== 'ok') {
      const a = await sumQuery("test = '" + k + "'", 'OBJECTID,data');
      a.forEach((x) => { try { SM.data[x.OBJECTID] = JSON.parse(x.data || '{}'); } catch (e) { SM.data[x.OBJECTID] = {}; } });
      SM.dataSt[k] = 'ok';
    }
    try { await sumRock(); } catch (e) { /* хатуулаггүйгээр үргэлжилнэ */ }
    const lm = new Map(); SM.rows.forEach((r) => { if (r.lith && !lm.has(sumKey(r.sid))) lm.set(sumKey(r.sid), r.lith); });
    return SM.rows.filter((r) => r.k === k).map((r) => ({ d: SM.data[r.oid] || {}, h: r.hole, l: r.lith || lm.get(sumKey(r.sid)) || '', r: sumHard(r.sid, r.hole, r.fr), sid: r.sid }));
  }
  let SUMTAB_CTX = null;
  function sumTabCtx() {
    if (!SUMTAB_CTX) {
      const cnt = new Map();
      SUMTAB_CTX = {
        get lang() { return LANG; },
        load: sumSheetRows, lithName,
        countOf: (k, holes) => {
          if (!cnt.size) SM.rows.forEach((r) => { cnt.set(r.k, (cnt.get(r.k) || 0) + 1); cnt.set(r.k + '|' + r.hole, (cnt.get(r.k + '|' + r.hole) || 0) + 1); });
          if (!holes) return cnt.get(k) || 0;
          let n = 0; holes.forEach((h) => { n += cnt.get(k + '|' + h) || 0; }); return n;
        },
        onSample: (sid) => sumOpen(sid)
      };
    }
    SUMTAB_CTX.tools = '<button type="button" class="btn" data-stx><span aria-hidden="true">⤓</span> Excel</button>';
    return SUMTAB_CTX;
  }
  function renderSum() {
    const err = $('smErr'); err.hidden = SM.st !== 'err'; if (SM.st === 'err') err.textContent = t('sm.err', SM.err);
    if (SM.st === 'idle') { loadSum(); }
    if (SM.st !== 'ok') { $('smBody').hidden = true; $('smEmpty').hidden = SM.st !== 'load'; $('smEmpty').textContent = t('sm.wait'); return; }
    $('smEmpty').hidden = !!SM.rows.length; $('smEmpty').textContent = t('sm.none'); $('smBody').hidden = !SM.rows.length;
    if (!SM.rows.length || !window.SUMTAB) return;
    $('smSrc').textContent = t('sm.updated', SM.at ? fmtDate(ubDate(SM.at)) : '–');
    window.SUMTAB.open($('smSheets'), sumTabCtx());
  }
  function wireSum() {
    $('p-sum').addEventListener('click', (e) => { if (e.target.closest('[data-stx]')) sumSheetExport(e.target.closest('[data-stx]')); });
    const d = $('smDlg'); $('smDlgClose').addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  }
  async function sumSheetExport(btn) {
    const ST = window.SUMTAB && window.SUMTAB.state, v = ST && ST.view; if (!v || !v.list.length) return;
    btn.disabled = true;
    try {
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
      const ws = wb.addWorksheet(sumTest(ST.k).slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] });
      const head = v.cols.concat(['R']);
      ws.addRow(head).font = { bold: true };
      v.list.forEach((r) => ws.addRow(v.cols.map((c) => { const x = r.d[c]; return typeof x === 'number' && /date/i.test(c) && x > 1e11 ? new Date(x) : x == null ? null : x; }).concat([r.r || null])));
      ws.columns.forEach((c, i) => { c.width = /date/i.test(head[i] || '') ? 12 : i === 0 ? 20 : 12; if (/date/i.test(head[i] || '')) c.numFmt = 'yyyy-mm-dd'; });
      ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: head.length } };
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'lab_summary_' + ST.k + '.xlsx');
    } catch (e) { alert(t('exp.err', e && e.message ? e.message : e)); } finally { btn.disabled = false; }
  }

  // «Зөвлөмжийн хэрэгжилт» → «Хураангуй хүснэгт»
  const RL = { st: 'idle', err: '', ctx: null };
  async function relLoad() {
    RL.st = 'load';
    try {
      const rows = SM.rows.map((r) => ({ k: r.k, sid: r.sid, hole: r.hole, fr: r.fr, to: r.to, lith: r.lith, td: r.td, qc: r.qc, v: r.v }));
      try { await sumRock(); window.SUMX.attachZones(rows, SR.recs); } catch (e) { /* бүсгүйгээр */ }
      try { window.SUMX.attachSeams(rows, await sumSeams()); } catch (e) { /* давхаргагүйгээр */ }
      RL.ctx = { rows, st: { holes: null, liths: null, zones: null, seams: null, depth: '' }, today: ubDate(Date.now()), lithName, get lang() { return LANG; },
        onChange: () => renderRel(), onTest: (k) => { if (window.SUMTAB) window.SUMTAB.state.k = k; setTab('sum'); }, onSample: (sid) => sumOpen(sid) };
      RL.st = 'ok';
    } catch (e) { RL.st = 'err'; RL.err = (e && e.message) || String(e); }
    if (TAB === 'rel') renderRel();
  }
  function renderRel() {
    if (SM.st === 'idle') loadSum();
    const msg = $('rlMsg'), body = $('rlBody');
    if (SM.st === 'ok' && RL.st === 'idle' && window.SUMX) relLoad();
    if (SM.st !== 'ok' || RL.st !== 'ok') {
      msg.hidden = false; msg.textContent = SM.st === 'err' ? t('sm.err', SM.err) : RL.st === 'err' ? t('sm.err', RL.err) : t('rl.wait'); body.hidden = true; return;
    }
    msg.hidden = true; body.hidden = false;
    window.SUMX.render($('rlSide'), $('rlTop'), RL.ctx);
  }

  /* ---------------- «Чанарын хяналт QC/QA» (qcx.js) — 26.07.24-ний зөвлөмжийн дагуу DUP шаардлагатай дээжүүд ----------------
     Нэгдсэн хүснэгтийн мөрүүд (SM.rows) + нягтын эх багана (DEN_MO, SM.data) — нэмэлт эх сурвалжгүй. */
  const QX = { st: 'idle', err: '', stamp: 0, siN: -1, ins: new Map() };
  async function qcxLoad() {
    QX.st = 'load';
    try { if (SM.rows.some((r) => r.k === 'dens')) await sumSheetRows('dens'); if (SM.rows.some((r) => r.k === 'sg')) await sumSheetRows('sg'); QX.stamp = Date.now(); QX.st = 'ok'; } catch (e) { QX.st = 'err'; QX.err = (e && e.message) || String(e); }
    try { QX.speed = (await queryAll(CONFIG.speed, 'OBJECTID')).map((f) => f.attributes); } catch (e) { QX.speed = null; }
    try { await sumRock(); QX.stamp = Date.now(); } catch (e) { /* хатуулаг ачаалагдахгүй бол шүүлтүүр нь нуугдана */ }   // хүснэгт байхгүй/эрхгүй бол хавтас сонгох хэлбэрээр
    if (TAB === 'qcx') renderQcx();
  }
  function renderQcx() {
    if (SM.st === 'idle') loadSum();
    const msg = $('qxMsg'), body = $('qxBody');
    if (SM.st === 'ok' && QX.st === 'idle' && window.QCX) qcxLoad();
    if (SM.st !== 'ok' || QX.st !== 'ok') {
      msg.hidden = false; msg.textContent = SM.st === 'err' ? t('sm.err', SM.err) : QX.st === 'err' ? t('sm.err', QX.err) : t('qx.wait'); body.hidden = true; return;
    }
    msg.hidden = true; body.hidden = false;
    if (QX.siN !== SI.length) {   // Дээжийн бүртгэл: Duplicate CM (DUP хийх дээжийн урт, см эсвэл «Yes»)
      QX.siN = SI.length; QX.ins = new Map();
      SI.forEach((x) => {   // нэг дээжид олон бүртгэл байж болно — тэмдэглэл, Duplicate CM-ийг нийлүүлнэ
        const k = x.sid.toUpperCase(), o = QX.ins.get(k) || { note: '', dup: '' }, j = (p, v) => (v && p.indexOf(v) < 0 ? (p ? p + ' | ' : '') + v : p);
        QX.ins.set(k, { note: j(o.note, String(x.note || '').trim()), dup: j(o.dup, String(x.dup || '').trim()), no: o.no || x.no });
      });
    }
    window.QCX.render(body, { rows: SM.rows, dataOf: (oid) => SM.data[oid], stamp: QX.stamp, inspN: QX.siN, inspOf: (sid) => QX.ins.get(String(sid || '').toUpperCase()), inspAll: () => QX.ins, today: ubDate(Date.now()),
      speedRows: QX.speed, speedStamp: QX.stamp, admin: ADMIN, hardOf: (sid, hole, fr) => (SR.recs.length ? sumHard(sid, hole, fr) : null),
      get lang() { return LANG; }, lithName, labOnly: (h) => LAB_ONLY.has(String(h || '').toUpperCase()), holeRank, onSample: (sid) => sumOpen(sid), loadLib, saveBlob });
  }

  /* ---------------- «Тайлан (PDF)» (pdfx.js) — туршилт хийгдсэн дээжийн PDF тайлан бүрэн эсэх ---------------- */
  function renderPdf() {
    if (!window.PDFX || !window.PDFX_CORE) { $('pxBody').textContent = t('err.lib'); return; }
    if (SM.st === 'idle') loadSum();
    window.PDFX.render($('pxBody'), { api: phApi(), url: CONFIG.rep, odBase: CONFIG.repOd, admin: ADMIN, get lang() { return LANG; }, idb,
      tested: () => (SM.st === 'ok' ? SM.rows : null), sumState: () => ({ st: SM.st, err: SM.err }), onSample: (sid) => sumOpen(sid),
      isLab: (h) => typeOf(String(h || '').trim().toUpperCase()) === 'lab', tip: bindTip, tipHide });
  }

  /* ---------------- «Үлдсэн дээж» (leftx.js) — захиалга − Нэгдсэн хүснэгт − Дээжийн бүртгэл ---------------- */
  function renderLeft() {
    if (!window.LEFTX) { $('lxBody').textContent = t('err.lib'); return; }
    if (SM.st === 'idle') loadSum();
    window.LEFTX.render($('lxBody'), { wo: WO, si: SI, siErr: SI_ERR, resp: RESP, waiting: siWaiting, sum: () => (SM.st === 'ok' ? SM.rows : null), sumState: () => ({ st: SM.st, err: SM.err }), today: ubDate(Date.now()),
      get lang() { return LANG; }, loadLib, saveBlob, href: (sid) => (window.ETT && window.ETT.sampleHref ? window.ETT.sampleHref(sid) : ''), lith: lithName });
  }

  /* ---------------- 5. Өгөгдлийн чанар ---------------- */
  let DQ_CACHE = null;
  function runChecks() {
    if (DQ_CACHE && DQ_CACHE.l === LANG && DQ_CACHE.h === FHOLES) return DQ_CACHE.c;
    const C = [], add = (id, sev, rows) => C.push({ id, sev, rows }), today = ubDate(Date.now()), hs = new Set(FHOLES);
    const rs = ROWS.filter((r) => hs.has(r.hole));
    const over = []; FHOLES.forEach((h) => { const p = PLAN.get(h), d = DONE.get(h); if (!p || !d) return; TK.forEach((k) => { if (d[k] > p[k]) over.push({ date: LASTD.get(h + '|' + k) || '', hole: h, who: '', val: t('t.' + k) + ': ' + fmtI(d[k]) + ' > ' + fmtI(p[k]) }); }); });
    add('over', 'serious', over);
    add('dup', 'serious', rs.filter((r) => r.dup).map((r) => ({ date: r.date, hole: r.hole, who: r.name, val: '#' + r.oid + ' = #' + r.dup.oid + ' · ' + fmtI(r.n) })));
    add('future', 'warning', rs.filter((r) => r.date > today).map((r) => ({ date: r.date, hole: r.hole, who: r.name, val: '#' + r.oid })));
    add('empty', 'warning', rs.filter((r) => !r.n).map((r) => ({ date: r.date, hole: r.hole, who: r.name, val: '#' + r.oid + (r.note ? ' · ' + r.note.slice(0, 60) : '') })));
    add('noOrder', 'info', rs.filter((r) => !PLAN.has(r.hole) && r.n).map((r) => ({ date: r.date, hole: r.hole, who: r.name, val: fmtI(r.n) + ' ' + t('u.n') })));
    add('noName', 'info', rs.filter((r) => !r.name).map((r) => ({ date: r.date, hole: r.hole, who: '', val: '#' + r.oid })));
    add('stale', 'info', progress(FHOLES).filter((p) => p.stale).map((p) => ({ date: p.last || '', hole: '', who: '', val: t('t.' + p.k) + ' · ' + fmtI(p.left) + ' ' + t('col.left').toLowerCase() })));
    if (WO_DONE) {   // захиалгын хуудасны «хийгдсэн» тэмдэг
      const wr = WO.filter((r) => hs.has(r.hole));
      add('woOdd', 'warning', wr.filter((r) => TK.some((k) => r.d[k] && !r.o[k])).map((r) => ({ date: '', hole: r.hole, who: '', val: r.sid + ' · ' + TK.filter((k) => r.d[k] && !r.o[k]).map((k) => t('ts.' + k)).join(', ') })));
      const diff = [];
      FHOLES.forEach((h) => { const rh = wr.filter((r) => r.hole === h); if (!rh.length) return; const dd = DONE.get(h) || zero(); TK.forEach((k) => { const n = rh.filter((r) => r.o[k] && r.d[k]).length; if (n !== dd[k] && (n || dd[k])) diff.push({ date: '', hole: h, who: '', val: t('dq.woDiffV', t('t.' + k), fmtI(n), fmtI(dd[k])) }); }); });
      add('woDiff', 'info', diff);
    }
    if (SI.length) {   // ЭТТ-ийн хариу хүлээж буй лабын асуулга
      add('siWait', 'warning', siScope().filter((x) => x.flag && siWaiting(x) && siAge(x) > 3).map((x) => ({ date: x.date, hole: x.hole, who: x.who, val: x.sid + ' · ' + t('si.b.wait', fmtI(siAge(x))) + ' · ' + x.note.slice(0, 80) })));
    }
    DQ_CACHE = { l: LANG, h: FHOLES, c: C };
    return C;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const checks = runChecks();
    const box = $('dqKpis'); box.innerHTML = '';
    kpi(box, t('dq.total'), fmtI(checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0)), '', []);
    ['serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq' }, list); if (c.sev === 'serious') d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d), tb = el('table', { class: 'tbl wrap' }, wrap), thr = el('tr', null, el('thead', null, tb));
      ['col.date', 'col.hole', 'col.name', 'col.value'].forEach((k) => el('th', { scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb);
      c.rows.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 500).forEach((x) => {
        const tr = el('tr', null, body); el('td', { class: 'nw' }, tr, x.date ? fmtDate(x.date) : '–');
        const th = el('td', { class: 'nw' }, tr); if (x.hole) { const b = el('button', { type: 'button', class: 'linkbtn' }, th, x.hole); b.addEventListener('click', () => openHole(x.hole)); } else th.textContent = '–';
        el('td', { class: 'nw' }, tr, x.who || '–'); el('td', null, tr, String(x.val));
      });
    });
  }

  /* ---------------- Тайлан: PDF · Excel · CSV ---------------- */
  const LIBS = {
    jspdf: { ok: () => window.jspdf && window.jspdf.jsPDF, urls: ['../shared/lib/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'] },
    autotable: { ok: () => window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable, urls: ['../dailyreport/lib/jspdf.plugin.autotable.min.js', 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'] },
    exceljs: { ok: () => window.ExcelJS, urls: ['../shared/lib/exceljs.min.js', 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'] }
  };
  const libCache = {};
  function loadLib(name) {
    const L = LIBS[name];
    if (L.ok()) return Promise.resolve();
    if (libCache[name]) return libCache[name];
    const tryUrl = (src) => new Promise((res, rej) => {
      const d = window.define; window.define = undefined;
      const sc = document.createElement('script'); sc.src = src; sc.async = true;
      sc.onload = () => { window.define = d; L.ok() ? res() : rej(new Error(name)); };
      sc.onerror = () => { window.define = d; sc.remove(); rej(new Error(name)); };
      document.head.appendChild(sc);
    });
    libCache[name] = L.urls.reduce((p, u) => p.catch(() => tryUrl(u)), Promise.reject(new Error('start'))).catch(() => { delete libCache[name]; throw new Error(name); });
    return libCache[name];
  }
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  function toB64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function svgPng(svg, scale) {
    const W = +svg.getAttribute('width'), H = +svg.getAttribute('height');
    const xml = new XMLSerializer().serializeToString(svg);
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => { const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.scale(scale, scale); cx.drawImage(img, 0, 0); res({ dataUrl: cv.toDataURL('image/png'), w: cv.width, h: cv.height }); };
      img.onerror = () => rej(new Error('image'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    });
  }
  const nowUb = () => ubIso(Date.now()).replace('T', ' ');
  const C = (tt, k) => ({ t: tt, k });
  let FONTS = null;
  async function pdfFonts(doc) {
    if (!FONTS) { FONTS = Promise.all(['../dailyreport/lib/Inter-Regular.ttf', '../dailyreport/lib/Inter-SemiBold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(toB64))); FONTS.catch(() => { FONTS = null; }); }
    const [reg, bold] = await FONTS;
    doc.addFileToVFS('Inter-Regular.ttf', reg); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    doc.addFileToVFS('Inter-SemiBold.ttf', bold); doc.addFont('Inter-SemiBold.ttf', 'Inter', 'bold');
    doc.setFont('Inter', 'normal');
  }
  function buildReport() {
    const P = progress(FHOLES), rows = FROWS.filter((r) => !r.dup), pl = P.reduce((a, p) => a + p.plan, 0), dn = P.reduce((a, p) => a + p.done, 0);
    const R = { P, rows, file: 'ETT-Geotech_lab-progress_' + F.from + '_' + F.to, date: nowUb(), period: fmtDate(F.from) + ' – ' + fmtDate(F.to) };
    R.info = [[t('rep.period'), R.period], [t('rep.made'), R.date], [t('rep.by'), USER || '–']];
    R.sum = [[t('k.prog'), pctF(dn, pl) + ' · ' + t('k.progSub', fmtI(dn), fmtI(pl))], [t('k.left'), fmtI(pl - dn)], [t('k.total'), fmtI(rows.reduce((a, r) => a + r.n, 0)) + ' · ' + t('k.totalSub', fmtI(rows.length), fmtI(uniq(rows.map((r) => r.date)).length))]];
    R.progT = { title: t('rep.tProg'), cols: [C(t('col.test')), C(t('col.done'), 'int'), C(t('col.plan'), 'int'), C(t('col.left'), 'int'), C(t('col.pct')), C(t('col.pace'), 'int'), C(t('col.eta')), C(t('col.last'))],
      rows: P.map((p) => [t('t.' + p.k), p.done, p.plan, p.left, pctF(p.done, p.plan), Math.round(p.perWeek), p.eta || (p.left ? '–' : t('tc.done')), p.last || '']) };
    R.mxT = { title: t('rep.tMatrix'), cols: [C(t('col.hole'))].concat(TK.map((k) => C(t('ts.' + k)))).concat([C(t('col.pct'))]),
      rows: FHOLES.map((h) => { const r = holeRow(h); return [h].concat(TK.map((k) => (r.plan ? fmtI(r.done[k]) + '/' + fmtI(r.plan[k]) : (r.done[k] ? fmtI(r.done[k]) : '')))).concat([r.pl ? pctF(r.dn, r.pl) : t('m.noPlan')]); }) };
    R.dayT = { title: t('rep.tDays'), cols: [C(t('col.date')), C(t('col.hole')), C(t('col.reg'))].concat(TK.map((k) => C(t('ts.' + k), 'int'))).concat([C(t('col.sum'), 'int'), C(t('col.note'))]),
      rows: FROWS.map((r) => [r.date, r.hole, r.name].concat(TK.map((k) => r.c[k] || null)).concat([r.n, [r.note, r.dup ? t('dq.dup') : ''].filter(Boolean).join(' · ')])) };
    if (ADMIN) { const dq = []; runChecks().forEach((c) => c.rows.forEach((x) => dq.push([t('sev.' + c.sev), t('dq.' + c.id), x.date, x.hole, x.who, String(x.val)]))); R.dqT = { title: t('rep.tDq'), cols: [C('Severity'), C('Check'), C(t('col.date')), C(t('col.hole')), C(t('col.name')), C(t('col.value'))], rows: dq }; }
    return R;
  }
  const cellTxt = (v, c) => v == null || v === '' ? '' : c && c.k === 'int' ? fmtI(v) : String(v);
  async function repImages(R) {
    const out = {};
    if (R.rows.length) out.daily = await svgPng(dailyChart(R.rows, { W: 1100, H: 380, exp: true, title: t('rep.cDaily'), sub: R.period, from: F.from, to: F.to, bin: binOf(F.from, F.to) }), 2);
    out.prog = await svgPng(progChart(R.P, { W: 1100, title: t('rep.cProg') }), 2);
    return out;
  }
  const PDF_MAX = 400;
  async function repPdf(R, IM) {
    await loadLib('jspdf'); await loadLib('autotable');
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    await pdfFonts(doc);
    const PW = 297, PH = 210, MG = 12, NAVY = [12, 40, 57], GRAYc = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
    const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
    const img = (im, x, y, wmax, hmax) => { let w = wmax, h = w * im.h / im.w; if (h > hmax) { h = hmax; w = h * im.w / im.h; } doc.addImage(im.dataUrl, 'PNG', x + (wmax - w) / 2, y, w, h, undefined, 'FAST'); return h; };
    const kv = (rows, x, y, w) => { doc.autoTable({ startY: y, body: rows, margin: { left: x }, tableWidth: w, theme: 'grid', styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.12, textColor: INK }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [243, 246, 248], cellWidth: 44 } } }); return doc.lastAutoTable.finalY; };
    font('bold', 16, NAVY); doc.text(t('rep.title'), MG, 16);
    font('normal', 9, GRAYc); doc.text(R.period + '  ·  RegaPro · ' + t('crumb'), MG, 22);
    const y0 = Math.max(kv(R.info, MG, 27, 105), kv(R.sum, MG + 112, 27, PW - 2 * MG - 112)) + 4;
    img(IM.prog, MG, y0, PW - 2 * MG, PH - y0 - 12);
    if (IM.daily) { doc.addPage(); img(IM.daily, MG, 14, PW - 2 * MG, PH - 28); }
    const table = (tb, maxRows) => {
      if (!tb || !tb.rows.length) return;
      doc.addPage(); font('bold', 12, NAVY); doc.text(tb.title, MG, 15);
      const rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      doc.autoTable({ startY: 19, head: [tb.cols.map((c) => c.t)], body: rows.map((r) => r.map((v, i) => cellTxt(v, tb.cols[i]))), margin: { left: MG, right: MG, top: 14, bottom: 14 }, theme: 'grid',
        styles: { font: 'Inter', fontSize: 7.6, cellPadding: 1.2, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak', valign: 'top' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] },
        columnStyles: Object.fromEntries(tb.cols.map((c, i) => [i, { halign: c.k ? 'right' : 'left' }])) });
      if (rows.length < tb.rows.length) { font('normal', 8.5, GRAYc); doc.text(t('rep.more', fmtI(tb.rows.length)), MG, doc.lastAutoTable.finalY + 5); }
    };
    table(R.progT); table(R.mxT); table(R.dayT, PDF_MAX);
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); font('normal', 7.5, GRAYc); doc.text(t('rep.title') + ' · ' + R.period + ' · ' + i + ' / ' + n, PW - MG, PH - 6, { align: 'right' }); }
    saveBlob(doc.output('blob'), R.file + '.pdf');
  }
  async function repXlsx(R, IM) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839';
    const sheet = (title, tb, widths) => {
      const ws = wb.addWorksheet(title.slice(0, 31).replace(/[[\]:*?/\\]/g, ' '), { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.columns = tb.cols.map((c, i) => ({ header: c.t, width: (widths && widths[i]) || Math.max(10, Math.min(40, c.t.length + 4)), style: c.k ? { numFmt: '#,##0' } : {} }));
      ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true }; });
      ws.getRow(1).height = 30;
      tb.rows.forEach((r) => ws.addRow(r.map((v) => (v == null || v === '' ? null : v))));
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: tb.cols.length } };
    };
    const ws0 = wb.addWorksheet(t('rep.xMain'));
    ws0.getColumn(1).width = 30; ws0.getColumn(2).width = 80;
    ws0.getCell('A1').value = t('rep.title'); ws0.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    ws0.getCell('A2').value = R.period + ' · RegaPro · ' + t('crumb');
    R.info.concat([['', '']], R.sum).forEach((p, i) => { if (!p[0]) return; const r = ws0.getRow(4 + i); r.getCell(1).value = p[0]; r.getCell(1).font = { bold: true }; r.getCell(2).value = p[1]; });
    let row = 4 + R.info.length + 1 + R.sum.length + 2;
    ['prog', 'daily'].forEach((k) => { const im = IM[k]; if (!im) return; const w = 1000, h = Math.round(w * im.h / im.w); ws0.addImage(wb.addImage({ base64: im.dataUrl, extension: 'png' }), { tl: { col: 0, row }, ext: { width: w, height: h } }); row += Math.ceil(h / 20) + 2; });
    sheet(t('rep.tProg'), R.progT, [28, 10, 11, 10, 8, 14, 13, 12]);
    sheet(t('rep.tMatrix'), R.mxT, [16].concat(TK.map(() => 11)).concat([10]));
    sheet(t('rep.tDays'), R.dayT, [12, 16, 14].concat(TK.map(() => 9)).concat([9, 50]));
    if (R.dqT) sheet(t('rep.tDq'), R.dqT, [12, 30, 12, 16, 14, 50]);
    saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), R.file + '.xlsx');
  }
  function repCsv(R) {
    const esc = (v) => { if (v == null) return ''; const s = String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const tb = R.dayT, lines = [tb.cols.map((c) => esc(c.t)).join(',')].concat(tb.rows.map((r) => r.map(esc).join(',')));
    saveBlob(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), R.file + '.csv');
  }
  async function runExport() {
    const f = (document.querySelector('input[name=expFmt]:checked') || {}).value || 'pdf';
    const st = $('expStatus'); st.className = ''; st.innerHTML = '<span class="spin"></span> ' + t('exp.busy'); $('expGo').disabled = true;
    try {
      const R = buildReport();
      if (f === 'csv') repCsv(R);
      else { const IM = await repImages(R); if (f === 'pdf') await repPdf(R, IM); else await repXlsx(R, IM); }
      st.textContent = t('exp.done');
    } catch (e) { st.className = 'err'; st.textContent = t('exp.err', (e && e.message) || e); }
    finally { $('expGo').disabled = false; }
  }
  function openExport() {
    $('expScope').textContent = t('exp.scope', fmtDate(F.from), fmtDate(F.to), fmtI(FHOLES.length), fmtI(FROWS.length));
    $('expStatus').textContent = ''; const d = $('expDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  /* ---------------- Хэл, үйл явдал ---------------- */
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('[data-i18n-al]').forEach((n) => { n.setAttribute('aria-label', t(n.dataset.i18nAl)); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    if (USER) $('userBtn').textContent = USER + ' · ' + t('signout');
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => setTab(b.id.slice(2))));
    $('presets').addEventListener('click', (e) => { const b = e.target.closest('button[data-days]'); if (!b || !ROWS.length) return; setPreset(b.dataset.days); update(); });
    $('months').addEventListener('click', (e) => { const b = e.target.closest('button[data-m]'); if (!b || !ROWS.length) return; setPreset('m:' + b.dataset.m); update(); });
    $('mOlder').addEventListener('change', (e) => { if (!e.target.value || !ROWS.length) return; setPreset('m:' + e.target.value); update(); });
    const onDate = () => { let a = $('dFrom').value, b = $('dTo').value; if (!a || !b) return; if (a > b) { const x = a; a = b; b = x; } F.from = a; F.to = b; F.preset = 'custom'; update(); };
    $('dFrom').addEventListener('change', onDate); $('dTo').addEventListener('change', onDate);
    hpInit();
    $('clearAll').addEventListener('click', () => { F.exHole.clear(); F.test = null; setPreset('all'); renderFilters(); update(); });
    $('binSeg').addEventListener('click', (e) => { const b = e.target.closest('button[data-b]'); if (!b) return; BIN = b.dataset.b; store.set('lp_bin', BIN); renderDaily(FROWS.filter((r) => !r.dup)); });
    let hq = null; $('holeSearch').addEventListener('input', (e) => { clearTimeout(hq); hq = setTimeout(() => { SS.hq = e.target.value; if (TAB === 'holes') renderHoles(); }, 160); });
    $('woOrd').addEventListener('click', () => { WS.ord = !WS.ord; renderOrders(); });
    $('woLeft').addEventListener('click', () => { WS.left = !WS.left; renderOrders(); });
    $('woLith').addEventListener('change', (e) => { WS.lith = e.target.value; renderOrders(); });
    $('woTest').addEventListener('change', (e) => { WS.test = e.target.value; renderOrders(); });
    let wq = null; $('woSearch').addEventListener('input', (e) => { clearTimeout(wq); wq = setTimeout(() => { WS.q = e.target.value; if (TAB === 'orders') renderOrders(); }, 160); });
    $('woXlsx').addEventListener('click', () => woExport('xlsx')); $('woCsv').addEventListener('click', () => woExport('csv'));
    let sq = null; $('siSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { IS.q = e.target.value; if (TAB === 'insp') renderInsp(); }, 160); });
    let rq = null; $('siRegSearch').addEventListener('input', (e) => { clearTimeout(rq); rq = setTimeout(() => { IS.rq = e.target.value; if (TAB === 'insp') renderInsp(); }, 160); });
    $('siAll').addEventListener('change', (e) => { IS.sel.clear(); if (e.target.checked) IS.vis.forEach((s) => IS.sel.add(s)); IS.arm = false; renderInsp(); });
    $('siBulkAns').addEventListener('click', () => { IS.bulk = !IS.bulk; renderInsp(); });
    $('siBulkClose').addEventListener('click', (e) => siBulkClose(e.currentTarget));
    $('siRep').addEventListener('click', (e) => { e.stopPropagation(); siRepMenu(); });
    $('siXlsx').addEventListener('click', () => siExport('xlsx')); $('siCsv').addEventListener('click', () => siExport('csv'));
    let dq = null; $('daySearch').addEventListener('input', (e) => { clearTimeout(dq); dq = setTimeout(() => { SS.dq = e.target.value; if (TAB === 'days') renderDays(); }, 160); });
    $('refreshBtn').addEventListener('click', () => { if (API) loadData(true); });
    $('filterToggle').addEventListener('click', () => { const f = $('filters'); const o = !f.classList.contains('open'); f.classList.toggle('open', o); $('filterToggle').setAttribute('aria-expanded', String(o)); });
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); DQ_CACHE = null; if (ROWS.length) { renderFilters(); update(); } else renderTab(); }));
    $('expBtn').addEventListener('click', openExport); $('expBtnTop').addEventListener('click', openExport);
    $('expClose').addEventListener('click', () => $('expDlg').close()); $('expCancel').addEventListener('click', () => $('expDlg').close()); $('expGo').addEventListener('click', runExport);
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== TAB) setTab(h, true); });
    if (window.ResizeObserver) { let rt = null, lw = 0; new ResizeObserver(() => { const w = $('main').clientWidth; if (Math.abs(w - lw) < 4) return; lw = w; clearTimeout(rt); rt = setTimeout(renderTab, 140); }).observe($('main')); }
    setInterval(() => { if (!document.hidden && API && ROWS.length) loadData(true); }, CONFIG.refreshMin * 60e3);
  }

  /* ---------------- Эхлэл ---------------- */
  function boot() {
    applyI18n(); wire(); wireQA(); wirePhotos(); wireSum();
    if (window.LP_SUM_FIXTURE) {
      const fx = window.LP_SUM_FIXTURE;
      USER = fx.user || 'Preview';
      $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout');
      $('loading').style.display = 'none'; $('signin').style.display = 'none';
      SM.rows = (fx.rows || []).map((r) => Object.assign({}, r, { hole: normSumHole(r.hole) }));
      SM.at = fx.at || Date.now(); SM.st = 'ok';
      if (fx.si) ingestSI(fx.si);
      setTab('sum', true); renderSum();
      return;
    }
    const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h, true);
    { let qt = null; try { qt = new URLSearchParams(location.search).get('tab'); } catch (e) { /* хуучин хөтөч */ } if (TABS.includes(qt)) { setTab(qt, true); history.replaceState(null, '', location.pathname + '#' + qt); } }
    if (window.LP_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.LP_FIXTURE;
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      if (fx.now) Date.now = () => fx.now;
      ingest(fx.dr, fx.wo); ingestSI(fx.si || []); ingestResp(fx.er || []); if (fx.qa) ingestQA(fx.qa); setPreset(fx.preset || 'all'); $('loading').style.display = 'none'; renderFilters(); update(); setAdmin(fx.admin !== false); deepGo();
      return;
    }
    if (typeof window.require !== 'function') { showError(t('err.lib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        info: (url) => esriRequest(url, { query: { f: 'json' }, responseType: 'json' }).then((r) => r.data),
        add: (url, features) => esriRequest(url + '/addFeatures', { method: 'post', query: { f: 'json', features: JSON.stringify(features) }, responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        post: (url, q) => esriRequest(url, { method: 'post', query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        form: (url, fd) => { fd.append('f', 'json'); return esriRequest(url, { method: 'post', body: fd, responseType: 'json' }).then((r) => r.data); },
        blob: (url) => esriRequest(url, { responseType: 'blob' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('signout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
          setAdmin(!!(p.user && p.user.role === 'org_admin'));
        }).catch(() => {});
        loadData(false);
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => showError(t('err.signin', (e && e.message) || e)));
      });
    }, () => showError(t('err.lib')));
  }
  window.LP = { boot, _state: F };
})();
