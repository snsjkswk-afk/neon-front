"""Check pointer spikes and interrupted input in a locked Chrome session."""
import json, math, os, subprocess
from playwright.sync_api import sync_playwright

samples, errors = [], []
frames = []
def incoming(packet):
    if not isinstance(packet, str) or not packet.startswith('42['):
        return
    event, *args = json.loads(packet[2:])
    if event == "identity":
        frames.clear()
        incoming.uid = args[0]
    if event == "frame":
        state = args[0]["d"].get(incoming.uid)
        if state:
            frames.append((args[0]["t"], state[1]))

def outgoing(packet):
    if isinstance(packet, str) and packet.startswith('42["input",'):
        u = json.loads(packet[2:])[1]
        samples.append(u)

srv = subprocess.Popen(["node", "server/index.ts"], env={**os.environ, "PORT":"3195"})
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
        p = b.new_page(viewport={"width":1000,"height":600})
        p.on("websocket", lambda ws: ws.on("framesent", outgoing))
        p.on("websocket", lambda ws: ws.on("framereceived", incoming))
        p.on("pageerror", lambda exc: errors.append(str(exc)))
        p.add_init_script("localStorage.nf=JSON.stringify({quality:0})")
        # Simulate background throttling without pausing WebSocket delivery.
        p.add_init_script("""{
          const interval = window.setInterval.bind(window);
          window.setInterval = (callback, delay, ...args) =>
            interval(delay === 1000/30 ? (...a) => {
              if (!window.freezeInput) callback(...a);
            } : callback, delay, ...args);
        }""")
        p.goto("http://127.0.0.1:3195")
        p.wait_for_selector("#online:has-text('在线')", state="attached")
        p.click('[data-act="modes"]')
        p.click('[data-act="play:TRAIN"]')
        p.wait_for_selector('#health:has-text("100")')
        p.mouse.click(500,300)
        p.wait_for_timeout(800)
        assert p.evaluate("!!document.pointerLockElement")
        for key in ("c", "w", "Shift"):
            p.keyboard.down(key)
        p.mouse.down(button="right")
        p.wait_for_timeout(450)
        assert samples[-1]["low"] and samples[-1]["run"] and samples[-1]["f"] == 1
        assert p.evaluate("!!document.pointerLockElement")
        p.mouse.up(button="right")
        for key in ("Shift", "w", "c"):
            p.keyboard.up(key)
        p.wait_for_timeout(400)
        assert not samples[-1]["low"] and not samples[-1]["run"] and not samples[-1]["f"]
        print("crouch, forward, sprint and right mouse held and released")
        def delta(moves):
            a,b = samples[-1]["a"],samples[-1]["b"]
            index = len(samples)
            p.evaluate("""moves=>{for(const [movementX,movementY] of moves)
              document.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY}))}""", moves)
            p.wait_for_timeout(380)
            assert len(samples)>index
            return tuple(round(v,5) for v in (samples[-1]["a"]-a,samples[-1]["b"]-b))
        changes=[delta(moves) for moves in [[[800,1]],[[0,-400]],[[10,5]],[[40,0]]*20]]
        print("yaw/pitch radians",changes,"errors",errors)
        assert changes==[(0,0),(0,0),(.02,-.01),(1.6,0)] and not errors
        p.keyboard.press("2")
        for action in ["blur", "chat"]:
            p.keyboard.down("w")
            p.keyboard.down("Shift")
            p.mouse.down()
            p.wait_for_timeout(250)
            held = samples[-1]
            assert held["fire"] and held["run"] and held["f"] == 1 and held["slot"] == 1
            p.evaluate("window.freezeInput = true")
            p.wait_for_timeout(100)
            index = len(samples)
            if action == "blur":
                p.evaluate("window.dispatchEvent(new Event('blur'))")
            else:
                p.keyboard.down("Tab")
                p.wait_for_selector("#board:not([hidden])")
                p.keyboard.press("Enter")
                assert p.locator("#chat").is_visible()
                assert p.locator("#board").is_hidden()
            p.wait_for_timeout(200)
            assert len(samples) > index, "no stop packet on " + action
            released = samples[-1]
            assert not any(released[k] for k in ("fire","run","f","r","low","jump","reload"))
            assert all(released[k] == held[k] for k in ("a","b","slot"))
            print(action, "released controls with input timer suspended")
            p.mouse.up()
            p.keyboard.up("w")
            p.keyboard.up("Shift")
            p.keyboard.up("Tab")
            if action == "chat":
                p.keyboard.press("Enter")
            p.evaluate("window.freezeInput = false")
        assert frames[-1][0] >= 0 and frames[-1][1] == 0
        # Both key events happen in the same JS task, between input samples.
        def tap_jump():
            p.evaluate("""() => {
              for (const type of ['keydown', 'keyup'])
                document.dispatchEvent(new KeyboardEvent(type, {code:'Space'}));
            }""")
        start = len(frames)
        tap_jump()
        p.wait_for_timeout(250)
        assert frames[-1][1] > 0, "short tap never reached the server"
        tap_jump()
        p.wait_for_timeout(950)
        heights = [y for _, y in frames[start:]]
        assert heights[-1] == 0 and 1 < max(heights) < 1.5, heights
        assert sum(y > 0 and (i == 0 or heights[i-1] == 0) for i,y in enumerate(heights)) == 1
        print("short tap registered, no midair or delayed second jump")
        start = len(frames)
        p.keyboard.down("Space")
        p.wait_for_timeout(1100)
        p.keyboard.up("Space")
        p.wait_for_timeout(700)
        heights = [y for _, y in frames[start:]]
        assert heights[-1] == 0 and sum(y > 1 and (i == 0 or heights[i-1] <= 1)
                                         for i,y in enumerate(heights)) == 2, heights
        print("holding jump still repeats on landing")
        dialogs = []
        def cancel_close(dialog):
            dialogs.append(dialog.type)
            dialog.dismiss()
        p.on("dialog", cancel_close)
        p.context.new_cdp_session(p).send("Page.close")
        p.wait_for_timeout(400)
        assert dialogs == ["beforeunload"] and not p.is_closed(), dialogs
        print("accidental close cancelled")
        assert not errors, errors
        b.close()
finally:
    srv.terminate()
