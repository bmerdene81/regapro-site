#!/usr/bin/env python3
"""GUI/CLI shell for the six laboratory PDF reports.

The source workbooks and photographs are treated as read-only inputs.  The
module deliberately keeps data/QC logic in ``core_engine.py`` and PDF drawing
in ``pdf_renderer.py``.  This file owns user input validation, progress,
preflight gating, output routing, and audit logs.
"""

from __future__ import annotations

import argparse
import copy
import importlib
import json
import os
import re
import sys
import tempfile
import threading
import traceback
from collections import Counter, defaultdict
from dataclasses import asdict, is_dataclass
from datetime import date, datetime, time
from pathlib import Path
from typing import Any, Callable, Iterable, Mapping, Sequence


APP_DIR = Path(__file__).resolve().parent
DEFAULT_CONFIG_PATH = APP_DIR / "config.json"
APP_VERSION = "V27"

REPORT_TYPES: dict[str, dict[str, str]] = {
    "tensile": {
        "mn": "5. Суналтын бат бэх",
        "en": "Tensile Strength",
        "folder": "5. Tensile Strength",
    },
    "ucs": {
        "mn": "6. Нэг тэнхлэгийн шахалтын бат бэх",
        "en": "Uniaxial Strength Testing",
        # Keep the established on-disk spelling to avoid a parallel folder.
        "folder": "6. Uniaxial Strenght Testing",
    },
    "triaxial": {
        "mn": "7. Гурван тэнхлэгийн шахалтын бат бэх",
        "en": "Triaxial",
        "folder": "7. Triaxial",
    },
    "direct_shear": {
        "mn": "8. Чулуулгийн шууд зүсэлт",
        "en": "Direct Shear",
        "folder": "8. Direct Shear",
    },
    "slake": {
        "mn": "9. Бутралын бат бөхийн индекс",
        "en": "Slake Durability",
        "folder": "9. Slake durability",
    },
    "moisture_sensitivity": {
        "mn": "10. Усанд мэдрэмтгий чанар",
        "en": "Moisture Sensitivity",
        "folder": "10. Moisture Sensitivity",
    },
}

TYPE_ALIASES: dict[str, str] = {
    "5": "tensile",
    "tensile": "tensile",
    "tensile_strength": "tensile",
    "6": "ucs",
    "ucs": "ucs",
    "uniaxial": "ucs",
    "uniaxial_strength": "ucs",
    "7": "triaxial",
    "triaxial": "triaxial",
    "8": "direct_shear",
    "shear": "direct_shear",
    "direct_shear": "direct_shear",
    "direct-shear": "direct_shear",
    "9": "slake",
    "slake": "slake",
    "slake_durability": "slake",
    "slake-durability": "slake",
    "10": "moisture_sensitivity",
    "moisture": "moisture_sensitivity",
    "moisture_sensitivity": "moisture_sensitivity",
    "moisture-sensitivity": "moisture_sensitivity",
}

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
MONTH_RE = re.compile(r"^\d{4}-\d{2}$")
INTERNAL_BATCH_RE = re.compile(r"^(\d{2})_(0[1-9]|1[0-2])$")
DRILLHOLE_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]*$")
OTHER_HOLE_RE = re.compile(r"^ETSBH_GTE_\d{5}$", re.IGNORECASE)
OTHER_SAMPLE_RE = re.compile(r"^ETSBH_GTE_\d{5}-\d{3}$", re.IGNORECASE)
BLOCKED_STATUSES = {"BLOCKED", "ERROR", "INVALID"}
NO_RESULT_STATUSES = {"NO_RESULT", "SKIP", "SKIPPED"}
INTERNAL_CONTROL_TYPES = ("tensile", "ucs", "triaxial")
APPENDIX_TEST_TYPES = {"ucs", "triaxial", "direct_shear"}
APPENDIX_SUFFIXES = {
    "tensile": "tensile",
    "ucs": "ucs",
    "triaxial": "tri",
    "direct_shear": "shear",
    "slake": "slake",
    "moisture_sensitivity": "moisture_sensitivity",
}
PHOTO_SLOT_LABELS: dict[str, tuple[str, ...]] = {
    "tensile": ("Before Testing", "After Testing"),
    "ucs": ("Before Testing", "After Testing"),
    "triaxial": ("Before Testing", "After Testing"),
    "direct_shear": ("Before Testing", "After Testing"),
    "slake": ("Before Testing", "After Testing - Cycle 1", "After Testing - Cycle 2"),
    "moisture_sensitivity": ("Sample before submersion", "Sample submerged", "Sample after submersion"),
}


class AppError(RuntimeError):
    """A concise, user-facing application error."""


def _jsonable(value: Any) -> Any:
    if is_dataclass(value):
        return _jsonable(asdict(value))
    if isinstance(value, Path):
        return str(value)
    # openpyxl can return a genuine ``datetime.time`` for time-only Excel
    # cells.  Audit logs must remain serializable even when a source workbook
    # contains that value type.
    if isinstance(value, (datetime, date, time)):
        return value.isoformat()
    if isinstance(value, Mapping):
        return {str(k): _jsonable(v) for k, v in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [_jsonable(v) for v in value]
    return value


def load_config(path: Path | str = DEFAULT_CONFIG_PATH) -> dict[str, Any]:
    config_path = Path(path).expanduser().resolve()
    try:
        with config_path.open("r", encoding="utf-8-sig") as handle:
            config = json.load(handle)
    except FileNotFoundError as exc:
        raise AppError(f"Тохиргооны файл олдсонгүй: {config_path}") from exc
    except json.JSONDecodeError as exc:
        raise AppError(
            f"Тохиргооны JSON буруу байна: {config_path} (мөр {exc.lineno})"
        ) from exc
    if not isinstance(config, dict):
        raise AppError("Тохиргооны үндсэн бүтэц JSON object байх ёстой.")
    config["_config_path"] = str(config_path)
    return config


def parse_types(value: str | Sequence[str]) -> list[str]:
    if isinstance(value, str):
        parts = [part.strip().lower() for part in value.split(",") if part.strip()]
    else:
        parts = [str(part).strip().lower() for part in value if str(part).strip()]
    if not parts or "all" in parts or "бүгд" in parts:
        return list(REPORT_TYPES)
    resolved: list[str] = []
    unknown: list[str] = []
    for part in parts:
        key = TYPE_ALIASES.get(part)
        if key is None:
            unknown.append(part)
        elif key not in resolved:
            resolved.append(key)
    if unknown:
        raise AppError("Тайлангийн төрөл танигдсангүй: " + ", ".join(unknown))
    return resolved


def _validate_iso_date(value: str, label: str = "Огноо") -> str:
    value = value.strip()
    if not DATE_RE.fullmatch(value):
        raise AppError(f"{label} YYYY-MM-DD хэлбэртэй байна. Жишээ: 2026-07-31")
    try:
        datetime.strptime(value, "%Y-%m-%d")
    except ValueError as exc:
        raise AppError(f"{label} хүчинтэй биш: {value}") from exc
    return value


def _validate_iso_month(value: str) -> str:
    value = value.strip()
    if not MONTH_RE.fullmatch(value):
        raise AppError("Сар YYYY-MM хэлбэртэй байна. Жишээ: 2026-07")
    try:
        datetime.strptime(value, "%Y-%m")
    except ValueError as exc:
        raise AppError(f"Сар хүчинтэй биш: {value}") from exc
    return value


def normalise_internal_batch_code(value: str) -> str:
    """Validate a monthly internal-control code such as ``26_08``."""
    code = str(value).strip().upper()
    match = INTERNAL_BATCH_RE.fullmatch(code)
    if not match:
        raise AppError("Дотоод багц YY_MM хэлбэртэй байна. Жишээ: 26_08")
    return f"{match.group(1)}_{match.group(2)}"


def internal_batch_month(batch_code: str) -> str:
    code = normalise_internal_batch_code(batch_code)
    year, month = code.split("_", 1)
    return f"20{year}-{month}"


def internal_control_paths(config: Mapping[str, Any], batch_code: str) -> tuple[str, str]:
    """Return the batch-specific photo and output paths without writing them."""
    batch = normalise_internal_batch_code(batch_code)
    profile = config.get("internal_control") or {}
    paths = config.get("paths") or {}

    photo_base = str(profile.get("photo_root_base") or "").strip()
    if not photo_base:
        legacy_photo = str(profile.get("photo_root") or "").strip()
        photo_base = str(Path(legacy_photo).parent) if legacy_photo else str(paths.get("photo_root") or "")

    output_base = str(profile.get("output_root_base") or "").strip()
    if not output_base:
        legacy_output = str(profile.get("output_root") or "").strip()
        output_base = str(Path(legacy_output).parent) if legacy_output else str(paths.get("output_root") or "")

    if not photo_base or not output_base:
        raise AppError("Дотоод хяналтын зураг эсвэл гаралтын үндсэн хавтас тохируулагдаагүй байна.")
    base = Path(photo_base)
    direct = base / f"{batch} QC"
    nested = base / "QC" / f"{batch} QC"
    # Some existing configurations point at Sample Photos, while newer ones
    # point at Sample Photos/QC. Prefer the QC subfolder when it exists, and
    # keep the older direct layout usable without changing the source files.
    if nested.is_dir() or ((base / "QC").is_dir() and not direct.is_dir()):
        photo_path = nested
    else:
        photo_path = direct
    return str(photo_path), str(Path(output_base) / batch)


def discover_internal_batches(config: Mapping[str, Any]) -> list[str]:
    """Offer known batch folders while still allowing the user to type a new code."""
    profile = config.get("internal_control") or {}
    paths = config.get("paths") or {}
    root = Path(str(profile.get("photo_root_base") or paths.get("photo_root") or ""))
    found: set[str] = set()
    for candidate_root in (root, root / "QC"):
        if not candidate_root.is_dir():
            continue
        for folder in candidate_root.iterdir():
            if not folder.is_dir():
                continue
            match = re.fullmatch(r"(\d{2}_(?:0[1-9]|1[0-2]))\s+QC", folder.name, re.IGNORECASE)
            if match:
                found.add(match.group(1).upper())
    configured = str(profile.get("batch_code") or "").strip()
    if INTERNAL_BATCH_RE.fullmatch(configured):
        found.add(configured.upper())
    return sorted(found, reverse=True)


def _required_directory(value: str, label: str, *, must_exist: bool) -> str:
    raw = str(value).strip().strip('"')
    if not raw:
        raise AppError(f"{label} сонгоно уу.")
    path = Path(raw).expanduser()
    if must_exist and not path.is_dir():
        raise AppError(f"{label} олдсонгүй: {path}")
    return str(path.resolve() if path.exists() else path.absolute())


def build_request(
    *,
    report_types: Sequence[str],
    drillhole: str,
    scope_mode: str,
    scope_value: str,
    data_root: str,
    photo_root: str,
    output_root: str,
    logo_root: str,
    report_date: str,
    qc: str,
    qa: str,
    allow_partial: bool = False,
    include_incomplete: bool = False,
    with_signatures: bool = False,
    duplicate_mode: str = "all",
    report_profile: str = "standard",
    internal_batch_code: str | None = None,
) -> dict[str, Any]:
    types = parse_types(report_types)
    drillhole = drillhole.strip().upper()
    if not drillhole or not DRILLHOLE_RE.fullmatch(drillhole):
        raise AppError("Цооногийн ID-г зөв оруулна уу. Жишээ: WTSBH_25171")
    if scope_mode == "date":
        selected_date = _validate_iso_date(scope_value, "Туршилтын огноо")
        selected_month = None
    elif scope_mode == "month":
        selected_date = None
        selected_month = _validate_iso_month(scope_value)
    elif scope_mode == "drillhole":
        selected_date = None
        selected_month = None
    else:
        raise AppError("Хугацааны горим date, month эсвэл drillhole байна.")

    qc = qc.strip()
    qa = qa.strip()
    if not qc or not qa:
        raise AppError("QC болон QA хариуцагчийн нэр хоосон байж болохгүй.")
    if with_signatures:
        if qc.casefold().replace(" ", "") != "baljinnyam.g" or qa.casefold().replace(" ", "") != "jamsran.g":
            raise AppError(
                "Гарын үсэгтэй PDF-д QC нь Baljinnyam.G, QA нь Jamsran.G байх ёстой. "
                "Өөр хүн гарын үсэг зурах бол ‘Гарын үсэггүй’-г сонгоно уу."
            )
        for filename in ("qc_baljinnyam_signature.png", "qa_jamsran_signature.png"):
            if not (APP_DIR / "assets" / filename).is_file():
                raise AppError(f"Гарын үсгийн зураг програмын assets хавтсанд алга: {filename}")
    report_profile = str(report_profile).strip().lower() or "standard"
    if report_profile not in {"standard", "internal_control", "other"}:
        raise AppError("Тайлангийн profile стандарт, internal_control эсвэл other байна.")
    if report_profile == "other" and not OTHER_HOLE_RE.fullmatch(drillhole):
        raise AppError("Бусад тайлангийн цооног ETSBH_GTE_26201 хэлбэртэй байна.")
    duplicate_mode = str(duplicate_mode).strip().lower() or "all"
    if duplicate_mode not in {"all", "exclude", "only"}:
        raise AppError("Дубликатын сонголт all, exclude эсвэл only байна.")
    if report_profile == "internal_control" and duplicate_mode != "all":
        raise AppError("Дубликатын шүүлтүүр зөвхөн Үндсэн report-д хамаарна.")
    if report_profile == "internal_control" and scope_mode == "drillhole":
        raise AppError("Дотоод хяналтын багцыг зөвхөн өдөр эсвэл сараар сонгоно.")
    batch_code = ""
    if report_profile == "internal_control":
        batch_code = normalise_internal_batch_code(internal_batch_code or drillhole)
        expected_month = internal_batch_month(batch_code)
        if selected_month and selected_month != expected_month:
            raise AppError(f"{batch_code} багцын туршилтын сар {expected_month} байна.")
        if selected_date and not selected_date.startswith(expected_month):
            raise AppError(f"{batch_code} багцын туршилтын огноо {expected_month} сард байна.")
        drillhole = batch_code

    request = {
        "types": types,
        "test_types": types,
        "drillhole": drillhole,
        "date": selected_date,
        "month": selected_month,
        "all_dates": scope_mode == "drillhole",
        "duplicate_mode": duplicate_mode,
        "data_dir": _required_directory(data_root, "Excel өгөгдлийн хавтас", must_exist=True),
        # A missing/empty photo folder is an allowed reporting state.  The
        # engine records slot warnings and the renderer leaves those panels
        # blank, so data-only reports can be produced before photos arrive.
        "photo_dir": _required_directory(photo_root, "Зургийн үндсэн хавтас", must_exist=False),
        "output_dir": _required_directory(output_root, "PDF гарах үндсэн хавтас", must_exist=False),
        "logo_dir": _required_directory(logo_root, "Логоны хавтас", must_exist=True),
        "report_date": _validate_iso_date(report_date, "Тайлан бэлтгэсэн огноо"),
        "qc": qc,
        "qa": qa,
        "allow_partial": bool(allow_partial),
        "include_incomplete": bool(include_incomplete),
        "with_signatures": bool(with_signatures),
        "report_profile": report_profile,
        # Explicit approved policies.  The engine may consume these directly or
        # through config; retaining them in the request makes every audit log
        # self-describing.
        "missing_photos_block": False,
        "missing_photo_policy": "warning_blank_panel",
        "temperature_strategy": "nearest_sample_inspection_date",
        "temperature_prefer_previous_on_tie": True,
        "triaxial_show_friction_cohesion": False,
        "moisture_sensitivity_rating_max": 21,
    }
    if batch_code:
        request["internal_batch_code"] = batch_code
    # Stable engine names plus backward-compatible GUI-shell aliases.
    request["photo_root"] = request["photo_dir"]
    request["output_root"] = request["output_dir"]
    request["qc_name"] = request["qc"]
    request["qa_name"] = request["qa"]
    return request


def request_signature(request: Mapping[str, Any]) -> str:
    """Stable signature used to require a fresh preflight after edits."""
    return json.dumps(_jsonable(request), sort_keys=True, ensure_ascii=False)


def requests_signature(requests: Sequence[Mapping[str, Any]]) -> str:
    """Stable QC signature for one or more independently processed drillholes."""
    return request_signature({"requests": [dict(request) for request in requests]})


def multi_hole_output_root(output_root: str | Path, drillholes: Sequence[str]) -> Path:
    """Return a safe base folder when standard reports target several holes.

    The older single-hole UI often stores a path ending in a borehole ID.  For
    a multi-hole run that final folder must become a shared parent, otherwise
    reports for every chosen borehole would be written below the first one's
    directory.
    """
    root = Path(output_root)
    normalized = {str(hole).strip().upper() for hole in drillholes if str(hole).strip()}
    leaf = root.name.strip().upper()
    if len(normalized) > 1 and (
        leaf in normalized or leaf.startswith("WTSBH_") or leaf.startswith("ETSBH_GTE_")
    ):
        return root.parent
    return root


def aggregate_preflight_results(results_by_hole: Mapping[str, Mapping[str, Any]]) -> dict[str, Any]:
    """Combine per-hole QC for a readable GUI summary without merging jobs."""
    counts: Counter[str] = Counter()
    items: list[Any] = []
    warnings: list[Any] = []
    blockers: list[Any] = []
    logs: list[Any] = []
    statuses: list[str] = []
    photo_counts: Counter[str] = Counter()
    appendix_counts: Counter[str] = Counter()
    appendices: list[Any] = []
    for hole, result in results_by_hole.items():
        counts.update(_result_counts(result))
        photo_counts.update(_photo_counts(result))
        appendix_counts.update(_appendix_counts(result))
        appendices.extend(list(result.get("appendices") or []))
        items.extend(list(result.get("items") or []))
        warnings.extend(list(result.get("warnings") or []))
        blockers.extend(_result_blockers(result))
        hole_logs = result.get("logs") or []
        if isinstance(hole_logs, Mapping):
            logs.append({"drillhole": hole, "logs": dict(hole_logs)})
        else:
            logs.extend(list(hole_logs) if isinstance(hole_logs, Sequence) and not isinstance(hole_logs, (str, bytes)) else [hole_logs])
        statuses.append(str(result.get("status") or "PASS"))
    unique_blockers: list[Any] = []
    seen: set[str] = set()
    for blocker in blockers:
        marker = json.dumps(_jsonable(blocker), sort_keys=True, ensure_ascii=False)
        if blocker not in (None, "") and marker not in seen:
            seen.add(marker)
            unique_blockers.append(blocker)
    status = "BLOCKED" if unique_blockers else ("PASS_WITH_WARNING" if warnings else "PASS")
    return {
        "status": status,
        "counts": dict(counts),
        "items": items,
        "warnings": warnings,
        "blockers": unique_blockers,
        "logs": logs,
        "photo_counts": dict(photo_counts),
        "appendices": appendices,
        "appendix_counts": dict(appendix_counts),
        "per_drillhole": {hole: dict(result) for hole, result in results_by_hole.items()},
    }


def _coerce_result(value: Any) -> dict[str, Any]:
    if is_dataclass(value):
        value = asdict(value)
    if not isinstance(value, Mapping):
        raise AppError("Шалгалтын хөдөлгүүр буруу төрлийн үр дүн буцаалаа.")
    return dict(value)


def _item_status(item: Mapping[str, Any]) -> str:
    return str(item.get("status") or "PASS").strip().upper()


def _result_blockers(result: Mapping[str, Any]) -> list[Any]:
    blockers = list(result.get("blockers") or [])
    for item in result.get("items") or []:
        if isinstance(item, Mapping) and _item_status(item) in BLOCKED_STATUSES:
            blockers.extend(item.get("blockers") or [item.get("sample_id") or item.get("lab_id")])
    unique: list[Any] = []
    seen: set[str] = set()
    for blocker in blockers:
        if blocker in (None, ""):
            continue
        marker = json.dumps(_jsonable(blocker), sort_keys=True, ensure_ascii=False)
        if marker not in seen:
            seen.add(marker)
            unique.append(blocker)
    return unique


def _result_counts(result: Mapping[str, Any]) -> dict[str, int]:
    supplied = result.get("counts")
    counts: Counter[str] = Counter()
    if isinstance(supplied, Mapping):
        for key, value in supplied.items():
            try:
                counts[str(key)] = int(value)
            except (TypeError, ValueError):
                continue
    items = result.get("items") or []
    if not counts and isinstance(items, Sequence):
        counts["selected"] = len(items)
        for item in items:
            if isinstance(item, Mapping):
                counts[_item_status(item).lower()] += 1
    return dict(counts)


def _job_type(job: Mapping[str, Any]) -> str:
    value = str(job.get("test_type") or job.get("type") or "").strip().lower()
    return TYPE_ALIASES.get(value, value)


def _job_date(job: Mapping[str, Any]) -> str:
    value = job.get("test_date") or job.get("date")
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    return str(value or "").strip()[:10]


def _report_sample_date(value: Any) -> Any:
    """Hide Excel time-only placeholders in the PDF's Date sampled field."""
    if isinstance(value, time):
        return "\u00a0"
    text = str(value or "").strip()
    if not text or re.fullmatch(r"0?0:00:00(?:\.0+)?", text):
        return "\u00a0"
    return value


def _group_jobs(result: Mapping[str, Any]) -> list[dict[str, Any]]:
    jobs = result.get("jobs")
    if isinstance(jobs, Sequence) and jobs:
        normalized: list[dict[str, Any]] = []
        for job in jobs:
            if is_dataclass(job):
                job = asdict(job)
            if not isinstance(job, Mapping):
                continue
            copied = dict(job)
            copied.setdefault("items", copied.get("records") or [])
            normalized.append(copied)
        if normalized:
            return normalized

    grouped: dict[tuple[str, str], list[dict[str, Any]]] = defaultdict(list)
    for item in result.get("items") or []:
        if is_dataclass(item):
            item = asdict(item)
        if not isinstance(item, Mapping):
            continue
        test_type = str(item.get("test_type") or item.get("type") or "").lower()
        test_type = TYPE_ALIASES.get(test_type, test_type)
        test_date = item.get("test_date") or item.get("date")
        if isinstance(test_date, (date, datetime)):
            test_date = test_date.strftime("%Y-%m-%d")
        grouped[(test_type, str(test_date or "")[:10])].append(dict(item))
    return [
        {"test_type": key[0], "test_date": key[1], "items": items}
        for key, items in sorted(grouped.items())
    ]


def _renderer_member_record(
    member: Mapping[str, Any],
    parent_item: Mapping[str, Any],
    request: Mapping[str, Any],
) -> dict[str, Any]:
    """Normalize one Triax A/B/C member without recursively copying members."""
    merged: dict[str, Any] = {}
    for key in ("raw", "calculated", "display"):
        section = member.get(key)
        if isinstance(section, Mapping):
            merged.update(section)
    for key, value in member.items():
        if key not in {"raw", "calculated", "display", "members", "engine_item"}:
            merged[key] = value
    merged.setdefault("drillhole_id", request["drillhole"])
    merged.setdefault("qc", request["qc"])
    merged.setdefault("qa", request["qa"])
    merged.setdefault("test_type", "triaxial")
    merged.setdefault("test_date", parent_item.get("test_date") or parent_item.get("date"))
    merged.setdefault("sample_id", parent_item.get("sample_id"))
    merged.setdefault("temperature", parent_item.get("temperature"))
    merged.setdefault("supplements", parent_item.get("supplements") or {})
    merged.setdefault("source", member.get("source") or parent_item.get("source") or {})
    merged["sample_date"] = _report_sample_date(merged.get("sample_date"))
    temperature = merged.get("temperature")
    if isinstance(temperature, Mapping):
        merged["room_temperature"] = (
            temperature.get("value_c")
            if temperature.get("value_c") is not None
            else (
                temperature.get("value")
                if temperature.get("value") is not None
                else temperature.get("temperature")
            )
        )
        merged["temperature_source_date"] = temperature.get("source_date") or temperature.get("date")
    return merged


def _renderer_record(item: Mapping[str, Any], request: Mapping[str, Any]) -> dict[str, Any]:
    """Flatten an engine item while retaining full provenance for the renderer."""
    record: dict[str, Any] = {}
    for key in ("raw", "calculated", "display"):
        section = item.get(key)
        if isinstance(section, Mapping):
            record.update(section)

    supplements = item.get("supplements")
    if isinstance(supplements, Mapping):
        for key, value in supplements.items():
            if key not in record and not isinstance(value, Mapping):
                record[key] = value

    record.update(
        {
            "test_type": item.get("test_type") or item.get("type"),
            "sample_id": item.get("sample_id") or record.get("SAM_ID") or record.get("sample_id"),
            "lab_id": item.get("lab_id") or record.get("LAB_ID") or record.get("lab_id"),
            "test_date": item.get("test_date") or item.get("date") or record.get("T_DATE") or record.get("TEST_DATE"),
            "drillhole_id": item.get("drillhole_id") or request["drillhole"],
            "photos": item.get("photos") or record.get("photos") or {},
            "qc": request["qc"],
            "qa": request["qa"],
            "status": item.get("status"),
            "warnings": list(item.get("warnings") or []),
            "blockers": list(item.get("blockers") or []),
            "temperature": item.get("temperature"),
            "supplements": supplements or {},
            "source": item.get("source") or {},
            "engine_item": dict(item),
        }
    )
    # Some external ETSBH rows carry Excel's time-only 00:00:00 placeholder
    # in S_DATE.  The audited display date is blank in that case; prevent the
    # renderer from falling back to the raw placeholder text.
    record["sample_date"] = _report_sample_date(record.get("sample_date"))
    temperature = item.get("temperature")
    if isinstance(temperature, Mapping):
        record["room_temperature"] = (
            temperature.get("value_c")
            if temperature.get("value_c") is not None
            else (
                temperature.get("value")
                if temperature.get("value") is not None
                else temperature.get("temperature")
            )
        )
        record["temperature_source_date"] = temperature.get("source_date") or temperature.get("date")
        record["temperature_source"] = temperature.get("source") or "Sample_Inspection.xlsx"
    elif temperature not in (None, ""):
        record["room_temperature"] = temperature
    if _item_status(item) in NO_RESULT_STATUSES:
        # Explicit incomplete-data output must retain the sample page without
        # ever turning absent/zero mechanical readings into reported results.
        # A non-breaking blank has precedence over raw cached zero fields in
        # the renderer's alias lookup.
        blank = "\u00a0"
        for key in (
            "peak_load_kn",
            "max_strength_mpa",
            "maximum_tensile_strength_mpa",
            "maximum_compressive_strength_mpa",
            "maximum_axial_strength_mpa",
            "duration_s",
            "test_duration_s",
            "failure_mode",
            "esec_gpa",
            "etan_gpa",
            "poisson_ratio",
            "bedding_angle",
        ):
            record[key] = blank
    members = item.get("members")
    if isinstance(members, Sequence) and not isinstance(members, (str, bytes)):
        record["members"] = [
            _renderer_member_record(member, item, request)
            for member in members
            if isinstance(member, Mapping)
        ]
    return record


def _period_folder(request: Mapping[str, Any], test_date: str) -> str:
    if DATE_RE.fullmatch(test_date):
        return test_date[:7]
    if request.get("month"):
        return str(request["month"])
    if request.get("date"):
        return str(request["date"])[:7]
    raise AppError("PDF гарах сарын хавтсыг тодорхойлж чадсангүй.")


def _type_output_dir(request: Mapping[str, Any], test_type: str, test_date: str) -> Path:
    root = Path(str(request["output_dir"]))
    if request.get("report_profile") == "internal_control":
        # Internal-control PDFs remain together in the batch folder rather
        # than being split into the public Results year/month/type hierarchy.
        if request.get("with_appendix"):
            return root / "Хавсралттай" / REPORT_TYPES.get(test_type, {}).get("folder", test_type)
        return root
    month = _period_folder(request, test_date)
    folder_name = REPORT_TYPES.get(test_type, {}).get("folder", test_type)
    if request.get("report_profile") == "other":
        # Keep the non-WTSBH series apart from the main LAB reports and from
        # one another, even when all dates or several holes are processed.
        return root / month / str(request["drillhole"]).upper() / folder_name
    if root.name.casefold() == folder_name.casefold() and not request.get("all_dates"):
        return root
    saved_hole_folder = False
    if request.get("all_dates"):
        if root.name.casefold() in {str(item["folder"]).casefold() for item in REPORT_TYPES.values()}:
            root = root.parent
        if root.name.upper() == str(request["drillhole"]).upper():
            saved_hole_folder = True
            root = root.parent
    month_root = _resolve_month_root(root, month)
    if request.get("multi_drillhole_mode") or saved_hole_folder:
        # Each selected borehole has its own report tree so specimens from
        # different holes can never be merged into one PDF by a multi-select.
        return month_root / str(request["drillhole"]).upper() / folder_name
    return month_root / folder_name


def _resolve_month_root(output_root: Path, month: str) -> Path:
    """Accept Results base, ``YYYY LAB report`` base, or explicit month root."""
    if MONTH_RE.fullmatch(output_root.name):
        return output_root if output_root.name == month else _resolve_month_root(output_root.parent, month)
    year_report = re.fullmatch(r"(\d{4})\s+LAB\s+report", output_root.name, re.IGNORECASE)
    if year_report:
        # A saved config may still point at the prior year's directory.  Keep
        # the established sibling layout while deriving the selected year.
        selected_year = month[:4]
        year_root = (
            output_root
            if year_report.group(1) == selected_year
            else output_root.parent / f"{selected_year} LAB report"
        )
        return year_root / month
    # A broad Results path is convenient when running later years: derive the
    # yearly report directory from the selected test month.
    if output_root.name.casefold() == "results":
        return output_root / f"{month[:4]} LAB report" / month
    return output_root / month


def _unique_log_path(directory: Path, stem: str) -> Path:
    directory.mkdir(parents=True, exist_ok=True)
    candidate = directory / f"{stem}.json"
    counter = 2
    while candidate.exists():
        candidate = directory / f"{stem}_{counter}.json"
        counter += 1
    return candidate


def _unique_file_path(directory: Path, stem: str, suffix: str) -> Path:
    """Return a new path without replacing a prior audit export."""
    directory.mkdir(parents=True, exist_ok=True)
    candidate = directory / f"{stem}{suffix}"
    counter = 2
    while candidate.exists():
        candidate = directory / f"{stem}_{counter}{suffix}"
        counter += 1
    return candidate


def _appendix_identity(value: Any) -> str:
    """Return a filename/sample identity that tolerates GT and _D spelling variants."""
    stem = Path(str(value or "").strip()).stem.upper()
    tokens = [token for token in re.split(r"[^A-Z0-9]+", stem) if token]
    while tokens and tokens[-1] in {"UCS", "TRI", "TRIAX", "TRIAXIAL", "SHEAR"}:
        tokens.pop()
    tokens = [token for token in tokens if token != "GT"]
    return "".join(tokens)


def _appendix_folder_type(name: str) -> str | None:
    folded = str(name).casefold()
    if "ucs" in folded or "uniaxial" in folded:
        return "ucs"
    if "triax" in folded:
        return "triaxial"
    if "shear" in folded:
        return "direct_shear"
    return None


def _triaxial_member_code(member: Mapping[str, Any]) -> str:
    raw = member.get("raw") if isinstance(member.get("raw"), Mapping) else {}
    display = member.get("display") if isinstance(member.get("display"), Mapping) else {}
    return str(
        member.get("code")
        or raw.get("CODE")
        or display.get("code")
        or ""
    ).strip().upper()


def _item_lab_id(item: Mapping[str, Any]) -> str:
    raw = item.get("raw") if isinstance(item.get("raw"), Mapping) else {}
    display = item.get("display") if isinstance(item.get("display"), Mapping) else {}
    return str(
        item.get("lab_id")
        or display.get("lab_id")
        or raw.get("LAB_ID")
        or ""
    ).strip()


def _safe_sample_stem(lab_id: str, test_type: str, code: str = "") -> str:
    tokens = [token for token in re.split(r"[^A-Za-z0-9]+", str(lab_id).strip()) if token]
    tokens = [token for token in tokens if token.upper() != "GT"]
    base = "_".join(tokens) or "sample"
    code = re.sub(r"[^A-Za-z0-9]", "", str(code).upper())
    if code and not _appendix_identity(base).endswith(code):
        base += code
    return f"{base}_{APPENDIX_SUFFIXES.get(test_type, test_type)}"


class AppendixResolver:
    """Read-only resolver for instrument chart PDFs under TY Data/4. Charts."""

    def __init__(self, chart_root: str | Path, drillhole: str, *, report_profile: str = "standard"):
        self.chart_root = Path(chart_root)
        self.drillhole = str(drillhole).strip().upper()
        self.report_profile = report_profile
        self.hole_dir = self._find_hole_dir()
        self.index: dict[str, dict[str, list[Path]]] = defaultdict(lambda: defaultdict(list))
        if self.hole_dir is not None:
            for path in self.hole_dir.rglob("*.pdf"):
                test_type = _appendix_folder_type(path.parent.name)
                if test_type:
                    self.index[test_type][_appendix_identity(path.stem)].append(path)

    def _find_hole_dir(self) -> Path | None:
        if self.report_profile == "internal_control":
            # Accept 4. Charts, its QC child, or the selected batch folder.
            # An absent batch must never fall back to another month's charts.
            batch = normalise_internal_batch_code(self.drillhole)

            def child(parent: Path, name: str) -> Path | None:
                if not parent.is_dir():
                    return None
                return next(
                    (path for path in parent.iterdir() if path.is_dir() and path.name.casefold() == name.casefold()),
                    None,
                )

            if self.chart_root.is_dir() and self.chart_root.name.casefold() in {
                batch.casefold(), f"{batch} QC".casefold(),
            }:
                return self.chart_root
            qc_root = child(self.chart_root, "QC")
            for parent in (self.chart_root, qc_root):
                if parent is None:
                    continue
                for name in (f"{batch} QC", batch):
                    match = child(parent, name)
                    if match is not None:
                        return match
            return None
        direct = self.chart_root / self.drillhole
        if direct.is_dir():
            return direct
        if not self.chart_root.is_dir():
            return None
        for candidate in self.chart_root.iterdir():
            if candidate.is_dir() and candidate.name.strip().upper() == self.drillhole:
                return candidate
        return None

    def resolve(self, test_type: str, lab_id: str, code: str = "") -> list[Path]:
        if test_type not in APPENDIX_TEST_TYPES:
            return []
        key = _appendix_identity(f"{lab_id}{code}")
        return sorted(self.index.get(test_type, {}).get(key, []), key=lambda path: str(path).casefold())


def _inspect_chart_pdf(path: Path) -> dict[str, Any]:
    """Return read-only file/page evidence for one chart PDF candidate."""

    evidence: dict[str, Any] = {
        "filename": path.name,
        "path": str(path),
        "file_size_bytes": 0,
        "page_count": 0,
        "readable": False,
        "error": "",
    }
    try:
        evidence["file_size_bytes"] = path.stat().st_size
    except OSError as exc:
        evidence["error"] = f"Файлын хэмжээг уншиж чадсангүй: {exc}"
        return evidence
    try:
        from pypdf import PdfReader

        reader = PdfReader(str(path))
        evidence["page_count"] = len(reader.pages)
        evidence["readable"] = evidence["page_count"] > 0
        if not evidence["readable"]:
            evidence["error"] = "Chart PDF нь хуудасгүй байна."
        if hasattr(reader.stream, "close"):
            reader.stream.close()
    except Exception as exc:
        evidence["error"] = f"Chart PDF уншигдсангүй: {exc}"
    return evidence


def _appendix_counts(result: Mapping[str, Any]) -> dict[str, int]:
    """Normalize chart QC counts, including older imported audit payloads."""

    counts = Counter()
    entries = [entry for entry in result.get("appendices") or [] if isinstance(entry, Mapping)]
    for entry in entries:
        status = str(entry.get("status") or "").upper()
        if status == "MATCHED":
            counts["matched"] += 1
        elif status == "MISSING":
            counts["missing"] += 1
        elif status == "AMBIGUOUS":
            counts["ambiguous"] += 1
        elif status == "UNREADABLE":
            counts["unreadable"] += 1
        elif status == "NOT_APPLICABLE":
            counts["not_applicable"] += 1
    supplied = result.get("appendix_counts")
    if isinstance(supplied, Mapping):
        for key in ("matched", "missing", "ambiguous", "unreadable", "not_applicable"):
            if not entries or key == "not_applicable":
                counts[key] = int(supplied.get(key) or counts.get(key, 0))
    counts["expected"] = sum(counts.get(key, 0) for key in ("matched", "missing", "ambiguous", "unreadable"))
    return dict(counts)


def audit_appendices(result: Mapping[str, Any], request: Mapping[str, Any]) -> dict[str, Any]:
    """Attach non-blocking chart evidence to a normal QC result."""
    normalized = copy.deepcopy(dict(result))
    resolver = AppendixResolver(
        str(request.get("chart_root") or ""), str(request.get("drillhole") or ""),
        report_profile=str(request.get("report_profile") or "standard"),
    )
    entries: list[dict[str, Any]] = []
    messages: list[str] = []
    matched = missing = ambiguous = unreadable = not_applicable = 0
    for item in normalized.get("items") or []:
        if not isinstance(item, Mapping):
            continue
        test_type = _job_type(item)
        lab_id = _item_lab_id(item)
        targets: list[tuple[str, str]] = []
        if test_type == "triaxial":
            members = item.get("members") or []
            if members:
                for member in members:
                    if isinstance(member, Mapping):
                        targets.append((_item_lab_id(member) or lab_id, _triaxial_member_code(member)))
            else:
                # Internal QC B specimens are single-page triaxial items.
                targets.append((lab_id, ""))
        elif test_type in APPENDIX_TEST_TYPES:
            targets.append((lab_id, ""))
        else:
            not_applicable += 1
            continue
        for target_lab_id, code in targets:
            candidates = resolver.resolve(test_type, target_lab_id, code)
            candidate_details = [_inspect_chart_pdf(path) for path in candidates]
            expected_filename = f"{_safe_sample_stem(target_lab_id, test_type, code)}.pdf"
            entry = {
                "test_type": test_type,
                "sample_id": item.get("sample_id"),
                "lab_id": target_lab_id,
                "code": code,
                "expected_filename": expected_filename,
                "candidate_count": len(candidates),
                "candidates": [str(path) for path in candidates],
                "candidate_details": candidate_details,
                "source_path": "",
                "source_filename": "",
                "file_size_bytes": 0,
                "page_count": 0,
                "readable": False,
                "reason": "",
            }
            label = f"{target_lab_id}{code} {test_type}"
            if len(candidates) == 1:
                detail = candidate_details[0]
                if detail.get("readable"):
                    matched += 1
                    entry.update(
                        status="MATCHED",
                        status_label="Chart бүрэн",
                        source_path=str(candidates[0]),
                        source_filename=candidates[0].name,
                        file_size_bytes=detail.get("file_size_bytes", 0),
                        page_count=detail.get("page_count", 0),
                        readable=True,
                    )
                else:
                    unreadable += 1
                    reason = str(detail.get("error") or "Chart PDF уншигдсангүй.")
                    entry.update(
                        status="UNREADABLE",
                        status_label="Chart уншигдахгүй",
                        source_path=str(candidates[0]),
                        source_filename=candidates[0].name,
                        file_size_bytes=detail.get("file_size_bytes", 0),
                        page_count=detail.get("page_count", 0),
                        reason=reason,
                    )
                    messages.append(f"{label}: {reason} Үндсэн хуудас дангаараа гарна.")
            elif len(candidates) == 0:
                missing += 1
                entry.update(
                    status="MISSING",
                    status_label="Chart файл дутуу",
                    reason=f"Хүлээгдсэн chart файл олдсонгүй: {expected_filename}",
                )
                messages.append(f"{label}: хавсралтын PDF олдсонгүй; үндсэн хуудас дангаараа гарна.")
            else:
                ambiguous += 1
                entry.update(
                    status="AMBIGUOUS",
                    status_label="Chart давхардсан",
                    reason=f"{len(candidates)} ижил chart файл олдсон; автоматаар сонгоогүй.",
                )
                messages.append(f"{label}: {len(candidates)} ижил хавсралт олдсон тул алийг нь ч автоматаар сонгохгүй.")
            entries.append(entry)
    normalized["appendices"] = entries
    normalized["appendix_counts"] = {
        "matched": matched,
        "missing": missing,
        "ambiguous": ambiguous,
        "unreadable": unreadable,
        "not_applicable": not_applicable,
        "expected": matched + missing + ambiguous + unreadable,
    }
    normalized.setdefault("warnings", [])
    normalized["warnings"].extend(messages)
    normalized.setdefault("logs", [])
    if isinstance(normalized["logs"], list):
        normalized["logs"].append(
            "Хавсралт: "
            f"matched={matched}, missing={missing}, ambiguous={ambiguous}, unreadable={unreadable}; "
            f"эх хавтас={resolver.hole_dir or resolver.chart_root / resolver.drillhole}"
        )
    if messages and str(normalized.get("status") or "PASS").upper() == "PASS":
        normalized["status"] = "PASS_WITH_WARNING"
    return normalized


def _excel_value(value: Any) -> str | int | float | bool:
    """Make nested audit values safe and readable in a workbook cell."""
    if value is None:
        return ""
    if isinstance(value, (str, int, float, bool)):
        return value
    if isinstance(value, (Mapping, list, tuple, set)):
        return json.dumps(_jsonable(value), ensure_ascii=False, sort_keys=True)
    return str(value)


def _stable_texts(values: Iterable[Any]) -> list[str]:
    """Preserve first-seen nonblank text values for audit labels."""
    found: set[str] = set()
    ordered: list[str] = []
    for value in values:
        text = str(value).strip()
        if text and text not in found:
            found.add(text)
            ordered.append(text)
    return ordered


def _photo_slot_records(item: Mapping[str, Any]) -> list[dict[str, Any]]:
    """Return one auditable row for every photo slot expected by a report item.

    Standard Triaxial results are one A/B/C group in QC, while the source
    photos belong to the three member specimens.  This helper expands those
    members so the exported workbook can show all six expected images rather
    than incorrectly treating the group-level empty ``photos`` field as zero
    expected photos.
    """

    test_type = str(item.get("test_type") or "").strip().lower()
    default_labels = list(PHOTO_SLOT_LABELS.get(test_type, ()))

    def entity_rows(entity: Mapping[str, Any], member_code: str = "") -> list[dict[str, Any]]:
        raw_photos = entity.get("photos")
        if isinstance(raw_photos, Mapping):
            photo_values: list[Any] = list(raw_photos.values())
        elif isinstance(raw_photos, Sequence) and not isinstance(raw_photos, (str, bytes)):
            photo_values = list(raw_photos)
        else:
            photo_values = []
        slot_count = max(len(default_labels), len(photo_values))
        rows: list[dict[str, Any]] = []
        member_lab_id = _item_lab_id(entity)
        for index in range(slot_count):
            raw_photo = photo_values[index] if index < len(photo_values) else None
            if isinstance(raw_photo, Mapping):
                photo = dict(raw_photo)
            elif raw_photo not in (None, ""):
                photo = {"path": str(raw_photo), "available": True}
            else:
                photo = {}
            path_text = str(photo.get("path") or "").strip()
            available_value = photo.get("available")
            available = bool(path_text) if available_value is None else bool(available_value and path_text)
            label = str(
                photo.get("label")
                or (default_labels[index] if index < len(default_labels) else f"Photo slot {index + 1}")
            )
            reason = str(photo.get("reason") or ("" if available else "photo not found"))
            rows.append(
                {
                    "member_code": member_code,
                    "member_lab_id": member_lab_id,
                    "slot": photo.get("slot") or index + 1,
                    "label": label,
                    "available": available,
                    "filename": Path(path_text).name if path_text else "",
                    "path": path_text,
                    "reason": reason,
                }
            )
        return rows

    members = item.get("members")
    if test_type == "triaxial" and isinstance(members, Sequence) and not isinstance(members, (str, bytes)) and members:
        rows: list[dict[str, Any]] = []
        for index, member in enumerate(members, start=1):
            if not isinstance(member, Mapping):
                continue
            code = _triaxial_member_code(member) or str(index)
            rows.extend(entity_rows(member, code))
        if rows:
            return rows
    return entity_rows(item)


def _photo_audit_for_item(item: Mapping[str, Any]) -> dict[str, Any]:
    """Summarise valid, missing and invalid photo slots for one QC item."""

    slots = _photo_slot_records(item)
    expected = len(slots)
    found = sum(1 for slot in slots if slot.get("available"))
    missing = expected - found
    if expected == 0:
        status_code = "not_applicable"
        status = "Шалгах зураггүй"
    elif missing == 0:
        status_code = "complete"
        status = "Зураг бүрэн"
    elif found == 0:
        status_code = "missing"
        status = "Зураг байхгүй"
    else:
        status_code = "partial"
        status = "Зураг дутуу"

    def slot_name(slot: Mapping[str, Any]) -> str:
        prefix = f"{slot.get('member_code')}: " if slot.get("member_code") else ""
        return prefix + str(slot.get("label") or f"slot {slot.get('slot')}")

    return {
        "status_code": status_code,
        "status": status,
        "expected_count": expected,
        "found_count": found,
        "missing_count": missing,
        "missing_slots": [slot_name(slot) for slot in slots if not slot.get("available")],
        "found_files": [str(slot.get("filename") or "") for slot in slots if slot.get("available")],
        "found_paths": [str(slot.get("path") or "") for slot in slots if slot.get("available")],
        "slots": slots,
    }


def _photo_counts(result: Mapping[str, Any]) -> dict[str, int]:
    supplied = result.get("photo_counts")
    if isinstance(supplied, Mapping):
        counts: dict[str, int] = {}
        for key, value in supplied.items():
            try:
                counts[str(key)] = int(value)
            except (TypeError, ValueError):
                continue
        if counts:
            return counts
    counts_counter: Counter[str] = Counter()
    for item in result.get("items") or []:
        if not isinstance(item, Mapping):
            continue
        audit = item.get("photo_qc") if isinstance(item.get("photo_qc"), Mapping) else _photo_audit_for_item(item)
        counts_counter["samples"] += 1
        counts_counter[str(audit.get("status_code") or "not_applicable")] += 1
        counts_counter["expected_slots"] += int(audit.get("expected_count") or 0)
        counts_counter["found_slots"] += int(audit.get("found_count") or 0)
        counts_counter["missing_slots"] += int(audit.get("missing_count") or 0)
    return dict(counts_counter)


def enrich_photo_audit(result: Mapping[str, Any]) -> dict[str, Any]:
    """Attach explicit photo completeness evidence without changing QC gates."""

    normalized = copy.deepcopy(dict(result))
    enriched_items: list[Any] = []
    for item in normalized.get("items") or []:
        if not isinstance(item, Mapping):
            enriched_items.append(item)
            continue
        enriched = dict(item)
        enriched["photo_qc"] = _photo_audit_for_item(enriched)
        enriched_items.append(enriched)
    normalized["items"] = enriched_items
    normalized["photo_counts"] = _photo_counts({"items": enriched_items})
    return normalized


def _qc_export_path(requests: Sequence[Mapping[str, Any]]) -> Path:
    """Place the human-readable QC export beside the immutable JSON audit logs."""
    if not requests:
        raise AppError("QC Excel гаргах хүсэлт олдсонгүй.")
    first = requests[0]
    month = str(first.get("month") or first.get("date") or "")[:7]
    output_root = Path(str(first["output_dir"]))
    month_root = (
        output_root
        if first.get("report_profile") == "internal_control" or first.get("all_dates")
        else _resolve_month_root(output_root, month)
    )
    hole_ids = _stable_texts(str(request.get("drillhole") or "unknown") for request in requests)
    hole_label = hole_ids[0] if len(hole_ids) == 1 else f"{len(hole_ids)}_holes"
    scope = str(first.get("date") or first.get("month") or ("all_dates" if first.get("all_dates") else "scope")).replace("-", "")
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    return _unique_file_path(month_root / "_QC Logs", f"QC_Preflight_{hole_label}_{scope}_{timestamp}", ".xlsx")


def export_preflight_excel(
    requests: Sequence[Mapping[str, Any]],
    results_by_scope: Mapping[str, Mapping[str, Any]],
) -> Path:
    """Export the same QC evidence shown in the GUI as a readable Excel audit.

    This intentionally writes a *new* file only. The source laboratory
    workbooks remain read-only, and the JSON log remains the detailed machine
    audit record.
    """
    if not requests or not results_by_scope:
        raise AppError("QC шалгалтын үр дүн байхгүй тул Excel гаргаж чадсангүй.")
    # Keep export useful even for imported/legacy QC JSON that predates the
    # explicit photo-completeness fields.
    results_by_scope = {
        str(scope): enrich_photo_audit(result)
        for scope, result in results_by_scope.items()
    }
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Alignment, Font, PatternFill
        from openpyxl.utils import get_column_letter
    except ImportError as exc:
        raise AppError("QC Excel гаргахад шаардлагатай openpyxl модуль олдсонгүй.") from exc

    output_path = _qc_export_path(requests)
    workbook = Workbook()
    summary = workbook.active
    summary.title = "QC Summary"
    items_sheet = workbook.create_sheet("QC Items")
    photos_sheet = workbook.create_sheet("Photo QC")
    chart_mode = any(bool(request.get("with_appendix")) for request in requests) or any(
        bool(result.get("appendices")) for result in results_by_scope.values()
    )
    charts_sheet = workbook.create_sheet("Chart QC") if chart_mode else None
    messages_sheet = workbook.create_sheet("QC Messages")

    navy = "0D3B55"
    white = "FFFFFF"
    pale_warning = "FFF2CC"
    pale_block = "FCE4D6"
    pale_no_result = "EDEDED"
    header_fill = PatternFill("solid", fgColor=navy)
    section_fill = PatternFill("solid", fgColor="DDEFF0")
    title_font = Font(name="Aptos", size=14, bold=True, color=navy)
    header_font = Font(name="Aptos", bold=True, color=white)
    normal_font = Font(name="Aptos", size=10, color="162A3A")
    wrap_top = Alignment(vertical="top", wrap_text=True)
    center = Alignment(horizontal="center", vertical="center", wrap_text=True)

    def style_header(sheet: Any, row: int, column_count: int) -> None:
        for column in range(1, column_count + 1):
            cell = sheet.cell(row=row, column=column)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = center

    def fit_columns(sheet: Any, limits: Mapping[int, int]) -> None:
        for column, max_width in limits.items():
            letter = get_column_letter(column)
            longest = 0
            for row in range(1, min(sheet.max_row, 500) + 1):
                value = sheet.cell(row=row, column=column).value
                if value is not None:
                    lines = str(value).splitlines() or [""]
                    longest = max(longest, max(len(line) for line in lines))
            sheet.column_dimensions[letter].width = min(max_width, max(12, longest + 2))

    # Summary: compact metadata plus per-borehole QC counts.
    summary.sheet_view.showGridLines = False
    summary["A1"] = "LAB PDF тайлан — QC шалгалтын Excel мэдээлэл"
    summary["A1"].font = title_font
    summary["A2"] = "Эх Excel болон зургийн файлууд өөрчлөгдөөгүй; энэхүү файл нь зөвхөн QC-ийн уншихад зориулсан export юм."
    summary["A2"].alignment = wrap_top
    summary["A4"] = "Мэдээлэл"
    summary["B4"] = "Утга"
    style_header(summary, 4, 2)
    first = requests[0]
    hole_ids = _stable_texts(str(request.get("drillhole") or "") for request in requests)
    report_types = _stable_texts(
        report_type for request in requests for report_type in (request.get("types") or [])
    )
    details = [
        ("Гаргасан огноо, цаг", datetime.now().astimezone().isoformat(timespec="seconds")),
        ("QC scope", str(first.get("date") or first.get("month") or "")),
        ("Цооног / багц", ", ".join(hole_ids)),
        ("Тайлангийн төрөл", ", ".join(report_types)),
        ("Тайлангийн profile", str(first.get("report_profile") or "standard")),
        ("QC", str(first.get("qc") or "")),
        ("QA", str(first.get("qa") or "")),
        ("Excel эх хавтас", str(first.get("data_dir") or "")),
        ("Зургийн эх хавтас", str(first.get("photo_dir") or "")),
    ]
    if chart_mode:
        details.append(("Chart PDF эх хавтас", str(first.get("chart_root") or "")))
    details.append(("JSON audit-ийн бодлого", "Read-only source; JSON audit log remains the detailed record."))
    for row, (label, value) in enumerate(details, start=5):
        summary.cell(row=row, column=1, value=label).font = Font(name="Aptos", bold=True, color=navy)
        summary.cell(row=row, column=2, value=_excel_value(value)).alignment = wrap_top
    summary_row = len(details) + 7
    summary.cell(row=summary_row, column=1, value="QC дүн — цооног / багц тус бүр").fill = section_fill
    summary.cell(row=summary_row, column=1).font = Font(name="Aptos", bold=True, color=navy)
    summary_headers = [
        "Цооног / багц", "Төлөв", "PASS", "Анхааруулгатай", "Блок", "Үр дүнгүй",
        "PDF-д боломжтой", "Render боломжтой", "Зураг бүрэн", "Зураг дутуу",
        "Зураг байхгүй", "Хүлээгдсэн зураг", "Олдсон зураг", "Дутуу зураг",
    ]
    if chart_mode:
        summary_headers.extend([
            "Хүлээгдсэн chart", "Chart бүрэн", "Chart файл дутуу",
            "Chart давхардсан", "Chart уншигдахгүй",
        ])
    for column, value in enumerate(summary_headers, start=1):
        summary.cell(row=summary_row + 1, column=column, value=value)
    style_header(summary, summary_row + 1, len(summary_headers))
    for row, (scope, result) in enumerate(sorted(results_by_scope.items()), start=summary_row + 2):
        counts = _result_counts(result)
        photo_counts = _photo_counts(result)
        chart_counts = _appendix_counts(result)
        values = [
            scope,
            result.get("status") or "",
            counts.get("pass", 0),
            counts.get("pass_with_warning", 0),
            counts.get("blocked", 0),
            counts.get("no_result", 0),
            counts.get("pdf_eligible", 0),
            counts.get("renderable", 0),
            photo_counts.get("complete", 0),
            photo_counts.get("partial", 0),
            photo_counts.get("missing", 0),
            photo_counts.get("expected_slots", 0),
            photo_counts.get("found_slots", 0),
            photo_counts.get("missing_slots", 0),
        ]
        if chart_mode:
            values.extend([
                chart_counts.get("expected", 0),
                chart_counts.get("matched", 0),
                chart_counts.get("missing", 0),
                chart_counts.get("ambiguous", 0),
                chart_counts.get("unreadable", 0),
            ])
        for column, value in enumerate(values, start=1):
            cell = summary.cell(row=row, column=column, value=_excel_value(value))
            cell.alignment = center if column >= 2 else wrap_top
            cell.font = normal_font
    summary.freeze_panes = "A5"
    fit_columns(summary, {
        1: 28, 2: 32, 3: 14, 4: 16, 5: 12, 6: 12, 7: 16, 8: 16,
        9: 16, 10: 16, 11: 16, 12: 18, 13: 16, 14: 16,
        15: 18, 16: 16, 17: 20, 18: 20, 19: 20,
    })

    # Item-level evidence. JSON strings retain every nested evidence field
    # without pretending it is a calculation or an edited source value.
    item_headers = [
        "Цооног / багц", "Туршилтын төрөл", "QC төлөв", "Sample ID", "Lab ID", "Туршилтын огноо",
        "Эх файл", "Sheet", "Мөр", "PDF-д оруулах", "Зургийн төлөв", "Хүлээгдсэн зураг",
        "Олдсон зураг", "Дутуу зураг", "Дутуу зургийн байрлал", "Олдсон зургийн файлууд",
        "Зургийн QC дэлгэрэнгүй", "Үр дүнгүй шалтгаан", "Анхааруулга", "Блок",
        "Температурын нотолгоо", "Зургийн эх нотолгоо", "Тооцоолсон утгууд",
        "Нэмэлт эх өгөгдөл", "PDF дэлгэцийн өгөгдөл",
    ]
    items_sheet.sheet_view.showGridLines = False
    for column, value in enumerate(item_headers, start=1):
        items_sheet.cell(row=1, column=column, value=value)
    style_header(items_sheet, 1, len(item_headers))
    row = 2
    for scope, result in sorted(results_by_scope.items()):
        for item in result.get("items") or []:
            photo_audit = item.get("photo_qc") if isinstance(item.get("photo_qc"), Mapping) else _photo_audit_for_item(item)
            values = [
                scope,
                item.get("test_type"),
                item.get("status"),
                item.get("sample_id"),
                item.get("lab_id"),
                item.get("test_date"),
                item.get("source_file"),
                item.get("source_sheet"),
                item.get("source_row"),
                item.get("include_in_pdf"),
                photo_audit.get("status"),
                photo_audit.get("expected_count"),
                photo_audit.get("found_count"),
                photo_audit.get("missing_count"),
                photo_audit.get("missing_slots"),
                photo_audit.get("found_files"),
                photo_audit,
                item.get("no_result_reason"),
                item.get("warnings"),
                item.get("blockers"),
                item.get("temperature"),
                item.get("photos"),
                item.get("calculated"),
                item.get("supplements"),
                item.get("display"),
            ]
            for column, value in enumerate(values, start=1):
                cell = items_sheet.cell(row=row, column=column, value=_excel_value(value))
                cell.font = normal_font
                cell.alignment = wrap_top
            status = str(item.get("status") or "")
            status_cell = items_sheet.cell(row=row, column=3)
            if status == "BLOCKED":
                status_cell.fill = PatternFill("solid", fgColor=pale_block)
            elif status == "PASS_WITH_WARNING":
                status_cell.fill = PatternFill("solid", fgColor=pale_warning)
            elif status == "NO_RESULT":
                status_cell.fill = PatternFill("solid", fgColor=pale_no_result)
            elif status == "PASS":
                status_cell.fill = PatternFill("solid", fgColor="E2F0D9")
            photo_status = str(photo_audit.get("status_code") or "")
            photo_status_cell = items_sheet.cell(row=row, column=11)
            if photo_status == "complete":
                photo_status_cell.fill = PatternFill("solid", fgColor="E2F0D9")
            elif photo_status == "partial":
                photo_status_cell.fill = PatternFill("solid", fgColor=pale_warning)
            elif photo_status == "missing":
                photo_status_cell.fill = PatternFill("solid", fgColor=pale_block)
            row += 1
    items_sheet.auto_filter.ref = f"A1:Y{max(1, row - 1)}"
    items_sheet.freeze_panes = "A2"
    fit_columns(items_sheet, {
        1: 20, 2: 20, 3: 20, 4: 24, 5: 18, 6: 15, 7: 48, 8: 18, 9: 10,
        10: 14, 11: 18, 12: 16, 13: 14, 14: 14, 15: 44, 16: 52, 17: 72,
        18: 42, 19: 54, 20: 54, 21: 54, 22: 72, 23: 54, 24: 54, 25: 54,
    })
    for worksheet_row in range(2, items_sheet.max_row + 1):
        items_sheet.row_dimensions[worksheet_row].height = 42

    # One row per expected image slot makes completeness review filterable.
    photos_sheet.sheet_view.showGridLines = False
    photo_headers = [
        "Цооног / багц", "Туршилтын төрөл", "Sample ID", "Lab ID", "Triaxial код",
        "Гишүүн Lab ID", "Дээжийн зургийн төлөв", "Зургийн slot", "Зургийн зориулалт",
        "Slot төлөв", "Файлын нэр", "Файлын бүтэн зам", "Дутуу / алдааны шалтгаан",
    ]
    for column, value in enumerate(photo_headers, start=1):
        photos_sheet.cell(row=1, column=column, value=value)
    style_header(photos_sheet, 1, len(photo_headers))
    photo_row = 2
    for scope, result in sorted(results_by_scope.items()):
        for item in result.get("items") or []:
            if not isinstance(item, Mapping):
                continue
            photo_audit = item.get("photo_qc") if isinstance(item.get("photo_qc"), Mapping) else _photo_audit_for_item(item)
            slot_rows = photo_audit.get("slots") if isinstance(photo_audit.get("slots"), Sequence) else []
            if not slot_rows:
                slot_rows = [{}]
            for slot in slot_rows:
                if not isinstance(slot, Mapping):
                    continue
                found = bool(slot.get("available"))
                values = [
                    scope,
                    item.get("test_type"),
                    item.get("sample_id"),
                    item.get("lab_id"),
                    slot.get("member_code"),
                    slot.get("member_lab_id"),
                    photo_audit.get("status"),
                    slot.get("slot"),
                    slot.get("label"),
                    "Олдсон" if found else "Дутуу",
                    slot.get("filename"),
                    slot.get("path"),
                    slot.get("reason"),
                ]
                for column, value in enumerate(values, start=1):
                    cell = photos_sheet.cell(row=photo_row, column=column, value=_excel_value(value))
                    cell.font = normal_font
                    cell.alignment = wrap_top
                photos_sheet.cell(row=photo_row, column=7).fill = PatternFill(
                    "solid",
                    fgColor=("E2F0D9" if photo_audit.get("status_code") == "complete" else pale_warning if photo_audit.get("status_code") == "partial" else pale_block),
                )
                photos_sheet.cell(row=photo_row, column=10).fill = PatternFill(
                    "solid", fgColor="E2F0D9" if found else pale_block
                )
                photo_row += 1
    photos_sheet.auto_filter.ref = f"A1:M{max(1, photo_row - 1)}"
    photos_sheet.freeze_panes = "A2"
    fit_columns(photos_sheet, {
        1: 20, 2: 22, 3: 28, 4: 20, 5: 14, 6: 20, 7: 18,
        8: 14, 9: 32, 10: 14, 11: 34, 12: 90, 13: 48,
    })
    for worksheet_row in range(2, photos_sheet.max_row + 1):
        photos_sheet.row_dimensions[worksheet_row].height = 32

    # One row per expected chart PDF.  Missing, ambiguous and unreadable files
    # remain non-blocking, but every candidate and the exact reason stays
    # visible for correction before the final appendix PDF is issued.
    if charts_sheet is not None:
        charts_sheet.sheet_view.showGridLines = False
        chart_headers = [
            "Цооног / багц", "Туршилтын төрөл", "Sample ID", "Lab ID", "Triaxial код",
            "Хүлээгдсэн chart нэр", "Chart төлөв", "Олдсон хувилбарын тоо",
            "Сонгосон файлын нэр", "Сонгосон файлын бүтэн зам", "Файлын хэмжээ (byte)",
            "Хуудасны тоо", "Уншигдах эсэх", "Олдсон файлын нэрс",
            "Олдсон файлын бүтэн замууд", "Candidate шалгалтын дэлгэрэнгүй",
            "Дутуу / давхардсан / алдааны шалтгаан",
        ]
        for column, value in enumerate(chart_headers, start=1):
            charts_sheet.cell(row=1, column=column, value=value)
        style_header(charts_sheet, 1, len(chart_headers))
        chart_row = 2
        for scope, result in sorted(results_by_scope.items()):
            for entry in result.get("appendices") or []:
                if not isinstance(entry, Mapping):
                    continue
                details = [
                    detail for detail in entry.get("candidate_details") or []
                    if isinstance(detail, Mapping)
                ]
                candidates = [str(value) for value in entry.get("candidates") or []]
                candidate_names = [str(detail.get("filename") or Path(path).name) for detail, path in zip(details, candidates)]
                if len(candidate_names) < len(candidates):
                    candidate_names.extend(Path(path).name for path in candidates[len(candidate_names):])
                values = [
                    scope,
                    entry.get("test_type"),
                    entry.get("sample_id"),
                    entry.get("lab_id"),
                    entry.get("code"),
                    entry.get("expected_filename"),
                    entry.get("status_label") or entry.get("status"),
                    entry.get("candidate_count", len(candidates)),
                    entry.get("source_filename"),
                    entry.get("source_path"),
                    entry.get("file_size_bytes"),
                    entry.get("page_count"),
                    "Тийм" if entry.get("readable") else "Үгүй",
                    candidate_names,
                    candidates,
                    details,
                    entry.get("reason"),
                ]
                for column, value in enumerate(values, start=1):
                    cell = charts_sheet.cell(row=chart_row, column=column, value=_excel_value(value))
                    cell.font = normal_font
                    cell.alignment = wrap_top
                status = str(entry.get("status") or "").upper()
                charts_sheet.cell(row=chart_row, column=7).fill = PatternFill(
                    "solid",
                    fgColor=(
                        "E2F0D9" if status == "MATCHED"
                        else pale_warning if status == "AMBIGUOUS"
                        else pale_block
                    ),
                )
                chart_row += 1
        charts_sheet.auto_filter.ref = f"A1:Q{max(1, chart_row - 1)}"
        charts_sheet.freeze_panes = "A2"
        fit_columns(charts_sheet, {
            1: 20, 2: 22, 3: 30, 4: 22, 5: 14, 6: 34, 7: 22, 8: 20,
            9: 38, 10: 90, 11: 20, 12: 16, 13: 16, 14: 58, 15: 100,
            16: 100, 17: 60,
        })
        for worksheet_row in range(2, charts_sheet.max_row + 1):
            charts_sheet.row_dimensions[worksheet_row].height = 38

    # Messages mirrors the plain-language status information that appears in
    # the "Шалгалт ба явцын мэдээлэл" box after the QC preflight completes.
    messages_sheet.sheet_view.showGridLines = False
    messages_sheet.append(["Цооног / багц", "Ангилал", "QC мэдээлэл"])
    style_header(messages_sheet, 1, 3)
    message_row = 2
    for scope, result in sorted(results_by_scope.items()):
        for line in preflight_summary_lines(result):
            category = (
                "БЛОК" if line.startswith("[БЛОК]")
                else "ЗУРАГ ДУТУУ" if line.startswith("[ЗУРАГ ДУТУУ]")
                else "CHART ДУТУУ" if line.startswith("[CHART ДУТУУ]")
                else "CHART ДАВХАРДСАН" if line.startswith("[CHART ДАВХАРДСАН]")
                else "CHART УНШИГДАХГҮЙ" if line.startswith("[CHART УНШИГДАХГҮЙ]")
                else "АНХААРУУЛГА" if line.startswith("[АНХААРУУЛГА]")
                else "ДҮН"
            )
            messages_sheet.append([scope, category, line])
            for column in range(1, 4):
                messages_sheet.cell(row=message_row, column=column).font = normal_font
                messages_sheet.cell(row=message_row, column=column).alignment = wrap_top
            if category == "БЛОК":
                messages_sheet.cell(row=message_row, column=2).fill = PatternFill("solid", fgColor=pale_block)
            elif category in {
                "АНХААРУУЛГА", "ЗУРАГ ДУТУУ", "CHART ДУТУУ",
                "CHART ДАВХАРДСАН", "CHART УНШИГДАХГҮЙ",
            }:
                messages_sheet.cell(row=message_row, column=2).fill = PatternFill("solid", fgColor=pale_warning)
            message_row += 1
    messages_sheet.auto_filter.ref = f"A1:C{max(1, message_row - 1)}"
    messages_sheet.freeze_panes = "A2"
    fit_columns(messages_sheet, {1: 20, 2: 18, 3: 120})
    for worksheet_row in range(2, messages_sheet.max_row + 1):
        messages_sheet.row_dimensions[worksheet_row].height = 32

    workbook.save(output_path)
    return output_path


def write_audit_log(
    action: str,
    request: Mapping[str, Any],
    result: Mapping[str, Any],
    outputs: Sequence[str | Path] | None = None,
) -> Path:
    month = str(request.get("month") or request.get("date") or "")[:7]
    output_root = Path(str(request["output_dir"]))
    month_root = (
        output_root
        if request.get("report_profile") == "internal_control" or request.get("all_dates")
        else _resolve_month_root(output_root, month)
    )
    log_dir = month_root / "_QC Logs"
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    scope = str(request.get("date") or request.get("month") or ("all_dates" if request.get("all_dates") else "scope")).replace("-", "")
    path = _unique_log_path(log_dir, f"{action}_{request['drillhole']}_{scope}_{timestamp}")
    payload = {
        "schema_version": 1,
        "action": action,
        "created_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "source_policy": "read_only",
        "missing_photo_policy": "warning_blank_panel",
        "request": dict(request),
        "result": dict(result),
        "outputs": [str(p) for p in outputs or []],
    }
    with path.open("x", encoding="utf-8") as handle:
        json.dump(_jsonable(payload), handle, ensure_ascii=False, indent=2)
    return path


class EngineRendererAdapter:
    """Thin contract boundary between the application shell and work engines."""

    def __init__(self, config: Mapping[str, Any]):
        self.config = copy.deepcopy(dict(config))
        if str(APP_DIR) not in sys.path:
            sys.path.insert(0, str(APP_DIR))

    @staticmethod
    def _import_module(name: str, friendly_file: str):
        try:
            return importlib.import_module(name)
        except Exception as exc:
            raise AppError(
                f"{friendly_file} ачаалсангүй. Програмын багцыг бүрэн задалсан эсэхийг шалгана уу. "
                f"Техникийн мэдээлэл: {exc}"
            ) from exc

    def _effective_config(self, request: Mapping[str, Any]) -> dict[str, Any]:
        config = copy.deepcopy(self.config)
        config.setdefault("paths", {})
        config["paths"].update(
            {
                "data_root": request["data_dir"],
                "photo_root": request["photo_dir"],
                "output_root": request["output_dir"],
                "logo_root": request["logo_dir"],
            }
        )
        config.setdefault("defaults", {})
        config["defaults"].update(
            {
                "qc": request["qc"],
                "qa": request["qa"],
                "report_date": request["report_date"],
            }
        )
        config.setdefault("policies", {})
        config["policies"].update(
            {
                "source_files_read_only": True,
                "overwrite_existing_pdf": False,
                "missing_photos": "warning_blank_panel",
                "temperature": {
                    "source": "Sample_Inspection.xlsx",
                    "strategy": "nearest_date",
                    "prefer_previous_on_tie": True,
                },
                "triaxial_show_friction_cohesion": False,
                "moisture_sensitivity_rating_max": 21,
                "report_profile": request.get("report_profile", "standard"),
            }
        )
        config["report_profile"] = request.get("report_profile", "standard")
        return config

    def preflight(self, request: Mapping[str, Any]) -> dict[str, Any]:
        engine = self._import_module("core_engine", "core_engine.py")
        if not hasattr(engine, "preflight"):
            raise AppError("core_engine.py дотор preflight(request, config) функц алга.")
        effective_config = self._effective_config(request)
        result = engine.preflight(dict(request), effective_config)
        normalized = _coerce_result(result)
        normalized.setdefault("request", dict(request))
        normalized.setdefault("counts", _result_counts(normalized))
        normalized.setdefault("warnings", [])
        normalized.setdefault("blockers", [])
        normalized.setdefault("logs", [])
        if request.get("with_appendix"):
            normalized = audit_appendices(normalized, request)
        return enrich_photo_audit(normalized)

    def discover_drillholes(self, data_root: str | Path, report_profile: str = "standard") -> dict[str, Any]:
        """Read the six source workbooks and list actual borehole IDs.

        This is intentionally read-only.  It is a convenience inventory for
        the GUI and does not replace QC; the later preflight still validates
        each selected hole against its chosen report types and dates.
        """
        engine = self._import_module("core_engine", "core_engine.py")
        root = Path(data_root)
        if not root.is_dir():
            raise AppError(f"Excel өгөгдлийн хавтас олдсонгүй: {root}")
        specs = getattr(engine, "TEST_SPECS", None)
        read_table = getattr(engine, "read_table", None)
        drillhole_from_record = getattr(engine, "drillhole_from_record", None)
        if not isinstance(specs, Mapping) or not callable(read_table) or not callable(drillhole_from_record):
            raise AppError("core_engine.py нь цооногийн Excel унших шаардлагатай боломжуудтай биш байна.")

        counts: Counter[str] = Counter()
        sources: list[dict[str, Any]] = []
        warnings: list[str] = []
        for test_type, spec in specs.items():
            if not isinstance(spec, Mapping):
                continue
            workbook = root / str(spec.get("workbook") or "")
            sheet = str(spec.get("sheet") or "")
            header_row = spec.get("header_row")
            if not workbook.is_file() or not sheet or not isinstance(header_row, int):
                warnings.append(f"{test_type}: эх Excel/sheet-ийн тохиргоо дутуу байна.")
                continue
            try:
                records, _headers = read_table(workbook, sheet, header_row)
            except Exception as exc:
                warnings.append(f"{test_type}: {workbook.name}-ийг уншиж чадсангүй ({exc}).")
                continue
            found_here: set[str] = set()
            for record in records:
                if report_profile == "other" and not OTHER_SAMPLE_RE.fullmatch(str(record.get("SAM_ID") or "").strip()):
                    continue
                hole = str(drillhole_from_record(record) or "").strip().upper()
                # "Other" is used for internal-control specimens, not a real
                # borehole in the standard report selector.
                if not hole or hole.casefold() in {"other", "n/a", "na"}:
                    continue
                if not DRILLHOLE_RE.fullmatch(hole):
                    continue
                counts[hole] += 1
                found_here.add(hole)
            sources.append(
                {
                    "test_type": str(test_type),
                    "workbook": workbook.name,
                    "record_count": len(records),
                    "drillholes": sorted(found_here),
                }
            )
        holes = sorted(counts, key=lambda value: (value.casefold(), value))
        return {
            "holes": holes,
            "counts": dict(counts),
            "sources": sources,
            "warnings": warnings,
            "source_policy": "read_only",
        }

    def generate(
        self,
        request: Mapping[str, Any],
        preflight_result: Mapping[str, Any],
        progress: Callable[[int, int, str], None] | None = None,
    ) -> dict[str, Any]:
        if request.get("with_appendix"):
            return self._generate_with_appendices(request, preflight_result, progress)
        renderer = self._import_module("pdf_renderer", "pdf_renderer.py")
        if not hasattr(renderer, "render_report"):
            raise AppError("pdf_renderer.py дотор render_report(...) функц алга.")

        blockers = _result_blockers(preflight_result)
        generation_exception = bool(request.get("allow_partial") or request.get("include_incomplete"))
        if blockers and not generation_exception:
            raise AppError(
                f"Урьдчилсан шалгалтад {len(blockers)} блоклогч илэрсэн. "
                "Эх өгөгдлийг засах, ‘зөв мөрүүдийг хэсэгчлэн гаргах’ эсвэл "
                "‘блоктой буюу дутуу мэдээлэлтэй гаргах’-ыг сонгоно уу."
            )

        jobs = _group_jobs(preflight_result)
        if not jobs:
            raise AppError("PDF болгох үр дүн олдсонгүй.")

        selected_types = set(request["types"])
        jobs = [job for job in jobs if _job_type(job) in selected_types]
        outputs: list[str] = []
        skipped: list[dict[str, Any]] = []
        included_incomplete: list[dict[str, Any]] = []
        errors: list[dict[str, Any]] = []
        total = len(jobs)
        if progress:
            progress(0, total, f"Нийт {total} тайлангийн багц боловсруулна.")

        for index, job in enumerate(jobs, start=1):
            test_type = _job_type(job)
            test_date = _job_date(job)
            label = REPORT_TYPES.get(test_type, {}).get("mn", test_type)
            raw_items = job.get("items") or job.get("records") or []
            records: list[dict[str, Any]] = []
            for item in raw_items:
                if is_dataclass(item):
                    item = asdict(item)
                if not isinstance(item, Mapping):
                    continue
                status = _item_status(item)
                if status in NO_RESULT_STATUSES:
                    # Some laboratory forms intentionally retain a specimen
                    # page with blank result fields (for example, a Tensile
                    # specimen damaged during preparation).  The engine makes
                    # that decision explicit; 0 must never be printed as a
                    # measured strength.  Non-reportable duplicate/no-result
                    # rows are still skipped and remain in the QC JSON.
                    if not item.get("include_in_pdf", False) and not request.get("include_incomplete"):
                        skipped.append(
                            {"test_type": test_type, "test_date": test_date, "status": status,
                             "id": item.get("sample_id") or item.get("lab_id")}
                        )
                        continue
                if status in BLOCKED_STATUSES:
                    if request.get("include_incomplete"):
                        included_incomplete.append(
                            {"test_type": test_type, "test_date": test_date, "status": status,
                             "id": item.get("sample_id") or item.get("lab_id")}
                        )
                    elif request.get("allow_partial"):
                        skipped.append(
                            {"test_type": test_type, "test_date": test_date, "status": status,
                             "id": item.get("sample_id") or item.get("lab_id")}
                        )
                        continue
                    else:
                        raise AppError(f"{label} {test_date}: блоктой мөр PDF-д орох гэж байна.")
                elif status in NO_RESULT_STATUSES and not item.get("include_in_pdf", False):
                    included_incomplete.append(
                        {"test_type": test_type, "test_date": test_date, "status": status,
                         "id": item.get("sample_id") or item.get("lab_id")}
                    )
                records.append(_renderer_record(item, request))

            if not records:
                skipped.append(
                    {"test_type": test_type, "test_date": test_date, "status": "EMPTY_JOB"}
                )
                if progress:
                    progress(index, total, f"{label} — {test_date}: тайлагнах мөргүй, алгасав.")
                continue

            output_dir = _type_output_dir(request, test_type, test_date)
            output_dir.mkdir(parents=True, exist_ok=True)
            metadata = {
                **dict(self.config.get("report_metadata") or {}),
                "drillhole_id": request["drillhole"],
                "report_date": request["report_date"],
                "qc": request["qc"],
                "qa": request["qa"],
                "with_signatures": bool(request.get("with_signatures")),
                "signature_dir": str(APP_DIR / "assets"),
                "source_policy": "read_only",
                "overwrite": False,
                "missing_photo_policy": "warning_blank_panel",
                "temperature_strategy": "nearest_sample_inspection_date",
                "triaxial_show_friction_cohesion": False,
                "moisture_sensitivity_rating_max": 21,
                "report_profile": request.get("report_profile", "standard"),
            }
            if progress:
                progress(index - 1, total, f"{label} — {test_date}: PDF үүсгэж байна…")
            try:
                rendered = renderer.render_report(
                    test_type,
                    test_date,
                    records,
                    output_dir,
                    Path(str(request["logo_dir"])),
                    metadata=metadata,
                )
                rendered_path = Path(rendered)
                if not rendered_path.is_file():
                    raise AppError(f"PDF үүссэн гэж буцсан боловч файл олдсонгүй: {rendered_path}")
                outputs.append(str(rendered_path.resolve()))
            except Exception as exc:
                error = {
                    "test_type": test_type,
                    "test_date": test_date,
                    "error": str(exc),
                }
                errors.append(error)
                if not generation_exception:
                    raise
            if progress:
                progress(index, total, f"{label} — {test_date}: дууслаа.")

        if not outputs:
            raise AppError("Нэг ч PDF үүссэнгүй. QC log-ийг шалгана уу.")
        return {
            "status": "COMPLETED_WITH_WARNING" if skipped or included_incomplete or errors else "COMPLETED",
            "outputs": outputs,
            "skipped": skipped,
            "included_incomplete": included_incomplete,
            "errors": errors,
            "job_count": total,
            "pdf_count": len(outputs),
        }

    def _generate_with_appendices(
        self,
        request: Mapping[str, Any],
        preflight_result: Mapping[str, Any],
        progress: Callable[[int, int, str], None] | None = None,
    ) -> dict[str, Any]:
        """Create one sample-named PDF and append its matching instrument chart."""
        renderer = self._import_module("pdf_renderer", "pdf_renderer.py")
        if not hasattr(renderer, "render_report"):
            raise AppError("pdf_renderer.py дотор render_report(...) функц алга.")
        try:
            from pypdf import PdfReader, PdfWriter
        except ImportError as exc:
            raise AppError("Хавсралт нэгтгэх pypdf сан суусангүй. requirements.txt-ийг суулгана уу.") from exc

        blockers = _result_blockers(preflight_result)
        generation_exception = bool(request.get("allow_partial") or request.get("include_incomplete"))
        if blockers and not generation_exception:
            raise AppError(
                f"Урьдчилсан шалгалтад {len(blockers)} блоклогч илэрсэн. "
                "Эх өгөгдлийг засах, хэсэгчлэн гаргах эсвэл дутуу мэдээлэлтэй гаргах сонголтыг ашиглана уу."
            )

        jobs = [
            job for job in _group_jobs(preflight_result)
            if _job_type(job) in set(request["types"])
        ]
        if not jobs:
            raise AppError("PDF болгох үр дүн олдсонгүй.")

        documents: list[dict[str, Any]] = []
        skipped: list[dict[str, Any]] = []
        included_incomplete: list[dict[str, Any]] = []
        for job in jobs:
            test_type = _job_type(job)
            test_date = _job_date(job)
            for raw_item in job.get("items") or job.get("records") or []:
                item = asdict(raw_item) if is_dataclass(raw_item) else raw_item
                if not isinstance(item, Mapping):
                    continue
                status = _item_status(item)
                identifier = item.get("sample_id") or item.get("lab_id")
                if status in NO_RESULT_STATUSES and not item.get("include_in_pdf", False):
                    if not request.get("include_incomplete"):
                        skipped.append({"test_type": test_type, "test_date": test_date, "status": status, "id": identifier})
                        continue
                    included_incomplete.append({"test_type": test_type, "test_date": test_date, "status": status, "id": identifier})
                if status in BLOCKED_STATUSES:
                    if request.get("include_incomplete"):
                        included_incomplete.append({"test_type": test_type, "test_date": test_date, "status": status, "id": identifier})
                    elif request.get("allow_partial"):
                        skipped.append({"test_type": test_type, "test_date": test_date, "status": status, "id": identifier})
                        continue
                    else:
                        raise AppError(f"{test_type} {test_date}: блоктой мөр PDF-д орох гэж байна.")

                if test_type == "triaxial" and item.get("members"):
                    for member in item.get("members") or []:
                        if not isinstance(member, Mapping):
                            continue
                        code = _triaxial_member_code(member)
                        documents.append({
                            "test_type": test_type,
                            "test_date": test_date,
                            "item": item,
                            "lab_id": _item_lab_id(member) or _item_lab_id(item),
                            "code": code,
                            "record": _renderer_member_record(member, item, request),
                        })
                else:
                    documents.append({
                        "test_type": test_type,
                        "test_date": test_date,
                        "item": item,
                        "lab_id": _item_lab_id(item),
                        "code": "",
                        "record": _renderer_record(item, request),
                    })

        if not documents:
            raise AppError("PDF-д оруулах дээж олдсонгүй.")

        resolver = AppendixResolver(
            str(request.get("chart_root") or ""), str(request.get("drillhole") or ""),
            report_profile=str(request.get("report_profile") or "standard"),
        )
        metadata = {
            **dict(self.config.get("report_metadata") or {}),
            "drillhole_id": request["drillhole"],
            "report_date": request["report_date"],
            "qc": request["qc"],
            "qa": request["qa"],
            "with_signatures": bool(request.get("with_signatures")),
            "signature_dir": str(APP_DIR / "assets"),
            "source_policy": "read_only",
            "overwrite": False,
            "missing_photo_policy": "warning_blank_panel",
            "temperature_strategy": "nearest_sample_inspection_date",
            "triaxial_show_friction_cohesion": False,
            "moisture_sensitivity_rating_max": 21,
            "report_profile": str(request.get("report_profile") or "standard"),
        }
        outputs: list[str] = []
        errors: list[dict[str, Any]] = []
        appendix_log: list[dict[str, Any]] = []
        total = len(documents)
        if progress:
            progress(0, total, f"Нийт {total} дээжийн тусдаа PDF боловсруулна.")

        for index, document in enumerate(documents, start=1):
            test_type = str(document["test_type"])
            test_date = str(document["test_date"])
            lab_id = str(document.get("lab_id") or "sample")
            code = str(document.get("code") or "")
            label = f"{lab_id}{code}"
            if progress:
                progress(index - 1, total, f"{label}: үндсэн хуудас болон хавсралт нэгтгэж байна…")
            output_dir = _type_output_dir(request, test_type, test_date)
            output_dir.mkdir(parents=True, exist_ok=True)
            candidates = resolver.resolve(test_type, lab_id, code)
            appendix_source = candidates[0] if len(candidates) == 1 else None
            stem = appendix_source.stem if appendix_source else _safe_sample_stem(lab_id, test_type, code)
            output_path = _unique_file_path(output_dir, stem, ".pdf")
            try:
                with tempfile.TemporaryDirectory(prefix="lab_appendix_") as temporary:
                    main_pdf = Path(renderer.render_report(
                        test_type,
                        test_date,
                        [document["record"]],
                        Path(temporary),
                        Path(str(request["logo_dir"])),
                        metadata=metadata,
                    ))
                    writer = PdfWriter()
                    main_reader = PdfReader(str(main_pdf))
                    main_pages = len(main_reader.pages)
                    for page in main_reader.pages:
                        writer.add_page(page)
                    attached_pages = 0
                    attachment_error = ""
                    if appendix_source is not None:
                        try:
                            appendix_reader = PdfReader(str(appendix_source))
                            for page in appendix_reader.pages:
                                writer.add_page(page)
                            attached_pages = len(appendix_reader.pages)
                            if hasattr(appendix_reader.stream, "close"):
                                appendix_reader.stream.close()
                        except Exception as exc:
                            attachment_error = str(exc)
                    with output_path.open("wb") as handle:
                        writer.write(handle)
                    if hasattr(main_reader.stream, "close"):
                        main_reader.stream.close()
                verification = PdfReader(str(output_path))
                expected_pages = main_pages + attached_pages
                output_pages = len(verification.pages)
                if hasattr(verification.stream, "close"):
                    verification.stream.close()
                if output_pages != expected_pages:
                    raise AppError(
                        f"{output_path.name}: хуудасны баталгаажуулалт зөрөв "
                        f"({output_pages} != {expected_pages})."
                    )
                status = "ATTACHED" if attached_pages else (
                    "AMBIGUOUS" if len(candidates) > 1 else "MISSING" if test_type in APPENDIX_TEST_TYPES else "NOT_APPLICABLE"
                )
                if attachment_error:
                    status = "UNREADABLE"
                appendix_log.append({
                    "test_type": test_type,
                    "lab_id": lab_id,
                    "code": code,
                    "status": status,
                    "source": str(appendix_source or ""),
                    "candidate_count": len(candidates),
                    "main_pages": main_pages,
                    "appendix_pages": attached_pages,
                    "output_pages": output_pages,
                    "error": attachment_error,
                })
                outputs.append(str(output_path.resolve()))
            except Exception as exc:
                if output_path.exists():
                    try:
                        output_path.unlink()
                    except OSError:
                        pass
                errors.append({
                    "test_type": test_type,
                    "test_date": test_date,
                    "lab_id": lab_id,
                    "code": code,
                    "error": str(exc),
                })
                if not generation_exception:
                    raise
            if progress:
                progress(index, total, f"{label}: дууслаа.")

        if not outputs:
            raise AppError("Нэг ч PDF үүссэнгүй. QC log-ийг шалгана уу.")
        has_appendix_warning = any(row["status"] not in {"ATTACHED", "NOT_APPLICABLE"} for row in appendix_log)
        return {
            "status": "COMPLETED_WITH_WARNING" if skipped or included_incomplete or errors or has_appendix_warning else "COMPLETED",
            "outputs": outputs,
            "skipped": skipped,
            "included_incomplete": included_incomplete,
            "errors": errors,
            "appendices": appendix_log,
            "job_count": len(jobs),
            "pdf_count": len(outputs),
        }


def _format_log_entry(value: Any) -> str:
    if isinstance(value, Mapping):
        level = value.get("level") or value.get("status")
        message = value.get("message") or value.get("text") or value.get("detail")
        if message:
            return f"[{level}] {message}" if level else str(message)
        return json.dumps(_jsonable(value), ensure_ascii=False)
    return str(value)


def preflight_summary_lines(result: Mapping[str, Any]) -> list[str]:
    lines: list[str] = []
    counts = _result_counts(result)
    if counts:
        lines.append("QC тоо: " + ", ".join(f"{key}={value}" for key, value in counts.items()))
    warnings = list(result.get("warnings") or [])
    blockers = _result_blockers(result)
    lines.append(f"Анхааруулга: {len(warnings)} | Блоклогч: {len(blockers)}")
    appendix_counts = _appendix_counts(result)
    if appendix_counts.get("expected", 0) or result.get("appendix_counts") is not None:
        lines.append(
            "Chart PDF-ийн QC: "
            f"хүлээгдсэн={appendix_counts.get('expected', 0)}, "
            f"бүрэн={appendix_counts.get('matched', 0)}, "
            f"дутуу={appendix_counts.get('missing', 0)}, "
            f"давхардсан={appendix_counts.get('ambiguous', 0)}, "
            f"уншигдахгүй={appendix_counts.get('unreadable', 0)}"
        )
        for entry in result.get("appendices") or []:
            if not isinstance(entry, Mapping):
                continue
            status = str(entry.get("status") or "").upper()
            if status == "MATCHED":
                continue
            label = str(entry.get("lab_id") or entry.get("sample_id") or "дээж")
            code = str(entry.get("code") or "")
            expected = str(entry.get("expected_filename") or "")
            reason = str(entry.get("reason") or "").strip()
            if status == "MISSING":
                lines.append(f"[CHART ДУТУУ] {label}{code}: {expected}. {reason}".strip())
            elif status == "AMBIGUOUS":
                lines.append(f"[CHART ДАВХАРДСАН] {label}{code}: {reason}".strip())
            elif status == "UNREADABLE":
                lines.append(f"[CHART УНШИГДАХГҮЙ] {label}{code}: {reason}".strip())
    photo_counts = _photo_counts(result)
    if photo_counts.get("samples", 0):
        lines.append(
            "Зургийн QC: "
            f"дээж={photo_counts.get('samples', 0)}, "
            f"зураг бүрэн={photo_counts.get('complete', 0)}, "
            f"зураг дутуу={photo_counts.get('partial', 0)}, "
            f"зураг байхгүй={photo_counts.get('missing', 0)}; "
            f"slot={photo_counts.get('found_slots', 0)}/{photo_counts.get('expected_slots', 0)}"
        )
        incomplete_photo_rows: list[str] = []
        for item in result.get("items") or []:
            if not isinstance(item, Mapping):
                continue
            audit = item.get("photo_qc") if isinstance(item.get("photo_qc"), Mapping) else _photo_audit_for_item(item)
            if audit.get("status_code") not in {"partial", "missing"}:
                continue
            sample = item.get("lab_id") or item.get("sample_id") or "?"
            missing_text = ", ".join(str(value) for value in audit.get("missing_slots") or []) or "тодорхойгүй"
            incomplete_photo_rows.append(
                f"[ЗУРАГ ДУТУУ] {sample}: {audit.get('status')} "
                f"({audit.get('found_count', 0)}/{audit.get('expected_count', 0)}); дутуу: {missing_text}"
            )
        lines.extend(incomplete_photo_rows[:100])
        if len(incomplete_photo_rows) > 100:
            lines.append(f"… өөр {len(incomplete_photo_rows) - 100} зургийн дутуу мөр QC Excel/JSON-д хадгалагдсан.")

    # Make the automatically selected Sample_Inspection temperature provenance
    # visible without flooding the GUI for a large monthly batch.
    temperature_rows: list[str] = []
    for item in result.get("items") or []:
        if not isinstance(item, Mapping):
            continue
        temp = item.get("temperature")
        if not isinstance(temp, Mapping):
            continue
        value = (
            temp.get("value_c")
            if temp.get("value_c") is not None
            else (temp.get("value") if temp.get("value") is not None else temp.get("temperature"))
        )
        source_date = temp.get("source_date") or temp.get("date")
        sample = item.get("lab_id") or item.get("sample_id") or "?"
        if value not in (None, ""):
            temperature_rows.append(f"Температур: {sample} = {value} °C (эх огноо: {source_date or '?'})")
    lines.extend(temperature_rows[:25])
    if len(temperature_rows) > 25:
        lines.append(f"… өөр {len(temperature_rows) - 25} температурын мөр QC JSON-д хадгалагдсан.")

    raw_logs = result.get("logs") or []
    if isinstance(raw_logs, Mapping):
        log_entries: list[Any] = []
        for category, entries in raw_logs.items():
            if isinstance(entries, Sequence) and not isinstance(entries, (str, bytes)):
                for entry in entries:
                    if isinstance(entry, Mapping):
                        log_entries.append({"category": category, **dict(entry)})
                    else:
                        log_entries.append(f"{category}: {entry}")
            else:
                log_entries.append(f"{category}: {entries}")
    else:
        log_entries = list(raw_logs) if isinstance(raw_logs, Sequence) and not isinstance(raw_logs, (str, bytes)) else [raw_logs]
    for entry in log_entries[-100:]:
        lines.append(_format_log_entry(entry))
    for warning in warnings[:100]:
        lines.append("[АНХААРУУЛГА] " + _format_log_entry(warning))
    for blocker in blockers[:100]:
        lines.append("[БЛОК] " + _format_log_entry(blocker))
    return lines


def configure_app_style(root: Any, ttk: Any) -> None:
    """Apply the shared RegaPro-inspired visual system to both report tabs."""
    style = ttk.Style(root)
    try:
        style.theme_use("clam")
    except Exception:
        # Use the platform theme if ``clam`` is unavailable.
        pass
    canvas = "#F4F7FA"
    navy = "#0D3B55"
    teal = "#0F6B72"
    green = "#4D9C2A"
    pale_teal = "#DDEFF0"
    pale_blue = "#E8F0F7"
    border = "#B8CBD7"
    style.configure("TFrame", background=canvas)
    style.configure("TLabel", background=canvas, foreground=navy)
    style.configure("TLabelframe", background=canvas, bordercolor=border, relief="solid", borderwidth=1)
    style.configure("TLabelframe.Label", background=canvas, foreground=navy, font=("Segoe UI", 10, "bold"))
    style.configure("TCheckbutton", background=canvas, foreground=navy)
    style.map("TCheckbutton", background=[("active", canvas)])
    style.configure("TEntry", fieldbackground="#FFFFFF", foreground="#162A3A")
    style.configure("TCombobox", fieldbackground="#FFFFFF", foreground="#162A3A")
    style.configure("TButton", padding=(10, 5), foreground=navy)
    style.configure("Primary.TButton", padding=(12, 6), background=teal, foreground="#FFFFFF", font=("Segoe UI", 10, "bold"))
    style.map(
        "Primary.TButton",
        background=[("active", "#0A5960"), ("disabled", "#AABAC5")],
        foreground=[("disabled", "#F2F5F7")],
    )
    style.configure("Accent.TButton", padding=(12, 6), background=green, foreground="#FFFFFF", font=("Segoe UI", 10, "bold"))
    style.map(
        "Accent.TButton",
        background=[("active", "#3D7F22"), ("disabled", "#AABAC5")],
        foreground=[("disabled", "#F2F5F7")],
    )
    tab_padding = (18, 8)
    tab_font = ("Segoe UI", 10, "bold")
    style.configure("TNotebook", background=canvas, borderwidth=0)
    # Explicit state mappings keep the selected and unselected tabs exactly the
    # same height. Only their colour changes when the user changes tabs.
    style.configure("TNotebook.Tab", background=pale_blue, foreground=navy, padding=tab_padding, font=tab_font)
    style.map(
        "TNotebook.Tab",
        background=[("selected", green), ("active", pale_teal)],
        foreground=[("selected", "#FFFFFF"), ("active", navy)],
        padding=[("selected", tab_padding), ("!selected", tab_padding)],
        font=[("selected", tab_font), ("!selected", tab_font)],
    )
    style.configure("Header.TFrame", background="#FFFFFF")
    style.configure("Header.Title.TLabel", background="#FFFFFF", foreground=navy, font=("Segoe UI", 18, "bold"))
    style.configure("Header.Subtitle.TLabel", background="#FFFFFF", foreground="#496577", font=("Segoe UI", 10))
    style.configure("Header.Logo.TLabel", background="#FFFFFF")
    style.configure("Header.Version.TLabel", background="#FFFFFF", foreground=green, font=("Segoe UI", 11, "bold"))


def load_regapro_logo(master: Any) -> Any | None:
    """Load a compact, white-margin-trimmed RegaPro logo for the GUI header."""
    source = APP_DIR / "assets" / "image (1).png"
    if not source.is_file():
        return None
    try:
        from PIL import Image, ImageChops, ImageTk

        with Image.open(source) as opened:
            image = opened.convert("RGB")
        background = Image.new("RGB", image.size, "white")
        bbox = ImageChops.difference(image, background).getbbox()
        if bbox:
            left, top, right, bottom = bbox
            # The bottom band is an extended tagline.  The header needs the
            # RegaPro mark and wordmark, not a tiny unreadable full poster.
            bottom = top + max(1, int((bottom - top) * 0.77))
            image = image.crop((left, top, right, bottom))
        # Half the v9 visual size, as requested; trimming still keeps the
        # wordmark clear without occupying report-form space.
        image.thumbnail((92, 46), Image.Resampling.LANCZOS)
        return ImageTk.PhotoImage(image, master=master)
    except Exception:
        return None


def add_branded_header(parent: Any, ttk: Any, title: str, subtitle: str, logo: Any | None) -> Any:
    """Create a title band used consistently on both report tabs."""
    header = ttk.Frame(parent, style="Header.TFrame", padding=(14, 10))
    header.columnconfigure(0, weight=1)
    ttk.Label(header, text=title, style="Header.Title.TLabel").grid(row=0, column=0, sticky="w")
    ttk.Label(header, text=subtitle, style="Header.Subtitle.TLabel", wraplength=930).grid(
        row=1, column=0, sticky="w", pady=(3, 0)
    )
    ttk.Label(header, text=APP_VERSION, style="Header.Version.TLabel").grid(
        row=0, column=1, sticky="e", padx=(12, 0)
    )
    if logo is not None:
        logo_label = ttk.Label(header, image=logo, style="Header.Logo.TLabel")
        logo_label.image = logo
        logo_label.grid(row=0, column=2, rowspan=2, sticky="e", padx=(18, 2))
    return header


class SixReportGUI:
    def __init__(self, config: Mapping[str, Any]):
        try:
            import tkinter as tk
            from tkinter import filedialog, messagebox, ttk
        except ImportError as exc:
            raise AppError("Windows GUI модуль (tkinter) суусангүй.") from exc

        self.tk = tk
        self.ttk = ttk
        self.filedialog = filedialog
        self.messagebox = messagebox
        self.config = dict(config)
        self.adapter = EngineRendererAdapter(self.config)
        self.preflight_result: dict[str, Any] | None = None
        self.preflight_by_hole: dict[str, dict[str, Any]] = {}
        self.preflight_signature: str | None = None
        self.last_preflight_requests: list[dict[str, Any]] = []
        self.busy = False

        self.root = tk.Tk()
        self.root.title(f"RegaPro • LAB PDF тайлан {APP_VERSION}")
        self.root.geometry("1280x900")
        self.root.minsize(1080, 760)
        self.root.configure(background="#F4F7FA")
        configure_app_style(self.root, ttk)
        self.root.option_add("*Font", ("Segoe UI", 10))
        self.regapro_logo = load_regapro_logo(self.root)
        # Keep a root reference as the internal-control tab shares this image.
        self.root._regapro_logo = self.regapro_logo
        self._build_variables()
        self._build_ui()
        self._set_scope_state()

    def _default(self, section: str, key: str, fallback: Any = "") -> Any:
        value = self.config.get(section)
        if isinstance(value, Mapping):
            return value.get(key, fallback)
        return fallback

    def _build_variables(self) -> None:
        tk = self.tk
        defaults = self.config.get("defaults") or {}
        paths = self.config.get("paths") or {}
        today = date.today().isoformat()
        default_date = str(defaults.get("date") or today)
        self.type_vars = {key: tk.BooleanVar(value=True) for key in REPORT_TYPES}
        self.drillhole_var = tk.StringVar(value=str(defaults.get("drillhole") or "WTSBH_25171"))
        self.hole_count_var = tk.StringVar(value="Тохиргоонд: 0 цооног")
        self.drillhole_inventory: dict[str, int] = {}
        self.scope_mode_var = tk.StringVar(value=str(defaults.get("scope_mode") or "date"))
        self.duplicate_mode_var = tk.StringVar(value="all")
        self.date_var = tk.StringVar(value=default_date)
        self.month_var = tk.StringVar(value=str(defaults.get("month") or default_date[:7]))
        self.report_date_var = tk.StringVar(value=str(defaults.get("report_date") or today))
        self.data_root_var = tk.StringVar(value=str(paths.get("data_root") or ""))
        self.photo_root_var = tk.StringVar(value=str(paths.get("photo_root") or ""))
        self.output_root_var = tk.StringVar(value=str(paths.get("output_root") or ""))
        self.logo_root_var = tk.StringVar(value=str(paths.get("logo_root") or ""))
        self.qc_var = tk.StringVar(value=str(defaults.get("qc") or "Baljinnyam.G"))
        self.qa_var = tk.StringVar(value=str(defaults.get("qa") or "Jamsran.G"))
        self.allow_partial_var = tk.BooleanVar(value=False)
        self.include_incomplete_var = tk.BooleanVar(value=False)
        self.signature_mode_var = tk.StringVar(value="unsigned")
        self.status_var = tk.StringVar(value="Эхлээд тайлангийн төрөл, хугацаагаа сонгоод QC шалгалт хийнэ үү.")
        self.progress_var = tk.DoubleVar(value=0)

    def _build_ui(self) -> None:
        tk, ttk = self.tk, self.ttk
        notebook = ttk.Notebook(self.root)
        notebook.pack(fill="both", expand=True)
        standard_tab = ttk.Frame(notebook)
        appendix_tab = ttk.Frame(notebook)
        internal_tab = ttk.Frame(notebook)
        other_tab = ttk.Frame(notebook)
        notebook.add(standard_tab, text="Үндсэн report")
        notebook.add(appendix_tab, text="Үндсэн report + хавсралт")
        notebook.add(internal_tab, text="Дотоод хяналт Report")
        notebook.add(other_tab, text="Бусад")

        # The sash lets the user give the QC/audit panel as much vertical room
        # as needed without hiding the report-selection controls.
        self.standard_split = ttk.PanedWindow(standard_tab, orient="vertical")
        self.standard_split.pack(fill="both", expand=True)
        outer = ttk.Frame(self.standard_split, padding=16)
        lower = ttk.Frame(self.standard_split, padding=(16, 0, 16, 16))
        self.standard_split.add(outer)
        self.standard_split.add(lower)
        outer.columnconfigure(0, weight=1)
        lower.columnconfigure(0, weight=1)
        lower.rowconfigure(0, weight=1)

        add_branded_header(
            outer,
            ttk,
            "6 төрлийн лабораторийн PDF тайлан",
            "Excel болон зургийн эх файлыг өөрчлөхгүй. Зураг дутуу бол хоосон талбар, анхааруулгатай PDF гарна.",
            self.regapro_logo,
        ).grid(row=0, column=0, sticky="ew", pady=(0, 10))

        type_frame = ttk.LabelFrame(outer, text="1. Тайлангийн төрөл", padding=10)
        type_frame.grid(row=1, column=0, sticky="ew")
        for col in range(2):
            type_frame.columnconfigure(col, weight=1)
        for index, (key, info) in enumerate(REPORT_TYPES.items()):
            ttk.Checkbutton(
                type_frame,
                text=f'{info["mn"]} ({info["en"]})',
                variable=self.type_vars[key],
                command=self._invalidate_preflight,
            ).grid(
                row=index // 2, column=index % 2, sticky="w", padx=(0, 12), pady=3
            )
        ttk.Button(type_frame, text="Бүгдийг сонгох", command=lambda: self._set_all_types(True)).grid(
            row=3, column=0, sticky="w", pady=(8, 0)
        )
        ttk.Button(type_frame, text="Сонголт арилгах", command=lambda: self._set_all_types(False)).grid(
            row=3, column=1, sticky="w", pady=(8, 0)
        )

        selection = ttk.LabelFrame(outer, text="2. Цооног ба хугацаа", padding=10)
        selection.grid(row=2, column=0, sticky="ew", pady=(10, 0))
        selection.columnconfigure(1, weight=1)
        selection.columnconfigure(5, weight=1)
        ttk.Label(selection, text="Цооногийн сонголт").grid(row=0, column=0, sticky="nw")
        known = list((self.config.get("known_drillholes") or ["WTSBH_25171", "WTSBH_25215", "WTSBH_25241"]))
        hole_picker = ttk.Frame(selection)
        hole_picker.grid(row=0, column=1, columnspan=5, sticky="ew", padx=(8, 0))
        hole_picker.columnconfigure(0, weight=1)
        self.drillhole_listbox = tk.Listbox(
            hole_picker,
            selectmode=tk.EXTENDED,
            height=4,
            exportselection=False,
            activestyle="none",
            background="#FFFFFF",
            foreground="#16384B",
            selectbackground="#0F6B72",
            selectforeground="#FFFFFF",
            highlightthickness=1,
            highlightbackground="#B8CBD7",
            relief="flat",
        )
        hole_scroll = ttk.Scrollbar(hole_picker, orient="vertical", command=self.drillhole_listbox.yview)
        self.drillhole_listbox.configure(yscrollcommand=hole_scroll.set)
        self.drillhole_listbox.grid(row=0, column=0, rowspan=2, sticky="ew")
        hole_scroll.grid(row=0, column=1, rowspan=2, sticky="ns")
        controls = ttk.Frame(hole_picker)
        controls.grid(row=0, column=2, rowspan=2, sticky="ns", padx=(10, 0))
        self.count_holes_button = ttk.Button(controls, text="Цооног тоолох", style="Primary.TButton", command=self._start_discover_drillholes)
        self.count_holes_button.grid(row=0, column=0, sticky="ew")
        ttk.Label(controls, textvariable=self.hole_count_var, foreground="#496577").grid(row=1, column=0, sticky="w", pady=(6, 0))
        ttk.Label(controls, text="Олон сонголт: Ctrl / Shift + click", foreground="#496577").grid(row=2, column=0, sticky="w", pady=(2, 0))
        self.drillhole_listbox.bind("<<ListboxSelect>>", lambda _event: self._invalidate_preflight())
        self._set_drillhole_choices(known, selected=[self.drillhole_var.get()])
        self.hole_count_var.set(f"Тохиргоонд: {len(known)} цооног")

        ttk.Radiobutton(
            selection, text="Нэг өдөр", value="date", variable=self.scope_mode_var, command=self._set_scope_state
        ).grid(row=1, column=0, sticky="w", pady=(10, 0))
        self.date_entry = ttk.Entry(selection, textvariable=self.date_var, width=14)
        self.date_entry.grid(row=1, column=1, sticky="w", padx=(6, 18), pady=(10, 0))
        ttk.Radiobutton(
            selection, text="Бүтэн сар", value="month", variable=self.scope_mode_var, command=self._set_scope_state
        ).grid(row=1, column=2, sticky="w", pady=(10, 0))
        self.month_entry = ttk.Entry(selection, textvariable=self.month_var, width=12)
        self.month_entry.grid(row=1, column=3, sticky="w", padx=(6, 18), pady=(10, 0))
        ttk.Radiobutton(
            selection, text="Цооногоор (бүх огноо)", value="drillhole", variable=self.scope_mode_var,
            command=self._set_scope_state,
        ).grid(row=1, column=4, columnspan=2, sticky="w", pady=(10, 0))
        ttk.Label(selection, text="Тайлан бэлтгэсэн огноо").grid(row=2, column=0, sticky="w", pady=(8, 0))
        ttk.Entry(selection, textvariable=self.report_date_var, width=14).grid(
            row=2, column=1, sticky="w", padx=(6, 18), pady=(8, 0)
        )

        ttk.Label(selection, text="QC").grid(row=2, column=2, sticky="w", pady=(8, 0))
        ttk.Entry(selection, textvariable=self.qc_var, width=20).grid(
            row=2, column=3, sticky="ew", padx=(6, 18), pady=(8, 0)
        )
        ttk.Label(selection, text="QA").grid(row=2, column=4, sticky="e", pady=(8, 0))
        ttk.Entry(selection, textvariable=self.qa_var, width=20).grid(
            row=2, column=5, sticky="ew", padx=(6, 0), pady=(8, 0)
        )
        ttk.Label(selection, text="Дубликат дээж").grid(row=3, column=0, sticky="w", pady=(8, 0))
        for label, value, column, span in (
            ("Бүгд", "all", 1, 1),
            ("Дубликатыг хасах", "exclude", 2, 2),
            ("Зөвхөн дубликат", "only", 4, 2),
        ):
            ttk.Radiobutton(
                selection, text=label, value=value, variable=self.duplicate_mode_var,
                command=self._invalidate_preflight,
            ).grid(row=3, column=column, columnspan=span, sticky="w", pady=(8, 0))

        paths = ttk.LabelFrame(outer, text="3. Эх үүсвэр ба гарах хавтас", padding=10)
        paths.grid(row=3, column=0, sticky="ew", pady=(10, 0))
        paths.columnconfigure(1, weight=1)
        path_rows = [
            ("Excel өгөгдөл", self.data_root_var, True),
            ("Дээжийн зургууд", self.photo_root_var, True),
            ("Тод логонууд", self.logo_root_var, True),
            ("PDF гарах үндсэн хавтас", self.output_root_var, False),
        ]
        for row, (label, variable, must_exist) in enumerate(path_rows):
            ttk.Label(paths, text=label, width=25).grid(row=row, column=0, sticky="w", pady=2)
            ttk.Entry(paths, textvariable=variable).grid(row=row, column=1, sticky="ew", padx=8, pady=2)
            ttk.Button(
                paths,
                text="Сонгох…",
                command=lambda v=variable, m=must_exist: self._browse_directory(v, m),
            ).grid(row=row, column=2, sticky="e", pady=2)

        log_frame = ttk.LabelFrame(lower, text="Шалгалт ба явцын мэдээлэл — заагийг чирж өндрийг тохируулна", padding=8)
        log_frame.grid(row=0, column=0, sticky="nsew")
        log_frame.columnconfigure(0, weight=1)
        log_frame.rowconfigure(0, weight=1)
        self.log_text = tk.Text(
            log_frame, height=12, wrap="word", state="disabled", font=("Consolas", 9),
            background="#FFFFFF", foreground="#1F3442", insertbackground="#1F3442", relief="flat",
        )
        scrollbar = ttk.Scrollbar(log_frame, orient="vertical", command=self.log_text.yview)
        self.log_text.configure(yscrollcommand=scrollbar.set)
        self.log_text.grid(row=0, column=0, sticky="nsew")
        scrollbar.grid(row=0, column=1, sticky="ns")

        actions = ttk.Frame(lower)
        actions.grid(row=1, column=0, sticky="ew", pady=(10, 0))
        actions.columnconfigure(4, weight=1)
        self.preflight_button = ttk.Button(actions, text="1. Эхлээд QC шалгах", style="Primary.TButton", command=self._start_preflight)
        self.preflight_button.grid(row=0, column=0, padx=(0, 8))
        self.generate_button = ttk.Button(actions, text="2. PDF үүсгэх", style="Accent.TButton", command=self._start_generate, state="disabled")
        self.generate_button.grid(row=0, column=1, padx=(0, 12))
        self.qc_export_button = ttk.Button(
            actions,
            text="QC мэдээллийг Excel-д гаргах",
            command=self._export_qc_excel,
            state="disabled",
        )
        self.qc_export_button.grid(row=0, column=2, padx=(0, 12))
        ttk.Checkbutton(
            actions,
            text="Өгөгдлийн блоктой мөрийг алгасаад зөв мөрүүдийг хэсэгчлэн гаргах",
            variable=self.allow_partial_var,
            command=lambda: self._set_generation_policy("skip"),
        ).grid(row=0, column=3, sticky="w")
        ttk.Checkbutton(
            actions,
            text="Блоктой буюу дутуу мэдээлэлтэй гаргах",
            variable=self.include_incomplete_var,
            command=lambda: self._set_generation_policy("include"),
        ).grid(row=0, column=4, sticky="w", padx=(16, 0))
        ttk.Label(actions, text="PDF-ийн гарын үсэг:").grid(row=1, column=0, sticky="w", pady=(9, 0))
        ttk.Radiobutton(actions, text="Гарын үсэггүй", variable=self.signature_mode_var,
                        value="unsigned", command=self._refresh_generate_state).grid(row=1, column=1, sticky="w", pady=(9, 0))
        ttk.Radiobutton(actions, text="Гарын үсэгтэй", variable=self.signature_mode_var,
                        value="signed", command=self._refresh_generate_state).grid(row=1, column=2, sticky="w", pady=(9, 0))
        self.progress = ttk.Progressbar(actions, variable=self.progress_var, maximum=100)
        self.progress.grid(row=2, column=0, columnspan=5, sticky="ew", pady=(9, 2))
        ttk.Label(actions, textvariable=self.status_var).grid(row=3, column=0, columnspan=5, sticky="w")

        self.internal_control_tab = InternalControlTab(
            internal_tab,
            config=self.config,
            adapter=self.adapter,
            root=self.root,
            filedialog=self.filedialog,
            messagebox=self.messagebox,
        )
        self.other_report_tab = OtherReportTab(
            other_tab,
            config=self.config,
            adapter=self.adapter,
            root=self.root,
            filedialog=self.filedialog,
            messagebox=self.messagebox,
        )
        self.appendix_report_tab = AppendixReportTab(
            appendix_tab,
            config=self.config,
            adapter=self.adapter,
            root=self.root,
            filedialog=self.filedialog,
            messagebox=self.messagebox,
        )

    def _set_all_types(self, selected: bool) -> None:
        for variable in self.type_vars.values():
            variable.set(selected)
        self._invalidate_preflight()

    def _set_scope_state(self) -> None:
        date_state = "normal" if self.scope_mode_var.get() == "date" else "disabled"
        month_state = "normal" if self.scope_mode_var.get() == "month" else "disabled"
        self.date_entry.configure(state=date_state)
        self.month_entry.configure(state=month_state)
        self._invalidate_preflight()

    def _browse_directory(self, variable: Any, must_exist: bool) -> None:
        initial = variable.get()
        if not Path(initial).is_dir():
            initial = str(APP_DIR)
        selected = self.filedialog.askdirectory(initialdir=initial, mustexist=must_exist)
        if selected:
            variable.set(selected)
            self._invalidate_preflight()

    def _set_drillhole_choices(self, holes: Sequence[str], selected: Sequence[str] | None = None) -> None:
        """Refresh the multi-select list while retaining valid selections."""
        selected_upper = {str(value).strip().upper() for value in (selected or []) if str(value).strip()}
        values = sorted({str(value).strip().upper() for value in holes if str(value).strip()})
        self.drillhole_listbox.delete(0, self.tk.END)
        for index, hole in enumerate(values):
            self.drillhole_listbox.insert(self.tk.END, hole)
            if hole in selected_upper:
                self.drillhole_listbox.selection_set(index)
        if values and not self.drillhole_listbox.curselection():
            self.drillhole_listbox.selection_set(0)
        if self.drillhole_listbox.curselection():
            self.drillhole_var.set(str(self.drillhole_listbox.get(self.drillhole_listbox.curselection()[0])))

    def _selected_drillholes(self) -> list[str]:
        selection = [str(self.drillhole_listbox.get(index)).strip().upper() for index in self.drillhole_listbox.curselection()]
        selected = [value for value in selection if value]
        if not selected:
            raise AppError("Дор хаяж нэг цооног сонгоно уу.")
        return selected

    def _start_discover_drillholes(self) -> None:
        if self.busy:
            return
        data_root = self.data_root_var.get()
        self.count_holes_button.configure(state="disabled")
        self.status_var.set("Excel-ээс цооногуудыг тоолж байна…")
        self._append_log("Цооног тоолол эхэллээ. Эх Excel файлууд зөвхөн уншигдана.")

        def worker() -> None:
            try:
                inventory = self.adapter.discover_drillholes(data_root)
                self.root.after(0, lambda: self._finish_discover_drillholes(inventory))
            except Exception as exc:
                details = traceback.format_exc()
                self.root.after(0, lambda exc=exc, details=details: self._handle_discover_error(exc, details))

        threading.Thread(target=worker, daemon=True).start()

    def _finish_discover_drillholes(self, inventory: Mapping[str, Any]) -> None:
        previous: list[str] = []
        try:
            previous = self._selected_drillholes()
        except AppError:
            pass
        holes = [str(value) for value in inventory.get("holes") or []]
        self.drillhole_inventory = {str(key): int(value) for key, value in dict(inventory.get("counts") or {}).items()}
        self._set_drillhole_choices(holes, selected=previous)
        self.hole_count_var.set(f"Илэрсэн: {len(holes)} цооног")
        for warning in inventory.get("warnings") or []:
            self._append_log("[АНХААРУУЛГА] " + str(warning))
        if holes:
            self._append_log("Илэрсэн цооногууд: " + ", ".join(holes))
            self.status_var.set(f"Excel-ээс {len(holes)} цооног илрүүллээ. Нэг эсвэл хэд хэдийг сонгоно уу.")
        else:
            self._append_log("[АНХААРУУЛГА] Цооногийн ID олдсонгүй.")
            self.status_var.set("Цооногийн ID олдсонгүй. Excel өгөгдлийн хавтсыг шалгана уу.")
        self.count_holes_button.configure(state="normal")
        self._invalidate_preflight()

    def _handle_discover_error(self, exc: Exception, details: str) -> None:
        self.count_holes_button.configure(state="normal")
        self._append_log(f"АЛДАА: Цооног тоолж чадсангүй — {exc}")
        self.status_var.set("Цооног тоолол зогслоо. Excel өгөгдлийн хавтсыг шалгана уу.")
        technical_dir = APP_DIR / "logs"
        technical_dir.mkdir(exist_ok=True)
        technical = _unique_log_path(technical_dir, "drillhole_discovery_error_" + datetime.now().strftime("%Y%m%d_%H%M%S"))
        technical.write_text(details, encoding="utf-8")
        self._append_log(f"Техникийн дэлгэрэнгүй: {technical}")
        self.messagebox.showerror("Цооног тоолол", str(exc))

    def _selected_requests(self) -> list[dict[str, Any]]:
        selected = [key for key, variable in self.type_vars.items() if variable.get()]
        if not selected:
            raise AppError("Дор хаяж нэг тайлангийн төрөл сонгоно уу.")
        drillholes = self._selected_drillholes()
        scope_mode = self.scope_mode_var.get()
        scope_value = self.date_var.get() if scope_mode == "date" else self.month_var.get() if scope_mode == "month" else ""
        multi_hole_mode = len(drillholes) > 1
        output_root = multi_hole_output_root(self.output_root_var.get(), drillholes)
        requests: list[dict[str, Any]] = []
        for drillhole in drillholes:
            request = build_request(
                report_types=selected,
                drillhole=drillhole,
                scope_mode=scope_mode,
                scope_value=scope_value,
                data_root=self.data_root_var.get(),
                photo_root=self.photo_root_var.get(),
                output_root=str(output_root),
                logo_root=self.logo_root_var.get(),
                report_date=self.report_date_var.get(),
                qc=self.qc_var.get(),
                qa=self.qa_var.get(),
                allow_partial=self.allow_partial_var.get(),
                include_incomplete=self.include_incomplete_var.get(),
                with_signatures=self.signature_mode_var.get() == "signed",
                duplicate_mode=self.duplicate_mode_var.get(),
            )
            request["multi_drillhole_mode"] = multi_hole_mode
            request["selected_drillholes"] = list(drillholes)
            requests.append(request)
        return requests

    @staticmethod
    def _signature_without_generation_policy(requests: Sequence[Mapping[str, Any]]) -> str:
        checked: list[dict[str, Any]] = []
        for request in requests:
            copied = dict(request)
            copied["allow_partial"] = False
            copied["include_incomplete"] = False
            copied["with_signatures"] = False
            checked.append(copied)
        return requests_signature(checked)

    def _invalidate_preflight(self) -> None:
        self.preflight_result = None
        self.preflight_by_hole = {}
        self.preflight_signature = None
        self.last_preflight_requests = []
        if hasattr(self, "generate_button"):
            self.generate_button.configure(state="disabled")
        if hasattr(self, "qc_export_button"):
            self.qc_export_button.configure(state="disabled")

    def _set_generation_policy(self, choice: str) -> None:
        """The two post-QC policies are alternatives, not cumulative actions."""
        if choice == "skip" and self.allow_partial_var.get():
            self.include_incomplete_var.set(False)
        elif choice == "include" and self.include_incomplete_var.get():
            self.allow_partial_var.set(False)
        self._refresh_generate_state()

    def _refresh_generate_state(self) -> None:
        if not self.preflight_result or self.busy:
            self.generate_button.configure(state="disabled")
            return
        try:
            current = self._selected_requests()
        except AppError as exc:
            self.generate_button.configure(state="disabled")
            self.status_var.set(str(exc))
            return
        # Generation policies can be toggled after QC without rereading Excel.
        same = self._signature_without_generation_policy(current) == self.preflight_signature
        blockers = _result_blockers(self.preflight_result)
        allowed = same and (not blockers or self.allow_partial_var.get() or self.include_incomplete_var.get())
        self.generate_button.configure(state="normal" if allowed else "disabled")

    def _append_log(self, message: str) -> None:
        timestamp = datetime.now().strftime("%H:%M:%S")
        self.log_text.configure(state="normal")
        self.log_text.insert("end", f"[{timestamp}] {message}\n")
        self.log_text.see("end")
        self.log_text.configure(state="disabled")

    def _set_busy(self, busy: bool, status: str = "") -> None:
        self.busy = busy
        self.preflight_button.configure(state="disabled" if busy else "normal")
        if hasattr(self, "count_holes_button"):
            self.count_holes_button.configure(state="disabled" if busy else "normal")
        if busy:
            self.generate_button.configure(state="disabled")
            if hasattr(self, "qc_export_button"):
                self.qc_export_button.configure(state="disabled")
        else:
            self._refresh_generate_state()
            if hasattr(self, "qc_export_button"):
                self.qc_export_button.configure(
                    state="normal" if self.preflight_by_hole and self.last_preflight_requests else "disabled"
                )
        if status:
            self.status_var.set(status)

    def _start_preflight(self) -> None:
        try:
            requests = self._selected_requests()
        except AppError as exc:
            self.messagebox.showerror("Оролт дутуу", str(exc))
            return
        self._set_busy(True, f"{len(requests)} цооногийн Excel, зураг, QC болон температурыг шалгаж байна…")
        self.progress.configure(mode="indeterminate")
        self.progress.start(12)
        self._append_log(f"Урьдчилсан QC шалгалт эхэллээ: {', '.join(request['drillhole'] for request in requests)}. Эх файлууд зөвхөн уншигдана.")

        def worker() -> None:
            try:
                results_by_hole: dict[str, dict[str, Any]] = {}
                audits: dict[str, Path] = {}
                for request in requests:
                    hole = str(request["drillhole"])
                    result = self.adapter.preflight(request)
                    results_by_hole[hole] = result
                    audits[hole] = write_audit_log("preflight", request, result)
                self.root.after(0, lambda: self._finish_preflight(requests, results_by_hole, audits))
            except Exception as exc:
                details = traceback.format_exc()
                self.root.after(0, lambda exc=exc, details=details: self._handle_error(exc, details))

        threading.Thread(target=worker, daemon=True).start()

    def _finish_preflight(
        self,
        requests: Sequence[Mapping[str, Any]],
        results_by_hole: Mapping[str, Mapping[str, Any]],
        audits: Mapping[str, Path],
    ) -> None:
        self.progress.stop()
        self.progress.configure(mode="determinate")
        self.progress_var.set(100)
        self.preflight_by_hole = {hole: dict(result) for hole, result in results_by_hole.items()}
        self.preflight_result = aggregate_preflight_results(self.preflight_by_hole)
        self.preflight_signature = self._signature_without_generation_policy(requests)
        self.last_preflight_requests = [dict(request) for request in requests]
        for request in requests:
            hole = str(request["drillhole"])
            self._append_log(f"— {hole} QC —")
            for line in preflight_summary_lines(self.preflight_by_hole[hole]):
                self._append_log(line)
            self._append_log(f"{hole} QC дэлгэрэнгүй log: {audits[hole]}")
        blockers = _result_blockers(self.preflight_result)
        photo_counts = _photo_counts(self.preflight_result)
        photo_suffix = (
            f" Зураг бүрэн {photo_counts.get('complete', 0)}, "
            f"дутуу/байхгүй {photo_counts.get('partial', 0) + photo_counts.get('missing', 0)}."
        )
        chart_counts = _appendix_counts(self.preflight_result)
        chart_suffix = ""
        if chart_counts.get("expected", 0):
            chart_suffix = (
                f" Chart бүрэн {chart_counts.get('matched', 0)}, "
                f"дутуу/давхардсан/уншигдахгүй "
                f"{chart_counts.get('missing', 0) + chart_counts.get('ambiguous', 0) + chart_counts.get('unreadable', 0)}."
            )
        if blockers:
            self.status_var.set(
                f"QC дууслаа: {len(blockers)} блоклогч.{photo_suffix}{chart_suffix} "
                "Эх өгөгдлийг засах эсвэл хэсэгчлэн гаргах сонголтыг ашиглана уу."
            )
        else:
            self.status_var.set("QC дууслаа. PDF үүсгэхэд бэлэн." + photo_suffix + chart_suffix)
        self._set_busy(False)

    def _export_qc_excel(self) -> None:
        if not self.preflight_by_hole or not self.last_preflight_requests:
            self.messagebox.showwarning("QC шаардлагатай", "Эхлээд урьдчилсан QC шалгалт хийнэ үү.")
            return
        try:
            path = export_preflight_excel(self.last_preflight_requests, self.preflight_by_hole)
        except AppError as exc:
            self.messagebox.showerror("QC Excel", str(exc))
            return
        self._append_log(f"QC Excel export: {path}")
        self.status_var.set("QC-ийн Excel мэдээлэл амжилттай гарлаа.")
        self.messagebox.showinfo("QC Excel бэлэн", f"QC мэдээлэл Excel файл боллоо.\n\n{path}")

    def _start_generate(self) -> None:
        if not self.preflight_result or not self.preflight_signature:
            self.messagebox.showwarning("QC шаардлагатай", "Эхлээд урьдчилсан QC шалгалт хийнэ үү.")
            return
        try:
            requests = self._selected_requests()
        except AppError as exc:
            self.messagebox.showerror("Оролт дутуу", str(exc))
            return
        if self._signature_without_generation_policy(requests) != self.preflight_signature:
            self.messagebox.showwarning("QC дахин хийнэ үү", "Сонголт өөрчлөгдсөн байна. Эхлээд QC-г дахин ажиллуулна уу.")
            self.generate_button.configure(state="disabled")
            return
        missing = [str(request["drillhole"]) for request in requests if str(request["drillhole"]) not in self.preflight_by_hole]
        if missing:
            self.messagebox.showwarning("QC дахин хийнэ үү", "Дараах цооногийн QC үр дүн алга: " + ", ".join(missing))
            self.generate_button.configure(state="disabled")
            return
        self._set_busy(True, f"{len(requests)} цооногийн PDF файлуудыг үүсгэж байна…")
        self.progress.configure(mode="determinate")
        self.progress_var.set(0)
        self._append_log("PDF үүсгэлт эхэллээ. Одоо байгаа PDF дээр дарж хадгалахгүй.")

        def worker() -> None:
            try:
                combined: dict[str, Any] = {"outputs": [], "skipped": [], "included_incomplete": [], "errors": [], "pdf_count": 0}
                audits: dict[str, Path] = {}
                request_total = len(requests)
                for request_index, request in enumerate(requests):
                    hole = str(request["drillhole"])

                    def progress(done: int, total: int, message: str, *, _index: int = request_index, _hole: str = hole) -> None:
                        portion = (done / total) if total else 0
                        percent = ((_index + portion) / request_total) * 100
                        self.root.after(0, lambda: self._update_progress(percent, f"{_hole}: {message}"))

                    result = self.adapter.generate(request, self.preflight_by_hole[hole], progress=progress)
                    audits[hole] = write_audit_log("generate", request, result, result.get("outputs") or [])
                    for key in ("outputs", "skipped", "included_incomplete", "errors"):
                        combined[key].extend(list(result.get(key) or []))
                combined["pdf_count"] = len(combined["outputs"])
                self.root.after(0, lambda: self._finish_generate(combined, audits))
            except Exception as exc:
                details = traceback.format_exc()
                self.root.after(0, lambda exc=exc, details=details: self._handle_error(exc, details))

        threading.Thread(target=worker, daemon=True).start()

    def _update_progress(self, percent: float, message: str) -> None:
        self.progress_var.set(percent)
        self.status_var.set(message)
        self._append_log(message)

    def _finish_generate(self, result: Mapping[str, Any], audits: Mapping[str, Path]) -> None:
        self.progress_var.set(100)
        outputs = list(result.get("outputs") or [])
        skipped = list(result.get("skipped") or [])
        included_incomplete = list(result.get("included_incomplete") or [])
        errors = list(result.get("errors") or [])
        appendix_rows = list(result.get("appendices") or [])
        for path in outputs:
            self._append_log(f"PDF: {path}")
        if appendix_rows:
            appendix_counts = Counter(str(row.get("status") or "UNKNOWN") for row in appendix_rows if isinstance(row, Mapping))
            self._append_log(
                "Хавсралтын нэгтгэл: "
                + ", ".join(f"{status}={count}" for status, count in sorted(appendix_counts.items()))
            )
        if skipped:
            self._append_log(f"Алгассан мөр/багц: {len(skipped)} (дэлгэрэнгүй нь JSON log-д).")
        if included_incomplete:
            self._append_log(f"Блоктой/дутуу мэдээлэлтэйгээр PDF-д оруулсан мөр: {len(included_incomplete)} (QC JSON-д бүртгэгдсэн).")
        if errors:
            self._append_log(f"Алдаатай багц: {len(errors)} (дэлгэрэнгүй нь JSON log-д).")
        for hole, audit in audits.items():
            self._append_log(f"{hole} үүсгэлтийн audit log: {audit}")
        self.status_var.set(f"Дууслаа: {len(outputs)} PDF үүссэн.")
        self._set_busy(False)
        output_folders = {str(Path(path).parent) for path in outputs}
        location = next(iter(output_folders)) if len(output_folders) == 1 else "Сонгосон цооног бүрийн тус тусын PDF хавтас"
        self.messagebox.showinfo("PDF бэлэн", f"{len(outputs)} PDF амжилттай үүслээ.\n\n{location}")

    def _handle_error(self, exc: Exception, details: str) -> None:
        self.progress.stop()
        self.progress.configure(mode="determinate")
        self.progress_var.set(0)
        self._append_log(f"АЛДАА: {exc}")
        technical_dir = APP_DIR / "logs"
        technical_dir.mkdir(exist_ok=True)
        technical = _unique_log_path(technical_dir, "error_" + datetime.now().strftime("%Y%m%d_%H%M%S"))
        technical.write_text(details, encoding="utf-8")
        self._append_log(f"Техникийн дэлгэрэнгүй: {technical}")
        self.status_var.set("Ажиллагаа зогслоо. Доорх алдааны мэдээллийг шалгана уу.")
        self._set_busy(False)
        self.messagebox.showerror("Алдаа", str(exc))

    def run(self) -> None:
        self.root.mainloop()


class InternalControlTab:
    """Dedicated GUI tab for the laboratory's internal-control batches."""

    INTERNAL_TYPES = INTERNAL_CONTROL_TYPES

    def __init__(
        self,
        parent: Any,
        *,
        config: Mapping[str, Any],
        adapter: EngineRendererAdapter,
        root: Any,
        filedialog: Any,
        messagebox: Any,
    ) -> None:
        import tkinter as tk
        from tkinter import ttk

        self.tk = tk
        self.ttk = ttk
        self.root = root
        self.filedialog = filedialog
        self.messagebox = messagebox
        self.config = dict(config)
        self.adapter = adapter
        self.preflight_result: dict[str, Any] | None = None
        self.preflight_signature: str | None = None
        self.last_preflight_request: dict[str, Any] | None = None
        self.busy = False

        profile = self.config.get("internal_control") or {}
        paths = self.config.get("paths") or {}
        defaults = self.config.get("defaults") or {}
        self.type_vars = {key: tk.BooleanVar(value=True) for key in self.INTERNAL_TYPES}
        initial_batch = normalise_internal_batch_code(str(profile.get("batch_code") or "26_07"))
        self.batch_var = tk.StringVar(value=initial_batch)
        self.month_var = tk.StringVar(value=internal_batch_month(initial_batch))
        self.report_date_var = tk.StringVar(
            value=str(profile.get("report_date") or defaults.get("report_date") or date.today().isoformat())
        )
        self.data_root_var = tk.StringVar(value=str(paths.get("data_root") or ""))
        initial_photo, initial_output = internal_control_paths(self.config, initial_batch)
        self.photo_root_var = tk.StringVar(value=initial_photo)
        self.chart_root_var = tk.StringVar(value=str(profile.get("chart_root_base") or paths.get("chart_root") or ""))
        self.output_root_var = tk.StringVar(value=initial_output)
        self.logo_root_var = tk.StringVar(value=str(paths.get("logo_root") or ""))
        self.report_mode_var = tk.StringVar(value="batch")
        self.qc_var = tk.StringVar(value=str(defaults.get("qc") or "Baljinnyam.G"))
        self.qa_var = tk.StringVar(value=str(defaults.get("qa") or "Jamsran.G"))
        self.allow_partial_var = tk.BooleanVar(value=False)
        self.include_incomplete_var = tk.BooleanVar(value=False)
        self.signature_mode_var = tk.StringVar(value="unsigned")
        self.status_var = tk.StringVar(value=f"{initial_batch} багцын төрлүүдийг нягтлаад QC шалгалт хийнэ үү.")
        self.progress_var = tk.DoubleVar(value=0)
        self.batch_values = discover_internal_batches(self.config)
        self.batch_var.trace_add("write", self._on_batch_changed)

        self._build_ui(parent)
        self.chart_root_var.trace_add("write", lambda *_unused: self._invalidate())

    def _build_ui(self, parent: Any) -> None:
        tk, ttk = self.tk, self.ttk
        # The sash is shared with the main-report tab: users can expand the
        # audit text area vertically while keeping the current batch visible.
        self.internal_split = ttk.PanedWindow(parent, orient="vertical")
        self.internal_split.pack(fill="both", expand=True)
        outer = ttk.Frame(self.internal_split, padding=16)
        lower = ttk.Frame(self.internal_split, padding=(16, 0, 16, 16))
        self.internal_split.add(outer)
        self.internal_split.add(lower)
        outer.columnconfigure(0, weight=1)
        lower.columnconfigure(0, weight=1)
        lower.rowconfigure(0, weight=1)

        add_branded_header(
            outer,
            ttk,
            "Дотоод хяналт Report",
            "Сар бүрийн дотоод хяналтын UCS, Triaxial, Tensile өгөгдлийг тусад нь шалгаж, зурагтай нь нэг багц болгон гаргана. Excel болон зурагт бичилт хийхгүй.",
            getattr(self.root, "_regapro_logo", None),
        ).grid(row=0, column=0, sticky="ew", pady=(0, 10))

        types = ttk.LabelFrame(outer, text="1. Дотоод хяналтын тайлан", padding=10)
        types.grid(row=1, column=0, sticky="ew")
        for column in range(2):
            types.columnconfigure(column, weight=1)
        for index, key in enumerate(self.INTERNAL_TYPES):
            ttk.Checkbutton(
                types,
                text=f'{REPORT_TYPES[key]["mn"]} ({REPORT_TYPES[key]["en"]})',
                variable=self.type_vars[key],
                command=self._invalidate,
            ).grid(
                row=index // 2, column=index % 2, sticky="w", padx=(0, 24), pady=3
            )
        ttk.Label(types, text="Triaxial нь нэг ширхэг B дээж бүрээр тусдаа хуудас гарна.", foreground="#37566f").grid(
            row=2, column=0, columnspan=2, sticky="w", pady=(5, 0)
        )
        mode = ttk.Frame(types)
        mode.grid(row=3, column=0, columnspan=2, sticky="w", pady=(8, 0))
        ttk.Label(mode, text="PDF гарах хэлбэр:").grid(row=0, column=0, sticky="w")
        ttk.Radiobutton(
            mode, text="Сарын багц PDF", value="batch",
            variable=self.report_mode_var, command=self._invalidate,
        ).grid(row=0, column=1, sticky="w", padx=(12, 0))
        ttk.Radiobutton(
            mode, text="Дээж тус бүр + хавсралт", value="appendix",
            variable=self.report_mode_var, command=self._invalidate,
        ).grid(row=0, column=2, sticky="w", padx=(18, 0))
        ttk.Label(
            types,
            text="Хавсралттай горимд UCS/Triaxial-ийн chart-ыг хавсаргана; chart байхгүй бол үндсэн хуудас гарч QC-д тэмдэглэгдэнэ.",
            foreground="#37566f",
        ).grid(row=4, column=0, columnspan=2, sticky="w", pady=(4, 0))

        settings = ttk.LabelFrame(outer, text="2. Багц ба баталгаажуулалт", padding=10)
        settings.grid(row=2, column=0, sticky="ew", pady=(10, 0))
        settings.columnconfigure(1, weight=1)
        settings.columnconfigure(5, weight=1)
        ttk.Label(settings, text="Дотоод багц").grid(row=0, column=0, sticky="w")
        self.batch_box = ttk.Combobox(settings, textvariable=self.batch_var, values=self.batch_values, width=14)
        self.batch_box.grid(
            row=0, column=1, sticky="w", padx=(8, 18)
        )
        self.batch_box.bind("<<ComboboxSelected>>", lambda _event: self._sync_batch_paths())
        ttk.Label(settings, text="Туршилтын сар").grid(row=0, column=2, sticky="e")
        ttk.Entry(settings, textvariable=self.month_var, width=12, state="readonly").grid(row=0, column=3, sticky="w", padx=(8, 18))
        ttk.Label(settings, text="Тайлан бэлтгэсэн огноо").grid(row=0, column=4, sticky="e")
        ttk.Entry(settings, textvariable=self.report_date_var, width=14).grid(row=0, column=5, sticky="w", padx=(8, 0))
        ttk.Label(settings, text="QC").grid(row=1, column=0, sticky="w", pady=(8, 0))
        ttk.Entry(settings, textvariable=self.qc_var, width=22).grid(row=1, column=1, sticky="ew", padx=(8, 18), pady=(8, 0))
        ttk.Label(settings, text="QA").grid(row=1, column=2, sticky="e", pady=(8, 0))
        ttk.Entry(settings, textvariable=self.qa_var, width=22).grid(row=1, column=3, sticky="ew", padx=(8, 18), pady=(8, 0))
        ttk.Label(
            settings,
            text="26_07 нь батлагдсан тусгай температураа хадгална; дараагийн сар Sample_Inspection-оос автоматаар авна.",
            foreground="#37566f",
        ).grid(row=1, column=4, columnspan=2, sticky="w", pady=(8, 0))

        paths = ttk.LabelFrame(outer, text="3. Эх үүсвэр ба гарах хавтас", padding=10)
        paths.grid(row=3, column=0, sticky="ew", pady=(10, 0))
        paths.columnconfigure(1, weight=1)
        for row, (label, variable, must_exist) in enumerate(
            (
                ("Excel өгөгдөл", self.data_root_var, True),
                ("Дотоод хяналтын зургууд", self.photo_root_var, True),
                ("Хавсралтын chart PDF", self.chart_root_var, True),
                ("Тод логонууд", self.logo_root_var, True),
                ("PDF гарах хавтас", self.output_root_var, False),
            )
        ):
            ttk.Label(paths, text=label, width=23).grid(row=row, column=0, sticky="w", pady=2)
            ttk.Entry(paths, textvariable=variable).grid(row=row, column=1, sticky="ew", padx=8, pady=2)
            ttk.Button(paths, text="Сонгох…", command=lambda v=variable, m=must_exist: self._browse(v, m)).grid(
                row=row, column=2, sticky="e", pady=2
            )

        log_frame = ttk.LabelFrame(lower, text="Шалгалт ба явцын мэдээлэл — заагийг чирж өндрийг тохируулна", padding=8)
        log_frame.grid(row=0, column=0, sticky="nsew")
        log_frame.columnconfigure(0, weight=1)
        log_frame.rowconfigure(0, weight=1)
        self.log_text = tk.Text(
            log_frame, height=12, wrap="word", state="disabled", font=("Consolas", 9),
            background="#FFFFFF", foreground="#1F3442", insertbackground="#1F3442", relief="flat",
        )
        scroll = ttk.Scrollbar(log_frame, orient="vertical", command=self.log_text.yview)
        self.log_text.configure(yscrollcommand=scroll.set)
        self.log_text.grid(row=0, column=0, sticky="nsew")
        scroll.grid(row=0, column=1, sticky="ns")

        actions = ttk.Frame(lower)
        actions.grid(row=1, column=0, sticky="ew", pady=(10, 0))
        actions.columnconfigure(4, weight=1)
        self.preflight_button = ttk.Button(actions, text="1. Эхлээд QC шалгах", style="Primary.TButton", command=self._start_preflight)
        self.preflight_button.grid(row=0, column=0, padx=(0, 8))
        self.generate_button = ttk.Button(actions, text="2. PDF үүсгэх", style="Accent.TButton", command=self._start_generate, state="disabled")
        self.generate_button.grid(row=0, column=1, padx=(0, 12))
        self.qc_export_button = ttk.Button(
            actions,
            text="QC мэдээллийг Excel-д гаргах",
            command=self._export_qc_excel,
            state="disabled",
        )
        self.qc_export_button.grid(row=0, column=2, padx=(0, 12))
        ttk.Checkbutton(
            actions,
            text="Блоктой мөрийг алгасаад зөв мөрүүдийг хэсэгчлэн гаргах",
            variable=self.allow_partial_var,
            command=lambda: self._set_generation_policy("skip"),
        ).grid(row=0, column=3, sticky="w")
        ttk.Checkbutton(
            actions,
            text="Блоктой буюу дутуу мэдээлэлтэй гаргах",
            variable=self.include_incomplete_var,
            command=lambda: self._set_generation_policy("include"),
        ).grid(row=0, column=4, sticky="w", padx=(16, 0))
        ttk.Label(actions, text="PDF-ийн гарын үсэг:").grid(row=1, column=0, sticky="w", pady=(9, 0))
        ttk.Radiobutton(actions, text="Гарын үсэггүй", variable=self.signature_mode_var,
                        value="unsigned", command=self._refresh_generate_state).grid(row=1, column=1, sticky="w", pady=(9, 0))
        ttk.Radiobutton(actions, text="Гарын үсэгтэй", variable=self.signature_mode_var,
                        value="signed", command=self._refresh_generate_state).grid(row=1, column=2, sticky="w", pady=(9, 0))
        self.progress = ttk.Progressbar(actions, variable=self.progress_var, maximum=100)
        self.progress.grid(row=2, column=0, columnspan=5, sticky="ew", pady=(9, 2))
        ttk.Label(actions, textvariable=self.status_var).grid(row=3, column=0, columnspan=5, sticky="w")

    def _browse(self, variable: Any, must_exist: bool) -> None:
        initial = variable.get()
        if not Path(initial).is_dir():
            initial = str(APP_DIR)
        selected = self.filedialog.askdirectory(initialdir=initial, mustexist=must_exist)
        if selected:
            variable.set(selected)
            self._invalidate()

    def _on_batch_changed(self, *_unused: Any) -> None:
        """Keep month and default locations in step with a complete batch code."""
        self._sync_batch_paths()

    def _sync_batch_paths(self) -> None:
        try:
            batch = normalise_internal_batch_code(self.batch_var.get())
        except AppError:
            self._invalidate()
            return
        self.month_var.set(internal_batch_month(batch))
        photo_path, output_path = internal_control_paths(self.config, batch)
        self.photo_root_var.set(photo_path)
        self.output_root_var.set(output_path)
        self.status_var.set(f"{batch} багц сонгогдлоо. Эхлээд QC шалгалт хийнэ үү.")
        self._invalidate()

    def _request(self) -> dict[str, Any]:
        selected = [key for key, variable in self.type_vars.items() if variable.get()]
        if not selected:
            raise AppError("Дор хаяж нэг дотоод хяналтын тайлан сонгоно уу.")
        batch = normalise_internal_batch_code(self.batch_var.get())
        expected_month = internal_batch_month(batch)
        if self.month_var.get() != expected_month:
            self.month_var.set(expected_month)
        request = build_request(
            report_types=selected,
            drillhole=self.batch_var.get(),
            scope_mode="month",
            scope_value=self.month_var.get(),
            data_root=self.data_root_var.get(),
            photo_root=self.photo_root_var.get(),
            output_root=self.output_root_var.get(),
            logo_root=self.logo_root_var.get(),
            report_date=self.report_date_var.get(),
            qc=self.qc_var.get(),
            qa=self.qa_var.get(),
            allow_partial=self.allow_partial_var.get(),
            include_incomplete=self.include_incomplete_var.get(),
            with_signatures=self.signature_mode_var.get() == "signed",
            report_profile="internal_control",
            internal_batch_code=batch,
        )
        mode = self.report_mode_var.get()
        if mode == "appendix":
            request["with_appendix"] = True
            request["chart_root"] = _required_directory(
                self.chart_root_var.get(), "Хавсралтын chart PDF хавтас", must_exist=True
            )
        elif mode != "batch":
            raise AppError("PDF гарах хэлбэрийг сонгоно уу.")
        return request

    def _invalidate(self) -> None:
        self.preflight_result = None
        self.preflight_signature = None
        self.last_preflight_request = None
        if hasattr(self, "generate_button"):
            self.generate_button.configure(state="disabled")
        if hasattr(self, "qc_export_button"):
            self.qc_export_button.configure(state="disabled")

    def _set_generation_policy(self, choice: str) -> None:
        if choice == "skip" and self.allow_partial_var.get():
            self.include_incomplete_var.set(False)
        elif choice == "include" and self.include_incomplete_var.get():
            self.allow_partial_var.set(False)
        self._refresh_generate_state()

    def _append_log(self, message: str) -> None:
        self.log_text.configure(state="normal")
        self.log_text.insert("end", f"[{datetime.now():%H:%M:%S}] {message}\n")
        self.log_text.see("end")
        self.log_text.configure(state="disabled")

    def _set_busy(self, busy: bool, status: str = "") -> None:
        self.busy = busy
        self.preflight_button.configure(state="disabled" if busy else "normal")
        if busy:
            self.generate_button.configure(state="disabled")
            if hasattr(self, "qc_export_button"):
                self.qc_export_button.configure(state="disabled")
        else:
            self._refresh_generate_state()
            if hasattr(self, "qc_export_button"):
                self.qc_export_button.configure(
                    state="normal" if self.preflight_result and self.last_preflight_request else "disabled"
                )
        if status:
            self.status_var.set(status)

    def _refresh_generate_state(self) -> None:
        if not self.preflight_result or not self.preflight_signature or self.busy:
            self.generate_button.configure(state="disabled")
            return
        try:
            current = self._request()
        except AppError as exc:
            self.generate_button.configure(state="disabled")
            self.status_var.set(str(exc))
            return
        checked = dict(current)
        checked["allow_partial"] = False
        checked["include_incomplete"] = False
        checked["with_signatures"] = False
        previous = json.loads(self.preflight_signature)
        previous["allow_partial"] = False
        previous["include_incomplete"] = False
        previous["with_signatures"] = False
        allowed = request_signature(checked) == request_signature(previous)
        allowed = allowed and (
            not _result_blockers(self.preflight_result)
            or self.allow_partial_var.get()
            or self.include_incomplete_var.get()
        )
        self.generate_button.configure(state="normal" if allowed else "disabled")

    def _start_preflight(self) -> None:
        try:
            request = self._request()
        except AppError as exc:
            self.messagebox.showerror("Оролт дутуу", str(exc))
            return
        self._set_busy(True, f"{request['internal_batch_code']} өгөгдөл, зураг, QC-г шалгаж байна…")
        self.progress.configure(mode="indeterminate")
        self.progress.start(12)
        self._append_log("Дотоод хяналтын QC шалгалт эхэллээ. Эх файлууд зөвхөн уншигдана.")

        def worker() -> None:
            try:
                result = self.adapter.preflight(request)
                audit = write_audit_log("internal_control_preflight", request, result)
                self.root.after(0, lambda: self._finish_preflight(request, result, audit))
            except Exception as exc:
                self.root.after(0, lambda: self._error(exc, traceback.format_exc()))

        threading.Thread(target=worker, daemon=True).start()

    def _finish_preflight(self, request: Mapping[str, Any], result: dict[str, Any], audit: Path) -> None:
        self.progress.stop()
        self.progress.configure(mode="determinate")
        self.progress_var.set(100)
        self.preflight_result = result
        self.preflight_signature = request_signature(request)
        self.last_preflight_request = dict(request)
        for line in preflight_summary_lines(result):
            self._append_log(line)
        self._append_log(f"QC дэлгэрэнгүй log: {audit}")
        blockers = _result_blockers(result)
        photo_counts = _photo_counts(result)
        photo_suffix = (
            f" Зураг бүрэн {photo_counts.get('complete', 0)}, "
            f"дутуу/байхгүй {photo_counts.get('partial', 0) + photo_counts.get('missing', 0)}."
        )
        self.status_var.set(
            ("QC дууслаа. PDF үүсгэхэд бэлэн." + photo_suffix)
            if not blockers else f"QC дууслаа: {len(blockers)} блоклогч байна.{photo_suffix}"
        )
        self._set_busy(False)

    def _export_qc_excel(self) -> None:
        if not self.preflight_result or not self.last_preflight_request:
            self.messagebox.showwarning("QC шаардлагатай", "Эхлээд урьдчилсан QC шалгалт хийнэ үү.")
            return
        try:
            path = export_preflight_excel(
                [self.last_preflight_request],
                {str(self.last_preflight_request["drillhole"]): self.preflight_result},
            )
        except AppError as exc:
            self.messagebox.showerror("QC Excel", str(exc))
            return
        self._append_log(f"QC Excel export: {path}")
        self.status_var.set("QC-ийн Excel мэдээлэл амжилттай гарлаа.")
        self.messagebox.showinfo("QC Excel бэлэн", f"QC мэдээлэл Excel файл боллоо.\n\n{path}")

    def _start_generate(self) -> None:
        if not self.preflight_result or not self.preflight_signature:
            self.messagebox.showwarning("QC шаардлагатай", "Эхлээд QC шалгалт хийнэ үү.")
            return
        try:
            request = self._request()
        except AppError as exc:
            self.messagebox.showerror("Оролт дутуу", str(exc))
            return
        checked = dict(request)
        checked["allow_partial"] = False
        checked["include_incomplete"] = False
        checked["with_signatures"] = False
        previous = json.loads(self.preflight_signature)
        previous["allow_partial"] = False
        previous["include_incomplete"] = False
        previous["with_signatures"] = False
        if request_signature(checked) != request_signature(previous):
            self.messagebox.showwarning("QC дахин хийнэ үү", "Сонголт өөрчлөгдсөн байна. Эхлээд QC-г дахин ажиллуулна уу.")
            self.generate_button.configure(state="disabled")
            return
        self._set_busy(True, "Дотоод хяналтын PDF үүсгэж байна…")
        self.progress.configure(mode="determinate")
        self.progress_var.set(0)

        def progress(done: int, total: int, message: str) -> None:
            percent = (done / total * 100) if total else 0
            self.root.after(0, lambda: self._progress(percent, message))

        def worker() -> None:
            try:
                result = self.adapter.generate(request, self.preflight_result or {}, progress=progress)
                audit = write_audit_log("internal_control_generate", request, result, result.get("outputs") or [])
                self.root.after(0, lambda: self._finish_generate(result, audit))
            except Exception as exc:
                self.root.after(0, lambda: self._error(exc, traceback.format_exc()))

        threading.Thread(target=worker, daemon=True).start()

    def _progress(self, percent: float, message: str) -> None:
        self.progress_var.set(percent)
        self.status_var.set(message)
        self._append_log(message)

    def _finish_generate(self, result: Mapping[str, Any], audit: Path) -> None:
        self.progress_var.set(100)
        outputs = list(result.get("outputs") or [])
        included_incomplete = list(result.get("included_incomplete") or [])
        for output in outputs:
            self._append_log(f"PDF: {output}")
        if included_incomplete:
            self._append_log(f"Блоктой/дутуу мэдээлэлтэйгээр PDF-д оруулсан мөр: {len(included_incomplete)} (QC JSON-д бүртгэгдсэн).")
        self._append_log(f"Үүсгэлтийн audit log: {audit}")
        self.status_var.set(f"Дууслаа: {len(outputs)} PDF үүссэн.")
        self._set_busy(False)
        self.messagebox.showinfo("PDF бэлэн", f"{len(outputs)} PDF амжилттай үүслээ.\n\n{Path(outputs[0]).parent}")

    def _error(self, exc: Exception, details: str) -> None:
        self.progress.stop()
        self.progress.configure(mode="determinate")
        self.progress_var.set(0)
        self._append_log(f"АЛДАА: {exc}")
        self.status_var.set("Ажиллагаа зогслоо. Доорх алдааны мэдээллийг шалгана уу.")
        self._set_busy(False)
        self.messagebox.showerror("Алдаа", str(exc))


class OtherReportTab(InternalControlTab):
    """ETSBH_GTE specimens, with their own direct photo and output roots."""

    REPORT_PROFILE = "other"
    CONFIG_SECTION = "other_reports"
    DEFAULT_HOLE = "ETSBH_GTE_26201"
    DISCOVERY_PROFILE = "other"
    HEADER_TITLE = "Бусад Report"
    HEADER_TEXT = (
        "Зөвхөн ETSBH_GTE_26201-001 хэлбэрийн дээжийг Excel-ээс уншиж, "
        "Бусад хавтасны зурагтай холбож PDF гаргана."
    )
    PHOTO_LABEL = "Бусад дээжийн зургууд"
    STATUS_TEXT = "ETSBH_GTE цооногийг сонгоод QC шалгалт хийнэ үү."
    WITH_APPENDIX = False
    DEFAULT_SCOPE = "drillhole"
    USE_STANDARD_PERIOD_DEFAULTS = False

    def __init__(
        self,
        parent: Any,
        *,
        config: Mapping[str, Any],
        adapter: EngineRendererAdapter,
        root: Any,
        filedialog: Any,
        messagebox: Any,
    ) -> None:
        import tkinter as tk
        from tkinter import ttk

        self.tk, self.ttk = tk, ttk
        self.root, self.filedialog, self.messagebox = root, filedialog, messagebox
        self.config, self.adapter = dict(config), adapter
        self.preflight_result: dict[str, Any] | None = None
        self.preflight_by_hole: dict[str, dict[str, Any]] = {}
        self.preflight_signature: str | None = None
        self.last_preflight_request: dict[str, Any] | None = None
        self.last_preflight_requests: list[dict[str, Any]] = []
        self.busy = False
        paths = self.config.get("paths") or {}
        defaults = self.config.get("defaults") or {}
        profile_config = self.config.get(self.CONFIG_SECTION) or {}
        today = date.today().isoformat()
        self.type_vars = {key: tk.BooleanVar(value=True) for key in REPORT_TYPES}
        self.hole_var = tk.StringVar(
            value=str(profile_config.get("default_drillhole") or defaults.get("drillhole") or self.DEFAULT_HOLE)
        )
        # The shared multi-hole helpers use this established variable name.
        self.drillhole_var = self.hole_var
        self.hole_count_var = tk.StringVar(value="Excel-ээс цооног хайж байна…")
        self.scope_mode_var = tk.StringVar(value=str(profile_config.get("scope_mode") or self.DEFAULT_SCOPE))
        default_date = str(defaults.get("date") or today) if self.USE_STANDARD_PERIOD_DEFAULTS else today
        default_month = str(defaults.get("month") or default_date[:7]) if self.USE_STANDARD_PERIOD_DEFAULTS else today[:7]
        self.date_var = tk.StringVar(value=default_date)
        self.month_var = tk.StringVar(value=default_month)
        self.report_date_var = tk.StringVar(value=str(defaults.get("report_date") or today))
        self.data_root_var = tk.StringVar(value=str(paths.get("data_root") or ""))
        self.photo_root_var = tk.StringVar(value=str(profile_config.get("photo_root") or paths.get("photo_root") or ""))
        self.output_root_var = tk.StringVar(value=str(profile_config.get("output_root") or paths.get("output_root") or ""))
        self.logo_root_var = tk.StringVar(value=str(paths.get("logo_root") or ""))
        self.chart_root_var = tk.StringVar(
            value=str(profile_config.get("chart_root") or paths.get("chart_root") or "")
        )
        self.qc_var = tk.StringVar(value=str(defaults.get("qc") or "Baljinnyam.G"))
        self.qa_var = tk.StringVar(value=str(defaults.get("qa") or "Jamsran.G"))
        self.duplicate_mode_var = tk.StringVar(value="all")
        self.allow_partial_var = tk.BooleanVar(value=False)
        self.include_incomplete_var = tk.BooleanVar(value=False)
        self.signature_mode_var = tk.StringVar(value="unsigned")
        self.status_var = tk.StringVar(value=self.STATUS_TEXT)
        self.progress_var = tk.DoubleVar(value=0)
        self._build_ui(parent)
        self._set_scope_state()
        self.root.after(200, self._discover_holes)

    def _build_ui(self, parent: Any) -> None:
        tk, ttk = self.tk, self.ttk
        split = ttk.PanedWindow(parent, orient="vertical")
        split.pack(fill="both", expand=True)
        outer = ttk.Frame(split, padding=16)
        lower = ttk.Frame(split, padding=(16, 0, 16, 16))
        split.add(outer)
        split.add(lower)
        outer.columnconfigure(0, weight=1)
        lower.columnconfigure(0, weight=1)
        lower.rowconfigure(0, weight=1)
        add_branded_header(
            outer, ttk, self.HEADER_TITLE,
            self.HEADER_TEXT,
            getattr(self.root, "_regapro_logo", None),
        ).grid(row=0, column=0, sticky="ew", pady=(0, 10))

        types = ttk.LabelFrame(outer, text="1. Тайлангийн төрөл", padding=10)
        types.grid(row=1, column=0, sticky="ew")
        for column in range(2):
            types.columnconfigure(column, weight=1)
        for index, key in enumerate(REPORT_TYPES):
            ttk.Checkbutton(
                types, text=f'{REPORT_TYPES[key]["mn"]} ({REPORT_TYPES[key]["en"]})',
                variable=self.type_vars[key], command=self._invalidate,
            ).grid(row=index // 2, column=index % 2, sticky="w", pady=3)
        ttk.Button(types, text="Бүгдийг сонгох", command=lambda: self._set_all_types(True)).grid(
            row=3, column=0, sticky="w", pady=(8, 0)
        )
        ttk.Button(types, text="Сонголт арилгах", command=lambda: self._set_all_types(False)).grid(
            row=3, column=1, sticky="w", pady=(8, 0)
        )

        settings = ttk.LabelFrame(outer, text="2. Цооног, хугацаа ба баталгаажуулалт", padding=10)
        settings.grid(row=2, column=0, sticky="ew", pady=(10, 0))
        settings.columnconfigure(1, weight=1)
        settings.columnconfigure(5, weight=1)
        ttk.Label(settings, text="Цооногийн сонголт").grid(row=0, column=0, sticky="nw")
        hole_picker = ttk.Frame(settings)
        hole_picker.grid(row=0, column=1, columnspan=5, sticky="ew", padx=(8, 0))
        hole_picker.columnconfigure(0, weight=1)
        self.drillhole_listbox = tk.Listbox(
            hole_picker,
            selectmode=tk.EXTENDED,
            height=4,
            exportselection=False,
            activestyle="none",
            background="#FFFFFF",
            foreground="#16384B",
            selectbackground="#0F6B72",
            selectforeground="#FFFFFF",
            highlightthickness=1,
            highlightbackground="#B8CBD7",
            relief="flat",
        )
        hole_scroll = ttk.Scrollbar(hole_picker, orient="vertical", command=self.drillhole_listbox.yview)
        self.drillhole_listbox.configure(yscrollcommand=hole_scroll.set)
        self.drillhole_listbox.grid(row=0, column=0, rowspan=2, sticky="ew")
        hole_scroll.grid(row=0, column=1, rowspan=2, sticky="ns")
        controls = ttk.Frame(hole_picker)
        controls.grid(row=0, column=2, rowspan=2, sticky="ns", padx=(10, 0))
        self.count_holes_button = ttk.Button(
            controls, text="Цооног тоолох", style="Primary.TButton", command=self._discover_holes
        )
        self.count_holes_button.grid(row=0, column=0, sticky="ew")
        ttk.Label(controls, textvariable=self.hole_count_var, foreground="#37566f").grid(
            row=1, column=0, sticky="w", pady=(6, 0)
        )
        ttk.Label(controls, text="Олон сонголт: Ctrl / Shift + click", foreground="#37566f").grid(
            row=2, column=0, sticky="w", pady=(2, 0)
        )
        self.drillhole_listbox.bind("<<ListboxSelect>>", lambda _event: self._invalidate())
        self._set_drillhole_choices([self.hole_var.get()], selected=[self.hole_var.get()])
        for column, label, value in ((0, "Нэг өдөр", "date"), (2, "Бүтэн сар", "month"), (4, "Цооногоор (бүх огноо)", "drillhole")):
            ttk.Radiobutton(
                settings, text=label, value=value, variable=self.scope_mode_var, command=self._set_scope_state,
            ).grid(row=1, column=column, sticky="w", pady=(10, 0))
        self.date_entry = ttk.Entry(settings, textvariable=self.date_var, width=13)
        self.date_entry.grid(row=1, column=1, sticky="w", padx=8, pady=(10, 0))
        self.month_entry = ttk.Entry(settings, textvariable=self.month_var, width=11)
        self.month_entry.grid(row=1, column=3, sticky="w", padx=8, pady=(10, 0))
        ttk.Label(settings, text="Тайлангийн огноо").grid(row=2, column=0, sticky="w", pady=(10, 0))
        ttk.Entry(settings, textvariable=self.report_date_var, width=13).grid(row=2, column=1, sticky="w", padx=8, pady=(10, 0))
        ttk.Label(settings, text="QC").grid(row=2, column=2, sticky="w", pady=(10, 0))
        ttk.Entry(settings, textvariable=self.qc_var, width=20).grid(row=2, column=3, sticky="ew", padx=8, pady=(10, 0))
        ttk.Label(settings, text="QA").grid(row=2, column=4, sticky="w", pady=(10, 0))
        ttk.Entry(settings, textvariable=self.qa_var, width=20).grid(row=2, column=5, sticky="ew", padx=8, pady=(10, 0))
        ttk.Label(settings, text="Дубликат").grid(row=3, column=0, sticky="w", pady=(10, 0))
        for column, label, value in ((1, "Бүгд", "all"), (2, "Хасах", "exclude"), (3, "Зөвхөн дубликат", "only")):
            ttk.Radiobutton(
                settings, text=label, value=value, variable=self.duplicate_mode_var, command=self._invalidate,
            ).grid(row=3, column=column, sticky="w", pady=(10, 0))

        paths = ttk.LabelFrame(outer, text="3. Эх үүсвэр ба гарах хавтас", padding=10)
        paths.grid(row=3, column=0, sticky="ew", pady=(10, 0))
        paths.columnconfigure(1, weight=1)
        path_rows = [
            ("Excel өгөгдөл", self.data_root_var, True),
            (self.PHOTO_LABEL, self.photo_root_var, False),
        ]
        if self.WITH_APPENDIX:
            path_rows.append(("Хавсралтын PDF (4. Charts)", self.chart_root_var, True))
        path_rows.extend([
            ("Тод логонууд", self.logo_root_var, True),
            ("PDF гарах хавтас", self.output_root_var, False),
        ])
        for row, (label, variable, must_exist) in enumerate(path_rows):
            ttk.Label(paths, text=label, width=23).grid(row=row, column=0, sticky="w", pady=2)
            ttk.Entry(paths, textvariable=variable).grid(row=row, column=1, sticky="ew", padx=8, pady=2)
            ttk.Button(paths, text="Сонгох…", command=lambda v=variable, m=must_exist: self._browse(v, m)).grid(
                row=row, column=2, sticky="e", pady=2
            )

        log_frame = ttk.LabelFrame(lower, text="Шалгалт ба явцын мэдээлэл — заагийг чирж өндрийг тохируулна", padding=8)
        log_frame.grid(row=0, column=0, sticky="nsew")
        log_frame.columnconfigure(0, weight=1)
        log_frame.rowconfigure(0, weight=1)
        self.log_text = tk.Text(
            log_frame, height=12, wrap="word", state="disabled", font=("Consolas", 9),
            background="#FFFFFF", foreground="#1F3442", relief="flat",
        )
        scroll = ttk.Scrollbar(log_frame, orient="vertical", command=self.log_text.yview)
        self.log_text.configure(yscrollcommand=scroll.set)
        self.log_text.grid(row=0, column=0, sticky="nsew")
        scroll.grid(row=0, column=1, sticky="ns")
        actions = ttk.Frame(lower)
        actions.grid(row=1, column=0, sticky="ew", pady=(10, 0))
        actions.columnconfigure(4, weight=1)
        self.preflight_button = ttk.Button(actions, text="1. Эхлээд QC шалгах", style="Primary.TButton", command=self._start_preflight)
        self.preflight_button.grid(row=0, column=0, padx=(0, 8))
        self.generate_button = ttk.Button(actions, text="2. PDF үүсгэх", style="Accent.TButton", command=self._start_generate, state="disabled")
        self.generate_button.grid(row=0, column=1, padx=(0, 12))
        self.qc_export_button = ttk.Button(actions, text="QC мэдээллийг Excel-д гаргах", command=self._export_qc_excel, state="disabled")
        self.qc_export_button.grid(row=0, column=2, padx=(0, 12))
        ttk.Checkbutton(
            actions, text="Блоктой мөрийг алгасаж зөв мөрийг гаргах", variable=self.allow_partial_var,
            command=lambda: self._set_generation_policy("skip"),
        ).grid(row=0, column=3, sticky="w")
        ttk.Checkbutton(
            actions, text="Блоктой буюу дутуу мэдээлэлтэй гаргах", variable=self.include_incomplete_var,
            command=lambda: self._set_generation_policy("include"),
        ).grid(row=0, column=4, sticky="w", padx=(16, 0))
        ttk.Label(actions, text="PDF-ийн гарын үсэг:").grid(row=1, column=0, sticky="w", pady=(9, 0))
        ttk.Radiobutton(actions, text="Гарын үсэггүй", variable=self.signature_mode_var,
                        value="unsigned", command=self._refresh_generate_state).grid(row=1, column=1, sticky="w", pady=(9, 0))
        ttk.Radiobutton(actions, text="Гарын үсэгтэй", variable=self.signature_mode_var,
                        value="signed", command=self._refresh_generate_state).grid(row=1, column=2, sticky="w", pady=(9, 0))
        self.progress = ttk.Progressbar(actions, variable=self.progress_var, maximum=100)
        self.progress.grid(row=2, column=0, columnspan=5, sticky="ew", pady=(9, 2))
        ttk.Label(actions, textvariable=self.status_var).grid(row=3, column=0, columnspan=5, sticky="w")

    def _set_scope_state(self) -> None:
        self.date_entry.configure(state="normal" if self.scope_mode_var.get() == "date" else "disabled")
        self.month_entry.configure(state="normal" if self.scope_mode_var.get() == "month" else "disabled")
        self._invalidate()

    def _discover_holes(self) -> None:
        if self.busy:
            return
        self.hole_count_var.set("Excel-ээс хайж байна…")
        self.count_holes_button.configure(state="disabled")
        self.status_var.set("Excel-ээс цооногуудыг тоолж байна…")

        def worker() -> None:
            try:
                result = self.adapter.discover_drillholes(self.data_root_var.get(), self.DISCOVERY_PROFILE)
                self.root.after(0, lambda: self._finish_discover(result))
            except Exception as exc:
                self.root.after(0, lambda exc=exc: self._discover_error(exc))

        threading.Thread(target=worker, daemon=True).start()

    def _finish_discover(self, result: Mapping[str, Any]) -> None:
        previous = [
            str(self.drillhole_listbox.get(index)).strip().upper()
            for index in self.drillhole_listbox.curselection()
        ]
        holes = [str(value).strip().upper() for value in result.get("holes") or [] if str(value).strip()]
        self._set_drillhole_choices(holes, selected=previous or [self.hole_var.get()])
        self.hole_count_var.set(f"Илэрсэн: {len(holes)} цооног")
        self._append_log(f"Цооногийн тоо: {len(holes)}. Эх Excel файлууд өөрчлөгдөөгүй.")
        if holes:
            self._append_log("Илэрсэн цооногууд: " + ", ".join(holes))
            self.status_var.set(f"Excel-ээс {len(holes)} цооног илрүүллээ. Нэг эсвэл хэд хэдийг сонгоно уу.")
        else:
            self.status_var.set("Цооног олдсонгүй. Excel өгөгдлийн хавтсыг шалгана уу.")
        for warning in result.get("warnings") or []:
            self._append_log(f"АНХААРУУЛГА: {warning}")
        self.count_holes_button.configure(state="normal")
        self._invalidate()

    def _discover_error(self, exc: Exception) -> None:
        self.count_holes_button.configure(state="normal")
        self.hole_count_var.set("Цооног хайх явцад алдаа гарлаа")
        self._append_log(f"АЛДАА: {exc}")
        self.status_var.set("Цооног тоолж чадсангүй. Excel өгөгдлийн хавтсыг шалгана уу.")

    def _request(self) -> dict[str, Any]:
        selected = [key for key, variable in self.type_vars.items() if variable.get()]
        if not selected:
            raise AppError("Дор хаяж нэг тайлангийн төрөл сонгоно уу.")
        scope = self.scope_mode_var.get()
        scope_value = self.date_var.get() if scope == "date" else self.month_var.get() if scope == "month" else ""
        return build_request(
            report_types=selected, drillhole=self.hole_var.get(), scope_mode=scope, scope_value=scope_value,
            data_root=self.data_root_var.get(), photo_root=self.photo_root_var.get(),
            output_root=self.output_root_var.get(), logo_root=self.logo_root_var.get(),
            report_date=self.report_date_var.get(), qc=self.qc_var.get(), qa=self.qa_var.get(),
            allow_partial=self.allow_partial_var.get(), include_incomplete=self.include_incomplete_var.get(),
            with_signatures=self.signature_mode_var.get() == "signed",
            duplicate_mode=self.duplicate_mode_var.get(), report_profile=self.REPORT_PROFILE,
        )

    def _selected_requests(self) -> list[dict[str, Any]]:
        selected = [key for key, variable in self.type_vars.items() if variable.get()]
        if not selected:
            raise AppError("Дор хаяж нэг тайлангийн төрөл сонгоно уу.")
        drillholes = self._selected_drillholes()
        scope = self.scope_mode_var.get()
        scope_value = self.date_var.get() if scope == "date" else self.month_var.get() if scope == "month" else ""
        multi_hole_mode = len(drillholes) > 1
        output_root = multi_hole_output_root(self.output_root_var.get(), drillholes)
        requests: list[dict[str, Any]] = []
        for drillhole in drillholes:
            request = build_request(
                report_types=selected,
                drillhole=drillhole,
                scope_mode=scope,
                scope_value=scope_value,
                data_root=self.data_root_var.get(),
                photo_root=self.photo_root_var.get(),
                output_root=str(output_root),
                logo_root=self.logo_root_var.get(),
                report_date=self.report_date_var.get(),
                qc=self.qc_var.get(),
                qa=self.qa_var.get(),
                allow_partial=self.allow_partial_var.get(),
                include_incomplete=self.include_incomplete_var.get(),
                with_signatures=self.signature_mode_var.get() == "signed",
                duplicate_mode=self.duplicate_mode_var.get(),
                report_profile=self.REPORT_PROFILE,
            )
            request["multi_drillhole_mode"] = multi_hole_mode
            request["selected_drillholes"] = list(drillholes)
            if self.WITH_APPENDIX:
                request["with_appendix"] = True
                request["chart_root"] = _required_directory(
                    self.chart_root_var.get(), "Хавсралтын PDF хавтас", must_exist=True
                )
            requests.append(request)
        return requests

    def _start_preflight(self) -> None:
        try:
            request = self._request()
        except AppError as exc:
            self.messagebox.showerror("Оролт дутуу", str(exc))
            return
        self._set_busy(True, f"{request['drillhole']} Excel, зураг, QC-г шалгаж байна…")
        self.progress.configure(mode="indeterminate")
        self.progress.start(12)
        self._append_log("Бусад дээжийн QC шалгалт эхэллээ. Эх файлууд зөвхөн уншигдана.")

        def worker() -> None:
            try:
                result = self.adapter.preflight(request)
                audit = write_audit_log("other_preflight", request, result)
                self.root.after(0, lambda: self._finish_preflight(request, result, audit))
            except Exception as exc:
                self.root.after(0, lambda exc=exc: self._error(exc, traceback.format_exc()))

        threading.Thread(target=worker, daemon=True).start()

    def _start_generate(self) -> None:
        if not self.preflight_result or not self.preflight_signature:
            self.messagebox.showwarning("QC шаардлагатай", "Эхлээд QC шалгалт хийнэ үү.")
            return
        try:
            request = self._request()
        except AppError as exc:
            self.messagebox.showerror("Оролт дутуу", str(exc))
            return
        checked = dict(request)
        checked.update(allow_partial=False, include_incomplete=False, with_signatures=False)
        previous = json.loads(self.preflight_signature)
        previous.update(allow_partial=False, include_incomplete=False, with_signatures=False)
        if request_signature(checked) != request_signature(previous):
            self.messagebox.showwarning("QC дахин хийнэ үү", "Сонголт өөрчлөгдсөн байна. Эхлээд QC-г дахин ажиллуулна уу.")
            self.generate_button.configure(state="disabled")
            return
        self._set_busy(True, "Бусад дээжийн PDF үүсгэж байна…")
        self.progress.configure(mode="determinate")
        self.progress_var.set(0)

        def progress(done: int, total: int, message: str) -> None:
            percent = (done / total * 100) if total else 0
            self.root.after(0, lambda: self._progress(percent, message))

        def worker() -> None:
            try:
                result = self.adapter.generate(request, self.preflight_result or {}, progress=progress)
                audit = write_audit_log("other_generate", request, result, result.get("outputs") or [])
                self.root.after(0, lambda: self._finish_generate(result, audit))
            except Exception as exc:
                self.root.after(0, lambda exc=exc: self._error(exc, traceback.format_exc()))

        threading.Thread(target=worker, daemon=True).start()

    def _finish_generate(self, result: Mapping[str, Any], audit: Path) -> None:
        self.progress_var.set(100)
        outputs = list(result.get("outputs") or [])
        for output in outputs:
            self._append_log(f"PDF: {output}")
        self._append_log(f"Үүсгэлтийн audit log: {audit}")
        self.status_var.set(f"Дууслаа: {len(outputs)} PDF үүссэн.")
        self._set_busy(False)
        location = str(Path(outputs[0]).parent) if outputs else str(self.output_root_var.get())
        self.messagebox.showinfo("PDF бэлэн", f"{len(outputs)} PDF үүслээ.\n\n{location}")

    # Reuse the already validated multi-hole QC/generation workflow from the
    # main report tab.  ``_selected_requests`` above keeps the Other profile,
    # photo root and output tree specific to ETSBH_GTE records.
    _set_drillhole_choices = SixReportGUI._set_drillhole_choices
    _selected_drillholes = SixReportGUI._selected_drillholes
    _set_all_types = SixReportGUI._set_all_types
    _signature_without_generation_policy = staticmethod(SixReportGUI._signature_without_generation_policy)
    _invalidate = SixReportGUI._invalidate_preflight
    _invalidate_preflight = SixReportGUI._invalidate_preflight
    _set_generation_policy = SixReportGUI._set_generation_policy
    _refresh_generate_state = SixReportGUI._refresh_generate_state
    _set_busy = SixReportGUI._set_busy
    _start_preflight = SixReportGUI._start_preflight
    _finish_preflight = SixReportGUI._finish_preflight
    _export_qc_excel = SixReportGUI._export_qc_excel
    _start_generate = SixReportGUI._start_generate
    _update_progress = SixReportGUI._update_progress
    _finish_generate = SixReportGUI._finish_generate
    _handle_error = SixReportGUI._handle_error


class AppendixReportTab(OtherReportTab):
    """Standard reports split by specimen and combined with instrument charts."""

    REPORT_PROFILE = "standard"
    CONFIG_SECTION = "appendix_reports"
    DEFAULT_HOLE = "WTSBH_25171"
    DISCOVERY_PROFILE = "standard"
    HEADER_TITLE = "Үндсэн report + хавсралт"
    HEADER_TEXT = (
        "Үндсэн report-ийн ижил өгөгдөл, зураг, QC дүрмийг ашиглана. PDF бүрийг дээжийн нэрээр "
        "тусад нь гаргаж, UCS, Triaxial, Direct Shear туршилтын 4. Charts хавсралтыг араас нь нэгтгэнэ."
    )
    PHOTO_LABEL = "Дээжийн зургууд"
    STATUS_TEXT = "Цооног, хугацаа, тайлангийн төрлөө сонгоод QC шалгалт хийнэ үү."
    WITH_APPENDIX = True
    DEFAULT_SCOPE = "date"
    USE_STANDARD_PERIOD_DEFAULTS = True


def _cli_request(args: argparse.Namespace, config: Mapping[str, Any]) -> dict[str, Any]:
    paths = config.get("paths") or {}
    defaults = config.get("defaults") or {}
    if args.internal_control:
        if args.duplicate_mode != "all":
            raise AppError("Дубликатын CLI шүүлтүүр зөвхөн Үндсэн report-д хамаарна.")
        if args.all_dates:
            raise AppError("Дотоод хяналтын багцад --all-dates ашиглахгүй; --month сонгоно.")
        profile = config.get("internal_control") or {}
        batch = normalise_internal_batch_code(args.batch or profile.get("batch_code") or "")
        expected_month = internal_batch_month(batch)
        if args.month and args.month != expected_month:
            raise AppError(f"{batch} багцын туршилтын сар {expected_month} байна.")
        if args.date and not args.date.startswith(expected_month):
            raise AppError(f"{batch} багцын туршилтын огноо {expected_month} сард байна.")
        photo_path, output_path = internal_control_paths(config, batch)
        selected_types = (
            list(INTERNAL_CONTROL_TYPES) if str(args.types).strip().lower() in {"", "all", "бүгд"}
            else parse_types(args.types)
        )
        return build_request(
            report_types=selected_types,
            drillhole=batch,
            scope_mode="date" if args.date else "month",
            scope_value=args.date or expected_month,
            data_root=args.data_dir or paths.get("data_root") or "",
            photo_root=args.photo_dir or photo_path,
            output_root=args.output_dir or output_path,
            logo_root=args.logo_dir or paths.get("logo_root") or "",
            report_date=args.report_date or date.today().isoformat(),
            qc=args.qc or defaults.get("qc") or "Baljinnyam.G",
            qa=args.qa or defaults.get("qa") or "Jamsran.G",
            allow_partial=args.allow_partial,
            include_incomplete=args.include_incomplete,
            with_signatures=args.with_signatures,
            report_profile="internal_control",
            internal_batch_code=batch,
        )
    if not args.date and not args.month and not args.all_dates:
        raise AppError("CLI горимд --date, --month эсвэл --all-dates заавал өгнө.")
    return build_request(
        report_types=parse_types(args.types),
        drillhole=args.drillhole or defaults.get("drillhole") or "",
        scope_mode="date" if args.date else "month" if args.month else "drillhole",
        scope_value=args.date or args.month or "",
        data_root=args.data_dir or paths.get("data_root") or "",
        photo_root=args.photo_dir or paths.get("photo_root") or "",
        output_root=args.output_dir or paths.get("output_root") or "",
        logo_root=args.logo_dir or paths.get("logo_root") or "",
        report_date=args.report_date or defaults.get("report_date") or date.today().isoformat(),
        qc=args.qc or defaults.get("qc") or "Baljinnyam.G",
        qa=args.qa or defaults.get("qa") or "Jamsran.G",
        allow_partial=args.allow_partial,
        include_incomplete=args.include_incomplete,
        with_signatures=args.with_signatures,
        duplicate_mode=args.duplicate_mode,
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Зургаан төрлийн лабораторийн PDF тайлан — GUI болон CLI",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument("--gui", action="store_true", help="График дэлгэцийг нээх")
    parser.add_argument("--config", default=str(DEFAULT_CONFIG_PATH), help="config.json зам")
    parser.add_argument("--types", default="all", help="all эсвэл comma жагсаалт: tensile,ucs,triaxial,direct_shear,slake,moisture_sensitivity")
    parser.add_argument("--drillhole", help="Цооногийн ID, жишээ WTSBH_25171")
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument("--date", help="Нэг өдрийн туршилт: YYYY-MM-DD")
    scope.add_argument("--month", help="Бүтэн сар: YYYY-MM")
    scope.add_argument("--all-dates", action="store_true", help="Сонгосон цооногийн бүх огнооны өгөгдөл")
    parser.add_argument(
        "--duplicate-mode", choices=("all", "exclude", "only"), default="all",
        help="Үндсэн report-ийн дубликат: бүгд, хасах, зөвхөн дубликат",
    )
    parser.add_argument("--data-dir", help="Excel өгөгдлийн хавтас")
    parser.add_argument("--photo-dir", help="Дээжийн зургийн үндсэн хавтас")
    parser.add_argument("--output-dir", help="PDF гарах үндсэн хавтас")
    parser.add_argument("--logo-dir", help="Логоны хавтас")
    parser.add_argument("--report-date", help="Тайлан бэлтгэсэн огноо YYYY-MM-DD")
    parser.add_argument("--qc", help="QC хариуцагч")
    parser.add_argument("--qa", help="QA хариуцагч")
    parser.add_argument("--internal-control", action="store_true", help="Дотоод хяналтын сарын багцын горим")
    parser.add_argument("--batch", help="Дотоод багц YY_MM, жишээ 26_08 (--internal-control-той хэрэглэнэ)")
    parser.add_argument("--preflight-only", action="store_true", help="PDF үүсгэхгүй, зөвхөн QC шалгах")
    parser.add_argument("--allow-partial", action="store_true", help="Блоктой мөрийг алгасаад зөв мөрүүдийн PDF гаргах")
    parser.add_argument("--include-incomplete", action="store_true", help="Блоктой буюу дутуу мэдээлэлтэй мөрийг PDF-д оруулах")
    parser.add_argument("--with-signatures", action="store_true", help="QC/QA гарын үсэгтэй PDF гаргах (анхдагчаар гарын үсэггүй)")
    return parser


def _use_gui(args: argparse.Namespace, argv: Sequence[str]) -> bool:
    return args.gui or len(argv) == 0


def run_cli(args: argparse.Namespace, config: Mapping[str, Any]) -> int:
    request = _cli_request(args, config)
    adapter = EngineRendererAdapter(config)
    print("[1/2] Урьдчилсан QC шалгалт эхэллээ (эх файлд бичихгүй).")
    result = adapter.preflight(request)
    for line in preflight_summary_lines(result):
        print(line)
    audit = write_audit_log("preflight", request, result)
    print(f"QC log: {audit}")
    blockers = _result_blockers(result)
    generation_exception = bool(args.allow_partial or args.include_incomplete)
    if args.preflight_only:
        return 3 if blockers and not generation_exception else 0
    if blockers and not generation_exception:
        print(f"PDF үүсгэсэнгүй: {len(blockers)} блоклогч байна.", file=sys.stderr)
        return 3

    def progress(done: int, total: int, message: str) -> None:
        print(f"[{done}/{total}] {message}")

    print("[2/2] PDF үүсгэлт эхэллээ.")
    generated = adapter.generate(request, result, progress=progress)
    generation_audit = write_audit_log("generate", request, generated, generated.get("outputs") or [])
    print(f"Дууслаа: {generated.get('pdf_count', 0)} PDF")
    for output in generated.get("outputs") or []:
        print(f"PDF: {output}")
    print(f"Үүсгэлтийн log: {generation_audit}")
    return 0 if not generated.get("errors") else 4


def main(argv: Sequence[str] | None = None) -> int:
    raw_argv = list(sys.argv[1:] if argv is None else argv)
    parser = build_parser()
    args = parser.parse_args(raw_argv)
    try:
        config = load_config(args.config)
        if _use_gui(args, raw_argv):
            SixReportGUI(config).run()
            return 0
        return run_cli(args, config)
    except AppError as exc:
        print(f"АЛДАА: {exc}", file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        print("Хэрэглэгч зогсоолоо.", file=sys.stderr)
        return 130
    except Exception as exc:
        print(f"СИСТЕМИЙН АЛДАА: {exc}", file=sys.stderr)
        if os.environ.get("TENSILE_REPORT_DEBUG") == "1":
            traceback.print_exc()
        return 4


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, OSError):
        pass
    raise SystemExit(main())
