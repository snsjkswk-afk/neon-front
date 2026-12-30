"""Smoke test for a live 8v8 beacon match after npm run build."""
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

server = subprocess.Popen(["node", "server/index.ts"], env={**os.environ, "PORT": "3197"})
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        page = browser.new_page(viewport=dict(width=1152, height=648))
        errors, drops, pickups, scores = [], [], [], []

        def frame(data):
            if not isinstance(data, str) or not data.startswith("42["):
                return
            event, *args = json.loads(data[2:])
            if event == "collect":
                pickups.append(args)
            if event == "frame":
                if args[0].get("beacons"):
                    drops.append(args[0]["t"])
                if sum(args[0]["s"]) > 0:
                    scores.append(args[0]["s"])

        page.on("websocket", lambda s: s.on("framereceived", frame))
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text[:200]) if m.type == "error" else None)
        page.goto("http://127.0.0.1:3197")
        page.wait_for_selector('#online:has-text("在线")', state="attached")
        page.click('[data-act="modes"]')
        page.select_option("#quickmap", value="天际都市")
        page.click('[data-act="play:BEACON"]')
        page.wait_for_selector('#top:has-text("信标争夺")')
        page.mouse.click(576, 324)
        page.wait_for_function("() => document.querySelector('#top').innerText.includes('m ·')")
        if os.getenv("BEACON_SCREEN"):
            page.screenshot(path=os.environ["BEACON_SCREEN"])
        for _ in range(160):
            if scores and pickups:
                break
            page.wait_for_timeout(250)
        print("Drops seen in frames", len(drops), "pickups", len(pickups), "score", scores[-1:], errors)
        assert drops and scores and any(p[1] for p in pickups) and not errors
        browser.close()
finally:
    server.terminate()
