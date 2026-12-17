# -*- coding: utf-8 -*-
"""Тайлан гаргах: Excel тайлан, LAB error list-д бичих, эх файлыг тэмдэглэх."""
from __future__ import annotations

import datetime as _dt
import os
import shutil

import openpyxl
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from .config import TESTS
from .util import MONTH_MN

SEV_MN = {"critical": "НОЦТОЙ", "error": "Алдаа", "warning": "Анхаарах", "info": "Мэдээлэл"}
SEV_FILL = {
    "critical": PatternFill("solid", fgColor="C00000"),
    "error": PatternFill("solid", fgColor="FFC7CE"),
    "warning": PatternFill("solid", fgColor="FFEB9C"),
    "info": PatternFill("solid", fgColor="DDEBF7"),
}
SEV_FONT = {"critical": Font(color="FFFFFF", bold=True)}
HDR_FILL = PatternFill("solid", fgColor="1F4E79")
HDR_FONT = Font(color="FFFFFF", bold=True, size=10)
THIN = Side(style="thin", color="B0B0B0")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

COLUMNS = [
    ("Хүндрэл", lambda f: SEV_MN.get(f["severity"], f["severity"]), 10),
    ("Туршилт", lambda f: f["test_name"], 12),
    ("Цооног", lambda f: f.get("hole", ""), 14),
    ("SAM_ID", lambda f: f.get("sam_id", ""), 22),
    ("LAB_ID", lambda f: f.get("lab_id", ""), 12),
    ("Огноо", lambda f: f.get("date", ""), 11),
    ("Сар", lambda f: f.get("month", ""), 9),
    ("Excel мөр", lambda f: f.get("excel_row", ""), 9),
    ("Нүд", lambda f: f.get("cell", ""), 8),
    ("Багана", lambda f: f.get("column", ""), 13),
    ("Код", lambda f: f["rule"], 13),
    ("Алдааны төрөл", lambda f: f["title"], 34),
    ("Тайлбар", lambda f: f["detail"], 70),
    ("Excel утга", lambda f: f.get("value", ""), 14),
    ("Байх ёстой", lambda f: f.get("expected", ""), 14),
    ("Засах арга", lambda f: f.get("fix", ""), 45),
    ("Эх сурвалж", lambda f: f.get("source", ""), 26),
    ("Гүйцэтгэсэн", lambda f: f.get("tested", ""), 16),
    ("Хянасан", lambda f: f.get("checked", ""), 16),
    ("Файл", lambda f: f.get("file", ""), 22),
]


def write_report(findings, out_path, summary=None, meta=None, title="Лабораторийн өгөгдлийн алдааны тайлан"):
    wb = openpyxl.Workbook()

    # ---- Хураангуй ----
    ws = wb.active
    ws.title = "Хураангуй"
    ws["A1"] = title
    ws["A1"].font = Font(bold=True, size=14)
    r = 3
    if meta:
        for k, label in (("generated", "Үүсгэсэн"), ("root", "Хавтас"),
                         ("seconds", "Боловсруулалт (сек)"), ("raw_files", "Түүхий файл"),
                         ("chart_files", "Chart файл")):
            if k in meta:
                ws.cell(r, 1, label).font = Font(bold=True)
                ws.cell(r, 2, meta[k])
                r += 1
        r += 1
    if summary:
        ws.cell(r, 1, "Хүндрэлээр").font = Font(bold=True, size=12); r += 1
        for sev in ("critical", "error", "warning", "info"):
            if summary["by_severity"].get(sev):
                ws.cell(r, 1, SEV_MN[sev]); ws.cell(r, 2, summary["by_severity"][sev])
                ws.cell(r, 1).fill = SEV_FILL[sev]
                r += 1
        r += 1
        ws.cell(r, 1, "Туршилтаар").font = Font(bold=True, size=12); r += 1
        ws.cell(r, 1, "Туршилт").font = Font(bold=True)
        ws.cell(r, 2, "Мөр").font = Font(bold=True)
        ws.cell(r, 3, "Ноцтой").font = Font(bold=True)
        ws.cell(r, 4, "Алдаа").font = Font(bold=True)
        ws.cell(r, 5, "Анхаарах").font = Font(bold=True)
        r += 1
        for t, c in sorted(summary["by_test"].items()):
            ws.cell(r, 1, TESTS[t][2] if t in TESTS else t)
            ws.cell(r, 2, summary.get("rows_by_test", {}).get(t, ""))
            ws.cell(r, 3, c.get("critical", 0))
            ws.cell(r, 4, c.get("error", 0))
            ws.cell(r, 5, c.get("warning", 0))
            r += 1
        r += 1
        ws.cell(r, 1, "Дүрмээр (олноос цөөн)").font = Font(bold=True, size=12); r += 1
        for code, n in summary["by_rule"]:
            ws.cell(r, 1, code); ws.cell(r, 2, n); r += 1
    ws.column_dimensions["A"].width = 42
    ws.column_dimensions["B"].width = 40
    for c in "CDE":
        ws.column_dimensions[c].width = 12

    # ---- Ноцтой алдаа ----
    crit = [f for f in findings if f["severity"] == "critical"]
    if crit:
        _sheet(wb, "НОЦТОЙ алдаа", crit)

    # ---- Бүх алдаа ----
    _sheet(wb, "Бүх алдаа", findings)

    # ---- Дүрмийн лавлах ----
    from .rules import RULES
    rs = wb.create_sheet("Дүрмийн лавлах")
    for j, h in enumerate(("Код", "Хүндрэл", "Бүлэг", "Тайлбар", "Илэрсэн тоо"), start=1):
        c = rs.cell(1, j, h)
        c.fill = HDR_FILL
        c.font = HDR_FONT
    counts = {}
    for f in findings:
        counts[f["rule"]] = counts.get(f["rule"], 0) + 1
    for i, (code, info) in enumerate(sorted(RULES.items(),
                                            key=lambda kv: (-counts.get(kv[0], 0), kv[0])), start=2):
        rs.cell(i, 1, code)
        rs.cell(i, 2, SEV_MN.get(info["severity"], info["severity"]))
        rs.cell(i, 3, info["group"])
        rs.cell(i, 4, info["title"])
        rs.cell(i, 5, counts.get(code, 0))
        rs.cell(i, 2).fill = SEV_FILL.get(info["severity"], SEV_FILL["info"])
    for col, w in (("A", 15), ("B", 11), ("C", 20), ("D", 60), ("E", 12)):
        rs.column_dimensions[col].width = w
    rs.freeze_panes = "A2"

    # ---- Хамрах хүрээ: шалгалт тус бүр хэдэн мөрөнд хийгдсэн / алгассан ----
    cov = (meta or {}).get("coverage") or []
    if cov:
        cs = wb.create_sheet("Хамрах хүрээ")
        for j, h in enumerate(("Туршилт", "Шалгалт", "Хийгдсэн", "Алгассан (өгөгдөл/талбар уншигдаагүй)", "Хийгдсэн %"), start=1):
            c = cs.cell(1, j, h)
            c.fill = HDR_FILL
            c.font = HDR_FONT
            c.alignment = Alignment(wrap_text=True, vertical="center")
        for i, x in enumerate(cov, start=2):
            cs.cell(i, 1, TESTS[x["test"]][3] if x["test"] in TESTS else x["test"])
            cs.cell(i, 2, x["check"])
            cs.cell(i, 3, x["done"])
            cs.cell(i, 4, x["skipped"])
            c = cs.cell(i, 5, "=IF(C%d+D%d=0,\"\",C%d/(C%d+D%d))" % (i, i, i, i, i))
            c.number_format = "0%"
            if x["skipped"]:
                cs.cell(i, 4).fill = SEV_FILL["warning"]
        for col, w in (("A", 12), ("B", 38), ("C", 11), ("D", 20), ("E", 11)):
            cs.column_dimensions[col].width = w
        cs.freeze_panes = "A2"
    errs = (meta or {}).get("extra_errors") or []
    if errs:
        es = wb.create_sheet("Програмын алдаа")
        for i, e in enumerate(errs, start=1):
            es.cell(i, 1, e)

    # ---- Туршилт тус бүрээр ----
    for t in sorted({f["test"] for f in findings}):
        name = (TESTS[t][3] if t in TESTS else t)[:28]
        _sheet(wb, name, [f for f in findings if f["test"] == t])

    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    wb.save(out_path)
    return out_path


def _sheet(wb, name, findings):
    ws = wb.create_sheet(name[:31])
    for j, (h, _fn, w) in enumerate(COLUMNS, start=1):
        c = ws.cell(1, j, h)
        c.fill = HDR_FILL
        c.font = HDR_FONT
        c.alignment = Alignment(vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(j)].width = w
    for i, f in enumerate(findings, start=2):
        for j, (_h, fn, _w) in enumerate(COLUMNS, start=1):
            c = ws.cell(i, j, fn(f))
            c.border = BORDER
            c.alignment = Alignment(vertical="top", wrap_text=(j in (12, 13, 16)))
            if j == 1:
                c.fill = SEV_FILL.get(f["severity"], SEV_FILL["info"])
                if f["severity"] in SEV_FONT:
                    c.font = SEV_FONT[f["severity"]]
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = "A1:%s%d" % (get_column_letter(len(COLUMNS)), max(1, len(findings) + 1))
    return ws


# =================================================== LAB error list руу =====
def append_error_list(findings, error_list_path, author="QC Checker", only_errors=True, backup=True):
    """5. Lab Error Records/LAB error list.xlsx дотор тест тус бүрийн sheet-д мөр нэмнэ."""
    if not os.path.exists(error_list_path):
        raise FileNotFoundError(error_list_path)
    if backup:
        bak = error_list_path.replace(".xlsx", "_backup_%s.xlsx" % _dt.datetime.now().strftime("%Y%m%d_%H%M"))
        shutil.copy2(error_list_path, bak)
    wb = openpyxl.load_workbook(error_list_path)
    today = _dt.date.today()
    sheet_for = {}
    for t, (fname, *_rest) in TESTS.items():
        base = os.path.splitext(fname)[0]
        for sn in wb.sheetnames:
            if sn.strip().lower() == base.strip().lower():
                sheet_for[t] = sn
                break
    added = 0
    for t in sorted({f["test"] for f in findings}):
        sn = sheet_for.get(t)
        if not sn:
            continue
        ws = wb[sn]
        rows = [f for f in findings if f["test"] == t
                and (f["severity"] in ("critical", "error") or not only_errors)]
        if not rows:
            continue
        r = ws.max_row
        while r > 3 and all(ws.cell(r, c).value in (None, "") for c in range(1, 7)):
            r -= 1
        r += 1
        for f in rows:
            ws.cell(r, 1, today)
            ws.cell(r, 2, author)
            tag = "[НОЦТОЙ] " if f["severity"] == "critical" else ""
            ws.cell(r, 3, "%s%s %s | %s: %s" % (tag, f.get("lab_id", ""), f.get("column", ""),
                                                f["title"], f["detail"]))
            ws.cell(r, 4, 1)
            ws.cell(r, 5, "NO")
            ws.cell(r, 6, "")
            r += 1
            added += 1
    wb.save(error_list_path)
    return added


# ============================================ эх файлыг өнгөөр тэмдэглэх ====
MARK_FILL = {"critical": PatternFill("solid", fgColor="FF5252"),
             "error": PatternFill("solid", fgColor="FF9999"),
             "warning": PatternFill("solid", fgColor="FFE28A")}


def highlight_source(findings, entry_dir, backup=True, clear_first=True):
    """Data entry файлууд дээр алдаатай нүдийг будаж, тайлбар нэмнэ."""
    by_file = {}
    for f in findings:
        if not f.get("cell") or not f.get("file"):
            continue
        by_file.setdefault(f["file"], []).append(f)
    touched = []
    for fname, items in by_file.items():
        path = os.path.join(entry_dir, fname)
        if not os.path.exists(path):
            continue
        test = next((t for t, v in TESTS.items() if v[0] == fname), None)
        sheet = TESTS[test][1] if test else None
        if backup:
            bdir = os.path.join(entry_dir, "_QC_backup")
            os.makedirs(bdir, exist_ok=True)
            shutil.copy2(path, os.path.join(
                bdir, "%s_%s" % (_dt.datetime.now().strftime("%Y%m%d_%H%M"), fname)))
        wb = openpyxl.load_workbook(path)
        ws = wb[sheet] if sheet in wb.sheetnames else wb.active
        if clear_first:
            for row in ws.iter_rows(min_row=5):
                for c in row:
                    if c.comment and c.comment.author == "QC":
                        c.comment = None
        grouped = {}
        for f in items:
            grouped.setdefault(f["cell"], []).append(f)
        for cell, fs in grouped.items():
            try:
                c = ws[cell]
            except Exception:
                continue
            sev = "warning"
            if any(x["severity"] == "error" for x in fs):
                sev = "error"
            if any(x["severity"] == "critical" for x in fs):
                sev = "critical"
            c.fill = MARK_FILL[sev]
            text = "\n".join("[%s] %s\n%s%s" % (x["rule"], x["title"], x["detail"],
                                                 ("\n→ " + x["fix"]) if x.get("fix") else "") for x in fs)
            cm = Comment(text[:2000], "QC")
            cm.width = 420
            cm.height = 140
            c.comment = cm
        wb.save(path)
        touched.append(fname)
    return touched


def default_report_name(prefix="QC_report"):
    return "%s_%s.xlsx" % (prefix, _dt.datetime.now().strftime("%Y%m%d_%H%M"))
