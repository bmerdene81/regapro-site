/* =====================================================================
   RegaPro · ЭТТ · Асуулт, хүсэлт илгээх
   Мөр бүр «ETT_Feedback» хүснэгтийн нэг бичлэг (төрөл, хэрэгсэл, гарчиг, дэлгэрэнгүй, төлөв, хариу);
   дэлгэцийн зураг нь мөрийн хавсралт. Хүснэгт нь эзэмшлийн хяналттай: хэрэглэгч зөвхөн өөрийн
   илгээснийг хардаг, админ (эзэмшигч) бүгдийг харж, төлөв ба хариуг засна.
   2026-12-15: хэрэглэгч өөрийн илгээснийг «Засах» (хэрэгсэл, гарчиг, дэлгэрэнгүй; төрөл ба дугаар өөрчлөгдөхгүй).
   Хүснэгтийн эзэмшигч (item owner) бүх мөрийг засаж, «Устгах» боломжтой — бусад хэн ч устгахгүй.
   ===================================================================== */
(function () {
  'use strict';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    tbl: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/ETT_Feedback/FeatureServer/0',
    item: '454d02a13e554ad686f9cdbf9f2bb4df'   // хүснэгтийн item — эзэмшигчийг (устгах эрхтэй) эндээс уншина
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dr_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dr_' + k, JSON.stringify(v)); } catch (e) { /* хаалттай */ } }
  };
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  const I18N = {
    mn: {
      crumb: 'ЭТТ Далд Уурхайн Геотехникийн Судалгаа', title: 'Асуулт, хүсэлт илгээх', sub: 'Сайтын талаар асуулт, санал, алдааны мэдэгдэл', loading: 'Ачаалж байна…',
      newH: 'Шинэ асуулт, хүсэлт', newHint: 'Асуулт, санал эсвэл алдааны талаар бичнэ үү. Хариуг энэ хуудсаас харна.',
      kind: 'Төрөл', 'k.question': 'Асуулт', 'k.request': 'Хүсэлт / санал', 'k.bug': 'Алдаа', tool: 'Аль хэрэгсэлтэй холбоотой', toolGen: 'Ерөнхий / сайт бүхэлдээ',
      ttl: 'Гарчиг', ttlPh: 'Товч гарчиг', body: 'Дэлгэрэнгүй', bodyPh: 'Юу болсон, юу хүсэж байгаагаа бичнэ үү…', att: 'Зураг хавсаргах', opt: '(заавал биш)', pick: 'Дэлгэцийн зураг сонгох',
      send: 'Илгээх', sending: 'Илгээж байна…', sent: 'Илгээлээ. Таны дугаар: {0}. Баярлалаа!', tk: 'Дугаар', need: 'Гарчиг ба дэлгэрэнгүйг бичнэ үү.', big: 'Зураг 10 МБ-аас бага байх ёстой.', fail: 'Илгээж чадсангүй: {0}',
      mine: 'Миний илгээсэн', all: 'Бүх асуулт, хүсэлт', empty: 'Одоохондоо илгээсэн зүйл алга.', emptyF: 'Энэ төлөвт зүйл алга.',
      'st.all': 'Бүгд', 'st.new': 'Хүлээгдэж буй', 'st.progress': 'Хийгдэж буй', 'st.done': 'Шийдсэн', reply: 'Хариу', replyPh: 'Хариу бичих…', save: 'Хадгалах', saved: 'Хадгаллаа',
      edit: 'Засах', cancel: 'Болих', edNote: 'Төрөл ба дугаар өөрчлөгдөхгүй.', del: 'Устгах', delQ: 'Бүр мөсөн устгах уу? Буцаах боломжгүй.', delYes: 'Тийм, устгах',
      photo: 'Зураг', more: 'Цааш харах', by: '{0}', signin: 'Нэвтрэх шаардлагатай', signinBtn: 'Нэвтрэх', logout: 'Гарах',
      loadErr: 'Ачаалж чадсангүй: {0}', libErr: 'Газрын зургийн сан ачаалагдсангүй. Хуудсаа дахин ачаална уу.'
    },
    en: {
      crumb: 'ETT Underground Mine Geotechnical Investigation', title: 'Questions and requests', sub: 'Questions, suggestions and bug reports about the site', loading: 'Loading…',
      newH: 'New question or request', newHint: 'Write a question, suggestion or bug. You will see the reply on this page.',
      kind: 'Type', 'k.question': 'Question', 'k.request': 'Request / idea', 'k.bug': 'Bug', tool: 'Related tool', toolGen: 'General / whole site',
      ttl: 'Title', ttlPh: 'Short title', body: 'Details', bodyPh: 'Describe what happened or what you need…', att: 'Attach a picture', opt: '(optional)', pick: 'Choose a screenshot',
      send: 'Send', sending: 'Sending…', sent: 'Sent. Your ticket: {0}. Thank you!', tk: 'Ticket', need: 'Enter a title and details.', big: 'The picture must be under 10 MB.', fail: 'Could not send: {0}',
      mine: 'My submissions', all: 'All questions and requests', empty: 'Nothing sent yet.', emptyF: 'Nothing with this status.',
      'st.all': 'All', 'st.new': 'Waiting', 'st.progress': 'In progress', 'st.done': 'Resolved', reply: 'Reply', replyPh: 'Write a reply…', save: 'Save', saved: 'Saved',
      edit: 'Edit', cancel: 'Cancel', edNote: 'The type and ticket number do not change.', del: 'Delete', delQ: 'Delete permanently? This cannot be undone.', delYes: 'Yes, delete',
      photo: 'Picture', more: 'Show more', by: '{0}', signin: 'Sign-in required', signinBtn: 'Sign in', logout: 'Sign out',
      loadErr: 'Could not load: {0}', libErr: 'The map library did not load. Reload the page.'
    }
  };
  const t = (k, ...a) => String((I18N[LANG] && I18N[LANG][k]) || I18N.mn[k] || k).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STS = ['new', 'progress', 'done'];
  let UNAME = '', OWNER = false, EDIT = null;   // нэвтэрсэн нэр (Creator-той тулгана), хүснэгтийн эзэмшигч эсэх, засаж буй мөр
  let API = null, USER = '', ADMIN = false, ROWS = [], KIND = 'question', FLT = 'all', SHOW = 30, FILE = null;

  const canEdit = (r) => OWNER || (!!UNAME && r.Creator === UNAME);
  const toolList = () => (window.ETT_TOOLS || []).filter((x) => x.status === 'ready' && !x.adminOnly && x.id !== 'feedback');
  const toolOpts = (cur) => '<option value="">' + esc(t('toolGen')) + '</option>' + toolList().map((x) => '<option value="' + esc(x.id) + '"' + (x.id === cur ? ' selected' : '') + '>' + esc((x[LANG] || x.mn).name) + '</option>').join('');
  const toolName = (id) => { const x = (window.ETT_TOOLS || []).find((y) => y.id === id); return x ? ((x[LANG] || x.mn).name) : (id ? id : t('toolGen')); };
  /* Дугаар (2026-12-15): төрлийн үсэг (Q асуулт · R хүсэлт/санал · E алдаа) - илгээсэн огноо (UTC — Монгол ба Денверийн ажлын цагт
     тухайн өдрийн огноотой таардаг) - бичлэгийн дугаар, жишээ Q-20261215-05. Хүснэгтэд хадгалдаггүй — хуудас бүр
     OBJECTID ба CreationDate-ээс ижилхэн тооцно (хэнд ч, аль ч цагийн бүсэд адилхан). */
  const LETTER = { question: 'Q', request: 'R', bug: 'E' };
  const ticketId = (r) => {
    if (!r || r.OBJECTID == null) return '';
    const d = r.CreationDate ? new Date(r.CreationDate) : null, p = (n) => String(n).padStart(2, '0');
    return (LETTER[r.kind] || 'Q') + '-' + (d ? d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) : '00000000') + '-' + p(r.OBJECTID);
  };
  const fmtDate = (ms) => { if (!ms) return ''; const d = new Date(ms), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };

  /* ---------- өгөгдөл ---------- */
  async function load() {
    const d = await API.get(CONFIG.tbl + '/query', { where: '1=1', outFields: '*', orderByFields: 'CreationDate DESC', resultRecordCount: 2000 });
    if (d.error) throw new Error(d.error.message);
    ROWS = (d.features || []).map((f) => f.attributes);
  }
  async function send(e) {
    e.preventDefault();
    const title = $('fTitle').value.trim(), body = $('fBody').value.trim(), m = $('fMsg');
    m.className = 'msg';
    if (!title || !body) { m.textContent = t('need'); m.classList.add('bad'); (title ? $('fBody') : $('fTitle')).focus(); return; }
    if (FILE && FILE.size > 10 * 1024 * 1024) { m.textContent = t('big'); m.classList.add('bad'); return; }
    const btn = $('fSend'); btn.disabled = true; m.textContent = t('sending');
    try {
      const attrs = { kind: KIND, tool: $('fTool').value, title, body, status: 'new', page: (document.referrer || '').slice(0, 300), lang: LANG };
      const r = await API.post(CONFIG.tbl + '/addFeatures', { features: JSON.stringify([{ attributes: attrs }]) });
      const res = r.addResults && r.addResults[0];
      if (!res || !res.success) throw new Error((res && res.error && res.error.description) || (r.error && r.error.message) || '?');
      if (FILE) {
        const fd = new FormData(); fd.append('attachment', FILE, FILE.name); fd.append('f', 'json');
        const a = await API.form(CONFIG.tbl + '/' + res.objectId + '/addAttachment', fd);
        if (a.error) throw new Error(a.error.message);
      }
      $('fTitle').value = ''; $('fBody').value = ''; clearFile();
      let row = null; try { await load(); row = ROWS.find((x) => x.OBJECTID === res.objectId) || null; } catch (e2) { /* жагсаалт дараа шинэчлэгдэнэ */ }
      m.textContent = t('sent', ticketId(row || { OBJECTID: res.objectId, kind: attrs.kind, CreationDate: Date.now() })); m.classList.add('ok');
      FLT = 'all'; renderList();
    } catch (err) { m.textContent = t('fail', (err && err.message) || err); m.classList.add('bad'); }
    btn.disabled = false;
  }
  async function adminSave(oid, status, reply, out) {
    out.textContent = '';
    try {
      const r = await API.post(CONFIG.tbl + '/updateFeatures', { features: JSON.stringify([{ attributes: { OBJECTID: oid, status, reply } }]) });
      const res = r.updateResults && r.updateResults[0];
      if (!res || !res.success) throw new Error((res && res.error && res.error.description) || (r.error && r.error.message) || '?');
      const row = ROWS.find((x) => x.OBJECTID === oid); if (row) { row.status = status; row.reply = reply; }
      out.textContent = t('saved'); renderFilters();
      const it = out.closest('.it'); const st = it && it.querySelector('.st'); if (st) { st.className = 'st ' + status; st.textContent = t('st.' + status); }
    } catch (err) { out.textContent = t('fail', (err && err.message) || err); }
  }
  async function userSave(oid, it) {
    const out = it.querySelector('.msg'), tool = it.querySelector('.eTool').value, title = it.querySelector('.eTitle').value.trim(), body = it.querySelector('.eBody').value.trim();
    out.className = 'msg';
    if (!title || !body) { out.textContent = t('need'); out.classList.add('bad'); return; }
    const btn = it.querySelector('.eSave'); btn.disabled = true; out.textContent = t('sending');
    try {
      const r = await API.post(CONFIG.tbl + '/updateFeatures', { features: JSON.stringify([{ attributes: { OBJECTID: oid, tool, title, body } }]) });
      const res = r.updateResults && r.updateResults[0];
      if (!res || !res.success) throw new Error((res && res.error && res.error.description) || (r.error && r.error.message) || '?');
      const row = ROWS.find((x) => x.OBJECTID === oid); if (row) Object.assign(row, { tool, title, body, EditDate: Date.now() });
      EDIT = null; renderList();
    } catch (err) { out.textContent = t('fail', (err && err.message) || err); out.classList.add('bad'); btn.disabled = false; }
  }
  async function ownerDelete(oid, box) {
    try {
      const r = await API.post(CONFIG.tbl + '/deleteFeatures', { objectIds: String(oid) });
      const res = r.deleteResults && r.deleteResults[0];
      if (!res || !res.success) throw new Error((res && res.error && res.error.description) || (r.error && r.error.message) || '?');
      ROWS = ROWS.filter((x) => x.OBJECTID !== oid); renderList();
    } catch (err) { box.innerHTML = '<span class="msg bad">' + esc(t('fail', (err && err.message) || err)) + '</span>'; }
  }
  async function openAtt(oid, a) {
    try {
      const d = await API.get(CONFIG.tbl + '/' + oid + '/attachments');
      const list = (d.attachmentInfos || []);
      if (!list.length) { a.remove(); return; }
      const blob = await API.blob(CONFIG.tbl + '/' + oid + '/attachments/' + list[0].id);
      window.open(URL.createObjectURL(blob), '_blank', 'noopener');
    } catch (err) { a.textContent = t('fail', (err && err.message) || err); }
  }

  /* ---------- дүрслэл ---------- */
  function fillTools() {
    const sel = $('fTool'), cur = sel.value;
    const params = new URLSearchParams(location.search), pre = params.get('tool') || cur || '';
    const list = toolList();
    sel.innerHTML = '<option value="">' + esc(t('toolGen')) + '</option>' + list.map((x) => '<option value="' + esc(x.id) + '">' + esc((x[LANG] || x.mn).name) + '</option>').join('');
    sel.value = list.some((x) => x.id === pre) ? pre : '';
  }
  function renderFilters() {
    const box = $('flt'), cnt = { all: ROWS.length };
    STS.forEach((s) => { cnt[s] = ROWS.filter((r) => (r.status || 'new') === s).length; });
    box.setAttribute('aria-label', t('st.all'));
    box.innerHTML = ['all'].concat(STS).map((s) => '<button type="button" data-s="' + s + '" aria-pressed="' + (FLT === s) + '">' + esc(t('st.' + s)) + '<b>' + cnt[s] + '</b></button>').join('');
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { FLT = b.dataset.s; SHOW = 30; renderList(); }));
  }
  function renderList() {
    $('lH').textContent = ADMIN ? t('all') : t('mine');
    renderFilters();
    const box = $('list');
    const rows = ROWS.filter((r) => FLT === 'all' || (r.status || 'new') === FLT);
    if (!rows.length) { box.innerHTML = '<p class="empty">' + esc(ROWS.length ? t('emptyF') : t('empty')) + '</p>'; return; }
    box.innerHTML = rows.slice(0, SHOW).map((r) => {
      const st = STS.includes(r.status) ? r.status : 'new';
      const tk = ticketId(r);
      if (EDIT === r.OBJECTID && canEdit(r)) {   // засах хэлбэр (төрөл, дугаар хэвээр)
        const o = r.OBJECTID;
        return '<article class="it ed" data-oid="' + o + '" id="' + esc(tk) + '"><div class="h"><span class="tk">' + esc(tk) + '</span><span class="kd">' + esc(t('k.' + (r.kind || 'question'))) + '</span><small class="en">' + esc(t('edNote')) + '</small></div>' +
          '<div class="edf"><label for="eTool' + o + '">' + esc(t('tool')) + '</label><select class="eTool" id="eTool' + o + '">' + toolOpts(r.tool || '') + '</select>' +
          '<label for="eTitle' + o + '">' + esc(t('ttl')) + '</label><input type="text" class="eTitle" id="eTitle' + o + '" maxlength="200" value="' + esc(r.title) + '">' +
          '<label for="eBody' + o + '">' + esc(t('body')) + '</label><textarea class="eBody" id="eBody' + o + '" maxlength="4000">' + esc(r.body) + '</textarea>' +
          '<div class="sub"><button type="button" class="btn primary eSave">' + esc(t('save')) + '</button><button type="button" class="btn eCancel">' + esc(t('cancel')) + '</button><span class="msg" role="status"></span></div></div></article>';
      }
      const acts = (canEdit(r) ? '<button type="button" class="lnk" data-ed>' + esc(t('edit')) + '</button>' : '') + (OWNER ? '<button type="button" class="lnk del" data-del>' + esc(t('del')) + '</button>' : '');
      return '<article class="it" data-oid="' + r.OBJECTID + '" id="' + esc(tk) + '"><div class="h"><span class="tk" title="' + esc(t('tk')) + '">' + esc(tk) + '</span><b>' + esc(r.title) + '</b><span class="st ' + st + '">' + esc(t('st.' + st)) + '</span>' +
        '<span class="kd">' + esc(t('k.' + (r.kind || 'question'))) + '</span></div>' +
        '<div class="meta">' + esc(toolName(r.tool)) + ' · ' + esc(fmtDate(r.CreationDate)) + (ADMIN && r.Creator ? ' · ' + esc(r.Creator) : '') + '</div>' +
        '<div class="body">' + esc(r.body) + '</div>' +
        '<div class="att"><a href="#" data-att="' + r.OBJECTID + '" hidden>📎 ' + esc(t('photo')) + '</a></div>' +
        (acts ? '<div class="acts">' + acts + '</div>' : '') +
        (r.reply && !ADMIN ? '<div class="rep"><span>' + esc(t('reply')) + '</span>' + esc(r.reply) + '</div>' : '') +
        (ADMIN ? '<div class="adm"><select aria-label="' + esc(t('st.all')) + '">' + STS.map((s) => '<option value="' + s + '"' + (s === st ? ' selected' : '') + '>' + esc(t('st.' + s)) + '</option>').join('') + '</select>' +
          '<textarea maxlength="2000" aria-label="' + esc(t('reply')) + '" placeholder="' + esc(t('replyPh')) + '">' + esc(r.reply || '') + '</textarea>' +
          '<button type="button" class="btn">' + esc(t('save')) + '</button><span class="msg" role="status" style="grid-column:1/-1"></span></div>' : '') +
        '</article>';
    }).join('') + (rows.length > SHOW ? '<button type="button" class="btn more" id="more">' + esc(t('more')) + ' (' + (rows.length - SHOW) + ')</button>' : '');
    const mr = $('more'); if (mr) mr.addEventListener('click', () => { SHOW += 30; renderList(); });
    box.querySelectorAll('[data-ed]').forEach((b) => b.addEventListener('click', () => { EDIT = +b.closest('.it').dataset.oid; renderList(); }));
    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {   // шууд устгахгүй — мөр дотор баталгаажуулна
      const ac = b.closest('.acts'), oid = +b.closest('.it').dataset.oid;
      ac.innerHTML = '<span class="dq">' + esc(t('delQ')) + '</span><button type="button" class="lnk del" data-yes>' + esc(t('delYes')) + '</button><button type="button" class="lnk" data-no>' + esc(t('cancel')) + '</button>';
      ac.querySelector('[data-no]').addEventListener('click', () => renderList());
      ac.querySelector('[data-yes]').addEventListener('click', (e) => { e.target.disabled = true; ownerDelete(oid, ac); });
      ac.querySelector('[data-no]').focus();
    }));
    const ed = box.querySelector('.it.ed');
    if (ed) {
      const oid = +ed.dataset.oid;
      ed.querySelector('.eSave').addEventListener('click', () => userSave(oid, ed));
      ed.querySelector('.eCancel').addEventListener('click', () => { EDIT = null; renderList(); });
      ed.addEventListener('keydown', (e) => { if (e.key === 'Escape') { EDIT = null; renderList(); } });
      const ti = ed.querySelector('.eTitle'); ti.focus(); ti.setSelectionRange(ti.value.length, ti.value.length);
    }
    box.querySelectorAll('.adm').forEach((ad) => {
      const oid = +ad.closest('.it').dataset.oid;
      ad.querySelector('button').addEventListener('click', () => adminSave(oid, ad.querySelector('select').value, ad.querySelector('textarea').value.trim(), ad.querySelector('.msg')));
    });
    // хавсралттай мөрүүдэд «Зураг» холбоос
    const oids = rows.slice(0, SHOW).map((r) => r.OBJECTID);
    if (oids.length) API.get(CONFIG.tbl + '/queryAttachments', { objectIds: oids.join(','), returnUrl: false }).then((d) => {
      (d.attachmentGroups || []).forEach((g) => { const a = box.querySelector('a[data-att="' + g.parentObjectId + '"]'); if (a && g.attachmentInfos && g.attachmentInfos.length) a.hidden = false; });
    }).catch(() => { /* хавсралтгүй */ });
    box.querySelectorAll('a[data-att]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openAtt(+a.dataset.att, a); }));
  }
  function clearFile() { FILE = null; $('fFile').value = ''; $('fName').textContent = ''; }

  /* ---------- суурь ---------- */
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('title') + ' · RegaPro';
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    const ub = $('userBtn'); if (USER) ub.textContent = USER + ' · ' + t('logout');
    fillTools();
    if (window.ETT && window.ETT.setLang) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { if (LANG === b.dataset.lang) return; LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); if (API) renderList(); }));
    document.querySelectorAll('.kind button').forEach((b) => b.addEventListener('click', () => { KIND = b.dataset.k; document.querySelectorAll('.kind button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
    $('fFile').addEventListener('change', (e) => { FILE = e.target.files[0] || null; $('fName').textContent = FILE ? FILE.name : ''; });
    $('fForm').addEventListener('submit', send);
    ['fTitle', 'fBody'].forEach((id) => $(id).addEventListener('input', () => { const m = $('fMsg'); if (m.classList.contains('bad')) { m.textContent = ''; m.className = 'msg'; } }));
  }
  function showError(s) { const b = $('errbox'); b.textContent = s; b.style.display = 'block'; $('loading').style.display = 'none'; }
  async function start() {
    try { await load(); } catch (e) { showError(t('loadErr', (e && e.message) || e)); return; }
    $('loading').style.display = 'none'; $('fb').hidden = false; renderList();
  }
  function boot() {
    applyI18n(); wire();
    if (window.FEEDBACK_FIXTURE) { const fx = window.FEEDBACK_FIXTURE; API = fx.api; USER = fx.user || ''; UNAME = fx.uname || ''; OWNER = !!fx.owner; ADMIN = !!fx.admin || OWNER; start(); return; } // зөвхөн локал туршилтад
    if (typeof window.require !== 'function') { showError(t('libErr')); return; }
    window.require(['esri/identity/OAuthInfo', 'esri/identity/IdentityManager', 'esri/request', 'esri/portal/Portal'], (OAuthInfo, esriId, esriRequest, Portal) => {
      const sharing = CONFIG.portalUrl + '/sharing';
      esriId.registerOAuthInfos([new OAuthInfo({ appId: CONFIG.appId, portalUrl: CONFIG.portalUrl, popup: false, flowType: 'auto', redirectUri: location.origin + location.pathname })]);
      API = {
        get: (url, q) => esriRequest(url, { query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        post: (url, q) => esriRequest(url, { method: 'post', query: Object.assign({ f: 'json' }, q), responseType: 'json' }).then((r) => r.data),
        form: (url, fd) => esriRequest(url, { method: 'post', body: fd, responseType: 'json', timeout: 0 }).then((r) => r.data),
        blob: (url) => esriRequest(url, { responseType: 'blob', timeout: 0 }).then((r) => r.data)
      };
      let started = false;
      const go = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('logout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
          ADMIN = !!(p.user && p.user.role === 'org_admin'); UNAME = (p.user && p.user.username) || '';
          // хүснэгтийн эзэмшигч = бүрэн эрх (бүх мөрийг засах, устгах)
          return API.get(CONFIG.portalUrl + '/sharing/rest/content/items/' + CONFIG.item).then((it) => { OWNER = !!(UNAME && it && it.owner === UNAME); if (OWNER) ADMIN = true; }).catch(() => {});
        }).then(() => start()).catch(() => start());
      };
      esriId.checkSignInStatus(sharing).then(go).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(go).catch((e) => showError(String((e && e.message) || e)));
      });
    }, () => showError(t('libErr')));
  }
  window.FEEDBACK = { boot };
})();
