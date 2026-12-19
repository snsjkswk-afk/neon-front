"""Run after npm run build. Set NF_STREAK=1 for five consecutive eliminations."""
from playwright.sync_api import sync_playwright
import subprocess, os,json,time
server=subprocess.Popen(['node','server/index.ts'],env={**os.environ,'PORT':'3132'})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  last={};ids={};seen={};errors=[]
  def observe(idx,data):
   if not isinstance(data,str) or not data.startswith('42['):return
   m=json.loads(data[2:])
   if m[0]=='identity':ids[idx]=m[1]
   if m[0]=='frame':
    for k,v in m[1]['d'].items():
     last[k]=v;seen.setdefault((idx,k),[]).append(v[0])
  def page(i):
   p=b.new_page(viewport=dict(width=640,height=420))
   p.on('websocket',lambda ws:ws.on('framereceived',lambda data:observe(i,data)))
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
   p.add_init_script("localStorage.nf=JSON.stringify({quality:0})")
   p.goto('http://127.0.0.1:3132')
   p.wait_for_selector('#online:has-text("在线")',state='attached')
   return p
  def click(p,a):print('click',a);p.locator('[data-act="'+a+'"]').first.evaluate('e=>e.click()')
  streak = os.getenv('NF_STREAK') == '1'
  a=page(0);click(a,'create');a.select_option('#difficulty','-1');a.select_option('#goal','5' if streak else '1');click(a,'make')
  a.wait_for_selector('h2:has-text("房间")')
  code=a.locator('h2').inner_text()[-6:]
  p=page(1);click(p,'join');p.fill('#code',code);click(p,'enter');click(p,'ready')
  a.wait_for_selector('td:has-text("已准备")');click(a,'start')
  for q in [a,p]:q.wait_for_selector('#health:has-text("100")')
  a.wait_for_timeout(3100)
  for i,q in enumerate([a,p]):
   q.bring_to_front()
   q.keyboard.down('w')
   for j in range(40):
    q.wait_for_timeout(300)
    xs=seen.get((1-i,ids[i]),[0])
    if max(xs)-min(xs)>2:break
   q.keyboard.up('w')
  a.wait_for_timeout(800)
  for i in [0,1]:
   xs=seen[i,ids[1-i]]
   print(i,ids[i],len(xs),min(xs),max(xs))
   assert max(xs)-min(xs)>1
  before=ids[1];p.reload();p.wait_for_selector('#health:has-text("100")')
  assert ids[1]==before
  print('reload passed',errors)
  a.bring_to_front()
  a.mouse.click(320,210)
  a.wait_for_timeout(300)
  assert a.evaluate('!!document.pointerLockElement')
  a.mouse.down()
  if streak:
   for n in range(1,6):
    a.wait_for_function("""n => {
      const medal = document.querySelector('#medal');
      return medal && !medal.hidden && medal.querySelectorAll('.pip[fill="white"]').length === n;
    }""",arg=n,timeout=15000)
    assert p.locator('#medal').is_hidden()
    assert a.locator('#medal .title i').text_content() == ('' if n==1 else '×'+str(n))
    print('streak',n)
  # Kill and settlement arrive in the same tick. Only the killer sees the finish.
  a.wait_for_selector('#overlay h2:has-text("胜利")',state='attached',timeout=15000)
  a.mouse.up()
  assert a.locator('#medal.final-hit').is_visible(), "final hit was cleared by settlement"
  assert a.locator('#overlay').is_hidden()
  assert p.locator('#medal').is_hidden()
  a.wait_for_timeout(300)
  assert a.locator('#medal').is_visible()
  if streak:
   a.mouse.click(320,210)
  a.wait_for_selector('h2:has-text("胜利")',timeout=800 if streak else 3000)
  assert a.locator('#medal').is_hidden()
  p.wait_for_selector('h2:has-text("战败")')
  click(a,'start')
  for q in [a,p]:q.wait_for_selector('#hud:not([hidden])')
  assert a.locator('#medal').is_hidden()
  print('score and rematch passed',errors)
  assert not errors
  b.close()
finally:
 server.terminate()
