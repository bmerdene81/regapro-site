"""Browser bridge for the Six LAB V27 report program.

The desktop program files (app_shell.py, core_engine.py, pdf_renderer.py and
config.json) are used unchanged.  This module only reproduces what the Tk
GUI tabs do around them: building the requests, running QC and PDF
generation, and keeping the last QC result for the "generate" step.

Folders chosen in the browser are mounted read-only by the web worker:

    /data      Excel data folder (0. Data entry)
    /photos    Sample photo folder (2. Sample Photos)
    /charts    Chart PDF folder (4. Charts)
    /logo      Logos and fonts
    /out/...   PDF output folder (in memory; files are returned to the page)
"""

from __future__ import annotations

import copy
import io
import json
import os
import re
import sys
import zipfile
from collections import Counter
from datetime import date
from pathlib import Path
from typing import Any, Callable, Mapping

sys.path.insert(0, str(Path(__file__).resolve().parent))

import app_shell  # noqa: E402
import core_engine  # noqa: E402

DATA = "/data"
PHOTOS = "/photos"
CHARTS = "/charts"
LOGO = "/logo"
OUT = "/out"

CONFIG = app_shell.load_config(app_shell.DEFAULT_CONFIG_PATH)
ADAPTER = app_shell.EngineRendererAdapter(CONFIG)
STATE: dict[str, Any] = {}


# ---------------------------------------------------------------------------
# Speed: the desktop re-reads every workbook for each borehole.  In the
# browser that is several times slower, so identical reads are cached for the
# life of one page.  The key includes size and modification time, so a newly
# chosen or edited Excel file is always read again.  Callers get a deep copy.
# ---------------------------------------------------------------------------
_ORIGINAL_READ_TABLE = core_engine.read_table
_TABLE_CACHE: dict[tuple, tuple] = {}


def _cached_read_table(path, sheet_name, header_row):
    path = Path(path)
    try:
        stat = path.stat()
        key = (str(path), str(sheet_name), int(header_row), stat.st_size, int(stat.st_mtime))
    except OSError:
        return _ORIGINAL_READ_TABLE(path, sheet_name, header_row)
    if key not in _TABLE_CACHE:
        _TABLE_CACHE[key] = _ORIGINAL_READ_TABLE(path, sheet_name, header_row)
    records, headers = _TABLE_CACHE[key]
    return copy.deepcopy(records), list(headers)


core_engine.read_table = _cached_read_table


def clear_cache() -> None:
    _TABLE_CACHE.clear()


def _js(value: Any) -> str:
    return json.dumps(app_shell._jsonable(value), ensure_ascii=False, default=str)


def info() -> str:
    paths = CONFIG.get("paths") or {}
    defaults = CONFIG.get("defaults") or {}
    internal = CONFIG.get("internal_control") or {}
    return _js(
        {
            "app_version": app_shell.APP_VERSION,
            "report_types": app_shell.REPORT_TYPES,
            "internal_types": list(app_shell.INTERNAL_CONTROL_TYPES),
            "photo_folders": {key: spec.get("photo_folder") for key, spec in core_engine.TEST_SPECS.items()},
            "defaults": defaults,
            "paths": paths,
            "internal_batch": internal.get("batch_code") or "",
            "other_default": (CONFIG.get("other_reports") or {}).get("default_drillhole") or "",
            "appendix_default": (CONFIG.get("appendix_reports") or {}).get("default_drillhole") or "",
            "today": date.today().isoformat(),
        }
    )


def discover(profile: str = "standard") -> str:
    return _js(ADAPTER.discover_drillholes(DATA, profile))


def discover_batches() -> str:
    config = copy.deepcopy(CONFIG)
    config.setdefault("internal_control", {})["photo_root_base"] = PHOTOS
    return _js(app_shell.discover_internal_batches(config))


def _photo_root(tab: str) -> str:
    if tab == "other":
        nested = Path(PHOTOS) / "Бусад"
        return str(nested) if nested.is_dir() else PHOTOS
    return PHOTOS


def _requests(tab: str, p: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Mirror the Tk tabs' _request / _selected_requests."""
    types = [str(value) for value in p.get("types") or []]
    if not types:
        raise app_shell.AppError(
            "Дор хаяж нэг дотоод хяналтын тайлан сонгоно уу." if tab == "internal"
            else "Дор хаяж нэг тайлангийн төрөл сонгоно уу."
        )
    output_root = str(p.get("output_root") or f"{OUT}/report")
    common = dict(
        data_root=DATA,
        logo_root=LOGO,
        report_date=str(p.get("report_date") or ""),
        qc=str(p.get("qc") or ""),
        qa=str(p.get("qa") or ""),
        allow_partial=bool(p.get("allow_partial")),
        include_incomplete=bool(p.get("include_incomplete")),
        with_signatures=bool(p.get("with_signatures")),
    )
    if tab == "internal":
        batch = app_shell.normalise_internal_batch_code(str(p.get("batch") or ""))
        config = copy.deepcopy(CONFIG)
        config.setdefault("internal_control", {})["photo_root_base"] = PHOTOS
        config["internal_control"]["output_root_base"] = output_root
        photo_path, output_path = app_shell.internal_control_paths(config, batch)
        request = app_shell.build_request(
            report_types=types,
            drillhole=batch,
            scope_mode="month",
            scope_value=app_shell.internal_batch_month(batch),
            photo_root=photo_path,
            output_root=output_path,
            report_profile="internal_control",
            internal_batch_code=batch,
            **common,
        )
        if p.get("internal_mode") == "appendix":
            request["with_appendix"] = True
            request["chart_root"] = app_shell._required_directory(
                CHARTS, "Хавсралтын chart PDF хавтас", must_exist=True
            )
        return [request]

    holes = [str(value).strip().upper() for value in p.get("holes") or [] if str(value).strip()]
    if not holes:
        raise app_shell.AppError("Дор хаяж нэг цооног сонгоно уу.")
    scope = str(p.get("scope") or "date")
    scope_value = str(p.get("date") or "") if scope == "date" else str(p.get("month") or "") if scope == "month" else ""
    multi = len(holes) > 1
    base = app_shell.multi_hole_output_root(output_root, holes)
    profile = "other" if tab == "other" else "standard"
    requests: list[dict[str, Any]] = []
    for hole in holes:
        request = app_shell.build_request(
            report_types=types,
            drillhole=hole,
            scope_mode=scope,
            scope_value=scope_value,
            photo_root=_photo_root(tab),
            output_root=str(base),
            duplicate_mode=str(p.get("duplicate_mode") or "all"),
            report_profile=profile,
            **common,
        )
        request["multi_drillhole_mode"] = multi
        request["selected_drillholes"] = list(holes)
        if tab == "appendix":
            request["with_appendix"] = True
            request["chart_root"] = app_shell._required_directory(
                CHARTS, "Хавсралтын PDF хавтас", must_exist=True
            )
        requests.append(request)
    return requests


def _signature(requests) -> str:
    checked = []
    for request in requests:
        copied = dict(request)
        copied["allow_partial"] = False
        copied["include_incomplete"] = False
        copied["with_signatures"] = False
        checked.append(copied)
    return app_shell.requests_signature(checked)


def _item_rows(result: Mapping[str, Any], hole: str) -> list[dict[str, Any]]:
    rows = []
    for item in result.get("items") or []:
        if not isinstance(item, Mapping):
            continue
        photo = item.get("photo_qc") if isinstance(item.get("photo_qc"), Mapping) else {}
        notes = [str(value) for value in (item.get("blockers") or [])] + [str(value) for value in (item.get("warnings") or [])]
        rows.append(
            {
                "hole": hole,
                "type": item.get("test_type") or "",
                "date": item.get("test_date") or "",
                "sample": item.get("sample_id") or "",
                "lab": item.get("lab_id") or "",
                "status": item.get("status") or "",
                "photo": photo.get("status") or "",
                "blockers": len(item.get("blockers") or []),
                "notes": " | ".join(notes)[:1200],
            }
        )
    return rows


def preflight(tab: str, params_json: str, log: Callable[[str], None] | None = None) -> str:
    p = json.loads(params_json)
    requests = _requests(tab, p)
    action = "internal_control_preflight" if tab == "internal" else "preflight"
    by_hole: dict[str, dict[str, Any]] = {}
    lines: list[str] = []
    rows: list[dict[str, Any]] = []
    for request in requests:
        hole = str(request["drillhole"])
        if log:
            log(f"{hole}: Excel, зураг, QC болон температурыг шалгаж байна…")
        result = ADAPTER.preflight(request)
        by_hole[hole] = result
        audit = app_shell.write_audit_log(action, request, result)
        if len(requests) > 1:
            lines.append(f"— {hole} QC —")
        lines.extend(app_shell.preflight_summary_lines(result))
        lines.append(f"{hole} QC дэлгэрэнгүй log: {_display_path(audit, p)}")
        rows.extend(_item_rows(result, hole))
    aggregate = app_shell.aggregate_preflight_results(by_hole) if len(requests) > 1 else next(iter(by_hole.values()))
    STATE.clear()
    STATE.update(tab=tab, requests=requests, by_hole=by_hole, result=aggregate, signature=_signature(requests))
    blockers = app_shell._result_blockers(aggregate)
    photo_counts = app_shell._photo_counts(aggregate)
    chart_counts = app_shell._appendix_counts(aggregate)
    photo_suffix = (
        f" Зураг бүрэн {photo_counts.get('complete', 0)}, "
        f"дутуу/байхгүй {photo_counts.get('partial', 0) + photo_counts.get('missing', 0)}."
    )
    chart_suffix = ""
    if chart_counts.get("expected", 0):
        chart_suffix = (
            f" Chart бүрэн {chart_counts.get('matched', 0)}, "
            f"дутуу/давхардсан/уншигдахгүй "
            f"{chart_counts.get('missing', 0) + chart_counts.get('ambiguous', 0) + chart_counts.get('unreadable', 0)}."
        )
    if blockers:
        status = (
            f"QC дууслаа: {len(blockers)} блоклогч.{photo_suffix}{chart_suffix} "
            "Эх өгөгдлийг засах эсвэл хэсэгчлэн гаргах сонголтыг ашиглана уу."
        )
    else:
        status = "QC дууслаа. PDF үүсгэхэд бэлэн." + photo_suffix + chart_suffix
    return _js(
        {
            "holes": list(by_hole),
            "lines": lines,
            "rows": rows,
            "counts": app_shell._result_counts(aggregate),
            "blockers": len(blockers),
            "photo_counts": photo_counts,
            "chart_counts": chart_counts,
            "status": status,
            "signature": STATE["signature"],
            "new_files": _new_files(),
        }
    )


def export_qc() -> str:
    if not STATE.get("by_hole"):
        raise app_shell.AppError("Эхлээд урьдчилсан QC шалгалт хийнэ үү.")
    requests = STATE["requests"]
    if STATE.get("tab") == "internal":
        path = app_shell.export_preflight_excel([requests[0]], {str(requests[0]["drillhole"]): STATE["result"]})
    else:
        path = app_shell.export_preflight_excel(requests, STATE["by_hole"])
    return _js({"path": str(path), "new_files": _new_files()})


def generate(tab: str, params_json: str, progress: Callable[[float, str], None] | None = None) -> str:
    p = json.loads(params_json)
    if not STATE.get("by_hole") or STATE.get("tab") != tab:
        raise app_shell.AppError("Эхлээд урьдчилсан QC шалгалт хийнэ үү.")
    requests = _requests(tab, p)
    if _signature(requests) != STATE.get("signature"):
        raise app_shell.AppError("Сонголт өөрчлөгдсөн байна. Эхлээд QC-г дахин ажиллуулна уу.")
    missing = [str(r["drillhole"]) for r in requests if str(r["drillhole"]) not in STATE["by_hole"]]
    if missing:
        raise app_shell.AppError("Дараах цооногийн QC үр дүн алга: " + ", ".join(missing))
    blockers = app_shell._result_blockers(STATE["result"])
    if blockers and not (p.get("allow_partial") or p.get("include_incomplete")):
        raise app_shell.AppError(
            f"Урьдчилсан шалгалтад {len(blockers)} блоклогч илэрсэн. "
            "Эх өгөгдлийг засах, ‘зөв мөрүүдийг хэсэгчлэн гаргах’ эсвэл "
            "‘блоктой буюу дутуу мэдээлэлтэй гаргах’-ыг сонгоно уу."
        )
    action = {"internal": "internal_control_generate"}.get(tab, "generate")
    combined: dict[str, Any] = {"outputs": [], "skipped": [], "included_incomplete": [], "errors": [], "appendices": []}
    lines: list[str] = []
    total_requests = len(requests)
    for index, request in enumerate(requests):
        hole = str(request["drillhole"])

        def step(done: int, total: int, message: str, _index: int = index, _hole: str = hole) -> None:
            portion = (done / total) if total else 0
            if progress:
                progress(((_index + portion) / total_requests) * 100, f"{_hole}: {message}" if total_requests > 1 else message)

        result = ADAPTER.generate(request, STATE["by_hole"][hole], progress=step)
        audit = app_shell.write_audit_log(action, request, result, result.get("outputs") or [])
        for key in ("outputs", "skipped", "included_incomplete", "errors", "appendices"):
            combined[key].extend(list(result.get(key) or []))
        lines.append(f"{hole} үүсгэлтийн audit log: {_display_path(audit, p)}")
    appendix_rows = [row for row in combined["appendices"] if isinstance(row, Mapping)]
    if appendix_rows:
        counts = Counter(str(row.get("status") or "UNKNOWN") for row in appendix_rows)
        lines.insert(0, "Хавсралтын нэгтгэл: " + ", ".join(f"{k}={v}" for k, v in sorted(counts.items())))
    if combined["skipped"]:
        lines.append(f"Алгассан мөр/багц: {len(combined['skipped'])} (дэлгэрэнгүй нь JSON log-д).")
    if combined["included_incomplete"]:
        lines.append(
            f"Блоктой/дутуу мэдээлэлтэйгээр PDF-д оруулсан мөр: {len(combined['included_incomplete'])} (QC JSON-д бүртгэгдсэн)."
        )
    if combined["errors"]:
        lines.append(f"Алдаатай багц: {len(combined['errors'])} (дэлгэрэнгүй нь JSON log-д).")
        for error in combined["errors"][:20]:
            lines.append("[АЛДАА] " + json.dumps(app_shell._jsonable(error), ensure_ascii=False))
    return _js(
        {
            "outputs": combined["outputs"],
            "pdf_count": len(combined["outputs"]),
            "lines": lines,
            "new_files": _new_files(),
        }
    )


# ---------------------------------------------------------------------------
# Output files.  Before a run, the page lists what already exists in the
# chosen output folder; empty marker files with those names are created under
# /out so the desktop "never overwrite" naming works exactly as on Windows.
# ---------------------------------------------------------------------------
_EXISTING: set[str] = set()
_DELIVERED: set[str] = set()


def prepare_output(existing_json: str) -> None:
    for rel in json.loads(existing_json):
        target = Path(OUT) / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            target.write_bytes(b"")
        _EXISTING.add(str(target))


def _new_files() -> list[str]:
    found = []
    for root, _dirs, files in os.walk(OUT):
        for name in files:
            path = str(Path(root) / name)
            if path in _EXISTING or path in _DELIVERED:
                continue
            found.append(path)
    found.sort()
    _DELIVERED.update(found)
    return found


def collect_new_files() -> str:
    """Files written before an error (the desktop keeps them on disk too)."""
    return _js(_new_files())


def _display_path(path: Path | str, p: Mapping[str, Any]) -> str:
    """Show the Windows-like location the user chose instead of /out/…"""
    text = str(path)
    label = str(p.get("output_label") or "").strip()
    root = str(p.get("output_root") or "")
    if label and root and text.startswith(root):
        return label + text[len(root):].replace("/", "\\")
    return text.replace(OUT + "/", "")


def release(paths_json: str, keep_marker: bool) -> None:
    """Free delivered files.  In folder mode an empty marker keeps the name
    taken, so a later run in this page still never reuses it."""
    for path in json.loads(paths_json):
        target = Path(path)
        if not target.is_file():
            continue
        if keep_marker:
            target.write_bytes(b"")
            _EXISTING.add(str(target))
        else:
            target.unlink()
        _DELIVERED.discard(str(target))


def zip_files(paths_json: str, root: str) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=1) as archive:
        for path in json.loads(paths_json):
            relative = os.path.relpath(path, root) if path.startswith(root.rstrip("/") + "/") else os.path.relpath(path, OUT)
            archive.write(path, relative)
    return buffer.getvalue()


def install_assets(zip_bytes: bytes | None) -> str:
    """Unpack the organisation asset pack into the desktop file names."""
    names = {
        "lab-logo.jpg": f"{LOGO}/logo 2.jpg",
        "mnas-17025.jpg": f"{LOGO}/MNAS 17025.jpg",
        "qc-signature.png": str(app_shell.APP_DIR / "assets" / "qc_baljinnyam_signature.png"),
        "qa-signature.png": str(app_shell.APP_DIR / "assets" / "qa_jamsran_signature.png"),
    }
    found = []
    if zip_bytes:
        raw = zip_bytes.to_bytes() if hasattr(zip_bytes, "to_bytes") else bytes(zip_bytes)
        with zipfile.ZipFile(io.BytesIO(raw)) as archive:
            for info_ in archive.infolist():
                base = info_.filename.rsplit("/", 1)[-1].lower()
                if base in names and not info_.is_dir():
                    target = Path(names[base])
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(archive.read(info_))
                    found.append(base)
    return _js(found)


def asset_status() -> str:
    assets = app_shell.APP_DIR / "assets"
    return _js(
        {
            "mnas": Path(f"{LOGO}/MNAS 17025.jpg").is_file(),
            "logo": Path(f"{LOGO}/logo 2.jpg").is_file(),
            "regapro": Path(f"{LOGO}/image (1).png").is_file(),
            "qc_signature": (assets / "qc_baljinnyam_signature.png").is_file(),
            "qa_signature": (assets / "qa_jamsran_signature.png").is_file(),
        }
    )
