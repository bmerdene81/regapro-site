"""Read-only data and QC engine for the six Tavan Undes laboratory reports.

The module deliberately has no PDF/UI dependency.  ``preflight`` reads the
source workbooks and photos, recalculates report values, records provenance,
and returns JSON-safe dictionaries for a renderer.  It never writes to the
source directories.

Public API::

    result = preflight(request, config=None)

See ``CORE_ENGINE_INTERFACE.md`` for the request/result contract.
"""

from __future__ import annotations

from collections import Counter, defaultdict
from dataclasses import asdict, dataclass, field
from datetime import date, datetime
import math
from pathlib import Path
import re
from statistics import median
from typing import Any, Iterable, Mapping, Optional, Sequence
import warnings

from openpyxl import load_workbook
from openpyxl.utils.datetime import from_excel

try:  # Image validity is audited when Pillow is available.
    from PIL import Image as PILImage
except Exception:  # pragma: no cover - packaging can still preflight file names.
    PILImage = None


ENGINE_VERSION = "1.4.0"
INTERNAL_BATCH_RE = re.compile(r"^(\d{2})_(0[1-9]|1[0-2])$")
OTHER_HOLE_RE = re.compile(r"^ETSBH_GTE_\d{5}$", re.IGNORECASE)
OTHER_SAMPLE_RE = re.compile(r"^(ETSBH_GTE_\d{5})-(\d{3})$", re.IGNORECASE)

TEST_SPECS: dict[str, dict[str, Any]] = {
    "tensile": {
        "workbook": "05_Tensile.xlsx",
        "sheet": "tensile",
        "header_row": 4,
        "date_field": "T_DATE",
        "photo_folder": "03.Tensile",
        "photo_slots": ("Before Testing", "After Testing"),
    },
    "ucs": {
        "workbook": "06_UCS.xlsx",
        "sheet": "UCS",
        "header_row": 4,
        "date_field": "T_DATE",
        "photo_folder": "01.UCS",
        "photo_slots": ("Before Testing", "After Testing"),
    },
    "triaxial": {
        "workbook": "07_Triaxial.xlsx",
        "sheet": "TRI",
        "header_row": 4,
        "date_field": "T_DATE",
        "photo_folder": "02.Triaxial",
        "photo_slots": ("Before Testing", "After Testing"),
    },
    "direct_shear": {
        "workbook": "08_Shear.xlsx",
        "sheet": "SHEAR",
        "header_row": 4,
        "date_field": "TEST_DATE",
        "photo_folder": "04.Shear",
        "photo_slots": ("Before Testing", "After Testing"),
    },
    "slake": {
        "workbook": "09_Slake Durability.xlsx",
        "sheet": "SLAKE",
        "header_row": 4,
        "date_field": "T_DATE",
        "photo_folder": "05.Slake Durability",
        "photo_slots": (
            "Before Testing",
            "After Testing - Cycle 1",
            "After Testing - Cycle 2",
        ),
    },
    "moisture_sensitivity": {
        "workbook": "10_Moisture Sensitivity.xlsx",
        "sheet": "SLAKE",
        "header_row": 4,
        "date_field": "T_DATE",
        "photo_folder": "06. Moisture Sensitivity",
        "photo_slots": (
            "Sample before submersion",
            "Sample submerged",
            "Sample after submersion",
        ),
    },
}

TEST_ALIASES = {
    "tensile": "tensile",
    "tensile_strength": "tensile",
    "5": "tensile",
    "ucs": "ucs",
    "uniaxial": "ucs",
    "uniaxial_strength": "ucs",
    "6": "ucs",
    "triaxial": "triaxial",
    "7": "triaxial",
    "direct_shear": "direct_shear",
    "directshear": "direct_shear",
    "shear": "direct_shear",
    "8": "direct_shear",
    "slake": "slake",
    "slake_durability": "slake",
    "9": "slake",
    "moisture_sensitivity": "moisture_sensitivity",
    "moisture": "moisture_sensitivity",
    "sensitivity": "moisture_sensitivity",
    "10": "moisture_sensitivity",
}

REQUIRED_COLUMNS: dict[str, set[str]] = {
    "tensile": {
        "SAM_ID", "LAB_ID", "DUP", "ANGLE", "T_DATE", "H_1", "H_2", "H_3",
        "D_1", "D_2", "D_3", "MASS_G", "PEAK_L", "MAX_STR", "TIME_S",
    },
    "ucs": {
        "SAM_ID", "LAB_ID", "DUP", "ANGLE", "T_DATE", "H_1", "H_2", "H_3",
        "D_1", "D_2", "D_3", "PEAK_L", "MAX_STR", "TIME_S",
    },
    "triaxial": {
        "SAM_ID", "LAB_ID", "CODE", "COMB", "T_DATE", "H_1", "H_2", "H_3",
        "D_1", "D_2", "D_3", "CO_PRE", "PEAK_L", "MAX_STR", "TIME_S",
    },
    "direct_shear": {
        "Hole ID", "SAM_ID", "LAB_ID", "TEST_DATE", "JOINT_ANG", "DIA_1", "DIA_2",
        "N1_LOAD", "N1_PEAK_L", "N2_LOAD", "N2_PEAK_L",
    },
    "slake": {
        "HOLE_ID", "SAM_ID", "LAB_ID", "T_DATE", "MASS_C", "MASS_B", "MASS_W1",
        "MASS_W2", "INDEX_1", "INDEX_2",
    },
    "moisture_sensitivity": {
        "HOLE_ID", "SAM_ID", "LAB_ID", "T_DATE", "RATE_W", "RATE_TALUS", "RATE_CRACK",
        "RATE_BREAK", "RATING",
    },
}

DEFAULT_CONFIG: dict[str, Any] = {
    "data_dir": r"D:\Aga geology ajil\TY Data\0. Data entry",
    "photo_root": r"D:\Aga geology ajil\TY Data\2. Sample Photos",
    "output_root": r"D:\Aga geology ajil\LAB\Results",
    "qc_name": "Baljinnyam.G",
    "qa_name": "Jamsran.G",
    # 05_Tensile.xlsx has no LOAD column.  All authoritative July tensile
    # reports use the laboratory's configured method rate below.
    "tensile_loading_speed_mpa_sec": 0.02,
    "formula_relative_tolerance": 0.005,
    "average_absolute_tolerance_mm": 0.05,
    "tensile_limits": {
        "height_mm": (20.0, 80.0),
        "diameter_mm": (20.0, 100.0),
        "height_spread_mm": 1.0,
        "diameter_spread_mm": 1.0,
        "ratio_h_d": (0.2, 0.75),
        "density_g_cm3": (1.0, 4.0),
    },
    "ucs_limits": {
        "ratio_h_d": (2.0, 2.5),
        "measurement_spread_mm": 0.20,
    },
    "verified_photo_exceptions": {
        "tensile_slot2_copies": ["25171_118", "25171_120", "25171_121"],
        "ucs_slot1_copies": ["25171_163"],
        "ucs_196_after_names": ["25171_196_.jpg", "25171_196_.jpeg", "25171_196_.png"],
    },
    # Internal-control specimens use laboratory IDs such as ``26_07-A-17``
    # rather than a borehole ID.  Batch code and prefix are injected from the
    # GUI/CLI request, so the same package can process 26_08, 26_09, and later
    # monthly batches without source-file edits.
    "internal_control": {
        "batch_code": "26_07",
        "source_sheet": "QC",
        "density_sheet": "QC",
        "moisture_sheet": "QC",
        "drillhole_label": "Other",
        "photo_layout": "direct_test_folders",
        "temperature_overrides": {
            "26_07": {"tensile": 22.5, "ucs": 22.5, "triaxial": 23.5},
        },
    },
}


class EngineError(RuntimeError):
    """Raised for an invalid request or an unreadable required source."""


def normalise_internal_batch_code(value: Any) -> str:
    code = clean_text(value).upper()
    match = INTERNAL_BATCH_RE.fullmatch(code)
    if not match:
        raise EngineError("internal batch must be YY_MM, for example 26_08.")
    return f"{match.group(1)}_{match.group(2)}"


def internal_batch_month(batch_code: str) -> str:
    code = normalise_internal_batch_code(batch_code)
    year, month = code.split("_", 1)
    return f"20{year}-{month}"


@dataclass(frozen=True)
class EngineRequest:
    test_types: tuple[str, ...]
    drillhole: str
    selected_date: Optional[date]
    selected_month: Optional[str]
    data_dir: Path
    photo_root: Path
    output_root: Optional[Path] = None
    qc_name: str = "Baljinnyam.G"
    qa_name: str = "Jamsran.G"
    report_date: Optional[date] = None
    profile: str = "standard"
    all_dates: bool = False
    duplicate_mode: str = "all"


@dataclass
class TemperatureSelection:
    value_c: Optional[float]
    source_date: Optional[date]
    day_offset: Optional[int]
    source_count: int
    mode: str
    warning: str = ""

    def public(self) -> dict[str, Any]:
        return {
            "value_c": self.value_c,
            "value": self.value_c,
            "temperature": self.value_c,
            "source_date": iso_date(self.source_date),
            "day_offset": self.day_offset,
            "source_count": self.source_count,
            "mode": self.mode,
            "warning": self.warning,
        }


@dataclass
class AuditItem:
    test_type: str
    sample_id: str
    lab_id: str
    drillhole_id: str
    test_date: Optional[date]
    source_file: str
    source_sheet: str
    source_row: int
    status: str = "PENDING"
    raw: dict[str, Any] = field(default_factory=dict)
    calculated: dict[str, Any] = field(default_factory=dict)
    supplements: dict[str, Any] = field(default_factory=dict)
    temperature: dict[str, Any] = field(default_factory=dict)
    photos: list[dict[str, Any]] = field(default_factory=list)
    display: dict[str, Any] = field(default_factory=dict)
    warnings: list[str] = field(default_factory=list)
    blockers: list[str] = field(default_factory=list)
    no_result_reason: str = ""
    include_in_pdf: bool = True
    duplicate_key: tuple[str, ...] = ()
    members: list[dict[str, Any]] = field(default_factory=list)

    def finalise(self) -> None:
        self.warnings = stable_unique(self.warnings)
        self.blockers = stable_unique(self.blockers)
        if self.no_result_reason:
            self.status = "NO_RESULT"
        elif self.blockers:
            self.status = "BLOCKED"
        elif self.warnings:
            self.status = "PASS_WITH_WARNING"
        else:
            self.status = "PASS"

    def public(self) -> dict[str, Any]:
        value = asdict(self)
        value["test_date"] = iso_date(self.test_date)
        value["duplicate_key"] = list(self.duplicate_key)
        value["room_temperature"] = self.temperature.get("value_c")
        value["temperature_source_date"] = self.temperature.get("source_date", "")
        value["source"] = {
            "path": self.source_file,
            "file": self.source_file,
            "sheet": self.source_sheet,
            "row": self.source_row,
        }
        return json_safe(value)


def stable_unique(values: Iterable[str]) -> list[str]:
    return list(dict.fromkeys(value for value in values if value))


def clean_text(value: Any) -> str:
    return re.sub(r"\s+", " ", str(value).strip()) if value not in (None, "") else ""


def designator(value: Any) -> str:
    text = clean_text(value).upper()
    return "" if text in {"", "NONE", "N/A", "NA", "-", "`"} else text


def normalise_roman_type(value: Any) -> str:
    """Return I/II/III from either a code or a verbose `Type ...` label."""

    text = clean_text(value).upper()
    match = re.search(r"(?:^|\bTYPE\s*)(III|II|I)(?:\b|$)", text)
    return match.group(1) if match else clean_text(value)


def as_float(value: Any) -> Optional[float]:
    if value in (None, "") or isinstance(value, bool):
        return None
    try:
        result = float(value)
    except (TypeError, ValueError):
        return None
    return result if math.isfinite(result) else None


def parse_date(value: Any) -> Optional[date]:
    if value in (None, ""):
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, (int, float)):
        try:
            converted = from_excel(value)
            return converted.date() if isinstance(converted, datetime) else converted
        except Exception:
            return None
    text = clean_text(value)
    for fmt in (
        "%Y-%m-%d",
        "%Y/%m/%d",
        "%d/%m/%Y",
        "%d-%m-%Y",
        "%m/%d/%Y",
        "%d %b, %Y",
        "%d %b %Y",
    ):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    return None


def iso_date(value: Optional[date]) -> str:
    return value.isoformat() if value else ""


def json_safe(value: Any) -> Any:
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, Path):
        return str(value)
    if isinstance(value, Mapping):
        return {str(key): json_safe(item) for key, item in value.items() if key is not None}
    if isinstance(value, (list, tuple)):
        return [json_safe(item) for item in value]
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value


def same_number(
    left: Optional[float],
    right: Optional[float],
    relative_tolerance: float = 0.005,
    absolute_tolerance: float = 1e-9,
) -> bool:
    return (
        left is not None
        and right is not None
        and math.isclose(left, right, rel_tol=relative_tolerance, abs_tol=absolute_tolerance)
    )


def base_lab_id(value: Any) -> str:
    original = clean_text(value).upper()
    other = OTHER_SAMPLE_RE.fullmatch(original)
    if other:
        return f"GTE_{other.group(1)[10:]}_{other.group(2)}"
    text = original.replace("-", "_")
    # 08_Shear.xlsx uses values such as ``25171_GT_150`` while the three
    # property workbooks identify the same specimen as ``25171_150``.  Keep
    # the join exact after normalising this documented Direct Shear spelling.
    shear = re.fullmatch(r"(\d{5})_GT_(\d{3})", text)
    if shear:
        return f"{shear.group(1)}_{shear.group(2)}"
    match = re.search(r"(?<!\d)(\d{5}_\d{3})(?!\d)", text)
    if match:
        return match.group(1)
    match = re.search(r"([A-Z]+BH_\d+).*?GT[_-]?(\d{3})", text)
    if match:
        digits = re.search(r"(\d{5})$", match.group(1))
        if digits:
            return f"{digits.group(1)}_{match.group(2)}"
    return text


def drillhole_from_record(record: Mapping[str, Any]) -> str:
    direct = clean_text(record.get("HOLE_ID") or record.get("Hole ID") or record.get("DRILLHOLE ID"))
    if direct:
        return direct
    sample = clean_text(record.get("SAM_ID") or record.get("Sample code"))
    other = OTHER_SAMPLE_RE.fullmatch(sample)
    if other:
        return other.group(1).upper()
    match = re.match(r"(.+?)-GT-\d+", sample, re.I)
    return match.group(1) if match else sample.split("-GT-")[0]


def mean_required(record: Mapping[str, Any], fields: Sequence[str]) -> tuple[Optional[float], list[float]]:
    values = [as_float(record.get(field_name)) for field_name in fields]
    present = [value for value in values if value is not None]
    return (sum(present) / len(present), present) if len(present) == len(fields) else (None, present)


def linear_regression(x_values: Sequence[float], y_values: Sequence[float]) -> tuple[float, float, float]:
    """Return slope, intercept and R-squared for an ordinary least-squares line."""

    if len(x_values) != len(y_values) or len(x_values) < 2:
        raise ValueError("At least two paired values are required.")
    x_mean = sum(x_values) / len(x_values)
    y_mean = sum(y_values) / len(y_values)
    denominator = sum((value - x_mean) ** 2 for value in x_values)
    if denominator <= 0:
        raise ValueError("Regression x values are not distinct.")
    slope = sum((x - x_mean) * (y - y_mean) for x, y in zip(x_values, y_values)) / denominator
    intercept = y_mean - slope * x_mean
    fitted = [slope * x + intercept for x in x_values]
    ss_res = sum((actual - predicted) ** 2 for actual, predicted in zip(y_values, fitted))
    ss_tot = sum((actual - y_mean) ** 2 for actual in y_values)
    r_squared = 1.0 if ss_tot <= 1e-15 and ss_res <= 1e-15 else (1.0 - ss_res / ss_tot if ss_tot else 0.0)
    return slope, intercept, r_squared


def read_table(path: Path, sheet_name: str, header_row: int) -> tuple[list[dict[str, Any]], list[str]]:
    """Read cached workbook values without changing or recalculating the source."""

    if not path.is_file():
        raise EngineError(f"Required workbook not found: {path}")
    with warnings.catch_warnings():
        # openpyxl warns while *iterating*, not only while opening, about
        # unsupported Excel UI extensions.  Cached cell values are unaffected;
        # suppress the console flood for this read-only report workflow.
        warnings.filterwarnings(
            "ignore",
            message="Data Validation extension is not supported and will be removed",
            category=UserWarning,
            module=r"openpyxl\..*",
        )
        workbook = load_workbook(path, read_only=True, data_only=True, keep_links=False)
        try:
            if sheet_name not in workbook.sheetnames:
                raise EngineError(f"Sheet '{sheet_name}' not found in {path.name}.")
            sheet = workbook[sheet_name]
            rows = sheet.iter_rows(values_only=True)
            for _ in range(header_row - 1):
                next(rows, None)
            raw_headers = list(next(rows, ()))
            headers: list[Optional[str]] = []
            seen: Counter[str] = Counter()
            for raw_header in raw_headers:
                name = clean_text(raw_header)
                if not name:
                    headers.append(None)
                    continue
                seen[name] += 1
                headers.append(name if seen[name] == 1 else f"{name}__{seen[name]}")
            records: list[dict[str, Any]] = []
            for row_number, values in enumerate(rows, start=header_row + 1):
                record = {name: value for name, value in zip(headers, values) if name is not None}
                if not any(value not in (None, "") for value in record.values()):
                    continue
                record["_row"] = row_number
                records.append(record)
            return records, [header for header in headers if header]
        finally:
            workbook.close()


def optional_table(
    path: Path,
    sheet_name: str,
    header_row: int,
    warning_log: list[str],
) -> list[dict[str, Any]]:
    try:
        return read_table(path, sheet_name, header_row)[0]
    except Exception as exc:
        warning_log.append(f"Optional source unavailable: {path.name}/{sheet_name}: {exc}")
        return []


def normalise_test_types(values: Any) -> tuple[str, ...]:
    if values in (None, "", []):
        return tuple(TEST_SPECS)
    if isinstance(values, str):
        values = re.split(r"[,;]", values)
    output: list[str] = []
    for value in values:
        key = re.sub(r"[^a-z0-9]+", "_", clean_text(value).lower()).strip("_")
        canonical = TEST_ALIASES.get(key)
        if not canonical:
            raise EngineError(f"Unknown report type: {value!r}")
        if canonical not in output:
            output.append(canonical)
    return tuple(output)


def _deep_merge(base: Mapping[str, Any], update: Optional[Mapping[str, Any]]) -> dict[str, Any]:
    output = dict(base)
    for key, value in (update or {}).items():
        if isinstance(value, Mapping) and isinstance(output.get(key), Mapping):
            output[key] = _deep_merge(output[key], value)
        else:
            output[key] = value
    return output


def parse_request(request: Mapping[str, Any], config: Optional[Mapping[str, Any]] = None) -> tuple[EngineRequest, dict[str, Any]]:
    merged = _deep_merge(DEFAULT_CONFIG, config)
    test_types = normalise_test_types(
        request.get("test_types") or request.get("types") or request.get("selected_tests")
    )
    drillhole = clean_text(request.get("drillhole") or request.get("drillhole_id"))
    if not drillhole:
        raise EngineError("drillhole is required.")
    profile = clean_text(request.get("report_profile") or request.get("profile") or "standard").lower()
    if profile not in {"standard", "internal_control", "other"}:
        raise EngineError("report_profile must be standard, internal_control, or other.")
    if profile == "other" and not OTHER_HOLE_RE.fullmatch(drillhole):
        raise EngineError("Other reports require a drillhole such as ETSBH_GTE_26201.")
    duplicate_mode = clean_text(request.get("duplicate_mode") or "all").lower()
    if duplicate_mode not in {"all", "exclude", "only"}:
        raise EngineError("duplicate_mode must be all, exclude, or only.")
    if profile == "internal_control" and duplicate_mode != "all":
        raise EngineError("duplicate_mode is available only for standard borehole reports.")

    selected_date = parse_date(request.get("date") or request.get("test_date"))
    all_dates = bool(request.get("all_dates"))
    selected_month_raw = clean_text(request.get("month"))
    selected_month: Optional[str] = None
    if selected_month_raw:
        if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", selected_month_raw):
            raise EngineError("month must be YYYY-MM.")
        selected_month = selected_month_raw
    if sum(bool(value) for value in (selected_date, selected_month, all_dates)) != 1:
        raise EngineError("Select exactly one of date, month, or all_dates.")
    if all_dates and profile == "internal_control":
        raise EngineError("all_dates is available only for standard borehole reports.")

    if profile == "internal_control":
        internal = merged.setdefault("internal_control", {})
        legacy_batch = clean_text(internal.get("batch_code"))
        batch_code = normalise_internal_batch_code(
            request.get("internal_batch_code") or request.get("batch") or drillhole or legacy_batch
        )
        expected_month = internal_batch_month(batch_code)
        if selected_month and selected_month != expected_month:
            raise EngineError(f"Internal batch {batch_code} belongs to month {expected_month}.")
        if selected_date and selected_date.strftime("%Y-%m") != expected_month:
            raise EngineError(f"Internal batch {batch_code} belongs to month {expected_month}.")
        # Keep the selection rule self-contained in the effective config and
        # ensure it changes with the selected batch rather than remaining at
        # the prior month's 26_07 prefix.
        internal["batch_code"] = batch_code
        internal["sample_prefix"] = f"{batch_code}-"
        if legacy_batch and "temperature_overrides" not in internal:
            internal["_legacy_temperature_batch"] = legacy_batch
        drillhole = batch_code

    data_dir = Path(clean_text(request.get("data_dir") or request.get("data_root") or merged["data_dir"]))
    photo_root = Path(clean_text(request.get("photo_root") or request.get("photo_dir") or merged["photo_root"]))
    output_value = clean_text(request.get("output_root") or request.get("output_dir") or merged.get("output_root"))
    report_date_raw = request.get("report_date")
    report_date = None if clean_text(report_date_raw).lower() in {"", "auto"} else parse_date(report_date_raw)
    if report_date_raw not in (None, "", "auto") and report_date is None:
        raise EngineError("report_date is invalid.")

    parsed = EngineRequest(
        test_types=test_types,
        drillhole=drillhole,
        selected_date=selected_date,
        selected_month=selected_month,
        data_dir=data_dir,
        photo_root=photo_root,
        output_root=Path(output_value) if output_value else None,
        qc_name=clean_text(request.get("qc_name") or merged.get("qc_name")),
        qa_name=clean_text(request.get("qa_name") or merged.get("qa_name")),
        report_date=report_date,
        profile=profile,
        all_dates=all_dates,
        duplicate_mode=duplicate_mode,
    )
    return parsed, merged


def is_internal_control(request: EngineRequest) -> bool:
    return request.profile == "internal_control"


def _source_spec(test_type: str, request: EngineRequest, config: Mapping[str, Any]) -> dict[str, Any]:
    """Route internal-control mechanical records to their QC worksheet."""
    spec = dict(TEST_SPECS[test_type])
    if is_internal_control(request):
        spec["sheet"] = clean_text(config.get("internal_control", {}).get("source_sheet")) or "QC"
    return spec


def _required_columns(test_type: str, request: EngineRequest) -> set[str]:
    required = set(REQUIRED_COLUMNS[test_type])
    if is_internal_control(request) and test_type in {"tensile", "ucs"}:
        # The dedicated QC sheets identify specimens by LAB_ID only.  These
        # three fields belong to the main borehole sheets, not the QC schema.
        required.difference_update({"SAM_ID", "DUP", "ANGLE"})
    return required


def date_selected(value: Optional[date], request: EngineRequest) -> bool:
    if value is None:
        return False
    if request.all_dates:
        return True
    if request.selected_date:
        return value == request.selected_date
    return value.strftime("%Y-%m") == request.selected_month


def select_temperature(
    inspection_records: Sequence[Mapping[str, Any]],
    drillhole: str,
    test_date: Optional[date],
) -> TemperatureSelection:
    """Select median Room 1 temperature by the user-approved date rule.

    Exact same-drillhole/date observations are preferred.  Otherwise the
    nearest date is used; an equal-distance tie chooses the earlier date.
    """

    if test_date is None:
        return TemperatureSelection(None, None, None, 0, "unavailable", "Test date is missing; temperature is blank.")
    by_date: dict[date, list[float]] = defaultdict(list)
    drillhole_upper = drillhole.upper()
    for record in inspection_records:
        if drillhole_from_record(record).upper() != drillhole_upper:
            continue
        source_date = parse_date(record.get("Date"))
        temperature = as_float(record.get("Room 1 Temperature, C"))
        if source_date and temperature is not None:
            by_date[source_date].append(temperature)
    if not by_date:
        return TemperatureSelection(
            None,
            None,
            None,
            0,
            "unavailable",
            f"Sample_Inspection.xlsx has no numeric Room 1 temperature for {drillhole}; PDF field remains blank.",
        )

    if test_date in by_date:
        chosen_date = test_date
        mode = "exact"
        warning = ""
    else:
        # Sorting on (absolute difference, date) deterministically prefers the
        # earlier date when two dates are equally near.
        chosen_date = min(by_date, key=lambda candidate: (abs((candidate - test_date).days), candidate))
        mode = "nearest"
        offset = (chosen_date - test_date).days
        warning = (
            "No exact-date Room 1 temperature; used the nearest same-drillhole "
            f"Sample_Inspection date {chosen_date.isoformat()} ({offset:+d} day(s), "
            f"median of {len(by_date[chosen_date])} value(s))."
        )
    values = by_date[chosen_date]
    return TemperatureSelection(
        float(median(values)),
        chosen_date,
        (chosen_date - test_date).days,
        len(values),
        mode,
        warning,
    )


def select_internal_temperature(
    inspection_records: Sequence[Mapping[str, Any]],
    test_type: str,
    test_date: Optional[date],
) -> TemperatureSelection:
    """Select the laboratory room temperature for a future internal batch.

    Internal-control IDs do not occur in Sample_Inspection.xlsx.  Tensile and
    UCS therefore use the date-level Room 1 median; Triaxial uses Room 2.  An
    exact date is preferred, then the nearest earlier date on a tie.
    """
    if test_date is None:
        return TemperatureSelection(None, None, None, 0, "unavailable", "Test date is missing; temperature is blank.")
    column = "Room 2 Temperature, C" if test_type == "triaxial" else "Room 1 Temperature, C"
    room_label = "Room 2" if test_type == "triaxial" else "Room 1"
    by_date: dict[date, list[float]] = defaultdict(list)
    for record in inspection_records:
        source_date = parse_date(record.get("Date"))
        temperature = as_float(record.get(column))
        if source_date and temperature is not None:
            by_date[source_date].append(temperature)
    if not by_date:
        return TemperatureSelection(
            None,
            None,
            None,
            0,
            "unavailable",
            f"Sample_Inspection.xlsx has no numeric {room_label} temperature; PDF field remains blank.",
        )
    if test_date in by_date:
        chosen_date = test_date
        mode = "sample_inspection_exact_internal"
        warning = ""
    else:
        chosen_date = min(by_date, key=lambda candidate: (abs((candidate - test_date).days), candidate))
        mode = "sample_inspection_nearest_internal"
        offset = (chosen_date - test_date).days
        warning = (
            f"No exact-date {room_label} temperature; used the nearest Sample_Inspection "
            f"date {chosen_date.isoformat()} ({offset:+d} day(s), median of {len(by_date[chosen_date])} value(s))."
        )
    values = by_date[chosen_date]
    return TemperatureSelection(
        float(median(values)),
        chosen_date,
        (chosen_date - test_date).days,
        len(values),
        mode,
        warning,
    )


class PhotoResolver:
    """Deterministic, read-only mapper from report IDs to photo slots."""

    extensions = {".jpg", ".jpeg", ".png"}

    def __init__(
        self,
        photo_root: Path,
        drillhole: str,
        config: Mapping[str, Any],
        *,
        profile: str = "standard",
    ):
        self.photo_root = photo_root
        self.drillhole = drillhole
        self.config = config
        self.profile = profile
        self._cache: dict[str, list[Path]] = {}

    @staticmethod
    def _valid(path: Path) -> tuple[bool, str]:
        try:
            if path.stat().st_size <= 0:
                return False, "0-byte image"
            if PILImage is not None:
                with PILImage.open(path) as image:
                    image.verify()
            return True, ""
        except Exception as exc:
            return False, f"invalid image: {exc}"

    @staticmethod
    def _normalise_stem(stem: str, test_type: str) -> str:
        value = stem.strip().upper()
        value = re.sub(r"\s+", "", value)
        value = re.sub(r"_(\d{3})_([ABC])([123])$", r"_\1\2_\3", value)
        value = re.sub(r"_(\d{3})([ABC])([123])$", r"_\1\2_\3", value)
        value = re.sub(r"_(\d{3})_([ABC])_([123])$", r"_\1\2_\3", value)
        return value

    def _key_matches(self, photo_key: str, report_key: str) -> bool:
        if photo_key == report_key:
            return True
        if self.profile == "other":
            # The ETSBH Excel LAB_ID carries GTE_, while the direct photo
            # folders use only the five-digit hole and three-digit sample.
            return report_key.startswith("GTE_") and photo_key == report_key[4:]
        if self.profile != "internal_control":
            return False
        # Internal-control photos may omit a leading zero in the final sample
        # number (B-2), while the QC sheet stores the same ID as B-02.
        def without_sample_padding(value: str) -> str:
            return re.sub(r"-(\d+)$", lambda match: f"-{int(match.group(1))}", value)

        return without_sample_padding(photo_key) == without_sample_padding(report_key)

    def _files(self, test_type: str) -> list[Path]:
        if test_type in self._cache:
            return self._cache[test_type]
        # Standard reports nest photos under a borehole folder.  The internal
        # QC source is already the batch root (e.g. ``26_07 QC``), with the
        # per-test folders directly beneath it.
        folder = (
            self.photo_root / TEST_SPECS[test_type]["photo_folder"]
            if self.profile in {"internal_control", "other"}
            else self.photo_root / self.drillhole / TEST_SPECS[test_type]["photo_folder"]
        )
        files = (
            sorted(
                (path for path in folder.iterdir() if path.is_file() and path.suffix.lower() in self.extensions),
                key=lambda path: path.name.lower(),
            )
            if folder.is_dir()
            else []
        )
        self._cache[test_type] = files
        return files

    def resolve(self, test_type: str, key: str) -> tuple[list[dict[str, Any]], list[str]]:
        files = self._files(test_type)
        warnings_out: list[str] = []
        key_upper = clean_text(key).upper().replace(" ", "")
        slot_labels: Sequence[str] = TEST_SPECS[test_type]["photo_slots"]
        candidates: dict[int, list[tuple[Path, bool, str]]] = defaultdict(list)

        copy_pattern = re.compile(r"\s*\((\d+)\)$")
        for path in files:
            stem = self._normalise_stem(path.stem, test_type)
            copy_match = copy_pattern.search(stem)
            copy_number = int(copy_match.group(1)) if copy_match else None
            core = copy_pattern.sub("", stem)
            slot_match = re.match(r"^(.+)_([123])$", core)
            if slot_match and self._key_matches(slot_match.group(1), key_upper):
                valid, reason = self._valid(path)
                candidates[int(slot_match.group(2))].append((path, valid, reason + (f"; copy {copy_number}" if copy_number else "")))
            elif self.profile == "internal_control" and test_type == "triaxial" and self._key_matches(core, key_upper):
                # 26_07 QC Triaxial before images are named ``<LAB_ID>.JPG``
                # (without the normal ``_1`` suffix); ``_2`` remains the
                # after-testing image.
                valid, reason = self._valid(path)
                candidates[1].append((path, valid, reason + (f"; copy {copy_number}" if copy_number else "")))

        # Verified noncanonical mappings established by the photo audit.
        exceptions = self.config.get("verified_photo_exceptions", {})
        if test_type == "tensile" and key_upper in {str(v).upper() for v in exceptions.get("tensile_slot2_copies", [])}:
            slot2 = candidates.get(2, [])
            canonical = [entry for entry in slot2 if "copy" not in entry[2]]
            copied = [entry for entry in slot2 if "copy" in entry[2]]
            if canonical and copied:
                candidates[1] = [canonical[0]]
                candidates[2] = [copied[0]]
                warnings_out.append(f"{key}: verified _2 / _2 (1) before-after exception applied.")
        if test_type == "ucs" and key_upper in {str(v).upper() for v in exceptions.get("ucs_slot1_copies", [])}:
            slot1 = candidates.get(1, [])
            canonical = [entry for entry in slot1 if "copy" not in entry[2]]
            copied = [entry for entry in slot1 if "copy" in entry[2]]
            if canonical and copied:
                candidates[1] = [canonical[0]]
                candidates[2] = [copied[0]]
                warnings_out.append(f"{key}: verified _1 / _1 (1) before-after exception applied.")
        if test_type == "ucs" and key_upper == "25171_196":
            allowed = {str(v).lower() for v in exceptions.get("ucs_196_after_names", [])}
            special = [path for path in files if path.name.lower() in allowed]
            if special:
                valid, reason = self._valid(special[0])
                candidates[2] = [(special[0], valid, reason)]
                warnings_out.append(f"{key}: verified noncanonical after-photo exception applied.")

        photos: list[dict[str, Any]] = []
        for slot, label in enumerate(slot_labels, start=1):
            entries = candidates.get(slot, [])
            valid_entries = [entry for entry in entries if entry[1]]
            invalid_entries = [entry for entry in entries if not entry[1]]
            chosen: Optional[Path] = None
            reason = ""
            for invalid_path, _, invalid_reason in invalid_entries:
                warnings_out.append(
                    f"{key} photo slot {slot}: ignored {invalid_path.name} ({invalid_reason})."
                )
            if valid_entries:
                # Prefer canonical JPG/JPEG, then PNG; name sort is stable.
                valid_entries.sort(
                    key=lambda entry: (
                        "copy" in entry[2],
                        {".jpg": 0, ".jpeg": 1, ".png": 2}.get(entry[0].suffix.lower(), 9),
                        entry[0].name.lower(),
                    )
                )
                chosen = valid_entries[0][0]
                if len(valid_entries) > 1:
                    warnings_out.append(
                        f"{key} photo slot {slot}: {len(valid_entries)} valid candidates; selected {chosen.name} deterministically."
                    )
            else:
                invalid_reasons = [f"{entry[0].name}: {entry[2]}" for entry in entries]
                reason = "; ".join(invalid_reasons) if invalid_reasons else "photo not found"
                warnings_out.append(f"{key} photo slot {slot} ({label}) is blank: {reason}.")
            photos.append(
                {
                    "slot": slot,
                    "label": label,
                    "path": str(chosen) if chosen else "",
                    "available": chosen is not None,
                    "reason": reason,
                }
            )
        return photos, warnings_out


def _temperature_for_item(
    item: AuditItem,
    inspection_records: Sequence[Mapping[str, Any]],
    request: EngineRequest,
    config: Mapping[str, Any],
) -> None:
    if is_internal_control(request):
        internal = config.get("internal_control", {})
        batch_code = clean_text(internal.get("batch_code"))
        overrides = internal.get("temperature_overrides", {})
        batch_override = overrides.get(batch_code, {}) if isinstance(overrides, Mapping) else {}
        value = as_float(batch_override.get(item.test_type)) if isinstance(batch_override, Mapping) else None
        # Compatibility with a v2 config: its static temperatures apply only
        # to its configured batch, never to a newly selected 26_08+ batch.
        if value is None and clean_text(internal.get("_legacy_temperature_batch")) == batch_code:
            legacy = internal.get("room_temperature_c", {})
            value = as_float(legacy.get(item.test_type)) if isinstance(legacy, Mapping) else None
        if value is not None:
            item.temperature = TemperatureSelection(
                value,
                None,
                None,
                0,
                "configured_internal_control_override",
                "",
            ).public()
        else:
            item.temperature = select_internal_temperature(inspection_records, item.test_type, item.test_date).public()
        if item.temperature.get("warning"):
            item.warnings.append(str(item.temperature["warning"]))
        return
    selection = select_temperature(inspection_records, item.drillhole_id, item.test_date)
    item.temperature = selection.public()
    if selection.warning:
        item.warnings.append(selection.warning)


def _photo_for_item(item: AuditItem, resolver: PhotoResolver, photo_key: Optional[str] = None) -> None:
    item.photos, notes = resolver.resolve(item.test_type, photo_key or item.lab_id)
    # User decision: missing/invalid images never block.  Blank slots and exact
    # source paths stay in the audit trail.
    item.warnings.extend(notes)


def _common_display(record: Mapping[str, Any], item: AuditItem, request: EngineRequest) -> dict[str, Any]:
    from_m = as_float(record.get("FROM"))
    to_m = as_float(record.get("TO"))
    thickness = as_float(record.get("THK"))
    temperature = item.temperature or {}
    return {
        "sample_id": item.sample_id,
        "lab_id": item.lab_id,
        "drillhole_id": item.drillhole_id,
        "from_m": from_m,
        "to_m": to_m,
        "thickness_m": thickness,
        "interval": (
            f"{from_m:.2f} – {to_m:.2f} THK {thickness:.2f}"
            if from_m is not None and to_m is not None and thickness is not None
            else ""
        ),
        "lithology": clean_text(record.get("LITH")),
        "sample_date": iso_date(parse_date(record.get("S_DATE"))),
        "test_date": iso_date(item.test_date),
        "tested_by": clean_text(record.get("TESTED")),
        "checked_by": clean_text(record.get("CHECKED")) or request.qc_name,
        "qc_name": request.qc_name,
        "qa_name": request.qa_name,
        "temperature": temperature.get("value_c"),
        "temperature_date": temperature.get("source_date", ""),
        "temperature_day_offset": temperature.get("day_offset"),
        "loading_speed": as_float(record.get("LOAD")),
        "weight_g": as_float(record.get("MASS_G")),
        "angle_from_bedding_deg": as_float(record.get("ANG")),
        "comment": clean_text(record.get("COMMENT") or record.get("NOTE")),
    }


def _new_item(
    test_type: str,
    record: Mapping[str, Any],
    spec: Mapping[str, Any],
    request: EngineRequest,
    config: Mapping[str, Any],
) -> AuditItem:
    sample_id = clean_text(record.get("SAM_ID"))
    if not sample_id and is_internal_control(request):
        sample_id = clean_text(record.get("LAB_ID"))
    lab_id = clean_text(record.get("LAB_ID")) or base_lab_id(sample_id)
    drillhole_id = drillhole_from_record(record)
    if is_internal_control(request):
        drillhole_id = clean_text(config.get("internal_control", {}).get("drillhole_label")) or "Other"
    return AuditItem(
        test_type=test_type,
        sample_id=sample_id,
        lab_id=lab_id,
        drillhole_id=drillhole_id,
        test_date=parse_date(record.get(spec["date_field"])),
        source_file=spec["workbook"],
        source_sheet=spec["sheet"],
        source_row=int(record.get("_row") or 0),
        raw=dict(record),
    )


def _formula_check(
    item: AuditItem,
    label: str,
    cached_value: Any,
    calculated: Optional[float],
    config: Mapping[str, Any],
    *,
    blocker: bool = True,
    absolute_tolerance: float = 1e-6,
) -> None:
    cached = as_float(cached_value)
    if calculated is None:
        return
    if cached is None:
        item.warnings.append(f"{label} cached value is blank/non-numeric; recalculated value will be used.")
        return
    if not same_number(cached, calculated, float(config["formula_relative_tolerance"]), absolute_tolerance):
        message = f"{label} mismatch: workbook={cached:.8g}, recalculated={calculated:.8g}."
        (item.blockers if blocker else item.warnings).append(message)


def _geometry_three(record: Mapping[str, Any]) -> dict[str, Any]:
    height, heights = mean_required(record, ("H_1", "H_2", "H_3"))
    diameter, diameters = mean_required(record, ("D_1", "D_2", "D_3"))
    area = math.pi * (diameter / 2.0) ** 2 if diameter and diameter > 0 else None
    volume = area * height / 1000.0 if area and height and height > 0 else None
    return {
        "height_measurements_mm": heights,
        "diameter_measurements_mm": diameters,
        "height_average_mm": height,
        "diameter_average_mm": diameter,
        "ratio_h_d": height / diameter if height and diameter else None,
        "area_mm2": area,
        "volume_cm3": volume,
        "height_avg": height,
        "diameter_avg": diameter,
        "ratio_hd": height / diameter if height and diameter else None,
    }


def _ancillary_key(record: Mapping[str, Any], *, triaxial: bool = False) -> tuple[str, str, str]:
    return (
        base_lab_id(record.get("LAB_ID") or record.get("SAM_ID")),
        designator(record.get("DUP")),
        designator(record.get("CODE") if triaxial else record.get("ANGLE")),
    )


def _build_ancillary_index(records: Iterable[Mapping[str, Any]]) -> dict[tuple[str, str, str], list[Mapping[str, Any]]]:
    output: dict[tuple[str, str, str], list[Mapping[str, Any]]] = defaultdict(list)
    for record in records:
        # Supplemental workbooks normally repeat the same identifier in
        # LAB_ID and SAM_ID.  Some 26_08 Density rows have a malformed LAB_ID
        # (for example ``08_B_-37``) while SAM_ID remains the correct
        # ``26_08_B-37``.  Index both identities so the source row can be
        # joined without editing the laboratory workbook.
        identities = stable_unique(
            [base_lab_id(record.get("LAB_ID")), base_lab_id(record.get("SAM_ID"))]
        )
        for identity in identities:
            key = (
                identity,
                designator(record.get("DUP")),
                designator(record.get("TYPE")),
            )
            output[key].append(record)
    return output


def _attach_supplements(
    item: AuditItem,
    record: Mapping[str, Any],
    ancillary_indexes: Mapping[str, Mapping[tuple[str, str, str], list[Mapping[str, Any]]]],
    *,
    triaxial: bool = False,
    internal_control: bool = False,
) -> None:
    key = _ancillary_key(record, triaxial=triaxial)
    field_map = {
        "density": ("MASS_G", "DEN_MO", "DEN_DR"),
        "moisture": ("W%",),
        "specific_gravity": ("B_SG",),
    }
    for source_name, index in ancillary_indexes.items():
        candidates = list(index.get(key, []))
        if internal_control and not candidates:
            # The 26_07 QC ancillary rows identify a specimen solely by LAB_ID;
            # Type is blank even for the Triaxial B specimens.  Retain strict
            # uniqueness: a fallback is used only when exactly one matching
            # laboratory specimen exists across the source workbook.
            fallback = [
                candidate
                for candidate_key, source_rows in index.items()
                if candidate_key[0] == key[0]
                for candidate in source_rows
            ]
            if len(fallback) == 1:
                candidates = fallback
                item.warnings.append(
                    f"Internal-control {source_name} supplement used unique LAB_ID fallback for {key[0]}."
                )
        if len(candidates) > 1:
            item.blockers.append(
                f"Ambiguous {source_name} supplement exact key {key}: source rows "
                f"{[candidate.get('_row') for candidate in candidates]}."
            )
            continue
        if not candidates:
            item.warnings.append(f"No exact {source_name} supplement for key {key}; report fields remain blank.")
            continue
        candidate = candidates[0]
        candidate_lab_id = base_lab_id(candidate.get("LAB_ID"))
        candidate_sample_id = base_lab_id(candidate.get("SAM_ID"))
        if candidate_lab_id != key[0] and candidate_sample_id == key[0]:
            item.warnings.append(
                f"{source_name} supplement matched by SAM_ID {clean_text(candidate.get('SAM_ID'))} "
                f"because source LAB_ID {clean_text(candidate.get('LAB_ID')) or '<blank>'} does not match."
            )
        source_date = parse_date(candidate.get("T_DATE") or candidate.get("Date"))
        values = {field_name: as_float(candidate.get(field_name)) for field_name in field_map[source_name]}
        item.supplements[source_name] = {
            "source_file": {
                "density": "02_Density.xlsx",
                "moisture": "03_Moist.xlsx",
                "specific_gravity": "04_SG.xlsx",
            }[source_name],
            "source_sheet": candidate.get("_source_sheet"),
            "source_row": candidate.get("_row"),
            "source_date": iso_date(source_date),
            "key": list(key),
            "values": values,
        }
        if source_date and item.test_date and source_date > item.test_date:
            item.warnings.append(
                f"{source_name} source date {source_date.isoformat()} is after test date "
                f"{item.test_date.isoformat()}; provenance must remain visible."
            )


def _add_supplement_aliases(item: AuditItem, *, use_density_supplement: bool) -> None:
    """Expose provenance-backed values under the renderer's stable names."""

    moisture = item.supplements.get("moisture", {}).get("values", {})
    gravity = item.supplements.get("specific_gravity", {}).get("values", {})
    density = item.supplements.get("density", {}).get("values", {})
    item.calculated["moisture_pct"] = moisture.get("W%")
    item.calculated["bulk_specific_gravity"] = gravity.get("B_SG")
    if use_density_supplement:
        item.calculated["density_g_cm3"] = density.get("DEN_MO")
        item.calculated["mass_g"] = density.get("MASS_G")


def _validate_density_geometry(
    item: AuditItem,
    density_index: Mapping[tuple[str, str, str], list[Mapping[str, Any]]],
    record: Mapping[str, Any],
    *,
    triaxial: bool,
    tolerance_mm: float = 0.20,
) -> None:
    """Ensure a UCS/Triax density supplement represents the same specimen."""

    candidates = list(density_index.get(_ancillary_key(record, triaxial=triaxial), []))
    if len(candidates) != 1:
        return
    source = candidates[0]
    main_h = item.calculated.get("height_average_mm")
    main_d = item.calculated.get("diameter_average_mm")
    source_h = as_float(source.get("H_A"))
    source_d = as_float(source.get("D_A"))
    if main_h is None or main_d is None:
        return
    if source_h is None or source_d is None:
        item.blockers.append("Density supplement has no usable H_A/D_A specimen dimensions.")
    elif abs(source_h - main_h) > tolerance_mm or abs(source_d - main_d) > tolerance_mm:
        item.blockers.append(
            "Density supplement geometry does not match the mechanical specimen: "
            f"main H/D={main_h:.3f}/{main_d:.3f} mm; density H/D={source_h:.3f}/{source_d:.3f} mm."
        )


def audit_tensile(
    record: Mapping[str, Any],
    request: EngineRequest,
    config: Mapping[str, Any],
    inspection: Sequence[Mapping[str, Any]],
    resolver: PhotoResolver,
    ancillary: Mapping[str, Mapping[tuple[str, str, str], list[Mapping[str, Any]]]],
) -> AuditItem:
    spec = _source_spec("tensile", request, config)
    item = _new_item("tensile", record, spec, request, config)
    item.duplicate_key = (
        item.sample_id.upper(),
        designator(record.get("DUP")),
        designator(record.get("ANGLE")),  # source key; ANG is display angle only
    )
    peak_n = as_float(record.get("PEAK_L"))
    cached_strength = as_float(record.get("MAX_STR"))
    duration = as_float(record.get("TIME_S"))
    no_result = not peak_n or not cached_strength or peak_n <= 0 or cached_strength <= 0
    geometry = _geometry_three(record)
    height = geometry["height_average_mm"]
    diameter = geometry["diameter_average_mm"]
    mass = as_float(record.get("MASS_G"))
    strength = (
        2.0 * float(peak_n) / (math.pi * diameter * height)
        if not no_result and height and diameter
        else None
    )
    density = mass / geometry["volume_cm3"] if mass and geometry["volume_cm3"] else None
    item.calculated.update(geometry)
    item.calculated.update(
        {
            "mass_g": mass,
            "density_g_cm3": density,
            "peak_load_n": peak_n,
            "peak_load_kn": float(peak_n) / 1000.0 if not no_result and peak_n else None,
            "maximum_tensile_strength_mpa": strength,
            "max_strength_mpa": strength,
            "test_duration_s": duration if not no_result else None,
            "duration_s": duration if not no_result else None,
            "angle_from_bedding_deg": as_float(record.get("ANG")),
            "bedding_angle": as_float(record.get("ANG")),
            "failure_mode": clean_text(record.get("F_TYPE")) if not no_result else "",
        }
    )
    if no_result:
        reasons = []
        if not peak_n or peak_n <= 0:
            reasons.append("PEAK_L<=0/blank")
        if not cached_strength or cached_strength <= 0:
            reasons.append("MAX_STR<=0/blank")
        item.no_result_reason = "; ".join(reasons)
        item.warnings.append("Zero/missing mechanical result is NO_RESULT and must not be printed as 0 MPa.")
        # Base specimens remain as blank-result pages to reconcile the source
        # report set.  Explicit duplicate-D no-result rows are audit-only.
        item.include_in_pdf = not is_duplicate_record(record)
        if item.include_in_pdf:
            item.warnings.append("Base no-result specimen retained as a blank-result PDF page.")
        else:
            item.warnings.append("Duplicate-D no-result row excluded from PDF page count.")
    else:
        if duration is None or duration <= 0:
            item.warnings.append("Tensile TIME_S is blank/nonpositive; duration stays blank but the result is retained.")
        if height is None or diameter is None or mass is None or mass <= 0:
            item.blockers.append("Tensile geometry H_1:H_3, D_1:D_3 and positive MASS_G are required.")
        else:
            limits = config["tensile_limits"]
            heights = geometry["height_measurements_mm"]
            diameters = geometry["diameter_measurements_mm"]
            if not (limits["height_mm"][0] <= min(heights) <= max(heights) <= limits["height_mm"][1]):
                item.blockers.append(f"Implausible tensile heights: {heights} mm.")
            if not (limits["diameter_mm"][0] <= min(diameters) <= max(diameters) <= limits["diameter_mm"][1]):
                item.blockers.append(f"Implausible tensile diameters: {diameters} mm.")
            if max(heights) - min(heights) > limits["height_spread_mm"]:
                item.blockers.append(f"Tensile height spread is too large: {max(heights)-min(heights):.3f} mm.")
            if max(diameters) - min(diameters) > limits["diameter_spread_mm"]:
                item.blockers.append(f"Tensile diameter spread is too large: {max(diameters)-min(diameters):.3f} mm.")
            ratio = geometry["ratio_h_d"]
            if ratio is None or not (limits["ratio_h_d"][0] <= ratio <= limits["ratio_h_d"][1]):
                item.blockers.append(f"Tensile h/d ratio is outside {limits['ratio_h_d']}: {ratio}.")
            if density is None or not (limits["density_g_cm3"][0] <= density <= limits["density_g_cm3"][1]):
                item.blockers.append(f"Calculated specimen density is implausible: {density} g/cm3.")
            _formula_check(item, "H_A", record.get("H_A"), height, config, absolute_tolerance=config["average_absolute_tolerance_mm"])
            _formula_check(item, "D_A", record.get("D_A"), diameter, config, absolute_tolerance=config["average_absolute_tolerance_mm"])
            _formula_check(item, "AREA", record.get("AREA"), geometry["area_mm2"], config)
            _formula_check(item, "VOL_CM3", record.get("VOL_CM3"), geometry["volume_cm3"], config)
            _formula_check(item, "MAX_STR", record.get("MAX_STR"), strength, config)

    _temperature_for_item(item, inspection, request, config)
    _photo_for_item(item, resolver)
    _attach_supplements(item, record, ancillary, internal_control=is_internal_control(request))
    _add_supplement_aliases(item, use_density_supplement=False)
    item.display = _common_display(record, item, request)
    item.display["loading_speed"] = (
        as_float(record.get("LOAD"))
        if as_float(record.get("LOAD")) is not None
        else as_float(config.get("tensile_loading_speed_mpa_sec"))
    )
    if as_float(record.get("LOAD")) is None:
        item.warnings.append(
            "Tensile loading speed 0.02 MPa/sec is a configured method value; 05_Tensile.xlsx has no LOAD field."
        )
    item.display["weight_g"] = as_float(record.get("MASS_G"))
    if no_result and item.include_in_pdf:
        item.display["comment"] = (
            "Blank result fields = No result; specimen damaged during sample preparation."
        )
        # A non-breaking blank deliberately stops the renderer's alias search
        # from falling through to raw PEAK_L/MAX_STR/TIME_S zeros.  Raw source
        # values remain untouched in the audit object.
        render_blank = "\u00a0"
        item.display["peak_load_kn"] = render_blank
        item.display["max_strength_mpa"] = render_blank
        item.display["duration_s"] = render_blank
        item.display["failure_mode"] = render_blank
        item.display["bedding_angle"] = render_blank
    item.finalise()
    return item


def audit_ucs(
    record: Mapping[str, Any],
    request: EngineRequest,
    config: Mapping[str, Any],
    inspection: Sequence[Mapping[str, Any]],
    resolver: PhotoResolver,
    ancillary: Mapping[str, Mapping[tuple[str, str, str], list[Mapping[str, Any]]]],
) -> AuditItem:
    spec = _source_spec("ucs", request, config)
    item = _new_item("ucs", record, spec, request, config)
    item.duplicate_key = (
        item.sample_id.upper(),
        designator(record.get("DUP")),
        designator(record.get("ANGLE")),
    )
    peak_kn = as_float(record.get("PEAK_L"))
    cached_strength = as_float(record.get("MAX_STR"))
    duration = as_float(record.get("TIME_S"))
    if not peak_kn or not cached_strength or peak_kn <= 0 or cached_strength <= 0:
        item.no_result_reason = "PEAK_L/MAX_STR<=0 or blank"
        # Only Tensile has an approved retained blank-result page policy.
        # A UCS no-result row remains in QC but is excluded from PDF so cached
        # raw zeros can never be misrepresented as a measured strength.
        item.include_in_pdf = False
        item.warnings.append("Zero/missing mechanical result is NO_RESULT and must not be printed as 0 MPa.")
    else:
        geometry = _geometry_three(record)
        strength = peak_kn * 1000.0 / geometry["area_mm2"] if geometry["area_mm2"] else None
        item.calculated.update(geometry)
        item.calculated.update(
            {
                "peak_load_kn": peak_kn,
                "maximum_compressive_strength_mpa": strength,
                "max_strength_mpa": strength,
                "test_duration_s": duration,
                "duration_s": duration,
                "secant_modulus_gpa": as_float(record.get("ESEC")),
                "esec_gpa": as_float(record.get("ESEC")),
                "tangent_modulus_gpa": as_float(record.get("ETAN")),
                "etan_gpa": as_float(record.get("ETAN")),
                "poisson_ratio": as_float(record.get("PO_RATIO")),
                "failure_mode": clean_text(record.get("F_TYPE")),
            }
        )
        if geometry["height_average_mm"] is None or geometry["diameter_average_mm"] is None:
            item.blockers.append("UCS geometry H_1:H_3 and D_1:D_3 must be complete and numeric.")
        else:
            _formula_check(item, "H_A", record.get("H_A"), geometry["height_average_mm"], config, absolute_tolerance=config["average_absolute_tolerance_mm"])
            _formula_check(item, "D_A", record.get("D_A"), geometry["diameter_average_mm"], config, absolute_tolerance=config["average_absolute_tolerance_mm"])
            _formula_check(item, "AREA", record.get("AREA"), geometry["area_mm2"], config)
            _formula_check(item, "VOL_CM3", record.get("VOL_CM3"), geometry["volume_cm3"], config)
            _formula_check(item, "MAX_STR", record.get("MAX_STR"), strength, config)
            ratio = geometry["ratio_h_d"]
            limits = config["ucs_limits"]
            if ratio is None or not (limits["ratio_h_d"][0] <= ratio <= limits["ratio_h_d"][1]):
                item.warnings.append(f"UCS h/d ratio requires review: {ratio} (preferred {limits['ratio_h_d']}).")
            heights = geometry["height_measurements_mm"]
            diameters = geometry["diameter_measurements_mm"]
            if max(heights) - min(heights) > limits["measurement_spread_mm"]:
                item.warnings.append(f"UCS height spread > {limits['measurement_spread_mm']} mm.")
            if max(diameters) - min(diameters) > limits["measurement_spread_mm"]:
                item.warnings.append(f"UCS diameter spread > {limits['measurement_spread_mm']} mm.")
        poisson = as_float(record.get("PO_RATIO"))
        if poisson is not None and not (0 <= poisson < 0.5):
            item.warnings.append(f"Poisson ratio outside 0<=v<0.5: {poisson}.")
        for field_name in ("ESEC", "ETAN"):
            value = as_float(record.get(field_name))
            if value is not None and value <= 0:
                item.warnings.append(f"{field_name} is nonpositive: {value}.")

    _temperature_for_item(item, inspection, request, config)
    _photo_for_item(item, resolver)
    _attach_supplements(item, record, ancillary, internal_control=is_internal_control(request))
    _add_supplement_aliases(item, use_density_supplement=True)
    _validate_density_geometry(item, ancillary["density"], record, triaxial=False)
    item.display = _common_display(record, item, request)
    density = item.supplements.get("density", {}).get("values", {})
    item.display["weight_g"] = density.get("MASS_G")
    item.finalise()
    return item


def _triaxial_member(
    record: Mapping[str, Any],
    request: EngineRequest,
    config: Mapping[str, Any],
    inspection: Sequence[Mapping[str, Any]],
    resolver: PhotoResolver,
    ancillary: Mapping[str, Mapping[tuple[str, str, str], list[Mapping[str, Any]]]],
) -> AuditItem:
    item = _new_item("triaxial", record, _source_spec("triaxial", request, config), request, config)
    code = designator(record.get("CODE"))
    if not code and is_internal_control(request):
        configured_prefix = clean_text(config.get("internal_control", {}).get("sample_prefix"))
        code = _internal_triaxial_code_from_identifier(record, configured_prefix)
        if code:
            item.warnings.append(
                f"Triaxial CODE is blank; inferred {code} from internal-control identifier."
            )
    item.duplicate_key = (clean_text(record.get("SAM_ID")).upper(), code)
    geometry = _geometry_three(record)
    peak_kn = as_float(record.get("PEAK_L"))
    strength = peak_kn * 1000.0 / geometry["area_mm2"] if peak_kn and geometry["area_mm2"] else None
    confining = as_float(record.get("CO_PRE"))
    item.calculated.update(geometry)
    item.calculated.update(
        {
            "code": code,
            "confining_pressure_mpa": confining,
            "peak_load_kn": peak_kn,
            "maximum_axial_strength_mpa": strength,
            "max_strength_mpa": strength,
            "test_duration_s": as_float(record.get("TIME_S")),
            "duration_s": as_float(record.get("TIME_S")),
            "poisson_ratio": as_float(record.get("PO_RATIO")),
            "secant_modulus_gpa": as_float(record.get("ESEC")),
            "esec_gpa": as_float(record.get("ESEC")),
            "tangent_modulus_gpa": as_float(record.get("ETAN")),
            "etan_gpa": as_float(record.get("ETAN")),
            "failure_mode": clean_text(record.get("F_TYPE")),
            "sub_sample_id": clean_text(record.get("COMB")),
        }
    )
    if code not in {"A", "B", "C"}:
        item.blockers.append(f"Invalid Triaxial CODE: {code or '<blank>'}.")
    if geometry["height_average_mm"] is None or geometry["diameter_average_mm"] is None:
        item.blockers.append("Triaxial geometry H_1:H_3 and D_1:D_3 is incomplete.")
    if confining is None or confining <= 0:
        item.blockers.append("Triaxial confining pressure CO_PRE must be positive.")
    if peak_kn is None or peak_kn <= 0 or strength is None or strength <= 0:
        item.blockers.append("Triaxial peak load/strength must be positive.")
    if as_float(record.get("TIME_S")) is None or as_float(record.get("TIME_S")) <= 0:
        item.blockers.append("Triaxial TIME_S must be positive.")
    if geometry["height_average_mm"] and geometry["diameter_average_mm"]:
        _formula_check(item, "H_A", record.get("H_A"), geometry["height_average_mm"], config, absolute_tolerance=config["average_absolute_tolerance_mm"])
        _formula_check(item, "D_A", record.get("D_A"), geometry["diameter_average_mm"], config, absolute_tolerance=config["average_absolute_tolerance_mm"])
        _formula_check(item, "AREA", record.get("AREA"), geometry["area_mm2"], config)
        _formula_check(item, "VOL_CM3", record.get("VOL_CM3"), geometry["volume_cm3"], config)
        _formula_check(item, "MAX_STR", record.get("MAX_STR"), strength, config)
    poisson = as_float(record.get("PO_RATIO"))
    if poisson is not None and not (0 <= poisson < 0.5):
        item.warnings.append(f"Poisson ratio outside 0<=v<0.5: {poisson}.")
    _temperature_for_item(item, inspection, request, config)
    photo_key = item.lab_id if is_internal_control(request) else (clean_text(record.get("COMB")) or f"{item.lab_id}{code}")
    _photo_for_item(item, resolver, photo_key)
    _attach_supplements(item, record, ancillary, triaxial=True, internal_control=is_internal_control(request))
    _add_supplement_aliases(item, use_density_supplement=True)
    _validate_density_geometry(item, ancillary["density"], record, triaxial=True)
    item.display = _common_display(record, item, request)
    # Report only the cached value from this specimen's own Excel row.  The
    # separately calculated A/B/C group angle is audit-only and must never be
    # copied into another member's PDF.
    source_phi = as_float(record.get("Friction angel - φ"))
    item.calculated["source_friction_angle_deg"] = source_phi
    item.display["internal_friction_angle"] = source_phi if source_phi is not None else ""
    # V26: Cohesion follows exactly the same rule as the friction angle: only
    # the cached value from this specimen's own Excel row is reported.
    source_c = as_float(_source_cohesion_value(record))
    item.calculated["source_cohesion_mpa"] = source_c
    item.display["cohesion_mpa"] = source_c if source_c is not None else ""
    density = item.supplements.get("density", {}).get("values", {})
    item.display["weight_g"] = density.get("MASS_G")
    item.finalise()
    return item


TRIAXIAL_COHESION_HEADERS = (
    "Cohesion - c", "Cohesion - C", "Cohesion, MPa", "Cohesion (MPa)",
    "Cohesion MPa", "Cohesion", "COHESION", "COH", "C_MPA",
)


def _source_cohesion_value(record: Mapping[str, Any]) -> Any:
    """Return the Triaxial Excel cohesion cell for this row (or None).

    Exact known headers are tried first; otherwise any header containing
    ``cohesion`` (case-insensitive, excluding apparent/residual/audit
    columns) is accepted.
    """

    for name in TRIAXIAL_COHESION_HEADERS:
        if name in record and record.get(name) not in (None, ""):
            return record.get(name)
    for key, value in record.items():
        text = str(key).strip().lower()
        if "cohesion" in text and not any(word in text for word in ("apparent", "residual", "audit")):
            if value not in (None, ""):
                return value
    return None


def audit_triaxial_groups(
    records: Sequence[Mapping[str, Any]],
    request: EngineRequest,
    config: Mapping[str, Any],
    inspection: Sequence[Mapping[str, Any]],
    resolver: PhotoResolver,
    ancillary: Mapping[str, Mapping[tuple[str, str, str], list[Mapping[str, Any]]]],
) -> list[AuditItem]:
    if is_internal_control(request):
        # Internal-control specimens are independent check cylinders at one
        # configured confining pressure (the current 26_07 batch uses CODE B),
        # not a three-pressure Mohr-Coulomb set.  Render one report page per
        # specimen.  Only an angle explicitly present in that specimen's QC
        # worksheet row may appear; the same rule applies to cohesion (V26).
        return [
            _triaxial_member(record, request, config, inspection, resolver, ancillary)
            for record in records
        ]

    by_sample: dict[str, list[Mapping[str, Any]]] = defaultdict(list)
    for record in records:
        by_sample[clean_text(record.get("SAM_ID"))].append(record)
    groups: list[AuditItem] = []
    for sample_id, group_records in by_sample.items():
        members = [_triaxial_member(record, request, config, inspection, resolver, ancillary) for record in group_records]
        first = members[0]
        group = AuditItem(
            test_type="triaxial",
            sample_id=sample_id,
            lab_id=first.lab_id,
            drillhole_id=first.drillhole_id,
            test_date=first.test_date,
            source_file=first.source_file,
            source_sheet=first.source_sheet,
            source_row=min(member.source_row for member in members),
            raw={"member_rows": [member.source_row for member in members]},
            display=dict(first.display),
            duplicate_key=(sample_id.upper(),),
            members=[member.public() for member in members],
        )
        codes = [designator(member.raw.get("CODE")) for member in members]
        if Counter(codes) != Counter({"A": 1, "B": 1, "C": 1}):
            group.blockers.append(f"Triaxial group must contain exactly A/B/C; found {codes}.")
        member_dates = {member.test_date for member in members}
        if len(member_dates) > 1:
            group.blockers.append(f"Triaxial A/B/C test dates differ: {[iso_date(value) for value in sorted(member_dates) if value]}.")
        for member in members:
            group.warnings.extend(f"{designator(member.raw.get('CODE'))}: {note}" for note in member.warnings)
            group.blockers.extend(f"{designator(member.raw.get('CODE'))}: {note}" for note in member.blockers)
        if not group.blockers and len(members) == 3:
            ordered = sorted(members, key=lambda member: member.calculated["confining_pressure_mpa"])
            pressures = [float(member.calculated["confining_pressure_mpa"]) for member in ordered]
            strengths = [float(member.calculated["maximum_axial_strength_mpa"]) for member in ordered]
            if len(set(pressures)) != 3 or any(right <= left for left, right in zip(pressures, pressures[1:])):
                group.blockers.append(f"Triaxial confining pressures must increase and be unique: {pressures}.")
            else:
                slope, intercept, r_squared = linear_regression(pressures, strengths)
                sin_phi = (slope - 1.0) / (slope + 1.0) if slope != -1 else math.nan
                if not math.isfinite(sin_phi) or not (-1.0 <= sin_phi <= 1.0):
                    group.blockers.append(f"Invalid Mohr-Coulomb sin(phi): {sin_phi}.")
                else:
                    phi_rad = math.asin(sin_phi)
                    cohesion = intercept * (1.0 - sin_phi) / (2.0 * math.cos(phi_rad))
                    group.calculated.update(
                        {
                            "regression_slope_A": slope,
                            "regression_intercept_B_mpa": intercept,
                            "regression_r_squared": r_squared,
                            "sin_phi": sin_phi,
                            "friction_angle_deg_audit_only": math.degrees(phi_rad),
                            "cohesion_mpa_audit_only": cohesion,
                            "pdf_friction_angle": "",
                            "pdf_cohesion": "",
                        }
                    )
                    if strengths != sorted(strengths):
                        group.warnings.append("Triaxial strength does not increase with confining pressure.")
                    if r_squared < 0.90:
                        group.warnings.append(f"Triaxial fit R-squared is below 0.90: {r_squared:.4f}.")
                    if cohesion < 0:
                        group.warnings.append(f"Calculated cohesion is negative: {cohesion:.4f} MPa.")
                    phi = math.degrees(phi_rad)
                    if not (0 <= phi < 90):
                        group.warnings.append(f"Calculated friction angle requires review: {phi:.3f} degrees.")
        group.display["internal_friction_angle"] = ""
        group.display["cohesion_mpa"] = ""
        group.finalise()
        groups.append(group)
    return groups


def audit_direct_shear(
    record: Mapping[str, Any],
    request: EngineRequest,
    config: Mapping[str, Any],
    inspection: Sequence[Mapping[str, Any]],
    resolver: PhotoResolver,
    ancillary: Optional[
        Mapping[str, Mapping[tuple[str, str, str], list[Mapping[str, Any]]]]
    ] = None,
) -> AuditItem:
    item = _new_item("direct_shear", record, TEST_SPECS["direct_shear"], request, config)
    item.duplicate_key = (clean_text(record.get("SAM_ID")).upper(),)
    angle = as_float(record.get("JOINT_ANG"))
    diameter_1 = as_float(record.get("DIA_1"))
    diameter_2 = as_float(record.get("DIA_2"))
    diameter = (diameter_1 + diameter_2) / 2.0 if diameter_1 and diameter_2 else None
    cosine = math.cos(math.radians(angle)) if angle is not None else None
    area = math.pi * diameter**2 / (4.0 * cosine) if diameter and cosine and abs(cosine) > 1e-9 else None
    item.calculated.update(
        {
            "joint_angle_deg": angle,
            "tip_angle": angle,
            "roughness": as_float(record.get("JR")),
            "diameter_measurements_mm": [diameter_1, diameter_2],
            "diameter_1_mm": diameter_1,
            "diameter_2_mm": diameter_2,
            "diameter_average_mm": diameter,
            "corrected_cross_section_area_mm2": area,
            "area_mm2": area,
            "stages": [],
        }
    )
    if angle is None or not (0 <= angle < 90) or diameter is None or area is None or area <= 0:
        item.blockers.append("Direct Shear angle/diameters produce an invalid corrected cross-sectional area.")
    else:
        _formula_check(item, "DIA_A", record.get("DIA_A"), diameter, config, absolute_tolerance=config["average_absolute_tolerance_mm"])
        _formula_check(item, "AREA_XSEC", record.get("AREA_XSEC"), area, config)
        if abs(diameter_1 - diameter_2) > 0.50:
            item.warnings.append(f"Direct Shear diameter discrepancy >0.50 mm: {diameter_1}, {diameter_2}.")

    stages: list[dict[str, Any]] = []
    if area:
        for stage in (1, 2, 3):
            normal_load = as_float(record.get(f"N{stage}_LOAD"))
            peak_load = as_float(record.get(f"N{stage}_PEAK_L"))
            residual_load = as_float(record.get(f"N{stage}_RES_L"))
            if normal_load is None and peak_load is None and residual_load is None:
                continue
            if normal_load is None or peak_load is None:
                item.blockers.append(f"Direct Shear stage {stage} has incomplete normal/peak load data.")
                continue
            normal_stress = normal_load / area * 1000.0
            peak_stress = peak_load / area * 1000.0
            residual_stress = residual_load / area * 1000.0 if residual_load is not None else None
            stages.append(
                {
                    "stage": stage,
                    "normal_load_kn": normal_load,
                    "peak_shear_load_kn": peak_load,
                    "residual_shear_load_kn": residual_load,
                    "normal_stress_mpa": normal_stress,
                    "peak_shear_stress_mpa": peak_stress,
                    "residual_shear_stress_mpa": residual_stress,
                }
            )
            item.calculated[f"normal_load_{stage}_kn"] = normal_load
            item.calculated[f"normal_stress_{stage}_mpa"] = normal_stress
            item.calculated[f"peak_shear_{stage}_mpa"] = peak_stress
            item.calculated[f"residual_shear_{stage}_mpa"] = residual_stress
            _formula_check(item, f"N{stage}_PEAK_S", record.get(f"N{stage}_PEAK_S"), peak_stress, config)
            if residual_stress is not None:
                _formula_check(item, f"N{stage}_RES_S", record.get(f"N{stage}_RES_S"), residual_stress, config)
                if residual_load is not None and residual_load > peak_load:
                    item.warnings.append(f"Direct Shear stage {stage} residual load exceeds peak load.")
    item.calculated["stages"] = stages
    if len(stages) < 2:
        item.blockers.append(f"Direct Shear requires at least two complete stages; found {len(stages)}.")
    elif len(stages) == 2:
        note = clean_text(record.get("NOTE")).lower()
        if "бүрэн эвдэрсэн" in note or (("complete" in note or "fully" in note) and "fail" in note):
            item.warnings.append("Documented complete failure after two Direct Shear stages; stage 3 remains blank.")
        else:
            item.blockers.append("Two-stage Direct Shear lacks a documented complete-failure note.")

    if len(stages) >= 2:
        normal_stresses = [stage["normal_stress_mpa"] for stage in stages]
        if any(right <= left for left, right in zip(normal_stresses, normal_stresses[1:])):
            item.blockers.append(f"Direct Shear normal stresses must increase: {normal_stresses}.")
        else:
            peak_stresses = [stage["peak_shear_stress_mpa"] for stage in stages]
            slope, cohesion, r_squared = linear_regression(normal_stresses, peak_stresses)
            peak_angle = math.degrees(math.atan(slope))
            item.calculated.update(
                {
                    "peak_regression_slope": slope,
                    "apparent_cohesion_mpa": cohesion,
                    "peak_shear_angle_deg": peak_angle,
                    "shear_angle_deg": peak_angle,
                    "peak_regression_r_squared": r_squared,
                }
            )
            if cohesion < 0:
                item.warnings.append(f"Direct Shear fitted peak cohesion is negative: {cohesion:.4f} MPa.")
            if r_squared < 0.90:
                item.warnings.append(f"Direct Shear peak fit R-squared below 0.90: {r_squared:.4f}.")
            cached_angle = as_float(record.get("ANG_SH"))
            cached_cohesion = as_float(record.get("APP_CO"))
            if cached_angle is not None and not same_number(cached_angle, peak_angle, 0.005, 0.05):
                item.warnings.append(
                    f"Workbook ANG_SH={cached_angle:.4f} differs from corrected stress-domain angle={peak_angle:.4f}; corrected value used."
                )
            if cached_cohesion is not None and not same_number(cached_cohesion, cohesion, 0.005, 0.01):
                item.warnings.append(
                    f"Workbook APP_CO={cached_cohesion:.4f} differs from corrected stress-domain cohesion={cohesion:.4f}; corrected value used."
                )
            residual_stages = [stage for stage in stages if stage["residual_shear_stress_mpa"] is not None]
            if len(residual_stages) >= 2:
                residual_stresses = [stage["residual_shear_stress_mpa"] for stage in residual_stages]
                residual_x = [stage["normal_stress_mpa"] for stage in residual_stages]
                res_slope, res_cohesion, res_r_squared = linear_regression(residual_x, residual_stresses)
                item.calculated.update(
                    {
                        "residual_regression_slope": res_slope,
                        "residual_cohesion_mpa": res_cohesion,
                        "residual_shear_angle_deg": math.degrees(math.atan(res_slope)),
                        "residual_angle_deg": math.degrees(math.atan(res_slope)),
                        "residual_regression_r_squared": res_r_squared,
                    }
                )

    # Direct Shear uses the same exact specimen-key policy as the mechanical
    # strength reports.  Missing source rows stay blank; ambiguous exact
    # matches remain blockers rather than being guessed.
    if ancillary is not None:
        _attach_supplements(item, record, ancillary)
    _add_supplement_aliases(item, use_density_supplement=True)
    _temperature_for_item(item, inspection, request, config)
    _photo_for_item(item, resolver)
    item.display = _common_display(record, item, request)
    # The authoritative Direct Shear form labels the source sampling/prep date
    # as Moulding Date in addition to Date sampled.
    item.display["moulding_date"] = iso_date(parse_date(record.get("S_DATE")))
    item.finalise()
    return item


def audit_slake(
    record: Mapping[str, Any],
    request: EngineRequest,
    config: Mapping[str, Any],
    inspection: Sequence[Mapping[str, Any]],
    resolver: PhotoResolver,
) -> AuditItem:
    item = _new_item("slake", record, TEST_SPECS["slake"], request, config)
    item.duplicate_key = (clean_text(record.get("SAM_ID")).upper(),)
    mass_c = as_float(record.get("MASS_C"))
    mass_b = as_float(record.get("MASS_B"))
    mass_w1 = as_float(record.get("MASS_W1"))
    mass_w2 = as_float(record.get("MASS_W2"))
    values = [mass_c, mass_b, mass_w1, mass_w2]
    if any(value is None for value in values) or mass_b is None or mass_c is None or mass_b <= mass_c:
        item.blockers.append("Slake mass inputs are incomplete or MASS_B <= MASS_C.")
        id1 = id2 = None
    else:
        denominator = mass_b - mass_c
        id1 = (mass_w1 - mass_c) / denominator * 100.0
        id2 = (mass_w2 - mass_c) / denominator * 100.0
        if not (0 <= id2 <= id1 <= 100):
            item.blockers.append(f"Slake indices violate 0<=Id2<=Id1<=100: Id1={id1:.4f}, Id2={id2:.4f}.")
        if not (mass_c <= mass_w2 <= mass_w1 <= mass_b):
            item.warnings.append("Slake mass sequence is not C<=W2<=W1<=B.")
        _formula_check(item, "INDEX_1", record.get("INDEX_1"), id1, config)
        _formula_check(item, "INDEX_2", record.get("INDEX_2"), id2, config)
    item.calculated.update(
        {
            "mass_c_g": mass_c,
            "mass_b_g": mass_b,
            "mass_g": (mass_b - mass_c) if mass_b is not None and mass_c is not None else None,
            "mass_w1_g": mass_w1,
            "mass_w2_g": mass_w2,
            "durability_index_cycle_1_pct": id1,
            "durability_index_cycle_2_pct": id2,
            "mass_c": mass_c,
            "mass_a": as_float(record.get("MASS_A")),
            "mass_b": mass_b,
            "mass_w1": mass_w1,
            "mass_w2": mass_w2,
            "index_1": id1,
            "index_2": id2,
            "pan_id": record.get("PAN_ID"),
            "water_temperature_c": as_float(record.get("TEMP_W")),
            "durability_type": normalise_roman_type(record.get("DUR_TYPE")),
        }
    )
    water_temp = as_float(record.get("TEMP_W"))
    if water_temp is not None and not (0 < water_temp < 50):
        item.warnings.append(f"Slake water temperature requires review: {water_temp} C.")
    for field_name in ("DUR_TYPE", "TESTED", "CHECKED"):
        if not clean_text(record.get(field_name)):
            item.warnings.append(f"Slake {field_name} is blank.")
    _temperature_for_item(item, inspection, request, config)
    _photo_for_item(item, resolver)
    item.display = _common_display(record, item, request)
    item.display["weight_g"] = item.calculated.get("mass_g")
    item.finalise()
    return item


def audit_moisture_sensitivity(
    record: Mapping[str, Any],
    request: EngineRequest,
    config: Mapping[str, Any],
    inspection: Sequence[Mapping[str, Any]],
    resolver: PhotoResolver,
) -> AuditItem:
    item = _new_item("moisture_sensitivity", record, TEST_SPECS["moisture_sensitivity"], request, config)
    item.duplicate_key = (clean_text(record.get("SAM_ID")).upper(),)
    rules: tuple[tuple[str, set[int]], ...] = (
        ("RATE_W", {0, 1, 3}),
        ("RATE_TALUS", {0, 1, 3}),
        ("RATE_CRACK", {0, 1, 3, 9}),
        ("RATE_BREAK", {0, 2, 6}),
    )
    components: dict[str, Optional[float]] = {}
    for field_name, allowed in rules:
        value = as_float(record.get(field_name))
        components[field_name] = value
        if value is None:
            item.blockers.append(f"Moisture Sensitivity {field_name} is blank/non-numeric.")
        elif value not in allowed:
            item.blockers.append(f"Moisture Sensitivity {field_name}={value} is outside {sorted(allowed)}.")
    calculated_rating = sum(value for value in components.values() if value is not None) if all(value is not None for value in components.values()) else None
    cached_rating = as_float(record.get("RATING"))
    if calculated_rating is not None and not same_number(cached_rating, calculated_rating, 0.0, 1e-9):
        item.blockers.append(f"Moisture Sensitivity RATING mismatch: workbook={cached_rating}, calculated={calculated_rating}.")
    item.calculated.update(
        {
            "rubric_components": components,
            "rating": calculated_rating,
            "rating_scale_min": 0,
            "rating_scale_max": 21,
            "rating_scale_label": "0–21",
            "rate_water": components["RATE_W"],
            "rate_talus": components["RATE_TALUS"],
            "rate_cracking": components["RATE_CRACK"],
            "rate_breaking": components["RATE_BREAK"],
            "water_temperature_c": as_float(record.get("TEMP_W")),
        }
    )
    _temperature_for_item(item, inspection, request, config)
    _photo_for_item(item, resolver)
    item.display = _common_display(record, item, request)
    item.display["rating_scale"] = "0–21"
    item.finalise()
    return item


def mark_duplicates(items: Sequence[AuditItem]) -> None:
    """Block genuine duplicate report keys; NO_RESULT rows remain auditable."""

    by_test_and_key: dict[tuple[str, tuple[str, ...]], list[AuditItem]] = defaultdict(list)
    for item in items:
        # Blank designators are real key components.  Only the base identity
        # is required for duplicate detection.
        if item.duplicate_key and item.duplicate_key[0]:
            by_test_and_key[(item.test_type, item.duplicate_key)].append(item)
    for (test_type, key), duplicates in by_test_and_key.items():
        if len(duplicates) <= 1:
            continue
        rows = [item.source_row for item in duplicates]
        for item in duplicates:
            if item.status != "NO_RESULT":
                item.blockers.append(f"Duplicate {test_type} key {key}; source rows {rows}.")
                item.finalise()


def _request_public(request: EngineRequest) -> dict[str, Any]:
    return {
        "test_types": list(request.test_types),
        "drillhole": request.drillhole,
        "date": iso_date(request.selected_date),
        "month": request.selected_month or "",
        "all_dates": request.all_dates,
        "duplicate_mode": request.duplicate_mode,
        "data_dir": str(request.data_dir),
        "photo_root": str(request.photo_root),
        "output_root": str(request.output_root) if request.output_root else "",
        "qc_name": request.qc_name,
        "qa_name": request.qa_name,
        "report_date": iso_date(request.report_date),
        "report_profile": request.profile,
    }


def _internal_batch_identifier_matches(record: Mapping[str, Any], configured_prefix: str) -> bool:
    """Match monthly QC identifiers without depending on one separator style.

    Historical batches use values such as ``26_07-A-1`` while newer rows use
    ``26_08_A-1``.  The batch token is stable; only the separator immediately
    after it changed.  Check all identifier columns and require a real token
    boundary so an adjacent batch such as ``26_080`` cannot be selected.
    """

    batch_token = re.sub(r"[-_\s]+$", "", clean_text(configured_prefix).upper())
    if not batch_token:
        return False
    pattern = re.compile(rf"^{re.escape(batch_token)}(?:[-_\s]|$)")
    return any(
        bool(pattern.match(clean_text(record.get(field_name)).upper()))
        for field_name in ("SAM_ID", "LAB_ID", "COMB")
    )


def _internal_triaxial_code_from_identifier(record: Mapping[str, Any], configured_prefix: str) -> str:
    """Return an A/B/C code embedded after the internal batch token."""

    batch_token = re.sub(r"[-_\s]+$", "", clean_text(configured_prefix).upper())
    if not batch_token:
        return ""
    pattern = re.compile(rf"^{re.escape(batch_token)}[-_\s]+([ABC])(?:[-_\s]|$)")
    for field_name in ("SAM_ID", "LAB_ID", "COMB"):
        match = pattern.match(clean_text(record.get(field_name)).upper())
        if match:
            return match.group(1)
    return ""


def is_duplicate_record(record: Mapping[str, Any]) -> bool:
    """Read the source's duplicate marker without changing any identifier.

    The main test sheets currently use both ``LAB_ID=..._D`` and ``DUP=D``.
    The optional A/B/C suffix supports duplicate triaxial specimens, such as
    ``..._DA``, if they are entered in later source sheets.
    """
    lab_id = clean_text(record.get("LAB_ID"))
    return bool(re.search(r"_D(?:[ABC])?$", lab_id, re.IGNORECASE)) or designator(record.get("DUP")) == "D"


def duplicate_selected(record: Mapping[str, Any], request: EngineRequest) -> bool:
    if request.duplicate_mode == "all":
        return True
    duplicate = is_duplicate_record(record)
    return duplicate if request.duplicate_mode == "only" else not duplicate


def _record_selected(record: Mapping[str, Any], spec: Mapping[str, Any], request: EngineRequest, config: Mapping[str, Any]) -> bool:
    if not date_selected(parse_date(record.get(spec["date_field"])), request):
        return False
    if is_internal_control(request):
        prefix = clean_text(config.get("internal_control", {}).get("sample_prefix"))
        return _internal_batch_identifier_matches(record, prefix)
    sample_id = clean_text(record.get("SAM_ID"))
    if not sample_id:
        return False
    if request.profile == "other" and not OTHER_SAMPLE_RE.fullmatch(sample_id):
        return False
    return (drillhole_from_record(record).upper() == request.drillhole.upper()
            and duplicate_selected(record, request))


def _count_status(items: Sequence[AuditItem]) -> dict[str, int]:
    counts = Counter(item.status for item in items)
    def page_weight(item: AuditItem) -> int:
        return len(item.members) if item.test_type == "triaxial" and item.members else 1

    return {
        "selected": len(items),
        "pass": counts["PASS"],
        "pass_with_warning": counts["PASS_WITH_WARNING"],
        "blocked": counts["BLOCKED"],
        "no_result": counts["NO_RESULT"],
        "pdf_eligible": sum(page_weight(item) for item in items if item.include_in_pdf),
        "renderable": sum(
            page_weight(item)
            for item in items
            if item.include_in_pdf and item.status != "BLOCKED"
        ),
    }


def _overall_status(counts: Mapping[str, int]) -> str:
    if counts.get("blocked", 0):
        return "BLOCKED"
    if counts.get("pass_with_warning", 0) or counts.get("no_result", 0):
        return "PASS_WITH_WARNING"
    return "PASS"


def preflight(request: Mapping[str, Any], config: Optional[Mapping[str, Any]] = None) -> dict[str, Any]:
    """Read, select and audit all requested reports without writing anything."""

    parsed, merged_config = parse_request(request, config)
    global_warnings: list[str] = []
    inspection = optional_table(parsed.data_dir / "Sample_Inspection.xlsx", "Sample Records", 3, global_warnings)
    internal_config = merged_config.get("internal_control", {}) if is_internal_control(parsed) else {}
    density_sheet = clean_text(internal_config.get("density_sheet")) or "density"
    moisture_sheet = clean_text(internal_config.get("moisture_sheet")) or "MOIST"
    density = optional_table(parsed.data_dir / "02_Density.xlsx", density_sheet, 4, global_warnings)
    moisture = optional_table(parsed.data_dir / "03_Moist.xlsx", moisture_sheet, 4, global_warnings)
    specific_gravity = optional_table(parsed.data_dir / "04_SG.xlsx", "SG", 4, global_warnings)
    for source_rows, sheet_name in ((density, density_sheet), (moisture, moisture_sheet), (specific_gravity, "SG")):
        for source_row in source_rows:
            source_row["_source_sheet"] = sheet_name
    ancillary = {
        "density": _build_ancillary_index(density),
        "moisture": _build_ancillary_index(moisture),
        "specific_gravity": _build_ancillary_index(specific_gravity),
    }
    resolver = PhotoResolver(parsed.photo_root, parsed.drillhole, merged_config, profile=parsed.profile)
    items: list[AuditItem] = []
    source_log: list[dict[str, Any]] = []

    for test_type in parsed.test_types:
        spec = _source_spec(test_type, parsed, merged_config)
        workbook_path = parsed.data_dir / spec["workbook"]
        records, headers = read_table(workbook_path, spec["sheet"], spec["header_row"])
        missing_columns = sorted(_required_columns(test_type, parsed) - set(headers))
        if missing_columns:
            raise EngineError(
                f"{spec['workbook']}/{spec['sheet']} is missing required columns: "
                + ", ".join(missing_columns)
            )
        if is_internal_control(parsed) and test_type in {"tensile", "ucs"} and "SAM_ID" not in headers:
            global_warnings.append(
                f"{spec['workbook']}/{spec['sheet']}: SAM_ID column is absent; "
                "LAB_ID is used as the internal-control sample ID."
            )
        selected = [record for record in records if _record_selected(record, spec, parsed, merged_config)]
        if parsed.all_dates:
            undated = [
                record for record in records
                if clean_text(record.get("SAM_ID"))
                and drillhole_from_record(record).upper() == parsed.drillhole.upper()
                and duplicate_selected(record, parsed)
                and parse_date(record.get(spec["date_field"])) is None
            ]
            if undated:
                source_rows = ", ".join(str(record.get("_row", "?")) for record in undated[:10])
                suffix = "..." if len(undated) > 10 else ""
                global_warnings.append(
                    f"{test_type}: {len(undated)} row(s) for {parsed.drillhole} have no valid test date "
                    f"(Excel row(s) {source_rows}{suffix}); excluded because a dated PDF cannot be assigned."
                )
        source_log.append(
            {
                "test_type": test_type,
                "source_path": str(workbook_path),
                "sheet": spec["sheet"],
                "header_count": len(headers),
                "source_record_count": len(records),
                "selected_row_count": len(selected),
            }
        )
        if not selected:
            global_warnings.append(
                f"{test_type}: no rows selected for {parsed.drillhole} "
                f"{iso_date(parsed.selected_date) or parsed.selected_month or 'all dates'} "
                f"(duplicate mode: {parsed.duplicate_mode})."
            )
            continue
        if test_type == "triaxial":
            items.extend(audit_triaxial_groups(selected, parsed, merged_config, inspection, resolver, ancillary))
        else:
            audit_function = {
                "tensile": lambda row: audit_tensile(row, parsed, merged_config, inspection, resolver, ancillary),
                "ucs": lambda row: audit_ucs(row, parsed, merged_config, inspection, resolver, ancillary),
                "direct_shear": lambda row: audit_direct_shear(
                    row, parsed, merged_config, inspection, resolver, ancillary
                ),
                "slake": lambda row: audit_slake(row, parsed, merged_config, inspection, resolver),
                "moisture_sensitivity": lambda row: audit_moisture_sensitivity(row, parsed, merged_config, inspection, resolver),
            }[test_type]
            items.extend(audit_function(record) for record in selected)

    mark_duplicates(items)
    items.sort(key=lambda item: (item.test_type, item.test_date or date.min, item.source_row, item.sample_id))
    jobs_by_key: dict[tuple[str, str], list[AuditItem]] = defaultdict(list)
    for item in items:
        jobs_by_key[(item.test_type, iso_date(item.test_date))].append(item)
    jobs: list[dict[str, Any]] = []
    for (test_type, test_date), job_items in sorted(jobs_by_key.items()):
        counts = _count_status(job_items)
        jobs.append(
            {
                "test_type": test_type,
                "test_date": test_date,
                "status": _overall_status(counts),
                "counts": counts,
                "items": [item.public() for item in job_items],
            }
        )

    counts = _count_status(items)
    blockers = [
        f"{item.test_type} {item.sample_id or item.lab_id}: {message}"
        for item in items
        for message in item.blockers
    ]
    item_warnings = [
        f"{item.test_type} {item.sample_id or item.lab_id}: {message}"
        for item in items
        for message in item.warnings
    ]
    return {
        "engine_version": ENGINE_VERSION,
        "status": _overall_status(counts),
        "counts": counts,
        "items": [item.public() for item in items],
        "jobs": jobs,
        "logs": {"sources": source_log},
        "warnings": stable_unique(global_warnings + item_warnings),
        "blockers": stable_unique(blockers),
        "request": _request_public(parsed),
        "config": json_safe(merged_config),
        "source_write_performed": False,
    }


__all__ = [
    "AuditItem",
    "DEFAULT_CONFIG",
    "ENGINE_VERSION",
    "EngineError",
    "EngineRequest",
    "PhotoResolver",
    "TemperatureSelection",
    "audit_direct_shear",
    "audit_moisture_sensitivity",
    "audit_slake",
    "audit_tensile",
    "audit_triaxial_groups",
    "audit_ucs",
    "linear_regression",
    "mark_duplicates",
    "parse_date",
    "preflight",
    "select_temperature",
]
