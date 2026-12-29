"""E2E: на 360 px нет горизонтальной прокрутки у генераторов.
Запуск: DOKSAM_BASE=/doksam-preview/ npm run build && python3 scripts/e2e-mobile-overflow.py
Нужен python-playwright и Chrome (/usr/bin/google-chrome)."""
import os, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "dist")
BASE_PATH = os.environ.get("DOKSAM_BASE", "/").rstrip("/")
WIDTH = 360

class H(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        if BASE_PATH and path.startswith(BASE_PATH):
            path = path[len(BASE_PATH):] or "/"
        return super().translate_path(path)

srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(H, directory=DIST))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_address[1]}{BASE_PATH}"
FILL = {"schet": "ФИО или название компании", "akt": "ФИО или название компании",
        "dogovor": "ФИО или название компании", "raspiska": "ФИО или название организации",
        "qr-kod-po-rekvizitam": "Иванов Иван Иванович или ООО «Ромашка»"}
MEASURE = "() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]"
failures, errors = [], []

def check(pg, doc, state):
    sw, cw = pg.evaluate(MEASURE)
    ok = sw <= cw
    print(f"{'OK ' if ok else 'FAIL'} {doc:22} {state:10} scrollWidth={sw} clientWidth={cw}")
    if not ok:
        failures.append((doc, state, sw, cw))

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, executable_path="/usr/bin/google-chrome")
    ctx = b.new_context(viewport={"width": WIDTH, "height": 800}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    for doc, placeholder in FILL.items():
        url = f"{BASE}/{doc}/"
        pg.goto(url, wait_until="networkidle")
        pg.evaluate("localStorage.clear()")
        pg.goto(url, wait_until="networkidle")
        check(pg, doc, "empty")
        sample = pg.locator("button:has-text('Показать пример')")
        if sample.count():
            sample.first.click(); pg.wait_for_timeout(300)
            check(pg, doc, "sample")
        pg.goto(url, wait_until="networkidle")
        pg.locator(f"input[placeholder='{placeholder}']").first.fill("ООО «Северная мастерская»")
        pg.wait_for_timeout(200)
        check(pg, doc, "filled")
        more = pg.locator("summary", has_text="ИНН и адрес заказчика")
        if more.count():
            more.first.click(); pg.wait_for_timeout(200)
            check(pg, doc, "inn open")
            inn = pg.locator("details.mvp-more:has(summary:text('ИНН и адрес заказчика')) input[inputmode=numeric]")
            inn.fill("123"); pg.wait_for_timeout(200)
            check(pg, doc, "bad inn")
    b.close()
srv.shutdown()
if errors:
    print("JS errors:", errors)
sys.exit(1 if failures or errors else 0)
