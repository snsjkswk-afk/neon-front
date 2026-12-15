from playwright.sync_api import sync_playwright
import subprocess,time,os
server=subprocess.Popen(['node','server/index.ts'],env={**os.environ,'PORT':'3131'})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  def page():
   p=b.new_page(viewport=dict(width=800,height=500))
   p.on("pageerror",lambda e:print('ERROR',e,e.stack))
   p.on('console',lambda m:print(m.type,m.text[:450]) if m.type in ['error','warning'] else None)
   p.add_init_script("localStorage.nf=JSON.stringify({quality:0})")
   p.goto('http://127.0.0.1:3131')
   p.wait_for_selector('#online:has-text("在线")',state='attached',timeout=30000)
   return p
  def click(p,a):print("click",a);p.locator('[data-act="'+a+'"]').first.click(timeout=20000)
  p=page()
  p.wait_for_timeout(700)
  if os.getenv('SNAP'):p.screenshot(path='/tmp/menu.jpg')
  click(p,'quick')
  p.wait_for_selector('#health:has-text("100")')
  p.mouse.click(400,250);p.wait_for_timeout(1800)
  p.keyboard.up('w')
  print('lock',p.evaluate('!!document.pointerLockElement'))
  p.keyboard.press('F3')
  p.keyboard.down('Tab');print('HUD',p.evaluate('document.body.innerText.slice(-550)'));p.wait_for_selector('#board tr',state='attached',timeout=15000)
  assert p.locator('#board tr').count()==17
  print('15 AI',p.locator('#board').inner_text()[:130])
  p.keyboard.up('Tab')
  print(p.locator('#debug').inner_text())
  if os.getenv('SNAP'):p.screenshot(path='/tmp/game.jpg',timeout=80000)
  p.close()
  b.close()
finally:
 server.terminate()
