# -*- coding: utf-8 -*-
"""Шалгалтыг зохион байгуулах давхарга."""
from __future__ import annotations

import datetime as _dt
import os
import time
from collections import Counter, defaultdict

from . import dependency_status, dup, entry, rules, sources
from .config import TESTS, SEVERITY_ORDER, load_config
from .util import MONTH_MN


def run(cfg=None, only_tests=None, progress=None):
    cfg = cfg or load_config()
    t0 = time.time()
    say = progress or (lambda *_: None)

    os.makedirs(cfg.out_dir, exist_ok=True)
    say("Excel файлуудыг уншиж байна…")
    data = entry.load_all(cfg, only_tests)
    master = entry.load_master(cfg)

    say("Түүхий өгөгдөл, chart файлуудыг индексжүүлж байна…")
    raw_idx = sources.index_raw(cfg)
    chart_idx = sources.index_charts(cfg)
    say("Дээжийн зургуудыг индексжүүлж байна…")
    photo_idx = dup.index_photos(cfg)
    cache = sources.Cache(cfg.cache_path)

    ctx = rules.Ctx(cfg, data, master, raw_idx, chart_idx, cache, photo_idx)
    say("Дүрмүүдийг ажиллуулж байна…")
    findings = rules.run_all(ctx, only_tests)
    cache.flush()

    deps = dependency_status()
    meta = {
        "deps": {k: ("%s" % v[1] if v[0] else "БАЙХГҮЙ") for k, v in deps.items()},
        "generated": _dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "seconds": round(time.time() - t0, 1),
        "root": cfg.root,
        "raw_files": sum(len(v) for v in raw_idx.values()),
        "chart_files": sum(len(v) for v in chart_idx.values()),
        "photo_files": sum(len(v) for v in photo_idx.values()),
        "dup": ctx.dup_summary,
        "tests": {},
        "errors": [],
        "coverage": [{"test": t, "check": c, "done": v[0], "skipped": v[1]}
                     for (t, c), v in sorted(ctx.cov.items())],
        "extra_errors": list(ctx.extra_errors),
    }
    for test, d in data.items():
        if d.get("error"):
            meta["errors"].append(d["error"])
        meta["tests"][test] = {
            "name": TESTS[test][2],
            "short": TESTS[test][3],
            "file": TESTS[test][0],
            "rows": len([r for r in d.get("rows", []) if not r.get("__orphan__")]),
        }
    return {"findings": findings, "meta": meta, "summary": summarize(findings, data)}


def summarize(findings, data=None):
    by_sev = Counter(f["severity"] for f in findings)
    by_test = defaultdict(lambda: Counter())
    by_rule = Counter()
    by_group = Counter()
    by_person = Counter()
    by_month = Counter()
    by_hole = defaultdict(lambda: Counter())
    for f in findings:
        by_test[f["test"]][f["severity"]] += 1
        by_rule[f["rule"]] += 1
        by_group[f["group"]] += 1
        if f.get("tested"):
            by_person[f["tested"]] += 1
        if f.get("month"):
            by_month[f["month"]] += 1
        if f.get("hole"):
            by_hole[f["hole"]][f["severity"]] += 1
    rows_by_test = {}
    if data:
        for t, d in data.items():
            rows_by_test[t] = len([r for r in d.get("rows", []) if not r.get("__orphan__")])
    return {
        "total": len(findings),
        "by_severity": dict(by_sev),
        "by_test": {k: dict(v) for k, v in by_test.items()},
        "by_rule": by_rule.most_common(),
        "by_group": by_group.most_common(),
        "by_person": by_person.most_common(20),
        "by_month": sorted(by_month.items()),
        "by_hole": {k: dict(v) for k, v in by_hole.items()},
        "rows_by_test": rows_by_test,
    }


# ------------------------------------------------------------------ шүүлт --
def facets(findings):
    """UI-д хэрэгтэй шүүлтүүрийн утгууд."""
    holes, tests, months, dates, rules_, sevs, groups, people, liths = (set() for _ in range(9))
    for f in findings:
        if f.get("hole"):
            holes.add(f["hole"])
        tests.add(f["test"])
        if f.get("month"):
            months.add(f["month"])
        if f.get("date"):
            dates.add(f["date"])
        rules_.add(f["rule"])
        sevs.add(f["severity"])
        groups.add(f["group"])
        if f.get("tested"):
            people.add(f["tested"])
        if f.get("lith"):
            liths.add(f["lith"])
    return {
        "holes": sorted(holes),
        "tests": [{"key": t, "name": TESTS[t][3] if t in TESTS else t,
                   "name_mn": TESTS[t][2] if t in TESTS else t} for t in sorted(tests)],
        "months": [{"key": m, "label": "%s %s" % (m.split("-")[0], MONTH_MN[int(m.split("-")[1])])}
                   for m in sorted(months)],
        "dates": sorted(dates),
        "rules": sorted(rules_),
        "severities": sorted(sevs, key=lambda s: SEVERITY_ORDER.get(s, 9)),
        "groups": sorted(groups),
        "people": sorted(people),
        "liths": sorted(liths),
        "rule_info": rules.RULES,
    }


def filter_findings(findings, q):
    """q = dict(tests, holes, months, date_from, date_to, severities, rules, groups, people, search)"""
    def multi(key):
        v = q.get(key)
        if not v:
            return None
        if isinstance(v, str):
            v = [x for x in v.split(",") if x]
        return set(v) or None

    tests = multi("tests")
    holes = multi("holes")
    months = multi("months")
    sevs = multi("severities")
    rl = multi("rules")
    groups = multi("groups")
    people = multi("people")
    liths = multi("liths")
    df, dt = q.get("date_from"), q.get("date_to")
    s = (q.get("search") or "").strip().lower()

    out = []
    for f in findings:
        if tests and f["test"] not in tests:
            continue
        if holes and f.get("hole") not in holes:
            continue
        if months and f.get("month") not in months:
            continue
        if sevs and f["severity"] not in sevs:
            continue
        if rl and f["rule"] not in rl:
            continue
        if groups and f["group"] not in groups:
            continue
        if people and f.get("tested") not in people:
            continue
        if liths and f.get("lith") not in liths:
            continue
        if df and (not f.get("date") or f["date"] < df):
            continue
        if dt and (not f.get("date") or f["date"] > dt):
            continue
        if s:
            hay = " ".join(str(f.get(k, "")) for k in
                           ("sam_id", "lab_id", "detail", "title", "rule", "column", "hole", "tested", "file"))
            if s not in hay.lower():
                continue
        out.append(f)
    out.sort(key=lambda f: (SEVERITY_ORDER.get(f["severity"], 9), f["test"], f.get("hole", ""),
                            f.get("lab_id", ""), f["rule"]))
    return out
