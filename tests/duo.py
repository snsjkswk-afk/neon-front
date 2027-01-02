"""Run after npm run build. Set NF_STREAK=1 for five consecutive eliminations."""
from playwright.sync_api import sync_playwright
import subprocess, os,json,time
server=subprocess.Popen(['node','server/index.ts'],env={**os.environ,'PORT':'3132'})
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  last={};ids={};seen={};errors=[];messages=[]
  def observe(idx,data):
   if not isinstance(data,str) or not data.startswith('42['):return
   m=json.loads(data[2:])
   if m[0]=='identity':ids[idx]=m[1]
   if m[0]=='chat' and idx==1:messages.append(m[1])
   if m[0]=='frame':
    for k,v in m[1]['d'].items():
     last[k]=v;seen.setdefault((idx,k),[]).append(v[0])
  def page(i):
   p=b.new_page(viewport=dict(width=640,height=420))
   p.on('websocket',lambda ws:ws.on('framereceived',lambda data:observe(i,data)))
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
   p.add_init_script("localStorage.nf ??= JSON.stringify({quality:0})")
   p.goto('http://127.0.0.1:3132')
   p.wait_for_selector('#online:has-text("在线")',state='attached')
   return p
  def click(p,a):print('click',a);p.locator('[data-act="'+a+'"]').first.evaluate('e=>e.click()')
  streak = os.getenv('NF_STREAK') == '1'
  a=page(0)
  assert a.locator('#keyArt').evaluate('e=>e.complete && e.naturalWidth>0')
  click(a,'arena:-1')
  assert a.inner_text('#arenaName')=='霓虹港湾 · 深夜'
  click(a,'arena:1')
  assert a.inner_text('#arenaName')=='日落港湾'
  click(a,'arena:1')
  a.reload()
  a.wait_for_selector('#online:has-text("在线")',state='attached')
  assert a.inner_text('#arenaName')=='天际都市'
  click(a,'modes')
  assert a.input_value('#quickmap')=='天际都市'
  click(a,'close')
  for live in [True,False]:
   a.click('[data-act="scene"]')
   assert a.locator('#menu.live').count()==int(live)
  click(a,'create')
  # This fixed-aim duel requires an open centre lane. Sunset has spawn cover.
  assert a.input_value('#map')=='天际都市'
  a.select_option('#difficulty','-1');a.select_option('#goal','5' if streak else '1');click(a,'make')
  a.wait_for_selector('h2:has-text("房间")')
  code=a.locator('h2').inner_text()[-6:]
  p=page(1);click(p,'join');p.fill('#code',code);click(p,'enter');click(p,'ready')
  a.wait_for_selector('td:has-text("已准备")');click(a,'start')
  for q in [a,p]:q.wait_for_selector('#health:has-text("100")')
  # Simulate IME candidate keys in a real composition, then submit once.
  a.bring_to_front()
  a.keyboard.press('Enter')
  chat=a.locator('#chat')
  ime=a.context.new_cdp_session(a)
  ime.send('Input.imeSetComposition',dict(text='jihe',selectionStart=4,selectionEnd=4))
  for key,code,composing in [('Enter',13,True),('Escape',27,True),('Enter',229,False)]:
   chat.dispatch_event('keydown',dict(code=key,keyCode=code,isComposing=composing))
   assert chat.is_visible() and chat.input_value()=='jihe', 'IME interrupted by '+key
   assert a.locator('#overlay').is_hidden()
  ime.send('Input.insertText',dict(text='集合'))
  assert chat.input_value()=='集合'
  a.keyboard.press('Enter')
  p.wait_for_selector('#log div:has-text("集合")',timeout=3000)
  assert chat.is_hidden() and len(messages)==1 and messages[0].endswith('集合'),messages
  ime.detach()
  print('IME confirmation and chat delivery passed')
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
