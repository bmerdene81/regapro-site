/* =====================================================================
   RegaPro · ETT Geotech — Дээжийн бүртгэл (дээжлэлтийн төлөвлөгөө)
   Өгөгдөл:
     • Цооногийн хөтөлбөр — Aug_2026, july_2026_Phase2, GT_planned (цэгэн давхарга)
     • Дээжлэлтийн төлөвлөгөөний PDF — "Strater" хавтас (цооногийн нэрээр)
     • Өдөр тутмын мэдээ — өрөмдсөн гүн, метр
     • Чулуулгийн дээжлэлт — авсан дээж, гүн
   Хуудас өгөгдөл хадгалахгүй; бүгд нэвтэрсэн хэрэглэгчийн эрхээр уншигдана.
   ===================================================================== */
(function () {
  'use strict';

  const SVC = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    programs: [
      { id: 'aug26', url: SVC + 'Aug_2026/FeatureServer/0', fields: 'Label,PLANNED_DE,Final_Dept,BH_status,GT_status,ElevM,AZI,DIP' },
      { id: 'ph2', url: SVC + 'july_2026_Phase2/FeatureServer/0', fields: 'Label,Final_Dept,Phase,GT_status,ElevM' },
      { id: 'gt', url: SVC + 'GT_planned/FeatureServer/0', fields: 'Label,Planned_Depth,Completed_Depth,GT_status,Elevation' }
    ],
    overlays: [
      { id: 'area', url: SVC + 'Project_area/FeatureServer/0', color: [242, 209, 107], width: 2, style: 'solid', where: "Type IS NULL OR Type <> 'SEC LINES'" },   // «SEC LINES» шугамуудыг харуулахгүй
      { id: 'lic', url: SVC + 'License/FeatureServer/0', color: [255, 255, 255], width: 1.6, style: 'dash' },
      { id: 'fault', url: SVC + 'Faults/FeatureServer/0', color: [255, 90, 90], width: 1.4, style: 'short-dash' }
    ],
    planFolder: 'e9428a8984a0468b9f5137894b7521c5',
    logTitle: 'ETT_log_data',   // лог багануудын өгөгдөл (Excel) — байгууллагын хаалттай файл
    geoTitle: 'ETT_geophys_data',   // геофизикийн каротаж (Excel) — мөн хаалттай, нэрээр нь хайна
    dailyUrl: SVC + 'survey123_de52e203fb8f4910a02c81194d7b2607/FeatureServer/0',
    rockSvc: SVC + 'service_e2a62e28a59f48c0a380402e682d994d/FeatureServer',
    imageryTiles: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    tzOffsetH: 8,
    refreshMin: 15
  };
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Дээжийн бүртгэл · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Дээжийн бүртгэл',
      asof: '{0} цооног · {1} төлөвлөгөө · сүүлд шинэчилсэн төлөвлөгөө {2}', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      'tab.overview': 'Тойм', 'tab.holes': 'Цооногийн бүртгэл', 'tab.plan': 'Дээжийн лог ба интервал', 'tab.dq': 'Өгөгдлийн чанар',
      filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', 'f.status': 'Төлөв', 'f.program': 'Хөтөлбөр', 'f.group': 'Бүлэг', 'f.plan': 'Төлөвлөгөө (PDF)',
      'f.hasPdf': 'Төлөвлөгөөтэй', 'f.noPdf': 'Төлөвлөгөөгүй', 'f.noGroup': 'Бүлэггүй',
      loading: 'Өгөгдөл ачаалж байна…', noData: 'Сонгосон шүүлтүүрт цооног алга.', unknown: 'Тодорхойгүй',
      'st.plan': 'Төлөвлөсөн', 'st.wo': 'Ажлын захиалга', 'st.drill': 'Өрөмдөж байна', 'st.done': 'Өрөмдлөг дууссан', 'st.lab': 'Лабораторид', 'st.rej': 'Цуцалсан', 'st.other': 'Бусад',
      'pg.aug26': '2026 · 8-р сар', 'pg.ph2': '2026 · 2-р үе', 'pg.gt': 'GT төлөвлөгөө', 'pg.none': 'Хөтөлбөрт ороогүй',
      'k.holes': 'Хөтөлбөрийн цооног', 'k.active': 'Ажил явагдаж буй: {0}', 'k.plans': 'Дээжлэлтийн төлөвлөгөө', 'k.plansSub': 'Ажил эхэлсэн ч төлөвлөгөөгүй: {0}',
      'k.drilled': 'Өрөмдсөн', 'k.drilledSub': 'Ажил эхэлсэн цооногийн төлөвлөсөн гүний {0}', 'k.samples': 'Авсан дээж', 'k.samplesSub': '{0} цооногт · сүүлд {1}',
      'k.lab': 'Лабораторид', 'k.labSub': 'Өрөмдлөг дууссан: {0}',
      'c.map': 'Цооногийн байршил', 'c.mapHint': 'Цэг дээр дарж төлөвлөгөөг нь нээнэ.', 'c.status': 'Төлөвөөр', 'c.program': 'Хөтөлбөр ба бүлгээр',
      'c.depth': 'Гүний гүйцэтгэл', 'c.depthSub': '· {0} цооног', 'c.depthHint': 'Төлөвлөсөн гүн, өдөр тутмын мэдээгээр өрөмдсөн гүн, хамгийн гүн авсан дээж. Ажил эхэлсэн цооногууд.',
      'c.recent': 'Сүүлд шинэчлэгдсэн төлөвлөгөө', 'c.attn': 'Анхаарах зүйлс', 'c.total': 'Нийт',
      'lg.planned': 'Төлөвлөсөн гүн', 'lg.drilled': 'Өрөмдсөн гүн', 'lg.sample': 'Хамгийн гүн дээж', 'lg.area': 'Төслийн талбай', 'lg.lic': 'Лиценз', 'lg.fault': 'Хагарал',
      'map.loading': 'Газрын зураг ачаалж байна…', 'map.err': 'Газрын зураг ачаалагдсангүй. Цооногийн жагсаалт, төлөвлөгөө хэвийн ажиллана.', 'map.noGeo': 'Байршилтай цооног алга.',
      'h.title': 'Цооногийн бүртгэл', 'h.hint': 'Мөр дээр дарж тухайн цооногийн дээжлэлтийн төлөвлөгөөг нээнэ.', 'h.search': 'Цооног хайх', 'h.count': '· {0} цооног',
      'col.hole': 'Цооног', 'col.program': 'Хөтөлбөр', 'col.group': 'Бүлэг', 'col.status': 'Төлөв', 'col.planned': 'Төлөвлөсөн гүн, м', 'col.drilled': 'Өрөмдсөн гүн, м',
      'col.pct': 'Гүйцэтгэл', 'col.samples': 'Дээж', 'col.crit': 'Гол анх.', 'col.sampled': 'Дээжилсэн интервал, м', 'col.plan': 'Төлөвлөгөө', 'col.issues': 'Асуудал',
      'col.last': 'Сүүлийн ажил', 'col.metres': 'Өрөмдсөн метр', 'col.days': 'Өрөмдсөн өдөр', 'col.first': 'Эхэлсэн', 'col.lastDrill': 'Сүүлд', 'col.deepest': 'Хамгийн гүн дээж, м',
      'col.updated': 'Шинэчилсэн', 'col.size': 'Хэмжээ', 'col.access': 'Хандалт', 'col.unit': 'Дээжлэлтийн хэсэг', 'col.count': 'Тоо', 'col.len': 'Нийт урт, м', 'col.range': 'Гүний хүрээ, м',
      'col.sev': 'Ач холбогдол', 'col.check': 'Шалгалт', 'col.detail': 'Дэлгэрэнгүй', 'col.item': 'Үзүүлэлт', 'col.value': 'Утга', 'col.share': 'Эзлэх хувь',
      open: 'Нээх', 'lg.withPlan': 'Төлөвлөгөөтэй', 'lg.noPlan': 'Төлөвлөгөөгүй', 'pf.all': 'Бүгд', 'pf.pdf': 'Төлөвлөгөөтэй', 'pf.active': 'Ажил явагдаж буй',
      'pv.filtered': 'Шүүлтүүр идэвхтэй: {0} / {1} цооног', 'pv.open': 'Шинэ цонхонд ↗', 'pv.dl': 'PDF татах', 'pv.pick': 'Зүүн талаас цооног сонгоно уу.', 'pv.none': 'Энэ цооногт дээжлэлтийн төлөвлөгөө (PDF) байршуулаагүй байна.',
      'pv.loading': 'Төлөвлөгөө ачаалж байна… {0}', 'pv.err': 'Төлөвлөгөө ачаалагдсангүй: {0}', 'pv.meta': '{0} · {1} хуудас · шинэчилсэн {2}', 'pv.metaNoPages': '{0} · шинэчилсэн {1}',
      'i.program': 'Хөтөлбөр', 'i.group': 'Бүлэг', 'i.planned': 'Төлөвлөсөн гүн', 'i.drilled': 'Өрөмдсөн гүн', 'i.pct': 'Гүйцэтгэл', 'i.elev': 'Өндөр', 'i.azdip': 'Азимут / налуу', 'i.coord': 'Солбицол',
      'i.drill': 'Өрөмдлөг', 'i.first': 'Эхэлсэн', 'i.last': 'Сүүлийн мэдээ', 'i.days': 'Өрөмдсөн өдөр', 'i.metres': 'Өрөмдсөн метр (нийлбэр)', 'i.noDrill': 'Өдөр тутмын мэдээнд бүртгэгдээгүй.',
      'i.samp': 'Дээжлэлт', 'i.samples': 'Авсан дээж', 'i.crit': 'Гол анхаарах', 'i.range': 'Дээжилсэн интервал', 'i.lastS': 'Сүүлийн дээжлэлт', 'i.noSamp': 'Дээж бүртгэгдээгүй.',
      'i.col': 'Цооногийн багана', 'i.plan': 'Төлөвлөгөө (PDF)', 'i.updated': 'Шинэчилсэн', 'i.size': 'Хэмжээ', 'i.pages': 'Хуудас', 'i.access': 'Хандалт',
      'i.public': 'Холбоосоор хэн ч нээнэ', 'i.private': 'Зөвхөн эрхтэй хэрэглэгч', 'i.org': 'Байгууллага дотор', 'i.issues': 'Анхаарах', 'i.noIssues': 'Асуудал илрээгүй.',
      'i.sources': 'Давхаргууд', 'i.rock': 'Чулуулгийн дээжлэлтэд харах →',
      'u.m': 'м', 'u.pcs': 'ш', 'u.mb': 'МБ', 'u.kb': 'КБ',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Асуудал илрээгүй', 'sev.critical': 'Ноцтой', 'sev.serious': 'Чухал', 'sev.warning': 'Анхааруулга', 'sev.info': 'Мэдээлэл',
      'dq.noPlanActive': 'Ажил эхэлсэн ч дээжлэлтийн төлөвлөгөөгүй', 'dq.noPlanActive.w': 'Төлөв нь ажлын захиалга, өрөмдлөг эсвэл лабораторийн шатанд байгаа ч PDF төлөвлөгөө байршуулаагүй.',
      'dq.sampleBeyond': 'Дээжийн гүн өрөмдсөн гүнээс их', 'dq.sampleBeyond.w': 'Хамгийн гүн дээж өдөр тутмын мэдээний өрөмдсөн гүнээс 1 м-ээс илүү гүн байна — аль нэг бүртгэл буруу.',
      'dq.statusLag': 'Төлөв хоцорсон', 'dq.statusLag.w': 'Өрөмдлөгийн мэдээ эсвэл дээж бүртгэгдсэн ч хөтөлбөрт «Төлөвлөсөн» эсвэл «Ажлын захиалга» хэвээр байна.',
      'dq.labNoSamples': 'Өрөмдлөг дууссан ч дээж бүртгэгдээгүй', 'dq.labNoSamples.w': 'Төлөв «Өрөмдлөг дууссан» эсвэл «Лабораторид» боловч чулуулгийн дээж нэг ч бүртгэгдээгүй.',
      'dq.deeper': 'Төлөвлөснөөс гүн өрөмдсөн', 'dq.deeper.w': 'Өрөмдсөн гүн төлөвлөсөн гүнээс 5%-иас илүү их.',
      'dq.notInProgram': 'Хөтөлбөрт ороогүй цооног', 'dq.notInProgram.w': 'Өрөмдлөгийн мэдээ эсвэл дээж байгаа ч хөтөлбөрийн жагсаалтад алга.',
      'dq.orphanPdf': 'Хөтөлбөрт байхгүй цооногийн төлөвлөгөө', 'dq.orphanPdf.w': 'PDF-ийн нэр хөтөлбөрийн аль ч цооногтой таарахгүй байна.',
      'dq.dupPdf': 'Нэг цооногт хэд хэдэн төлөвлөгөө', 'dq.dupPdf.w': 'Ижил нэртэй PDF хэд хэд байна — хамгийн сүүлийнхийг харуулж байна.',
      'dq.statusConflict': 'Давхаргуудад төлөв зөрсөн', 'dq.statusConflict.w': 'Нэг цооног хэд хэдэн хөтөлбөрийн давхаргад өөр өөр төлөвтэй.',
      'dq.publicPdf': 'Төлөвлөгөө нийтэд нээлттэй', 'dq.publicPdf.w': 'PDF холбоосыг мэдсэн хэн бүхэн нэвтрэхгүйгээр нээж чадна. Энэ хуудас хаалттай PDF-ийг ч харуулдаг.',
      'dq.noPlan': 'Төлөвлөгөө хараахан байхгүй', 'dq.noPlan.w': 'Төлөвлөсөн шатны цооног — ажил эхлэхээс өмнө PDF төлөвлөгөө хэрэгтэй.',
      'dq.noDepth': 'Төлөвлөсөн гүн бичигдээгүй', 'dq.noDepth.w': 'Хөтөлбөрийн давхаргад төлөвлөсөн гүн хоосон.',
      'm.drilledVs': 'Өрөмдсөн {0} м · дээж {1} м', 'm.status': 'Төлөв: {0}', 'm.deeper': '{0} м / төлөвлөсөн {1} м', 'm.dup': '{0} файл', 'm.conflict': '{0}',
      'm.activity': 'Өрөмдсөн {0} м · дээж {1}',
      'exp.btn': 'Тайлан татах', 'exp.title': 'Тайлан татах', 'exp.format': 'Формат', 'exp.pdf': 'Хэвлэх, илгээхэд', 'exp.docx': 'Засварлаж болно (.docx)', 'exp.xlsx': 'Хүснэгт, тооцоолол (.xlsx)', 'exp.csv': 'Цооногийн бүртгэл (.csv)',
      'exp.sections': 'Хэсгүүд', 'exp.lang': 'Тайлангийн хэл', 'exp.scopeL': 'Хамрах хүрээ', 'exp.go': 'Татах', cancel: 'Болих',
      'exp.scAll': 'Шүүлтүүрийн бүх цооног ({0})', 'exp.scHole': 'Зөвхөн {0}', 'exp.scope': 'Цооног: {0}',
      'exp.working': 'Тайлан бэлтгэж байна…', 'exp.err': 'Тайлан үүсгэж чадсангүй: {0}', 'exp.done': 'Татаж авлаа ✓', 'exp.pick': 'Дор хаяж нэг хэсэг сонгоно уу.',
      'exp.s.summary': 'Хураангуй', 'exp.s.register': 'Цооногийн бүртгэл', 'exp.s.progress': 'Гүний гүйцэтгэл', 'exp.s.details': 'Цооног тус бүрийн дэлгэрэнгүй',
      'exp.s.samples': 'Дээжлэлтийн хэсгээр', 'exp.s.plans': 'Төлөвлөгөөний жагсаалт', 'exp.s.dq': 'Өгөгдлийн чанар',
      'exp.rep': 'Дээжийн бүртгэлийн тайлан', 'exp.made': 'Үүсгэсэн: {0}', 'exp.scopeInfo': 'Хамрах хүрээ', 'exp.holesInfo': 'Цооног', 'exp.filtersInfo': 'Шүүлтүүр', 'exp.noFilter': 'Шүүлтүүргүй',
      'exp.page': '{0} / {1}', 'exp.footer': 'RegaPro · ЭТТ Далд Уурхайн Геотехникийн Судалгаа · Дээжийн бүртгэл', 'exp.summarySheet': 'Хураангуй', 'exp.records': 'Цооног', 'exp.charts': 'График',
      'exp.statusT': 'Төлөвөөр', 'exp.progT': 'Хөтөлбөр ба бүлгээр', 'exp.unitT': 'Дээжлэлтийн хэсгээр', 'exp.nothing': 'Мэдээлэл алга.',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}', 'err.part': 'Зарим өгөгдөл ачаалагдсангүй ({0}). Бусад нь хэвийн.',
      'lg.log': 'Лог', 'lg.pdf': 'PDF', 'pf.log': 'Логтой',
      'lg.loading': 'Лог өгөгдөл ачаалж байна…', 'lg.none': 'Лог өгөгдлийн файл хараахан холбогдоогүй байна. PDF төлөвлөгөөг харна уу.', 'lg.err': 'Лог өгөгдөл ачаалагдсангүй: {0}', 'lg.noHole': 'Энэ цооногт лог өгөгдөл алга.',
      'lg.zoomIn': 'Томруулах', 'lg.zoomOut': 'Жижигрүүлэх', 'lg.fit': 'Бүтнээр', 'lg.parts': 'Бүсээр', 'lg.leg': 'Тайлбар', 'lg.legLith': 'Литологи', 'lg.legZone': 'Бүс, давхарга', 'lg.legSym': 'Тэмдэглэгээ', 'lg.legGt': 'GT дээж (дугаар · литологи)', 'lg.legPlt': 'PLT цэг — A, D эвдрэлийн ачаалал, кН', 'lg.legSeam': 'Нүүрсний давхаргын нэр', 'lg.legNum': 'хийсэн / төлөвлөсөн', 'lg.nav': 'Цооногийн тойм', 'lg.navHint': 'Дарж эсвэл чирж тухайн гүн рүү шилжинэ',
      'lc.depth': 'Гүн', 'lc.depthS': 'м', 'lc.lith': 'Lith', 'lc.lithS': 'төл.', 'lc.zone': 'ZONE', 'lc.zoneS': 'бүс · давх.', 'lc.trig': 'Trigtek', 'lc.trigS': 'лог', 'lc.gt': 'GT дээж', 'lc.gtS': 'дугаар · lith',
      'lc.plt': 'PLT хийсэн', 'lc.pltS': 'A · D, кН', 'lc.pplt': 'PLT хийх', 'lc.ppltS': 'хийсэн / төл.', 'lc.pty': 'ТҮ дээж', 'lc.ptyS': 'авсан / төл.', 'lc.note': 'Тэмдэглэл',
      'lg.meta': 'ТҮ дээж {0} / {1} · PLT {2} / {3}', 'lg.metaNoPlan': 'Интервалын төлөвлөгөө алга · PLT {0} · GT дээж {1}', 'lg.drilled': 'өрөмдсөн {0} м',
      'lg.thk': 'Зузаан', 'lg.depthR': 'Гүн', 'lg.seam': 'Давхарга', 'lg.grain': 'Ширхэглэл', 'lg.taken': 'Авсан', 'lg.planned': 'Төлөвлөсөн', 'lg.done': 'Хийсэн',
      'lg.A': 'Тэнхлэгийн (A)', 'lg.D': 'Диаметрийн (D)', 'lg.is50': 'Is(50) ≈ {0} МПа', 'lg.fail': 'Эвдрэл', 'lg.wth': 'Өгөршил', 'lg.str': 'Бат бөх', 'lg.unit': 'Хэсэг', 'lg.calc': 'Is(50)-ийг диаметр, хэмжээгээр тооцоолсон (ойролцоо).',
      'lg.st.done': 'Бүрэн', 'lg.st.part': 'Дутуу', 'lg.st.miss': 'Хийгдээгүй', 'lg.st.cur': 'Өрөмдөж буй', 'lg.st.todo': 'Хүрээгүй', 'lg.st.na': 'Төлөвлөөгүй',
      'lg.shortTy': 'ТҮ −{0}', 'lg.shortPlt': 'PLT −{0}', 'lg.src.live': 'GT дээж: шууд бүртгэлээс', 'lg.src.xl': 'GT дээж: Strater хүснэгтээс', 'lg.status': 'Интервалын гүйцэтгэл', 'lg.drillLine': 'Өрөмдсөн гүн',
      'lg.geo': 'Геофизик', 'lg.geoS': 'ГФ', 'lg.trk': 'Замууд:', 'lg.wide': '⤢ Өргөн', 'lg.wideT': 'Мэдээллийн хэсгийг доош шилжүүлж, логийг өргөн харуулна', 'lg.trkT': 'Энэ замыг харуулах / нуух', 'lg.noGeo': 'Энэ цооногт геофизикийн өгөгдөл алга.', 'lg.geoLoad': 'Геофизикийн өгөгдөл ачаалж байна…', 'lg.geoErr': 'Геофизикийн өгөгдөл ачаалагдсангүй: {0}',
      'lg.wl': 'Усны түвшин', 'lg.company': 'Гүйцэтгэгч', 'lg.logDate': 'Каротажийн огноо',
      'lc.gamma': 'Гамма', 'lc.gammaU': 'API', 'lc.den': 'Нягт', 'lc.denU': 'г/см³', 'lc.res': 'Эсэргүүцэл', 'lc.resU': 'Ом·м',
      'lc.cal': 'Каверномер', 'lc.calU': 'мм', 'lc.son': 'Акустик', 'lc.sonU': 'мкс/м', 'lc.ac': 'Ан цав (AC)', 'lc.acU': 'налуу °', 'lc.dev': 'Хазайлт', 'lc.devU': '°',
      'lg.ssd': 'SSD', 'lg.lsd': 'LSD', 'lg.rsh': 'Гүехэн', 'lg.rdp': 'Гүн', 'lg.dip': 'Налуу', 'lg.az': 'Азимут', 'lg.tilt': 'Хазайлт', 'lg.pick': 'Ан цав',
      'i.loc': 'Цооногийн байршил', 'i.noLoc': 'Байршлын солбицол алга.', 'i.log': 'Дээжлэлтийн гүйцэтгэл', 'i.ty': 'ТҮ дээж', 'i.plt': 'PLT туршилт', 'i.ints': 'Интервал', 'i.intsV': '{0} бүрэн · {1} дутуу · {2} хийгдээгүй · {3} хүрээгүй',
      'i.logSrc': 'Эх файл', 'i.logUpd': 'Лог өгөгдөл шинэчилсэн', 'i.noLog': 'Лог өгөгдөл алга.', 'i.ofPlan': '{0} / {1}',
      'col.ty': 'ТҮ дээж', 'col.pltc': 'PLT',
      'dq.logMissing': 'Дээжлэлт хоцорсон интервал', 'dq.logMissing.w': 'Өрөмдлөг давж гарсан интервалд төлөвлөсөн ТҮ дээж эсвэл PLT туршилт дутуу байна.',
      'dq.logNoPlan': 'Логтой ч интервалын төлөвлөгөөгүй', 'dq.logNoPlan.w': 'Trigtek лог байгаа ч ТҮ дээж, PLT-ийн интервалын төлөвлөгөө алга.',
      'dq.logData': 'Лог өгөгдлийн алдаа', 'dq.logData.w': 'Эх Excel файлд интервал давхцсан, буруу (дуусах гүн эхлэхээсээ бага) эсвэл давхардсан мөр илэрсэн. Алдаатай мөрийг логт харуулаагүй.',
      'dq.logGtDiff': 'GT дээжийн тоо зөрсөн', 'dq.logGtDiff.w': 'Strater хүснэгт дэх GT дээжийн тоо шууд бүртгэлийнхээс 10%-иас илүү зөрүүтэй.',
      'm.logMissing': '{0} интервал · ТҮ −{1} · PLT −{2}', 'm.logGt': 'Strater {0} · шууд {1}', 'm.logNoPlan': 'Trigtek {0} интервал',
      'exp.s.log': 'Дээжлэлтийн гүйцэтгэл (лог)', 'exp.logT': 'Цооногоор', 'exp.logI': 'Интервалаар · {0}', 'exp.logImg': 'Лог · {0}',
      'col.from': 'Эхлэх, м', 'col.to': 'Дуусах, м', 'col.tyPlan': 'ТҮ төл.', 'col.tyDone': 'ТҮ авсан', 'col.pltPlan': 'PLT төл.', 'col.pltDone': 'PLT хийсэн', 'col.state': 'Төлөв', 'col.note': 'Тэмдэглэл', 'col.lith': 'Литологи', 'col.ints': 'Бүрэн интервал'
    },
    en: {
      docTitle: 'Sample log · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Sample log',
      asof: '{0} holes · {1} plans · latest plan update {2}', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      'tab.overview': 'Overview', 'tab.holes': 'Hole register', 'tab.plan': 'Sample log & intervals', 'tab.dq': 'Data quality',
      filters: 'Filters', clear: 'Clear', 'f.status': 'Status', 'f.program': 'Programme', 'f.group': 'Group', 'f.plan': 'Plan (PDF)',
      'f.hasPdf': 'With plan', 'f.noPdf': 'Without plan', 'f.noGroup': 'No group',
      loading: 'Loading data…', noData: 'No holes for the selected filters.', unknown: 'Unknown',
      'st.plan': 'Planned', 'st.wo': 'Work order', 'st.drill': 'Drilling', 'st.done': 'Drilling finished', 'st.lab': 'Lab testing', 'st.rej': 'Rejected', 'st.other': 'Other',
      'pg.aug26': '2026 · August', 'pg.ph2': '2026 · Phase 2', 'pg.gt': 'GT plan', 'pg.none': 'Not in a programme',
      'k.holes': 'Programme holes', 'k.active': 'Work under way: {0}', 'k.plans': 'Sampling plans', 'k.plansSub': 'Started without a plan: {0}',
      'k.drilled': 'Drilled', 'k.drilledSub': '{0} of planned depth on started holes', 'k.samples': 'Samples taken', 'k.samplesSub': 'in {0} holes · latest {1}',
      'k.lab': 'Lab testing', 'k.labSub': 'Drilling finished: {0}',
      'c.map': 'Hole locations', 'c.mapHint': 'Click a point to open its plan.', 'c.status': 'By status', 'c.program': 'By programme and group',
      'c.depth': 'Depth progress', 'c.depthSub': '· {0} holes', 'c.depthHint': 'Planned depth, depth drilled per daily reports and the deepest sample. Holes where work has started.',
      'c.recent': 'Recently updated plans', 'c.attn': 'Needs attention', 'c.total': 'Total',
      'lg.planned': 'Planned depth', 'lg.drilled': 'Drilled depth', 'lg.sample': 'Deepest sample', 'lg.area': 'Project area', 'lg.lic': 'Licence', 'lg.fault': 'Fault',
      'map.loading': 'Loading map…', 'map.err': 'The map did not load. The hole list and plans still work.', 'map.noGeo': 'No holes with a location.',
      'h.title': 'Hole register', 'h.hint': 'Click a row to open that hole’s sampling plan.', 'h.search': 'Search holes', 'h.count': '· {0} holes',
      'col.hole': 'Hole', 'col.program': 'Programme', 'col.group': 'Group', 'col.status': 'Status', 'col.planned': 'Planned depth, m', 'col.drilled': 'Drilled depth, m',
      'col.pct': 'Progress', 'col.samples': 'Samples', 'col.crit': 'Critical', 'col.sampled': 'Sampled interval, m', 'col.plan': 'Plan', 'col.issues': 'Issues',
      'col.last': 'Last activity', 'col.metres': 'Metres drilled', 'col.days': 'Drilling days', 'col.first': 'Started', 'col.lastDrill': 'Latest', 'col.deepest': 'Deepest sample, m',
      'col.updated': 'Updated', 'col.size': 'Size', 'col.access': 'Access', 'col.unit': 'Sampling unit', 'col.count': 'Count', 'col.len': 'Total length, m', 'col.range': 'Depth range, m',
      'col.sev': 'Severity', 'col.check': 'Check', 'col.detail': 'Detail', 'col.item': 'Item', 'col.value': 'Value', 'col.share': 'Share',
      open: 'Open', 'lg.withPlan': 'With plan', 'lg.noPlan': 'No plan', 'pf.all': 'All', 'pf.pdf': 'With plan', 'pf.active': 'Work under way',
      'pv.filtered': 'Filters on: {0} of {1} holes', 'pv.open': 'New window ↗', 'pv.dl': 'Download PDF', 'pv.pick': 'Pick a hole on the left.', 'pv.none': 'No sampling plan (PDF) has been uploaded for this hole.',
      'pv.loading': 'Loading the plan… {0}', 'pv.err': 'The plan did not load: {0}', 'pv.meta': '{0} · {1} pages · updated {2}', 'pv.metaNoPages': '{0} · updated {1}',
      'i.program': 'Programme', 'i.group': 'Group', 'i.planned': 'Planned depth', 'i.drilled': 'Drilled depth', 'i.pct': 'Progress', 'i.elev': 'Elevation', 'i.azdip': 'Azimuth / dip', 'i.coord': 'Coordinates',
      'i.drill': 'Drilling', 'i.first': 'Started', 'i.last': 'Latest report', 'i.days': 'Drilling days', 'i.metres': 'Metres drilled (sum)', 'i.noDrill': 'Not in the daily reports.',
      'i.samp': 'Sampling', 'i.samples': 'Samples taken', 'i.crit': 'Critical', 'i.range': 'Sampled interval', 'i.lastS': 'Latest sampling', 'i.noSamp': 'No samples logged.',
      'i.col': 'Hole column', 'i.plan': 'Plan (PDF)', 'i.updated': 'Updated', 'i.size': 'Size', 'i.pages': 'Pages', 'i.access': 'Access',
      'i.public': 'Anyone with the link', 'i.private': 'Signed-in users only', 'i.org': 'Organisation', 'i.issues': 'Needs attention', 'i.noIssues': 'No issues found.',
      'i.sources': 'Layers', 'i.rock': 'See in rock sampling →',
      'u.m': 'm', 'u.pcs': '', 'u.mb': 'MB', 'u.kb': 'KB',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found', 'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.noPlanActive': 'Work started without a sampling plan', 'dq.noPlanActive.w': 'Status is work order, drilling or lab, but no PDF plan has been uploaded.',
      'dq.sampleBeyond': 'Sample deeper than the drilled depth', 'dq.sampleBeyond.w': 'The deepest sample is more than 1 m below the depth drilled per the daily reports — one record is wrong.',
      'dq.statusLag': 'Status lagging', 'dq.statusLag.w': 'Drilling reports or samples exist but the programme still says Planned or Work order.',
      'dq.labNoSamples': 'Drilling finished but no samples logged', 'dq.labNoSamples.w': 'Status is Drilling finished or Lab testing but no rock samples are logged.',
      'dq.deeper': 'Drilled deeper than planned', 'dq.deeper.w': 'Drilled depth is more than 5% over the planned depth.',
      'dq.notInProgram': 'Hole not in a programme', 'dq.notInProgram.w': 'Drilling reports or samples exist but the hole is not in the programme list.',
      'dq.orphanPdf': 'Plan for a hole not in the programme', 'dq.orphanPdf.w': 'The PDF name does not match any programme hole.',
      'dq.dupPdf': 'Several plans for one hole', 'dq.dupPdf.w': 'There are several PDFs with the same name — the latest one is shown.',
      'dq.statusConflict': 'Status differs between layers', 'dq.statusConflict.w': 'The hole sits in several programme layers with different statuses.',
      'dq.publicPdf': 'Plan open to anyone', 'dq.publicPdf.w': 'Anyone with the PDF link can open it without signing in. This page also shows private PDFs.',
      'dq.noPlan': 'No plan yet', 'dq.noPlan.w': 'A planned hole — it needs a PDF plan before work starts.',
      'dq.noDepth': 'Planned depth missing', 'dq.noDepth.w': 'The planned depth is empty in the programme layer.',
      'm.drilledVs': 'Drilled {0} m · sample {1} m', 'm.status': 'Status: {0}', 'm.deeper': '{0} m / planned {1} m', 'm.dup': '{0} files', 'm.conflict': '{0}',
      'm.activity': 'Drilled {0} m · samples {1}',
      'exp.btn': 'Download report', 'exp.title': 'Download report', 'exp.format': 'Format', 'exp.pdf': 'To print or send', 'exp.docx': 'Editable (.docx)', 'exp.xlsx': 'Tables for analysis (.xlsx)', 'exp.csv': 'Hole register (.csv)',
      'exp.sections': 'Sections', 'exp.lang': 'Report language', 'exp.scopeL': 'Scope', 'exp.go': 'Download', cancel: 'Cancel',
      'exp.scAll': 'All filtered holes ({0})', 'exp.scHole': 'Only {0}', 'exp.scope': 'Holes: {0}',
      'exp.working': 'Preparing the report…', 'exp.err': 'Couldn’t create the report: {0}', 'exp.done': 'Downloaded ✓', 'exp.pick': 'Pick at least one section.',
      'exp.s.summary': 'Summary', 'exp.s.register': 'Hole register', 'exp.s.progress': 'Depth progress', 'exp.s.details': 'Per-hole detail',
      'exp.s.samples': 'By sampling unit', 'exp.s.plans': 'Plan list', 'exp.s.dq': 'Data quality',
      'exp.rep': 'Sample log report', 'exp.made': 'Created: {0}', 'exp.scopeInfo': 'Scope', 'exp.holesInfo': 'Holes', 'exp.filtersInfo': 'Filters', 'exp.noFilter': 'No filters',
      'exp.page': '{0} / {1}', 'exp.footer': 'RegaPro · ETT Underground Mine Geotechnical Investigation · Sample log', 'exp.summarySheet': 'Summary', 'exp.records': 'Holes', 'exp.charts': 'Charts',
      'exp.statusT': 'By status', 'exp.progT': 'By programme and group', 'exp.unitT': 'By sampling unit', 'exp.nothing': 'Nothing to show.',
      'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}', 'err.part': 'Some data did not load ({0}). The rest works.',
      'lg.log': 'Log', 'lg.pdf': 'PDF', 'pf.log': 'With log',
      'lg.loading': 'Loading log data…', 'lg.none': 'The log data file is not connected yet. See the PDF plan.', 'lg.err': 'The log data did not load: {0}', 'lg.noHole': 'No log data for this hole.',
      'lg.zoomIn': 'Zoom in', 'lg.zoomOut': 'Zoom out', 'lg.fit': 'Fit', 'lg.parts': 'By zone', 'lg.leg': 'Legend', 'lg.legLith': 'Lithology', 'lg.legZone': 'Zones, seams', 'lg.legSym': 'Symbols', 'lg.legGt': 'GT sample (no. · lith)', 'lg.legPlt': 'PLT point — A, D failure load, kN', 'lg.legSeam': 'Coal seam name', 'lg.legNum': 'done / planned', 'lg.nav': 'Hole overview', 'lg.navHint': 'Click or drag to jump to that depth',
      'lc.depth': 'Depth', 'lc.depthS': 'm', 'lc.lith': 'Lith', 'lc.lithS': 'plan', 'lc.zone': 'ZONE', 'lc.zoneS': 'zone · seam', 'lc.trig': 'Trigtek', 'lc.trigS': 'log', 'lc.gt': 'GT sample', 'lc.gtS': 'no. · lith',
      'lc.plt': 'PLT done', 'lc.pltS': 'A · D, kN', 'lc.pplt': 'PLT to do', 'lc.ppltS': 'done / plan', 'lc.pty': 'Lab samples', 'lc.ptyS': 'taken / plan', 'lc.note': 'Notes',
      'lg.meta': 'Lab samples {0} / {1} · PLT {2} / {3}', 'lg.metaNoPlan': 'No interval plan · PLT {0} · GT samples {1}', 'lg.drilled': 'drilled {0} m',
      'lg.thk': 'Thickness', 'lg.depthR': 'Depth', 'lg.seam': 'Seam', 'lg.grain': 'Grain size', 'lg.taken': 'Taken', 'lg.planned': 'Planned', 'lg.done': 'Done',
      'lg.A': 'Axial (A)', 'lg.D': 'Diametral (D)', 'lg.is50': 'Is(50) ≈ {0} MPa', 'lg.fail': 'Failure', 'lg.wth': 'Weathering', 'lg.str': 'Strength', 'lg.unit': 'Unit', 'lg.calc': 'Is(50) estimated from the specimen size.',
      'lg.st.done': 'Complete', 'lg.st.part': 'Short', 'lg.st.miss': 'Not done', 'lg.st.cur': 'Being drilled', 'lg.st.todo': 'Not reached', 'lg.st.na': 'Not planned',
      'lg.shortTy': 'Lab −{0}', 'lg.shortPlt': 'PLT −{0}', 'lg.src.live': 'GT samples: live register', 'lg.src.xl': 'GT samples: Strater table', 'lg.status': 'Interval progress', 'lg.drillLine': 'Drilled depth',
      'lg.geo': 'Geophysics', 'lg.geoS': 'Geo', 'lg.trk': 'Tracks:', 'lg.wide': '⤢ Wide', 'lg.wideT': 'Move the info panel below and show the log wider', 'lg.trkT': 'Show / hide this track', 'lg.noGeo': 'No geophysics data for this hole.', 'lg.geoLoad': 'Loading geophysics…', 'lg.geoErr': 'Geophysics did not load: {0}',
      'lg.wl': 'Water level', 'lg.company': 'Contractor', 'lg.logDate': 'Log date',
      'lc.gamma': 'Gamma', 'lc.gammaU': 'API', 'lc.den': 'Density', 'lc.denU': 'g/cc', 'lc.res': 'Resistivity', 'lc.resU': 'Ohm·m',
      'lc.cal': 'Caliper', 'lc.calU': 'mm', 'lc.son': 'Sonic', 'lc.sonU': 'µs/m', 'lc.ac': 'Fractures (AC)', 'lc.acU': 'dip °', 'lc.dev': 'Deviation', 'lc.devU': '°',
      'lg.ssd': 'SSD', 'lg.lsd': 'LSD', 'lg.rsh': 'Shallow', 'lg.rdp': 'Deep', 'lg.dip': 'Dip', 'lg.az': 'Azimuth', 'lg.tilt': 'Tilt', 'lg.pick': 'Fracture',
      'i.loc': 'Hole location', 'i.noLoc': 'No coordinates for this hole.', 'i.log': 'Sampling progress', 'i.ty': 'Lab samples', 'i.plt': 'PLT tests', 'i.ints': 'Intervals', 'i.intsV': '{0} complete · {1} short · {2} not done · {3} not reached',
      'i.logSrc': 'Source file', 'i.logUpd': 'Log data updated', 'i.noLog': 'No log data.', 'i.ofPlan': '{0} / {1}',
      'col.ty': 'Lab samples', 'col.pltc': 'PLT',
      'dq.logMissing': 'Sampling behind in drilled intervals', 'dq.logMissing.w': 'Intervals already drilled through are short of planned lab samples or PLT tests.',
      'dq.logNoPlan': 'Log without an interval plan', 'dq.logNoPlan.w': 'A Trigtek log exists but there is no interval plan for lab samples and PLT.',
      'dq.logData': 'Log data errors', 'dq.logData.w': 'The source Excel has overlapping, inverted (end above start) or duplicated rows. Faulty rows are left out of the log.',
      'dq.logGtDiff': 'GT sample count differs', 'dq.logGtDiff.w': 'The Strater table and the live register differ by more than 10% in GT samples.',
      'm.logMissing': '{0} intervals · lab −{1} · PLT −{2}', 'm.logGt': 'Strater {0} · live {1}', 'm.logNoPlan': 'Trigtek {0} intervals',
      'exp.s.log': 'Sampling progress (log)', 'exp.logT': 'By hole', 'exp.logI': 'By interval · {0}', 'exp.logImg': 'Log · {0}',
      'col.from': 'From, m', 'col.to': 'To, m', 'col.tyPlan': 'Lab plan', 'col.tyDone': 'Lab taken', 'col.pltPlan': 'PLT plan', 'col.pltDone': 'PLT done', 'col.state': 'State', 'col.note': 'Notes', 'col.lith': 'Lithology', 'col.ints': 'Complete intervals'
    }
  };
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
  const fmt2 = (v) => (v == null || !isFinite(v)) ? '–' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
  const ubDate = (ms) => new Date(ms + CONFIG.tzOffsetH * 3600e3).toISOString().slice(0, 10);
  const ubNow = () => new Date(Date.now() + CONFIG.tzOffsetH * 3600e3).toISOString().slice(11, 16);
  const toMs = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const TODAY = () => ubDate(Date.now());
  function fmtDate(s, style) {
    if (!s) return '–';
    const y = s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (LANG === 'en') return style === 'short' ? d + ' ' + MONTHS_EN[m - 1] : d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
    return style === 'short' ? String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0') : y + '.' + String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0');
  }
  const fmtDateAuto = (s) => (s && s.slice(0, 4) === TODAY().slice(0, 4)) ? fmtDate(s, 'short') : fmtDate(s);
  const fmtSize = (b) => b == null || !(b > 0) ? '–' : b >= 1048576 ? fmt(b / 1048576, 1) + ' ' + t('u.mb') : fmt(b / 1024, 0) + ' ' + t('u.kb');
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
  function nice(max, n) {
    n = n || 5; max = Math.max(max, 1e-9);
    const raw = max / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    const top = Math.ceil(max / step - 1e-9) * step, ticks = [];
    for (let v = 0; v <= top + 1e-9; v += step) ticks.push(+v.toFixed(6));
    return { top, ticks };
  }
  function hbarPath(x, y, w, h, r) { if (w <= 0) return ''; r = Math.min(r, w, h / 2); return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`; }
  const num = (v) => (v == null || v === '' || !isFinite(+v)) ? null : +v;
  const normG = (g) => String(g || '').replace(/[{}]/g, '').toLowerCase();
  const HOLE_RE = /^[A-Z]{2,6}_\d{3,6}[A-Z]?$/;
  // Лабын нэмэлт шинжилгээний тусдаа ажлын цооногууд — цооногийн жагсаалтад оруулахгүй (../shared/tools.js)
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map((x) => String(x).trim().toUpperCase().replace(/-/g, '_')));
  function normHole(s) { const h = String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_'); return HOLE_RE.test(h) && !LAB_ONLY.has(h) ? h : null; }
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
  function bindTip(node, build) {
    node.addEventListener('pointermove', (e) => tipShow(e.clientX, e.clientY, build));
    node.addEventListener('pointerleave', tipHide);
    node.addEventListener('focus', () => { const b = node.getBoundingClientRect(); tipShow(b.right, b.top, build); });
    node.addEventListener('blur', tipHide);
  }
  function legend(box, items) {
    box.innerHTML = '';
    items.forEach((it) => { const s = el('span', null, box); const i = el('i', { class: it.line ? 'ln' : null }, s); i.style.background = it.color; s.appendChild(document.createTextNode(it.label)); });
  }

  /* ---------------- Ангилал, өнгө ---------------- */
  // Төлөвийн дараалал (ажлын урсгалаар) — өнгө нь тогтсон, шүүлтүүрээр өөрчлөгдөхгүй
  const ST_ORDER = ['plan', 'wo', 'drill', 'done', 'lab', 'rej', 'other'];
  const ST_COLOR = { plan: '#9aa4ad', wo: '#f2a600', drill: '#00b894', done: '#257de0', lab: '#6a4ce2', rej: '#ec4647', other: '#c2c9cf' };
  const ACTIVE = new Set(['wo', 'drill', 'done', 'lab']);
  const STARTED = new Set(['drill', 'done', 'lab']);
  function normStatus(s) {
    const v = String(s || '').trim().toLowerCase();
    if (!v) return 'plan';
    if (/^planned?$/.test(v)) return 'plan';
    if (/work\s*order/.test(v)) return 'wo';
    if (/finish|complete|дууссан/.test(v)) return 'done';
    if (/drill/.test(v)) return 'drill';
    if (/lab/.test(v)) return 'lab';
    if (/reject|cancel/.test(v)) return 'rej';
    return 'other';
  }
  const stLbl = (k) => t('st.' + k);
  const PG_ORDER = ['aug26', 'ph2', 'gt', 'none'];
  const pgLbl = (k) => t('pg.' + k);
  const UNIT_ORDER = ['OV', 'MR', 'IR', 'CO', 'IF', 'MF', 'IB'];
  const UNIT_COLOR = { OV: '#257de0', MR: '#f47230', IR: '#00b894', CO: '#f2a600', IF: '#ee7fac', MF: '#008a17', IB: '#6a4ce2' };
  const GRAY = '#9aa4ad';
  const unitColor = (u) => UNIT_COLOR[u] || GRAY;
  const UNIT_NAME = {};
  const unitLbl = (u) => (u && UNIT_NAME[u] ? UNIT_NAME[u][LANG] : (u || t('unknown')));
  // Литологийн код → нэр (маягтын домэйнээс нөхөгдөнө) ба Strater-ийн хээ, өнгө
  const LITH_NAME = {
    SO: { en: 'Soil', mn: 'Хөрс' }, LO: { en: 'Loam', mn: 'Шавранцар' }, CL: { en: 'Clay', mn: 'Шавар' }, SD: { en: 'Sand', mn: 'Элс' },
    SS: { en: 'Sandstone', mn: 'Элсэн чулуу' }, ST: { en: 'Siltstone', mn: 'Алевролит' }, MS: { en: 'Mudstone', mn: 'Аргиллит' },
    CG: { en: 'Conglomerate', mn: 'Конгломерат' }, GV: { en: 'Gravel', mn: 'Хайрга' }, TF: { en: 'Tuff', mn: 'Туф' },
    CO: { en: 'Coal', mn: 'Нүүрс' }, WE: { en: 'Weathered coal', mn: 'Өгөршсөн нүүрс' }, ZM: { en: 'Carbonaceous mudstone', mn: 'Нүүрслэг аргиллит' },
    XM: { en: 'Carb. siltstone', mn: 'Нүүрслэг алевролит' }, AND: { en: 'Andesite', mn: 'Андезит' }, RH: { en: 'Rhyolite', mn: 'Риолит' }, RHY: { en: 'Rhyolite', mn: 'Риолит' },
    BR: { en: 'Breccia', mn: 'Брекчи' }, 'CO-PY': { en: 'Coal with pyrite', mn: 'Пириттэй нүүрс' }
  };
  const lithName = (c) => { if (!c) return t('unknown'); return String(c).split('/').map((x) => (LITH_NAME[x] ? LITH_NAME[x][LANG] : x)).join(' / '); };

  /* ---------------- Төлөв ---------------- */
  let API = null, HOLES = [], BYH = new Map(), PLANS = new Map(), PLAN_DUPS = new Map(), ORPHAN_PDFS = [], LAST = 0, USER = '', PARTIAL = [];
  let FH = [];
  const F = { exStatus: new Set(), exProg: new Set(), exGroup: new Set(), exPdf: new Set() };
  let TAB = 'overview', SEL = null, PLANF = 'all', WANT = null;   // WANT: hash-аар ирсэн, лог ачаалагдсаны дараа л жагсаалтад орж болох цооног
  const HS = { key: 'status', dir: 1, q: '' };

  /* ---------------- Өгөгдөл ---------------- */
  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, Object.assign({ where: '1=1', returnGeometry: false, resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(params && params.returnGeometry ? feats : feats.map((f) => f.attributes));
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  function blank(hole) {
    return { hole, prog: 'none', group: null, status: 'other', statusRaw: '', planned: null, layerDone: null, elev: null, az: null, dip: null, lon: null, lat: null, sources: [],
      plan: null, drill: null, samp: null };
  }
  function ingestPrograms(sets) {
    BYH = new Map();
    CONFIG.programs.forEach((pg) => {
      (sets[pg.id] || []).forEach((f) => {
        const a = f.attributes || f, g = f.geometry;
        const hole = normHole(a.Label); if (!hole) return;
        let h = BYH.get(hole);
        const first = !h; if (!h) { h = blank(hole); BYH.set(hole, h); }
        const st = normStatus(a.GT_status);
        const planned = pg.id === 'aug26' ? num(a.Final_Dept) || num(a.PLANNED_DE) : pg.id === 'ph2' ? num(a.Final_Dept) : num(a.Planned_Depth);
        h.sources.push({ prog: pg.id, status: st, raw: a.GT_status || '', planned });
        if (first) {   // эхний (хамгийн шинэ) давхарга нь гол эх сурвалж
          h.prog = pg.id; h.status = st; h.statusRaw = a.GT_status || ''; h.planned = planned;
          h.group = pg.id === 'aug26' ? (a.BH_status || null) : null;
          h.elev = num(a.ElevM != null ? a.ElevM : a.Elevation); if (!(h.elev > 0)) h.elev = null; h.az = num(a.AZI); h.dip = num(a.DIP);
        }
        if (h.planned == null && planned != null) h.planned = planned;
        if (pg.id === 'gt' && num(a.Completed_Depth) != null) h.layerDone = num(a.Completed_Depth);
        if (h.lon == null && g && isFinite(g.x) && isFinite(g.y)) { h.lon = g.x; h.lat = g.y; }
      });
    });
  }
  function ingestPlans(items) {
    PLANS = new Map(); PLAN_DUPS = new Map(); ORPHAN_PDFS = [];
    items.filter((it) => it.type === 'PDF').forEach((it) => {
      const hole = normHole(it.title); if (!hole) return;
      const p = { id: it.id, title: it.title, hole, modified: it.modified, date: it.modified ? ubDate(it.modified) : null, size: it.size > 0 ? it.size : null, access: it.access, pages: null };
      const ex = PLANS.get(hole);
      if (ex) { PLAN_DUPS.set(hole, (PLAN_DUPS.get(hole) || 1) + 1); if ((p.modified || 0) > (ex.modified || 0)) PLANS.set(hole, p); }
      else PLANS.set(hole, p);
    });
  }
  function ingestDaily(attrs) {
    const m = new Map();
    attrs.forEach((a) => {
      if (a.is_transport != null && a.is_transport !== '' && !/^(no|false|0|үгүй)$/i.test(String(a.is_transport))) return;
      const raw = String(a.drillholes || '').trim();
      const src = (!raw || raw.toLowerCase() === 'other') ? String(a.drillholes_other || '') : raw;
      const hs = []; src.split(/[,;/]+/).forEach((p) => { const h = normHole(p); if (h && !hs.includes(h)) hs.push(h); });
      if (!hs.length) return;
      const hole = hs[0], ms = a._date != null ? a._date : a.CreationDate, date = ms ? ubDate(ms) : null;
      const mT = num(a.drilled_m_per_day) != null ? num(a.drilled_m_per_day) : ((num(a.drilled_m_day) || 0) + (num(a.drilled_m_night) || 0)) || null;
      let d = m.get(hole); if (!d) { d = { first: null, last: null, depth: null, metres: 0, days: new Set(), n: 0 }; m.set(hole, d); }
      d.n++;
      if (date) { if (!d.first || date < d.first) d.first = date; if (!d.last || date > d.last) d.last = date; }
      if (mT > 0) { d.metres += mT; if (date) d.days.add(date); }
      const dep = num(a.total_depth_m); if (dep != null && (d.depth == null || dep > d.depth)) d.depth = dep;
    });
    return m;
  }
  function ingestRock(parents, samples) {
    const P = new Map(parents.map((a) => [normG(a.globalid), a]));
    const m = new Map();
    samples.forEach((a) => {
      const p = P.get(normG(a.parentglobalid));
      const hole = normHole(a.hole_id === 'other' ? a.hole_id_other : a.hole_id) || (p && normHole(p.drillhole_id === 'other' ? p.drillhole_id_other : p.drillhole_id));
      if (!hole) return;
      const ms = (p && p.sample_date) || a.CreationDate, date = ms ? ubDate(ms) : null;
      const from = num(a._from), to = num(a._to);
      let s = m.get(hole); if (!s) { s = { n: 0, crit: 0, min: null, max: null, len: 0, first: null, last: null, units: new Map(), recs: [] }; m.set(hole, s); }
      s.n++; if (String(a.zone) === '1') s.crit++;
      if (from != null && (s.min == null || from < s.min)) s.min = from;
      if (to != null && (s.max == null || to > s.max)) s.max = to;
      if (from != null && to != null && to > from) s.len += to - from;
      if (date) { if (!s.first || date < s.first) s.first = date; if (!s.last || date > s.last) s.last = date; }
      const u = a.sampling_unit || '__none'; s.units.set(u, (s.units.get(u) || 0) + 1);
      s.recs.push({ from, to, unit: a.sampling_unit || null, zone: a.zone == null ? null : String(a.zone), id: a.sample_id || null, lith: a.lith_rock || a.lith_coal_rock || a.lith_coal || null, str: a.strenght || null, wth: a.weathering || null });
    });
    return m;
  }
  function loadUnitNames(fields) {
    (fields || []).forEach((f) => {
      const tgt = f.name === 'sampling_unit' ? UNIT_NAME : /^lith_(rock|coal_rock|coal)$/.test(f.name) ? LITH_NAME : null;
      if (!tgt || !f.domain || !f.domain.codedValues) return;
      f.domain.codedValues.forEach((c) => {
        const s = String(c.name || c.code); const mm = /\((.*?)\/\s*(.*?)\)+\s*$/.exec(s) || /^([^/()]+)\/\s*([^/()]+)$/.exec(s);
        const en = mm ? mm[1].trim() : s, mn = mm ? mm[2].trim() : s;
        tgt[tgt === LITH_NAME ? String(c.code).toUpperCase() : c.code] = { en: en.charAt(0).toUpperCase() + en.slice(1), mn: mn.charAt(0).toUpperCase() + mn.slice(1) };
      });
    });
  }
  function assemble(daily, rock) {
    // Хөтөлбөрт ороогүй ч ажил явагдсан цооногуудыг нэмнэ
    const extra = new Set([...daily.keys(), ...rock.keys()].filter((h) => !BYH.has(h)));
    extra.forEach((h) => { const b = blank(h); b.status = 'other'; BYH.set(h, b); });
    BYH.forEach((h) => {
      h.plan = PLANS.get(h.hole) || null;
      h.drill = daily.get(h.hole) || null;
      h.samp = rock.get(h.hole) || null;
      h.drilled = h.drill && h.drill.depth != null ? h.drill.depth : (h.layerDone != null ? h.layerDone : null);
      h.pct = h.planned && h.drilled != null ? h.drilled / h.planned : null;
      h.lastAct = [h.drill && h.drill.last, h.samp && h.samp.last].filter(Boolean).sort().pop() || null;
      h.started = STARTED.has(h.status) || !!(h.drill && h.drill.depth > 0) || !!(h.samp && h.samp.n);
    });
    ORPHAN_PDFS = [...PLANS.values()].filter((p) => !BYH.has(p.hole));
    // Хөтөлбөрт ороогүй ч PDF-тэй цооногийг жагсаалтад оруулна (төлөвлөгөөг нь харж болно)
    ORPHAN_PDFS.forEach((p) => { const b = blank(p.hole); b.plan = p; b.drilled = null; b.pct = null; b.lastAct = null; b.started = false; BYH.set(p.hole, b); });
    HOLES = [...BYH.values()].sort((a, b) => a.hole.localeCompare(b.hole));
    LAST = Date.now();
  }
  async function loadAll(isRefresh) {
    const main = $('main'); if (isRefresh) main.classList.add('busy');
    $('refreshBtn').disabled = true; PARTIAL = [];
    try {
      const part = (name, p) => p.catch((e) => { PARTIAL.push(name); console.warn(name, e); return null; });
      const progP = Promise.all(CONFIG.programs.map((pg) => queryAll(pg.url, { outFields: pg.fields, returnGeometry: true, outSR: 4326 }).then((r) => [pg.id, r]).catch((e) => { PARTIAL.push(pg.id); return [pg.id, []]; })));
      const planP = part('plans', API.search('ownerfolder:' + CONFIG.planFolder + ' type:PDF'));
      const dailyP = part('daily', queryAll(CONFIG.dailyUrl, { outFields: 'objectid,_date,CreationDate,drillholes,drillholes_other,drilled_m_per_day,drilled_m_day,drilled_m_night,total_depth_m,is_transport' }));
      const rockP = part('rock', Promise.all([
        queryAll(CONFIG.rockSvc + '/0', { outFields: 'objectid,globalid,sample_date,drillhole_id,drillhole_id_other' }),
        queryAll(CONFIG.rockSvc + '/1', { outFields: 'objectid,parentglobalid,hole_id,hole_id_other,sample_id,_from,_to,zone,sampling_unit,lith_rock,lith_coal_rock,lith_coal,strenght,weathering,CreationDate' }),
        API.get(CONFIG.rockSvc + '/1').catch(() => null)
      ]));
      const [progs, plans, daily, rock] = await Promise.all([progP, planP, dailyP, rockP]);
      const sets = {}; progs.forEach(([id, r]) => { sets[id] = r; });
      if (!progs.some(([, r]) => r.length)) throw new Error(PARTIAL.join(', ') || 'programs');
      ingestPrograms(sets); ingestPlans(plans || []);
      if (rock && rock[2]) loadUnitNames(rock[2].fields);
      assemble(daily ? ingestDaily(daily) : new Map(), rock ? ingestRock(rock[0], rock[1]) : new Map());
      showError(PARTIAL.length ? t('err.part', PARTIAL.join(', ')) : '');
      $('loading').style.display = 'none';
      renderFilters(); update();
      buildMap();
      const hh = WANT || parseHash().hole; if (hh && BYH.has(hh)) selectHole(hh, false);
      if (ADMIN && WANT_DQ) setTab('dq');
      loadLog(isRefresh);
      loadGeo(isRefresh);
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
  function showError(msg) { const b = $('errbox'); b.textContent = msg || ''; b.style.display = msg ? 'block' : 'none'; if (msg && !HOLES.length) $('loading').style.display = 'none'; }

  /* ---------------- Шүүлтүүр ---------------- */
  const gKey = (h) => h.group || '__none';
  const pKey = (h) => (h.plan ? 'yes' : 'no');
  const pass = (h) => !F.exStatus.has(h.status) && !F.exProg.has(h.prog) && !F.exGroup.has(gKey(h)) && !F.exPdf.has(pKey(h));
  function compute() { FH = HOLES.filter(pass); }
  function chkRow(box, label, count, checked, onChange, color) {
    const lab = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    if (color) { const d = el('span', { class: 'dot' }, lab); d.style.background = color; }
    el('span', null, lab, label);
    el('span', { class: 'meta' }, lab, fmtI(count));
  }
  function renderFilters() {
    const cnt = (fn) => { const m = new Map(); HOLES.forEach((h) => { const k = fn(h); m.set(k, (m.get(k) || 0) + 1); }); return m; };
    const tog = (set, k) => (on) => { if (on) set.delete(k); else set.add(k); update(); };
    const sc = cnt((h) => h.status), sl = $('statusList'); sl.innerHTML = '';
    ST_ORDER.filter((k) => sc.get(k)).forEach((k) => chkRow(sl, stLbl(k), sc.get(k), !F.exStatus.has(k), tog(F.exStatus, k), ST_COLOR[k]));
    const pc = cnt((h) => h.prog), pl = $('progList'); pl.innerHTML = '';
    PG_ORDER.filter((k) => pc.get(k)).forEach((k) => chkRow(pl, pgLbl(k), pc.get(k), !F.exProg.has(k), tog(F.exProg, k)));
    const gc = cnt(gKey), gl = $('groupList'); gl.innerHTML = '';
    [...gc.keys()].sort((a, b) => (a === '__none') - (b === '__none') || a.localeCompare(b)).forEach((k) => chkRow(gl, k === '__none' ? t('f.noGroup') : k, gc.get(k), !F.exGroup.has(k), tog(F.exGroup, k)));
    const dc = cnt(pKey), dl = $('pdfList'); dl.innerHTML = '';
    ['yes', 'no'].filter((k) => dc.get(k)).forEach((k) => chkRow(dl, t(k === 'yes' ? 'f.hasPdf' : 'f.noPdf'), dc.get(k), !F.exPdf.has(k), tog(F.exPdf, k)));
  }
  function update() {
    compute(); ISSUES = null;
    const lastPlan = [...PLANS.values()].map((p) => p.date).filter(Boolean).sort().pop();
    $('asof').textContent = t('asof', fmtI(HOLES.filter((h) => h.prog !== 'none').length), fmtI(PLANS.size), fmtDate(lastPlan));
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    refreshMap(); renderTab();
  }

  /* ---------------- Табууд, hash ---------------- */
  const TABS = ['overview', 'holes', 'plan', 'dq'];
  function parseHash() { const [tab, hole] = decodeURIComponent(location.hash.slice(1)).split(':'); return { tab: TABS.includes(tab) ? tab : null, hole: normHole(hole) }; }
  function writeHash() { history.replaceState(null, '', '#' + TAB + (TAB === 'plan' && SEL ? ':' + SEL : '')); }
  // Эрх: «Өгөгдлийн чанар» таб болон асуудлын мэдээлэл зөвхөн байгууллагын Administrator-т (body.is-admin)
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    if (ADMIN && WANT_DQ && HOLES.length) { setTab('dq'); return; }
    if (!ADMIN && TAB === 'dq') setTab('overview');
  }
  function setTab(name, noHash) {
    if (!TABS.includes(name)) name = 'overview';
    if (name === 'dq' && !ADMIN) { WANT_DQ = true; name = 'overview'; noHash = true; } else WANT_DQ = false;
    TAB = name;
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b.id === 't-' + name)));
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.id === 'p-' + name));
    document.body.classList.toggle('pv-mode', name === 'plan');
    if (!noHash) writeHash();
    tipHide(); renderTab();
    if (name === 'overview' && MAP.map) setTimeout(() => { MAP.map.invalidateSize(); if (MAP.needFit) refreshMap(false); }, 60);
  }
  function renderTab() {
    if (!HOLES.length) return;
    if (TAB === 'overview') renderOverview();
    else if (TAB === 'holes') renderHoles();
    else if (TAB === 'plan') renderPlan();
    else if (TAB === 'dq') renderDQ();
  }
  function selectHole(hole, goPlan) {
    SEL = hole; WANT = null;
    if (goPlan !== false) setTab('plan'); else { writeHash(); if (TAB === 'plan') renderPlan(); }
    highlightMap();
  }

  /* ---------------- 1. Тойм ---------------- */
  function kpi(box, label, value, unit, lines) {
    const c = el('div', { class: 'card kpi' }, box);
    el('div', { class: 'lbl' }, c, label);
    const v = el('div', { class: 'val' }, c, value); if (unit) el('small', null, v, unit);
    (lines || []).forEach((l) => el('div', { class: 'sub2' }, c, l));
    return c;
  }
  function kpiData(holes) {
    const prog = holes.filter((h) => h.prog !== 'none');
    const active = prog.filter((h) => ACTIVE.has(h.status));
    const withPlan = prog.filter((h) => h.plan);
    const activeNoPlan = active.filter((h) => !h.plan);
    const started = holes.filter((h) => h.drilled > 0);
    const dSum = started.reduce((a, h) => a + h.drilled, 0), pSum = started.reduce((a, h) => a + (h.planned || 0), 0);
    const sHoles = holes.filter((h) => h.samp && h.samp.n), sN = sHoles.reduce((a, h) => a + h.samp.n, 0);
    const lastS = sHoles.map((h) => h.samp.last).filter(Boolean).sort().pop();
    return [
      { label: t('k.holes'), value: fmtI(prog.length), unit: '', lines: [t('k.active', fmtI(active.length))], raw: prog.length },
      { label: t('k.plans'), value: fmtI(withPlan.length), unit: '/ ' + fmtI(prog.length), lines: [t('k.plansSub', fmtI(activeNoPlan.length))], raw: withPlan.length },
      { label: t('k.drilled'), value: fmt(dSum, 0), unit: t('u.m'), lines: [t('k.drilledSub', pSum ? pct(dSum, pSum) : '–')], raw: dSum },
      { label: t('k.samples'), value: fmtI(sN), unit: t('u.pcs'), lines: [t('k.samplesSub', fmtI(sHoles.length), fmtDate(lastS, 'short'))], raw: sN },
      { label: t('k.lab'), value: fmtI(prog.filter((h) => h.status === 'lab').length), unit: '', lines: [t('k.labSub', fmtI(prog.filter((h) => h.status === 'done').length))], raw: prog.filter((h) => h.status === 'lab').length }
    ];
  }
  function renderOverview() {
    const box = $('kpis'); box.innerHTML = '';
    if (!FH.length) { el('div', { class: 'card empty' }, box, t('noData')); }
    kpiData(FH).forEach((k) => kpi(box, k.label, k.value, k.unit, k.lines));
    renderStatusChart($('statusChart'));
    renderProgChart($('progChart'));
    renderDepthChart($('depthChart'));
    renderRecent(); renderAttention();
    renderMapLegend();
  }
  function hbarChart(host, rows, opts) {
    host.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, host, t('noData')); return null; }
    const W = Math.max(280, opts.width || host.clientWidth || 420), rowH = 26, lw = opts.lw || 150, H = rows.length * rowH + 8;
    const mx = Math.max(1, ...rows.map((r) => r.total)), pw = W - lw - 64;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': opts.title || '' }, host);
    rows.forEach((r, i) => {
      const yy = 4 + i * rowH, bh = 16;
      const maxCh = Math.floor((lw - (r.dot ? 26 : 10)) / 6.6);
      S('text', { x: lw - (r.dot ? 22 : 8), y: yy + bh - 3, 'text-anchor': 'end', 'font-size': 12, fill: '#191919' }, svg, r.label.length > maxCh ? r.label.slice(0, maxCh - 1) + '…' : r.label);
      if (r.dot) S('circle', { cx: lw - 12, cy: yy + 8, r: 4.5, fill: r.dot }, svg);
      let x = lw;
      const segs = r.segs || [{ v: r.total, color: opts.color }];
      segs.forEach((s, k) => {
        if (!s.v) return;
        const w = s.v / mx * pw, isLast = segs.slice(k + 1).every((z) => !z.v);
        const g = k > 0 && x > lw ? 2 : 0;
        S('path', { d: isLast ? hbarPath(x + g, yy, Math.max(0.5, w - g), bh, 3) : `M${x + g},${yy}H${x + w}V${yy + bh}H${x + g}Z`, fill: s.color }, svg);
        x += w;
      });
      S('text', { x: x + 6, y: yy + bh - 3, 'font-size': 12, fill: '#191919', 'font-weight': 600 }, svg, fmtI(r.total) + (opts.pctOf ? '  ' + pct(r.total, opts.pctOf) : ''));
      const hit = S('rect', { x: 0, y: yy - 4, width: W, height: rowH, fill: 'transparent', style: opts.onClick ? 'cursor:pointer' : null }, svg);
      bindTip(hit, (T) => { tipHead(T, r.label); tipRow(T, null, fmtI(r.total), t('c.total') + (opts.pctOf ? ' · ' + pct(r.total, opts.pctOf) : '')); (r.segs || []).forEach((s) => { if (s.v) tipRow(T, s.color, fmtI(s.v), s.label); }); if (r.holes) { const hs = r.holes.slice(0, 8).join(', ') + (r.holes.length > 8 ? ' …' : ''); el('div', { class: 'sepl' }, T); el('div', { style: 'max-width:260px;font-size:12px' }, T, hs); } });
      if (opts.onClick) hit.addEventListener('click', () => opts.onClick(r));
    });
    return svg;
  }
  function renderStatusChart(host, holes, width) {
    holes = holes || FH;
    const m = new Map(); holes.forEach((h) => { if (!m.has(h.status)) m.set(h.status, []); m.get(h.status).push(h.hole); });
    const rows = ST_ORDER.filter((k) => m.get(k)).map((k) => ({ key: k, label: stLbl(k), dot: ST_COLOR[k], total: m.get(k).length, segs: [{ v: m.get(k).length, color: ST_COLOR[k], label: stLbl(k) }], holes: m.get(k) }));
    return hbarChart(host, rows, { lw: 150, title: t('c.status'), pctOf: holes.length, width, onClick: width ? null : (r) => { F.exStatus = new Set(ST_ORDER.filter((k) => k !== r.key)); renderFilters(); update(); setTab('holes'); } });
  }
  function progRows(holes) {
    const keys = new Map();
    holes.forEach((h) => { const k = h.prog + '|' + (h.group || ''); if (!keys.has(k)) keys.set(k, { prog: h.prog, group: h.group, holes: [] }); keys.get(k).holes.push(h); });
    return [...keys.values()].sort((a, b) => PG_ORDER.indexOf(a.prog) - PG_ORDER.indexOf(b.prog) || String(a.group || 'zz').localeCompare(String(b.group || 'zz')));
  }
  function renderProgChart(host, holes, width) {
    holes = holes || FH;
    legend($('progLegend'), ST_ORDER.filter((k) => holes.some((h) => h.status === k)).map((k) => ({ color: ST_COLOR[k], label: stLbl(k) })));
    const rows = progRows(holes).map((g) => ({ label: pgLbl(g.prog) + (g.group ? ' · ' + g.group : ''), total: g.holes.length, holes: g.holes.map((h) => h.hole),
      segs: ST_ORDER.map((k) => ({ v: g.holes.filter((h) => h.status === k).length, color: ST_COLOR[k], label: stLbl(k) })) }));
    return hbarChart(host, rows, { lw: 170, title: t('c.program'), width });
  }
  function depthHoles(holes) {
    return (holes || FH).filter((h) => h.started || h.drilled > 0).sort((a, b) => ST_ORDER.indexOf(a.status) - ST_ORDER.indexOf(b.status) || (b.pct || 0) - (a.pct || 0) || a.hole.localeCompare(b.hole));
  }
  function renderDepthChart(host, holes, width) {
    const list = depthHoles(holes);
    if (!width) $('depthSub').textContent = t('c.depthSub', fmtI(list.length));
    legend($('depthLegend'), [{ color: '#dfe6ec', label: t('lg.planned') }, { color: '#257de0', label: t('lg.drilled') }, { color: '#f47230', label: t('lg.sample'), line: true }]);
    host.innerHTML = '';
    if (!list.length) { el('div', { class: 'empty' }, host, t('noData')); return null; }
    const W = Math.max(420, width || host.clientWidth || 900), rowH = 24, lw = 150, rw = 150, H = list.length * rowH + 34;
    const mx = Math.max(10, ...list.map((h) => Math.max(h.planned || 0, h.drilled || 0, (h.samp && h.samp.max) || 0)));
    const { top, ticks } = nice(mx, 6), pw = W - lw - rw, x = (v) => lw + v / top * pw;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('c.depth') }, host);
    ticks.forEach((v) => { S('line', { x1: x(v), x2: x(v), y1: 4, y2: H - 22, stroke: v ? '#eef1f4' : '#c2c2c2', 'shape-rendering': 'crispEdges' }, svg); S('text', { x: x(v), y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: '#5b6670' }, svg, fmtI(v) + (v === ticks[ticks.length - 1] ? ' ' + t('u.m') : '')); });
    list.forEach((h, i) => {
      const yy = 6 + i * rowH;
      S('circle', { cx: 8, cy: yy + 8, r: 4.5, fill: ST_COLOR[h.status] }, svg);
      S('text', { x: 18, y: yy + 12, 'font-size': 12, 'font-weight': 600, fill: '#191919' }, svg, h.hole);
      if (h.planned) S('path', { d: hbarPath(lw, yy + 1, x(h.planned) - lw, 14, 3), fill: '#dfe6ec' }, svg);
      if (h.drilled > 0) S('path', { d: hbarPath(lw, yy + 4, Math.max(1, x(h.drilled) - lw), 8, 2), fill: '#257de0' }, svg);
      if (h.samp && h.samp.max != null) S('line', { x1: x(h.samp.max), x2: x(h.samp.max), y1: yy - 1, y2: yy + 17, stroke: '#f47230', 'stroke-width': 2.5 }, svg);
      S('text', { x: W - rw + 8, y: yy + 12, 'font-size': 12, fill: '#191919', style: 'font-variant-numeric:tabular-nums' }, svg,
        fmt(h.drilled, 0) + ' / ' + fmt(h.planned, 0) + ' ' + t('u.m') + (h.pct != null ? ' · ' + Math.round(h.pct * 100) + '%' : ''));
      const hit = S('rect', { x: 0, y: yy - 3, width: W, height: rowH, fill: 'transparent', style: width ? null : 'cursor:pointer' }, svg);
      bindTip(hit, (T) => { tipHead(T, h.hole + ' · ' + stLbl(h.status)); tipRow(T, '#dfe6ec', fmt(h.planned, 0) + ' ' + t('u.m'), t('lg.planned')); tipRow(T, '#257de0', fmt(h.drilled, 1) + ' ' + t('u.m'), t('lg.drilled')); if (h.samp) tipRow(T, '#f47230', fmt2(h.samp.max) + ' ' + t('u.m'), t('lg.sample') + ' · ' + fmtI(h.samp.n) + ' ' + t('u.pcs')); });
      if (!width) hit.addEventListener('click', () => selectHole(h.hole));
    });
    return svg;
  }
  function stChip(parent, k) { const s = el('span', { class: 'st' }, parent); el('i', { style: 'background:' + ST_COLOR[k] }, s); s.appendChild(document.createTextNode(stLbl(k))); return s; }
  function renderRecent() {
    const ul = $('recentPlans'); ul.innerHTML = '';
    const fs = new Set(FH.map((h) => h.hole));
    const ps = [...PLANS.values()].filter((p) => fs.has(p.hole)).sort((a, b) => (b.modified || 0) - (a.modified || 0)).slice(0, 8);
    if (!ps.length) { el('li', { class: 'empty' }, ul, t('noData')); return; }
    ps.forEach((p) => {
      const h = BYH.get(p.hole), li = el('li', null, ul);
      const l = el('div', null, li); el('b', null, l, p.hole); l.appendChild(document.createTextNode('  ')); stChip(l, h.status);
      el('small', { style: 'display:block' }, l, fmtDate(p.date) + (p.size ? ' · ' + fmtSize(p.size) : ''));
      const b = el('button', { type: 'button', class: 'lk' }, li, t('open'));
      b.addEventListener('click', () => selectHole(p.hole));
    });
  }
  function renderAttention() {
    const ul = $('attnList'); ul.innerHTML = '';
    const cs = issues().checks.filter((c) => c.rows.length && c.sev !== 'info');
    if (!cs.length) { el('li', { class: 'ok' }, ul, '✓ ' + t('dq.ok')); return; }
    cs.slice(0, 7).forEach((c) => {
      const li = el('li', { style: 'cursor:pointer', tabindex: 0 }, ul); li.innerHTML = sevIcon(c.sev);
      el('span', null, li, t('dq.' + c.id)); el('b', null, li, fmtI(c.rows.length));
      const go = () => { DQ_OPEN = c.id; setTab('dq'); }; li.addEventListener('click', go); li.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
  }

  /* ---------------- Газрын зураг (Leaflet + хиймэл дагуулын зураг) ---------------- */
  const MAP = { map: null, layer: null, overlays: null, failed: false, needFit: true };
  function renderMapLegend() {
    const lg = $('mapLegend'); lg.innerHTML = '';
    ST_ORDER.filter((k) => FH.some((h) => h.status === k)).forEach((k) => { const s = el('span', null, lg); el('i', { style: 'background:' + ST_COLOR[k] }, s); s.appendChild(document.createTextNode(stLbl(k))); });
    if (!MAP.map) return;
    const a = el('span', null, lg); a.innerHTML = '<svg width="11" height="11" viewBox="0 0 12 12" style="vertical-align:-1px;margin-right:5px"><circle cx="6" cy="6" r="5" fill="#9aa4ad"/></svg>'; a.appendChild(document.createTextNode(t('lg.withPlan')));
    const b = el('span', null, lg); b.innerHTML = '<svg width="11" height="11" viewBox="0 0 12 12" style="vertical-align:-1px;margin-right:5px"><path d="M6 0.5L11.5 6 6 11.5 0.5 6z" fill="#9aa4ad"/></svg>'; b.appendChild(document.createTextNode(t('lg.noPlan')));
    if (MAP.overlays) CONFIG.overlays.filter((o) => MAP.overlays[o.id]).forEach((o) => { const s = el('span', null, lg); el('i', { class: 'ln', style: 'background:transparent;border-top:2px ' + (o.style === 'solid' ? 'solid' : 'dashed') + ' rgb(' + (o.id === 'lic' ? '120,130,140' : o.color.join(',')) + ')' }, s); s.appendChild(document.createTextNode(t('lg.' + o.id))); });
  }
  function buildMap() {
    if (MAP.map || MAP.failed) return;
    const box = $('mapBox');
    if (!window.L || !window.L.map) { MAP.failed = true; svgMap(); return; }
    try {
      box.innerHTML = '';
      const map = window.L.map(box, { zoomControl: true, attributionControl: true, scrollWheelZoom: true });
      map.attributionControl.setPrefix(false);
      window.L.tileLayer(CONFIG.imageryTiles, { maxZoom: 19, maxNativeZoom: 18, attribution: 'Imagery © Esri' }).addTo(map);
      MAP.map = map; MAP.layer = window.L.layerGroup().addTo(map);
      refreshMap(true); renderMapLegend();
      loadOverlays();
    } catch (e) { console.warn(e); MAP.failed = true; MAP.map = null; svgMap(); }
  }
  // Талбай, лиценз, хагарлын давхаргыг нэг удаа татаж, том ба жижиг газрын зурагт хуваалцана
  function overlayData() {
    if (!MAP.ovP) MAP.ovP = Promise.all(CONFIG.overlays.map(async (o) => {
      try { const d = await API.get(o.url + '/query', { f: 'geojson', where: o.where || '1=1', outFields: 'FID', returnGeometry: true, outSR: 4326 }); return d && d.features && d.features.length ? { o, d } : null; } catch (e) { return null; }
    })).then((a) => a.filter(Boolean));
    return MAP.ovP;
  }
  const ovStyle = (o, w) => ({ color: 'rgb(' + o.color.join(',') + ')', weight: w || o.width, opacity: 0.95, fill: false, dashArray: o.style === 'solid' ? null : (o.style === 'dash' ? '8 6' : '4 4') });
  async function loadOverlays() {
    const L = window.L, g = L.layerGroup(), have = {};
    (await overlayData()).forEach(({ o, d }) => { L.geoJSON(d, { interactive: false, style: ovStyle(o) }).addTo(g); have[o.id] = true; });
    if (MAP.map && Object.keys(have).length) { g.addTo(MAP.map); MAP.overlays = have; renderMapLegend(); }
  }
  // Дээжлэлтийн төлөвлөгөөний мэдээллийн картанд: сонгосон цооногийн байршлын жижиг зураг
  const MINI = { map: null, el: null, layer: null, failed: false, z: 13 };
  function miniMap(host, h) {
    const L = window.L;
    if (!L || !L.map || MINI.failed) return false;
    if (!MINI.el) MINI.el = el('div', { class: 'minimap', role: 'application', 'aria-label': t('i.loc') });
    host.appendChild(MINI.el);
    if (!MINI.map) {
      try {
        const m = L.map(MINI.el, { zoomControl: true, attributionControl: true, scrollWheelZoom: 'center', zoomSnap: 0.5 });
        m.attributionControl.setPrefix(false);
        L.tileLayer(CONFIG.imageryTiles, { maxZoom: 19, maxNativeZoom: 18, attribution: 'Esri' }).addTo(m);
        MINI.layer = L.layerGroup().addTo(m); MINI.map = m;
        m.on('zoomend', () => { MINI.z = m.getZoom(); });
        overlayData().then((list) => { const g = L.layerGroup(); list.forEach(({ o, d }) => L.geoJSON(d, { interactive: false, style: ovStyle(o, Math.max(1.2, o.width * 0.8)) }).addTo(g)); g.addTo(m); });
      } catch (e) { console.warn(e); MINI.failed = true; MINI.el.remove(); return false; }
    }
    MINI.layer.clearLayers();
    HOLES.filter((x) => x.lon != null && x.hole !== h.hole).forEach((x) => {
      const c = L.circleMarker([x.lat, x.lon], { radius: 4.5, color: '#fff', weight: 1.2, fillColor: ST_COLOR[x.status], fillOpacity: 0.95 }).addTo(MINI.layer);
      c.on('click', () => selectHole(x.hole));
      c.on('mouseover', (e) => tipShow(e.originalEvent.clientX, e.originalEvent.clientY, (T) => mapTip(T, x)));
      c.on('mouseout', tipHide);
    });
    const icon = L.divIcon({ className: 'hmk', iconSize: [18, 18], html: '<span class="c sel" style="background:' + ST_COLOR[h.status] + '"></span>' });
    L.marker([h.lat, h.lon], { icon, zIndexOffset: 1000, keyboard: false }).addTo(MINI.layer).bindTooltip(h.hole, { permanent: true, direction: 'top', offset: [0, -10], className: 'hlabel sel' });
    setTimeout(() => { if (!MINI.map) return; MINI.map.invalidateSize(); MINI.map.setView([h.lat, h.lon], MINI.z, { animate: false }); }, 0);
    return true;
  }
  function mapTip(T, h) {
    tipHead(T, h.hole); tipRow(T, ST_COLOR[h.status], stLbl(h.status), pgLbl(h.prog) + (h.group ? ' · ' + h.group : ''));
    if (h.planned) tipRow(T, null, fmt(h.drilled, 0) + ' / ' + fmt(h.planned, 0) + ' ' + t('u.m'), t('col.pct') + (h.pct != null ? ' ' + Math.round(h.pct * 100) + '%' : ''));
    if (h.samp) tipRow(T, null, fmtI(h.samp.n), t('col.samples'));
    tipRow(T, null, h.plan ? '✓' : '–', t('col.plan') + (h.plan ? ' · ' + fmtDate(h.plan.date, 'short') : ''));
  }
  function refreshMap(fit) {
    if (MAP.failed) { svgMap(); return; }
    if (!MAP.map) return;
    const L = window.L, box = $('mapBox');
    MAP.layer.clearLayers();
    const fs = new Set(FH.map((h) => h.hole)), pts = [];
    HOLES.filter((h) => h.lon != null && fs.has(h.hole)).sort((a, b) => ST_ORDER.indexOf(a.status) - ST_ORDER.indexOf(b.status)).forEach((h) => {
      const sel = h.hole === SEL, sz = sel ? 18 : 13;
      const icon = L.divIcon({ className: 'hmk', iconSize: [sz, sz], html: '<span class="' + (h.plan ? 'c' : 'd') + (sel ? ' sel' : '') + '" style="background:' + ST_COLOR[h.status] + '"></span>' });
      const m = L.marker([h.lat, h.lon], { icon, zIndexOffset: sel ? 1000 : ST_ORDER.indexOf(h.status) * 10, riseOnHover: true }).addTo(MAP.layer);
      if (sel || STARTED.has(h.status)) m.bindTooltip(h.hole, { permanent: true, direction: 'top', offset: [0, -sz / 2], className: 'hlabel' + (sel ? ' sel' : '') });
      m.on('click', () => selectHole(h.hole));
      m.on('mouseover', (e) => tipShow(e.originalEvent.clientX, e.originalEvent.clientY, (T) => mapTip(T, h)));
      m.on('mouseout', tipHide);
      pts.push([h.lat, h.lon]);
    });
    if (fit) MAP.needFit = true;
    if (MAP.needFit && pts.length && box.clientWidth > 0) { MAP.map.invalidateSize(); MAP.map.fitBounds(L.latLngBounds(pts).pad(0.12), { maxZoom: 15, animate: false }); MAP.needFit = false; }
  }
  function highlightMap() { if (MAP.map) refreshMap(false); else if (MAP.failed) svgMap(); }
  // ArcGIS ачаалагдахгүй үед — энгийн SVG цэгэн зураг
  function svgMap() {
    const box = $('mapBox'); if (!box) return;
    box.innerHTML = '';
    const pts = FH.filter((h) => h.lon != null);
    if (!pts.length) { el('div', { class: 'mapmsg' }, box, t('map.noGeo')); return; }
    const W = box.clientWidth || 640, H = box.clientHeight || 470, pad = 30;
    const xs = pts.map((h) => h.lon), ys = pts.map((h) => h.lat);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const kx = Math.cos((y0 + y1) / 2 * Math.PI / 180), sx = (x1 - x0) * kx || 1e-3, sy = (y1 - y0) || 1e-3;
    const s = Math.min((W - 2 * pad) / sx, (H - 2 * pad) / sy);
    const X = (lon) => pad + ((lon - x0) * kx) * s + (W - 2 * pad - sx * s) / 2, Y = (lat) => H - pad - (lat - y0) * s - (H - 2 * pad - sy * s) / 2;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('c.map') }, box);
    S('rect', { x: 0, y: 0, width: W, height: H, fill: '#0c2131' }, svg);
    pts.sort((a, b) => ST_ORDER.indexOf(a.status) - ST_ORDER.indexOf(b.status)).forEach((h) => {
      const sel = h.hole === SEL, cx = X(h.lon), cy = Y(h.lat);
      const g = S('g', { style: 'cursor:pointer', tabindex: 0 }, svg);
      S('circle', { cx, cy, r: sel ? 8 : 5.5, fill: ST_COLOR[h.status], stroke: sel ? '#ffff00' : '#fff', 'stroke-width': sel ? 3 : 1.5 }, g);
      if (sel || STARTED.has(h.status)) S('text', { x: cx, y: cy - 9, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#fff' }, g, h.hole);
      bindTip(g, (T) => mapTip(T, h)); g.addEventListener('click', () => selectHole(h.hole));
    });
  }

  /* ---------------- 2. Цооногийн бүртгэл ---------------- */
  const HCOLS = [
    { k: 'hole', h: 'col.hole', v: (h) => h.hole }, { k: 'prog', h: 'col.program', v: (h) => PG_ORDER.indexOf(h.prog) * 100 + (h.group ? +String(h.group).replace(/\D/g, '') || 0 : 99) },
    { k: 'status', h: 'col.status', v: (h) => ST_ORDER.indexOf(h.status) }, { k: 'planned', h: 'col.planned', num: 1, v: (h) => h.planned == null ? -1 : h.planned },
    { k: 'drilled', h: 'col.drilled', num: 1, v: (h) => h.drilled == null ? -1 : h.drilled }, { k: 'pct', h: 'col.pct', v: (h) => h.pct == null ? -1 : h.pct },
    { k: 'samples', h: 'col.samples', num: 1, v: (h) => h.samp ? h.samp.n : 0 }, { k: 'sampled', h: 'col.sampled', num: 1, v: (h) => h.samp && h.samp.max != null ? h.samp.max : -1 },
    { k: 'ty', h: 'col.ty', v: (h) => { const x = logInfo(h); return x && x.tyPlan ? x.tyDone / x.tyPlan : -1; } }, { k: 'pltc', h: 'col.pltc', v: (h) => { const x = logInfo(h); return x && x.pltPlan ? x.pltDone / x.pltPlan : -1; } },
    { k: 'last', h: 'col.last', v: (h) => h.lastAct || '' }, { k: 'plan', h: 'col.plan', v: (h) => h.plan ? h.plan.date || '0' : '' }, { k: 'issues', h: 'col.issues', num: 1, v: (h) => (issues().byHole.get(h.hole) || []).length }
  ];
  function holeRows() {
    const q = HS.q.trim().toUpperCase();
    const rows = q ? FH.filter((h) => h.hole.includes(q) || (h.group || '').toUpperCase().includes(q)) : FH.slice();
    const c = HCOLS.find((x) => x.k === HS.key) || HCOLS[2];
    rows.sort((a, b) => { const va = c.v(a), vb = c.v(b); const d = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb)); return (d * HS.dir) || a.hole.localeCompare(b.hole); });
    return rows;
  }
  function pbar(parent, frac) {
    const b = el('span', { class: 'pbar' }, parent); const s = el('span', null, b);
    s.style.width = Math.min(100, Math.round((frac || 0) * 100)) + '%'; s.style.background = frac > 1.05 ? '#f47230' : '#257de0';
  }
  function renderHoles() {
    const rows = holeRows(), iss = issues().byHole;
    $('holesSub').textContent = t('h.count', fmtI(rows.length));
    const wrap = $('holesTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); return; }
    const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    HCOLS.forEach((c) => {
      const th = el('th', { class: ((c.num ? 'num' : '') + (c.k === 'issues' ? ' adm' : '')) || null, scope: 'col', 'aria-sort': HS.key === c.k ? (HS.dir > 0 ? 'ascending' : 'descending') : null }, thr);
      const b = el('button', { class: 'sortb', type: 'button' }, th, t(c.h) + (HS.key === c.k ? (HS.dir > 0 ? ' ▲' : ' ▼') : ''));
      b.addEventListener('click', () => { if (HS.key === c.k) HS.dir = -HS.dir; else { HS.key = c.k; HS.dir = ['last', 'plan', 'pct', 'samples', 'drilled', 'issues', 'ty', 'pltc'].includes(c.k) ? -1 : 1; } renderHoles(); });
    });
    const body = el('tbody', null, tb);
    rows.forEach((h) => {
      const tr = el('tr', { tabindex: 0, class: h.hole === SEL ? 'sel' : null }, body);
      el('td', { class: 'hole' }, tr, h.hole);
      const tp = el('td', { style: 'white-space:nowrap' }, tr, pgLbl(h.prog)); if (h.group) el('span', { class: 'sub' }, tp, h.group);
      stChip(el('td', null, tr), h.status);
      el('td', { class: 'num' }, tr, fmt(h.planned, 0));
      const td = el('td', { class: 'num' }, tr, fmt(h.drilled, 1)); if (h.drill && h.drill.last) el('span', { class: 'sub' }, td, fmtDateAuto(h.drill.last));
      const tc = el('td', { style: 'white-space:nowrap' }, tr); if (h.pct != null) { pbar(tc, h.pct); tc.appendChild(document.createTextNode(Math.round(h.pct * 100) + '%')); } else tc.textContent = '–';
      const ts = el('td', { class: 'num' }, tr, h.samp ? fmtI(h.samp.n) : '–'); if (h.samp && h.samp.crit) el('span', { class: 'sub' }, ts, t('col.crit') + ' ' + fmtI(h.samp.crit));
      el('td', { class: 'num' }, tr, h.samp && h.samp.min != null ? fmt2(h.samp.min) + ' – ' + fmt2(h.samp.max) : '–');
      const lgi = logInfo(h);
      [['tyDone', 'tyPlan', 'shortTy'], ['pltDone', 'pltPlan', 'shortPl']].forEach(([a, b, c]) => {
        const tdl = el('td', { style: 'white-space:nowrap' }, tr);
        if (lgi && lgi[b]) { el('span', null, tdl, fmtI(lgi[a]) + ' / ' + fmtI(lgi[b])); const sb = el('span', { class: 'sub' }, tdl, Math.round(lgi[a] / lgi[b] * 100) + '%'); if (lgi[c]) el('b', { style: 'color:#a1261c;font-weight:700' }, sb, ' · −' + fmtI(lgi[c])); }
        else tdl.textContent = '–';
      });
      el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(h.lastAct));
      const tpdf = el('td', { style: 'white-space:nowrap' }, tr);
      if (h.plan) { el('span', { class: 'pdfok' }, tpdf, '✓ ' + fmtDateAuto(h.plan.date)); if (h.plan.size) el('span', { class: 'sub' }, tpdf, fmtSize(h.plan.size)); } else el('span', { class: 'pdfno' }, tpdf, '–');
      const n = (iss.get(h.hole) || []).length;
      el('td', { class: 'num adm', style: n ? 'color:#b3261e;font-weight:700' : null, title: n ? (iss.get(h.hole) || []).map((x) => t('dq.' + x.id)).join(' · ') : null }, tr, n ? fmtI(n) : '–');
      const go = () => selectHole(h.hole);
      tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  /* ---------------- 3. Төлөвлөгөө харагч ---------------- */
  const PV_RANK = ['drill', 'wo', 'done', 'lab', 'plan', 'other', 'rej'];
  function planList() {
    const q = ($('planSearch').value || '').trim().toUpperCase();
    const has = (h) => !!h.plan || !!logInfo(h);
    return FH.filter((h) => (!q || h.hole.includes(q)) && (PLANF === 'all' || (PLANF === 'pdf' ? !!h.plan : PLANF === 'log' ? !!logInfo(h) : ACTIVE.has(h.status))))
      .sort((a, b) => (has(b) - has(a)) || PV_RANK.indexOf(a.status) - PV_RANK.indexOf(b.status) || a.hole.localeCompare(b.hole));
  }
  function renderPlan() {
    document.querySelectorAll('#planFilter button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === PLANF)));
    const list = planList(), ul = $('planHoles'); ul.innerHTML = '';
    const fn = $('planFnote'), act = F.exStatus.size || F.exProg.size || F.exGroup.size || F.exPdf.size;
    fn.hidden = !act; fn.innerHTML = '';
    if (act) { fn.appendChild(document.createTextNode(t('pv.filtered', fmtI(FH.length), fmtI(HOLES.length)) + ' · ')); const b = el('button', { type: 'button' }, fn, t('clear')); b.addEventListener('click', () => $('clearAll').click()); }
    if (!SEL || !BYH.has(SEL)) { const first = list.find((h) => h.plan || logInfo(h)) || list[0]; SEL = first ? first.hole : null; if (SEL) writeHash(); }
    list.forEach((h) => {
      const li = el('li', null, ul), lg = logInfo(h);
      const b = el('button', { type: 'button', 'aria-current': String(h.hole === SEL), class: h.plan || lg ? null : 'nopdf' }, li);
      el('i', { style: 'background:' + ST_COLOR[h.status] }, b);
      const mid = el('span', null, b, h.hole); el('small', { style: 'display:block' }, mid, stLbl(h.status) + (h.group ? ' · ' + h.group : ''));
      el('small', { style: 'text-align:right' }, b, [lg ? t('lg.log') : '', lg && lg.geo ? t('lg.geoS') : '', h.plan ? 'PDF' : ''].filter(Boolean).join(' · ') || '–');
      b.addEventListener('click', () => { SEL = h.hole; WANT = null; writeHash(); renderPlan(); highlightMap(); });
    });
    const cur = ul.querySelector('[aria-current="true"]'); if (cur && cur.scrollIntoViewIfNeeded) cur.scrollIntoViewIfNeeded(false);
    const h = SEL ? BYH.get(SEL) : null;
    renderInfo(h); showView(h);
  }
  const PDF = { cache: new Map(), cur: null, seq: 0 };
  function setVmsg(html, prog) {
    const v = $('viewer'); let m = $('vmsg');
    if (!m) { m = el('div', { class: 'vmsg', id: 'vmsg' }, v); }
    m.style.display = html == null ? 'none' : 'flex'; m.innerHTML = '';
    if (html == null) return;
    el('div', null, m, html);
    if (prog != null) { const p = el('div', { class: 'prog' }, m); const s = el('span', null, p); s.style.width = Math.round(prog * 100) + '%'; }
  }
  function setLinks(url, name) {
    [$('pvOpen'), $('pvDl')].forEach((a) => { if (url) { a.href = url; a.removeAttribute('aria-disabled'); } else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); } });
    if (url) $('pvDl').setAttribute('download', name); else $('pvDl').removeAttribute('download');
  }
  async function showPdf(h) {
    const v = $('viewer');
    $('pvTitle').textContent = h ? h.hole : '–';
    const old = v.querySelector('iframe');
    if (!h) { if (old) old.remove(); setLinks(null); $('pvMeta').textContent = ''; setVmsg(t('pv.pick')); PDF.cur = null; return; }
    if (!h.plan) { if (old) old.remove(); setLinks(null); $('pvMeta').textContent = ''; setVmsg(t('pv.none')); PDF.cur = null; return; }
    const p = h.plan;
    const meta = () => { $('pvMeta').textContent = p.pages ? t('pv.meta', fmtSize(p.size), fmtI(p.pages), fmtDate(p.date)) : t('pv.metaNoPages', fmtSize(p.size), fmtDate(p.date)); };
    meta();
    if (PDF.cur === p.id && old) return;
    PDF.cur = p.id; const seq = ++PDF.seq;
    if (old) old.remove();
    setLinks(null);
    let url = PDF.cache.get(p.id);
    if (!url) {
      setVmsg(t('pv.loading', ''), 0);
      try {
        const buf = await API.pdf(p, (got, total) => { if (seq === PDF.seq) setVmsg(t('pv.loading', total ? Math.round(got / total * 100) + '%' : fmtSize(got)), total ? got / total : null); });
        const u8 = new Uint8Array(buf);
        if (!(p.size > 0)) p.size = u8.byteLength;
        try { const head = new TextDecoder('latin1').decode(u8.subarray(0, 5)); if (head !== '%PDF-') throw new Error('PDF'); } catch (e) { throw new Error('PDF'); }
        try { const txt = new TextDecoder('latin1').decode(u8); p.pages = (txt.match(/\/Type\s*\/Page[^s]/g) || []).length || null; } catch (e) { /* */ }
        url = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
        PDF.cache.set(p.id, url);
        if (PDF.cache.size > 6) { const k = PDF.cache.keys().next().value; if (k !== p.id) { URL.revokeObjectURL(PDF.cache.get(k)); PDF.cache.delete(k); } }
      } catch (e) { if (seq === PDF.seq) setVmsg(t('pv.err', (e && e.message) || e)); return; }
    }
    if (seq !== PDF.seq) return;
    meta(); renderInfo(h);
    setVmsg(null);
    el('iframe', { src: url + '#view=FitH', title: h.hole, loading: 'eager' }, v);
    setLinks(url, h.hole + '_sampling_plan.pdf');
  }
  function dl(box, pairs) { const d = el('dl', null, box); pairs.forEach(([k, v]) => { if (v == null) return; el('dt', null, d, k); el('dd', null, d, v); }); }
  function renderInfo(h) {
    const box = $('pvInfo'); box.innerHTML = '';
    if (!h) { el('div', { class: 'empty' }, box, t('pv.pick')); return; }
    const hd = el('div', { class: 'hd' }, box); el('h2', null, hd, h.hole); stChip(hd, h.status);
    if (window.ETT && window.ETT.holeLinks) window.ETT.holeLinks(hd, h.hole, 'sample-log');
    if (h.lat != null && h.lon != null) miniMap(box, h);
    else el('p', { class: 'hint', style: 'margin:6px 0 0' }, box, t('i.noLoc'));
    dl(box, [[t('i.program'), pgLbl(h.prog)], [t('i.group'), h.group || null], [t('i.planned'), h.planned != null ? fmt(h.planned, 0) + ' ' + t('u.m') : '–'],
      [t('i.drilled'), h.drilled != null ? fmt(h.drilled, 1) + ' ' + t('u.m') : '–'], [t('i.pct'), h.pct != null ? Math.round(h.pct * 100) + '%' : '–'],
      [t('i.elev'), h.elev != null ? fmt(h.elev, 0) + ' ' + t('u.m') : null], [t('i.azdip'), h.az != null || h.dip != null ? fmt(h.az, 0) + '° / ' + fmt(h.dip, 0) + '°' : null],
      [t('i.coord'), h.lat != null ? h.lat.toFixed(5) + ', ' + h.lon.toFixed(5) : null],
      [t('i.sources'), h.sources.length > 1 ? h.sources.map((s) => pgLbl(s.prog) + ': ' + stLbl(s.status)).join(' · ') : null]]);
    if (h.planned || h.drilled || (h.samp && h.samp.n)) { el('h3', null, box, t('i.col')); const cw = el('div', { class: 'colwrap' }, box); holeColumn(cw, h); }
    el('h3', null, box, t('i.drill'));
    if (h.drill) dl(box, [[t('i.first'), fmtDate(h.drill.first)], [t('i.last'), fmtDate(h.drill.last)], [t('i.days'), fmtI(h.drill.days.size)], [t('i.metres'), fmt(h.drill.metres, 1) + ' ' + t('u.m')]]);
    else el('p', { class: 'hint' }, box, t('i.noDrill'));
    el('h3', null, box, t('i.samp'));
    if (h.samp) {
      dl(box, [[t('i.samples'), fmtI(h.samp.n) + ' ' + t('u.pcs')], [t('i.crit'), fmtI(h.samp.crit)], [t('i.range'), fmt2(h.samp.min) + ' – ' + fmt2(h.samp.max) + ' ' + t('u.m')], [t('i.lastS'), fmtDate(h.samp.last)]]);
      const order = [...UNIT_ORDER, ...[...h.samp.units.keys()].filter((k) => !UNIT_ORDER.includes(k))].filter((k) => h.samp.units.get(k));
      const comp = el('div', { class: 'comp' }, box);
      order.forEach((k) => { const s = el('span', null, comp); s.style.width = (h.samp.units.get(k) / h.samp.n * 100) + '%'; s.style.background = unitColor(k); bindTip(s, (T) => { tipHead(T, k === '__none' ? t('unknown') : unitLbl(k)); tipRow(T, unitColor(k), fmtI(h.samp.units.get(k)), pct(h.samp.units.get(k), h.samp.n)); }); });
      const lg = el('div', { class: 'legend' }, box); order.forEach((k) => { const s = el('span', null, lg); el('i', { style: 'background:' + unitColor(k) }, s); s.appendChild(document.createTextNode((k === '__none' ? '?' : k) + ' ' + fmtI(h.samp.units.get(k)))); });
      el('a', { href: '../rock-sampling/#holes', style: 'display:inline-block;margin-top:8px;font-size:12.5px;font-weight:600' }, box, t('i.rock'));
    } else el('p', { class: 'hint' }, box, t('i.noSamp'));
    el('h3', null, box, t('i.log'));
    const lg = logInfo(h);
    if (lg && lg.ints.length) {
      const d = el('dl', null, box);
      [[t('i.ty'), lg.tyDone, lg.tyPlan], [t('i.plt'), lg.pltDone, lg.pltPlan]].forEach(([k, a, b]) => { el('dt', null, d, k); const dd = el('dd', { style: 'white-space:nowrap' }, d); pbar(dd, b ? a / b : 0); dd.appendChild(document.createTextNode(t('i.ofPlan', fmtI(a), fmtI(b)))); });
      el('dt', null, d, t('i.ints')); el('dd', { style: 'font-weight:500;font-size:12px' }, d, t('i.intsV', fmtI(lg.cnt.done), fmtI(lg.cnt.part), fmtI(lg.cnt.miss), fmtI(lg.cnt.todo)));
      const comp = el('div', { class: 'comp' }, box), tot = lg.cnt.done + lg.cnt.part + lg.cnt.miss + lg.cnt.todo;
      [['done', lg.cnt.done], ['part', lg.cnt.part], ['miss', lg.cnt.miss], ['todo', lg.cnt.todo]].forEach(([k, n]) => { if (!n) return; const sp = el('span', null, comp); sp.style.width = (n / tot * 100) + '%'; sp.style.background = k === 'todo' ? '#dfe5ea' : LST[k][1]; bindTip(sp, (T) => { tipHead(T, t('lg.st.' + k)); tipRow(T, k === 'todo' ? '#dfe5ea' : LST[k][1], fmtI(n), t('i.ints')); }); });
    } else if (lg) el('p', { class: 'hint' }, box, t('lg.metaNoPlan', fmtI(lg.pltDone), fmtI(lg.gt.recs.length)));
    else el('p', { class: 'hint' }, box, LOG.state === 'ok' ? t('i.noLog') : LOG.state === 'none' ? t('lg.none') : LOG.state === 'err' ? t('lg.err', LOG.err) : t('lg.loading'));
    if (lg) {
      const L = lg.L, files = [...new Set(L.src.map((x) => (x.file || '').split('›')[0].trim().split('/').pop()).filter(Boolean))];
      dl(box, [[t('i.logSrc'), files.length ? files.join(', ') : null], [t('i.logUpd'), LOG.item && LOG.item.modified ? fmtDate(ubDate(LOG.item.modified)) : null]]);
    }
    el('h3', null, box, t('i.plan'));
    if (h.plan) dl(box, [[t('i.updated'), fmtDate(h.plan.date)], [t('i.size'), fmtSize(h.plan.size)], [t('i.pages'), h.plan.pages ? fmtI(h.plan.pages) : '…'],
      [t('i.access'), h.plan.access === 'public' ? t('i.public') : h.plan.access === 'org' || h.plan.access === 'shared' ? t('i.org') : t('i.private')]]);
    else el('p', { class: 'hint' }, box, t('pv.none'));
    const ib = el('div', { class: 'adm' }, box);
    el('h3', null, ib, t('i.issues'));
    const is = issues().byHole.get(h.hole) || [];
    if (!is.length) el('p', { class: 'hint ok' }, ib, '✓ ' + t('i.noIssues'));
    else { const ul = el('ul', { class: 'attn' }, ib); is.forEach((x) => { const li = el('li', null, ul); li.innerHTML = sevIcon(x.sev); el('span', null, li, t('dq.' + x.id) + (x.msg ? ' — ' + x.msg : '')); }); }
  }
  // Цооногийн багана: төлөвлөсөн гүн (хүрээ), өрөмдсөн (дүүргэлт), дээж (хэсгийн өнгөөр)
  function holeColumn(host, h, size) {
    const W = (size && size.w) || 120, H = (size && size.h) || 340, m = { t: 10, b: 14, l: 40 }, ph = H - m.t - m.b;
    const maxD = Math.max(10, h.planned || 0, h.drilled || 0, (h.samp && h.samp.max) || 0);
    const { top, ticks } = nice(maxD, 6), y = (d) => m.t + d / top * ph;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': h.hole }, host);
    ticks.forEach((v) => { S('line', { x1: m.l - 4, x2: W - 6, y1: y(v), y2: y(v), stroke: '#eef1f4', 'shape-rendering': 'crispEdges' }, svg); S('text', { x: m.l - 7, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 10.5, fill: '#5b6670' }, svg, fmtI(v)); });
    const cx = m.l + 6, cw = W - m.l - 14;
    if (h.planned) S('rect', { x: cx, y: y(0), width: cw, height: y(h.planned) - y(0), fill: '#f3f6f8', stroke: '#9aa4ad', 'stroke-dasharray': '3 2', rx: 3 }, svg);
    if (h.drilled > 0) S('rect', { x: cx + cw * 0.18, y: y(0), width: cw * 0.64, height: Math.max(1, y(h.drilled) - y(0)), fill: '#cfe2f7', rx: 2 }, svg);
    if (h.samp) {
      const dense = h.samp.recs.length * 2 > ph;
      h.samp.recs.forEach((r) => { if (r.from == null) return; const y0 = y(r.from), hh = Math.max(dense ? 1 : 2, y(r.to != null ? r.to : r.from + 0.3) - y0); S('rect', { x: cx + cw * 0.18, y: y0, width: cw * 0.64, height: hh, fill: unitColor(r.unit) }, svg); });
    }
    if (h.drilled > 0) { S('line', { x1: cx - 3, x2: cx + cw + 3, y1: y(h.drilled), y2: y(h.drilled), stroke: '#257de0', 'stroke-width': 2 }, svg); }
    if (!size) {
      const lg = el('div', { class: 'legend' }, host);
      [['#f3f6f8', t('lg.planned'), '#9aa4ad'], ['#cfe2f7', t('lg.drilled')], [unitColor('IR'), t('col.samples')]].forEach(([c, l, b]) => { const s = el('span', null, lg); const i = el('i', null, s); i.style.background = c; if (b) i.style.border = '1px dashed ' + b; s.appendChild(document.createTextNode(l)); });
    }
    return svg;
  }

  /* ---------------- 3б. Лог баганууд (Strater маягаар) ----------------
     Өгөгдөл: байгууллагын хаалттай Excel файл (CONFIG.logTitle) — LITH, ZONE, TRIG, GT, PLT, PLAN, SOURCES, WARNINGS.
     GT дээжийг шууд бүртгэлээс (байвал) авна, үгүй бол Excel-ийн GT хүснэгтээс. */
  const LOG = { state: 'idle', by: new Map(), warn: [], item: null, err: '', seq: 0 };
  const xv = (v) => { if (v == null) return null; if (typeof v === 'object' && !(v instanceof Date)) { if (v.result != null) return v.result; if (v.richText) return v.richText.map((r) => r.text).join(''); if (v.text != null) return v.text; return null; } return v; };
  const xs = (v) => { v = xv(v); if (v == null) return null; const s = String(v).trim(); return s || null; };
  const xn = (v) => num(xv(v));
  const xc = (v) => { const s = xs(v); return s ? s.toUpperCase().replace(/\s+/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, '') || null : null; };
  function logBlank() { return { lith: [], zone: [], trig: [], gt: [], plt: [], plan: [], src: [], warn: [] }; }
  async function parseLogXlsx(buf) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const by = new Map(), warn = [];
    const get = (h) => { let L = by.get(h); if (!L) { L = logBlank(); by.set(h, L); } return L; };
    const each = (name, fn) => { const ws = wb.getWorksheet(name); if (!ws) return; ws.eachRow((r, i) => { if (i > 1) fn(r.values); }); };
    const iv = (r, fn) => { const h = normHole(xs(r[1])), f = xn(r[2]), tt = xn(r[3]); if (!h || f == null || tt == null || tt < f) return; fn(get(h), f, tt); };
    each('LITH', (r) => iv(r, (L, f, tt) => L.lith.push({ f, t: tt, c: xc(r[4]), seam: xs(r[5]), grain: xs(r[6]) })));
    each('ZONE', (r) => iv(r, (L, f, tt) => { const z = xs(r[4]); if (z) L.zone.push({ f, t: tt, z }); }));
    each('TRIG', (r) => iv(r, (L, f, tt) => L.trig.push({ f, t: tt, c: xc(r[4]) })));
    each('GT', (r) => iv(r, (L, f, tt) => L.gt.push({ f, t: tt, id: xs(r[4]), c: xc(r[5]) })));
    each('PLT', (r) => iv(r, (L, f, tt) => L.plt.push({ f, t: tt, id: xs(r[4]), c: xc(r[5]), wth: xs(r[6]), A: xn(r[7]), D: xn(r[8]), Ad: xn(r[9]), Aw: xn(r[10]), Dd: xn(r[11]), Dw: xn(r[12]), Am: xs(r[13]), Dm: xs(r[14]) })));
    each('PLAN', (r) => iv(r, (L, f, tt) => L.plan.push({ f, t: tt, ty: Math.max(0, xn(r[4]) || 0), plt: Math.max(0, xn(r[5]) || 0), note: xs(r[6]) })));
    each('SOURCES', (r) => { const h = normHole(xs(r[1])); if (h) get(h).src.push({ tbl: xs(r[2]), file: xs(r[3]), n: xn(r[4]), mod: xs(r[5]) }); });
    each('WARNINGS', (r) => { const h = normHole(xs(r[1])), m = xs(r[2]); if (!m) return; if (h) get(h).warn.push(m); else warn.push(m); });
    const same = (a, b) => a && Math.abs(a.f - b.f) < 1e-6 && Math.abs(a.t - b.t) < 1e-6;
    by.forEach((L) => {
      ['lith', 'zone', 'trig', 'gt', 'plt', 'plan'].forEach((k) => L[k].sort((a, b) => a.f - b.f || a.t - b.t));
      // Strater: нэг интервал хоёр бүсэд хуваагдсан бол ижил гүнтэй хоёр мөр байдаг — нэгтгэнэ
      const plan = [];
      L.plan.forEach((p) => { const last = plan[plan.length - 1]; if (same(last, p)) { last.ty += p.ty; last.plt += p.plt; last.parts.push(p); if (p.note && last.note !== p.note) last.note = last.note ? last.note + ' · ' + p.note : p.note; } else plan.push(Object.assign({}, p, { parts: [p] })); });
      L.plan = plan;
      const zone = [];
      L.zone.forEach((z) => { const last = zone[zone.length - 1]; if (same(last, z)) { if (!last.zs.includes(z.z)) last.zs.push(z.z); } else zone.push({ f: z.f, t: z.t, z: z.z, zs: [z.z] }); });
      L.zone = zone;
      let pe = -1e9, ov = 0; L.plan.forEach((p) => { if (p.f < pe - 1e-6) ov++; pe = Math.max(pe, p.t); });
      if (ov) L.warn.push('PLAN: ' + ov + (LANG === 'en' ? ' partly overlapping intervals' : ' интервал хэсэгчлэн давхцсан'));
    });
    return { by, warn };
  }
  async function loadLog(isRefresh) {
    if (!API || !API.findLog) return;
    const seq = ++LOG.seq;
    if (LOG.state !== 'ok') { LOG.state = 'loading'; refreshLogUI(); }
    try {
      const item = await API.findLog(CONFIG.logTitle);
      if (seq !== LOG.seq) return;
      if (!item) { LOG.state = 'none'; LOG.by = new Map(); LOG.item = null; }
      else if (!(isRefresh && LOG.state === 'ok' && LOG.item && LOG.item.id === item.id && LOG.item.modified === item.modified)) {
        const res = await parseLogXlsx(await API.file(item));
        if (seq !== LOG.seq) return;
        LOG.by = res.by; LOG.warn = res.warn; LOG.item = item; LOG.state = 'ok';
      }
    } catch (e) { if (seq !== LOG.seq) return; console.warn('log', e); LOG.state = 'err'; LOG.err = (e && e.message) || String(e); }
    if (LOG.state === 'ok') {   // лог өгөгдөлтэй ч жагсаалтад байхгүй цооногийг нэмнэ
      let added = 0;
      LOG.by.forEach((L, hole) => { if (BYH.has(hole) || !(L.trig.length || L.plan.length || L.lith.length)) return; const b = blank(hole); b.drilled = null; b.pct = null; b.lastAct = null; b.started = false; BYH.set(hole, b); added++; });
      if (added) { HOLES = [...BYH.values()].sort((a, b) => a.hole.localeCompare(b.hole)); renderFilters(); compute(); }
    }
    if (WANT && BYH.has(WANT)) { SEL = WANT; writeHash(); }
    WANT = null;
    LOG.seq2 = (LOG.seq2 || 0) + 1; ISSUES = null; refreshLogUI();
  }
  function refreshLogUI() { if (!HOLES.length) return; ISSUES = null; renderTab(); }

  /* ---------------- Геофизикийн каротаж (ETT_geophys_data) ----------------
     Логтой зэрэг, түүнийг хүлээлгүй ачаална. Нэрээр нь хайж, id+modified-оор кэшэлнэ. */
  const GEO = { state: 'idle', by: new Map(), item: null, err: '', seq: 0 };
  let GEO_ON = store.get('sl_log_geo', '1') !== '0';
  const CURVE_KEYS = ['gamma_api', 'ssd_gcc', 'lsd_gcc', 'res_shallow_ohmm', 'res_deep_ohmm', 'caliper_mm', 'sonic60_usm', 'sonic80_usm', 'sonic100_usm'];
  const GC = { gamma: '#1b7f4e', ssd: '#c0392b', lsd: '#1f5fbf', rsh: '#e67e22', rdp: '#6c3ce0', cal: '#0c2839', s60: '#c0392b', s80: '#1f5fbf', s100: '#1d7a3e', ac: '#9b1c1c', dev: '#0c2839', wl: '#0e8fbf' };
  const GSCALE = {
    gamma: { min: 0, max: 300 }, den: { min: 0.5, max: 4 }, res: { min: 1, max: 10000, log: true },
    cal: { min: 50, max: 400 }, son: { min: 200, max: 800 }, ac: { min: 0, max: 90 }, dev: { min: 0, max: 10 }
  };
  const cellNum = (v) => { v = xv(v); if (v == null || v === '') return null; if (typeof v === 'number') return isFinite(v) ? v : null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
  const geoText = (v) => { v = xv(v); if (v == null || v === '') return null; if (v instanceof Date && !isNaN(v)) return v.toISOString().slice(0, 10); const s = String(v).trim(); return s || null; };
  function geoSheet(wb, name) { return wb.getWorksheet(name) || wb.worksheets.find((w) => String(w.name || '').toLowerCase() === name) || null; }
  function geoHead(ws) { const m = {}; ws.getRow(1).eachCell((c, i) => { const s = xs(c.value); if (s) m[String(s).toLowerCase()] = i; }); return m; }
  function packNum(rows, fields) {
    rows.sort((a, b) => a.d - b.d);
    const n = rows.length, out = { d: new Float64Array(n) };
    fields.forEach((k) => { out[k] = new Float64Array(n); });
    rows.forEach((row, i) => { out.d[i] = row.d; fields.forEach((k) => { const v = row[k]; out[k][i] = v == null || v <= -998 ? NaN : v; }); });   // -999 = хэмжилтгүй
    return out;
  }
  async function parseGeoXlsx(buf) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const by = new Map();
    const get = (h) => { let g = by.get(h); if (!g) { g = { curves: null, ac: [], dev: null, meta: null, n: 0, maxD: 0 }; by.set(h, g); } return g; };
    const bump = (g, d) => { if (d > g.maxD) g.maxD = d; };
    const wsC = geoSheet(wb, 'curves');
    if (wsC) {
      const m = geoHead(wsC), tmp = new Map();
      wsC.eachRow((row, i) => {
        if (i === 1) return;
        const v = row.values, h = normHole(xs(v[m.hole_id || 1])), d = cellNum(v[m.depth_m || 2]);
        if (!h || d == null) return;
        const rec = { d }; CURVE_KEYS.forEach((k) => { rec[k] = m[k] ? cellNum(v[m[k]]) : null; });
        let a = tmp.get(h); if (!a) { a = []; tmp.set(h, a); } a.push(rec);
      });
      tmp.forEach((rows, h) => { const g = get(h); g.curves = packNum(rows, CURVE_KEYS); g.n += rows.length; bump(g, g.curves.d[g.curves.d.length - 1] || 0); });
    }
    const wsA = geoSheet(wb, 'ac');
    if (wsA) {
      const m = geoHead(wsA);
      wsA.eachRow((row, i) => {
        if (i === 1) return;
        const v = row.values, h = normHole(xs(v[m.hole_id || 1])), d = cellNum(v[m.depth_m || 2]);
        if (!h || d == null || d < 0) return;
        const g = get(h); g.ac.push({ d, az: m.dip_azimuth_deg ? cellNum(v[m.dip_azimuth_deg]) : null, dip: m.dip_deg ? cellNum(v[m.dip_deg]) : null }); g.n++; bump(g, d);
      });
      by.forEach((g) => g.ac.sort((a, b) => a.d - b.d));
    }
    const wsD = geoSheet(wb, 'deviation');
    if (wsD) {
      const m = geoHead(wsD), tmp = new Map();
      wsD.eachRow((row, i) => {
        if (i === 1) return;
        const v = row.values, h = normHole(xs(v[m.hole_id || 1])), d = cellNum(v[m.depth_m || 2]);
        if (!h || d == null) return;
        const rec = { d, az: m.azimuth_deg ? cellNum(v[m.azimuth_deg]) : null, tilt: m.tilt_deg ? cellNum(v[m.tilt_deg]) : null };
        let a = tmp.get(h); if (!a) { a = []; tmp.set(h, a); } a.push(rec);
      });
      tmp.forEach((rows, h) => { const g = get(h); g.dev = packNum(rows, ['az', 'tilt']); g.n += rows.length; bump(g, g.dev.d[g.dev.d.length - 1] || 0); });
    }
    const wsH = geoSheet(wb, 'holes');
    if (wsH) {
      const m = geoHead(wsH);
      wsH.eachRow((row, i) => {
        if (i === 1) return;
        const v = row.values, h = normHole(xs(v[m.hole_id || 1])); if (!h) return;
        const g = get(h);
        g.meta = {
          water: m.water_level_m ? cellNum(v[m.water_level_m]) : null,
          company: m.service_company ? geoText(v[m.service_company]) : null,
          date: m.log_date ? geoText(v[m.log_date]) : null,
          notes: m.notes ? geoText(v[m.notes]) : null
        };
        if (m.curve_depth_max_m) bump(g, cellNum(v[m.curve_depth_max_m]) || 0);
      });
    }
    return by;
  }
  async function loadGeo(isRefresh) {
    if (!API || !API.findLog) return;
    const seq = ++GEO.seq;
    if (GEO.state !== 'ok') { GEO.state = 'loading'; if (HOLES.length) refreshLogUI(); }
    try {
      const item = await API.findLog(CONFIG.geoTitle);
      if (seq !== GEO.seq) return;
      if (!item) { GEO.state = 'none'; GEO.by = new Map(); GEO.item = null; }
      else if (!(isRefresh && GEO.state === 'ok' && GEO.item && GEO.item.id === item.id && GEO.item.modified === item.modified)) {
        const by = await parseGeoXlsx(await API.file(item));
        if (seq !== GEO.seq) return;
        GEO.by = by; GEO.item = { id: item.id, modified: item.modified }; GEO.state = 'ok';
      }
    } catch (e) { if (seq !== GEO.seq) return; console.warn('geo', e); GEO.state = 'err'; GEO.err = (e && e.message) || String(e); }
    refreshLogUI();
  }
  function geoNote(h) {
    const n = $('lgGeoNote'); if (!n) return;
    if (!GEO_ON || !h || viewMode(h) !== 'log') { n.hidden = true; return; }
    if (GEO.state === 'idle' || GEO.state === 'loading') { n.hidden = false; n.textContent = t('lg.geoLoad'); return; }
    if (GEO.state === 'err') { n.hidden = false; n.textContent = t('lg.geoErr', GEO.err); return; }
    if (GEO.state === 'ok' && !(GEO.by.get(h.hole) && GEO.by.get(h.hole).n)) { n.hidden = false; n.textContent = t('lg.noGeo'); return; }
    n.hidden = true;
  }
  function gtRecs(h, L) {
    const live = h.samp ? h.samp.recs.filter((r) => r.from != null) : [];
    if (live.length) return { src: 'live', recs: live.map((r) => ({ f: r.from, t: r.to != null && r.to > r.from ? r.to : r.from, id: r.id, c: r.lith ? String(r.lith).toUpperCase() : null, unit: r.unit, zone: r.zone, str: r.str, wth: r.wth })).sort((a, b) => a.f - b.f) };
    return { src: 'xl', recs: L ? L.gt : [] };
  }
  const midD = (r) => (r.f + r.t) / 2;
  const ST_RANK = ['miss', 'part', 'cur', 'todo', 'done', 'na'];
  const worstSt = (a, b) => (ST_RANK.indexOf(a) <= ST_RANK.indexOf(b) ? a : b);
  function logInfo(h) {
    if (!h || (LOG.state !== 'ok' && LOG.state !== 'none')) return null;
    const L0 = LOG.state === 'ok' ? LOG.by.get(h.hole) : null;
    const gp = GEO_ON && GEO.state === 'ok' ? GEO.by.get(h.hole) : null;
    const hasL = !!(L0 && (L0.trig.length || L0.plan.length || L0.lith.length || L0.plt.length));
    const hasG = !!(gp && gp.n);
    if (!hasL && !hasG) return null;
    const L = L0 || logBlank();
    const n = h.samp ? h.samp.n : 0;
    const gseq = (GEO_ON ? '1' : '0') + ':' + (GEO.seq || 0) + ':' + (GEO.state || '');
    if (h._lg && h._lg.seq === LOG.seq2 && h._lg.gseq === gseq && h._lg.n === n && h._lg.d === h.drilled) return h._lg.v;
    const gt = gtRecs(h, L);
    const maxT = (a) => a.reduce((m, r) => Math.max(m, r.t), 0);
    const reach = Math.max(h.drilled || 0, maxT(L.trig), maxT(L.plt), maxT(gt.recs));
    const bottom = Math.max(10, reach, maxT(L.lith), maxT(L.zone), maxT(L.plan), hasG ? gp.maxD : 0);
    const cnt = (arr, f, tt) => { let c = 0; for (const r of arr) { const m = midD(r); if (m >= f && m < tt) c++; } return c; };
    const state = (plan, done, f, tt) => plan <= 0 ? 'na' : done >= plan ? 'done' : reach < f + 0.01 ? 'todo' : reach < tt - 0.01 ? 'cur' : done > 0 ? 'part' : 'miss';
    const ints = L.plan.map((p, i) => {
      const tyD = cnt(gt.recs, p.f, i === L.plan.length - 1 ? p.t + 1e-6 : p.t), plD = cnt(L.plt, p.f, i === L.plan.length - 1 ? p.t + 1e-6 : p.t);
      const sTy = state(p.ty, tyD, p.f, p.t), sPl = state(p.plt, plD, p.f, p.t);
      return Object.assign({}, p, { tyD, plD, sTy, sPl, st: worstSt(sTy, sPl) });
    });
    const bad = (s) => s === 'part' || s === 'miss';
    const c = { done: 0, part: 0, miss: 0, todo: 0 };
    ints.forEach((x) => { if (x.st === 'na') return; c[x.st === 'cur' ? 'todo' : x.st]++; });
    const v = { L, gt, reach, bottom, ints, cnt: c, geo: hasG ? gp : null,
      tyPlan: ints.reduce((a, x) => a + x.ty, 0), pltPlan: ints.reduce((a, x) => a + x.plt, 0), tyDone: gt.recs.length, pltDone: L.plt.length,
      shortTy: ints.reduce((a, x) => a + (bad(x.sTy) ? x.ty - x.tyD : 0), 0), shortPl: ints.reduce((a, x) => a + (bad(x.sPl) ? x.plt - x.plD : 0), 0),
      shortN: ints.filter((x) => bad(x.sTy) || bad(x.sPl)).length };
    h._lg = { seq: LOG.seq2 || 0, gseq, n, d: h.drilled, v };
    return v;
  }
  function domLith(arr, f, tt) {
    const m = new Map(); arr.forEach((r) => { const o = Math.min(tt, r.t) - Math.max(f, r.f); if (o > 0 && r.c) m.set(r.c, (m.get(r.c) || 0) + o); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]).join(', ');
  }
  // Point load: Is(50) ойролцоо (ISRM): D — De²=D², A — De²=4·W·D/π; F=(De/50)^0.45
  function is50(type, P, diam, w) {
    if (!(P > 0) || !(diam > 0)) return null;
    let De2;
    if (type === 'D') De2 = diam * diam; else { if (!(w > 0)) return null; De2 = 4 * diam * w / Math.PI; }
    return P * 1000 / De2 * Math.pow(Math.sqrt(De2) / 50, 0.45);
  }

  // Strater-ийн литологийн өнгө, хээ (PDF-ээс авсан)
  const LSTY = {
    SO: ['#996633', 'dots'], 'SC-OM': ['#996633', 'dots'], LO: ['#4b00d2'], CL: ['#ff2a2a'], KL: ['#ffccff'], SD: ['#fff2b3', 'dots'], SA: ['#fff2b3', 'dots'],
    SS: ['#ffff99', 'dots'], ST: ['#99cccc', 'dash'], MS: ['#c8c8c8', 'hline'], MD: ['#c8c8c8', 'dash'], BMS: ['#f2f2f2', 'hline'],
    CG: ['#ff80ff', 'circ'], GV: ['#ff9933', 'dots'], CO: ['#111111'], 'CO-PY': ['#111111', 'ydots'], WE: ['#4d4d4d', 'dots'],
    ZM: ['#ffffff', 'diag'], ZT: ['#d6ecec', 'diag'], ZC: ['#bdbdbd', 'diag'], XM: ['#606060'], XT: ['#4f7f7f'], XS: ['#a3a35c'],
    TF: ['#b8e08a', 'vee'], AND: ['#88c830'], RH: ['#f4a6a6', 'vee'], RHY: ['#f4a6a6', 'vee'], EW: ['#d9c29a', 'dots'],
    GAS: ['#cfe3f3'], GT: ['#d8b48c', 'dots'], FT: ['#e57373', 'diag'], BR: ['#c8a2c8', 'circ'], SI: ['#c98a4b'], OB: ['#bfa58a']
  };
  const lsty = (c) => (!c ? ['#f1f3f5'] : LSTY[c] || LSTY[c.replace(/[^A-Z-]/g, '')] || ['#e3e7eb']);
  const isDark = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 110; };
  let LGID = 0;
  function patFill(P, code) {
    const [c, p] = lsty(code);
    if (!p) return c;
    const id = P.pre + code.replace(/[^A-Za-z0-9]/g, '_');
    if (!P.done.has(id)) {
      P.done.add(id);
      const ink = p === 'ydots' ? '#ffd400' : isDark(c) ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.55)';
      const pat = (w, hh) => { const pt = S('pattern', { id, patternUnits: 'userSpaceOnUse', width: w, height: hh }, P.defs); S('rect', { width: w, height: hh, fill: c }, pt); return pt; };
      let pt;
      if (p === 'dots' || p === 'ydots') { pt = pat(6, 6); S('circle', { cx: 1.5, cy: 1.5, r: 0.75, fill: ink }, pt); S('circle', { cx: 4.5, cy: 4.5, r: 0.75, fill: ink }, pt); }
      else if (p === 'dash') { pt = pat(10, 6); S('path', { d: 'M1 1.5h4M6 4.5h4', stroke: ink, 'stroke-width': 0.9 }, pt); }
      else if (p === 'hline') { pt = pat(6, 4); S('path', { d: 'M0 2h6', stroke: ink, 'stroke-width': 0.7 }, pt); }
      else if (p === 'circ') { pt = pat(10, 10); S('circle', { cx: 3, cy: 3, r: 1.8, fill: 'none', stroke: ink, 'stroke-width': 0.7 }, pt); S('circle', { cx: 8, cy: 8, r: 1.8, fill: 'none', stroke: ink, 'stroke-width': 0.7 }, pt); }
      else if (p === 'diag') { pt = pat(6, 6); S('path', { d: 'M-1 7L7 -1M-1 1L1 -1M5 7L7 5', stroke: '#000', 'stroke-width': 1.2 }, pt); }
      else if (p === 'vee') { pt = pat(10, 8); S('path', { d: 'M2 2l2 3 2-3', fill: 'none', stroke: ink, 'stroke-width': 0.8 }, pt); }
    }
    return 'url(#' + id + ')';
  }
  const LST = { done: ['#e6f3e9', '#1d6f42'], part: ['#fff3d6', '#8a5a00'], miss: ['#fde4e1', '#a1261c'], cur: ['#e6f0fb', '#1f5fbf'], todo: ['#ffffff', '#8a949d'], na: ['#f6f7f9', '#9aa4ad'] };
  const PLT_C = '#7b2fbe', TY_C = '#1f5fbf', GT_C = '#e53935';
  const LCOLS = [['depth', 50], ['lith', 56], ['zone', 60], ['trig', 56], ['gt', 74], ['plt', 78], ['pplt', 66], ['pty', 66], ['note', 104]];
  const GCOLS = [['gamma', 84], ['den', 86], ['res', 90], ['cal', 68], ['son', 86], ['ac', 88], ['dev', 68]];
  const GKEYS = GCOLS.map((c) => c[0]);
  // Аль замыг харуулах (хэрэглэгчийн сонголт) — анхдагчаар каверномер, хазайлтаас бусад
  let GEO_TRK = new Set(String(store.get('sl_geo_trk', 'gamma,den,res,son,ac')).split(',').filter((k) => GKEYS.includes(k)));
  const anyFin = (a) => { if (!a) return false; for (let i = 0; i < a.length; i++) if (isFinite(a[i])) return true; return false; };
  // Тухайн цооногт өгөгдөлтэй замууд
  function geoAvail(g) {
    if (!g) return [];
    if (g._av) return g._av;
    const cv = g.curves, out = [];
    if (cv && anyFin(cv.gamma_api)) out.push('gamma');
    if (cv && (anyFin(cv.ssd_gcc) || anyFin(cv.lsd_gcc))) out.push('den');
    if (cv && (anyFin(cv.res_shallow_ohmm) || anyFin(cv.res_deep_ohmm))) out.push('res');
    if (cv && anyFin(cv.caliper_mm)) out.push('cal');
    if (cv && (anyFin(cv.sonic60_usm) || anyFin(cv.sonic80_usm) || anyFin(cv.sonic100_usm))) out.push('son');
    if (g.ac && g.ac.some((p) => p.dip != null && isFinite(p.dip))) out.push('ac');
    if (g.dev && anyFin(g.dev.tilt)) out.push('dev');
    g._av = out; return out;
  }
  const geoKeys = (g) => geoAvail(g).filter((k) => GEO_TRK.has(k));
  // Цооног бүрийн өгөгдлөөс масштаб (1–99 хувь, «гоё» тоо руу дугуйлсан)
  function niceNum(x, up) {
    if (!(x > 0)) return 0;
    const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p;
    const steps = up ? [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] : [10, 8, 6, 5, 4, 3, 2.5, 2, 1.5, 1.2, 1];
    const s = up ? steps.find((v) => v >= f - 1e-9) : steps.find((v) => v <= f + 1e-9);
    return s * p;
  }
  function qnt(arrs, lo, hi) {
    const v = [];
    arrs.forEach((a) => { if (!a) return; const step = Math.max(1, Math.floor(a.length / 20000)); for (let i = 0; i < a.length; i += step) if (isFinite(a[i])) v.push(a[i]); });
    if (v.length < 5) return null;
    v.sort((a, b) => a - b);
    return [v[Math.floor(lo * (v.length - 1))], v[Math.floor(hi * (v.length - 1))]];
  }
  function geoScales(g) {
    if (g._sc) return g._sc;
    const cv = g.curves || {}, S0 = {};
    const lin = (k, arrs, fb, zero, pad) => {
      const q = qnt(arrs, 0.01, 0.99); if (!q) { S0[k] = fb; return; }
      let lo = q[0], hi = q[1]; const span = Math.max(hi - lo, Math.abs(hi) * 0.05, 1e-6);
      lo -= span * (pad || 0.08); hi += span * (pad || 0.08);
      let min = zero ? 0 : (lo > 0 ? niceNum(lo, false) : Math.floor(lo)), max = niceNum(hi, true);
      if (!(max > min)) { S0[k] = fb; return; }
      // Тайлбарт дугуй тоо: нягтад 0.1-ээр
      if (k === 'den') { min = Math.floor(lo * 10) / 10; max = Math.ceil(hi * 10) / 10; }
      S0[k] = { min, max };
    };
    lin('gamma', [cv.gamma_api], GSCALE.gamma, true);
    lin('den', [cv.ssd_gcc, cv.lsd_gcc], GSCALE.den, false, 0.05);
    lin('cal', [cv.caliper_mm], GSCALE.cal, false, 0.1);
    lin('son', [cv.sonic60_usm, cv.sonic80_usm, cv.sonic100_usm], GSCALE.son, false, 0.05);
    const qr = qnt([cv.res_shallow_ohmm, cv.res_deep_ohmm].map((a) => a && a.map((x) => (x > 0 ? x : NaN))), 0.01, 0.99);
    S0.res = qr ? { min: Math.pow(10, Math.floor(Math.log10(qr[0]))), max: Math.pow(10, Math.ceil(Math.log10(qr[1]) + 1e-9)), log: true } : GSCALE.res;
    if (S0.res.max / S0.res.min < 10) S0.res.max = S0.res.min * 100;
    S0.ac = GSCALE.ac;
    const qd = g.dev ? qnt([g.dev.tilt], 0, 1) : null;
    S0.dev = { min: 0, max: Math.max(2, niceNum(qd ? qd[1] * 1.15 : 10, true)) };
    g._sc = S0; return S0;
  }
  function activeCols(geo) {
    if (!geo) return LCOLS;
    const keys = geoKeys(geo), out = [];
    LCOLS.forEach((c) => { out.push(c); if (c[0] === 'trig') GCOLS.forEach((g) => { if (keys.includes(g[0])) out.push(g); }); });
    return out;
  }
  function logLayout(W, geo) {
    const cols = activeCols(geo), keys = geo ? geoKeys(geo) : [];
    const base = cols.reduce((a, c) => a + c[1], 0); let extra = Math.max(0, W - base);
    const hasG = keys.length > 0;
    const note = Math.min(extra * (hasG ? 0.2 : 0.45), hasG ? 140 : 220); extra -= note;
    let share;
    if (hasG) {
      // Геофизикийн замуудад илүүдлийн 65%, лог багануудад 35%
      const gs = { gamma: 1, den: 1, res: 1, cal: 0.7, son: 1, ac: 0.9, dev: 0.7 }, tot = keys.reduce((a, k) => a + gs[k], 0);
      share = { lith: 0.09, trig: 0.09, zone: 0.04, gt: 0.06, plt: 0.04, pplt: 0.015, pty: 0.015 };
      keys.forEach((k) => { share[k] = 0.65 * gs[k] / tot; });
    } else share = { lith: 0.25, trig: 0.25, zone: 0.12, gt: 0.14, plt: 0.12, pplt: 0.06, pty: 0.06 };
    const C = {}; let x = 0;
    cols.forEach(([k, w]) => { const ww = Math.floor(w + (k === 'note' ? note : 0) + (share[k] || 0) * extra); C[k] = { x, w: ww }; x += ww; });
    C.W = x; C._cols = cols; C._g = keys; return C;
  }
  const scaleNum = (spec, n) => (spec.log ? (n >= 1000 ? (n / 1000) + 'k' : String(n)) : (Math.abs(n) < 10 && n % 1 ? n.toFixed(1) : String(Math.round(n * 100) / 100)));
  function xTrack(c, spec, v) {
    if (v == null || !isFinite(v)) return null;
    let t;
    if (spec.log) { if (!(v > 0)) return null; t = (Math.log10(v) - Math.log10(spec.min)) / (Math.log10(spec.max) - Math.log10(spec.min)); }
    else t = (v - spec.min) / (spec.max - spec.min);
    t = Math.max(0, Math.min(1, t));
    return c.x + 3 + t * (c.w - 6);
  }
  // Муруйн шугам (минDy-ээс бага алхмыг алгасна, өгөгдөлгүй хэсэгт тасарна)
  function polyRuns(depth, value, y, xAt, minDy) {
    const runs = []; let cur = null, lastY = -1e9;
    const n = depth.length;
    for (let i = 0; i < n; i++) {
      const v = value[i];
      const X = isFinite(v) ? xAt(v) : null;
      if (X == null) { cur = null; continue; }
      const Y = y(depth[i]);
      const brk = i + 1 < n && !isFinite(value[i + 1]);
      if (cur && i < n - 1 && !brk && Y - lastY < minDy) continue;
      if (!cur) { cur = []; runs.push(cur); }
      cur.push([X, Y]); lastY = Y;
    }
    return runs;
  }
  const runsPath = (runs) => runs.map((r) => 'M' + r.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')).join('');
  const runsFill = (runs, x0) => runs.filter((r) => r.length > 1).map((r) => 'M' + x0.toFixed(1) + ' ' + r[0][1].toFixed(1) + 'L' + r.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'L' + x0.toFixed(1) + ' ' + r[r.length - 1][1].toFixed(1) + 'Z').join('');
  function nearestIdx(arr, d, tol) {
    const n = arr.length; if (!n) return -1;
    let lo = 0, hi = n - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < d) lo = m + 1; else hi = m; }
    let best = lo;
    if (lo > 0 && Math.abs(arr[lo - 1] - d) < Math.abs(arr[lo] - d)) best = lo - 1;
    return Math.abs(arr[best] - d) <= tol ? best : -1;
  }
  const gfmt = (v, d) => (v == null || !isFinite(v) ? '–' : Number(v).toFixed(d));
  // Тухайн гүн дэх бүх харагдаж буй муруйн утга нэг дор
  function geoTip(T, key, d, g) {
    tipHead(T, (d < 100 ? d.toFixed(2) : d.toFixed(1)) + ' ' + t('u.m'));
    const keys = geoKeys(g), cv = g.curves, i = cv ? nearestIdx(cv.d, d, 0.16) : -1;
    const val = (k) => (i < 0 ? null : cv[k][i]);
    const rd = (v) => gfmt(v, v >= 100 ? 0 : 1);
    if (key === 'wl' && g.meta) { tipRow(T, GC.wl, g.meta.water != null ? gfmt(g.meta.water, 2) + ' ' + t('u.m') : '–', t('lg.wl')); return; }
    keys.forEach((k) => {
      if (k === 'gamma') tipRow(T, GC.gamma, gfmt(val('gamma_api'), 1), t('lc.gamma') + ', API');
      else if (k === 'den') tipRow(T, GC.ssd, gfmt(val('ssd_gcc'), 2) + ' / ' + gfmt(val('lsd_gcc'), 2), t('lc.den') + ' SSD / LSD, ' + t('lc.denU'));
      else if (k === 'res') tipRow(T, GC.rsh, rd(val('res_shallow_ohmm')) + ' / ' + rd(val('res_deep_ohmm')), t('lc.res') + ' ' + t('lg.rsh') + ' / ' + t('lg.rdp') + ', ' + t('lc.resU'));
      else if (k === 'cal') tipRow(T, GC.cal, gfmt(val('caliper_mm'), 1), t('lc.cal') + ', ' + t('lc.calU'));
      else if (k === 'son') tipRow(T, GC.s80, [val('sonic60_usm'), val('sonic80_usm'), val('sonic100_usm')].map((v) => gfmt(v, 0)).join(' / '), t('lc.son') + ' 60 / 80 / 100, ' + t('lc.sonU'));
      else if (k === 'ac') {
        let best = -1, bd = 1e9; g.ac.forEach((p, ix) => { const dd = Math.abs(p.d - d); if (dd < bd) { bd = dd; best = ix; } });
        const p = best >= 0 && bd <= 0.8 ? g.ac[best] : null;
        if (p) tipRow(T, GC.ac, gfmt(p.dip, 0) + '° → ' + gfmt(p.az, 0) + '°', t('lg.pick') + ' (' + t('lg.dip') + ' → ' + t('lg.az') + ') @ ' + gfmt(p.d, 2) + ' ' + t('u.m'));
        else if (key === 'ac') tipRow(T, GC.ac, '–', t('lg.pick'));
      } else if (k === 'dev') {
        const dv = g.dev, j = dv ? nearestIdx(dv.d, d, Math.max(0.5, (dv.d[1] - dv.d[0]) || 5)) : -1;
        tipRow(T, GC.dev, j < 0 ? '–' : gfmt(dv.tilt[j], 2) + '° · ' + gfmt(dv.az[j], 0) + '°', t('lg.tilt') + ' · ' + t('lg.az'));
      }
    });
    if (g.meta && g.meta.water != null && Math.abs(d - g.meta.water) < 1) tipRow(T, GC.wl, gfmt(g.meta.water, 2) + ' ' + t('u.m'), t('lg.wl'));
  }
  function paintGeo(svg, C, g, ctx) {
    const keys = C._g || []; if (!keys.length) return;
    const y = ctx.y, yb = ctx.yb, P = ctx.P, minDy = 0.7, SC = geoScales(g);
    const clip = (k) => { const id = P.pre + 'gc' + k, c = C[k]; const cp = S('clipPath', { id }, P.defs); S('rect', { x: c.x + 1, y: y(0), width: Math.max(1, c.w - 2), height: Math.max(1, yb - y(0)) }, cp); return 'url(#' + id + ')'; };
    const track = (k) => {
      const c = C[k], gg = S('g', { 'clip-path': clip(k) }, svg);
      S('rect', { x: c.x, y: y(0), width: c.w, height: Math.max(1, yb - y(0)), fill: '#fbfcfb' }, gg);
      // босоо туслах шугам (4 хуваалт)
      if (!(SC[k] && SC[k].log)) for (let q = 1; q < 4; q++) { const x = c.x + 3 + q * (c.w - 6) / 4; S('line', { x1: x, x2: x, y1: y(0), y2: yb, stroke: '#edf1ee', 'stroke-width': 0.7 }, gg); }
      return gg;
    };
    const has = (k) => keys.includes(k);
    const stroke = (parent, depth, values, spec, color, c, fill) => {
      if (!depth || !depth.length || !values) return;
      const runs = polyRuns(depth, values, y, (v) => xTrack(c, spec, v), minDy);
      if (fill) { const f = runsFill(runs, c.x + 3); if (f) S('path', { d: f, fill, stroke: 'none' }, parent); }
      const d = runsPath(runs);
      if (d) S('path', { d, fill: 'none', stroke: color, 'stroke-width': 1.3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, parent);
    };
    const cv = g.curves;
    if (has('gamma')) stroke(track('gamma'), cv.d, cv.gamma_api, SC.gamma, GC.gamma, C.gamma, 'rgba(27,127,78,.16)');
    if (has('den')) { const den = track('den'); stroke(den, cv.d, cv.ssd_gcc, SC.den, GC.ssd, C.den); stroke(den, cv.d, cv.lsd_gcc, SC.den, GC.lsd, C.den); }
    if (has('res')) {
      const res = track('res');
      for (let p = Math.round(Math.log10(SC.res.min)) + 1; p < Math.log10(SC.res.max) - 1e-6; p++) { const x = xTrack(C.res, SC.res, Math.pow(10, p)); if (x != null) S('line', { x1: x, x2: x, y1: y(0), y2: yb, stroke: '#e3e8ec', 'stroke-width': 0.7 }, res); }
      stroke(res, cv.d, cv.res_shallow_ohmm, SC.res, GC.rsh, C.res); stroke(res, cv.d, cv.res_deep_ohmm, SC.res, GC.rdp, C.res);
    }
    if (has('cal')) stroke(track('cal'), cv.d, cv.caliper_mm, SC.cal, GC.cal, C.cal);
    if (has('son')) { const son = track('son'); stroke(son, cv.d, cv.sonic60_usm, SC.son, GC.s60, C.son); stroke(son, cv.d, cv.sonic80_usm, SC.son, GC.s80, C.son); stroke(son, cv.d, cv.sonic100_usm, SC.son, GC.s100, C.son); }
    if (has('ac')) {
      const acg = track('ac');
      g.ac.forEach((p) => {
        if (p.dip == null || !isFinite(p.dip)) return;
        const x = xTrack(C.ac, SC.ac, p.dip), yy = y(p.d);
        const a = (p.az || 0) * Math.PI / 180, dx = Math.sin(a) * 10, dy = -Math.cos(a) * 10;
        S('line', { x1: x, y1: yy, x2: x + dx, y2: yy + dy, stroke: '#1a1a1a', 'stroke-width': 1.1 }, acg);
        S('circle', { cx: x, cy: yy, r: 2.4, fill: GC.ac, stroke: '#fff', 'stroke-width': 0.6 }, acg);
      });
    }
    if (has('dev')) stroke(track('dev'), g.dev.d, g.dev.tilt, SC.dev, GC.dev, C.dev);
    // Hover-ийн бүс: бүх замд нэг
    const x0 = C[keys[0]].x, x1 = C[keys[keys.length - 1]].x + C[keys[keys.length - 1]].w;
    keys.forEach((k) => S('rect', { x: C[k].x, y: y(0), width: C[k].w, height: Math.max(1, yb - y(0)), fill: 'rgba(0,0,0,0)', 'data-geo': k }, svg));
    if (g.meta && g.meta.water != null && g.meta.water >= 0) {
      const yy = Math.round(y(g.meta.water)) + 0.5;
      S('line', { x1: x0, x2: x1, y1: yy, y2: yy, stroke: GC.wl, 'stroke-width': 1.4, 'stroke-dasharray': '4 3', 'pointer-events': 'none' }, svg);
      txt(svg, x0 + 4, yy - 3, t('lg.wl') + ' ' + gfmt(g.meta.water, 1), { 'font-size': 9, 'font-weight': 700, fill: GC.wl, 'pointer-events': 'none' });
    }
  }
  function tickStep(ppm) { for (const s of [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500]) if (s * ppm >= 40) return s; return 1000; }
  const shortId = (id) => { if (!id) return ''; const m = /(\d+)\s*$/.exec(String(id)); return m ? m[1].slice(-3).padStart(3, '0') : String(id).slice(-4); };
  const f1 = (v) => (v == null || !isFinite(v) ? '–' : Number(v).toFixed(1));
  const wrapTxt = (s, cw) => { const out = []; let ln = ''; String(s).split(/\s+/).forEach((w) => { const nx = ln ? ln + ' ' + w : w; if (nx.length > cw && ln) { out.push(ln); ln = w; } else ln = nx; }); if (ln) out.push(ln); return out; };
  function txt(parent, x, yy, s, a) { return S('text', Object.assign({ x, y: yy }, a || {}), parent, s); }
  const HALO = (dk) => ({ stroke: dk ? '#000' : '#fff', 'stroke-width': 2.4, 'paint-order': 'stroke', 'stroke-linejoin': 'round' });
  function zoneKey(z) {
    const s = String(z).trim(), u = s.toUpperCase(), first = u.split(/\s+/)[0];
    if (['MR', 'IR', 'IF', 'MF', 'IB'].includes(first)) return { k: first, lbl: first };
    if (/^(OB|OVERBURDEN|COVER)$/.test(first)) return { k: 'OV', lbl: first === 'OB' ? 'OB' : s };
    if (/^(S\d|SEAM)/.test(u)) return { k: 'CO', lbl: s.replace(/^SEAM\s*/i, 'S') };
    return { k: null, lbl: s };
  }

  // Лог зурах: part = 'head' | 'body' | 'all'
  function logSvg(h, info, o) {
    const C = logLayout(o.W, o.tracks), W = C.W, ppm = o.ppm, HDR = o.hdr || (C._g && C._g.length ? 74 : 58), pad = 12;
    const top = o.part === 'all' ? HDR : 0;
    const bodyH = o.part === 'head' ? 0 : Math.ceil(info.bottom * ppm) + pad + 26;
    const H = o.part === 'head' ? HDR : top + bodyH;
    const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, class: o.part === 'body' ? 'lgb' : null, 'font-family': "Inter, 'Segoe UI', Arial, sans-serif", role: 'img', 'aria-label': h.hole });
    const items = [], P = { defs: S('defs', null, svg), pre: 'lg' + (++LGID) + '-', done: new Set() };
    const hit = (node, build) => { node.setAttribute('data-k', items.length); items.push(build); return node; };
    S('rect', { width: W, height: H, fill: '#fff' }, svg);
    // ---- толгой
    if (o.part !== 'body') {
      const GK = C._g || [], tall = GK.length > 0, SC = tall ? geoScales(o.tracks) : null;
      const GH = { gamma: ['lc.gamma', 'lc.gammaU'], den: ['lc.den', 'lc.denU'], res: ['lc.res', 'lc.resU'], cal: ['lc.cal', 'lc.calU'], son: ['lc.son', 'lc.sonU'], ac: ['lc.ac', 'lc.acU'], dev: ['lc.dev', 'lc.devU'] };
      const hd = [['depth', 'lc.depth', 'lc.depthS', null], ['lith', 'lc.lith', 'lc.lithS', null], ['zone', 'lc.zone', 'lc.zoneS', null], ['trig', 'lc.trig', 'lc.trigS', null]];
      GK.forEach((k) => hd.push([k, GH[k][0], GH[k][1], k]));
      hd.push(['gt', 'lc.gt', 'lc.gtS', null], ['plt', 'lc.plt', 'lc.pltS', null], ['pplt', 'lc.pplt', 'lc.ppltS', null], ['pty', 'lc.pty', 'lc.ptyS', null], ['note', 'lc.note', null, null]);
      S('rect', { x: C.pplt.x, y: 0, width: C.pty.x + C.pty.w - C.pplt.x, height: HDR, fill: '#f7f8fb' }, svg);
      if (tall) { const a0 = C[GK[0]], a1 = C[GK[GK.length - 1]]; S('rect', { x: a0.x, y: 0, width: a1.x + a1.w - a0.x, height: HDR, fill: '#f3f8f4' }, svg); }
      hd.forEach(([k, a, b, sc]) => {
        const c = C[k], cx = c.x + c.w / 2, col = k === 'pplt' ? PLT_C : k === 'pty' ? TY_C : '#0c2839';
        txt(svg, cx, b ? (tall ? 16 : 23) : (tall ? 28 : 32), t(a), { 'text-anchor': 'middle', 'font-size': tall && sc ? 10.5 : 11.5, 'font-weight': 700, fill: col });
        if (b) txt(svg, cx, tall ? 30 : 38, t(b), { 'text-anchor': 'middle', 'font-size': 9, fill: '#5b6670' });
        if (sc && SC[sc]) {
          // масштаб: зүүн ирмэгт доод, баруун ирмэгт дээд утга
          txt(svg, c.x + 4, 46, (SC[sc].log ? 'log ' : '') + scaleNum(SC[sc], SC[sc].min), { 'font-size': 8, fill: '#33404a' });
          txt(svg, c.x + c.w - 4, 46, scaleNum(SC[sc], SC[sc].max), { 'text-anchor': 'end', 'font-size': 8, fill: '#33404a' });
        }
        if (c.x > 0) S('line', { x1: c.x + 0.5, x2: c.x + 0.5, y1: 6, y2: HDR, stroke: '#c9d2da' }, svg);
      });
      if (tall) {
        const sw = (x, y, color, label) => { S('line', { x1: x, x2: x + 8, y1: y, y2: y, stroke: color, 'stroke-width': 2 }, svg); txt(svg, x + 10, y + 3, label, { 'font-size': 7.5, fill: '#33404a' }); };
        if (C.gamma && GK.includes('gamma')) sw(C.gamma.x + 4, 62, GC.gamma, 'GR');
        if (GK.includes('den')) { sw(C.den.x + 4, 62, GC.ssd, 'SSD'); sw(C.den.x + C.den.w / 2, 62, GC.lsd, 'LSD'); }
        if (GK.includes('res')) { sw(C.res.x + 4, 62, GC.rsh, 'S'); sw(C.res.x + C.res.w / 2, 62, GC.rdp, 'D'); }
        if (GK.includes('son')) { sw(C.son.x + 3, 62, GC.s60, '60'); sw(C.son.x + C.son.w * 0.36, 62, GC.s80, '80'); sw(C.son.x + C.son.w * 0.68, 62, GC.s100, '100'); }
      }
      S('line', { x1: C.plt.x + C.plt.w / 2 + 0.5, x2: C.plt.x + C.plt.w / 2 + 0.5, y1: HDR - 22, y2: HDR, stroke: '#e4e9ee' }, svg);
      txt(svg, C.plt.x + C.plt.w / 4, HDR - 5, 'A', { 'text-anchor': 'middle', 'font-size': 9, fill: PLT_C, 'font-weight': 700 });
      txt(svg, C.plt.x + C.plt.w * 3 / 4, HDR - 5, 'D', { 'text-anchor': 'middle', 'font-size': 9, fill: PLT_C, 'font-weight': 700 });
      S('line', { x1: 0, x2: W, y1: HDR - 0.5, y2: HDR - 0.5, stroke: '#8d99a4' }, svg);
      if (o.part === 'head') return { svg, items };
    }
    const y = (d) => top + pad + d * ppm;
    const yb = y(info.bottom);
    // ---- тор, гүний тэнхлэг (тууз ээлжлэн)
    const st = tickStep(ppm), minor = st * ppm / 5 >= 7 ? st / 5 : st * ppm / 2 >= 7 ? st / 2 : 0;
    const gGrid = S('g', null, svg);
    for (let d = 0, i = 0; d < info.bottom; d += st, i++) if (i % 2) S('rect', { x: 0, y: y(d), width: C.depth.w, height: Math.min(st, info.bottom - d) * ppm, fill: '#f4f6f8' }, gGrid);
    if (minor) for (let d = 0; d <= info.bottom + 1e-6; d += minor) { const yy = Math.round(y(d)) + 0.5; S('line', { x1: C.depth.w - 4, x2: C.depth.w, y1: yy, y2: yy, stroke: '#9aa4ad' }, gGrid); }
    for (let d = 0; d <= info.bottom + 1e-6; d += st) {
      const yy = Math.round(y(d)) + 0.5;
      S('line', { x1: C.depth.w - 8, x2: C.depth.w, y1: yy, y2: yy, stroke: '#5b6670' }, gGrid);
      S('line', { x1: C.lith.x, x2: C.pplt.x, y1: yy, y2: yy, stroke: '#eef1f4' }, gGrid);
      txt(gGrid, C.depth.w - 11, yy + 3.6, fmtI(d), { 'text-anchor': 'end', 'font-size': 11, 'font-weight': d % (st * 5) === 0 ? 700 : 400, fill: '#33404a' });
    }
    if (o.tracks && C._g && C._g.length) paintGeo(svg, C, o.tracks, { y, yb, P });
    // ---- төлөвлөгөөний интервал (PLT хийх, ТҮ, тэмдэглэл)
    const gPlan = S('g', null, svg), gLines = S('g', null, svg);
    let prevEnd = -1e9, lastNote = -1e9;
    const hline = (yy, strong) => {
      const r = Math.round(yy) + 0.5;
      S('line', { x1: C.pplt.x, x2: C.note.x, y1: r, y2: r, stroke: strong ? '#8d99a4' : '#c9d2da', 'stroke-width': 0.8 }, gLines);
      S('line', { x1: C.note.x, x2: W, y1: r, y2: r, stroke: '#e4e9ee', 'stroke-width': 0.8 }, gLines);
    };
    info.ints.forEach((p, i) => {
      const f = Math.max(p.f, prevEnd); prevEnd = Math.max(prevEnd, p.t);
      if (p.t - f <= 1e-6) return;
      const y0 = y(f), y1 = y(p.t), hh = y1 - y0;
      const g = S('g', null, gPlan);
      [['pplt', p.sPl, p.plt, p.plD, PLT_C], ['pty', p.sTy, p.ty, p.tyD, TY_C]].forEach(([k, s, plan, done, col]) => {
        const c = C[k], cx = c.x + c.w / 2, cy = y0 + hh / 2;
        S('rect', { x: c.x + 1, y: y0, width: c.w - 1, height: Math.max(0.5, hh), fill: LST[s][0] }, g);
        if (s === 'na') { if (hh >= 14) txt(g, cx, cy + 4, '–', { 'text-anchor': 'middle', 'font-size': 11, fill: '#b5bec6' }); return; }
        if (hh >= 36) {
          txt(g, cx, cy + 1, fmtI(plan), { 'text-anchor': 'middle', 'font-size': 16, 'font-style': 'italic', fill: col });
          txt(g, cx, cy + 16, (s === 'done' ? '✓ ' : '') + fmtI(done) + ' / ' + fmtI(plan), { 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: LST[s][1] });
        } else if (hh >= 13) txt(g, cx, cy + 3.6, fmtI(done) + ' / ' + fmtI(plan), { 'text-anchor': 'middle', 'font-size': Math.min(10.5, hh - 2.5), 'font-weight': 700, fill: LST[s][1] });
      });
      // тэмдэглэл: дутагдал + Excel-ийн тэмдэглэл — интервалынхаа дотор, давхцахгүй
      const lines = [];
      const shTy = (p.sTy === 'part' || p.sTy === 'miss') ? p.ty - p.tyD : 0, shPl = (p.sPl === 'part' || p.sPl === 'miss') ? p.plt - p.plD : 0;
      if (shTy || shPl) lines.push({ s: [shTy ? t('lg.shortTy', shTy) : '', shPl ? t('lg.shortPlt', shPl) : ''].filter(Boolean).join(' · '), c: LST.miss[1], b: 1 });
      if (p.note) wrapTxt(p.note, Math.max(8, Math.floor((C.note.w - 12) / 5.7))).forEach((ln) => lines.push({ s: ln, c: '#33404a' }));
      let ly = Math.max(y0 + 13, lastNote + 13);
      for (const l of lines) { if (ly > y1 - 3) break; txt(g, C.note.x + 7, ly, l.s, { 'font-size': 10, fill: l.c, 'font-weight': l.b ? 700 : 400 }); lastNote = ly; ly += 12.5; }
      hline(y0, true); if (i === info.ints.length - 1 || p.t >= info.bottom - 1e-6) hline(y1, true);
      hit(S('rect', { x: C.pplt.x, y: y0, width: W - C.pplt.x, height: Math.max(3, hh), fill: 'rgba(0,0,0,0)' }, g), (T) => {
        tipHead(T, fmt2(p.f) + ' – ' + fmt2(p.t) + ' ' + t('u.m') + ' · ' + fmt(p.t - p.f, 1) + ' ' + t('u.m'));
        tipRow(T, LST[p.sTy][1], fmtI(p.tyD) + ' / ' + fmtI(p.ty), t('lc.pty') + ' · ' + t('lg.st.' + p.sTy));
        tipRow(T, LST[p.sPl][1], fmtI(p.plD) + ' / ' + fmtI(p.plt), 'PLT · ' + t('lg.st.' + p.sPl));
        if (p.parts && p.parts.length > 1) tipRow(T, null, p.parts.map((x) => x.ty + '/' + x.plt).join(' + '), t('lg.parts'));
        const dl_ = domLith(info.L.trig, p.f, p.t); if (dl_) tipRow(T, null, dl_, t('col.lith'));
        if (p.note) el('div', { class: 'tr' }, T, p.note);
      });
    });
    // ---- литологийн багана (Lith, Trigtek)
    const intervals = (arr, c, opt) => {
      const g = S('g', null, svg); let lastL = -1e9;
      arr.forEach((r) => {
        const y0 = y(r.f), hh = Math.max(0.6, y(r.t) - y0), codes = (r.c || '').split('/').filter(Boolean);
        const gg = S('g', null, g);
        if (codes.length > 1) codes.slice(0, 2).forEach((cd, i) => S('rect', { x: c.x + 1 + i * (c.w - 1) / 2, y: y0, width: (c.w - 1) / 2, height: hh, fill: patFill(P, cd) }, gg));
        else S('rect', { x: c.x + 1, y: y0, width: c.w - 1, height: hh, fill: patFill(P, codes[0] || '') }, gg);
        if (hh >= 2.5) S('line', { x1: c.x + 1, x2: c.x + c.w, y1: y0 + 0.25, y2: y0 + 0.25, stroke: 'rgba(0,0,0,.45)', 'stroke-width': 0.5 }, gg);
        const cy = y0 + hh / 2;
        if (hh >= 12 && r.c && cy - lastL >= 13) {
          lastL = cy;
          const dk = isDark(lsty(codes[0])[0]), lbl = r.c.length * 6.4 > c.w - 6 ? codes[0] : r.c;
          const nm = hh >= 34 && codes.length === 1 && LITH_NAME[codes[0]] ? LITH_NAME[codes[0]][LANG] : '';
          const nmFit = nm && nm.length * 5.4 <= c.w - 6 ? nm : nm && c.w >= 40 ? nm.slice(0, Math.max(3, Math.floor((c.w - 10) / 5.4))) + '.' : '';
          txt(gg, c.x + c.w / 2, cy + (nmFit ? -1 : 3.8), lbl, Object.assign({ 'text-anchor': 'middle', 'font-size': Math.min(11, hh - 1), 'font-weight': 600, fill: dk ? '#fff' : '#111' }, HALO(dk)));
          if (nmFit) txt(gg, c.x + c.w / 2, cy + 11, nmFit, Object.assign({ 'text-anchor': 'middle', 'font-size': 9, fill: dk ? '#fff' : '#33404a' }, HALO(dk)));
        }
        hit(gg, (T) => {
          tipHead(T, (opt.name ? opt.name + ' · ' : '') + (r.c || '?') + ' — ' + lithName(r.c));
          tipRow(T, lsty(codes[0])[0], fmt2(r.f) + ' – ' + fmt2(r.t), t('lg.depthR') + ', ' + t('u.m'));
          tipRow(T, null, fmt2(r.t - r.f), t('lg.thk') + ', ' + t('u.m'));
          if (r.seam) tipRow(T, null, r.seam, t('lg.seam'));
          if (r.grain) tipRow(T, null, r.grain, t('lg.grain'));
        });
      });
      S('line', { x1: c.x + c.w - 0.5, x2: c.x + c.w - 0.5, y1: y(0), y2: yb, stroke: '#5b6670', 'stroke-width': 0.6 }, g);
      return g;
    };
    intervals(info.L.lith, C.lith, { name: t('lc.lith') });
    intervals(info.L.trig, C.trig, { name: t('lc.trig') });
    // ---- ZONE: бүсийн тууз + давхаргын (seam) нэр
    const gz = S('g', null, svg); let lastZ = -1e9;
    info.L.zone.forEach((r) => {
      const zs = (r.zs || [r.z]).map(zoneKey), y0 = y(r.f), hh = Math.max(0.6, y(r.t) - y0);
      const gg = S('g', null, gz), w = (C.zone.w - 1) / zs.length;
      zs.forEach((z, i) => {
        const col = z.k ? unitColor(z.k) : GRAY;
        S('rect', { x: C.zone.x + 1 + i * w, y: y0, width: w, height: hh, fill: col, 'fill-opacity': 0.18 }, gg);
        S('rect', { x: C.zone.x + 1 + i * w, y: y0, width: 3.5, height: hh, fill: col }, gg);
      });
      if (hh >= 3) S('line', { x1: C.zone.x + 1, x2: C.zone.x + C.zone.w, y1: y0 + 0.25, y2: y0 + 0.25, stroke: 'rgba(0,0,0,.25)', 'stroke-width': 0.5 }, gg);
      const ly = y0 + Math.min(hh / 2, 18) + 3.6;
      if (hh >= 11 && ly - lastZ >= 13) { lastZ = ly; txt(gg, C.zone.x + 8, ly, zs.map((z) => z.lbl).join('/'), { 'font-size': 10, 'font-weight': 700, fill: '#0c2839' }); }
      hit(gg, (T) => { tipHead(T, (r.zs || [r.z]).join(' · ')); zs.forEach((z) => { if (z.k) tipRow(T, unitColor(z.k), z.k, unitLbl(z.k)); }); tipRow(T, null, fmt2(r.f) + ' – ' + fmt2(r.t), t('lg.depthR') + ', ' + t('u.m')); tipRow(T, null, fmt2(r.t - r.f), t('lg.thk') + ', ' + t('u.m')); });
    });
    let lastSeam = -1e9;
    info.L.lith.forEach((r) => {
      if (!r.seam) return; const y0 = y(r.f), y1 = y(r.t), cy = (y0 + y1) / 2;
      if (y1 - y0 < 4 || cy - lastSeam < 13) return; lastSeam = cy;
      txt(gz, C.zone.x + C.zone.w - 4, cy + 3.6, r.seam, Object.assign({ 'text-anchor': 'end', 'font-size': 9.5, 'font-weight': 700, fill: '#111' }, HALO(false)));
    });
    // ---- GT дээж
    const gg2 = S('g', null, svg); let lastG = -1e9;
    info.gt.recs.forEach((r) => {
      const y0 = y(r.f), hh = Math.max(2.5, y(r.t) - y0), cy = y0 + hh / 2;
      const g = S('g', null, gg2), lab = cy - lastG >= 12;
      S('rect', { x: C.gt.x + 5, y: y0, width: 8, height: hh, rx: 1, fill: GT_C, stroke: '#7f1d1d', 'stroke-width': 0.4 }, g);
      if (lab) {
        const two = hh >= 26;   // томруулсан үед гүнийг нэмж бичнэ
        lastG = cy + (two ? 6 : 0);
        S('line', { x1: C.gt.x + 13, x2: C.gt.x + 16, y1: cy, y2: cy, stroke: '#9aa4ad' }, g);
        txt(g, C.gt.x + 18, cy + (two ? -1.5 : 3.4), shortId(r.id), { 'font-size': 9.5, 'font-weight': 600, fill: '#33404a' }); if (r.c) txt(g, C.gt.x + 41, cy + (two ? -1.5 : 3.4), r.c, { 'font-size': 9.5, fill: '#5b6670' });
        if (two) txt(g, C.gt.x + 18, cy + 9.5, fmt2(r.f) + '–' + fmt2(r.t), { 'font-size': 8.5, fill: '#5b6670' });
      }
      S('rect', { x: C.gt.x + 1, y: Math.min(y0, cy - 4), width: C.gt.w - 2, height: Math.max(8, hh), fill: 'rgba(0,0,0,0)' }, g);
      hit(g, (T) => {
        tipHead(T, (r.id || t('lc.gt')));
        tipRow(T, GT_C, fmt2(r.f) + ' – ' + fmt2(r.t), t('lg.depthR') + ', ' + t('u.m'));
        if (r.c) tipRow(T, lsty(r.c)[0], r.c, lithName(r.c));
        if (r.unit) tipRow(T, unitColor(r.unit), r.unit, unitLbl(r.unit));
        if (r.str) tipRow(T, null, r.str, t('lg.str'));
        if (r.wth) tipRow(T, null, r.wth, t('lg.wth'));
      });
    });
    // ---- PLT (A, D эвдрэлийн ачаалал, кН)
    const gp = S('g', null, svg); let lastP = -1e9; const half = C.plt.w / 2;
    info.L.plt.forEach((r) => {
      const yy = y(midD(r)), g = S('g', null, gp);
      S('line', { x1: C.plt.x + 1, x2: C.plt.x + 5, y1: yy, y2: yy, stroke: PLT_C, 'stroke-width': 1.2 }, g);
      if (yy - lastP >= 11.5) {
        lastP = yy;
        txt(g, C.plt.x + half - 6, yy + 3.4, f1(r.A), { 'text-anchor': 'end', 'font-size': 9.5, fill: PLT_C, 'font-variant-numeric': 'tabular-nums' });
        txt(g, C.plt.x + C.plt.w - 6, yy + 3.4, f1(r.D), { 'text-anchor': 'end', 'font-size': 9.5, fill: PLT_C, 'font-variant-numeric': 'tabular-nums' });
      } else S('circle', { cx: C.plt.x + 9, cy: yy, r: 1.2, fill: PLT_C, 'fill-opacity': 0.55 }, g);
      S('rect', { x: C.plt.x + 1, y: yy - 4, width: C.plt.w - 2, height: 8, fill: 'rgba(0,0,0,0)' }, g);
      hit(g, (T) => {
        tipHead(T, 'PLT' + (r.id ? ' · ' + r.id : '') + ' · ' + fmt2(r.f) + '–' + fmt2(r.t) + ' ' + t('u.m'));
        const iA = is50('A', r.A, r.Ad, r.Aw), iD = is50('D', r.D, r.Dd, r.Dw);
        tipRow(T, PLT_C, r.A != null ? f1(r.A) + ' kN' : '–', t('lg.A') + (iA != null ? ' · ' + t('lg.is50', fmt2(iA)) : '') + (r.Am ? ' · ' + t('lg.fail') + ' ' + r.Am : ''));
        tipRow(T, PLT_C, r.D != null ? f1(r.D) + ' kN' : '–', t('lg.D') + (iD != null ? ' · ' + t('lg.is50', fmt2(iD)) : '') + (r.Dm ? ' · ' + t('lg.fail') + ' ' + r.Dm : ''));
        if (r.c) tipRow(T, lsty(r.c)[0], r.c, lithName(r.c));
        if (r.wth) tipRow(T, null, r.wth, t('lg.wth'));
        if (iA != null || iD != null) { el('div', { class: 'sepl' }, T); el('div', { style: 'font-size:11px;color:#5b6670' }, T, t('lg.calc')); }
      });
    });
    // ---- баганын хүрээ
    Object.keys(C).forEach((k) => { if (k === 'W' || !C[k].x) return; S('line', { x1: C[k].x + 0.5, x2: C[k].x + 0.5, y1: top, y2: yb + 8, stroke: k === 'pplt' ? '#8d99a4' : '#c9d2da' }, svg); });
    S('line', { x1: C.plt.x + half + 0.5, x2: C.plt.x + half + 0.5, y1: top, y2: yb + 8, stroke: '#f0f2f4' }, svg);
    S('line', { x1: 0, x2: W, y1: Math.round(yb) + 0.5, y2: Math.round(yb) + 0.5, stroke: '#5b6670' }, svg);
    txt(svg, C.depth.w - 11, Math.round(yb) + 15, fmt(info.bottom, 1), { 'text-anchor': 'end', 'font-size': 10, 'font-weight': 700, fill: '#0c2839' });
    // ---- өрөмдсөн гүн
    if (h.drilled > 0) {
      const yy = Math.round(y(h.drilled)) + 0.5;
      S('line', { x1: C.lith.x, x2: W, y1: yy, y2: yy, stroke: '#257de0', 'stroke-width': 1.6, 'stroke-dasharray': '6 3' }, svg);
      txt(svg, W - 6, yy - 5, '▼ ' + t('lg.drilled', fmt(h.drilled, 1)), Object.assign({ 'text-anchor': 'end', 'font-size': 10.5, 'font-weight': 700, fill: '#257de0' }, HALO(false)));
    }
    // ---- курсорын шугам
    let cross = null;
    if (o.part === 'body') {
      cross = S('g', { style: 'display:none', 'pointer-events': 'none' }, svg);
      S('line', { x1: C.lith.x, x2: W, y1: 0, y2: 0, stroke: '#0c2839', 'stroke-opacity': 0.55, 'stroke-dasharray': '2 2' }, cross);
      S('rect', { x: 1, y: -9, width: C.depth.w - 3, height: 18, rx: 4, fill: '#0c2839' }, cross);
      txt(cross, C.depth.w / 2, 3.8, '', { 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#fff' });
    }
    return { svg, items, cross, y0: top + pad, ppm, C };
  }

  /* ---------- Лог харагч: масштаб, тойм зураг (navigator) ---------- */
  let VIEW = store.get('sl_pv_view', 'log') === 'pdf' ? 'pdf' : 'log';
  const SCALES = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];   // 1:N, 96 dpi дэлгэц
  let LGLEG = store.get('sl_log_leg', '1') !== '0';   // тайлбар нээлттэй эсэх
  const PX_M = 3779.5;                                   // 1 м = 3779.5 px (1:1)
  const LV = { sc: (() => { const v = +store.get('sl_log_sc2', 200); return v === 0 || SCALES.includes(v) ? v : 200; })(), hole: null, used: 0, y0: 0, hdr: 58, onScroll: null };
  function viewMode(h) {
    const hasLog = !!logInfo(h), logPending = LOG.state === 'idle' || LOG.state === 'loading';
    let m = VIEW;
    if (h && m === 'log' && !hasLog && !logPending && h.plan) m = 'pdf';
    if (h && m === 'pdf' && !h.plan && (hasLog || logPending)) m = 'log';
    return m;
  }
  function showView(h) {
    const m = viewMode(h);
    document.querySelectorAll('#pvMode button').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.v === m)); b.disabled = b.dataset.v === 'pdf' ? !(h && h.plan) : false; });
    $('pvPdfActs').hidden = m !== 'pdf'; $('pvLogActs').hidden = m !== 'log';
    $('viewer').classList.toggle('lg', m === 'log');
    if (m === 'log') { const old = $('viewer').querySelector('iframe'); if (old) old.remove(); PDF.cur = null; PDF.seq++; showLog(h); }
    else { clearLog(); showPdf(h); }
  }
  // Геофизикийн замын сонголт (чипүүд) ба өргөн горим
  let LG_WIDE = store.get('sl_lg_wide', '1') !== '0';
  function setWide(on) {
    document.body.classList.toggle('lg-wide', !!on);
    const b = $('lgWide'); if (b) b.setAttribute('aria-pressed', String(!!on));
  }
  function renderTrk(info) {
    const box = $('lgTrk'), wb = $('lgWide'); if (!box) return;
    const g = info && info.geo, av = GEO_ON && g ? geoAvail(g) : [];
    if (wb) wb.hidden = !av.length;
    setWide(av.length > 0 && LG_WIDE);
    box.hidden = !av.length; box.innerHTML = '';
    if (!av.length) return;
    el('span', { class: 'lab' }, box, t('lg.trk'));
    const NM = { gamma: 'lc.gamma', den: 'lc.den', res: 'lc.res', cal: 'lc.cal', son: 'lc.son', ac: 'lc.ac', dev: 'lc.dev' }, CL = { gamma: GC.gamma, den: GC.ssd, res: GC.rdp, cal: GC.cal, son: GC.s80, ac: GC.ac, dev: GC.dev };
    av.forEach((k) => {
      const on = GEO_TRK.has(k);
      const b = el('button', { type: 'button', 'aria-pressed': String(on), title: t('lg.trkT') }, box);
      el('i', { style: 'background:' + CL[k] }, b); b.appendChild(document.createTextNode(t(NM[k])));
      b.addEventListener('click', () => {
        if (GEO_TRK.has(k)) GEO_TRK.delete(k); else GEO_TRK.add(k);
        store.set('sl_geo_trk', [...GEO_TRK].join(','));
        const h = SEL && BYH.get(SEL); if (h && viewMode(h) === 'log') showLog(h);
      });
    });
  }
  function clearLog() { const v = $('viewer'); v.querySelectorAll('.lgs,.lgnav').forEach((n) => n.remove()); v.classList.remove('nav'); $('lgLegend').hidden = true; LV.hole = null; const n = $('lgGeoNote'); if (n) n.hidden = true; const tk = $('lgTrk'); if (tk) tk.hidden = true; setWide(false); }
  function showLog(h, anchor) {
    const v = $('viewer');
    $('pvTitle').textContent = h ? h.hole : '–';
    const msg = (m) => { clearLog(); $('pvMeta').textContent = ''; $('lgScale').textContent = ''; setVmsg(m); };
    if (!h) return msg(t('pv.pick'));
    if (LOG.state === 'idle' || LOG.state === 'loading') return msg(t('lg.loading'));
    if (LOG.state === 'none') return msg(t('lg.none'));
    if (LOG.state === 'err') return msg(t('lg.err', LOG.err));
    const info = logInfo(h);
    if (!info) return msg(t('lg.noHole') + (h.plan ? '' : ' ' + t('pv.none')));
    setVmsg(null);
    const metaBits = [info.ints.length ? t('lg.meta', fmtI(info.tyDone), fmtI(info.tyPlan), fmtI(info.pltDone), fmtI(info.pltPlan)) : t('lg.metaNoPlan', fmtI(info.pltDone), fmtI(info.gt.recs.length))];
    if (info.geo && info.geo.meta) { const m = info.geo.meta; if (m.company) metaBits.push(m.company); if (m.date) metaBits.push(m.date); }
    $('pvMeta').textContent = metaBits.join(' · ');
    geoNote(h);
    renderTrk(info);
    document.querySelectorAll('#lgPresets button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.sc === LV.sc)));
    const geoBtn = $('lgGeo'); if (geoBtn) geoBtn.setAttribute('aria-pressed', String(GEO_ON));
    let wrap = v.querySelector('.lgs');
    if (!anchor && wrap && LV.hole === h.hole && LV.used) anchor = { d: (wrap.scrollTop + wrap.clientHeight / 2 - LV.y0) / LV.used, off: wrap.clientHeight / 2 };
    LV.hdr = info.geo && geoKeys(info.geo).length ? 74 : 58;
    const HDR = LV.hdr, fit = Math.max(0.1, (v.clientHeight - HDR - 44) / info.bottom);
    const ppm = LV.sc > 0 ? PX_M / LV.sc : fit;
    const useNav = ppm > fit * 1.15 && v.clientWidth >= 560;
    v.classList.toggle('nav', useNav);
    if (!wrap) { wrap = el('div', { class: 'lgs', tabindex: '0' }, v); }
    const W = Math.max(600, v.clientWidth - 2 - (useNav ? 60 : 0));
    wrap.innerHTML = '';
    const hd = el('div', { class: 'lghd' }, wrap); hd.appendChild(logSvg(h, info, { W, ppm, part: 'head', hdr: HDR, tracks: info.geo }).svg);
    const body = logSvg(h, info, { W, ppm, part: 'body', hdr: HDR, tracks: info.geo });
    wrap.appendChild(body.svg);
    wrap.setAttribute('aria-label', h.hole + ' · ' + t('lg.log'));
    LV.hole = h.hole; LV.used = ppm; LV.y0 = HDR + body.y0;
    $('lgScale').textContent = LV.sc > 0 ? '1:' + fmtI(LV.sc) : '≈1:' + fmtI(Math.round(PX_M / ppm / 10) * 10);
    $('lgFit').setAttribute('aria-pressed', String(!(LV.sc > 0)));
    $('lgIn').disabled = LV.sc === SCALES[0];
    wrap.scrollTop = anchor ? Math.max(0, anchor.d * ppm + LV.y0 - anchor.off) : 0;
    const svg = body.svg, cross = body.cross, ctext = cross.querySelector('text');
    svg.addEventListener('pointermove', (e) => {
      const b = svg.getBoundingClientRect(), yy = e.clientY - b.top, d = (yy - body.y0) / ppm;
      if (d >= 0 && d <= info.bottom) { cross.style.display = ''; cross.setAttribute('transform', 'translate(0,' + yy + ')'); ctext.textContent = d < 100 ? d.toFixed(2) : d.toFixed(1); } else cross.style.display = 'none';
      const geoEl = e.target.closest ? e.target.closest('[data-geo]') : null;
      const k = e.target.closest ? e.target.closest('[data-k]') : null;
      if (geoEl && info.geo) tipShow(e.clientX, e.clientY, (T) => geoTip(T, geoEl.getAttribute('data-geo'), d, info.geo));
      else if (k) tipShow(e.clientX, e.clientY, body.items[+k.getAttribute('data-k')]); else tipHide();
    });
    svg.addEventListener('pointerleave', () => { cross.style.display = 'none'; tipHide(); });
    let nav = v.querySelector('.lgnav');
    if (useNav) { if (!nav) nav = el('div', { class: 'lgnav' }, v); buildNav(nav, h, info, wrap, ppm); } else if (nav) nav.remove();
    renderLogLegend(h, info);
  }
  // Тойм зураг: бүх цооног нэг дор (литологи, интервалын гүйцэтгэл), харагдаж буй хэсэг; дарж/чирж шилжинэ
  function buildNav(nav, h, info, wrap, ppm) {
    nav.innerHTML = '';
    const Wn = nav.clientWidth, Hn = nav.clientHeight, top = 18, bot = 20, k = (Hn - top - bot) / info.bottom;
    const svg = S('svg', { width: Wn, height: Hn, viewBox: `0 0 ${Wn} ${Hn}`, role: 'img', 'aria-label': t('lg.nav') }, nav);
    const ny = (d) => top + d * k;
    const src = info.L.trig.length ? info.L.trig : info.L.lith;
    src.forEach((r) => S('rect', { x: 8, y: ny(r.f), width: 18, height: Math.max(0.6, (r.t - r.f) * k), fill: lsty((r.c || '').split('/')[0])[0] }, svg));
    S('rect', { x: 8, y: ny(0), width: 18, height: info.bottom * k, fill: 'none', stroke: '#8d99a4', 'stroke-width': 0.6 }, svg);
    info.ints.forEach((p) => { if (p.st === 'na') return; S('rect', { x: 29, y: ny(p.f), width: 8, height: Math.max(0.8, (p.t - p.f) * k), fill: p.st === 'todo' ? '#dfe5ea' : LST[p.st][1], 'fill-opacity': p.st === 'done' ? 0.55 : 0.95 }, svg); });
    const gt = S('g', null, svg); info.gt.recs.forEach((r) => S('line', { x1: 40, x2: 46, y1: ny(midD(r)), y2: ny(midD(r)), stroke: GT_C, 'stroke-width': 0.6 }, gt));
    const pl = S('g', null, svg); info.L.plt.forEach((r) => S('line', { x1: 47, x2: 52, y1: ny(midD(r)), y2: ny(midD(r)), stroke: PLT_C, 'stroke-width': 0.6 }, pl));
    if (h.drilled > 0) S('line', { x1: 4, x2: Wn - 4, y1: ny(h.drilled), y2: ny(h.drilled), stroke: '#257de0', 'stroke-width': 1.4, 'stroke-dasharray': '3 2' }, svg);
    txt(svg, Wn / 2, 12, '0', { 'text-anchor': 'middle', 'font-size': 9.5, fill: '#5b6670' });
    txt(svg, Wn / 2, Hn - 6, fmtI(info.bottom), { 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, fill: '#33404a' });
    const vp = S('rect', { x: 3, width: Wn - 6, rx: 3, fill: 'rgba(12,40,57,.10)', stroke: '#0c2839', 'stroke-width': 1.2 }, svg);
    const upd = () => {
      const d0 = Math.max(0, (wrap.scrollTop + LV.hdr - LV.y0) / ppm), d1 = Math.min(info.bottom, (wrap.scrollTop + wrap.clientHeight - LV.y0) / ppm);
      vp.setAttribute('y', ny(d0)); vp.setAttribute('height', Math.max(6, (d1 - d0) * k));
    };
    if (LV.onScroll) wrap.removeEventListener('scroll', LV.onScroll);
    LV.onScroll = upd; wrap.addEventListener('scroll', upd, { passive: true }); upd();
    const go = (e) => { const r = svg.getBoundingClientRect(), d = Math.max(0, Math.min(info.bottom, (e.clientY - r.top - top) / k)); wrap.scrollTop = Math.max(0, d * ppm + LV.y0 - (wrap.clientHeight + LV.hdr) / 2); return d; };
    let drag = false;
    svg.addEventListener('pointerdown', (e) => { drag = true; svg.setPointerCapture(e.pointerId); go(e); e.preventDefault(); });
    svg.addEventListener('pointerup', (e) => { drag = false; try { svg.releasePointerCapture(e.pointerId); } catch (_) {} });
    svg.addEventListener('pointermove', (e) => {
      if (drag) go(e);
      const r = svg.getBoundingClientRect(), d = (e.clientY - r.top - top) / k;
      if (d < 0 || d > info.bottom) return tipHide();
      const iv = info.ints.find((p) => d >= p.f && d < p.t), tr = src.find((x) => d >= x.f && d < x.t);
      tipShow(e.clientX, e.clientY, (T) => { tipHead(T, fmt(d, 1) + ' ' + t('u.m')); if (tr) tipRow(T, lsty((tr.c || '').split('/')[0])[0], tr.c || '?', lithName(tr.c)); if (iv && iv.st !== 'na') tipRow(T, iv.st === 'todo' ? '#dfe5ea' : LST[iv.st][1], fmtI(iv.tyD) + '/' + fmtI(iv.ty) + ' · ' + fmtI(iv.plD) + '/' + fmtI(iv.plt), t('lg.st.' + iv.st)); el('div', { style: 'font-size:11px;color:#5b6670;margin-top:4px' }, T, t('lg.navHint')); });
    });
    svg.addEventListener('pointerleave', () => { drag = false; tipHide(); });
  }
  function zoomLog(dir, clientY) {
    const h = SEL && BYH.get(SEL), wrap = $('viewer').querySelector('.lgs'); if (!h || !wrap || !LV.used) return;
    const r = wrap.getBoundingClientRect(), off = clientY != null ? clientY - r.top : (wrap.clientHeight + LV.hdr) / 2;
    const d = (wrap.scrollTop + off - LV.y0) / LV.used;
    let next;
    if (dir === 0) next = 0;
    else if (dir > 0) { const cur = LV.sc > 0 ? LV.sc : PX_M / LV.used; next = [...SCALES].reverse().find((s) => s < cur * 0.99) || SCALES[0]; }
    else { if (!(LV.sc > 0)) return; next = SCALES.find((s) => s > LV.sc * 1.01) || 0; const info = logInfo(h); if (next && info && PX_M / next <= ($('viewer').clientHeight - LV.hdr - 44) / info.bottom) next = 0; }
    LV.sc = next; store.set('sl_log_sc2', next);
    showLog(h, next ? { d, off } : null);
  }
  function setLogScale(sc) {
    if (!SCALES.includes(sc)) return;
    const h = SEL && BYH.get(SEL), wrap = $('viewer').querySelector('.lgs');
    if (!h || !wrap || !LV.used) { LV.sc = sc; store.set('sl_log_sc2', sc); return; }
    const off = (wrap.clientHeight + LV.hdr) / 2;
    const d = (wrap.scrollTop + off - LV.y0) / LV.used;
    LV.sc = sc; store.set('sl_log_sc2', sc);
    showLog(h, { d, off });
  }
  function renderLogLegend(h, info) {
    const box = $('lgLegend'); box.innerHTML = '';
    $('lgLeg').setAttribute('aria-pressed', String(LGLEG));
    box.hidden = !LGLEG; if (!LGLEG) return;
    const grp = (title, wide) => { const g = el('div', { class: 'lgg' + (wide ? ' wide' : '') }, box); el('h4', null, g, title); return el('div', { class: 'lgi' }, g); };
    const item = (host, sw, code, name) => { const s = el('span', { class: 'it' }, host); s.appendChild(sw); if (code) el('b', null, s, code); if (name) s.appendChild(document.createTextNode(name)); return s; };
    const swSvg = (draw) => { const sv = S('svg', { width: 24, height: 14, viewBox: '0 0 24 14', class: 'swv' }); draw(sv); return sv; };
    // Литологи — энэ цооногт байгаа бүх код, зузаанаар эрэмбэлж
    const thk = new Map();
    [...info.L.trig, ...info.L.lith].forEach((r) => (r.c || '').split('/').filter(Boolean).forEach((c) => thk.set(c, (thk.get(c) || 0) + (r.t - r.f))));
    const g1 = grp(t('lg.legLith'), true);
    [...thk.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([c]) => item(g1, swSvg((sv) => { const P = { defs: S('defs', null, sv), pre: 'lgs' + (++LGID) + '-', done: new Set() }; S('rect', { width: 24, height: 14, fill: patFill(P, c), stroke: 'rgba(0,0,0,.35)' }, sv); }), c, LITH_NAME[c] ? LITH_NAME[c][LANG] : ''));
    // Бүс
    const zk = new Set(), seams = info.L.lith.some((r) => r.seam);
    info.L.zone.forEach((r) => (r.zs || [r.z]).forEach((z) => { const k = zoneKey(z).k; if (k) zk.add(k); }));
    if (zk.size || seams) {
      const g2 = grp(t('lg.legZone'));
      ['OV', 'MR', 'IR', 'CO', 'IF', 'MF', 'IB'].filter((k) => zk.has(k)).forEach((k) => item(g2, swSvg((sv) => { S('rect', { width: 24, height: 14, fill: unitColor(k), 'fill-opacity': 0.2 }, sv); S('rect', { width: 4, height: 14, fill: unitColor(k) }, sv); }), k, unitLbl(k)));
      if (seams) item(g2, swSvg((sv) => txt(sv, 12, 10.5, 'S9A', { 'text-anchor': 'middle', 'font-size': 8.5, 'font-weight': 700, fill: '#111' })), null, t('lg.legSeam'));
    }
    // Гүйцэтгэл
    if (info.ints.length) {
      const g3 = grp(t('lg.status'));
      ['done', 'part', 'miss', 'cur', 'todo'].forEach((k) => item(g3, swSvg((sv) => S('rect', { x: 0.5, y: 0.5, width: 23, height: 13, rx: 2, fill: LST[k][0], stroke: LST[k][1] }, sv)), null, t('lg.st.' + k)));
      item(g3, swSvg((sv) => txt(sv, 12, 10.5, '3/4', { 'text-anchor': 'middle', 'font-size': 9, 'font-weight': 700, fill: '#33404a' })), null, t('lg.legNum'));
    }
    // Тэмдэглэгээ
    const g4 = grp(t('lg.legSym'));
    item(g4, swSvg((sv) => { S('rect', { x: 2, y: 2, width: 7, height: 10, rx: 1, fill: GT_C, stroke: '#7f1d1d', 'stroke-width': 0.4 }, sv); txt(sv, 12, 10, '001', { 'font-size': 7.5, fill: '#33404a' }); }), null, t('lg.legGt') + ' — ' + t(info.gt.src === 'live' ? 'lg.src.live' : 'lg.src.xl').replace(/^[^:]*:\s*/, ''));
    item(g4, swSvg((sv) => { S('line', { x1: 0, x2: 5, y1: 7, y2: 7, stroke: PLT_C, 'stroke-width': 1.4 }, sv); txt(sv, 23, 10, '1.2', { 'text-anchor': 'end', 'font-size': 8.5, fill: PLT_C }); }), null, t('lg.legPlt'));
    if (h.drilled > 0) item(g4, swSvg((sv) => S('line', { x1: 0, x2: 24, y1: 7, y2: 7, stroke: '#257de0', 'stroke-width': 1.6, 'stroke-dasharray': '5 3' }, sv)), null, t('lg.drillLine'));
    if (info.geo) {
      const g5 = grp(t('lg.geo'), true);
      const lineSw = (color) => swSvg((sv) => S('line', { x1: 1, x2: 23, y1: 7, y2: 7, stroke: color, 'stroke-width': 2 }, sv));
      item(g5, lineSw(GC.gamma), null, t('lc.gamma'));
      item(g5, lineSw(GC.ssd), 'SSD', t('lc.den')); item(g5, lineSw(GC.lsd), 'LSD', null);
      item(g5, lineSw(GC.rsh), 'S', t('lc.res')); item(g5, lineSw(GC.rdp), 'D', null);
      item(g5, lineSw(GC.cal), null, t('lc.cal'));
      item(g5, lineSw(GC.s60), '60', t('lc.son')); item(g5, lineSw(GC.s80), '80', null); item(g5, lineSw(GC.s100), '100', null);
      item(g5, swSvg((sv) => { S('line', { x1: 4, y1: 11, x2: 12, y2: 3, stroke: '#1a1a1a', 'stroke-width': 1.2 }, sv); S('circle', { cx: 4, cy: 11, r: 2.2, fill: GC.ac, stroke: '#fff', 'stroke-width': 0.5 }, sv); }), null, t('lc.ac'));
      item(g5, lineSw(GC.dev), null, t('lc.dev'));
      if (info.geo.meta && info.geo.meta.water != null) item(g5, swSvg((sv) => S('line', { x1: 0, x2: 24, y1: 7, y2: 7, stroke: GC.wl, 'stroke-width': 1.4, 'stroke-dasharray': '4 2' }, sv)), null, t('lg.wl'));
    }
  }

  /* ---------------- 4. Өгөгдлийн чанар ---------------- */
  let ISSUES = null, DQ_OPEN = null;
  function runChecks(holes) {
    const C = [];
    const add = (id, sev, rows) => C.push({ id, sev, rows });
    const prog = holes.filter((h) => h.prog !== 'none');
    add('noPlanActive', 'serious', prog.filter((h) => ACTIVE.has(h.status) && !h.plan).map((h) => ({ h, msg: t('m.status', stLbl(h.status)) })));
    add('sampleBeyond', 'serious', holes.filter((h) => h.drill && h.drill.depth != null && h.samp && h.samp.max != null && h.samp.max > h.drill.depth + 1).map((h) => ({ h, msg: t('m.drilledVs', fmt(h.drill.depth, 1), fmt2(h.samp.max)) })));
    add('statusLag', 'warning', prog.filter((h) => (h.status === 'plan' || h.status === 'wo') && ((h.drill && h.drill.depth > 0) || (h.samp && h.samp.n))).map((h) => ({ h, msg: t('m.activity', fmt(h.drilled, 0), fmtI(h.samp ? h.samp.n : 0)) })));
    add('labNoSamples', 'warning', prog.filter((h) => (h.status === 'done' || h.status === 'lab') && !(h.samp && h.samp.n)).map((h) => ({ h, msg: t('m.status', stLbl(h.status)) })));
    add('deeper', 'warning', holes.filter((h) => h.planned && h.drilled != null && h.drilled > h.planned * 1.05).map((h) => ({ h, msg: t('m.deeper', fmt(h.drilled, 1), fmt(h.planned, 0)) })));
    add('notInProgram', 'warning', holes.filter((h) => h.prog === 'none' && (h.drill || h.samp)).map((h) => ({ h, msg: t('m.activity', fmt(h.drilled, 0), fmtI(h.samp ? h.samp.n : 0)) })));
    add('orphanPdf', 'warning', holes.filter((h) => h.prog === 'none' && h.plan).map((h) => ({ h, msg: fmtDate(h.plan.date) })));
    add('dupPdf', 'warning', holes.filter((h) => PLAN_DUPS.has(h.hole)).map((h) => ({ h, msg: t('m.dup', PLAN_DUPS.get(h.hole)) })));
    add('statusConflict', 'warning', holes.filter((h) => new Set(h.sources.map((s) => s.status)).size > 1).map((h) => ({ h, msg: h.sources.map((s) => pgLbl(s.prog) + ': ' + stLbl(s.status)).join(' · ') })));
    add('publicPdf', 'warning', holes.filter((h) => h.plan && h.plan.access === 'public').map((h) => ({ h, msg: fmtDate(h.plan.date) })));
    add('noPlan', 'info', prog.filter((h) => h.status === 'plan' && !h.plan).map((h) => ({ h, msg: '' })));
    add('noDepth', 'info', prog.filter((h) => h.planned == null && h.status !== 'rej').map((h) => ({ h, msg: pgLbl(h.prog) })));
    if (LOG.state === 'ok') {
      const LI = new Map(holes.map((h) => [h.hole, logInfo(h)]));
      add('logMissing', 'warning', holes.filter((h) => LI.get(h.hole) && LI.get(h.hole).shortN).map((h) => { const x = LI.get(h.hole); return { h, msg: t('m.logMissing', fmtI(x.shortN), fmtI(x.shortTy), fmtI(x.shortPl)) }; }));
      add('logData', 'warning', holes.filter((h) => { const L = LOG.by.get(h.hole); return L && L.warn.length; }).map((h) => { const w = LOG.by.get(h.hole).warn; return { h, msg: w.slice(0, 3).join(' · ') + (w.length > 3 ? ' … (+' + (w.length - 3) + ')' : '') }; }));
      add('logNoPlan', 'info', holes.filter((h) => { const x = LI.get(h.hole); return x && !x.ints.length && x.L.trig.length; }).map((h) => ({ h, msg: t('m.logNoPlan', fmtI(LI.get(h.hole).L.trig.length)) })));
      add('logGtDiff', 'info', holes.filter((h) => { const L = LOG.by.get(h.hole), n = h.samp ? h.samp.n : 0; return L && L.gt.length && n && Math.abs(L.gt.length - n) > 0.1 * Math.max(L.gt.length, n); }).map((h) => ({ h, msg: t('m.logGt', fmtI(LOG.by.get(h.hole).gt.length), fmtI(h.samp.n)) })));
    }
    return C;
  }
  function issues() {
    if (ISSUES && ISSUES.lang === LANG && ISSUES.fh === FH) return ISSUES;
    const checks = runChecks(FH), byHole = new Map();
    checks.filter((c) => c.sev !== 'info').forEach((c) => c.rows.forEach((r) => { if (!byHole.has(r.h.hole)) byHole.set(r.h.hole, []); byHole.get(r.h.hole).push({ id: c.id, sev: c.sev, msg: r.msg }); }));
    ISSUES = { lang: LANG, fh: FH, checks, byHole };
    return ISSUES;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const { checks } = issues();
    const box = $('dqKpis'); box.innerHTML = '';
    kpi(box, t('dq.total'), fmtI(checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0)), '', [fmtI(FH.length) + ' ' + t('col.hole').toLowerCase()]);
    ['serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq', id: 'dq-' + c.id }, list); if (c.sev === 'serious' || c.id === DQ_OPEN) d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d);
      const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
      [['col.hole'], ['col.program'], ['col.status'], ['col.detail']].forEach(([k]) => el('th', { scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb);
      c.rows.forEach((r) => {
        const tr = el('tr', { tabindex: 0 }, body);
        el('td', { class: 'hole' }, tr, r.h.hole); el('td', null, tr, pgLbl(r.h.prog) + (r.h.group ? ' · ' + r.h.group : '')); stChip(el('td', null, tr), r.h.status); el('td', null, tr, r.msg || '');
        tr.addEventListener('click', () => selectHole(r.h.hole));
      });
    });
    if (DQ_OPEN) { const d = $('dq-' + DQ_OPEN); if (d) d.scrollIntoView({ block: 'start', behavior: 'smooth' }); DQ_OPEN = null; }
  }

  /* ---------------------------------------------------------------
     ТАЙЛАН — Word, Excel, PDF, CSV
     --------------------------------------------------------------- */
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
  function dataUrlBytes(dataUrl) { const b = atob(dataUrl.split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function loadImage(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image')); im.src = src; }); }
  async function svgPng(svg, scale) {
    if (!svg) return null;
    const W = +svg.getAttribute('width'), H = +svg.getAttribute('height');
    const c = svg.cloneNode(true); c.setAttribute('xmlns', NS); c.setAttribute('font-family', "Inter, 'Segoe UI', Arial, sans-serif");
    const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)));
    const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const dataUrl = cv.toDataURL('image/png');
    return { dataUrl, data: dataUrlBytes(dataUrl), w: W, h: H, type: 'png' };
  }
  let LOGO = null;
  async function loadLogo() {
    if (LOGO !== null) return LOGO;
    try {
      const blob = await (await fetch('../../images/logo-horizontal.png')).blob();
      const dataUrl = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
      const im = await loadImage(dataUrl);
      LOGO = { dataUrl, data: dataUrlBytes(dataUrl), w: im.naturalWidth, h: im.naturalHeight, type: 'png' };
    } catch (e) { LOGO = undefined; }
    return LOGO;
  }
  let FONTS = null;
  async function pdfFonts(doc) {
    if (!FONTS) { FONTS = Promise.all(['../dailyreport/lib/Inter-Regular.ttf', '../dailyreport/lib/Inter-SemiBold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(toB64))); FONTS.catch(() => { FONTS = null; }); }
    const [reg, bold] = await FONTS;
    doc.addFileToVFS('Inter-Regular.ttf', reg); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    doc.addFileToVFS('Inter-SemiBold.ttf', bold); doc.addFont('Inter-SemiBold.ttf', 'Inter', 'bold');
    doc.setFont('Inter', 'normal');
  }
  const isNum = (c) => c.type === 'num' || c.type === 'int' || c.type === 'pct';
  function cellText(v, c) {
    if (v == null || v === '') return isNum(c) || c.type === 'date' ? '–' : '';
    if (typeof v === 'string' && c.type !== 'date') return v;
    if (c.type === 'date') return /^\d{4}-\d{2}-\d{2}$/.test(v) ? fmtDate(v) : String(v);
    if (c.type === 'num') return c.d === 2 ? fmt2(v) : fmt(v, c.d == null ? 1 : c.d);
    if (c.type === 'int') return fmtI(v);
    if (c.type === 'pct') return Math.round(v * 100) + '%';
    return String(v);
  }
  function normW(cols) { const s = cols.reduce((a, c) => a + (c.w || 1), 0); cols.forEach((c) => { c.w = (c.w || 1) / s; }); return cols; }

  /* ---------- Тайлангийн хүснэгтүүд ---------- */
  function registerTable(holes) {
    const tb = registerTableAll(holes);
    if (ADMIN) return tb;
    const k = tb.cols.length - 1;   // «Асуудал» багана — зөвхөн Administrator
    return { cols: normW(tb.cols.slice(0, k)), rows: tb.rows.map((r) => r.slice(0, k)) };
  }
  function registerTableAll(holes) {
    const iss = issues().byHole;
    return { cols: normW([{ t: t('col.hole'), w: 0.1 }, { t: t('col.program'), w: 0.1 }, { t: t('col.group'), w: 0.05 }, { t: t('col.status'), w: 0.1 }, { t: t('col.planned'), type: 'num', d: 0, w: 0.07 },
      { t: t('col.drilled'), type: 'num', w: 0.07 }, { t: t('col.pct'), type: 'pct', w: 0.06 }, { t: t('col.samples'), type: 'int', w: 0.05 }, { t: t('col.crit'), type: 'int', w: 0.05 },
      { t: t('col.sampled'), w: 0.1 }, { t: t('col.last'), type: 'date', w: 0.07 }, { t: t('col.plan'), type: 'date', w: 0.07 }, { t: t('col.issues'), type: 'int', w: 0.05 }]),
    rows: holes.map((h) => [h.hole, pgLbl(h.prog), h.group || '', stLbl(h.status), h.planned, h.drilled, h.pct, h.samp ? h.samp.n : null, h.samp ? h.samp.crit : null,
      h.samp && h.samp.min != null ? fmt2(h.samp.min) + ' – ' + fmt2(h.samp.max) : '', h.lastAct, h.plan ? h.plan.date : null, (iss.get(h.hole) || []).length || null]) };
  }
  function progressTable(holes) {
    const list = depthHoles(holes);
    return { cols: normW([{ t: t('col.hole'), w: 0.11 }, { t: t('col.status'), w: 0.11 }, { t: t('col.planned'), type: 'num', d: 0, w: 0.08 }, { t: t('col.drilled'), type: 'num', w: 0.08 }, { t: t('col.pct'), type: 'pct', w: 0.07 },
      { t: t('col.metres'), type: 'num', w: 0.08 }, { t: t('col.days'), type: 'int', w: 0.07 }, { t: t('col.first'), type: 'date', w: 0.08 }, { t: t('col.lastDrill'), type: 'date', w: 0.08 },
      { t: t('col.samples'), type: 'int', w: 0.07 }, { t: t('col.deepest'), type: 'num', d: 2, w: 0.09 }]),
    rows: list.map((h) => [h.hole, stLbl(h.status), h.planned, h.drilled, h.pct, h.drill ? h.drill.metres : null, h.drill ? h.drill.days.size : null, h.drill ? h.drill.first : null, h.drill ? h.drill.last : null,
      h.samp ? h.samp.n : null, h.samp ? h.samp.max : null]) };
  }
  function statusTable(holes) {
    const m = new Map(); holes.forEach((h) => { if (!m.has(h.status)) m.set(h.status, []); m.get(h.status).push(h.hole); });
    const rows = ST_ORDER.filter((k) => m.get(k)).map((k) => [stLbl(k), m.get(k).length, m.get(k).length / holes.length, m.get(k).join(', ')]);
    rows.push([t('c.total'), holes.length, 1, '']);
    return { title: t('exp.statusT'), cols: normW([{ t: t('col.status'), w: 0.16 }, { t: t('col.count'), type: 'int', w: 0.08 }, { t: t('col.share'), type: 'pct', w: 0.08 }, { t: t('col.hole'), w: 0.68 }]), rows, boldRows: [rows.length - 1] };
  }
  function programTable(holes) {
    const rows = progRows(holes).map((g) => [pgLbl(g.prog) + (g.group ? ' · ' + g.group : ''), g.holes.length, g.holes.filter((h) => h.plan).length].concat(ST_ORDER.slice(0, 6).map((k) => g.holes.filter((h) => h.status === k).length || null)));
    return { title: t('exp.progT'), cols: normW([{ t: t('col.program'), w: 0.22 }, { t: t('col.count'), type: 'int', w: 0.08 }, { t: t('col.plan'), type: 'int', w: 0.1 }].concat(ST_ORDER.slice(0, 6).map((k) => ({ t: stLbl(k), type: 'int', w: 0.1 })))), rows };
  }
  function unitMatrix(holes) {
    const hs = holes.filter((h) => h.samp && h.samp.n);
    const units = [...UNIT_ORDER, ...[...new Set(hs.flatMap((h) => [...h.samp.units.keys()]))].filter((k) => !UNIT_ORDER.includes(k))].filter((u) => hs.some((h) => h.samp.units.get(u)));
    const rows = hs.map((h) => [h.hole, h.samp.n, h.samp.crit].concat(units.map((u) => h.samp.units.get(u) || null)));
    if (rows.length) rows.push([t('c.total'), hs.reduce((a, h) => a + h.samp.n, 0), hs.reduce((a, h) => a + h.samp.crit, 0)].concat(units.map((u) => hs.reduce((a, h) => a + (h.samp.units.get(u) || 0), 0))));
    return { cols: normW([{ t: t('col.hole'), w: 0.14 }, { t: t('col.samples'), type: 'int', w: 0.08 }, { t: t('col.crit'), type: 'int', w: 0.08 }].concat(units.map((u) => ({ t: u === '__none' ? '?' : u + ' · ' + unitLbl(u), type: 'int', w: 0.1 })))), rows, boldRows: rows.length ? [rows.length - 1] : [] };
  }
  function plansTable(holes) {
    const rows = holes.filter((h) => h.plan).sort((a, b) => (b.plan.modified || 0) - (a.plan.modified || 0)).map((h) => [h.hole, stLbl(h.status), h.plan.date, fmtSize(h.plan.size), h.plan.pages || null,
      h.plan.access === 'public' ? t('i.public') : h.plan.access === 'org' || h.plan.access === 'shared' ? t('i.org') : t('i.private')]);
    return { cols: normW([{ t: t('col.hole'), w: 0.16 }, { t: t('col.status'), w: 0.16 }, { t: t('col.updated'), type: 'date', w: 0.14 }, { t: t('col.size'), w: 0.12 }, { t: t('i.pages'), type: 'int', w: 0.1 }, { t: t('col.access'), w: 0.32 }]), rows };
  }
  function dqTable(holes) {
    const rows = []; runChecks(holes).forEach((c) => c.rows.forEach((r) => rows.push([t('sev.' + c.sev), t('dq.' + c.id), r.h.hole, stLbl(r.h.status), r.msg || ''])));
    return { cols: normW([{ t: t('col.sev'), w: 0.1 }, { t: t('col.check'), w: 0.3 }, { t: t('col.hole'), w: 0.12 }, { t: t('col.status'), w: 0.13 }, { t: t('col.detail'), w: 0.35 }]), rows };
  }
  function detailBlocks(h) {
    const kv = { title: h.hole + ' — ' + stLbl(h.status), width: 0.62, cols: normW([{ t: t('col.item'), w: 0.42 }, { t: t('col.value'), w: 0.58 }]), rows: [
      [t('i.program'), pgLbl(h.prog) + (h.group ? ' · ' + h.group : '')], [t('i.planned'), h.planned != null ? fmt(h.planned, 0) + ' ' + t('u.m') : '–'],
      [t('i.drilled'), h.drilled != null ? fmt(h.drilled, 1) + ' ' + t('u.m') + (h.pct != null ? ' (' + Math.round(h.pct * 100) + '%)' : '') : '–'],
      [t('i.first') + ' – ' + t('i.last').toLowerCase(), h.drill ? fmtDate(h.drill.first) + ' – ' + fmtDate(h.drill.last) : '–'],
      [t('i.days') + ' · ' + t('i.metres').toLowerCase(), h.drill ? fmtI(h.drill.days.size) + ' · ' + fmt(h.drill.metres, 1) + ' ' + t('u.m') : '–'],
      [t('i.samples'), h.samp ? fmtI(h.samp.n) + ' (' + t('i.crit').toLowerCase() + ' ' + fmtI(h.samp.crit) + ')' : '–'],
      [t('i.range'), h.samp && h.samp.min != null ? fmt2(h.samp.min) + ' – ' + fmt2(h.samp.max) + ' ' + t('u.m') : '–'], [t('i.lastS'), h.samp ? fmtDate(h.samp.last) : '–'],
      [t('i.plan'), h.plan ? fmtDate(h.plan.date) + ' · ' + fmtSize(h.plan.size) : '–'],
      [t('i.coord'), h.lat != null ? h.lat.toFixed(5) + ', ' + h.lon.toFixed(5) + (h.elev != null ? ' · ' + fmt(h.elev, 0) + ' ' + t('u.m') : '') : '–'],
      ADMIN ? [t('i.issues'), (issues().byHole.get(h.hole) || []).map((x) => t('dq.' + x.id)).join('; ') || t('i.noIssues')] : [null, '–']].filter((r, i) => i < 2 || r[1] !== '–') };
    const out = [kv];
    if (h.samp && h.samp.n) {
      const order = [...UNIT_ORDER, ...[...h.samp.units.keys()].filter((k) => !UNIT_ORDER.includes(k))].filter((k) => h.samp.units.get(k));
      const byU = new Map(); h.samp.recs.forEach((r) => { const k = r.unit || '__none'; let o = byU.get(k); if (!o) { o = { crit: 0, len: 0, min: null, max: null }; byU.set(k, o); } if (r.zone === '1') o.crit++; if (r.from != null && r.to > r.from) o.len += r.to - r.from; if (r.from != null && (o.min == null || r.from < o.min)) o.min = r.from; if (r.to != null && (o.max == null || r.to > o.max)) o.max = r.to; });
      out.push({ title: t('exp.unitT') + ' · ' + h.hole, width: 0.8, cols: normW([{ t: t('col.unit'), w: 0.34 }, { t: t('col.count'), type: 'int', w: 0.12 }, { t: t('col.crit'), type: 'int', w: 0.12 }, { t: t('col.len'), type: 'num', d: 2, w: 0.14 }, { t: t('col.range'), w: 0.28 }]),
        rows: order.map((k) => { const o = byU.get(k) || {}; return [(k === '__none' ? '?' : k + ' · ' + unitLbl(k)), h.samp.units.get(k), o.crit || null, o.len || null, o.min != null ? fmt2(o.min) + ' – ' + fmt2(o.max) : '']; }) });
    }
    return out;
  }
  function logTables(holes, one) {
    const out = [], hs = holes.map((h) => [h, logInfo(h)]).filter(([, x]) => x && x.ints.length);
    if (!hs.length) return out;
    const sumT = { title: t('exp.logT'), cols: normW([{ t: t('col.hole'), w: 0.11 }, { t: t('col.status'), w: 0.11 }, { t: t('col.tyPlan'), type: 'int', w: 0.07 }, { t: t('col.tyDone'), type: 'int', w: 0.07 }, { t: '%', type: 'pct', w: 0.05 },
      { t: t('col.pltPlan'), type: 'int', w: 0.07 }, { t: t('col.pltDone'), type: 'int', w: 0.07 }, { t: '%', type: 'pct', w: 0.05 }, { t: t('col.ints'), w: 0.1 }, { t: t('lg.st.part') + ' / ' + t('lg.st.miss').toLowerCase(), type: 'int', w: 0.1 }, { t: t('col.detail'), w: 0.2 }]),
    rows: hs.map(([h, x]) => [h.hole, stLbl(h.status), x.tyPlan, x.tyDone, x.tyPlan ? x.tyDone / x.tyPlan : null, x.pltPlan, x.pltDone, x.pltPlan ? x.pltDone / x.pltPlan : null,
      fmtI(x.cnt.done) + ' / ' + fmtI(x.ints.filter((i) => i.st !== 'na').length), x.shortN || null, x.shortN ? t('lg.shortTy', x.shortTy) + ' · ' + t('lg.shortPlt', x.shortPl) : ''] ) };
    out.push(sumT);
    if (one) {
      const [h, x] = hs[0];
      out.push({ title: t('exp.logI', h.hole), cols: normW([{ t: t('col.from'), type: 'num', d: 2, w: 0.08 }, { t: t('col.to'), type: 'num', d: 2, w: 0.08 }, { t: t('col.lith'), w: 0.1 }, { t: t('col.tyPlan'), type: 'int', w: 0.07 }, { t: t('col.tyDone'), type: 'int', w: 0.07 },
        { t: t('col.pltPlan'), type: 'int', w: 0.07 }, { t: t('col.pltDone'), type: 'int', w: 0.07 }, { t: t('col.state'), w: 0.12 }, { t: t('col.note'), w: 0.34 }]),
      rows: x.ints.map((p) => [p.f, p.t, domLith(x.L.trig, p.f, p.t), p.ty, p.tyD, p.plt, p.plD, t('lg.st.' + p.st), p.note || ''] ) });
    }
    return out;
  }
  const EXP_SECS = ['summary', 'register', 'progress', 'details', 'log', 'samples', 'plans', 'dq'];
  async function buildModel(sel, holes, lang, oneHole) {
    const prevLang = LANG; LANG = lang;
    const scopeTxt = oneHole ? holes[0].hole : t('exp.scAll', fmtI(holes.length));
    const host = el('div', { style: 'position:fixed;left:-10000px;top:0;width:1000px;background:#fff' }, document.body);
    try {
      const png = async (svg) => (svg ? svgPng(svg, 2) : null);
      const hasFilter = F.exStatus.size || F.exProg.size || F.exGroup.size || F.exPdf.size;
      const M = { title: t('exp.rep'), asof: t('exp.made', fmtDate(TODAY()) + ' ' + ubNow()), logo: await loadLogo(), sections: [], footer: t('exp.footer'),
        file: 'ETT-Geotech_sample-log_' + (holes.length === 1 ? holes[0].hole + '_' : '') + TODAY(),
        info: [[t('exp.scopeInfo'), scopeTxt], [t('exp.filtersInfo'), hasFilter ? [F.exStatus.size ? t('f.status') : '', F.exProg.size ? t('f.program') : '', F.exGroup.size ? t('f.group') : '', F.exPdf.size ? t('f.plan') : ''].filter(Boolean).join(', ') : t('exp.noFilter')],
          [t('exp.holesInfo'), holes.length > 14 ? fmtI(holes.length) : holes.map((h) => h.hole).join(', ')]],
        kpis: kpiData(holes), tx: { page: (i, n) => t('exp.page', i, n), kpi: t('col.item'), value: t('col.value'), summarySheet: t('exp.summarySheet'), records: t('exp.records'), charts: t('exp.charts') } };
      if (sel.summary) {
        const blocks = [{ type: 'kpis' }];
        if (holes.length > 1) {
          host.style.width = '560px'; const i1 = await png(renderStatusChart(el('div', null, host), holes, 520));
          const i2 = await png(renderProgChart(el('div', null, host), holes, 560));
          const items = []; if (i1) items.push({ title: t('exp.statusT'), img: i1, w: 0.48 }); if (i2) items.push({ title: t('exp.progT'), img: i2, w: 0.52 });
          if (items.length) blocks.push({ type: 'charts2', items });
        }
        blocks.push(Object.assign({ type: 'table' }, statusTable(holes)), Object.assign({ type: 'table' }, programTable(holes)));
        M.sections.push({ key: 'summary', title: t('exp.s.summary'), blocks });
      }
      if (sel.register) M.sections.push({ key: 'register', title: t('exp.s.register'), blocks: [Object.assign({ type: 'table' }, registerTable(holes))] });
      if (sel.progress) {
        const pt = progressTable(holes), blocks = [];
        if (pt.rows.length) { const img = await png(renderDepthChart(el('div', null, host), holes, 1000)); if (img) blocks.push({ type: 'chart', title: t('c.depth'), img, w: 1 }); }
        blocks.push(pt.rows.length ? Object.assign({ type: 'table' }, pt) : { type: 'text', text: t('exp.nothing') });
        M.sections.push({ key: 'progress', title: t('exp.s.progress'), blocks });
      }
      if (sel.details) {
        const blocks = [];
        for (const h of holes) {
          const bs = detailBlocks(h);
          if (holes.length <= 3 && (h.samp || h.drilled || h.planned)) { const d = el('div', null, host); const img = await png(holeColumn(d, h, { w: 220, h: 420 })); if (img) bs.splice(1, 0, { type: 'chart', title: t('i.col') + ' · ' + h.hole, img, w: 0.25 }); }
          bs.forEach((b) => blocks.push(b.type ? b : Object.assign({ type: 'table' }, b)));
        }
        M.sections.push({ key: 'details', title: t('exp.s.details'), blocks: blocks.length ? blocks : [{ type: 'text', text: t('exp.nothing') }] });
      }
      if (sel.log) {
        const tbs = logTables(holes, oneHole), blocks = tbs.map((tb) => Object.assign({ type: 'table' }, tb));
        if (oneHole && tbs.length) {
          const h = holes[0], x = logInfo(h);
          const gk = x.geo ? geoKeys(x.geo).length : 0, img = await png(logSvg(h, x, { W: gk ? 900 + gk * 90 : 900, ppm: Math.min(6, 1500 / x.bottom), part: 'all', tracks: gk ? x.geo : null }).svg);
          if (img) blocks.push({ type: 'chart', title: t('exp.logImg', h.hole), img, w: 0.6 });
        }
        M.sections.push({ key: 'log', title: t('exp.s.log'), blocks: blocks.length ? blocks : [{ type: 'text', text: LOG.state === 'ok' ? t('exp.nothing') : t('lg.none') }] });
      }
      if (sel.samples) { const um = unitMatrix(holes); M.sections.push({ key: 'samples', title: t('exp.s.samples'), blocks: [um.rows.length ? Object.assign({ type: 'table' }, um) : { type: 'text', text: t('exp.nothing') }] }); }
      if (sel.plans) { const pt = plansTable(holes); M.sections.push({ key: 'plans', title: t('exp.s.plans'), blocks: [pt.rows.length ? Object.assign({ type: 'table' }, pt) : { type: 'text', text: t('exp.nothing') }] }); }
      if (sel.dq && ADMIN) { const dq = dqTable(holes); M.sections.push({ key: 'dq', title: t('exp.s.dq'), blocks: [dq.rows.length ? Object.assign({ type: 'table' }, dq) : { type: 'text', text: t('dq.ok') }] }); }
      M.records = registerTable(holes);
      return M;
    } finally { host.remove(); LANG = prevLang; ISSUES = null; }
  }

  /* ---------- PDF ---------- */
  async function buildPdf(M) {
    await loadLib('jspdf'); await loadLib('autotable');
    const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    await pdfFonts(doc);
    const PW = 297, PH = 210, MG = 12, CW = PW - 2 * MG, BOT = PH - 14;
    const NAVY = [12, 40, 57], INK = [25, 25, 25], GRAY_ = [91, 102, 112], LINE = [227, 232, 237], GREEN = [46, 139, 51];
    let y = MG;
    const font = (style, size, color) => { doc.setFont('Inter', style); doc.setFontSize(size); doc.setTextColor.apply(doc, color); };
    const ensure = (h) => { if (y + h > BOT) { doc.addPage(); y = MG + 2; } };
    if (M.logo) doc.addImage(M.logo.dataUrl, 'PNG', MG, y, 40, 40 * M.logo.h / M.logo.w);
    font('normal', 8.5, GRAY_); doc.text(M.asof, PW - MG, y + 4, { align: 'right' });
    y += 15; font('bold', 17, NAVY); doc.text(M.title, MG, y);
    y += 5.5; font('normal', 8.8, GRAY_);
    const infoLines = doc.splitTextToSize(M.info.map((p) => p[0] + ': ' + p[1]).join('     '), CW);
    doc.text(infoLines, MG, y + 3); y += infoLines.length * 4.1 + 2.5;
    doc.setDrawColor.apply(doc, GREEN); doc.setLineWidth(0.6); doc.line(MG, y, PW - MG, y); y += 6;
    const heading = (txt) => { ensure(22); font('bold', 12.5, NAVY); doc.text(txt, MG, y + 3); doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.3); doc.line(MG, y + 5.2, PW - MG, y + 5.2); y += 10; };
    const subTitle = (txt) => { font('bold', 9.5, INK); doc.text(txt, MG, y + 3); y += 5.5; };
    const table = (tb) => {
      if (tb.title) { ensure(24); subTitle(tb.title); }
      if (!tb.rows.length) { font('normal', 8.5, GRAY_); doc.text('–', MG, y + 3); y += 7; return; }
      doc.autoTable({
        startY: y, head: [tb.cols.map((c) => c.t)], body: tb.rows.map((r) => r.map((v, i) => cellText(v, tb.cols[i]))),
        margin: { left: MG, right: MG, top: MG + 2, bottom: 16 }, theme: 'grid',
        styles: { font: 'Inter', fontStyle: 'normal', fontSize: 7.9, cellPadding: 1.4, textColor: INK, lineColor: LINE, lineWidth: 0.15, overflow: 'linebreak', valign: 'top' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255, fontSize: 7.6, valign: 'bottom' },
        alternateRowStyles: { fillColor: [248, 250, 251] }, tableWidth: CW * (tb.width || 1),
        columnStyles: Object.fromEntries(tb.cols.map((c, i) => [i, { cellWidth: c.w * CW * (tb.width || 1), halign: isNum(c) ? 'right' : 'left' }])),
        didParseCell: (d) => {
          if (d.section === 'head' && isNum(tb.cols[d.column.index])) d.cell.styles.halign = 'right';
          if (d.section === 'body' && tb.boldRows && tb.boldRows.includes(d.row.index)) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = [234, 241, 236]; }
        }
      });
      y = doc.lastAutoTable.finalY + 6;
    };
    const kpis = () => {
      const n = M.kpis.length, gap = 4, bw = (CW - gap * (n - 1)) / n, bh = 26;
      ensure(bh + 4);
      M.kpis.forEach((k, i) => {
        const x = MG + i * (bw + gap);
        doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.3); doc.roundedRect(x, y, bw, bh, 2, 2, 'S');
        font('bold', 7.2, GRAY_); doc.text(doc.splitTextToSize(k.label.toUpperCase(), bw - 7)[0], x + 3.5, y + 5.2);
        font('bold', 18, INK); doc.text(k.value, x + 3.5, y + 13.4);
        if (k.unit) { const vw = doc.getTextWidth(k.value); font('bold', 9, GRAY_); doc.text(k.unit, x + 4.5 + vw, y + 13.4); }
        font('normal', 7.2, GRAY_); k.lines.forEach((ln, j) => { if (ln) doc.text(doc.splitTextToSize(ln, bw - 7)[0], x + 3.5, y + 18.5 + j * 3.4); });
      });
      y += bh + 6;
    };
    const chartsRow = (items) => {
      const gap = 6, tw = items.reduce((a, it) => a + it.w, 0);
      const dims = items.map((it) => { const w = items.length === 1 ? CW * Math.min(1, it.w) : (CW - gap * (items.length - 1)) * it.w / tw; return { w, h: w * it.img.h / it.img.w }; });
      let hmax = Math.max(...dims.map((d) => d.h));
      const maxH = BOT - MG - 12;
      if (hmax > maxH) { const k = maxH / hmax; dims.forEach((d) => { d.w *= k; d.h *= k; }); hmax = maxH; }
      ensure(hmax + 7);
      let x = MG;
      items.forEach((it, i) => {
        font('bold', 9.5, INK); doc.text(doc.splitTextToSize(it.title, dims[i].w + 40)[0], x, y + 3);
        doc.addImage(it.img.dataUrl, 'PNG', x, y + 5, dims[i].w, dims[i].h, undefined, 'FAST');
        x += dims[i].w + gap;
      });
      y += hmax + 10;
    };
    M.sections.forEach((s, si) => {
      if (si > 0) ensure(60);
      heading(s.title);
      s.blocks.forEach((b) => {
        if (b.type === 'kpis') kpis();
        else if (b.type === 'charts2') chartsRow(b.items);
        else if (b.type === 'chart') chartsRow([{ title: b.title, img: b.img, w: b.w || 0.6 }]);
        else if (b.type === 'table') table(b);
        else if (b.type === 'text') { font('normal', 8.3, GRAY_); const l = doc.splitTextToSize(b.text, CW); ensure(l.length * 4 + 3); doc.text(l, MG, y + 3); y += l.length * 4 + 4; }
      });
    });
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.3); doc.line(MG, PH - 10, PW - MG, PH - 10);
      font('normal', 7.4, GRAY_); doc.text(M.footer, MG, PH - 6); doc.text(M.asof, PW / 2, PH - 6, { align: 'center' }); doc.text(M.tx.page(i, n), PW - MG, PH - 6, { align: 'right' });
    }
    saveBlob(doc.output('blob'), M.file + '.pdf');
  }

  /* ---------- Word (.docx) ---------- */
  async function buildDocx(M) {
    await loadLib('docx');
    const X = window.docx;
    const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, PageOrientation, ShadingType, Footer, PageNumber, VerticalAlign, TableLayoutType, BorderStyle } = X;
    const FONT = 'Arial', tw = (mm) => Math.round(mm * 56.6929), CWmm = 297 - 30, CW = tw(CWmm), PX = (mm) => Math.round(mm * 96 / 25.4);
    const run = (text, o) => { o = o || {}; return new TextRun({ text: String(text == null ? '' : text), bold: o.b, size: o.size || 18, color: o.color, font: FONT }); };
    const para = (children, o) => { o = o || {}; return new Paragraph({ children, alignment: o.align, spacing: o.spacing || { after: 60 }, keepNext: o.keepNext }); };
    const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const thin = { style: BorderStyle.SINGLE, size: 4, color: 'D5DCE3' };
    const cell = (kids, o) => new TableCell({
      verticalAlign: VerticalAlign.TOP, width: o.w ? { size: o.w, type: WidthType.DXA } : undefined,
      shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined,
      margins: { top: 50, bottom: 50, left: 80, right: 80 }, borders: o.noBorder ? { top: none, bottom: none, left: none, right: none } : { top: thin, bottom: thin, left: thin, right: thin },
      children: kids
    });
    const txtCell = (txt, o) => cell([new Paragraph({ alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [run(txt, { b: o.b, size: o.size || 16, color: o.color })] })], o);
    const table = (tb) => {
      const TW = Math.round(CW * (tb.width || 1)), ws = tb.cols.map((c) => Math.round(c.w * TW));
      return new Table({
        width: { size: TW, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED,
        rows: [new TableRow({ tableHeader: true, children: tb.cols.map((c, i) => txtCell(c.t, { b: true, fill: '0C2839', color: 'FFFFFF', w: ws[i], right: isNum(c), size: 15 })) })]
          .concat(tb.rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((v, i) => txtCell(cellText(v, tb.cols[i]), { w: ws[i], right: isNum(tb.cols[i]), b: tb.boldRows && tb.boldRows.includes(ri), fill: tb.boldRows && tb.boldRows.includes(ri) ? 'EAF1EC' : (ri % 2 ? 'F8FAFB' : undefined) })) })))
      });
    };
    const image = (img, wmm) => new ImageRun({ type: img.type || 'png', data: img.data, transformation: { width: PX(wmm), height: Math.round(PX(wmm) * img.h / img.w) } });
    const H = (txt) => para([run(txt, { b: true, size: 28, color: '0C2839' })], { spacing: { before: 280, after: 120 }, keepNext: true });
    const H3 = (txt) => para([run(txt, { b: true, size: 20, color: '191919' })], { spacing: { before: 160, after: 80 }, keepNext: true });
    const kids = [];
    if (M.logo) kids.push(para([image(M.logo, 42)], { spacing: { after: 120 } }));
    kids.push(para([run(M.title, { b: true, size: 34, color: '0C2839' })], { spacing: { after: 60 } }));
    kids.push(para([run(M.asof, { size: 17, color: '5B6670' })], { spacing: { after: 100 } }));
    const iw = [Math.round(CW * 0.22), Math.round(CW * 0.78)];
    kids.push(new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: iw, layout: TableLayoutType.FIXED,
      rows: M.info.map((p) => new TableRow({ children: [txtCell(p[0], { b: true, w: iw[0], fill: 'F3F6F8' }), txtCell(p[1], { w: iw[1] })] })) }));
    M.sections.forEach((s) => {
      kids.push(H(s.title));
      s.blocks.forEach((b) => {
        if (b.type === 'kpis') {
          const w = Math.round(CW / M.kpis.length);
          kids.push(new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: M.kpis.map(() => w), layout: TableLayoutType.FIXED, rows: [new TableRow({ children: M.kpis.map((k) => cell(
            [para([run(k.label.toUpperCase(), { b: true, size: 14, color: '5B6670' })]), para([run(k.value, { b: true, size: 36 }), run(k.unit ? ' ' + k.unit : '', { b: true, size: 18, color: '5B6670' })])]
              .concat(k.lines.filter(Boolean).map((l) => para([run(l, { size: 14, color: '5B6670' })], { spacing: { after: 20 } }))), { w })) })] }));
        } else if (b.type === 'charts2' || b.type === 'chart') {
          const items = b.type === 'chart' ? [{ title: b.title, img: b.img, w: b.w }] : b.items;
          items.forEach((it) => {
            kids.push(H3(it.title));
            let wmm = Math.min(CWmm, it.img.w * (it.w && it.w < 0.4 ? 0.3 : 0.24));
            const hmm = wmm * it.img.h / it.img.w; if (hmm > 170) wmm *= 170 / hmm;
            kids.push(para([image(it.img, wmm)], { spacing: { after: 120 } }));
          });
        } else if (b.type === 'table') {
          if (b.title) kids.push(H3(b.title));
          kids.push(b.rows.length ? table(b) : para([run('–', { color: '5B6670' })]));
          kids.push(para([run('')], { spacing: { after: 80 } }));
        } else if (b.type === 'text') kids.push(para([run(b.text, { size: 16, color: '5B6670' })], { spacing: { before: 60, after: 120 } }));
      });
    });
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      run(M.footer + ' · ', { size: 15, color: '5B6670' }), new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 15, color: '5B6670', font: FONT })] })] });
    const doc = new Document({
      creator: 'RegaPro', title: M.title,
      styles: { default: { document: { run: { font: FONT, size: 18 } } } },
      sections: [{ properties: { page: { size: { width: tw(210), height: tw(297), orientation: PageOrientation.LANDSCAPE }, margin: { top: tw(14), bottom: tw(14), left: tw(15), right: tw(15) } } }, footers: { default: footer }, children: kids }]
    });
    saveBlob(await Packer.toBlob(doc), M.file + '.docx');
  }

  /* ---------- Excel (.xlsx) ---------- */
  async function buildXlsx(M) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839', used = new Set();
    const sheetName = (s) => { let n = String(s).replace(/[\[\]:*?/\\]/g, ' ').slice(0, 31).trim() || 'Sheet'; let k = 2; const base = n; while (used.has(n.toLowerCase())) n = (base.slice(0, 28) + ' ' + k++); used.add(n.toLowerCase()); return n; };
    const fmtFor = (c) => c.type === 'int' ? '#,##0' : c.type === 'pct' ? '0%' : c.type === 'num' ? (c.d === 0 ? '#,##0' : c.d === 2 ? '#,##0.00' : '#,##0.0') : c.type === 'date' ? 'yyyy-mm-dd' : undefined;
    const toCell = (v, c) => { if (v == null || v === '') return null; if (c.type === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(toMs(v)); return v; };
    const writeTable = (ws, tb, r0, title) => {
      let r = r0;
      if (title) { const tc = ws.getCell(r, 1); tc.value = title; tc.font = { bold: true, size: 12, color: { argb: NAVY } }; r++; }
      const hr = ws.getRow(r);
      tb.cols.forEach((c, i) => { const cl = hr.getCell(i + 1); cl.value = c.t; cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true, horizontal: isNum(c) ? 'right' : 'left' }; });
      hr.height = 30;
      tb.rows.forEach((row, ri) => {
        r++; const xr = ws.getRow(r);
        row.forEach((v, i) => {
          const c = tb.cols[i], cl = xr.getCell(i + 1);
          cl.value = toCell(v, c); const nf = fmtFor(c); if (nf && typeof cl.value !== 'string') cl.numFmt = nf;
          cl.alignment = { vertical: 'top', wrapText: !isNum(c) && c.w > 0.2 };
          if (tb.boldRows && tb.boldRows.includes(ri)) { cl.font = { bold: true }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEAF1EC' } }; }
        });
      });
      return { next: r + 2, lastRow: r };
    };
    const widths = (ws, tb, base) => tb.cols.forEach((c, i) => { const col = ws.getColumn(i + 1); const w = Math.max(10, Math.min(70, Math.round(c.w * (base || 160)))); col.width = Math.max(col.width || 0, w); });
    const tableSheet = (name, tb) => {
      const ws = wb.addWorksheet(sheetName(name), { views: [{ state: 'frozen', ySplit: 1 }] });
      widths(ws, tb); const res = writeTable(ws, tb, 1);
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: res.lastRow, column: tb.cols.length } };
      return ws;
    };
    const sum = wb.addWorksheet(sheetName(M.tx.summarySheet));
    sum.getColumn(1).width = 34; sum.getColumn(2).width = 16; sum.getColumn(3).width = 16; sum.getColumn(4).width = 70; for (let c = 5; c <= 10; c++) sum.getColumn(c).width = 14;
    sum.getCell('A1').value = M.title; sum.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    sum.getCell('A2').value = M.asof; sum.getCell('A2').font = { color: { argb: 'FF5B6670' } };
    let r = 4;
    M.info.forEach((p) => { sum.getCell(r, 1).value = p[0]; sum.getCell(r, 1).font = { bold: true }; sum.getCell(r, 2).value = p[1]; r++; });
    r++;
    r = writeTable(sum, { cols: [{ t: M.tx.kpi, w: 0.3 }, { t: M.tx.value, w: 0.2 }, { t: '', w: 0.5 }], rows: M.kpis.map((k) => [k.label, k.raw, k.lines.join(' · ')]) }, r).next;
    const imgs = [];
    M.sections.forEach((s) => {
      const tables = s.blocks.filter((b) => b.type === 'table');
      s.blocks.forEach((b) => { if (b.type === 'charts2') b.items.forEach((it) => imgs.push(it)); if (b.type === 'chart') imgs.push({ title: b.title, img: b.img }); });
      if (s.key === 'summary') { tables.forEach((tb) => { r = writeTable(sum, tb, r, tb.title).next; }); return; }
      if (!tables.length || s.key === 'register') return;
      if (tables.length === 1 && !tables[0].title) { tableSheet(s.title, tables[0]); return; }
      const ws = wb.addWorksheet(sheetName(s.title)); let rr = 1;
      tables.forEach((tb) => { widths(ws, tb); rr = writeTable(ws, tb, rr, tb.title).next; });
    });
    tableSheet(M.tx.records, M.records);
    if (imgs.length) {
      const ws = wb.addWorksheet(sheetName(M.tx.charts)); ws.getColumn(1).width = 110; let row = 1;
      imgs.forEach((it) => {
        ws.getCell(row, 1).value = it.title; ws.getCell(row, 1).font = { bold: true, size: 12, color: { argb: NAVY } };
        const w = Math.min(900, it.img.w), h = Math.round(w * it.img.h / it.img.w);
        const id = wb.addImage({ base64: it.img.dataUrl, extension: 'png' });
        ws.addImage(id, { tl: { col: 0, row }, ext: { width: w, height: h } });
        row += Math.ceil(h / 20) + 3;
      });
    }
    const buf = await wb.xlsx.writeBuffer();
    saveBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), M.file + '.xlsx');
  }
  function exportCsv(holes) {
    const tb = registerTable(holes);
    const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const csv = '﻿' + [tb.cols.map((c) => c.t), ...tb.rows.map((r) => r.map((v, i) => tb.cols[i].type === 'pct' && v != null ? Math.round(v * 100) : (typeof v === 'number' ? +v.toFixed(2) : v)))].map((r) => r.map(esc).join(',')).join('\r\n');
    saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'ETT-Geotech_sample-log_' + TODAY() + '.csv');
  }
  function openExport() {
    if (!HOLES.length) return;
    const saved = store.get('sl_exp_secs', null);
    const box = $('expSecs'); box.innerHTML = '';
    EXP_SECS.forEach((k) => { const lab = el('label', { class: 'chk' + (k === 'dq' ? ' adm' : '') }, box); const cb = el('input', { type: 'checkbox', value: k }, lab); cb.checked = saved ? saved.includes(k) : true; el('span', null, lab, t('exp.s.' + k)); });
    const fs = store.get('sl_exp_fmt', 'docx');
    document.querySelectorAll('input[name=expFmt]').forEach((r) => { r.checked = r.value === fs; });
    $('expLang').value = LANG;
    const sc = $('expScopeSel'); sc.innerHTML = '';
    el('option', { value: 'all' }, sc, t('exp.scAll', fmtI(FH.length)));
    if (SEL && BYH.has(SEL)) { const o = el('option', { value: 'hole' }, sc, t('exp.scHole', SEL)); if (TAB === 'plan') o.selected = true; }
    syncExp(); setExpStatus('');
    const d = $('expDlg'); if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
  }
  function expHoles() { return $('expScopeSel').value === 'hole' && SEL && BYH.has(SEL) ? [BYH.get(SEL)] : FH.slice(); }
  function syncExp() {
    const f = (document.querySelector('input[name=expFmt]:checked') || {}).value || 'docx';
    $('expSecs').classList.toggle('off', f === 'csv');
    const hs = expHoles(); $('expScope').textContent = t('exp.scope', hs.length > 12 ? fmtI(hs.length) : hs.map((h) => h.hole).join(', '));
  }
  function setExpStatus(msg, kind) { const s = $('expStatus'); s.innerHTML = ''; s.className = kind === 'err' ? 'err' : ''; if (kind === 'busy') el('span', { class: 'spin' }, s); if (msg) s.appendChild(document.createTextNode(msg)); }
  async function runExport() {
    const f = (document.querySelector('input[name=expFmt]:checked') || {}).value || 'docx';
    const lang = $('expLang').value === 'en' ? 'en' : 'mn';
    store.set('sl_exp_fmt', f);
    const holes = expHoles();
    if (f === 'csv') { const pl = LANG; LANG = lang; try { exportCsv(holes); } finally { LANG = pl; ISSUES = null; } setExpStatus(t('exp.done')); return; }
    const sel = {}, picked = [];
    document.querySelectorAll('#expSecs input').forEach((cb) => { sel[cb.value] = cb.checked; if (cb.checked) picked.push(cb.value); });
    store.set('sl_exp_secs', picked);
    if (!picked.length) { setExpStatus(t('exp.pick'), 'err'); return; }
    const go = $('expGo'); go.disabled = true; setExpStatus(t('exp.working'), 'busy');
    try {
      const M = await buildModel(sel, holes, lang, holes.length === 1 && $('expScopeSel').value === 'hole');
      const pl = LANG; LANG = lang;
      try { if (f === 'pdf') await buildPdf(M); else if (f === 'docx') await buildDocx(M); else await buildXlsx(M); } finally { LANG = pl; }
      setExpStatus(t('exp.done'));
    } catch (e) { console.error(e); setExpStatus(t('exp.err', (e && e.message) || e), 'err'); }
    finally { go.disabled = false; }
  }

  /* ---------------- Хэл, үйл явдал ---------------- */
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('[data-i18n-title]').forEach((n) => { n.title = t(n.dataset.i18nTitle); n.setAttribute('aria-label', t(n.dataset.i18nTitle)); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    if (USER) $('userBtn').textContent = USER + ' · ' + t('signout');
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => setTab(b.id.slice(2))));
    $('clearAll').addEventListener('click', () => { F.exStatus.clear(); F.exProg.clear(); F.exGroup.clear(); F.exPdf.clear(); renderFilters(); update(); });
    let sq = null; $('holeSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { HS.q = e.target.value; renderHoles(); }, 140); });
    let pq = null; $('planSearch').addEventListener('input', () => { clearTimeout(pq); pq = setTimeout(renderPlan, 140); });
    $('planFilter').addEventListener('click', (e) => { const b = e.target.closest('button[data-f]'); if (!b) return; PLANF = b.dataset.f; renderPlan(); });
    $('pvMode').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (!b || b.disabled) return; VIEW = b.dataset.v; store.set('sl_pv_view', VIEW); showView(SEL ? BYH.get(SEL) : null); });
    $('lgLeg').addEventListener('click', () => { LGLEG = !LGLEG; store.set('sl_log_leg', LGLEG ? '1' : '0'); const h = SEL && BYH.get(SEL), x = logInfo(h); if (h && x && LV.hole) renderLogLegend(h, x); else $('lgLeg').setAttribute('aria-pressed', String(LGLEG)); });
    $('lgIn').addEventListener('click', () => zoomLog(1)); $('lgOut').addEventListener('click', () => zoomLog(-1)); $('lgFit').addEventListener('click', () => zoomLog(0));
    const wideBtn = $('lgWide');
    if (wideBtn) wideBtn.addEventListener('click', () => { LG_WIDE = !LG_WIDE; store.set('sl_lg_wide', LG_WIDE ? '1' : '0'); const h = SEL && BYH.get(SEL); if (h && viewMode(h) === 'log') showLog(h); });
    const geoBtn = $('lgGeo');
    if (geoBtn) { geoBtn.setAttribute('aria-pressed', String(GEO_ON)); geoBtn.addEventListener('click', () => { GEO_ON = !GEO_ON; store.set('sl_log_geo', GEO_ON ? '1' : '0'); geoBtn.setAttribute('aria-pressed', String(GEO_ON)); const h = SEL && BYH.get(SEL); if (h && viewMode(h) === 'log') showLog(h); else geoNote(h); }); }
    const presets = $('lgPresets');
    if (presets) presets.addEventListener('click', (e) => { const b = e.target.closest('button[data-sc]'); if (b) setLogScale(+b.dataset.sc); });
    $('viewer').addEventListener('wheel', (e) => { if (!(e.ctrlKey || e.metaKey) || !LV.hole) return; e.preventDefault(); zoomLog(e.deltaY < 0 ? 1 : -1, e.clientY); }, { passive: false });
    $('refreshBtn').addEventListener('click', () => { if (API) loadAll(true); });
    $('filterToggle').addEventListener('click', () => { const f = $('filters'); const o = !f.classList.contains('open'); f.classList.toggle('open', o); $('filterToggle').setAttribute('aria-expanded', String(o)); });
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); ISSUES = null; applyI18n(); if (HOLES.length) { renderFilters(); update(); } }));
    $('expBtn').addEventListener('click', openExport); $('expBtnTop').addEventListener('click', openExport);
    $('expClose').addEventListener('click', () => $('expDlg').close()); $('expCancel').addEventListener('click', () => $('expDlg').close()); $('expGo').addEventListener('click', runExport);
    document.querySelectorAll('input[name=expFmt]').forEach((r) => r.addEventListener('change', syncExp)); $('expScopeSel').addEventListener('change', syncExp);
    window.addEventListener('hashchange', () => { const h = parseHash(); if (h.hole && h.hole !== SEL && BYH.has(h.hole)) SEL = h.hole; if (h.tab && h.tab !== TAB) setTab(h.tab, true); else if (TAB === 'plan') renderPlan(); });
    let rt = null, lw = 0; new ResizeObserver(() => { const w = $('main').clientWidth; if (Math.abs(w - lw) < 4) return; lw = w; clearTimeout(rt); rt = setTimeout(() => { if (TAB !== 'plan') renderTab(); else if (LV.hole && SEL) showLog(BYH.get(SEL)); if (MAP.failed) svgMap(); }, 160); }).observe($('main'));
    setInterval(() => { if (!document.hidden && API && HOLES.length && TAB !== 'plan') loadAll(true); }, CONFIG.refreshMin * 60e3);
  }

  /* ---------------- Эхлэл ---------------- */
  function boot() {
    applyI18n(); wire();
    const h0 = parseHash(); if (h0.hole) SEL = WANT = h0.hole; if (h0.tab) setTab(h0.tab, true);
    if (window.SL_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.SL_FIXTURE;
      API = {
        query: (url) => { const key = Object.keys(fx.layers).find((k) => url.indexOf(k) >= 0); return Promise.resolve({ features: key ? fx.layers[key] : [] }); },
        get: (url) => Promise.resolve(/FeatureServer\/1$/.test(url) ? { fields: fx.unitFields || [] } : {}),
        search: () => Promise.resolve(fx.plans),
        pdf: (p, onProg) => fetch(fx.pdf).then((r) => r.arrayBuffer()).then((b) => { onProg && onProg(b.byteLength, b.byteLength); return b; }),
        findLog: (title) => {
          if (String(title) === CONFIG.geoTitle) return Promise.resolve(fx.geo ? { id: 'geo', title: CONFIG.geoTitle, modified: fx.geoModified || 1 } : null);
          return Promise.resolve(fx.log ? { id: 'log', title: 'ETT_log_data', modified: fx.logModified || Date.now() } : null);
        },
        file: (it) => fetch(it && it.id === 'geo' ? fx.geo : fx.log).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      };
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      ADMIN = fx.admin !== false; document.body.classList.toggle('is-admin', ADMIN);
      loadAll(false);
      return;
    }
    if (typeof window.require !== 'function') { showError(t('err.lib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        search: async (q) => {
          let start = 1, out = [];
          for (let i = 0; i < 10 && start > 0; i++) {
            const d = (await esriRequest(sharing + '/rest/search', { query: { f: 'json', q, num: 100, start, sortField: 'modified', sortOrder: 'desc' }, responseType: 'json' })).data;
            out = out.concat(d.results || []); start = d.nextStart;
          }
          return out;
        },
        // PDF-ийг нэвтэрсэн эрхээр татна; нийтэд нээлттэй бол явцыг харуулж урсгалаар уншина
        pdf: async (p, onProg) => {
          const url = sharing + '/rest/content/items/' + p.id + '/data';
          if (p.access === 'public' && window.fetch && window.ReadableStream) {
            try {
              const res = await fetch(url);
              if (res.ok && res.body) {
                const total = +res.headers.get('content-length') || p.size || 0, reader = res.body.getReader(), chunks = []; let got = 0;
                for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProg && onProg(got, total); }
                const out = new Uint8Array(got); let o = 0; chunks.forEach((c) => { out.set(c, o); o += c.length; });
                return out.buffer;
              }
            } catch (e) { /* доорх замаар */ }
          }
          return esriRequest(url, { responseType: 'array-buffer' }).then((r) => r.data);
        },
        // Лог өгөгдлийн Excel: байгууллагын хаалттай файл, нэрээр нь хайна (хамгийн сүүлд шинэчлэгдсэн)
        findLog: async (title) => {
          const d = (await esriRequest(sharing + '/rest/search', { query: { f: 'json', q: 'title:"' + title + '" AND type:"Microsoft Excel"', num: 20, sortField: 'modified', sortOrder: 'desc' }, responseType: 'json' })).data;
          return (d.results || []).find((it) => String(it.title || '').replace(/\.xlsx$/i, '').toLowerCase() === title.toLowerCase()) || null;
        },
        file: (it) => esriRequest(sharing + '/rest/content/items/' + it.id + '/data', { responseType: 'array-buffer' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('signout');
          setAdmin(!!(p.user && p.user.role === 'org_admin'));
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
        }).catch(() => {});
        loadAll(false);
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => showError(t('err.signin', (e && e.message) || e)));
      });
    }, () => showError(t('err.lib')));
  }
  window.SL = { boot, _state: F };
})();
