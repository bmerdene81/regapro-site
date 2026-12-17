# -*- coding: utf-8 -*-
"""3. Raw Data болон 4. Charts доторх файлуудыг индексжүүлж, задлан унших."""
from __future__ import annotations

import csv
import os
import re
import warnings

from .config import CHART_KIND_PATTERNS, RAW_KIND_PATTERNS
from .util import as_date, key_from_filename, load_json, num, save_json

warnings.filterwarnings("ignore")


# =============================================================== кэш ========
class Cache:
    """Файлын (зам, mtime, хэмжээ)-гээр түлхүүрлэсэн энгийн кэш."""

    def __init__(self, path):
        self.path = path
        self.data = load_json(path, {}) or {}
        self.dirty = False

    VERSION = 6   # 5: огнооны нөөц уншилт, Пуассоны ν (chart хүснэгтээс)

    @staticmethod
    def stamp(path):
        st = os.stat(path)
        return "v%d:%d:%d" % (Cache.VERSION, int(st.st_mtime), st.st_size)

    def get(self, path):
        rec = self.data.get(path)
        if rec and rec.get("_st") == self.stamp(path):
            return rec
        return None

    def put(self, path, rec):
        # Алдаатай үр дүнг хадгалахгүй — орчин (сан дутуу г.м.) засагдмагц дахин уншина
        if isinstance(rec, dict) and rec.get("error"):
            return
        rec = dict(rec)
        rec["_st"] = self.stamp(path)
        self.data[path] = rec
        self.dirty = True

    def flush(self):
        if self.dirty:
            save_json(self.path, self.data)
            self.dirty = False


# ========================================================== индексжүүлэх ====
def _kind_of(dirname, patterns):
    for kind, rx in patterns.items():
        if rx.search(dirname):
            return kind
    return None


def index_files(base_dir, patterns, exts):
    """{(hole, kind, sample_key): [зам, ...]} индекс үүсгэнэ."""
    idx = {}
    if not os.path.isdir(base_dir):
        return idx
    for hole in sorted(os.listdir(base_dir)):
        hole_dir = os.path.join(base_dir, hole)
        if not os.path.isdir(hole_dir):
            continue
        for sub in sorted(os.listdir(hole_dir)):
            sub_dir = os.path.join(hole_dir, sub)
            if not os.path.isdir(sub_dir):
                continue
            kind = _kind_of(sub, patterns)
            if not kind:
                continue
            for fn in sorted(os.listdir(sub_dir)):
                if not fn.lower().endswith(exts):
                    continue
                key = key_from_filename(fn)
                if not key:
                    continue
                idx.setdefault((hole, kind, key), []).append(os.path.join(sub_dir, fn))
    return idx


def index_raw(cfg):
    return index_files(cfg.raw_dir, RAW_KIND_PATTERNS, (".xls", ".txt", ".csv"))


def index_charts(cfg):
    return index_files(cfg.charts_dir, CHART_KIND_PATTERNS, (".pdf",))


# ============================================================ raw унших ====
def parse_raw(path):
    """Таб-аар тусгаарласан машины экспортыг задлах.

    Буцаах: dict(n, load0, load_max, dload_max, t_at_peak, t_max, stress_max, cols)
    """
    with open(path, "r", encoding="latin-1", errors="replace") as fh:
        sample = fh.read(4096)
        fh.seek(0)
        delim = "\t"
        if "\t" not in sample.split("\n")[0]:
            delim = ";" if sample.count(";") > sample.count(",") else ","
        rd = csv.reader(fh, delimiter=delim)
        try:
            hdr = [h.strip() for h in next(rd)]
        except StopIteration:
            return {"error": "хоосон файл"}
        rows = [r for r in rd if any(x.strip() for x in r)]

    def find(*names):
        for i, h in enumerate(hdr):
            hl = h.lower()
            for nm in names:
                if hl.startswith(nm):
                    return i
        return None

    iL, iT, iS = find("load"), find("time"), find("stress")
    if iL is None:
        return {"error": "Load багана олдсонгүй", "cols": hdr}
    L, T, S = [], [], []
    for r in rows:
        v = num(r[iL]) if iL < len(r) else None
        if v is None:
            continue
        L.append(v)
        T.append(num(r[iT]) if (iT is not None and iT < len(r)) else None)
        S.append(num(r[iS]) if (iS is not None and iS < len(r)) else None)
    if not L:
        return {"error": "тоон утга алга", "cols": hdr}
    mx = max(L)
    ip = L.index(mx)
    tv = [t for t in T if t is not None]
    sv = [s for s in S if s is not None]
    return {
        "n": len(L),
        "load0": L[0],
        "load_max": mx,
        "dload_max": round(mx - L[0], 4),
        "t_at_peak": T[ip] if ip < len(T) else None,
        "t_max": max(tv) if tv else None,
        "stress_max": max(sv) if sv else None,
        "cols": hdr,
    }


def get_raw(path, cache: Cache):
    rec = cache.get(path)
    if rec is None:
        try:
            rec = parse_raw(path)
        except Exception as exc:
            rec = {"error": "уншиж чадсангүй: %s" % exc}
        cache.put(path, rec)
    return rec


# ========================================================== chart унших ====
LABELS = {
    "client", "site", "location", "certificate no.", "specimen label", "specimen type",
    "testing date", "specimen details", "test results", "test details", "technician",
    "specimen height", "specimen area", "maximum strength", "etan", "esec", "eaverage",
    "confining pressure", "poisson's ratio", "laboratory manager", "project name",
    "drill hole no.", "depth", "nominal cross-sectional area", "final normal stress applied",
    "specimen identification number", "maximum shear stress", "date of test", "sample type",
}
UNITS = {"mm", "cm²", "cm2", "m", "n/mm²", "n/mm2", "kn/mm²", "kn/mm2", "mpa", "kn", "%", "-", "°"}
NAME_RE = re.compile(r"^[A-Z][A-Za-z\-]+\.[A-Za-z]{1,3}$")


def _norm_label(c):
    return re.sub(r"[*:]+$", "", c.strip()).strip().lower()


def _cells(line):
    return [c.strip() for c in re.split(r"\s{2,}", line.strip()) if c.strip()]


def parse_header(text):
    """Layout текстийн 'шошго -> утга' хосуудыг гаргах."""
    out = {}
    lines = text.split("\n")
    for ln in lines:
        cells = _cells(ln)
        for i, c in enumerate(cells):
            lab = _norm_label(c)
            if lab not in LABELS:
                continue
            val = None
            if i + 1 < len(cells):
                nxt = cells[i + 1]
                if _norm_label(nxt) not in LABELS and nxt.strip().lower() not in UNITS:
                    val = nxt.strip()
            if lab not in out or (out[lab] is None and val):
                out[lab] = val
    # Техникч ба лабораторийн менежер: шошгоны дараах мөрүүдийн төгсгөлд нэр байрлана
    for key, rx in (("technician", r"\bTechnician\b"), ("laboratory manager", r"Laboratory\s+Manager")):
        for i, ln in enumerate(lines):
            if re.search(rx, ln, re.I):
                for j in range(i, min(i + 5, len(lines))):
                    for c in reversed(_cells(lines[j])):
                        if NAME_RE.match(c):
                            out[key] = c
                            break
                    if out.get(key):
                        break
                break
    return out


# Шошго ба утга зайгүй наалдсан үед («Testing date9/7/2026») ашиглах нөөц хэвүүд.
_NUM = r"(-?\d+(?:[.,]\d+)?)"
FALLBACK_RX = {
    "testing date": re.compile(r"(?:Testing\s*date|Date\s*of\s*test)\s*[:.]?\s*(\d{1,4}[./\-]\d{1,2}[./\-]\d{1,4})", re.I),
    "site": re.compile(r"\bSite\s*[:.]?\s*([A-Za-z]{2,8}[_\-]?\d{3,6}[A-Za-z0-9_\-]*)", re.I),
    "specimen label": re.compile(r"Specimen\s*label\s*[:.]?\s*(\d+(?:[.,]\d+)?\s*-\s*\d+(?:[.,]\d+)?)", re.I),
    "specimen height": re.compile(r"Specimen\s*height\s*[:.]?\s*" + _NUM, re.I),
    "specimen area": re.compile(r"Specimen\s*area\s*[:.]?\s*" + _NUM, re.I),
    "maximum strength": re.compile(r"Maximum\s*strength\s*[:.]?\s*" + _NUM, re.I),
    "etan": re.compile(r"\bEtan\*?\s*[:.]?\s*" + _NUM, re.I),
    "esec": re.compile(r"\bEsec\*?\s*[:.]?\s*" + _NUM, re.I),
    "confining pressure": re.compile(r"Confining\s*pressure\s*[:.]?\s*" + _NUM, re.I),
}
CALC_AT_RX = re.compile(r"vertical\s+stress\s+of\s+" + _NUM, re.I)


def _fallback_header(text, h):
    """parse_header() олж чадаагүй талбарыг текстээс шууд хайх."""
    for key, rx in FALLBACK_RX.items():
        if h.get(key):
            continue
        if key == "testing date" and h.get("date of test"):
            continue
        m = rx.search(text)
        if m:
            h[key] = m.group(1).strip()
    return h


def _table_rows(text):
    """Chart хүснэгтийн бүрэн мөрүүд → (P, ΔP, σ1, ν).

    Мөр: Rdg, Time, εv1, εv2, εv avg, εh1, εh2, εh avg, εvol, P, ΔP, σ1, Etan, Esec, ν (15 нүд).
    Нүд дутуу/илүү мөрийг (багана шилжсэн) авахгүй.
    """
    out = []
    for ln in text.split("\n"):
        cells = _cells(ln)
        if len(cells) != 15 or not re.fullmatch(r"\d+", cells[0]):
            continue
        vals = [num(c) for c in cells]
        if any(v is None for v in vals):
            continue
        nu = vals[14]
        if not (-1.0 <= nu <= 1.0):
            continue
        out.append((vals[9], vals[10], vals[11], nu))
    return out


def _nu_at(reader, first_text, calc_at, max_pages=12):
    """«Calculated at a vertical stress of X» түвшний ν (Пуассоны коэффициент)."""
    best = None
    for i in range(min(len(reader.pages), max_pages)):
        if i == 0:
            text = first_text
        else:
            try:
                text = reader.pages[i].extract_text(extraction_mode="layout")
            except TypeError:
                text = reader.pages[i].extract_text()
        passed = False
        for P, dP, sig, nu in _table_rows(text):
            d = abs(sig - calc_at)
            if best is None or d < best[0]:
                best = (d, nu, sig)
            if sig > calc_at:
                passed = True
        if passed:
            break
    return best


def parse_chart(path):
    """Chart PDF-ийн 1-р нүүрний толгой хэсгийг задлах."""
    import pypdf

    reader = pypdf.PdfReader(path)
    if not reader.pages:
        return {"error": "хуудас алга"}
    try:
        text = reader.pages[0].extract_text(extraction_mode="layout")
    except TypeError:  # хуучин pypdf
        text = reader.pages[0].extract_text()
    h = _fallback_header(text, parse_header(text))
    out = {
        "pages": len(reader.pages),
        "title": (text.split("\n")[0] or "").strip()[:120],
        "site": h.get("site") or h.get("drill hole no."),
        "label": h.get("specimen label"),
        "depth": h.get("depth"),
        "spec_type": h.get("specimen type") or h.get("sample type"),
        "test_date": h.get("testing date") or h.get("date of test"),
        "height": num(h.get("specimen height")),
        "area": num(h.get("specimen area")),
        "area_mm2": num(h.get("nominal cross-sectional area")),
        "max_str": num(h.get("maximum strength")),
        "max_shear": num(h.get("maximum shear stress")),
        "norm_stress": num(h.get("final normal stress applied")),
        "etan": num(h.get("etan")),
        "esec": num(h.get("esec")),
        "confining": num(h.get("confining pressure")),
        "technician": h.get("technician"),
        "manager": h.get("laboratory manager"),
    }
    # гүний интервал: "452.55-452.95"
    span = out.get("label") or out.get("depth")
    out["from"], out["to"], out["depth_prec"] = None, None, 2
    if span:
        m = re.match(r"\s*([\d.]+)\s*-\s*([\d.]+)", str(span).replace(",", "."))
        if m:
            out["from"], out["to"] = num(m.group(1)), num(m.group(2))
            out["depth_prec"] = min(len(x.split(".")[1]) if "." in x else 0
                                    for x in (m.group(1), m.group(2)))
    out["height_prec"] = _prec(h.get("specimen height"))
    out["area_prec"] = _prec(h.get("specimen area"))
    # Пуассоны коэффициент: Etan/Esec бодсон хүчдэлийн түвшин дэх ν
    out["calc_stress"], out["nu_calc"] = None, None
    m = CALC_AT_RX.search(text)
    if m:
        out["calc_stress"] = num(m.group(1))
        try:
            best = _nu_at(reader, text, out["calc_stress"])
        except Exception:
            best = None
        if best:
            out["nu_calc"] = best[1]
    return out


def _prec(v):
    s = str(v or "")
    return len(s.split(".")[1]) if "." in s else 0


def get_chart(path, cache: Cache, date_order="MDY"):
    rec = cache.get(path)
    if rec is None:
        try:
            rec = parse_chart(path)
        except Exception as exc:
            rec = {"error": "PDF уншиж чадсангүй: %s" % exc}
        cache.put(path, rec)
    d, _ = as_date(rec.get("test_date"), date_order)
    rec = dict(rec)
    rec["date"] = d.isoformat() if d else None
    return rec
