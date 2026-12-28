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
     speak(u){now=u;said.push([u.text,u.voice?u.voice.name:'',u.rate]);if(%s){setTimeout(()=>{if(now===u&&u.onstart)u.onstart();},5);setTimeout(()=>{if(now===u){now=null;if(u.onend)u.onend();}},40);}}};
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
    # First only the courses, as icons; Back returns to them.
    expect(page.locator('[data-course]')).to_have_count(5);assert page.locator('#ln-course').is_hidden() and page.locator('.ln-stage').is_hidden() and page.locator('button[type=submit]').is_hidden()
    page.locator('[data-course=class-ten]').click();expect(page.locator('#ln-pos')).to_be_visible();page.locator('.back').first.click();expect(page.locator('#ln-courses')).to_be_visible();assert page.locator('.ln-stage').is_hidden()
    page.locator('[data-course=ssc-gd]').click();page.locator('#ln-subjects button').nth(2).click()
    expect(page.locator('#ln-course option')).to_have_count(5);expect(page.locator('#ln-subjects button')).to_have_count(4)
    expect(page.locator('#ln-topics button')).to_have_count(36);expect(page.locator('#ln-topics button:enabled')).to_have_count(36);page.locator('[data-topic=vijayanagar]').click()
    expect(page.locator('#ln-pos')).to_have_text('हिस्सा 1/6 · विजयनगर साम्राज्य')
    page.locator('#ln-play').click();expect(page.locator('#ln-play')).to_contain_text('रोकें')
    page.clock.run_for(900);assert said(page)[0][1]=='phone';assert 'तेरह सौ छत्तीस' in said(page)[1][0],said(page)
    page.locator('#ln-play').click();n=len(said(page));page.clock.run_for(3000);assert len(said(page))==n  # stopped means stopped
    page.locator('#ln-play').click();page.clock.run_for(20000)
    lines=[t for t,_,_ in said(page)];assert len(set(lines))==24,len(set(lines))  # the whole lesson, by itself
    expect(page.locator('#ln-note')).to_contain_text('पाठ पूरा हुआ');expect(page.locator('#ln-play')).to_contain_text('लेक्चर चलाओ')
    print('PASS lesson plays to the end by itself with the phone\'s Hindi voice; stop works')
    page.locator('#ln-next').click();page.locator('.ln-part').nth(1).locator('li button').nth(2).click();page.clock.run_for(10)
    assert said(page)[-1][0]=='यहां के खंडहर यूनेस्को की विश्व धरोहर हैं।';expect(page.locator('.ln-part').nth(1).locator('li').nth(2)).to_have_attribute('aria-current','true')
    page.locator('#ln-speed').select_option('0.75');page.clock.run_for(10);assert said(page)[-1][2]==0.75;page.locator('#ln-play').click()
    page.locator('#ln-course').select_option('interview');expect(page.locator('#ln-pos')).to_contain_text('इंटरव्यू क्या होता है');expect(page.locator('#ln-topics button:enabled')).to_have_count(4)
    page.locator('#ln-course').select_option('ssc-gd');expect(page.locator('.ln-stage')).to_be_visible();expect(page.locator('#ln-pos')).to_contain_text('संख्या पद्धति');page.locator('[data-topic=percentage]').click();expect(page.locator('#ln-pos')).to_contain_text('प्रतिशत')
    assert page.url.endswith('#percentage')
    # Questions: 3 right, 1 wrong, 1 left out.
    for i,a in enumerate(['30','25%','₹600','₹200']):page.locator('.ln-q').nth(i).get_by_text(a,exact=True).click()
    page.locator('#tool-form [type=submit]').click();expect(page.locator('#result')).to_contain_text('3/5 (1 सवाल छूटे)')
    expect(page.locator('.ln-q.good')).to_have_count(3);expect(page.locator('.ln-why').nth(3)).to_contain_text('सही जवाब: ₹600')
    # Ask the teacher, then open the chapter it names; every chapter of every course opens.
    page.locator('#ln-question').fill('sandhi kya hai');page.keyboard.press('Enter');expect(page.locator('#ln-answer h4')).to_have_text('संधि यानी मेल')
    page.locator('#ln-answer .button').click();assert 'विद्या और आलय' in ' '.join(t for t,_,_ in said(page)[-3:])
    page.locator('.ln-more').first.click();expect(page.locator('#ln-title')).to_contain_text('संधि')
    # A doubt during the lecture: it waits, answers in the same box, and goes on.
    page.locator('#ln-play').click();expect(page.locator('#ln-play')).to_contain_text('रोकें');page.locator('#ln-question').click();expect(page.locator('#ln-play')).to_contain_text('लेक्चर चलाओ')
    page.locator('#ln-question').fill('200 ka 15%');page.locator('#ln-askgo').click();expect(page.locator('#ln-answer')).to_contain_text('30');page.get_by_text('लेक्चर आगे चलाओ').click();expect(page.locator('#ln-play')).to_contain_text('रोकें');page.locator('#ln-play').click()
    expect(page.locator('#ln-title')).to_contain_text('संधि');page.screenshot(path=str(shots/'hindi-learn-chapter.png'),full_page=True)
    page.locator('#ln-question').fill('बिरयानी की विधि');page.locator('#ln-askgo').click();expect(page.locator('#ln-answer')).to_contain_text('नहीं है')
    wide=page.evaluate('''()=>{const bad=[];for(const l of SmartLessons.LESSONS){const c=document.querySelector('#ln-course');for(const o of SmartCourses)if(o.subjects.some(s=>s.chapters.some(k=>k[0]===l.id))){const i=o.subjects.findIndex(s=>s.chapters.some(k=>k[0]===l.id));c.value=o.id;c.dispatchEvent(new Event('change'));document.querySelectorAll('#ln-subjects button')[i].click();document.querySelector('[data-topic='+l.id+']').click();if(document.querySelectorAll('.ln-part').length!==l.parts.length||document.documentElement.scrollWidth>390)bad.push(l.id);break;}}return bad;}''');assert not wide,wide
    page.locator('#ln-course').select_option('ssc-gd');page.locator('#ln-subjects button').nth(2).click();page.locator('[data-topic=current-affairs]').click();page.wait_for_url('**/hi/tools/mock-test/#week');expect(page.locator('#mt-mode')).to_have_value('week')
    ctx.close();print('PASS tap a line, speed, change topic and questions')

    for name,script in (('no Hindi voice',fake("[{lang:'en-US',name:'en'}]")),('voice never starts',fake('[]',False))):
        ctx,page=opened('/tools/learn/#inventions',script);expect(page.locator('#ln-pos')).to_contain_text('आविष्कार')
        page.locator('#ln-play').click();page.clock.run_for(6100);expect(page.locator('#ln-note')).to_contain_text('No Hindi voice was found')
        page.clock.run_for(8000);assert page.locator('#ln-lines li').nth(0).get_attribute('aria-current') is None  # moves on, silently
        ctx.close()
    print('PASS without a voice the lesson says so and still runs')

    # A chapter with a recording: it plays (not the phone's voice), the line follows it, a tapped line starts there, and the next part comes by itself.
    ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block');page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script(fake(HINDI)+"const A=window.Audio;window.Audio=function(){const a=new A();window.heard=window.heard||a;return a;};");page.goto(base+'/hi/tools/learn/#ratio')
    page.locator('#ln-play').click();page.wait_for_function("heard.src.includes('ratio-1-1.')&&heard.currentTime>0.3");assert not said(page)
    page.evaluate('heard.playbackRate=16');page.wait_for_function("heard.src.includes('ratio-1-2.')&&!heard.paused");expect(page.locator('.ln-part').nth(0).locator('li').nth(1)).to_have_attribute('aria-current','true')
    page.locator('.ln-part').nth(0).locator('li button').nth(2).click();page.wait_for_function("heard.src.includes('ratio-1-3.')&&heard.currentTime>0.1")
    page.evaluate('heard.playbackRate=16');page.wait_for_function("heard.src.includes('ratio-2-1.')&&heard.currentTime>0.1");expect(page.locator('#ln-pos')).to_contain_text('हिस्सा 2/4')
    page.locator('#ln-play').click();assert page.evaluate('heard.paused') and not said(page)
    page.route('**/assets/voice/**',lambda r:r.abort());page.locator('#ln-prev').click();page.locator('#ln-play').click();page.wait_for_function('said.length>1');assert said(page)[0][0].startswith('राम के पास')  # no recording: the phone's voice
    ctx.close();print('PASS recorded lecture: plays, follows the lines, falls back to the phone\'s voice')

    # Forms box: days are counted from the phone's own date, closed forms go, and "practice paper" opens that exam.
    ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block',timezone_id='Asia/Kolkata');page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.set_fixed_time('2026-12-28T10:00:00+05:30');page.goto(base+'/hi/tools/mock-test/');expect(page.locator('[data-exam=up-police-constable] .open')).to_have_text('फॉर्म खुला है');expect(page.locator('[data-exam=rrb-group-d] .open')).to_have_count(0);page.goto(base+'/hi/');assert page.locator('.dash>a[href="/hi/tools/typing-test/"]').count()==1 and page.locator('.dash>a').count()==6 and 'SSC' not in page.locator('.dash>a').all_inner_texts().__str__();assert page.locator('.form-card').first.is_hidden();page.locator('.forms summary').click();expect(page.locator('.form-state')).to_have_text(['7 दिन बाकी','13 दिन बाकी','8 दिन बाद खुलेगा'])
    page.locator('.form-card').nth(1).get_by_text('अभ्यास पेपर').click();expect(page.locator('#mt-exam')).to_have_value('up-police-constable')
    page.locator('.forms summary').click();page.locator('.form-card').nth(2).get_by_text('अभ्यास पेपर').click();expect(page.locator('#mt-exam')).to_have_value('rrb-group-d')
    page.clock.set_fixed_time('2027-01-05T10:00:00+05:30');page.goto(base+'/tools/learn/');expect(page.locator('.form-state')).to_have_text(['5 days left','29 days left'])
    page.clock.set_fixed_time('2027-03-01T10:00:00+05:30');page.goto(base+'/');expect(page.locator('.forms')).to_have_count(0);ctx.close()
    print('PASS forms box: days left, closed forms hidden, practice paper link')

    # Pictures of every part, for a person to look at; nothing may be wider than the phone.
    ctx,page=opened('/hi/tools/learn/#ssc-gd',fake(HINDI));page.screenshot(path=str(shots/'hindi-learn.png'),full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth')<=390
    assert not errors,errors;assert not external,external
    page.evaluate('''()=>{const S=SmartLessons;document.body.innerHTML='<div id=sheet></div>';const d=document.getElementById('sheet');d.style.cssText='display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:6px;background:#fff';
      for(const l of S.LESSONS)for(const p of l.parts)if(p.art)d.insertAdjacentHTML('beforeend','<svg viewBox="0 0 400 225" font-family="system-ui,sans-serif">'+p.art()+'</svg>');}''')
    page.set_viewport_size({'width':1800,'height':900});page.screenshot(path=str(shots/'learn-pictures.png'),full_page=True)
    browser.close()
print('PASS learn page: no errors, no outside requests')
