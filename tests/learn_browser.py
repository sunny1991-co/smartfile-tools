"""Browser test of the learn page. The browser's voice is replaced by a stand-in that notes what it was asked to say."""
from pathlib import Path
import os, time, threading, functools, http.server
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
    # Lists only: a class, all its subjects, the chapters, then the lectures; Back goes one list up each time.
    h1=page.locator('main h1');items=page.locator('#ln-courses>*');tap=lambda to:page.locator(f'#ln-courses a[href="#{to}"]').click();back=lambda:page.locator('.back').first.click()
    expect(items).to_have_count(12);assert page.locator('.ln-stage').is_hidden() and page.locator('button[type=submit]').is_hidden() and page.locator('.help p').first.is_hidden()
    page.goto(base+'/hi/tools/learn/#board');expect(page.locator('#ln-courses b')).to_have_text(['Class 9','Class 10','Class 11','Class 12'])
    tap('class-x');expect(h1).to_have_text('Class 10');expect(page.locator('#ln-courses b')).to_have_text(['विज्ञान','गणित','सामाजिक विज्ञान','हिंदी','अंग्रेज़ी','मॉक टेस्ट']);assert page.locator('#ln-courses a').count()==2
    tap('class-ten');expect(items).to_have_count(14);assert page.locator('#ln-courses a').count()==7 and page.evaluate('document.documentElement.scrollWidth')<=390
    tap('class-ten.3');expect(h1).to_have_text('धातु और अधातु');expect(items).to_have_count(10);tap('rust-alloys');expect(page.locator('#ln-pos')).to_be_visible();assert page.locator('#ln-after').is_hidden()
    for name in ('धातु और अधातु','Class 10 विज्ञान','Class 10','9-12 CBSE बोर्ड'):back();expect(h1).to_have_text(name)
    tap('class-xii');expect(page.locator('#ln-courses span.ln-tile')).to_have_count(2);tap('class-xii.test');expect(items).to_have_count(3);back();tap('class-xii.1');expect(h1).to_have_text('Class 12 भौतिक विज्ञान');expect(items).to_have_count(2);back();expect(h1).to_have_text('Class 12')
    # A class's own mock test, taken from its list; Back returns to that list.
    page.goto(base+'/hi/tools/learn/#class-ix.1');page.locator('#ln-courses a').click();page.wait_for_url('**/hi/tools/mock-test/#nine-science');expect(page.locator('#mt-name')).to_have_text('Class 9 विज्ञान');expect(page.locator('#mt-papers button')).to_have_count(3)
    page.locator('[data-paper="2"]').click();expect(page.locator('#mt-pos')).to_contain_text('सवाल 1/20');page.locator('.mt-option').first.click();page.locator('button[type=submit]').click();expect(page.locator('#mt-result')).to_be_visible();assert page.locator('#mt-review li').count()==20 and 'nine' not in page.locator('#result').inner_text()
    page.locator('.back').first.click();page.locator('.back').first.click();page.wait_for_url('**/hi/tools/learn/#class-ix.1');expect(h1).to_have_text('Class 9 विज्ञान')
    # The test of one chapter: Class 10 and the computer course.
    for at,name in (('class-ten.3','Class 10 विज्ञान: 3. धातु और अधातु'),('computer.5','कंप्यूटर कोर्स: 5. AI: कृत्रिम बुद्धि')):
        page.goto(base+'/hi/tools/learn/#'+at);items.last.click();expect(page.locator('#mt-name')).to_have_text(name);page.locator('[data-paper="1"]').click();expect(page.locator('#mt-question')).not_to_be_empty();page.once('dialog',lambda d:d.accept());page.locator('.back').first.click();page.locator('.back').first.click();page.wait_for_url('**/learn/#'+at)
    page.goto(base+'/hi/tools/learn/#board');tap('class-xii');page.go_back();expect(h1).to_have_text('9-12 CBSE बोर्ड');back();page.wait_for_url('**/hi/')
    # Opened from a link, Back still leads up to the lecture's own list.
    page.goto(base+'/hi/tools/learn/#percentage');expect(h1).to_contain_text('प्रतिशत');back();expect(h1).to_have_text('गणित');back();expect(h1).to_have_text('SSC GD कांस्टेबल')
    page.goto(base+'/hi/tools/learn/#prep');expect(items).to_have_count(15);tap('ssc-gd.3');expect(items).to_have_count(36);assert page.locator('#ln-courses a').count()==36;tap('vijayanagar')
    expect(page.locator('#ln-pos')).to_have_text('हिस्सा 1/8 · विजयनगर साम्राज्य')
    # The lecture runs as a video over the whole page; on the board behind, what is said stays written.
    page.locator('#ln-big').click();expect(page.locator('#ln-play')).to_contain_text('रोकें');box=page.locator('.ln-wide').bounding_box();assert box['width']>=390 and box['height']>=844,box
    expect(page.locator('#ln-written li')).to_have_count(1);expect(page.locator('#ln-head')).not_to_be_empty();assert page.evaluate("document.fonts.load('700 20px Kalam','क').then(f=>f.length)")==1
    page.clock.run_for(1500);assert said(page)[0][1]=='phone';assert 'तेरह सौ छत्तीस' in said(page)[1][0],said(page)
    page.locator('#ln-play').click();n=len(said(page));expect(page.locator('#ln-written li')).to_have_count((n-1)%6+1);page.clock.run_for(3000);assert len(said(page))==n  # stopped means stopped
    page.locator('#ln-play').click();page.clock.run_for(90000)
    lines=[t for t,_,_ in said(page)];assert len(set(lines))==48,len(set(lines))  # the whole lesson, by itself
    expect(page.locator('.ln-wide')).to_have_count(0);expect(page.locator('#ln-note')).to_contain_text('पाठ पूरा हुआ');expect(page.locator('#ln-play')).to_contain_text('लेक्चर चलाओ')
    print('PASS lesson plays to the end by itself with the phone\'s Hindi voice; stop works')
    page.locator('#ln-next').click();page.locator('.ln-part').nth(1).locator('li button').nth(2).click();page.clock.run_for(10)
    assert said(page)[-1][0]=='यहां के खंडहर यूनेस्को की विश्व धरोहर हैं।';expect(page.locator('.ln-part').nth(1).locator('li').nth(2)).to_have_attribute('aria-current','true')
    page.locator('#ln-speed').select_option('0.7');page.clock.run_for(10);assert said(page)[-1][2]==0.7;page.locator('#ln-play').click()
    page.locator('#ln-after').click();expect(h1).not_to_contain_text('विजयनगर');expect(page.locator('#ln-pos')).to_contain_text('हिस्सा 1/')
    page.goto(base+'/hi/tools/learn/#percentage');expect(page.locator('#ln-pos')).to_contain_text('प्रतिशत')
    # Questions: 3 right, 1 wrong, 1 left out.
    for i,a in enumerate(['30','25%','₹600','₹200']):page.locator('.ln-q').nth(i).get_by_text(a,exact=True).click()
    page.locator('#tool-form [type=submit]').click();expect(page.locator('#result')).to_contain_text('3/5 (1 सवाल छूटे)')
    expect(page.locator('.ln-q.good')).to_have_count(3);expect(page.locator('.ln-why').nth(3)).to_contain_text('सही जवाब: ₹600')
    # Ask the teacher, then open the chapter it names; every chapter of every course opens.
    page.locator('#ln-question').fill('sandhi kya hai');page.keyboard.press('Enter');expect(page.locator('#ln-answer h4')).to_have_text('संधि यानी मेल')
    page.locator('#ln-answer .button').click();answer=page.locator('#ln-answer > p').all_inner_texts();assert len(answer)==6 and [t for t,_,_ in said(page)[-6:]]==answer and 'विद्या और आलय' in ' '.join(answer)
    page.locator('.ln-more').first.click();expect(page.locator('#ln-title')).to_contain_text('संधि')
    # A doubt during the lecture: it waits, answers in the same box, and goes on.
    page.locator('#ln-play').click();expect(page.locator('#ln-play')).to_contain_text('रोकें');page.locator('#ln-doubt').click();expect(page.locator('#ln-question')).to_be_focused();expect(page.locator('#ln-play')).to_contain_text('लेक्चर चलाओ')
    page.locator('#ln-question').fill('200 ka 15%');page.locator('#ln-askgo').click();expect(page.locator('#ln-answer')).to_contain_text('30');page.get_by_text('लेक्चर आगे चलाओ').click();expect(page.locator('#ln-play')).to_contain_text('रोकें');expect(page.locator('.ln-wide')).to_be_visible();page.locator('#ln-close').click();expect(page.locator('.ln-wide')).to_have_count(0);expect(page.locator('#ln-play')).to_contain_text('लेक्चर चलाओ')
    expect(page.locator('#ln-title')).to_contain_text('संधि');page.screenshot(path=str(shots/'hindi-learn-chapter.png'),full_page=True)
    page.locator('#ln-question').fill('बिरयानी की विधि');page.locator('#ln-askgo').click();expect(page.locator('#ln-answer')).to_contain_text('नहीं है')
    page.locator('#ln-question').fill('mock test kaise de');page.locator('#ln-askgo').click();expect(page.locator('#ln-answer a')).to_have_attribute('href','/hi/tools/mock-test/')
    page.locator('#ln-question').fill('akbar kaun tha');page.locator('#ln-askgo').click();expect(page.locator('#ln-answer')).to_contain_text('अकबर')
    wide=page.evaluate('''async()=>{await SmartLessons.loadAll();const bad=[],W=()=>document.documentElement.scrollWidth>390;for(const c of SmartCourses){for(const id of [c.id,...c.subjects.map((s,i)=>c.id+'.'+(i+1))]){SmartLearn.route(id);if(W()||!document.querySelector('#ln-courses a'))bad.push(id);}}for(const l of SmartLessons.LESSONS){SmartLearn.route(l.id);if(document.querySelectorAll('.ln-part').length!==l.parts.length||W())bad.push(l.id);}return bad;}''');assert not wide,wide
    # From a subject of a job to its video lectures, and Back to the job.
    page.goto(base+'/hi/tools/mock-test/#up');expect(page.locator('#mt-folder a')).to_have_text('🎬 UP का GK: वीडियो लेक्चर');page.locator('[data-exam=up-police-constable]').click();page.locator('[data-subject="up-police-constable.1"]').click()
    expect(page.locator('#mt-video a')).to_have_count(3);page.locator('#mt-video a').first.click();page.wait_for_url('**/hi/tools/learn/#up-gk');expect(items).to_have_count(4);page.locator('.back').first.click();page.wait_for_url('**/mock-test/#up-police-constable.1');expect(page.locator('#mt-papers')).to_be_visible()
    page.goto(base+'/hi/tools/learn/#up-gk');tap('up-gk.2');expect(items).to_have_count(3);tap('up-freedom');expect(page.locator('.ln-part')).to_have_count(6);back();expect(h1).to_have_text('UP: इतिहास')
    page.goto(base+'/hi/tools/mock-test/#bihar');expect(page.locator('#mt-folder a')).to_have_text('🎬 बिहार का GK: वीडियो लेक्चर');page.locator('#mt-folder a').click();page.wait_for_url('**/hi/tools/learn/#bihar-gk')
    expect(page.locator('a[href$="mock-test/#bihar"]')).to_contain_text('बिहार की नौकरी के मॉक टेस्ट');tap('bihar-gk.1');expect(items).to_have_count(4);tap('bihar-rivers');expect(page.locator('.ln-part')).to_have_count(6);back();expect(h1).to_have_text('बिहार: पहचान, भूगोल और नदियां')
    page.goto(base+'/hi/tools/mock-test/#mp-police-constable.1');expect(page.locator('#mt-video a').first).to_be_visible();page.goto(base+'/hi/tools/mock-test/#mp');expect(page.locator('#mt-folder a')).to_have_text('🎬 MP का GK: वीडियो लेक्चर');page.locator('#mt-folder a').click();page.wait_for_url('**/hi/tools/learn/#mp-gk')
    expect(page.locator('a[href$="mock-test/#mp"]')).to_contain_text('MP की नौकरी के मॉक टेस्ट');tap('mp-gk.2');expect(items).to_have_count(3);tap('mp-freedom');expect(page.locator('.ln-part')).to_have_count(8);back();expect(h1).to_have_text('MP: इतिहास')
    page.goto(base+'/hi/tools/mock-test/#rajasthan');expect(page.locator('#mt-folder a')).to_have_text('🎬 राजस्थान का GK: वीडियो लेक्चर');page.locator('#mt-folder a').click();page.wait_for_url('**/hi/tools/learn/#rajasthan-gk')
    expect(page.locator('a[href$="mock-test/#rajasthan"]')).to_contain_text('राजस्थान की नौकरी के मॉक टेस्ट');tap('rajasthan-gk.3');expect(items).to_have_count(3);tap('raj-industry');expect(page.locator('.ln-part')).to_have_count(8);back();expect(h1).to_have_text('राजस्थान: संस्कृति, उद्योग और शासन')
    page.goto(base+'/hi/tools/mock-test/#haryana');expect(page.locator('#mt-folder a')).to_have_text('🎬 हरियाणा का GK: वीडियो लेक्चर');page.locator('#mt-folder a').click();page.wait_for_url('**/hi/tools/learn/#haryana-gk')
    expect(page.locator('a[href$="mock-test/#haryana"]')).to_contain_text('हरियाणा की नौकरी के मॉक टेस्ट');tap('haryana-gk.2');expect(items).to_have_count(3);tap('hr-medieval');expect(page.locator('.ln-part')).to_have_count(8);back();expect(h1).to_have_text('हरियाणा: इतिहास')
    page.goto(base+'/hi/tools/learn/#law');expect(items).to_have_count(3);tap('law.3');expect(items).to_have_count(4);tap('law-children');expect(page.locator('.ln-part')).to_have_count(8);back();expect(h1).to_have_text('कानून: महिला, बच्चे और नागरिक')
    page.goto(base+'/hi/tools/learn/#english-exam');expect(items).to_have_count(3);tap('english-exam.1');expect(items).to_have_count(5);tap('en-tense');expect(page.locator('.ln-part')).to_have_count(8);expect(page.locator('#ln-lines li')).to_have_count(48);expect(page.locator('#ln-quiz fieldset')).to_have_count(5);back();expect(h1).to_have_text('अंग्रेज़ी: व्याकरण की नींव')
    page.goto(base+'/hi/tools/learn/#ssc-gd.3');page.locator('#ln-courses a[href$="#week"]').click();page.wait_for_url('**/hi/tools/mock-test/#week');expect(page.locator('#mt-mode')).to_have_value('week')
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
    page.keyboard.press('Escape');expect(page.locator('.ln-wide')).to_have_count(0);page.locator('.ln-part').nth(0).locator('li button').nth(2).click();page.wait_for_function("heard.src.includes('ratio-1-3.')&&heard.currentTime>0.1")
    page.evaluate('heard.playbackRate=16');page.wait_for_function("heard.src.includes('ratio-2-1.')&&heard.currentTime>0.1");expect(page.locator('#ln-pos')).to_contain_text('हिस्सा 2/4')
    page.locator('#ln-play').click();assert page.evaluate('heard.paused') and not said(page)
    page.route('**/assets/voice/**',lambda r:r.abort());page.locator('#ln-prev').click();page.locator('#ln-play').click();page.wait_for_function('said.length>1');assert said(page)[0][0].startswith('राम के पास')  # no recording: the phone's voice
    ctx.close();print('PASS recorded lecture: plays, follows the lines, falls back to the phone\'s voice')

    # Forms box: days are counted from the phone's own date, closed forms go, and "practice paper" opens that exam.
    ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block',timezone_id='Asia/Kolkata');page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.set_fixed_time('2026-12-28T10:00:00+05:30');page.goto(base+'/hi/tools/mock-test/');expect(page.locator('[data-folder=up] .open')).to_have_text('फॉर्म खुला है');expect(page.locator('[data-folder=central] .open')).to_have_count(0);page.locator('[data-folder=up]').click();expect(page.locator('[data-exam=up-police-constable] .open')).to_have_text('फॉर्म खुला है');page.goto(base+'/hi/');assert page.locator('.form-card').first.is_hidden();expect(page.locator('.dash .badge')).to_have_text('2 खुले');page.locator('.dash a[href="#forms"]').click();expect(page.locator('.form-state')).to_have_text(['7 दिन बाकी','13 दिन बाकी','8 दिन बाद खुलेगा'])
    page.locator('.form-card').nth(1).get_by_text('अभ्यास पेपर').click();expect(page.locator('#mt-name')).to_have_text('UP पुलिस कॉन्स्टेबल');expect(page.locator('#mt-folder [data-subject]')).to_have_count(5)
    assert page.locator('.forms').is_hidden();page.goto(base+'/hi/#forms');page.locator('.form-card').nth(2).get_by_text('अभ्यास पेपर').click();expect(page.locator('#mt-name')).to_have_text('RRB ग्रुप D (CBT)')
    page.clock.set_fixed_time('2027-01-05T10:00:00+05:30');page.goto(base+'/#forms');expect(page.locator('.form-state')).to_have_text(['5 days left','29 days left'])
    page.clock.set_fixed_time('2027-03-01T10:00:00+05:30');page.goto(base+'/tools/mock-test/');expect(page.locator('.forms')).to_have_count(0);page.goto(base+'/#forms');expect(page.locator('#forms')).to_contain_text('No open form');assert page.locator('.badge').count()==0;ctx.close()
    print('PASS forms box: days left, closed forms hidden, practice paper link')

    # The smallest phones: all through a lecture the stop button is in reach, and the line being said is not covered.
    for size,lecture in (((320,568),'body-glands'),((360,740),'body-glands'),((844,390),'cell-breathing')):
        ctx,page=opened('/hi/tools/learn/#'+lecture,fake(HINDI));page.set_viewport_size({'width':size[0],'height':size[1]});page.locator('#ln-big').click();seen=set()
        for _ in range(45):
            page.clock.run_for(350)
            look=lambda:page.evaluate("""()=>{if(!document.querySelector('.ln-wide'))return null;const box=e=>e.getBoundingClientRect(),li=document.querySelector('#ln-written').lastChild,g=document.createRange();g.selectNodeContents(li);
              const b=box(document.querySelector('#ln-play')),w=box(document.querySelector('.ln-wave')),c=box(document.querySelector('.ln-controls')),hit=(p,q)=>p.right>q.left&&p.left<q.right&&p.bottom>q.top&&p.top<q.bottom;
              const y=e=>[Math.round(box(e).top),Math.round(box(e).bottom)],W=document.querySelector('.ln-wide');return {t:li.textContent,at:{line:y(li),text:[...g.getClientRects()].map(x=>[x.left,x.top,x.right,x.bottom].map(Math.round)).slice(-3),wave:[w.left,w.top,w.right,w.bottom].map(Math.round),buttons:y(document.querySelector('.ln-controls')),scroll:[W.scrollTop,W.scrollHeight,innerHeight],full:!!document.fullscreenElement},stop:b.top>=0&&b.bottom<=innerHeight,free:![...g.getClientRects()].some(x=>hit(x,w)||hit(x,c)||x.bottom>innerHeight+1)};}""")
            r=look()
            for _ in range(20):  # the full screen opens in real time, not by the test's clock
                if not r or (r['stop'] and r['free']): break
                time.sleep(.05);r=look()
            if not r: break
            seen.add(r['t']);assert r['stop'] and r['free'],(size,r)
        assert len(seen)==12,(size,len(seen));ctx.close()
    print('PASS small phones: the stop button and the line being said are always visible')

    # Pictures of every part, for a person to look at; nothing may be wider than the phone.
    ctx,page=opened('/hi/tools/learn/#ssc-gd',fake(HINDI));page.screenshot(path=str(shots/'hindi-learn.png'),full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth')<=390
    # The text of a subject comes only when a chapter of it is opened; without a connection the page says so and can try again.
    got=[];fresh=ctx.new_page();fresh.on('request',lambda r:got.append(r.url) if '/assets/chapters/' in r.url else None);fresh.goto(base+'/hi/tools/learn/#ssc-gd.1');expect(fresh.locator('#ln-courses a').first).to_be_visible();assert not got,got
    fresh.route('**/assets/chapters/**',lambda r:r.abort());fresh.locator('#ln-courses a').first.click();fresh.get_by_role('button',name='फिर से कोशिश करो').wait_for();expect(fresh.locator('#ln-play')).to_be_hidden()
    fresh.unroute('**/assets/chapters/**');fresh.get_by_role('button',name='फिर से कोशिश करो').click();expect(fresh.locator('#ln-title')).to_contain_text('संख्या पद्धति');expect(fresh.locator('#ln-courses')).to_be_hidden();assert set(u.rsplit('/',1)[1] for u in got)=={'ssc-gd-1.js'},got
    fresh.locator('.back').first.click();expect(fresh.locator('main h1')).to_have_text('गणित');fresh.close()
    assert not errors,errors;assert not external,external
    page.evaluate('''()=>{const S=SmartLessons;document.body.innerHTML='<div id=sheet></div>';const d=document.getElementById('sheet');d.style.cssText='display:grid;grid-template-columns:repeat(6,1fr);gap:6px;padding:6px;background:#fff';
      for(const l of S.LESSONS)for(const p of l.parts||[])if(p.art)d.insertAdjacentHTML('beforeend','<svg viewBox="0 0 400 225" font-family="system-ui,sans-serif">'+p.art()+'</svg>');}''')
    page.set_viewport_size({'width':1800,'height':900});page.screenshot(path=str(shots/'learn-pictures.png'),full_page=True)
    browser.close()
print('PASS learn page: no errors, no outside requests')
