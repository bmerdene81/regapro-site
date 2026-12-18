/* ETT — зүүн самбарын цооногийн жагсаалт (лабын хуудасны загвараар).
   Хайлт, «Олноор сонгох» товч, «Бүх цооног» мөр, нэгээр/олноор сонгох.
   Сонголтыг хуудасны «хасагдсан цооног» (exclude Set) хэлбэрээр хадгална.
   ETTHolePick.render(box, { items:[{key,label,dot,dotCss,dotBorder,meta,title,lab}], ex:Set, onChange(), lang, id }) */
(function () {
  'use strict';
  const TX = {
    mn: { all: 'Бүх цооног', find: 'Цооног хайх…', multi: 'Олноор сонгох', none: 'Олдсонгүй', lab: 'Зөвхөн лаб' },
    en: { all: 'All holes', find: 'Find a hole…', multi: 'Select several', none: 'No match', lab: 'Lab only' }
  };
  const CSS = [
    '.ehp-find{display:block;width:100%;min-height:30px;padding:4px 8px;border:1px solid #cfd8e0;border-radius:8px;font-size:12.5px;margin:0 0 6px;background:#fff;color:inherit;box-sizing:border-box}',
    '.ehp-multi{display:flex;align-items:center;gap:8px;border:0;background:none;padding:2px 0;margin:0 0 6px;font-size:12px;color:var(--ink-2,#4a5560);cursor:pointer;min-height:0;font-family:inherit}',
    '.ehp-multi i,.ehp-cb{width:15px;height:15px;border:1.5px solid #8a99a6;border-radius:3px;background:#fff;position:relative;flex:none;box-sizing:border-box;display:inline-block}',
    '.ehp-multi[aria-checked="true"] i,.ehp-cb.on,.ehp-cb.mid{background:var(--navy-700,#1f3a5f);border-color:var(--navy-700,#1f3a5f)}',
    '.ehp-multi[aria-checked="true"] i::after,.ehp-cb.on::after{content:"";position:absolute;left:4px;top:1px;width:4px;height:8px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg)}',
    '.ehp-cb.mid::after{content:"";position:absolute;left:2px;top:5px;width:8px;height:2px;background:#fff}',
    '.ehp-list .ehp-cb{display:none}.ehp-list.multi .ehp-cb{display:inline-block}',
    '.ehp-list{max-height:320px;overflow:auto}',
    '.ehp-row{display:flex;align-items:center;gap:6px;padding:4px 6px 4px 5px;font-size:13px;cursor:pointer;border-radius:6px;border-left:3px solid transparent;user-select:none}',
    '.ehp-row:hover{background:#f3f6f8}',
    '.ehp-row:focus-visible,.ehp-multi:focus-visible{outline:2px solid var(--navy-600,#2b5a8a);outline-offset:-2px}',
    '.ehp-row.on{background:#e6eff8;color:var(--navy-700,#1f3a5f);border-left-color:var(--navy-700,#1f3a5f);border-radius:0 6px 6px 0;font-weight:600}',
    '.ehp-row .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.ehp-row .dot{width:7px;height:7px;border-radius:50%;flex:none;box-sizing:border-box}',
    '.ehp-row .meta{font-size:11.5px;color:var(--ink-3,#6b7680);font-weight:400;font-variant-numeric:tabular-nums;min-width:30px;text-align:right;white-space:nowrap}',
    '.ehp-row .tag{font-size:10px;font-weight:500;color:#854F0B;margin-left:4px}',
    '.ehp-row.all{font-weight:600;border-bottom:1px solid var(--line,#e3e8ec);border-radius:6px 6px 0 0;margin-bottom:2px}',
    '.ehp-row.all.on{border-radius:0 6px 0 0}',
    '.ehp-row.hide{display:none}',
    '.ehp-sep{border-top:1px solid var(--line,#e3e8ec);margin:4px 2px}',
    '.ehp-none{font-size:12px;color:var(--ink-3,#6b7680);padding:6px}',
    'body.dark .ehp-find,html.dark .ehp-find{background:transparent;border-color:#3a4652}',
    'body.dark .ehp-row:hover,html.dark .ehp-row:hover{background:rgba(255,255,255,.06)}',
    'body.dark .ehp-row.on,html.dark .ehp-row.on{background:rgba(120,170,230,.16);color:#cfe1f5;border-left-color:#7fb0e6}'
  ].join('\n');
  function css() { if (document.getElementById('ehp-css')) return; const s = document.createElement('style'); s.id = 'ehp-css'; s.textContent = CSS; document.head.appendChild(s); }
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const mk = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const QUERY = {};

  function render(box, o) {
    css();
    const T = TX[o.lang === 'en' ? 'en' : 'mn'];
    const id = o.id || 'holes';
    const items = o.items || [];
    const ex = o.ex;
    const keys = items.map((x) => x.key);
    const inc = keys.filter((k) => !ex.has(k));
    let multi = ss.get('ehp-multi-' + id) === '1';
    if (!multi && inc.length > 1 && inc.length < keys.length) multi = true;   // олон сонголт үлдсэн бол олноор горимд харуулна
    box.innerHTML = '';
    const find = mk('input', 'ehp-find', box); find.type = 'search'; find.placeholder = T.find; find.setAttribute('aria-label', T.find); find.value = QUERY[id] || '';
    const mb = mk('button', 'ehp-multi', box); mb.type = 'button'; mb.setAttribute('role', 'switch'); mb.setAttribute('aria-checked', String(multi));
    mk('i', null, mb).setAttribute('aria-hidden', 'true'); mk('span', null, mb, T.multi);
    const list = mk('div', 'ehp-list' + (multi ? ' multi' : ''), box); list.setAttribute('role', 'listbox'); if (multi) list.setAttribute('aria-multiselectable', 'true');
    const fire = () => { if (o.onChange) o.onChange(); };
    const setOnly = (k) => { ex.clear(); keys.forEach((x) => { if (x !== k) ex.add(x); }); };

    const allOn = inc.length === keys.length;
    const ar = mk('div', 'ehp-row all' + (allOn ? ' on' : ''), list); ar.tabIndex = 0; ar.setAttribute('role', 'option'); ar.setAttribute('aria-selected', String(allOn));
    mk('span', 'ehp-cb' + (allOn ? ' on' : inc.length ? ' mid' : ''), ar).setAttribute('aria-hidden', 'true');
    mk('span', 'nm', ar, T.all);
    mk('span', 'meta', ar, multi && !allOn ? inc.length + '/' + keys.length : String(keys.length));
    const pickAll = () => { if (multi && allOn) keys.forEach((k) => ex.add(k)); else ex.clear(); fire(); };
    ar.addEventListener('click', pickAll);
    ar.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickAll(); } });

    const rows = [];
    let sepDone = false;
    items.forEach((it) => {
      if (it.lab && !sepDone) { mk('div', 'ehp-sep', list).title = T.lab; sepDone = true; }
      const on = !ex.has(it.key);
      const hl = multi ? on : (!allOn && on);
      const r = mk('div', 'ehp-row' + (hl ? ' on' : ''), list); r.tabIndex = 0; r.setAttribute('role', 'option'); r.setAttribute('aria-selected', String(hl));
      if (it.title) r.title = it.title;
      mk('span', 'ehp-cb' + (on ? ' on' : ''), r).setAttribute('aria-hidden', 'true');
      if (it.dot || it.dotCss || it.dotBorder) { const d = mk('span', 'dot', r); if (it.dotCss) d.style.background = it.dotCss; else d.style.background = it.dot || 'transparent'; if (it.dotBorder) d.style.border = it.dotBorder; }
      const nm = mk('span', 'nm', r, it.label);
      if (it.lab) mk('span', 'tag', nm, 'лаб');
      if (it.meta != null && it.meta !== '') mk('span', 'meta', r, it.meta);
      const pick = () => {
        if (multi) { if (ex.has(it.key)) ex.delete(it.key); else ex.add(it.key); }
        else if (!allOn && inc.length === 1 && inc[0] === it.key) ex.clear();   // дахин дарвал «Бүх цооног» руу буцна
        else setOnly(it.key);
        fire();
      };
      r.addEventListener('click', pick);
      r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      rows.push({ r, s: (String(it.label) + ' ' + it.key).toLowerCase() });
    });
    const none = mk('div', 'ehp-none', list, T.none); none.hidden = true;
    const filt = () => {
      const q = find.value.trim().toLowerCase(); QUERY[id] = find.value;
      let n = 0; rows.forEach(({ r, s }) => { const h = q && !s.includes(q); r.classList.toggle('hide', !!h); if (!h) n++; });
      none.hidden = !(q && n === 0);
    };
    find.addEventListener('input', filt); filt();
    mb.addEventListener('click', () => {
      const next = !multi; ss.set('ehp-multi-' + id, next ? '1' : '0');
      if (!next) { const cur = keys.filter((k) => !ex.has(k)); if (cur.length !== 1) ex.clear(); }   // нэгээр горимд: нэг л үлдсэн бол хадгална, үгүй бол бүгд
      fire();
      setTimeout(() => { const b = box.querySelector('.ehp-multi'); if (b) b.focus(); }, 0);
    });
  }
  window.ETTHolePick = { render };
})();
