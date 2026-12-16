/* =====================================================================
   RegaPro · ETT Geotech — Усны түвшин (цооног дахь усны түвшний хэмжилт)
   Өгөгдөл: «Water Depth» маягт — нэг бүртгэл = нэг ээлжийн хэмжилт (цооног,
     хэмжигч, обсадны өндөр); дотор нь олон мөр: цооногийн гүн, обсад доторх /
     ил цооногийн усны гүн, газрын гадаргаас тооцсон усны түвшин, цаг, тайлбар.
   Нэвтрэлт: ArcGIS OAuth (ЭТТ төвийн нийтлэг апп). Хуудас өгөгдөл хадгалахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    svc: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/service_a6bacbe471e54406a417b92d56024e69/FeatureServer',
    formItemId: '63ea80b1455748babe9af5db69404f74',
    tzOffsetH: 8,
    refreshMin: 15,
    lateDays: 2,          // хэмжсэн огнооноос хойш хэдэн өдрийн дараа оруулсныг «хожуу» гэх
    farKm: 1.5,           // цооногийн байрлалаас ийм зайнаас илүү бол «өөр газраас оруулсан»
    activeDays: 7         // сүүлийн хэмжилтээс хойш ийм хугацаанд бол «идэвхтэй» цооног
  };
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;
  const FONT_SVG = 'Inter, Segoe UI, Arial, sans-serif';

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Усны түвшин · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Усны түвшин',
      asof: 'Сүүлийн хэмжилт: {0} · {1} цооног', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      download: 'Тайлан татах', 'exp.btn': 'Тайлан татах', cancel: 'Болих', filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', loading: 'Өгөгдөл ачаалж байна…', noData: 'Сонгосон хугацаанд хэмжилт алга',
      'tab.overview': 'Тойм', 'tab.holes': 'Цооног', 'tab.sessions': 'Хэмжилтүүд', 'tab.dq': 'Өгөгдлийн чанар',
      'f.period': 'Хугацаа', 'f.from': 'Эхлэх', 'f.to': 'Дуусах', 'f.type': 'Цооногийн төрөл', 'f.logger': 'Хэмжигч',
      'p.30': '30 хоног', 'p.90': '90 хоног', 'p.year': 'Энэ он', 'p.all': 'Бүгд',
      'type.WTSBH': 'WTSBH — геотехникийн', 'type.OBH': 'OBH — ажиглалтын', 'type.BTEBH': 'BTEBH', 'type.other': 'Бусад',
      'u.m': 'м', 'u.d': 'хоног', 'u.n': 'хэмжилт',
      // KPI
      'k.holes': 'Цооног', 'k.holesSub': 'Идэвхтэй: {0}', 'k.meas': 'Хэмжилт', 'k.measSub': '{0} бүртгэлд',
      'k.last': 'Сүүлийн хэмжилт', 'k.lastSub': '{0} · {1} м гүнд', 'k.lvl': 'Усны түвшин (медиан)', 'k.lvlSub': 'Ихэнх нь {0}–{1} м',
      'k.deep': 'Хамгийн гүн хэмжилт', 'k.deepSub': '{0}', 'k.who': 'Хэмжигч', 'k.whoSub': 'Хамгийн их: {0}',
      // графикууд
      'c.timeline': 'Цооног бүрийн хэмжилтийн хугацаа', 'c.timelineSub': 'зураас бүр нэг ээлжийн бүртгэл',
      'c.range': 'Усны түвшин цооног бүрээр', 'c.rangeSub': 'газрын гадаргаас, м',
      'c.who': 'Хэмжигч бүрийн бүртгэл', 'c.latest': 'Усны түвшний профайл · бүх цооног', 'c.allSub': 'Цооног бүрийн хэмжилтийг гүнээр нь давхарласан', 'c.lastRow': 'Сүүлийн:', 'c.allHint': 'Чип дээр дарж цооногийг асаах/унтраах, давхар дарж зөвхөн түүнийг харуулах', 'c.allMore': '+{0} бусад', 'c.allLess': 'Цөөн харуулах', 'c.allAll': 'Бүгд', 'c.profile': 'Усны түвшин ба цооногийн гүн',
      'lg.range': 'хамгийн бага – их', 'lg.iqr': 'дунд хэсэг (50%)', 'lg.med': 'медиан', 'lg.cased': 'обсад доторх', 'lg.open': 'ил цооног', 'lg.medLine': 'медиан түвшин',
      'ax.depth': 'Цооногийн гүн (м)', 'ax.lvl': 'Усны түвшин (м)', 'ax.date': 'Огноо',
      'more': 'Цооногийг харах →',
      // хүснэгт
      'col.hole': 'Цооног', 'col.type': 'Төрөл', 'col.period': 'Хугацаа', 'col.first': 'Эхний', 'col.last': 'Сүүлийн', 'col.sessions': 'Бүртгэл', 'col.meas': 'Хэмжилт',
      'col.maxDepth': 'Гүн хүртэл', 'col.med': 'Медиан', 'col.min': 'Бага', 'col.max': 'Их', 'col.lastLvl': 'Сүүлийн түвшин', 'col.date': 'Огноо', 'col.time': 'Цаг',
      'col.logger': 'Хэмжигч', 'col.depth': 'Гүн (м)', 'col.raw': 'Хэмжсэн (м)', 'col.casing': 'Обсад (м)', 'col.lvl': 'Түвшин (м)', 'col.kind': 'Хаана', 'col.note': 'Тайлбар',
      'col.rows': 'Мөр', 'col.depthR': 'Гүн', 'col.lvlR': 'Түвшин', 'col.value': 'Утга', 'col.edit': 'Засах', 'col.lat': 'Өргөрөг', 'col.lon': 'Уртраг', 'col.flag': 'Тэмдэглэгээ',
      'kind.cased': 'Обсад', 'kind.open': 'Ил цооног',
      'h.search': 'Цооног хайх', 'h.count': '{0} цооног', 'h.pick': 'Жагсаалтаас цооног сонгоно уу',
      'h.sum': '{0} – {1} · {2} бүртгэл · {3} хэмжилт', 'h.depth': 'Өрөмдсөн гүн хүртэл', 'h.casing': 'Обсадны өндөр', 'h.loc': 'Байрлал',
      'h.meas': 'Хэмжилтүүд', 'h.iqr': 'дунд 50%: {0}–{1} м', 'h.to': '{0} м хүртэл', 'h.pdf': 'Цооногийн тайлан (PDF)', 'h.inferred': 'цооногийн дугаар бөглөөгүй — дараалал, огнооноос таамагласан',
      'h.dupHid': 'Давхар оруулсан {0} хэмжилтийг тооцоонд оруулаагүй', 'h.excl': 'тооцоонд ороогүй',
      's.search': 'Огноо, цооног, хэмжигч, тайлбараар хайх', 's.count': '{0} бүртгэл', 's.pick': 'Жагсаалтаас бүртгэл сонгоно уу',
      's.rows': '{0} хэмжилт', 's.created': 'Оруулсан: {0} · {1}', 's.notes': 'Тайлбар', 's.keys': '↑ ↓ товчоор дараагийн бүртгэл рүү шилжинэ',
      's.noDate': 'огноо бөглөөгүй — оруулсан огноог ашиглав', 'edit': 'Засах ↗', 'none': '–',
      // өгөгдлийн чанар
      'sev.critical': 'Ноцтой', 'sev.serious': 'Анхаарах', 'sev.warning': 'Сануулга', 'sev.info': 'Мэдээлэл',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Сонгосон хугацаанд асуудал илрээгүй',
      'dq.depthTypo': 'Цооногийн гүн бодит бус их', 'dq.depthTypo.w': 'Тухайн цооногийн бусад хэмжилтээс хэт их (жишээ нь 287.5-ийн оронд 2875). Тооцоо, графикт оруулаагүй — засна уу.',
      'dq.noHole': 'Цооногийн дугааргүй бүртгэл', 'dq.noHole.w': 'Цооног сонгоогүй. Тухайн өдрийн бусад бүртгэлээс цооногийг таамагласан — маягтад засна уу.',
      'dq.noDate': 'Огноогүй бүртгэл', 'dq.noDate.w': 'Хэмжилтийн огноо бөглөөгүй тул оруулсан огноог ашиглав.',
      'dq.seq': 'Гүн дарааллаас зөрсөн', 'dq.seq.w': 'Өмнөх, дараагийн хэмжилтийн гүнээс огцом зөрүүтэй — бичихдээ алдсан байж болзошгүй.',
      'dq.dup': 'Давхар оруулсан хэмжилт', 'dq.dup.w': 'Ижил цооног, ижил гүн, ижил утгатай хэмжилт өөр бүртгэлд дахин орсон. Эхнийхийг нь үлдээж, бусдыг тооцоонд оруулаагүй.',
      'dq.calc': 'Түвшний тооцоо зөрүүтэй', 'dq.calc.w': 'Газрын гадаргаас тооцсон түвшин ≠ хэмжсэн утга − обсадны өндөр. Обсадны өндөр өөрчлөгдсөн эсвэл буруу бөглөсөн байж болно.',
      'dq.repDiff': 'Мөрийн цооног бүртгэлийнхээс өөр', 'dq.repDiff.w': 'Хэмжилтийн мөрөнд бичсэн цооног нь бүртгэлийн цооногоос өөр байна.',
      'dq.holeOther': 'Цооногийг «Бусад»-аар бичсэн', 'dq.holeOther.w': 'Жагсаалтад байхгүй тул гараар бичсэн. Жагсаалтад нэмэх эсвэл бичлэгийг нэгтгэх хэрэгтэй.',
      'dq.noDepth': 'Цооногийн гүнгүй мөр', 'dq.noDepth.w': 'Хэмжилтийн гүн бөглөөгүй тул профайл графикт ороогүй.',
      'dq.noLvl': 'Усны гүнгүй мөр', 'dq.noLvl.w': 'Обсад доторх ч, ил цооногийн ч усны гүн бөглөөгүй.',
      'dq.noLogger': 'Хэмжигчгүй бүртгэл', 'dq.noLogger.w': 'Хэмжилт хийсэн хүнийг бөглөөгүй.',
      'dq.casing': 'Обсадны өндөр ер бусын', 'dq.casing.w': 'Тухайн цооногийн бусад бүртгэлийн обсадны өндрөөс өөр эсвэл 0 / хоосон.',
      'dq.jump': 'Усны түвшин огцом их', 'dq.jump.w': 'Тухайн цооногийн бусад хэмжилтээс эрс их — хэмжилт, бичлэгийг шалгана уу.',
      'dq.late': 'Хожуу оруулсан', 'dq.late.w': 'Хэмжсэн өдрөөс 2-оос дээш хоногийн дараа системд оруулсан.',
      'dq.noloc': 'Байршилгүй', 'dq.noloc.w': 'GPS байршил ирээгүй (0, 0).',
      'dq.farloc': 'Цооногоос хол газраас оруулсан', 'dq.farloc.w': 'Байршил нь цооногоос 1.5 км-ээс хол (ихэвчлэн хуаранд ирээд оруулсан).',
      'dq.noTime': 'Хэмжсэн цаггүй мөр', 'dq.noTime.w': 'Мөр бүрийн хэмжилтийн цагийг бөглөөгүй.',
      // тайлан
      'exp.title': 'Тайлан татах', 'exp.scope': 'Хамрах хүрээ: {0} – {1} · {2} цооног · {3} хэмжилт', 'exp.fmt': 'Хэлбэр',
      'exp.pdf': 'PDF', 'exp.pdfD': 'Хэвлэхэд бэлэн, график + хүснэгт', 'exp.docx': 'Word', 'exp.docxD': 'Засварлах боломжтой баримт', 'exp.xlsx': 'Excel', 'exp.xlsxD': 'График + бүх хүснэгт, хэмжилт бүр',
      'exp.csv': 'CSV', 'exp.csvD': 'Хэмжилт бүр мөрөөр, бусад программд', 'exp.png': 'PNG', 'exp.pngD': 'Нэг хуудас зураг', 'exp.svg': 'SVG', 'exp.svgD': 'Вектор зураг',
      'exp.go': 'Татах', 'exp.cancel': 'Болих', 'exp.busy': 'Бэлтгэж байна…', 'exp.done': 'Татаж авлаа ✓', 'exp.err': 'Алдаа: {0}',
      'rep.title': 'Усны түвшний хэмжилтийн тайлан', 'rep.period': 'Хугацаа', 'rep.made': 'Бэлтгэсэн', 'rep.by': 'Бэлтгэсэн хүн', 'rep.filter': 'Шүүлтүүр',
      'rep.sum': 'Хураангуй', 'rep.tHoles': 'Цооног бүрийн хураангуй', 'rep.tMeas': 'Бүх хэмжилт', 'rep.tWho': 'Хэмжигч', 'rep.tDq': 'Өгөгдлийн чанар', 'rep.xMain': 'Хураангуй',
      'rep.cTimeline': 'Зураг 1. Цооног бүрийн хэмжилтийн хугацаа', 'rep.cRange': 'Зураг 2. Усны түвшин цооног бүрээр (газрын гадаргаас)', 'rep.cWho': 'Зураг 3. Хэмжигч бүрийн бүртгэл',
      'rep.cProfile': 'Зураг {0}. {1} — усны түвшин ба цооногийн гүн', 'rep.more': 'Эхний мөрүүдийг харууллаа, бүтэн жагсаалт: {0} мөр — Excel-ээс үзнэ үү',
      'hr.title': 'Цооногийн усны түвшний тайлан', 'hr.made': 'Бэлтгэсэн: {0}', 'hr.sum': 'Хураангуй', 'hr.meas': 'Хэмжилтүүд',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}',
      'all': 'Бүгд', 'yes': 'Тийм', 'no': 'Үгүй'
    },
    en: {
      docTitle: 'Water level · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Water level',
      asof: 'Latest measurement: {0} · {1} holes', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      download: 'Download report', 'exp.btn': 'Download report', cancel: 'Cancel', filters: 'Filters', clear: 'Clear', loading: 'Loading data…', noData: 'No measurements in the selected period',
      'tab.overview': 'Overview', 'tab.holes': 'Holes', 'tab.sessions': 'Measurements', 'tab.dq': 'Data quality',
      'f.period': 'Period', 'f.from': 'From', 'f.to': 'To', 'f.type': 'Hole type', 'f.logger': 'Logger',
      'p.30': '30 days', 'p.90': '90 days', 'p.year': 'This year', 'p.all': 'All',
      'type.WTSBH': 'WTSBH — geotechnical', 'type.OBH': 'OBH — observation', 'type.BTEBH': 'BTEBH', 'type.other': 'Other',
      'u.m': 'm', 'u.d': 'days', 'u.n': 'readings',
      'k.holes': 'Holes', 'k.holesSub': 'Active: {0}', 'k.meas': 'Readings', 'k.measSub': 'in {0} records',
      'k.last': 'Latest reading', 'k.lastSub': '{0} · at {1} m', 'k.lvl': 'Water level (median)', 'k.lvlSub': 'Mostly {0}–{1} m',
      'k.deep': 'Deepest reading', 'k.deepSub': '{0}', 'k.who': 'Loggers', 'k.whoSub': 'Most: {0}',
      'c.timeline': 'Measurement period per hole', 'c.timelineSub': 'each tick is one record',
      'c.range': 'Water level per hole', 'c.rangeSub': 'below ground, m',
      'c.who': 'Records per logger', 'c.latest': 'Water level profile · all holes', 'c.allSub': 'Every hole’s readings overlaid by depth', 'c.lastRow': 'Latest:', 'c.allHint': 'Click a chip to show/hide a hole, double-click to show only that hole', 'c.allMore': '+{0} more', 'c.allLess': 'Show fewer', 'c.allAll': 'All', 'c.profile': 'Water level vs hole depth',
      'lg.range': 'min – max', 'lg.iqr': 'middle 50%', 'lg.med': 'median', 'lg.cased': 'cased', 'lg.open': 'open hole', 'lg.medLine': 'median level',
      'ax.depth': 'Hole depth (m)', 'ax.lvl': 'Water level (m)', 'ax.date': 'Date',
      'more': 'Open hole →',
      'col.hole': 'Hole', 'col.type': 'Type', 'col.period': 'Period', 'col.first': 'First', 'col.last': 'Last', 'col.sessions': 'Records', 'col.meas': 'Readings',
      'col.maxDepth': 'To depth', 'col.med': 'Median', 'col.min': 'Min', 'col.max': 'Max', 'col.lastLvl': 'Latest level', 'col.date': 'Date', 'col.time': 'Time',
      'col.logger': 'Logger', 'col.depth': 'Depth (m)', 'col.raw': 'Measured (m)', 'col.casing': 'Casing (m)', 'col.lvl': 'Level (m)', 'col.kind': 'Where', 'col.note': 'Note',
      'col.rows': 'Rows', 'col.depthR': 'Depth', 'col.lvlR': 'Level', 'col.value': 'Value', 'col.edit': 'Edit', 'col.lat': 'Latitude', 'col.lon': 'Longitude', 'col.flag': 'Flag',
      'kind.cased': 'Cased', 'kind.open': 'Open hole',
      'h.search': 'Find hole', 'h.count': '{0} holes', 'h.pick': 'Pick a hole from the list',
      'h.sum': '{0} – {1} · {2} records · {3} readings', 'h.depth': 'Drilled to', 'h.casing': 'Casing height', 'h.loc': 'Location',
      'h.meas': 'Readings', 'h.iqr': 'middle 50%: {0}–{1} m', 'h.to': 'to {0} m', 'h.pdf': 'Hole report (PDF)', 'h.inferred': 'hole ID left blank — inferred from sequence and date',
      'h.dupHid': '{0} duplicate readings are not counted', 'h.excl': 'not counted',
      's.search': 'Search date, hole, logger, note', 's.count': '{0} records', 's.pick': 'Pick a record from the list',
      's.rows': '{0} readings', 's.created': 'Entered: {0} · {1}', 's.notes': 'Notes', 's.keys': 'Use ↑ ↓ to move between records',
      's.noDate': 'date left blank — entry date used', 'edit': 'Edit ↗', 'none': '–',
      'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found in the selected period',
      'dq.depthTypo': 'Implausible hole depth', 'dq.depthTypo.w': 'Far larger than the other readings of the hole (e.g. 2875 instead of 287.5). Left out of totals and charts — please fix.',
      'dq.noHole': 'Record without hole ID', 'dq.noHole.w': 'No hole selected. The hole was inferred from other records of the day — please fix the form.',
      'dq.noDate': 'Record without date', 'dq.noDate.w': 'Measurement date left blank, entry date used.',
      'dq.seq': 'Depth out of sequence', 'dq.seq.w': 'Differs sharply from the previous and next readings — possibly a typing error.',
      'dq.dup': 'Duplicate reading', 'dq.dup.w': 'Same hole, depth and value entered again in another record. The first is kept, the rest are not counted.',
      'dq.calc': 'Level calculation mismatch', 'dq.calc.w': 'Level below ground ≠ measured value − casing height. Casing height may have changed or been entered wrongly.',
      'dq.repDiff': 'Row hole differs from record', 'dq.repDiff.w': 'The hole written in the reading row differs from the record’s hole.',
      'dq.holeOther': 'Hole typed under “Other”', 'dq.holeOther.w': 'Not in the list, so typed by hand. Add it to the list or merge the entries.',
      'dq.noDepth': 'Row without hole depth', 'dq.noDepth.w': 'Hole depth left blank, so the reading is not on the profile chart.',
      'dq.noLvl': 'Row without water depth', 'dq.noLvl.w': 'Neither cased nor open-hole water depth entered.',
      'dq.noLogger': 'Record without logger', 'dq.noLogger.w': 'The person who measured is not recorded.',
      'dq.casing': 'Unusual casing height', 'dq.casing.w': 'Differs from the hole’s other records, or is 0 / blank.',
      'dq.jump': 'Unusually deep water level', 'dq.jump.w': 'Far deeper than the hole’s other readings — check the measurement.',
      'dq.late': 'Entered late', 'dq.late.w': 'Entered more than 2 days after the measurement.',
      'dq.noloc': 'No location', 'dq.noloc.w': 'GPS location missing (0, 0).',
      'dq.farloc': 'Entered far from the hole', 'dq.farloc.w': 'Location is over 1.5 km from the hole (usually entered at camp).',
      'dq.noTime': 'Row without time', 'dq.noTime.w': 'Measurement time not entered for the row.',
      'exp.title': 'Download report', 'exp.scope': 'Scope: {0} – {1} · {2} holes · {3} readings', 'exp.fmt': 'Format',
      'exp.pdf': 'PDF', 'exp.pdfD': 'Print-ready, charts + tables', 'exp.docx': 'Word', 'exp.docxD': 'Editable document', 'exp.xlsx': 'Excel', 'exp.xlsxD': 'Charts + all tables, every reading',
      'exp.csv': 'CSV', 'exp.csvD': 'One row per reading', 'exp.png': 'PNG', 'exp.pngD': 'One-page image', 'exp.svg': 'SVG', 'exp.svgD': 'Vector image',
      'exp.go': 'Download', 'exp.cancel': 'Cancel', 'exp.busy': 'Preparing…', 'exp.done': 'Downloaded ✓', 'exp.err': 'Error: {0}',
      'rep.title': 'Water level measurement report', 'rep.period': 'Period', 'rep.made': 'Prepared', 'rep.by': 'Prepared by', 'rep.filter': 'Filter',
      'rep.sum': 'Summary', 'rep.tHoles': 'Summary per hole', 'rep.tMeas': 'All readings', 'rep.tWho': 'Loggers', 'rep.tDq': 'Data quality', 'rep.xMain': 'Summary',
      'rep.cTimeline': 'Figure 1. Measurement period per hole', 'rep.cRange': 'Figure 2. Water level per hole (below ground)', 'rep.cWho': 'Figure 3. Records per logger',
      'rep.cProfile': 'Figure {0}. {1} — water level vs hole depth', 'rep.more': 'First rows shown; full list of {0} rows is in the Excel file',
      'hr.title': 'Hole water level report', 'hr.made': 'Prepared: {0}', 'hr.sum': 'Summary', 'hr.meas': 'Readings',
      'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}',
      'all': 'All', 'yes': 'Yes', 'no': 'No'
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
  // dataviz: обсад / ил цооног — тогтмол 2 өнгө; хүрээ — саарал; анхааруулга — улаан
  const KIND_C = { cased: '#257de0', open: '#f47230' };
  const RANGE_C = '#9aa4ad', IQR_C = '#257de0', MED_C = '#0c2839', FLAG_C = '#dc3c3d', TL_BAR = '#d6e6f5', TL_TICK = '#257de0', BAR_C = '#257de0';
  const TYPES = ['WTSBH', 'OBH', 'BTEBH', 'other'];
  const typeOf = (h) => { const m = /^([A-Z]+)_/.exec(h || ''); return m && TYPES.includes(m[1]) ? m[1] : 'other'; };

  /* ---------------- Төлөв ---------------- */
  let API = null, USER = '', SESS = [], MEAS = [], FSESS = [], FMEAS = [], FHOLES = [], HOLEINFO = new Map(), DATA_MIN = null, DATA_MAX = null, LAST = 0;
  const F = { preset: 'all', from: null, to: null, exType: new Set(), logger: null };
  let TAB = 'overview', SELH = null, SELS = null;
  const SS = { q: '', hq: '' };

  /* ---------------- Өгөгдөл ---------------- */
  const r2 = (v) => Math.round(v * 100) / 100;
  const quant = (s, q) => { if (!s.length) return null; const p = (s.length - 1) * q, i = Math.floor(p), f = p - i; return s[i] + (s[i + 1] != null ? (s[i + 1] - s[i]) * f : 0); };
  function kmBetween(a, b) { const R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLo = (b.lon - a.lon) * Math.PI / 180, la = a.lat * Math.PI / 180, lb = b.lat * Math.PI / 180; const h = Math.sin(dLa / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
  function parseSess(f) {
    const a = f.attributes || {}, g = f.geometry;
    let ms = a._date, noDate = false; if (!ms) { ms = a.CreationDate; noDate = true; }
    const rawHole = a.Hole_ID || null, other = String(a.Hole_ID_other || '').trim().toUpperCase();
    const s = {
      oid: a.objectid, gid: a.globalid || null, ms, noDate, date: ms ? ubDate(ms) : null, time: a.time || '',
      rawHole, other, hole: null, how: null, logger: String(a.logger || '').trim() || null, casing: num(a.casing_height_m),
      created: a.CreationDate || null, creator: a.Creator || '', rows: [],
      lat: null, lon: null
    };
    if (g && isFinite(g.x) && isFinite(g.y) && (Math.abs(g.x) > 0.01 || Math.abs(g.y) > 0.01)) { s.lon = g.x; s.lat = g.y; }
    if (rawHole && rawHole !== 'other') { s.hole = rawHole; s.how = 'form'; }
    else if (rawHole === 'other' && other) { s.how = 'other'; s.hole = other; }
    s.late = s.created && s.date ? dayDiff(s.date, ubDate(s.created)) : 0;
    return s;
  }
  function parseMeas(a, s) {
    const cased = num(a.water_depth_m), open = num(a.open_hole_water_depth_m);
    const kind = cased != null ? 'cased' : open != null ? 'open' : null;
    const raw = kind === 'cased' ? cased : kind === 'open' ? open : null;
    const act = num(kind === 'open' ? a.actual_open_water_depth : a.actual_cased_water_depth);
    const calc = raw != null && s.casing != null ? r2(raw - s.casing) : null;
    return {
      oid: a.objectid, s, depth: num(a.hole_depth_m), kind, raw, lvl: act != null ? act : calc, calc, calcBad: act != null && calc != null && Math.abs(act - calc) > 0.011,
      time: a.time_2 || '', note: String(a.Note || '').trim(), repHole: a.hole_id_rep || null,
      dup: null, typo: false, seq: false, jump: false
    };
  }
  function ingest(sessRows, measRows) {
    SESS = sessRows.map(parseSess).filter((s) => s.date).sort((a, b) => a.date.localeCompare(b.date) || a.oid - b.oid);
    const byG = new Map(), byO = new Map(); SESS.forEach((s) => { if (s.gid) byG.set(String(s.gid).toLowerCase(), s); byO.set(s.oid, s); });
    MEAS = [];
    measRows.forEach((f) => { const a = f.attributes || f, k = a.parentglobalid, s = typeof k === 'number' ? byO.get(k) : byG.get(String(k || '').toLowerCase()); if (!s) return; const m = parseMeas(a, s); s.rows.push(m); MEAS.push(m); });
    SESS.forEach((s) => s.rows.sort((a, b) => a.oid - b.oid));
    // «Бусад» дээр зөвхөн тоо бичсэн бол мэдэгдэж буй цооногтой тааруулна (26009 → WTSBH_26009)
    const known = uniq(SESS.filter((s) => s.how === 'form').map((s) => s.hole));
    SESS.filter((s) => s.how === 'other').forEach((s) => { const d = (/(\d{5}R?)$/.exec(s.other) || [])[1]; const k = d && known.find((h) => h.endsWith('_' + d)); if (k) s.hole = k; });
    // Цооноггүй бүртгэл: өмнөх, дараагийн бүртгэл ижил цооногтой бол түүнийг авна
    SESS.forEach((s, i) => {
      if (s.hole) return;
      let p = null, n = null;
      for (let j = i - 1; j >= 0; j--) if (SESS[j].hole && SESS[j].how !== 'inferred') { p = SESS[j]; break; }
      for (let j = i + 1; j < SESS.length; j++) if (SESS[j].hole && SESS[j].how !== 'inferred') { n = SESS[j]; break; }
      const near = (x) => x && Math.abs(dayDiff(x.date, s.date)) <= 3;
      if (p && n && p.hole === n.hole) s.hole = p.hole; else if (near(p) && !near(n)) s.hole = p.hole; else if (near(n) && !near(p)) s.hole = n.hole;
      s.how = 'inferred'; if (!s.hole) s.hole = '?';
    });
    flagMeas();
    DATA_MIN = SESS.length ? SESS[0].date : null; DATA_MAX = SESS.length ? SESS[SESS.length - 1].date : null;
    const today = ubDate(Date.now()); if (DATA_MAX && DATA_MAX < today) DATA_MAX = today;
    LAST = Date.now(); ISSUE_CACHE = null;
  }
  // Цооног бүрээр: давхар, бодит бус гүн, дарааллаас зөрсөн, огцом их түвшин
  function flagMeas() {
    const by = new Map(); MEAS.forEach((m) => { m.dup = null; m.typo = m.seq = m.jump = false; const h = m.s.hole; if (!by.has(h)) by.set(h, []); by.get(h).push(m); });
    HOLEINFO = new Map();
    by.forEach((ms, h) => {
      ms.sort((a, b) => a.s.date.localeCompare(b.s.date) || a.s.oid - b.s.oid || a.oid - b.oid);
      const seen = new Map();
      ms.forEach((m) => { if (m.depth == null || m.raw == null) return; const k = m.depth + '|' + m.raw + '|' + m.kind; if (seen.has(k) && seen.get(k).s !== m.s) m.dup = seen.get(k); else if (!seen.has(k)) seen.set(k, m); });
      const live = ms.filter((m) => !m.dup), ds = live.filter((m) => m.depth != null);
      ds.forEach((m) => { const o = ds.filter((x) => x !== m).map((x) => x.depth); if (o.length < 3) return; const mx = Math.max(...o); if (m.depth > mx * 1.5 && m.depth > mx + 300) m.typo = true; });
      const sq = ds.filter((m) => !m.typo);
      sq.forEach((m, i) => {
        const p = sq[i - 1], n = sq[i + 1], d = m.depth;
        if (p && n) { if ((d - p.depth > 50 && d - n.depth > 50) || (p.depth - d > 50 && n.depth - d > 50)) m.seq = true; }
        else if (!p && n) { if (d - n.depth > 150) m.seq = true; }
        else if (p && !n) { if (p.depth - d > 150) m.seq = true; }
      });
      const lv = live.filter((m) => m.lvl != null).map((m) => m.lvl).sort((a, b) => a - b), med = median(lv);
      if (lv.length >= 5) { const mad = median(lv.map((v) => Math.abs(v - med))) * 1.4826; live.forEach((m) => { if (m.lvl != null && m.lvl > med + Math.max(10, 4 * mad)) m.jump = true; }); }
      // Байрлал: медиан → 1 км дотор үлдсэнээр дахин медиан
      const ss = uniq(ms.map((m) => m.s)).concat(SESS.filter((s) => s.hole === h && !s.rows.length));
      let pts = ss.filter((s) => s.lat != null).map((s) => ({ lat: s.lat, lon: s.lon })), loc = null;
      for (let k = 0; k < 2 && pts.length; k++) { loc = { lat: median(pts.map((p) => p.lat)), lon: median(pts.map((p) => p.lon)) }; const near = pts.filter((p) => kmBetween(p, loc) <= 1); if (near.length) pts = near; }
      const cas = ss.map((s) => s.casing).filter((v) => v != null && v > 0), mode = cas.length ? cas.sort((a, b) => cas.filter((v) => v === b).length - cas.filter((v) => v === a).length)[0] : null;
      HOLEINFO.set(h, { loc, casing: mode, sess: ss.sort((a, b) => a.date.localeCompare(b.date) || a.oid - b.oid) });
    });
  }
  const counted = (m) => !m.dup && !m.typo;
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
      const [s, r] = await Promise.all([queryAll(CONFIG.svc + '/0', { outFields: '*', returnGeometry: true, outSR: 4326 }), queryAll(CONFIG.svc + '/1', { outFields: '*', returnGeometry: false })]);
      ingest(s, r);
      if (!F.from || F.preset !== 'custom') setPreset(F.preset === 'custom' ? 'all' : F.preset);
      showError(''); $('loading').style.display = 'none';
      renderFilters(); update(); deepGo();
      if (ADMIN && WANT_DQ) setTab('dq', true);
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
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
  function compute() {
    FSESS = SESS.filter((s) => s.date >= F.from && s.date <= F.to && !F.exType.has(typeOf(s.hole)) && (!F.logger || s.logger === F.logger));
    FMEAS = FSESS.flatMap((s) => s.rows);
    const by = new Map(); FSESS.forEach((s) => { if (!by.has(s.hole)) by.set(s.hole, []); by.get(s.hole).push(s); });
    FHOLES = [...by.entries()].map(([h, ss]) => holeStats(h, ss)).sort((a, b) => a.first.localeCompare(b.first) || a.id.localeCompare(b.id));
  }
  function holeStats(id, ss) {
    const all = ss.flatMap((s) => s.rows), ok = all.filter(counted).sort((a, b) => a.s.date.localeCompare(b.s.date) || a.s.oid - b.s.oid || a.oid - b.oid);
    const lv = ok.filter((m) => m.lvl != null).map((m) => m.lvl).sort((a, b) => a - b), dp = ok.filter((m) => m.depth != null && !m.seq).map((m) => m.depth);
    const info = HOLEINFO.get(id) || {}, lastM = ok.filter((m) => m.lvl != null).slice(-1)[0] || null;
    return { id, type: typeOf(id), sess: ss, all, ok, first: ss[0].date, last: ss[ss.length - 1].date, n: ok.length, nDup: all.filter((m) => m.dup).length,
      maxDepth: dp.length ? Math.max(...dp) : null, med: median(lv), min: lv[0], max: lv[lv.length - 1], p25: quant(lv, 0.25), p75: quant(lv, 0.75), lastM,
      loggers: uniq(ss.map((s) => s.logger).filter(Boolean)), inferred: ss.some((s) => s.how === 'inferred'), loc: info.loc || null, casing: info.casing };
  }
  function chkRow(box, label, count, checked, onChange) {
    const lab = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    el('span', null, lab, label); el('span', { class: 'meta' }, lab, fmtI(count));
  }
  function renderFilters() {
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    $('dFrom').min = $('dTo').min = DATA_MIN || ''; $('dFrom').max = $('dTo').max = DATA_MAX || '';
    const tl = $('typeList'); tl.innerHTML = '';
    TYPES.forEach((k) => { const n = uniq(SESS.filter((s) => typeOf(s.hole) === k).map((s) => s.hole)).length; if (n) chkRow(tl, t('type.' + k), n, !F.exType.has(k), (on) => { if (on) F.exType.delete(k); else F.exType.add(k); update(); }); });
    const ll = $('loggerList'); ll.innerHTML = '';
    const cnt = new Map(); SESS.forEach((s) => { if (s.logger) cnt.set(s.logger, (cnt.get(s.logger) || 0) + 1); });
    const sel = el('select', { id: 'loggerSel', 'aria-label': t('f.logger') }, ll);
    el('option', { value: '' }, sel, '— ' + t('all') + ' —');
    [...cnt.entries()].sort((a, b) => b[1] - a[1]).forEach(([k, n]) => { const o = el('option', { value: k }, sel, k + ' (' + n + ')'); if (F.logger === k) o.selected = true; });
    sel.addEventListener('change', () => { F.logger = sel.value || null; update(); });
  }
  function update() {
    compute();
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    const ls = SESS[SESS.length - 1];
    $('asof').textContent = ls ? t('asof', fmtDate(ls.date), fmtI(uniq(SESS.map((s) => s.hole)).length)) : '';
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    renderTab();
  }

  /* ---------------- Табууд ---------------- */
  const TABS = ['overview', 'holes', 'sessions', 'dq'];
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    if (ADMIN && WANT_DQ && SESS.length) { setTab('dq'); return; }
    if (!ADMIN && TAB === 'dq') setTab('overview');
    ISSUE_CACHE = null; if (SESS.length) renderTab();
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
    if (!SESS.length) return;
    if (TAB === 'overview') renderOverview();
    else if (TAB === 'holes') renderHoles();
    else if (TAB === 'sessions') renderSessions();
    else if (TAB === 'dq') renderDQ();
  }
  function widen(s) { if (FSESS.includes(s)) return; F.exType.clear(); F.logger = null; if (s.date < F.from || s.date > F.to) setPreset('all'); renderFilters(); compute(); }
  function openHole(id) { SELH = id; const s = SESS.find((x) => x.hole === id); if (s && !FHOLES.some((h) => h.id === id)) widen(s); setTab('holes'); }
  // Бусад хэрэгслээс ?hole= гэж ирсэн бол тухайн цооногийг нээнэ
  function deepGo() { const d = window.ETT && window.ETT.takeDeepLink && window.ETT.takeDeepLink(); if (d && d.hole && SESS.some((s) => s.hole === d.hole)) openHole(d.hole); }
  function openSess(s) { SELS = s; widen(s); setTab('sessions'); }

  /* ---------------- Графикууд ---------------- */
  const tx = (svg, x, y, s, o) => S('text', Object.assign({ x, y, 'font-size': 11, fill: '#5b6670', 'font-family': FONT_SVG }, o || {}), svg, s);
  const head = (svg, W, H, o) => { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title, { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); if (o.sub) tx(svg, W - 16, 24, o.sub, { 'text-anchor': 'end' }); };
  // Цооног бүрийн хэмжилтийн хугацаа: эхнээс сүүл хүртэл зурвас, бүртгэл бүрт зураас
  function timelineChart(holes, o) {
    const W = o.W, exp = !!o.exp, lw = 104, rw = 58, rowH = 22, top = exp ? 52 : 24, H = top + holes.length * rowH + 8;
    const a = o.from, b = o.to, span = Math.max(1, dayDiff(a, b)), pw = W - lw - rw, x = (d) => lw + dayDiff(a, d) / span * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.timeline') });
    if (exp) head(svg, W, H, o);
    // сарын шугам
    let m = a.slice(0, 7) + '-01'; if (m < a) m = nextMonth(m); let lastLx = -1e9, lastW = 0;
    for (let g = 0; g < 40 && m <= b; g++, m = nextMonth(m)) { const xx = x(m); S('line', { x1: xx, x2: xx, y1: top - 6, y2: H - 6, stroke: '#ececec', 'shape-rendering': 'crispEdges' }, svg); const lb = LANG === 'en' ? MONTHS_EN[+m.slice(5, 7) - 1] + (m.slice(5, 7) === '01' ? ' ' + m.slice(2, 4) : '') : (m.slice(5, 7) === '01' || lastLx < 0 ? m.slice(0, 7) : m.slice(5, 7)); if (xx - lastLx > lastW && xx < W - rw - 14) { tx(svg, xx + 3, top - 9, lb, { 'font-size': 10 }); lastLx = xx; lastW = lb.length * 6 + 10; } }
    holes.forEach((h, i) => {
      const yy = top + i * rowH, g = S('g', { tabindex: exp ? null : 0, style: exp ? null : 'cursor:pointer' }, svg);
      tx(g, lw - 8, yy + rowH / 2 + 4, h.id, { 'text-anchor': 'end', fill: '#191919', 'font-size': 11.5, 'font-weight': h.id === SELH && !exp ? 700 : null });
      const x0 = x(h.first), x1 = Math.max(x0 + 3, x(h.last) + 2);
      S('rect', { x: x0, y: yy + 6, width: x1 - x0, height: rowH - 12, rx: 3, fill: TL_BAR }, g);
      uniq(h.sess.map((s) => s.date)).forEach((d) => S('rect', { x: x(d), y: yy + 4, width: 2, height: rowH - 8, rx: 1, fill: TL_TICK }, g));
      tx(g, W - rw + 6, yy + rowH / 2 + 4, fmtI(h.n), { fill: '#191919', 'font-size': 11, 'font-weight': 600 });
      if (!exp) {
        S('rect', { x: 0, y: yy, width: W, height: rowH, fill: 'transparent' }, g);
        g.addEventListener('click', () => openHole(h.id));
        bindTip(g, (T) => { tipHead(T, h.id); tipRow(T, null, fmtDate(h.first) + ' – ' + fmtDate(h.last), ''); tipRow(T, TL_TICK, fmtI(h.sess.length), t('col.sessions').toLowerCase()); tipRow(T, null, fmtI(h.n), t('u.n')); if (h.med != null) tipRow(T, IQR_C, fmt(h.med, 2) + ' ' + t('u.m'), t('lg.med')); });
      }
    });
    tx(svg, W - 4, top - 9, t('u.n'), { 'font-size': 10, 'text-anchor': 'end' });
    return svg;
  }
  // Усны түвшин цооног бүрээр: бага–их шугам, дунд 50% зурвас, медиан
  function rangeChart(holes, o) {
    const W = o.W, exp = !!o.exp, lw = 104, rw = 58, rowH = 22, top = exp ? 52 : 26, hs = holes.filter((h) => h.med != null), H = top + hs.length * rowH + (exp ? 34 : 8);
    const mx = Math.max(5, ...hs.map((h) => h.max)), nx = nice(0, mx, 5), pw = W - lw - rw, x = (v) => lw + v / nx.hi * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.range') });
    if (exp) head(svg, W, H, o);
    nx.ticks.forEach((v) => { S('line', { x1: x(v), x2: x(v), y1: top - 4, y2: top + hs.length * rowH, stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, x(v), top - 9, fmtI(v), { 'text-anchor': 'middle', 'font-size': 10 }); });
    hs.forEach((h, i) => {
      const yy = top + i * rowH, cy = yy + rowH / 2, g = S('g', { tabindex: exp ? null : 0, style: exp ? null : 'cursor:pointer' }, svg);
      tx(g, lw - 8, cy + 4, h.id, { 'text-anchor': 'end', fill: '#191919', 'font-size': 11.5, 'font-weight': h.id === SELH && !exp ? 700 : null });
      S('line', { x1: x(h.min), x2: Math.max(x(h.min) + 1, x(h.max)), y1: cy, y2: cy, stroke: RANGE_C, 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
      S('rect', { x: x(h.p25), y: cy - 5, width: Math.max(3, x(h.p75) - x(h.p25)), height: 10, rx: 4, fill: IQR_C }, g);
      S('rect', { x: x(h.med) - 1.5, y: cy - 8, width: 3, height: 16, rx: 1, fill: MED_C, stroke: '#fff', 'stroke-width': 1 }, g);
      tx(g, W - rw + 8, cy + 4, fmt(h.med, 1), { fill: '#191919', 'font-size': 11.5, 'font-weight': 600 });
      if (!exp) {
        S('rect', { x: 0, y: yy, width: W, height: rowH, fill: 'transparent' }, g);
        g.addEventListener('click', () => openHole(h.id));
        bindTip(g, (T) => { tipHead(T, h.id + ' · ' + fmtI(h.n) + ' ' + t('u.n')); tipRow(T, MED_C, fmt(h.med, 2) + ' ' + t('u.m'), t('lg.med')); tipRow(T, IQR_C, fmt(h.p25, 1) + ' – ' + fmt(h.p75, 1) + ' ' + t('u.m'), t('lg.iqr')); tipRow(T, RANGE_C, fmt(h.min, 2) + ' – ' + fmt(h.max, 2) + ' ' + t('u.m'), t('lg.range')); });
      }
    });
    tx(svg, W - 4, top - 9, t('lg.med'), { 'font-size': 10, 'text-anchor': 'end' });
    if (exp) { let lx = lw; [[RANGE_C, t('lg.range'), 'line'], [IQR_C, t('lg.iqr')], [MED_C, t('lg.med')]].forEach(([c, l, k]) => { if (k) S('rect', { x: lx, y: H - 14, width: 14, height: 2, fill: c }, svg); else S('rect', { x: lx, y: H - 19, width: 12, height: 10, rx: 2, fill: c }, svg); tx(svg, lx + 18, H - 10, l, { fill: '#191919' }); lx += 34 + l.length * 6.4; }); }
    return svg;
  }
  // Профайл (босоо): Y — цооногийн гүн (доош), X — усны түвшин (газрын гадаргаас доош)
  function profileChart(h, o) {
    const W = o.W, H = o.H, exp = !!o.exp;
    const pts = h.ok.filter((m) => m.depth != null && m.lvl != null).sort((a, b) => a.depth - b.depth || a.oid - b.oid);
    const m = { l: 54, r: 18, t: exp ? 92 : 48, b: exp ? 40 : 12 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const ny = nice(0, Math.max(10, ...pts.map((p) => p.depth)), Math.max(5, Math.min(10, Math.round(ph / 60)))), nx = nice(0, Math.max(5, ...pts.map((p) => p.lvl)), Math.max(3, Math.min(6, Math.round(pw / 70))));
    const x = (v) => m.l + v / nx.hi * pw, y = (v) => m.t + v / ny.hi * ph;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.profile') });
    if (exp) head(svg, W, H, o);
    // Гүний (босоо) тэнхлэг
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#8a96a0' : '#f0f0f0', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    const yl = tx(svg, 13, m.t + ph / 2, t('ax.depth'), { 'text-anchor': 'middle', fill: '#191919' }); yl.setAttribute('transform', `rotate(-90 13 ${m.t + ph / 2})`);
    // Усны түвшний (хэвтээ) тэнхлэг — дээд талд
    nx.ticks.forEach((v) => { S('line', { x1: x(v), x2: x(v), y1: m.t, y2: m.t + ph, stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, x(v), m.t - 7, v % 1 ? fmt(v, 1) : fmtI(v), { 'text-anchor': 'middle' }); });
    tx(svg, m.l + pw / 2, m.t - 24, t('ax.lvl'), { 'text-anchor': 'middle', fill: '#191919' });
    if (h.med != null) {
      S('line', { x1: x(h.med), x2: x(h.med), y1: m.t, y2: m.t + ph, stroke: MED_C, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, svg);
      const lb = t('lg.med') + ' ' + fmt(h.med, 1) + ' ' + t('u.m'), right = x(h.med) + 6 + lb.length * 5.6 < W - m.r;
      S('rect', { x: right ? x(h.med) + 3 : x(h.med) - 6 - lb.length * 5.6, y: m.t + ph - 19, width: lb.length * 5.6 + 4, height: 15, fill: '#fff', opacity: 0.85 }, svg);
      tx(svg, right ? x(h.med) + 5 : x(h.med) - 4, m.t + ph - 8, lb, { 'text-anchor': right ? 'start' : 'end', fill: MED_C, 'font-size': 10.5 });
    }
    const lp = pts.filter((p) => !p.seq); if (lp.length > 1) S('path', { d: 'M' + lp.map((p) => x(p.lvl).toFixed(1) + ',' + y(p.depth).toFixed(1)).join('L'), fill: 'none', stroke: '#9fc3ea', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, svg);
    pts.forEach((p) => {
      const c = S('circle', { cx: x(p.lvl), cy: y(p.depth), r: exp ? 3.6 : 4.2, fill: KIND_C[p.kind] || KIND_C.cased, stroke: p.seq || p.jump ? FLAG_C : '#fff', 'stroke-width': p.seq || p.jump ? 2 : 1.2, tabindex: exp ? null : 0 }, svg);
      if (!exp) bindTip(c, (T) => {
        tipHead(T, fmtDate(p.s.date) + (p.time ? ' ' + p.time : '') + ' · ' + (p.s.logger || '–'));
        tipRow(T, KIND_C[p.kind], fmt(p.lvl, 2) + ' ' + t('u.m'), t('col.lvl').replace(/ \(.*/, '') + ' · ' + t('kind.' + p.kind).toLowerCase());
        tipRow(T, null, fmt(p.depth, 1) + ' ' + t('u.m'), t('col.depth').replace(/ \(.*/, '').toLowerCase());
        tipRow(T, null, fmt(p.raw, 2) + ' − ' + fmt(p.s.casing, 2), t('col.raw').replace(/ \(.*/, '').toLowerCase() + ' − ' + t('col.casing').replace(/ \(.*/, '').toLowerCase());
        if (p.note) { tipSep(T); el('div', null, T, p.note); }
        if (p.seq || p.jump) { tipSep(T); el('div', { style: 'color:#ffb4ab' }, T, t(p.seq ? 'dq.seq' : 'dq.jump')); }
      });
    });
    const lg = [[KIND_C.cased, t('lg.cased')]].concat(pts.some((p) => p.kind === 'open') ? [[KIND_C.open, t('lg.open')]] : []);
    let lx = m.l; const ly = H - 12;
    if (exp) { lg.concat([[MED_C, t('lg.medLine'), 'dash']]).forEach(([c, l, k]) => { if (k) S('line', { x1: lx, x2: lx + 14, y1: ly - 4, y2: ly - 4, stroke: c, 'stroke-dasharray': '4 3', 'stroke-width': 1.5 }, svg); else S('circle', { cx: lx + 6, cy: ly - 4, r: 4, fill: c }, svg); tx(svg, lx + 18, ly, l, { fill: '#191919' }); lx += 34 + l.length * 6.4; }); }
    return svg;
  }
  // Хэвтээ багана (хэмжигч)
  function hbarChart(rows, o) {
    const W = o.W, exp = !!o.exp, rowH = 26, lw = Math.min(170, W * 0.36), rw = 60;
    const m = { t: exp ? 44 : 4, b: exp ? 12 : 4 }, H = m.t + rows.length * rowH + m.b, pw = W - lw - rw;
    const mx = Math.max(1, ...rows.map((r) => r.n)), x = (v) => lw + v / mx * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || '' });
    if (exp) head(svg, W, H, o);
    rows.forEach((r, i) => {
      const yy = m.t + i * rowH, g = S('g', { tabindex: exp || !o.onClick ? null : 0, style: !exp && o.onClick ? 'cursor:pointer' : null }, svg), bh = 14, by = yy + (rowH - bh) / 2;
      tx(g, lw - 8, yy + rowH / 2 + 4, r.label, { 'text-anchor': 'end', fill: '#191919', 'font-size': 12, 'font-weight': r.on ? 700 : null });
      S('path', { d: barPath(lw, by, Math.max(2, x(r.n) - lw), bh, 4), fill: o.color, opacity: r.dim ? 0.35 : 1 }, g);
      tx(g, x(r.n) + 6, yy + rowH / 2 + 4, fmtI(r.n), { fill: '#191919', 'font-size': 12, 'font-weight': 600 });
      if (!exp) { S('rect', { x: 0, y: yy, width: W, height: rowH, fill: 'transparent' }, g); if (o.onClick) g.addEventListener('click', () => o.onClick(r)); if (o.tip) bindTip(g, (T) => o.tip(T, r)); }
    });
    return svg;
  }
  const loggerCount = (ss) => { const c = new Map(); ss.forEach((s) => { const k = s.logger || '–'; if (!c.has(k)) c.set(k, { label: k, n: 0, m: 0, holes: new Set() }); const x = c.get(k); x.n++; x.m += s.rows.filter(counted).length; x.holes.add(s.hole); }); return [...c.values()].sort((a, b) => b.n - a.n); };

  /* ---------------- 1. Тойм ---------------- */
  function kpi(box, label, value, unit, lines, cls) {
    const c = el('div', { class: 'card kpi' + (cls ? ' ' + cls : '') }, box);
    el('div', { class: 'lbl' }, c, label);
    const v = el('div', { class: 'val' }, c, value); if (unit) el('small', null, v, unit);
    (lines || []).forEach((l) => el('div', { class: 'sub2' }, c, l));
    return c;
  }
  function sumOf(holes, ss) {
    const ok = holes.flatMap((h) => h.ok), lv = ok.filter((m) => m.lvl != null).map((m) => m.lvl).sort((a, b) => a - b);
    const deep = ok.filter((m) => m.depth != null && !m.seq).sort((a, b) => b.depth - a.depth)[0] || null;
    const ls = ss.slice().reverse().find((s) => s.rows.some((m) => counted(m) && m.lvl != null)) || null;
    const lm = ls ? ls.rows.filter((m) => counted(m) && m.lvl != null).slice(-1)[0] : null;
    const end = F.to || DATA_MAX, active = holes.filter((h) => dayDiff(h.last, end) < CONFIG.activeDays);
    const lc = loggerCount(ss).filter((x) => x.label !== '–');
    return { ok, lv, med: median(lv), p10: quant(lv, 0.1), p90: quant(lv, 0.9), deep, ls, lm, active, lc };
  }
  function renderOverview() {
    const box = $('kpis'); box.innerHTML = '';
    if (!FSESS.length) { el('div', { class: 'card empty' }, box, t('noData')); ['timelineChart', 'latest', 'rangeChart', 'whoChart'].forEach((id) => { $(id).innerHTML = ''; }); return; }
    const s = sumOf(FHOLES, FSESS);
    kpi(box, t('k.holes'), fmtI(FHOLES.length), '', [t('k.holesSub', s.active.length ? s.active.map((h) => h.id).join(', ') : '0')]);
    kpi(box, t('k.meas'), fmtI(s.ok.length), '', [t('k.measSub', fmtI(FSESS.length))]);
    kpi(box, t('k.last'), s.lm ? fmt(s.lm.lvl, 2) : '–', s.lm ? t('u.m') : '', s.ls ? [s.lm && s.lm.depth != null ? t('k.lastSub', s.ls.hole + ' · ' + fmtDate(s.ls.date), fmt(s.lm.depth, 1)) : s.ls.hole + ' · ' + fmtDate(s.ls.date)] : [], 'hero');
    kpi(box, t('k.lvl'), fmt(s.med, 1), t('u.m'), [t('k.lvlSub', fmt(s.p10, 1), fmt(s.p90, 1))]);
    kpi(box, t('k.deep'), s.deep ? fmt(s.deep.depth, 1) : '–', s.deep ? t('u.m') : '', s.deep ? [s.deep.s.hole] : []);
    kpi(box, t('k.who'), fmtI(s.lc.length), '', s.lc.length ? [t('k.whoSub', s.lc[0].label + ' (' + fmtI(s.lc[0].n) + ')')] : []);
    const tc = $('timelineChart'); tc.innerHTML = ''; tc.appendChild(timelineChart(FHOLES, { W: Math.max(360, tc.clientWidth || 700), from: F.from, to: F.to }));
    const rc = $('rangeChart'); rc.innerHTML = ''; rc.appendChild(rangeChart(FHOLES, { W: Math.max(340, rc.clientWidth || 600) }));
    const wc = $('whoChart'); wc.innerHTML = '';
    wc.appendChild(hbarChart(s.lc.map((x) => Object.assign({}, x, { on: F.logger === x.label })), { W: Math.max(300, wc.clientWidth || 500), color: BAR_C, onClick: (r) => { F.logger = F.logger === r.label ? null : r.label; renderFilters(); update(); },
      tip: (T, r) => { tipHead(T, r.label); tipRow(T, BAR_C, fmtI(r.n), t('col.sessions').toLowerCase()); tipRow(T, null, fmtI(r.m), t('u.n')); tipRow(T, null, [...r.holes].join(', '), ''); } }));
    renderLatest(s.ls);
  }
  // Бүх цооногийн профайлыг давхарласан график (тойм): Y — цооногийн гүн, X — усны түвшин
  const AP_C = ['#257de0', '#e07a00', '#2e9e5b', '#8e24aa', '#c2185b', '#00897b', '#6d4c41', '#3949ab', '#7cb342', '#d81b60', '#00acc1', '#f4511e', '#5e35b1', '#43a047', '#fb8c00', '#546e7a'];
  const AP = { off: new Set(), sel: null, more: false };
  function allProfileChart(hs, o) {
    const W = o.W, H = o.H, m = { l: 50, r: 14, t: 40, b: 12 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const vis = hs.filter((x) => !AP.off.has(x.h.id)), all = vis.flatMap((x) => x.pts);
    const ny = nice(0, Math.max(10, ...all.map((p) => p.depth)), Math.max(5, Math.min(10, Math.round(ph / 60)))), nx = nice(0, Math.max(5, ...all.map((p) => p.lvl)), Math.max(3, Math.min(6, Math.round(pw / 70))));
    const x = (v) => m.l + v / nx.hi * pw, y = (v) => m.t + v / ny.hi * ph;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('c.latest') });
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#8a96a0' : '#f0f0f0', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    const yl = tx(svg, 12, m.t + ph / 2, t('ax.depth'), { 'text-anchor': 'middle', fill: '#191919' }); yl.setAttribute('transform', `rotate(-90 12 ${m.t + ph / 2})`);
    nx.ticks.forEach((v) => { S('line', { x1: x(v), x2: x(v), y1: m.t, y2: m.t + ph, stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, x(v), m.t - 7, v % 1 ? fmt(v, 1) : fmtI(v), { 'text-anchor': 'middle' }); });
    tx(svg, m.l + pw / 2, m.t - 24, t('ax.lvl'), { 'text-anchor': 'middle', fill: '#191919' });
    const med = median(all.map((p) => p.lvl).sort((a, b) => a - b));
    if (med != null) {
      S('line', { x1: x(med), x2: x(med), y1: m.t, y2: m.t + ph, stroke: MED_C, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, svg);
      const lb = t('lg.med') + ' ' + fmt(med, 1) + ' ' + t('u.m'), right = x(med) + 6 + lb.length * 5.6 < W - m.r;
      S('rect', { x: right ? x(med) + 3 : x(med) - 6 - lb.length * 5.6, y: m.t + ph - 19, width: lb.length * 5.6 + 4, height: 15, fill: '#fff', opacity: 0.85 }, svg);
      tx(svg, right ? x(med) + 5 : x(med) - 4, m.t + ph - 8, lb, { 'text-anchor': right ? 'start' : 'end', fill: MED_C, 'font-size': 10.5 });
    }
    // Сонгосон цооногийг хамгийн сүүлд (дээр нь) зурна
    vis.slice().sort((a, b) => (a.h.id === AP.sel) - (b.h.id === AP.sel)).forEach((X) => {
      const act = X.h.id === AP.sel, c = X.c, g = S('g', { opacity: act || !AP.sel ? 1 : 0.42 }, svg);
      const lp = X.pts.filter((p) => !p.seq); if (lp.length > 1) S('path', { d: 'M' + lp.map((p) => x(p.lvl).toFixed(1) + ',' + y(p.depth).toFixed(1)).join('L'), fill: 'none', stroke: c, 'stroke-width': act ? 2 : 1.1, 'stroke-linejoin': 'round' }, g);
      X.pts.forEach((p) => {
        const d = S('circle', { cx: x(p.lvl), cy: y(p.depth), r: act ? 3.6 : 2.6, fill: c, stroke: p.seq || p.jump ? FLAG_C : '#fff', 'stroke-width': p.seq || p.jump ? 1.6 : (act ? 1 : 0.6), tabindex: 0 }, g);
        bindTip(d, (T) => { tipHead(T, X.h.id + ' · ' + fmtDate(p.s.date) + (p.time ? ' ' + p.time : '')); tipRow(T, c, fmt(p.lvl, 2) + ' ' + t('u.m'), t('col.lvl').replace(/ \(.*/, '').toLowerCase()); tipRow(T, null, fmt(p.depth, 1) + ' ' + t('u.m'), t('col.depth').replace(/ \(.*/, '').toLowerCase()); if (p.s.logger) tipRow(T, null, p.s.logger, ''); });
        d.addEventListener('click', () => { AP.sel = X.h.id; renderLatest(LAST_SS); });
      });
    });
    return svg;
  }
  let LAST_SS = null;
  function renderLatest(ss) {
    LAST_SS = ss;
    const box = $('latest'); box.innerHTML = '';
    if (!ss) return;
    const hs = FHOLES.map((h) => ({ h, pts: h.ok.filter((m) => m.depth != null && m.lvl != null).sort((a, b) => a.depth - b.depth || a.oid - b.oid) })).filter((x) => x.pts.length)
      .sort((a, b) => ((+new Date(b.h.last) || 0) - (+new Date(a.h.last) || 0)) || a.h.id.localeCompare(b.h.id));
    hs.forEach((x, i) => { x.c = AP_C[i % AP_C.length]; });
    if (!AP.sel || !hs.some((x) => x.h.id === AP.sel)) AP.sel = ss.hole;
    el('div', { class: 'ltsub' }, box, t('c.allSub'));
    const lm = ss.rows.filter((m) => counted(m) && m.lvl != null).slice(-1)[0];
    const lr = el('div', { class: 'aplast' }, box);
    const l1 = el('span', null, lr); el('b', null, l1, t('c.lastRow') + ' '); const hb = el('button', { type: 'button', class: 'linkbtn' }, l1, ss.hole); hb.addEventListener('click', () => openHole(ss.hole)); l1.appendChild(document.createTextNode(' · ' + fmtDate(ss.date) + (ss.time ? ' ' + ss.time : '') + (ss.logger ? ' · ' + ss.logger : '')));
    if (lm) el('span', { class: 'aplv' }, lr, fmt(lm.lvl, 2) + ' ' + t('u.m') + (lm.depth != null ? ' @ ' + fmt(lm.depth, 1) + ' ' + t('u.m') : ''));
    const chips = el('div', { class: 'apchips' }, box), CAP = 8, shown = AP.more ? hs : hs.slice(0, CAP);
    shown.forEach((X) => {
      const b = el('button', { type: 'button', class: 'apchip' + (AP.off.has(X.h.id) ? ' off' : '') + (X.h.id === AP.sel ? ' on' : ''), title: t('c.allHint') }, chips);
      el('i', { style: 'background:' + X.c }, b); b.appendChild(document.createTextNode(X.h.id));
      let tm = 0;
      b.addEventListener('click', () => { clearTimeout(tm); tm = setTimeout(() => { if (AP.off.has(X.h.id)) { AP.off.delete(X.h.id); AP.sel = X.h.id; } else if (AP.sel === X.h.id) { AP.off.add(X.h.id); AP.sel = null; } else AP.sel = X.h.id; renderLatest(ss); }, 220); });
      b.addEventListener('dblclick', () => { clearTimeout(tm); AP.off = new Set(hs.map((y) => y.h.id).filter((id) => id !== X.h.id)); AP.sel = X.h.id; renderLatest(ss); });
    });
    if (hs.length > CAP) { const mb = el('button', { type: 'button', class: 'apchip more' }, chips, AP.more ? t('c.allLess') : t('c.allMore', hs.length - CAP)); mb.addEventListener('click', () => { AP.more = !AP.more; renderLatest(ss); }); }
    if (AP.off.size) { const ab = el('button', { type: 'button', class: 'apchip more' }, chips, t('c.allAll')); ab.addEventListener('click', () => { AP.off.clear(); renderLatest(ss); }); }
    const ch = el('div', { class: 'chart apchart' }, box);
    requestAnimationFrame(() => {
      // Зүүн баганын өндөртэй тэнцүүлж доошоо сунгана
      const left = document.querySelector('#p-overview .ovl'), card = box.closest('.card');
      const avail = left && card && left.offsetHeight ? left.getBoundingClientRect().bottom - ch.getBoundingClientRect().top - 18 : 600;
      ch.innerHTML = ''; ch.appendChild(allProfileChart(hs, { W: Math.max(300, ch.clientWidth || 420), H: Math.max(520, Math.min(1100, avail - 4)) }));
    });
  }
  // Хэмжилтийн хүснэгт (цооногийн дэлгэрэнгүй, бүртгэл, сүүлийн хэмжилт)
  function measTable(wrap, rows, o) {
    o = o || {};
    const tb = el('table', { class: 'tbl mtbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    const hasOpen = rows.some((m) => m.kind === 'open');
    const cols = (o.compact ? [] : o.withDate ? ['col.date'] : []).concat(['col.time', 'col.depth', 'col.raw', 'col.lvl']).concat(o.compact ? [] : (hasOpen ? ['col.kind'] : []).concat(['col.logger', 'col.note']));
    cols.forEach((k) => el('th', { scope: 'col', class: /depth|raw|lvl/.test(k) ? 'num' : (k === 'col.kind' || k === 'col.logger' ? 'opt' : null) }, thr, t(k)));
    const body = el('tbody', null, tb);
    rows.forEach((m) => {
      const tr = el('tr', { class: !counted(m) ? 'excl' : null }, body);
      if (cols[0] === 'col.date') { const td = el('td', { class: 'nw' }, tr); const b = el('button', { type: 'button', class: 'linkbtn' }, td, fmtDate(m.s.date)); b.addEventListener('click', () => openSess(m.s)); }
      el('td', { class: 'nw' }, tr, m.time || '–');
      const dtd = el('td', { class: 'num' }, tr, fmt(m.depth, 1)); if (m.typo || m.seq) { dtd.classList.add('bad'); dtd.title = t(m.typo ? 'dq.depthTypo' : 'dq.seq'); }
      el('td', { class: 'num' }, tr, fmt(m.raw, 2));
      const ltd = el('td', { class: 'num b' }, tr, fmt(m.lvl, 2)); if (m.jump) { ltd.classList.add('bad'); ltd.title = t('dq.jump'); } if (m.calcBad) ltd.title = t('dq.calc') + ': ' + fmt(m.raw, 2) + ' − ' + fmt(m.s.casing, 2) + ' = ' + fmt(m.calc, 2);
      if (!o.compact) {
        if (hasOpen) el('td', { class: 'opt' }, tr, m.kind ? t('kind.' + m.kind) : '–'); el('td', { class: 'opt nw' }, tr, m.s.logger || '–');
        const nt = el('td', { class: 'note' }, tr, m.note || ''); if (m.dup) el('span', { class: 'flag' }, nt, t('dq.dup') + ' · ' + t('h.excl'));
        if (m.typo) el('span', { class: 'flag' }, nt, t('dq.depthTypo') + ' · ' + t('h.excl'));
      } else if (!counted(m)) tr.title = t(m.dup ? 'dq.dup' : 'dq.depthTypo');
    });
    return tb;
  }

  /* ---------------- 2. Цооног ---------------- */
  const WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1101px)') : { matches: true };
  let HCUR = null;
  function renderHoles() {
    const q = SS.hq.trim().toLowerCase();
    const rows = FHOLES.slice().reverse().filter((h) => !q || h.id.toLowerCase().includes(q) || h.loggers.join(' ').toLowerCase().includes(q));
    $('holeSub').textContent = '· ' + t('h.count', fmtI(rows.length));
    const wrap = $('holeTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('holePv').innerHTML = ''; HCUR = null; return; }
    if (!SELH || !rows.some((h) => h.id === SELH)) SELH = rows[0].id;
    HCUR = { rows };
    const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.hole'], ['col.period', 'opt'], ['col.meas', 'num'], ['col.med', 'num']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb), iss = issuesByRec();
    rows.forEach((h, i) => {
      const tr = el('tr', { 'data-i': i, class: h.id === SELH ? 'sel' : null }, body);
      const td = el('td', { class: 'hole' }, tr); el('span', null, td, h.id);
      if (ADMIN && h.sess.some((s) => iss.has(s.oid))) el('span', { class: 'flag' }, td, '!');
      el('span', { class: 'sub' }, td, t('type.' + h.type).split(' — ')[0] + ' · ' + h.loggers.length + ' ' + t('col.logger').toLowerCase());
      const pd = el('td', { class: 'opt nw' }, tr, fmtDate(h.first, 'short') + ' – ' + fmtDate(h.last, 'short')); el('span', { class: 'sub' }, pd, fmtI(h.sess.length) + ' ' + t('col.sessions').toLowerCase());
      const nm = el('td', { class: 'num' }, tr, fmtI(h.n)); el('span', { class: 'sub' }, nm, t('h.to', fmt(h.maxDepth, 0)));
      const md = el('td', { class: 'num b' }, tr, fmt(h.med, 1)); el('span', { class: 'sub' }, md, fmt(h.min, 1) + '–' + fmt(h.max, 1));
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; selectHole(rows[+tr.dataset.i].id); });
    renderHoleDetail(rows.find((h) => h.id === SELH));
    requestAnimationFrame(() => { const tr = document.querySelector('#holeTbl tbody tr.sel'); if (tr) scrollIntoList($('holeTbl'), tr); });
  }
  function scrollIntoList(w, tr) { const b = tr.getBoundingClientRect(), wb = w.getBoundingClientRect(); if (b.top < wb.top + 34) w.scrollTop -= wb.top + 34 - b.top; else if (b.bottom > wb.bottom) w.scrollTop += b.bottom - wb.bottom; }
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
    const hd = el('div', { class: 'tdt1' }, box); el('h3', null, hd, h.id); el('span', { class: 'tchip' }, hd, t('type.' + h.type));
    const hsub = el('div', { class: 'tdsub' }, box, t('h.sum', fmtDate(h.first), fmtDate(h.last), fmtI(h.sess.length), fmtI(h.n)) + (h.loggers.length ? ' · ' + h.loggers.join(', ') : ''));
    if (window.ETT && window.ETT.holeLinks) window.ETT.holeLinks(hsub, h.id, 'water-depth');
    if (h.inferred) el('div', { class: 'warnl' }, box, '⚠ ' + h.sess.filter((s) => s.how === 'inferred').map((s) => fmtDate(s.date)).join(', ') + ': ' + t('h.inferred'));
    const g = el('div', { class: 'mstats' }, box);
    const st = (l, v, u, sub) => { const c = el('div', { class: 'ms' }, g); el('div', { class: 'l' }, c, l); const vv = el('div', { class: 'v' }, c, v); if (u) el('small', null, vv, ' ' + u); if (sub) el('div', { class: 's' }, c, sub); };
    st(t('col.med'), fmt(h.med, 2), t('u.m'), t('h.iqr', fmt(h.p25, 1), fmt(h.p75, 1)));
    st(t('col.min') + ' – ' + t('col.max'), fmt(h.min, 2) + ' – ' + fmt(h.max, 2), t('u.m'));
    st(t('col.lastLvl'), h.lastM ? fmt(h.lastM.lvl, 2) : '–', h.lastM ? t('u.m') : '', h.lastM ? fmtDate(h.lastM.s.date) + (h.lastM.depth != null ? ' · ' + fmt(h.lastM.depth, 1) + ' ' + t('u.m') : '') : '');
    st(t('h.depth'), fmt(h.maxDepth, 1), t('u.m'), t('h.casing') + ': ' + fmt(h.casing, 2) + ' ' + t('u.m'));
    const card = el('div', { class: 'pchart' }, box); el('h4', null, card, t('c.profile'));
    const lg = el('div', { class: 'lgw' }, card); [[KIND_C.cased, t('lg.cased'), ''], [KIND_C.open, t('lg.open'), ''], [MED_C, t('lg.medLine'), 'dash']].forEach(([c, l, k]) => { if (c === KIND_C.open && !h.ok.some((m) => m.kind === 'open')) return; const s = el('span', { class: 'lgs' }, lg); const i = el('i', { class: k || 'dot' }, s); i.style.background = k ? 'none' : c; if (k) i.style.borderTop = '2px dashed ' + c; el('span', null, s, l); });
    const ch = el('div', { class: 'chart' }, card);
    requestAnimationFrame(() => { ch.innerHTML = ''; ch.appendChild(profileChart(h, { W: Math.max(320, ch.clientWidth || 600), H: Math.max(560, Math.min(820, Math.round((h.maxDepth || 300) * 1.4) + 80)) })); });
    const ms = el('div', { class: 'phsec' }, box); el('h4', null, ms, t('h.meas') + ' · ' + fmtI(h.all.length));
    if (h.nDup) el('div', { class: 'mut' }, ms, t('h.dupHid', fmtI(h.nDup)));
    measTable(el('div', { class: 'tblwrap mwrap' }, ms), h.all.slice().sort((a, b) => b.s.date.localeCompare(a.s.date) || b.s.oid - a.s.oid || b.oid - a.oid), { withDate: true });
    const act = el('div', { class: 'pact' }, box);
    const pb = el('button', { type: 'button', class: 'btn primary sm' }, act, '⤓ ' + t('h.pdf')); pb.addEventListener('click', () => holePdf(h, pb));
    if (h.loc) el('span', { class: 'recl' }, act, t('h.loc') + ': ' + h.loc.lat.toFixed(5) + ', ' + h.loc.lon.toFixed(5));
    if (WIDE_MQ.matches) el('div', { class: 'phint' }, box, t('s.keys'));
  }

  /* ---------------- 3. Хэмжилтүүд (бүртгэл бүр) ---------------- */
  let SCUR = null;
  function sessRows() {
    const toks = SS.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let rows = FSESS.slice().reverse();
    if (toks.length) rows = rows.filter((s) => { const x = [s.date, fmtDate(s.date), s.time, s.hole, s.logger, s.rows.map((m) => m.note).join(' ')].join(' ').toLowerCase(); return toks.every((k) => x.includes(k)); });
    return rows;
  }
  const rng = (a, d) => { const v = a.filter((x) => x != null); if (!v.length) return '–'; const lo = Math.min(...v), hi = Math.max(...v); return lo === hi ? fmt(lo, d) : fmt(lo, d) + '–' + fmt(hi, d); };
  function renderSessions() {
    const rows = sessRows(), iss = issuesByRec();
    $('sessSub').textContent = '· ' + t('s.count', fmtI(rows.length));
    const wrap = $('sessTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('sessPv').innerHTML = ''; SCUR = null; return; }
    if (!SELS || !rows.includes(SELS)) SELS = rows[0];
    SCUR = { rows };
    const tb = el('table', { class: 'tbl rtbl2' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.date'], ['col.hole'], ['col.lvlR', 'num']].forEach(([k, c]) => el('th', { scope: 'col', class: c || null }, thr, t(k)));
    const body = el('tbody', null, tb);
    rows.forEach((s, i) => {
      const tr = el('tr', { 'data-i': i, class: s === SELS ? 'sel' : null }, body);
      const td = el('td', { class: 'id' }, tr); el('span', null, td, fmtDate(s.date));
      if (ADMIN && iss.has(s.oid)) el('span', { class: 'flag', title: iss.get(s.oid).join(' · ') }, td, '!');
      el('span', { class: 'sub' }, td, (s.time || '–') + ' · ' + (s.logger || '–'));
      const th = el('td', { class: 'hole' }, tr, s.hole); el('span', { class: 'sub' }, th, t('s.rows', fmtI(s.rows.length)) + ' · ' + rng(s.rows.map((m) => m.depth), 0) + ' ' + t('u.m'));
      el('td', { class: 'num b nw' }, tr, rng(s.rows.filter(counted).map((m) => m.lvl), 2));
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; selectSess(rows[+tr.dataset.i]); });
    renderSessDetail(SELS);
    requestAnimationFrame(() => { const tr = document.querySelector('#sessTbl tbody tr.sel'); if (tr) scrollIntoList($('sessTbl'), tr); });
  }
  function selectSess(s, scroll) {
    if (!SCUR) return; SELS = s;
    document.querySelectorAll('#sessTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', SCUR.rows[+tr.dataset.i] === s));
    if (scroll) { const tr = document.querySelector('#sessTbl tbody tr.sel'); if (tr) scrollIntoList($('sessTbl'), tr); }
    renderSessDetail(s);
    if (!WIDE_MQ.matches) $('sessPv').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const editUrl = (s) => `https://survey123.arcgis.com/share/${CONFIG.formItemId}?mode=edit&objectId=${s.oid}`;
  function renderSessDetail(s) {
    const box = $('sessPv'); box.innerHTML = ''; box.className = 'tdet';
    if (!s) { box.classList.add('empty'); box.textContent = t('s.pick'); return; }
    const hd = el('div', { class: 'tdt1' }, box); el('h3', null, hd, fmtDate(s.date) + (s.time ? ' · ' + s.time : ''));
    const hb = el('button', { type: 'button', class: 'tchip link' }, hd, s.hole); hb.addEventListener('click', () => openHole(s.hole));
    const dl = el('dl', { class: 'kv' }, box), row = (k, v) => { el('dt', null, dl, k); el('dd', null, dl, v); };
    row(t('col.hole'), s.hole + (s.how === 'inferred' ? ' — ' + t('h.inferred') : s.how === 'other' ? ' (' + s.other + ')' : ''));
    row(t('col.logger'), s.logger || '–');
    row(t('h.casing'), fmt(s.casing, 2) + ' ' + t('u.m'));
    if (s.noDate) row(t('col.date'), t('s.noDate'));
    row(t('h.loc'), s.lat != null ? s.lat.toFixed(5) + ', ' + s.lon.toFixed(5) : '–');
    measTable(el('div', { class: 'tblwrap mt8' }, box), s.rows);
    const act = el('div', { class: 'pact' }, box);
    el('span', { class: 'recl' }, act, '#' + s.oid + ' · ' + t('s.created', s.created ? ubIso(s.created).replace('T', ' ') : '–', s.creator || '–'));
    if (ADMIN) el('a', { href: editUrl(s), target: '_blank', rel: 'noopener', class: 'editl' }, act, t('edit'));
    if (WIDE_MQ.matches) el('div', { class: 'phint' }, box, t('s.keys'));
  }
  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const d = e.key === 'ArrowDown' ? 1 : -1;
    if (TAB === 'sessions' && SCUR) { const j = SCUR.rows.indexOf(SELS) + d; if (j >= 0 && j < SCUR.rows.length) { e.preventDefault(); selectSess(SCUR.rows[j], true); } }
    else if (TAB === 'holes' && HCUR) { const j = HCUR.rows.findIndex((h) => h.id === SELH) + d; if (j >= 0 && j < HCUR.rows.length) { e.preventDefault(); selectHole(HCUR.rows[j].id, true); } }
  }

  /* ---------------- 4. Өгөгдлийн чанар ---------------- */
  function runChecks(ss) {
    const C = [], add = (id, sev, rows) => C.push({ id, sev, rows });   // rows: [{s, val}]
    const ms = ss.flatMap((s) => s.rows), mrow = (m, val) => ({ s: m.s, val });
    add('depthTypo', 'serious', ms.filter((m) => m.typo).map((m) => mrow(m, fmt(m.depth, 1) + ' ' + t('u.m'))));
    add('noHole', 'serious', ss.filter((s) => s.how === 'inferred').map((s) => ({ s, val: '∅ → ' + s.hole })));
    add('noDate', 'serious', ss.filter((s) => s.noDate).map((s) => ({ s, val: '∅' })));
    add('seq', 'warning', ms.filter((m) => m.seq).map((m) => mrow(m, fmt(m.depth, 1) + ' ' + t('u.m'))));
    add('dup', 'warning', ms.filter((m) => m.dup).map((m) => mrow(m, fmt(m.depth, 1) + ' ' + t('u.m') + ' · ' + fmt(m.raw, 2) + ' = ' + fmtDate(m.dup.s.date) + ' #' + m.dup.s.oid)));
    add('calc', 'warning', ms.filter((m) => m.calcBad).map((m) => mrow(m, fmt(m.raw, 2) + ' − ' + fmt(m.s.casing, 2) + ' = ' + fmt(m.calc, 2) + ' ≠ ' + fmt(m.lvl, 2))));
    add('repDiff', 'warning', ms.filter((m) => m.repHole && m.repHole !== m.s.hole && m.s.how !== 'inferred').map((m) => mrow(m, m.repHole + ' ≠ ' + m.s.hole)));
    add('holeOther', 'warning', ss.filter((s) => s.how === 'other').map((s) => ({ s, val: '«' + s.other + '» → ' + s.hole })));
    add('noDepth', 'warning', ms.filter((m) => m.depth == null).map((m) => mrow(m, '∅')));
    add('noLvl', 'warning', ms.filter((m) => m.raw == null).map((m) => mrow(m, '∅')));
    add('noLogger', 'warning', ss.filter((s) => !s.logger).map((s) => ({ s, val: '∅' })));
    add('jump', 'warning', ms.filter((m) => m.jump && counted(m)).map((m) => mrow(m, fmt(m.lvl, 2) + ' ' + t('u.m') + ' @ ' + fmt(m.depth, 1))));
    // Обсадны өндөр: 0/хоосон, эсвэл өмнөх, дараагийн бүртгэлээс ганцаараа өөр
    const cas = [];
    ss.forEach((s) => { if (s.casing == null || s.casing === 0) { cas.push({ s, val: s.casing == null ? '∅' : '0' }); return; } const hs = (HOLEINFO.get(s.hole) || {}).sess || [], i = hs.indexOf(s), p = hs[i - 1], n = hs[i + 1]; if (p && n && p.casing === n.casing && p.casing != null && Math.abs(s.casing - p.casing) > 0.04) cas.push({ s, val: fmt(s.casing, 2) + ' ≠ ' + fmt(p.casing, 2) }); });
    add('casing', 'info', cas);
    add('late', 'info', ss.filter((s) => s.late > CONFIG.lateDays).map((s) => ({ s, val: '+' + fmtI(s.late) + ' ' + t('u.d') })));
    add('noloc', 'info', ss.filter((s) => s.lat == null).map((s) => ({ s, val: '∅' })));
    add('farloc', 'info', ss.filter((s) => { const l = (HOLEINFO.get(s.hole) || {}).loc; return s.lat != null && l && kmBetween(s, l) > CONFIG.farKm; }).map((s) => ({ s, val: fmt(kmBetween(s, HOLEINFO.get(s.hole).loc), 1) + ' км' })));
    add('noTime', 'info', ms.filter((m) => !m.time).map((m) => mrow(m, fmt(m.depth, 1) + ' ' + t('u.m'))));
    return C;
  }
  let ISSUE_CACHE = null;
  function issuesByRec() {
    if (ISSUE_CACHE && ISSUE_CACHE.n === FSESS && ISSUE_CACHE.l === LANG) return ISSUE_CACHE.m;
    const m = new Map();
    runChecks(FSESS).filter((c) => c.sev !== 'info').forEach((c) => c.rows.forEach((x) => { if (!m.has(x.s.oid)) m.set(x.s.oid, []); const a = m.get(x.s.oid), l = t('dq.' + c.id); if (!a.includes(l)) a.push(l); }));
    ISSUE_CACHE = { n: FSESS, l: LANG, m }; return m;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const checks = runChecks(FSESS);
    const box = $('dqKpis'); box.innerHTML = '';
    kpi(box, t('dq.total'), fmtI(checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0)), '', [t('s.count', fmtI(FSESS.length))]);
    ['critical', 'serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq' }, list); if (c.sev === 'critical' || c.sev === 'serious') d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d), tb = el('table', { class: 'tbl wrap' }, wrap), thr = el('tr', null, el('thead', null, tb));
      [['col.date'], ['col.hole'], ['col.logger'], ['col.value'], ['col.edit']].forEach(([k]) => el('th', { scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb), rows = c.rows.slice().sort((a, b) => b.s.date.localeCompare(a.s.date) || b.s.oid - a.s.oid);
      rows.slice(0, 500).forEach((x) => {
        const tr = el('tr', null, body);
        const td = el('td', { style: 'white-space:nowrap' }, tr); const b = el('button', { type: 'button', class: 'linkbtn' }, td, fmtDate(x.s.date) + (x.s.time ? ' ' + x.s.time : '')); b.addEventListener('click', () => openSess(x.s));
        el('td', { class: 'nw' }, tr, x.s.hole); el('td', { class: 'nw' }, tr, x.s.logger || '–'); el('td', null, tr, String(x.val));
        const te = el('td', null, tr); el('a', { href: editUrl(x.s), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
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
  // Тайлангийн өгөгдөл (одоогийн шүүлтүүрээр)
  const flagsOf = (m) => [m.dup ? t('dq.dup') : null, m.typo ? t('dq.depthTypo') : null, m.seq ? t('dq.seq') : null, m.jump ? t('dq.jump') : null, m.calcBad ? t('dq.calc') : null, m.s.how === 'inferred' ? t('dq.noHole') : null].filter(Boolean).join('; ');
  function buildReport() {
    const holes = FHOLES, ss = FSESS, s = sumOf(holes, ss);
    const R = { holes, ss, s, file: 'ETT-Geotech_water-level_' + F.from + '_' + F.to, date: nowUb() };
    R.period = fmtDate(F.from) + ' – ' + fmtDate(F.to);
    const flt = [F.exType.size ? t('f.type') + ': ' + TYPES.filter((k) => !F.exType.has(k)).map((k) => k).join(', ') : null, F.logger ? t('f.logger') + ': ' + F.logger : null].filter(Boolean).join(' · ');
    R.info = [[t('rep.period'), R.period + ' (' + fmtI(dayDiff(F.from, F.to) + 1) + ' ' + t('u.d') + ')'], [t('rep.made'), R.date], [t('rep.by'), USER || '–']].concat(flt ? [[t('rep.filter'), flt]] : []);
    R.sum = [[t('k.holes'), fmtI(holes.length) + ' · ' + t('k.holesSub', s.active.map((h) => h.id).join(', ') || '0')], [t('k.meas'), fmtI(s.ok.length) + ' · ' + t('k.measSub', fmtI(ss.length))],
      [t('k.last'), s.lm ? fmt(s.lm.lvl, 2) + ' ' + t('u.m') + ' · ' + s.ls.hole + ' · ' + fmtDate(s.ls.date) + (s.lm.depth != null ? ' · ' + fmt(s.lm.depth, 1) + ' ' + t('u.m') : '') : '–'],
      [t('k.lvl'), fmt(s.med, 2) + ' ' + t('u.m') + ' · ' + t('k.lvlSub', fmt(s.p10, 1), fmt(s.p90, 1))], [t('k.deep'), s.deep ? fmt(s.deep.depth, 1) + ' ' + t('u.m') + ' · ' + s.deep.s.hole : '–'],
      [t('k.who'), fmtI(s.lc.length) + (s.lc.length ? ' · ' + s.lc.map((x) => x.label + ' ' + x.n).join(', ') : '')]];
    R.holeT = { title: t('rep.tHoles'), cols: [C(t('col.hole')), C(t('col.type')), C(t('col.first')), C(t('col.last')), C(t('col.sessions'), 'int'), C(t('col.meas'), 'int'), C(t('col.maxDepth'), 'n1'), C(t('col.med'), 'n2'), C(t('col.min'), 'n2'), C(t('col.max'), 'n2'), C(t('col.lastLvl'), 'n2'), C(t('col.casing'), 'n2'), C(t('col.lat'), 'n5'), C(t('col.lon'), 'n5')],
      rows: holes.map((h) => [h.id, h.type, h.first, h.last, h.sess.length, h.n, h.maxDepth, h.med, h.min, h.max, h.lastM ? h.lastM.lvl : null, h.casing, h.loc ? h.loc.lat : null, h.loc ? h.loc.lon : null]) };
    const ms = ss.flatMap((x) => x.rows);
    R.measT = { title: t('rep.tMeas'), cols: [C(t('col.date')), C(t('col.time')), C(t('col.hole')), C(t('col.logger')), C(t('col.depth'), 'n1'), C(t('col.raw'), 'n2'), C(t('col.casing'), 'n2'), C(t('col.lvl'), 'n2'), C(t('col.kind')), C(t('col.note')), C(t('col.flag'))],
      rows: ms.map((m) => [m.s.date, m.time || m.s.time || '', m.s.hole, m.s.logger || '', m.depth, m.raw, m.s.casing, m.lvl, m.kind ? t('kind.' + m.kind) : '', m.note, flagsOf(m)]) };
    R.whoT = { title: t('rep.tWho'), cols: [C(t('col.logger')), C(t('col.sessions'), 'int'), C(t('col.meas'), 'int'), C(t('col.hole'))], rows: s.lc.map((x) => [x.label, x.n, x.m, [...x.holes].join(', ')]) };
    if (ADMIN) { const dq = []; runChecks(ss).forEach((c) => c.rows.forEach((x) => dq.push([t('sev.' + c.sev), t('dq.' + c.id), x.s.date, x.s.hole, '#' + x.s.oid, String(x.val)]))); R.dqT = { title: t('rep.tDq'), cols: [C('Severity'), C('Check'), C(t('col.date')), C(t('col.hole')), C('ID'), C(t('col.value'))], rows: dq }; }
    return R;
  }
  const cellTxt = (v, c) => v == null || v === '' ? '–' : c && c.k === 'int' ? fmtI(v) : c && c.k === 'n1' ? fmt(v, 1) : c && c.k === 'n2' ? fmt(v, 2) : c && c.k === 'n5' ? Number(v).toFixed(5) : String(v);
  function repSvgs(R) {
    const W = 1100, out = {};
    if (R.holes.length) {
      out.timeline = timelineChart(R.holes, { W, exp: true, title: t('rep.cTimeline'), sub: R.period, from: F.from, to: F.to });
      out.range = rangeChart(R.holes, { W, exp: true, title: t('rep.cRange') });
    }
    if (R.s.lc.length) out.who = hbarChart(R.s.lc, { W, exp: true, title: t('rep.cWho'), color: BAR_C });
    R.holes.filter((h) => h.ok.some((m) => m.depth != null && m.lvl != null)).forEach((h, i) => { out['p_' + h.id] = profileChart(h, { W: 560, H: 820, exp: true, title: t('rep.cProfile', 4 + i, h.id), sub: fmtDate(h.first) + ' – ' + fmtDate(h.last) + ' · ' + fmtI(h.n) + ' ' + t('u.n') }); });
    return out;
  }
  async function repImages(R) { const sv = repSvgs(R), out = {}; for (const k of Object.keys(sv)) out[k] = await svgPng(sv[k], 2); return out; }
  const profKeys = (IM) => Object.keys(IM).filter((k) => k.startsWith('p_'));
  function posterSvg(R) {
    const W = 1100, sv = repSvgs(R), parts = [sv.timeline, sv.range, sv.who].filter(Boolean);
    const hd = 150, H = hd + parts.reduce((a, p) => a + (+p.getAttribute('height')) + 14, 0) + 30;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg);
    S('rect', { x: 0, y: 0, width: W, height: 6, fill: '#257de0' }, svg);
    tx(svg, 24, 42, t('rep.title'), { 'font-size': 22, 'font-weight': 700, fill: '#0c2839' });
    tx(svg, 24, 66, R.period + ' · RegaPro · ' + t('crumb'), { 'font-size': 12.5 });
    const boxes = [[t('k.holes'), fmtI(R.holes.length)], [t('k.meas'), fmtI(R.s.ok.length)], [t('k.lvl'), fmt(R.s.med, 1) + ' ' + t('u.m')], [t('k.deep'), R.s.deep ? fmt(R.s.deep.depth, 1) + ' ' + t('u.m') : '–'], [t('k.who'), fmtI(R.s.lc.length)]], bw = (W - 48 - 4 * 12) / 5;
    boxes.forEach((b, i) => { const x = 24 + i * (bw + 12); S('rect', { x, y: 84, width: bw, height: 52, rx: 8, fill: '#f3f6f8' }, svg); tx(svg, x + 12, 104, b[0], { 'font-size': 11 }); tx(svg, x + 12, 126, b[1], { 'font-size': 15, 'font-weight': 700, fill: '#191919' }); });
    let y = hd;
    parts.forEach((p) => { const h = +p.getAttribute('height'); const n = S('svg', { x: 0, y, width: W, height: h, viewBox: p.getAttribute('viewBox') }, svg); [...p.childNodes].forEach((c) => n.appendChild(c)); y += h + 14; });
    tx(svg, W - 24, H - 12, R.date, { 'text-anchor': 'end', 'font-size': 10 });
    return svg;
  }
  const PDF_MAX = 300;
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
    const yA = kv(R.info, MG, 27, 105), yB = kv(R.sum, MG + 112, 27, PW - 2 * MG - 112);
    let y = Math.max(yA, yB) + 4;
    if (IM.timeline) img(IM.timeline, MG, y, PW - 2 * MG, PH - y - 12);
    if (IM.range || IM.who) { doc.addPage(); y = 12; if (IM.range) y += img(IM.range, MG, y, PW - 2 * MG, IM.who ? 120 : PH - 26) + 6; if (IM.who) img(IM.who, MG, y, PW - 2 * MG, PH - y - 12); }
    const pk = profKeys(IM);
    for (let i = 0; i < pk.length; i += 2) { doc.addPage(); const cw = (PW - 2 * MG - 8) / 2; img(IM[pk[i]], MG, 12, cw, PH - 24); if (pk[i + 1]) img(IM[pk[i + 1]], MG + cw + 8, 12, cw, PH - 24); }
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
    table(R.holeT); table(R.measT, PDF_MAX, [19, 12, 24, 26, 16, 18, 15, 16, 18, 'auto', 40]); table(R.whoT);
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
    const table = (tb, wts, maxRows) => {
      const ws0 = wts || tb.cols.map(() => 1), tot = ws0.reduce((a, b) => a + b, 0), ws = ws0.map((w) => Math.round(CW * w / tot));
      const rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED,
        rows: [new TableRow({ tableHeader: true, children: tb.cols.map((c, i) => tcell(c.t, { b: true, fill: '0C2839', color: 'FFFFFF', w: ws[i], right: !!c.k, size: 15 })) })]
          .concat(rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((v, i) => tcell(cellTxt(v, tb.cols[i]), { w: ws[i], right: !!tb.cols[i].k, fill: ri % 2 ? 'F8FAFB' : undefined, size: 15 })) }))) });
    };
    const kvT = (rows) => { const iw = [Math.round(CW * 0.28), Math.round(CW * 0.72)]; return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: iw, layout: TableLayoutType.FIXED, rows: rows.map((p) => new TableRow({ children: [tcell(p[0], { b: true, w: iw[0], fill: 'F3F6F8' }), tcell(p[1], { w: iw[1] })] })) }); };
    const image = (im, wmm, hmax) => { let w = wmm, h = w * im.h / im.w; if (hmax && h > hmax) { h = hmax; w = h * im.w / im.h; } return new ImageRun({ type: 'png', data: im.data, transformation: { width: PX(w), height: PX(h) } }); };
    const H = (txt, pb) => para([run(txt, { b: true, size: 26, color: '0C2839' })], { spacing: { before: 200, after: 100 }, keepNext: true, pb });
    const kids = [para([run(t('rep.title'), { b: true, size: 34, color: '0C2839' })]), para([run(R.period + ' · RegaPro · ' + t('crumb'), { size: 17, color: '5B6670' })], { spacing: { after: 120 } }), kvT(R.info), H(t('rep.sum')), kvT(R.sum)];
    if (IM.timeline) kids.push(para([image(IM.timeline, CWmm, 150)], { pb: true }));
    if (IM.range) kids.push(para([image(IM.range, CWmm, 150)], { pb: true }));
    if (IM.who) kids.push(para([image(IM.who, CWmm, 90)]));
    profKeys(IM).forEach((k) => kids.push(para([image(IM[k], CWmm, 200)], { pb: true })));
    kids.push(H(R.holeT.title, true), table(R.holeT, [12, 7, 9, 9, 6, 6, 7, 6, 6, 6, 7, 6, 8, 8]));
    kids.push(H(R.measT.title, true), table(R.measT, [9, 6, 11, 11, 7, 7, 6, 7, 7, 18, 14], PDF_MAX));
    if (R.measT.rows.length > PDF_MAX) kids.push(para([run(t('rep.more', fmtI(R.measT.rows.length)), { size: 16, color: '5B6670' })]));
    kids.push(H(R.whoT.title, true), table(R.whoT, [3, 1, 1, 5]));
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(t('rep.title') + ' · ' + R.period + ' · ', { size: 15, color: '5B6670' }), new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 15, color: '5B6670', font: FONT })] })] });
    const doc = new Document({ creator: 'RegaPro', title: t('rep.title'), styles: { default: { document: { run: { font: FONT, size: 18 } } } },
      sections: [{ properties: { page: { size: { width: tw(210), height: tw(297), orientation: PageOrientation.LANDSCAPE }, margin: { top: tw(14), bottom: tw(14), left: tw(15), right: tw(15) } } }, footers: { default: footer }, children: kids }] });
    saveBlob(await Packer.toBlob(doc), R.file + '.docx');
  }
  async function repXlsx(R, IM) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839', FMT = { int: '#,##0', n1: '0.0', n2: '0.00', n5: '0.00000' };
    const sheet = (title, tb, widths, wrapCols) => {
      const ws = wb.addWorksheet(title.slice(0, 31).replace(/[[\]:*?/\\]/g, ' '), { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.columns = tb.cols.map((c, i) => ({ header: c.t, width: (widths && widths[i]) || Math.max(11, Math.min(40, c.t.length + 4)), style: c.k ? { numFmt: FMT[c.k] } : {} }));
      ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true }; });
      ws.getRow(1).height = 30;
      tb.rows.forEach((r) => { const row = ws.addRow(r.map((v) => (v == null || v === '' ? null : v))); (wrapCols || []).forEach((i) => { row.getCell(i + 1).alignment = { wrapText: true, vertical: 'top' }; }); });
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: tb.cols.length } };
      return ws;
    };
    const ws0 = wb.addWorksheet(t('rep.xMain'));
    ws0.getColumn(1).width = 30; ws0.getColumn(2).width = 80;
    ws0.getCell('A1').value = t('rep.title'); ws0.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    ws0.getCell('A2').value = R.period + ' · RegaPro · ' + t('crumb'); ws0.getCell('A2').font = { color: { argb: 'FF5B6670' } };
    R.info.concat([['', '']], R.sum).forEach((p, i) => { const r = ws0.getRow(4 + i); if (!p[0]) return; r.getCell(1).value = p[0]; r.getCell(1).font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6F8' } }; r.getCell(2).value = p[1]; r.getCell(2).alignment = { wrapText: true }; });
    let row = 4 + R.info.length + 1 + R.sum.length + 2;
    ['timeline', 'range', 'who'].concat(profKeys(IM)).forEach((k) => { const im = IM[k]; if (!im) return; const w = k.startsWith('p_') ? 600 : 1000, h = Math.round(w * im.h / im.w); ws0.addImage(wb.addImage({ base64: im.dataUrl, extension: 'png' }), { tl: { col: 0, row }, ext: { width: w, height: h } }); row += Math.ceil(h / 20) + 2; });
    sheet(t('rep.tHoles'), R.holeT, [16, 9, 12, 12, 9, 9, 11, 9, 9, 9, 12, 10, 12, 12]);
    sheet(t('rep.tMeas'), R.measT, [12, 8, 15, 16, 10, 12, 10, 10, 11, 50, 40], [9, 10]);
    sheet(t('rep.tWho'), R.whoT, [20, 10, 10, 60]);
    if (R.dqT) sheet(t('rep.tDq'), R.dqT, [12, 36, 12, 15, 8, 50]);
    saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), R.file + '.xlsx');
  }
  function repCsv(R) {
    const esc = (v) => { if (v == null) return ''; const s = String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const tb = R.measT, lines = [tb.cols.map((c) => esc(c.t)).join(',')].concat(tb.rows.map((r) => r.map(esc).join(',')));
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
    $('expScope').textContent = t('exp.scope', fmtDate(F.from), fmtDate(F.to), fmtI(FHOLES.length), fmtI(FMEAS.filter(counted).length));
    $('expStatus').textContent = ''; const d = $('expDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  // Нэг цооногийн тайлан (A4 босоо): мэдээлэл, профайл график, бүх хэмжилт
  async function holePdf(h, btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = t('exp.busy');
    try {
      await loadLib('jspdf'); await loadLib('autotable');
      const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      await pdfFonts(doc);
      const PW = 210, PH = 297, MG = 14, NAVY = [12, 40, 57], GRAYc = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
      const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
      doc.setFillColor(37, 125, 224); doc.rect(0, 0, PW, 3, 'F');
      font('bold', 16, NAVY); doc.text(t('hr.title'), PW / 2, 17, { align: 'center' });
      font('normal', 9.5, GRAYc); doc.text(h.id + ' · ' + fmtDate(h.first) + ' – ' + fmtDate(h.last) + ' · RegaPro · ' + t('crumb'), PW / 2, 23, { align: 'center' });
      const info = [[t('col.hole'), h.id + ' · ' + t('type.' + h.type)], [t('col.period'), fmtDate(h.first) + ' – ' + fmtDate(h.last)], [t('col.sessions') + ' / ' + t('col.meas'), fmtI(h.sess.length) + ' / ' + fmtI(h.n) + (h.nDup ? ' (' + t('h.dupHid', fmtI(h.nDup)) + ')' : '')],
        [t('col.logger'), h.loggers.join(', ') || '–'], [t('h.depth'), fmt(h.maxDepth, 1) + ' ' + t('u.m')], [t('h.casing'), fmt(h.casing, 2) + ' ' + t('u.m')],
        [t('col.med'), fmt(h.med, 2) + ' ' + t('u.m') + ' · ' + t('lg.iqr') + ' ' + fmt(h.p25, 1) + '–' + fmt(h.p75, 1) + ' ' + t('u.m')], [t('col.min') + ' – ' + t('col.max'), fmt(h.min, 2) + ' – ' + fmt(h.max, 2) + ' ' + t('u.m')],
        [t('col.lastLvl'), h.lastM ? fmt(h.lastM.lvl, 2) + ' ' + t('u.m') + ' · ' + fmtDate(h.lastM.s.date) + (h.lastM.depth != null ? ' · ' + fmt(h.lastM.depth, 1) + ' ' + t('u.m') : '') : '–']]
        .concat(h.loc ? [[t('h.loc'), h.loc.lat.toFixed(5) + ', ' + h.loc.lon.toFixed(5)]] : []);
      doc.autoTable({ startY: 28, body: info, margin: { left: MG, right: MG }, theme: 'grid', styles: { font: 'Inter', fontSize: 9, cellPadding: 1.6, lineColor: LINE, lineWidth: 0.15, textColor: INK, overflow: 'linebreak' }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [243, 246, 248], cellWidth: 50 } } });
      let y = doc.lastAutoTable.finalY + 5;
      if (h.ok.some((m) => m.depth != null && m.lvl != null)) {
        const im = await svgPng(profileChart(h, { W: 620, H: 900, exp: true, title: t('c.profile'), sub: h.id }), 2);
        const w = PW - 2 * MG, hh = w * im.h / im.w; doc.addImage(im.dataUrl, 'PNG', MG, y, w, hh, undefined, 'FAST'); y += hh + 4;
      }
      if (y > PH - 40) { doc.addPage(); y = 16; }
      font('bold', 11, NAVY); doc.text(t('hr.meas'), MG, y + 2);
      const rows = h.all.slice().sort((a, b) => a.s.date.localeCompare(b.s.date) || a.s.oid - b.s.oid || a.oid - b.oid);
      doc.autoTable({ startY: y + 5, head: [[t('col.date'), t('col.time'), t('col.depth'), t('col.raw'), t('col.casing'), t('col.lvl'), t('col.kind'), t('col.logger'), t('col.note')]],
        body: rows.map((m) => [m.s.date, m.time || '', fmt(m.depth, 1), fmt(m.raw, 2), fmt(m.s.casing, 2), fmt(m.lvl, 2), m.kind ? t('kind.' + m.kind) : '', m.s.logger || '', [m.note, counted(m) ? '' : '(' + t('h.excl') + ')'].filter(Boolean).join(' ')]),
        margin: { left: MG, right: MG, top: 14, bottom: 14 }, theme: 'grid', styles: { font: 'Inter', fontSize: 7.6, cellPadding: 1.1, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] },
        columnStyles: { 0: { cellWidth: 19 }, 1: { cellWidth: 11 }, 2: { halign: 'right', cellWidth: 15 }, 3: { halign: 'right', cellWidth: 17 }, 4: { halign: 'right', cellWidth: 14 }, 5: { halign: 'right', cellWidth: 15, fontStyle: 'bold' }, 6: { cellWidth: 15 }, 7: { cellWidth: 24 } },
        didParseCell: (d) => { if (d.section === 'body' && !counted(rows[d.row.index])) d.cell.styles.textColor = [150, 158, 165]; } });
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) { doc.setPage(i); font('normal', 7.5, GRAYc); doc.text(t('hr.made', nowUb()) + (USER ? ' · ' + USER : ''), MG, PH - 8); doc.text(h.id + ' · ' + i + ' / ' + n, PW - MG, PH - 8, { align: 'right' }); }
      saveBlob(doc.output('blob'), 'ETT-Geotech_water-level_' + h.id + '.pdf');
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
    $('presets').addEventListener('click', (e) => { const b = e.target.closest('button[data-days]'); if (!b || !SESS.length) return; setPreset(b.dataset.days); update(); });
    const onDate = () => { let a = $('dFrom').value, b = $('dTo').value; if (!a || !b) return; if (a > b) { const x = a; a = b; b = x; } F.from = a; F.to = b; F.preset = 'custom'; update(); };
    $('dFrom').addEventListener('change', onDate); $('dTo').addEventListener('change', onDate);
    $('clearAll').addEventListener('click', () => { F.exType.clear(); F.logger = null; setPreset('all'); renderFilters(); update(); });
    let sq = null; $('sessSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { SS.q = e.target.value; if (TAB === 'sessions') renderSessions(); }, 160); });
    let hq = null; $('holeSearch').addEventListener('input', (e) => { clearTimeout(hq); hq = setTimeout(() => { SS.hq = e.target.value; if (TAB === 'holes') renderHoles(); }, 160); });
    $('refreshBtn').addEventListener('click', () => { if (API) loadData(true); });
    $('filterToggle').addEventListener('click', () => { const f = $('filters'); const o = !f.classList.contains('open'); f.classList.toggle('open', o); $('filterToggle').setAttribute('aria-expanded', String(o)); });
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); ISSUE_CACHE = null; if (SESS.length) { renderFilters(); update(); } }));
    $('expBtn').addEventListener('click', openExport); $('expBtnTop').addEventListener('click', openExport);
    $('expClose').addEventListener('click', () => $('expDlg').close()); $('expCancel').addEventListener('click', () => $('expDlg').close()); $('expGo').addEventListener('click', runExport);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== TAB) setTab(h, true); });
    if (window.ResizeObserver) { let rt = null, lw = 0; new ResizeObserver(() => { const w = $('main').clientWidth; if (Math.abs(w - lw) < 4) return; lw = w; clearTimeout(rt); rt = setTimeout(renderTab, 140); }).observe($('main')); }
    setInterval(() => { if (!document.hidden && API && SESS.length) loadData(true); }, CONFIG.refreshMin * 60e3);
  }

  /* ---------------- Эхлэл ---------------- */
  function boot() {
    applyI18n(); wire();
    const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h, true);
    if (window.WD_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.WD_FIXTURE;
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      if (fx.now) Date.now = () => fx.now;
      ingest(fx.sess, fx.meas); setPreset(fx.preset || 'all'); $('loading').style.display = 'none'; renderFilters(); update(); setAdmin(fx.admin !== false); deepGo();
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
  window.WD = { boot, _state: F, _dbg: () => ({ SESS, MEAS, HOLEINFO }) };
})();
