/* =====================================================================
   RegaPro · ЭТТ · Мэдээллийн урсгал
   Сайтын өгөгдөл хаанаас ирж (Survey123, OneDrive → notebook, админ товч), ArcGIS-д хаана хадгалагдаж,
   аль хэрэгсэлд харагддагийг тайлбарлана. Нэвтэрсний дараа давхарга бүрийн сүүлд өөрчлөгдсөн цагийг шууд шалгана.
   ===================================================================== */
(function () {
  'use strict';
  const CONFIG = { portalUrl: 'https://indi2435f4406830.maps.arcgis.com', appId: 'nZpUBgxKIR0dSIDO' };
  const SV = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = (path, name) => '<a href="../' + path + '">' + esc(name) + '</a>';
  const pill = (k) => ({ direct: '<span class="pill p-direct">шууд</span>', nb: '<span class="pill p-nb">notebook</span>', admin: '<span class="pill p-admin">админ</span>', static: '<span class="pill p-static">хөтөч</span>', paused: '<span class="pill p-paused">түр зогссон</span>' }[k] || '');

  /* ---------- талбайн маягтууд ---------- */
  const FIELD = [
    ['Геотехникийн ажлын өдөр тутмын мэдээ', 'Өрөмдлөгийн геологич', [['dailyreport/', 'Өдөр тутмын тайлан'], ['drilling-map/', 'Өрөмдлөгийн зураг'], ['3d/', '3D орчин'], ['project/', 'Төслийн тойм']]],
    ['Rock Sample Logging', 'Дээж авагч', [['rock-sampling/', 'Чулуулгийн дээжлэлт'], ['work-orders/', 'Захиалгын хуудас'], ['lab-progress/#insp', 'Лаборатори (дээж авах үеийн зураг)']]],
    ['R1 Geotech Drilling Run Photos', 'Геологич', [['run-info/', 'Run-ийн мэдээлэл']]],
    ['SAMPLE COC (дээж тээвэр)', 'Дээж хүргэгч', [['transportation/', 'Тээвэр'], ['sample-list/', 'Дээжийн жагсаалт']]],
    ['Дээжийн хадгалалтын температур', 'Агуулахын ажилтан', [['monitoring/', 'Мониторинг']]],
    ['Water Depth', 'Геологич', [['water-depth/', 'Усны түвшин']]],
    ['ХАБ-ын тайлан', 'ХАБ-ын ажилтан', [['safety/', 'ХАБ']]],
    ['Лабын туршилтын маягтууд (UCS, Triaxial, Tensile, SG …)', 'Лаб / notebook', [['sample-list/', 'Дээжийн жагсаалт']]]
  ];

  /* ---------- notebook-ууд ---------- */
  const NB = [
    ['Summary Sheet → Lab_Summary', 'Summary Sheet_all.xlsx', 'Lab_Summary', 'Өдөр бүр', [['lab-progress/#sum', 'Лаборатори → Нэгдсэн хүснэгт']]],
    ['Work order sync', 'All work order.xlsx', 'Work_order', 'Хуваарьт', [['work-orders/', 'Захиалгын хуудас'], ['lab-progress/', 'Лаборатори']]],
    ['Sample Inspection sync', 'Sample_Inspection.xlsx', 'Sample_inspection', 'Цаг тутам', [['lab-progress/#insp', 'Лаборатори → Дээжийн бүртгэл (ЭТТ хариу)']]],
    ['Lab daily report sync', 'Daily_report.xlsx', 'daily_report', 'Хуваарьт', [['lab-progress/#days', 'Лаборатори → Өдөр тутмын бүртгэл, Тойм, Цооногоор']]],
    ['Хурдны шалгалт', 'Лабын машины raw файлууд', 'Lab_Speed', 'Өдөр бүр', [['lab-progress/', 'Лаборатори → Чанарын хяналт']]],
    ['QA шинэчлэлт', 'QA_web.xlsx (QC Checker-ийн тайлан)', 'Lab_QA', 'Сард 1 удаа', [['lab-progress/', 'Лаборатори → Чанарын хяналт']]],
    ['Тест бүрийн avtomate (06_UCS, 07_Triaxial, 03_Moist …)', '0. Data entry 01–10 эксэлүүд', 'Тест бүрийн Survey123 давхарга', '<span class="pill p-paused">10-р сарын 12-оос түр зогсоосон</span>', [['sample-list/', 'Дээжийн жагсаалт']]],
    ['TY Data Excel Change Audit', 'TY Data эксэлүүд', 'Өөрчлөлтийн бүртгэл', 'Хуваарьт', []]
  ];

  /* ---------- хэрэгслүүд ---------- */
  const TOOLS = [
    ['guides/', 'Ашиглах заавар', 'ETT_guides (видео, алхмын зураг хавсралтаар)', 'admin'],
    ['data-flow/', 'Мэдээллийн урсгал', 'Энэ хуудас; давхаргуудын сүүлд өөрчлөгдсөн цагийг шууд шалгана', 'direct'],
    ['project/', 'Төслийн тойм', 'Төслийн мэдээлэл кодонд; хуваарь нь өдөр тутмын мэдээ, лабын тайлан, захиалгаас', 'direct'],
    ['sampling-plan/', 'Дээжлэлтийн төлөвлөгөө', 'Хэрэглэгчийн оруулсан логийн Excel/CSV; тооцоо хөтөч дотор, хадгалагдахгүй', 'static'],
    ['dailyreport/', 'Өдөр тутмын тайлан', 'Өдөр тутмын мэдээ + төлөвлөсөн цооногийн давхарга + Rock Sample Logging', 'direct'],
    ['run-info/', 'Run-ийн мэдээлэл', 'R1 Run Photos', 'direct'],
    ['rock-sampling/', 'Чулуулгийн дээжлэлт', 'Rock Sample Logging', 'direct'],
    ['sample-log/', 'Дээжийн лог', 'Өдөр тутмын мэдээ + Rock Sample Logging', 'direct'],
    ['water-depth/', 'Усны түвшин', 'Water Depth', 'direct'],
    ['sample-list/', 'Дээжийн жагсаалт', 'Лабын туршилтын давхаргууд + SAMPLE COC', 'direct'],
    ['monitoring/', 'Мониторинг', 'Температурын маягт', 'direct'],
    ['transportation/', 'Тээвэр', 'SAMPLE COC', 'direct'],
    ['work-orders/', 'Захиалгын хуудас', 'Work_order + Rock Sample Logging', 'nb'],
    ['lab-progress/', 'Лаборатори', 'daily_report, Sample_inspection, Lab_Summary, Lab_Speed, Lab_QA, Work_order, Sample_photos, ETT_response, дээжлэлтийн зураг', 'nb'],
    ['safety/', 'ХАБ', 'ХАБ-ын маягт', 'direct'],
    ['drilling-map/', 'Өрөмдлөгийн зураг', 'Өдөр тутмын мэдээ', 'direct'],
    ['3d/', 'Цооногийн 3D орчин', 'Өдөр тутмын мэдээ + дэлхийн суурь зураг', 'direct']
  ];
  const TOOL_EXTRA = { 'lab-progress/': ' ' + pill('admin'), 'guides/': '' };

  /* ---------- шинэлэг байдал: давхарга бүр ---------- */
  const FRESH = [
    ['Өдөр тутмын мэдээ', 'survey123_de52e203fb8f4910a02c81194d7b2607', 'direct', [['dailyreport/', 'Өдөр тутмын тайлан']]],
    ['Rock Sample Logging', 'service_e2a62e28a59f48c0a380402e682d994d', 'direct', [['rock-sampling/', 'Чулуулгийн дээжлэлт']]],
    ['R1 Run Photos', 'service_c8efe5127ff14b08829de32219ec6bf5', 'direct', [['run-info/', 'Run-ийн мэдээлэл']]],
    ['SAMPLE COC', 'service_9eea19fc974a49cabedd04988b7b0d98', 'direct', [['transportation/', 'Тээвэр']]],
    ['Температур', 'service_ae1a21da9dcf4bbeab35bafbed2dcc55', 'direct', [['monitoring/', 'Мониторинг']]],
    ['Water Depth', 'service_a6bacbe471e54406a417b92d56024e69', 'direct', [['water-depth/', 'Усны түвшин']]],
    ['ХАБ', 'service_7f5c1e16361743c89a88da97b88b5fa6', 'direct', [['safety/', 'ХАБ']]],
    ['daily_report', 'daily_report', 'nb', [['lab-progress/#days', 'Лаборатори']]],
    ['Sample_inspection', 'Sample_inspection', 'nb', [['lab-progress/#insp', 'Лаборатори']]],
    ['Lab_Summary', 'Lab_Summary', 'nb', [['lab-progress/#sum', 'Лаборатори']]],
    ['Work_order', 'Work_order', 'nb', [['work-orders/', 'Захиалгын хуудас']]],
    ['Lab_Speed', 'Lab_Speed', 'nb', [['lab-progress/', 'Лаборатори']]],
    ['Lab_QA', 'Lab_QA', 'nb', [['lab-progress/', 'Лаборатори']]],
    ['Sample_photos', 'Sample_photos', 'admin', [['lab-progress/#insp', 'Лаборатори']]],
    ['ETT_response', 'ETT_response', 'admin', [['lab-progress/#insp', 'Лаборатори']]],
    ['ETT_guides', 'ETT_guides', 'admin', [['guides/', 'Ашиглах заавар']]]
  ];

  /* ---------- диаграмын тайлбар ---------- */
  const NODES = {
    field: { t: 'Талбай · Survey123', c: '#f59e4c', tag: 'Эх сурвалж 1', p: 'Талбайн ажилчид утас, таблетаар маягт бөглөнө.', li: ['Өдөр тутмын мэдээ, Rock Sample Logging, Run Photos, SAMPLE COC, температур, Water Depth, ХАБ', 'Бөглөсөн даруйд ArcGIS-ийн давхаргад бичигдэнэ — дунд нь notebook байхгүй', 'Зураг нь хавсралт болж хадгалагдана', 'Сайтад хэдэн секундэд, «Шинэчлэх» дарахад харагдана'] },
    lab: { t: 'Лаборатори · OneDrive', c: '#b49cff', tag: 'Эх сурвалж 2', p: 'Лабынхан туршилтын үр дүнг Excel-д бичиж OneDrive-д хадгална.', li: ['TY Data → 0. Data entry: 01_Sample_prep … 10_Moisture Sensitivity, Daily_report, Sample_Inspection', 'Summary Sheet_all.xlsx — нэгдсэн үр дүн', 'All work order.xlsx — захиалгын хуудсууд', 'ArcGIS эксэлийг шууд уншдаггүй → notebook хуулна'] },
    photo: { t: 'Дээжийн зураг', c: '#b49cff', tag: 'Эх сурвалж 2', p: 'Лабынхан өдөр бүр 00.Sample Inspection зургийг цооног бүрийн хавтсанд хийнэ.', li: ['TY Data → 2. Sample Photos → <цооног>', 'Компьютер дээр OneDrive-аар sync хийгдсэн хавтас', 'Админы товчоор сайт руу хуулагдана'] },
    nb: { t: 'Notebook', c: '#5b3fb5', tag: 'Гүүр', p: 'ArcGIS Online дотор ажилладаг Python скрипт. Хуваарийн дагуу өөрөө ажиллана.', li: ['OneDrive-ийн хуваалцах холбоосоор Excel татна', 'Шалгалтад тэнцэхгүй бол юу ч бичихгүй', 'Зөвхөн шинэ, өөрчлөгдсөн мөрийг бичнэ', 'Хуваарийг ArcGIS → Notebook → Tasks-аас удирдана'] },
    admin: { t: 'Админы товч', c: '#2E8B33', tag: 'Гар ажиллагаа', p: 'Лаборатори → «Дээжийн зураг шинэчлэх» карт (зөвхөн админд).', li: ['Компьютер дээрх «2. Sample Photos» хавтсыг хөтчөөр уншина', 'Шинэ зургийг 2048 px болгон жижигрүүлж хуулна', 'Файлын нэрээр таньдаг тул давхардахгүй', 'Өдөрт 1 удаа дарахад хангалттай'] },
    agol: { t: 'ArcGIS Online', c: '#1b64be', tag: 'Төв агуулах', p: 'Бүх өгөгдлийн төв. Сайт зөвхөн эндээс уншина.', li: ['Талбайн давхаргууд: Survey123-ийн маягт бүр', 'Лабын хүснэгтүүд: notebook бичдэг', 'Сайтын хүснэгтүүд: Sample_photos, ETT_response, ETT_guides', 'ЭТТ группт хуваалцсан; гишүүд зөвхөн уншина', 'Notebook-ууд энд ажиллана'] },
    site: { t: 'regapro.com/ett', c: '#2E8B33', tag: 'Сайт', p: 'Хэрэглэгч нэвтэрсний дараа хөтөч ArcGIS-ээс өгөгдлийг шууд уншиж тайлан, график болгоно.', li: ['16 хэрэгсэл, зүүн цэсээр шилжинэ', 'Өгөгдөл сайт дээр хадгалагдахгүй', 'ЭТТ хариу, засвар, зураг зэрэг цөөн зүйлийг ArcGIS руу буцааж бичнэ', 'Админд «Өгөгдлийн чанар» таб, «Засах» товч нэмэгдэнэ'] },
    users: { t: 'Хэрэглэгчид', c: '#9aa7b2', tag: 'Хэн үздэг', p: 'ArcGIS-ийн байгууллагын гишүүн, ЭТТ группт байгаа хүмүүс.', li: ['ЭТТ, Таван Үндэс, RegaPro', 'Анх нэвтрэхэд «Request for Permission» дээр Allow дарна', 'Нэвтрэлт тухайн табад хадгалагдана'] },
    gh: { t: 'GitHub', c: '#9aa7b2', tag: 'Сайтын код', p: 'Сайтын HTML/JS файлууд bmerdene81/regapro-site репод байна. GitHub Pages тэднийг regapro.com дээр байршуулна.', li: ['Бодит өгөгдөл, Excel, зураг энд хэзээ ч ордоггүй', 'Компьютер дээрх хуулбар: D:\\Regapro\\regapro-site\\regapro.com', 'Файл орсноос ~1 минутын дараа сайт шинэчлэгдэнэ'] }
  };

  function renderTables() {
    $('tbField').innerHTML = FIELD.map(([f, who, tl]) => '<tr><td><b>' + esc(f) + '</b></td><td>' + esc(who) + '</td><td>' + tl.map(([p, n]) => link(p, n)).join(', ') + '</td></tr>').join('');
    $('tbNb').innerHTML = NB.map(([n, src, dst, when, tl]) => '<tr><td><b>' + esc(n) + '</b></td><td>' + esc(src) + '</td><td><code>' + esc(dst) + '</code></td><td>' + (/^</.test(when) ? when : esc(when)) + '</td><td>' + (tl.length ? tl.map(([p, nm]) => link(p, nm)).join(', ') : '<span class="muted">— (хяналтад)</span>') + '</td></tr>').join('');
    $('tbTools').innerHTML = TOOLS.map(([p, n, src, k]) => '<tr><td>' + link(p, n) + '</td><td>' + esc(src) + '</td><td>' + pill(k) + (TOOL_EXTRA[p] || '') + '</td></tr>').join('');
  }

  /* ---------- диаграм ---------- */
  function wireDiagram() {
    const svg = $('diaSvg'), dia = $('dia'), side = $('side');
    const nodes = [...svg.querySelectorAll('.node')], edges = [...svg.querySelectorAll('.edge')];
    edges.forEach((e) => e.setAttribute('marker-end', 'url(#ar)'));
    const pick = (id) => {
      nodes.forEach((n) => n.classList.toggle('on', n.dataset.node === id));
      dia.classList.add('focus');
      edges.forEach((e) => { const hot = e.dataset.a === id || e.dataset.b === id; e.classList.toggle('hot', hot); e.setAttribute('marker-end', hot ? 'url(#arh)' : 'url(#ar)'); });
      svg.querySelectorAll('.elbl').forEach((l) => l.classList.toggle('hot', $(l.dataset.e).classList.contains('hot')));
      const d = NODES[id]; if (!d) return;
      const from = edges.filter((e) => e.dataset.b === id).map((e) => NODES[e.dataset.a].t), to = edges.filter((e) => e.dataset.a === id).map((e) => NODES[e.dataset.b].t);
      side.innerHTML = '<span class="tag" style="background:' + d.c + '22;color:#22303b;border:1px solid ' + d.c + '">' + esc(d.tag) + '</span><h3>' + esc(d.t) + '</h3><p>' + esc(d.p) + '</p><ul>' + d.li.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>'
        + (from.length ? '<p class="hint" style="margin-top:10px"><b>Хаанаас ирдэг:</b> ' + esc(from.join(', ')) + '</p>' : '')
        + (to.length ? '<p class="hint"><b>Хаашаа явдаг:</b> ' + esc(to.join(', ')) + '</p>' : '');
    };
    nodes.forEach((n) => {
      n.addEventListener('click', () => pick(n.dataset.node));
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n.dataset.node); } });
    });
    // урсгалын хөдөлгөөн: холбоос бүрээр цэг гүйнэ (хөдөлгөөн багасгах тохиргоотой бол үгүй)
    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      const NS = 'http://www.w3.org/2000/svg';
      edges.forEach((e, i) => {
        const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', '3.5'); c.setAttribute('class', 'pkt');
        const am = document.createElementNS(NS, 'animateMotion'); am.setAttribute('dur', (2.4 + (i % 3) * 0.5) + 's'); am.setAttribute('repeatCount', 'indefinite'); am.setAttribute('path', e.getAttribute('d'));
        c.appendChild(am); svg.insertBefore(c, svg.querySelector('.node'));
      });
    }
    pick('agol');
  }

  /* ---------- шинэлэг байдал ---------- */
  let API = null;
  const ago = (ms) => {
    const m = Math.round((Date.now() - ms) / 60000);
    if (m < 60) return m + ' минутын өмнө'; const h = Math.round(m / 60); if (h < 48) return h + ' цагийн өмнө'; return Math.round(h / 24) + ' хоногийн өмнө';
  };
  const ts = (ms) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
  async function checkFresh() {
    const tb = $('tbFresh'); tb.innerHTML = '<tr><td colspan="4" class="muted">Шалгаж байна…</td></tr>';
    const rows = await Promise.all(FRESH.map(async ([name, svc, kind, tl]) => {
      try {
        const d = await API(SV + svc + '/FeatureServer/layers');
        const all = [...(d.layers || []), ...(d.tables || [])];
        const t = Math.max(0, ...all.map((l) => (l.editingInfo && (l.editingInfo.lastEditDate || l.editingInfo.dataLastEditDate)) || 0));
        return { name, kind, tl, t };
      } catch (e) { return { name, kind, tl, t: null, err: true }; }
    }));
    rows.sort((a, b) => (b.t || 0) - (a.t || 0));
    tb.innerHTML = rows.map((r) => {
      const age = r.t ? Date.now() - r.t : null;
      const dot = r.t ? (age < 864e5 ? 'g' : age < 7 * 864e5 ? 'y' : 'o') : '';
      const when = r.err ? '<span class="muted">шалгаж чадсангүй</span>' : r.t ? '<span class="age"><span class="dot ' + dot + '"></span>' + esc(ago(r.t)) + '</span> <span class="muted">(' + esc(ts(r.t)) + ')</span>' : '<span class="muted">мэдээлэлгүй</span>';
      return '<tr><td><b>' + esc(r.name) + '</b></td><td>' + pill(r.kind) + '</td><td>' + when + '</td><td>' + r.tl.map(([p, n]) => link(p, n)).join(', ') + '</td></tr>';
    }).join('');
  }

  /* ---------- суурь ---------- */
  function showError(s) { const b = $('errbox'); b.textContent = s; b.style.display = 'block'; $('loading').style.display = 'none'; }
  function start() {
    $('loading').style.display = 'none'; $('signin').style.display = 'none'; $('df').hidden = false;
    renderTables(); wireDiagram(); checkFresh();
    $('freshBtn').addEventListener('click', checkFresh);
    if (location.hash && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
  }
  function boot() {
    if (window.DATAFLOW_FIXTURE) { API = window.DATAFLOW_FIXTURE; start(); return; }   // зөвхөн локал туршилтад
    if (typeof window.require !== 'function') { showError('Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.'); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = (url) => esriRequest(url, { query: { f: 'json' }, responseType: 'json' }).then((r) => r.data);
      let started = false;
      const go = () => {
        if (started) return; started = true;
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          const u = (p.user && (p.user.fullName || p.user.username)) || '', ub = $('userBtn');
          if (u) { ub.hidden = false; ub.textContent = u + ' · Гарах'; ub.onclick = () => { esriId.destroyCredentials(); location.reload(); }; }
          start();
        }).catch(() => start());
      };
      esriId.checkSignInStatus(sharing).then(go).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(go).catch((e) => showError(String((e && e.message) || e)));
      });
    }, () => showError('Шаардлагатай сан ачаалагдсангүй.'));
  }
  window.DATAFLOW = { boot };
})();
