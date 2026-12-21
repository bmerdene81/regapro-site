/* =====================================================================
   RegaPro · ETT Geotech — Дээжийн жагсаалт (дээж бүрийн паспорт)
   Дээж бүрийг талбайгаас лабораторийн туршилт хүртэл нэг дор хянана:
     1. Талбайн дээжлэлт («Rock Sample Logging»: гүн, чулуулаг, бүтэн байдал, сав)
     2. Тээвэрлэлт («SAMPLE COC»: илгээсэн, лабд хүлээн авсан)
     3. Лабын хүлээн авалт, үзлэг («Sample Inspection»)
     4. Лабын туршилт (SG, нягт, чийг, UCS, BTS, гурван тэнхлэгт, шууд шилжилт, slake, чийгт мэдрэмж)
   Нэвтрэлт: ArcGIS OAuth (ЭТТ төвийн нийтлэг апп). Хуудас өгөгдөл хадгалахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const SV = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    rock: SV + 'service_e2a62e28a59f48c0a380402e682d994d/FeatureServer',
    coc: SV + 'service_9eea19fc974a49cabedd04988b7b0d98/FeatureServer/0',
    insp: SV + 'service_810a15df63ab45f48b17368b74562228/FeatureServer/1',
    rockFormId: '0cec8d5adbdc4da99ea4d26860ffe747',
    tzOffsetH: 8,
    refreshMin: 15,
    pageSize: 100,
    notSentDays: 14,       // дээжилснээс хойш ийм хугацаанд илгээгээгүй бол анхааруулна
    labWaitDays: 60,       // лабд ирснээс хойш ийм хугацаанд туршаагүй бол «удаж буй»
    slots: 8, pairDays: 4, transitDays: 2, lateDays: 1   // тээвэрлэлтийн бүртгэлийг холбох (Дээж тээвэрлэлт хэрэгсэлтэй ижил)
  };
  // Лабын туршилт бүр: үйлчилгээ, дээжийн дугаарын талбар, гол үр дүн
  const TESTS = [
    { k: 'mc', url: SV + 'Moist/FeatureServer/0', oid: 'FID', id: 'SAM_ID', v: 'W_', unit: '%', d: 1, date: 'T_DATE', fields: 'FID,SAM_ID,LAB_ID,W_,T_DATE,S_DATE' },
    { k: 'dens', url: SV + 'service_d1f64eef91af437991d47f282c6d1422/FeatureServer/2', id: 'sam_id', v: 'density_g_sm3', v2: 'dry_density_g_sm3', unit: 'g/cm³', d: 2, date: null, fields: 'objectid,sam_id,sub_sample,density_g_sm3,dry_density_g_sm3,moisture_content_pct,CreationDate' },
    { k: 'sg', url: SV + 'service_65ce2188c8ab456bb4911b4821936a2b/FeatureServer/2', id: 'sam_id', v: 'specific_gravity_ssd', v2: 'absorption_percent', unit: '', d: 2, date: 't_date', fields: 'objectid,sam_id,sub_sample,specific_gravity_ssd,absorption_percent,t_date,CreationDate' },
    { k: 'ucs', url: SV + 'service_9c63e75a26874f639d215201201533ef/FeatureServer/1', id: 'sample_id', v: 'maximum_strength_mpa', v2: 'Esec_Gpa', unit: 'MPa', d: 1, date: 't_date', fields: 'objectid,sample_id,maximum_strength_mpa,Esec_Gpa,failure_mode,t_date,CreationDate' },
    { k: 'bts', url: SV + 'service_94909b9699e846d5a97802bd8a7a4780/FeatureServer/1', id: 'sample_id', v: 'maximum_strength_mpa', unit: 'MPa', d: 2, date: 't_date', fields: 'objectid,sample_id,maximum_strength_mpa,failure_mode,t_date,CreationDate' },
    { k: 'tri', url: SV + 'service_57f0bc6cea09480ab2e331983c960385/FeatureServer/2', id: 'sample__id', v: 'maximum_strength_mpa', v2: 'Confining_pressure', unit: 'MPa', d: 1, date: 't_date', fields: 'objectid,sample__id,sub_sample,Confining_pressure,maximum_strength_mpa,t_date,CreationDate' },
    { k: 'dsh', url: SV + 'service_8441a0d3495746c5bb216c0807a9a533/FeatureServer/1', id: 'sample_id', v: 'Apparent_Cohesion', v2: 'Angle_Shear_Resistance', unit: 'MPa', d: 2, date: 't_date', fields: 'objectid,sample_id,Apparent_Cohesion,Angle_Shear_Resistance,t_date,CreationDate' },
    { k: 'slk', url: SV + 'service_561db37ba9134e3987a9f704e606dc5a/FeatureServer/1', id: 'sample_id', v: 'slake_index_2_pct', v2: 'durability_type', unit: '%', d: 1, date: 't_date', fields: 'objectid,sample_id,slake_index_2_pct,durability_type,t_date,CreationDate' },
    { k: 'msn', url: SV + 'service_149a652af3744705baa90df390e57fe3/FeatureServer/1', id: 'sample_id', v: 'rating', unit: '', d: 0, date: 't_date', fields: 'objectid,sample_id,rating,t_date,CreationDate' }
  ];
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;
  const FONT_SVG = 'Inter, Segoe UI, Arial, sans-serif';

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Дээжийн жагсаалт · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Дээжийн жагсаалт',
      asof: 'Сүүлийн дээжлэлт: {0} · {1} дээж · {2} цооног', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      download: 'Тайлан татах', 'exp.btn': 'Тайлан татах', cancel: 'Болих', filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', loading: 'Өгөгдөл ачаалж байна…', noData: 'Сонгосон шүүлтүүрт дээж алга',
      'tab.overview': 'Тойм', 'tab.samples': 'Дээж', 'tab.holes': 'Цооног', 'tab.tests': 'Туршилт', 'tab.dq': 'Өгөгдлийн чанар',
      'f.period': 'Дээжилсэн хугацаа', 'f.from': 'Эхлэх', 'f.to': 'Дуусах', 'f.type': 'Цооногийн төрөл', 'f.stage': 'Явц',
      'p.90': '90 хоног', 'p.180': '180 хоног', 'p.year': 'Энэ он', 'p.all': 'Бүгд', all: 'Бүгд',
      'type.WTSBH': 'WTSBH', 'type.OBH': 'OBH', 'type.BTEBH': 'BTEBH', 'type.other': 'Бусад',
      'st.tested': 'Туршсан', 'st.lab': 'Лабд байгаа', 'st.transit': 'Замд', 'st.field': 'Талбайд',
      'st.tested.d': 'Ядаж нэг туршилтын үр дүн орсон', 'st.lab.d': 'Лабд хүлээн авсан, туршилт хүлээгдэж буй', 'st.transit.d': 'Илгээсэн, лабд хүлээн авсан бүртгэлгүй', 'st.field.d': 'Тээвэрлэлтийн бүртгэлд ороогүй',
      'stg.logged': 'Дээжилсэн', 'stg.sent': 'Илгээсэн', 'stg.recv': 'Лабд хүлээн авсан', 'stg.insp': 'Лабын үзлэг', 'stg.tested': 'Туршсан',
      'u.d': 'хоног', 'u.m': 'м', 'u.s': 'дээж', 'u.r': 'үр дүн',
      'tst.mc': 'Чийгийн агууламж', 'tst.dens': 'Нягт', 'tst.sg': 'Хувийн жин', 'tst.ucs': 'Нэг тэнхлэгийн шахалтын бат бөх', 'tst.bts': 'Суналтын бат бөх', 'tst.tri': 'Гурван тэнхлэгийн шахалтын бат бөх', 'tst.dsh': 'Шилжилтийн бат бөх', 'tst.slk': 'Усанд задрах тэсвэр', 'tst.msn': 'Чийгэнд мэдрэмтгий байдал',
      'ts.mc': 'Чийг', 'ts.dens': 'Нягт', 'ts.sg': 'Хувийн жин', 'ts.ucs': 'Нэг тэнх. б.б.', 'ts.bts': 'Суналт б.б.', 'ts.tri': 'Гурван тэнх. б.б.', 'ts.dsh': 'Шилжилт б.б.', 'ts.slk': 'У. задрах тэсвэр', 'ts.msn': 'Ч. мэдрэмтгий',
      'tsy.mc': 'W', 'tsy.dens': 'ρ', 'tsy.sg': 'SG', 'tsy.ucs': 'UCS', 'tsy.bts': 'BTS', 'tsy.tri': 'TRI', 'tsy.dsh': 'DS', 'tsy.slk': 'SDI', 'tsy.msn': 'MS',
      'tv.mc': 'Чийг, %', 'tv.dens': 'Нягт, g/cm³', 'tv.sg': 'Хувийн жин', 'tv.ucs': 'σc, MPa', 'tv.bts': 'σt, MPa', 'tv.tri': 'σ1, MPa', 'tv.dsh': 'c, MPa', 'tv.slk': 'Id2, %', 'tv.msn': 'Үнэлгээ',
      't2.dens': 'хуурай', 't2.sg': 'шингээлт %', 't2.ucs': 'Esec GPa', 't2.tri': 'σ3', 't2.dsh': 'φ°', 't2.slk': 'төрөл',
      // KPI
      'k.samples': 'Нийт дээж', 'k.samplesSub': '{0} цооногт · {1} м', 'k.recv': 'Лабд хүрсэн', 'k.recvSub': '{0}%', 'k.tested': 'Туршсан', 'k.testedSub': '{0}% · {1} үр дүн',
      'k.waiting': 'Лабд туршилт хүлээж буй', 'k.waitingSub': '{0} нь {1}+ хоног', 'k.toLab': 'Лабд хүрэх хугацаа', 'k.toLabSub': 'дээжилснээс (медиан)', 'k.field': 'Талбайд байгаа', 'k.fieldSub': '{0} нь {1}+ хоног',
      // график
      'c.funnel': 'Дээжийн явц', 'c.funnelSub': 'дээжлэлтээс туршилт хүртэл', 'c.holes': 'Цооног бүрийн явц', 'c.holesSub': 'дээжийн тоо',
      'c.tests': 'Туршилтын төрөл', 'c.testsSub': 'туршсан дээж', 'c.flow': 'Сар бүрийн урсгал', 'c.flowSub': 'дээжийн тоо',
      'c.depth': 'Дээж гүнээр, м', 'c.matrix': 'Цооног × туршилт', 'c.matrixSub': 'туршсан дээжийн тоо',
      'fl.logged': 'дээжилсэн', 'fl.recv': 'лабд хүрсэн', 'fl.tested': 'туршсан',
      // хүснэгт
      'col.id': 'Дээж', 'col.hole': 'Цооног', 'col.depth': 'Гүн, м', 'col.from': 'Дээд, м', 'col.to': 'Доод, м', 'col.thk': 'Урт, м', 'col.lith': 'Чулуулаг', 'col.cond': 'Бүтэн байдал', 'col.stage': 'Явц', 'col.tests': 'Туршилт',
      'col.date': 'Огноо', 'col.logged': 'Дээжилсэн', 'col.sent': 'Илгээсэн', 'col.recv': 'Лабд ирсэн', 'col.insp': 'Үзлэг', 'col.firstTest': 'Эхний туршилт', 'col.zone': 'Ач холб.', 'col.unit': 'Хэсэг', 'col.str': 'Хатуулаг', 'col.wth': 'Өгөршил', 'col.cooler': 'Сав',
      'col.samples': 'Дээж', 'col.range': 'Гүний хүрээ', 'col.pRecv': 'Лабд', 'col.pTested': 'Туршсан', 'col.nTests': 'Үр дүн', 'col.last': 'Сүүлд',
      'col.test': 'Туршилт', 'col.n': 'Дээж', 'col.rows': 'Үр дүн', 'col.holes': 'Цооног', 'col.period': 'Хугацаа', 'col.med': 'Медиан', 'col.min': 'Бага', 'col.max': 'Их', 'col.value': 'Утга', 'col.edit': 'Засах', 'col.by': 'Хэн',
      'col.logger': 'Бүртгэгч', 'col.note': 'Тайлбар', 'col.labCode': 'Лабын код', 'col.mean': 'Дундаж', 'col.sub': 'Дэд дээж',
      's.search': 'Дээж, цооног, чулуулгаар хайх (ж: 26042-GT-015)', 's.count': '{0} дээж', 's.pick': 'Жагсаалтаас дээж сонгоно уу', 's.page': '{0}–{1} / {2}', 's.prev': '‹ Өмнөх', 's.next': 'Дараах ›',
      's.test': 'Туршилт', 's.anyTest': '— Бүх туршилт —', 's.noTest': 'Туршилтгүй', 's.keys': '↑ ↓ товчоор дараагийн дээж рүү шилжинэ',
      'd.field': 'Талбайн дээжлэлт', 'd.life': 'Явц', 'd.coc': 'Тээвэрлэлт', 'd.lab': 'Лабын үзлэг', 'd.tests': 'Туршилтын үр дүн', 'd.noTests': 'Туршилтын үр дүн хараахан ороогүй',
      'd.trip': '{0} · {1}', 'd.tripOpen': 'Тээвэрлэлтийг нээх ↗', 'd.disp': 'илгээсэн', 'd.rcv': 'хүлээн авсан', 'd.days': '{0} хоног', 'd.dup': 'давхардал (_D)', 'd.inField': 'талбайн бүртгэлд байхгүй',
      'h.search': 'Цооног хайх', 'h.count': '{0} цооног', 'h.pick': 'Жагсаалтаас цооног сонгоно уу', 'h.sum': '{0} дээж · {1}–{2} м · {3} – {4}',
      'h.pdf': 'Цооногийн дээжийн тайлан (PDF)', 'h.list': 'Дээжүүд', 'h.gaps': 'Дугаар алгассан: {0}', 'h.open': 'Дээжүүдийг жагсаалтаар харах →',
      't.sum': '{0} дээж · {1} үр дүн · {2} цооног', 't.open': 'Энэ туршилттай дээжүүд →',
      edit: 'Засах ↗', none: '–', yes: 'Тийм', no: 'Үгүй', other: 'Бусад', unknown: 'Тодорхойгүй',
      cooler: 'Cooler {0}', box: 'Box {0}', numC: '№{0}', noLabel: 'шошгогүй',
      // өгөгдлийн чанар
      'sev.critical': 'Ноцтой', 'sev.serious': 'Анхаарах', 'sev.warning': 'Сануулга', 'sev.info': 'Мэдээлэл',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Сонгосон шүүлтүүрт асуудал илрээгүй',
      'dq.dupId': 'Талбайн бүртгэлд давхардсан дугаар', 'dq.dupId.w': 'Нэг дугаар хоёр удаа бүртгэгдсэн — аль нэгийг нь засах эсвэл устгах хэрэгтэй.',
      'dq.badId': 'Дугаарын формат буруу', 'dq.badId.w': 'Дээжийн дугаар «WTSBH_26042-GT-015» хэлбэрт таарахгүй байна (илүү тэмдэгт, үсэг).',
      'dq.labUnknown': 'Лабд байгаа боловч талбайн бүртгэлгүй', 'dq.labUnknown.w': 'Лабын үзлэг, туршилтад орсон боловч талбайн дээжлэлтийн бүртгэлд олдсонгүй.',
      'dq.notSent': 'Удаан хугацаанд илгээгээгүй', 'dq.notSent.w': 'Дээжилснээс хойш 14-өөс дээш хоног болсон, тээвэрлэлтийн бүртгэлд ороогүй.',
      'dq.transit': 'Илгээсэн, хүлээн авсан нь бүртгэгдээгүй', 'dq.transit.w': 'Илгээлтийн бүртгэлд байгаа боловч лабд хүлээн авсан бүртгэл, үзлэг алга.',
      'dq.labWait': 'Лабд удаж буй', 'dq.labWait.w': 'Лабд ирснээс хойш 60-аас дээш хоног туршилтын үр дүн ороогүй.',
      'dq.noRecv': 'Туршсан боловч хүлээн авалтгүй', 'dq.noRecv.w': 'Туршилтын үр дүн байгаа боловч тээвэрлэлт, лабын үзлэгийн бүртгэлд ороогүй.',
      'dq.fromTo': 'Гүн, урт зөрүүтэй', 'dq.fromTo.w': 'Доод гүн ≤ дээд гүн, эсвэл «Урт» нь доод − дээд гүнтэй таарахгүй.',
      'dq.overlap': 'Гүний интервал давхацсан', 'dq.overlap.w': 'Нэг цооногийн хоёр дээжийн интервал давхацсан.',
      'dq.gap': 'Дугаар алгассан', 'dq.gap.w': 'Цооногийн дээжийн дугаарлалтад орхигдсон дугаар байна.',
      'dq.testDup': 'Давхардсан туршилт (_D)', 'dq.testDup.w': 'Чанарын хяналтын давхардал — үр дүнгийн дунджид оруулсан.',
      'dq.extraId': 'Талбайн бус дугаартай туршилт', 'dq.extraId.w': 'GTE, чанарын хяналтын (TU-QC) болон бусад дугаартай туршилтын мөр — дээжийн жагсаалтад ороогүй.',
      'dq.noLith': 'Чулуулаггүй дээж', 'dq.noLith.w': 'Чулуулгийн код бөглөөгүй.',
      // тайлан
      'exp.title': 'Тайлан татах', 'exp.scope': 'Хамрах хүрээ: {0} – {1} · {2} дээж · {3} цооног', 'exp.fmt': 'Хэлбэр',
      'exp.pdfD': 'Хэвлэхэд бэлэн, график + хүснэгт', 'exp.docxD': 'Засварлах боломжтой баримт', 'exp.xlsxD': 'График + бүх хүснэгт, дээж бүр', 'exp.csvD': 'Дээж бүр мөрөөр, бусад программд', 'exp.pngD': 'Нэг хуудас зураг', 'exp.svgD': 'Вектор зураг',
      'exp.go': 'Татах', 'exp.busy': 'Бэлтгэж байна…', 'exp.done': 'Татаж авлаа ✓', 'exp.err': 'Алдаа: {0}',
      'rep.title': 'Дээжийн жагсаалтын тайлан', 'rep.period': 'Хугацаа', 'rep.made': 'Бэлтгэсэн', 'rep.by': 'Бэлтгэсэн хүн', 'rep.filter': 'Шүүлтүүр', 'rep.sum': 'Хураангуй',
      'rep.tHoles': 'Цооног бүрийн явц', 'rep.tTests': 'Туршилтын төрөл', 'rep.tSamples': 'Бүх дээж', 'rep.tDq': 'Өгөгдлийн чанар', 'rep.xMain': 'Хураангуй',
      'rep.cFunnel': 'Зураг 1. Дээжийн явц', 'rep.cHoles': 'Зураг 2. Цооног бүрийн явц', 'rep.cTests': 'Зураг 3. Туршилтын төрөл (туршсан дээж)', 'rep.cFlow': 'Зураг 4. Сар бүрийн урсгал',
      'rep.more': 'Эхний мөрүүдийг харууллаа, бүтэн жагсаалт: {0} мөр — Excel-ээс үзнэ үү',
      'hr.title': 'Цооногийн дээжийн тайлан', 'hr.made': 'Бэлтгэсэн: {0}',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.part': 'Зарим өгөгдөл ачаалагдсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}'
    },
    en: {
      docTitle: 'Sample list · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Sample list',
      asof: 'Latest sampling: {0} · {1} samples · {2} holes', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      download: 'Download report', 'exp.btn': 'Download report', cancel: 'Cancel', filters: 'Filters', clear: 'Clear', loading: 'Loading data…', noData: 'No samples match the filters',
      'tab.overview': 'Overview', 'tab.samples': 'Samples', 'tab.holes': 'Holes', 'tab.tests': 'Tests', 'tab.dq': 'Data quality',
      'f.period': 'Sampling period', 'f.from': 'From', 'f.to': 'To', 'f.type': 'Hole type', 'f.stage': 'Progress',
      'p.90': '90 days', 'p.180': '180 days', 'p.year': 'This year', 'p.all': 'All', all: 'All',
      'type.WTSBH': 'WTSBH', 'type.OBH': 'OBH', 'type.BTEBH': 'BTEBH', 'type.other': 'Other',
      'st.tested': 'Tested', 'st.lab': 'At lab', 'st.transit': 'In transit', 'st.field': 'On site',
      'st.tested.d': 'At least one test result entered', 'st.lab.d': 'Received at the lab, awaiting tests', 'st.transit.d': 'Dispatched, no lab receipt recorded', 'st.field.d': 'Not in any transport record',
      'stg.logged': 'Sampled', 'stg.sent': 'Dispatched', 'stg.recv': 'Received at lab', 'stg.insp': 'Lab inspection', 'stg.tested': 'Tested',
      'u.d': 'days', 'u.m': 'm', 'u.s': 'samples', 'u.r': 'results',
      'tst.mc': 'Moisture content', 'tst.dens': 'Density', 'tst.sg': 'Specific gravity', 'tst.ucs': 'Uniaxial compression', 'tst.bts': 'Tensile (Brazilian)', 'tst.tri': 'Triaxial compression', 'tst.dsh': 'Direct shear', 'tst.slk': 'Slake durability', 'tst.msn': 'Moisture sensitivity',
      'ts.mc': 'W', 'ts.dens': 'ρ', 'ts.sg': 'SG', 'ts.ucs': 'UCS', 'ts.bts': 'BTS', 'ts.tri': 'TRI', 'ts.dsh': 'DS', 'ts.slk': 'SDI', 'ts.msn': 'MS',
      'tsy.mc': 'W', 'tsy.dens': 'ρ', 'tsy.sg': 'SG', 'tsy.ucs': 'UCS', 'tsy.bts': 'BTS', 'tsy.tri': 'TRI', 'tsy.dsh': 'DS', 'tsy.slk': 'SDI', 'tsy.msn': 'MS',
      'tv.mc': 'Moisture, %', 'tv.dens': 'Density, g/cm³', 'tv.sg': 'Specific gravity', 'tv.ucs': 'σc, MPa', 'tv.bts': 'σt, MPa', 'tv.tri': 'σ1, MPa', 'tv.dsh': 'c, MPa', 'tv.slk': 'Id2, %', 'tv.msn': 'Rating',
      't2.dens': 'dry', 't2.sg': 'absorption %', 't2.ucs': 'Esec GPa', 't2.tri': 'σ3', 't2.dsh': 'φ°', 't2.slk': 'type',
      'k.samples': 'Samples', 'k.samplesSub': 'in {0} holes · {1} m', 'k.recv': 'Reached the lab', 'k.recvSub': '{0}%', 'k.tested': 'Tested', 'k.testedSub': '{0}% · {1} results',
      'k.waiting': 'At lab, awaiting tests', 'k.waitingSub': '{0} for {1}+ days', 'k.toLab': 'Time to lab', 'k.toLabSub': 'from sampling (median)', 'k.field': 'Still on site', 'k.fieldSub': '{0} for {1}+ days',
      'c.funnel': 'Sample progress', 'c.funnelSub': 'from sampling to testing', 'c.holes': 'Progress per hole', 'c.holesSub': 'samples',
      'c.tests': 'Tests', 'c.testsSub': 'samples tested', 'c.flow': 'Monthly flow', 'c.flowSub': 'samples',
      'c.depth': 'Samples by depth, m', 'c.matrix': 'Hole × test', 'c.matrixSub': 'samples tested',
      'fl.logged': 'sampled', 'fl.recv': 'reached lab', 'fl.tested': 'tested',
      'col.id': 'Sample', 'col.hole': 'Hole', 'col.depth': 'Depth, m', 'col.from': 'From, m', 'col.to': 'To, m', 'col.thk': 'Length, m', 'col.lith': 'Lithology', 'col.cond': 'Condition', 'col.stage': 'Progress', 'col.tests': 'Tests',
      'col.date': 'Date', 'col.logged': 'Sampled', 'col.sent': 'Dispatched', 'col.recv': 'At lab', 'col.insp': 'Inspection', 'col.firstTest': 'First test', 'col.zone': 'Zone', 'col.unit': 'Unit', 'col.str': 'Strength', 'col.wth': 'Weathering', 'col.cooler': 'Cooler',
      'col.samples': 'Samples', 'col.range': 'Depth range', 'col.pRecv': 'At lab', 'col.pTested': 'Tested', 'col.nTests': 'Results', 'col.last': 'Latest',
      'col.test': 'Test', 'col.n': 'Samples', 'col.rows': 'Results', 'col.holes': 'Holes', 'col.period': 'Period', 'col.med': 'Median', 'col.min': 'Min', 'col.max': 'Max', 'col.value': 'Value', 'col.edit': 'Edit', 'col.by': 'By',
      'col.logger': 'Logger', 'col.note': 'Note', 'col.labCode': 'Lab code', 'col.mean': 'Mean', 'col.sub': 'Sub-samples',
      's.search': 'Search sample, hole, lithology (e.g. 26042-GT-015)', 's.count': '{0} samples', 's.pick': 'Pick a sample from the list', 's.page': '{0}–{1} of {2}', 's.prev': '‹ Previous', 's.next': 'Next ›',
      's.test': 'Test', 's.anyTest': '— Any test —', 's.noTest': 'No tests', 's.keys': 'Use ↑ ↓ to move between samples',
      'd.field': 'Field sampling', 'd.life': 'Progress', 'd.coc': 'Transport', 'd.lab': 'Lab inspection', 'd.tests': 'Test results', 'd.noTests': 'No test results yet',
      'd.trip': '{0} · {1}', 'd.tripOpen': 'Open shipment ↗', 'd.disp': 'dispatched', 'd.rcv': 'received', 'd.days': '{0} days', 'd.dup': 'duplicate (_D)', 'd.inField': 'not in the field register',
      'h.search': 'Find hole', 'h.count': '{0} holes', 'h.pick': 'Pick a hole from the list', 'h.sum': '{0} samples · {1}–{2} m · {3} – {4}',
      'h.pdf': 'Hole sample report (PDF)', 'h.list': 'Samples', 'h.gaps': 'Skipped numbers: {0}', 'h.open': 'Open these samples in the list →',
      't.sum': '{0} samples · {1} results · {2} holes', 't.open': 'Samples with this test →',
      edit: 'Edit ↗', none: '–', yes: 'Yes', no: 'No', other: 'Other', unknown: 'Unknown',
      cooler: 'Cooler {0}', box: 'Box {0}', numC: '#{0}', noLabel: 'no label',
      'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found for the filters',
      'dq.dupId': 'Duplicate ID in field register', 'dq.dupId.w': 'The same ID was logged twice — fix or remove one.',
      'dq.badId': 'Malformed sample ID', 'dq.badId.w': 'Does not match the “WTSBH_26042-GT-015” pattern (extra characters or letters).',
      'dq.labUnknown': 'At the lab but not in field register', 'dq.labUnknown.w': 'Inspected or tested at the lab but missing from field sampling.',
      'dq.notSent': 'Not dispatched for a long time', 'dq.notSent.w': 'Sampled more than 14 days ago and not in any transport record.',
      'dq.transit': 'Dispatched, receipt not recorded', 'dq.transit.w': 'In a dispatch record, but no lab receipt or inspection.',
      'dq.labWait': 'Waiting long at the lab', 'dq.labWait.w': 'At the lab for more than 60 days without test results.',
      'dq.noRecv': 'Tested without receipt', 'dq.noRecv.w': 'Has test results but no transport or inspection record.',
      'dq.fromTo': 'Depth / length mismatch', 'dq.fromTo.w': 'To ≤ From, or “Length” differs from To − From.',
      'dq.overlap': 'Overlapping intervals', 'dq.overlap.w': 'Two samples of a hole overlap in depth.',
      'dq.gap': 'Skipped numbers', 'dq.gap.w': 'Numbers missing from the hole’s sample sequence.',
      'dq.testDup': 'Duplicate test (_D)', 'dq.testDup.w': 'QC duplicate — included in the mean.',
      'dq.extraId': 'Tests with non-field IDs', 'dq.extraId.w': 'GTE, QC (TU-QC) and other IDs — not in the sample list.',
      'dq.noLith': 'Sample without lithology', 'dq.noLith.w': 'Lithology code missing.',
      'exp.title': 'Download report', 'exp.scope': 'Scope: {0} – {1} · {2} samples · {3} holes', 'exp.fmt': 'Format',
      'exp.pdfD': 'Print-ready, charts + tables', 'exp.docxD': 'Editable document', 'exp.xlsxD': 'Charts + all tables, every sample', 'exp.csvD': 'One row per sample', 'exp.pngD': 'One-page image', 'exp.svgD': 'Vector image',
      'exp.go': 'Download', 'exp.busy': 'Preparing…', 'exp.done': 'Downloaded ✓', 'exp.err': 'Error: {0}',
      'rep.title': 'Sample list report', 'rep.period': 'Period', 'rep.made': 'Prepared', 'rep.by': 'Prepared by', 'rep.filter': 'Filter', 'rep.sum': 'Summary',
      'rep.tHoles': 'Progress per hole', 'rep.tTests': 'Tests', 'rep.tSamples': 'All samples', 'rep.tDq': 'Data quality', 'rep.xMain': 'Summary',
      'rep.cFunnel': 'Figure 1. Sample progress', 'rep.cHoles': 'Figure 2. Progress per hole', 'rep.cTests': 'Figure 3. Tests (samples tested)', 'rep.cFlow': 'Figure 4. Monthly flow',
      'rep.more': 'First rows shown; full list of {0} rows is in the Excel file',
      'hr.title': 'Hole sample report', 'hr.made': 'Prepared: {0}',
      'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.part': 'Some data did not load: {0}', 'err.signin': 'Sign-in failed: {0}'
    }
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dr_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dr_' + k, JSON.stringify(v)); } catch (e) { /* хаалттай */ } }
  };
  // Нэршлийн стандарт: shared/tools.js → window.ETT_TEST_NAMES (ts = товч, tst = дэлгэрэнгүй)
  if (window.ETT_TEST_NAMES) Object.keys(window.ETT_TEST_NAMES).forEach((k) => { const n = window.ETT_TEST_NAMES[k]; if (('ts.' + k) in I18N.mn) { I18N.mn['ts.' + k] = n.s; I18N.mn['tst.' + k] = n.f; } });
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  function t(k, ...a) {
    const L = I18N[LANG], v = (k in L) ? L[k] : (k in I18N.mn ? I18N.mn[k] : k);
    return typeof v === 'string' ? v.replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : '')) : v;
  }

  /* ---------------- Туслах ---------------- */
  const fmt = (v, d = 1) => (v == null || !isFinite(v)) ? '–' : Number(v).toLocaleString('en-US', { maximumFractionDigits: d });
  const fmtI = (v) => fmt(v, 0);
  const fmtH = (v) => (v == null || !isFinite(v)) ? '–' : (Math.round(v * 10) / 10).toFixed(1);
  const pctF = (a, b) => b ? (a < b ? Math.min(99, Math.floor(a / b * 100)) : 100) + '%' : '–';   // бүрэн биш бол 100% гэж харуулахгүй
  const ubIso = (ms) => new Date(ms + CONFIG.tzOffsetH * 3600e3).toISOString().slice(0, 16);
  const ubDate = (ms) => ubIso(ms).slice(0, 10);
  const ubNow = () => ubIso(Date.now()).slice(11, 16);
  const toMs = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const addDays = (s, n) => new Date(toMs(s) + n * DAY).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
  const weekday = (s) => new Date(toMs(s)).getUTCDay();
  const weekStart = (s) => addDays(s, -((weekday(s) + 6) % 7));
  const nextMonth = (s) => { let y = +s.slice(0, 4), m = +s.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } return y + '-' + String(m).padStart(2, '0') + '-01'; };
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // Монгол: 2026-11-29 (ISO), богино: 11-29
  function fmtDate(s, style) {
    if (!s) return '–';
    const y = s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (LANG === 'en') return style === 'short' ? d + ' ' + MONTHS_EN[m - 1] : d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
    return style === 'short' ? s.slice(5, 10) : s.slice(0, 10);
  }
  const fmtMonth = (ym) => LANG === 'en' ? MONTHS_EN[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4) : ym.slice(0, 7);
  const dt16 = (r) => r ? fmtDate(r.date) + ' ' + r.iso.slice(11, 16) : '–';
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
  function barPath(x, y, w, h, r) { if (w <= 0) return ''; r = Math.min(r, w, h / 2); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`; }
  const num = (v) => (v == null || v === '' || !isFinite(+v)) ? null : +v;
  const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const uniq = (a) => [...new Set(a)];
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



  /* ---------------- Ангилал, өнгө ---------------- */
  // dataviz: явцын төлөв — тогтмол өнгө (туршсан ногоон, лаб цэнхэр, замд шар, талбай саарал)
  const STAGES = ['tested', 'lab', 'transit', 'field'];
  const ST_C = { tested: '#2e8540', lab: '#257de0', transit: '#f2a600', field: '#aab4be' };
  const FLOW_C = { logged: '#9aa4ad', recv: '#257de0', tested: '#2e8540' };
  const BAR_C = '#257de0';
  const TYPES = ['WTSBH', 'OBH', 'BTEBH', 'other'];
  const typeOf = (h) => { const m = /^([A-Z]+)_/.exec(h || ''); return m && TYPES.includes(m[1]) ? m[1] : 'other'; };
  const KINDS = [{ k: 'rock', c: '#257de0' }, { k: 'soil', c: '#f47230' }, { k: 'other', c: '#9aa4ad' }];
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map((x) => String(x).trim().toUpperCase().replace(/-/g, '_')));
  const pad3 = (n) => String(n).padStart(3, '0');

  /* ---------------- Төлөв ---------------- */
  let API = null, USER = '', SAMPLES = [], BYID = new Map(), FSAMP = [], FHOLES = [], HOLES = [], TRIPS = [], DATA_MIN = null, DATA_MAX = null, LAST = 0;
  let DQ = { dupId: [], badId: [], labUnknown: [], extra: [], testDup: [] }, LOAD_ERR = [];
  const F = { preset: 'all', from: null, to: null, exType: new Set(), exStage: new Set() };
  let TAB = 'overview', SELS = null, SELH = null;
  const SS = { q: '', test: '', page: 0, hq: '', hole: null };

  /* ---------------- Дээжийн дугаар ---------------- */
  const RX_ID = /^([A-Z]{2,6})[-_]?(\d{5})([A-Z]?)[-_]*GT[-_]*(R[-_]?)?(\d{1,4})(.*)$/;
  function normId(raw) {
    const u = String(raw == null ? '' : raw).trim().toUpperCase().replace(/\s+/g, '');
    if (!u) return null;
    const m = RX_ID.exec(u);
    if (!m) return { bad: true, raw: u };
    const hole = m[1] + '_' + m[2] + m[3], suf = m[6] || '';
    return { id: hole + '-GT-' + (m[4] ? 'R-' : '') + pad3(+m[5]), hole, n: m[4] ? null : +m[5], dup: /^[-_]?D$/.test(suf), bad: !!suf && !/^[-_]?D$/.test(suf), raw: u };
  }
  const dOf = (v) => v == null || v === '' ? null : typeof v === 'number' ? ubDate(v) : /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? String(v).slice(0, 10) : null;
  const minD = (...a) => a.filter(Boolean).sort()[0] || null;
  const pick = (a, f) => a[f] === 'other' ? (String(a[f + '_other'] || '').trim() || null) : (a[f] || null);

  const RX_GT = /^([A-Z]{2,6})[-_ ]?(\d{5})([A-Z]?)[-_ ]*GT[-_ ]*(R[-_ ]?)?(\d{1,4})$/;
  const RX_GTE = /^([A-Z]{2,6})[-_ ]?GTE[-_ ]?(\d{5})[-_ ](\d{1,4})$/;
  const RX_SOIL = /^(TP\d+(?:_\d+)+)[-_ ]?S[-_ ]?(\d{1,3})$/;
  const RX_BUCKET = /^(TP\d+(?:_\d+)+)[-_ ]?B(\d+)$/;
  const RX_FIND = /[A-Z]{2,6}[-_ ]?\d{5}[A-Z]?[-_ ]*GT[-_ ]*(?:R[-_ ]?)?\d{1,4}|[A-Z]{2,6}[-_ ]?GTE[-_ ]?\d{5}[-_ ]\d{1,4}|TP\d+(?:_\d+)+[-_ ]?S[-_ ]?\d{1,3}/g;
  // Нэг дээжийн код: WTSBH_25215-GT-001, BTEBH_26006-GT-012, ETSBH_GTE_26201-001, TP1_11_21-S-01
  function parseTok(raw) {
    const s = String(raw).trim().toUpperCase().replace(/\s+/g, ' ');
    if (!s) return null;
    let m = RX_GT.exec(s);
    if (m) { const hole = m[1] + '_' + m[2] + m[3], r = m[4] ? 'R-' : '', id = hole + '-GT-' + r + pad3(+m[5]); return { id, hole, n: r ? null : +m[5], kind: 'rock', fmt: s !== id }; }
    m = RX_GTE.exec(s);
    if (m) { const hole = m[1] + '_GTE_' + m[2], id = hole + '-' + pad3(+m[3]); return { id, hole, n: +m[3], kind: 'rock', fmt: s !== id }; }
    m = RX_SOIL.exec(s);
    if (m) { const id = m[1] + '-S-' + String(+m[2]).padStart(2, '0'); return { id, hole: m[1], n: +m[2], kind: 'soil', fmt: s !== id }; }
    if (RX_BUCKET.test(s) || /^(?:COOLER|COLER|COOLLER|CULER|КУЛЕР)[\s#№_-]*\d+$/.test(s) || /^BOX[\s_#№-]*\d+$/.test(s)) return { label: true, id: s };
    return { id: s, bad: true };
  }
  function splitList(text) {
    const out = [];
    String(text == null ? '' : text).split(/[,;\n\t]+/).forEach((ch) => {
      ch = ch.trim(); if (!ch) return;
      const p = parseTok(ch); if (!p) return;
      if (!p.bad) { out.push(p); return; }
      const ms = ch.toUpperCase().match(RX_FIND);
      if (ms && ms.length) ms.forEach((x) => { const q = parseTok(x); if (q) out.push(q); }); else out.push(p);
    });
    return out;
  }
  // Савны шошго: «COOLER 12», «Box-1», «TP1_11_21-B1» (хөрсний хувин), «27»
  function contLabel(raw) {
    const s = String(raw == null ? '' : raw).trim(); if (!s) return null;
    const u = s.toUpperCase();
    let m = /^(?:COOLER|COLER|COOLLER|CULER|КУЛЕР)[\s#№_-]*(\d+)$/.exec(u);
    if (m) return { type: 'cooler', no: +m[1], key: 'C' + +m[1], ok: /^COOLER[\s-]*\d+$/.test(u) };
    m = /^BOX[\s_#№-]*(\d+)$/.exec(u); if (m) return { type: 'box', no: +m[1], key: 'B' + +m[1], ok: true };
    m = RX_BUCKET.exec(u); if (m) return { type: 'bucket', no: null, key: 'K:' + m[1] + '-B' + m[2], txt: m[1] + '-B' + m[2], pit: m[1], ok: true };
    m = /^(\d{1,3})$/.exec(u); if (m) return { type: 'num', no: +m[1], key: 'N' + +m[1], ok: true };
    return null;
  }
  function labTxt(l) {
    if (!l) return t('noLabel');
    if (l.type === 'cooler') return t('cooler', l.no);
    if (l.type === 'box') return t('box', l.no);
    if (l.type === 'bucket') return l.txt;
    return t('numC', l.no);
  }
  const labSort = (l) => !l ? 1e6 : l.type === 'cooler' ? l.no : l.type === 'box' ? 1e4 + l.no : l.type === 'num' ? 2e4 + l.no : 3e4;
  function parseCont(a, i) {
    const rawL = a['cooler_' + i], rawS = a['sample_' + i], n = num(a['cooler_' + i + '_sample']), shelf = num(a['shelf_' + i]);
    const sL = String(rawL == null ? '' : rawL).trim(), sS = String(rawS == null ? '' : rawS).trim();
    if (!sL && !sS && n == null) return null;
    let lab = contLabel(sL), swapped = false, scanLabel = false;
    const listS = splitList(sS), labS = contLabel(sS) || (listS.length === 1 && listS[0].label ? contLabel(listS[0].id) : null);
    let toks = labS ? [] : listS.filter((p) => !p.label);
    if (!lab && sL) {   // «Cooler» талбарт дээжийн жагсаалтын QR уншигдсан
      const real = splitList(sL).filter((p) => !p.bad && !p.label);
      if (real.length) { swapped = true; toks = real.concat(toks); lab = labS || null; }
    }
    if (labS && !swapped) scanLabel = true;
    if (!lab) listS.filter((p) => p.label).forEach((p) => { if (!lab) lab = contLabel(p.id); });
    const samples = [], seen = new Set(), bad = [];
    toks.forEach((p) => { if (p.bad) { bad.push(p.id); return; } if (!seen.has(p.id)) { seen.add(p.id); samples.push(p); } });
    return { slot: i, lab, rawL: sL, rawS: sS, n, shelf, samples, bad, swapped, scanLabel, countOnly: !samples.length && (n || 0) > 0, nEff: Math.max(samples.length, n || 0), fmt: samples.filter((p) => p.fmt).map((p) => p.id) };
  }
  const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  // Нэрийг харьцуулах түлхүүр: кирилл → латин, эхний үсэг (G., Ts.) хасах, kh/h/k ижилсүүлэх
  const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', ө: 'u', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: 'i', э: 'e', ю: 'yu', я: 'ya' };
  function nameKey(s) {
    s = String(s || '').toLowerCase().replace(/[а-яёөү]/g, (c) => TR[c] != null ? TR[c] : c);
    const parts = s.split(/[^a-z]+/).filter((p) => p.length > 2);
    return parts.join('').replace(/o/g, 'u').replace(/k/g, '').replace(/sh/g, 's').replace(/(.)\1+/g, '$1');
  }
  function person(a, f) {
    const v = a[f]; if (v == null || v === '') return { name: null, typed: false };
    if (v === 'other') { const o = cleanName(a[f + '_other']); return { name: o || null, typed: true }; }
    return { name: cleanName(v), typed: false };
  }
  function parseRec(f) {
    const a = f.attributes || f, g = f.geometry || null;
    const ms = a.data_and_time || a.CreationDate || null;
    const late = a.data_and_time && a.CreationDate ? (a.CreationDate - a.data_and_time) / DAY : 0;
    const lat = g && isFinite(g.y) && Math.abs(g.y) > 0.1 ? +g.y : null, lon = lat != null ? +g.x : null;
    let hint = lat == null ? null : (lat >= 40 && lat < 46 ? 'site' : lat >= 46.5 && lat < 49 ? 'lab' : null);
    if (late > CONFIG.lateDays) hint = null;   // хожим оруулсан бол байршил нь газар дээрх биш
    const conts = []; for (let i = 1; i <= CONFIG.slots; i++) { const c = parseCont(a, i); if (c) conts.push(c); }
    const ids = [], kindN = { rock: 0, soil: 0, other: 0 }, holeSet = new Set();
    conts.forEach((c) => { c.samples.forEach((p) => { if (!ids.includes(p.id)) { ids.push(p.id); kindN[p.kind]++; holeSet.add(p.hole); } }); if (c.lab && c.lab.pit) holeSet.add(c.lab.pit); });
    const rel = person(a, 'list_released_by'), rcv = person(a, 'received_driver');
    const r = {
      oid: a.objectid, ms, iso: ms ? ubIso(ms) : null, date: ms ? ubDate(ms) : null, created: a.CreationDate || null, creator: a.Creator || '', noDate: !a.data_and_time, late,
      lat, lon, hint, conts, ids, idSet: new Set(ids), kindN, holes: [...holeSet].sort(),
      nS: conts.reduce((s, c) => s + c.nEff, 0), totField: num(a.total_sample), nCoolField: num(a.number_of_cooler),
      rel: rel.name, rcv: rcv.name, relTyped: rel.typed, rcvTyped: rcv.typed, note: cleanName(a.additional_note),
      holeField: [a.drillhole_id, a.drillhole_id_other].filter((x) => x && x !== 'other').join(', ')
    };
    const cnt = conts.filter((c) => c.countOnly).reduce((s, c) => s + c.n, 0);
    if (cnt) { const k = kindN.soil > kindN.rock ? 'soil' : kindN.rock || !/TP/i.test(r.holeField + conts.map((c) => c.rawL).join(' ')) ? (kindN.rock || !conts.some((c) => c.lab && c.lab.type === 'bucket') ? 'rock' : 'soil') : 'soil'; kindN[k] += cnt; }
    r.kind = KINDS.map((x) => x.k).sort((x, y) => kindN[y] - kindN[x])[0];
    return r;
  }

  /* ---------------- Тээвэрлэлт: илгээлт ↔ хүлээн авалтыг холбох ---------------- */
  const sigC = (r) => new Set(r.conts.map((c) => (c.lab ? c.lab.key : '?' + c.slot) + ':' + c.nEff));
  function jac(a, b) { if (!a.size || !b.size) return 0; let i = 0; a.forEach((x) => { if (b.has(x)) i++; }); return i / (a.size + b.size - i); }
  function sim(a, b) {
    if (a.idSet.size >= 3 && b.idSet.size >= 3) return jac(a.idSet, b.idSet);
    const c = jac(sigC(a), sigC(b)); return a.nS && a.nS === b.nS ? Math.max(c, 0.5) * (c > 0 ? 1 : 0) : c;
  }
  // u-ийн дээжийн хэдэн хувь нь x-д байгаа (нэг хүлээн авалтад хоёр илгээлт багтсан үед)
  function contain(u, x) { if (u.idSet.size < 3) return 0; let i = 0; u.idSet.forEach((id) => { if (x.idSet.has(id)) i++; }); return i / u.idSet.size; }
  const holeJac = (a, b) => jac(new Set(a.holes), new Set(b.holes));
  function orient(a, b) {   // [илгээлт, хүлээн авалт] эсвэл null
    let d = null, r = null;
    if (a.hint && b.hint) { if (a.hint === b.hint) return null; d = a.hint === 'site' ? a : b; r = d === a ? b : a; }
    else if (a.hint || b.hint) { const h = a.hint ? a : b, o = h === a ? b : a; if (h.hint === 'site') { d = h; r = o; } else { r = h; d = o; } }
    else { d = a.ms <= b.ms ? a : b; r = d === a ? b : a; }
    const dt = r.ms - d.ms;
    if (dt < -12 * 3600e3 || dt > CONFIG.pairDays * DAY) return null;
    return [d, r];
  }
  function sideOf(rec, T) {
    if (rec.hint === 'site') return 'D'; if (rec.hint === 'lab') return 'R';
    const d0 = T.D[0], r0 = T.R[0];
    if (d0 && !r0) return rec.ms > d0.ms + 2 * 3600e3 ? 'R' : 'D';
    if (r0 && !d0) return rec.ms < r0.ms - 2 * 3600e3 ? 'D' : 'R';
    if (d0 && r0) return Math.abs(rec.ms - d0.ms) <= Math.abs(rec.ms - r0.ms) ? 'D' : 'R';
    return 'R';
  }
  function buildTrips(recs) {
    const list = recs.slice().sort((a, b) => a.ms - b.ms), cand = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (b.ms - a.ms > (CONFIG.pairDays + 0.5) * DAY) break;
      const s = sim(a, b); if (s < 0.5) continue;
      const o = orient(a, b); if (!o) continue;
      cand.push({ d: o[0], r: o[1], s, score: s * 100 - Math.abs(o[1].ms - o[0].ms) / DAY });
    }
    cand.sort((x, y) => y.score - x.score);
    const used = new Set(), trips = [];
    cand.forEach((c) => { if (used.has(c.d) || used.has(c.r)) return; used.add(c.d); used.add(c.r); trips.push({ D: [c.d], R: [c.r], weak: false }); });
    // Үлдсэн бүртгэл: ижил дээжтэй тээвэрлэлтэд давхар бүртгэл болгож нэгтгэх, эс бөгөөс цооногоор сул холбох
    const rest = list.filter((r) => !used.has(r));
    rest.forEach((u) => {
      let best = null;
      trips.forEach((T) => T.D.concat(T.R).forEach((x) => { if (Math.abs(x.ms - u.ms) > 3 * DAY) return; const s = Math.max(sim(u, x), contain(u, x)); if (s >= 0.6 && (!best || s > best.s)) best = { T, s }; }));
      if (best) { best.T[sideOf(u, best.T)].push(u); used.add(u); }
    });
    const rest2 = list.filter((r) => !used.has(r));
    rest2.forEach((u) => {
      if (used.has(u)) return;
      let best = null;
      rest2.forEach((x) => { if (x === u || used.has(x) || Math.abs(x.ms - u.ms) > 1.5 * DAY || (u.idSet.size >= 3 && x.idSet.size >= 3)) return; const hj = holeJac(u, x); if (hj < 0.3) return; const o = orient(u, x); if (!o) return; if (!best || hj > best.hj) best = { o, hj }; });
      if (best) { used.add(best.o[0]); used.add(best.o[1]); trips.push({ D: [best.o[0]], R: [best.o[1]], weak: true }); }
    });
    // Ижил өдөр ижил цооногтой үлдсэн бүртгэлийг сул холбосон тээвэрлэлтэд нэмэх (хувин хоёр бүртгэлд хуваагдсан гэх мэт)
    list.filter((r) => !used.has(r)).forEach((u) => {
      const T = trips.find((T) => T.weak && T.D.concat(T.R).some((x) => Math.abs(x.ms - u.ms) < 1.5 * DAY && holeJac(u, x) >= 0.3 && (u.idSet.size < 3 || x.idSet.size < 3)));
      if (T) { T[sideOf(u, T)].push(u); used.add(u); }
      else { trips.push(u.hint === 'site' ? { D: [u], R: [], weak: false } : { D: [], R: [u], weak: false, guess: !u.hint }); used.add(u); }
    });
    trips.forEach(finishTrip);
    trips.sort((a, b) => b.ms - a.ms || b.no - a.no);
    return trips;
  }
  // Нэг талын олон бүртгэл: давхар (ижил жагсаалт) бол нийлбэрлэхгүй, нэмэлт бол нийлбэрлэнэ
  function sideAgg(recs) {
    const ids = new Set(), conts = new Map(); let n = 0; const dups = [];
    recs.forEach((r, i) => {
      const dupOf = recs.slice(0, i).find((x) => sim(r, x) >= 0.8);
      if (dupOf) dups.push(r);
      r.ids.forEach((x) => ids.add(x));
      if (!dupOf) n += r.nS; else n = Math.max(n, r.nS);
      r.conts.forEach((c) => {
        const k = c.lab ? c.lab.key : (c.samples[0] ? 'S:' + c.samples[0].id : '?' + r.oid + ':' + c.slot);
        const o = conts.get(k) || { key: k, lab: c.lab, ids: new Set(), n: 0, countOnly: false, recs: [] };
        if (!o.recs.includes(r) && !(dupOf && o.recs.length)) o.n += c.nEff;
        c.samples.forEach((p) => o.ids.add(p.id)); o.countOnly = o.countOnly || c.countOnly; o.recs.push(r); conts.set(k, o);
      });
    });
    return { ids, n, conts, dups };
  }
  function finishTrip(T) {
    T.D.sort((a, b) => a.ms - b.ms); T.R.sort((a, b) => a.ms - b.ms);
    const all = T.D.concat(T.R); T.recs = all;
    const d0 = T.D[0] || null;
    T.dRec = d0; T.rRec = d0 ? (T.R.find((r) => r.ms >= d0.ms - 12 * 3600e3) || T.R[0] || null) : (T.R[0] || null);
    T.ms = d0 ? d0.ms : T.rRec.ms; T.date = ubDate(T.ms); T.no = Math.min(...all.map((r) => r.oid));
    T.sD = sideAgg(T.D); T.sR = sideAgg(T.R);
    T.nD = T.D.length ? T.sD.n : null; T.nR = T.R.length ? T.sR.n : null; T.nShip = T.nD != null ? T.nD : T.nR;
    T.transitH = d0 && T.rRec ? (T.rRec.ms - d0.ms) / 3600e3 : null;
    if (T.transitH != null && (T.transitH < -12 || T.transitH > CONFIG.pairDays * 24)) T.transitH = null;
    // Сав бүр: илгээсэн / хүлээн авсан
    const keys = uniq([...T.sD.conts.keys(), ...T.sR.conts.keys()]);
    const byIdKey = (side, key) => side.conts.get(key);
    T.conts = keys.map((k) => {
      let d = byIdKey(T.sD, k), r = byIdKey(T.sR, k);
      if (!d && r && r.ids.size) d = [...T.sD.conts.values()].find((x) => x.ids.size && [...r.ids].some((i) => x.ids.has(i)) && !keys.includes(x.key)) || null;
      const lab = (d && d.lab) || (r && r.lab) || null, ids = new Set([...(d ? d.ids : []), ...(r ? r.ids : [])]);
      return { key: k, lab, ids: [...ids], dIds: new Set(d ? d.ids : []), rIds: new Set(r ? r.ids : []), nD: d ? d.n : null, nR: r ? r.n : null, countOnly: !!((d && d.countOnly) || (r && r.countOnly)) };
    }).sort((a, b) => labSort(a.lab) - labSort(b.lab) || String(a.ids[0] || '').localeCompare(String(b.ids[0] || '')));
    // Савны шошгоор холбогдоогүй боловч ижил дээжтэй савнуудыг нэгтгэх
    for (let i = 0; i < T.conts.length; i++) for (let j = i + 1; j < T.conts.length; j++) {
      const a = T.conts[i], b = T.conts[j]; if (!a.ids.length || !b.ids.length) continue;
      if ((a.nD == null) === (b.nD == null)) continue;
      if (a.ids.some((x) => b.ids.includes(x))) { a.nD = a.nD != null ? a.nD : b.nD; a.nR = a.nR != null ? a.nR : b.nR; a.lab = a.lab || b.lab; a.ids = uniq(a.ids.concat(b.ids)); b.dIds.forEach((x) => a.dIds.add(x)); b.rIds.forEach((x) => a.rIds.add(x)); a.countOnly = a.countOnly || b.countOnly; T.conts.splice(j, 1); j--; }
    }
    // Зөрүү: хүлээн авах үед жагсаалтгүй (зөвхөн тоо) савыг жагсаалтаар тулгахгүй
    T.missing = []; T.extra = [];
    if (T.D.length && T.R.length && T.sR.ids.size) T.conts.forEach((c) => { if (c.nR != null && !c.rIds.size) return; c.dIds.forEach((x) => { if (!T.sR.ids.has(x)) T.missing.push(x); }); });
    if (T.D.length && T.R.length && T.sD.ids.size) T.conts.forEach((c) => { if (c.nD != null && !c.dIds.size) return; c.rIds.forEach((x) => { if (!T.sD.ids.has(x)) T.extra.push(x); }); });
    T.missing = uniq(T.missing); T.extra = uniq(T.extra);
    // Савны тоог зөвхөн дугаартай сав (cooler/box) хоёр талд байвал тулгана — хөрсний хувин өөр өөр нэрлэгддэг
    T.cdiff = T.D.length && T.R.length ? T.conts.filter((c) => c.nD != null && c.nR != null && c.nD !== c.nR && c.lab && c.lab.type !== 'bucket') : [];
    T.nCont = T.conts.length;
    const ids = new Set([...T.sD.ids, ...T.sR.ids]); T.ids = [...ids];
    const kindN = { rock: 0, soil: 0, other: 0 }; const src = T.D.length ? T.D : T.R;
    src.forEach((r, i) => { if (i && T.sD.dups.includes(r)) return; KINDS.forEach((k) => { kindN[k.k] += r.kindN[k.k]; }); });
    if (T.D.length && T.sD.dups.length) { const tot = kindN.rock + kindN.soil + kindN.other; if (tot > T.nShip) { const f = T.nShip / tot; KINDS.forEach((k) => { kindN[k.k] = Math.round(kindN[k.k] * f); }); } }
    T.kindN = kindN; T.kind = KINDS.map((x) => x.k).sort((x, y) => kindN[y] - kindN[x])[0];
    T.holes = uniq(all.flatMap((r) => r.holes)).sort();
    T.holeG = uniq(T.holes.map((h) => /_GTE_\d+$/.test(h) ? h.replace(/_\d+$/, '') : /^TP\d+_/.test(h) ? h.replace(/^(TP\d+).*$/, '$1') : h)).sort((x, y) => (/_GTE$|^TP\d+$/.test(x) ? 1 : 0) - (/_GTE$|^TP\d+$/.test(y) ? 1 : 0) || x.localeCompare(y));
    T.sender = (T.dRec && T.dRec.rel) || null; T.driver = (T.dRec && T.dRec.rcv) || (T.rRec && T.rRec.rel) || null; T.labRcv = (T.rRec && T.rRec.rcv) || null;
    T.driverMismatch = !!(T.dRec && T.rRec && T.dRec.rcv && T.rRec.rel && nameKey(T.dRec.rcv) && nameKey(T.rRec.rel) && nameKey(T.dRec.rcv) !== nameKey(T.rRec.rel));
    const age = (Date.now() - T.ms) / DAY;
    T.status = T.D.length && T.R.length ? (T.missing.length || T.extra.length || T.cdiff.length || (T.nD !== T.nR) ? 'diff' : 'ok')
      : T.D.length ? (age < CONFIG.transitDays ? 'transit' : 'norecv') : 'single';
    T.notes = uniq(all.map((r) => r.note).filter(Boolean));
  }

  /* ---------------- Өгөгдлийг нэгтгэх ---------------- */
  const attrs = (rows) => rows.map((f) => f.attributes || f);
  function ingest(src) {
    const sess = new Map();
    attrs(src.f0 || []).forEach((a) => { const ms = a.sample_date || a.CreationDate || null; sess.set(String(a.globalid || '').toLowerCase(), { oid: a.objectid, ms, date: ms ? ubDate(ms) : null, hole: pick(a, 'drillhole_id'), logger: pick(a, 'logger'), sampler: pick(a, 'sampler'), phase: pick(a, 'phase') }); });
    DQ = { dupId: [], badId: [], labUnknown: [], extra: [], testDup: [] };
    BYID = new Map(); SAMPLES = [];
    attrs(src.f1 || []).forEach((a) => {
      const p = normId(a.sample_id), ss = sess.get(String(a.parentglobalid || '').toLowerCase()) || {};
      if (!p) return;
      const hole = p.bad ? (pick(a, 'hole_id') || '?') : p.hole;
      if (LAB_ONLY.has(hole)) return;
      const ms = ss.ms || a.CreationDate || null;
      const s = {
        id: p.bad ? p.raw : p.id, rawId: a.sample_id, hole, n: p.n, badId: !!p.bad, oid: a.objectid, poid: ss.oid || null,
        from: num(a._from), to: num(a._to), thk: num(a.thk), zone: a.zone || null, unit: a.sampling_unit || null, str: a.strenght || null, wth: a.weathering || null,
        cond: a._condition === 'other' ? (a._condition_other || t('other')) : (a._condition || null), lith: a.lith_rock || a.lith_coal_rock || a.lith_coal || null, cooler: a.cooler_id && a.cooler_id !== '?' ? a.cooler_id : null,
        ms, date: ms ? ubDate(ms) : null, logger: ss.logger || null, sampler: ss.sampler || null, phase: ss.phase || null,
        sent: null, recv: null, insp: null, tests: {}, nRes: 0
      };
      if (p.bad) DQ.badId.push(s);
      if (BYID.has(s.id)) { DQ.dupId.push({ s, first: BYID.get(s.id) }); return; }
      BYID.set(s.id, s); SAMPLES.push(s);
    });
    // Тээвэрлэлт: «Дээж тээвэрлэлт» хэрэгсэлтэй ижил аргаар илгээлт ↔ хүлээн авалтыг холбоно
    try {
      const recs = (src.coc || []).map(parseRec).filter((r) => r.ms);
      TRIPS = buildTrips(recs);
      TRIPS.forEach((T) => {
        const dDate = T.D.length ? T.D[0].date : null, rDate = T.rRec && T.R.length ? T.rRec.date : null;
        T.conts.forEach((c) => {
          c.dIds.forEach((id) => { const p = normId(id), s = p && !p.bad && BYID.get(p.id); if (s && dDate && (!s.sent || dDate < s.sent.date)) s.sent = { date: dDate, T, lab: c.lab }; });
          c.rIds.forEach((id) => { const p = normId(id), s = p && !p.bad && BYID.get(p.id); if (s && rDate && (!s.recv || rDate < s.recv.date)) s.recv = { date: rDate, T, lab: c.lab }; });
        });
      });
    } catch (e) { TRIPS = []; LOAD_ERR.push('coc'); }
    // Лабын үзлэг
    attrs(src.insp || []).forEach((a) => {
      const p = normId(a.qr_code_1); if (!p) return;
      const date = dOf(a.date) || dOf(a.CreationDate);
      if (p.bad) { DQ.extra.push({ src: 'insp', id: p.raw }); return; }
      const s = BYID.get(p.id);
      if (!s) { if (!LAB_ONLY.has(p.hole)) DQ.labUnknown.push({ id: p.id, hole: p.hole, src: 'insp', date }); return; }
      if (!s.insp || (date && date < s.insp.date)) s.insp = { date, by: a.Inpected_by || null, lab: a.lab_code_1 || null, note: a.note || null };
    });
    // Туршилтууд
    TESTS.forEach((T) => {
      attrs(src['t_' + T.k] || []).forEach((a) => {
        const p = normId(a[T.id]); if (!p) return;
        if (p.bad) { DQ.extra.push({ src: T.k, id: p.raw }); return; }
        const s = BYID.get(p.id);
        const date = (T.date && dOf(a[T.date])) || dOf(a.CreationDate);
        if (!s) { if (!LAB_ONLY.has(p.hole) && !DQ.labUnknown.some((x) => x.id === p.id)) DQ.labUnknown.push({ id: p.id, hole: p.hole, src: T.k, date }); return; }
        const o = s.tests[T.k] || (s.tests[T.k] = { rows: [], first: null, last: null });
        o.rows.push({ v: num(a[T.v]), v2: T.v2 ? (T.k === 'slk' ? a[T.v2] : num(a[T.v2])) : null, sub: a.sub_sample || null, dup: p.dup, date });
        if (date) { if (!o.first || date < o.first) o.first = date; if (!o.last || date > o.last) o.last = date; }
        if (p.dup) DQ.testDup.push({ s, k: T.k });
        s.nRes++;
      });
    });
    SAMPLES.forEach((s) => {
      s.recvDate = minD(s.recv && s.recv.date, s.insp && s.insp.date);
      const ks = Object.keys(s.tests); s.testKeys = TESTS.map((x) => x.k).filter((k) => ks.includes(k));
      s.testFirst = minD(...s.testKeys.map((k) => s.tests[k].first));
      s.stage = s.testKeys.length ? 'tested' : s.recvDate ? 'lab' : s.sent ? 'transit' : 'field';
      s.lastAct = [s.date, s.sent && s.sent.date, s.recvDate, ...s.testKeys.map((k) => s.tests[k].last)].filter(Boolean).sort().pop() || null;
    });
    SAMPLES.sort((a, b) => a.hole.localeCompare(b.hole) || (a.from != null && b.from != null ? a.from - b.from : 0) || a.id.localeCompare(b.id));
    const ds = SAMPLES.map((s) => s.date).filter(Boolean).sort();
    DATA_MIN = ds[0] || null; DATA_MAX = ds[ds.length - 1] || null;
    const today = ubDate(Date.now()); if (DATA_MAX && DATA_MAX < today) DATA_MAX = today;
    HOLES = holesOf(SAMPLES);
    LAST = Date.now(); ISSUE_CACHE = null;
  }
  function holesOf(list) {
    const m = new Map(); list.forEach((s) => { if (!m.has(s.hole)) m.set(s.hole, []); m.get(s.hole).push(s); });
    return [...m.entries()].map(([id, ss]) => {
      const cnt = Object.fromEntries(STAGES.map((k) => [k, ss.filter((s) => s.stage === k).length]));
      const fr = ss.map((s) => s.from).filter((v) => v != null), to = ss.map((s) => s.to).filter((v) => v != null), ds = ss.map((s) => s.date).filter(Boolean).sort();
      const nums = ss.filter((s) => s.n != null).map((s) => s.n), mx = nums.length ? Math.max(...nums) : 0, have = new Set(nums), gaps = [];
      if (mx && mx < 3000) for (let i = 1; i <= mx; i++) if (!have.has(i)) gaps.push(i);
      const tk = {}; TESTS.forEach((T) => { tk[T.k] = ss.filter((s) => s.tests[T.k]).length; });
      return { id, type: typeOf(id), ss, n: ss.length, cnt, nLab: cnt.tested + cnt.lab, nTested: cnt.tested, from: fr.length ? Math.min(...fr) : null, to: to.length ? Math.max(...to) : null,
        len: ss.reduce((a, s) => a + (s.thk || 0), 0), first: ds[0] || null, last: ds[ds.length - 1] || null, nRes: ss.reduce((a, s) => a + s.nRes, 0), gaps, tk,
        lastAct: ss.map((s) => s.lastAct).filter(Boolean).sort().pop() || null };
    }).sort((a, b) => (b.last || '').localeCompare(a.last || '') || a.id.localeCompare(b.id));
  }
  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let guard = 0; guard < 80; guard++) {
      const d = await API.query(url, Object.assign({ where: '1=1', resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || []; all = all.concat(feats);
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  async function loadData(isRefresh) {
    const main = $('main'); if (isRefresh) main.classList.add('busy');
    $('refreshBtn').disabled = true; LOAD_ERR = [];
    try {
      const jobs = {
        f0: [CONFIG.rock + '/0', { outFields: 'objectid,globalid,sample_date,drillhole_id,drillhole_id_other,logger,logger_other,sampler,sampler_other,phase,phase_other,CreationDate', orderByFields: 'objectid' }],
        f1: [CONFIG.rock + '/1', { outFields: 'objectid,parentglobalid,sample_id,hole_id,hole_id_other,_from,_to,thk,zone,sampling_unit,strenght,weathering,_condition,_condition_other,lith_coal,lith_coal_rock,lith_rock,cooler_id,CreationDate', orderByFields: 'objectid' }],
        coc: [CONFIG.coc, { outFields: '*', returnGeometry: true, outSR: 4326, orderByFields: 'objectid' }],
        insp: [CONFIG.insp, { outFields: 'objectid,qr_code_1,lab_code_1,note,hole_id,date,Inpected_by,CreationDate', orderByFields: 'objectid' }]
      };
      TESTS.forEach((T) => { jobs['t_' + T.k] = [T.url, { outFields: T.fields, orderByFields: T.oid || 'objectid' }]; });
      const src = {}, keys = Object.keys(jobs);
      const res = await Promise.allSettled(keys.map((k) => queryAll(jobs[k][0], jobs[k][1])));
      res.forEach((r, i) => { if (r.status === 'fulfilled') src[keys[i]] = r.value; else LOAD_ERR.push(keys[i]); });
      if (!src.f1) throw new Error(res[keys.indexOf('f1')].reason && res[keys.indexOf('f1')].reason.message || 'samples');
      ingest(src);
      if (!F.from || F.preset !== 'custom') setPreset(F.preset === 'custom' ? 'all' : F.preset);
      showError(LOAD_ERR.length ? t('err.part', LOAD_ERR.map((k) => k.startsWith('t_') ? t('ts.' + k.slice(2)) : k).join(', ')) : '', !!LOAD_ERR.length);
      $('loading').style.display = 'none';
      renderFilters(); update(); deepGo();
      if (ADMIN && WANT_DQ) setTab('dq', true);
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
  function showError(msg, soft) { const b = $('errbox'); b.textContent = msg || ''; b.style.display = msg ? 'block' : 'none'; b.classList.toggle('soft', !!soft); if (msg && !soft) $('loading').style.display = 'none'; }

  /* ---------------- Шүүлтүүр ---------------- */
  function setPreset(p) {
    F.preset = p;
    const end = DATA_MAX || ubDate(Date.now());
    if (p === 'all') { F.from = DATA_MIN || end; F.to = end; }
    else if (p === 'year') { F.from = end.slice(0, 4) + '-01-01'; F.to = end; }
    else { F.from = addDays(end, -(+p - 1)); F.to = end; }
    if (DATA_MIN && F.from < DATA_MIN) F.from = DATA_MIN;
  }
  function compute() {
    FSAMP = SAMPLES.filter((s) => (!s.date || (s.date >= F.from && s.date <= F.to)) && !F.exType.has(typeOf(s.hole)) && !F.exStage.has(s.stage));
    FHOLES = holesOf(FSAMP);
  }
  function chkRow(box, label, count, checked, onChange, color) {
    const lab = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    if (color) { const d = el('span', { class: 'dot' }, lab); d.style.background = color; d.style.borderRadius = '2px'; }
    el('span', null, lab, label); el('span', { class: 'meta' }, lab, fmtI(count));
  }
  function renderFilters() {
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    $('dFrom').min = $('dTo').min = DATA_MIN || ''; $('dFrom').max = $('dTo').max = DATA_MAX || '';
    const tl = $('typeList'); tl.innerHTML = '';
    TYPES.forEach((k) => { const n = SAMPLES.filter((s) => typeOf(s.hole) === k).length; if (n) chkRow(tl, t('type.' + k), n, !F.exType.has(k), (on) => { if (on) F.exType.delete(k); else F.exType.add(k); SS.page = 0; update(); }); });
    const sl = $('stageList'); sl.innerHTML = '';
    STAGES.forEach((k) => chkRow(sl, t('st.' + k), SAMPLES.filter((s) => s.stage === k).length, !F.exStage.has(k), (on) => { if (on) F.exStage.delete(k); else F.exStage.add(k); SS.page = 0; update(); }, ST_C[k]));
  }
  function update() {
    compute();
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    const ls = SAMPLES.map((s) => s.date).filter(Boolean).sort().pop();
    $('asof').textContent = ls ? t('asof', fmtDate(ls), fmtI(SAMPLES.length), fmtI(HOLES.length)) : '';
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    renderTab();
  }

  /* ---------------- Табууд ---------------- */
  const TABS = ['overview', 'samples', 'holes', 'tests', 'dq'];
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    if (ADMIN && WANT_DQ && SAMPLES.length) { setTab('dq'); return; }
    if (!ADMIN && TAB === 'dq') setTab('overview');
    ISSUE_CACHE = null; if (SAMPLES.length) renderTab();
  }
  function setTab(name, noHash) {
    if (!TABS.includes(name)) name = 'overview';
    if (name === 'dq' && !ADMIN) { WANT_DQ = true; name = 'overview'; noHash = true; } else WANT_DQ = false;
    TAB = name;
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.id === 't-' + name)));
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.id === 'p-' + name));
    if (!noHash) history.replaceState(null, '', '#' + name);
    tipHide(); renderTab();
  }
  function renderTab() {
    if (!SAMPLES.length) return;
    if (TAB === 'overview') renderOverview();
    else if (TAB === 'samples') renderSamples();
    else if (TAB === 'holes') renderHoles();
    else if (TAB === 'tests') renderTests();
    else if (TAB === 'dq') renderDQ();
  }
  function widen(s) { if (FSAMP.includes(s)) return; F.exType.clear(); F.exStage.clear(); if (s.date && (s.date < F.from || s.date > F.to)) setPreset('all'); renderFilters(); compute(); }
  function openSample(s) { if (!s) return; widen(s); SELS = s; SS.q = s.id; SS.test = ''; SS.hole = null; SS.page = 0; $('sampSearch').value = s.id; $('sampTest').value = ''; setTab('samples'); }
  function openHole(id) { SELH = id; if (!FHOLES.some((h) => h.id === id)) { const s = SAMPLES.find((x) => x.hole === id); if (s) widen(s); } setTab('holes'); }
  // Бусад хэрэгслээс ?sample= / ?hole= гэж ирсэн бол
  function deepGo() {
    const d = window.ETT && window.ETT.takeDeepLink && window.ETT.takeDeepLink(); if (!d) return;
    if (d.sample) { const p = normId(d.sample), s = p && !p.bad && BYID.get(p.id); if (s) openSample(s); else openList({ q: d.sample }); }
    else if (d.hole && SAMPLES.some((s) => s.hole === d.hole)) openHole(d.hole);
  }
  function openList(o) { SS.q = o.q || ''; SS.test = o.test || ''; SS.hole = o.hole || null; SS.page = 0; SELS = null; $('sampSearch').value = SS.q; $('sampTest').value = SS.test; setTab('samples'); }

  /* ---------------- Графикууд ---------------- */
  const tx = (svg, x, y, s, o) => S('text', Object.assign({ x, y, 'font-size': 11, fill: '#5b6670', 'font-family': FONT_SVG }, o || {}), svg, s);
  const head = (svg, W, H, o) => { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title, { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); if (o.sub) tx(svg, W - 16, 24, o.sub, { 'text-anchor': 'end' }); };
  const reached = (ss) => {
    const n = ss.length, sent = ss.filter((s) => s.sent || s.recvDate || s.testKeys.length).length, recv = ss.filter((s) => s.recvDate || s.testKeys.length).length, insp = ss.filter((s) => s.insp).length, tested = ss.filter((s) => s.testKeys.length).length;
    return [['logged', n, FLOW_C.logged], ['sent', sent, ST_C.transit], ['recv', recv, ST_C.lab], ['insp', insp, '#7fb3e8'], ['tested', tested, ST_C.tested]];
  };
  // Явц: үе шат бүрт хүрсэн дээж
  function funnelChart(ss, o) {
    const W = o.W, exp = !!o.exp, rows = reached(ss), rowH = 34, lw = Math.min(170, W * 0.36), rw = 110, top = exp ? 46 : 6, H = top + rows.length * rowH + 6;
    const mx = Math.max(1, rows[0][1]), pw = W - lw - rw, x = (v) => lw + v / mx * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.funnel') });
    if (exp) head(svg, W, H, o);
    rows.forEach(([k, n, c], i) => {
      const yy = top + i * rowH, g = S('g', null, svg);
      tx(g, lw - 10, yy + rowH / 2 + 4, t('stg.' + k), { 'text-anchor': 'end', fill: '#191919', 'font-size': 12.5, 'font-weight': 600 });
      S('rect', { x: lw, y: yy + 7, width: pw, height: rowH - 14, rx: 4, fill: '#f1f4f6' }, g);
      if (n) S('path', { d: barPath(lw, yy + 7, Math.max(3, x(n) - lw), rowH - 14, 4), fill: c }, g);
      tx(g, W - rw + 8, yy + rowH / 2 + 4, fmtI(n), { fill: '#191919', 'font-size': 13, 'font-weight': 700 });
      tx(g, W - 6, yy + rowH / 2 + 4, Math.round(n / mx * 100) + '%', { fill: '#5b6670', 'font-size': 12, 'text-anchor': 'end' });
      if (!exp) bindTip(g, (T) => { tipHead(T, t('stg.' + k)); tipRow(T, c, fmtI(n), t('u.s') + ' · ' + Math.round(n / mx * 100) + '%'); });
    });
    return svg;
  }
  // Цооног бүр: дээжийг явцаар нь давхарлан
  function holesChart(holes, o) {
    const W = o.W, exp = !!o.exp, rowH = 22, lw = 104, rw = 86, top = exp ? 52 : 8, H = top + holes.length * rowH + (exp ? 30 : 6);
    const mx = Math.max(1, ...holes.map((h) => h.n)), nx = nice(0, mx, 4), pw = W - lw - rw, x = (v) => lw + v / nx.hi * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.holes') });
    if (exp) head(svg, W, H, o);
    holes.forEach((h, i) => {
      const yy = top + i * rowH, g = S('g', { tabindex: exp ? null : 0, style: exp ? null : 'cursor:pointer' }, svg);
      tx(g, lw - 8, yy + rowH / 2 + 4, h.id, { 'text-anchor': 'end', fill: '#191919', 'font-size': 11.5 });
      let acc = 0;
      STAGES.forEach((k) => { const n = h.cnt[k]; if (!n) return; const x0 = x(acc), w = x(acc + n) - x0; S('rect', { x: x0, y: yy + 5, width: Math.max(1, w - (acc + n < h.n ? 1.5 : 0)), height: rowH - 10, rx: 2, fill: ST_C[k] }, g); acc += n; });
      tx(g, x(h.n) + 6, yy + rowH / 2 + 4, fmtI(h.n), { fill: '#191919', 'font-size': 11, 'font-weight': 600 });
      tx(g, W - 4, yy + rowH / 2 + 4, Math.round(h.nTested / Math.max(1, h.n) * 100) + '%', { 'text-anchor': 'end', fill: ST_C.tested, 'font-size': 11, 'font-weight': 700 });
      if (!exp) {
        S('rect', { x: 0, y: yy, width: W, height: rowH, fill: 'transparent' }, g);
        g.addEventListener('click', () => openHole(h.id));
        bindTip(g, (T) => { tipHead(T, h.id + ' · ' + fmtI(h.n) + ' ' + t('u.s')); STAGES.forEach((k) => tipRow(T, ST_C[k], fmtI(h.cnt[k]), t('st.' + k))); tipSep(T); el('div', null, T, fmt(h.from, 1) + '–' + fmt(h.to, 1) + ' ' + t('u.m') + ' · ' + fmtDate(h.first) + ' – ' + fmtDate(h.last)); });
      }
    });
    tx(svg, W - 4, top - 2, t('st.tested').toLowerCase(), { 'text-anchor': 'end', 'font-size': 10 });
    if (exp) { let lx = lw; STAGES.forEach((k) => { S('rect', { x: lx, y: H - 19, width: 11, height: 11, rx: 2, fill: ST_C[k] }, svg); tx(svg, lx + 16, H - 9, t('st.' + k), { fill: '#191919' }); lx += 34 + t('st.' + k).length * 6.6; }); }
    return svg;
  }
  function hbarChart(rows, o) {
    const W = o.W, exp = !!o.exp, rowH = 26, lw = Math.min(200, W * 0.4), rw = 70;
    const m = { t: exp ? 44 : 4, b: exp ? 12 : 4 }, H = m.t + rows.length * rowH + m.b, pw = W - lw - rw;
    const mx = Math.max(1, ...rows.map((r) => r.n)), x = (v) => lw + v / mx * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || '' });
    if (exp) head(svg, W, H, o);
    rows.forEach((r, i) => {
      const yy = m.t + i * rowH, g = S('g', { tabindex: exp || !o.onClick ? null : 0, style: !exp && o.onClick ? 'cursor:pointer' : null }, svg), bh = 14, by = yy + (rowH - bh) / 2;
      tx(g, lw - 8, yy + rowH / 2 + 4, r.label, { 'text-anchor': 'end', fill: '#191919', 'font-size': 12 });
      S('path', { d: barPath(lw, by, Math.max(2, x(r.n) - lw), bh, 4), fill: o.color }, g);
      tx(g, x(r.n) + 6, yy + rowH / 2 + 4, fmtI(r.n), { fill: '#191919', 'font-size': 12, 'font-weight': 600 });
      if (!exp) { S('rect', { x: 0, y: yy, width: W, height: rowH, fill: 'transparent' }, g); if (o.onClick) g.addEventListener('click', () => o.onClick(r)); if (o.tip) bindTip(g, (T) => o.tip(T, r)); }
    });
    return svg;
  }
  const testRows = (ss) => TESTS.map((T) => ({ k: T.k, label: t('tst.' + T.k), n: ss.filter((s) => s.tests[T.k]).length, r: ss.reduce((a, s) => a + (s.tests[T.k] ? s.tests[T.k].rows.length : 0), 0) })).filter((x) => x.n);
  // Сар бүрийн урсгал: дээжилсэн, лабд хүрсэн, туршсан
  function flowChart(ss, o) {
    const W = o.W, H = o.H, exp = !!o.exp;
    const m = { l: 44, r: 12, t: exp ? 48 : 14, b: exp ? 50 : 26 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const mo = (d) => d ? d.slice(0, 7) : null, cnt = { logged: new Map(), recv: new Map(), tested: new Map() };
    ss.forEach((s) => { const a = mo(s.date), b = mo(s.recvDate), c = mo(s.testFirst); if (a) cnt.logged.set(a, (cnt.logged.get(a) || 0) + 1); if (b) cnt.recv.set(b, (cnt.recv.get(b) || 0) + 1); if (c) cnt.tested.set(c, (cnt.tested.get(c) || 0) + 1); });
    const all = [...cnt.logged.keys(), ...cnt.recv.keys(), ...cnt.tested.keys()].sort(); if (!all.length) return S('svg', { width: W, height: 10 });
    const months = []; for (let m0 = all[0] + '-01', g = 0; m0.slice(0, 7) <= all[all.length - 1] && g < 60; g++) { months.push(m0.slice(0, 7)); m0 = nextMonth(m0); }
    const mx = Math.max(5, ...['logged', 'recv', 'tested'].flatMap((k) => months.map((x) => cnt[k].get(x) || 0))), ny = nice(0, mx, 4), y = (v) => m.t + ph - v / ny.hi * ph;
    const band = pw / months.length, x = (i) => m.l + band * i + band / 2;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.flow') });
    if (exp) head(svg, W, H, o);
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    let lastLx = -1e9, lastW = 0;
    months.forEach((mm, i) => { const lb = LANG === 'en' ? MONTHS_EN[+mm.slice(5, 7) - 1] + (mm.endsWith('-01') || i === 0 ? ' ' + mm.slice(2, 4) : '') : (mm.endsWith('-01') || i === 0 ? mm : mm.slice(5, 7)); const w = lb.length * 6 + 8; if (x(i) - lastLx > (lastW + w) / 2) { tx(svg, x(i), m.t + ph + 16, lb, { 'text-anchor': 'middle', 'font-size': 10.5 }); lastLx = x(i); lastW = w; } });
    ['logged', 'recv', 'tested'].forEach((k) => {
      const pts = months.map((mm, i) => [x(i), y(cnt[k].get(mm) || 0)]);
      S('path', { d: 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L'), fill: 'none', stroke: FLOW_C[k], 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
      pts.forEach((p) => S('circle', { cx: p[0], cy: p[1], r: months.length > 24 ? 2 : 3, fill: FLOW_C[k], stroke: '#fff', 'stroke-width': 1 }, svg));
    });
    if (!exp) months.forEach((mm, i) => { const hit = S('rect', { x: m.l + band * i, y: m.t, width: band, height: ph, fill: 'transparent' }, svg); bindTip(hit, (T) => { tipHead(T, fmtMonth(mm)); ['logged', 'recv', 'tested'].forEach((k) => tipRow(T, FLOW_C[k], fmtI(cnt[k].get(mm) || 0), t('fl.' + k))); }); });
    if (exp) { let lx = m.l; ['logged', 'recv', 'tested'].forEach((k) => { S('line', { x1: lx, x2: lx + 16, y1: H - 14, y2: H - 14, stroke: FLOW_C[k], 'stroke-width': 2.5 }, svg); tx(svg, lx + 21, H - 10, t('fl.' + k), { fill: '#191919' }); lx += 40 + t('fl.' + k).length * 6.6; }); }
    return svg;
  }
  // Цооногийн дээжийг гүнээр: зураас бүр нэг дээж, өнгө нь явц
  function depthStrip(h, o) {
    const W = o.W, exp = !!o.exp, m = { l: 12, r: 12, t: exp ? 46 : 8, b: 24 }, bh = 30, H = m.t + bh + m.b, pw = W - m.l - m.r;
    const nx = nice(0, Math.max(10, h.to || 0), 8), x = (v) => m.l + v / nx.hi * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.depth') });
    if (exp) head(svg, W, H, o);
    S('rect', { x: m.l, y: m.t, width: pw, height: bh, rx: 4, fill: '#fff', stroke: '#d5dce3' }, svg);
    nx.ticks.forEach((v) => { S('line', { x1: x(v), x2: x(v), y1: m.t + bh, y2: m.t + bh + 4, stroke: '#9aa4ad' }, svg); tx(svg, x(v), m.t + bh + 16, fmtI(v), { 'text-anchor': 'middle', 'font-size': 10 }); });
    h.ss.forEach((s) => {
      if (s.from == null) return;
      const x0 = x(s.from), w = Math.max(2, x(s.to != null ? s.to : s.from + 0.3) - x0);
      const r = S('rect', { x: x0, y: m.t + 2, width: w, height: bh - 4, fill: ST_C[s.stage], tabindex: exp ? null : 0, style: exp ? null : 'cursor:pointer' }, svg);
      if (!exp) { bindTip(r, (T) => { tipHead(T, s.id); tipRow(T, ST_C[s.stage], t('st.' + s.stage), fmt(s.from, 2) + '–' + fmt(s.to, 2) + ' ' + t('u.m')); if (s.testKeys.length) el('div', null, T, s.testKeys.map((k) => t('ts.' + k)).join(' · ')); }); r.addEventListener('click', () => openSample(s)); }
    });
    return svg;
  }

  /* ---------------- 1. Тойм ---------------- */
  function kpi(box, label, value, unit, lines, cls) {
    const c = el('div', { class: 'card kpi' + (cls ? ' ' + cls : '') }, box);
    el('div', { class: 'lbl' }, c, label);
    const v = el('div', { class: 'val' }, c, value); if (unit) el('small', null, v, unit);
    (lines || []).forEach((l) => el('div', { class: 'sub2' }, c, l));
    return c;
  }
  const pctI = (a, b) => b ? Math.round(a / b * 100) : 0;
  function sumOf(ss) {
    const today = DATA_MAX || ubDate(Date.now());
    const n = ss.length, recv = ss.filter((s) => s.recvDate || s.testKeys.length).length, tested = ss.filter((s) => s.testKeys.length).length;
    const lab = ss.filter((s) => s.stage === 'lab'), labOld = lab.filter((s) => dayDiff(s.recvDate, today) >= CONFIG.labWaitDays);
    const field = ss.filter((s) => s.stage === 'field'), fieldOld = field.filter((s) => s.date && dayDiff(s.date, today) >= CONFIG.notSentDays);
    const tl = ss.filter((s) => s.date && s.recvDate && s.recvDate >= s.date).map((s) => dayDiff(s.date, s.recvDate));
    return { n, recv, tested, nRes: ss.reduce((a, s) => a + s.nRes, 0), lab, labOld, field, fieldOld, toLab: median(tl), holes: uniq(ss.map((s) => s.hole)).length, len: ss.reduce((a, s) => a + (s.thk || 0), 0) };
  }
  function renderOverview() {
    const box = $('kpis'); box.innerHTML = '';
    ['funnelChart', 'holesChart', 'testsChart', 'flowChart'].forEach((id) => { $(id).innerHTML = ''; });
    if (!FSAMP.length) { el('div', { class: 'card empty' }, box, t('noData')); return; }
    const s = sumOf(FSAMP);
    kpi(box, t('k.samples'), fmtI(s.n), '', [t('k.samplesSub', fmtI(s.holes), fmtI(s.len))]);
    kpi(box, t('k.recv'), fmtI(s.recv), '', [t('k.recvSub', pctI(s.recv, s.n))]);
    kpi(box, t('k.tested'), fmtI(s.tested), '', [t('k.testedSub', pctI(s.tested, s.n), fmtI(s.nRes))], 'hero good');
    kpi(box, t('k.waiting'), fmtI(s.lab.length), '', [t('k.waitingSub', fmtI(s.labOld.length), CONFIG.labWaitDays)], s.labOld.length ? 'warn' : '');
    kpi(box, t('k.field'), fmtI(s.field.length), '', [t('k.fieldSub', fmtI(s.fieldOld.length), CONFIG.notSentDays)], s.fieldOld.length ? 'warn' : '');
    kpi(box, t('k.toLab'), s.toLab != null ? fmtI(s.toLab) : '–', s.toLab != null ? t('u.d') : '', [t('k.toLabSub')]);
    const fc = $('funnelChart'); fc.appendChild(funnelChart(FSAMP, { W: Math.max(320, fc.clientWidth || 600) }));
    const hc = $('holesChart'); hc.appendChild(holesChart(FHOLES, { W: Math.max(340, hc.clientWidth || 600) }));
    const tc = $('testsChart'); tc.appendChild(hbarChart(testRows(FSAMP), { W: Math.max(300, tc.clientWidth || 500), color: BAR_C, onClick: (r) => openList({ test: r.k }), tip: (T, r) => { tipHead(T, r.label); tipRow(T, BAR_C, fmtI(r.n), t('u.s')); tipRow(T, null, fmtI(r.r), t('u.r')); } }));
    const lc = $('flowChart'); lc.appendChild(flowChart(FSAMP, { W: Math.max(320, lc.clientWidth || 600), H: 250 }));
  }

  /* ---------------- 2. Дээж ---------------- */
  const WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1101px)') : { matches: true };
  let SCUR = null;
  const fromTo = (s) => s.from != null ? fmt(s.from, 2) + '–' + fmt(s.to, 2) : '–';
  function sampRows() {
    const toks = SS.q.trim().toUpperCase().split(/\s+/).filter(Boolean);
    let rows = FSAMP;
    if (SS.hole) rows = rows.filter((s) => s.hole === SS.hole);
    if (SS.test === '-') rows = rows.filter((s) => !s.testKeys.length); else if (SS.test) rows = rows.filter((s) => s.tests[SS.test]);
    if (toks.length) rows = rows.filter((s) => { const x = (s.id + ' ' + s.hole + ' ' + (s.lith || '') + ' ' + (s.cond || '') + ' ' + (s.insp && s.insp.lab || '')).toUpperCase(); return toks.every((k) => x.includes(k)); });
    return rows;
  }
  function stageChip(box, s) { const c = el('span', { class: 'stc st-' + s.stage }, box); el('i', null, c).style.background = ST_C[s.stage]; c.appendChild(document.createTextNode(t('st.' + s.stage))); return c; }
  function testChips(box, s) { const w = el('span', { class: 'tchips' }, box); s.testKeys.forEach((k) => el('span', { class: 'tc', title: t('tst.' + k) }, w, t('ts.' + k))); return w; }
  function renderSamples() {
    const rows = sampRows(), iss = issuesBySample(), P = CONFIG.pageSize;
    $('sampSub').textContent = '· ' + t('s.count', fmtI(rows.length)) + (SS.hole ? ' · ' + SS.hole : '');
    $('sampHoleX').hidden = !SS.hole; if (SS.hole) $('sampHoleX').textContent = SS.hole + ' ✕';
    const wrap = $('sampTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('sampPv').innerHTML = ''; $('sampPager').innerHTML = ''; SCUR = null; return; }
    if (SELS && rows.includes(SELS)) SS.page = Math.floor(rows.indexOf(SELS) / P);
    const pages = Math.ceil(rows.length / P); if (SS.page >= pages) SS.page = pages - 1;
    const view = rows.slice(SS.page * P, SS.page * P + P);
    if (!SELS || !view.includes(SELS)) SELS = view[0];
    SCUR = { rows, view };
    const tb = el('table', { class: 'tbl rtbl2 stbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.id'], ['col.depth', 'num opt'], ['col.stage']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb);
    view.forEach((s, i) => {
      const tr = el('tr', { 'data-i': i, class: s === SELS ? 'sel' : null }, body);
      const td = el('td', { class: 'id' }, tr); el('span', null, td, s.id);
      if (ADMIN && iss.has(s)) el('span', { class: 'flag', title: iss.get(s).join(' · ') }, td, '!');
      el('span', { class: 'sub' }, td, fmtDate(s.date) + (s.cooler ? ' · ' + s.cooler : ''));
      const dt = el('td', { class: 'num nw opt' }, tr, fromTo(s)); el('span', { class: 'sub' }, dt, [s.lith, s.cond].filter(Boolean).join(' · ') || '–');
      const st = el('td', null, tr); stageChip(st, s); if (s.testKeys.length) testChips(st, s);
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; selectSample(view[+tr.dataset.i]); });
    const pg = $('sampPager'); pg.innerHTML = '';
    if (pages > 1) {
      const b1 = el('button', { type: 'button', class: 'btn sm', disabled: SS.page ? null : '' }, pg, t('s.prev')); b1.addEventListener('click', () => { SS.page--; SELS = null; renderSamples(); $('sampTbl').scrollTop = 0; });
      el('span', null, pg, t('s.page', fmtI(SS.page * P + 1), fmtI(Math.min(rows.length, SS.page * P + P)), fmtI(rows.length)));
      const b2 = el('button', { type: 'button', class: 'btn sm', disabled: SS.page < pages - 1 ? null : '' }, pg, t('s.next')); b2.addEventListener('click', () => { SS.page++; SELS = null; renderSamples(); $('sampTbl').scrollTop = 0; });
    }
    renderSampleDetail(SELS);
    requestAnimationFrame(() => { const tr = document.querySelector('#sampTbl tbody tr.sel'); if (tr) scrollIntoList($('sampTbl'), tr); });
  }
  function scrollIntoList(w, tr) { const b = tr.getBoundingClientRect(), wb = w.getBoundingClientRect(); if (b.top < wb.top + 34) w.scrollTop -= wb.top + 34 - b.top; else if (b.bottom > wb.bottom) w.scrollTop += b.bottom - wb.bottom; }
  function selectSample(s, scroll) {
    if (!SCUR) return; SELS = s;
    document.querySelectorAll('#sampTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', SCUR.view[+tr.dataset.i] === s));
    if (scroll) { const tr = document.querySelector('#sampTbl tbody tr.sel'); if (tr) scrollIntoList($('sampTbl'), tr); }
    renderSampleDetail(s);
    if (!WIDE_MQ.matches) $('sampPv').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const editUrl = (s) => `https://survey123.arcgis.com/share/${CONFIG.rockFormId}?mode=edit&objectId=${s.poid}`;
  function tval(k, r) { const T = TESTS.find((x) => x.k === k); return r.v == null ? '–' : fmt(r.v, T.d); }
  function renderSampleDetail(s) {
    const box = $('sampPv'); box.innerHTML = ''; box.className = 'tdet';
    if (!s) { box.classList.add('empty'); box.textContent = t('s.pick'); return; }
    const hd = el('div', { class: 'tdt1' }, box); el('h3', null, hd, s.id); stageChip(hd, s);
    const hb = el('button', { type: 'button', class: 'tchip link' }, hd, s.hole); hb.addEventListener('click', () => openHole(s.hole));
    const ssub = el('div', { class: 'tdsub' }, box, fromTo(s) + ' ' + t('u.m') + (s.thk != null ? ' · ' + fmt(s.thk, 2) + ' ' + t('u.m') : '') + (s.lith ? ' · ' + s.lith : '') + (s.cond ? ' · ' + s.cond : ''));
    if (window.ETT && window.ETT.holeLinks) window.ETT.holeLinks(ssub, s.hole, 'sample-list');
    // Явц: үе шат бүрийн огноо
    const life = el('ol', { class: 'life' }, box);
    const step = (k, date, extra, on) => { const li = el('li', { class: on ? 'on' : null }, life); el('span', { class: 'dot' }, li); const b = el('div', null, li); el('b', null, b, t('stg.' + k)); el('span', null, b, date ? fmtDate(date) : '–'); if (extra) el('small', null, b, extra); };
    step('logged', s.date, s.logger || null, true);
    step('sent', s.sent && s.sent.date, s.sent && s.sent.lab ? labTxt(s.sent.lab) : null, !!(s.sent || s.recvDate || s.testKeys.length));
    step('recv', s.recvDate, s.recvDate && s.date ? t('d.days', fmtI(dayDiff(s.date, s.recvDate))) : null, !!(s.recvDate || s.testKeys.length));
    step('tested', s.testFirst, s.testKeys.length ? s.testKeys.map((k) => t('ts.' + k)).join(' · ') : null, !!s.testKeys.length);
    const sec = (title) => { const d = el('div', { class: 'phsec' }, box); el('h4', null, d, title); return d; };
    const dl = el('dl', { class: 'kv' }, sec(t('d.field'))), row = (k, v) => { if (v == null || v === '') return; el('dt', null, dl, k); el('dd', null, dl, v); };
    row(t('col.logged'), fmtDate(s.date) + (s.phase ? ' · ' + s.phase : '')); row(t('col.logger'), [s.logger, s.sampler].filter(Boolean).join(', '));
    row(t('col.zone'), s.zone); row(t('col.unit'), s.unit); row(t('col.str'), s.str); row(t('col.wth'), s.wth); row(t('col.cooler'), s.cooler);
    if (s.sent || s.recv) {
      const dl2 = el('dl', { class: 'kv' }, sec(t('d.coc')));
      const trip = (dd, T) => { if (window.ETT && window.ETT.toolHref) { dd.appendChild(document.createTextNode(' ')); el('a', { href: window.ETT.toolHref('transportation', { trip: T.no }), class: 'editl' }, dd, t('d.tripOpen')); } };
      if (s.sent) { el('dt', null, dl2, t('col.sent')); trip(el('dd', null, dl2, fmtDate(s.sent.date) + (s.sent.lab ? ' · ' + labTxt(s.sent.lab) : '') + (s.sent.T.sender ? ' · ' + s.sent.T.sender : '')), s.sent.T); }
      if (s.recv) { el('dt', null, dl2, t('col.recv')); const dd = el('dd', null, dl2, fmtDate(s.recv.date) + (s.recv.lab ? ' · ' + labTxt(s.recv.lab) : '') + (s.recv.T.labRcv ? ' · ' + s.recv.T.labRcv : '')); if (!s.sent || s.sent.T !== s.recv.T) trip(dd, s.recv.T); }
    }
    if (s.insp) { const dl3 = el('dl', { class: 'kv' }, sec(t('d.lab'))); [[t('col.date'), fmtDate(s.insp.date)], [t('col.labCode'), s.insp.lab], [t('col.by'), s.insp.by], [t('col.note'), s.insp.note]].forEach(([k, v]) => { if (!v) return; el('dt', null, dl3, k); el('dd', null, dl3, v); }); }
    const ts = sec(t('d.tests') + (s.nRes ? ' · ' + fmtI(s.nRes) : ''));
    if (!s.testKeys.length) el('div', { class: 'mut' }, ts, t('d.noTests'));
    else {
      const tb = el('table', { class: 'tbl mtbl' }, el('div', { class: 'tblwrap' }, ts)), thr = el('tr', null, el('thead', null, tb));
      [['col.test'], ['col.date'], ['col.value', 'num'], ['col.sub', 'num opt']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
      const body = el('tbody', null, tb);
      s.testKeys.forEach((k) => {
        const o = s.tests[k], vs = o.rows.map((r) => r.v).filter((v) => v != null), T = TESTS.find((x) => x.k === k);
        const tr = el('tr', null, body);
        const c1 = el('td', null, tr); el('b', null, c1, t('ts.' + k)); el('span', { class: 'sub' }, c1, t('tst.' + k));
        el('td', { class: 'nw' }, tr, o.first ? (o.last && o.last !== o.first ? fmtDate(o.first, 'short') + ' – ' + fmtDate(o.last, 'short') : fmtDate(o.first)) : '–');
        const c3 = el('td', { class: 'num' }, tr); el('b', null, c3, vs.length ? (vs.length > 1 ? fmt(vs.reduce((a, b) => a + b, 0) / vs.length, T.d) : fmt(vs[0], T.d)) : '–'); el('span', { class: 'sub' }, c3, t('tv.' + k) + (vs.length > 1 ? ' · ' + t('col.mean').toLowerCase() : ''));
        const v2 = o.rows.map((r) => r.v2).filter((v) => v != null && v !== ''); if (v2.length && T.v2) el('span', { class: 'sub' }, c3, t('t2.' + k) + ': ' + uniq(v2.map((v) => typeof v === 'number' ? fmt(v, k === 'dsh' ? 1 : 2) : v)).slice(0, 4).join(', '));
        const c4 = el('td', { class: 'num opt' }, tr, fmtI(o.rows.length)); if (o.rows.some((r) => r.dup)) el('span', { class: 'sub' }, c4, t('d.dup'));
      });
    }
    const act = el('div', { class: 'pact' }, box);
    el('span', { class: 'recl' }, act, '#' + s.oid);
    if (ADMIN && s.poid) el('a', { href: editUrl(s), target: '_blank', rel: 'noopener', class: 'editl' }, act, t('edit'));
    if (WIDE_MQ.matches) el('div', { class: 'phint' }, box, t('s.keys'));
  }
  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const d = e.key === 'ArrowDown' ? 1 : -1;
    if (TAB === 'samples' && SCUR) { const j = SCUR.view.indexOf(SELS) + d; if (j >= 0 && j < SCUR.view.length) { e.preventDefault(); selectSample(SCUR.view[j], true); } }
    else if (TAB === 'holes' && HCUR) { const j = HCUR.rows.findIndex((h) => h.id === SELH) + d; if (j >= 0 && j < HCUR.rows.length) { e.preventDefault(); selectHole(HCUR.rows[j].id, true); } }
  }

  /* ---------------- 3. Цооног ---------------- */
  let HCUR = null;
  function renderHoles() {
    const q = SS.hq.trim().toUpperCase();
    const rows = FHOLES.filter((h) => !q || h.id.includes(q));
    $('holeSub').textContent = '· ' + t('h.count', fmtI(rows.length));
    const wrap = $('holeTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('holePv').innerHTML = ''; HCUR = null; return; }
    if (!SELH || !rows.some((h) => h.id === SELH)) SELH = rows[0].id;
    HCUR = { rows };
    const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.hole'], ['col.samples', 'num'], ['col.pRecv', 'num opt'], ['col.pTested', 'num']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb);
    rows.forEach((h, i) => {
      const tr = el('tr', { 'data-i': i, class: h.id === SELH ? 'sel' : null }, body);
      const td = el('td', { class: 'hole' }, tr); el('span', null, td, h.id); el('span', { class: 'sub' }, td, fmtDate(h.first, 'short') + ' – ' + fmtDate(h.last, 'short'));
      const sb = el('span', { class: 'mbar' }, td); STAGES.forEach((k) => { if (h.cnt[k]) { const i2 = el('i', null, sb); i2.style.background = ST_C[k]; i2.style.flex = h.cnt[k]; } });
      const nn = el('td', { class: 'num' }, tr, fmtI(h.n)); el('span', { class: 'sub' }, nn, fmt(h.from, 0) + '–' + fmt(h.to, 0) + ' ' + t('u.m'));
      el('td', { class: 'num opt' }, tr, pctI(h.nLab, h.n) + '%');
      const pt = el('td', { class: 'num b' }, tr, pctI(h.nTested, h.n) + '%'); el('span', { class: 'sub' }, pt, fmtI(h.nRes) + ' ' + t('u.r'));
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; selectHole(rows[+tr.dataset.i].id); });
    renderHoleDetail(rows.find((h) => h.id === SELH));
    requestAnimationFrame(() => { const tr = document.querySelector('#holeTbl tbody tr.sel'); if (tr) scrollIntoList($('holeTbl'), tr); });
  }
  function selectHole(id, scroll) {
    if (!HCUR) return; SELH = id;
    document.querySelectorAll('#holeTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', HCUR.rows[+tr.dataset.i].id === id));
    if (scroll) { const tr = document.querySelector('#holeTbl tbody tr.sel'); if (tr) scrollIntoList($('holeTbl'), tr); }
    renderHoleDetail(HCUR.rows.find((h) => h.id === id));
    if (!WIDE_MQ.matches) $('holePv').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderHoleDetail(h) {
    const box = $('holePv'); box.innerHTML = ''; box.className = 'tdet';
    if (!h) { box.classList.add('empty'); box.textContent = t('h.pick'); return; }
    const hd = el('div', { class: 'tdt1' }, box); el('h3', null, hd, h.id);
    const hsub = el('div', { class: 'tdsub' }, box, t('h.sum', fmtI(h.n), fmt(h.from, 1), fmt(h.to, 1), fmtDate(h.first), fmtDate(h.last)));
    if (window.ETT && window.ETT.holeLinks) window.ETT.holeLinks(hsub, h.id, 'sample-list');
    const g = el('div', { class: 'mstats' }, box);
    STAGES.forEach((k) => { const c = el('div', { class: 'ms' }, g); const l = el('div', { class: 'l' }, c); const i = el('i', { class: 'sw' }, l); i.style.background = ST_C[k]; l.appendChild(document.createTextNode(t('st.' + k))); const v = el('div', { class: 'v' }, c, fmtI(h.cnt[k])); el('small', null, v, ' ' + pctI(h.cnt[k], h.n) + '%'); });
    const card = el('div', { class: 'pchart' }, box); el('h4', null, card, t('c.depth'));
    const ch = el('div', { class: 'chart' }, card);
    requestAnimationFrame(() => { ch.innerHTML = ''; ch.appendChild(depthStrip(h, { W: Math.max(300, ch.clientWidth || 600) })); });
    if (h.gaps.length) el('div', { class: 'warnl' }, box, t('h.gaps', h.gaps.length > 20 ? h.gaps.slice(0, 20).join(', ') + '… (' + h.gaps.length + ')' : h.gaps.join(', ')));
    const tr = testRows(h.ss);
    if (tr.length) { const s2 = el('div', { class: 'phsec' }, box); el('h4', null, s2, t('c.tests')); const c2 = el('div', { class: 'chart' }, s2); requestAnimationFrame(() => { c2.innerHTML = ''; c2.appendChild(hbarChart(tr, { W: Math.max(300, c2.clientWidth || 500), color: BAR_C, onClick: (r) => openList({ hole: h.id, test: r.k }), tip: (T, r) => { tipHead(T, r.label); tipRow(T, BAR_C, fmtI(r.n), t('u.s')); tipRow(T, null, fmtI(r.r), t('u.r')); } })); }); }
    const act = el('div', { class: 'pact' }, box);
    const pb = el('button', { type: 'button', class: 'btn primary sm' }, act, '⤓ ' + t('h.pdf')); pb.addEventListener('click', () => holePdf(h, pb));
    const ob = el('button', { type: 'button', class: 'linkbtn' }, act, t('h.open')); ob.addEventListener('click', () => openList({ hole: h.id }));
    if (WIDE_MQ.matches) el('div', { class: 'phint' }, box, t('s.keys'));
  }

  /* ---------------- 4. Туршилт ---------------- */
  function testStats(ss) {
    return TESTS.map((T) => {
      const xs = ss.filter((s) => s.tests[T.k]); if (!xs.length) return null;
      const vals = xs.map((s) => { const v = s.tests[T.k].rows.map((r) => r.v).filter((v) => v != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }).filter((v) => v != null).sort((a, b) => a - b);
      const ds = xs.flatMap((s) => [s.tests[T.k].first, s.tests[T.k].last]).filter(Boolean).sort();
      return { T, k: T.k, n: xs.length, r: xs.reduce((a, s) => a + s.tests[T.k].rows.length, 0), holes: uniq(xs.map((s) => s.hole)).length, first: ds[0] || null, last: ds[ds.length - 1] || null, med: median(vals), min: vals[0], max: vals[vals.length - 1] };
    }).filter(Boolean);
  }
  function renderTests() {
    const st = testStats(FSAMP), wrap = $('testTbl'); wrap.innerHTML = '';
    if (!st.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('matrixTbl').innerHTML = ''; return; }
    const tb = el('table', { class: 'tbl ttbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.test'], ['col.n', 'num'], ['col.rows', 'num opt'], ['col.holes', 'num opt'], ['col.period', 'opt'], ['col.med', 'num'], ['col.min', 'num opt'], ['col.max', 'num opt']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb);
    st.forEach((x) => {
      const tr = el('tr', { style: 'cursor:pointer' }, body); tr.addEventListener('click', () => openList({ test: x.k }));
      const c1 = el('td', null, tr); el('b', null, c1, t('tst.' + x.k)); el('span', { class: 'sub' }, c1, t('tsy.' + x.k) + ' · ' + t('tv.' + x.k));
      el('td', { class: 'num b' }, tr, fmtI(x.n)); el('td', { class: 'num opt' }, tr, fmtI(x.r)); el('td', { class: 'num opt' }, tr, fmtI(x.holes));
      el('td', { class: 'opt nw' }, tr, fmtDate(x.first, 'short') + ' – ' + fmtDate(x.last, 'short'));
      el('td', { class: 'num b' }, tr, fmt(x.med, x.T.d)); el('td', { class: 'num opt' }, tr, fmt(x.min, x.T.d)); el('td', { class: 'num opt' }, tr, fmt(x.max, x.T.d));
    });
    // Цооног × туршилт
    const mw = $('matrixTbl'); mw.innerHTML = '';
    const ks = st.map((x) => x.k), holes = FHOLES.filter((h) => h.nTested).sort((a, b) => a.id.localeCompare(b.id));
    const mt = el('table', { class: 'tbl mxtbl' }, mw), mh = el('tr', null, el('thead', null, mt));
    el('th', { scope: 'col' }, mh, t('col.hole')); el('th', { scope: 'col', class: 'num' }, mh, t('col.samples'));
    ks.forEach((k) => el('th', { scope: 'col', class: 'num', title: t('tst.' + k) }, mh, t('ts.' + k)));
    const mb = el('tbody', null, mt);
    holes.forEach((h) => {
      const tr = el('tr', null, mb); const c = el('td', { class: 'hole' }, tr); const b = el('button', { type: 'button', class: 'linkbtn' }, c, h.id); b.addEventListener('click', () => openHole(h.id));
      el('td', { class: 'num' }, tr, fmtI(h.n));
      ks.forEach((k) => { const n = h.tk[k], td = el('td', { class: 'num cell' + (n ? ' on' : '') }, tr, n ? fmtI(n) : ''); if (n) { td.style.setProperty('--a', (0.12 + 0.6 * Math.min(1, n / Math.max(1, h.n))).toFixed(2)); td.title = h.id + ' · ' + t('tst.' + k) + ': ' + n; td.addEventListener('click', () => openList({ hole: h.id, test: k })); } });
    });
  }

  /* ---------------- 5. Өгөгдлийн чанар ---------------- */
  function runChecks(ss) {
    const C = [], add = (id, sev, rows) => C.push({ id, sev, rows });   // rows: [{s|id, hole, val}]
    const set = new Set(ss), today = DATA_MAX || ubDate(Date.now()), inH = (h) => ss.some((s) => s.hole === h);
    add('dupId', 'serious', DQ.dupId.filter((x) => set.has(x.first)).map((x) => ({ s: x.first, val: '#' + x.first.oid + ' · #' + x.s.oid + ' (' + fromTo(x.first) + ' / ' + fromTo(x.s) + ')' })));
    add('badId', 'serious', DQ.badId.filter((s) => set.has(s)).map((s) => ({ s, val: '«' + s.rawId + '»' })));
    add('labUnknown', 'serious', DQ.labUnknown.map((x) => ({ id: x.id, hole: x.hole, date: x.date, val: t('ts.' + x.src) !== 'ts.' + x.src ? t('ts.' + x.src) : t('stg.insp') })));
    add('fromTo', 'warning', ss.filter((s) => s.from != null && s.to != null && (s.to <= s.from || (s.thk != null && Math.abs(s.to - s.from - s.thk) > 0.02))).map((s) => ({ s, val: fromTo(s) + ' · ' + t('col.thk') + ' ' + fmt(s.thk, 2) })));
    const ov = []; const byH = new Map(); ss.forEach((s) => { if (s.from == null || s.to == null) return; if (!byH.has(s.hole)) byH.set(s.hole, []); byH.get(s.hole).push(s); });
    byH.forEach((a) => { a.sort((x, y) => x.from - y.from); for (let i = 1; i < a.length; i++) if (a[i].from < a[i - 1].to - 0.005) ov.push({ s: a[i], val: fromTo(a[i - 1]) + ' ↔ ' + fromTo(a[i]) + ' (' + a[i - 1].id + ')' }); });
    add('overlap', 'warning', ov);
    add('notSent', 'warning', ss.filter((s) => s.stage === 'field' && s.date && dayDiff(s.date, today) >= CONFIG.notSentDays).map((s) => ({ s, val: '+' + fmtI(dayDiff(s.date, today)) + ' ' + t('u.d') })));
    add('transit', 'warning', ss.filter((s) => s.stage === 'transit' && dayDiff(s.sent.date, today) > CONFIG.transitDays).map((s) => ({ s, val: fmtDate(s.sent.date) })));
    add('labWait', 'info', ss.filter((s) => s.stage === 'lab' && dayDiff(s.recvDate, today) >= CONFIG.labWaitDays).map((s) => ({ s, val: fmtDate(s.recvDate) + ' · +' + fmtI(dayDiff(s.recvDate, today)) + ' ' + t('u.d') })));
    add('noRecv', 'info', ss.filter((s) => s.testKeys.length && !s.recvDate && !s.sent).map((s) => ({ s, val: s.testKeys.map((k) => t('ts.' + k)).join(', ') })));
    add('gap', 'info', holesOf(ss).filter((h) => h.gaps.length).map((h) => ({ id: h.id, hole: h.id, val: (h.gaps.length > 30 ? h.gaps.slice(0, 30).join(', ') + '…' : h.gaps.join(', ')) + ' (' + h.gaps.length + ')' })));
    add('noLith', 'info', ss.filter((s) => !s.lith).map((s) => ({ s, val: '∅' })));
    add('testDup', 'info', DQ.testDup.filter((x) => set.has(x.s)).map((x) => ({ s: x.s, val: t('ts.' + x.k) })));
    const ex = new Map(); DQ.extra.forEach((x) => { const g = /^([A-Z]+[_-][A-Z]+)/.exec(x.id); const k = (g ? g[1] : x.id.slice(0, 6)) + ' · ' + (x.src === 'insp' ? t('stg.insp') : t('ts.' + x.src)); ex.set(k, (ex.get(k) || 0) + 1); });
    add('extraId', 'info', [...ex.entries()].map(([k, n]) => ({ id: k, hole: '–', val: fmtI(n) + ' ' + t('u.r') })));
    C.forEach((c) => { c.rows = c.rows.filter((x) => !x.hole || x.s || inH(x.hole) || c.id === 'labUnknown' || c.id === 'extraId'); });
    return C;
  }
  let ISSUE_CACHE = null;
  function issuesBySample() {
    if (ISSUE_CACHE && ISSUE_CACHE.n === FSAMP && ISSUE_CACHE.l === LANG) return ISSUE_CACHE.m;
    const m = new Map();
    runChecks(FSAMP).filter((c) => c.sev !== 'info').forEach((c) => c.rows.forEach((x) => { if (!x.s) return; if (!m.has(x.s)) m.set(x.s, []); const a = m.get(x.s), l = t('dq.' + c.id); if (!a.includes(l)) a.push(l); }));
    ISSUE_CACHE = { n: FSAMP, l: LANG, m }; return m;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const checks = runChecks(FSAMP);
    const box = $('dqKpis'); box.innerHTML = '';
    kpi(box, t('dq.total'), fmtI(checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0)), '', [t('s.count', fmtI(FSAMP.length))]);
    ['critical', 'serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq' }, list); if (c.sev === 'critical' || c.sev === 'serious') d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d), tb = el('table', { class: 'tbl wrap' }, wrap), thr = el('tr', null, el('thead', null, tb));
      [['col.id'], ['col.hole'], ['col.date'], ['col.value'], ['col.edit']].forEach(([k]) => el('th', { scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb);
      c.rows.slice(0, 500).forEach((x) => {
        const tr = el('tr', null, body), td = el('td', { class: 'nw' }, tr);
        if (x.s) { const b = el('button', { type: 'button', class: 'linkbtn' }, td, x.s.id); b.addEventListener('click', () => openSample(x.s)); } else td.textContent = x.id;
        el('td', { class: 'nw' }, tr, x.s ? x.s.hole : x.hole); el('td', { class: 'nw' }, tr, fmtDate(x.s ? x.s.date : x.date)); el('td', null, tr, String(x.val));
        const te = el('td', null, tr); if (x.s && x.s.poid) el('a', { href: editUrl(x.s), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
      });
      if (c.rows.length > 500) el('div', { class: 'mut' }, d, '… ' + fmtI(c.rows.length - 500));
    });
  }

  /* ---------------- Тайлан: PDF · Word · Excel · CSV · PNG · SVG ---------------- */
  const LIBS = {
    jspdf: { ok: () => window.jspdf && window.jspdf.jsPDF, urls: ['../shared/lib/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'] },
    autotable: { ok: () => window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable, urls: ['../dailyreport/lib/jspdf.plugin.autotable.min.js', 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'] },
    docx: { ok: () => window.docx && window.docx.Document, urls: ['../shared/lib/docx.iife.js', 'https://cdn.jsdelivr.net/npm/docx@9.16.0/dist/index.iife.js'] },
    exceljs: { ok: () => window.ExcelJS, urls: ['../shared/lib/exceljs.min.js', 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'] }
  };
  const libCache = {};
  function loadLib(name) {
    const L = LIBS[name];
    if (L.ok()) return Promise.resolve();
    if (libCache[name]) return libCache[name];
    const tryUrl = (src) => new Promise((res, rej) => {
      const d = window.define; window.define = undefined;   // AMD ачаалагчтай зөрчилдөхгүй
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
  const dataUrlBytes = (du) => { const b = atob(du.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  function svgPng(svg, scale) {
    const W = +svg.getAttribute('width'), H = +svg.getAttribute('height');
    const xml = new XMLSerializer().serializeToString(svg);
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.scale(scale, scale); cx.drawImage(img, 0, 0);
        const dataUrl = cv.toDataURL('image/png');
        res({ dataUrl, data: dataUrlBytes(dataUrl), w: cv.width, h: cv.height, blob: () => new Promise((r) => cv.toBlob(r, 'image/png')) });
      };
      img.onerror = () => rej(new Error('image'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    });
  }
  const nowUb = () => ubIso(Date.now()).replace('T', ' ');
  const C = (tt, k, d) => ({ t: tt, k, d });
  let FONTS = null;
  async function pdfFonts(doc) {
    if (!FONTS) { FONTS = Promise.all(['../dailyreport/lib/Inter-Regular.ttf', '../dailyreport/lib/Inter-SemiBold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(toB64))); FONTS.catch(() => { FONTS = null; }); }
    const [reg, bold] = await FONTS;
    doc.addFileToVFS('Inter-Regular.ttf', reg); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    doc.addFileToVFS('Inter-SemiBold.ttf', bold); doc.addFont('Inter-SemiBold.ttf', 'Inter', 'bold');
    doc.setFont('Inter', 'normal');
  }
  // Дээж бүрийн туршилтын дундаж утга (тайланд)
  const tMean = (s, k) => { const o = s.tests[k]; if (!o) return null; const v = o.rows.map((r) => r.v).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const testCols = () => TESTS.map((T) => C(t('ts.' + T.k) + (T.unit ? ', ' + T.unit : ''), 'n' + Math.min(2, T.d)));
  function buildReport() {
    const ss = FSAMP, s = sumOf(ss), holes = FHOLES.slice().sort((a, b) => a.id.localeCompare(b.id));
    const R = { ss, s, holes, file: 'ETT-Geotech_sample-list_' + F.from + '_' + F.to, date: nowUb() };
    R.period = fmtDate(F.from) + ' – ' + fmtDate(F.to);
    const flt = [F.exType.size ? t('f.type') + ': ' + TYPES.filter((k) => !F.exType.has(k)).join(', ') : null, F.exStage.size ? t('f.stage') + ': ' + STAGES.filter((k) => !F.exStage.has(k)).map((k) => t('st.' + k)).join(', ') : null].filter(Boolean).join(' · ');
    R.info = [[t('rep.period'), R.period], [t('rep.made'), R.date], [t('rep.by'), USER || '–']].concat(flt ? [[t('rep.filter'), flt]] : []);
    R.sum = [[t('k.samples'), fmtI(s.n) + ' · ' + t('k.samplesSub', fmtI(s.holes), fmtI(s.len))], [t('k.recv'), fmtI(s.recv) + ' · ' + pctI(s.recv, s.n) + '%'], [t('k.tested'), fmtI(s.tested) + ' · ' + t('k.testedSub', pctI(s.tested, s.n), fmtI(s.nRes))],
      [t('k.waiting'), fmtI(s.lab.length) + ' · ' + t('k.waitingSub', fmtI(s.labOld.length), CONFIG.labWaitDays)], [t('k.field'), fmtI(s.field.length) + ' · ' + t('k.fieldSub', fmtI(s.fieldOld.length), CONFIG.notSentDays)],
      [t('k.toLab'), s.toLab != null ? fmtI(s.toLab) + ' ' + t('u.d') + ' · ' + t('k.toLabSub') : '–']];
    R.holeT = { title: t('rep.tHoles'), cols: [C(t('col.hole')), C(t('col.samples'), 'int'), C(t('col.from'), 'n1'), C(t('col.to'), 'n1'), C(t('st.field'), 'int'), C(t('st.transit'), 'int'), C(t('st.lab'), 'int'), C(t('st.tested'), 'int'), C(t('col.pTested') + ', %', 'int'), C(t('col.nTests'), 'int'), C(t('col.logged')), C(t('col.last'))],
      rows: holes.map((h) => [h.id, h.n, h.from, h.to, h.cnt.field, h.cnt.transit, h.cnt.lab, h.cnt.tested, pctI(h.nTested, h.n), h.nRes, h.first, h.last]) };
    R.testT = { title: t('rep.tTests'), cols: [C(t('col.test')), C(t('col.n'), 'int'), C(t('col.rows'), 'int'), C(t('col.holes'), 'int'), C(t('col.period')), C(t('col.value')), C(t('col.med'), 'n2'), C(t('col.min'), 'n2'), C(t('col.max'), 'n2')],
      rows: testStats(ss).map((x) => [t('tst.' + x.k) + ' (' + t('tsy.' + x.k) + ')', x.n, x.r, x.holes, (x.first || '') + ' – ' + (x.last || ''), t('tv.' + x.k), x.med, x.min, x.max]) };
    R.sampT = { title: t('rep.tSamples'), cols: [C(t('col.id')), C(t('col.hole')), C(t('col.from'), 'n2'), C(t('col.to'), 'n2'), C(t('col.thk'), 'n2'), C(t('col.lith')), C(t('col.cond')), C(t('col.zone')), C(t('col.unit')), C(t('col.str')), C(t('col.wth')), C(t('col.cooler')),
      C(t('col.logged')), C(t('col.sent')), C(t('col.recv')), C(t('col.labCode')), C(t('col.firstTest')), C(t('col.stage')), C(t('col.tests'))].concat(testCols()),
      rows: ss.map((x) => [x.id, x.hole, x.from, x.to, x.thk, x.lith, x.cond, x.zone, x.unit, x.str, x.wth, x.cooler, x.date, x.sent ? x.sent.date : null, x.recvDate, x.insp ? x.insp.lab : null, x.testFirst, t('st.' + x.stage), x.testKeys.map((k) => t('ts.' + k)).join(', ')].concat(TESTS.map((T) => tMean(x, T.k)))) };
    if (ADMIN) { const dq = []; runChecks(ss).forEach((c) => c.rows.forEach((x) => dq.push([t('sev.' + c.sev), t('dq.' + c.id), x.s ? x.s.id : x.id, x.s ? x.s.hole : x.hole, String(x.val)]))); R.dqT = { title: t('rep.tDq'), cols: [C('Severity'), C('Check'), C(t('col.id')), C(t('col.hole')), C(t('col.value'))], rows: dq }; }
    return R;
  }
  const cellTxt = (v, c) => v == null || v === '' ? '–' : c && c.k === 'int' ? fmtI(v) : c && c.k === 'n1' ? fmt(v, 1) : c && c.k === 'n2' ? fmt(v, 2) : c && c.k === 'n0' ? fmt(v, 0) : String(v);
  function repSvgs(R) {
    const W = 1100, out = {};
    if (!R.ss.length) return out;
    out.funnel = funnelChart(R.ss, { W, exp: true, title: t('rep.cFunnel'), sub: R.period });
    out.holes = holesChart(R.holes, { W, exp: true, title: t('rep.cHoles') });
    const tr = testRows(R.ss); if (tr.length) out.tests = hbarChart(tr, { W, exp: true, title: t('rep.cTests'), color: BAR_C });
    out.flow = flowChart(R.ss, { W, H: 360, exp: true, title: t('rep.cFlow') });
    return out;
  }
  async function repImages(R) { const sv = repSvgs(R), out = {}; for (const k of Object.keys(sv)) out[k] = await svgPng(sv[k], 2); return out; }
  function posterSvg(R) {
    const W = 1100, sv = repSvgs(R), parts = [sv.funnel, sv.holes, sv.tests, sv.flow].filter(Boolean);
    const hd = 150, H = hd + parts.reduce((a, p) => a + (+p.getAttribute('height')) + 14, 0) + 30;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); S('rect', { x: 0, y: 0, width: W, height: 6, fill: '#2e8540' }, svg);
    tx(svg, 24, 42, t('rep.title'), { 'font-size': 22, 'font-weight': 700, fill: '#0c2839' });
    tx(svg, 24, 66, R.period + ' · RegaPro · ' + t('crumb'), { 'font-size': 12.5 });
    const boxes = [[t('k.samples'), fmtI(R.s.n)], [t('k.recv'), fmtI(R.s.recv) + ' · ' + pctI(R.s.recv, R.s.n) + '%'], [t('k.tested'), fmtI(R.s.tested) + ' · ' + pctI(R.s.tested, R.s.n) + '%'], [t('k.waiting'), fmtI(R.s.lab.length)], [t('k.toLab'), R.s.toLab != null ? fmtI(R.s.toLab) + ' ' + t('u.d') : '–']], bw = (W - 48 - 4 * 12) / 5;
    boxes.forEach((b, i) => { const x = 24 + i * (bw + 12); S('rect', { x, y: 84, width: bw, height: 52, rx: 8, fill: '#f3f6f8' }, svg); tx(svg, x + 12, 104, b[0], { 'font-size': 11 }); tx(svg, x + 12, 126, b[1], { 'font-size': 15, 'font-weight': 700, fill: '#191919' }); });
    let y = hd;
    parts.forEach((p) => { const h = +p.getAttribute('height'); const n = S('svg', { x: 0, y, width: W, height: h, viewBox: p.getAttribute('viewBox') }, svg); [...p.childNodes].forEach((c) => n.appendChild(c)); y += h + 14; });
    tx(svg, W - 24, H - 12, R.date, { 'text-anchor': 'end', 'font-size': 10 });
    return svg;
  }
  const PDF_MAX = 400;
  async function repPdf(R, IM) {
    await loadLib('jspdf'); await loadLib('autotable');
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    await pdfFonts(doc);
    const PW = 297, PH = 210, MG = 12, NAVY = [12, 40, 57], GRAYc = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
    const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
    const img = (im, x, y, wmax, hmax) => { let w = wmax, h = w * im.h / im.w; if (h > hmax) { h = hmax; w = h * im.w / im.h; } doc.addImage(im.dataUrl, 'PNG', x + (wmax - w) / 2, y, w, h, undefined, 'FAST'); return h; };
    const kv = (rows, x, y, w) => { doc.autoTable({ startY: y, body: rows, margin: { left: x }, tableWidth: w, theme: 'grid', styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.12, textColor: INK }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [243, 246, 248], cellWidth: 46 } } }); return doc.lastAutoTable.finalY; };
    font('bold', 16, NAVY); doc.text(t('rep.title'), MG, 16);
    font('normal', 9, GRAYc); doc.text(R.period + '  ·  RegaPro · ' + t('crumb'), MG, 22);
    const yA = kv(R.info, MG, 27, 100), yB = kv(R.sum, MG + 106, 27, PW - 2 * MG - 106);
    let y = Math.max(yA, yB) + 4;
    if (IM.funnel) img(IM.funnel, MG, y, PW - 2 * MG, PH - y - 12);
    if (IM.holes) { doc.addPage(); img(IM.holes, MG, 12, PW - 2 * MG, PH - 26); }
    if (IM.tests || IM.flow) { doc.addPage(); y = 12; if (IM.tests) y += img(IM.tests, MG, y, PW - 2 * MG, 80) + 6; if (IM.flow) img(IM.flow, MG, y, PW - 2 * MG, PH - y - 12); }
    const table = (tb, maxRows, opt) => {
      if (!tb || !tb.rows.length) return;
      doc.addPage(); font('bold', 12, NAVY); doc.text(tb.title, MG, 15);
      const rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows, cols = opt && opt.cols ? opt.cols : tb.cols.map((c, i) => i);
      doc.autoTable({ startY: 19, head: [cols.map((i) => tb.cols[i].t)], body: rows.map((r) => cols.map((i) => cellTxt(r[i], tb.cols[i]))), margin: { left: MG, right: MG, top: 14, bottom: 14 }, theme: 'grid',
        styles: { font: 'Inter', fontSize: opt && opt.fs || 7.6, cellPadding: 1.1, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak', valign: 'top' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] },
        columnStyles: Object.fromEntries(cols.map((ci, i) => [i, { halign: tb.cols[ci].k ? 'right' : 'left' }])) });
      if (rows.length < tb.rows.length) { font('normal', 8.5, GRAYc); doc.text(t('rep.more', fmtI(tb.rows.length)), MG, doc.lastAutoTable.finalY + 5); }
    };
    table(R.holeT); table(R.testT);
    // Дээжийн хүснэгт: гол багана + туршилтын утга
    table(R.sampT, PDF_MAX, { cols: [0, 2, 3, 5, 6, 12, 13, 14, 17].concat(TESTS.map((x, i) => 19 + i)), fs: 6.6 });
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); font('normal', 7.5, GRAYc); doc.text(t('rep.title') + ' · ' + R.period + ' · ' + i + ' / ' + n, PW - MG, PH - 6, { align: 'right' }); }
    saveBlob(doc.output('blob'), R.file + '.pdf');
  }
  async function repDocx(R, IM) {
    await loadLib('docx');
    const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, PageOrientation, ShadingType, Footer, PageNumber, TableLayoutType, BorderStyle } = window.docx;
    const FONT = 'Arial', tw = (mm) => Math.round(mm * 56.6929), CWmm = 297 - 30, CW = tw(CWmm), PX = (mm) => Math.round(mm * 96 / 25.4);
    const run = (text, o) => { o = o || {}; return new TextRun({ text: String(text == null ? '' : text), bold: o.b, size: o.size || 18, color: o.color, font: FONT }); };
    const para = (children, o) => { o = o || {}; return new Paragraph({ children, alignment: o.align, spacing: o.spacing || { after: 60 }, keepNext: o.keepNext, pageBreakBefore: o.pb }); };
    const thin = { style: BorderStyle.SINGLE, size: 4, color: 'D5DCE3' };
    const tcell = (txt, o) => new TableCell({ width: { size: o.w, type: WidthType.DXA }, shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined, margins: { top: 30, bottom: 30, left: 60, right: 60 },
      borders: { top: thin, bottom: thin, left: thin, right: thin }, children: [new Paragraph({ alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [run(txt, { b: o.b, size: o.size || 15, color: o.color })] })] });
    const table = (tb, cols, wts, maxRows) => {
      cols = cols || tb.cols.map((c, i) => i);
      const ws0 = wts || cols.map(() => 1), tot = ws0.reduce((a, b) => a + b, 0), ws = ws0.map((w) => Math.round(CW * w / tot));
      const rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED,
        rows: [new TableRow({ tableHeader: true, children: cols.map((ci, i) => tcell(tb.cols[ci].t, { b: true, fill: '0C2839', color: 'FFFFFF', w: ws[i], right: !!tb.cols[ci].k, size: 14 })) })]
          .concat(rows.map((r, ri) => new TableRow({ cantSplit: true, children: cols.map((ci, i) => tcell(cellTxt(r[ci], tb.cols[ci]), { w: ws[i], right: !!tb.cols[ci].k, fill: ri % 2 ? 'F8FAFB' : undefined, size: 14 })) }))) });
    };
    const kvT = (rows) => { const iw = [Math.round(CW * 0.28), Math.round(CW * 0.72)]; return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: iw, layout: TableLayoutType.FIXED, rows: rows.map((p) => new TableRow({ children: [tcell(p[0], { b: true, w: iw[0], fill: 'F3F6F8', size: 17 }), tcell(p[1], { w: iw[1], size: 17 })] })) }); };
    const image = (im, wmm, hmax) => { let w = wmm, h = w * im.h / im.w; if (hmax && h > hmax) { h = hmax; w = h * im.w / im.h; } return new ImageRun({ type: 'png', data: im.data, transformation: { width: PX(w), height: PX(h) } }); };
    const H = (txt, pb) => para([run(txt, { b: true, size: 26, color: '0C2839' })], { spacing: { before: 200, after: 100 }, keepNext: true, pb });
    const kids = [para([run(t('rep.title'), { b: true, size: 34, color: '0C2839' })]), para([run(R.period + ' · RegaPro · ' + t('crumb'), { size: 17, color: '5B6670' })], { spacing: { after: 120 } }), kvT(R.info), H(t('rep.sum')), kvT(R.sum)];
    if (IM.funnel) kids.push(para([image(IM.funnel, CWmm, 90)], { pb: true }));
    if (IM.holes) kids.push(para([image(IM.holes, CWmm, 165)], { pb: true }));
    if (IM.tests) kids.push(para([image(IM.tests, CWmm, 80)], { pb: true }));
    if (IM.flow) kids.push(para([image(IM.flow, CWmm, 90)]));
    kids.push(H(R.holeT.title, true), table(R.holeT, null, [12, 6, 6, 6, 6, 6, 6, 6, 6, 6, 9, 9]));
    kids.push(H(R.testT.title, true), table(R.testT, null, [18, 6, 6, 6, 14, 10, 7, 7, 7]));
    const sc = [0, 2, 3, 5, 6, 12, 14, 17].concat(TESTS.map((x, i) => 19 + i));
    kids.push(H(R.sampT.title, true), table(R.sampT, sc, [14, 5, 5, 5, 9, 8, 8, 7].concat(TESTS.map(() => 4.5)), PDF_MAX));
    if (R.sampT.rows.length > PDF_MAX) kids.push(para([run(t('rep.more', fmtI(R.sampT.rows.length)), { size: 16, color: '5B6670' })]));
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(t('rep.title') + ' · ' + R.period + ' · ', { size: 15, color: '5B6670' }), new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 15, color: '5B6670', font: FONT })] })] });
    const doc = new Document({ creator: 'RegaPro', title: t('rep.title'), styles: { default: { document: { run: { font: FONT, size: 18 } } } },
      sections: [{ properties: { page: { size: { width: tw(210), height: tw(297), orientation: PageOrientation.LANDSCAPE }, margin: { top: tw(14), bottom: tw(14), left: tw(15), right: tw(15) } } }, footers: { default: footer }, children: kids }] });
    saveBlob(await Packer.toBlob(doc), R.file + '.docx');
  }
  async function repXlsx(R, IM) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839', FMT = { int: '#,##0', n0: '0', n1: '0.0', n2: '0.00' };
    const sheet = (title, tb, widths) => {
      const ws = wb.addWorksheet(title.slice(0, 31).replace(/[[\]:*?/\\]/g, ' '), { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] });
      ws.columns = tb.cols.map((c, i) => ({ header: c.t, width: (widths && widths[i]) || Math.max(10, Math.min(40, c.t.length + 4)), style: c.k ? { numFmt: FMT[c.k] } : {} }));
      ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true }; });
      ws.getRow(1).height = 32;
      tb.rows.forEach((r) => ws.addRow(r.map((v) => (v == null || v === '' ? null : v))));
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: tb.cols.length } };
      return ws;
    };
    const ws0 = wb.addWorksheet(t('rep.xMain'));
    ws0.getColumn(1).width = 30; ws0.getColumn(2).width = 80;
    ws0.getCell('A1').value = t('rep.title'); ws0.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    ws0.getCell('A2').value = R.period + ' · RegaPro · ' + t('crumb'); ws0.getCell('A2').font = { color: { argb: 'FF5B6670' } };
    R.info.concat([['', '']], R.sum).forEach((p, i) => { const r = ws0.getRow(4 + i); if (!p[0]) return; r.getCell(1).value = p[0]; r.getCell(1).font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6F8' } }; r.getCell(2).value = p[1]; r.getCell(2).alignment = { wrapText: true }; });
    let row = 4 + R.info.length + 1 + R.sum.length + 2;
    ['funnel', 'holes', 'tests', 'flow'].forEach((k) => { const im = IM[k]; if (!im) return; const w = 1000, h = Math.round(w * im.h / im.w); ws0.addImage(wb.addImage({ base64: im.dataUrl, extension: 'png' }), { tl: { col: 0, row }, ext: { width: w, height: h } }); row += Math.ceil(h / 20) + 2; });
    sheet(t('rep.tSamples'), R.sampT, [22, 14, 9, 9, 8, 10, 18, 8, 8, 9, 10, 12, 12, 12, 12, 12, 12, 12, 22].concat(TESTS.map(() => 10)));
    sheet(t('rep.tHoles'), R.holeT, [16, 9, 9, 9, 9, 9, 9, 9, 10, 10, 12, 12]);
    sheet(t('rep.tTests'), R.testT, [32, 9, 9, 9, 24, 16, 10, 10, 10]);
    if (R.dqT) sheet(t('rep.tDq'), R.dqT, [12, 40, 22, 15, 60]);
    saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), R.file + '.xlsx');
  }
  function repCsv(R) {
    const esc = (v) => { if (v == null) return ''; const s = typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const tb = R.sampT, lines = [tb.cols.map((c) => esc(c.t)).join(',')].concat(tb.rows.map((r) => r.map(esc).join(',')));
    saveBlob(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), R.file + '.csv');
  }
  async function runExport() {
    const f = (document.querySelector('input[name=expFmt]:checked') || {}).value || 'pdf';
    const st = $('expStatus'); st.className = ''; st.innerHTML = '<span class="spin"></span> ' + t('exp.busy'); $('expGo').disabled = true;
    try {
      const R = buildReport();
      if (f === 'csv') repCsv(R);
      else if (f === 'svg' || f === 'png') {
        const p = posterSvg(R);
        if (f === 'svg') saveBlob(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(p)], { type: 'image/svg+xml' }), R.file + '.svg');
        else { const im = await svgPng(p, 2); saveBlob(await im.blob(), R.file + '.png'); }
      } else {
        const IM = await repImages(R);
        if (f === 'pdf') await repPdf(R, IM); else if (f === 'docx') await repDocx(R, IM); else await repXlsx(R, IM);
      }
      st.textContent = t('exp.done');
    } catch (e) { st.className = 'err'; st.textContent = t('exp.err', (e && e.message) || e); }
    finally { $('expGo').disabled = false; }
  }
  function openExport() {
    $('expScope').textContent = t('exp.scope', fmtDate(F.from), fmtDate(F.to), fmtI(FSAMP.length), fmtI(FHOLES.length));
    $('expStatus').textContent = ''; const d = $('expDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  // Нэг цооногийн дээжийн тайлан (A4 хэвтээ)
  async function holePdf(h, btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = t('exp.busy');
    try {
      await loadLib('jspdf'); await loadLib('autotable');
      const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
      await pdfFonts(doc);
      const PW = 297, PH = 210, MG = 12, NAVY = [12, 40, 57], GRAYc = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
      const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
      doc.setFillColor(46, 133, 64); doc.rect(0, 0, PW, 3, 'F');
      font('bold', 16, NAVY); doc.text(t('hr.title') + ' · ' + h.id, MG, 15);
      font('normal', 9, GRAYc); doc.text(t('h.sum', fmtI(h.n), fmt(h.from, 1), fmt(h.to, 1), fmtDate(h.first), fmtDate(h.last)) + ' · RegaPro · ' + t('crumb'), MG, 21);
      const info = STAGES.map((k) => [t('st.' + k), fmtI(h.cnt[k]) + ' · ' + pctI(h.cnt[k], h.n) + '%']).concat([[t('col.nTests'), fmtI(h.nRes)]], h.gaps.length ? [[t('dq.gap'), h.gaps.slice(0, 40).join(', ') + (h.gaps.length > 40 ? '…' : '')]] : []);
      doc.autoTable({ startY: 25, body: info, margin: { left: MG }, tableWidth: 110, theme: 'grid', styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.12, textColor: INK }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [243, 246, 248], cellWidth: 40 } } });
      const tr = testRows(h.ss);
      if (tr.length) { const im = await svgPng(hbarChart(tr, { W: 700, exp: true, title: t('c.tests'), color: BAR_C }), 2); const w = PW - 2 * MG - 118, hh = Math.min(70, w * im.h / im.w); doc.addImage(im.dataUrl, 'PNG', MG + 118, 25, hh * im.w / im.h, hh, undefined, 'FAST'); }
      let y = Math.max(doc.lastAutoTable.finalY, 25 + 50) + 4;
      const ds = await svgPng(depthStrip(h, { W: 1200, exp: true, title: t('c.depth') }), 2); const dh = (PW - 2 * MG) * ds.h / ds.w; doc.addImage(ds.dataUrl, 'PNG', MG, y, PW - 2 * MG, dh, undefined, 'FAST'); y += dh + 3;
      doc.autoTable({ startY: y, head: [[t('col.id'), t('col.from'), t('col.to'), t('col.lith'), t('col.cond'), t('col.logged'), t('col.recv'), t('col.stage')].concat(TESTS.map((T) => t('ts.' + T.k)))],
        body: h.ss.map((s) => [s.id, fmt(s.from, 2), fmt(s.to, 2), s.lith || '', s.cond || '', s.date || '', s.recvDate || '', t('st.' + s.stage)].concat(TESTS.map((T) => { const v = tMean(s, T.k); return v == null ? '' : fmt(v, T.d); }))),
        margin: { left: MG, right: MG, top: 12, bottom: 12 }, theme: 'grid', styles: { font: 'Inter', fontSize: 6.8, cellPadding: 0.9, textColor: INK, lineColor: LINE, lineWidth: 0.1, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] },
        columnStyles: Object.assign({ 0: { cellWidth: 30 }, 1: { halign: 'right' }, 2: { halign: 'right' } }, Object.fromEntries(TESTS.map((T, i) => [8 + i, { halign: 'right' }]))),
        didParseCell: (d) => { if (d.section === 'body' && d.column.index === 7) { const st = h.ss[d.row.index].stage; d.cell.styles.textColor = st === 'tested' ? [30, 94, 44] : st === 'lab' ? [21, 84, 160] : st === 'transit' ? [138, 90, 0] : [91, 102, 112]; d.cell.styles.fontStyle = 'bold'; } } });
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) { doc.setPage(i); font('normal', 7.5, GRAYc); doc.text(t('hr.made', nowUb()) + (USER ? ' · ' + USER : ''), MG, PH - 6); doc.text(h.id + ' · ' + i + ' / ' + n, PW - MG, PH - 6, { align: 'right' }); }
      saveBlob(doc.output('blob'), 'ETT-Geotech_samples_' + h.id + '.pdf');
      btn.textContent = t('exp.done'); setTimeout(() => { btn.textContent = old; btn.disabled = false; }, 1600);
    } catch (e) { btn.textContent = t('exp.err', (e && e.message) || e); btn.disabled = false; setTimeout(() => { btn.textContent = old; }, 4000); }
  }

  /* ---------------- Хэл, үйл явдал ---------------- */
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    if (USER) $('userBtn').textContent = USER + ' · ' + t('signout');
    const ts = $('sampTest'); if (ts) { const v = ts.value; ts.innerHTML = ''; el('option', { value: '' }, ts, t('s.anyTest')); TESTS.forEach((T) => el('option', { value: T.k }, ts, t('tsy.' + T.k) + ' — ' + t('tst.' + T.k))); el('option', { value: '-' }, ts, t('s.noTest')); ts.value = v; }
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => setTab(b.id.slice(2))));
    $('presets').addEventListener('click', (e) => { const b = e.target.closest('button[data-days]'); if (!b || !SAMPLES.length) return; setPreset(b.dataset.days); SS.page = 0; update(); });
    const onDate = () => { let a = $('dFrom').value, b = $('dTo').value; if (!a || !b) return; if (a > b) { const x = a; a = b; b = x; } F.from = a; F.to = b; F.preset = 'custom'; SS.page = 0; update(); };
    $('dFrom').addEventListener('change', onDate); $('dTo').addEventListener('change', onDate);
    $('clearAll').addEventListener('click', () => { F.exType.clear(); F.exStage.clear(); setPreset('all'); SS.page = 0; renderFilters(); update(); });
    let sq = null; $('sampSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { SS.q = e.target.value; SS.page = 0; SELS = null; if (TAB === 'samples') renderSamples(); }, 200); });
    $('sampTest').addEventListener('change', (e) => { SS.test = e.target.value; SS.page = 0; SELS = null; renderSamples(); });
    $('sampHoleX').addEventListener('click', () => { SS.hole = null; SS.page = 0; renderSamples(); });
    let hq = null; $('holeSearch').addEventListener('input', (e) => { clearTimeout(hq); hq = setTimeout(() => { SS.hq = e.target.value; if (TAB === 'holes') renderHoles(); }, 160); });
    $('refreshBtn').addEventListener('click', () => { if (API) loadData(true); });
    $('filterToggle').addEventListener('click', () => { const f = $('filters'); const o = !f.classList.contains('open'); f.classList.toggle('open', o); $('filterToggle').setAttribute('aria-expanded', String(o)); });
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); ISSUE_CACHE = null; if (SAMPLES.length) { renderFilters(); update(); } }));
    $('expBtn').addEventListener('click', openExport); $('expBtnTop').addEventListener('click', openExport);
    $('expClose').addEventListener('click', () => $('expDlg').close()); $('expCancel').addEventListener('click', () => $('expDlg').close()); $('expGo').addEventListener('click', runExport);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== TAB) setTab(h, true); });
    if (window.ResizeObserver) { let rt = null, lw = 0; new ResizeObserver(() => { const w = $('main').clientWidth; if (Math.abs(w - lw) < 4) return; lw = w; clearTimeout(rt); rt = setTimeout(renderTab, 140); }).observe($('main')); }
    setInterval(() => { if (!document.hidden && API && SAMPLES.length) loadData(true); }, CONFIG.refreshMin * 60e3);
  }

  /* ---------------- Эхлэл ---------------- */
  function boot() {
    applyI18n(); wire();
    const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h, true);
    if (window.SL_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.SL_FIXTURE;
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      if (fx.now) Date.now = () => fx.now;
      ingest(fx.src); setPreset(fx.preset || 'all'); $('loading').style.display = 'none'; renderFilters(); update(); setAdmin(fx.admin !== false); deepGo();
      return;
    }
    if (typeof window.require !== 'function') { showError(t('err.lib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data)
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
  window.SL = { boot, _state: F, _dbg: () => ({ SAMPLES, BYID, TRIPS, DQ }) };
})();
