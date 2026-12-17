/* =====================================================================
   RegaPro · ЭТТ Геотех — Цооногийн 3D орчин
   1-р алхам: газрын гадарга, хил, бүх цооногийн аман хэсэг ба гүн (төлвөөр)
   2-р алхам: цооногийг лог өгөгдлөөр өнгөлөх (Литологи · Trigtek · Геотех бүс), тайлбар, шүүлтүүр
   3-р алхам: гадарга — газрын зураг солих, рельеф (сүүдэр, изохипс, босоо өсгөлт), координат, хэмжилт
   4-р алхам: нүүрсний давхаргын загвар (үе давхарга бүрийн тааз/суурийг TIN гадаргуугаар)
   5-р алхам: зүсэлт — шугамын дагуух гадарга, давхарга, цооног, хагарал (PNG/SVG)
   ===================================================================== */
window.V3 = (function () {
  'use strict';
  const SVC = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    programs: [
      { id: 'aug26', url: SVC + 'Aug_2026/FeatureServer/0', fields: 'Label,PLANNED_DE,Final_Dept,GT_status,AZI,DIP' },
      { id: 'ph2', url: SVC + 'july_2026_Phase2/FeatureServer/0', fields: 'Label,Final_Dept,GT_status' },
      { id: 'gt', url: SVC + 'GT_planned/FeatureServer/0', fields: 'Label,Planned_Depth,Completed_Depth,GT_status,Elevation' }
    ],
    overlays: [
      { id: 'area', url: SVC + 'Project_area/FeatureServer/0', color: [242, 209, 107], width: 2.5, chk: 'lyArea', where: "Type IS NULL OR Type <> 'SEC LINES'" },   // давхаргад «SEC LINES» шугамууд нэмэгдсэн — зөвхөн хүрээг харуулна
      { id: 'lic', url: SVC + 'License/FeatureServer/0', color: [255, 255, 255], width: 1.8, chk: 'lyLic' },
      { id: 'fault', url: SVC + 'Faults/FeatureServer/0', color: [255, 90, 90], width: 2, chk: 'lyFault' },
      { id: 'outcrop', url: SVC + 'Outcrop/FeatureServer/0', color: [64, 62, 62], width: 1.6, chk: 'lyOutcrop', popup: true }
    ],
    dailyUrl: SVC + 'survey123_de52e203fb8f4910a02c81194d7b2607/FeatureServer/0',
    imagery: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
    ago: 'https://services.arcgisonline.com/ArcGIS/rest/services/',
    elevation: 'https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer',
    logTitle: 'ETT_log_data',   // лог багануудын өгөгдөл (Excel) — байгууллагын хаалттай файл
    geoTitle: 'ETT_geophys_data',   // геофизик: хазайлт, ан цав (AC) — мөн хаалттай файл
    fracR: 5,   // ан цавын дискийн радиус, м (харагдахуйц болгож томсгосон)
    tubeWidth: 9, planWidth: 3, thinWidth: 4, logWidth: 12
  };
  const $ = (id) => document.getElementById(id);
  const store = { get: (k, d) => { try { const v = localStorage.getItem('v3_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('v3_' + k, JSON.stringify(v)); } catch (e) { /* */ } } };

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Цооногийн 3D орчин · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Цооногийн 3D орчин',
      asof: '{0} цооног · {1} нь өрөмдөгдсөн · нийт {2} м', signout: 'Гарах', loading: 'Ачаалж байна…', 'scene.loading': '3D орчин бэлдэж байна…',
      's.view': 'Харагдац', 's.ground': 'Газрын гадарга', 's.labels': 'Цооногийн нэр', 's.plan': 'Төлөвлөсөн үлдсэн гүн', 's.area': 'Төслийн талбай', 's.lic': 'Тусгай зөвшөөрөл', 's.fault': 'Хагарал', 's.outcrop': 'Гарш', 's.frac': 'Ан цав (геофизик AC)', 'fr.lo': '< 30°', 'fr.mid': '30–60°', 'fr.hi': '≥ 60°', 'fr.tip': 'Ан цав · {0} м', 'fr.dip': 'налуу {0}° → {1}°', 'c.geo': 'Геофизик', 'c.dev': 'Тэнхлэг (хазайлтаар)', 'c.devV': 'хэмжсэн · хамгийн их {0}°', 'c.frac': 'Ан цав (AC)', 'c.fracV': '{0} ш · налуу {1}–{2}°', 'c.wl': 'Усны түвшин', 's.lyErr': 'ачаалагдсангүй',
      's.status': 'Төлөв', 's.holes': 'Цооног', 's.search': 'Цооног хайх', 's.noloc': 'Байршилгүй: {0}', 's.none': 'Олдсонгүй',
      'b.all': 'Бүх цооног', 'b.top': 'Дээрээс', 'b.side': 'Хажуугаас',
      hint: 'Зүүн товч: зөөх · Баруун товч: эргүүлэх · Дугуй: ойртуулах · Газар доорх цооногийг харахын тулд гадаргыг тунгалаг болгоно',
      'st.plan': 'Төлөвлөсөн', 'st.wo': 'Ажлын захиалга', 'st.drill': 'Өрөмдөж байна', 'st.done': 'Өрөмдлөг дууссан', 'st.lab': 'Лабораторид', 'st.rej': 'Цуцалсан', 'st.other': 'Бусад',
      'pg.aug26': '2026 · 8-р сар', 'pg.ph2': '2026 · 2-р үе', 'pg.gt': 'GT төлөвлөгөө', 'pg.none': 'Хөтөлбөрт ороогүй',
      'c.prog': 'Хөтөлбөр', 'c.planned': 'Төлөвлөсөн гүн', 'c.drilled': 'Өрөмдсөн гүн', 'c.collar': 'Аман хэсгийн өндөр', 'c.bottom': 'Ёроолын өндөр', 'c.dip': 'Налуу · азимут', 'c.coord': 'Байршил', 'c.open': 'Дээжийн бүртгэлд нээх ↗',
      'u.m': 'м', 'u.masl': 'м (д.т.д)', 'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Номын сан ачаалагдсангүй. Хуудсыг дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалагдсангүй: {0}', 'err.scene': '3D орчин нээгдсэнгүй: {0}. Төхөөрөмж эсвэл хөтөч WebGL дэмжихгүй байж магадгүй.',
      's.color': 'Өнгөөр ялгах', 'cb.status': 'Төлөв', 'cb.line': 'Зөвхөн шугам', 'lg.line': 'Цооног бүр нимгэн шугам, өнгө нь төлөв — багана (литологи, бүс) нуугдана.', 'cb.lith': 'Литологи', 'cb.trig': 'Trigtek лог', 'cb.zone': 'Геотех бүс',
      'cbs.lith': 'төлөвлөгөөт', 'cbs.trig': 'өрөмдлөгийн бодит', 'cbs.zone': 'бүс · давхарга',
      'lg.loading': 'Лог өгөгдөл ачаалж байна…', 'lg.none': 'Лог өгөгдлийн файл олдсонгүй.', 'lg.err': 'Лог өгөгдөл уншигдсангүй: {0}',
      'lg.holes': '{0} цооногт өгөгдөл байна · {1} м', 'lg.fade': 'Цайвар хэсэг — өрөмдөөгүй гүн (төлөвлөгөө)', 'lg.thin': 'Нимгэн шугам — энэ баганын өгөгдөлгүй цооног',
      'lg.allOn': 'Бүгдийг харуулах', 'lg.allOff': 'Бүгдийг нуух', 'lg.other': 'Бусад', 'lg.unk': 'Тодорхойгүй',
      'c.log': '{0} · гүнээр', 'c.noLog': 'Энэ цооногт {0} өгөгдөл алга', 'tip.drill': 'өрөмдсөн', 'tip.plan': 'төлөвлөсөн',
      's.bm': 'Газрын зураг', 'bm.img': 'Сансрын зураг', 'bm.imgl': 'Сансар + нэр', 'bm.topo': 'Топограф', 'bm.otm': 'Изохипстэй топо', 'bm.relief': 'Рельеф', 'bm.dark': 'Бараан',
      's.relief': 'Рельеф', 's.exag': 'Босоо өсгөлт', 's.hs': 'Рельефийн сүүдэр', 's.ct': 'Изохипс', 's.layers': 'Давхарга',
      'ct.busy': 'тооцоолж байна…', 'ct.done': '{0}–{1} м', 'ct.err': 'тооцоолж чадсангүй', 'exag.note': 'Өндрийг ×{0} өсгөсөн (цооногийн гүн ч мөн адил)',
      'b.meas': 'Хэмжих', 'm.title': 'Хэмжилт', 'm.hint': 'Газар эсвэл цооног дээр дарж цэг нэмнэ — цооногийн ам, ёроолд наалдана. 2 цэгээр 3D зай, 3 ба түүнээс дээш цэгээр талбай гарна. Esc — дуусгах.',
      'm.gnd': 'Газар', 'm.top': 'Ам', 'm.bot': 'Ёроол', 'm.tb': 'Ам → ёроол', 'm.dep': '{0} м гүн', 'm.along': 'Цооногийн дагуу', 'm.pts': 'Цэгүүд',
      'm.h2': 'Хэвтээ зай', 'm.h3': '3D зай', 'm.dz': 'Өндрийн зөрүү', 'm.slope': 'Налуу', 'm.az': 'Азимут', 'm.area': 'Талбай', 'm.per': 'Периметр', 'm.n': 'Цэг',
      'm.undo': 'Буцаах', 'm.clear': 'Арилгах', 'm.done': 'Дуусгах', 'm.close': 'Хаах', 'u.km': 'км', 'u.ha': 'га', 'u.m2': 'м²',
      's.seam': 'Нүүрсний давхарга', 'sm.show': 'Давхаргын загвар харуулах', 'sm.op': 'Тод байдал', 'sm.holes': '{0} цооног', 'sm.thk': '~{0} м',
      'sm.wait': 'Лог өгөгдөл ачаалсны дараа загвар үүснэ…', 'sm.err': 'Загвар үүсгэж чадсангүй', 'sm.tipH': '{0} давхарга', 'sm.tip': '{0} цооногоор', 'sm.elev': 'Энэ цэгийн өндөр ≈ {0} м (д.т.д)',
      'sm.note': 'Литологийн (төлөвлөгөөт) баганын давхаргын нэрээр цооног бүрийн нүүрсний тааз, суурийг авч, цооногуудын хооронд гурвалжин торон (TIN) гадаргуугаар холбосон ойролцоо загвар. Хагарлын шилжилтийг тооцоогүй, цооноггүй хэсэгт загвар байхгүй.',
      'sm.skip': '3-аас цөөн цооногт таарсан тул загварт ороогүй: {0}.', 'sm.unk': 'Үе нь (A, B, C…) тодорхойгүй тул орхисон цооногууд: {0}.',
      'sm.rules': 'Давхаргын нэрийг хэрхэн нэгтгэсэн бэ',
      'sm.rulesTx': 'Дарааллыг гүнээр нь тогтоосон: дээрээс доош S13 → S12 → S11 → S10 → S9 → S8 → S7 → S4 → S3 → S0.|Тоон үеийг үсэгтэй дүйцүүлсэн: S91–S94 = S9A–S9D, S81–S83 = S8A–S8C, S41–S43 = S4A–S4C (1→A, 2→B, 3→C, 4→D).|Дэд үеийг үндсэн үед нь нийлүүлсэн: S8A1, S8A2 → S8A; S941, S942 → S9D; S4B1–S4B3 → S4B.|S0 ба S3-ын бүх үеийг нэг давхарга болгосон (нягт, нимгэн завсартай).|S101/S102 → S10, S111/S112 → S11.|Нэг цооногт нэг үе олон интервалтай бол 10 м-ээс бага завсартайг нийлүүлж, хамгийн их нүүрстэй хэсгийг авсан.',
      'c.seams': 'Нүүрсний давхарга · гүн (м)',
      'r.v3dTitle': '3D харагдац', 'r.v3dNote': 'Тайлан гаргах үеийн 3D орчны харагдац: цооног, нүүрсний давхаргын загвар, зүсэлтийн шугам ба хана, газрын гадарга.', 'r.secLine': 'Зүсэлтийн шугам', 'rf.v3d': '3D харагдацын зураг (тэмдэглэгээтэй)',
      'r.btn': 'Тайлан', 'r.busy': 'Бэлдэж байна…', 'r.err': 'Тайлан гаргаж чадсангүй: {0}',
      'rf.pdf': 'A3 зураг, штамп, хүснэгт', 'rf.docx': 'Word тайлан (.docx)', 'rf.xlsx': 'Бүх өгөгдөл, зурагтай (.xlsx)', 'rf.csv': 'Профиль: гадарга, давхарга', 'rf.dxf': 'AutoCAD зураг, 1:1', 'rf.png': 'Зураг', 'rf.svg': 'Вектор зураг',
      'r.len': 'Шугамын урт', 'r.nholes': 'Зурвас дахь цооног', 'r.col': 'Цооногийн багана', 'r.ground': 'Газрын өндөр', 'r.seams': 'Нүүрсний давхарга', 'r.faults': 'Хагарал (зай)', 'r.by': 'Боловсруулсан',
      'r.pt': 'Цэг', 'r.ch': 'Зай, м', 'r.lat': 'Өргөрөг', 'r.lon': 'Уртраг', 'r.hole': 'Цооног', 'r.status': 'Төлөв', 'r.off': 'Шугамаас, м', 'r.side': 'Тал', 'r.left': 'зүүн', 'r.right': 'баруун',
      'r.collar': 'Амсрын өндөр, м', 'r.drilled': 'Өрөмдсөн, м', 'r.planned': 'Төлөвлөсөн, м', 'r.hseams': 'Нүүрсний давхарга',
      'r.seam': 'Давхарга', 'r.from': 'Эхлэх зай, м', 'r.to': 'Дуусах зай, м', 'r.roof': 'Таазын өндөр, м', 'r.floor': 'Суурийн өндөр, м', 'r.thk': 'Зузаан, м', 'r.mholes': 'Загварын цооног',
      'r.dfrom': 'Гүн (дээд), м', 'r.dto': 'Гүн (доод), м', 'r.roofZ': 'Тааз, м (д.т.д)', 'r.floorZ': 'Суурь, м (д.т.д)', 'r.len2': 'Урт, м', 'r.code': 'Код', 'r.name': 'Нэр', 'r.zTop': 'Дээд өндөр, м', 'r.zBot': 'Доод өндөр, м',
      'r.zGround': 'Газрын өндөр, м', 'r.roofS': 'тааз', 'r.floorS': 'суурь',
      'r.tVtx': 'Шугамын цэгүүд', 'r.tHoles': 'Зурвас дахь цооногууд', 'r.tSeams': 'Давхаргын огтлолцол (зүсэлтийн дагуу)', 'r.tPicks': 'Цооног дахь нүүрсний давхарга', 'r.tIv': 'Лог интервал — {0}', 'r.tProf': 'Профиль', 'r.tFault': 'Хагарлын огтлолцол', 'r.tInfo': 'Ерөнхий мэдээлэл',
      'r.legend': 'Тэмдэглэгээ', 'r.org': 'Байгууллага', 'r.drawing': 'Зураг', 'r.hscale': 'Хэвтээ масштаб', 'r.hSection': 'Зүсэлт', 'r.hPlan': 'Байршлын схем',
      'r.xMain': 'Зүсэлт', 'r.xVtx': 'Шугам', 'r.xHoles': 'Цооног', 'r.xSeams': 'Давхарга', 'r.xPicks': 'Цооног-давхарга', 'r.xIv': 'Лог интервал', 'r.xProf': 'Профиль', 'r.xFault': 'Хагарал',
      'r.dxfNote': 'X = зай (м), Y = өндөр (м, д.т.д), масштаб 1:1 · RegaPro',

      's.secs': 'Зүсэлтүүд', 'sl.draw': '+ Зурах', 'sl.par': 'Зэрэгцээ', 'sl.perp': 'Хөндлөн', 'sl.hz': 'Хэвтээ', 'hz.tip': 'Хэвтээ зүсэлт: тогтмол өндөр эсвэл гүнд бүх цооногийг огтолсон план зураг', 'hz.title': 'Хэвтээ зүсэлт · {0}', 'hz.e': 'Өндөр (д.т.д)', 'hz.d': 'Гүн (гадаргаас)', 'hz.lvE': '{0} м (д.т.д)', 'hz.lvD': '{0} м гүн', 'hz.th': 'Зузаан', 'hz.meta': '{0} цооног огтолсон · {1} хүрээгүй', 'hz.nr': 'Тэр түвшинд хүрээгүй', 'hz.up': 'Дээш 10 м', 'hz.dn': 'Доош 10 м', 'hz.dep': 'гүн {0} м', 'hz.none': 'Энэ түвшинд цооног алга', 'hz.n': 'Х', 'hz.flt': 'Хагарал (гадаргын ул мөр)', 'sm.v': 'Босоо зүсэлт', 'sm.vt': 'Газар дээр шугам зурж огтолно', 'sm.h': 'Хэвтээ зүсэлт', 'sm.ht': 'Тогтмол өндөр эсвэл гүнд огтолсон план', 'sl.pdf': 'PDF',
      'tab.map': 'Газар', 'tab.holes': 'Цооног', 'tab.geo': 'Геологи', 'tab.sec': 'Зүсэлт', 's.bounds': 'Хил хязгаар', 's.struct': 'Бүтэц', 's.show': 'Харуулах', 'lg.more': '+{0} бусад', 'lg.less': 'Хураах', 'sm.about': 'Загварын тухай', 'side.close': 'Самбарыг хураах', 's.clip': 'Ажлын талбайн гадна талыг нуух', 'side.open': 'Самбарыг дэлгэх', 'fs.on': 'Бүтэн дэлгэцээр харах', 'fs.off': 'Бүтэн дэлгэцээс гарах (Esc)',
      'sl.empty': 'Зүсэлт алга. «+ Зурах» дарж газрын зураг дээр шугам татна.', 'sl.pick': 'Зэрэгцээ, хөндлөн зүсэлт гаргахын тулд эхлээд жагсаалтаас нэгийг сонгоно.',
      'sl.open': 'Нээх · давхар дарж нэр өөрчилнө', 'sl.hide': 'Нуух', 'sl.show': 'Харуулах', 'sl.del': 'Устгах', 'sl.hidden': 'нуусан', 'sl.holes': '{0} цооног',
      'sl.rename': 'Зүсэлтийн нэр', 'sl.base': 'суурь', 'sl.step': 'Алхам', 'sl.count': 'Тоо', 'sl.side': 'Тал', 'sl.both': 'Хоёр тал', 'sl.left': 'Зүүн', 'sl.right': 'Баруун',
      'sl.make': 'Үүсгэх', 'sl.cancel': 'Болих', 'sl.undel': '{0} устгасан', 'sl.undo': 'Буцаах', 'sl.n': '{0} зүсэлт', 'sl.parHint': 'Чиглэл нь {0}-ийн эхнээс төгсгөл рүү. Шинэ зүсэлтүүд ижил урт, ижил хэлбэртэй.',
      'sec.dock': 'Зүсэлт', 'sec.dockTip': 'Зүсэлтийг нээх (3D дээрх шугам, хана дээр дарж ч нээнэ)',
      'sec.cmp': 'Зэрэгцүүлж харах', 'sz.in': 'Томруулах', 'sz.out': 'Жижигрүүлэх', 'sz.fit': 'Бүтнээр харах', 'sz.hint': 'Ctrl + хулганы дугуй — томруулах, чирж зөөх', 'sec.cross': '{0} огтлол', 'r.cross': 'Огтлолцох зүсэлт', 'r.allTitle': 'Зүсэлтүүдийн байршил', 'r.tSecs': 'Зүсэлтүүд', 'r.secCol': 'Зүсэлт',
      'rf.pdfall': 'Бүх зүсэлт нэг PDF-д (байршлын зурагтай)', 'rf.allLbl': 'Бүгд',
      'b.sec': 'Зүсэлт', 'sec.title': 'Зүсэлт {0}', 'sec.draw': 'Зүсэлтийн шугам',
      'sec.hint': 'Газар эсвэл цооног дээр дарж шугамын цэгүүдийг нэмнэ (цооног дээр дарвал яг тэр цооногоор дайруулна). 2 ба түүнээс дээш цэг нэмээд «Зүсэлт гаргах» дарна (эсвэл Enter, давхар товшилт). Esc — болих.',
      'sec.make': 'Зүсэлт гаргах', 'sec.cancel': 'Болих', 'sec.meta': '{0} · {1} цооног · зурвас ±{2} м', 'sec.buf': 'Зурвас', 'sec.mv': 'Зөөх', 'sec.mvTip': 'Зүсэлтийг хажуу тийш зэрэгцээ зөөх (25 м алхам)', 'sec.mvRst': 'Анхны байрлал руу буцаах', 'sec.mvAuto': 'Зурвасаар ({0} м)', 'sec.mvL': '◀ {0} м зүүн тийш (A→A′ чиглэлээр)', 'sec.mvR': '{0} м баруун тийш ▶ (A→A′ чиглэлээр)', 'sec.mvLim': 'Хязгаар −{0} … +{1} м', 'sec.ve': 'Босоо өсгөлт', 'sec.auto': 'Авто',
      'sec.col': 'Багана: {0}', 'sec.busy': 'Зүсэлт тооцоолж байна…', 'sec.err': 'Зүсэлт гаргаж чадсангүй: {0}', 'sec.dist': 'Зай', 'sec.elev': 'Өндөр', 'sec.depth': 'Гүн',
      's.glog': 'Каротаж', 'gl.gamma': 'Гамма', 'gl.den': 'Нягт', 'gl.res': 'Эсэргүүцэл', 'gl.cal': 'Кавернометр', 'gl.son': 'Акустик',
      'gl.ugamma': 'API', 'gl.uden': 'г/см³', 'gl.ures': 'Ом·м', 'gl.ucal': 'мм', 'gl.uson': 'µs/м', 'gl.one': 'Нэг замд', 'gl.sep': 'Тусдаа',
      'gl.load': 'Каротажийн өгөгдөл ачаалж байна…', 'gl.none': 'Каротажийн өгөгдөл олдсонгүй.', 'gl.n': '{0} цооногт каротаж бий. Зүсэлт дээр цооногийн хажууд харагдана.',
      'cut.btn': '✂ Тайрах', 'cut.tip': '3D талбайг энэ зүсэлтээр тайрч нэг талыг түр нуух', 'cut.flip': '⇄ Тал солих', 'cut.flipTip': 'Нөгөө талыг нуух', 'slc.btn': '▤ Зүсмэл', 'slc.tip': '3D дээр зөвхөн зүсэлтийн зурвасыг (±{0} м) харуулж, гадна талыг түр нуух',
      'sp.side': 'Зүсэлтийн тохиргоо', 'sp.leg': 'Тайлбар',
      'an.btn': '✎ Тэмдэглэгээ', 'an.horizon': 'Давхарга холбох', 'an.contact': 'Литологийн зааг', 'an.fault': 'Хагарал', 'an.water': 'Усны түвшин', 'an.line': 'Зураас', 'an.text': 'Текст',
      'an.lbl': 'Нэр / тайлбар', 'an.ph': 'Жишээ: C3 нүүрсний үе', 'an.undo': '↶ Сүүлийнхийг буцаах', 'an.restore': '↶ Сэргээх', 'an.clear': 'Цэвэрлэх', 'an.cleared': '{0} тэмдэглэгээ арилгалаа. «↶ Сэргээх» дарж буцаана.',
      'an.hint': '{0}: зүсэлт дээр цэгүүд тавиад, сүүлийн цэг дээр давхар дарж дуусгана. Цооногийн заагт ойртоход цэг өөрөө наалдана.',
      'an.hintDr': '{0}: цэг нэмэх эсвэл сүүлийн цэг дээр давхар дарж дуусгана. Esc — цуцлах.', 'an.hintTx': 'Текст: эхлээд нэр / тайлбараа бичээд зүсэлт дээр нэг товшино.',
      'an.needTx': 'Текстийн нэр / тайлбарыг эхлээд бичнэ үү.', 'an.tip': 'Геологийн тэмдэглэгээ оруулах', 'sec.fault': 'Хагарал', 'sec.oc': 'Гарш', 'r.oc': 'Гарш (зай)',
      'sec.terrain': 'Газрын гадарга', 'sec.off': 'шугамаас {0} м', 'sec.noHoles': 'Зурваст цооног алга — зурвасыг өргөсгөнө үү', 'sec.date': 'Огноо', 'sec.scale': 'Босоо өсгөлт ×{0}',
      'sec.axisX': 'Зай (м)', 'sec.axisZ': 'Өндөр (м, д.т.д)', 'sec.axisD': 'Гүн (м, гадаргаас)', 'sec.note': 'Нүүрсний давхаргын загвар ойролцоо (цооногуудын хооронд TIN); хагарлын шилжилтийг тооцоогүй. Цайвар хэсэг — өрөмдөөгүй гүн.',
      'z.OV': 'Хучаас', 'z.MR': 'Үндсэн тааз', 'z.IR': 'Гол тааз', 'z.CO': 'Нүүрсний давхарга', 'z.IF': 'Гол суурь', 'z.MF': 'Үндсэн суурь', 'z.IB': 'Хоорондын чулуулаг'
    },
    en: {
      docTitle: 'Drillhole 3D · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Drillhole 3D',
      asof: '{0} holes · {1} drilled · {2} m in total', signout: 'Sign out', loading: 'Loading…', 'scene.loading': 'Preparing the 3D scene…',
      's.view': 'View', 's.ground': 'Ground surface', 's.labels': 'Hole names', 's.plan': 'Remaining planned depth', 's.area': 'Project area', 's.lic': 'License', 's.fault': 'Faults', 's.outcrop': 'Outcrop', 's.frac': 'Fractures (geophysics AC)', 'fr.lo': '< 30°', 'fr.mid': '30–60°', 'fr.hi': '≥ 60°', 'fr.tip': 'Fracture · {0} m', 'fr.dip': 'dip {0}° → {1}°', 'c.geo': 'Geophysics', 'c.dev': 'Hole path (deviation)', 'c.devV': 'surveyed · max {0}°', 'c.frac': 'Fractures (AC)', 'c.fracV': '{0} · dip {1}–{2}°', 'c.wl': 'Water level', 's.lyErr': 'did not load',
      's.status': 'Status', 's.holes': 'Holes', 's.search': 'Search holes', 's.noloc': 'No location: {0}', 's.none': 'Nothing found',
      'b.all': 'All holes', 'b.top': 'From above', 'b.side': 'From the side',
      hint: 'Left button: pan · Right button: rotate · Wheel: zoom · Make the ground see-through to view holes underground',
      'st.plan': 'Planned', 'st.wo': 'Work order', 'st.drill': 'Drilling', 'st.done': 'Drilling finished', 'st.lab': 'Lab testing', 'st.rej': 'Rejected', 'st.other': 'Other',
      'pg.aug26': '2026 · August', 'pg.ph2': '2026 · Phase 2', 'pg.gt': 'GT plan', 'pg.none': 'Not in a programme',
      'c.prog': 'Programme', 'c.planned': 'Planned depth', 'c.drilled': 'Drilled depth', 'c.collar': 'Collar elevation', 'c.bottom': 'Bottom elevation', 'c.dip': 'Dip · azimuth', 'c.coord': 'Location', 'c.open': 'Open in Sample log ↗',
      'u.m': 'm', 'u.masl': 'm a.s.l.', 'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'Library failed to load. Please reload the page.', 'err.load': 'Data failed to load: {0}', 'err.scene': 'The 3D scene could not open: {0}. The device or browser may not support WebGL.',
      's.color': 'Colour by', 'cb.status': 'Status', 'cb.line': 'Lines only', 'lg.line': 'Each hole as a thin line coloured by status — the log columns (lithology, zones) are hidden.', 'cb.lith': 'Lithology', 'cb.trig': 'Trigtek log', 'cb.zone': 'Geotech zone',
      'cbs.lith': 'planned', 'cbs.trig': 'as drilled', 'cbs.zone': 'zone · seam',
      'lg.loading': 'Loading log data…', 'lg.none': 'The log data file was not found.', 'lg.err': 'Log data could not be read: {0}',
      'lg.holes': 'Data for {0} holes · {1} m', 'lg.fade': 'Pale part — not yet drilled (plan)', 'lg.thin': 'Thin line — hole without data for this column',
      'lg.allOn': 'Show all', 'lg.allOff': 'Hide all', 'lg.other': 'Other', 'lg.unk': 'Unknown',
      'c.log': '{0} · by depth', 'c.noLog': 'No {0} data for this hole', 'tip.drill': 'drilled', 'tip.plan': 'planned',
      's.bm': 'Basemap', 'bm.img': 'Imagery', 'bm.imgl': 'Imagery + labels', 'bm.topo': 'Topographic', 'bm.otm': 'Topo with contours', 'bm.relief': 'Relief', 'bm.dark': 'Dark',
      's.relief': 'Relief', 's.exag': 'Vertical exaggeration', 's.hs': 'Hillshade', 's.ct': 'Contours', 's.layers': 'Layers',
      'ct.busy': 'calculating…', 'ct.done': '{0}–{1} m', 'ct.err': 'could not be calculated', 'exag.note': 'Heights exaggerated ×{0} (hole depths too)',
      'b.meas': 'Measure', 'm.title': 'Measurement', 'm.hint': 'Click the ground or a hole to add points — it snaps to the collar and the bottom. 2 points give the 3D distance, 3 or more give an area. Esc — finish.',
      'm.gnd': 'Ground', 'm.top': 'Collar', 'm.bot': 'Bottom', 'm.tb': 'Collar → bottom', 'm.dep': 'depth {0} m', 'm.along': 'Along the hole', 'm.pts': 'Points',
      'm.h2': 'Horizontal distance', 'm.h3': '3D distance', 'm.dz': 'Height difference', 'm.slope': 'Inclination', 'm.az': 'Azimuth', 'm.area': 'Area', 'm.per': 'Perimeter', 'm.n': 'Points',
      'm.undo': 'Undo', 'm.clear': 'Clear', 'm.done': 'Finish', 'm.close': 'Close', 'u.km': 'km', 'u.ha': 'ha', 'u.m2': 'm²',
      's.seam': 'Coal seams', 'sm.show': 'Show seam model', 'sm.op': 'Opacity', 'sm.holes': '{0} holes', 'sm.thk': '~{0} m',
      'sm.wait': 'The model is built once log data has loaded…', 'sm.err': 'The model could not be built', 'sm.tipH': 'Seam {0}', 'sm.tip': 'from {0} holes', 'sm.elev': 'Elevation here ≈ {0} m a.s.l.',
      'sm.note': 'An approximate model: coal roof and floor per hole taken by seam name from the (planned) lithology column, joined between holes with a triangulated (TIN) surface. Fault offsets are not modelled and there is no model away from holes.',
      'sm.skip': 'Not modelled (fewer than 3 holes): {0}.', 'sm.unk': 'Left out because the ply (A, B, C…) is unknown: {0}.',
      'sm.rules': 'How seam names were merged',
      'sm.rulesTx': 'Order set by depth: top to bottom S13 → S12 → S11 → S10 → S9 → S8 → S7 → S4 → S3 → S0.|Numbered plies matched to lettered ones: S91–S94 = S9A–S9D, S81–S83 = S8A–S8C, S41–S43 = S4A–S4C (1→A, 2→B, 3→C, 4→D).|Sub-plies merged into their ply: S8A1, S8A2 → S8A; S941, S942 → S9D; S4B1–S4B3 → S4B.|All plies of S0 and S3 merged into one seam each (compact, thin partings).|S101/S102 → S10, S111/S112 → S11.|Where a ply has several intervals in one hole, intervals less than 10 m apart are joined and the part with the most coal is used.',
      'c.seams': 'Coal seams · depth (m)',
      'r.v3dTitle': '3D view', 'r.v3dNote': 'The 3D scene as it was when the report was made: holes, coal seam model, section line and wall, ground surface.', 'r.secLine': 'Section line', 'rf.v3d': '3D view image (with legend)',
      'r.btn': 'Report', 'r.busy': 'Preparing…', 'r.err': 'The report could not be made: {0}',
      'rf.pdf': 'A3 drawing, title block, tables', 'rf.docx': 'Word report (.docx)', 'rf.xlsx': 'All data with images (.xlsx)', 'rf.csv': 'Profile: ground and seams', 'rf.dxf': 'AutoCAD drawing, 1:1', 'rf.png': 'Image', 'rf.svg': 'Vector image',
      'r.len': 'Line length', 'r.nholes': 'Holes in corridor', 'r.col': 'Hole column', 'r.ground': 'Ground elevation', 'r.seams': 'Coal seams', 'r.faults': 'Faults (distance)', 'r.by': 'Prepared by',
      'r.pt': 'Point', 'r.ch': 'Distance, m', 'r.lat': 'Latitude', 'r.lon': 'Longitude', 'r.hole': 'Hole', 'r.status': 'Status', 'r.off': 'Off line, m', 'r.side': 'Side', 'r.left': 'left', 'r.right': 'right',
      'r.collar': 'Collar elevation, m', 'r.drilled': 'Drilled, m', 'r.planned': 'Planned, m', 'r.hseams': 'Coal seams',
      'r.seam': 'Seam', 'r.from': 'From, m', 'r.to': 'To, m', 'r.roof': 'Roof elevation, m', 'r.floor': 'Floor elevation, m', 'r.thk': 'Thickness, m', 'r.mholes': 'Model holes',
      'r.dfrom': 'Depth from, m', 'r.dto': 'Depth to, m', 'r.roofZ': 'Roof, m a.s.l.', 'r.floorZ': 'Floor, m a.s.l.', 'r.len2': 'Length, m', 'r.code': 'Code', 'r.name': 'Name', 'r.zTop': 'Top elevation, m', 'r.zBot': 'Bottom elevation, m',
      'r.zGround': 'Ground elevation, m', 'r.roofS': 'roof', 'r.floorS': 'floor',
      'r.tVtx': 'Line points', 'r.tHoles': 'Holes in the corridor', 'r.tSeams': 'Seams cut by the section', 'r.tPicks': 'Coal seams in holes', 'r.tIv': 'Log intervals — {0}', 'r.tProf': 'Profile', 'r.tFault': 'Fault crossings', 'r.tInfo': 'General information',
      'r.legend': 'Legend', 'r.org': 'Organisation', 'r.drawing': 'Drawing', 'r.hscale': 'Horizontal scale', 'r.hSection': 'Section', 'r.hPlan': 'Location plan',
      'r.xMain': 'Section', 'r.xVtx': 'Line', 'r.xHoles': 'Holes', 'r.xSeams': 'Seams', 'r.xPicks': 'Hole seams', 'r.xIv': 'Log intervals', 'r.xProf': 'Profile', 'r.xFault': 'Faults',
      'r.dxfNote': 'X = distance (m), Y = elevation (m a.s.l.), scale 1:1 · RegaPro',

      's.secs': 'Sections', 'sl.draw': '+ Draw', 'sl.par': 'Parallel', 'sl.perp': 'Cross', 'sl.hz': 'Horizontal', 'hz.tip': 'Horizontal section: plan view of all holes cut at a fixed elevation or depth', 'hz.title': 'Horizontal section · {0}', 'hz.e': 'Elevation (a.s.l.)', 'hz.d': 'Depth (below surface)', 'hz.lvE': '{0} m a.s.l.', 'hz.lvD': '{0} m deep', 'hz.th': 'Thickness', 'hz.meta': '{0} holes cut · {1} not reached', 'hz.nr': 'Not reached at this level', 'hz.up': 'Up 10 m', 'hz.dn': 'Down 10 m', 'hz.dep': 'depth {0} m', 'hz.none': 'No holes at this level', 'hz.n': 'N', 'hz.flt': 'Faults (surface trace)', 'sm.v': 'Vertical section', 'sm.vt': 'Draw a line on the ground', 'sm.h': 'Horizontal section', 'sm.ht': 'Plan cut at a fixed elevation or depth', 'sl.pdf': 'PDF',
      'tab.map': 'Map', 'tab.holes': 'Holes', 'tab.geo': 'Geology', 'tab.sec': 'Sections', 's.bounds': 'Boundaries', 's.struct': 'Structure', 's.show': 'Show', 'lg.more': '+{0} more', 'lg.less': 'Show less', 'sm.about': 'About the model', 'side.close': 'Collapse panel', 's.clip': 'Hide outside the work area', 'side.open': 'Expand panel', 'fs.on': 'Full screen', 'fs.off': 'Exit full screen (Esc)',
      'sl.empty': 'No sections yet. Press “+ Draw” and draw a line on the map.', 'sl.pick': 'Pick a section from the list first to make parallel or cross sections.',
      'sl.open': 'Open · double-click to rename', 'sl.hide': 'Hide', 'sl.show': 'Show', 'sl.del': 'Delete', 'sl.hidden': 'hidden', 'sl.holes': '{0} holes',
      'sl.rename': 'Section name', 'sl.base': 'base', 'sl.step': 'Spacing', 'sl.count': 'Count', 'sl.side': 'Side', 'sl.both': 'Both', 'sl.left': 'Left', 'sl.right': 'Right',
      'sl.make': 'Create', 'sl.cancel': 'Cancel', 'sl.undel': '{0} deleted', 'sl.undo': 'Undo', 'sl.n': '{0} sections', 'sl.parHint': 'Direction runs from the start to the end of {0}. New sections keep its length and shape.',
      'sec.dock': 'Sections', 'sec.dockTip': 'Open a section (or click its line or wall in 3D)',
      'sec.cmp': 'Compare', 'sz.in': 'Zoom in', 'sz.out': 'Zoom out', 'sz.fit': 'Fit to panel', 'sz.hint': 'Ctrl + mouse wheel to zoom, drag to pan', 'sec.cross': '{0} crossing', 'r.cross': 'Crossing sections', 'r.allTitle': 'Section locations', 'r.tSecs': 'Sections', 'r.secCol': 'Section',
      'rf.pdfall': 'All sections in one PDF (with location map)', 'rf.allLbl': 'All',
      'b.sec': 'Section', 'sec.title': 'Section {0}', 'sec.draw': 'Section line',
      'sec.hint': 'Click the ground or a hole to add line points (clicking a hole runs the line exactly through it). Add 2 or more points, then press “Make section” (or Enter, or double-click). Esc — cancel.',
      'sec.make': 'Make section', 'sec.cancel': 'Cancel', 'sec.meta': '{0} · {1} holes · corridor ±{2} m', 'sec.buf': 'Corridor', 'sec.mv': 'Shift', 'sec.mvTip': 'Shift the section sideways in parallel (25 m steps)', 'sec.mvRst': 'Back to original position', 'sec.mvAuto': 'By corridor ({0} m)', 'sec.mvL': '◀ {0} m to the left (looking A→A′)', 'sec.mvR': '{0} m to the right ▶ (looking A→A′)', 'sec.mvLim': 'Limit −{0} … +{1} m', 'sec.ve': 'Vertical exaggeration', 'sec.auto': 'Auto',
      'sec.col': 'Column: {0}', 'sec.busy': 'Calculating the section…', 'sec.err': 'The section could not be made: {0}', 'sec.dist': 'Distance', 'sec.elev': 'Elevation', 'sec.depth': 'Depth',
      's.glog': 'Geophysical logs', 'gl.gamma': 'Gamma', 'gl.den': 'Density', 'gl.res': 'Resistivity', 'gl.cal': 'Caliper', 'gl.son': 'Sonic',
      'gl.ugamma': 'API', 'gl.uden': 'g/cc', 'gl.ures': 'Ohm·m', 'gl.ucal': 'mm', 'gl.uson': 'µs/m', 'gl.one': 'One track', 'gl.sep': 'Separate',
      'gl.load': 'Loading geophysical logs…', 'gl.none': 'No geophysical logs found.', 'gl.n': '{0} holes have logs. Shown next to each hole on the section.',
      'cut.btn': '✂ Cut away', 'cut.tip': 'Cut the 3D scene along this section and hide one side', 'cut.flip': '⇄ Flip side', 'cut.flipTip': 'Hide the other side', 'slc.btn': '▤ Slice', 'slc.tip': 'Show only the section corridor (±{0} m) in 3D and hide everything outside it',
      'sp.side': 'Section settings', 'sp.leg': 'Legend',
      'an.btn': '✎ Annotate', 'an.horizon': 'Correlate horizon', 'an.contact': 'Lithological contact', 'an.fault': 'Fault', 'an.water': 'Water level', 'an.line': 'Line', 'an.text': 'Text',
      'an.lbl': 'Name / note', 'an.ph': 'e.g. C3 coal seam', 'an.undo': '↶ Undo last', 'an.restore': '↶ Restore', 'an.clear': 'Clear', 'an.cleared': '{0} annotations removed. Press “↶ Restore” to bring them back.',
      'an.hint': '{0}: place points on the section and double-click the last point to finish. Points snap to hole contacts nearby.',
      'an.hintDr': '{0}: add points or double-click the last point to finish. Esc cancels.', 'an.hintTx': 'Text: type the name / note first, then click once on the section.',
      'an.needTx': 'Type the text first.', 'an.tip': 'Add geological annotations', 'sec.fault': 'Fault', 'sec.oc': 'Outcrop', 'r.oc': 'Outcrop (distance)',
      'sec.terrain': 'Ground surface', 'sec.off': '{0} m off the line', 'sec.noHoles': 'No holes in the corridor — widen it', 'sec.date': 'Date', 'sec.scale': 'Vertical exaggeration ×{0}',
      'sec.axisX': 'Distance (m)', 'sec.axisZ': 'Elevation (m a.s.l.)', 'sec.axisD': 'Depth (m below surface)', 'sec.note': 'The coal seam model is approximate (TIN between holes); fault offsets are not modelled. Pale part — not yet drilled.',
      'z.OV': 'Overburden', 'z.MR': 'Main roof', 'z.IR': 'Immediate roof', 'z.CO': 'Coal seam', 'z.IF': 'Immediate floor', 'z.MF': 'Main floor', 'z.IB': 'Interburden'
    }
  };
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  const t = (k, ...a) => { let s = (I18N[LANG][k] != null ? I18N[LANG][k] : I18N.mn[k]); if (s == null) return k; a.forEach((v, i) => { s = s.split('{' + i + '}').join(v); }); return s; };
  const nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const fmt = (v, d) => (v == null || !isFinite(v) ? '–' : (d === 0 ? nf0 : nf1).format(v));
  const num = (v) => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
  function el(tag, attrs, parent, text) {
    const n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => { const v = attrs[k]; if (v == null || v === false) return; if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : v); });
    if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n;
  }

  /* ---------------- Цооног ---------------- */
  const HOLE_RE = /^[A-Z]{2,6}_\d{3,6}[A-Z]?$/;
  const LAB_ONLY = new Set((window.ETT_LAB_ONLY_HOLES || []).map((x) => String(x).trim().toUpperCase().replace(/-/g, '_')));
  function normHole(s) { const h = String(s || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_'); return HOLE_RE.test(h) && !LAB_ONLY.has(h) ? h : null; }
  const ST_ORDER = ['drill', 'done', 'lab', 'wo', 'plan', 'rej', 'other'];
  const ST_COLOR = { plan: '#9aa4ad', wo: '#f2a600', drill: '#00b894', done: '#257de0', lab: '#6a4ce2', rej: '#ec4647', other: '#c2c9cf' };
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
  const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  /* ---------------- Лог: өнгө, нэр (Дээжийн бүртгэлийн Strater өнгөтэй ижил) ---------------- */
  const LCOL = {
    SO: '#996633', 'SC-OM': '#996633', LO: '#4b00d2', CL: '#ff2a2a', KL: '#ffccff', SD: '#fff2b3', SA: '#fff2b3', SS: '#ffff99', ST: '#99cccc', MS: '#c8c8c8', MD: '#c8c8c8',
    BMS: '#f2f2f2', CG: '#ff80ff', GV: '#ff9933', CO: '#111111', 'CO-PY': '#3a3a10', WE: '#4d4d4d', ZM: '#ffffff', ZT: '#d6ecec', ZC: '#bdbdbd', XM: '#606060', XT: '#4f7f7f',
    XS: '#a3a35c', TF: '#b8e08a', AND: '#88c830', RH: '#f4a6a6', RHY: '#f4a6a6', EW: '#d9c29a', GAS: '#cfe3f3', GT: '#d8b48c', FT: '#e57373', BR: '#c8a2c8', SI: '#c98a4b', OB: '#bfa58a'
  };
  const LNAME = {
    SO: ['Хөрс', 'Soil'], LO: ['Шавранцар', 'Loam'], CL: ['Шавар', 'Clay'], KL: ['Каолин', 'Kaolin'], SD: ['Элс', 'Sand'], SA: ['Элс', 'Sand'], SS: ['Элсэн чулуу', 'Sandstone'],
    ST: ['Алевролит', 'Siltstone'], MS: ['Аргиллит', 'Mudstone'], MD: ['Аргиллит', 'Mudstone'], BMS: ['Бентонитлог аргиллит', 'Bentonitic mudstone'], CG: ['Конгломерат', 'Conglomerate'],
    GV: ['Хайрга', 'Gravel'], CO: ['Нүүрс', 'Coal'], 'CO-PY': ['Пириттэй нүүрс', 'Coal with pyrite'], WE: ['Өгөршсөн нүүрс', 'Weathered coal'], ZM: ['Нүүрслэг аргиллит', 'Carbonaceous mudstone'],
    XM: ['Нүүрслэг алевролит', 'Carb. siltstone'], XT: ['Нүүрслэг алевролит', 'Carb. siltstone'], TF: ['Туф', 'Tuff'], AND: ['Андезит', 'Andesite'], RH: ['Риолит', 'Rhyolite'], RHY: ['Риолит', 'Rhyolite'],
    BR: ['Брекчи', 'Breccia'], GAS: ['Хий', 'Gas'], FT: ['Хагарлын бүс', 'Fault zone'], SI: ['Силт', 'Silt'], EW: ['Өгөршсөн', 'Weathered']
  };
  const lname = (c) => (c && LNAME[c] ? LNAME[c][LANG === 'en' ? 1 : 0] : '');
  const lcol = (c) => (!c ? '#e3e7eb' : LCOL[c] || LCOL[c.replace(/[^A-Z-]/g, '')] || '#e3e7eb');
  const Z_ORDER = ['OV', 'MR', 'IR', 'CO', 'IF', 'MF', 'IB'];
  const Z_COLOR = { OV: '#257de0', MR: '#f47230', IR: '#00b894', CO: '#f2a600', IF: '#ee7fac', MF: '#008a17', IB: '#6a4ce2', OT: '#9aa4ad' };
  function zoneKey(z) {
    const s = String(z).trim(), u = s.toUpperCase(), first = u.split(/\s+/)[0];
    if (['MR', 'IR', 'IF', 'MF', 'IB'].includes(first)) return first;
    if (/^(OB|OVERBURDEN|COVER)$/.test(first)) return 'OV';
    if (/^(S\d|SEAM)/.test(u)) return 'CO';
    return 'OT';
  }
  const LOG_COLS = ['lith', 'trig', 'zone'];
  const grpColor = (col, g) => (col === 'zone' ? Z_COLOR[g] || Z_COLOR.OT : g === '?' ? '#e3e7eb' : lcol(g));
  const grpName = (col, g) => (col === 'zone' ? (Z_COLOR[g] && g !== 'OT' ? t('z.' + g) : t('lg.other')) : g === '?' ? t('lg.unk') : lname(g));

  let API = null, ESRI = null, HOLES = [], BYH = new Map(), USER = '';
  let VIEW = null, MAP = null, L_COLLAR = null, L_TRACE = null, OVL = {}, OVL_ERR = {}, OC_LAST = null, LV = {}, HL = [], SEL = null;
  const F = { q: '', exSt: new Set(store.get('exSt', [])), exG: {} };
  LOG_COLS.forEach((c) => { F.exG[c] = new Set(store.get('exG_' + c, [])); });
  let COLOR_BY = store.get('colorBy', 'lith');
  if (COLOR_BY !== 'status' && COLOR_BY !== 'line' && !LOG_COLS.includes(COLOR_BY)) COLOR_BY = 'lith';   // line = зөвхөн шугам (баганагүй)
  // Лог өгөгдөл: by — цооног → { lith:[], trig:[], zone:[] }; L_LOG — баганын давхарга (сонгох үед үүсгэнэ)
  const LOG = { state: 'idle', by: new Map(), err: '', stats: {} };
  const L_LOG = {};
  let PLACED = null;
  // Геофизик: by — цооног → { dev:[{d,az,tilt}], ac:[{d,az,dip}], meta }
  const GEO3 = { state: 'idle', by: new Map(), err: '' };
  /* ---- Каротаж (ETT_geophys_data → curves): зүсэлт дээр цооногийн хажууд муруй ---- */
  const GLOG_KEYS = ['gamma_api', 'ssd_gcc', 'lsd_gcc', 'res_shallow_ohmm', 'res_deep_ohmm', 'caliper_mm', 'sonic60_usm', 'sonic80_usm', 'sonic100_usm'];
  const GLOG = [
    { k: 'gamma', f: ['gamma_api'], c: '#1b7f4e', min: 0, max: 300, dp: 0, fill: 'rgba(27,127,78,.16)' },
    { k: 'den', f: ['lsd_gcc', 'ssd_gcc'], c: '#c0392b', min: 1, max: 3, dp: 2 },
    { k: 'res', f: ['res_deep_ohmm', 'res_shallow_ohmm'], c: '#6c3ce0', min: 1, max: 10000, log: true, dp: 0 },
    { k: 'cal', f: ['caliper_mm'], c: '#0c2839', min: 50, max: 300, dp: 0, d: '4 3' },
    { k: 'son', f: ['sonic80_usm', 'sonic60_usm', 'sonic100_usm'], c: '#1f5fbf', min: 200, max: 800, dp: 0 }
  ];

  let L_FRAC = null;

  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let i = 0; i < 40; i++) {
      const d = await API.query(url, Object.assign({ where: '1=1', returnGeometry: false, resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(params && params.returnGeometry ? feats : feats.map((f) => f.attributes));
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  function ingest(sets, daily) {
    BYH = new Map();
    CONFIG.programs.forEach((pg) => {
      (sets[pg.id] || []).forEach((f) => {
        const a = f.attributes || {}, g = f.geometry;
        const hole = normHole(a.Label); if (!hole) return;
        let h = BYH.get(hole);
        const planned = pg.id === 'aug26' ? num(a.Final_Dept) || num(a.PLANNED_DE) : pg.id === 'ph2' ? num(a.Final_Dept) : num(a.Planned_Depth);
        if (!h) {
          h = { hole, prog: pg.id, status: normStatus(a.GT_status), planned, layerDone: null, drilled: null, lon: null, lat: null, z: null, gz: null, dip: num(a.DIP), az: num(a.AZI) };
          BYH.set(hole, h);
        }
        if (h.planned == null && planned != null) h.planned = planned;
        if (pg.id === 'gt' && num(a.Completed_Depth) != null) h.layerDone = num(a.Completed_Depth);
        if (h.lon == null && g && isFinite(g.x) && isFinite(g.y)) { h.lon = g.x; h.lat = g.y; if (g.z != null && g.z > 0) h.z = g.z; }
        if (h.z == null && num(a.Elevation) > 0) h.z = num(a.Elevation);
      });
    });
    // Өдөр тутмын мэдээ: цооног бүрийн хамгийн их нийт гүн
    const dep = new Map(), last = new Map();
    daily.forEach((a) => {
      if (a.is_transport != null && a.is_transport !== '' && !/^(no|false|0|үгүй)$/i.test(String(a.is_transport))) return;
      const raw = String(a.drillholes || '').trim();
      const src = (!raw || raw.toLowerCase() === 'other') ? String(a.drillholes_other || '') : raw;
      const hole = src.split(/[,;/]+/).map(normHole).filter(Boolean)[0]; if (!hole) return;
      const d = num(a.total_depth_m); if (d != null && (!dep.has(hole) || d > dep.get(hole))) dep.set(hole, d);
      const ms = a._date || a.CreationDate; if (ms && (!last.has(hole) || ms > last.get(hole))) last.set(hole, ms);
    });
    dep.forEach((d, hole) => { if (!BYH.has(hole)) BYH.set(hole, { hole, prog: 'none', status: 'other', planned: null, layerDone: null, drilled: null, lon: null, lat: null, z: null, gz: null, dip: null, az: null }); });
    BYH.forEach((h) => {
      h.drilled = dep.has(h.hole) && dep.get(h.hole) > 0 ? dep.get(h.hole) : (h.layerDone > 0 ? h.layerDone : null);
      if (h.status === 'plan' && h.drilled > 0) h.status = 'drill';
      h.last = last.get(h.hole) || null;
    });
    HOLES = [...BYH.values()].sort((a, b) => a.hole.localeCompare(b.hole));
  }

  /* ---------------- Лог өгөгдөл (Excel) ---------------- */
  const LIB_EXCEL = ['../shared/lib/exceljs.min.js', 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'];
  function loadExcel() { return loadLib('exceljs'); }
  const xv = (v) => { if (v == null) return null; if (typeof v === 'object' && !(v instanceof Date)) { if (v.result != null) return v.result; if (v.richText) return v.richText.map((r) => r.text).join(''); if (v.text != null) return v.text; return null; } return v; };
  const xs = (v) => { v = xv(v); if (v == null) return null; const s = String(v).trim(); return s || null; };
  const xn = (v) => num(xv(v));
  const xc = (v) => { const s = xs(v); return s ? s.toUpperCase().replace(/\s+/g, '/').replace(/\/+/g, '/').replace(/^\/|\/$/g, '') || null : null; };
  async function parseLog(buf) {
    await loadExcel();
    const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const by = new Map();
    const get = (h) => { let L = by.get(h); if (!L) { L = { lith: [], trig: [], zone: [] }; by.set(h, L); } return L; };
    const each = (name, fn) => { const ws = wb.getWorksheet(name); if (!ws) return; ws.eachRow((r, i) => { if (i > 1) fn(r.values); }); };
    const iv = (r, fn) => { const h = normHole(xs(r[1])), f = xn(r[2]), tt = xn(r[3]); if (!h || f == null || tt == null || !(tt > f)) return; fn(get(h), f, tt); };
    each('LITH', (r) => iv(r, (L, f, tt) => { const c = xc(r[4]); L.lith.push({ f, t: tt, c, g: c ? c.split('/')[0] : '?', s: xs(r[5]) }); }));
    each('TRIG', (r) => iv(r, (L, f, tt) => { const c = xc(r[4]); L.trig.push({ f, t: tt, c, g: c ? c.split('/')[0] : '?' }); }));
    each('ZONE', (r) => iv(r, (L, f, tt) => { const z = xs(r[4]); if (z) L.zone.push({ f, t: tt, c: z, g: zoneKey(z) }); }));
    by.forEach((L) => LOG_COLS.forEach((k) => {
      L[k].sort((a, b) => a.f - b.f || a.t - b.t);
      // Нэг интервал хоёр бүсэд хуваагдсан мөрүүдийг нэгтгэнэ (Strater)
      const out = [];
      L[k].forEach((r) => {
        const last = out[out.length - 1];
        if (last && Math.abs(last.f - r.f) < 1e-6 && Math.abs(last.t - r.t) < 1e-6) { if (r.c && !String(last.c).split(' · ').includes(r.c)) last.c += ' · ' + r.c; return; }
        out.push(Object.assign({}, r));
      });
      L[k] = out;
    }));
    return by;
  }
  async function loadLog() {
    if (!API || !API.findLog) return;
    LOG.state = 'loading'; renderLegend();
    try {
      const item = await API.findLog(CONFIG.logTitle);
      if (!item) { LOG.state = 'none'; }
      else { LOG.by = await parseLog(await API.file(item)); LOG.state = 'ok'; }
    } catch (e) { console.warn('log', e); LOG.state = 'err'; LOG.err = (e && e.message) || String(e); }
    await PLACED;
    if (LOG.state !== 'ok' && COLOR_BY !== 'line') COLOR_BY = 'status';   // хадгалсан сонголтыг өөрчлөхгүй
    if (LOG.state === 'ok') { computeLogStats(); if (COLOR_BY !== 'status') await setColorBy(COLOR_BY, true); }
    renderLegend(); renderCard();
    initSeams();
  }
  /* ---------------- Геофизик (ETT_geophys_data): хазайлт ба ан цав ---------------- */
  async function parseGeo3(buf) {
    await loadExcel();
    const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const by = new Map();
    const get = (h) => { let g = by.get(h); if (!g) { g = { dev: [], ac: [], meta: null, cv: null }; by.set(h, g); } return g; };
    const sheet = (n) => wb.getWorksheet(n) || wb.worksheets.find((w) => String(w.name || '').toLowerCase() === n) || null;
    const rows = (n, fn) => {
      const ws = sheet(n); if (!ws) return;
      const m = {}; ws.getRow(1).eachCell((c, i) => { const k = xs(c.value); if (k) m[k.toLowerCase()] = i; });
      ws.eachRow((r, i) => { if (i === 1) return; const v = r.values, h = normHole(xs(v[m.hole_id || 1])); if (h) fn(get(h), v, m); });
    };
    const nn = (v) => { const x = xn(v); return x == null || x <= -998 ? null : x; };
    rows('deviation', (g, v, m) => { const d = nn(v[m.depth_m || 2]); if (d != null) g.dev.push({ d, az: nn(v[m.azimuth_deg]), tilt: nn(v[m.tilt_deg]) }); });
    rows('ac', (g, v, m) => { const d = nn(v[m.depth_m || 2]), dip = nn(v[m.dip_deg]); if (d != null && dip != null) g.ac.push({ d, az: nn(v[m.dip_azimuth_deg]) || 0, dip }); });
    const wsC = sheet('curves');
    if (wsC) {
      const m = {}, tmp = new Map(); wsC.getRow(1).eachCell((c, i) => { const k = xs(c.value); if (k) m[k.toLowerCase()] = i; });
      wsC.eachRow((r, i) => { if (i === 1) return; const v = r.values, h = normHole(xs(v[m.hole_id || 1])), d = nn(v[m.depth_m || 2]); if (!h || d == null) return; const rec = [d]; GLOG_KEYS.forEach((k) => rec.push(m[k] ? nn(v[m[k]]) : null)); let a = tmp.get(h); if (!a) tmp.set(h, a = []); a.push(rec); });
      tmp.forEach((a, h) => { a.sort((p, q) => p[0] - q[0]); const n = a.length, cv = { d: new Float64Array(n) }; GLOG_KEYS.forEach((k) => { cv[k] = new Float64Array(n); }); a.forEach((r, i) => { cv.d[i] = r[0]; GLOG_KEYS.forEach((k, j) => { cv[k][i] = r[j + 1] == null ? NaN : r[j + 1]; }); }); get(h).cv = cv; });
    }
    rows('holes', (g, v, m) => { g.meta = { water: m.water_level_m ? nn(v[m.water_level_m]) : null, company: m.service_company ? xs(v[m.service_company]) : null, date: m.log_date ? xs(v[m.log_date]) : null }; });
    by.forEach((g) => { g.dev.sort((a, b) => a.d - b.d); g.ac.sort((a, b) => a.d - b.d); });
    return by;
  }
  async function loadGeo3() {
    if (!API || !API.findLog) return;
    GEO3.state = 'loading';
    try {
      const item = await API.findLog(CONFIG.geoTitle);
      if (!item) { GEO3.state = 'none'; glogReady(); return; }
      GEO3.by = await parseGeo3(await API.file(item)); GEO3.state = 'ok'; glogReady();
    } catch (e) { console.warn('geo', e); GEO3.state = 'err'; GEO3.err = (e && e.message) || String(e); glogReady(); return; }
    await PLACED;
    let changed = false;
    GEO3.by.forEach((g, hole) => { const h = BYH.get(hole); if (!h) return; const S = buildSurvey(h, g.dev); if (S) { h.svy = S; changed = true; } if (g.ac.length) changed = true; });
    const fr = $('lyFracRow'); if (fr) fr.hidden = ![...GEO3.by.values()].some((g) => g.ac.length);
    if (!changed || !L_COLLAR) return;
    try {
      await rebuildHoles();
      if (SEAM.state === 'ok') drawSeams();
      drawSectionWall();
      renderCard();
    } catch (e) { console.warn('geo rebuild', e); }
  }
  const FR_COLOR = { lo: '#2e9e5b', mid: '#f0a020', hi: '#d9412b' };
  const frCls = (dip) => (dip < 30 ? 'lo' : dip < 60 ? 'mid' : 'hi');
  // Ан цав бүрийг налуу, налуугийн азимутаар нь чиглүүлсэн диск болгож зурна
  function buildFracLayer() {
    if (GEO3.state !== 'ok') return;
    const { FeatureLayer, Graphic, Polygon } = ESRI, feats = [], R = CONFIG.fracR, N = 18;
    let oid = 1;
    GEO3.by.forEach((g, hole) => {
      const h = BYH.get(hole); if (!h || h.lon == null || h.gz == null || !g.ac.length) return;
      g.ac.forEach((p) => {
        const dip = Math.max(0, Math.min(85, p.dip)) * Math.PI / 180, az = (p.az || 0) * Math.PI / 180;
        const sv = [Math.cos(az), -Math.sin(az), 0];                                                  // сунал
        const dv = [Math.sin(az) * Math.cos(dip), Math.cos(az) * Math.cos(dip), -Math.sin(dip)];      // налуугийн чиглэл (доош)
        const c = endPoint(h, p.d), ring = [];
        for (let i = 0; i <= N; i++) {
          const a = (i % N) / N * 2 * Math.PI, ca = Math.cos(a) * R, sa = Math.sin(a) * R;
          const dE = ca * sv[0] + sa * dv[0], dN = ca * sv[1] + sa * dv[1], dU = sa * dv[2];
          ring.push([c[0] + dE / (111320 * Math.cos(h.lat * Math.PI / 180)), c[1] + dN / 111320, c[2] + dU * EX]);
        }
        feats.push(new Graphic({ geometry: new Polygon({ rings: [ring], spatialReference: { wkid: 4326 }, hasZ: true }), attributes: { oid: oid++, hole, status: h.status, kind: 'frac', cls: frCls(p.dip), d: p.d, dip: p.dip, az: p.az } }));
      });
    });
    if (!feats.length) return;
    const sym = (hex) => ({ type: 'polygon-3d', symbolLayers: [{ type: 'fill', material: { color: hexRgb(hex).concat([0.78]) }, outline: { color: [255, 255, 255, 0.85], size: 0.6 } }] });
    L_FRAC = new FeatureLayer({
      source: feats, objectIdField: 'oid', geometryType: 'polygon', hasZ: true, spatialReference: { wkid: 4326 },
      fields: [{ name: 'oid', type: 'oid' }, { name: 'hole', type: 'string' }, { name: 'status', type: 'string' }, { name: 'kind', type: 'string' }, { name: 'cls', type: 'string' }, { name: 'd', type: 'double' }, { name: 'dip', type: 'double' }, { name: 'az', type: 'double' }],
      elevationInfo: { mode: 'absolute-height' }, popupEnabled: false, outFields: ['*'],
      visible: !!($('lyFrac') && $('lyFrac').checked),
      renderer: { type: 'unique-value', field: 'cls', defaultSymbol: sym(FR_COLOR.mid), uniqueValueInfos: Object.keys(FR_COLOR).map((k) => ({ value: k, symbol: sym(FR_COLOR[k]) })) }
    });
    MAP.add(L_FRAC);
  }
  // Өрөмдсөн гүн: өдөр тутмын мэдээ ба Trigtek логийн аль гүн нь
  const reachOf = (h) => { const L = LOG.by.get(h.hole); return Math.max(h.drilled || 0, L && L.trig.length ? L.trig[L.trig.length - 1].t : 0); };
  function computeLogStats() {
    LOG_COLS.forEach((col) => {
      const m = new Map(); let holes = 0, len = 0;
      HOLES.forEach((h) => {
        if (h.lon == null) return; const L = LOG.by.get(h.hole); if (!L || !L[col].length) return;
        holes++;
        L[col].forEach((r) => { const d = r.t - r.f; len += d; m.set(r.g, (m.get(r.g) || 0) + d); });
      });
      LOG.stats[col] = { holes, len, groups: m };
    });
  }
  // Баганын давхарга: интервал бүр нэг хоолой. Өрөмдөөгүй гүнийх (төлөвлөгөө) цайвар.
  function buildLogLayer(col) {
    if (L_LOG[col]) return L_LOG[col];
    const { FeatureLayer, Graphic, Polyline } = ESRI;
    const feats = [], keys = new Map(), soft = col !== 'trig';
    let oid = 1;
    HOLES.forEach((h) => {
      h.seg = h.seg || {}; h.seg[col] = [];
      if (h.lon == null) return; const L = LOG.by.get(h.hole); if (!L || !L[col].length) return;
      const reach = reachOf(h);
      const push = (r, f, tt, below) => {
        if (!(tt - f > 1e-3)) return;
        const k = r.g + (below ? '~' : '');
        keys.set(k, grpColor(col, r.g));
        h.seg[col].push(oid);
        feats.push(new Graphic({
          geometry: new Polyline({ paths: [pathPts(h, f, tt)], spatialReference: { wkid: 4326 }, hasZ: true }),
          attributes: { oid: oid++, hole: h.hole, status: h.status, g: r.g, k, code: r.c || '', f, t: tt, below: below ? 1 : 0 }
        }));
      };
      L[col].forEach((r) => {
        if (!soft || r.t <= reach + 1e-6) push(r, r.f, r.t, false);
        else if (r.f >= reach - 1e-6) push(r, r.f, r.t, true);
        else { push(r, r.f, reach, false); push(r, reach, r.t, true); }
      });
    });
    const sym = (hex, below) => ({ type: 'line-3d', symbolLayers: [{ type: 'path', profile: 'circle', width: CONFIG.logWidth, height: CONFIG.logWidth, cap: 'butt', join: 'miter', material: { color: hexRgb(hex).concat([below ? 0.38 : 1]) } }] });
    const ly = new FeatureLayer({
      source: feats, objectIdField: 'oid', geometryType: 'polyline', hasZ: true, spatialReference: { wkid: 4326 },
      fields: [{ name: 'oid', type: 'oid' }, { name: 'hole', type: 'string' }, { name: 'status', type: 'string' }, { name: 'g', type: 'string' }, { name: 'k', type: 'string' },
        { name: 'code', type: 'string' }, { name: 'f', type: 'double' }, { name: 't', type: 'double' }, { name: 'below', type: 'integer' }],
      elevationInfo: { mode: 'absolute-height' }, popupEnabled: false, outFields: ['*'], visible: false,
      renderer: { type: 'unique-value', field: 'k', defaultSymbol: sym('#e3e7eb'), uniqueValueInfos: [...keys.entries()].map(([k, hex]) => ({ value: k, symbol: sym(hex, k.endsWith('~')) })) }
    });
    L_LOG[col] = ly; MAP.add(ly, MAP.layers.indexOf(L_COLLAR));
    return ly;
  }
  function traceRenderer(thin) {
    const w = thin ? CONFIG.thinWidth : CONFIG.tubeWidth;
    return {
      type: 'unique-value', valueExpression: "IIf($feature.kind == 'plan', 'plan', $feature.status)",
      defaultSymbol: tube(hexRgb(ST_COLOR.other), w),
      uniqueValueInfos: [{ value: 'plan', symbol: tube([200, 208, 214], CONFIG.planWidth, 0.75) }].concat(ST_ORDER.map((k) => ({ value: k, symbol: tube(hexRgb(ST_COLOR[k]), w) })))
    };
  }
  async function setColorBy(mode, force) {
    const isLog = LOG_COLS.includes(mode);
    if (isLog && LOG.state !== 'ok') { COLOR_BY = mode; store.set('colorBy', mode); renderLegend(); return; }
    if (mode === COLOR_BY && !force && (!isLog || (L_LOG[mode] && L_LOG[mode].visible))) return;
    COLOR_BY = mode; store.set('colorBy', mode);
    if (L_TRACE) {
      if (isLog) { const ly = buildLogLayer(mode); if (!LV[mode]) LV[mode] = await VIEW.whenLayerView(ly).catch(() => null); }
      LOG_COLS.forEach((c) => { if (L_LOG[c]) L_LOG[c].visible = c === mode; });
      L_TRACE.renderer = traceRenderer(mode !== 'status');
      applyFilter(); select(SEL, false);
    }
    renderLegend();
    if (SEC.data) renderSection();
  }

  /* ---------------- 3D орчин ---------------- */
  let EX = [1, 1.5, 2, 3].includes(store.get('ex', 1)) ? store.get('ex', 1) : 1;   // босоо өсгөлт
  let BASE_EL = null, ExagElev = null, HS = null;
  const BM = {};
  const SF = { bm: store.get('bm', 'img'), hs: !!store.get('hs', false), ct: !!store.get('ct', false), ctInt: [2, 5, 10, 20].includes(store.get('ctInt', 10)) ? store.get('ctInt', 10) : 10 };
  const BASEMAPS = ['img', 'imgl', 'topo', 'otm', 'relief', 'dark'];
  // Налуу цооногийн ёроолын байршил (одоогоор бүгд босоо). Өндрийг босоо өсгөлтөөр үржүүлнэ.
  // Хазайлтын хэмжилтээс цооногийн тэнхлэг (тэнцвэржүүлсэн шүргэгчийн арга): станц бүрийн зүүн/хойд/босоо шилжилт
  function buildSurvey(h, dev) {
    const st = (dev || []).filter((r) => r.d >= 0 && r.tilt != null && isFinite(r.tilt) && r.az != null && isFinite(r.az)).sort((a, b) => a.d - b.d);
    if (st.length < 2) return null;
    const dir = (r) => { const th = r.tilt * Math.PI / 180, a = r.az * Math.PI / 180; return [Math.sin(th) * Math.sin(a), Math.sin(th) * Math.cos(a), -Math.cos(th)]; };
    const out = []; let p = [0, 0, 0], prevD = 0, prevV = dir(st[0]);
    st.forEach((r) => {
      const v = dir(r), L = r.d - prevD, m = [(prevV[0] + v[0]) / 2, (prevV[1] + v[1]) / 2, (prevV[2] + v[2]) / 2];
      const n = Math.hypot(m[0], m[1], m[2]) || 1;
      p = [p[0] + L * m[0] / n, p[1] + L * m[1] / n, p[2] + L * m[2] / n];
      out.push({ d: r.d, e: p[0], n: p[1], u: p[2], v });
      prevD = r.d; prevV = v;
    });
    // Зураглалд ~10 м тутамд нэг цэг
    const knots = []; let last = -1e9; out.forEach((q) => { if (q.d - last >= 10) { knots.push(q.d); last = q.d; } });
    return { st: out, knots, maxTilt: st.reduce((m, r) => Math.max(m, r.tilt), 0) };
  }
  function svyAt(S, d) {
    const a = S.st, n = a.length;
    if (d <= a[0].d) { const k = d <= 0 ? 0 : d / (a[0].d || 1); return [a[0].e * k, a[0].n * k, a[0].u * k]; }
    if (d >= a[n - 1].d) { const q = a[n - 1], L = d - q.d; return [q.e + L * q.v[0], q.n + L * q.v[1], q.u + L * q.v[2]]; }
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m].d <= d) lo = m; else hi = m; }
    const A = a[lo], B = a[hi], k = (d - A.d) / ((B.d - A.d) || 1);
    return [A.e + (B.e - A.e) * k, A.n + (B.n - A.n) * k, A.u + (B.u - A.u) * k];
  }
  const offLL = (h, dE, dN) => [h.lon + dE / (111320 * Math.cos(h.lat * Math.PI / 180)), h.lat + dN / 111320];
  // Тэнхлэгийн цэгүүд a..b гүнд (хазайлттай бол дундын цэгүүдтэй)
  function pathPts(h, a, b) {
    const out = [a <= 0 ? [h.lon, h.lat, h.gz * EX] : endPoint(h, a)];
    if (h.svy) h.svy.knots.forEach((d) => { if (d > a + 0.5 && d < b - 0.5) out.push(endPoint(h, d)); });
    out.push(endPoint(h, b));
    return out;
  }
  function endPoint(h, depth) {
    if (h.svy) { const o = svyAt(h.svy, depth), ll = offLL(h, o[0], o[1]); return [ll[0], ll[1], (h.gz + o[2]) * EX]; }
    const dip = h.dip != null && h.dip < 0 && h.dip >= -90 ? h.dip : -90, az = (h.az || 0) * Math.PI / 180, di = dip * Math.PI / 180;
    const horiz = depth * Math.cos(di), dz = depth * Math.sin(di);
    const dE = horiz * Math.sin(az), dN = horiz * Math.cos(az);
    const lat = h.lat + dN / 111320, lon = h.lon + dE / (111320 * Math.cos(h.lat * Math.PI / 180));
    return [lon, lat, (h.gz + dz) * EX];
  }
  const tube = (rgb, w, op) => ({ type: 'line-3d', symbolLayers: [{ type: 'path', profile: 'circle', width: w, height: w, cap: 'round', join: 'round', material: { color: rgb.concat([op == null ? 1 : op]) } }] });
  function basemapOf(id) {
    if (!BASEMAPS.includes(id)) id = 'img';
    if (BM[id]) return BM[id];
    const { Basemap, TileLayer, WebTileLayer, TileInfo } = ESRI, A = CONFIG.ago;
    const tl = (u) => new TileLayer({ url: A + u });
    const L = {
      img: () => ({ baseLayers: [new TileLayer({ url: CONFIG.imagery })] }),
      imgl: () => ({ baseLayers: [new TileLayer({ url: CONFIG.imagery })], referenceLayers: [tl('Reference/World_Boundaries_and_Places/MapServer')] }),
      topo: () => ({ baseLayers: [tl('World_Topo_Map/MapServer')] }),
      otm: () => ({ baseLayers: [new WebTileLayer({ urlTemplate: 'https://{subDomain}.tile.opentopomap.org/{level}/{col}/{row}.png', subDomains: ['a', 'b', 'c'], tileInfo: TileInfo.create({ size: 256, numLODs: 18, spatialReference: { wkid: 3857 } }), copyright: '© OpenStreetMap contributors, SRTM · © OpenTopoMap (CC-BY-SA)' })] }),
      relief: () => ({ baseLayers: [tl('Elevation/World_Hillshade/MapServer')] }),
      dark: () => ({ baseLayers: [tl('Canvas/World_Dark_Gray_Base/MapServer')] })
    };
    BM[id] = new Basemap(Object.assign({ id: 'bm-' + id }, L[id]()));
    return BM[id];
  }
  // Босоо өсгөлттэй өндрийн давхарга (×1 үед энгийн давхарга)
  function makeElevation() {
    const { BaseElevationLayer, ElevationLayer } = ESRI;
    if (EX === 1) return new ElevationLayer({ url: CONFIG.elevation });
    if (!ExagElev) {
      ExagElev = BaseElevationLayer.createSubclass({
        properties: { exaggeration: 1 },
        load() {
          this._e = new ElevationLayer({ url: CONFIG.elevation });
          this.addResolvingPromise(this._e.load().then(() => { this.tileInfo = this._e.tileInfo; this.spatialReference = this._e.spatialReference; this.fullExtent = this._e.fullExtent; }));
        },
        fetchTile(level, row, col, options) {
          return this._e.fetchTile(level, row, col, options).then((d) => {
            const ex = this.exaggeration, nd = d.noDataValue, v = d.values;
            for (let i = 0; i < v.length; i++) if (v[i] !== nd) v[i] *= ex;
            return d;
          });
        }
      });
    }
    return new ExagElev({ exaggeration: EX });
  }
  const SKIP_FIELD = /^(objectid|fid|globalid|shape|shape_length|shape_area|shape__length|shape__area|gdb_geomattr_data|created_user|created_date|last_edited_user|last_edited_date)$/i;
  function fieldRank(name) {
    const n = String(name || '').toLowerCase();
    if (SKIP_FIELD.test(n)) return 90;
    if (/lith|rock|чулуу/.test(n)) return 0;
    if (/licen|permit|тусгай/.test(n)) return 1;
    if (/name|label|title|нэр/.test(n)) return 2;
    if (/desc|note|comment|remark|тайлбар/.test(n)) return 3;
    if (/date|time|огноо/.test(n)) return 4;
    if (/(^|_)(id|no|num|number|code)($|_)/.test(n)) return 5;
    return 20;
  }
  function showField(v) {
    if (v == null || v === '') return '';
    if (v instanceof Date && !isNaN(v)) v = v.getTime();
    if (typeof v === 'number' && v > 1e11 && v < 4e12) {
      const iso = new Date(v + 8 * 3600e3).toISOString().slice(0, 10);
      const y = iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10);
      return LANG === 'en' ? d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + y : y + '.' + String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0');
    }
    return String(v);
  }
  function outcropRows(attrs) {
    const fields = (OVL.outcrop && OVL.outcrop.fields) || [];
    const alias = {};
    fields.forEach((f) => { if (f && f.name) alias[f.name] = f.alias || f.name; });
    return Object.keys(attrs || {}).filter((k) => showField(attrs[k]) && fieldRank(k) < 80).sort((a, b) => fieldRank(a) - fieldRank(b) || a.localeCompare(b)).slice(0, 8).map((k) => [alias[k] || k, showField(attrs[k])]);
  }
  // Давхаргын өнгө: Газрын зурагтай (drilling-map) адилхан; сансрын/бараан суурь дээр нимгэн хүрээ нэмнэ
  function ovlStyle(id) {
    const lt = lightBm();
    return ({
      area: { c: [242, 209, 107], w: 2 },
      lic: lt ? { c: [27, 108, 168], w: 2.2 } : { c: [27, 108, 168], w: 2.2, halo: [255, 255, 255, 0.55] },
      fault: lt ? { c: [255, 90, 90], w: 1.4, dash: true } : { c: [255, 90, 90], w: 1.4, dash: true, halo: [0, 0, 0, 0.45] },
      outcrop: SF.bm === 'dark' ? { c: [236, 234, 228, 0.85], fill: 0.01, w: 1 } : { c: [64, 62, 62, 0.81], fill: 0.01, w: 1 }   // «GT PLANNED HOLES» вэб газрын зурагтай ижил нарийн бараан шугам (сансарт ч); «Бараан» суурь дээр цайвар. 0.01 = харагдахгүй ч дарж болно
    })[id];
  }
  const dashPat = { type: 'style', style: 'dash' };
  function ovlLineSym(st) {
    const L = [];
    const under = st.halo || st.edge; if (under) L.push({ type: 'line', size: st.w + 1.6, material: { color: under }, cap: 'round' });
    const top = { type: 'line', size: st.w, material: { color: st.c }, cap: 'round' }; if (st.dash) top.pattern = dashPat; L.push(top);
    return { type: 'line-3d', symbolLayers: L };
  }
  function ovlFillSym(st) {
    const L = [];
    if (st.halo) L.push({ type: 'fill', material: { color: [0, 0, 0, 0] }, outline: { color: st.halo, size: st.w + 1.6 } });
    const top = { type: 'fill', material: { color: st.fill ? st.c.slice(0, 3).concat([st.fill]) : [0, 0, 0, 0] }, outline: { color: st.edge || st.c, size: st.w } };
    if (st.dash) top.outline.pattern = dashPat;
    L.push(top);
    return { type: 'polygon-3d', symbolLayers: L };
  }
  function ovlRenderer(id, geom) {
    const st = ovlStyle(id);
    if (/point/i.test(geom)) return { type: 'simple', symbol: { type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 11, material: { color: st.c }, outline: { color: st.edge || [255, 255, 255], size: 1.5 } }] } };
    if (/line/i.test(geom) || id === 'fault') return { type: 'simple', symbol: ovlLineSym(st) };
    return { type: 'simple', symbol: ovlFillSym(st) };
  }
  function restyleOverlays() { Object.keys(OVL).forEach((id) => { const ly = OVL[id]; if (ly && ly.geometryType) ly.renderer = ovlRenderer(id, ly.geometryType); }); }
  function overlayRenderer(o, geom) { return ovlRenderer(o.id, geom); }
  function addUnderHoles(ly) {
    if (!MAP || MAP.layers.includes(ly)) return;
    const at = L_TRACE ? MAP.layers.indexOf(L_TRACE) : -1;
    if (at >= 0) MAP.add(ly, at); else MAP.add(ly);
  }
  function renderLayerNote() {
    const n = $('lyNote'); if (!n) return;
    const bad = CONFIG.overlays.filter((o) => OVL_ERR[o.id]);
    n.hidden = !bad.length;
    n.textContent = bad.map((o) => t('s.' + o.id) + ' — ' + t('s.lyErr')).join(' · ');
  }
  function failOverlay(o, e) {
    OVL_ERR[o.id] = (e && e.message) || String(e);
    const ly = OVL[o.id];
    if (ly) { ly.visible = false; if (MAP && MAP.layers.includes(ly)) MAP.remove(ly); }
    renderLayerNote();
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function closeOcPopup() {
    OC_LAST = null;
    if (VIEW && VIEW.closePopup) VIEW.closePopup();
  }
  function openOutcropPopup(hit) {
    if (!VIEW || !VIEW.openPopup || !hit || !hit.graphic) return null;
    OC_LAST = hit;
    const rows = outcropRows(hit.graphic.attributes || {});
    const html = '<div class="ocpop">' + (rows.length ? rows.map((r) => '<div><b>' + esc(r[0]) + '</b> ' + esc(r[1]) + '</div>').join('') : esc(t('s.outcrop'))) + '</div>';
    const loc = hit.mapPoint || hit.graphic.geometry || VIEW.center;
    if (!loc) return null;
    return VIEW.openPopup({ title: t('s.outcrop'), location: loc, content: html });
  }
  function layerChecked(o) { const n = $(o.chk); return !n || n.checked; }
  function mountOutcrop(o) {
    const fx = window.V3_FIXTURE;
    if (fx && fx.outcropFail) { failOverlay(o, new Error('load')); return; }
    const { FeatureLayer, Graphic, Point, Polygon } = ESRI;
    let ly;
    if (fx && fx.outcrop) {
      const spec = fx.outcrop, poly = /poly/i.test(spec.geometryType || '');
      const fields = [{ name: 'oid', type: 'oid' }].concat((spec.fields || []).map((f) => ({ name: f.name, alias: f.alias || f.name, type: f.type || 'string' })));
      const graphics = (spec.features || []).map((f, i) => new Graphic({
        geometry: poly ? new Polygon({ rings: f.rings, spatialReference: { wkid: 4326 } }) : new Point({ x: f.x, y: f.y, spatialReference: { wkid: 4326 } }),
        attributes: Object.assign({ oid: i + 1 }, f.attributes || {})
      }));
      ly = new FeatureLayer({
        source: graphics, objectIdField: 'oid', fields, geometryType: poly ? 'polygon' : 'point', spatialReference: { wkid: 4326 },
        outFields: ['*'], popupEnabled: false, elevationInfo: { mode: 'on-the-ground' }, visible: layerChecked(o),
        renderer: overlayRenderer(o, poly ? 'polygon' : 'point')
      });
    } else { loadServiceOutcrop(o); return; }
    OVL[o.id] = ly;
    // Давхаргыг шууд нэмнэ. when() нь газрын зурагт орохоос өмнө дуусдаггүй.
    addUnderHoles(ly);
    ly.when(() => { if (ly.geometryType) ly.renderer = overlayRenderer(o, ly.geometryType); }).catch((e) => failOverlay(o, e));
  }
  function loadServiceOutcrop(o) {
    const done = async () => {
      try {
        let geom = 'polygon';
        if (API && API.info) {
          const meta = await API.info(o.url);
          if (meta && meta.error) throw new Error(meta.error.message || 'layer');
          if (meta && meta.geometryType) geom = meta.geometryType;
        }
        const { FeatureLayer } = ESRI;
        const ly = new FeatureLayer({
          url: o.url, outFields: ['*'], popupEnabled: false, elevationInfo: { mode: 'on-the-ground' }, visible: layerChecked(o),
          renderer: overlayRenderer(o, geom)
        });
        OVL[o.id] = ly;
        addUnderHoles(ly);
        ly.when(() => { if (ly.geometryType) ly.renderer = overlayRenderer(o, ly.geometryType); }).catch((e) => failOverlay(o, e));
      } catch (e) { failOverlay(o, e); }
    };
    done();
  }
  function buildScene() {
    const { Map, SceneView, FeatureLayer, Ground, TileLayer, ElevationLayer } = ESRI;
    BASE_EL = new ElevationLayer({ url: CONFIG.elevation });
    MAP = new Map({ basemap: basemapOf(SF.bm), ground: new Ground({ layers: [makeElevation()] }) });
    MAP.ground.navigationConstraint = { type: 'none' };
    MAP.ground.opacity = store.get('groundOp', 55) / 100;
    $('groundOp').value = Math.round(MAP.ground.opacity * 100); $('groundOut').textContent = $('groundOp').value + '%';
    HS = new TileLayer({ url: CONFIG.ago + 'Elevation/World_Hillshade/MapServer', opacity: 0.42, visible: SF.hs });
    MAP.add(HS);
    CONFIG.overlays.forEach((o) => {
      if (o.popup) { mountOutcrop(o); return; }
      if (window.V3_FIXTURE) return;
      const st = ovlStyle(o.id);
      const ly = new FeatureLayer({ url: o.url, definitionExpression: o.where || null, outFields: [], popupEnabled: false, renderer: { type: 'simple', symbol: o.id === 'fault' ? ovlLineSym(st) : ovlFillSym(st) }, visible: layerChecked(o) });
      OVL[o.id] = ly; MAP.add(ly);
      ly.when(() => { if (ly.geometryType) ly.renderer = ovlRenderer(o.id, ly.geometryType); }).catch((e) => failOverlay(o, e));
    });
    VIEW = new SceneView({
      container: 'view', map: MAP, qualityProfile: 'high',
      environment: { atmosphereEnabled: true, starsEnabled: false, lighting: { type: 'virtual' } },
      popupEnabled: true
    });
    VIEW.ui.move(['zoom', 'navigation-toggle', 'compass'], 'top-right');
    addFsButton();
    VIEW.when(() => loadClip());
    return VIEW.when();
  }
  async function placeHoles() {
    const { Multipoint } = ESRI;
    const loc = HOLES.filter((h) => h.lon != null);
    // Газрын гадаргын жинхэнэ өндөр (өсгөлтгүй) — аман хэсгийг гадарга дээр яг байрлуулна
    try {
      const mp = new Multipoint({ points: loc.map((h) => [h.lon, h.lat]), spatialReference: { wkid: 4326 } });
      const r = await BASE_EL.queryElevation(mp, { returnSampleInfo: false });
      r.geometry.points.forEach((p, i) => { loc[i].gz = p[2]; });
    } catch (e) { /* */ }
    loc.forEach((h) => { if (h.gz == null) h.gz = h.z || 0; });
    await buildHoleLayers();
    wireView();
    drawSectionLine(); drawSectionWall();
    if (SF.ct) buildContours();
  }
  async function buildHoleLayers() {
    const { FeatureLayer, Graphic, Polyline, Point } = ESRI;
    const loc = HOLES.filter((h) => h.lon != null);
    let oid = 1;
    const collars = [], traces = [];
    loc.forEach((h) => {
      h.oidC = oid; collars.push(new Graphic({ geometry: new Point({ x: h.lon, y: h.lat, z: h.gz * EX, spatialReference: { wkid: 4326 } }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'collar' } }));
      h.oidT = [];
      const d = h.drilled || 0, p = h.planned || 0, top = [h.lon, h.lat, h.gz * EX];
      if (d > 0) { h.oidT.push(oid); traces.push(new Graphic({ geometry: new Polyline({ paths: [pathPts(h, 0, d)], spatialReference: { wkid: 4326 }, hasZ: true }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'drill' } })); }
      if (p > d) {
        h.oidT.push(oid); traces.push(new Graphic({ geometry: new Polyline({ paths: [pathPts(h, Math.max(0, d), p)], spatialReference: { wkid: 4326 }, hasZ: true }), attributes: { oid: oid++, hole: h.hole, status: h.status, kind: 'plan' } }));
      }
    });
    const fields = [{ name: 'oid', type: 'oid' }, { name: 'hole', type: 'string' }, { name: 'status', type: 'string' }, { name: 'kind', type: 'string' }];
    // Аман хэсгийн тэмдгийг дэлгэцэнд бага зэрэг өргөнө — бүдүүвч гадарга (100% тод) цэгийг дарахгүй
    const icon = (hex) => ({ type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 11, material: { color: hexRgb(hex) }, outline: { color: [255, 255, 255], size: 1.5 } }],
      verticalOffset: { screenLength: 9, maxWorldLength: 80, minWorldLength: 1 }, callout: { type: 'line', size: 1, color: [255, 255, 255, 0.85], border: { color: [8, 28, 41, 0.5] } } });
    L_COLLAR = new FeatureLayer({
      source: collars, objectIdField: 'oid', fields, geometryType: 'point', hasZ: true, spatialReference: { wkid: 4326 },
      elevationInfo: { mode: 'absolute-height' }, popupEnabled: false, outFields: ['*'],
      renderer: { type: 'unique-value', field: 'status', defaultSymbol: icon(ST_COLOR.other), uniqueValueInfos: ST_ORDER.map((k) => ({ value: k, symbol: icon(ST_COLOR[k]) })) },
      labelingInfo: [{
        labelExpressionInfo: { expression: '$feature.hole' }, labelPlacement: 'above-center',
        symbol: { type: 'label-3d', symbolLayers: [{ type: 'text', material: { color: 'white' }, halo: { color: [8, 28, 41, 0.92], size: 1.4 }, size: 10, font: { weight: 'bold' } }],
          verticalOffset: { screenLength: 26, maxWorldLength: 600, minWorldLength: 10 }, callout: { type: 'line', size: 0.6, color: [255, 255, 255, 0.75], border: { color: [8, 28, 41, 0.6] } } }
      }],
      labelsVisible: $('lyLabels').checked,
      featureReduction: { type: 'selection' }
    });
    L_TRACE = new FeatureLayer({
      source: traces, objectIdField: 'oid', fields, geometryType: 'polyline', hasZ: true, spatialReference: { wkid: 4326 },
      elevationInfo: { mode: 'absolute-height' }, popupEnabled: false, outFields: ['*'],
      renderer: traceRenderer(COLOR_BY === 'line' || (COLOR_BY !== 'status' && LOG.state === 'ok'))
    });
    MAP.addMany([L_TRACE, L_COLLAR]);
    try { buildFracLayer(); } catch (e) { console.warn('frac', e); }
    [LV.c, LV.t] = await Promise.all([VIEW.whenLayerView(L_COLLAR), VIEW.whenLayerView(L_TRACE)]);
    applyFilter();
  }
  // Босоо өсгөлт солигдоход цооногийн бүх давхаргыг шинээр байгуулна
  async function rebuildHoles() {
    HL.forEach((x) => x.remove()); HL = [];
    const old = [L_COLLAR, L_TRACE, L_FRAC].concat(LOG_COLS.map((c) => L_LOG[c])); L_FRAC = null;
    LOG_COLS.forEach((c) => { delete L_LOG[c]; delete LV[c]; });
    old.forEach((l) => { if (l) { MAP.remove(l); l.destroy(); } });
    await buildHoleLayers();
    if (LOG_COLS.includes(COLOR_BY) && LOG.state === 'ok') await setColorBy(COLOR_BY, true); else select(SEL, false);
  }
  async function setExag(v) {
    if (v === EX) return;
    EX = v; store.set('ex', v); renderSurface();
    if (!MAP || !L_COLLAR) return;
    showMsg(t('scene.loading'), true);
    MAP.ground.layers.removeAll(); MAP.ground.layers.add(makeElevation());
    await rebuildHoles();
    if (SEAM.state === 'ok') drawSeams();
    drawSectionWall(); sliceDecor();
    if (M.layer) drawMeasure();   // хэмжилтийн цэгийг шинэ өсгөлтөөр
    showMsg('');
  }
  function setBasemap(id) {
    SF.bm = id; store.set('bm', id);
    if (MAP) MAP.basemap = basemapOf(id);
    if (CT.layer) CT.layer.renderer = ctRenderer();
    restyleOverlays(); sliceDecor();
    renderSurface();
  }
  function wireView() {
    const hitLayers = hitLayersAll, hitOf = holeHit;
    const ocOn = () => (OVL.outcrop && OVL.outcrop.visible && MAP.layers.includes(OVL.outcrop) ? [OVL.outcrop] : []);
    VIEW.on('click', async (e) => {
      if (M.on) { e.stopPropagation(); addMeasurePoint(e); return; }
      if (SEC.drawing) { e.stopPropagation(); addSectionPoint(e); return; }
      const hit = await VIEW.hitTest(e, { include: hitLayers().concat(ocOn(), [SEC.layer, SEC.wall].filter(Boolean)) });
      const g = hitOf(hit);
      if (g) { select(g.attributes.hole, true); return; }
      const sh = (hit.results || []).find((y) => y.graphic && y.graphic.attributes && y.graphic.attributes.sec);
      if (sh) { const it = SEC.list.find((x) => x.n === sh.graphic.attributes.sec); if (it) { select(null); activateSec(it); return; } }
      const oc = (hit.results || []).find((y) => y.graphic && y.graphic.layer === OVL.outcrop);
      if (oc) { select(null); openOutcropPopup(oc); return; }
      select(null);
    });
    VIEW.on('double-click', (e) => { if (M.on) e.stopPropagation(); if (SEC.drawing) { e.stopPropagation(); setTimeout(() => { if (SEC.pts.length >= 2) finishSection(); }, 250); } });
    VIEW.on('pointer-move', (e) => sec3dHover(e));
    VIEW.on('pointer-move', debounce(async (e) => {
      readCoord(e);
      if (M.on || SEC.drawing) { showTip(null); return; }
      const r = await VIEW.hitTest(e, { include: hitLayers().concat(SEAM.layer && SEAM.layer.visible ? [SEAM.layer] : []).concat(ocOn()) });
      const g = hitOf(r);
      const overOc = !g && (r.results || []).some((y) => y.graphic && y.graphic.layer === OVL.outcrop);
      $('view').style.cursor = (g || overOc) ? 'pointer' : '';
      if (g) { showTip(g, e.x, e.y); return; }
      const sg = r.results.find((y) => y.graphic && y.graphic.attributes && y.graphic.attributes.seam);
      if (sg) showSeamTip(sg, e.x, e.y); else showTip(null);
    }, 40));
    VIEW.on('pointer-leave', () => { showTip(null); $('coord').hidden = true; if (SEC.from3d) { SEC.from3d = false; secCursorOff(); } });
  }

  /* ---------------- Координат (WGS84 · UTM) ба өндөр ---------------- */
  function toUtm(lat, lon) {
    const zone = Math.floor((lon + 180) / 6) + 1, l0 = ((zone - 1) * 6 - 177) * Math.PI / 180;
    const a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    const ph = lat * Math.PI / 180, lm = lon * Math.PI / 180, sp = Math.sin(ph), cp = Math.cos(ph), tp = Math.tan(ph);
    const N = a / Math.sqrt(1 - e2 * sp * sp), T = tp * tp, C = ep2 * cp * cp, A = cp * (lm - l0);
    const M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * ph - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * ph)
      + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * ph) - (35 * e2 ** 3 / 3072) * Math.sin(6 * ph));
    const E = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
    let Nn = k0 * (M + N * tp * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    if (lat < 0) Nn += 10000000;
    return { zone, e: E, n: Nn };
  }
  let coordSeq = 0;
  const readCoord = debounce(async (e) => {
    const box = $('coord'); if (!VIEW) return;
    const p = VIEW.toMap({ x: e.x, y: e.y }); if (!p || p.longitude == null) { box.hidden = true; return; }
    const seq = ++coordSeq, lon = p.longitude, lat = p.latitude;
    let z = null;
    try { const r = await MAP.ground.queryElevation(new ESRI.Point({ longitude: lon, latitude: lat })); z = r.geometry.z / EX; } catch (er) { /* */ }
    if (seq !== coordSeq) return;
    const u = toUtm(lat, lon);
    box.textContent = lat.toFixed(5) + '°, ' + lon.toFixed(5) + '° · UTM ' + u.zone + 'N  ' + nf0.format(u.e) + ' E  ' + nf0.format(u.n) + ' N' + (z != null && isFinite(z) ? ' · ' + nf0.format(z) + ' ' + t('u.masl') : '');
    box.hidden = false;
  }, 60);

  /* ---------------- Изохипс (газрын өндрийн загвараас тооцно) ---------------- */
  const CT = { grid: null, gridP: null, layer: null, iv: null, busy: false, msg: '' };
  async function sampleGrid() {
    const loc = HOLES.filter((h) => h.lon != null); if (!loc.length) return null;
    const lats = loc.map((h) => h.lat), lons = loc.map((h) => h.lon);
    const cLat = (Math.min(...lats) + Math.max(...lats)) / 2 * Math.PI / 180;
    const ky = 111132.95 - 559.82 * Math.cos(2 * cLat), kx = 111412.84 * Math.cos(cLat) - 93.5 * Math.cos(3 * cLat), pad = 1500;
    const x0 = Math.min(...lons) - pad / kx, x1 = Math.max(...lons) + pad / kx, y0 = Math.min(...lats) - pad / ky, y1 = Math.max(...lats) + pad / ky;
    const Wm = (x1 - x0) * kx, Hm = (y1 - y0) * ky, step = Math.max(20, Math.max(Wm, Hm) / 260);
    const nx = Math.ceil(Wm / step) + 1, ny = Math.ceil(Hm / step) + 1, dx = (x1 - x0) / (nx - 1), dy = (y1 - y0) / (ny - 1);
    const pts = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pts.push([x0 + i * dx, y0 + j * dy]);
    const z = new Float64Array(nx * ny).fill(NaN);
    await BASE_EL.load();
    for (let s = 0; s < pts.length; s += 8000) {
      const r = await BASE_EL.queryElevation(new ESRI.Multipoint({ points: pts.slice(s, s + 8000), spatialReference: { wkid: 4326 } }), { demResolution: 'finest-contiguous', returnSampleInfo: false });
      r.geometry.points.forEach((q, k) => { z[s + k] = q[2]; });
    }
    return { nx, ny, x0, y0, dx, dy, z };
  }
  // Marching squares: нэг түвшний шугамуудыг холбосон зам болгон буцаана (торын координатаар)
  function contourPaths(G, L) {
    const { nx, ny, z } = G, at = (i, j) => z[j * nx + i];
    const H = (i, j) => (j * nx + i) * 2, V = (i, j) => (j * nx + i) * 2 + 1;
    const pos = new Map(), adj = new Map(), segs = [];
    const P = (key, i, j, horiz) => {
      if (!pos.has(key)) {
        const a = at(i, j), b = horiz ? at(i + 1, j) : at(i, j + 1);
        let tt = (L - a) / (b - a); if (!isFinite(tt)) tt = 0.5; tt = Math.min(1, Math.max(0, tt));
        pos.set(key, horiz ? [i + tt, j] : [i, j + tt]);
      }
      return key;
    };
    const add = (a, b) => { const k = segs.length; segs.push([a, b]); [a, b].forEach((x) => { let l = adj.get(x); if (!l) adj.set(x, (l = [])); l.push(k); }); };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const z0 = at(i, j), z1 = at(i + 1, j), z2 = at(i + 1, j + 1), z3 = at(i, j + 1);
      if (!(isFinite(z0) && isFinite(z1) && isFinite(z2) && isFinite(z3))) continue;
      const c = (z0 >= L ? 1 : 0) | (z1 >= L ? 2 : 0) | (z2 >= L ? 4 : 0) | (z3 >= L ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const e0 = () => P(H(i, j), i, j, true), e1 = () => P(V(i + 1, j), i + 1, j, false), e2 = () => P(H(i, j + 1), i, j + 1, true), e3 = () => P(V(i, j), i, j, false);
      switch (c) {
        case 1: case 14: add(e3(), e0()); break;
        case 2: case 13: add(e0(), e1()); break;
        case 3: case 12: add(e3(), e1()); break;
        case 4: case 11: add(e1(), e2()); break;
        case 6: case 9: add(e0(), e2()); break;
        case 7: case 8: add(e2(), e3()); break;
        default: {   // 5, 10 — эмээлэн хэлбэр: төвийн утгаар шийднэ
          const ctr = (z0 + z1 + z2 + z3) / 4 >= L;
          if ((c === 5) === ctr) { add(e0(), e1()); add(e2(), e3()); } else { add(e3(), e0()); add(e1(), e2()); }
        }
      }
    }
    const used = new Uint8Array(segs.length), paths = [];
    const other = (k, key) => (segs[k][0] === key ? segs[k][1] : segs[k][0]);
    const next = (key) => (adj.get(key) || []).find((k) => !used[k]);
    for (let s0 = 0; s0 < segs.length; s0++) {
      if (used[s0]) continue; used[s0] = 1;
      const fwd = [segs[s0][0], segs[s0][1]], back = [];
      let cur = segs[s0][1], k;
      while ((k = next(cur)) != null) { used[k] = 1; cur = other(k, cur); fwd.push(cur); }
      cur = segs[s0][0];
      while ((k = next(cur)) != null) { used[k] = 1; cur = other(k, cur); back.push(cur); }
      const keys = back.reverse().concat(fwd);
      if (keys.length >= 4) paths.push(keys.map((x) => pos.get(x)));
    }
    return paths;
  }
  function chaikin(p) {
    if (p.length < 4) return p;
    const closed = Math.abs(p[0][0] - p[p.length - 1][0]) < 1e-9 && Math.abs(p[0][1] - p[p.length - 1][1]) < 1e-9;
    const out = closed ? [] : [p[0]];
    for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
    if (closed) out.push(out[0]); else out.push(p[p.length - 1]);
    return out;
  }
  const lightBm = () => ['topo', 'otm', 'relief'].includes(SF.bm);
  function ctRenderer() {
    // Сансрын/бараан зураг дээр шар-улбар, цайвар зураг дээр хүрэн
    const lt = lightBm(), c0 = lt ? [150, 95, 40, 0.85] : [255, 200, 90, 0.95], c1 = lt ? [115, 65, 20, 1] : [255, 160, 40, 1];
    return { type: 'unique-value', field: 'idx', defaultSymbol: { type: 'simple-line', color: c0, width: 1.2 },
      uniqueValueInfos: [{ value: 0, symbol: { type: 'simple-line', color: c0, width: 1.2 } }, { value: 1, symbol: { type: 'simple-line', color: c1, width: 2.4 } }] };
  }
  async function buildContours() {
    if (!SF.ct) { if (CT.layer) CT.layer.visible = false; renderSurface(); return; }
    if (!MAP || !BASE_EL) return;
    if (CT.layer && CT.iv === SF.ctInt) { CT.layer.visible = true; renderSurface(); return; }
    if (CT.busy) return;
    CT.busy = true; CT.msg = t('ct.busy'); renderSurface();
    try {
      if (!CT.gridP) CT.gridP = sampleGrid();
      const G = CT.grid || (CT.grid = await CT.gridP);
      if (!G) throw new Error('grid');
      const iv = SF.ctInt;
      let mn = Infinity, mx = -Infinity; G.z.forEach((v) => { if (isFinite(v)) { if (v < mn) mn = v; if (v > mx) mx = v; } });
      const { FeatureLayer, Graphic, Polyline } = ESRI, feats = [];
      let oid = 1;
      for (let L = Math.ceil(mn / iv) * iv; L <= mx; L += iv) {
        contourPaths(G, L).forEach((gp) => {
          const path = chaikin(gp).map((q) => [G.x0 + q[0] * G.dx, G.y0 + q[1] * G.dy]);
          feats.push(new Graphic({ geometry: new Polyline({ paths: [path], spatialReference: { wkid: 4326 } }), attributes: { oid: oid++, elev: L, idx: L % (iv * 5) === 0 ? 1 : 0 } }));
        });
      }
      if (CT.layer) { MAP.remove(CT.layer); CT.layer.destroy(); }
      CT.layer = new FeatureLayer({
        source: feats, objectIdField: 'oid', geometryType: 'polyline', spatialReference: { wkid: 4326 },
        fields: [{ name: 'oid', type: 'oid' }, { name: 'elev', type: 'double' }, { name: 'idx', type: 'integer' }],
        elevationInfo: { mode: 'on-the-ground' }, popupEnabled: false, renderer: ctRenderer(), visible: SF.ct,
        labelingInfo: [{ where: 'idx = 1', labelExpressionInfo: { expression: "Text($feature.elev, '#,##0')" },
          symbol: { type: 'label-3d', symbolLayers: [{ type: 'text', material: { color: [255, 240, 210] }, halo: { color: [45, 28, 8, 0.85], size: 1 }, size: 9 }] } }]
      });
      MAP.add(CT.layer, MAP.layers.indexOf(HS) + 1);
      CT.iv = iv; CT.msg = t('ct.done', fmt(Math.ceil(mn / iv) * iv, 0), fmt(Math.floor(mx / iv) * iv, 0));
    } catch (e) { console.warn('contours', e); CT.msg = t('ct.err'); CT.gridP = null; }
    CT.busy = false; renderSurface();
    if (SF.ct && CT.iv !== SF.ctInt) buildContours();
  }

  /* ---------------- Хэмжилт: 3D зай, азимут, налуу, талбай ----------------
     Цэг: [lon, lat, z (бодит өндөр, д.т.д), meta]. meta = { h: цооног, d: гүн } — цооног дээрх цэг (газар доор ч болно).
     Газар дээр дарвал гадаргын цэг; цооног (ам, шугам, багана, ан цав) дээр дарвал тухайн гүнийн цэг — ам, ёроолд наалдана. */
  const M = { on: false, pts: [], layer: null, fill: null };
  function toggleMeasure(on) {
    M.on = on == null ? !M.on : !!on;
    if (M.on) { if (SEC.drawing) toggleSection(false); select(null); showTip(null); }
    $('btnMeas').setAttribute('aria-pressed', String(M.on));
    $('view').style.cursor = M.on ? 'crosshair' : '';
    renderMeasure();
  }
  const holeLen = (h) => Math.max(h.planned || 0, reachOf(h));
  const holeBot = (h) => (reachOf(h) > 0 ? reachOf(h) : h.planned || 0);   // өрөмдсөн гүн, өрөмдөөгүй бол төлөвлөсөн
  function holePt(h, d) { const p = endPoint(h, d); return [p[0], p[1], p[2] / EX, { h: h.hole, d }]; }
  // Дарсан цэгт хамгийн ойр гүн (дэлгэцийн өсгөлттэй орон зайд)
  function depthNear(h, mp) {
    const L = holeLen(h); if (!(L > 0) || !mp || mp.z == null) return 0;
    const kx = 111320 * Math.cos(h.lat * Math.PI / 180);
    const dist = (d) => { const p = endPoint(h, d); return Math.hypot((p[0] - mp.longitude) * kx, (p[1] - mp.latitude) * 111320, p[2] - mp.z); };
    const step = Math.max(0.5, L / 400); let best = 0, bd = Infinity;
    for (let d = 0; d <= L + 1e-6; d += step) { const x = dist(d); if (x < bd) { bd = x; best = d; } }
    let lo = Math.max(0, best - step), hi = Math.min(L, best + step);
    for (let i = 0; i < 40; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (dist(m1) < dist(m2)) hi = m2; else lo = m1; }
    return (lo + hi) / 2;
  }
  function snapDepth(h, d) {
    const L = holeLen(h), bot = holeBot(h), tol = Math.max(3, L * 0.03);
    if (d <= tol) return 0;
    if (Math.abs(d - bot) <= tol) return bot;
    if (h.planned > bot && Math.abs(d - h.planned) <= tol) return h.planned;
    return Math.round(d * 10) / 10;
  }
  async function addMeasurePoint(e) {
    let pt = null;
    try {
      const r = await VIEW.hitTest(e, { include: hitLayersAll() });
      const x = (r.results || []).find((y) => y.graphic && y.graphic.attributes && y.graphic.attributes.hole);
      if (x) {
        const A = x.graphic.attributes, h = BYH.get(A.hole);
        if (h && h.lon != null) pt = holePt(h, A.kind === 'collar' ? 0 : A.kind === 'frac' && A.d != null ? A.d : snapDepth(h, depthNear(h, x.mapPoint)));
      }
    } catch (er) { /* газар руу шилжинэ */ }
    if (!pt) {
      const p = VIEW.toMap({ x: e.x, y: e.y }); if (!p || p.longitude == null) return;
      let z = p.z != null ? p.z / EX : null;
      try { z = (await MAP.ground.queryElevation(new ESRI.Point({ longitude: p.longitude, latitude: p.latitude }))).geometry.z / EX; } catch (er) { /* */ }
      pt = [p.longitude, p.latitude, z];
    }
    M.pts.push(pt);
    drawMeasure(); renderMeasure();
  }
  function setMeasPt(i, d) { const q = M.pts[i], h = q && q[3] && BYH.get(q[3].h); if (!h) return; M.pts[i] = holePt(h, d); drawMeasure(); renderMeasure(); }
  function drawMeasure() {
    const { GraphicsLayer, Graphic, Polyline, Polygon, Point } = ESRI;
    if (!M.layer) {
      M.fill = new GraphicsLayer({ elevationInfo: { mode: 'on-the-ground' } });
      M.layer = new GraphicsLayer({ elevationInfo: { mode: 'absolute-height' } });
      MAP.addMany([M.fill, M.layer]);
    }
    M.layer.removeAll(); M.fill.removeAll();
    const sr = { wkid: 4326 }, P = M.pts, Z = (q) => (q[2] == null ? 0 : q[2] * EX), xyz = P.map((q) => [q[0], q[1], Z(q)]);
    if (P.length >= 3) M.fill.add(new Graphic({ geometry: new Polygon({ rings: [P.map((q) => [q[0], q[1]]).concat([[P[0][0], P[0][1]]])], spatialReference: sr }), symbol: { type: 'simple-fill', color: [255, 196, 0, 0.18], outline: { color: [255, 196, 0, 0.55], width: 1, style: 'dash' } } }));
    if (P.length >= 2) {
      M.layer.add(new Graphic({ geometry: new Polyline({ paths: [xyz], hasZ: true, spatialReference: sr }),
        symbol: { type: 'line-3d', symbolLayers: [{ type: 'line', size: 5, material: { color: [20, 20, 20, 0.55] } }, { type: 'line', size: 2.5, material: { color: [255, 196, 0, 1] } }] } }));
      // хэсэг бүрийн 3D урт
      for (let i = 1; i < P.length; i++) {
        const L = segLen(P[i - 1], P[i]); if (!(L > 0)) continue;
        const a = xyz[i - 1], b = xyz[i];
        M.layer.add(new Graphic({ geometry: new Point({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, spatialReference: sr }),
          symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: fmtLen(L), size: 11, material: { color: [255, 255, 255] }, halo: { color: [20, 20, 20, 0.9], size: 1.2 }, font: { weight: 'bold' } }] } }));
      }
    }
    P.forEach((q, i) => M.layer.add(new Graphic({ geometry: new Point({ x: q[0], y: q[1], z: Z(q), spatialReference: sr }),
      symbol: { type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 10, material: { color: i === 0 ? [255, 255, 255] : [255, 196, 0] }, outline: { color: [20, 20, 20], size: 1.2 } }] } })));
  }
  const mXY = (q, o) => { const la = o[1] * Math.PI / 180, ky = 111132.95 - 559.82 * Math.cos(2 * la), kx = 111412.84 * Math.cos(la) - 93.5 * Math.cos(3 * la); return [(q[0] - o[0]) * kx, (q[1] - o[1]) * ky]; };
  function segLen(p, q) { const a = mXY(p, p), b = mXY(q, p), dz = p[2] != null && q[2] != null ? q[2] - p[2] : 0; return Math.hypot(b[0] - a[0], b[1] - a[1], dz); }
  function measStats() {
    const P = M.pts; if (P.length < 2) return null;
    const xy = P.map((q) => { const v = mXY(q, P[0]); return [v[0], v[1], q[2]]; });
    let h2 = 0, h3 = 0;
    for (let i = 1; i < xy.length; i++) {
      const dx = xy[i][0] - xy[i - 1][0], dy = xy[i][1] - xy[i - 1][1], dz = xy[i][2] != null && xy[i - 1][2] != null ? xy[i][2] - xy[i - 1][2] : 0, d = Math.hypot(dx, dy);
      h2 += d; h3 += Math.hypot(d, dz);
    }
    const a = xy[xy.length - 2], b = xy[xy.length - 1];
    let az = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI; if (az < 0) az += 360;
    const z0 = P[0][2], z1 = P[P.length - 1][2], dz = z0 != null && z1 != null ? z1 - z0 : null;
    let area = null, per = null;
    if (xy.length >= 3) { let s = 0; for (let i = 0; i < xy.length; i++) { const p = xy[i], q = xy[(i + 1) % xy.length]; s += p[0] * q[1] - q[0] * p[1]; } area = Math.abs(s) / 2; per = h2 + Math.hypot(xy[0][0] - b[0], xy[0][1] - b[1]); }
    // бүх цэг нэг цооног дээр бол цооногийн дагуух урт
    const h0 = P[0][3] && P[0][3].h, same = h0 && P.every((q) => q[3] && q[3].h === h0);
    let along = null; if (same) { along = 0; for (let i = 1; i < P.length; i++) along += Math.abs(P[i][3].d - P[i - 1][3].d); }
    return { h2, h3, az, dz, slope: dz != null && h2 > 0 ? Math.atan2(dz, h2) * 180 / Math.PI : dz != null && dz !== 0 ? (dz > 0 ? 90 : -90) : null, area, per, n: P.length, along };
  }
  const fmtLen = (m) => (m >= 1000 ? (m / 1000).toFixed(2) + ' ' + t('u.km') : fmt(m) + ' ' + t('u.m'));
  const fmtArea = (a) => (a >= 10000 ? (a / 10000).toFixed(2) + ' ' + t('u.ha') + ' · ' + nf0.format(a) + ' ' + t('u.m2') : nf0.format(a) + ' ' + t('u.m2'));
  function renderMeasure() {
    const box = $('meas'); if (!box) return;
    box.innerHTML = '';
    if (!M.on && !M.pts.length) { box.hidden = true; return; }
    box.hidden = false;
    el('h4', null, box, t('m.title'));
    const st = measStats();
    if (M.on && M.pts.length < 2) el('p', { class: 'mh' }, box, t('m.hint'));
    if (st) {
      const dl = el('dl', null, box);
      const row = (k, v) => { if (v == null) return; el('dt', null, dl, t(k)); el('dd', null, dl, v); };
      row('m.h3', fmtLen(st.h3));
      row('m.h2', fmtLen(st.h2));
      row('m.dz', st.dz != null ? (st.dz > 0 ? '+' : '') + fmt(st.dz) + ' ' + t('u.m') : null);
      row('m.slope', st.slope != null ? fmt(st.slope) + '°' + (Math.abs(st.slope) < 89.95 ? ' · ' + fmt(Math.tan(st.slope * Math.PI / 180) * 100) + '%' : '') : null);
      if (st.h2 > 0.05) row('m.az', fmt(st.az) + '°');
      if (st.along != null) row('m.along', fmtLen(st.along));
      if (st.area != null) { row('m.area', fmtArea(st.area)); row('m.per', fmtLen(st.per)); }
    }
    // цэгүүд: цооног дээрх цэгийг ам / ёроол руу шилжүүлнэ
    if (M.pts.length) {
      const ol = el('ol', { class: 'mpts', 'aria-label': t('m.pts') }, box);
      M.pts.forEach((q, i) => {
        const li = el('li', null, ol), m = q[3], h = m && BYH.get(m.h);
        const tx = el('span', { class: 'mpt' }, li);
        el('b', null, tx, m ? m.h : t('m.gnd'));
        el('span', null, tx, (m ? (m.d === 0 ? t('m.top') : t('m.dep', fmt(m.d))) + ' · ' : '') + (q[2] != null ? fmt(q[2], 0) + ' ' + t('u.masl') : ''));
        if (h) {
          const bot = holeBot(h);
          [['m.top', 0], ['m.bot', bot]].forEach(([k, d]) => { const x = el('button', { type: 'button', class: 'sm', 'aria-pressed': String(Math.abs(m.d - d) < 0.05) }, li, t(k)); x.addEventListener('click', () => setMeasPt(i, d)); });
        }
      });
      const q0 = M.pts[0], h0 = M.pts.length === 1 && q0[3] && BYH.get(q0[3].h);
      if (h0 && holeBot(h0) > 0) { const x = el('button', { type: 'button', class: 'pri tb' }, box, t('m.tb') + ' · ' + h0.hole); x.addEventListener('click', () => { M.pts = [holePt(h0, 0), holePt(h0, holeBot(h0))]; drawMeasure(); renderMeasure(); }); }
    }
    const bt = el('div', { class: 'mb' }, box);
    const b = (k, fn) => { const x = el('button', { type: 'button' }, bt, t(k)); x.addEventListener('click', fn); return x; };
    if (M.pts.length) { b('m.undo', () => { M.pts.pop(); drawMeasure(); renderMeasure(); }); b('m.clear', () => { M.pts = []; drawMeasure(); renderMeasure(); }); }
    if (M.on) b('m.done', () => toggleMeasure(false));
    else b('m.close', () => { M.pts = []; drawMeasure(); renderMeasure(); });
  }


  /* ---------------- Нүүрсний давхаргын загвар ----------------
     Литологийн (төлөвлөгөөт) баганын давхаргын нэрийг үе давхаргын түвшинд нэгтгэж,
     цооног бүрийн тааз/суурийн өндрийг цооногуудын хооронд гурвалжин торон (TIN) гадаргуугаар холбоно. */
  const SEAM_ORDER = ['S13', 'S12', 'S11', 'S10', 'S9D', 'S9C', 'S9B', 'S9A', 'S8D', 'S8C', 'S8B', 'S8A', 'S7', 'S4C', 'S4B', 'S4A', 'S3', 'S0'];
  const SEAM_COLOR = {
    S13: '#d1c4e9', S12: '#b39ddb', S11: '#9575cd', S10: '#7e57c2',
    S9D: '#b3e5fc', S9C: '#64b5f6', S9B: '#2196f3', S9A: '#1565c0',
    S8D: '#dcedc8', S8C: '#a5d6a7', S8B: '#66bb6a', S8A: '#2e7d32',
    S7: '#fff59d', S4C: '#ffcc80', S4B: '#ffa726', S4A: '#ef6c00', S3: '#e53935', S0: '#ad1457'
  };
  const SEAM = { picks: new Map(), models: [], skipped: [], unknown: [], layer: null, state: 'idle',
    on: store.get('seamOn', true) !== false, op: Math.min(100, Math.max(20, +store.get('seamOp', 100) || 100)), ex: new Set(store.get('exSeam', [])) };
  // Нэр нэгтгэх: S81→S8A, S942→S9D, S8A1→S8A, S3B1→S3, S101→S10. «?» = үе нь тодорхойгүй.
  function normSeam(name) {
    if (!name) return null;
    const u = String(name).toUpperCase().replace(/\s+/g, '').replace('SEAM', 'S');
    let m = /^S(1[0-3])\d*$/.exec(u); if (m) return 'S' + m[1];
    m = /^S(\d)([A-D])?(\d*)$/.exec(u); if (!m) return null;
    const main = m[1], ply = m[2], dig = m[3];
    if (main === '0' || main === '3') return 'S' + main;
    if (!'489'.includes(main)) return 'S' + main;
    if (ply) return 'S' + main + ply;
    if (dig && '1234'.includes(dig[0])) return 'S' + main + 'ABCD'[+dig[0] - 1];
    return 'S' + main + '?';
  }
  // Нэг цооногт нэг давхарга хэд хэдэн интервалтай бол 10 м-ээс бага завсартайг нийлүүлж, хамгийн их нүүрстэй хэсгийг авна
  function seamCluster(list) {
    const cl = [];
    list.sort((a, b) => a[0] - b[0]).forEach(([f, tt]) => { const l = cl[cl.length - 1]; if (l && f - l[1] <= 10) { l[1] = Math.max(l[1], tt); l[2] += tt - f; } else cl.push([f, tt, tt - f]); });
    return cl.reduce((a, b) => (b[2] > a[2] ? b : a));
  }
  function seamPicks() {
    const per = new Map();
    LOG.by.forEach((L, hole) => L.lith.forEach((r) => {
      if (!r.s || !r.c || !/^CO/.test(r.c)) return;
      const s = normSeam(r.s); if (!s) return;
      let m = per.get(s); if (!m) per.set(s, (m = new Map()));
      let l = m.get(hole); if (!l) m.set(hole, (l = [])); l.push([r.f, r.t]);
    }));
    const picks = new Map(), bySeam = new Map();
    per.forEach((m, s) => m.forEach((l, hole) => {
      const [f, tt, net] = seamCluster(l);
      const p = { s, f, t: tt, net };
      let a = picks.get(hole); if (!a) picks.set(hole, (a = [])); a.push(p);
      let b = bySeam.get(s); if (!b) bySeam.set(s, (b = [])); b.push(Object.assign({ hole }, p));
    }));
    picks.forEach((a) => a.sort((x, y) => x.f - y.f));
    return { picks, bySeam };
  }
  // Bowyer–Watson Delaunay (цөөн цэгт хангалттай)
  function delaunay(P) {
    const n = P.length; if (n < 3) return [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    P.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    const d = Math.max(x1 - x0, y1 - y0, 1) * 30, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const pts = P.concat([[mx - d, my - d], [mx, my + d], [mx + d, my - d]]);
    const circ = (t) => {
      const [ax, ay] = pts[t[0]], [bx, by] = pts[t[1]], [cx, cy] = pts[t[2]];
      const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)); if (Math.abs(D) < 1e-12) return { x: 0, y: 0, r: Infinity };
      const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
      const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / D, uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / D;
      return { x: ux, y: uy, r: (ax - ux) ** 2 + (ay - uy) ** 2 };
    };
    let tris = [{ v: [n, n + 1, n + 2] }]; tris[0].c = circ(tris[0].v);
    for (let i = 0; i < n; i++) {
      const [px, py] = pts[i], bad = [], keep = [];
      tris.forEach((t) => ((px - t.c.x) ** 2 + (py - t.c.y) ** 2 < t.c.r ? bad : keep).push(t));
      const edges = new Map();
      bad.forEach((t) => { const v = t.v; [[v[0], v[1]], [v[1], v[2]], [v[2], v[0]]].forEach(([a, b]) => { const k = a < b ? a + ',' + b : b + ',' + a; edges.set(k, edges.has(k) ? null : [a, b]); }); });
      tris = keep;
      edges.forEach((e) => { if (e) { const t = { v: [e[0], e[1], i] }; t.c = circ(t.v); tris.push(t); } });
    }
    return tris.map((t) => t.v).filter((v) => v[0] < n && v[1] < n && v[2] < n).map((v) => {
      const [a, b, c] = v, cr = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
      return Math.abs(cr) < 1e-6 ? null : cr > 0 ? [a, b, c] : [a, c, b];
    }).filter(Boolean);
  }
  // Захын нарийн (≤12°) эсвэл хэт урт (>maxE) ирмэгтэй гурвалжнуудыг тайрна — алслагдсан цооногуудыг дур мэдэн холбохгүй
  function pruneTin(tris, P, maxE) {
    const len = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
    const minAng = ([a, b, c]) => { const A = len(b, c), B = len(a, c), C = len(a, b); const ang = (x, y, z) => Math.acos(Math.max(-1, Math.min(1, (y * y + z * z - x * x) / (2 * y * z)))); return Math.min(ang(A, B, C), ang(B, A, C), ang(C, A, B)) * 180 / Math.PI; };
    let changed = true;
    while (changed && tris.length) {
      changed = false;
      const cnt = new Map(); const k = (a, b) => (a < b ? a + ',' + b : b + ',' + a);
      tris.forEach(([a, b, c]) => [k(a, b), k(b, c), k(c, a)].forEach((e) => cnt.set(e, (cnt.get(e) || 0) + 1)));
      tris = tris.filter((t) => {
        const [a, b, c] = t, boundary = [k(a, b), k(b, c), k(c, a)].some((e) => cnt.get(e) === 1);
        if (!boundary) return true;
        if (Math.max(len(a, b), len(b, c), len(c, a)) > maxE || minAng(t) < 12) { changed = true; return false; }
        return true;
      });
    }
    return tris;
  }
  const merc = (lon, lat) => [lon * 20037508.342789244 / 180, Math.log(Math.tan((90 + lat) * Math.PI / 360)) * 6378137];
  function buildSeamModels() {
    SEAM.models = []; SEAM.skipped = []; SEAM.unknown = [];
    const { picks, bySeam } = seamPicks();
    SEAM.picks = picks;
    bySeam.forEach((arr, s) => { if (s.endsWith('?')) SEAM.unknown.push(s.slice(0, -1) + ' (' + arr.length + ')'); });
    SEAM_ORDER.forEach((s) => {
      const arr = (bySeam.get(s) || []).map((p) => Object.assign(p, { h: BYH.get(p.hole) })).filter((p) => p.h && p.h.lon != null && p.h.gz != null);
      // нэг байршилд давхацсан цооногийг (жишээ нь …R) нэгтгэнэ
      const pts = [];
      arr.forEach((p) => {
        const top = endPoint(p.h, p.f), bot = endPoint(p.h, p.t);
        const q = { hole: p.hole, lon: top[0], lat: top[1], top: top[2] / EX, bot: bot[2] / EX, thk: p.t - p.f };
        const dup = pts.find((o) => Math.abs(o.lon - q.lon) < 2e-5 && Math.abs(o.lat - q.lat) < 2e-5);
        if (dup) { dup.top = (dup.top + q.top) / 2; dup.bot = (dup.bot + q.bot) / 2; } else pts.push(q);
      });
      if (pts.length < 3) { if (pts.length) SEAM.skipped.push(s); return; }
      const la = pts.reduce((a, p) => a + p.lat, 0) / pts.length * Math.PI / 180;
      const kx = 111412.84 * Math.cos(la) - 93.5 * Math.cos(3 * la), ky = 111132.95 - 559.82 * Math.cos(2 * la);
      const P = pts.map((p) => [(p.lon - pts[0].lon) * kx, (p.lat - pts[0].lat) * ky]);
      const tris = pruneTin(delaunay(P), P, 7000);
      if (!tris.length) { SEAM.skipped.push(s); return; }
      const thk = pts.map((p) => p.top - p.bot).sort((a, b) => a - b);
      SEAM.models.push({ s, pts, tris, n: pts.length, thkMed: thk[thk.length >> 1], zMin: Math.min(...pts.map((p) => p.bot)), zMax: Math.max(...pts.map((p) => p.top)) });
    });
  }
  function seamGraphics() {
    const { Mesh, Graphic, Point } = ESRI, out = [];
    SEAM.models.forEach((M, k) => {
      const C = seamClip(M); if (!C.tris.length || !C.keep.length) return;
      const nv = C.pts.length, pos = [], faces = [];
      C.pts.forEach((p) => { const [x, y] = merc(p.lon, p.lat); pos.push(x, y, p.top * EX); });
      C.pts.forEach((p) => { const [x, y] = merc(p.lon, p.lat); pos.push(x, y, p.bot * EX); });
      const dir = new Set();
      C.tris.forEach(([a, b, c]) => { faces.push(a, b, c, nv + a, nv + c, nv + b); dir.add(a + '>' + b); dir.add(b + '>' + c); dir.add(c + '>' + a); });
      C.tris.forEach(([a, b, c]) => [[a, b], [b, c], [c, a]].forEach(([u, v]) => { if (!dir.has(v + '>' + u)) faces.push(u, nv + u, v, v, nv + u, nv + v); }));
      const col = SEAM_COLOR[M.s] || '#9aa4ad';
      const mesh = new Mesh({ spatialReference: { wkid: 3857 }, vertexAttributes: { position: new Float64Array(pos) }, components: [{ faces: new Uint32Array(faces), shading: 'flat' }] });
      out.push(new Graphic({ geometry: mesh, attributes: { seam: M.s, n: M.n },
        symbol: { type: 'mesh-3d', symbolLayers: [{ type: 'fill', material: { color: hexRgb(col).concat([1]), colorMixMode: 'replace' }, edges: { type: 'solid', color: [15, 20, 25, 0.45], size: 0.6 } }] } }));
      // Давхаргын нэр — давхарга бүрийг өөр цооног дээр (баруунаас зүүн тийш тараана), давхцахгүйн тулд
      const byLon = C.keep.slice().sort((a, b) => a.lon - b.lon), lp = byLon[Math.floor(((k * 0.618034) % 1) * byLon.length)];
      out.push(new Graphic({ geometry: new Point({ x: lp.lon, y: lp.lat, z: lp.top * EX, spatialReference: { wkid: 4326 } }), attributes: { seam: M.s, n: M.n, label: 1 },
        symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: M.s, size: 11, material: { color: col }, halo: { color: [10, 18, 24, 0.95], size: 1.6 }, font: { weight: 'bold' } }],
          verticalOffset: { screenLength: 22, maxWorldLength: 400, minWorldLength: 5 }, callout: { type: 'line', size: 1, color: hexRgb(col).concat([0.9]) } } }));
    });
    return out;
  }
  function drawSeams() {
    if (!MAP || LOG.state !== 'ok') return;
    if (!SEAM.layer) { SEAM.layer = new ESRI.GraphicsLayer({ elevationInfo: { mode: 'absolute-height' } }); MAP.add(SEAM.layer, L_TRACE ? MAP.layers.indexOf(L_TRACE) : undefined); }
    SEAM.layer.removeAll();
    try { SEAM.layer.addMany(seamGraphics()); SEAM.state = 'ok'; } catch (e) { console.warn('seams', e); SEAM.state = 'err'; }
    applySeamVis();
  }
  function applySeamVis() {
    if (!SEAM.layer) return;
    SEAM.layer.visible = SEAM.on; SEAM.layer.opacity = SEAM.op / 100;
    SEAM.layer.graphics.forEach((g) => { g.visible = !SEAM.ex.has(g.attributes.seam); });
    if (SEC.data) renderSection();
  }
  function initSeams() {
    if (LOG.state !== 'ok') { SEAM.state = LOG.state === 'loading' || LOG.state === 'idle' ? 'wait' : 'nolog'; renderSeams(); return; }
    try { buildSeamModels(); drawSeams(); } catch (e) { console.warn('seams', e); SEAM.state = 'err'; }
    renderSeams(); renderCard();
  }
  let SM_ALL = false;
  function renderSeams() {
    const box = $('seamBox'); if (!box) return;
    box.innerHTML = '';
    const top = el('label', { class: 'lyr' }, box);
    el('span', null, top, t('sm.show'));
    const cb = el('input', { type: 'checkbox', class: 'tg' }, top); cb.checked = SEAM.on;
    cb.addEventListener('change', () => { SEAM.on = cb.checked; store.set('seamOn', SEAM.on); applySeamVis(); renderSeams(); });
    if (SEAM.state !== 'ok') { el('div', { class: 'lgmsg' }, box, SEAM.state === 'err' ? t('sm.err') : SEAM.state === 'nolog' ? t('lg.none') : t('sm.wait')); return; }
    const rg = el('div', { class: 'rng' }, box);
    el('span', null, rg, t('sm.op'));
    const r = el('input', { type: 'range', min: '20', max: '100', step: '5', 'aria-label': t('sm.op') }, rg); r.value = SEAM.op;
    const o = el('output', null, rg, SEAM.op + '%');
    r.addEventListener('input', () => { SEAM.op = +r.value; o.textContent = SEAM.op + '%'; store.set('seamOp', SEAM.op); applySeamVis(); });
    const list = el('div', { class: 'smlist' }, box);
    const smMany = SEAM.models.length > 9;
    SEAM.models.slice(0, smMany && !SM_ALL ? 7 : SEAM.models.length).forEach((M) => {
      const lab = el('label', { class: 'chk' }, list);
      const c = el('input', { type: 'checkbox' }, lab); c.checked = !SEAM.ex.has(M.s);
      c.addEventListener('change', () => { if (c.checked) SEAM.ex.delete(M.s); else SEAM.ex.add(M.s); store.set('exSeam', [...SEAM.ex]); applySeamVis(); });
      const sw = el('i', { class: 'sw' }, lab); sw.style.background = SEAM_COLOR[M.s];
      el('b', null, lab, M.s);
      el('span', null, lab, t('sm.holes', M.n));
      el('em', null, lab, t('sm.thk', fmt(M.thkMed)));
    });
    const tg = el('div', { class: 'lgtog' }, box);
    const all = el('button', { type: 'button' }, tg, SEAM.ex.size ? t('lg.allOn') : t('lg.allOff'));
    all.addEventListener('click', () => { if (SEAM.ex.size) SEAM.ex.clear(); else SEAM.models.forEach((M) => SEAM.ex.add(M.s)); store.set('exSeam', [...SEAM.ex]); applySeamVis(); renderSeams(); });
    if (smMany) { const mb = el('button', { type: 'button', 'aria-expanded': String(SM_ALL) }, tg, SM_ALL ? t('lg.less') : t('lg.more', SEAM.models.length - 7)); mb.addEventListener('click', () => { SM_ALL = !SM_ALL; renderSeams(); }); }
    const nt0 = el('div', { class: 'smnote' }, box), ab = el('details', null, nt0); el('summary', null, ab, t('sm.about'));
    const nt = el('div', null, ab);
    el('p', null, nt, t('sm.note'));
    if (SEAM.skipped.length) el('p', null, nt, t('sm.skip', SEAM.skipped.join(', ')));
    if (SEAM.unknown.length) el('p', null, nt, t('sm.unk', SEAM.unknown.join(', ')));
    const det = el('details', null, nt); el('summary', null, det, t('sm.rules'));
    const ul = el('ul', null, det); t('sm.rulesTx').split('|').forEach((x) => el('li', null, ul, x));
  }


  /* ---------------- Зүсэлт ----------------
     Газар эсвэл цооног дээр дарж шугам зурна → шугамын дагуух газрын гадарга, нүүрсний давхаргын загвар,
     зурвас доторх цооногууд (идэвхтэй лог баганаар), хагарлын огтлолцлыг 2D зүсэлтээр харуулна. */
  const SEC = { drawing: false, pts: [], layer: null, wall: null, data: null, busy: false, faults: null,
    buf: [100, 250, 500, 1000].includes(+store.get('secBuf', 250)) ? +store.get('secBuf', 250) : 250,
    ve: store.get('secVe', 'auto'), h: Math.min(0.75, Math.max(0.25, +store.get('secH', 0.44) || 0.44)), view: null,
    // Олон зүсэлт: list = [{ n: 'A', c: өнгө, pts, hidden, data }], cur = идэвхтэй (SEC.data = cur.data)
    list: [], cur: null, cmp: false, tok: 0, form: null, undo: null, views: new WeakMap(),
    parStep: 250, parCnt: 2, parSide: 'both' };
  { const pp = store.get('secPar', null); if (pp) { if ([100, 250, 500, 1000].includes(+pp.step)) SEC.parStep = +pp.step; if (+pp.cnt >= 1 && +pp.cnt <= 5) SEC.parCnt = +pp.cnt; if (['both', 'l', 'r'].includes(pp.side)) SEC.parSide = pp.side; } }
  const SEC_COLORS = ['#f2b705', '#1e88e5', '#8e24aa', '#00897b', '#e64a19', '#6d4c41', '#c2185b', '#3949ab', '#7cb342', '#00acc1'];
  const secNm = (it) => (it ? it.n + '–' + it.n + '′' : '');
  const curN = () => (SEC.cur ? SEC.cur.n : 'A');
  const curNm = () => curN() + '–' + curN() + '′';
  const fileNm = () => String(curN()).replace(/[^0-9A-Za-zА-Яа-яЁёӨөҮү]/g, '') || 'A';
  function nextSecName() {
    const used = new Set(SEC.list.map((x) => x.n));
    for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') if (!used.has(c)) return c;
    let i = 1; while (used.has('S' + i)) i++; return 'S' + i;
  }
  function nextSecColor() { const used = new Set(SEC.list.map((x) => x.c)); return SEC_COLORS.find((c) => !used.has(c)) || SEC_COLORS[SEC.list.length % SEC_COLORS.length]; }
  function saveSecs() { store.set('secs', SEC.list.map((x) => ({ n: x.n, c: x.c, pts: x.off ? x.base : x.pts, off: x.off || undefined, hidden: !!x.hidden, an: x.an && x.an.length ? x.an : undefined }))); }
  function loadSecs() {
    const a = store.get('secs', []); SEC.list = [];
    (Array.isArray(a) ? a : []).forEach((x) => {
      if (!x || !Array.isArray(x.pts) || x.pts.length < 2 || !x.pts.every((p) => Array.isArray(p) && isFinite(+p[0]) && isFinite(+p[1]))) return;
      const n = String(x.n || '').trim().slice(0, 6);
      SEC.list.push({ n: n && !SEC.list.some((y) => y.n === n) ? n : nextSecName(), c: /^#[0-9a-f]{6}$/i.test(x.c || '') ? x.c : null, pts: x.pts.map((p) => [+p[0], +p[1], p[2] ? String(p[2]) : null]), hidden: !!x.hidden, data: null, an: anClean(x.an) });
    });
    SEC.list.forEach((x, i) => { if (!x.c) x.c = nextSecColor(); const o = +((Array.isArray(a) ? a.find((y) => y && String(y.n || '').trim().slice(0, 6) === x.n) : null) || {}).off || 0; if (o && Math.abs(o) <= SEC_MV_MAX) { x.base = x.pts; x.off = o; x.pts = offsetPts(x.base, o); } });
  }
  // Зэрэгцээ зөөх: хэлбэр, уртыг хадгалан шугамыг хажуу тийш (зүүн +, баруун −) d метрээр шилжүүлнэ
  const SEC_MV_STEP = 25, SEC_MV_MAX = 50000, SEC_MV_S = ['auto', '100', '250', '500', '1000', '2000'];
  let secMvS = SEC_MV_S.includes(String(store.get('secMvS', 'auto'))) ? String(store.get('secMvS', 'auto')) : 'auto';   // ◀ ▶ нэг дарахад үсрэх зай; auto = зурвасын бүтэн өргөн (2×buf)
  const secMvStep = () => (secMvS === 'auto' ? 2 * SEC.buf : +secMvS);
  function offsetPts(P, d) {
    if (!d) return P.map((p) => p.slice());
    const F = secFrame(P), V = F.V, n = V.length;
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    return V.map((v, i) => {
      const n1 = nrm(V[Math.max(0, i - 1)], V[Math.max(1, i)]), n2 = nrm(V[Math.min(n - 2, i)], V[Math.min(n - 1, i + 1)]);
      let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
      const k = Math.min(3, 1 / Math.max(0.2, mx * n2[0] + my * n2[1])) * d;
      const [lon, lat] = F.toLL(v[0] + mx * k, v[1] + my * k); return [lon, lat, null];
    });
  }
  let secMvT = 0;
  // Төслийн талбайн хүрээ (lon/lat цагиргууд) — зөөх хязгаарыг тооцоход
  async function secAreaRings() {
    if (SEC.areaR) return SEC.areaR;
    try {
      const r = await OVL.area.queryFeatures({ where: OVL.area.definitionExpression || '1=1', returnGeometry: true, outSpatialReference: { wkid: 4326 }, outFields: [] });
      SEC.areaR = r.features.flatMap((f) => (f.geometry && f.geometry.rings) || []).filter((R) => R.length >= 3);
    } catch (e) { SEC.areaR = []; }
    return SEC.areaR;
  }
  // Хоёр тал руу хэр хол зөөж болох вэ: зүсэлтийн аль нэг хэсэг төслийн талбайд байх хүртэл (талбай олдохгүй бол цооногуудын хүрээ + 1 км)
  async function secMvLimits(it) {
    const base = it.base || it.pts, key = JSON.stringify(base.map((p) => [p[0].toFixed(6), p[1].toFixed(6)]));
    if (it.mvLim && it.mvLim.key === key) return it.mvLim;
    const R = await secAreaRings(), F = secFrame(base);
    const dens = []; F.segs.forEach((g) => { const n = Math.max(1, Math.ceil(g.len / 50)); for (let k = 0; k < n; k++) dens.push([g.a[0] + (g.b[0] - g.a[0]) * k / n, g.a[1] + (g.b[1] - g.a[1]) * k / n]); }); dens.push(F.V[F.V.length - 1]);
    let inside;
    if (R.length) inside = (P) => P.some((p) => R.some((r) => inRingLL(r, p[0], p[1])));
    else {
      const hx = HOLES.filter((h) => h.lon != null).map((h) => F.toXY(h.lon, h.lat)); if (!hx.length) return { key, l: 2000, r: 2000 };
      const x0 = Math.min(...hx.map((q) => q[0])) - 1000, x1 = Math.max(...hx.map((q) => q[0])) + 1000, y0 = Math.min(...hx.map((q) => q[1])) - 1000, y1 = Math.max(...hx.map((q) => q[1])) + 1000;
      inside = (P) => P.some((p) => { const [x, y] = F.toXY(p[0], p[1]); return x >= x0 && x <= x1 && y >= y0 && y <= y1; });
    }
    const shifted = (d) => offsetPts(dens.map((q) => { const ll = F.toLL(q[0], q[1]); return [ll[0], ll[1], null]; }), d);
    const far = (sg) => { let d = 0; while (d < SEC_MV_MAX && inside(shifted(sg * (d + 200)))) d += 200; while (inside(shifted(sg * (d + SEC_MV_STEP)))) d += SEC_MV_STEP; return d; };   // эхлээд 200 м-ээр, дараа нь 25 м-ээр нарийвчилна
    const PAD = 2000;   // талбайн захаас 2 км цааш гарч болно
    it.mvLim = { key, l: far(1) + PAD, r: far(-1) + PAD };
    return it.mvLim;
  }
  function secMove(off) {
    const it = SEC.cur; if (!it || SEC.cmp) return;
    const lim = it.mvLim || { l: SEC_MV_MAX, r: SEC_MV_MAX };
    off = Math.max(-lim.r, Math.min(lim.l, Math.round(off / SEC_MV_STEP) * SEC_MV_STEP));
    if (!it.base) it.base = it.pts.map((p) => p.slice());
    it.off = off; it.pts = offsetPts(it.base, off);
    if (!off) { it.pts = it.base; delete it.base; delete it.off; }
    secMvUpd(); drawSectionLine();
    clearTimeout(secMvT);
    secMvT = setTimeout(() => { if (SEC.cur !== it) return; it.data = null; saveSecs(); renderSecList(); activateSec(it); }, 350);
  }
  function secMvUpd() {
    const box = $('secMvBox'); if (!box) return;
    const it = SEC.cur; box.hidden = !it || SEC.cmp; if (!it || SEC.cmp) return;
    const o = it.off || 0, k = secMvStep(), lim = it.mvLim;
    $('secMvS').value = secMvS; $('secMvS').options[0].textContent = t('sec.mvAuto', nf0.format(2 * SEC.buf));
    $('secMvV').textContent = (o > 0 ? '+' : o < 0 ? '−' : '') + nf0.format(Math.abs(o)) + ' ' + t('u.m');
    $('secMvRst').hidden = !o; $('secMvRst').title = t('sec.mvRst');
    $('secMvL').title = t('sec.mvL', nf0.format(k)); $('secMvR').title = t('sec.mvR', nf0.format(k));
    $('secMvL').disabled = !!lim && o >= lim.l; $('secMvR').disabled = !!lim && o <= -lim.r;
    $('secMvLim').textContent = lim ? t('sec.mvLim', nf0.format(lim.r), nf0.format(lim.l)) : '';
    if (!lim || lim.key == null) secMvLimits(it).then(() => { if (SEC.cur === it && it.mvLim && !lim) { secMvUpd(); drawCorridor(); } });
  }

  async function secData(it) { if (!it.data) it.data = await computeSection(it.pts); return it.data; }
  const hitLayersAll = () => [L_COLLAR, L_TRACE].concat(L_FRAC && L_FRAC.visible ? [L_FRAC] : []).concat(LOG_COLS.filter((c) => L_LOG[c] && L_LOG[c].visible).map((c) => L_LOG[c]));
  const holeHit = (r) => { const x = r.results.find((y) => y.graphic && y.graphic.attributes && y.graphic.attributes.hole); return x ? x.graphic : null; };
  function toggleSection(on) {
    SEC.drawing = on == null ? !SEC.drawing : !!on;
    SEC.pts = [];
    if (SEC.drawing) { if (M.on) toggleMeasure(false); select(null); showTip(null); SEC.form = null; if (!$('secPanel').hidden) closeSectionPanel(); setTab('sec'); }
    $('btnSec').setAttribute('aria-pressed', String(SEC.drawing));
    $('view').style.cursor = SEC.drawing ? 'crosshair' : '';
    drawSectionLine(); renderSecDraw(); renderSecList(); renderSecDock();
  }
  async function addSectionPoint(e) {
    let lon, lat, hole = null;
    try { const g = holeHit(await VIEW.hitTest(e, { include: [L_COLLAR, L_TRACE] })); if (g) { const h = BYH.get(g.attributes.hole); if (h && h.lon != null) { lon = h.lon; lat = h.lat; hole = h.hole; } } } catch (er) { /* */ }
    if (lon == null) { const p = VIEW.toMap({ x: e.x, y: e.y }); if (!p || p.longitude == null) return; lon = p.longitude; lat = p.latitude; }
    const last = SEC.pts[SEC.pts.length - 1];
    if (last && Math.abs(last[0] - lon) < 2e-5 && Math.abs(last[1] - lat) < 2e-5) return;   // давхар товшилт
    SEC.pts.push([lon, lat, hole]);
    drawSectionLine(); renderSecDraw();
  }
  const secLetter = (i, n, nm) => { nm = nm || curN(); return i === 0 ? nm : i === n - 1 ? nm + '′' : String(i); };
  function drawSectionLine() {
    if (!MAP) return;
    const { GraphicsLayer, Graphic, Polyline, Point } = ESRI;
    if (!SEC.layer) { SEC.layer = new GraphicsLayer({ elevationInfo: { mode: 'relative-to-ground', offset: 2 } }); MAP.add(SEC.layer); }
    SEC.layer.removeAll();
    const sr = { wkid: 4326 };
    // Газрын хэлбэрийг дагахын тулд ~25 м тутамд цэг нэмнэ (орой бүр хэвээр)
    const dens = (P) => { const out = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = secLength([a, b]), n = Math.min(200, Math.max(1, Math.ceil(L / 25))); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } out.push([P[P.length - 1][0], P[P.length - 1][1]]); return out; };
    // Нэг зүсэлтийн шугам: идэвхтэй (эсвэл зурж буй) нь бүдүүн, бүх оройтой; бусад нь нимгэн, зөвхөн хоёр үзүүрийн шошготой
    const one = (P, col, nm, act) => {
      const rgb = hexArr(col), n0 = SEC.layer.graphics.length;
      const w = act ? 4 : 3;
      if (P.length >= 2) SEC.layer.add(new Graphic({ geometry: new Polyline({ paths: [dens(P)], spatialReference: sr }),
        symbol: { type: 'line-3d', symbolLayers: [{ type: 'line', size: w + 2.5, material: { color: [12, 24, 32, 0.6] }, cap: 'round', join: 'round' }, { type: 'line', size: w, material: { color: rgb }, cap: 'round', join: 'round' }] } }));
      P.forEach((p, i) => {
        const end = i === 0 || i === P.length - 1;
        if (act || end) SEC.layer.add(new Graphic({ geometry: new Point({ x: p[0], y: p[1], spatialReference: sr }), symbol: { type: 'simple-marker', color: rgb, size: act ? 9 : 7, outline: { color: [20, 20, 20], width: 1.2 } } }));
        if (end || (act && P.length > 2)) SEC.layer.add(new Graphic({ geometry: new Point({ x: p[0], y: p[1], spatialReference: sr }),
          symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: P.length >= 2 ? secLetter(i, P.length, nm) : nm, size: act ? 13 : 11.5, material: { color: rgb }, halo: { color: [10, 18, 24, 0.95], size: 1.8 }, font: { weight: 'bold' } }],
            verticalOffset: { screenLength: act ? 34 : 26, maxWorldLength: 1500, minWorldLength: 10 }, callout: { type: 'line', size: 1.2, color: rgb.concat(0.9) } } }));
      });
      SEC.layer.graphics.toArray().slice(n0).forEach((g) => { g.attributes = { sec: nm }; });
    };
    SEC.list.forEach((it) => { if (!it.hidden && it !== SEC.cur && !SEC.slice.on) one(it.pts, it.c, it.n, false); });   // зүсмэлд бусад зүсэлтийн шугам нуугдана
    if (SEC.cur && !SEC.cur.hidden) one(SEC.cur.pts, SEC.cur.c, SEC.cur.n, true);
    if (SEC.drawing && SEC.pts.length) one(SEC.pts, nextSecColor(), nextSecName(), true);
    drawCorridor();
  }
  // Зүсэлтийн зурвас (±SEC.buf м): газарт наалттай бүдэг зурвас + тасархай хүрээ + «±N м» шошго; зурвас доторх цооногийг цагираг хүрээгээр тодруулна
  function corridorRing(P, F, buf) {
    const V = F.V, n = V.length, L = [], R = [];
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    for (let i = 0; i < n; i++) {
      const n1 = nrm(V[Math.max(0, i - 1)], V[Math.max(1, i)]), n2 = nrm(V[Math.min(n - 2, i)], V[Math.min(n - 1, i + 1)]);
      let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
      const k = Math.min(3, 1 / Math.max(0.2, mx * n2[0] + my * n2[1])) * buf;   // огцом эргэлтэд хэт сунахаас сэргийлнэ
      L.push(F.toLL(V[i][0] + mx * k, V[i][1] + my * k)); R.push(F.toLL(V[i][0] - mx * k, V[i][1] - my * k));
    }
    const ring = L.concat(R.reverse()); ring.push(ring[0]);
    let a2 = 0; for (let i = 0; i < ring.length - 1; i++) a2 += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    return { ring: a2 > 0 ? ring.reverse() : ring, end: L[L.length - 1] };   // ESRI: гадна хүрээ цагийн зүүний дагуу
  }
  function drawCorridor() {
    if (!MAP) return;
    const { GraphicsLayer, Graphic, Polygon, Point } = ESRI;
    if (!SEC.corr) { SEC.corr = new GraphicsLayer({ elevationInfo: { mode: 'on-the-ground' }, listMode: 'hide' }); SEC.corrH = new GraphicsLayer({ elevationInfo: { mode: 'relative-to-ground', offset: 0 }, listMode: 'hide' }); MAP.addMany([SEC.corr, SEC.corrH]); }
    SEC.corr.removeAll(); SEC.corrH.removeAll();
    const P = SEC.drawing ? (SEC.pts.length >= 2 ? SEC.pts : null) : (SEC.cur && !SEC.cur.hidden && SEC.cur.pts.length >= 2 ? SEC.cur.pts : null);
    if (!P) return;
    const col = SEC.drawing ? nextSecColor() : SEC.cur.c, rgb = hexArr(col), sr = { wkid: 4326 }, buf = SEC.buf;
    const F = secFrame(P), cr = corridorRing(P, F, buf), slc = !SEC.drawing && SEC.slice.on;   // зүсмэлд газарт наалттай зурвас, зөөх алхмын зураасыг харуулахгүй (оронд нь дээд гадарга, хүрээ)
    if (!SEC.drawing && SEC.cur.mvLim && !slc) {   // дараагийн алхмуудын байрлал — бүдэг тасархай (одоогийнхоос хоёр тал руу ≤ 12 ш)
      const it = SEC.cur, k = secMvStep(), o = it.off || 0, base = it.base || it.pts, lim = it.mvLim;
      for (let i = -12; i <= 12; i++) { const d = Math.round(o / k) * k + i * k; if (!i && d === o || d === o || d > lim.l || d < -lim.r) continue;
        SEC.corr.add(new Graphic({ geometry: new ESRI.Polyline({ paths: [offsetPts(base, d).map((p) => [p[0], p[1]])], spatialReference: sr }), symbol: { type: 'simple-line', color: [255, 255, 255, 0.35], width: 1, style: 'short-dash' } })); }
    }
    if (!SEC.drawing && SEC.cur.off && SEC.cur.base && !slc) SEC.corr.add(new Graphic({ geometry: new ESRI.Polyline({ paths: [SEC.cur.base.map((p) => [p[0], p[1]])], spatialReference: sr }), symbol: { type: 'simple-line', color: [255, 255, 255, 0.8], width: 1.6, style: 'dash' } }));
    if (!slc) SEC.corr.add(new Graphic({ geometry: new Polygon({ rings: [cr.ring], spatialReference: sr }), symbol: { type: 'simple-fill', color: rgb.slice(0, 3).concat(0.12), outline: { color: [255, 255, 255, 0.85], width: 1.3, style: 'dash' } } }));
    SEC.corr.add(new Graphic({ geometry: new Point({ x: cr.end[0], y: cr.end[1], spatialReference: sr }),
      symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: '±' + buf + ' ' + t('u.m'), size: 10.5, material: { color: [255, 255, 255] }, background: { color: [29, 38, 45, 0.8] }, font: { weight: 'bold' } }] } }));
    const out = new Set(cutHoles().concat(clipOut()));
    visibleHoles().forEach((h) => {
      if (h.lon == null || out.has(h.hole) || F.project(...F.toXY(h.lon, h.lat)).d > buf) return;
      SEC.corrH.add(new Graphic({ geometry: new Point({ x: h.lon, y: h.lat, spatialReference: sr }),
        symbol: { type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 19, material: { color: [0, 0, 0, 0] }, outline: { color: [255, 255, 255, 0.95], size: 1.6 } }],
          verticalOffset: { screenLength: 9, maxWorldLength: 80, minWorldLength: 1 } } }));
    });
  }
  function renderSecDraw() {
    const box = $('secDraw'); if (!box) return;
    box.innerHTML = '';
    if (!SEC.drawing) { box.hidden = true; return; }
    box.hidden = false;
    el('h4', null, box, t('sec.draw') + ' · ' + nextSecName() + '–' + nextSecName() + '′');
    el('p', { class: 'mh' }, box, t('sec.hint'));
    if (SEC.pts.length) {
      const dl = el('dl', null, box);
      el('dt', null, dl, t('m.n')); el('dd', null, dl, String(SEC.pts.length));
      const L = secLength(SEC.pts); if (L > 0) { el('dt', null, dl, t('m.h2')); el('dd', null, dl, fmtLen(L)); }
      const hs = SEC.pts.filter((p) => p[2]).map((p) => p[2]); if (hs.length) { el('dt', null, dl, t('s.holes')); el('dd', null, dl, hs.join(', ')); }
    }
    const bt = el('div', { class: 'mb' }, box);
    const b = (k, fn, primary, dis) => { const x = el('button', { type: 'button', class: primary ? 'pri' : null, disabled: dis ? true : null }, bt, t(k)); x.addEventListener('click', fn); };
    b('sec.make', finishSection, true, SEC.pts.length < 2);
    if (SEC.pts.length) b('m.undo', () => { SEC.pts.pop(); drawSectionLine(); renderSecDraw(); });
    b('sec.cancel', () => toggleSection(false));
  }
  function secFrame(P) {
    const lat0 = P.reduce((a, p) => a + p[1], 0) / P.length, la = lat0 * Math.PI / 180, lon0 = P[0][0];
    const kx = 111412.84 * Math.cos(la) - 93.5 * Math.cos(3 * la), ky = 111132.95 - 559.82 * Math.cos(2 * la);
    const toXY = (lon, lat) => [(lon - lon0) * kx, (lat - lat0) * ky], toLL = (x, y) => [lon0 + x / kx, lat0 + y / ky];
    const V = P.map((p) => toXY(p[0], p[1])), segs = []; let cum = 0;
    for (let i = 0; i < V.length - 1; i++) { const len = Math.hypot(V[i + 1][0] - V[i][0], V[i + 1][1] - V[i][1]); segs.push({ a: V[i], b: V[i + 1], len, c0: cum }); cum += len; }
    const project = (x, y) => {
      let best = null;
      segs.forEach((g) => {
        const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], l2 = dx * dx + dy * dy || 1;
        const tt = Math.max(0, Math.min(1, ((x - g.a[0]) * dx + (y - g.a[1]) * dy) / l2));
        const px = g.a[0] + tt * dx, py = g.a[1] + tt * dy, d = Math.hypot(x - px, y - py);
        if (!best || d < best.d) best = { d, s: g.c0 + tt * g.len, side: Math.sign(dx * (y - g.a[1]) - dy * (x - g.a[0])) };
      });
      return best;
    };
    const at = (s) => { let g = segs[segs.length - 1]; for (const q of segs) { if (s <= q.c0 + q.len) { g = q; break; } } const tt = g.len ? Math.max(0, Math.min(1, (s - g.c0) / g.len)) : 0; return [g.a[0] + tt * (g.b[0] - g.a[0]), g.a[1] + tt * (g.b[1] - g.a[1])]; };
    return { toXY, toLL, V, segs, L: cum, project, at };
  }
  const secLength = (P) => (P.length < 2 ? 0 : secFrame(P).L);
  async function loadFaults() {
    if (SEC.faults) return SEC.faults;
    try {
      const r = await OVL.fault.queryFeatures({ where: '1=1', returnGeometry: true, outSpatialReference: { wkid: 4326 }, outFields: [] });
      SEC.faults = r.features.map((f) => (f.geometry && f.geometry.paths) || []).flat();
    } catch (e) { SEC.faults = []; }
    return SEC.faults;
  }
  // Гарш: шугам эсвэл хаалттай хүрээ (талбай) — зүсэлтийн тооцоонд
  const ocShown = () => { const o = CONFIG.overlays.find((x) => x.id === 'outcrop'); return !!(OVL.outcrop && !OVL_ERR.outcrop && o && layerChecked(o)); };
  async function loadOutcrops() {
    if (SEC.outcrops) return SEC.outcrops;
    if (!OVL.outcrop || OVL_ERR.outcrop) return [];
    try {
      const r = await OVL.outcrop.queryFeatures({ where: '1=1', returnGeometry: true, outSpatialReference: { wkid: 4326 }, outFields: [] });
      SEC.outcrops = r.features.flatMap((f) => {
        const ge = f.geometry; if (!ge) return [];
        return (ge.rings || ge.paths || []).filter((p) => p.length >= 2).map((p) => ({ p, c: !!ge.rings || (p.length > 3 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-7) }));
      });
    } catch (e) { return []; }
    return SEC.outcrops;
  }
  async function finishSection() {
    if (SEC.pts.length < 2) return;
    const it = { n: nextSecName(), c: nextSecColor(), pts: SEC.pts.slice(), hidden: false, data: null };
    SEC.list.push(it); SEC.pts = [];
    SEC.drawing = false; $('btnSec').setAttribute('aria-pressed', 'false'); $('view').style.cursor = ''; renderSecDraw();
    saveSecs(); await activateSec(it);
  }
  // Зүсэлтийг идэвхтэй болгож доод самбарт харуулна (өгөгдлийг шаардлагатай үед л тооцно)
  async function activateSec(it) {
    if (!it || SEC.list.indexOf(it) < 0) return;
    hzOff();
    const tok = ++SEC.tok;
    secCursorOff(); SEC.an.dr = null; SEC.an.msg = ''; SEC.cmp = false; SEC.cur = it; SEC.last = it; it.hidden = false; saveSecs();
    openSectionPanel(); drawSectionLine(); renderSecList(); renderSecTabs(); secMvUpd();
    if (!it.data) {
      SEC.data = null; drawSectionWall();
      $('secTtl').textContent = t('sec.title', secNm(it)); $('secMeta').textContent = ''; $('secLeg').innerHTML = '';
      $('secBody').innerHTML = ''; el('div', { class: 'lgmsg sp-wait' }, $('secBody'), t('sec.busy'));
      SEC.busy = true;
      try { await secData(it); }
      catch (e) { console.warn('section', e); if (tok === SEC.tok) { $('secBody').innerHTML = ''; el('div', { class: 'lgmsg sp-wait' }, $('secBody'), t('sec.err', (e && e.message) || e)); } SEC.busy = false; return; }
      SEC.busy = false;
      if (tok !== SEC.tok || SEC.cur !== it) return;
    }
    SEC.data = it.data; drawSectionWall(); renderSection(); renderSecList();
  }
  // Зурвас доторх цооногийн тоо, урт — жагсаалтад (өгөгдөл тооцоогүй байсан ч)
  function secInfo(it) {
    const F = secFrame(it.pts); let n = 0;
    HOLES.forEach((h) => { if (h.lon != null && F.project(...F.toXY(h.lon, h.lat)).d <= SEC.buf) n++; });
    return fmtLen(F.L) + ' · ' + t('sl.holes', n);
  }
  // Бусад зүсэлттэй огтлолцох цэгүүд (идэвхтэй зүсэлтийн дагуух зай)
  function secCrossings(it) {
    const D = it && it.data; if (!D) return [];
    const out = [];
    SEC.list.forEach((o) => {
      if (o === it || o.hidden || o.pts.length < 2) return;
      const Q = o.pts.map((p) => D.F0.toXY(p[0], p[1]));
      for (let i = 0; i < Q.length - 1; i++) {
        const [px, py] = Q[i], [qx, qy] = Q[i + 1];
        D.F0.segs.forEach((g) => {
          const rx = g.b[0] - g.a[0], ry = g.b[1] - g.a[1], sx = qx - px, sy = qy - py, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) return;
          const u = ((px - g.a[0]) * sy - (py - g.a[1]) * sx) / den, v = ((px - g.a[0]) * ry - (py - g.a[1]) * rx) / den;
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) out.push({ s: g.c0 + u * g.len, it: o });
        });
      }
    });
    return out.sort((a, b) => a.s - b.s);
  }
  // Зэрэгцээ зүсэлтүүд: суурь зүсэлтийг ерөнхий чиглэлд нь перпендикуляр шилжүүлнэ
  // Зэрэгцээ, хөндлөн зүсэлтийн суурь: нээлттэй → сүүлд нээсэн → эхний харагдах зүсэлт
  const baseSec = () => (SEC.cur && !SEC.cur.hidden ? SEC.cur : SEC.last && SEC.list.includes(SEC.last) && !SEC.last.hidden ? SEC.last : SEC.list.find((x) => !x.hidden) || null);
  function secAxis(it) {
    const F = secFrame(it.pts), a = F.V[0], b = F.V[F.V.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { F, ux: (b[0] - a[0]) / L, uy: (b[1] - a[1]) / L, nx: -(b[1] - a[1]) / L, ny: (b[0] - a[0]) / L };
  }
  function makeParallel() {
    const base = baseSec(); if (!base) return;
    const { F, nx, ny } = secAxis(base), ks = [];
    for (let k = SEC.parCnt; k >= 1; k--) if (SEC.parSide !== 'r') ks.push(k);
    for (let k = 1; k <= SEC.parCnt; k++) if (SEC.parSide !== 'l') ks.push(-k);
    ks.forEach((k) => {
      const off = k * SEC.parStep;
      SEC.list.push({ n: nextSecName(), c: nextSecColor(), pts: F.V.map(([x, y]) => { const [lon, lat] = F.toLL(x + nx * off, y + ny * off); return [lon, lat, null]; }), hidden: false, data: null });
    });
    SEC.form = null; saveSecs(); drawSectionLine(); drawSectionWall(); renderSecList(); renderSecTabs();
  }
  // Хөндлөн зүсэлт: суурь зүсэлтийн голоор, ижил урттай (4 км-ээс ихгүй), перпендикуляр
  function makePerp() {
    const base = baseSec(); if (!base) return;
    const { F, nx, ny } = secAxis(base), [cx, cy] = F.at(F.L / 2), h = Math.min(F.L, 4000) / 2;
    const pts = [[cx + nx * h, cy + ny * h], [cx - nx * h, cy - ny * h]].map(([x, y]) => { const [lon, lat] = F.toLL(x, y); return [lon, lat, null]; });
    const it = { n: nextSecName(), c: nextSecColor(), pts, hidden: false, data: null };
    SEC.list.push(it); SEC.form = null; saveSecs(); activateSec(it);
  }
  function toggleSecHidden(it) {
    it.hidden = !it.hidden; saveSecs();
    if (it.hidden && it === SEC.cur) closeSectionPanel(); else { drawSectionLine(); drawSectionWall(); renderSecList(); }
    renderSecTabs(); if (SEC.cmp) compareSecs();
  }
  function deleteSec(it) {
    const i = SEC.list.indexOf(it); if (i < 0) return;
    SEC.list.splice(i, 1); SEC.undo = { it, i }; it.data = null; if (SEC.last === it) SEC.last = null;
    if (it === SEC.cur) closeSectionPanel(); else { saveSecs(); drawSectionLine(); drawSectionWall(); renderSecList(); }
    renderSecTabs(); if (SEC.cmp) compareSecs();
  }
  function undoDelete() {
    const u = SEC.undo; if (!u) return; SEC.undo = null;
    if (SEC.list.some((x) => x.n === u.it.n)) u.it.n = nextSecName();
    SEC.list.splice(Math.min(u.i, SEC.list.length), 0, u.it); saveSecs(); drawSectionLine(); drawSectionWall(); renderSecList(); renderSecTabs();
  }
  function renameSec(it, row, btn) {
    const inp = el('input', { type: 'text', class: 'snin', value: it.n, maxlength: '6', 'aria-label': t('sl.rename') });
    row.replaceChild(inp, btn); inp.focus(); inp.select();
    let done = false;
    const fin = (ok) => {
      if (done) return; done = true;
      const v = inp.value.trim().replace(/[′'–\-\s]/g, '').slice(0, 6);
      if (ok && v && !SEC.list.some((x) => x !== it && x.n === v)) { it.n = v; saveSecs(); }
      drawSectionLine(); renderSecList(); renderSecTabs(); if (it === SEC.cur && SEC.data) renderSection();
    };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); fin(true); } else if (e.key === 'Escape') { e.stopPropagation(); fin(false); } });
    inp.addEventListener('blur', () => fin(true));
  }
  const EYE = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  // Зүүн самбар: зүсэлтийн жагсаалт ба хэрэгслүүд
  function renderSecList() {
    const host = $('secList'); if (!host) return;
    host.innerHTML = '';
    if (!SEC.list.length) el('p', { class: 'snote' }, host, t('sl.empty'));
    SEC.list.forEach((it) => {
      const row = el('div', { class: 'srow' + (it === SEC.cur ? ' on' : '') + (it.hidden ? ' off' : '') }, host);
      el('i', { class: 'sc', style: 'background:' + it.c }, row);
      const nm = el('button', { type: 'button', class: 'snm', title: t('sl.open') }, row, secNm(it));
      nm.addEventListener('click', () => activateSec(it));
      nm.addEventListener('dblclick', (e) => { e.preventDefault(); renameSec(it, row, nm); });
      el('small', null, row, it.hidden ? t('sl.hidden') : secInfo(it));
      const eye = el('button', { type: 'button', class: 'sic', title: t(it.hidden ? 'sl.show' : 'sl.hide'), 'aria-label': t(it.hidden ? 'sl.show' : 'sl.hide') + ' ' + secNm(it), 'aria-pressed': String(!it.hidden) }, row);
      eye.innerHTML = it.hidden ? EYE_OFF : EYE; eye.addEventListener('click', () => toggleSecHidden(it));
      const del = el('button', { type: 'button', class: 'sic del', title: t('sl.del'), 'aria-label': t('sl.del') + ' ' + secNm(it) }, row, '×');
      del.addEventListener('click', () => deleteSec(it));
    });
    if (SEC.undo) {
      const u = el('div', { class: 'sundo' }, host); el('span', null, u, t('sl.undel', secNm(SEC.undo.it)));
      const b = el('button', { type: 'button' }, u, t('sl.undo')); b.addEventListener('click', undoDelete);
    }
    const bt = el('div', { class: 'sbtns' }, host);
    const B = (k, fn, dis, on, cls, tip) => { const b = el('button', { type: 'button', class: cls || null, title: tip || null, disabled: dis ? true : null, 'aria-pressed': on == null ? null : String(on) }, bt, t(k)); b.addEventListener('click', fn); return b; };
    B('sl.draw', () => toggleSection(true), false, SEC.drawing, 'pri');
    B('sl.par', () => { SEC.form = SEC.form === 'par' ? null : 'par'; renderSecList(); }, !baseSec(), SEC.form === 'par');
    B('sl.perp', () => makePerp(), !baseSec());
    B('sl.hz', () => (HZ.on ? closeSectionPanel() : hzOpen()), false, HZ.on, null, t('hz.tip'));
    B('sl.pdf', () => runReport('pdfall'), !SEC.list.some((x) => !x.hidden), null, null, t('rf.pdfall'));
    if (SEC.form === 'par' && baseSec()) {
      const f = el('div', { class: 'spar' }, host);
      el('div', { class: 'sfh' }, f, t('sl.par').replace(/^\S+\s/, '') + ' · ' + t('sl.base') + ' ' + secNm(baseSec()));
      const sel = (k, opts, v) => { const l = el('label', null, f); el('span', null, l, t(k)); const s = el('select', null, l); opts.forEach(([val, lab]) => { const o = el('option', { value: String(val) }, s, lab); if (String(val) === String(v)) o.selected = true; }); return s; };
      const st = sel('sl.step', [100, 250, 500, 1000].map((v) => [v, v + ' ' + t('u.m')]), SEC.parStep);
      const ct = sel('sl.count', [1, 2, 3, 4, 5].map((v) => [v, String(v)]), SEC.parCnt);
      const sd = sel('sl.side', [['both', t('sl.both')], ['l', t('sl.left')], ['r', t('sl.right')]], SEC.parSide);
      el('p', { class: 'snote' }, f, t('sl.parHint', secNm(baseSec())));
      const fb = el('div', { class: 'sfb' }, f);
      const go = el('button', { type: 'button', class: 'pri' }, fb, t('sl.make'));
      go.addEventListener('click', () => { SEC.parStep = +st.value; SEC.parCnt = +ct.value; SEC.parSide = sd.value; store.set('secPar', { step: SEC.parStep, cnt: SEC.parCnt, side: SEC.parSide }); makeParallel(); });
      const no = el('button', { type: 'button' }, fb, t('sl.cancel')); no.addEventListener('click', () => { SEC.form = null; renderSecList(); });
    } else if (!baseSec() && SEC.list.length) el('p', { class: 'snote' }, host, t('sl.pick'));
    renderTabBadges();
  }
  // Самбар хаалттай үед доод буланд үлдэх товчлуурууд — нэг дарахад зүсэлт буцаж нээгдэнэ
  function renderSecDock() {
    const host = $('secDock'); if (!host) return;
    const vis = SEC.list.filter((x) => !x.hidden);
    host.innerHTML = '';
    host.hidden = !vis.length || !$('secPanel').hidden || SEC.drawing;
    if (host.hidden) return;
    el('span', { class: 'dl', title: t('sec.dockTip') }, host, '▴ ' + t('sec.dock'));
    vis.forEach((it) => {
      const b = el('button', { type: 'button', class: 'stab' + (it === SEC.last ? ' last' : ''), title: t('sec.dockTip') }, host);
      el('i', { style: 'background:' + it.c }, b); b.appendChild(document.createTextNode(secNm(it)));
      b.addEventListener('click', () => activateSec(it));
    });
    if (vis.length >= 2) { const c = el('button', { type: 'button', class: 'stab', title: t('sec.cmp') }, host, '⊞'); c.addEventListener('click', () => compareSecs()); }
  }
  // Доод самбарын табууд
  function renderSecTabs() {
    renderSecDock();
    const host = $('secTabs'); if (!host) return;
    host.innerHTML = '';
    SEC.list.forEach((it) => {
      const b = el('button', { type: 'button', class: 'stab' + (it.hidden ? ' off' : ''), 'aria-pressed': String(!SEC.cmp && it === SEC.cur) }, host);
      el('i', { style: 'background:' + it.c }, b); b.appendChild(document.createTextNode(secNm(it)));
      b.addEventListener('click', () => activateSec(it));
    });
    if (SEC.list.filter((x) => !x.hidden).length >= 2) {
      const c = el('button', { type: 'button', class: 'stab cmp', 'aria-pressed': String(SEC.cmp) }, host, '⊞ ' + t('sec.cmp'));
      c.addEventListener('click', () => { if (SEC.cmp) activateSec(SEC.cur || SEC.list.find((x) => !x.hidden)); else compareSecs(); });
    }
    if (HZ.on) el('button', { type: 'button', class: 'stab hz', 'aria-pressed': 'true' }, host, '▭ ' + t('sl.hz'));
  }
  // Зэрэгцүүлж харах: харагдах бүх зүсэлтийг ижил босоо өсгөлтөөр дээрээс доош
  async function compareSecs() {
    const vis = SEC.list.filter((x) => !x.hidden);
    if (vis.length < 2) { if (SEC.cmp) { SEC.cmp = false; if (SEC.cur) activateSec(SEC.cur); else closeSectionPanel(); } return; }
    const tok = ++SEC.tok;
    hzOff();
    SEC.cmp = true; drawSectionWall();
    openSectionPanel(); renderSecTabs();
    $('secTtl').textContent = t('sec.cmp'); $('secMeta').textContent = t('sl.n', vis.length); $('secLeg').innerHTML = '';
    $('secBody').innerHTML = ''; el('div', { class: 'lgmsg sp-wait' }, $('secBody'), t('sec.busy'));
    try { for (const it of vis) await secData(it); }
    catch (e) { console.warn('compare', e); if (tok === SEC.tok) { $('secBody').innerHTML = ''; el('div', { class: 'lgmsg sp-wait' }, $('secBody'), t('sec.err', (e && e.message) || e)); } return; }
    if (tok !== SEC.tok || !SEC.cmp) return;
    drawSectionWall(); renderCompare(); renderSecList();
  }
  function renderCompare() {
    const vis = SEC.list.filter((x) => !x.hidden && x.data), body = $('secBody'); if (!body) return;
    secCursorOff();
    const st0 = body.scrollTop, sl0 = body.scrollLeft, zf = SEC.zoom || 1;
    body.innerHTML = '';
    const keepC = SEC.cur, keepD = SEC.data, keepV = SEC.view;
    const W = Math.round(Math.max(320, body.clientWidth - 2) * zf), perH = Math.max(240, Math.min(420, body.clientHeight - 34)) * zf;
    let ve = SEC.ve === 'auto' ? null : +SEC.ve;
    if (!ve) ve = Math.min(...vis.map((it) => { SEC.cur = it; SEC.data = it.data; return sectionSvg({ W, availH: perH }).ve; }));
    const seams = new Set(), hsAll = [];
    vis.forEach((it) => {
      SEC.cur = it; SEC.data = it.data;
      const hd = el('button', { type: 'button', class: 'cmph' }, body); el('i', { style: 'background:' + it.c }, hd); el('b', null, hd, secNm(it)); el('small', null, hd, secMeta());
      hd.addEventListener('click', () => activateSec(it));
      const r = sectionSvg({ W, availH: perH, ve }); body.appendChild(r.svg);
      r.seamsShown.forEach((s) => seams.add(s)); hsAll.push(...r.holes);
    });
    SEC.cur = keepC; SEC.data = keepD; SEC.view = keepV;
    body.scrollTop = st0; body.scrollLeft = sl0; szUpd();
    const lg = $('secLeg'); lg.innerHTML = '';
    seams.forEach((s) => { const c = el('span', null, lg); el('i', { style: 'background:' + SEAM_COLOR[s] }, c); c.appendChild(document.createTextNode(s)); });
    if (seams.size) el('span', { class: 'sep' }, lg);
    const col = secColumn(); el('span', { class: 'cap' }, lg, t('sec.col', t('cb.' + col)) + ' · ' + t('sec.scale', ve));
    secLegendItems(col, hsAll).forEach(([c, l]) => { const x = el('span', null, lg); el('i', { style: 'background:' + c }, x); x.appendChild(document.createTextNode(l)); });
    glogLeg(lg, hsAll);
    updAnBar(); cutSync();
  }
  async function computeSection(P) {
    const F0 = secFrame(P), L = F0.L; if (!(L > 1)) throw new Error('length');
    const n = Math.min(900, Math.max(80, Math.ceil(L / 4)));
    const samples = [];
    for (let k = 0; k < n; k++) { const s = L * k / (n - 1), [x, y] = F0.at(s), [lon, lat] = F0.toLL(x, y); samples.push({ s, x, y, lon, lat, z: null }); }
    await BASE_EL.load();
    const r = await BASE_EL.queryElevation(new ESRI.Multipoint({ points: samples.map((q) => [q.lon, q.lat]), spatialReference: { wkid: 4326 } }), { demResolution: 'finest-contiguous', returnSampleInfo: false });
    r.geometry.points.forEach((q, k) => { samples[k].z = q[2]; });
    // Давхаргын загварыг (TIN) шугамын дагуу огтолно
    const seams = [];
    SEAM.models.forEach((M) => {
      const Q = M.pts.map((p) => F0.toXY(p.lon, p.lat)), runs = []; let cur = null;
      samples.forEach((q) => {
        let hit = null;
        for (const [a, b, c] of M.tris) {
          const [ax, ay] = Q[a], [bx, by] = Q[b], [cx, cy] = Q[c], D = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
          const w1 = ((by - cy) * (q.x - cx) + (cx - bx) * (q.y - cy)) / D, w2 = ((cy - ay) * (q.x - cx) + (ax - cx) * (q.y - cy)) / D, w3 = 1 - w1 - w2;
          if (w1 >= -1e-9 && w2 >= -1e-9 && w3 >= -1e-9) { hit = { s: q.s, top: w1 * M.pts[a].top + w2 * M.pts[b].top + w3 * M.pts[c].top, bot: w1 * M.pts[a].bot + w2 * M.pts[b].bot + w3 * M.pts[c].bot }; break; }
        }
        if (hit) { if (!cur) runs.push((cur = [])); cur.push(hit); } else cur = null;
      });
      if (runs.length) seams.push({ s: M.s, runs });
    });
    // Цооногууд: шугам хүртэлх зай, зүсэлт дээрх байрлал
    const holes = [];
    HOLES.forEach((h) => {
      if (h.lon == null || h.gz == null) return;
      const pr = F0.project(...F0.toXY(h.lon, h.lat));
      if (pr.d > 1000) return;
      const depth = Math.max(h.drilled || 0, h.planned || 0, (() => { const Lg = LOG.by.get(h.hole); return Lg ? Math.max(0, ...LOG_COLS.map((c) => (Lg[c].length ? Lg[c][Lg[c].length - 1].t : 0))) : 0; })());
      const xz = (d) => { const e = endPoint(h, d); return [F0.project(...F0.toXY(e[0], e[1])).s, e[2] / EX]; };
      holes.push({ h, s: pr.s, d: pr.d, side: pr.side, depth, xz });
    });
    // Хагарлын огтлолцол
    const faults = [];
    (await loadFaults()).forEach((path) => {
      for (let i = 0; i < path.length - 1; i++) {
        const [px, py] = F0.toXY(path[i][0], path[i][1]), [qx, qy] = F0.toXY(path[i + 1][0], path[i + 1][1]);
        F0.segs.forEach((g) => {
          const rx = g.b[0] - g.a[0], ry = g.b[1] - g.a[1], sx = qx - px, sy = qy - py, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) return;
          const u = ((px - g.a[0]) * sy - (py - g.a[1]) * sx) / den, v = ((px - g.a[0]) * ry - (py - g.a[1]) * rx) / den;
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) faults.push(g.c0 + u * g.len);
        });
      }
    });
    // Гарш: хаалттай хүрээг дайрсан хэсэг (интервал), нээлттэй шугамтай огтлолцох цэг
    const xings = (Q) => {
      const out = [];
      for (let i = 0; i < Q.length - 1; i++) {
        const [px, py] = Q[i], [qx, qy] = Q[i + 1];
        F0.segs.forEach((g) => {
          const rx = g.b[0] - g.a[0], ry = g.b[1] - g.a[1], sx = qx - px, sy = qy - py, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-9) return;
          const u = ((px - g.a[0]) * sy - (py - g.a[1]) * sx) / den, v = ((px - g.a[0]) * ry - (py - g.a[1]) * rx) / den;
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1) out.push(g.c0 + u * g.len);
        });
      }
      return out;
    };
    const inRing = (Q, x, y) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [xi, yi] = Q[i], [xj, yj] = Q[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    const ocIv = [], ocPt = [];
    (await loadOutcrops()).forEach(({ p, c }) => {
      const Q = p.map((q) => F0.toXY(q[0], q[1]));
      if (!c) { xings(Q).forEach((s) => ocPt.push(s)); return; }
      const cut = [0, ...xings(Q), L].sort((x, y) => x - y);
      for (let k = 0; k < cut.length - 1; k++) {
        const a0 = cut[k], b0 = cut[k + 1]; if (b0 - a0 < 0.3) continue;
        const [mx, my] = F0.at((a0 + b0) / 2); if (inRing(Q, mx, my)) ocIv.push([a0, b0]);
      }
    });
    ocIv.sort((x, y) => x[0] - y[0]);
    const oc = { iv: [], pt: [] };
    ocIv.forEach((q) => { const last = oc.iv[oc.iv.length - 1]; if (last && q[0] <= last[1] + 0.5) last[1] = Math.max(last[1], q[1]); else oc.iv.push(q.slice()); });
    ocPt.sort((x, y) => x - y).forEach((s) => { if (!oc.pt.length || s - oc.pt[oc.pt.length - 1] > 1) oc.pt.push(s); });
    const bends = F0.segs.slice(1).map((g) => g.c0);
    return { P: P.slice(), L, samples, seams, holes, faults: faults.sort((a, b) => a - b), oc, bends, F0 };
  }
  // Ханын дээд ирмэгийн цэгүүд (газрын гадаргын дагуу ≤120 цэг)
  function wallStations(it) {
    if (it.data) {
      const q = it.data.samples.filter((p) => p.z != null), k = Math.max(1, Math.ceil(q.length / 120));
      const out = q.filter((p, i) => i % k === 0 || i === q.length - 1).map((p) => ({ lon: p.lon, lat: p.lat, z: p.z }));
      return out.length >= 2 ? out : null;
    }
    return it.wz && it.wz.length >= 2 ? it.wz : null;
  }
  async function loadWallZ(it) {
    const F = secFrame(it.pts), n = Math.min(120, Math.max(8, Math.ceil(F.L / 40))), pts = [];
    for (let k = 0; k < n; k++) { const [x, y] = F.at(F.L * k / (n - 1)), [lon, lat] = F.toLL(x, y); pts.push({ lon, lat, z: null }); }
    await BASE_EL.load();
    const r = await BASE_EL.queryElevation(new ESRI.Multipoint({ points: pts.map((p) => [p.lon, p.lat]), spatialReference: { wkid: 4326 } }), { returnSampleInfo: false });
    r.geometry.points.forEach((q, k) => { pts[k].z = q[2]; });
    it.wz = pts.filter((p) => p.z != null && isFinite(p.z));
  }
  const wallDepth = () => Math.max(120, ...HOLES.map((h) => Math.max(h.drilled || 0, h.planned || 0)));
  // Бүх харагдах зүсэлтийн босоо хана; идэвхтэй нь тод, бусад нь бүдэг
  function drawSectionWall() {
    if (!MAP || !ESRI) return;
    const { GraphicsLayer, Graphic, Mesh, Polyline } = ESRI;
    if (!SEC.wall) { SEC.wall = new GraphicsLayer({ elevationInfo: { mode: 'absolute-height' } }); MAP.add(SEC.wall); }
    SEC.wall.removeAll();
    const pend = [];
    SEC.list.forEach((it) => {
      const ci = cutCur(), sl = sliceCur();
      if (it.hidden || (ci && it !== ci) || (sl && it !== sl)) return;
      const st = wallStations(it);
      if (!st) { if (!it.data && !it.wz) pend.push(it); return; }
      const act = it === SEC.cur && !SEC.cmp, rgb = hexArr(it.c), n0 = SEC.wall.graphics.length;
      const zb = it.data ? secRange(it.data).zBot : Math.min(...st.map((q) => q.z)) - wallDepth();
      if (it === ci && cutFace(it)) { SEC.wall.graphics.toArray().slice(n0).forEach((g) => { g.attributes = { sec: it.n }; }); return; }
      const pos = [], faces = [];
      st.forEach((q) => { const [X, Y] = merc(q.lon, q.lat); pos.push(X, Y, (q.z + 2) * EX, X, Y, zb * EX); });
      for (let i = 0; i < st.length - 1; i++) { const t0 = 2 * i, b0 = t0 + 1, t1 = t0 + 2, b1 = t0 + 3; faces.push(t0, b0, t1, t1, b0, b1, t0, t1, b0, t1, b1, b0); }
      SEC.wall.add(new Graphic({ geometry: new Mesh({ spatialReference: { wkid: 3857 }, vertexAttributes: { position: new Float64Array(pos) }, components: [{ faces: new Uint32Array(faces), shading: 'flat' }] }),
        symbol: { type: 'mesh-3d', symbolLayers: [{ type: 'fill', material: { color: rgb.concat(act ? 0.22 : 0.12), colorMixMode: 'replace' } }] } }));
      // Хананы гадна хүрээ (доод ирмэг, хоёр үзүүр) — гурвалжны ирмэгийг зурахгүй
      const ring = st.map((q) => [q.lon, q.lat, (q.z + 2) * EX]).concat([[st[st.length - 1].lon, st[st.length - 1].lat, zb * EX], [st[0].lon, st[0].lat, zb * EX], [st[0].lon, st[0].lat, (st[0].z + 2) * EX]]);
      SEC.wall.add(new Graphic({ geometry: new Polyline({ paths: [ring], hasZ: true, spatialReference: { wkid: 4326 } }), symbol: { type: 'line-3d', symbolLayers: [{ type: 'line', size: act ? 2 : 1.2, material: { color: rgb.concat(act ? 0.95 : 0.7) } }] } }));
      if (it.an && it.an.length) anWall(it);
      SEC.wall.graphics.toArray().slice(n0).forEach((g) => { g.attributes = { sec: it.n }; });
    });
    if (pend.length && !SEC.wzBusy) {
      SEC.wzBusy = true;
      (async () => { for (const it of pend) { try { await loadWallZ(it); } catch (e) { console.warn('wall', e); it.wz = []; } } SEC.wzBusy = false; drawSectionWall(); })();
    }
  }
  function secRange(D) {
    const hs = D.holes.filter((o) => o.d <= SEC.buf);
    let zTop = -Infinity, zBot = Infinity;
    D.samples.forEach((q) => { if (q.z != null) { zTop = Math.max(zTop, q.z); zBot = Math.min(zBot, q.z); } });
    hs.forEach((o) => { zTop = Math.max(zTop, o.h.gz); zBot = Math.min(zBot, o.xz(o.depth)[1]); });
    D.seams.forEach((sm) => { if (!SEAM.on || SEAM.ex.has(sm.s)) return; sm.runs.forEach((r) => r.forEach((q) => { zBot = Math.min(zBot, q.bot); })); });
    if (!isFinite(zTop)) { zTop = 0; zBot = -100; }
    if (zTop - zBot < 50) zBot = zTop - 50;
    const pad = (zTop - zBot) * 0.04;
    return { zTop: zTop + pad + 10, zBot: zBot - pad };
  }
  const niceStep = (range, target) => { const raw = range / Math.max(1, target), p = Math.pow(10, Math.floor(Math.log10(raw))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p; return 10 * p; };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const S = (tag, attrs, parent, text) => { const n = document.createElementNS(SVGNS, tag); if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) n.setAttribute(k, attrs[k]); }); if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
  function secColumn() { return LOG_COLS.includes(COLOR_BY) && LOG.state === 'ok' ? COLOR_BY : 'status'; }
  // Зүсэлтийн SVG. opts: { W, availH, exp } — exp=true бол гарчиг, тайлбартай (татаж авах)
  function sectionSvg(opts) {
    const D = SEC.data, W = opts.W, exp = !!opts.exp;
    const showT = opts.title != null ? opts.title : exp, showL = opts.legend != null ? opts.legend : exp;
    const head = showT ? 70 : 0, m = { l: 66, r: 58, t: head + 88, b: 44 };
    const colL = secColumn(), hsL = D.holes.filter((o) => o.d <= SEC.buf);
    const AN = (SEC.cur && SEC.cur.an) || [];
    const ocOn = ocShown() && !!D.oc && (D.oc.iv.length + D.oc.pt.length) > 0;
    const legItems = showL ? D.seams.filter((sm) => SEAM.on && !SEAM.ex.has(sm.s)).map((sm) => [SEAM_COLOR[sm.s] || '#9aa4ad', sm.s]).concat(secLegendItems(colL, hsL), glogLegItems(hsL), [...new Set(AN.map((a) => a.t))].map((k) => [ANNO[k].c, t('an.' + k)]), ocOn ? [['#444441', t('sec.oc')]] : []) : [];
    const legPos = []; { let lx = m.l, row = 0; legItems.forEach(([c, l]) => { const w = 28 + l.length * 6.4; if (lx + w > W - m.r && lx > m.l) { lx = m.l; row++; } legPos.push([lx, row, c, l]); lx += w; }); legPos.rows = legItems.length ? row0(legPos) : 0; }
    const { zTop, zBot } = secRange(D), plotW = Math.max(200, W - m.l - m.r), xs = plotW / D.L;
    let ve = opts.ve || (SEC.ve === 'auto' ? null : +SEC.ve);
    if (!ve) { const fit = Math.max(60, (opts.availH || 300) - m.t - m.b) / ((zTop - zBot) * xs); ve = [50, 40, 25, 20, 15, 10, 8, 5, 4, 3, 2.5, 2, 1.5, 1].find((v) => v <= fit) || 1; }
    const zs = xs * ve, plotH = (zTop - zBot) * zs;
    const legH = showL ? 18 * legPos.rows + 40 : 0, H = Math.ceil(m.t + plotH + m.b + legH);
    const X = (s) => m.l + s * xs, Z = (z) => m.t + (zTop - z) * zs;
    const svg = S('svg', { xmlns: SVGNS, width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'font-family': "Inter, 'Segoe UI', Arial, sans-serif", class: 'secsvg' });
    const snap = [];
    SEC.view = { X, Z, xs, zs, m, zTop, zBot, ve, W, H, it: SEC.cur, D, snap }; SEC.views.set(svg, SEC.view);
    S('rect', { width: W, height: H, fill: '#fff' }, svg);
    const defs = S('defs', null, svg), clipId = 'secClip' + (++SEC.clipN || (SEC.clipN = 1)), clip = S('clipPath', { id: clipId }, defs); S('rect', { x: m.l, y: m.t, width: plotW, height: plotH }, clip);
    // Сүлжээ
    const g0 = S('g', { 'font-size': 11, fill: '#5b6670' }, svg);
    const zStep = niceStep(zTop - zBot, Math.max(3, plotH / 46)), sStep = niceStep(D.L, Math.max(3, plotW / 110));
    // Зүүн тэнхлэг — гүн (0 = зүсэлтийн дагуух газрын гадаргын дундаж өндөр), баруун тэнхлэг — өндөр (д.т.д)
    const gridX = [], gridY = [];
    const zg0 = D.samples.filter((q) => q.z != null), zg = zg0.length ? zg0.reduce((a, q) => a + q.z, 0) / zg0.length : zTop;
    for (let d = 0; zg - d >= zBot; d += zStep) { if (zg - d > zTop) continue; const y = Z(zg - d); gridY.push(y); S('line', { x1: m.l - 4, x2: m.l, y1: y, y2: y, stroke: '#8d99a4' }, g0); S('text', { x: m.l - 7, y: y + 4, 'text-anchor': 'end', fill: '#33404a', 'font-weight': d ? 400 : 700 }, g0, nf0.format(d)); }
    for (let z = Math.ceil(zBot / zStep) * zStep; z <= zTop; z += zStep) { S('line', { x1: m.l + plotW, x2: m.l + plotW + 4, y1: Z(z), y2: Z(z), stroke: '#a9b3bc' }, g0); S('text', { x: m.l + plotW + 7, y: Z(z) + 3.5, 'text-anchor': 'start', 'font-size': 10, fill: '#8a96a1' }, g0, nf0.format(z)); }
    for (let s = 0; s <= D.L + 1e-6; s += sStep) { gridX.push(X(s)); S('text', { x: X(s), y: m.t + plotH + 16, 'text-anchor': 'middle' }, g0, nf0.format(s)); }
    S('text', { x: m.l + plotW / 2, y: m.t + plotH + 34, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#33404a', 'font-weight': 600 }, g0, t('sec.axisX'));
    S('text', { x: 16, y: m.t + plotH / 2, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#33404a', 'font-weight': 600, transform: `rotate(-90 16 ${m.t + plotH / 2})` }, g0, t('sec.axisD'));
    S('text', { x: W - 10, y: m.t + plotH / 2, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#8a96a1', 'font-weight': 600, transform: `rotate(-90 ${W - 10} ${m.t + plotH / 2})` }, g0, t('sec.axisZ'));
    const gp = S('g', { 'clip-path': 'url(#' + clipId + ')' }, svg);
    // Газар доорх хэсэг
    const terr = D.samples.filter((q) => q.z != null);
    S('path', { d: 'M' + terr.map((q) => X(q.s).toFixed(1) + ',' + Z(q.z).toFixed(1)).join('L') + `L${X(D.L)},${m.t + plotH}L${X(0)},${m.t + plotH}Z`, fill: '#f5f0e6' }, gp);
    // Тор: бүдэг саарал, хэвтээ (гүний хуваарь) ба босоо (зайн хуваарь) шугам — газрын дэвсгэрийн дээр, давхарга/цооногийн доор
    const gg = S('g', { stroke: '#8d99a4', 'stroke-opacity': 0.4, 'stroke-width': 0.8, 'shape-rendering': 'crispEdges', 'pointer-events': 'none' }, gp);
    gridY.forEach((y) => { if (y > m.t + 0.5 && y < m.t + plotH - 0.5) S('line', { x1: m.l, x2: m.l + plotW, y1: y, y2: y }, gg); });
    gridX.forEach((x) => { if (x > m.l + 0.5 && x < m.l + plotW - 0.5) S('line', { x1: x, x2: x, y1: m.t, y2: m.t + plotH }, gg); });
    // Нүүрсний давхарга
    const seamsShown = [];
    D.seams.forEach((Sm) => {
      if (!SEAM.on || SEAM.ex.has(Sm.s)) return;
      const col = SEAM_COLOR[Sm.s] || '#9aa4ad'; seamsShown.push(Sm.s);
      Sm.runs.forEach((run) => {
        if (run.length < 2) return;
        const d = 'M' + run.map((q) => X(q.s).toFixed(1) + ',' + Z(q.top).toFixed(1)).join('L') + 'L' + run.slice().reverse().map((q) => X(q.s).toFixed(1) + ',' + Z(q.bot).toFixed(1)).join('L') + 'Z';
        S('path', { d, fill: col, 'fill-opacity': 0.9, stroke: '#1d262d', 'stroke-opacity': 0.45, 'stroke-width': 0.7, 'data-tip': t('sm.tipH', Sm.s) }, gp);
      });
      const big = Sm.runs.reduce((a, r) => (r.length > a.length ? r : a), []);
      if (big.length > 2 && (big[big.length - 1].s - big[0].s) * xs > 34) {
        const q = big[Math.floor(big.length / 2)], yy = (Z(q.top) + Z(q.bot)) / 2;
        S('text', { x: X(q.s), y: yy + 4, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#0c1820', stroke: '#fff', 'stroke-width': 2.4, 'paint-order': 'stroke', 'pointer-events': 'none' }, gp, Sm.s);
      }
    });
    // Хагарал
    D.faults.forEach((s) => {
      let zt = zTop; let best = Infinity; D.samples.forEach((q) => { if (Math.abs(q.s - s) < best && q.z != null) { best = Math.abs(q.s - s); zt = q.z; } });
      S('line', { x1: X(s), x2: X(s), y1: Z(zt), y2: m.t + plotH, stroke: '#e53935', 'stroke-width': 1.6, 'stroke-dasharray': '7 5', 'data-tip': t('sec.fault') }, gp);
      S('text', { x: X(s) + 4, y: Z(zt) + 14, 'font-size': 10.5, fill: '#c62828', 'font-weight': 700 }, gp, t('sec.fault'));
    });
    // Бусад зүсэлттэй огтлолцох цэг
    secCrossings(SEC.cur).forEach((x) => {
      const nm = secNm(x.it);
      S('line', { x1: X(x.s), x2: X(x.s), y1: m.t, y2: m.t + plotH, stroke: x.it.c, 'stroke-width': 1.8, 'stroke-dasharray': '2 3', 'data-tip': t('sec.cross', nm) + ' · ' + nf0.format(x.s) + ' ' + t('u.m') }, gp);
      S('text', { x: X(x.s) + 4, y: m.t + 14, 'font-size': 10.5, 'font-weight': 700, fill: x.it.c, stroke: '#fff', 'stroke-width': 2.6, 'paint-order': 'stroke', 'pointer-events': 'none' }, gp, nm);
    });
    // Цооногууд
    const col = secColumn(), cw = Math.max(5, Math.min(12 * (exp ? 1 : Math.min(2, Math.sqrt(SEC.zoom || 1))), plotW / 90));
    const hs = D.holes.filter((o) => o.d <= SEC.buf).sort((a, b) => a.s - b.s);
    hs.forEach((o) => {
      const h = o.h, Lg = LOG.by.get(h.hole), rows = col !== 'status' && Lg ? Lg[col] : [];
      const g = S('g', { class: 'shole', 'data-hole': h.hole }, gp);
      const top = o.xz(0), bot = o.xz(o.depth || 1);
      snap.push(top, bot);
      S('line', { x1: X(top[0]), y1: Z(top[1]), x2: X(bot[0]), y2: Z(bot[1]), stroke: '#8d99a4', 'stroke-width': 1, 'stroke-dasharray': '3 2' }, g);
      const tip0 = h.hole + ' · ' + t('sec.off', nf0.format(o.d));
      if (rows.length) {
        const reach = reachOf(h);
        rows.forEach((rw) => {
          const a = o.xz(rw.f), b = o.xz(rw.t), x = (X(a[0]) + X(b[0])) / 2, y0 = Z(a[1]), y1 = Z(b[1]);
          snap.push(a, b);
          const below = col !== 'trig' && rw.f >= reach - 1e-6;
          S('rect', { x: (x - cw / 2).toFixed(1), y: y0.toFixed(1), width: cw, height: Math.max(0.6, y1 - y0).toFixed(1), fill: grpColor(col, rw.g), 'fill-opacity': below ? 0.4 : 1,
            'data-tip': tip0 + '\n' + (rw.c || '?') + (col !== 'zone' && lname(rw.g) ? ' — ' + lname(rw.g) : '') + ' · ' + fmt(rw.f) + '–' + fmt(rw.t) + ' ' + t('u.m') }, g);
        });
        S('rect', { x: X(top[0]) - cw / 2, y: Z(top[1]), width: cw, height: Math.max(1, Z(o.xz(rows[rows.length - 1].t)[1]) - Z(top[1])), fill: 'none', stroke: '#1d262d', 'stroke-width': 0.6, 'pointer-events': 'none' }, g);
      } else {
        const d = h.drilled || 0, p = h.planned || 0;
        if (d > 0) { const b2 = o.xz(d); S('line', { x1: X(top[0]), y1: Z(top[1]), x2: X(b2[0]), y2: Z(b2[1]), stroke: ST_COLOR[h.status], 'stroke-width': Math.max(3, cw * 0.6), 'data-tip': tip0 + '\n' + t('st.' + h.status) + ' · ' + fmt(d) + ' ' + t('u.m') }, g); }
        if (p > d) { const a2 = o.xz(d), b2 = o.xz(p); S('line', { x1: X(a2[0]), y1: Z(a2[1]), x2: X(b2[0]), y2: Z(b2[1]), stroke: '#b9c2ca', 'stroke-width': 2.4, 'data-tip': tip0 + '\n' + t('tip.plan') + ' ' + fmt(p, 0) + ' ' + t('u.m') }, g); }
      }
      S('circle', { cx: X(top[0]), cy: Z(top[1]), r: 4, fill: ST_COLOR[h.status], stroke: '#fff', 'stroke-width': 1.4, 'data-tip': tip0 }, g);
    });
    // Каротажийн муруй
    glogDraw(hs, gp, X, Z, cw, plotW);
    // Газрын гадаргын шугам
    S('path', { d: 'M' + terr.map((q) => X(q.s).toFixed(1) + ',' + Z(q.z).toFixed(1)).join('L'), fill: 'none', stroke: '#7a5a2b', 'stroke-width': 1.8, 'data-tip': t('sec.terrain') }, gp);
    // Гарш: газрын шугам дээр нимгэн бараан зураас, гаршийн шугамтай огтлолцох цэгт богино зураас
    if (ocOn) {
      const OC = '#444441', go = S('g', { class: 'soc' }, gp);
      D.oc.iv.forEach(([a0, b0]) => {
        let pts = [[a0, secZAt(D, a0)]].concat(terr.filter((q) => q.s > a0 && q.s < b0).map((q) => [q.s, q.z]), [[b0, secZAt(D, b0)]]).filter((q) => q[1] != null).map(([s, z]) => [X(s), Z(z)]);
        if (pts.length < 2) return;
        if (pts[pts.length - 1][0] - pts[0][0] < 3) { const cx = (pts[0][0] + pts[pts.length - 1][0]) / 2, cy = (pts[0][1] + pts[pts.length - 1][1]) / 2; pts = [[cx - 1.5, cy], [cx + 1.5, cy]]; }
        const pp = pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '), tip = t('sec.oc') + ' · ' + nf0.format(a0) + '–' + nf0.format(b0) + ' ' + t('u.m') + ' (' + nf0.format(b0 - a0) + ' ' + t('u.m') + ')';
        S('polyline', { points: pp, fill: 'none', stroke: OC, 'stroke-width': 3.5 }, go);
        S('polyline', { points: pp, fill: 'none', stroke: 'transparent', 'stroke-width': 10, 'data-tip': tip }, go);
      });
      D.oc.pt.forEach((s) => {
        const z = secZAt(D, s); if (z == null) return;
        const x = X(s), y = Z(z), tip = t('sec.oc') + ' · ' + nf0.format(s) + ' ' + t('u.m');
        S('line', { x1: x, x2: x, y1: y, y2: y + 7, stroke: OC, 'stroke-width': 1.5 }, go);
        S('line', { x1: x, x2: x, y1: y - 3, y2: y + 9, stroke: 'transparent', 'stroke-width': 9, 'data-tip': tip }, go);
      });
    }
    // Геологийн тэмдэглэгээ
    if (AN.length) { const ga = S('g', { class: 'sanno' }, svg); AN.forEach((a) => anDraw(a, gp, ga, X, Z)); }
    // Цооногийн нэр (гадаргаас дээш, босоо)
    const gl = S('g', { 'font-size': 10.5, 'font-weight': 600, fill: '#0c2839' }, svg);
    let lastX = -1e9;
    hs.forEach((o) => {
      const top = o.xz(0), x = X(top[0]), y = Z(top[1]) - 8;
      if (x - lastX < 11) return; lastX = x;
      S('text', { x, y, transform: `rotate(-90 ${x} ${y})`, 'dominant-baseline': 'middle' }, gl, o.h.hole);
    });
    // A, A′ ба нугалаа
    const gt = S('g', { 'font-size': 14, 'font-weight': 800, fill: '#0c2839' }, svg);
    S('text', { x: X(0), y: head + 18, 'text-anchor': 'start' }, gt, curN());
    S('text', { x: X(D.L), y: head + 18, 'text-anchor': 'end' }, gt, curN() + '′');
    D.bends.forEach((s, i) => { S('path', { d: `M${X(s) - 5},${head + 8}L${X(s) + 5},${head + 8}L${X(s)},${head + 16}Z`, fill: '#0c2839' }, gt); S('text', { x: X(s), y: head + 30, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 600 }, gt, String(i + 1)); S('line', { x1: X(s), x2: X(s), y1: m.t, y2: m.t + plotH, stroke: '#c9d2da', 'stroke-dasharray': '2 3' }, svg); });
    S('rect', { x: m.l, y: m.t, width: plotW, height: plotH, fill: 'none', stroke: '#8d99a4' }, svg);
    S('text', { x: m.l + plotW, y: m.t + plotH + 34, 'text-anchor': 'end', 'font-size': 11, fill: '#5b6670' }, svg, t('sec.scale', ve));
    if (showT) {
      S('text', { x: m.l, y: 26, 'font-size': 18, 'font-weight': 800, fill: '#0c2839' }, svg, t('sec.title', curNm()));
      S('text', { x: m.l, y: 48, 'font-size': 12, fill: '#5b6670' }, svg, secMeta() + ' · ' + t('sec.date') + ' ' + localDate() + ' · ' + t('sec.col', t('cb.' + col)));
      S('text', { x: W - m.r, y: 26, 'font-size': 12, 'text-anchor': 'end', fill: '#5b6670' }, svg, 'RegaPro · ' + t('crumb'));
    }
    if (showL) {
      const gy = m.t + plotH + m.b + 8;
      legPos.forEach(([x, row, c, l]) => { S('rect', { x, y: gy + row * 18, width: 14, height: 12, fill: c, stroke: 'rgba(0,0,0,.35)' }, svg); S('text', { x: x + 19, y: gy + row * 18 + 10, 'font-size': 11, fill: '#33404a' }, svg, l); });
      S('text', { x: m.l, y: gy + legPos.rows * 18 + 16, 'font-size': 10.5, fill: '#8a949d' }, svg, t('sec.note'));
    }
    return { svg, seamsShown, holes: hs, col, plotW, W, ve };
  }
  const row0 = (pos) => (pos.length ? pos[pos.length - 1][1] + 1 : 0);
  function secLegendItems(col, hs) {
    if (col === 'status') return [...new Set(hs.map((o) => o.h.status))].map((k) => [ST_COLOR[k], t('st.' + k)]);
    const m = new Map();
    hs.forEach((o) => { const Lg = LOG.by.get(o.h.hole); (Lg ? Lg[col] : []).forEach((r) => m.set(r.g, (m.get(r.g) || 0) + r.t - r.f)); });
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g]) => [grpColor(col, g), (col === 'zone' ? grpName(col, g) : g + (lname(g) ? ' ' + lname(g) : ''))]);
  }
  function secMeta() {
    const D = SEC.data; if (!D) return '';
    return t('sec.meta', fmtLen(D.L), D.holes.filter((o) => o.d <= SEC.buf).length, SEC.buf);
  }
  function openSectionPanel() {
    const p = $('secPanel'); p.hidden = false; setTab('sec');
    $('view').parentNode.classList.add('has-sec'); $('view').parentNode.style.setProperty('--sech', Math.round(SEC.h * 100) + '%');
    $('secBuf').value = String(SEC.buf); $('secVe').value = String(SEC.ve);
    renderSecDock(); spDock();
  }
  // Зүсэлтийн самбарын тохиргоо, тайлбарыг зүүн самбарын «Зүсэлт» таб руу босоогоор шилжүүлнэ (зураг илүү өндөр болно).
  // Самбар хураасан, бүтэн дэлгэц, нарийн дэлгэц, хэвтээ зүсэлтийн үед самбартаа буцна.
  const SPD = { items: null };
  function spDock() {
    const p = $('secPanel'), box = $('secSide'), ctl = $('secSideCtl'), leg = $('secLeg'), head = p && p.querySelector('.sp-head .sp-ctl');
    if (!p || !box || !ctl || !leg || !head) return;
    if (!SPD.items) SPD.items = [...head.children].filter((n) => n.id !== 'hzCtl' && n.id !== 'secClose');
    const on = !p.hidden && !p.hasAttribute('data-hz') && !SIDE_MIN && !fsOn() && window.matchMedia('(min-width: 901px)').matches;
    box.hidden = !on;
    const v = document.querySelector('.v3'); if (v) v.classList.toggle('sp-dock', on);
    if (on && SPD.items[0].parentNode !== ctl) {
      const arr = SPD.items.slice(), i = arr.findIndex((n) => n.id === 'secSlice'), j = arr.findIndex((n) => n.id === 'secCutFlip');
      if (i > j && j >= 0) arr.splice(j, 0, arr.splice(i, 1)[0]);   // «Тайрах | Зүсмэл» нэг мөрөнд
      arr.forEach((n) => ctl.appendChild(n));
      $('secSideLeg').appendChild(leg);
    } else if (!on && SPD.items[0].parentNode !== head) {
      const ref = $('hzCtl'); SPD.items.forEach((n) => head.insertBefore(n, ref));
      p.insertBefore(leg, $('secBody'));
    }
  }
  // Самбарыг хаана (зүсэлтүүд жагсаалтад үлдэнэ)
  // ── Хэвтээ зүсэлт: тогтмол өндөр (д.т.д) эсвэл гадаргаас тогтмол гүнд бүх цооногийг огтолж, план зураг гаргана ──
  const HZ = Object.assign({ on: false, mode: 'E', lev: null, th: 10, layer: null, layerR: null, prof: new Map(), profEX: null, t3: 0, last: null }, (() => { const o = store.get('hz', null) || {}; return { mode: o.mode === 'D' ? 'D' : 'E', lev: isFinite(+o.lev) && o.lev !== null ? +o.lev : null, th: [5, 10, 25].includes(+o.th) ? +o.th : 10 }; })());
  const hzSave = () => store.set('hz', { mode: HZ.mode, lev: HZ.lev, th: HZ.th });
  // Цооногийн гүн → (lon, lat, өндөр) профайл, 2 м алхамтай (босоо өсгөлт солигдох хүртэл хадгална)
  function hzProf(h) {
    if (HZ.profEX !== EX) { HZ.prof.clear(); HZ.profEX = EX; }
    let P = HZ.prof.get(h.hole); if (P) return P;
    const R = reachOf(h), d = [], z = [], ll = [];
    for (let s = 0; ; s = Math.min(R, s + 2)) { const e = endPoint(h, s); d.push(s); z.push(e[2] / EX); ll.push([e[0], e[1]]); if (s >= R) break; }
    P = { R, d, z, ll }; HZ.prof.set(h.hole, P); return P;
  }
  // Өндөр zt-г анх хүрэх гүн (цооногийн дагуу); хүрэхгүй бол null
  function hzDepthAt(P, zt) {
    if (!P.R || zt > P.z[0] || zt < P.z[P.z.length - 1]) return null;
    for (let i = 1; i < P.z.length; i++) if (P.z[i] <= zt) { const a = P.z[i - 1], b = P.z[i], u = a === b ? 0 : (a - zt) / (a - b); return { d: P.d[i - 1] + u * (P.d[i] - P.d[i - 1]), ll: [P.ll[i - 1][0] + u * (P.ll[i][0] - P.ll[i - 1][0]), P.ll[i - 1][1] + u * (P.ll[i][1] - P.ll[i - 1][1])] }; }
    return null;
  }
  const hzZt = (gz) => (HZ.mode === 'E' ? HZ.lev : gz - HZ.lev);
  function hzRange() {
    const hs = HOLES.filter((h) => h.lon != null && h.gz != null);
    if (!hs.length) return [0, 100];
    if (HZ.mode === 'D') return [0, Math.max(50, Math.ceil(Math.max(...hs.map((h) => reachOf(h))) / 10) * 10)];
    const top = Math.max(...hs.map((h) => h.gz)), bot = Math.min(...hs.map((h) => { const P = hzProf(h); return P.z[P.z.length - 1]; }));
    return [Math.floor(bot / 10) * 10, Math.ceil(top / 10) * 10];
  }
  // Цооног бүрийн огтлол: { h, st: 'cut' | 'nr' | 'above', d, ll, g (давамгай бүлэг), g2 }
  function hzCompute() {
    const col = secColumn(), out = new Set(clipOut()), res = [];
    visibleHoles().forEach((h) => {
      if (h.lon == null || h.gz == null || out.has(h.hole)) return;
      const zt = hzZt(h.gz), P = hzProf(h);
      if (zt > h.gz + 0.01) { res.push({ h, st: 'above' }); return; }
      const c = hzDepthAt(P, zt);
      if (!c) { res.push({ h, st: 'nr', ll: [h.lon, h.lat], R: P.R }); return; }
      const a = hzDepthAt(P, Math.min(zt + HZ.th, P.z[0])), b = hzDepthAt(P, zt - HZ.th);
      const d1 = a ? a.d : 0, d2 = b ? b.d : P.R;
      let g = null, g2 = null;
      if (col !== 'status') {
        const Lg = LOG.by.get(h.hole), m = new Map();
        (Lg ? Lg[col] : []).forEach((r) => { const ov = Math.min(r.t, d2) - Math.max(r.f, d1); if (ov > 0) m.set(r.g, (m.get(r.g) || 0) + ov); });
        const ord = [...m.entries()].sort((x, y) => y[1] - x[1]), ci = ord.findIndex(([k]) => /^CO/i.test(k));   // нимгэн нүүрс алгасагдахгүй: нүүрс байвал түүнийг гол өнгө болгоно
        if (ci > 0) ord.unshift(ord.splice(ci, 1)[0]);
        g = ord.length ? ord[0][0] : null; g2 = ord.length > 1 ? ord[1][0] : null;
      }
      res.push({ h, st: 'cut', d: c.d, ll: c.ll, g, g2, col });
    });
    return res;
  }
  const hzColor = (o) => (o.col && o.col !== 'status' ? (o.g ? grpColor(o.col, o.g) : '#e3e7eb') : ST_COLOR[o.h.status] || ST_COLOR.other);
  const hzGrpName = (col, g) => (col === 'zone' ? grpName(col, g) : g + (lname(g) ? ' ' + lname(g) : ''));
  // Нүүрсний давхаргын загварыг огтлох: гурвалжин бүрийг top ≥ zt−th ба bot ≤ zt+th нөхцлөөр тайрна (шугаман тул яг)
  function hzSeamPolys(proj) {
    if (SEAM.state !== 'ok' || !SEAM.on || !SEAM.models) return [];
    const out = [];
    const clip = (poly, k) => { const r = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], fp = p[k], fq = q[k]; if (fp >= 0) r.push(p); if ((fp >= 0) !== (fq >= 0)) { const u = fp / (fp - fq); r.push(p.map((v, j) => v + u * (q[j] - v))); } } return r; };
    SEAM.models.forEach((M) => {
      if (SEAM.ex.has(M.s)) return;
      const V = M.pts.map((p) => { const g = (BYH.get(p.hole) || {}).gz, zt = HZ.mode === 'E' ? HZ.lev : (g != null ? g : p.top) - HZ.lev, xy = proj(p.lon, p.lat); return [xy[0], xy[1], p.top - (zt - HZ.th), (zt + HZ.th) - p.bot]; });
      M.tris.forEach((tr) => { let poly = tr.map((i) => V[i]); poly = clip(poly, 2); if (poly.length < 3) return; poly = clip(poly, 3); if (poly.length >= 3) out.push({ s: M.s, poly }); });
    });
    return out;
  }
  async function hzOpen() {
    if (SEC.drawing) toggleSection(false);
    if (SEC.cut.on) setCut(false);
    if (SEC.slice.on) setSlice(false);
    secCursorOff(); SEC.an.on = false; SEC.an.dr = null; updAnBar();
    SEC.tok++; SEC.cur = null; SEC.data = null; SEC.cmp = false;
    HZ.on = true;
    const [lo, hi] = hzRange(); if (HZ.lev == null || HZ.lev < lo || HZ.lev > hi) HZ.lev = HZ.mode === 'E' ? Math.round((lo + hi) / 20) * 10 : 100;
    openSectionPanel(); $('secPanel').setAttribute('data-hz', ''); $('hzCtl').hidden = false; spDock();
    drawSectionLine(); drawSectionWall(); renderSecList(); renderSecTabs();
    hzUpdCtl(); renderHz(); hzDraw3D();
    if (!SEC.faults) loadFaults().then(() => { if (HZ.on) renderHz(); });
    if (!SEC.areaR) secAreaRings().then(() => { if (HZ.on) renderHz(); });
  }
  function hzOff() {
    if (!HZ.on) return;
    HZ.on = false; $('secPanel').removeAttribute('data-hz'); $('hzCtl').hidden = true; spDock();
    if (HZ.layer) HZ.layer.removeAll(); if (HZ.layerR) HZ.layerR.removeAll();
  }
  function hzUpdCtl() {
    const [lo, hi] = hzRange(), r = $('hzZ');
    $('hzE').setAttribute('aria-pressed', String(HZ.mode === 'E')); $('hzD').setAttribute('aria-pressed', String(HZ.mode === 'D'));
    // Өндрийн горимд гулсуурын баруун тал = дээш; гүний горимд баруун тал = гүн рүү
    r.min = String(lo); r.max = String(hi); r.step = '5'; r.value = String(HZ.lev);
    $('hzV').textContent = t(HZ.mode === 'E' ? 'hz.lvE' : 'hz.lvD', nf0.format(HZ.lev));
    $('hzTh').value = String(HZ.th);
    $('hzUp').title = t('hz.up'); $('hzDn').title = t('hz.dn');
  }
  function hzSet(lev, now) {
    const [lo, hi] = hzRange(); HZ.lev = Math.max(lo, Math.min(hi, Math.round(lev / 5) * 5)); hzSave();
    hzUpdCtl(); renderHz();
    clearTimeout(HZ.t3); HZ.t3 = setTimeout(hzDraw3D, now ? 0 : 150);
  }
  function renderHz() {
    if (!HZ.on) return;
    const body = $('secBody'), lg = $('secLeg');
    const R = hzCompute(), cut = R.filter((o) => o.st === 'cut'), nr = R.filter((o) => o.st === 'nr');
    HZ.last = R;
    $('secTtl').textContent = t('hz.title', t(HZ.mode === 'E' ? 'hz.lvE' : 'hz.lvD', nf0.format(HZ.lev)));
    $('secMeta').textContent = t('hz.meta', cut.length, nr.length) + ' · ±' + HZ.th + ' ' + t('u.m');
    // Тайлбарыг эхэлж бөглөнө — дараа нь зургийн талбайг хэмжинэ (самбараас томрохгүй)
    lg.innerHTML = '';
    const it = (c, l, cls) => { const s = el('span', null, lg); el('i', cls ? { class: cls } : { style: 'background:' + c }, s); s.appendChild(document.createTextNode(l)); };
    const col = secColumn();
    if (col === 'status') [...new Set(cut.map((o) => o.h.status))].forEach((k2) => it(ST_COLOR[k2], t('st.' + k2)));
    else { const mm = new Map(); cut.forEach((o) => { if (o.g) mm.set(o.g, (mm.get(o.g) || 0) + 1); }); [...mm.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([g]) => it(grpColor(col, g), hzGrpName(col, g))); }
    const proj = (lon, lat) => { const u = toUtm(lat, lon); return [u.e, u.n]; };
    const polys = hzSeamPolys(proj), seamsShown = [...new Set(polys.map((p) => p.s))].sort((a, b) => SEAM_ORDER.indexOf(a) - SEAM_ORDER.indexOf(b));
    if (seamsShown.length) { el('span', { class: 'sep' }, lg); seamsShown.forEach((s) => it(SEAM_COLOR[s], s)); }
    el('span', { class: 'sep' }, lg);
    if (nr.length) { const s = el('span', null, lg); el('i', { style: 'background:#fff;border:1px dashed #9aa4ad;border-radius:50%' }, s); s.appendChild(document.createTextNode(t('hz.nr'))); }
    if ((SEC.faults || []).length) it(null, t('hz.flt'), 'flt');
    body.innerHTML = '';
    const W = Math.max(320, body.clientWidth), Hh = Math.max(220, body.clientHeight);
    const all = R.map((o) => o.ll || [o.h.lon, o.h.lat]);
    if (!all.length) { el('div', { class: 'lgmsg sp-wait' }, body, t('hz.none')); return; }
    // План UTM координатаар (торын шугам дээр зүүн/хойд координат бичнэ)
    const XY = all.map((p) => proj(p[0], p[1])), pad = 200;
    const x0 = Math.min(...XY.map((q) => q[0])) - pad, x1 = Math.max(...XY.map((q) => q[0])) + pad, y0 = Math.min(...XY.map((q) => q[1])) - pad, y1 = Math.max(...XY.map((q) => q[1])) + pad;
    const mL = 16, mB = 18, k = Math.min((W - mL - 16) / (x1 - x0), (Hh - mB - 12) / (y1 - y0)), ox = mL + (W - mL - 16 - (x1 - x0) * k) / 2, oy = mB + (Hh - mB - 12 - (y1 - y0) * k) / 2;
    const X = (x) => ox + (x - x0) * k, Y = (y) => Hh - oy - (y - y0) * k;
    const svg = S('svg', { xmlns: SVGNS, width: W, height: Hh, viewBox: `0 0 ${W} ${Hh}`, 'font-family': "Inter, 'Segoe UI', Arial, sans-serif", class: 'hzsvg' }, body);
    S('rect', { width: W, height: Hh, fill: '#fbfaf6' }, svg);
    const g0 = S('g', null, svg);
    const gs = [100, 250, 500, 1000, 2000, 5000].find((v) => v * k >= 80) || 5000, gg = S('g', { stroke: '#8d99a4', 'stroke-opacity': 0.25, 'stroke-width': 0.8 }, g0), gt = S('g', { 'font-size': 9.5, fill: '#8a96a1' }, svg);
    for (let x = Math.ceil((x0 - 2 * pad) / gs) * gs; X(x) < W; x += gs) { if (X(x) < 0) continue; S('line', { x1: X(x), x2: X(x), y1: 0, y2: Hh }, gg); S('text', { x: X(x) + 3, y: Hh - 5 }, gt, nf0.format(x)); }
    for (let y = Math.ceil((y0 - 2 * pad) / gs) * gs; Y(y) > 0; y += gs) { if (Y(y) > Hh) continue; S('line', { x1: 0, x2: W, y1: Y(y), y2: Y(y) }, gg); S('text', { x: 3, y: Y(y) - 3 }, gt, nf0.format(y)); }
    const path = (P, close) => P.map((p, i) => { const q = proj(p[0], p[1]); return (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1); }).join('') + (close ? 'Z' : '');
    (SEC.areaR || []).forEach((r) => S('path', { d: path(r, true), fill: 'none', stroke: '#d4b45a', 'stroke-width': 1.6 }, g0));
    polys.forEach(({ s, poly }) => S('path', { d: poly.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('') + 'Z', fill: SEAM_COLOR[s] || '#9aa4ad', 'fill-opacity': 0.55, stroke: SEAM_COLOR[s] || '#9aa4ad', 'stroke-width': 0.4, 'stroke-opacity': 0.6 }, g0));
    (SEC.faults || []).forEach((p) => S('path', { d: path(p, false), fill: 'none', stroke: '#e53935', 'stroke-width': 1.4, 'stroke-dasharray': '7 5', 'stroke-opacity': 0.8 }, g0));
    const gh = S('g', null, svg), gl = S('g', { 'pointer-events': 'none' }, svg);
    nr.forEach((o) => { const q = proj(o.ll[0], o.ll[1]), c = S('circle', { cx: X(q[0]), cy: Y(q[1]), r: 3.5, fill: '#fff', stroke: '#aab4bd', 'stroke-width': 1, 'stroke-dasharray': '2 1.5', class: 'shole', 'data-hole': o.h.hole }, gh); S('title', null, c, o.h.hole + ' · ' + t('hz.nr') + (o.R ? ' (' + nf0.format(o.R) + ' ' + t('u.m') + ')' : '')); });
    // Нэр давхцахгүй байрлуулах: баруун, зүүн, дээр, доор — аль чөлөөтэйг нь сонгоно
    const boxes = [], pts = cut.map((o) => { const q = proj(o.ll[0], o.ll[1]); return [X(q[0]), Y(q[1])]; });
    const hit = (b) => boxes.some((a) => b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y) || pts.some(([px, py]) => px > b.x - 7 && px < b.x + b.w + 7 && py > b.y - 7 && py < b.y + b.h + 7) || b.x < 0 || b.x + b.w > W || b.y < 0 || b.y + b.h > Hh;
    cut.forEach((o, i) => {
      const [x, y] = pts[i];
      if (o.g2) S('circle', { cx: x, cy: y, r: 8.5, fill: grpColor(o.col, o.g2), stroke: '#33404a', 'stroke-width': 0.8 }, gh);
      const c = S('circle', { cx: x, cy: y, r: 6.5, fill: hzColor(o), stroke: '#33404a', 'stroke-width': 1, class: 'shole', 'data-hole': o.h.hole }, gh);
      S('title', null, c, o.h.hole + ' · ' + t('hz.dep', nf0.format(o.d)) + (o.g ? ' · ' + hzGrpName(o.col, o.g) + (o.g2 ? ', ' + hzGrpName(o.col, o.g2) : '') : ''));
      const w = Math.max(o.h.hole.length * 6.3, 40), h = 24;
      const cand = [[x + 11, y - 13], [x - 11 - w, y - 13], [x - w / 2, y - 12 - h], [x - w / 2, y + 12], [x + 11, y - 26], [x + 11, y], [x - 11 - w, y - 26], [x - 11 - w, y]].map(([bx, by]) => ({ x: bx, y: by, w, h }));
      const b = cand.find((q) => !hit(q)); if (!b) return;   // багтах газаргүй бол нэрийг нуух (цэг, tooltip үлдэнэ)
      boxes.push(b);
      S('text', { x: b.x, y: b.y + 10, 'font-size': 10.5, 'font-weight': 600, fill: '#0c2839', stroke: '#fbfaf6', 'stroke-width': 2.4, 'paint-order': 'stroke' }, gl, o.h.hole);
      S('text', { x: b.x, y: b.y + 22, 'font-size': 9.5, fill: '#5b6670', stroke: '#fbfaf6', 'stroke-width': 2.4, 'paint-order': 'stroke' }, gl, nf0.format(o.d) + ' ' + t('u.m'));
    });
    gh.addEventListener('click', (e) => { const n = e.target.closest('[data-hole]'); if (n) select(n.getAttribute('data-hole'), true); });
    const sb = [50, 100, 250, 500, 1000, 2000, 5000].find((v) => v * k >= 60) || 5000, sx = W - sb * k - 60, sy = Hh - 28;
    S('rect', { x: sx - 8, y: sy - 12, width: sb * k + 58, height: 20, fill: '#fff', 'fill-opacity': 0.85, rx: 4 }, svg);
    S('line', { x1: sx, x2: sx + sb * k, y1: sy, y2: sy, stroke: '#33404a', 'stroke-width': 2 }, svg);
    S('text', { x: sx + sb * k + 5, y: sy + 4, 'font-size': 10.5, fill: '#33404a' }, svg, nf0.format(sb) + ' ' + t('u.m'));
    const na = S('g', { transform: `translate(${W - 24},26)` }, svg); S('path', { d: 'M0,-14L6,6L0,2L-6,6Z', fill: '#33404a' }, na); S('text', { x: 0, y: 18, 'text-anchor': 'middle', 'font-size': 10.5, 'font-weight': 700, fill: '#33404a' }, na, t('hz.n'));
    S('text', { x: W - 24, y: 58, 'text-anchor': 'middle', 'font-size': 9, fill: '#8a96a1' }, svg, 'UTM ' + toUtm(all[0][1], all[0][0]).zone + 'N');
  }
  function hzDraw3D() {
    if (!MAP || !HZ.on) return;
    const { GraphicsLayer, Graphic, Polygon, Point } = ESRI, sr = { wkid: 4326 };
    if (!HZ.layer) { HZ.layer = new GraphicsLayer({ elevationInfo: { mode: 'absolute-height' }, listMode: 'hide' }); HZ.layerR = new GraphicsLayer({ elevationInfo: { mode: 'relative-to-ground', offset: 0 }, listMode: 'hide' }); MAP.addMany([HZ.layer, HZ.layerR]); }
    HZ.layer.removeAll(); HZ.layerR.removeAll();
    const R = HZ.last || hzCompute(), pts = R.map((o) => o.ll || [o.h.lon, o.h.lat]); if (!pts.length) return;
    const F = secFrame([[pts[0][0], pts[0][1]], [pts[0][0] + 1e-4, pts[0][1]]]), XY = pts.map((p) => F.toXY(p[0], p[1])), pad = 300;
    const x0 = Math.min(...XY.map((q) => q[0])) - pad, x1 = Math.max(...XY.map((q) => q[0])) + pad, y0 = Math.min(...XY.map((q) => q[1])) - pad, y1 = Math.max(...XY.map((q) => q[1])) + pad;
    const fill = { type: 'polygon-3d', symbolLayers: [{ type: 'fill', material: { color: [255, 140, 26, 0.22] }, outline: { color: [255, 140, 26, 0.9], size: 1.5 } }] };
    if (HZ.mode === 'E') {
      const z = HZ.lev * EX, ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => F.toLL(x, y).concat(z)).reverse();
      HZ.layer.add(new Graphic({ geometry: new Polygon({ rings: [ring], hasZ: true, spatialReference: sr }), symbol: fill }));
    } else {   // гадаргыг дагасан хавтгай: жижиг нүднүүдээр
      HZ.layerR.elevationInfo = { mode: 'relative-to-ground', offset: -HZ.lev * EX };
      const n = 24, dx = (x1 - x0) / n, dy = (y1 - y0) / n, rings = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = x0 + i * dx, b = y0 + j * dy; rings.push([[a, b], [a, b + dy], [a + dx, b + dy], [a + dx, b], [a, b]].map(([x, y]) => F.toLL(x, y))); }
      HZ.layerR.add(new Graphic({ geometry: new Polygon({ rings, spatialReference: sr }), symbol: { type: 'polygon-3d', symbolLayers: [{ type: 'fill', material: { color: [255, 140, 26, 0.22] } }] } }));
    }
    R.filter((o) => o.st === 'cut').forEach((o) => {
      HZ.layer.add(new Graphic({ geometry: new Point({ x: o.ll[0], y: o.ll[1], z: hzZt(o.h.gz) * EX, spatialReference: sr }),
        symbol: { type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 12, material: { color: hexRgb(hzColor(o)) }, outline: { color: [255, 255, 255], size: 1.5 } }] } }));
    });
  }
  function hzPng() {
    const svg = document.querySelector('#secBody svg.hzsvg'); if (!svg) return;
    const W = +svg.getAttribute('width'), Hh = +svg.getAttribute('height'), img = new Image(), sc = 2;
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = W * sc; c.height = Hh * sc; const x = c.getContext('2d'); x.scale(sc, sc); x.drawImage(img, 0, 0);
      c.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'hevtee_' + HZ.mode + '_' + HZ.lev + 'm.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }
  function secMenu(close) {
    let m = $('secMenu');
    if (m || close) { if (m) m.remove(); $('btnSec').setAttribute('aria-expanded', 'false'); return; }
    m = el('div', { class: 'secmenu', id: 'secMenu', role: 'menu' }, $('btnSec').parentNode);
    const b = $('btnSec'); m.style.left = b.offsetLeft + 'px'; m.style.top = (b.offsetTop + b.offsetHeight + 6) + 'px';
    const item = (ic, k, tip, fn, on) => { const x = el('button', { type: 'button', role: 'menuitem', 'aria-pressed': String(!!on) }, m); el('span', { class: 'ic' }, x, ic); const tx = el('span', null, x); el('b', null, tx, t(k)); el('small', null, tx, t(tip)); x.addEventListener('click', (e) => { e.stopPropagation(); secMenu(true); fn(); }); };
    item('│', 'sm.v', 'sm.vt', () => { if (HZ.on) closeSectionPanel(); toggleSection(true); }, false);
    item('▭', 'sm.h', 'sm.ht', () => hzOpen(), HZ.on);
    b.setAttribute('aria-expanded', 'true');
    setTimeout(() => { const off = (e) => { if (!m.contains(e.target)) { secMenu(true); document.removeEventListener('click', off, true); document.removeEventListener('keydown', esc, true); } }, esc = (e) => { if (e.key === 'Escape') { secMenu(true); document.removeEventListener('click', off, true); document.removeEventListener('keydown', esc, true); } }; document.addEventListener('click', off, true); document.addEventListener('keydown', esc, true); }, 0);
  }
  function wireHz() {
    $('hzE').addEventListener('click', () => { if (HZ.mode === 'E') return; HZ.mode = 'E'; const [lo, hi] = hzRange(); HZ.lev = Math.round((lo + hi) / 20) * 10; hzSet(HZ.lev, true); });
    $('hzD').addEventListener('click', () => { if (HZ.mode === 'D') return; HZ.mode = 'D'; HZ.lev = 100; hzSet(HZ.lev, true); });
    $('hzZ').addEventListener('input', (e) => hzSet(+e.target.value));
    $('hzUp').addEventListener('click', () => hzSet(HZ.lev + (HZ.mode === 'E' ? 10 : -10), true));
    $('hzDn').addEventListener('click', () => hzSet(HZ.lev + (HZ.mode === 'E' ? -10 : 10), true));
    $('hzTh').addEventListener('change', (e) => { HZ.th = +e.target.value; hzSave(); hzUpdCtl(); renderHz(); });
    $('hzPng').addEventListener('click', hzPng);
  }
  function closeSectionPanel() {
    hzOff();
    if (SEC.cut.on) setCut(false);
    if (SEC.slice.on) setSlice(false);
    secCursorOff(); SEC.an.on = false; SEC.an.dr = null; updAnBar();
    $('secPanel').hidden = true; $('view').parentNode.classList.remove('has-sec'); spDock(); SEC.zoom = 1; szUpd();
    SEC.tok++; SEC.cur = null; SEC.data = null; SEC.cmp = false;
    drawSectionLine(); drawSectionWall(); renderSecList(); renderSecTabs();
  }
  function renderSection() {
    if (HZ.on) { renderHz(); return; }
    if (SEC.cmp) { renderCompare(); return; }
    const D = SEC.data, body = $('secBody'); if (!D || !body) return;
    secCursorOff();
    $('secTtl').textContent = t('sec.title', curNm()); $('secMeta').textContent = secMeta();
    const st0 = body.scrollTop, sl0 = body.scrollLeft, zf = SEC.zoom || 1; body.innerHTML = '';
    const r = sectionSvg({ W: Math.round(Math.max(320, body.clientWidth - 2) * zf), availH: (body.clientHeight - 4) * zf });
    body.appendChild(r.svg); body.scrollTop = st0; body.scrollLeft = sl0; szUpd();
    const lg = $('secLeg'); lg.innerHTML = '';
    if (!r.holes.length) el('span', { class: 'warn' }, lg, t('sec.noHoles'));
    r.seamsShown.forEach((s) => { const c = el('span', null, lg); el('i', { style: 'background:' + SEAM_COLOR[s] }, c); c.appendChild(document.createTextNode(s)); });
    if (r.seamsShown.length) el('span', { class: 'sep' }, lg);
    el('span', { class: 'cap' }, lg, t('sec.col', t('cb.' + r.col)));
    secLegendItems(r.col, r.holes).forEach(([c, l]) => { const x = el('span', null, lg); el('i', { style: 'background:' + c }, x); x.appendChild(document.createTextNode(l)); });
    glogLeg(lg, r.holes);
    if (D.faults.length) { const x = el('span', null, lg); el('i', { class: 'flt' }, x); x.appendChild(document.createTextNode(t('sec.fault'))); }
    if (ocShown() && D.oc && D.oc.iv.length + D.oc.pt.length) { const x = el('span', null, lg); el('i', { class: 'oc' }, x); x.appendChild(document.createTextNode(t('sec.oc'))); }
    [...new Set(((SEC.cur && SEC.cur.an) || []).map((a) => a.t))].forEach((k) => { const x = el('span', null, lg); el('i', { class: 'an', style: 'border-top-color:' + ANNO[k].c + ';border-top-style:' + (ANNO[k].d ? 'dashed' : 'solid') }, x); x.appendChild(document.createTextNode(t('an.' + k))); });
    updAnBar(); cutSync();
    secCrossings(SEC.cur).forEach((c) => { const x = el('span', null, lg); el('i', { class: 'xs', style: 'border-color:' + c.it.c }, x); x.appendChild(document.createTextNode(t('sec.cross', secNm(c.it)))); });
  }
  SEC.glog = { on: new Set((Array.isArray(store.get('glog', null)) ? store.get('glog', null) : ['gamma', 'den']).filter((k) => GLOG.some((G) => G.k === k))), mode: store.get('glogMode', 'one') === 'sep' ? 'sep' : 'one' };
  /* ---- Каротажийн муруй: зүсэлт, тайлбар, хулганы утга ---- */
  const glOn = () => (GEO3.state === 'ok' ? GLOG.filter((G) => SEC.glog.on.has(G.k)) : []);
  function glSeries(cv, G) { for (const f of G.f) { const a = cv[f]; if (a && a.some((v) => isFinite(v))) return a; } return null; }
  function glFrac(G, v) {
    const f = G.log ? (Math.log10(Math.max(v, G.min)) - Math.log10(G.min)) / (Math.log10(G.max) - Math.log10(G.min)) : (v - G.min) / (G.max - G.min);
    return Math.max(0, Math.min(1, f));
  }
  const glRange = (G) => nf0.format(G.min) + '–' + nf0.format(G.max) + ' ' + t('gl.u' + G.k);
  const glHas = (hs) => hs.some((o) => { const g = GEO3.by.get(o.h.hole); return g && g.cv; });
  function glogLegItems(hs) { return glHas(hs) ? glOn().map((G) => [G.c, t('gl.' + G.k) + ' ' + glRange(G)]) : []; }
  function glogLeg(lg, hs) {
    glogLegItems(hs).forEach(([c, l], i) => { const G = glOn()[i], x = el('span', null, lg); el('i', { class: 'an', style: 'border-top-color:' + c + ';border-top-style:' + (G.d ? 'dashed' : 'solid') }, x); x.appendChild(document.createTextNode(l)); });
  }
  // Цооног бүрийн баганын баруун талд зам; «Нэг замд» — бүгд давхцана, «Тусдаа» — муруй бүр өөрийн замтай
  function glogDraw(hs, gp, X, Z, cw, plotW) {
    const on = glOn(); if (!on.length) return;
    const one = SEC.glog.mode !== 'sep', tw = one ? Math.max(30, Math.min(64, plotW / 22)) : Math.max(14, Math.min(30, plotW / 60)), gap = 2;
    const map = SEC.view.glog = new Map();
    hs.forEach((o) => {
      const g3 = GEO3.by.get(o.h.hole), cv = g3 && g3.cv; if (!cv || cv.d.length < 2) return;
      const ser = on.map((G) => [G, glSeries(cv, G)]).filter((x) => x[1]); if (!ser.length) return;
      const n = cv.d.length, d0 = cv.d[0], d1 = cv.d[n - 1], nT = one ? 1 : ser.length;
      const g = S('g', { class: 'sglog', 'data-gl': o.h.hole }, gp);
      const base = (d) => { const p = o.xz(d); return [X(p[0]) + cw / 2 + 3, Z(p[1])]; };
      for (let k = 0; k < nT; k++) {
        const xo = k * (tw + gap), L = [], R = [];
        for (let i = 0; i <= 24; i++) { const [bx, y] = base(d0 + (d1 - d0) * i / 24); L.push((bx + xo).toFixed(1) + ',' + y.toFixed(1)); R.unshift((bx + xo + tw).toFixed(1) + ',' + y.toFixed(1)); }
        S('polygon', { points: L.concat(R).join(' '), fill: '#fff', 'fill-opacity': 0.86, stroke: '#b9c4cd', 'stroke-width': 0.6 }, g);
      }
      const pxH = Math.abs(base(d1)[1] - base(d0)[1]), step = Math.max(1, Math.floor(n / Math.max(60, pxH * 1.5)));
      ser.forEach(([G, arr], ti) => {
        const xo = one ? 0 : ti * (tw + gap), segs = []; let cur = null;
        for (let i = 0; i < n; i += step) {
          const v = arr[i]; if (!isFinite(v)) { cur = null; continue; }
          const [bx, y] = base(cv.d[i]); if (!cur) segs.push(cur = []);
          cur.push([bx + xo, bx + xo + 1.5 + glFrac(G, v) * (tw - 3), y]);
        }
        if (!segs.length) return;
        if (G.fill) S('path', { d: segs.map((q) => 'M' + (q[0][0] + 1.5).toFixed(1) + ',' + q[0][2].toFixed(1) + q.map((p) => 'L' + p[1].toFixed(1) + ',' + p[2].toFixed(1)).join('') + 'L' + (q[q.length - 1][0] + 1.5).toFixed(1) + ',' + q[q.length - 1][2].toFixed(1) + 'Z').join(''), fill: G.fill, stroke: 'none' }, g);
        S('path', { d: segs.map((q) => q.map((p, j) => (j ? 'L' : 'M') + p[1].toFixed(1) + ',' + p[2].toFixed(1)).join('')).join(''), fill: 'none', stroke: G.c, 'stroke-width': 1.1, 'stroke-dasharray': G.d || null, 'stroke-linejoin': 'round' }, g);
      });
      map.set(o.h.hole, { o, cv, ser });
    });
  }
  function glogTip(tip, gi, z) {
    const { o, cv, ser } = gi; let lo = cv.d[0], hi = cv.d[cv.d.length - 1];
    for (let k = 0; k < 26; k++) { const mid = (lo + hi) / 2; if (o.xz(mid)[1] > z) lo = mid; else hi = mid; }
    const d = (lo + hi) / 2; let a = 0, b = cv.d.length - 1;
    while (b - a > 1) { const mid = (a + b) >> 1; if (cv.d[mid] < d) a = mid; else b = mid; }
    const i = Math.abs(cv.d[a] - d) <= Math.abs(cv.d[b] - d) ? a : b;
    el('b', null, tip, o.h.hole + ' · ' + fmt(d) + ' ' + t('u.m'));
    ser.forEach(([G, arr]) => { const v = arr[i], r = el('div', null, tip); el('i', { style: 'display:inline-block;width:12px;height:0;border-top:2px ' + (G.d ? 'dashed' : 'solid') + ' ' + G.c + ';margin-right:6px;vertical-align:3px' }, r); r.appendChild(document.createTextNode(t('gl.' + G.k) + ': ' + (isFinite(v) ? v.toFixed(G.dp) : '—') + ' ' + t('gl.u' + G.k))); });
  }
  function renderGlogBox() {
    const box = $('glogBox'); if (!box) return; box.innerHTML = '';
    const has = new Set(); let n = 0;
    GEO3.by.forEach((g) => { if (!g.cv) return; n++; GLOG.forEach((G) => { if (glSeries(g.cv, G)) has.add(G.k); }); });
    GLOG.forEach((G) => {
      const lb = el('label', { class: 'chk' }, box), cb = el('input', { type: 'checkbox' }, lb);
      cb.checked = SEC.glog.on.has(G.k); cb.disabled = GEO3.state === 'ok' && !has.has(G.k);
      el('span', { class: 'ln', style: 'border-color:' + G.c + (G.d ? ';border-top-style:dashed' : '') }, lb);
      el('span', null, lb, t('gl.' + G.k)); el('small', null, lb, t('gl.u' + G.k));
      cb.addEventListener('change', () => { if (cb.checked) SEC.glog.on.add(G.k); else SEC.glog.on.delete(G.k); store.set('glog', [...SEC.glog.on]); glogRedraw(); });
    });
    const seg = el('div', { class: 'seg', role: 'radiogroup', 'aria-label': t('s.glog') }, box);
    ['one', 'sep'].forEach((md) => {
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(SEC.glog.mode === md) }, seg, t('gl.' + md));
      b.addEventListener('click', () => { SEC.glog.mode = md; store.set('glogMode', md); renderGlogBox(); glogRedraw(); });
    });
    el('div', { class: 'gmsg' }, box, GEO3.state === 'ok' ? (n ? t('gl.n', n) : t('gl.none')) : GEO3.state === 'none' || GEO3.state === 'err' ? t('gl.none') : t('gl.load'));
  }
  function glogRedraw() { if (SEC.cmp) renderCompare(); else if (SEC.data) renderSection(); if (cutCur()) drawSectionWall(); }
  function glogReady() { renderGlogBox(); if (SEC.cmp || SEC.data) glogRedraw(); }
  /* ---- Тайрах: идэвхтэй зүсэлтийн шугамаар 3D-г огтолж нэг талыг түр нууна ---- */
  // side: нуух тал (+1 = A→A′ чиглэлийн зүүн, −1 = баруун)
  SEC.cut = { on: false, side: 1, n: null, tex: null, busy: null };
  const cutCur = () => (SEC.cut.on && !SEC.cmp && SEC.cur && !SEC.cur.hidden && SEC.cur.data ? SEC.cur : null);
  /* ---- Зүсмэл: идэвхтэй зүсэлтийн зурвасаас (±buf, A…A′) гадна талыг 3D-д түр нууна ---- */
  SEC.slice = { on: false, n: null, d: null, buf: null };
  const sliceCur = () => (SEC.slice.on && !SEC.cmp && SEC.cur && !SEC.cur.hidden && SEC.cur.data ? SEC.cur : null);
  // Шугамын дагуух зай u (A = 0, A′ = L; үзүүрээс цааш сөрөг / L-ээс их) ба шугамаас тэмдэгтэй зай w
  function sliceUW(F, lon, lat) {
    const [x, y] = F.toXY(lon, lat); let bi = 0, bd = Infinity;
    F.segs.forEach((g, i) => {
      const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], l2 = dx * dx + dy * dy || 1, tt = Math.max(0, Math.min(1, ((x - g.a[0]) * dx + (y - g.a[1]) * dy) / l2));
      const d = Math.hypot(x - g.a[0] - tt * dx, y - g.a[1] - tt * dy); if (d < bd) { bd = d; bi = i; }
    });
    const g = F.segs[bi], dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], len = g.len || 1;
    let tt = ((x - g.a[0]) * dx + (y - g.a[1]) * dy) / (len * len);
    if (bi > 0) tt = Math.max(0, tt); if (bi < F.segs.length - 1) tt = Math.min(1, tt);
    return { u: g.c0 + tt * len, w: (dx * (y - g.a[1]) - dy * (x - g.a[0])) / len };
  }
  // Зурвасын хайрцгийн 4 хавтгай: бүгд ≥ 0 бол дотор (шулуун зүсэлтэд яг хавтгай ирмэг гарна)
  const sliceFns = (F, b) => [(p) => b - sliceUW(F, p.lon, p.lat).w, (p) => b + sliceUW(F, p.lon, p.lat).w, (p) => sliceUW(F, p.lon, p.lat).u, (p) => F.L - sliceUW(F, p.lon, p.lat).u];
  const cutHidden = (F, lon, lat) => { const p = F.project(...F.toXY(lon, lat)); return !!p && p.side === SEC.cut.side && p.d > 0.5; };
  function cutCamSide(F) {
    const c = VIEW && VIEW.camera && VIEW.camera.position; if (!c) return 1;
    const p = F.project(...F.toXY(c.longitude, c.latitude)); return p && p.side ? p.side : 1;
  }
  function cutHoles() {
    const it = cutCur(), sl = sliceCur(); if (!it && !sl) return [];
    const F = it && it.data.F0, FS = sl && sl.data.F0;
    // Зүсмэлд 2D зүсэлттэй ижил дүрэм: шугамаас ≤ buf зайтай цооног үлдэнэ
    return HOLES.filter((h) => h.lon != null && ((F && cutHidden(F, h.lon, h.lat)) || (FS && FS.project(...FS.toXY(h.lon, h.lat)).d > SEC.buf))).map((h) => h.hole);
  }
  // Нүүрсний давхаргын загварыг зүсэлтийн хавтгайгаар огтолно (огтолсон ирмэг дээр хана үүснэ)
  function seamClip(M) {
    const it = cutCur(), sl = sliceCur(), fns = [];
    if (it) { const F = it.data.F0, sg = SEC.cut.side; fns.push((p) => { const q = F.project(...F.toXY(p.lon, p.lat)); return q ? -sg * (q.side || 0) * q.d : 0; }); }
    if (sl) fns.push(...sliceFns(sl.data.F0, SEC.buf));
    if (!fns.length) return { pts: M.pts, tris: M.tris, keep: M.pts };
    let C = { pts: M.pts.slice(), tris: M.tris };
    fns.forEach((fn) => { C = clipHalf(C.pts, C.tris, fn); });
    return { pts: C.pts, tris: C.tris, keep: M.pts.filter((p) => fns.every((fn) => fn(p) >= 0)) };
  }
  // Гурвалжин торыг нэг хавтгайгаар (val ≥ 0 тал үлдэнэ) огтолно
  function clipHalf(pts0, tris0, val) {
    const pts = pts0.slice(), v = pts.map(val), tris = [], cache = new Map();
    const mid = (a, b) => {
      const k = a < b ? a + ',' + b : b + ',' + a; if (cache.has(k)) return cache.get(k);
      const t = v[a] / (v[a] - v[b]), A = pts[a], B = pts[b];
      pts.push({ lon: A.lon + (B.lon - A.lon) * t, lat: A.lat + (B.lat - A.lat) * t, top: A.top + (B.top - A.top) * t, bot: A.bot + (B.bot - A.bot) * t }); v.push(0);
      cache.set(k, pts.length - 1); return pts.length - 1;
    };
    tris0.forEach((tr) => {
      const poly = [];
      for (let i = 0; i < 3; i++) { const a = tr[i], b = tr[(i + 1) % 3]; if (v[a] >= 0) poly.push(a); if ((v[a] >= 0) !== (v[b] >= 0)) poly.push(mid(a, b)); }
      for (let i = 1; i + 1 < poly.length; i++) tris.push([poly[0], poly[i], poly[i + 1]]);
    });
    return { pts, tris };
  }
  const cutKey = (it) => [it.n, EX, SEC.buf, secColumn(), SEAM.on ? [...SEAM.ex].join('.') : 'off', SEAM.models ? SEAM.models.length : 0, JSON.stringify(it.an || []), LANG, it.data.L.toFixed(1), GEO3.state, [...SEC.glog.on].join('.'), SEC.glog.mode, ocShown()].join('|');
  // Зүсэлтийн зургийг (давхарга, литологи, тэмдэглэгээ) хананы бүтэц (texture) болгоно
  function cutTexture(it, key) {
    if (SEC.cut.busy === key) return; SEC.cut.busy = key;
    (async () => {
      try {
        const D = it.data, R = secRange(D), ratio = (R.zTop - R.zBot) * EX / D.L, plotW = Math.max(700, Math.min(3000, 3800 / Math.max(ratio, 1e-3)));
        const keepC = SEC.cur, keepD = SEC.data, keepV = SEC.view; let r, V;
        SEC.cur = it; SEC.data = D;
        try { r = sectionSvg({ W: Math.round(plotW + 96), ve: EX, title: false, legend: false }); V = SEC.view; } finally { SEC.cur = keepC; SEC.data = keepD; SEC.view = keepV; }
        const W = +r.svg.getAttribute('width'), H = +r.svg.getAttribute('height');
        const img = new Image();
        await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(r.svg)); });
        const sc = Math.min(1, 4096 / Math.max(W, H)), cv = document.createElement('canvas');
        cv.width = Math.round(W * sc); cv.height = Math.round(H * sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        SEC.cut.tex = { key, W, H, V, mtex: new ESRI.MeshTexture({ data: cv, wrap: 'clamp' }) };
      } catch (e) { console.warn('cut texture', e); SEC.cut.tex = null; }
      SEC.cut.busy = null;
      if (cutCur()) drawSectionWall();
    })();
  }
  // Тайрсан нүүр: зүсэлтийн зурагтай хана (нуусан тал руу 1.5 м зөрүүлнэ — давхаргын огтлолтой давхцахгүй)
  function cutFace(it) {
    const T = SEC.cut.tex, key = cutKey(it);
    if (!T || T.key !== key) { cutTexture(it, key); return false; }
    const { Graphic, Mesh, MeshMaterial } = ESRI, D = it.data, F = D.F0, V = T.V, sg = SEC.cut.side;
    const q = D.samples.filter((p) => p.z != null), k = Math.max(1, Math.ceil(q.length / 240)), st = q.filter((p, i) => i % k === 0 || i === q.length - 1);
    const off = (s) => {
      let g = F.segs[F.segs.length - 1]; for (const x of F.segs) { if (s <= x.c0 + x.len) { g = x; break; } }
      const L = g.len || 1, nx = -(g.b[1] - g.a[1]) / L, ny = (g.b[0] - g.a[0]) / L, [x, y] = F.at(s);
      return F.toLL(x + nx * sg * 1.5, y + ny * sg * 1.5);
    };
    const pos = [], uv = [], faces = [], zb = V.zBot;
    st.forEach((p) => { const [lon, lat] = off(p.s), [X, Y] = merc(lon, lat), u = V.X(p.s) / T.W; pos.push(X, Y, p.z * EX, X, Y, zb * EX); uv.push(u, V.Z(p.z) / T.H, u, V.Z(zb) / T.H); });
    for (let i = 0; i < st.length - 1; i++) { const t0 = 2 * i; faces.push(t0, t0 + 1, t0 + 2, t0 + 2, t0 + 1, t0 + 3); }
    SEC.wall.add(new Graphic({ geometry: new Mesh({ spatialReference: { wkid: 3857 }, vertexAttributes: { position: new Float64Array(pos), uv: new Float32Array(uv) },
      components: [{ faces: new Uint32Array(faces), shading: 'flat', material: new MeshMaterial({ colorTexture: T.mtex, doubleSided: true }) }] }),
      symbol: { type: 'mesh-3d', symbolLayers: [{ type: 'fill', material: { color: [255, 255, 255, 1] } }] } }));
    return true;
  }
  function cutApply() { applyFilter(); if (SEAM.state === 'ok' && SEAM.models && SEAM.models.length) drawSeams(); drawSectionWall(); sliceDecor(); }
  function groundOpUser() { const g = +($('groundOp') && $('groundOp').value); return isFinite(g) ? g / 100 : 0.55; }
  // Тайрах эсвэл зүсмэл идэвхтэй бол газрыг тунгалаг болгож, изохипсийг нууна (газар доорх зүйл харагдана)
  // Зүсмэлд газрын гадаргыг бүхэлд нь нууна (зурвасын дээд гадаргыг тусад нь зурна), slider нь дээд гадаргын тунгалаг байдлыг тохируулна
  function cutGround() {
    const any = SEC.cut.on || SEC.slice.on;
    if (MAP) MAP.ground.opacity = SEC.slice.on ? 0 : any ? Math.min(groundOpUser(), 0.2) : groundOpUser();
    if (CT.layer) CT.layer.visible = !any && !!SF.ct;
    if (SLC.top) SLC.top.opacity = Math.min(groundOpUser(), 0.4);
    sliceOthers();
  }
  /* ---- Зүсмэл: бусад газрын зургийн зүйлсийг нууж, зурвасын дээд гадарга, хүрээ, зурвас доторх шугамуудыг (хил, хагарал, гарш) харуулна ---- */
  const SLC = { top: null, ln: null, key: null, d: null, tok: 0 };
  function sliceOthers() {
    const on = SEC.slice.on;
    CONFIG.overlays.forEach((o) => { const l = OVL[o.id]; if (l && !OVL_ERR[o.id]) l.visible = layerChecked(o) && !on; });
    if (HS) HS.visible = !!SF.hs && !on;
    if (CLIP.layer) CLIP.layer.visible = CLIP.on && !on;
  }
  // Шугамыг зурвас дотор үлдэх хэсгүүдэд хуваана (step м тутамд нягтруулж, хил дээрх цэгийг хагаслан хайна)
  function clipPathIn(path, inside, F, step) {
    const pts = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], c = path[i + 1], [ax, ay] = F.toXY(a[0], a[1]), [cx, cy] = F.toXY(c[0], c[1]), n = Math.min(400, Math.max(1, Math.ceil(Math.hypot(cx - ax, cy - ay) / step)));
      for (let k = 0; k < n; k++) pts.push([a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n]);
    }
    if (path.length) pts.push([path[path.length - 1][0], path[path.length - 1][1]]);
    const runs = []; let cur = null, prev = null, pin = false;
    const cross = (p, q, pi) => { let lo = p, hi = q; for (let k = 0; k < 14; k++) { const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]; if (inside(m[0], m[1]) === pi) lo = m; else hi = m; } return pi ? lo : hi; };
    pts.forEach((p) => {
      const pi = inside(p[0], p[1]);
      if (prev && pi !== pin) { const x = cross(prev, p, pin); if (pin) { cur.push(x); cur = null; } else { cur = [x]; runs.push(cur); } }
      if (pi) { if (!cur) { cur = []; runs.push(cur); } cur.push(p); }
      prev = p; pin = pi;
    });
    return runs.filter((r) => r.length >= 2);
  }
  async function sliceBuild(it, ovs) {
    const { Graphic, Mesh, MeshMaterial, Polyline, Polygon, Multipoint } = ESRI, F = it.data.F0, b = SEC.buf, sr = { wkid: 4326 };
    const cr = corridorRing(it.pts, F, b).ring;
    // Тор: A→A′ хөвчийн дагуу эргүүлсэн тэгш өнцөгт (зурвасыг бүрхэнэ) → зурвасын 4 хавтгайгаар огтолно
    const A = F.V[0], E = F.V[F.V.length - 1], cl = Math.hypot(E[0] - A[0], E[1] - A[1]) || 1, ux = (E[0] - A[0]) / cl, uy = (E[1] - A[1]) / cl;
    const ST = (x, y) => [(x - A[0]) * ux + (y - A[1]) * uy, -(x - A[0]) * uy + (y - A[1]) * ux], XY = (u, w) => [A[0] + u * ux - w * uy, A[1] + u * uy + w * ux];
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
    cr.forEach(([lon, lat]) => { const [u, w] = ST(...F.toXY(lon, lat)); s0 = Math.min(s0, u); s1 = Math.max(s1, u); t0 = Math.min(t0, w); t1 = Math.max(t1, w); });
    let h = Math.max(12, Math.min(40, F.L / 160)); h = Math.max(h, Math.sqrt((s1 - s0) * (t1 - t0) / 16000));   // ≤ ~16 000 цэг
    s0 -= h; t0 -= h; s1 += h; t1 += h;
    const nu = Math.ceil((s1 - s0) / h), nw = Math.ceil((t1 - t0) / h), id = (i, j) => j * (nu + 1) + i, grid = [];
    for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++) { const [lon, lat] = F.toLL(...XY(s0 + i * h, t0 + j * h)); grid.push({ lon, lat, top: 0, bot: 0 }); }
    await BASE_EL.load();
    for (let k = 0; k < grid.length; k += 8000) {
      const r = await BASE_EL.queryElevation(new Multipoint({ points: grid.slice(k, k + 8000).map((p) => [p.lon, p.lat]), spatialReference: sr }), { demResolution: 'finest-contiguous', returnSampleInfo: false });
      r.geometry.points.forEach((q, m) => { const z = isFinite(q[2]) ? q[2] : 0; grid[k + m].top = grid[k + m].bot = z; });
    }
    const zAt = (lon, lat) => {   // торын гурвалжны хавтгайгаар (дээд гадаргатай яг таарна)
      const [u, w] = ST(...F.toXY(lon, lat)); let fi = (u - s0) / h, fj = (w - t0) / h;
      const i = Math.max(0, Math.min(nu - 1, Math.floor(fi))), j = Math.max(0, Math.min(nw - 1, Math.floor(fj)));
      fi = Math.max(0, Math.min(1, fi - i)); fj = Math.max(0, Math.min(1, fj - j));
      const za = grid[id(i, j)].top, zb = grid[id(i + 1, j)].top, zc = grid[id(i + 1, j + 1)].top, zd = grid[id(i, j + 1)].top;
      return fi >= fj ? za + (zb - za) * fi + (zc - zb) * fj : za + (zc - zd) * fi + (zd - za) * fj;
    };
    const tris = [];
    for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), c = id(i + 1, j + 1); tris.push([a, id(i + 1, j), c], [a, c, id(i, j + 1)]); }
    let C = { pts: grid, tris };
    sliceFns(F, b).forEach((fn) => { C = clipHalf(C.pts, C.tris, fn); });
    const used = new Map(), pos = [], faces = [];
    const vi = (k) => { if (!used.has(k)) { const p = C.pts[k], [X, Y] = merc(p.lon, p.lat); used.set(k, pos.length / 3); pos.push(X, Y, p.top * EX - 2); } return used.get(k); };
    C.tris.forEach(([a, c, d]) => faces.push(vi(a), vi(c), vi(d)));
    const top = [], ln = [];
    if (faces.length) top.push(new Graphic({ geometry: new Mesh({ spatialReference: { wkid: 3857 }, vertexAttributes: { position: new Float64Array(pos) }, components: [{ faces: new Uint32Array(faces), shading: 'smooth', material: new MeshMaterial({ doubleSided: true }) }] }),
      symbol: { type: 'mesh-3d', symbolLayers: [{ type: 'fill', material: { color: [222, 208, 170, 1] } }] } }));
    // Хүрээ: дээд ирмэг газрын дагуу, доод тэгш өнцөгт, булангийн босоо шугам
    const zb = secRange(it.data).zBot, step = Math.max(6, h / 2), edge = { type: 'line-3d', symbolLayers: [{ type: 'line', size: 1.3, material: { color: [255, 255, 255, 0.6] } }] };
    const line = (P, sym) => new Graphic({ geometry: new Polyline({ paths: [P], hasZ: true, spatialReference: sr }), symbol: sym });
    const dens = [];
    for (let i = 0; i < cr.length - 1; i++) { const a = cr[i], c = cr[i + 1], [ax, ay] = F.toXY(a[0], a[1]), [cx, cy] = F.toXY(c[0], c[1]), n = Math.max(1, Math.ceil(Math.hypot(cx - ax, cy - ay) / step)); for (let k = 0; k < n; k++) dens.push([a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n]); }
    dens.push(cr[cr.length - 1]);
    ln.push(line(dens.map(([lon, lat]) => [lon, lat, zAt(lon, lat) * EX + 1]), edge));
    ln.push(line(cr.map(([lon, lat]) => [lon, lat, zb * EX]), edge));
    cr.slice(0, -1).forEach(([lon, lat]) => ln.push(line([[lon, lat, zAt(lon, lat) * EX], [lon, lat, zb * EX]], edge)));
    // Зурвас доторх газрын зургийн шугамууд (хил, хагарал, гарш) — дээд гадарга дээр
    const inside = (lon, lat) => { const q = sliceUW(F, lon, lat); return q.u >= 0 && q.u <= F.L && Math.abs(q.w) <= b; };
    const poly = new Polygon({ rings: [cr], spatialReference: sr });
    for (const o of ovs) {
      const ly = OVL[o.id]; let r;
      try { r = await ly.queryFeatures({ where: ly.definitionExpression || '1=1', geometry: poly, spatialRelationship: 'intersects', returnGeometry: true, outSpatialReference: sr, outFields: [] }); } catch (e) { console.warn('slice ' + o.id, e); continue; }
      const sym = ovlLineSym(ovlStyle(o.id));
      r.features.forEach((f) => { const g = f.geometry; if (!g) return; (g.paths || g.rings || []).forEach((p) => clipPathIn(p, inside, F, step).forEach((run) => ln.push(line(run.map(([lon, lat]) => [lon, lat, zAt(lon, lat) * EX + 2]), sym)))); });
    }
    return { top, ln };
  }
  function sliceDecor() {
    if (!MAP || !ESRI) return;
    const it = sliceCur();
    if (!SLC.top) { SLC.top = new ESRI.GraphicsLayer({ elevationInfo: { mode: 'absolute-height' }, listMode: 'hide' }); SLC.ln = new ESRI.GraphicsLayer({ elevationInfo: { mode: 'absolute-height' }, listMode: 'hide' }); MAP.addMany([SLC.top, SLC.ln]); }
    SLC.top.opacity = Math.min(groundOpUser(), 0.4);
    if (!it) { SLC.tok++; SLC.top.removeAll(); SLC.ln.removeAll(); SLC.key = null; SLC.d = null; return; }
    const ovs = CONFIG.overlays.filter((o) => OVL[o.id] && !OVL_ERR[o.id] && layerChecked(o));
    const key = [it.n, SEC.buf, EX, SF.bm, ovs.map((o) => o.id).join('.')].join('|');
    if (SLC.key === key && SLC.d === it.data) return;
    SLC.key = key; SLC.d = it.data; const tok = ++SLC.tok;
    sliceBuild(it, ovs).then((g) => { if (tok !== SLC.tok) return; SLC.top.removeAll(); SLC.ln.removeAll(); SLC.top.addMany(g.top); SLC.ln.addMany(g.ln); })
      .catch((e) => { console.warn('slice', e); if (tok === SLC.tok) SLC.key = null; });
  }
  function setCut(on) {
    on = !!on && !!(SEC.cur && SEC.cur.data && !SEC.cmp);
    if (!on && !SEC.cut.on) { updCutBtn(); return; }
    SEC.cut.on = on; SEC.cut.n = null;
    cutGround();
    if (on) { const it = cutCur(); SEC.cut.n = it.n; SEC.cut.side = cutCamSide(it.data.F0); }
    cutApply(); updCutBtn();
  }
  // Зүсэлтийн самбар 3D-ийн доод хэсгийг бүрхдэг: зүсмэлийн үед харагдах хэсгийн төвийг самбарын дээр шилжүүлнэ (padding)
  function slicePad() {
    if (!VIEW) return 0;
    const pan = $('secPanel'), vr = VIEW.container.getBoundingClientRect(), pr = SEC.slice.on && pan && !pan.hidden ? pan.getBoundingClientRect() : null;
    const pb = pr ? Math.round(Math.max(0, Math.min(vr.height * 0.7, vr.bottom - pr.top))) : 0;
    if ((VIEW.padding.bottom || 0) !== pb) VIEW.padding = Object.assign({}, VIEW.padding, { bottom: pb });
    return pb;
  }
  // Камерын фокусын урт (пиксель): камерын өмнө 1 км-т 100 м-ийн хэрчмийг дэлгэцэд хэмжинэ
  function viewFocal() {
    const c = VIEW.camera, R = Math.PI / 180, h = c.heading * R, tl = c.tilt * R, la = c.position.latitude, lo = c.position.longitude, z0 = c.position.z, k = 111320, kx = k * Math.cos(la * R);
    const fw = [Math.sin(h) * Math.sin(tl), Math.cos(h) * Math.sin(tl), -Math.cos(tl)], rt = [Math.cos(h), -Math.sin(h)], d = 1000;
    const P = (e, n, u) => VIEW.toScreen(new ESRI.Point({ x: lo + e / kx, y: la + n / k, z: z0 + u, spatialReference: { wkid: 4326 } }));
    const a = P(fw[0] * d, fw[1] * d, fw[2] * d), b = P(fw[0] * d + rt[0] * 100, fw[1] * d + rt[1] * 100, fw[2] * d);
    const f = a && b ? Math.hypot(b.x - a.x, b.y - a.y) * d / 100 : 0;
    return f > 50 && f < 20000 ? f : 0;
  }
  // Зүсмэлийг харах: зүсэлтэд перпендикуляр (A зүүн талд, 2D зүсэлттэй ижил), газрын гадаргаас дээрээс бага зэрэг доош харна —
  // ингэснээр цооногийн ам, нэр, дээд гадарга дээрх шугамууд харагдана. Камерын байрлалыг шууд тооцно (goTo-ийн газар доорх target-ийн өндрийг ArcGIS тооцдоггүй).
  function sliceView(it) {
    if (!VIEW) return;
    const F = it.data.F0, a = F.V[0], b = F.V[F.V.length - 1], hd = ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI) - 90 + 360) % 360;
    const R = secRange(it.data), [mx, my] = F.at(F.L / 2), [lon, lat] = F.toLL(mx, my), zc = (R.zTop + R.zBot) / 2 * EX, rad = Math.PI / 180;
    const pb = slicePad(), vr = VIEW.container.getBoundingClientRect(), W = Math.max(200, vr.width), H = Math.max(120, vr.height - pb), f = viewFocal() || W;
    const dist = (tt) => Math.max(F.L * 1.15 / W, ((R.zTop - R.zBot) * EX * Math.sin(tt * rad) + 2 * SEC.buf * Math.cos(tt * rad)) * 1.25 / H) * f;
    let t = 74, D = dist(t);
    const need = R.zTop * EX - zc + 80;   // камер газрын гадаргаас дээр байна (ойрын давхаргын огтлол цооногийг далдлахгүй)
    if (D * Math.cos(t * rad) < need) { t = Math.max(20, Math.acos(Math.min(0.94, need / D)) / rad); D = Math.max(dist(t), need / Math.cos(t * rad)); }
    const hr = hd * rad, tr = t * rad, k = 111320, kx = k * Math.cos(lat * rad);
    const cam = VIEW.camera.clone();
    cam.position = new ESRI.Point({ x: lon - D * Math.sin(hr) * Math.sin(tr) / kx, y: lat - D * Math.cos(hr) * Math.sin(tr) / k, z: zc + D * Math.cos(tr), spatialReference: { wkid: 4326 } });
    cam.heading = hd; cam.tilt = t;
    VIEW.goTo(cam, { duration: 1400 }).catch(() => {});
  }
  function setSlice(on) {
    on = !!on && !!(SEC.cur && SEC.cur.data && !SEC.cmp);
    if (!on && !SEC.slice.on) { updCutBtn(); return; }
    SEC.slice.on = on; SEC.slice.n = null; SEC.slice.d = null;
    cutGround(); drawSectionLine(); slicePad();
    if (on) { const it = sliceCur(); SEC.slice.n = it.n; SEC.slice.d = it.data; SEC.slice.buf = SEC.buf; sliceView(it); }
    cutApply(); updCutBtn();
  }
  // Идэвхтэй зүсэлт солигдох, харьцуулах горим, самбар хаагдахад тайралтыг тааруулна
  function cutSync() {
    if (SEC.cut.on) {
      const it = cutCur();
      if (!it) { if (SEC.cmp || !SEC.cur || $('secPanel').hidden) setCut(false); }
      else if (SEC.cut.n !== it.n) { SEC.cut.n = it.n; SEC.cut.side = cutCamSide(it.data.F0); cutApply(); }
    }
    if (SEC.slice.on) {   // зүсэлт солигдох, зөөх (◀ ▶), зурвасын өргөн өөрчлөгдөхөд дагана
      const it = sliceCur();
      if (!it) { if (SEC.cmp || !SEC.cur || $('secPanel').hidden) setSlice(false); }
      else if (SEC.slice.n !== it.n || SEC.slice.d !== it.data || SEC.slice.buf !== SEC.buf) { SEC.slice.n = it.n; SEC.slice.d = it.data; SEC.slice.buf = SEC.buf; cutApply(); }
      slicePad();   // самбарын өндөр өөрчлөгдөхөд
    }
    updCutBtn();
  }
  function updCutBtn() {
    const b = $('secCut'), f = $('secCutFlip'); if (!b) return;
    b.hidden = SEC.cmp || !SEC.cur; b.title = t('cut.tip'); b.setAttribute('aria-pressed', String(SEC.cut.on));
    if (f) { f.hidden = !SEC.cut.on || b.hidden; f.title = t('cut.flipTip'); }
    const z = $('secSlice'); if (z) { z.hidden = b.hidden; z.title = t('slc.tip', nf0.format(SEC.buf)); z.setAttribute('aria-pressed', String(SEC.slice.on)); }
  }
  /* ---- Геологийн тэмдэглэгээ: цэгийг зүсэлтийн дагуух зай (s) ба өндөр (z)-өөр хадгална ---- */
  const ANNO = {
    horizon: { c: '#006d77', w: 2.6, d: '' }, contact: { c: '#b54900', w: 2.3, d: '7 4' }, fault: { c: '#b3261e', w: 3, d: '' },
    water: { c: '#1261a0', w: 2.4, d: '9 4' }, line: { c: '#5b6673', w: 2.1, d: '' }, text: { c: '#1f2d3d', w: 0, d: '' }
  };
  SEC.an = { on: false, tool: 'horizon', dr: null, undo: null, msg: '' };
  const anR = (v) => Math.round(v * 100) / 100;
  function anClean(a) {
    return (Array.isArray(a) ? a : []).map((x) => x && ANNO[x.t] && Array.isArray(x.p) ? { t: x.t, l: String(x.l || '').slice(0, 80), p: x.p.filter((q) => Array.isArray(q) && isFinite(+q[0]) && isFinite(+q[1])).map((q) => [+q[0], +q[1]]) } : null)
      .filter((x) => x && (x.t === 'text' ? x.p.length && x.l : x.p.length >= 2));
  }
  const anMid = (P) => { const n = P.length; return n % 2 ? P[(n - 1) / 2] : [(P[n / 2 - 1][0] + P[n / 2][0]) / 2, (P[n / 2 - 1][1] + P[n / 2][1]) / 2]; };
  // Нэг тэмдэглэгээг SVG-д зурна (шугам — тайрсан бүлэгт, бичиг — дээд давхаргад)
  function anDraw(a, lineG, txtG, X, Z) {
    const st = ANNO[a.t] || ANNO.line, P = a.p;
    if (a.t === 'text') { if (P[0] && a.l) S('text', { x: X(P[0][0]), y: Z(P[0][1]), 'font-size': 13.5, 'font-weight': 700, fill: st.c, stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke', 'dominant-baseline': 'middle', 'pointer-events': 'none' }, txtG, a.l); return; }
    if (P.length < 2) return;
    S('polyline', { points: P.map((q) => X(q[0]).toFixed(1) + ',' + Z(q[1]).toFixed(1)).join(' '), fill: 'none', stroke: st.c, 'stroke-width': st.w, 'stroke-dasharray': st.d || null, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' }, lineG);
    if (a.l) { const q = anMid(P); S('text', { x: X(q[0]), y: Z(q[1]) - 8, 'font-size': 12, 'font-weight': 700, fill: st.c, stroke: '#fff', 'stroke-width': 3.5, 'paint-order': 'stroke', 'text-anchor': 'middle', 'pointer-events': 'none' }, txtG, a.l); }
  }
  // 3D хананд: зүсэлтийн нугалаа бүрт цэг нэмж хананы дагуу зурна
  function anPath3d(F, P) {
    const out = [], bs = F.segs.slice(1).map((g) => g.c0);
    const push = (s, z) => { const [lon, lat] = F.toLL(...F.at(s)); out.push([lon, lat, z * EX]); };
    P.forEach((q, i) => {
      if (i) { const [s0, z0] = P[i - 1], [s1, z1] = q; bs.filter((b) => (b - s0) * (b - s1) < 0).sort((a, b) => (s1 > s0 ? a - b : b - a)).forEach((b) => push(b, z0 + (z1 - z0) * (b - s0) / (s1 - s0))); }
      push(q[0], q[1]);
    });
    return out;
  }
  function anWall(it) {
    const { Graphic, Point, Polyline } = ESRI, F = it.data ? it.data.F0 : secFrame(it.pts), sr = { wkid: 4326 };
    (it.an || []).forEach((a) => {
      const st = ANNO[a.t] || ANNO.line, rgb = hexArr(st.c);
      if (a.t === 'text') {
        const [lon, lat] = F.toLL(...F.at(a.p[0][0]));
        SEC.wall.add(new Graphic({ geometry: new Point({ x: lon, y: lat, z: a.p[0][1] * EX, spatialReference: sr }),
          symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: a.l, size: 11, material: { color: rgb }, halo: { color: [255, 255, 255, 0.95], size: 1.6 }, font: { weight: 'bold' } }] } }));
        return;
      }
      const ln = { type: 'line', size: Math.max(1.8, st.w - 0.3), material: { color: rgb }, cap: 'round', join: 'round' };
      if (st.d) ln.pattern = { type: 'style', style: 'dash' };
      const path = anPath3d(F, a.p);
      SEC.wall.add(new Graphic({ geometry: new Polyline({ paths: [path], hasZ: true, spatialReference: sr }), symbol: { type: 'line-3d', symbolLayers: [ln] } }));
      if (a.l) { const q = anMid(a.p), [lon, lat] = F.toLL(...F.at(q[0]));
        SEC.wall.add(new Graphic({ geometry: new Point({ x: lon, y: lat, z: q[1] * EX, spatialReference: sr }),
          symbol: { type: 'point-3d', symbolLayers: [{ type: 'text', text: a.l, size: 10.5, material: { color: rgb }, halo: { color: [255, 255, 255, 0.95], size: 1.5 }, font: { weight: 'bold' } }],
            verticalOffset: { screenLength: 12, maxWorldLength: 200, minWorldLength: 2 } } })); }
    });
  }
  // Хулганы цэг → (s, z); цооногийн заагт 10 px дотор ойртвол наалдана
  function anPt(V, x, y) {
    let s = (x - V.m.l) / V.xs, z = V.zTop - (y - V.m.t) / V.zs, snap = false, best = 10;
    (V.snap || []).forEach((q) => { const d = Math.hypot(V.X(q[0]) - x, V.Z(q[1]) - y); if (d < best) { best = d; s = q[0]; z = q[1]; snap = true; } });
    return { s: Math.max(0, Math.min(V.D.L, s)), z, snap };
  }
  function anPreview(svg, V, p) {
    document.querySelectorAll('#secBody g.sdraft').forEach((g) => { if (!svg || g.ownerSVGElement !== svg) g.remove(); });
    if (!svg || !V) return;
    let g = svg.querySelector('g.sdraft'); if (!g) g = S('g', { class: 'sdraft', 'pointer-events': 'none' }, svg);
    while (g.firstChild) g.removeChild(g.firstChild);
    const dr = SEC.an.dr, st = ANNO[SEC.an.tool] || ANNO.line;
    if (dr && dr.p.length) {
      const P = dr.p.concat(p ? [[p.s, p.z]] : []);
      if (P.length > 1) S('polyline', { points: P.map((q) => V.X(q[0]).toFixed(1) + ',' + V.Z(q[1]).toFixed(1)).join(' '), fill: 'none', stroke: st.c, 'stroke-width': st.w, 'stroke-dasharray': st.d || null, 'stroke-opacity': 0.85, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      dr.p.forEach((q) => S('circle', { cx: V.X(q[0]), cy: V.Z(q[1]), r: 3.6, fill: st.c, stroke: '#fff', 'stroke-width': 1.2 }, g));
    }
    if (p && p.snap) S('circle', { cx: V.X(p.s), cy: V.Z(p.z), r: 7, fill: 'none', stroke: '#0f6e6e', 'stroke-width': 2 }, g);
  }
  const anLbl = () => (($('anLbl') && $('anLbl').value) || '').trim().slice(0, 80);
  function anEvt(e) {
    const svg = e.target.closest && e.target.closest('svg.secsvg'), V = svg && SEC.views.get(svg); if (!V || !V.D || V.it !== SEC.cur) return null;
    const rc = svg.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
    if (x < V.m.l || y < V.m.t || x > V.W - V.m.r || y > V.H - V.m.b) return null;
    return { svg, V, p: anPt(V, x, y) };
  }
  function anClick(e) {
    const r = anEvt(e); if (!r) return;
    SEC.an.msg = '';
    const { svg, V, p } = r;
    if (SEC.an.tool === 'text') { if (!anLbl()) { anHint(t('an.needTx')); $('anLbl').focus(); return; } anAdd({ t: 'text', l: anLbl(), p: [[anR(p.s), anR(p.z)]] }); return; }
    const dr = SEC.an.dr || (SEC.an.dr = { p: [] }), last = dr.p[dr.p.length - 1];
    if (!last || Math.hypot(V.X(last[0]) - V.X(p.s), V.Z(last[1]) - V.Z(p.z)) > 3) dr.p.push([anR(p.s), anR(p.z)]);
    anPreview(svg, V, p); anHint();
  }
  function anFinish() { const dr = SEC.an.dr; if (!dr || dr.p.length < 2 || !SEC.cur) return; SEC.an.dr = null; anAdd({ t: SEC.an.tool, l: anLbl(), p: dr.p }); }
  function anAdd(a) { const it = SEC.cur; if (!it) return; (it.an || (it.an = [])).push(a); SEC.an.undo = null; saveSecs(); renderSection(); drawSectionWall(); }
  function anUndo() {
    const it = SEC.cur; if (!it) return; SEC.an.msg = '';
    if (SEC.an.dr) { SEC.an.dr = null; anPreview(); anHint(); return; }
    if (SEC.an.undo && SEC.an.undo.it === it) { it.an = SEC.an.undo.list; SEC.an.undo = null; }
    else if (it.an && it.an.length) it.an.pop(); else return;
    saveSecs(); renderSection(); drawSectionWall();
  }
  function anClear() {
    const it = SEC.cur; if (!it || !it.an || !it.an.length) return;
    const n = it.an.length; SEC.an.undo = { it, list: it.an }; it.an = []; SEC.an.dr = null;
    saveSecs(); renderSection(); drawSectionWall(); anHint(t('an.cleared', n));
  }
  function anHint(msg) {
    const h = $('anHint'); if (!h) return; const nm = t('an.' + SEC.an.tool);
    if (msg) SEC.an.msg = msg;
    h.textContent = SEC.an.msg || (SEC.an.tool === 'text' ? t('an.hintTx') : SEC.an.dr && SEC.an.dr.p.length ? t('an.hintDr', nm) : t('an.hint', nm));
    h.title = h.textContent;
  }
  function buildAnBar() {
    const bar = $('secAnnBar'); if (!bar) return; bar.innerHTML = '';
    Object.keys(ANNO).forEach((k) => {
      const b = el('button', { type: 'button', 'data-t': k, 'aria-pressed': 'false' }, bar);
      if (k === 'text') el('b', { class: 'tx' }, b, 'T'); else el('i', { style: 'border-top-color:' + ANNO[k].c + ';border-top-style:' + (ANNO[k].d ? 'dashed' : 'solid') }, b);
      el('span', { 'data-i18n': 'an.' + k }, b, t('an.' + k));
      b.addEventListener('click', () => { SEC.an.tool = k; SEC.an.dr = null; SEC.an.msg = ''; anPreview(); updAnBar(); });
    });
    const lb = el('label', null, bar); el('span', { 'data-i18n': 'an.lbl' }, lb, t('an.lbl'));
    const inp = el('input', { id: 'anLbl', type: 'text', maxlength: '80', 'data-i18n-ph': 'an.ph', placeholder: t('an.ph') }, lb);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && SEC.an.dr) { e.preventDefault(); anFinish(); } });
    el('button', { type: 'button', id: 'anUndo' }, bar, t('an.undo')).addEventListener('click', anUndo);
    const c = el('button', { type: 'button', id: 'anClear', class: 'dang' }, bar); el('span', { 'data-i18n': 'an.clear' }, c, t('an.clear')); c.addEventListener('click', anClear);
    el('span', { class: 'h', id: 'anHint' }, bar);
  }
  function updAnBar() {
    const b = $('secAnn'), bar = $('secAnnBar'); if (!b || !bar) return;
    b.hidden = SEC.cmp || !SEC.cur; b.title = t('an.tip'); b.setAttribute('aria-pressed', String(SEC.an.on));
    bar.hidden = !SEC.an.on || SEC.cmp || !SEC.cur;
    $('secBody').classList.toggle('anon', !bar.hidden);
    bar.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.t === SEC.an.tool)));
    const u = $('anUndo'); if (u) u.textContent = SEC.an.undo && SEC.an.undo.it === SEC.cur ? t('an.restore') : t('an.undo');
    anHint();
  }
  /* ---- Хулганы байрлал: зүсэлт ⇄ 3D талбай зэрэг ---- */
  // Зүсэлтийн дагуух зай s дээрх газрын гадаргын өндөр
  function secZAt(D, s) {
    const q = D.samples, n = q.length; if (!n) return null;
    const k = Math.max(0, Math.min(n - 1, s / D.L * (n - 1))), i = Math.floor(k), j = Math.min(n - 1, i + 1), f = k - i;
    const a = q[i].z, b = q[j].z; return a == null ? b : b == null ? a : a + (b - a) * f;
  }
  // Зүсэлтийн зураг дээрх загалмай (босоо, хэвтээ тасархай шугам, цэг)
  function secXhair(svg, V, s, z, zt) {
    let g = svg.querySelector('g.sxh');
    if (!g) {
      g = S('g', { class: 'sxh', 'pointer-events': 'none' }, svg);
      S('line', { class: 'v', stroke: '#e53935', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, g);
      S('line', { class: 'h', stroke: '#e53935', 'stroke-width': 1, 'stroke-dasharray': '2 4', 'stroke-opacity': 0.75 }, g);
      S('circle', { class: 'gr', r: 4.5, fill: 'none', stroke: '#e53935', 'stroke-width': 1.8 }, g);
      S('circle', { class: 'pt', r: 4.5, fill: '#e53935', stroke: '#fff', 'stroke-width': 1.6 }, g);
    }
    const x = V.X(s), y = V.Z(z), set = (c, o) => { const n = g.querySelector(c); Object.keys(o).forEach((k) => n.setAttribute(k, o[k])); };
    set('.v', { x1: x, x2: x, y1: V.Z(V.zTop), y2: V.Z(V.zBot) });
    set('.h', { x1: V.X(0), x2: V.X(V.D.L), y1: y, y2: y });
    set('.gr', { cx: x, cy: zt == null ? -99 : V.Z(zt) });
    set('.pt', { cx: x, cy: y });
    g.style.display = '';
  }
  const secXhairOff = () => document.querySelectorAll('#secBody g.sxh').forEach((g) => { g.style.display = 'none'; });
  // Самбарын дээд мөрөнд: Зай · Өндөр · Гүн
  function secReadout(s, z, zt) {
    const mt = $('secMeta'); if (!mt) return;
    if (SEC.metaKeep == null) SEC.metaKeep = mt.textContent;
    const dep = zt != null && z <= zt ? zt - z : null;
    mt.textContent = t('sec.dist') + ' ' + nf0.format(s) + ' ' + t('u.m') + ' · ' + t('sec.elev') + ' ' + nf0.format(z) + ' ' + t('u.m') + (dep != null ? ' · ' + t('sec.depth') + ' ' + nf0.format(dep) + ' ' + t('u.m') : '');
    mt.classList.add('live');
  }
  function secReadoutOff() { const mt = $('secMeta'); if (mt && SEC.metaKeep != null) { mt.textContent = SEC.metaKeep; mt.classList.remove('live'); } SEC.metaKeep = null; }
  // 3D талбай дээрх тэмдэг: гадарга дээр цагираг, тухайн гүнд цэг, хооронд нь тасархай шугам, шошго
  function secCursor3d(it, s, z, zt) {
    if (!MAP || !ESRI || !it || !it.data) return;
    const { GraphicsLayer, Graphic, Point, Polyline } = ESRI, D = it.data;
    const [x, y] = D.F0.at(s), [lon, lat] = D.F0.toLL(x, y), g0 = (zt == null ? z : zt) + 2;
    const dep = zt != null && z <= zt ? zt - z : null;
    const sr = { wkid: 4326 }, R = [229, 57, 53];
    if (!SEC.cur3) {
      SEC.cur3 = new GraphicsLayer({ elevationInfo: { mode: 'absolute-height' }, listMode: 'hide' }); MAP.add(SEC.cur3);
      SEC.cur3g = {
        ln: new Graphic({ symbol: { type: 'line-3d', symbolLayers: [{ type: 'line', size: 1.6, material: { color: R }, pattern: { type: 'style', style: 'dash' } }] } }),
        gr: new Graphic({ symbol: { type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 15, material: { color: [0, 0, 0, 0] }, outline: { color: R, size: 2 } }] } }),
        pt: new Graphic({ symbol: { type: 'point-3d', symbolLayers: [{ type: 'icon', resource: { primitive: 'circle' }, size: 11, material: { color: R }, outline: { color: [255, 255, 255], size: 1.6 } }] } }),
        lb: new Graphic({})
      };
      SEC.cur3.addMany(Object.values(SEC.cur3g));
    }
    const G = SEC.cur3g, P = (h) => new Point({ x: lon, y: lat, z: h * EX, spatialReference: sr });
    G.gr.geometry = P(g0); G.pt.geometry = P(z); G.lb.geometry = P(g0);
    G.ln.geometry = new Polyline({ paths: [[[lon, lat, g0 * EX], [lon, lat, z * EX]]], hasZ: true, spatialReference: sr });
    const txt = secNm(it) + ' · ' + nf0.format(s) + ' ' + t('u.m') + (dep != null ? ' · ' + t('sec.depth').toLowerCase() + ' ' + nf0.format(dep) + ' ' + t('u.m') : '');
    if (G.lb.attributes !== txt) {
      G.lb.attributes = txt;
      G.lb.symbol = { type: 'point-3d', symbolLayers: [{ type: 'text', text: txt, size: 11, material: { color: [255, 255, 255] }, halo: { color: [140, 20, 20, 0.95], size: 1.6 }, font: { weight: 'bold' } }],
        verticalOffset: { screenLength: 30, maxWorldLength: 2000, minWorldLength: 5 }, callout: { type: 'line', size: 1, color: R } };
    }
    SEC.cur3.visible = true;
  }
  function secCursorOff() { if (SEC.cur3) SEC.cur3.visible = false; secXhairOff(); secReadoutOff(); }
  // Нэг цэгийг хоёр талд зэрэг харуулна
  function secCursorAt(svg, V, s, z) {
    s = Math.max(0, Math.min(V.D.L, s)); z = Math.max(V.zBot, Math.min(V.zTop, z));
    const zt = secZAt(V.D, s);
    secXhairOff(); secXhair(svg, V, s, z, zt); secReadout(s, z, zt);
    if (SEC.rq) cancelAnimationFrame(SEC.rq);
    SEC.rq = requestAnimationFrame(() => { SEC.rq = 0; secCursor3d(V.it, s, z, zt); });
  }
  // 3D талбай дээр зүсэлтийн шугам, хана дээгүүр хулгана явахад зүсэлтийн зураг дээр харуулна
  function sec3dHover(e) {
    SEC.hv = e;
    if (SEC.hvBusy) return;
    const shown = () => !$('secPanel').hidden && (SEC.data || SEC.cmp) && !SEC.drawing && !M.on;
    if (!shown() || !SEC.wall) return;
    SEC.hvBusy = true;
    (async () => {
      try {
        while (SEC.hv) {
          const ev = SEC.hv; SEC.hv = null;
          if (!shown()) break;
          const r = await VIEW.hitTest(ev, { include: [SEC.wall, SEC.layer].filter(Boolean) });
          let done = false;
          for (const h of r.results || []) {
            const nm = h.graphic && h.graphic.attributes && h.graphic.attributes.sec, mp = h.mapPoint; if (!nm || !mp) continue;
            const svg = [...document.querySelectorAll('#secBody svg.secsvg')].find((sv) => { const V = SEC.views.get(sv); return V && V.it && V.it.n === nm; });
            if (!svg) continue;
            const V = SEC.views.get(svg), F = V.D.F0, pr = F.project(...F.toXY(mp.longitude, mp.latitude)); if (!pr) continue;
            const zt = secZAt(V.D, pr.s), z = h.graphic.layer === SEC.wall && isFinite(mp.z) ? Math.min(zt == null ? Infinity : zt, mp.z / EX) : zt;
            if (z == null) continue;
            secCursorAt(svg, V, pr.s, z); SEC.from3d = true; done = true; break;
          }
          if (!done && SEC.from3d) { SEC.from3d = false; secCursorOff(); }
        }
      } catch (err) { console.warn('hover', err); }
      SEC.hvBusy = false;
    })();
  }
  /* ---- Зүсэлтийн зургийг томруулах / жижигрүүлэх, чирж зөөх ---- */
  const SZ_MIN = 1, SZ_MAX = 8;
  SEC.zoom = 1;
  function szUpd() {
    const box = $('secZoom'); if (!box) return;
    const z = SEC.zoom || 1;
    $('secZIn').disabled = z >= SZ_MAX - 1e-3; $('secZOut').disabled = z <= SZ_MIN + 1e-3;
    $('secZFit').textContent = (z < 10 ? (Math.round(z * 10) / 10) : Math.round(z)) + '×';
    $('secZIn').title = t('sz.in'); $('secZOut').title = t('sz.out'); $('secZFit').title = t('sz.fit');
    $('secZIn').setAttribute('aria-label', t('sz.in')); $('secZOut').setAttribute('aria-label', t('sz.out')); $('secZFit').setAttribute('aria-label', t('sz.fit'));
    box.title = t('sz.hint');
    const b = $('secBody'); if (b) b.classList.toggle('szon', z > 1 + 1e-3);
  }
  // z — шинэ томруулалт; (cx, cy) — самбар дахь тогтвортой цэг (хулганы байрлал), өгөөгүй бол төв
  function secZoom(z, cx, cy) {
    const body = $('secBody'); if (!body || HZ.on || !(SEC.data || SEC.cmp)) return;
    z = Math.max(SZ_MIN, Math.min(SZ_MAX, Math.round(z * 100) / 100));
    if (Math.abs(z - (SEC.zoom || 1)) < 1e-3) return;
    if (cx == null) { cx = body.clientWidth / 2; cy = body.clientHeight / 2; }
    const ax = body.scrollLeft + cx, ay = body.scrollTop + cy, w0 = body.scrollWidth, h0 = body.scrollHeight;
    SEC.zoom = z; $('secTip').hidden = true; renderSection();
    body.scrollLeft = ax * body.scrollWidth / w0 - cx; body.scrollTop = ay * body.scrollHeight / h0 - cy;
    szUpd();
  }
  function wireSecZoom() {
    const body = $('secBody');
    $('secZIn').addEventListener('click', () => secZoom((SEC.zoom || 1) * 1.5));
    $('secZOut').addEventListener('click', () => secZoom((SEC.zoom || 1) / 1.5));
    $('secZFit').addEventListener('click', () => secZoom(1));
    // Ctrl / ⌘ + дугуй (touchpad-ын чимхэлт мөн) — хулганы байрлалыг тогтоон томруулна
    let acc = 0, at = null, rq = 0;
    body.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey) || HZ.on || !(SEC.data || SEC.cmp)) return;
      e.preventDefault();
      const rc = body.getBoundingClientRect(); acc += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; at = [e.clientX - rc.left, e.clientY - rc.top];
      if (rq) return;
      rq = requestAnimationFrame(() => { rq = 0; const d = acc; acc = 0; secZoom((SEC.zoom || 1) * Math.exp(-d * 0.0025), at[0], at[1]); });
    }, { passive: false });
    // Томруулсан үед чирж зөөнө (тэмдэглэгээ зурж байхад биш)
    let pd = null;
    body.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || (SEC.zoom || 1) <= 1 + 1e-3 || (SEC.an.on && !SEC.cmp) || e.target.closest('button')) return;
      pd = { x: e.clientX, y: e.clientY, l: body.scrollLeft, t: body.scrollTop, id: e.pointerId, mv: false };
    });
    body.addEventListener('pointermove', (e) => {
      if (!pd || e.pointerId !== pd.id) return;
      const dx = e.clientX - pd.x, dy = e.clientY - pd.y;
      if (!pd.mv && Math.hypot(dx, dy) < 5) return;
      if (!pd.mv) { pd.mv = true; try { body.setPointerCapture(pd.id); } catch (_) {} body.classList.add('szdrag'); $('secTip').hidden = true; }
      body.scrollLeft = pd.l - dx; body.scrollTop = pd.t - dy;
    });
    const end = (e) => {
      if (!pd || (e && e.pointerId !== pd.id)) return;
      if (pd.mv) { body.classList.remove('szdrag'); const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; body.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => body.removeEventListener('click', stop, { capture: true }), 0); }
      pd = null;
    };
    body.addEventListener('pointerup', end); body.addEventListener('pointercancel', end);
    szUpd();
  }
  function secPointer(e) {
    const tip = $('secTip'), svg = (e.target.closest && e.target.closest('svg')) || e.currentTarget.querySelector('svg'), V = (svg && SEC.views.get(svg)) || SEC.view; if (!V || !svg) return;
    const rc = svg.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
    if (x < V.m.l || y < V.m.t || x > V.W - V.m.r || y > V.H - V.m.b) { tip.hidden = true; secCursorOff(); return; }
    const s = (x - V.m.l) / V.xs, z = V.zTop - (y - V.m.t) / V.zs;
    if (V.D && s >= 0 && s <= V.D.L && z >= V.zBot && z <= V.zTop) { SEC.from3d = false; secCursorAt(svg, V, s, z); } else secCursorOff();
    if (SEC.an.on && !SEC.cmp && V.it === SEC.cur && V.D) anPreview(svg, V, anPt(V, x, y));
    const tg = e.target.closest && e.target.closest('[data-tip]'), gl = e.target.closest && e.target.closest('[data-gl]'), gi = gl && V.glog && V.glog.get(gl.getAttribute('data-gl'));
    tip.innerHTML = '';
    if (gi) glogTip(tip, gi, z);
    else if (tg) tg.getAttribute('data-tip').split('\n').forEach((ln, i) => el(i ? 'div' : 'b', null, tip, ln));
    el('div', { class: 'd' }, tip, t('sec.dist') + ' ' + nf0.format(s) + ' ' + t('u.m') + ' · ' + t('sec.elev') + ' ' + nf0.format(z) + ' ' + t('u.m'));
    tip.hidden = false;
    const pr = $('secPanel').getBoundingClientRect(), tw = tip.offsetWidth;
    tip.style.left = Math.min(e.clientX - pr.left + 14, pr.width - tw - 8) + 'px'; tip.style.top = Math.max(4, e.clientY - pr.top - tip.offsetHeight - 10) + 'px';
  }
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  function exportSection(fmtType) {
    if (!SEC.data) return;
    const keep = SEC.view, body = $('secBody');
    const r = sectionSvg({ W: 1600, availH: Math.max(520, body.clientHeight * 1600 / Math.max(320, body.clientWidth)), exp: true });
    SEC.view = keep;
    const xml = new XMLSerializer().serializeToString(r.svg), name = 'zuselt_' + fileNm() + '-' + fileNm() + '_' + localDate();
    if (fmtType === 'svg') { saveBlob(new Blob([xml], { type: 'image/svg+xml' }), name + '.svg'); return; }
    const img = new Image();
    img.onload = () => {
      const sc = 2, cv = document.createElement('canvas'); cv.width = r.svg.getAttribute('width') * sc; cv.height = r.svg.getAttribute('height') * sc;
      const cx = cv.getContext('2d'); cx.scale(sc, sc); cx.drawImage(img, 0, 0);
      cv.toBlob((b) => saveBlob(b, name + '.png'), 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }
  function wireSection() {
    // «Зүсэлт» товч: зурж байгаа бол болино; үгүй бол Босоо / Хэвтээ сонголт
    $('btnSec').addEventListener('click', (e) => { e.stopPropagation(); if (SEC.drawing) { toggleSection(false); return; } secMenu(); });
    $('secClose').addEventListener('click', () => closeSectionPanel());
    $('secBuf').addEventListener('change', (e) => { SEC.buf = +e.target.value; store.set('secBuf', SEC.buf); renderSection(); renderSecList(); drawSectionWall(); drawCorridor(); secMvUpd(); });
    const mvStep = (sg) => { const it = SEC.cur; if (!it) return; const k = secMvStep(), o = it.off || 0, lim = it.mvLim || { l: SEC_MV_MAX, r: SEC_MV_MAX }; let n = Math.round(o / k) * k + sg * k; if (sg > 0 && n > lim.l) n = lim.l; if (sg < 0 && n < -lim.r) n = -lim.r; if (Math.abs(Math.round(o / k) * k - o) > 1 && Math.sign(Math.round(o / k) * k - o) === sg) n = Math.round(o / k) * k; secMove(n); };
    $('secMvL').addEventListener('click', () => mvStep(1));
    $('secMvR').addEventListener('click', () => mvStep(-1));
    $('secMvRst').addEventListener('click', () => secMove(0));
    $('secMvS').addEventListener('change', (e) => { secMvS = e.target.value; store.set('secMvS', secMvS); secMvUpd(); drawCorridor(); });
    $('secVe').addEventListener('change', (e) => { SEC.ve = e.target.value; store.set('secVe', SEC.ve); renderSection(); });
    loadSecs(); renderSecList(); renderSecTabs(); wireHz();
    renderRepMenu();
    $('secRep').addEventListener('click', (e) => { e.stopPropagation(); const mm = $('secRepMenu'); mm.hidden = !mm.hidden; $('secRep').setAttribute('aria-expanded', String(!mm.hidden)); });
    document.addEventListener('click', (e) => { const mm = $('secRepMenu'); if (mm && !mm.hidden && !e.target.closest('.rep')) { mm.hidden = true; $('secRep').setAttribute('aria-expanded', 'false'); } });
    const body = $('secBody');
    body.addEventListener('mousemove', secPointer);
    body.addEventListener('mouseleave', () => { $('secTip').hidden = true; secCursorOff(); if (SEC.an.on) { const g = document.querySelector('#secBody g.sdraft'); if (g && !SEC.an.dr) g.remove(); } });
    body.addEventListener('click', (e) => { if (SEC.an.on && !SEC.cmp) { anClick(e); return; } const g = e.target.closest && e.target.closest('[data-hole]'); if (g) select(g.getAttribute('data-hole'), false); });
    body.addEventListener('dblclick', (e) => { if (SEC.an.on && !SEC.cmp) { e.preventDefault(); anFinish(); } });
    buildAnBar(); renderGlogBox(); wireSecZoom();
    $('secCut').addEventListener('click', () => setCut(!SEC.cut.on));
    $('secCutFlip').addEventListener('click', () => { if (!SEC.cut.on) return; SEC.cut.side = -SEC.cut.side; cutApply(); });
    $('secSlice').addEventListener('click', () => setSlice(!SEC.slice.on));
    const mq = window.matchMedia('(min-width: 901px)'); if (mq.addEventListener) mq.addEventListener('change', spDock);
    $('secAnn').addEventListener('click', () => { SEC.an.on = !SEC.an.on; SEC.an.dr = null; SEC.an.msg = ''; anPreview(); updAnBar(); });
    if (window.ResizeObserver) new ResizeObserver(debounce(() => { const sp = $('secPanel'); if ((SEC.data || SEC.cmp) && sp && !sp.hidden) renderSection(); }, 120)).observe(body);
    // Самбарын өндрийг чирж өөрчилнө
    const grip = $('secGrip'), sc = $('view').parentNode;
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault(); grip.setPointerCapture(e.pointerId);
      const rc = sc.getBoundingClientRect();
      const mv = (ev) => { SEC.h = Math.min(0.75, Math.max(0.25, (rc.bottom - ev.clientY) / rc.height)); sc.style.setProperty('--sech', Math.round(SEC.h * 100) + '%'); };
      const up = () => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); store.set('secH', SEC.h); };
      grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up);
    });
  }


  /* ---------------- Зүсэлтийн тайлан: PDF · Word · Excel · CSV · DXF · PNG · SVG ---------------- */
  const LIBS = {
    jspdf: { ok: () => window.jspdf && window.jspdf.jsPDF, urls: ['../shared/lib/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'] },
    autotable: { ok: () => window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable, urls: ['../dailyreport/lib/jspdf.plugin.autotable.min.js', 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'] },
    docx: { ok: () => window.docx && window.docx.Document, urls: ['../shared/lib/docx.iife.js', 'https://cdn.jsdelivr.net/npm/docx@9.16.0/dist/index.iife.js'] },
    exceljs: { ok: () => window.ExcelJS, urls: LIB_EXCEL }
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
        res({ dataUrl, data: dataUrlBytes(dataUrl), w: cv.width, h: cv.height, type: 'png' });
      };
      img.onerror = () => rej(new Error('image'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    });
  }
  // Байршлын схем: шугам, зурвас, цооногууд, хойд зүг, масштаб
  function planSvg(W, H) {
    const D = SEC.data, F0 = D.F0, pad = 46;
    const inC = D.holes.filter((o) => o.d <= SEC.buf), near = D.holes.filter((o) => o.d > SEC.buf);
    const pts = D.P.map((p) => F0.toXY(p[0], p[1])).concat(inC.map((o) => F0.toXY(o.h.lon, o.h.lat)));
    let x0 = Math.min(...pts.map((p) => p[0])) - SEC.buf, x1 = Math.max(...pts.map((p) => p[0])) + SEC.buf, y0 = Math.min(...pts.map((p) => p[1])) - SEC.buf, y1 = Math.max(...pts.map((p) => p[1])) + SEC.buf;
    const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const X = (x) => W / 2 + (x - cx) * k, Y = (y) => H / 2 - (y - cy) * k;
    const svg = S('svg', { xmlns: SVGNS, width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'font-family': "Inter, 'Segoe UI', Arial, sans-serif" });
    S('rect', { width: W, height: H, fill: '#fbfcfd', stroke: '#8d99a4' }, svg);
    const line = D.P.map((p) => F0.toXY(p[0], p[1]));
    // Бусад зүсэлт (нимгэн, тасархай)
    SEC.list.forEach((o) => {
      if (o === SEC.cur || o.hidden) return;
      const q = o.pts.map((p) => F0.toXY(p[0], p[1]));
      S('polyline', { points: q.map((p) => X(p[0]) + ',' + Y(p[1])).join(' '), fill: 'none', stroke: o.c, 'stroke-width': 1.4, 'stroke-dasharray': '5 3' }, svg);
      [[q[0], o.n], [q[q.length - 1], o.n + '′']].forEach(([p, l]) => { if (X(p[0]) > 8 && X(p[0]) < W - 8 && Y(p[1]) > 12 && Y(p[1]) < H - 4) S('text', { x: X(p[0]), y: Y(p[1]) - 6, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: o.c, stroke: '#fff', 'stroke-width': 2.6, 'paint-order': 'stroke' }, svg, l); });
    });
    S('polyline', { points: line.map((p) => X(p[0]) + ',' + Y(p[1])).join(' '), fill: 'none', stroke: '#ffd600', 'stroke-opacity': 0.28, 'stroke-width': Math.max(2, 2 * SEC.buf * k), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    near.forEach((o) => { const p = F0.toXY(o.h.lon, o.h.lat); if (X(p[0]) > 0 && X(p[0]) < W && Y(p[1]) > 0 && Y(p[1]) < H) S('circle', { cx: X(p[0]), cy: Y(p[1]), r: 2.6, fill: '#b9c2ca' }, svg); });
    S('polyline', { points: line.map((p) => X(p[0]) + ',' + Y(p[1])).join(' '), fill: 'none', stroke: '#0c2839', 'stroke-width': 2.2 }, svg);
    inC.forEach((o) => { const p = F0.toXY(o.h.lon, o.h.lat); S('circle', { cx: X(p[0]), cy: Y(p[1]), r: 4.2, fill: ST_COLOR[o.h.status], stroke: '#fff', 'stroke-width': 1.2 }, svg); S('text', { x: X(p[0]) + 6, y: Y(p[1]) - 5, 'font-size': 10, fill: '#33404a' }, svg, o.h.hole); });
    line.forEach((p, i) => S('text', { x: X(p[0]), y: Y(p[1]) - 9, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#0c2839', stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' }, svg, secLetter(i, line.length)));
    // Хойд зүг
    const nx = W - 28, ny = 22;
    S('path', { d: `M${nx},${ny}L${nx - 8},${ny + 22}L${nx},${ny + 16}L${nx + 8},${ny + 22}Z`, fill: '#0c2839' }, svg);
    S('text', { x: nx, y: ny + 36, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#0c2839' }, svg, 'N');
    // Масштабын шугам
    const sb = niceStep((W - 2 * pad) / k, 3), sw = sb * k;
    S('rect', { x: pad - 26, y: H - 24, width: sw, height: 5, fill: '#0c2839' }, svg);
    S('text', { x: pad - 26 + sw + 6, y: H - 19, 'font-size': 10.5, fill: '#33404a' }, svg, sb >= 1000 ? sb / 1000 + ' ' + t('u.km') : sb + ' ' + t('u.m'));
    return svg;
  }
  const localDate = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const sideLbl = (v) => (v > 0 ? t('r.left') : v < 0 ? t('r.right') : '–');
  // Тайлангийн өгөгдөл (бүх формат нэг эх сурвалжаас)
  function secReport() {
    const D = SEC.data, col = secColumn(), date = localDate();
    const hs = D.holes.filter((o) => o.d <= SEC.buf).sort((a, b) => a.s - b.s);
    const shown = D.seams.filter((sm) => SEAM.on && !SEAM.ex.has(sm.s));
    const vs = D.P.map((p, i) => { const u = toUtm(p[1], p[0]); return { n: secLetter(i, D.P.length), lat: p[1], lon: p[0], E: u.e, N: u.n, zone: u.zone, s: i === 0 ? 0 : i === D.P.length - 1 ? D.L : D.bends[i - 1], hole: p[2] || '' }; });
    const zs = D.samples.filter((q) => q.z != null).map((q) => q.z);
    const name = curNm(), file = 'zuselt_' + fileNm() + '-' + fileNm() + '_' + date;
    const info = [[t('r.len'), fmtLen(D.L)], [t('sec.buf'), '±' + SEC.buf + ' ' + t('u.m')], [t('r.nholes'), String(hs.length)], [t('r.col'), t('cb.' + col)],
      [t('r.ground'), fmt(Math.min(...zs), 0) + '–' + fmt(Math.max(...zs), 0) + ' ' + t('u.masl')], [t('r.seams'), shown.map((s) => s.s).join(', ') || '–'],
      [t('r.faults'), D.faults.length ? D.faults.map((s) => nf0.format(s) + ' ' + t('u.m')).join(', ') : '–'],
      [t('r.oc'), ocShown() && D.oc && D.oc.iv.length + D.oc.pt.length ? D.oc.iv.map(([a0, b0]) => [a0, nf0.format(a0) + '–' + nf0.format(b0)]).concat(D.oc.pt.map((s) => [s, nf0.format(s)])).sort((x, y) => x[0] - y[0]).map((x) => x[1]).join(', ') + ' ' + t('u.m') : '–'],
      [t('r.cross'), secCrossings(SEC.cur).map((x) => secNm(x.it) + ' · ' + nf0.format(x.s) + ' ' + t('u.m')).join(', ') || '–'], [t('r.by'), USER || '–'], [t('sec.date'), date]];
    const T = (cols, rows, title) => ({ title, cols, rows });
    const vtx = T([{ t: t('r.pt') }, { t: t('r.ch'), k: 'num', d: 0 }, { t: t('r.lat'), k: 'num', d: 6 }, { t: t('r.lon'), k: 'num', d: 6 }, { t: 'UTM E', k: 'num', d: 1 }, { t: 'UTM N', k: 'num', d: 1 }, { t: t('r.hole') }],
      vs.map((v) => [v.n, v.s, v.lat, v.lon, v.E, v.N, v.hole]), t('r.tVtx'));
    const holes = T([{ t: t('r.hole') }, { t: t('r.status') }, { t: t('r.ch'), k: 'num', d: 0 }, { t: t('r.off'), k: 'num', d: 0 }, { t: t('r.side') }, { t: t('r.collar'), k: 'num', d: 1 }, { t: t('r.drilled'), k: 'num', d: 1 }, { t: t('r.planned'), k: 'num', d: 0 }, { t: t('r.hseams') }],
      hs.map((o) => [o.h.hole, t('st.' + o.h.status), o.s, o.d, sideLbl(o.side), o.h.z || o.h.gz, o.h.drilled, o.h.planned, (SEAM.picks.get(o.h.hole) || []).filter((p) => !p.s.endsWith('?')).map((p) => p.s).join(', ')]), t('r.tHoles'));
    const seams = T([{ t: t('r.seam') }, { t: t('r.from'), k: 'num', d: 0 }, { t: t('r.to'), k: 'num', d: 0 }, { t: t('r.roof'), k: 'text' }, { t: t('r.floor'), k: 'text' }, { t: t('r.thk'), k: 'num', d: 1 }, { t: t('r.mholes'), k: 'int' }],
      shown.map((sm) => {
        const all = sm.runs.flat(), M = SEAM.models.find((m) => m.s === sm.s);
        const tops = all.map((q) => q.top), bots = all.map((q) => q.bot), th = all.reduce((a, q) => a + (q.top - q.bot), 0) / all.length;
        return [sm.s, all[0].s, all[all.length - 1].s, fmt(Math.min(...tops), 0) + '–' + fmt(Math.max(...tops), 0), fmt(Math.min(...bots), 0) + '–' + fmt(Math.max(...bots), 0), th, M ? M.n : null];
      }), t('r.tSeams'));
    const picks = T([{ t: t('r.hole') }, { t: t('r.seam') }, { t: t('r.dfrom'), k: 'num', d: 1 }, { t: t('r.dto'), k: 'num', d: 1 }, { t: t('r.thk'), k: 'num', d: 1 }, { t: t('r.roofZ'), k: 'num', d: 1 }, { t: t('r.floorZ'), k: 'num', d: 1 }],
      hs.flatMap((o) => (SEAM.picks.get(o.h.hole) || []).map((p) => [o.h.hole, p.s.replace('?', ' (?)'), p.f, p.t, p.t - p.f, o.xz(p.f)[1], o.xz(p.t)[1]])), t('r.tPicks'));
    const ivs = col === 'status' ? T([], [], '') : T([{ t: t('r.hole') }, { t: t('r.dfrom'), k: 'num', d: 2 }, { t: t('r.dto'), k: 'num', d: 2 }, { t: t('r.len2'), k: 'num', d: 2 }, { t: t('r.code') }, { t: t('r.name') }, { t: t('r.zTop'), k: 'num', d: 1 }, { t: t('r.zBot'), k: 'num', d: 1 }],
      hs.flatMap((o) => { const Lg = LOG.by.get(o.h.hole); return (Lg ? Lg[col] : []).map((r) => [o.h.hole, r.f, r.t, r.t - r.f, r.c || '', col === 'zone' ? grpName(col, r.g) : (r.c || '').split('/').map((c) => lname(c) || c).join(' / '), o.xz(r.f)[1], o.xz(r.t)[1]]); }), t('r.tIv', t('cb.' + col)));
    const sLook = shown.map((sm) => { const m = new Map(); sm.runs.forEach((r) => r.forEach((q) => m.set(q.s, q))); return m; });
    const prof = T([{ t: t('r.ch'), k: 'num', d: 1 }, { t: t('r.lat'), k: 'num', d: 6 }, { t: t('r.lon'), k: 'num', d: 6 }, { t: 'UTM E', k: 'num', d: 1 }, { t: 'UTM N', k: 'num', d: 1 }, { t: t('r.zGround'), k: 'num', d: 1 }]
      .concat(shown.flatMap((sm) => [{ t: sm.s + ' ' + t('r.roofS'), k: 'num', d: 1 }, { t: sm.s + ' ' + t('r.floorS'), k: 'num', d: 1 }])),
      D.samples.map((q) => { const u = toUtm(q.lat, q.lon); return [q.s, q.lat, q.lon, u.e, u.n, q.z].concat(sLook.flatMap((m) => { const v = m.get(q.s); return v ? [v.top, v.bot] : [null, null]; })); }), t('r.tProf'));
    const faults = T([{ t: '#', k: 'int' }, { t: t('r.ch'), k: 'num', d: 0 }], D.faults.map((s, i) => [i + 1, s]), t('r.tFault'));
    const ocRow = ocShown() && D.oc && D.oc.iv.length + D.oc.pt.length > 0;
    return { ocRow, name, file, date, col, info, vtx, holes, seams, picks, ivs, prof, faults, shown: shown.map((s) => s.s), hs, legend: secLegendItems(col, hs) };
  }
  const cellTxt = (v, c) => (v == null || v === '' ? (c.k ? '–' : '') : typeof v === 'string' ? v : c.k === 'int' ? nf0.format(v) : c.k === 'num' ? (c.d === 0 ? nf0 : new Intl.NumberFormat('en-US', { minimumFractionDigits: c.d, maximumFractionDigits: c.d })).format(v) : String(v));
  async function secImages(R, opts) {
    const body = $('secBody'), keep = SEC.view;
    const sec = sectionSvg({ W: 1500, availH: 720, title: false, legend: true });
    SEC.view = keep;
    const [img, plan] = await Promise.all([svgPng(sec.svg, 2), svgPng(planSvg(560, 400), 3)]);
    const plotFrac = sec.plotW / sec.W;
    let v3d = null; if (!(opts && opts.no3d)) { try { v3d = await view3dImage(); } catch (e) { console.warn('3d shot', e); } }
    return { img, plan, ve: sec.ve, plotFrac, v3d };
  }
  // 3D харагдацын зураг: одоогийн камераар авч, гарчиг, хойд зүг, тэмдэглэгээ нэмнэ
  // Гаршийн тэмдэг (нумарсан зурвас) — давхаргын жагсаалт дахь .gsh-тэй ижил
  function drawBand(cx, x, y, sz) {
    const k = sz / 24, path = () => { cx.beginPath(); cx.moveTo(x + 5 * k, y + 21 * k); cx.bezierCurveTo(x + 4 * k, y + 14 * k, x + 9 * k, y + 12 * k, x + 11 * k, y + 8 * k); cx.bezierCurveTo(x + 12.5 * k, y + 5 * k, x + 13 * k, y + 4 * k, x + 13 * k, y + 2 * k); };
    cx.save(); cx.lineCap = 'round';
    path(); cx.strokeStyle = '#403e3e'; cx.lineWidth = 7 * k; cx.stroke();
    path(); cx.strokeStyle = '#ffffff'; cx.lineWidth = 5.2 * k; cx.stroke();
    cx.restore();
  }
  function view3dLegend() {
    const items = [];
    if (SEAM.state === 'ok' && SEAM.on) SEAM.models.filter((M) => !SEAM.ex.has(M.s)).forEach((M) => items.push([SEAM_COLOR[M.s], M.s]));
    const col = LOG_COLS.includes(COLOR_BY) && LOG.state === 'ok' ? COLOR_BY : 'status';
    const head = t('sec.col', t('cb.' + col));
    let cols = [];
    if (col === 'status') { const used = new Set(HOLES.filter((h) => h.lon != null && !F.exSt.has(h.status)).map((h) => h.status)); cols = ST_ORDER.filter((k) => used.has(k)).map((k) => [ST_COLOR[k], t('st.' + k)]); }
    else { const st = LOG.stats[col]; if (st) cols = [...st.groups.entries()].filter(([g]) => !F.exG[col].has(g)).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([g]) => [grpColor(col, g), col === 'zone' ? grpName(col, g) : g + (lname(g) ? ' ' + lname(g) : '')]); }
    return { seams: items, head, cols };
  }
  async function view3dImage() {
    if (!VIEW) throw new Error('3D');
    const vw = VIEW.width, vh = VIEW.height, k = Math.min(2, 2400 / vw), W = Math.round(vw * k), Hs = Math.round(vh * k);
    const shot = await VIEW.takeScreenshot({ format: 'png', width: W, height: Hs });
    const img = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('shot')); im.src = shot.dataUrl; });
    const s = W / 1400, LG = view3dLegend(), pad = 24 * s, top = 64 * s;
    const cv = document.createElement('canvas'), cx = cv.getContext('2d');
    const font = (w, px) => { cx.font = w + ' ' + Math.round(px * s) + "px Inter, 'Segoe UI', Arial, sans-serif"; };
    // Тэмдэглэгээний мөрүүдийг урьдчилан байрлуулна
    const rows = []; let row = [], x = pad;
    const place = (c, l) => { font('500', 13); const w = 26 * s + cx.measureText(l).width + 14 * s; if (x + w > W - pad && row.length) { rows.push(row); row = []; x = pad; } row.push([x, c, l]); x += w; };
    cv.width = W; cv.height = 10;   // хэмжилтэд зориулсан түр хэмжээ
    LG.seams.forEach(([c, l]) => place(c, l)); if (row.length) { rows.push(row); row = []; x = pad; }
    LG.cols.forEach(([c, l]) => place(c, l)); if (row.length) { rows.push(row); row = []; x = pad; }
    if (ocShown()) place('band', t('s.outcrop'));
    const extra = [['#ffd600', t('r.secLine')], ['#e53935', t('sec.fault')]]; if (SEC.data) extra.forEach(([c, l]) => place(c, l)); else place('#e53935', t('sec.fault'));
    if (row.length) rows.push(row);
    const legH = (rows.length * 24 + 58) * s;
    cv.width = W; cv.height = Math.round(top + Hs + legH);
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
    font('800', 22); cx.fillStyle = '#0c2839'; cx.textBaseline = 'alphabetic';
    cx.fillText(t('r.v3dTitle') + (SEC.data ? ' · ' + t('sec.title', curNm()) : ''), pad, 34 * s);
    font('400', 13); cx.fillStyle = '#5b6670';
    const meta = [$('asof').textContent, t('sec.date') + ' ' + localDate()].concat(EX !== 1 ? [t('exag.note', EX)] : []).filter(Boolean).join(' · ');
    cx.fillText(meta, pad, 54 * s);
    cx.textAlign = 'right'; cx.fillText('RegaPro · ' + t('crumb'), W - pad, 34 * s); cx.textAlign = 'left';
    cx.drawImage(img, 0, top, W, Hs);
    // Хойд зүг (камерын чиглэлээр эргүүлнэ)
    const nx = W - 46 * s, ny = top + 52 * s, r = 26 * s, hd = (VIEW.camera.heading || 0) * Math.PI / 180;
    cx.beginPath(); cx.arc(nx, ny, r, 0, Math.PI * 2); cx.fillStyle = 'rgba(255,255,255,.88)'; cx.fill(); cx.strokeStyle = '#0c2839'; cx.lineWidth = 1.2 * s; cx.stroke();
    cx.save(); cx.translate(nx, ny); cx.rotate(-hd);
    cx.beginPath(); cx.moveTo(0, -r * 0.8); cx.lineTo(-r * 0.32, r * 0.35); cx.lineTo(0, r * 0.15); cx.lineTo(r * 0.32, r * 0.35); cx.closePath(); cx.fillStyle = '#0c2839'; cx.fill();
    font('800', 12); cx.textAlign = 'center'; cx.fillText('N', 0, -r * 0.88 - 3 * s); cx.restore(); cx.textAlign = 'left';
    // Тэмдэглэгээ
    let y = top + Hs + 22 * s;
    font('700', 13); cx.fillStyle = '#0c2839'; cx.fillText(t('r.legend') + ' · ' + LG.head, pad, y); y += 14 * s;
    rows.forEach((rw) => { y += 22 * s; rw.forEach(([lx, c, l]) => { if (c === 'band') drawBand(cx, lx, y - 14 * s, 17 * s); else { cx.fillStyle = c; cx.fillRect(lx, y - 12 * s, 16 * s, 13 * s); cx.strokeStyle = 'rgba(0,0,0,.35)'; cx.lineWidth = 1; cx.strokeRect(lx, y - 12 * s, 16 * s, 13 * s); } font('500', 13); cx.fillStyle = '#33404a'; cx.fillText(l, lx + 22 * s, y); }); });
    const dataUrl = cv.toDataURL('image/png');
    return { dataUrl, data: dataUrlBytes(dataUrl), w: cv.width, h: cv.height, type: 'png' };
  }
  const hexArr = (h) => hexRgb(h);
  /* ---------- PDF (A3 хэвтээ: зураг + штамп, дараа нь хүснэгтүүд) ---------- */
  let FONTS = null;
  async function pdfFonts(doc) {
    if (!FONTS) { FONTS = Promise.all(['../dailyreport/lib/Inter-Regular.ttf', '../dailyreport/lib/Inter-SemiBold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(toB64))); FONTS.catch(() => { FONTS = null; }); }
    const [reg, bold] = await FONTS;
    doc.addFileToVFS('Inter-Regular.ttf', reg); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    doc.addFileToVFS('Inter-SemiBold.ttf', bold); doc.addFont('Inter-SemiBold.ttf', 'Inter', 'bold');
    doc.setFont('Inter', 'normal');
  }
  // opt.doc байвал тухайн баримтын одоогийн хуудсанд зөвхөн зургийн хуудсыг (штамптай) зурна
  async function repPdf(R, IM, opt) {
    await loadLib('jspdf'); await loadLib('autotable');
    const doc = (opt && opt.doc) || new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: true });
    if (!(opt && opt.doc)) await pdfFonts(doc);
    const PW = 420, PH = 297, MG = 12, NAVY = [12, 40, 57], GRAY = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
    const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
    font('bold', 18, NAVY); doc.text(t('sec.title', R.name), MG, 18);
    font('normal', 9.5, GRAY); doc.text(R.info.slice(0, 4).map((p) => p[0] + ': ' + p[1]).join('   ·   '), MG, 24.5);
    font('normal', 9, GRAY); doc.text('RegaPro · ' + t('crumb'), PW - MG, 18, { align: 'right' });
    // Зүсэлт
    let iw = PW - 2 * MG, ih = iw * IM.img.h / IM.img.w; const maxH = 196; if (ih > maxH) { ih = maxH; iw = ih * IM.img.w / IM.img.h; }
    doc.addImage(IM.img.dataUrl, 'PNG', MG + (PW - 2 * MG - iw) / 2, 29, iw, ih, undefined, 'FAST');
    const hScale = Math.round(R.L / (iw * IM.plotFrac) * 1000 / 100) * 100;
    // Доод мөр: байршлын схем · тэмдэглэгээ · штамп
    const y0 = Math.max(29 + ih + 5, PH - MG - 62), bh = PH - MG - y0;
    const pw = bh * IM.plan.w / IM.plan.h; doc.addImage(IM.plan.dataUrl, 'PNG', MG, y0, pw, bh, undefined, 'FAST');
    let lx = MG + pw + 8, ly = y0 + 4; const lxEnd = PW - MG - 130;
    font('bold', 9.5, NAVY); doc.text(t('r.legend'), lx, ly); ly += 5;
    const chip = (rgb, label, op) => {
      font('normal', 8.5, INK); const w = doc.getTextWidth(label) + 9;
      if (lx + w > lxEnd) { lx = MG + pw + 8; ly += 5.2; }
      doc.setFillColor.apply(doc, rgb); if (op) doc.setGState && doc.setGState(new doc.GState({ opacity: op }));
      doc.rect(lx, ly - 3, 4, 3.2, 'F'); if (op) doc.setGState && doc.setGState(new doc.GState({ opacity: 1 }));
      doc.setDrawColor(120); doc.setLineWidth(0.1); doc.rect(lx, ly - 3, 4, 3.2); doc.text(label, lx + 5.5, ly); lx += w;
    };
    R.shown.forEach((s) => chip(hexArr(SEAM_COLOR[s]), s));
    if (R.shown.length) { lx = MG + pw + 8; ly += 5.6; }
    font('bold', 8.5, GRAY); doc.text(t('sec.col', t('cb.' + R.col)), lx, ly); ly += 5;
    R.legend.forEach(([c, l]) => chip(hexArr(c), l));
    lx = MG + pw + 8; ly += 5.6;
    doc.setDrawColor(229, 57, 53); doc.setLineWidth(0.5); doc.setLineDashPattern([1.5, 1], 0); doc.line(lx, ly - 1.5, lx + 6, ly - 1.5); doc.setLineDashPattern([], 0);
    font('normal', 8.5, INK); doc.text(t('sec.fault'), lx + 8, ly);
    if (R.ocRow) { const ox = lx + 8 + doc.getTextWidth(t('sec.fault')) + 6; doc.setDrawColor(68, 68, 65); doc.setLineWidth(0.9); doc.line(ox, ly - 1.5, ox + 6, ly - 1.5); doc.text(t('sec.oc'), ox + 8, ly); }
    font('normal', 7.5, GRAY); doc.text(doc.splitTextToSize(t('sec.note'), lxEnd - (MG + pw + 8)), MG + pw + 8, ly + 6);
    // Штамп
    const sx = PW - MG - 124, sw = 124, rows = [[t('r.org'), 'RegaPro · ' + t('crumb')], [t('r.drawing'), t('sec.title', R.name)], [t('r.hscale'), '1:' + nf0.format(hScale)], [t('sec.ve'), '×' + IM.ve],
      [t('r.len'), R.info[0][1] + ' · ' + t('sec.buf').toLowerCase() + ' ' + R.info[1][1]], [t('r.by'), USER || '–'], [t('sec.date'), R.date]];
    const rh = bh / rows.length;
    doc.setDrawColor.apply(doc, NAVY); doc.setLineWidth(0.5); doc.rect(sx, y0, sw, bh);
    rows.forEach((r, i) => {
      const yy = y0 + i * rh; if (i) { doc.setLineWidth(0.15); doc.line(sx, yy, sx + sw, yy); }
      font('normal', 7.5, GRAY); doc.text(r[0], sx + 2, yy + rh / 2 + 1.2);
      font(i === 1 ? 'bold' : 'normal', i === 1 ? 10 : 8.8, i === 1 ? NAVY : INK); doc.text(String(r[1]), sx + 36, yy + rh / 2 + 1.3);
    });
    doc.setLineWidth(0.15); doc.line(sx + 34, y0, sx + 34, y0 + bh);
    if (opt && opt.doc) return;
    // 3D харагдац
    if (IM.v3d) {
      doc.addPage(); font('bold', 14, NAVY); doc.text(t('r.v3dTitle'), MG, 16);
      font('normal', 9, GRAY); doc.text(t('r.v3dNote'), MG, 22);
      let w3 = PW - 2 * MG, h3 = w3 * IM.v3d.h / IM.v3d.w; const m3 = PH - 30 - MG; if (h3 > m3) { h3 = m3; w3 = h3 * IM.v3d.w / IM.v3d.h; }
      doc.addImage(IM.v3d.dataUrl, 'PNG', MG + (PW - 2 * MG - w3) / 2, 26, w3, h3, undefined, 'FAST');
    }
    // Хүснэгтүүд
    let ty = 0;
    const table = (tb, w) => {
      if (!tb.rows.length) return;
      if (ty > PH - 50) { doc.addPage(); ty = 12; }
      font('bold', 11, NAVY); doc.text(tb.title, MG, ty + 6);
      doc.autoTable({ startY: ty + 9, head: [tb.cols.map((c) => c.t)], body: tb.rows.map((r) => r.map((v, i) => cellTxt(v, tb.cols[i]))), margin: { left: MG, right: MG, top: 16, bottom: 14 }, theme: 'grid',
        styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.5, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] }, tableWidth: w || 'auto',
        columnStyles: Object.fromEntries(tb.cols.map((c, i) => [i, { halign: c.k ? 'right' : 'left' }])) });
      ty = doc.lastAutoTable.finalY + 8;
    };
    doc.addPage(); font('bold', 13, NAVY); doc.text(t('r.tInfo'), MG, 18);
    doc.autoTable({ startY: 23, body: R.info, margin: { left: MG, right: MG }, theme: 'grid', tableWidth: 220, styles: { font: 'Inter', fontSize: 9, cellPadding: 1.8, lineColor: LINE, lineWidth: 0.12, textColor: INK },
      columnStyles: { 0: { fontStyle: 'bold', fillColor: [243, 246, 248], cellWidth: 60 } } });
    let yy = doc.lastAutoTable.finalY + 8; font('bold', 11, NAVY); doc.text(R.vtx.title, MG, yy);
    doc.autoTable({ startY: yy + 3, head: [R.vtx.cols.map((c) => c.t)], body: R.vtx.rows.map((r) => r.map((v, i) => cellTxt(v, R.vtx.cols[i]))), margin: { left: MG }, theme: 'grid', tableWidth: 260,
      styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.5, lineColor: LINE, lineWidth: 0.12, textColor: INK }, headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 } });
    ty = doc.lastAutoTable.finalY + 8;
    table(R.holes); table(R.seams); table(R.picks);
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); font('normal', 7.5, GRAY); doc.text(t('sec.title', R.name) + ' · ' + R.date + ' · ' + i + ' / ' + n, PW - MG, PH - 6, { align: 'right' }); }
    saveBlob(doc.output('blob'), R.file + '.pdf');
  }
  /* ---------- Word (.docx) ---------- */
  async function repDocx(R, IM) {
    await loadLib('docx');
    const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, PageOrientation, ShadingType, Footer, PageNumber, TableLayoutType, BorderStyle } = window.docx;
    const FONT = 'Arial', tw = (mm) => Math.round(mm * 56.6929), CWmm = 297 - 30, CW = tw(CWmm), PX = (mm) => Math.round(mm * 96 / 25.4);
    const run = (text, o) => { o = o || {}; return new TextRun({ text: String(text == null ? '' : text), bold: o.b, size: o.size || 18, color: o.color, font: FONT }); };
    const para = (children, o) => { o = o || {}; return new Paragraph({ children, alignment: o.align, spacing: o.spacing || { after: 60 }, keepNext: o.keepNext }); };
    const thin = { style: BorderStyle.SINGLE, size: 4, color: 'D5DCE3' };
    const tcell = (txt, o) => new TableCell({ width: { size: o.w, type: WidthType.DXA }, shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined, margins: { top: 40, bottom: 40, left: 70, right: 70 },
      borders: { top: thin, bottom: thin, left: thin, right: thin }, children: [new Paragraph({ alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [run(txt, { b: o.b, size: o.size || 16, color: o.color })] })] });
    const table = (tb) => {
      const ws = tb.cols.map((c) => Math.round(CW / tb.cols.length));
      return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED,
        rows: [new TableRow({ tableHeader: true, children: tb.cols.map((c, i) => tcell(c.t, { b: true, fill: '0C2839', color: 'FFFFFF', w: ws[i], right: !!c.k, size: 15 })) })]
          .concat(tb.rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((v, i) => tcell(cellTxt(v, tb.cols[i]), { w: ws[i], right: !!tb.cols[i].k, fill: ri % 2 ? 'F8FAFB' : undefined })) }))) });
    };
    const image = (img, wmm, hmax) => { let w = wmm, h = w * img.h / img.w; if (hmax && h > hmax) { h = hmax; w = h * img.w / img.h; } return new ImageRun({ type: 'png', data: img.data, transformation: { width: PX(w), height: PX(h) } }); };
    const H = (txt) => para([run(txt, { b: true, size: 26, color: '0C2839' })], { spacing: { before: 240, after: 100 }, keepNext: true });
    const kids = [para([run(t('sec.title', R.name), { b: true, size: 34, color: '0C2839' })]), para([run('RegaPro · ' + t('crumb') + ' · ' + R.date, { size: 17, color: '5B6670' })], { spacing: { after: 120 } })];
    const iw = [Math.round(CW * 0.25), Math.round(CW * 0.75)];
    kids.push(new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: iw, layout: TableLayoutType.FIXED, rows: R.info.map((p) => new TableRow({ children: [tcell(p[0], { b: true, w: iw[0], fill: 'F3F6F8' }), tcell(p[1], { w: iw[1] })] })) }));
    kids.push(H(t('r.hSection')), para([image(IM.img, CWmm, 100)]));
    const leg = [run(t('r.legend') + ':  ', { b: true, size: 16 })];
    R.shown.forEach((s) => leg.push(new TextRun({ text: '■ ', color: SEAM_COLOR[s].slice(1), size: 20, font: FONT }), run(s + '   ', { size: 16 })));
    leg.push(run('|  ' + t('sec.col', t('cb.' + R.col)) + ':  ', { b: true, size: 16 }));
    R.legend.forEach(([c, l]) => leg.push(new TextRun({ text: '■ ', color: c.slice(1), size: 20, font: FONT }), run(l + '   ', { size: 16 })));
    kids.push(para(leg, { spacing: { after: 60 } }), para([run(t('sec.scale', IM.ve) + ' · ' + t('sec.note'), { size: 15, color: '5B6670' })], { spacing: { after: 120 } }));
    kids.push(H(t('r.hPlan')), para([image(IM.plan, 140)]));
    if (IM.v3d) kids.push(H(t('r.v3dTitle')), para([run(t('r.v3dNote'), { size: 15, color: '5B6670' })]), para([image(IM.v3d, CWmm, 160)]));
    [R.vtx, R.holes, R.seams, R.picks].forEach((tb) => { if (!tb.rows.length) return; kids.push(H(tb.title), table(tb)); });
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(t('sec.title', R.name) + ' · ' + R.date + ' · ', { size: 15, color: '5B6670' }), new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 15, color: '5B6670', font: FONT })] })] });
    const doc = new Document({ creator: 'RegaPro', title: t('sec.title', R.name), styles: { default: { document: { run: { font: FONT, size: 18 } } } },
      sections: [{ properties: { page: { size: { width: tw(210), height: tw(297), orientation: PageOrientation.LANDSCAPE }, margin: { top: tw(14), bottom: tw(14), left: tw(15), right: tw(15) } } }, footers: { default: footer }, children: kids }] });
    saveBlob(await Packer.toBlob(doc), R.file + '.docx');
  }
  /* ---------- Excel (.xlsx): зураг + бүх хүснэгт ---------- */
  async function repXlsx(R, IM) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839';
    const sheet = (title, tb) => {
      const ws = wb.addWorksheet(title.slice(0, 31).replace(/[[\]:*?/\\]/g, ' '), { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.columns = tb.cols.map((c) => ({ header: c.t, width: Math.max(11, Math.min(40, c.t.length + 4)), style: c.k ? { numFmt: c.k === 'int' ? '#,##0' : c.d === 0 ? '#,##0' : '#,##0.' + '0'.repeat(c.d) } : {} }));
      ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true }; });
      ws.getRow(1).height = 30;
      tb.rows.forEach((r) => ws.addRow(r.map((v) => (v == null || v === '' ? null : v))));
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: tb.cols.length } };
      return ws;
    };
    const ws0 = wb.addWorksheet(t('r.xMain'));
    ws0.getColumn(1).width = 28; ws0.getColumn(2).width = 70;
    ws0.getCell('A1').value = t('sec.title', R.name); ws0.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    ws0.getCell('A2').value = 'RegaPro · ' + t('crumb') + ' · ' + R.date; ws0.getCell('A2').font = { color: { argb: 'FF5B6670' } };
    R.info.concat([[t('sec.ve'), '×' + IM.ve]]).forEach((p, i) => { const r = ws0.getRow(4 + i); r.getCell(1).value = p[0]; r.getCell(1).font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6F8' } }; r.getCell(2).value = p[1]; r.getCell(2).alignment = { wrapText: true }; });
    const rImg = 4 + R.info.length + 2;
    const id1 = wb.addImage({ base64: IM.img.dataUrl, extension: 'png' }), w1 = 1100;
    ws0.addImage(id1, { tl: { col: 0, row: rImg }, ext: { width: w1, height: Math.round(w1 * IM.img.h / IM.img.w) } });
    const rPlan = rImg + Math.ceil(w1 * IM.img.h / IM.img.w / 20) + 2;
    const id2 = wb.addImage({ base64: IM.plan.dataUrl, extension: 'png' });
    ws0.addImage(id2, { tl: { col: 0, row: rPlan }, ext: { width: 540, height: 384 } });
    if (IM.v3d) {
      const w3 = wb.addWorksheet('3D'); w3.getCell('A1').value = t('r.v3dTitle'); w3.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
      w3.getCell('A2').value = t('r.v3dNote'); w3.getCell('A2').font = { color: { argb: 'FF5B6670' } };
      const id3 = wb.addImage({ base64: IM.v3d.dataUrl, extension: 'png' }), ww = 1200;
      w3.addImage(id3, { tl: { col: 0, row: 3 }, ext: { width: ww, height: Math.round(ww * IM.v3d.h / IM.v3d.w) } });
    }
    sheet(t('r.xVtx'), R.vtx); sheet(t('r.xHoles'), R.holes); sheet(t('r.xSeams'), R.seams); sheet(t('r.xPicks'), R.picks);
    if (R.ivs.rows.length) sheet(t('r.xIv'), R.ivs);
    sheet(t('r.xProf'), R.prof);
    if (R.faults.rows.length) sheet(t('r.xFault'), R.faults);
    saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), R.file + '.xlsx');
  }
  /* ---------- CSV: профиль (гадарга + давхаргын тааз/суурь) ---------- */
  function repCsv(R) {
    const esc = (v) => { if (v == null) return ''; const s = typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const lines = [R.prof.cols.map((c) => esc(c.t)).join(',')].concat(R.prof.rows.map((r) => r.map(esc).join(',')));
    saveBlob(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), R.file + '_profile.csv');
  }
  /* ---------- DXF (AutoCAD R12): X = зай (м), Y = өндөр (м), 1:1 ---------- */
  const ACI = [[1, 255, 0, 0], [2, 255, 255, 0], [3, 0, 255, 0], [4, 0, 255, 255], [5, 0, 0, 255], [6, 255, 0, 255], [8, 128, 128, 128], [9, 192, 192, 192], [10, 255, 0, 0], [30, 255, 127, 0], [40, 255, 191, 0],
    [50, 255, 255, 0], [70, 127, 255, 0], [90, 0, 255, 0], [110, 0, 255, 127], [130, 0, 255, 255], [140, 0, 191, 255], [150, 0, 127, 255], [170, 0, 0, 255], [190, 127, 0, 255], [210, 255, 0, 255],
    [230, 255, 0, 127], [250, 51, 51, 51], [251, 80, 80, 80], [252, 105, 105, 105], [253, 130, 130, 130], [254, 190, 190, 190], [255, 255, 255, 255], [32, 189, 94, 0], [34, 129, 64, 0], [42, 255, 223, 127], [52, 255, 255, 127], [92, 127, 255, 127], [152, 127, 191, 255], [212, 255, 127, 255]];
  const aci = (hex) => { const [r, g, b] = hexRgb(hex); let best = 7, bd = Infinity; ACI.forEach(([c, R2, G, B]) => { const d = (r - R2) ** 2 + (g - G) ** 2 + (b - B) ** 2; if (d < bd) { bd = d; best = c; } }); return best; };
  const dxfTxt = (s) => String(s).replace(/[^\x20-\x7e]/g, (ch) => '\\U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
  function repDxf(R) {
    const D = SEC.data, out = [], L = (layer) => layer.replace(/[^A-Za-z0-9_-]/g, '_');
    const g = (c, v) => out.push(String(c), String(v));
    const n2 = (v) => (Math.round(v * 1000) / 1000).toString();
    const layers = new Map([['TERRAIN', 34], ['HOLE', 8], ['HOLE_TEXT', 250], ['FAULT', 1], ['OUTCROP', 250], ['FRAME', 8], ['TEXT', 250]]);
    R.shown.forEach((s) => layers.set('SEAM_' + s, aci(SEAM_COLOR[s])));
    if (R.col !== 'status') layers.set('LOG_' + R.col.toUpperCase(), 7);
    ((SEC.cur && SEC.cur.an) || []).forEach((a) => layers.set('ANNO_' + a.t.toUpperCase(), aci(ANNO[a.t].c)));
    const zs = D.samples.filter((q) => q.z != null), rng = secRange(D), th = Math.max(2, (rng.zTop - rng.zBot) / 80);
    g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1009'); g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'TABLES'); g(0, 'TABLE'); g(2, 'LTYPE'); g(70, 1); g(0, 'LTYPE'); g(2, 'CONTINUOUS'); g(70, 0); g(3, 'Solid line'); g(72, 65); g(73, 0); g(40, '0.0'); g(0, 'ENDTAB');
    g(0, 'TABLE'); g(2, 'LAYER'); g(70, layers.size);
    layers.forEach((c, nm) => { g(0, 'LAYER'); g(2, L(nm)); g(70, 0); g(62, c); g(6, 'CONTINUOUS'); });
    g(0, 'ENDTAB'); g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'ENTITIES');
    const pline = (layer, pts, closed, color) => { g(0, 'POLYLINE'); g(8, L(layer)); if (color) g(62, color); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, closed ? 1 : 0); pts.forEach(([x, y]) => { g(0, 'VERTEX'); g(8, L(layer)); g(10, n2(x)); g(20, n2(y)); g(30, 0); }); g(0, 'SEQEND'); };
    const line = (layer, x1, y1, x2, y2, color) => { g(0, 'LINE'); g(8, L(layer)); if (color) g(62, color); g(10, n2(x1)); g(20, n2(y1)); g(30, 0); g(11, n2(x2)); g(21, n2(y2)); g(31, 0); };
    const text = (layer, x, y, h, s, rot, align) => { g(0, 'TEXT'); g(8, L(layer)); g(10, n2(x)); g(20, n2(y)); g(30, 0); g(40, n2(h)); g(1, dxfTxt(s)); if (rot) g(50, rot); if (align) { g(72, align); g(11, n2(x)); g(21, n2(y)); g(31, 0); } };
    pline('TERRAIN', zs.map((q) => [q.s, q.z]));
    D.seams.filter((sm) => R.shown.includes(sm.s)).forEach((sm) => sm.runs.forEach((run) => {
      if (run.length < 2) return;
      pline('SEAM_' + sm.s, run.map((q) => [q.s, q.top]).concat(run.slice().reverse().map((q) => [q.s, q.bot])), true);
      const q = run[Math.floor(run.length / 2)]; text('SEAM_' + sm.s, q.s, (q.top + q.bot) / 2, th * 0.8, sm.s, 0, 1);
    }));
    const cw = Math.max(4, D.L / 250);
    R.hs.forEach((o) => {
      const top = o.xz(0), bot = o.xz(o.depth || 1);
      line('HOLE', top[0], top[1], bot[0], bot[1]);
      text('HOLE_TEXT', top[0] + th * 0.4, top[1] + th, th * 0.8, o.h.hole, 90);
      if (R.col !== 'status') { const Lg = LOG.by.get(o.h.hole); (Lg ? Lg[R.col] : []).forEach((r) => { const a = o.xz(r.f), b = o.xz(r.t), x = (a[0] + b[0]) / 2; pline('LOG_' + R.col.toUpperCase(), [[x - cw / 2, a[1]], [x + cw / 2, a[1]], [x + cw / 2, b[1]], [x - cw / 2, b[1]]], true, aci(grpColor(R.col, r.g))); }); }
    });
    ((SEC.cur && SEC.cur.an) || []).forEach((a) => {
      const ly = 'ANNO_' + a.t.toUpperCase();
      if (a.t === 'text') { text(ly, a.p[0][0], a.p[0][1], th * 0.9, a.l); return; }
      pline(ly, a.p); if (a.l) { const q = anMid(a.p); text(ly, q[0], q[1] + th * 0.5, th * 0.8, a.l, 0, 1); }
    });
    D.faults.forEach((s) => { let z = rng.zTop, best = Infinity; zs.forEach((q) => { if (Math.abs(q.s - s) < best) { best = Math.abs(q.s - s); z = q.z; } }); line('FAULT', s, z, s, rng.zBot); text('FAULT', s + th * 0.3, z - th * 1.5, th * 0.7, t('sec.fault')); });
    if (R.ocRow) {
      D.oc.iv.forEach(([a0, b0]) => { const q = [[a0, secZAt(D, a0)]].concat(zs.filter((p) => p.s > a0 && p.s < b0).map((p) => [p.s, p.z]), [[b0, secZAt(D, b0)]]).filter((p) => p[1] != null); if (q.length >= 2) pline('OUTCROP', q); });
      D.oc.pt.forEach((s) => { const z = secZAt(D, s); if (z != null) line('OUTCROP', s, z, s, z - th); });
    }
    // Хүрээ, тэнхлэг
    pline('FRAME', [[0, rng.zBot], [D.L, rng.zBot], [D.L, rng.zTop], [0, rng.zTop]], true);
    const zStep = niceStep(rng.zTop - rng.zBot, 8), sStep = niceStep(D.L, 10);
    for (let z = Math.ceil(rng.zBot / zStep) * zStep; z <= rng.zTop; z += zStep) { line('FRAME', -th, z, 0, z); text('TEXT', -th * 1.4, z - th * 0.35, th * 0.7, nf0.format(z).replace(/,/g, ' '), 0, 2); }
    for (let s = 0; s <= D.L + 1e-6; s += sStep) { line('FRAME', s, rng.zBot, s, rng.zBot - th); text('TEXT', s, rng.zBot - th * 2.4, th * 0.7, nf0.format(s).replace(/,/g, ' '), 0, 1); }
    text('TEXT', 0, rng.zTop + th * 1.2, th * 1.3, curN()); text('TEXT', D.L, rng.zTop + th * 1.2, th * 1.3, curN() + '′', 0, 2);
    text('TEXT', 0, rng.zTop + th * 3.4, th * 1.5, t('sec.title', R.name) + ' · ' + R.date);
    text('TEXT', 0, rng.zBot - th * 5, th * 0.8, t('r.dxfNote'));
    g(0, 'ENDSEC'); g(0, 'EOF');
    saveBlob(new Blob([out.join('\r\n') + '\r\n'], { type: 'application/dxf' }), R.file + '.dxf');
  }
  // Бүх зүсэлтийн байршил (нүүр хуудсанд)
  function overviewSvg(W, H, vis) {
    const all = vis.flatMap((it) => it.pts), F = secFrame(all.length >= 2 ? all : all.concat(all)), pad = 40;
    const P = vis.map((it) => it.pts.map((p) => F.toXY(p[0], p[1]))), flat = P.flat();
    const x0 = Math.min(...flat.map((p) => p[0])) - 150, x1 = Math.max(...flat.map((p) => p[0])) + 150, y0 = Math.min(...flat.map((p) => p[1])) - 150, y1 = Math.max(...flat.map((p) => p[1])) + 150;
    const k = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const X = (x) => W / 2 + (x - cx) * k, Y = (y) => H / 2 - (y - cy) * k, inside = (p) => X(p[0]) > 0 && X(p[0]) < W && Y(p[1]) > 0 && Y(p[1]) < H;
    const svg = S('svg', { xmlns: SVGNS, width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'font-family': "Inter, 'Segoe UI', Arial, sans-serif" });
    S('rect', { width: W, height: H, fill: '#fbfcfd', stroke: '#8d99a4' }, svg);
    HOLES.forEach((h) => { if (h.lon == null) return; const p = F.toXY(h.lon, h.lat); if (inside(p)) S('circle', { cx: X(p[0]), cy: Y(p[1]), r: 2.8, fill: ST_COLOR[h.status] || '#9aa4ad', stroke: '#fff', 'stroke-width': 0.8 }, svg); });
    vis.forEach((it, i) => {
      const q = P[i];
      S('polyline', { points: q.map((p) => X(p[0]) + ',' + Y(p[1])).join(' '), fill: 'none', stroke: it.c, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      [[q[0], it.n], [q[q.length - 1], it.n + '′']].forEach(([p, l]) => S('text', { x: X(p[0]), y: Y(p[1]) - 7, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: it.c, stroke: '#fff', 'stroke-width': 3.2, 'paint-order': 'stroke' }, svg, l));
    });
    const nx = W - 28, ny = 22;
    S('path', { d: `M${nx},${ny}L${nx - 8},${ny + 22}L${nx},${ny + 16}L${nx + 8},${ny + 22}Z`, fill: '#0c2839' }, svg);
    S('text', { x: nx, y: ny + 36, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#0c2839' }, svg, 'N');
    const sb = niceStep((W - 2 * pad) / k, 3), sw = sb * k;
    S('rect', { x: pad - 20, y: H - 24, width: sw, height: 5, fill: '#0c2839' }, svg);
    S('text', { x: pad - 20 + sw + 6, y: H - 19, 'font-size': 10.5, fill: '#33404a' }, svg, sb >= 1000 ? sb / 1000 + ' ' + t('u.km') : sb + ' ' + t('u.m'));
    return svg;
  }
  // Бүх (харагдах) зүсэлтийг нэг PDF-д: нүүр хуудас (байршил + жагсаалт), дараа нь зүсэлт бүрийн A3 хуудас
  async function repPdfAll() {
    const vis = SEC.list.filter((x) => !x.hidden); if (!vis.length) return;
    await loadLib('jspdf'); await loadLib('autotable');
    for (const it of vis) await secData(it);
    const keepC = SEC.cur, keepD = SEC.data, keepV = SEC.view, date = localDate();
    try {
      const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: true });
      await pdfFonts(doc);
      const PW = 420, PH = 297, MG = 12, NAVY = [12, 40, 57], GRAY = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
      const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
      font('bold', 18, NAVY); doc.text(t('r.allTitle'), MG, 18);
      font('normal', 9.5, GRAY); doc.text([t('sl.n', vis.length), t('sec.buf') + ' ±' + SEC.buf + ' ' + t('u.m'), t('r.by') + ': ' + (USER || '–'), t('sec.date') + ' ' + date].join('   ·   '), MG, 24.5);
      font('normal', 9, GRAY); doc.text('RegaPro · ' + t('crumb'), PW - MG, 18, { align: 'right' });
      const ov = await svgPng(overviewSvg(900, 640, vis), 2.2);
      const ih = PH - 32 - MG, iw = Math.min(250, ih * ov.w / ov.h), ih2 = iw * ov.h / ov.w;
      doc.addImage(ov.dataUrl, 'PNG', MG, 30, iw, ih2, undefined, 'FAST');
      const rows = vis.map((it) => { SEC.cur = it; SEC.data = it.data; const hs = it.data.holes.filter((o) => o.d <= SEC.buf).sort((a, b) => a.s - b.s);
        return [secNm(it), fmtLen(it.data.L), String(hs.length), hs.map((o) => o.h.hole).join(', '), secCrossings(it).map((x) => secNm(x.it)).join(', ') || '–']; });
      font('bold', 11, NAVY); doc.text(t('r.tSecs'), MG + iw + 8, 34);
      doc.autoTable({ startY: 37, head: [[t('r.secCol'), t('r.len'), t('r.nholes'), t('s.holes'), t('r.cross')]], body: rows, margin: { left: MG + iw + 8, right: MG, bottom: 14 }, theme: 'grid',
        styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.5, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 20 }, 1: { halign: 'right', cellWidth: 20 }, 2: { halign: 'right', cellWidth: 16 }, 4: { cellWidth: 30 } },
        didParseCell: (c) => { if (c.section === 'body' && c.column.index === 0) c.cell.styles.textColor = hexArr(vis[c.row.index].c); } });
      for (const it of vis) {
        SEC.cur = it; SEC.data = it.data;
        const R = secReport(); R.L = it.data.L;
        const IM = await secImages(R, { no3d: true });
        doc.addPage(); await repPdf(R, IM, { doc });
      }
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) { doc.setPage(i); font('normal', 7.5, GRAY); doc.text(t('r.tSecs') + ' · ' + date + ' · ' + i + ' / ' + n, PW - MG, PH - 6, { align: 'right' }); }
      saveBlob(doc.output('blob'), 'zuselt_bugd_' + date + '.pdf');
    } finally { SEC.cur = keepC; SEC.data = keepD; SEC.view = keepV; }
  }
  const REP_FMTS = [['pdf', 'PDF', 'rf.pdf'], ['pdfall', null, 'rf.pdfall'], ['docx', 'Word', 'rf.docx'], ['xlsx', 'Excel', 'rf.xlsx'], ['csv', 'CSV', 'rf.csv'], ['dxf', 'DXF', 'rf.dxf'], ['png', 'PNG', 'rf.png'], ['svg', 'SVG', 'rf.svg'], ['v3d', '3D', 'rf.v3d']];
  async function runReport(kind) {
    if (!SEC.data && kind !== 'pdfall') return;
    const btn = $('secRep'); btn.disabled = true; const lbl = btn.querySelector('span'); const old = lbl.textContent; lbl.textContent = t('r.busy');
    try {
      if (kind === 'pdfall') await repPdfAll();
      else if (kind === 'png' || kind === 'svg') exportSection(kind);
      else if (kind === 'v3d') { const im = await view3dImage(); saveBlob(new Blob([im.data], { type: 'image/png' }), 'zuselt_3D_' + localDate() + '.png'); }
      else {
        const R = secReport(); R.L = SEC.data.L;
        if (kind === 'csv') repCsv(R);
        else if (kind === 'dxf') repDxf(R);
        else { const IM = await secImages(R); if (kind === 'pdf') await repPdf(R, IM); else if (kind === 'docx') await repDocx(R, IM); else await repXlsx(R, IM); }
      }
    } catch (e) { console.warn('report', e); alertMsg(t('r.err', (e && e.message) || e)); }
    lbl.textContent = old; btn.disabled = false;
  }
  function alertMsg(s) { const lg = $('secLeg'); if (!lg) return; const w = el('span', { class: 'warn' }, lg, s); setTimeout(() => w.remove(), 6000); }
  function renderRepMenu() {
    const m = $('secRepMenu'); if (!m) return;
    m.innerHTML = '';
    REP_FMTS.forEach(([k, label, desc]) => {
      const b = el('button', { type: 'button', role: 'menuitem' }, m);
      el('b', null, b, label || t('rf.allLbl')); el('small', null, b, t(desc));
      b.addEventListener('click', () => { m.hidden = true; $('secRep').setAttribute('aria-expanded', 'false'); runReport(k); });
    });
  }

  // Газрын зураг ба рельефийн удирдлага
  function renderSurface() {
    const g = $('bmGrid'); if (!g) return;
    g.innerHTML = '';
    BASEMAPS.forEach((id) => {
      const b = el('button', { type: 'button', class: 'bm bm-' + id, role: 'radio', 'aria-checked': String(id === SF.bm) }, g);
      el('i', null, b); el('span', null, b, t('bm.' + id)); b.title = t('bm.' + id);
      b.addEventListener('click', () => setBasemap(id));
    });
    if ($('bmName')) $('bmName').textContent = t('bm.' + SF.bm);
    const ex = $('exSeg'); ex.innerHTML = '';
    [1, 1.5, 2, 3].forEach((v) => { const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(v === EX) }, ex, '×' + v); b.addEventListener('click', () => setExag(v)); });
    $('exNote').hidden = EX === 1; $('exNote').textContent = t('exag.note', EX);
    $('lyHs').checked = SF.hs; $('lyCt').checked = SF.ct; $('ctInt').value = String(SF.ctInt);
    $('ctMsg').textContent = SF.ct ? CT.msg : '';
    $('ctMsg').classList.toggle('busy', CT.busy);
  }
  // Хулганы доорх хэсгийн товч мэдээлэл
  function showTip(g, x, y) {
    const tip = $('tip3'); if (!tip) return;
    const a = g && g.attributes, h = a && BYH.get(a.hole);
    if (!h) { tip.hidden = true; return; }
    tip.innerHTML = '';
    el('b', null, tip, h.hole);
    const row = el('div', null, tip);
    if (a.kind === 'frac') {
      el('i', { style: 'background:' + FR_COLOR[a.cls] }, row); row.appendChild(document.createTextNode(t('fr.tip', fmt(a.d))));
      el('div', { class: 'd' }, tip, t('fr.dip', fmt(a.dip, 0), fmt(a.az, 0)));
    } else if (a.g != null && a.f != null) {
      const col = LOG_COLS.find((c) => L_LOG[c] && L_LOG[c].visible) || COLOR_BY;
      el('i', { style: 'background:' + grpColor(col, a.g) }, row);
      const nm = col === 'zone' ? a.code + (a.g !== 'OT' && a.code.toUpperCase() === a.g ? ' — ' + grpName(col, a.g) : '')
        : (a.code || '?') + (lname(a.g) ? ' — ' + a.code.split('/').map((c) => lname(c) || c).join(' / ') : '');
      row.appendChild(document.createTextNode(nm));
      el('div', { class: 'd' }, tip, fmt(a.f) + '–' + fmt(a.t) + ' ' + t('u.m') + ' · ' + fmt(a.t - a.f) + ' ' + t('u.m') + (a.below ? ' · ' + t('tip.plan') : ''));
    } else {
      el('i', { style: 'background:' + ST_COLOR[h.status] }, row); row.appendChild(document.createTextNode(t('st.' + h.status)));
      const parts = []; if (h.drilled) parts.push(fmt(h.drilled) + ' ' + t('u.m') + ' ' + t('tip.drill')); if (h.planned) parts.push(fmt(h.planned, 0) + ' ' + t('u.m') + ' ' + t('tip.plan'));
      if (parts.length) el('div', { class: 'd' }, tip, parts.join(' · '));
    }
    placeTip(tip, x, y);
  }
  function placeTip(tip, x, y) {
    tip.hidden = false;
    const sc = tip.parentNode.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.min(x + 14, sc.width - tw - 8) + 'px'; tip.style.top = Math.max(8, y - th - 12) + 'px';
  }
  function showSeamTip(hit, x, y) {
    const tip = $('tip3'); if (!tip) return;
    const a = hit.graphic.attributes, M = SEAM.models.find((m) => m.s === a.seam);
    tip.innerHTML = '';
    el('b', null, tip, t('sm.tipH', a.seam));
    const row = el('div', null, tip); el('i', { style: 'background:' + SEAM_COLOR[a.seam] }, row);
    row.appendChild(document.createTextNode(t('sm.tip', a.n) + (M ? ' · ' + t('sm.thk', fmt(M.thkMed)) : '')));
    const z = hit.mapPoint && hit.mapPoint.z != null ? hit.mapPoint.z / EX : null;
    if (z != null && isFinite(z)) el('div', { class: 'd' }, tip, t('sm.elev', nf0.format(z)));
    placeTip(tip, x, y);
  }
  function debounce(fn, ms) { let tm = null; return (...a) => { clearTimeout(tm); tm = setTimeout(() => fn(...a), ms); }; }
  function visibleHoles() { return HOLES.filter((h) => !F.exSt.has(h.status)); }
  /* ---- Ажлын талбайгаар хязгаарлах: гадна талыг бараан маскаар бүрхэж, гадна цооногийг 3D-ээс нууна (жагсаалтад үлдэнэ) ---- */
  const CLIP = { ring: null, layer: null, on: store.get('clip', true) !== false };
  const inRingLL = (R0, x, y) => { let c = false; for (let i = 0, j = R0.length - 1; i < R0.length; j = i++) { const [xi, yi] = R0[i], [xj, yj] = R0[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const clipOut = () => (CLIP.on && CLIP.ring ? HOLES.filter((h) => h.lon != null && !inRingLL(CLIP.ring, h.lon, h.lat)).map((h) => h.hole) : []);
  // Хязгаар: хэрэглэгчийн зурсан тэгш өнцөгт (2026-12-05; лицензийн хүрээ + баруун тийш ~1.5 км) — [баруун, өмнөд, зүүн, хойд] (WGS84)
  const CLIP_BOX = [105.3320, 43.5891, 105.4814, 43.6583];
  function loadClip() {
    if (!VIEW || CLIP.layer || window.V3_FIXTURE) return;
    const [bx0, by0, bx1, by1] = CLIP_BOX;
    CLIP.ring = [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1], [bx0, by0]];   // цагийн зүүний эсрэг = нүх
    const m = 0.8, outer = [[bx0 - m, by0 - m], [bx0 - m, by1 + m], [bx1 + m, by1 + m], [bx1 + m, by0 - m], [bx0 - m, by0 - m]];   // цагийн зүүний дагуу = гадна хүрээ
    CLIP.layer = new ESRI.GraphicsLayer({ elevationInfo: { mode: 'on-the-ground' }, listMode: 'hide' });
    CLIP.layer.add(new ESRI.Graphic({ geometry: new ESRI.Polygon({ rings: [outer, CLIP.ring], spatialReference: { wkid: 4326 } }), symbol: { type: 'simple-fill', color: [12, 33, 49, 1], outline: { color: [255, 255, 255, 0.55], width: 1 } } }));
    CLIP.layer.visible = CLIP.on && !SEC.slice.on;
    MAP.add(CLIP.layer);
    // Маск үргэлж хамгийн дээр байна (газарт наалттай давхаргуудыг бүрхэнэ)
    MAP.layers.on('change', () => { const i = MAP.layers.indexOf(CLIP.layer); if (i >= 0 && i !== MAP.layers.length - 1) MAP.reorder(CLIP.layer, MAP.layers.length - 1); });
    const row = $('clipRow'); if (row) row.hidden = false;
    applyFilter();
  }
  function setClip(on) { CLIP.on = !!on; store.set('clip', CLIP.on); if (CLIP.layer) CLIP.layer.visible = CLIP.on && !SEC.slice.on; applyFilter(); }
  function applyFilter() {
    if (!L_COLLAR) return;
    const sts = ST_ORDER.filter((k) => !F.exSt.has(k));
    const cx = [...new Set(cutHoles().concat(clipOut()))], w = (sts.length ? "status IN ('" + sts.join("','") + "')" : '1=0') + (cx.length ? " AND hole NOT IN ('" + cx.map((h) => String(h).replace(/'/g, "''")).join("','") + "')" : '');
    L_COLLAR.definitionExpression = w;
    L_TRACE.definitionExpression = w + ($('lyPlan').checked ? '' : " AND kind <> 'plan'");
    if (L_FRAC) { L_FRAC.definitionExpression = w; L_FRAC.visible = !!($('lyFrac') && $('lyFrac').checked); }
    LOG_COLS.forEach((c) => {
      if (!L_LOG[c]) return;
      const ex = F.exG[c], st = LOG.stats[c];
      const show = st ? [...st.groups.keys()].filter((g) => !ex.has(g)) : [];
      L_LOG[c].definitionExpression = w + (ex.size ? (show.length ? " AND g IN ('" + show.map((g) => g.replace(/'/g, "''")).join("','") + "')" : ' AND 1=0') : '');
    });
  }
  // Бүх цооногийг багтаасан камер: төвөөс өнцгөөр, хүрээний өргөн ба гүнээр зай тооцно
  function frameAll(tilt) {
    const out = new Set(clipOut()), vh0 = visibleHoles().filter((h) => h.lon != null), vh = vh0.some((h) => !out.has(h.hole)) ? vh0.filter((h) => !out.has(h.hole)) : vh0; if (!vh.length || !VIEW) return;
    const xs = vh.map((h) => h.lon), ys = vh.map((h) => h.lat);
    const cLon = (Math.min(...xs) + Math.max(...xs)) / 2, cLat = (Math.min(...ys) + Math.max(...ys)) / 2, kx = 111320 * Math.cos(cLat * Math.PI / 180);
    const W = Math.max((Math.max(...xs) - Math.min(...xs)) * kx, (Math.max(...ys) - Math.min(...ys)) * 111320, 600);
    const top = Math.max(...vh.map((h) => h.gz || 0)) * EX, bot = Math.min(...vh.map((h) => (h.gz || 0) - Math.max(h.drilled || 0, h.planned || 0))) * EX;
    const T = tilt == null ? 60 : tilt, H = T === 0 ? 0 : VIEW.camera.heading, cz = T > 70 ? (top + bot) / 2 : top - (top - bot) * 0.25;
    const D = Math.max(W * 1.35, T > 70 ? (top - bot) * 1.9 : 0), tr = T * Math.PI / 180, hr = H * Math.PI / 180;
    const dh = D * Math.sin(tr), dz = D * Math.cos(tr);
    const pos = { x: cLon - dh * Math.sin(hr) / kx, y: cLat - dh * Math.cos(hr) / 111320, z: cz + dz, spatialReference: { wkid: 4326 } };
    return VIEW.goTo({ position: pos, heading: H, tilt: T }, { duration: 1400 }).catch(() => {});
  }
  function flyTo(h) {
    if (!VIEW || h.lon == null) return;
    const { Point } = ESRI;
    const d = Math.max(h.drilled || 0, h.planned || 0, 150);
    const b = endPoint(h, d);
    VIEW.goTo({ target: [new Point({ x: h.lon, y: h.lat, z: h.gz * EX, spatialReference: { wkid: 4326 } }), new Point({ x: b[0], y: b[1], z: b[2], spatialReference: { wkid: 4326 } })], tilt: 72 }, { duration: 1500 }).catch(() => {});
  }
  function select(hole, fly) {
    closeOcPopup();
    SEL = hole && BYH.has(hole) ? hole : null;
    HL.forEach((x) => x.remove()); HL = [];
    const h = SEL && BYH.get(SEL);
    if (h && TAB !== 'holes' && !SEC.drawing) setTab('holes');
    if (h && LV.c && h.oidC) {
      HL.push(LV.c.highlight([h.oidC])); if (h.oidT.length) HL.push(LV.t.highlight(h.oidT));
      const c = COLOR_BY; if (LOG_COLS.includes(c) && LV[c] && h.seg && h.seg[c] && h.seg[c].length) HL.push(LV[c].highlight(h.seg[c]));
    }
    renderCard(); renderList();
    history.replaceState(null, '', SEL ? '#' + SEL : location.pathname + location.search);
    if (h && fly) flyTo(h);
    if (SEL) { const b = document.querySelector('#hList button[aria-current=true]'); if (b) b.scrollIntoView({ block: 'nearest' }); }
  }

  /* ---------------- Хажуугийн хэсэг ---------------- */
  // Зүүн самбарын табууд: Газар / Цооног / Геологи / Зүсэлт (сүүлд нээснийг санана)
  const TABS = ['map', 'holes', 'geo', 'sec'];
  // ?tab=sec гэх мэт: зүүн цэсний «Зүсэлт»-ээс шууд тухайн табыг нээнэ
  const Q_TAB = (() => { try { const q = new URLSearchParams(location.search).get('tab'); return TABS.includes(q) ? q : null; } catch (e) { return null; } })();
  let TAB = Q_TAB || (TABS.includes(store.get('tab', 'map')) ? store.get('tab', 'map') : 'map'), LG_ALL = false;
  function setTab(k, focus) {
    if (!TABS.includes(k)) return;
    TAB = k; store.set('tab', k);
    document.querySelectorAll('.stabs [role=tab]').forEach((b) => { const on = b.dataset.tab === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    document.querySelectorAll('.tpane').forEach((p) => { p.hidden = p.dataset.pane !== k; });
  }
  function renderTabBadges() {
    document.querySelectorAll('.stabs [role=tab]').forEach((b) => { const s = b.querySelector('span'); if (s) b.title = s.textContent; });
    if ($('sideTog')) setSideMin(SIDE_MIN); fsUpdate();
    const a1 = $('tbHoles'), a2 = $('tbSecs');
    if (a1) { const n = visibleHoles().filter((h) => h.lon != null).length; a1.textContent = n ? String(n) : ''; a1.hidden = !n; }
    if (a2) { const n = SEC.list.length; a2.textContent = n ? String(n) : ''; a2.hidden = !n; }
  }
  // Самбарыг хураах: зөвхөн табын тэмдгүүд үлдэнэ (sideMin-д санана)
  let SIDE_MIN = Q_TAB ? false : store.get('sideMin', false) === true;
  function setSideMin(on) {
    SIDE_MIN = !!on; store.set('sideMin', SIDE_MIN);
    const v = document.querySelector('.v3'); if (v) v.classList.toggle('side-min', SIDE_MIN);
    const b = $('sideTog'); if (b) { const s = t(SIDE_MIN ? 'side.open' : 'side.close'); b.setAttribute('aria-expanded', String(!SIDE_MIN)); b.title = s; b.setAttribute('aria-label', s); }
    spDock();
  }
  // Бүтэн дэлгэц: 3D талбай (зүсэлтийн самбартайгаа). Fullscreen API байхгүй бол CSS-ээр дэлгэцийг дүүргэнэ
  const FS = { fake: false, btn: null };
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || FS.fake;
  function fsUpdate() {
    spDock();
    const b = FS.btn; if (!b) return; const on = fsOn(), s = t(on ? 'fs.off' : 'fs.on');
    b.title = s; b.setAttribute('aria-label', s); b.setAttribute('aria-pressed', String(on));
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (on ? '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>') + '</svg>';
  }
  function setFs(on) {
    const sc = document.querySelector('.v3 .scene'); if (!sc) return;
    const real = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    const fake = () => { if (real() || FS.fake) return; FS.fake = true; sc.classList.add('fs-fake'); fsUpdate(); };
    if (on) {
      const req = sc.requestFullscreen || sc.webkitRequestFullscreen;
      // Зарим орчинд (апп доторх хөтөч) хүсэлт хариугүй өнгөрдөг → 0.7 с-ийн дараа цонхыг дүүргэнэ
      if (req) { try { Promise.resolve(req.call(sc)).catch(fake); } catch (e) { fake(); } setTimeout(fake, 700); }
      else fake();
    } else {
      if (FS.fake) { FS.fake = false; sc.classList.remove('fs-fake'); }
      if (real()) { const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) Promise.resolve(ex.call(document)).catch(() => {}); }
    }
    fsUpdate();
  }
  function addFsButton() {
    if (!VIEW || FS.btn) return;
    const b = document.createElement('div');
    b.className = 'esri-widget--button esri-widget esri-interactive fsbtn'; b.setAttribute('role', 'button'); b.tabIndex = 0;
    b.addEventListener('click', () => setFs(!fsOn()));
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFs(!fsOn()); } });
    FS.btn = b; fsUpdate(); VIEW.ui.add(b, { position: 'top-right', index: 0 });
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => { if ((document.fullscreenElement || document.webkitFullscreenElement) && FS.fake) { FS.fake = false; const sc = document.querySelector('.v3 .scene'); if (sc) sc.classList.remove('fs-fake'); } fsUpdate(); }));
  function wireTabs() {
    const bs = [...document.querySelectorAll('.stabs [role=tab]')];
    bs.forEach((b, i) => {
      b.addEventListener('click', () => { if (SIDE_MIN) setSideMin(false); setTab(b.dataset.tab); });
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        e.preventDefault(); setTab(bs[(i + d + bs.length) % bs.length].dataset.tab, true);
      });
    });
    setTab(TAB);
    const tg = $('sideTog'); if (tg) tg.addEventListener('click', () => setSideMin(!SIDE_MIN));
    setSideMin(SIDE_MIN);
  }
  function renderStatus() {
    const box = $('stList'); box.innerHTML = '';
    const cnt = {}; HOLES.forEach((h) => { cnt[h.status] = (cnt[h.status] || 0) + 1; });
    ST_ORDER.filter((k) => cnt[k]).forEach((k) => {
      const lab = el('label', { class: 'chip' }, box);
      const cb = el('input', { type: 'checkbox' }, lab); cb.checked = !F.exSt.has(k);
      cb.addEventListener('change', () => { if (cb.checked) F.exSt.delete(k); else F.exSt.add(k); store.set('exSt', [...F.exSt]); applyFilter(); renderList(); });
      el('i', { style: 'background:' + ST_COLOR[k] }, lab); el('span', null, lab, t('st.' + k)); el('em', null, lab, String(cnt[k]));
    });
  }
  // Өнгөөр ялгах: горим сонгох товч ба тайлбар (бүлэг бүрийг асааж/унтраана)
  function renderLegend() {
    const seg = $('cbSeg'); if (!seg) return;
    seg.innerHTML = '';
    ['status'].concat(LOG_COLS, ['line']).forEach((m) => {
      const lg = LOG_COLS.includes(m);
      const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(m === COLOR_BY), disabled: lg && (LOG.state === 'none' || LOG.state === 'err') ? true : null, title: lg ? t('cb.' + m) + ' · ' + t('cbs.' + m) : m === 'line' ? t('lg.line') : null }, seg);
      el('span', null, b, t('cb.' + m)); if (lg) el('small', null, b, t('cbs.' + m));
      b.addEventListener('click', () => setColorBy(m));
    });
    const box = $('lgBox'); box.innerHTML = '';
    if (COLOR_BY === 'line') { box.hidden = false; el('div', { class: 'lgsum' }, box, t('lg.line')); return; }
    if (COLOR_BY === 'status') {
      box.hidden = !(LOG.state === 'none' || LOG.state === 'err');
      if (!box.hidden) el('div', { class: 'lgmsg' }, box, LOG.state === 'none' ? t('lg.none') : t('lg.err', LOG.err));
      return;
    }
    box.hidden = false;
    if (LOG.state !== 'ok') {
      const m = el('div', { class: 'lgmsg' }, box);
      if (LOG.state === 'loading' || LOG.state === 'idle') el('span', { class: 'spin', 'aria-hidden': 'true' }, m);
      el('span', null, m, LOG.state === 'none' ? t('lg.none') : LOG.state === 'err' ? t('lg.err', LOG.err) : t('lg.loading'));
      return;
    }
    const col = COLOR_BY, st = LOG.stats[col]; if (!st) return;
    const ex = F.exG[col];
    let items = [...st.groups.entries()];
    if (col === 'zone') items.sort((a, b) => (Z_ORDER.indexOf(a[0]) + 1 || 99) - (Z_ORDER.indexOf(b[0]) + 1 || 99));
    else items.sort((a, b) => b[1] - a[1]);
    const sub = t('cbs.' + col);
    el('div', { class: 'lgsum' }, box, sub.charAt(0).toUpperCase() + sub.slice(1) + ' · ' + t('lg.holes', st.holes, fmt(st.len, 0)));
    const list = el('div', { class: 'lglist' }, box);
    const many = items.length > 9;
    items.slice(0, many && !LG_ALL ? 7 : items.length).forEach(([g, m]) => {
      const lab = el('label', { class: 'chk' }, list);
      const cb = el('input', { type: 'checkbox' }, lab); cb.checked = !ex.has(g);
      cb.addEventListener('change', () => { if (cb.checked) ex.delete(g); else ex.add(g); store.set('exG_' + col, [...ex]); applyFilter(); });
      const sw = el('i', { class: 'sw' }, lab); sw.style.background = grpColor(col, g);
      el('b', null, lab, col === 'zone' ? (g === 'OT' ? '—' : g) : g);
      el('span', null, lab, grpName(col, g));
      el('em', null, lab, fmt(m, 0) + ' ' + t('u.m'));
    });
    const tg = el('div', { class: 'lgtog' }, box);
    const all = el('button', { type: 'button' }, tg, ex.size ? t('lg.allOn') : t('lg.allOff'));
    all.addEventListener('click', () => { if (ex.size) ex.clear(); else items.forEach(([g]) => ex.add(g)); store.set('exG_' + col, [...ex]); applyFilter(); renderLegend(); });
    if (many) { const mb = el('button', { type: 'button', 'aria-expanded': String(LG_ALL) }, tg, LG_ALL ? t('lg.less') : t('lg.more', items.length - 7)); mb.addEventListener('click', () => { LG_ALL = !LG_ALL; renderLegend(); }); }
    const nt = el('div', { class: 'lgnote' }, box);
    if (col !== 'trig') { const p = el('div', null, nt); el('i', { class: 'sw fade' }, p); p.appendChild(document.createTextNode(t('lg.fade'))); }
    const p2 = el('div', null, nt); el('i', { class: 'ln' }, p2); p2.appendChild(document.createTextNode(t('lg.thin')));
  }
  function renderList() {
    renderSecList();
    const box = $('hList'); box.innerHTML = '';
    const q = F.q.trim().toUpperCase();
    const list = visibleHoles().filter((h) => !q || h.hole.includes(q));
    const withLoc = list.filter((h) => h.lon != null), noLoc = list.filter((h) => h.lon == null);
    $('hCount').textContent = String(withLoc.length); renderTabBadges();
    if (!list.length) { el('div', { class: 'noloc' }, box, t('s.none')); return; }
    ST_ORDER.forEach((k) => {
      const g = withLoc.filter((h) => h.status === k); if (!g.length) return;
      el('div', { class: 'grp' }, box, t('st.' + k) + ' · ' + g.length);
      g.forEach((h) => {
        const b = el('button', { type: 'button', 'aria-current': h.hole === SEL ? 'true' : null }, box);
        el('i', { style: 'background:' + ST_COLOR[h.status] }, b); el('b', null, b, h.hole);
        el('small', null, b, h.drilled ? fmt(h.drilled) + (h.planned ? ' / ' + fmt(h.planned, 0) : '') + ' ' + t('u.m') : (h.planned ? fmt(h.planned, 0) + ' ' + t('u.m') : ''));
        b.addEventListener('click', () => select(h.hole, true));
      });
    });
    if (noLoc.length) el('div', { class: 'noloc' }, box, t('s.noloc', noLoc.map((h) => h.hole).join(', ')));
  }
  function renderCard() {
    const c = $('card'); c.innerHTML = '';
    const h = SEL && BYH.get(SEL); c.hidden = !h; if (!h) return;
    const x = el('button', { type: 'button', class: 'x', 'aria-label': '×' }, c, '×'); x.addEventListener('click', () => select(null));
    const hd = el('h3', null, c); el('span', null, hd, h.hole);
    const st = el('div', { class: 'st' }, c); el('i', { style: 'background:' + ST_COLOR[h.status] }, st); st.appendChild(document.createTextNode(t('st.' + h.status)));
    if (window.ETT && window.ETT.holeLinks) window.ETT.holeLinks(st, h.hole, '3d');
    const dl = el('dl', null, c);
    const row = (k, v) => { if (v == null || v === '') return; el('dt', null, dl, t(k)); el('dd', null, dl, v); };
    row('c.prog', t('pg.' + h.prog));
    row('c.planned', h.planned ? fmt(h.planned, 0) + ' ' + t('u.m') : null);
    row('c.drilled', h.drilled ? fmt(h.drilled) + ' ' + t('u.m') + (h.planned ? ' (' + Math.round(h.drilled / h.planned * 100) + '%)' : '') : null);
    const collarZ = h.z || h.gz;
    row('c.collar', collarZ ? fmt(collarZ) + ' ' + t('u.masl') : null);
    const dd = h.drilled || h.planned;
    row('c.bottom', collarZ && dd ? fmt(h.svy ? collarZ + svyAt(h.svy, dd)[2] : collarZ - dd * Math.abs(Math.sin(((h.dip != null && h.dip < 0) ? h.dip : -90) * Math.PI / 180))) + ' ' + t('u.masl') : null);
    if (!h.svy) row('c.dip', (h.dip != null ? h.dip : -90) + '° · ' + (h.az || 0) + '°');
    row('c.coord', h.lat != null ? h.lat.toFixed(5) + ', ' + h.lon.toFixed(5) : null);
    const gp = GEO3.state === 'ok' ? GEO3.by.get(h.hole) : null;
    if (gp) {
      if (gp.meta && (gp.meta.company || gp.meta.date)) row('c.geo', [gp.meta.company, gp.meta.date].filter(Boolean).join(' · '));
      if (h.svy) row('c.dev', t('c.devV', fmt(h.svy.maxTilt, 1)));
      if (gp.ac.length) { const ds = gp.ac.map((p) => p.dip); row('c.frac', t('c.fracV', gp.ac.length, fmt(Math.min(...ds), 0), fmt(Math.max(...ds), 0))); }
      if (gp.meta && gp.meta.water != null) row('c.wl', fmt(gp.meta.water) + ' ' + t('u.m'));
    }
    if (h.planned && h.drilled && (!LOG_COLS.includes(COLOR_BY) || LOG.state !== 'ok')) { const bar = el('div', { class: 'bar' }, c); const s = el('span', null, bar); s.style.width = Math.min(100, h.drilled / h.planned * 100) + '%'; s.style.background = ST_COLOR[h.status]; }
    if (LOG_COLS.includes(COLOR_BY) && LOG.state === 'ok') {
      // Гүнээр нь нимгэн багана (зүүнээс баруун тийш = дээрээс доош)
      const col = COLOR_BY, L = LOG.by.get(h.hole), rows = L ? L[col] : [];
      if (!rows.length) el('div', { class: 'lgno' }, c, t('c.noLog', t('cb.' + col)));
      else {
        const bottom = Math.max(rows[rows.length - 1].t, h.planned || 0, h.drilled || 0), reach = reachOf(h);
        el('div', { class: 'lgcap' }, c, t('c.log', t('cb.' + col)));
        const strip = el('div', { class: 'strip' }, c);
        rows.forEach((r) => { const s = el('span', null, strip); s.style.left = (r.f / bottom * 100) + '%'; s.style.width = Math.max(0.25, (r.t - r.f) / bottom * 100) + '%'; s.style.background = grpColor(col, r.g); s.title = (r.c || '?') + ' · ' + fmt(r.f) + '–' + fmt(r.t) + ' ' + t('u.m'); });
        if (col !== 'trig' && reach < bottom) { const fd = el('span', { class: 'fade' }, strip); fd.style.left = (reach / bottom * 100) + '%'; fd.style.width = ((bottom - reach) / bottom * 100) + '%'; }
        const ax = el('div', { class: 'sax' }, c); el('span', null, ax, '0'); if (col !== 'trig' && reach > 0 && reach < bottom) { const m = el('span', { class: 'mk' }, ax, fmt(reach, 0)); m.style.left = (reach / bottom * 100) + '%'; } el('span', null, ax, fmt(bottom, 0) + ' ' + t('u.m'));
        const tot = new Map(); rows.forEach((r) => tot.set(r.g, (tot.get(r.g) || 0) + r.t - r.f));
        const sum = [...tot.values()].reduce((a, b) => a + b, 0);
        const top = el('div', { class: 'lgtop' }, c);
        [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([g, m]) => { const sp = el('span', null, top); el('i', { style: 'background:' + grpColor(col, g) }, sp); sp.appendChild(document.createTextNode((col === 'zone' ? grpName(col, g) : g) + ' ' + Math.round(m / sum * 100) + '%')); });
      }
    }
    const sp = SEAM.state === 'ok' && SEAM.on ? (SEAM.picks.get(h.hole) || []) : [];
    if (sp.length) {
      el('div', { class: 'lgcap' }, c, t('c.seams'));
      const chips = el('div', { class: 'schips' }, c);
      sp.forEach((p) => { const ch = el('span', null, chips); el('i', { style: 'background:' + (SEAM_COLOR[p.s] || '#9aa4ad') }, ch); ch.appendChild(document.createTextNode(p.s.replace('?', '') + ' ' + fmt(p.f, 0) + '–' + fmt(p.t, 0))); });
    }
    el('a', { class: 'lnk', href: '../sample-log/#plan:' + encodeURIComponent(h.hole) }, c, t('c.open'));
  }
  function renderHeader() {
    const loc = HOLES.filter((h) => h.lon != null), dr = loc.filter((h) => h.drilled > 0);
    $('asof').textContent = HOLES.length ? t('asof', loc.length, dr.length, fmt(dr.reduce((a, h) => a + h.drilled, 0), 0)) : '';
  }
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    if (USER) $('userBtn').textContent = USER + ' · ' + t('signout');
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function renderAll() { const keep = OC_LAST; applyI18n(); renderHeader(); renderSurface(); renderLegend(); renderSeams(); renderStatus(); renderGlogBox(); renderList(); renderCard(); renderMeasure(); renderLayerNote(); renderSecList(); renderSecTabs(); renderSecDraw(); secMvUpd(); szUpd(); if (SEC.cmp || SEC.data) renderSection(); if (keep && VIEW) openOutcropPopup(keep); }
  function showMsg(s, spin) { const m = $('msg'); m.innerHTML = ''; if (!s) { m.style.display = 'none'; return; } m.style.display = 'flex'; if (spin) el('span', { class: 'spin', 'aria-hidden': 'true' }, m); el('span', null, m, s); }

  function wire() {
    wireTabs();
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); renderAll(); }));
    $('groundOp').addEventListener('input', (e) => { const v = +e.target.value; $('groundOut').textContent = v + '%'; store.set('groundOp', v); cutGround(); });
    $('lyLabels').addEventListener('change', (e) => { if (L_COLLAR) L_COLLAR.labelsVisible = e.target.checked; });
    $('lyHs').addEventListener('change', (e) => { SF.hs = e.target.checked; store.set('hs', SF.hs); if (HS) HS.visible = SF.hs && !SEC.slice.on; });
    $('lyCt').addEventListener('change', (e) => { SF.ct = e.target.checked; store.set('ct', SF.ct); buildContours(); });
    $('ctInt').addEventListener('change', (e) => { SF.ctInt = +e.target.value; store.set('ctInt', SF.ctInt); if (!SF.ct) { SF.ct = true; store.set('ct', true); } buildContours(); });
    $('btnMeas').addEventListener('click', () => toggleMeasure());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && FS.fake) { setFs(false); return; } if (e.key === 'Escape' && SEC.an.dr) { SEC.an.dr = null; anPreview(); anHint(); return; } if (e.key === 'Escape' && M.on) toggleMeasure(false); if (e.key === 'Escape' && SEC.drawing) toggleSection(false); if (e.key === 'Enter' && SEC.drawing && SEC.pts.length >= 2) finishSection(); });
    wireSection();
    // Хэсгүүдийг нээж/хааж байсныг санана
    document.querySelectorAll('details[data-k]').forEach((d) => {
      const v = store.get('open_' + d.dataset.k, null); if (v != null) d.open = !!v;
      d.addEventListener('toggle', () => store.set('open_' + d.dataset.k, d.open));
    });
    $('lyPlan').addEventListener('change', applyFilter);
    if ($('lyClip')) { $('lyClip').checked = CLIP.on; $('lyClip').addEventListener('change', (e) => setClip(e.target.checked)); }
    if ($('lyFrac')) { $('lyFrac').checked = store.get('frac', true) !== false; $('lyFrac').addEventListener('change', (e) => { store.set('frac', e.target.checked); applyFilter(); }); }
    const savedLy = store.get('ly', null);
    if (savedLy && typeof savedLy === 'object') CONFIG.overlays.forEach((o) => { if (savedLy[o.id] != null && $(o.chk)) $(o.chk).checked = !!savedLy[o.id]; });
    const saveLy = () => { const snap = {}; CONFIG.overlays.forEach((o) => { if ($(o.chk)) snap[o.id] = $(o.chk).checked; }); store.set('ly', snap); };
    CONFIG.overlays.forEach((o) => $(o.chk).addEventListener('change', (e) => {
      if (OVL[o.id] && !OVL_ERR[o.id]) OVL[o.id].visible = e.target.checked && !SEC.slice.on;
      saveLy();
      if (SEC.slice.on) sliceDecor();
      if (!e.target.checked && o.popup) closeOcPopup();
      if (o.id === 'outcrop' && (SEC.data || SEC.cmp) && !$('secPanel').hidden) renderSection();
    }));
    let tq = null; $('hSearch').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; renderList(); }, 120); });
    $('hSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = document.querySelector('#hList button'); if (b) b.click(); } });
    $('btnAll').addEventListener('click', () => { select(null); frameAll(); });
    $('btnTop').addEventListener('click', () => frameAll(0));
    $('btnSide').addEventListener('click', () => frameAll(82));
    window.addEventListener('hashchange', () => { const h = normHole(location.hash.slice(1)); if (h && h !== SEL) select(h, true); });
  }

  async function loadAll() {
    try {
      const [progs, daily] = await Promise.all([
        Promise.all(CONFIG.programs.map((pg) => queryAll(pg.url, { outFields: pg.fields, returnGeometry: true, returnZ: true, outSR: 4326 }).then((r) => [pg.id, r]).catch(() => [pg.id, []]))),
        queryAll(CONFIG.dailyUrl, { outFields: 'objectid,_date,CreationDate,drillholes,drillholes_other,total_depth_m,is_transport' }).catch(() => [])
      ]);
      const sets = {}; progs.forEach(([id, r]) => { sets[id] = r; });
      ingest(sets, daily);
      renderAll();
      showMsg(t('scene.loading'), true);
      let placed; PLACED = new Promise((r) => { placed = r; });
      loadLog();   // лог өгөгдөл зэрэг ачаална — 3D бэлэн болмогц өнгөлнө
      loadGeo3();  // геофизик (хазайлт, ан цав) — ирмэгц тэнхлэгийг шинэчилнэ
      await buildScene();
      await placeHoles();
      placed();
      showMsg('');
      const want = normHole(location.hash.slice(1));
      if (want && BYH.has(want)) select(want, true); else frameAll();
    } catch (e) {
      showMsg(VIEW ? t('err.load', (e && e.message) || e) : t('err.scene', (e && e.message) || e));
    }
  }

  // AMD ачаалагч зарим хөтөч/өргөтгөлтэй үед script оруулах цэгээ алдаж «insertBefore of null» өгдөг —
  // тэр үед модулийн script-ийг head-д шууд нэмнэ (3D орчин олон модулийг сүүлд ачаалдаг)
  function patchLoader() {
    const r = window.require; if (!r || !r.injectUrl || r.injectUrl.__v3) return;
    const orig = r.injectUrl;
    const fixed = function (url, cb, owner) {
      try { return orig.apply(this, arguments); } catch (e) {
        const n = owner && owner.node;
        if (n && !n.parentNode) { (document.head || document.documentElement).appendChild(n); return n; }
        throw e;
      }
    };
    fixed.__v3 = true; r.injectUrl = fixed;
  }
  function boot() {
    applyI18n(); wire();
    if (typeof window.require !== 'function') { showMsg(t('err.lib')); return; }
    patchLoader();
    window.require([
      'esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal',
      'esri/Map', 'esri/views/SceneView', 'esri/layers/FeatureLayer', 'esri/Basemap', 'esri/layers/TileLayer', 'esri/layers/ElevationLayer', 'esri/Ground',
      'esri/Graphic', 'esri/geometry/Polyline', 'esri/geometry/Point', 'esri/geometry/Multipoint',
      'esri/layers/BaseElevationLayer', 'esri/layers/WebTileLayer', 'esri/layers/support/TileInfo', 'esri/layers/GraphicsLayer', 'esri/geometry/Polygon', 'esri/geometry/Mesh',
      'esri/geometry/support/MeshMaterial', 'esri/geometry/support/MeshTexture'
    ], (OAuthInfo, esriId, esriRequest, Portal, ...rest) => {
      ESRI = {};
      ['Map', 'SceneView', 'FeatureLayer', 'Basemap', 'TileLayer', 'ElevationLayer', 'Ground', 'Graphic', 'Polyline', 'Point', 'Multipoint',
        'BaseElevationLayer', 'WebTileLayer', 'TileInfo', 'GraphicsLayer', 'Polygon', 'Mesh', 'MeshMaterial', 'MeshTexture'].forEach((n, i) => { ESRI[n] = rest[i]; });
      if (window.V3_FIXTURE) {
        const fx = window.V3_FIXTURE;
        API = {
          query: (url) => {
            const key = url.indexOf('Aug_2026') >= 0 ? 'aug' : url.indexOf('Phase2') >= 0 ? 'ph2' : url.indexOf('GT_planned') >= 0 ? 'gt' : url.indexOf('survey123') >= 0 ? 'daily' : '';
            return Promise.resolve({ features: fx[key] || [] });
          },
          findLog: async () => null,
          file: async () => null
        };
        USER = fx.user || '';
        $('signin').style.display = 'none';
        if (USER) { const ub = $('userBtn'); ub.hidden = false; ub.textContent = USER + ' · ' + t('signout'); }
        loadAll();
        return;
      }
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        // Лог өгөгдлийн Excel: байгууллагын хаалттай файл, нэрээр нь хайна (хамгийн сүүлд шинэчлэгдсэн)
        findLog: async (title) => {
          const d = (await esriRequest(sharing + '/rest/search', { query: { f: 'json', q: 'title:"' + title + '" AND type:"Microsoft Excel"', num: 20, sortField: 'modified', sortOrder: 'desc' }, responseType: 'json' })).data;
          return (d.results || []).find((it) => String(it.title || '').replace(/\.xlsx$/i, '').toLowerCase() === title.toLowerCase()) || null;
        },
        file: (it) => esriRequest(sharing + '/rest/content/items/' + it.id + '/data', { responseType: 'array-buffer' }).then((r) => r.data),
        info: (url) => esriRequest(url, { query: { f: 'json' }, responseType: 'json' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('signout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
        }).catch(() => {});
        loadAll();
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return; showMsg(''); $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => showMsg(t('err.load', (e && e.message) || e)));
      });
    }, () => showMsg(t('err.lib')));
  }
  if (window.V3_FIXTURE) window.V3_TEST = { rows: outcropRows, renderer: overlayRenderer, layer: () => OVL.outcrop, note: () => { const n = $('lyNote'); return n && !n.hidden ? n.textContent : ''; }, view: () => VIEW, map: () => MAP, popup: (attrs) => openOutcropPopup({ mapPoint: VIEW && (VIEW.center || VIEW.camera && VIEW.camera.position), graphic: { attributes: attrs, geometry: VIEW && VIEW.center } }) };
  return { boot };
})();
