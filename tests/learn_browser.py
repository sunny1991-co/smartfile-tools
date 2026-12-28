"""Browser test of the learn page. The browser's voice is replaced by a stand-in that notes what it was asked to say."""
from pathlib import Path
import os, threading, functools, http.server
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'site')))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
shots=ROOT/'preview-output'/'screenshots';shots.mkdir(parents=True,exist_ok=True)
def fake(voices,works=True):
    return '''(()=>{const said=window.said=[];let now=null;
    window.SpeechSynthesisUtterance=function(t){this.text=t;};
    const synth={getVoices:()=>%s,addEventListener(){},cancel(){const u=now;now=null;if(u)setTimeout(()=>u.onerror&&u.onerror({error:'canceled'}),0);},
     speak(u){now=u;said.push([u.text,u.voice?u.voice.name:'',u.rate]);if(%s){setTimeout(()=>{if(now===u&&u.onstart)u.onstart();},5);setTimeout(()=>{if(now===u){now=null;u.onend();}},40);}}};
    Object.defineProperty(window,'speechSynthesis',{value:synth});})();'''%(voices,'true' if works else 'false')
HINDI="[{lang:'en-US',name:'en',localService:true},{lang:'hi_IN',name:'net',localService:false},{lang:'hi-IN',name:'phone',localService:true}]"
with sync_playwright() as p:
    args={'headless':True}
    if os.getenv('CHROMIUM_PATH'): args['executable_path']=os.environ['CHROMIUM_PATH']
    browser=p.chromium.launch(**args);errors=[];external=[]
    def opened(path,script):
        ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block');page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.on('request',lambda r:external.append(r.url) if not r.url.startswith((base,'data:','blob:')) else None)
        page.add_init_script(script);page.clock.install();page.goto(base+path);return ctx,page
    said=lambda page:page.evaluate('window.said')

    ctx,page=opened('/hi/tools/learn/',fake(HINDI))
    expect(page.locator('#ln-course option')).to_have_count(3);expect(page.locator('#ln-subjects button')).to_have_count(4)
    expect(page.locator('#ln-topics button')).to_have_count(20);expect(page.locator('#ln-topics button:enabled')).to_have_count(4);page.locator('[data-topic=vijayanagar]').click()
    expect(page.locator('#ln-pos')).to_have_text('हिस्सा 1/6 · विजयनगर साम्राज्य')
    page.locator('#ln-play').click();expect(page.locator('#ln-play')).to_contain_text('रोकें')
    page.clock.run_for(900);assert said(page)[0][1]=='phone';assert 'तेरह सौ छत्तीस' in said(page)[1][0],said(page)
    page.locator('#ln-play').click();n=len(said(page));page.clock.run_for(3000);assert len(said(page))==n  # stopped means stopped
    page.locator('#ln-play').click();page.clock.run_for(20000)
    lines=[t for t,_,_ in said(page)];assert len(set(lines))==24,len(set(lines))  # the whole lesson, by itself
    expect(page.locator('#ln-note')).to_contain_text('पाठ पूरा हुआ');expect(page.locator('#ln-play')).to_contain_text('सुनो')
    print('PASS lesson plays to the end by itself with the phone\'s Hindi voice; stop works')
    page.locator('#ln-next').click();page.locator('#ln-lines button').nth(2).click();page.clock.run_for(10)
    assert said(page)[-1][0]=='यहां के खंडहर यूनेस्को की विश्व धरोहर हैं।';expect(page.locator('#ln-lines li').nth(2)).to_have_attribute('aria-current','true')
    page.locator('#ln-speed').select_option('0.75');page.clock.run_for(10);assert said(page)[-1][2]==0.75;page.locator('#ln-play').click()
    page.locator('#ln-course').select_option('interview');expect(page.locator('#ln-topics button:enabled')).to_have_count(0);expect(page.locator('.ln-stage')).to_be_hidden();expect(page.locator('#tool-form [type=submit]')).to_be_hidden()
    page.locator('#ln-course').select_option('ssc-gd');expect(page.locator('.ln-stage')).to_be_visible();expect(page.locator('#ln-pos')).to_contain_text('प्रतिशत')
    assert page.url.endswith('#percentage')
    # Questions: 3 right, 1 wrong, 1 left out.
    for i,a in enumerate(['30','25%','₹600','₹200']):page.locator('.ln-q').nth(i).get_by_text(a,exact=True).click()
    page.locator('#tool-form [type=submit]').click();expect(page.locator('#result')).to_contain_text('3/5 (1 सवाल छूटे)')
    expect(page.locator('.ln-q.good')).to_have_count(3);expect(page.locator('.ln-why').nth(3)).to_contain_text('सही जवाब: ₹600')
    ctx.close();print('PASS tap a line, speed, change topic and questions')

    for name,script in (('no Hindi voice',fake("[{lang:'en-US',name:'en'}]")),('voice never starts',fake('[]',False))):
        ctx,page=opened('/tools/learn/#inventions',script);expect(page.locator('#ln-pos')).to_contain_text('आविष्कार')
        page.locator('#ln-play').click();page.clock.run_for(6100);expect(page.locator('#ln-note')).to_contain_text('No Hindi voice was found')
        page.clock.run_for(8000);assert page.locator('#ln-lines li').nth(0).get_attribute('aria-current') is None  # moves on, silently
        ctx.close()
    print('PASS without a voice the lesson says so and still runs')

    # Pictures of every part, for a person to look at; nothing may be wider than the phone.
    ctx,page=opened('/hi/tools/learn/',fake(HINDI));page.screenshot(path=str(shots/'hindi-learn.png'),full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth')<=390
    assert not errors,errors;assert not external,external
    page.evaluate('''()=>{const S=SmartLessons;document.body.innerHTML='<div id=sheet></div>';const d=document.getElementById('sheet');d.style.cssText='display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:6px;background:#fff';
      for(const l of S.LESSONS)for(const p of l.parts)d.insertAdjacentHTML('beforeend','<svg viewBox="0 0 400 225" font-family="system-ui,sans-serif">'+p.art()+'</svg>');}''')
    page.set_viewport_size({'width':1800,'height':900});page.screenshot(path=str(shots/'learn-pictures.png'),full_page=True)
    browser.close()
print('PASS learn page: no errors, no outside requests')
