"""Browser bridge for the TY Data QC Checker (tyqc).

The tyqc package and config.json are the desktop program's files, unchanged.
This module does in the browser what tyqc/server.py does on the desktop:
it runs the check, filters the findings, writes the Excel report, appends to
the LAB error list and marks the data-entry workbooks.

The web worker mounts the chosen «TY Data» folder read-only at /ty
(0. Data entry, 2. Sample Photos (names only), 3. Raw Data, 4. Charts).
Results are written to /out (memory) and handed back to the page, which
saves them into the real folder or downloads them.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import sys
from pathlib import Path
from typing import Any, Callable

sys.path.insert(0, str(Path(__file__).resolve().parent))

import tyqc  # noqa: E402,F401
from tyqc import engine, report  # noqa: E402
from tyqc.config import load_config  # noqa: E402

TY = "/ty"
OUT = "/out"
WORK = "/work"

STATE: dict[str, Any] = {"result": None, "cfg": None}


def _cfg():
    cfg = load_config()
    cfg["root"] = TY
    cfg["output_dir"] = OUT
    return cfg


def _js(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, default=str)


def version() -> str:
    return tyqc.__version__


# ---------------------------------------------------------------------------
# Cache.  tyqc keeps parsed raw/chart files in output/.cache.json keyed by the
# absolute path.  The page keeps the browser's own copy (keys under /ty) and
# may also hand over the desktop's .cache.json (keys like
# D:\Aga geology ajil\TY Data\4. Charts\...): those keys are mapped onto /ty
# so a check that the desktop already did is not repeated.  The stamp
# (version, mtime, size) still decides whether an entry is valid.
# ---------------------------------------------------------------------------
_ROOT_RE = re.compile(r"^.*?[\\/]TY Data[\\/]", re.I)


def seed_cache(browser_json: str, desktop_json: str) -> int:
    data: dict[str, Any] = {}
    try:
        desktop = json.loads(desktop_json) if desktop_json else {}
    except Exception:
        desktop = {}
    for key, rec in desktop.items():
        m = _ROOT_RE.match(key)
        if not m:
            continue
        rel = key[m.end():].replace("\\", "/")
        data[TY + "/" + rel] = rec
    try:
        data.update(json.loads(browser_json) if browser_json else {})
    except Exception:
        pass
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, ".cache.json"), "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False)
    return len(data)


def cache_json() -> str:
    path = os.path.join(OUT, ".cache.json")
    if not os.path.exists(path):
        return "{}"
    with open(path, "r", encoding="utf-8") as fh:
        return fh.read()


# ---------------------------------------------------------------------------
def run(tests_json: str, log: Callable[[str], None] | None = None) -> str:
    only = json.loads(tests_json or "null") or None
    cfg = _cfg()
    STATE["cfg"] = cfg
    STATE["result"] = engine.run(cfg, only_tests=only, progress=log)
    if log:
        log("Дууслаа: %d асуудал олдлоо." % STATE["result"]["summary"]["total"])
    return state()


def state() -> str:
    res = STATE["result"]
    if not res:
        return _js({"ready": False})
    return _js({
        "ready": True,
        "meta": res["meta"],
        "summary": res["summary"],
        "facets": engine.facets(res["findings"]),
    })


def findings(query_json: str) -> str:
    res = STATE["result"]
    if not res:
        return _js({"rows": [], "total": 0})
    q = json.loads(query_json or "{}")
    rows = engine.filter_findings(res["findings"], q)
    limit = int(q.get("limit") or 2000)
    offset = int(q.get("offset") or 0)
    return _js({"total": len(rows), "rows": rows[offset:offset + limit], "summary": engine.summarize(rows)})


def _selected(body: dict) -> list:
    res = STATE["result"]
    if not res:
        return []
    return engine.filter_findings(res["findings"], body.get("filters") or {})


def export(body_json: str) -> str:
    b = json.loads(body_json or "{}")
    rows = _selected(b)
    name = b.get("name") or report.default_report_name()
    path = os.path.join(OUT, name)
    report.write_report(rows, path, summary=engine.summarize(rows),
                        meta=(STATE["result"]["meta"] if STATE["result"] else None))
    return _js({"file": path, "name": name, "count": len(rows)})


def errorlist(body_json: str, list_path: str) -> str:
    """list_path: a writable copy of «LAB error list.xlsx» made by the page."""
    b = json.loads(body_json or "{}")
    rows = _selected(b)
    before = set(os.listdir(os.path.dirname(list_path)))
    added = report.append_error_list(rows, list_path, author=b.get("author") or "QC Checker",
                                     only_errors=bool(b.get("only_errors", True)))
    after = set(os.listdir(os.path.dirname(list_path)))
    backups = sorted(after - before)
    return _js({"added": added, "changed": [list_path] + [os.path.join(os.path.dirname(list_path), n) for n in backups]})


def highlight(body_json: str, entry_dir: str) -> str:
    """entry_dir: a writable copy of the data-entry workbooks made by the page."""
    b = json.loads(body_json or "{}")
    rows = _selected(b)
    bdir = os.path.join(entry_dir, "_QC_backup")
    before = set(os.listdir(bdir)) if os.path.isdir(bdir) else set()
    files = report.highlight_source(rows, entry_dir)
    after = set(os.listdir(bdir)) if os.path.isdir(bdir) else set()
    changed = [os.path.join(entry_dir, f) for f in files] + [os.path.join(bdir, n) for n in sorted(after - before)]
    return _js({"files": files, "count": len(rows), "changed": changed})


def needed_entry_files(body_json: str) -> str:
    """Data-entry workbooks that «highlight» will touch for these filters."""
    b = json.loads(body_json or "{}")
    names = sorted({f["file"] for f in _selected(b) if f.get("cell") and f.get("file")})
    return _js(names)


def reset_dir(path: str) -> None:
    if os.path.isdir(path):
        shutil.rmtree(path)
    os.makedirs(path, exist_ok=True)
