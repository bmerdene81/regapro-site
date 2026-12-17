# -*- coding: utf-8 -*-
"""0. Data entry доторх Excel-үүдийг унших."""
from __future__ import annotations

import os
import re
import warnings

import openpyxl

from .config import FIRST_DATA_ROW, HEADER_ROW, TESTS
from .util import blank, num, sample_id_parts, sample_key, txt

warnings.filterwarnings("ignore", category=UserWarning, module="openpyxl")

HOLE_RE = re.compile(r"^([A-Z]{2,6}BH[_\-]?\d{4,6}[A-Z]?)")
LAB_RE = re.compile(r"^(\d{5})[_\-](\d{1,4})")


class Row(dict):
    """Нэг мөр = нэг дээжийн үр дүн."""

    def __init__(self, test, sheet, excel_row, headers, values, filename):
        super().__init__()
        self.test = test
        self.sheet = sheet
        self.excel_row = excel_row
        self.filename = filename
        self.headers = headers
        for h, v in zip(headers, values):
            if h:
                self[h] = v
        self.col_index = {h: i for i, h in enumerate(headers) if h}

    # --- нийтлэг талбарууд ---
    @property
    def sam_id(self):
        return txt(self.get("SAM_ID"))

    @property
    def lab_id(self):
        return txt(self.get("LAB_ID"))

    @property
    def hole(self):
        h = txt(self.get("HOLE_ID")) or txt(self.get("Hole ID"))
        if h:
            return h
        m = HOLE_RE.match(self.sam_id)
        return m.group(1) if m else (self.sam_id.split("-")[0] if self.sam_id else "")

    @property
    def code(self):
        """Дээжийн дэд код: Triaxial-д CODE, бусад файлд TYPE (A/B/C)."""
        c = txt(self.get("CODE"))
        if c:
            return c
        t = txt(self.get("TYPE"))
        return t if re.fullmatch(r"[A-Ea-e]", t or "") else ""

    @property
    def dup(self):
        return txt(self.get("DUP"))

    @property
    def key(self):
        """Дээжийн нэгдсэн түлхүүр (raw/chart файлтай тааруулахад).

        LAB_ID нь формул тул кэш утга нь байхгүй байж болно — тэр үед
        SAM_ID-аас (WTSBH_25171-GT-006 → 25171_006) гаргаж авна.
        """
        m = LAB_RE.match(self.lab_id)
        if m:
            return sample_key(m.group(1), m.group(2), self.code, self.dup)
        p = sample_id_parts(self.sam_id)
        if p:
            return sample_key(p[1], p[3], self.code or p[4], self.dup)
        return (self.lab_id or self.sam_id) + (self.code or "")

    @property
    def base_key(self):
        m = LAB_RE.match(self.lab_id)
        if m:
            return sample_key(m.group(1), m.group(2))
        p = sample_id_parts(self.sam_id)
        if p:
            return sample_key(p[1], p[3])
        return self.lab_id or self.sam_id

    def n(self, name):
        return num(self.get(name))

    def s(self, name):
        return txt(self.get(name))

    def cell(self, name):
        """A1 хэлбэрийн хаяг (алдааг файл дээр тэмдэглэхэд)."""
        from .util import col_letter
        i = self.col_index.get(name)
        return None if i is None else "%s%d" % (col_letter(i), self.excel_row)


def _meaningful(values):
    """Загварын үлдэгдэл (0, хоосон, #VALUE!) биш бодит утгын тоо."""
    from .util import is_err
    n = 0
    for v in values:
        if blank(v) or is_err(v):
            continue
        x = num(v)
        if x is not None and x == 0:
            continue
        n += 1
    return n


def read_sheet(path, sheet_name, test):
    """Нэг sheet-ийг Row жагсаалт болгож унших."""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    if sheet_name not in wb.sheetnames:
        wb.close()
        raise KeyError("%s дотор '%s' sheet олдсонгүй" % (os.path.basename(path), sheet_name))
    ws = wb[sheet_name]
    rows = []
    headers = []
    fname = os.path.basename(path)
    for i, r in enumerate(ws.iter_rows(values_only=True), start=1):
        if i == HEADER_ROW:
            headers = [txt(v) for v in r]
            continue
        if i < FIRST_DATA_ROW:
            continue
        if not headers:
            continue
        if all(blank(v) for v in r):
            continue
        row = Row(test, sheet_name, i, headers, r, fname)
        if not row.sam_id and not row.lab_id:
            # ID байхгүй мөр: зөвхөн бодит гараар шивсэн утга байвал "өнчин мөр"
            if _meaningful(r) >= 2:
                row["__orphan__"] = True
                rows.append(row)
            continue
        rows.append(row)
    wb.close()
    return headers, rows


def read_lookup(path, sheet_name):
    """type / lith / Lists зэрэг туслах sheet-ийг багана бүрээр нь унших."""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    if sheet_name not in wb.sheetnames:
        wb.close()
        return []
    ws = wb[sheet_name]
    cols = {}
    for r in ws.iter_rows(values_only=True):
        for j, v in enumerate(r):
            if not blank(v):
                cols.setdefault(j, []).append(txt(v))
    wb.close()
    return cols


def read_lith_master(path, sheet_name="lith"):
    """lith sheet -> {SAM_ID: {...}} мастер бүртгэл."""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    if sheet_name not in wb.sheetnames:
        wb.close()
        return {}
    ws = wb[sheet_name]
    out = {}
    hdr = None
    for r in ws.iter_rows(values_only=True):
        if hdr is None:
            hdr = [txt(v).lower() for v in r]
            continue
        d = dict(zip(hdr, r))
        sid = txt(d.get("sample_id"))
        if not sid:
            continue
        out[sid] = {
            "hole": txt(d.get("hole_id")),
            "from": num(d.get("from_")),
            "to": num(d.get("to_")),
            "thk": num(d.get("thk")),
            "lab_id": txt(d.get("lab_id")),
            "lith": txt(d.get("lithology")),
        }
    wb.close()
    return out


def load_all(cfg, only_tests=None):
    """Бүх data-entry workbook-ийг унших.

    Буцаах: {test: {'rows': [...], 'headers': [...], 'path': str, 'lookup': {...}}}
    """
    data = {}
    for test, (fname, sheet, _title, _short) in TESTS.items():
        if only_tests and test not in only_tests:
            continue
        path = os.path.join(cfg.entry_dir, fname)
        if not os.path.exists(path):
            data[test] = {"error": "Файл олдсонгүй: %s" % fname, "rows": [], "headers": [], "path": path}
            continue
        try:
            headers, rows = read_sheet(path, sheet, test)
        except Exception as exc:  # pragma: no cover
            data[test] = {"error": "%s: %s" % (fname, exc), "rows": [], "headers": [], "path": path}
            continue
        data[test] = {
            "rows": rows,
            "headers": headers,
            "path": path,
            "sheet": sheet,
            "lookup": read_lookup(path, "type"),
            "mtime": os.path.getmtime(path),
        }
    return data


def read_inspection(path):
    """Sample_Inspection.xlsx → {LAB code: тэмдэглэл}. Файл/sheet байхгүй бол {}."""
    if not os.path.exists(path):
        return {}
    try:
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    except Exception:
        return {}
    ws = wb["Sample Records"] if "Sample Records" in wb.sheetnames else wb.worksheets[0]
    out, hdr = {}, None
    for r in ws.iter_rows(values_only=True):
        if hdr is None:
            cand = [txt(v).lower() for v in r]
            if "lab code" in cand and "note" in cand:
                hdr = cand
            continue
        d = dict(zip(hdr, r))
        lab = txt(d.get("lab code"))
        if lab:
            out[lab] = txt(d.get("note"))
    wb.close()
    return out


def read_formula_map(path, sheet_name):
    """Томьёотой нүдний зураглал.

    Буцаах: ({excel_row: (томьёотой баганууд, тогтмол утгатай баганууд)},
             {багана: (томьёотой, нийт)},
             {багана: (π-ийн оронд 3.14 ашигласан томьёоны тоо, жишээ мөр)})
    """
    wb = openpyxl.load_workbook(path, read_only=True, data_only=False)
    if sheet_name not in wb.sheetnames:
        wb.close()
        return {}, {}, {}
    ws = wb[sheet_name]
    headers, rows, stats, pi = [], {}, {}, {}
    for i, r in enumerate(ws.iter_rows(values_only=True), start=1):
        if i == HEADER_ROW:
            headers = [txt(v) for v in r]
            continue
        if i < FIRST_DATA_ROW or not headers:
            continue
        f, c = set(), set()
        for h, v in zip(headers, r):
            if not h or v is None or (isinstance(v, str) and not v.strip()):
                continue
            is_f = isinstance(v, str) and v.startswith("=")
            a, b = stats.get(h, (0, 0))
            stats[h] = (a + (1 if is_f else 0), b + 1)
            (f if is_f else c).add(h)
            if is_f and _PI_RE.search(v):
                n_, first = pi.get(h, (0, i))
                pi[h] = (n_ + 1, first)
        rows[i] = (f, c)
    wb.close()
    return rows, stats, pi


_PI_RE = re.compile(r"(?<![\d.])3\.14(?:15?)?(?!\d)")


def load_master(cfg):
    """Мастер лавлахууд: lith бүртгэл, хүмүүсийн нэр, цооногийн жагсаалт."""
    master = {"lith": {}, "people": set(), "holes": set(), "qc": set(), "qa": set(), "inspect": {}}
    prep = os.path.join(cfg.entry_dir, "01_Sample_prep.xlsx")
    src = prep if os.path.exists(prep) else None
    for fname in ("02_Density.xlsx", "06_UCS.xlsx", "05_Tensile.xlsx"):
        p = os.path.join(cfg.entry_dir, fname)
        if os.path.exists(p):
            master["lith"].update(read_lith_master(p))
    if src:
        lists = read_lookup(src, "Lists")
        if lists:
            master["people"] |= set(lists.get(0, [])[1:])
            master["qc"] |= set(lists.get(1, [])[1:])
            master["qa"] |= set(lists.get(2, [])[1:])
        dh = read_lookup(src, "dh_id")
        master["holes"] |= set(dh.get(0, []))
        master["lith"].update(read_lith_master(src))
    # Хэрэв Lists байхгүй бол UCS-ийн type sheet-ээс нэрсийг цуглуулна
    if not master["people"]:
        p = os.path.join(cfg.entry_dir, "06_UCS.xlsx")
        if os.path.exists(p):
            for col in read_lookup(p, "type").values():
                if any(re.match(r"^[A-Z][a-z]+.*\.[A-Z][a-z]?$", c) for c in col):
                    master["people"] |= set(col)
    master["inspect"] = read_inspection(os.path.join(cfg.entry_dir, "Sample_Inspection.xlsx"))
    master["people"] = {p for p in master["people"] if p and "." in p}
    master["holes"] = {h for h in master["holes"] if h}
    return master
