from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,os,sys,time
stage=sys.argv[1]
Path("screens").mkdir(exist_ok=True)
errors=[]
srv=subprocess.Popen(["node","server/index.ts"],env={**os.environ,"PORT":"3188"})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  p=b.new_page(viewport=dict(width=1000,height=600))
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on("console",lambda m:errors.append(m.text[:260]) if m.type=="error" else None)
  p.set_default_timeout(9000)
  p.add_init_script('localStorage.nf=JSON.stringify({quality:1,name:"NOVA"})')
  p.goto('http://127.0.0.1:3188')
  def click(k):p.locator('[data-act="'+k+'"]').first.click()
  def snap(k):p.screenshot(path="screens/"+k+".jpg",quality=90)
  p.wait_for_selector("#online:has-text('在线')",state="attached")
  if stage in ["4","5"]:
   snap("menu"+stage);click("kit");p.wait_for_timeout(500);snap("kit"+stage);click("close")
  if stage in ["3","4","5"]:
   click("create");p.select_option("#map",{"3":"天际都市","4":"极地基地","5":"日落"}[stage]);p.select_option("#mode",{"3":"CORE","4":"ESCORT","5":"TIME"}[stage]);click("make");click("start")
  else:click("quick")
  p.wait_for_selector('#health:has-text("100")')
  p.mouse.click(500,300);p.wait_for_timeout(3200)
  if stage=="1":
   p.keyboard.press("f");p.wait_for_timeout(800);snap("inspect");p.wait_for_timeout(1400)
  if stage=="2":
   p.keyboard.down("Shift");p.keyboard.down("w");p.wait_for_timeout(550);p.keyboard.down("Control");p.wait_for_timeout(160)
  snap("stage"+stage)
  if stage=="5":
   p.keyboard.press("F3");p.wait_for_timeout(2500);print(p.locator("#debug").inner_text())
  print(p.locator("#top").inner_text())
  b.close()
finally:
 srv.terminate()
 print("errors",errors)
 assert not errors
