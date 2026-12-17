/* =====================================================================
   RegaPro · Лабын хэрэгслүүд — эхний харагдац
   Нэвтрэлт /ett-тэй ижил ArcGIS OAuth (нэг апп). redirectUri = origin + pathname.
   Ачааллын хурд шалгагч, QC Checker, тайлан гаргагч нээлттэй. Бусад карт «Удахгүй». Өгөгдөл хадгалахгүй.
   ===================================================================== */
window.LAB = (function () {
  'use strict';

  const CFG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO'
  };

  const readLang = () => { try { return JSON.parse(localStorage.getItem('dr_lang')) === 'en' ? 'en' : 'mn'; } catch (e) { return 'mn'; } };
  const saveLang = (l) => { try { localStorage.setItem('dr_lang', JSON.stringify(l)); } catch (e) { /* хаалттай */ } };
  let LANG = readLang();

  const STR = {
    mn: {
      docTitle: 'Лабын хэрэгслүүд · RegaPro',
      hubTitle: 'Лабын хэрэгслүүд', hubSub: 'regapro.com/labtool',
      crumb: 'Лаборатори', eyebrow: 'Лабын хэрэгслүүд',
      gateTitle: 'RegaPro Лабын хэрэгслүүд',
      gateLead: 'Шалгагч, тайлан, хүлээлцэх акт, QR. Нэвтрээд харна.',
      checking: 'Нэвтрэлт шалгаж байна…',
      signinBtn: 'Нэвтрэх',
      hubH: 'RegaPro Лабын хэрэгслүүд',
      hubLead: 'Ачааллын хурд шалгагч, TY Data QC Checker болон лабын тайлан нээлттэй. Бусад хэрэгсэл удахгүй.',
      hello: 'Сайн байна уу, {0}', helloAnon: 'Сайн байна уу',
      soon: 'Удахгүй', ready: 'Бэлэн', open: 'Нээх →', signout: 'Гарах',
      errLib: 'Шаардлагатай сан ачаалагдсангүй. Интернэт холболтоо шалгаад дахин ачаална уу.',
      errSignin: 'Нэвтэрч чадсангүй: {0}',
      gCheckK: 'Шалгагч', gCheckT: 'Өгөгдөл шалгах',
      gMakeK: 'Тайлан ба QR', gMakeT: 'Тайлан, хүлээлцэх акт, QR'
    },
    en: {
      docTitle: 'Lab tools · RegaPro',
      hubTitle: 'Lab tools', hubSub: 'regapro.com/labtool',
      crumb: 'Laboratory', eyebrow: 'Lab tools',
      gateTitle: 'RegaPro Lab Tools',
      gateLead: 'Checkers, reports, chain of custody and QR. Sign in to look.',
      checking: 'Checking sign-in…',
      signinBtn: 'Sign in',
      hubH: 'RegaPro Lab Tools',
      hubLead: 'The load speed checker, the TY Data QC Checker and the lab report generator are open. The other tools are not ready yet.',
      hello: 'Hello, {0}', helloAnon: 'Hello',
      soon: 'Coming soon', ready: 'Ready', open: 'Open →', signout: 'Sign out',
      errLib: 'A required library did not load. Check the connection and reload.',
      errSignin: 'Sign-in failed: {0}',
      gCheckK: 'Checkers', gCheckT: 'Check the data',
      gMakeK: 'Reports and QR', gMakeT: 'Reports, custody and QR'
    }
  };

  const TOOLS = [
    {
      group: 'check', icon: 'gauge', ready: true, path: 'load-speed/',
      mn: { name: 'Ачааллын хурд шалгагч', desc: 'UCS, TAT, UTS туршилтын ачааллын хурд ±10%-д багтаж байгаа эсэхийг шалгана.' },
      en: { name: 'Load Speed Checker', desc: 'Checks that the UCS, TAT and UTS load rate stays within ±10%.' }
    },
    {
      group: 'check', icon: 'drill',
      mn: { name: 'Өдөр тутмын өрөмдлөгийн QA', desc: 'Өдөр тутмын өрөмдлөгийн мэдээ бүрэн, зөв эсэхийг шалгана.' },
      en: { name: 'Drilling Daily QA Checker', desc: 'Checks that each day’s drilling record is complete and consistent.' }
    },
    {
      group: 'check', icon: 'qc', ready: true, path: 'qc/',
      mn: { name: 'TY Data QC Checker', desc: 'Оруулсан өгөгдлийг түүхий өгөгдөл, графиктай тулгаж QC тайлан гаргана.' },
      en: { name: 'TY Data QC Checker', desc: 'Compares entered data with the raw data and charts, then writes a QC report.' }
    },
    {
      group: 'make', icon: 'doc', ready: true, path: 'report/',
      mn: { name: 'Лабын тайлан гаргагч (PDF)', desc: 'Зургаан лабораторийн тайланг PDF болгон гаргана.' },
      en: { name: 'Six LAB Report Generator', desc: 'Builds the six laboratory reports as PDF.' }
    },
    {
      group: 'make', icon: 'box',
      mn: { name: 'Дээжийн хүлээлцэх акт (COC) ба хөргөгчийн QR', desc: 'Хүлээлцэх акт болон хөргөгчийн QR код үүсгэнэ.' },
      en: { name: 'COC and cooler QR', desc: 'Creates the chain-of-custody form and cooler QR codes.' }
    },
    {
      group: 'make', icon: 'qr',
      mn: { name: 'OBH QR үүсгэгч', desc: 'GT болон COOLER төрлийн OBH QR код үүсгэнэ.' },
      en: { name: 'OBH QR Generator', desc: 'Creates OBH QR codes for GT and COOLER.' }
    }
  ];

  const ICONS = {
    gauge: '<path d="M5 16a7 7 0 1 1 14 0"/><path d="M12 16l4-5"/><path d="M5 16h2M17 16h2"/>',
    drill: '<path d="M4 4h16v12H4z"/><path d="M8 20h8M12 16v4"/><path d="M8 9l2.5 2.5L15 7"/>',
    qc: '<path d="M4 19V5M4 19h16"/><path d="M8 15l3-4 3 2 4-6"/><path d="M16 6h3v3"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    box: '<path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v8l9 4 9-4V8"/><path d="M12 12v8"/>',
    qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/>'
  };

  const t = (k, ...a) => String((STR[LANG] && STR[LANG][k] != null) ? STR[LANG][k] : STR.mn[k]).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (id) => document.getElementById(id);
  const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  const tx = (tool) => tool[LANG] || tool.mn;

  let USER = '', STATE = 'checking', SIGNOUT = null;

  function applyText() {
    document.documentElement.lang = LANG;
    document.title = t('docTitle');
    document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    const hello = $('helloName');
    if (hello) hello.textContent = USER ? t('hello', USER) : t('helloAnon');
    const ub = $('userBtn');
    if (ub) { ub.hidden = STATE !== 'hub' || !USER; ub.textContent = (USER ? USER + ' · ' : '') + t('signout'); }
    renderGroups();
  }

  function card(tool) {
    const n = tx(tool);
    const badge = tool.ready
      ? '<span class="badge ready">● ' + esc(t('ready')) + '</span>'
      : '<span class="badge soon">' + esc(t('soon')) + '</span>';
    const foot = tool.ready ? '<div class="ft"><span class="go">' + esc(t('open')) + '</span></div>' : '';
    const inner = '<div class="ic">' + icon(tool.icon) + '</div><div class="tb">' +
      '<div class="row"><span class="nm">' + esc(n.name) + '</span>' + badge + '</div>' +
      '<div class="ds">' + esc(n.desc) + '</div>' + foot + '</div>';
    return tool.ready
      ? '<a class="tool gb rdy" href="' + esc(tool.path) + '">' + inner + '</a>'
      : '<div class="tool gb" aria-disabled="true">' + inner + '</div>';
  }

  function renderGroups() {
    const host = $('groups'); if (!host) return;
    const groups = [
      { id: 'check', k: 'gCheckK', title: 'gCheckT' },
      { id: 'make', k: 'gMakeK', title: 'gMakeT' }
    ];
    host.innerHTML = groups.map((g) => {
      const cards = TOOLS.filter((x) => x.group === g.id).map(card).join('');
      return '<section class="lab-sec" aria-labelledby="g-' + g.id + '">' +
        '<div class="sec-head"><div><p class="eyebrow">' + esc(t(g.k)) + '</p><h2 id="g-' + g.id + '">' + esc(t(g.title)) + '</h2></div></div>' +
        '<div class="tools">' + cards + '</div></section>';
    }).join('');
  }

  function show(which) {
    STATE = which;
    document.body.classList.toggle('is-checking', which === 'checking');
    document.body.classList.toggle('is-gate', which === 'gate');
    document.body.classList.toggle('is-hub', which === 'hub');
    $('checking').hidden = which !== 'checking';
    $('gate').hidden = which !== 'gate';
    $('hubMain').hidden = which !== 'hub';
    $('userBtn').hidden = which !== 'hub' || !USER;
  }

  function gateError(msg) { const b = $('gateErr'); b.textContent = msg || ''; b.hidden = !msg; }

  function wire() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => {
      LANG = b.dataset.lang === 'en' ? 'en' : 'mn';
      saveLang(LANG);
      applyText();
    }));
    $('userBtn').addEventListener('click', () => { if (SIGNOUT) SIGNOUT(); });
  }

  function boot() {
    wire();
    applyText();
    show('checking');
    if (window.LAB_PREVIEW) {
      USER = window.LAB_PREVIEW.user || 'Preview';
      SIGNOUT = () => location.reload();
      show('hub');
      applyText();
      return;
    }
    if (typeof window.require !== 'function') { show('gate'); gateError(t('errLib')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/portal/Portal'], (OAuthInfo, esriId, Portal) => {
      const sharing = CFG.portalUrl + '/sharing';
      /* Бүртгэлтэй redirect URI яг энэ мөртэй таарах ёстой: https://regapro.com/labtool/ */
      esriId.registerOAuthInfos([new OAuthInfo({
        appId: CFG.appId,
        portalUrl: CFG.portalUrl,
        popup: false,
        flowType: 'auto',
        redirectUri: location.origin + location.pathname
      })]);
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        SIGNOUT = () => { esriId.destroyCredentials(); location.reload(); };
        show('hub');
        applyText();
        new Portal({ url: CFG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || '';
          applyText();
        }).catch(() => {});
      };
      esriId.checkSignInStatus(sharing).then(start).catch(() => {
        if (started) return;
        show('gate');
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(start).catch((e) => gateError(t('errSignin', (e && e.message) || e)));
      });
    }, () => { show('gate'); gateError(t('errLib')); });
  }

  return { boot: boot };
})();
