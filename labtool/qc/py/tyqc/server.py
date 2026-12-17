# -*- coding: utf-8 -*-
"""Дотоод веб сервер (нэмэлт сан шаардахгүй — зөвхөн стандарт номын сан)."""
from __future__ import annotations

import json
import mimetypes
import os
import subprocess
import sys
import threading
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from . import engine, report
from .config import load_config

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = {"result": None, "cfg": None, "busy": False, "log": [], "served": False}
LOCK = threading.Lock()


def log(msg):
    STATE["log"].append(msg)
    del STATE["log"][:-40]
    print("  " + msg, flush=True)


def rescan(only_tests=None):
    with LOCK:
        STATE["busy"] = True
        STATE["log"] = []
        try:
            cfg = load_config()
            STATE["cfg"] = cfg
            STATE["result"] = engine.run(cfg, only_tests=only_tests, progress=log)
            log("Дууслаа: %d асуудал олдлоо." % STATE["result"]["summary"]["total"])
        finally:
            STATE["busy"] = False
    return STATE["result"]


class Handler(BaseHTTPRequestHandler):
    server_version = "TYQC/1.0"

    def log_message(self, *_a):
        pass

    # ---------------- туслах ----------------
    def _send(self, code, body, ctype="application/json; charset=utf-8"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False, default=str).encode("utf-8")
        elif isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if not n:
            return {}
        try:
            return json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return {}

    # ---------------- GET ----------------
    def do_GET(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        try:
            if u.path in ("/", "/index.html"):
                STATE["served"] = True
                with open(os.path.join(HERE, "templates", "index.html"), "rb") as fh:
                    return self._send(200, fh.read(), "text/html; charset=utf-8")
            if u.path.startswith("/static/"):
                p = os.path.join(HERE, u.path.lstrip("/"))
                if os.path.exists(p):
                    ct = mimetypes.guess_type(p)[0] or "application/octet-stream"
                    with open(p, "rb") as fh:
                        return self._send(200, fh.read(), ct)
                return self._send(404, {"error": "not found"})
            if u.path == "/api/state":
                return self._send(200, self._state())
            if u.path == "/api/findings":
                return self._send(200, self._findings(q))
            if u.path == "/api/progress":
                return self._send(200, {"busy": STATE["busy"], "log": STATE["log"]})
            if u.path == "/api/open":
                return self._send(200, self._open(q.get("path", "")))
            return self._send(404, {"error": "not found"})
        except Exception as exc:
            traceback.print_exc()
            return self._send(500, {"error": str(exc)})

    # ---------------- POST ----------------
    def do_POST(self):
        u = urlparse(self.path)
        b = self._body()
        try:
            if u.path == "/api/rescan":
                only = b.get("tests") or None
                threading.Thread(target=rescan, kwargs={"only_tests": only}, daemon=True).start()
                return self._send(200, {"started": True})
            if u.path == "/api/export":
                return self._send(200, self._export(b))
            if u.path == "/api/errorlist":
                return self._send(200, self._errorlist(b))
            if u.path == "/api/highlight":
                return self._send(200, self._highlight(b))
            return self._send(404, {"error": "not found"})
        except Exception as exc:
            traceback.print_exc()
            return self._send(500, {"error": str(exc)})

    # ---------------- логик ----------------
    def _state(self):
        res = STATE["result"]
        if not res:
            return {"ready": False, "busy": STATE["busy"], "log": STATE["log"]}
        return {
            "ready": True,
            "busy": STATE["busy"],
            "meta": res["meta"],
            "summary": res["summary"],
            "facets": engine.facets(res["findings"]),
            "root": STATE["cfg"].root if STATE["cfg"] else "",
        }

    def _findings(self, q):
        res = STATE["result"]
        if not res:
            return {"rows": [], "total": 0}
        rows = engine.filter_findings(res["findings"], q)
        limit = int(q.get("limit") or 2000)
        offset = int(q.get("offset") or 0)
        return {
            "total": len(rows),
            "rows": rows[offset:offset + limit],
            "summary": engine.summarize(rows),
        }

    def _selected(self, b):
        res = STATE["result"]
        if not res:
            return []
        return engine.filter_findings(res["findings"], b.get("filters") or {})

    def _export(self, b):
        cfg = STATE["cfg"] or load_config()
        rows = self._selected(b)
        name = b.get("name") or report.default_report_name()
        path = os.path.join(cfg.out_dir, name)
        report.write_report(rows, path,
                            summary=engine.summarize(rows),
                            meta=(STATE["result"]["meta"] if STATE["result"] else None))
        return {"path": path, "count": len(rows)}

    def _errorlist(self, b):
        cfg = STATE["cfg"] or load_config()
        rows = self._selected(b)
        n = report.append_error_list(rows, cfg.error_list_path,
                                     author=b.get("author") or "QC Checker",
                                     only_errors=bool(b.get("only_errors", True)))
        return {"added": n, "path": cfg.error_list_path}

    def _highlight(self, b):
        cfg = STATE["cfg"] or load_config()
        rows = self._selected(b)
        files = report.highlight_source(rows, cfg.entry_dir)
        return {"files": files, "count": len(rows)}

    def _open(self, path):
        if not path:
            return {"ok": False}
        cfg = STATE["cfg"] or load_config()
        if not os.path.isabs(path):
            for base in (cfg.entry_dir, cfg.out_dir, cfg.root):
                p = os.path.join(base, path)
                if os.path.exists(p):
                    path = p
                    break
        if not os.path.exists(path):
            return {"ok": False, "error": "олдсонгүй: %s" % path}
        try:
            if sys.platform.startswith("win"):
                os.startfile(path)  # noqa: S606
            elif sys.platform == "darwin":
                subprocess.Popen(["open", path])
            else:
                subprocess.Popen(["xdg-open", path])
            return {"ok": True}
        except Exception as exc:
            return {"ok": False, "error": str(exc)}


def open_url(url):
    """Браузер нээх — Windows дээр 3 өөр аргыг дараалан оролдоно."""
    tries = []
    if sys.platform.startswith("win"):
        tries.append(lambda: os.startfile(url))  # noqa: S606
        tries.append(lambda: subprocess.Popen(
            ["cmd", "/c", "start", "", url],
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)))
    tries.append(lambda: webbrowser.open(url))
    if sys.platform == "darwin":
        tries.append(lambda: subprocess.Popen(["open", url]))
    elif not sys.platform.startswith("win"):
        tries.append(lambda: subprocess.Popen(["xdg-open", url]))
    for fn in tries:
        try:
            fn()
            return True
        except Exception:
            continue
    return False


def _bind(port, tries=12):
    """Порт завгүй бол дараагийнхыг оролдоно."""
    last = None
    for p in range(port, port + tries):
        try:
            return ThreadingHTTPServer(("127.0.0.1", p), Handler), p
        except OSError as exc:
            last = exc
            continue
    raise last


def serve(port=8777, open_browser=True, prescan=True):
    httpd, port = _bind(port)
    url = "http://127.0.0.1:%d/" % port
    line = "=" * 62
    print("\n  " + line)
    print("     ЛАБОРАТОРИЙН QC ШАЛГАГЧ АЖИЛЛАЖ БАЙНА")
    print("     Хаяг:  %s" % url)
    print("     Браузер нээгдэхгүй бол дээрх хаягийг хуулж тавина уу.")
    print("     Зогсоохдоо энэ цонхонд Ctrl+C дарна.")
    print("  " + line + "\n", flush=True)

    # Бодит хаягийг файлд бичнэ (run_qc.bat үүнийг уншиж браузер нээнэ)
    try:
        out = load_config().out_dir
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, "url.txt"), "w", encoding="utf-8") as fh:
            fh.write(url)
        with open(os.path.join(os.getcwd(), "QC шалгагчийг нээх.url"), "w", encoding="utf-8") as fh:
            fh.write("[InternetShortcut]\nURL=%s\n" % url)
    except Exception:
        pass

    if prescan:
        print("  Анхны шалгалт эхэлж байна… (эхний удаа 1-2 минут)", flush=True)
        threading.Thread(target=rescan, daemon=True).start()

    if open_browser:
        threading.Timer(1.5, lambda: open_url(url)).start()

    # Аюулгүйн тор: 12 секундын дараа хуудас нэг ч удаа нээгдээгүй бол дахин оролдоно
    def _fallback():
        if STATE["served"]:
            return
        if not open_url(url):
            print("  Браузерыг автоматаар нээж чадсангүй. Дээрх хаягийг гараар нээнэ үү.", flush=True)
    threading.Timer(12.0, _fallback).start()

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nЗогслоо.")
    finally:
        httpd.server_close()
