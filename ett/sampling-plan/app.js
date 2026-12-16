/* =====================================================================
   RegaPro · ETT — Дээжлэлтийн төлөвлөгөө гаргагч
   Хэрэглэгч логийн Excel/CSV (Hole ID, From, To, Thickness, Lithology, Seam)
   оруулахад engine.js (SPE) бүс, интервал, ТҮ дээж, PLT-ийг тооцно.
   Бүх тооцоо хөтөч дотор; файл хаашаа ч илгээгдэхгүй, хадгалагдахгүй.
   ===================================================================== */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const store = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* хаалттай */ } }
  };
  let LANG = store.get('dr_lang', 'mn') === 'en' ? 'en' : 'mn';

  /* ---------------- Хэл ---------------- */
  const STR = {
    mn: {
      crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Дээжлэлтийн төлөвлөгөө', docTitle: 'Дээжлэлтийн төлөвлөгөө · RegaPro',
      sub: 'Логоос бүс, ТҮ дээж, PLT-ийн төлөвлөгөө гаргана', subFile: '{0} · {1} цооног · {2} мөр',
      'tab.gen': 'Төлөвлөгөө гаргах', 'tab.rules': 'Ерөнхий заавар', settings: 'Тохиргоо',
      'f.file': '1. Логийн файл', 'drop.b': 'Excel эсвэл CSV файл чирж оруулах', 'drop.s': 'эсвэл энд дарж сонгох',
      tpl: 'Загвар файл', demo: 'Жишээгээр турших', 'f.rule': '2. Ерөнхий заавар', 'f.zones': '3. Бүс тус бүрд',
      'f.hint': 'Дээж = интервалын зузаан ÷ COF, дээш бүхэлчилнэ (доод, дээд хязгаартай; давхаргад 4 = давхарга бүрээс 4 дээж). PLT = дээж × 2.',
      reset: 'Анхдагч руу буцаах', 'exp.xlsx': 'Excel татах', 'exp.pdf': 'PDF татах',
      'pre.guide': 'Дээжлэлтийн төлөвлөгөөний ерөнхий заавар', 'pre.guideD': 'COF: OB 3, MR 1.5, IR 0.8, IF 0.8, MF 1.5, IB 2; давхарга бүрээс 4 дээж; бүс зөвхөн 8, 4, 3, 0 давхаргад. Жишээ — OBH_26100.',
      'zt.zone': 'Бүс', 'zt.w': 'Өргөн, м', 'zt.cof': 'COF, м', 'zt.min': 'Доод', 'zt.max': 'Дээд',
      'o.seamMin': 'Бүсчлэх давхаргын нүүрс ≥, м', 'o.gap': 'Ойр давхаргыг нэгтгэх ≤, м', 'o.snap': 'Литологийн заагт наалдуулах, м',
      'o.main': 'Бүсчлэх давхарга (зөвхөн)', 'o.mainHint': 'MR, IR, давхарга, IF, MF, IB бүсийг зөвхөн эдгээр нэрээр эхэлсэн давхаргад (S8A, S4B, S0D…) тогтооно. Бусад давхарга (S9…) энгийн литологи — OB, IB-д орно. Хоосон бол бүх давхарга.', 'main': 'үндсэн', 'tip.main': 'Үндсэн давхарга — бүсэд {0} дээж',
      'k.ratio': 'Дээж / гүн', 'k.ratioSub': 'заавар ≈{0}%', 'perSeam': 'давхаргаас {0} дээж', 'tip.cof': 'COF {0} м',
      'o.split': 'OB, IB-г литологиор хуваах', 'o.minUnit': 'Хуваахдаа нимгэнийг нийлүүлэх <, м', 'o.plt': 'PLT = дээж ×', 'o.cover': 'Хучаасны литологи',
      'e.h': 'Цооногийн логоос дээжлэлтийн төлөвлөгөө',
      'e.p': 'Логийн Excel файлаа оруулахад давхарга бүрийн дээвэр, улны бүс (MR, IR, IF, MF), завсрын (IB) ба дээд хучаас (OB) бүсийг тогтоож, бүс тус бүрд авах ТҮ дээж, PLT туршилтын тоог тооцно. Үр дүнг логоор харуулж, Excel, PDF болгон татна.',
      'e.pick': 'Файл сонгох',
      'k.holes': 'Цооног', 'k.holesSub': 'нийт {0} м', 'k.ints': 'Интервал', 'k.intsSub': '{0} давхарга бүсчилсэн',
      'k.ty': 'ТҮ дээж', 'k.tySub': '{0} м тутамд 1', 'k.plt': 'PLT туршилт', 'k.pltSub': 'дээж × {0}', 'k.sel': 'Сонгосон: {0}',
      'c.holes': 'Цооног', 'c.holeSub': '· дээжийн тоо', 'c.seamHint': 'Давхарга дээр дарж бүсчлэх / бүсчлэхгүйг сонгоно. Цайвар — бүсчлээгүй.', 'c.seamAuto': ' * — SEAM баганагүй тул нүүрсний (CO) давхаргаас автоматаар тодорхойлсон.',
      'log.h': '{0}', 'log.sub': '{0}–{1} м · ТҮ дээж {2} · PLT {3}',
      'lc.depth': 'Гүн', 'lc.depthS': 'м', 'lc.lith': 'Литологи', 'lc.lithS': 'лог', 'lc.zone': 'Бүс', 'lc.zoneS': 'бүс · давхарга',
      'lc.trig': 'Trigtek', 'lc.trigS': 'лог', 'lc.gt': 'GT дээж', 'lc.gtS': '№', 'lc.plt': 'PLT хийсэн', 'lc.pltS': 'A · D',
      'lc.pplt': 'PLT хийх', 'lc.ppltS': 'тоо', 'lc.pty': 'ТҮ дээж', 'lc.ptyS': 'авах тоо', 'lc.note': 'Тэмдэглэл',
      'col.no': '№', 'col.depthR': 'Гүн, м', 'col.from': 'Эхлэх, м', 'col.to': 'Дуусах, м', 'col.thk': 'Зузаан, м', 'col.zone': 'Бүс', 'col.lith': 'Литологи',
      'col.mix': 'Бүрэлдэхүүн', 'col.ty': 'ТҮ дээж', 'col.plt': 'PLT', 'col.total': 'Нийт', 'col.hole': 'Цооног', 'col.seam': 'Давхарга', 'col.note': 'Тэмдэглэл',
      edited: 'гараар', 'n.edit': 'Тоог өөрчилж болно; хоосон болгоход тооцоолсон утга руугаа буцна.',
      'z.Cover': 'Хучаас', 'z.OB': 'Дээд хучаас (эхний давхаргаас дээш)', 'z.MR': 'Үндсэн дээвэр', 'z.IR': 'Шууд дээвэр', 'z.SEAM': 'Нүүрсний давхарга',
      'z.IF': 'Шууд ул', 'z.MF': 'Үндсэн ул', 'z.IB': 'Давхарга хоорондын завсар', 'z.thin': 'нимгэн давхарга (бүсчлээгүй)', 'z.none': 'бүс заагаагүй',
      'w.header': 'Файлд «From», «To» багана олдсонгүй. Эхний мөрөнд багана нэрс байх ёстой.',
      'w.noRows': 'Файлд интервал олдсонгүй.', 'w.xls': '.xls файлыг уншихгүй. Excel-ээр нээж .xlsx болгон хадгална уу.',
      'w.read': 'Файлыг уншиж чадсангүй: {0}', 'w.badDepth': '{0}-р мөр: гүн буруу (дуусах ≤ эхлэх) — алгассан',
      'w.overlap': '{0}-р мөр: өмнөх интервалтай {1} м давхцсан', 'w.gap': '{0}-р мөр: өмнөх интервалаас {1} м зайтай',
      'w.thk': '{0}-р мөр: зузаан {1} м, From–To-оос {2} м', 'w.noSeam': 'SEAM багана хоосон — нүүрсний (CO) {0} м-ээс зузаан давхаргуудыг автоматаар давхарга гэж үзлээ ({1}). Нэрийг файлд бичвэл илүү нарийн.',
      'w.noLith': 'Литологийн багана олдсонгүй — давхаргыг тодорхойлох боломжгүй.', 'w.more': '… бас {0}',
      'w.title': 'Файлын анхааруулга', 'tip.depth': 'Гүн', 'tip.thk': 'Зузаан', 'tip.ty': 'ТҮ дээж', 'tip.plt': 'PLT', 'tip.rule': 'Дүрэм', 'tip.rate': '{0} м тутамд 1',
      'sc.fit': 'Багтаах', 'busy.pdf': 'PDF бэлтгэж байна…', 'busy.xls': 'Excel бэлтгэж байна…', 'err.lib': 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгана уу.',
      'pdf.title': 'ДЭЭЖЛЭЛТИЙН ТӨЛӨВЛӨГӨӨ', 'pdf.titleEn': 'GEOTECHNICAL SAMPLING PLAN', 'pdf.tot': 'Нийт авах дээж {0}', 'pdf.totPlt': 'Нийт PLT туршилт {0}',
      'pdf.page': 'Хуудас {0} / {1}', 'pdf.made': 'regapro.com/ett · {0} · {1}', 'pdf.leg': 'Литологи', 'pdf.legZ': 'Бүс',
      'x.sheet': 'Sampling plan', 'x.sum': 'Summary', 'x.set': 'Settings', 'x.note.ovr': 'гараар өөрчилсөн', 'x.note.thin': 'нимгэн давхарга',
      'x.setNote': 'PLAN, ZONE хуудсыг ETT_log_data файлд хуулж болно (Дээжийн бүртгэл → Дээжийн лог ба интервал).',
      'tab.past': 'Төлөвлөгөөнүүд', 'p.h': 'Төлөвлөгөөнүүд', 'p.ett': 'ETT-ээс ачаалах', 'p.file': 'Файл нээх',
      'p.hint': 'ETT_log_data.xlsx (PLAN, ZONE, LITH) эсвэл төлөвлөгөөний Excel (Hole ID, From, To, Zone, Lithology, Planned samples, Planned PLT).',
      'p.loading': 'Ачаалж байна…', 'p.signin': 'ETT-ийн төлөвлөгөөг харахын тулд «ETT-ээс ачаалах» дарж нэвтэрнэ үү.', 'p.empty': '«ETT-ээс ачаалах» дарж Дээжийн бүртгэлийн төлөвлөгөөнүүдийг харна уу, эсвэл файл нээнэ үү.',
      'p.emptyFile': 'ETT_log_data.xlsx эсвэл төлөвлөгөөний Excel нээнэ үү.', 'p.fileOnly': 'Энэ файлаас ETT-д нэвтрэх боломжгүй — regapro.com/ett/sampling-plan/ дээр нээнэ үү, эсвэл файл нээнэ үү.',
      'p.noItem': 'ETT_log_data файл олдсонгүй.', 'p.noPlans': 'Файлд төлөвлөгөө олдсонгүй (PLAN хуудас эсвэл From, To, Planned samples багана хэрэгтэй).',
      'p.src.ett': 'ETT_log_data · {1} төлөвлөгөө · шинэчилсэн {2}', 'p.src.file': '{0} · {1} төлөвлөгөө', 'p.src.emb': '{0} · {1} төлөвлөгөө',
      'pc.hole': 'Цооног', 'pc.date': 'Шинэчилсэн', 'p.pdfOnly': 'Нийт {0} төлөвлөгөөнөөс {1} нь интервалын өгөгдөлтэй. {2} нь зөвхөн PDF (интервал оруулаагүй): {3}.', 'pc.depth': 'Гүн, м', 'pc.ints': 'Интервал', 'pc.ty': 'ТҮ дээж', 'pc.plt': 'PLT', 'pc.ratio': 'Дээж / гүн', 'pc.zones': 'Бүстэй', 'pc.gen': 'Ерөнхий заавраар', 'pc.diff': 'Зөрүү', 'pc.diffT': 'Төлөвлөгөө − ерөнхий заавар. Улаан — заавраас цөөн дээж, ногоон — олон.',
      'p.cmp.old': 'Төлөвлөгөө', 'p.cmp.new': 'Ерөнхий заавар', 'p.cmp.noLog': 'Энэ цооногийн литологийн лог алга — ерөнхий заавраар тооцох боломжгүй.',
      'p.use': 'Энэ логоор төлөвлөгөө гаргах →', 'p.noZone': 'бүсгүй', 'p.listHint': 'Мөр дээр дарж (эсвэл ↑ ↓) төлөвлөгөөг лог, хүснэгтээр харна. «Ерөнхий заавраар» — тухайн цооногийн логийг ерөнхий заавраар тооцсон. Зөрүү = төлөвлөгөө − ерөнхий заавар: улаан — заавраас цөөн, ногоон — олон.',
      'r.zones.h': 'Бүс хэрхэн тогтоох вэ', 'r.calc.h': 'Дээж, PLT-ийн тоо', 'r.check.h': 'Жишээтэй тулгасан', 'r.file.h': 'Оролтын файл'
    },
    en: {
      crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Sampling plan', docTitle: 'Sampling plan · RegaPro',
      sub: 'Zones, lab samples and PLT tests from a hole log', subFile: '{0} · {1} holes · {2} rows',
      'tab.gen': 'Create plan', 'tab.rules': 'General guideline', settings: 'Settings',
      'f.file': '1. Log file', 'drop.b': 'Drop an Excel or CSV file', 'drop.s': 'or click to choose one',
      tpl: 'Template', demo: 'Try an example', 'f.rule': '2. General guideline', 'f.zones': '3. Per zone',
      'f.hint': 'Samples = interval thickness ÷ COF, rounded up (within the minimum and maximum; 4 and 4 for seams = 4 samples from each seam). PLT = samples × 2.',
      reset: 'Back to defaults', 'exp.xlsx': 'Download Excel', 'exp.pdf': 'Download PDF',
      'pre.guide': 'Sampling Plan General Guideline', 'pre.guideD': 'COF: OB 3, MR 1.5, IR 0.8, IF 0.8, MF 1.5, IB 2; 4 samples from each seam; zones only for seams 8, 4, 3, 0. Example — OBH_26100.',
      'zt.zone': 'Zone', 'zt.w': 'Width, m', 'zt.cof': 'COF, m', 'zt.min': 'Min', 'zt.max': 'Max',
      'o.seamMin': 'Zone seams with coal ≥, m', 'o.gap': 'Merge seams closer than, m', 'o.snap': 'Snap to lithology contacts, m',
      'o.main': 'Zone only these seams', 'o.mainHint': 'MR, IR, seam, IF, MF and IB zones are set only for seams starting with these names (S8A, S4B, S0D…). Other seams (S9…) are ordinary lithology inside OB or IB. Empty — every seam.', 'main': 'main', 'tip.main': 'Main seam — {0} samples per zone',
      'k.ratio': 'Samples / depth', 'k.ratioSub': 'guideline ≈{0}%', 'perSeam': '{0} samples from the seam', 'tip.cof': 'COF {0} m',
      'o.split': 'Split OB, IB by lithology', 'o.minUnit': 'When splitting, merge units <, m', 'o.plt': 'PLT = samples ×', 'o.cover': 'Cover lithology',
      'e.h': 'A sampling plan from the hole log',
      'e.p': 'Upload the log Excel file and the tool sets the roof and floor zones of every seam (MR, IR, IF, MF), the interburden (IB) and the overburden (OB), then works out the lab samples and PLT tests for each zone. See the result as a log and download it as Excel or PDF.',
      'e.pick': 'Choose a file',
      'k.holes': 'Holes', 'k.holesSub': '{0} m in total', 'k.ints': 'Intervals', 'k.intsSub': '{0} seams zoned',
      'k.ty': 'Lab samples', 'k.tySub': 'one per {0} m', 'k.plt': 'PLT tests', 'k.pltSub': 'samples × {0}', 'k.sel': 'Selected: {0}',
      'c.holes': 'Holes', 'c.holeSub': '· samples', 'c.seamHint': 'Click a seam to zone it or not. Pale — not zoned.', 'c.seamAuto': ' * — no SEAM column, so it was picked out from the coal (CO) units.',
      'log.h': '{0}', 'log.sub': '{0}–{1} m · lab samples {2} · PLT {3}',
      'lc.depth': 'Depth', 'lc.depthS': 'm', 'lc.lith': 'Lith', 'lc.lithS': 'log', 'lc.zone': 'Zone', 'lc.zoneS': 'zone · seam',
      'lc.trig': 'Trigtek', 'lc.trigS': 'log', 'lc.gt': 'GT sample', 'lc.gtS': 'no.', 'lc.plt': 'PLT done', 'lc.pltS': 'A · D',
      'lc.pplt': 'PLT to do', 'lc.ppltS': 'count', 'lc.pty': 'Lab samples', 'lc.ptyS': 'to take', 'lc.note': 'Notes',
      'col.no': 'No.', 'col.depthR': 'Depth, m', 'col.from': 'From, m', 'col.to': 'To, m', 'col.thk': 'Thickness, m', 'col.zone': 'Zone', 'col.lith': 'Lithology',
      'col.mix': 'Make-up', 'col.ty': 'Lab samples', 'col.plt': 'PLT', 'col.total': 'Total', 'col.hole': 'Hole', 'col.seam': 'Seam', 'col.note': 'Notes',
      edited: 'edited', 'n.edit': 'You can change the count; clear it to go back to the calculated value.',
      'z.Cover': 'Cover', 'z.OB': 'Overburden (above the first seam)', 'z.MR': 'Main roof', 'z.IR': 'Immediate roof', 'z.SEAM': 'Coal seam',
      'z.IF': 'Immediate floor', 'z.MF': 'Main floor', 'z.IB': 'Interburden', 'z.thin': 'thin seam (not zoned)', 'z.none': 'no zone given',
      'w.header': 'No “From” and “To” columns found. The first row must hold the column names.',
      'w.noRows': 'No intervals found in the file.', 'w.xls': 'Old .xls files are not read. Open it in Excel and save it as .xlsx.',
      'w.read': 'Could not read the file: {0}', 'w.badDepth': 'Row {0}: bad depth (To ≤ From) — skipped',
      'w.overlap': 'Row {0}: overlaps the previous interval by {1} m', 'w.gap': 'Row {0}: {1} m gap after the previous interval',
      'w.thk': 'Row {0}: thickness {1} m, From–To gives {2} m', 'w.noSeam': 'The SEAM column is empty — coal (CO) units over {0} m were taken as seams ({1}). Seam names in the file give a better result.',
      'w.noLith': 'No lithology column — seams cannot be found.', 'w.more': '… and {0} more',
      'w.title': 'File warnings', 'tip.depth': 'Depth', 'tip.thk': 'Thickness', 'tip.ty': 'Lab samples', 'tip.plt': 'PLT', 'tip.rule': 'Rule', 'tip.rate': 'one per {0} m',
      'sc.fit': 'Fit', 'busy.pdf': 'Preparing the PDF…', 'busy.xls': 'Preparing the Excel file…', 'err.lib': 'A required library did not load. Check the connection.',
      'pdf.title': 'GEOTECHNICAL SAMPLING PLAN', 'pdf.titleEn': '', 'pdf.tot': 'Total samples {0}', 'pdf.totPlt': 'Total PLT tests {0}',
      'pdf.page': 'Page {0} / {1}', 'pdf.made': 'regapro.com/ett · {0} · {1}', 'pdf.leg': 'Lithology', 'pdf.legZ': 'Zones',
      'x.sheet': 'Sampling plan', 'x.sum': 'Summary', 'x.set': 'Settings', 'x.note.ovr': 'edited by hand', 'x.note.thin': 'thin seam',
      'x.setNote': 'The PLAN and ZONE sheets can be copied into ETT_log_data (Sample log → Sample log & intervals).',
      'tab.past': 'Plans', 'p.h': 'Plans', 'p.ett': 'Load from ETT', 'p.file': 'Open a file',
      'p.hint': 'ETT_log_data.xlsx (PLAN, ZONE, LITH) or a plan Excel (Hole ID, From, To, Zone, Lithology, Planned samples, Planned PLT).',
      'p.loading': 'Loading…', 'p.signin': 'Click “Load from ETT” and sign in to see the ETT plans.', 'p.empty': 'Click “Load from ETT” to see the plans from the Sample log, or open a file.',
      'p.emptyFile': 'Open ETT_log_data.xlsx or a plan Excel file.', 'p.fileOnly': 'This copy cannot sign in to ETT — open regapro.com/ett/sampling-plan/ or open a file.',
      'p.noItem': 'The ETT_log_data file was not found.', 'p.noPlans': 'No plans in the file (it needs a PLAN sheet or From, To, Planned samples columns).',
      'p.src.ett': 'ETT_log_data · plans: {1} · updated {2}', 'p.src.file': '{0} · plans: {1}', 'p.src.emb': '{0} · plans: {1}',
      'pc.hole': 'Hole', 'pc.date': 'Updated', 'p.pdfOnly': '{1} of the {0} plans have interval data. {2} are PDF only (no intervals entered): {3}.', 'pc.depth': 'Depth, m', 'pc.ints': 'Intervals', 'pc.ty': 'Lab samples', 'pc.plt': 'PLT', 'pc.ratio': 'Samples / depth', 'pc.zones': 'Zoned', 'pc.gen': 'General guideline', 'pc.diff': 'Difference', 'pc.diffT': 'Plan − General guideline. Red — fewer samples than the guideline, green — more.',
      'p.cmp.old': 'Plan', 'p.cmp.new': 'General guideline', 'p.cmp.noLog': 'No lithology log for this hole — it cannot be worked out with the General Guideline.',
      'p.use': 'Make a plan from this log →', 'p.noZone': 'no zone', 'p.listHint': 'Click a row (or use ↑ ↓) to see the plan as a log and a table. “General guideline” — this hole’s log worked out with the General Guideline. Difference = plan − guideline: red — fewer than the guideline, green — more.',
      'r.zones.h': 'How the zones are set', 'r.calc.h': 'Number of samples and PLT tests', 'r.check.h': 'Checked against the example', 'r.file.h': 'Input file'
    }
  };
  const t = (k, ...a) => String((STR[LANG] && k in STR[LANG]) ? STR[LANG][k] : (k in STR.mn ? STR.mn[k] : k)).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v, d) => (v == null || !isFinite(v) ? '–' : Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const fmt2 = (v) => fmt(v, 2), fmtI = (v) => fmt(v, 0);
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
  function el(tag, attrs, parent, text) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function S(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach((k) => { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) { const e = S('text', Object.assign({ x, y, 'font-family': 'Inter, Arial, sans-serif' }, attrs || {}), parent); e.textContent = s; return e; }

  /* ---------------- Өнгө ---------------- */
  // Дээжийн бүртгэлийн логтой ижил (Strater-ийн PDF-ээс авсан)
  const LSTY = {
    SO: ['#996633', 'dots'], LO: ['#4b00d2'], CL: ['#ff2a2a'], KL: ['#ffccff'], SD: ['#fff2b3', 'dots'], SA: ['#fff2b3', 'dots'],
    SS: ['#ffff99', 'dots'], ST: ['#99cccc', 'dash'], MS: ['#c8c8c8', 'hline'], MD: ['#c8c8c8', 'dash'], BMS: ['#f2f2f2', 'hline'],
    CG: ['#ff80ff', 'circ'], GV: ['#ff9933', 'dots'], CO: ['#111111'], WE: ['#4d4d4d', 'dots'],
    ZM: ['#ffffff', 'diag'], ZT: ['#d6ecec', 'diag'], ZC: ['#bdbdbd', 'diag'], XM: ['#606060'], XT: ['#4f7f7f'], XS: ['#a3a35c'],
    TF: ['#b8e08a', 'vee'], AND: ['#88c830'], RH: ['#f4a6a6', 'vee'], EW: ['#d9c29a', 'dots'], GAS: ['#cfe3f3'], FT: ['#e57373', 'diag']
  };
  const lsty = (c) => (!c ? ['#f1f3f5'] : LSTY[c] || LSTY[String(c).replace(/[^A-Z-]/g, '')] || ['#e3e7eb']);
  const isDark = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 110; };
  const ZCOL = { Cover: '#b08a5a', OB: '#257de0', MR: '#f47230', IR: '#00b894', SEAM: '#f2a600', IF: '#ee7fac', MF: '#008a17', IB: '#6a4ce2' };
  const PLT_C = '#7b2fbe', TY_C = '#1f5fbf';
  const zcol = (iv) => ZCOL[iv.kind] || '#9aa4ad';

  /* ---------------- Төлөв ---------------- */
  const SET_KEY = 'sp_set_v2';
  const PRESET = 'guide';   // нэг дүрэм — Дээжлэлтийн төлөвлөгөөний ерөнхий заавар (2026-12-06)
  let OVER = { zones: {} };
  let FILE = null, DATA = null, PLANS = new Map(), SEL = null, SELIV = -1;
  const PICK = new Map(), NOVR = new Map();
  let SCALE = 500, PPM = 0;
  const DPI_M = 96 / 0.0254;   // пиксель / м (1:1)

  function loadSet() {
    const s = store.get(SET_KEY, null);
    if (s && s.preset === PRESET) { OVER = s.over && typeof s.over === 'object' ? s.over : { zones: {} }; if (!OVER.zones) OVER.zones = {}; }
  }
  const saveSet = () => store.set(SET_KEY, { preset: PRESET, over: OVER });
  const CFG = () => SPE.config(PRESET, OVER);
  const ivKey = (iv) => iv.f.toFixed(2) + '-' + iv.t.toFixed(2);

  /* ---------------- Файл унших ---------------- */
  const LIBS = {
    exceljs: { ok: () => window.ExcelJS, urls: ['../shared/lib/exceljs.min.js', 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'] },
    jspdf: { ok: () => window.jspdf && window.jspdf.jsPDF, urls: ['../shared/lib/jspdf.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'] }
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
    libCache[name] = L.urls.reduce((p, u) => p.catch(() => tryUrl(u)), Promise.reject(new Error('start'))).catch(() => { delete libCache[name]; throw new Error(t('err.lib')); });
    return libCache[name];
  }
  const cellVal = (v) => {
    if (v == null) return null;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (typeof v === 'object') { if (v.result != null) return v.result; if (v.richText) return v.richText.map((r) => r.text).join(''); if (v.text != null) return v.text; return null; }
    return v;
  };
  async function readXlsx(buf) {
    await loadLib('exceljs');
    const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const sheets = wb.worksheets.map((ws) => {
      const rows = [];
      ws.eachRow({ includeEmpty: false }, (r) => { const v = r.values; const a = []; for (let i = 1; i < v.length; i++) a.push(cellVal(v[i])); rows.push(a); });
      return { name: ws.name, rows };
    });
    // «From», «To» баганатай, хамгийн олон мөртэй хуудсыг сонгоно
    let best = null;
    sheets.forEach((s) => { const r = SPE.readRows(s.rows); const n = [...r.holes.values()].reduce((a, u) => a + u.length, 0); if (n && (!best || n > best.n)) best = { s, r, n }; });
    return best;
  }
  function readCsv(text) {
    const first = text.split(/\r?\n/, 1)[0] || '';
    const sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
      if (ch === '"') q = true;
      else if (ch === sep) { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    const r = SPE.readRows(rows.filter((x) => x.some((c) => String(c).trim())));
    return { s: { name: 'CSV', rows }, r, n: [...r.holes.values()].reduce((a, u) => a + u.length, 0) };
  }
  async function openFile(f) {
    showErr('');
    try {
      if (/\.xls$/i.test(f.name)) throw new Error(t('w.xls'));
      const best = /\.(csv|txt)$/i.test(f.name) ? readCsv(await f.text()) : await readXlsx(await f.arrayBuffer());
      if (!best || !best.n) { const r = best && best.r; throw new Error(r && r.warn.includes('header') ? t('w.header') : t('w.noRows')); }
      setData({ name: f.name, sheet: best.s.name, rows: best.n }, best.r);
    } catch (e) { showErr(t('w.read', (e && e.message) || String(e))); }
  }
  function setData(file, r) {
    if (!$('p-gen').classList.contains('on')) setTab('gen');
    FILE = file; DATA = r; PICK.clear(); NOVR.clear(); SELIV = -1;
    SEL = DATA.holes.size ? [...DATA.holes.keys()][0] : null;
    compute(); render();
  }

  /* ---------------- Тооцоо ---------------- */
  function compute() {
    PLANS = new Map();
    if (!DATA) return;
    const cfg = CFG();
    DATA.holes.forEach((units, hole) => {
      const pick = PICK.get(hole) || null;
      const p = SPE.planHole(units, cfg, pick);
      const ov = NOVR.get(hole);
      if (ov) p.ints.forEach((iv) => { const k = ivKey(iv); if (ov.has(k)) { iv.calc = iv.n; iv.n = ov.get(k); iv.plt = iv.n * cfg.pltPer; iv.ovr = true; } });
      p.tot = { n: 0, plt: 0 }; p.ints.forEach((iv) => { p.tot.n += iv.n; p.tot.plt += iv.plt; });
      p.units = units; p.cfg = cfg;
      PLANS.set(hole, p);
    });
  }

  /* ---------------- Зүүн самбар ---------------- */
  const ZROWS = ['Cover', 'OB', 'MR', 'IR', 'SEAM', 'IF', 'MF', 'IB'];
  const zLbl = (z) => (z === 'SEAM' ? 'S…' : z);
  function renderSide() {
    const P = $('presets'); P.innerHTML = '';
    const d = el('div', { class: 'one' }, P); el('small', null, d, t('pre.guideD'));
    const base = SPE.config(PRESET), cfg = CFG(), T = $('ztbl');
    T.innerHTML = '<colgroup><col class="c0"><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup><thead><tr><th>' + esc(t('zt.zone')) + '</th><th>' + esc(t('zt.w')) + '</th><th>' + esc(t('zt.cof')) + '</th><th>' + esc(t('zt.min')) + '</th><th>' + esc(t('zt.max')) + '</th></tr></thead>';
    const tb = el('tbody', null, T);
    ZROWS.forEach((z) => {
      const tr = el('tr', { title: t('z.' + z) }, tb), zc = cfg.zones[z], bz = base.zones[z];
      el('td', null, tr).innerHTML = '<i style="background:' + ZCOL[z] + '"></i>' + esc(zLbl(z));
      ['w', 'cof', 'min', 'max'].forEach((f) => {
        const td = el('td', null, tr), hasW = ['MR', 'IR', 'IF', 'MF'].includes(z);
        const inp = el('input', { type: 'number', step: f === 'min' || f === 'max' ? '1' : '0.1', min: '0', 'aria-label': z + ' ' + t('zt.' + f) }, td);
        if (f === 'w' && !hasW) { inp.disabled = true; inp.value = ''; return; }
        inp.value = zc[f] != null ? zc[f] : '';
        if (String(zc[f] == null ? '' : zc[f]) !== String(bz[f] == null ? '' : bz[f])) inp.classList.add('chg');
        inp.addEventListener('change', () => {
          const v = inp.value === '' ? null : num(inp.value);
          OVER.zones[z] = Object.assign({}, OVER.zones[z] || {}); OVER.zones[z][f] = (f === 'cof' || f === 'w') ? (v && v > 0 ? v : bz[f]) : (v != null ? Math.max(0, Math.round(v)) : null);
          if (f === 'max' && !OVER.zones[z][f]) OVER.zones[z][f] = null;
          saveSet(); renderSide(); recalc();
        });
      });
    });
    const O = $('opts'); O.innerHTML = '';
    const opt = (key, lbl, step) => {
      el('span', null, O, t(lbl));
      const i = el('input', { type: 'number', step: step || '0.1', min: '0', 'aria-label': t(lbl) }, O); i.value = cfg[key];
      if (cfg[key] !== base[key]) i.classList.add('chg');
      i.addEventListener('change', () => { const v = num(i.value); OVER[key] = v != null && v >= 0 ? (key === 'mainN' || key === 'pltPer' ? Math.round(v) : v) : base[key]; saveSet(); renderSide(); recalc(); });
    };
    el('span', { class: 'wide', title: t('o.mainHint') }, O, t('o.main') + ' ⓘ');
    const mi = el('input', { type: 'text', class: 'wide', 'aria-label': t('o.main'), title: t('o.mainHint') }, O); mi.value = (cfg.mainSeams || []).join(', ');
    mi.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #cfd8e0;border-radius:6px;padding:4px 6px;font:inherit;font-size:12.5px';
    if (mi.value !== (base.mainSeams || []).join(', ')) mi.classList.add('chg');
    mi.addEventListener('change', () => { OVER.mainSeams = mi.value.toUpperCase().split(/[\s,;]+/).filter(Boolean); saveSet(); renderSide(); recalc(); });
    opt('seamMinCoal', 'o.seamMin'); opt('seamGap', 'o.gap'); opt('snap', 'o.snap'); opt('pltPer', 'o.plt', '1');
    const ck = el('label', { class: 'ck' }, O); const cb = el('input', { type: 'checkbox' }, ck); cb.checked = !!cfg.split; el('span', null, ck, t('o.split'));
    cb.addEventListener('change', () => { OVER.split = cb.checked; saveSet(); renderSide(); recalc(); });
    if (cfg.split) opt('minUnit', 'o.minUnit');
    el('span', { class: 'wide' }, O, t('o.cover'));
    const ci = el('input', { type: 'text', class: 'wide', 'aria-label': t('o.cover') }, O); ci.value = cfg.coverLith.join(', ');
    ci.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #cfd8e0;border-radius:6px;padding:4px 6px;font:inherit;font-size:12.5px';
    ci.addEventListener('change', () => { OVER.coverLith = ci.value.toUpperCase().split(/[\s,;]+/).filter(Boolean); saveSet(); recalc(); });
  }
  function recalc() { compute(); render(); }

  /* ---------------- Үндсэн хэсэг ---------------- */
  function showErr(m) { const b = $('errbox'); b.textContent = m || ''; b.style.display = m ? 'block' : 'none'; }
  function render() {
    const has = !!(DATA && PLANS.size);
    $('empty').hidden = has; $('res').hidden = !has;
    ['xlsBtn', 'pdfBtn', 'xlsBtnTop', 'pdfBtnTop'].forEach((id) => { $(id).disabled = !has; });
    $('fileinfo').innerHTML = FILE ? '<b>' + esc(FILE.name) + '</b>' + (FILE.sheet && FILE.sheet !== 'CSV' ? ' · ' + esc(FILE.sheet) : '') : '';
    $('asof').textContent = FILE ? t('subFile', FILE.name, fmtI(DATA.holes.size), fmtI(FILE.rows)) : t('sub');
    if (!has) return;
    renderKpis(); renderHoles(); renderLog(); renderTable();
  }
  function kpi(box, label, value, unit, sub, cls) {
    const c = el('div', { class: 'card kpi' + (cls ? ' ' + cls : '') }, box);
    el('div', { class: 'lbl' }, c, label);
    const v = el('div', { class: 'val' }, c, value); if (unit) el('small', null, v, unit);
    if (sub) el('div', { class: 'sub2' }, c, sub);
  }
  function renderKpis() {
    const B = $('kpis'); B.innerHTML = '';
    let m = 0, ni = 0, n = 0, pl = 0, sz = 0;
    PLANS.forEach((p) => { m += p.bot - p.top; ni += p.ints.length; n += p.tot.n; pl += p.tot.plt; sz += p.ints.filter((i) => i.kind === 'SEAM' && !i.thin).length; });
    const cfg = CFG();
    kpi(B, t('k.holes'), fmtI(PLANS.size), '', t('k.holesSub', fmt(m, 1)));
    kpi(B, t('k.ints'), fmtI(ni), '', t('k.intsSub', fmtI(sz)));
    kpi(B, t('k.ty'), fmtI(n), '', t('k.tySub', n ? fmt(m / n, 1) : '–'), 'hero ty');
    kpi(B, t('k.plt'), fmtI(pl), '', t('k.pltSub', cfg.pltPer), 'plt');
    const ratio = m ? n / m : 0, tg = cfg.target || 0.7;
    kpi(B, t('k.ratio'), m ? Math.round(ratio * 100) + '%' : '–', '', t('k.ratioSub', Math.round(tg * 100)), Math.abs(ratio - tg) <= 0.1 ? 'good' : 'warn');
  }
  function renderHoles() {
    const H = $('hchips'); H.innerHTML = '';
    $('holeSub').textContent = PLANS.size > 1 ? t('c.holeSub') : '';
    PLANS.forEach((p, hole) => {
      const b = el('button', { type: 'button', class: 'hchip', 'aria-pressed': hole === SEL ? 'true' : 'false' }, H);
      b.innerHTML = esc(hole) + ' <small>' + fmtI(p.tot.n) + ' · ' + fmt(p.bot, 0) + ' м</small>'.replace(' м', LANG === 'en' ? ' m' : ' м');
      b.addEventListener('click', () => { SEL = hole; SELIV = -1; render(); });
    });
    const p = PLANS.get(SEL), Sm = $('seams'); Sm.innerHTML = '';
    p.seams.forEach((s) => {
      const pick = PICK.get(SEL), on = pick && pick[s.name] != null ? pick[s.name] : s.zoned;
      const b = el('span', { class: 'sm' + (on ? '' : ' off') + (s.auto ? ' auto' : ''), role: 'switch', tabindex: '0', 'aria-checked': on ? 'true' : 'false',
        title: fmt2(s.f) + '–' + fmt2(s.t) + ' · CO ' + fmt2(s.coal) + (LANG === 'en' ? ' m' : ' м') }, Sm);
      b.innerHTML = '<i class="sw"></i><b>' + esc(s.name) + '</b><small>' + fmt(s.thk, 1) + (LANG === 'en' ? ' m' : ' м') + '</small>';
      const tog = () => { const m = Object.assign({}, PICK.get(SEL) || {}); m[s.name] = !on; PICK.set(SEL, m); recalc(); };
      b.addEventListener('click', tog); b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tog(); } });
    });
    const hint = document.querySelector('[data-i18n="c.seamHint"]');
    if (hint) hint.textContent = t('c.seamHint') + (p.seams.some((x) => x.auto) ? t('c.seamAuto') : '');
    renderWarn(p);
  }
  function renderWarn(p) {
    const W = $('warn'); W.innerHTML = '';
    const list = [];
    (DATA.warn || []).filter((w) => typeof w === 'object' && w.hole === SEL).forEach((w) => {
      if (w.code === 'badDepth') list.push(t('w.badDepth', w.row));
      else if (w.code === 'overlap') list.push(t('w.overlap', w.row, fmt2(w.v)));
      else if (w.code === 'gap') list.push(t('w.gap', w.row, fmt2(w.v)));
      else if (w.code === 'thk') list.push(t('w.thk', w.row, fmt2(w.v), fmt2(w.calc)));
    });
    if (DATA.cols && DATA.cols.lith == null) list.unshift(t('w.noLith'));
    else if (p.seams.length && p.seams.every((s) => s.auto)) list.unshift(t('w.noSeam', fmt(p.cfg.autoSeamMin, 1), p.seams.map((s) => s.name).join(', ')));
    if (!list.length) return;
    const b = el('div', { class: 'warnbox' }, W); el('b', null, b, t('w.title'));
    const ul = el('ul', null, b); list.slice(0, 8).forEach((m) => el('li', null, ul, m));
    if (list.length > 8) el('li', null, ul, t('w.more', list.length - 8));
  }

  /* ---------------- Лог (SVG) ---------------- */
  const LCOLS = [['depth', 44], ['lith', 58], ['zone', 66], ['trig', 50], ['gt', 54], ['plt', 66], ['pplt', 62], ['pty', 62], ['note', 118]];
  function layout(avail) {
    const full = LCOLS.reduce((a, [, w]) => a + w, 0), cut = avail > 0 && avail < full ? Math.min(full - avail, 118 - 70) : 0;   // нарийн цонхонд тэмдэглэлийн багана нарийсна
    let x = 0; const C = {}; LCOLS.forEach(([k, w]) => { const ww = k === 'note' ? w - cut : w; C[k] = { x, w: ww }; x += ww; }); C.W = x; return C;
  }
  let PATN = 0;
  function patFill(P, code) {
    const [c, p] = lsty(code);
    if (!p) return c;
    const id = P.pre + String(code).replace(/[^A-Za-z0-9]/g, '_');
    if (!P.done.has(id)) {
      P.done.add(id);
      const ink = isDark(c) ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.55)';
      const pat = (w, hh) => { const pt = S('pattern', { id, patternUnits: 'userSpaceOnUse', width: w, height: hh }, P.defs); S('rect', { width: w, height: hh, fill: c }, pt); return pt; };
      let pt;
      if (p === 'dots') { pt = pat(6, 6); S('circle', { cx: 1.5, cy: 1.5, r: 0.75, fill: ink }, pt); S('circle', { cx: 4.5, cy: 4.5, r: 0.75, fill: ink }, pt); }
      else if (p === 'dash') { pt = pat(10, 6); S('path', { d: 'M1 1.5h4M6 4.5h4', stroke: ink, 'stroke-width': 0.9 }, pt); }
      else if (p === 'hline') { pt = pat(6, 4); S('path', { d: 'M0 2h6', stroke: ink, 'stroke-width': 0.7 }, pt); }
      else if (p === 'circ') { pt = pat(10, 10); S('circle', { cx: 3, cy: 3, r: 1.8, fill: 'none', stroke: ink, 'stroke-width': 0.7 }, pt); S('circle', { cx: 8, cy: 8, r: 1.8, fill: 'none', stroke: ink, 'stroke-width': 0.7 }, pt); }
      else if (p === 'diag') { pt = pat(6, 6); S('path', { d: 'M-1 7L7 -1M-1 1L1 -1M5 7L7 5', stroke: '#000', 'stroke-width': 1.2 }, pt); }
      else if (p === 'vee') { pt = pat(10, 8); S('path', { d: 'M2 2l2 3 2-3', fill: 'none', stroke: ink, 'stroke-width': 0.8 }, pt); }
    }
    return 'url(#' + id + ')';
  }
  function scaleBar(segId, redraw) {
    const B = $(segId || 'scaleSeg'); B.innerHTML = '';
    [[100, '1:100'], [200, '1:200'], [500, '1:500'], [1000, '1:1000'], [0, t('sc.fit')]].forEach(([s, l]) => {
      const b = el('button', { type: 'button', 'aria-pressed': SCALE === s ? 'true' : 'false' }, B, l);
      b.addEventListener('click', () => { SCALE = s; PPM = 0; (redraw || renderLog)(); });
    });
  }
  function ppmNow(p, boxId) {
    if (PPM) return PPM;
    if (SCALE > 0) return DPI_M / SCALE;
    const box = $(boxId || 'logbox'), h = Math.max(400, (box.clientHeight || 640) - 70);
    return Math.max(0.6, h / Math.max(10, p.bot - p.top));
  }
  function zoneLegend(boxId, p) {
    const Z = $(boxId); Z.innerHTML = '';
    const kinds = [...new Set(p.ints.map((i) => i.kind))];
    ZROWS.filter((z) => kinds.includes(z)).forEach((z) => { const s = el('span', null, Z); el('i', { style: 'background:' + ZCOL[z] }, s); s.appendChild(document.createTextNode((z === 'SEAM' ? 'S…' : z) + ' — ' + t('z.' + z))); });
  }
  function renderLog() {
    scaleBar('scaleSeg', renderLog);
    const p = PLANS.get(SEL); if (!p) return;
    $('logH').textContent = t('log.h', SEL);
    $('logSub').textContent = t('log.sub', fmt(p.top, 1), fmt(p.bot, 1), fmtI(p.tot.n), fmtI(p.tot.plt)) + ' · ' + Math.round(p.tot.n / Math.max(1e-6, p.bot - p.top) * 100) + '%';
    zoneLegend('zleg', p);
    drawLog($('logbox'), p, SELIV, (k) => selectIv(k, 'log'));
  }
  // Лог зурах (гаргасан төлөвлөгөө ба Төлөвлөгөөнүүд табд нийтлэг)
  function drawLog(box, p, selK, onSel) {
    const keepY = box.scrollTop, ppm = ppmNow(p, box.id);
    box.innerHTML = '';
    const C = layout(box.clientWidth - 2), HDR = 46;
    const hd = el('div', { class: 'hd2' }, box);
    const hs = S('svg', { width: C.W, height: HDR, viewBox: '0 0 ' + C.W + ' ' + HDR }, hd);
    S('rect', { x: 0, y: 0, width: C.W, height: HDR, fill: '#fff' }, hs);
    const heads = { depth: ['lc.depth', 'lc.depthS'], lith: ['lc.lith', 'lc.lithS'], zone: ['lc.zone', 'lc.zoneS'], trig: ['lc.trig', 'lc.trigS'], gt: ['lc.gt', 'lc.gtS'],
      plt: ['lc.plt', 'lc.pltS'], pplt: ['lc.pplt', 'lc.ppltS'], pty: ['lc.pty', 'lc.ptyS'], note: ['lc.note', ''] };
    LCOLS.forEach(([k]) => {
      const c = C[k], [a, b] = heads[k], col = k === 'pplt' ? PLT_C : k === 'pty' ? TY_C : '#0c2839';
      txt(hs, c.x + c.w / 2, 19, t(a), { 'font-size': 10.5, 'font-weight': 700, fill: col, 'text-anchor': 'middle' });
      if (b) txt(hs, c.x + c.w / 2, 33, t(b), { 'font-size': 9.5, fill: '#5b6670', 'text-anchor': 'middle' });
      S('line', { x1: c.x + c.w - 0.5, x2: c.x + c.w - 0.5, y1: 4, y2: HDR, stroke: '#d5dde3' }, hs);
    });
    S('line', { x1: 0, x2: C.W, y1: HDR - 0.5, y2: HDR - 0.5, stroke: '#5b6670' }, hs);
    const pad = 10, top = p.top, H = Math.ceil((p.bot - top) * ppm) + pad * 2;
    const svg = S('svg', { width: C.W, height: H, viewBox: '0 0 ' + C.W + ' ' + H }, box);
    const y = (d) => pad + (d - top) * ppm;
    const P = { defs: S('defs', null, svg), done: new Set(), pre: 'sp' + (++PATN) + '_' };
    // баганын суурь
    ['trig', 'gt', 'plt'].forEach((k) => S('rect', { x: C[k].x, y: y(top), width: C[k].w, height: y(p.bot) - y(top), fill: '#fbfcfd' }, svg));
    // гүний шугам
    const step = [1, 2, 5, 10, 20, 50, 100].find((s) => s * ppm >= 26) || 100;
    const gd = S('g', null, svg);
    for (let d = Math.ceil(top / step) * step; d <= p.bot + 1e-6; d += step) {
      S('line', { x1: C.depth.w - 6, x2: C.depth.w, y1: y(d), y2: y(d), stroke: '#5b6670' }, gd);
      txt(gd, C.depth.w - 9, y(d) + 3.5, String(Math.round(d)), { 'font-size': 10, fill: '#0c2839', 'text-anchor': 'end' });
      S('line', { x1: C.trig.x, x2: C.plt.x + C.plt.w, y1: y(d), y2: y(d), stroke: '#eef1f4' }, gd);
    }
    // литологи
    const gl = S('g', null, svg);
    p.units.forEach((u) => {
      const y0 = y(u.f), hh = Math.max(0.5, (u.t - u.f) * ppm);
      S('rect', { x: C.lith.x + 1, y: y0, width: C.lith.w - 2, height: hh, fill: patFill(P, u.lith) }, gl);
      if (hh >= 12) {
        const bg = lsty(u.lith)[0], dark = isDark(bg);
        const tt = txt(gl, C.lith.x + C.lith.w / 2, y0 + hh / 2 + 3.5, u.lith, { 'font-size': 9.5, 'font-weight': 700, fill: dark ? '#fff' : '#0c2839', 'text-anchor': 'middle' });
        if (!dark) { tt.setAttribute('paint-order', 'stroke'); tt.setAttribute('stroke', 'rgba(255,255,255,.85)'); tt.setAttribute('stroke-width', '2.5'); }
      }
    });
    S('rect', { x: C.lith.x + 0.5, y: y(top), width: C.lith.w - 1, height: y(p.bot) - y(top), fill: 'none', stroke: '#5b6670', 'stroke-width': 0.6 }, gl);
    // бүс
    const gz = S('g', null, svg); let lastZ = -1e9;
    const zsegs = [];
    p.ints.forEach((iv) => { const L = zsegs[zsegs.length - 1]; if (L && L.zone === iv.zone && L.kind === iv.kind && Math.abs(L.t - iv.f) < 1e-6) L.t = iv.t; else zsegs.push({ f: iv.f, t: iv.t, zone: iv.zone, kind: iv.kind, thin: iv.thin }); });
    zsegs.forEach((z) => {
      const col = ZCOL[z.kind] || '#9aa4ad', y0 = y(z.f), hh = Math.max(0.6, (z.t - z.f) * ppm);
      S('rect', { x: C.zone.x + 1, y: y0, width: C.zone.w - 2, height: hh, fill: col, 'fill-opacity': z.kind === 'SEAM' ? 0.3 : 0.16 }, gz);
      S('rect', { x: C.zone.x + 1, y: y0, width: 3.5, height: hh, fill: col }, gz);
      if (hh >= 3) S('line', { x1: C.zone.x + 1, x2: C.zone.x + C.zone.w - 1, y1: y0 + 0.25, y2: y0 + 0.25, stroke: 'rgba(0,0,0,.25)', 'stroke-width': 0.5 }, gz);
      const ly = y0 + Math.min(hh / 2, 16) + 3.6;
      if (hh >= 10 && ly - lastZ >= 12) { lastZ = ly; txt(gz, C.zone.x + 9, ly, z.zone, { 'font-size': 10, 'font-weight': 700, fill: '#0c2839' }); }
    });
    // интервал (PLT хийх, ТҮ дээж, тэмдэглэл)
    const gi = S('g', null, svg), x0 = C.pplt.x, wI = C.pplt.w + C.pty.w + C.note.w;
    p.ints.forEach((iv, k) => {
      const y0 = y(iv.f), hh = Math.max(0.6, (iv.t - iv.f) * ppm);
      const g = S('g', { class: 'lint' + (k === selK ? ' sel' : ''), 'data-k': k }, gi);
      S('rect', { class: 'box', x: x0 + 0.5, y: y0, width: wI - 1, height: hh, fill: '#fff', stroke: '#5b6670', 'stroke-width': 0.6 }, g);
      S('line', { x1: C.pty.x, x2: C.pty.x, y1: y0, y2: y0 + hh, stroke: '#d5dde3' }, g);
      S('line', { x1: C.note.x, x2: C.note.x, y1: y0, y2: y0 + hh, stroke: '#d5dde3' }, g);
      if (hh >= 9) {
        const fs = Math.min(15, Math.max(9, hh * 0.55)), cy = y0 + hh / 2 + fs * 0.36;
        txt(g, C.pplt.x + C.pplt.w / 2, cy, String(iv.plt), { 'font-size': fs, 'font-weight': 700, 'font-style': 'italic', fill: PLT_C, 'text-anchor': 'middle' });
        txt(g, C.pty.x + C.pty.w / 2, cy, String(iv.n), { 'font-size': fs, 'font-weight': 700, 'font-style': 'italic', fill: TY_C, 'text-anchor': 'middle' });
        if (hh >= 12) {
          const zc = iv.fixed ? t('perSeam', iv.n) : iv.cof ? t('tip.cof', String(+iv.cof.toFixed(2))) : iv.note || (iv.n ? t('tip.rate', fmt(iv.thk / iv.n, 1)) : '');
          const note = fmt(iv.thk, 2) + (LANG === 'en' ? ' m · ' : ' м · ') + (iv.main ? t('main') + ' ' + iv.seam : zc) + (iv.ovr ? ' · ' + t('edited') : '');
          txt(g, C.note.x + 7, y0 + Math.min(hh / 2, 14) + 3.5, note, { 'font-size': 9.5, fill: iv.ovr ? '#8a5a00' : '#8a949d' });
        }
      }
      g.addEventListener('mousemove', (e) => tipShow(e, iv));
      g.addEventListener('mouseleave', tipHide);
      g.addEventListener('click', () => onSel && onSel(k));
    });
    // баганын хүрээ
    LCOLS.forEach(([k]) => S('line', { x1: C[k].x + C[k].w - 0.5, x2: C[k].x + C[k].w - 0.5, y1: y(top), y2: y(p.bot), stroke: '#d5dde3', 'stroke-width': 0.6 }, svg));
    S('line', { x1: C.plt.x + C.plt.w / 2, x2: C.plt.x + C.plt.w / 2, y1: y(top), y2: y(p.bot), stroke: '#eef1f4' }, svg);
    box.scrollTop = keepY;
  }
  function tipShow(e, iv) {
    const T = $('tip'), z = iv.kind === 'SEAM' ? (iv.thin ? t('z.thin') : t('z.SEAM')) : t('z.' + iv.kind);
    T.innerHTML = '<b>' + esc(iv.zone) + ' — ' + esc(z) + '</b>' +
      '<div><span>' + esc(t('tip.depth')) + '</span>' + fmt2(iv.f) + ' – ' + fmt2(iv.t) + (LANG === 'en' ? ' m' : ' м') + '</div>' +
      '<div><span>' + esc(t('tip.thk')) + '</span>' + fmt2(iv.thk) + (LANG === 'en' ? ' m' : ' м') + '</div>' +
      '<div><span>' + esc(t('col.lith')) + '</span>' + esc(iv.mix.map((m) => m.k + ' ' + Math.round(m.p * 100) + '%').join(', ') || iv.lith) + '</div>' +
      '<div><span>' + esc(t('tip.ty')) + '</span><b style="color:' + TY_C + ';margin:0">' + iv.n + (iv.ovr ? ' (' + esc(t('edited')) + ')' : '') + '</b></div>' +
      '<div><span>' + esc(t('tip.plt')) + '</span><b style="color:' + PLT_C + ';margin:0">' + iv.plt + '</b></div>' +
      (iv.cof || iv.fixed ? '<div><span>' + esc(t('tip.rule')) + '</span>' + esc(iv.fixed ? t('perSeam', iv.n) : t('tip.cof', String(+iv.cof.toFixed(2)))) + '</div>' : '') +
      (iv.note ? '<div><span>' + esc(t('col.note')) + '</span>' + esc(iv.note) + '</div>' : '') +
      (iv.main ? '<div><span>' + esc(iv.seam) + '</span>' + esc(t('tip.main', CFG().mainN)) + '</div>' : '');
    T.style.display = 'block';
    const r = T.getBoundingClientRect();
    T.style.left = Math.min(window.innerWidth - r.width - 8, e.clientX + 14) + 'px';
    T.style.top = Math.min(window.innerHeight - r.height - 8, e.clientY + 14) + 'px';
  }
  function tipHide() { $('tip').style.display = 'none'; }
  function selectIv(k, from, logId, tblId) {
    logId = logId || 'logbox'; tblId = tblId || 'ivTbl';
    if (logId === 'logbox') SELIV = k; else PAST.selK = k;
    document.querySelectorAll('#' + logId + ' .lint').forEach((g) => g.classList.toggle('sel', +g.dataset.k === k));
    document.querySelectorAll('#' + tblId + ' tbody tr').forEach((tr) => tr.classList.toggle('sel', +tr.dataset.k === k));
    if (from === 'log') { const tr = document.querySelector('#' + tblId + ' tbody tr[data-k="' + k + '"]'); if (tr) tr.scrollIntoView({ block: 'nearest' }); }
    else { const g = document.querySelector('#' + logId + ' .lint[data-k="' + k + '"] rect.box'); if (g) { const box = $(logId); const yy = +g.getAttribute('y'); box.scrollTop = Math.max(0, yy - box.clientHeight / 3); } }
  }

  /* ---------------- Интервалын хүснэгт ---------------- */
  function renderTable() { drawTable($('ivTbl'), PLANS.get(SEL), { edit: true, sel: SELIV, onSel: (k) => selectIv(k, 'tbl') }); }
  function drawTable(W, p, o) {
    W.innerHTML = '';
    const tb = el('table', { class: 'tbl rtbl ivt' }, W);
    const th = el('thead', null, tb), hr = el('tr', null, th);
    [['col.no', 'n opt'], ['col.depthR', 'n'], ['col.zone', ''], ['col.lith', ''], ['col.ty', 'n'], ['col.plt', 'n']].forEach(([k, c]) => el('th', { class: c }, hr, t(k)));
    const body = el('tbody', null, tb), u = LANG === 'en' ? ' m' : ' м';
    p.ints.forEach((iv, k) => {
      const tr = el('tr', { 'data-k': k, class: k === o.sel ? 'sel' : null }, body);
      el('td', { class: 'n opt' }, tr, String(k + 1));
      el('td', { class: 'n dep' }, tr).innerHTML = fmt2(iv.f) + '–' + fmt2(iv.t) + '<small>' + fmt2(iv.thk) + u + '</small>';
      el('td', { class: 'z', title: iv.kind === 'SEAM' ? (iv.thin ? t('z.thin') : t('z.SEAM')) : t('z.' + iv.kind) }, tr).innerHTML = '<i style="background:' + zcol(iv) + '"></i>' + esc(iv.zone);
      el('td', { title: iv.mix.length > 1 ? iv.mix.map((m) => m.k + ' ' + Math.round(m.p * 100) + '%').join(', ') : null }, tr).innerHTML = esc(iv.lith) + (iv.mix.length > 1 ? '<small>' + esc(iv.mix.slice(1, 3).map((m) => m.k).join(', ')) + '</small>' : '');
      const tdn = el('td', { class: 'n' }, tr);
      if (!o.edit) { tdn.textContent = String(iv.n); tdn.style.cssText = 'color:' + TY_C + ';font-weight:700'; el('td', { class: 'n plt' }, tr, String(iv.plt)); tr.addEventListener('click', () => o.onSel && o.onSel(k)); return; }
      const inp = el('input', { class: 'nin' + (iv.ovr ? ' ovr' : ''), type: 'number', min: '0', step: '1', value: iv.n, title: t('n.edit') + (iv.ovr ? ' (' + iv.calc + ')' : ''), 'aria-label': t('col.ty') + ' ' + fmt2(iv.f) }, tdn);
      inp.addEventListener('click', (e) => e.stopPropagation());
      inp.addEventListener('change', () => {
        const m = new Map(NOVR.get(SEL) || []), key = ivKey(iv), n = num(inp.value);
        const v = inp.value === '' || n == null ? null : Math.max(0, Math.round(n)), calc = iv.ovr ? iv.calc : iv.n;
        if (v == null || v === calc) m.delete(key); else m.set(key, v);
        NOVR.set(SEL, m); recalc();
      });
      el('td', { class: 'n plt' }, tr, String(iv.plt));
      tr.addEventListener('click', () => o.onSel && o.onSel(k));
    });
    const tf = el('tfoot', null, tb), fr = el('tr', null, tf);
    el('td', { class: 'opt' }, fr, '');
    el('td', { class: 'n dep' }, fr).innerHTML = esc(t('col.total')) + '<small>' + fmt2(p.bot - p.top) + u + '</small>';
    el('td', null, fr, ''); el('td', null, fr, '');
    el('td', { class: 'n', style: 'color:' + TY_C }, fr, fmtI(p.tot.n)); el('td', { class: 'n', style: 'color:' + PLT_C }, fr, fmtI(p.tot.plt));
  }

  /* ---------------- Төлөвлөгөөнүүд (ETT_log_data) ----------------
     Эх сурвалж: (1) regapro.com дээр — ArcGIS-ийн «ETT_log_data» (PLAN, ZONE, LITH; нэвтэрсэн эрхээр,
     Дээжийн бүртгэлтэй ижил файл); (2) хэрэглэгчийн файл — ETT_log_data.xlsx эсвэл төлөвлөгөөний Excel;
     (3) нэг файлтай хувилбарт шигтгэсэн window.SP_PAST. Хуудас өгөгдөл хадгалахгүй. */
  const ETTC = { portal: 'https://indi2435f4406830.maps.arcgis.com', appId: 'nZpUBgxKIR0dSIDO', logTitle: 'ETT_log_data', sdk: 'https://js.arcgis.com/4.32/' };
  const PAST = { state: 'idle', src: '', name: '', at: null, holes: new Map(), sel: null, selK: -1, err: '', pdfOnly: [], planCount: 0 };
  const normHole = (h) => String(h == null ? '' : h).trim().toUpperCase();
  const r2 = (x) => Math.round(x * 100) / 100;
  const kindOf = (z) => {
    const u = String(z || '').trim().toUpperCase().split(/[\s/,]+/)[0];
    if (['MR', 'IR', 'IF', 'MF', 'IB', 'OB'].includes(u)) return u;
    if (u === 'COVER') return 'Cover';
    if (/^S\d/.test(u) || u === 'CO' || u === 'SEAM') return 'SEAM';
    return null;
  };
  // Нэг цооногийн төлөвлөгөө (ETT_log_data) → drawLog/drawTable-ийн хэлбэр
  function pastHole(hole, raw, units, zrows) {
    raw = raw.filter((r) => r.t > r.f).sort((a, b) => a.f - b.f || a.t - b.t);
    const ints = [];
    raw.forEach((r) => {   // Strater: нэг интервал хоёр бүсэд хуваагдсан бол ижил гүнтэй хоёр мөр
      const L = ints[ints.length - 1];
      if (L && Math.abs(L.f - r.f) < 1e-6 && Math.abs(L.t - r.t) < 1e-6) { L.n += r.n; L.plt += r.plt; if (r.zone && !L.zones.includes(r.zone)) L.zones.push(r.zone); if (r.note && L.note !== r.note) L.note = L.note ? L.note + ' · ' + r.note : r.note; }
      else ints.push(Object.assign({}, r, { zones: r.zone ? [r.zone] : [] }));
    });
    const lu = units && units.length ? units : null;
    ints.forEach((iv) => {
      iv.thk = r2(iv.t - iv.f);
      if (zrows && zrows.length) {
        const acc = new Map();
        zrows.forEach((z) => { const o = Math.min(z.t, iv.t) - Math.max(z.f, iv.f); if (o > 1e-6) acc.set(z.z, (acc.get(z.z) || 0) + o); });
        if (acc.size) { const mx = Math.max(...acc.values()); iv.zones = [...acc.entries()].filter(([, v]) => v >= mx - 1e-6).map(([k]) => k); }
      }
      iv.zone = iv.zones.join('/') || '—';
      iv.kind = kindOf(iv.zones[0]) || 'none';
      if (lu) { const m = SPE.lithMix(lu, iv.f, iv.t); iv.lith = m.dom || iv.lith || ''; iv.mix = m.mix; } else iv.mix = iv.mix || [];
      if (iv.kind === 'none' && /^CO/.test(iv.lith || '')) { iv.kind = 'SEAM'; iv.zone = 'CO'; }   // нүүрсний давхарга ZONE-д ихэвчлэн байдаггүй
    });
    const top = Math.min(...ints.map((i) => i.f).concat(lu ? [lu[0].f] : [])), bot = Math.max(...ints.map((i) => i.t).concat(lu ? [lu[lu.length - 1].t] : []));
    const tot = { n: 0, plt: 0 }; ints.forEach((i) => { tot.n += i.n; tot.plt += i.plt; });
    return { hole, ints, units: lu || ints.map((i) => ({ f: i.f, t: i.t, lith: i.lith || '' })), log: lu, top, bot, tot, zoned: ints.some((i) => i.kind !== 'none') };
  }
  // ETT_log_data (Дээжийн бүртгэлийн уншдаг хэлбэр: багана байрлалаар)
  function fromLogData(wb) {
    const ws = (n) => wb.worksheets.find((w) => String(w.name).toUpperCase() === n);
    const each = (n, fn) => { const w = ws(n); if (w) w.eachRow((r, i) => { if (i > 1) { const v = r.values; fn((k) => cellVal(v[k])); } }); };
    const L = new Map(), Z = new Map(), P = new Map(), push = (m, h, o) => { if (!m.has(h)) m.set(h, []); m.get(h).push(o); };
    const iv = (g, fn) => { const h = normHole(g(1)), f = num(g(2)), tt = num(g(3)); if (h && f != null && tt != null && tt > f) fn(h, f, tt); };
    each('LITH', (g) => iv(g, (h, f, tt) => { const sm = String(g(5) == null ? '' : g(5)).trim(); push(L, h, { f, t: tt, lith: String(g(4) == null ? '' : g(4)).trim().toUpperCase(), seam: /^S\d/i.test(sm) ? sm.toUpperCase() : '' }); }));
    each('ZONE', (g) => iv(g, (h, f, tt) => { const z = String(g(4) == null ? '' : g(4)).trim(); if (z) push(Z, h, { f, t: tt, z }); }));
    each('PLAN', (g) => iv(g, (h, f, tt) => push(P, h, { f, t: tt, n: Math.max(0, num(g(4)) || 0), plt: Math.max(0, num(g(5)) || 0), note: g(6) == null ? '' : String(g(6)).trim() })));
    const out = new Map();
    [...P.keys()].sort().forEach((h) => { const u = (L.get(h) || []).sort((a, b) => a.f - b.f); out.set(h, pastHole(h, P.get(h), u, Z.get(h))); });
    return out;
  }
  // Төлөвлөгөөний Excel (Hole ID, From, To, Zone, Lithology, Planned samples, Planned PLT) — нэгтгэсэн Excel эсвэл энэ хэрэгслийн Excel
  function fromPlanRows(rows) {
    const nm = (x) => String(x == null ? '' : x).trim().toLowerCase().replace(/[\s_\-()./]+/g, '');
    const hi = rows.findIndex((r) => { const h = (r || []).map(nm); return h.some((x) => x === 'from' || x === 'fromm') && h.some((x) => /^(plannedsamples|samples|sample|ty)$/.test(x)); });
    if (hi < 0) return new Map();
    const h = rows[hi].map(nm), col = (re) => h.findIndex((x) => re.test(x));
    const c = { hole: col(/^(holeid|bhid|hole|holeidm)$/), f: col(/^(from|fromm)$/), t: col(/^(to|tom)$/), zone: col(/^(zone|zoneseam)$/), lith: col(/^(lithology|litho|lith)$/), n: col(/^(plannedsamples|samples|sample|ty)$/), plt: col(/^(plannedplt|plt)$/), note: col(/^(note|notes)$/) };
    const P = new Map();
    rows.slice(hi + 1).forEach((r) => {
      const hole = normHole(c.hole >= 0 ? r[c.hole] : 'HOLE'), f = num(r[c.f]), tt = num(r[c.t]);
      if (!hole || f == null || tt == null || tt <= f) return;
      if (!P.has(hole)) P.set(hole, []);
      P.get(hole).push({ f, t: tt, zone: c.zone >= 0 && r[c.zone] != null ? String(r[c.zone]).trim() : '', lith: c.lith >= 0 && r[c.lith] != null ? String(r[c.lith]).trim().toUpperCase() : '',
        n: Math.max(0, num(r[c.n]) || 0), plt: c.plt >= 0 ? Math.max(0, num(r[c.plt]) || 0) : 2 * Math.max(0, num(r[c.n]) || 0), note: c.note >= 0 && r[c.note] != null ? String(r[c.note]).trim() : '' });
    });
    const out = new Map(); [...P.keys()].sort().forEach((hh) => out.set(hh, pastHole(hh, P.get(hh), null, null)));
    return out;
  }
  function fromEmbedded(E) {
    const out = new Map();
    (E.holes || []).forEach((x) => {
      const ph = pastHole(normHole(x.hole), x.ints.map((i) => Object.assign({}, i)), (x.units || []).map((u) => Object.assign({}, u)), x.zones || null);
      ph.date = x.date || ''; ph.status = x.status || '';
      out.set(ph.hole, ph);
    });
    return out;
  }
  function setPast(holes, src, name, at) {
    PAST.holes = holes; PAST.src = src; PAST.name = name; PAST.at = at || null; PAST.state = 'ok'; PAST.err = ''; PAST.pdfOnly = []; PAST.planCount = 0;
    if (!PAST.sel || !holes.has(PAST.sel)) PAST.sel = holes.size ? [...holes.keys()][0] : null;
    PAST.selK = -1; renderPast();
  }
  async function openPastFile(f) {
    PAST.err = '';
    try {
      if (/\.xls$/i.test(f.name)) throw new Error(t('w.xls'));
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await f.arrayBuffer());
      let holes = wb.worksheets.some((w) => String(w.name).toUpperCase() === 'PLAN') ? fromLogData(wb) : new Map();
      if (!holes.size) wb.worksheets.some((ws) => { const rows = []; ws.eachRow({ includeEmpty: false }, (r) => { const v = r.values, a = []; for (let i = 1; i < v.length; i++) a.push(cellVal(v[i])); rows.push(a); }); holes = fromPlanRows(rows); return holes.size > 0; });
      if (!holes.size) throw new Error(t('p.noPlans'));
      setPast(holes, 'file', f.name);
    } catch (e) { PAST.state = PAST.holes.size ? 'ok' : 'err'; PAST.err = t('w.read', (e && e.message) || String(e)); renderPast(); }
  }
  // ArcGIS (зөвхөн regapro.com дээр) — SDK-г хэрэгтэй үед л ачаална
  let ARC = null;
  function arc() {
    if (ARC) return ARC;
    ARC = new Promise((res, rej) => {
      const go = () => window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request'], (OAuthInfo, esriId, esriRequest) => {
        esriId.registerOAuthInfos([new OAuthInfo({ appId: ETTC.appId, portalUrl: ETTC.portal, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
        res({ esriId, esriRequest, sharing: ETTC.portal + '/sharing' });
      }, rej);
      if (window.__spArc) { go(); return; }
      const sc = document.createElement('script'); sc.src = ETTC.sdk;
      sc.onload = () => { window.__spArc = true; go(); }; sc.onerror = () => rej(new Error(t('err.lib')));
      document.head.appendChild(sc);
    });
    ARC.catch(() => { ARC = null; });
    return ARC;
  }
  const canEtt = () => /^https?:$/.test(location.protocol) && !window.SP_NO_ETT;
  async function loadEtt(interactive) {
    if (!canEtt()) { PAST.err = t('p.fileOnly'); renderPast(); return; }
    PAST.state = 'loading'; PAST.err = ''; renderPast();
    try {
      const A = await arc();
      try { await A.esriId.checkSignInStatus(A.sharing); }
      catch (e) {
        if (!interactive) { PAST.state = PAST.holes.size ? 'ok' : 'signin'; renderPast(); return; }
        try { sessionStorage.setItem('sp_past', '1'); } catch (x) { /* */ }
        await A.esriId.getCredential(A.sharing);
      }
      const d = (await A.esriRequest(A.sharing + '/rest/search', { query: { f: 'json', q: 'title:"' + ETTC.logTitle + '" AND type:"Microsoft Excel"', num: 20, sortField: 'modified', sortOrder: 'desc' }, responseType: 'json' })).data;
      const it = (d.results || []).find((x) => String(x.title || '').replace(/\.xlsx$/i, '').toLowerCase() === ETTC.logTitle.toLowerCase());
      if (!it) throw new Error(t('p.noItem'));
      const buf = (await A.esriRequest(A.sharing + '/rest/content/items/' + it.id + '/data', { responseType: 'array-buffer' })).data;
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(buf);
      setPast(fromLogData(wb), 'ett', ETTC.logTitle, it.modified);
    } catch (e) { PAST.state = PAST.holes.size ? 'ok' : 'err'; PAST.err = (e && e.message) || String(e); renderPast(); }
  }
  // Ерөнхий заавраар (зүүн самбарын тохиргоотой) тухайн цооногийн логийг тооцно
  function genFor(ph) { if (!ph.log) return null; try { return SPE.planHole(ph.log, CFG(), null); } catch (e) { return null; } }
  const pct = (n, p) => Math.round(n / Math.max(1e-6, p.bot - p.top) * 100) + '%';
  function renderPast() {
    const busy = PAST.state === 'loading';
    $('pEtt').hidden = !canEtt(); $('pEtt').disabled = busy;
    const st = $('pStatus');
    st.textContent = busy ? t('p.loading') : PAST.state === 'signin' ? t('p.signin')
      : PAST.holes.size ? t('p.src.' + (PAST.src || 'file'), PAST.name, fmtI(PAST.holes.size), PAST.at ? new Date(PAST.at).toISOString().slice(0, 10) : '') : t(canEtt() ? 'p.empty' : 'p.emptyFile');
    $('pErr').textContent = PAST.err || ''; $('pErr').hidden = !PAST.err;
    const W = $('pastList'); W.innerHTML = '';
    $('pastDet').hidden = !PAST.holes.size; $('pNote').hidden = true;
    if (!PAST.holes.size) return;
    const tb = el('table', { class: 'tbl rtbl ivt plist' }, W), hr = el('tr', null, el('thead', null, tb));
    const hasDate = [...PAST.holes.values()].some((p) => p.date);
    [['pc.hole', ''], ...(hasDate ? [['pc.date', 'opt']] : []), ['pc.depth', 'n'], ['pc.ints', 'n opt'], ['pc.ty', 'n'], ['pc.plt', 'n opt'], ['pc.ratio', 'n'], ['pc.zones', ''], ['pc.gen', 'n'], ['pc.diff', 'n']].forEach(([k, c]) => el('th', { class: c, title: k === 'pc.diff' ? t('pc.diffT') : null }, hr, t(k)));
    const body = el('tbody', null, tb); let S1 = 0, S2 = 0, M1 = 0, M2 = 0;
    PAST.holes.forEach((ph, h) => {
      const g = genFor(ph), tr = el('tr', { class: h === PAST.sel ? 'sel' : null }, body);
      el('td', { class: 'z' }, tr, h);
      if (hasDate) el('td', { class: 'opt dt' }, tr, ph.date ? ph.date.slice(5).replace('-', '.') + (ph.status ? ' · ' + ph.status : '') : '');
      el('td', { class: 'n' }, tr, fmt(ph.bot, 1)); el('td', { class: 'n opt' }, tr, fmtI(ph.ints.length));
      el('td', { class: 'n', style: 'color:' + TY_C + ';font-weight:700' }, tr, fmtI(ph.tot.n)); el('td', { class: 'n opt', style: 'color:' + PLT_C }, tr, fmtI(ph.tot.plt));
      el('td', { class: 'n' }, tr, pct(ph.tot.n, ph));
      el('td', null, tr, ph.zoned ? '✓' : '–');
      el('td', { class: 'n' }, tr, g ? fmtI(g.tot.n) + ' · ' + pct(g.tot.n, g) : '–');
      const dd = g ? ph.tot.n - g.tot.n : null;   // төлөвлөгөө − ерөнхий заавар: цөөн — улаан, олон — ногоон
      el('td', { class: 'n', style: dd == null ? '' : 'color:' + (dd > 0 ? '#1e5e2c' : dd < 0 ? '#b3261e' : 'inherit') }, tr, dd == null ? '' : (dd > 0 ? '+' : '') + fmtI(dd));
      if (g) { S1 += ph.tot.n; S2 += g.tot.n; M1 += ph.bot - ph.top; M2 += g.bot - g.top; }
      tr.dataset.h = h;
      tr.addEventListener('click', () => pickPast(h));
    });
    const fr = el('tr', null, el('tfoot', null, tb)); const tt = [...PAST.holes.values()].reduce((a, p) => { a.n += p.tot.n; a.plt += p.tot.plt; a.m += p.bot - p.top; return a; }, { n: 0, plt: 0, m: 0 });
    el('td', null, fr, t('col.total')); if (hasDate) el('td', { class: 'opt' }, fr, ''); el('td', { class: 'n' }, fr, fmt(tt.m, 0)); el('td', { class: 'opt' }, fr, ''); el('td', { class: 'n', style: 'color:' + TY_C }, fr, fmtI(tt.n)); el('td', { class: 'n opt', style: 'color:' + PLT_C }, fr, fmtI(tt.plt));
    el('td', { class: 'n' }, fr, Math.round(tt.n / Math.max(1, tt.m) * 100) + '%'); el('td', null, fr, '');
    el('td', { class: 'n' }, fr, S2 ? fmtI(S2) + ' · ' + Math.round(S2 / Math.max(1, M2) * 100) + '%' : ''); const D = S1 - S2; el('td', { class: 'n', style: S2 ? 'color:' + (D > 0 ? '#1e5e2c' : D < 0 ? '#b3261e' : 'inherit') : '' }, fr, S2 ? (D > 0 ? '+' : '') + fmtI(D) : '');
    const N = $('pNote'); N.hidden = !PAST.pdfOnly.length;
    if (PAST.pdfOnly.length) N.textContent = t('p.pdfOnly', fmtI(PAST.planCount || PAST.holes.size + PAST.pdfOnly.length), fmtI(PAST.holes.size), fmtI(PAST.pdfOnly.length), PAST.pdfOnly.map((x) => x.hole).join(', '));
    renderPastDetail();
  }
  function pickPast(h, scroll) {
    if (!PAST.holes.has(h)) return;
    PAST.sel = h; PAST.selK = -1;
    $('pastList').querySelectorAll('tbody tr').forEach((r) => { r.classList.toggle('sel', r.dataset.h === h); if (scroll && r.dataset.h === h) r.scrollIntoView({ block: 'nearest' }); });
    renderPastDetail();
  }
  function renderPastDetail() {
    const ph = PAST.holes.get(PAST.sel); if (!ph) return;
    $('pLogH').textContent = ph.hole;
    $('pLogSub').textContent = t('log.sub', fmt(ph.top, 1), fmt(ph.bot, 1), fmtI(ph.tot.n), fmtI(ph.tot.plt)) + ' · ' + pct(ph.tot.n, ph);
    const g = genFor(ph), C = $('pCmp'); C.innerHTML = '';
    if (!g) el('div', { class: 'hint' }, C, t('p.cmp.noLog'));
    else {
      const kinds = ZROWS.filter((z) => ph.ints.some((i) => i.kind === z) || g.ints.some((i) => i.kind === z));
      const sum = (p, k) => p.ints.filter((i) => i.kind === k).reduce((a, i) => a + i.n, 0);
      const tb = el('table', { class: 'ctbl cmpt' }, C), hr = el('tr', null, el('thead', null, tb));
      el('th', null, hr, ''); kinds.forEach((k) => el('th', { class: 'n', title: t('z.' + k) }, hr).innerHTML = '<i style="background:' + ZCOL[k] + '"></i>' + esc(zLbl(k)));
      if (ph.ints.some((i) => i.kind === 'none')) el('th', { class: 'n' }, hr, t('p.noZone'));
      el('th', { class: 'n' }, hr, t('col.total')); el('th', { class: 'n' }, hr, t('pc.ratio'));
      const row = (lbl, p, cls) => { const tr = el('tr', { class: cls }, tb); el('td', null, tr, lbl); kinds.forEach((k) => el('td', { class: 'n' }, tr, fmtI(sum(p, k)) || '–')); if (ph.ints.some((i) => i.kind === 'none')) el('td', { class: 'n' }, tr, p === ph ? fmtI(sum(ph, 'none')) : '–'); el('td', { class: 'n b' }, tr, fmtI(p.tot.n)); el('td', { class: 'n' }, tr, pct(p.tot.n, p)); };
      row(t('p.cmp.old'), ph, ''); row(t('p.cmp.new'), g, 'gen');
    }
    $('pUse').hidden = !ph.log;
    zoneLegend('pZleg', ph);
    scaleBar('pScaleSeg', renderPastDetail);
    drawLog($('pastLog'), ph, PAST.selK, (k) => selectIv(k, 'log', 'pastLog', 'pastTbl'));
    drawTable($('pastTbl'), ph, { edit: false, sel: PAST.selK, onSel: (k) => selectIv(k, 'tbl', 'pastLog', 'pastTbl') });
  }
  function usePastLog() {
    const ph = PAST.holes.get(PAST.sel); if (!ph || !ph.log) return;
    const units = ph.log.map((u, i) => ({ f: u.f, t: u.t, lith: u.lith, seam: u.seam || '', row: i + 2 }));
    setData({ name: ph.hole + ' · ' + (PAST.name || ''), sheet: '', rows: units.length }, { holes: new Map([[ph.hole, units]]), warn: [], cols: { lith: 1, seam: 1 } });
    setTab('gen'); window.scrollTo(0, 0);
  }

  /* ---------------- Дүрмийн таб ---------------- */
  function renderRules() {
    const R = $('rulesBox'), cfg = CFG(); R.innerHTML = '';
    const card = (h) => { const c = el('div', { class: 'card' }, R); el('h3', null, c, h); return c; };
    const mn = LANG === 'mn', ms = esc((cfg.mainSeams || []).join(', ') || (mn ? 'бүх давхарга' : 'every seam'));
    const g = card(t('pre.guide') + ' (2026-12-06)');
    g.insertAdjacentHTML('beforeend', mn
      ? '<ol><li><b>COF</b> — литологийн зузаан ба анхаарах бүсээс хамаарч өөр: OB 3.0, MR 1.5, IR 0.8, IF 0.8, MF 1.5 м; давхарга (CO) — зузаанаас үл хамааран <b>давхарга бүрээс 4 дээж</b>.</li>' +
        '<li>Жишээ — <b>OBH_26100</b> цооногийн Excel (Cover, IB-д COF 2, бүсийн өргөн, литологиор хуваалт эндээс).</li>' +
        '<li>Нийт дээжийн тоо ÷ цооногийн гүн <b>≈ 70%</b> — «Дээж / гүн» үзүүлэлтээр шалгана (±10% дотор ногоон).</li>' +
        '<li>Дээжлэлтийн гол бүс <b>MR, IR, CO, IF, MF, IB</b> — зөвхөн <b>8, 4, 3, 0</b> давхаргад. Бусад давхарга (S9…) OB, IB-ийн энгийн литологи.</li></ol>' +
        '<p>Эдгээр зарчмыг үндэслэн тухайн үеийн төслийн зорилго, геологи, геотехникийн мэдээллийн хэрэгцээнд нийцүүлэн тохиргоог өөрчилж болно.</p>'
      : '<ol><li><b>COF</b> — differs with lithology thickness and the zones of interest: OB 3.0, MR 1.5, IR 0.8, IF 0.8, MF 1.5 m; seams (CO) — <b>4 samples from each seam</b>, whatever its thickness.</li>' +
        '<li>Example — the <b>OBH_26100</b> Excel (COF 2 for Cover and IB, zone widths and the split by lithology come from it).</li>' +
        '<li>Total samples ÷ hole depth <b>≈ 70%</b> — see the “Samples / depth” figure (green within ±10%).</li>' +
        '<li>The main sampling zones <b>MR, IR, CO, IF, MF, IB</b> — only for seams <b>8, 4, 3, 0</b>. Other seams (S9…) are ordinary lithology in OB or IB.</li></ol>' +
        '<p>Starting from these principles, the settings can be adjusted to the project’s aims and the geological and geotechnical data needed at the time.</p>');
    const a = card(t('r.zones.h'));
    a.insertAdjacentHTML('beforeend', mn
      ? '<ol><li><b>Давхарга</b> — SEAM баганын нэрээр бүлэглэнэ; бүсийг зөвхөн <b>' + ms + '</b>-аар эхэлсэн давхаргад тогтооно. ' + fmt(cfg.seamGap, 1) + ' м-ээс ойр хоёр давхаргыг нэгтгэнэ. Нүүрс нь ' + fmt(cfg.seamMinCoal, 1) + ' м-ээс нимгэн бол бүсчлэхгүй. SEAM багана хоосон бол CO литологиос автоматаар олно.</li>' +
        '<li><b>Дээвэр</b> — давхаргаас дээш IR, түүний дээр MR. <b>Ул</b> — давхаргаас доош IF, түүний доор MF. Өргөнийг зүүн самбарт заана' + (cfg.snap > 0 ? '; хилийг ' + fmt(cfg.snap, 1) + ' м дотор литологийн заагт наалдуулна' : '') + '.</li>' +
        '<li>Хоёр давхаргын зай бүсүүдийн нийлбэрээс бага бол IF, MF, MR, IR-ийг харьцаагаар багасгана; үлдсэн хэсэг нь <b>IB</b>.</li>' +
        '<li>Эхний бүсчилсэн давхаргаас дээш — <b>OB</b>; хамгийн дээд ' + esc(cfg.coverLith.join(', ')) + ' — <b>Cover</b>.' + (cfg.split ? ' OB, IB-г литологиор хуваана (' + fmt(cfg.minUnit, 1) + ' м-ээс нимгэнийг хөршид нийлүүлнэ).' : '') + '</li></ol>'
      : '<ol><li><b>Seams</b> — grouped by the SEAM column name; zones are set only for seams starting with <b>' + ms + '</b>. Seams closer than ' + fmt(cfg.seamGap, 1) + ' m are merged. Seams with less than ' + fmt(cfg.seamMinCoal, 1) + ' m of coal are not zoned. With an empty SEAM column, seams are found from the CO lithology.</li>' +
        '<li><b>Roof</b> — IR above the seam, MR above that. <b>Floor</b> — IF below the seam, MF below that. Widths are set in the side panel' + (cfg.snap > 0 ? '; boundaries snap to a lithology contact within ' + fmt(cfg.snap, 1) + ' m' : '') + '.</li>' +
        '<li>Where two seams are closer than the zones need, IF, MF, MR and IR shrink in proportion; whatever is left is <b>IB</b>.</li>' +
        '<li>Above the first zoned seam — <b>OB</b>; ' + esc(cfg.coverLith.join(', ')) + ' at the very top — <b>Cover</b>.' + (cfg.split ? ' OB and IB are split by lithology (units under ' + fmt(cfg.minUnit, 1) + ' m join a neighbour).' : '') + '</li></ol>');
    const b = card(t('r.calc.h'));
    b.insertAdjacentHTML('beforeend', mn
      ? '<p>Интервал бүрд: <b>дээж = ⌈зузаан ÷ COF⌉</b>, бүсийн доод, дээд хязгаараар (1 м-ээс нимгэн интервалд 1). <b>PLT = дээж × ' + cfg.pltPer + '</b>. Хүснэгтэд дээжийн тоог гараар өөрчилж болно — PLT дагана.</p>'
      : '<p>For each interval: <b>samples = ⌈thickness ÷ COF⌉</b>, within the zone’s minimum and maximum (1 for intervals under 1 m). <b>PLT = samples × ' + cfg.pltPer + '</b>. You can change a count in the table — PLT follows.</p>');
    const tb = el('table', { class: 'ctbl' }, b), hr = el('tr', null, el('thead', null, tb));
    [t('zt.zone'), '', t('pre.guide')].forEach((h, i) => el('th', { class: i > 1 ? 'n' : '' }, hr, h));
    const body = el('tbody', null, tb), G = SPE.config('guide'), u = mn ? ' м' : ' m';
    const f = (c, z) => (z === 'SEAM' && c.min === c.max ? t('perSeam', c.min) : (c.w ? fmt(c.w, 1) + u + ' · ' : '') + 'COF ' + (+c.cof.toFixed(2)) + (c.min > 1 ? ' · ≥' + c.min : '') + (c.max ? ' · ≤' + c.max : ''));
    ZROWS.forEach((z) => { const tr = el('tr', null, body); el('td', null, tr).innerHTML = '<b>' + esc(zLbl(z)) + '</b>'; el('td', null, tr, t('z.' + z)); el('td', { class: 'n' }, tr, f(G.zones[z], z)); });
    const c = card(t('r.check.h'));
    c.insertAdjacentHTML('beforeend', mn
      ? '<p>Ерөнхий заавраар OBH_26100-ийн логийг тооцоход нийт дээж / гүн ≈ 71% гарсан (Excel жишээнд 68%). Бүсийн өргөнийг (MR 5, IR 4.5, IF 4.5, MF 5 м) уг жишээний доод хагасаас авсан. Төлөвлөгөө бүрийг ерөнхий заавраар тооцсон дүнг «Төлөвлөгөөнүүд» табаас харна.</p>'
      : '<p>With the General Guideline the OBH_26100 log comes to about 71% samples per metre of hole (the Excel example has 68%). The zone widths (MR 5, IR 4.5, IF 4.5, MF 5 m) come from the lower half of that example. The Plans tab shows each plan worked out with the General Guideline.</p>');
    const fi = card(t('r.file.h'));
    fi.insertAdjacentHTML('beforeend', mn
      ? '<p>Excel (.xlsx) эсвэл CSV. Эхний мөрөнд багана нэр: <b>Hole ID</b> (BHID), <b>From</b>, <b>To</b>, <b>Thickness</b> (заавал биш), <b>Lithology</b> (Lithology_FIRST), <b>Seam</b>. Нэг файлд олон цооног байж болно. Файл энэ хөтчөөс гарахгүй, хаана ч хадгалагдахгүй.</p>'
      : '<p>Excel (.xlsx) or CSV. Column names in the first row: <b>Hole ID</b> (BHID), <b>From</b>, <b>To</b>, <b>Thickness</b> (optional), <b>Lithology</b> (Lithology_FIRST), <b>Seam</b>. One file can hold several holes. The file never leaves this browser and is not stored anywhere.</p>');
  }

  /* ---------------- Жишээ, загвар ---------------- */
  // Зохиомол цооног (бодит өгөгдөл биш)
  function demoRows() {
    const seq = [['SO', 3.2], ['LO', 1.8], ['SS', 6.5], ['ST', 4.2], ['GV', 5.1], ['SS', 7.4], ['MS', 2.2], ['ST', 9.6], ['SS', 3.1], ['CO', 2.3, 'S1'], ['MS', 0.3, 'S1'], ['CO', 1.9, 'S1'],
      ['ST', 5.5], ['SS', 4.4], ['GV', 12.6], ['ST', 6.2], ['SS', 18.3], ['MS', 3.3], ['CO', 0.6, 'S2'], ['ST', 7.7], ['CG', 4.9], ['SS', 11.2], ['ST', 8.4], ['MS', 2.6],
      ['CO', 4.1, 'S3'], ['ZM', 0.4, 'S3'], ['CO', 5.6, 'S3'], ['MS', 0.2, 'S3'], ['CO', 2.2, 'S3'], ['ST', 4.8], ['SS', 6.1], ['GV', 9.4], ['SS', 14.5], ['ST', 10.2], ['MS', 3.8],
      ['CO', 3.6, 'S4'], ['MS', 1.4], ['CO', 2.1, 'S5'], ['ST', 6.6], ['SS', 8.8], ['ST', 5.2], ['AND', 3.5]];
    const rows = [['BHID', 'FROM', 'TO', 'THICKNESS', 'SEAM', 'Lithology_FIRST']]; let d = 0;
    seq.forEach(([l, h, s]) => { const f = Math.round(d * 100) / 100; d = Math.round((d + h) * 100) / 100; rows.push(['DEMO_01', f, d, h, s || '', l]); });
    return rows;
  }
  function runDemo() { const rows = demoRows(); const r = SPE.readRows(rows); setData({ name: 'DEMO_01 (' + (LANG === 'en' ? 'example' : 'жишээ') + ')', sheet: '', rows: rows.length - 1 }, r); }
  async function downloadTemplate() {
    try {
      await loadLib('exceljs');
      const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet('LOG', { views: [{ state: 'frozen', ySplit: 1 }] });
      demoRows().slice(0, 16).forEach((r, i) => { const row = ws.addRow(r); if (i === 0) row.font = { bold: true }; });
      ws.columns.forEach((c, i) => { c.width = [12, 9, 9, 12, 9, 16][i]; });
      const g = wb.addWorksheet(LANG === 'en' ? 'Guide' : 'Заавар');
      (LANG === 'en' ? [['Column', 'Meaning'], ['BHID', 'Hole ID'], ['FROM, TO', 'Interval depth, m'], ['THICKNESS', 'Optional (TO − FROM)'], ['SEAM', 'Seam name on coal plies and partings (S4A, S3…); empty for rock'], ['Lithology_FIRST', 'Lithology code (SS, ST, MS, CO, GV…)']]
        : [['Багана', 'Утга'], ['BHID', 'Цооногийн дугаар'], ['FROM, TO', 'Интервалын гүн, м'], ['THICKNESS', 'Заавал биш (TO − FROM)'], ['SEAM', 'Нүүрсний үе, завсрын үед давхаргын нэр (S4A, S3…); чулуулагт хоосон'], ['Lithology_FIRST', 'Литологийн код (SS, ST, MS, CO, GV…)']]).forEach((r, i) => { const row = g.addRow(r); if (!i) row.font = { bold: true }; });
      g.getColumn(1).width = 18; g.getColumn(2).width = 70;
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'ETT_sampling-plan_template.xlsx');
    } catch (e) { showErr((e && e.message) || String(e)); }
  }
  function saveBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  const today = () => { const d = new Date(Date.now() + 8 * 3600e3); return d.toISOString().slice(0, 10); };
  const fileBase = () => 'ETT_sampling-plan_' + (PLANS.size === 1 ? [...PLANS.keys()][0] + '_' : '') + today();

  /* ---------------- Excel ---------------- */
  async function exportXlsx() {
    const btns = ['xlsBtn', 'xlsBtnTop'].map($); btns.forEach((b) => { b.disabled = true; });
    try {
      await loadLib('exceljs');
      const cfg = CFG(), wb = new window.ExcelJS.Workbook(); wb.creator = 'regapro.com/ett';
      const head = (ws, cols) => { const r = ws.addRow(cols.map((c) => c[0])); r.font = { bold: true, color: { argb: 'FFFFFFFF' } }; r.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } }; r.alignment = { vertical: 'middle', wrapText: true }; r.height = 30; cols.forEach((c, i) => { ws.getColumn(i + 1).width = c[1]; }); };
      const ws = wb.addWorksheet(t('x.sheet'), { views: [{ state: 'frozen', ySplit: 1 }] });
      head(ws, [['Hole ID', 14], ['From (m)', 10], ['To (m)', 10], ['Thickness (m)', 12], ['Zone', 10], ['Seam', 10], ['Lithology', 11], ['Lithology mix', 26], ['Planned samples', 12], ['Planned PLT', 11], ['Note', 22]]);
      PLANS.forEach((p, hole) => p.ints.forEach((iv) => {
        const r = ws.addRow([hole, iv.f, iv.t, null, iv.zone, iv.seam || '', iv.lith, iv.mix.length > 1 ? iv.mix.map((m) => m.k + ' ' + Math.round(m.p * 100) + '%').join(', ') : '', iv.n, iv.plt,
          [iv.main ? t('main') + ' ' + iv.seam : '', iv.ovr ? t('x.note.ovr') : '', iv.thin ? t('x.note.thin') : ''].filter(Boolean).join('; ')]);
        r.getCell(4).value = { formula: 'C' + r.number + '-B' + r.number, result: iv.thk };
        [2, 3, 4].forEach((c) => { r.getCell(c).numFmt = '0.00'; });
        r.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + (ZCOL[iv.kind] || '#cccccc').slice(1) } };
        r.getCell(5).font = { bold: true, color: { argb: iv.kind === 'SEAM' || iv.kind === 'Cover' ? 'FF000000' : 'FFFFFFFF' } };
      }));
      ws.autoFilter = { from: 'A1', to: 'K1' };
      // Нийт
      const sm = wb.addWorksheet(t('x.sum'), { views: [{ state: 'frozen', ySplit: 1 }] });
      const kinds = ZROWS;
      head(sm, [['Hole ID', 14], ['From (m)', 10], ['To (m)', 10]].concat(kinds.map((k) => [zLbl(k) + ' samples', 10])).concat([['Total samples', 12], ['Total PLT', 11]]));
      const n0 = 2; let rr = n0;
      PLANS.forEach((p, hole) => {
        const by = {}; p.ints.forEach((iv) => { by[iv.kind] = (by[iv.kind] || 0) + iv.n; });
        const R = sm.addRow([hole, p.top, p.bot].concat(kinds.map((k) => by[k] || 0)));
        const L = (i) => String.fromCharCode(65 + i);
        R.getCell(kinds.length + 4).value = { formula: 'SUM(D' + R.number + ':' + L(kinds.length + 2) + R.number + ')', result: p.tot.n };
        R.getCell(kinds.length + 5).value = { formula: 'SUMIFS(\'' + t('x.sheet') + '\'!J:J,\'' + t('x.sheet') + '\'!A:A,A' + R.number + ')', result: p.tot.plt };
        rr = R.number;
      });
      if (PLANS.size > 1) {
        const R = sm.addRow(['Total']); R.font = { bold: true };
        for (let c = 4; c <= kinds.length + 5; c++) { const L = c <= 26 ? String.fromCharCode(64 + c) : 'A'; R.getCell(c).value = { formula: 'SUM(' + L + n0 + ':' + L + rr + ')' }; }
      }
      // Тохиргоо
      const st = wb.addWorksheet(t('x.set'));
      st.addRow([LANG === 'en' ? 'Sampling plan settings' : 'Дээжлэлтийн төлөвлөгөөний тохиргоо']).font = { bold: true, size: 13 };
      st.addRow([LANG === 'en' ? 'Made' : 'Үүсгэсэн', today() + ' · regapro.com/ett/sampling-plan/']);
      st.addRow([LANG === 'en' ? 'Source file' : 'Эх файл', FILE ? FILE.name : '']);
      st.addRow([LANG === 'en' ? 'Rules' : 'Дүрэм', t('pre.' + PRESET) + (Object.keys(OVER.zones).length || Object.keys(OVER).length > 1 ? (LANG === 'en' ? ' (changed)' : ' (өөрчилсөн)') : '')]);
      st.addRow([]);
      const zh = st.addRow([t('zt.zone'), t('zt.w'), t('zt.cof'), t('zt.min'), t('zt.max')]); zh.font = { bold: true };
      ZROWS.forEach((z) => { const c = cfg.zones[z]; st.addRow([zLbl(z) + ' — ' + t('z.' + z), c.w || '', c.cof, c.min || '', c.max || '']); });
      st.addRow([]);
      [['o.seamMin', 'seamMinCoal'], ['o.gap', 'seamGap'], ['o.snap', 'snap'], ['o.plt', 'pltPer']].forEach(([l, k]) => st.addRow([t(l), cfg[k]]));
      st.addRow([t('o.main'), (cfg.mainSeams || []).join(', ')]);
      st.addRow([t('o.split'), cfg.split ? 'yes' : 'no']); st.addRow([t('o.cover'), cfg.coverLith.join(', ')]);
      st.addRow([]); st.addRow([t('x.setNote')]).font = { italic: true };
      st.getColumn(1).width = 44; [2, 3, 4, 5].forEach((c) => { st.getColumn(c).width = 12; });
      // ETT_log_data хэлбэр
      const pl = wb.addWorksheet('PLAN'); pl.addRow(['HOLE_ID', 'FROM', 'TO', 'TY', 'PLT', 'NOTE']).font = { bold: true };
      const zn = wb.addWorksheet('ZONE'); zn.addRow(['HOLE_ID', 'FROM', 'TO', 'ZONE']).font = { bold: true };
      PLANS.forEach((p, hole) => {
        p.ints.forEach((iv) => pl.addRow([hole, iv.f, iv.t, iv.n, iv.plt, iv.zone]));
        let L = null; p.ints.forEach((iv) => { if (L && L[3] === iv.zone && Math.abs(L[2] - iv.f) < 1e-6) L[2] = iv.t; else { if (L) zn.addRow(L); L = [hole, iv.f, iv.t, iv.zone]; } }); if (L) zn.addRow(L);
      });
      saveBlob(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileBase() + '.xlsx');
    } catch (e) { showErr((e && e.message) || String(e)); }
    btns.forEach((b) => { b.disabled = false; });
  }

  /* ---------------- PDF (Strater маягийн хуудас) ---------------- */
  let FONTS = null, LOGO = null;
  function toB64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  async function pdfFonts(doc) {
    if (!FONTS && window.SP_FONT_B64) FONTS = Promise.resolve([window.SP_FONT_B64.reg, window.SP_FONT_B64.bold]);   // нэг файлтай хувилбар
    if (!FONTS) { FONTS = Promise.all(['../dailyreport/lib/Inter-Regular.ttf', '../dailyreport/lib/Inter-SemiBold.ttf'].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.arrayBuffer(); }).then(toB64))); FONTS.catch(() => { FONTS = null; }); }
    const [reg, bold] = await FONTS;
    doc.addFileToVFS('Inter-Regular.ttf', reg); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
    doc.addFileToVFS('Inter-SemiBold.ttf', bold); doc.addFont('Inter-SemiBold.ttf', 'Inter', 'bold');
  }
  async function logo() {
    if (LOGO) return LOGO;
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = window.SP_LOGO || '../../images/logo-horizontal.png'; });
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
      LOGO = { url: c.toDataURL('image/png'), w: im.naturalWidth, h: im.naturalHeight };
    } catch (e) { LOGO = null; }
    return LOGO;
  }
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (hex, a) => rgb(hex).map((v) => Math.round(255 - (255 - v) * a));
  async function exportPdf() {
    const btns = ['pdfBtn', 'pdfBtnTop'].map($); btns.forEach((b) => { b.disabled = true; });
    try {
      await loadLib('jspdf');
      const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      await pdfFonts(doc);
      const lg = await logo();
      const PW = 210, PH = 297, M = 10, TOP = 34, BOT = PH - 27, MPP = 5;   // 1 м = 5 мм (≈1:200)
      const cols = [['depth', 13], ['lith', 17], ['zone', 19], ['trig', 13], ['gt', 15], ['plt', 22], ['pplt', 19], ['pty', 21], ['note', 0]];
      let x = M; const C = {}; cols.forEach(([k, w]) => { C[k] = { x, w: w || (PW - M - x) }; x += w; });
      const font = (st, sz, col) => { doc.setFont('Inter', st); doc.setFontSize(sz); doc.setTextColor.apply(doc, col || [12, 40, 57]); };
      const holes = [...PLANS.entries()];
      let first = true;
      const pages = [];
      holes.forEach(([hole, p]) => {
        const span = (BOT - TOP - 3) / MPP;
        for (let d0 = p.top; d0 < p.bot - 1e-6; d0 += span) pages.push({ hole, p, d0, d1: Math.min(p.bot, d0 + span) });
      });
      const usedL = new Set(), usedZ = new Set();
      PLANS.forEach((p) => { p.units.forEach((u) => usedL.add(u.lith)); p.ints.forEach((i) => usedZ.add(i.kind)); });
      pages.forEach((pg, pi) => {
        if (!first) doc.addPage(); first = false;
        const { hole, p, d0, d1 } = pg, y = (d) => TOP + 3 + (d - d0) * MPP;
        // толгой
        if (lg) doc.addImage(lg.url, 'PNG', M, 8, 34, 34 * lg.h / lg.w);
        font('bold', 15); doc.text(hole, PW / 2, 13, { align: 'center' });
        font('bold', 9.5); doc.text(t('pdf.title'), PW / 2, 18.5, { align: 'center' });
        if (t('pdf.titleEn')) { font('normal', 7.5, [91, 102, 112]); doc.text(t('pdf.titleEn'), PW / 2, 22.5, { align: 'center' }); }
        font('bold', 9, [198, 40, 40]); doc.text(t('pdf.tot', fmtI(p.tot.n)), PW - M, 11, { align: 'right' }); doc.text(t('pdf.totPlt', fmtI(p.tot.plt)), PW - M, 15.5, { align: 'right' });
        font('normal', 8.5, [12, 40, 57]); doc.text(today(), PW - M, 21, { align: 'right' });
        // баганын толгой
        const hy = TOP - 7.5;
        doc.setDrawColor(91, 102, 112); doc.setLineWidth(0.25);
        doc.rect(M, hy - 3.5, PW - 2 * M, BOT - hy + 3.5);
        const heads = { depth: ['lc.depth', 'lc.depthS'], lith: ['lc.lith', 'lc.lithS'], zone: ['lc.zone', 'lc.zoneS'], trig: ['lc.trig', 'lc.trigS'], gt: ['lc.gt', 'lc.gtS'], plt: ['lc.plt', 'lc.pltS'], pplt: ['lc.pplt', 'lc.ppltS'], pty: ['lc.pty', 'lc.ptyS'], note: ['lc.note', ''] };
        cols.forEach(([k]) => {
          const c = C[k], col = k === 'pplt' ? [123, 47, 190] : k === 'pty' ? [31, 95, 191] : [12, 40, 57];
          font('bold', 7.2, col); doc.text(t(heads[k][0]), c.x + c.w / 2, hy + 0.5, { align: 'center', maxWidth: c.w - 1 });
          if (heads[k][1]) { font('normal', 6, [91, 102, 112]); doc.text(t(heads[k][1]), c.x + c.w / 2, hy + 4, { align: 'center', maxWidth: c.w - 1 }); }
          if (c.x > M) doc.line(c.x, hy - 3.5, c.x, BOT);
        });
        doc.line(M, TOP, PW - M, TOP);
        doc.setDrawColor(213, 221, 227); doc.line(C.plt.x + C.plt.w / 2, TOP, C.plt.x + C.plt.w / 2, BOT);
        // гүн
        const step = 2;
        font('normal', 7, [12, 40, 57]); doc.setDrawColor(91, 102, 112);
        for (let d = Math.ceil(d0 / step) * step; d <= d1 + 1e-6; d += step) { doc.line(C.depth.x + C.depth.w - 2, y(d), C.depth.x + C.depth.w, y(d)); doc.text(String(Math.round(d)), C.depth.x + C.depth.w - 3, y(d) + 1.1, { align: 'right' }); }
        const clip = (f, tt) => [Math.max(f, d0), Math.min(tt, d1)];
        // литологи
        p.units.forEach((u) => {
          const [a, b] = clip(u.f, u.t); if (b - a <= 1e-6) return;
          const col = lsty(u.lith)[0]; doc.setFillColor.apply(doc, rgb(col)); doc.rect(C.lith.x + 0.4, y(a), C.lith.w - 0.8, (b - a) * MPP, 'F');
          if ((b - a) * MPP >= 3.4) { font('bold', 6, isDark(col) ? [255, 255, 255] : [12, 40, 57]); doc.text(u.lith, C.lith.x + C.lith.w / 2, y((a + b) / 2) + 0.9, { align: 'center' }); }
        });
        // бүс
        const zsegs = [];
        p.ints.forEach((iv) => { const L = zsegs[zsegs.length - 1]; if (L && L.zone === iv.zone && L.kind === iv.kind && Math.abs(L.t - iv.f) < 1e-6) L.t = iv.t; else zsegs.push({ f: iv.f, t: iv.t, zone: iv.zone, kind: iv.kind }); });
        zsegs.forEach((z) => {
          const [a, b] = clip(z.f, z.t); if (b - a <= 1e-6) return;
          const col = ZCOL[z.kind] || '#9aa4ad';
          doc.setFillColor.apply(doc, mix(col, z.kind === 'SEAM' ? 0.35 : 0.2)); doc.rect(C.zone.x + 0.4, y(a), C.zone.w - 0.8, (b - a) * MPP, 'F');
          doc.setFillColor.apply(doc, rgb(col)); doc.rect(C.zone.x + 0.4, y(a), 1.1, (b - a) * MPP, 'F');
          doc.setDrawColor(150, 160, 168); doc.line(C.zone.x + 0.4, y(a), C.zone.x + C.zone.w - 0.4, y(a));
          if ((b - a) * MPP >= 3.4) { font('bold', 7, [12, 40, 57]); doc.text(z.zone, C.zone.x + 3, y(a) + Math.min((b - a) * MPP / 2, 5) + 1.2); }
        });
        // интервалын хайрцаг
        doc.setDrawColor(91, 102, 112);
        p.ints.forEach((iv) => {
          const [a, b] = clip(iv.f, iv.t); if (b - a <= 1e-6) return;
          const ya = y(a), hh = (b - a) * MPP;
          if (iv.f >= d0 - 1e-6) doc.line(C.pplt.x, ya, PW - M, ya);
          if (iv.t <= d1 + 1e-6) doc.line(C.pplt.x, ya + hh, PW - M, ya + hh);
          if (hh >= 2.6) {
            const fs = Math.min(11, Math.max(6.5, hh * 1.4)), cy = ya + hh / 2 + fs * 0.13;
            font('bold', fs, [123, 47, 190]); doc.text(String(iv.plt), C.pplt.x + C.pplt.w / 2, cy, { align: 'center' });
            font('bold', fs, [31, 95, 191]); doc.text(String(iv.n), C.pty.x + C.pty.w / 2, cy, { align: 'center' });
          }
        });
        doc.setDrawColor(91, 102, 112);
        ['pty', 'note'].forEach((k) => doc.line(C[k].x, TOP, C[k].x, BOT));
        // хөл: тайлбар
        let lx = M, ly = BOT + 5;
        font('bold', 6.5, [91, 102, 112]); doc.text(t('pdf.leg') + ':', lx, ly); lx += 16;
        [...usedL].filter(Boolean).sort().forEach((code) => { const col = lsty(code)[0]; if (lx > PW - M - 14) { lx = M + 16; ly += 4.2; } doc.setFillColor.apply(doc, rgb(col)); doc.setDrawColor(150, 160, 168); doc.rect(lx, ly - 2.6, 3.2, 3.2, 'FD'); font('normal', 6.5, [12, 40, 57]); doc.text(code, lx + 4.2, ly); lx += 13; });
        lx = M; ly += 4.6; font('bold', 6.5, [91, 102, 112]); doc.text(t('pdf.legZ') + ':', lx, ly); lx += 16;
        ZROWS.filter((z) => usedZ.has(z)).forEach((z) => { const col = ZCOL[z]; const lab = (z === 'SEAM' ? 'S…' : z) + ' ' + t('z.' + z); const w = doc.getTextWidth(lab) + 7; if (lx + w > PW - M) { lx = M + 16; ly += 4.2; } doc.setFillColor.apply(doc, rgb(col)); doc.rect(lx, ly - 2.6, 3.2, 3.2, 'F'); font('normal', 6.5, [12, 40, 57]); doc.text(lab, lx + 4.2, ly); lx += w + 3; });
        font('normal', 6.5, [138, 148, 157]);
        doc.text(t('pdf.made', today(), t('pre.' + PRESET)), M, PH - 5);
        doc.text(t('pdf.page', pi + 1, pages.length), PW - M, PH - 5, { align: 'right' });
      });
      doc.save(fileBase() + '.pdf');
    } catch (e) { showErr((e && e.message) || String(e)); }
    btns.forEach((b) => { b.disabled = false; });
  }

  /* ---------------- Хэл, таб ---------------- */
  function applyLang() {
    document.documentElement.lang = LANG;
    document.title = t('docTitle');
    document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.getAttribute('data-i18n')); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === LANG ? 'true' : 'false'));
    if (window.ETT) window.ETT.setLang(LANG);
  }
  function setTab(id) {
    ['gen', 'past', 'rules'].forEach((k) => { $('t-' + k).setAttribute('aria-selected', k === id ? 'true' : 'false'); $('p-' + k).classList.toggle('on', k === id); });
    if (id === 'rules') renderRules();
    if (id === 'past') { if (PAST.state === 'idle' && !PAST.holes.size && canEtt()) loadEtt(false); else renderPast(); }
    try { history.replaceState(null, '', id === 'past' ? location.pathname + location.search : '#' + id); } catch (e) { /* */ }
  }

  function boot() {
    loadSet(); applyLang(); renderSide(); render(); showErr('');
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang === 'en' ? 'en' : 'mn'; store.set('dr_lang', LANG); applyLang(); renderSide(); render(); if ($('p-rules').classList.contains('on')) renderRules(); if ($('p-past').classList.contains('on')) renderPast(); }));
    $('t-gen').addEventListener('click', () => setTab('gen')); $('t-rules').addEventListener('click', () => setTab('rules')); $('t-past').addEventListener('click', () => setTab('past'));
    $('pEtt').addEventListener('click', () => loadEtt(true));
    const pf = $('pastFile'); $('pFile').addEventListener('click', () => pf.click()); pf.addEventListener('change', () => { if (pf.files[0]) openPastFile(pf.files[0]); pf.value = ''; });
    $('pUse').addEventListener('click', usePastLog);
    $('pastList').addEventListener('keydown', (e) => {   // ↑ ↓ — дараагийн цооног
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const ks = [...PAST.holes.keys()], i = ks.indexOf(PAST.sel), j = Math.max(0, Math.min(ks.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      e.preventDefault(); if (j !== i) pickPast(ks[j], true);
    });
    $('pzIn').addEventListener('click', () => { const p = PAST.holes.get(PAST.sel); if (!p) return; PPM = ppmNow(p, 'pastLog') * 1.4; SCALE = -1; renderPastDetail(); });
    $('pzOut').addEventListener('click', () => { const p = PAST.holes.get(PAST.sel); if (!p) return; PPM = Math.max(0.5, ppmNow(p, 'pastLog') / 1.4); SCALE = -1; renderPastDetail(); });
    if (window.SP_PAST) { PAST.holes = fromEmbedded(window.SP_PAST); PAST.src = 'emb'; PAST.name = window.SP_PAST.name || ''; PAST.state = 'ok'; PAST.pdfOnly = window.SP_PAST.pdfOnly || []; PAST.planCount = window.SP_PAST.planCount || 0; PAST.sel = PAST.holes.size ? [...PAST.holes.keys()][0] : null; }
    $('filterToggle').addEventListener('click', () => { const o = document.body.classList.toggle('filters-open'); $('filterToggle').setAttribute('aria-expanded', o ? 'true' : 'false'); });
    const fi = $('file');
    fi.addEventListener('change', () => { if (fi.files[0]) openFile(fi.files[0]); fi.value = ''; });
    $('pickBtn').addEventListener('click', () => fi.click());
    const dz = $('drop');
    dz.addEventListener('click', () => fi.click());
    dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } });
    ['dragenter', 'dragover'].forEach((ev) => document.addEventListener(ev, (e) => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); dz.classList.add('over'); } }));
    ['dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, (e) => { if (ev === 'dragleave' && e.relatedTarget) return; dz.classList.remove('over'); }));
    document.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) { e.preventDefault(); openFile(e.dataTransfer.files[0]); } });
    ['demoBtn', 'demoBtn2'].forEach((id) => $(id).addEventListener('click', runDemo));
    ['tplBtn', 'tplBtn2'].forEach((id) => $(id).addEventListener('click', downloadTemplate));
    ['xlsBtn', 'xlsBtnTop'].forEach((id) => $(id).addEventListener('click', exportXlsx));
    ['pdfBtn', 'pdfBtnTop'].forEach((id) => $(id).addEventListener('click', exportPdf));
    $('resetBtn').addEventListener('click', () => { OVER = { zones: {} }; saveSet(); renderSide(); recalc(); });
    $('zIn').addEventListener('click', () => { const p = PLANS.get(SEL); if (!p) return; PPM = ppmNow(p) * 1.4; SCALE = -1; renderLog(); });
    $('zOut').addEventListener('click', () => { const p = PLANS.get(SEL); if (!p) return; PPM = Math.max(0.5, ppmNow(p) / 1.4); SCALE = -1; renderLog(); });
    let back = false; try { back = sessionStorage.getItem('sp_past') === '1'; sessionStorage.removeItem('sp_past'); } catch (e) { /* */ }
    if (back || /[?&]code=/.test(location.search)) { setTab('past'); loadEtt(false); }
    else if (location.hash === '#rules') setTab('rules');
    else if (location.hash === '#gen') setTab('gen');
    else setTab('past');
    if (window.SP_FIXTURE) setData({ name: window.SP_FIXTURE.name, sheet: '', rows: window.SP_FIXTURE.rows.length - 1 }, SPE.readRows(window.SP_FIXTURE.rows));
  }
  window.SP = { boot, _plans: () => PLANS };
})();
