/* =====================================================================
   RegaPro · ЭТТ · Шинэчлэлтийн мэдээлэл (зөвхөн админ)
   Сайтын GitHub repo-гийн бүх commit-ыг жагсааж, хэн (Eggy / Эрдэнэ), хэзээ, ямар хэрэгслээр,
   аль хуудсанд юу өөрчилснийг энгийн монголоор харуулна. Мөр дээр дарахад дэлгэрэнгүй (өөрчлөгдсөн
   файлууд, GitHub холбоос), хэрэгслийн нэр дээр дарахад тухайн хуудас руу шилжинэ.
   Хэн хийснийг: 1) commit дахь «Хийсэн: Eggy|Эрдэнэ» мөр, 2) Claude-ын ажлын дугаар → хүн (AUTHORS),
   3) админы энэ хөтөчид оноосон (localStorage) дарааллаар тодорхойлно.
   ===================================================================== */
(function () {
  'use strict';
  const CONFIG = { portalUrl: 'https://indi2435f4406830.maps.arcgis.com', appId: 'nZpUBgxKIR0dSIDO' };
  const REPO = 'bmerdene81/regapro-site';
  // Claude-ын ажлын дугаарын (Claude-Session-ийн сүүлийн 12 тэмдэгт) эзэн. Шинэ дугаар гарвал энд нэмнэ.
  const AUTHORS = {
    pTBMZdrtYqUZ: 'er'
  };
  const PEOPLE = {
    er: { name: 'Эрдэнэ', ini: 'Э', cls: 'p-er' },
    eg: { name: 'Eggy', ini: 'E', cls: 'p-eg' },
    un: { name: 'Тодорхойгүй', ini: '?', cls: 'p-un' }
  };
  const KIND = { add: ['Шинэ', 'k-add', 'Шинэ боломж нэмэгдсэн'], fix: ['Засвар', 'k-fix', 'Алдаа засагдсан'], imp: ['Сайжруулалт', 'k-imp', 'Сайжруулсан'] };
  const WD = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const ss = { get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  let COMMITS = [], PAGE = 0, MORE = true, LOADING = false;
  const F = { who: '', tool: '', kind: '', q: '' };
  const DETAIL = new Map();
  let LOCAL_AUTH = ls.get('ett_cl_authors', {});

  /* ---------- GitHub ---------- */
  async function gh(url) {
    const r = await fetch('https://api.github.com/' + url, { headers: { Accept: 'application/vnd.github+json' } });
    if (r.status === 403 || r.status === 429) throw new Error('GitHub-ийн цагийн хязгаарт хүрлээ. Хэдэн минутын дараа «Шинэчлэх» дарна уу.');
    if (!r.ok) throw new Error('GitHub: ' + r.status);
    return r.json();
  }
  async function loadPage() {
    if (LOADING || !MORE) return; LOADING = true; $('moreBtn').disabled = true;
    try {
      const n = PAGE + 1, key = 'ett_cl_p' + n;
      let d = ss.get(key);
      if (!d || Date.now() - d.t > 10 * 60e3) { d = { t: Date.now(), rows: (await gh('repos/' + REPO + '/commits?per_page=100&page=' + n)).map(slim) }; ss.set(key, d); }
      PAGE = n; MORE = d.rows.length === 100;
      COMMITS = COMMITS.concat(d.rows.map(enrich));
      render();
    } catch (e) { $('list').innerHTML = '<p class="muted">' + esc(e.message || e) + '</p>'; }
    LOADING = false; $('moreBtn').disabled = false; $('moreBtn').hidden = !MORE;
  }
  const slim = (c) => ({ sha: c.sha, m: (c.commit && c.commit.message) || '', d: c.commit && c.commit.committer && c.commit.committer.date, cn: c.commit && c.commit.committer && c.commit.committer.name, an: c.commit && c.commit.author && c.commit.author.name, url: c.html_url });

  /* ---------- тайлбарлах ---------- */
  function enrich(c) {
    const lines = c.m.split('\n'), subj = lines[0];
    const sess = (c.m.match(/Claude-Session:\s*\S*?([A-Za-z0-9]{12})\s*$/m) || [])[1] || '';
    const by = lines.map((x) => x.trim()).find((x) => /^(хийсэн|өөрчилсөн|by)\s*:/i.test(x));
    let who = 'un', whoSrc = '';
    if (by) { const v = by.replace(/^[^:]+:\s*/, '').toLowerCase(); who = /egg|эгги|эрхэм/.test(v) ? 'eg' : /эрдэн|erden/.test(v) ? 'er' : 'un'; whoSrc = 'commit-ын «Хийсэн» мөр'; }
    if (who === 'un' && sess && AUTHORS[sess]) { who = AUTHORS[sess]; whoSrc = 'Claude-ын ажлын дугаар'; }
    if (who === 'un' && sess && LOCAL_AUTH[sess]) { who = LOCAL_AUTH[sess]; whoSrc = 'админ оноосон (энэ хөтөч)'; }
    // 2026-12-19: тодорхойгүй өөрчлөлтийг Eggy гэж үзнэ (хэрэглэгчийн шийдвэр). «Хийсэн:» мөр, AUTHORS давуу.
    if (who === 'un') { who = 'eg'; whoSrc = 'тодорхойгүй — Eggy гэж үзсэн'; }
    const via = sess ? 'Claude (ажлын дугаар …' + sess.slice(-6) + ')' : c.cn === 'GitHub' ? 'GitHub вэб хуудсаар гараар' : 'Git (компьютероос)';
    const N = window.ETT && ETT.news;
    const byId = new Map((window.ETT_TOOLS || []).map((x) => [x.id, x]));
    let tool = N ? N.tool(subj, byId) : null, href = '', tname = '';
    if (tool && tool.path) { href = '../' + tool.path; tname = (tool.mn && tool.mn.name) || tool.id; }
    else if (tool) { href = '../'; tname = tool.mn.name; }
    else if (/^main site/i.test(subj)) { href = '../../'; tname = 'RegaPro үндсэн сайт'; }
    else if (/^(lab tools|lab report|qc checker|labtool|load.?speed)/i.test(subj)) { href = '../../labtool/'; tname = 'Лабын хэрэгслүүд'; }
    else if (/^delete\s+(\S+)/i.test(subj)) { const p = subj.replace(/^delete\s+/i, ''); tname = 'Файл устгасан'; href = ''; c.delPath = p; }
    else { tname = 'Бусад'; }
    const kind = /^delete\s/i.test(subj) ? 'imp' : N ? N.kind(subj) : 'imp';
    const note = lines.map((x) => x.trim()).find((x) => /^мэдээ\s*:/i.test(x));
    let text;
    if (note) text = note.replace(/^[^:]+:\s*/, '');
    else if (c.delPath) text = 'Хуучин файл устгасан: ' + c.delPath;
    else { const tp = N ? N.topics(subj.replace(/^[^:]*:/, '')) : []; text = KIND[kind][2] + (tp.length ? ': ' + tp.slice(0, 3).join(', ') : ''); }
    const date = c.d ? ubParts(c.d) : { day: '', time: '' };
    return Object.assign({}, c, { subj, sess, who, whoSrc, via, href, tname, toolId: tool ? tool.id : tname, kind, text, day: date.day, time: date.time,
      hay: (subj + ' ' + text + ' ' + tname + ' ' + c.m).toLowerCase() });
  }
  function ubParts(iso) {
    const d = new Date(new Date(iso).getTime() + 8 * 3600e3), s = d.toISOString();
    return { day: s.slice(0, 10), time: s.slice(11, 16), wd: WD[d.getUTCDay()] };
  }
  function dayLabel(day) {
    const d = new Date(day + 'T00:00:00Z');
    return (+day.slice(5, 7)) + '-р сарын ' + (+day.slice(8, 10)) + ', ' + WD[d.getUTCDay()];
  }

  /* ---------- зурах ---------- */
  const av = (w, sm) => '<span class="av ' + PEOPLE[w].cls + (sm ? ' sm' : '') + '" aria-hidden="true">' + PEOPLE[w].ini + '</span>';
  function filtered() {
    const q = F.q.trim().toLowerCase();
    return COMMITS.filter((c) => (!F.who || c.who === F.who) && (!F.tool || c.toolId === F.tool) && (!F.kind || c.kind === F.kind) && (!q || c.hay.includes(q) || (DETAIL.get(c.sha) || { files: '' }).files.includes(q)));
  }
  function renderKpi() {
    const since = new Date(Date.now() - 30 * 86400e3).toISOString().slice(0, 10);
    const R = COMMITS.filter((c) => c.day >= since);
    const n = (w) => R.filter((c) => c.who === w).length;
    const last = COMMITS[0];
    const oldest = COMMITS.length ? COMMITS[COMMITS.length - 1].day : '';
    $('kp').innerHTML =
      '<div class="k"><p>Ачаалсан өөрчлөлт</p><b>' + COMMITS.length + '</b><small>' + (oldest ? oldest.slice(5).replace('-', '.') + '-аас хойш' : '') + '</small></div>' +
      ['eg', 'er', 'un'].filter((w) => w !== 'un' || n('un')).map((w) => '<div class="k"><p>' + av(w, true) + ' ' + esc(PEOPLE[w].name) + '</p><b>' + n(w) + '</b><small>сүүлийн 30 хоногт</small></div>').join('') +
      '<div class="k"><p>Сүүлд шинэчилсэн</p><b style="font-size:17px">' + (last ? esc(last.day.slice(5).replace('-', '.') + ' ' + last.time) : '–') + '</b><small>' + (last ? esc(PEOPLE[last.who].name) : '') + '</small></div>';
  }
  function renderFilters() {
    const cnt = (w) => COMMITS.filter((c) => !w || c.who === w).length;
    $('pChips').innerHTML = [['', 'Бүгд'], ['eg', 'Eggy'], ['er', 'Эрдэнэ'], ['un', 'Тодорхойгүй']].filter(([w]) => w !== 'un' || cnt('un')).map(([w, l]) =>
      '<button type="button" class="chip" data-who="' + w + '" aria-pressed="' + (F.who === w) + '">' + (w ? av(w, true) : '') + esc(l) + ' <span style="opacity:.7">' + cnt(w) + '</span></button>').join(' ');
    $('pChips').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { F.who = b.dataset.who; render(); }));
    const tools = new Map(); COMMITS.forEach((c) => tools.set(c.toolId, c.tname));
    const cur = F.tool;
    $('fTool').innerHTML = '<option value="">Хэрэгсэл: бүгд</option>' + [...tools].sort((a, b) => a[1].localeCompare(b[1])).map(([id, nm]) => '<option value="' + esc(id) + '"' + (id === cur ? ' selected' : '') + '>' + esc(nm) + '</option>').join('');
  }
  function render() {
    renderKpi(); renderFilters();
    const rows = filtered();
    if (!rows.length) { $('list').innerHTML = '<p class="muted">Шүүлтэд тохирох өөрчлөлт алга.</p>'; return; }
    let html = '', day = '';
    rows.forEach((c) => {
      if (c.day !== day) { day = c.day; const k = rows.filter((x) => x.day === day).length; html += '<div class="day">' + esc(dayLabel(day)) + ' <span>· ' + k + ' өөрчлөлт</span></div>'; }
      const K = KIND[c.kind];
      html += '<div class="row" data-sha="' + c.sha + '"><div class="rh" role="button" tabindex="0" aria-expanded="false">' + av(c.who) +
        '<div class="tx">' + (c.href ? '<a class="tool" href="' + esc(c.href) + '" title="Энэ хуудас руу очих">' + esc(c.tname) + ' ↗</a>' : '<b>' + esc(c.tname) + '</b>') +
        '<span class="pill ' + K[1] + '">' + K[0] + '</span><p>' + esc(c.text) + '</p><div class="orig" title="' + esc(c.subj) + '">' + esc(c.subj) + '</div></div>' +
        '<div class="meta">' + esc(c.time) + '<small>' + esc(PEOPLE[c.who].name) + '</small></div><span class="car" aria-hidden="true">▶</span></div>' +
        '<div class="det"></div></div>';
    });
    $('list').innerHTML = html;
    $('list').querySelectorAll('.row').forEach((r) => {
      const h = r.querySelector('.rh');
      const tog = (e) => { if (e.target.closest('a')) return; const o = !r.classList.contains('open'); r.classList.toggle('open', o); h.setAttribute('aria-expanded', String(o)); if (o) detail(r); };
      h.addEventListener('click', tog);
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(e); } });
    });
  }
  async function detail(r) {
    const c = COMMITS.find((x) => x.sha === r.dataset.sha), box = r.querySelector('.det');
    const base = '<dl>' +
      '<dt>Хэн</dt><dd>' + esc(PEOPLE[c.who].name) + (c.whoSrc ? ' <span class="muted">(' + esc(c.whoSrc) + ')</span>' : '') +
        ((c.who === 'un' || /^тодорхойгүй/.test(c.whoSrc)) && c.sess ? ' <span class="assign">Оноох: <button type="button" data-w="eg">Eggy</button><button type="button" data-w="er">Эрдэнэ</button></span>' : '') + '</dd>' +
      '<dt>Хэзээ</dt><dd>' + esc(c.day + ' ' + c.time) + ' (Улаанбаатарын цаг)</dd>' +
      '<dt>Ямар аргаар</dt><dd>' + esc(c.via) + '</dd>' +
      '<dt>Хуудас</dt><dd>' + (c.href ? '<a href="' + esc(c.href) + '">' + esc(c.tname) + '</a>' : esc(c.tname)) + '</dd>' +
      '<dt>Анхны тайлбар</dt><dd>' + esc(c.m.split('\n').filter((x) => !/^(co-authored-by|claude-session)/i.test(x.trim())).join(' ').trim()) + '</dd>' +
      '<dt>Код</dt><dd style="font-family:ui-monospace,Consolas,monospace">' + esc(c.sha.slice(0, 10)) + '</dd>' +
      '</dl>';
    const files = DETAIL.get(c.sha);
    const fhtml = (f) => '<div><b>Өөрчлөгдсөн файл (' + f.list.length + ')</b><ul>' + f.list.map((x) => '<li>' + esc(x.n) + ' <span class="add">+' + x.a + '</span> <span class="del">−' + x.d + '</span></li>').join('') + '</ul></div>';
    const acts = '<div class="acts">' + (c.href ? '<a class="btn" href="' + esc(c.href) + '">Хуудас руу очих</a>' : '') + '<a class="btn" href="' + esc(c.url) + '" target="_blank" rel="noopener">GitHub дээр харах ↗</a></div>';
    box.innerHTML = base + (files ? fhtml(files) : '<p class="muted">Өөрчлөгдсөн файлуудыг уншиж байна…</p>') + acts;
    wireAssign(box, c);
    if (!files) {
      try {
        const d = await gh('repos/' + REPO + '/commits/' + c.sha);
        const list = (d.files || []).map((x) => ({ n: x.filename, a: x.additions, d: x.deletions }));
        const f = { list, files: list.map((x) => x.n.toLowerCase()).join(' ') };
        DETAIL.set(c.sha, f);
        if (c.tname === 'Бусад') { const t = toolFromFiles(list); if (t) { c.tname = t.name; c.href = t.href; } }
        box.innerHTML = base + fhtml(f) + acts; wireAssign(box, c);
      } catch (e) { box.querySelector('p.muted') && (box.querySelector('p.muted').textContent = String(e.message || e)); }
    }
  }
  function toolFromFiles(list) {
    const m = list.map((x) => x.n.match(/^ett\/([^/]+)\//)).find(Boolean);
    if (!m) return null;
    const t = (window.ETT_TOOLS || []).find((x) => x.path === m[1] + '/');
    return t ? { name: t.mn.name, href: '../' + t.path } : null;
  }
  function wireAssign(box, c) {
    box.querySelectorAll('.assign button').forEach((b) => b.addEventListener('click', () => {
      LOCAL_AUTH[c.sess] = b.dataset.w; ls.set('ett_cl_authors', LOCAL_AUTH);
      COMMITS = COMMITS.map((x) => (x.sess === c.sess ? enrich(x) : x)); render();
    }));
  }

  /* ---------- суурь ---------- */
  function showError(s) { const b = $('errbox'); b.textContent = s; b.style.display = 'block'; $('loading').style.display = 'none'; }
  function denied() {
    $('loading').style.display = 'none'; $('signin').style.display = 'none';
    const b = $('errbox'); b.textContent = 'Энэ хуудас зөвхөн админд зориулагдсан.'; b.style.display = 'block';
  }
  function start() {
    $('loading').style.display = 'none'; $('signin').style.display = 'none'; $('cl').hidden = false;
    $('note').innerHTML = 'Өөрчлөлтүүдийг сайтын GitHub repo-оос шууд уншина. Та, Eggy хоёр нэг GitHub нэрээр (bmerdene81) оруулдаг тул хэн хийснийг Claude-ын ажлын дугаар эсвэл commit-ын «Хийсэн: Eggy / Эрдэнэ» мөрөөр тодорхойлно. «Тодорхойгүй» өөрчлөлтийг дэлгэрэнгүй дотроос «Оноох» товчоор хүнд онооно (энэ хөтөчид хадгалагдана). GitHub нь өөрчлөлт оруулсан хүний IP хаяг, хөтчийн мэдээллийг нийтэд өгдөггүй тул энд харуулах боломжгүй.';
    $('fTool').addEventListener('change', (e) => { F.tool = e.target.value; render(); });
    $('fKind').addEventListener('change', (e) => { F.kind = e.target.value; render(); });
    let tq; $('fQ').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { F.q = e.target.value; render(); }, 200); });
    $('moreBtn').addEventListener('click', loadPage);
    $('reload').addEventListener('click', () => { for (let i = 1; i <= PAGE; i++) { try { sessionStorage.removeItem('ett_cl_p' + i); } catch (e) {} } COMMITS = []; PAGE = 0; MORE = true; loadPage().then(loadPage); });
    loadPage().then(loadPage).then(loadPage);
  }
  function boot() {
    if (window.CHANGELOG_FIXTURE) { start(); return; }
    if (typeof window.require !== 'function') { showError('Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.'); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/portal/Portal'], (OAuthInfo, esriId, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      let started = false;
      const go = () => {
        if (started) return; started = true;
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          const u = (p.user && (p.user.fullName || p.user.username)) || '', ub = $('userBtn');
          if (u) { ub.hidden = false; ub.textContent = u + ' · Гарах'; ub.onclick = () => { esriId.destroyCredentials(); location.reload(); }; }
          const admin = !!(p.user && p.user.role === 'org_admin');
          try { sessionStorage.setItem('ett_admin', admin ? '1' : '0'); } catch (e) { /* хаалттай */ }
          if (admin) start(); else denied();
        }).catch(() => denied());
      };
      esriId.checkSignInStatus(sharing).then(go).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(go).catch((e) => showError(String((e && e.message) || e)));
      });
    }, () => showError('Шаардлагатай сан ачаалагдсангүй.'));
  }
  window.CHANGELOG = { boot };
})();
