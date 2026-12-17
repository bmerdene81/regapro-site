# -*- coding: utf-8 -*-
"""Дубликат дээжийн шалгалт.

Дубликат гэж юуг үзэх вэ:

  Excel  — DUP багана дүүрсэн, эсвэл LAB_ID / SAM_ID дугаарын ард «D»
           буюу «_D» байвал (ж: 25171_005_D, WTSBH_26008-GT-179_D).
  Файл   — 2. Sample Photos / 3. Raw Data / 4. Charts доторх файлын нэрэнд
           дугаарын ард «D» буюу «_D» байвал
           (ж: 25171_034D_ucs.pdf, 25171_034_D_ten.xls, 26008_023_ucs_D.pdf,
               25171_005_D_1.JPG).

ЧУХАЛ: дубликат дээж бол бүрэн эрхтэй дээж. Тиймээс энэ модуль нь
бусад бүх дүрмийг ОРЛОХГҮЙ — дубликат мөрүүд энгийн дээжтэй яг адилхан
бүх шалгалтаар дамжина. Энд зөвхөн ДУБЛИКАТ БАЙСНААС үүдэх нэмэлт
шалгалтуудыг хийнэ.
"""
from __future__ import annotations

import os
import re
from collections import defaultdict

from .config import TESTS
from .util import blank, median, norm, num, robust_z, txt

# --------------------------------------------------------------- таних ------
# Дугаарын ард D: «_D», «-D», эсвэл шууд «034D»
ID_DUP_RE = re.compile(r"(?:^|[_\-\s])[Dd]\s*$")
NUM_D_RE = re.compile(r"\d\s*[Dd]\s*$")

# Файлын нэрэнд дурын байрлалд «_D» тусдаа хэсэг болж орсон эсэх
FILE_DUP_RE = re.compile(r"(?:^|[_\-\s])[Dd](?:[_\-\s]|$)")   # «_D», «-D», « D»

SAMNO_RE = re.compile(r"-\s*[A-Za-z]{1,3}\s*-\s*0*(\d{1,4})")
LABNO_RE = re.compile(r"^\s*(\d{5})[_\-](\d{1,4})")


def id_is_dup(s):
    """LAB_ID / SAM_ID дээр дубликатын тэмдэг байна уу."""
    s = txt(s)
    if not s:
        return False
    return bool(ID_DUP_RE.search(s) or NUM_D_RE.search(s))


def file_is_dup(name):
    """Файлын нэр дубликатынх уу."""
    base = os.path.basename(txt(name))
    base = re.sub(r"\.[A-Za-z0-9]{1,5}$", "", base)
    return bool(FILE_DUP_RE.search(base) or NUM_D_RE.search(base)
                or "dup" in base.lower())


def row_is_dup(row):
    """(дубликат мөн үү, ямар шинжээр танив) буцаана."""
    why = []
    if txt(row.get("DUP")):
        why.append("DUP=%s" % txt(row.get("DUP")))
    if id_is_dup(row.lab_id):
        why.append("LAB_ID=%s" % row.lab_id)
    if id_is_dup(row.sam_id):
        why.append("SAM_ID=%s" % row.sam_id)
    return bool(why), why


def sam_number(sam_id):
    """WTSBH_26008-GT-179_D -> 179"""
    m = SAMNO_RE.search(txt(sam_id))
    return int(m.group(1)) if m else None


def lab_number(lab_id):
    """26008_179_D -> 179"""
    m = LABNO_RE.match(txt(lab_id))
    return int(m.group(2)) if m else None


# ------------------------------------------------------ зургийн индекс ------
PHOTO_KIND_PATTERNS = {
    "UCS": re.compile(r"ucs|uniax", re.I),
    "TENSILE": re.compile(r"tensile", re.I),
    "TRIAXIAL": re.compile(r"triax", re.I),
    "SHEAR": re.compile(r"shear", re.I),
    "SLAKE": re.compile(r"slake", re.I),
    "MSENS": re.compile(r"moist.*sens|sensitiv", re.I),
    "INSPECT": re.compile(r"inspect", re.I),
}
HOLE_DIR_RE = re.compile(r"^([A-Z]{2,6}BH[_\-]?\d{4,6}[A-Z]?)", re.I)


def index_photos(cfg):
    """{(hole, kind, key): [зам, ...]} — 2. Sample Photos-ийг индексжүүлнэ.

    Хавтасны гүн янз бүр:  <цооног>/<төрөл>/файл
                           <цооног>/Duplicate/<төрөл>/файл
    """
    from .util import key_from_filename
    base_dir = cfg.photos_dir
    idx = {}
    if not os.path.isdir(base_dir):
        return idx
    for dirpath, _dirs, files in os.walk(base_dir):
        rel = os.path.relpath(dirpath, base_dir)
        if rel == ".":
            continue
        parts = rel.replace("\\", "/").split("/")
        m = HOLE_DIR_RE.match(parts[0])
        if not m:
            continue
        hole = m.group(1).upper().replace("-", "_")
        kind = None
        for p in reversed(parts[1:]):
            for k, rx in PHOTO_KIND_PATTERNS.items():
                if rx.search(p):
                    kind = k
                    break
            if kind:
                break
        if not kind:
            continue
        for fn in files:
            if not fn.lower().endswith((".jpg", ".jpeg", ".png", ".heic", ".webp")):
                continue
            key = key_from_filename(fn)
            if not key:
                continue
            idx.setdefault((hole, kind, key), []).append(os.path.join(dirpath, fn))
    return idx


# ----------------------------------------------------------- индексжүүлэх ---
class DupIndex(object):
    """Нэг ажиллагааны дубликатын зураглал."""

    def __init__(self, ctx, photo_idx=None):
        self.ctx = ctx
        self.photo_idx = photo_idx or {}
        self.rows = []            # дубликат мөрүүд
        self.by_test = defaultdict(list)
        self.orig_of = {}         # id(row) -> эх мөр (эсвэл None)
        self.file_keys = defaultdict(set)   # kind -> {(hole, key)}
        self.dup_files = defaultdict(list)  # (hole, kind, key) -> [зам]
        self._scan_rows()
        self._scan_files()

    # --- Excel ---
    def _scan_rows(self):
        for test, d in self.ctx.data.items():
            for r in d.get("rows", []):
                if r.get("__orphan__"):
                    continue
                ok, why = row_is_dup(r)
                if not ok:
                    continue
                r.__dict__.setdefault("_dup_why", why)
                self.rows.append(r)
                self.by_test[test].append(r)
                self.orig_of[id(r)] = self.ctx.by_key.get((test, r.base_key))

    # --- файлууд ---
    def _scan_files(self):
        for kind_name, idx in (("raw", self.ctx.raw_idx),
                               ("chart", self.ctx.chart_idx),
                               ("photo", self.photo_idx)):
            for (hole, kind, key), paths in idx.items():
                dupish = key.upper().endswith("D") or any(
                    file_is_dup(p) for p in paths)
                if dupish:
                    self.dup_files[(hole, kind, key)] += list(paths)
                self.file_keys[kind_name].add((hole, kind, key))

    # --- туслах ---
    def has_file(self, kind_name, hole, kind, key):
        if kind_name == "raw":
            return bool(self.ctx.raw_idx.get((hole, kind, key)))
        if kind_name == "chart":
            return bool(self.ctx.chart_idx.get((hole, kind, key)))
        return bool(self.photo_idx.get((hole, kind, key)))

    def photo_kinds_for(self, hole, key):
        return [k for (h, k, kk) in self.photo_idx if h == hole and kk == key]

    def summary(self):
        by_hole = defaultdict(lambda: {"dup": 0, "total": 0})
        for test, d in self.ctx.data.items():
            for r in d.get("rows", []):
                if r.get("__orphan__"):
                    continue
                by_hole[r.hole]["total"] += 1
        for r in self.rows:
            by_hole[r.hole]["dup"] += 1
        holes = {}
        for h, v in by_hole.items():
            if not h:
                continue
            holes[h] = {
                "dup": v["dup"], "total": v["total"],
                "pct": round(100.0 * v["dup"] / v["total"], 2) if v["total"] else 0.0,
            }
        return {
            "rows": len(self.rows),
            "by_test": {t: len(v) for t, v in self.by_test.items()},
            "by_hole": holes,
            "files": {
                "raw": sum(1 for (h, k, key) in self.dup_files
                           if (h, k, key) in self.ctx.raw_idx),
                "chart": sum(1 for (h, k, key) in self.dup_files
                             if (h, k, key) in self.ctx.chart_idx),
                "photo": sum(1 for (h, k, key) in self.dup_files
                             if (h, k, key) in self.photo_idx),
            },
            "orphan_files": sum(1 for k in self.dup_files
                                if k[1] != "INSPECT" and not self._row_for_filekey(k)),
            "inspect_photos": sum(1 for k in self.dup_files if k[1] == "INSPECT"),
        }

    def _row_for_filekey(self, fk):
        hole, kind, key = fk
        for test in TESTS:
            r = self.ctx.by_key.get((test, key))
            if r is not None:
                return r
        return None


# ============================================================ ШАЛГАЛТУУД ====
# Дубликат ба эх дээжийг харьцуулах «үр дүнгийн» баганууд.
CMP_COLS = {
    "DENSITY":  [("DEN_DR", "Хуурай нягт"), ("DEN_MO", "Байгалийн нягт"),
                 ("MASS_G", "Дээжийн жин"), ("H_A", "Дундаж өндөр"),
                 ("D_A", "Дундаж диаметр")],
    "MOIST":    [("W%", "Чийг"), ("MASS_1", "Чийгтэй жин"), ("MASS_2", "Хуурай жин")],
    "SG":       [("A_GS", "Хувийн жин"), ("ABS", "Ус шингээлт"),
                 ("POR", "Сүвшилт"), ("MASS_DRY", "Хуурай жин")],
    "TENSILE":  [("LS_MPA", "Суналтын бат бөх"), ("PEAK_L", "Эвдсэн хүч"),
                 ("MASS_G", "Дээжийн жин"), ("H_A", "Дундаж өндөр"),
                 ("D_A", "Дундаж диаметр")],
    "UCS":      [("MAX_STR", "Шахалтын бат бөх"), ("PEAK_L", "Эвдсэн хүч"),
                 ("ESEC", "Esec"), ("ETAN", "Etan"),
                 ("H_A", "Дундаж өндөр"), ("D_A", "Дундаж диаметр")],
    "TRIAXIAL": [("MAX_STR", "Бат бөх"), ("PEAK_L", "Эвдсэн хүч")],
    "SLAKE":    [("INDEX_1", "Индекс 1"), ("INDEX_2", "Индекс 2")],
    "MSENS":    [("INDEX_1", "Индекс 1"), ("INDEX_2", "Индекс 2")],
    "SHEAR":    [("APP_CO", "Харьцангуй наалдац"), ("ANG_SH", "Шүргэх өнцөг")],
}

# Дубликатад ямар туршилт ямар дагалдах файлтай байх ёстой вэ
COMPANION = {
    "raw":   {"TENSILE": "TENSILE", "UCS": "UCS", "TRIAXIAL": "TRIAXIAL"},
    "chart": {"TENSILE": "TENSILE", "UCS": "UCS", "TRIAXIAL": "TRIAXIAL",
              "SHEAR": "SHEAR"},
    "photo": {"TENSILE": "TENSILE", "UCS": "UCS", "TRIAXIAL": "TRIAXIAL",
              "SHEAR": "SHEAR", "SLAKE": "SLAKE", "MSENS": "MSENS"},
}
KIND_MN = {"raw": "түүхий өгөгдөл", "chart": "chart", "photo": "зураг"}

# Бүлгийн статистик хүрэлцэхгүй үед ашиглах харьцангуй хязгаар.
# Геометр давтагдах ЁСТОЙ (ижил өрөмдлөгийн цөм), бат бөх нь чулуулгийн
# байгалийн хэлбэлзлээс болж илүү их зөрж болно.
TOL_CLASS = {
    "tight": (0.05, {"H_A", "D_A", "MASS_G", "MASS_DRY", "MASS_1", "MASS_2",
                     "C_MASS", "B_MASS", "A_MASS", "MASS_A", "MASS_B"}),
    "mid":   (0.15, {"W%", "A_GS", "ABS", "POR", "DEN_DR", "DEN_MO",
                     "INDEX_1", "INDEX_2", "B_SG"}),
    "loose": (0.35, {"MAX_STR", "PEAK_L", "LS_MPA", "ESEC", "ETAN",
                     "APP_CO", "ANG_SH", "Tensile_Mpa"}),
}
HOLE_OK_RE = re.compile(r"^[A-Z]{2,6}BH[_\-]?\d{4,6}[A-Z]?$", re.I)


def rel_tol_for(cfg, col):
    base = float(cfg.get("dup_rel_tol", 0.20))
    for name, (mult, cols) in TOL_CLASS.items():
        if col in cols:
            return mult
    return base


def _scale_of(ctx, test, col, hole, lith):
    """Тухайн (цооног, литологи) бүлгийн бодит тархалт (1.4826·MAD).

    Энгийн дээжийн статистик шалгалттай ЯГ ижил суурь ашиглана.
    """
    rows = [r for r in ctx.data.get(test, {}).get("rows", [])
            if not r.get("__orphan__")]
    vals = [r.n(col) for r in rows
            if r.hole == hole and (r.s("LITH") or "?") == (lith or "?")]
    vals = [v for v in vals if v is not None]
    if len(vals) < int(ctx.cfg["stat_outlier"].get("min_group_size", 12)):
        return None
    med = median(vals)
    mad = median([abs(v - med) for v in vals])
    return 1.4826 * mad if mad else None


def check_dup(ctx, index, rules_mod):
    """Дубликатаас үүдэх нэмэлт шалгалтууд."""
    R = rules_mod
    cfg = ctx.cfg
    zmax = float(cfg["stat_outlier"].get("robust_z", 4.0))
    min_pct = float(cfg.get("dup_min_pct", 5.0))

    # ---------- мөр бүрээр ----------
    for r in index.rows:
        test = r.test
        why = getattr(r, "_dup_why", None) or row_is_dup(r)[1]

        # 1) Тэмдэглэгээний зөрчил
        has_dupcol = bool(txt(r.get("DUP")))
        has_id_d = id_is_dup(r.lab_id) or id_is_dup(r.sam_id)
        if has_id_d and not has_dupcol and "DUP" in (r.headers or []):
            ctx.add(r, R.E_DUPFLAG,
                    "Дугаар дээр «D» байгаа (%s) хэрнээ DUP багана хоосон."
                    % "; ".join(why), column="DUP", expected="D")
        if has_dupcol and not has_id_d:
            ctx.add(r, R.W_DUPMARK,
                    "DUP=«%s» гэж тэмдэглэсэн ч LAB_ID/SAM_ID дээр «D» алга."
                    % txt(r.get("DUP")), column="LAB_ID", value=r.lab_id)

        # 2) LAB_ID гажсан эсэх (SAM_ID-ийн дугаартай тулгах)
        sn, ln = sam_number(r.sam_id), lab_number(r.lab_id)
        if sn is not None and ln is not None and sn != ln:
            ctx.add(r, R.C_DUPLABID,
                    "SAM_ID дугаар %d, харин LAB_ID дугаар %d. LAB_ID гажсан байна. "
                    "Түлхүүр буруу тул энэ мөрийн бусад дубликат шалгалтыг хийсэнгүй."
                    % (sn, ln), column="LAB_ID", value=r.lab_id,
                    expected="%s_%03d_D" % (r.hole.split("_")[-1], sn))
            # Түлхүүр гажсан үед эх дээж буруу олдож, дараагийн бүх
            # харьцуулалт худал болно. Эхлээд LAB_ID-г засах ёстой.
            continue

        # 3) Эх дээж олдож байна уу
        orig = index.orig_of.get(id(r))
        if orig is None:
            ctx.add(r, R.E_DUPNOORIG,
                    "«%s» дубликатын эх дээж (%s) %s файлаас олдсонгүй."
                    % (r.lab_id, r.base_key, TESTS[test][0]),
                    column="LAB_ID", value=r.lab_id, expected=r.base_key)
            continue

        # 4) Дагалдах файлууд — ЭХ ДЭЭЖИД БАЙГАА бол дубликатад ч байх ёстой
        for kind_name, tmap in COMPANION.items():
            kind = tmap.get(test)
            if not kind:
                continue
            if not index.has_file(kind_name, r.hole, kind, orig.key):
                continue          # эх дээжид ч байхгүй — шаардахгүй
            if index.has_file(kind_name, r.hole, kind, r.key):
                continue
            rule = {"raw": R.W_DUPNORAW, "chart": R.W_DUPNOCHART,
                    "photo": R.W_DUPNOPHOTO}[kind_name]
            ctx.add(r, rule,
                    "Эх дээж «%s»-д %s байгаа хэрнээ дубликат «%s»-д алга."
                    % (orig.key, KIND_MN[kind_name], r.key),
                    column="LAB_ID", value=r.key, source=orig.key)

        # 5) Утгын харьцуулалт
        cols = CMP_COLS.get(test) or []
        pairs, ident = [], []
        for col, label in cols:
            a, b = orig.n(col), r.n(col)
            if a is None or b is None:
                continue
            pairs.append((col, label, a, b))
            if a == b:
                ident.append(label)

        if pairs and len(ident) == len(pairs) and len(pairs) >= 2:
            ctx.add(r, R.C_DUPSAME,
                    "Дубликатын %d үзүүлэлт эх дээжтэй ЯГ ИЖИЛ (%s). "
                    "Дахин хэмжсэн биш, хуулсан байж магадгүй."
                    % (len(pairs), ", ".join(ident[:4])),
                    column=pairs[0][0], value=pairs[0][3], expected=pairs[0][2],
                    source=orig.key)
        else:
            lith = r.s("LITH") or orig.s("LITH")
            for col, label, a, b in pairs:
                diff = abs(a - b)
                if not diff:
                    continue
                scale = _scale_of(ctx, test, col, r.hole, lith)
                if scale:
                    z = robust_z(b, a, scale / 1.4826)
                    if z > zmax:
                        ctx.add(r, R.W_DUPDEV,
                                "%s: эх дээж %s, дубликат %s. Зөрүү %s — "
                                "«%s / %s» бүлгийн тархалтаас %.1f σ."
                                % (label, _f(a), _f(b), _f(diff), r.hole,
                                   lith or "?", z),
                                column=col, value=b, expected=a, source=orig.key)
                else:
                    tol = rel_tol_for(cfg, col)
                    if a and diff / abs(a) > tol:
                        ctx.add(r, R.W_DUPDEV,
                                "%s: эх дээж %s, дубликат %s. Зөрүү %.1f%% "
                                "(энэ баганад зөвшөөрөх %.0f%%; бүлгийн "
                                "статистик хүрэлцээгүй тул харьцангуй хязгаар)."
                                % (label, _f(a), _f(b), 100.0 * diff / abs(a),
                                   100.0 * tol),
                                column=col, value=b, expected=a, source=orig.key)

    # ---------- өнчин дубликат файлууд ----------
    for (hole, kind, key), paths in sorted(index.dup_files.items()):
        if kind == "INSPECT":
            continue          # дээж хүлээн авах бүртгэл — туршилтын мөр шаардахгүй
        if index._row_for_filekey((hole, kind, key)) is not None:
            continue
        row = _any_row(ctx, hole)
        if row is None:
            continue
        names = [os.path.basename(p) for p in paths if file_is_dup(p)] or \
                [os.path.basename(p) for p in paths]
        ctx.add(row, R.W_DUPORPHAN,
                "«%s» дубликат файл байна (%s) хэрнээ Excel-д тохирох мөр алга."
                % (key, ", ".join(names[:3])),
                column="LAB_ID", value=key, source=names[0])

    # ---------- цооног × туршилт тус бүрийн дубликатын хувь ----------
    # (Өмнө нь бүх туршилтын мөрийг нийлүүлж бодож байсан тул Tensile 8% ч гэсэн
    #  Moisture 0% байхыг далдалж байсан.)
    per = defaultdict(lambda: [0, 0, None])
    for test, d in ctx.data.items():
        for r in d.get("rows", []):
            if r.get("__orphan__"):
                continue
            v = per[(r.hole, test)]
            v[1] += 1
            if v[2] is None:
                v[2] = r
    for r in index.rows:
        per[(r.hole, r.test)][0] += 1
    for (hole, test), (dp, tot, row) in sorted(per.items(), key=lambda kv: (kv[0][0] or "", kv[0][1])):
        if tot < 20 or row is None or not HOLE_OK_RE.match(hole or ""):
            continue
        pct = 100.0 * dp / tot
        if pct < min_pct:
            ctx.add(row, R.W_DUPRATE,
                    "«%s» цооногийн %s: дубликат %d/%d = %.1f%%. Шаардлага: доод тал нь %.0f%%."
                    % (hole, TESTS[test][3] if test in TESTS else test, dp, tot, pct, min_pct),
                    column="DUP", value="%.1f%%" % pct, expected="≥ %.0f%%" % min_pct)


def _any_row(ctx, hole):
    """Тухайн цооногийн дурын мөр (олдворыг байрлуулахад)."""
    for test, d in ctx.data.items():
        for r in d.get("rows", []):
            if not r.get("__orphan__") and r.hole == hole:
                return r
    return None


def _f(v):
    if v is None:
        return "—"
    if isinstance(v, float):
        s = ("%.4f" % v).rstrip("0").rstrip(".")
        return s or "0"
    return str(v)
