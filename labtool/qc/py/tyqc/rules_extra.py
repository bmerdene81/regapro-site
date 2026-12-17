# -*- coding: utf-8 -*-
"""Нэмэлт шалгалтууд (2026-09).

  check_sdate_cross  — S_DATE файл хооронд (олонхийн утгыг «байх ёстой» болгоно)
  check_geom_cross   — нэг дээжийн H/D/масс Density ↔ Tensile/UCS/Triaxial (chart-аар аль нь зөвийг шийднэ)
  check_xlinks       — гадаад холбоос (VLOOKUP [1]…) хуучирсан/тасарсан, A/B/C буруу дээжээс авсан
  check_missing      — туршилтын иж бүрдэл (Triaxial → Density/Moisture/SG; D/M/S гурвал)
  check_hardcode     — томьёотой баганад тогтмол утга (томьёо устсан)
"""
from __future__ import annotations

import re
from collections import Counter, defaultdict

from . import rules as R
from .config import TESTS
from .entry import read_formula_map
from .sources import get_chart
from .util import as_date, blank, close, is_err, num, txt


def _rows(ctx, test):
    return [r for r in ctx.data.get(test, {}).get("rows", []) if not r.get("__orphan__")]


def _f(v):
    return R._fmt(v)


def _fmap(ctx, test):
    """Томьёоны зураглалыг нэг удаа уншиж хадгална."""
    cache = getattr(ctx, "_fmap_cache", None)
    if cache is None:
        cache = ctx._fmap_cache = {}
    if test not in cache:
        d = ctx.data.get(test) or {}
        try:
            cache[test] = read_formula_map(d["path"], d["sheet"]) if d.get("path") and d.get("sheet") else None
        except Exception:
            cache[test] = None
    return cache[test]


# ============================================================ S_DATE ========
def check_sdate_cross(ctx):
    order = ctx.cfg["locale_date_order"]
    by = defaultdict(list)
    blanks = defaultdict(list)
    for test in ctx.data:
        for r in _rows(ctx, test):
            if not r.sam_id or not R.is_borehole_sample(r.sam_id):
                continue
            if "S_DATE" in r.col_index and blank(r.get("S_DATE")):
                blanks[r.sam_id].append(r)
                continue
            d, _ = as_date(r.get("S_DATE"), order)
            if d:
                by[r.sam_id].append((d, r))
    for sid, rows in blanks.items():
        c = Counter(d for d, _ in by.get(sid, []))
        if not c:
            continue
        best = c.most_common(1)[0][0]
        for r in rows:
            ctx.add(r, R.E_XSDATE, "S_DATE хоосон, харин бусад мөр/файлд %s." % best.isoformat(),
                    column="S_DATE", value="", expected=best.isoformat(),
                    fix="S_DATE-г %s болгох" % best.isoformat())
    for sid, items in by.items():
        c = Counter(d for d, _ in items)
        if len(c) < 2:
            continue
        top = c.most_common(2)
        best, nb = top[0]
        clear = nb > top[1][1]
        for d, r in items:
            if d == best:
                continue
            if clear:
                files = sorted({x.filename for dd, x in items if dd == best})
                ctx.add(r, R.E_XSDATE, "S_DATE=%s, харин %s дээр %s." % (d.isoformat(), ", ".join(files), best.isoformat()),
                        column="S_DATE", value=d.isoformat(), expected=best.isoformat(), source=", ".join(files),
                        fix="S_DATE-г %s болгох (бусад файлтай ижил)" % best.isoformat())
            else:
                ctx.add(r, R.E_XSDATE, "S_DATE файл хооронд зөрсөн: %s."
                        % "; ".join("%s=%s" % (x.filename, dd.isoformat()) for dd, x in items),
                        column="S_DATE", value=d.isoformat(),
                        fix="Журналаар шалгаж бүх файлд ижил S_DATE бичих")


# ===================================================== хэмжээ файл хооронд ===
GEOM_COLS = ("H_1", "H_2", "H_3", "D_1", "D_2", "D_3")


def _chart_for(ctx, row):
    paths = ctx.chart_idx.get((row.hole, row.test, row.key)) or []
    if not paths:
        return None
    try:
        ch = get_chart(paths[0], ctx.cache, ctx.cfg["locale_date_order"])
    except Exception:
        return None
    return None if ch.get("error") else ch


def _mean(r, cols):
    v = [r.n(c) for c in cols]
    v = [x for x in v if x is not None]
    return sum(v) / len(v) if v else None


def _diffs(r, s):
    cols = list(GEOM_COLS) + (["MASS_G"] if s.test == "TENSILE" else [])
    return [(c, r.n(c), s.n(c)) for c in cols
            if r.n(c) is not None and s.n(c) is not None and abs(r.n(c) - s.n(c)) > 0.005]


def check_geom_cross(ctx):
    """Нягтыг Tensile/UCS/Triaxial-ийн аль нэг дээжин дээр хэмждэг. Хамгийн их таарсан дээжийг
    сонгож, 1–2 баганы зөрүүг (шивэлт) мэдээлнэ; 3+ багана зөрвөл өөр хэсэг гэж үзэж алгасна."""
    spec = defaultdict(list)
    for t in ("TENSILE", "UCS", "TRIAXIAL"):
        for r in _rows(ctx, t):
            spec[r.key].append(r)
    for r in _rows(ctx, "DENSITY"):
        cands = spec.get(r.key) or []
        best = min(((len(_diffs(r, s)), s) for s in cands), key=lambda x: x[0], default=(None, None))
        s = best[1]
        ok = s is not None and best[0] <= 2
        ctx.cover("DENSITY", "хэмжээ ↔ Tensile/UCS/Triaxial", ok)
        if not ok:
            continue
        diffs = _diffs(r, s)
        if not diffs:
            continue
        wrong = right = None
        ch_h = None
        if s.test in ("UCS", "TRIAXIAL") and any(c.startswith("H_") for c, _, _ in diffs):
            ch = _chart_for(ctx, s)
            if ch and ch.get("height") is not None:
                ch_h = ch["height"]
                tol = 0.5 * 10 ** -int(ch.get("height_prec") or 2) + 1e-9
                hr, hs = _mean(r, GEOM_COLS[:3]), _mean(s, GEOM_COLS[:3])
                okr = hr is not None and abs(hr - ch_h) <= tol
                oks = hs is not None and abs(hs - ch_h) <= tol
                if okr and not oks:
                    wrong, right = s, r
                elif oks and not okr:
                    wrong, right = r, s
        if wrong is None:
            ctx.add(r, R.E_XGEOM, "%s: 02_Density / %s зөрсөн — %s. Аль нь зөвийг журналаар тодруулах."
                    % (r.key, s.filename, "; ".join("%s %s ↔ %s" % (c, _f(a), _f(b)) for c, a, b in diffs)),
                    column=diffs[0][0], value=diffs[0][1], expected=diffs[0][2], source=s.filename)
            continue
        for c, a, b in diffs:
            wv, rv = wrong.n(c), right.n(c)
            ctx.add(wrong, R.E_XGEOM, "%s=%s, харин %s дээр %s. Chart-ын өндөр %s нь %s-ийн хэмжилттэй таарч байгаа тул энэ мөр буруу."
                    % (c, _f(wv), right.filename, _f(rv), _f(ch_h), right.filename),
                    column=c, value=wv, expected=rv, source="%s; chart" % right.filename,
                    fix="%s-г %s болгох (журналаар баталгаажуулах)" % (c, _f(rv)))


# ============================================================ гадаад холбоос =
# (зорилтот тест, багана, эх тест, эх багана, A/B/C ялгах хүлцэл, гараар бичсэн утгын хүлцэл)
XLINKS = (
    ("DENSITY", "MO", "MOIST", "W%", 0.05, 0.01),
    ("UCS", "Tensile_Mpa", "TENSILE", "MAX_STR", 0.005, 0.01),
)


def check_xlinks(ctx):
    for tt, col, st, scol, ktol, ctol in XLINKS:
        if tt not in ctx.data or st not in ctx.data:
            continue
        sfile = TESTS[st][0]
        first, own = {}, {}
        for s in _rows(ctx, st):
            first.setdefault(s.lab_id, s)          # VLOOKUP(LAB_ID, …, FALSE) — эхний тохирол
            own.setdefault(s.key, s)
        fm = _fmap(ctx, tt)
        rows_map = fm[0] if fm else {}   # (rows, stats, pi)
        for r in _rows(ctx, tt):
            if col not in r.col_index:
                continue
            raw = r.get(col)
            if blank(raw):
                continue
            fr, ow = first.get(r.lab_id), own.get(r.key)
            fv = fr.n(scol) if fr is not None else None
            ov = ow.n(scol) if ow is not None else None
            ctx.cover(tt, "%s ↔ %s %s" % (col, sfile, scol), fr is not None or ow is not None)
            wrong_spec = (ow is not None and fr is not None and ow is not fr and ov is not None
                          and fv is not None and abs(ov - fv) > ktol)
            if is_err(raw):
                if fv is not None:
                    ctx.add(r, R.E_XLINK, "%s=%s, гэвч %s-д «%s» мөр байна (%s=%s). Гадаад холбоос шинэчлэгдээгүй."
                            % (col, txt(raw), sfile, r.lab_id, scol, _f(fv)),
                            column=col, value=txt(raw), expected=fv, source=sfile,
                            fix="%s-ийг нээгээд Data → Edit Links → Update Values хийж хадгалах" % sfile)
                    if wrong_spec:
                        _lookupkey(ctx, r, col, fv, ov, fr, ow, sfile, scol, after_refresh=True)
                continue
            v = num(raw)
            if v is None:
                continue
            f_c = rows_map.get(r.excel_row, (set(), set()))
            if col in f_c[1]:                      # гараар бичсэн утга
                ref = ov if ov is not None else fv
                if ref is not None and abs(v - ref) > ctol:
                    ctx.add(r, R.W_XREF, "%s=%s гараар бичигдсэн, %s-д (%s) %s=%s."
                            % (col, _f(v), sfile, r.key, scol, _f(ref)),
                            column=col, value=v, expected=ref, source=sfile)
                continue
            if fv is not None and not close(v, fv, abs_tol=1e-6, rel_tol=1e-6):
                ctx.add(r, R.E_XLINK, "%s=%s, харин %s-ийн одоогийн утга %s=%s. Эх файл засагдсаны дараа холбоос шинэчлэгдээгүй."
                        % (col, _f(v), sfile, scol, _f(fv)),
                        column=col, value=v, expected=fv, source=sfile,
                        fix="%s-ийг нээгээд Data → Edit Links → Update Values хийж хадгалах" % sfile)
                continue
            if wrong_spec:
                _lookupkey(ctx, r, col, v, ov, fr, ow, sfile, scol)


def _lookupkey(ctx, r, col, got, ov, fr, ow, sfile, scol, after_refresh=False):
    what = "шинэчилсний дараа ч " if after_refresh else ""
    ctx.add(r, R.E_LOOKUPKEY,
            "%s нь %s«%s»-ийн утгыг (%s) авна; энэ дээж «%s»-ийн %s=%s. VLOOKUP зөвхөн LAB_ID-аар хайдаг тул A/B/C ялгагдахгүй."
            % (col, what, fr.key, _f(got), ow.key, scol, _f(ov)),
            column=col, value=got, expected=ov, source="%s (%s-р мөр)" % (sfile, ow.excel_row),
            fix="%s-ийн lookup түлхүүрт TYPE/CODE нэмэх (LAB_ID&TYPE), эсвэл %s-г %s болгох" % (col, col, _f(ov)))


# ============================================================ иж бүрдэл ======
DMS = ("DENSITY", "MOIST", "SG")
NO_DMS_RX = re.compile(r"(чийг|нягт|хувийн\s*жин).{0,40}боломжгүй", re.I)


def check_missing(ctx):
    if not all(t in ctx.data for t in DMS):
        return
    insp = ctx.master.get("inspect", {}) or {}
    keys = {}
    for t in DMS + ("TRIAXIAL",):
        keys[t] = {}
        for r in _rows(ctx, t):
            if r.dup or not R.is_borehole_sample(r.sam_id):
                continue
            keys[t].setdefault(r.key, r)
    holes_with = {t: {r.hole for r in keys[t].values()} for t in DMS}
    for t in DMS:
        miss = defaultdict(dict)   # (hole, base) -> {key: (ref_row, where)}
        whole = Counter()
        for src in ("TRIAXIAL",) + tuple(x for x in DMS if x != t):
            for k, r in keys[src].items():
                if k in keys[t]:
                    continue
                if NO_DMS_RX.search(insp.get(r.base_key, "") or ""):
                    continue
                if r.hole not in holes_with[t]:
                    whole[r.hole] += 1
                    continue
                miss[(r.hole, r.base_key)].setdefault(k, (r, set()))[1].add(TESTS[src][3])
        for (hole, base), items in sorted(miss.items()):
            ref = next(iter(items.values()))[0]
            codes = sorted(items)
            where = sorted(set().union(*[w for _, w in items.values()]))
            ctx.add_free(t, R.E_MISSING,
                         "%s-д %s мөр алга, харин %s дээр байна." % (TESTS[t][0], ", ".join(codes), ", ".join(where)),
                         hole=hole, sam_id=ref.sam_id, lab_id=ref.lab_id, key=base, file=TESTS[t][0],
                         value="мөр алга", expected=", ".join(codes), source=", ".join(where))
        for hole, n in whole.items():
            if n >= 10:
                ctx.add_free(t, R.E_MISSING, "«%s» цооногийн %s-ийн үр дүн огт ороогүй (%d дээж бусад файлд байна)."
                             % (hole, TESTS[t][0], n), hole=hole, file=TESTS[t][0], value="мөр алга")


# ============================================================ томьёо устсан ==
def check_hardcode(ctx, only_tests=None):
    ratio = float(ctx.cfg.get("hardcode_min_ratio", 0.6))
    minn = int(ctx.cfg.get("hardcode_min_rows", 20))
    for test, d in ctx.data.items():
        if (only_tests and test not in only_tests) or d.get("error"):
            continue
        fm = _fmap(ctx, test)
        if not fm:
            continue
        rows_map, stats, pi = fm
        rows_by_excel = {r.excel_row: r for r in d["rows"] if not r.get("__orphan__")}
        for col, (cnt, first) in sorted(pi.items()):
            r0 = rows_by_excel.get(first) or next(iter(rows_by_excel.values()), None)
            if r0 is not None and cnt >= 1:
                ctx.add(r0, R.W_PI, "«%s» баганын %d томьёонд π-ийн оронд 3.14 ашигласан (≈0.05%% алдаа)."
                        % (col, cnt), column=col, value="3.14", expected="PI()")
        skip = set(ctx.cfg.get("hardcode_ignore_cols") or ("HOLE_ID", "Hole ID"))
        fcols = [h for h in d.get("headers", []) if h and h in stats and h not in skip
                 and stats[h][1] >= minn and stats[h][0] >= ratio * stats[h][1]]
        if not fcols:
            continue
        for r in d["rows"]:
            if r.get("__orphan__"):
                continue
            _f_, consts = rows_map.get(r.excel_row, (set(), set()))
            bad = [h for h in fcols if h in consts]
            ctx.cover(test, "томьёо хадгалагдсан эсэх", True)
            if bad:
                ctx.add(r, R.E_HARDCODE, "Томьёотой байх ёстой %d багана тогтмол утгатай: %s." % (len(bad), ", ".join(bad)),
                        column=bad[0], value="тогтмол утга", expected="томьёо",
                        fix="Томьёотой мөрөөс (жишээ нь дээд мөр) %s баганын томьёог хуулж сэргээх" % ", ".join(bad))
