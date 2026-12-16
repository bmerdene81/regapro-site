/* =====================================================================
   RegaPro · ETT Geotech — Мониторинг (дээж хадгалалтын температур)
   Өгөгдөл: «Sample Condition Monitoring - 2» маягт — нэг бүртгэл = нэг хяналт
     байршлын температур (ЭТТ контейнер, агуулах 1/2, ажлын контейнер, лаб…),
     гадна агаар, сав (cooler) бүрийн QR ба температур, дээжийн байдал, зураг.
   Нэвтрэлт: ArcGIS OAuth (ЭТТ төвийн нийтлэг апп). Хуудас өгөгдөл хадгалахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    svc: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/service_ae1a21da9dcf4bbeab35bafbed2dcc55/FeatureServer/0',
    formItemId: '4ec7129348514341aea8621216c483cd',
    tzOffsetH: 8,
    refreshMin: 10,
    pageSize: 100,
    lateDays: 2,           // хэмжсэнээс хойш хэдэн өдрийн дараа оруулсныг «хожуу» гэж үзэх
    gapBreakDays: 3        // графикт шугамыг таслах завсар
  };
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;
  const FONT_SVG = 'Inter, Segoe UI, Arial, sans-serif';

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Мониторинг · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Мониторинг', sub2: 'Дээж хадгалалтын температур',
      asof: 'Сүүлийн хяналт: {0} · {1} бүртгэл', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      'tab.overview': 'Тойм', 'tab.loc': 'Байршлаар', 'tab.recs': 'Хэмжилтүүд', 'tab.alerts': 'Анхааруулга', 'tab.dq': 'Өгөгдлийн чанар',
      filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', 'f.period': 'Хугацаа', 'f.from': 'Эхлэх', 'f.to': 'Дуусах', 'f.loc': 'Байршил', 'f.person': 'Хянасан хүн',
      'f.lim': 'Зөвшөөрөгдөх температур', 'f.lo': 'Доод, °C', 'f.hi': 'Дээд, °C', 'f.limHint': 'Энэ хязгаараас гарсан хэмжилтийг анхааруулгад тоолно. Гадна агаарт хамаарахгүй.',
      'p.7': '7 хоног', 'p.30': '30 хоног', 'p.90': '90 хоног', 'p.month': 'Энэ сар', 'p.all': 'Бүгд',
      loading: 'Өгөгдөл ачаалж байна…', noData: 'Сонгосон хугацаанд хэмжилт алга.', unknown: 'Тодорхойгүй', yes: 'Тийм', no: 'Үгүй', other: 'Бусад',
      'k.last': 'Сүүлийн хяналт', 'ago.m': '{0} минутын өмнө', 'ago.h': '{0} цагийн өмнө', 'ago.d': '{0} өдрийн өмнө', 'k.by': '{0}', 'k.days': 'Хяналт хийсэн өдөр', 'k.daysSub': '{0} өдрөөс · хийгдээгүй {1}',
      'k.recs': 'Хэмжилт', 'k.recsSub': '{0} бүртгэл · {1} уншилт', 'k.recsSub2': '{0} уншилт: байршил {1} · сав {2} · гадна {3}', 'k.out': 'Хязгаараас гарсан', 'k.outSub': 'Уншилтын {0} · сүүлд {1}', 'k.outNone': 'Бүх уншилт хязгаарт',
      'k.cond': 'Дээжийн байдал хэвийн', 'k.condSub': '«Үгүй» гэсэн: {0}', 'k.condSub2': '{0} бүртгэлийн {1} нь «Үгүй» · сүүлд {2}', 'k.condAll': '{0} бүртгэл бүгд «Тийм»', 'k.air': 'Гадна агаар', 'k.airSub': 'Хугацаанд: {0} … {1} °C', 'k.airLast': 'Сүүлд {0}',
      'u.d': 'өдөр',
      'c.locs': 'Байршил бүрийн одоогийн байдал', 'c.trend': 'Температурын явц', 'c.trendSub': '· ногоон зурвас — зөвшөөрөгдөх хязгаар', 'c.cal': 'Хяналтын хуанли', 'c.calSub': '· өдөр бүрийн хяналтын тоо, улаан хүрээ — хязгаараас гарсан',
      'c.coolers': 'Сав (cooler)', 'c.range': 'Байршил бүрийн хүрээ (доод · дундаж · дээд)', 'c.hist': 'Температурын тархалт', 'c.month': 'Сар бүрээр', 'c.readings': 'Хэмжилтийн жагсаалт',
      'c.legendToggle': 'Тайлбар дээр дарж шугамыг нууж/харуулна', 'c.n': 'хэмжилт', 'c.noCheck': 'хяналтгүй',
      'card.last': 'Сүүлд {0}', 'card.stale': 'Сонгосон хугацаанд хэмжээгүй', 'card.stats': 'Доод {0} · дундаж {1} · дээд {2}', 'card.out': 'Хязгаараас гарсан: {0}', 'card.ok': 'Бүгд хязгаарт',
      's.ok': 'Хэвийн', 's.low': 'Хүйтэн', 's.high': 'Халуун', 's.freeze': 'Хөлдөх эрсдэл', 's.ref': 'Лавлах',
      'col.date': 'Огноо', 'col.time': 'Цаг', 'col.who': 'Хянасан', 'col.loc': 'Байршил', 'col.val': 'Температур, °C', 'col.n': 'Хэмжилт', 'col.min': 'Доод', 'col.avg': 'Дундаж', 'col.max': 'Дээд',
      'col.last': 'Сүүлийн утга', 'col.lastAt': 'Сүүлд', 'col.out': 'Гарсан', 'col.inPct': 'Хязгаарт', 'col.month': 'Сар', 'col.status': 'Байдал', 'col.note': 'Тэмдэглэл', 'col.air': 'Гадна, °C',
      'col.cooler': 'Сав', 'col.cond': 'Дээж хэвийн', 'col.photo': 'Зураг', 'col.edit': '', 'col.vals': 'Байршлын температур', 'col.dev': 'Зөрүү', 'col.from': 'Эхлэх', 'col.to': 'Дуусах', 'col.days': 'Өдөр', 'col.value': 'Утга', 'col.qr': 'QR',
      cooler: 'Сав №{0}', coolerQ: 'Сав (дугааргүй)', coolerL: 'Сав ({0})', 'l.coolers': 'Сав', 'l.rooms': 'Байршил', 'l.ref': 'Лавлах',
      'loc.pick': 'Байршил сонгоно уу', 'loc.stats': '{0} хэмжилт · {1} – {2}', 'loc.inPct': 'Хязгаарт: {0}', 'loc.air': 'Гадна агаарыг харуулах', 'loc.hint': 'Хэд хэдэн байршил сонгоход нэг график дээр давхарлаж харьцуулна', 'loc.allRooms': 'Бүх байршил', 'loc.only': 'Зөвхөн нэгийг', 'loc.cmp': '{0} байршлын харьцуулалт', 'loc.cmpMeta': '{0} – {1} · {2} хэмжилт', 'loc.open': 'Дэлгэрэнгүй',
      'r.title': 'Хэмжилтийн бүртгэл', 'r.search': 'Огноо, хүн, тэмдэглэл, савны дугаараар хайх', 'r.count': '{0} бүртгэл', 'r.page': '{0}–{1} / {2}', prev: '‹ Өмнөх', next: 'Дараах ›',
      'r.pick': 'Жагсаалтаас бүртгэл сонгоно уу', 'r.noPhoto': 'Энэ бүртгэлд зураг хавсаргаагүй', 'r.keys': '↑ ↓ — дараагийн бүртгэл · ← → — дараагийн зураг', 'r.late': 'Хэмжсэнээс {0} өдрийн дараа оруулсан', 'r.created': 'Оруулсан',
      'ph.gen': 'Ерөнхий зураг', 'ph.c': 'Савны зураг {0}', 'ph.loading': 'Ачаалж байна…', 'ph.err': 'Зураг ачаалагдсангүй', 'ph.open': 'Бүтэн хэмжээгээр татах', 'ph.n': '{0} / {1}', photo: 'Зураг', 's.zoom': 'Бүтэн дэлгэцээр',
      'z.in': 'Томруулах (+)', 'z.out': 'Жижигрүүлэх (−)', 'z.fit': 'Анхны хэмжээ (0)', 'z.hint': 'Хулганы дугуйгаар томруулж, чирж зөөнө', edit: 'Засах ↗',
      'a.out': 'Хязгаараас гарсан хэмжилт', 'a.outSub': '· {0} хэмжилт', 'a.gaps': 'Хяналт хийгдээгүй өдрүүд', 'a.gapsSub': '· {0} завсар, нийт {1} өдөр', 'a.cond': 'Дээжийн байдал «Үгүй» гэсэн бүртгэл', 'a.none': 'Алга ✓',
      'a.hint': 'Зөвшөөрөгдөх хязгаар: {0} … {1} °C (шүүлтүүрт өөрчилнө).',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Асуудал илрээгүй', 'sev.critical': 'Ноцтой', 'sev.serious': 'Чухал', 'sev.warning': 'Анхааруулга', 'sev.info': 'Мэдээлэл',
      'dq.implaus': 'Боломжгүй температур', 'dq.implaus.w': 'Байршлын температур −10 °C-ээс бага эсвэл 45 °C-ээс их, гадна агаар −45 … 45 °C-ээс гадуур — оруулахдаа алдсан байж болзошгүй.',
      'dq.future': 'Ирээдүйн огноотой', 'dq.future.w': 'Хэмжсэн огноо өнөөдрөөс хойш байна.',
      'dq.dup': 'Давхардсан бүртгэл', 'dq.dup.w': '10 минутын дотор ижил утгатай бүртгэл хоёр удаа илгээгдсэн.',
      'dq.empty': 'Температургүй бүртгэл', 'dq.empty.w': 'Аль ч байршил, савны температур бичигдээгүй.',
      'dq.qr': 'Савны QR код буруу', 'dq.qr.w': '«COOLER 12» хэлбэрт таарахгүй, алдаатай бичсэн эсвэл дугааргүй QR (дээжийн жагсаалттай QR-ыг зөв гэж үзнэ).',
      'dq.pair': 'Савны QR ба температур дутуу', 'dq.pair.w': 'QR уншсан ч температур бичээгүй, эсвэл эсрэгээрээ.',
      'dq.nodate': 'Хэмжсэн огноо хоосон', 'dq.nodate.w': '«Date and Time» хоосон — оруулсан огноог ашиглав.',
      'dq.late': 'Хожуу оруулсан', 'dq.late.w': 'Хэмжсэн огнооноос 2 өдрөөс хойш оруулсан бүртгэл.',
      'dq.photo': 'Зураггүй бүртгэл', 'dq.photo.w': 'Термометрийн зураг хавсаргаагүй.',
      'dq.person': 'Нэрийг гараар бичсэн', 'dq.person.w': '«Бусад» сонгоод нэрээ бичсэн — нэг хүний нэр өөр өөрөөр бичигдсэн байж болно.',
      'exp.btn': 'Тайлан татах', 'exp.title': 'Тайлан татах', 'exp.fmt': 'Файлын төрөл', cancel: 'Болих', 'exp.go': 'Татах', 'exp.busy': 'Бэлтгэж байна…', 'exp.done': 'Татаж авлаа ✓', 'exp.err': 'Алдаа: {0}',
      'exp.pdf': 'График, хүснэгттэй тайлан, хэвлэхэд', 'exp.docx': 'Засаж болох тайлан, график зурагтай', 'exp.xlsx': 'График + бүх хүснэгт, хэмжилт бүр', 'exp.csv': 'Уншилт бүр мөрөөр, бусад программд',
      'exp.png': 'Нэг хуудас зураг: үзүүлэлт, график, хуанли', 'exp.svg': 'Ижил зураг, вектор хэлбэрээр',
      'exp.scope': 'Одоогийн шүүлтүүрээр: {0} – {1}, {2} бүртгэл, {3} байршил. Хязгаар {4} … {5} °C.',
      'rep.title': 'Дээж хадгалалтын температурын хяналтын тайлан', 'rep.period': 'Хугацаа', 'rep.made': 'Бэлтгэсэн', 'rep.by': 'Бэлтгэсэн хүн', 'rep.lim': 'Зөвшөөрөгдөх хязгаар', 'rep.locs': 'Байршил',
      'rep.sum': 'Товч үзүүлэлт', 'rep.tLoc': 'Байршил бүрийн үзүүлэлт', 'rep.tCool': 'Сав (cooler) бүрийн үзүүлэлт', 'rep.tMonth': 'Сар бүрийн үзүүлэлт', 'rep.tOut': 'Хязгаараас гарсан хэмжилт', 'rep.tGap': 'Хяналт хийгдээгүй өдрүүд',
      'rep.tRecs': 'Хэмжилт', 'rep.tRead': 'Уншилт', 'rep.tDq': 'Өгөгдлийн чанар', 'rep.cTrend': 'Зураг 1. Температурын явц', 'rep.cRange': 'Зураг 2. Байршил бүрийн хүрээ', 'rep.cCal': 'Зураг 3. Хяналтын хуанли', 'rep.cMonth': 'Зураг 4. Сар бүрийн дундаж температур',
      'rep.more': '… нийт {0} мөр, бүгд Excel тайланд', 'rep.page': 'Хуудас', 'rep.xMain': 'Тойм',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}',
      wd: ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя']
    },
    en: {
      docTitle: 'Monitoring · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Monitoring', sub2: 'Sample storage temperature',
      asof: 'Latest check: {0} · {1} records', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      'tab.overview': 'Overview', 'tab.loc': 'By location', 'tab.recs': 'Records', 'tab.alerts': 'Alerts', 'tab.dq': 'Data quality',
      filters: 'Filters', clear: 'Clear', 'f.period': 'Period', 'f.from': 'From', 'f.to': 'To', 'f.loc': 'Location', 'f.person': 'Checked by',
      'f.lim': 'Allowed temperature', 'f.lo': 'Min, °C', 'f.hi': 'Max, °C', 'f.limHint': 'Readings outside this range count as alerts. Outside air is not checked.',
      'p.7': '7 days', 'p.30': '30 days', 'p.90': '90 days', 'p.month': 'This month', 'p.all': 'All',
      loading: 'Loading data…', noData: 'No readings in the selected period.', unknown: 'Not recorded', yes: 'Yes', no: 'No', other: 'Other',
      'k.last': 'Latest check', 'ago.m': '{0} min ago', 'ago.h': '{0} h ago', 'ago.d': '{0} days ago', 'k.by': '{0}', 'k.days': 'Days checked', 'k.daysSub': 'of {0} · missed {1}',
      'k.recs': 'Readings', 'k.recsSub': '{0} records · {1} readings', 'k.recsSub2': '{0} readings: locations {1} · coolers {2} · outside {3}', 'k.out': 'Out of range', 'k.outSub': '{0} of readings · last {1}', 'k.outNone': 'All readings within range',
      'k.cond': 'Samples in good condition', 'k.condSub': '“No” answers: {0}', 'k.condSub2': '{1} of {0} records “No” · last {2}', 'k.condAll': 'All {0} records “Yes”', 'k.air': 'Outside air', 'k.airSub': 'In period: {0} … {1} °C', 'k.airLast': 'Last {0}',
      'u.d': 'd',
      'c.locs': 'Current state by location', 'c.trend': 'Temperature trend', 'c.trendSub': '· green band — allowed range', 'c.cal': 'Check calendar', 'c.calSub': '· checks per day, red outline — out of range',
      'c.coolers': 'Coolers', 'c.range': 'Range by location (min · mean · max)', 'c.hist': 'Temperature distribution', 'c.month': 'By month', 'c.readings': 'Readings',
      'c.legendToggle': 'Click the legend to hide or show a line', 'c.n': 'readings', 'c.noCheck': 'no check',
      'card.last': 'Last {0}', 'card.stale': 'Not measured in this period', 'card.stats': 'Min {0} · mean {1} · max {2}', 'card.out': 'Out of range: {0}', 'card.ok': 'All within range',
      's.ok': 'Normal', 's.low': 'Cold', 's.high': 'Hot', 's.freeze': 'Freezing risk', 's.ref': 'Reference',
      'col.date': 'Date', 'col.time': 'Time', 'col.who': 'Checked by', 'col.loc': 'Location', 'col.val': 'Temperature, °C', 'col.n': 'Readings', 'col.min': 'Min', 'col.avg': 'Mean', 'col.max': 'Max',
      'col.last': 'Latest', 'col.lastAt': 'Last at', 'col.out': 'Out', 'col.inPct': 'In range', 'col.month': 'Month', 'col.status': 'Status', 'col.note': 'Note', 'col.air': 'Outside, °C',
      'col.cooler': 'Cooler', 'col.cond': 'Samples OK', 'col.photo': 'Photo', 'col.edit': '', 'col.vals': 'Location temperatures', 'col.dev': 'Deviation', 'col.from': 'From', 'col.to': 'To', 'col.days': 'Days', 'col.value': 'Value', 'col.qr': 'QR',
      cooler: 'Cooler {0}', coolerQ: 'Cooler (no number)', coolerL: 'Cooler ({0})', 'l.coolers': 'Coolers', 'l.rooms': 'Locations', 'l.ref': 'Reference',
      'loc.pick': 'Pick a location', 'loc.stats': '{0} readings · {1} – {2}', 'loc.inPct': 'In range: {0}', 'loc.air': 'Show outside air', 'loc.hint': 'Pick several locations to overlay them on one chart', 'loc.allRooms': 'All locations', 'loc.only': 'Just one', 'loc.cmp': 'Comparing {0} locations', 'loc.cmpMeta': '{0} – {1} · {2} readings', 'loc.open': 'Details',
      'r.title': 'Check records', 'r.search': 'Search date, person, note, cooler number', 'r.count': '{0} records', 'r.page': '{0}–{1} of {2}', prev: '‹ Previous', next: 'Next ›',
      'r.pick': 'Select a record in the list', 'r.noPhoto': 'No photo attached to this record', 'r.keys': '↑ ↓ — next record · ← → — next photo', 'r.late': 'Entered {0} days after the check', 'r.created': 'Entered',
      'ph.gen': 'General photo', 'ph.c': 'Cooler photo {0}', 'ph.loading': 'Loading…', 'ph.err': 'Photo did not load', 'ph.open': 'Download full size', 'ph.n': '{0} of {1}', photo: 'Photo', 's.zoom': 'Full screen',
      'z.in': 'Zoom in (+)', 'z.out': 'Zoom out (−)', 'z.fit': 'Fit (0)', 'z.hint': 'Scroll to zoom, drag to pan', edit: 'Edit ↗',
      'a.out': 'Out-of-range readings', 'a.outSub': '· {0} readings', 'a.gaps': 'Days without a check', 'a.gapsSub': '· {0} gaps, {1} days in total', 'a.cond': 'Records with samples not in good condition', 'a.none': 'None ✓',
      'a.hint': 'Allowed range: {0} … {1} °C (change it in the filters).',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found', 'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.implaus': 'Implausible temperature', 'dq.implaus.w': 'Location temperature below −10 °C or above 45 °C, or outside air beyond −45 … 45 °C — likely a typing error.',
      'dq.future': 'Date in the future', 'dq.future.w': 'The check date is after today.',
      'dq.dup': 'Duplicate record', 'dq.dup.w': 'A record with the same values was sent twice within 10 minutes.',
      'dq.empty': 'Record without temperatures', 'dq.empty.w': 'No location or cooler temperature was recorded.',
      'dq.qr': 'Invalid cooler QR', 'dq.qr.w': 'QR text does not match “COOLER 12”, is misspelt or has no number (QR codes listing samples are accepted).',
      'dq.pair': 'Cooler QR or temperature missing', 'dq.pair.w': 'QR scanned but no temperature, or the other way round.',
      'dq.nodate': 'Check date empty', 'dq.nodate.w': '“Date and Time” is empty — the entry date was used.',
      'dq.late': 'Entered late', 'dq.late.w': 'Entered more than 2 days after the check date.',
      'dq.photo': 'Record without photo', 'dq.photo.w': 'No thermometer photo attached.',
      'dq.person': 'Name typed by hand', 'dq.person.w': '“Other” chosen and the name typed — one person may appear under several spellings.',
      'exp.btn': 'Download report', 'exp.title': 'Download report', 'exp.fmt': 'File type', cancel: 'Cancel', 'exp.go': 'Download', 'exp.busy': 'Preparing…', 'exp.done': 'Downloaded ✓', 'exp.err': 'Error: {0}',
      'exp.pdf': 'Report with charts and tables, for printing', 'exp.docx': 'Editable report with chart images', 'exp.xlsx': 'Charts + all tables, every record', 'exp.csv': 'One reading per row, for other software',
      'exp.png': 'One-page image: figures, charts, calendar', 'exp.svg': 'Same image as vector',
      'exp.scope': 'Current filters: {0} – {1}, {2} records, {3} locations. Range {4} … {5} °C.',
      'rep.title': 'Sample storage temperature monitoring report', 'rep.period': 'Period', 'rep.made': 'Prepared', 'rep.by': 'Prepared by', 'rep.lim': 'Allowed range', 'rep.locs': 'Locations',
      'rep.sum': 'Summary', 'rep.tLoc': 'Figures by location', 'rep.tCool': 'Figures by cooler', 'rep.tMonth': 'Figures by month', 'rep.tOut': 'Out-of-range readings', 'rep.tGap': 'Days without a check',
      'rep.tRecs': 'Records', 'rep.tRead': 'Readings', 'rep.tDq': 'Data quality', 'rep.cTrend': 'Figure 1. Temperature trend', 'rep.cRange': 'Figure 2. Range by location', 'rep.cCal': 'Figure 3. Check calendar', 'rep.cMonth': 'Figure 4. Monthly mean temperature',
      'rep.more': '… {0} rows in total, all in the Excel report', 'rep.page': 'Page', 'rep.xMain': 'Summary',
      'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}',
      wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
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
  const fmtT = (v) => (v == null || !isFinite(v)) ? '–' : (Math.round(v * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const fmtT1 = (v) => (v == null || !isFinite(v)) ? '–' : (Math.round(v * 10) / 10).toFixed(1);
  const pct = (a, b) => { if (!b) return '–'; if (!a) return '0%'; const p = a / b * 100; if (a < b && p > 99) return '99%'; return (p < 10 ? Math.max(0.1, Math.round(p * 10) / 10) : Math.round(p)) + '%'; };   // 10%-иас бага бол 1 оронтой бутархай (0.2%), 0 биш бол 0% гэж харуулахгүй
  const pctF = (a, b) => b ? (a < b ? Math.min(99, Math.floor(a / b * 100)) : 100) + '%' : '–';   // бүрэн биш бол 100% гэж харуулахгүй
  const ubIso = (ms) => new Date(ms + CONFIG.tzOffsetH * 3600e3).toISOString().slice(0, 16);
  const ubDate = (ms) => ubIso(ms).slice(0, 10);
  const ubNow = () => ubIso(Date.now()).slice(11, 16);
  const toMs = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  const addDays = (s, n) => new Date(toMs(s) + n * DAY).toISOString().slice(0, 10);
  const dayDiff = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
  const weekday = (s) => new Date(toMs(s)).getUTCDay();
  const weekStart = (s) => addDays(s, -((weekday(s) + 6) % 7));
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDate(s, style) {
    if (!s) return '–';
    const y = s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (LANG === 'en') return style === 'short' ? d + ' ' + MONTHS_EN[m - 1] : d + ' ' + MONTHS_EN[m - 1] + ' ' + y;
    return style === 'short' ? String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0') : y + '.' + String(m).padStart(2, '0') + '.' + String(d).padStart(2, '0');
  }
  const fmtDateAuto = (s) => (s && DATA_MAX && s.slice(0, 4) === DATA_MAX.slice(0, 4)) ? fmtDate(s, 'short') : fmtDate(s);
  const fmtMonth = (ym) => LANG === 'en' ? MONTHS_EN[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4) : ym.slice(0, 4) + '.' + ym.slice(5, 7);
  function ago(ms) {
    const m = Math.max(0, (Date.now() - ms) / 60e3);
    if (m < 60) return t('ago.m', Math.round(m));
    if (m < 48 * 60) return t('ago.h', Math.round(m / 60));
    return t('ago.d', Math.round(m / 1440));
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

  /* ---------------- Байршил, сав, өнгө ---------------- */
  // dataviz: категорийн өнгийг тогтсон дарааллаар; гадна агаар — саарал тасархай (лавлах)
  const LOCS = [
    { k: 'ett_container', mn: 'ЭТТ контейнер', en: 'ETT container', c: '#257de0', s: 'ЭТТ' },
    { k: 'storage_container', mn: 'Агуулах 1', en: 'Storage 1', c: '#f47230', s: 'А1' },
    { k: 'storage_container_2', mn: 'Агуулах 2', en: 'Storage 2', c: '#00b894', s: 'А2' },
    { k: 'work_container', mn: 'Ажлын контейнер', en: 'Work container', c: '#f2a600', s: 'АК' },
    { k: 'storage', mn: 'Лабын агуулах', en: 'Lab storage room', c: '#ee7fac', s: 'ЛА' },
    { k: 'lab', mn: 'Лаборатори', en: 'Laboratory', c: '#008a17', s: 'Лаб' },
    { k: 'container', mn: 'Контейнер', en: 'Container', c: '#6a4ce2', s: 'К' }
  ];
  const OUT = { k: 'out_temp', mn: 'Гадна агаар', en: 'Outside air', c: '#5b6670', s: 'Гадна' };
  const LOCK = new Map(LOCS.concat([OUT]).map((l) => [l.k, l]));
  const COOL_PAIRS = [['field_7', 'field_8'], ['field_9', 'temperature_c'], ['qr_code', 'field_12'], ['field_13', 'field_14'], ['field_15', 'field_16'], ['field_17', 'field_18']];
  const COOL_C = '#1B4560';
  const isCool = (k) => k.charAt(0) === 'C' && !LOCK.has(k);
  const locLbl = (k) => LOCK.has(k) ? LOCK.get(k)[LANG] : k === 'C?' ? t('coolerQ') : k.startsWith('CQ:') ? t('coolerL', k.slice(3)) : t('cooler', k.slice(1));
  const locShort = (k) => LOCK.has(k) ? (LANG === 'en' ? LOCK.get(k).en.split(' ').map((w) => w[0]).join('').toUpperCase() : LOCK.get(k).s) : k === 'C?' ? '№?' : k.startsWith('CQ:') ? 'QR' : '№' + k.slice(1);
  const locColor = (k) => LOCK.has(k) ? LOCK.get(k).c : COOL_C;
  const coolNum = (k) => k === 'C?' ? 9999 : k.startsWith('CQ:') ? 5000 : +k.slice(1);
  const ST_COLOR = { ok: '#2e8540', low: '#257de0', high: '#dc3c3d', freeze: '#0e3d7e', ref: '#5b6670' };
  const BAND = '#e3f2e6';
  // Зөвшөөрөгдөх температур: +3 … +30 °C (хуучин анхдагч 5/25 хадгалагдсан бол шинэ анхдагчаар солино)
  const LIM_DEF = { lo: 3, hi: 30 };
  let LIM = (() => { const v = store.get('mon_lim', null); return v && isFinite(v.lo) && isFinite(v.hi) && v.lo < v.hi && !(v.lo === 5 && v.hi === 25) ? v : LIM_DEF; })();
  function status(k, v) { if (k === OUT.k) return 'ref'; if (v < LIM.lo) return v <= 0 ? 'freeze' : 'low'; if (v > LIM.hi) return 'high'; return 'ok'; }
  const isOut = (x) => x.k !== OUT.k && status(x.k, x.v) !== 'ok';
  const stLbl = (s) => t('s.' + s);

  /* ---------------- Төлөв ---------------- */
  let API = null, RECS = [], FREC = [], READ = [], FREAD = [], DATA_MIN = null, DATA_MAX = null, LAST = 0, USER = '';
  const ATT = new Map(); let ATT_DONE = false; const ATT_MISS = new Set();
  const BLOBS = new Map();
  const F = { preset: '30', from: null, to: null, exLoc: new Set(), exPerson: new Set() };
  let TAB = 'overview', SELLOC = null, SHOW_AIR = true;
  const LOCSEL = new Set();   // Байршлаар: сонгосон байршлууд (олон бол давхарлаж харьцуулна)
  const SER_OFF = new Set();
  const SS = { q: '', page: 0 };

  /* ---------------- Өгөгдөл ---------------- */
  const FIELDS = ['objectid', 'globalid', 'person_monitoring', 'person_monitoring_other', 'date_and_time', 'all_sample_in_good_condition', 'note', 'CreationDate']
    .concat(LOCS.map((l) => l.k), [OUT.k], ...COOL_PAIRS).join(',');
  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, Object.assign({ where: '1=1', returnGeometry: false, orderByFields: 'objectid', resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(feats.map((f) => f.attributes));
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  // Савны QR: «COOLER 12», «COOLER-12» → №12; дээжийн жагсаалттай QR («WTSBH_25241-GT-313,…») → цооног · эхний…сүүлийн дээж
  function coolerId(raw) {
    let m = /^COOLER[\s-]*(\d+)$/.exec(raw);
    if (m) return { no: +m[1], key: 'C' + +m[1], ok: true };
    const ids = (raw.match(/[A-Z]+_\d+[A-Z]?-GT-\d+/g) || []);
    if (ids.length) {
      const hole = ids[0].replace(/-GT-\d+$/, ''), nums = ids.filter((x) => x.startsWith(hole + '-')).map((x) => x.replace(/^.*-GT-/, ''));
      return { no: null, key: 'CQ:' + hole + ' · GT-' + nums[0] + (nums.length > 1 ? '…' + nums[nums.length - 1] : ''), ok: true, list: true };
    }
    m = /^CO{1,2}L+ER[\s-]*(\d+)$/.exec(raw);
    if (m) return { no: +m[1], key: 'C' + +m[1], ok: false };
    return { no: null, key: 'C?', ok: false };
  }
  function parseRec(a) {
    const ms = a.date_and_time || a.CreationDate || null;
    const person = a.person_monitoring === 'other' ? (cleanName(a.person_monitoring_other) || null) : (cleanName(a.person_monitoring) || null);
    const r = {
      oid: a.objectid, ms, iso: ms ? ubIso(ms) : null, date: ms ? ubDate(ms) : null, created: a.CreationDate || null, noDate: !a.date_and_time,
      person, typed: a.person_monitoring === 'other', good: a.all_sample_in_good_condition || null, note: cleanName(a.note),
      vals: {}, coolers: [], reads: []
    };
    r.late = a.date_and_time && a.CreationDate ? (a.CreationDate - a.date_and_time) / DAY : 0;
    LOCS.concat([OUT]).forEach((l) => { const v = num(a[l.k]); if (v != null) { r.vals[l.k] = v; r.reads.push({ r, k: l.k, v }); } });
    COOL_PAIRS.forEach(([q, f], i) => {
      const raw = cleanName(a[q]).toUpperCase(), v = num(a[f]);
      if (!raw && v == null) return;
      const c = Object.assign({ slot: i + 1, raw, v }, coolerId(raw));
      r.coolers.push(c);
      if (v != null) r.reads.push({ r, k: c.key, v, c });
    });
    return r;
  }
  function ingest(rows) {
    RECS = rows.map(parseRec).filter((r) => r.ms).sort((a, b) => a.ms - b.ms || a.oid - b.oid);
    READ = RECS.flatMap((r) => r.reads);
    DATA_MIN = RECS.length ? RECS[0].date : null; DATA_MAX = RECS.length ? RECS[RECS.length - 1].date : null;
    const today = ubDate(Date.now()); if (DATA_MAX && DATA_MAX > today) DATA_MAX = today;
    LAST = Date.now(); ISSUE_CACHE = null;
  }
  async function loadData(isRefresh) {
    const main = $('main'); if (isRefresh) main.classList.add('busy');
    $('refreshBtn').disabled = true;
    try {
      const rows = await queryAll(CONFIG.svc, { outFields: FIELDS });
      ingest(rows);
      if (!F.from || F.preset !== 'custom') setPreset(F.preset === 'custom' ? '30' : F.preset);
      showError(''); $('loading').style.display = 'none';
      renderFilters(); update();
      if (ADMIN && WANT_DQ) setTab('dq', true);
      ATT_DONE = false; loadAttachments().then(() => { ATT_DONE = true; ISSUE_CACHE = null; renderTab(); });
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
  const kwRank = (k) => k === 'Photo' ? 0 : (+(/(\d+)$/.exec(k || '') || [0, 9])[1]);
  async function loadAttachments() {
    const ids = RECS.map((r) => r.oid), batches = [];
    for (let i = 0; i < ids.length; i += 250) batches.push(ids.slice(i, i + 250));
    const one = async (b) => {
      for (let k = 0; k < 3; k++) {
        try {
          const d = await API.get(CONFIG.svc + '/queryAttachments', { objectIds: b.join(','), returnMetadata: false });
          if (d && d.error) throw new Error(d.error.message || 'att');
          const seen = new Set();
          (d.attachmentGroups || []).forEach((g) => {
            seen.add(g.parentObjectId);
            ATT.set(g.parentObjectId, (g.attachmentInfos || []).filter((a) => /^image\//i.test(a.contentType || 'image/')).sort((x, y) => kwRank(x.keywords) - kwRank(y.keywords) || x.id - y.id)
              .map((a) => ({ id: a.id, name: a.name, kw: a.keywords || '', url: CONFIG.svc + '/' + g.parentObjectId + '/attachments/' + a.id })));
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
  const nPh = (r) => (ATT.get(r.oid) || []).length;
  const noPhoto = (r) => ATT_DONE && !ATT_MISS.has(r.oid) && !nPh(r);
  const phLbl = (p) => /^Photo_C(\d+)$/i.test(p.kw) ? t('ph.c', /(\d+)$/.exec(p.kw)[1]) : t('ph.gen');
  function showError(msg) { const b = $('errbox'); b.textContent = msg || ''; b.style.display = msg ? 'block' : 'none'; if (msg) $('loading').style.display = 'none'; }

  /* ---------------- Шүүлтүүр ---------------- */
  function setPreset(p) {
    F.preset = p;
    const end = DATA_MAX || ubDate(Date.now());
    if (p === 'all') { F.from = DATA_MIN || end; F.to = end; }
    else if (p === 'month') { F.from = end.slice(0, 8) + '01'; F.to = end; }
    else { F.from = addDays(end, -(+p - 1)); F.to = end; }
    if (DATA_MIN && F.from < DATA_MIN) F.from = DATA_MIN;
  }
  const pkey = (r) => r.person || '__none';
  const locKey = (k) => isCool(k) ? 'cool' : k;
  function compute() {
    FREC = RECS.filter((r) => r.date >= F.from && r.date <= F.to && !F.exPerson.has(pkey(r)));
    FREAD = FREC.flatMap((r) => r.reads).filter((x) => !F.exLoc.has(locKey(x.k)));
  }
  function chkRow(box, label, count, checked, onChange, color, dash) {
    const lab = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    if (color) { const d = el('span', { class: 'dot' + (dash ? ' dash' : '') }, lab); d.style.background = color; d.style.borderRadius = '2px'; }
    el('span', null, lab, label);
    el('span', { class: 'meta' }, lab, fmtI(count));
  }
  function renderFilters() {
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    $('dFrom').min = $('dTo').min = DATA_MIN || ''; $('dFrom').max = $('dTo').max = DATA_MAX || '';
    $('limLo').value = LIM.lo; $('limHi').value = LIM.hi;
    const lc = new Map(); READ.forEach((x) => { const k = locKey(x.k); lc.set(k, (lc.get(k) || 0) + 1); });
    const ll = $('locList'); ll.innerHTML = '';
    LOCS.concat([OUT]).filter((l) => lc.get(l.k)).forEach((l) => chkRow(ll, l[LANG], lc.get(l.k), !F.exLoc.has(l.k), (on) => { if (on) F.exLoc.delete(l.k); else F.exLoc.add(l.k); update(); }, l.c, l.k === OUT.k));
    if (lc.get('cool')) chkRow(ll, t('l.coolers'), lc.get('cool'), !F.exLoc.has('cool'), (on) => { if (on) F.exLoc.delete('cool'); else F.exLoc.add('cool'); update(); }, COOL_C);
    const pc = new Map(); RECS.forEach((r) => pc.set(pkey(r), (pc.get(pkey(r)) || 0) + 1));
    const pl = $('personList'); pl.innerHTML = '';
    [...pc].sort((a, b) => b[1] - a[1]).forEach(([p, n]) => chkRow(pl, p === '__none' ? t('unknown') : p, n, !F.exPerson.has(p), (on) => { if (on) F.exPerson.delete(p); else F.exPerson.add(p); update(); }));
  }
  function update() {
    compute();
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    const lr = RECS[RECS.length - 1];
    $('asof').textContent = lr ? t('asof', fmtDate(lr.date) + ' ' + lr.iso.slice(11, 16), fmtI(RECS.length)) : '';
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    renderTab();
  }

  /* ---------------- Табууд ---------------- */
  const TABS = ['overview', 'loc', 'recs', 'alerts', 'dq'];
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    if (ADMIN && WANT_DQ && RECS.length) { setTab('dq'); return; }
    if (!ADMIN && TAB === 'dq') setTab('overview');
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
    else if (TAB === 'loc') renderLoc();
    else if (TAB === 'recs') renderRecs();
    else if (TAB === 'alerts') renderAlerts();
    else if (TAB === 'dq') renderDQ();
  }

  /* ---------------- Статистик ---------------- */
  function byKey(reads) {
    const m = new Map(); reads.forEach((x) => { if (!m.has(x.k)) m.set(x.k, []); m.get(x.k).push(x); });
    m.forEach((a) => a.sort((p, q) => p.r.ms - q.r.ms));
    return m;
  }
  function orderKeys(keys) {
    const ks = [...keys];
    const rank = (k) => { const i = LOCS.findIndex((l) => l.k === k); return i >= 0 ? i : k === OUT.k ? 50 : 100 + coolNum(k); };
    return ks.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  }
  function statsOf(k, rs) {
    const o = { k, n: rs.length, min: Infinity, max: -Infinity, sum: 0, out: 0, low: 0, high: 0, freeze: 0, last: rs[rs.length - 1], first: rs[0] };
    rs.forEach((x) => { o.min = Math.min(o.min, x.v); o.max = Math.max(o.max, x.v); o.sum += x.v; const s = status(k, x.v); if (s !== 'ok' && s !== 'ref') { o.out++; o[s]++; } });
    o.avg = o.n ? o.sum / o.n : null; if (!o.n) { o.min = o.max = null; }
    return o;
  }
  const allStats = (reads) => { const m = byKey(reads); return orderKeys(m.keys()).map((k) => statsOf(k, m.get(k))); };
  function dayMap(recs, reads) {
    const m = new Map();
    recs.forEach((r) => { const o = m.get(r.date) || { n: 0, out: 0, recs: [] }; o.n++; o.recs.push(r); m.set(r.date, o); });
    reads.forEach((x) => { if (isOut(x)) { const o = m.get(x.r.date); if (o) o.out++; } });
    return m;
  }
  function gapsOf(from, to, dm) {
    const out = []; let s = null;
    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (!dm.has(d)) { if (!s) s = d; }
      else if (s) { out.push({ from: s, to: addDays(d, -1), days: dayDiff(s, d) }); s = null; }
    }
    if (s) out.push({ from: s, to, days: dayDiff(s, to) + 1 });
    return out;
  }
  function monthStats(reads) {
    const m = new Map();
    reads.forEach((x) => { const ym = x.r.date.slice(0, 7), key = ym + '|' + x.k; const o = m.get(key) || { ym, k: x.k, rs: [] }; o.rs.push(x); m.set(key, o); });
    return [...m.values()].map((o) => Object.assign(statsOf(o.k, o.rs), { ym: o.ym })).sort((a, b) => a.ym.localeCompare(b.ym) || (a.k === b.k ? 0 : orderKeys([a.k, b.k])[0] === a.k ? -1 : 1));
  }

  /* ---------------- Графикууд (хуудас ба тайланд нийтлэг) ---------------- */
  const tx = (svg, x, y, s, o) => S('text', Object.assign({ x, y, 'font-size': 11, fill: '#5b6670', 'font-family': FONT_SVG }, o || {}), svg, s);
  const dayStartMs = (d) => toMs(d) - CONFIG.tzOffsetH * 3600e3;
  function xTicks(a, b) {
    const days = (b - a) / DAY, out = [];
    const d0 = ubDate(a), d1 = ubDate(b);
    if (days <= 16) { for (let d = d0; d <= d1; d = addDays(d, 1)) out.push({ ms: dayStartMs(d), l: fmtDate(d, 'short') }); }
    else if (days <= 130) { for (let d = weekStart(d0); d <= d1; d = addDays(d, 7)) if (dayStartMs(d) >= a) out.push({ ms: dayStartMs(d), l: fmtDate(d, 'short') }); }
    else {
      let y = +d0.slice(0, 4), m = +d0.slice(5, 7); const step = days > 500 ? 2 : 1;
      for (let guard = 0; guard < 60; guard++) {
        const d = y + '-' + String(m).padStart(2, '0') + '-01', ms = dayStartMs(d);
        if (ms > b) break; if (ms >= a) out.push({ ms, l: m === 1 || !out.length ? (LANG === 'en' ? MONTHS_EN[m - 1] + ' ' + y : y + '.' + String(m).padStart(2, '0')) : (LANG === 'en' ? MONTHS_EN[m - 1] : String(m).padStart(2, '0') + '-р сар') });
        m += step; if (m > 12) { m -= 12; y++; }
      }
    }
    return out;
  }
  // Температурын явц: олон шугам, зөвшөөрөгдөх зурвас, хязгаараас гарсан цэг
  function trendChart(o) {
    const W = o.W, exp = !!o.exp, series = o.series.filter((s) => s.pts.length);
    const legRows = exp ? Math.ceil(series.length / Math.max(1, Math.floor((W - 60) / 170))) : 0;
    const m = { l: 44, r: 14, t: exp ? 40 : 12, b: 28 + legRows * 20 }, H = o.H, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const a = o.x0, b = o.x1;
    let vmin = Math.min(LIM.lo, ...series.flatMap((s) => s.pts.map((p) => p[1]))), vmax = Math.max(LIM.hi, ...series.flatMap((s) => s.pts.map((p) => p[1])));
    const ny = nice(vmin - 1, vmax + 1, 6), y = (v) => m.t + ph - (v - ny.lo) / (ny.hi - ny.lo) * ph, x = (ms) => m.l + (ms - a) / Math.max(1, b - a) * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.trend') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 22, o.title || t('c.trend'), { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); if (o.sub) tx(svg, W - m.r, 22, o.sub, { 'text-anchor': 'end' }); }
    S('rect', { x: m.l, y: y(LIM.hi), width: pw, height: Math.max(0, y(LIM.lo) - y(LIM.hi)), fill: BAND }, svg);
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#9aa4ad' : '#e7e7e7', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    tx(svg, 11, m.t + ph / 2, '°C', { 'text-anchor': 'middle', 'font-size': 10.5, transform: `rotate(-90 11 ${m.t + ph / 2})` });
    [LIM.lo, LIM.hi].forEach((v) => S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: '#7cc08a', 'stroke-dasharray': '4 3', 'shape-rendering': 'crispEdges' }, svg));
    let lastLx = -1e9;
    xTicks(a, b).forEach((tk) => { const xx = x(tk.ms); S('line', { x1: xx, x2: xx, y1: m.t + ph, y2: m.t + ph + 4, stroke: '#c2c2c2' }, svg); if (xx - lastLx > 52) { tx(svg, xx, m.t + ph + 17, tk.l, { 'text-anchor': 'middle' }); lastLx = xx; } });
    S('line', { x1: m.l, x2: W - m.r, y1: m.t + ph, y2: m.t + ph, stroke: '#c2c2c2' }, svg);
    const g = S('g', { 'clip-path': null }, svg);
    series.forEach((s) => {
      let d = '', prev = null;
      s.pts.forEach((p) => { const xx = x(p[0]), yy = y(p[1]); d += (prev == null || p[0] - prev > (o.gapDays || CONFIG.gapBreakDays) * DAY ? 'M' : 'L') + xx.toFixed(1) + ',' + yy.toFixed(1); prev = p[0]; });
      S('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.dash ? 1.5 : 2, 'stroke-dasharray': s.dash ? '5 4' : null, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: s.dash ? 0.85 : 1 }, g);
      const few = s.pts.length <= (o.dotsMax || 45);
      s.pts.forEach((p) => {
        const st = s.k === OUT.k ? 'ref' : status(s.k, p[1]);
        if (st !== 'ok' && st !== 'ref') S('circle', { cx: x(p[0]), cy: y(p[1]), r: 3.6, fill: ST_COLOR[st], stroke: '#fff', 'stroke-width': 1.2 }, g);
        else if (few || o.dots) S('circle', { cx: x(p[0]), cy: y(p[1]), r: o.dots ? 3.2 : 2.4, fill: s.color, stroke: '#fff', 'stroke-width': 1 }, g);
      });
    });
    if (exp && series.length) {
      const per = Math.max(1, Math.floor((W - 60) / 170)); let i = 0;
      series.forEach((s) => { const lx = m.l + (i % per) * 170, ly = H - 8 - (legRows - 1 - Math.floor(i / per)) * 20; S('line', { x1: lx, x2: lx + 18, y1: ly - 4, y2: ly - 4, stroke: s.color, 'stroke-width': 3, 'stroke-dasharray': s.dash ? '5 3' : null }, svg); tx(svg, lx + 24, ly, s.label, { fill: '#191919' }); i++; });
    }
    svg.__scale = { x, y, m, pw, ph, a, b };
    return svg;
  }
  // Байршил бүрийн хүрээ: доод–дээд мөр, дундаж цэг, сүүлийн утга
  function rangeChart(stats, o) {
    o = o || {}; const W = o.W, exp = !!o.exp, rowH = 30, lw = Math.min(170, W * 0.24), rw = 190;
    const m = { t: exp ? 46 : 24, b: 26 }, H = m.t + stats.length * rowH + m.b, pw = W - lw - rw - 10;
    const lo = Math.min(LIM.lo, ...stats.map((s) => s.min)), hi = Math.max(LIM.hi, ...stats.map((s) => s.max));
    const ny = nice(lo - 1, hi + 1, 8), x = (v) => lw + (v - ny.lo) / (ny.hi - ny.lo) * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('c.range') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 22, o.title || t('c.range'), { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); }
    S('rect', { x: x(LIM.lo), y: m.t - 6, width: x(LIM.hi) - x(LIM.lo), height: stats.length * rowH + 6, fill: BAND }, svg);
    ny.ticks.forEach((v) => { S('line', { x1: x(v), x2: x(v), y1: m.t - 6, y2: m.t + stats.length * rowH, stroke: v === 0 ? '#9aa4ad' : '#e7e7e7', 'shape-rendering': 'crispEdges' }, svg); tx(svg, x(v), H - 8, fmtI(v), { 'text-anchor': 'middle' }); });
    tx(svg, lw + pw + 8, H - 8, '°C');
    tx(svg, lw + pw + 14, m.t - 10, t('col.min') + ' / ' + t('col.avg') + ' / ' + t('col.max'), { 'font-size': 10 });
    stats.forEach((s, i) => {
      const yy = m.t + i * rowH + rowH / 2 - 3, g = S('g', { tabindex: exp ? null : 0 }, svg);
      S('rect', { x: lw - 16, y: yy - 4.5, width: 9, height: 9, rx: 2, fill: locColor(s.k) }, g);
      tx(g, lw - 22, yy + 4, locLbl(s.k), { 'text-anchor': 'end', fill: '#191919', 'font-size': 12 });
      S('line', { x1: x(s.min), x2: x(s.max), y1: yy, y2: yy, stroke: locColor(s.k), 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.9 }, g);
      S('circle', { cx: x(s.avg), cy: yy, r: 5, fill: '#fff', stroke: '#191919', 'stroke-width': 1.6 }, g);
      if (s.out) tx(g, W - 6, yy + 4, '! ' + fmtI(s.out), { 'text-anchor': 'end', fill: ST_COLOR.high, 'font-weight': 700, 'font-size': 11.5 });
      tx(g, lw + pw + 14, yy + 4, fmtT(s.min) + ' / ' + fmtT1(s.avg) + ' / ' + fmtT(s.max), { fill: '#191919', 'font-size': 12, style: 'font-variant-numeric:tabular-nums' });
      if (!exp) bindTip(g, (T) => { tipHead(T, locLbl(s.k)); tipRow(T, null, fmtI(s.n), t('c.n')); tipRow(T, null, fmtT(s.min) + ' … ' + fmtT(s.max) + ' °C', t('col.min') + ' … ' + t('col.max')); tipRow(T, null, fmtT1(s.avg) + ' °C', t('col.avg')); if (s.k !== OUT.k) tipRow(T, s.out ? ST_COLOR.high : ST_COLOR.ok, fmtI(s.out), t('col.out')); });
    });
    return svg;
  }
  // Хяналтын хуанли (долоо хоног × өдөр)
  const CAL_C = ['#eef1f4', '#b7d4f5', '#7fb3ec', '#257de0'];
  function calendarChart(from, to, dm, o) {
    o = o || {}; const W = o.W, exp = !!o.exp;
    const w0 = weekStart(from), weeks = Math.max(1, Math.ceil((dayDiff(w0, to) + 1) / 7));
    const lw = 28, top = exp ? 52 : 22, cs = Math.max(6, Math.min(16, Math.floor((W - lw - 10) / weeks) - 2)), gap = 2;
    const H = top + 7 * (cs + gap) + 30;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('c.cal') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 22, o.title || t('c.cal'), { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); }
    const wd = t('wd'); [1, 3, 5].forEach((i) => tx(svg, lw - 6, top + (i === 0 ? 6 : i - 1) * (cs + gap) + cs - 2, wd[i], { 'text-anchor': 'end', 'font-size': 9.5 }));
    let lastM = '', lastX = -1e9;
    for (let w = 0; w < weeks; w++) {
      const ws = addDays(w0, w * 7), xw = lw + w * (cs + gap), mo = (ws < from ? from : ws).slice(0, 7);
      if (mo !== lastM && xw - lastX > 26) { lastM = mo; lastX = xw; tx(svg, xw, top - 6, LANG === 'en' ? MONTHS_EN[+mo.slice(5, 7) - 1] : mo.slice(5, 7) + '-р', { 'font-size': 9.5 }); }
      for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i); if (d < from || d > to) continue;
        const o2 = dm.get(d), n = o2 ? o2.n : 0, xx = xw, yy = top + i * (cs + gap);
        const c = S('rect', { x: xx, y: yy, width: cs, height: cs, rx: 2, fill: CAL_C[Math.min(3, n)], stroke: o2 && o2.out ? ST_COLOR.high : null, 'stroke-width': o2 && o2.out ? 1.6 : null }, svg);
        if (!exp) bindTip(c, (T) => { tipHead(T, fmtDate(d) + ' · ' + wd[weekday(d)]); tipRow(T, CAL_C[Math.min(3, n)], fmtI(n), n ? t('c.n') : t('c.noCheck')); if (o2 && o2.out) tipRow(T, ST_COLOR.high, fmtI(o2.out), t('k.out')); if (o2) { const p = [...new Set(o2.recs.map((r) => r.person).filter(Boolean))]; if (p.length) { tipSep(T); el('div', null, T, p.join(', ')); } } });
      }
    }
    const ly = H - 10; let lx = lw;
    ['0', '1', '2', '3+'].forEach((s, i) => { S('rect', { x: lx, y: ly - 9, width: 10, height: 10, rx: 2, fill: CAL_C[i] }, svg); tx(svg, lx + 14, ly, s, { 'font-size': 10 }); lx += 36; });
    S('rect', { x: lx + 6, y: ly - 9, width: 10, height: 10, rx: 2, fill: '#fff', stroke: ST_COLOR.high, 'stroke-width': 1.6 }, svg); tx(svg, lx + 20, ly, t('k.out'), { 'font-size': 10 });
    return svg;
  }
  // Тархалт (2 °C-ийн алхамтай баганууд, хязгаараар өнгөлсөн)
  function histChart(k, rs, W) {
    const H = 210, m = { l: 34, r: 8, t: 14, b: 26 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const vs = rs.map((x) => x.v), lo = Math.floor(Math.min(...vs)), hi = Math.ceil(Math.max(...vs));
    const step = hi - lo > 30 ? 4 : hi - lo > 12 ? 2 : 1, b0 = Math.floor(lo / step) * step, nb = Math.max(1, Math.ceil((hi - b0 + 1e-9) / step) + (hi % step === 0 ? 1 : 0));
    const bins = Array.from({ length: nb }, (_, i) => ({ a: b0 + i * step, n: 0 }));
    vs.forEach((v) => { const i = Math.min(nb - 1, Math.floor((v - b0) / step)); bins[i].n++; });
    const mx = Math.max(1, ...bins.map((b) => b.n)), band = pw / nb, bw = Math.max(2, band - 3);
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('c.hist') });
    S('line', { x1: m.l, x2: W - m.r, y1: m.t + ph, y2: m.t + ph, stroke: '#c2c2c2' }, svg);
    bins.forEach((bn, i) => {
      const h = bn.n / mx * ph, xx = m.l + i * band + 1.5, st = status(k, bn.a + step / 2), col = k === OUT.k ? OUT.c : ST_COLOR[st];
      if (bn.n) S('path', { d: colPath(xx, m.t + ph - h, bw, Math.max(0.5, h), 3), fill: col }, svg);
      if (bn.n && band > 18) tx(svg, xx + bw / 2, m.t + ph - h - 3, fmtI(bn.n), { 'text-anchor': 'middle', 'font-size': 10, fill: '#191919' });
      if (i % Math.ceil(nb / 12) === 0) tx(svg, m.l + i * band, H - 9, fmtI(bn.a), { 'text-anchor': 'middle', 'font-size': 10.5 });
      const hit = S('rect', { x: m.l + i * band, y: m.t, width: band, height: ph, fill: 'transparent' }, svg);
      bindTip(hit, (T) => { tipHead(T, fmtI(bn.a) + ' … ' + fmtI(bn.a + step) + ' °C'); tipRow(T, col, fmtI(bn.n), t('c.n') + ' · ' + pct(bn.n, rs.length)); });
    });
    tx(svg, W - m.r, H - 9, '°C', { 'text-anchor': 'end', 'font-size': 10 });
    return svg;
  }
  function sparkline(k, rs, W, H) {
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true', class: 'spark' });
    if (rs.length < 2) return svg;
    const vs = rs.map((x) => x.v), lo = Math.min(LIM.lo, ...vs) - 1, hi = Math.max(LIM.hi, ...vs) + 1;
    const a = rs[0].r.ms, b = rs[rs.length - 1].r.ms, x = (ms) => 2 + (ms - a) / Math.max(1, b - a) * (W - 4), y = (v) => 2 + (hi - v) / (hi - lo) * (H - 4);
    if (k !== OUT.k) S('rect', { x: 0, y: y(LIM.hi), width: W, height: y(LIM.lo) - y(LIM.hi), fill: BAND }, svg);
    S('path', { d: rs.map((p, i) => (i ? 'L' : 'M') + x(p.r.ms).toFixed(1) + ',' + y(p.v).toFixed(1)).join(''), fill: 'none', stroke: locColor(k), 'stroke-width': 1.6, 'stroke-dasharray': k === OUT.k ? '4 3' : null }, svg);
    rs.forEach((p) => { const st = status(k, p.v); if (st !== 'ok' && st !== 'ref') S('circle', { cx: x(p.r.ms), cy: y(p.v), r: 2.2, fill: ST_COLOR[st] }, svg); });
    const l = rs[rs.length - 1]; S('circle', { cx: x(l.r.ms), cy: y(l.v), r: 3, fill: locColor(k), stroke: '#fff', 'stroke-width': 1 }, svg);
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
  const roomReads = (rs) => rs.filter((x) => x.k !== OUT.k);
  function stChip(box, k, v, big) {
    const s = status(k, v), c = el('span', { class: 'stc ' + s + (big ? ' big' : ''), title: stLbl(s) }, box, fmtT(v) + (big ? '' : ' °'));
    return c;
  }
  function renderOverview() {
    const box = $('kpis'); box.innerHTML = '';
    const lr = RECS[RECS.length - 1];
    const stale = lr && (Date.now() - lr.ms) > 36 * 3600e3;
    kpi(box, t('k.last'), lr ? fmtDateAuto(lr.date) : '–', lr ? lr.iso.slice(11, 16) : '', lr ? [ago(lr.ms), lr.person || ''] : [], stale ? 'warn' : null);
    const total = dayDiff(F.from, F.to) + 1, dm = dayMap(FREC, FREAD), checked = [...dm.keys()].filter((d) => d >= F.from && d <= F.to).length;
    kpi(box, t('k.days'), fmtI(checked), '', [t('k.daysSub', fmtI(total), fmtI(total - checked))], total - checked > 2 ? 'warn' : null);
    // Бүх тоо сонгосон хугацаа (шүүлтүүр)-ны дотор тооцогдоно
    const rr = roomReads(FREAD), out = rr.filter(isOut);
    const nCool = rr.filter((x) => isCool(x.k)).length;
    kpi(box, t('k.recs'), fmtI(FREC.length), '', [t('k.recsSub2', fmtI(FREAD.length), fmtI(rr.length - nCool), fmtI(nCool), fmtI(FREAD.length - rr.length))]);
    const oc = { freeze: 0, low: 0, high: 0 }; out.forEach((x) => { oc[status(x.k, x.v)]++; });
    const lastOut = out.length ? out.reduce((m, x) => x.r.ms > m.r.ms ? x : m, out[0]) : null;
    kpi(box, t('k.out'), fmtI(out.length), '', out.length
      ? [['freeze', 'low', 'high'].filter((s) => oc[s]).map((s) => stLbl(s) + ' ' + fmtI(oc[s])).join(' · '), t('k.outSub', pct(out.length, rr.length), fmtDateAuto(lastOut.r.date))]
      : [t('k.outNone')], out.length ? 'bad' : 'good');
    const ans = FREC.filter((r) => r.good), no = ans.filter((r) => r.good !== 'Yes');
    const lastNo = no.length ? no[no.length - 1] : null;
    kpi(box, t('k.cond'), pctF(ans.length - no.length, ans.length), '', [no.length ? t('k.condSub2', fmtI(ans.length), fmtI(no.length), fmtDateAuto(lastNo.date)) : t('k.condAll', fmtI(ans.length))], !no.length ? 'good' : (ans.length - no.length) / ans.length >= 0.95 ? 'warn' : 'bad');
    const air = FREAD.filter((x) => x.k === OUT.k);
    if (air.length) { const la = air[air.length - 1]; kpi(box, t('k.air'), fmtT(la.v), '°C', [t('k.airLast', fmtDateAuto(la.r.date) + ' ' + la.r.iso.slice(11, 16)), t('k.airSub', fmtT(Math.min(...air.map((x) => x.v))), fmtT(Math.max(...air.map((x) => x.v))))]); }
    renderLocCards(); renderTrend($('trendChart'), $('trendLegend'), FREAD.filter((x) => !isCool(x.k)), true);
    const st = allStats(FREAD);
    const rc = $('rangeChart'); rc.innerHTML = ''; if (st.length) rc.appendChild(rangeChart(st, { W: Math.max(360, rc.clientWidth || 600) })); else el('div', { class: 'empty' }, rc, t('noData'));
    const cc = $('calChart'); cc.innerHTML = ''; $('calSub').textContent = t('c.calSub');
    cc.appendChild(calendarChart(F.from, F.to, dm, { W: Math.max(300, cc.clientWidth || 500) }));
    renderCoolers();
  }
  function renderLocCards() {
    const host = $('locCards'); host.innerHTML = '';
    const m = byKey(FREAD), all = byKey(READ.filter((x) => !F.exLoc.has(locKey(x.k))));
    const keys = orderKeys(m.keys()).filter((k) => !isCool(k));
    if (!keys.length) { el('div', { class: 'empty' }, host, t('noData')); return; }
    keys.forEach((k) => {
      const rs = m.get(k), s = statsOf(k, rs), lastAll = all.get(k)[all.get(k).length - 1], l = s.last;
      const c = el('button', { type: 'button', class: 'lcard' + (k === OUT.k ? ' ref' : ''), style: '--c:' + locColor(k) }, host);
      const hd = el('div', { class: 'lh' }, c); el('span', { class: 'ln' }, hd, locLbl(k));
      if (k !== OUT.k) { const st = status(k, l.v); el('span', { class: 'stl ' + st }, hd, stLbl(st)); } else el('span', { class: 'stl ref' }, hd, t('l.ref'));
      const v = el('div', { class: 'lv' }, c, fmtT(l.v)); el('small', null, v, '°C');
      el('div', { class: 'la' }, c, t('card.last', fmtDateAuto(l.r.date) + ' ' + l.r.iso.slice(11, 16)) + (lastAll !== l ? '' : ' · ' + ago(l.r.ms)));
      c.appendChild(sparkline(k, rs.slice(-80), 240, 46));
      el('div', { class: 'ls' }, c, t('card.stats', fmtT(s.min), fmtT1(s.avg), fmtT(s.max)) + ' °C · ' + fmtI(s.n) + ' ' + t('c.n'));
      if (k !== OUT.k) el('div', { class: 'lo ' + (s.out ? 'bad' : 'good') }, c, s.out ? t('card.out', fmtI(s.out) + ' (' + pct(s.out, s.n) + ')') : t('card.ok'));
      c.addEventListener('click', () => { SELLOC = k; setTab('loc'); });
    });
  }
  function renderCoolers() {
    const card = $('coolCard'), wrap = $('coolTbl'); wrap.innerHTML = '';
    const m = byKey(FREAD.filter((x) => isCool(x.k))), keys = orderKeys(m.keys());
    card.hidden = !keys.length; if (!keys.length) return;
    $('coolSub').textContent = '· ' + fmtI(keys.length);
    const tb = el('table', { class: 'tbl ctbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.cooler'], ['col.last', 1], ['col.lastAt'], ['col.n', 1], ['col.min', 1], ['col.avg', 1], ['col.max', 1], ['col.out', 1]].forEach(([k, n]) => el('th', { class: n ? 'num' : null, scope: 'col' }, thr, t(k)));
    const body = el('tbody', null, tb);
    keys.forEach((k) => {
      const s = statsOf(k, m.get(k)), tr = el('tr', { tabindex: 0 }, body);
      el('td', { class: 'hole' }, tr, locLbl(k));
      const tl = el('td', { class: 'num' }, tr); stChip(tl, k, s.last.v);
      el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(s.last.r.date) + ' ' + s.last.r.iso.slice(11, 16));
      el('td', { class: 'num' }, tr, fmtI(s.n)); el('td', { class: 'num' }, tr, fmtT(s.min)); el('td', { class: 'num' }, tr, fmtT1(s.avg)); el('td', { class: 'num' }, tr, fmtT(s.max));
      el('td', { class: 'num', style: s.out ? 'color:#b3261e;font-weight:700' : null }, tr, s.out ? fmtI(s.out) : '–');
      const go = () => { SELLOC = k; setTab('loc'); }; tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
  }
  // Явцын график + тайлбар (дарж нууна) + хөндлөн шугамтай тайлбар цонх
  function renderTrend(host, legHost, reads, toggles) {
    host.innerHTML = ''; if (legHost) legHost.innerHTML = '';
    const m = byKey(reads), keys = orderKeys(m.keys());
    if (!keys.length) { el('div', { class: 'empty' }, host, t('noData')); return; }
    if (legHost) keys.forEach((k) => {
      const b = el('button', { type: 'button', class: 'lg' + (SER_OFF.has(k) && toggles ? ' off' : ''), 'aria-pressed': String(!(SER_OFF.has(k) && toggles)), title: toggles ? t('c.legendToggle') : null }, legHost);
      el('i', { class: k === OUT.k ? 'dash' : null, style: 'background:' + locColor(k) }, b); b.appendChild(document.createTextNode(locLbl(k)));
      if (toggles) b.addEventListener('click', () => { if (SER_OFF.has(k)) SER_OFF.delete(k); else SER_OFF.add(k); renderTrend(host, legHost, reads, toggles); });
    });
    const shown = keys.filter((k) => !(toggles && SER_OFF.has(k)));
    const W = Math.max(360, host.clientWidth || 800), H = W < 600 ? 260 : 340;
    const svg = trendChart({ W, H, x0: dayStartMs(F.from), x1: dayStartMs(addDays(F.to, 1)), series: shown.map((k) => ({ k, label: locLbl(k), color: locColor(k), dash: k === OUT.k, pts: m.get(k).map((x) => [x.r.ms, x.v]) })) });
    host.appendChild(svg);
    const sc = svg.__scale, set = new Set(shown);
    const recs = [...new Set(reads.filter((x) => set.has(x.k)).map((x) => x.r))].sort((a, b) => a.ms - b.ms);
    if (!recs.length) return;
    const cross = S('line', { y1: sc.m.t, y2: sc.m.t + sc.ph, stroke: '#0c2839', 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' }, svg);
    const dots = S('g', null, svg);
    const ov = S('rect', { x: sc.m.l, y: sc.m.t, width: sc.pw, height: sc.ph, fill: 'transparent', style: 'cursor:crosshair' }, svg);
    const at = (e) => {
      const bb = svg.getBoundingClientRect(), xx = (e.clientX - bb.left) * (W / bb.width), ms = sc.a + (xx - sc.m.l) / sc.pw * (sc.b - sc.a);
      let lo = 0, hi = recs.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (recs[mid].ms < ms) lo = mid; else hi = mid; }
      return Math.abs(recs[lo].ms - ms) <= Math.abs(recs[hi].ms - ms) ? recs[lo] : recs[hi];
    };
    ov.addEventListener('pointermove', (e) => {
      const r = at(e), xx = sc.x(r.ms); cross.setAttribute('x1', xx); cross.setAttribute('x2', xx); cross.setAttribute('visibility', 'visible');
      dots.innerHTML = ''; const rs = r.reads.filter((x) => set.has(x.k));
      rs.forEach((x) => S('circle', { cx: xx, cy: sc.y(x.v), r: 4.5, fill: locColor(x.k), stroke: '#fff', 'stroke-width': 1.5 }, dots));
      tipShow(e.clientX, e.clientY, (T) => {
        tipHead(T, fmtDate(r.date) + ' ' + r.iso.slice(11, 16) + (r.person ? ' · ' + r.person : ''));
        orderKeys(rs.map((x) => x.k)).forEach((k) => { const x = rs.find((q) => q.k === k), s = status(k, x.v); tipRow(T, locColor(k), fmtT(x.v) + ' °C', locLbl(k) + (s !== 'ok' && s !== 'ref' ? ' · ' + stLbl(s) : '')); });
      });
    });
    ov.addEventListener('pointerleave', () => { cross.setAttribute('visibility', 'hidden'); dots.innerHTML = ''; tipHide(); });
  }

  /* ---------------- 2. Байршлаар ---------------- */
  function renderLoc() {
    const mAll = byKey(READ), mF = byKey(FREAD);
    const keys = orderKeys(mAll.keys()).filter((k) => !F.exLoc.has(locKey(k)));
    [...LOCSEL].forEach((q) => { if (!keys.includes(q) || !mF.get(q)) LOCSEL.delete(q); });
    if (SELLOC && !LOCSEL.size && keys.includes(SELLOC) && mF.get(SELLOC)) LOCSEL.add(SELLOC);
    if (!LOCSEL.size) { const d = keys.find((q) => mF.get(q) && !isCool(q)) || keys.find((q) => mF.get(q)) || keys[0]; if (d) LOCSEL.add(d); }
    const sel = orderKeys(LOCSEL); SELLOC = sel[0] || null;
    const rooms = keys.filter((q) => LOCS.some((l) => l.k === q) && mF.get(q));
    const chips = $('locChips'); chips.innerHTML = '';
    const bar = el('div', { class: 'lochint' }, chips); el('span', null, bar, t('loc.hint'));
    const lk = (txt, fn) => { const b = el('button', { type: 'button', class: 'linkbtn' }, bar, txt); b.addEventListener('click', fn); };
    if (rooms.length > 1) lk(t('loc.allRooms'), () => { LOCSEL.clear(); rooms.forEach((q) => LOCSEL.add(q)); renderLoc(); });
    if (sel.length > 1) lk(t('loc.only'), () => { const f = sel[0]; LOCSEL.clear(); LOCSEL.add(f); renderLoc(); });
    const grp = (lbl, ks) => {
      ks = ks.filter((q) => mF.get(q)); if (!ks.length) return;
      const g = el('div', { class: 'cgrp' }, chips); el('span', { class: 'cgl' }, g, lbl);
      ks.forEach((q) => { const on = LOCSEL.has(q); const b = el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on) }, g); el('i', { style: 'background:' + locColor(q) }, b); b.appendChild(document.createTextNode(locLbl(q))); el('small', null, b, fmtI(mF.get(q).length));
        b.addEventListener('click', () => { if (LOCSEL.has(q)) { if (LOCSEL.size > 1) LOCSEL.delete(q); } else LOCSEL.add(q); renderLoc(); }); });
    };
    grp(t('l.rooms'), keys.filter((q) => LOCS.some((l) => l.k === q))); grp(t('l.ref'), keys.filter((q) => q === OUT.k)); grp(t('l.coolers'), keys.filter(isCool));
    const multi = sel.length > 1;
    ['locDetail', 'locListCard', 'locKpis'].forEach((id) => { $(id).style.display = multi ? 'none' : ''; }); $('locCmp').hidden = !multi;
    if (multi) { renderLocCmp(sel, mF); return; }
    const k = SELLOC, rs = mF.get(k) || [];
    $('locTitle').textContent = k ? locLbl(k) : t('loc.pick');
    const body = $('locBody'); body.hidden = !rs.length;
    if (!rs.length) { $('locMeta').textContent = t('noData'); return; }
    const s = statsOf(k, rs);
    $('locMeta').textContent = t('loc.stats', fmtI(s.n), fmtDate(rs[0].r.date), fmtDate(s.last.r.date)) + (k !== OUT.k ? ' · ' + t('loc.inPct', pct(s.n - s.out, s.n)) : '');
    const kb = $('locKpis'); kb.innerHTML = '';
    kpi(kb, t('col.last'), fmtT(s.last.v), '°C', [fmtDateAuto(s.last.r.date) + ' ' + s.last.r.iso.slice(11, 16)], k !== OUT.k && status(k, s.last.v) !== 'ok' ? 'bad' : null);
    kpi(kb, t('col.min'), fmtT(s.min), '°C', [fmtDateAuto(rs.find((x) => x.v === s.min).r.date)]);
    kpi(kb, t('col.avg'), fmtT1(s.avg), '°C', [fmtI(s.n) + ' ' + t('c.n')]);
    kpi(kb, t('col.max'), fmtT(s.max), '°C', [fmtDateAuto(rs.find((x) => x.v === s.max).r.date)]);
    if (k !== OUT.k) kpi(kb, t('k.out'), fmtI(s.out), '', [s.out ? [s.freeze && stLbl('freeze') + ' ' + s.freeze, s.low && stLbl('low') + ' ' + s.low, s.high && stLbl('high') + ' ' + s.high].filter(Boolean).join(' · ') : t('card.ok')], s.out ? 'bad' : 'good');
    $('airTgl').hidden = k === OUT.k; $('airChk').checked = SHOW_AIR;
    const reads = rs.concat(k !== OUT.k && SHOW_AIR ? (mF.get(OUT.k) || []) : []);
    renderTrend($('locChart'), $('locLegend'), reads, false);
    const hh = $('locHist'); hh.innerHTML = ''; hh.appendChild(histChart(k, rs, Math.max(280, hh.clientWidth || 420)));
    // Сар бүрээр
    const mw = $('locMonth'); mw.innerHTML = '';
    const ms = monthStats(rs).reverse();
    const tb = el('table', { class: 'tbl' }, mw), thr = el('tr', null, el('thead', null, tb));
    [['col.month'], ['col.n', 1], ['col.min', 1], ['col.avg', 1], ['col.max', 1], ['col.out', 1], ['col.inPct', 1]].forEach(([q, n]) => el('th', { class: n ? 'num' : null, scope: 'col' }, thr, t(q)));
    const tbd = el('tbody', null, tb);
    ms.forEach((o) => { const tr = el('tr', null, tbd); el('td', null, tr, fmtMonth(o.ym)); el('td', { class: 'num' }, tr, fmtI(o.n)); el('td', { class: 'num' }, tr, fmtT(o.min)); el('td', { class: 'num' }, tr, fmtT1(o.avg)); el('td', { class: 'num' }, tr, fmtT(o.max)); el('td', { class: 'num', style: o.out ? 'color:#b3261e;font-weight:700' : null }, tr, k === OUT.k ? '–' : (o.out ? fmtI(o.out) : '–')); el('td', { class: 'num' }, tr, k === OUT.k ? '–' : pct(o.n - o.out, o.n)); });
    // Хэмжилтийн жагсаалт
    const lw = $('locList2'); lw.innerHTML = ''; $('locListSub').textContent = '· ' + fmtI(rs.length);
    const t2 = el('table', { class: 'tbl' }, lw), th2 = el('tr', null, el('thead', null, t2));
    [['col.date'], ['col.time'], ['col.val', 1], ['col.status'], ['col.air', 1], ['col.who'], ['col.note'], ['col.edit']].forEach(([q, n]) => el('th', { class: ((n ? 'num' : '') + (q === 'col.edit' ? ' adm' : '')).trim() || null, scope: 'col' }, th2, t(q)));
    const b2 = el('tbody', null, t2);
    rs.slice().reverse().slice(0, 1000).forEach((x) => {
      const tr = el('tr', null, b2), st = status(k, x.v);
      el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(x.r.date)); el('td', null, tr, x.r.iso.slice(11, 16));
      const tv = el('td', { class: 'num' }, tr); stChip(tv, k, x.v);
      el('td', { class: st === 'ok' || st === 'ref' ? null : 'stt ' + st }, tr, st === 'ref' ? '–' : stLbl(st));
      el('td', { class: 'num' }, tr, x.r.vals[OUT.k] != null && k !== OUT.k ? fmtT(x.r.vals[OUT.k]) : '–');
      el('td', null, tr, x.r.person || '–'); el('td', { class: 'notecell' }, tr, x.r.note || '');
      const te = el('td', { class: 'adm' }, tr); el('a', { href: editUrl(x.r), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
    });
  }
  // Олон байршлыг нэг график дээр давхарлаж харьцуулах
  function renderLocCmp(sel, mF) {
    const all = sel.flatMap((q) => mF.get(q) || []);
    $('locTitle').textContent = t('loc.cmp', sel.length);
    $('locBody').hidden = !all.length;
    if (!all.length) { $('locMeta').textContent = t('noData'); return; }
    $('locMeta').textContent = t('loc.cmpMeta', fmtDate(F.from), fmtDate(F.to), fmtI(all.length));
    const hasOut = sel.includes(OUT.k);
    $('airTgl').hidden = hasOut; $('airChk').checked = SHOW_AIR;
    const cw = $('locCmp'); cw.innerHTML = '';
    const tb = el('table', { class: 'tbl cmpt' }, cw), thr = el('tr', null, el('thead', null, tb));
    [['col.loc'], ['col.last', 1], ['col.min', 1], ['col.avg', 1], ['col.max', 1], ['col.out', 1], ['col.inPct', 1], ['col.n', 1], ['']].forEach(([q, n]) => el('th', { class: n ? 'num' : null, scope: 'col' }, thr, q ? t(q) : ''));
    const tbd = el('tbody', null, tb);
    sel.forEach((q) => {
      const rs = mF.get(q) || []; if (!rs.length) return;
      const s = statsOf(q, rs), ref = q === OUT.k, tr = el('tr', null, tbd);
      const tn = el('td', null, tr); el('i', { class: 'cdot' + (ref ? ' dash' : ''), style: 'background:' + locColor(q) }, tn); tn.appendChild(document.createTextNode(locLbl(q)));
      const tl = el('td', { class: 'num' }, tr); stChip(tl, q, s.last.v); el('span', { class: 'sub' }, tl, ' ' + fmtDateAuto(s.last.r.date));
      el('td', { class: 'num' }, tr, fmtT(s.min)); el('td', { class: 'num' }, tr, fmtT1(s.avg)); el('td', { class: 'num' }, tr, fmtT(s.max));
      el('td', { class: 'num', style: !ref && s.out ? 'color:#b3261e;font-weight:700' : null }, tr, ref ? '–' : (s.out ? fmtI(s.out) : '–'));
      el('td', { class: 'num' }, tr, ref ? '–' : pct(s.n - s.out, s.n)); el('td', { class: 'num' }, tr, fmtI(s.n));
      const to = el('td', { class: 'num' }, tr); const ob = el('button', { type: 'button', class: 'linkbtn' }, to, t('loc.open') + ' →'); ob.addEventListener('click', () => { LOCSEL.clear(); LOCSEL.add(q); renderLoc(); });
    });
    const reads = all.concat(!hasOut && SHOW_AIR ? (mF.get(OUT.k) || []) : []);
    renderTrend($('locChart'), $('locLegend'), reads, true);
  }
  const editUrl = (r) => `https://survey123.arcgis.com/share/${CONFIG.formItemId}?mode=edit&objectId=${r.oid}`;

  /* ---------------- Зураг ---------------- */
  function blobUrl(url) {
    if (BLOBS.has(url)) return BLOBS.get(url);
    const pr = API.blob(url).then((b) => { if (b && b.type && !/^image\//i.test(b.type)) throw new Error('not image'); return URL.createObjectURL(b); });
    pr.catch(() => BLOBS.delete(url)); BLOBS.set(url, pr); return pr;
  }
  const thumbUrl = (p, w) => p.url + (p.url.includes('?') ? '&' : '?') + 'w=' + (w || 320);
  const bigUrl = (p) => blobUrl(thumbUrl(p, 1280)).catch(() => blobUrl(p.url));
  const WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1101px)') : { matches: true };
  let SEL = null, PVI = 0, CUR = null, lazyObs = null;
  function lazyImg(box, p, w) {
    const ph = el('div', { class: 'ph-ph' }, box, '…');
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
    $('photoTtl').textContent = fmtDate(r.date) + ' ' + r.iso.slice(11, 16) + ' · ' + phLbl(it.p);
    $('photoCount').textContent = PV.items.length > 1 ? t('ph.n', PV.i + 1, PV.items.length) : '';
    $('photoNote').textContent = [r.person, valsText(r), r.note].filter(Boolean).join(' · ');
    $('photoPrev').disabled = PV.i <= 0; $('photoNext').disabled = PV.i >= PV.items.length - 1;
    const box = $('photoBox'); box.innerHTML = ''; const ph = el('div', { class: 'ph-ph' }, box, t('ph.loading'));
    const open = $('photoOpen'); open.removeAttribute('href');
    blobUrl(it.p.url).then((u) => { if (PV.items[PV.i] !== it) return; ph.remove(); el('img', { alt: phLbl(it.p), src: u }, box); open.href = u; open.setAttribute('download', it.p.name || ('monitoring_' + r.date + '.jpg')); }).catch(() => { ph.textContent = t('ph.err'); });
    if (PV.items[PV.i + 1]) blobUrl(PV.items[PV.i + 1].p.url).catch(() => {});
  }
  const valsText = (r) => orderKeys(r.reads.map((x) => x.k)).map((k) => locShort(k) + ' ' + fmtT(r.reads.find((x) => x.k === k).v) + '°').join(', ');

  /* ---------------- 3. Хэмжилтүүд ---------------- */
  function recRows() {
    const q = SS.q.trim().toLowerCase(), toks = q ? q.split(/\s+/) : [];
    let rows = FREC.filter((r) => r.reads.some((x) => !F.exLoc.has(locKey(x.k))) || !r.reads.length);
    if (toks.length) rows = rows.filter((r) => { const s = [r.iso.replace('T', ' '), fmtDate(r.date), r.person, r.note, r.coolers.map((c) => 'cooler ' + c.no + ' №' + c.no + ' ' + c.raw).join(' '), valsText(r)].join(' ').toLowerCase(); return toks.every((k) => s.includes(k)); });
    return rows.slice().sort((a, b) => b.ms - a.ms);
  }
  function valChips(td, r, which) {
    const box = el('div', { class: 'vch' }, td);
    orderKeys(r.reads.map((x) => x.k)).filter((k) => which === 'cool' ? isCool(k) : !isCool(k)).filter((k) => !F.exLoc.has(locKey(k))).forEach((k) => {
      const x = r.reads.find((q) => q.k === k), st = status(k, x.v);
      const c = el('span', { class: 'vc ' + st, title: locLbl(k) + ': ' + fmtT(x.v) + ' °C · ' + stLbl(st) }, box);
      el('b', { style: 'border-color:' + locColor(k) }, c, locShort(k)); c.appendChild(document.createTextNode(fmtT(x.v) + '°'));
    });
    if (which === 'cool') r.coolers.filter((c) => c.v == null).forEach((c) => el('span', { class: 'vc u', title: c.raw }, box, (c.no != null ? '№' + c.no : '?') + ' –'));
    return box;
  }
  function renderRecs() {
    const rows = recRows(), issues = issuesByOid();
    $('recSub').textContent = '· ' + t('r.count', fmtI(rows.length));
    const pages = Math.max(1, Math.ceil(rows.length / CONFIG.pageSize)); if (SS.page >= pages) SS.page = pages - 1;
    const slice = rows.slice(SS.page * CONFIG.pageSize, (SS.page + 1) * CONFIG.pageSize);
    CUR = { slice, pages };
    const wrap = $('recTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('pager').innerHTML = ''; $('recPv').innerHTML = ''; CUR = null; return; }
    const wide = WIDE_MQ.matches;
    const tb = el('table', { class: 'tbl stbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    const cols = wide ? ['col.date', 'col.vals', 'col.cooler', 'col.photo'] : ['col.date', 'col.vals', 'col.cooler', 'col.cond', 'col.note', 'col.photo', 'col.edit'];
    cols.forEach((c) => el('th', { scope: 'col', class: c === 'col.edit' ? 'adm' : null }, thr, t(c)));
    const body = el('tbody', null, tb);
    if (!slice.some((r) => r.oid === SEL)) { SEL = slice[0].oid; PVI = 0; }
    slice.forEach((r) => {
      const tr = el('tr', { 'data-oid': r.oid, class: r.oid === SEL ? 'sel' : null }, body);
      const td = el('td', { class: 'id' }, tr); el('span', null, td, fmtDateAuto(r.date)); el('span', { class: 'rno' }, td, ' ' + r.iso.slice(11, 16));
      if (issues.has(r.oid)) el('span', { class: 'flag adm', title: issues.get(r.oid).join(' · ') }, td, '!');
      el('span', { class: 'sub dc' }, td, r.person || '–');
      if (r.good === 'No') el('span', { class: 'sub nophoto' }, td, t('col.cond') + ': ' + t('no'));
      valChips(el('td', null, tr), r, 'room'); valChips(el('td', null, tr), r, 'cool');
      if (!wide) {
        el('td', null, tr, r.good ? (r.good === 'Yes' ? t('yes') : t('no')) : '–');
        el('td', { class: 'notecell' }, tr, r.note || '');
      }
      const tp = el('td', { class: 'photocell' }, tr); const ps = ATT.get(r.oid) || [];
      if (!ps.length) tp.textContent = ATT_DONE && !ATT_MISS.has(r.oid) ? '–' : '…';
      else if (wide) { const b = el('span', { class: 'thumb sm', 'aria-hidden': 'true' }, tp); lazyImg(b, ps[0]); if (ps.length > 1) el('span', { class: 'n' }, b, String(ps.length)); }
      else { const b = el('button', { type: 'button', class: 'thumb', 'aria-label': t('photo') }, tp); lazyImg(b, ps[0]); if (ps.length > 1) el('span', { class: 'n' }, b, String(ps.length)); b.addEventListener('click', () => openPhotos(ps.map((p) => ({ p, r })), 0)); }
      if (!wide) { const te = el('td', { class: 'adm' }, tr); el('a', { href: editUrl(r), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit')); }
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-oid]'); if (!tr || e.target.closest('a,button') || !wide) return; const r = slice.find((x) => x.oid === +tr.dataset.oid); if (r) selectRec(r); });
    if (wide) renderPreview(slice.find((x) => x.oid === SEL)); else $('recPv').innerHTML = '';
    const pg = $('pager'); pg.innerHTML = '';
    el('span', null, pg, t('r.page', fmtI(SS.page * CONFIG.pageSize + 1), fmtI(Math.min(rows.length, (SS.page + 1) * CONFIG.pageSize)), fmtI(rows.length)));
    const pb = el('button', { type: 'button' }, pg, t('prev')); pb.disabled = SS.page <= 0; pb.addEventListener('click', () => { SS.page--; SEL = null; renderRecs(); $('recTbl').scrollTop = 0; });
    const nb = el('button', { type: 'button' }, pg, t('next')); nb.disabled = SS.page >= pages - 1; nb.addEventListener('click', () => { SS.page++; SEL = null; renderRecs(); $('recTbl').scrollTop = 0; });
  }
  function selectRec(r, scroll) {
    if (!CUR) return; SEL = r.oid; PVI = 0;
    document.querySelectorAll('#recTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', +tr.dataset.oid === r.oid));
    if (scroll) { const tr = document.querySelector('#recTbl tbody tr.sel'); if (tr) { const w = $('recTbl'), b = tr.getBoundingClientRect(), wb = w.getBoundingClientRect(); if (b.top < wb.top + 34) w.scrollTop -= wb.top + 34 - b.top; else if (b.bottom > wb.bottom) w.scrollTop += b.bottom - wb.bottom; } }
    renderPreview(r);
  }
  function onKey(e) {
    if (TAB !== 'recs' || !WIDE_MQ.matches || !CUR || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
    const list = CUR.slice, i = list.findIndex((x) => x.oid === SEL);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); const j = i + (e.key === 'ArrowDown' ? 1 : -1);
      if (j >= 0 && j < list.length) { selectRec(list[j], true); return; }
      if (j >= list.length && SS.page < CUR.pages - 1) { SS.page++; SEL = null; renderRecs(); $('recTbl').scrollTop = 0; }
      else if (j < 0 && SS.page > 0) { SS.page--; renderRecs(); const l = CUR.slice; selectRec(l[l.length - 1], true); }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const r = list[i]; if (!r) return; const k = PVI + (e.key === 'ArrowRight' ? 1 : -1);
      if (k < 0 || k >= nPh(r)) return; e.preventDefault(); PVI = k; renderPreview(r);
    }
  }
  function zoomer(box, img, lab) {
    let z = 1, x = 0, y = 0, fw = 1, fh = 1, cw = 1, ch = 1;
    const fit = () => { cw = box.clientWidth; ch = box.clientHeight; const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1, k = Math.min(cw / nw, ch / nh); fw = nw * k; fh = nh * k; img.style.width = fw + 'px'; img.style.height = fh + 'px'; };
    const apply = () => { const w = fw * z, h = fh * z; x = w <= cw ? (cw - w) / 2 : Math.min(0, Math.max(cw - w, x)); y = h <= ch ? (ch - h) / 2 : Math.min(0, Math.max(ch - h, y)); img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')'; box.classList.toggle('zoomed', z > 1.001); if (lab) lab.textContent = Math.round(z * 100) + '%'; };
    const at = (nz, cx, cy) => { nz = Math.max(1, Math.min(12, nz)); x = cx - (cx - x) * (nz / z); y = cy - (cy - y) * (nz / z); z = nz; apply(); };
    const reset = () => { fit(); z = 1; apply(); };
    const pos = (e) => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    reset();
    box.addEventListener('wheel', (e) => { e.preventDefault(); const [cx, cy] = pos(e); at(z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), cx, cy); }, { passive: false });
    const pts = new Map(); let pinch = null;
    box.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; box.setPointerCapture(e.pointerId); pts.set(e.pointerId, pos(e)); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z }; } box.classList.add('drag'); });
    box.addEventListener('pointermove', (e) => { if (!pts.has(e.pointerId)) return; const prev = pts.get(e.pointerId), cur = pos(e); pts.set(e.pointerId, cur); if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; at(pinch.z * (Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; } if (z > 1.001) { x += cur[0] - prev[0]; y += cur[1] - prev[1]; apply(); } });
    const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) box.classList.remove('drag'); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; const [cx, cy] = pos(e); if (z > 1.05) reset(); else at(2.5, cx, cy); });
    box.addEventListener('keydown', (e) => { if (e.key === '+' || e.key === '=') { e.preventDefault(); at(z * 1.5, cw / 2, ch / 2); } else if (e.key === '-' || e.key === '_') { e.preventDefault(); at(z / 1.5, cw / 2, ch / 2); } else if (e.key === '0') { e.preventDefault(); reset(); } });
    if (window.ResizeObserver) { let lw = cw, lh = ch; new ResizeObserver(() => { if (!box.isConnected) return; if (box.clientWidth !== lw || box.clientHeight !== lh) { lw = box.clientWidth; lh = box.clientHeight; reset(); } }).observe(box); }
    return { by: (k) => at(z * k, cw / 2, ch / 2), reset };
  }
  function renderPreview(r) {
    const box = $('recPv'); if (!box) return;
    box.innerHTML = ''; box.className = 'spv';
    if (!r) { box.classList.add('empty'); box.textContent = t('r.pick'); return; }
    const ps = ATT.get(r.oid) || []; if (PVI >= ps.length) PVI = 0;
    const pi = el('div', { class: 'pimg', tabindex: ps.length ? 0 : null }, box);
    const want = r.oid + ':' + PVI; box.dataset.want = want;
    const zoom = () => openPhotos(ps.map((p) => ({ p, r })), PVI);
    if (!ps.length) el('div', { class: 'ph' }, pi, noPhoto(r) ? t('r.noPhoto') : (ATT_MISS.has(r.oid) ? t('ph.err') : t('ph.loading')));
    else {
      const ph = el('div', { class: 'ph' }, pi, t('ph.loading'));
      const zc = el('div', { class: 'zc' }, pi);
      const zOut = el('button', { type: 'button', title: t('z.out'), 'aria-label': t('z.out') }, zc, '−');
      const zLab = el('button', { type: 'button', class: 'zl', title: t('z.fit'), 'aria-label': t('z.fit') }, zc, '100%');
      const zIn = el('button', { type: 'button', title: t('z.in'), 'aria-label': t('z.in') }, zc, '+');
      const zFull = el('button', { type: 'button', title: t('s.zoom'), 'aria-label': t('s.zoom') }, zc, '⤢');
      const p = ps[PVI];
      bigUrl(p).then((u) => {
        if (box.dataset.want !== want) return;
        const img = el('img', { alt: phLbl(p), draggable: 'false' });
        img.onload = () => { if (box.dataset.want !== want) return; ph.remove(); const zv = zoomer(pi, img, zLab); zIn.onclick = () => zv.by(1.5); zOut.onclick = () => zv.by(1 / 1.5); zLab.onclick = () => zv.reset(); };
        img.onerror = () => { if (box.dataset.want === want) ph.textContent = t('ph.err'); };
        img.src = u; pi.insertBefore(img, pi.firstChild);
      }).catch(() => { if (box.dataset.want === want) ph.textContent = t('ph.err'); });
      zFull.onclick = zoom;
      el('span', { class: 'pc' }, pi, phLbl(p) + (ps.length > 1 ? ' · ' + t('ph.n', PVI + 1, ps.length) : ''));
      if (ps.length > 1) {
        const l = el('button', { type: 'button', class: 'pn l', 'aria-label': t('prev') }, pi, '‹'); l.disabled = PVI <= 0;
        const rr = el('button', { type: 'button', class: 'pn r', 'aria-label': t('next') }, pi, '›'); rr.disabled = PVI >= ps.length - 1;
        l.addEventListener('click', () => { if (PVI > 0) { PVI--; renderPreview(r); } });
        rr.addEventListener('click', () => { if (PVI < ps.length - 1) { PVI++; renderPreview(r); } });
        const st = el('div', { class: 'pstrip' }, box);
        ps.forEach((q, k) => { const b = el('button', { type: 'button', class: 'pt' + (k === PVI ? ' on' : ''), title: phLbl(q) }, st); lazyImg(b, q, 200); el('span', { class: 'k' }, b, /C(\d+)$/i.test(q.kw) ? '№' + /(\d+)$/.exec(q.kw)[1] : '•'); b.addEventListener('click', () => { PVI = k; renderPreview(r); }); });
        [PVI + 1, PVI - 1].forEach((k) => { if (ps[k]) bigUrl(ps[k]).catch(() => {}); });
      }
    }
    const info = el('div', { class: 'pinfo' }, box);
    el('h3', null, info, fmtDate(r.date) + ' · ' + r.iso.slice(11, 16));
    el('div', { class: 'ps' }, info, [r.person, r.late > CONFIG.lateDays ? t('r.late', fmtI(r.late)) : null].filter(Boolean).join(' · '));
    const dl = el('dl', null, info);
    orderKeys(r.reads.map((x) => x.k)).forEach((k) => { const x = r.reads.find((q) => q.k === k), st = status(k, x.v); el('dt', null, dl, locLbl(k)); const dd = el('dd', null, dl); stChip(dd, k, x.v); if (st !== 'ok' && st !== 'ref') el('span', { class: 'stt ' + st }, dd, ' ' + stLbl(st)); });
    r.coolers.filter((c) => !c.ok || c.v == null).forEach((c) => { el('dt', null, dl, t('col.qr')); el('dd', null, dl, (c.raw || '–') + (c.v == null ? ' · –' : '')); });
    el('dt', null, dl, t('col.cond')); el('dd', null, dl, r.good ? (r.good === 'Yes' ? t('yes') : t('no')) : t('unknown'));
    if (r.note) el('p', { class: 'pnote' }, info, r.note);
    const act = el('div', { class: 'pact' }, info);
    if (ps.length) { const b = el('button', { type: 'button' }, act, t('s.zoom')); b.addEventListener('click', zoom); }
    el('a', { href: editUrl(r), target: '_blank', rel: 'noopener', class: 'editl adm' }, act, t('edit'));
    el('div', { class: 'phint' }, info, t('r.keys') + (ps.length ? ' · ' + t('z.hint') : ''));
  }

  /* ---------------- 4. Анхааруулга ---------------- */
  function renderAlerts() {
    $('alHint').textContent = t('a.hint', fmtT(LIM.lo), fmtT(LIM.hi));
    const out = roomReads(FREAD).filter(isOut).sort((a, b) => b.r.ms - a.r.ms);
    $('alOutSub').textContent = t('a.outSub', fmtI(out.length));
    const sw = $('alOutSum'); sw.innerHTML = '';
    const cnt = new Map(); out.forEach((x) => cnt.set(x.k, (cnt.get(x.k) || 0) + 1));
    orderKeys(cnt.keys()).forEach((k) => { const s = el('span', { class: 'chip static' }, sw); el('i', { style: 'background:' + locColor(k) }, s); s.appendChild(document.createTextNode(locLbl(k))); el('small', null, s, fmtI(cnt.get(k))); });
    const w = $('alOut'); w.innerHTML = '';
    if (!out.length) el('div', { class: 'card ok' }, w, t('a.none'));
    else {
      const tb = el('table', { class: 'tbl' }, w), thr = el('tr', null, el('thead', null, tb));
      [['col.date'], ['col.time'], ['col.loc'], ['col.val', 1], ['col.status'], ['col.dev', 1], ['col.air', 1], ['col.who'], ['col.note'], ['col.edit']].forEach(([q, n]) => el('th', { class: ((n ? 'num' : '') + (q === 'col.edit' ? ' adm' : '')).trim() || null, scope: 'col' }, thr, t(q)));
      const body = el('tbody', null, tb);
      out.slice(0, 1000).forEach((x) => {
        const tr = el('tr', null, body), st = status(x.k, x.v), dev = x.v > LIM.hi ? x.v - LIM.hi : x.v - LIM.lo;
        el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(x.r.date)); el('td', null, tr, x.r.iso.slice(11, 16));
        const tl = el('td', null, tr); el('span', { class: 'uchip' }, tl).append(el('i', { style: 'background:' + locColor(x.k) }), document.createTextNode(locLbl(x.k)));
        const tv = el('td', { class: 'num' }, tr); stChip(tv, x.k, x.v);
        el('td', { class: 'stt ' + st }, tr, stLbl(st)); el('td', { class: 'num' }, tr, (dev > 0 ? '+' : '') + fmtT(dev));
        el('td', { class: 'num' }, tr, x.r.vals[OUT.k] != null ? fmtT(x.r.vals[OUT.k]) : '–'); el('td', null, tr, x.r.person || '–'); el('td', { class: 'notecell' }, tr, x.r.note || '');
        const te = el('td', { class: 'adm' }, tr); el('a', { href: editUrl(x.r), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
      });
    }
    const gaps = gapsOf(F.from, F.to, dayMap(FREC, [])).sort((a, b) => b.from.localeCompare(a.from));
    $('alGapSub').textContent = t('a.gapsSub', fmtI(gaps.length), fmtI(gaps.reduce((a, g) => a + g.days, 0)));
    const gw = $('alGap'); gw.innerHTML = '';
    if (!gaps.length) el('div', { class: 'card ok' }, gw, t('a.none'));
    else {
      const tb = el('table', { class: 'tbl' }, gw), thr = el('tr', null, el('thead', null, tb));
      [['col.from'], ['col.to'], ['col.days', 1]].forEach(([q, n]) => el('th', { class: n ? 'num' : null, scope: 'col' }, thr, t(q)));
      const body = el('tbody', null, tb);
      gaps.forEach((g) => { const tr = el('tr', null, body); el('td', null, tr, fmtDate(g.from) + ' · ' + t('wd')[weekday(g.from)]); el('td', null, tr, fmtDate(g.to) + ' · ' + t('wd')[weekday(g.to)]); el('td', { class: 'num', style: g.days > 2 ? 'color:#b3261e;font-weight:700' : null }, tr, fmtI(g.days)); });
    }
    const bad = FREC.filter((r) => r.good === 'No').sort((a, b) => b.ms - a.ms);
    const bw = $('alCond'); bw.innerHTML = '';
    if (!bad.length) el('div', { class: 'card ok' }, bw, t('a.none'));
    else {
      const tb = el('table', { class: 'tbl' }, bw), thr = el('tr', null, el('thead', null, tb));
      [['col.date'], ['col.time'], ['col.who'], ['col.vals'], ['col.note'], ['col.edit']].forEach(([q]) => el('th', { scope: 'col', class: q === 'col.edit' ? 'adm' : null }, thr, t(q)));
      const body = el('tbody', null, tb);
      bad.forEach((r) => { const tr = el('tr', null, body); el('td', null, tr, fmtDate(r.date)); el('td', null, tr, r.iso.slice(11, 16)); el('td', null, tr, r.person || '–'); el('td', null, tr, valsText(r)); el('td', { class: 'notecell' }, tr, r.note || ''); const te = el('td', { class: 'adm' }, tr); el('a', { href: editUrl(r), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit')); });
    }
  }

  /* ---------------- 5. Өгөгдлийн чанар ---------------- */
  const sig = (r) => r.reads.map((x) => x.k + '=' + x.v).sort().join('|') + '|' + r.person;
  function runChecks(recs) {
    const C = [], add = (id, sev, rows, val) => C.push({ id, sev, rows, val });
    const bad = (x) => x.k === OUT.k ? (x.v < -45 || x.v > 45) : (x.v < -10 || x.v > 45);
    add('implaus', 'critical', recs.filter((r) => r.reads.some(bad)), (r) => r.reads.filter(bad).map((x) => locShort(x.k) + ' ' + fmtT(x.v) + '°').join(', '));
    add('future', 'critical', recs.filter((r) => r.ms > Date.now() + 3600e3), (r) => r.iso.replace('T', ' '));
    const sorted = recs.slice().sort((a, b) => a.ms - b.ms), dup = new Map();
    for (let i = 1; i < sorted.length; i++) { const a = sorted[i - 1], b = sorted[i]; if (b.ms - a.ms <= 10 * 60e3 && a.reads.length && sig(a) === sig(b)) { dup.set(b, a); if (!dup.has(a)) dup.set(a, b); } }
    add('dup', 'serious', [...dup.keys()], (r) => '#' + dup.get(r).oid + ' ' + dup.get(r).iso.slice(11, 16));
    add('empty', 'warning', recs.filter((r) => !r.reads.length), () => '∅');
    add('qr', 'warning', recs.filter((r) => r.coolers.some((c) => c.raw && !c.ok)), (r) => r.coolers.filter((c) => c.raw && !c.ok).map((c) => '«' + c.raw + '»').join(', '));
    add('pair', 'warning', recs.filter((r) => r.coolers.some((c) => !c.raw || c.v == null)), (r) => r.coolers.filter((c) => !c.raw || c.v == null).map((c) => (c.raw || 'QR ∅') + ' / ' + (c.v == null ? '°C ∅' : fmtT(c.v) + '°')).join(', '));
    add('nodate', 'warning', recs.filter((r) => r.noDate), () => '∅');
    add('late', 'info', recs.filter((r) => r.late > CONFIG.lateDays), (r) => '+' + fmtI(r.late) + ' ' + t('u.d') + ' · ' + ubIso(r.created).replace('T', ' '));
    if (ATT_DONE) add('photo', 'info', recs.filter(noPhoto), () => '∅');
    add('person', 'info', recs.filter((r) => r.typed), (r) => r.person || '∅');
    return C;
  }
  let ISSUE_CACHE = null;
  function issuesByOid() {
    if (ISSUE_CACHE && ISSUE_CACHE.n === FREC && ISSUE_CACHE.a === ATT_DONE && ISSUE_CACHE.l === LANG) return ISSUE_CACHE.m;
    const m = new Map();
    runChecks(FREC).filter((c) => c.sev !== 'info').forEach((c) => c.rows.forEach((r) => { if (!m.has(r.oid)) m.set(r.oid, []); m.get(r.oid).push(t('dq.' + c.id)); }));
    ISSUE_CACHE = { n: FREC, a: ATT_DONE, l: LANG, m }; return m;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const checks = runChecks(FREC);
    const box = $('dqKpis'); box.innerHTML = '';
    kpi(box, t('dq.total'), fmtI(checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0)), '', [t('r.count', fmtI(FREC.length))]);
    ['critical', 'serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq' }, list); if (c.sev === 'critical') d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d), tb = el('table', { class: 'tbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
      [['col.date'], ['col.time'], ['col.who'], ['col.value'], ['col.edit']].forEach(([k]) => el('th', { scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb), rows = c.rows.slice().sort((a, b) => b.ms - a.ms);
      rows.slice(0, 500).forEach((r) => { const tr = el('tr', null, body); el('td', { style: 'white-space:nowrap' }, tr, fmtDateAuto(r.date)); el('td', null, tr, r.iso.slice(11, 16)); el('td', null, tr, r.person || '–'); el('td', null, tr, String(c.val(r))); const te = el('td', null, tr); el('a', { href: editUrl(r), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit')); });
      if (rows.length > 500) el('div', { class: 'why' }, d, '… +' + fmtI(rows.length - 500));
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
  // Тайлангийн өгөгдөл (одоогийн шүүлтүүрээр)
  function buildReport() {
    const recs = FREC, reads = FREAD, st = allStats(reads), rooms = st.filter((s) => !isCool(s.k)), cools = st.filter((s) => isCool(s.k));
    const dm = dayMap(recs, reads), total = dayDiff(F.from, F.to) + 1, checked = [...dm.keys()].length, gaps = gapsOf(F.from, F.to, dm);
    const rr = roomReads(reads), out = rr.filter(isOut).sort((a, b) => a.r.ms - b.r.ms), ans = recs.filter((r) => r.good), yes = ans.filter((r) => r.good === 'Yes').length;
    const air = reads.filter((x) => x.k === OUT.k), lr = recs[recs.length - 1];
    const R = { st, rooms, cools, dm, gaps, out, file: 'ETT-Geotech_monitoring_' + F.from + '_' + F.to, date: nowUb() };
    R.period = fmtDate(F.from) + ' – ' + fmtDate(F.to);
    R.info = [[t('rep.period'), R.period + ' (' + fmtI(total) + ' ' + t('u.d') + ')'], [t('rep.made'), R.date], [t('rep.by'), USER || '–'], [t('rep.lim'), fmtT(LIM.lo) + ' … ' + fmtT(LIM.hi) + ' °C'], [t('rep.locs'), st.map((s) => locLbl(s.k)).join(', ') || '–']];
    R.sum = [[t('k.days'), fmtI(checked) + ' / ' + fmtI(total) + ' (' + pctF(checked, total) + ')'], [t('k.recs'), t('k.recsSub', fmtI(recs.length), fmtI(rr.length))],
      [t('k.out'), fmtI(out.length) + ' (' + pct(out.length, rr.length) + ')'], [t('k.cond'), pctF(yes, ans.length) + ' · ' + t('k.condSub', fmtI(ans.length - yes))],
      [t('k.last'), lr ? fmtDate(lr.date) + ' ' + lr.iso.slice(11, 16) + (lr.person ? ' · ' + lr.person : '') : '–'], [t('k.air'), air.length ? fmtT(Math.min(...air.map((x) => x.v))) + ' … ' + fmtT(Math.max(...air.map((x) => x.v))) + ' °C' : '–']];
    const C = (tt, k, d) => ({ t: tt, k, d });
    const statRow = (s) => [locLbl(s.k), s.n, s.min, s.avg, s.max, s.last.v, fmtDate(s.last.r.date) + ' ' + s.last.r.iso.slice(11, 16), s.k === OUT.k ? null : s.out, s.k === OUT.k ? null : (s.n ? (s.n - s.out) / s.n : null)];
    const statCols = [C(t('col.loc')), C(t('col.n'), 'int'), C(t('col.min') + ', °C', 'num', 1), C(t('col.avg') + ', °C', 'num', 1), C(t('col.max') + ', °C', 'num', 1), C(t('col.last') + ', °C', 'num', 1), C(t('col.lastAt')), C(t('col.out'), 'int'), C(t('col.inPct'), 'pct')];
    R.loc = { title: t('rep.tLoc'), cols: statCols, rows: rooms.map(statRow) };
    R.cool = { title: t('rep.tCool'), cols: statCols.map((c, i) => i ? c : C(t('col.cooler'))), rows: cools.map(statRow) };
    R.month = { title: t('rep.tMonth'), cols: [C(t('col.month')), C(t('col.loc')), C(t('col.n'), 'int'), C(t('col.min') + ', °C', 'num', 1), C(t('col.avg') + ', °C', 'num', 1), C(t('col.max') + ', °C', 'num', 1), C(t('col.out'), 'int')],
      rows: monthStats(reads).map((o) => [fmtMonth(o.ym), locLbl(o.k), o.n, o.min, o.avg, o.max, o.k === OUT.k ? null : o.out]) };
    R.outT = { title: t('rep.tOut'), cols: [C(t('col.date')), C(t('col.time')), C(t('col.loc')), C(t('col.val'), 'num', 1), C(t('col.status')), C(t('col.dev'), 'num', 1), C(t('col.air'), 'num', 1), C(t('col.who')), C(t('col.note'))],
      rows: out.map((x) => [fmtDate(x.r.date), x.r.iso.slice(11, 16), locLbl(x.k), x.v, stLbl(status(x.k, x.v)), x.v > LIM.hi ? x.v - LIM.hi : x.v - LIM.lo, x.r.vals[OUT.k] != null ? x.r.vals[OUT.k] : null, x.r.person || '', x.r.note || '']) };
    R.gapT = { title: t('rep.tGap'), cols: [C(t('col.from')), C(t('col.to')), C(t('col.days'), 'int')], rows: gaps.map((g) => [fmtDate(g.from), fmtDate(g.to), g.days]) };
    const keys = orderKeys(new Set(reads.map((x) => x.k)));
    R.recT = { title: t('rep.tRecs'), cols: [C(t('col.date')), C(t('col.time')), C(t('col.who'))].concat(keys.map((k) => C(locLbl(k) + ', °C', 'num', 1)), [C(t('col.cond')), C(t('col.note')), C(t('col.photo'), 'int')]),
      rows: recs.map((r) => [r.date, r.iso.slice(11, 16), r.person || ''].concat(keys.map((k) => { const x = r.reads.find((q) => q.k === k); return x ? x.v : null; }), [r.good ? (r.good === 'Yes' ? t('yes') : t('no')) : '', r.note || '', ATT_DONE ? nPh(r) : null])) };
    R.readT = { title: t('rep.tRead'), cols: [C(t('col.date')), C(t('col.time')), C(t('col.loc')), C(t('col.val'), 'num', 1), C(t('col.status')), C(t('col.air'), 'num', 1), C(t('col.who')), C(t('col.qr')), C(t('col.note'))],
      rows: reads.slice().sort((a, b) => a.r.ms - b.r.ms).map((x) => [x.r.date, x.r.iso.slice(11, 16), locLbl(x.k), x.v, stLbl(status(x.k, x.v)), x.k !== OUT.k && x.r.vals[OUT.k] != null ? x.r.vals[OUT.k] : null, x.r.person || '', x.c ? x.c.raw : '', x.r.note || '']) };
    if (ADMIN) { const dq = []; runChecks(recs).forEach((c) => c.rows.forEach((r) => dq.push([t('sev.' + c.sev), t('dq.' + c.id), r.date, r.iso.slice(11, 16), r.person || '', String(c.val(r))]))); R.dqT = { title: t('rep.tDq'), cols: [C('Severity'), C('Check'), C(t('col.date')), C(t('col.time')), C(t('col.who')), C(t('col.value'))], rows: dq }; }
    return R;
  }
  const cellTxt = (v, c) => v == null || v === '' ? '–' : c && c.k === 'pct' ? Math.round(v * 100) + '%' : c && c.k === 'int' ? fmtI(v) : c && c.k === 'num' ? (c.d === 1 ? fmtT1(v) : fmt(v, c.d)) : String(v);
  // Тайлангийн графикууд (цагаан дэвсгэртэй SVG → PNG)
  function repSvgs(R) {
    const W = 1100, x0 = dayStartMs(F.from), x1 = dayStartMs(addDays(F.to, 1)), m = byKey(FREAD);
    const roomKeys = orderKeys(m.keys()).filter((k) => !isCool(k));
    const trend = trendChart({ W, H: 430, exp: true, title: t('rep.cTrend'), sub: R.period, x0, x1, series: roomKeys.map((k) => ({ k, label: locLbl(k), color: locColor(k), dash: k === OUT.k, pts: m.get(k).map((x) => [x.r.ms, x.v]) })) });
    const range = rangeChart(R.st.length ? R.st : [], { W, exp: true, title: t('rep.cRange') });
    const cal = calendarChart(F.from, F.to, R.dm, { W, exp: true, title: t('rep.cCal') });
    const ms = monthStats(FREAD.filter((x) => !isCool(x.k))), months = [...new Set(ms.map((o) => o.ym))].sort();
    let month = null;
    if (months.length >= 2) {
      const mid = (ym) => dayStartMs(ym + '-15'), first = months[0] + '-01', lastM = months[months.length - 1];
      const endD = addDays(new Date(Date.UTC(+lastM.slice(0, 4), +lastM.slice(5, 7), 1)).toISOString().slice(0, 10), 0);
      month = trendChart({ W, H: 360, exp: true, dots: true, gapDays: 45, title: t('rep.cMonth'), x0: dayStartMs(first), x1: dayStartMs(endD), series: roomKeys.map((k) => ({ k, label: locLbl(k), color: locColor(k), dash: k === OUT.k, pts: ms.filter((o) => o.k === k).map((o) => [mid(o.ym), o.avg]) })) });
    }
    return { trend, range, cal, month };
  }
  async function repImages(R) {
    const sv = repSvgs(R), out = {};
    for (const k of Object.keys(sv)) if (sv[k] && (k !== 'range' || R.st.length)) out[k] = await svgPng(sv[k], 2);
    return out;
  }
  // Нэг хуудас зураг: гарчиг, үзүүлэлт, графикууд
  function posterSvg(R) {
    const W = 1100, sv = repSvgs(R), parts = [sv.trend, R.st.length ? sv.range : null, sv.cal].filter(Boolean);
    const head = 150, H = head + parts.reduce((a, p) => a + (+p.getAttribute('height')) + 14, 0) + 30;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg);
    S('rect', { x: 0, y: 0, width: W, height: 6, fill: '#2e8540' }, svg);
    tx(svg, 24, 42, t('rep.title'), { 'font-size': 22, 'font-weight': 700, fill: '#0c2839' });
    tx(svg, 24, 66, R.period + ' · ' + t('rep.lim') + ' ' + fmtT(LIM.lo) + ' … ' + fmtT(LIM.hi) + ' °C · RegaPro · ' + t('crumb'), { 'font-size': 12.5 });
    const boxes = R.sum.slice(0, 5), bw = (W - 48 - 4 * 12) / 5;
    boxes.forEach((b, i) => { const x = 24 + i * (bw + 12); S('rect', { x, y: 84, width: bw, height: 52, rx: 8, fill: '#f3f6f8' }, svg); tx(svg, x + 12, 104, b[0], { 'font-size': 11 }); const mc = Math.floor((bw - 24) / 8.3); tx(svg, x + 12, 126, b[1].length > mc ? b[1].slice(0, mc - 1) + '…' : b[1], { 'font-size': 14, 'font-weight': 700, fill: '#191919' }); });
    let y = head;
    parts.forEach((p) => { const h = +p.getAttribute('height'); const n = S('svg', { x: 0, y, width: W, height: h, viewBox: p.getAttribute('viewBox') }, svg); [...p.childNodes].forEach((c) => n.appendChild(c)); y += h + 14; });
    tx(svg, W - 24, H - 12, R.date, { 'text-anchor': 'end', 'font-size': 10 });
    return svg;
  }
  let FONTS = null;
  async function pdfFonts(doc) {
    if (!FONTS) { FONTS = Promise.all(['../dailyreport/lib/Inter-Regular.ttf', '../dailyreport/lib/Inter-SemiBold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(toB64))); FONTS.catch(() => { FONTS = null; }); }
    const [reg, bold] = await FONTS;
    doc.addFileToVFS('Inter-Regular.ttf', reg); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    doc.addFileToVFS('Inter-SemiBold.ttf', bold); doc.addFont('Inter-SemiBold.ttf', 'Inter', 'bold');
    doc.setFont('Inter', 'normal');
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
    const yA = kv(R.info, MG, 27, 132), yB = kv(R.sum, MG + 140, 27, PW - 2 * MG - 140);
    let y = Math.max(yA, yB) + 4;
    img(IM.trend, MG, y, PW - 2 * MG, PH - y - 12);
    if (IM.range) { doc.addPage(); img(IM.range, MG, 12, PW - 2 * MG, PH - 26); }
    doc.addPage(); y = 12;
    y += img(IM.cal, MG, y, PW - 2 * MG, 70) + 6;
    if (IM.month) img(IM.month, MG, y, PW - 2 * MG, PH - y - 12);
    const table = (tb, maxRows) => {
      if (!tb || !tb.rows.length) return;
      doc.addPage(); font('bold', 12, NAVY); doc.text(tb.title, MG, 15);
      const rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      doc.autoTable({ startY: 19, head: [tb.cols.map((c) => c.t)], body: rows.map((r) => r.map((v, i) => cellTxt(v, tb.cols[i]))), margin: { left: MG, right: MG, top: 14, bottom: 14 }, theme: 'grid',
        styles: { font: 'Inter', fontSize: 8, cellPadding: 1.3, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] },
        columnStyles: Object.fromEntries(tb.cols.map((c, i) => [i, { halign: c.k ? 'right' : 'left' }])) });
      if (rows.length < tb.rows.length) { font('normal', 8.5, GRAYc); doc.text(t('rep.more', fmtI(tb.rows.length)), MG, doc.lastAutoTable.finalY + 5); }
    };
    table(R.loc); table(R.cool); table(R.month); table(R.outT, 400); table(R.gapT);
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
    const table = (tb, maxRows) => {
      const ws = tb.cols.map(() => Math.round(CW / tb.cols.length)), rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED,
        rows: [new TableRow({ tableHeader: true, children: tb.cols.map((c, i) => tcell(c.t, { b: true, fill: '0C2839', color: 'FFFFFF', w: ws[i], right: !!c.k, size: 15 })) })]
          .concat(rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((v, i) => tcell(cellTxt(v, tb.cols[i]), { w: ws[i], right: !!tb.cols[i].k, fill: ri % 2 ? 'F8FAFB' : undefined })) }))) });
    };
    const kvT = (rows) => { const iw = [Math.round(CW * 0.28), Math.round(CW * 0.72)]; return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: iw, layout: TableLayoutType.FIXED, rows: rows.map((p) => new TableRow({ children: [tcell(p[0], { b: true, w: iw[0], fill: 'F3F6F8' }), tcell(p[1], { w: iw[1] })] })) }); };
    const image = (im, wmm, hmax) => { let w = wmm, h = w * im.h / im.w; if (hmax && h > hmax) { h = hmax; w = h * im.w / im.h; } return new ImageRun({ type: 'png', data: im.data, transformation: { width: PX(w), height: PX(h) } }); };
    const H = (txt, pb) => para([run(txt, { b: true, size: 26, color: '0C2839' })], { spacing: { before: 200, after: 100 }, keepNext: true, pb });
    const kids = [para([run(t('rep.title'), { b: true, size: 34, color: '0C2839' })]), para([run(R.period + ' · RegaPro · ' + t('crumb'), { size: 17, color: '5B6670' })], { spacing: { after: 120 } }), kvT(R.info),
      H(t('rep.sum')), kvT(R.sum), para([image(IM.trend, CWmm, 120)], { pb: true })];
    if (IM.range) kids.push(para([image(IM.range, CWmm, 165)], { pb: true }));
    kids.push(para([image(IM.cal, CWmm, 68)], { pb: true }));
    if (IM.month) kids.push(para([image(IM.month, CWmm, 100)]));
    [[R.loc], [R.cool], [R.month], [R.outT, 400], [R.gapT]].forEach(([tb, mx]) => { if (!tb.rows.length) return; kids.push(H(tb.title, true), table(tb, mx)); if (mx && tb.rows.length > mx) kids.push(para([run(t('rep.more', fmtI(tb.rows.length)), { size: 15, color: '5B6670' })])); });
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(t('rep.title') + ' · ' + R.period + ' · ', { size: 15, color: '5B6670' }), new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 15, color: '5B6670', font: FONT })] })] });
    const doc = new Document({ creator: 'RegaPro', title: t('rep.title'), styles: { default: { document: { run: { font: FONT, size: 18 } } } },
      sections: [{ properties: { page: { size: { width: tw(210), height: tw(297), orientation: PageOrientation.LANDSCAPE }, margin: { top: tw(14), bottom: tw(14), left: tw(15), right: tw(15) } } }, footers: { default: footer }, children: kids }] });
    saveBlob(await Packer.toBlob(doc), R.file + '.docx');
  }
  async function repXlsx(R, IM) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839';
    const sheet = (title, tb) => {
      const ws = wb.addWorksheet(title.slice(0, 31).replace(/[[\]:*?/\\]/g, ' '), { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.columns = tb.cols.map((c) => ({ header: c.t, width: Math.max(11, Math.min(40, c.t.length + 4)), style: c.k ? { numFmt: c.k === 'int' ? '#,##0' : c.k === 'pct' ? '0%' : '0.0' } : {} }));
      ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true }; });
      ws.getRow(1).height = 30;
      tb.rows.forEach((r) => ws.addRow(r.map((v) => (v == null || v === '' ? null : v))));
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: tb.cols.length } };
      return ws;
    };
    const ws0 = wb.addWorksheet(t('rep.xMain'));
    ws0.getColumn(1).width = 30; ws0.getColumn(2).width = 60;
    ws0.getCell('A1').value = t('rep.title'); ws0.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    ws0.getCell('A2').value = R.period + ' · RegaPro · ' + t('crumb'); ws0.getCell('A2').font = { color: { argb: 'FF5B6670' } };
    R.info.concat([['', '']], R.sum).forEach((p, i) => { const r = ws0.getRow(4 + i); if (!p[0]) return; r.getCell(1).value = p[0]; r.getCell(1).font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6F8' } }; r.getCell(2).value = p[1]; r.getCell(2).alignment = { wrapText: true }; });
    let row = 4 + R.info.length + 1 + R.sum.length + 2;
    ['trend', 'range', 'cal', 'month'].forEach((k) => { const im = IM[k]; if (!im) return; const w = 1000, h = Math.round(w * im.h / im.w); ws0.addImage(wb.addImage({ base64: im.dataUrl, extension: 'png' }), { tl: { col: 0, row }, ext: { width: w, height: h } }); row += Math.ceil(h / 20) + 2; });
    sheet(t('rep.tLoc'), R.loc); if (R.cool.rows.length) sheet(t('rep.tCool'), R.cool); sheet(t('rep.tMonth'), R.month);
    sheet(t('rep.tOut'), R.outT); sheet(t('rep.tGap'), R.gapT); sheet(t('rep.tRecs'), R.recT); sheet(t('rep.tRead'), R.readT);
    if (R.dqT) sheet(t('rep.tDq'), R.dqT);
    saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), R.file + '.xlsx');
  }
  function repCsv(R) {
    const esc = (v) => { if (v == null) return ''; const s = typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const tb = R.readT, lines = [tb.cols.map((c) => esc(c.t)).join(',')].concat(tb.rows.map((r) => r.map(esc).join(',')));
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
    $('expScope').textContent = t('exp.scope', fmtDate(F.from), fmtDate(F.to), fmtI(FREC.length), fmtI(new Set(FREAD.map((x) => x.k)).size), fmtT(LIM.lo), fmtT(LIM.hi));
    $('expStatus').textContent = ''; const d = $('expDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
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
    const onLim = () => { const lo = num($('limLo').value), hi = num($('limHi').value); if (lo == null || hi == null || lo >= hi) { $('limLo').value = LIM.lo; $('limHi').value = LIM.hi; return; } LIM = { lo, hi }; store.set('mon_lim', LIM); ISSUE_CACHE = null; if (RECS.length) update(); };
    $('limLo').addEventListener('change', onLim); $('limHi').addEventListener('change', onLim);
    $('clearAll').addEventListener('click', () => { F.exLoc.clear(); F.exPerson.clear(); setPreset('30'); renderFilters(); update(); });
    let sq = null; $('recSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { SS.q = e.target.value; SS.page = 0; renderRecs(); }, 160); });
    $('airChk').addEventListener('change', (e) => { SHOW_AIR = e.target.checked; renderLoc(); });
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
    if (WIDE_MQ.addEventListener) WIDE_MQ.addEventListener('change', () => { if (TAB === 'recs' && RECS.length) renderRecs(); });
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== TAB) setTab(h, true); });
    if (window.ResizeObserver) { let rt = null, lw = 0; new ResizeObserver(() => { const w = $('main').clientWidth; if (Math.abs(w - lw) < 4) return; lw = w; clearTimeout(rt); rt = setTimeout(renderTab, 140); }).observe($('main')); }
    setInterval(() => { if (!document.hidden && API && RECS.length) loadData(true); }, CONFIG.refreshMin * 60e3);
  }

  /* ---------------- Эхлэл ---------------- */
  function boot() {
    applyI18n(); wire();
    const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h, true);
    if (window.MON_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.MON_FIXTURE;
      API = { query: () => Promise.reject(new Error('fixture')), get: (url, q) => {
        if (/queryAttachments$/.test(url)) { const ids = String((q || {}).objectIds || '').split(',').map(Number); return Promise.resolve({ attachmentGroups: ids.filter((i) => fx.att[i]).map((i) => ({ parentObjectId: i, attachmentInfos: fx.att[i].map((kw, k) => ({ id: k + 1, name: 'mon' + i + '_' + (k + 1) + '.jpg', contentType: 'image/jpeg', keywords: kw })) })) }); }
        return Promise.reject(new Error('fixture')); }, blob: (url) => { const k = +(/attachments\/(\d+)/.exec(url) || [0, 1])[1]; return fetch(fx.photos[(k - 1) % fx.photos.length]).then((r) => r.blob()); } };
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      ingest(fx.rows); setPreset(fx.preset || '30'); $('loading').style.display = 'none'; renderFilters(); update(); setAdmin(fx.admin !== false);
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
  window.MON = { boot, _state: F };
})();
