"""Browser regression for the equipment turntable. Run after npm run build."""
import os
import subprocess
from playwright.sync_api import sync_playwright


server = subprocess.Popen(["node", "server/index.ts"], env={**os.environ, "PORT": "3196"})
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM"),
            args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
        )
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:3196")
        page.click('[data-act="kit"]')
        canvas = page.locator("#turntable")
        canvas.wait_for()
        bounds = canvas.bounding_box()
        x = bounds["x"] + bounds["width"] / 2
        y = bounds["y"] + bounds["height"] / 2

        # Compare silhouettes so animated lights don't affect the result.
        def silhouette():
            return canvas.evaluate("""async c => {
              const gl=c.getContext('webgl2');
              const pixels=new Uint8Array(c.width*c.height*4);
              // The browser may clear the buffer after compositing. Sample
              // inside the animation frame, skipping idle frames at 30 Hz.
              for (let i=0; i<24; i++) {
                await new Promise(requestAnimationFrame);
                gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
                let count=0;
                for(let j=3;j<pixels.length;j+=4) if(pixels[j]>128) count++;
                if(count) return count;
              }
              throw Error('No frame rendered');
            }""")

        initial = silhouette()
        assert initial > 1000
        page.mouse.move(x, y)
        page.mouse.down()
        canvas.dispatch_event("pointermove", {"pointerId": 92, "clientX": x+80, "clientY": y})
        canvas.dispatch_event("pointercancel", {"pointerId": 92})
        assert abs(silhouette() - initial) < initial * 0.02
        page.mouse.move(x - 90, y)
        rotated = silhouette()
        assert abs(rotated - initial) > initial * 0.1
        page.mouse.up()
        page.mouse.move(x, y)
        assert abs(silhouette() - rotated) < rotated * 0.02
        page.mouse.dblclick(x, y)
        assert abs(silhouette() - initial) < initial * 0.02
        surface = canvas.element_handle()
        page.click('[data-act="preview:2"]')
        assert canvas.get_attribute("data-id") == "2"
        assert silhouette() > 1000
        page.click('[data-act="close"]')
        page.click('[data-act="kit"]')
        assert canvas.evaluate("(current, old) => current === old", surface)
        assert abs(silhouette() - initial) < initial * 0.02
        assert not errors, errors
        print("Independent pointers, drag, release and reset passed", initial, rotated)
        browser.close()
finally:
    server.terminate()
