/* =====================================================================
   RegaPro · ETT Geotech — Дээж тээвэрлэлт (SAMPLE COC)
   Өгөгдөл: «SAMPLE COC» маягт — нэг бүртгэл = нэг удаагийн хүлээлцэх акт.
     Талбай дээр ачихад нэг бүртгэл (хүлээлгэн өгсөн → жолооч),
     лабораторид хүргэхэд дахин нэг бүртгэл (жолооч → лаб) хийгддэг.
     Хоёр бүртгэлийг дээжийн жагсаалтаар нь холбож нэг «тээвэрлэлт» болгоно.
   Нэвтрэлт: ArcGIS OAuth (ЭТТ төвийн нийтлэг апп). Хуудас өгөгдөл хадгалахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    svc: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/service_9eea19fc974a49cabedd04988b7b0d98/FeatureServer/0',
    formItemId: '3d4f6f139074411399ddeb81ac46ed5b',
    tzOffsetH: 8,
    refreshMin: 10,
    slots: 8,              // маягт дахь савны тоо (cooler_1 … cooler_8)
    pairDays: 4,           // илгээлт ба хүлээн авалтыг холбох хамгийн их зай
    transitDays: 2,        // үүнээс удаан хүлээн авалтгүй бол «бүртгэгдээгүй»
    lateDays: 1            // ачилтаас хойш оруулсан (байршил найдваргүй)
  };
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const DAY = 864e5;
  const FONT_SVG = 'Inter, Segoe UI, Arial, sans-serif';

  /* ---------------- Хэл ---------------- */
  const I18N = {
    mn: {
      docTitle: 'Дээж тээвэрлэлт · RegaPro', crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Дээж тээвэрлэлт',
      asof: 'Сүүлийн тээвэрлэлт: {0} · {1} бүртгэл', updated: 'Шинэчилсэн {0}', refresh: 'Шинэчлэх', signout: 'Гарах',
      'tab.overview': 'Тойм', 'tab.trips': 'Тээвэрлэлт', 'tab.holes': 'Цооног ба дээж', 'tab.gps': 'Машины байршил', 'tab.dq': 'Өгөгдлийн чанар',
      filters: 'Шүүлтүүр', clear: 'Цэвэрлэх', 'f.period': 'Хугацаа', 'f.from': 'Эхлэх', 'f.to': 'Дуусах', 'f.kind': 'Дээжийн төрөл', 'f.status': 'Төлөв',
      'p.30': '30 хоног', 'p.90': '90 хоног', 'p.180': '180 хоног', 'p.year': 'Энэ он', 'p.all': 'Бүгд',
      loading: 'Өгөгдөл ачаалж байна…', noData: 'Сонгосон хугацаанд тээвэрлэлт алга.', unknown: 'Тодорхойгүй', other: 'Бусад', none: '–',
      'kind.rock': 'Чулуулаг', 'kind.soil': 'Хөрс', 'kind.other': 'Бусад',
      'st.ok': 'Хүлээн авсан', 'st.diff': 'Зөрүүтэй', 'st.transit': 'Замд', 'st.norecv': 'Хүлээн авалт бүртгэгдээгүй', 'st.single': 'Нэг талын бүртгэл',
      'st.ok.s': 'Хүлээн авсан', 'st.diff.s': 'Зөрүүтэй', 'st.transit.s': 'Замд', 'st.norecv.s': 'Хүлээн аваагүй', 'st.single.s': 'Нэг бүртгэл',
      'side.D': 'Илгээсэн', 'side.R': 'Хүлээн авсан', 'side.Dl': 'Талбайгаас илгээсэн', 'side.Rl': 'Лабораторид хүлээн авсан',
      'role.sender': 'Хүлээлгэн өгсөн', 'role.driver': 'Тээвэрлэсэн', 'role.lab': 'Лабд хүлээн авсан', 'role.appr': 'Баталсан',
      'k.trips': 'Тээвэрлэлт', 'k.tripsSub': 'Сүүлд {0}', 'k.samples': 'Тээвэрлэсэн дээж', 'k.recv': 'Хүлээн авалт баталгаажсан', 'k.recvSub': 'Жагсаалтаар тулгасан {0} дээжээс',
      'k.cont': 'Сав', 'k.contSub': 'Нэг тээвэрлэлтэд дунджаар {0}', 'k.transit': 'Замын хугацаа', 'k.transitSub': 'Медиан · {0} … {1} цаг', 'k.attn': 'Анхаарах тээвэрлэлт', 'k.attnSub': 'Зөрүүтэй {0} · хүлээн аваагүй {1}',
      'u.h': 'цаг', 'u.d': 'өдөр', 'u.pcs': 'ш',
      'c.recent': 'Сүүлийн тээвэрлэлтүүд', 'c.vol': 'Тээвэрлэсэн дээж', 'c.volSub.day': '· өдөр бүрээр', 'c.volSub.week': '· 7 хоног бүрээр', 'c.volSub.month': '· сар бүрээр',
      'c.holes': 'Цооног бүрээр', 'c.holesSub': '· тээвэрлэсэн дээж, бараан хэсэг — лабд хүлээн авсан нь баталгаажсан', 'c.transit': 'Замын хугацаа', 'c.transitSub': '· тээвэрлэлт бүр, тасархай шугам — медиан',
      'c.n': 'дээж', 'c.trips': 'тээвэрлэлт', 'c.median': 'медиан {0} цаг', 'c.recvPart': 'хүлээн авсан нь батлагдсан', 'c.unconf': 'баталгаажаагүй', 'c.all': 'Бүгдийг харах →',
      'col.date': 'Огноо', 'col.time': 'Цаг', 'col.holes': 'Цооног', 'col.cont': 'Сав', 'col.samples': 'Дээж', 'col.nD': 'Илгээсэн', 'col.nR': 'Хүлээн авсан', 'col.diffN': 'Зөрүү',
      'col.transit': 'Замд, цаг', 'col.status': 'Төлөв', 'col.sender': 'Хүлээлгэн өгсөн', 'col.driver': 'Жолооч', 'col.lab': 'Лабд хүлээн авсан', 'col.note': 'Тэмдэглэл',
      'col.hole': 'Цооног', 'col.kind': 'Төрөл', 'col.range': 'Дугаарын хүрээ', 'col.shipped': 'Тээвэрлэсэн', 'col.recv': 'Хүлээн авсан', 'col.gaps': 'Тээвэрлээгүй дугаар', 'col.first': 'Анх', 'col.last': 'Сүүлд',
      'col.sample': 'Дээж', 'col.value': 'Утга', 'col.who': 'Бүртгэсэн', 'col.edit': '', 'col.type': 'Төрөл', 'col.list': 'Дээжүүд', 'col.trip': 'Тээвэрлэлт', 'col.side': 'Хаана', 'col.dTime': 'Илгээсэн цаг', 'col.rTime': 'Хүлээн авсан цаг',
      cooler: 'Сав №{0}', box: 'Хайрцаг №{0}', numC: '№{0}', noLabel: 'Дугааргүй сав', countOnly: 'жагсаалтгүй, зөвхөн тоо',
      'r.search': 'Огноо, цооног, дээж, хүнээр хайх', 'r.count': '{0} тээвэрлэлт', 'r.pick': 'Жагсаалтаас тээвэрлэлт сонгоно уу', 'r.keys': '↑ ↓ — дараагийн тээвэрлэлт',
      'd.hours': '{0} цаг', 'd.days': '{0} өдөр', 'd.noR': 'Лабд хүлээн авсан бүртгэл олдсонгүй', 'd.noD': 'Талбайгаас илгээсэн бүртгэл олдсонгүй',
      'd.missing': 'Илгээсэн ч хүлээн аваагүй', 'd.extra': 'Илгээлтэд байхгүй ч хүлээн авсан', 'd.countDiff': 'Савны дээжийн тоо зөрүүтэй', 'd.match': 'Илгээсэн, хүлээн авсан жагсаалт бүрэн таарсан ✓',
      'd.photosD': 'Илгээх үеийн зураг', 'd.photosR': 'Хүлээн авах үеийн зураг', 'd.sigs': 'Гарын үсэг', 'd.act': 'Тээврийн акт (PDF)', 'd.dup': 'Давхар бүртгэл', 'd.loc.site': 'талбай', 'd.loc.lab': 'лаб', 'd.loc.none': 'байршилгүй',
      'd.recs': 'Бүртгэл', 'ph.gen': 'Ерөнхий зураг', 'ph.c': '{0} · зураг', 'ph.loading': 'Ачаалж байна…', 'ph.err': 'Зураг ачаалагдсангүй', 'ph.open': 'Бүтэн хэмжээгээр татах', 'ph.n': '{0} / {1}', 'ph.none': 'Зураг хавсаргаагүй',
      'sig.released_by': 'Хүлээлгэн өгсөн', 'sig.received_by': 'Хүлээн авсан', 'sig.approved_by': 'Баталсан', edit: 'Засах ↗',
      'h.search': 'Дээжийн дугаар эсвэл цооногоор хайх (жишээ: OBH_26142-GT-045)', 'h.found': '{0} үр дүн', 'h.notFound': '«{0}» гэсэн дээж тээвэрлэлтийн бүртгэлд олдсонгүй.',
      'h.pick': 'Цооног сонгоно уу', 'h.meta': '{0} дээж · {1} тээвэрлэлт · {2} – {3}', 'h.grid': 'Дээж бүрийн тээвэрлэлт', 'h.gridSub': '· нүд бүр нэг дээж, дугаарын дарааллаар',
      'h.leg.recv': 'Лабд хүлээн авсан', 'h.leg.disp': 'Илгээсэн (хүлээн авалт баталгаажаагүй)', 'h.leg.none': 'Тээвэрлэгдээгүй', 'h.leg.multi': 'Хоёр ба түүнээс олон удаа', 'h.trips': 'Энэ цооногийн тээвэрлэлтүүд',
      'h.soil': 'Хөрсний шурф', 'h.noNum': 'Дугааргүй дээж', 'h.gapsN': '{0} дугаар', 'h.labOnly': 'Лабын нэмэлт ажлын цооногийг жагсаалтад оруулаагүй.',
      'dq.total': 'Нийт асуудал', 'dq.ok': 'Асуудал илрээгүй', 'sev.critical': 'Ноцтой', 'sev.serious': 'Чухал', 'sev.warning': 'Анхааруулга', 'sev.info': 'Мэдээлэл',
      'dq.norecv': 'Хүлээн авалт бүртгэгдээгүй', 'dq.norecv.w': 'Талбайгаас илгээсэн ч 2 өдрийн дотор лабд хүлээн авсан бүртгэл (ижил дээжийн жагсаалттай) олдсонгүй.',
      'dq.missing': 'Илгээсэн дээж хүлээн авалтад алга', 'dq.missing.w': 'Илгээлтийн жагсаалтад байгаа дээж хүлээн авалтын жагсаалтад байхгүй.',
      'dq.extra': 'Илгээлтэд байхгүй дээж хүлээн авсан', 'dq.extra.w': 'Хүлээн авалтын жагсаалтад илгээлтэд байгаагүй дээж байна.',
      'dq.future': 'Ирээдүйн огноотой', 'dq.future.w': 'Тээвэрлэлтийн огноо өнөөдрөөс хойш байна.',
      'dq.count': 'Савны дээжийн тоо зөрүүтэй', 'dq.count.w': 'Илгээх, хүлээн авах үед нэг савны дээжийн тоо өөр, эсвэл бичсэн тоо жагсаалтын тооноос өөр.',
      'dq.reship': 'Өөр тээвэрлэлтээр дахин явуулсан дээж', 'dq.reship.w': 'Нэг дээжийн дугаар хоёр өөр тээвэрлэлтийн жагсаалтад байна.',
      'dq.order': 'Хүлээн авсан цаг илгээснээс өмнө', 'dq.order.w': 'Хүлээн авалтын огноо, цаг илгээлтээс өмнө бичигдсэн — огноо буруу оруулсан байж болзошгүй.',
      'dq.nolist': 'Савны дээжийн жагсаалт уншигдаагүй', 'dq.nolist.w': 'Дээжийн оронд савны QR-ыг дахин уншсан, эсвэл жагсаалт хоосон — зөвхөн тоо бичигдсэн.',
      'dq.swap': 'Савны талбарт дээжийн жагсаалт', 'dq.swap.w': '«Cooler» талбарт дээжийн жагсаалтын QR уншигдсан (савны дугаар ба жагсаалт солигдсон).',
      'dq.tot': '«Нийт дээж» талбар зөрүүтэй', 'dq.tot.w': 'Маягтын «Total Sample» нь савнуудын дээжийн нийлбэрээс өөр.',
      'dq.ncool': '«Савны тоо» талбар зөрүүтэй', 'dq.ncool.w': 'Маягтын «Number of Cooler» нь бичигдсэн савны тооноос өөр.',
      'dq.badtok': 'Танигдаагүй дээжийн код', 'dq.badtok.w': 'Жагсаалтад дээжийн дугаарын хэлбэрт таарахгүй текст байна (жишээ нь баркод).',
      'dq.dup': 'Давхар бүртгэл', 'dq.dup.w': 'Нэг тээвэрлэлтийг нэг талд хоёр удаа бүртгэсэн.',
      'dq.driver': 'Жолоочийн нэр таарахгүй', 'dq.driver.w': 'Талбай дээр дээж хүлээн авсан жолооч, лабд хүлээлгэн өгсөн хүн өөр.',
      'dq.nosig': 'Гарын үсэг дутуу', 'dq.nosig.w': 'Хүлээлгэн өгсөн эсвэл хүлээн авсан хүний гарын үсэг хавсаргаагүй.',
      'dq.nodate': 'Огноо хоосон', 'dq.nodate.w': '«Data and time» хоосон — оруулсан огноог ашиглав.',
      'dq.typed': 'Нэрийг гараар бичсэн', 'dq.typed.w': '«Other» сонгоод нэрээ бичсэн — нэг хүний нэр өөр өөрөөр бичигдсэн байж болно. Жагсаалтад нэрээ нэмэхийг санал болгоно.',
      'dq.fmt': 'Дээжийн код стандарт бус', 'dq.fmt.w': '«WTSBH-25226 GT-001» гэх мэт — уншихдаа засварласан. Стандарт хэлбэр: WTSBH_25226-GT-001.',
      'dq.late': 'Хожуу оруулсан', 'dq.late.w': 'Тээвэрлэсэн огнооноос 1 өдрөөс хойш оруулсан бүртгэл (байршлаар нь талбай/лаб ялгаагүй).',
      'dq.noloc': 'Байршилгүй бүртгэл', 'dq.noloc.w': 'GPS байршил хоосон — талбай эсвэл лаб дээр хийснийг дээжийн жагсаалтаар тодорхойлсон.',
      'exp.btn': 'Тайлан татах', 'exp.title': 'Тайлан татах', 'exp.fmt': 'Файлын төрөл', cancel: 'Болих', 'exp.go': 'Татах', 'exp.busy': 'Бэлтгэж байна…', 'exp.done': 'Татаж авлаа ✓', 'exp.err': 'Алдаа: {0}',
      'exp.pdf': 'График, хүснэгттэй тайлан, хэвлэхэд', 'exp.docx': 'Засаж болох тайлан, график зурагтай', 'exp.xlsx': 'График + бүх хүснэгт, дээж бүр', 'exp.csv': 'Дээж бүр мөрөөр, бусад программд',
      'exp.png': 'Нэг хуудас зураг: үзүүлэлт, графикууд', 'exp.svg': 'Ижил зураг, вектор хэлбэрээр',
      'exp.scope': 'Одоогийн шүүлтүүрээр: {0} – {1}, {2} тээвэрлэлт, {3} дээж.',
      'rep.title': 'Дээж тээвэрлэлтийн тайлан', 'rep.period': 'Хугацаа', 'rep.made': 'Бэлтгэсэн', 'rep.by': 'Бэлтгэсэн хүн', 'rep.filter': 'Шүүлтүүр', 'rep.sum': 'Товч үзүүлэлт',
      'rep.tTrips': 'Тээвэрлэлтүүд', 'rep.tCont': 'Сав бүрийн жагсаалт', 'rep.tHoles': 'Цооног бүрээр', 'rep.tDiff': 'Зөрүү', 'rep.tSamples': 'Дээж бүр', 'rep.tDq': 'Өгөгдлийн чанар',
      'rep.cVol': 'Зураг 1. Тээвэрлэсэн дээж', 'rep.cHoles': 'Зураг 2. Цооног бүрээр', 'rep.cTransit': 'Зураг 3. Замын хугацаа',
      'rep.more': '… нийт {0} мөр, бүгд Excel тайланд', 'rep.xMain': 'Тойм', 'rep.diffType': 'Зөрүүний төрөл',
      'act.title': 'ДЭЭЖ ТЭЭВЭРЛЭЛТИЙН АКТ', 'act.sub': 'Sample transportation · Chain of custody', 'act.no': 'Тээвэрлэлт №{0}', 'act.info': 'Ерөнхий мэдээлэл', 'act.cont': 'Савны жагсаалт',
      'act.total': 'Нийт', 'act.sign': 'Хүлээлцсэн', 'act.noSig': '(гарын үсэг хавсаргаагүй)', 'act.made': 'Бэлтгэсэн: {0} · RegaPro · ЭТТ Далд Уурхайн Геотехникийн Судалгаа', 'act.diff': 'Зөрүү', 'act.none': 'Зөрүүгүй',
      'act.dT': 'Илгээсэн огноо, цаг', 'act.rT': 'Хүлээн авсан огноо, цаг', 'act.holes': 'Цооног', 'act.nC': 'Савны тоо', 'act.nS': 'Дээжийн тоо (илгээсэн / хүлээн авсан)',
      'signin.h': 'Нэвтрэх шаардлагатай', 'signin.btn': 'Нэвтрэх',
      'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.', 'err.load': 'Өгөгдөл ачаалж чадсангүй: {0}', 'err.signin': 'Нэвтэрч чадсангүй: {0}',
      wd: ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'], wd2: ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'], prev: '‹ Өмнөх', next: 'Дараах ›'
    },
    en: {
      docTitle: 'Sample transport · RegaPro', crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Sample transport',
      asof: 'Latest shipment: {0} · {1} records', updated: 'Updated {0}', refresh: 'Refresh', signout: 'Sign out',
      'tab.overview': 'Overview', 'tab.trips': 'Shipments', 'tab.holes': 'Holes & samples', 'tab.gps': 'Vehicle location', 'tab.dq': 'Data quality',
      filters: 'Filters', clear: 'Clear', 'f.period': 'Period', 'f.from': 'From', 'f.to': 'To', 'f.kind': 'Sample type', 'f.status': 'Status',
      'p.30': '30 days', 'p.90': '90 days', 'p.180': '180 days', 'p.year': 'This year', 'p.all': 'All',
      loading: 'Loading data…', noData: 'No shipments in the selected period.', unknown: 'Not recorded', other: 'Other', none: '–',
      'kind.rock': 'Rock', 'kind.soil': 'Soil', 'kind.other': 'Other',
      'st.ok': 'Received', 'st.diff': 'Discrepancy', 'st.transit': 'In transit', 'st.norecv': 'Receipt not recorded', 'st.single': 'One-sided record',
      'st.ok.s': 'Received', 'st.diff.s': 'Discrepancy', 'st.transit.s': 'In transit', 'st.norecv.s': 'Not received', 'st.single.s': 'One record',
      'side.D': 'Dispatched', 'side.R': 'Received', 'side.Dl': 'Dispatched from site', 'side.Rl': 'Received at the lab',
      'role.sender': 'Released by', 'role.driver': 'Transported by', 'role.lab': 'Received at lab', 'role.appr': 'Approved by',
      'k.trips': 'Shipments', 'k.tripsSub': 'Latest {0}', 'k.samples': 'Samples shipped', 'k.recv': 'Receipt confirmed', 'k.recvSub': 'of {0} samples checked against lists',
      'k.cont': 'Coolers', 'k.contSub': '{0} per shipment on average', 'k.transit': 'Transit time', 'k.transitSub': 'Median · {0} … {1} h', 'k.attn': 'Shipments to check', 'k.attnSub': 'Discrepancy {0} · not received {1}',
      'u.h': 'h', 'u.d': 'd', 'u.pcs': '',
      'c.recent': 'Latest shipments', 'c.vol': 'Samples shipped', 'c.volSub.day': '· per day', 'c.volSub.week': '· per week', 'c.volSub.month': '· per month',
      'c.holes': 'By hole', 'c.holesSub': '· samples shipped, dark part — receipt confirmed at the lab', 'c.transit': 'Transit time', 'c.transitSub': '· every shipment, dashed line — median',
      'c.n': 'samples', 'c.trips': 'shipments', 'c.median': 'median {0} h', 'c.recvPart': 'receipt confirmed', 'c.unconf': 'not confirmed', 'c.all': 'See all →',
      'col.date': 'Date', 'col.time': 'Time', 'col.holes': 'Holes', 'col.cont': 'Coolers', 'col.samples': 'Samples', 'col.nD': 'Dispatched', 'col.nR': 'Received', 'col.diffN': 'Diff.',
      'col.transit': 'Transit, h', 'col.status': 'Status', 'col.sender': 'Released by', 'col.driver': 'Driver', 'col.lab': 'Received at lab', 'col.note': 'Note',
      'col.hole': 'Hole', 'col.kind': 'Type', 'col.range': 'Number range', 'col.shipped': 'Shipped', 'col.recv': 'Received', 'col.gaps': 'Numbers not shipped', 'col.first': 'First', 'col.last': 'Last',
      'col.sample': 'Sample', 'col.value': 'Value', 'col.who': 'Recorded by', 'col.edit': '', 'col.type': 'Type', 'col.list': 'Samples', 'col.trip': 'Shipment', 'col.side': 'Where', 'col.dTime': 'Dispatched', 'col.rTime': 'Received',
      cooler: 'Cooler {0}', box: 'Box {0}', numC: 'No. {0}', noLabel: 'Unlabelled cooler', countOnly: 'no list, count only',
      'r.search': 'Search date, hole, sample, person', 'r.count': '{0} shipments', 'r.pick': 'Select a shipment in the list', 'r.keys': '↑ ↓ — next shipment',
      'd.hours': '{0} h', 'd.days': '{0} days', 'd.noR': 'No lab receipt record found', 'd.noD': 'No site dispatch record found',
      'd.missing': 'Dispatched but not received', 'd.extra': 'Received but not in the dispatch list', 'd.countDiff': 'Cooler sample counts differ', 'd.match': 'Dispatch and receipt lists match exactly ✓',
      'd.photosD': 'Photos at dispatch', 'd.photosR': 'Photos at receipt', 'd.sigs': 'Signatures', 'd.act': 'Transport form (PDF)', 'd.dup': 'Duplicate record', 'd.loc.site': 'site', 'd.loc.lab': 'lab', 'd.loc.none': 'no location',
      'd.recs': 'Records', 'ph.gen': 'General photo', 'ph.c': '{0} · photo', 'ph.loading': 'Loading…', 'ph.err': 'Photo did not load', 'ph.open': 'Download full size', 'ph.n': '{0} of {1}', 'ph.none': 'No photos attached',
      'sig.released_by': 'Released by', 'sig.received_by': 'Received by', 'sig.approved_by': 'Approved by', edit: 'Edit ↗',
      'h.search': 'Search a sample number or hole (e.g. OBH_26142-GT-045)', 'h.found': '{0} results', 'h.notFound': 'No sample “{0}” in the transport records.',
      'h.pick': 'Pick a hole', 'h.meta': '{0} samples · {1} shipments · {2} – {3}', 'h.grid': 'Shipment of every sample', 'h.gridSub': '· one cell per sample, in number order',
      'h.leg.recv': 'Received at the lab', 'h.leg.disp': 'Dispatched (receipt not confirmed)', 'h.leg.none': 'Not shipped', 'h.leg.multi': 'Shipped twice or more', 'h.trips': 'Shipments of this hole',
      'h.soil': 'Soil test pit', 'h.noNum': 'Samples without a number', 'h.gapsN': '{0} numbers', 'h.labOnly': 'Holes of the separate lab work are not listed.',
      'dq.total': 'Total issues', 'dq.ok': 'No issues found', 'sev.critical': 'Critical', 'sev.serious': 'Serious', 'sev.warning': 'Warning', 'sev.info': 'Info',
      'dq.norecv': 'Receipt not recorded', 'dq.norecv.w': 'Dispatched from site, but no lab receipt record with the same samples within 2 days.',
      'dq.missing': 'Dispatched samples missing at receipt', 'dq.missing.w': 'Samples in the dispatch list are not in the receipt list.',
      'dq.extra': 'Received samples not dispatched', 'dq.extra.w': 'The receipt list has samples that were not in the dispatch list.',
      'dq.future': 'Date in the future', 'dq.future.w': 'The shipment date is after today.',
      'dq.count': 'Cooler sample count differs', 'dq.count.w': 'A cooler has a different count at dispatch and receipt, or the typed count differs from its list.',
      'dq.reship': 'Sample in another shipment too', 'dq.reship.w': 'The same sample number is listed in two different shipments.',
      'dq.order': 'Received before dispatched', 'dq.order.w': 'The receipt date and time is earlier than the dispatch — a date was probably entered wrongly.',
      'dq.nolist': 'Cooler sample list not scanned', 'dq.nolist.w': 'The cooler QR was scanned again instead of the sample list, or the list is empty — only a count was recorded.',
      'dq.swap': 'Sample list in the cooler field', 'dq.swap.w': 'The sample-list QR was scanned into the “Cooler” field (cooler number and list swapped).',
      'dq.tot': '“Total sample” field differs', 'dq.tot.w': 'The form’s “Total Sample” differs from the sum over the coolers.',
      'dq.ncool': '“Number of cooler” field differs', 'dq.ncool.w': 'The form’s “Number of Cooler” differs from the coolers recorded.',
      'dq.badtok': 'Unrecognised sample code', 'dq.badtok.w': 'The list contains text that is not a sample number (e.g. a barcode).',
      'dq.dup': 'Duplicate record', 'dq.dup.w': 'The same shipment was recorded twice on one side.',
      'dq.driver': 'Driver names differ', 'dq.driver.w': 'The driver who took the samples at site differs from the person who handed them to the lab.',
      'dq.nosig': 'Signature missing', 'dq.nosig.w': 'No signature attached for the person releasing or receiving.',
      'dq.nodate': 'Date empty', 'dq.nodate.w': '“Data and time” is empty — the entry date was used.',
      'dq.typed': 'Name typed by hand', 'dq.typed.w': '“Other” chosen and the name typed — one person may appear under several spellings. Consider adding the name to the list.',
      'dq.fmt': 'Non-standard sample code', 'dq.fmt.w': 'E.g. “WTSBH-25226 GT-001” — corrected on reading. Standard form: WTSBH_25226-GT-001.',
      'dq.late': 'Entered late', 'dq.late.w': 'Entered more than 1 day after the shipment (site/lab cannot be told from its location).',
      'dq.noloc': 'Record without location', 'dq.noloc.w': 'GPS location empty — site or lab was inferred from the sample lists.',
      'exp.btn': 'Download report', 'exp.title': 'Download report', 'exp.fmt': 'File type', cancel: 'Cancel', 'exp.go': 'Download', 'exp.busy': 'Preparing…', 'exp.done': 'Downloaded ✓', 'exp.err': 'Error: {0}',
      'exp.pdf': 'Report with charts and tables, for printing', 'exp.docx': 'Editable report with chart images', 'exp.xlsx': 'Charts + all tables, every sample', 'exp.csv': 'One sample per row, for other software',
      'exp.png': 'One-page image: figures and charts', 'exp.svg': 'Same image as vector',
      'exp.scope': 'Current filters: {0} – {1}, {2} shipments, {3} samples.',
      'rep.title': 'Sample transport report', 'rep.period': 'Period', 'rep.made': 'Prepared', 'rep.by': 'Prepared by', 'rep.filter': 'Filters', 'rep.sum': 'Summary',
      'rep.tTrips': 'Shipments', 'rep.tCont': 'Coolers', 'rep.tHoles': 'By hole', 'rep.tDiff': 'Discrepancies', 'rep.tSamples': 'Every sample', 'rep.tDq': 'Data quality',
      'rep.cVol': 'Figure 1. Samples shipped', 'rep.cHoles': 'Figure 2. By hole', 'rep.cTransit': 'Figure 3. Transit time',
      'rep.more': '… {0} rows in total, all in the Excel report', 'rep.xMain': 'Summary', 'rep.diffType': 'Discrepancy',
      'act.title': 'SAMPLE TRANSPORT FORM', 'act.sub': 'Chain of custody', 'act.no': 'Shipment No. {0}', 'act.info': 'General', 'act.cont': 'Coolers',
      'act.total': 'Total', 'act.sign': 'Hand-over', 'act.noSig': '(no signature attached)', 'act.made': 'Prepared: {0} · RegaPro · ETT Underground Mine Geotechnical Investigation', 'act.diff': 'Discrepancies', 'act.none': 'None',
      'act.dT': 'Dispatched', 'act.rT': 'Received', 'act.holes': 'Holes', 'act.nC': 'Coolers', 'act.nS': 'Samples (dispatched / received)',
      'signin.h': 'Sign-in required', 'signin.btn': 'Sign in',
      'err.lib': 'A required library did not load. Check the connection and reload.', 'err.load': 'Could not load the data: {0}', 'err.signin': 'Sign-in failed: {0}',
      wd: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], wd2: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], prev: '‹ Previous', next: 'Next ›'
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
  // dataviz: категорийн өнгө тогтсон дарааллаар; төлөвийн өнгө — тусдаа (good/serious/critical)
  const KINDS = [{ k: 'rock', c: '#257de0' }, { k: 'soil', c: '#f47230' }, { k: 'other', c: '#9aa4ad' }];
  const KC = Object.fromEntries(KINDS.map((x) => [x.k, x.c]));
  const STATUSES = ['ok', 'diff', 'transit', 'norecv', 'single'];
  const ST_C = { ok: '#2e8540', diff: '#f18a59', transit: '#257de0', norecv: '#dc3c3d', single: '#9aa4ad' };
  const GRID_C = { recv: '#2e8540', disp: '#f2a600', none: '#e6eaee', multi: '#dc3c3d' };
  const LAB_ONLY = new Set(window.ETT_LAB_ONLY_HOLES || []);

  /* ---------------- Төлөв ---------------- */
  let API = null, RECS = [], TRIPS = [], FTRIPS = [], SAMP = new Map(), HOLES = [], DATA_MIN = null, DATA_MAX = null, LAST = 0, USER = '';
  const ATT = new Map(); let ATT_DONE = false; const ATT_MISS = new Set();
  const BLOBS = new Map();
  const F = { preset: 'all', from: null, to: null, exKind: new Set(), exSt: new Set() };
  let TAB = 'overview', SELTRIP = null, SELHOLE = null;
  const SS = { q: '', hq: '' };

  /* ---------------- Дээжийн код, сав ---------------- */
  const pad3 = (n) => String(n).padStart(3, '0');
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
  // Хөрсний шурфуудыг (TP1_11_21 …) нэг бүлэг (TP1) болгон харуулна
  // ЭТТ-ийн нэмэлт захиалгын олон жижиг цооногийг (ETSBH_GTE_26201 …) мөн нэг бүлэг болгоно
  const grpOf = (s) => s.kind === 'soil' ? ((/^(TP\d+)/.exec(s.hole) || [0, s.hole])[1]) : /_GTE_\d+$/.test(s.hole) ? s.hole.replace(/_\d+$/, '') : s.hole;
  const holeLbl = (h) => h.kind === 'soil' ? h.hole + ' · ' + t('kind.soil').toLowerCase() : h.hole;
  const isGroup = (h) => h.kind === 'soil' || /_GTE$/.test(h.hole);
  function buildIndex() {
    SAMP = new Map();
    TRIPS.forEach((T) => {
      T.conts.forEach((c) => c.ids.forEach((id) => {
        const p = parseTok(id); if (!p || p.bad || p.label) return;
        const o = SAMP.get(id) || { id, hole: p.hole, n: p.n, kind: p.kind, hits: [] };
        o.hits.push({ T, c, d: T.sD.ids.has(id), r: T.sR.ids.has(id) }); SAMP.set(id, o);
      }));
    });
    const hm = new Map();
    SAMP.forEach((s) => {
      if (LAB_ONLY.has(s.hole)) return;
      const g = grpOf(s), h = hm.get(g) || { hole: g, kind: s.kind, samples: [], trips: new Set() };
      h.samples.push(s); s.hits.forEach((x) => h.trips.add(x.T)); hm.set(g, h);
    });
    HOLES = [...hm.values()].map((h) => {
      const nums = isGroup(h) ? [] : h.samples.filter((s) => s.n != null).map((s) => s.n), mx = nums.length ? Math.max(...nums) : 0;
      const have = new Set(nums), gaps = [];
      if (mx && mx <= 3000) for (let i = 1; i <= mx; i++) if (!have.has(i)) gaps.push(i);
      const trips = [...h.trips].sort((a, b) => a.ms - b.ms);
      const conf = (s) => s.hits.some((x) => x.r && x.T.R.length);
      return Object.assign(h, { trips, n: h.samples.length, nRecv: h.samples.filter(conf).length, nMulti: h.samples.filter((s) => new Set(s.hits.map((x) => x.T)).size > 1).length,
        min: nums.length ? Math.min(...nums) : null, max: mx || null, gaps, first: trips[0].date, last: trips[trips.length - 1].date, lastMs: trips[trips.length - 1].ms });
    }).sort((a, b) => b.lastMs - a.lastMs || a.hole.localeCompare(b.hole));
  }
  // Дугааруудыг товчлох: OBH_26142 · GT-040…053, 055
  function compress(ids, max) {
    const groups = new Map(), raw = [];
    ids.forEach((id) => { const p = parseTok(id); if (p && !p.bad && p.n != null && /-GT-\d+$|-S-\d+$|_GTE_\d+-\d+$/.test(p.id)) { const pre = p.id.replace(/\d+$/, ''); if (!groups.has(pre)) groups.set(pre, { hole: p.hole, pre, ns: [] }); groups.get(pre).ns.push(p.n); } else raw.push(id); });
    const out = [];
    [...groups.values()].sort((a, b) => a.pre.localeCompare(b.pre)).forEach((g) => {
      const ns = uniq(g.ns).sort((a, b) => a - b), w = g.pre.endsWith('-S-') ? 2 : 3, pp = (n) => String(n).padStart(w, '0'), parts = [];
      for (let i = 0; i < ns.length;) { let j = i; while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++; parts.push(j > i ? pp(ns[i]) + '–' + pp(ns[j]) : pp(ns[i])); i = j + 1; }
      const suf = g.pre.slice(g.hole.length).replace(/^[-_]/, '');
      out.push(g.hole + ' · ' + suf + parts.join(', '));
    });
    const s = out.concat(raw).join('; ');
    return max && s.length > max ? s.slice(0, max - 1) + '…' : s;
  }

  /* ---------------- Өгөгдөл ачаалах ---------------- */
  async function queryAll(url, params) {
    let off = 0, all = [];
    for (let guard = 0; guard < 60; guard++) {
      const d = await API.query(url, Object.assign({ where: '1=1', orderByFields: 'objectid', resultOffset: off, resultRecordCount: 2000 }, params));
      if (d.error) throw new Error(d.error.message || 'query');
      const feats = d.features || [];
      all = all.concat(feats);
      if (!d.exceededTransferLimit || !feats.length) break;
      off += feats.length;
    }
    return all;
  }
  function ingest(rows) {
    RECS = rows.map(parseRec).filter((r) => r.ms);
    TRIPS = buildTrips(RECS);
    buildIndex();
    const ds = TRIPS.map((T) => T.date).sort();
    DATA_MIN = ds[0] || null; DATA_MAX = ds[ds.length - 1] || null;
    const today = ubDate(Date.now()); if (DATA_MAX && DATA_MAX > today) DATA_MAX = today;
    LAST = Date.now(); ISSUE_CACHE = null;
  }
  async function loadData(isRefresh) {
    const main = $('main'); if (isRefresh) main.classList.add('busy');
    $('refreshBtn').disabled = true;
    try {
      const rows = await queryAll(CONFIG.svc, { outFields: '*', returnGeometry: true, outSR: 4326 });
      ingest(rows);
      if (!F.from || F.preset !== 'custom') setPreset(F.preset === 'custom' ? 'all' : F.preset);
      showError(''); $('loading').style.display = 'none';
      renderFilters(); update(); deepGo();
      if (ADMIN && WANT_DQ) setTab('dq', true);
      ATT_DONE = false; loadAttachments().then(() => { ATT_DONE = true; ISSUE_CACHE = null; renderTab(); });
    } catch (e) { showError(t('err.load', (e && e.message) || e)); }
    finally { main.classList.remove('busy'); $('refreshBtn').disabled = false; }
  }
  const kwRank = (k) => k === 'photo' ? 0 : /^cooler_(\d+)_photo$/.test(k) ? +/(\d+)/.exec(k)[1] : 100;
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
  const isSig = (p) => /^(released_by|received_by|approved_by)$/.test(p.kw);
  const photosOf = (r) => (ATT.get(r.oid) || []).filter((p) => !isSig(p));
  const sigsOf = (r) => (ATT.get(r.oid) || []).filter(isSig);
  function phLbl(p, r) {
    const m = /^cooler_(\d+)_photo$/.exec(p.kw || '');
    if (m && r) { const c = r.conts.find((x) => x.slot === +m[1]); return t('ph.c', c ? labTxt(c.lab) : t('cooler', m[1])); }
    return t('ph.gen');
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
    FTRIPS = TRIPS.filter((T) => T.date >= F.from && T.date <= F.to && !F.exKind.has(T.kind) && !F.exSt.has(T.status));
  }
  function chkRow(box, label, count, checked, onChange, color) {
    const lab = el('label', { class: 'chk' }, box);
    const cb = el('input', { type: 'checkbox' }, lab); cb.checked = checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    if (color) { const d = el('span', { class: 'dot' }, lab); d.style.background = color; d.style.borderRadius = '2px'; }
    el('span', null, lab, label);
    el('span', { class: 'meta' }, lab, fmtI(count));
  }
  function renderFilters() {
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    $('dFrom').min = $('dTo').min = DATA_MIN || ''; $('dFrom').max = $('dTo').max = DATA_MAX || '';
    const kc = new Map(); TRIPS.forEach((T) => kc.set(T.kind, (kc.get(T.kind) || 0) + 1));
    const kl = $('kindList'); kl.innerHTML = '';
    KINDS.filter((k) => kc.get(k.k)).forEach((k) => chkRow(kl, t('kind.' + k.k), kc.get(k.k), !F.exKind.has(k.k), (on) => { if (on) F.exKind.delete(k.k); else F.exKind.add(k.k); update(); }, k.c));
    const sc = new Map(); TRIPS.forEach((T) => sc.set(T.status, (sc.get(T.status) || 0) + 1));
    const sl = $('stList'); sl.innerHTML = '';
    STATUSES.filter((s) => sc.get(s)).forEach((s) => chkRow(sl, t('st.' + s), sc.get(s), !F.exSt.has(s), (on) => { if (on) F.exSt.delete(s); else F.exSt.add(s); update(); }, ST_C[s]));
  }
  function update() {
    compute();
    document.querySelectorAll('#presets button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.days === F.preset)));
    $('dFrom').value = F.from || ''; $('dTo').value = F.to || '';
    const lt = TRIPS[0];
    $('asof').textContent = lt ? t('asof', dt16(lt.dRec || lt.rRec), fmtI(RECS.length)) : '';
    $('updated').textContent = LAST ? t('updated', ubNow()) : '';
    renderTab();
  }

  /* ---------------- Табууд ---------------- */
  const TABS = ['overview', 'trips', 'holes', 'gps', 'dq'];
  let ADMIN = false, WANT_DQ = false;
  function setAdmin(v) {
    ADMIN = !!v; document.body.classList.toggle('is-admin', ADMIN);
    if (ADMIN && WANT_DQ && RECS.length) { setTab('dq'); return; }
    document.querySelectorAll('.gps-adm').forEach((e) => { e.hidden = !ADMIN; });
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
    if (name === 'gps') loadGps();
  }
  function renderTab() {
    if (!RECS.length) return;
    if (TAB === 'overview') renderOverview();
    else if (TAB === 'trips') renderTrips();
    else if (TAB === 'holes') renderHoles();
    else if (TAB === 'dq') renderDQ();
  }
  // Бусад хэрэгслээс ?trip= / ?hole= / ?sample= гэж ирсэн бол
  function deepGo() {
    const d = window.ETT && window.ETT.takeDeepLink && window.ETT.takeDeepLink(); if (!d) return;
    if (d.trip) { const T = TRIPS.find((x) => x.no === d.trip); if (T) { openTrip(T); return; } }
    if (d.sample) { setPreset('all'); F.exKind.clear(); F.exSt.clear(); renderFilters(); compute(); SS.hq = d.sample; $('sampSearch').value = d.sample; setTab('holes'); return; }
    if (d.hole && HOLES.some((h) => h.hole === d.hole)) { setPreset('all'); F.exKind.clear(); F.exSt.clear(); renderFilters(); compute(); SELHOLE = d.hole; setTab('holes'); }
  }
  function openTrip(T) { SELTRIP = T; if (!FTRIPS.includes(T)) { F.exKind.delete(T.kind); F.exSt.delete(T.status); if (T.date < F.from || T.date > F.to) setPreset('all'); renderFilters(); compute(); } setTab('trips'); }

  /* ---------------- Машины байршил (Wialon Locator) ----------------
     Locator холбоосыг кодод биш, ArcGIS-ийн ETT_config хүснэгтэд (түлхүүр wialon_locator) хадгална:
     зөвхөн нэвтэрсэн ЭТТ бүлгийн гишүүд уншина, админ солино. */
  const CFG_URL = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/ETT_config/FeatureServer/0';
  let GPS = { loaded: false, oid: null, url: '' };
  const okLocator = (u) => /^https:\/\/[a-z0-9.-]+\.(wialon\.com|wialon\.us|wialon\.org|gurtam\.com)\//i.test(u) || /^https:\/\/[a-z0-9.-]+\/locator\//i.test(u);
  function gpsShow() {
    const box = $('gpsFrameBox'), empty = $('gpsEmpty'), open = $('gpsOpen');
    if (GPS.url) {
      empty.hidden = true; box.hidden = false; open.hidden = false; open.href = GPS.url;
      const f = $('gpsFrame'); if (f.getAttribute('src') !== GPS.url) f.setAttribute('src', GPS.url);
    } else { box.hidden = true; open.hidden = true; empty.hidden = false; }
    $('gpsUrl').value = GPS.url;
  }
  function loadGps(force) {
    if ((GPS.loaded && !force) || !API) { if (GPS.loaded) gpsShow(); return; }
    API.query(CFG_URL, { where: "cfg_key = 'wialon_locator'", outFields: 'OBJECTID,cfg_value,EditDate', orderByFields: 'EditDate DESC', resultRecordCount: 1 }).then((d) => {
      const f = (d.features || [])[0]; GPS.loaded = true; GPS.oid = f ? f.attributes.OBJECTID : null; GPS.url = f ? (f.attributes.cfg_value || '') : '';
      gpsShow();
    }).catch(() => { $('gpsEmpty').hidden = false; $('gpsEmpty').textContent = LANG === 'en' ? 'Could not read the link.' : 'Холбоосыг уншиж чадсангүй.'; });
  }
  function wireGps() {
    $('gpsSave').addEventListener('click', () => {
      const v = $('gpsUrl').value.trim(), msg = $('gpsMsg');
      if (v && !okLocator(v)) { msg.textContent = LANG === 'en' ? 'Paste a Wialon Locator link (https://…).' : 'Wialon Locator-ын холбоос (https://…) оруулна уу.'; return; }
      const attrs = { cfg_key: 'wialon_locator', cfg_value: v, note: 'Wialon Locator — машины байршил' };
      const body = GPS.oid ? { updates: JSON.stringify([{ attributes: Object.assign({ OBJECTID: GPS.oid }, attrs) }]) } : { adds: JSON.stringify([{ attributes: attrs }]) };
      msg.textContent = LANG === 'en' ? 'Saving…' : 'Хадгалж байна…';
      API.post(CFG_URL + '/applyEdits', body).then((d) => {
        const r = (d.addResults && d.addResults[0]) || (d.updateResults && d.updateResults[0]);
        if (!r || !r.success) throw new Error((r && r.error && r.error.description) || 'applyEdits');
        if (d.addResults) GPS.oid = r.objectId; GPS.url = v; gpsShow();
        msg.textContent = LANG === 'en' ? 'Saved.' : 'Хадгалагдлаа.';
      }).catch((e) => { msg.textContent = (LANG === 'en' ? 'Not saved: ' : 'Хадгалагдсангүй: ') + (e.message || e); });
    });
    $('gpsReload').addEventListener('click', () => { const f = $('gpsFrame'); const u = GPS.url; if (u) { f.setAttribute('src', 'about:blank'); setTimeout(() => f.setAttribute('src', u), 50); } });
  }

  /* ---------------- Жижиг элементүүд ---------------- */
  function stChip(box, s, short) { return el('span', { class: 'stl st-' + s, style: '--c:' + ST_C[s] }, box, t('st.' + s + (short ? '.s' : ''))); }
  function kindDots(box, kn) { KINDS.forEach((k) => { if (kn[k.k]) { const s = el('span', { class: 'kd', title: t('kind.' + k.k) }, box); el('i', { style: 'background:' + k.c }, s); s.appendChild(document.createTextNode(fmtI(kn[k.k]))); } }); }
  function kpi(box, label, value, unit, lines, cls) {
    const c = el('div', { class: 'card kpi' + (cls ? ' ' + cls : '') }, box);
    el('div', { class: 'lbl' }, c, label);
    const v = el('div', { class: 'val' }, c, value); if (unit) el('small', null, v, unit);
    (lines || []).forEach((l) => el('div', { class: 'sub2' }, c, l));
    return c;
  }
  const holesTxt = (T, max) => { const h = T.holeG; return h.length ? (h.length > (max || 3) ? h.slice(0, max || 3).join(', ') + ' +' + (h.length - (max || 3)) : h.join(', ')) : '–'; };

  /* ---------------- Графикууд (хуудас ба тайланд нийтлэг) ---------------- */
  const tx = (svg, x, y, s, o) => S('text', Object.assign({ x, y, 'font-size': 11, fill: '#5b6670', 'font-family': FONT_SVG }, o || {}), svg, s);
  function volBins(trips, from, to) {
    const days = dayDiff(from, to) + 1, unit = days <= 45 ? 'day' : days <= 430 ? 'week' : 'month';
    const keyOf = (d) => unit === 'day' ? d : unit === 'week' ? weekStart(d) : d.slice(0, 7) + '-01';
    const bins = []; let d = keyOf(from);
    for (let g = 0; d <= to && g < 800; g++) { bins.push({ k: d, rock: 0, soil: 0, other: 0, n: 0, trips: [] }); d = unit === 'day' ? addDays(d, 1) : unit === 'week' ? addDays(d, 7) : nextMonth(d); }
    const m = new Map(bins.map((b) => [b.k, b]));
    trips.forEach((T) => { const b = m.get(keyOf(T.date)); if (!b) return; KINDS.forEach((k) => { b[k.k] += T.kindN[k.k]; }); b.n += T.nShip || 0; b.trips.push(T); });
    return { unit, bins };
  }
  const binLbl = (unit, k) => unit === 'month' ? fmtMonth(k) : fmtDate(k, 'short');
  // Тээвэрлэсэн дээж: багана (дээжийн төрлөөр давхарласан), 2px завсар
  function volChart(o) {
    const W = o.W, exp = !!o.exp, H = o.H, { unit, bins } = o.vb;
    const m = { l: 46, r: 12, t: exp ? 44 : 12, b: exp ? 46 : 28 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const mx = Math.max(1, ...bins.map((b) => b.n)), ny = nice(0, mx, 5), y = (v) => m.t + ph - v / ny.hi * ph;
    const band = pw / Math.max(1, bins.length), bw = Math.max(2, Math.min(34, band * 0.72));
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.vol') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title || t('c.vol'), { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); if (o.sub) tx(svg, W - m.r, 24, o.sub, { 'text-anchor': 'end' }); }
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    let lastLx = -1e9; const minGap = unit === 'month' ? 56 : 44;
    bins.forEach((b, i) => {
      const cx = m.l + band * i + band / 2, x0 = cx - bw / 2;
      if (cx - lastLx > minGap) { tx(svg, cx, m.t + ph + 16, binLbl(unit, b.k), { 'text-anchor': 'middle', 'font-size': 10.5 }); lastLx = cx; }
      let acc = 0; const segs = KINDS.filter((k) => b[k.k] > 0);
      segs.forEach((k, j) => {
        const v = b[k.k], y1 = y(acc + v), y0 = y(acc), h = Math.max(0, y0 - y1 - (j ? 2 : 0));
        const top = j === segs.length - 1;
        S('path', { d: top ? colPath(x0, y1, bw, h, Math.min(4, bw / 2)) : `M${x0},${y1}h${bw}v${h}h${-bw}Z`, fill: k.c }, svg);
        acc += v;
      });
      if (!exp) {
        const hit = S('rect', { x: m.l + band * i, y: m.t, width: band, height: ph, fill: 'transparent', tabindex: b.trips.length ? 0 : null }, svg);
        bindTip(hit, (T) => {
          tipHead(T, unit === 'day' ? fmtDate(b.k) + ' · ' + t('wd')[weekday(b.k)] : unit === 'week' ? fmtDate(b.k) + ' – ' + fmtDate(addDays(b.k, 6)) : fmtMonth(b.k));
          tipRow(T, null, fmtI(b.n), t('c.n') + ' · ' + fmtI(b.trips.length) + ' ' + t('c.trips'));
          KINDS.forEach((k) => { if (b[k.k]) tipRow(T, k.c, fmtI(b[k.k]), t('kind.' + k.k)); });
          if (b.trips.length) { tipSep(T); b.trips.slice().sort((p, q) => p.ms - q.ms).slice(0, 8).forEach((x) => tipRow(T, ST_C[x.status], fmtDate(x.date, 'short'), holesTxt(x, 2) + ' · ' + fmtI(x.nShip))); }
        });
        if (b.trips.length === 1) hit.addEventListener('click', () => openTrip(b.trips[0]));
        else if (b.trips.length) hit.addEventListener('click', () => { SS.q = ''; openTrip(b.trips.slice().sort((p, q) => q.ms - p.ms)[0]); });
        hit.style.cursor = b.trips.length ? 'pointer' : 'default';
      }
    });
    if (exp) { let lx = m.l; KINDS.forEach((k) => { if (!bins.some((b) => b[k.k])) return; S('rect', { x: lx, y: H - 18, width: 11, height: 11, rx: 2, fill: k.c }, svg); tx(svg, lx + 16, H - 8, t('kind.' + k.k), { fill: '#191919' }); lx += 110; }); }
    return svg;
  }
  // Цооног бүрээр: хэвтээ багана — бараан: хүлээн авсан нь батлагдсан, цайвар: баталгаажаагүй
  function holeChart(rows, o) {
    const W = o.W, exp = !!o.exp, rowH = 26, lw = Math.min(150, W * 0.3), rw = 64;
    const m = { t: exp ? 44 : 6, b: exp ? 30 : 6 }, H = m.t + rows.length * rowH + m.b, pw = W - lw - rw - 10;
    const mx = Math.max(1, ...rows.map((r) => r.n)), x = (v) => lw + v / mx * pw;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.holes') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title || t('c.holes'), { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); }
    rows.forEach((r, i) => {
      const yy = m.t + i * rowH, g = S('g', { tabindex: exp ? null : 0, style: exp ? null : 'cursor:pointer' }, svg), c = KC[r.kind] || KC.other;
      tx(g, lw - 8, yy + rowH / 2 + 4, holeLbl(r), { 'text-anchor': 'end', fill: '#191919', 'font-size': 12 });
      const bh = 14, by = yy + (rowH - bh) / 2;
      S('path', { d: barPath(lw, by, Math.max(2, x(r.n) - lw), bh, 4), fill: c, opacity: 0.3 }, g);
      if (r.nRecv) S('path', { d: r.nRecv >= r.n ? barPath(lw, by, Math.max(2, x(r.n) - lw), bh, 4) : `M${lw},${by}h${Math.max(1, x(r.nRecv) - lw - 2)}v${bh}h${-Math.max(1, x(r.nRecv) - lw - 2)}Z`, fill: c }, g);
      tx(g, x(r.n) + 6, yy + rowH / 2 + 4, fmtI(r.n), { fill: '#191919', 'font-size': 12, 'font-weight': 600 });
      if (!exp) {
        S('rect', { x: 0, y: yy, width: W, height: rowH, fill: 'transparent' }, g);
        bindTip(g, (T) => { tipHead(T, holeLbl(r)); tipRow(T, c, fmtI(r.n), t('c.n')); tipRow(T, c, fmtI(r.nRecv), t('c.recvPart')); if (r.n - r.nRecv) tipRow(T, null, fmtI(r.n - r.nRecv), t('c.unconf')); tipRow(T, null, fmtI(r.trips.length), t('c.trips')); tipRow(T, null, fmtDate(r.first) + ' – ' + fmtDate(r.last), ''); });
        g.addEventListener('click', () => { SELHOLE = r.hole; setTab('holes'); });
      }
    });
    if (exp) { let lx = lw; S('rect', { x: lx, y: H - 18, width: 11, height: 11, rx: 2, fill: KC.rock }, svg); tx(svg, lx + 16, H - 8, t('c.recvPart'), { fill: '#191919' }); lx += 190; S('rect', { x: lx, y: H - 18, width: 11, height: 11, rx: 2, fill: KC.rock, opacity: 0.3 }, svg); tx(svg, lx + 16, H - 8, t('c.unconf'), { fill: '#191919' }); }
    return svg;
  }
  // Замын хугацаа: тээвэрлэлт бүр цэг, медианы тасархай шугам
  function transitChart(trips, o) {
    const W = o.W, H = o.H, exp = !!o.exp, pts = trips.filter((T) => T.transitH != null && T.transitH >= 0).sort((a, b) => a.ms - b.ms);
    const m = { l: 40, r: 14, t: exp ? 44 : 12, b: 28 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': o.title || t('c.transit') });
    if (exp) { S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg); tx(svg, 16, 24, o.title || t('c.transit'), { 'font-size': 15, 'font-weight': 700, fill: '#0c2839' }); }
    if (!pts.length) { tx(svg, W / 2, m.t + ph / 2, t('noData'), { 'text-anchor': 'middle' }); return svg; }
    const a = toMs(o.from) - 0.5 * DAY, b = toMs(o.to) + 1.5 * DAY, x = (ms) => m.l + (ms + CONFIG.tzOffsetH * 3600e3 - a) / (b - a) * pw;
    const ny = nice(0, Math.max(12, ...pts.map((p) => p.transitH)), 5), y = (v) => m.t + ph - v / ny.hi * ph;
    ny.ticks.forEach((v) => { S('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v === 0 ? '#c2c2c2' : '#ececec', 'shape-rendering': 'crispEdges' }, svg); tx(svg, m.l - 6, y(v) + 4, fmtI(v), { 'text-anchor': 'end' }); });
    tx(svg, 11, m.t + ph / 2, t('u.h'), { 'text-anchor': 'middle', 'font-size': 10.5, transform: `rotate(-90 11 ${m.t + ph / 2})` });
    const days = dayDiff(o.from, o.to); let lastLx = -1e9;
    for (let d = days > 120 ? o.from.slice(0, 8) + '01' : weekStart(o.from); d <= o.to; d = days > 120 ? nextMonth(d) : addDays(d, days > 40 ? 14 : 7)) {
      const xx = x(toMs(d) - CONFIG.tzOffsetH * 3600e3); if (xx < m.l || xx > W - m.r) continue;
      if (xx - lastLx > 50) { tx(svg, xx, H - 9, days > 120 ? fmtMonth(d) : fmtDate(d, 'short'), { 'text-anchor': 'middle', 'font-size': 10.5 }); lastLx = xx; }
    }
    const md = median(pts.map((p) => p.transitH));
    S('line', { x1: m.l, x2: W - m.r, y1: y(md), y2: y(md), stroke: '#0c2839', 'stroke-dasharray': '5 4', 'stroke-width': 1.2 }, svg);
    tx(svg, m.l + 6, y(md) - 6, t('c.median', fmtH(md)), { fill: '#0c2839', 'font-weight': 600, stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' });
    pts.forEach((T) => {
      const c = S('circle', { cx: x(T.ms), cy: y(T.transitH), r: 4.5, fill: ST_C[T.status], stroke: '#fff', 'stroke-width': 1.4, tabindex: exp ? null : 0, style: exp ? null : 'cursor:pointer' }, svg);
      if (!exp) { bindTip(c, (TT) => { tipHead(TT, fmtDate(T.date) + ' · ' + holesTxt(T, 3)); tipRow(TT, ST_C[T.status], t('d.hours', fmtH(T.transitH)), t('st.' + T.status)); tipRow(TT, null, dt16(T.dRec) + ' → ' + dt16(T.rRec), ''); }); c.addEventListener('click', () => openTrip(T)); }
    });
    if (exp) { let lx = m.l + 4; STATUSES.forEach((s) => { if (!pts.some((p) => p.status === s)) return; S('circle', { cx: lx + 5, cy: m.t - 14, r: 4.5, fill: ST_C[s] }, svg); tx(svg, lx + 14, m.t - 10, t('st.' + s), { fill: '#191919' }); lx += 150; }); }
    return svg;
  }
  // Цооногийн дээж бүрийн нүд (дугаарын дарааллаар)
  function sampleGrid(h, W) {
    const nums = new Map(); h.samples.forEach((s) => { if (s.n != null) nums.set(s.n, s); });
    const mx = h.max || 0; if (!mx) return null;
    const cols = W < 520 ? 10 : 25, cs = Math.max(12, Math.min(22, Math.floor((W - 46) / cols) - 3)), gap = 3, rows = Math.ceil(mx / cols);
    const top = 6, H = top + rows * (cs + gap) + 4;
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': t('h.grid') });
    for (let i = 1; i <= mx; i++) {
      const r = Math.floor((i - 1) / cols), c = (i - 1) % cols, xx = 40 + c * (cs + gap), yy = top + r * (cs + gap), s = nums.get(i);
      if (c === 0) tx(svg, 34, yy + cs - 3, String(i), { 'text-anchor': 'end', 'font-size': 10 });
      const st = !s ? 'none' : s.hits.some((x) => x.r && x.T.R.length) ? 'recv' : 'disp', multi = s && new Set(s.hits.map((x) => x.T)).size > 1;
      const cell = S('rect', { x: xx, y: yy, width: cs, height: cs, rx: 3, fill: GRID_C[st], stroke: multi ? GRID_C.multi : null, 'stroke-width': multi ? 2 : null, tabindex: s ? 0 : null, style: s ? 'cursor:pointer' : null }, svg);
      bindTip(cell, (T) => {
        tipHead(T, s ? s.id : h.hole + ' · ' + pad3(i));
        if (!s) { tipRow(T, GRID_C.none, t('h.leg.none'), ''); return; }
        s.hits.forEach((x) => tipRow(T, ST_C[x.T.status], fmtDate(x.T.date), labTxt(x.c.lab) + ' · ' + (x.r ? t('side.R') : t('side.D'))));
      });
      if (s) cell.addEventListener('click', () => openTrip(s.hits[s.hits.length - 1].T));
    }
    return svg;
  }

  /* ---------------- 1. Тойм ---------------- */
  function sumOf(trips) {
    const n = trips.reduce((a, T) => a + (T.nShip || 0), 0), kn = { rock: 0, soil: 0, other: 0 };
    trips.forEach((T) => KINDS.forEach((k) => { kn[k.k] += T.kindN[k.k]; }));
    const chk = trips.filter((T) => T.D.length && T.R.length && T.sD.ids.size && T.sR.ids.size);
    const chkN = chk.reduce((a, T) => a + T.sD.ids.size, 0), recvN = chk.reduce((a, T) => a + [...T.sD.ids].filter((x) => T.sR.ids.has(x)).length, 0);
    const tr = trips.map((T) => T.transitH).filter((v) => v != null && v >= 0);
    const nC = trips.reduce((a, T) => a + T.nCont, 0);
    return { n, kn, chkN, recvN, tr, md: median(tr), nC, diff: trips.filter((T) => T.status === 'diff').length, norecv: trips.filter((T) => T.status === 'norecv').length, transit: trips.filter((T) => T.status === 'transit').length };
  }
  function renderOverview() {
    const box = $('kpis'); box.innerHTML = '';
    const s = sumOf(FTRIPS), lt = FTRIPS[0];
    kpi(box, t('k.trips'), fmtI(FTRIPS.length), '', [lt ? t('k.tripsSub', fmtDate(lt.date)) : '–']);
    const kl = KINDS.filter((k) => s.kn[k.k]).map((k) => t('kind.' + k.k) + ' ' + fmtI(s.kn[k.k])).join(' · ');
    kpi(box, t('k.samples'), fmtI(s.n), t('u.pcs'), [kl || '–'], 'hero');
    kpi(box, t('k.recv'), pctF(s.recvN, s.chkN), '', [t('k.recvSub', fmtI(s.chkN))], s.chkN && s.recvN < s.chkN ? 'warn' : s.chkN ? 'good' : null);
    kpi(box, t('k.cont'), fmtI(s.nC), '', [t('k.contSub', FTRIPS.length ? fmt(s.nC / FTRIPS.length, 1) : '–')]);
    kpi(box, t('k.transit'), fmtH(s.md), t('u.h'), [s.tr.length ? t('k.transitSub', fmtH(Math.min(...s.tr)), fmtH(Math.max(...s.tr))) : '–']);
    kpi(box, t('k.attn'), fmtI(s.diff + s.norecv), '', [t('k.attnSub', fmtI(s.diff), fmtI(s.norecv))], s.diff + s.norecv ? 'bad' : 'good');
    renderRecent();
    const vh = $('volChart'); vh.innerHTML = '';
    const vb = volBins(FTRIPS, F.from, F.to); $('volSub').textContent = t('c.volSub.' + vb.unit);
    if (!FTRIPS.length) el('div', { class: 'empty' }, vh, t('noData'));
    else vh.appendChild(volChart({ W: Math.max(360, vh.clientWidth || 800), H: 380, vb }));
    const vl = $('volLegend'); vl.innerHTML = ''; KINDS.forEach((k) => { if (!s.kn[k.k]) return; const sp = el('span', { class: 'lgs' }, vl); el('i', { style: 'background:' + k.c }, sp); sp.appendChild(document.createTextNode(t('kind.' + k.k))); });
    const hh = $('holeChart'); hh.innerHTML = '';
    const hr = holeRows(FTRIPS).slice(0, 14);
    if (!hr.length) el('div', { class: 'empty' }, hh, t('noData')); else hh.appendChild(holeChart(hr, { W: Math.max(320, hh.clientWidth || 520) }));
    const th = $('transitChart'); th.innerHTML = '';
    th.appendChild(transitChart(FTRIPS, { W: Math.max(320, th.clientWidth || 520), H: 260, from: F.from, to: F.to }));
  }
  // Сонгосон тээвэрлэлтүүдэд хамаарах цооногийн тоо (шүүлтүүрээр)
  function holeRows(trips) {
    const set = new Set(trips), m = new Map();
    SAMP.forEach((s) => {
      if (LAB_ONLY.has(s.hole)) return;
      const hits = s.hits.filter((x) => set.has(x.T)); if (!hits.length) return;
      const g = grpOf(s), o = m.get(g) || { hole: g, kind: s.kind, n: 0, nRecv: 0, trips: new Set(), first: null, last: null, lastMs: 0 };
      o.n++; if (hits.some((x) => x.r && x.T.R.length)) o.nRecv++;
      hits.forEach((x) => { o.trips.add(x.T); if (!o.first || x.T.date < o.first) o.first = x.T.date; if (!o.last || x.T.date > o.last) o.last = x.T.date; o.lastMs = Math.max(o.lastMs, x.T.ms); });
      m.set(g, o);
    });
    return [...m.values()].map((o) => Object.assign(o, { trips: [...o.trips] })).sort((a, b) => b.lastMs - a.lastMs || a.hole.localeCompare(b.hole));
  }
  function renderRecent() {
    const host = $('recent'); host.innerHTML = '';
    if (!FTRIPS.length) { el('div', { class: 'empty' }, host, t('noData')); return; }
    const ul = el('ul', { class: 'tlist' }, host);
    FTRIPS.slice(0, 6).forEach((T) => {
      const li = el('li', null, ul), b = el('button', { type: 'button' }, li);
      const d = el('span', { class: 'tdt' }, b); el('b', null, d, fmtDate(T.date)); el('small', null, d, t('wd')[weekday(T.date)]);
      const mid = el('span', { class: 'tmid' }, b); el('b', null, mid, holesTxt(T, 3));
      el('small', null, mid, [fmtI(T.nCont) + ' ' + t('col.cont').toLowerCase(), T.transitH != null ? t('d.hours', fmtH(T.transitH)) : null, T.driver].filter(Boolean).join(' · '));
      const n = el('span', { class: 'tn' }, b); el('b', null, n, fmtI(T.nShip)); el('small', null, n, t('c.n'));
      const st = el('span', { class: 'tst' }, b); stChip(st, T.status, true);
      b.addEventListener('click', () => openTrip(T));
    });
    const more = el('button', { type: 'button', class: 'linkbtn more' }, host, t('c.all')); more.addEventListener('click', () => setTab('trips'));
  }

  /* ---------------- 2. Тээвэрлэлт ---------------- */
  const WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1101px)') : { matches: true };
  let CUR = null;
  function tripRows() {
    const q = SS.q.trim().toLowerCase(), toks = q ? q.split(/\s+/) : [];
    let rows = FTRIPS;
    if (toks.length) rows = rows.filter((T) => { const s = [T.date, fmtDate(T.date), T.holes.join(' '), T.sender, T.driver, T.labRcv, T.notes.join(' '), t('st.' + T.status), T.conts.map((c) => labTxt(c.lab)).join(' '), T.ids.join(' ')].join(' ').toLowerCase(); return toks.every((k) => s.includes(k)); });
    return rows;
  }
  function renderTrips() {
    const rows = tripRows(), issues = issuesByTrip();
    $('tripSub').textContent = '· ' + t('r.count', fmtI(rows.length));
    const wrap = $('tripTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('tripPv').innerHTML = ''; CUR = null; return; }
    CUR = { rows };
    if (!SELTRIP || !rows.includes(SELTRIP)) SELTRIP = rows[0];
    const tb = el('table', { class: 'tbl ttbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.date'], ['col.holes'], ['col.samples', 1], ['col.transit', 1, 'opt'], ['col.status']].forEach(([k, n, o]) => el('th', { scope: 'col', class: [n ? 'num' : '', o || ''].join(' ').trim() || null }, thr, t(k)));
    const body = el('tbody', null, tb);
    rows.forEach((T, i) => {
      const tr = el('tr', { 'data-i': i, class: T === SELTRIP ? 'sel' : null, tabindex: -1 }, body);
      const td = el('td', { class: 'id' }, tr); el('span', null, td, fmtDate(T.date)); el('span', { class: 'rno' }, td, ' ' + (T.dRec || T.rRec).iso.slice(11, 16));
      if (ADMIN && issues.has(T)) el('span', { class: 'flag', title: issues.get(T).join(' · ') }, td, '!');
      el('span', { class: 'sub dc' }, td, t('wd')[weekday(T.date)]);
      const th = el('td', null, tr); el('span', { class: 'hl' }, th, holesTxt(T, 2)); const kd = el('span', { class: 'sub' }, th); kindDots(kd, T.kindN); kd.appendChild(document.createTextNode(fmtI(T.nCont) + ' ' + t('col.cont').toLowerCase()));
      const tn = el('td', { class: 'num' }, tr); el('b', null, tn, fmtI(T.nShip));
      if (T.nD != null && T.nR != null && T.nD !== T.nR) el('span', { class: 'sub bad' }, tn, '→ ' + fmtI(T.nR));
      el('td', { class: 'num opt' }, tr, T.transitH != null ? fmtH(T.transitH) : '–');
      stChip(el('td', null, tr), T.status, true);
    });
    body.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-i]'); if (!tr || e.target.closest('a,button')) return; selectTrip(rows[+tr.dataset.i], false); });
    renderDetail(SELTRIP);
    requestAnimationFrame(() => { const tr = document.querySelector('#tripTbl tbody tr.sel'); if (tr) scrollIntoList(tr); });
  }
  function scrollIntoList(tr) { const w = $('tripTbl'), b = tr.getBoundingClientRect(), wb = w.getBoundingClientRect(); if (b.top < wb.top + 34) w.scrollTop -= wb.top + 34 - b.top; else if (b.bottom > wb.bottom) w.scrollTop += b.bottom - wb.bottom; }
  function selectTrip(T, scroll) {
    if (!CUR) return; SELTRIP = T;
    document.querySelectorAll('#tripTbl tbody tr').forEach((tr) => tr.classList.toggle('sel', CUR.rows[+tr.dataset.i] === T));
    if (scroll) { const tr = document.querySelector('#tripTbl tbody tr.sel'); if (tr) scrollIntoList(tr); }
    renderDetail(T);
    if (!WIDE_MQ.matches) $('tripPv').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function onKey(e) {
    if (TAB !== 'trips' || !CUR || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    const tg = e.target; if (tg && tg.closest && tg.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const i = CUR.rows.indexOf(SELTRIP), j = i + (e.key === 'ArrowDown' ? 1 : -1);
    if (j >= 0 && j < CUR.rows.length) { e.preventDefault(); selectTrip(CUR.rows[j], true); }
  }
  const editUrl = (r) => `https://survey123.arcgis.com/share/${CONFIG.formItemId}?mode=edit&objectId=${r.oid}`;
  const locTxt = (r) => r.hint === 'site' ? t('d.loc.site') : r.hint === 'lab' ? t('d.loc.lab') : t('d.loc.none');
  function renderDetail(T) {
    const box = $('tripPv'); box.innerHTML = ''; box.className = 'tdet';
    if (!T) { box.classList.add('empty'); box.textContent = t('r.pick'); return; }
    const hd = el('div', { class: 'tdh' }, box);
    const h2 = el('div', { class: 'tdt1' }, hd); el('h3', null, h2, fmtDate(T.date) + ' · ' + t('wd')[weekday(T.date)]); stChip(h2, T.status);
    el('div', { class: 'tdsub' }, hd, T.holeG.join(', ') || '–');
    // Хүлээлцэх дараалал: талбай → жолооч → лаб
    const flow = el('div', { class: 'flow' }, box);
    const side = (rec, k, people) => {
      const c = el('div', { class: 'fcard' + (rec ? '' : ' miss') }, flow);
      el('div', { class: 'fl' }, c, t('side.' + k + 'l'));
      if (!rec) { el('div', { class: 'fv' }, c, '–'); el('div', { class: 'fs' }, c, t(k === 'D' ? 'd.noD' : 'd.noR')); return; }
      el('div', { class: 'fv' }, c, dt16(rec));
      people.forEach(([lbl, nm]) => { const p = el('div', { class: 'fp' }, c); el('span', null, p, lbl); el('b', null, p, nm || '–'); });
      el('div', { class: 'fs' }, c, fmtI(k === 'D' ? T.nD : T.nR) + ' ' + t('c.n') + ' · ' + locTxt(rec));
    };
    side(T.dRec, 'D', [[t('role.sender'), T.dRec && T.dRec.rel], [t('role.driver'), T.dRec && T.dRec.rcv]]);
    const ar = el('div', { class: 'farr' }, flow); el('span', null, ar, '→'); if (T.transitH != null) el('b', null, ar, t('d.hours', fmtH(T.transitH)));
    side(T.rRec, 'R', [[t('role.driver'), T.rRec && T.rRec.rel], [t('role.lab'), T.rRec && T.rRec.rcv]]);
    // Сав бүр
    const tw = el('div', { class: 'tblwrap ctw' }, box), tb = el('table', { class: 'tbl ctbl' }, tw), thr = el('tr', null, el('thead', null, tb));
    [['col.cont'], ['col.list'], ['col.nD', 1], ['col.nR', 1]].forEach(([k, n]) => el('th', { scope: 'col', class: n ? 'num' : null }, thr, t(k)));
    const bd = el('tbody', null, tb);
    T.conts.forEach((c) => {
      const tr = el('tr', { class: c.nD != null && c.nR != null && c.nD !== c.nR ? 'bad' : null }, bd);
      el('td', { class: 'cl' }, tr, labTxt(c.lab));
      const tl = el('td', { class: 'sl' }, tr); if (c.ids.length) tl.textContent = compress(c.ids); else el('span', { class: 'mut' }, tl, t('countOnly'));
      el('td', { class: 'num' }, tr, c.nD != null ? fmtI(c.nD) : '–'); el('td', { class: 'num' }, tr, c.nR != null ? fmtI(c.nR) : '–');
    });
    const tf = el('tr', { class: 'tot' }, el('tfoot', null, tb)); el('td', null, tf, t('act.total')); el('td', null, tf, fmtI(T.nCont) + ' ' + t('col.cont').toLowerCase());
    el('td', { class: 'num' }, tf, T.nD != null ? fmtI(T.nD) : '–'); el('td', { class: 'num' }, tf, T.nR != null ? fmtI(T.nR) : '–');
    // Зөрүү
    if (T.D.length && T.R.length) {
      const dv = el('div', { class: 'diffs' }, box);
      if (!T.missing.length && !T.extra.length && !T.cdiff.length && T.nD === T.nR) el('div', { class: 'okline' }, dv, t('d.match'));
      if (T.missing.length) { const p = el('div', { class: 'dline bad' }, dv); el('b', null, p, t('d.missing') + ' (' + fmtI(T.missing.length) + '): '); p.appendChild(document.createTextNode(compress(T.missing, 400))); }
      if (T.extra.length) { const p = el('div', { class: 'dline warn' }, dv); el('b', null, p, t('d.extra') + ' (' + fmtI(T.extra.length) + '): '); p.appendChild(document.createTextNode(compress(T.extra, 400))); }
      if (T.cdiff.length) { const p = el('div', { class: 'dline warn' }, dv); el('b', null, p, t('d.countDiff') + ': '); p.appendChild(document.createTextNode(T.cdiff.map((c) => labTxt(c.lab) + ' ' + c.nD + '→' + c.nR).join(', '))); }
    }
    if (T.notes.length) T.notes.forEach((n) => el('p', { class: 'pnote' }, box, n));
    // Зураг, гарын үсэг
    const phs = (recs) => recs.flatMap((r) => photosOf(r).map((p) => ({ p, r, lbl: phLbl(p, r) })));
    [[T.D, 'd.photosD'], [T.R, 'd.photosR']].forEach(([recs, k]) => {
      if (!recs.length) return;
      const items = phs(recs), sec = el('div', { class: 'phsec' }, box); el('h4', null, sec, t(k) + (items.length ? ' · ' + fmtI(items.length) : ''));
      const st = el('div', { class: 'pgrid' }, sec);
      if (!items.length) { el('span', { class: 'mut' }, st, ATT_DONE ? t('ph.none') : t('ph.loading')); return; }
      items.forEach((it, i) => { const b = el('button', { type: 'button', class: 'pt', title: it.lbl }, st); lazyImg(b, it.p, 240); el('span', { class: 'k' }, b, it.lbl.replace(/ · .*$/, '')); b.addEventListener('click', () => openPhotos(items, i)); });
    });
    const sigs = T.recs.flatMap((r) => sigsOf(r).map((p) => ({ p, r, lbl: t('sig.' + p.kw) })));
    if (sigs.length) {
      const sec = el('div', { class: 'phsec' }, box); el('h4', null, sec, t('d.sigs'));
      const sg = el('div', { class: 'sgrid' }, sec);
      sigs.forEach((it, i) => { const b = el('button', { type: 'button', class: 'sg', title: it.lbl }, sg); const im = el('span', { class: 'sgi' }, b); lazyImg(im, it.p, 240); el('span', { class: 'sgl' }, b, it.lbl + ' · ' + (T.D.includes(it.r) ? t('side.D') : t('side.R'))); b.addEventListener('click', () => openPhotos(sigs, i)); });
    }
    const act = el('div', { class: 'pact' }, box);
    const pb = el('button', { type: 'button', class: 'btn primary sm' }, act, '⤓ ' + t('d.act')); pb.addEventListener('click', () => tripAct(T, pb));
    const rl = el('div', { class: 'recl' }, act); el('span', null, rl, t('d.recs') + ':');
    T.recs.forEach((r) => {
      const s = el('span', { class: 'rec' }, rl, '#' + r.oid + ' ' + (T.D.includes(r) ? t('side.D') : t('side.R')) + ' ' + r.iso.slice(5, 16).replace('T', ' ') + (T.sD.dups.includes(r) || T.sR.dups.includes(r) ? ' · ' + t('d.dup') : ''));
      if (ADMIN) el('a', { href: editUrl(r), target: '_blank', rel: 'noopener', class: 'editl' }, s, ' ' + t('edit'));
    });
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
    $('photoTtl').textContent = dt16(r) + ' · ' + it.lbl;
    $('photoCount').textContent = PV.items.length > 1 ? t('ph.n', PV.i + 1, PV.items.length) : '';
    $('photoNote').textContent = [r.rel && t('role.sender') + ': ' + r.rel, r.rcv && t('sig.received_by') + ': ' + r.rcv, r.note].filter(Boolean).join(' · ');
    $('photoPrev').disabled = PV.i <= 0; $('photoNext').disabled = PV.i >= PV.items.length - 1;
    const box = $('photoBox'); box.innerHTML = ''; const ph = el('div', { class: 'ph-ph' }, box, t('ph.loading'));
    const open = $('photoOpen'); open.removeAttribute('href');
    blobUrl(it.p.url).then((u) => { if (PV.items[PV.i] !== it) return; ph.remove(); el('img', { alt: it.lbl, src: u }, box); open.href = u; open.setAttribute('download', it.p.name || ('coc_' + r.oid + '.jpg')); }).catch(() => { ph.textContent = t('ph.err'); });
    if (PV.items[PV.i + 1]) blobUrl(PV.items[PV.i + 1].p.url).catch(() => {});
  }

  /* ---------------- 3. Цооног ба дээж ---------------- */
  function renderHoles() {
    renderSearch();
    const set = new Set(FTRIPS), rows = HOLES.filter((h) => h.trips.some((T) => set.has(T)));
    $('holeSub').textContent = '· ' + fmtI(rows.length);
    const wrap = $('holeTbl'); wrap.innerHTML = '';
    if (!rows.length) { el('div', { class: 'empty' }, wrap, t('noData')); $('holeDet').innerHTML = ''; return; }
    if (!SELHOLE || !rows.some((h) => h.hole === SELHOLE)) SELHOLE = rows[0].hole;
    const tb = el('table', { class: 'tbl htbl' }, wrap), thr = el('tr', null, el('thead', null, tb));
    [['col.hole'], ['col.shipped', 1], ['col.recv', 1], ['col.gaps', 1], ['col.last']].forEach(([k, n]) => el('th', { scope: 'col', class: n ? 'num' : null }, thr, t(k)));
    const body = el('tbody', null, tb);
    rows.forEach((h) => {
      const tr = el('tr', { class: h.hole === SELHOLE ? 'sel' : null, tabindex: 0 }, body);
      const th = el('td', { class: 'hole' }, tr); const u = el('span', { class: 'uchip' }, th); el('i', { style: 'background:' + (KC[h.kind] || KC.other) }, u); u.appendChild(document.createTextNode(holeLbl(h)));
      el('td', { class: 'num' }, tr, fmtI(h.n));
      el('td', { class: 'num' + (h.nRecv < h.n ? ' warnc' : '') }, tr, fmtI(h.nRecv));
      el('td', { class: 'num' + (h.gaps.length ? ' warnc' : '') }, tr, h.gaps.length ? fmtI(h.gaps.length) : '–');
      el('td', { style: 'white-space:nowrap' }, tr, fmtDate(h.last));
      const go = () => { SELHOLE = h.hole; renderHoles(); }; tr.addEventListener('click', go); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    });
    if ([...LAB_ONLY].some((x) => SAMP.size && [...SAMP.values()].some((s) => s.hole === x))) el('p', { class: 'hint' }, wrap, t('h.labOnly'));
    renderHoleDetail(HOLES.find((h) => h.hole === SELHOLE));
  }
  function renderHoleDetail(h) {
    const box = $('holeDet'); box.innerHTML = '';
    if (!h) { el('div', { class: 'empty' }, box, t('h.pick')); return; }
    const hd = el('div', { class: 'hd2' }, box); el('h2', null, hd, holeLbl(h));
    if (!isGroup(h) && window.ETT && window.ETT.holeLinks) window.ETT.holeLinks(hd, h.hole, 'transportation'); el('span', { class: 'meta' }, hd, (h.kind === 'soil' ? t('h.soil') + ' · ' : '') + t('h.meta', fmtI(h.n), fmtI(h.trips.length), fmtDate(h.first), fmtDate(h.last)));
    const kb = el('div', { class: 'grid kpis hk' }, box);
    kpi(kb, t('col.shipped'), fmtI(h.n), t('u.pcs'), [h.min != null ? pad3(h.min) + '–' + pad3(h.max) : '–']);
    kpi(kb, t('col.recv'), pctF(h.nRecv, h.n), '', [fmtI(h.nRecv) + ' / ' + fmtI(h.n)], h.nRecv < h.n ? 'warn' : 'good');
    if (h.max) kpi(kb, t('col.gaps'), fmtI(h.gaps.length), '', [h.gaps.length ? compressNums(h.gaps, 60) : '✓'], h.gaps.length ? 'warn' : 'good');
    if (h.nMulti) kpi(kb, t('h.leg.multi'), fmtI(h.nMulti), '', [], 'bad');
    if (isGroup(h)) {   // шурф / жижиг цооног бүрээр
      const pm = new Map(); h.samples.forEach((s) => { const o = pm.get(s.hole) || { pit: s.hole, n: 0, trips: new Set() }; o.n++; s.hits.forEach((x) => o.trips.add(x.T)); pm.set(s.hole, o); });
      const w = el('div', { class: 'tblwrap mt', style: 'max-height:380px' }, box), tb = el('table', { class: 'tbl' }, w), thr = el('tr', null, el('thead', null, tb));
      [[h.kind === 'soil' ? 'h.soil' : 'col.hole'], ['col.samples', 1], ['col.date']].forEach(([k, n]) => el('th', { scope: 'col', class: n ? 'num' : null }, thr, t(k)));
      const bd = el('tbody', null, tb);
      [...pm.values()].sort((x, y) => x.pit.localeCompare(y.pit, 'en', { numeric: true })).forEach((o) => { const tr = el('tr', null, bd); el('td', { class: 'hole' }, tr, o.pit); el('td', { class: 'num' }, tr, fmtI(o.n)); el('td', null, tr, [...o.trips].map((T) => fmtDate(T.date)).join(', ')); });
    } else {
      const gw = el('div', { class: 'card mt flat' }, box);
      const gh = el('div', { class: 'hd' }, gw); el('h2', null, gh).append(document.createTextNode(t('h.grid') + ' '), el('small', null, null, t('h.gridSub')));
      const gc = el('div', { class: 'chart' }, gw);
      const sv = sampleGrid(h, Math.max(320, (box.clientWidth || 700) - 30)); if (sv) gc.appendChild(sv); else el('div', { class: 'empty' }, gc, t('h.noNum'));
      if (sv) { const lg = el('div', { class: 'glg' }, gw); [['recv', 'h.leg.recv'], ['disp', 'h.leg.disp'], ['none', 'h.leg.none'], ['multi', 'h.leg.multi']].forEach(([k, l]) => { const s = el('span', null, lg); el('i', { class: k === 'multi' ? 'ring' : null, style: k === 'multi' ? null : 'background:' + GRID_C[k] }, s); s.appendChild(document.createTextNode(t(l))); }); }
    }
    const tw = el('div', { class: 'mt' }, box); el('h3', { class: 'h3' }, tw, t('h.trips'));
    const w2 = el('div', { class: 'tblwrap' }, tw), tb = el('table', { class: 'tbl' }, w2), thr = el('tr', null, el('thead', null, tb));
    [['col.date'], ['col.cont'], ['col.list'], ['col.samples', 1], ['col.status']].forEach(([k, n]) => el('th', { scope: 'col', class: n ? 'num' : null }, thr, t(k)));
    const body = el('tbody', null, tb);
    h.trips.slice().reverse().forEach((T) => {
      const ids = T.ids.filter((x) => { const s = SAMP.get(x); return s && grpOf(s) === h.hole; });
      const cs = T.conts.filter((c) => c.ids.some((x) => ids.includes(x)));
      const tr = el('tr', { tabindex: 0, style: 'cursor:pointer' }, body);
      el('td', { style: 'white-space:nowrap' }, tr, fmtDate(T.date)); el('td', null, tr, cs.map((c) => labTxt(c.lab)).join(', ') || '–');
      el('td', { class: 'sl' }, tr, compress(ids, 160)); el('td', { class: 'num' }, tr, fmtI(ids.length)); stChip(el('td', null, tr), T.status, true);
      tr.addEventListener('click', () => openTrip(T)); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') openTrip(T); });
    });
  }
  function compressNums(ns, max) {
    const parts = []; for (let i = 0; i < ns.length;) { let j = i; while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++; parts.push(j > i ? pad3(ns[i]) + '–' + pad3(ns[j]) : pad3(ns[i])); i = j + 1; }
    const s = parts.join(', '); return max && s.length > max ? s.slice(0, max - 1) + '…' : s;
  }
  function renderSearch() {
    const out = $('sampOut'); out.innerHTML = '';
    const q = SS.hq.trim().toUpperCase(); if (!q) return;
    const p = parseTok(q), exact = p && !p.bad && !p.label ? SAMP.get(p.id) : null;
    let hits = exact ? [exact] : [...SAMP.values()].filter((s) => s.id.includes(q.replace(/\s+/g, ''))).slice(0, 60);
    if (!hits.length) { const hh = HOLES.find((h) => h.hole === q.replace(/\s+/g, '')); if (hh) { SELHOLE = hh.hole; return; } el('div', { class: 'empty' }, out, t('h.notFound', SS.hq.trim())); return; }
    el('div', { class: 'hint' }, out, t('h.found', fmtI(hits.length)));
    const tw = el('div', { class: 'tblwrap', style: 'max-height:260px' }, out), tb = el('table', { class: 'tbl' }, tw), thr = el('tr', null, el('thead', null, tb));
    [['col.sample'], ['col.date'], ['col.cont'], ['col.dTime'], ['col.rTime'], ['col.status']].forEach(([k]) => el('th', { scope: 'col' }, thr, t(k)));
    const body = el('tbody', null, tb);
    hits.forEach((s) => s.hits.forEach((x) => {
      const tr = el('tr', { tabindex: 0, style: 'cursor:pointer' }, body);
      const tdi = el('td', { class: 'id' }, tr); if (s.kind === 'rock' && /-GT-/.test(s.id) && window.ETT && window.ETT.sampleLink) window.ETT.sampleLink(tdi, s.id); else tdi.textContent = s.id; el('td', null, tr, fmtDate(x.T.date)); el('td', null, tr, labTxt(x.c.lab));
      el('td', null, tr, x.d ? dt16(x.T.dRec) : '–'); el('td', null, tr, x.r ? dt16(x.T.rRec) : '–'); stChip(el('td', null, tr), x.T.status, true);
      tr.addEventListener('click', () => openTrip(x.T));
    }));
  }

  /* ---------------- 4. Өгөгдлийн чанар ---------------- */
  function runChecks(trips) {
    const C = [], add = (id, sev, rows) => C.push({ id, sev, rows });   // rows: [{T, r, val}]
    const rep = (T) => T.dRec || T.rRec;
    add('norecv', 'critical', trips.filter((T) => T.status === 'norecv').map((T) => ({ T, r: T.dRec, val: holesTxt(T, 4) + ' · ' + fmtI(T.nD) })));
    add('missing', 'critical', trips.filter((T) => T.missing.length).map((T) => ({ T, r: T.rRec, val: fmtI(T.missing.length) + ': ' + compress(T.missing, 140) })));
    add('future', 'critical', trips.flatMap((T) => T.recs.filter((r) => r.ms > Date.now() + 3600e3).map((r) => ({ T, r, val: r.iso.replace('T', ' ') }))));
    add('extra', 'serious', trips.filter((T) => T.extra.length).map((T) => ({ T, r: T.rRec, val: fmtI(T.extra.length) + ': ' + compress(T.extra, 140) })));
    const cnt = [];
    trips.forEach((T) => {
      T.cdiff.forEach((c) => cnt.push({ T, r: T.rRec, val: labTxt(c.lab) + ': ' + c.nD + ' → ' + c.nR }));
      T.recs.forEach((r) => r.conts.forEach((c) => { if (c.samples.length && c.n != null && c.n !== c.samples.length) cnt.push({ T, r, val: labTxt(c.lab) + ': ' + c.n + ' ≠ ' + c.samples.length }); }));
    });
    add('count', 'serious', cnt);
    const ship = new Map(); SAMP.forEach((s) => { const ts = uniq(s.hits.map((x) => x.T)); if (ts.length > 1) ts.forEach((T) => { if (!ship.has(T)) ship.set(T, []); ship.get(T).push(s.id); }); });
    const set = new Set(trips);
    add('reship', 'serious', [...ship].filter(([T]) => set.has(T)).map(([T, ids]) => ({ T, r: rep(T), val: fmtI(ids.length) + ': ' + compress(ids, 140) })));
    add('order', 'serious', trips.filter((T) => T.dRec && T.rRec && T.rRec.ms < T.dRec.ms).map((T) => ({ T, r: T.rRec, val: dt16(T.dRec) + ' → ' + dt16(T.rRec) })));
    const nol = [], swp = [], tot = [], nco = [], bad = [], dup = [], fm = [], typed = [], nod = [], late = [], nol2 = [];
    trips.forEach((T) => T.recs.forEach((r) => {
      r.conts.forEach((c) => {
        if (c.countOnly || (c.scanLabel && !c.samples.length)) nol.push({ T, r, val: labTxt(c.lab) + (c.rawS ? ' · «' + c.rawS.slice(0, 40) + '»' : '') + (c.n != null ? ' · ' + c.n : '') });
        if (c.swapped) swp.push({ T, r, val: labTxt(c.lab) + ' · «' + c.rawL.slice(0, 50) + '…»' });
        if (c.bad.length) bad.push({ T, r, val: c.bad.map((x) => '«' + x + '»').join(', ') });
        if (c.fmt.length) fm.push({ T, r, val: c.fmt.slice(0, 3).join(', ') + (c.fmt.length > 3 ? ' +' + (c.fmt.length - 3) : '') });
      });
      if (r.totField != null && r.totField !== r.nS) tot.push({ T, r, val: r.totField + ' ≠ ' + r.nS });
      if (r.nCoolField != null && r.nCoolField !== r.conts.length) nco.push({ T, r, val: r.nCoolField + ' ≠ ' + r.conts.length });
      if (T.sD.dups.includes(r) || T.sR.dups.includes(r)) dup.push({ T, r, val: '#' + r.oid });
      if (r.relTyped || r.rcvTyped) typed.push({ T, r, val: [r.relTyped && r.rel, r.rcvTyped && r.rcv].filter(Boolean).join(' · ') || '∅' });
      if (r.noDate) nod.push({ T, r, val: '∅' });
      if (r.late > CONFIG.lateDays) late.push({ T, r, val: '+' + fmtI(r.late) + ' ' + t('u.d') + ' · ' + ubIso(r.created).replace('T', ' ') });
      if (r.lat == null && !(r.late > CONFIG.lateDays)) nol2.push({ T, r, val: '∅' });
    }));
    add('nolist', 'serious', nol); add('swap', 'warning', swp); add('tot', 'warning', tot); add('ncool', 'warning', nco); add('badtok', 'warning', bad);
    add('dup', 'warning', dup);
    add('driver', 'info', trips.filter((T) => T.driverMismatch).map((T) => ({ T, r: T.rRec, val: T.dRec.rcv + ' ≠ ' + T.rRec.rel })));
    if (ATT_DONE) { const ns = []; trips.forEach((T) => T.recs.forEach((r) => { if (ATT_MISS.has(r.oid)) return; const k = new Set(sigsOf(r).map((p) => p.kw)); const miss = ['released_by', 'received_by'].filter((x) => !k.has(x)); if (miss.length) ns.push({ T, r, val: miss.map((x) => t('sig.' + x)).join(', ') }); })); add('nosig', 'warning', ns); }
    add('nodate', 'warning', nod);
    add('typed', 'info', typed); add('fmt', 'info', fm); add('late', 'info', late); add('noloc', 'info', nol2);
    return C;
  }
  let ISSUE_CACHE = null;
  function issuesByTrip() {
    if (ISSUE_CACHE && ISSUE_CACHE.n === FTRIPS && ISSUE_CACHE.a === ATT_DONE && ISSUE_CACHE.l === LANG) return ISSUE_CACHE.m;
    const m = new Map();
    runChecks(FTRIPS).filter((c) => c.sev !== 'info').forEach((c) => c.rows.forEach((x) => { if (!m.has(x.T)) m.set(x.T, []); if (!m.get(x.T).includes(t('dq.' + c.id))) m.get(x.T).push(t('dq.' + c.id)); }));
    ISSUE_CACHE = { n: FTRIPS, a: ATT_DONE, l: LANG, m }; return m;
  }
  const SEV_ICON = { critical: '<circle cx="8" cy="8" r="7" fill="#dc3c3d"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', serious: '<path d="M8 1l7 13H1z" fill="#f18a59"/><path d="M8 6v4M8 12v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', warning: '<path d="M8 1l7 13H1z" fill="#fbb315"/><path d="M8 6v4M8 12v.3" stroke="#191919" stroke-width="2" stroke-linecap="round"/>', info: '<circle cx="8" cy="8" r="7" fill="#5b6670"/><path d="M8 7v5M8 4.5v.3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' };
  const sevIcon = (s) => '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' + SEV_ICON[s] + '</svg>';
  function renderDQ() {
    const checks = runChecks(FTRIPS);
    const box = $('dqKpis'); box.innerHTML = '';
    kpi(box, t('dq.total'), fmtI(checks.reduce((a, c) => a + (c.sev === 'info' ? 0 : c.rows.length), 0)), '', [t('r.count', fmtI(FTRIPS.length))]);
    ['critical', 'serious', 'warning', 'info'].forEach((s) => { const c = kpi(box, '', fmtI(checks.filter((x) => x.sev === s).reduce((a, x) => a + x.rows.length, 0))); c.querySelector('.lbl').innerHTML = '<span class="sev">' + sevIcon(s) + ' ' + t('sev.' + s) + '</span>'; });
    const list = $('dqList'); list.innerHTML = '';
    const shown = checks.filter((c) => c.rows.length);
    if (!shown.length) { el('div', { class: 'card ok mt' }, list, '✓ ' + t('dq.ok')); return; }
    shown.forEach((c) => {
      const d = el('details', { class: 'dq' }, list); if (c.sev === 'critical') d.open = true;
      const sm = el('summary', null, d); sm.innerHTML = sevIcon(c.sev); el('span', null, sm, t('dq.' + c.id)); el('span', { class: 'cnt' }, sm, fmtI(c.rows.length));
      el('div', { class: 'why' }, d, t('dq.' + c.id + '.w'));
      const wrap = el('div', { class: 'tblwrap' }, d), tb = el('table', { class: 'tbl wrap' }, wrap), thr = el('tr', null, el('thead', null, tb));
      [['col.trip'], ['col.side'], ['col.who'], ['col.value'], ['col.edit']].forEach(([k]) => el('th', { scope: 'col' }, thr, t(k)));
      const body = el('tbody', null, tb), rows = c.rows.slice().sort((a, b) => b.T.ms - a.T.ms);
      rows.slice(0, 500).forEach((x) => {
        const tr = el('tr', null, body), r = x.r || x.T.dRec || x.T.rRec;
        const td = el('td', { style: 'white-space:nowrap' }, tr); const b = el('button', { type: 'button', class: 'linkbtn' }, td, fmtDate(x.T.date) + ' · ' + holesTxt(x.T, 2)); b.addEventListener('click', () => openTrip(x.T));
        el('td', { style: 'white-space:nowrap' }, tr, (x.T.D.includes(r) ? t('side.D') : t('side.R')) + ' ' + r.iso.slice(11, 16));
        el('td', null, tr, [r.rel, r.rcv].filter(Boolean).join(' → ') || '–'); el('td', null, tr, String(x.val));
        const te = el('td', null, tr); el('a', { href: editUrl(r), target: '_blank', rel: 'noopener', class: 'editl' }, te, t('edit'));
      });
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
  const C = (tt, k, d) => ({ t: tt, k, d });
  // Тайлангийн өгөгдөл (одоогийн шүүлтүүрээр), хуучнаас шинэ рүү
  function buildReport() {
    const trips = FTRIPS.slice().sort((a, b) => a.ms - b.ms), s = sumOf(trips), hr = holeRows(trips);
    const R = { trips, s, hr, file: 'ETT-Geotech_sample-transport_' + F.from + '_' + F.to, date: nowUb() };
    R.period = fmtDate(F.from) + ' – ' + fmtDate(F.to);
    const flt = [F.exKind.size ? t('f.kind') + ': ' + KINDS.filter((k) => !F.exKind.has(k.k)).map((k) => t('kind.' + k.k)).join(', ') : null, F.exSt.size ? t('f.status') + ': ' + STATUSES.filter((x) => !F.exSt.has(x)).map((x) => t('st.' + x)).join(', ') : null].filter(Boolean).join(' · ');
    R.info = [[t('rep.period'), R.period + ' (' + fmtI(dayDiff(F.from, F.to) + 1) + ' ' + t('u.d') + ')'], [t('rep.made'), R.date], [t('rep.by'), USER || '–']].concat(flt ? [[t('rep.filter'), flt]] : []);
    const lt = trips[trips.length - 1];
    R.sum = [[t('k.trips'), fmtI(trips.length) + (lt ? ' · ' + t('k.tripsSub', fmtDate(lt.date)) : '')], [t('k.samples'), fmtI(s.n) + ' · ' + KINDS.filter((k) => s.kn[k.k]).map((k) => t('kind.' + k.k) + ' ' + fmtI(s.kn[k.k])).join(', ')],
      [t('k.recv'), pctF(s.recvN, s.chkN) + ' · ' + t('k.recvSub', fmtI(s.chkN))], [t('k.cont'), fmtI(s.nC)], [t('k.transit'), s.md != null ? fmtH(s.md) + ' ' + t('u.h') + ' (' + fmtH(Math.min(...s.tr)) + ' … ' + fmtH(Math.max(...s.tr)) + ')' : '–'],
      [t('k.attn'), t('k.attnSub', fmtI(s.diff), fmtI(s.norecv))]];
    R.tripT = { title: t('rep.tTrips'), cols: [C(t('col.date')), C(t('col.dTime')), C(t('col.rTime')), C(t('col.transit'), 'num', 1), C(t('col.holes')), C(t('col.cont'), 'int'), C(t('col.nD'), 'int'), C(t('col.nR'), 'int'), C(t('col.status')), C(t('col.sender')), C(t('col.driver')), C(t('col.lab')), C(t('col.note'))],
      rows: trips.map((T) => [T.date, T.dRec ? T.dRec.iso.replace('T', ' ') : '', T.rRec ? T.rRec.iso.replace('T', ' ') : '', T.transitH, T.holes.join(', '), T.nCont, T.nD, T.nR, t('st.' + T.status), T.sender || '', T.driver || '', T.labRcv || '', T.notes.join(' · ')]) };
    R.contT = { title: t('rep.tCont'), cols: [C(t('col.date')), C(t('col.cont')), C(t('col.list')), C(t('col.nD'), 'int'), C(t('col.nR'), 'int')],
      rows: trips.flatMap((T) => T.conts.map((c) => [T.date, labTxt(c.lab), c.ids.length ? compress(c.ids) : t('countOnly'), c.nD, c.nR])) };
    R.holeT = { title: t('rep.tHoles'), cols: [C(t('col.hole')), C(t('col.kind')), C(t('col.shipped'), 'int'), C(t('col.recv'), 'int'), C(t('col.range')), C(t('col.gaps'), 'int'), C(t('col.first')), C(t('col.last')), C(t('c.trips'), 'int')],
      rows: hr.slice().sort((a, b) => a.hole.localeCompare(b.hole)).map((o) => { const h = HOLES.find((x) => x.hole === o.hole); return [holeLbl(o), t('kind.' + o.kind), o.n, o.nRecv, h && h.min != null ? pad3(h.min) + '–' + pad3(h.max) : '', h ? h.gaps.length : null, o.first, o.last, o.trips.length]; }) };
    const dr = []; trips.forEach((T) => {
      if (T.status === 'norecv') dr.push([T.date, t('st.norecv'), holesTxt(T, 6) + ' · ' + fmtI(T.nD)]);
      if (T.missing.length) dr.push([T.date, t('d.missing'), fmtI(T.missing.length) + ': ' + compress(T.missing)]);
      if (T.extra.length) dr.push([T.date, t('d.extra'), fmtI(T.extra.length) + ': ' + compress(T.extra)]);
      T.cdiff.forEach((c) => dr.push([T.date, t('d.countDiff'), labTxt(c.lab) + ': ' + c.nD + ' → ' + c.nR]));
    });
    R.diffT = { title: t('rep.tDiff'), cols: [C(t('col.date')), C(t('rep.diffType')), C(t('col.value'))], rows: dr };
    const set = new Set(trips), sr = [];
    SAMP.forEach((sm) => sm.hits.forEach((x) => { if (set.has(x.T)) sr.push([sm.id, sm.hole, t('kind.' + sm.kind), x.T.date, labTxt(x.c.lab), x.d ? dt16(x.T.dRec) : '', x.r ? dt16(x.T.rRec) : '', t('st.' + x.T.status)]); }));
    sr.sort((a, b) => a[3].localeCompare(b[3]) || a[0].localeCompare(b[0]));
    R.sampT = { title: t('rep.tSamples'), cols: [C(t('col.sample')), C(t('col.hole')), C(t('col.kind')), C(t('col.date')), C(t('col.cont')), C(t('col.dTime')), C(t('col.rTime')), C(t('col.status'))], rows: sr };
    if (ADMIN) { const dq = []; runChecks(trips).forEach((c) => c.rows.forEach((x) => { const r = x.r || x.T.dRec || x.T.rRec; dq.push([t('sev.' + c.sev), t('dq.' + c.id), x.T.date, r.iso.slice(11, 16), '#' + r.oid, String(x.val)]); })); R.dqT = { title: t('rep.tDq'), cols: [C('Severity'), C('Check'), C(t('col.date')), C(t('col.time')), C('ID'), C(t('col.value'))], rows: dq }; }
    return R;
  }
  const cellTxt = (v, c) => v == null || v === '' ? '–' : c && c.k === 'pct' ? Math.round(v * 100) + '%' : c && c.k === 'int' ? fmtI(v) : c && c.k === 'num' ? (c.d === 1 ? fmtH(v) : fmt(v, c.d)) : String(v);
  function repSvgs(R) {
    const W = 1100;
    const vol = volChart({ W, H: 420, exp: true, title: t('rep.cVol'), sub: R.period, vb: volBins(R.trips, F.from, F.to) });
    const hr = R.hr.slice(0, 24);
    const holes = hr.length ? holeChart(hr, { W, exp: true, title: t('rep.cHoles') }) : null;
    const transit = R.s.tr.length ? transitChart(R.trips, { W, H: 360, exp: true, title: t('rep.cTransit'), from: F.from, to: F.to }) : null;
    return { vol, holes, transit };
  }
  async function repImages(R) { const sv = repSvgs(R), out = {}; for (const k of Object.keys(sv)) if (sv[k]) out[k] = await svgPng(sv[k], 2); return out; }
  function posterSvg(R) {
    const W = 1100, sv = repSvgs(R), parts = [sv.vol, sv.holes, sv.transit].filter(Boolean);
    const head = 150, H = head + parts.reduce((a, p) => a + (+p.getAttribute('height')) + 14, 0) + 30;
    const svg = S('svg', { xmlns: NS, viewBox: `0 0 ${W} ${H}`, width: W, height: H });
    S('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }, svg);
    S('rect', { x: 0, y: 0, width: W, height: 6, fill: '#2e8540' }, svg);
    tx(svg, 24, 42, t('rep.title'), { 'font-size': 22, 'font-weight': 700, fill: '#0c2839' });
    tx(svg, 24, 66, R.period + ' · RegaPro · ' + t('crumb'), { 'font-size': 12.5 });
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
    const yA = kv(R.info, MG, 27, 120), yB = kv(R.sum, MG + 128, 27, PW - 2 * MG - 128);
    let y = Math.max(yA, yB) + 4;
    img(IM.vol, MG, y, PW - 2 * MG, PH - y - 12);
    if (IM.holes || IM.transit) { doc.addPage(); y = 12; if (IM.holes) y += img(IM.holes, MG, y, PW - 2 * MG, IM.transit ? 100 : PH - 26) + 4; if (IM.transit) img(IM.transit, MG, y, PW - 2 * MG, PH - y - 12); }
    const table = (tb, maxRows) => {
      if (!tb || !tb.rows.length) return;
      doc.addPage(); font('bold', 12, NAVY); doc.text(tb.title, MG, 15);
      const rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      doc.autoTable({ startY: 19, head: [tb.cols.map((c) => c.t)], body: rows.map((r) => r.map((v, i) => cellTxt(v, tb.cols[i]))), margin: { left: MG, right: MG, top: 14, bottom: 14 }, theme: 'grid',
        styles: { font: 'Inter', fontSize: 7.8, cellPadding: 1.2, textColor: INK, lineColor: LINE, lineWidth: 0.12, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, alternateRowStyles: { fillColor: [248, 250, 251] },
        columnStyles: Object.fromEntries(tb.cols.map((c, i) => [i, { halign: c.k ? 'right' : 'left' }])) });
      if (rows.length < tb.rows.length) { font('normal', 8.5, GRAYc); doc.text(t('rep.more', fmtI(tb.rows.length)), MG, doc.lastAutoTable.finalY + 5); }
    };
    table(R.tripT); table(R.holeT); table(R.diffT); table(R.contT, 500);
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
    const table = (tb, maxRows, wts) => {
      const tot = (wts || tb.cols.map(() => 1)).reduce((a, b) => a + b, 0), ws = (wts || tb.cols.map(() => 1)).map((w) => Math.round(CW * w / tot)), rows = maxRows && tb.rows.length > maxRows ? tb.rows.slice(0, maxRows) : tb.rows;
      return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: ws, layout: TableLayoutType.FIXED,
        rows: [new TableRow({ tableHeader: true, children: tb.cols.map((c, i) => tcell(c.t, { b: true, fill: '0C2839', color: 'FFFFFF', w: ws[i], right: !!c.k, size: 15 })) })]
          .concat(rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((v, i) => tcell(cellTxt(v, tb.cols[i]), { w: ws[i], right: !!tb.cols[i].k, fill: ri % 2 ? 'F8FAFB' : undefined, size: 15 })) }))) });
    };
    const kvT = (rows) => { const iw = [Math.round(CW * 0.28), Math.round(CW * 0.72)]; return new Table({ width: { size: CW, type: WidthType.DXA }, columnWidths: iw, layout: TableLayoutType.FIXED, rows: rows.map((p) => new TableRow({ children: [tcell(p[0], { b: true, w: iw[0], fill: 'F3F6F8' }), tcell(p[1], { w: iw[1] })] })) }); };
    const image = (im, wmm, hmax) => { let w = wmm, h = w * im.h / im.w; if (hmax && h > hmax) { h = hmax; w = h * im.w / im.h; } return new ImageRun({ type: 'png', data: im.data, transformation: { width: PX(w), height: PX(h) } }); };
    const H = (txt, pb) => para([run(txt, { b: true, size: 26, color: '0C2839' })], { spacing: { before: 200, after: 100 }, keepNext: true, pb });
    const kids = [para([run(t('rep.title'), { b: true, size: 34, color: '0C2839' })]), para([run(R.period + ' · RegaPro · ' + t('crumb'), { size: 17, color: '5B6670' })], { spacing: { after: 120 } }), kvT(R.info),
      H(t('rep.sum')), kvT(R.sum), para([image(IM.vol, CWmm, 120)], { pb: true })];
    if (IM.holes) kids.push(para([image(IM.holes, CWmm, 160)], { pb: true }));
    if (IM.transit) kids.push(para([image(IM.transit, CWmm, 110)], { pb: !IM.holes }));
    [[R.tripT, 0, [1.1, 1.3, 1.3, 0.7, 1.6, 0.6, 0.7, 0.7, 1, 1.1, 1.1, 1.1, 1.4]], [R.holeT], [R.diffT, 0, [1, 1.5, 6]], [R.contT, 500, [1, 1, 5, 0.8, 0.8]]].forEach(([tb, mx, wts]) => { if (!tb.rows.length) return; kids.push(H(tb.title, true), table(tb, mx, wts)); if (mx && tb.rows.length > mx) kids.push(para([run(t('rep.more', fmtI(tb.rows.length)), { size: 15, color: '5B6670' })])); });
    const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(t('rep.title') + ' · ' + R.period + ' · ', { size: 15, color: '5B6670' }), new TextRun({ children: [PageNumber.CURRENT, ' / ', PageNumber.TOTAL_PAGES], size: 15, color: '5B6670', font: FONT })] })] });
    const doc = new Document({ creator: 'RegaPro', title: t('rep.title'), styles: { default: { document: { run: { font: FONT, size: 18 } } } },
      sections: [{ properties: { page: { size: { width: tw(210), height: tw(297), orientation: PageOrientation.LANDSCAPE }, margin: { top: tw(14), bottom: tw(14), left: tw(15), right: tw(15) } } }, footers: { default: footer }, children: kids }] });
    saveBlob(await Packer.toBlob(doc), R.file + '.docx');
  }
  async function repXlsx(R, IM) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'RegaPro'; wb.created = new Date();
    const NAVY = 'FF0C2839';
    const sheet = (title, tb, widths) => {
      const ws = wb.addWorksheet(title.slice(0, 31).replace(/[[\]:*?/\\]/g, ' '), { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.columns = tb.cols.map((c, i) => ({ header: c.t, width: (widths && widths[i]) || Math.max(11, Math.min(40, c.t.length + 4)), style: c.k ? { numFmt: c.k === 'int' ? '#,##0' : c.k === 'pct' ? '0%' : '0.0' } : {} }));
      ws.getRow(1).eachCell((cl) => { cl.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cl.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; cl.alignment = { vertical: 'middle', wrapText: true }; });
      ws.getRow(1).height = 30;
      tb.rows.forEach((r) => ws.addRow(r.map((v) => (v == null || v === '' ? null : v))));
      if (tb.rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: tb.cols.length } };
      return ws;
    };
    const ws0 = wb.addWorksheet(t('rep.xMain'));
    ws0.getColumn(1).width = 30; ws0.getColumn(2).width = 70;
    ws0.getCell('A1').value = t('rep.title'); ws0.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } };
    ws0.getCell('A2').value = R.period + ' · RegaPro · ' + t('crumb'); ws0.getCell('A2').font = { color: { argb: 'FF5B6670' } };
    R.info.concat([['', '']], R.sum).forEach((p, i) => { const r = ws0.getRow(4 + i); if (!p[0]) return; r.getCell(1).value = p[0]; r.getCell(1).font = { bold: true }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F6F8' } }; r.getCell(2).value = p[1]; r.getCell(2).alignment = { wrapText: true }; });
    let row = 4 + R.info.length + 1 + R.sum.length + 2;
    ['vol', 'holes', 'transit'].forEach((k) => { const im = IM[k]; if (!im) return; const w = 1000, h = Math.round(w * im.h / im.w); ws0.addImage(wb.addImage({ base64: im.dataUrl, extension: 'png' }), { tl: { col: 0, row }, ext: { width: w, height: h } }); row += Math.ceil(h / 20) + 2; });
    sheet(t('rep.tTrips'), R.tripT, [12, 17, 17, 10, 28, 8, 10, 10, 18, 18, 18, 18, 40]);
    sheet(t('rep.tCont'), R.contT, [12, 14, 70, 10, 10]); sheet(t('rep.tHoles'), R.holeT, [18, 12, 12, 12, 14, 12, 12, 12, 10]);
    sheet(t('rep.tDiff'), R.diffT, [12, 30, 90]); sheet(t('rep.tSamples'), R.sampT, [24, 16, 12, 12, 14, 18, 18, 18]);
    if (R.dqT) sheet(t('rep.tDq'), R.dqT, [12, 34, 12, 8, 8, 60]);
    saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), R.file + '.xlsx');
  }
  function repCsv(R) {
    const esc = (v) => { if (v == null) return ''; const s = typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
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
    $('expScope').textContent = t('exp.scope', fmtDate(F.from), fmtDate(F.to), fmtI(FTRIPS.length), fmtI(sumOf(FTRIPS).n));
    $('expStatus').textContent = ''; const d = $('expDlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  // Нэг тээвэрлэлтийн акт (A4 босоо): мэдээлэл, савны жагсаалт, зөрүү, хүлээлцсэн хүмүүс ба гарын үсэг
  const blobDataUrl = (b) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
  async function sigImg(rec, kw) {
    if (!rec) return null; const p = sigsOf(rec).find((x) => x.kw === kw); if (!p) return null;
    try { const b = await API.blob(p.url); const du = await blobDataUrl(b); const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = du; }); return { du, w: im.naturalWidth || 1, h: im.naturalHeight || 1, fmt: /png/i.test(b.type) ? 'PNG' : 'JPEG' }; } catch (e) { return null; }
  }
  async function tripAct(T, btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = t('exp.busy');
    try {
      await loadLib('jspdf'); await loadLib('autotable');
      const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      await pdfFonts(doc);
      const PW = 210, PH = 297, MG = 14, NAVY = [12, 40, 57], GRAYc = [91, 102, 112], INK = [25, 25, 25], LINE = [201, 210, 218];
      const font = (st, sz, c) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, c); };
      doc.setFillColor(46, 133, 64); doc.rect(0, 0, PW, 3, 'F');
      font('bold', 16, NAVY); doc.text(t('act.title'), PW / 2, 17, { align: 'center' });
      font('normal', 9.5, GRAYc); doc.text(t('act.sub') + ' · ' + t('act.no', T.no), PW / 2, 23, { align: 'center' });
      const info = [[t('act.dT'), T.dRec ? dt16(T.dRec) + ' · ' + locTxt(T.dRec) : '–'], [t('act.rT'), T.rRec ? dt16(T.rRec) + ' · ' + locTxt(T.rRec) : '–'], [t('k.transit'), T.transitH != null ? t('d.hours', fmtH(T.transitH)) : '–'],
        [t('act.holes'), T.holes.join(', ') || '–'], [t('act.nC'), fmtI(T.nCont)], [t('act.nS'), (T.nD != null ? fmtI(T.nD) : '–') + ' / ' + (T.nR != null ? fmtI(T.nR) : '–')], [t('col.status'), t('st.' + T.status)]];
      doc.autoTable({ startY: 28, body: info, margin: { left: MG, right: MG }, theme: 'grid', styles: { font: 'Inter', fontSize: 9, cellPadding: 1.6, lineColor: LINE, lineWidth: 0.15, textColor: INK }, columnStyles: { 0: { fontStyle: 'bold', fillColor: [243, 246, 248], cellWidth: 58 } } });
      let y = doc.lastAutoTable.finalY + 6;
      font('bold', 11, NAVY); doc.text(t('act.cont'), MG, y); y += 2;
      doc.autoTable({ startY: y, head: [['№', t('col.cont'), t('col.list'), t('col.nD'), t('col.nR')]], body: T.conts.map((c, i) => [String(i + 1), labTxt(c.lab), c.ids.length ? compress(c.ids) : t('countOnly'), c.nD != null ? fmtI(c.nD) : '–', c.nR != null ? fmtI(c.nR) : '–']),
        foot: [['', t('act.total'), fmtI(T.nCont) + ' ' + t('col.cont').toLowerCase(), T.nD != null ? fmtI(T.nD) : '–', T.nR != null ? fmtI(T.nR) : '–']], showFoot: 'lastPage',
        margin: { left: MG, right: MG }, theme: 'grid', styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.15, textColor: INK, overflow: 'linebreak' },
        headStyles: { font: 'Inter', fontStyle: 'bold', fillColor: NAVY, textColor: 255 }, footStyles: { font: 'Inter', fontStyle: 'bold', fillColor: [243, 246, 248], textColor: INK },
        columnStyles: { 0: { cellWidth: 9, halign: 'right' }, 1: { cellWidth: 26 }, 3: { cellWidth: 21, halign: 'right' }, 4: { cellWidth: 24, halign: 'right' } } });
      y = doc.lastAutoTable.finalY + 6;
      if (T.D.length && T.R.length) {
        const dl = [];
        if (T.missing.length) dl.push([t('d.missing') + ' (' + T.missing.length + ')', compress(T.missing)]);
        if (T.extra.length) dl.push([t('d.extra') + ' (' + T.extra.length + ')', compress(T.extra)]);
        T.cdiff.forEach((c) => dl.push([t('d.countDiff'), labTxt(c.lab) + ': ' + c.nD + ' → ' + c.nR]));
        font('bold', 11, NAVY); doc.text(t('act.diff'), MG, y); y += 2;
        doc.autoTable({ startY: y, body: dl.length ? dl : [[t('act.none'), '']], margin: { left: MG, right: MG }, theme: 'grid', styles: { font: 'Inter', fontSize: 8.5, cellPadding: 1.4, lineColor: LINE, lineWidth: 0.15, textColor: dl.length ? [140, 29, 24] : INK }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 58 } } });
        y = doc.lastAutoTable.finalY + 6;
      }
      if (T.notes.length) { font('normal', 9, INK); const ls = doc.splitTextToSize(t('col.note') + ': ' + T.notes.join(' · '), PW - 2 * MG); doc.text(ls, MG, y + 3); y += ls.length * 4.2 + 4; }
      // Хүлээлцсэн: талбай → жолооч → лаб
      const sg = [[t('role.sender'), T.dRec && T.dRec.rel, await sigImg(T.dRec, 'released_by')], [t('role.driver'), T.driver, (await sigImg(T.dRec, 'received_by')) || (await sigImg(T.rRec, 'released_by'))], [t('role.lab'), T.labRcv, await sigImg(T.rRec, 'received_by')]];
      if (y > PH - 70) { doc.addPage(); y = 18; }
      font('bold', 11, NAVY); doc.text(t('act.sign'), MG, y); y += 4;
      const cw = (PW - 2 * MG - 8) / 3;
      sg.forEach(([role, name, im], i) => {
        const x = MG + i * (cw + 4);
        doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.2); doc.roundedRect(x, y, cw, 44, 2, 2);
        font('normal', 8.5, GRAYc); doc.text(role, x + 3, y + 5.5);
        font('bold', 10, INK); doc.text(name || '—', x + 3, y + 11);
        if (im) { let w = cw - 6, h = w * im.h / im.w; if (h > 24) { h = 24; w = h * im.w / im.h; } try { doc.addImage(im.du, im.fmt, x + (cw - w) / 2, y + 14, w, h, undefined, 'FAST'); } catch (e) { /* зураг уншигдсангүй */ } }
        else { font('normal', 8, GRAYc); doc.text(t('act.noSig'), x + 3, y + 26); }
        doc.setDrawColor(160, 170, 178); doc.line(x + 3, y + 40, x + cw - 3, y + 40);
      });
      font('normal', 7.5, GRAYc); doc.text(t('act.made', nowUb()) + (USER ? ' · ' + USER : ''), MG, PH - 8);
      doc.text('#' + T.recs.map((r) => r.oid).join(', #'), PW - MG, PH - 8, { align: 'right' });
      saveBlob(doc.output('blob'), 'ETT-Geotech_COC_' + T.date + '_' + T.no + '.pdf');
      btn.textContent = t('exp.done');
      setTimeout(() => { btn.textContent = old; btn.disabled = false; }, 1600);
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
    $('clearAll').addEventListener('click', () => { F.exKind.clear(); F.exSt.clear(); setPreset('all'); renderFilters(); update(); });
    let sq = null; $('tripSearch').addEventListener('input', (e) => { clearTimeout(sq); sq = setTimeout(() => { SS.q = e.target.value; renderTrips(); }, 160); });
    let hq = null; $('sampSearch').addEventListener('input', (e) => { clearTimeout(hq); hq = setTimeout(() => { SS.hq = e.target.value; renderHoles(); }, 220); });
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
    wireGps();
    const h = location.hash.slice(1); if (TABS.includes(h)) setTab(h, true);
    if (window.COC_FIXTURE) { // зөвхөн локал туршилтад
      const fx = window.COC_FIXTURE;
      API = { query: () => Promise.reject(new Error('fixture')), get: (url, q) => {
        if (/queryAttachments$/.test(url)) { const ids = String((q || {}).objectIds || '').split(',').map(Number); return Promise.resolve({ attachmentGroups: ids.filter((i) => fx.att[i]).map((i) => ({ parentObjectId: i, attachmentInfos: Object.entries(fx.att[i]).flatMap(([kw, ids2]) => ids2.map((id) => ({ id, name: 'coc' + i + '_' + id + '.jpg', contentType: 'image/jpeg', keywords: kw }))) })) }); }
        return Promise.reject(new Error('fixture')); }, blob: (url) => { const k = +(/attachments\/(\d+)/.exec(url) || [0, 1])[1]; return fetch(fx.photos[k % fx.photos.length]).then((r) => r.blob()); } };
      USER = fx.user || ''; if (USER) { $('userBtn').hidden = false; $('userBtn').textContent = USER + ' · ' + t('signout'); }
      if (fx.now) { const real = Date.now; Date.now = () => fx.now; void real; }
      ingest(fx.rows); setPreset(fx.preset || 'all'); $('loading').style.display = 'none'; renderFilters(); update(); setAdmin(fx.admin !== false); deepGo();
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
        blob: (url) => esriRequest(url, { responseType: 'blob' }).then((r) => r.data),
        post: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), method: 'post', responseType: 'json' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('signout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
          setAdmin(!!(p.user && p.user.role === 'org_admin'));
          if (TAB === 'gps') loadGps();
        }).catch(() => {});
        loadData(false);
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => showError(t('err.signin', (e && e.message) || e)));
      });
    }, () => showError(t('err.lib')));
  }
  window.COC = { boot, _state: F, _dbg: () => ({ RECS, TRIPS, HOLES, SAMP }) };
})();
