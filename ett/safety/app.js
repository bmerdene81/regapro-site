/* =====================================================================
   RegaPro · ETT Geotech — Аюулгүй ажиллагаа (7 хоногийн ХАБЭА-н тайлан)
   Өгөгдөл: «Weekly Report» маягт — нэг бүртгэл = нэг долоо хоногийн тайлан:
     хөтөлбөр, дээж авагч, туслах, ХАБ-ын мэдээлэл (текст), осол/зөрчил,
     арга хэмжээ, хийгдсэн ажил, зураг, гарын үсэг.
   Нэвтрэлт: ArcGIS OAuth (ЭТТ төвийн нийтлэг апп). Хуудас өгөгдөл хадгалахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    svc: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/service_7f5c1e16361743c89a88da97b88b5fa6/FeatureServer/0',
    formItemId: '859eb72552bf42dab77b206b46c471df',
    tzOffsetH: 8,
    refreshMin: 15,
    lateDays: 3,          // тайлангийн огнооноос хойш хэдэн өдрийн дараа оруулсныг «хожуу» гэх
    shortText: 60         // ХАБ-ын мэдээлэл үүнээс богино бол анхааруулна
  };
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;
  const FONT_SVG = 'Inter, Segoe UI, Arial, sans-serif';

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Аюулгүй ажиллагаа · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Аюулгүй ажиллагаа',
      asof: 'Сүүлийн тайлан: {0} · {1} тайлан', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      'tab.overview': 'Тойм', 'tab.reports': '7 хоногийн тайлан', 'tab.people': 'Ажилтнууд', 'tab.dq': 'Өгөгдлийн чанар',
      filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', 'f.period': 'Хугацаа', 'f.from': 'Эхлэх', 'f.to': 'Дуусах', 'f.prog': 'Хөтөлбөр', 'f.theme': 'Сэдэв',
      'p.90': '90 хоног', 'p.180': '180 хоног', 'p.year': 'Энэ он', 'p.all': 'Бүгд',
      loading: 'Өгөгдөл ачаалж байна…', noData: 'Сонгосон хугацаанд тайлан алга.', unknown: 'Тодорхойгүй', none: '–', yes: 'Тийм', no: 'Үгүй',
      'prog.Rock_Sampling': 'Чулуулгийн дээжлэлт', 'prog.Soil_Sampling': 'Хөрсний дээжлэлт',
      'act.Sampling': 'Дээжлэлт', 'act.Storing_Samples': 'Дээж хадгалалт', 'act.Transporting_Samples': 'Дээж тээвэрлэлт', 'act.Shipping_Samples': 'Лаб руу илгээлт', 'act.Moving': 'Цооног хоорондын нүүлгэлт', 'act.other': 'Бусад ажил',
      'role.sampler': 'Дээж авагч', 'role.helper': 'Туслах',
      'th.brief': 'ХАБ-ын зааварчилгаа, сургалт', 'th.ppe': 'Хамгаалах хэрэгсэл', 'th.env': 'Байгаль орчин, хог хаягдал', 'th.sump': 'Зүмф, өрмийн талбайн хамгаалалт', 'th.vehicle': 'Тээврийн хэрэгсэл, зам',
      'th.equip': 'Тоног төхөөрөмж, засвар үзлэг', 'th.weather': 'Цаг агаар, улирал', 'th.electric': 'Цахилгааны аюулгүй байдал', 'th.move': 'Цооног хоорондын нүүдэл', 'th.order': 'Ажлын байрны эмх цэгц',
      'th.staff': 'Шинэ ажилтан', 'th.pause': 'Ажил түр зогссон',
      'k.reports': 'Тайлан', 'k.reportsSub': 'Сүүлд {0}', 'k.safe': 'Осол, зөрчилгүй', 'k.safeSub': '{0}-нөөс хойш тайлангаар', 'k.safeSubInc': 'Сүүлийн осол: {0}', 'k.inc': 'Осол, зөрчил', 'k.incSub': 'Арга хэмжээ авсан {0}',
      'k.cover': 'Тайлан ирүүлсэн 7 хоног', 'k.coverSub': '{0} / {1} долоо хоног · тайлангүй {2}', 'k.team': 'Ажилтан', 'k.teamSub': 'Дээж авагч {0} · туслах {1} · 7 хоногт дунджаар {2}', 'k.photos': 'Зураг', 'k.photosSub': 'Тайлан бүрт дунджаар {0}',
      'u.d': 'хоног', 'u.w': '7 хоног', 'u.pcs': 'ш',
      'c.weeks': 'Долоо хоног бүрийн тайлан', 'c.weeksSub': '· баганын өндөр — тухайн 7 хоногт ажилласан хүн, саарал — тайлангүй 7 хоног',
      'c.latest': 'Сүүлийн тайлан', 'c.acts': 'Хийгдсэн ажил', 'c.actsSub': '· хэдэн 7 хоногт хийгдсэн', 'c.themes': 'ХАБ-ын мэдээлэлд дурдсан сэдэв', 'c.themesSub': '· текстээс автоматаар ангилсан',
      'c.matrix': 'Ажилтан бүрийн ирц', 'c.matrixSub': '· долоо хоног бүрээр, цэнхэр — дээж авагч, улбар шар — туслах', 'c.all': 'Бүх тайлан →',
      'c.noRep': 'тайлангүй', 'c.people': 'хүн', 'c.weeksN': '7 хоног', 'c.inc': 'осол, зөрчил',
      'col.date': 'Огноо', 'col.cover': 'Хамрах хугацаа', 'col.prog': 'Хөтөлбөр', 'col.samplers': 'Дээж авагч', 'col.helpers': 'Туслах', 'col.inc': 'Осол, зөрчил', 'col.addr': 'Арга хэмжээ авсан', 'col.acts': 'Хийгдсэн ажил',
      'col.themes': 'Сэдэв', 'col.photos': 'Зураг', 'col.text': 'ХАБ-ын мэдээлэл', 'col.other': 'Бусад ажил', 'col.who': 'Оруулсан', 'col.person': 'Ажилтан', 'col.role': 'Үүрэг', 'col.weeks': '7 хоног', 'col.first': 'Анх', 'col.last': 'Сүүлд',
      'col.from': 'Эхлэх', 'col.to': 'Дуусах', 'col.n': 'Тоо', 'col.value': 'Утга', 'col.edit': '', 'col.week': '7 хоног', 'col.team': 'Баг',
      'r.search': 'Огноо, хүн, ажил, текстээр хайх', 'r.count': '{0} тайлан', 'r.pick': 'Жагсаалтаас тайлан сонгоно уу', 'r.keys': '↑ ↓ — дараагийн тайлан',
      'd.cover': 'Хамрах хугацаа: {0} – {1}', 'd.team': 'Баг', 'd.text': 'ХАБ-ын мэдээлэл', 'd.photos': 'Зураг', 'd.sig': 'Гарын үсэг', 'd.pdf': '7 хоногийн тайлан (PDF)', 'd.noText': 'Текст бичээгүй',
      'd.incYes': 'Осол, зөрчил гарсан', 'd.incNo': 'Осол, зөрчилгүй', 'd.incNA': 'Хариулаагүй', 'd.addr': 'Арга хэмжээ авсан: {0}', 'd.created': 'Оруулсан {0} · {1}',
      'ph.safe': 'ХАБ-ын зураг', 'ph.week': '7 хоногийн зураг', 'ph.sig': 'Гарын үсэг', 'ph.loading': 'Ачаалж байна…', 'ph.err': 'Зураг ачаалагдсангүй', 'ph.open': 'Бүтэн хэмжээгээр татах', 'ph.n': '{0} / {1}', 'ph.none': 'Зураг хавсаргаагүй',
      'p.title': 'Ажилтнууд', 'p.sub': '· {0} хүн', 'p.both': 'Дээж авагч, туслах', edit: 'Засах ↗',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Асуудал илрээгүй', 'sev.critical': 'Ноцтой', 'sev.serious': 'Чухал', 'sev.warning': 'Анхааруулга', 'sev.info': 'Мэдээлэл',
      'dq.inc': 'Осол, зөрчил гарсан', 'dq.inc.w': '«Safety Incident» — YES. Арга хэмжээ авсан эсэх, зургийг шалгана уу.',
      'dq.incOpen': 'Осолд арга хэмжээ аваагүй', 'dq.incOpen.w': 'Осол, зөрчил гарсан ч «Addressed» — NO эсвэл хоосон.',
      'dq.gap': 'Тайлан ирүүлээгүй 7 хоног', 'dq.gap.w': 'Эхний тайлангаас хойш тайлангүй өнгөрсөн долоо хоног (ажил зогссон үе байж болно).',
      'dq.incNA': 'Осол, зөрчлийн асуулт хоосон', 'dq.incNA.w': '«Safety Incident» асуултад хариулаагүй.',
      'dq.dupWeek': 'Нэг 7 хоногт хоёр тайлан', 'dq.dupWeek.w': 'Ижил долоо хоногт нэгээс олон тайлан оруулсан.',
      'dq.copy': 'Өмнөх тайлантай бараг ижил текст', 'dq.copy.w': 'ХАБ-ын мэдээллийн үгсийн 80%-иас дээш нь сүүлийн 4 тайлангийн аль нэгтэй давхцаж байна — тухайн 7 хоногийн бодит мэдээллийг бичсэн эсэхийг шалгана уу.',
      'dq.short': 'ХАБ-ын мэдээлэл хэт богино', 'dq.short.w': 'Текст 60 тэмдэгтээс богино эсвэл хоосон.',
      'dq.nosig': 'Гарын үсэггүй', 'dq.nosig.w': 'Тайланд гарын үсэг хавсаргаагүй.',
      'dq.nophoto': 'Зураггүй тайлан', 'dq.nophoto.w': 'ХАБ-ын зураг хавсаргаагүй.',
      'dq.noprog': 'Хөтөлбөр сонгоогүй', 'dq.noprog.w': '«Program» хоосон.',
      'dq.otherTxt': '«Бусад ажил» тайлбаргүй', 'dq.otherTxt.w': 'Хийгдсэн ажилд «other» сонгосон ч тайлбар бичээгүй, эсвэл ажилтанд «other» сонгоод нэрээ бичээгүй.',
      'dq.typed': 'Нэрийг гараар бичсэн', 'dq.typed.w': '«Other» сонгоод нэр бичсэн — нэг хүний нэр өөр өөрөөр (латин/кирилл) бичигдэж болно. Жагсаалтад нэмэхийг санал болгоно.',
      'dq.late': 'Хожуу оруулсан', 'dq.late.w': 'Тайлангийн огнооноос 3 өдрөөс хойш оруулсан.',
      'dq.noloc': 'Байршилгүй', 'dq.noloc.w': 'GPS байршил хоосон.',
      'exp.btn': 'Тайлан татах', 'exp.title': 'Тайлан татах', 'exp.fmt': 'Файлын төрөл', cancel: 'Болих', 'exp.go': 'Татах', 'exp.busy': 'Бэлтгэж байна…', 'exp.done': 'Татаж авлаа ✓', 'exp.err': 'Алдаа: {0}',
      'exp.pdf': 'График, хүснэгттэй тайлан, хэвлэхэд', 'exp.docx': 'Засаж болох тайлан, график зурагтай', 'exp.xlsx': 'График + бүх хүснэгт, бүтэн текст', 'exp.csv': 'Тайлан бүр мөрөөр, бусад программд',
      'exp.png': 'Нэг хуудас зураг: үзүүлэлт, графикууд', 'exp.svg': 'Ижил зураг, вектор хэлбэрээр',
      'exp.scope': 'Одоогийн шүүлтүүрээр: {0} – {1}, {2} тайлан.',
      'rep.title': 'Аюулгүй ажиллагааны тайлан', 'rep.period': 'Хугацаа', 'rep.made': 'Бэлтгэсэн', 'rep.by': 'Бэлтгэсэн хүн', 'rep.filter': 'Шүүлтүүр', 'rep.sum': 'Товч үзүүлэлт',
      'rep.tReports': '7 хоногийн тайлангууд', 'rep.tPeople': 'Ажилтнууд', 'rep.tGaps': 'Тайлангүй 7 хоног', 'rep.tThemes': 'Сэдэв', 'rep.tDq': 'Өгөгдлийн чанар',
      'rep.cWeeks': 'Зураг 1. Долоо хоног бүрийн тайлан', 'rep.cActs': 'Зураг 2. Хийгдсэн ажил', 'rep.cThemes': 'Зураг 3. ХАБ-ын мэдээлэлд дурдсан сэдэв', 'rep.cMatrix': 'Зураг 4. Ажилтан бүрийн ирц',
      'rep.more': '… нийт {0} мөр, бүгд Excel тайланд', 'rep.xMain': 'Тойм',
      'wr.title': '7 ХОНОГИЙН ХАБЭА-Н ТАЙЛАН', 'wr.sub': 'Weekly HSE report · ЭТТ Далд Уурхайн Геотехникийн Судалгаа', 'wr.made': 'Бэлтгэсэн: {0} · RegaPro · ЭТТ Далд Уурхайн Геотехникийн Судалгаа', 'wr.photos': 'Зураг', 'wr.sig': 'Гарын үсэг', 'wr.noSig': '(гарын үсэг хавсаргаагүй)',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}',
      wd: ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'], prev: '‹ Өмнөх', next: 'Дараах ›'
    },
    en: {
      docTitle: 'Safety · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Safety',
      asof: 'Latest report: {0} · {1} reports', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      'tab.overview': 'Overview', 'tab.reports': 'Weekly reports', 'tab.people': 'People', 'tab.dq': 'Data quality',
      filters: 'Filters', clear: 'Clear', 'f.period': 'Period', 'f.from': 'From', 'f.to': 'To', 'f.prog': 'Program', 'f.theme': 'Topic',
      'p.90': '90 days', 'p.180': '180 days', 'p.year': 'This year', 'p.all': 'All',
      loading: 'Loading data…', noData: 'No reports in the selected period.', unknown: 'Not recorded', none: '–', yes: 'Yes', no: 'No',
      'prog.Rock_Sampling': 'Rock sampling', 'prog.Soil_Sampling': 'Soil sampling',
      'act.Sampling': 'Sampling', 'act.Storing_Samples': 'Sample storage', 'act.Transporting_Samples': 'Sample transport', 'act.Shipping_Samples': 'Shipping to lab', 'act.Moving': 'Moving between holes', 'act.other': 'Other work',
      'role.sampler': 'Sampler', 'role.helper': 'Helper',
      'th.brief': 'HSE briefings, training', 'th.ppe': 'Protective equipment', 'th.env': 'Environment, waste', 'th.sump': 'Sumps, drill-site barriers', 'th.vehicle': 'Vehicles, roads',
      'th.equip': 'Equipment, maintenance', 'th.weather': 'Weather, season', 'th.electric': 'Electrical safety', 'th.move': 'Moving between holes', 'th.order': 'Workplace housekeeping',
      'th.staff': 'New staff', 'th.pause': 'Work paused',
      'k.reports': 'Reports', 'k.reportsSub': 'Latest {0}', 'k.safe': 'Incident-free', 'k.safeSub': 'since {0}, by the reports', 'k.safeSubInc': 'Last incident: {0}', 'k.inc': 'Incidents', 'k.incSub': 'Addressed {0}',
      'k.cover': 'Weeks reported', 'k.coverSub': '{0} of {1} weeks · {2} missing', 'k.team': 'People', 'k.teamSub': 'Samplers {0} · helpers {1} · {2} per week on average', 'k.photos': 'Photos', 'k.photosSub': '{0} per report on average',
      'u.d': 'days', 'u.w': 'weeks', 'u.pcs': '',
      'c.weeks': 'Weekly reports', 'c.weeksSub': '· bar height — people working that week, grey — week without a report',
      'c.latest': 'Latest report', 'c.acts': 'Work done', 'c.actsSub': '· weeks in which it was done', 'c.themes': 'Topics in the HSE notes', 'c.themesSub': '· classified automatically from the text',
      'c.matrix': 'Attendance by person', 'c.matrixSub': '· by week, blue — sampler, orange — helper', 'c.all': 'All reports →',
      'c.noRep': 'no report', 'c.people': 'people', 'c.weeksN': 'weeks', 'c.inc': 'incident',
      'col.date': 'Date', 'col.cover': 'Covers', 'col.prog': 'Program', 'col.samplers': 'Samplers', 'col.helpers': 'Helpers', 'col.inc': 'Incident', 'col.addr': 'Addressed', 'col.acts': 'Work done',
      'col.themes': 'Topics', 'col.photos': 'Photos', 'col.text': 'HSE notes', 'col.other': 'Other work', 'col.who': 'Entered by', 'col.person': 'Person', 'col.role': 'Role', 'col.weeks': 'Weeks', 'col.first': 'First', 'col.last': 'Last',
      'col.from': 'From', 'col.to': 'To', 'col.n': 'Count', 'col.value': 'Value', 'col.edit': '', 'col.week': 'Week', 'col.team': 'Team',
      'r.search': 'Search date, person, work, text', 'r.count': '{0} reports', 'r.pick': 'Select a report in the list', 'r.keys': '↑ ↓ — next report',
      'd.cover': 'Covers {0} – {1}', 'd.team': 'Team', 'd.text': 'HSE notes', 'd.photos': 'Photos', 'd.sig': 'Signature', 'd.pdf': 'Weekly report (PDF)', 'd.noText': 'No text written',
      'd.incYes': 'Incident reported', 'd.incNo': 'No incident', 'd.incNA': 'Not answered', 'd.addr': 'Addressed: {0}', 'd.created': 'Entered {0} · {1}',
      'ph.safe': 'HSE photo', 'ph.week': 'Weekly photo', 'ph.sig': 'Signature', 'ph.loading': 'Loading…', 'ph.err': 'Photo did not load', 'ph.open': 'Download full size', 'ph.n': '{0} of {1}', 'ph.none': 'No photos attached',
      'p.title': 'People', 'p.sub': '· {0} people', 'p.both': 'Sampler, helper', edit: 'Edit ↗',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found', 'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.inc': 'Incident reported', 'dq.inc.w': '“Safety Incident” is YES. Check whether it was addressed and the photos.',
      'dq.incOpen': 'Incident not addressed', 'dq.incOpen.w': 'An incident was reported but “Addressed” is NO or empty.',
      'dq.gap': 'Week without a report', 'dq.gap.w': 'A week since the first report with no report (work may have been paused).',
      'dq.incNA': 'Incident question empty', 'dq.incNA.w': '“Safety Incident” was not answered.',
      'dq.dupWeek': 'Two reports in one week', 'dq.dupWeek.w': 'More than one report in the same week.',
      'dq.copy': 'Text nearly identical to an earlier report', 'dq.copy.w': 'Over 80% of the words in the HSE notes match one of the previous 4 reports — check that the actual week was described.',
      'dq.short': 'HSE notes too short', 'dq.short.w': 'Text shorter than 60 characters or empty.',
      'dq.nosig': 'No signature', 'dq.nosig.w': 'No signature attached to the report.',
      'dq.nophoto': 'Report without photos', 'dq.nophoto.w': 'No HSE photo attached.',
      'dq.noprog': 'Program not chosen', 'dq.noprog.w': '“Program” is empty.',
      'dq.otherTxt': '“Other” without text', 'dq.otherTxt.w': '“Other” work was chosen without a description, or “other” person without a name.',
      'dq.typed': 'Name typed by hand', 'dq.typed.w': '“Other” chosen and a name typed — one person may appear under several spellings (Latin/Cyrillic). Consider adding the name to the list.',
      'dq.late': 'Entered late', 'dq.late.w': 'Entered more than 3 days after the report date.',
      'dq.noloc': 'No location', 'dq.noloc.w': 'GPS location empty.',
      'exp.btn': 'Download report', 'exp.title': 'Download report', 'exp.fmt': 'File type', cancel: 'Cancel', 'exp.go': 'Download', 'exp.busy': 'Preparing…', 'exp.done': 'Downloaded ✓', 'exp.err': 'Error: {0}',
      'exp.pdf': 'Report with charts and tables, for printing', 'exp.docx': 'Editable report with chart images', 'exp.xlsx': 'Charts + all tables, full text', 'exp.csv': 'One report per row, for other software',
      'exp.png': 'One-page image: figures and charts', 'exp.svg': 'Same image as vector',
      'exp.scope': 'Current filters: {0} – {1}, {2} reports.',
      'rep.title': 'Safety report', 'rep.period': 'Period', 'rep.made': 'Prepared', 'rep.by': 'Prepared by', 'rep.filter': 'Filters', 'rep.sum': 'Summary',
      'rep.tReports': 'Weekly reports', 'rep.tPeople': 'People', 'rep.tGaps': 'Weeks without a report', 'rep.tThemes': 'Topics', 'rep.tDq': 'Data quality',
      'rep.cWeeks': 'Figure 1. Weekly reports', 'rep.cActs': 'Figure 2. Work done', 'rep.cThemes': 'Figure 3. Topics in the HSE notes', 'rep.cMatrix': 'Figure 4. Attendance by person',
      'rep.more': '… {0} rows in total, all in the Excel report', 'rep.xMain': 'Summary',
      'wr.title': 'WEEKLY HSE REPORT', 'wr.sub': 'ETT Underground Mine Geotechnical Investigation', 'wr.made': 'Prepared: {0} · RegaPro · ETT Underground Mine Geotechnical Investigation', 'wr.photos': 'Photos', 'wr.sig': 'Signature', 'wr.noSig': '(no signature attached)',
      'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}',
      wd: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], prev: '‹ Previous', next: 'Next ›'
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
  // dataviz: үүрэг — категорийн тогтсон өнгө; осол — төлөвийн (critical) өнгө, зөвхөн тэмдэгтэй хамт
  const ROLE_C = { sampler: '#257de0', helper: '#f47230' };
  const INC_C = '#dc3c3d', GAP_C = '#d5dce3', BAR_C = '#257de0', THEME_C = '#00a07a';
  const PROGS = ['Rock_Sampling', 'Soil_Sampling'];
  const ACTS = ['Sampling', 'Transporting_Samples', 'Shipping_Samples', 'Storing_Samples', 'Moving', 'other'];
  const THEMES = [
    ['brief', /зааварчилгаа|сургалт|танилцуул|instruction|briefing/],
    ['ppe', /хамгаалах хэрэгсэл|дулаан хувцас|ххх|малгай|бээлий|хантааз|ppe/],
    ['env', /байгаль орчин|хог|шлам|бие засах|био |био\b|бохирд|ариун цэвэр/],
    ['sump', /зүмф|далан|тууз|хашаа|аврах|тусгаарла/],
    ['vehicle', /машин|тээврийн хэрэгсэл|маршрут|салаа зам|замын нөхцөл|жолоо/],
    ['equip', /засвар|үзлэг|тоног төхөөрөмж|багаж/],
    ['weather', /цаг агаар|бороо|үер|цас |цас$|цас\b|хүйтр|хүйтэр|салхи|тоос|өвөл|өвлийн/],
    ['electric', /цахилгаан|220\s?v/],
    ['move', /нүүлгэлт|нүүдэл|нүүлгэ/],
    ['order', /эмх цэгц|тавиур|цэвэрлэгээ|тохижилт/],
    ['staff', /шинээр.{0,30}ажилтан|шинэ ажилтан|ажилтан нэмэгд/],
    ['pause', /түр зогс|завсарла|сул зогс|зогсоо/]
  ];

  /* ---------------- Төлөв ---------------- */
  let API = null, RECS = [], FRECS = [], PEOPLE = new Map(), DATA_MIN = null, DATA_MAX = null, LAST = 0, USER = '';
  const ATT = new Map(); let ATT_DONE = false; const ATT_MISS = new Set();
  const BLOBS = new Map();
  const F = { preset: 'all', from: null, to: null, exProg: new Set(), theme: null };
  let TAB = 'overview', SEL = null, SELP = null;
  const SS = { q: '' };

  /* ---------------- Нэр ---------------- */
  const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', ө: 'u', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: 'i', э: 'e', ю: 'yu', я: 'ya' };
  // Нэрийг харьцуулах түлхүүр: кирилл → латин, эхний үсэг (A., Kh.) хасах, kh/h, давхар үсэг ижилсүүлэх
  function nameKey(s) {
    s = String(s || '').toLowerCase().replace(/[а-яёөү]/g, (c) => TR[c] != null ? TR[c] : c);
    const parts = s.split(/[^a-z]+/).filter((p) => p.length > 2);
    return parts.join('').replace(/o/g, 'u').replace(/k/g, '').replace(/sh/g, 's').replace(/(.)\1+/g, '$1');
  }
  // «I.Oyunbayar .O.Galmandakh», «Boldbaatar,A», «А.Болдбаатар» → тусдаа нэрс
  const RX_NAME = /([A-ZА-ЯӨҮЁ][a-zа-яөүё]{0,2}\.)\s*([A-Za-zА-Яа-яӨөҮүЁё-]{3,})/g;
  function splitNames(s) {
    const out = [];
    String(s || '').split(/[,;\/\n]+/).forEach((p) => {
      p = cleanName(p); if (!p) return;
      const ms = [...p.matchAll(RX_NAME)];
      if (ms.length) ms.forEach((m) => out.push(m[1] + m[2]));
      else if (p.replace(/[^A-Za-zА-Яа-яӨөҮүЁё]/g, '').length >= 3) out.push(p);
    });
    return out;
  }
  // Сонголтын жагсаалт (sampler/helper) ба «other» нэрийг нэгтгэнэ
  function namesOf(a, f) {
    const coded = String(a[f] || '').split(',').map((x) => x.trim()).filter(Boolean);
    const other = coded.includes('other'), typed = other ? splitNames(a[f + '_other']) : [];
    return { coded: coded.filter((x) => x !== 'other'), typed, otherEmpty: other && !typed.length };
  }

  /* ---------------- Өгөгдөл ---------------- */
  const multi = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
  function themesOf(txt) { const s = ' ' + String(txt || '').toLowerCase() + ' '; return THEMES.filter(([, rx]) => rx.test(s)).map(([k]) => k); }
  function parseRec(f) {
    const a = f.attributes || f, g = f.geometry || null;
    const ms = a._date || a.CreationDate || null;
    const sm = namesOf(a, 'sampler'), hp = namesOf(a, 'helper');
    const text = String(a.weekly_safety_topic || '').trim(), other = cleanName(a.activity_other);
    const lat = g && isFinite(g.y) && Math.abs(g.y) > 0.1 ? +g.y : null;
    const r = {
      oid: a.objectid, ms, iso: ms ? ubIso(ms) : null, date: ms ? ubDate(ms) : null, created: a.CreationDate || null, creator: a.Creator || '', noDate: !a._date,
      late: a._date && a.CreationDate ? (a.CreationDate - a._date) / DAY : 0, lat, lon: lat != null ? +g.x : null,
      progs: multi(a.program), acts: multi(a.activity), other, text, inc: a.safety_incident || null, addr: a.safety_address || null,
      samRaw: sm, helpRaw: hp, typed: sm.typed.length + hp.typed.length > 0, otherEmpty: sm.otherEmpty || hp.otherEmpty || (multi(a.activity).includes('other') && !other)
    };
    r.week = weekStart(r.date);
    r.from = addDays(r.date, -7); r.to = addDays(r.date, -1);   // тайлан өмнөх 7 хоногийг хамардаг
    r.themes = themesOf(text + ' ' + other);
    return r;
  }
  function buildPeople() {
    PEOPLE = new Map();
    const codedDisp = new Map();
    RECS.forEach((r) => [...r.samRaw.coded, ...r.helpRaw.coded].forEach((n) => { const k = nameKey(n); if (k && !codedDisp.has(k)) codedDisp.set(k, n); }));
    const typedForms = new Map();
    RECS.forEach((r) => [...r.samRaw.typed, ...r.helpRaw.typed].forEach((n) => { const k = nameKey(n); if (!k) return; const m = typedForms.get(k) || new Map(); m.set(n, (m.get(n) || 0) + 1); typedForms.set(k, m); }));
    const disp = (k) => codedDisp.get(k) || [...typedForms.get(k).entries()].sort((x, y) => (/[a-z]/i.test(y[0]) - /[a-z]/i.test(x[0])) || y[1] - x[1])[0][0];
    RECS.forEach((r) => {
      const role = (raw, rl) => uniq([...raw.coded, ...raw.typed].map(nameKey).filter(Boolean)).map((k) => {
        const p = PEOPLE.get(k) || { key: k, name: disp(k), recs: [], roles: new Set(), spell: new Set() };
        p.recs.push({ r, role: rl }); p.roles.add(rl); PEOPLE.set(k, p); return p;
      });
      r.samplers = role(r.samRaw, 'sampler'); r.helpers = role(r.helpRaw, 'helper').filter((p) => !r.samplers.includes(p));
      [...r.samRaw.typed, ...r.helpRaw.typed].forEach((n) => { const p = PEOPLE.get(nameKey(n)); if (p) p.spell.add(n); });
      r.team = r.samplers.length + r.helpers.length;
    });
  }
  function ingest(rows) {
    RECS = rows.map(parseRec).filter((r) => r.ms).sort((a, b) => a.ms - b.ms || a.oid - b.oid);
    // Өмнөх 4 тайлантай текстийн үгийн давхцал (Jaccard ≥ 0.8) — хуулж бичсэн байж болзошгүй
    const wset = (x) => new Set(String(x || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
    RECS.forEach((r) => { r.ws = wset(r.text); });
    RECS.forEach((r, i) => { r.copy = false; r.prev = null; r.sim = 0; if (r.ws.size < 5) return;
      for (let j = Math.max(0, i - 4); j < i; j++) { const p = RECS[j]; if (!p.ws.size) continue; let n = 0; r.ws.forEach((w) => { if (p.ws.has(w)) n++; }); const jc = n / (r.ws.size + p.ws.size - n); if (jc >= 0.8 && jc > r.sim) { r.sim = jc; r.prev = p; r.copy = true; } } });
    buildPeople();
    DATA_MIN = RECS.length ? RECS[0].date : null; DATA_MAX = RECS.length ? RECS[RECS.length - 1].date : null;
    const today = ubDate(Date.now()); if (DATA_MAX && DATA_MAX < today) DATA_MAX = today;
    LAST = Date.now(); ISSUE_CACHE = null;
  }
  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, Object.assign({ where: '1=1', orderByFields: 'objectid', resultOffset: off, resultRecordCount: 2000 }, params));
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
      const rows = await queryAll(CONFIG.svc, { outFields: '*', returnGeometry: true, outSR: 4326 });
      ingest(rows);
      if (!F.from || F.preset !== 'custom') setPreset(F.preset === 'custom' ? 'all' : F.preset);
      showError(''); $('loading').style.display = 'none';
      renderFilters(); update();
      if (ADMIN && WANT_DQ) setTab('dq', true);
      ATT_DONE = false; loadAttachments().then(() => { ATT_DONE = true; ISSUE_CACHE = null; renderTab(); });
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
  const kwRank = (k) => k === 'safe_incident_image' ? 0 : k === 'weekly_photos' ? 1 : 2;
  async function loadAttachments() {
    const ids = RECS.map((r) => r.oid), batches = [];
    for (let i = 0; i < ids.length; i += 200) batches.push(ids.slice(i, i + 200));
    const one = async (b) => {
      for (let k = 0; k < 3; k++) {
        try {
          const d = await API.get(CONFIG.svc + '/queryAttachments', { objectIds: b.join(','), returnMetadata: false });
          if (d && d.error) throw new Error(d.error.message || 'att');
          const seen = new Set();
          (d.attachmentGroups || []).forEach((g) => {
            seen.add(g.parentObjectId);
            ATT.set(g.parentObjectId, (g.attachmentInfos || []).filter((x) => /^image\//i.test(x.contentType || 'image/')).sort((x, y) => kwRank(x.keywords) - kwRank(y.keywords) || x.id - y.id)
              .map((x) => ({ id: x.id, name: x.name, kw: x.keywords || '', url: CONFIG.svc + '/' + g.parentObjectId + '/attachments/' + x.id })));
          });
          b.forEach((id) => { ATT_MISS.delete(id); if (!seen.has(id)) ATT.delete(id); });
          return;
        } catch (e) { await new Promise((r) => setTimeout(r, 700 * (k + 1))); }
      }
      b.forEach((id) => ATT_MISS.add(id));
    };
    let next = 0;
    await Promise.all([0, 1, 2].map(async () => { while (next < batches.length) await one(batches[next++]); }));
  }
  const photosOf = (r) => (ATT.get(r.oid) || []).filter((p) => p.kw !== 'signature');
  const sigOf = (r) => (ATT.get(r.oid) || []).find((p) => p.kw === 'signature') || null;
  const phLbl = (p) => p.kw === 'weekly_photos' ? t('ph.week') : p.kw === 'signature' ? t('ph.sig') : t('ph.safe');
  function showError(msg) { const b = $('errbox'); b.textContent = msg || ''; b.style.display = msg ? 'block' : 'none'; if (msg) $('loading').style.display = 'none'; }

  /* ---------------- Шүүлтүүр ---------------- */
  function setPreset(p) {
    F.preset = p;
    const end = DATA_MAX || ubDate(Date.now());
    if (p === 'all') { F.from = DATA_MIN || end; F.to = end; }
    else if (p === 'year') { F.from = end.slice(0, 4) + '-01-01'; F.to = end; }
    else { F.from = addDays(end, -(+p - 1)); F.to = end; }
    if (DATA_MIN && F.from < DATA_MIN) F.from = DATA_MIN;
  }
  const progOk = (r) => !r.progs.length || r.progs.some((p) => !F.exProg.has(p));
  function compute() { FRECS = RECS.filter((r) => r.date >= F.from && r.date <= F.to && progOk(r) && (!F.theme || r.themes.includes(F.theme))); }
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
    const pl = $('progList'); pl.innerHTML = '';
    PROGS.forEach((p) => { const n = RECS.filter((r) => r.progs.includes(p)).length; if (n) chkRow(pl, t('prog.' + p), n, !F.exProg.has(p), (on) => { if (on) F.exProg.delete(p); else F.exProg.add(p); update(); }); });
    const tl = $('themeList'); tl.innerHTML = '';
    const cnt = (k) => RECS.filter((r) => r.themes.includes(k)).length;
    const sel = el('select', { id: 'themeSel', 'aria-label': t('f.theme') }, tl);
    el('option', { value: '' }, sel, '— ' + t('p.all') + ' —');
    THEMES.map(([k]) => k).filter(cnt).sort((a, b) => cnt(b) - cnt(a)).forEach((k) => { const o = el('option', { value: k }, sel, t('th.' + k) + ' (' + cnt(k) + ')'); if (F.theme === k) o.selected = true; });
    sel.addEventListener('change', () => { F.theme = sel.value || null; update(); });
  }
  function update() {
    compute();
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    const lr = RECS[RECS.length - 1];
    $('asof').textContent = lr ? t('asof', fmtDate(lr.date), fmtI(RECS.length)) : '';
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    renderTab();
  }

  /* ---------------- Табууд ---------------- */
  const TABS = ['overview', 'reports', 'people', 'dq'];
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    if (ADMIN && WANT_DQ && RECS.length) { setTab('dq'); return; }
    if (!ADMIN && TAB === 'dq') setTab('overview');
    ISSUE_CACHE = null; if (RECS.length) renderTab();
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
    if (!RECS.length) return;
    if (TAB === 'overview') renderOverview();
    else if (TAB === 'reports') renderReports();
    else if (TAB === 'people') renderPeople();
    else if (TAB === 'dq') renderDQ();
  }
  function openRec(r) { SEL = r; if (!FRECS.includes(r)) { F.exProg.clear(); F.theme = null; if (r.date < F.from || r.date > F.to) setPreset('all'); renderFilters(); compute(); } setTab('reports'); }

  /* ---------------- Тооцоо ---------------- */
  // Эхний тайлангийн 7 хоногоос сонгосон хугацааны төгсгөл хүртэлх бүх 7 хоног
  function weeksOf(recs, from, to) {
    const w0 = weekStart(from < (DATA_MIN || from) ? DATA_MIN : from), w1 = weekStart(to), m = new Map();
    for (let w = w0; w <= w1; w = addDays(w, 7)) m.set(w, { w, recs: [] });
    recs.forEach((r) => { const o = m.get(r.week); if (o) o.recs.push(r); });
    return [...m.values()];
  }
  function sumOf(recs) {
    const wk = weeksOf(recs, F.from, F.to), done = wk.filter((x) => x.recs.length).length;
    const inc = recs.filter((r) => r.inc === 'YES'), incAll = RECS.filter((r) => r.inc === 'YES');
    const lastInc = incAll.length ? incAll[incAll.length - 1].date : null, since = lastInc || DATA_MIN;
    const ppl = new Set(), sam = new Set(), hlp = new Set();
    recs.forEach((r) => { r.samplers.forEach((p) => { ppl.add(p); sam.add(p); }); r.helpers.forEach((p) => { ppl.add(p); hlp.add(p); }); });
    const nPh = recs.reduce((a, r) => a + photosOf(r).length, 0);
    return { wk, done, gaps: wk.filter((x) => !x.recs.length && x.w <= weekStart(ubDate(Date.now()))), inc, lastInc, since, safeDays: since ? dayDiff(since, ubDate(Date.now())) : null, ppl, sam, hlp,
      avgTeam: recs.length ? recs.reduce((a, r) => a + r.team, 0) / recs.length : 0, nPh };
  }
  const actCount = (recs) => ACTS.map((k) => ({ k, n: recs.filter((r) => r.acts.includes(k)).length })).filter((x) => x.n);
  const themeCount = (recs) => THEMES.map(([k]) => ({ k, n: recs.filter((r) => r.themes.includes(k)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const names = (ps) => ps.map((p) => p.name).join(', ');

  /* ---------------- Графикууд ---------------- */
  const tx = (svg, x, y, s, o) => S('text', Object.assign({ x, y, 'font-size': 11, fill: '#5b6670', 'font-family': FONT_SVG }, o || {}), svg, s);
  // Долоо хоног бүр: багана = дээж авагч + туслах (давхарласан), тайлангүй 7 хоног — саарал, осол — улаан тэмдэг
  function weekChart(wk, o) {
    const W = o.W, H = o.H, exp = !!o.exp;
    const m = { l: 34, r: 10, t: exp ? 46 : 14, b: exp ? 46 : 26 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const mx = Math.max(4, ...wk.map((x) => Math.max(0, ...x.recs.map((r) => r.team)))), ny = nice(0, mx, 4), y = (v) => m.t + ph - v / ny.hi * ph;
    const band = pw / Math.max(1, wk.length), bw = Math.max(3, Math.min(26, band * 0.7));
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.weeks') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title, { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); if (o.sub) tx(svg, W - m.r, 24, o.sub, { 'text-anchor': 'end' }); }
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    let lastLx = -1e9, lastM = '';
    const today = weekStart(ubDate(Date.now()));
    wk.forEach((x, i) => {
      const cx = m.l + band * i + band / 2, x0 = cx - bw / 2, r = x.recs[x.recs.length - 1];
      const mo = x.w.slice(0, 7);
      if (mo !== lastM && cx - lastLx > (exp ? 58 : 46)) { tx(svg, cx, m.t + ph + 16, LANG === 'en' ? MONTHS_EN[+mo.slice(5, 7) - 1] : mo.slice(5, 7) + (exp ? '-р сар' : '-р'), { 'text-anchor': 'middle', 'font-size': 10.5 }); lastLx = cx; lastM = mo; }
      if (!r) { if (x.w <= today) S('rect', { x: x0, y: m.t + ph - 6, width: bw, height: 6, rx: 2, fill: GAP_C }, svg); }
      else {
        const s = r.samplers.length, h = r.helpers.length;
        if (s) S('path', { d: h ? `M${x0},${y(s)}h${bw}v${y(0) - y(s)}h${-bw}Z` : colPath(x0, y(s), bw, y(0) - y(s), Math.min(4, bw / 2)), fill: ROLE_C.sampler }, svg);
        if (h) S('path', { d: colPath(x0, y(s + h), bw, Math.max(0, y(s) - y(s + h) - (s ? 2 : 0)), Math.min(4, bw / 2)), fill: ROLE_C.helper }, svg);
        if (x.recs.some((q) => q.inc === 'YES')) { S('circle', { cx, cy: y(s + h) - 9, r: 4.5, fill: INC_C, stroke: '#fff', 'stroke-width': 1.2 }, svg); tx(svg, cx, y(s + h) - 6, '!', { 'text-anchor': 'middle', fill: '#fff', 'font-size': 8, 'font-weight': 700 }); }
      }
      if (!exp) {
        const hit = S('rect', { x: m.l + band * i, y: m.t, width: band, height: ph, fill: 'transparent', tabindex: r ? 0 : null, style: r ? 'cursor:pointer' : null }, svg);
        bindTip(hit, (T) => {
          tipHead(T, fmtDate(x.w) + ' – ' + fmtDate(addDays(x.w, 6)));
          if (!r) { tipRow(T, GAP_C, t('c.noRep'), ''); return; }
          tipRow(T, ROLE_C.sampler, fmtI(r.samplers.length), t('role.sampler') + (r.samplers.length ? ': ' + names(r.samplers) : ''));
          tipRow(T, ROLE_C.helper, fmtI(r.helpers.length), t('role.helper') + (r.helpers.length ? ': ' + names(r.helpers) : ''));
          tipSep(T); tipRow(T, r.inc === 'YES' ? INC_C : null, r.inc === 'YES' ? t('d.incYes') : r.inc === 'NO' ? t('d.incNo') : t('d.incNA'), '');
          if (r.acts.length) el('div', null, T, r.acts.map((k) => t('act.' + k)).join(', '));
        });
        if (r) hit.addEventListener('click', () => openRec(r));
      }
    });
    if (exp) { let lx = m.l; [[ROLE_C.sampler, t('role.sampler')], [ROLE_C.helper, t('role.helper')], [GAP_C, t('c.noRep')], [INC_C, t('c.inc')]].forEach(([c, l]) => { S('rect', { x: lx, y: H - 18, width: 11, height: 11, rx: 2, fill: c }, svg); tx(svg, lx + 16, H - 8, l, { fill: '#191919' }); lx += 30 + l.length * 6.6; }); }
    return svg;
  }
  // Хэвтээ багана (ажил, сэдэв)
  function hbarChart(rows, o) {
    const W = o.W, exp = !!o.exp, rowH = 26, lw = Math.min(230, W * 0.42), rw = 70;
    const m = { t: exp ? 44 : 4, b: exp ? 12 : 4 }, H = m.t + rows.length * rowH + m.b, pw = W - lw - rw;
    const mx = Math.max(1, o.max || Math.max(...rows.map((r) => r.n))), x = (v) => lw + v / mx * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || '' });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title, { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); }
    rows.forEach((r, i) => {
      const yy = m.t + i * rowH, g = S('g', { tabindex: exp || !o.onClick ? null : 0, style: !exp && o.onClick ? 'cursor:pointer' : null }, svg), bh = 14, by = yy + (rowH - bh) / 2;
      tx(g, lw - 8, yy + rowH / 2 + 4, r.label, { 'text-anchor': 'end', fill: r.on === false ? '#9aa4ad' : '#191919', 'font-size': 12, 'font-weight': r.on ? 700 : null });
      S('path', { d: barPath(lw, by, Math.max(2, x(r.n) - lw), bh, 4), fill: o.color, opacity: r.on === false ? 0.35 : 1 }, g);
      tx(g, x(r.n) + 6, yy + rowH / 2 + 4, fmtI(r.n) + (o.of ? ' / ' + fmtI(o.of) : ''), { fill: '#191919', 'font-size': 12, 'font-weight': 600 });
      if (!exp) { S('rect', { x: 0, y: yy, width: W, height: rowH, fill: 'transparent' }, g); if (o.onClick) g.addEventListener('click', () => o.onClick(r)); if (o.tip) bindTip(g, (T) => o.tip(T, r)); }
    });
    return svg;
  }
  // Ажилтан × 7 хоног
  function matrixChart(wk, people, o) {
    const W = o.W, exp = !!o.exp, lw = 130, rowH = 20, top = exp ? 52 : 22;
    const cw = Math.max(5, Math.min(18, (W - lw - 50) / Math.max(1, wk.length))), H = top + people.length * rowH + 16;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.matrix') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title, { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); }
    let lastLx = -1e9, lastM = '';
    wk.forEach((x, i) => {
      const xx = lw + i * cw, mo = x.w.slice(0, 7);
      if (!x.recs.length) S('rect', { x: xx, y: top - 4, width: cw - 1, height: people.length * rowH + 4, fill: '#f3f5f7' }, svg);
      if (mo !== lastM && xx - lastLx > 34) { tx(svg, xx, top - 8, LANG === 'en' ? MONTHS_EN[+mo.slice(5, 7) - 1] : mo.slice(5, 7) + '-р', { 'font-size': 10 }); lastLx = xx; lastM = mo; }
    });
    people.forEach((p, j) => {
      const yy = top + j * rowH;
      tx(svg, lw - 8, yy + rowH / 2 + 4, p.name, { 'text-anchor': 'end', fill: '#191919', 'font-size': 11.5 });
      const g = new Map(); p.recs.forEach((x) => { const k = x.r.week; if (!g.has(k)) g.set(k, x); else if (x.role === 'sampler') g.set(k, x); });
      wk.forEach((x, i) => {
        const hit = g.get(x.w); if (!hit) return;
        const c = S('rect', { x: lw + i * cw + 1, y: yy + 3, width: Math.max(2, cw - 3), height: rowH - 6, rx: 2, fill: ROLE_C[hit.role] }, svg);
        if (!exp) bindTip(c, (T) => { tipHead(T, p.name + ' · ' + fmtDate(x.w)); tipRow(T, ROLE_C[hit.role], t('role.' + hit.role), ''); });
      });
      const n = new Set(p.recs.map((x) => x.r.week)).size;
      tx(svg, lw + wk.length * cw + 6, yy + rowH / 2 + 4, fmtI(n), { 'font-size': 11, fill: '#191919', 'font-weight': 600 });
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
  function renderOverview() {
    const box = $('kpis'); box.innerHTML = '';
    const s = sumOf(FRECS), lr = FRECS[FRECS.length - 1];
    kpi(box, t('k.safe'), s.safeDays != null ? fmtI(s.safeDays) : '–', t('u.d'), [s.lastInc ? t('k.safeSubInc', fmtDate(s.lastInc)) : t('k.safeSub', fmtDate(s.since))], 'hero good');
    kpi(box, t('k.inc'), fmtI(s.inc.length), '', [t('k.incSub', fmtI(s.inc.filter((r) => r.addr === 'YES').length))], s.inc.length ? 'bad' : 'good');
    kpi(box, t('k.reports'), fmtI(FRECS.length), '', [lr ? t('k.reportsSub', fmtDate(lr.date)) : '–']);
    const due = s.wk.filter((x) => x.w <= weekStart(ubDate(Date.now()))).length;
    kpi(box, t('k.cover'), pctF(s.done, due), '', [t('k.coverSub', fmtI(s.done), fmtI(due), fmtI(s.gaps.length))], s.gaps.length > 2 ? 'warn' : null);
    kpi(box, t('k.team'), fmtI(s.ppl.size), '', [t('k.teamSub', fmtI(s.sam.size), fmtI(s.hlp.size), fmt(s.avgTeam, 1))]);
    kpi(box, t('k.photos'), ATT_DONE ? fmtI(s.nPh) : '…', '', [FRECS.length && ATT_DONE ? t('k.photosSub', fmt(s.nPh / FRECS.length, 1)) : '']);
    const wc = $('weekChart'); wc.innerHTML = '';
    if (!s.wk.length) el('div', { class: 'empty' }, wc, t('noData')); else wc.appendChild(weekChart(s.wk, { W: Math.max(360, wc.clientWidth || 800), H: 300 }));
    renderLatest(lr);
    const ac = $('actChart'); ac.innerHTML = '';
    const acts = actCount(FRECS);
    if (!acts.length) el('div', { class: 'empty' }, ac, t('noData'));
    else ac.appendChild(hbarChart(acts.map((x) => ({ label: t('act.' + x.k), n: x.n })), { W: Math.max(300, ac.clientWidth || 480), color: BAR_C, max: FRECS.length, of: FRECS.length }));
    const tc = $('themeChart'); tc.innerHTML = '';
    const th = themeCount(RECS.filter((r) => r.date >= F.from && r.date <= F.to && progOk(r)));
    if (!th.length) el('div', { class: 'empty' }, tc, t('noData'));
    else tc.appendChild(hbarChart(th.map((x) => ({ k: x.k, label: t('th.' + x.k), n: x.n, on: F.theme ? F.theme === x.k : null })), { W: Math.max(300, tc.clientWidth || 480), color: THEME_C,
      onClick: (r) => { F.theme = F.theme === r.k ? null : r.k; renderFilters(); update(); },
      tip: (T, r) => { tipHead(T, r.label); tipRow(T, THEME_C, fmtI(r.n), t('r.count', '')); } }));
    const mc = $('matrixChart'); mc.innerHTML = '';
    const ppl = peopleIn(FRECS);
    if (!ppl.length) el('div', { class: 'empty' }, mc, t('noData')); else mc.appendChild(matrixChart(s.wk, ppl, { W: Math.max(360, mc.clientWidth || 800) }));
  }
  function peopleIn(recs) {
    const set = new Set(recs), out = [];
    PEOPLE.forEach((p) => { const rs = p.recs.filter((x) => set.has(x.r)); if (rs.length) out.push({ key: p.key, name: p.name, recs: rs, roles: p.roles, spell: p.spell }); });
    return out.sort((a, b) => b.recs.length - a.recs.length || a.name.localeCompare(b.name));
  }
  function renderLatest(r) {
    const box = $('latest'); box.innerHTML = '';
    if (!r) { el('div', { class: 'empty' }, box, t('noData')); return; }
    const hd = el('div', { class: 'lt1' }, box); el('b', null, hd, fmtDate(r.date) + ' · ' + t('wd')[weekday(r.date)]); incChip(hd, r);
    el('div', { class: 'ltsub' }, box, t('d.cover', fmtDate(r.from, 'short'), fmtDate(r.to, 'short')) + ' · ' + r.progs.map((p) => t('prog.' + p)).join(', '));
    const tm = el('div', { class: 'team' }, box); teamChips(tm, r);
    const ac = el('div', { class: 'achips' }, box); r.acts.forEach((k) => el('span', { class: 'ach' }, ac, t('act.' + k)));
    el('p', { class: 'ltxt clamp4' }, box, r.text || t('d.noText'));
    const ps = photosOf(r);
    if (ps.length) { const st = el('div', { class: 'pmini' }, box); ps.slice(0, 5).forEach((p, i) => { const b = el('button', { type: 'button', class: 'pt', title: phLbl(p) }, st); lazyImg(b, p, 200); b.addEventListener('click', () => openPhotos(ps.map((q) => ({ p: q, r })), i)); }); if (ps.length > 5) el('span', { class: 'pmore' }, st, '+' + (ps.length - 5)); }
    const more = el('button', { type: 'button', class: 'linkbtn more' }, box, t('c.all')); more.addEventListener('click', () => openRec(r));
  }
  function incChip(box, r) {
    const s = r.inc === 'YES' ? 'bad' : r.inc === 'NO' ? 'ok' : 'na';
    return el('span', { class: 'inc ' + s }, box, r.inc === 'YES' ? t('d.incYes') : r.inc === 'NO' ? t('d.incNo') : t('d.incNA'));
  }
  function teamChips(box, r) {
    r.samplers.forEach((p) => { const c = el('span', { class: 'pc s', title: t('role.sampler') }, box); el('i', null, c); c.appendChild(document.createTextNode(p.name)); });
    r.helpers.forEach((p) => { const c = el('span', { class: 'pc h', title: t('role.helper') }, box); el('i', null, c); c.appendChild(document.createTextNode(p.name)); });
  }

  /* ---------------- 2. 7 хоногийн тайлан ---------------- */
  const WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1101px)') : { matches: true };
  let CUR = null;
  function recRows() {
    const q = SS.q.trim().toLowerCase(), toks = q ? q.split(/\s+/) : [];
    let rows = FRECS.slice().reverse();
    if (toks.length) rows = rows.filter((r) => { const s = [r.date, fmtDate(r.date), names(r.samplers), names(r.helpers), r.acts.map((k) => t('act.' + k)).join(' '), r.progs.map((p) => t('prog.' + p)).join(' '), r.text, r.other, r.themes.map((k) => t('th.' + k)).join(' ')].join(' ').toLowerCase(); return toks.every((k) => s.includes(k)); });
    return rows;
  }
  function renderReports() {
    const rows = recRows(), issues = issuesByRec();
    $('recSub').textContent = '· ' + t('r.count', fmtI(rows.length));
    const wrap = $('recTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('recPv').innerHTML = ''; CUR = null; return; }
    CUR = { rows };
    if (!SEL || !rows.includes(SEL)) SEL = rows[0];
    const tb = el('table', { class: 'tbl rtbl2' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.date'], ['col.team'], ['col.acts', 'opt'], ['col.inc']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb);
    rows.forEach((r, i) => {
      const tr = el('tr', { 'data-i': i, class: r === SEL ? 'sel' : null }, body);
      const td = el('td', { class: 'id' }, tr); el('span', null, td, fmtDate(r.date));
      if (ADMIN && issues.has(r.oid)) el('span', { class: 'flag', title: issues.get(r.oid).join(' · ') }, td, '!');
      el('span', { class: 'sub' }, td, fmtDate(r.from, 'short') + ' – ' + fmtDate(r.to, 'short'));
      const tt = el('td', null, tr); el('span', { class: 'tm' }, tt, names(r.samplers) || '–'); el('span', { class: 'sub' }, tt, r.helpers.length ? '+ ' + fmtI(r.helpers.length) + ' ' + t('role.helper').toLowerCase() : '');
      const ta = el('td', { class: 'opt' }, tr); const ad = el('span', { class: 'adots' }, ta); ACTS.forEach((k) => { if (r.acts.includes(k)) el('span', { class: 'ad', title: t('act.' + k) }, ad); });
      el('span', { class: 'sub' }, ta, fmtI(photosOf(r).length) + ' ' + t('col.photos').toLowerCase());
      incChip(el('td', null, tr), r);
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr || e.target.closest('a,button')) return; selectRec(rows[+tr.dataset.i], false); });
    renderDetail(SEL);
    requestAnimationFrame(() => { const tr = document.querySelector('#recTbl tbody tr.sel'); if (tr) scrollIntoList(tr); });
  }
  function scrollIntoList(tr) { const w = $('recTbl'), b = tr.getBoundingClientRect(), wb = w.getBoundingClientRect(); if (b.top < wb.top + 34) w.scrollTop -= wb.top + 34 - b.top; else if (b.bottom > wb.bottom) w.scrollTop += b.bottom - wb.bottom; }
  function selectRec(r, scroll) {
    if (!CUR) return; SEL = r;
    document.querySelectorAll('#recTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', CUR.rows[+tr.dataset.i] === r));
    if (scroll) { const tr = document.querySelector('#recTbl tbody tr.sel'); if (tr) scrollIntoList(tr); }
    renderDetail(r);
    if (!WIDE_MQ.matches) $('recPv').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function onKey(e) {
    if (TAB !== 'reports' || !CUR || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const i = CUR.rows.indexOf(SEL), j = i + (e.key === 'ArrowDown' ? 1 : -1);
    if (j >= 0 && j < CUR.rows.length) { e.preventDefault(); selectRec(CUR.rows[j], true); }
  }
  const editUrl = (r) => `https://survey123.arcgis.com/share/${CONFIG.formItemId}?mode=edit&objectId=${r.oid}`;
  function renderDetail(r) {
    const box = $('recPv'); box.innerHTML = ''; box.className = 'tdet';
    if (!r) { box.classList.add('empty'); box.textContent = t('r.pick'); return; }
    const hd = el('div', { class: 'tdt1' }, box); el('h3', null, hd, fmtDate(r.date) + ' · ' + t('wd')[weekday(r.date)]); incChip(hd, r);
    el('div', { class: 'tdsub' }, box, t('d.cover', fmtDate(r.from), fmtDate(r.to)) + ' · ' + (r.progs.map((p) => t('prog.' + p)).join(', ') || '–'));
    const dl = el('dl', { class: 'kv' }, box);
    const row = (k, fn) => { el('dt', null, dl, k); const dd = el('dd', null, dl); fn(dd); };
    row(t('role.sampler'), (dd) => { if (!r.samplers.length) dd.textContent = '–'; r.samplers.forEach((p) => { const c = el('span', { class: 'pc s' }, dd); el('i', null, c); c.appendChild(document.createTextNode(p.name)); }); });
    row(t('role.helper'), (dd) => { if (!r.helpers.length) dd.textContent = '–'; r.helpers.forEach((p) => { const c = el('span', { class: 'pc h' }, dd); el('i', null, c); c.appendChild(document.createTextNode(p.name)); }); });
    row(t('col.acts'), (dd) => { if (!r.acts.length) dd.textContent = '–'; r.acts.forEach((k) => el('span', { class: 'ach' }, dd, t('act.' + k))); });
    if (r.other) row(t('col.other'), (dd) => { dd.textContent = r.other; });
    row(t('col.inc'), (dd) => { incChip(dd, r); dd.appendChild(document.createTextNode(' ' + t('d.addr', r.addr === 'YES' ? t('yes') : r.addr === 'NO' ? t('no') : '–'))); });
    if (r.themes.length) row(t('col.themes'), (dd) => r.themes.forEach((k) => { const b = el('button', { type: 'button', class: 'thc' + (F.theme === k ? ' on' : '') }, dd, t('th.' + k)); b.addEventListener('click', () => { F.theme = F.theme === k ? null : k; renderFilters(); update(); }); }));
    const tx2 = el('div', { class: 'txt' }, box); el('h4', null, tx2, t('d.text')); el('p', null, tx2, r.text || t('d.noText'));
    const ps = photosOf(r);
    const sec = el('div', { class: 'phsec' }, box); el('h4', null, sec, t('d.photos') + (ps.length ? ' · ' + fmtI(ps.length) : ''));
    const st = el('div', { class: 'pgrid' }, sec);
    if (!ps.length) el('span', { class: 'mut' }, st, ATT_DONE ? t('ph.none') : t('ph.loading'));
    ps.forEach((p, i) => { const b = el('button', { type: 'button', class: 'pt', title: phLbl(p) }, st); lazyImg(b, p, 260); if (p.kw === 'weekly_photos') el('span', { class: 'k' }, b, t('ph.week')); b.addEventListener('click', () => openPhotos(ps.map((q) => ({ p: q, r })), i)); });
    const sg = sigOf(r);
    if (sg) { const s2 = el('div', { class: 'phsec' }, box); el('h4', null, s2, t('d.sig')); const b = el('button', { type: 'button', class: 'sg' }, s2); const im = el('span', { class: 'sgi' }, b); lazyImg(im, sg, 300); b.addEventListener('click', () => openPhotos([{ p: sg, r }], 0)); }
    const act = el('div', { class: 'pact' }, box);
    const pb = el('button', { type: 'button', class: 'btn primary sm' }, act, '⤓ ' + t('d.pdf')); pb.addEventListener('click', () => weekPdf(r, pb));
    el('span', { class: 'recl' }, act, '#' + r.oid + ' · ' + t('d.created', r.created ? ubIso(r.created).replace('T', ' ') : '–', r.creator || '–'));
    if (ADMIN) el('a', { href: editUrl(r), target: '_blank', rel: 'noopener', class: 'editl' }, act, t('edit'));
    if (WIDE_MQ.matches) el('div', { class: 'phint' }, box, t('r.keys'));
  }

  /* ---------------- Зураг ---------------- */
  function blobUrl(url) {
    if (BLOBS.has(url)) return BLOBS.get(url);
    const pr = API.blob(url).then((b) => { if (b && b.type && !/^image\//i.test(b.type)) throw new Error('not image'); return URL.createObjectURL(b); });
    pr.catch(() => BLOBS.delete(url)); BLOBS.set(url, pr); return pr;
  }
  const thumbUrl = (p, w) => p.url + (p.url.includes('?') ? '&' : '?') + 'w=' + (w || 320);
  let lazyObs = null;
  function lazyImg(box, p, w) {
    const ph = el('span', { class: 'ph-ph' }, box, '…');
    const load = () => {
      blobUrl(thumbUrl(p, w)).catch(() => blobUrl(p.url)).then((u) => {
        const img = el('img', { alt: p.name || '', decoding: 'async' }); img.onload = () => ph.remove(); img.onerror = () => { img.remove(); ph.textContent = '×'; }; img.src = u; box.appendChild(img);
      }).catch(() => { ph.textContent = '×'; });
    };
    if (!('IntersectionObserver' in window)) { load(); return; }
    if (!lazyObs) lazyObs = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { lazyObs.unobserve(e.target); if (e.target.__load) e.target.__load(); } }), { rootMargin: '300px' });
    box.__load = load; lazyObs.observe(box);
  }
  let PV = { items: [], i: 0 };
  function openPhotos(items, i) { PV = { items, i }; showPhoto(); const d = $('photoDlg'); if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); }
  function showPhoto() {
    const it = PV.items[PV.i]; if (!it) return; const r = it.r;
    $('photoTtl').textContent = fmtDate(r.date) + ' · ' + phLbl(it.p);
    $('photoCount').textContent = PV.items.length > 1 ? t('ph.n', PV.i + 1, PV.items.length) : '';
    $('photoNote').textContent = [names(r.samplers), r.acts.map((k) => t('act.' + k)).join(', ')].filter(Boolean).join(' · ');
    $('photoPrev').disabled = PV.i <= 0; $('photoNext').disabled = PV.i >= PV.items.length - 1;
    const box = $('photoBox'); box.innerHTML = ''; const ph = el('div', { class: 'ph-ph' }, box, t('ph.loading'));
    const open = $('photoOpen'); open.removeAttribute('href');
    blobUrl(it.p.url).then((u) => { if (PV.items[PV.i] !== it) return; ph.remove(); el('img', { alt: phLbl(it.p), src: u }, box); open.href = u; open.setAttribute('download', it.p.name || ('safety_' + r.date + '.jpg')); }).catch(() => { ph.textContent = t('ph.err'); });
    if (PV.items[PV.i + 1]) blobUrl(PV.items[PV.i + 1].p.url).catch(() => {});
  }

  /* ---------------- 3. Ажилтнууд ---------------- */
  function renderPeople() {
    const ppl = peopleIn(FRECS), s = sumOf(FRECS);
    $('pplSub').textContent = t('p.sub', fmtI(ppl.length));
    const wrap = $('pplTbl'); wrap.innerHTML = '';
    if (!ppl.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('pplMatrix').innerHTML = ''; return; }
    const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.person'], ['col.role'], ['col.weeks', 1], ['col.first'], ['col.last']].forEach(([k, n]) => el('th', { scope: 'col', class: n ? 'num' : null }, thr, t(k)));
    const body = el('tbody', null, tb);
    ppl.forEach((p) => {
      const tr = el('tr', { class: p.key === SELP ? 'sel' : null, tabindex: 0 }, body);
      const tn = el('td', { class: 'hole' }, tr); tn.appendChild(document.createTextNode(p.name));
      const sp = [...p.spell].filter((x) => x !== p.name); if (sp.length) el('span', { class: 'sub' }, tn, sp.join(' · '));
      const roles = [...p.roles];
      const td = el('td', null, tr); roles.forEach((rl) => { const c = el('span', { class: 'pc ' + (rl === 'sampler' ? 's' : 'h') }, td); el('i', null, c); c.appendChild(document.createTextNode(t('role.' + rl))); });
      const ws = uniq(p.recs.map((x) => x.r.week)).sort();
      el('td', { class: 'num' }, tr, fmtI(ws.length)); el('td', null, tr, fmtDate(ws[0])); el('td', null, tr, fmtDate(ws[ws.length - 1]));
      const go = () => { SELP = SELP === p.key ? null : p.key; SS.q = SELP ? p.name : ''; $('recSearch').value = SS.q; renderPeople(); };
      tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
    const mc = $('pplMatrix'); mc.innerHTML = '';
    mc.appendChild(matrixChart(s.wk, ppl, { W: Math.max(360, mc.clientWidth || 800) }));
  }

  /* ---------------- 4. Өгөгдлийн чанар ---------------- */
  function runChecks(recs) {
    const C = [], add = (id, sev, rows) => C.push({ id, sev, rows });   // rows: [{r, w, val}]
    add('inc', 'critical', recs.filter((r) => r.inc === 'YES').map((r) => ({ r, val: t('d.addr', r.addr || '–') })));
    add('incOpen', 'critical', recs.filter((r) => r.inc === 'YES' && r.addr !== 'YES').map((r) => ({ r, val: 'Addressed: ' + (r.addr || '∅') })));
    const s = sumOf(recs);
    add('gap', 'serious', s.gaps.map((x) => ({ w: x.w, val: fmtDate(x.w) + ' – ' + fmtDate(addDays(x.w, 6)) })));
    add('incNA', 'serious', recs.filter((r) => !r.inc).map((r) => ({ r, val: '∅' })));
    const byW = new Map(); recs.forEach((r) => { if (!byW.has(r.week)) byW.set(r.week, []); byW.get(r.week).push(r); });
    add('dupWeek', 'warning', [...byW.values()].filter((a) => a.length > 1).flat().map((r) => ({ r, val: byW.get(r.week).map((x) => '#' + x.oid).join(', ') })));
    add('copy', 'warning', recs.filter((r) => r.copy).map((r) => ({ r, val: '≈ ' + fmtDate(r.prev.date) + ' (' + Math.round(r.sim * 100) + '%)' })));
    add('short', 'warning', recs.filter((r) => r.text.length < CONFIG.shortText).map((r) => ({ r, val: r.text ? '«' + r.text + '»' : '∅' })));
    if (ATT_DONE) {
      add('nosig', 'warning', recs.filter((r) => !ATT_MISS.has(r.oid) && !sigOf(r)).map((r) => ({ r, val: '∅' })));
      add('nophoto', 'warning', recs.filter((r) => !ATT_MISS.has(r.oid) && !photosOf(r).length).map((r) => ({ r, val: '∅' })));
    }
    add('noprog', 'warning', recs.filter((r) => !r.progs.length).map((r) => ({ r, val: '∅' })));
    add('otherTxt', 'warning', recs.filter((r) => r.otherEmpty).map((r) => ({ r, val: 'other ∅' })));
    add('typed', 'info', recs.filter((r) => r.typed).map((r) => ({ r, val: [...r.samRaw.typed, ...r.helpRaw.typed].join(', ') })));
    add('late', 'info', recs.filter((r) => r.late > CONFIG.lateDays).map((r) => ({ r, val: '+' + fmtI(r.late) + ' ' + t('u.d') })));
    add('noloc', 'info', recs.filter((r) => r.lat == null).map((r) => ({ r, val: '∅' })));
    return C;
  }
  let ISSUE_CACHE = null;
  function issuesByRec() {
    if (ISSUE_CACHE && ISSUE_CACHE.n === FRECS && ISSUE_CACHE.a === ATT_DONE && ISSUE_CACHE.l === LANG) return ISSUE_CACHE.m;
    const m = new Map();
    runChecks(FRECS).filter((c) => c.sev !== 'info').forEach((c) => c.rows.forEach((x) => { if (!x.r) return; if (!m.has(x.r.oid)) m.set(x.r.oid, []); m.get(x.r.oid).push(t('dq.' + c.id)); }));
    ISSUE_CACHE = { n: FRECS, a: ATT_DONE, l: LANG, m }; return m;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const checks = runChecks(FRECS);
    const box = $('dqKpis'); box.innerHTML = '';
    kpi(box, t('dq.total'), fmtI(checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0)), '', [t('r.count', fmtI(FRECS.length))]);
    ['critical', 'serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq' }, list); if (c.sev === 'critical') d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d), tb = el('table', { class: 'tbl wrap' }, wrap), thr = el('tr', null, el('thead', null, tb));
      [['col.date'], ['col.samplers'], ['col.value'], ['col.edit']].forEach(([k]) => el('th', { scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb), rows = c.rows.slice().sort((a, b) => (b.r ? b.r.date : b.w).localeCompare(a.r ? a.r.date : a.w));
      rows.slice(0, 500).forEach((x) => {
        const tr = el('tr', null, body);
        const td = el('td', { style: 'white-space:nowrap' }, tr);
        if (x.r) { const b = el('button', { type: 'button', class: 'linkbtn' }, td, fmtDate(x.r.date)); b.addEventListener('click', () => openRec(x.r)); } else td.textContent = fmtDate(x.w);
        el('td', null, tr, x.r ? names(x.r.samplers) || '–' : '–'); el('td', null, tr, String(x.val));
        const te = el('td', null, tr); if (x.r) el('a', { href: editUrl(x.r), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
      });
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
  // Тайлангийн өгөгдөл (одоогийн шүүлтүүрээр), хуучнаас шинэ рүү
  function buildReport() {
    const recs = FRECS, s = sumOf(recs), ppl = peopleIn(recs), lr = recs[recs.length - 1];
    const R = { recs, s, ppl, file: 'ETT-Geotech_safety_' + F.from + '_' + F.to, date: nowUb() };
    R.period = fmtDate(F.from) + ' – ' + fmtDate(F.to);
    const flt = [F.exProg.size ? t('f.prog') + ': ' + PROGS.filter((p) => !F.exProg.has(p)).map((p) => t('prog.' + p)).join(', ') : null, F.theme ? t('f.theme') + ': ' + t('th.' + F.theme) : null].filter(Boolean).join(' · ');
    R.info = [[t('rep.period'), R.period + ' (' + fmtI(dayDiff(F.from, F.to) + 1) + ' ' + t('u.d') + ')'], [t('rep.made'), R.date], [t('rep.by'), USER || '–']].concat(flt ? [[t('rep.filter'), flt]] : []);
    const due = s.wk.filter((x) => x.w <= weekStart(ubDate(Date.now()))).length;
    R.sum = [[t('k.safe'), (s.safeDays != null ? fmtI(s.safeDays) + ' ' + t('u.d') : '–') + ' · ' + (s.lastInc ? t('k.safeSubInc', fmtDate(s.lastInc)) : t('k.safeSub', fmtDate(s.since)))],
      [t('k.inc'), fmtI(s.inc.length) + ' · ' + t('k.incSub', fmtI(s.inc.filter((r) => r.addr === 'YES').length))], [t('k.reports'), fmtI(recs.length) + (lr ? ' · ' + t('k.reportsSub', fmtDate(lr.date)) : '')],
      [t('k.cover'), pctF(s.done, due) + ' · ' + t('k.coverSub', fmtI(s.done), fmtI(due), fmtI(s.gaps.length))], [t('k.team'), fmtI(s.ppl.size) + ' · ' + t('k.teamSub', fmtI(s.sam.size), fmtI(s.hlp.size), fmt(s.avgTeam, 1))],
      [t('k.photos'), ATT_DONE ? fmtI(s.nPh) : '–']];
    R.repT = { title: t('rep.tReports'), cols: [C(t('col.date')), C(t('col.cover')), C(t('col.prog')), C(t('col.samplers')), C(t('col.helpers')), C(t('col.inc')), C(t('col.addr')), C(t('col.acts')), C(t('col.themes')), C(t('col.photos'), 'int'), C(t('col.text'))],
      rows: recs.map((r) => [r.date, fmtDate(r.from, 'short') + ' – ' + fmtDate(r.to, 'short'), r.progs.map((p) => t('prog.' + p)).join(', '), names(r.samplers), names(r.helpers), r.inc === 'YES' ? t('yes') : r.inc === 'NO' ? t('no') : '', r.addr === 'YES' ? t('yes') : r.addr === 'NO' ? t('no') : '',
        r.acts.map((k) => k === 'other' && r.other ? t('act.other') + ': ' + r.other : t('act.' + k)).join(', '), r.themes.map((k) => t('th.' + k)).join(', '), ATT_DONE ? photosOf(r).length : null, r.text]) };
    R.pplT = { title: t('rep.tPeople'), cols: [C(t('col.person')), C(t('col.role')), C(t('col.weeks'), 'int'), C(t('col.first')), C(t('col.last'))],
      rows: ppl.map((p) => { const ws = uniq(p.recs.map((x) => x.r.week)).sort(); return [p.name, [...p.roles].map((rl) => t('role.' + rl)).join(', '), ws.length, ws[0], ws[ws.length - 1]]; }) };
    R.gapT = { title: t('rep.tGaps'), cols: [C(t('col.from')), C(t('col.to'))], rows: s.gaps.map((x) => [x.w, addDays(x.w, 6)]) };
    R.themeT = { title: t('rep.tThemes'), cols: [C(t('f.theme')), C(t('col.n'), 'int')], rows: themeCount(recs).map((x) => [t('th.' + x.k), x.n]) };
    if (ADMIN) { const dq = []; runChecks(recs).forEach((c) => c.rows.forEach((x) => dq.push([t('sev.' + c.sev), t('dq.' + c.id), x.r ? x.r.date : x.w, x.r ? '#' + x.r.oid : '', String(x.val)]))); R.dqT = { title: t('rep.tDq'), cols: [C('Severity'), C('Check'), C(t('col.date')), C('ID'), C(t('col.value'))], rows: dq }; }
    return R;
  }
  const cellTxt = (v, c) => v == null || v === '' ? '–' : c && c.k === 'int' ? fmtI(v) : String(v);
  function repSvgs(R) {
    const W = 1100;
    const weeks = R.s.wk.length ? weekChart(R.s.wk, { W, H: 360, exp: true, title: t('rep.cWeeks'), sub: R.period }) : null;
    const ac = actCount(R.recs), th = themeCount(R.recs);
    const acts = ac.length ? hbarChart(ac.map((x) => ({ label: t('act.' + x.k), n: x.n })), { W, exp: true, title: t('rep.cActs'), color: BAR_C, max: R.recs.length, of: R.recs.length }) : null;
    const themes = th.length ? hbarChart(th.map((x) => ({ label: t('th.' + x.k), n: x.n })), { W, exp: true, title: t('rep.cThemes'), color: THEME_C }) : null;
    const matrix = R.ppl.length ? matrixChart(R.s.wk, R.ppl, { W, exp: true, title: t('rep.cMatrix') }) : null;
    return { weeks, acts, themes, matrix };
  }
  async function repImages(R) { const sv = repSvgs(R), out = {}; for (const k of Object.keys(sv)) if (sv[k]) out[k] = await svgPng(sv[k], 2); return out; }
  function posterSvg(R) {
    const W = 1100, sv = repSvgs(R), parts = [sv.weeks, sv.acts, sv.themes, sv.matrix].filter(Boolean);
    const head = 150, H = head + parts.reduce((a, p) => a + (+p.getAttribute('height')) + 14, 0) + 30;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg);
    S('rect', { x: 0, y: 0, width: W, height: 6, fill: '#2e8540' }, svg);
    tx(svg, 24, 42, t('rep.title'), { 'font-size': 22, 'font-weight': 700, fill: '#0c2839' });
    tx(svg, 24, 66, R.period + ' · RegaPro · ' + t('crumb'), { 'font-size': 12.5 });
    const boxes = R.sum.slice(0, 5), bw = (W - 48 - 4 * 12) / 5;
    boxes.forEach((b, i) => { const x = 24 + i * (bw + 12); S('rect', { x, y: 84, width: bw, height: 52, rx: 8, fill: '#f3f6f8' }, svg); tx(svg, x + 12, 104, b[0], { 'font-size': 11 }); const v = b[1].split(' · ')[0], mc = Math.floor((bw - 24) / 8.3); tx(svg, x + 12, 126, v.length > mc ? v.slice(0, mc - 1) + '…' : v, { 'font-size': 14, 'font-weight': 700, fill: '#191919' }); });
    let y = head;
    parts.forEach((p) => { const h = +p.getAttribute('height'); const n = S('svg', { x: 0, y, width: W, height: h, viewBox: p.getAttribute('viewBox') }, svg); [...p.childNodes].forEach((c) => n.appendChild(c)); y += h + 14; });
    tx(svg, W - 24, H - 12, R.date, { 'text-anchor': 'end', 'font-size': 10 });
    return svg;
  }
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
    const yA = kv(R.info, MG, 27, 110), yB = kv(R.sum, MG + 118, 27, PW - 2 * MG - 118);
    let y = Math.max(yA, yB) + 4;
    if (IM.weeks) img(IM.weeks, MG, y, PW - 2 * MG, PH - y - 12);
    if (IM.acts || IM.themes) { doc.addPage(); y = 12; if (IM.acts) y += img(IM.acts, MG, y, PW - 2 * MG, 70) + 6; if (IM.themes) img(IM.themes, MG, y, PW - 2 * MG, PH - y - 12); }
    if (IM.matrix) { doc.addPage(); img(IM.matrix, MG, 12, PW - 2 * MG, PH - 26); }
    const table = (tb, maxRows, colW) => {
      if (!tb || !tb.rows.length) return;
      doc.addPage(); font('bold', 12, NAVY); doc.text(tb.title, MG, 15);
      const rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      doc.autoTable({ startY: 19, head: [tb.cols.map((c) => c.t)], body: rows.map((r) => r.map((v, i) => cellTxt(v, tb.cols[i]))), margin: { left: MG, right: MG, top: 14, bottom: 14 }, theme: 'grid',
        styles: { font: 'Inter', fontSize: 7.6, cellPadding: 1.2, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak', valign: 'top' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] },
        columnStyles: Object.fromEntries(tb.cols.map((c, i) => [i, Object.assign({ halign: c.k ? 'right' : 'left' }, colW && colW[i] ? { cellWidth: colW[i] } : {})])) });
      if (rows.length < tb.rows.length) { font('normal', 8.5, GRAYc); doc.text(t('rep.more', fmtI(tb.rows.length)), MG, doc.lastAutoTable.finalY + 5); }
    };
    table(R.repT, 0, [19, 18, 18, 24, 26, 11, 13, 28, 26, 9, 'auto']); table(R.pplT); table(R.gapT); table(R.themeT);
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
    const tcell = (txt, o) => new TableCell({ width: { size: o.w, type: WidthType.DXA }, shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined, margins: { top: 40, bottom: 40, left: 70, right: 70 },
      borders: { top: thin, bottom: thin, left: thin, right: thin }, children: [new Paragraph({ alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [run(txt, { b: o.b, size: o.size || 16, color: o.color })] })] });
    const table = (tb, wts) => {
      const ws0 = wts || tb.cols.map(() => 1), tot = ws0.reduce((a, b) => a + b, 0), ws = ws0.map((w) => Math.round(CW * w / tot));
      return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED,
        rows: [new TableRow({ tableHeader: true, children: tb.cols.map((c, i) => tcell(c.t, { b: true, fill: '0C2839', color: 'FFFFFF', w: ws[i], right: !!c.k, size: 15 })) })]
          .concat(tb.rows.map((r, ri) => new TableRow({ cantSplit: false, children: r.map((v, i) => tcell(cellTxt(v, tb.cols[i]), { w: ws[i], right: !!tb.cols[i].k, fill: ri % 2 ? 'F8FAFB' : undefined, size: 15 })) }))) });
    };
    const kvT = (rows) => { const iw = [Math.round(CW * 0.28), Math.round(CW * 0.72)]; return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: iw, layout: TableLayoutType.FIXED, rows: rows.map((p) => new TableRow({ children: [tcell(p[0], { b: true, w: iw[0], fill: 'F3F6F8' }), tcell(p[1], { w: iw[1] })] })) }); };
    const image = (im, wmm, hmax) => { let w = wmm, h = w * im.h / im.w; if (hmax && h > hmax) { h = hmax; w = h * im.w / im.h; } return new ImageRun({ type: 'png', data: im.data, transformation: { width: PX(w), height: PX(h) } }); };
    const H = (txt, pb) => para([run(txt, { b: true, size: 26, color: '0C2839' })], { spacing: { before: 200, after: 100 }, keepNext: true, pb });
    const kids = [para([run(t('rep.title'), { b: true, size: 34, color: '0C2839' })]), para([run(R.period + ' · RegaPro · ' + t('crumb'), { size: 17, color: '5B6670' })], { spacing: { after: 120 } }), kvT(R.info), H(t('rep.sum')), kvT(R.sum)];
    if (IM.weeks) kids.push(para([image(IM.weeks, CWmm, 120)], { pb: true }));
    if (IM.acts) kids.push(para([image(IM.acts, CWmm, 70)], { pb: true }));
    if (IM.themes) kids.push(para([image(IM.themes, CWmm, 100)]));
    if (IM.matrix) kids.push(para([image(IM.matrix, CWmm, 160)], { pb: true }));
    // 7 хоногийн тайлан бүрийг бүтэн текстээр
    kids.push(H(t('rep.tReports'), true));
    R.recs.slice().reverse().forEach((r) => {
      kids.push(para([run(fmtDate(r.date) + ' · ' + t('d.cover', fmtDate(r.from, 'short'), fmtDate(r.to, 'short')), { b: true, size: 21, color: '0C2839' })], { spacing: { before: 160, after: 40 }, keepNext: true }));
      kids.push(para([run(t('role.sampler') + ': ', { b: true }), run(names(r.samplers) || '–'), run('   ' + t('role.helper') + ': ', { b: true }), run(names(r.helpers) || '–')], { keepNext: true }));
      kids.push(para([run(t('col.acts') + ': ', { b: true }), run(r.acts.map((k) => t('act.' + k)).join(', ') || '–'), run('   ' + t('col.inc') + ': ', { b: true }), run(r.inc === 'YES' ? t('yes') : r.inc === 'NO' ? t('no') : '–'), run('   ' + t('col.addr') + ': ', { b: true }), run(r.addr === 'YES' ? t('yes') : r.addr === 'NO' ? t('no') : '–')], { keepNext: true }));
      kids.push(para([run(r.text || t('d.noText'), { size: 18 })], { spacing: { after: 100 } }));
    });
    [[R.pplT], [R.gapT], [R.themeT]].forEach(([tb]) => { if (!tb.rows.length) return; kids.push(H(tb.title, true), table(tb)); });
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(t('rep.title') + ' · ' + R.period + ' · ', { size: 15, color: '5B6670' }), new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 15, color: '5B6670', font: FONT })] })] });
    const doc = new Document({ creator: 'RegaPro', title: t('rep.title'), styles: { default: { document: { run: { font: FONT, size: 18 } } } },
      sections: [{ properties: { page: { size: { width: tw(210), height: tw(297), orientation: PageOrientation.LANDSCAPE }, margin: { top: tw(14), bottom: tw(14), left: tw(15), right: tw(15) } } }, footers: { default: footer }, children: kids }] });
    saveBlob(await Packer.toBlob(doc), R.file + '.docx');
  }
  async function repXlsx(R, IM) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839';
    const sheet = (title, tb, widths, wrapCols) => {
      const ws = wb.addWorksheet(title.slice(0, 31).replace(/[[\]:*?/\\]/g, ' '), { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.columns = tb.cols.map((c, i) => ({ header: c.t, width: (widths && widths[i]) || Math.max(11, Math.min(40, c.t.length + 4)), style: c.k ? { numFmt: '#,##0' } : {} }));
      ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true }; });
      ws.getRow(1).height = 30;
      tb.rows.forEach((r) => { const row = ws.addRow(r.map((v) => (v == null || v === '' ? null : v))); (wrapCols || []).forEach((i) => { row.getCell(i + 1).alignment = { wrapText: true, vertical: 'top' }; }); row.alignment = row.alignment || {}; });
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: tb.cols.length } };
      return ws;
    };
    const ws0 = wb.addWorksheet(t('rep.xMain'));
    ws0.getColumn(1).width = 30; ws0.getColumn(2).width = 70;
    ws0.getCell('A1').value = t('rep.title'); ws0.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    ws0.getCell('A2').value = R.period + ' · RegaPro · ' + t('crumb'); ws0.getCell('A2').font = { color: { argb: 'FF5B6670' } };
    R.info.concat([['', '']], R.sum).forEach((p, i) => { const r = ws0.getRow(4 + i); if (!p[0]) return; r.getCell(1).value = p[0]; r.getCell(1).font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6F8' } }; r.getCell(2).value = p[1]; r.getCell(2).alignment = { wrapText: true }; });
    let row = 4 + R.info.length + 1 + R.sum.length + 2;
    ['weeks', 'acts', 'themes', 'matrix'].forEach((k) => { const im = IM[k]; if (!im) return; const w = 1000, h = Math.round(w * im.h / im.w); ws0.addImage(wb.addImage({ base64: im.dataUrl, extension: 'png' }), { tl: { col: 0, row }, ext: { width: w, height: h } }); row += Math.ceil(h / 20) + 2; });
    sheet(t('rep.tReports'), R.repT, [12, 14, 20, 26, 34, 10, 12, 40, 34, 8, 110], [3, 4, 7, 8, 10]);
    sheet(t('rep.tPeople'), R.pplT, [24, 26, 10, 12, 12]); sheet(t('rep.tGaps'), R.gapT, [14, 14]); sheet(t('rep.tThemes'), R.themeT, [36, 10]);
    if (R.dqT) sheet(t('rep.tDq'), R.dqT, [12, 40, 12, 8, 60]);
    saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), R.file + '.xlsx');
  }
  function repCsv(R) {
    const esc = (v) => { if (v == null) return ''; const s = String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const tb = R.repT, lines = [tb.cols.map((c) => esc(c.t)).join(',')].concat(tb.rows.map((r) => r.map(esc).join(',')));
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
    $('expScope').textContent = t('exp.scope', fmtDate(F.from), fmtDate(F.to), fmtI(FRECS.length));
    $('expStatus').textContent = ''; const d = $('expDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  // Нэг 7 хоногийн тайлан (A4 босоо): мэдээлэл, текст, зураг, гарын үсэг
  const blobDataUrl = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
  async function imgData(p, w) {
    try { const b = await API.blob(w ? thumbUrl(p, w) : p.url).catch(() => API.blob(p.url)); const du = await blobDataUrl(b); const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = du; }); return { du, w: im.naturalWidth || 1, h: im.naturalHeight || 1, fmt: /png/i.test(b.type) ? 'PNG' : 'JPEG' }; } catch (e) { return null; }
  }
  async function weekPdf(r, btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = t('exp.busy');
    try {
      await loadLib('jspdf'); await loadLib('autotable');
      const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      await pdfFonts(doc);
      const PW = 210, PH = 297, MG = 14, NAVY = [12, 40, 57], GRAYc = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
      const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
      doc.setFillColor(46, 133, 64); doc.rect(0, 0, PW, 3, 'F');
      font('bold', 16, NAVY); doc.text(t('wr.title'), PW / 2, 17, { align: 'center' });
      font('normal', 9.5, GRAYc); doc.text(t('wr.sub') + ' · ' + fmtDate(r.date), PW / 2, 23, { align: 'center' });
      const yn = (v) => v === 'YES' ? t('yes') : v === 'NO' ? t('no') : '–';
      const info = [[t('col.date'), fmtDate(r.date) + ' · ' + t('wd')[weekday(r.date)]], [t('col.cover'), fmtDate(r.from) + ' – ' + fmtDate(r.to)], [t('col.prog'), r.progs.map((p) => t('prog.' + p)).join(', ') || '–'],
        [t('role.sampler'), names(r.samplers) || '–'], [t('role.helper'), names(r.helpers) || '–'], [t('col.acts'), r.acts.map((k) => t('act.' + k)).join(', ') || '–']]
        .concat(r.other ? [[t('col.other'), r.other]] : [], [[t('col.inc'), yn(r.inc)], [t('col.addr'), yn(r.addr)]]);
      doc.autoTable({ startY: 28, body: info, margin: { left: MG, right: MG }, theme: 'grid', styles: { font: 'Inter', fontSize: 9, cellPadding: 1.6, lineColor: LINE, lineWidth: 0.15, textColor: INK, overflow: 'linebreak' }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [243, 246, 248], cellWidth: 46 } },
        didParseCell: (d) => { if (d.row.index >= info.length - 2 && d.column.index === 1 && d.row.index === info.length - 2 && r.inc === 'YES') d.cell.styles.textColor = [179, 38, 30]; } });
      let y = doc.lastAutoTable.finalY + 7;
      font('bold', 11, NAVY); doc.text(t('d.text'), MG, y); y += 5;
      font('normal', 9.5, INK); const ls = doc.splitTextToSize(r.text || t('d.noText'), PW - 2 * MG);
      ls.forEach((l) => { if (y > PH - 16) { doc.addPage(); y = 18; } doc.text(l, MG, y); y += 4.6; });
      y += 4;
      const ps = photosOf(r).slice(0, 6);
      if (ps.length) {
        const ims = await Promise.all(ps.map((p) => imgData(p, 900)));
        const cols = 3, gw = (PW - 2 * MG - (cols - 1) * 4) / cols, gh = gw * 0.75;
        if (y + 8 + gh > PH - 16) { doc.addPage(); y = 18; }
        font('bold', 11, NAVY); doc.text(t('wr.photos'), MG, y); y += 3;
        ims.forEach((im, i) => {
          if (i && i % cols === 0) { y += gh + 4; if (y + gh > PH - 14) { doc.addPage(); y = 18; } }
          const x = MG + (i % cols) * (gw + 4);
          doc.setDrawColor.apply(doc, LINE); doc.rect(x, y, gw, gh);
          if (im) { let w = gw, h = w * im.h / im.w; if (h > gh) { h = gh; w = h * im.w / im.h; } try { doc.addImage(im.du, im.fmt, x + (gw - w) / 2, y + (gh - h) / 2, w, h, undefined, 'FAST'); } catch (e) { /* зураг уншигдсангүй */ } }
        });
        y += gh + 8;
      }
      const sg = sigOf(r), sim = sg ? await imgData(sg) : null;
      if (y > PH - 50) { doc.addPage(); y = 18; }
      font('bold', 11, NAVY); doc.text(t('wr.sig'), MG, y); y += 3;
      doc.setDrawColor.apply(doc, LINE); doc.roundedRect(MG, y, 80, 34, 2, 2);
      font('normal', 8.5, GRAYc); doc.text(names(r.samplers) || '—', MG + 3, y + 5.5);
      if (sim) { let w = 74, h = w * sim.h / sim.w; if (h > 22) { h = 22; w = h * sim.w / sim.h; } try { doc.addImage(sim.du, sim.fmt, MG + (80 - w) / 2, y + 8, w, h, undefined, 'FAST'); } catch (e) { /* алгасна */ } }
      else { font('normal', 8, GRAYc); doc.text(t('wr.noSig'), MG + 3, y + 20); }
      font('normal', 7.5, GRAYc); doc.text(t('wr.made', nowUb()) + (USER ? ' · ' + USER : ''), MG, PH - 8); doc.text('#' + r.oid, PW - MG, PH - 8, { align: 'right' });
      saveBlob(doc.output('blob'), 'ETT-Geotech_HSE-weekly_' + r.date + '.pdf');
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
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => setTab(b.id.slice(2))));
    $('presets').addEventListener('click', (e) => { const b = e.target.closest('button[data-days]'); if (!b || !RECS.length) return; setPreset(b.dataset.days); update(); });
    const onDate = () => { let a = $('dFrom').value, b = $('dTo').value; if (!a || !b) return; if (a > b) { const x = a; a = b; b = x; } F.from = a; F.to = b; F.preset = 'custom'; update(); };
    $('dFrom').addEventListener('change', onDate); $('dTo').addEventListener('change', onDate);
    $('clearAll').addEventListener('click', () => { F.exProg.clear(); F.theme = null; setPreset('all'); renderFilters(); update(); });
    let sq = null; $('recSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { SS.q = e.target.value; if (TAB === 'reports') renderReports(); }, 160); });
    $('refreshBtn').addEventListener('click', () => { if (API) loadData(true); });
    $('filterToggle').addEventListener('click', () => { const f = $('filters'); const o = !f.classList.contains('open'); f.classList.toggle('open', o); $('filterToggle').setAttribute('aria-expanded', String(o)); });
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); ISSUE_CACHE = null; if (RECS.length) { renderFilters(); update(); } }));
    $('expBtn').addEventListener('click', openExport); $('expBtnTop').addEventListener('click', openExport);
    $('expClose').addEventListener('click', () => $('expDlg').close()); $('expCancel').addEventListener('click', () => $('expDlg').close()); $('expGo').addEventListener('click', runExport);
    $('photoClose').addEventListener('click', () => $('photoDlg').close());
    $('photoPrev').addEventListener('click', () => { if (PV.i > 0) { PV.i--; showPhoto(); } });
    $('photoNext').addEventListener('click', () => { if (PV.i < PV.items.length - 1) { PV.i++; showPhoto(); } });
    $('photoDlg').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') $('photoPrev').click(); if (e.key === 'ArrowRight') $('photoNext').click(); });
    $('photoDlg').addEventListener('click', (e) => { if (e.target === $('photoDlg')) $('photoDlg').close(); });
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== TAB) setTab(h, true); });
    if (window.ResizeObserver) { let rt = null, lw = 0; new ResizeObserver(() => { const w = $('main').clientWidth; if (Math.abs(w - lw) < 4) return; lw = w; clearTimeout(rt); rt = setTimeout(renderTab, 140); }).observe($('main')); }
    setInterval(() => { if (!document.hidden && API && RECS.length) loadData(true); }, CONFIG.refreshMin * 60e3);
  }

  /* ---------------- Эхлэл ---------------- */
  function boot() {
    applyI18n(); wire();
    const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h, true);
    if (window.SAF_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.SAF_FIXTURE;
      API = { query: () => Promise.reject(new Error('fixture')), get: (url, q) => {
        if (/queryAttachments$/.test(url)) { const ids = String((q || {}).objectIds || '').split(',').map(Number); return Promise.resolve({ attachmentGroups: ids.filter((i) => fx.att[i]).map((i) => ({ parentObjectId: i, attachmentInfos: fx.att[i].map(([id, kw]) => ({ id, name: 'saf' + i + '_' + id + '.jpg', contentType: 'image/jpeg', keywords: kw })) })) }); }
        return Promise.reject(new Error('fixture')); }, blob: (url) => { const k = +(/attachments\/(\d+)/.exec(url) || [0, 1])[1]; return fetch(fx.photos[k % fx.photos.length]).then((r) => r.blob()); } };
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      if (fx.now) Date.now = () => fx.now;
      ingest(fx.rows); setPreset(fx.preset || 'all'); $('loading').style.display = 'none'; renderFilters(); update(); setAdmin(fx.admin !== false);
      loadAttachments().then(() => { ATT_DONE = true; ISSUE_CACHE = null; renderTab(); });
      return;
    }
    if (typeof window.require !== 'function') { showError(t('err.lib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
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
  window.SAF = { boot, _state: F, _dbg: () => ({ RECS, PEOPLE }) };
})();
