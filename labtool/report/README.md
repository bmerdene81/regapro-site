# Лабын тайлан гаргагч (regapro.com/labtool/report)

Six LAB Report Generator **V27** програмын вэб хувилбар. Компьютер дээрх
програмын Python код (`py/app_shell.py`, `py/core_engine.py`,
`py/pdf_renderer.py`, `py/config.json`) **өөрчлөлтгүйгээр** хөтөч дотор
Pyodide-оор ажиллана. Тиймээс QC, тооцоо, PDF-ийн загвар компьютер дээрх
програмтай яг ижил гарна.

## Бүтэц

| Файл | Үүрэг |
|---|---|
| `index.html`, `report.css`, `app.js` | Дэлгэц: 4 таб, хавтас сонголт, нэвтрэлт, үр дүн хадгалах |
| `worker.js` | Web Worker: Pyodide (CDN), сангууд, хавтсыг WORKERFS-ээр холбох |
| `py/web_bridge.py` | Tk цонхны таб бүрийн хийдэг ажлыг (request, QC, PDF) давтана |
| `py/*.py`, `py/config.json` | V27 програмын эх код (хуулбар) |
| `py/wheels/` | openpyxl, et_xmlfile, pypdf, reportlab (pure-python wheel) |
| `fonts/` | Noto Sans (OFL) |
| `img/regapro_logo.png` | «Prepared by» нүдний RegaPro лого |

## Програм шинэчлэх

Компьютер дээрх програмын шинэ хувилбар гарвал `app_shell.py`,
`core_engine.py`, `pdf_renderer.py`, `config.json`-ийг `py/` руу хуулж,
`index.html`, `app.js`-ийн `?v=` болон `VERSION`-ийг ахиулна. `web_bridge.py`
ихэвчлэн өөрчлөгдөхгүй.

## Хавтас

- Chrome/Edge: `showDirectoryPicker` — хавтсыг IndexedDB-д санана, PDF гарах
  хавтас руу шууд бичнэ (байгаа файлыг дарж бичихгүй, програмтай ижил `__огноо`
  нэр өгнө).
- Бусад хөтөч: `webkitdirectory` — PDF .zip-ээр татагдана.
- Зураг, chart-ыг зөвхөн сонгосон цооногийн дэд хавтсаар WORKERFS-ээр холбоно
  (файл хуулахгүй, хэрэгтэй үед нь уншина).

## Нууцлал

Excel, зураг, PDF хөтчөөс гадагш гарахгүй. Лого, MNAS тэмдэг, гарын үсгийг
байгууллагын `ETT_lab_report_assets` .zip (lab-logo.jpg, mnas-17025.jpg,
qa-signature.png, qc-signature.png) эсвэл хэрэглэгчийн сонгосон «Тод логонууд»
хавтаснаас (MNAS 17025.jpg, logo 2.jpg, qc_baljinnyam_signature.png,
qa_jamsran_signature.png) авч зөвхөн тухайн хөтчийн IndexedDB-д хадгална.
Тэдгээрийг репод **хэзээ ч** оруулахгүй.
