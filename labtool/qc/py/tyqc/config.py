# -*- coding: utf-8 -*-
"""Тохиргоо ба файлын байршил."""
from __future__ import annotations

import os
import re

from .util import load_json

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG_PATH = os.path.join(HERE, "config.json")

DEFAULTS = {
    "root": r"D:\Aga geology ajil\TY Data",
    "data_entry_dir": "0. Data entry",
    "photos_dir": "2. Sample Photos",
    "raw_dir": "3. Raw Data",
    "charts_dir": "4. Charts",
    "error_records_dir": "5. Lab Error Records",
    "error_list_file": "LAB error list.xlsx",
    "output_dir": os.path.join("6. QC Checker", "output"),
    "locale_date_order": "MDY",
    "future_date_grace_days": 1,
    "tolerances": {},
    "ranges": {},
    "stat_outlier": {"enabled": True, "min_group_size": 12, "robust_z": 4.0},
    "dup_rel_tol": 0.20,
    "dup_min_pct": 5.0,
    "severity_overrides": {},
    "muted_rules": [],
    "ranges_by_lith": {},
    "hardcode_min_ratio": 0.6,
    "hardcode_min_rows": 20,
}


class Config(dict):
    def __init__(self, data=None):
        super().__init__(DEFAULTS)
        if data:
            for k, v in data.items():
                if isinstance(v, dict) and isinstance(self.get(k), dict):
                    merged = dict(self[k])
                    merged.update(v)
                    self[k] = merged
                else:
                    self[k] = v

    # --- зам ---
    @property
    def root(self):
        return self["root"]

    def p(self, *parts):
        return os.path.join(self.root, *parts)

    @property
    def entry_dir(self):
        return self.p(self["data_entry_dir"])

    @property
    def photos_dir(self):
        return self.p(self["photos_dir"])

    @property
    def raw_dir(self):
        return self.p(self["raw_dir"])

    @property
    def charts_dir(self):
        return self.p(self["charts_dir"])

    @property
    def out_dir(self):
        d = self["output_dir"]
        return d if os.path.isabs(d) else self.p(d)

    @property
    def cache_path(self):
        return os.path.join(self.out_dir, ".cache.json")

    @property
    def error_list_path(self):
        return self.p(self["error_records_dir"], self["error_list_file"])

    # --- утга ---
    def tol(self, name, default=0.0):
        return float(self["tolerances"].get(name, default))

    def rng(self, name, default=(None, None)):
        v = self["ranges"].get(name, default)
        if isinstance(v, (int, float)):
            return float(v)
        return tuple(v)


def load_config(path=None):
    return Config(load_json(path or CONFIG_PATH, {}) or {})


# ---------------------------------------------------------------- тестүүд ---
# key -> (файлын нэр, sheet нэр, монгол нэр, богино нэр)
TESTS = {
    "DENSITY":  ("02_Density.xlsx",              "density", "Нягт (Density)",                   "Density"),
    "MOIST":    ("03_Moist.xlsx",                "MOIST",   "Чийг (Moisture)",                  "Moisture"),
    "SG":       ("04_SG.xlsx",                   "SG",      "Хувийн жин (Specific Gravity)",    "SG"),
    "TENSILE":  ("05_Tensile.xlsx",              "tensile", "Суналтын бат бөх (Tensile)",       "Tensile"),
    "UCS":      ("06_UCS.xlsx",                  "UCS",     "Нэг тэнхлэгт шахалт (UCS)",        "UCS"),
    "TRIAXIAL": ("07_Triaxial.xlsx",             "TRI",     "Гурван тэнхлэгт (Triaxial)",       "Triaxial"),
    "SHEAR":    ("08_Shear.xlsx",                "SHEAR",   "Шүргэх эсэргүүцэл (Direct Shear)", "Shear"),
    "SLAKE":    ("09_Slake Durability.xlsx",     "SLAKE",   "Норох тэсвэржилт (Slake)",         "Slake"),
    "MSENS":    ("10_Moisture Sensitivity.xlsx", "SLAKE",   "Чийгийн мэдрэмж (Moist. Sens.)",   "MoistSens"),
}

HEADER_ROW = 4          # багануудын гарчиг байрлах мөр
FIRST_DATA_ROW = 5      # эхний өгөгдлийн мөр

# raw data / chart дэд хавтасны нэр янз бүр (01. Tensile, 03.Triaxial, 1. UCS ...)
RAW_KIND_PATTERNS = {
    "TENSILE": re.compile(r"tensile", re.I),
    "UCS": re.compile(r"ucs|uniax", re.I),
    "TRIAXIAL": re.compile(r"triax", re.I),
}
CHART_KIND_PATTERNS = {
    "UCS": re.compile(r"ucs|uniax", re.I),
    "TRIAXIAL": re.compile(r"triax", re.I),
    "SHEAR": re.compile(r"shear", re.I),
    "TENSILE": re.compile(r"tensile", re.I),
}

# Ямар тест raw / chart-тай тулгагдах вэ
RAW_TESTS = ("TENSILE", "UCS", "TRIAXIAL")
CHART_TESTS = ("UCS", "TRIAXIAL", "SHEAR")

SEVERITY_ORDER = {"critical": 0, "error": 1, "warning": 2, "info": 3}
