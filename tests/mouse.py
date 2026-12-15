"""Replay isolated mouse spikes inside a real locked Chrome game session."""
import json, math, os, subprocess
from playwright.sync_api import sync_playwright

samples, errors = [], []
def outgoing(packet):
    if isinstance(packet, str) and packet.startswith('42["input",'):
        u = json.loads(packet[2:])[1]
        samples.append((u["a"], u["b"]))

srv = subprocess.Popen(["node", "server/index.ts"], env={**os.environ, "PORT":"3195"})
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
        p = b.new_page(viewport={"width":1000,"height":600})
        p.on("websocket", lambda ws: ws.on("framesent", outgoing))
        p.on("pageerror", lambda exc: errors.append(str(exc)))
        p.add_init_script("localStorage.nf=JSON.stringify({quality:0})")
        p.goto("http://127.0.0.1:3195")
        p.wait_for_selector("#online:has-text('在线')", state="attached")
        p.click('[data-act="modes"]')
        p.click('[data-act="play:TRAIN"]')
        p.wait_for_selector('#health:has-text("100")')
        p.mouse.click(500,300)
        p.wait_for_timeout(800)
        assert p.evaluate("!!document.pointerLockElement")
        def delta(moves):
            a,b = samples[-1]
            index = len(samples)
            p.evaluate("""moves=>{for(const [movementX,movementY] of moves)
              document.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY}))}""", moves)
            p.wait_for_timeout(380)
            assert len(samples)>index
            return tuple(round(v,5) for v in (samples[-1][0]-a,samples[-1][1]-b))
        changes=[delta(moves) for moves in [[[800,1]],[[0,-400]],[[10,5]],[[40,0]]*20]]
        print("yaw/pitch radians",changes,"errors",errors)
        assert changes==[(0,0),(0,0),(.02,-.01),(1.6,0)] and not errors
        b.close()
finally:
    srv.terminate()
