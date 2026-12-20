/* =====================================================================
   RegaPro · ЭТТ · Хэрэглээний мэдээлэл (зөвхөн админ)
   ETT_usage хүснэгтээс: хэн (ArcGIS нэр), аль төхөөрөмж (хөтөч бүрийн санамсаргүй ID), хэзээ,
   сайтын аль хэсэг/таб, хэр удаан, тайлан татсан эсэх. IP, хөтөч, үйлдлийн системийг цуглуулдаггүй.
   Админ хуудсыг нээх бүрт 90 хоногоос хуучин бичлэгийг устгана (төхөөрөмжийн нэрийг үлдээнэ).
   ===================================================================== */
(function () {
  'use strict';
  const CONFIG = { portalUrl: 'https://indi2435f4406830.maps.arcgis.com', appId: 'nZpUBgxKIR0dSIDO' };
  const URL0 = 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/ETT_usage/FeatureServer/0';
  const KEEP_DAYS = 90;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtI = (n) => Math.round(n || 0).toLocaleString('en-US');
  const ub = (ms) => { const d = new Date(ms + 8 * 3600e3).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; };
  const fdur = (s) => { s = Math.round(s || 0); if (s < 60) return s + ' сек'; const m = Math.round(s / 60); if (m < 60) return m + ' мин'; return Math.floor(m / 60) + ' цаг ' + (m % 60) + ' мин'; };
  let API = null, ROWS = [], NAMES = new Map(), ME = '';
  const F = { days: 7, user: '', dev: '', tool: '' };

  /* ---------- өгөгдөл ---------- */
  async function queryAll(where) {
    const out = []; let off = 0;
    for (let i = 0; i < 50; i++) {
      const d = await API(URL0 + '/query', { where, outFields: '*', orderByFields: 'ts DESC', resultOffset: off, resultRecordCount: 2000 });
      if (d.error) throw new Error(d.error.message || 'query');
      const f = (d.features || []).map((x) => x.attributes); out.push(...f);
      if (!d.exceededTransferLimit && f.length < 2000) break; off += f.length;
    }
    return out;
  }
  const sqlDate = (ms) => { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return "timestamp '" + d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ":00'"; };
  async function purge() {
    const cut = Date.now() - KEEP_DAYS * 86400e3;
    try { await API(URL0 + '/deleteFeatures', { where: "ts < " + sqlDate(cut) + " AND (kind IS NULL OR kind <> 'devname')" }, 'post'); } catch (e) { /* дараа дахин */ }
  }
  async function load() {
    $('kp').innerHTML = '<p class="muted">Уншиж байна…</p>';
    const since = Date.now() - KEEP_DAYS * 86400e3;
    const [rows, names] = await Promise.all([
      queryAll("kind <> 'devname' AND ts >= " + sqlDate(since)).catch(() => queryAll("kind <> 'devname'")),
      queryAll("kind = 'devname'")
    ]);
    ROWS = rows.filter((r) => r.ts).map((r) => Object.assign(r, ub(r.ts), { who: r.Creator || '?' }));
    NAMES = new Map(); names.sort((a, b) => (a.ts || 0) - (b.ts || 0)).forEach((n) => { if (n.dev_id) NAMES.set(n.dev_id, n.label || ''); });
    render();
  }

  /* ---------- зурах ---------- */
  const TOOL = () => new Map((window.ETT_TOOLS || []).map((t) => [t.id, t]));
  const tName = (id) => { const t = TOOL().get(id); return id === 'hub' ? 'Нүүр хуудас' : t ? t.mn.name : (id || '—'); };
  const tHref = (id) => { const t = TOOL().get(id); return id === 'hub' ? '../' : t ? '../' + t.path : ''; };
  // Төхөөрөмж бүрт тогтмол өнгө: анх бүртгэгдсэн дарааллаар 10 өнгөнөөс (дараа нь давтагдана)
  let DCOL = new Map();
  function buildColors() {
    const first = new Map(); ROWS.forEach((r) => { if (r.dev_id && (!first.has(r.dev_id) || r.ts < first.get(r.dev_id))) first.set(r.dev_id, r.ts); });
    NAMES.forEach((v, k) => { if (!first.has(k)) first.set(k, Infinity); });
    DCOL = new Map([...first].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([d], i) => [d, i % 10]));
  }
  // Төхөөрөмж бүрийн сүүлийн хөтөч / систем / төрөл
  let DINFO = new Map();
  function buildInfo() { DINFO = new Map(); ROWS.slice().sort((a, b) => a.ts - b.ts).forEach((r) => { if (r.dev_id && (r.browser || r.os || r.dev_type)) DINFO.set(r.dev_id, { b: r.browser || '', o: r.os || '', t: r.dev_type || '' }); }); }
  const devInfo = (d) => { const i = DINFO.get(d); return i ? [i.t, i.o, i.b].filter(Boolean).join(' · ') : ''; };
  const dc = (d) => 'dc' + (DCOL.has(d) ? DCOL.get(d) : 0);
  const devBadge = (d, full) => '<span class="dv mono ' + dc(d) + '" title="' + esc((NAMES.get(d) ? NAMES.get(d) + ' · ' : '') + d + (devInfo(d) ? ' · ' + devInfo(d) : '')) + '">' + esc(full ? String(d || '?') : String(d || '?').slice(0, 4)) + '</span>';
  const devLbl = (d) => (NAMES.get(d) ? esc(NAMES.get(d)) + ' ' : '') + devBadge(d);
  const pname = (u) => { const r = ROWS.find((x) => x.who === u && x.full_name); return r ? r.full_name : u; };
  function filtered() {
    const cut = Date.now() - F.days * 86400e3;
    return ROWS.filter((r) => r.ts >= cut && (!F.user || r.who === F.user) && (!F.dev || r.dev_id === F.dev) && (!F.tool || r.tool === F.tool));
  }
  function renderFilters() {
    $('pChips').innerHTML = [[1, 'Өнөөдөр'], [7, '7 хоног'], [30, '30 хоног'], [90, '90 хоног']].map(([d, l]) => '<button type="button" class="chip" data-d="' + d + '" aria-pressed="' + (F.days === d) + '">' + l + '</button>').join(' ');
    $('pChips').querySelectorAll('button').forEach((b) => b.onclick = () => { F.days = +b.dataset.d; render(); });
    const opt = (sel, all, list, cur) => { sel.innerHTML = '<option value="">' + all + '</option>' + list.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>').join(''); };
    const users = [...new Set(ROWS.map((r) => r.who))].sort().map((u) => [u, pname(u) + (pname(u) !== u ? ' (' + u + ')' : '')]);
    const devs = [...new Set(ROWS.map((r) => r.dev_id))].filter(Boolean).sort().map((d) => [d, (NAMES.get(d) ? NAMES.get(d) + ' · ' : '') + d.slice(0, 4)]);
    const tools = [...new Set(ROWS.map((r) => r.tool))].filter(Boolean).map((t) => [t, tName(t)]).sort((a, b) => a[1].localeCompare(b[1]));
    opt($('fUser'), 'Хэрэглэгч: бүгд', users, F.user); opt($('fDev'), 'Төхөөрөмж: бүгд', devs, F.dev); opt($('fTool'), 'Хэрэгсэл: бүгд', tools, F.tool);
  }
  function render() {
    buildColors(); buildInfo();
    renderFilters();
    const R = filtered(), V = R.filter((r) => r.kind === 'view'), E = R.filter((r) => r.kind === 'export');
    const users = new Set(R.map((r) => r.who)), devs = new Set(R.map((r) => r.dev_id)), sess = new Set(R.map((r) => r.sess));
    const tot = V.reduce((s, r) => s + (r.dur_s || 0), 0);
    $('kp').innerHTML = [
      ['Идэвхтэй хэрэглэгч', fmtI(users.size), 'ArcGIS нэвтрэх нэр'],
      ['Төхөөрөмж', fmtI(devs.size), (() => { const c = {}; [...devs].forEach((d) => { const t = (DINFO.get(d) || {}).t || 'Тодорхойгүй'; c[t] = (c[t] || 0) + 1; }); return Object.entries(c).map(([k, v]) => k + ' ' + v).join(' · ') || 'өөр өөр хөтөч'; })()],
      ['Нэвтрэлт (сесс)', fmtI(sess.size), fmtI(V.length) + ' хуудас үзсэн'],
      ['Нийт хугацаа', fdur(tot), V.length ? 'дунджаар ' + fdur(tot / Math.max(1, sess.size)) + ' / сесс' : ''],
      ['Тайлан татсан', fmtI(E.length), 'PDF, Excel, Word …']
    ].map(([a, b, c]) => '<div class="k"><p>' + a + '</p><b>' + b + '</b><small>' + esc(c) + '</small></div>').join('');
    renderDaily(V); renderTop(V); renderUsers(R); renderDevs(R); renderLog(R);
  }
  function renderDaily(V) {
    const days = []; for (let i = Math.min(F.days, 90) - 1; i >= 0; i--) days.push(ub(Date.now() - i * 86400e3).day);
    const cnt = new Map(days.map((d) => [d, 0])); V.forEach((r) => cnt.has(r.day) && cnt.set(r.day, cnt.get(r.day) + 1));
    const W = 640, H = 170, m = { l: 34, r: 8, t: 10, b: 24 }, max = Math.max(1, ...cnt.values());
    const bw = (W - m.l - m.r) / days.length;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Өдөр бүрийн хуудас үзсэн тоо">';
    [0, 0.5, 1].forEach((f) => { const y = m.t + (H - m.t - m.b) * (1 - f); s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y + '" y2="' + y + '" stroke="#eef1f4"/><text x="' + (m.l - 6) + '" y="' + (y + 4) + '" font-size="10.5" text-anchor="end" fill="#6b7680">' + Math.round(max * f) + '</text>'; });
    days.forEach((d, i) => {
      const v = cnt.get(d), h = (H - m.t - m.b) * v / max, x = m.l + i * bw;
      s += '<rect x="' + (x + 1) + '" y="' + (H - m.b - h) + '" width="' + Math.max(1, bw - 2) + '" height="' + h + '" rx="2" fill="#378ADD"><title>' + d + ': ' + v + '</title></rect>';
      if (days.length <= 14 || i % Math.ceil(days.length / 10) === 0) s += '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" font-size="10.5" text-anchor="middle" fill="#6b7680">' + d.slice(5).replace('-', '.') + '</text>';
    });
    $('daily').innerHTML = s + '</svg>';
  }
  function renderTop(V) {
    const m = new Map(); V.forEach((r) => m.set(r.tool, (m.get(r.tool) || 0) + 1));
    const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, 10), max = top.length ? top[0][1] : 1;
    $('topTools').innerHTML = top.length ? top.map(([t, n]) => '<div class="hb"><span class="nm">' + esc(tName(t)) + '</span><span class="tr"><i style="width:' + Math.round(100 * n / max) + '%"></i></span><span class="n">' + n + '</span></div>').join('') : '<p class="muted">Энэ хугацаанд бүртгэл алга.</p>';
  }
  function renderUsers(R) {
    const g = new Map();
    R.forEach((r) => { if (!g.has(r.who)) g.set(r.who, { u: r.who, last: 0, v: 0, days: new Set(), devs: new Set(), dur: 0, ex: 0, tools: new Map() }); const x = g.get(r.who);
      x.last = Math.max(x.last, r.ts); x.days.add(r.day); x.devs.add(r.dev_id); if (r.kind === 'view') { x.v++; x.dur += r.dur_s || 0; x.tools.set(r.tool, (x.tools.get(r.tool) || 0) + 1); } if (r.kind === 'export') x.ex++; });
    const rows = [...g.values()].sort((a, b) => b.last - a.last);
    $('tUsers').innerHTML = '<thead><tr><th>Хэрэглэгч</th><th>Нэвтрэх нэр</th><th>Сүүлд</th><th class="num">Хуудас</th><th class="num">Өдөр</th><th>Төхөөрөмж</th><th class="num">Нийт хугацаа</th><th class="num">Тайлан</th><th>Их ашигласан</th></tr></thead><tbody>' +
      (rows.length ? rows.map((x) => { const l = ub(x.last), top = [...x.tools].sort((a, b) => b[1] - a[1])[0];
        return '<tr class="click' + (F.user === x.u ? ' sel' : '') + '" data-u="' + esc(x.u) + '"><td><b>' + esc(pname(x.u)) + '</b></td><td class="mono">' + esc(x.u) + '</td><td>' + l.day.slice(5).replace('-', '.') + ' ' + l.time + '</td><td class="num">' + x.v + '</td><td class="num">' + x.days.size + '</td><td><span class="dchips">' + [...x.devs].filter(Boolean).map((d) => devBadge(d)).join('') + '</span></td><td class="num">' + fdur(x.dur) + '</td><td class="num">' + x.ex + '</td><td>' + (top ? esc(tName(top[0])) : '') + '</td></tr>'; }).join('')
        : '<tr><td colspan="9" class="muted">Бүртгэл алга.</td></tr>') + '</tbody>';
    $('tUsers').querySelectorAll('tr.click').forEach((tr) => tr.onclick = () => { F.user = F.user === tr.dataset.u ? '' : tr.dataset.u; render(); });
  }
  function renderDevs(R) {
    const g = new Map();
    R.forEach((r) => { if (!r.dev_id) return; if (!g.has(r.dev_id)) g.set(r.dev_id, { d: r.dev_id, last: 0, first: Infinity, v: 0, users: new Set(), dur: 0 }); const x = g.get(r.dev_id);
      x.last = Math.max(x.last, r.ts); x.first = Math.min(x.first, r.ts); x.users.add(r.who); if (r.kind === 'view') { x.v++; x.dur += r.dur_s || 0; } });
    const rows = [...g.values()].sort((a, b) => b.last - a.last);
    $('tDevs').innerHTML = '<thead><tr><th>Төхөөрөмж</th><th>ID</th><th>Төрөл</th><th>Систем</th><th>Хөтөч</th><th>Хэрэглэгч</th><th>Анх</th><th>Сүүлд</th><th class="num">Хуудас</th><th class="num">Нийт хугацаа</th></tr></thead><tbody>' +
      (rows.length ? rows.map((x) => { const l = ub(x.last), f = ub(x.first);
        return '<tr class="click' + (F.dev === x.d ? ' sel' : '') + '" data-d="' + esc(x.d) + '"><td><span class="ddot ' + dc(x.d) + '"></span>' + (NAMES.get(x.d) ? '<b>' + esc(NAMES.get(x.d)) + '</b>' : '<span class="muted">нэргүй</span>') + '<button type="button" class="nmbtn" data-nm="' + esc(x.d) + '">Нэр өгөх</button></td><td>' + devBadge(x.d, true) + '</td><td>' + esc((DINFO.get(x.d) || {}).t || '—') + '</td><td>' + esc((DINFO.get(x.d) || {}).o || '—') + '</td><td>' + esc((DINFO.get(x.d) || {}).b || '—') + '</td><td>' + [...x.users].map((u) => esc(pname(u))).join(', ') + '</td><td>' + f.day.slice(5).replace('-', '.') + '</td><td>' + l.day.slice(5).replace('-', '.') + ' ' + l.time + '</td><td class="num">' + x.v + '</td><td class="num">' + fdur(x.dur) + '</td></tr>'; }).join('')
        : '<tr><td colspan="10" class="muted">Бүртгэл алга.</td></tr>') + '</tbody>';
    $('tDevs').querySelectorAll('tr.click').forEach((tr) => tr.onclick = (e) => { if (e.target.closest('.nmbtn')) return; F.dev = F.dev === tr.dataset.d ? '' : tr.dataset.d; render(); });
    $('tDevs').querySelectorAll('.nmbtn').forEach((b) => b.onclick = () => {
      const d = b.dataset.nm, td = b.parentElement;
      td.innerHTML = '<input type="text" maxlength="200" style="min-height:28px;border:1px solid #cfd8e0;border-radius:6px;padding:2px 6px;font-size:12.5px;width:180px" placeholder="Лабын компьютер, Батаагийн утас…"> <button type="button" class="nmbtn">Хадгалах</button>';
      const inp = td.querySelector('input'), sv = td.querySelector('button'); inp.value = NAMES.get(d) || ''; inp.focus();
      inp.onclick = (e) => e.stopPropagation();
      const save = async (e) => { if (e) e.stopPropagation(); const v = inp.value.trim().slice(0, 200);
        try { await API(URL0 + '/addFeatures', { features: JSON.stringify([{ attributes: { kind: 'devname', dev_id: d, label: v, ts: Date.now() } }]) }, 'post'); NAMES.set(d, v); render(); }
        catch (err) { alertBox('Нэр хадгалагдсангүй: ' + (err.message || err)); } };
      sv.onclick = save; inp.onkeydown = (e) => { if (e.key === 'Enter') save(e); if (e.key === 'Escape') render(); };
    });
  }
  function renderLog(R) {
    const rows = R.slice().sort((a, b) => b.ts - a.ts), show = rows.slice(0, 500);
    $('logSub').textContent = rows.length > 500 ? 'сүүлийн 500 (нийт ' + fmtI(rows.length) + ')' : fmtI(rows.length) + ' бичлэг';
    $('tLog').innerHTML = '<thead><tr><th>Цаг</th><th>Хэрэглэгч</th><th>Төхөөрөмж</th><th>Төрөл · систем · хөтөч</th><th>Үйлдэл</th><th>Хэсэг</th><th>Таб / тайлбар</th><th class="num">Хугацаа</th></tr></thead><tbody>' +
      (show.length ? show.map((r) => { const h = tHref(r.tool);
        return '<tr><td>' + r.day.slice(5).replace('-', '.') + ' ' + r.time + '</td><td>' + esc(pname(r.who)) + '</td><td>' + devLbl(r.dev_id) + '</td><td class="muted" style="font-size:12px">' + esc([r.dev_type, r.os, r.browser].filter(Boolean).join(' · ') || devInfo(r.dev_id) || '—') + '</td><td><span class="kd ' + (r.kind === 'export' ? 'export">Тайлан татсан' : 'view">Үзсэн') + '</span></td><td>' + (h ? '<a href="' + esc(h) + '">' + esc(tName(r.tool)) + '</a>' : esc(tName(r.tool))) + '</td><td>' + esc(r.kind === 'export' ? r.label : r.tab) + '</td><td class="num">' + (r.kind === 'view' && r.dur_s ? fdur(r.dur_s) : '') + '</td></tr>'; }).join('')
        : '<tr><td colspan="8" class="muted">Энэ хугацаанд бүртгэл алга.</td></tr>') + '</tbody>';
  }
  function alertBox(s) { const b = $('errbox'); b.textContent = s; b.style.display = 'block'; setTimeout(() => { b.style.display = 'none'; }, 6000); }

  /* ---------- суурь ---------- */
  function showError(s) { const b = $('errbox'); b.textContent = s; b.style.display = 'block'; $('loading').style.display = 'none'; }
  function denied() { $('loading').style.display = 'none'; $('signin').style.display = 'none'; const b = $('errbox'); b.textContent = 'Энэ хуудас зөвхөн админд зориулагдсан.'; b.style.display = 'block'; }
  async function start() {
    $('loading').style.display = 'none'; $('signin').style.display = 'none'; $('us').hidden = false;
    $('note').textContent = 'Хэрэглэгч сайтын хуудас, таб нээх бүрт нэг мөр бичигдэнэ: хэн (ArcGIS нэвтрэх нэр), аль төхөөрөмж (хөтөч бүрт өөрийн санамсаргүй ID — нэг эрхээр олон хүн орсон ч төхөөрөмжөөр ялгарна), хэзээ, аль хэсэг, хэр удаан, тайлан татсан эсэх. Мөн хөтөч (Chrome, Edge …), систем (Windows, Android, iOS …), компьютер / утас / таблет эсэхийг бүртгэнэ. IP хаяг, утасны нарийн загварыг бүртгэдэггүй. Нэг компьютер дээрх өөр хөтөч, хөтчийн өгөгдөл цэвэрлэсэн эсвэл нууц цонх шинэ ID авна. ' + KEEP_DAYS + ' хоногоос хуучин бичлэг автоматаар устна.';
    ['fUser', 'fDev', 'fTool'].forEach((id) => $(id).addEventListener('change', (e) => { F[{ fUser: 'user', fDev: 'dev', fTool: 'tool' }[id]] = e.target.value; render(); }));
    $('clr').onclick = () => { F.user = F.dev = F.tool = ''; render(); };
    $('reload').onclick = () => load().catch((e) => showError(String(e.message || e)));
    if (window.USAGE_FIXTURE) { ROWS = window.USAGE_FIXTURE.rows.map((r) => Object.assign(r, ub(r.ts), { who: r.Creator })); NAMES = new Map(window.USAGE_FIXTURE.names || []); render(); return; }
    await purge();
    load().catch((e) => showError('Бүртгэл уншигдсангүй: ' + (e.message || e)));
  }
  function boot() {
    if (window.USAGE_FIXTURE) { start(); return; }
    if (typeof window.require !== 'function') { showError('Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.'); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = (url, q, method) => esriRequest(url, { query: Object.assign({ f: 'json' }, q || {}), method: method || 'auto', responseType: 'json' }).then((r) => r.data);
      let started = false;
      const go = () => {
        if (started) return; started = true;
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          const u = (p.user && (p.user.fullName || p.user.username)) || '', ubn = $('userBtn'); ME = (p.user && p.user.username) || '';
          if (u) { ubn.hidden = false; ubn.textContent = u + ' · Гарах'; ubn.onclick = () => { esriId.destroyCredentials(); location.reload(); }; }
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
  window.USAGE = { boot };
})();
