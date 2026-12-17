# -*- coding: utf-8 -*-
"""Туслах функцууд."""
from __future__ import annotations

import datetime as _dt
import json
import math
import os
import re
import unicodedata

ERROR_TOKENS = ("#N/A", "#REF!", "#VALUE!", "#DIV/0!", "#NAME?", "#NULL!", "#NUM!", "#SPILL!", "#CALC!")


def num(v):
    """Тоо руу хөрвүүлэх. Болохгүй бол None."""
    if v is None:
        return None
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
            return None
        return float(v)
    s = str(v).strip()
    if not s:
        return None
    s = s.replace(" ", " ").replace(",", ".").replace(" ", "")
    try:
        return float(s)
    except ValueError:
        return None


def is_err(v) -> bool:
    return isinstance(v, str) and v.strip().upper() in ERROR_TOKENS


def blank(v) -> bool:
    return v is None or (isinstance(v, str) and not v.strip())


def txt(v) -> str:
    if v is None:
        return ""
    if isinstance(v, _dt.datetime):
        return v.strftime("%Y-%m-%d")
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v).strip()


def norm(v) -> str:
    """Харьцуулалтад зориулж хэвийн болгох: жижиг үсэг, зай/доогуур зураас арилгах."""
    s = txt(v).lower()
    s = unicodedata.normalize("NFKC", s)
    s = re.sub(r"[\s_\-.]+", "", s)
    return s


def as_date(v, order="MDY"):
    """Огноо руу хөрвүүлэх. (date | None, is_text) -г буцаана."""
    if v is None or v == "":
        return None, False
    if isinstance(v, _dt.datetime):
        return v.date(), False
    if isinstance(v, _dt.date):
        return v, False
    s = str(v).strip()
    if not s:
        return None, False
    # Excel-ийн серийн дугаар
    n = num(s)
    if n is not None and 20000 < n < 60000:
        try:
            return (_dt.date(1899, 12, 30) + _dt.timedelta(days=int(n))), True
        except Exception:
            return None, True
    m = re.match(r"^(\d{1,4})[./\-](\d{1,2})[./\-](\d{1,4})$", s)
    if not m:
        return None, True
    a, b, c = int(m.group(1)), int(m.group(2)), int(m.group(3))
    try:
        if a > 31:  # YYYY-MM-DD
            return _dt.date(a, b, c), True
        if c < 100:
            c += 2000
        if a > 12:  # эхнийх нь өдөр
            return _dt.date(c, b, a), True
        if b > 12:  # хоёр дахь нь өдөр
            return _dt.date(c, a, b), True
        if order == "MDY":
            return _dt.date(c, a, b), True
        return _dt.date(c, b, a), True
    except ValueError:
        return None, True


def close(a, b, abs_tol=0.0, rel_tol=0.0) -> bool:
    if a is None or b is None:
        return True  # харьцуулах боломжгүй -> алдаа биш
    d = abs(a - b)
    if d <= abs_tol:
        return True
    scale = max(abs(a), abs(b))
    return scale > 0 and d <= rel_tol * scale


def median(xs):
    xs = sorted(x for x in xs if x is not None)
    if not xs:
        return None
    n = len(xs)
    return xs[n // 2] if n % 2 else (xs[n // 2 - 1] + xs[n // 2]) / 2.0


def robust_z(x, med, mad):
    if med is None or mad is None or mad <= 0:
        return 0.0
    return abs(x - med) / (1.4826 * mad)


def col_letter(i: int) -> str:
    """0-ээс эхэлсэн индексийг Excel баганын үсэг рүү."""
    s = ""
    i += 1
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s


_KEY_RE = re.compile(r"(\d{5})[_\-\s]?(\d{2,4})\s*([A-Ea-e])?[_\-\s]*([Dd](?:up)?)?")


def sample_key(hole_num, sample_no, code=None, dup=None):
    """Дээжийн нэгдсэн түлхүүр: '25171_213', '25171_213A', '25171_213D'."""
    try:
        s = "%s_%03d" % (str(hole_num)[-5:], int(float(sample_no)))
    except Exception:
        s = "%s_%s" % (hole_num, sample_no)
    suffix = ""
    if code and str(code).strip():
        suffix = str(code).strip().upper()[:1]
    elif dup and str(dup).strip():
        suffix = "D"
    return s + suffix


def key_from_filename(name: str):
    """Файлын нэрнээс дээжийн түлхүүр гаргах.
    25171_213_ucs.xls -> 25171_213
    25171_034D_UCS.xls / 25171_034_D_ten.xls / 25171_005_ten_dup.xls -> 25171_034D / 25171_005D
    25171_162A_tri.xls -> 25171_162A
    """
    base = os.path.basename(name)
    base = re.sub(r"\.[A-Za-z0-9]{1,5}$", "", base)   # .xls .pdf .JPG .jpeg …
    low = base.lower()
    is_dup = "dup" in low
    m = re.match(r"^\s*(\d{5})[_\-]?(\d{2,4})\s*([A-Ea-e])?", base)
    if not m:
        return None
    hole, no, code = m.group(1), m.group(2), (m.group(3) or "").upper()
    rest = base[m.end():]
    if re.match(r"^[_\-\s]*[Dd]([_\-\s]|$)", rest):
        is_dup = True
    # «26008_023_ucs_D.pdf» — D нэрийн ХАМГИЙН АРД, өөр хэсгүүдийн дараа
    if re.search(r"[_\-\s][Dd]\s*$", base):      # «_D», «-D», « D» (зай)
        is_dup = True
    if code == "D":
        is_dup, code = True, ""
    key = "%s_%03d" % (hole, int(no))
    if code:
        key += code
    elif is_dup:
        key += "D"
    return key


# «WTSBH_25241-GT-15B», «WTSBH_26042-008» (chart), «WTSBH_26042_027A» (chart),
# «WTSBH_26008-GT-179_D» — төслийн код («GT») заавал биш, дугаарын өмнө «-» эсвэл «_».
SAMPLE_ID_RE = re.compile(
    r"^\s*([A-Za-z]{2,8})[_\-]?(\d{3,6})([A-Za-z]?)\s*[-_]\s*(?:([A-Za-z]{1,3})\s*-\s*)?"
    r"0*(\d{1,4})\s*[_\-]?\s*([A-Za-z]?)\s*$")


def sample_id_parts(s):
    """«WTSBH_25241-GT-15B» → ('wtsbh', '25241', '', 15, 'B'). Танигдахгүй бол None.
    «WTSBH_26042-008», «WTSBH_26042_027A» зэрэг chart-ын хэлбэрийг ч танина."""
    m = SAMPLE_ID_RE.match(txt(s))
    if not m:
        return None
    return (m.group(1).lower(), m.group(2), m.group(3).lower(),
            int(m.group(5)), m.group(6).upper())


_LABLIKE_RE = re.compile(r"^\s*(?:[A-Za-z]{2,8}[_\-]?)?(\d{5})[_\-\s]?0*(\d{1,4})\s*[_\-]?\s*([A-Za-z]?)\s*$")


def _id_core(s):
    """(цооногийн тоо, дугаар, код) — «WTSBH_26042-GT-027A», «25241_019B», «26042_027» бүгдийг танина."""
    p = sample_id_parts(s)
    if p:
        return p[1], p[3], p[4]
    m = _LABLIKE_RE.match(txt(s))
    if m:
        return m.group(1), int(m.group(2)), m.group(3).upper()
    return None


def same_sample_id(a, b, ignore_code=False):
    ca, cb = _id_core(a), _id_core(b)
    if ca and cb and (sample_id_parts(a) is None or sample_id_parts(b) is None):
        if ca[:2] != cb[:2]:
            return False
        return ignore_code or not ca[2] or not cb[2] or ca[2] == cb[2]
    pa, pb = sample_id_parts(a), sample_id_parts(b)
    if pa is None or pb is None:
        na, nb = norm(a), norm(b)
        return bool(na) and bool(nb) and (na == nb or na.startswith(nb) or nb.startswith(na))
    if ignore_code:
        return pa[:4] == pb[:4]
    return pa[:4] == pb[:4] and (not pa[4] or not pb[4] or pa[4] == pb[4])


def load_json(path, default=None):
    try:
        with open(path, "r", encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return default


def save_json(path, obj):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, ensure_ascii=False)
    os.replace(tmp, path)


MONTH_MN = {
    1: "1-р сар", 2: "2-р сар", 3: "3-р сар", 4: "4-р сар", 5: "5-р сар", 6: "6-р сар",
    7: "7-р сар", 8: "8-р сар", 9: "9-р сар", 10: "10-р сар", 11: "11-р сар", 12: "12-р сар",
}
