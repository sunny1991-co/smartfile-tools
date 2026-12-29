"""Browser test of the mock test page, with the question bank from tests/fixtures/quiz-bank.json."""
from pathlib import Path
import os, subprocess, re, json, threading, functools, http.server
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
FIXTURE=json.loads((ROOT/'tests'/'fixtures'/'quiz-bank.json').read_text(encoding='utf-8'))
ANSWER={q['q']:q for d in FIXTURE['days'] for q in d['questions']}
PAPER={q[0]:q[1] for l in json.loads(subprocess.check_output(['node','-e',"const q=require('./scripts/quiz-bank.cjs');console.log(JSON.stringify(q.withLessons(q.paperBank())))"],cwd=ROOT)).values() for q in l}
FOLDER=json.loads(subprocess.check_output(['node','-e',"const E=require('./site/assets/papers.js');console.log(JSON.stringify(Object.fromEntries(E.EXAMS.map(x=>[x.id,x.group]))))"],cwd=ROOT))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT/'site')))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
bank_js='globalThis.ExamAddaQuizBank='+json.dumps(FIXTURE,ensure_ascii=False)+';'
with sync_playwright() as p:
    args={'headless':True}
    if os.getenv('CHROMIUM_PATH'): args['executable_path']=os.environ['CHROMIUM_PATH']
    browser=p.chromium.launch(**args)
    errors=[];external=[]
    def context(with_bank=True):
        ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
        # The site now ships real questions, so the empty case serves an empty bank instead of the shipped file.
        body=bank_js if with_bank else 'globalThis.ExamAddaQuizBank={"days":[]};'
        ctx.route('**/assets/quiz-bank.js',lambda r:r.fulfill(status=200,content_type='text/javascript',body=body))
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        page.on('request',lambda r:external.append(r.url) if not r.url.startswith((base,'data:','blob:')) else None)
        return ctx,page
    def answer(page,right):
        q=page.locator('#mt-question').inner_text()
        # By subject also asks the exam papers' own questions (data/paper-bank.txt).
        a=ANSWER[q]['a'] if q in ANSWER else [x.split(') ',1)[1] for x in page.locator('.mt-option').all_inner_texts()].index(PAPER[q])
        page.locator('.mt-option').nth(a if right else (a+1)%4).click()

    def choose(page,step):  # from anywhere on the page: back to the first icons, then this one
        while not page.locator('#mt-home').is_visible(): page.locator('.back').first.click()
        m=re.fullmatch(r'\[data-exam=(.+)\]',step)
        if m:  # a job: its state, the job, then the full paper
            page.locator(f'#mt-exams [data-folder={FOLDER[m.group(1)]}]').click();page.locator('#mt-folder '+step).click()
            step=f'[data-subject="{m.group(1)}.0"]'
        page.locator(step).click()

    def wait(page,minutes):  # jump to the last half minute, then let the clock tick to the end
        page.clock.fast_forward((minutes*60-30)*1000);page.clock.run_for(31000)

    # Empty bank (no approved quiz yet): no test can start.
    ctx,page=context(False)
    page.goto(base+'/tools/mock-test/')
    choose(page,'[data-mtmode=today]')
    expect(page.locator('#mt-info')).to_contain_text('Questions are coming soon')
    expect(page.locator('#mt-start')).to_be_disabled()
    ctx.close()

    ctx,page=context()
    page.goto(base+'/tools/mock-test/')
    choose(page,'[data-mtmode=today]')
    expect(page.locator('#mt-info')).to_have_text('26 questions of 19 Dec 2026, all subjects.')
    assert not page.locator('#mt-lesson').is_hidden()  # today's topic facts
    assert page.locator('#mt-lesson-list ol').count()==5
    page.locator('#mt-start').click()
    expect(page.locator('#mt-pos')).to_contain_text('Question 1/26 · Current affairs')
    assert page.locator('.mt-option').count()==4 and page.locator('#mt-palette button').count()==26
    assert page.locator('#mt-neg').is_hidden()  # no settings during a test
    for right in (True,True,True,False,False): answer(page,right)
    expect(page.locator('#mt-pos')).to_contain_text('Question 6/26')
    assert page.locator('#mt-palette button.done').count()==5
    page.locator('#mt-prev').click();expect(page.locator('#mt-pos')).to_contain_text('Question 5/26')
    assert page.locator('.mt-option[aria-pressed=true]').count()==1
    page.locator('button[type=submit]').click()
    expect(page.locator('#mt-result')).to_be_visible()
    res=page.locator('#mt-result').inner_text()
    assert 'Marks\t3 / 26' in res and 'Right\t3' in res and 'Wrong\t2' in res and 'Skipped\t21' in res and 'Accuracy (of attempted)\t60%' in res,res
    assert page.locator('#mt-test').is_hidden()
    assert page.locator('#mt-subjects tr').count()==6
    assert page.locator('#mt-review li').count()==26 and page.locator('#mt-review li.ok').count()==3
    assert page.locator('#mt-review li.bad .mt-right').count()==23
    src=page.locator('#mt-review a').first
    assert src.get_attribute('href').startswith('https://') and src.get_attribute('rel')=='noopener noreferrer nofollow'
    assert page.locator('#mt-review li').first.inner_text().count('News: ')==1
    assert any(t.startswith('ट्रिक:') for t in page.locator('#mt-review .mt-why').all_inner_texts())
    assert page.locator('#mt-history li').count()==1
    print('PASS mock test: today test, answer, palette, submit, marks, by-subject, review with source and tricks, history')

    # Revise mistakes: the 2 wrong and 21 skipped come back; the right ones do not.
    choose(page,'[data-mtmode=wrong]')
    expect(page.locator('#mt-info')).to_contain_text('23 questions to revise')
    page.locator('#mt-count').select_option('50');page.locator('#mt-neg').select_option('0.25')
    page.locator('#mt-start').click();expect(page.locator('#mt-pos')).to_contain_text('/23')
    answer(page,True);answer(page,True);answer(page,False)
    page.locator('button[type=submit]').click()
    res=page.locator('#mt-result').inner_text()
    assert 'Marks\t1.75 / 23' in res and 'Negative marking\t−0.25 per wrong answer' in res,res
    assert page.locator('#mt-history li').count()==2
    choose(page,'[data-mtmode=wrong]');expect(page.locator('#mt-info')).to_contain_text('21 questions to revise')
    print('PASS revise mistakes, negative marking and mistakes leaving the list once right')

    # By topic: read the facts first, then that topic's questions only.
    choose(page,'[data-mtmode=topic]')
    assert page.locator('#mt-topic option').count()>=5
    gk=[v for v in page.locator('#mt-topic option').evaluate_all('(xs)=>xs.map(x=>x.value)') if v.startswith('gk|')][0]
    page.locator('#mt-topic').select_option(gk)
    expect(page.locator('#mt-lesson')).to_have_attribute('open','')
    assert page.locator('#mt-lesson-list li').count()>=4
    assert page.locator('#mt-lesson-list li .mt-easy').first.inner_text().startswith('In simple words: आसान भाषा 0')
    topic=page.locator('#mt-topic').input_value().split('|')[1]
    page.locator('#mt-start').click()
    assert topic in page.locator('#mt-pos').inner_text()
    assert page.locator('#mt-lesson').get_attribute('open') is None
    choose(page,'[data-mtmode=subject]');page.locator('#mt-subject').select_option('math')
    page.locator('#mt-count').select_option('10');page.locator('#mt-start').click()
    expect(page.locator('#mt-pos')).to_contain_text('· Maths')
    assert page.locator('#mt-result').count()==0  # the old result is cleared on start
    page.locator('button[type=submit]').click();expect(page.locator('#mt-history li')).to_have_count(3)
    page.locator('#mt-forget').click();assert page.locator('#mt-history').count()==0
    choose(page,'[data-mtmode=wrong]');expect(page.locator('#mt-info')).to_contain_text('No mistakes to revise yet')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print('PASS topic test with facts first, subject test and clear history')
    ctx.close()

    # Timer: the test submits itself when the time is up.
    ctx,page=context();page.clock.install()
    page.goto(base+'/tools/mock-test/')
    choose(page,'[data-mtmode=subject]');page.locator('#mt-subject').select_option('gk')
    page.locator('#mt-count').select_option('10');page.locator('#mt-time').select_option('36')
    page.locator('#mt-start').click();n=int(re.search(r'/(\d+)',page.locator('#mt-pos').inner_text()).group(1))
    expect(page.locator('#mt-timer')).to_contain_text('Time left')
    answer(page,True)
    page.clock.run_for(n*36*1000+1000)
    expect(page.locator('#mt-timer')).to_have_text('Time is up. Your result is below.')
    assert 'Right\t1' in page.locator('#mt-result').inner_text()
    print('PASS timer auto-submit')
    ctx.close()

    # Hindi page.
    ctx,page=context()
    page.goto(base+'/hi/tools/mock-test/')
    assert page.locator('html').get_attribute('lang')=='hi'
    choose(page,'[data-mtmode=today]')
    expect(page.locator('#mt-info')).to_have_text('19 दिसंबर 2026 के 26 सवाल, सभी विषय।')
    page.locator('#mt-start').click();answer(page,True)
    page.locator('button[type=submit]').click()
    assert 'अंक\t1 / 26' in page.locator('#mt-result').inner_text()
    assert page.locator('nav a.language').get_attribute('href')=='/tools/mock-test/'
    shots=ROOT/'preview-output'/'screenshots';shots.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=str(shots/'hindi-mock-test-result.png'),full_page=True)
    ctx.close()
    print('PASS Hindi mock test')
    # Full exam papers: the page opens on them, with each exam's own pattern, clock and marking.
    ctx,page=context();page.clock.install()
    page.goto(base+'/hi/tools/mock-test/')
    expect(page.locator('#mt-exams button')).to_have_count(6);assert page.locator('#mt-list').is_hidden() and page.locator('button[type=submit]').is_hidden()
    page.screenshot(path=str(shots/'hindi-mock-exams.png'),full_page=True)
    # State, its jobs, the paper's subjects, then Mock Test 1, 2, 3: one list at a time, and Back goes up one list.
    page.locator('[data-folder=up]').click();expect(page.locator('#mt-name')).to_have_text('उत्तर प्रदेश');assert page.locator('#mt-home').is_hidden()
    expect(page.locator('#mt-folder [data-exam]')).to_have_count(3);page.screenshot(path=str(shots/'hindi-mock-state.png'),full_page=True)
    page.locator('[data-exam=up-police-constable]').click();expect(page.locator('#mt-folder [data-subject]')).to_have_count(5)
    assert page.locator('#mt-folder b').all_inner_texts()==['पूरा पेपर','सामान्य ज्ञान','सामान्य हिंदी','संख्यात्मक योग्यता','मानसिक अभिरुचि और रीज़निंग']
    page.locator('[data-subject="up-police-constable.2"]').click();expect(page.locator('#mt-name')).to_have_text('UP पुलिस कॉन्स्टेबल: सामान्य हिंदी');assert page.locator('#mt-folder').is_hidden()
    expect(page.locator('#mt-info')).to_contain_text('37 सवाल · 30 मिनट');assert page.locator('#mt-papers button').count()>=4
    page.locator('[data-paper="1"]').click();expect(page.locator('#mt-pos')).to_contain_text('सवाल 1/37 · सामान्य हिंदी');expect(page.locator('#mt-timer')).to_contain_text('बचा समय 30:00')
    page.locator('button[type=submit]').click();assert '/ 74' in page.locator('#mt-result').inner_text()
    page.locator('.back').first.click();expect(page.locator('#mt-papers')).to_be_visible()
    page.locator('.back').first.click();expect(page.locator('#mt-name')).to_have_text('UP पुलिस कॉन्स्टेबल')
    page.locator('.back').first.click();expect(page.locator('#mt-name')).to_have_text('उत्तर प्रदेश')
    page.go_back();expect(page.locator('#mt-folder [data-subject]')).to_have_count(5)
    page.reload();expect(page.locator('#mt-folder [data-subject]')).to_have_count(5)
    choose(page,'[data-folder=school]');expect(page.locator('#mt-folder [data-exam]')).to_have_count(8)
    choose(page,'[data-exam=rrb-ntpc]')
    expect(page.locator('#mt-pattern')).to_contain_text('100 सवाल, 100 अंक')
    expect(page.locator('#mt-pattern')).to_contain_text('हाँ, हर गलत जवाब पर −1/3')
    assert page.locator('#mt-neg').is_hidden() and page.locator('#mt-time').is_hidden() and page.locator('#mt-count').is_hidden() and page.locator('#mt-start').is_hidden()
    page.go_back();expect(page.locator('#mt-name')).to_have_text('RRB NTPC (CBT 1)')  # the phone's back button: one step
    choose(page,'[data-exam=up-police-constable]');expect(page.locator('#mt-name')).to_have_text('UP पुलिस कॉन्स्टेबल')
    names=page.locator('#mt-papers button b').all_inner_texts();assert page.locator('#mt-name').inner_text()=='UP पुलिस कॉन्स्टेबल';assert names==[f'मॉक टेस्ट {i}' for i in range(1,11)]+['नया पेपर'],names
    page.locator('.mt-more summary').click()
    expect(page.locator('#mt-pattern')).to_contain_text('150 सवाल, 300 अंक')
    expect(page.locator('#mt-pattern')).to_contain_text('नहीं है')
    page.screenshot(path=str(shots/'hindi-exam-pattern.png'),full_page=True)
    page.locator('[data-paper="2"]').click();assert page.locator('#mt-list').is_hidden() and page.locator('#mt-home').is_hidden()
    expect(page.locator('#mt-pos')).to_contain_text('सवाल 1/150')
    expect(page.locator('#mt-timer')).to_contain_text('बचा समय 120:00')
    page.locator('.mt-option').first.click()
    page.locator('#mt-sections button').nth(1).click();expect(page.locator('#mt-pos')).to_contain_text('सवाल 39/150 · सामान्य हिंदी')
    page.screenshot(path=str(shots/'hindi-exam-paper.png'),full_page=True)
    wait(page,120)
    expect(page.locator('#mt-timer')).to_have_text('समय पूरा। परिणाम नीचे है।')
    assert '/ 300' in page.locator('#mt-result').inner_text()
    assert page.locator('#mt-secs tr').count()==4 and page.locator('#mt-review li').count()==150
    paper=page.locator('#mt-review .mt-q').all_inner_texts();page.locator('#mt-again').click();expect(page.locator('[data-paper="2"] small')).to_contain_text('/300');expect(page.locator('[data-paper="3"] small')).to_have_count(0)
    # The same test again this week has the same questions; next week it is new and not yet done.
    def questions():
        page.locator('[data-paper="2"]').click();page.locator('button[type=submit]').click();expect(page.locator('#mt-review li')).to_have_count(150);t=page.locator('#mt-review .mt-q').all_inner_texts();page.locator('#mt-again').click();return t
    assert questions()==paper
    page.clock.fast_forward(7*86400*1000);page.reload();expect(page.locator('#mt-name')).to_be_visible();expect(page.locator('[data-paper="2"] small')).to_have_count(0)
    assert len(set(questions())&set(paper))<75
    # Leaving a running test: the phone's back button asks, then shows the list of exams.
    page.locator('[data-paper="1"]').click();page.go_back();expect(page.locator('#mt-folder')).to_be_visible();assert page.locator('#mt-test').is_hidden()
    choose(page,'[data-mtmode=wrong]');expect(page.locator('#mt-info')).to_contain_text('दोहराने के लिए')
    n=int(re.search(r'लिए (\d+)',page.locator('#mt-info').inner_text()).group(1));assert n>=149,n
    choose(page,'[data-mtmode=subject]');page.locator('#mt-subject').select_option('hindi')
    expect(page.locator('#mt-info')).to_contain_text('सवाल उपलब्ध')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert page.locator('a[href*="youtube.com"]').count()==0
    ctx.close()
    print('PASS exam papers: pattern, sections, 2 hour clock, marks out of 300, revise and Hindi by subject')
    # Timed parts: SSC CGL opens one subject at a time; the clock or the button moves on, never back.
    ctx,page=context();page.clock.install()
    page.goto(base+'/hi/tools/mock-test/');choose(page,'[data-exam=ssc-cgl]');page.locator('.mt-more summary').click()
    expect(page.locator('#mt-pattern')).to_contain_text('4 हिस्से, हर एक 15 मिनट')
    page.locator('[data-paper="0"]').click()
    expect(page.locator('#mt-timer')).to_contain_text('हिस्सा 1/4 · बचा समय 15:00')
    secs=page.locator('#mt-sections button')
    assert not secs.nth(0).is_disabled() and secs.nth(1).is_disabled()
    page.locator('#mt-palette button').nth(24).click();page.locator('.mt-option').first.click()
    expect(page.locator('#mt-pos')).to_contain_text('सवाल 25/100')  # stays in its part
    assert page.locator('#mt-next').is_disabled() and page.locator('#mt-palette button').nth(25).is_disabled()
    page.clock.run_for(15*60*1000+500)
    expect(page.locator('#mt-pos')).to_contain_text('सवाल 26/100');expect(page.locator('#mt-timer')).to_contain_text('हिस्सा 2/4')
    assert secs.nth(0).is_disabled() and page.locator('#mt-prev').is_disabled()
    page.locator('#mt-part').click();page.locator('#mt-part').click()
    expect(page.locator('#mt-pos')).to_contain_text('सवाल 76/100 · अंग्रेज़ी');assert page.locator('#mt-part').is_hidden()
    page.screenshot(path=str(shots/'hindi-ssc-cgl.png'),full_page=True)
    page.clock.run_for(15*60*1000+500)
    expect(page.locator('#mt-timer')).to_have_text('समय पूरा। परिणाम नीचे है।');assert '/ 200' in page.locator('#mt-result').inner_text()
    choose(page,'[data-exam=ssc-gd]');page.locator('[data-paper="1"]').click();expect(page.locator('#mt-timer')).to_contain_text('बचा समय 60:00');assert page.locator('#mt-part').is_hidden()
    ctx.close();print('PASS SSC timed parts')
    assert not errors,errors;assert not external,external
    browser.close()
server.shutdown()
