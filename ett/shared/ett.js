/* =====================================================================
   RegaPro · GeoXplore («Хээрээс 3D хүртэл — бодит цагаар»; хуучин нэр «ЭТТ хэрэгслийн төв») — нийтлэг скрипт
   - ETT.mountNav({ active, base }) : хэрэгсэл доторх зүүн цэс
   - ETT.hub()                      : /ett/ төв нүүр (нэвтрэлт, товч мэдээ, хэрэгслүүд)
   Нэвтрэлт: ArcGIS OAuth (нэг апп, нэг домэйн → бүх хэрэгсэлд нэг нэвтрэлт)
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Газрын зургийн сангийн «зангуу» скрипт (2026-12-22) ----------
     Сан ачаалагдахдаа хуудасны ЭХНИЙ <script>-ийг санаж аваад, дараагийн хэсгүүдээ түүний өмнө нэмдэг. Хөтчийн нэмэлт
     (extension) өөрийн скриптээ эхэнд оруулж, дараа нь арилгавал «Cannot read properties of null (reading 'insertBefore')»
     алдаа гардаг. Иймд санг ачаалах хүртэл эхний скриптийн оронд хэзээ ч арилдаггүй энэ скриптийг (ett.js) өгнө. */
  const SCR = document.currentScript, scrOff = () => { if (Object.prototype.hasOwnProperty.call(document, 'getElementsByTagName')) delete document.getElementsByTagName; };
  if (SCR) { document.getElementsByTagName = (t) => (String(t).toLowerCase() === 'script' ? [SCR] : Document.prototype.getElementsByTagName.call(document, t)); window.addEventListener('load', scrOff, { once: true }); }

  const CFG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    legacyDashboard: 'https://indi2435f4406830.maps.arcgis.com/apps/dashboards/a30d0161c39640cbab65400e4e4a224a',
    survey123: 'https://survey123.arcgis.com/surveys',
    appVer: '20261129a'
  };

  /* ---------- Хэл: тайлантай ижил хадгалалт (dr_lang) ---------- */
  const readLang = () => { try { return JSON.parse(localStorage.getItem('dr_lang')) === 'en' ? 'en' : 'mn'; } catch (e) { return 'mn'; } };
  const saveLang = (l) => { try { localStorage.setItem('dr_lang', JSON.stringify(l)); } catch (e) { /* хаалттай */ } };
  let LANG = readLang();

  const STR = {
    mn: {
      docTitle: 'GeoXplore · ЭТТ · RegaPro', hubTitle: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', hubSub: 'regapro.com/ett',
      checking: 'Нэвтрэлт шалгаж байна…', gateKick: 'ЭТТ ДАЛД УУРХАЙН ГЕОТЕХНИКИЙН СУДАЛГАА', gateTitle: 'GeoXplore',
      gateLead: 'Өрөмдлөг, дээжлэлт, лабораторийн ажлын функцууд нэг дор.',
      gateB1: 'Өдөр тутмын өрөмдлөгийн тайлан', gateB2: 'Удахгүй: чулуулгийн дээжлэлт, дээж тээвэрлэлт, дээжийн жагсаалт…',
      signinH: 'Нэвтрэх', signinP: 'Нэг удаа нэвтэрвэл бүх функцэд нэвтэрсэн хэвээр байна.',
      signinBtn: 'Нэвтрэх',
      hello: 'Сайн байна уу, {0}', helloAnon: 'Сайн байна уу', asof: 'Мэдээллийн огноо: {0} · Улаанбаатарын цаг (UTC+8)',
      search: 'Функц хайх…', today: 'Сүүлийн өдрийн товч', todaySrc: 'бодит цагаар', openDaily: 'Дэлгэрэнгүй тайлан →',
      kMetres: 'Өрөмдсөн', kSamples: 'Авсан дээж', kActive: 'Идэвхтэй цооног', kSent: 'Лаб руу илгээсэн',
      vsPrev: '{0} өмнөх өдрөөс', sentSub: '{0} хоногт · сүүлд {1} · {2} ш', sentNone: '{0} хоногт илгээгээгүй', noActive: 'Тухайн өдөр өрөмдлөггүй',
      loadingSum: 'Товч мэдээ ачаалж байна…', errSum: 'Товч мэдээ ачаалж чадсангүй: {0}', noData: 'Өгөгдөл алга',
      tools: 'Платформын функцууд', 'st.ready': 'Бэлэн', 'st.soon': 'Удахгүй', 'st.planned': 'Төлөвлөгөө',
      legacyNow: 'Одоогоор: хуучин dashboard ↗', legacyShort: 'Хуучин dashboard ↗', noTools: 'Хайлтад тохирох функц алга.',
      news: 'Сүүлийн шинэчлэлт', links: 'Шуурхай холбоос', lS123: 'Маягтууд ↗', lAgol: 'Өгөгдлийн портал ↗', lLegacy: 'Хуучин dashboard ↗', lSite: 'RegaPro сайт',
      gBtn: 'Ашиглах заавар', gAll: 'Бүх заавар ↗', gClose: 'Хаах',
      signout: 'Гарах', navHome: 'ЭТТ', navHub: 'Төв', navAll: 'Бүгд', navLabel: 'Платформын функцууд', navSoon: 'удахгүй', crumb: 'GeoXplore',
      errLib: 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.', errSignin: 'Нэвтэрч чадсангүй: {0}',
      uM: 'м', uPcs: 'ш',
      crumbHub: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', heroA: 'Хээрээс 3D хүртэл\u00a0—', heroB: 'бодит\u00a0цагаар',
      heroLead: 'Цооногийн\u00a0мэдээлэл · Мэдээлэл\u00a0боловсруулалт · Дүрслэл · 3D\u00a0геологийн\u00a0загварчлал',
      ctaDaily: 'Өдөр тутмын тайлан', ctaTools: 'Бүх функц', toolsEyebrow: 'Платформын функцууд', toolsTitle: 'Ажлын хэсэг бүрт — нэг функц',
      toolsLead: 'Бэлэн болсон функц шууд нээгдэнэ. Бусад нь шинээр хийгдэх хүртэл хуучин dashboard-оор ажиллана.',
      'n.ready': '{0} бэлэн', 'n.soon': '{0} удахгүй', 'n.planned': '{0} төлөвлөгөө',
      open: 'Нээх →', asofShort: '{0}-ны мэдээ',
      lkHole: 'Энэ цооног бусад функцэд:', lkMenu: '{0} — бусад функцэд', lkSample: 'Дээжийн паспорт ↗', lkSampleT: '{0} — дээжийн жагсаалтад нээх'
    },
    en: {
      docTitle: 'GeoXplore · ETT · RegaPro', hubTitle: 'ETT Underground Mine Geotechnical Investigation', hubSub: 'regapro.com/ett',
      checking: 'Checking sign-in…', gateKick: 'ETT UNDERGROUND MINE GEOTECHNICAL INVESTIGATION', gateTitle: 'GeoXplore',
      gateLead: 'Drilling, sampling and laboratory tools in one place.',
      gateB1: 'Daily drilling report', gateB2: 'Coming: rock sampling, sample transport, sample list…',
      signinH: 'Sign in', signinP: 'Sign in once and every tool stays signed in.',
      signinBtn: 'Sign in',
      hello: 'Hello, {0}', helloAnon: 'Hello', asof: 'Data as of {0} · Ulaanbaatar time (UTC+8)',
      search: 'Search tools…', today: 'Latest day', todaySrc: 'live', openDaily: 'Full report →',
      kMetres: 'Drilled', kSamples: 'Samples', kActive: 'Active holes', kSent: 'Sent to lab',
      vsPrev: '{0} vs previous day', sentSub: 'in {0} days · last {1} · {2}', sentNone: 'none in {0} days', noActive: 'No drilling that day',
      loadingSum: 'Loading the summary…', errSum: 'Could not load the summary: {0}', noData: 'No data',
      tools: 'Tools', 'st.ready': 'Ready', 'st.soon': 'Soon', 'st.planned': 'Planned',
      legacyNow: 'For now: old dashboard ↗', legacyShort: 'Old dashboard ↗', noTools: 'No tools match your search.',
      news: 'Recent updates', links: 'Quick links', lS123: 'Forms ↗', lAgol: 'Data portal ↗', lLegacy: 'Old dashboard ↗', lSite: 'RegaPro website',
      gBtn: 'User guide', gAll: 'All guides ↗', gClose: 'Close',
      signout: 'Sign out', navHome: 'ETT', navHub: 'Hub', navAll: 'All', navLabel: 'ETT tools', navSoon: 'soon', crumb: 'GeoXplore',
      errLib: 'A required library did not load. Check the connection and reload.', errSignin: 'Sign-in failed: {0}',
      uM: 'm', uPcs: '',
      crumbHub: 'ETT Underground Mine Geotechnical Investigation', heroA: 'Field to 3D\u00a0—', heroB: 'in\u00a0real\u00a0time',
      heroLead: 'Drillhole\u00a0data · Data\u00a0processing · Visualization · 3D\u00a0geological\u00a0modelling',
      ctaDaily: 'Daily report', ctaTools: 'All tools', toolsEyebrow: 'Tools', toolsTitle: 'One tool for each part of the work',
      toolsLead: 'Ready tools open straight away. The rest keep running on the old dashboard until they are rebuilt.',
      'n.ready': '{0} ready', 'n.soon': '{0} soon', 'n.planned': '{0} planned',
      open: 'Open →', asofShort: 'data as of {0}',
      lkHole: 'This hole in other tools:', lkMenu: '{0} — other tools', lkSample: 'Sample passport ↗', lkSampleT: 'Open {0} in the sample list'
    }
  };
  const t = (k, ...a) => String(STR[LANG] && k in STR[LANG] ? STR[LANG][k] : (k in STR.mn ? STR.mn[k] : k)).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* adminOnly хэрэгсэл (жишээ нь Мэдээллийн урсгал) зөвхөн ArcGIS админд цэс, хаб дээр харагдана (2026-12-13) */
  const isAdmin = () => { try { return sessionStorage.getItem('ett_admin') === '1'; } catch (e) { return false; } };
  const tools = () => (window.ETT_TOOLS || []).filter((x) => !x.adminOnly || isAdmin());
  const tx = (tool) => tool[LANG] || tool.mn;

  /* ---------- Дүрс тэмдэг (stroke SVG) ---------- */
  const ICONS = {
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.4"/><path d="M12 14.6v.01"/>',
    flow: '<circle cx="5" cy="6" r="2.5"/><circle cx="5" cy="18" r="2.5"/><rect x="14" y="9" width="7" height="6" rx="1.5"/><path d="M7.5 6h3a2 2 0 0 1 2 2v2.5M7.5 18h3a2 2 0 0 0 2-2v-2.5M12.5 12H14"/>',
    guide: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/><path d="M10.5 7.5v6l4.5-3z"/>',
    home: '<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    flask: '<path d="M9 3h6M10 3v6.5L4.6 18.2A1.8 1.8 0 0 0 6.1 21h11.8a1.8 1.8 0 0 0 1.5-2.8L14 9.5V3"/><path d="M7.2 15h9.6"/>',
    rock: '<path d="M3 17l3-8 6-4 6 3 3 7-5 4H7z"/><path d="M6 9l6 3 6-4M12 12v7"/>',
    run: '<rect x="8" y="2" width="8" height="20" rx="2"/><path d="M8 8h8M8 14h8"/>',
    pulse: '<path d="M2 12h4l3-8 4 16 3-8h6"/>',
    truck: '<path d="M2 6h13v11H2zM15 10h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
    drop: '<path d="M12 2s7 7.6 7 12.5A7 7 0 0 1 5 14.5C5 9.6 12 2 12 2z"/><path d="M8.5 15a3.5 3.5 0 0 0 3.5 3.5"/>',
    shield: '<path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    log: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v3h6V3M9 11h6M9 15h4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
    /* Цэсний бүлгийн дүрсүүд (2026-12-06) */
    sched: '<path d="M4 4v16h16"/><path d="M7.5 8h6M10.5 12h7M8.5 16h5"/>',
    corecol: '<rect x="9" y="3" width="6" height="18" rx="1.5"/><path d="M9 8h6M9 12.5h6M9 17h6"/><path d="M4 5.5h2.5M4 10h2.5M4 14.8h2.5M4 19h2.5"/>',
    rig: '<path d="M8 19L12 3.5 16 19"/><path d="M9.6 13h4.8M10.7 8.5h2.6"/><path d="M5 19h14"/><path d="M12 19v3"/>',
    corebox: '<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3 9.8h18M3 14.2h18"/><path d="M9 5.5v4.3M15.5 9.8v4.4M7 14.2v4.3M12.5 14.2v4.3"/>',
    crackcore: '<ellipse cx="12" cy="5" rx="5" ry="2"/><path d="M7 5v14a5 2 0 0 0 10 0V5"/><path d="M11.2 8l1.6 2.8-1.8 2.6 1.8 2.6-1 1.8"/>',
    maph: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><circle cx="6" cy="11" r="1.1"/><circle cx="12" cy="13.5" r="1.1"/><circle cx="17.5" cy="9.5" r="1.1"/>',
    block: '<path d="M12 3l8.5 4.3L12 11.6 3.5 7.3z"/><path d="M3.5 7.3v9.4L12 21l8.5-4.3V7.3"/><path d="M3.5 12l8.5 4.3 8.5-4.3M12 11.6V21"/>',
    model: '<path d="M12 2.5l4 2v4.6l-4 2-4-2V4.5z"/><path d="M7.5 11.5l4 2v4.6l-4 2-4-2v-4.6z"/><path d="M16.5 11.5l4 2v4.6l-4 2-4-2v-4.6z"/><path d="M8 4.5l4 2 4-2M3.5 13.5l4 2 4-2M12.5 13.5l4 2 4-2M12 6.5v4.6M7.5 15.5v4.6M16.5 15.5v4.6"/>',
    trend: '<path d="M3 20h18"/><path d="M4 16l4-5 4 3 5-6"/><circle cx="19" cy="6" r="2"/>',
    stamp: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M14 3v5h5v3"/><path d="M8.5 10h5M8.5 13h3"/><circle cx="17" cy="17" r="3.8"/><path d="M15.4 17l1.1 1.1 2-2.2"/>',
    order: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    plan: '<path d="M9 3h6v4H9z"/><path d="M15 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h4"/>',
    proj: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18M11 13v2h2v-2"/>',
    drill: '<path d="M12 2v12M8 4h8M6 9h12"/><path d="M9 14h6l-3 7z"/>'
  };
  const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.grid) + '</svg>';

  /* ---------- Хэрэгсэл доторх зүүн цэс ----------
     window.ETT_NAV байвал бүлгээр (олон хэрэгсэлтэй бүлэг дарахад / хулгана барихад
     баруун талд дэд цэс гарна), байхгүй бол хуучнаар хэрэгсэл бүрээр. */
  let NAV = null, FLY = null, FLY_T = null;
  const navItems = (g) => (g.items || []).map((it) => {
    if (typeof it === 'string') it = { tool: it };
    if (it.soon) return { soon: true, label: it[LANG] || it.mn };
    const x = tools().find((y) => y.id === it.tool);
    if (!x || !(x.status === 'ready' || x.status === 'soon' || (NAV && x.id === NAV.active))) return null;
    return { id: x.id, label: it[LANG] || (it.mn && LANG === 'mn' ? it.mn : '') || tx(x).name, path: x.path + (it.q ? '?' + it.q : ''), q: !!it.q, icon: x.icon };
  }).filter(Boolean);
  function renderNav() {
    if (!NAV) return;
    const { el, active, base } = NAV;
    closeFly(true);
    el.setAttribute('aria-label', t('navLabel'));
    const head = '<a class="ett-home" href="' + esc(base) + '" title="' + esc(t('crumb')) + '">' + icon('home') + '<b>' + esc(t('navHome')) + '</b></a><hr>';
    const tail = '<div class="ett-fill"></div><a href="' + esc(base) + '#tools" title="' + esc(t('tools')) + '">' + icon('grid') + '<span>' + esc(t('navAll')) + '</span></a>';
    const groups = window.ETT_NAV;
    if (!Array.isArray(groups) || !groups.length) {
      const items = tools().filter((x) => x.status === 'ready' || x.status === 'soon' || x.id === active);
      el.innerHTML = head + items.map((x) => '<a href="' + esc(base + x.path) + '"' + (x.id === active ? ' aria-current="page"' : '') + ' title="' + esc(tx(x).name) + '">' + icon(x.icon) + '<span>' + esc(tx(x).short) + '</span></a>').join('') + tail;
      return;
    }
    /* 2026-12-06: бүлэг бүр НЭГ товч (дэлгэдэг цэсгүй), цэсний үндсэн загвартай (өнгөгүй).
       Идэвхтэй хэрэгслийн бүлгийн хуудсанд таб мөрийг renderGroupRow бүтээнэ (бүлгийн өнгө g.color). */
    let cur = null;
    // band: 'log' | 'pulse' | 'strata' — дараалсан бүлгүүдийг GeoLog/GeoPulse/GeoStrata хүрээнд; 'foot' — доод хэсэгт (Бүгд-ийн дээр)
    const BANDS = { log: 'Log', pulse: 'Pulse', strata: 'Strata' };
    const html = groups.map((g, i) => {
      const gi = g[LANG] || g.mn, st = '';
      if (g.tool && g.tab) { // хэрэгслийн нэг таб руу шууд товч (жишээ нь Дээжлэлтийн төлөвлөгөө)
        const x = tools().find((y) => y.id === g.tool); if (!x) return '';
        const q = (window.ETT_TAB_QUERY || []).includes(x.id);
        return '<a class="ett-c" data-gi="' + i + '" href="' + esc(base + x.path + (q ? '?tab=' : '#') + g.tab) + '"' + st + ' title="' + esc(gi.name) + '">' + icon(g.icon) + '<span>' + esc(gi.short) + '</span></a>';
      }
      const live = groupTools(g, active);
      if (!live.length) return '';
      const on = live.some((x) => x.id === active);
      if (on) cur = g;
      return '<a class="ett-c" data-gi="' + i + '" href="' + esc(base + live[0].path) + '"' + (on ? ' aria-current="page"' : '') + st + ' title="' + esc(gi.name) + '">' + icon(g.icon) + '<span>' + esc(gi.short) + '</span></a>';
    });
    let body = '', foot = '', open = '';
    groups.forEach((g, i) => {
      const h = html[i]; if (!h) return;
      if (g.band === 'foot') { foot += h; return; }
      const bd = BANDS[g.band] ? g.band : '';
      if (bd !== open) { if (open) body += '</div>'; if (bd) body += '<div class="ett-band ett-b-' + bd + '"><b class="ett-bl">Geo<i>' + BANDS[bd] + '</i></b>'; open = bd; }
      body += h;
    });
    if (open) body += '</div>';
    el.innerHTML = head + body + '<div class="ett-fill"></div>' + (foot ? '<hr>' + foot : '') + tail.replace('<div class="ett-fill"></div>', '');
    if (cur) renderGroupRow(cur);
    tabButtons(groups, active, cur);
  }
  /* ---------- Бүлгийн хуудас (2026-12-06) ----------
     Бүлгийн хэрэгслүүд (давхардалгүй; q / soon мөргүй). */
  const groupTools = (g, active) => {
    const seen = new Set();
    return (g.items || []).map((it) => (typeof it === 'string' ? it : (it && !it.soon && !it.q ? it.tool : null)))
      .filter((id) => id && !seen.has(id) && seen.add(id))
      .map((id) => tools().find((y) => y.id === id))
      .filter((x) => x && (x.status === 'ready' || x.id === active));
  };
  /* Хуудасны таб мөр: бүлэг 2+ хэрэгсэлтэй бол бүх хэрэгслийн табууд хажуу хажуудаа, хэрэгсэл бүр гарчигтай.
     Одоогийн хэрэгслийн табууд нь өөрийнх нь товчнууд (app.js-ийн click ажиллана); бусад нь холбоос
     (#түлхүүр, эсвэл ETT_TAB_QUERY-д ?tab=түлхүүр). Газрын зураг / 3D-д таб самбарын дотор байдаг тул
     дээд мөрөнд орлуулагч товч (ett-px) гаргаж, самбарын табыг дарж, сонголтыг нь дагана.
     1 хэрэгсэлтэй бүлэг: хуудасны өөрийн таб мөр хэвээр, гарчиггүй (singleTabs). */
  function renderGroupRow(g) {
    const { active, base } = NAV, gi = g[LANG] || g.mn, live = groupTools(g, active);
    if (!live.length) return;
    if (live.length < 2) { singleTabs(g); return; }
    if (g.color) { document.body.style.setProperty('--gc', g.color); document.body.classList.add('ett-gc'); }
    const REG = window.ETT_TABS || {}, QRY = window.ETT_TAB_QUERY || [];
    const lbl = (tool, k) => { const r = (REG[tool] || []).find((x) => x[0] === k); return r ? (LANG === 'en' ? r[2] : r[1]) : k; };
    let row = NAV.row;
    if (!row) {
      const top = document.querySelector('body > header.top');
      if (!top) return;
      row = document.querySelector('body > nav.tabs');
      const own = row ? Array.from(row.querySelectorAll(':scope > [role=tab]')) : [];
      const side = row ? [] : Array.from(document.querySelectorAll('.stabs [role=tab][data-tab]'));
      if (!row) { row = document.createElement('nav'); row.className = 'tabs'; top.after(row); }
      const rest = Array.from(row.children).filter((c) => !own.includes(c));
      row.textContent = '';
      row.classList.add('ett-grow');
      live.forEach((x) => {
        const cl = document.createElement('div'); cl.className = 'ett-cl' + (x.id === active ? ' on' : ''); cl.dataset.tool = x.id;
        // Өөр хэрэгслийн гарчиг нь тэр хэрэгсэл рүү очих холбоос (жишээ нь «Мэдээллийн урсгал»)
        const h = document.createElement(x.id === active ? 'b' : 'a'); h.className = 'ett-cl-h'; if (x.id !== active) h.href = base + x.path; cl.appendChild(h);
        const tb = document.createElement('div'); tb.className = 'ett-cl-t'; cl.appendChild(tb);
        if (x.id === active) {
          own.forEach((b) => tb.appendChild(b));
          side.forEach((sb) => {
            const px = document.createElement('button'); px.type = 'button'; px.className = 'ett-px'; px.dataset.k = sb.dataset.tab;
            const sync = () => px.setAttribute('aria-current', String(sb.getAttribute('aria-selected') === 'true'));
            sync(); new MutationObserver(sync).observe(sb, { attributes: true, attributeFilter: ['aria-selected'] });
            px.addEventListener('click', () => sb.click());
            tb.appendChild(px);
          });
        }
        row.appendChild(cl);
      });
      rest.forEach((c) => row.appendChild(c));
      document.body.classList.add('ett-grp');
      NAV.row = row;
      const on = row.querySelector('.ett-cl.on');
      if (on && row.scrollWidth > row.clientWidth) requestAnimationFrame(() => { row.scrollLeft = Math.max(0, on.offsetLeft - 8); });
    }
    row.setAttribute('aria-label', gi.name);
    row.querySelectorAll('.ett-cl').forEach((cl) => {
      const x = tools().find((y) => y.id === cl.dataset.tool); if (!x) return;
      cl.querySelector('.ett-cl-h').textContent = tx(x).name;
      if (x.id === active) { cl.querySelectorAll('.ett-px').forEach((px) => { px.textContent = lbl(x.id, px.dataset.k); }); return; }
      const q = QRY.includes(x.id);
      cl.querySelector('.ett-cl-t').innerHTML = (REG[x.id] || []).map((r) => '<a class="ett-gtab' + (r[3] ? ' adm' : '') + '" href="' + esc(base + x.path + (q ? '?tab=' : '#') + r[0]) + '">' + esc(LANG === 'en' ? r[2] : r[1]) + '</a>').join('');
    });
    const h1 = document.querySelector('body > header.top h1');
    if (h1) {
      let gn = h1.querySelector('.ett-gname');
      if (!gn) {
        const tn = h1.lastElementChild;
        if (tn && !tn.classList.contains('ett-crumb') && !tn.classList.contains('ett-crumb-sep')) tn.classList.add('ett-tname');
        gn = document.createElement('span'); gn.className = 'ett-gname'; h1.appendChild(gn);
      }
      gn.textContent = gi.name;
    }
  }
  /* 1 хэрэгсэлтэй бүлэг: өөрийн таб мөрөнд таб нуух (g.hide) ба «удахгүй» таб нэмэх (g.soonTabs) */
  function singleTabs(g) {
    const row = document.querySelector('body > nav.tabs'); if (!row) return;
    if (!NAV.single) {
      (g.hide || []).forEach((k) => { const b = document.getElementById('t-' + k); if (b) b.hidden = true; });
      (g.soonTabs || []).forEach((st, i) => {
        const sp = document.createElement('span'); sp.className = 'ett-soon-tab'; sp.dataset.si = i; sp.setAttribute('aria-disabled', 'true');
        const before = st.before ? document.getElementById('t-' + st.before) : null;
        row.insertBefore(sp, before && before.parentNode === row ? before : null);
      });
      NAV.single = true;
    }
    row.querySelectorAll('.ett-soon-tab').forEach((sp) => { const st = (g.soonTabs || [])[+sp.dataset.si]; if (st) sp.innerHTML = esc(st[LANG] || st.mn) + '<em>' + esc(t('navSoon')) + '</em>'; });
  }
  /* Таб руу шууд товч: тухайн таб нээлттэй үед цэсэнд тэр товч идэвхтэй (бүлгийн товчны оронд) */
  function tabButtons(groups, active, cur) {
    (NAV.tabObs || []).forEach((o) => o.disconnect()); NAV.tabObs = [];
    const links = groups.map((g, i) => ({ g, i })).filter((x) => x.g.tool === active && x.g.tab)
      .map((x) => ({ btn: document.getElementById('t-' + x.g.tab), me: NAV.el.querySelector('a[data-gi="' + x.i + '"]') })).filter((x) => x.btn && x.me);
    if (!links.length) return;
    const grp = cur ? NAV.el.querySelector('a[data-gi="' + groups.indexOf(cur) + '"]') : null;
    const sync = () => {
      let any = false;
      links.forEach((x) => { const on = x.btn.getAttribute('aria-selected') === 'true'; any = any || on; if (on) x.me.setAttribute('aria-current', 'page'); else x.me.removeAttribute('aria-current'); });
      if (grp) { if (any) grp.removeAttribute('aria-current'); else grp.setAttribute('aria-current', 'page'); }
    };
    sync();
    links.forEach((x) => { const o = new MutationObserver(sync); o.observe(x.btn, { attributes: true, attributeFilter: ['aria-selected'] }); NAV.tabObs.push(o); });
  }
  function closeFly(now) {
    clearTimeout(FLY_T); FLY_T = null;
    if (!FLY) return;
    const b = FLY.btn; FLY.el.remove(); FLY = null;
    if (b) b.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', flyDown, true); document.removeEventListener('keydown', flyKey, true);
    if (now === 'focus' && b) b.focus();
  }
  function flyDown(e) { if (FLY && !FLY.el.contains(e.target) && !FLY.btn.contains(e.target)) closeFly(); }
  function flyKey(e) {
    if (!FLY) return;
    if (e.key === 'Escape') { e.preventDefault(); closeFly('focus'); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const ls = [...FLY.el.querySelectorAll('a')]; if (!ls.length) return;
      e.preventDefault(); const i = ls.indexOf(document.activeElement);
      ls[(i < 0 ? (e.key === 'ArrowDown' ? 0 : ls.length - 1) : (i + (e.key === 'ArrowDown' ? 1 : -1) + ls.length) % ls.length)].focus();
    }
  }
  function openFly(btn, focusFirst) {
    if (FLY && FLY.btn === btn) { clearTimeout(FLY_T); return; }
    closeFly();
    const g = window.ETT_NAV[+btn.dataset.g], gi = g[LANG] || g.mn, { active, base } = NAV;
    const el = document.createElement('div'); el.className = 'ett-fly'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', gi.name);
    el.innerHTML = '<div class="ett-fly-h">' + esc(gi.name) + '</div>' + navItems(g).map((x) => x.soon
      ? '<span class="ett-fly-i soon" aria-disabled="true">' + esc(x.label) + '<em>' + esc(t('navSoon')) + '</em></span>'
      : '<a class="ett-fly-i" role="menuitem" href="' + esc(base + x.path) + '"' + (x.id === active && !x.q ? ' aria-current="page"' : '') + '>' + esc(x.label) + '</a>').join('');
    document.body.appendChild(el);
    const r = btn.getBoundingClientRect(), h = el.offsetHeight;
    el.style.top = Math.max(8, Math.min(r.top, window.innerHeight - h - 8)) + 'px';
    el.addEventListener('mouseenter', () => clearTimeout(FLY_T));
    el.addEventListener('mouseleave', () => { FLY_T = setTimeout(closeFly, 220); });
    FLY = { el, btn }; btn.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', flyDown, true); document.addEventListener('keydown', flyKey, true);
    if (focusFirst) { const a = el.querySelector('a'); if (a) a.focus(); }
  }
  /* ---------- RegaPro нэвтрэх цонх (бүх хэрэгсэлд) ----------
     ArcGIS-ийн нэвтрэх хуудсыг харуулахгүйгээр өөрсдийн цонхоор нэвтэрнэ.
     Нэр, нууц үгийг шууд портал руу (HTTPS POST, generateToken) илгээж түр эрх авна.
     Нууц үг хаана ч хадгалагдахгүй; зөвхөн хугацаатай эрх (token) localStorage-д.
     IdentityManager-ийн getCredential/checkSignInStatus/destroyCredentials-ийг
     нэг удаа ороож өгдөг тул хэрэгсэл бүрийн кодыг өөрчлөх шаардлагагүй. */
  const AUTH_KEY = 'rp_auth';
  const AUTH_STR = {
    mn: { title: 'Нэвтрэх', sub: 'GeoXplore — ЭТТ Далд Уурхайн Геотехникийн Судалгаа', user: 'Нэвтрэх нэр', userPh: 'Нэвтрэх нэрээ бичнэ үү', pass: 'Нууц үг',
      show: 'Харах', hide: 'Нуух', remember: 'Намайг санах', go: 'Нэвтрэх', busy: 'Шалгаж байна…', forgot: 'Нууц үгээ мартсан бол админд хандана уу',
      note: 'Нууц үг хадгалагдахгүй, зөвхөн нэвтрэхэд ашиглагдана', bad: 'Нэвтрэх нэр эсвэл нууц үг буруу байна. Дахин оролдоно уу.',
      empty: 'Нэвтрэх нэр, нууц үгээ бичнэ үү.', net: 'Холболт амжилтгүй. Интернэтээ шалгаад дахин оролдоно уу.', cancel: 'Нэвтрэлтийг цуцалсан', close: 'Хаах' },
    en: { title: 'Sign in', sub: 'GeoXplore — ETT Underground Mine Geotechnical Investigation', user: 'Username', userPh: 'Enter your username', pass: 'Password',
      show: 'Show', hide: 'Hide', remember: 'Keep me signed in', go: 'Sign in', busy: 'Checking…', forgot: 'Forgot your password? Contact the administrator',
      note: 'Your password is not stored; it is used only to sign in', bad: 'Wrong username or password. Please try again.',
      empty: 'Enter your username and password.', net: 'Connection failed. Check the internet and try again.', cancel: 'Sign-in cancelled', close: 'Close' }
  };
  const aT = (k) => (AUTH_STR[LANG] || AUTH_STR.mn)[k];
  const authServer = () => CFG.portalUrl + '/sharing/rest';
  function authRead() {
    try { const a = JSON.parse(localStorage.getItem(AUTH_KEY)); if (a && a.t && a.e > Date.now() + 60000) return a; } catch (e) { /* хаалттай */ }
    authClear(); return null;
  }
  function authClear() { try { localStorage.removeItem(AUTH_KEY); } catch (e) { /* хаалттай */ } }
  function authCss() {
    if (document.getElementById('rp-auth-css')) return;
    const s = document.createElement('style'); s.id = 'rp-auth-css';
    s.textContent = '.rpa-ov{position:fixed;inset:0;z-index:9999;background:rgba(6,20,30,.72);display:flex;align-items:center;justify-content:center;padding:16px}'
      + '.rpa{position:relative;background:#fff;color:#1f2a33;border-radius:14px;width:100%;max-width:360px;padding:24px 24px 18px;box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:Inter,"Segoe UI",system-ui,sans-serif}'
      + '.rpa h2{margin:0 0 2px;font-size:20px;font-weight:700;color:#0C2839}.rpa .rpa-s{margin:0 0 16px;font-size:12.5px;color:#6b7884}'
      + '.rpa label.rpa-l{display:block;font-size:12.5px;font-weight:600;color:#3b4853;margin:0 0 5px}'
      + '.rpa .rpa-in{display:flex;align-items:center;gap:8px;border:1px solid #cfd8e0;border-radius:9px;padding:0 10px;height:40px;margin-bottom:12px;background:#fff}'
      + '.rpa .rpa-in:focus-within{border-color:#1B4560;box-shadow:0 0 0 3px rgba(27,69,96,.15)}'
      + '.rpa .rpa-in input{border:0;outline:0;flex:1;min-width:0;font:inherit;font-size:14px;background:transparent;height:38px;padding:0;color:#1f2a33}'
      + '.rpa .rpa-in svg{flex:none;color:#8a99a6}'
      + '.rpa .rpa-eye{border:0;background:none;color:#1B4560;font-size:12px;font-weight:600;padding:2px 0;cursor:pointer}'
      + '.rpa .rpa-rm{display:flex;align-items:center;gap:7px;font-size:13px;color:#3b4853;margin:2px 0 14px;cursor:pointer}'
      + '.rpa .rpa-rm input{width:15px;height:15px;margin:0;accent-color:#0C2839}'
      + '.rpa .rpa-go{width:100%;background:#2e8b3a;color:#fff;border:0;border-radius:9px;height:42px;font:inherit;font-weight:700;font-size:14.5px;cursor:pointer}'
      + '.rpa .rpa-go:hover{background:#277a32}.rpa .rpa-go:disabled{opacity:.7;cursor:wait}'
      + '.rpa .rpa-fg{text-align:center;font-size:12.5px;color:#3b4853;margin:12px 0 0}'
      + '.rpa .rpa-nt{display:flex;gap:6px;justify-content:center;align-items:center;font-size:11.5px;color:#6b7884;margin-top:10px;text-align:center}'
      + '.rpa .rpa-err{background:#fdecec;color:#8a1f1f;border:1px solid #f3c1c1;border-radius:8px;font-size:12.5px;padding:8px 10px;margin:0 0 12px}'
      + '.rpa .rpa-x{position:absolute;right:12px;top:10px;border:0;background:none;color:#6b7884;font-size:22px;line-height:1;cursor:pointer;padding:4px}'
      + '.rpa .rpa-x:hover{color:#0C2839}';
    document.head.appendChild(s);
  }
  const ICO_U = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  const ICO_L = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const ICO_S = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>';
  let AUTH_OPEN = null;
  // Нэвтрэх цонх: амжилттай бол { token, expires, user } буцаана
  function authDialog() {
    if (AUTH_OPEN) return AUTH_OPEN;
    authCss();
    AUTH_OPEN = new Promise((resolve, reject) => {
      const prevFocus = document.activeElement;
      const ov = document.createElement('div'); ov.className = 'rpa-ov';
      ov.innerHTML = '<form class="rpa" role="dialog" aria-modal="true" aria-labelledby="rpaT" novalidate>'
        + '<button type="button" class="rpa-x" aria-label="' + esc(aT('close')) + '">×</button>'
        + '<h2 id="rpaT">' + esc(aT('title')) + '</h2><p class="rpa-s">' + esc(aT('sub')) + '</p>'
        + '<div class="rpa-err" role="alert" hidden></div>'
        + '<label class="rpa-l" for="rpaU">' + esc(aT('user')) + '</label><div class="rpa-in">' + ICO_U + '<input id="rpaU" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="' + esc(aT('userPh')) + '"></div>'
        + '<label class="rpa-l" for="rpaP">' + esc(aT('pass')) + '</label><div class="rpa-in">' + ICO_L + '<input id="rpaP" name="password" type="password" autocomplete="current-password" placeholder="••••••••"><button type="button" class="rpa-eye">' + esc(aT('show')) + '</button></div>'
        + '<label class="rpa-rm"><input type="checkbox" id="rpaR" checked> ' + esc(aT('remember')) + '</label>'
        + '<button type="submit" class="rpa-go">' + esc(aT('go')) + '</button>'
        + '<p class="rpa-fg">' + esc(aT('forgot')) + '</p>'
        + '<div class="rpa-nt">' + ICO_S + '<span>' + esc(aT('note')) + '</span></div></form>';
      document.body.appendChild(ov);
      const f = ov.querySelector('form'), u = ov.querySelector('#rpaU'), p = ov.querySelector('#rpaP'), r = ov.querySelector('#rpaR');
      const go = ov.querySelector('.rpa-go'), err = ov.querySelector('.rpa-err'), eye = ov.querySelector('.rpa-eye');
      const fail = (m) => { err.textContent = m; err.hidden = false; go.disabled = false; go.textContent = aT('go'); };
      const done = (fn, v) => { ov.remove(); document.removeEventListener('keydown', onKey, true); AUTH_OPEN = null; if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { /* алга */ } fn(v); };
      const cancel = () => { const e = new Error(aT('cancel')); e.name = 'identity-manager:user-aborted'; done(reject, e); };
      const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); cancel(); } };
      document.addEventListener('keydown', onKey, true);
      ov.querySelector('.rpa-x').addEventListener('click', cancel);
      eye.addEventListener('click', () => { const sh = p.type === 'password'; p.type = sh ? 'text' : 'password'; eye.textContent = aT(sh ? 'hide' : 'show'); p.focus(); });
      [u, p].forEach((x) => x.addEventListener('input', () => { err.hidden = true; }));
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = u.value.trim(); let pw = p.value;
        if (!name || !pw) { fail(aT('empty')); (name ? p : u).focus(); return; }
        go.disabled = true; go.textContent = aT('busy'); err.hidden = true;
        const body = new URLSearchParams({ username: name, password: pw, client: 'referer', referer: location.origin, expiration: r.checked ? '20160' : '720', f: 'json' });
        pw = ''; p.value = '';
        fetch(authServer() + '/generateToken', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString(), credentials: 'omit', cache: 'no-store' })
          .then((res) => res.json())
          .then((j) => {
            if (!j || !j.token) { fail(aT('bad')); p.focus(); return; }
            const a = { t: j.token, e: +j.expires || Date.now() + 3600e3, u: name };
            try { localStorage.setItem(AUTH_KEY, JSON.stringify(a)); } catch (x) { /* хаалттай: зөвхөн энэ хуудсанд */ }
            done(resolve, a);
          })
          .catch(() => { fail(aT('net')); });
      });
      setTimeout(() => u.focus(), 30);
    });
    return AUTH_OPEN;
  }
  // IdentityManager-ийг нэг удаа ороох
  function authPatch(esriId) {
    if (!esriId || esriId.__rpAuth) return; esriId.__rpAuth = true;
    const reg = (a) => { try { esriId.registerToken({ server: authServer(), token: a.t, expires: a.e, userId: a.u, ssl: true }); } catch (e) { /* алга */ } };
    const a0 = authRead(); if (a0) reg(a0);
    const origGet = esriId.getCredential.bind(esriId), origDestroy = esriId.destroyCredentials.bind(esriId);
    const ours = (url) => typeof url === 'string' && url.indexOf(CFG.portalUrl) === 0;
    esriId.getCredential = function (url, opts) {
      if ((opts && opts.prompt === false) || !ours(url) || esriId.findCredential(url)) return origGet(url, opts);
      return authDialog().then((a) => { reg(a); return origGet(url, opts); });
    };
    esriId.destroyCredentials = function () { authClear(); return origDestroy(); };
  }
  function authHook() {
    if (typeof window.require !== 'function') return;
    try { window.require(['esri/identity/IdentityManager'], authPatch); } catch (e) { /* сан алга */ }
  }
  /* ---------- Цайвар / бараан горим (нар ↔ сар товч) ----------
     Сонголт localStorage('rp_theme')-д. Бараан үед:
     1) DARK_CSS — гараар бичсэн үндсэн дүрмүүд (хувьсагч, толгой, хүснэгт…);
     2) хуудасны өөрийн CSS-ийг уншиж цайвар дэвсгэр/хүрээ → бараан, бараан бичиг → цайвар
        болгосон дүрмүүдийг автоматаар үүсгэнэ (өнгөний өнгө аяс хадгалагдана);
     3) JS-ээр зурсан SVG/inline өнгийг мөн адил хувиргана (буцаахдаа анхныхыг сэргээнэ). */
  const THEME_KEY = 'rp_theme';
  const DARK_CSS = `html[data-theme="dark"]{color-scheme:dark;--surface:#0f2a3c;--plane:#081c29;--line:#1f4560;--grid:#1a3d55;--axis:#3a6585;--ink:#e7ebee;--ink-2:#a9b8c5;--ink-3:#7f93a3;--ett-plane:#081c29;--ett-line:#1f4560;--ett-ink:#e7ebee;--ett-ink-2:#a9b8c5;--ett-ink-3:#7f93a3}
html[data-theme="dark"] body:not(.hub){background:var(--plane);color:var(--ink)}
html[data-theme="dark"] .presets button[aria-pressed="true"],html[data-theme="dark"] .seg2 button[aria-pressed="true"],html[data-theme="dark"] .smchip[aria-pressed="true"],html[data-theme="dark"] .qx-seg.on{background:#e7ebee!important;border-color:#e7ebee!important;color:#0C2839!important}
html[data-theme="dark"] .smchip[aria-pressed="true"] b,html[data-theme="dark"] .qx-seg.on b{color:#33546c!important}
html[data-theme="dark"] .tabs button[aria-selected="true"],html[data-theme="dark"] .tabs.ett-grow .ett-px[aria-current=true]{color:#fff}
html[data-theme="dark"] .tabs.ett-grow .ett-cl.on .ett-cl-h{color:#081C29}
html[data-theme="dark"] body.ett-gc{--gcd:color-mix(in srgb,var(--gc) 62%,#fff)}
html[data-theme="dark"] input,html[data-theme="dark"] select,html[data-theme="dark"] textarea{color-scheme:dark}
html[data-theme="dark"] .chk input,html[data-theme="dark"] input[type=checkbox],html[data-theme="dark"] input[type=radio]{accent-color:#6cc04a}
html[data-theme="dark"] #tip{box-shadow:0 8px 24px rgba(0,0,0,.5)}
html[data-theme="dark"] .card,html[data-theme="dark"] .filters{box-shadow:none}
.ett-theme{min-width:36px;min-height:36px;padding:0;border-radius:8px;border:1px solid #2f5068;background:transparent;color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.ett-theme:hover{background:#174059}.ett-theme svg{width:18px;height:18px;display:block}
.hub .ett-theme{border-color:#3d5b70;min-height:38px;min-width:38px}
@media print{html[data-theme="dark"] .ett-theme{display:none}}`;
  // Хувиргахгүй хэсгүүд: аль хэдийн бараан толгой, цэс, нэвтрэх цонх, зургийн цонх, бараан картууд
  const TH_SKIP = /(^|[\s,>+~])(:root|\.top\b|\.lang\b|\.tbtn\b|\.ett-rail|\.ett-fly|\.ett-theme|\.dkcard|#photoDlg|\.pdlg|\.pnav|\.rpa\b|\.rpa-|\.hub\b)/;
  const TH_PROPS = ['background-color', 'background-image', 'color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color', 'fill', 'stroke', 'text-decoration-color', 'column-rule-color'];
  // sRGB ↔ OKLab
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  function toLab(r, g, b) {
    r = lin(r / 255); g = lin(g / 255); b = lin(b / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function fromLab(L, A, B) {
    const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3), m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3), s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
    const f = (v) => Math.max(0, Math.min(255, Math.round(gam(v) * 255)));
    return [f(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), f(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), f(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
  }
  const NAVY_AB = [-0.016, -0.04]; // #0f2a3c-ийн өнгө аяс
  // role: 'bg' (дэвсгэр), 'bd' (хүрээ), 'tx' (бичиг). Өөрчлөх шаардлагагүй бол null.
  function thColor(r, g, b, a, role) {
    const [L, A, B] = toLab(r, g, b), C = Math.hypot(A, B);
    let nL, k;
    if (role === 'tx') { if (L > 0.6) return null; nL = Math.min(0.92, 1.08 - L * 0.78); k = 1.15; }
    else { if (L < 0.7) return null; nL = (role === 'bd' ? 0.42 : 0.275) + (1 - L) * (role === 'bd' ? 0.6 : 0.9); k = Math.min(2.2, 1.4 + (0.03 - Math.min(C, 0.03)) * 20); }
    let nA = A * k, nB = B * k;
    if (role !== 'tx') { const w = Math.max(0, 1 - C / 0.05); nA += NAVY_AB[0] * w; nB += NAVY_AB[1] * w; }
    const [R, G, Bb] = fromLab(nL, nA, nB);
    return a < 1 ? 'rgba(' + R + ',' + G + ',' + Bb + ',' + a + ')' : 'rgb(' + R + ',' + G + ',' + Bb + ')';
  }
  const TH_NAMED = { white: [255, 255, 255], black: [0, 0, 0] };
  const TH_RE = /#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)|\b(white|black)\b/gi;
  let TH_ROOTCS = null;
  const thVars = (v) => (v.indexOf('var(') < 0 ? v : v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (m, n, fb) => { const x = (TH_ROOTCS || getComputedStyle(document.documentElement)).getPropertyValue(n).trim(); return x || (fb || '').trim() || m; }));
  function thValue(v, role) {
    let changed = false;
    if (v.indexOf('var(') >= 0) { const r = thVars(v); if (r !== v) { TH_RE.lastIndex = 0; const n = TH_RE.test(r) ? thValue(r, role) : null; TH_RE.lastIndex = 0; return n; } }
    const out = v.replace(TH_RE, (m, hex, r, g, b, a, nm) => {
      let rgb, al = 1;
      if (hex) {
        let h = hex; if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
        rgb = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; if (h.length === 8) al = parseInt(h.slice(6, 8), 16) / 255;
      } else if (nm) rgb = TH_NAMED[nm.toLowerCase()];
      else { rgb = [+r, +g, +b]; if (a != null) al = a.endsWith('%') ? parseFloat(a) / 100 : +a; }
      if (al === 0) return m;
      const n = thColor(rgb[0], rgb[1], rgb[2], al, role); if (!n) return m;
      changed = true; return n;
    });
    return changed ? out : null;
  }
  const roleOf = (p, sel) => (p === 'color' ? 'tx' : p.indexOf('border') === 0 || p === 'outline-color' || p === 'stroke' || p === 'column-rule-color' ? 'bd' : p === 'fill' && /\btext\b|tspan/.test(sel) ? 'tx' : 'bg');
  function thSplit(sel) { const out = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((s) => s.trim()).filter(Boolean); }
  const thPrefix = (s) => (/^html\b/i.test(s) ? s.replace(/^html/i, 'html[data-theme="dark"]') : 'html[data-theme="dark"] ' + s);
  function thRules(rules, out) {
    for (const r of rules) {
      if (r.type === 4) { if (/print/.test(r.media.mediaText) && !/screen/.test(r.media.mediaText)) continue; const inner = []; thRules(r.cssRules, inner); if (inner.length) out.push('@media ' + r.media.mediaText + '{' + inner.join('\n') + '}'); continue; }
      if (r.type === 12) { const inner = []; thRules(r.cssRules, inner); if (inner.length) out.push('@supports ' + r.conditionText + '{' + inner.join('\n') + '}'); continue; }
      if (r.type !== 1 || !r.selectorText || /data-theme/.test(r.selectorText)) continue;
      const sels = thSplit(r.selectorText).filter((s) => !TH_SKIP.test(s));
      if (!sels.length) continue;
      const decl = [];
      for (const p of TH_PROPS) {
        const v = r.style.getPropertyValue(p); TH_RE.lastIndex = 0;
        if (!v || (!TH_RE.test(v) && v.indexOf('var(--') < 0)) continue;
        TH_RE.lastIndex = 0;
        const n = thValue(v, roleOf(p, r.selectorText)); TH_RE.lastIndex = 0;
        if (n) decl.push(p + ':' + n + (r.style.getPropertyPriority(p) ? '!important' : ''));
      }
      for (const p of ['background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'outline']) {
        const v = r.style.getPropertyValue(p); if (!v || v.indexOf('var(') < 0) continue; // var() агуулсан товчлол — урт хэлбэр нь хоосон байдаг
        TH_RE.lastIndex = 0; const n = thValue(v, p === 'background' ? 'bg' : 'bd'); TH_RE.lastIndex = 0;
        if (n) decl.push(p + ':' + n + (r.style.getPropertyPriority(p) ? '!important' : ''));
      }
      if (decl.length) out.push(sels.map(thPrefix).join(',') + '{' + decl.join(';') + '}');
    }
  }
  function thBuild() {
    const out = []; TH_ROOTCS = getComputedStyle(document.documentElement);
    for (const sh of document.styleSheets) {
      if (sh.ownerNode && (sh.ownerNode.id === 'rp-theme-auto' || sh.ownerNode.id === 'rp-theme-css')) continue;
      let rules; try { rules = sh.cssRules; } catch (e) { continue; } // өөр домэйны (газрын зургийн сан)
      if (rules) thRules(rules, out);
    }
    TH_ROOTCS = null; return out.join('\n');
  }
  // JS-ээр зурсан inline өнгө (SVG fill/stroke, style="…"). Анхны утгыг data-th-* дээр хадгална
  // (хуулбар/экспортод дагаж явна; serializeToString үед анхны цайвар өнгийг сэргээнэ).
  const TH_ATTRS = ['fill', 'stroke', 'style'];
  function thStamp(el, at, orig, conv) { el.setAttribute('data-th-' + at, orig + '\u0001' + conv); el.setAttribute(at, conv); }
  function thOrig(el, at) { const d = el.getAttribute('data-th-' + at); if (d == null) return null; const i = d.indexOf('\u0001'); return { o: d.slice(0, i), c: d.slice(i + 1) }; }
  function thInline(el) {
    if (el.nodeType !== 1 || el.closest('.top,.ett-rail,.ett-fly,.dkcard,#photoDlg,.rpa-ov,.esri-ui,.esri-view-surface')) return;
    const svg = el instanceof SVGElement, tag = el.tagName.toLowerCase(), isText = tag === 'text' || tag === 'tspan';
    for (const at of TH_ATTRS) {
      if (at !== 'style' && !svg) continue;
      const v = el.getAttribute(at); if (!v || v === 'none') continue;
      const prev = thOrig(el, at); if (prev && prev.c === v) continue; // аль хэдийн хувиргасан
      let n = null;
      if (at === 'style') {
        TH_RE.lastIndex = 0; if (!TH_RE.test(v)) { TH_RE.lastIndex = 0; continue; } TH_RE.lastIndex = 0;
        let ch = false;
        const nst = v.replace(/(^|;)\s*(background(?:-color)?|color|border(?:-[a-z]+)?(?:-color)?|fill|stroke|outline(?:-color)?)\s*:\s*([^;]+)/gi, (m, pre, p, val) => {
          const pl = p.toLowerCase();
          const x = thValue(val, pl === 'color' ? 'tx' : pl.indexOf('border') === 0 || pl.indexOf('outline') === 0 || pl === 'stroke' ? 'bd' : pl === 'fill' && isText ? 'tx' : 'bg'); TH_RE.lastIndex = 0;
          if (!x) return m; ch = true; return pre + p + ':' + x;
        });
        if (ch) n = nst;
      } else { n = thValue(v, at === 'fill' ? (isText ? 'tx' : 'bg') : 'bd'); TH_RE.lastIndex = 0; }
      if (n) thStamp(el, at, v, n); else if (prev) el.removeAttribute('data-th-' + at);
    }
  }
  const TH_SEL = '[data-th-fill],[data-th-stroke],[data-th-style]';
  function thUnstamp(root, restore) {
    const list = root.matches && root.matches(TH_SEL) ? [root] : [];
    root.querySelectorAll(TH_SEL).forEach((e) => list.push(e));
    for (const e of list) for (const at of TH_ATTRS) { const d = thOrig(e, at); if (!d) continue; if (restore) e.setAttribute(at, d.o); e.removeAttribute('data-th-' + at); }
  }
  // Экспорт (PNG/SVG/PDF) цайвар хэвээр гарахын тулд SVG-г сериал болгохдоо анхны өнгийг сэргээнэ
  let TH_XS = null;
  function thSerializerPatch() {
    if (TH_XS || typeof XMLSerializer === 'undefined') return;
    TH_XS = XMLSerializer.prototype.serializeToString;
    XMLSerializer.prototype.serializeToString = function (node) {
      if (node && node.nodeType === 1 && node.querySelector && ((node.matches && node.matches(TH_SEL)) || node.querySelector(TH_SEL))) { const c = node.cloneNode(true); thUnstamp(c, true); return TH_XS.call(this, c); }
      return TH_XS.call(this, node);
    };
  }
  function thWalk(root) { if (root.nodeType !== 1) return; thInline(root); root.querySelectorAll('[style],svg [fill],svg [stroke]').forEach(thInline); }
  let TH_MO = null, TH_Q = [], TH_RAF = 0;
  function thObserve(on) {
    if (TH_MO) { TH_MO.disconnect(); TH_MO = null; }
    if (!on) return;
    TH_MO = new MutationObserver((ms) => {
      for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach((n) => TH_Q.push(n)); else if (m.target && !(m.attributeName || '').startsWith('data-th-')) TH_Q.push(m.target); }
      if (!TH_RAF) TH_RAF = requestAnimationFrame(() => { TH_RAF = 0; const q = TH_Q; TH_Q = []; q.forEach(thWalk); });
    });
    TH_MO.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'fill', 'stroke'] });
  }
  let TH_HMO = null, TH_HT = 0;
  function thHeadWatch(on) {
    if (TH_HMO) { TH_HMO.disconnect(); TH_HMO = null; }
    if (!on) return;
    TH_HMO = new MutationObserver((ms) => {
      const added = []; ms.forEach((m) => m.addedNodes.forEach((n) => { if ((n.tagName === 'STYLE' || n.tagName === 'LINK') && !/^rp-theme/.test(n.id || '')) added.push(n); }));
      if (!added.length) return;
      added.forEach((n) => { if (n.tagName === 'LINK') n.addEventListener('load', () => { const a = document.getElementById('rp-theme-auto'); if (a && document.documentElement.getAttribute('data-theme') === 'dark') a.textContent = thBuild(); }, { once: true }); });
      clearTimeout(TH_HT); TH_HT = setTimeout(() => { const a = document.getElementById('rp-theme-auto'); if (a && document.documentElement.getAttribute('data-theme') === 'dark') a.textContent = thBuild(); }, 60);
    });
    TH_HMO.observe(document.head, { childList: true });
  }
  function thRestore() { if (document.body) thUnstamp(document.body, true); }
  const themeGet = () => { try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; } };
  function themeCss() { if (!document.getElementById('rp-theme-css')) { const s = document.createElement('style'); s.id = 'rp-theme-css'; s.textContent = DARK_CSS; document.head.appendChild(s); } }
  function themeApply(t) {
    themeCss();
    const root = document.documentElement, dark = t === 'dark';
    if (dark) {
      root.setAttribute('data-theme', 'dark');
      let a = document.getElementById('rp-theme-auto'); if (!a) { a = document.createElement('style'); a.id = 'rp-theme-auto'; document.head.appendChild(a); }
      a.textContent = thBuild();
      thSerializerPatch();
      if (document.body) { thWalk(document.body); thObserve(true); } thHeadWatch(true);
    } else {
      root.removeAttribute('data-theme'); thObserve(false); thHeadWatch(false); thRestore();
      const a = document.getElementById('rp-theme-auto'); if (a) a.textContent = '';
    }
    document.querySelectorAll('.ett-theme').forEach(themeBtnSync);
  }
  const ICO_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const ICO_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  function themeBtnSync(b) {
    const dark = themeGet() === 'dark';
    b.innerHTML = dark ? ICO_SUN : ICO_MOON;
    const lbl = LANG === 'en' ? (dark ? 'Switch to light mode' : 'Switch to dark mode') : (dark ? 'Цайвар горим руу шилжих' : 'Бараан горим руу шилжих');
    b.setAttribute('aria-label', lbl); b.title = lbl; b.setAttribute('aria-pressed', String(dark));
  }
  function themeMount() {
    themeCss();
    const lang = document.querySelector('.top .lang');
    if (lang && !document.querySelector('.ett-theme')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ett-theme';
      b.addEventListener('click', () => { const t = themeGet() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* хаалттай */ } themeApply(t); });
      lang.parentNode.insertBefore(b, lang); themeBtnSync(b);
    }
    if (themeGet() === 'dark') themeApply('dark');
    if (!window.__rpThPrint) { // хэвлэхэд цайвар
      window.__rpThPrint = true;
      window.addEventListener('beforeprint', () => { if (themeGet() === 'dark') themeApply('light'); });
      window.addEventListener('afterprint', () => { if (themeGet() === 'dark') themeApply('dark'); });
    }
  }
  // Бараан горимыг аль болох эрт (скрипт ачаалагдмагц) — цайвар анивчихаас сэргийлнэ
  if (themeGet() === 'dark') { themeCss(); document.documentElement.setAttribute('data-theme', 'dark'); }
  function mountNav(opts) {
    scrOff();
    const o = Object.assign({ active: '', base: '../' }, opts || {});
    authHook();
    themeMount();
    const el = document.createElement('nav'); el.className = 'ett-rail';
    document.body.insertBefore(el, document.body.firstChild);
    document.body.classList.add('ett-has-rail');
    NAV = { el, active: o.active, base: o.base };
    el.addEventListener('click', (e) => { const b = e.target.closest('.ett-g'); if (!b) return; if (!(FLY && FLY.btn === b)) openFly(b, e.detail === 0); else if (e.detail === 0) { const a = FLY.el.querySelector('a'); if (a) a.focus(); } });
    el.addEventListener('keydown', (e) => { const b = e.target.closest('.ett-g'); if (b && e.key === 'ArrowDown') { e.preventDefault(); openFly(b, true); } });
    el.addEventListener('mouseover', (e) => { const b = e.target.closest('.ett-g'); if (b && matchMedia('(hover: hover)').matches) openFly(b, false); });
    el.addEventListener('mouseout', (e) => { const b = e.target.closest('.ett-g'); if (b && FLY && FLY.btn === b && !(e.relatedTarget && (b.contains(e.relatedTarget) || FLY.el.contains(e.relatedTarget)))) { clearTimeout(FLY_T); FLY_T = setTimeout(closeFly, 220); } });
    el.addEventListener('scroll', () => closeFly(), { passive: true });
    renderNav();
    guideInit();
    adminInit();
    usageInit(o.active);
    /* ?tab=түлхүүр — самбарын табтай хэрэгсэлд (бусад хэрэгсэл #түлхүүр-ээ өөрөө уншдаг) */
    const qt = (() => { try { return new URLSearchParams(location.search).get('tab'); } catch (e) { return null; } })();
    if (qt) window.addEventListener('load', () => setTimeout(() => {
      const b = Array.from(document.querySelectorAll('.stabs [role=tab][data-tab]')).find((x) => x.dataset.tab === qt);
      if (b && b.getAttribute('aria-selected') !== 'true') b.click();
    }, 0));
  }
  function setLang(l) { LANG = l === 'en' ? 'en' : 'mn'; renderNav(); closePop(); fxUpd(); if (GB) GB.upd(); if (SX) { sxUpd(); SX.side.querySelectorAll('.hlist').forEach(sxListApply); } }

  /* ---------- «Ашиглах заавар» товч (2026-12-10) ----------
     Хуудас нэвтэрсний дараа ETT_guides-ээс энэ хэрэгслийн заавруудыг уншина. Одоогийн табд (эсвэл бүх хэрэгсэлд)
     заавар байвал толгойд «Ашиглах заавар» товч гарна; дарахад видео + зураган заавар цонхонд нээгдэнэ. */
  const GUIDE_TBL = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/ETT_guides/FeatureServer/0';
  let ADM_DONE = false;
  /* ---------- Хэрэглээний бүртгэл (ETT_usage, зөвхөн админ уншина) ----------
     Хэн (ArcGIS нэр — editor tracking), аль төхөөрөмж (хөтөч бүрт санамсаргүй ID), хэзээ, аль хэсэг/таб,
     хэр удаан, тайлан татсан эсэх, хөтөч, систем, компьютер/утас/таблет. IP, нарийн загвар цуглуулахгүй. */
  const USAGE_URL = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/ETT_usage/FeatureServer/0';
  const USE = { on: false, tool: '', q: [], tok: '', name: '', view: null, t0: 0, tab: '', busy: false };
  const rid = (n) => { const a = new Uint8Array(n); (window.crypto || window.msCrypto).getRandomValues(a); return [...a].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase(); };
  function devId() {
    try { let d = localStorage.getItem('ett_dev'); if (!d) { d = rid(4); localStorage.setItem('ett_dev', d); } return d; } catch (e) { return 'NOSTORE'; }
  }
  const USE_SESS = (() => { try { let s = sessionStorage.getItem('ett_sess'); if (!s) { s = rid(4); sessionStorage.setItem('ett_sess', s); } return s; } catch (e) { return rid(4); } })();
  // Хөтөч, систем, төхөөрөмжийн төрөл (компьютер / утас / таблет) — нарийн загвар, IP авахгүй
  const UA_INFO = (() => {
    const ua = navigator.userAgent || '', d = navigator.userAgentData;
    let browser = 'Бусад', m;
    if ((m = ua.match(/Edg(?:A|iOS)?\/(\d+)/))) browser = 'Edge ' + m[1];
    else if ((m = ua.match(/OPR\/(\d+)/))) browser = 'Opera ' + m[1];
    else if ((m = ua.match(/SamsungBrowser\/(\d+)/))) browser = 'Samsung ' + m[1];
    else if ((m = ua.match(/YaBrowser\/(\d+)/))) browser = 'Yandex ' + m[1];
    else if ((m = ua.match(/(?:Chrome|CriOS)\/(\d+)/))) browser = 'Chrome ' + m[1];
    else if ((m = ua.match(/(?:Firefox|FxiOS)\/(\d+)/))) browser = 'Firefox ' + m[1];
    else if ((m = ua.match(/Version\/(\d+).*Safari/))) browser = 'Safari ' + m[1];
    let os = 'Бусад';
    if (/Windows/.test(ua)) os = 'Windows'; else if (/Android/.test(ua)) os = 'Android' + ((m = ua.match(/Android (\d+)/)) ? ' ' + m[1] : '');
    else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS' + ((m = ua.match(/OS (\d+)_/)) ? ' ' + m[1] : '');
    else if (/Mac OS X|Macintosh/.test(ua)) os = navigator.maxTouchPoints > 1 ? 'iPadOS' : 'macOS'; else if (/CrOS/.test(ua)) os = 'ChromeOS'; else if (/Linux/.test(ua)) os = 'Linux';
    if (d && d.platform && os === 'Бусад') os = d.platform;
    const tablet = /iPad|Tablet/.test(ua) || os === 'iPadOS' || (/Android/.test(ua) && !/Mobile/.test(ua));
    const phone = !tablet && ((d && d.mobile) || /Mobi|iPhone|Android.*Mobile/.test(ua));
    return { browser, os, dev_type: tablet ? 'Таблет' : phone ? 'Утас' : 'Компьютер' };
  })();
  function useRow(kind, extra) {
    return Object.assign({ browser: UA_INFO.browser, os: UA_INFO.os, dev_type: UA_INFO.dev_type, kind, tool: USE.tool, tab: USE.tab || '', path: (location.pathname + location.hash).slice(0, 200), dev_id: devId(), sess: USE_SESS, full_name: USE.name, ts: Date.now() }, extra || {});
  }
  function usePush(kind, extra) {
    if (window.DR_FIXTURE || window.CHANGELOG_FIXTURE || window.USAGE_FIXTURE || /^(localhost|127\.)/.test(location.hostname)) return;
    USE.q.push(useRow(kind, extra)); useFlush();
  }
  function useFlush() {
    if (!USE.tok || USE.busy || !USE.q.length) return;
    USE.busy = true;
    const rows = USE.q.splice(0, 20), adds = rows.map((a) => ({ attributes: a }));
    const body = new URLSearchParams({ f: 'json', token: USE.tok, adds: JSON.stringify(adds), rollbackOnFailure: 'false' });
    fetch(USAGE_URL + '/applyEdits', { method: 'POST', body, credentials: 'omit' }).then((r) => r.json()).then((d) => {
      const res = (d && d.addResults) || [];
      rows.forEach((row, i) => { if (row.kind === 'view' && res[i] && res[i].success && USE.view === row) USE.view.oid = res[i].objectId; });
    }).catch(() => {}).finally(() => { USE.busy = false; if (USE.q.length) setTimeout(useFlush, 500); });
  }
  function useLeave() {   // хуудас/таб хаагдахад үзсэн хугацааг шинэчилнэ
    const v = USE.view; if (!v || !v.oid || !USE.tok || v.sent) return;
    const dur = Math.round((Date.now() - USE.t0) / 1000); if (dur < 2) return;
    v.sent = true;
    const body = new URLSearchParams({ f: 'json', token: USE.tok, updates: JSON.stringify([{ attributes: { OBJECTID: v.oid, dur_s: dur } }]) });
    try { fetch(USAGE_URL + '/applyEdits', { method: 'POST', body, keepalive: true, credentials: 'omit' }); } catch (e) { /* ignore */ }
  }
  function useView() {
    useLeave();
    USE.t0 = Date.now(); const row = useRow('view'); USE.view = row; USE.q.push(row); useFlush();
  }
  function useTabName() {
    const sel = document.querySelector('[role="tab"][aria-selected="true"], .tabs button[aria-selected="true"], .tabs [aria-pressed="true"]');
    return sel ? sel.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
  }
  function usageInit(tool) {
    if (USE.on) return; USE.on = true; USE.tool = tool || 'hub';
    if (window.DR_FIXTURE || window.CHANGELOG_FIXTURE || window.USAGE_FIXTURE || /^(localhost|127\.)/.test(location.hostname)) return;
    let n = 0;
    const tick = () => {
      if (++n > 120) return;
      if (typeof window.require !== 'function') { setTimeout(tick, 2000); return; }
      window.require(['esri/identity/IdentityManager', 'esri/request'], (idm, rq) => {
        const c = idm.findCredential && idm.findCredential('https://services6.arcgis.com') || (idm.credentials || [])[0];
        if (!c || !c.token) { setTimeout(tick, 2000); return; }
        USE.tok = c.token;
        rq('https://indi2435f4406830.maps.arcgis.com/sharing/rest/community/self', { query: { f: 'json' } }).then((r) => { USE.name = (r.data && (r.data.fullName || r.data.username)) || ''; }).catch(() => {}).finally(() => {
          USE.tab = useTabName(); useView();
          let lastTab = USE.tab;
          const tabCheck = () => { const t = useTabName(); if (t && t !== lastTab) { lastTab = t; USE.tab = t; useView(); } };
          document.addEventListener('click', (e) => {
            setTimeout(tabCheck, 300);
            const b = e.target.closest && e.target.closest('button, a');
            if (!b) return;
            const tx = (b.textContent || '').replace(/\s+/g, ' ').trim();
            if (/татах|export|download|\bpdf\b|excel|xlsx|docx|тайлан гаргах/i.test(tx + ' ' + (b.getAttribute('download') != null ? 'download' : ''))) usePush('export', { label: tx.slice(0, 200) });
          }, true);
          window.addEventListener('hashchange', () => setTimeout(tabCheck, 300));
          document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') useLeave(); else if (USE.view && USE.view.sent) useView(); });
          window.addEventListener('pagehide', useLeave);
          setInterval(() => { const c2 = (idm.credentials || [])[0]; if (c2 && c2.token) USE.tok = c2.token; }, 60000);
        });
      }, () => {});
    };
    setTimeout(tick, 1500);
  }
  function adminInit() {   // нэвтэрсний дараа эрхийг шалгаж, adminOnly хэрэгслийг цэсэнд нэмнэ/хасна
    if (ADM_DONE || !(window.ETT_TOOLS || []).some((x) => x.adminOnly)) return;
    let n = 0;
    const tick = () => {
      if (ADM_DONE || ++n > 90) return;
      if (typeof window.require !== 'function') { setTimeout(tick, 2000); return; }
      window.require(['esri/identity/IdentityManager', 'esri/request'], (idm, rq) => {
        if (!idm.credentials || !idm.credentials.length) { setTimeout(tick, 2000); return; }
        rq('https://indi2435f4406830.maps.arcgis.com/sharing/rest/community/self', { query: { f: 'json' } }).then((r) => {
          ADM_DONE = true; const was = isAdmin(), now = !!(r.data && r.data.role === 'org_admin');
          try { sessionStorage.setItem('ett_admin', now ? '1' : '0'); } catch (e) { /* хаалттай */ }
          if (was !== now) renderNav();
        }).catch(() => {});
      }, () => {});
    };
    setTimeout(tick, 1000);
  }
  let GB = null;
  function guideInit() {
    if (!NAV || !NAV.active || NAV.active === 'guides' || GB) return;
    let n = 0;
    const tick = () => {
      if (GB || ++n > 90) return;
      if (typeof window.require !== 'function') { setTimeout(tick, 2000); return; }
      window.require(['esri/identity/IdentityManager', 'esri/request'], (idm, rq) => {
        if (!idm.credentials || !idm.credentials.length) { setTimeout(tick, 2000); return; }
        rq(GUIDE_TBL + '/query', { query: { f: 'json', where: "tool='" + NAV.active.replace(/'/g, "''") + "' AND (status IS NULL OR status <> 'hidden')", outFields: 'OBJECTID,link,title', returnGeometry: false } })
          .then((r) => { const fs = ((r.data && r.data.features) || []).map((f) => f.attributes); if (fs.length && !GB) guideMount(fs); })
          .catch(() => {});
      }, () => {});
    };
    setTimeout(tick, 1200);
  }
  function guideMount(fs) {
    const acts = document.querySelector('header.top .acts'); if (!acts) return;
    if (!document.getElementById('ett-gb-css')) {
      const st = document.createElement('style'); st.id = 'ett-gb-css';
      st.textContent = '.ett-gbtn{border-color:#f2c230!important;color:#ffe08a!important}.ett-gbtn svg{width:16px;height:16px}.ett-gbtn[hidden]{display:none!important}' +
        '@media (max-width:700px){.ett-gbtn span{display:none}}' +
        '.ett-gdlg{width:min(1320px,96vw);height:92vh;max-height:92vh;border:0;border-radius:14px;padding:0;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35)}' +
        '.ett-gdlg::backdrop{background:rgba(12,40,57,.55)}.ett-gdlg[open]{display:flex;flex-direction:column}' +
        '.ett-gdh{display:flex;align-items:center;gap:12px;padding:10px 14px;background:#0c2839;color:#fff}.ett-gdh b{flex:1;font-size:15px}' +
        '.ett-gdh a{color:#9ad0ff;font-size:13px;font-weight:600}.ett-gdh button{border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:8px;padding:4px 12px;font-size:14px}' +
        '.ett-gdlg iframe{flex:1;width:100%;border:0;background:#f3f6f8}';
      document.head.appendChild(st);
    }
    const tabOf = (x) => (/#([\w-]+)/.exec(x.link || '') || [0, ''])[1];
    const curTab = () => { const b = document.querySelector('[role=tab][aria-selected="true"][id^="t-"]'); return b ? b.id.slice(2) : (location.hash || '').slice(1).split(/[&?]/)[0]; };
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tbtn ett-gbtn';
    btn.innerHTML = icon('guide') + '<span></span>';
    acts.insertBefore(btn, acts.firstChild);
    const upd = () => {
      const tb = curTab(), hit = fs.find((x) => tabOf(x) && tabOf(x) === tb), gen = fs.find((x) => !tabOf(x));
      btn.hidden = !(hit || gen); btn.dataset.tab = hit ? tb : '';
      btn.querySelector('span').textContent = t('gBtn'); btn.title = (hit || gen || {}).title || t('gBtn');
    };
    btn.addEventListener('click', () => {
      upd();   // таб кодоор солигдсон байж болно — дарах үеийн табыг авна
      let d = document.getElementById('ettGuideDlg');
      if (!d) {
        d = document.createElement('dialog'); d.id = 'ettGuideDlg'; d.className = 'ett-gdlg';
        d.innerHTML = '<div class="ett-gdh"><b></b><a target="_blank" rel="noopener"></a><button type="button"></button></div><iframe></iframe>';
        document.body.appendChild(d);
        d.querySelector('button').addEventListener('click', () => d.close());
        d.addEventListener('close', () => { d.querySelector('iframe').src = 'about:blank'; });
      }
      d.querySelector('b').textContent = t('gBtn') + ' · ' + tx(tools().find((y) => y.id === NAV.active) || { mn: { name: '' } }).name;
      const a = d.querySelector('a'); a.href = NAV.base + 'guides/'; a.textContent = t('gAll');
      d.querySelector('button').textContent = '✕ ' + t('gClose');
      const f = d.querySelector('iframe'); f.title = t('gBtn');
      f.src = NAV.base + 'guides/?embed=1&tool=' + encodeURIComponent(NAV.active) + '&tab=' + encodeURIComponent(btn.dataset.tab || '');
      d.showModal();
    });
    GB = { upd };
    upd();
    document.addEventListener('click', () => setTimeout(upd, 60), true);
    window.addEventListener('hashchange', upd);
    setInterval(upd, 1500);
  }


  /* ---------- Хэрэгсэл хооронд холбох ----------
     ETT.holeLinks(after, hole, current) : «after» элементийн дараа бусад хэрэгслийн холбоосын мөр
     ETT.holeMenu(anchor, hole, current) : товчны доор жижиг цэс (хүснэгтэнд)
     ETT.sampleHref(id)                  : дээжийн паспорт (Дээжийн жагсаалт)
     ETT.toolHref(tool, {hole|sample|trip})
     ETT.deepLink()                      : ?hole= ?sample= ?trip= (хэрэгсэл ачаалсны дараа нэг удаа) */
  const HOLE_LINK = {
    dailyreport: (h) => '?hole=' + h + '#holes',
    'run-info': (h) => '?hole=' + h + '#holes',
    'rock-sampling': (h) => '?hole=' + h + '#holes',
    'sample-log': (h) => '#plan:' + h,
    transportation: (h) => '?hole=' + h + '#holes',
    'sample-list': (h) => '?hole=' + h + '#holes',
    'water-depth': (h) => '?hole=' + h + '#holes',
    '3d': (h) => '#' + h,
    'drilling-map': (h) => '?hole=' + h,
    'lab-progress': (h) => '?hole=' + h + '#holes',
    'work-orders': (h) => '?hole=' + h + '#make'
  };
  const normHoleId = (h) => String(h || '').trim().toUpperCase().replace(/\s+/g, '').replace(/-/g, '_');
  function toolHref(id, o) {
    const T = tools().find((x) => x.id === id), base = '../' + (T ? T.path : id + '/');
    o = o || {};
    if (o.sample) return base + '?sample=' + encodeURIComponent(o.sample) + '#samples';
    if (o.trip) return base + '?trip=' + encodeURIComponent(o.trip) + '#trips';
    if (o.hole && HOLE_LINK[id]) return base + HOLE_LINK[id](encodeURIComponent(normHoleId(o.hole)));
    return base;
  }
  const sampleHref = (id) => toolHref('sample-list', { sample: id });
  function holeTools(current) { return tools().filter((x) => HOLE_LINK[x.id] && x.status === 'ready' && x.id !== current); }
  let CSS_DONE = false;
  function linkCss() {
    if (CSS_DONE) return; CSS_DONE = true;
    const st = document.createElement('style');
    st.textContent = '.ett-links{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0 4px}.ett-links .l{font-size:11.5px;color:#5b6670;font-weight:600;margin-right:2px}' +
      '.ett-links a,.ett-pop a{display:inline-flex;align-items:center;gap:5px;font:600 12px/1.1 Inter,"Segoe UI",Arial,sans-serif;color:#0f4f8a;background:#eef5fd;border:1px solid #d3e4f7;border-radius:999px;padding:5px 10px 5px 8px;text-decoration:none;white-space:nowrap}' +
      '.ett-links a:hover,.ett-pop a:hover{background:#dcebfb;border-color:#b9d4f2}.ett-links a svg,.ett-pop a svg{width:14px;height:14px;flex:none}' +
      '.ett-pop{position:absolute;z-index:2000;background:#fff;border:1px solid #d5dce3;border-radius:10px;box-shadow:0 10px 28px rgba(12,40,57,.18);padding:10px 12px;max-width:330px}' +
      '.ett-pop h4{margin:0 0 8px;font:700 12.5px/1.3 Inter,"Segoe UI",Arial,sans-serif;color:#0c2839}.ett-pop .row{display:flex;flex-wrap:wrap;gap:6px}' +
      '.ett-hbtn{font:inherit;font-weight:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;border-bottom:1px dashed #8aa6bd;text-align:left}.ett-hbtn:hover{color:#0f4f8a;border-bottom-color:#0f4f8a}' +
      '.ett-slink{color:#0f4f8a;text-decoration:none;border-bottom:1px dashed #8aa6bd}.ett-slink:hover{border-bottom-style:solid}' +
      'tr.ett-hl td{background:#fff6d6!important;transition:background 1.2s}.ett-plink{margin:2px 0 8px;font-size:12.5px}';
    document.head.appendChild(st);
  }
  function chips(box, hole, current) {
    holeTools(current).forEach((x) => { const a = document.createElement('a'); a.href = toolHref(x.id, { hole }); a.innerHTML = icon(x.icon) + '<span>' + esc(tx(x).short) + '</span>'; a.title = tx(x).name + ' · ' + hole; box.appendChild(a); });
  }
  function holeLinks(after, hole, current) {
    if (!after || !after.parentNode || !hole) return null;
    linkCss();
    let box = after.nextElementSibling;
    if (!box || !box.classList.contains('ett-links')) { box = document.createElement('div'); box.className = 'ett-links'; after.parentNode.insertBefore(box, after.nextSibling); }
    box.innerHTML = '<span class="l">' + esc(t('lkHole')) + '</span>';
    chips(box, hole, current);
    return box;
  }
  let POP = null;
  function closePop() { if (POP) { POP.remove(); POP = null; document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('keydown', onEsc, true); } }
  function onDown(e) { if (POP && !POP.contains(e.target)) closePop(); }
  function onEsc(e) { if (e.key === 'Escape') closePop(); }
  function holeMenu(anchor, hole, current) {
    linkCss(); closePop();
    const p = document.createElement('div'); p.className = 'ett-pop'; p.setAttribute('role', 'dialog');
    p.innerHTML = '<h4>' + esc(t('lkMenu', hole)) + '</h4><div class="row"></div>';
    chips(p.querySelector('.row'), hole, current);
    document.body.appendChild(p); POP = p;
    const r = anchor.getBoundingClientRect(), w = p.offsetWidth;
    p.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - w - 8)) + 'px';
    p.style.top = (window.scrollY + r.bottom + 6) + 'px';
    setTimeout(() => { document.addEventListener('pointerdown', onDown, true); document.addEventListener('keydown', onEsc, true); }, 0);
    const a = p.querySelector('a'); if (a) a.focus();
  }
  // Цооногийн нэрийг дарахад цэс нээгддэг товч болгох (хүснэгтийн нүдэнд)
  function holeButton(parent, hole, current, label) {
    linkCss();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ett-hbtn'; b.textContent = label || hole; b.title = t('lkMenu', hole);
    b.addEventListener('click', (e) => { e.stopPropagation(); holeMenu(b, hole, current); });
    parent.appendChild(b); return b;
  }
  // Дээжийн дугаарыг паспорт руу холбох
  function sampleLink(parent, id, label) {
    linkCss();
    const a = document.createElement('a'); a.className = 'ett-slink'; a.href = sampleHref(id); a.textContent = label || id; a.title = t('lkSampleT', id);
    a.addEventListener('click', (e) => e.stopPropagation());
    parent.appendChild(a); return a;
  }
  let DL = null;
  function deepLink() {
    if (DL) return DL;
    let q; try { q = new URLSearchParams(location.search); } catch (e) { q = { get: () => null }; }
    DL = { hole: q.get('hole') ? normHoleId(q.get('hole')) : null, sample: q.get('sample') ? String(q.get('sample')).trim().toUpperCase() : null, trip: q.get('trip') ? +q.get('trip') : null, used: false };
    return DL;
  }
  // Хэрэгсэл өгөгдлөө анх ачаалсны дараа нэг л удаа хэрэглэнэ
  function takeDeepLink() { const d = deepLink(); if (d.used || (!d.hole && !d.sample && !d.trip)) return null; d.used = true; return d; }
  function flashRow(tr) { if (!tr) return; linkCss(); tr.classList.add('ett-hl'); tr.scrollIntoView({ block: 'center' }); setTimeout(() => tr.classList.remove('ett-hl'), 2600); }

  /* ---------- Төв нүүр ---------- */
  const $ = (id) => document.getElementById(id);
  const nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const fdate = (d) => (d ? (LANG === 'en' ? d : d.replace(/-/g, '.')) : '–');
  const fiso = (d) => (d ? d : '–');   // 2026-11-29
  const fshort = (d) => (d ? d.slice(5).replace('-', '.') : '–');
  let SUM = null, SUM_ERR = '', USER = '', SIGNOUT = null;

  function applyHub() {
    document.documentElement.lang = LANG;
    document.title = t('docTitle');
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
    document.querySelectorAll('[data-t-ph]').forEach((n) => { n.placeholder = t(n.dataset.tPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    $('helloName').textContent = USER ? t('hello', USER) : t('helloAnon');
    const ub = $('userBtn'); ub.hidden = !USER || STATE !== 'hub'; ub.textContent = (USER ? USER + ' · ' : '') + t('signout');
    renderSummary(); renderTools(); renderNews();
  }
  function delta(v) {
    if (!isFinite(v) || Math.abs(v) < 0.05) return '<span>± 0</span>';
    return '<span class="' + (v > 0 ? 'up' : 'down') + '">' + (v > 0 ? '▲ ' : '▼ ') + nf1.format(Math.abs(v)) + '</span>';
  }
  function renderSummary() {
    const box = $('sumBody');
    $('asof').textContent = SUM && SUM !== 'none' ? '· ' + t('asofShort', fdate(SUM.date)) : '';
    if (SUM_ERR) { box.innerHTML = '<div class="err">' + esc(t('errSum', SUM_ERR)) + '</div>'; return; }
    if (!SUM) { box.innerHTML = '<div class="sum-msg">' + esc(t('loadingSum')) + '</div>'; return; }
    if (SUM === 'none') { box.innerHTML = '<div class="sum-msg">' + esc(t('noData')) + '</div>'; return; }
    const s = SUM, pcs = t('uPcs') ? ' <small>' + esc(t('uPcs')) + '</small>' : '';
    const st = (l, v, d, hl) => '<div class="stat' + (hl ? ' hl' : '') + '"><div class="l">' + esc(l) + '</div><div class="v">' + v + '</div><div class="d">' + d + '</div></div>';
    // Эхний 3 картыг ногоон нарийн хүрээнд оруулж, зүүн дээд буланд огнооны шошго
    const cal = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>';
    box.innerHTML = '<div class="stats sgrp"><div class="sbox" role="group" aria-label="' + esc(fiso(s.date)) + '"><div class="stag">' + cal + '<span>' + esc(fiso(s.date)) + '</span></div><div class="sin">' +
      st(t('kMetres'), nf1.format(s.metres) + ' <small>' + esc(t('uM')) + '</small>', t('vsPrev', delta(s.metres - s.metresPrev)), true) +
      st(t('kSamples'), nf0.format(s.samples) + pcs, t('vsPrev', delta(s.samples - s.samplesPrev))) +
      st(t('kActive'), nf0.format(s.active), s.activeHoles.length ? esc(s.activeHoles.join(' · ')) : esc(t('noActive'))) + '</div></div>' +
      st(t('kSent'), nf0.format(s.sent) + pcs, s.lastSent ? esc(t('sentSub', s.days, fiso(s.lastSent.date), nf0.format(s.lastSent.n))) : esc(t('sentNone', s.days))) +
      '</div>';
  }
  function heroData() {
    const s = SUM; if (!s || s === 'none' || !window.ETT_HERO) return;
    const u = t('uPcs') ? ' ' + t('uPcs') : '';
    window.ETT_HERO.setData({
      bars: s.sparkM, barText: nf1.format(s.metres) + ' ' + t('uM'),
      holes: (s.holeM || []).slice(0, 2).map((h) => ({ name: h.hole, m: nf1.format(h.m) + ' ' + t('uM') })),
      ring: { text: nf0.format(s.samples) + u, frac: s.samples / Math.max(1, ...s.sparkS) }
    });
  }
  function toolCard(x) {
    const n = tx(x), rd = x.status === 'ready';
    const inner = '<div class="ic">' + icon(x.icon) + '</div><div class="tb">' +
      '<div class="row"><span class="nm">' + esc(n.name) + '</span><span class="badge ' + x.status + '">' + (rd ? '● ' : '') + esc(t('st.' + x.status)) + '</span></div>' +
      '<div class="ds" title="' + esc(n.desc) + '">' + esc(n.desc) + '</div>' +
      '<div class="ft"><span>' + esc(x.legacy) + '</span>' + (rd ? '<span class="go">' + esc(t('open')) + '</span>' : '<a href="' + esc(CFG.legacyDashboard) + '" target="_blank" rel="noopener">' + esc(t('legacyShort')) + '</a>') + '</div></div>';
    return rd ? '<a class="tool rdy" href="' + esc(x.path) + '">' + inner + '</a>' : '<div class="tool">' + inner + '</div>';
  }
  function renderTools() {
    const q = ($('toolSearch').value || '').trim().toLowerCase();
    const match = (x) => !q || [x.mn.name, x.en.name, x.legacy, x.mn.desc, x.en.desc].join(' ').toLowerCase().includes(q);
    const byId = new Map(tools().map((x) => [x.id, x]));
    const sections = (window.ETT_SECTIONS || []).map((s) => Object.assign({}, s, { tools: (s.tools || []).slice() }));
    const listed = new Set(sections.flatMap((s) => s.tools));
    tools().filter((x) => !listed.has(x.id)).forEach((x) => {
      const sec = sections.find((s) => s.id === x.section) || sections[0];
      if (sec) sec.tools.push(x.id);
    });
    const SEC_ICON = {
      pulse: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h4l2.2-6 3.6 12 2.2-6H22"/></svg>',
      log: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="4.2" rx="1" fill="#fff"/><rect x="5" y="9.9" width="14" height="4.2" rx="1" fill="#fff" opacity=".78"/><rect x="5" y="16.3" width="14" height="4.2" rx="1" fill="#fff" opacity=".5"/></svg>',
      strata: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.2 12 4l8.5 4.2L12 12.4z" fill="#f2c230"/><path d="M3.5 12.2 12 16.4l8.5-4.2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M3.5 16.2 12 20.4l8.5-4.2" fill="none" stroke="#f2c230" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    };
    const parts = [];
    sections.forEach((sec) => {
      const items = sec.tools.map((id) => byId.get(id)).filter((x) => x && match(x));
      if (!items.length) return;
      const counts = {};
      items.forEach((x) => { counts[x.status] = (counts[x.status] || 0) + 1; });
      const countTxt = ['ready', 'soon', 'planned'].filter((k) => counts[k]).map((k) => t('n.' + k, counts[k])).join(' · ');
      const s = sec[LANG] || sec.mn;
      const chips = (s.chips || []).map((c) => '<span>' + esc(c) + '</span>').join('');
      parts.push('<section class="prod" style="--acc:' + esc(sec.accent) + ';--ic:' + esc(sec.iconBg || sec.accent) + '" aria-labelledby="prod-' + esc(sec.id) + '">' +
        '<header class="prod-h"><div class="prod-meta"><span class="prod-tag">' + esc(s.tag || '') + '</span><p class="prod-k">' + esc(s.kicker) + '</p></div>' +
        '<p class="prod-n">' + esc(countTxt) + '</p>' +
        '<div class="prod-brand"><span class="prod-ic">' + (SEC_ICON[sec.icon] || '') + '</span><h3 id="prod-' + esc(sec.id) + '" class="prod-name">Geo<span class="acc">' + esc(sec.mark) + '</span></h3></div>' +
        '<p class="prod-d">' + esc(s.desc) + '</p>' +
        (chips ? '<div class="prod-chips">' + chips + '</div>' : '') +
        '</header><div class="prod-rule"></div><div class="tools">' + items.map(toolCard).join('') + '</div></section>');
    });
    const host = $('toolGroups');
    host.hidden = false;
    host.innerHTML = parts.join('') || '<div class="empty">' + esc(t('noTools')) + '</div>';
  }
  // «Сүүлийн шинэчлэлт» — гараар бичсэн мэдээ (ETT_NEWS) + GitHub-ын commit-оос автоматаар.
  // Commit-ын тайлбарт «Мэдээ: …» (эсвэл «News: …») мөр байвал тэр текстийг шууд харуулна,
  // үгүй бол хэрэгсэл, өдрөөр нэгтгээд «шинэ боломж нэмэгдсэн / алдаа засагдсан / сайжруулсан» гэж энгийнээр бичнэ.
  const NEWS_REPO = 'bmerdene81/regapro-site';
  const NEWS_HUB = { id: '_hub', mn: { name: 'Ерөнхий цэс' }, en: { name: 'Main menu' } };
  const NEWS_TX = {
    mn: { add: 'шинэ боломж нэмэгдсэн', fix: 'алдаа засагдсан', imp: 'сайжруулсан', n: ' ({0} өөрчлөлт)' },
    en: { add: 'new features', fix: 'fixes', imp: 'improvements', n: ' ({0} changes)' }
  };
  const nnorm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9а-яөүё]/g, '');
  function newsTool(subject, byId) {
    const pre = nnorm(subject.split(':')[0].replace(/\(.*?\)/g, ''));
    if (!pre || /^(tools\.js|ett\.js|delete |add files|merge |revert |main site)/i.test(subject)) return null;
    let best = null, bl = 0;
    byId.forEach((tl) => {
      [tl.id, tl.path, tl.legacy, tl.en && tl.en.name, tl.mn && tl.mn.name].forEach((k) => {
        const n = nnorm(k); if (n.length >= 2 && pre.startsWith(n) && n.length > bl) { best = tl; bl = n.length; }
      });
    });
    if (best) return best;
    if (/^(lab|qcchecker|labtool|labreport)/.test(pre)) return byId.get('lab-progress') || null;
    if (/^(geoxplore|ett|hub)/.test(pre)) return NEWS_HUB;
    return null;
  }
  // Commit-ын англи үгнээс энгийн сэдэв (хэрэглэгчид ойлгомжтой)
  const NEWS_TOPICS = [
    [/\bslice|cross.?section|section zoom|section settings/i, 'зүсэлт', 'cross-section'], [/zoom|\bpan\b/i, 'томруулах ба чирэх', 'zoom and pan'],
    [/hole (list|picker)|hole list/i, 'цооногийн жагсаалт', 'hole list'], [/filter/i, 'шүүлтүүр', 'filters'],
    [/chart|graph|plot/i, 'график', 'charts'], [/table|column|\brow/i, 'хүснэгт', 'tables'],
    [/export|excel|xlsx|pdf|docx|report/i, 'тайлан татах', 'report export'], [/search|find/i, 'хайлт', 'search'],
    [/\bmap\b|basemap|layer/i, 'газрын зураг', 'map'], [/photo|image|picture|gallery/i, 'зураг', 'photos'],
    [/dark|light mode|day mode|theme/i, 'өдөр/шөнийн горим', 'day and night mode'], [/sign.?in|login|auth/i, 'нэвтрэлт', 'sign-in'],
    [/mobile|phone|small screen/i, 'гар утас', 'mobile'], [/guide|tutorial|video/i, 'заавар', 'guides'],
    [/tooltip|hover|info icon/i, 'тайлбар', 'tooltips'], [/colou?r/i, 'өнгө', 'colours'], [/measure/i, 'хэмжилт', 'measuring'],
    [/card|tile/i, 'карт', 'cards'], [/menu|\bnav|rail|sidebar|panel/i, 'цэс ба самбар', 'menu and panels'],
    [/schedule|sync|notebook/i, 'автомат шинэчлэлт', 'automatic sync'], [/qc|check/i, 'шалгалт', 'checks'],
    [/summary|total|kpi|stat/i, 'нэгдсэн дүн', 'summary'], [/sample/i, 'дээж', 'samples'], [/speed|load|fast|slow|cache/i, 'хурд', 'speed'],
    [/text|label|wording|translation|\ben\b|i18n/i, 'текст', 'text']
  ];
  const newsTopics = (m) => NEWS_TOPICS.filter(([re]) => re.test(m)).map(([, mn, en]) => (LANG === 'en' ? en : mn));
  const newsKind = (m) => /\b(fix|fixes|fixed|bug|broken|clash|repair)\b/i.test(m) ? 'fix' : /\b(add|adds|added|new|introduce|show|open)\b/i.test(m) ? 'add' : 'imp';
  const ubDate = (iso) => { const d = new Date(new Date(iso).getTime() + 8 * 3600e3); return d.toISOString().slice(0, 10); };
  async function newsCommits() {
    const KEY = 'ett_news_auto_v1';
    try { const c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && Date.now() - c.t < 20 * 60e3) return c.d; } catch (e) {}
    const r = await fetch('https://api.github.com/repos/' + NEWS_REPO + '/commits?per_page=100&path=ett', { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!r.ok) throw new Error('gh ' + r.status);
    const d = (await r.json()).map((c) => ({ m: (c.commit && c.commit.message) || '', d: (c.commit && (c.commit.committer || c.commit.author) || {}).date }));
    try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
    return d;
  }
  function newsAuto(commits, byId) {
    const L = NEWS_TX[LANG] || NEWS_TX.mn, groups = new Map(), out = [];
    commits.forEach((c) => {
      if (!c.d || !c.m) return;
      const lines = c.m.split('\n'), subj = lines[0];
      const tool = newsTool(subj, byId); if (!tool) return;
      const date = ubDate(c.d);
      const note = lines.map((x) => x.trim()).find((x) => LANG === 'en' ? /^news\s*:/i.test(x) : /^мэдээ\s*:/i.test(x));
      if (note) { out.push({ date, tool: tool.id, _tool: tool, text: note.replace(/^[^:]+:\s*/, '') }); return; }
      const k = date + '|' + tool.id;
      if (!groups.has(k)) groups.set(k, { date, tool: tool.id, _tool: tool, kinds: new Set(), topics: new Map(), n: 0 });
      const g = groups.get(k); g.kinds.add(newsKind(subj)); g.n++;
      newsTopics(subj.replace(/^[^:]*:/, '')).forEach((tp) => g.topics.set(tp, (g.topics.get(tp) || 0) + 1));
    });
    groups.forEach((g) => {
      if (out.some((o) => o.date === g.date && o.tool === g.tool)) return;   // «Мэдээ:» бичсэн бол түүнийг л харуулна
      const ks = ['add', 'fix', 'imp'].filter((k) => g.kinds.has(k)).map((k) => L[k]);
      const tps = [...g.topics].sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
      const txt = ks.join(', ') + (tps.length ? ': ' + tps.join(', ') : '');
      out.push({ date: g.date, tool: g.tool, _tool: g._tool, text: txt.charAt(0).toUpperCase() + txt.slice(1) + (g.n > 1 ? L.n.replace('{0}', g.n) : '') });
    });
    return out;
  }
  let NEWS_COMMITS = [];
  function renderNews() {
    const byId = new Map(tools().map((x) => [x.id, x]));
    const manual = (window.ETT_NEWS || []).map((n) => ({ date: n.date, tool: n.tool, _tool: byId.get(n.tool), text: n[LANG] || n.mn, man: true }))
      .filter((n) => !n.tool || n._tool);
    const auto = newsAuto(NEWS_COMMITS, new Map((window.ETT_TOOLS || []).map((x) => [x.id, x]))).filter((a) => a._tool === NEWS_HUB || byId.has(a.tool)).filter((a) => !manual.some((m) => m.date === a.date && m.tool === a.tool));
    const all = manual.concat(auto).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.man ? 1 : 0) - (a.man ? 1 : 0));
    $('newsList').innerHTML = all.slice(0, 6).map((n) => {
      const tool = n._tool;
      return '<li><time datetime="' + esc(n.date) + '">' + esc(fshort(n.date)) + '</time><span>' + (tool ? '<b>' + esc(tx(tool).name) + '</b> — ' : '') + esc(n.text) + '</span></li>';
    }).join('');
    if (!renderNews.started) {
      renderNews.started = true;
      newsCommits().then((c) => { NEWS_COMMITS = c || []; renderNews(); }).catch(() => {});
    }
  }
  let STATE = 'checking';
  function show(which) {
    STATE = which;
    document.body.classList.toggle('is-checking', which === 'checking');
    document.body.classList.toggle('is-gate', which === 'gate');
    $('checking').hidden = which !== 'checking';
    $('gate').hidden = which !== 'gate';
    ['hubActions', 'heroStats', 'hubMain', 'hello'].forEach((id) => { $(id).hidden = which !== 'hub'; });
    $('userBtn').hidden = which !== 'hub' || !USER;
  }
  function gateError(msg) { const b = $('gateErr'); b.textContent = msg || ''; b.hidden = !msg; }
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(src)); document.head.appendChild(s); });
  }
  async function loadSummary(api, fixture) {
    try {
      // Тайлангийн тооцоог дахин ашиглана (ижил тоо гарна)
      if (!window.DR) await loadScript('dailyreport/app.js?v=' + CFG.appVer);
      const s = fixture ? window.DR.summaryOf(fixture) : await window.DR.fetchSummary(api);
      SUM = s || 'none';
    } catch (e) { SUM_ERR = (e && e.message) || String(e); }
    renderSummary(); heroData();
  }
  function wireHub() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { LANG = b.dataset.lang; saveLang(LANG); applyHub(); heroData(); }));
    let tq = null;
    $('toolSearch').addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(renderTools, 120); });
    $('userBtn').addEventListener('click', () => { if (SIGNOUT) SIGNOUT(); });
    $('lLegacy').href = CFG.legacyDashboard; $('lS123').href = CFG.survey123; $('lAgol').href = CFG.portalUrl + '/home/';
  }
  function hub() {
    authHook();
    themeMount();
    wireHub(); applyHub(); show('checking');
    usageInit('hub');
    if (window.DR_FIXTURE) { // зөвхөн локал туршилтад
      USER = window.DR_FIXTURE.user || ''; show('hub'); applyHub();
      loadSummary(null, window.DR_FIXTURE.daily);
      return;
    }
    if (typeof window.require !== 'function') { show('gate'); gateError(t('errLib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CFG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CFG.appId, portalUrl: CFG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      const api = {
        query: (url, q) => esriRequest(url + '/query', { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        blob: (url) => esriRequest(url, { responseType: 'blob' }).then((r) => r.data)
      };
      let started = false;
      const start = () => {
        if (started) return; started = true;
        SIGNOUT = () => { esriId.destroyCredentials(); location.reload(); };
        show('hub'); applyHub();
        new Portal({ url: CFG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || '';
          try { sessionStorage.setItem('ett_admin', p.user && p.user.role === 'org_admin' ? '1' : '0'); } catch (e) { /* хаалттай */ }   // adminOnly картууд нүүр хуудаснаас шууд гарна
          applyHub();
        }).catch(() => { /* нэр заавал биш */ });
        loadSummary(api);
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return;
        show('gate');
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => gateError(t('errSignin', (e && e.message) || e)));
      });
    }, () => { show('gate'); gateError(t('errLib')); });
  }

  /* ---------- Шүүлтүүрийн самбар: хэсгүүдийг хураах (бүх хэрэгсэлд) ----------
     aside.filters > .fsec бүрийн h3 дээр дарахад хэсэг эвхэгдэнэ. Хураасан үед
     баруун талд товч төлөв («Бүгд (9)», «2 / 4», «30 хоног»). Төлвийг хэрэгсэл
     бүрээр localStorage-д санана. 12-оос олон мөртэй жагсаалтад хайлт нэмнэ. */
  const FX_STR = {
    mn: { all: 'Бүгд', collapse: 'Хураах', expand: 'Дэлгэх', collapseT: 'Бүх хэсгийг хураах', expandT: 'Бүх хэсгийг дэлгэх', find: 'Хайх…', days: 'хоног' },
    en: { all: 'All', collapse: 'Collapse', expand: 'Expand', collapseT: 'Collapse all sections', expandT: 'Expand all sections', find: 'Search…', days: 'days' }
  };
  const fxT = (k) => (FX_STR[LANG] || FX_STR.mn)[k];
  let FXS = null;
  function fxCss() {
    if (document.getElementById('ett-fx-css')) return;
    const s = document.createElement('style'); s.id = 'ett-fx-css';
    s.textContent = '.filters .fsec.fx{position:relative}'
      + '.filters .fsec.fx h3{cursor:pointer;user-select:none;display:flex;align-items:center;gap:7px;padding-right:84px;border-radius:4px}'
      + '.filters .fsec.fx>.fx-head:not(h3) h3{flex:1;padding-right:8px}'
      + '.filters .fsec.fx h3:hover{color:var(--navy-600)}'
      + '.filters .fsec.fx h3:focus-visible{outline:2px solid var(--navy-600);outline-offset:2px}'
      + '.filters .fsec.fx h3::before{content:"";flex:none;width:6px;height:6px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(45deg);margin:-4px 1px 0 2px;transition:transform .15s}'
      + '.filters .fsec.fx.fx-c h3::before{transform:rotate(-45deg);margin-top:0}'
      + '.filters .fsec.fx.fx-c>:not(.fx-head):not(.fx-sum){display:none!important}'
      + '.filters .fsec.fx.fx-c>.fx-head{margin-bottom:0!important}'
      + '.filters .fsec.fx.fx-c>.fx-head>:not(h3){display:none!important}'
      + '.filters .fsec.fx.fx-c h3{margin-bottom:0}'
      + '.fx-sum{position:absolute;right:0;top:10px;max-width:86px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;font-size:11.5px;line-height:14px;color:var(--ink-3);font-variant-numeric:tabular-nums}'
      + '.fx-sum.on{color:var(--navy-600);font-weight:700}'
      + '.fx-sum.on::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;margin-right:5px;vertical-align:1px}'
      + '.filters .fsec.fx-ctl:not(.fx-c)>.fx-sum{display:none}'
      + '.fx-find{display:block;width:100%;min-height:30px;padding:4px 8px;border:1px solid #cfd8e0;border-radius:8px;font-size:12.5px;margin:2px 0 6px;background:#fff}'
      + '.fx-hide{display:none!important}'
      + '.filters>.fhead .fx-all{margin-left:auto;margin-right:12px;white-space:nowrap;color:var(--ink-3);font-weight:600}';
    document.head.appendChild(s);
  }
  function fxSummary(sec) {
    const boxes = [...sec.querySelectorAll('input[type=checkbox]')].filter((b) => !b.closest('.fx-head'));
    if (boxes.length) {
      const n = boxes.length, k = boxes.filter((b) => b.checked).length;
      return k === n ? [fxT('all') + (n > 1 ? ' (' + n + ')' : ''), false] : [k + ' / ' + n, true];
    }
    const pr = sec.querySelector('[aria-pressed="true"]');
    if (pr) {
      const v = pr.dataset.days || pr.dataset.v || '', tx = pr.textContent.trim();
      return [/^\d+$/.test(tx) ? tx + ' ' + fxT('days') : tx, !/all/i.test(v)];
    }
    const ds = [...sec.querySelectorAll('input[type=date]')].map((i) => i.value).filter(Boolean);
    if (ds.length) return [ds.map((d) => d.slice(5)).join(' – '), true];
    const r = sec.querySelector('input[type=radio]:checked');
    if (r) { const l = r.closest('label'); return [((l && l.textContent) || r.value || '').trim(), false]; }
    const sel = sec.querySelector('select');
    if (sel && sel.selectedIndex >= 0 && sel.options[sel.selectedIndex]) return [sel.options[sel.selectedIndex].text, sel.selectedIndex > 0];
    const tx = [...sec.querySelectorAll('input[type=search],input[type=text]')].find((i) => i.value && !i.classList.contains('fx-find'));
    return tx ? ['«' + tx.value + '»', true] : ['', false];
  }
  function fxUpd() {
    if (!FXS) return;
    FXS.busy = true;
    FXS.list.forEach((o) => {
      const [txt, on] = fxSummary(o.sec);
      if (o.sum.textContent !== txt) o.sum.textContent = txt;
      const cls = 'fx-sum' + (on ? ' on' : '');
      if (o.sum.className !== cls) o.sum.className = cls;
      if (o.h.offsetParent) { const top = o.h.offsetTop + 'px'; if (o.sum.style.top !== top) o.sum.style.top = top; }
      if (o.find) {
        if (o.find.placeholder !== fxT('find')) o.find.placeholder = fxT('find');
        const q = o.find.value.trim().toLowerCase();
        o.sec.querySelectorAll('.chk').forEach((row) => {
          const hide = !!q && !row.textContent.toLowerCase().includes(q);
          if (row.classList.contains('fx-hide') !== hide) row.classList.toggle('fx-hide', hide);
        });
      } else {
        const rows = o.sec.querySelectorAll('.chk');
        if (rows.length > 12) {
          const holder = rows[0].parentElement;
          const inp = document.createElement('input');
          inp.type = 'search'; inp.className = 'fx-find'; inp.placeholder = fxT('find'); inp.setAttribute('aria-label', fxT('find'));
          (holder === o.sec ? o.sec.insertBefore(inp, rows[0]) : holder.parentElement.insertBefore(inp, holder));
          o.find = inp;
        }
      }
    });
    if (FXS.all) {
      const k = FXS.list.every((o) => o.sec.classList.contains('fx-c')) ? 'expand' : 'collapse';
      if (FXS.all.textContent !== fxT(k)) { FXS.all.textContent = fxT(k); FXS.all.title = fxT(k + 'T'); }
    }
    FXS.busy = false;
  }
  function fxSchedule() { if (!FXS || FXS.raf) return; FXS.raf = requestAnimationFrame(() => { FXS.raf = 0; fxUpd(); }); }
  function fxInit() {
    const box = document.querySelector('aside.filters');
    if (!box || box.dataset.fx) return;
    const key = 'ett_fx:' + location.pathname.replace(/index\.html$/, '');
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { saved = {}; }
    const save = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) { /* хаалттай */ } };
    const list = [];
    [...box.children].filter((s) => s.classList.contains('fsec') && !s.classList.contains('fbtns')).forEach((sec, i) => {
      const h = sec.querySelector(':scope > h3, :scope > .fhead > h3');
      if (!h) return;
      const head = h.parentElement === sec ? h : h.parentElement;
      head.classList.add('fx-head'); sec.classList.add('fx');
      if (head !== h) sec.classList.add('fx-ctl');
      const id = h.getAttribute('data-i18n') || 's' + i;
      const sum = document.createElement('span'); sum.className = 'fx-sum'; sum.setAttribute('aria-hidden', 'true');
      sec.appendChild(sum);
      const c = Object.prototype.hasOwnProperty.call(saved, id) ? !!saved[id] : list.length >= 2;
      sec.classList.toggle('fx-c', c);
      h.tabIndex = 0; h.setAttribute('role', 'button'); h.setAttribute('aria-expanded', String(!c));
      const o = { sec, h, sum, id, find: null };
      o.set = (v) => { sec.classList.toggle('fx-c', v); h.setAttribute('aria-expanded', String(!v)); saved[id] = v; };
      h.addEventListener('click', () => { o.set(!sec.classList.contains('fx-c')); save(); fxUpd(); });
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.click(); } });
      list.push(o);
    });
    if (!list.length) return;
    box.dataset.fx = '1'; fxCss();
    FXS = { box, list, all: null, raf: 0, busy: false };
    const top = box.querySelector(':scope > .fhead');
    if (top && list.length > 2) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'linkbtn fx-all';
      const clr = top.querySelector('button');
      top.insertBefore(b, clr || null);
      b.addEventListener('click', () => { const c = !list.every((o) => o.sec.classList.contains('fx-c')); list.forEach((o) => o.set(c)); save(); fxUpd(); });
      FXS.all = b;
    }
    ['change', 'input'].forEach((ev) => box.addEventListener(ev, fxSchedule));
    box.addEventListener('click', () => setTimeout(fxSchedule, 0));
    new MutationObserver((recs) => {
      if (FXS.busy) return;
      if (recs.every((r) => r.target.closest && r.target.closest('.fx-sum, .fx-all'))) return;
      fxSchedule();
    }).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'checked', 'hidden', 'disabled'] });
    fxUpd();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fxInit); else fxInit();

  /* ---------- Хажуу самбар (aside.side — 3D орчин, Өрөмдлөгийн зураг): хэсгүүд ба цооногийн бүлгүүд эвхэгдэнэ ----------
     .tpane > .sec-ийн h2 дээр дарахад эвхэгдэнэ; .hlist доторх .grp (төлөвийн бүлэг) мөн эвхэгдэж, бүлэг бүрт эхний
     6 цооног + «+N бусдыг харуулах». Хайлт бичихэд бүх бүлэг нээгдэнэ. Төлвийг хэрэгсэл бүрээр санана. */
  const SX_STR = { mn: { on: '{0} асаалттай', more: '+{0} бусдыг харуулах' }, en: { on: '{0} on', more: 'Show {0} more' } };
  const sxT = (k, a) => String((SX_STR[LANG] || SX_STR.mn)[k]).replace('{0}', a);
  const SX_CAP = 6;
  let SX = null;
  function sxCss() {
    if (document.getElementById('ett-sx-css')) return;
    const s = document.createElement('style'); s.id = 'ett-sx-css';
    s.textContent = '.side .sec.sx{position:relative}'
      + '.side .sec.sx>h2,.side .sec.sx>.fhead>h2{cursor:pointer;user-select:none;display:flex;align-items:center;justify-content:flex-start;gap:7px;padding-right:96px}'
      + '.side .sec.sx>h2>small{margin-left:auto}.side .sec.sx.hhead>h2,.side .sec.sx>h2:has(small){padding-right:0}'
      + '.side .sec.sx>.fhead>h2{flex:1}'
      + '.side .sec.sx>h2:hover,.side .sec.sx>.fhead>h2:hover{color:var(--navy-600,#1b4f72)}'
      + '.side .sec.sx>h2::before,.side .sec.sx>.fhead>h2::before,.side .hlist .grp.sxg::before{content:"";flex:none;width:6px;height:6px;border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(45deg);margin:-4px 1px 0 2px;transition:transform .15s}'
      + '.side .sec.sx.sx-c>h2::before,.side .sec.sx.sx-c>.fhead>h2::before,.side .hlist .grp.sxg.sx-c::before{transform:rotate(-45deg);margin-top:0}'
      + '.side .sec.sx.sx-c>:not(h2):not(.fhead):not(.sx-sum){display:none!important}'
      + '.side .sec.sx.sx-c>h2,.side .sec.sx.sx-c>.fhead{margin-bottom:0!important}.side .sec.sx.sx-c>.fhead>:not(h2){display:none!important}'
      + '.sx-sum{position:absolute;right:14px;top:12px;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none;font-size:11.5px;line-height:14px;color:var(--ink-3,#7a8590);font-variant-numeric:tabular-nums}'
      + '.sx-sum.on{color:var(--navy-600,#1b4f72);font-weight:700}'
      + '.side .sec.sx:not(.sx-c)>.sx-sum{display:none}'
      + '.side .hlist .grp.sxg{cursor:pointer;user-select:none;display:flex;align-items:center;gap:7px;border-radius:6px}'
      + '.side .hlist .grp.sxg:hover{color:var(--ink-1,#1f2a33);background:#f3f6f8}'
      + '.side .hlist .sx-hide{display:none!important}'
      + '.side .hlist .sxmore{display:block;width:100%;border:0;background:none;text-align:left;padding:4px 8px 8px 26px;font:600 12px/1.3 inherit;color:var(--navy-600,#1b4f72);cursor:pointer;min-height:0}'
      + '.side .hlist .sxmore:hover{text-decoration:underline;background:none}';
    document.head.appendChild(s);
  }
  function sxSummary(sec) {
    const tg = [...sec.querySelectorAll('input.tg[type=checkbox]')].filter((b) => !b.closest('[hidden]'));
    if (tg.length) return [sxT('on', tg.filter((b) => b.checked).length + ' / ' + tg.length), false];
    const rc = sec.querySelector('[role=radio][aria-checked="true"]');
    if (rc) { const sp = rc.querySelector('span'); return [((sp || rc).textContent || '').trim(), false]; }
    return fxSummary(sec);
  }
  function sxListApply(L) {
    if (!SX) return;
    SX.busy = true;
    L.querySelectorAll(':scope > .sxmore').forEach((m) => m.remove());
    const groups = []; let g = null;
    [...L.children].forEach((e) => { if (e.classList.contains('grp')) { g = { h: e, rows: [] }; groups.push(g); } else if (g && e.tagName === 'BUTTON') g.rows.push(e); });
    const pane = L.closest('.tpane') || L.parentElement, srch = pane && pane.querySelector('input[type=search]');
    const q = !!(srch && srch.value.trim());
    if (groups.length >= 2) {
      groups.forEach((gr, i) => {
        const key = gr.h.textContent.split(' · ')[0].trim(); gr.h.dataset.sxk = key;
        gr.h.classList.add('sxg'); gr.h.setAttribute('role', 'button'); gr.h.tabIndex = 0;
        const selAt = gr.rows.findIndex((r) => r.getAttribute('aria-current') === 'true');
        let c = q ? false : (Object.prototype.hasOwnProperty.call(SX.grp, key) ? !!SX.grp[key] : i >= 3);
        if (selAt >= 0 && SX.jump) c = false;
        gr.h.classList.toggle('sx-c', c); gr.h.setAttribute('aria-expanded', String(!c));
        const cap = q || SX.all.has(key) || selAt >= SX_CAP ? Infinity : SX_CAP;
        gr.rows.forEach((r, j) => { const hide = c || j >= cap; if (r.classList.contains('sx-hide') !== hide) r.classList.toggle('sx-hide', hide); });
        if (!c && gr.rows.length > cap) {
          const m = document.createElement('button'); m.type = 'button'; m.className = 'sxmore'; m.dataset.sxk = key; m.textContent = sxT('more', gr.rows.length - cap);
          gr.rows[cap - 1].after(m);
        }
      });
    }
    SX.jump = false;
    SX.obs.forEach((o) => o.takeRecords());
    SX.busy = false;
  }
  function sxUpd() {
    if (!SX) return;
    SX.list.forEach((o) => {
      if (!o.sum) return;
      const [txt, on] = sxSummary(o.sec);
      if (o.sum.textContent !== txt) o.sum.textContent = txt;
      const cls = 'sx-sum' + (on ? ' on' : ''); if (o.sum.className !== cls) o.sum.className = cls;
    });
  }
  function sxInit() {
    const side = document.querySelector('aside.side');
    if (!side || side.dataset.sx) return;
    side.dataset.sx = '1'; sxCss();
    const key = 'ett_sx:' + location.pathname.replace(/index\.html$/, '');
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { saved = {}; }
    saved.sec = saved.sec || {}; saved.grp = saved.grp || {};
    const save = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) { /* хаалттай */ } };
    SX = { side, list: [], grp: saved.grp, all: new Set(), obs: [], busy: false, jump: false };
    side.querySelectorAll('.tpane').forEach((pane) => {
      const hasList = !!pane.querySelector('.hlist');
      [...pane.children].filter((s) => s.classList.contains('sec') && !s.classList.contains('sticky')).forEach((sec, i) => {
        const h = sec.querySelector(':scope > h2, :scope > .fhead > h2');
        if (!h || (h.parentElement === sec ? sec.firstElementChild !== h : sec.firstElementChild !== h.parentElement)) return;
        const di = h.querySelector('[data-i18n]'), id = pane.id + ':' + (h.getAttribute('data-i18n') || (di && di.getAttribute('data-i18n')) || 's' + i);
        const tgt = sec.classList.contains('hhead') ? sec.nextElementSibling : null;   // «Цооног 61» гарчиг → доорх жагсаалт
        sec.classList.add('sx');
        const hasSmall = !!h.querySelector('small');
        let sum = null;
        if (!tgt && !hasSmall) { sum = document.createElement('span'); sum.className = 'sx-sum'; sum.setAttribute('aria-hidden', 'true'); sec.appendChild(sum); }
        const def = hasList && !tgt;   // жагсаалттай табд дээд хэсгүүд анх хураасан
        const o = { sec, h, sum, tgt };
        o.set = (v) => { sec.classList.toggle('sx-c', v); h.setAttribute('aria-expanded', String(!v)); if (tgt) tgt.classList.toggle('sx-hide', v); saved.sec[id] = v; };
        o.set(Object.prototype.hasOwnProperty.call(saved.sec, id) ? !!saved.sec[id] : def);
        h.tabIndex = 0; h.setAttribute('role', 'button');
        h.addEventListener('click', () => { o.set(!sec.classList.contains('sx-c')); save(); sxUpd(); });
        h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.click(); } });
        SX.list.push(o);
      });
      pane.querySelectorAll('.hlist').forEach((L) => {
        L.addEventListener('click', (e) => {
          const m = e.target.closest('.sxmore'); if (m) { SX.all.add(m.dataset.sxk); sxListApply(L); return; }
          const gh = e.target.closest('.grp.sxg'); if (gh) { const k = gh.dataset.sxk; SX.grp[k] = !gh.classList.contains('sx-c'); saved.grp = SX.grp; save(); sxListApply(L); }
        });
        L.addEventListener('keydown', (e) => { const gh = e.target.closest('.grp.sxg'); if (gh && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); gh.click(); } });
        const ob = new MutationObserver(() => { if (!SX.busy) sxListApply(L); });
        ob.observe(L, { childList: true }); SX.obs.push(ob);
        sxListApply(L);
      });
    });
    ['change', 'input', 'click'].forEach((ev) => side.addEventListener(ev, () => setTimeout(sxUpd, 0)));
    new MutationObserver((recs) => { if (recs.some((r) => !(r.target.closest && r.target.closest('.sx-sum, .hlist')))) setTimeout(sxUpd, 0); })
      .observe(side, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-checked', 'aria-pressed', 'checked', 'hidden'] });
    sxUpd();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sxInit); else sxInit();

  window.ETT = { authHook, CFG, icon, mountNav, setLang, hub, t, lang: () => LANG, toolHref, sampleHref, holeLinks, holeMenu, holeButton, sampleLink, deepLink, takeDeepLink, flashRow, normHoleId,
    news: { tool: newsTool, kind: newsKind, topics: newsTopics, hub: NEWS_HUB, ubDate }, usage: { url: USAGE_URL, devId } };
})();
