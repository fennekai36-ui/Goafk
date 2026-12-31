#!/usr/bin/env python3
"""Run only selected scenarios. Keep full diagnostics off the chat transcript."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
LOG = ROOT / ".tools" / "checks"
LOG.mkdir(parents=True, exist_ok=True)
cases = {f.stem: f for f in Path("tests").glob("*.py")}
parser = argparse.ArgumentParser()
parser.add_argument("cases", nargs="+", choices=["lint", "ui", *sorted(cases)])
parser.add_argument("--url", help="Existing HTTPS game page")
parser.add_argument("--screen", default="home", help="Comma-separated UI actions, e.g. treasury,vipHall")
parser.add_argument("--width", type=int, default=390)
args = parser.parse_args()


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(label, command):
    start = time.monotonic()
    log = LOG / (label + ".log")
    with log.open("w") as stream:
        result = subprocess.run(command, stdout=stream, stderr=subprocess.STDOUT)
    if result.returncode:
        print(f"{label} failed, see {log}")
        for line in log.read_text(errors="replace").splitlines()[-12:]:
            print(line[:200])
        sys.exit(result.returncode)
    print(f"{label} OK ({time.monotonic()-start:.1f}s)", flush=True)


def inspect_ui(url):
    from playwright.sync_api import sync_playwright
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
        page = browser.new_page(viewport={"width": args.width, "height": 720})
        page.set_default_timeout(10000)
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto(url)
        page.locator(".intro").wait_for()
        for action in args.screen.split(","):
            if action != "home":
                root = page.locator("dialog") if page.locator("dialog").is_visible() else page
                root.locator(f'[data-a="{action}"]:visible').first.click()
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(400)
        overflow = page.evaluate("""() => {
          const root=document.querySelector('dialog[open]')||document.documentElement
          return root.scrollWidth-root.clientWidth
        }""")
        out = LOG / f"ui-{args.width}.jpg"
        page.screenshot(path=str(out), quality=86)
        print(f"{args.screen} · {out}", flush=True)
        if errors or overflow > 1:
            sys.exit(f"Errors {errors[:3]}, overflow {overflow}px")
        browser.close()


if "lint" in args.cases:
    run("lint", ["npm", "run", "--silent", "lint"])
if set(args.cases) == {"lint"}:
    sys.exit(0)
server = None
try:
    url = args.url
    if not url:
        run("stamp", [sys.executable, "release.py"])
        server = ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
    for label in args.cases:
        if label == "ui":
            inspect_ui(url)
        elif label in cases:
            run(label, [sys.executable, str(cases[label]), url])
finally:
    if server:
        server.shutdown()
        server.server_close()
