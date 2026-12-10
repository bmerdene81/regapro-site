/* =====================================================================
   RegaPro · ЭТТ · Ашиглах заавар (видео заавруудын каталог)
   Заавар бүр «ETT_guides» хүснэгтийн нэг мөр: гарчиг, ангилал (зүүн цэсний бүлэг), хэрэгсэл, хэсэг,
   тайлбар, агуулга (цаг + гарчиг), дараалал; видео ба нүүр зураг нь мөрийн хавсралт.
   Видеонд бодит өгөгдөл харагддаг тул репод биш, ArcGIS дээр ЭТТ группт л хуваалцана.
   Админ хуудаснаас нь нэмж, засаж, устгана (нүүр зураг, хугацааг видеоноос өөрөө гаргана).
   ===================================================================== */
(function () {
  'use strict';
  const CONFIG = {
    portalUrl: 'https://indi2435f4406830.maps.arcgis.com',
    appId: 'nZpUBgxKIR0dSIDO',
    tbl: 'https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services/ETT_guides/FeatureServer/0'
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dr_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dr_' + k, JSON.stringify(v)); } catch (e) { /* хаалттай */ } }
  };
  let LANG = store.get('lang', 'mn') === 'en' ? 'en' : 'mn';
  const I18N = {
    mn: {
      crumb: 'ЭТТ Геотехникийн судалгаа', title: 'Ашиглах заавар', sub: 'Хэрэгсэл бүрийг хэрхэн ашиглах видео заавар', add: 'Заавар нэмэх',
      loading: 'Заавруудыг ачаалж байна…', chapters: 'Агуулга', search: 'Заавар хайх', signin: 'Нэвтрэх шаардлагатай', signinBtn: 'Нэвтрэх', logout: 'Гарах',
      catalog: 'Каталог', all: 'Бүх заавар', general: 'Ерөнхий', nGuides: '{0} заавар', minutes: '{0} мин', none: 'Энэ ангилалд заавар хараахан алга. Удахгүй нэмэгдэнэ.',
      noMatch: '«{0}»-д тохирох заавар олдсонгүй.', same: 'Энэ ангиллын бусад заавар', go: 'Хэрэгсэл рүү очих →', updated: 'шинэчилсэн {0}', hidden: 'Нуусан',
      vLoad: 'Видеог ачаалж байна…', vErr: 'Видео ачаалагдсангүй: {0}', noVideo: 'Видео хараахан хуулагдаагүй', edit: 'Засах',
      'f.new': 'Шинэ заавар', 'f.edit': 'Заавар засах', 'f.cat': 'Ангилал', 'f.tool': 'Хэрэгсэл', 'f.sub': 'Хэсэг / таб', 'f.link': 'Холбоос (хэрэгслийн хаяг)',
      'f.title': 'Гарчиг', 'f.titleEn': 'Гарчиг (англи, заавал биш)', 'f.desc': 'Тайлбар', 'f.chap': 'Агуулга (мөр бүр: 0:22 Гарчиг)', 'f.ord': 'Дараалал', 'f.status': 'Төлөв',
      'f.video': 'Видео файл (MP4)', 'f.vKeep': 'Одоогийн видео: {0} — шинийг сонговол солигдоно', 'f.vNone': 'Видео сонгоогүй', 'st.ready': 'Харагдана', 'st.hidden': 'Нуусан (зөвхөн админ)',
      del: 'Устгах', cancel: 'Болих', save: 'Хадгалах', delAsk: 'Дахин дарж устгана уу — буцаах боломжгүй', saving: 'Хадгалж байна…', upVideo: 'Видео хуулж байна ({0} MB)…', upPoster: 'Нүүр зураг хуулж байна…',
      saved: 'Хадгаллаа', fail: 'Алдаа: {0}', needTitle: 'Гарчиг бөглөнө үү', noTool: '— хэрэгсэлгүй —', loadErr: 'Заавруудыг ачаалж чадсангүй: {0}', libErr: 'Шаардлагатай сан ачаалагдсангүй. Холболтоо шалгаад дахин ачаална уу.'
    },
    en: {
      crumb: 'ETT Geotechnical Investigation', title: 'User guides', sub: 'Video guides for every tool', add: 'Add guide',
      loading: 'Loading the guides…', chapters: 'Contents', search: 'Search guides', signin: 'Sign-in required', signinBtn: 'Sign in', logout: 'Sign out',
      catalog: 'Catalogue', all: 'All guides', general: 'General', nGuides: '{0} guides', minutes: '{0} min', none: 'No guides in this category yet. Coming soon.',
      noMatch: 'No guide matches «{0}».', same: 'More in this category', go: 'Open the tool →', updated: 'updated {0}', hidden: 'Hidden',
      vLoad: 'Loading the video…', vErr: 'The video did not load: {0}', noVideo: 'No video uploaded yet', edit: 'Edit',
      'f.new': 'New guide', 'f.edit': 'Edit guide', 'f.cat': 'Category', 'f.tool': 'Tool', 'f.sub': 'Section / tab', 'f.link': 'Link (tool address)',
      'f.title': 'Title', 'f.titleEn': 'Title (English, optional)', 'f.desc': 'Description', 'f.chap': 'Contents (one per line: 0:22 Title)', 'f.ord': 'Order', 'f.status': 'Status',
      'f.video': 'Video file (MP4)', 'f.vKeep': 'Current video: {0} — choosing a new one replaces it', 'f.vNone': 'No video chosen', 'st.ready': 'Visible', 'st.hidden': 'Hidden (admins only)',
      del: 'Delete', cancel: 'Cancel', save: 'Save', delAsk: 'Press again to delete — this cannot be undone', saving: 'Saving…', upVideo: 'Uploading the video ({0} MB)…', upPoster: 'Uploading the cover…',
      saved: 'Saved', fail: 'Error: {0}', needTitle: 'Enter a title', noTool: '— no tool —', loadErr: 'Could not load the guides: {0}', libErr: 'A required library did not load. Check the connection and reload.'
    }
  };
  const t = (k, ...a) => String((I18N[LANG] && I18N[LANG][k]) || I18N.mn[k] || k).replace(/\{(\d)\}/g, (m, i) => (a[i] != null ? a[i] : ''));
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function el(tag, attrs, parent, text) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); }
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  const icon = (n) => (window.ETT && window.ETT.icon ? window.ETT.icon(n) : '');

  /* ---------- ангилал: «Ерөнхий» + зүүн цэсний бүлгүүд ---------- */
  function cats() {
    const out = [{ id: 'general', color: '#9fb4c4', icon: 'grid', mn: I18N.mn.general, en: I18N.en.general, tools: [] }];
    (window.ETT_NAV || []).forEach((g) => { if (g.id === 'guides') return; out.push({ id: g.id, color: g.color, icon: g.icon, mn: g.mn.name, en: g.en.name, tools: g.items || [] }); });
    return out;
  }
  const catName = (c) => (c ? (LANG === 'en' ? c.en : c.mn) : '');
  const toolName = (id) => { const x = (window.ETT_TOOLS || []).find((q) => q.id === id); return x ? (x[LANG] || x.mn).name : id || ''; };

  let API = null, ADMIN = false, USER = '', TOKEN = () => null;
  let G = [];   // заавар
  const S = { cat: 'all', sub: '', q: '', sel: null };
  const BLOB = new Map();
  const PART_RE = /__p\d{2}\.\w+$/i, PART_MB = 7;   // хавсралтын хэмжээний хязгаараас доош

  const fmtDur = (s) => { if (!(s > 0)) return ''; s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const fmtDay = (ms) => (ms ? new Date(ms + 8 * 3600e3).toISOString().slice(0, 10) : '');
  const gTitle = (g) => (LANG === 'en' && g.title_en ? g.title_en : g.title);
  const gDesc = (g) => (LANG === 'en' && g.descr_en ? g.descr_en : g.descr);
  function parseChap(txt) {
    return String(txt || '').split(/\r?\n/).map((l) => { const m = /^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s+(.+)$/.exec(l); if (!m) return null; return { s: (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]), lbl: m[4].trim() }; }).filter(Boolean);
  }

  /* ---------- өгөгдөл ---------- */
  async function load() {
    let d;
    try { d = await API.get(CONFIG.tbl + '/query', { where: ADMIN ? '1=1' : "status IS NULL OR status <> 'hidden'", outFields: '*', orderByFields: 'ord,OBJECTID', resultRecordCount: 2000, returnGeometry: false }); }
    catch (e) { const c = e && e.details && e.details.httpStatus; if (c === 400 || c === 404) { G = []; return; } throw e; }   // хүснэгт хараахан үүсээгүй — хоосон каталог
    if (d.error) { if (d.error.code === 400 || d.error.code === 404) { G = []; return; } throw new Error(d.error.message || 'query'); }
    const rows = (d.features || []).map((f) => f.attributes || f);
    const att = new Map();
    if (rows.length) {
      const a = await API.get(CONFIG.tbl + '/queryAttachments', { objectIds: rows.map((r) => r.OBJECTID).join(','), returnMetadata: false });
      (a.attachmentGroups || []).forEach((g2) => att.set(g2.parentObjectId, g2.attachmentInfos || []));
    }
    G = rows.map((r) => {
      const ai = att.get(r.OBJECTID) || [];
      const isV = (x) => /^video\//i.test(x.contentType || '') || /\.(mp4|webm|mov|m4v)$/i.test(x.name || '');
      const vs = ai.filter(isV), p = ai.filter((x) => !isV(x) && /^image\//i.test(x.contentType || 'image/')).sort((p2, q) => q.id - p2.id)[0];
      const u = (x) => CONFIG.tbl + '/' + r.OBJECTID + '/attachments/' + x.id;
      // том видео хэд хэдэн хэсэг (…__p01.mp4, …__p02.mp4) болж хадгалагдана; эс бөгөөс хамгийн сүүлийнх нь
      const parts = vs.filter((x) => PART_RE.test(x.name || '')).sort((a2, b2) => a2.name.localeCompare(b2.name));
      const v = parts.length ? null : vs.sort((p2, q) => q.id - p2.id)[0];
      const vids = parts.length ? parts : (v ? [v] : []);
      return { oid: r.OBJECTID, title: r.title || '', title_en: r.title_en || '', cat: r.cat || 'general', tool: r.tool || '', sub: r.sub || '', link: r.link || '',
        descr: r.descr || '', descr_en: r.descr_en || '', chapters: r.chapters || '', ord: r.ord == null ? 999 : r.ord, dur: r.dur_s, status: r.status || 'ready',
        upd: r.EditDate || r.CreationDate, video: vids.length ? { urls: vids.map(u), ids: vids.map((x) => x.id), size: vids.reduce((a2, x) => a2 + (x.size || 0), 0), name: r.video_name || vids[0].name.replace(PART_RE, '.mp4') } : null, poster: p ? { url: u(p) } : null };
    });
  }
  const visible = () => G.filter((g) => ADMIN || g.status !== 'hidden');
  function matches(g) {
    if (S.cat !== 'all' && g.cat !== S.cat) return false;
    if (S.sub && (g.sub || toolName(g.tool)) !== S.sub) return false;
    const q = S.q.trim().toLowerCase();
    return !q || [g.title, g.title_en, g.descr, g.descr_en, g.sub, g.chapters, toolName(g.tool)].join(' ').toLowerCase().includes(q);
  }
  const sorter = (a, b) => a.ord - b.ord || a.title.localeCompare(b.title);

  /* ---------- зураг / видео ---------- */
  function blobUrl(url) {
    if (BLOB.has(url)) return BLOB.get(url);
    const p = API.blob(url).then((b) => URL.createObjectURL(b)); p.catch(() => BLOB.delete(url)); BLOB.set(url, p); return p;
  }
  const VURL = new Map();
  function videoUrl(g, prog) {   // хэсгүүдийг татаж нэгтгэнэ (нэг удаа)
    const key = g.video.urls.join('|'); if (VURL.has(key)) return VURL.get(key);
    let k = 0; const n = g.video.urls.length; prog(0, n);
    const pr = Promise.all(g.video.urls.map((u) => API.blob(u).then((b) => { prog(++k, n); return b; })))
      .then((bs) => URL.createObjectURL(new Blob(bs, { type: 'video/mp4' })));
    pr.catch(() => VURL.delete(key)); VURL.set(key, pr); return pr;
  }
  let IO = null;
  function thumb(box, g, small) {
    const C = cats().find((c) => c.id === g.cat) || cats()[0];
    box.style.background = 'linear-gradient(135deg,' + C.color + ' 0%,#12344a 120%)';
    const ps = el('div', { class: 'pst' }, box); ps.innerHTML = icon(C.icon);
    el('span', { class: 'play', 'aria-hidden': 'true' }, box);
    if (!small) { if (g.dur) el('span', { class: 'dur' }, box, fmtDur(g.dur)); }
    if (!g.poster) return;
    const go = () => blobUrl(g.poster.url).then((u) => { const im = el('img', { alt: '', src: u, decoding: 'async' }); box.insertBefore(im, box.firstChild.nextSibling); }).catch(() => {});
    if (!('IntersectionObserver' in window)) { go(); return; }
    if (!IO) IO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { IO.unobserve(e.target); e.target.__go && e.target.__go(); } }), { rootMargin: '200px' });
    box.__go = go; IO.observe(box);
  }

  /* ---------- каталог ---------- */
  function renderCat() {
    const c = $('cat'); c.innerHTML = ''; el('h2', null, c, t('catalog'));
    const vis = visible(), q0 = S.q; S.q = '';
    const btn = (lbl, n, cur, ic, color, extraCls) => {
      const b = el('button', { type: 'button', class: (n ? '' : 'empty ') + (extraCls || ''), 'aria-current': String(!!cur) }, c);
      if (ic != null) { const i = el('span', { class: 'ic', style: 'background:' + color }, b); i.innerHTML = icon(ic); }
      el('span', { class: 'nm' }, b, lbl); el('span', { class: 'n' }, b, String(n)); return b;
    };
    btn(t('all'), vis.length, S.cat === 'all', 'grid', '#dfe7ee').addEventListener('click', () => { S.cat = 'all'; S.sub = ''; render(); });
    cats().forEach((C) => {
      const gs = vis.filter((g) => g.cat === C.id);
      const b = btn(catName(C), gs.length, S.cat === C.id && !S.sub, C.icon, C.color);
      b.addEventListener('click', () => { S.cat = C.id; S.sub = ''; render(); });
      if (S.cat === C.id && gs.length) {
        const subs = [...new Set(gs.map((g) => g.sub || toolName(g.tool)).filter(Boolean))];
        if (subs.length > 1 || (subs.length === 1 && gs.length > 1)) {
          const w = el('div', { class: 'sub' }, c);
          subs.forEach((s) => { const n = gs.filter((g) => (g.sub || toolName(g.tool)) === s).length; const sb = el('button', { type: 'button', 'aria-current': String(S.sub === s) }, w); el('span', { class: 'nm' }, sb, s); el('span', { class: 'n' }, sb, String(n)); sb.addEventListener('click', () => { S.sub = S.sub === s ? '' : s; render(); }); });
        }
      }
    });
    S.q = q0;
  }

  /* ---------- жагсаалт ---------- */
  function card(parent, g, no) {
    const C = cats().find((c) => c.id === g.cat) || cats()[0];
    const w = el('article', { class: 'gc' + (g.status === 'hidden' ? ' hid' : '') }, parent);
    const b = el('button', { type: 'button', class: 'open', 'aria-label': gTitle(g) }, w);
    const th = el('div', { class: 'th' }, b); thumb(th, g); if (no) el('span', { class: 'no' }, th, String(no).padStart(2, '0'));
    const bd = el('div', { class: 'bd' }, b);
    el('b', null, bd, gTitle(g));
    el('span', { class: 's' }, bd, [catName(C), g.sub || toolName(g.tool)].filter(Boolean).join(' › ') + (g.status === 'hidden' ? ' · ' + t('hidden') : ''));
    if (gDesc(g)) el('p', null, bd, gDesc(g));
    b.addEventListener('click', () => open(g.oid, true));
    const a = el('div', { class: 'adm-acts' }, w); const eb = el('button', { type: 'button' }, a, '✎ ' + t('edit')); eb.addEventListener('click', (e) => { e.stopPropagation(); form(g); });
  }
  function renderList() {
    const L = $('list'); L.innerHTML = '';
    const all = visible().filter(matches).sort(sorter);
    const C = cats().find((c) => c.id === S.cat);
    $('lstH').textContent = S.cat === 'all' ? t('all') : catName(C) + (S.sub ? ' › ' + S.sub : '');
    const mins = Math.round(all.reduce((s, g) => s + (g.dur || 0), 0) / 60);
    $('lstMeta').textContent = t('nGuides', all.length) + (mins ? ' · ' + t('minutes', mins) : '');
    if (!all.length) { el('div', { class: 'empty-c' }, L, S.q.trim() ? t('noMatch', S.q.trim()) : t('none')); return; }
    const groups = S.cat === 'all' ? cats().map((c2) => [c2, all.filter((g) => g.cat === c2.id)]).filter((x) => x[1].length) : [[C, all]];
    groups.forEach(([c2, gs]) => {
      const sec = el('section', { class: 'sec' }, L);
      if (S.cat === 'all') { const h = el('h3', null, sec); el('span', { class: 'dot', style: 'background:' + c2.color }, h); el('span', null, h, catName(c2)); }
      const gr = el('div', { class: 'grid-g' }, sec); gs.forEach((g, i) => card(gr, g, i + 1));
    });
  }

  /* ---------- тоглуулагч ---------- */
  let VID = null;
  function open(oid, scroll) {
    S.sel = oid; history.replaceState(null, '', '#g=' + oid); renderPlayer();
    if (scroll) $('player').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function renderPlayer() {
    const P = $('player'), g = G.find((x) => x.oid === S.sel);
    if (!g) { P.hidden = true; return; }
    P.hidden = false;
    const C = cats().find((c) => c.id === g.cat) || cats()[0];
    const pv = $('pv'); pv.innerHTML = ''; VID = null;
    if (!g.video) { el('div', { class: 'ld' }, pv, t('noVideo')); }
    else {
      const v = el('video', { controls: '', playsinline: '', preload: 'metadata' }, pv); VID = v;
      if (g.poster) blobUrl(g.poster.url).then((u) => { if (VID === v) v.poster = u; }).catch(() => {});
      const tok = TOKEN();
      if (tok && g.video.urls.length === 1) v.src = g.video.urls[0] + '?token=' + encodeURIComponent(tok);   // хөтөч өөрөө хэсэгчлэн татна — шууд тоглоно
      else {
        const ld = el('div', { class: 'ld', style: 'position:absolute;inset:0;justify-content:center' }, pv); el('span', null, ld, t('vLoad'));
        const bar = el('span', { class: 'bar' }, ld), bi = el('i', null, bar);
        videoUrl(g, (k, n) => { bi.style.width = Math.round(100 * k / n) + '%'; })
          .then((u) => { if (VID !== v) return; ld.remove(); v.src = u; }).catch((e) => { ld.textContent = t('vErr', (e && e.message) || e); });
      }
      v.addEventListener('timeupdate', () => hiChap(v.currentTime));
    }
    const I = $('pinfo'); I.innerHTML = '';
    el('h3', null, I, gTitle(g));
    const ch = el('div', { class: 'chips' }, I);
    const c1 = el('span', { class: 'chip dot', style: '--c:' + C.color }, ch, catName(C)); c1.title = catName(C);
    if (g.sub || g.tool) el('span', { class: 'chip' }, ch, g.sub || toolName(g.tool));
    if (g.dur) el('span', { class: 'chip' }, ch, '⏱ ' + fmtDur(g.dur));
    if (g.upd) el('span', { class: 'chip' }, ch, t('updated', fmtDay(g.upd)));
    const href = g.link ? '../' + g.link.replace(/^\/?(ett\/)?/, '') : (g.tool ? '../' + ((window.ETT_TOOLS || []).find((x) => x.id === g.tool) || { path: '' }).path : '');
    if (href && href !== '../') { const a = el('a', { class: 'go', href }, ch, t('go')); a.style.marginLeft = 'auto'; }
    if (gDesc(g)) el('p', { class: 'desc' }, I, gDesc(g));
    // агуулга
    const chs = parseChap(g.chapters), cc = $('chapCard'), ol = $('chap'); ol.innerHTML = ''; cc.hidden = !chs.length;
    chs.forEach((c, i) => { const li = el('li', null, ol); const b = el('button', { type: 'button', 'data-i': i }, li); el('time', null, b, fmtDur(c.s) || '0:00'); el('span', null, b, c.lbl);
      b.addEventListener('click', () => { if (!VID) return; VID.currentTime = c.s; VID.play().catch(() => {}); }); });
    // ижил ангиллын бусад
    const others = visible().filter((x) => x.cat === g.cat).sort(sorter), pc = $('plCard'), pl = $('pl'); pl.innerHTML = '';
    pc.hidden = others.length < 2; $('plH').textContent = t('same');
    others.forEach((x) => { const li = el('li', null, pl); const b = el('button', { type: 'button', 'aria-current': String(x.oid === g.oid) }, li); const th = el('span', { class: 'th' }, b); thumb(th, x, true);
      const tx = el('span', null, b); el('span', { class: 't', style: 'display:block' }, tx, gTitle(x)); el('span', { class: 'd' }, tx, [x.sub, fmtDur(x.dur)].filter(Boolean).join(' · '));
      b.addEventListener('click', () => open(x.oid, false)); });
  }
  function hiChap(ts) {
    const g = G.find((x) => x.oid === S.sel); if (!g) return; const chs = parseChap(g.chapters); let k = -1;
    chs.forEach((c, i) => { if (ts >= c.s - 0.3) k = i; });
    $('chap').querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.i === k));
  }

  function render() { renderCat(); renderList(); renderPlayer(); }

  /* ---------- админ: нэмэх / засах / устгах ---------- */
  let EDIT = null, DEL_ARM = false;
  function fillSelects(catId, toolId) {
    const fc = $('fCat'); fc.innerHTML = ''; cats().forEach((c) => { const o = el('option', { value: c.id }, fc, catName(c)); if (c.id === catId) o.selected = true; });
    const ft = $('fTool'); ft.innerHTML = ''; el('option', { value: '' }, ft, t('noTool'));
    const C = cats().find((c) => c.id === fc.value); const ids = C && C.tools.length ? C.tools : (window.ETT_TOOLS || []).map((x) => x.id);
    ids.forEach((id) => { const o = el('option', { value: id }, ft, toolName(id)); if (id === toolId) o.selected = true; });
  }
  function form(g) {
    EDIT = g || null; DEL_ARM = false;
    $('gDlgH').textContent = g ? t('f.edit') : t('f.new');
    fillSelects(g ? g.cat : (S.cat !== 'all' ? S.cat : 'general'), g ? g.tool : '');
    $('fSub').value = g ? g.sub : ''; $('fLink').value = g ? g.link : ''; $('fTitle').value = g ? g.title : ''; $('fTitleEn').value = g ? g.title_en : '';
    $('fDesc').value = g ? g.descr : ''; $('fChap').value = g ? g.chapters : ''; $('fOrd').value = g ? g.ord : (visible().length + 1) * 10;
    $('fStatus').value = g ? g.status : 'ready'; $('fVideo').value = '';
    $('fVideoHint').textContent = g && g.video ? t('f.vKeep', g.video.name || '') : t('f.vNone');
    $('fDel').hidden = !g; $('fDel').textContent = t('del'); msg('');
    $('gDlg').showModal();
  }
  function msg(s, err) { const m = $('fMsg'); m.textContent = s || ''; m.className = 'msg' + (err ? ' err' : ''); }
  function videoMeta(file) {   // хугацаа + нүүр зураг (видеоны 25%-д)
    return new Promise((ok) => {
      const u = URL.createObjectURL(file), v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = u;
      const done = (r) => { URL.revokeObjectURL(u); ok(r); };
      v.onerror = () => done({ dur: null, poster: null });
      v.onloadedmetadata = () => { const d = v.duration; v.currentTime = Math.min(Math.max(1, d * 0.25), Math.max(0, d - 0.5)); v.onseeked = () => {
        try { const c = document.createElement('canvas'), w = 640, h = Math.round(w * (v.videoHeight || 9) / (v.videoWidth || 16)); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h);
          c.toBlob((b) => done({ dur: d, poster: b }), 'image/jpeg', 0.82); } catch (e) { done({ dur: d, poster: null }); } }; };
      setTimeout(() => done({ dur: null, poster: null }), 20000);
    });
  }
  async function attach(oid, file, name, replaceId) {
    const fd = new FormData(); fd.append('attachment', file, name); fd.append('f', 'json');
    let url = CONFIG.tbl + '/' + oid + '/addAttachment';
    if (replaceId) { fd.append('attachmentId', String(replaceId)); url = CONFIG.tbl + '/' + oid + '/updateAttachment'; }
    const d = await API.form(url, fd), r = d.addAttachmentResult || d.updateAttachmentResult;
    if (d.error || !r || !r.success) throw new Error((d.error && d.error.message) || 'attachment');
  }
  const attId = (url) => +(/attachments\/(\d+)/.exec(url || '') || [0, 0])[1] || null;
  async function save(e) {
    e.preventDefault();
    const title = $('fTitle').value.trim(); if (!title) { msg(t('needTitle'), true); return; }
    const file = $('fVideo').files[0];
    const a = { title, title_en: $('fTitleEn').value.trim() || null, cat: $('fCat').value, tool: $('fTool').value || null, sub: $('fSub').value.trim() || null, link: $('fLink').value.trim() || null,
      descr: $('fDesc').value.trim() || null, chapters: $('fChap').value.trim() || null, ord: +$('fOrd').value || 0, status: $('fStatus').value };
    const btns = ['fSave', 'fCancel', 'fDel'].map($); btns.forEach((b) => { b.disabled = true; });
    try {
      msg(t('saving'));
      let meta = null; if (file) { meta = await videoMeta(file); if (meta.dur) a.dur_s = Math.round(meta.dur * 10) / 10; a.video_name = file.name; a.video_size = file.size; }
      let oid = EDIT && EDIT.oid;
      if (oid) { a.OBJECTID = oid; const d = await API.post(CONFIG.tbl + '/updateFeatures', { features: JSON.stringify([{ attributes: a }]) }); if (d.error || !(d.updateResults || [])[0] || !d.updateResults[0].success) throw new Error((d.error && d.error.message) || 'update'); }
      else { const d = await API.post(CONFIG.tbl + '/addFeatures', { features: JSON.stringify([{ attributes: a }]) }); const r = (d.addResults || [])[0]; if (d.error || !r || !r.success) throw new Error((d.error && d.error.message) || 'add'); oid = r.objectId; }
      if (file) {
        const CH = PART_MB * 1048576, n = Math.ceil(file.size / CH), base = file.name.replace(/\.\w+$/, '').replace(/[^\w.-]+/g, '_').slice(0, 80) || 'video';
        const ext = (/\.(\w+)$/.exec(file.name) || [0, 'mp4'])[1].toLowerCase();
        for (let i = 0; i < n; i++) {
          msg(t('upVideo', (file.size / 1048576).toFixed(1)) + (n > 1 ? ' ' + (i + 1) + '/' + n : ''));
          const part = n > 1 ? file.slice(i * CH, Math.min(file.size, (i + 1) * CH), file.type || 'video/mp4') : file;
          await attach(oid, part, n > 1 ? base + '__p' + String(i + 1).padStart(2, '0') + '.' + ext : base + '.' + ext);
        }
        if (EDIT && EDIT.video) await API.post(CONFIG.tbl + '/' + oid + '/deleteAttachments', { attachmentIds: EDIT.video.ids.join(',') });
        if (meta && meta.poster) { msg(t('upPoster')); await attach(oid, meta.poster, 'poster.jpg', EDIT && EDIT.poster ? attId(EDIT.poster.url) : null); }
      }
      msg(t('saved')); BLOB.clear(); await load(); S.sel = oid; $('gDlg').close(); render();
    } catch (err) { msg(t('fail', (err && err.message) || err), true); }
    finally { btns.forEach((b) => { b.disabled = false; }); }
  }
  async function del() {
    if (!EDIT) return;
    if (!DEL_ARM) { DEL_ARM = true; msg(t('delAsk'), true); $('fDel').textContent = '⚠ ' + t('del'); return; }
    try { const d = await API.post(CONFIG.tbl + '/deleteFeatures', { objectIds: String(EDIT.oid) }); if (d.error) throw new Error(d.error.message);
      if (S.sel === EDIT.oid) { S.sel = null; history.replaceState(null, '', location.pathname); } await load(); $('gDlg').close(); render(); }
    catch (err) { msg(t('fail', (err && err.message) || err), true); }
  }

  /* ---------- суурь ---------- */
  function applyI18n() {
    document.documentElement.lang = LANG; document.title = t('title') + ' · RegaPro';
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => { n.placeholder = t(n.dataset.i18nPh); });
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
    const ub = $('userBtn'); if (USER) ub.textContent = USER + ' · ' + t('logout');
    if (window.ETT && window.ETT.setLang) window.ETT.setLang(LANG);
  }
  function wire() {
    document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { if (LANG === b.dataset.lang) return; LANG = b.dataset.lang; store.set('lang', LANG); applyI18n(); if (API) render(); }));
    let qt = null; $('q').addEventListener('input', (e) => { clearTimeout(qt); qt = setTimeout(() => { S.q = e.target.value; renderList(); }, 150); });
    $('addBtn').addEventListener('click', () => form(null));
    $('gForm').addEventListener('submit', save); $('fDel').addEventListener('click', del);
    $('gClose').addEventListener('click', () => $('gDlg').close()); $('fCancel').addEventListener('click', () => $('gDlg').close());
    $('fCat').addEventListener('change', () => fillSelects($('fCat').value, ''));
  }
  function showError(s) { const b = $('errbox'); b.textContent = s; b.style.display = 'block'; $('loading').style.display = 'none'; }
  async function start() {
    try { await load(); } catch (e) { showError(t('loadErr', (e && e.message) || e)); return; }
    $('loading').style.display = 'none'; $('gl').hidden = false;
    const m = /g=(\d+)/.exec(location.hash); if (m && G.some((g) => g.oid === +m[1])) { S.sel = +m[1]; const g = G.find((x) => x.oid === S.sel); S.cat = g.cat; }
    else { const c = /c=([\w-]+)/.exec(location.hash); if (c) S.cat = c[1]; }
    render();
  }
  function setAdmin(on) { ADMIN = !!on; document.body.classList.toggle('is-admin', ADMIN); }
  function boot() {
    applyI18n(); wire();
    if (window.GUIDES_FIXTURE) {   // зөвхөн локал туршилтад
      const fx = window.GUIDES_FIXTURE; API = fx.api; USER = fx.user || ''; setAdmin(fx.admin !== false); TOKEN = () => null; start(); return;
    }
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
      TOKEN = () => { const c = esriId.findCredential('https://services6.arcgis.com/kXYSrbCkSfymtsXt/arcgis/rest/services') || esriId.findCredential(sharing); return c && c.token; };
      let started = false;
      const go = () => {
        if (started) return; started = true; $('signin').style.display = 'none';
        new Portal({ url: CONFIG.portalUrl, authMode: 'immediate' }).load().then((p) => {
          USER = (p.user && (p.user.fullName || p.user.username)) || ''; const ub = $('userBtn'); ub.hidden = !USER; ub.textContent = USER + ' · ' + t('logout');
          ub.onclick = () => { esriId.destroyCredentials(); location.reload(); };
          setAdmin(p.user && p.user.role === 'org_admin');
          start();
        }).catch(() => start());
      };
      esriId.checkSignInStatus(sharing).then(go).catch(() => {
        if (started) return; $('loading').style.display = 'none'; $('signin').style.display = 'flex';
        $('signinBtn').onclick = () => esriId.getCredential(sharing).then(go).catch((e) => showError(String((e && e.message) || e)));
      });
    }, () => showError(t('libErr')));
  }
  window.GUIDES = { boot };
})();
