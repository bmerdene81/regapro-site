# -*- coding: utf-8 -*-
"""Автомат бөглөлт.

Эх сурвалжийн эрэмбэ (дээрээс доош — дээд нь илүү найдвартай):
  1. 3. Raw Data — машины тоон экспорт  (PEAK_L, TIME_S)
  2. 4. Charts   — машины PDF тайлан    (огноо, ESEC/ETAN, CO_PRE, техникч, талбай)
  3. lith мастер — SAM_ID-аас (Excel аль хэдийн формулаар авдаг)
  4. Гар журнал  — journal_data.json-оор дамжин (сонголтоор)

Дүрэм:
  * Зөвхөн ГАРААР ШИВДЭГ баганад бичнэ. Формултай нүдэнд хэзээ ч хүрэхгүй.
  * Хүний шивсэн утгыг ХЭЗЭЭ Ч дарж бичихгүй. Зөрвөл «зөрчил» гэж бүртгэнэ.
  * Хоосон нүдийг л бөглөнө, цэнхэрээр будаж, эх сурвалжийг тайлбарт үлдээнэ.
"""
from __future__ import annotations

import datetime as _dt
import os

from .config import TESTS
from .sources import get_chart, get_raw
from .util import as_date, blank, close, load_json, num, txt

# Гараар шивдэг (формулгүй) баганууд — зөвхөн эдгээрт бичихийг зөвшөөрнө
INPUT_COLS = {
    "DENSITY":  {"TYPE", "T_DATE", "H_1", "H_2", "H_3", "D_1", "D_2", "D_3", "MASS_G", "TESTED", "CHECKED"},
    "MOIST":    {"TYPE", "T_DATE", "CON_ID", "CON_MASS", "MASS_1", "MASS_2", "TESTED", "CHECKED"},
    "SG":       {"TYPE", "T_DATE", "T_WATER", "MASS_DRY", "C_MASS", "B_MASS", "A_MASS", "TESTED", "CHECKED"},
    "TENSILE":  {"ANGLE", "T_DATE", "H_1", "H_2", "H_3", "D_1", "D_2", "D_3", "MASS_G",
                 "PEAK_L", "F_TYPE", "ANG", "TIME_S", "TESTED", "CHECKED"},
    "UCS":      {"ANGLE", "T_DATE", "H_1", "H_2", "H_3", "D_1", "D_2", "D_3", "LOAD",
                 "PEAK_L", "ESEC", "ETAN", "PO_RATIO", "F_TYPE", "TIME_S", "TESTED", "CHECKED"},
    "TRIAXIAL": {"CODE", "T_DATE", "H_1", "H_2", "H_3", "D_1", "D_2", "D_3", "LOAD", "CO_PRE",
                 "PEAK_L", "ESEC", "ETAN", "PO_RATIO", "F_TYPE", "TIME_S", "TESTED", "CHECKED"},
    "SHEAR":    {"TEST_DATE", "JOINT_ANG", "NOTE", "JR", "DIA_1", "DIA_2",
                 "N1_LOAD", "N1_PEAK_L", "N1_RES_L", "N2_LOAD", "N2_PEAK_L", "N2_RES_L",
                 "N3_LOAD", "N3_PEAK_L", "N3_RES_L", "APP_CO", "ANG_SH", "RES_CO", "ANG_RES",
                 "TESTED", "CHECKED"},
    "SLAKE":    {"TYPE", "T_DATE", "PAN_ID", "TEMP_W", "MASS_C", "MASS_A", "MASS_B",
                 "MASS_W1", "MASS_W2", "DUR_TYPE", "TESTED", "CHECKED"},
    "MSENS":    {"TYPE", "T_DATE", "PAN_ID", "TEMP_W", "W_APP_NOTE", "NOTE_TALUS", "NOTE_CRACKING",
                 "NOTE_BREAK", "RATE_W", "RATE_TALUS", "RATE_CRACK", "RATE_BREAK", "TESTED", "CHECKED"},
}

SRC_RAW = "Түүхий өгөгдөл"
SRC_CHART = "Chart (PDF)"
SRC_JOURNAL = "Гар журнал"


class Proposal(dict):
    """Нэг нүдэнд тавьж буй санал."""


def _p(test, row, col, value, source, detail="", conf=1.0, action="", current=None):
    return Proposal(test=test, test_name=TESTS[test][3], lab_id=row.lab_id, sam_id=row.sam_id,
                    hole=row.hole, excel_row=row.excel_row, cell=row.cell(col) or "",
                    file=row.filename, column=col, value=value, current=current,
                    source=source, detail=detail, conf=round(float(conf), 3), action=action)


# ------------------------------------------------------- эх сурвалжаас утга --
def from_raw(ctx, test, row):
    """Түүхий өгөгдлөөс PEAK_L, TIME_S."""
    out = {}
    paths = ctx.raw_idx.get((row.hole, test, row.key)) or []
    if not paths:
        return out
    rec = get_raw(paths[0], ctx.cache)
    if rec.get("error"):
        return out
    fn = os.path.basename(paths[0])
    if rec.get("dload_max") is not None:
        v = rec["dload_max"] * 1000.0 if test == "TENSILE" else rec["dload_max"]
        unit = "Н" if test == "TENSILE" else "кН"
        out["PEAK_L"] = (round(v, 3), SRC_RAW,
                         "%s: max %.3f − эхний %.3f = %.3f кН → %s %s"
                         % (fn, rec["load_max"], rec["load0"], rec["dload_max"], _fmt(v), unit), 1.0)
    if rec.get("t_max") is not None:
        out["TIME_S"] = (rec["t_max"], SRC_RAW, "%s: сүүлчийн Time [s]" % fn, 1.0)
    return out


def from_chart(ctx, test, row, date_order="MDY"):
    """Chart PDF-ээс огноо, модуль, тэнхлэгийн даралт, техникч."""
    out = {}
    paths = ctx.chart_idx.get((row.hole, test, row.key)) or []
    if not paths:
        return out
    ch = get_chart(paths[0], ctx.cache, date_order)
    if ch.get("error"):
        return out
    fn = os.path.basename(paths[0])
    dcol = "TEST_DATE" if test == "SHEAR" else "T_DATE"
    if ch.get("date"):
        out[dcol] = (_dt.date.fromisoformat(ch["date"]), SRC_CHART, "%s: Testing date" % fn, 0.95)
    for col, key, label in (("ESEC", "esec", "Esec*"), ("ETAN", "etan", "Etan*"),
                            ("CO_PRE", "confining", "Confining pressure")):
        if ch.get(key) is not None:
            out[col] = (ch[key], SRC_CHART, "%s: %s" % (fn, label), 1.0)
    if ch.get("technician"):
        out["TESTED"] = (ch["technician"], SRC_CHART, "%s: Technician" % fn, 0.9)
    if test == "SHEAR" and ch.get("area_mm2") is not None:
        out["AREA_XSEC"] = (ch["area_mm2"], SRC_CHART, "%s: Nominal cross-sectional area" % fn, 1.0)
    return out


def from_journal(journal, test, row):
    """journal_data.json-оос (гар журналыг уншсан үр дүн).

    Формат:
      {"UCS": {"25171_191": {"H_1": {"value": 126.57, "conf": 0.97, "page": "...pdf#3"}}}}
    """
    out = {}
    if not journal:
        return out
    rec = (journal.get(test) or {}).get(row.lab_id) or (journal.get(test) or {}).get(row.key)
    if not rec:
        return out
    for col, item in rec.items():
        if isinstance(item, dict):
            v, c, pg = item.get("value"), item.get("conf", 0.8), item.get("page", "")
        else:
            v, c, pg = item, 0.8, ""
        if v is None:
            continue
        out[col] = (v, SRC_JOURNAL, pg or "гар журнал", c)
    return out


# ------------------------------------------------------------------ үндсэн --
def build(ctx, only_tests=None, journal_path=None, min_conf=0.0):
    """Бүх дээжийн саналыг бүрдүүлнэ."""
    cfg = ctx.cfg
    journal = load_json(journal_path, {}) if journal_path else {}
    props = []
    for test in (only_tests or list(TESTS.keys())):
        d = ctx.data.get(test)
        if not d or d.get("error"):
            continue
        allowed = INPUT_COLS.get(test, set())
        for row in d["rows"]:
            if row.get("__orphan__"):
                continue
            found = {}
            # эрэмбэ: журнал → chart → raw  (сүүлд бичсэн нь давамгайлна)
            for src in (from_journal(journal, test, row),
                        from_chart(ctx, test, row, cfg["locale_date_order"]),
                        from_raw(ctx, test, row)):
                found.update(src)
            for col, (val, source, detail, conf) in found.items():
                if col not in allowed or col not in row.col_index:
                    continue
                if conf < min_conf:
                    continue
                cur = row.get(col)
                action, current = _decide(cfg, test, col, cur, val)
                props.append(_p(test, row, col, val, source, detail, conf, action, current))
    return props


def _decide(cfg, test, col, cur, val):
    """FILL (хоосон) / OK (таарч байна) / CONFLICT (зөрсөн)."""
    if blank(cur):
        return "FILL", ""
    a, b = num(cur), num(val)
    if a is not None and b is not None:
        tol = _tol(cfg, test, col, b)
        return ("OK" if close(a, b, abs_tol=tol) else "CONFLICT"), a
    da, _ = as_date(cur, cfg["locale_date_order"])
    db, _ = as_date(val, cfg["locale_date_order"])
    if da and db:
        return ("OK" if da == db else "CONFLICT"), da.isoformat()
    sa, sb = txt(cur).strip().lower(), txt(val).strip().lower()
    if sa and sb:
        return ("OK" if sa.replace(" ", "") == sb.replace(" ", "") else "CONFLICT"), txt(cur)
    return "CONFLICT", txt(cur)


def _tol(cfg, test, col, value):
    if col == "PEAK_L":
        t = cfg.tol("peak_kn_tensile" if test == "TENSILE" else "peak_kn", 0.06)
        return t * 1000 if test == "TENSILE" else t
    if col in ("TIME_S",):
        return cfg.tol("time_s", 1.6)
    if col in ("ESEC", "ETAN"):
        return cfg.tol("pdf_modulus", 0.2)
    if col == "CO_PRE":
        return 0.05
    if col == "AREA_XSEC":
        return 1.0
    return abs(value) * 0.002 if value else 0.001


# -------------------------------------------------------------- бичих хэсэг --
def apply(props, entry_dir, only_actions=("FILL",), backup=True):
    """Саналуудыг Excel рүү бичнэ. Анхдагчаар зөвхөн ХООСОН нүдийг бөглөнө."""
    import openpyxl
    from openpyxl.comments import Comment
    from openpyxl.styles import PatternFill

    fill = PatternFill("solid", fgColor="CCE5FF")   # цайвар цэнхэр = автомат
    by_file = {}
    for p in props:
        if p["action"] in only_actions and p["cell"]:
            by_file.setdefault(p["file"], []).append(p)

    written, skipped = [], []
    for fname, items in by_file.items():
        path = os.path.join(entry_dir, fname)
        if not os.path.exists(path):
            continue
        test = next((t for t, v in TESTS.items() if v[0] == fname), None)
        sheet = TESTS[test][1] if test else None
        if backup:
            import shutil
            bdir = os.path.join(entry_dir, "_QC_backup")
            os.makedirs(bdir, exist_ok=True)
            shutil.copy2(path, os.path.join(
                bdir, "%s_autofill_%s" % (_dt.datetime.now().strftime("%Y%m%d_%H%M"), fname)))
        try:
            wb = openpyxl.load_workbook(path)
        except Exception as exc:
            skipped.append((fname, str(exc)))
            continue
        ws = wb[sheet] if sheet in wb.sheetnames else wb.active
        n = 0
        for p in items:
            try:
                c = ws[p["cell"]]
            except Exception:
                continue
            if c.value not in (None, ""):      # хамгаалалт: дахин шалгана
                continue
            c.value = p["value"]
            c.fill = fill
            cm = Comment("Автоматаар бөглөв\nЭх сурвалж: %s\n%s\nОгноо: %s"
                         % (p["source"], p["detail"], _dt.datetime.now().strftime("%Y-%m-%d %H:%M")),
                         "QC autofill")
            cm.width, cm.height = 380, 110
            c.comment = cm
            n += 1
        try:
            wb.save(path)
            written.append((fname, n))
        except PermissionError:
            skipped.append((fname, "Файл Excel дээр нээлттэй байна — хаагаад дахин оролдоно уу"))
        except Exception as exc:
            skipped.append((fname, str(exc)))
    return written, skipped


# ------------------------------------------------------------------ тайлан --
ACT_MN = {"FILL": "Бөглөнө (хоосон)", "OK": "Таарч байна", "CONFLICT": "ЗӨРЧИЛ"}


def write_proposal(props, out_path, meta=None):
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    HDR = PatternFill("solid", fgColor="1F4E79")
    HF = Font(color="FFFFFF", bold=True, size=10)
    COLOR = {"FILL": PatternFill("solid", fgColor="CCE5FF"),
             "OK": PatternFill("solid", fgColor="E2EFDA"),
             "CONFLICT": PatternFill("solid", fgColor="FFC7CE")}
    cols = [("Үйлдэл", "action", 17), ("Туршилт", "test_name", 12), ("Цооног", "hole", 14),
            ("LAB_ID", "lab_id", 12), ("Мөр", "excel_row", 7), ("Нүд", "cell", 8),
            ("Багана", "column", 12), ("Excel дээрх", "current", 15),
            ("Санал болгож буй", "value", 17), ("Эх сурвалж", "source", 16),
            ("Итгэлцүүр", "conf", 10), ("Тайлбар", "detail", 62), ("Файл", "file", 22)]

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Хураангуй"
    ws["A1"] = "Автомат бөглөлтийн санал"
    ws["A1"].font = Font(bold=True, size=14)
    r = 3
    if meta:
        for k, v in meta.items():
            ws.cell(r, 1, k).font = Font(bold=True)
            ws.cell(r, 2, str(v))
            r += 1
        r += 1
    from collections import Counter
    ca = Counter(p["action"] for p in props)
    ws.cell(r, 1, "Үйлдлээр").font = Font(bold=True, size=12); r += 1
    for a in ("FILL", "OK", "CONFLICT"):
        ws.cell(r, 1, ACT_MN[a]).fill = COLOR[a]
        ws.cell(r, 2, ca.get(a, 0))
        r += 1
    r += 1
    ws.cell(r, 1, "Туршилт / багана").font = Font(bold=True, size=12); r += 1
    cb = Counter((p["test_name"], p["column"], p["action"]) for p in props)
    for (tn, col, a), n in sorted(cb.items()):
        ws.cell(r, 1, "%s · %s" % (tn, col)); ws.cell(r, 2, ACT_MN[a]); ws.cell(r, 3, n)
        ws.cell(r, 2).fill = COLOR[a]
        r += 1
    ws.column_dimensions["A"].width = 36
    ws.column_dimensions["B"].width = 20
    ws.column_dimensions["C"].width = 10

    for name, subset in (("Бөглөх", [p for p in props if p["action"] == "FILL"]),
                         ("ЗӨРЧИЛ", [p for p in props if p["action"] == "CONFLICT"]),
                         ("Таарсан", [p for p in props if p["action"] == "OK"])):
        s = wb.create_sheet(name)
        for j, (h, _k, w) in enumerate(cols, 1):
            c = s.cell(1, j, h); c.fill = HDR; c.font = HF
            s.column_dimensions[get_column_letter(j)].width = w
        for i, p in enumerate(subset, 2):
            for j, (_h, k, _w) in enumerate(cols, 1):
                v = p.get(k, "")
                cc = s.cell(i, j, v if not isinstance(v, (dict, list)) else str(v))
                cc.alignment = Alignment(vertical="top", wrap_text=(k == "detail"))
                if j == 1:
                    cc.fill = COLOR.get(p["action"], COLOR["OK"])
        s.freeze_panes = "A2"
        s.auto_filter.ref = "A1:%s%d" % (get_column_letter(len(cols)), max(1, len(subset) + 1))
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    wb.save(out_path)
    return out_path


def _fmt(v):
    if isinstance(v, float):
        return ("%.4f" % v).rstrip("0").rstrip(".")
    return str(v)
