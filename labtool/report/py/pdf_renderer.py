"""A4 PDF renderer for the six Tavan Undes geotechnical laboratory reports.

The module deliberately has no Excel or photo-discovery logic.  It consumes
plain dictionaries prepared by the data/QC layer and only renders pages.  This
keeps the source workbooks read-only and makes the renderer easy to test.

Public API
----------
``render_report(test_type, test_date, records, output_dir, asset_dir, metadata)``
    Render one collision-safe PDF for one test type and date.

``render_grouped_reports(test_type, records, output_dir, asset_dir, metadata)``
    Group records by test date and render one PDF for each date.

Canonical test types are ``tensile``, ``ucs``, ``triaxial``,
``direct_shear``, ``slake`` and ``moisture_sensitivity``.  Missing photographs
never stop rendering; their panel remains present and says
``Photo not available``.  Triaxial friction angle and cohesion (V26) are taken
only from each specimen's own Excel row; absent values remain blank.
"""

from __future__ import annotations

import argparse
import io
import math
import os
import re
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path
from typing import Any, Iterable, Mapping, Sequence

from PIL import Image, ImageDraw, ImageFont, ImageOps
from reportlab.lib.colors import Color, HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


PAGE_W, PAGE_H = A4
LEFT = 36.37
RIGHT = 559.30
LEFT_W = 314.43
RIGHT_X = 360.77
RIGHT_W = 198.53

DARK = HexColor("#156082")
PALE = HexColor("#EAF4FB")
TABLE_HEADER = HexColor("#D7EAF4")
GRID = HexColor("#9ECAE0")
TITLE_BLUE = HexColor("#006D9C")
COMPANY_BLUE = HexColor("#00415E")
MUTED = HexColor("#607D8B")
BODY = HexColor("#17212B")
MISSING_FILL = HexColor("#F5F7F8")

FONT = "NotoSans"
FONT_BOLD = "NotoSans-Bold"
FONT_ITALIC = "NotoSans-Italic"

DEFAULT_METADATA: dict[str, Any] = {
    "client": "ERDENES TAVANTOLGOI JSC",
    "project_name": "Geotechnical Sampling and Testing for Underground Coal Mine",
    "project_location": "Umnugobi aimag Tsogttsetsii soum",
    "testing_machine": "50 C34Z00 - 3000kN",
    "qc": "Baljinnyam.G",
    "qa": "Jamsran.G",
    "revision": "rev 01",
}

TYPE_ALIASES = {
    "5": "tensile",
    "05": "tensile",
    "tensile": "tensile",
    "tensile_strength": "tensile",
    "6": "ucs",
    "06": "ucs",
    "ucs": "ucs",
    "uniaxial": "ucs",
    "uniaxial_strength": "ucs",
    "7": "triaxial",
    "07": "triaxial",
    "triaxial": "triaxial",
    "8": "direct_shear",
    "08": "direct_shear",
    "direct_shear": "direct_shear",
    "shear": "direct_shear",
    "9": "slake",
    "09": "slake",
    "slake": "slake",
    "slake_durability": "slake",
    "10": "moisture_sensitivity",
    "moisture": "moisture_sensitivity",
    "moisture_sensitivity": "moisture_sensitivity",
}

TYPE_SPECS: dict[str, dict[str, Any]] = {
    "tensile": {
        "title": "TENSILE STRENGTH TEST RESULTS /ASTM D3967-23/",
        # The standard remains in the title; the authoritative tensile form's
        # Project Information row is explicitly N/A.
        "method": "N/A",
        "report": "TENSILE STRENGTH",
        "filename": "Tensile_Strength_{date}.pdf",
        "header_top": 37.12,
        "disclaimer_top": 672.42,
        "approval_top": 692.03,
        "photo_labels": ("Before Testing", "After Testing"),
        "internal_testing_machine": "50 C34Z00 - 3000kN",
    },
    "ucs": {
        "title": "UNIAXIAL COMPRESSIVE STRENGTH TEST RESULTS /ASTM D 7012-23/",
        "method": "ASTM D7012-23 C and D",
        "report": "UNIAXIAL COMPRESSIVE STRENGTH",
        # Retain the established on-disk spelling used by the historical
        # Results hierarchy.  The visible report title stays correctly spelt.
        "filename": "Uniaxial_Strenght_{date}.pdf",
        "header_top": 63.64,
        "disclaimer_top": 698.94,
        "approval_top": 718.55,
        "photo_labels": ("Before Testing", "After Testing"),
        "internal_testing_machine": "50 C34700 - 3000kN",
    },
    "triaxial": {
        "title": "TRIAXIAL STRENGTH TEST RESULTS /ASTM D7012-23/",
        "method": "ASTM D7012 A and B",
        "report": "TRIAXIAL STRENGTH",
        "filename": "Triaxial Testing_{date}.pdf",
        "header_top": 25.50,
        "disclaimer_top": 680.79,
        "approval_top": 693.81,
        "photo_labels": ("Before Testing", "After Testing"),
        "internal_testing_machine": "50 C34700 - 3000kN",
    },
    "direct_shear": {
        "title": "ROCK DIRECT SHEAR STRENGTH TEST RESULTS /ASTM D 5607-16/",
        "method": "ASTM D5607",
        "report": "DIRECT SHEAR",
        "filename": "Direct_Shear_{date_us}.pdf",
        "header_top": 15.00,
        "disclaimer_top": 665.60,
        "approval_top": 683.22,
        "photo_labels": ("Before Testing", "After Testing"),
    },
    "slake": {
        "title": "SLAKE DURABILITY TEST RESULTS /ASTM D4644-16/",
        "method": "ASTM D4644-16",
        "report": "SLAKE DURABILITY",
        "filename": "Slake_durability_{date}.pdf",
        "header_top": 16.00,
        "disclaimer_top": 629.98,
        "approval_top": 643.00,
        "photo_labels": ("Before Testing", "After Testing - Cycle 1", "After Testing - Cycle 2"),
    },
    "moisture_sensitivity": {
        "title": "MOISTURE SENSITIVITY TEST RESULTS /CMRR/",
        "method": "CMRR",
        "report": "MOISTURE SENSITIVITY",
        "filename": "Moisture_Sensitivity_{date}.pdf",
        "header_top": 37.12,
        "disclaimer_top": 651.62,
        "approval_top": 676.67,
        "photo_labels": ("Sample before submersion", "Sample submerged", "Sample after submersion"),
    },
}

# Photo geometry measured from the authoritative reference PDFs.  The large
# bordered right panels stay in place, while each photo itself is centred in
# the exact landscape/portrait rectangle used by the laboratory templates.
PHOTO_LAYOUTS: dict[str, dict[str, Any]] = {
    "tensile": {
        "bars": (124.88, 395.49),
        "bar_h": 13.85,
        "images": ((363.59, 202.24, 195.0, 129.75), (363.59, 472.84, 195.0, 129.75)),
        "last_bottom": 666.09,
    },
    "ucs": {
        "bars": (151.40, 422.01),
        "bar_h": 13.85,
        "images": ((385.04, 181.13, 150.0, 225.0), (385.04, 451.73, 150.0, 225.0)),
        "last_bottom": 692.00,
    },
    "triaxial": {
        "bars": (113.26, 396.76),
        "bar_h": 20.50,
        "images": ((381.29, 147.14, 157.5, 236.25), (381.29, 430.64, 157.5, 236.25)),
        "last_bottom": 680.27,
    },
    "direct_shear": {
        "bars": (102.76, 382.01),
        "bar_h": 13.85,
        "images": ((377.26, 125.56, 165.0, 247.5), (377.26, 404.82, 165.0, 247.5)),
        "last_bottom": 661.27,
    },
    "slake": {
        "bars": (103.76, 270.71, 437.66),
        "bar_h": 17.70,
        "images": (
            (363.59, 131.21, 195.0, 129.75),
            (363.59, 298.16, 195.0, 129.75),
            (363.59, 465.11, 195.0, 129.75),
        ),
        "last_bottom": 604.61,
    },
    "moisture_sensitivity": {
        "bars": (124.88, 296.53, 468.18),
        "bar_h": 17.23,
        "images": (
            (363.59, 154.44, 195.0, 129.75),
            (363.59, 326.09, 195.0, 129.75),
            (363.59, 497.74, 195.0, 129.75),
        ),
        "last_bottom": 639.82,
    },
}

DISCLAIMER = (
    "The test results apply exclusively to the sample provided by the client and the test "
    "results cannot be copied, used or multiplied at all."
)


def _canonical_type(test_type: str) -> str:
    key = str(test_type).strip().lower().replace("-", "_").replace(" ", "_")
    if key not in TYPE_ALIASES:
        raise ValueError(f"Unsupported test type: {test_type!r}")
    return TYPE_ALIASES[key]


def _font_candidates(asset_dir: Path, filename: str) -> list[Path]:
    return [
        asset_dir / "fonts" / filename,
        asset_dir / filename,
        Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts" / filename,
        Path(r"C:\Windows\Fonts") / filename,
    ]


def _register_fonts(asset_dir: Path) -> None:
    if FONT in pdfmetrics.getRegisteredFontNames():
        return
    wanted = {
        FONT: "NotoSans-Regular.ttf",
        FONT_BOLD: "NotoSans-Bold.ttf",
        FONT_ITALIC: "NotoSans-Italic.ttf",
    }
    missing: list[str] = []
    for name, filename in wanted.items():
        path = next((p for p in _font_candidates(asset_dir, filename) if p.is_file()), None)
        if path is None:
            missing.append(filename)
        else:
            pdfmetrics.registerFont(TTFont(name, str(path)))
    if missing:
        raise FileNotFoundError(
            "Noto Sans font files are required for reliable Mongolian text: " + ", ".join(missing)
        )


def _as_mapping(value: Any) -> Mapping[str, Any]:
    return value if isinstance(value, Mapping) else {}


def _walk(record: Mapping[str, Any], dotted: str) -> Any:
    value: Any = record
    for part in dotted.split("."):
        if not isinstance(value, Mapping) or part not in value:
            return None
        value = value[part]
    return value


def _value(record: Mapping[str, Any], *keys: str, default: Any = "") -> Any:
    """Return the first non-blank value, searching common nested engine maps."""

    containers = [record]
    for name in ("display", "calculated", "raw", "supplements", "temperature"):
        candidate = record.get(name)
        if isinstance(candidate, Mapping):
            containers.append(candidate)
    for key in keys:
        if "." in key:
            candidate = _walk(record, key)
            if candidate is not None and candidate != "" and not isinstance(candidate, Mapping):
                return candidate
        for container in containers:
            for variant in (key, key.upper(), key.lower()):
                if variant in container:
                    candidate = container[variant]
                    # Supplement provenance is intentionally retained in the
                    # audit data, but a nested source map is not a report
                    # value.  Treat it as absent so incomplete-data PDFs show
                    # a blank cell instead of a JSON-like dictionary.
                    if candidate is not None and candidate != "" and not isinstance(candidate, Mapping):
                        return candidate
    return default


def _number(value: Any, decimals: int | None = None, blank_zero: bool = False) -> str:
    if value is None or value == "":
        return ""
    try:
        n = float(value)
    except (TypeError, ValueError):
        return str(value)
    if not math.isfinite(n):
        return ""
    if blank_zero and abs(n) < 1e-12:
        return ""
    if decimals is None:
        text = f"{n:,.4f}".rstrip("0").rstrip(".")
    else:
        text = f"{n:,.{decimals}f}"
    return text


def _to_date(value: Any) -> date | None:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if value is None or value == "":
        return None
    text = str(value).strip()
    for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%d %b, %Y", "%d %B, %Y", "%m/%d/%Y"):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            pass
    return None


def _date_text(value: Any) -> str:
    parsed = _to_date(value)
    if parsed:
        return f"{parsed.day} {parsed.strftime('%b')}, {parsed.year}"
    return "" if value is None else str(value)


def _report_date_text(value: Any) -> str:
    parsed = _to_date(value) or date.today()
    return parsed.strftime("%Y.%m.%d")


def _interval(record: Mapping[str, Any]) -> str:
    explicit = _value(record, "interval", "interval_text")
    if explicit:
        return str(explicit)
    start = _value(record, "from_m", "from", "FROM")
    end = _value(record, "to_m", "to", "TO")
    thick = _value(record, "thickness_m", "thk", "THK")
    if start == "" and end == "":
        return ""
    text = f"{_number(start)} → {_number(end)}"
    if thick != "":
        text += f"  THK {_number(thick)}"
    return text


def _top_y(top: float) -> float:
    return PAGE_H - top


def _draw_rect(c: Canvas, x: float, top: float, w: float, h: float, *, fill=None, stroke=GRID, line=0.375) -> None:
    c.saveState()
    c.setLineWidth(line)
    c.setStrokeColor(stroke)
    if fill is not None:
        c.setFillColor(fill)
        fill_flag = 1
    else:
        fill_flag = 0
    c.rect(x, PAGE_H - top - h, w, h, stroke=1, fill=fill_flag)
    c.restoreState()


def _wrap_lines(text: Any, font: str, size: float, max_width: float, max_lines: int = 3) -> list[str]:
    raw = "" if text is None else str(text)
    if not raw:
        return [""]
    words = raw.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = word if not current else f"{current} {word}"
        if pdfmetrics.stringWidth(trial, font, size) <= max_width:
            current = trial
            continue
        if current:
            lines.append(current)
            current = word
        else:
            # Long IDs are deliberately split only when they cannot fit.
            chunk = ""
            for char in word:
                if pdfmetrics.stringWidth(chunk + char, font, size) <= max_width:
                    chunk += char
                else:
                    lines.append(chunk)
                    chunk = char
            current = chunk
        if len(lines) >= max_lines:
            break
    if current and len(lines) < max_lines:
        lines.append(current)
    if len(lines) == max_lines and words and " ".join(lines) != raw:
        while lines[-1] and pdfmetrics.stringWidth(lines[-1] + "…", font, size) > max_width:
            lines[-1] = lines[-1][:-1]
        lines[-1] += "…"
    return lines or [""]


def _draw_cell_text(
    c: Canvas,
    text: Any,
    x: float,
    top: float,
    w: float,
    h: float,
    *,
    font: str = FONT,
    size: float = 7.7,
    color=BODY,
    align: str = "left",
    pad: float = 4.0,
    max_lines: int = 3,
) -> None:
    lines = _wrap_lines(text, font, size, max(1.0, w - 2 * pad), max_lines=max_lines)
    leading = size * 1.18
    total = leading * len(lines)
    first_baseline = PAGE_H - top - (h - total) / 2 - size * 0.86
    c.saveState()
    c.setFillColor(color)
    c.setFont(font, size)
    for index, line in enumerate(lines):
        y = first_baseline - index * leading
        if align == "center":
            c.drawCentredString(x + w / 2, y, line)
        elif align == "right":
            c.drawRightString(x + w - pad, y, line)
        else:
            c.drawString(x + pad, y, line)
    c.restoreState()


def _section_bar(c: Canvas, top: float, label: str, *, x: float = LEFT, w: float = LEFT_W, h: float = 14.0) -> float:
    _draw_rect(c, x, top, w, h, fill=DARK, stroke=DARK)
    _draw_cell_text(c, label, x, top, w, h, font=FONT_BOLD, size=6.8, color=white, pad=5)
    return top + h


def _two_col_rows(
    c: Canvas,
    top: float,
    rows: Sequence[tuple[Any, Any]],
    *,
    x: float = LEFT,
    w: float = LEFT_W,
    split: float = 133.68,
    heights: float | Sequence[float] = 14.2,
    label_size: float = 6.6,
    value_size: float = 7.8,
) -> float:
    hs = [float(heights)] * len(rows) if isinstance(heights, (int, float)) else list(heights)
    for (label, value), h in zip(rows, hs):
        _draw_rect(c, x, top, split, h, fill=PALE)
        _draw_rect(c, x + split, top, w - split, h)
        _draw_cell_text(c, label, x, top, split, h, font=FONT_BOLD, size=label_size, color=COMPANY_BLUE)
        _draw_cell_text(c, value, x + split, top, w - split, h, size=value_size, align="center")
        top += h
    return top


def _grid_rows(
    c: Canvas,
    top: float,
    rows: Sequence[Sequence[Any]],
    widths: Sequence[float],
    *,
    x: float = LEFT,
    heights: float | Sequence[float] = 14.2,
    label_columns: set[int] | None = None,
    header_rows: set[int] | None = None,
    sizes: Sequence[float] | None = None,
    header_fill=None,
    header_color=None,
) -> float:
    label_columns = label_columns or set()
    header_rows = header_rows or set()
    hs = [float(heights)] * len(rows) if isinstance(heights, (int, float)) else list(heights)
    for row_index, (row, h) in enumerate(zip(rows, hs)):
        cursor = x
        for col_index, (value, width) in enumerate(zip(row, widths)):
            is_header = row_index in header_rows
            is_label = col_index in label_columns
            fill = (header_fill or DARK) if is_header else (PALE if is_label else None)
            stroke = DARK if is_header and header_fill is None else GRID
            _draw_rect(c, cursor, top, width, h, fill=fill, stroke=stroke)
            font = FONT_BOLD if (is_header or is_label) else FONT
            color = (header_color or white) if is_header else (COMPANY_BLUE if is_label else BODY)
            size = (sizes[col_index] if sizes else (6.4 if is_label else 7.4))
            _draw_cell_text(c, value, cursor, top, width, h, font=font, size=size, color=color, align="center" if not is_label or is_header else "left")
            cursor += width
        top += h
    return top


def _subsection_bar(c: Canvas, top: float, label: str, *, h: float = 11.0) -> float:
    """Draw a compact secondary heading without competing with section bars."""

    _draw_rect(c, LEFT, top, LEFT_W, h, fill=TABLE_HEADER, stroke=GRID)
    _draw_cell_text(
        c, label, LEFT, top, LEFT_W, h,
        font=FONT_BOLD, size=5.9, color=COMPANY_BLUE, pad=5,
    )
    return top + h


def _metric_cards(c: Canvas, top: float, metrics: Sequence[tuple[Any, Any]], *, h: float = 26.0) -> float:
    """Render three balanced label/value cards for compact specimen properties."""

    label_h = 12.0
    widths = [LEFT_W / len(metrics)] * len(metrics)
    widths[-1] = LEFT_W - sum(widths[:-1])
    cursor = LEFT
    for (label, value), width in zip(metrics, widths):
        _draw_rect(c, cursor, top, width, label_h, fill=PALE, stroke=GRID)
        _draw_rect(c, cursor, top + label_h, width, h - label_h, stroke=GRID)
        _draw_cell_text(
            c, label, cursor, top, width, label_h,
            font=FONT_BOLD, size=5.7, color=COMPANY_BLUE, align="center", pad=2,
        )
        _draw_cell_text(
            c, value, cursor, top + label_h, width, h - label_h,
            font=FONT, size=7.4, color=BODY, align="center", pad=2,
        )
        cursor += width
    return top + h


def _draw_tracked_words(
    c: Canvas,
    words: Sequence[str],
    *,
    center_x: float,
    baseline_y: float,
    font: str,
    size: float,
    letter_gap: float,
    target_width: float,
    color,
) -> None:
    glyph_width = sum(pdfmetrics.stringWidth(char, font, size) for word in words for char in word)
    internal_gaps = sum(max(0, len(word) - 1) for word in words) * letter_gap
    word_gap = max(letter_gap, (target_width - glyph_width - internal_gaps) / max(1, len(words) - 1))
    width = glyph_width + internal_gaps + word_gap * (len(words) - 1)
    x = center_x - width / 2
    c.saveState()
    c.setFillColor(color)
    c.setFont(font, size)
    for word_index, word in enumerate(words):
        for char_index, char in enumerate(word):
            c.drawString(x, baseline_y, char)
            x += pdfmetrics.stringWidth(char, font, size)
            if char_index < len(word) - 1:
                x += letter_gap
        if word_index < len(words) - 1:
            x += word_gap
    c.restoreState()


def _asset(asset_dir: Path, *names: str) -> Path | None:
    for name in names:
        path = asset_dir / name
        if path.is_file():
            return path
    return None


def _draw_contain_image(c: Canvas, path: Path, x: float, top: float, w: float, h: float, *, mask: Any = "auto") -> None:
    with Image.open(path) as source:
        iw, ih = source.size
    scale = min(w / iw, h / ih)
    dw, dh = iw * scale, ih * scale
    c.drawImage(ImageReader(str(path)), x + (w - dw) / 2, PAGE_H - top - (h + dh) / 2, width=dw, height=dh, preserveAspectRatio=True, mask=mask)


def _draw_header(c: Canvas, test_type: str, record: Mapping[str, Any], asset_dir: Path) -> float:
    spec = TYPE_SPECS[test_type]
    top = float(spec["header_top"])
    mnas = _asset(asset_dir, "MNAS 17025.jpg", "mnas_logo.jpg")
    tavan = _asset(asset_dir, "logo 2.jpg", "tavan_undes_mark.jpg")
    if mnas:
        c.drawImage(ImageReader(str(mnas)), 36.00, PAGE_H - top - 56.25, width=37.50, height=56.25, preserveAspectRatio=False)
    if tavan:
        # Exact reference box requested by the user: 56.25 x 48.75 pt.
        c.drawImage(ImageReader(str(tavan)), 503.05, PAGE_H - (top + 3.75) - 48.75, width=56.25, height=48.75, preserveAspectRatio=False)

    center = PAGE_W / 2
    _draw_tracked_words(
        c,
        ("TAVAN", "UNDES", "LLC"),
        center_x=center,
        baseline_y=PAGE_H - (top + 16.82) - 12.8,
        font=FONT_BOLD,
        size=16,
        letter_gap=4.0,
        target_width=195.52,
        color=COMPANY_BLUE,
    )
    _draw_tracked_words(
        c,
        ("GEOTECHNICAL", "ACCREDITED", "LABORATORY"),
        center_x=center,
        baseline_y=PAGE_H - (top + 37.22) - 6.6,
        font=FONT_BOLD,
        size=8,
        letter_gap=6.0,
        target_width=360.68,
        color=TITLE_BLUE,
    )
    c.saveState()
    c.setFillColor(BODY)
    c.setFont(FONT_BOLD, 8)
    c.drawCentredString(center, PAGE_H - (top + 62.15) - 6.8, spec["title"])
    c.setStrokeColor(TITLE_BLUE)
    c.setLineWidth(1.75)
    rule_top = top + 72.02
    c.line(34.55, PAGE_H - rule_top, 560.75, PAGE_H - rule_top)
    c.restoreState()

    sample_id = str(_value(record, "sample_id", "sam_id", "SAM_ID"))
    c.saveState()
    c.setFont(FONT, 5.2)
    c.setFillColor(MUTED)
    prefix = f"REPORT  {spec['report']} -"
    sample_width = pdfmetrics.stringWidth(sample_id, FONT_BOLD, 5.2)
    c.drawRightString(RIGHT - sample_width, PAGE_H - (rule_top + 10.5), prefix)
    c.setFont(FONT_BOLD, 5.2)
    c.setFillColor(COMPANY_BLUE)
    c.drawRightString(RIGHT, PAGE_H - (rule_top + 10.5), sample_id)
    c.restoreState()
    return rule_top + 15.74


def _project_rows(test_type: str, r: Mapping[str, Any], meta: Mapping[str, Any], spec: Mapping[str, Any]) -> list[tuple[str, Any]]:
    common = [
        ("Client", _value(r, "client", default=meta.get("client"))),
        ("Project name", _value(r, "project_name", default=meta.get("project_name"))),
        ("Project location", _value(r, "project_location", default=meta.get("project_location"))),
        ("Method", _value(r, "method", default=spec["method"])),
    ]
    if test_type in {"tensile", "ucs", "triaxial", "direct_shear"}:
        internal_machine = spec.get("internal_testing_machine") if meta.get("report_profile") == "internal_control" else None
        common.append(
            (
                "Testing Machine",
                _value(r, "testing_machine", default=internal_machine or meta.get("testing_machine")),
            )
        )
    common.append(("Drillhole ID", _value(r, "drillhole_id", "hole_id", "Hole ID", "HOLE_ID")))
    if test_type == "direct_shear":
        mould = _value(r, "moulding_date", "molding_date", "sample_date", "s_date", "S_DATE")
        common.extend(
            [
                ("Moulding Date", _date_text(mould)),
                ("Date of testing", _date_text(_value(r, "test_date", "t_date", "T_DATE", "TEST_DATE"))),
                ("Date sampled", _date_text(_value(r, "sample_date", "s_date", "S_DATE"))),
                ("Tested by", _value(r, "tested_by", "tested", "TESTED")),
            ]
        )
    else:
        common.extend(
            [
                ("Date sampled", _date_text(_value(r, "sample_date", "s_date", "S_DATE"))),
                ("Date of testing", _date_text(_value(r, "test_date", "t_date", "T_DATE", "TEST_DATE"))),
                ("Tested by", _value(r, "tested_by", "tested", "TESTED")),
            ]
        )
    if test_type != "direct_shear":
        common.append(("Room 1 Temperature. (°C)", _number(_value(r, "room_temperature", "temperature_c", "temperature", "ROOM_TEMP"))))
    if test_type in {"tensile", "ucs", "triaxial"}:
        common.append(("Loading speed (MPa/sec)", _number(_value(r, "loading_speed", "load", "LOAD"))))
    return common


def _sample_rows(test_type: str, r: Mapping[str, Any]) -> list[tuple[str, Any]]:
    rows = [
        ("Sample ID", _value(r, "sample_id", "sam_id", "SAM_ID")),
        ("Lab Sample ID", _value(r, "lab_id", "LAB_ID")),
    ]
    # Moisture Sensitivity's established form places Interval before
    # Lithology; the other sample forms place Lithology first.
    if test_type == "moisture_sensitivity":
        rows.append(("Interval (m)", _interval(r)))
        rows.append(("Lithology", _value(r, "lithology", "lith", "LITH")))
    else:
        if test_type not in {"slake"}:
            rows.append(("Lithology", _value(r, "lithology", "lith", "LITH")))
        rows.append(("Interval (m)", _interval(r)))
    if test_type != "direct_shear":
        rows.append(("Weight (g)", _number(_value(r, "weight_g", "mass_g", "MASS_G"))))
    return rows


def _draw_dimensions(c: Canvas, top: float, r: Mapping[str, Any]) -> float:
    top = _section_bar(c, top, "DIMENSIONS")
    hvals = [_value(r, f"h_{i}", f"H_{i}") for i in (1, 2, 3)]
    dvals = [_value(r, f"d_{i}", f"D_{i}") for i in (1, 2, 3)]
    havg = _value(r, "height_avg", "h_a", "H_A")
    davg = _value(r, "diameter_avg", "d_a", "D_A")
    widths = (58.0, 64.1, 63.8, 63.0, 65.53)
    rows = [
        ("Measurement", "1", "2", "3", "Average, mm"),
        ("Height, mm", _number(hvals[0], 2), _number(hvals[1], 2), _number(hvals[2], 2), _number(havg, 2)),
        ("Diameter, mm", _number(dvals[0], 2), _number(dvals[1], 2), _number(dvals[2], 2), _number(davg, 2)),
    ]
    top = _grid_rows(c, top, rows, widths, heights=(13.0, 14.0, 14.0), label_columns={0}, header_rows={0})
    top += 7.0
    metrics = [
        ("Ratio h/d", _number(_value(r, "ratio_hd", "h_d", "H_D"), 2)),
        ("Area mm²", _number(_value(r, "area_mm2", "area", "AREA"), 2)),
        ("Volume cm³", _number(_value(r, "volume_cm3", "vol_cm3", "VOL_CM3"), 2)),
    ]
    widths2 = (49.5, 49.5, 55.0, 55.0, 53.0, 52.43)
    top = _grid_rows(c, top, [(a, b, d, e, f, g) for (a, b), (d, e), (f, g) in [metrics]], widths2, heights=14.0, label_columns={0, 2, 4})
    return top


def _result_pairs(c: Canvas, top: float, title: str, pairs: Sequence[tuple[Any, Any, Any, Any]], *, heights: float | Sequence[float] = 18.0) -> float:
    top = _section_bar(c, top, title)
    widths = (79.0, 79.0, 75.0, 81.43)
    return _grid_rows(c, top, pairs, widths, heights=heights, label_columns={0, 2}, sizes=(6.15, 7.4, 6.15, 7.4))


def _comment_text(r: Mapping[str, Any]) -> str:
    """Keep the visible PDF Comment cell blank by laboratory instruction.

    The detailed temperature selection, supplemental-source provenance and QC
    notes remain in the JSON audit log.  They are intentionally not repeated
    in the client-facing PDF Comment field.
    """

    del r
    return ""


def _draw_comment(c: Canvas, top: float, r: Mapping[str, Any], bottom: float) -> float:
    top = _section_bar(c, top, "Comment")
    # Respect the per-template disclaimer boundary.  Triaxial has a compact
    # comment area; forcing a 24 pt minimum made its bottom border cross the
    # disclaimer after provenance text was added.
    h = max(0.0, bottom - top)
    _draw_rect(c, LEFT, top, LEFT_W, h)
    _draw_cell_text(c, _comment_text(r), LEFT, top, LEFT_W, h, size=6.8, max_lines=7)
    return top + h


def _photo_value(value: Any) -> Path | None:
    if isinstance(value, Mapping):
        if not value.get("available", True):
            return None
        value = value.get("path")
    return Path(str(value)) if value else None


def _slot_number(value: Any) -> int | None:
    if isinstance(value, int):
        return value
    text = str(value or "").strip().lower()
    match = re.search(r"(?:slot|photo|stage|cycle)?[_ -]?(\d+)$", text)
    return int(match.group(1)) if match else None


def _semantic_slot(test_type: str, value: Any) -> int | None:
    numeric = _slot_number(value)
    if numeric is not None:
        return numeric
    key = str(value or "").strip().lower().replace("-", "_").replace(" ", "_")
    aliases: dict[str, int]
    if test_type == "slake":
        aliases = {
            "before": 1,
            "before_testing": 1,
            "cycle1": 2,
            "cycle_1": 2,
            "after_cycle1": 2,
            "after_cycle_1": 2,
            "cycle2": 3,
            "cycle_2": 3,
            "after_cycle2": 3,
            "after_cycle_2": 3,
        }
    elif test_type == "moisture_sensitivity":
        aliases = {
            "before": 1,
            "before_submersion": 1,
            "submerged": 2,
            "during": 2,
            "after": 3,
            "after_submersion": 3,
        }
    else:
        aliases = {
            "before": 1,
            "before_testing": 1,
            "after": 2,
            "after_testing": 2,
        }
    return aliases.get(key)


def _photo_paths(record: Mapping[str, Any], test_type: str) -> list[Path | None]:
    """Return photos in semantic stage order, independent of dict insertion."""

    photos = record.get("photos")
    if isinstance(photos, Mapping):
        expected = {
            "tensile": (
                ("before", "before_testing", "photo_before", "photo_1", "slot_1", "1"),
                ("after", "after_testing", "photo_after", "photo_2", "slot_2", "2"),
            ),
            "ucs": (
                ("before", "before_testing", "photo_before", "photo_1", "slot_1", "1"),
                ("after", "after_testing", "photo_after", "photo_2", "slot_2", "2"),
            ),
            "triaxial": (
                ("before", "before_testing", "photo_before", "photo_1", "slot_1", "1"),
                ("after", "after_testing", "photo_after", "photo_2", "slot_2", "2"),
            ),
            "direct_shear": (
                ("before", "before_testing", "photo_before", "photo_1", "slot_1", "1"),
                ("after", "after_testing", "photo_after", "photo_2", "slot_2", "2"),
            ),
            "slake": (
                ("before", "before_testing", "photo_before", "photo_1", "slot_1", "1"),
                ("cycle1", "cycle_1", "after_cycle1", "after_cycle_1", "photo_2", "slot_2", "2"),
                ("cycle2", "cycle_2", "after_cycle2", "after_cycle_2", "photo_3", "slot_3", "3"),
            ),
            "moisture_sensitivity": (
                ("before", "before_submersion", "photo_before", "photo_1", "slot_1", "1"),
                ("submerged", "during", "photo_submerged", "photo_2", "slot_2", "2"),
                ("after", "after_submersion", "photo_after", "photo_3", "slot_3", "3"),
            ),
        }[test_type]
        normalized = {str(key).strip().lower(): value for key, value in photos.items()}
        return [
            _photo_value(next((normalized[key] for key in aliases if key in normalized), None))
            for aliases in expected
        ]
    if isinstance(photos, Sequence) and not isinstance(photos, (str, bytes)):
        if all(isinstance(value, Mapping) for value in photos):
            positioned: dict[int, Path | None] = {}
            unpositioned: list[Path | None] = []
            for value in photos:
                assert isinstance(value, Mapping)
                slot = _semantic_slot(
                    test_type,
                    value.get("slot", value.get("stage", value.get("name", value.get("label")))),
                )
                if slot is None:
                    unpositioned.append(_photo_value(value))
                else:
                    positioned[slot] = _photo_value(value)
            count = len(TYPE_SPECS[test_type]["photo_labels"])
            if positioned:
                return [positioned.get(i) for i in range(1, count + 1)]
            return unpositioned
        return [_photo_value(value) for value in photos]
    result = []
    for key in ("photo_before", "photo_after", "photo_1", "photo_2", "photo_3"):
        value = _value(record, key)
        if value:
            result.append(Path(str(value)))
    return result


def _contained_reader(path: Path, width_pt: float, height_pt: float) -> ImageReader:
    """Return a high-quality full image letterboxed to the reference rectangle."""

    with Image.open(path) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
        # 225 dpi is crisp at print size while avoiding very large PDFs.
        target_px = (max(32, round(width_pt / 72 * 225)), max(32, round(height_pt / 72 * 225)))
        image.thumbnail(target_px, Image.Resampling.LANCZOS)
        framed = Image.new("RGB", target_px, "white")
        framed.paste(image, ((target_px[0] - image.width) // 2, (target_px[1] - image.height) // 2))
        buffer = io.BytesIO()
        framed.save(buffer, format="JPEG", quality=90, optimize=True, progressive=True)
        buffer.seek(0)
        return ImageReader(buffer)


def _draw_photo_panel(
    c: Canvas,
    label: str,
    path: Path | None,
    bar_top: float,
    bar_h: float,
    panel_bottom: float,
    image_rect: Sequence[float],
) -> None:
    _section_bar(c, bar_top, label, x=RIGHT_X, w=RIGHT_W, h=bar_h)
    panel_top = bar_top + bar_h
    panel_h = panel_bottom - panel_top
    _draw_rect(c, RIGHT_X, panel_top, RIGHT_W, panel_h)
    ix, itop, iw, ih = map(float, image_rect)
    valid = path is not None and path.is_file()
    if valid:
        try:
            c.drawImage(_contained_reader(path, iw, ih), ix, PAGE_H - itop - ih, width=iw, height=ih, preserveAspectRatio=False)
            return
        except Exception:
            valid = False
    if not valid:
        _draw_rect(c, ix, itop, iw, ih, fill=MISSING_FILL, stroke=HexColor("#D9E1E5"), line=0.3)
        c.saveState()
        c.setFillColor(HexColor("#90A4AE"))
        c.setFont(FONT_ITALIC, 7)
        c.drawCentredString(ix + iw / 2, PAGE_H - itop - ih / 2 - 2.5, "Photo not available")
        c.restoreState()


def _draw_photos(c: Canvas, test_type: str, record: Mapping[str, Any], body_top: float) -> None:
    del body_top  # geometry comes directly from the authoritative per-type template
    paths = _photo_paths(record, test_type)
    labels = TYPE_SPECS[test_type]["photo_labels"]
    layout = PHOTO_LAYOUTS[test_type]
    bars = layout["bars"]
    images = layout["images"]
    for index, label in enumerate(labels):
        panel_bottom = bars[index + 1] if index + 1 < len(bars) else layout["last_bottom"]
        _draw_photo_panel(
            c,
            label,
            paths[index] if index < len(paths) else None,
            bars[index],
            layout["bar_h"],
            panel_bottom,
            images[index],
        )


def _draw_disclaimer_and_approval(
    c: Canvas,
    test_type: str,
    record: Mapping[str, Any],
    meta: Mapping[str, Any],
    asset_dir: Path,
    page_num: int,
) -> None:
    spec = TYPE_SPECS[test_type]
    disc_top = float(spec["disclaimer_top"])
    disc_h = 12.9
    _draw_rect(c, LEFT, disc_top, RIGHT - LEFT, disc_h)
    _draw_cell_text(c, DISCLAIMER, LEFT, disc_top, RIGHT - LEFT, disc_h, size=5.2, pad=4, max_lines=1)

    top = float(spec["approval_top"])
    total_w = RIGHT - LEFT
    col_w = total_w / 3
    header_h, name_h, body_h = 14.0, 14.0, 43.0
    labels = ("CHECKED BY (QC)", "REVIEWED BY (QA)", "PREPARED BY")
    names = (
        _value(record, "qc", "checked_by", "checked", "CHECKED", default=meta.get("qc", "")),
        _value(record, "qa", "reviewed_by", default=meta.get("qa", "")),
        "",
    )
    for index in range(3):
        x = LEFT + index * col_w
        _draw_rect(c, x, top, col_w, header_h, fill=DARK, stroke=white, line=0.3)
        _draw_cell_text(c, labels[index], x, top, col_w, header_h, font=FONT_BOLD, size=6.2, color=white, align="center")
        _draw_rect(c, x, top + header_h, col_w, name_h, fill=PALE)
        _draw_cell_text(c, names[index], x, top + header_h, col_w, name_h, font=FONT_BOLD, size=6.8, align="center")
        _draw_rect(c, x, top + header_h + name_h, col_w, body_h, fill=PALE if index == 2 else None)
        if index < 2 and not meta.get("with_signatures", False):
            _draw_cell_text(c, "signature __________________________", x, top + header_h + name_h, col_w, body_h, font=FONT_ITALIC, size=5.8, color=MUTED, align="center")
    if meta.get("with_signatures", False):
        signature_dir = Path(str(meta["signature_dir"]))
        body_top = top + header_h + name_h
        for index, filename in enumerate(("qc_baljinnyam_signature.png", "qa_jamsran_signature.png")):
            x = LEFT + index * col_w
            # The QC signature is deliberately half the approved V13 size;
            # QA remains unchanged. Center both within their own cells.
            sig_w, sig_h = (74.0, 16.5) if index == 0 else (148.0, 33.0)
            _draw_signature(c, signature_dir / filename, x + (col_w - sig_w) / 2,
                            body_top + (body_h - sig_h) / 2, sig_w, sig_h,
                            clip_x=x + 1, clip_top=body_top + 1, clip_w=col_w - 2, clip_h=body_h - 2)
    prepared = _asset(asset_dir, "image (1).png", "regapro_logo.png", "RegaPro logo.png")
    if prepared:
        try:
            # The high-resolution PNG contains ample transparent padding.  PIL
            # crops to the alpha/content bounding box before it is fitted.
            with Image.open(prepared) as image:
                rgba = image.convert("RGBA")
                bbox = rgba.getbbox()
                if bbox:
                    rgba = rgba.crop(bbox)
                buffer = io.BytesIO()
                rgba.save(buffer, format="PNG")
                buffer.seek(0)
                logo = ImageReader(buffer)
                w, h = 44.23, 40.0
                x = LEFT + 2 * col_w + (col_w - w) / 2
                y = PAGE_H - (top + header_h + name_h + (body_h + h) / 2)
                c.drawImage(logo, x, y, width=w, height=h, preserveAspectRatio=True, mask="auto")
        except Exception:
            pass

    report_date = _value(record, "report_date", default=meta.get("report_date", date.today()))
    c.saveState()
    c.setFont(FONT, 5.3)
    c.setFillColor(MUTED)
    c.drawString(LEFT, 23.0, _report_date_text(report_date))
    footer_prefix = f"TU-LAB  ·  {meta.get('revision', 'rev 01')}  ·  Page "
    c.drawRightString(RIGHT - pdfmetrics.stringWidth(str(page_num), FONT_BOLD, 5.3), 23.0, footer_prefix)
    c.setFont(FONT_BOLD, 5.3)
    c.setFillColor(COMPANY_BLUE)
    c.drawRightString(RIGHT, 23.0, str(page_num))
    c.restoreState()


def _draw_signature(
    c: Canvas, image_path: Path, x: float, top: float, width: float, height: float,
    *, clip_x: float, clip_top: float, clip_w: float, clip_h: float,
) -> None:
    """Fit the approved transparent signature by ink bounds, not PNG margins."""
    with Image.open(image_path) as image:
        rgba = image.convert("RGBA")
        source_w, source_h = rgba.size
        bbox = rgba.getchannel("A").getbbox()
    if not bbox:
        raise ValueError(f"Гарын үсгийн зураг хоосон байна: {image_path}")
    left, upper, right, lower = bbox
    ink_w, ink_h = right - left, lower - upper
    scale = min(width / ink_w, height / ink_h)
    ink_x = x + (width - ink_w * scale) / 2
    ink_top = top + (height - ink_h * scale) / 2
    c.saveState()
    clip = c.beginPath()
    clip.rect(clip_x, PAGE_H - clip_top - clip_h, clip_w, clip_h)
    c.clipPath(clip, stroke=0, fill=0)
    c.drawImage(
        ImageReader(str(image_path)),
        ink_x - left * scale,
        PAGE_H - ink_top - (source_h - upper) * scale,
        width=source_w * scale,
        height=source_h * scale,
        mask="auto",
    )
    c.restoreState()


def _render_tensile(c: Canvas, r: Mapping[str, Any], body_top: float) -> None:
    top = _section_bar(c, body_top, "PROJECT INFORMATION")
    rows = _project_rows("tensile", r, _as_mapping(r.get("_meta")), TYPE_SPECS["tensile"])
    top = _two_col_rows(c, top, rows, heights=[14, 25, 14, 14, 14, 14, 20, 20, 14, 14, 14]) + 9
    top = _section_bar(c, top, "SAMPLE")
    top = _two_col_rows(c, top, _sample_rows("tensile", r), heights=(14, 14, 14, 22, 14)) + 10
    top = _draw_dimensions(c, top, r) + 10
    no_result = str(_value(r, "status", default="")).strip().upper() == "NO_RESULT" or bool(
        _value(r, "no_result_reason", default="")
    )
    # A retained preparation-damage page keeps specimen/context and ancillary
    # properties, but its mechanical cells must remain truly blank.  Never let
    # the renderer fall back to cached raw zeros from the source workbook.
    peak_load = "" if no_result else _number(_value(r, "peak_load_kn", "peak_l", "PEAK_L"), 2)
    strength = "" if no_result else _number(_value(r, "max_strength_mpa", "max_str", "MAX_STR"), 2)
    bedding_angle = "" if no_result else _number(_value(r, "bedding_angle", "ang", "ANG"))
    failure_mode = "" if no_result else _value(r, "failure_mode", "f_type", "F_TYPE")
    duration = "" if no_result else _number(_value(r, "duration_s", "time_s", "TIME_S"), 1)
    pairs = (
        ("Moisture content, %", _number(_value(r, "moisture_pct", "w_pct", "W%"), 2), "Bulk specific gravity", _number(_value(r, "bulk_specific_gravity", "b_sg", "B_SG"), 2)),
        ("Density, g/cm³", _number(_value(r, "density_g_cm3", "density", "DEN_MO"), 2), "Peak load, kN", peak_load),
        ("Maximum strength, MPa", strength, "Angle from Bedding", bedding_angle),
        ("Failure mode", failure_mode, "Test Duration, sec", duration),
    )
    top = _result_pairs(c, top, "TEST RESULTS", pairs, heights=(18, 18, 18, 18)) + 10
    _draw_comment(c, top, r, TYPE_SPECS["tensile"]["disclaimer_top"] - 7)


def _render_ucs(c: Canvas, r: Mapping[str, Any], body_top: float) -> None:
    top = _section_bar(c, body_top, "PROJECT INFORMATION")
    rows = _project_rows("ucs", r, _as_mapping(r.get("_meta")), TYPE_SPECS["ucs"])
    top = _two_col_rows(c, top, rows, heights=[14, 25, 14, 14, 14, 14, 20, 20, 14, 14, 14]) + 9
    top = _section_bar(c, top, "SAMPLE")
    top = _two_col_rows(c, top, _sample_rows("ucs", r), heights=(14, 14, 14, 22, 14)) + 10
    top = _draw_dimensions(c, top, r) + 10
    pairs = (
        ("Moisture content, %", _number(_value(r, "moisture_pct", "w_pct", "W%"), 2), "Bulk specific gravity", _number(_value(r, "bulk_specific_gravity", "b_sg", "B_SG"), 3)),
        ("Density, g/cm³", _number(_value(r, "density_g_cm3", "density", "DEN_MO"), 3), "Peak Load, kN", _number(_value(r, "peak_load_kn", "peak_l", "PEAK_L"), 2)),
        ("Maximum strength, MPa", _number(_value(r, "max_strength_mpa", "max_str", "MAX_STR"), 2), "Esec, GPa", _number(_value(r, "esec_gpa", "esec", "ESEC"), 2)),
        ("Etan, GPa", _number(_value(r, "etan_gpa", "etan", "ETAN"), 2), "Poisson's Ratio", _number(_value(r, "poisson_ratio", "po_ratio", "PO_RATIO"), 3)),
        ("Failure mode", _value(r, "failure_mode", "f_type", "F_TYPE"), "Test Duration, sec", _number(_value(r, "duration_s", "time_s", "TIME_S"), 1)),
    )
    top = _result_pairs(c, top, "TEST RESULTS", pairs, heights=(18, 18, 20, 18, 18)) + 10
    _draw_comment(c, top, r, TYPE_SPECS["ucs"]["disclaimer_top"] - 7)


def _render_triaxial(c: Canvas, r: Mapping[str, Any], body_top: float) -> None:
    top = _section_bar(c, body_top, "PROJECT INFORMATION")
    rows = _project_rows("triaxial", r, _as_mapping(r.get("_meta")), TYPE_SPECS["triaxial"])
    top = _two_col_rows(c, top, rows, heights=[14, 25, 14, 14, 14, 14, 20, 20, 14, 14, 14]) + 9
    top = _section_bar(c, top, "SAMPLE")
    top = _two_col_rows(c, top, _sample_rows("triaxial", r), heights=(14, 14, 14, 22, 14)) + 10
    top = _draw_dimensions(c, top, r) + 10
    code = str(_value(r, "code", "CODE"))
    lab_id = str(_value(r, "lab_id", "LAB_ID"))
    sub_id = _value(r, "sub_sample_id", "comb", "COMB", default=f"{lab_id}{code}")
    pairs = (
        ("Sub Sample ID", sub_id, "Confining Pressure, MPa", _number(_value(r, "confining_pressure_mpa", "co_pre", "CO_PRE"), 2)),
        ("Moisture content, %", _number(_value(r, "moisture_pct", "w_pct", "W%"), 2), "Specific gravity, g/cm³", _number(_value(r, "bulk_specific_gravity", "b_sg", "B_SG"), 3)),
        ("Density, g/cm³", _number(_value(r, "density_g_cm3", "density", "DEN_MO"), 3), "Peak Load, kN", _number(_value(r, "peak_load_kn", "peak_l", "PEAK_L"), 2)),
        ("Maximum strength, MPa", _number(_value(r, "max_strength_mpa", "max_str", "MAX_STR"), 2), "Esec, GPa", _number(_value(r, "esec_gpa", "esec", "ESEC"), 2)),
        ("Etan, GPa", _number(_value(r, "etan_gpa", "etan", "ETAN"), 2), "Poisson's Ratio", _number(_value(r, "poisson_ratio", "po_ratio", "PO_RATIO"), 3)),
        ("Failure mode", _value(r, "failure_mode", "f_type", "F_TYPE"), "Test Duration, sec", _number(_value(r, "duration_s", "time_s", "TIME_S"), 1)),
    )
    top = _result_pairs(c, top, "TEST RESULTS", pairs, heights=(20, 18, 18, 20, 18, 18))
    # V26: Internal Friction Angle and Cohesion share one row using the same
    # 4-column grid as the result pairs above.  Each value comes only from
    # this specimen's Excel row; absent values remain blank.
    source_phi = _number(_value(r, "internal_friction_angle"), 2)
    source_c = _number(_value(r, "cohesion_mpa"), 2)
    top = _grid_rows(
        c, top,
        [("Internal Friction Angle", f"{source_phi}°" if source_phi else "", "Cohesion, MPa", source_c)],
        (79.0, 79.0, 75.0, 81.43), heights=16, label_columns={0, 2},
        sizes=(6.15, 7.4, 6.15, 7.4),
    ) + 5.5
    _draw_comment(c, top, r, TYPE_SPECS["triaxial"]["disclaimer_top"])


def _render_direct_shear(c: Canvas, r: Mapping[str, Any], body_top: float) -> None:
    top = _section_bar(c, body_top, "PROJECT INFORMATION")
    rows = _project_rows("direct_shear", r, _as_mapping(r.get("_meta")), TYPE_SPECS["direct_shear"])
    # Keep all four date/person rows compact.  This accommodates the
    # authoritative Moulding Date row without pushing Comment into the fixed
    # disclaimer/approval region.
    hs = [14, 25, 14, 14, 14, 14] + [14] * max(0, len(rows) - 6)
    top = _two_col_rows(c, top, rows, heights=hs) + 4
    top = _section_bar(c, top, "SAMPLE")
    sample = _sample_rows("direct_shear", r)
    top = _two_col_rows(c, top, sample, heights=[14, 14, 14, 22]) + 4
    top = _section_bar(c, top, "MEASUREMENTS")
    widths = (74.0, 80.0, 80.0, 80.43)
    dia1 = _value(r, "diameter_1_mm", "dia_1", "DIA_1")
    dia2 = _value(r, "diameter_2_mm", "dia_2", "DIA_2")
    top = _grid_rows(
        c,
        top,
        [
            ("Measurement", "Stage 1", "Stage 2", "Stage 3"),
            ("Diameter 1, mm", _number(dia1, 2), _number(dia1, 2), _number(dia1, 2)),
            ("Diameter 2, mm", _number(dia2, 2), _number(dia2, 2), _number(dia2, 2)),
        ],
        widths,
        heights=(14, 14, 14),
        label_columns={0},
        header_rows={0},
        header_fill=TABLE_HEADER,
        header_color=COMPANY_BLUE,
    )
    top += 2
    top = _grid_rows(c, top, [("Roughness", _number(_value(r, "roughness", "jr", "JR")), "Tip Angle", _number(_value(r, "tip_angle", "joint_angle", "JOINT_ANG")))], (74, 80, 74, 86.43), heights=15, label_columns={0, 2})
    top += 1
    top = _two_col_rows(c, top, [("Nominal cross-section, mm²", _number(_value(r, "area_mm2", "area_xsec", "AREA_XSEC"), 2))], split=145, heights=15) + 3
    top = _section_bar(c, top, "TEST RESULT")
    stages = []
    for index in (1, 2, 3):
        stages.append(
            {
                "normal_load": _value(r, f"normal_load_{index}_kn", f"n{index}_load", f"N{index}_LOAD"),
                "normal_stress": _value(r, f"normal_stress_{index}_mpa", f"n{index}_stress", f"N{index}_STRESS"),
                "peak": _value(r, f"peak_shear_{index}_mpa", f"n{index}_peak_stress", f"N{index}_PEAK_STRESS"),
                "res": _value(r, f"residual_shear_{index}_mpa", f"n{index}_res_stress", f"N{index}_RES_STRESS"),
            }
        )
    rows2 = [
        ("Measurement", "Stage 1", "Stage 2", "Stage 3"),
        ("Normal Load, kN", *[_number(s["normal_load"], 2, blank_zero=True) for s in stages]),
        ("Normal Stress, MPa", *[_number(s["normal_stress"], 3, blank_zero=True) for s in stages]),
        ("Peak Shear Stress, MPa", *[_number(s["peak"], 3, blank_zero=True) for s in stages]),
        ("Residual Shear Stress, MPa", *[_number(s["res"], 3, blank_zero=True) for s in stages]),
    ]
    top = _grid_rows(
        c, top, rows2, widths,
        heights=(14, 15, 15, 17, 17),
        label_columns={0}, header_rows={0},
        header_fill=TABLE_HEADER, header_color=COMPANY_BLUE,
    ) + 2
    top = _subsection_bar(c, top, "SPECIMEN PROPERTIES")
    top = _metric_cards(
        c,
        top,
        (
            ("Moisture content, %", _number(_value(r, "moisture_pct", "w_pct", "W%"), 2)),
            ("Bulk specific gravity", _number(_value(r, "bulk_specific_gravity", "b_sg", "B_SG"), 3)),
            ("Density, g/cm³", _number(_value(r, "density_g_cm3", "density", "DEN_MO"), 3)),
        ),
    ) + 2
    top = _subsection_bar(c, top, "SHEAR PARAMETERS")
    pairs = (
        ("Apparent Cohesion, MPa", _number(_value(r, "apparent_cohesion_mpa", "app_co", "APP_CO"), 3), "Angle of Shear Resistance", _number(_value(r, "shear_angle_deg", "ang_sh", "ANG_SH"), 2)),
        ("Residual Cohesion, MPa", _number(_value(r, "residual_cohesion_mpa", "res_co", "RES_CO"), 3), "Residual Angle of Shear Resistance", _number(_value(r, "residual_angle_deg", "ang_res", "ANG_RES"), 2)),
    )
    top = _grid_rows(c, top, pairs, (91, 60, 104, 59.43), heights=(22, 22), label_columns={0, 2}, sizes=(5.8, 7.4, 5.8, 7.4)) + 2
    _draw_comment(c, top, r, TYPE_SPECS["direct_shear"]["disclaimer_top"] - 7)


def _render_slake(c: Canvas, r: Mapping[str, Any], body_top: float) -> None:
    top = _section_bar(c, body_top, "PROJECT INFORMATION")
    rows = _project_rows("slake", r, _as_mapping(r.get("_meta")), TYPE_SPECS["slake"])
    top = _two_col_rows(c, top, rows, heights=[14, 25, 14, 14, 14, 20, 20, 14, 14]) + 9
    top = _section_bar(c, top, "SAMPLE")
    top = _two_col_rows(c, top, _sample_rows("slake", r), heights=(14, 14, 22, 14)) + 9
    pairs = (
        ("Drum / Pan No.", _value(r, "pan_id", "PAN_ID"), "Lithology", _value(r, "lithology", "lith", "LITH")),
        ("Drum weight, C (g)", _number(_value(r, "mass_c", "MASS_C"), 1), "Water Temperature (°C)", _number(_value(r, "water_temperature_c", "temp_w", "TEMP_W"), 1)),
        ("Oven Dry, B (g)", _number(_value(r, "mass_b", "MASS_B"), 1), "Before Oven, A (g)", _number(_value(r, "mass_a", "MASS_A"), 1)),
        ("After 1st cycle, W₁ (g)", _number(_value(r, "mass_w1", "MASS_W1"), 1), "After 2nd cycle, Wₑ (g)", _number(_value(r, "mass_w2", "MASS_W2"), 1)),
        ("Slake Durability Index 1, Id₁ (%)", _number(_value(r, "index_1", "INDEX_1"), 1), "Slake Durability Index 2, Id₂ (%)", _number(_value(r, "index_2", "INDEX_2"), 1)),
    )
    top = _result_pairs(c, top, "TEST DATA & RESULTS", pairs, heights=(18, 20, 18, 18, 25)) + 9
    top = _section_bar(c, top, "TYPE")
    _draw_rect(c, LEFT, top, LEFT_W, 28)
    _draw_cell_text(c, _value(r, "durability_type", "dur_type", "DUR_TYPE"), LEFT, top, LEFT_W, 28, font=FONT_BOLD, size=8, align="center")
    top += 28
    explanation = "Type I — Retained pieces remain virtually unchanged.\nType II — Retained material consists of large and small pieces.\nType III — Retained material is exclusively small fragments."
    _draw_rect(c, LEFT, top, LEFT_W, 43)
    for idx, line in enumerate(explanation.splitlines()):
        _draw_cell_text(c, line, LEFT, top + idx * 13, LEFT_W, 13, size=6.4, color=MUTED)
    top += 43 + 9
    _draw_comment(c, top, r, TYPE_SPECS["slake"]["disclaimer_top"] - 7)


def _render_moisture(c: Canvas, r: Mapping[str, Any], body_top: float) -> None:
    top = _section_bar(c, body_top, "PROJECT INFORMATION")
    rows = _project_rows("moisture_sensitivity", r, _as_mapping(r.get("_meta")), TYPE_SPECS["moisture_sensitivity"])
    top = _two_col_rows(c, top, rows, heights=[14, 25, 14, 14, 14, 20, 20, 14, 14]) + 9
    top = _section_bar(c, top, "SAMPLE")
    top = _two_col_rows(c, top, _sample_rows("moisture_sensitivity", r), heights=(14, 14, 22, 14, 14)) + 9
    pairs = (
        ("Water Temperature (°C)", _number(_value(r, "water_temperature_c", "temp_w", "TEMP_W"), 1), "Cracking (0–9)", _number(_value(r, "rate_cracking", "rate_crack", "RATE_CRACK"))),
        ("Appearance of water (0–3)", _number(_value(r, "rate_water", "rate_w", "RATE_W")), "Talus (0–3)", _number(_value(r, "rate_talus", "RATE_TALUS"))),
        ("Breaking (0–6)", _number(_value(r, "rate_breaking", "rate_break", "RATE_BREAK")), "Rating, R (0–21)", _number(_value(r, "rating", "RATING"))),
    )
    top = _result_pairs(c, top, "TEST DATA & RESULTS", pairs, heights=(20, 20, 20)) + 9
    top = _section_bar(c, top, "RATING")
    rubric_h = TYPE_SPECS["moisture_sensitivity"]["disclaimer_top"] - 8 - top
    _draw_rect(c, LEFT, top, LEFT_W, rubric_h)
    c.saveState()
    c.setFillColor(MUTED)
    c.setFont(FONT_ITALIC, 6.4)
    c.drawString(LEFT + 5, PAGE_H - top - 13, "Rating criteria / Үнэлгээний шалгуур")
    c.restoreState()
    rt = top + 19
    left_lines = [
        ("Water Appearance / Усны өнгө", "Rate"),
        ("Өөрчлөлтгүй – Clear", "0"),
        ("Бага зэрэг булингартай – Misty", "1"),
        ("Булингартай – Cloudy", "3"),
        ("Cracking / Ан цав", "Rate"),
        ("Байхгүй – None", "0"),
        ("Бага зэрэг – Minor", "1"),
        ("Үелэлийн дагуу илэрнэ – Major", "3"),
        ("Дээж бутарсан – Breakdown", "9"),
    ]
    right_lines = [
        ("Talus / Тунадас", "Rate"),
        ("Байхгүй – None", "0"),
        ("Бага зэрэг – Minor", "1"),
        ("Иххэн – Major", "3"),
        ("Breaking / Задрал", "Rate"),
        ("Байхгүй – None", "0"),
        ("Бага зэрэг – Minor", "2"),
        ("Иххэн – Major", "6"),
    ]
    col_w = LEFT_W / 2
    line_h = min(14.5, (rubric_h - 24) / 9)
    for side, lines in enumerate((left_lines, right_lines)):
        x = LEFT + side * col_w
        for idx, (label, rate) in enumerate(lines):
            ytop = rt + idx * line_h
            is_head = idx in ({0, 4})
            if is_head:
                c.setStrokeColor(TITLE_BLUE)
                c.setLineWidth(0.8)
                c.line(x + 2, PAGE_H - ytop - line_h + 2, x + col_w - 2, PAGE_H - ytop - line_h + 2)
            _draw_cell_text(c, label, x, ytop, col_w - 28, line_h, font=FONT_BOLD if is_head else FONT, size=6.2 if is_head else 5.9, color=COMPANY_BLUE if is_head else MUTED, pad=2, max_lines=1)
            _draw_cell_text(c, rate, x + col_w - 28, ytop, 25, line_h, font=FONT_BOLD, size=6.0, color=COMPANY_BLUE, align="center")


RENDERERS = {
    "tensile": _render_tensile,
    "ucs": _render_ucs,
    "triaxial": _render_triaxial,
    "direct_shear": _render_direct_shear,
    "slake": _render_slake,
    "moisture_sensitivity": _render_moisture,
}


def _expand_triax(records: Iterable[Mapping[str, Any]]) -> list[dict[str, Any]]:
    expanded: list[dict[str, Any]] = []
    for record in records:
        members = record.get("members")
        if not members or not isinstance(members, Sequence) or isinstance(members, (str, bytes)):
            expanded.append(dict(record))
            continue
        group_base = {key: value for key, value in record.items() if key != "members"}
        for member in members:
            merged = dict(group_base)
            if isinstance(member, Mapping):
                for key, value in member.items():
                    if key in {"raw", "calculated", "display", "supplements"} and isinstance(value, Mapping):
                        nested = dict(_as_mapping(merged.get(key)))
                        nested.update(value)
                        merged[key] = nested
                    else:
                        merged[key] = value
            expanded.append(merged)
    return expanded


def _collision_safe(path: Path) -> Path:
    if not path.exists():
        return path
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    candidate = path.with_name(f"{path.stem}__{stamp}{path.suffix}")
    counter = 2
    while candidate.exists():
        candidate = path.with_name(f"{path.stem}__{stamp}_{counter}{path.suffix}")
        counter += 1
    return candidate


def _filename(test_type: str, test_date: Any, metadata: Mapping[str, Any] | None = None) -> str:
    parsed = _to_date(test_date)
    if parsed is None:
        raise ValueError(f"A valid test date is required, got {test_date!r}")
    meta = metadata or {}
    if meta.get("report_profile") == "internal_control":
        prepared = _to_date(meta.get("report_date")) or parsed
        stamp = prepared.strftime("%Y %m %d")
        prefixes = {
            "tensile": "Tensile_Strength__QC",
            "ucs": "Uniaxial_Strenght_QC",
            "triaxial": "Triaxial_Testing_QC",
        }
        return f"{prefixes.get(test_type, TYPE_SPECS[test_type]['report'] + '_QC')}_{stamp}.pdf"
    date_label = f"{parsed.day} {parsed.strftime('%b')}, {parsed.year}"
    date_us = f"{parsed.day}_{parsed.strftime('%b')}__{parsed.year}"
    return TYPE_SPECS[test_type]["filename"].format(date=date_label, date_us=date_us)


def render_report(
    test_type: str,
    test_date: Any,
    records: Iterable[Mapping[str, Any]],
    output_dir: str | os.PathLike[str],
    asset_dir: str | os.PathLike[str],
    metadata: Mapping[str, Any] | None = None,
) -> Path:
    """Render a collision-safe PDF and return its path.

    ``records`` contains one dictionary per page.  For Triaxial, a dictionary
    containing ``members=[A, B, C]`` is also accepted and expanded to three
    pages.  No source record or photograph is modified.
    """

    canonical = _canonical_type(test_type)
    pages = list(records)
    if canonical == "triaxial":
        pages = _expand_triax(pages)
    if not pages:
        raise ValueError("At least one record is required to render a report")
    out = Path(output_dir)
    assets = Path(asset_dir)
    meta = dict(DEFAULT_METADATA)
    if metadata:
        meta.update(metadata)
    if meta.get("with_signatures", False):
        signature_dir = Path(str(meta.get("signature_dir") or assets))
        for filename in ("qc_baljinnyam_signature.png", "qa_jamsran_signature.png"):
            image_path = signature_dir / filename
            if not image_path.is_file():
                raise ValueError(f"Гарын үсгийн зураг олдсонгүй: {image_path}")
            with Image.open(image_path) as image:
                if not image.convert("RGBA").getchannel("A").getbbox():
                    raise ValueError(f"Гарын үсгийн зураг хоосон байна: {image_path}")
        for record in pages:
            signer_names = (
                _value(record, "qc", "checked_by", "checked", "CHECKED", default=meta.get("qc", "")),
                _value(record, "qa", "reviewed_by", default=meta.get("qa", "")),
            )
            if tuple(str(name).casefold().replace(" ", "") for name in signer_names) != ("baljinnyam.g", "jamsran.g"):
                raise ValueError("Гарын үсгийн нэр QC=Baljinnyam.G, QA=Jamsran.G-тэй таарахгүй байна.")
        meta["signature_dir"] = str(signature_dir)
    out.mkdir(parents=True, exist_ok=True)
    _register_fonts(assets)
    destination = _collision_safe(out / _filename(canonical, test_date, meta))
    canvas = Canvas(str(destination), pagesize=A4, pageCompression=1)
    canvas.setTitle(TYPE_SPECS[canonical]["title"])
    canvas.setAuthor("Tavan Undes LLC Geotechnical Accredited Laboratory")
    canvas.setSubject(f"{TYPE_SPECS[canonical]['report']} laboratory report")
    for page_num, source_record in enumerate(pages, 1):
        record = dict(source_record)
        record["_meta"] = meta
        body_top = _draw_header(canvas, canonical, record, assets)
        RENDERERS[canonical](canvas, record, body_top)
        _draw_photos(canvas, canonical, record, body_top)
        _draw_disclaimer_and_approval(canvas, canonical, record, meta, assets, page_num)
        canvas.showPage()
    canvas.save()
    return destination


def render_grouped_reports(
    test_type: str,
    records: Iterable[Mapping[str, Any]],
    output_dir: str | os.PathLike[str],
    asset_dir: str | os.PathLike[str],
    metadata: Mapping[str, Any] | None = None,
) -> list[Path]:
    """Group records by test date and render one PDF per date."""

    canonical = _canonical_type(test_type)
    grouped: dict[date, list[Mapping[str, Any]]] = defaultdict(list)
    for record in records:
        value = _value(record, "test_date", "t_date", "T_DATE", "TEST_DATE")
        parsed = _to_date(value)
        if parsed is None:
            raise ValueError(f"Record has no valid test date: {_value(record, 'sample_id', 'SAM_ID')}")
        grouped[parsed].append(record)
    outputs: list[Path] = []
    for test_day in sorted(grouped):
        outputs.append(render_report(canonical, test_day, grouped[test_day], output_dir, asset_dir, metadata))
    return outputs


def _demo_photo(path: Path, title: str, specimen: str, broken: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image = Image.new("RGB", (1000, 750), (238, 241, 243))
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 0, 999, 749), outline=(182, 193, 199), width=5)
    draw.ellipse((295, 95, 705, 635), fill=(148, 154, 156), outline=(82, 90, 92), width=7)
    if broken:
        draw.line((360, 170, 640, 570), fill=(30, 38, 41), width=17)
        draw.line((640, 210, 410, 610), fill=(30, 38, 41), width=11)
    try:
        font_big = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 54)
        font_small = ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf", 34)
    except OSError:
        font_big = font_small = ImageFont.load_default()
    draw.text((500, 30), title, anchor="ma", fill=(24, 96, 125), font=font_big)
    draw.text((500, 350), specimen, anchor="mm", fill=(22, 25, 26), font=font_big)
    draw.text((500, 710), "Synthetic renderer QA photograph", anchor="ms", fill=(80, 90, 94), font=font_small)
    image.save(path, quality=92)


def _demo_base(photo_paths: Sequence[Path]) -> dict[str, Any]:
    return {
        "drillhole_id": "WTSBH_25171",
        "sample_id": "WTSBH_25171-GT-036",
        "lab_id": "25171_036",
        "from_m": 84.40,
        "to_m": 84.76,
        "thickness_m": 0.36,
        "lithology": "GV",
        "sample_date": date(2026, 1, 1),
        "test_date": date(2026, 7, 31),
        "tested_by": "Amartuvshin.E",
        "room_temperature": 23.1,
        "temperature_date": date(2026, 7, 30),
        "loading_speed": 0.2,
        "weight_g": 910.86,
        "h_1": 125.81,
        "h_2": 125.85,
        "h_3": 125.81,
        "d_1": 60.77,
        "d_2": 60.73,
        "d_3": 60.75,
        "height_avg": 125.82,
        "diameter_avg": 60.75,
        "ratio_hd": 2.07,
        "area_mm2": 2899.0,
        "volume_cm3": 364.71,
        "moisture_pct": 3.85,
        "bulk_specific_gravity": 2.40,
        "density_g_cm3": 2.50,
        "peak_load_kn": 65.10,
        "max_strength_mpa": 22.46,
        "esec_gpa": 2.60,
        "etan_gpa": 2.00,
        "poisson_ratio": 0.207,
        "failure_mode": "Simple shear",
        "duration_s": 112.6,
        "photos": list(photo_paths),
        "comment": "",
    }


def render_demo(output_dir: str | os.PathLike[str], asset_dir: str | os.PathLike[str]) -> list[Path]:
    """Create synthetic records and render six PDFs for visual QA."""

    out = Path(output_dir)
    photo_dir = out / "demo_photos"
    before = photo_dir / "before.jpg"
    after = photo_dir / "after.jpg"
    stage2 = photo_dir / "stage2.jpg"
    _demo_photo(before, "BEFORE TESTING", "25171_036")
    _demo_photo(after, "AFTER TESTING", "25171_036", broken=True)
    _demo_photo(stage2, "AFTER CYCLE 2", "25171_036", broken=True)
    base = _demo_base((before, after))
    outputs: list[Path] = []

    tensile = dict(base, loading_speed=0.02, h_1=34.99, h_2=34.98, h_3=35.00, height_avg=34.99, ratio_hd=0.58, volume_cm3=101.5, peak_load_kn=1.0, max_strength_mpa=0.30, bedding_angle=45)
    outputs.append(render_report("tensile", date(2026, 7, 31), [tensile], out, asset_dir))
    outputs.append(render_report("ucs", date(2026, 7, 31), [base], out, asset_dir))

    triax_members = []
    for code, pressure, peak in (("A", 3, 185.9), ("B", 5, 216.2), ("C", 7, 255.4)):
        member = dict(base, code=code, sub_sample_id=f"25171_036{code}", confining_pressure_mpa=pressure, peak_load_kn=peak, max_strength_mpa=peak / 2.899)
        if code == "A":
            member.update(internal_friction_angle=57.83, cohesion_mpa=14.268)
        triax_members.append(member)
    outputs.append(render_report("triaxial", date(2026, 7, 31), triax_members, out, asset_dir))

    shear = dict(base)
    shear.update(
        {
            "photos": [before, after],
            "diameter_1_mm": 60.83,
            "diameter_2_mm": 60.99,
            "roughness": 10,
            "tip_angle": 8,
            "normal_load_1_kn": 16,
            "normal_load_2_kn": 22,
            "normal_stress_1_mpa": 5.44,
            "normal_stress_2_mpa": 7.48,
            "peak_shear_1_mpa": 3.806,
            "peak_shear_2_mpa": 4.078,
            "residual_shear_1_mpa": 3.398,
            "residual_shear_2_mpa": 3.398,
            "apparent_cohesion_mpa": 3.10,
            "shear_angle_deg": 7.60,
            "residual_cohesion_mpa": 3.40,
            "residual_angle_deg": 0.0,
            "comment": "Stage 3 not completed because the specimen fully failed at Stage 2.",
        }
    )
    outputs.append(render_report("direct_shear", date(2026, 7, 31), [shear], out, asset_dir))

    slake = dict(base)
    slake.update({"photos": [before, after, stage2], "pan_id": 1, "water_temperature_c": 20, "mass_c": 2988.0, "mass_a": 3513.7, "mass_b": 3512.0, "mass_w1": 3487.8, "mass_w2": 3465.2, "index_1": 95.4, "index_2": 91.1, "durability_type": "I"})
    outputs.append(render_report("slake", date(2026, 7, 31), [slake], out, asset_dir))

    moisture = dict(base)
    moisture.update({"photos": [before, after, None], "water_temperature_c": 20, "rate_water": 1, "rate_talus": 1, "rate_cracking": 1, "rate_breaking": 0, "rating": 3})
    outputs.append(render_report("moisture_sensitivity", date(2026, 7, 31), [moisture], out, asset_dir))
    return outputs


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Render synthetic six-report PDF samples")
    parser.add_argument("--demo", action="store_true", help="render six synthetic visual-QA PDFs")
    parser.add_argument("--output-dir", default=str(Path(__file__).with_name("demo_render")))
    parser.add_argument("--asset-dir", default=str(Path(__file__).with_name("assets")))
    args = parser.parse_args(argv)
    if not args.demo:
        parser.error("Use --demo for the standalone renderer check; the application imports the public API.")
    for path in render_demo(args.output_dir, args.asset_dir):
        print(path)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())


__all__ = ["render_report", "render_grouped_reports", "render_demo", "TYPE_SPECS"]
