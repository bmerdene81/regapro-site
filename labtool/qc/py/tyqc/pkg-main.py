# -*- coding: utf-8 -*-
"""Командын мөрний оролт.

  python -m tyqc                 -> веб хувилбарыг нээх
  python -m tyqc --cli           -> зөвхөн шалгаад Excel тайлан гаргах
  python -m tyqc --cli --tests UCS,TENSILE
"""
from __future__ import annotations

import argparse
import os
import sys

from . import autofill, engine, report, rules, server, sources, entry
from .config import load_config


def main(argv=None):
    ap = argparse.ArgumentParser(prog="tyqc", description="TY Data лабораторийн QC шалгагч")
    ap.add_argument("--cli", action="store_true", help="Веб нээхгүйгээр шалгаад тайлан гаргах")
    ap.add_argument("--port", type=int, default=8777)
    ap.add_argument("--no-browser", action="store_true")
    ap.add_argument("--tests", default="", help="Зөвхөн эдгээр туршилт (таслалаар)")
    ap.add_argument("--root", default="", help="TY Data хавтасны зам (config.json-г дарж бичнэ)")
    ap.add_argument("--out", default="", help="Тайлангийн файлын нэр")
    ap.add_argument("--fill", action="store_true", help="Автомат бөглөлтийн САНАЛ гаргах")
    ap.add_argument("--apply", action="store_true", help="Саналыг Excel рүү бичих (зөвхөн хоосон нүд)")
    ap.add_argument("--journal", default="", help="journal_data.json зам (гар журналын уншилт)")
    ap.add_argument("--min-conf", type=float, default=0.0, help="Итгэлцүүрийн доод хязгаар")
    a = ap.parse_args(argv)

    cfg = load_config()
    if a.root:
        cfg["root"] = a.root
    only = [t.strip().upper() for t in a.tests.split(",") if t.strip()] or None

    if not os.path.isdir(cfg.entry_dir):
        print("АЛДАА: Data entry хавтас олдсонгүй: %s" % cfg.entry_dir)
        print("config.json доторх 'root' замыг зөв тохируулна уу.")
        return 2

    if a.fill:
        return _do_fill(cfg, a, only)

    if not a.cli:
        return server.serve(port=a.port, open_browser=not a.no_browser) or 0

    res = engine.run(cfg, only_tests=only, progress=lambda m: print("  " + m, flush=True))
    s = res["summary"]
    for k, v in res["meta"].get("deps", {}).items():
        print("  сан: %-10s %s" % (k, v))
    print("\n  Нийт: %d  |  НОЦТОЙ: %d  |  Алдаа: %d  |  Анхаарах: %d"
          % (s["total"], s["by_severity"].get("critical", 0),
             s["by_severity"].get("error", 0), s["by_severity"].get("warning", 0)))
    for code, n in s["by_rule"][:15]:
        print("    %-14s %5d" % (code, n))
    path = os.path.join(cfg.out_dir, a.out or report.default_report_name())
    report.write_report(res["findings"], path, summary=s, meta=res["meta"])
    print("\n  Тайлан: %s" % path)
    return 0


def _do_fill(cfg, a, only):
    """Автомат бөглөлт: санал гаргах, шаардвал бичих."""
    import datetime as _dt
    print("  Excel файлуудыг уншиж байна…", flush=True)
    data = entry.load_all(cfg, only)
    master = entry.load_master(cfg)
    print("  Түүхий өгөгдөл, chart файлуудыг индексжүүлж байна…", flush=True)
    raw_idx, chart_idx = sources.index_raw(cfg), sources.index_charts(cfg)
    cache = sources.Cache(cfg.cache_path)
    ctx = rules.Ctx(cfg, data, master, raw_idx, chart_idx, cache)

    jpath = a.journal or os.path.join(cfg.out_dir, "journal_data.json")
    jpath = jpath if os.path.exists(jpath) else None
    if jpath:
        print("  Гар журналын өгөгдөл: %s" % jpath, flush=True)
    else:
        print("  Гар журналын өгөгдөл алга (зөвхөн raw + chart ашиглана).", flush=True)

    print("  Саналуудыг бүрдүүлж байна…", flush=True)
    props = autofill.build(ctx, only, journal_path=jpath, min_conf=a.min_conf)
    cache.flush()

    from collections import Counter
    c = Counter(p["action"] for p in props)
    print("\n  Санал нийт: %d  |  Бөглөх: %d  |  Таарсан: %d  |  ЗӨРЧИЛ: %d"
          % (len(props), c.get("FILL", 0), c.get("OK", 0), c.get("CONFLICT", 0)))
    cb = Counter((p["test_name"], p["column"], p["action"]) for p in props)
    for (tn, col, act), n in sorted(cb.items()):
        if act != "OK":
            print("    %-10s %-10s %-16s %4d" % (tn, col, autofill.ACT_MN[act], n))

    name = a.out or ("Autofill_%s.xlsx" % _dt.datetime.now().strftime("%Y%m%d_%H%M"))
    path = os.path.join(cfg.out_dir, name)
    autofill.write_proposal(props, path, meta={
        "Үүсгэсэн": _dt.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "Хавтас": cfg.root,
        "Гар журнал": jpath or "ашиглаагүй",
        "Түүхий файл": sum(len(v) for v in raw_idx.values()),
        "Chart файл": sum(len(v) for v in chart_idx.values()),
    })
    print("\n  Санал: %s" % path)

    if a.apply:
        print("\n  Excel рүү бичиж байна (зөвхөн хоосон нүд)…", flush=True)
        written, skipped = autofill.apply(props, cfg.entry_dir)
        for f, n in written:
            print("    %-32s %d нүд бөглөв" % (f, n))
        for f, err in skipped:
            print("    %-32s АЛДАА: %s" % (f, err))
        if not written and not skipped:
            print("    Бөглөх хоосон нүд олдсонгүй.")
        if written:
            print("\n  ⚠ ЧУХАЛ: бөглөгдсөн файлуудыг Excel дээр нэг удаа нээгээд Ctrl+S дарж")
            print("    хадгална уу. Ингэснээр томьёонууд дахин бодогдож, дараагийн шалгалт зөв ажиллана.")
    else:
        print("  (Бичихгүй. Бичихийг хүсвэл --apply нэмнэ.)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
