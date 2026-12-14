/* Нэгдсэн хүснэгтийн тайлбар. Текст нь tooltips_mn.md-тэй үгчлэн адил. */
(function () {
  const T = {
    kSamples: ['Шинжилсэн дээж', 'Сонгосон шүүлтүүрт багтсан, дор хаяж нэг туршилт хийгдсэн дээжийн тоо. Нэг дээжид хэд хэдэн туршилт хийсэн ч нэг л удаа тоологдоно. Доорх «N цооног» нь эдгээр дээж хэдэн цооногоос гарсныг, баруун талын баганууд сүүлийн 7 хоногийн өдөр бүрийн шинжилсэн дээжийн тоог харуулна.'],
    kRecs: ['Туршилтын бичлэг', 'Сонгосон шүүлтүүрт багтсан туршилтын бичлэгийн нийт тоо. Нэг дээжид олон туршилт, давтан туршилт хийсэн бол тус бүр нь нэг бичлэг болох ба «▲/▼» тэмдэгтэй тоо нь өнөөдрийг оролцуулсан сүүлийн 7 хоногийн бичлэгийг түүний өмнөх 7 хоногтой харьцуулсан зөрүү бөгөөд хугацааны шүүлтүүрээс үл хамаарна. Баруун талын өнгөт зураас нь бичлэгийг бүлгээр (Бэлтгэл, Физик, Бат бөх, Тэсвэр) хуваасныг харуулна.'],
    kQc: ['QC шалгасан', 'QC баганад шалгасан хүний нэр бичигдсэн бичлэгийн хувь: QC-тэй бичлэг ÷ нийт бичлэг × 100. Донатын ногоон хэсэг нь шалгасан хувийг, шаргал хэсэг нь шалгагдаагүйг илэрхийлэх ба «Хүлээгдэж буй» нь QC хийгдээгүй бичлэгийн тоо. Хугацаа, цооног, литологийн шүүлтүүр өөрчлөгдөхөд энэ хувь дахин тооцогдоно.'],
    kLast: ['Сүүлийн туршилт', 'Сонгосон шүүлтүүрт багтсан бичлэгүүдийн хамгийн сүүлийн туршилтын огноог өнөөдөртэй харьцуулж «N хоногийн өмнө» гэж харуулна. Доор нь тухайн огноо ба хүснэгтийн файл сүүлд шинэчлэгдсэн өдөр байна.'],
    week: ['Туршилтын явц · долоо хоногоор', 'Долоо хоног (Даваа–Ням) бүрд хийсэн туршилтын бичлэгийн тоог баганаар харуулна. Баганын өнгө нь туршилтын бүлэг: Бэлтгэл, Физик, Бат бөх, Тэсвэр. Туршилтын огноогүй бичлэг энэ графикт орохгүй.'],
    notes: ['Анхаарах зүйл', 'Өгөгдлөөс автоматаар тооцож гаргадаг анхааруулгууд: «QC хүлээгдэж буй хамгийн олон» нь QC хийгдээгүй бичлэг хамгийн олон цооногийг, «QC шалгалт хамгийн бага туршилт» ба «Хамрах хүрээ бага туршилт» нь хамгийн доогуур 2 туршилтыг харуулна. «Сүүлийн 30 хоногийн явц» нь сүүлийн 30 хоногийн бичлэгийг өмнөх 30 хоногтой хувиар харьцуулна. «Огноогүй бичлэг» нь туршилтын огноогүй бичлэгийн тоо.'],
    heatmap: ['Цооног × туршилт', 'Нүд бүр тухайн цооногт тухайн туршилтаар хийсэн бичлэгийн тоо бөгөөд өнгө нь бараан байх тусам тоо олон. Баруун талын Σ багана нь цооногийн нийт бичлэг, QC багана нь тухайн цооногийн QC шалгасан хувь, доод Σ мөр нь туршилт бүрийн нийлбэр бөгөөд нүд дээр дарвал тэр цооногоор шүүнэ.'],
    table: ['Дээжийн нэгдсэн хүснэгт', 'Мөр бүр нэг дээж бөгөөд туршилт бүрийн гол үзүүлэлт нэг мөрөнд байх ба давтан туршилттай бол дундажийг авч, дээд талын жижиг тоогоор давталтын тоог харуулна. Утгын доорх зураас нь тухайн утга энэ туршилтын хамгийн бага–их хэмжээний хаана байгааг илэрхийлнэ. QC баганын ногоон цэг нь шалгасан, шар цэг нь шалгагдаагүй бичлэг (хажуугийн тоо нь «шалгасан/нийт») бөгөөд дээрх «QC хүлээгдэж буй», «Дутуу туршилттай» товчнууд нь шалгагдаагүй бичлэгтэй, эсвэл 10 туршилтын зарим нь хийгдээгүй дээжийг шүүнэ.']
  };
  const TESTS = {
    'Бэлтгэл': { full: 'Дээж бэлтгэл', prep: true },
    'Нягт': { full: 'Нягт', sym: 'ρd', unit: 'g/cm³' },
    'Чийг': { full: 'Чийгийн агууламж', sym: 'w', unit: '%' },
    'Хувийн жин': { full: 'Хувийн жин', sym: 'SG', unit: '' },
    'Суналт б.б.': { full: 'Суналтын бат бөх', sym: 'σt', unit: 'MPa' },
    'Нэг тэнх. б.б.': { full: 'Нэг тэнхлэгийн шахалтын бат бөх', sym: 'σc', unit: 'MPa' },
    'Гурван тэнх. б.б.': { full: 'Гурван тэнхлэгийн шахалтын бат бөх', sym: 'φ', unit: '°' },
    'Шилжилт б.б.': { full: 'Шилжилтийн бат бөх', sym: 'φ', unit: '°' },
    'У. задрах тэсвэр': { full: 'Усанд задрах тэсвэр', sym: 'Id2', unit: '%' },
    'Ч. мэдрэмтгий': { full: 'Чийгэнд мэдрэмтгий байдал', sym: 'R', unit: '' }
  };
  const BODY = 'Том тоо нь энэ туршилтын гол үзүүлэлтийн ({0}) медиан буюу утгуудыг эрэмбэлэхэд голд нь байрлах утга. Box-plot-ын нимгэн шугам нь min–max, өнгөт хайрцаг нь дундах 50% (Q1–Q3), хар зураас нь медианыг заах ба «Хамрах хүрээ» нь энэ туршилт хийгдсэн дээж ÷ нийт дээж, «QC шалгасан» нь QC баганад шалгасан хүний нэртэй бичлэгийн хувь (≥80% ногоон, 70–79% шар, <70% улаан), «Сүүлд» нь хамгийн сүүлийн туршилтын огноо.';
  function testTip(name) {
    const t = TESTS[name] || { full: name };
    if (t.prep) return ['Дээж бэлтгэл', 'Дээж бэлтгэлийн шалгалтын (Overall check) бичлэгүүд бөгөөд тоон үзүүлэлт байхгүй тул медиан, box-plot харуулахгүй. «Хамрах хүрээ» нь бэлтгэл хийсэн дээж ÷ нийт дээж, «QC шалгасан» нь QC баганад шалгасан хүний нэртэй бичлэгийн хувь (≥80% ногоон, 70–79% шар, <70% улаан), «Сүүлд» нь хамгийн сүүлийн бэлтгэлийн огноо.'];
    const u = t.sym ? t.sym + (t.unit ? ', ' + t.unit : '') : '';
    return [t.full + (u ? ' (' + u + ')' : ''), BODY.replace('{0}', u || t.full)];
  }

  const css = `
button.tt-i{position:absolute;top:8px;right:8px;width:20px!important;height:20px!important;min-height:20px!important;min-width:20px!important;max-height:20px!important;max-width:20px!important;border-radius:50%;border:1px solid #cfd8e0;background:#fff;color:#5b6670;font:700 12px/20px Georgia,'Times New Roman',serif;display:grid;place-items:center;cursor:pointer;padding:0!important;margin:0;box-sizing:border-box;z-index:3;box-shadow:none}
button.tt-i:hover{background:#e8eef3;border-color:#a9bac6;color:#0C2839}
button.tt-i:focus-visible{outline:2px solid #1b4560;outline-offset:2px}
button.tt-i.on{background:#0C2839;border-color:#0C2839;color:#fff}
button.tt-i.on:hover{background:#16384d;border-color:#16384d;color:#fff}
button.tt-i.on:focus-visible{outline:2px solid #7eb0d4;outline-offset:2px}
#p-sum .smtc .n button.tt-i{position:static;margin-left:auto;flex:none}
#p-sum .smtc .n > span{margin-left:6px}
.tt-host{position:relative}
button.tt-i.inset{top:10px;right:12px}
#ttPop{position:fixed;z-index:80;max-width:min(340px,calc(100vw - 24px));background:#0C2839;color:#fff;border-radius:12px;padding:12px 14px 13px;box-shadow:0 10px 28px rgba(8,28,41,.28),0 2px 6px rgba(8,28,41,.18);font:400 13px/1.5 Inter,'Segoe UI',Arial,sans-serif;pointer-events:auto}
#ttPop[hidden]{display:none}
#ttPop b.tt-t{display:block;font:700 13.5px/1.3 Montserrat,Inter,Arial,sans-serif;margin:0 0 5px;color:#fff}
#ttPop .tt-b{color:#dbe6ee}
#ttPop .tt-ar{position:absolute;width:12px;height:12px;background:#0C2839;transform:rotate(45deg)}
#ttPop.below .tt-ar{top:-6px}
#ttPop.above .tt-ar{bottom:-6px}
`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  const pop = document.createElement('div');
  pop.id = 'ttPop';
  pop.hidden = true;
  pop.setAttribute('role', 'tooltip');
  pop.innerHTML = '<span class="tt-ar"></span><b class="tt-t"></b><div class="tt-b"></div>';
  document.body.appendChild(pop);
  let cur = null;

  function place(icon) {
    const ir = icon.getBoundingClientRect();
    const host = icon.closest('.smtc, .smkpi, .card') || icon;
    const hr = host.getBoundingClientRect();
    pop.hidden = false;
    const pw = pop.offsetWidth;
    const ph = pop.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const iconCx = ir.left + ir.width / 2;
    let left = iconCx - pw / 2;
    left = Math.max(8, Math.min(vw - pw - 8, left));
    if (iconCx < left + 18) left = Math.max(8, iconCx - 18);
    if (iconCx > left + pw - 18) left = Math.min(vw - pw - 8, iconCx - pw + 18);
    let top = hr.bottom + 10;
    let cls = 'below';
    if (top + ph > vh - 8 && hr.top - ph - 10 > 8) {
      top = hr.top - ph - 10;
      cls = 'above';
    }
    pop.style.left = left + 'px';
    pop.style.top = Math.max(8, Math.min(vh - ph - 8, top)) + 'px';
    pop.classList.remove('below', 'above');
    pop.classList.add(cls);
    const ar = pop.querySelector('.tt-ar');
    ar.style.left = '0px';
    const box = ar.getBoundingClientRect();
    const nudge = iconCx - (box.left + box.width / 2);
    ar.style.left = Math.max(8, Math.min(pw - 20, nudge)) + 'px';
  }

  function show(icon) {
    const tip = icon._tip;
    if (!tip) return;
    if (cur && cur !== icon) {
      cur.classList.remove('on');
      cur.setAttribute('aria-expanded', 'false');
    }
    cur = icon;
    icon.classList.add('on');
    icon.setAttribute('aria-expanded', 'true');
    pop.querySelector('.tt-t').textContent = tip[0];
    pop.querySelector('.tt-b').textContent = tip[1];
    place(icon);
  }

  function hide() {
    pop.hidden = true;
    pop.classList.remove('below', 'above');
    if (cur) {
      cur.classList.remove('on');
      cur.setAttribute('aria-expanded', 'false');
    }
    cur = null;
  }

  function toggle(icon) {
    if (cur === icon && !pop.hidden) hide();
    else show(icon);
  }

  function addIcon(host, tip, opt) {
    if (!host || host.querySelector('.tt-i')) return;
    host.classList.add('tt-host');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tt-i' + (opt && opt.inset ? ' inset' : '');
    b.textContent = 'ⓘ';
    b.setAttribute('aria-label', 'Тайлбар: ' + tip[0]);
    b.setAttribute('aria-expanded', 'false');
    b._tip = tip;
    const halt = (e) => e.stopPropagation();
    b.addEventListener('pointerdown', halt);
    b.addEventListener('mousedown', halt);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (e.detail === 0) return;
      toggle(b);
    });
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      if (e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      toggle(b);
    });
    if (opt && opt.tc) {
      const row = host.querySelector('.n');
      const idx = row && row.querySelector('span');
      if (row && idx) row.insertBefore(b, idx);
      else host.appendChild(b);
    } else host.appendChild(b);
  }

  document.addEventListener('click', (e) => {
    if (!cur || pop.hidden) return;
    if (e.target.closest('.tt-i, #ttPop')) return;
    hide();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', () => { if (cur) place(cur); }, true);
  window.addEventListener('resize', hide);

  function decorate() {
    const body = document.getElementById('smBody');
    if (!body || body.hidden) return;
    const k = document.querySelectorAll('#smKpis .smkpi');
    ['kSamples', 'kRecs', 'kQc', 'kLast'].forEach((key, i) => addIcon(k[i], T[key]));
    document.querySelectorAll('#smTests .smtc').forEach((c) => {
      const n = (c.querySelector('.n b') || {}).textContent || '';
      addIcon(c, testTip(n.trim()), { tc: true });
    });
    const cardOf = (id) => { const e = document.getElementById(id); return e ? e.closest('.card') : null; };
    addIcon(cardOf('smWeek'), T.week, { inset: true });
    addIcon(cardOf('smNotes'), T.notes, { inset: true });
    addIcon(cardOf('smHm'), T.heatmap, { inset: true });
    addIcon(cardOf('smTbl'), T.table, { inset: true });
  }

  let q = null;
  const root = document.getElementById('p-sum');
  if (root) {
    new MutationObserver(() => { clearTimeout(q); q = setTimeout(decorate, 40); }).observe(root, { childList: true, subtree: true });
  }
  decorate();
  window.TT = { show: show, hide: hide, decorate: decorate, testTip: testTip };
})();
