# TY Data QC Checker (regapro.com/labtool/qc)

Компьютер дээрх `TY Data\6. QC Checker` програмын (tyqc 1.1.0) вэб хувилбар.
`py/tyqc/` болон `py/config.json` нь програмын эх код бөгөөд **өөрчлөлтгүй**.
Хөтөч дотор Pyodide-оор ажиллах тул шалгалтын дүрэм, үр дүн, Excel тайлан
компьютер дээрх програмтай яг ижил байна.

| Файл | Үүрэг |
|---|---|
| `index.html`, `app.js` | Нэвтрэлт, «TY Data» хавтас сонгох, worker, файл бичих/татах |
| `ui.html` | Програмын өөрийн веб дэлгэц (`tyqc/templates/index.html`), зөвхөн `api()` нь `QC.api` руу заана |
| `worker.js` | Pyodide (CDN), openpyxl 3.1.5, pypdf 5.4.0 (програмын `vendor`-тэй ижил хувилбар) |
| `py/web_bridge.py` | `tyqc/server.py`-ийн хийдэг ажлыг хөтөч дотор гүйцэтгэнэ |

## Ажиллах зарчим

- «TY Data» хавтсыг нэг удаа сонгоно (Chrome/Edge). `0. Data entry`, `3. Raw Data`,
  `4. Charts` файлууд WORKERFS-ээр хуулбаргүй холбогдоно. `2. Sample Photos`-ийн
  зөвхөн нэр уншигдана.
- Кэш: хөтчийн IndexedDB + компьютер дээрх `6. QC Checker\output\.cache.json`
  (D:\... түлхүүрийг /ty руу хөрвүүлнэ), тиймээс аль хэдийн уншсан PDF-ийг дахин уншихгүй.
- «Excel тайлан гаргах» → `6. QC Checker\output\` (бичих эрхгүй бол татагдана).
- «LAB error list-д бичих», «Эх файл дээр өнгөөр тэмдэглэх» нь програм шиг нөөц
  хувилбар (`_backup_…`, `_QC_backup\`) үүсгээд эх файлд бичнэ.

## Програм шинэчлэх

GitHub Pages «_»-ээр эхэлсэн файлыг нийтэлдэггүй тул `tyqc/__init__.py` → `py/tyqc/pkg-init.py`,
`tyqc/__main__.py` → `py/tyqc/pkg-main.py` нэрээр хадгалсан (агуулга нь ижил). worker.js тэдгээрийг жинхэнэ нэрээр нь сэргээнэ.

`6. QC Checker\tyqc\*.py`, `templates\index.html`, `config.json`-ийг хуулна.
`ui.html`-д зөвхөн `api()` мөр болон vendor-ийн тухай нэг мөр өөр. `?v=` хувилбарыг ахиулна.

Өгөгдөл (Excel, PDF, тайлан) репод **хэзээ ч** орохгүй.
