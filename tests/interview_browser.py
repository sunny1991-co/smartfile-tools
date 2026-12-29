"""Mock interview in a real browser with a pretend Hindi voice and pretend speech recognition."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer
import os, re, sys, threading
from playwright.sync_api import sync_playwright, expect
sys.path.insert(0,str(Path(__file__).resolve().parent))
from quality import Handler, ROOT

VOICE="""window.said=[];const V=[{name:'Google हिन्दी',lang:'hi-IN',localService:true}];
window.SpeechSynthesisUtterance=class{constructor(t){this.text=t;}};
Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>V,addEventListener(){},cancel(){clearTimeout(this.t);},speak(u){said.push(u.text);this.t=setTimeout(()=>{u.onstart&&u.onstart();u.onend&&u.onend();},50);}}});
"""
# What the "phone" hears: window.reply in two pieces, the first one unfinished; a mic error when window.micError is set.
EAR="""window.starts=0;window.webkitSpeechRecognition=window.SpeechRecognition=class{start(){window.starts++;const say=(t,f)=>this.onresult({results:[Object.assign([{transcript:t}],{isFinal:f})]});
 if(window.micError){setTimeout(()=>this.onerror({error:window.micError}),20);setTimeout(()=>this.onend(),30);return;}const t=window.reply||'';window.reply='';if(t){setTimeout(()=>say(t.slice(0,9),false),20);setTimeout(()=>say(t,true),60);}setTimeout(()=>this.onend(),t?90:3000);}stop(){}};
"""
GOOD="मेरा नाम सुनील है और मैं सागर का रहने वाला हूं मैंने बीए पास किया है मुझे कंप्यूटर आता है और मैं लोगों की सेवा करना चाहता हूं"
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT/'site')));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None);errors=[]
        def new(script,path='/hi/tools/mock-interview/',w=360,h=740):
            ctx=browser.new_context(viewport={'width':w,'height':h});page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            page.add_init_script(script);page.clock.install();page.goto(base+path);page.locator('#iv-start').wait_for();return page
        page=new(VOICE+EAR);assert 'microphone=(self)' in page.request.get(base+'/hi/tools/mock-interview/').headers['permissions-policy']
        assert page.evaluate('document.documentElement.scrollWidth')<=360;expect(page.locator('button[type=submit]')).to_be_hidden()
        page.locator('[data-iv=bank]').click();expect(page.locator('[data-iv=bank]')).to_have_attribute('aria-pressed','true');page.locator('#iv-size').select_option('6')
        page.evaluate("t=>window.reply=t",GOOD);page.locator('#iv-start').click();expect(page.locator('#iv-q')).to_contain_text('अपने बारे में')
        # The question is spoken first; only then the microphone opens. The answer is written once, not twice.
        assert page.evaluate('starts')==0;page.clock.run_for(1500);assert 'अपने बारे में' in ' '.join(page.evaluate('said'));assert page.evaluate('starts')>=1
        page.clock.run_for(400);expect(page.locator('#iv-text')).to_have_value(GOOD)
        page.clock.run_for(5200);expect(page.locator('#iv-advice')).to_be_visible();expect(page.locator('#iv-advice .iv-mark')).to_have_text('10/10')  # a pause ends the answer
        page.locator('#iv-next').click();expect(page.locator('#iv-count')).to_have_text('सवाल 2 / 6')
        # A thin answer brings one more question about what was left out, and only one.
        for no in range(2,7):
            q=page.locator('#iv-q').inner_text();page.clock.run_for(1500);page.locator('#iv-text').fill('<b>मैं ठीक से काम करूंगा जी</b>');page.locator('#iv-done').click()
            if page.locator('#iv-advice').is_hidden():
                assert page.locator('#iv-q').inner_text()!=q;page.clock.run_for(1500);page.locator('#iv-text').fill('बस इतना ही कहना है जी');page.locator('#iv-done').click()
            expect(page.locator('#iv-advice')).to_be_visible();assert re.fullmatch(r'\d+/10',page.locator('#iv-advice .iv-mark').inner_text())
            if no==3:page.locator('#iv-again').click();expect(page.locator('#iv-count')).to_have_text('सवाल 3 / 6');page.locator('#iv-text').fill('पता नहीं');page.locator('#iv-done').click();
            if no==3 and page.locator('#iv-advice').is_hidden():page.locator('#iv-text').fill('पता नहीं');page.locator('#iv-done').click()
            page.locator('#iv-next').click()
        expect(page.locator('#iv-report')).to_be_visible();assert page.locator('#iv-report details').count()==6;assert re.fullmatch(r'\d+/100',page.locator('.iv-total').inner_text());assert page.locator('#iv-report .iv-mine b').count()==0
        assert page.evaluate('document.documentElement.scrollWidth')<=360;page.locator('#iv-report .button').click();expect(page.locator('#iv-home')).to_be_visible()
        print('PASS a whole interview by voice and typing: question, listening, follow-up, advice, report')
        # Real mode keeps the advice for the end; "End" shows the report so far; nothing answered goes back.
        page.locator('#iv-mode').select_option('real');page.locator('#iv-start').click();page.locator('#iv-stop').click();expect(page.locator('#iv-home')).to_be_visible();page.locator('#iv-start').click()
        page.locator('#iv-text').fill(GOOD);page.locator('#iv-done').click();expect(page.locator('#iv-count')).to_contain_text('सवाल 2');page.locator('#iv-stop').click();expect(page.locator('#iv-report details')).to_have_count(1)
        n=len(page.evaluate('said'));page.clock.run_for(9000);assert page.evaluate('starts') < 60
        print('PASS real mode and ending early')
        # The microphone refused, no recognition at all, and no voice at all: typing works everywhere.
        page=new(VOICE+EAR+"window.micError='not-allowed';");page.locator('#iv-start').click();page.clock.run_for(2500);expect(page.locator('#iv-state')).to_contain_text('इजाज़त नहीं');assert page.evaluate('starts')==1
        page=new("delete window.SpeechRecognition;delete window.webkitSpeechRecognition;Object.defineProperty(window,'speechSynthesis',{value:undefined});",'/tools/mock-interview/');page.locator('#iv-start').click();page.clock.run_for(9000);expect(page.locator('#iv-state')).to_contain_text('cannot listen');expect(page.locator('#iv-mic')).to_be_disabled()
        page.locator('#iv-text').fill(GOOD);page.locator('#iv-done').click();expect(page.locator('#iv-advice')).to_be_visible()
        print('PASS without microphone, recognition or voice')
        page=browser.new_page();page.goto(base+'/hi/tools/learn/#interview');page.get_by_text('मॉक इंटरव्यू').first.click();page.locator('#iv-start').wait_for();assert page.url.endswith('/hi/tools/mock-interview/')
        assert not errors,errors;browser.close()
    server.shutdown()
if __name__=='__main__':main()
