# -*- coding: utf-8 -*-
"""Шалгах дүрмүүд.

Дүрэм бүр код (RULE), хүндрэл (error/warning/info), монгол тайлбартай.
"""
from __future__ import annotations

import datetime as _dt
import math
import os
import re
from collections import defaultdict

from .config import CHART_TESTS, RAW_TESTS, TESTS
from .sources import get_chart, get_raw
from .util import (MONTH_MN, as_date, blank, close, is_err, median, norm, num, robust_z,
                    same_sample_id, sample_id_parts, txt)

PI = math.pi

# ------------------------------------------------------------------ бүртгэл -
RULES = {}


def R(code, severity, title, group="Ерөнхий"):
    RULES[code] = {"code": code, "severity": severity, "title": title, "group": group}
    return code


# нийтлэг
E_FORMULA   = R("E-FORMULA",   "error",   "Томьёоны алдаа (#N/A, #REF! г.м.)", "Бүрэн бус байдал")
I_LOOKUP    = R("I-LOOKUP",    "info",    "Холбогдох туршилтын мөр олдоогүй (#N/A)", "Хөндлөн шалгалт")
E_EMPTY     = R("E-EMPTY",     "error",   "Заавал бөглөх талбар хоосон", "Бүрэн бус байдал")
E_ORPHAN    = R("E-ORPHAN",    "error",   "ID байхгүй атлаа өгөгдөлтэй мөр", "Бүрэн бус байдал")
E_DUPROW    = R("E-DUPROW",    "error",   "Давхардсан LAB_ID", "Бүрэн бус байдал")
W_PERSON    = R("W-PERSON",    "warning", "Ажилтны нэр жагсаалтад алга", "Бүрэн бус байдал")
E_SIGNOFF   = R("E-SIGNOFF",   "error",   "TESTED / CHECKED бөглөгдөөгүй", "Бүрэн бус байдал")
W_QCQA      = R("W-QCQA",      "info",    "QC хяналтын гарын үсэг дутуу", "Бүрэн бус байдал")
E_HOLE      = R("E-HOLE",      "error",   "Цооногийн дугаар жагсаалтад алга", "Бүрэн бус байдал")

# --- дубликат дээж (dup.py) ---
_G_DUP = "Дубликат"
C_DUPLABID  = R("C-DUPLABID",  "critical", "Дубликатын LAB_ID гажсан", _G_DUP)
C_DUPSAME   = R("C-DUPSAME",   "critical", "Дубликат эх дээжтэй яг ижил утгатай", _G_DUP)
E_DUPNOORIG = R("E-DUPNOORIG", "error",   "Дубликатын эх дээж олдсонгүй", _G_DUP)
E_DUPFLAG   = R("E-DUPFLAG",   "error",   "DUP багана тэмдэглэгдээгүй", _G_DUP)
W_DUPMARK   = R("W-DUPMARK",   "warning", "DUP тэмдэгтэй ч дугаарт «D» алга", _G_DUP)
W_DUPDEV    = R("W-DUPDEV",    "warning", "Дубликат эх дээжээс хэт хазайсан", _G_DUP)
W_DUPNORAW  = R("W-DUPNORAW",  "warning", "Дубликатад түүхий файл алга", _G_DUP)
W_DUPNOCHART = R("W-DUPNOCHART", "warning", "Дубликатад chart алга", _G_DUP)
W_DUPNOPHOTO = R("W-DUPNOPHOTO", "warning", "Дубликатад зураг алга", _G_DUP)
W_DUPORPHAN = R("W-DUPORPHAN", "warning", "Дубликат файлд Excel мөр алга", _G_DUP)
W_DUPRATE   = R("W-DUPRATE",   "warning", "Дубликатын хувь хэмжээ бага", _G_DUP)

E_DATETEXT  = R("E-DATETEXT",  "error",   "Огноо текстээр бичигдсэн (Excel огноо биш)", "Огноо")
E_DATEBAD   = R("E-DATEBAD",   "error",   "Огноо танигдахгүй байна", "Огноо")
E_DATEORDER = R("E-DATEORDER", "error",   "Туршилтын огноо дээж авсан огнооноос өмнө", "Огноо")
E_DATEFUT   = R("E-DATEFUT",   "error",   "Ирээдүйн огноо", "Огноо")
W_DATEFAR   = R("W-DATEFAR",   "warning", "Огноо хэт хол зөрүүтэй (>1 жил)", "Огноо")

E_MASTER    = R("E-MASTER",    "warning", "SAM_ID мастер бүртгэлд алга", "Интервал")
E_INTERVAL  = R("E-INTERVAL",  "error",   "FROM / TO мастер бүртгэлээс зөрсөн", "Интервал")
E_LITH      = R("E-LITH",      "error",   "LITH мастер бүртгэлээс зөрсөн", "Интервал")
E_THK       = R("E-THK",       "error",   "THK ≠ TO − FROM", "Интервал")
E_DEPTH     = R("E-DEPTH",     "error",   "TO ≤ FROM (интервал буруу)", "Интервал")
E_XFILE     = R("E-XFILE",     "error",   "Файл хооронд интервал/литологи зөрсөн", "Интервал")

# геометр
E_MEAN      = R("E-MEAN",      "error",   "Дундаж (H_A / D_A) буруу бодогдсон", "Геометр")
W_SPREAD    = R("W-SPREAD",    "warning", "Хэмжилтүүдийн тархалт хэт их (дараалал солигдсон/буруу шивсэн)", "Геометр")
E_DIM       = R("E-DIM",       "error",   "Хэмжээ боломжит мужаас гарсан", "Геометр")
W_HD        = R("W-HD",        "warning", "H/D харьцаа стандартын мужаас гарсан", "Геометр")
E_AREA      = R("E-AREA",      "error",   "AREA ≠ π·D²/4", "Геометр")
E_VOL       = R("E-VOL",       "error",   "Эзэлхүүн буруу бодогдсон", "Геометр")

# raw / chart
E_NORAW     = R("E-NORAW",     "error",   "Түүхий өгөгдлийн файл олдсонгүй", "Raw тулгалт")
W_RAWDUP    = R("W-RAWDUP",    "warning", "Нэг дээжид олон түүхий файл байна", "Raw тулгалт")
E_PEAK      = R("E-PEAK",      "error",   "PEAK_L түүхий өгөгдлөөс зөрсөн", "Raw тулгалт")
E_TIME      = R("E-TIME",      "error",   "TIME_S түүхий өгөгдлөөс зөрсөн", "Raw тулгалт")
W_ORPHANRAW = R("W-ORPHANRAW", "warning", "Түүхий файл байгаа ч Excel-д мөр алга", "Raw тулгалт")
I_NOFOLDER  = R("I-NOFOLDER",  "info",    "Тухайн цооногийн эх файлууд хараахан байршаагүй", "Raw тулгалт")
E_RAWEMPTY  = R("E-RAWEMPTY",  "error",   "Түүхий файл хоосон (зөвхөн толгой мөр)", "Raw тулгалт")

E_NOCHART   = R("E-NOCHART",   "error",   "Chart (PDF) олдсонгүй", "Chart тулгалт")
E_CH_STR    = R("E-CH-STR",    "error",   "MAX_STR chart-аас зөрсөн", "Chart тулгалт")
E_CH_E      = R("E-CH-E",      "error",   "Esec / Etan chart-аас зөрсөн", "Chart тулгалт")
E_CH_GEOM   = R("E-CH-GEOM",   "error",   "Өндөр / талбай chart-аас зөрсөн", "Chart тулгалт")
E_CH_DEPTH  = R("E-CH-DEPTH",  "error",   "Гүний интервал chart-аас зөрсөн", "Chart тулгалт")
W_CH_LITH   = R("W-CH-LITH",   "warning", "Литологи chart-аас зөрсөн", "Chart тулгалт")
W_CH_DATE   = R("W-CH-DATE",   "error",   "Туршилтын огноо chart-аас зөрсөн", "Chart тулгалт")
W_CH_TECH   = R("W-CH-TECH",   "warning", "Техникчийн нэр chart-аас зөрсөн", "Chart тулгалт")
E_CH_ID     = R("E-CH-ID",     "error",   "Chart доторх дээжийн дугаар зөрсөн", "Chart тулгалт")
E_CH_CONF   = R("E-CH-CONF",   "error",   "Тэнхлэгийн даралт (CO_PRE) chart-аас зөрсөн", "Chart тулгалт")
E_CH_FIELD  = R("E-CH-FIELD",  "error",   "Chart дээрх талбар буруу бөглөгдсөн", "Chart тулгалт")
E_NOPYPDF   = R("E-NOPYPDF",   "error",   "pypdf сан суугаагүй тул Chart тулгалт хийгдсэнгүй", "Chart тулгалт")
E_NOCACHE   = R("E-NOCACHE",   "error",   "Excel-ийн томьёоны утга алга — файлыг нээж хадгална уу", "Бүрэн бус байдал")

# тооцоолол
E_CALC      = R("E-CALC",      "error",   "Томьёоны үр дүн буруу", "Тооцоолол")
E_SWAP      = R("E-SWAP",      "error",   "Масс/утга солигдсон байна", "Тооцоолол")
E_CONMASS   = R("E-CONMASS",   "error",   "Ижил сав/бюксны масс өөр өөр бичигдсэн", "Тооцоолол")
W_RANGE     = R("W-RANGE",     "warning", "Утга боломжит мужаас гарсан", "Муж")
W_STAT      = R("W-STAT",      "warning", "Литологийн дундажаас хэт хазайсан", "Статистик")
W_LIST      = R("W-LIST",      "warning", "Сонголтын жагсаалтад байхгүй утга", "Бүрэн бус байдал")
W_XREF      = R("W-XREF",      "warning", "Өөр туршилтын үр дүнтэй зөрчилдөв", "Хөндлөн шалгалт")
E_SEQ       = R("E-SEQ",       "error",   "Дараалал / логик зөрчил", "Тооцоолол")

# --- 2026-09 нэмэлт дүрмүүд ---
E_CH_NU     = R("E-CH-NU",     "error",   "Пуассоны коэффициент (PO_RATIO) chart-аас зөрсөн", "Chart тулгалт")
W_CHPARSE   = R("W-CHPARSE",   "warning", "Chart-аас талбар уншигдсангүй — тулгалт хийгдээгүй", "Chart тулгалт")
E_XLINK     = R("E-XLINK",     "error",   "Гадаад холбоосын (lookup) утга хуучирсан/тасарсан", "Хөндлөн шалгалт")
E_LOOKUPKEY = R("E-LOOKUPKEY", "error",   "Lookup өөр дээжийн (A/B/C) утгыг авсан", "Хөндлөн шалгалт")
E_XSDATE    = R("E-XSDATE",    "error",   "S_DATE файл хооронд зөрсөн", "Интервал")
E_XGEOM     = R("E-XGEOM",     "error",   "Нэг дээжийн хэмжээ/масс файл хооронд зөрсөн", "Геометр")
E_HARDCODE  = R("E-HARDCODE",  "error",   "Томьёо устаж утгаар солигдсон", "Бүрэн бус байдал")
E_MISSING   = R("E-MISSING",   "error",   "Туршилтын мөр дутуу (иж бүрдэл бүрэн биш)", "Бүрэн бус байдал")
E_MASSDRY   = R("E-MASSDRY",   "error",   "MASS_DRY ба A_MASS зөрсөн (шивэлтийн алдаа)", "Тооцоолол")
W_NOTTESTED = R("W-NOTTESTED", "warning", "Туршигдаагүй мөрөнд 0 бичсэн", "Бүрэн бус байдал")
W_PI        = R("W-PI",        "warning", "Томьёонд π-ийн оронд 3.14 ашигласан", "Тооцоолол")


# --------------------------------------------------- ноцтой алдааны жагсаалт -
# Эдгээр нь тайлагнасан ҮР ДҮН өөрөө буруу болохыг заана
# (бүртгэл дутуу / файл байхгүй зэрэг зохион байгуулалтын алдаанаас ялгаатай).
CRITICAL_RULES = {
    "E-PEAK",        # оргил ачаа түүхий өгөгдлөөс зөрсөн -> бат бөх буруу
    "E-CH-STR",      # бат бөх chart-аас зөрсөн
    "E-CH-E",        # Esec / Etan chart-аас зөрсөн
    "E-CH-CONF",     # тэнхлэгийн даралт буруу
    "E-CH-ID",       # chart өөр дээжийнх
    "E-CH-DEPTH",    # гүний интервал зөрсөн
    "E-CALC",        # томьёоны үр дүн буруу
    "E-SWAP",        # масс солигдсон
    "E-CONMASS",     # сав/бюксны масс буруу -> бүх чийг буруу
    "E-MEAN",        # дундаж хэмжээ буруу
    "E-AREA",        # талбай буруу -> хүчдэл буруу
    "E-VOL",         # эзэлхүүн буруу -> нягт буруу
    "E-DIM",         # хэмжээ боломжгүй утга
    "E-SEQ",         # логик зөрчил (дараалал, өсөлт)
    "E-DUPROW",      # давхардсан дугаар -> давхар тоологдоно
    "E-INTERVAL",    # мастерээс зөрсөн гүн
    "E-DEPTH",       # TO <= FROM
    "E-LITH",        # литологи зөрсөн
    "E-XFILE",       # файл хооронд зөрчилдөв
    "E-NOPYPDF",     # chart шалгалт бүхэлдээ хийгдээгүй
    "C-DUPLABID",    # дубликатын дугаар гажсан -> буруу дээж рүү холбогдоно
    "C-DUPSAME",     # дубликат хуулагдсан -> QA утгагүй болно
    "E-CH-NU",       # Пуассоны коэффициент chart-аас зөрсөн
}
for _c in CRITICAL_RULES:
    if _c in RULES:
        RULES[_c]["severity"] = "critical"

# ------------------------------------------------------ засах арга (default) -
FIX = {
    "E-FORMULA": "Томьёоны алдааны шалтгааныг (lookup-ийн түлхүүр, эх файл) шалгаж засах",
    "I-LOOKUP": "Холбогдох туршилтын мөр байгаа эсэхийг шалгах",
    "E-EMPTY": "Талбарыг журналаас бөглөх; туршигдаагүй бол шалтгааныг тэмдэглэх",
    "E-ORPHAN": "SAM_ID/LAB_ID-г бичих эсвэл илүү мөрийг устгах",
    "E-DUPROW": "Давхардсан мөрийн аль нь зөвийг тодруулж нөгөөг засах/устгах",
    "W-PERSON": "Нэрийг Lists жагсаалтын бичлэгтэй ижил болгох",
    "E-SIGNOFF": "TESTED/CHECKED-д хариуцсан хүний нэрийг бичих",
    "W-QCQA": "QC хяналтын гарын үсэг зурах",
    "E-HOLE": "01_Sample_prep.xlsx → dh_id sheet-д цооногийн дугаарыг нэмэх",
    "E-DATETEXT": "Огноог Excel огноо болгох",
    "E-DATEBAD": "Огноог зөв форматаар дахин бичих",
    "E-DATEORDER": "Туршилтын болон дээж авсан огноог журналаар шалгах",
    "E-DATEFUT": "Огноог журналаар шалгаж засах",
    "W-DATEFAR": "Огноог шалгах",
    "E-MASTER": "lith мастерт дээжийг нэмэх эсвэл SAM_ID-г засах",
    "E-INTERVAL": "FROM/TO-г lith мастертай ижил болгох (томьёог сэргээх)",
    "E-LITH": "LITH-г lith мастертай ижил болгох",
    "E-THK": "THK = TO − FROM болгох",
    "E-DEPTH": "FROM/TO-г шалгах",
    "E-XFILE": "Бусад файлтай ижил болгох (lith мастераас томьёогоор авах)",
    "E-MEAN": "Дундаж баганын томьёог сэргээх (AVERAGE)",
    "W-SPREAD": "H/D хэмжилтийг журналаар шалгах",
    "E-DIM": "Хэмжээг журналаар шалгах",
    "W-HD": "Дээжийн харьцааг шалгах",
    "E-AREA": "AREA томьёог сэргээх (PI()*D²/4)",
    "E-VOL": "VOL_CM3 томьёог сэргээх",
    "E-NORAW": "Машинаас түүхий файлыг экспортлож 3. Raw Data-д хадгалах",
    "W-RAWDUP": "Илүү файлыг устгах эсвэл нэрийг засах",
    "E-PEAK": "PEAK_L-г түүхий файлын ΔP-тэй ижил болгох",
    "E-TIME": "TIME_S-г түүхий файлын сүүлийн хугацаатай ижил болгох",
    "W-ORPHANRAW": "Excel-д мөр нэмэх эсвэл файлын нэрийг засах",
    "I-NOFOLDER": "Түүхий/chart файлуудыг байршуулах",
    "E-RAWEMPTY": "Машинаас дахин экспортлох; туршигдаагүй бол Excel-д 0 биш хоосон үлдээх",
    "E-NOCHART": "Chart PDF-г 4. Charts-д хадгалах",
    "E-CH-STR": "MAX_STR/PEAK_L-г chart-тай тулгаж засах",
    "E-CH-E": "Esec/Etan-г chart-аас хуулж засах",
    "E-CH-GEOM": "H/D хэмжилтийг chart болон журналтай тулгах",
    "E-CH-DEPTH": "FROM/TO эсвэл chart-ын Specimen label-г засах",
    "W-CH-LITH": "LITH эсвэл chart-ын Specimen type-г засах",
    "W-CH-DATE": "Журналаар баталгаажуулж T_DATE эсвэл chart-ын огноог засах",
    "W-CH-TECH": "Туршилтыг хэн хийснийг тодруулж TESTED эсвэл chart-ын Technician-г засах",
    "E-CH-ID": "Chart-ын Site талбар эсвэл файлын нэрийг засах (өөр дээжийн chart байж болзошгүй)",
    "E-CH-CONF": "CO_PRE-г chart-ын Confining pressure-тэй ижил болгох",
    "E-CH-FIELD": "Chart-ын Site талбарт дээжийн дугаарыг бичих",
    "E-CH-NU": "PO_RATIO-г chart-ын «Calculated at …» түвшний ν-ээр засах",
    "W-CHPARSE": "Chart-ын формат өөрчлөгдсөн эсэхийг шалгах; тухайн талбарыг гараар тулгах",
    "E-NOPYPDF": "vendor хавтсыг сэргээх эсвэл pypdf суулгах",
    "E-NOCACHE": "Файлыг Excel дээр нээгээд Ctrl+S дарж хадгалах",
    "E-CALC": "Томьёог сэргээх (гараар бичсэн утгыг томьёогоор солих)",
    "E-SWAP": "Массын утгуудыг журналаар шалгаж байранд нь бичих",
    "E-CONMASS": "Сав/бюксны дугаар эсвэл массыг журналаар шалгах",
    "W-RANGE": "Утгыг журналаар шалгах; литологид хэвийн бол анхаарахгүй",
    "W-STAT": "Утгыг журналаар шалгах",
    "W-LIST": "Жагсаалтаас сонгох",
    "W-XREF": "Хоёр туршилтын утгыг журналаар шалгах",
    "E-SEQ": "Утгуудын дарааллыг журналаар шалгах",
    "E-XLINK": "Эх файлыг нээгээд Data → Edit Links → Update Values хийж хадгалах",
    "E-LOOKUPKEY": "Lookup-ийн түлхүүрт TYPE/CODE (A/B/C) нэмэх, эсвэл тухайн дээжийн утгыг авах",
    "E-XSDATE": "S_DATE-г бусад файлтай ижил болгох (томьёогоор авах)",
    "E-XGEOM": "Хэмжээг журналаар шалгаж хоёр файлд ижил болгох",
    "E-HARDCODE": "Дээд/доод мөрийн томьёог энэ мөрөнд хуулж сэргээх",
    "E-MISSING": "Үр дүнг журналаас оруулах; туршигдаагүй бол Sample_Inspection-д шалтгааныг бичих",
    "E-MASSDRY": "MASS_DRY-г журналаар шалгаж засах",
    "W-NOTTESTED": "Туршигдаагүй бол PEAK_L, MAX_STR, TIME_S-г хоосон үлдээж шалтгааныг тэмдэглэх",
    "W-PI": "Томьёонд 3.14-ийн оронд PI() бичиж, баганаар хуулах",
    "C-DUPLABID": "LAB_ID-г SAM_ID-тай ижил дугаартай болгох",
    "C-DUPSAME": "Дубликатыг дахин хэмжих эсвэл зөв утгыг бичих",
    "E-DUPNOORIG": "Эх дээжийн мөрийг нэмэх эсвэл дугаарыг засах",
    "E-DUPFLAG": "DUP баганад D бичих",
    "W-DUPMARK": "LAB_ID-д _D нэмэх",
    "W-DUPDEV": "Эх ба дубликатын хэмжилтийг журналаар шалгах",
    "W-DUPNORAW": "Дубликатын түүхий файлыг хадгалах",
    "W-DUPNOCHART": "Дубликатын chart-ыг хадгалах",
    "W-DUPNOPHOTO": "Дубликатын зургийг хадгалах",
    "W-DUPORPHAN": "Excel-д мөр нэмэх эсвэл файлын нэрийг засах",
    "W-DUPRATE": "Дубликатын тоог нэмэх (Dup test list)",
}


def rng_lith(cfg, name, lith, default):
    """Литологийн тусгай муж (config «ranges_by_lith»), байхгүй бол ерөнхий муж."""
    by = cfg.get("ranges_by_lith") or {}
    v = (by.get(txt(lith).upper()) or {}).get(name)
    if v:
        return tuple(v)
    return cfg.rng(name, default)


def not_tested(r):
    """PEAK_L=0 (эсвэл хоосон) ба MAX_STR=0 — туршигдаагүй мөрөнд 0 бичсэн."""
    p, ms = r.n("PEAK_L"), r.n("MAX_STR")
    return ms == 0 and (p is None or p == 0)


# ------------------------------------------------------------------ Finding -
class Finding(dict):
    pass


class Ctx:
    """Шалгалтын нэг ажиллагааны контекст."""

    def __init__(self, cfg, data, master, raw_idx, chart_idx, cache, photo_idx=None):
        self.cfg = cfg
        self.data = data
        self.master = master
        self.raw_idx = raw_idx
        self.chart_idx = chart_idx
        self.photo_idx = photo_idx or {}
        self.cache = cache
        self.dup_summary = {}
        self.findings = []
        self._n = 0
        self.by_key = {}       # (test, key) -> row
        self.used_raw = set()
        self.raw_cov = {(h, k) for (h, k, _key) in raw_idx}
        self.chart_cov = {(h, k) for (h, k, _key) in chart_idx}
        self.reported_cov = set()
        self.cov = defaultdict(lambda: [0, 0])   # (test, шалгалт) -> [хийгдсэн, алгассан]
        self.extra_errors = []
        for test, d in data.items():
            for r in d.get("rows", []):
                if not r.get("__orphan__"):
                    self.by_key[(test, r.key)] = r

    def cover(self, test, check, done):
        """Хамрах хүрээ: шалгалт хийгдсэн эсвэл өгөгдөл дутуугаас алгассаныг тоолох."""
        self.cov[(test, check)][0 if done else 1] += 1

    # --- бүртгэх ---
    def add(self, row, rule, detail, column=None, value=None, expected=None, source=None, fix=None):
        cfg = self.cfg
        if rule in cfg["muted_rules"]:
            return
        sev = cfg["severity_overrides"].get(rule, RULES[rule]["severity"])
        self._n += 1
        d, _ = as_date(row.get("T_DATE") or row.get("TEST_DATE"), cfg["locale_date_order"])
        f = Finding(
            id=self._n,
            test=row.test,
            test_name=TESTS[row.test][3] if row.test in TESTS else row.test,
            rule=rule,
            group=RULES[rule]["group"],
            severity=sev,
            title=RULES[rule]["title"],
            detail=detail,
            hole=row.hole,
            sam_id=row.sam_id,
            lab_id=row.lab_id,
            key=row.key,
            excel_row=row.excel_row,
            file=row.filename,
            column=column or "",
            cell=row.cell(column) if column else "",
            value=_fmt(value),
            expected=_fmt(expected),
            source=source or "",
            date=d.isoformat() if d else "",
            month=("%04d-%02d" % (d.year, d.month)) if d else "",
            month_mn=(MONTH_MN[d.month] if d else ""),
            tested=row.s("TESTED"),
            checked=row.s("CHECKED"),
            lith=row.s("LITH"),
            fix=fix or FIX.get(rule, ""),
        )
        self.findings.append(f)

    def add_free(self, test, rule, detail, **kw):
        cfg = self.cfg
        if rule in cfg["muted_rules"]:
            return
        sev = cfg["severity_overrides"].get(rule, RULES[rule]["severity"])
        self._n += 1
        f = Finding(id=self._n, test=test,
                    test_name=TESTS[test][3] if test in TESTS else test,
                    rule=rule, group=RULES[rule]["group"], severity=sev,
                    title=RULES[rule]["title"], detail=detail,
                    hole=kw.get("hole", ""), sam_id=kw.get("sam_id", ""), lab_id=kw.get("lab_id", ""),
                    key=kw.get("key", ""), excel_row=kw.get("excel_row", ""), file=kw.get("file", ""),
                    column="", cell="", value=_fmt(kw.get("value")), expected=_fmt(kw.get("expected")),
                    source=kw.get("source", ""), date=kw.get("date", ""), month=kw.get("month", ""),
                    month_mn="", tested="", checked="", lith="",
                    fix=kw.get("fix") or FIX.get(rule, ""))
        self.findings.append(f)


def prec_tol(base_tol, prec):
    """Chart дээр бөөрөнхийлөгдсөн утгыг харьцуулах хүлцэл."""
    try:
        p = int(prec)
    except Exception:
        p = 2
    return max(float(base_tol), 0.5 * (10.0 ** -p) + 1e-9)


def _fmt(v):
    if v is None:
        return ""
    if isinstance(v, float):
        if abs(v) >= 1000 or (v and abs(v) < 0.001):
            return "%.4g" % v
        return ("%.4f" % v).rstrip("0").rstrip(".")
    return txt(v)


# =========================================================== нийтлэг дүрэм ==
REQUIRED = {
    "DENSITY":  ["SAM_ID", "LAB_ID", "T_DATE", "H_A", "D_A", "MASS_G", "DEN_MO", "TESTED", "CHECKED"],
    "MOIST":    ["SAM_ID", "LAB_ID", "T_DATE", "CON_ID", "CON_MASS", "MASS_1", "MASS_2", "W%", "TESTED", "CHECKED"],
    "SG":       ["SAM_ID", "LAB_ID", "T_DATE", "MASS_DRY", "C_MASS", "B_MASS", "B_SG", "TESTED", "CHECKED"],
    "TENSILE":  ["SAM_ID", "LAB_ID", "T_DATE", "H_A", "D_A", "PEAK_L", "MAX_STR", "F_TYPE", "TIME_S", "TESTED", "CHECKED"],
    "UCS":      ["SAM_ID", "LAB_ID", "T_DATE", "H_A", "D_A", "PEAK_L", "MAX_STR", "ESEC", "ETAN", "PO_RATIO", "F_TYPE", "TIME_S", "TESTED", "CHECKED"],
    "TRIAXIAL": ["SAM_ID", "LAB_ID", "CODE", "T_DATE", "H_A", "D_A", "CO_PRE", "PEAK_L", "MAX_STR", "F_TYPE", "TIME_S", "TESTED", "CHECKED"],
    "SHEAR":    ["SAM_ID", "LAB_ID", "TEST_DATE", "DIA_1", "DIA_2", "N1_LOAD", "N1_PEAK_L", "TESTED", "CHECKED"],
    "SLAKE":    ["SAM_ID", "LAB_ID", "T_DATE", "PAN_ID", "MASS_C", "MASS_A", "MASS_B", "MASS_W1", "MASS_W2", "INDEX_1", "INDEX_2", "TESTED", "CHECKED"],
    "MSENS":    ["SAM_ID", "LAB_ID", "T_DATE", "PAN_ID", "RATE_W", "RATE_TALUS", "RATE_CRACK", "RATE_BREAK", "RATING", "TESTED", "CHECKED"],
}


LOOKUP_COLS = {"Tensile_Mpa", "Ratio", "MO"}


def _pypdf_available():
    try:
        import pypdf  # noqa: F401
        return True
    except Exception:
        return False

BOREHOLE_SAMPLE_RE = re.compile(r"^[A-Z]{2,6}BH[_\-]?\d{4,6}[A-Z]?\s*-", re.I)


def is_borehole_sample(sam_id: str) -> bool:
    """Цооногийн дээж мөн үү (лабораторийн стандарт/шалгалтын дээж биш)."""
    return bool(BOREHOLE_SAMPLE_RE.match(sam_id or ""))


def check_common(ctx, test, rows):
    cfg = ctx.cfg
    today = _dt.date.today()
    grace = _dt.timedelta(days=int(cfg["future_date_grace_days"]))
    lith_master = ctx.master["lith"]
    people = ctx.master["people"]
    holes = ctx.master["holes"]
    itol = cfg.tol("interval_m", 0.005)
    seen = {}

    for r in rows:
        if r.get("__orphan__"):
            ctx.add(r, E_ORPHAN, "SAM_ID / LAB_ID хоосон боловч мөрөнд өгөгдөл бичигдсэн байна.")
            continue

        # --- томьёоны алдаа ---
        # lookup багана (MO, Tensile_Mpa …) алдаатай бол түүнээс хамаарсан баганын алдааг
        # давхар тоолохгүй — үндсэн шалтгааныг I-LOOKUP / E-XLINK мэдээлнэ.
        lookup_err = [h for h in LOOKUP_COLS if h in r.col_index and is_err(r.get(h))]
        for h in r.headers:
            if h and is_err(r.get(h)):
                if lookup_err and h not in LOOKUP_COLS:
                    continue
                if h in LOOKUP_COLS:
                    ctx.add(r, I_LOOKUP,
                            "'%s' баганад %s гарсан — өөр туршилтын (жишээ нь суналтын) мөр олдоогүй байна."
                            % (h, txt(r.get(h))), column=h, value=r.get(h))
                else:
                    ctx.add(r, E_FORMULA, "'%s' нүдэнд %s алдаа байна." % (h, txt(r.get(h))),
                            column=h, value=r.get(h))

        # --- заавал бөглөх ---
        for h in REQUIRED.get(test, []):
            if h in r.col_index and blank(r.get(h)):
                if h in ("TESTED", "CHECKED"):
                    ctx.add(r, E_SIGNOFF, "'%s' бөглөгдөөгүй." % h, column=h)
                else:
                    ctx.add(r, E_EMPTY, "'%s' талбар хоосон." % h, column=h)
        if "QC" in r.col_index and blank(r.get("QC")):
            ctx.add(r, W_QCQA, "QC хяналтын гарын үсэг дутуу.", column="QC")

        # --- давхардал ---
        k = r.key
        if k in seen:
            ctx.add(r, E_DUPROW, "Ижил түлхүүр '%s' %d-р мөрөнд аль хэдийн бүртгэгдсэн." % (k, seen[k]),
                    column="LAB_ID", value=r.lab_id)
        else:
            seen[k] = r.excel_row

        # --- ажилтны нэр ---
        for h in ("TESTED", "CHECKED", "QC"):
            v = r.s(h)
            if v and people and v not in people:
                ctx.add(r, W_PERSON, "'%s' = «%s» нь ажилтны жагсаалтад байхгүй." % (h, v),
                        column=h, value=v)

        # --- цооног ---
        is_bh = is_borehole_sample(r.sam_id)
        if holes and r.hole and is_bh and r.hole not in holes:
            tag = ("HOLE", r.hole)
            if tag not in ctx.reported_cov:          # цооног тус бүрт нэг л удаа
                ctx.reported_cov.add(tag)
                ctx.add(r, E_HOLE, "Цооног «%s» 01_Sample_prep → dh_id жагсаалтад алга. "
                        "Энэ цооногийн бүх мөрөнд хамаарах тул нэг л удаа мэдээлэв." % r.hole,
                        column="SAM_ID", value=r.hole, expected="dh_id-д нэмэх")

        # --- огноо ---
        dcol = "TEST_DATE" if "TEST_DATE" in r.col_index else "T_DATE"
        raw_d = r.get(dcol)
        d, is_text = as_date(raw_d, cfg["locale_date_order"])
        if not blank(raw_d):
            if d is None:
                ctx.add(r, E_DATEBAD, "«%s» огноо болгон уншигдахгүй байна." % txt(raw_d), column=dcol, value=raw_d)
            elif is_text:
                ctx.add(r, E_DATETEXT,
                        "Огноо текст хэлбэрээр («%s») бичигдсэн. Excel огноо болгон засах шаардлагатай." % txt(raw_d),
                        column=dcol, value=raw_d, expected=d.isoformat())
            if d and d > today + grace:
                ctx.add(r, E_DATEFUT, "Туршилтын огноо ирээдүйд (%s) байна." % d.isoformat(), column=dcol, value=d.isoformat())
        s, _ = as_date(r.get("S_DATE"), cfg["locale_date_order"])
        if d and s:
            if d < s:
                ctx.add(r, E_DATEORDER, "Туршилт %s < дээж авсан %s." % (d.isoformat(), s.isoformat()),
                        column=dcol, value=d.isoformat(), expected="≥ %s" % s.isoformat())
            elif (d - s).days > 400:
                ctx.add(r, W_DATEFAR, "Дээж авснаас хойш %d хоногийн дараа туршсан." % (d - s).days, column=dcol)

        # --- интервал ---
        fr, to, thk = r.n("FROM"), r.n("TO"), r.n("THK")
        if fr is not None and to is not None and to <= fr:
            ctx.add(r, E_DEPTH, "FROM=%s, TO=%s." % (_fmt(fr), _fmt(to)), column="TO", value=to, expected="> %s" % _fmt(fr))
        if fr is not None and to is not None and thk is not None and not close(thk, to - fr, abs_tol=itol):
            ctx.add(r, E_THK, "THK=%s, харин TO−FROM=%s." % (_fmt(thk), _fmt(to - fr)),
                    column="THK", value=thk, expected=to - fr)
        m = lith_master.get(r.sam_id)
        if r.sam_id and lith_master and is_bh:
            if not m:
                ctx.add(r, E_MASTER, "«%s» lith мастер бүртгэлд олдсонгүй." % r.sam_id, column="SAM_ID", value=r.sam_id)
            else:
                if fr is not None and m["from"] is not None and not close(fr, m["from"], abs_tol=itol):
                    ctx.add(r, E_INTERVAL, "FROM=%s, мастерт %s." % (_fmt(fr), _fmt(m["from"])),
                            column="FROM", value=fr, expected=m["from"], source="lith мастер")
                if to is not None and m["to"] is not None and not close(to, m["to"], abs_tol=itol):
                    ctx.add(r, E_INTERVAL, "TO=%s, мастерт %s." % (_fmt(to), _fmt(m["to"])),
                            column="TO", value=to, expected=m["to"], source="lith мастер")
                lv = r.s("LITH")
                if lv and m["lith"] and norm(lv) != norm(m["lith"]):
                    ctx.add(r, E_LITH, "LITH=«%s», мастерт «%s»." % (lv, m["lith"]),
                            column="LITH", value=lv, expected=m["lith"], source="lith мастер")


# ============================================================ геометр =======
def check_geometry(ctx, test, rows, hd_key=None):
    cfg = ctx.cfg
    atol = cfg.tol("abs_mean_mm", 0.01)
    dmin, dmax = cfg.rng("diameter_mm", (40, 110))
    hmin, hmax = cfg.rng("height_mm", (15, 175))
    sh = cfg.rng("spread_h_mm", 0.6)
    sd = cfg.rng("spread_d_mm", 0.6)
    for r in rows:
        if r.get("__orphan__"):
            continue
        H = [r.n("H_1"), r.n("H_2"), r.n("H_3")]
        D = [r.n("D_1"), r.n("D_2"), r.n("D_3")]
        for name, vals, avg_col, spread in (("Өндөр", H, "H_A", sh), ("Диаметр", D, "D_A", sd)):
            got = [v for v in vals if v is not None]
            if len(got) < 2:
                continue
            mean = sum(got) / len(got)
            av = r.n(avg_col)
            if av is not None and not close(av, mean, abs_tol=atol):
                ctx.add(r, E_MEAN, "%s дундаж %s байх ёстой, %s бичигдсэн." % (name, _fmt(mean), _fmt(av)),
                        column=avg_col, value=av, expected=mean)
            if max(got) - min(got) > spread:
                ctx.add(r, W_SPREAD,
                        "%s хэмжилтүүд: %s (зөрүү %s мм). Дараалал солигдсон эсвэл буруу шивсэн байж болзошгүй."
                        % (name, ", ".join(_fmt(v) for v in got), _fmt(max(got) - min(got))),
                        column=avg_col, value=max(got) - min(got), expected="≤ %s" % _fmt(spread))
        da, ha = r.n("D_A"), r.n("H_A")
        if da is not None and not (dmin <= da <= dmax):
            ctx.add(r, E_DIM, "Дундаж диаметр %s мм нь [%s; %s] мужаас гарсан." % (_fmt(da), _fmt(dmin), _fmt(dmax)),
                    column="D_A", value=da)
        if ha is not None and not (hmin <= ha <= hmax):
            ctx.add(r, E_DIM, "Дундаж өндөр %s мм нь [%s; %s] мужаас гарсан." % (_fmt(ha), _fmt(hmin), _fmt(hmax)),
                    column="H_A", value=ha)
        # H/D
        if hd_key and da and ha:
            lo, hi = cfg.rng(hd_key, (0, 99))
            ratio = ha / da
            hd = r.n("H_D")
            if hd is not None and not close(hd, ratio, rel_tol=0.01):
                ctx.add(r, E_MEAN, "H_D=%s, харин H_A/D_A=%s." % (_fmt(hd), _fmt(ratio)),
                        column="H_D", value=hd, expected=ratio)
            if not (lo <= ratio <= hi):
                ctx.add(r, W_HD, "H/D = %s; стандартын муж [%s; %s]." % (_fmt(ratio), _fmt(lo), _fmt(hi)),
                        column="H_D", value=ratio, expected="%s–%s" % (_fmt(lo), _fmt(hi)))
        # талбай ба эзэлхүүн
        ar = r.n("AREA") or r.n("AREA_XSEC")
        if da and ar is not None:
            exp = PI * da * da / 4.0
            if not close(ar, exp, abs_tol=cfg.tol("abs_area_mm2", 2.0), rel_tol=0.002):
                ctx.add(r, E_AREA, "AREA=%s мм², π·D²/4=%s мм²." % (_fmt(ar), _fmt(exp)),
                        column="AREA" if r.n("AREA") is not None else "AREA_XSEC", value=ar, expected=exp)
        vol = r.n("VOL_CM3")
        if vol is not None and ar and ha:
            exp = ar * ha / 1000.0
            if not close(vol, exp, abs_tol=cfg.tol("abs_vol_cm3", 0.5), rel_tol=0.005):
                ctx.add(r, E_VOL, "VOL_CM3=%s, харин AREA·H_A/1000=%s." % (_fmt(vol), _fmt(exp)),
                        column="VOL_CM3", value=vol, expected=exp)


# ======================================================= raw data тулгалт ===
def check_raw(ctx, test, rows):
    cfg = ctx.cfg
    ptol = cfg.tol("peak_kn_tensile" if test == "TENSILE" else "peak_kn", 0.15)
    ttol = cfg.tol("time_s", 1.6)
    for r in rows:
        if r.get("__orphan__") or not is_borehole_sample(r.sam_id):
            continue
        if (r.hole, test) not in ctx.raw_cov:
            tag = ("RAW", r.hole, test)
            if tag not in ctx.reported_cov:
                ctx.reported_cov.add(tag)
                ctx.add(r, I_NOFOLDER,
                        "«%s» цооногийн %s түүхий өгөгдөл 3. Raw Data дотор огт байхгүй тул тулгалт хийгдсэнгүй."
                        % (r.hole, test), source="3. Raw Data")
            continue
        paths = ctx.raw_idx.get((r.hole, test, r.key)) or []
        if not paths:
            # цооногийн нэр өөр бичигдсэн тохиолдолд түлхүүрээр л хайх
            for (h, k, key), pp in ctx.raw_idx.items():
                if k == test and key == r.key:
                    paths = pp
                    break
        if not paths:
            ctx.add(r, E_NORAW, "«%s» дээжийн %s түүхий файл (3. Raw Data) олдсонгүй." % (r.key, test),
                    column="PEAK_L", source="3. Raw Data")
            continue
        if len(paths) > 1:
            ctx.add(r, W_RAWDUP, "%d файл олдлоо: %s" % (len(paths), ", ".join(os.path.basename(p) for p in paths)),
                    source="3. Raw Data")
        path = paths[0]
        for p in paths:
            ctx.used_raw.add(p)
        rec = get_raw(path, ctx.cache)
        nt = not_tested(r)
        if rec.get("error"):
            ctx.cover(test, "raw PEAK_L / TIME_S", False)
            if nt and ("тоон утга алга" in rec["error"] or "хоосон" in rec["error"]):
                continue   # туршигдаагүй дээж: W-NOTTESTED-ээр мэдээлнэ
            if "тоон утга алга" in rec["error"] or "хоосон" in rec["error"]:
                ctx.add(r, E_RAWEMPTY,
                        "«%s» файлд зөвхөн толгой мөр байна — машинаас өгөгдөл бүрэн экспортлогдоогүй."
                        % os.path.basename(path), column="PEAK_L", source=os.path.basename(path))
            else:
                ctx.add(r, E_NORAW, "Түүхий файл уншигдсангүй (%s): %s" % (os.path.basename(path), rec["error"]),
                        source=path)
            continue
        peak = r.n("PEAK_L")
        ctx.cover(test, "raw PEAK_L / TIME_S", peak is not None)
        if peak is not None:
            peak_kn = peak / 1000.0 if test == "TENSILE" else peak
            exp = rec["dload_max"]
            if not close(peak_kn, exp, abs_tol=ptol):
                unit = "Н" if test == "TENSILE" else "кН"
                ctx.add(r, E_PEAK,
                        "PEAK_L=%s %s, харин түүхий өгөгдлөөр ΔP = %s − %s = %s кН."
                        % (_fmt(peak), unit, _fmt(rec["load_max"]), _fmt(rec["load0"]), _fmt(exp)),
                        column="PEAK_L", value=peak,
                        expected=(exp * 1000 if test == "TENSILE" else exp),
                        source=os.path.basename(path))
        t = r.n("TIME_S")
        if nt and rec.get("dload_max", 0) <= ptol:
            continue   # ачаа өсөөгүй = туршигдаагүй; TIME_S=0 нь W-NOTTESTED-д орсон
        if t is not None and rec.get("t_max") is not None:
            if not close(t, rec["t_max"], abs_tol=ttol):
                ctx.add(r, E_TIME,
                        "TIME_S=%s сек, түүхий өгөгдлийн нийт хугацаа %s сек (оргил үед %s сек)."
                        % (_fmt(t), _fmt(rec["t_max"]), _fmt(rec.get("t_at_peak"))),
                        column="TIME_S", value=t, expected=rec["t_max"], source=os.path.basename(path))


def check_orphan_raw(ctx):
    """Excel-д мөр нь байхгүй түүхий файлууд."""
    for (hole, kind, key), paths in ctx.raw_idx.items():
        if kind not in RAW_TESTS:
            continue
        if (kind, key) in ctx.by_key:
            continue
        base = re.sub(r"[A-E]$", "", key)
        if (kind, base) in ctx.by_key:
            continue
        ctx.add_free(kind, W_ORPHANRAW,
                     "«%s» файл байгаа ч %s Excel дээр холбогдох мөр алга." % (os.path.basename(paths[0]), kind),
                     hole=hole, key=key, lab_id=key, source=paths[0], file=os.path.basename(paths[0]))


# ========================================================= chart тулгалт ====
def check_charts(ctx, test, rows):
    cfg = ctx.cfg
    if not _pypdf_available():
        first = next((r for r in rows if not r.get("__orphan__")), None)
        if first is not None and "PYPDF" not in ctx.reported_cov:
            ctx.reported_cov.add("PYPDF")
            ctx.add(first, E_NOPYPDF,
                    "PDF уншигч (pypdf) сан энэ компьютер дээр суугаагүй байна. "
                    "Chart-тай холбоотой бүх шалгалт (бат бөх, модуль, гүн, огноо, техникч) хийгдсэнгүй. "
                    "«6. QC Checker\\vendor» хавтас байгаа эсэхийг шалгах эсвэл "
                    "«py -3 -m pip install pypdf» гэж суулгана уу.",
                    source="4. Charts")
        return
    for r in rows:
        if r.get("__orphan__") or not is_borehole_sample(r.sam_id):
            continue
        if (r.hole, test) not in ctx.chart_cov:
            tag = ("CHART", r.hole, test)
            if tag not in ctx.reported_cov:
                ctx.reported_cov.add(tag)
                ctx.add(r, I_NOFOLDER,
                        "«%s» цооногийн %s chart (PDF) 4. Charts дотор огт байхгүй тул тулгалт хийгдсэнгүй."
                        % (r.hole, test), source="4. Charts")
            continue
        paths = ctx.chart_idx.get((r.hole, test, r.key)) or []
        if not paths:
            for (h, k, key), pp in ctx.chart_idx.items():
                if k == test and key == r.key:
                    paths = pp
                    break
        if not paths:
            ctx.add(r, E_NOCHART, "«%s» дээжийн %s chart (PDF) олдсонгүй." % (r.key, test), source="4. Charts")
            continue
        path = paths[0]
        ch = get_chart(path, ctx.cache, cfg["locale_date_order"])
        if ch.get("error"):
            ctx.add(r, E_NOCHART, "Chart уншигдсангүй (%s): %s" % (os.path.basename(path), ch["error"]), source=path)
            continue
        fn = os.path.basename(path)

        # chart-аас уншигдаагүй талбар -> тулгалт чимээгүй алгасагдахгүйн тулд мэдээлнэ
        if test in ("UCS", "TRIAXIAL"):
            fields = [("огноо", "date", "T_DATE"),     # Site хоосныг E-CH-FIELD мэдээлдэг
                      ("өндөр", "height", "H_A"), ("бат бөх", "max_str", "MAX_STR"),
                      ("Esec", "esec", "ESEC"), ("Etan", "etan", "ETAN"), ("Пуассон ν", "nu_calc", "PO_RATIO")]
            if test == "TRIAXIAL":
                fields.append(("тэнхлэгийн даралт", "confining", "CO_PRE"))
            miss = []
            for lab, key, col in fields:
                has_x = not blank(r.get(col))
                got = ch.get(key) not in (None, "")
                if has_x:
                    ctx.cover(test, "chart %s" % lab, got)
                    if not got:
                        miss.append(lab)
            if miss:
                ctx.add(r, W_CHPARSE, "Chart-аас уншигдаагүй: %s — эдгээр тулгалт хийгдсэнгүй." % ", ".join(miss),
                        source=fn)

        # chart-ийн талбарууд зөв бөглөгдсөн эсэх
        st_raw = ch.get("spec_type") or ""
        if BOREHOLE_SAMPLE_RE.match(st_raw):
            ctx.add(r, E_CH_FIELD,
                    "Chart дээр «Specimen type» талбарт дээжийн дугаар («%s») бичигдсэн, «Site» талбар хоосон байна."
                    % st_raw, column="SAM_ID", value=st_raw, source=fn)
            ch = dict(ch)
            ch["site"], ch["spec_type"] = st_raw, None
        elif not (ch.get("site") or "").strip():
            ctx.add(r, E_CH_FIELD, "Chart дээр «Site» (дээжийн дугаар) талбар хоосон байна.",
                    column="SAM_ID", source=fn)

        # дээжийн дугаар
        site = ch.get("site") or ""
        if site and r.sam_id:
            excel_id = r.sam_id + (r.code if r.code and not sample_id_parts(r.sam_id + r.code) is None else "")
            if not (same_sample_id(site, r.sam_id) or same_sample_id(site, excel_id)):
                ctx.add(r, E_CH_ID, "Chart дээр «%s», Excel дээр «%s»." % (site, r.sam_id),
                        column="SAM_ID", value=r.sam_id, expected=site, source=fn)

        # гүн
        fr, to = r.n("FROM"), r.n("TO")
        dtol = prec_tol(cfg.tol("pdf_depth_m", 0.02), ch.get("depth_prec", 2))
        if ch.get("from") is not None and fr is not None and not close(fr, ch["from"], abs_tol=dtol):
            ctx.add(r, E_CH_DEPTH, "FROM: Excel %s / chart %s." % (_fmt(fr), _fmt(ch["from"])),
                    column="FROM", value=fr, expected=ch["from"], source=fn)
        if ch.get("to") is not None and to is not None and not close(to, ch["to"], abs_tol=dtol):
            ctx.add(r, E_CH_DEPTH, "TO: Excel %s / chart %s." % (_fmt(to), _fmt(ch["to"])),
                    column="TO", value=to, expected=ch["to"], source=fn)

        # литологи
        st = ch.get("spec_type")
        if st and r.s("LITH") and norm(st) != norm(r.s("LITH")):
            ctx.add(r, W_CH_LITH, "LITH: Excel «%s» / chart «%s»." % (r.s("LITH"), st),
                    column="LITH", value=r.s("LITH"), expected=st, source=fn)

        # хэмжээ
        if ch.get("height") is not None and r.n("H_A") is not None:
            if not close(r.n("H_A"), ch["height"],
                         abs_tol=prec_tol(cfg.tol("pdf_height_mm", 0.06), ch.get("height_prec", 2))):
                ctx.add(r, E_CH_GEOM, "H_A: Excel %s / chart %s мм." % (_fmt(r.n("H_A")), _fmt(ch["height"])),
                        column="H_A", value=r.n("H_A"), expected=ch["height"], source=fn)
        area_cm2 = ch.get("area")
        if area_cm2 is None and ch.get("area_mm2") is not None:
            area_cm2 = ch["area_mm2"] / 100.0
        ex_area = r.n("AREA") or r.n("AREA_XSEC")
        if area_cm2 is not None and ex_area is not None:
            if not close(ex_area / 100.0, area_cm2,
                         abs_tol=prec_tol(cfg.tol("pdf_area_cm2", 0.03), ch.get("area_prec", 2))):
                ctx.add(r, E_CH_GEOM, "Талбай: Excel %s см² / chart %s см²." % (_fmt(ex_area / 100.0), _fmt(area_cm2)),
                        column="AREA" if r.n("AREA") is not None else "AREA_XSEC",
                        value=ex_area / 100.0, expected=area_cm2, source=fn)

        # бат бөх ба модуль
        stol = cfg.tol("pdf_strength_mpa", 0.2)
        mtol = cfg.tol("pdf_modulus", 0.2)
        ms = r.n("MAX_STR")
        if ch.get("max_str") is not None and ms is not None and not close(ms, ch["max_str"], abs_tol=stol):
            ctx.add(r, E_CH_STR, "MAX_STR: Excel %s / chart %s МПа." % (_fmt(ms), _fmt(ch["max_str"])),
                    column="MAX_STR", value=ms, expected=ch["max_str"], source=fn)
        for col, ck in (("ESEC", "esec"), ("ETAN", "etan")):
            v, cv = r.n(col), ch.get(ck)
            if v is not None and cv is not None and not close(v, cv, abs_tol=mtol):
                ctx.add(r, E_CH_E, "%s: Excel %s / chart %s кН/мм²." % (col, _fmt(v), _fmt(cv)),
                        column=col, value=v, expected=cv, source=fn)

        # тэнхлэгийн даралт
        if test == "TRIAXIAL" and ch.get("confining") is not None and r.n("CO_PRE") is not None:
            if not close(r.n("CO_PRE"), ch["confining"], abs_tol=0.05):
                ctx.add(r, E_CH_CONF, "CO_PRE: Excel %s / chart %s МПа." % (_fmt(r.n("CO_PRE")), _fmt(ch["confining"])),
                        column="CO_PRE", value=r.n("CO_PRE"), expected=ch["confining"], source=fn)

        # огноо
        if ch.get("date"):
            d, _ = as_date(r.get("T_DATE") or r.get("TEST_DATE"), cfg["locale_date_order"])
            if d and ch["date"] != d.isoformat():
                diff = (d - _dt.date.fromisoformat(ch["date"])).days
                ctx.add(r, W_CH_DATE, "Туршилтын огноо: Excel %s / chart %s (%+d хоног)."
                        % (d.isoformat(), ch["date"], diff),
                        column="T_DATE", value=d.isoformat(), expected=ch["date"], source=fn)

        # техникч
        if ch.get("technician") and r.s("TESTED") and norm(ch["technician"]) != norm(r.s("TESTED")):
            ctx.add(r, W_CH_TECH, "TESTED: Excel «%s» / chart «%s»." % (r.s("TESTED"), ch["technician"]),
                    column="TESTED", value=r.s("TESTED"), expected=ch["technician"], source=fn)

        # Пуассоны коэффициент: chart-ын «Calculated at a vertical stress of X» түвшний ν
        nu, pr = ch.get("nu_calc"), r.n("PO_RATIO")
        if test in ("UCS", "TRIAXIAL") and nu is not None and pr is not None:
            if not close(pr, nu, abs_tol=cfg.tol("pdf_poisson", 0.0015)):
                ctx.add(r, E_CH_NU, "PO_RATIO: Excel %s / chart %s (σ = %s МПа түвшинд)."
                        % (_fmt(pr), _fmt(nu), _fmt(ch.get("calc_stress"))),
                        column="PO_RATIO", value=pr, expected=nu, source=fn)


# ======================================================= тестийн тооцоолол ==
def check_density(ctx, rows):
    cfg = ctx.cfg
    rel = cfg.tol("rel_formula", 0.005)
    lo, hi = cfg.rng("density_gcm3", (1.4, 3.3))
    for r in rows:
        if r.get("__orphan__"):
            continue
        m, v = r.n("MASS_G"), r.n("VOL_CM3")
        dm, dd, mo = r.n("DEN_MO"), r.n("DEN_DR"), r.n("MO")
        if m and v and dm is not None and not close(dm, m / v, rel_tol=rel):
            ctx.add(r, E_CALC, "DEN_MO=%s, харин MASS_G/VOL_CM3=%s." % (_fmt(dm), _fmt(m / v)),
                    column="DEN_MO", value=dm, expected=m / v)
        if dm and mo is not None and dd is not None:
            exp = dm / (1 + mo / 100.0)
            if not close(dd, exp, rel_tol=rel):
                ctx.add(r, E_CALC, "DEN_DR=%s, харин DEN_MO/(1+MO/100)=%s." % (_fmt(dd), _fmt(exp)),
                        column="DEN_DR", value=dd, expected=exp)
        llo, lhi = rng_lith(cfg, "density_gcm3", r.s("LITH"), (lo, hi))
        for col in ("DEN_MO", "DEN_DR"):
            x = r.n(col)
            if x is not None and not (llo <= x <= lhi):
                ctx.add(r, W_RANGE, "%s = %s г/см³, «%s» литологийн боломжит муж [%s; %s]."
                        % (col, _fmt(x), r.s("LITH"), _fmt(llo), _fmt(lhi)), column=col, value=x)
        if dm is not None and dd is not None and dd > dm + 1e-9:
            ctx.add(r, E_SEQ, "Хуурай нягт (%s) чийгтэй нягтаас (%s) их байна." % (_fmt(dd), _fmt(dm)),
                    column="DEN_DR", value=dd, expected="≤ %s" % _fmt(dm))


def check_moist(ctx, rows):
    cfg = ctx.cfg
    rel = cfg.tol("rel_formula", 0.005)
    lo, hi = cfg.rng("moisture_pct", (0, 30))
    ctol = cfg.tol("container_mass_g", 0.05)
    con = defaultdict(list)
    for r in rows:
        if r.get("__orphan__"):
            continue
        m1, m2, cm = r.n("MASS_1"), r.n("MASS_2"), r.n("CON_MASS")
        mw, ms, w = r.n("MASS_W"), r.n("MASS_S"), r.n("W%")
        if m1 is not None and m2 is not None:
            if m1 < m2:
                ctx.add(r, E_SWAP, "MASS_1 (нойтон, %s) < MASS_2 (хуурай, %s) — солигдсон байж болзошгүй."
                        % (_fmt(m1), _fmt(m2)), column="MASS_1", value=m1, expected="> %s" % _fmt(m2))
            if mw is not None and not close(mw, m1 - m2, abs_tol=0.02):
                ctx.add(r, E_CALC, "MASS_W=%s, харин MASS_1−MASS_2=%s." % (_fmt(mw), _fmt(m1 - m2)),
                        column="MASS_W", value=mw, expected=m1 - m2)
        if m2 is not None and cm is not None and ms is not None and not close(ms, m2 - cm, abs_tol=0.02):
            ctx.add(r, E_CALC, "MASS_S=%s, харин MASS_2−CON_MASS=%s." % (_fmt(ms), _fmt(m2 - cm)),
                    column="MASS_S", value=ms, expected=m2 - cm)
        if mw is not None and ms and w is not None and not close(w, mw / ms * 100.0, rel_tol=rel):
            ctx.add(r, E_CALC, "W%%=%s, харин MASS_W/MASS_S·100=%s." % (_fmt(w), _fmt(mw / ms * 100.0)),
                    column="W%", value=w, expected=mw / ms * 100.0)
        if w is not None and not (lo <= w <= hi):
            ctx.add(r, W_RANGE, "Чийг %s%%, боломжит муж [%s; %s]." % (_fmt(w), _fmt(lo), _fmt(hi)),
                    column="W%", value=w)
        cid = r.s("CON_ID")
        if cid and cm is not None:
            con[cid].append((cm, r))
    # ижил бюкс -> ижил масс
    for cid, items in con.items():
        masses = [m for m, _ in items]
        med = median(masses)
        for m, r in items:
            if med is not None and abs(m - med) > ctol:
                ctx.add(r, E_CONMASS,
                        "«%s» савны масс энэ мөрөнд %s, бусад %d мөрөнд ихэвчлэн %s."
                        % (cid, _fmt(m), len(items) - 1, _fmt(med)),
                        column="CON_MASS", value=m, expected=med)


def check_sg(ctx, rows):
    """Хувийн жин.

    04_SG-ийн томьёонууд хуурай массаар A_MASS-г ашигладаг (B_SG = A/(B−C), ABS = (B−A)/A …),
    MASS_DRY томьёонд ордоггүй. Тиймээс тооцооллыг A_MASS-аар шалгаж, MASS_DRY ↔ A_MASS
    зөрүүг тусад нь (шивэлтийн алдаа гэж) мэдээлнэ.
    """
    cfg = ctx.cfg
    rel = cfg.tol("rel_formula", 0.005)
    alo, ahi = cfg.rng("absorption_pct", (0, 20))
    plo, phi = cfg.rng("porosity_pct", (0, 40))
    for r in rows:
        if r.get("__orphan__"):
            continue
        lo, hi = rng_lith(cfg, "sg", r.s("LITH"), (1.7, 3.4))
        dry, c, b, a = r.n("MASS_DRY"), r.n("C_MASS"), r.n("B_MASS"), r.n("A_MASS")
        base = a if a is not None else dry
        bname = "A_MASS" if a is not None else "MASS_DRY"
        if base is None or c is None or b is None:
            continue
        den = b - c
        if den <= 0:
            ctx.add(r, E_SEQ, "B_MASS (%s) ≤ C_MASS (%s)." % (_fmt(b), _fmt(c)), column="C_MASS", value=c)
            continue
        if b < base - 0.01:
            ctx.add(r, E_SWAP, "B_MASS (ханасан, %s) < %s (%s) — солигдсон байж болзошгүй."
                    % (_fmt(b), bname, _fmt(base)), column="B_MASS", value=b, expected="≥ %s" % _fmt(base))
        if a is not None and dry is not None and not close(a, dry, abs_tol=0.05):
            if abs(a - dry) > 1.0 or dry > b + 0.01 or dry <= c:
                why = []
                if dry > b + 0.01:
                    why.append("MASS_DRY ханасан масс B_MASS=%s-ээс их — боломжгүй" % _fmt(b))
                why.append("томьёо A_MASS=%s-г ашигладаг тул B_SG, ABS, POR нь A_MASS-аар бодогдсон" % _fmt(a))
                ctx.add(r, E_MASSDRY, "MASS_DRY=%s, A_MASS=%s (%s)." % (_fmt(dry), _fmt(a), "; ".join(why)),
                        column="MASS_DRY", value=dry, expected=a,
                        fix="Журналаар шалгаж MASS_DRY-г засах (A_MASS=%s-тэй ижил байх ёстой)" % _fmt(a))
            else:
                ctx.add(r, W_XREF, "A_MASS (%s) ба MASS_DRY (%s) %s г зөрж байна; ABS, POR-т нөлөөлнө."
                        % (_fmt(a), _fmt(dry), _fmt(abs(a - dry))), column="A_MASS", value=a, expected=dry)
        bases = [base] + ([dry] if (dry is not None and a is not None and abs(dry - a) > 1e-9) else [])
        def alt(fn):
            out = []
            for x in bases:
                try:
                    out.append(fn(x))
                except ZeroDivisionError:
                    pass
            return out
        alts = {
            "B_SG": alt(lambda x: x / den),
            "SSD": [b / den],
            "A_GS": alt(lambda x: x / (x - c)) if base - c > 0 else [],
            "ABS": alt(lambda x: (b - x) / x * 100.0),
            "POR": alt(lambda x: (b - x) / den * 100.0),
        }
        for col, exps in alts.items():
            v = r.n(col)
            if v is None or not exps:
                continue
            if not any(close(v, e, rel_tol=rel, abs_tol=1e-4) for e in exps):
                ctx.add(r, E_CALC, "%s=%s, %s-аар тооцоолсноор %s." % (col, _fmt(v), bname, _fmt(exps[0])),
                        column=col, value=v, expected=exps[0])
        for col, (l, h) in (("B_SG", (lo, hi)), ("A_GS", (lo, hi)), ("ABS", (alo, ahi)), ("POR", (plo, phi))):
            v = r.n(col)
            if v is not None and not (l <= v <= h):
                ctx.add(r, W_RANGE, "%s = %s, «%s» литологийн боломжит муж [%s; %s]."
                        % (col, _fmt(v), r.s("LITH"), _fmt(l), _fmt(h)), column=col, value=v)
        if r.n("A_GS") is not None and r.n("B_SG") is not None and r.n("A_GS") < r.n("B_SG") - 1e-6:
            ctx.add(r, E_SEQ, "A_GS (%s) < B_SG (%s) байж болохгүй." % (_fmt(r.n("A_GS")), _fmt(r.n("B_SG"))),
                    column="A_GS", value=r.n("A_GS"))


def check_tensile(ctx, rows):
    cfg = ctx.cfg
    lo, hi = cfg.rng("tensile_mpa", (0.05, 30))
    tlo, thi = cfg.rng("test_time_s", (3, 3600))
    for r in rows:
        if r.get("__orphan__"):
            continue
        if not_tested(r):
            ctx.add(r, W_NOTTESTED, "PEAK_L=%s, MAX_STR=0, TIME_S=%s — туршилт хийгдээгүй бол 0 биш хоосон байх ёстой "
                    "(0 МПа нь үр дүн мэт тооцогдоно)." % (_fmt(r.n("PEAK_L")), _fmt(r.n("TIME_S"))),
                    column="MAX_STR", value=0, expected="хоосон")
            continue
        p, d, h, ms = r.n("PEAK_L"), r.n("D_A"), r.n("H_A"), r.n("MAX_STR")
        if p and d and h and ms is not None:
            exp = 2.0 * p / (PI * d * h)
            if not close(ms, exp, rel_tol=0.01):
                ctx.add(r, E_CALC, "MAX_STR=%s, харин 2·P/(π·D·L)=%s МПа." % (_fmt(ms), _fmt(exp)),
                        column="MAX_STR", value=ms, expected=exp)
        if ms is not None and not (lo <= ms <= hi):
            ctx.add(r, W_RANGE, "Суналтын бат бөх %s МПа, боломжит муж [%s; %s]." % (_fmt(ms), _fmt(lo), _fmt(hi)),
                    column="MAX_STR", value=ms)
        t = r.n("TIME_S")
        if t is not None and not (tlo <= t <= thi):
            ctx.add(r, W_RANGE, "Туршилтын хугацаа %s сек." % _fmt(t), column="TIME_S", value=t)
        ang = r.s("ANG")
        if ang and ang not in ("0", "45", "90"):
            ctx.add(r, W_LIST, "ANG=«%s» (0/45/90 байх ёстой)." % ang, column="ANG", value=ang)


def check_ucs(ctx, rows):
    cfg = ctx.cfg
    lo, hi = cfg.rng("ucs_mpa", (0.5, 300))
    plo, phi = cfg.rng("poisson", (0.03, 0.49))
    tlo, thi = cfg.rng("test_time_s", (3, 3600))
    for r in rows:
        if r.get("__orphan__"):
            continue
        if not_tested(r):
            ctx.add(r, W_NOTTESTED, "PEAK_L=%s, MAX_STR=0 — туршилт хийгдээгүй бол 0 биш хоосон байх ёстой."
                    % _fmt(r.n("PEAK_L")), column="MAX_STR", value=0, expected="хоосон")
            continue
        p, ar, ms = r.n("PEAK_L"), r.n("AREA"), r.n("MAX_STR")
        if p and ar and ms is not None:
            exp = p * 1000.0 / ar
            if not close(ms, exp, rel_tol=0.005):
                ctx.add(r, E_CALC, "MAX_STR=%s, харин PEAK_L·1000/AREA=%s МПа." % (_fmt(ms), _fmt(exp)),
                        column="MAX_STR", value=ms, expected=exp)
        if ms is not None and not (lo <= ms <= hi):
            ctx.add(r, W_RANGE, "UCS %s МПа, боломжит муж [%s; %s]." % (_fmt(ms), _fmt(lo), _fmt(hi)),
                    column="MAX_STR", value=ms)
        tm, rt = r.n("Tensile_Mpa"), r.n("Ratio")
        if tm and ms is not None and rt is not None and not close(rt, ms / tm, rel_tol=0.005):
            ctx.add(r, E_CALC, "Ratio=%s, харин MAX_STR/Tensile_Mpa=%s." % (_fmt(rt), _fmt(ms / tm)),
                    column="Ratio", value=rt, expected=ms / tm)
        pr = r.n("PO_RATIO")
        if pr is not None and not (plo <= pr <= phi):
            ctx.add(r, W_RANGE, "Пуассоны коэффициент %s, боломжит муж [%s; %s]." % (_fmt(pr), _fmt(plo), _fmt(phi)),
                    column="PO_RATIO", value=pr)
        es, et = r.n("ESEC"), r.n("ETAN")
        if es is not None and es <= 0:
            ctx.add(r, W_RANGE, "ESEC=%s (эерэг байх ёстой)." % _fmt(es), column="ESEC", value=es)
        if et is not None and et <= 0:
            ctx.add(r, W_RANGE, "ETAN=%s (эерэг байх ёстой)." % _fmt(et), column="ETAN", value=et)
        if es and et and (et > es * 3 or et < es * 0.33):
            ctx.add(r, W_RANGE, "Esec=%s, Etan=%s — харьцаа ер бусын." % (_fmt(es), _fmt(et)),
                    column="ETAN", value=et)
        t = r.n("TIME_S")
        if t is not None and not (tlo <= t <= thi):
            ctx.add(r, W_RANGE, "Туршилтын хугацаа %s сек." % _fmt(t), column="TIME_S", value=t)
        ratio = r.n("Ratio")
        if ratio is not None and not (3 <= ratio <= 40):
            ctx.add(r, W_RANGE, "UCS/Tensile харьцаа %s (ер нь 5–25)." % _fmt(ratio), column="Ratio", value=ratio)


def check_triaxial(ctx, rows):
    cfg = ctx.cfg
    lo, hi = cfg.rng("triaxial_mpa", (1, 500))
    flo, fhi = cfg.rng("friction_deg", (10, 70))
    plo, phi = cfg.rng("poisson", (0.03, 0.49))
    groups = defaultdict(list)
    for r in rows:
        if r.get("__orphan__"):
            continue
        p, ar, ms = r.n("PEAK_L"), r.n("AREA"), r.n("MAX_STR")
        if p and ar and ms is not None:
            exp = p * 1000.0 / ar
            if not close(ms, exp, rel_tol=0.005):
                ctx.add(r, E_CALC, "MAX_STR=%s, харин PEAK_L·1000/AREA=%s МПа." % (_fmt(ms), _fmt(exp)),
                        column="MAX_STR", value=ms, expected=exp)
        if ms is not None and not (lo <= ms <= hi):
            ctx.add(r, W_RANGE, "σ1 = %s МПа, боломжит муж [%s; %s]." % (_fmt(ms), _fmt(lo), _fmt(hi)),
                    column="MAX_STR", value=ms)
        pr = r.n("PO_RATIO")
        if pr is not None and not (plo <= pr <= phi):
            ctx.add(r, W_RANGE, "Пуассоны коэффициент %s." % _fmt(pr), column="PO_RATIO", value=pr)
        phi_v = r.n("Friction angel - φ")
        if phi_v is not None and not (flo <= phi_v <= fhi):
            ctx.add(r, W_RANGE, "Дотоод үрэлтийн өнцөг φ = %s°, боломжит муж [%s; %s]."
                    % (_fmt(phi_v), _fmt(flo), _fmt(fhi)), column="Friction angel - φ", value=phi_v)
        coh = r.n("C- cohesion, Mpa  ")
        if coh is None:
            for h in r.headers:
                if h and h.strip().lower().startswith("c- cohesion"):
                    coh = r.n(h)
                    break
        if coh is not None and coh < 0:
            ctx.add(r, W_RANGE, "Тэвчээрийн хүч (cohesion) сөрөг: %s МПа." % _fmt(coh),
                    column="C- cohesion, Mpa  ", value=coh)
        groups[r.base_key].append(r)

    for base, items in groups.items():
        codes = [i.code.upper() for i in items if i.code]
        if len(items) >= 2:
            if len(set(codes)) != len(codes):
                ctx.add(items[0], E_DUPROW, "«%s» дээжид давхардсан CODE: %s." % (base, ", ".join(codes)),
                        column="CODE")
            if len(items) != 3:
                ctx.add(items[0], W_XREF, "«%s» дээж %d шаттай (ихэвчлэн A/B/C гэсэн 3 шат)." % (base, len(items)),
                        column="CODE", value=len(items), expected=3)
        ordered = sorted([i for i in items if i.code], key=lambda x: x.code.upper())
        cps = [(i.code.upper(), i.n("CO_PRE")) for i in ordered]
        vals = [v for _, v in cps if v is not None]
        if len(vals) >= 2 and any(vals[i] >= vals[i + 1] for i in range(len(vals) - 1)):
            ctx.add(ordered[0], E_SEQ,
                    "Тэнхлэгийн даралт өсөх ёстой: %s." % ", ".join("%s=%s" % (c, _fmt(v)) for c, v in cps),
                    column="CO_PRE")
        strs = [(i.code.upper(), i.n("MAX_STR")) for i in ordered]
        sv = [v for _, v in strs if v is not None]
        if len(sv) >= 2 and any(sv[i] > sv[i + 1] for i in range(len(sv) - 1)):
            ctx.add(ordered[0], W_XREF,
                    "Даралт өсөхөд σ1 буурч байна: %s." % ", ".join("%s=%s" % (c, _fmt(v)) for c, v in strs),
                    column="MAX_STR")
        _check_mohr(ctx, ordered)


def _cohesion_col(r):
    for h in r.headers:
        if h and h.strip().lower().startswith("c- cohesion"):
            return h
    return None


def _check_mohr(ctx, ordered):
    """Mohr-Coulomb: A = SLOPE(σ1, σ3), B = INTERCEPT, sinφ = (A−1)/(A+1), φ, c = B(1−sinφ)/(2cosφ)."""
    if len(ordered) < 2:
        return
    s3 = [i.n("CO_PRE") for i in ordered]
    s1 = [i.n("MAX_STR") for i in ordered]
    rowA = next((i for i in ordered if i.n("A") is not None), None)
    ctx.cover("TRIAXIAL", "Mohr-Coulomb (A, B, φ, c)", rowA is not None and None not in s3 + s1)
    if rowA is None or None in s3 + s1 or len(set(s3)) < 2:
        return
    mx, my = sum(s3) / len(s3), sum(s1) / len(s1)
    sxx = sum((x - mx) ** 2 for x in s3)
    k = sum((x - mx) * (y - my) for x, y in zip(s3, s1)) / sxx
    sc = my - k * mx
    exp = {"A": k, "B": sc}
    if k > 1:
        sphi = (k - 1) / (k + 1)
        phi = math.degrees(math.asin(sphi))
        exp["Sinφ"] = sphi
        exp["Friction angel - φ"] = phi
        cc = _cohesion_col(rowA)
        if cc:
            exp[cc] = sc * (1 - sphi) / (2 * math.cos(math.radians(phi)))
    for col, e in exp.items():
        v = rowA.n(col)
        if v is None:
            continue
        if not close(v, e, rel_tol=0.005, abs_tol=0.01):
            ctx.add(rowA, E_CALC, "%s=%s, σ1–σ3 шугаман регрессээр %s (CO_PRE=%s; MAX_STR=%s)."
                    % (col.strip(), _fmt(v), _fmt(e), ", ".join(_fmt(x) for x in s3),
                       ", ".join(_fmt(x) for x in s1)),
                    column=col, value=v, expected=e)


def check_shear(ctx, rows):
    cfg = ctx.cfg
    dmax = cfg.rng("shear_dia_diff_mm", 1.0)
    flo, fhi = cfg.rng("friction_deg", (10, 70))
    for r in rows:
        if r.get("__orphan__"):
            continue
        d1, d2, da = r.n("DIA_1"), r.n("DIA_2"), r.n("DIA_A")
        if d1 is not None and d2 is not None:
            if abs(d1 - d2) > dmax:
                ctx.add(r, W_SPREAD, "DIA_1=%s, DIA_2=%s (зөрүү %s мм)." % (_fmt(d1), _fmt(d2), _fmt(abs(d1 - d2))),
                        column="DIA_2", value=abs(d1 - d2), expected="≤ %s" % _fmt(dmax))
            if da is not None and not close(da, (d1 + d2) / 2.0, abs_tol=0.01):
                ctx.add(r, E_MEAN, "DIA_A=%s, дундаж нь %s." % (_fmt(da), _fmt((d1 + d2) / 2.0)),
                        column="DIA_A", value=da, expected=(d1 + d2) / 2.0)
        ar = r.n("AREA_XSEC")
        if da and ar is not None:
            exp = PI * da * da / 4.0
            # AREA_XSEC нь машины "nominal" талбай тул 3%-ийн зөрүүг л анхааруулна
            if not close(ar, exp, rel_tol=0.03):
                ctx.add(r, W_RANGE,
                        "AREA_XSEC=%s мм², харин хэмжсэн диаметрээр π·D²/4=%s мм² (%.1f%% зөрүү)."
                        % (_fmt(ar), _fmt(exp), abs(ar - exp) / exp * 100.0),
                        column="AREA_XSEC", value=ar, expected=exp)
        loads = []
        for i in (1, 2, 3):
            nl = r.n("N%d_LOAD" % i)
            loads.append(nl)
            for kind in ("PEAK", "RES"):
                lv = r.n("N%d_%s_L" % (i, kind))
                sv = r.n("N%d_%s_S" % (i, kind))
                if lv is not None and ar and sv is not None:
                    exp = lv * 1000.0 / ar
                    if not close(sv, exp, rel_tol=0.01):
                        ctx.add(r, E_CALC, "N%d_%s_S=%s, харин L·1000/AREA=%s." % (i, kind, _fmt(sv), _fmt(exp)),
                                column="N%d_%s_S" % (i, kind), value=sv, expected=exp)
            pk, rs = r.n("N%d_PEAK_L" % i), r.n("N%d_RES_L" % i)
            if pk is not None and rs is not None and rs > pk + 1e-9:
                ctx.add(r, E_SEQ, "N%d: үлдэгдэл ачаа (%s) оргилоос (%s) их." % (i, _fmt(rs), _fmt(pk)),
                        column="N%d_RES_L" % i, value=rs, expected="≤ %s" % _fmt(pk))
        lv = [v for v in loads if v is not None]
        if len(lv) >= 2 and any(lv[i] >= lv[i + 1] for i in range(len(lv) - 1)):
            ctx.add(r, E_SEQ, "Нормаль ачаа өсөх ёстой: %s." % ", ".join(_fmt(v) for v in lv), column="N2_LOAD")
        ang = r.n("ANG_SH")
        if ang is not None and not (flo <= ang <= fhi):
            ctx.add(r, W_RANGE, "Шүргэх өнцөг %s°, боломжит муж [%s; %s]." % (_fmt(ang), _fmt(flo), _fhi_fmt(fhi)),
                    column="ANG_SH", value=ang)
        for col in ("APP_CO", "RES_CO"):
            v = r.n(col)
            if v is not None and v < 0:
                ctx.add(r, W_RANGE, "%s сөрөг утгатай (%s МПа)." % (col, _fmt(v)), column=col, value=v)
        ac, rc = r.n("APP_CO"), r.n("RES_CO")
        if ac is not None and rc is not None and rc > ac + 1e-9:
            ctx.add(r, E_SEQ, "RES_CO (%s) > APP_CO (%s)." % (_fmt(rc), _fmt(ac)), column="RES_CO", value=rc)


def _fhi_fmt(v):
    return _fmt(v)


def check_slake(ctx, rows):
    cfg = ctx.cfg
    rel = cfg.tol("rel_formula", 0.005)
    lo, hi = cfg.rng("slake_index_pct", (0, 100))
    tlo, thi = cfg.rng("water_temp_c", (10, 30))
    ptol = cfg.tol("pan_mass_g", 1.0)
    pans = defaultdict(list)
    for r in rows:
        if r.get("__orphan__"):
            continue
        c, a, b = r.n("MASS_C"), r.n("MASS_A"), r.n("MASS_B")
        w1, w2 = r.n("MASS_W1"), r.n("MASS_W2")
        i1, i2 = r.n("INDEX_1"), r.n("INDEX_2")
        if c is not None and b is not None and b > c:
            den = b - c
            if w1 is not None and i1 is not None and not close(i1, (w1 - c) / den * 100.0, rel_tol=rel):
                ctx.add(r, E_CALC, "INDEX_1=%s, харин (W1−C)/(B−C)·100=%s." % (_fmt(i1), _fmt((w1 - c) / den * 100.0)),
                        column="INDEX_1", value=i1, expected=(w1 - c) / den * 100.0)
            if w2 is not None and i2 is not None and not close(i2, (w2 - c) / den * 100.0, rel_tol=rel):
                ctx.add(r, E_CALC, "INDEX_2=%s, харин (W2−C)/(B−C)·100=%s." % (_fmt(i2), _fmt((w2 - c) / den * 100.0)),
                        column="INDEX_2", value=i2, expected=(w2 - c) / den * 100.0)
        if w1 is not None and w2 is not None and w1 < w2:
            ctx.add(r, E_SWAP, "MASS_W1 (%s) < MASS_W2 (%s) — 1 ба 2-р циклийн масс солигдсон байна."
                    % (_fmt(w1), _fmt(w2)), column="MASS_W1", value=w1, expected="> %s" % _fmt(w2))
        if i1 is not None and i2 is not None and i1 < i2:
            ctx.add(r, E_SWAP, "INDEX_1 (%s) < INDEX_2 (%s) — 2-р цикл 1-ээс өндөр байж болохгүй."
                    % (_fmt(i1), _fmt(i2)), column="INDEX_1", value=i1, expected="> %s" % _fmt(i2))
        if a is not None and b is not None and b > a + 0.05:
            ctx.add(r, E_SEQ, "MASS_B (%s) > MASS_A (%s)." % (_fmt(b), _fmt(a)), column="MASS_B", value=b)
        for col in ("INDEX_1", "INDEX_2"):
            v = r.n(col)
            if v is not None and not (lo <= v <= hi):
                ctx.add(r, W_RANGE, "%s = %s%%." % (col, _fmt(v)), column=col, value=v)
        tw = r.n("TEMP_W")
        if tw is not None and not (tlo <= tw <= thi):
            ctx.add(r, W_RANGE, "Усны температур %s°C, боломжит муж [%s; %s]." % (_fmt(tw), _fmt(tlo), _fmt(thi)),
                    column="TEMP_W", value=tw)
        pid = r.s("PAN_ID")
        if pid and c is not None:
            pans[pid].append((c, r))
    for pid, items in pans.items():
        if len(items) < 3:
            continue
        med = median([m for m, _ in items])
        for m, r in items:
            if med is not None and abs(m - med) > ptol:
                ctx.add(r, E_CONMASS,
                        "«%s» савны масс энэ мөрөнд %s, бусад мөрөнд ихэвчлэн %s." % (pid, _fmt(m), _fmt(med)),
                        column="MASS_C", value=m, expected=med)


def check_msens(ctx, rows, lookup):
    """Чийгийн мэдрэмж: текст сонголт -> оноо, нийт оноо."""
    maps = []
    if lookup:
        cols = sorted(lookup.keys())
        for i in range(len(cols) - 1):
            a, b = lookup[cols[i]], lookup[cols[i + 1]]
            if len(a) == len(b) and a and all(num(x) is None for x in a) and all(num(x) is not None for x in b):
                maps.append({norm(x): num(y) for x, y in zip(a, b)})
    pairs = [("W_APP_NOTE", "RATE_W"), ("NOTE_TALUS", "RATE_TALUS"),
             ("NOTE_CRACKING", "RATE_CRACK"), ("NOTE_BREAK", "RATE_BREAK")]
    for r in rows:
        if r.get("__orphan__"):
            continue
        for (tcol, rcol), mp in zip(pairs, maps + [None] * 4):
            note, rate = r.s(tcol), r.n(rcol)
            if not note:
                continue
            if mp:
                exp = mp.get(norm(note))
                if exp is None:
                    ctx.add(r, W_LIST, "«%s» = «%s» нь жагсаалтад алга." % (tcol, note), column=tcol, value=note)
                elif rate is not None and abs(rate - exp) > 1e-9:
                    ctx.add(r, E_CALC, "%s=%s, харин «%s» сонголтын оноо %s." % (rcol, _fmt(rate), note, _fmt(exp)),
                            column=rcol, value=rate, expected=exp)
        rates = [r.n(c) for c in ("RATE_W", "RATE_TALUS", "RATE_CRACK", "RATE_BREAK")]
        tot = r.n("RATING")
        if tot is not None and all(v is not None for v in rates):
            if abs(tot - sum(rates)) > 1e-9:
                ctx.add(r, E_CALC, "RATING=%s, харин оноонуудын нийлбэр %s." % (_fmt(tot), _fmt(sum(rates))),
                        column="RATING", value=tot, expected=sum(rates))


# ======================================================= хөндлөн шалгалт ====
XREF_FIELDS = ("FROM", "TO", "LITH")


def check_cross_file(ctx):
    cfg = ctx.cfg
    itol = cfg.tol("interval_m", 0.005)
    by_sample = defaultdict(list)
    for test, d in ctx.data.items():
        for r in d.get("rows", []):
            if not r.get("__orphan__") and r.sam_id:
                by_sample[r.sam_id].append(r)
    for sid, rows in by_sample.items():
        if len(rows) < 2:
            continue
        base = rows[0]
        for r in rows[1:]:
            for f in XREF_FIELDS:
                a, b = base.get(f), r.get(f)
                if blank(a) or blank(b):
                    continue
                if f == "LITH":
                    if norm(a) != norm(b):
                        ctx.add(r, E_XFILE, "LITH: %s дээр «%s», %s дээр «%s»."
                                % (base.filename, txt(a), r.filename, txt(b)),
                                column="LITH", value=txt(b), expected=txt(a), source=base.filename)
                else:
                    na, nb = num(a), num(b)
                    if na is not None and nb is not None and not close(na, nb, abs_tol=itol):
                        ctx.add(r, E_XFILE, "%s: %s дээр %s, %s дээр %s."
                                % (f, base.filename, _fmt(na), r.filename, _fmt(nb)),
                                column=f, value=nb, expected=na, source=base.filename)

    # Нягт ↔ Чийг (MO ↔ W%) — rules_extra.check_xlinks() шалгана.

    # Хувийн жин ↔ Нягт
    sg = {}
    for r in ctx.data.get("SG", {}).get("rows", []):
        if not r.get("__orphan__"):
            sg[r.key] = r
            sg.setdefault(r.base_key, r)
    for r in ctx.data.get("DENSITY", {}).get("rows", []):
        if r.get("__orphan__"):
            continue
        dd = r.n("DEN_DR")
        sr = sg.get(r.key) or sg.get(r.base_key)
        if dd is None or sr is None:
            continue
        bs = sr.n("B_SG")
        if bs is not None and abs(dd - bs) > 0.20:
            ctx.add(r, W_XREF, "Хуурай нягт %s ба bulk SG %s хоорондоо 0.2-оос их зөрж байна." % (_fmt(dd), _fmt(bs)),
                    column="DEN_DR", value=dd, expected=bs, source="04_SG.xlsx")


# ============================================================ статистик =====
STAT_COLS = {
    "DENSITY": [("DEN_MO", "чийгтэй нягт")],
    "MOIST": [("W%", "чийг")],
    "SG": [("B_SG", "bulk SG")],
    "TENSILE": [("MAX_STR", "суналтын бат бөх")],
    "UCS": [("MAX_STR", "UCS")],
    "SLAKE": [("INDEX_2", "Id2")],
}


def check_stats(ctx):
    cfg = ctx.cfg
    st = cfg["stat_outlier"]
    if not st.get("enabled", True):
        return
    minn = int(st.get("min_group_size", 12))
    zmax = float(st.get("robust_z", 4.0))
    for test, cols in STAT_COLS.items():
        rows = [r for r in ctx.data.get(test, {}).get("rows", []) if not r.get("__orphan__")]
        for col, label in cols:
            groups = defaultdict(list)
            for r in rows:
                v = r.n(col)
                if v is None or (test in ("TENSILE", "UCS") and not_tested(r)):
                    continue
                groups[(r.hole, r.s("LITH") or "?")].append((v, r))
            for (hole, lith), items in groups.items():
                if len(items) < minn:
                    continue
                vals = [v for v, _ in items]
                med = median(vals)
                mad = median([abs(v - med) for v in vals])
                if not mad:
                    continue
                for v, r in items:
                    z = robust_z(v, med, mad)
                    if z > zmax:
                        ctx.add(r, W_STAT,
                                "%s = %s. «%s / %s» бүлгийн медиан %s (±%s). Хазайлт %.1f σ."
                                % (label, _fmt(v), hole, lith, _fmt(med), _fmt(1.4826 * mad), z),
                                column=col, value=v, expected=med,
                                source="%d дээжийн статистик" % len(items))


# ================================================================= гүйцэтгэх =
FORMULA_COLS = {
    "DENSITY": ("LAB_ID", "H_A", "D_A", "VOL_CM3"),
    "MOIST": ("LAB_ID", "MASS_W", "MASS_S", "W%"),
    "SG": ("LAB_ID", "B_SG", "SSD"),
    "TENSILE": ("LAB_ID", "H_A", "D_A", "AREA", "MAX_STR"),
    "UCS": ("LAB_ID", "H_A", "D_A", "AREA", "MAX_STR"),
    "TRIAXIAL": ("LAB_ID", "H_A", "D_A", "AREA", "MAX_STR"),
    "SLAKE": ("LAB_ID", "INDEX_1", "INDEX_2"),
    "MSENS": ("LAB_ID", "RATING"),
}


def check_formula_cache(ctx, test, rows):
    """openpyxl-ээр бичсэний дараа Excel дээр нээж хадгалаагүй бол
    томьёоны кэш утга алга болдог — үүнийг илрүүлнэ."""
    cols = [c for c in FORMULA_COLS.get(test, ()) if rows and c in rows[0].col_index]
    if not cols:
        return False
    live = [r for r in rows if not r.get("__orphan__")]
    if len(live) < 10:
        return False
    empty = sum(1 for r in live if all(blank(r.get(c)) for c in cols))
    if empty > len(live) * 0.8:
        ctx.add(live[0], E_NOCACHE,
                "«%s» файлын томьёоны баганууд (%s) хоосон уншигдаж байна. "
                "Файлыг Excel дээр нэг удаа нээгээд Ctrl+S дарж хадгалснаар засагдана. "
                "Ийм байдалд томьёо, тулгалтын шалгалтууд алгасагдана."
                % (live[0].filename, ", ".join(cols)), source=live[0].filename)
        return True
    return False


def run_all(ctx, only_tests=None):
    tests = only_tests or list(TESTS.keys())
    for test in tests:
        d = ctx.data.get(test)
        if not d or d.get("error"):
            continue
        rows = d["rows"]
        if check_formula_cache(ctx, test, rows):
            continue
        check_common(ctx, test, rows)
        if test in ("DENSITY", "TENSILE", "UCS", "TRIAXIAL"):
            hd = "hd_ratio_tensile" if test == "TENSILE" else ("hd_ratio_ucs" if test in ("UCS", "TRIAXIAL") else None)
            check_geometry(ctx, test, rows, hd_key=hd)
        if test == "DENSITY":
            check_density(ctx, rows)
        elif test == "MOIST":
            check_moist(ctx, rows)
        elif test == "SG":
            check_sg(ctx, rows)
        elif test == "TENSILE":
            check_tensile(ctx, rows)
        elif test == "UCS":
            check_ucs(ctx, rows)
        elif test == "TRIAXIAL":
            check_triaxial(ctx, rows)
        elif test == "SHEAR":
            check_shear(ctx, rows)
        elif test == "SLAKE":
            check_slake(ctx, rows)
        elif test == "MSENS":
            check_msens(ctx, rows, d.get("lookup"))
        if test in RAW_TESTS:
            check_raw(ctx, test, rows)
        if test in CHART_TESTS:
            check_charts(ctx, test, rows)
    check_cross_file(ctx)
    from . import rules_extra as _x
    for fn in (_x.check_sdate_cross, _x.check_geom_cross, _x.check_xlinks, _x.check_missing):
        _safe(ctx, fn)
    _safe(ctx, _x.check_hardcode, only_tests)
    check_stats(ctx)
    if not only_tests:
        check_orphan_raw(ctx)
    check_duplicates(ctx, full=not only_tests)
    return ctx.findings


def _safe(ctx, fn, *args):
    """Нэмэлт шалгалт алдаа өгвөл бусад шалгалтыг зогсоохгүй — алдааг meta-д бүртгэнэ."""
    try:
        fn(ctx, *args)
    except Exception as exc:                       # pragma: no cover
        import traceback
        ctx.extra_errors.append("%s: %s" % (fn.__name__, exc))
        ctx.extra_errors.append(traceback.format_exc(limit=3))


def check_duplicates(ctx, full=True):
    """Дубликат дээжийн нэмэлт шалгалт (dup.py)."""
    from . import dup as _dup
    import sys as _sys
    try:
        index = _dup.DupIndex(ctx, ctx.photo_idx)
        ctx.dup_summary = index.summary()
        ctx.dup_summary["full"] = full
        _dup.check_dup(ctx, index, _sys.modules[__name__])
    except Exception as exc:                       # pragma: no cover
        ctx.dup_summary = {"error": str(exc), "rows": 0,
                           "by_test": {}, "by_hole": {}, "files": {}}
