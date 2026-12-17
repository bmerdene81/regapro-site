# -*- coding: utf-8 -*-
"""TY Data лабораторийн өгөгдлийн чанарын хяналт (QC).

Дагалдах сангууд (openpyxl, pypdf) `vendor/` хавтаст бэлэн байдаг тул
интернэт, pip, админ эрхгүй компьютер дээр ч ажиллана.
Системд илүү шинэ хувилбар суусан бол түүнийг нь ашиглана.
"""
import os
import sys

__version__ = "1.1.0"

VENDOR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "vendor")


def _system_ok():
    """Системд суусан сангууд хангалттай эсэх (pypdf ≥ 4.0 layout горим шаардлагатай)."""
    try:
        import openpyxl  # noqa: F401
        import pypdf
        return int(str(pypdf.__version__).split(".")[0]) >= 4
    except Exception:
        return False


def _use_vendor():
    if not os.path.isdir(VENDOR):
        return False
    if VENDOR not in sys.path:
        sys.path.insert(0, VENDOR)
    for name in list(sys.modules):
        if name.split(".")[0] in ("pypdf", "openpyxl", "et_xmlfile"):
            del sys.modules[name]
    return True


VENDORED = False
if not _system_ok():
    VENDORED = _use_vendor()


def dependency_status():
    """{нэр: (байгаа эсэх, хувилбар эсвэл алдааны текст)}"""
    out = {}
    for name in ("openpyxl", "pypdf"):
        try:
            mod = __import__(name)
            ver = getattr(mod, "__version__", "?")
            src = "vendor" if VENDOR in getattr(mod, "__file__", "") else "систем"
            out[name] = (True, "%s (%s)" % (ver, src))
        except Exception as exc:
            out[name] = (False, str(exc))
    return out
