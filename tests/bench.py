from playwright.sync_api import sync_playwright
import subprocess,os,time
from pathlib import Path
Path("screens").mkdir(exist_ok=True)
errors=[]
srv=subprocess.Popen(["node","server/index.ts"],env={**os.environ,"PORT":"3189"})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  for q in [0,1]:
   p=b.new_page(viewport=dict(width=1000,height=600))
   p.on("pageerror",lambda e:errors.append(str(e)))
   p.on("console",lambda m:errors.append(m.text[:300]) if m.type=="error" else None)
   p.set_default_timeout(14000)
   p.add_init_script("localStorage.nf=JSON.stringify({name:'NOVA',quality:%d})"%q)
   p.goto("http://127.0.0.1:3189")
   p.wait_for_selector("#online:has-text('在线')",state="attached")
   def click(k):p.locator('[data-act="'+k+'"]').first.click()
   def snap(k):p.screenshot(path="screens/"+k+".jpg",quality=93)
   if q==0:
    click("settings");click("keys");click("bind:KeyF");p.keyboard.press("g");assert "G" in p.locator('[data-act="bind:KeyF"]').inner_text()
    click("defaults");p.locator('#overlay [data-act="settings"]').click();click("close")
    click("career");snap("career");click("close")
    click("kit")
    for i in range(6):
     click("preview:"+str(i));p.mouse.move(40,160);p.wait_for_timeout(210);snap("equipment"+str(i))
    click("close")
   click("modes");p.mouse.move(10,10);snap("modes");click("play:TIME")
   p.wait_for_selector("#health:has-text('100')")
   p.mouse.click(500,300)
   p.keyboard.press("F3")
   p.wait_for_timeout(4600)
   samples=p.evaluate("""async()=>{let a=[];let t=performance.now();while(performance.now()-t<6000){await new Promise(requestAnimationFrame);a.push(performance.now())}return 1000*(a.length-1)/(a.at(-1)-a[0])}""")
   print(q,round(samples,2),p.locator("#debug").inner_text(),flush=True)
   snap("benchmark"+str(q))
   p.close()
  b.close()
finally:
 srv.terminate()
 print("errors",errors)
 assert not errors
